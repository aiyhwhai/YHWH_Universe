import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  calendar,
  garage,
  fleet,
  buy,
  equip,
  upgradePart,
  handling,
  flightSetup,
  activeSpec,
  stars,
  buildSpec,
  unlocked,
} from "../src/paddock.js";
import { newRun, stepRun, settleRace } from "../src/velocity.js";
import { inventory } from "../src/progression.js";
import { reading, validHeat } from "../src/heats.js";
import { decodeParts } from "../src/atelier.js";
import { poolList, candles, poolFlows } from "../src/tape.js";
import { mint } from "../src/rules.js";

test("A pre-garage save keeps its credits and gets both starters", () => {
  const b = inventory({ credits: 3 });
  assert.equal(b.credits, 3);
  assert.deepEqual(b.garage.active, [0, 6]);
  assert(
    !buy(b, 2) &&
      !equip(b, 2) &&
      !upgradePart(b, 2, 1) &&
      !upgradePart(b, 0, 3),
  );
  assert.equal(b.credits, 3);
  assert.deepEqual(Object.keys(b.garage.cars), ["merino", "skip"]);
});
test("Restore a validated build, preserve separate active vehicles and reject repeat charges", () => {
  const b = inventory({ credits: 200 });
  assert(buy(b, 1) && buy(b, 8) && !buy(b, 8));
  for (let i = 0; i < 3; i++) assert(upgradePart(b, 8, 1));
  assert(!upgradePart(b, 8, 1));
  assert.equal(b.credits, 35);
  const car = activeSpec(b.garage, true);
  car.look[0] = 2;
  car.tune[0] = -4;
  car.number = 88;
  car.accent = "#ed5544";
  const backup = JSON.parse(JSON.stringify(b));
  const g = inventory(backup).garage;
  assert.deepEqual(g.active, [1, 8]);
  assert(g.flight);
  assert.deepEqual(activeSpec(g, true), car);
  backup.garage.active = [7, 0];
  Object.assign(backup.garage.cars.manta, {
    paint: "<b>",
    rank: [9],
    tune: [45],
    look: [-1],
  });
  const cleaned = inventory(backup).garage;
  assert.deepEqual(cleaned.active, [0, 6]);
  assert.equal(cleaned.cars.manta.rank[0], 0);
  assert.equal(cleaned.cars.manta.paint, fleet[8].paint);
  assert.equal(cleaned.cars.manta.tune[0], 0);
});
test("Every part and slider changes the handling for all 11 models, without negative performance", () => {
  for (const v of fleet) {
    const spec = buildSpec(v.id),
      initial = handling(spec);
    for (const field of ["rank", "tune"])
      for (let i = 0; i < 6; i++) {
        const upgraded = buildSpec(v.id);
        upgraded[field][i] = 3;
        assert.notDeepEqual(handling(upgraded), initial);
        if (v.ship)
          assert.notDeepEqual(flightSetup(upgraded), flightSetup(spec));
      }
    for (let bits = 0; bits < 64; bits++) {
      spec.tune = spec.tune.map((_, j) => (bits & (1 << j) ? 5 : -5));
      const { bias, ...h } = handling(spec);
      assert(Object.values(h).every((x) => Number.isFinite(x) && x > 0));
    }
  }
});
test("Six stars qualify for the right final only", () => {
  const g = garage();
  assert(!newRun(g, 4));
  g.records[0].medal = 3;
  g.records[1].medal = 3;
  assert.equal(stars(g, false), 6);
  assert(unlocked(g, calendar[4]) && !unlocked(g, calendar[9]));
});
for (const e of calendar)
  test(
    e.name + " completes with the starter, valid finish packet and one payout",
    () => {
      const g = garage();
      if (e.type === "Final") {
        g.records[e.id - 3].medal = 3;
        g.records[e.id - 2].medal = 3;
      }
      const s = newRun(g, e.id);
      assert(!settleRace(g, s));
      assert(s.road.at(0).p.distanceTo(s.road.at(s.road.length).p) < 0.00001);
      for (let tick = 0; tick < 12000 && !s.finished; tick++) {
        stepRun(s, 1 / 40, {
          gas: true,
          boost: s.charge > 0.24,
          turn: s.road.bend(s.distance + 14) * 45 - s.lane * 0.2,
        });
        assert(
          Number.isFinite(s.distance) &&
            s.charge >= 0 &&
            s.charge <= 1 &&
            Math.abs(s.lane) < s.road.width,
        );
      }
      assert(s.finished);
      assert.equal(s.splits.length, e.laps);
      const h = reading(
        [0, +e.ship, 5 + e.id, 0, 18],
        s,
        { x: s.lane, y: s.car.id, z: s.speed },
        s.turn,
      );
      assert(validHeat(h));
      assert.equal(h[12], 1);
      h[9] = e.ship ? 1 : 7;
      assert(!validHeat(h));
      const payout = settleRace(g, s);
      assert(
        payout.credits > 0 &&
          payout.medal > 0 &&
          g.records[e.id].ms === Math.round(s.time * 1000),
      );
      assert(!settleRace(g, s));
      assert.equal(g.records[e.id].runs, 1);
    },
  );
test("Live drivers cannot advance a solo cup or duplicate a finish award", () => {
  const g = garage(),
    r = newRun(g, 0, true);
  assert.equal(r.rivals.length, 0);
  r.distance = r.road.length;
  r.time = 35;
  r.finished = true;
  assert.equal(settleRace(g, r).medal, 0);
  assert.equal(g.records[0].runs, 0);
  assert(!settleRace(g, r));
});
test("Late boost starts and drift banks are distinct actions", () => {
  const g = garage(),
    s = newRun(g, 2);
  stepRun(s, 2.77, { gas: true });
  stepRun(s, 0.4, { gas: true, boost: true });
  assert(s.launch && s.speed > 13);
  stepRun(s, 0.4, { gas: true, boost: true });
  stepRun(s, 0.55, { gas: true, turn: 1, drift: true });
  stepRun(s, 0.01, { gas: true });
  assert(s.score > 0);
});
test("All thirteen Blender packs contain finite indexed triangles and distinct names", () => {
  const names = new Set();
  const paths = fs.readdirSync("assets").filter((p) => p.endsWith(".glb"));
  assert.equal(paths.length, 13);
  for (const path of paths) {
    const f = fs.readFileSync("assets/" + path),
      models = decodeParts(
        f.buffer.slice(f.byteOffset, f.byteOffset + f.length),
      );
    for (const [key, geo] of models) {
      assert(!names.has(key), key);
      names.add(key);
      const p = geo.attributes.position;
      assert(
        geo.index.count > 0 &&
          geo.index.count % 3 === 0 &&
          geo.index.array.every((v) => v < p.count),
      );
      for (let j = 0; j < p.count; j++)
        assert(Number.isFinite(p.getX(j) + p.getY(j) + p.getZ(j)));
    }
  }
  for (const v of fleet)
    for (const prefix of ["Shell", "Glass"]) assert(names.has(prefix + v.id));
  for (const k of ["SkyTruss", "Fan3", "Bourse", "RamMascot"])
    assert(names.has(k));
});
test("WallSheep rejects other mints, invalid addresses, duplicate pools and impossible candles", () => {
  const a = {
    chainId: "solana",
    priceUsd: "0.02",
    pairAddress: mint,
    liquidity: { usd: 200 },
    baseToken: { address: mint },
  };
  const b = {
    ...a,
    pairAddress: "So11111111111111111111111111111111111111112",
    liquidity: { usd: 990 },
  };
  assert.deepEqual(
    poolList([
      { ...a, chainId: "eth" },
      a,
      b,
      b,
      { ...a, pairAddress: "<b>" },
      { ...a, baseToken: {} },
    ]),
    [b, a],
  );
  const good = [1670000000, 1, 2, 0.8, 1.2, 110];
  assert.deepEqual(
    candles({
      data: {
        attributes: {
          ohlcv_list: [[1, 2, 3, 4, 5, 6], good, {}, [1, 2, 3, 1, 2, -1]],
        },
      },
    }),
    [good],
  );
});

test("Exchange shows verified activity when no candles arrive", () => {
  const flows = poolFlows({
    txns: {
      m5: { buys: 0, sells: 0 },
      h1: { buys: 3, sells: 1 },
      h6: { buys: -1, sells: 4 },
      h24: { buys: "9", sells: 3 },
    },
  });
  assert.deepEqual(
    flows.map((row) => row.ratio),
    [0, 0.75],
  );
  assert.deepEqual(poolFlows({}), []);
});
