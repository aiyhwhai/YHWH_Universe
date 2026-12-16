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
  newFrame,
  rackPositions,
  ballOn,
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

const D = 2 * TABLE.ballRadius;
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A frame with the cue ball placed and chosen balls only.
function table(layout, extra = {}) {
  const s = newFrame();
  s.balls = Array(22).fill(null);
  for (const [id, pos] of Object.entries(layout)) s.balls[id] = pos === true ? [...SPOTS[id]] : pos;
  s.inHand = false;
  return Object.assign(s, extra);
}
// A full rack in play with the cue ball on the brown side of the D.
const open = (extra) => Object.assign(placeCue(newFrame(), 700, 1000), { inHand: false }, extra);
const colours = Object.fromEntries(COLOURS.map((c) => [c, true]));

test("the rack holds 15 reds and 6 colours on their spots, none touching", () => {
  const balls = rackPositions();
  assert.equal(REDS.filter((id) => balls[id]).length, 15);
  assert.deepEqual(COLOURS.map(value), [2, 3, 4, 5, 6, 7]);
  for (const c of COLOURS) assert.deepEqual(balls[c], SPOTS[c]);
  assert.equal(balls[CUE], null);
  for (let i = 1; i < 22; i++)
    for (let j = i + 1; j < 22; j++) assert.ok(gap(balls[i], balls[j]) > D, `${i} touches ${j}`);
  // The apex red sits just behind the pink, the pack is centred, the black is clear.
  assert.ok(gap(balls[1], balls[PINK]) - D < 1);
  assert.ok(REDS.every((id) => balls[id][0] > balls[PINK][0] && balls[id][0] < balls[BLACK][0] - D));
  assert.equal(SPOTS[BLUE][0], TABLE.length / 2);
  assert.equal(SPOTS[BROWN][0], TABLE.baulk);
  assert.equal(SPOTS[BLACK][0], TABLE.length - 324);
});

test("a frame starts with the cue ball in hand and 147 on the table", () => {
  const s = newFrame({ first: 1 });
  assert.equal(s.turn, 1);
  assert.equal(s.inHand, true);
  assert.equal(pointsRemaining(s), 147);
  assert.deepEqual(ballOn(s), REDS);
  assert.throws(() => applyShot(s, { firstHit: 1 }), /Place the cue ball/);
});

test("the cue ball in hand must go on or within the D", () => {
  const s = newFrame();
  assert.ok(legalCuePlacement(s, 700, 889 + 100));
  assert.ok(legalCuePlacement(s, TABLE.baulk, 889 + 150));
  assert.ok(!legalCuePlacement(s, TABLE.baulk + 5, 889 + 100), "above the baulk line");
  assert.ok(!legalCuePlacement(s, 500, 889 + 280), "outside the semicircle");
  assert.ok(!legalCuePlacement(s, TABLE.baulk, 889 + 20), "touching the brown");
  assert.throws(() => placeCue(s, 100, 100));
  const placed = placeCue(s, 600, 900);
  assert.deepEqual(placed.balls[CUE], [600, 900]);
  assert.equal(s.balls[CUE], null, "the input state is not mutated");
  assert.throws(() => placeCue(open(), 600, 900), /not in hand/);
});

test("a missed shot passes the turn", () => {
  const s = applyShot(open(), { firstHit: 3, positions: { 0: [2000, 400] } });
  assert.equal(s.turn, 1);
  assert.equal(s.last.foul, false);
  assert.deepEqual(s.scores, [0, 0]);
  assert.deepEqual(s.balls[CUE], [2000, 400]);
  assert.equal(s.phase, "red");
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

test("two reds in one stroke both score", () => {
  const s = applyShot(open(), { firstHit: 2, potted: [2, 9] });
  assert.deepEqual(s.scores, [2, 0]);
  assert.equal(s.phase, "colour");
});

test("the colour is taken from the first ball hit when not declared", () => {
  const s = applyShot(open({ phase: "colour" }), { firstHit: BLUE, potted: [BLUE] });
  assert.equal(s.last.nominated, BLUE);
  assert.deepEqual(s.scores, [5, 0]);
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
  assert.deepEqual(s.breaks, [[15], []]);
  assert.deepEqual(s.highBreak, [15, 0]);
  assert.equal(s.turn, 1);
  s = applyShot(s, { firstHit: 3, potted: [3] });
  assert.equal(s.break, 1);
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
  assert.deepEqual(s.highBreak, [147, 0]);
  assert.deepEqual(s.breaks[0], [147]);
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
});

test("missing the colour after the last red starts the sequence", () => {
  let s = table({ 0: [1000, 300], ...colours }, { phase: "colour" });
  s = applyShot(s, { nominated: PINK, firstHit: PINK });
  assert.equal(s.turn, 1);
  assert.equal(s.phase, "sequence");
});

test("foul penalties are at least four and rise with the balls involved", () => {
  const hit = (extra, shot) => applyShot(open(extra), shot).last;
  assert.equal(hit({}, {}).penalty, 4);
  assert.deepEqual(hit({}, {}).reasons, ["no-ball-hit"]);
  assert.equal(hit({}, { firstHit: 1, potted: [CUE] }).penalty, 4);
  assert.equal(hit({}, { firstHit: YELLOW }).penalty, 4);
  assert.equal(hit({}, { firstHit: BLUE }).penalty, 5);
  assert.equal(hit({}, { firstHit: 1, potted: [1, PINK] }).penalty, 6);
  assert.equal(hit({}, { firstHit: 1, offTable: [BLACK] }).penalty, 7);
  assert.equal(hit({}, { firstHit: [1, GREEN] }).penalty, 4, "red and colour struck together");
  assert.equal(hit({}, { firstHit: [1, 2] }).foul, false, "two reds struck together");
  assert.equal(hit({}, { firstHit: 1, infractions: ["push"] }).penalty, 4);
  assert.equal(hit({}, { firstHit: 1, infractions: ["balls-not-spotted"] }).penalty, 7);
  const c = { phase: "colour" };
  assert.equal(hit(c, { nominated: BLACK }).penalty, 7);
  assert.equal(hit(c, { nominated: YELLOW, firstHit: 1 }).penalty, 4);
  assert.equal(hit(c, { nominated: YELLOW, firstHit: BLACK }).penalty, 7);
  assert.equal(hit(c, { nominated: PINK, firstHit: PINK, potted: [PINK, 3] }).penalty, 6);
  assert.equal(hit(c, { nominated: BLUE, firstHit: BLUE, potted: [CUE] }).penalty, 5);
  assert.equal(hit(c, {}).penalty, 7, "no colour declared and none hit");
  assert.deepEqual(hit(c, {}).reasons, ["not-nominated"]);
});

test("a foul gives the points to the opponent and ends the break", () => {
  let s = applyShot(open(), { firstHit: 1, potted: [1] });
  s = applyShot(s, { nominated: BLACK, firstHit: BLACK, potted: [BLACK, CUE] });
  assert.deepEqual(s.scores, [1, 7]);
  assert.equal(s.turn, 1);
  assert.equal(s.inHand, true);
  assert.equal(s.balls[CUE], null);
  assert.deepEqual(s.balls[BLACK], SPOTS[BLACK], "a colour potted in a foul is re-spotted");
  assert.deepEqual(s.breaks[0], [1]);
  assert.equal(s.phase, "red");
  assert.equal(s.afterFoul.offender, 0);
});

test("a red potted in a foul stays down", () => {
  const s = applyShot(open(), { firstHit: BLUE, potted: [7], positions: { 0: [1500, 300] } });
  assert.equal(s.last.penalty, 5);
  assert.equal(s.balls[7], null);
  assert.equal(pointsRemaining(s), 14 * 8 + 27);
});

test("in the colour sequence the penalty is the value of the ball on", () => {
  const s = applyShot(table({ 0: [1000, 300], [PINK]: true, [BLACK]: true }, { phase: "sequence" }), {});
  assert.equal(s.last.penalty, 6);
  const t = applyShot(table({ 0: [1000, 300], [PINK]: true, [BLACK]: true }, { phase: "sequence" }), {
    firstHit: PINK,
    potted: [PINK, BLACK],
  });
  assert.equal(t.last.penalty, 7);
  assert.deepEqual(t.last.respotted, [BLACK, PINK]);
  assert.deepEqual(t.balls[PINK], SPOTS[PINK]);
});

test("re-spotting: occupied spots, highest value first, then nearest the own spot", () => {
  // Black spot covered by a red, pink spot free.
  let s = table({ 0: [1000, 300], 1: [...SPOTS[BLACK]], 2: [2000, 300], ...colours, [BLACK]: [3000, 300], [PINK]: [2500, 300] }, { phase: "colour" });
  s = applyShot(s, { nominated: BLACK, firstHit: BLACK, potted: [BLACK] });
  assert.deepEqual(s.balls[BLACK], SPOTS[PINK]);

  // Two colours down in a foul: the black is placed first and takes its own spot.
  s = table({ 0: [1000, 300], 2: [2000, 300], ...colours }, { phase: "red" });
  s = applyShot(s, { firstHit: 2, potted: [BLUE, BLACK] });
  assert.deepEqual(s.balls[BLACK], SPOTS[BLACK]);
  assert.deepEqual(s.balls[BLUE], SPOTS[BLUE]);

  // Every spot occupied: as near as possible to its own spot, towards the top cushion.
  const reds = Object.fromEntries(COLOURS.map((c, i) => [i + 1, [...SPOTS[c]]]));
  const away = Object.fromEntries(COLOURS.map((c, i) => [c, [1200 + i * 100, 200]]));
  s = table({ 0: [1000, 500], 9: [2000, 300], ...reds, ...away }, { phase: "colour" });
  s = applyShot(s, { nominated: BLUE, firstHit: BLUE, potted: [BLUE] });
  assert.equal(s.balls[BLUE][1], SPOTS[BLUE][1]);
  const off = s.balls[BLUE][0] - SPOTS[BLUE][0];
  assert.ok(off > D && off < D + 1, `blue sits ${off} mm above its spot`);

  // No room between the black spot and the top cushion: below the spot instead.
  const wall = {};
  let n = 7;
  for (let x = SPOTS[BLACK][0] + D + 1; x < TABLE.length; x += D + 1) wall[n++] = [x, SPOTS[BLACK][1]];
  s = table({ 0: [1000, 500], 15: [2000, 300], ...reds, ...wall, ...away }, { phase: "colour" });
  s = applyShot(s, { nominated: BLACK, firstHit: BLACK, potted: [BLACK] });
  const below = SPOTS[BLACK][0] - s.balls[BLACK][0];
  assert.ok(below > D && below < D + 1, `black sits ${below} mm below its spot`);
  for (let i = 1; i < 22; i++)
    if (s.balls[i] && i !== BLACK) assert.ok(gap(s.balls[i], s.balls[BLACK]) > D, "re-spotted ball touches nothing");
});

test("the frame ends on the final black", () => {
  const end = (scores, shot) => applyShot(table({ 0: [1000, 300], [BLACK]: true }, { phase: "sequence", scores }), shot);
  let s = end([40, 50], { firstHit: BLACK, potted: [BLACK] });
  assert.equal(s.over, true);
  assert.equal(s.winner, 1, "potting the black was not enough");
  assert.deepEqual(s.scores, [47, 50]);
  s = end([50, 40], { firstHit: BLACK, potted: [BLACK, CUE] });
  assert.equal(s.over, true, "a foul on the last black ends the frame");
  assert.deepEqual(s.scores, [50, 47]);
  assert.equal(s.winner, 0);
  s = end([50, 44], {});
  assert.equal(s.winner, 1);
  assert.deepEqual(s.scores, [50, 51]);
  s = end([50, 40], { firstHit: BLACK });
  assert.equal(s.over, false, "a plain miss keeps the frame alive");
});

test("level scores re-spot the black and the next score or foul wins", () => {
  let s = applyShot(table({ 0: [1000, 300], [BLACK]: true }, { phase: "sequence", scores: [60, 53] }), {
    firstHit: BLACK,
    potted: [BLACK, CUE],
  });
  assert.equal(s.over, false);
  assert.equal(s.awaiting, "respot-choice");
  assert.equal(s.respot, true);
  assert.deepEqual(s.balls[BLACK], SPOTS[BLACK]);
  assert.equal(s.inHand, true);
  assert.throws(() => applyShot(s, {}), /re-spotted black/);
  s = placeCue(chooseRespotBreaker(s, 1), 700, 900);
  assert.equal(s.turn, 1);
  s = applyShot(s, { firstHit: BLACK });
  assert.equal(s.over, false);
  s = applyShot(s, { firstHit: BLACK, potted: [BLACK] });
  assert.equal(s.winner, 0);
  assert.deepEqual(s.scores, [67, 60]);
});

test("a player can concede", () => {
  const s = concede(open({ scores: [10, 90] }), 0);
  assert.equal(s.over, true);
  assert.equal(s.winner, 1);
});

test("snookers needed", () => {
  const s = table({ 0: [1000, 300], [PINK]: true, [BLACK]: true }, { phase: "sequence", scores: [20, 40] });
  assert.equal(pointsRemaining(s), 13);
  assert.equal(snookersNeeded(s, 0), 2);
  assert.equal(snookersNeeded(s, 1), 0);
  assert.equal(snookersNeeded(open({ scores: [0, 147] }), 0), 1);
});

test("snookered means no ball on can be hit on both edges", () => {
  const clear = table({ 0: [500, 889], 1: [1500, 889], [BLUE]: [1000, 300] });
  assert.equal(isSnookered(clear), false);
  const full = table({ 0: [500, 889], 1: [1500, 889], [BLUE]: [1000, 889] });
  assert.equal(isSnookered(full), true);
  const partial = table({ 0: [500, 889], 1: [1500, 889], [BLUE]: [1000, 889 + 60] });
  assert.equal(isSnookered(partial), true, "one edge covered is still a snooker");
  const other = table({ 0: [500, 889], 1: [1500, 889], 2: [1500, 400], [BLUE]: [1000, 889] });
  assert.equal(isSnookered(other), false, "another red is fully open");
  const byRed = table({ 0: [500, 889], 1: [1500, 889], 2: [1000, 889] });
  assert.equal(isSnookered(byRed), false, "a ball on never snookers");
  const behind = table({ 0: [500, 889], 1: [1500, 889], [BLUE]: [2000, 889] });
  assert.equal(isSnookered(behind), false, "balls beyond the ball on do not obstruct");
});

test("a free ball is offered after a foul that leaves a snooker", () => {
  const lay = { 0: [500, 889], 1: [1500, 889], [BLUE]: [1000, 889], [YELLOW]: [900, 300], [BLACK]: true };
  let s = applyShot(table(lay, { turn: 1 }), { firstHit: BLUE });
  assert.equal(s.last.penalty, 5);
  assert.equal(s.turn, 0);
  assert.equal(s.freeBall, true);
  assert.equal(s.afterFoul.freeBall, true);

  // Potting the free ball scores as a red and the ball comes back.
  let t = applyShot(s, { nominated: YELLOW, firstHit: YELLOW, potted: [YELLOW] });
  assert.equal(t.last.foul, false);
  assert.equal(t.last.freeBall, YELLOW);
  assert.equal(t.last.scored, 1);
  assert.deepEqual(t.balls[YELLOW], SPOTS[YELLOW]);
  assert.equal(t.phase, "colour");
  assert.equal(t.freeBall, false);

  // Free ball and a red together count one each.
  t = applyShot(s, { nominated: YELLOW, firstHit: YELLOW, potted: [YELLOW, 1] });
  assert.equal(t.last.scored, 2);
  assert.equal(t.balls[1], null);

  // Hitting a ball that was not nominated is still a foul.
  t = applyShot(s, { nominated: YELLOW, firstHit: BLUE });
  assert.equal(t.last.penalty, 5);

  // The free ball lapses if the turn is handed back.
  t = putBack(s);
  assert.equal(t.turn, 1);
  assert.equal(t.freeBall, false);
  assert.equal(applyShot(t, { nominated: YELLOW, firstHit: YELLOW }).last.foul, true);
});

test("no free ball when a ball on is open", () => {
  const s = applyShot(table({ 0: [500, 889], 1: [1500, 889], [BLUE]: [1000, 300] }), { firstHit: BLUE });
  assert.equal(s.freeBall, false);
});

test("with the cue ball in hand a free ball needs a snooker from the whole D", () => {
  let s = applyShot(table({ 0: [500, 889], 1: [1500, 889], [BLUE]: [1000, 889] }), { firstHit: 1, potted: [CUE] });
  assert.equal(s.inHand, true);
  assert.equal(s.freeBall, false, "the D offers an open angle");
  // A red hidden in a pocket of colours cannot be seen from anywhere in the D.
  const ring = {};
  COLOURS.forEach((c, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    ring[c] = [3000 + Math.cos(a) * 56, 889 + Math.sin(a) * 56];
  });
  s = applyShot(table({ 0: [500, 889], 1: [3000, 889], ...ring }), { firstHit: 1, potted: [CUE] });
  assert.equal(s.freeBall, true);
});

test("a free ball in the colour sequence scores the ball on", () => {
  const lay = { 0: [500, 889], [BROWN]: [1500, 889], [BLUE]: [1000, 889], [PINK]: [900, 300], [BLACK]: true };
  const s = applyShot(table(lay, { phase: "sequence", turn: 1 }), { firstHit: BLUE });
  assert.equal(s.freeBall, true);
  let t = applyShot(s, { nominated: PINK, firstHit: PINK, potted: [PINK] });
  assert.equal(t.last.scored, 4, "pink as free ball is worth the brown");
  assert.deepEqual(t.balls[PINK], SPOTS[PINK]);
  assert.deepEqual(ballOn(t), [BROWN]);
  assert.equal(t.turn, 0);
  // Free ball and ball on both down: only the ball on counts and it stays down.
  t = applyShot(s, { nominated: PINK, firstHit: PINK, potted: [PINK, BROWN] });
  assert.equal(t.last.scored, 4);
  assert.equal(t.balls[BROWN], null);
  assert.deepEqual(t.balls[PINK], SPOTS[PINK]);
  assert.deepEqual(ballOn(t), [BLUE]);
  // Free ball and ball on struck together is fair.
  assert.equal(applyShot(s, { nominated: PINK, firstHit: [PINK, BROWN] }).last.foul, false);
});

test("leaving a snooker behind the free ball is a foul, except on pink and black", () => {
  const lay = { 0: [500, 889], 1: [1500, 889], [BLUE]: [1000, 889], [YELLOW]: [900, 300] };
  const s = applyShot(table(lay, { turn: 1 }), { firstHit: BLUE });
  // Roll the yellow in front of the red and tuck the cue ball behind it.
  let t = applyShot(s, { nominated: YELLOW, firstHit: YELLOW, positions: { 0: [1200, 300], [YELLOW]: [1350, 595] } });
  assert.deepEqual(t.last.reasons, ["snookered-behind-free-ball"]);
  assert.equal(t.last.penalty, 4);
  assert.deepEqual(t.scores, [5, 4]);
  // Snookered behind another ball instead is fair.
  t = applyShot(s, { nominated: YELLOW, firstHit: YELLOW, positions: { 0: [520, 889] } });
  assert.equal(t.last.foul, false);
  assert.equal(isSnookered(t), true);

  const last = { 0: [500, 889], [PINK]: [1500, 889], [BLACK]: [1000, 889] };
  const u = applyShot(table(last, { phase: "sequence", turn: 1 }), { firstHit: BLACK });
  assert.equal(u.freeBall, true);
  const v = applyShot(u, { nominated: BLACK, firstHit: BLACK, positions: { 0: [700, 889] } });
  assert.equal(v.last.foul, false);
});

test("a foul and a miss lets the opponent have the balls replaced", () => {
  const lay = { 0: [500, 889], 1: [1500, 889], 2: [1800, 500], [BLUE]: [1000, 889], [BLACK]: true };
  const start = table(lay);
  let s = applyShot(start, { positions: { 0: [2600, 1200] } });
  assert.equal(s.last.miss, true);
  assert.deepEqual(s.scores, [0, 4]);
  s = replaceBalls(s);
  assert.equal(s.turn, 0);
  assert.deepEqual(s.balls, start.balls);
  assert.deepEqual(s.scores, [0, 4]);
  assert.equal(s.warned, false, "no full-ball contact was available");
  // Potting a red by a fluke on the wrong first contact is still a miss.
  assert.equal(applyShot(start, { firstHit: BLUE, potted: [1] }).last.miss, true);
  // An in-off after reaching the ball on is a foul but not a miss.
  const inOff = applyShot(start, { firstHit: 1, potted: [CUE] });
  assert.equal(inOff.last.miss, false);
  assert.throws(() => replaceBalls(inOff), /No miss/);
  assert.equal(applyShot(start, { missWaived: true }).last.miss, false);
});

test("no miss is called when snookers are needed", () => {
  const lay = { 0: [500, 889], [PINK]: [1500, 889], [BLUE]: [1000, 889], [BLACK]: true };
  assert.equal(applyShot(table(lay, { phase: "sequence", scores: [10, 40] }), {}).last.miss, false);
  assert.equal(applyShot(table(lay, { phase: "sequence", scores: [40, 30] }), {}).last.miss, true);
  // The penalty itself leaves the striker needing snookers.
  assert.equal(applyShot(table(lay, { phase: "sequence", scores: [30, 43] }), {}).last.miss, false);
});

test("three misses with a full ball available lose the frame", () => {
  const start = table({ 0: [500, 889], 1: [1500, 889], [BLACK]: true }, { scores: [0, 100] });
  let s = applyShot(start, {});
  assert.equal(s.last.miss, false, "snookers were needed before the stroke");
  const even = table({ 0: [500, 889], 1: [1500, 889], [BLACK]: true });
  s = applyShot(even, {});
  assert.equal(s.afterFoul.missRun, 1);
  s = replaceBalls(s);
  assert.equal(s.warned, false);
  s = applyShot(s, { firstHit: BLACK });
  assert.equal(s.afterFoul.missRun, 2);
  s = replaceBalls(s);
  assert.equal(s.warned, true);
  s = applyShot(s, {});
  assert.equal(s.over, true);
  assert.equal(s.winner, 1);
  assert.ok(s.last.reasons.includes("three-misses"));
  // Hitting the ball on after a warning clears the count.
  s = replaceBalls(applyShot(replaceBalls(applyShot(even, {})), {}));
  s = applyShot(s, { firstHit: 1 });
  assert.equal(s.over, false);
  assert.equal(s.missRun, 0);
});

test("touching ball: playing away from a ball on counts as hitting it", () => {
  const lay = { 0: [1000, 889], 1: [1000 + D, 889], 2: [2000, 400], [BLUE]: [1000, 889 - D], [BLACK]: true };
  let s = applyShot(table({ ...lay, 0: [600, 889] }), { firstHit: 2, positions: { 0: [1000, 889] } });
  assert.deepEqual(s.touching, [1, BLUE]);
  // Touching a red with a red on: playing away and hitting nothing is fair.
  s.turn = 0;
  let t = applyShot(s, { positions: { 0: [300, 300] } });
  assert.equal(t.last.foul, false);
  assert.equal(t.turn, 1);
  assert.deepEqual(t.touching, []);
  // Reaching another ball afterwards is no foul either.
  assert.equal(applyShot(s, { firstHit: BLACK }).last.foul, false);
  // Moving the touching ball is a push.
  t = applyShot(s, { infractions: ["moved-touching-ball"] });
  assert.equal(t.last.foul, true);
  // Touching a colour that is not on gives no such cover.
  const c = { ...s, phase: "colour" };
  assert.equal(applyShot(c, { nominated: BLUE }).last.foul, false);
  assert.equal(applyShot(c, { nominated: BLACK }).last.penalty, 7);
});

test("shots naming balls that are not on the table are rejected", () => {
  const s = applyShot(open(), { firstHit: 1, potted: [1] });
  assert.throws(() => applyShot(s, { nominated: BLUE, firstHit: 1 }), /not on the table/);
  assert.throws(() => applyShot(s, { nominated: CUE, firstHit: BLUE }), /cannot be nominated/);
  assert.throws(() => applyShot(s, { nominated: BLUE, firstHit: 99 }), /not on the table/);
});

test("states are plain JSON and inputs are never mutated", () => {
  const start = open();
  const copy = JSON.stringify(start);
  let s = applyShot(start, { firstHit: 1, potted: [1, CUE] });
  assert.equal(JSON.stringify(start), copy);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  const fouled = JSON.stringify(s);
  putBack(s);
  assert.equal(JSON.stringify(s), fouled);
});
