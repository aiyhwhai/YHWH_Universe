import { test } from "node:test";
import assert from "node:assert/strict";
import {
  wild,
  tools,
  canPilot,
  availableTool,
  turn,
  battle,
  power,
  chance,
  recordCatch,
  shrine,
  islands,
  ballMax,
} from "../src/wild.js";
import { cast, allowed, region } from "../src/rules.js";
import { inventory, stats } from "../src/progression.js";
import {
  use,
  enterRoom,
  expedition,
  stepShrine,
  stones,
  runes,
  melody,
} from "../src/shrine.js";
import { validGuest } from "../src/room.js";
const fresh = (id = 0, w = wild[0], gear = [0, 0]) =>
  battle(id, stats(inventory(), id), w, gear, 5);
test("All original and catchable pilots have different powers and guest models", () => {
  assert.equal(new Set(cast.map((_, i) => power(i).move)).size, 20);
  for (let [p] of cast.entries()) {
    assert.ok(
      validGuest({
        id: "a".repeat(24),
        seq: 1,
        p,
        age: 1,
        zone: 0,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        lean: 0,
        trail: 1,
        pose: 0,
      }),
    );
  }
});
test("Old and damaged saves keep eight starters and cannot equip locked gear", () => {
  const bag = inventory({
    credits: 174,
    pilots: [{ xp: 400, carry: [2, 2] }],
    caught: ["fake"],
    balls: -1,
  });
  assert.equal(bag.pilots[0].xp, 400);
  assert.equal(bag.credits, 174);
  assert.equal(bag.balls, ballMax);
  assert.deepEqual(bag.pilots[0].carry, [0, 0]);
  assert.equal(cast.filter((_, i) => canPilot(bag, i)).length, 8);
  assert.equal(canPilot(bag, -1), false);
  assert.equal(availableTool(bag, tools[0][2]), false);
});
for (const w of wild)
  test("Find, weaken, catch, save and equip " + w.name, () => {
    const s = fresh(0, w),
      bag = inventory();
    assert.ok(allowed(w.x, w.z, 0, []));
    assert.ok(allowed(w.x + 1.73, w.z + 3.12, 0, []));
    assert.equal(region(w.x, w.z), w.place);
    assert.equal(canPilot(bag, w.index), false);
    assert.equal(turn(s, "catch"), null);
    for (let n = 0; n < 30 && !s.result; n++) {
      const a =
        chance(s) === 100
          ? "catch"
          : s.hp < 38 && !s.rest
            ? "rest"
            : !s.cool && s.foe > 33
              ? "power"
              : "tap";
      turn(s, a, () => 0.999);
    }
    assert.equal(s.result, "caught");
    assert.ok(s.foe > 0);
    assert.equal(s.balls, 4);
    assert.ok(recordCatch(bag, s));
    assert.equal(recordCatch(bag, s), false);
    const loaded = inventory(JSON.parse(JSON.stringify(bag)));
    assert.ok(canPilot(loaded, w.index));
    assert.deepEqual(loaded.caught, [w.key]);
    assert.equal(turn(s, "tap"), null);
  });
test("Soft bop never knocks out, a failed throw costs one ball and the second low-HP throw is certain", () => {
  const s = fresh();
  s.foe = Math.floor(s.w.health * 0.3);
  assert.ok(chance(s) < 100);
  turn(s, "catch", () => 0.999);
  assert.equal(s.balls, 4);
  assert.equal(chance(s), 100);
  turn(s, "catch", () => 0.999);
  assert.equal(s.result, "caught");
  const a = fresh();
  a.foe = 7;
  turn(a, "tap");
  assert.equal(a.foe, 1);
  a.balls = 0;
  assert.equal(turn(a, "catch"), null);
  turn(a, "power");
  assert.equal(a.result, "fainted");
  assert.equal(recordCatch(inventory(), a), false);
});
test("Cooldowns, healing, counters and defeat work for a wild rival", () => {
  const a = fresh();
  const hit = turn(a, "power");
  assert.equal(hit.loss, 0);
  assert.equal(turn(a, "power"), null);
  a.hp = 7;
  turn(a, "rest");
  assert.ok(a.hp > 20);
  assert.equal(turn(a, "rest"), null);
  a.hp = 1;
  turn(a, "tap");
  assert.equal(a.result, "lost");
});
test("Both spans of each new rainbow road are walkable and the new areas have edges", () => {
  for (const h of islands) {
    for (let n = 23; n < 57; n += 0.1)
      assert.ok(allowed(n * Math.sign(h.x), 25 * Math.sign(h.z), 0, []));
    for (let n = 25; n < 61; n += 0.1)
      assert.ok(allowed(h.x, n * Math.sign(h.z), 0, []));
    assert.ok(!allowed(h.x + 15, h.z, 0, []));
  }
  assert.ok(allowed(shrine.x, shrine.z, 0, []));
});
test("Lyra locks the crown until the tide, tune and orchard have been cleared", () => {
  const s = expedition({ keys: [] }, stats(inventory(), 0), [0, 0]);
  assert.equal(enterRoom(s, 4), false);
  enterRoom(s, 1);
  Object.assign(s, stones[0]);
  stepShrine(s, 0.01, 0, 0);
  s.x = 0;
  for (let i = 0; i < 180; i++) stepShrine(s, 0.01, 0, 0);
  assert.equal(s.tiles, 0);
  for (const stone of stones) {
    Object.assign(s, stone);
    stepShrine(s, 0.01, 0, 0);
  }
  assert.deepEqual(s.seals, [1]);
  enterRoom(s, 2);
  Object.assign(s, runes[1]);
  assert.equal(use(s, "fire"), "wrong");
  for (const n of melody) {
    s.cool = 0;
    Object.assign(s, runes[n]);
    use(s, "fire");
    stepShrine(s, 0.01, 0, 0);
  }
  assert.deepEqual(s.seals, [1, 2]);
  const phases = [];
  for (const n of [3, 4]) {
    assert.ok(enterRoom(s, n));
    for (let j = 0; j < 2400 && !s.result && s.enemies.length; j++) {
      if (s.shield) {
        phases.push(s.shield);
        assert.equal(use(s, "fire"), undefined);
        assert.equal(s.shots.length, 0);
        s.goal = stones[s.shield - 1];
      }
      if (s.hp <= 4) use(s, "tool");
      use(s, "fire");
      stepShrine(s, 1 / 90, 0, 0);
    }
    assert.equal(s.enemies.length, 0);
  }
  assert.deepEqual(
    phases.filter((n, i) => n !== phases[i - 1]),
    [1, 2],
  );
  assert.equal(s.result, "won");
  assert.deepEqual(s.seals, [1, 2, 3]);
});
test("A shrine checkpoint, earned weapons and utility items survive reload and have different powers", () => {
  const bag = inventory({
    caught: wild.map((w) => w.key),
    temple: { won: true, keys: [1, 2, 3] },
    pilots: [{ carry: [2, 2] }],
  });
  assert.deepEqual(bag.pilots[0].carry, [2, 2]);
  for (let i = 0; i < 3; i++) {
    const s = expedition(bag.temple, stats(bag, 0), [i, i]);
    enterRoom(s, 4);
    s.hp--;
    use(s, "tool");
    use(s, "fire");
    if (i === 0) assert.equal(s.hp, s.max);
    if (i === 1) assert.ok(s.wait > 0 && s.shots[0].arc);
    if (i === 2) assert.ok(s.immune > 2 && s.shots.length === 3);
  }
});
