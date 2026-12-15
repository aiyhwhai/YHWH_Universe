import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeParts } from "../src/atelier.js";
import { match, serveAim } from "../src/tennis.js";
import { raceStep, startRace } from "../src/aurora.js";
import { fresh, groundMove, rescue } from "../src/motion.js";
import {
  validHeat,
  reading,
  events,
  line,
  compareHeats,
  joinable,
  sameHeat,
} from "../src/heats.js";
const dt = 1 / 120;
test("New Blender courts, towers and sports equipment have bounded detail levels", () => {
  const packs = {
    stardust:
      "OrbitStar CometPin LaunchPod TourGrip TourBall RegattaCup DeltaJet MachPylon PearlLongboard FrostCarver CoralBuoy Slidefin SundialMask Chorus Waylight",
    centrecourt: "Fan0 Fan1 Fan2 Fan3 TerraceSeat Parasol Sideline MediaBox",
    bourse: "Bourse OrbitExchange BubbleLaunch SunriseVault MeteorHall",
  };
  let bytes = 0;
  for (const [name, list] of Object.entries(packs)) {
    const buf = readFileSync("assets/" + name + ".glb");
    bytes += buf.byteLength;
    const parts = decodeParts(
      buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    );
    for (const id of list.split(" ")) {
      const near = parts.get(id),
        far = parts.get(id + "_far");
      assert.ok(near && far && near.index.count > far.index.count, id);
      for (const g of [near, far]) {
        const { position, normal, color } = g.attributes;
        assert.ok(
          Number.isFinite(g.boundingSphere.radius) &&
            g.boundingSphere.radius > 0,
          id,
        );
        assert.equal(normal.count, position.count);
        assert.equal(color.count, position.count);
        assert.ok(
          g.index.array.every((i) => i < position.count),
          id,
        );
        assert.equal(g.index.count % 3, 0);
      }
    }
  }
  assert.ok(bytes < 1.3 * 1024 * 1024);
});
test("A step off a ledge drops, flips once and recovers at plaza and cloud heights", () => {
  for (const surface of [0, 42])
    for (const step of [dt, 1 / 30]) {
      const m = fresh(),
        p = { x: 1, y: surface, z: 0 };
      for (let i = 0; i < 36 && !m.dive; i++)
        groundMove(
          m,
          p,
          step,
          { x: 1, z: 0, held: true, support: () => false, surface },
          () => true,
        );
      assert.ok(m.dive && !m.ground && !m.ignited);
      let fired = 0,
        lowest = 0,
        result;
      for (let i = 0; i < 240 && !result?.clear; i++) {
        result = rescue(m, p, step, surface);
        if (result.ignition) fired++;
        lowest = Math.min(lowest, p.y - surface);
      }
      assert.ok(result.clear && lowest < -1.8 && lowest > -5);
      assert.equal(fired, 1);
      assert.equal(result.flip, -2 * Math.PI);
      assert.ok(p.x > 1 && m.vy > 0);
    }
});
test("The launch bonus requires a fresh last-beat tap and releases on brake", () => {
  for (const [delay, brake, charged] of [
    [0.34, false, true],
    [2, false, false],
    [0.34, true, false],
  ]) {
    const r = startRace({});
    r.delay = delay;
    while (r.delay > 0) raceStep(r, dt, 0, true, brake);
    assert.equal(!!r.chargedStart, charged);
    assert.equal(r.speed > 0, charged);
  }
});
test("Serve aim stays inside the diagonal box and mirrors at odd points", () => {
  for (const axis of [-1, 0, 1]) {
    const x = serveAim(match(), axis);
    assert.ok(x < 0 && x > -3.2);
    assert.equal(x, -serveAim(match(0, 1), -axis));
  }
});
test("All activities publish comparable bounded readings and reject invalid packets", () => {
  assert.equal(events.length, 13);
  events.forEach((mode, i) => {
    const key = [i, 0, 0, 0, 1234];
    const now = reading(
      key,
      { score: 4, distance: 11, time: 2, turn: 1, w: { health: 50 }, foe: 36 },
      { x: 1, y: 2, z: 3 },
      33,
    );
    assert.ok(validHeat(now), mode);
    assert.ok(line(now));
    assert.ok(joinable({ heat: now, zone: 4, age: 30 }));
    const done = now.slice();
    done[12] = 1;
    assert.ok(sameHeat(now, done));
    assert.ok(compareHeats(done, now) < 0);
    assert.ok(!joinable({ heat: done, zone: 4, age: 1 }));
    for (const [k, v] of [
      [0, 13],
      [1, 12],
      [4, 0],
      [6, -1],
      [7, Infinity],
      [8, NaN],
      [11, 4],
      [12, 4],
      [13, 1e9],
    ]) {
      const bad = now.slice();
      bad[k] = v;
      assert.ok(!validHeat(bad));
    }
  });
});
