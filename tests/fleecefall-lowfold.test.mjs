// Lowfold, the city at ground level (docs/fleecefall/lowfold.md): layout,
// traffic, pedestrians, events, medals, the way results pay Wool, each
// universe's kit, the player's own things (garage build, gear) at work, and
// the city's story, The Wool Run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as L from "../fleecefall/src/lowfold-data.js";
import * as W from "../fleecefall/src/lowfold-story.js";
import { bellStamps, bellsFound, bellRinger } from "../fleecefall/src/lowfold-bells.js";
import { catalogue, eventOf, locked } from "../fleecefall/src/play-events.js";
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
  // The later jobs: everything delivered (or every page) is bronze, then the clock decides.
  assert.deepEqual([[5, 10], [6, 169], [6, 115], [6, 85], [6, 86]].map(([n, t]) => L.dropTier(n, t)), [0, 1, 2, 3, 2]);
  assert.deepEqual([[5, 10], [6, 129], [6, 85], [6, 60], [6, 61]].map(([n, t]) => L.loftTier(n, t)), [0, 1, 2, 3, 2]);
  assert.deepEqual([[3, 10], [4, 90], [4, 60], [4, 42], [4, 43]].map(([n, t]) => L.dueTier(n, t)), [0, 1, 2, 3, 2]);
  assert.deepEqual([[5, 10], [6, 239], [6, 160], [6, 120], [6, 121]].map(([n, t]) => L.taxiTier(n, t)), [0, 1, 2, 3, 2]);
  // The Runaround is points: a thousand, less a hundred a herd, for a drill seen through to its end.
  assert.deepEqual([0, 1, 3, 4, 6, 7, 10, 12].map(L.drillPoints), [1000, 900, 700, 600, 400, 300, 0, 0]);
  assert.deepEqual([[0, 80], [1, 80], [3, 80], [4, 80], [6, 80], [7, 80], [0, 79.9]].map(([n, t]) => L.drillTier(n, t)), [3, 2, 2, 1, 1, 0, 0]);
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

// Hand of YHWH is drawn in two flat tones, and its look makes the second by
// multiplying a colour by a cool blue (SHADE, in linear light). A cream or a
// sand wall loses its yellow to that and comes out grey, so the city's house
// and roof colours there are ones that keep a hue in the shade.
test("Hand of YHWH's houses and roofs keep a colour in the look's shade: none falls to grey", () => {
  const look = readFileSync(new URL("../fleecefall/universes/hand-of-yhwh/look.js", import.meta.url), "utf8");
  const found = look.match(/const SHADE = \[([\d.,\s]+)\]/);
  assert.ok(found, "the look names its shade tone as SHADE = [r, g, b]");
  const shade = found[1].split(",").map(Number);
  assert.equal(shade.length, 3);
  const lin = (c) => (c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92);
  const enc = (c) => (c > 0.0031308 ? 1.055 * c ** (1 / 2.4) - 0.055 : 12.92 * c);
  // How far the shaded colour is from grey, as it is shown: 0 is a grey, 1 a pure hue.
  const hue = (hex) => {
    const rgb = [1, 3, 5].map((k, i) => enc(lin(parseInt(hex.slice(k, k + 2), 16) / 255) * shade[i]));
    return (Math.max(...rgb) - Math.min(...rgb)) / Math.max(...rgb);
  };
  const F = L.flavours["hand-of-yhwh"];
  for (const hex of [...F.roofs, ...Object.values(F.quarters).flat()]) assert.ok(hue(hex) > 0.2, `${hex} in shade keeps a colour (${hue(hex).toFixed(2)})`);
  // The measure tells them apart: sand and cream walls fall to grey.
  for (const hex of ["#c9b08a", "#e0d8c8", "#f3e0b0"]) assert.ok(hue(hex) < 0.2, `${hex} is a grey in shade`);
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

// ---- The Golden Bells' passport stamps (lowfold-bells.js) ------------------------
test("every Golden Bell has a passport stamp, and each stamp's hint is true of where its bell hangs", () => {
  const spots = L.bells(lots);
  assert.equal(bellStamps.length, spots.length);
  assert.equal(new Set(bellStamps.map((b) => b.id)).size, 10, "ids are unique");
  assert.equal(new Set(bellStamps.map((b) => b.name)).size, 10, "so are names");
  const block = (v) => Math.floor((v + L.HALF) / L.CELL);
  const at = spots.map(([x, y, z]) => ({ x, y, z, bx: block(x), bz: block(z), lot: L.lotAt(lots, x, z) }));
  bellStamps.forEach((b, k) => {
    assert.match(b.id, /^[a-z-]+$/);
    assert.ok(b.name.endsWith(" Bell") && b.where.endsWith("."), b.id);
    // The quarter and "on a roof" the stamp claims are the city's own.
    assert.equal(L.quarterAt(at[k].x, at[k].z), b.quarter, b.id);
    assert.equal(!!at[k].lot && at[k].y > at[k].lot.h, b.roof, b.id);
    assert.equal(/\b(roof|tower)\b/.test(b.where), b.roof, b.id + " says so");
    // No compass in a hint: the game never shows one.
    assert.doesNotMatch(b.where, /\b(north|south|east|west)/i, b.id);
  });
  // Each stamp by its id, with the words of its hint that the facts below are about.
  const says = {
    "low-roof": /low roof where Old Fold meets Ridge Park.*left edge of the map/,
    "long-roof": /long roof in Old Fold, two blocks from the lamb pen towards the sea/,
    "top-row": /long roof beside Ridge Park.*top edge of the map/,
    crossing: /house roof across the crossing from the market square, towards the Launch Yard/,
    "corner-tower": /tower in the corner of Neon Row, between the Launch Yard and Old Fold/,
    loft: /tower behind the loft, in the middle of Neon Row/,
    "far-corner": /road turns round Ridge Park.*top left corner of the map/,
    ramp: /In the air over the ramp beside the lamb pen/,
    quay: /end of the quay behind Brimstone Mill.*bottom right corner of the map/,
    market: /In the market square, a few steps from the middle, towards the sea/,
  };
  assert.deepEqual(bellStamps.map((b) => b.id), Object.keys(says));
  for (const b of bellStamps) assert.match(b.where, says[b.id], b.id);
  const by = Object.fromEntries(bellStamps.map((b, k) => [b.id, at[k]]));
  const { "low-roof": low, "long-roof": long, "top-row": top, crossing, "corner-tower": corner, loft, "far-corner": far, ramp, quay, market } = by;
  const park = (bx, bz) => L.quarterOf(bx, bz) === "park";
  // "Where Old Fold meets Ridge Park, at the left edge of the map", on a low roof.
  assert.ok(low.bx === 0 && park(0, low.bz - 1) && low.lot.h <= 8, "low roof");
  // "Two blocks from the lamb pen towards the sea", on a long roof.
  assert.ok(long.bx === block(L.places.park[0]) && long.bz === block(L.places.park[1]) + 2 && long.lot.w > 2 * long.lot.d, "long roof");
  // "Beside Ridge Park, at the top edge of the map", on a long roof.
  assert.ok(top.bz === 0 && park(top.bx - 1, 0) && top.lot.w > 2 * top.lot.d, "top row");
  // "Across the crossing from the market square, towards the Launch Yard": the
  // block that touches the square's corner, and the house at that corner.
  assert.ok(crossing.bx === L.PLAZA[0] + 1 && crossing.bz === L.PLAZA[1] - 1, "crossing");
  assert.ok(crossing.x < L.blockCentre(crossing.bx) && crossing.z > L.blockCentre(crossing.bz), "the corner house");
  assert.equal(L.quarterOf(crossing.bx + 1, crossing.bz), "launch", "the Launch Yard is next door");
  // "In the corner of Neon Row, between the Launch Yard and Old Fold".
  assert.ok(L.quarterOf(corner.bx, corner.bz - 1) === "launch" && L.quarterOf(corner.bx - 1, corner.bz) === "old", "corner tower");
  // "On the tower behind the loft": the loft's block, the next tower along from its street door.
  const places = L.storyPlaces(lots);
  assert.ok(loft.bx === L.LOFT[0] && loft.bz === L.LOFT[1] && loft.lot !== places.loft, "loft");
  assert.ok(loft.lot.z === places.loft.z && loft.lot.x > places.loft.x, "behind it, seen from its door");
  assert.equal(L.quarterOf(loft.bx, loft.bz - 1), "neon", "the middle of Neon Row");
  assert.equal(L.quarterOf(loft.bx, loft.bz + 1), "neon");
  // "Where the road turns round Ridge Park, in the top left corner of the map".
  assert.ok(L.onRoad(far.x, far.z) && Math.hypot(far.x - L.line(0), far.z - L.line(0)) < 4, "far corner");
  // "In the air over the ramp beside the lamb pen": out of reach from the
  // grass, within reach of a jump from the ramp and of a car that drives up it.
  const on = L.rampAt(ramp.x, ramp.z);
  assert.ok(on && Math.hypot(ramp.x - L.places.park[0], ramp.z - L.places.park[1]) < 15, "ramp");
  const jump = L.foot.jump ** 2 / (2 * L.GRAVITY);
  assert.deepEqual(L.bellsNear(spots, ramp.x, jump, ramp.z), [], "a jump from the grass falls short");
  assert.deepEqual(L.bellsNear(spots, ramp.x, on.y, ramp.z), [], "and so does a sheep that only stands on the ramp");
  const rampBell = bellStamps.findIndex((b) => b.id === "ramp");
  assert.deepEqual(L.bellsNear(spots, ramp.x, on.y + jump, ramp.z), [rampBell], "a jump from the ramp takes it");
  assert.deepEqual(L.bellsNear(spots, ramp.x, on.y, ramp.z, L.bellReach.car), [rampBell], "and so does a car that drives up the ramp");
  // "At the end of the quay behind Brimstone Mill, in the bottom right corner of the map".
  assert.ok(quay.z > L.HALF + L.ROAD / 2 && quay.z < L.SHORE && quay.bx === L.MILL[0] && quay.x > L.blockCentre(L.MILL[0]), "quay");
  // "In the market square, a few steps from the middle, towards the sea".
  assert.ok(market.bx === L.PLAZA[0] && market.bz === L.PLAZA[1] && market.x === L.blockCentre(L.PLAZA[0]), "market");
  assert.equal(market.z - L.blockCentre(L.PLAZA[1]), L.PLAZA_BELL);
});

test("the market square's bell hangs clear of every universe's landmark, on open ground", () => {
  const [x, y, z] = L.bells(lots)[9];
  // The widest landmark, The RocketSheep's fountain, reaches 5.5 m from the
  // square's middle: the bell hangs out of it, further than a sheep's reach.
  assert.ok(L.PLAZA_BELL >= 5.5 + L.bellReach.foot, "outside the fountain");
  assert.ok(L.PLAZA_BELL < L.BLOCK / 2 - 4, "inside the square");
  assert.equal(y, 1);
  assert.ok(clearOf(x, z, 2), "between the shops, with room to walk round it");
  for (const id of universes) assert.deepEqual(L.bells(lots, L.flavours[id].kit.roof)[9], [x, y, z], id);
});

test("a bell is taken by touching it: a sheep that stands under it, or a car that drives up to it", () => {
  for (const id of universes) {
    const kind = L.flavours[id].kit.roof;
    const spots = L.bells(lots, kind);
    spots.forEach(([x, y, z], k) => {
      if (bellStamps[k].id === "ramp") return; // that one takes a jump (the test above)
      // Where a sheep stands under the bell: its roof in this universe, or the ground.
      const floor = L.floorAt(lots, x, z, y, kind);
      assert.deepEqual(L.bellsNear(spots, x, floor, z), [k], `${id} bell ${k}`);
      assert.deepEqual(L.bellsNear(spots, x + 2.2, floor, z), [], "but not from two steps away");
      // A car comes by on the ground: it takes a bell that hangs there, and none from a roof.
      assert.deepEqual(L.bellsNear(spots, x + 2.2, 0, z, L.bellReach.car), bellStamps[k].roof ? [] : [k], `${id} bell ${k} by car`);
    });
  }
  assert.ok(L.bellReach.car > L.bellReach.foot);
});

test("the bells found are read from the save defensively, and all ten make a bell-ringer", () => {
  assert.deepEqual(bellsFound(null), []);
  assert.deepEqual(bellsFound({}), []);
  assert.deepEqual(bellsFound({ progress: { lowfold: { bells: "all" } } }), []);
  assert.deepEqual(bellsFound({ progress: { lowfold: { bells: [3, 1, 1, 12, -1, "x", 9, 2.5] } } }), [1, 3, 9]);
  const save = freshSave({ now: 1765843200000, random: () => 0.5 });
  assert.deepEqual(bellsFound(save), []);
  assert.equal(bellRinger(save), false);
  save.progress.lowfold = { bells: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
  assert.equal(bellRinger(save), false, "nine is not ten");
  save.progress.lowfold.bells.push(9);
  // Through the save's own normalisation, as it comes back from a backup.
  const back = normalise(JSON.parse(JSON.stringify(save)));
  assert.deepEqual(bellsFound(back), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(bellRinger(back), true);
  // Finding bells pays nothing and writes nothing but their numbers.
  assert.equal(woolBalance(back), woolBalance(freshSave({ now: 1765843200000, random: () => 0.5 })));
  assert.deepEqual(Object.keys(back.progress.lowfold), ["bells"]);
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
  assert.deepEqual(start.open, [true, false, false, false, false, false, false, false], "the premise is told from the start");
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
  assert.deepEqual(two.open, [true, true, false, false, true, false, false, false]);
  assert.deepEqual(W.fresh(one, two).map((c) => c.id), ["show"]);
  assert.equal(two.next.id, "park", "the next chapter is the first still closed");
  finishRun(save, "lowfold", "lamb-roundup", { tier: 1, score: 4 }, { now, run: "d" });
  finishRun(save, "lowfold", "harbour-sprint", { tier: 2, score: 3 }, { now, run: "e" });
  const five = W.state(save);
  assert.equal(five.count, 5);
  assert.equal(five.next.id, "fog", "the first five told, the later jobs are next");
  assert.ok(!five.done);
  finishRun(save, "lowfold", "harbour-drop", { tier: 1, score: 6, time: 150000 }, { now, run: "f" });
  finishRun(save, "lowfold", "loft-run", { tier: 2, score: 6, time: 80000 }, { now, run: "g" });
  assert.deepEqual(W.fresh(five, W.state(save)).map((c) => c.id), ["fog", "roofs"]);
  assert.equal(W.state(save).next.id, "due");
  finishRun(save, "lowfold", "devils-due", { tier: 3, score: 4, time: 40000 }, { now, run: "h" });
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
  // One chapter a job of the story; a job beside it (`aside`) has none.
  const beside = Object.keys(W.jobs).filter((id) => W.jobs[id].aside);
  assert.deepEqual(beside, ["flock-taxi", "runaround"]);
  assert.deepEqual([...told].sort(), Object.keys(W.jobs).filter((id) => !W.jobs[id].aside).sort(), "one chapter a job");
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
  // The crew and the villain are pilots of the character list; the inspector is the city's own.
  for (const [id, p] of Object.entries(W.cast)) {
    assert.ok(p.name && p.role, id);
    if (p.look) assert.equal(sheepLooks[p.look]?.name, p.name, id + " is the pilot of that name");
  }
  assert.equal(W.cast.devil.name, "Sheep Devil");
  assert.equal(W.cast.devil.look, "devil", "Sheep Devil is pilot 101");
  assert.equal(W.cast.collie.look, undefined);
  assert.equal(W.cast.sheltie.look, undefined, "nor is the sergeant who trains the rookies");
  assert.ok(W.taunts.length >= 3 && W.hello && W.grumble && W.twin && W.end);
});

test("the story is a parody: wool is the only contraband, and nobody is hurt", () => {
  const lines = [
    W.title, W.end, W.hello, W.grumble, W.twin, ...W.taunts,
    ...W.chapters.flatMap((c) => [c.title, c.text, c.goal]),
    ...Object.values(W.jobs).flatMap((j) => [j.brief, j.mid[1], j.win, j.lose]),
    ...Object.values(W.cast).map((p) => p.role),
    ...Object.values(L.eventText),
    ...Object.values(W.fares), ...W.stitches,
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

// ---- The Wool Run's later jobs: Harbour Drop, Loft Run, Devil's Due ------------------
const withMedals = (...ids) => ({ medals: Object.fromEntries(ids.map((id) => ["lowfold/" + id, { tier: 1 }])) });
const why = (id, save) => locked("lowfold", eventOf("lowfold", id), save);

test("a later job opens with medals in the jobs its story names, on the card and in the streets", () => {
  const first = ["wool-express", "lamb-roundup", "harbour-sprint", "ridge-stunts"];
  const none = withMedals();
  for (const id of ["roam", ...first]) assert.equal(why(id, none), "", id + " is open from the start");
  assert.equal(why("harbour-drop", none), W.jobs["harbour-drop"].why);
  assert.equal(why("harbour-drop", withMedals("harbour-sprint")), "");
  assert.equal(why("harbour-drop", withMedals("ridge-stunts", "wool-express")), W.jobs["harbour-drop"].why);
  assert.equal(why("loft-run", withMedals("harbour-sprint")), W.jobs["loft-run"].why);
  assert.equal(why("loft-run", withMedals("ridge-stunts")), "");
  assert.equal(why("devils-due", withMedals(...first)), W.jobs["devils-due"].why);
  assert.equal(why("devils-due", withMedals("harbour-drop")), W.jobs["devils-due"].why);
  assert.equal(why("devils-due", withMedals("harbour-drop", "loft-run")), "");
  // A finish without a medal opens nothing.
  assert.ok(why("harbour-drop", { medals: { "lowfold/harbour-sprint": { tier: 0 } } }));
  // Every job named in an `after` is a job of the story, told in an earlier chapter, and its reason names it.
  const order = W.chapters.map((c) => c.job);
  for (const [id, j] of Object.entries(W.jobs)) {
    assert.equal(W.jobOpen(none, id), !j.after, id);
    assert.equal(W.jobWhy(none, id), j.after ? j.why : "");
    for (const need of j.after || []) {
      assert.ok(order.indexOf(need) > 0 && order.indexOf(need) < order.indexOf(id), id + " after " + need);
      assert.ok(j.why.includes(eventOf("lowfold", need).name), id + " says which medal opens it");
    }
  }
  // So whatever medals a save holds, the story's next job is one the player can start.
  const ids = Object.keys(W.jobs).filter((id) => !W.jobs[id].aside);
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    const save = withMedals(...ids.filter((_, i) => mask & (1 << i)));
    const next = W.state(save).next;
    if (next) assert.equal(why(next.job, save), "", "next job " + next.job + " with medals " + Object.keys(save.medals));
  }
  // On the card the later jobs are a group of their own, after the first four.
  const big = catalogue.lowfold.filter((e) => e.group === "big").map((e) => e.id);
  assert.deepEqual(big, ["harbour-drop", "loft-run", "devils-due"]);
  assert.deepEqual(catalogue.lowfold.slice(-3).map((e) => e.id), big);
  assert.equal(eventOf("lowfold", "harbour-drop").next, "loft-run");
  assert.equal(eventOf("lowfold", "devils-due").next, undefined);
});

test("the later jobs' places: Warehouse 7 on the quay, the loft over Neon Row, the boat at the east pier", () => {
  const sp = L.storyPlaces(lots);
  assert.equal(sp.warehouse.kind, "warehouse");
  assert.equal(sp.warehouse.quarter, "harbour");
  assert.equal(sp.loft.kind, "tower");
  assert.equal(sp.loft.quarter, "neon");
  assert.ok(sp.loft.h >= 20 && sp.loft.h <= 24, "a tower the jetpack still reaches from the street");
  // Each door is on the pavement, against its building.
  const door = (at, lot) => Math.max(Math.abs(at[0] - lot.x) - lot.w / 2, Math.abs(at[1] - lot.z) - lot.d / 2);
  assert.deepEqual(L.drop.door, L.markers.find((m) => m.event === "harbour-drop").at);
  assert.deepEqual(L.loft.door, L.markers.find((m) => m.event === "loft-run").at);
  assert.deepEqual(L.due.gate, L.markers.find((m) => m.event === "devils-due").at);
  assert.ok(door(L.drop.door, sp.warehouse) > 1 && door(L.drop.door, sp.warehouse) < 4);
  assert.ok(door(L.loft.door, sp.loft) > 1 && door(L.loft.door, sp.loft) < 4);
  assert.ok(door(L.due.gate, sp.mill) > 1 && door(L.due.gate, sp.mill) < 4);
  // A car on the quay road can unload at the warehouse door.
  assert.ok(L.onRoad(L.drop.door[0], L.line(6) - 3.5) && Math.hypot(0, L.line(6) - 3.5 - L.drop.door[1]) < L.drop.unload);
  // The boat lies in the water beside the east pier, and his run ends on the quay at that pier's head.
  assert.equal(L.piers.length, 4);
  assert.ok(sp.boat[1] > L.SHORE && Math.abs(sp.boat[0] - L.piers[3]) > 3 && Math.abs(sp.boat[0] - L.piers[3]) < 9);
  const end = L.pathAt(L.due.run, L.duePath);
  assert.ok(Math.hypot(end.x - sp.pier[0], end.z - sp.pier[1]) < 1e-6);
  assert.equal(sp.pier[0], L.piers[3]);
});

// ---- Bots: a car that follows the roads, a sheep with a jetpack ---------------------
const DT = 1 / 60;
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const roads = [0, 1, 2, 3, 4, 5, 6].map(L.line);
const road = (v) => roads.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
/** The way from a to b along the roads' centre lines: the corners to drive through, then b. */
function gridWay(a, b) {
  const onX = (p) => Math.abs(p[1] - road(p[1])) <= L.ROAD / 2 + 0.01, onZ = (p) => Math.abs(p[0] - road(p[0])) <= L.ROAD / 2 + 0.01;
  if ((onX(a) && onX(b) && road(a[1]) === road(b[1])) || (onZ(a) && onZ(b) && road(a[0]) === road(b[0]))) return [b];
  if (onX(a) && onZ(b)) return [[road(b[0]), road(a[1])], b];
  if (onZ(a) && onX(b)) return [[road(a[0]), road(b[1])], b];
  const pick = (u, v) => roads.reduce((m, l) => (Math.abs(u - l) + Math.abs(v - l) < Math.abs(u - m) + Math.abs(v - m) ? l : m));
  if (onX(a)) {
    const x = pick(a[0], b[0]);
    return [[x, road(a[1])], [x, road(b[1])], b];
  }
  const z = pick(a[1], b[1]);
  return [[road(a[0]), z], [road(b[0]), z], b];
}
const car = (x, z, yaw) => ({ x, z, y: 0, yaw, speed: 0, slip: 0, meter: 1, air: false, vy: 0, spin: 0 });
/**
 * One step toward (tx, tz): slow for a sharp turn, and down to `turnIn` by the
 * time the car is there. A `cab` that has to turn round does it across the
 * road, toward the road's middle, not over the pavement. Returns true when the
 * car touched a building.
 */
function botDrive(c, spec, tx, tz, turnIn, cab = false) {
  const err = turn(Math.atan2(tx - c.x, tz - c.z) - c.yaw);
  let limit = Math.abs(err) > 0.5 ? 9 : Math.abs(err) > 0.2 ? 16 : spec.top * 2;
  const brake = Math.max(0, (c.speed * c.speed - turnIn * turnIn) / (2 * spec.accel * 2.4));
  if (Math.hypot(tx - c.x, tz - c.z) < brake + 6) limit = Math.min(limit, turnIn);
  let steer = Math.max(-1, Math.min(1, -err * 2.5));
  if (cab && Math.abs(err) > 1.6) {
    const alongZ = Math.abs(c.x - road(c.x)) <= L.ROAD / 2;
    const mx = alongZ ? road(c.x) - c.x : 0, mz = alongZ ? 0 : road(c.z) - c.z;
    // How far the road's middle lies to the car's left.
    const left = mx * Math.cos(c.yaw) - mz * Math.sin(c.yaw);
    if (Math.abs(left) > 0.5) steer = left > 0 ? -1 : 1;
    limit = Math.min(limit, 7);
  }
  L.driveStep(c, DT, { gas: c.speed > limit + 1 ? -1 : c.speed > limit ? 0 : 1, steer }, spec);
  const hit = !!L.pushOut(lots, c, 1.4, 0);
  L.clampCity(c, 1);
  return hit;
}

test("Harbour Drop: bales by the road, three to a car, a van shakes one loose, a slow car unloads at the door", () => {
  const D = L.drop;
  assert.equal(D.bales.length, 6);
  assert.equal(D.bales.length % D.carry, 0, "two full loads");
  for (const [x, z] of D.bales) assert.ok(L.onRoad(x, z) && clearOf(x, z, 1.5), `bale at ${x},${z} lies on a road`);
  // Four lie at the heads of the piers, on the quay road.
  for (const x of L.piers) assert.ok(D.bales.some((b) => b[0] === x && Math.abs(b[1] - L.line(6)) < L.ROAD / 2));
  // The vans keep to the harbour's roads, and none starts on top of the runner.
  const fresh = L.dropStart();
  assert.deepEqual(fresh.bales, Array(6).fill("out"));
  for (const [k, van] of D.vans.entries()) {
    assert.ok(Math.hypot(fresh.vans[k].x - D.door[0], fresh.vans[k].z - (L.line(6) - 3.5)) > 30, "van " + k + " starts away from the door");
    for (let s = 0; s < L.pathLength(van.path); s += 4) {
      const at = L.vanAt(van, s);
      assert.ok(L.onRoad(at.x, at.z) && clearOf(at.x, at.z, 1), `van ${k} on the road at ${s}`);
      assert.ok(at.z >= L.line(5) - L.ROAD / 2, "van " + k + " keeps to the harbour's roads");
    }
  }
  // The rules, with the vans far away: a car within reach picks up, three at most.
  const far = () => {
    const d = L.dropStart();
    d.step = (carAt) => {
      // Hold the vans still, far from everything, so only the car matters.
      const out = L.dropStep(d, 0, carAt);
      return out;
    };
    return d;
  };
  const d = far();
  const at = (i, speed = 20) => ({ x: D.bales[i][0], z: D.bales[i][1], speed });
  assert.deepEqual(d.step(null), [], "on foot nothing comes aboard");
  assert.deepEqual(d.step({ x: D.bales[0][0] + D.reach + 0.5, z: D.bales[0][1], speed: 20 }), [], "out of reach");
  assert.deepEqual(d.step(at(0)), [{ got: 0 }], "at any speed");
  assert.deepEqual(d.step(at(0)), [], "once");
  assert.deepEqual(d.step(at(1)), [{ got: 1 }]);
  assert.deepEqual(d.step(at(2)), [{ got: 2 }]);
  assert.deepEqual(d.step(at(3)), [], "a car carries three");
  assert.deepEqual(d.load, [0, 1, 2]);
  // At the door: too fast unloads nothing, slow unloads the lot.
  const door = (speed) => ({ x: D.door[0], z: L.line(6) - 3.5, speed });
  assert.deepEqual(d.step(door(D.unloadSpeed + 1)), []);
  assert.deepEqual(d.step({ x: D.door[0] + D.unload + 2, z: L.line(6) - 3.5, speed: 0 }), [], "not from down the road");
  assert.deepEqual(d.step(door(D.unloadSpeed - 1)), [{ unloaded: 3 }]);
  assert.deepEqual([d.done, d.load.length, d.bales.filter((b) => b === "in").length], [3, 0, 3]);
  assert.deepEqual(d.step(door(0)), [], "an empty car unloads nothing");
  // A van against a loaded car shakes the last bale back to where it lay; then it is calm for a while.
  assert.deepEqual(d.step(at(3)), [{ got: 3 }]);
  assert.deepEqual(d.step(at(4)), [{ got: 4 }]);
  const van = d.vans[0];
  const beside = { x: van.x + D.shake - 0.5, z: van.z, speed: 10 };
  assert.deepEqual(d.step(beside), [{ lost: 4, van: 0 }]);
  assert.equal(d.bales[4], "out");
  assert.deepEqual(d.load, [3]);
  assert.deepEqual(d.step(beside), [], "calm: the next bale is safe for now");
  assert.ok(d.calm === D.calm);
  L.dropStep(d, D.calm + 0.1, null);
  assert.equal(d.calm, 0);
  // An empty car has nothing to lose.
  const e = far();
  assert.deepEqual(e.step({ x: e.vans[1].x, z: e.vans[1].z, speed: 5 }), []);
});

test("Harbour Drop: a car that follows the guide through the vans' rounds brings in all six for silver", () => {
  const D = L.drop, spec = L.carSpec("merino");
  const d = L.dropStart();
  const stop = [D.door[0], L.line(6) - 3.5];
  const c = car(stop[0], stop[1], -Math.PI / 2);
  let t = 0, goal = null, way = [], lost = 0;
  while (d.done < D.bales.length && t < D.limit) {
    // The game's guide: the nearest bale still out, or the door with a full load or none left.
    let near = -1, nd = Infinity;
    D.bales.forEach((b, i) => {
      const far = Math.hypot(b[0] - c.x, b[1] - c.z);
      if (d.bales[i] === "out" && far < nd) (nd = far), (near = i);
    });
    const want = d.load.length >= D.carry || near < 0 ? "door" : near;
    if (want !== goal) (goal = want), (way = gridWay([c.x, c.z], want === "door" ? stop : D.bales[want]));
    if (way.length > 1 && Math.hypot(way[0][0] - c.x, way[0][1] - c.z) < 6) way.shift();
    botDrive(c, spec, way[0][0], way[0][1], way.length > 1 ? 11 : goal === "door" ? D.unloadSpeed - 2 : spec.top);
    t += DT;
    for (const e of L.dropStep(d, DT, c)) if (e.lost !== undefined) lost++;
    assert.ok(d.load.length <= D.carry);
  }
  assert.equal(d.done, 6, "all six in Warehouse 7");
  assert.ok(d.bales.every((b) => b === "in"));
  assert.ok(L.dropTier(d.done, t) >= 2, `silver or better: ${t.toFixed(1)} s with ${lost} bale(s) shaken loose`);
  assert.ok(t > 40, "and it is a drive, not a hop: " + t.toFixed(1));
});

test("on foot: walking, running, the jump and the jetpack are the numbers the city has always had", () => {
  const m = { walk: L.foot.walk, run: L.foot.run, jump: L.foot.jump, fuel: L.foot.fuel, charge: 1, lots, roof: "flat" };
  const sheep = (x = L.places.pad[0], z = L.places.pad[1] + 6) => ({ x, y: 0, z, vy: 0, yaw: 0, fuel: m.fuel, grounded: true });
  // A second of walking and of running, due south.
  const a = sheep(), b = sheep();
  for (let i = 0; i < 60; i++) L.footStep(a, DT, { want: 0, mag: 1 }, m), L.footStep(b, DT, { want: 0, mag: 1, run: true }, m);
  assert.ok(near(a.z - sheep().z, L.foot.walk, 1e-6) && near(b.z - sheep().z, L.foot.run, 1e-6));
  assert.ok(a.grounded && a.y === 0 && a.moving === L.foot.walk);
  // A jump rises v²/2g and comes down; the sounds say so.
  const j = sheep();
  let top = 0;
  const heard = [];
  for (let i = 0; i < 90; i++) {
    const sound = L.footStep(j, DT, { want: 0, mag: 0, jumpOnce: i === 0 }, m);
    if (sound) heard.push(sound);
    top = Math.max(top, j.y);
  }
  assert.ok(Math.abs(top - L.foot.jump ** 2 / (2 * L.GRAVITY)) < 0.15, "jump height " + top);
  assert.deepEqual(heard, ["jump", "land"]);
  assert.ok(j.grounded && j.y === 0);
  // Held in the air, the jetpack climbs while the tank lasts: some 26 m, enough for the loft's roof.
  const f = sheep();
  let peak = 0;
  for (let i = 0; i < 600; i++) {
    L.footStep(f, DT, { want: 0, mag: 0, jumpOnce: i === 0, jump: i > 0 }, m);
    peak = Math.max(peak, f.y);
    if (i === 30) assert.ok(!f.grounded && f.fuel < m.fuel, "in the air, the tank draining");
  }
  assert.ok(peak > 24.5 && peak < 30, "a tank climbs " + peak.toFixed(1) + " m");
  assert.ok(peak > L.storyPlaces(lots).loft.h, "over the loft's roof");
  // Back on the ground the tank refills, to its own size and no further.
  assert.ok(f.grounded && f.fuel === m.fuel);
  // A larger tank (worn gear) climbs higher.
  const big = { ...m, fuel: 1.3 }, g = { ...sheep(), fuel: 1.3 };
  let higher = 0;
  for (let i = 0; i < 700; i++) (L.footStep(g, DT, { want: 0, mag: 0, jumpOnce: i === 0, jump: i > 0 }, big), (higher = Math.max(higher, g.y)));
  assert.ok(higher > peak + 5, "a 30% larger tank climbs " + higher.toFixed(1) + " m");
  assert.equal(g.fuel, 1.3);
  // A wall stops a walker; from above, the roof is a floor.
  const lot = L.storyPlaces(lots).bobbin;
  const w = sheep(lot.x, lot.z + lot.d / 2 + 3);
  for (let i = 0; i < 120; i++) L.footStep(w, DT, { want: Math.PI, mag: 1 }, m);
  assert.ok(w.z >= lot.z + lot.d / 2 + 0.44, "kept out by the wall");
  const r = { ...sheep(lot.x, lot.z), y: lot.h + 3, grounded: false };
  for (let i = 0; i < 120; i++) L.footStep(r, DT, { want: 0, mag: 0 }, m);
  assert.ok(r.grounded && r.y === lot.h, "stands on the roof");
});

/** A sheep that runs the Loft Run: run at the skylight, jump at edges and walls, hold the jetpack up to what is ahead. */
function loftBot(roof) {
  const route = L.loftRoute(lots, roof);
  const m = { walk: L.foot.walk, run: L.foot.run, jump: L.foot.jump, fuel: L.foot.fuel, charge: 1, lots, roof };
  const p = { x: route.start[0], y: route.start[1], z: route.start[2], vy: 0, yaw: 0, fuel: m.fuel, grounded: true };
  const top = (x, z) => L.floorAt(lots, x, z, 999, roof);
  let k = 0, t = 0, low = 0;
  while (k < route.stops.length && t < L.loft.limit * 2) {
    const [tx, ty, tz] = route.stops[k];
    const far = Math.hypot(tx - p.x, tz - p.z), want = Math.atan2(tx - p.x, tz - p.z);
    const ax = p.x + Math.sin(want) * 1.4, az = p.z + Math.cos(want) * 1.4;
    const edge = L.floorAt(lots, ax, az, p.y, roof) < p.y - 1 || top(ax, az) > p.y + 0.5;
    const need = Math.max(ty, top(ax, az), far > 4 ? top(p.x + Math.sin(want) * 4, p.z + Math.cos(want) * 4) : 0) + 1.6;
    // On a roof's edge with a low tank, wait for it to fill before the next hop.
    const wait = p.grounded && edge && far > 6 && p.fuel < 0.9 * m.fuel;
    L.footStep(p, DT, { want, mag: wait ? 0 : 1, run: true, jumpOnce: p.grounded && edge && !wait && far > L.loft.reach * 0.6, jump: !p.grounded && p.y < need && far > 1.2 }, m);
    L.clampCity(p);
    t += DT;
    if (p.grounded && p.y === 0) low += DT;
    if (L.loftAt(route.stops[k], p)) k++;
  }
  return { done: k, time: t, low };
}

test("Loft Run: the same six roofs in every universe, a skylight on each universe's own roof", () => {
  assert.equal(L.loft.stops.length, 6);
  const loftLot = L.storyPlaces(lots).loft;
  for (const roof of L.roofKinds) {
    const route = L.loftRoute(lots, roof);
    assert.deepEqual(route.start, [loftLot.x, loftLot.h, loftLot.z], "off the loft's flat roof in " + roof);
    assert.deepEqual(route.stops.map(([x, , z]) => [x, z]), L.loft.stops.map((p) => [...p]), "the same roofs in " + roof);
    for (const [x, y, z] of route.stops) {
      const lot = L.lotAt(lots, x, z);
      assert.ok(lot && lot.quarter === "old", "a roof of Old Fold");
      assert.equal(y, lot.h + L.roofAt(lot, x, z, roof));
      assert.equal(y, lot.h + L.roofRise(lot, roof), "on the highest line of the roof in " + roof);
      assert.ok(y < loftLot.h, "below the loft");
      // Standing there counts; in the street below, or on the next roof, does not.
      assert.ok(L.loftAt([x, y, z], { x, y, z }));
      assert.ok(!L.loftAt([x, y, z], { x, y: 0, z }) && !L.loftAt([x, y, z], { x: x + L.loft.reach + 0.5, y, z }));
    }
  }
  // The last skylight is the Bobbin's own.
  const last = L.loft.stops.at(-1), bobbin = L.storyPlaces(lots).bobbin;
  assert.deepEqual(last, [bobbin.x, bobbin.z]);
  // Each hop crosses a street or two.
  let from = [loftLot.x, loftLot.z];
  for (const stop of L.loft.stops) {
    const hop = Math.hypot(stop[0] - from[0], stop[1] - from[1]);
    assert.ok(hop > 25 && hop < 60, "a hop of " + hop.toFixed(0) + " m");
    from = stop;
  }
});

test("Loft Run: a sheep with a jetpack delivers all six skeins for silver on every kind of roof", () => {
  for (const roof of L.roofKinds) {
    const run = loftBot(roof);
    assert.equal(run.done, 6, roof + ": all six skylights");
    assert.ok(L.loftTier(run.done, run.time) >= 2, `${roof}: silver or better, ${run.time.toFixed(1)} s`);
    assert.ok(run.time > 25, roof + ": no faster than a sheep can run the distance");
    assert.ok(run.low < run.time * 0.3, roof + ": mostly over the roofs, " + run.low.toFixed(1) + " s in the street");
  }
});

test("Devil's Due: his run keeps to the roads and ends at his boat; left alone, he sails", () => {
  const U = L.due;
  const lap = L.pathLength(L.duePath);
  assert.ok(U.run > lap && U.run < 2 * lap, "once round and most of a second lap");
  for (const [x, z] of L.duePath) assert.ok(L.onRoad(x, z) && clearOf(x, z, 1.5));
  for (let s = 0; s <= U.run; s += 4) {
    const at = L.pathAt(s, L.duePath);
    assert.ok(L.onRoad(at.x, at.z) && clearOf(at.x, at.z, 1.2), "on the road at " + s);
  }
  // He leaves from the road by the mill's gate.
  const out = L.pathAt(0, L.duePath);
  assert.ok(Math.hypot(out.x - U.gate[0], out.z - U.gate[1]) < 20);
  // The vans that come the other way keep to their own side of his road.
  for (const van of U.vans) {
    assert.ok(van.v < 0);
    for (let s = 0; s < lap; s += 6) {
      const at = L.vanAt(van, s), mid = L.pathAt(s, L.duePath);
      assert.ok(L.onRoad(at.x, at.z) && Math.abs(Math.hypot(at.x - mid.x, at.z - mid.z) - L.LANE) < 1e-6);
      assert.ok(Math.abs(turn(at.yaw - mid.yaw)) > 3.1, "facing him");
    }
  }
  // Untagged he drives the whole way: more than the gold and silver times, well inside two minutes.
  const d = { s: U.lead, pages: 0, surge: 0, calm: 0 };
  let t = 0;
  while (d.s < U.run && t < 300) (L.dueStep(d, DT), (t += DT));
  assert.ok(t > U.silver + 20 && t < 120, "he reaches the boat in " + t.toFixed(1) + " s");
  assert.equal(d.s, U.run, "and stops there");
  assert.equal(L.dueTier(d.pages, t), 0);
  // He eases off in corners, like any rival.
  const straight = { s: 60, pages: 0, surge: 0, calm: 0 }, corner = { s: 216 - 5, pages: 0, surge: 0, calm: 0 };
  L.dueStep(straight, DT);
  L.dueStep(corner, DT);
  assert.equal(straight.v, U.speeds[0]);
  assert.ok(near(corner.v, U.speeds[0] * U.corner));
});

test("Devil's Due: a car on his bumper shakes a page loose, he surges, and four pages stop the van", () => {
  const U = L.due;
  const d = { s: 100, pages: 0, surge: 0, calm: 0 };
  assert.equal(L.dueTag(d), true);
  assert.deepEqual([d.pages, d.calm, d.surge], [1, U.calm, U.surgeFor]);
  assert.equal(L.dueTag(d), false, "still shaken from the last: no second page yet");
  L.dueStep(d, DT);
  assert.ok(near(d.v, U.speeds[1] * U.surge), "a page lighter, he finds more speed and surges");
  for (let i = 0; i < (U.calm + 0.1) / DT; i++) L.dueStep(d, DT);
  assert.equal(d.calm, 0);
  assert.equal(d.surge, 0);
  assert.equal(d.v, U.speeds[1]);
  assert.ok(U.speeds.every((v, i) => i === 0 || v > U.speeds[i - 1]), "faster with every page");
  assert.ok(U.speeds.at(-1) * U.surge > L.carSpec("merino").top && U.speeds.at(-1) < L.carSpec("merino").top, "the stock car catches him, but not in his surge");
  // His van is solid: a car that runs into it is pushed back and held under his speed.
  const q = L.pathAt(d.s, L.duePath);
  const c = { x: q.x + 1, z: q.z, speed: 30 };
  assert.equal(L.dueBump(d, q, c), true);
  assert.ok(near(Math.hypot(c.x - q.x, c.z - q.z), U.solid) && c.speed < d.v);
  assert.equal(L.dueBump(d, q, { x: q.x + U.solid + 0.1, z: q.z, speed: 30 }), false);
  // The fourth page: no surge, the van rolls to a stop, and no page after it.
  d.pages = 3;
  assert.equal(L.dueTag(d), true);
  assert.deepEqual([d.pages, d.surge], [4, 0]);
  const s0 = d.s;
  for (let i = 0; i < 3 / DT; i++) L.dueStep(d, DT);
  assert.equal(d.v, 0);
  assert.ok(d.s - s0 > 5 && d.s - s0 < 30, "it rolls " + (d.s - s0).toFixed(1) + " m");
  assert.equal(L.dueTag(d), false);
});

test("Devil's Due: the stock car, driven along his road, takes all four pages before the boat for silver", () => {
  const U = L.due, spec = L.carSpec("merino");
  const start = L.pathAt(0, L.duePath);
  const c = car(start.x + 8, start.z + 2, start.yaw);
  const d = { s: U.lead, pages: 0, surge: 0, calm: 0 };
  let t = 0, at = 0;
  const tags = [];
  while (d.pages < U.pages && d.s < U.run && t < 200) {
    const q = L.dueStep(d, DT);
    // Where the car is along his road, searched forward from where it was.
    let best = at, bd = Infinity;
    for (let s = at - 5; s < at + 60; s += 1) {
      const p = L.pathAt(s, L.duePath), far = Math.hypot(p.x - c.x, p.z - c.z);
      if (far < bd) (bd = far), (best = s);
    }
    at = best;
    // Aim at his van when it is close and straight ahead, else along the road toward it.
    const gap = Math.hypot(q.x - c.x, q.z - c.z);
    const ahead = L.pathAt(Math.min(d.s, at + 16), L.duePath);
    const aim = gap < 30 && Math.abs(turn(Math.atan2(q.x - c.x, q.z - c.z) - q.yaw)) < 0.5 ? q : ahead;
    const err = turn(Math.atan2(aim.x - c.x, aim.z - c.z) - c.yaw);
    // Brake for the road's corners.
    const here = L.pathAt(at, L.duePath);
    let limit = spec.top * 2;
    for (const look of [10, 20, 30, 40])
      if (Math.abs(turn(L.pathAt(at + look, L.duePath).yaw - here.yaw)) > 0.3) limit = Math.min(limit, Math.sqrt(144 + 2 * spec.accel * 2.4 * Math.max(0, look - 8)));
    if (Math.abs(err) > 0.5) limit = Math.min(limit, 10);
    L.driveStep(c, DT, { gas: c.speed > limit + 1 ? -1 : c.speed > limit ? 0 : 1, steer: Math.max(-1, Math.min(1, -err * 2.5)) }, spec);
    L.pushOut(lots, c, 1.4, 0);
    L.clampCity(c, 1);
    t += DT;
    if (Math.hypot(q.x - c.x, q.z - c.z) < U.reach && L.dueTag(d)) tags.push(t);
    L.dueBump(d, q, c);
  }
  assert.equal(d.pages, U.pages, "four pages before the boat (he was at " + d.s.toFixed(0) + " of " + U.run + " m)");
  assert.ok(L.dueTier(d.pages, t) >= 2, "silver or better: " + t.toFixed(1) + " s");
  assert.ok(tags.every((at, i) => i === 0 || at - tags[i - 1] >= U.calm), "never two pages inside his calm");
  assert.ok(tags[0] > 5, "the first page takes a chase: " + tags[0].toFixed(1) + " s");
});

// ---- Flock Taxi: a job beside the story -------------------------------------------
test("Flock Taxi is a paying job of the city beside the story: open from the first day, and no chapter", () => {
  const ev = eventOf("lowfold", "flock-taxi");
  assert.ok(ev && !ev.practice && ev.group === "city" && ev.name === "Flock Taxi");
  assert.deepEqual(catalogue.lowfold.filter((e) => e.group === "city").map((e) => e.id), ["harbour-sprint", "ridge-stunts", "flock-taxi", "runaround"]);
  assert.equal(eventOf("lowfold", "ridge-stunts").next, "flock-taxi");
  assert.equal(ev.next, "runaround");
  assert.ok(medalKey("lowfold/flock-taxi") && L.eventText["flock-taxi"]);
  const j = W.jobs["flock-taxi"];
  assert.ok(j.aside && !j.after && !j.why);
  assert.equal(why("flock-taxi", withMedals()), "");
  assert.ok(W.jobOpen({}, "flock-taxi") && W.jobOpen(null, "flock-taxi"));
  // A medal in it tells no chapter, and it pays like any short game.
  const now = 1765843200000;
  const save = freshSave({ now, random: () => 0.5 });
  const before = W.state(save);
  const r = finishRun(save, "lowfold", "flock-taxi", { tier: 2, score: 6, time: 150000 }, { now, run: "a" });
  assert.equal(r.wool, payouts.short[2]);
  assert.deepEqual(W.fresh(before, W.state(save)), []);
  assert.equal(W.state(save).count, 1);
  assert.equal(save.medals["lowfold/flock-taxi"].tier, 2);
  // It is taken at the Hop rank by the market square, where its dispatcher waits.
  const m = L.markers.find((k) => k.event === "flock-taxi");
  assert.deepEqual(m.at, L.taxi.rank);
  assert.equal(L.quarterAt(...m.at), "old");
  const hop = Math.hypot(m.at[0] - L.hopRanks[0][0], m.at[1] - L.hopRanks[0][1]);
  assert.ok(hop < 10, "by the square's Hop car");
  // E starts a job within 3 m of its marker and opens a car's door within 3.2 m:
  // no marker stands where the same key could mean either.
  for (const k of L.markers) for (const r of L.hopRanks) assert.ok(Math.hypot(k.at[0] - r[0], k.at[1] - r[1]) > 7, k.event + " marker clear of a Hop car");
  assert.equal(W.cast[j.who].name, "Halo");
});

test("Flock Taxi: six fares round all five quarters, each kerb on the right of a car that keeps right", async () => {
  const { sheepLooks } = await import("../fleecefall/src/models.js");
  const X = L.taxi;
  assert.equal(X.fares.length, 6);
  assert.deepEqual(Object.keys(W.fares), X.fares.map((f) => f.who), "a line for every fare, in the order they ride");
  assert.equal(new Set(X.fares.map((f) => f.who)).size, 6);
  // The traffic lane a point is in (lowfold-data.js `lanePos`), or null.
  const laneOf = (p) => {
    for (const axis of ["x", "z"])
      for (let k = 0; k <= L.BLOCKS; k++)
        for (const dir of [-1, 1]) {
          const c = { axis, k, dir, s: axis === "x" ? p.x : p.z };
          const [x, z] = L.lanePos(c);
          if (near(x, p.x) && near(z, p.z)) return c;
        }
    return null;
  };
  const ring = (p) => Math.min(...[0, 1, 2, 3, 4, 5].flatMap((b) => [Math.abs(Math.abs(p[0] - L.blockCentre(b)) - L.WALK), Math.abs(Math.abs(p[1] - L.blockCentre(b)) - L.WALK)]));
  const seen = new Set();
  let ride = 0;
  for (const f of X.fares) {
    const p = W.cast[f.who];
    assert.ok(p && p.look === f.who && sheepLooks[f.who].name === p.name, f.who + " is a pilot of the character list");
    assert.ok(typeof f.place === "string" && f.place.length > 3);
    for (const kerb of [f.from, f.to]) {
      const tag = f.who + " at " + kerb;
      seen.add(L.quarterAt(...kerb));
      // The kerb: on a pavement, clear of the walls.
      assert.ok(!L.onRoad(...kerb) && clearOf(...kerb, 1) && near(ring(kerb), 0), tag + " is on the pavement");
      // The stop: the lane beside it, within reach, the kerb on the car's right, facing the way that lane's traffic drives.
      const stop = L.taxiStop(kerb), lane = laneOf(stop);
      assert.ok(L.onRoad(stop.x, stop.z) && clearOf(stop.x, stop.z, 1.4), tag + " has a lane beside it");
      assert.ok(lane && near(turn(L.heading(lane) - stop.yaw), 0), tag + ": the stop faces with the traffic");
      const right = [-Math.cos(stop.yaw), Math.sin(stop.yaw)];
      const across = (kerb[0] - stop.x) * right[0] + (kerb[1] - stop.z) * right[1];
      assert.ok(near(across, L.ROAD / 2 - L.LANE + (L.BLOCK / 2 - L.WALK), 1e-6) && across < X.reach - 1, tag + " is " + across + " m to the right of the lane");
      // No crossing so near that a car stopped for the fare stands in it.
      const [, dx] = L.nearestLine(stop.x), [, dz] = L.nearestLine(stop.z);
      assert.ok(Math.max(dx, dz) > L.ROAD / 2 + 5, tag + " is clear of the crossing");
      // The fare stands at the pavement's edge by that lane, off the line the walkers keep, facing the road.
      const w = L.taxiWait(kerb);
      assert.ok(!L.onRoad(w.x, w.z) && clearOf(w.x, w.z, 0.8), tag + ": the fare stands on the pavement");
      assert.ok(near(Math.hypot(w.x - kerb[0], w.z - kerb[1]), X.edge) && ring([w.x, w.z]) > 1, tag + ": off the walkers' line");
      assert.ok(Math.hypot(stop.x - w.x, stop.z - w.z) < Math.hypot(stop.x - kerb[0], stop.z - kerb[1]), tag + ": on the lane's side of it");
      assert.ok(near(turn(Math.atan2(stop.x - w.x, stop.z - w.z) - w.yaw), 0), tag + ": facing the road");
    }
    const far = Math.abs(f.to[0] - f.from[0]) + Math.abs(f.to[1] - f.from[1]);
    assert.ok(far > 60, f.who + " rides " + far + " m");
    ride += far;
  }
  assert.deepEqual([...seen].sort(), Object.keys(L.quarters).sort(), "the shift sees every quarter");
  assert.ok(ride > 1000, "a good kilometre with fares aboard: " + ride);
  // The first fare waits a few lengths ahead of where the shift starts, on the cab's own side.
  const first = L.taxiStop(X.fares[0].from);
  assert.ok(L.onRoad(X.start.x, X.start.z) && near(X.start.x, first.x) && X.start.yaw === first.yaw);
  assert.ok(first.z - X.start.z > 10 && first.z - X.start.z < 30);
  // Halo runs the rank; the fares are fares.
  for (const f of X.fares) assert.equal(W.cast[f.who].role, "A fare");
  assert.equal(W.stitches.length, 3);
});

test("Flock Taxi: a cab that stops at the kerb takes the fare aboard, then sets it down; a bump drops a stitch", () => {
  const X = L.taxi;
  const s = L.taxiStart();
  assert.deepEqual(s, { n: 0, aboard: false, jolts: 0, calm: 0 });
  const at = (kerb, speed = 0, off = 0) => {
    const stop = L.taxiStop(kerb);
    return { x: stop.x + Math.sin(stop.yaw) * off, z: stop.z + Math.cos(stop.yaw) * off, speed };
  };
  const f = X.fares[0];
  assert.deepEqual(L.taxiGoal(s), f.from);
  assert.deepEqual(L.taxiStep(s, DT, null), [], "on foot nobody rides");
  assert.deepEqual(L.taxiStep(s, DT, at(f.from, X.stopSpeed + 0.5)), [], "rolling past is not a stop");
  assert.deepEqual(L.taxiStep(s, DT, at(f.from, 0, 6)), [], "nor is stopping down the road");
  assert.deepEqual(L.taxiStep(s, DT, at(f.to)), [], "nor at the wrong kerb");
  // Across the road, in the lane that drives the other way, is out of reach.
  const stop = L.taxiStop(f.from);
  assert.deepEqual(L.taxiStep(s, DT, { x: stop.x + 2 * L.LANE * Math.cos(stop.yaw), z: stop.z - 2 * L.LANE * Math.sin(stop.yaw), speed: 0 }), []);
  assert.equal(L.taxiJolt(s), false, "an empty cab has no knitting to spoil");
  assert.deepEqual(L.taxiStep(s, DT, at(f.from, -X.stopSpeed, 3)), [{ pick: 0 }], "nearly still, a few metres either way, forward or backing up");
  assert.ok(s.aboard && s.n === 0);
  assert.deepEqual(L.taxiGoal(s), f.to);
  assert.deepEqual(L.taxiStep(s, DT, at(f.from)), [], "the fare stays aboard until the kerb it asked for");
  // A bump: one stitch, then calm for a moment, then the next bump counts again.
  assert.equal(L.taxiJolt(s), true);
  assert.equal(L.taxiJolt(s), false, "the same bump is not counted twice");
  assert.deepEqual([s.jolts, s.calm], [1, X.calm]);
  L.taxiStep(s, X.calm + 0.01, null);
  assert.equal(s.calm, 0);
  assert.equal(L.taxiJolt(s), true);
  assert.equal(L.taxiTime(s, 100), 100 + 2 * X.jolt);
  assert.deepEqual(L.taxiStep(s, DT, at(f.to, 1)), [{ drop: 0 }]);
  assert.ok(!s.aboard && s.n === 1);
  assert.deepEqual(L.taxiGoal(s), X.fares[1].from, "the next fare is waiting");
  // The sixth fare ends the shift: nowhere left to go.
  Object.assign(s, { n: 5, aboard: true });
  assert.deepEqual(L.taxiStep(s, DT, at(X.fares[5].to)), [{ drop: 5 }]);
  assert.equal(L.taxiGoal(s), null);
  assert.deepEqual(L.taxiStep(s, DT, at(X.fares[5].to)), []);
  // Bronze is the six fares inside the limit; the clock with its stitches decides the rest.
  assert.ok(X.gold < X.silver && X.silver < X.limit);
  assert.equal(L.taxiTier(6, L.taxiTime({ jolts: 4 }, X.gold - 5)), 2, "four stitches cost a gold run its gold");
});

test("Flock Taxi: a cab that follows the guide and stops at every kerb drives all six fares for silver", () => {
  const X = L.taxi, spec = L.carSpec("merino");
  const s = L.taxiStart();
  const c = car(X.start.x, X.start.z, X.start.yaw);
  let t = 0, goal = null, way = [];
  const stops = [];
  while (s.n < X.fares.length && L.taxiTime(s, t) < X.limit) {
    // The game's guide points at the kerb; the cab drives to the lane beside it.
    const kerb = L.taxiGoal(s);
    if (kerb !== goal) {
      goal = kerb;
      const stop = L.taxiStop(kerb);
      way = gridWay([c.x, c.z], [stop.x, stop.z]);
    }
    if (way.length > 1 && Math.hypot(way[0][0] - c.x, way[0][1] - c.z) < 6) way.shift();
    // A wall touched at speed is a bump, as in the game.
    if (botDrive(c, spec, way[0][0], way[0][1], way.length > 1 ? 11 : X.stopSpeed - 1, true)) {
      if (Math.abs(c.speed) > 6) L.taxiJolt(s);
      c.speed *= 0.55;
    }
    t += DT;
    for (const e of L.taxiStep(s, DT, c)) stops.push([e.pick !== undefined ? "pick" : "drop", t]);
  }
  assert.equal(s.n, 6, "all six fares set down");
  assert.deepEqual(stops.map((e) => e[0]), Array(6).fill(["pick", "drop"]).flat());
  const time = L.taxiTime(s, t);
  assert.ok(L.taxiTier(s.n, time) >= 2, `silver or better: ${time.toFixed(1)} s with ${s.jolts} dropped stitch(es)`);
  assert.ok(s.jolts <= 1, "a careful cab keeps its fares' knitting: " + s.jolts);
  assert.ok(t > 80, "and it is a shift, not a hop: " + t.toFixed(1));
});

// ---- The Sheepdog Patrol finds its way; The Runaround ------------------------------------
const ways = L.carWays(lots);
const FIT = 2.8; // a car's width against walls: twice the 1.4 m the city keeps a car's middle off them

test("the Patrol's map of the city: every lot a wall, and lots no car fits between one block to drive round", () => {
  assert.ok(Object.isFrozen(ways) && Object.isFrozen(ways.walls) && Object.isFrozen(ways.blocks));
  assert.equal(ways.lots, lots);
  assert.equal(ways.walls.length, lots.length);
  lots.forEach((l, i) => assert.deepEqual(ways.walls[i], { x0: l.x - l.w / 2, x1: l.x + l.w / 2, z0: l.z - l.d / 2, z1: l.z + l.d / 2 }));
  // Every wall is part of one block, and a car fits between any two blocks.
  const holds = (b, w) => w.x0 >= b.x0 && w.x1 <= b.x1 && w.z0 >= b.z0 && w.z1 <= b.z1;
  for (const w of ways.walls) assert.equal(ways.blocks.filter((b) => holds(b, w)).length, 1);
  ways.blocks.forEach((a, i) =>
    ways.blocks.forEach((b, j) => {
      if (i < j) assert.ok(a.x0 - b.x1 >= FIT || b.x0 - a.x1 >= FIT || a.z0 - b.z1 >= FIT || b.z0 - a.z1 >= FIT, `a car fits between blocks ${i} and ${j}`);
    }),
  );
  assert.ok(ways.blocks.length < ways.walls.length);
  const inBlock = (bx, bz) => ways.blocks.filter((b) => Math.abs((b.x0 + b.x1) / 2 - L.blockCentre(bx)) < L.LOT && Math.abs((b.z0 + b.z1) / 2 - L.blockCentre(bz)) < L.LOT);
  // The kennel's block: four houses two metres apart, so one thing to drive round.
  const [kx, kz] = L.KENNEL.map(L.blockCentre);
  assert.equal(lots.filter((l) => l.bx === L.KENNEL[0] && l.bz === L.KENNEL[1]).length, 4);
  assert.deepEqual(inBlock(...L.KENNEL), [{ x0: kx - 16, x1: kx + 16, z0: kz - 16, z1: kz + 16 }]);
  // The market square's four shops stand round an open middle: four, and a car drives between them.
  assert.equal(inBlock(2, 2).length, 4);
  assert.ok(clearOf(L.blockCentre(2), L.blockCentre(2), 6));
  // A quay block's sheds leave a lane between them that a car just fits.
  for (let bx = 0; bx < L.BLOCKS; bx++) {
    const [a, b] = inBlock(bx, 5).sort((u, v) => u.z0 - v.z0);
    assert.equal(inBlock(bx, 5).length, 2, "quay block " + bx);
    assert.ok(b.z0 - a.z1 >= FIT && b.z0 - a.z1 < 5, "the lane is " + (b.z0 - a.z1) + " m wide");
  }
});

test("a patrol car steers straight at what it is after, and round the block that stands in the way", () => {
  const H = L.hunt;
  const [kx, kz] = L.KENNEL.map(L.blockCentre);
  const west = L.line(L.KENNEL[0]), east = L.line(L.KENNEL[0] + 1);
  // Nothing in the way: at the goal itself.
  const along = { x: west, z: 100 };
  assert.equal(L.chaseAim(ways, { x: west, z: -100 }, along), along);
  // Across the kennel's block: the corner on the shorter side, `out` metres off it.
  const corner = (sx, sz) => ({ x: kx + sx * (16 + H.out), z: kz + sz * (16 + H.out) });
  const same = (a, b) => near(a.x, b.x) && near(a.z, b.z);
  const north = { x: east, z: kz - 8 }, south = { x: east, z: kz + 8 };
  assert.ok(same(L.chaseAim(ways, { x: west, z: kz - 8 }, north), corner(-1, -1)));
  assert.ok(same(L.chaseAim(ways, { x: west, z: kz + 8 }, south), corner(-1, 1)));
  // At that corner the next one is the aim, and from there the goal is in sight.
  assert.ok(same(L.chaseAim(ways, corner(-1, -1), north), corner(1, -1)));
  assert.equal(L.chaseAim(ways, corner(1, -1), north), north);
  // The gap between two houses is no way through, even dead in line with it.
  const through = L.chaseAim(ways, { x: west, z: kz }, { x: east, z: kz });
  assert.ok(same(through, corner(-1, -1)) || same(through, corner(-1, 1)), JSON.stringify(through));
  const down = L.chaseAim(ways, { x: kx, z: kz - 27 }, { x: kx, z: kz + 27 });
  assert.ok(same(down, corner(-1, -1)) || same(down, corner(1, -1)), JSON.stringify(down));
  // A patrol car that hunts a car parked behind the kennel's block drives round it, and keeps out of the walls on the way.
  const c = car(west, kz, Math.PI / 2), to = { x: east, z: kz }, spec = { top: 25, accel: H.accel };
  let t = 0;
  while (Math.hypot(to.x - c.x, to.z - c.z) > 3 && t < 30) {
    L.chaseStep(c, DT, to, spec, ways);
    t += DT;
    assert.ok(clearOf(c.x, c.z, 1.39), `in a wall at ${c.x.toFixed(1)},${c.z.toFixed(1)}`);
  }
  assert.ok(t > 4 && t < 12, "round the block in " + t.toFixed(1) + " s");
  // Told to hold, it brakes to a stop where it is.
  c.speed = 20;
  const from = [c.x, c.z];
  for (let k = 0; k < 120; k++) L.chaseStep(c, DT, to, spec, ways, true);
  assert.ok(Math.abs(c.speed) <= 0.5 && Math.hypot(c.x - from[0], c.z - from[1]) < 20);
});

test("the Patrol reaches a parked car wherever it stands: no hiding behind a house", () => {
  const spec = { top: 25, accel: L.hunt.accel };
  const free = (x, z) => clearOf(x, z, 1.4) && Math.abs(x) <= L.LIMIT - 1 && Math.abs(z) <= L.LIMIT - 1;
  // A patrol car from (sx, sz) after a car parked at (tx, tz): the seconds it takes, or null.
  const reach = (sx, sz, tx, tz) => {
    const c = car(sx, sz, Math.atan2(tx - sx, tz - sz));
    for (let t = 0; t < 40; t += 1 / 30) {
      L.chaseStep(c, 1 / 30, { x: tx, z: tz }, spec, ways);
      if (Math.hypot(tx - c.x, tz - c.z) < 3) return t;
    }
    return null;
  };
  const starts = [[L.line(0), L.line(0)], [L.line(6), L.line(3)], [L.line(3), L.line(6)], [L.line(2) + L.LANE, L.line(4) + 20]];
  // Everywhere a car can stand, every eighteen metres, from each corner of the city in turn.
  let n = 0;
  for (let x = -L.LIMIT + 1; x <= L.LIMIT - 1; x += 18)
    for (let z = -L.LIMIT + 1; z <= L.LIMIT - 1; z += 18) {
      if (!free(x, z)) continue;
      const [sx, sz] = starts[n++ % starts.length];
      assert.notEqual(reach(sx, sz, x, z), null, `from ${sx},${sz} to ${x},${z}`);
    }
  assert.ok(n > 250, n + " places");
  // The places a runner would try: the lanes between the quay's sheds, the market square's middle and the way
  // in between its shops, between the gantry's legs, behind the launch pad's tanks, and hard against the kennel's block.
  const B = L.blockCentre, [kx, kz] = L.KENNEL.map(B);
  const tight = [[B(2), B(2)], [B(2), B(2) - 12.5], [B(5), B(0)], [B(4), B(0) - 12], [kx, kz - 17.5], [kx, kz + 17.5], [kx - 17.5, kz], [kx + 17.5, kz], [kx - 17.5, kz - 17.5]];
  for (let bx = 0; bx < L.BLOCKS; bx++) tight.push([B(bx), B(5) + 0.25], [B(bx) - 14, B(5) + 0.25], [B(bx) + 14, B(5) + 0.25]);
  for (const [tx, tz] of tight) {
    assert.ok(free(tx, tz), `a car can stand at ${tx},${tz}`);
    for (const [sx, sz] of starts) assert.notEqual(reach(sx, sz, tx, tz), null, `from ${sx},${sz} to ${tx},${tz}`);
  }
});

test("two cars meet at the bumper or the flank: the gap between them, and a car that drove into another is put back", () => {
  const at = (x, z, yaw = 0) => ({ x, z, yaw, speed: 9 });
  // A car is 4.3 m long and 2.2 m wide to the Patrol.
  assert.ok(near(L.carGap(at(0, 0), at(0, 4.3)), 0), "nose to tail");
  assert.ok(near(L.carGap(at(0, 0), at(2.2, 0)), 0), "door to door");
  assert.ok(near(L.carGap(at(0, 0), at(0, 10)), 5.7));
  assert.ok(near(L.carGap(at(0, 0, Math.PI / 2), at(10, 0, Math.PI / 2)), 5.7), "whichever way they point");
  assert.ok(near(L.carGap(at(0, 0), at(0, 10, Math.PI)), 5.7), "or head on");
  // A car across another's nose: its flank is nearer than its length.
  const across = L.carGap(at(0, 0), at(0, 3.3, Math.PI / 2));
  assert.ok(near(across, Math.hypot(1.05, 3.3 - 1.05) - 2.2, 1e-9) && across > 0 && across < 0.4);
  assert.ok(L.carGap(at(0, 0), at(0, 3)) < 0 && L.carGap(at(0, 0), at(1, 1, 0.7)) < 0, "inside one another");
  for (const [a, b] of [[at(0, 0, 0.3), at(2, 3, 1.9)], [at(-4, 1, 2), at(0, 0, -1)]]) assert.ok(near(L.carGap(a, b), L.carGap(b, a)));
  // Not touching: nothing happens.
  const p = at(0, 0), far = at(0, 6);
  assert.equal(L.pullUp(far, p), false);
  assert.deepEqual(far, at(0, 6));
  // Driven a metre into the car ahead: back to the bumper, stopped, and the other car is not moved.
  const c = at(0.2, -3.3);
  assert.equal(L.pullUp(c, p), true);
  assert.ok(L.carGap(c, p) >= 0 && L.carGap(c, p) < 0.1, "at the bumper: " + L.carGap(c, p));
  assert.ok(c.z < -3.3 && c.speed === 0);
  assert.deepEqual(p, at(0, 0));
  // The runner's own car, bounced off a patrol car, keeps part of its speed.
  const mine = at(2, 0.4);
  assert.equal(L.pullUp(mine, p, 0.5), true);
  assert.ok(L.carGap(mine, p) >= 0 && mine.speed === 4.5);
  // One car exactly on another backs out the way it came.
  const on = at(0, 0, Math.PI / 2);
  assert.equal(L.pullUp(on, at(0, 0, Math.PI / 2)), true);
  assert.ok(on.x < -4 && near(on.z, 0) && L.carGap(on, at(0, 0, Math.PI / 2)) >= 0);
});

test("The Runaround is a paying job of the city beside the story, taken at the Patrol's kennel in the Old Fold", () => {
  const ev = eventOf("lowfold", "runaround"), X = L.drill;
  assert.ok(ev && !ev.practice && ev.group === "city" && ev.name === "The Runaround");
  assert.equal(ev.next, null, "the last of its group");
  assert.ok(medalKey("lowfold/runaround") && L.eventText.runaround);
  const j = W.jobs.runaround;
  assert.ok(j.aside && !j.after && !j.why);
  assert.equal(why("runaround", withMedals()), "");
  assert.ok(W.jobOpen({}, "runaround") && W.jobOpen(null, "runaround"));
  // Sergeant Sheltie sets it, and the Inspector has the word on the radio.
  assert.equal(W.cast[j.who].name, "Sergeant Sheltie");
  assert.equal(j.mid[0], "collie");
  // A medal in it tells no chapter, and it pays like any short game: gold, silver, bronze, and a finish with none.
  const now = 1765843200000;
  const save = freshSave({ now, random: () => 0.5 });
  const before = W.state(save);
  const none = finishRun(save, "lowfold", "runaround", { tier: 0, score: 300 }, { now, run: "a" });
  assert.equal(none.wool, payouts.short[0]);
  const r = finishRun(save, "lowfold", "runaround", { tier: 3, score: 1000 }, { now, run: "b" });
  assert.equal(r.wool, payouts.short[3]);
  assert.deepEqual(W.fresh(before, W.state(save)), []);
  assert.equal(W.state(save).count, 1);
  assert.equal(save.medals["lowfold/runaround"].tier, 3);
  // Taken at the kennel: a house of the Old Fold, the marker on the pavement by its street wall.
  const m = L.markers.find((k) => k.event === "runaround");
  assert.deepEqual(m.at, L.places.patrol);
  assert.equal(X.kennel, L.places.patrol);
  const kennel = L.storyPlaces(lots).kennel;
  assert.ok(kennel.kind === "house" && kennel.quarter === "old");
  assert.deepEqual([kennel.bx, kennel.bz], L.KENNEL);
  assert.equal(L.quarterAt(...m.at), "old");
  const wall = kennel.z - kennel.d / 2;
  assert.ok(near(m.at[0], kennel.x) && wall - m.at[1] > 1.5 && wall - m.at[1] < 4 && !L.onRoad(...m.at));
  // The Old Fold's trees grow along the pavements east and west of a block: the kennel's door is on the north side.
  assert.ok(near(m.at[1], L.blockCentre(L.KENNEL[1]) - L.WALK) && Math.abs(m.at[0] - L.blockCentre(L.KENNEL[0])) < L.WALK - 3);
  // No other job starts within earshot of it, and no car door opens there.
  for (const k of L.markers) if (k !== m) assert.ok(Math.hypot(k.at[0] - m.at[0], k.at[1] - m.at[1]) > 20, k.event);
  for (const h of L.hopRanks) assert.ok(Math.hypot(h[0] - m.at[0], h[1] - m.at[1]) > 20);
  // The drill starts in the lane outside, facing the way that lane's traffic drives, the kennel on the car's right.
  const lane = { axis: "x", k: L.KENNEL[1], dir: 1, s: X.start.x };
  assert.deepEqual(L.lanePos(lane), [X.start.x, X.start.z]);
  assert.ok(near(turn(L.heading(lane) - X.start.yaw), 0));
  const right = [-Math.cos(X.start.yaw), Math.sin(X.start.yaw)], ahead = [Math.sin(X.start.yaw), Math.cos(X.start.yaw)];
  const rel = [m.at[0] - X.start.x, m.at[1] - X.start.z];
  assert.ok(near(rel[0] * right[0] + rel[1] * right[1], 5) && Math.abs(rel[0] * ahead[0] + rel[1] * ahead[1]) < 6);
  assert.ok(L.onRoad(X.start.x, X.start.z) && clearOf(X.start.x, X.start.z, 5));
  // The first rookie waits `tail` metres behind in the same lane; nobody else is out yet.
  const s = L.drillStart();
  assert.deepEqual([s.herds, s.held, s.cars.length], [0, null, 1]);
  const [first] = s.cars;
  assert.deepEqual([first.k, first.yaw, first.speed], [0, X.start.yaw, 0]);
  assert.ok(near(first.x, X.start.x - X.tail) && near(first.z, X.start.z) && L.onRoad(first.x, first.z));
  assert.ok(L.carGap(first, X.start) > 30);
  assert.deepEqual(L.drillStart(), s, "the same drill every time");
  assert.notEqual(L.drillStart().cars[0], first);
  // Three rookies, each quicker than the last and none as quick as the runner's own car; the later two cut the runner off.
  assert.deepEqual(X.rookies.map((k) => k.at), [0, 20, 40]);
  for (const [i, k] of X.rookies.entries()) {
    assert.ok(k.pace < 1 && k.pace > 0.75 && (!i || (k.pace > X.rookies[i - 1].pace && k.lead > X.rookies[i - 1].lead)), "rookie " + (i + 1));
    assert.ok(Object.isFrozen(k));
  }
  assert.ok(X.rookies[0].lead === 0 && X.accel < 1 && Object.isFrozen(X) && Object.isFrozen(X.rookies) && Object.isFrozen(X.start));
  // A herd costs a tenth of the points; gold is a drill with none.
  assert.deepEqual([X.points, X.each, X.gold, X.limit], [1000, 100, 1000, 80]);
  assert.ok(X.bronze < X.silver && X.silver < X.gold && X.rest < X.wait && X.reach > 0 && X.reach < 1);
});

test("The Runaround: a rookie at the runner's bumper has herded them, and the pack holds until the runner is clear", () => {
  const X = L.drill, spec = L.carSpec("merino");
  const s = L.drillStart(), p = car(X.start.x, X.start.z, X.start.yaw), [rookie] = s.cars;
  // A runner who never pulls away: the rookie drives up the lane and stops at the bumper.
  let t = 0, events = [], gap = Infinity, fastest = 0;
  const step = () => {
    gap = L.carGap(rookie, p);
    t += DT;
    events = L.drillStep(s, DT, t, p, spec, ways);
    fastest = Math.max(fastest, rookie.speed);
    return events;
  };
  while (!step().length && t < 10) assert.ok(gap >= X.reach && s.held === null && s.herds === 0, "no herd from " + gap.toFixed(2) + " m");
  assert.deepEqual(events, [{ herd: 0 }]);
  assert.ok(t > 2 && t < 5, "the first herd comes at " + t.toFixed(2) + " s");
  assert.deepEqual([s.herds, s.held, rookie.speed], [1, 0, 0]);
  assert.ok(L.carGap(rookie, p) >= 0 && L.carGap(rookie, p) < X.reach, "bumper to bumper: " + L.carGap(rookie, p));
  assert.ok(near(rookie.z, p.z, 0.2) && p.x - rookie.x > 4.3);
  // It came up the lane at a good pace, and no faster than a rookie's car goes.
  assert.ok(fastest > 15 && fastest <= spec.top * X.rookies[0].pace + 1e-9, "at " + fastest.toFixed(1) + " m/s");
  // The pack holds: the rookie stays where it is while the runner sits there, for `wait` seconds and no longer.
  const herd = t, was = [rookie.x, rookie.z];
  while (!step().length && t < herd + 20) assert.deepEqual([rookie.x, rookie.z, rookie.speed], [...was, 0]);
  assert.deepEqual(events, [{ herd: 0 }]);
  assert.ok(near(t - herd, X.wait, 2 * DT), "herded again after " + (t - herd).toFixed(2) + " s");
  assert.equal(s.herds, 2);
  // A runner who drives clear is hunted again sooner: after `rest` seconds, once every rookie is `gap` metres behind.
  p.x += X.gap + 6;
  const again = t, stood = [rookie.x, rookie.z];
  while (s.held !== null && t < again + 20) {
    step();
    if (s.held !== null) assert.deepEqual([rookie.x, rookie.z], stood);
  }
  assert.ok(near(t - again, X.rest, 2 * DT), "released after " + (t - again).toFixed(2) + " s");
  assert.deepEqual(events, []);
  step();
  assert.ok(rookie.speed > 0, "and the rookie sets off");
  // Nearer than that when the rest is over, and the pack waits for the runner to go: but not for ever.
  const s2 = L.drillStart(), p2 = car(X.start.x, X.start.z, X.start.yaw);
  let t2 = 0;
  while (!L.drillStep(s2, DT, (t2 += DT), p2, spec, ways).length);
  p2.x += X.gap - 8;
  const held = t2;
  while (s2.held !== null) L.drillStep(s2, DT, (t2 += DT), p2, spec, ways);
  assert.ok(near(t2 - held, X.wait, 2 * DT), "held for " + (t2 - held).toFixed(2) + " s");
  // On foot there is no drill: the game keeps the runner at the wheel, and the rules ask for a car.
  assert.ok(L.eventText.runaround.includes("at the wheel"));
});

test("The Runaround: a rookie that runs into the one at the runner's bumper stops behind it, and neither is pushed into a car", () => {
  const X = L.drill, spec = L.carSpec("merino");
  const p = car(X.start.x, X.start.z, X.start.yaw);
  const rook = (k, back, speed) => ({ k, ...car(p.x - back, p.z, p.yaw), speed });
  // The pack is holding after a herd: the first rookie stands at the bumper, the second comes up behind it too fast to stop.
  const s = { herds: 1, held: 0.5, cars: [rook(0, 4.31, 0), rook(1, 8.3, 10)] };
  const [a, b] = s.cars;
  assert.ok(L.carGap(a, p) >= 0 && L.carGap(a, b) < -0.2, "the second has run into the first");
  assert.deepEqual(L.drillStep(s, DT, 30, p, spec, ways), [], "nobody is herded twice in one hold");
  assert.equal(b.speed, 0, "it stops, like the car it met");
  assert.ok(L.carGap(a, p) >= 0, "the first is not pushed into the runner's car: " + L.carGap(a, p));
  assert.ok(L.carGap(a, b) > -0.1, "and the two are apart again, all but a hand's width: " + L.carGap(a, b));
  for (let k = 0; k < 10; k++) L.drillStep(s, DT, 30, p, spec, ways);
  assert.ok(L.carGap(a, p) >= 0 && L.carGap(a, b) > -0.01 && a.speed === 0 && b.speed === 0, "a queue: " + L.carGap(a, b));
  assert.ok(near(a.z, p.z, 1e-6) && near(b.z, p.z, 1e-6) && b.x < a.x && a.x < p.x, "in line behind the runner");
  // Side by side at the same pace, two rookies that touch only move apart: neither slows the other.
  const s2 = { herds: 0, held: null, cars: [rook(0, 60, 15), { ...rook(1, 60, 15), z: p.z + 2.1 }] };
  const far = { ...p, x: p.x + 200 };
  L.drillStep(s2, DT, 30, far, spec, ways);
  assert.ok(s2.cars.every((c) => c.speed > 15) && L.carGap(s2.cars[0], s2.cars[1]) > -0.02, "flank to flank they drive on");
});

test("The Runaround: the second and third rookies drive in from crossings out of the runner's way", () => {
  const X = L.drill, spec = L.carSpec("merino");
  // Wherever the runner is and whichever way they drive, parked or at speed.
  let moving = 0;
  for (let k = 0; k <= L.BLOCKS; k++)
    for (let at = -L.HALF; at <= L.HALF; at += 9)
      for (const axis of ["x", "z"])
        for (const dir of [1, -1])
          for (const speed of [0, 20, -8]) {
            const lane = { axis, k, dir, s: at };
            const [x, z] = L.lanePos(lane), p = { x, z, yaw: L.heading(lane), speed };
            for (const n of [0, 1, 2]) {
              const e = L.drillEnter(n, p), tag = `rookie ${n + 1} for a runner at ${x},${z}`;
              assert.ok(e, tag);
              // A crossing of two roads, not too near and not too far, and the rookie faces the runner.
              assert.ok(roads.includes(e.x) && roads.includes(e.z), tag + " at a crossing");
              const d = Math.hypot(e.x - x, e.z - z);
              assert.ok(d >= X.enter[0] && d <= X.enter[1], tag + ": " + d.toFixed(0) + " m off");
              assert.ok(near(turn(Math.atan2(x - e.x, z - e.z) - e.yaw), 0), tag + " faces the runner");
              if (Math.abs(speed) <= X.moving) continue;
              // Never in the road ahead of a runner on the move (behind them, for one who is backing up).
              const going = p.yaw + (speed < 0 ? Math.PI : 0);
              assert.ok(Math.abs(turn(Math.atan2(e.x - x, e.z - z) - going)) >= X.front, tag + " is not in the windscreen");
              moving++;
            }
          }
  assert.ok(moving > 3000);
  // Outside the kennel the three come from three sides.
  const p = car(X.start.x, X.start.z, X.start.yaw);
  const sides = [0, 1, 2].map((n) => L.drillEnter(n, p));
  assert.equal(new Set(sides.map((e) => e.x + "," + e.z)).size, 3);
  // In a drill they join at twenty and at forty seconds, and each sets off after the runner at once.
  const s = L.drillStart();
  const joins = [];
  // The runner keeps a steady pace up and down the lane outside, out of the first rookie's reach for now.
  for (let t = DT; t < 41; t += DT) {
    p.x = X.start.x + 200 + 20 * Math.sin(t / 4);
    for (const e of L.drillStep(s, DT, t, p, spec, ways)) if (e.join !== undefined) joins.push([e.join, t, { ...s.cars[e.join] }]);
  }
  assert.deepEqual(joins.map((j) => j[0]), [1, 2]);
  joins.forEach(([n, t, c]) => {
    assert.ok(t >= X.rookies[n].at && t < X.rookies[n].at + 3 * DT, `rookie ${n + 1} joins at ${t.toFixed(2)} s`);
    assert.equal(c.k, n);
    assert.ok(Math.hypot(c.x - road(c.x), c.z - road(c.z)) < 1, "from a crossing");
  });
  assert.equal(s.cars.length, 3);
  assert.deepEqual(s.cars.map((c) => c.k), [0, 1, 2]);
});

/** A runner who, at each crossing, takes the road that leads furthest from the rookies, and keeps the speed when that is straight on. */
function runaway(spec) {
  const X = L.drill, c = car(X.start.x, X.start.z, X.start.yaw);
  const ahead = [Math.round(Math.sin(c.yaw)), Math.round(Math.cos(c.yaw))];
  let goal = [road(c.x + ahead[0] * 20), road(c.z + ahead[1] * 20)], from = [goal[0] - ahead[0] * L.CELL, goal[1] - ahead[1] * L.CELL], next = null;
  const far = (cars, x, z) => Math.min(...cars.map((r) => Math.hypot(r.x - x, r.z - z)));
  return {
    c,
    step(cars) {
      const d = Math.hypot(goal[0] - c.x, goal[1] - c.z);
      // Choose a little before the crossing, and again if a rookie turns up on that road.
      if (d < 34) {
        let best = -Infinity;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const g = [goal[0] + dx * L.CELL, goal[1] + dz * L.CELL];
          if (Math.abs(g[0]) > L.HALF + 1 || Math.abs(g[1]) > L.HALF + 1) continue;
          const back = Math.hypot(g[0] - from[0], g[1] - from[1]) < 1 ? 80 : 0;
          const score = Math.min(far(cars, g[0], g[1]), far(cars, (g[0] + goal[0]) / 2, (g[1] + goal[1]) / 2) * 1.5) - back;
          if (score > best) (best = score), (next = g);
        }
      }
      if (d < 7 && next) (from = goal), (goal = next), (next = null);
      const straight = next && Math.hypot(next[0] - from[0], next[1] - from[1]) > L.CELL * 1.5;
      // A wall touched costs speed, as in the game.
      if (botDrive(c, spec, goal[0], goal[1], straight ? spec.top * 2 : 13)) c.speed *= 0.55;
    },
  };
}

test("The Runaround: a parked car is herded all drill long for no medal; a runner who keeps turning away from the rookies takes silver", () => {
  const X = L.drill, spec = L.carSpec("merino");
  const drill = (bot) => {
    const s = L.drillStart(), p = bot.c;
    let t = 0;
    const herds = [];
    while (t < X.limit) {
      bot.step(s.cars);
      t += DT;
      for (const e of L.drillStep(s, DT, t, p, spec, ways)) if (e.herd !== undefined) (p.speed = 0), herds.push([e.herd, t]);
      for (const c of s.cars) {
        const tag = `rookie ${c.k + 1} at ${c.x.toFixed(1)},${c.z.toFixed(1)}, ${t.toFixed(1)} s`;
        // Rookies stay in the city, out of its buildings and off the runner's car, and drive no faster than their pace.
        assert.ok(Math.abs(c.x) <= L.LIMIT && Math.abs(c.z) <= L.LIMIT, tag + " left the city");
        assert.ok(clearOf(c.x, c.z, 1.3), tag + " is in a wall");
        assert.ok(L.carGap(c, p) >= 0, tag + " is in the runner's car");
        assert.ok(Math.abs(c.speed) <= spec.top * X.rookies[c.k].pace + 1e-9, tag + " is too quick");
        for (const o of s.cars) if (o.k > c.k) assert.ok(L.carGap(c, o) > -0.05, tag + " is in rookie " + (o.k + 1) + "'s car");
      }
    }
    return { s, t, herds };
  };
  // Parked: herded every `wait` seconds, all the points gone, and no medal.
  const parked = drill({ c: car(X.start.x, X.start.z, X.start.yaw), step() {} });
  assert.equal(parked.s.herds, 10);
  assert.ok(parked.herds.every((h, i) => h[0] === 0 && (!i || near(h[1] - parked.herds[i - 1][1], X.wait, 2 * DT))));
  assert.equal(L.drillPoints(parked.s.herds), 0);
  assert.equal(L.drillTier(parked.s.herds, parked.t), 0);
  assert.equal(parked.s.cars.length, 3);
  // Kept moving and turned away from the pack at every crossing: seldom herded.
  const away = drill(runaway(spec));
  assert.equal(away.s.cars.length, 3);
  assert.ok(away.s.herds <= 3, "herded " + away.herds.map((h) => `by rookie ${h[0] + 1} at ${h[1].toFixed(1)} s`).join(", "));
  assert.ok(L.drillTier(away.s.herds, away.t) >= 2, "silver or better: " + L.drillPoints(away.s.herds) + " points");
  // The first rookie alone, the slowest, never gets there: the first twenty seconds are the runner's to learn the game.
  assert.ok(away.herds.every((h) => h[1] > X.rookies[1].at), "no herd before the second rookie is out");
  // The same car driven round one block is caught again and again.
  const ring = [[2, 4], [3, 4], [3, 5], [2, 5]].map(([i, j]) => [L.line(i), L.line(j)]);
  const round = { c: car(X.start.x, X.start.z, X.start.yaw), i: 1, step() {
    const g = ring[this.i % 4];
    if (Math.hypot(g[0] - this.c.x, g[1] - this.c.z) < 7) this.i++;
    const q = ring[this.i % 4];
    if (botDrive(this.c, spec, q[0], q[1], 11)) this.c.speed *= 0.55;
  } };
  const dizzy = drill(round);
  assert.ok(dizzy.s.herds >= 5 && L.drillTier(dizzy.s.herds, dizzy.t) <= 1, "round one block: herded " + dizzy.s.herds + " times");
});

test("a pilot sits in a car as its universe builds its pilots: a round sheep on the bench, an upright one at full size, sunk into the seat", () => {
  const S = L.seating, cabs = L.cabs;
  // The four kits' cabins: bench, then the car's side, then the ceiling, then the roof's top.
  assert.deepEqual(Object.keys(cabs).sort(), [...L.kitParts.car].sort());
  for (const [kit, c] of Object.entries(cabs)) assert.ok(c.bench < c.side && c.side < c.ceiling && c.ceiling < c.top, kit);
  // Each universe's kit says how its own pilot models are built: only The Real Sheep's stand upright.
  for (const id of universes) {
    assert.ok(L.kitParts.pilot.includes(L.flavours[id].kit.pilot), id);
    assert.equal(L.flavours[id].kit.pilot, id === "real-sheep" ? "upright" : "round", id);
  }
  // A round sheep: the size asked for, feet on the bench where it fits under the roof.
  for (const shape of [{ w: 0.94, h: 1.17 }, { w: 1, h: 1 }, { w: 0.6, h: 1.08 }])
    for (const cab of Object.values(cabs))
      for (const round of [0.62, 0.58]) assert.deepEqual(L.seatFit(shape, cab, round), { upright: false, scale: round, y: cab.bench });
  // A party hat, a crown or a pair of horns makes a round sheep too tall for the
  // roof: it keeps its size and sits lower, its head just under the ceiling.
  for (const h of [1.5, 1.7, 1.82])
    for (const [kit, cab] of Object.entries(cabs)) {
      const f = L.seatFit({ w: 1, h }, cab, 0.62), head = f.y + h * 0.62;
      assert.equal(f.upright, false);
      assert.equal(f.scale, 0.62, "its size is kept");
      assert.ok(head <= cab.ceiling - S.headroom + 1e-9, `${kit} ${h}: head under the ceiling, at ${head}`);
      assert.ok(f.y <= cab.bench && f.y > 0, `${kit} ${h}: lower in the seat, feet over the road`);
      if (cab.bench + h * 0.62 > cab.ceiling - S.headroom) assert.ok(near(head, cab.ceiling - S.headroom), `${kit} ${h}: as high as the roof lets it`);
      else assert.equal(f.y, cab.bench);
    }
  // The box of a model does not say how it is built: one of Hand of YHWH's
  // round sheep is over twice as tall as wide (0.70 by 1.49 m), one of The
  // Real Sheep's half-human pilots 1.6 times (0.69 by 1.10 m). The universe's
  // kit says.
  const tall = { w: 0.701, h: 1.493 }, stout = { w: 0.691, h: 1.101 };
  assert.equal(L.seatFit(tall, cabs.wagon, 0.62).upright, false);
  assert.equal(L.seatFit(tall, cabs.wagon, 0.62).scale, 0.62);
  assert.equal(L.seatFit(stout, cabs.pickup, 0.62, true).upright, true);
  assert.ok(L.seatFit(stout, cabs.pickup, 0.62, true).scale > 0.7, "not a doll");
  // The Real Sheep's half-human pilot is 0.43 m wide and 1.11 m tall: full size
  // in that universe's pickup, 0.4 of its height below the bench.
  const half = { w: 0.43, h: 1.11 };
  const own = L.seatFit(half, cabs.pickup, 0.62, true);
  assert.equal(own.upright, true);
  assert.equal(own.scale, 1, "not a doll");
  assert.ok(near(own.y, 0.85 - 0.4 * 1.11), "sunk into the seat: " + own.y);
  assert.deepEqual(L.seatFit(half, cabs.pickup, 0.58, true), own, "the same beside a fare");
  for (const [kit, cab] of Object.entries(cabs)) {
    const f = L.seatFit(half, cab, 0.62, true), head = f.y + half.h * f.scale;
    assert.ok(head <= cab.ceiling - S.headroom + 1e-9, `${kit}: head under the ceiling`);
    assert.ok(head > cab.side + 0.2, `${kit}: head and shoulders over the car's side`);
    assert.ok(f.y < cab.bench && f.y >= 0, `${kit}: legs in the car, feet over the road`);
  }
  // A low roof takes more of the pilot into the seat; it never puts a head through the roof.
  const low = L.seatFit(half, { bench: 0.6, ceiling: 1.2 }, 0.62, true);
  assert.ok(near(low.y, 1.2 - S.headroom - 1.11) && low.y < 0.6 - 0.4 * 1.11, "under a low roof: " + low.y);
  // A broad upright pilot is brought down to its half of the bench, so two still ride side by side.
  const broad = L.seatFit({ w: 0.8, h: 1.9 }, cabs.wagon, 0.58, true);
  assert.ok(near(broad.scale, S.width / 0.8) && near(0.8 * broad.scale, S.width), "scaled to half a metre: " + broad.scale);
  assert.ok(broad.y + 1.9 * broad.scale <= cabs.wagon.ceiling - S.headroom + 1e-9);
  // The stand-in every pilot starts as is a round sheep, in The Real Sheep too.
  assert.deepEqual(L.seatFit({ w: 0.94, h: 1.17 }, cabs.pickup, 0.62, false), { upright: false, scale: 0.62, y: 0.85 });
  // A model that could not be measured sits as a round sheep does.
  for (const upright of [false, true]) assert.deepEqual(L.seatFit({ w: NaN, h: NaN }, cabs.glide, 0.62, upright), { upright: false, scale: 0.62, y: 0.6 });
});

// The box of a GLB as the city measures a model for its seat (shapeOf in
// game-lowfold.js): every mesh's own box, carried into the model's space.
function glbBox(url) {
  const b = readFileSync(url);
  assert.equal(b.readUInt32LE(0), 0x46546c67, url + " is not a glTF binary");
  const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8"));
  // Matrices as glTF writes them: sixteen numbers, column by column.
  const mul = (a, c) => Array.from({ length: 16 }, (_, i) => a[i % 4] * c[i - (i % 4)] + a[(i % 4) + 4] * c[i - (i % 4) + 1] + a[(i % 4) + 8] * c[i - (i % 4) + 2] + a[(i % 4) + 12] * c[i - (i % 4) + 3]);
  const local = (n) => {
    if (n.matrix) return n.matrix;
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
    return [
      (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
      2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
      2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
      tx, ty, tz, 1,
    ];
  };
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const walk = (i, m) => {
    const n = g.nodes[i], here = mul(m, local(n));
    for (const p of n.mesh === undefined ? [] : g.meshes[n.mesh].primitives) {
      const a = g.accessors[p.attributes.POSITION];
      for (let c = 0; c < 8; c++) {
        const v = [0, 1, 2].map((k) => ((c >> k) & 1 ? a.max : a.min)[k]);
        for (let k = 0; k < 3; k++) {
          const q = here[k] * v[0] + here[k + 4] * v[1] + here[k + 8] * v[2] + here[k + 12];
          min[k] = Math.min(min[k], q);
          max[k] = Math.max(max[k], q);
        }
      }
    }
    for (const c of n.children || []) walk(c, here);
  };
  for (const r of g.scenes[g.scene ?? 0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return { min, max };
}

test("every pilot model of every universe rides in its universe's car: its head under the ceiling and in view, its feet in the car", () => {
  const S = L.seating;
  const map = (path) => [new URL(path, import.meta.url), JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"))];
  const house = map("../fleecefall/models.json");
  const file = ([at], entry) => new URL(entry.url.split("?")[0], at);
  let seen = 0;
  const sunk = {};
  for (const id of universes) {
    const kit = L.flavours[id].kit, cab = L.cabs[kit.car], upright = kit.pilot === "upright";
    const own = id === "rocketsheep" ? house : map(`../fleecefall/universes/${id}/models.json`);
    // A universe's own map wins for the names it lists; it brings its own rocket pack too.
    const packFrom = own[1]["ff.pack"]?.url ? own : house;
    const pack = glbBox(file(packFrom, packFrom[1]["ff.pack"])), packScale = +packFrom[1]["ff.pack"].scale || 1;
    sunk[id] = 0;
    for (const [name, entry] of Object.entries(own[1])) {
      if (!name.startsWith("ff.sheep.") || !entry.url) continue;
      const box = glbBox(file(own, entry)), scale = +entry.scale || 1, at = entry.rig?.pack;
      // With the twin-rocket pack on its back, as the pilot at the wheel and a fare wear it.
      const min = box.min.map((v, k) => (at ? Math.min(v, pack.min[k] * packScale + at[k]) : v));
      const max = box.max.map((v, k) => (at ? Math.max(v, pack.max[k] * packScale + at[k]) : v));
      const shape = { w: (max[0] - min[0]) * scale, h: (max[1] - min[1]) * scale };
      assert.ok(shape.w > 0.3 && shape.w < 2 && shape.h > 0.8 && shape.h < 2, `${id} ${name}: ${shape.w} by ${shape.h}`);
      // At the wheel (0.62 of a round sheep's size) and as a fare beside the driver (0.58).
      for (const round of [0.62, 0.58]) {
        const f = L.seatFit(shape, cab, round, upright), tall = shape.h * f.scale, head = f.y + tall;
        const who = `${id} ${name} at ${round}`;
        assert.equal(f.upright, upright, who);
        assert.ok(head <= cab.ceiling - S.headroom + 1e-9, `${who}: head under the ceiling, at ${head}`);
        assert.ok(head - cab.side >= 0.4 * tall, `${who}: its top two fifths show over the car's side (${((head - cab.side) / tall).toFixed(2)})`);
        assert.ok(f.y >= 0.25 && f.y <= cab.bench, `${who}: feet in the car, at ${f.y}`);
        if (upright) assert.ok(f.scale >= 0.7 && f.scale <= 1, `${who}: not a doll (${f.scale})`);
        else assert.equal(f.scale, round, who);
        if (round === 0.62 && f.y < cab.bench - 1e-9 && !upright) sunk[id]++;
      }
      seen++;
    }
  }
  // The house's sixty and a hundred in each of the three art universes (more as the cast grows).
  assert.ok(seen >= 60 + 3 * 100, "pilot models seated: " + seen);
  // The house's models are the tallest for their car: many of them sit low under the glide car's roof.
  assert.ok(sunk.rocketsheep > 10, JSON.stringify(sunk));
});
