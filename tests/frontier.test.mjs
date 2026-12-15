import { test } from "node:test";
import assert from "node:assert/strict";
import { allowed, lands, region, mint, jupiterURL } from "../src/rules.js";
import {
  fresh,
  flightMove,
  groundMove,
  pads,
  padX,
  slalom,
} from "../src/motion.js";
import { metrics } from "../src/market.js";
test("all six districts have continuous roads and defined edges", () => {
  for (const a of lands) {
    assert.equal(region(a.x, a.z), a.name);
    for (let z = 0; z <= 25; z += 0.125)
      assert(allowed(a.x, Math.sign(a.z) * z, 0, []));
    for (let x = -23; x <= 23; x += 0.125) assert(allowed(x, a.z, 0, []));
    assert(
      !allowed(a.x, Math.sign(a.z) * (a.name === "WallSheep" ? 41 : 33), 0, []),
    );
  }
});
test("SOL to the exact mint on Jupiter and honest missing market values", () => {
  const url = new URL(jupiterURL);
  assert.equal(url.origin, "https://jup.ag");
  assert.equal(url.searchParams.get("buy"), mint);
  assert.equal(
    url.searchParams.get("sell"),
    "So11111111111111111111111111111111111111112",
  );
  const rows = Object.fromEntries(
    metrics({
      priceUsd: "0.00002",
      volume: { h24: 0 },
      txns: { h24: { buys: 0 } },
      priceChange: { h24: -2.15 },
    }),
  );
  assert.equal(rows["Price · USD"], "$0.00002");
  assert.equal(rows["Market cap"], "—");
  assert.equal(rows["Buys · 24h"], "0");
  assert.equal(rows["Change · 24h"], "-2.15%");
  assert.equal(rows["Volume · 24h"], "$0");
});
const dt = 1 / 120;
test("hold jump for height and land back on the ground", () => {
  function leap(held) {
    const m = fresh(),
      p = { x: 0, y: 0, z: 0 };
    m.buffer = 0.17;
    let high = 0;
    for (let i = 0; i < 130; i++) {
      groundMove(m, p, dt, { x: 0, z: 0, held }, () => true);
      high = Math.max(high, p.y);
    }
    assert(m.ground);
    assert.equal(p.y, 0);
    return high;
  }
  assert(leap(true) > leap(false) + 0.4);
});
test("Macaron Run is traversable including both drifting platforms", () => {
  const m = fresh(),
    p = { x: 0, y: 15, z: 20 },
    run = { time: 0 };
  for (let i = 1; i < pads.length; i++) {
    m.buffer = 0.17;
    let landed = false;
    for (let j = 0; j < 125; j++) {
      run.time += dt;
      const input = {
        x: (padX(i, run.time) - p.x) * 0.69,
        z: (pads[i].z - p.z) * 0.69,
        held: true,
      };
      const event = groundMove(m, p, dt, input, () => true, run);
      if (event.land) {
        assert.equal(event.index, i);
        landed = true;
        break;
      }
    }
    assert(landed, "missed platform " + i);
  }
});
test("boosted flight can win all ten rings, misses do not score", () => {
  const p = { x: 0, y: 17, z: 20 },
    m = fresh(),
    run = { score: 0, next: 0 };
  let t = 0;
  while (run.next < 10 && t < 20) {
    const g = slalom[run.next],
      steer = (v) => Math.max(-1, Math.min(1, v));
    flightMove(
      m,
      p,
      dt,
      { x: steer(g.x - p.x), z: steer(p.y - g.y), lift: 0, fast: true },
      run,
    );
    t += dt;
  }
  assert.equal(run.score, 10);
  assert(t < 15.16);
  const miss = { next: 0, score: 0 };
  flightMove(
    fresh(),
    { x: 7, y: 17, z: 4.001 },
    dt,
    { x: 0, z: 0, lift: 0 },
    miss,
  );
  assert.deepEqual(miss, { next: 1, score: 0 });
});
