// Moonpool snooker rules.
//
// A pure rules engine for one frame of snooker: 15 reds, 6 colours, re-spotting,
// fouls, foul and a miss, free ball, touching ball, the re-spotted black and
// break scoring. It follows the WPBSA Official Rules of Snooker (May 2022 book
// with the August 2024 updates); "S3 R12" below means Section 3, Rule 12.
//
// The module holds no physics and no rendering. The table simulation reports
// what happened in a stroke and `applyShot` returns the next frame state. Every
// state is plain JSON and no function changes its argument, so the same module
// can settle strokes in the browser and on the server.
//
// Units are millimetres on a full-size table. `x` runs along the table from the
// baulk cushion (0) to the top cushion (TABLE.length). `y` runs across it and
// grows to the right as seen from the baulk end.
//
// A frame state holds:
//   balls      [x, y] for each ball id, or null when it is off the table
//   turn       player to play, 0 or 1
//   scores     [player 0, player 1]
//   phase      "red" (a red is on), "colour" (any colour, after a red) or
//              "sequence" (the colours in order)
//   inHand     the striker may place the cue ball in the D with `placeCue`
//   freeBall   the striker may nominate any ball as a free ball
//   touching   balls the cue ball is touching
//   break, breakPots, breaks, highBreak   scoring for this visit and the frame
//   afterFoul  set after a foul: the incoming player may play on, call
//              `putBack`, or call `replaceBalls` when `afterFoul.miss` is true
//   missRun    misses already made from this replaced position
//   warned     one more miss from this position loses the frame
//   respot     the frame went to a re-spotted black
//   awaiting   "respot-choice" when `chooseRespotBreaker` must be called
//   over, winner
//   strokes    strokes played in the frame
//   last       what the latest stroke did, for the scoreboard and commentary

export const TABLE = {
  length: 3569,
  width: 1778,
  baulk: 737,
  dRadius: 292,
  ballRadius: 26.25,
};
const R = TABLE.ballRadius,
  MID = TABLE.width / 2,
  // Balls whose surfaces are closer than this are touching.
  TOUCH = 0.05,
  // How close to its extreme edges a ball is tested when looking for a snooker.
  EDGE = 0.999;

export const CUE = 0,
  YELLOW = 16,
  GREEN = 17,
  BROWN = 18,
  BLUE = 19,
  PINK = 20,
  BLACK = 21;
export const REDS = Array.from({ length: 15 }, (_, i) => i + 1);
export const COLOURS = [YELLOW, GREEN, BROWN, BLUE, PINK, BLACK];
const NAMES = {
  [YELLOW]: "yellow",
  [GREEN]: "green",
  [BROWN]: "brown",
  [BLUE]: "blue",
  [PINK]: "pink",
  [BLACK]: "black",
};

export const isRed = (id) => id >= 1 && id <= 15;
export const isColour = (id) => id >= YELLOW && id <= BLACK;
/** Points value of a ball: red 1, yellow 2 … black 7. */
export const value = (id) => (isRed(id) ? 1 : isColour(id) ? id - 14 : 0);
export const nameOf = (id) =>
  id === CUE ? "cue ball" : isRed(id) ? "red" : (NAMES[id] ?? "");

// The D reads green, brown, yellow from left to right seen from the baulk end.
export const SPOTS = {
  [YELLOW]: [TABLE.baulk, MID + TABLE.dRadius],
  [GREEN]: [TABLE.baulk, MID - TABLE.dRadius],
  [BROWN]: [TABLE.baulk, MID],
  [BLUE]: [TABLE.length / 2, MID],
  [PINK]: [TABLE.length * 0.75, MID],
  [BLACK]: [TABLE.length - 324, MID],
};

const clone = (v) => JSON.parse(JSON.stringify(v));
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const other = (p) => 1 - p;
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const unique = (v) => [...new Set(list(v))];
const objectBalls = (balls) =>
  balls.flatMap((p, i) => (p && i !== CUE ? [i] : []));

/** Opening positions: reds packed behind the pink, colours on their spots, no cue ball. */
export function rackPositions() {
  const balls = Array(22).fill(null);
  const pitch = 2 * R + 0.02,
    apex = SPOTS[PINK][0] + 2 * R + 0.5;
  let n = 1;
  for (let row = 0; row < 5; row++)
    for (let k = 0; k <= row; k++)
      balls[n++] = [
        apex + row * pitch * (Math.sqrt(3) / 2),
        MID + (k - row / 2) * pitch,
      ];
  for (const c of COLOURS) balls[c] = [...SPOTS[c]];
  return balls;
}

/** A new frame. `first` (0 or 1) breaks off with the cue ball in hand. */
export function newFrame({ first = 0 } = {}) {
  return {
    balls: rackPositions(),
    turn: first ? 1 : 0,
    scores: [0, 0],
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
 * The balls that are on. In the "colour" phase this is every colour on the
 * table: the striker picks one with `shot.nominated`.
 */
export function ballOn(state) {
  if (state.over) return [];
  if (state.phase === "red") return redsLeft(state);
  if (state.phase === "colour") return coloursLeft(state);
  return coloursLeft(state).slice(0, 1);
}

/**
 * The balls the striker may declare for the next stroke. With a free ball that
 * is every object ball on the table.
 */
export function nominations(state) {
  if (state.over || state.awaiting) return [];
  return state.freeBall ? objectBalls(state.balls) : ballOn(state);
}

/**
 * Points `player` could still score from the table. A striker who has just
 * potted a red also has the colour that follows it.
 */
export function pointsRemaining(state, player = state.turn) {
  if (state.over) return 0;
  const reds = redsLeft(state).length;
  if (state.phase === "colour")
    return reds * 8 + 27 + (player === state.turn ? 7 : 0);
  if (reds) return reds * 8 + 27;
  return coloursLeft(state).reduce((sum, c) => sum + value(c), 0);
}

/**
 * How many penalties `player` needs before the balls left can at least level
 * the frame. 0 when the frame can be won or tied from the table.
 */
export function snookersNeeded(state, player) {
  if (state.over) return 0;
  const short =
    state.scores[other(player)] -
    state.scores[player] -
    pointsRemaining(state, player);
  if (short <= 0) return 0;
  const on = state.phase === "sequence" ? value(ballOn(state)[0] ?? 0) : 0;
  return Math.ceil(short / Math.max(4, on));
}

// A player needs penalty points when the balls left cannot level the scores.
const needsPenaltyPoints = (state) =>
  [0, 1].some(
    (p) => state.scores[other(p)] - state.scores[p] > pointsRemaining(state, p),
  );

// ---------------------------------------------------------------- geometry

const clear = (balls, pos, except) =>
  balls.every((p, i) => !p || i === except || gap(p, pos) > 2 * R + TOUCH);

/** True when the cue ball may be placed at (x, y): on or within the D and touching nothing. */
export function legalCuePlacement(state, x, y) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x <= TABLE.baulk + 1e-6 &&
    gap([x, y], SPOTS[BROWN]) <= TABLE.dRadius + 1e-6 &&
    clear(state.balls, [x, y], CUE)
  );
}

// How far the cue ball travels along `dir` before it meets `ball`.
function contact(from, dir, ball) {
  const ox = ball[0] - from[0],
    oy = ball[1] - from[1],
    along = ox * dir[0] + oy * dir[1],
    off2 = ox * ox + oy * oy - along * along,
    reach2 = 4 * R * R;
  if (along <= 0 || off2 >= reach2) return Infinity;
  return along - Math.sqrt(reach2 - off2);
}

// The `blockers` that obstruct any part of the straight path from `cue` to
// `target`, from one extreme edge of the target to the other.
function obstructing(balls, cue, target, blockers) {
  const t = balls[target],
    d = gap(cue, t);
  if (d <= 2 * R + TOUCH) return [];
  const mid = Math.atan2(t[1] - cue[1], t[0] - cue[0]),
    half = Math.asin((2 * R) / d) * EDGE,
    angles = [];
  for (let k = 0; k <= 64; k++) angles.push(mid + half * (k / 32 - 1));
  // A ball that only clips the path does so beside its own edge: test there too.
  for (const b of blockers) {
    const p = balls[b],
      db = gap(cue, p);
    if (db <= 2 * R) continue;
    const centre = Math.atan2(p[1] - cue[1], p[0] - cue[0]),
      spread = Math.asin((2 * R) / db) * EDGE;
    for (const a of [centre - spread, centre + spread]) {
      const turn = Math.atan2(Math.sin(a - mid), Math.cos(a - mid));
      if (Math.abs(turn) < half) angles.push(mid + turn);
    }
  }
  const found = new Set();
  for (const a of angles) {
    const dir = [Math.cos(a), Math.sin(a)],
      reach = contact(cue, dir, t);
    for (const b of blockers)
      if (!found.has(b) && contact(cue, dir, balls[b]) < reach) found.add(b);
  }
  return [...found];
}

// For each ball on, the balls not on that obstruct it. Null when the cue ball
// is not snookered, that is when some ball on can be hit on both extreme edges.
function snookers(balls, cue, on) {
  const targets = on.filter((id) => balls[id]);
  if (!targets.length) return null;
  const blockers = objectBalls(balls).filter((id) => !targets.includes(id));
  const out = [];
  for (const id of targets) {
    const by = obstructing(balls, cue, id, blockers);
    if (!by.length) return null;
    out.push(by);
  }
  return out;
}

// The effective snookering ball is the obstructing ball nearest the cue ball,
// or several when they are equally near (S2 R17).
function effective(balls, cue, ids) {
  const near = Math.min(...ids.map((id) => gap(cue, balls[id])));
  return ids.filter((id) => gap(cue, balls[id]) - near < 1e-6);
}

// Whether `ball` is the effective snookering ball on every ball in `on`. When
// reds are hidden by different balls there is no effective snookering ball.
function snookeredBy(balls, on, ball) {
  const cue = balls[CUE],
    by = snookers(balls, cue, on);
  return (
    by !== null && by.every((ids) => effective(balls, cue, ids).includes(ball))
  );
}

// Places on and within the D to try for a cue ball in hand.
function dPositions(balls) {
  const [cx, cy] = SPOTS[BROWN],
    r = TABLE.dRadius,
    out = [];
  const add = (x, y) => {
    if (clear(balls, [x, y], CUE)) out.push([x, y]);
  };
  for (let a = 0; a <= 180; a += 2) {
    const turn = (a * Math.PI) / 180;
    add(cx - r * Math.sin(turn), cy - r * Math.cos(turn));
  }
  for (let y = cy - r; y <= cy + r; y += 8) add(cx, y);
  for (let x = cx - 12; x > cx - r; x -= 12)
    for (let y = cy - r; y <= cy + r; y += 12)
      if (gap([x, y], [cx, cy]) < r) add(x, y);
  return out;
}

/**
 * True when the cue ball cannot be played in a straight line to both extreme
 * edges of any ball in `on`, because balls not on are in the way (S2 R17).
 * With the cue ball in hand that must hold from everywhere in the D. Cushions
 * and pocket jaws never snooker and are not modelled here.
 */
export function isSnookered(state, on = ballOn(state)) {
  const { balls } = state;
  if (state.inHand || !balls[CUE])
    return dPositions(balls).every((p) => snookers(balls, p, on) !== null);
  return snookers(balls, balls[CUE], on) !== null;
}

// The position that starts the run of misses that can lose a frame (S3 R14(d)):
// central, full-ball contact is open on a ball that is or could be on. For a
// red that means a full diameter no colour obstructs. A touching ball counts.
function fullBallAvailable(state) {
  const { balls } = state,
    cue = balls[CUE],
    on = ballOn(state);
  if (!cue || state.inHand) return false;
  if (state.touching.some((id) => on.includes(id))) return true;
  const colours = COLOURS.filter((c) => balls[c] && !on.includes(c));
  return on.some((id) => {
    if (isRed(id)) return !obstructing(balls, cue, id, colours).length;
    const d = gap(cue, balls[id]),
      dir = [(balls[id][0] - cue[0]) / d, (balls[id][1] - cue[1]) / d],
      reach = contact(cue, dir, balls[id]);
    return objectBalls(balls).every(
      (b) => b === id || contact(cue, dir, balls[b]) >= reach,
    );
  });
}

const touchingBalls = (balls) =>
  balls[CUE]
    ? objectBalls(balls).filter(
        (id) => gap(balls[id], balls[CUE]) <= 2 * R + TOUCH,
      )
    : [];

// The nearest place to a spot along the table's length that touches no ball.
// `towards` is 1 for the top cushion and -1 for baulk.
function nearestAlong(balls, id, [x0, y0], towards) {
  const room = 2 * R + TOUCH + 1e-6,
    stops = [x0];
  balls.forEach((p, i) => {
    if (!p || i === id) return;
    const dy = Math.abs(p[1] - y0);
    if (dy < room)
      stops.push(p[0] + towards * Math.sqrt(room * room - dy * dy));
  });
  return (
    stops
      .filter((x) => (x - x0) * towards >= 0 && x >= R && x <= TABLE.length - R)
      .sort((a, b) => (a - b) * towards)
      .map((x) => [x, y0])
      .find((pos) => clear(balls, pos, id)) ?? null
  );
}

// Re-spot colours, highest value first (S3 R7). Returns the ids placed.
function respot(balls, ids) {
  const order = [...new Set(ids)].filter(isColour).sort((a, b) => b - a);
  for (const id of order) balls[id] = null;
  for (const id of order) {
    const own = SPOTS[id];
    let pos = clear(balls, own, id) ? own : null;
    // Own spot occupied: the highest-value spot that is free.
    if (!pos) {
      const spare = [...COLOURS]
        .reverse()
        .find((c) => clear(balls, SPOTS[c], id));
      if (spare) pos = SPOTS[spare];
    }
    // Every spot occupied: as near its own spot as possible, towards the top
    // cushion. With no room there, pink and black go below their spot instead.
    pos ??= nearestAlong(balls, id, own, 1);
    pos ??= nearestAlong(balls, id, own, -1);
    balls[id] = [...(pos ?? own)];
  }
  return order;
}

// ------------------------------------------------------------------- play

/** Place the cue ball in the D while it is in hand. */
export function placeCue(state, x, y) {
  if (state.over || state.awaiting) throw new Error("The frame is not in play");
  if (!state.inHand) throw new Error("The cue ball is not in hand");
  if (!legalCuePlacement(state, x, y))
    throw new Error("The cue ball must go in the D, touching no ball");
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

// End the frame, or re-spot the black when the scores are level (S3 R4).
// `forfeitBy` loses the frame whatever the scores.
function endFrame(s, forfeitBy = null) {
  endBreak(s);
  Object.assign(s, {
    freeBall: false,
    afterFoul: null,
    missRun: 0,
    warned: false,
  });
  const [a, b] = s.scores;
  if (forfeitBy == null && a === b) {
    s.balls = Array(22).fill(null);
    s.balls[BLACK] = [...SPOTS[BLACK]];
    Object.assign(s, {
      phase: "sequence",
      inHand: true,
      touching: [],
      respot: true,
      awaiting: "respot-choice",
    });
    if (s.last) s.last.blackRespotted = true;
    return s;
  }
  s.over = true;
  s.winner = forfeitBy != null ? other(forfeitBy) : a > b ? 0 : 1;
  if (s.last) s.last.frameOver = true;
  return s;
}

/**
 * After a tied frame the black is re-spotted and the players draw lots. The
 * winner of the draw decides who plays first; pass that player here.
 */
export function chooseRespotBreaker(state, player) {
  if (state.awaiting !== "respot-choice")
    throw new Error("No re-spotted black is waiting");
  const s = clone(state);
  s.turn = player ? 1 : 0;
  s.awaiting = null;
  return s;
}

/** `player` concedes the frame. The engine does not judge whether it is too early to. */
export function concede(state, player) {
  if (state.over) throw new Error("The frame is over");
  const s = clone(state);
  endBreak(s);
  Object.assign(s, {
    over: true,
    winner: other(player ? 1 : 0),
    awaiting: null,
    afterFoul: null,
    freeBall: false,
    last: { player: player ? 1 : 0, conceded: true, frameOver: true },
  });
  return s;
}

/**
 * Settle one stroke.
 *
 * shot.nominated   Ball the striker declares. Required for the colour after a
 *                  red. With a free ball, declaring a ball that is not on plays
 *                  it as the free ball.
 * shot.firstHit    Id of the first ball the cue ball struck, an array when two
 *                  were struck together, or nothing when it hit no ball.
 * shot.potted      Ids of balls that entered a pocket. Include 0 for an in-off.
 * shot.offTable    Ids of balls forced off the table. Include 0 for the cue ball.
 * shot.positions   { id: [x, y] } resting places of balls that moved and stayed
 *                  on the bed.
 * shot.infractions Other fouls the table saw, such as "push", "jump" or
 *                  "double-hit". An entry may be { code, ball } to name the ball
 *                  concerned. When the cue ball starts touching a ball and the
 *                  stroke moves that ball, report "moved-touching-ball".
 * shot.missWaived  True when no stroke could have reached the ball on, or to
 *                  apply a gentler house rule after a failed escape.
 */
export function applyShot(state, shot = {}) {
  if (state.over) throw new Error("The frame is over");
  if (state.awaiting)
    throw new Error("Choose who plays the re-spotted black first");
  if (!state.balls[CUE]) throw new Error("Place the cue ball in the D first");

  const potted = unique(shot.potted),
    offTable = unique(shot.offTable).filter((id) => !potted.includes(id)),
    reported = unique(shot.firstHit),
    infractions = list(shot.infractions).map((f) =>
      typeof f === "string" ? { code: f } : f,
    ),
    nominated = shot.nominated ?? null,
    named = [
      ...potted,
      ...offTable,
      ...reported,
      ...list(nominated),
      ...infractions.flatMap((f) => list(f.ball)),
    ];
  for (const id of named)
    if (!Number.isInteger(id) || !state.balls[id])
      throw new Error(`Ball ${id} is not on the table`);
  if (nominated === CUE || reported.includes(CUE))
    throw new Error("The cue ball cannot be nominated or hit first");
  if (state.phase === "colour" && nominated == null)
    throw new Error("Nominate a colour before the stroke");

  const s = clone(state),
    player = s.turn,
    rival = other(player),
    before = {
      balls: clone(state.balls),
      phase: state.phase,
      inHand: state.inHand,
    },
    onlyBlack = state.phase === "sequence" && coloursLeft(state).length === 1;

  // What is on for this stroke.
  const real = ballOn(state),
    freeBall =
      state.freeBall && nominated != null && !real.includes(nominated)
        ? nominated
        : null;
  let on, onValue;
  if (state.phase === "colour") {
    on = isColour(nominated) ? [nominated] : [];
    onValue = on.length ? value(nominated) : 7;
  } else {
    on = freeBall != null ? [...real, freeBall] : real;
    onValue = value(real[0]);
  }
  // A free ball must be struck first, alone or together with a ball on (S3 R12).
  const mustHit = freeBall != null ? [freeBall] : on;

  // Touching ball: playing away from a ball on counts as having hit it (S3 R8).
  const moved = infractions.some((f) => f.code === "moved-touching-ball"),
    touchingOn = state.touching.find((id) => mustHit.includes(id));
  const hits = touchingOn != null && !moved ? [touchingOn] : reported;

  // Where the balls lie now.
  for (const [id, pos] of Object.entries(shot.positions ?? {})) {
    if (!s.balls[id]) continue;
    if (!Array.isArray(pos) || ![pos[0], pos[1]].every(Number.isFinite))
      throw new Error(`Ball ${id} needs a resting place`);
    s.balls[id] = [pos[0], pos[1]];
  }
  for (const id of [...potted, ...offTable]) s.balls[id] = null;

  // Fouls (S3 R11). Each reason carries the highest ball value concerned.
  const reasons = [];
  const worth = (ids) => Math.max(0, ...ids.map(value));
  const foul = (code, points = 0) => reasons.push({ code, points });
  for (const f of infractions) {
    const pushed = f.code === "moved-touching-ball" ? state.touching : [];
    foul(f.code, worth(f.ball != null ? list(f.ball) : pushed));
  }
  // Playing at a red straight after a red costs seven: `onValue` is 7 here.
  if (state.phase === "colour" && !on.length) foul("reds-in-succession");
  const wrong = hits.filter((id) => !on.includes(id)),
    missedBallOn =
      !hits.length ||
      wrong.length > 0 ||
      !hits.some((id) => mustHit.includes(id));
  if (!hits.length) foul("no-ball-hit");
  else if (wrong.length) foul("wrong-ball-first", worth(wrong));
  else if (missedBallOn) foul("free-ball-not-first");
  if (potted.includes(CUE)) foul("in-off");
  if (offTable.includes(CUE)) foul("cue-ball-off-table");
  const objectPots = potted.filter((id) => id !== CUE),
    wrongPots = objectPots.filter((id) => !on.includes(id)),
    flown = offTable.filter((id) => id !== CUE);
  if (wrongPots.length) foul("potted-ball-not-on", worth(wrongPots));
  if (flown.length) foul("ball-off-table", worth(flown));

  // After a stroke that scores nothing it is a foul to leave the opponent
  // snookered by the free ball, unless only the black and one other colour
  // remain (S3 R12(b)).
  if (!reasons.length && freeBall != null && !objectPots.length) {
    const left = objectBalls(s.balls),
      lastTwo =
        left.length === 2 && left.includes(BLACK) && left.every(isColour),
      nextOn = redsLeft(s).length ? redsLeft(s) : coloursLeft(s).slice(0, 1);
    if (!lastTwo && snookeredBy(s.balls, nextOn, freeBall))
      foul("snookered-behind-free-ball");
  }

  Object.assign(s, {
    strokes: s.strokes + 1,
    inHand: false,
    freeBall: false,
    afterFoul: null,
    missRun: 0,
    warned: false,
  });
  const last = (s.last = {
    player,
    nominated,
    freeBall,
    firstHit: hits,
    foul: reasons.length > 0,
    reasons: reasons.map((r) => r.code),
    penalty: 0,
    scored: 0,
    potted,
    respotted: [],
    miss: false,
    frameOver: false,
    blackRespotted: false,
  });

  if (reasons.length) {
    // The highest penalty of the stroke, never less than four.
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
    if (onlyBlack) return endFrame(s);

    // Foul and a miss (S3 R14). No miss is called when a player needed penalty
    // points before or because of the stroke, except in a run of misses from a
    // position where full-ball contact was open.
    const running = state.missRun > 0,
      wanted = needsPenaltyPoints(state) || needsPenaltyPoints(s),
      miss = missedBallOn && (running || !(shot.missWaived || wanted));
    last.miss = miss;
    if (miss && state.warned) {
      last.reasons.push("missed-after-warning");
      return endFrame(s, player);
    }
    s.freeBall = isSnookered(s);
    s.afterFoul = {
      offender: player,
      penalty,
      miss,
      missRun:
        miss && (running || fullBallAvailable(state)) ? state.missRun + 1 : 0,
      snapshot: before,
    };
    return s;
  }

  // A fair stroke.
  let scored = 0;
  const back = [];
  if (objectPots.length) {
    // Each red counts, and so does a free ball potted as one. A colour, or a
    // free ball standing in for it, scores the value of the ball on once.
    scored = state.phase === "red" ? objectPots.length : onValue;
    if (state.phase === "colour") back.push(nominated);
    else if (objectPots.includes(freeBall)) back.push(freeBall);
  }
  last.respotted = respot(s.balls, back);
  last.scored = scored;

  if (scored) {
    s.scores[player] += scored;
    s.break += scored;
    s.breakPots.push(...objectPots);
    s.highBreak[player] = Math.max(s.highBreak[player], s.break);
    if (state.phase === "red") s.phase = "colour";
    else if (state.phase === "colour")
      s.phase = redsLeft(s).length ? "red" : "sequence";
    if (s.phase === "sequence" && !coloursLeft(s).length) return endFrame(s);
  } else {
    endBreak(s);
    s.turn = rival;
    s.phase = redsLeft(s).length ? "red" : "sequence";
  }
  s.touching = touchingBalls(s.balls);
  return s;
}

/**
 * After a foul: the incoming player asks the offender to play again from where
 * the balls lie. Any free ball lapses.
 */
export function putBack(state) {
  if (state.over || !state.afterFoul)
    throw new Error("There is no foul to answer");
  const s = clone(state);
  s.turn = s.afterFoul.offender;
  s.freeBall = false;
  s.afterFoul = null;
  return s;
}

/**
 * After a foul and a miss: every ball goes back where it was and the offender
 * plays again with the same ball on. Any free ball lapses (S3 R12(f)).
 * `warned` is set when one more miss from there loses the frame.
 */
export function replaceBalls(state) {
  if (state.over || !state.afterFoul?.miss)
    throw new Error("No miss was called");
  const s = clone(state),
    { offender, missRun, snapshot } = s.afterFoul;
  Object.assign(s, {
    balls: snapshot.balls,
    phase: snapshot.phase,
    inHand: snapshot.inHand,
    touching: touchingBalls(snapshot.balls),
    turn: offender,
    freeBall: false,
    missRun,
    warned: missRun >= 2,
    afterFoul: null,
  });
  return s;
}
