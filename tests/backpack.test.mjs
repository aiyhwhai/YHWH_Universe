import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, flightMove, approach, clamp } from "../src/motion.js";
import { match, tennisStep } from "../src/tennis.js";
import { routes, direction } from "../src/routes.js";
const idle = { x: 0, z: 0, lift: 0 };
const h = 1 / 120;
test("The pack lifts gradually, holds altitude, brakes and settles on the selected landing spot", () => {
  const p = { x: 0, y: 0, z: 0 },
    m = fresh();
  flightMove(m, p, h, idle);
  assert(p.y > 0 && p.y < 0.01);
  for (let i = 0; i < 300; i++) flightMove(m, p, h, idle);
  assert(Math.abs(p.y - 6) < 0.01);
  for (let i = 0; i < 80; i++)
    flightMove(m, p, h, { ...idle, x: 1, fast: true });
  assert(m.vx > 18 && m.cool > 0);
  for (let i = 0; i < 250; i++) flightMove(m, p, h, idle);
  assert(Math.abs(m.vx) < 0.05);
  let landed = false;
  for (let i = 0; i < 750; i++) {
    const before = { ...p };
    landed = approach(m, p, { x: -5, z: 2, clearance: 14 }, h);
    assert(Math.hypot(p.x - before.x, p.z - before.z, p.y - before.y) < 0.2);
    if (landed) break;
  }
  assert(landed && p.y === 0 && Math.hypot(p.x + 5, p.z - 2) < 0.07);
});
test("The flight boundary removes outward velocity", () => {
  const p = { x: 75, z: 0, y: 6 },
    m = fresh();
  flightMove(m, p, h, { ...idle, x: 1 });
  assert.equal(p.x, 75);
  assert.equal(m.vx, 0);
});
for (const route of Object.values(routes))
  test(route.name + " can be flown inside the time limit", () => {
    const p = { x: 0, z: 3, y: 15 },
      m = fresh();
    m.altitude = 15;
    let time = 0;
    for (const point of route.points) {
      const [x, z, y] = point;
      assert(direction(p, point).includes("m"));
      while (
        Math.hypot(p.x - x, p.y - y, p.z - z) >= 2.65 &&
        time < route.limit
      ) {
        flightMove(m, p, h, {
          x: clamp((x - p.x) / 4, -1, 1),
          z: clamp((z - p.z) / 4, -1, 1),
          lift: clamp(y - m.altitude, -1, 1),
          floor: 13.2,
        });
        time += h;
      }
    }
    assert(time < route.limit);
  });
for (const skilled of [true, false])
  test(
    skilled
      ? "Sky Tennis rewards positioning and timed returns"
      : "Missing returns gives Sunny the match",
    () => {
      const s = match();
      let end = false,
        bounces = 0;
      for (let i = 0; i < 24000; i++) {
        const b = s.ball;
        const target = s.incoming ? b.x + (b.vx * (5.8 - b.z)) / b.vz : 0;
        const event = tennisStep(
          s,
          h,
          skilled ? Math.sign(target - s.x) : 0,
          s.phase === "serve" || (skilled && s.incoming && b.z > 4.5),
        );
        if (event === "bounce") bounces++;
        if (s.phase === "play" && Math.abs(b.z) < 0.06) assert(b.y > 1.14);
        if (event === "finish") {
          end = true;
          break;
        }
      }
      assert(end && bounces >= 5);
      assert.equal(skilled ? s.score : s.opponent, 5);
      assert(skilled ? s.longest > 2 : s.score === 0);
    },
  );
