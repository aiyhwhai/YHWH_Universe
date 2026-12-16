// Moonpool snooker practice routines and trick-shot challenges.
//
// Each setup is a plain description of the balls; `setup` turns it into a
// snooker.js frame. Trick shots are judged on one stroke with `judge`.
// Practice routines are judged on the break the player builds.
import {
  newFrame,
  SPOTS,
  COLOURS,
  REDS,
  YELLOW,
  GREEN,
  BROWN,
  BLUE,
  PINK,
  BLACK,
  TABLE,
  isSnookered,
} from "./snooker.js?v=70fdfeb2012e";

const R = TABLE.ballRadius,
  L = TABLE.length,
  W = TABLE.width,
  MID = W / 2;

/** A frame with only the listed balls. `cue` places the cue ball, or it is in hand. */
export function setup({ balls = {}, cue = null, phase = null }) {
  const s = newFrame();
  s.balls = Array(22).fill(null);
  for (const [id, p] of Object.entries(balls)) s.balls[id] = [...p];
  if (cue) {
    s.balls[0] = [...cue];
    s.inHand = false;
  }
  const reds = REDS.some((id) => s.balls[id]);
  s.phase = phase ?? (reds ? "red" : "sequence");
  return s;
}

const onSpots = (...ids) => Object.fromEntries(ids.map((id) => [id, SPOTS[id]]));

// Every red on the line from just above the blue to the top cushion.
function lineUp() {
  const balls = onSpots(...COLOURS),
    step = (SPOTS[BLACK][0] - 80 - (SPOTS[BLUE][0] + 70)) / 14;
  REDS.forEach((id, i) => {
    let x = SPOTS[BLUE][0] + 70 + i * step;
    // Keep the pink and black spots free.
    if (Math.abs(x - SPOTS[PINK][0]) < 2 * R + 4) x += 2 * R + 6;
    balls[id] = [x, MID];
  });
  return balls;
}

/** Practice routines. Tiers are break scores for bronze, silver and gold. */
export const ROUTINES = [
  {
    id: "free-table",
    name: "Free table",
    brief:
      "A full rack to yourself. Undo any stroke, re-rack whenever you like and try every shot in the book.",
    balls: () => null,
    tiers: null,
  },
  {
    id: "line-up",
    name: "The line-up",
    brief:
      "Fifteen reds down the spine of the table. Pot red, colour, red until the table is clear. One visit.",
    balls: lineUp,
    tiers: [20, 50, 100],
  },
  {
    id: "colours",
    name: "Colours clearance",
    brief:
      "Yellow to black in order with the cue ball in hand. Clear all six for 27.",
    balls: () => onSpots(...COLOURS),
    tiers: [9, 18, 27],
  },
];

// A few handy places.
const D = SPOTS[BROWN];

/**
 * Trick shots. `goal` names what must happen on the one stroke; `allowFoul`
 * lets a challenge ignore a foul that is part of the trick.
 */
export const TRICKS = [
  {
    id: "moon-landing",
    name: "Moon landing",
    brief: "Black off its spot into the top left corner. Keep the cue ball on the table.",
    balls: { [BLACK]: SPOTS[BLACK] },
    cue: [L - 900, MID + 260],
    goal: { pot: [BLACK], pocket: [2] },
    tip: "Aim the ghost ball, not the black. Medium pace is plenty.",
  },
  {
    id: "middle-cut",
    name: "Middle cut",
    brief: "Cut the red into the left middle pocket.",
    balls: { 1: [L / 2 + 210, 300] },
    cue: [L / 2 - 420, 760],
    goal: { pot: [1], pocket: [1] },
    tip: "The thinner the cut, the further left of the red you aim.",
  },
  {
    id: "screw-back",
    name: "Screw back",
    brief: "Pot the pink into the top right corner and screw the cue ball back past the blue spot.",
    balls: { [PINK]: [L - 330, W - 330], [BLACK]: SPOTS[BLACK] },
    cue: [L - 750, W - 750],
    goal: { pot: [PINK], cueBehind: L / 2 },
    tip: "Strike low on the cue ball with plenty of pace.",
  },
  {
    id: "double-blue",
    name: "Double the blue",
    brief: "Bank the blue off the side cushion into the right middle pocket.",
    balls: { [BLUE]: [L / 2 - 400, 500] },
    cue: [L / 2 - 524, 1189],
    goal: { pot: [BLUE], pocket: [4], cushionFirst: BLUE },
    tip: "Send the blue straight at the near cushion, a touch towards the pocket.",
  },
  {
    id: "plant",
    name: "The plant",
    brief: "Two reds touching in line with the corner. Hit the first, pot the second.",
    balls: { 1: [L - 520, 520], 2: [L - 520 + 2 * R * 0.7071, 520 - 2 * R * 0.7071] },
    cue: [L - 1350, 1050],
    goal: { pot: [2], first: 1 },
    tip: "Touching balls in line with a pocket: any contact on the first sends the second.",
  },
  {
    id: "two-in-one",
    name: "Two in one",
    brief: "One red hangs over the middle pocket, one over the corner. Pot both with one stroke.",
    balls: { 1: [L / 2 + 8, 42], 2: [L - 55, 60] },
    cue: [L / 2 - 420, 330],
    goal: { potCount: 2 },
    tip: "Clip the first red in and let the cue ball run on along the cushion.",
  },
  {
    id: "escape",
    name: "Escape artist",
    brief: "Snookered behind the brown. Hit the red first, off as many cushions as you need.",
    balls: {
      1: [1500, 480],
      [BROWN]: [D[0] + 70, D[1]],
      [GREEN]: SPOTS[GREEN],
      [YELLOW]: SPOTS[YELLOW],
    },
    cue: [D[0] - 2 * R - 40, D[1] + 20],
    goal: { first: 1 },
    tip: "Pick a cushion and use the angle in equals angle out.",
  },
  {
    id: "lay-snooker",
    name: "Lay a snooker",
    brief: "Hit the red and leave the cue ball hidden from every red behind the green.",
    balls: {
      1: [2900, 300],
      2: [3100, 1500],
      [GREEN]: SPOTS[GREEN],
      [BROWN]: SPOTS[BROWN],
      [YELLOW]: SPOTS[YELLOW],
    },
    cue: [2300, 700],
    goal: { first: 1, snooker: true },
    tip: "Gently does it: a thin contact and enough pace to come back to baulk.",
  },
  {
    id: "three-rails",
    name: "Around the world",
    brief: "Hit the yellow off at least three cushions.",
    balls: { [YELLOW]: [600, 300], [BLACK]: SPOTS[BLACK] },
    cue: [2600, 1300],
    phase: "sequence",
    goal: { first: YELLOW, cushionsBefore: 3 },
    tip: "Side spin bends the angle off each cushion.",
  },
];

/** The frame a challenge starts from. */
export const trickFrame = (trick) =>
  setup({ balls: trick.balls, cue: trick.cue, phase: trick.phase });
export const routineFrame = (routine) => {
  const balls = routine.balls();
  return balls ? setup({ balls }) : newFrame();
};

// Cushions the cue ball touched before it first struck a ball.
export function cushionsBeforeContact(events) {
  let n = 0;
  for (const [, kind, a] of events) {
    if (a !== 0) continue;
    if (kind === "ball") break;
    if (kind === "cushion") n++;
  }
  return n;
}
// Whether `id` touched a cushion before dropping.
function cushionedBeforePot(events, id) {
  let rail = false;
  for (const [, kind, a] of events) {
    if (a !== id) continue;
    if (kind === "cushion") rail = true;
    if (kind === "pot") return rail;
  }
  return false;
}

/**
 * Judge one stroke of a trick shot. `played` is what playStroke returned.
 * Returns { done, reason } where reason says what went wrong.
 */
export function judge(trick, played) {
  const g = trick.goal,
    { result, next } = played,
    last = next.last;
  const first = Array.isArray(result.firstHit) ? result.firstHit[0] : result.firstHit;
  if (!trick.allowFoul && last.foul)
    return { done: false, reason: "Foul · " + last.reasons[0].replaceAll("-", " ") };
  if (g.first != null && first !== g.first) return { done: false, reason: "Hit the wrong ball first" };
  if (g.cushionsBefore && cushionsBeforeContact(result.events) < g.cushionsBefore)
    return { done: false, reason: "Not enough cushions" };
  for (const id of g.pot ?? [])
    if (!result.potted.includes(id)) return { done: false, reason: "Not potted" };
  if (g.pocket) {
    const at = result.potted.indexOf(g.pot[0]);
    if (!g.pocket.includes(result.pockets[at])) return { done: false, reason: "Wrong pocket" };
  }
  if (g.potCount && result.potted.filter(Boolean).length < g.potCount)
    return { done: false, reason: result.potted.length ? "Only one went in" : "Nothing went in" };
  if (g.cushionFirst != null && !cushionedBeforePot(result.events, g.cushionFirst))
    return { done: false, reason: "Straight in, not a double" };
  if (g.cueBehind != null) {
    const cue = next.balls[0];
    if (!cue || cue[0] > g.cueBehind) return { done: false, reason: "Not back past the blue spot" };
  }
  if (g.snooker && (next.turn === last.player || !isSnookered(next)))
    return { done: false, reason: "Not snookered" };
  return { done: true, reason: "" };
}

/** Medal tier for a trick from the attempt it was made on: gold first time. */
export const trickTier = (attempt) => (attempt <= 1 ? 3 : attempt === 2 ? 2 : attempt === 3 ? 1 : 0);

/** Medal tier for a practice break. */
export const routineTier = (routine, score) =>
  routine.tiers ? routine.tiers.filter((t) => score >= t).length : 0;

/** Medal tier for beating the computer: any win, a 20 break, a 50 break. */
export const matchTier = (won, high) => (!won ? 0 : high >= 50 ? 3 : high >= 20 ? 2 : 1);
