// Lowfold, the city at ground level (docs/fleecefall/lowfold.md): layout,
// traffic, pedestrians, events, medals and the way results pay Wool.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../fleecefall/src/lowfold-data.js";
import { catalogue, eventOf } from "../fleecefall/src/play-events.js";
import { games, rebuiltGames, destinations } from "../fleecefall/src/data.js";
import { finishRun } from "../fleecefall/src/rules.js";
import { freshSave, normalise, woolBalance, medalKey } from "../src/save/schema.js";
import { games as savedGames, districts, ground } from "../src/save/catalog.js";
import { finishPay, payouts } from "../src/save/economy.js";
import { dailyGoals, weeklyGoals } from "../src/save/goals.js";

const lots = L.cityLots();
const clearOf = (x, z, r = 0.5) => !L.lotAt(lots, x, z, r);

test("Lowfold is a game of its own, outside the five districts, with the usual medal ids", () => {
  assert.deepEqual(ground, ["lowfold"]);
  assert.ok(savedGames.includes("lowfold"));
  assert.ok(!Object.values(districts).flat().includes("lowfold"));
  assert.ok(games.lowfold && rebuiltGames.includes("lowfold"));
  assert.ok(destinations.lowfold.ground);
  for (const ev of catalogue.lowfold) assert.ok(medalKey("lowfold/" + ev.id), ev.id);
  assert.ok(eventOf("lowfold", "roam").practice, "free roam is practice");
  for (const id of ["wool-express", "lamb-roundup", "harbour-sprint", "ridge-stunts"]) {
    assert.ok(!eventOf("lowfold", id).practice, id + " pays");
    assert.ok(L.eventText[id], id + " has its line");
  }
});

test("a Lowfold finish pays Wool through finishRun like any short game, and free roam pays nothing", () => {
  const now = 1765843200000;
  const save = freshSave({ now, random: () => 0.5 });
  const r = finishRun(save, "lowfold", "wool-express", { tier: 2, time: 90000 }, { now, run: "a" });
  assert.equal(r.wool, payouts.short[2]);
  assert.equal(r.bonus, payouts.firstMedal[1] + payouts.firstMedal[2]);
  assert.equal(woolBalance(save), r.wool + r.bonus);
  assert.equal(finishPay("lowfold", 3), payouts.short[3], "the server pays the same");
  const before = woolBalance(save);
  const roam = finishRun(save, "lowfold", "roam", { tier: 0 }, { now, run: "b", practice: true });
  assert.equal(roam.wool + roam.bonus, 0);
  assert.equal(woolBalance(save), before);
});

test("Lowfold finishes count for no district in the goals", () => {
  const runs = [{ game: "lowfold", tier: 3 }, { game: "lowfold", tier: 1 }];
  assert.equal(dailyGoals["two-districts"].progress(runs), 0);
  assert.equal(weeklyGoals["district-tour"].progress(runs), 0);
  assert.equal(dailyGoals["finish-3"].progress(runs), 2, "but they are finishes");
  assert.equal(dailyGoals["two-districts"].progress([...runs, { game: "sky-mail", tier: 1 }, { game: "cloud-court", tier: 1 }]), 2);
});

test("the save keeps the Golden Bells found, and nothing else, in Lowfold's progress", () => {
  const save = freshSave({ now: 1765843200000, random: () => 0.5 });
  save.progress.lowfold = { bells: [3, 1, 1, 12, -1, "x", 9], junk: { a: 1 } };
  const back = normalise(JSON.parse(JSON.stringify(save)));
  assert.deepEqual(back.progress.lowfold, { bells: [1, 3, 9] });
});

test("the city: roads stay clear, every lot stands inside its block, the same city on every device", () => {
  assert.equal(L.HALF, 162);
  assert.deepEqual(L.cityLots(), lots, "seeded");
  assert.ok(lots.length > 80);
  for (const l of lots) {
    const cx = L.blockCentre(l.bx), cz = L.blockCentre(l.bz);
    assert.ok(Math.abs(l.x - cx) + l.w / 2 <= L.LOT + 0.01 && Math.abs(l.z - cz) + l.d / 2 <= L.LOT + 0.01, `lot in ${l.bx},${l.bz} keeps the pavement`);
    assert.ok(l.h >= 5 && l.h <= 50);
    assert.notEqual(l.quarter, "park");
  }
  for (let k = 0; k <= L.BLOCKS; k++)
    for (let s = -L.HALF; s <= L.HALF; s += 3) {
      assert.ok(clearOf(s, L.line(k), 0) && clearOf(L.line(k), s, 0), "road " + k + " at " + s);
      assert.ok(L.onRoad(s, L.line(k)));
    }
  for (const q of Object.keys(L.quarters)) assert.ok(lots.some((l) => l.quarter === q) || q === "park", q);
});

test("places, markers, doors, Hop car ranks and bells can all be reached", () => {
  for (const [k, p] of Object.entries(L.places)) assert.ok(clearOf(p[0], p[1], 1), k);
  for (const m of L.markers) assert.ok(clearOf(m.at[0], m.at[1], 1.5), m.event);
  for (const m of L.markers) assert.ok(eventOf("lowfold", m.event), m.event);
  for (const d of L.doors) assert.ok(clearOf(d[0], d[1], 0.5), "door " + d);
  for (const h of L.hopRanks) assert.ok(clearOf(h[0], h[1], 1.5), "rank " + h);
  const bells = L.bells(lots);
  assert.equal(bells.length, 10);
  for (const [x, y, z] of bells) {
    assert.ok(Math.abs(x) <= L.LIMIT && Math.abs(z) <= L.LIMIT);
    // On a roof (reached by the jetpack) or on open ground.
    const roof = L.floorAt(lots, x, z, y);
    assert.ok(Math.abs(y - 1 - roof) < 0.01 || (roof === 0 && y < 5), `bell at ${x},${z}`);
    if (roof) assert.ok(roof <= 24, "the jetpack reaches it");
  }
  for (const [x, z] of L.ramps) {
    assert.equal(L.quarterAt(x, z), "park");
    assert.ok(clearOf(x, z, 4));
  }
});

test("traffic keeps to the grid's lanes, turns at crossings and never leaves the city", () => {
  const cars = L.trafficStart(24, 3);
  const rnd = L.seeded(9);
  let turns = 0;
  for (let i = 0; i < 3000; i++)
    for (const c of cars) {
      const axis = c.axis;
      L.laneStep(c, 0.6, rnd);
      if (c.axis !== axis) turns++;
      const [x, z] = L.lanePos(c);
      assert.ok(Math.abs(x) <= L.HALF + L.LANE + 0.01 && Math.abs(z) <= L.HALF + L.LANE + 0.01, `${x},${z}`);
      assert.ok(L.onRoad(x, z));
      assert.ok(clearOf(x, z, 0.8));
    }
  assert.ok(turns > 100);
});

test("pedestrians walk round their block's pavement, off the road and clear of buildings", () => {
  for (const p of L.crowdStart(30, 4))
    for (let t = 0; t < 8 * L.WALK; t += 2.5) {
      const q = L.pedAt({ ...p, t });
      assert.ok(!L.onRoad(q.x, q.z), "on the pavement");
      assert.ok(clearOf(q.x, q.z, 0.3), `clear at ${q.x},${q.z}`);
    }
});

test("ramps launch from their lip and the stunt points reward air, spins and clean landings", () => {
  const [x, z, yaw, len, h] = L.ramps[0];
  const lip = L.rampAt(x + Math.sin(yaw) * (len / 2 - 0.3), z + Math.cos(yaw) * (len / 2 - 0.3));
  assert.ok(lip.lip && Math.abs(lip.y - h) < 0.2);
  const low = L.rampAt(x - Math.sin(yaw) * (len / 2 - 0.3), z - Math.cos(yaw) * (len / 2 - 0.3));
  assert.ok(!low.lip && low.y < 0.2);
  assert.equal(L.stuntPoints(0.2, 0, true), 0);
  assert.ok(L.stuntPoints(1.2, Math.PI * 2, true) > L.stuntPoints(1.2, 0, true));
  assert.ok(L.stuntPoints(1, 0, true) > L.stuntPoints(1, 0, false));
  assert.deepEqual([0, 1199, 1200, 2600, 4200].map(L.stuntTier), [0, 0, 1, 2, 3]);
});

test("medals for every event", () => {
  assert.deepEqual([[4, 10], [5, 140], [5, 100], [5, 70], [5, 200]].map(([n, t]) => L.expressTier(n, t)), [0, 1, 2, 3, 1]);
  assert.deepEqual([[3, 30], [4, 100], [6, 100], [6, 50]].map(([n, t]) => L.lambTier(n, t)), [0, 1, 2, 3]);
  assert.deepEqual([[1, true], [2, true], [3, true], [4, true], [1, false]].map(([p, f]) => L.sprintTier(p, f)), [3, 2, 1, 0, 0]);
});

test("lambs bolt from a sheep that comes close, tire, and stay in the park", () => {
  const rnd = L.seeded(2);
  const l = { x: L.lambs.start[0][0], z: L.lambs.start[0][1] };
  const sheep = { x: l.x + 3, z: l.z };
  const x0 = l.x;
  L.lambStep(l, 0.5, sheep, rnd);
  assert.ok(l.x < x0, "runs away");
  for (let i = 0; i < 400; i++) L.lambStep(l, 0.1, { x: l.x + 2, z: l.z + 1 }, rnd);
  assert.equal(L.quarterAt(l.x, l.z), "park");
  assert.ok(L.lambs.speed < 9.6, "a running sheep is faster");
});

test("the race path closes on itself round road crossings", () => {
  const len = L.pathLength();
  assert.ok(len > 800 && len < 1400);
  const a = L.pathAt(0), b = L.pathAt(len);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6);
  for (const [x, z] of L.sprintPath) assert.ok(L.onRoad(x, z) && clearOf(x, z, 1));
  for (let s = 0; s < len; s += 5) {
    const p = L.pathAt(s);
    assert.ok(L.onRoad(p.x, p.z), "on the road at " + s);
  }
});

test("every universe has a full flavour and an unknown one falls back to The RocketSheep", () => {
  for (const id of ["rocketsheep", "cartoonsheep", "hand-of-yhwh", "real-sheep"]) {
    const f = L.flavours[id];
    assert.equal(f.sky.length, 3);
    for (const q of ["old", "neon", "harbour", "launch", "shop"]) assert.ok(f.quarters[q].length >= 2, id + " " + q);
    assert.ok(["gantry", "watertower", "belltower", "mill"].includes(f.landmark));
  }
  assert.equal(new Set(Object.values(L.flavours).map((f) => f.landmark)).size, 4, "a landmark each");
  assert.equal(L.flavourOf("nope"), L.flavours.rocketsheep);
});

// ---- Each universe's kit (roofs, trees, lamps, cars) ---------------------------
const universes = ["rocketsheep", "cartoonsheep", "hand-of-yhwh", "real-sheep"];
const shaped = L.roofKinds.filter((k) => k !== "flat");

test("every universe has its own kit of roofs, trees, lamps and cars, and The RocketSheep keeps flat roofs", () => {
  for (const part of ["roof", "tree", "lamp", "car"]) {
    const used = universes.map((id) => L.flavours[id].kit[part]);
    for (const k of used) assert.ok(L.kitParts[part].includes(k), `${part} ${k}`);
    assert.equal(new Set(used).size, 4, `four different ${part}s`);
  }
  for (const id of universes) assert.ok(L.flavours[id].roofs.length >= 2, id + " roof colours");
  assert.equal(L.flavours.rocketsheep.kit.roof, "flat");
});

test("a flat roof is the building's top; towers, hangars and the depot are flat in every universe", () => {
  for (const l of lots) {
    assert.equal(L.roofRise(l, "flat"), 0);
    assert.equal(L.roofRise(l), 0);
    assert.equal(L.roofRise(l, "thatch"), 0, "an unknown roof is flat");
    assert.equal(L.floorAt(lots, l.x, l.z, 99), l.h);
    assert.equal(L.floorAt(lots, l.x, l.z, 99, "flat"), l.h);
    if (["tower", "hangar", "depot"].includes(l.kind)) for (const k of shaped) assert.equal(L.roofRise(l, k), 0, l.kind);
  }
});

test("shaped roofs rise from the eaves to the ridge and a sheep can walk all the way over them", () => {
  for (const kind of shaped) {
    const roofed = lots.filter((l) => L.roofRise(l, kind) > 0);
    assert.ok(roofed.length >= 60, kind + " roofs most of Old Fold and the harbour");
    for (const l of roofed) {
      const rise = L.roofRise(l, kind);
      assert.ok(rise >= 1.5 && rise <= 4, `${kind} rise ${rise}`);
      assert.equal(L.roofAt(l, l.x, l.z, kind), rise, "highest in the middle");
      // Across the ridge and along it, one running step at a time (0.33 m).
      for (const [ax, az] of [[1, 0], [0, 1]]) {
        const half = (ax ? l.w : l.d) / 2;
        let last = null;
        // A walker that starts on the eaves and keeps whatever floor it is given.
        let y = l.h;
        for (let s = -half + 0.01; s < half; s += 0.33) {
          const x = l.x + ax * s, z = l.z + az * s;
          const h = L.roofAt(l, x, z, kind);
          assert.ok(h >= 0 && h <= rise + 1e-9);
          // Walking in from a gable end starts at the wall; everywhere else each step is small.
          if (last !== null) assert.ok(Math.abs(h - last) < 0.45, `${kind} step ${(h - last).toFixed(2)} on ${l.w}x${l.d}`);
          last = h;
          if (s === -half + 0.01 && h > 0.5) y = l.h + h; // dropped onto a gable end from above
          const floor = L.floorAt(lots, x, z, y, kind);
          assert.ok(Math.abs(floor - (l.h + h)) < 1e-9, `${kind}: the floor is the roof (${floor} against ${l.h + h})`);
          y = floor;
          // Standing on the roof, nothing pushes the sheep off it.
          const p = { x, z };
          assert.equal(L.pushOut([l], p, 0.45, y, kind), null);
        }
      }
      // The eaves are level with the walls.
      assert.ok(L.roofAt(l, l.x + l.w / 2, l.z + l.d / 2, kind) < 1e-9);
    }
  }
});

test("a gable end and a vault's end are walls; a hip slopes down to every wall", () => {
  const house = lots.find((l) => l.kind === "house" && l.w === 32);
  const end = house.x + house.w / 2;
  for (const kind of ["gable", "vault"]) {
    const rise = L.roofRise(house, kind);
    // Flying at the end wall below the ridge: pushed back out, as by any wall.
    const p = { x: end + 0.2, z: house.z };
    assert.equal(L.pushOut([house], p, 0.45, house.h + rise - 0.5, kind), house, kind);
    assert.ok(p.x >= end + 0.45 - 1e-9);
    // Above the ridge there is nothing to bump.
    assert.equal(L.pushOut([house], { x: end + 0.2, z: house.z }, 0.45, house.h + rise, kind), null);
  }
  // With a flat roof the same sheep is above the walls and flies on.
  assert.equal(L.pushOut([house], { x: end + 0.2, z: house.z }, 0.45, house.h + 1, "flat"), null);
  // A hip has no end wall: just above the eaves is clear on every side.
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const p = { x: house.x + dx * (house.w / 2 + 0.2), z: house.z + dz * (house.d / 2 + 0.2) };
    assert.equal(L.pushOut([house], p, 0.45, house.h + 0.3, "hip"), null);
  }
  // Below the eaves every roof's house is a wall, as before.
  for (const kind of L.roofKinds) assert.equal(L.pushOut([house], { x: end + 0.2, z: house.z }, 0.45, house.h - 1, kind), house);
});

test("the same ten bells in every universe; a roof bell hangs a metre over that universe's roof", () => {
  const flat = L.bells(lots);
  for (const id of universes) {
    const kind = L.flavours[id].kit.roof;
    const bells = L.bells(lots, kind);
    assert.equal(bells.length, 10);
    bells.forEach(([x, y, z], i) => {
      assert.equal(x, flat[i][0]);
      assert.equal(z, flat[i][2]);
      const l = L.lotAt(lots, x, z);
      if (!l || flat[i][1] < l.h) return assert.equal(y, flat[i][1], "a bell on the ground is where it was");
      assert.ok(Math.abs(y - 1 - (l.h + L.roofAt(l, x, z, kind))) < 1e-9, `${id} bell ${i}`);
      assert.ok(Math.abs(L.floorAt(lots, x, z, y, kind) - (y - 1)) < 1e-9, "a sheep under it stands on the roof");
      assert.ok(y - 1 <= 24, "the jetpack reaches it");
    });
  }
});
