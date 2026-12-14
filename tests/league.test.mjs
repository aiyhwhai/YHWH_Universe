import { test } from "node:test";
import assert from "node:assert/strict";
import { cast, allowed } from "../src/rules.js";
import { inventory, stats, award, acquire, gear } from "../src/progression.js";
import {
  startRace,
  raceStep,
  lapNumber,
  path,
  length,
  bendAt,
  items,
  frameAt,
} from "../src/aurora.js";
import { tennisStep, match } from "../src/tennis.js";

test("Each pilot trains independently and the group shares materials and credits", () => {
  const bag = inventory();
  assert.equal(
    new Set(cast.map((_, i) => JSON.stringify(stats(bag, i)))).size,
    20,
  );
  const before = stats(bag, 1);
  award(bag, 0, 180, 4, 0, 0);
  assert.equal(stats(bag, 0).level, 4);
  assert.deepEqual(stats(bag, 1), before);
  assert(acquire(bag, 0, 0));
  assert.equal(stats(bag, 0).Speed, 8);
  assert.equal(bag.credits, 9);
  assert(!acquire(bag, 1, 1));
  assert(acquire(bag, 1, 0));
  assert.equal(bag.credits, 9);
  assert(acquire(bag, 0, 3));
  assert.deepEqual(bag.parts, [0, 0]);
  assert.equal(stats(bag, 0).Speed, 7);
  assert(!acquire(bag, 0, 4));
  const loaded = inventory(JSON.parse(JSON.stringify(bag)));
  assert.deepEqual(loaded, bag);
  assert(acquire(loaded, 0, 3));
  assert.equal(stats(loaded, 0).Speed, 6);
  assert.equal(loaded.owned.length, 2);
});
test("Every equipment recipe consumes exactly the displayed materials once", () => {
  const bag = inventory();
  award(bag, 2, 900, 300, 30, 30);
  for (let i = 0; i < gear.length; i++) {
    const before = bag.parts.slice(),
      price = gear[i].recipe || [0, 0];
    assert(acquire(bag, 2, i));
    assert.deepEqual(
      bag.parts,
      before.map((n, j) => n - price[j]),
    );
    assert(acquire(bag, 2, i));
    assert.deepEqual(
      bag.parts,
      before.map((n, j) => n - price[j]),
    );
  }
  assert.equal(stats(bag, 2).level, 10);
});
test("Both stadium roads connect to the existing islands", () => {
  for (let x = 23; x < 48; x += 0.05) {
    assert(allowed(x, 2, 0, []));
    assert(allowed(-x, 2, 0, []));
  }
  assert(allowed(66, 1.58, 0, []));
  assert(!allowed(32, 6, 0, []));
});
const grid = () => startRace(stats(inventory(), 0));
const running = (fields = {}) =>
  Object.assign(grid(), { delay: 0, speed: 51, ...fields });
test("Closed course has continuous frames and banks into turns", () => {
  assert(length > 1400 && length < 1460);
  assert(frameAt(0).p.distanceTo(frameAt(length).p) < 1e-6);
  for (let i = 0; i < path.length; i++) {
    const a = path[i],
      b = path[(i + 1) % path.length];
    assert(Math.abs(a.f.dot(a.right)) < 1e-6);
    assert(a.right.y * a.bend <= 0);
    assert(a.p.distanceTo(b.p) < 1.5);
    assert(a.up.dot(b.up) > 0.99);
  }
  for (const [key] of cast) {
    const r = startRace(stats(inventory(), 0), key);
    assert.equal(new Set([key, ...r.rivals.map((o) => o.key)]).size, 5);
  }
});
for (const fps of [30, 60, 120])
  test("Boosts, rolls and a clean two-lap victory at " + fps + " Hz", () => {
    const r = grid();
    let event;
    for (let i = 0; i < fps * 80; i++) {
      const d = r.distance % length;
      const goal = items.find((a) => a[0] > d);
      const target = goal && goal[0] - d < 52 ? goal[1] : 0;
      const axis = (target - r.lane) * 0.25 + bendAt(d + 10) * 0.6;
      event = raceStep(
        r,
        1 / fps,
        Math.max(-1, Math.min(1, axis)),
        true,
        false,
      );
      if (event === "finish") break;
    }
    assert.equal(event, "finish");
    assert.equal(r.place, 1);
    assert.equal(lapNumber(r), 2);
    assert.equal(r.splits.length, 2);
    assert(r.splits[0] > 17 && r.splits[0] < 25);
    assert.equal(r.splits[1], r.time);
    assert(r.time > 39 && r.time < 46);
    assert(r.life > 0 && r.pads >= 6 && r.rolls >= 1);
  });
test("Steering into an air brake tightens the line, drafting restores boost", () => {
  const left = running(),
    brake = running();
  for (let i = 0; i < 30; i++) {
    raceStep(left, 1 / 120, -1, false, false);
    raceStep(brake, 1 / 120, -1, false, true);
  }
  assert(brake.speed < left.speed && brake.lane < left.lane);
  const r = running({ energy: 0 });
  r.rivals[0].lane = 0;
  raceStep(r, 1 / 120, 0, false, false);
  assert(r.draft && r.energy > 0.001);
});
test("Shield hits have a cooldown, pink cells repair and an idle pilot eventually loses", () => {
  const r = running({ lane: 7.5, lateral: 8 });
  assert.equal(raceStep(r, 1 / 120, 1, false, false), "wall");
  const hurt = r.life;
  r.lane = 7.5;
  raceStep(r, 1 / 120, 1, false, false);
  assert.equal(r.life, hurt);
  Object.assign(r, { distance: 200.95, lane: -4 });
  assert.equal(raceStep(r, 1 / 120, 0, false, false), "cell");
  assert.equal(r.life, hurt + 1);
  const idle = grid();
  for (let i = 0; i < 120 * 50; i++)
    if (raceStep(idle, 1 / 120, 0, false, false) === "finish") break;
  assert.equal(idle.life, 0);
});
test("Earlier finishes count in fifth-place results", () => {
  const r = running({ distance: length * 2 - 0.08, splits: [34], time: 72 });
  for (const rival of r.rivals) rival.distance = length * 2;
  assert.equal(raceStep(r, 1 / 120, 0, false, false), "finish");
  assert.equal(r.place, 5);
  assert(r.time > 72 && r.time < 72.01);
});
for (const [shot, spin, power, charge] of [
  ["Star Smash", 0, 3, 0],
  ["Slice", 0, 0, 0],
  ["Topspin", -1, 0, 0],
  ["Lob", 1, 0, 0],
  ["Charged", 0, 0, 0.7],
]) {
  test(shot + " clears the net, bounces and changes the energy meter", () => {
    const s = Object.assign(match(), {
      phase: "play",
      power,
      charge,
      incoming: true,
      bounces: 1,
      ball: { x: 0, y: 0.85, z: 5.2, vx: 0, vy: 1, vz: 9 },
    });
    assert.equal(
      tennisStep(s, 1 / 120, 0, true, { spin, held: charge > 0 }),
      "hit",
    );
    assert.equal(s.shot, shot);
    assert.equal(s.power, power === 3 ? 0 : 1);
    while (s.ball.z > 0) tennisStep(s, 1 / 120, 0, false);
    assert(s.ball.y > 1.16);
    while (s.bounces === 0) tennisStep(s, 1 / 120, 0, false);
    const depths = {
      Lob: 5.68,
      Topspin: 5.19,
      Charged: 4.85,
      "Star Smash": 4.72,
      Slice: 4.12,
    };
    assert(Math.abs(s.ball.z + depths[shot]) < 0.14);
  });
}
