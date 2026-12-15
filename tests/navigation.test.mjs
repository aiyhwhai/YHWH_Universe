import test from "node:test";
import assert from "node:assert/strict";
import { quests, missionLog, redeem } from "../src/quests.js";
import { inventory } from "../src/progression.js";
import { worlds, arrival } from "../src/space.js";
import { worldMap, starChart, locationIndex } from "../src/navigation.js";
import { allowed, region } from "../src/rules.js";
import { sphere, small, levelFor } from "../src/detail.js";

test("Every outpost has a safe guided landing and distinct instant and flight actions", () => {
  const data = { room: -1, done: new Set() };
  const html = starChart(data);
  for (const [i, w] of worlds.entries()) {
    const pad = arrival(i);
    assert.equal(allowed(pad.x, pad.z, 0, []), true);
    assert.equal(region(pad.x, pad.z), w.name);
    assert.equal(
      pad.pitch < 0.1,
      ["concert", "computer", "vivapath", "pool"].includes(w.type),
    );
    for (const action of ["nav", "land"])
      assert.equal(
        html.split('data-panel="' + action + "-" + i + '"').length,
        2,
      );
  }
  assert(!html.includes("undefined"));
});
test("Map reports other players by island or interior and ignores spectators and untrusted names", () => {
  const state = {
    room: 0,
    done: new Set(["relic4"]),
    where: { x: 0, z: 25 },
    peers: [
      { x: 1, z: 25, zone: 0, name: "<script>" },
      { zone: 3 },
      { zone: 4 },
      { zone: 0, ...worlds[10] },
    ],
  };
  const { here, visitors } = locationIndex(state);
  assert.equal(here, "WallSheep");
  assert.deepEqual(
    [...visitors],
    [
      ["WallSheep", 1],
      ["Clubhouse", 1],
      ["VivaPath Island", 1],
    ],
  );
  const map = worldMap(state);
  assert(!map.includes("<script>"));
  assert(map.includes("1/6 crystals"));
  for (let i = 0; i < 10; i++)
    assert(map.includes('data-panel="isle-' + i + '"'));
});
test("Mission bonuses require the objective, use the chosen pilot and survive save migration", () => {
  const bag = inventory(),
    done = new Set(["talk0", "talk1", "talk3"]),
    credits = bag.credits;
  assert(!redeem("friends", done, bag, 1));
  assert(!redeem("bogus", done, bag, 1));
  done.add("talk2");
  assert(redeem("friends", done, bag, 1));
  const loaded = inventory(JSON.parse(JSON.stringify(bag)));
  assert(!redeem("friends", new Set([...done]), loaded, 0));
  assert.equal(loaded.credits, credits + 12);
  assert.equal(loaded.pilots[0].xp, 0);
  assert.equal(loaded.pilots[1].xp, 18);
  assert(!missionLog(done, loaded).includes("claim-friends"));
});
test("Quest routes advance as stars are picked up, including the final conversation", () => {
  const bag = inventory(),
    done = new Set();
  const get = (id) => quests(done, bag).find((q) => q.id === id);
  assert(!missionLog(done, bag).includes("undefined"));
  for (let i = 1; i <= 3; i++) {
    assert.equal(get("rescue").link, i);
    done.add("star" + i);
  }
  assert.equal(get("rescue").link, 0);
  assert(!redeem("rescue", done, bag, 0));
  done.add("hero");
  assert(redeem("rescue", done, bag, 0));
  for (const i of [8, 9, 10]) {
    assert.equal(get("tour").link, "land-" + i);
    done.add("port" + i);
  }
  assert(redeem("tour", done, bag, 0));
  assert.equal(get("voyage").n, 3);
  assert(!missionLog(done, bag).includes("undefined"));
});
test("Draw distant scenery with fewer triangles without reducing up-close mesh detail", () => {
  for (const base of [sphere, small]) {
    assert.equal(levelFor(48, base), base);
    assert(levelFor(3, base).index.count < levelFor(7, base).index.count);
    assert(levelFor(7, base).index.count < base.index.count);
  }
});

import { bearing } from "../src/aerobatics.js";
import { objective } from "../src/objectives.js";
import { lands } from "../src/rules.js";

test("Compass tracks a walking NPC and points correctly after many camera rotations", () => {
  const me = { x: 0, z: 0, y: 0 };
  const guide = { panel: "talk", x: 0, z: -5, y: 0 };
  const { point } = objective("friends", 0, undefined, [guide], lands, worlds);
  for (const angle of [0, -Math.PI * 24, Math.PI * 22])
    assert.equal(bearing(me, point, angle), "↑ 5 m");
  guide.x = 4;
  guide.z = 0;
  assert.equal(bearing(me, point, 0), "→ 4 m");
});
test("Each community star and crystal is on the intended island", () => {
  for (const [id, locations, offset] of [
    ["sun", lands, 2],
    ["tour", worlds, 10],
  ]) {
    for (const [i, w] of locations.entries()) {
      const { point } = objective(id, 0, i + offset, [], lands, worlds);
      assert.equal(region(point.x, point.z), w.name);
    }
  }
});
