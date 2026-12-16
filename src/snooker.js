// Moonpool snooker rules.
//
// A pure rules engine for one frame of snooker: 15 reds, 6 colours, re-spotting,
// fouls, foul and a miss, free ball, touching ball, the re-spotted black and
// break scoring. It holds no physics and no rendering. The table simulation
// reports what happened in a stroke and `applyShot` returns the next frame state.
//
// Every state is plain JSON and no function mutates its argument, so the same
// module can settle strokes in the browser and on the server.
//
// Units are millimetres on a full-size table. `x` runs along the table from the
// baulk cushion (0) to the top cushion (TABLE.length). `y` runs across it.

export const TABLE = {
  length: 3569,
  width: 1778,
  baulk: 737,
  dRadius: 292,
  ballRadius: 26.25,
};
const R = TABLE.ballRadius,
  MID = TABLE.width / 2,
  // Two balls closer than this are touching.
  TOUCH = 0.05;

export const CUE = 0,
  YELLOW = 16,
  GREEN = 17,
  BROWN = 18,
  BLUE = 19,
  PINK = 20,
  BLACK = 21;
export const REDS = Array.from({ length: 15 }, (_, i) => i + 1);
export const COLOURS = [YELLOW, GREEN, BROWN, BLUE, PINK, BLACK];
export const NAMES = { 16: "yellow", 17: "green", 18: "brown", 19: "blue", 20: "pink", 21: "black" };

export const isRed = (id) => id >= 1 && id <= 15;
export const isColour = (id) => id >= YELLOW && id <= BLACK;
/** Points value of a ball: red 1, yellow 2 … black 7. */
export const value = (id) => (isRed(id) ? 1 : isColour(id) ? id - 14 : 0);
export const nameOf = (id) => (id === CUE ? "cue ball" : isRed(id) ? "red" : NAMES[id]);

// Seen from the baulk end the D reads green, brown, yellow from left to right.
export const SPOTS = {
  [YELLOW]: [TABLE.baulk, MID + TABLE.dRadius],
  [GREEN]: [TABLE.baulk, MID - TABLE.dRadius],
  [BROWN]: [TABLE.baulk, MID],
  [BLUE]: [TABLE.length / 2, MID],
  [PINK]: [TABLE.length * 0.75, MID],
  [BLACK]: [TABLE.length - 324, MID],
};

// Fouls with a fixed seven-point penalty, whatever the ball on.
const SEVEN = new Set([
  "ball-off-table-used",
  "balls-not-spotted",
  "two-reds-in-succession",
  "wrong-cue-ball",
  "not-nominated",
]);

const clone = (v) => JSON.parse(JSON.stringify(v));
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const other = (p) => 1 - p;
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

/** Opening positions: reds in the pack behind the pink, colours on their spots, cue ball in hand. */
export function rackPositions() {
  const balls = Array(22).fill(null);
  const pitch = 2 * R + 0.02,
    apex = SPOTS[PINK][0] + 2 * R + 0.5;
  let n = 1;
  for (let row = 0; row < 5; row++)
    for (let k = 0; k <= row; k++)
      balls[n++] = [apex + row * pitch * (Math.sqrt(3) / 2), MID + (k - row / 2) * pitch];
  for (const c of COLOURS) balls[c] = [...SPOTS[c]];
  return balls;
}

/** A new frame. `first` (0 or 1) breaks off with the cue ball in hand. */
export function newFrame({ first = 0 } = {}) {
  return {
    balls: rackPositions(),
    turn: first,
    scores: [0, 0],
    // "red": a red is on. "colour": any colour, after a red. "sequence": colours in order.
    phase: "red",
    inHand: true,
    freeBall: false,
    touching: [],
    break: 0,
    breakPots: [],
    breaks: [[], []],
    highBreak: [0, 0],
    afterFoul: null,
    missRun: 0,
    warned: false,
    respot: false,
    awaiting: null,
    over: false,
    winner: null,
    strokes: 0,
    last: null,
  };
}

const onTable = (state, ids) => ids.filter((id) => state.balls[id]);
export const redsLeft = (state) => onTable(state, REDS);
export const coloursLeft = (state) => onTable(state, COLOURS);

/**
 * The balls the striker may hit first. In the "colour" phase this is every
 * colour: the striker picks one with `shot.nominated`. With a free ball the
 * striker may nominate any object ball instead (see `state.freeBall`).
 */
export function ballOn(state) {
  if (state.over) return [];
  if (state.phase === "red") return redsLeft(state);
  if (state.phase === "colour") return coloursLeft(state);
  return coloursLeft(state).slice(0, 1);
}

/** Points still on the table for the striker. */
export function pointsRemaining(state) {
  const reds = redsLeft(state).length;
  if (reds || state.phase === "colour") return reds * 8 + 27 + (state.phase === "colour" ? 7 : 0);
  return coloursLeft(state).reduce((sum, c) => sum + value(c), 0);
}

/** How many four-point snookers `player` needs to be able to win, 0 when none. */
export function snookersNeeded(state, player) {
  const behind = state.scores[other(player)] - state.scores[player] - pointsRemaining(state);
  if (behind < 0) return 0;
  const penalty = Math.max(4, state.phase === "sequence" ? value(ballOn(state)[0] ?? 0) : 4);
  return Math.floor(behind / penalty) + 1;
}

// ---------------------------------------------------------------- geometry

const free = (balls, pos, except) =>
  balls.every((p, i) => !p || i === except || dist2(p, pos) >= (2 * R + TOUCH) ** 2);

/** True when the cue ball may be placed at (x, y): on or within the D and touching nothing. */
export function legalCuePlacement(state, x, y) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x <= TABLE.baulk + 1e-6 &&
    dist2([x, y], SPOTS[BROWN]) <= (TABLE.dRadius + 1e-6) ** 2 &&
    free(state.balls, [x, y], CUE)
  );
}

// Distance along a ray from `from` at which two ball centres come `2R` apart.
function contact(from, dir, ball) {
  const ox = ball[0] - from[0],
    oy = ball[1] - from[1],
    along = ox * dir[0] + oy * dir[1],
    off2 = ox * ox + oy * oy - along * along,
    reach2 = 4 * R * R;
  if (along <= 0 || off2 >= reach2) return Infinity;
  return along - Math.sqrt(reach2 - off2);
}

// Whether every part of `target` from one extreme edge to the other can be hit directly.
function clearView(balls, cue, target, blockers) {
  const t = balls[target],
    d = Math.sqrt(dist2(cue, t));
  if (d <= 2 * R + TOUCH) return true;
  const mid = Math.atan2(t[1] - cue[1], t[0] - cue[0]),
    half = Math.asin((2 * R) / d) * 0.999,
    steps = 48;
  for (let k = 0; k <= steps; k++) {
    const a = mid + half * ((2 * k) / steps - 1),
      dir = [Math.cos(a), Math.sin(a)],
      reach = contact(cue, dir, t);
    if (blockers.some((b) => contact(cue, dir, balls[b]) < reach)) return false;
  }
  return true;
}

function snookeredFrom(balls, cue, on) {
  const targets = on.filter((id) => balls[id]);
  if (!targets.length) return false;
  const blockers = balls.flatMap((p, i) => (p && i !== CUE && !targets.includes(i) ? [i] : []));
  return targets.every((id) => !clearView(balls, cue, id, blockers));
}

// Sample positions on and within the D for a cue ball in hand.
function dPositions(balls) {
  const out = [],
    [cx, cy] = SPOTS[BROWN],
    step = 18;
  for (let x = cx; x >= cx - TABLE.dRadius; x -= step)
    for (let y = cy - TABLE.dRadius; y <= cy + TABLE.dRadius; y += step)
      if (dist2([x, y], [cx, cy]) <= TABLE.dRadius ** 2 && free(balls, [x, y], CUE)) out.push([x, y]);
  return out;
}

/**
 * True when the cue ball cannot be played in a straight line to both extreme
 * edges of any ball in `on`, because balls not on are in the way. With the cue
 * ball in hand the player is snookered only if that holds from everywhere in the D.
 */
export function isSnookered(state, on = ballOn(state)) {
  const { balls } = state;
  if (state.inHand || !balls[CUE]) return dPositions(balls).every((p) => snookeredFrom(balls, p, on));
  return snookeredFrom(balls, balls[CUE], on);
}

// A straight, unobstructed path to central full-ball contact with a ball on.
function fullBallAvailable(balls, on) {
  const cue = balls[CUE];
  if (!cue) return false;
  return on.some((id) => {
    const t = balls[id];
    if (!t) return false;
    const d = Math.sqrt(dist2(cue, t)),
      dir = [(t[0] - cue[0]) / d, (t[1] - cue[1]) / d],
      reach = contact(cue, dir, t);
    return balls.every((p, i) => !p || i === CUE || i === id || contact(cue, dir, p) >= reach);
  });
}

const touchingBalls = (balls) =>
  balls[CUE]
    ? balls.flatMap((p, i) => (p && i !== CUE && dist2(p, balls[CUE]) <= (2 * R + TOUCH) ** 2 ? [i] : []))
    : [];

// Re-spot colours, highest value first. Returns the ids placed.
function respot(balls, ids) {
  const order = [...new Set(ids)].filter(isColour).sort((a, b) => b - a);
  for (const id of order) balls[id] = null;
  for (const id of order) {
    const own = SPOTS[id];
    let pos = free(balls, own, id) ? own : null;
    // Own spot occupied: the highest-value spot that is free.
    if (!pos) {
      const spare = [...COLOURS].reverse().find((c) => free(balls, SPOTS[c], id));
      if (spare) pos = SPOTS[spare];
    }
    // Every spot occupied: as near its own spot as possible, towards the top cushion.
    for (let x = own[0]; !pos && x <= TABLE.length - R; x += 0.25)
      if (free(balls, [x, own[1]], id)) pos = [x, own[1]];
    // No room there either: as near as possible on the same line, towards baulk.
    for (let x = own[0]; !pos && x >= R; x -= 0.25) if (free(balls, [x, own[1]], id)) pos = [x, own[1]];
    balls[id] = [...(pos ?? own)];
  }
  return order;
}

// ------------------------------------------------------------------- play

/** Place the cue ball in the D while it is in hand. */
export function placeCue(state, x, y) {
  if (state.over || state.awaiting) throw new Error("The frame is not in play");
  if (!state.inHand) throw new Error("The cue ball is not in hand");
  if (!legalCuePlacement(state, x, y)) throw new Error("The cue ball must go in the D, touching no ball");
  const s = clone(state);
  s.balls[CUE] = [x, y];
  s.touching = [];
  return s;
}

function endBreak(s) {
  if (s.break > 0) s.breaks[s.turn].push(s.break);
  s.break = 0;
  s.breakPots = [];
}

function endFrame(s, loserOnTie = null) {
  const [a, b] = s.scores;
  if (a === b && loserOnTie == null) {
    // Scores level with the black gone or fouled: re-spot the black.
    s.balls = Array(22).fill(null);
    s.balls[BLACK] = [...SPOTS[BLACK]];
    Object.assign(s, {
      phase: "sequence",
      inHand: true,
      freeBall: false,
      touching: [],
      afterFoul: null,
      respot: true,
      awaiting: "respot-choice",
    });
    return;
  }
  s.over = true;
  s.winner = loserOnTie != null ? other(loserOnTie) : a > b ? 0 : 1;
  s.freeBall = false;
  s.afterFoul = null;
}

/**
 * After a tied frame the black is re-spotted and the players draw lots. The
 * winner of the draw decides who plays first; pass that player here.
 */
export function chooseRespotBreaker(state, player) {
  if (state.awaiting !== "respot-choice") throw new Error("No re-spotted black is waiting");
  const s = clone(state);
  s.turn = player ? 1 : 0;
  s.awaiting = null;
  return s;
}

/** `player` concedes the frame. */
export function concede(state, player) {
  if (state.over) throw new Error("The frame is over");
  const s = clone(state);
  endBreak(s);
  s.over = true;
  s.winner = other(player);
  s.awaiting = null;
  s.afterFoul = null;
  s.freeBall = false;
  s.last = { player, conceded: true };
  return s;
}

/**
 * Settle one stroke.
 *
 * shot.nominated   Ball the striker declares. Needed for a colour after a red
 *                  (inferred from the first ball hit when left out) and for a free ball.
 * shot.firstHit    Id of the first ball the cue ball struck, an array when two
 *                  were struck together, or null when it hit nothing.
 * shot.potted      Ids of balls that entered a pocket. Include 0 for an in-off.
 * shot.offTable    Ids of balls forced off the table. Include 0 for the cue ball.
 * shot.positions   { id: [x, y] } resting places of balls that moved and stayed on the bed.
 * shot.infractions Other fouls seen by the table, such as "push", "double-hit",
 *                  "jump", "moved-touching-ball" or "balls-moving".
 * shot.missWaived  True when the table judges that no attempt could reach the ball on.
 */
export function applyShot(state, shot = {}) {
  if (state.over) throw new Error("The frame is over");
  if (state.awaiting) throw new Error("Choose who plays the re-spotted black first");
  if (!state.balls[CUE]) throw new Error("Place the cue ball in the D first");

  const s = clone(state),
    player = s.turn,
    rival = other(player),
    before = { balls: clone(state.balls), phase: state.phase, inHand: state.inHand, freeBall: state.freeBall },
    scoresBefore = [...state.scores],
    remainingBefore = pointsRemaining(state),
    onlyBlack = state.phase === "sequence" && coloursLeft(state).length === 1,
    potted = [...new Set(list(shot.potted))],
    offTable = [...new Set(list(shot.offTable))].filter((id) => !potted.includes(id)),
    infractions = list(shot.infractions);

  for (const id of [...potted, ...offTable, ...list(shot.firstHit), ...list(shot.nominated)])
    if (!Number.isInteger(id) || id < 0 || id > 21 || !state.balls[id]) throw new Error(`Ball ${id} is not on the table`);
  if (shot.nominated === CUE) throw new Error("The cue ball cannot be nominated");

  // What is on for this stroke.
  const real = ballOn(state);
  let nominated = shot.nominated ?? null;
  if (state.phase === "colour" && nominated == null) nominated = list(shot.firstHit).find(isColour) ?? null;
  const freeBall = state.freeBall && nominated != null && !real.includes(nominated) ? nominated : null;
  let on, onValue;
  if (state.phase === "colour") {
    on = isColour(nominated) ? [nominated] : [];
    onValue = on.length ? value(nominated) : 7;
  } else {
    on = freeBall != null ? [...real, freeBall] : real;
    onValue = state.phase === "red" ? 1 : value(real[0]);
  }

  // Touching ball: playing away from a ball on counts as having hit it.
  let hits = list(shot.firstHit);
  const movedTouching = infractions.includes("moved-touching-ball");
  const touchingOn = state.touching.find((id) => on.includes(id));
  if (touchingOn != null && !movedTouching) hits = [touchingOn];

  // Where the balls lie now.
  for (const [id, pos] of Object.entries(shot.positions ?? {})) if (s.balls[id]) s.balls[id] = [pos[0], pos[1]];
  for (const id of [...potted, ...offTable]) s.balls[id] = null;

  // Fouls. Each reason carries the value that sets the penalty.
  const reasons = [];
  const foul = (code, points) => reasons.push({ code, points });
  for (const code of infractions) foul(code, SEVEN.has(code) ? 7 : onValue);
  let missedBallOn = false;
  if (!hits.length) {
    foul(state.phase === "colour" && !on.length ? "not-nominated" : "no-ball-hit", onValue);
    missedBallOn = true;
  } else {
    const wrong = hits.filter((id) => !on.includes(id));
    if (wrong.length) {
      foul("wrong-ball-first", Math.max(...wrong.map(value)));
      missedBallOn = true;
    }
  }
  if (potted.includes(CUE)) foul("in-off", onValue);
  if (offTable.includes(CUE)) foul("cue-ball-off-table", onValue);
  const objectPots = potted.filter((id) => id !== CUE);
  const wrongPots = objectPots.filter((id) => !on.includes(id));
  if (wrongPots.length) foul("potted-ball-not-on", Math.max(...wrongPots.map(value)));
  const flown = offTable.filter((id) => id !== CUE);
  if (flown.length) foul("ball-off-table", Math.max(...flown.map(value)));

  // It is a foul to leave the opponent snookered behind a free ball, unless
  // only pink and black remain.
  if (!reasons.length && freeBall != null && !objectPots.length) {
    const left = s.balls.flatMap((p, i) => (p && i !== CUE ? [i] : []));
    const pinkAndBlack = left.length === 2 && left.includes(PINK) && left.includes(BLACK);
    const nextOn = redsLeft(s).length ? redsLeft(s) : coloursLeft(s).slice(0, 1);
    if (!pinkAndBlack && snookeredFrom(s.balls, s.balls[CUE], nextOn)) {
      const lifted = clone(s.balls);
      lifted[freeBall] = null;
      if (!snookeredFrom(lifted, lifted[CUE], nextOn)) foul("snookered-behind-free-ball", onValue);
    }
  }

  s.strokes += 1;
  s.inHand = false;
  s.freeBall = false;
  s.afterFoul = null;
  s.missRun = 0;
  s.warned = false;
  const last = {
    player,
    nominated,
    freeBall,
    foul: reasons.length > 0,
    reasons: reasons.map((r) => r.code),
    penalty: 0,
    scored: 0,
    potted,
    respotted: [],
    miss: false,
    frameOver: false,
  };
  s.last = last;

  if (reasons.length) {
    const penalty = Math.max(4, onValue, ...reasons.map((r) => r.points));
    last.penalty = penalty;
    s.scores[rival] += penalty;
    endBreak(s);
    // Reds stay down after a foul. Colours come back.
    last.respotted = respot(s.balls, [...objectPots, ...flown]);
    if (!s.balls[CUE]) s.inHand = true;
    s.turn = rival;
    s.phase = redsLeft(s).length ? "red" : "sequence";
    s.touching = touchingBalls(s.balls);

    if (onlyBlack) {
      last.frameOver = true;
      endFrame(s);
      return s;
    }

    // Foul and a miss.
    const fullBall = !before.inHand && fullBallAvailable(before.balls, on);
    const lead = (scores, remaining) => Math.abs(scores[0] - scores[1]) >= remaining;
    const snookersWanted = lead(scoresBefore, remainingBefore) || lead(s.scores, pointsRemaining(s));
    const repeat = state.missRun > 0 && fullBall;
    const miss = missedBallOn && !shot.missWaived && (repeat || !snookersWanted);
    const missRun = miss && fullBall ? state.missRun + 1 : 0;
    last.miss = miss;
    if (missRun >= 3) {
      // Third miss in a row from the same position with a full ball available.
      last.frameOver = true;
      last.reasons.push("three-misses");
      endFrame(s, player);
      return s;
    }
    s.freeBall = isSnookered(s);
    s.afterFoul = { offender: player, penalty, miss, missRun, freeBall: s.freeBall, snapshot: before };
    return s;
  }

  // A fair stroke.
  let scored = 0;
  const back = [];
  if (state.phase === "red") {
    scored = objectPots.length;
    if (freeBall != null && objectPots.includes(freeBall)) back.push(freeBall);
  } else if (state.phase === "colour") {
    if (objectPots.length) {
      scored = onValue;
      back.push(nominated);
    }
  } else if (objectPots.length) {
    scored = onValue;
    if (freeBall != null && objectPots.includes(freeBall)) back.push(freeBall);
  }
  last.respotted = respot(s.balls, back);
  last.scored = scored;

  if (scored) {
    s.scores[player] += scored;
    s.break += scored;
    s.breakPots.push(...objectPots);
    s.highBreak[player] = Math.max(s.highBreak[player], s.break);
    if (state.phase === "red") s.phase = "colour";
    else if (state.phase === "colour") s.phase = redsLeft(s).length ? "red" : "sequence";
    if (onlyBlack || (s.phase === "sequence" && !coloursLeft(s).length)) {
      endBreak(s);
      last.frameOver = true;
      endFrame(s);
      return s;
    }
  } else {
    endBreak(s);
    s.turn = rival;
    s.phase = redsLeft(s).length ? "red" : "sequence";
  }
  s.touching = touchingBalls(s.balls);
  return s;
}

/** After a foul: the incoming player asks the offender to play again from where the balls lie. */
export function putBack(state) {
  if (!state.afterFoul || state.over) throw new Error("There is no foul to answer");
  const s = clone(state);
  s.turn = state.afterFoul.offender;
  s.freeBall = false;
  s.afterFoul = null;
  return s;
}

/**
 * After a foul and a miss: the balls go back where they were and the offender
 * plays the stroke again. `warned` is set when one more miss loses the frame.
 */
export function replaceBalls(state) {
  if (!state.afterFoul?.miss || state.over) throw new Error("No miss was called");
  const s = clone(state),
    { offender, missRun, snapshot } = state.afterFoul;
  s.balls = snapshot.balls;
  s.phase = snapshot.phase;
  s.inHand = snapshot.inHand;
  s.freeBall = snapshot.freeBall;
  s.touching = touchingBalls(s.balls);
  s.turn = offender;
  s.missRun = missRun;
  s.warned = missRun >= 2;
  s.afterFoul = null;
  return s;
}
