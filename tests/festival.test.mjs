import { test } from "node:test";
import assert from "node:assert/strict";
import {
  events,
  entry,
  stepEvent,
  startEvent,
  medals,
  riding,
  lineAt,
} from "../src/festival.js";
import { worlds, arrival } from "../src/space.js";
import { portGames } from "../src/galaxy.js";
import {
  gear,
  upgrade,
  acquire,
  stats,
  inventory,
} from "../src/progression.js";
import { quests, redeem } from "../src/quests.js";
import { choice } from "../src/leagues.js";
import { bonuses, stepCounter } from "../src/activity.js";

test("five new worlds each have their own distinct gate and collectible", () => {
  for (const event of events) {
    assert.equal(worlds[event.host].type, event.id);
    assert.equal(portGames(event.host)[0].link, entry(event));
    const a = arrival(event.host);
    for (const w of worlds)
      if (w.name !== a.name) assert.ok(Math.hypot(w.x - a.x, w.z - a.z) > 37);
  }
});
for (const { id, levels } of events) {
  if (!levels) continue;
  for (let stage = 0; stage < 3; stage++) {
    test(
      id +
        " " +
        (stage + 1) +
        " is winnable with beginner gear and regular inputs",
      () => {
        const before = new Set(stage ? [id + (stage - 1)] : []);
        assert.deepEqual(choice("start-" + id + "-" + stage, before), [
          id,
          stage,
        ]);
        if (stage) assert.ok(!choice("start-" + id + "-" + stage, new Set()));
        const s = startEvent(id, stage, 37);
        for (let i = 0; i < 120 * 90 && !s.ended; i++) {
          let u = 0,
            v = 0,
            jump = false,
            note = -1;
          if (riding(id)) {
            const next = s.lines[s.next];
            const lane =
              id === "surf"
                ? lineAt(id, s.d + s.speed * 0.18, stage)
                : next?.lane || 0;
            u = (lane - s.x) * 0.82;
            jump = !!next?.hazard && s.y === 0 && next.d - s.d < 0.39 * s.speed;
          } else if (id === "pulse") {
            u = s.star.x - s.x;
            v = s.star.z - s.z;
            jump = s.waves.some(
              (w) =>
                !w.hit &&
                Math.abs(w.r - Math.hypot(s.x - w.x, s.z - w.z)) < 1.6,
            );
          } else if (!s.listen && i % 60 === 0) note = s.phrase[s.index];
          stepEvent(s, 1 / 120, { u, v, jump, note });
        }
        assert(
          s.cleared,
          "score " + s.score + " hearts " + s.life + " / " + s.goal,
        );
        assert(medals(s) >= 1);
        assert.equal(stepEvent(s, 1 / 120), "finish");
      },
    );
  }
}
test("wrong notes replay the phrase and end after three mistakes", () => {
  const s = startEvent("bloom", 0);
  for (let i = 0; i < 4200 && !s.ended; i++)
    stepEvent(s, 1 / 120, { note: (s.phrase[0] + 1) % 4 });
  assert(s.ended && !s.cleared);
  assert.equal(s.score, 0);
  assert.equal(s.life, 0);
});
test("jumping over a hazard earns a gate, ground collisions consume one heart", () => {
  for (const jump of [false, true]) {
    const s = startEvent("snow", 0);
    s.delay = 0;
    s.next = 2;
    const l = s.lines[s.next];
    s.x = l.lane;
    s.d = l.d - 5;
    s.speed = 16;
    for (let i = 0; i < 60; i++)
      stepEvent(s, 1 / 120, { jump: jump && i === 0 });
    assert.equal(s.life, jump ? 3 : 2);
    assert.equal(s.score, Number(jump));
  }
});
test("upgraded boards and shields only help equipped pilots, including after reload", () => {
  const b = inventory({ parts: [50, 50] });
  for (const [id, key] of [
    [7, "Carve"],
    [8, "Balance"],
    [9, "Echo"],
    [10, "Guard"],
    [13, "Spring"],
  ]) {
    assert(!upgrade(b, id));
    assert(acquire(b, 0, id));
    const n = stats(b, 0)[key];
    assert(n > 0);
    assert(upgrade(b, id));
    assert(upgrade(b, id));
    assert(!upgrade(b, id));
    assert.equal(stats(inventory(b), 0)[key], n + 2);
    assert.equal(stats(b, 1)[key], 0);
  }
  const old = inventory({ owned: [6], pilots: [{ slots: { Tool: 6 } }] });
  assert.equal(old.ranks[6], 1);
  assert.equal(old.pilots[0].slots.Tool, 6);
});
test("all eight new missions can be claimed once without invalidating the old voyage", () => {
  const done = new Set(),
    bag = inventory();
  for (let i = 0; i < 11; i++) done.add("port" + i);
  assert(redeem("voyage", done, bag, 0));
  for (const e of events) {
    done.add("host" + events.indexOf(e));
    done.add("port" + e.host);
    done.add("moon" + e.host);
    for (let k = 0; k < 3; k++) done.add(e.id + k);
  }
  for (let i = 0; i < 6; i++) done.add("chapter" + i);
  for (const id of [
    "hosts",
    "outerport",
    "outermoon",
    "peak",
    "snow",
    "surf",
    "bloom",
    "pulse",
  ]) {
    assert(redeem(id, done, bag, 0));
    assert(!redeem(id, done, bag, 0));
  }
  assert.equal(quests(done, bag).length, 22);
});
test("motion sensor requires sustained steps, filters duplicate peaks and caps bonuses", () => {
  const tick = stepCounter();
  const sample = (z, t) => tick({ x: 0, y: 0, z }, t);
  assert.equal(tick(null, 0), undefined);
  assert.equal(sample(9.81, 0), 0);
  for (let i = 1; i <= 5; i++) {
    const n = sample(13, i * 525);
    assert.equal(n, i < 3 ? 0 : i);
    sample(9.1, i * 525 + 60);
    assert.equal(sample(12.7, i * 525 + 80), n);
    sample(9.2, i * 525 + 120);
  }
  assert.deepEqual(bonuses(0), {});
  assert.equal(bonuses(500).Tennis, 1);
  assert.deepEqual(bonuses(5000), bonuses(999999));
});

test("an upgraded snowboard cannot score by passing around the edge of a red bar", () => {
  const s = startEvent("snow", 0, 1, { Carve: 4 });
  s.delay = 0;
  s.next = 2;
  const line = s.lines[2];
  s.x = line.lane + 2.2;
  s.d = line.d - 0.01;
  s.speed = 16;
  stepEvent(s, 1 / 120);
  assert.equal(s.score, 0);
  assert.equal(s.life, 3);
});
test("a missed final gate cannot clear an unfinished event or earn a medal", () => {
  const s = startEvent("surf", 1);
  s.delay = 0;
  s.d = s.end - 0.01;
  s.next = s.lines.length;
  s.speed = 16;
  s.score = s.goal - 1;
  assert.equal(stepEvent(s, 1 / 120), "finish");
  assert.equal(medals(s), 0);
});
test("every purchasable or craftable item improves its main trait and can be removed", () => {
  const bag = inventory({ credits: 10000, parts: [1000, 1000] });
  for (const [id, g] of gear.entries()) {
    const key = Object.keys(g.buff)[0],
      n = stats(bag, 0)[key];
    assert(acquire(bag, 0, id));
    assert(upgrade(bag, id));
    assert.equal(stats(bag, 0)[key], n + g.buff[key] + 1);
    assert(acquire(bag, 0, id));
    assert.equal(stats(bag, 0)[key], n);
  }
});
