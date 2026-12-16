import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TABLE,
  SPOTS,
  CUE,
  REDS,
  COLOURS,
  YELLOW,
  GREEN,
  BROWN,
  BLUE,
  PINK,
  BLACK,
  value,
  nameOf,
  newFrame,
  rackPositions,
  ballOn,
  nominations,
  redsLeft,
  coloursLeft,
  pointsRemaining,
  snookersNeeded,
  legalCuePlacement,
  isSnookered,
  placeCue,
  applyShot,
  putBack,
  replaceBalls,
  chooseRespotBreaker,
  concede,
} from "../src/snooker.js";

const R = TABLE.ballRadius,
  D = 2 * R,
  MID = TABLE.width / 2;
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A frame in play holding only the balls given. `true` puts a colour on its spot.
function table(layout, extra = {}) {
  const s = newFrame();
  s.balls = Array(22).fill(null);
  for (const [id, pos] of Object.entries(layout))
    s.balls[id] = pos === true ? [...SPOTS[id]] : pos;
  s.inHand = false;
  return Object.assign(s, extra);
}
// A full rack in play with the cue ball in the D.
const open = (extra) =>
  Object.assign(placeCue(newFrame(), 700, 1000), { inHand: false }, extra);
const colours = Object.fromEntries(COLOURS.map((c) => [c, true]));

test("the rack holds 15 reds and 6 colours on their spots, none touching", () => {
  const balls = rackPositions();
  assert.equal(REDS.filter((id) => balls[id]).length, 15);
  assert.deepEqual(COLOURS.map(value), [2, 3, 4, 5, 6, 7]);
  assert.deepEqual(REDS.map(value), Array(15).fill(1));
  assert.equal(value(CUE), 0);
  assert.deepEqual([CUE, 7, YELLOW, BLACK].map(nameOf), [
    "cue ball",
    "red",
    "yellow",
    "black",
  ]);
  for (const c of COLOURS) assert.deepEqual(balls[c], SPOTS[c]);
  assert.equal(balls[CUE], null);
  for (let i = 1; i < 22; i++)
    for (let j = i + 1; j < 22; j++)
      assert.ok(gap(balls[i], balls[j]) > D, `${i} touches ${j}`);
  // The apex red sits just behind the pink on the centre line, and the base of
  // the pack is parallel to the top cushion, clear of the black.
  assert.ok(gap(balls[1], balls[PINK]) - D < 1);
  assert.equal(balls[1][1], MID);
  assert.equal(new Set(REDS.slice(10).map((id) => balls[id][0])).size, 1);
  assert.ok(REDS.every((id) => balls[id][0] < balls[BLACK][0] - D));
  // Full-size table: 3569 x 1778 mm, baulk line at 737, D radius 292.
  assert.deepEqual(SPOTS[BROWN], [737, 889]);
  assert.deepEqual(SPOTS[YELLOW], [737, 889 + 292]);
  assert.deepEqual(SPOTS[GREEN], [737, 889 - 292]);
  assert.deepEqual(SPOTS[BLUE], [1784.5, 889]);
  assert.deepEqual(SPOTS[PINK], [2676.75, 889]);
  assert.deepEqual(SPOTS[BLACK], [3569 - 324, 889]);
  assert.equal(D, 52.5);
});

test("a frame starts with the cue ball in hand and 147 on the table", () => {
  const s = newFrame({ first: 1 });
  assert.equal(s.turn, 1);
  assert.equal(s.inHand, true);
  assert.equal(pointsRemaining(s), 147);
  assert.deepEqual(ballOn(s), REDS);
  assert.deepEqual(nominations(s), REDS);
  assert.throws(() => applyShot(s, { firstHit: 1 }), /Place the cue ball/);
});

test("the cue ball in hand must go on or within the D", () => {
  const s = newFrame();
  assert.ok(legalCuePlacement(s, 700, MID + 100));
  assert.ok(legalCuePlacement(s, TABLE.baulk, MID + 150), "on the baulk line");
  assert.ok(legalCuePlacement(s, TABLE.baulk - 292, MID), "back of the D");
  assert.ok(!legalCuePlacement(s, TABLE.baulk + 5, MID + 100), "above baulk");
  assert.ok(!legalCuePlacement(s, 500, MID + 280), "outside the semicircle");
  assert.ok(!legalCuePlacement(s, TABLE.baulk, MID + 20), "on the brown");
  assert.ok(!legalCuePlacement(s, NaN, MID));
  assert.throws(() => placeCue(s, 100, 100), /in the D/);
  const placed = placeCue(s, 600, 900);
  assert.deepEqual(placed.balls[CUE], [600, 900]);
  assert.equal(s.balls[CUE], null, "the input state is not changed");
  assert.deepEqual(placeCue(placed, 650, 950).balls[CUE], [650, 950]);
  assert.throws(() => placeCue(open(), 600, 900), /not in hand/);
});

test("a missed shot passes the turn", () => {
  const s = applyShot(open(), { firstHit: 3, positions: { 0: [2000, 400] } });
  assert.equal(s.turn, 1);
  assert.equal(s.last.foul, false);
  assert.deepEqual(s.scores, [0, 0]);
  assert.deepEqual(s.balls[CUE], [2000, 400]);
  assert.equal(s.phase, "red");
  assert.equal(s.afterFoul, null);
  assert.equal(s.strokes, 1);
});

test("reds and colours alternate and potted colours return to their spots", () => {
  let s = applyShot(open(), { firstHit: 5, potted: [5] });
  assert.deepEqual(s.scores, [1, 0]);
  assert.equal(s.phase, "colour");
  assert.equal(s.turn, 0);
  assert.equal(s.balls[5], null);
  assert.deepEqual(ballOn(s), COLOURS);
  s = applyShot(s, { nominated: BLACK, firstHit: BLACK, potted: [BLACK] });
  assert.deepEqual(s.scores, [8, 0]);
  assert.deepEqual(s.balls[BLACK], SPOTS[BLACK]);
  assert.deepEqual(s.last.respotted, [BLACK]);
  assert.equal(s.phase, "red");
  assert.equal(s.break, 8);
  assert.equal(pointsRemaining(s), 14 * 8 + 27);
});

test("every red potted in one stroke scores", () => {
  const s = applyShot(open(), { firstHit: 2, potted: [2, 9, 12] });
  assert.deepEqual(s.scores, [3, 0]);
  assert.equal(s.phase, "colour");
  assert.equal(redsLeft(s).length, 12);
});

test("the colour after a red must be nominated, and it cannot be a red", () => {
  const s = open({ phase: "colour" });
  assert.throws(() => applyShot(s, { firstHit: BLUE }), /Nominate a colour/);
  // Hitting another colour than the one declared is a foul.
  const wrong = applyShot(s, { nominated: BLACK, firstHit: PINK });
  assert.deepEqual(wrong.last.reasons, ["wrong-ball-first"]);
  assert.equal(wrong.last.penalty, 7);
  // Playing at a red straight after a red costs seven.
  const red = applyShot(s, { nominated: 4, firstHit: 4, potted: [4] });
  assert.ok(red.last.reasons.includes("reds-in-succession"));
  assert.equal(red.last.penalty, 7);
  assert.deepEqual(red.scores, [0, 7]);
  assert.equal(red.balls[4], null, "the red stays down");
});

test("a break is totalled, recorded and reset when the visit ends", () => {
  let s = open();
  s = applyShot(s, { firstHit: 1, potted: [1] });
  s = applyShot(s, { nominated: BLACK, firstHit: BLACK, potted: [BLACK] });
  s = applyShot(s, { firstHit: 2, potted: [2] });
  s = applyShot(s, { nominated: PINK, firstHit: PINK, potted: [PINK] });
  assert.equal(s.break, 15);
  assert.deepEqual(s.breakPots, [1, BLACK, 2, PINK]);
  s = applyShot(s, { firstHit: 3 });
  assert.equal(s.break, 0);
  assert.deepEqual(s.breakPots, []);
  assert.deepEqual(s.breaks, [[15], []]);
  assert.deepEqual(s.highBreak, [15, 0]);
  assert.equal(s.turn, 1);
  s = applyShot(s, { firstHit: 3, potted: [3] });
  assert.equal(s.break, 1);
  assert.deepEqual(s.highBreak, [15, 1]);
  // A smaller break later does not lower the highest.
  s = applyShot(s, { nominated: BLUE, firstHit: BLUE });
  s = applyShot(s, { firstHit: 4, potted: [4] });
  s = applyShot(s, { nominated: BLUE, firstHit: BLUE });
  assert.deepEqual(s.breaks, [[15, 1], [1]]);
  assert.deepEqual(s.highBreak, [15, 1]);
});

test("a maximum break scores 147 and ends the frame", () => {
  let s = open();
  for (const red of REDS) {
    s = applyShot(s, { firstHit: red, potted: [red] });
    s = applyShot(s, { nominated: BLACK, firstHit: BLACK, potted: [BLACK] });
  }
  assert.equal(s.scores[0], 120);
  assert.equal(s.phase, "sequence");
  for (const c of COLOURS) {
    assert.deepEqual(ballOn(s), [c]);
    s = applyShot(s, { firstHit: c, potted: [c] });
  }
  assert.deepEqual(s.scores, [147, 0]);
  assert.equal(s.over, true);
  assert.equal(s.winner, 0);
  assert.equal(s.last.frameOver, true);
  assert.deepEqual(s.highBreak, [147, 0]);
  assert.deepEqual(s.breaks[0], [147]);
  assert.equal(pointsRemaining(s), 0);
  assert.deepEqual(ballOn(s), []);
  assert.throws(() => applyShot(s, { firstHit: 1 }), /over/);
});

test("after the last red any colour is on once, then the colours go in order", () => {
  let s = table({ 0: [1000, 300], 4: [2000, 300], ...colours });
  s = applyShot(s, { firstHit: 4, potted: [4] });
  assert.equal(s.phase, "colour");
  assert.equal(pointsRemaining(s), 34);
  s = applyShot(s, { nominated: BLUE, firstHit: BLUE, potted: [BLUE] });
  assert.equal(s.phase, "sequence");
  assert.deepEqual(s.balls[BLUE], SPOTS[BLUE]);
  assert.deepEqual(ballOn(s), [YELLOW]);
  s = applyShot(s, { firstHit: YELLOW, potted: [YELLOW] });
  assert.equal(s.balls[YELLOW], null, "colours in sequence stay down");
  assert.deepEqual(ballOn(s), [GREEN]);
  assert.equal(pointsRemaining(s), 25);
  // Out of order is a foul and the colour comes back.
  s = applyShot(s, { firstHit: BROWN, potted: [BROWN] });
  assert.equal(s.last.penalty, 4);
  assert.deepEqual(s.balls[BROWN], SPOTS[BROWN]);
  assert.deepEqual(coloursLeft(s), [GREEN, BROWN, BLUE, PINK, BLACK]);
});

test("missing the colour after the last red starts the sequence", () => {
  let s = table({ 0: [1000, 300], ...colours }, { phase: "colour" });
  s = applyShot(s, { nominated: PINK, firstHit: PINK });
  assert.equal(s.turn, 1);
  assert.equal(s.phase, "sequence");
  assert.deepEqual(ballOn(s), [YELLOW]);
});

test("foul penalties are at least four and rise with the balls involved", () => {
  const hit = (extra, shot) => applyShot(open(extra), shot).last;
  assert.equal(hit({}, {}).penalty, 4);
  assert.deepEqual(hit({}, {}).reasons, ["no-ball-hit"]);
  assert.equal(hit({}, { firstHit: 1, potted: [CUE] }).penalty, 4);
  assert.deepEqual(hit({}, { firstHit: 1, potted: [CUE] }).reasons, ["in-off"]);
  assert.equal(hit({}, { firstHit: 1, offTable: [CUE] }).penalty, 4);
  assert.equal(hit({}, { firstHit: YELLOW }).penalty, 4);
  assert.equal(hit({}, { firstHit: BLUE }).penalty, 5);
  assert.equal(hit({}, { firstHit: 1, potted: [1, PINK] }).penalty, 6);
  assert.equal(hit({}, { firstHit: 1, offTable: [BLACK] }).penalty, 7);
  assert.equal(hit({}, { firstHit: 1, offTable: [2] }).penalty, 4);
  assert.equal(hit({}, { firstHit: [1, GREEN] }).penalty, 4, "red and green");
  assert.equal(hit({}, { firstHit: [1, BLACK] }).penalty, 7, "red and black");
  assert.equal(hit({}, { firstHit: [1, 2] }).foul, false, "two reds together");
  assert.equal(hit({}, { firstHit: 1, infractions: ["push"] }).penalty, 4);
  assert.equal(
    hit({}, { firstHit: 1, infractions: [{ code: "push", ball: PINK }] })
      .penalty,
    6,
  );
  // Several fouls in one stroke: only the highest counts.
  const many = hit({}, { firstHit: BLUE, potted: [CUE, BLACK, 3] });
  assert.equal(many.penalty, 7);
  assert.deepEqual(many.reasons, [
    "wrong-ball-first",
    "in-off",
    "potted-ball-not-on",
  ]);
  const c = { phase: "colour" };
  assert.equal(hit(c, { nominated: BLACK }).penalty, 7);
  assert.equal(hit(c, { nominated: YELLOW }).penalty, 4);
  assert.equal(hit(c, { nominated: YELLOW, firstHit: 1 }).penalty, 4);
  assert.equal(hit(c, { nominated: YELLOW, firstHit: BLACK }).penalty, 7);
  assert.equal(
    hit(c, { nominated: PINK, firstHit: PINK, potted: [PINK, 3] }).penalty,
    6,
  );
  assert.equal(
    hit(c, { nominated: BLUE, firstHit: BLUE, potted: [CUE] }).penalty,
    5,
  );
  assert.equal(
    hit(c, { nominated: GREEN, firstHit: GREEN, infractions: ["jump"] })
      .penalty,
    4,
  );
});

test("a foul gives the points to the opponent and ends the break", () => {
  let s = applyShot(open(), { firstHit: 1, potted: [1] });
  s = applyShot(s, {
    nominated: BLACK,
    firstHit: BLACK,
    potted: [BLACK, CUE],
  });
  assert.deepEqual(s.scores, [1, 7]);
  assert.equal(s.last.scored, 0, "nothing potted in a foul stroke scores");
  assert.equal(s.turn, 1);
  assert.equal(s.inHand, true);
  assert.equal(s.balls[CUE], null);
  assert.deepEqual(s.balls[BLACK], SPOTS[BLACK], "the colour is re-spotted");
  assert.deepEqual(s.breaks[0], [1]);
  assert.equal(s.break, 0);
  assert.equal(s.phase, "red");
  assert.equal(s.afterFoul.offender, 0);
  assert.equal(s.afterFoul.penalty, 7);
  // The incoming player may hand the table back: the offender plays from in hand.
  const back = putBack(s);
  assert.equal(back.turn, 0);
  assert.equal(back.inHand, true);
  assert.equal(back.afterFoul, null);
  assert.throws(() => putBack(back), /no foul/);
});

test("a red potted in a foul stays down", () => {
  const s = applyShot(open(), {
    firstHit: BLUE,
    potted: [7],
    positions: { 0: [1500, 300] },
  });
  assert.equal(s.last.penalty, 5);
  assert.equal(s.balls[7], null);
  assert.equal(pointsRemaining(s), 14 * 8 + 27);
});

test("in the colour sequence the penalty is the value of the ball on", () => {
  const last = () =>
    table(
      { 0: [1000, 300], [PINK]: true, [BLACK]: true },
      { phase: "sequence" },
    );
  assert.equal(applyShot(last(), {}).last.penalty, 6);
  const both = applyShot(last(), { firstHit: PINK, potted: [PINK, BLACK] });
  assert.equal(both.last.penalty, 7);
  assert.deepEqual(both.last.respotted, [BLACK, PINK]);
  assert.deepEqual(both.balls[PINK], SPOTS[PINK]);
  assert.deepEqual(both.balls[BLACK], SPOTS[BLACK]);
  // Potting the ball on with an in-off brings it back as well.
  const inOff = applyShot(last(), { firstHit: PINK, potted: [PINK, CUE] });
  assert.equal(inOff.last.penalty, 6);
  assert.deepEqual(inOff.balls[PINK], SPOTS[PINK]);
});

test("re-spotting: occupied spots, highest value first, then nearest the own spot", () => {
  const near = D + 0.05;
  // Black spot covered by a red, pink and blue spots free: the black takes the
  // pink spot, the highest one available.
  let s = table(
    {
      0: [1000, 300],
      1: [...SPOTS[BLACK]],
      2: [2000, 300],
      ...colours,
      [BLACK]: [3000, 300],
      [PINK]: [2500, 300],
      [BLUE]: [1500, 300],
    },
    { phase: "colour" },
  );
  s = applyShot(s, { nominated: BLACK, firstHit: BLACK, potted: [BLACK] });
  assert.deepEqual(s.balls[BLACK], SPOTS[PINK]);

  // Pink spot covered with the black and blue spots free: the pink goes up to
  // the black spot.
  s = table(
    {
      0: [1000, 300],
      1: [...SPOTS[PINK]],
      2: [2000, 300],
      ...colours,
      [BLACK]: [3000, 300],
      [PINK]: [2500, 300],
      [BLUE]: [1500, 300],
    },
    { phase: "colour" },
  );
  s = applyShot(s, { nominated: PINK, firstHit: PINK, potted: [PINK] });
  assert.deepEqual(s.balls[PINK], SPOTS[BLACK]);

  // Two colours down in a foul: the black is placed first and takes its own spot.
  s = table({ 0: [1000, 300], 2: [2000, 300], ...colours });
  s = applyShot(s, { firstHit: 2, potted: [BLUE, BLACK] });
  assert.deepEqual(s.last.respotted, [BLACK, BLUE]);
  assert.deepEqual(s.balls[BLACK], SPOTS[BLACK]);
  assert.deepEqual(s.balls[BLUE], SPOTS[BLUE]);

  // Pink and black down with the black spot covered: the black is placed first
  // and takes the pink spot, so the pink goes as near its own spot as it can.
  s = table({
    0: [1000, 300],
    1: [...SPOTS[BLACK]],
    2: [2000, 300],
    ...colours,
  });
  s = applyShot(s, { firstHit: 2, potted: [PINK, BLACK] });
  assert.deepEqual(s.balls[BLACK], SPOTS[PINK]);
  assert.equal(s.balls[PINK][1], MID);
  assert.ok(Math.abs(s.balls[PINK][0] - SPOTS[PINK][0] - near) < 1e-3);

  // Every spot occupied: as near its own spot as possible, towards the top cushion.
  const reds = Object.fromEntries(
    COLOURS.map((c, i) => [i + 1, [...SPOTS[c]]]),
  );
  const away = Object.fromEntries(
    COLOURS.map((c, i) => [c, [1200 + i * 100, 200]]),
  );
  s = table(
    { 0: [1000, 500], 9: [2000, 300], ...reds, ...away },
    { phase: "colour" },
  );
  s = applyShot(s, { nominated: BLUE, firstHit: BLUE, potted: [BLUE] });
  assert.equal(s.balls[BLUE][1], MID);
  assert.ok(Math.abs(s.balls[BLUE][0] - SPOTS[BLUE][0] - near) < 1e-3);

  // The same, with another ball already sitting just above the spot.
  s = table(
    {
      0: [1000, 500],
      9: [2000, 300],
      10: [SPOTS[BLUE][0] + 60, MID + 20],
      ...reds,
      ...away,
    },
    { phase: "colour" },
  );
  s = applyShot(s, { nominated: BLUE, firstHit: BLUE, potted: [BLUE] });
  assert.equal(s.balls[BLUE][1], MID);
  assert.ok(s.balls[BLUE][0] > SPOTS[BLUE][0] + 60);
  assert.ok(Math.abs(gap(s.balls[BLUE], s.balls[10]) - near) < 1e-3);

  // No room between the black spot and the top cushion: below the spot instead.
  const wall = {};
  let n = 7;
  for (let x = SPOTS[BLACK][0] + D + 1; x <= TABLE.length - R; x += D + 1)
    wall[n++] = [x, MID];
  s = table(
    { 0: [1000, 500], 15: [2000, 300], ...reds, ...wall, ...away },
    { phase: "colour" },
  );
  s = applyShot(s, { nominated: BLACK, firstHit: BLACK, potted: [BLACK] });
  assert.equal(s.balls[BLACK][1], MID);
  assert.ok(Math.abs(SPOTS[BLACK][0] - s.balls[BLACK][0] - near) < 1e-3);
  for (let i = 0; i < 22; i++)
    if (s.balls[i] && i !== BLACK)
      assert.ok(gap(s.balls[i], s.balls[BLACK]) > D, "touches nothing");
  assert.deepEqual(s.touching, []);
});

test("the frame ends on the final black", () => {
  const end = (scores, shot) =>
    applyShot(
      table({ 0: [1000, 300], [BLACK]: true }, { phase: "sequence", scores }),
      shot,
    );
  let s = end([40, 50], { firstHit: BLACK, potted: [BLACK] });
  assert.equal(s.over, true);
  assert.equal(s.winner, 1, "potting the black was not enough");
  assert.deepEqual(s.scores, [47, 50]);
  assert.deepEqual(s.breaks[0], [7]);
  s = end([50, 40], { firstHit: BLACK, potted: [BLACK, CUE] });
  assert.equal(s.over, true, "a foul on the last black ends the frame");
  assert.deepEqual(s.scores, [50, 47]);
  assert.equal(s.winner, 0);
  assert.equal(s.afterFoul, null);
  s = end([50, 44], {});
  assert.equal(s.winner, 1);
  assert.deepEqual(s.scores, [50, 51]);
  s = end([50, 40], { firstHit: BLACK });
  assert.equal(s.over, false, "a plain miss keeps the frame alive");
  assert.equal(s.turn, 1);
});

test("level scores re-spot the black and the next score or foul wins", () => {
  const tied = applyShot(
    table(
      { 0: [1000, 300], [BLACK]: true },
      { phase: "sequence", scores: [60, 53] },
    ),
    { firstHit: BLACK, potted: [BLACK, CUE] },
  );
  assert.equal(tied.over, false);
  assert.equal(tied.awaiting, "respot-choice");
  assert.equal(tied.respot, true);
  assert.equal(tied.last.blackRespotted, true);
  assert.equal(tied.last.frameOver, false);
  assert.deepEqual(tied.balls[BLACK], SPOTS[BLACK]);
  assert.equal(tied.inHand, true);
  assert.equal(tied.afterFoul, null);
  assert.deepEqual(nominations(tied), []);
  assert.throws(() => applyShot(tied, {}), /re-spotted black/);
  assert.throws(() => placeCue(tied, 700, 900), /not in play/);
  assert.throws(() => chooseRespotBreaker(open(), 0), /No re-spotted black/);

  let s = placeCue(chooseRespotBreaker(tied, 1), 700, 900);
  assert.equal(s.turn, 1);
  assert.equal(pointsRemaining(s), 7);
  s = applyShot(s, { firstHit: BLACK });
  assert.equal(s.over, false);
  s = applyShot(s, { firstHit: BLACK, potted: [BLACK] });
  assert.equal(s.winner, 0);
  assert.deepEqual(s.scores, [67, 60]);

  // A foul on the re-spotted black loses it.
  s = placeCue(chooseRespotBreaker(tied, 0), 700, 900);
  s = applyShot(s, {});
  assert.equal(s.over, true);
  assert.equal(s.winner, 1);
  assert.deepEqual(s.scores, [60, 67]);

  // Potting the last black to draw level re-spots it too.
  const level = applyShot(
    table(
      { 0: [1000, 300], [BLACK]: true },
      { phase: "sequence", scores: [53, 60] },
    ),
    { firstHit: BLACK, potted: [BLACK] },
  );
  assert.equal(level.awaiting, "respot-choice");
  assert.deepEqual(level.breaks[0], [7]);
});

test("a player can concede", () => {
  const s = concede(open({ scores: [10, 90], break: 10 }), 0);
  assert.equal(s.over, true);
  assert.equal(s.winner, 1);
  assert.deepEqual(s.breaks[0], [10]);
  assert.throws(() => concede(s, 1), /over/);
});

test("points remaining and snookers needed", () => {
  const s = table(
    { 0: [1000, 300], [PINK]: true, [BLACK]: true },
    { phase: "sequence", scores: [20, 40] },
  );
  assert.equal(pointsRemaining(s), 13);
  assert.equal(snookersNeeded(s, 0), 2, "seven short with six a foul");
  assert.equal(snookersNeeded(s, 1), 0);
  // Level on the points left is a possible tie, not a need for snookers.
  assert.equal(snookersNeeded(open({ scores: [0, 147] }), 0), 0);
  assert.equal(snookersNeeded(open({ scores: [0, 148] }), 0), 1);
  assert.equal(snookersNeeded(open({ scores: [0, 151] }), 0), 1);
  assert.equal(snookersNeeded(open({ scores: [0, 152] }), 0), 2);
  // The striker on a colour has seven more to play for than the opponent.
  const c = open({ phase: "colour" });
  assert.equal(pointsRemaining(c), 154);
  assert.equal(pointsRemaining(c, 1), 147);
});

test("snookered means no ball on can be hit on both edges", () => {
  const view = (layout) => isSnookered(table(layout));
  const cue = [500, MID],
    red = [1500, MID];
  assert.equal(view({ 0: cue, 1: red, [BLUE]: [1000, 300] }), false);
  assert.equal(view({ 0: cue, 1: red, [BLUE]: [1000, MID] }), true);
  assert.equal(
    view({ 0: cue, 1: red, [BLUE]: [1000, MID + 60] }),
    true,
    "one edge covered is still a snooker",
  );
  assert.equal(
    view({ 0: cue, 1: red, [BLUE]: [1000, MID + 110] }),
    false,
    "the blue stands clear of the whole path",
  );
  assert.equal(
    view({ 0: cue, 1: red, 2: [1500, 400], [BLUE]: [1000, MID] }),
    false,
    "another red is fully open",
  );
  assert.equal(
    view({ 0: cue, 1: red, 2: [1000, MID] }),
    false,
    "a ball on never snookers",
  );
  assert.equal(
    view({ 0: cue, 1: red, [BLUE]: [2000, MID] }),
    false,
    "balls beyond the ball on do not obstruct",
  );
  assert.equal(
    view({ 0: cue, 1: red, [BLUE]: [1510, MID + 60] }),
    true,
    "a colour beside the red and just behind it still hides that edge",
  );
  assert.equal(
    view({ 0: cue, 1: red, [BLUE]: [1560, MID + 60] }),
    false,
    "further back it is out of the way",
  );
  assert.equal(
    view({ 0: cue, 1: red, [BLUE]: [500 - D, MID] }),
    false,
    "a ball behind the cue ball does not obstruct",
  );
  assert.equal(
    view({ 0: cue, 1: [500 + D, MID], [BLUE]: [500, MID + D] }),
    false,
    "a touching ball on can always be played",
  );
  // In the colour sequence only the lowest colour is on.
  const seq = table(
    { 0: cue, [BROWN]: red, [BLUE]: [1000, MID], [BLACK]: true },
    { phase: "sequence" },
  );
  assert.equal(isSnookered(seq), true);
  assert.equal(isSnookered(seq, [BLUE]), false);
});

test("a free ball is offered after a foul that leaves a snooker", () => {
  const lay = {
    0: [500, MID],
    1: [1500, MID],
    [BLUE]: [1000, MID],
    [YELLOW]: [900, 300],
    [BLACK]: true,
  };
  const s = applyShot(table(lay, { turn: 1 }), { firstHit: BLUE });
  assert.equal(s.last.penalty, 5);
  assert.equal(s.turn, 0);
  assert.equal(s.freeBall, true);
  assert.deepEqual(nominations(s), [1, YELLOW, BLUE, BLACK]);

  // Potting the free ball scores as a red and the ball comes back.
  let t = applyShot(s, {
    nominated: YELLOW,
    firstHit: YELLOW,
    potted: [YELLOW],
  });
  assert.equal(t.last.foul, false);
  assert.equal(t.last.freeBall, YELLOW);
  assert.equal(t.last.scored, 1);
  assert.deepEqual(t.balls[YELLOW], SPOTS[YELLOW]);
  assert.equal(t.phase, "colour");
  assert.equal(t.turn, 0);
  assert.equal(t.freeBall, false);

  // Free ball and a red together count one each.
  t = applyShot(s, {
    nominated: YELLOW,
    firstHit: YELLOW,
    potted: [YELLOW, 1],
  });
  assert.equal(t.last.scored, 2);
  assert.equal(t.balls[1], null);
  assert.deepEqual(t.balls[YELLOW], SPOTS[YELLOW]);

  // A red potted off the free ball scores and stays down.
  t = applyShot(s, { nominated: YELLOW, firstHit: YELLOW, potted: [1] });
  assert.equal(t.last.scored, 1);
  assert.equal(t.balls[1], null);

  // The free ball must be struck first, alone or together with a ball on.
  t = applyShot(s, { nominated: YELLOW, firstHit: 1 });
  assert.deepEqual(t.last.reasons, ["free-ball-not-first"]);
  assert.equal(t.last.penalty, 4);
  assert.equal(t.last.miss, true);
  assert.equal(
    applyShot(s, { nominated: YELLOW, firstHit: [YELLOW, 1] }).last.foul,
    false,
  );
  t = applyShot(s, { nominated: YELLOW, firstHit: BLUE });
  assert.equal(t.last.penalty, 5);

  // The striker may still play at the ball on itself.
  assert.equal(applyShot(s, { firstHit: 1 }).last.foul, false);
  assert.equal(applyShot(s, { nominated: 1, firstHit: 1 }).last.freeBall, null);

  // The free ball lapses if the turn is handed back.
  t = putBack(s);
  assert.equal(t.turn, 1);
  assert.equal(t.freeBall, false);
  assert.deepEqual(nominations(t), [1]);
  assert.equal(
    applyShot(t, { nominated: YELLOW, firstHit: YELLOW }).last.foul,
    true,
  );
});

test("no free ball when a ball on is open", () => {
  const s = applyShot(
    table({ 0: [500, MID], 1: [1500, MID], [BLUE]: [1000, 300] }),
    { firstHit: BLUE },
  );
  assert.equal(s.freeBall, false);
  assert.equal(
    applyShot(s, { nominated: BLUE, firstHit: BLUE }).last.foul,
    true,
  );
});

test("with the cue ball in hand a free ball needs a snooker from the whole D", () => {
  let s = applyShot(
    table({ 0: [500, MID], 1: [1500, MID], [BLUE]: [1000, MID] }),
    { firstHit: 1, potted: [CUE] },
  );
  assert.equal(s.inHand, true);
  assert.equal(s.freeBall, false, "the D offers an open angle");
  // A red ringed by colours cannot be seen in full from anywhere in the D.
  const ring = {};
  COLOURS.forEach((c, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    ring[c] = [3000 + Math.cos(a) * 56, MID + Math.sin(a) * 56];
  });
  s = applyShot(table({ 0: [500, MID], 1: [3000, MID], ...ring }), {
    firstHit: 1,
    potted: [CUE],
  });
  assert.equal(s.freeBall, true);
  s = applyShot(placeCue(s, 700, 900), {
    nominated: PINK,
    firstHit: PINK,
    potted: [PINK],
  });
  assert.equal(s.last.scored, 1);

  // A red seen only through a narrow gate. The back of the D is hidden behind
  // the green, but the cue ball can be placed in front of it.
  const gate = {
    0: [500, 300],
    1: [3000, MID + 150],
    [PINK]: [2700, MID + 250],
    [BLACK]: [2700, MID + 50],
    [GREEN]: [600, MID + 150],
    [YELLOW]: true,
    [BROWN]: true,
    [BLUE]: true,
  };
  s = applyShot(table(gate), { firstHit: 1, potted: [CUE] });
  assert.equal(s.freeBall, false);
  assert.equal(isSnookered(placeCue(s, 700, MID + 150)), false);
  // Once placed, the snooker is still judged from the whole D.
  assert.equal(isSnookered(placeCue(s, 500, MID + 150)), false);
  assert.equal(
    isSnookered({ ...placeCue(s, 500, MID + 150), inHand: false }),
    true,
  );
  // Shut the gate and there is no way through from anywhere.
  s = applyShot(table({ ...gate, [BLUE]: [2000, MID + 150] }), {
    firstHit: 1,
    potted: [CUE],
  });
  assert.equal(s.freeBall, true);
});

test("a free ball in the colour sequence scores the ball on", () => {
  const lay = {
    0: [500, MID],
    [BROWN]: [1500, MID],
    [BLUE]: [1000, MID],
    [PINK]: [900, 300],
    [BLACK]: true,
  };
  const s = applyShot(table(lay, { phase: "sequence", turn: 1 }), {
    firstHit: BLUE,
  });
  assert.equal(s.freeBall, true);
  let t = applyShot(s, { nominated: PINK, firstHit: PINK, potted: [PINK] });
  assert.equal(t.last.scored, 4, "pink as free ball is worth the brown");
  assert.deepEqual(t.balls[PINK], SPOTS[PINK]);
  assert.deepEqual(ballOn(t), [BROWN]);
  assert.equal(t.turn, 0);
  // Free ball and ball on both down: only the ball on counts and it stays down.
  t = applyShot(s, {
    nominated: PINK,
    firstHit: PINK,
    potted: [PINK, BROWN],
  });
  assert.equal(t.last.scored, 4);
  assert.equal(t.balls[BROWN], null);
  assert.deepEqual(t.balls[PINK], SPOTS[PINK]);
  assert.deepEqual(ballOn(t), [BLUE]);
  // The ball on potted off the free ball.
  t = applyShot(s, { nominated: PINK, firstHit: PINK, potted: [BROWN] });
  assert.equal(t.last.scored, 4);
  assert.deepEqual(t.balls[PINK], [900, 300]);
  // Free ball and ball on struck together is fair. The ball on alone is not.
  assert.equal(
    applyShot(s, { nominated: PINK, firstHit: [PINK, BROWN] }).last.foul,
    false,
  );
  assert.equal(
    applyShot(s, { nominated: PINK, firstHit: BROWN }).last.penalty,
    4,
  );
  // Any other colour down with it is a foul and both come back.
  t = applyShot(s, { nominated: PINK, firstHit: PINK, potted: [PINK, BLACK] });
  assert.equal(t.last.penalty, 7);
  assert.deepEqual(t.balls[PINK], SPOTS[PINK]);
});

test("leaving a snooker behind the free ball is a foul", () => {
  const lay = {
    0: [500, MID],
    1: [1500, MID],
    [BLUE]: [1000, MID],
    [YELLOW]: [900, 300],
  };
  const s = applyShot(table(lay, { turn: 1 }), { firstHit: BLUE });
  // Roll the yellow in front of the red and tuck the cue ball behind it.
  let t = applyShot(s, {
    nominated: YELLOW,
    firstHit: YELLOW,
    positions: { 0: [1200, 300], [YELLOW]: [1350, 595] },
  });
  assert.deepEqual(t.last.reasons, ["snookered-behind-free-ball"]);
  assert.equal(t.last.penalty, 4);
  assert.deepEqual(t.scores, [5, 4]);
  assert.equal(t.turn, 1);
  // Snookered behind another ball instead is fair.
  t = applyShot(s, {
    nominated: YELLOW,
    firstHit: YELLOW,
    positions: { 0: [520, MID] },
  });
  assert.equal(t.last.foul, false);
  assert.equal(isSnookered(t), true);
  // A stroke that scores is never this foul.
  t = applyShot(s, {
    nominated: YELLOW,
    firstHit: YELLOW,
    potted: [1],
    positions: { 0: [1200, 300], [YELLOW]: [1350, 595] },
  });
  assert.equal(t.last.foul, false);
});

test("the free ball must be the effective snookering ball", () => {
  const lay = {
    0: [500, MID],
    [BROWN]: [2000, MID],
    [BLUE]: [1500, MID],
    [PINK]: [900, 300],
    [BLACK]: true,
  };
  const s = applyShot(table(lay, { phase: "sequence", turn: 1 }), {
    firstHit: BLUE,
  });
  assert.equal(s.freeBall, true);
  // Pink and blue both hide the brown. The nearer one is the snookering ball.
  let t = applyShot(s, {
    nominated: PINK,
    firstHit: PINK,
    positions: { [PINK]: [1000, MID] },
  });
  assert.deepEqual(t.last.reasons, ["snookered-behind-free-ball"]);
  assert.equal(t.last.penalty, 4);
  t = applyShot(s, {
    nominated: PINK,
    firstHit: PINK,
    positions: { [PINK]: [1750, MID] },
  });
  assert.equal(t.last.foul, false, "the blue is nearer the cue ball");
  // Potting the brown off the free ball scores, so hiding the blue is fair.
  t = applyShot(s, {
    nominated: PINK,
    firstHit: PINK,
    potted: [BROWN],
    positions: { [PINK]: [1000, MID] },
  });
  assert.equal(t.last.foul, false);
  assert.equal(t.last.scored, 4);
  assert.equal(t.turn, 0);
  assert.deepEqual(ballOn(t), [BLUE]);
  assert.equal(isSnookered(t), true);

  // Reds hidden by different balls: no ball is the effective snookering ball.
  const reds = {
    0: [500, MID],
    1: [1500, MID],
    2: [500, 1500],
    [BLUE]: [1000, MID],
    [BLACK]: [500, 1200],
    [YELLOW]: [900, 300],
  };
  const u = applyShot(table(reds, { turn: 1 }), { firstHit: BLUE });
  assert.equal(u.freeBall, true);
  t = applyShot(u, {
    nominated: YELLOW,
    firstHit: YELLOW,
    positions: { [YELLOW]: [1000, MID], [BLUE]: [1000, 300] },
  });
  assert.equal(isSnookered(t), true);
  assert.equal(t.last.foul, false);
  // The same free ball hiding every red is the foul.
  t = applyShot(u, {
    nominated: YELLOW,
    firstHit: YELLOW,
    positions: {
      [YELLOW]: [1000, MID],
      [BLUE]: [1000, 300],
      2: [1500, MID + 60],
    },
  });
  assert.deepEqual(t.last.reasons, ["snookered-behind-free-ball"]);
});

test("a snooker behind the free ball is allowed when two colours remain", () => {
  const lay = { 0: [500, MID], [PINK]: [1500, MID], [BLACK]: [1000, MID] };
  const s = applyShot(table(lay, { phase: "sequence", turn: 1 }), {
    firstHit: BLACK,
  });
  assert.equal(s.last.penalty, 7);
  assert.equal(s.freeBall, true);
  const t = applyShot(s, {
    nominated: BLACK,
    firstHit: BLACK,
    positions: { 0: [700, MID] },
  });
  assert.equal(t.last.foul, false);
  assert.equal(isSnookered(t), true);
});

test("a foul and a miss lets the opponent have the balls replaced", () => {
  const lay = {
    0: [500, MID],
    1: [1500, MID],
    2: [1800, 500],
    [BLUE]: [1000, MID],
    [BLACK]: true,
  };
  const start = table(lay);
  let s = applyShot(start, { positions: { 0: [2600, 1200] } });
  assert.equal(s.last.miss, true);
  assert.equal(s.afterFoul.miss, true);
  assert.deepEqual(s.scores, [0, 4]);
  s = replaceBalls(s);
  assert.equal(s.turn, 0);
  assert.deepEqual(s.balls, start.balls);
  assert.deepEqual(s.scores, [0, 4]);
  assert.equal(s.afterFoul, null);
  assert.equal(s.warned, false, "only the first miss so far");

  // A red that went down on the wrong first contact comes back with the rest.
  s = applyShot(start, { firstHit: BLUE, potted: [1] });
  assert.equal(s.last.miss, true);
  assert.equal(s.balls[1], null);
  assert.deepEqual(replaceBalls(s).balls, start.balls);

  // The colour chosen after a red may be chosen again.
  const colour = table(lay, { phase: "colour" });
  s = replaceBalls(applyShot(colour, { nominated: BLACK }));
  assert.equal(s.phase, "colour");
  assert.equal(s.turn, 0);
  assert.equal(
    applyShot(s, { nominated: BLUE, firstHit: BLUE }).last.foul,
    false,
  );

  // A cue ball played from hand goes back in hand.
  const hand = placeCue(table(lay, { inHand: true }), 700, 900);
  s = replaceBalls(applyShot(hand, {}));
  assert.equal(s.inHand, true);
  assert.deepEqual(s.balls[CUE], [700, 900]);
  assert.deepEqual(placeCue(s, 650, 950).balls[CUE], [650, 950]);

  // An in-off after reaching the ball on is a foul but not a miss.
  const inOff = applyShot(start, { firstHit: 2, potted: [CUE] });
  assert.equal(inOff.last.miss, false);
  assert.throws(() => replaceBalls(inOff), /No miss/);
  assert.equal(applyShot(start, { missWaived: true }).last.miss, false);
});

test("no miss is called when a player needs penalty points", () => {
  const lay = {
    0: [500, MID],
    [PINK]: [1500, MID],
    [BLUE]: [1000, MID],
    [BLACK]: true,
  };
  const miss = (scores) =>
    applyShot(table(lay, { phase: "sequence", scores }), {}).last.miss;
  // 18 points are left on the table.
  assert.equal(miss([10, 40]), false, "the striker already needs snookers");
  assert.equal(miss([40, 10]), false, "the opponent already needs snookers");
  assert.equal(miss([40, 30]), true);
  assert.equal(miss([30, 44]), false, "the penalty leaves him needing them");
  assert.equal(miss([30, 43]), true, "level on the points left is no need");
});

test("a third miss with a full ball in view loses the frame", () => {
  const lay = { 0: [500, MID], 1: [1500, MID], [BLACK]: true };
  const even = table(lay, { scores: [0, 31] });
  let s = applyShot(even, {});
  assert.equal(s.last.miss, true);
  assert.equal(s.afterFoul.missRun, 1);
  s = replaceBalls(s);
  assert.equal(s.warned, false);
  // The second failure is a miss whatever the scores now say.
  s = applyShot(s, { firstHit: BLACK });
  assert.ok(snookersNeeded(s, 0) > 0);
  assert.equal(s.last.miss, true);
  assert.equal(s.afterFoul.missRun, 2);
  s = replaceBalls(s);
  assert.equal(s.warned, true);
  s = applyShot(s, {});
  assert.equal(s.over, true);
  assert.equal(s.winner, 1);
  assert.deepEqual(s.last.reasons, ["no-ball-hit", "missed-after-warning"]);
  assert.deepEqual(s.scores, [0, 46]);

  // Hitting the ball on after the warning clears it.
  const warned = () =>
    replaceBalls(applyShot(replaceBalls(applyShot(even, {})), {}));
  s = applyShot(warned(), { firstHit: 1 });
  assert.equal(s.over, false);
  assert.equal(s.warned, false);
  assert.equal(s.missRun, 0);
  // Another kind of foul after the warning does not lose the frame.
  s = applyShot(warned(), { firstHit: 1, potted: [CUE] });
  assert.equal(s.over, false);
  assert.equal(s.last.miss, false);
  // Asked to play from where the balls came to rest, the run ends.
  s = applyShot(replaceBalls(applyShot(even, {})), {
    positions: { 0: [600, MID] },
  });
  assert.equal(s.afterFoul.missRun, 2);
  s = putBack(s);
  assert.equal(s.warned, false);
  assert.equal(s.missRun, 0);
  s = applyShot(s, {});
  assert.equal(s.over, false);
  assert.equal(s.last.miss, false, "snookers are needed and the run is over");

  // With snookers already needed no miss is called, so no run starts.
  s = applyShot(table(lay, { scores: [0, 100] }), {});
  assert.equal(s.last.miss, false);
  assert.throws(() => replaceBalls(s), /No miss/);
});

test("the run of misses needs central, full-ball contact", () => {
  const run = (layout, extra, shot = {}) =>
    applyShot(table(layout, extra), shot).afterFoul.missRun;
  const cue = [500, MID],
    far = [1500, MID];
  // A red with one edge behind a colour is not a full ball.
  assert.equal(run({ 0: cue, 1: far, [BLUE]: [1000, MID + 60] }), 0);
  assert.equal(run({ 0: cue, 1: far, [BLUE]: [1000, MID + 110] }), 1);
  // Other reds never spoil it.
  assert.equal(run({ 0: cue, 1: far, 2: [1000, MID + 60] }), 1);
  // A colour needs only the straight path to its centre.
  const seq = { phase: "sequence" };
  const brown = { 0: cue, [BROWN]: far, [BLACK]: true };
  assert.equal(run({ ...brown, [BLUE]: [1000, MID + 60] }, seq), 1);
  assert.equal(run({ ...brown, [BLUE]: [1000, MID + 40] }, seq), 0);
  // After a red, any colour that could be chosen counts.
  const pick = { phase: "colour" };
  assert.equal(
    run({ ...brown, [BLUE]: [1000, MID] }, pick, { nominated: BROWN }),
    1,
  );
  // A touching ball that could be on counts too.
  assert.equal(
    run(
      { 0: cue, 1: [500, MID + 200], [BLUE]: [500 + D, MID], [BLACK]: true },
      { phase: "colour", touching: [BLUE] },
      { nominated: BLACK },
    ),
    1,
  );
  // From in hand there is no fixed position to repeat.
  assert.equal(run({ 0: cue, 1: far }, { inHand: true }), 0);
});

test("a free ball lapses when the balls are replaced", () => {
  const lay = {
    0: [500, MID],
    1: [1500, MID],
    [BLUE]: [1000, MID],
    [YELLOW]: [900, 300],
    [BLACK]: true,
  };
  const s = applyShot(table(lay, { turn: 1 }), { firstHit: BLUE });
  assert.equal(s.freeBall, true);
  const t = applyShot(s, { nominated: YELLOW });
  assert.equal(t.last.miss, true);
  assert.equal(t.afterFoul.missRun, 0, "the red itself was not in full view");
  assert.equal(t.freeBall, true, "the snooker is still there for the opponent");
  const u = replaceBalls(t);
  assert.equal(u.turn, 0);
  assert.equal(u.freeBall, false);
  assert.equal(
    applyShot(u, { nominated: YELLOW, firstHit: YELLOW }).last.foul,
    true,
  );
});

test("touching ball: playing away from a ball on counts as hitting it", () => {
  const lay = {
    0: [600, MID],
    1: [1000 + D, MID],
    2: [2000, 400],
    [BLUE]: [1000, MID - D],
    [BLACK]: true,
  };
  const s = applyShot(table(lay), {
    firstHit: 2,
    positions: { 0: [1000, MID] },
  });
  assert.deepEqual(s.touching, [1, BLUE]);
  s.turn = 0;
  // Touching a red with a red on: playing away and hitting nothing is fair.
  let t = applyShot(s, { positions: { 0: [300, 300] } });
  assert.equal(t.last.foul, false);
  assert.deepEqual(t.last.firstHit, [1]);
  assert.equal(t.turn, 1);
  assert.deepEqual(t.touching, []);
  // Reaching another ball afterwards is no foul either.
  assert.equal(applyShot(s, { firstHit: BLACK }).last.foul, false);
  // Moving the touching ball is a push, at the value of the ball moved.
  t = applyShot(s, { infractions: ["moved-touching-ball"] });
  assert.equal(t.last.penalty, 5);
  t = applyShot(s, {
    firstHit: 1,
    infractions: [{ code: "moved-touching-ball", ball: 1 }],
  });
  assert.deepEqual(t.last.reasons, ["moved-touching-ball"]);
  assert.equal(t.last.penalty, 4);
  // After a red the touching colour counts only if it is the one declared.
  const c = { ...s, phase: "colour" };
  assert.equal(applyShot(c, { nominated: BLUE }).last.foul, false);
  assert.equal(applyShot(c, { nominated: BLACK }).last.penalty, 7);
  assert.equal(
    applyShot(c, { nominated: BLACK, firstHit: BLACK }).last.foul,
    false,
  );
});

test("strokes that cannot have happened are rejected", () => {
  const s = applyShot(open(), { firstHit: 1, potted: [1] });
  const bad = (shot, why) => assert.throws(() => applyShot(s, shot), why);
  bad({ nominated: BLUE, firstHit: 1 }, /not on the table/);
  bad({ nominated: BLUE, firstHit: 99 }, /not on the table/);
  bad({ nominated: BLUE, potted: [1.5] }, /not on the table/);
  bad({ nominated: BLUE, offTable: ["x"] }, /not on the table/);
  bad({ nominated: CUE, firstHit: BLUE }, /cannot be nominated/);
  bad({ nominated: BLUE, firstHit: CUE }, /cannot be nominated/);
  bad(
    { nominated: BLUE, firstHit: BLUE, positions: { 0: [NaN, 5] } },
    /resting place/,
  );
  bad(
    { nominated: BLUE, firstHit: BLUE, positions: { [BLUE]: [5] } },
    /resting place/,
  );
  bad(
    { nominated: BLUE, infractions: [{ code: "push", ball: 1 }] },
    /not on the table/,
  );
  assert.throws(() => putBack(s), /no foul/);
  assert.throws(() => replaceBalls(s), /No miss/);
});

test("states are plain JSON and inputs are never changed", () => {
  const start = open();
  const copy = JSON.stringify(start);
  const s = applyShot(start, { firstHit: 1, potted: [1, CUE] });
  assert.equal(JSON.stringify(start), copy);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  const fouled = JSON.stringify(s);
  putBack(s);
  concede(s, 0);
  assert.equal(JSON.stringify(s), fouled);
  const missed = applyShot(start, {});
  const kept = JSON.stringify(missed);
  const replaced = replaceBalls(missed);
  replaced.balls[1][0] = -1;
  assert.equal(JSON.stringify(missed), kept);
});

// ------------------------------------------------------------- random play

function mulberry(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A resting place well clear of every other ball.
function somewhere(balls, rnd, except) {
  for (;;) {
    const p = [R + rnd() * (TABLE.length - D), R + rnd() * (TABLE.width - D)];
    if (balls.every((q, i) => !q || i === except || gap(p, q) > D + 1))
      return p;
  }
}

// A stroke with a believable mix of pots, misses and fouls.
function randomShot(state, rnd) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const objects = state.balls.flatMap((p, i) => (p && i ? [i] : []));
  const shot = {};
  let aim = pick(ballOn(state));
  if (state.phase === "colour") {
    if (rnd() < 0.08 && redsLeft(state).length) aim = pick(redsLeft(state));
    shot.nominated = aim;
  } else if (state.freeBall && rnd() < 0.6) {
    aim = pick(objects);
    shot.nominated = aim;
  }
  const roll = rnd();
  if (roll < 0.7) shot.firstHit = aim;
  else if (roll < 0.88) shot.firstHit = pick(objects);
  else if (roll < 0.94) shot.firstHit = [aim, pick(objects)];
  shot.potted = [];
  if (rnd() < 0.45) shot.potted.push(rnd() < 0.75 ? aim : pick(objects));
  if (rnd() < 0.08) shot.potted.push(pick(objects));
  if (rnd() < 0.05) shot.potted.push(CUE);
  if (rnd() < 0.02) shot.offTable = [pick([CUE, ...objects])];
  if (rnd() < 0.03)
    shot.infractions = [
      pick(["push", "jump", { code: "push", ball: pick(objects) }]),
    ];
  if (rnd() < 0.05) shot.missWaived = true;
  const balls = state.balls.map((p) => p && [...p]);
  for (const id of [...shot.potted, ...(shot.offTable ?? [])]) balls[id] = null;
  shot.positions = {};
  for (const id of [CUE, ...objects.filter(() => rnd() < 0.12)])
    if (balls[id]) shot.positions[id] = balls[id] = somewhere(balls, rnd, id);
  return shot;
}

function placeAnywhereInD(state, rnd) {
  for (;;) {
    const a = rnd() * Math.PI,
      r = Math.sqrt(rnd()) * TABLE.dRadius,
      x = TABLE.baulk - r * Math.sin(a),
      y = MID + r * Math.cos(a);
    if (legalCuePlacement(state, x, y)) return placeCue(state, x, y);
  }
}

test("random frames keep every invariant of the game", () => {
  const rnd = mulberry(20261216);
  const seen = {
    frames: 0,
    strokes: 0,
    fouls: 0,
    misses: 0,
    freeBalls: 0,
    freeBallStrokes: 0,
    replaced: 0,
    putBack: 0,
    respots: 0,
    forfeits: 0,
  };
  for (let frame = 0; frame < 150; frame++) {
    let s = newFrame({ first: frame % 2 });
    const penalties = [0, 0];
    for (let n = 0; n < 3000 && !s.over; n++) {
      if (s.awaiting) {
        seen.respots++;
        s = chooseRespotBreaker(s, rnd() < 0.5 ? 0 : 1);
      }
      if (s.afterFoul) {
        const answer = rnd();
        if (s.afterFoul.miss && answer < 0.25) {
          seen.replaced++;
          s = replaceBalls(s);
        } else if (answer < 0.4) {
          seen.putBack++;
          s = putBack(s);
        }
      }
      if (s.inHand && (!s.balls[CUE] || rnd() < 0.5))
        s = placeAnywhereInD(s, rnd);
      if (s.freeBall) seen.freeBalls++;

      const shot = randomShot(s, rnd),
        frozen = JSON.stringify(s),
        next = applyShot(s, shot),
        { last } = next;
      assert.equal(JSON.stringify(s), frozen, "applyShot changed its input");
      assert.deepEqual(JSON.parse(JSON.stringify(next)), next);
      seen.strokes++;
      if (last.freeBall != null) seen.freeBallStrokes++;

      // Points go to exactly one player and every point is accounted for.
      const gain = [0, 1].map((p) => next.scores[p] - s.scores[p]);
      if (last.foul) {
        seen.fouls++;
        if (last.miss) seen.misses++;
        assert.ok(last.penalty >= 4 && last.penalty <= 7);
        assert.equal(gain[1 - last.player], last.penalty);
        assert.equal(gain[last.player], 0);
        assert.equal(last.scored, 0);
        penalties[1 - last.player] += last.penalty;
      } else {
        assert.equal(gain[last.player], last.scored);
        assert.equal(gain[1 - last.player], 0);
        assert.equal(last.penalty, 0);
        assert.equal(last.miss, false);
      }
      for (const p of [0, 1]) {
        const made = next.breaks[p].reduce((a, b) => a + b, 0);
        const running = next.turn === p ? next.break : 0;
        assert.equal(next.scores[p], made + running + penalties[p]);
        assert.ok(next.highBreak[p] >= Math.max(0, ...next.breaks[p]));
      }

      if (next.over) {
        assert.equal(last.frameOver, true);
        assert.equal(next.afterFoul, null);
        assert.equal(next.freeBall, false);
        if (last.reasons.includes("missed-after-warning")) {
          seen.forfeits++;
          assert.equal(next.winner, 1 - last.player);
        } else {
          const [a, b] = next.scores;
          assert.notEqual(a, b);
          assert.equal(next.winner, a > b ? 0 : 1);
        }
      } else if (next.awaiting) {
        assert.equal(next.scores[0], next.scores[1]);
        assert.deepEqual(coloursLeft(next), [BLACK]);
        assert.equal(next.inHand, true);
        assert.equal(next.balls[CUE], null);
      } else {
        // Whose turn it is, and what they are on.
        const kept = !last.foul && last.scored > 0;
        assert.equal(next.turn, kept ? last.player : 1 - last.player);
        assert.equal(next.afterFoul !== null, last.foul);
        const reds = redsLeft(next).length,
          left = coloursLeft(next);
        if (next.phase === "red") assert.ok(reds > 0);
        else if (next.phase === "colour") assert.ok(kept);
        else {
          assert.equal(next.phase, "sequence");
          assert.equal(reds, 0);
          assert.ok(left.length > 0);
          assert.deepEqual(left, COLOURS.slice(6 - left.length));
        }
        if (next.phase !== "sequence") assert.equal(left.length, 6);
        assert.ok(ballOn(next).length > 0);
        assert.equal(next.inHand, next.balls[CUE] === null);
        if (next.freeBall) {
          assert.ok(last.foul);
          assert.ok(isSnookered(next));
        }
        // No ball rests on another, re-spotted colours included.
        const lying = next.balls.filter(Boolean);
        for (let i = 0; i < lying.length; i++)
          for (let j = i + 1; j < lying.length; j++)
            assert.ok(gap(lying[i], lying[j]) > D);
        assert.deepEqual(next.touching, []);
      }
      s = next;
    }
    assert.equal(s.over, true, "the frame finished");
    seen.frames++;
  }
  // The run must have reached the rare corners of the rules.
  for (const [what, count] of Object.entries(seen))
    assert.ok(count > 0, `random play never produced: ${what}`);
});
