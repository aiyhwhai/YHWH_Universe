import { test } from "node:test";
import assert from "node:assert/strict";
import {
  match,
  points,
  tennisStep,
  gameOver,
  intercept,
} from "../src/tennis.js";
import { startRace, raceStep, length } from "../src/aurora.js";
import { useCandy, tickCandy, collect } from "../src/candy-race.js";
import { bank, roll, hoops, crossed, bearing } from "../src/aerobatics.js";
import {
  orbitAt,
  cameraClearance,
  nearestMoon,
  approachVelocity,
  worlds,
  extent,
  avoidBody,
  bodies,
} from "../src/space.js";
import { allowed } from "../src/rules.js";
import { flightMove, fresh } from "../src/motion.js";
const h = 1 / 120;
test("Sky Cup uses advantage, deuce and a two-point margin", () => {
  assert.deepEqual(points(match(1, 2, 1)), [30, 15]);
  assert.deepEqual(points(match(2, 4, 4)), ["40", "40"]);
  assert.deepEqual(points(match(3, 5, 4)), ["AD", "40"]);
  assert(!gameOver(match(3, 5, 4)));
  assert(gameOver(match(3, 6, 4)));
  assert(match(1, 1, 1).cpuServe);
  assert(!match(1, 3, 1).cpuServe);
});
test("Second tap at the apex accelerates a legal cross-court serve", () => {
  function launch(perfect) {
    const s = match(1);
    assert.equal(tennisStep(s, h, 0, true), "toss");
    for (let i = 0; i < 80 && s.phase === "toss"; i++)
      tennisStep(s, h, 0, perfect && i === 45);
    assert.equal(s.phase, "play");
    assert(s.landZ < 0 && s.landZ > -3.58 && s.landX < 0);
    return s;
  }
  const a = launch(true),
    b = launch(false);
  assert.equal(a.perfect, 1);
  assert.equal(b.perfect, 0);
  assert(a.ball.vz < b.ball.vz);
});
test("Full court footwork, a volley before the bounce and a short drop", () => {
  const s = match();
  tennisStep(s, h, 0, true);
  for (let i = 0; i < 105; i++) tennisStep(s, h, 0, false, { spin: -1 });
  assert(s.z < 4);
  Object.assign(s, {
    rally: 2,
    incoming: true,
    ball: { x: s.x, y: 1.55, z: s.z - 0.5, vx: 0, vy: -1, vz: 6 },
    gravity: 12,
    curve: 0,
  });
  assert.equal(tennisStep(s, h, 0, true), "hit");
  assert.equal(s.volleys, 1);
  assert.equal(s.shot, "Volley");
  Object.assign(s, {
    rally: 4,
    incoming: true,
    bounces: 1,
    ball: { x: s.x + 0.7, y: 0.78, z: s.z - 0.52, vx: 0, vy: 1, vz: 6 },
  });
  assert.equal(tennisStep(s, h, 0, true, { slice: true, spin: 1 }), "hit");
  assert.equal(s.shot, "Drop");
  assert(Math.abs(s.landZ) < 2);
});
for (let stage = 1; stage <= 3; stage++)
  test("Both pilots can win Sky Cup round " + stage, () => {
    for (const chase of [true, false]) {
      const s = match(stage);
      for (let i = 0; i < 30000; i++) {
        const x = s.incoming ? intercept(s, s.z) : 0;
        const axis = chase ? Math.max(-1, Math.min(1, (x - s.x) * 4)) : 0;
        const swing =
          s.phase === "serve" || (chase && s.incoming && s.ball.z > s.z - 1);
        const ev = tennisStep(s, h, axis, swing, {
          held: chase && s.incoming && s.ball.z > 2.65,
        });
        if (ev === "finish") break;
      }
      assert(gameOver(s));
      assert.equal(
        s.score > s.opponent,
        chase,
        JSON.stringify([s.score, s.opponent, s.longest]),
      );
    }
  });
test("Each sky gate detects crossings in either direction and rejects misses", () => {
  for (const g of hoops) {
    const a = { x: g.x - 4 * g.nx, y: g.y, z: g.z - 4 * g.nz },
      b = { x: g.x + 4 * g.nx, y: g.y, z: g.z + 4 * g.nz };
    assert(crossed(a, b, g));
    assert(crossed(b, a, g));
    assert(!crossed({ ...a, y: a.y + 4 }, { ...b, y: b.y + 4 }, g));
    assert(bearing(a, g, 0).includes("4 m"));
  }
});
test("A roll needs clearance, has lateral thrust and a cooldown. Braking cancels cruise", () => {
  const m = fresh(),
    p = { x: 0, y: 8, z: 0 };
  assert(!roll(m, 1, 1));
  assert(roll(m, -1, p.y));
  for (let i = 0; i < 85; i++) {
    bank(m, 0, h);
    flightMove(m, p, h, { x: 0, z: -1, lift: 0, space: true });
  }
  assert(p.x < -2);
  assert(!roll(m, -1, p.y));
  m.cruise = true;
  for (let i = 0; i < 51; i++)
    flightMove(m, p, h, { x: 0, z: 0, lift: 0, space: true, brake: true });
  assert(!m.cruise);
  assert(Math.hypot(m.vx, m.vz) < 0.14);
});
test("All orbital outposts have reachable, walkable landing zones. Planet surfaces reject inward travel", () => {
  for (const w of worlds) {
    const p = { x: 0, y: 18, z: 5 },
      m = fresh();
    m.altitude = 18;
    for (let i = 0; i < 3600; i++) {
      const { x, z, d } = approachVelocity(w, p, 0);
      if (d < 3.12) break;
      flightMove(m, p, h, { x, z, lift: 0, space: true, fast: d > 42 });
    }
    assert(Math.hypot(p.x - w.x, p.z - w.z) < 3.12);
    assert(allowed(p.x, p.z, 0, []));
    assert(allowed(w.x, w.z - 4, 0, []));
  }
  for (const [x, y, z, r] of bodies) {
    const p = { x: x + r, y, z },
      m = { vx: -8, vy: 0, vz: 0 };
    avoidBody(p, m);
    assert(p.x >= x + r + 2 && m.vx === 0);
    assert(p.x <= extent);
  }
});
const racers = (stage = 0) => {
  const r = startRace({ Speed: 5, Boost: 5, Life: 5 }, "god", stage);
  r.delay = 0;
  return r;
};
for (const defense of ["Bubble", "Sidestep", "Hit"])
  test("Rival throws Taffy · " + defense, () => {
    const r = racers(),
      p = r.rivals[0];
    p.item = "Taffy";
    r.distance = 40;
    p.lane = 0;
    for (const o of r.rivals) if (o !== p) o.distance = 0;
    assert(useCandy(r, p));
    for (let i = 0; i < 180; i++) {
      if (i === 65) {
        assert(r.warning);
        if (defense === "Bubble") {
          r.item = defense;
          useCandy(r);
        }
        if (defense === "Sidestep") r.lane = 5;
      }
      tickCandy(r, h);
    }
    assert.equal(p.hits, defense === "Hit" ? 1 : 0);
    assert.equal(!!r.sticky, defense === "Hit");
    assert.equal(r.treats.length, 0);
  });
test("Collect once per gate, spend a Comet, hit with Sorbet, keep a held item through Nova", () => {
  const r = racers();
  r.item = "";
  r.distance = 83;
  r.lane = 2;
  collect(r, r, 81, length, 0);
  assert.equal(r.item, "Taffy");
  collect(r, r, 81, length, 0);
  assert.equal(r.pickups, 1);
  r.item = "Comet";
  r.sticky = 1;
  assert(useCandy(r));
  assert(!r.sticky && r.boost > 1);
  r.item = "Sorbet";
  assert(useCandy(r));
  Object.assign(r.rivals[0], { distance: 81.4, lane: 2 });
  tickCandy(r, h);
  assert(r.rivals[0].sticky);
  r.stars = 3;
  r.item = "Bubble";
  r.rivals[1].distance = 121;
  r.rivals[1].lane = 1;
  assert(useCandy(r));
  assert.equal(r.item, "Bubble");
  assert(!r.stars);
  for (let i = 0; i < 60; i++) tickCandy(r, h);
  assert(r.rivals[1].sticky > 0);
});
test("Pulse class increases the player's speed and rival pace", () => {
  const a = racers(),
    b = racers(1);
  for (let i = 0; i < 90; i++)
    for (const r of [a, b]) raceStep(r, h, 0, false, false);
  assert(b.speed > a.speed * 1.12);
  assert(b.rivals[0].speed > a.rivals[0].speed * 1.12);
});
test("Moon signals stay within flight range throughout the orbit, including behind Jupiter", () => {
  const initial = orbitAt(0);
  for (let t = 0; t < 720; t += 0.75) {
    const sky = orbitAt(t),
      done = new Set();
    for (const {
      moon,
      center: [x, y, z, r],
    } of sky) {
      assert(Math.max(Math.abs(moon.x), Math.abs(moon.z)) < extent - 5);
      assert(moon.y > 15 && moon.y < 140);
      assert(Math.hypot(moon.x - x, moon.y - y, moon.z - z) > r + 6);
      assert.equal(nearestMoon(sky, moon, done), moon);
      done.add("moon" + moon.index);
      assert.notEqual(nearestMoon(sky, moon, done), moon);
      if (t === 30)
        assert.notDeepEqual(initial[moon.index].center, [x, y, z, r]);
    }
    assert.equal(nearestMoon(sky, worlds[0], done), null);
  }
});
test("A moving planet pushes back the pilot and clips the camera before it cuts through the surface", () => {
  for (const t of [0, 51, 135]) {
    const centers = orbitAt(t).map((o) => o.center);
    for (const [x, y, z, r] of centers) {
      const p = { x, y, z: z - r },
        c = { x, y, z: z - r + 8 };
      const m = fresh();
      m.vz = 9;
      avoidBody(p, m, centers);
      assert.equal(m.vz, 0);
      assert(p.z <= z - r - 4);
      cameraClearance(p, c, centers);
      assert(c.z < z - r && c.z > p.z + 3);
      const open = { x: p.x, y: p.y, z: p.z - 8 };
      cameraClearance(p, open, centers);
      assert.equal(open.z, p.z - 8);
    }
  }
});
test("Outpost walls block walking while their entrances stay open", () => {
  for (const { x, z } of worlds) {
    assert(allowed(x, z + 16.3, 0, []));
    assert(
      !allowed(
        x + 16.3 * Math.sin(Math.PI / 7),
        z + 16.3 * Math.cos(Math.PI / 7),
        0,
        [],
      ),
    );
    assert(!allowed(x, z + 18, 0, []));
  }
});
