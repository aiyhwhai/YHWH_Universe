// The games rebuilt inside Fleecefall (section E): the common frame's finish
// claims and guest ceilings (E20), the event catalogue and each game's rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freshSave, normalise, woolBalance, gameTier, medalKey } from "../src/save/schema.js";
import { payouts, ceilings, finishPay } from "../src/save/economy.js";
import { migrateOdyssey } from "../src/save/migrate.js";
import { games, rebuiltGames } from "../fleecefall/src/data.js";
import { finishRun, ff } from "../fleecefall/src/rules.js";
import { catalogue, eventOf, locked, options } from "../fleecefall/src/play-events.js";

const opts = { now: 1765843200000, random: () => 0.5 };
const fresh = () => freshSave(opts);
const now = opts.now;
const fixture = (name) => JSON.parse(readFileSync(new URL("./fixtures/odyssey/" + name + ".json", import.meta.url)));

test("E20: a finish records the medal and pays a guest the finish payout and the first-medal bonus", () => {
  const save = fresh();
  const r = finishRun(save, "fleece-speed", "first-light", { tier: 2, time: 41000 }, { now, run: "a" });
  assert.equal(r.tier, 2);
  assert.equal(r.wool, payouts.flagship[2]);
  assert.equal(r.bonus, payouts.firstMedal[1] + payouts.firstMedal[2]);
  assert.equal(woolBalance(save), r.wool + r.bonus);
  assert.deepEqual(save.medals["fleece-speed/first-light"].tier, 2);
  assert.equal(save.medals["fleece-speed/first-light"].time, 41000);
  assert.equal(gameTier(save, "fleece-speed"), 2);
  // The same tier again pays the finish but no bonus.
  const again = finishRun(save, "fleece-speed", "first-light", { tier: 2, time: 40000 }, { now, run: "b" });
  assert.equal(again.bonus, 0);
  assert.equal(again.wool, payouts.flagship[2]);
  assert.ok(again.best);
  assert.equal(save.medals["fleece-speed/first-light"].runs, 2);
});

test("E20: guests get the server's repeat ceilings: half after five finishes, nothing after fifteen, a daily cap", () => {
  const save = fresh();
  const paid = [];
  for (let i = 0; i < 17; i++) paid.push(finishRun(save, "rocket-circuit", "aurora-rush", { tier: 0, time: 30000 }, { now, run: "r" + i }).wool);
  assert.deepEqual(paid.slice(0, 5), Array(5).fill(payouts.short[0]));
  assert.deepEqual(paid.slice(5, 15), Array(10).fill(payouts.short[0] / 2));
  assert.deepEqual(paid.slice(15), [0, 0]);
  // A new day starts the count again.
  assert.equal(finishRun(save, "rocket-circuit", "aurora-rush", { tier: 0, time: 30000 }, { now: now + 864e5, run: "n" }).wool, payouts.short[0]);
  // The daily ceiling across events.
  const rich = fresh();
  ff(rich).fin = { day: new Date(now).toISOString().slice(0, 10), n: {}, wool: ceilings.finishWoolPerDay - 100 };
  ff(rich).fin.day = (() => {
    const d = new Date(now);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  })();
  const capped = finishRun(rich, "comet-wing", "marshmallow-mile", { tier: 3, time: 50000 }, { now, run: "x" });
  assert.equal(capped.wool, 100);
  assert.ok(capped.capped);
  // The counters survive a save round trip.
  const back = normalise(JSON.parse(JSON.stringify(save)));
  assert.equal(ff(back).fin.n["rocket-circuit/aurora-rush"], 1, "the new day's one finish");
});

test("E20: a signed-in finish queues one claim per run in the ledger's shape, never local Wool", () => {
  const save = fresh();
  save.wool.server = true;
  const before = save.wool.local;
  const a = finishRun(save, "cloud-court", "quick-match", { tier: 1, score: 6 }, { now, run: "one" });
  const b = finishRun(save, "cloud-court", "quick-match", { tier: 1, score: 6 }, { now, run: "two" });
  assert.equal(save.wool.local, before);
  assert.equal(save.wool.pending.length, 2, "two runs are two claims");
  assert.notEqual(save.wool.pending[0].id, save.wool.pending[1].id);
  for (const c of save.wool.pending) {
    assert.equal(c.kind, "finish");
    assert.equal(c.ref, "cloud-court/quick-match");
    assert.equal(c.amount, finishPay("cloud-court", 1));
    assert.deepEqual(c.result, { tier: 1, time: null, score: 6 });
    assert.match(c.id, /^[a-z0-9-]{8,40}$/);
  }
  assert.ok(a.server && b.server);
  // A medal with neither a time nor a score would be refused, so it goes as no medal.
  const bare = finishRun(save, "cloud-court", "quick-match", { tier: 3 }, { now, run: "three" });
  assert.equal(bare.tier, 0);
  // Times under the server's three-second floor are dropped, not sent.
  finishRun(save, "cloud-court", "quick-match", { tier: 0, time: 1200 }, { now, run: "four" });
  assert.equal(save.wool.pending.at(-1).result.time, null);
});

test("E20: practice records nothing and pays nothing", () => {
  const save = fresh();
  const r = finishRun(save, "fleece-speed", "school-0", { tier: 3, time: 9000 }, { now, practice: true });
  assert.equal(r.wool + r.bonus, 0);
  assert.deepEqual(save.medals, {});
});

test("section E: every rebuilt event is a valid medal id, and classic medal ids are kept", () => {
  for (const game of rebuiltGames) {
    assert.ok(games[game], game);
    assert.ok(catalogue[game]?.length, game + " has events");
    const ids = new Set();
    for (const ev of catalogue[game]) {
      assert.ok(medalKey(game + "/" + ev.id), game + "/" + ev.id);
      assert.ok(!ids.has(ev.id), "unique " + ev.id);
      ids.add(ev.id);
      assert.equal(eventOf(game, ev.id), ev);
      if (ev.next) assert.ok(eventOf(game, ev.next), "next of " + ev.id);
    }
  }
  // Every medal the classic save can carry over for a rebuilt game is one of its events.
  const derived = migrateOdyssey(fixture("veteran"), opts);
  for (const id of Object.keys(derived.medals)) {
    const [game, event] = id.split("/");
    if (rebuiltGames.includes(game)) assert.ok(eventOf(game, event), "classic medal " + id + " has an event here");
  }
});

test("E1: a Final opens with six medal tiers from its cup, as in the classic game", () => {
  const save = fresh();
  const final = eventOf("fleece-speed", "ram-royale");
  assert.ok(locked("fleece-speed", final, save));
  for (const [id, tier] of [["first-light", 3], ["hairpin-run", 2], ["smoke-show", 1]]) save.medals["fleece-speed/" + id] = { tier, time: 30000, score: null, runs: 1, at: now, verified: false };
  assert.equal(locked("fleece-speed", final, save), "");
  assert.ok(locked("fleece-speed", eventOf("fleece-speed", "zero-gravity"), save), "the Orbit final has its own stars");
});

test("E4: every choice on a game card has a default and translatable names", () => {
  for (const [game, list] of Object.entries(options)) {
    assert.ok(games[game]);
    for (const o of list) {
      assert.equal(typeof o.name, "string");
      if (o.values) assert.ok(o.values.length >= 2);
      else assert.equal(typeof o.note, "string");
    }
  }
});

test("E2–E4: with every assist on, a starter car finishes each open cup event, and assists only help", async () => {
  const { newRun, stepRun, settleRace } = await import("../src/velocity.js");
  const { speedGarage, assisted, raceOpen } = await import("../fleecefall/src/speed-assist.js");
  const save = fresh();
  const g = speedGarage(save, null);
  const on = { gas: true, steer: true, brake: true };
  const places = [];
  for (const i of [0, 1, 3, 5, 6, 7]) {
    assert.ok(raceOpen(g, i));
    const run = newRun(g, i, false, {});
    let t = 0;
    while (!run.finished && t < 400) {
      stepRun(run, 1 / 30, assisted(run, { gas: false, brake: false, drift: false, boost: false, lift: 0, turn: 0 }, on));
      t += 1 / 30;
    }
    assert.ok(run.finished, "event " + i + " finishes with assists alone");
    const r = settleRace(g, run);
    assert.ok(r.medal >= 1);
    places.push(run.place);
  }
  // Steering help keeps a hands-off car off the walls far better than no help.
  const plain = newRun(g, 1, false, {});
  const help = newRun(g, 1, false, {});
  for (let k = 0; k < 30 * 60; k++) {
    stepRun(plain, 1 / 30, { gas: true, turn: 0 });
    stepRun(help, 1 / 30, assisted(help, { gas: true, turn: 0 }, { steer: true, brake: true }));
  }
  assert.ok(help.distance > plain.distance, "assisted " + Math.round(help.distance) + " m vs " + Math.round(plain.distance) + " m");
  assert.ok(places.length === 6);
});

test("E3: rival pace choices scale the field and Standard is the classic ladder", async () => {
  const { paces } = await import("../fleecefall/src/speed-assist.js");
  assert.equal(paces.standard, 1);
  assert.ok(paces.relaxed < 1 && paces.fierce > 1);
  assert.deepEqual(options["fleece-speed"].find((o) => o.id === "pace").values.map(([v]) => v).sort(), Object.keys(paces).sort());
});

test("jetpack games: an autopilot clears each round and the gold time asks for the boost", async () => {
  const { flyStep, passed, mailStops, chaseStops, rallyRings, chaseAt, modes } = await import("../fleecefall/src/game-sky.js");
  const { skyTier, circuitTier } = await import("../fleecefall/src/play-events.js");
  const fly = (mode, targets, skill) => {
    const f = { x: 0, y: 3, z: 12, yaw: Math.PI, speed: 0, vy: 0, meter: 1, bank: 0 };
    let next = 0, time = 0;
    const dt = 1 / 60, moving = mode === "chase";
    while (time < modes[mode].limit && next < targets.length) {
      const [tx, tz, ty] = moving ? chaseAt(targets[next], next, time + 0.5) : targets[next];
      let rel = Math.atan2(tx - f.x, tz - f.z) - f.yaw;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      const d = Math.hypot(tx - f.x, tz - f.z);
      const a = [f.x, f.y, f.z];
      flyStep(f, dt, { turn: Math.max(-1, Math.min(1, -rel * 3)), climb: f.y < ty - 0.4, dive: f.y > ty + 0.8, boost: skill && Math.abs(rel) < 0.25 && d > 8, fast: Math.abs(rel) < 0.5, slow: Math.abs(rel) > 1.2 && d < 12 });
      time += dt;
      const q = moving ? chaseAt(targets[next], next, time) : targets[next];
      if (passed(a, [f.x, f.y, f.z], [q[0], q[2], q[1]], mode === "rings" ? 2.7 : 2.6)) next++;
    }
    return skyTier(mode, next, time);
  };
  for (const [mode, targets] of [["mail", mailStops], ["chase", chaseStops], ["rings", rallyRings]]) {
    assert.equal(fly(mode, targets, false), 2, mode + " without boost is silver");
    assert.equal(fly(mode, targets, true), 3, mode + " with boost is gold");
  }
  assert.equal(skyTier("free", 8, 10), 0);
  assert.deepEqual([1, 2, 3, 4, 8].map(circuitTier), [3, 2, 2, 1, 1]);
});

test("Macaron Run and Comet Capers: the hop crosses, a fall costs three seconds, and the ladders hold", async () => {
  const { hopStep, newHop } = await import("../fleecefall/src/game-hop.js");
  const { pads, padX } = await import("../src/motion.js");
  const { hopTier, capersTier } = await import("../fleecefall/src/play-events.js");
  const play = (jump) => {
    const run = newHop();
    const m = { vx: 0, vz: 0, vy: 0, ground: true, grace: 0, buffer: 0, flare: 0, steps: 0, impact: 0, spring: false, packReady: true };
    const p = { x: pads[0].x, y: pads[0].y, z: pads[0].z };
    while (run.time < 30 && run.score < 7) {
      const n = pads[run.score + 1];
      const dx = padX(run.score + 1, run.time + 0.4) - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz);
      const here = pads[run.standing] || pads[run.score];
      if (jump && m.ground && Math.hypot(p.x - padX(run.standing, run.time), p.z - here.z) > here.r - 0.5) m.buffer = 0.15;
      hopStep(run, m, p, 1 / 120, { x: dx / d, z: dz / d, held: !m.ground });
    }
    return run;
  };
  const good = play(true);
  assert.equal(good.score, 7);
  assert.equal(good.falls, 0);
  assert.equal(hopTier(good.score, good.time, good.falls), 3);
  const walker = play(false);
  assert.ok(walker.falls > 0 && walker.penalty === walker.falls * 3, "walking off the edge falls and costs time");
  assert.equal(hopTier(7, 15, 1), 2);
  assert.equal(hopTier(7, 30, 0), 1);
  assert.equal(hopTier(6, 10, 0), 0);
  assert.deepEqual([capersTier(false, 36, 36, 3, 3), capersTier(true, 10, 36, 1, 3), capersTier(true, 22, 36, 1, 3), capersTier(true, 31, 36, 2, 3), capersTier(true, 31, 36, 3, 3)], [0, 1, 2, 2, 3]);
});

test("Wild Flock: trails are winnable with bracing, reckless play loses late trails, and the ladders hold", async () => {
  const W = await import("../src/wild.js");
  const { pilotStats, pilotIndex, duelChoice } = await import("../fleecefall/src/game-wild.js");
  const { wildTier, duelTier } = await import("../fleecefall/src/play-events.js");
  const trail = (foes, brace, seed) => {
    let r = seed;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    let s = null, balls = 5, won = 0, caught = 0;
    for (const k of foes) {
      const hp = s?.hp;
      s = W.battle(pilotIndex("god"), pilotStats({ pilot: { flock: [] } }), W.creature[k], [0, 0], balls);
      if (hp != null) s.hp = Math.min(s.max, hp + Math.round(s.max * 0.25));
      while (!s.result) {
        let a = "tap";
        if (W.ready(s, "catch")) a = "catch";
        else if (brace && W.intent(s).big && W.ready(s, "rest")) a = "rest";
        else if (W.ready(s, "power") && s.foe > W.catchLine(s) + 25) a = "power";
        W.turn(s, a, rnd);
      }
      balls = s.balls;
      if (s.result === "lost") break;
      won++;
      if (s.result === "caught") caught++;
    }
    return wildTier(won, foes.length, caught);
  };
  const ev = Object.fromEntries(catalogue["wild-flock"].map((e) => [e.id, e]));
  for (let seed = 1; seed <= 10; seed++) {
    assert.equal(trail(ev["star-trail"].foes, true, seed), 3, "a braced run clears the last trail");
    assert.equal(trail(ev["ember-trail"].foes, false, seed), 0, "never bracing loses the ember trail");
  }
  assert.ok(locked("wild-flock", ev["island-trail"], freshSave()));
  assert.equal(locked("wild-flock", ev["meadow-trail"], freshSave()), "");
  assert.deepEqual([wildTier(2, 3, 2), wildTier(3, 3, 0), wildTier(3, 3, 1), wildTier(3, 3, 3)], [0, 1, 2, 3]);
  assert.deepEqual([duelTier("lost", 90), duelTier("draw", 50), duelTier("win", 10), duelTier("win", 40), duelTier("win", 70)], [0, 0, 1, 2, 3]);
  const me = { cool: 0, rest: 0, hp: 100, sp: W.power(0) };
  assert.ok([0, 1, 2].includes(duelChoice(me, { sp: W.power(1) }, 1)));
});

test("My activity: step milestones raise Wild Flock battle stats", async () => {
  const { pilotStats } = await import("../fleecefall/src/game-wild.js");
  const { bonuses } = await import("../src/activity.js");
  const save = { pilot: { flock: [] } };
  const plain = pilotStats(save);
  const trained = pilotStats(save, bonuses(5000));
  assert.equal(trained.Speed, plain.Speed + 2);
  assert.equal(trained.Life, plain.Life + 1);
  assert.equal(trained.Accuracy, plain.Accuracy + 1);
});

test("Island story: chapters open by playing, from the save alone, and the last needs three ranks and the Eclipse Spire", async () => {
  const { chapters, storyState, newChapters } = await import("../fleecefall/src/story.js");
  const save = freshSave();
  const s0 = storyState(save);
  assert.equal(s0.count, 0);
  save.flags.push("tutorial");
  save.medals["sky-mail/delivery-round"] = { tier: 1, time: 20000, score: 4, runs: 1, at: 0, verified: false };
  const s1 = storyState(save);
  assert.deepEqual(newChapters(s0, s1).map((c) => c.id), ["landing", "garden"]);
  assert.equal(s1.next.id, "canyon", "district chapters open in any order; the first missing is next");
  save.pilot.flock.push("bonbon");
  save.progress["lyras-lantern"] = { chapters: [{ won: true, keys: [1, 2, 3] }, { won: false, keys: [] }, { won: false, keys: [] }, { won: true, keys: [1, 2, 3] }] };
  for (const id of ["fleece-speed/first-light", "rocket-circuit/aurora-rush", "cloud-court/quick-match", "sunbreak-surf/first-swell"])
    save.medals[id] = { tier: 2, time: 20000, score: null, runs: 1, at: 0, verified: false };
  assert.equal(storyState(save).open.at(-1), false, "two Bronze districts are not enough");
  save.medals["comet-capers/orchard-run"] = { tier: 3, time: 20000, score: 30, runs: 1, at: 0, verified: false };
  const end = storyState(save);
  assert.ok(end.done, JSON.stringify(end.open));
  for (const c of chapters) assert.ok(c.title && c.text && c.goal);
  for (const c of chapters) if (c.go) assert.ok(games[c.go], c.go);
});
