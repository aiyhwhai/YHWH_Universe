import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeParts } from "../src/atelier.js";
import {
  rack,
  simulate,
  targets,
  settle,
  legalSpot,
  aimRay,
  houseShot,
  suit,
} from "../src/billiards.js";
import { directions } from "../src/sky-guide.js";
import { worlds, arrival, outpost } from "../src/space.js";
import { battle, catchLine, chance, turn, wild, intent } from "../src/wild.js";
import { expedition, enterRoom, stepShrine, use } from "../src/shrine.js";
import { adventure, capersStep } from "../src/capers.js";
import { match, strike } from "../src/tennis.js";
import { startRace, raceStep } from "../src/aurora.js";
import { startEvent, stepEvent } from "../src/festival.js";

test("Moonpool has an actual Blender table and reachable island", () => {
  const file = readFileSync("assets/pool.glb");
  const part = decodeParts(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
  ).get("Baize");
  assert(part.index.count > 30000 && file.byteLength < 350000);
  const id = directions("Take me to 8-ball").side - 10;
  const p = arrival(id);
  assert.equal(worlds[id].type, "pool");
  assert.equal(outpost(p.x, p.z).type, "pool");
});
test("rack geometry and aim agree with a deterministic simultaneous break", () => {
  const state = rack(),
    shot = { angle: 0, power: 0.94 };
  const hit = aimRay(state.balls, state.balls[0], 0);
  assert.equal(hit.id, 1);
  const r = simulate(state, shot, true);
  assert.equal(r.first, 1);
  assert(!r.next.foul);
  assert.deepEqual(r.next, simulate(state, shot).next);
  assert.deepEqual(state, rack());
  assert.equal(r.next.group[0], 0);
  assert(r.frames.length > 35 && r.duration <= 10000);
  assert(!simulate(state, { ...shot, power: 2 }));
  assert(!simulate(state, { ...shot, angle: NaN }));
});
test("fouls grant a legal new spot, a scratch restores white and early 8 loses", () => {
  const soft = simulate(rack(), { angle: 0, power: 0.04 }).next;
  assert(soft.hand && soft.turn === 1);
  assert(!simulate(soft, { angle: 0, power: 0.4, cue: soft.balls[1] }));
  assert(!legalSpot(soft.balls, 500, 18));
  const s = rack();
  s.n = 1;
  const b = s.balls.slice();
  b[0] = null;
  const scratch = settle(s, b, { pots: [{ id: 0, hole: 1 }], first: 3 });
  assert(scratch.hand && legalSpot(b, ...b[0]));
  const early = settle(s, s.balls.slice(), {
    pots: [{ id: 8, hole: 4 }],
    first: 8,
    call: 4,
  });
  assert.equal(early.winner, 1);
});
test("groups assign after the break and only a legal called 8 wins", () => {
  const s = rack();
  s.n = 1;
  const balls = s.balls.slice();
  balls[12] = null;
  const t = settle(s, balls, { first: 12, pots: [{ id: 12, hole: 3 }] });
  assert.deepEqual(t.group, [2, 1]);
  assert.equal(t.turn, 0);
  t.balls = t.balls.map((p, n) => (suit(n) === 2 ? null : p));
  assert.deepEqual(targets(t), [8]);
  assert(!simulate(t, { angle: 0, power: 0.5 }));
  for (const call of [1, 5]) {
    const next = settle(t, t.balls.slice(), {
      first: 8,
      pots: [{ id: 8, hole: 1 }],
      call,
    });
    assert.equal(next.winner, call === 1 ? 0 : 1);
  }
});
test("a full practice rack remains playable and reaches a winner", () => {
  let s = rack();
  while (s.n < 125 && s.winner === null) {
    const r = simulate(s, houseShot(s));
    assert(r);
    assert(r.next.balls.every((b) => !b || b.every(Number.isFinite)));
    s = r.next;
  }
  assert.notEqual(s.winner, null);
});
const stats = { Life: 5, Speed: 6, Boost: 5, Accuracy: 4, level: 2 };
test("a timed brace secures one throw inside the capture window", () => {
  const s = battle(0, stats, wild[0], [0, 0], 4);
  while (!intent(s).big) s.turn++;
  s.foe = catchLine(s) - 1;
  assert(chance(s) < 100);
  turn(s, "rest");
  assert.equal(chance(s), 100);
  turn(s, "catch", () => 0.9999);
  assert.equal(s.result, "caught");
});
test("the first beat of a roll returns a hostile star in Lyra", () => {
  const s = expedition({ keys: [] }, stats, [0, 0]);
  enterRoom(s, 3);
  s.wait = 0;
  s.nova = 5;
  s.shots.push({ bad: true, vx: 0, vz: 3, x: s.x, z: s.z, age: 0 });
  use(s, "roll");
  assert.equal(stepShrine(s, 1 / 120, 0, 0), "counter");
  assert(s.hp === s.max && !s.shots[0].bad && s.nova < 4);
});
test("a held jump rewards a deliberate stomp with extra height and a fresh pack", () => {
  const stomp = (held) => {
    const s = adventure();
    const p = s.pads[s.bugs[0].pad];
    s.floor = -1;
    s.x = (p.a + p.b) / 2 + Math.sin(p.i) * (p.b - p.a) * 0.28;
    s.y = p.y + 0.86;
    s.vy = -4;
    s.charge = false;
    assert.equal(capersStep(s, 1 / 120, 0, false, held, false), "bounce");
    assert(s.charge);
    return s.vy;
  };
  assert(stomp(true) > stomp(false) + 1);
});
test("alternating perfect tennis returns earns more Drive than repetition", () => {
  const play = (kind) => {
    const s = match();
    s.rally = 1;
    for (const shot of ["Slice", kind]) {
      s.ball = { x: 0, y: 1.55, z: 7 };
      strike(s, 2, 6, shot, 1, true, true);
      s.rally++;
    }
    return s.drive;
  };
  assert.equal(play("Topspin") - play("Slice"), 12);
});
test("corner charge requires speed, direction and a clean release", () => {
  function exit(steer) {
    const r = startRace(stats);
    r.delay = 0;
    r.speed = 46;
    r.distance = 62;
    r.course = { ...r.course, bendAt: () => 0.65 };
    for (let i = 0; i < 34; i++) raceStep(r, 1 / 120, steer, false, true);
    raceStep(r, 1 / 120, 0, false, false);
    return r.boost;
  }
  assert(exit(0.32) > 0);
  assert.equal(exit(-0.32), 0);
  assert.equal(exit(0), 0);
});
test("linking a clean grab and rotation carries speed out of the landing", () => {
  const s = startEvent("snow", 0, 1, {}, true);
  Object.assign(s, {
    delay: 0,
    link: 2,
    lastMove: "Boardslide",
    d: s.ramps[0].d - 1,
    speed: 16,
  });
  const tick = (x) => stepEvent(s, 1 / 120, x);
  tick({ jump: true, spin: true, u: 1, grab: true });
  for (let i = 0; i < 146; i++) tick(i < 74 ? { spin: true, grab: true } : {});
  assert(s.flow > 0);
  assert.match(s.highlight, /Flow/);
});
