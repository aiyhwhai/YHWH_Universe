import test from "node:test";
import assert from "node:assert/strict";
import {
  beginFlight,
  flyStep,
  gateX,
  courses,
  flightResult,
  ghostPosition,
  replay,
  rememberFlight,
} from "../src/starwing.js";
import { inventory } from "../src/progression.js";
import { companionChoice } from "../src/hangar.js";
import { quests, claimReady, missionLog } from "../src/quests.js";
import { wild } from "../src/wild.js";
import { stickAxes } from "../src/motion.js";
import { T, ball, batch, group } from "../src/models.js";

function fly(stage, fps, target = true, boost = true) {
  const s = beginFlight(stage);
  const count = Math.ceil(120 / fps);
  for (let tick = 0; !s.ended && tick < fps * 60; tick++) {
    const g = s.gates[s.next];
    const u = target ? (gateX(g, s.time + 0.15) - s.x) * 0.68 : 0;
    const v = target ? (g.y - s.y) * 0.71 : 0;
    for (let i = 0; i < count; i++)
      flyStep(s, 1 / fps / count, { u, v, boost });
  }
  assert(s.ended);
  return s;
}
for (const [id, c] of courses.entries()) {
  test(c.name + " can be flown for gold at low and high frame rates", () => {
    const runs = [15, 30, 60, 120].map((fps) => fly(id, fps));
    for (const s of runs) {
      assert.equal(s.score, c.gates.length);
      assert.equal(s.stars, 3);
      assert.equal(s.penalty, 0);
      assert.equal(s.longest, s.score);
      assert(s.time <= c.par);
      assert(Math.abs(s.time - runs[0].time) < 0.16);
      assert(s.trace.length < 2400);
      assert(s.trace.length % 3 === 0);
      assert(Math.abs(s.trace.length / 3 - 10 * s.time) <= 1.01);
    }
    assert.equal(fly(id, 60, true, false).stars, 2);
  });
}
test("Idle input misses gates and the finished simulation cannot award more", () => {
  const s = fly(1, 30, false);
  assert.equal(s.stars, 0);
  assert.equal(s.penalty, 2 * (s.gates.length - s.score));
  assert(!s.cleared);
  const saved = structuredClone(s);
  assert.equal(flyStep(s, 0.01), "finish");
  assert.deepEqual(s, saved);
});
test("Countdown, brake priority, boost recharge and steering constraints", () => {
  const s = beginFlight(1);
  flyStep(s, 0.1, { boost: true, u: 1 });
  assert.deepEqual([s.x, s.d, s.time, s.charge], [0, 0, 0, 1]);
  s.delay = 0;
  flyStep(s, 0.01, { boost: true });
  assert(s.burst > 0 && s.speed > 15);
  flyStep(s, 0.01, { boost: true, brake: true });
  assert.equal(s.burst, 0);
  for (let i = 0; i < 200; i++) flyStep(s, 0.01, { u: 7, v: -3, brake: true });
  assert(s.charge > 0 && s.speed < 10);
  assert.deepEqual([s.x, s.y], [9, -6.8]);
});
test("Course records retain the fastest clear and the highest medal separately", () => {
  const best = {};
  const finish = (stage, seconds, stars) =>
    flightResult(best, { stage, seconds, stars, cleared: stars > 0 });
  assert(!finish(0, 20, 0));
  assert(!best.wing0);
  assert(finish(0, 25, 2));
  assert(finish(0, 22, 3));
  assert(!finish(0, 29, 1));
  assert(finish(1, 27, 1));
  assert.deepEqual(best, {
    wing0: 22,
    starswing0: 3,
    wing1: 27,
    starswing1: 1,
  });
});
test("Ghost samples interpolate and storage rejects stale, truncated or corrupt runs", () => {
  const trace = [0, 0, 0, 20, 100, -200, 40, 150, 0];
  assert.deepEqual(ghostPosition(trace, 0.05), { d: 1, x: 0.5, y: -1 });
  assert.equal(ghostPosition(trace, 1), null);
  const store = new Map();
  const prior = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) },
  });
  try {
    rememberFlight(1, 23, trace);
    assert.deepEqual(replay(1, 23), trace);
    assert(!replay(1, 22) && !replay(0, 23));
    for (const bad of [
      trace.slice(0, 7),
      Array(3000).fill(0),
      [0, 0, 0, 4, 0, 9999],
      [0, "bad", 0, 10, 5, 0],
    ]) {
      rememberFlight(1, 23, bad);
      assert(!replay(1, 23));
    }
    store.set("rsWing1-1", "bad");
    assert(!replay(1, 23));
  } finally {
    if (prior) Object.defineProperty(globalThis, "localStorage", prior);
    else delete globalThis.localStorage;
  }
});
test("A companion is unlocked, different from the active pilot and safe on old saves", () => {
  const bag = inventory(),
    sleet = wild.findIndex((w) => w.key === "sleet") + 8;
  assert(sleet >= 8);
  for (const id of [1, -1, undefined, "2", sleet, 999])
    assert.equal(companionChoice(bag, 1, id), null);
  assert.equal(companionChoice(bag, 1, 0), 0);
  bag.caught.push("sleet");
  assert.equal(companionChoice(bag, 1, sleet), sleet);
});
test("Mission filters and one-tap rewards include flight and boarding, with no double claims", () => {
  const bag = inventory(),
    done = new Set(["wing0", "wing1", "wing2", "snow0", "surf0"]);
  const credits = bag.credits;
  const html = missionLog(done, bag);
  assert(html.includes('data-group="ready"') && html.includes("claim-all"));
  assert.equal(claimReady(done, bag, 99), 0);
  assert.equal(claimReady(done, bag, 1), 2);
  assert.equal(bag.credits, credits + 60);
  assert.equal(bag.pilots[1].xp, 90);
  assert(!missionLog(done, bag).includes("claim-all"));
  for (let i = 0; i < 3; i++) done.add("goldwing" + i);
  assert.equal(claimReady(done, bag, 0), 1);
  assert.equal(claimReady(done, bag, 1), 0);
  assert.equal(quests(done, bag).filter((q) => q.claimed).length, 3);
});
test("Joystick has a smooth dead zone, preserves direction and caps diagonals", () => {
  assert.deepEqual(stickAxes(1, 1, 30), [0, 0]);
  assert.deepEqual(stickAxes(1, 6, 0), [0, 0]);
  assert(stickAxes(3.46, 0, 30)[0] < 0.001);
  const [x, y] = stickAxes(300, -400, 30);
  assert(Math.abs(x - 0.6) < 1e-8 && Math.abs(y + 0.8) < 1e-8);
  assert.deepEqual(stickAxes(30, 0, 30), [1, 0]);
});
test("Mixed painted instances preserve local transforms, linear colours, bounds and separate custom shaders", () => {
  const root = group(new T.Group(), 4, 3, 7),
    child = group(root, 1);
  ball(child, "#ed1854", 2, 3, 0, 0.5);
  ball(child, "#315dfa", 3, 2, 1, 0.75);
  const odd = ball(root, new T.MeshStandardMaterial(), 1, 1, 1, 1);
  const distant = ball(root, "#ff0000", 50, 3, 0, 0.8);
  batch(root);
  const m = root.children.find((c) => c.isInstancedMesh);
  assert.deepEqual(Array.from(m.userData.radii), [0.5, 0.75]);
  assert.equal(m.count, 2);
  const mat = new T.Matrix4(),
    color = new T.Color();
  m.getMatrixAt(0, mat);
  m.getColorAt(1, color);
  assert.deepEqual(
    new T.Vector3().setFromMatrixPosition(mat).toArray(),
    [3, 3, 0],
  );
  assert.equal(color.getHex(), 0x315dfa);
  assert.equal(odd.parent, root);
  assert.equal(distant.parent, root);
});
