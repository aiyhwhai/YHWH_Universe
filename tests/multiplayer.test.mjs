import { test } from "node:test";
import assert from "node:assert/strict";
import { friendly, friendlyStep, packet } from "../src/friendly.js";
import { alias, validGuest } from "../src/room.js";
import { intercept } from "../src/tennis.js";
import { fresh, groundMove, boomRange } from "../src/motion.js";
const sample = {
  id: "a".repeat(24),
  seq: 1,
  p: 2,
  age: 1,
  zone: 0,
  x: 0,
  y: 0,
  z: 5,
  yaw: 3.14,
  lean: 0,
  trail: 1,
  pose: 0,
};

test("The roster excludes stale or malformed players before touching the scene", () => {
  assert.ok(validGuest(sample));
  assert.match(alias(sample), / AAA$/);
  for (const bad of [
    { id: "<script>" },
    { zone: -1 },
    { x: NaN },
    { trail: 3 },
    { age: 11600 },
    { y: Infinity },
    { p: 20 },
    { seq: -2 },
  ]) {
    assert.equal(validGuest({ ...sample, ...bad }), false, JSON.stringify(bad));
  }
});

for (const winner of [0, 1])
  test(
    "Ordered friendly shot exchange with latency, skipped packets and duplicate delivery, winner " +
      winner,
    () => {
      const states = [0, 1].map((i) => friendly(sample, !!i)),
        queues = [[], []],
        ended = [];
      for (let j = 0; j < 120 * 120; j++) {
        for (let i = 0; i < 2; i++) {
          const s = states[i],
            d = s.duel,
            a = queues[i],
            goal = s.incoming ? intercept(s, s.z) : 0;
          if (j % 29 === 0 && j % 145 !== 0)
            queues[1 - i].push({
              arrive: j + 52 + i * 22,
              p: structuredClone(packet(s)),
            });
          if (a.length && a[0].arrive <= j) d.remote = a.shift().p;
          if (ended[i]) continue;
          const axis = Math.max(-1, Math.min(1, (goal - s.x) * 4)),
            swing =
              s.phase === "serve" ||
              (i === winner && s.incoming && s.ball.z > s.z - 1);
          const ev = friendlyStep(s, 1 / 120, i === winner ? axis : 0, swing, {
            held: i === winner && s.incoming && s.ball.z > 2.65,
          });
          if (ev === "finish" || ev === "timeout") ended[i] = ev;
        }
        if (ended[0] && ended[1]) break;
      }
      assert.deepEqual(ended, ["finish", "finish"]);
      assert.equal(states[0].duel.n, states[1].duel.n);
      assert.equal(states[winner].score, 3);
      assert.equal(states[1 - winner].opponent, 3);
      assert.equal(states[winner].opponent, states[1 - winner].score);
      assert.ok(states[winner].longest > 1);
    },
  );

test("Idle opponent cannot hold a friendly match open indefinitely", () => {
  const s = friendly(sample, true);
  s.time = 56;
  assert.equal(friendlyStep(s, 1 / 60, 0, false, {}), "timeout");
});
test("Jet jump has one charge per landing, honours the movement mode and works at different frame rates", () => {
  const heights = [];
  for (const hz of [60, 90, 120, 144]) {
    for (const jet of [true, false]) {
      const m = fresh(),
        p = { x: 0, y: 0, z: 0 };
      let top = 0,
        landed = 0,
        triggers = 0;
      for (let i = 0; i < hz * 2; i++) {
        if (
          i === 0 ||
          i === Math.round(hz * 0.31) ||
          (i === Math.round(hz * 0.53) && jet)
        )
          m.buffer = 0.17;
        const e = groundMove(
          m,
          p,
          1 / hz,
          { x: 0, z: 0, held: true, jet },
          () => true,
        );
        top = Math.max(top, p.y);
        if (e.pulse) triggers++;
        if (e.land) landed++;
      }
      assert.equal(triggers, Number(jet));
      assert.equal(landed, 1);
      assert.equal(p.y, 0);
      assert.equal(m.packReady, true);
      if (jet) {
        assert.ok(top > 3);
        heights.push(top);
      } else assert.ok(top < 2);
    }
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) < 0.05);
});
test("Character slides around a glancing collision without penetrating a wall or gaining speed", () => {
  const p = { x: -1, y: 0, z: 1.04 },
    m = fresh();
  const canWalk = (x, z) => Math.hypot(x, z) >= 1.42;
  for (let j = 0; j < 52; j++) {
    groundMove(m, p, 1 / 90, { x: 1, z: 0, obstacles: [[0, 0, 1]] }, canWalk);
    assert.ok(canWalk(p.x, p.z));
    assert.ok(Math.hypot(m.vx, m.vz) <= 6.25);
  }
  assert.ok(p.x > 1.8);
});
test("Camera clears candy and large towers behind the player and ignores scenery in front", () => {
  assert.ok(boomRange(0, 0, 0, 1, 7, [[0.1, 5, 0.22]]) < 4);
  assert.ok(boomRange(0, 0, 0, 1, 7, [[0, 5, 1.9]]) < 3);
  assert.equal(
    boomRange(0, 0, 0, 1, 7, [
      [0.1, -3, 1.5],
      [0, 2, 0.64],
    ]),
    7,
  );
});
