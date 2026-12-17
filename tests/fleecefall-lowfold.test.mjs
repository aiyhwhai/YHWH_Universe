// Lowfold, the city at ground level (docs/fleecefall/lowfold.md): layout,
// traffic, pedestrians, events, medals, the way results pay Wool, each
// universe's kit, the player's own things (garage build, gear) at work, and
// the city's story, The Wool Run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as L from "../fleecefall/src/lowfold-data.js";
import * as W from "../fleecefall/src/lowfold-story.js";
import { catalogue, eventOf } from "../fleecefall/src/play-events.js";
import { games, rebuiltGames, destinations } from "../fleecefall/src/data.js";
import { finishRun } from "../fleecefall/src/rules.js";
import { freshSave, normalise, woolBalance, medalKey } from "../src/save/schema.js";
import { games as savedGames, districts, ground } from "../src/save/catalog.js";
import { finishPay, payouts } from "../src/save/economy.js";
import { dailyGoals, weeklyGoals } from "../src/save/goals.js";
import { gear, gearSlots, lookSizes, lookDefaults } from "../src/save/catalog.js";
import { fleet, handling, styles } from "../src/paddock.js";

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

// ---- The player's own things: the garage build and the gear worn ---------------
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
const drive = (spec, legs) => {
  const c = { x: 0, z: 0, y: 0, yaw: 0, speed: 0, slip: 0, meter: 1, air: false, vy: 0, spin: 0 };
  for (const [n, i] of legs) for (let k = 0; k < n; k++) L.driveStep(c, 1 / 60, i, spec);
  return c;
};

test("the stock car drives as it always did: half its track top speed in town, every ratio 1", () => {
  for (const v of fleet.filter((f) => !f.ship)) {
    const s = L.carSpec(v.key);
    assert.equal(s.top, (v.top / 3.6) * 0.5, v.key);
    assert.equal(s.accel, v.accel * 0.85, v.key);
    for (const k of ["grip", "brake", "tank", "charge", "boost", "slide"]) assert.equal(s[k], 1, v.key + " " + k);
    assert.equal(s.paint, v.paint);
    assert.equal(s.look, null, "no build, no look of its own");
  }
  assert.equal(L.carSpec("skip").key, "merino", "an orbit ship is no street car");
  assert.equal(L.carSpec("nope").key, "merino");
  // The same scripted drive as the first slice's handling gave (metres, radians).
  const c = drive(L.carSpec("merino"), [[180, { gas: 1 }], [60, { gas: 1, steer: 0.6, boost: true }], [60, { gas: -1, steer: -1 }], [30, { gas: 1, steer: 1, drift: true }], [120, { gas: 0 }]]);
  const was = [-28.334466164418348, 108.33752912817185, -0.6406319563378389, 3.909933333333372, -0.00009977722055352475, 1];
  [c.x, c.z, c.yaw, c.speed, c.slip, c.meter].forEach((v, i) => assert.ok(near(v, was[i], 1e-6), `value ${i}: ${v}`));
  // A spec with only a top speed and an acceleration (the patrol's) drives the same way.
  const bare = drive({ top: (222 / 3.6) * 0.5, accel: 11.4 * 0.85 }, [[180, { gas: 1 }], [60, { gas: 1, steer: 0.6, boost: true }]]);
  const full = drive(L.carSpec("merino"), [[180, { gas: 1 }], [60, { gas: 1, steer: 0.6, boost: true }]]);
  assert.deepEqual([bare.x, bare.z, bare.yaw, bare.speed], [full.x, full.z, full.yaw, full.speed]);
});

test("garage parts and tuning change the city car in the garage's own proportions", () => {
  const stock = L.carSpec("ram");
  const id = fleet.find((f) => f.key === "ram").id;
  const build = { rank: [3, 2, 1, 3, 2, 1], tune: [4, -3, 2, 1, -5, 0] };
  const s = L.carSpec("ram", build);
  const h0 = handling({ id, rank: [0, 0, 0, 0, 0, 0], tune: [0, 0, 0, 0, 0, 0] }), h = handling({ id, ...build });
  assert.ok(near(s.top / stock.top, h.top / h0.top));
  assert.ok(near(s.accel / stock.accel, h.accel / h0.accel));
  for (const k of ["grip", "brake", "tank", "charge", "boost", "slide"]) assert.ok(near(s[k], h[k] / h0[k]), k);
  // Each part on its own lifts its own number and nothing else.
  ["accel", "top", "grip", "brake", "tank", "charge"].forEach((k, part) => {
    const rank = [0, 0, 0, 0, 0, 0];
    rank[part] = 3;
    const one = L.carSpec("merino", { rank }), base = L.carSpec("merino");
    for (const j of ["accel", "top", "grip", "brake", "tank", "charge"]) {
      const ratio = one[j] / base[j];
      if (j === k) assert.ok(ratio > 1.1 && ratio < 1.5, `${k} rank 3 gives ${ratio}`);
      else assert.ok(near(ratio, 1), `${k} leaves ${j} alone`);
    }
  });
  // Ranks and sliders outside the garage's range, or junk, are the stock car.
  for (const junk of [{ rank: [9, -4, 2.5, "3", null, NaN], tune: [99, -99] }, { rank: "333333", tune: 7 }, {}, null]) {
    const j = L.carSpec("merino", junk);
    assert.ok(j.rank.every((r) => r >= 0 && r <= 3) && j.tune.every((v) => v >= -5 && v <= 5));
    for (const k of ["top", "accel", "grip", "brake", "tank", "charge"]) assert.ok(Number.isFinite(j[k]) && j[k] > 0, k);
  }
  assert.deepEqual(L.carSpec("merino", { rank: [9, -4, 2.5, "3", null, NaN] }).rank, [3, 0, 0, 0, 0, 0]);
});

test("the parts do what they say on the street", () => {
  const base = L.carSpec("merino");
  const built = (part) => {
    const rank = [0, 0, 0, 0, 0, 0];
    rank[part] = 3;
    return L.carSpec("merino", { rank });
  };
  // Boost tank: the same boost lasts longer.
  const burn = (spec) => {
    const c = drive(spec, [[60, { gas: 1 }]]);
    let n = 0;
    while (c.meter > 0 && n < 2000) L.driveStep(c, 1 / 60, { gas: 1, boost: true }, spec), n++;
    return n / 60;
  };
  assert.ok(near(burn(base), 2.5, 0.05), "a stock tank boosts for 2.5 s");
  assert.ok(near(burn(built(4)) / burn(base), built(4).tank, 0.02));
  // Charger: an empty tank comes back sooner.
  const refill = (spec) => {
    const c = { x: 0, z: 0, yaw: 0, speed: 0, slip: 0, meter: 0, air: false };
    let n = 0;
    while (c.meter < 1 && n < 5000) L.driveStep(c, 1 / 60, {}, spec), n++;
    return n / 60;
  };
  assert.ok(near(refill(base) / refill(built(5)), built(5).charge, 0.02));
  // Brakes: from the same speed the car stops in less road.
  const stop = (spec) => {
    const c = { x: 0, z: 0, yaw: 0, speed: 25, slip: 0, meter: 1, air: false };
    while (c.speed > 0.5) L.driveStep(c, 1 / 60, { gas: -1 }, spec);
    return c.z;
  };
  assert.ok(stop(built(3)) < stop(base) * 0.9);
  // Tyres: at speed the car turns tighter.
  const turned = (spec) => Math.abs(drive(spec, [[240, { gas: 1 }], [60, { gas: 1, steer: 1 }]]).yaw);
  assert.ok(turned(built(2)) > turned(base) * 1.03);
  // Engine and turbo: quicker off the line, faster flat out.
  assert.ok(drive(built(0), [[60, { gas: 1 }]]).speed > drive(base, [[60, { gas: 1 }]]).speed * 1.1);
  assert.ok(drive(built(1), [[600, { gas: 1 }]]).speed > drive(base, [[600, { gas: 1 }]]).speed * 1.1);
  // The boost flame is lit only while the car boosts.
  const c = drive(base, [[30, { gas: 1, boost: true }]]);
  assert.equal(c.boosting, true);
  L.driveStep(c, 1 / 60, { gas: 1 }, base);
  assert.equal(c.boosting, false);
  c.meter = 0;
  L.driveStep(c, 1 / 60, { gas: 1, boost: true }, base);
  assert.equal(c.boosting, false, "an empty tank lights nothing");
});

test("a car's look is read by name, in the garage's order, and falls back to the garage's stock look", () => {
  assert.deepEqual(Object.values(L.carLooks).map((r) => r.length), lookSizes, "the garage's rows and options");
  assert.deepEqual(Object.values(L.carLooks).map((r) => r.length), styles.map((r) => r.length - 1), "the classic workshop's too");
  const stock = L.carLook("merino", {});
  Object.keys(L.carLooks).forEach((row, i) => assert.equal(stock[row], L.carLooks[row][lookDefaults[i]], row));
  assert.equal(stock.paint, fleet[0].paint);
  for (const c of ["paint", "accent", "glowColour", "metal", "glassColour", "lampColour"]) assert.match(stock[c], /^#[0-9a-f]{6}$/i, c);
  const mine = L.carLook("curl", { paint: "#3258FF", accent: "#ffe12a", glow: "javascript:1", look: [2, 3, 0, 1, 2, 0, 2, 1, 3] });
  assert.deepEqual(
    [mine.finish, mine.graphics, mine.aero, mine.wing, mine.wheels, mine.ride, mine.glow, mine.glass, mine.lamps],
    ["chrome", "circuit", "stock", "lip", "mesh", "low", "neon", "ice", "pink"],
  );
  assert.equal(mine.paint, "#3258FF");
  assert.equal(mine.accent, "#ffe12a");
  assert.equal(mine.glowColour, "#37ffee", "a colour that is not a colour is the stock one");
  const odd = L.carLook("merino", { look: [7, -1, "2", 1.5, null] });
  Object.keys(L.carLooks).forEach((row, i) => assert.equal(odd[row], L.carLooks[row][lookDefaults[i]], row + " falls back"));
  assert.equal(L.carSpec("curl", { look: [2, 3, 0, 1, 2, 0, 2, 1, 3] }).look.wing, "lip");
});

test("the build comes from the workshop where it has the car, and the parts always from the save", () => {
  const saved = { paint: "#111111", look: [1, 0, 0, 0, 0, 0, 0, 0, 0], rank: [1, 2, 3, 0, 0, 0], tune: [1, 1, 1, 1, 1, 1] };
  // No workshop record: the save's own build.
  const a = L.ownBuild("puff", saved, null);
  assert.equal(a.paint, "#111111");
  assert.deepEqual(a.look, saved.look);
  assert.deepEqual(a.rank, saved.rank);
  assert.deepEqual(a.tune, saved.tune);
  // The workshop has the car: its paint, look and tuning; the save's parts.
  const classic = { cars: { puff: { id: 1, paint: "#22ff22", look: [2, 3, 2, 3, 3, 2, 2, 2, 3], tune: [-5, 5, 0, 0, 0, 0], rank: [3, 3, 3, 3, 3, 3] } } };
  const b = L.ownBuild("puff", saved, classic);
  assert.equal(b.paint, "#22ff22");
  assert.deepEqual(b.look, [2, 3, 2, 3, 3, 2, 2, 2, 3]);
  assert.deepEqual(b.tune, [-5, 5, 0, 0, 0, 0]);
  assert.deepEqual(b.rank, saved.rank, "parts the save never bought do not count");
  // Another car's record, or junk, changes nothing.
  for (const junk of [{ cars: { ram: classic.cars.puff } }, { cars: "puff" }, { cars: { puff: 5 } }, "x", 7, []]) assert.deepEqual(L.ownBuild("puff", saved, junk), a);
  // A fresh save and no workshop: the stock build, which drives like the stock car.
  const fresh = freshSave({ now: 1765843200000, random: () => 0.5 });
  const key = fresh.garage.active.street;
  const spec = L.carSpec(key, L.ownBuild(key, fresh.garage.vehicles[key], null));
  const stock = L.carSpec(key);
  for (const k of ["top", "accel", "grip", "brake", "tank", "charge", "boost", "slide", "paint"]) assert.equal(spec[k], stock[k], k);
  assert.equal(spec.look.finish, "gloss");
});

test("worn gear works on the ground, by rank, and only gear that is owned and worn", () => {
  const none = L.perks(null);
  assert.deepEqual(none, { run: 1, jump: 1, fuel: 1, tank: 1, charge: 1, fuss: 1, chime: 0, worn: [] });
  assert.deepEqual(L.perks(freshSave({ now: 1765843200000, random: () => 0.5 }).kit), none, "a new pilot has no gear");
  // Each perk grows with the rank.
  for (const [id, p] of Object.entries(L.gearPerks)) {
    const slot = gear[id][0];
    let last = null;
    for (const rank of [1, 2, 3]) {
      const r = L.perks({ gear: { [id]: rank }, worn: { [slot]: id } });
      assert.deepEqual(r.worn.map((w) => [w.id, w.rank]), [[id, rank]]);
      for (const k of ["run", "jump", "fuel", "tank", "charge"]) assert.ok(near(r[k], 1 + (p[k] || 0) * rank), `${id} ${k}`);
      assert.ok(near(r.fuss, 1 - (p.calm || 0) * rank), id + " fuss");
      assert.equal(r.chime, (p.chime || 0) * rank);
      if (last) for (const k of ["run", "jump", "fuel", "tank", "charge", "chime"]) assert.ok(r[k] >= last[k]);
      last = r;
    }
  }
  // Owned but not worn, or worn but not owned, does nothing; nor does gear for another sport.
  assert.deepEqual(L.perks({ gear: { "comet-runners": 3 }, worn: {} }), none);
  assert.deepEqual(L.perks({ gear: {}, worn: { boots: "comet-runners" } }), none);
  assert.deepEqual(L.perks({ gear: { "meteor-racket": 3, "glacier-snowboard": 2 }, worn: { tool: "meteor-racket", snowboard: "glacier-snowboard" } }), none);
  assert.deepEqual(L.perks({ gear: { toString: 3 }, worn: { boots: "toString" } }), none);
  // A full kit adds up.
  const full = L.perks({
    gear: { "comet-runners": 3, "orbit-suit": 3, "nova-regulator": 3, "halo-shield": 3, "petal-bells": 3, "storm-fins": 3 },
    worn: { boots: "comet-runners", suit: "orbit-suit", tool: "nova-regulator", shield: "halo-shield", chime: "petal-bells", drive: "storm-fins" },
  });
  assert.ok(near(full.run, 1.21) && near(full.fuel, 1.48) && near(full.tank, 1.36) && near(full.charge, 1.36) && near(full.fuss, 0.64));
  assert.equal(full.chime, 90);
  const calmest = L.perks({ gear: { "cloud-armour": 3, "halo-shield": 3 }, worn: { suit: "cloud-armour", shield: "halo-shield" } }).fuss;
  assert.ok(near(calmest, 0.34) && calmest >= 0.25, "the calmest kit still raises a third of the fuss");
  for (const k of ["run", "jump"]) assert.ok(full[k] <= 1.3, "no perk makes the city a different game");
  assert.ok(L.foot.run * 1.3 < L.carSpec("merino").top * 0.6, "a sheep in the best boots is still slower than a car");
});

test("every perk belongs to real gear, under the shop's own name", () => {
  const shop = readFileSync("fleecefall/src/shop.js", "utf8");
  for (const [id, p] of Object.entries(L.gearPerks)) {
    assert.ok(Object.hasOwn(gear, id), id);
    assert.ok(gearSlots.includes(gear[id][0]));
    assert.ok(shop.includes(`"${id}": [N_("${p.name}")`), `${id} is "${p.name}" in the shop`);
    assert.ok(p.text.length > 8);
  }
  // One perk kind per boots, so two pairs of boots never stack (a slot holds one item).
  const slots = Object.keys(L.gearPerks).map((id) => gear[id][0]);
  assert.ok(new Set(slots).size >= 5, "boots, tool, suit, shield, chime and drive all matter");
});

// ---- The Wool Run ---------------------------------------------------------------

test("The Wool Run opens chapter by chapter with Lowfold medals, and keeps nothing in the save", () => {
  const now = 1765843200000;
  const save = freshSave({ now, random: () => 0.5 });
  const start = W.state(save);
  assert.deepEqual(start.open, [true, false, false, false, false], "the premise is told from the start");
  assert.equal(start.count, 1);
  assert.equal(start.next.id, "first-run");
  assert.equal(start.next.job, "wool-express");
  assert.equal(start.done, false);
  // A finish without a medal opens nothing; any medal opens the job's chapter.
  finishRun(save, "lowfold", "wool-express", { tier: 0, time: 150000 }, { now, run: "a" });
  assert.equal(W.state(save).count, 1);
  finishRun(save, "lowfold", "wool-express", { tier: 1, time: 140000 }, { now, run: "b" });
  const one = W.state(save);
  assert.deepEqual(W.fresh(start, one).map((c) => c.id), ["first-run"]);
  assert.equal(one.next.id, "park");
  // Chapters open in any order: the stunt show before the lambs.
  finishRun(save, "lowfold", "ridge-stunts", { tier: 3, score: 5000 }, { now, run: "c" });
  const two = W.state(save);
  assert.deepEqual(two.open, [true, true, false, false, true]);
  assert.deepEqual(W.fresh(one, two).map((c) => c.id), ["show"]);
  assert.equal(two.next.id, "park", "the next chapter is the first still closed");
  finishRun(save, "lowfold", "lamb-roundup", { tier: 1, score: 4 }, { now, run: "d" });
  finishRun(save, "lowfold", "harbour-sprint", { tier: 2, score: 3 }, { now, run: "e" });
  const all = W.state(save);
  assert.ok(all.done && all.next === null && all.count === W.chapters.length);
  assert.deepEqual(W.fresh(all, all), []);
  // The story is read from the medals: reading it writes nothing, it has no
  // field of its own, and it survives a round trip through the save's
  // normaliser, so it follows a save to any device.
  const written = JSON.stringify(save);
  W.state(save);
  W.fresh(start, W.state(save));
  assert.equal(JSON.stringify(save), written);
  assert.deepEqual(Object.keys(save.progress.lowfold || {}), []);
  assert.ok(!/story|chapter|tale/i.test(Object.keys(save).join(" ") + Object.keys(save.progress).join(" ")));
  assert.ok(W.state(normalise(JSON.parse(written))).done);
  // A save from before the story (or a broken one) reads as the premise only.
  assert.equal(W.state({}).count, 1);
  assert.equal(W.state(null).count, 1);
});

test("every chapter has its job, every job its giver and its lines", async () => {
  const { sheepLooks } = await import("../fleecefall/src/models.js");
  assert.equal(W.chapters[0].job, undefined, "the first chapter is the premise");
  assert.equal(new Set(W.chapters.map((c) => c.id)).size, W.chapters.length);
  const told = W.chapters.filter((c) => c.job).map((c) => c.job);
  assert.deepEqual([...told].sort(), Object.keys(W.jobs).sort(), "one chapter a job");
  for (const c of W.chapters) {
    for (const k of ["title", "text", "goal"]) assert.ok(typeof c[k] === "string" && c[k].length > 8, c.id + " " + k);
    assert.ok(c.text.length > 200 && c.text.length < 700, c.id + " reads in a few lines");
    if (!c.job) continue;
    const ev = eventOf("lowfold", c.job);
    assert.ok(ev && !ev.practice, c.job + " is a paying event of the city");
    assert.ok(c.goal.includes(ev.name), c.id + " names its job");
  }
  for (const [id, j] of Object.entries(W.jobs)) {
    assert.ok(W.cast[j.who], id + " has a giver");
    assert.ok(L.stands[id], id + "'s giver has a place to stand");
    for (const k of ["brief", "win", "lose"]) assert.ok(j[k].length > 20, id + " " + k);
    assert.ok(W.cast[j.mid[0]] && j.mid[1].length > 20, id + " mid");
    assert.deepEqual(W.verdict(id, 2), [W.cast[j.who].name, j.win]);
    assert.deepEqual(W.verdict(id, 0), [W.cast[j.who].name, j.lose]);
  }
  assert.equal(W.verdict("roam", 0), null);
  // The crew are pilots of the character list; the villain and the inspector are the city's own.
  for (const [id, p] of Object.entries(W.cast)) {
    assert.ok(p.name && p.role, id);
    if (p.look) assert.equal(sheepLooks[p.look]?.name, p.name, id + " is the pilot of that name");
  }
  assert.equal(W.cast.devil.name, "Sheep Devil");
  assert.equal(W.cast.devil.look, undefined);
  assert.ok(W.taunts.length >= 3 && W.hello && W.grumble && W.end);
});

test("the story is a parody: wool is the only contraband, and nobody is hurt", () => {
  const lines = [
    W.title, W.end, W.hello, W.grumble, ...W.taunts,
    ...W.chapters.flatMap((c) => [c.title, c.text, c.goal]),
    ...Object.values(W.jobs).flatMap((j) => [j.brief, j.mid[1], j.win, j.lose]),
    ...Object.values(W.cast).map((p) => p.role),
    ...Object.values(L.eventText),
  ];
  // No drugs, drink or smoke; no weapons; no harm; no slurs of the trade.
  const never = /\b(drugs?|narco\w*|cocaine|heroin|opium|weed|meth|pills?|dope|dealers?|pushers?|addict\w*|junk\w*|high|stoned|sniff\w*|snort\w*|smok\w*|cigar\w*|tobacco|beer|wine|whisky|drunk|guns?|pistols?|rifles?|knife|knives|bombs?|bullets?|shoot\w*|shot|stab\w*|kill\w*|murder\w*|dead|die[sd]?|blood\w*|corpse|hostage|kidnap\w*|tortur\w*|bribe\w*|cartel|mafia|gang\w*)\b/i;
  for (const text of lines) assert.ok(!never.test(text), JSON.stringify(text.match(never)?.[0]) + " in: " + text);
  // What is run is wool, by name.
  const all = lines.join(" ");
  for (const word of ["wool", "fleece", "jumper", "Brimstone", "Bobbin", "polyester"]) assert.ok(all.includes(word), word);
});

test("the story's places stand in the same streets in every universe", () => {
  const sp = L.storyPlaces(lots);
  assert.equal(sp.mill.quarter, "harbour");
  assert.equal(sp.mill.kind, "warehouse");
  assert.deepEqual([sp.mill.bx, sp.mill.bz], L.MILL);
  assert.equal(sp.bobbin.quarter, "old");
  assert.equal(sp.bobbin.kind, "house");
  // The Bobbin faces the post depot across the road.
  assert.ok(sp.bobbin.z < 0 && L.places.depot[1] > 0 && Math.abs(sp.bobbin.x - L.places.depot[0]) < 12);
  // Sheep Devil stands in front of his mill, Urze by the Bobbin's door: on the
  // pavement, clear of walls, and off the line the pavement's walkers keep.
  const ring = (v, b) => Math.abs(Math.abs(v - L.blockCentre(b)) - L.WALK);
  assert.ok(clearOf(...sp.devil) && !L.onRoad(...sp.devil) && sp.devil[1] < sp.mill.z - sp.mill.d / 2);
  assert.ok(ring(sp.devil[1], L.MILL[1]) > 1.2);
  assert.ok(clearOf(...sp.urze) && !L.onRoad(...sp.urze) && sp.urze[1] > sp.bobbin.z + sp.bobbin.d / 2);
  assert.ok(ring(sp.urze[1], L.BOBBIN[1]) > 1.2);
  assert.ok(clearOf(...sp.chimney, 1.75), "the chimney stands in the yard behind the mill");
  // Each giver waits within a few steps of the job's marker.
  for (const m of L.markers) {
    const at = L.stands[m.event];
    assert.ok(at, m.event);
    assert.ok(clearOf(...at, 0.7) && !L.onRoad(...at), m.event + " giver on the pavement or the grass");
    const d = Math.hypot(at[0] - m.at[0], at[1] - m.at[1]);
    assert.ok(d > 2 && d < 7, m.event + " giver " + d.toFixed(1) + " m from the marker");
    for (const r of L.ramps) assert.ok(Math.hypot(at[0] - r[0], at[1] - r[1]) > 5, m.event + " giver off the ramps");
  }
  // The red vans are cars of the ordinary traffic, also on a phone's shorter list.
  assert.ok(L.redVans.length === 2 && L.redVans.every((i) => i < L.trafficStart(18).length));
  assert.ok(L.redVans.some((i) => i < 10));
});
