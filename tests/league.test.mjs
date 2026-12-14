import { test } from "node:test";
import assert from "node:assert/strict";
import { cast, allowed } from "../src/rules.js";
import { inventory, stats, award, acquire, gear } from "../src/progression.js";
import { startRace, raceStep, lapNumber, gates } from "../src/circuit.js";
import { tennisStep, match } from "../src/tennis.js";

test("Each pilot trains independently and the group shares materials and credits", () => {
  const bag = inventory();
  assert.equal(
    new Set(cast.map((_, i) => JSON.stringify(stats(bag, i)))).size,
    8,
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
for (const steer of [true, false])
  test(
    steer
      ? "Steering and boosts beat both rivals over two laps"
      : "Impacts consume life and end a run",
    () => {
      const r = startRace(stats(inventory(), 0));
      let event;
      for (let i = 0; i < 6000; i++) {
        const gate =
          gates.find(([d]) => d > r.distance % (26 * Math.PI)) || gates[0];
        const target = gate[2] ? gate[1] : gate[1] > 0 ? -2 : 2;
        event = raceStep(
          r,
          1 / 120,
          steer ? Math.max(-1, Math.min(1, (target - r.lane) * 0.9)) : 0,
          true,
          false,
        );
        if (event === "finish") break;
      }
      assert.equal(event, "finish");
      if (steer) {
        assert.equal(r.place, 1);
        assert.equal(lapNumber(r), 2);
        assert(r.life > 0 && r.pads >= 6);
      } else assert.equal(r.life, 0);
    },
  );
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
    assert(Math.abs(s.ball.z + 4.12) < 0.14);
  });
}
