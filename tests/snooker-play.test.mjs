// Moonpool snooker beyond the rules: table physics, strokes, the computer
// opponent, practice routines, trick shots and their rewards.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  strike,
  restingBalls,
  aimPath,
  cleanStroke,
  POCKETS,
  SEGMENTS,
  LENGTH,
  WIDTH,
  RADIUS,
} from "../src/snooker-table.js";
import { playStroke, cleanInput, decide } from "../src/snooker-stroke.js";
import { chooseStroke, LEVELS, seeded, pots, threat } from "../src/snooker-ai.js";
import {
  TRICKS,
  ROUTINES,
  trickFrame,
  routineFrame,
  judge,
  trickTier,
  routineTier,
  matchTier,
  cushionsBeforeContact,
} from "../src/snooker-challenges.js";
import { award, balance, tierOf, TIER_WOOL, WIN_WOOL } from "../src/moonpool-rewards.js";
import { newFrame, placeCue, TABLE, BLACK, PINK, BLUE, YELLOW, nominations } from "../src/snooker.js";
import { games } from "../src/save/catalog.js";

const R = RADIUS;
const empty = () => Array(22).fill(null);

test("the table matches the rules engine and its pockets are where the cushions open", () => {
  assert.equal(LENGTH, TABLE.length);
  assert.equal(WIDTH, TABLE.width);
  assert.equal(RADIUS, TABLE.ballRadius);
  assert.equal(POCKETS.length, 6);
  // Every cushion nose ends at a jaw that runs off the bed.
  for (const [x1, y1, x2, y2] of SEGMENTS)
    for (const v of [x1, x2]) assert(v >= -60 && v <= LENGTH + 60);
});

test("strokes are deterministic, leave their input alone and refuse nonsense", () => {
  const s = placeCue(newFrame(), 737 - 100, 889 + 150);
  const copy = JSON.stringify(s.balls);
  const stroke = { angle: Math.atan2(-60, 2000), power: 0.6, side: 0.3, top: -0.2 };
  const a = strike(s.balls, stroke, true),
    b = strike(s.balls, stroke);
  assert.equal(JSON.stringify(s.balls), copy);
  assert.deepEqual(a.positions, b.positions);
  assert.deepEqual(a.potted, b.potted);
  assert(a.frames.length > 30 && a.duration > 1);
  assert(a.frames.every((f) => f.length === 44));
  for (const bad of [
    { angle: NaN, power: 0.5 },
    { angle: 0, power: 0 },
    { angle: 0, power: 2 },
    { angle: 0, power: 0.5, side: 0.9, top: 0.9 },
    { angle: 99, power: 0.5 },
  ])
    assert.equal(cleanStroke(bad), null, JSON.stringify(bad));
  // Every ball ends on the bed, apart and inside the cushions.
  const rest = restingBalls(s.balls, a);
  const live = rest.filter(Boolean);
  for (const [x, y] of live) assert(x >= R - 1e-6 && x <= LENGTH - R + 1e-6 && y >= R - 1e-6 && y <= WIDTH - R + 1e-6);
  for (let i = 0; i < live.length; i++)
    for (let j = i + 1; j < live.length; j++)
      assert(Math.hypot(live[i][0] - live[j][0], live[i][1] - live[j][1]) > 2 * R - 0.5);
});

test("a straight pot drops, and spin decides where the cue ball goes", () => {
  const balls = empty();
  balls[0] = [1000, 889];
  balls[PINK] = [1600, 889];
  const where = {};
  for (const [name, top] of [
    ["screw", -0.9],
    ["stun", 0],
    ["follow", 0.9],
  ]) {
    const r = strike(balls, { angle: 0, power: 0.5, top });
    assert.equal(r.firstHit, PINK);
    where[name] = r.positions[0][0];
  }
  assert(where.screw < where.stun && where.stun < where.follow, JSON.stringify(where));
  assert(where.screw < 1000, "screw draws the cue ball back");
  // A cut into the left middle pocket.
  const cut = empty();
  cut[0] = [1400, 400];
  cut[YELLOW] = [1700, 200];
  const [px, py] = POCKETS[1];
  const to = Math.atan2(py - 200, px - 1700);
  const ghost = [1700 - 2 * R * Math.cos(to), 200 - 2 * R * Math.sin(to)];
  const r = strike(cut, { angle: Math.atan2(ghost[1] - 400, ghost[0] - 1400), power: 0.25 });
  assert.deepEqual(r.potted, [YELLOW]);
  assert.deepEqual(r.pockets, [1]);
  assert.equal(cushionsBeforeContact(r.events), 0);
});

test("side spin changes the angle off a cushion", () => {
  const balls = empty();
  balls[0] = [1000, 889];
  const off = (side) => strike(balls, { angle: 0, power: 0.35, side }).positions[0][1];
  const left = off(-0.8),
    plain = off(0),
    right = off(0.8);
  assert(Math.abs(plain - 889) < 1);
  // Right side sends the cue ball to the right (larger y) off the top cushion.
  assert(right > plain + 40 && left < plain - 40, `${left} ${plain} ${right}`);
});

test("a ball tight on the cushion runs past the middle pocket, straight in drops", () => {
  const balls = empty();
  // Rolled along the side cushion, it crosses the middle pocket's mouth.
  balls[0] = [1300, R + 2];
  const r = strike(balls, { angle: 0, power: 0.4 });
  assert.notEqual(r.pockets[0], 1);
  // Straight into the middle pocket drops.
  balls[0] = [LENGTH / 2, 300];
  const d = strike(balls, { angle: -Math.PI / 2, power: 0.2 });
  assert.deepEqual(d.potted, [0]);
});

test("the aiming guide finds the ghost ball and the tangent line", () => {
  const balls = empty();
  balls[0] = [1000, 889];
  balls[BLUE] = [1500, 889 + 20];
  const path = aimPath(balls, 0);
  assert.equal(path.hit, BLUE);
  assert(Math.abs(Math.hypot(path.ghost[0] - 1500, path.ghost[1] - 909) - 2 * R) < 1e-6);
  assert(Math.abs(path.object[0] * path.tangent[0] + path.object[1] * path.tangent[1]) < 1e-9);
  assert.equal(aimPath(balls, Math.PI).hit, 0);
});

test("playStroke applies the rules to the physics and checks the cue ball and nomination", () => {
  const s = newFrame();
  assert.equal(cleanInput(s, { angle: 0, power: 0.5 }), null, "cue ball in hand needs a spot");
  assert.equal(cleanInput(s, { angle: 0, power: 0.5, cue: [900, 889] }), null, "outside the D");
  const played = playStroke(s, { angle: Math.PI, power: 0.1, cue: [637, 989] });
  assert(played.next.last.foul);
  assert.equal(played.next.turn, 1);
  assert.equal(played.next.scores[1], 4);
  assert(decide(played.next, "putback", 1));
  assert.equal(decide(played.next, "putback", 0), null, "only the incoming player answers");
  // Colour phase: a nomination is required.
  const c = { ...newFrame(), phase: "colour", inHand: false, balls: newFrame().balls.map((b, i) => (i === 0 ? [600, 600] : b)) };
  assert.equal(cleanInput(c, { angle: 0, power: 0.3 }), null);
  assert(cleanInput(c, { angle: 0, power: 0.3, nominated: BLACK }));
  assert.equal(cleanInput(c, { angle: 0, power: 0.3, nominated: 3 }), null, "a red cannot be nominated");
});

test("the client and server copies of the shared snooker code match", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/(\.js)\?v=[\da-f]+"/g, '$1"');
  for (const file of ["snooker.js", "snooker-table.js", "snooker-stroke.js"])
    assert.equal(read("../src/" + file), read("../live-flock/worker/" + file), file + " differs from the worker copy");
});

test("each computer level finishes a frame, and better levels pot more", async () => {
  const rates = [];
  for (const level of LEVELS) {
    const rng = seeded(11);
    let s = newFrame(),
      strokes = 0,
      tries = 0,
      made = 0;
    while (!s.over && strokes < 260) {
      const pick = await chooseStroke(s, level, { rng });
      if (pick.kind === "choice") {
        s = decide(s, pick.choice, s.turn);
        assert(s, "the computer made a choice the rules allow");
        continue;
      }
      const r = playStroke(s, pick.input);
      assert(r, "the computer played a legal stroke");
      if (pick.kind === "pot") {
        tries++;
        if (r.next.last.scored && !r.next.last.foul) made++;
      }
      s = r.next;
      strokes++;
    }
    assert(s.over, `${level.name} finished a frame`);
    rates.push(made / Math.max(1, tries));
  }
  assert(rates[2] > rates[0], JSON.stringify(rates));
  assert(rates[2] > 0.7, "the pro pots most of what it goes for: " + rates[2]);
});

test("the computer plays safe when nothing is on and sees open pots", async () => {
  // Black over the top left pocket, cue ball close: any level goes for it.
  const s = { ...newFrame(), inHand: false, phase: "sequence", balls: empty() };
  s.balls[0] = [LENGTH - 700, 500];
  s.balls[BLACK] = [LENGTH - 250, 180];
  assert(pots(s.balls, s.balls[0], [BLACK], 0.002)[0].chance > 0.6);
  const pick = await chooseStroke(s, LEVELS[1], { rng: seeded(3) });
  assert.equal(pick.kind, "pot");
  // A red tucked behind the brown at the far end: the club player plays safe.
  const hidden = { ...newFrame(), inHand: false, phase: "red", balls: empty() };
  hidden.balls[0] = [400, 300];
  hidden.balls[1] = [3400, 1700];
  hidden.balls[18] = [3300, 1600];
  hidden.balls[17] = [3330, 1680];
  const safe = await chooseStroke(hidden, LEVELS[1], { rng: seeded(4) });
  assert.equal(safe.kind, "safety");
  assert(threat(hidden) < 0.3);
});

test("every trick shot can be made and judged, and every routine starts cleanly", () => {
  const solutions = {
    "moon-landing": null,
    plant: { angle: 0.846, power: 0.75 },
    escape: { angle: 0.208, power: 0.75, top: 0.6 },
    "three-rails": { angle: 0.124, power: 0.75, top: 0.6 },
  };
  for (const t of TRICKS) {
    const s = trickFrame(t);
    assert(s.balls[0] && !s.inHand, t.id + " places the cue ball");
    assert(nominations(s).length, t.id + " has a ball on");
    const ids = Object.keys(t.balls).map(Number);
    for (const id of ids) assert(s.balls[id]);
    const fixed = solutions[t.id];
    if (fixed) assert(judge(t, playStroke(s, fixed)).done, t.id + " is makeable");
    const miss = playStroke(s, { angle: 0, power: 0.02 });
    assert(miss && !judge(t, miss).done);
  }
  assert.deepEqual([1, 2, 3, 4].map(trickTier), [3, 2, 1, 0]);
  for (const r of ROUTINES) {
    const s = routineFrame(r);
    assert(s.inHand && !s.over);
  }
  const line = ROUTINES.find((r) => r.id === "line-up");
  assert.equal(routineFrame(line).balls.filter(Boolean).length, 21);
  assert.deepEqual([10, 20, 60, 147].map((n) => routineTier(line, n)), [0, 1, 2, 3]);
  assert.deepEqual([matchTier(false, 90), matchTier(true, 5), matchTier(true, 25), matchTier(true, 70)], [0, 1, 2, 3]);
});

test("rewards raise medals once, pay Wool once per tier and use the save catalogue", () => {
  const store = {
    data: {},
    getItem(k) {
      return this.data[k] ?? null;
    },
    setItem(k, v) {
      this.data[k] = v;
    },
  };
  for (const id of ["snooker", "snooker-practice", "trick-shots"]) assert(games.includes(id));
  assert.equal(balance(store), 0);
  const first = award("trick-shots/plant", { tier: 2 }, store);
  assert.equal(first.wool, TIER_WOOL[1] + TIER_WOOL[2]);
  assert.equal(award("trick-shots/plant", { tier: 2 }, store).wool, 0);
  assert.equal(award("trick-shots/plant", { tier: 3 }, store).wool, TIER_WOOL[3]);
  assert.equal(award("trick-shots/plant", { tier: 1 }, store).tier, 3);
  assert.equal(tierOf("trick-shots/plant", store), 3);
  const win = award("snooker/kip", { tier: 1, score: 31, bonus: WIN_WOOL.kip }, store);
  assert.equal(win.wool, TIER_WOOL[1] + WIN_WOOL.kip);
  assert.equal(award("bogus/x", { tier: 1 }, store), null);
  assert.equal(balance(store), TIER_WOOL[1] + TIER_WOOL[2] + TIER_WOOL[3] + TIER_WOOL[1] + WIN_WOOL.kip);
  const saved = JSON.parse(store.data["fleecefall.save"]);
  assert.equal(saved.medals["snooker/kip"].score, 31);
  assert.equal(saved.medals["trick-shots/plant"].verified, false);
});
