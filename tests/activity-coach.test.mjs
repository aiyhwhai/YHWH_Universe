import test from "node:test";
import assert from "node:assert/strict";
import {
  activities,
  grade,
  nextGoal,
  tip,
  wildTip,
  lyraTip,
  duelLine,
  cleanStore,
  emptyStore,
  remember,
  loadCoach,
  saveCoach,
  coachBlock,
  howTo,
  COACH_KEY,
} from "../src/activity-coach.js";
import { hopCue, ringCue, rivalGap, pads, padX, slalom } from "../src/motion.js";
import { steer, routes } from "../src/routes.js";
import { startEvent, stepEvent, waveTiming } from "../src/festival.js";

const b = (label, key) => `<button data-panel="${key}">${label}</button>`;

test("every activity has rules, three steps, three medals and what to keep", () => {
  const ids = ["mail", "dash", "race", "hop", "circuit", "comet", "wing", "bloom", "pulse", "wild", "duel", "lyra"];
  for (const id of ids) {
    const a = activities[id];
    assert.ok(a, id);
    assert.ok(a.rules.length > 20, id);
    assert.ok(a.keep.length > 20, id);
    assert.equal(a.steps.length, 3, id);
    assert.equal(a.medals.length, 3, id);
  }
});

test("Sky Mail and Comet Chase medals follow the clock", () => {
  assert.equal(grade("mail", { won: false, score: 3, seconds: 48 }), 0);
  assert.equal(grade("mail", { won: true, score: 4, seconds: 40 }), 1);
  assert.equal(grade("mail", { won: true, score: 4, seconds: 25 }), 2);
  assert.equal(grade("mail", { won: true, score: 4, seconds: 19.9 }), 3);
  assert.equal(grade("dash", { won: true, score: 7, seconds: 22 }), 3);
  assert.equal(grade("dash", { won: true, score: 7, seconds: 22.1 }), 2);
  assert.equal(grade("mail", { won: true, practice: true, seconds: 10 }), 0);
});

test("Ring Rally medals weigh rings and Party Sheep", () => {
  assert.equal(grade("race", { won: false, score: 7, seconds: 14 }), 0);
  assert.equal(grade("race", { won: true, score: 8, seconds: 16 }), 1);
  assert.equal(grade("race", { won: true, score: 8, seconds: 15 }), 2);
  assert.equal(grade("race", { won: true, score: 9, seconds: 16 }), 2);
  assert.equal(grade("race", { won: true, score: 10, seconds: 16 }), 2);
  assert.equal(grade("race", { won: true, score: 10, seconds: 15.1 }), 3);
});

test("Macaron Run gold needs speed and no falls", () => {
  assert.equal(grade("hop", { won: true, seconds: 15, penalty: 0 }), 3);
  assert.equal(grade("hop", { won: true, seconds: 15, falls: 1 }), 2);
  assert.equal(grade("hop", { won: true, seconds: 30, falls: 0 }), 1);
  assert.equal(grade("hop", { won: false, seconds: 30 }), 0);
});

test("Rocket Circuit and Comet Capers medals", () => {
  const lap = [30, 60];
  assert.equal(grade("circuit", { place: 1, life: 2, splits: lap }), 3);
  assert.equal(grade("circuit", { place: 3, life: 2, splits: lap }), 2);
  assert.equal(grade("circuit", { place: 5, life: 1, splits: lap }), 1);
  assert.equal(grade("circuit", { place: 1, life: 0, splits: lap }), 0);
  assert.equal(grade("comet", { won: true, score: 18, total: 20, life: 3, full: 3 }), 3);
  assert.equal(grade("comet", { won: true, score: 18, total: 20, life: 2, full: 3 }), 2);
  assert.equal(grade("comet", { won: true, score: 5, total: 20, life: 3, full: 3 }), 1);
  assert.equal(grade("bloom", { won: true, stars: 2 }), 2);
});

test("next goals name the missing piece", () => {
  assert.match(nextGoal("mail", { seconds: 26 }, 2), /6\.0s to find/);
  assert.match(nextGoal("race", { score: 6 }, 0), /2 more rings/);
  assert.match(nextGoal("race", { score: 10, seconds: 15.6 }, 2), /beat Party Sheep by 0\.4s/);
  assert.equal(nextGoal("hop", {}, 3), "");
  assert.match(nextGoal("circuit", {}, 2), /win/);
});

test("tips come from the cause of the result", () => {
  assert.match(tip("mail", { won: false, score: 2 }), /^2 stars left/);
  assert.match(tip("dash", { won: false, score: 6 }), /^1 beacon left/);
  assert.match(tip("race", { score: 6, seconds: 14 }), /missed 4 rings/);
  assert.match(tip("race", { score: 9, seconds: 16 }), /Party Sheep/);
  assert.match(tip("hop", { won: true, falls: 2 }), /2 falls cost 6 seconds/);
  assert.match(tip("circuit", { life: 0 }), /pink pads/);
  assert.match(tip("circuit", { life: 2, pads: 1, place: 3 }), /Only 1 speed pads/);
  assert.match(tip("comet", { won: false, reach: 0.624 }), /62%/);
  assert.match(tip("pulse", { won: false, life: 0 }), /JUMP/);
  assert.match(tip("pulse", { won: false, life: 2 }), /Out of time/);
  assert.match(tip("bloom", { won: false }), /numbers/);
});

test("Wild Flock, Lyra and Flock Duel tips", () => {
  // Spark (0) loses to Bloom (2), Mist (1) to Spark (0), Bloom (2) to Mist (1).
  assert.match(wildTip({ result: "lost", w: { type: 0 } }), /Spark sheep lose to Bloom/);
  assert.match(wildTip({ result: "lost", w: { type: 1 } }), /Mist sheep lose to Spark/);
  assert.match(wildTip({ result: "lost", w: { type: 2 } }), /Bloom sheep lose to Mist/);
  assert.match(wildTip({ result: "fainted" }), /catch line/);
  assert.equal(wildTip({ result: "caught" }), "");
  assert.match(lyraTip({ result: "lost", room: 1 }), /tide/);
  assert.match(lyraTip({ result: "lost", room: 2 }), /guardian/);
  assert.match(lyraTip({ result: "lost", room: 0 }), /partner/);
  assert.equal(lyraTip({ result: "won" }), "");
  assert.match(duelLine(true, 5), /^You won in 5 turns/);
  assert.match(duelLine(false, 1), /1 turn\./);
});

test("element tips agree with the battle rules", async () => {
  const { advantage } = await import("../src/wild.js");
  for (let foe = 0; foe < 3; foe++) {
    const counter = (foe + 2) % 3;
    assert.ok(advantage(counter, foe));
  }
});

test("the record keeps medals, retries and seen guides", () => {
  const store = emptyStore();
  assert.deepEqual(remember(store, "mail", 0, false), { improved: false, previous: 0, fails: 1 });
  assert.equal(remember(store, "mail", 0, false).fails, 2);
  const r = remember(store, "mail", 2, true);
  assert.deepEqual(r, { improved: true, previous: 0, fails: 0 });
  assert.equal(remember(store, "mail", 1, true).improved, false);
  assert.equal(store.medal.mail, 2);
  assert.equal(store.runs.mail, 4);
  const bad = cleanStore({ seen: { mail: true, nope: true, hop: "yes" }, medal: { mail: 9, race: 2 }, runs: { race: -1 } });
  assert.deepEqual(bad, { seen: { mail: true }, medal: { race: 2 }, runs: {}, fails: {} });
});

test("storage survives broken data and missing storage", () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  assert.deepEqual(loadCoach(storage), emptyStore());
  const s = emptyStore();
  s.seen.hop = true;
  saveCoach(s, storage);
  assert.equal(loadCoach(storage).seen.hop, true);
  box.set(COACH_KEY, "{oops");
  assert.deepEqual(loadCoach(storage), emptyStore());
  assert.deepEqual(loadCoach(null), emptyStore());
  saveCoach(s, { setItem() { throw new Error("full"); } });
});

test("cards render the medal, next goal, tip and help after two misses", () => {
  const html = coachBlock("mail", { won: true, score: 4, seconds: 24 }, 2, { improved: true, fails: 0 }, 26.5);
  assert.match(html, /Silver · new medal!/);
  assert.match(html, /New best · 2\.5s faster/);
  assert.match(html, /Next · Under 20 seconds/);
  assert.doesNotMatch(html, /coachHelp/);
  const miss = coachBlock("hop", { won: false, score: 3, seconds: 20 }, 0, { fails: 2 });
  assert.match(miss, /No medal yet/);
  assert.match(miss, /coachHelp/);
  const guide = howTo("race", b, "go-race", 2);
  assert.match(guide, /data-panel="go-race"/);
  assert.equal((guide.match(/<li>/g) || []).length, 6);
});

test("Ring Rally arrow and Party Sheep gap", () => {
  const g = slalom[1];
  assert.equal(ringCue({ x: g.x, y: g.y }, 1), "●");
  assert.equal(ringCue({ x: g.x - 4, y: g.y }, 1), "→");
  assert.equal(ringCue({ x: g.x, y: g.y - 4 }, 1), "↑");
  assert.equal(ringCue({ x: g.x + 4, y: g.y + 4 }, 1), "↙");
  assert.equal(ringCue({ x: 0, y: 0 }, 99), "");
  assert.ok(Math.abs(rivalGap(19 - 9.17 * 3, 3)) < 1e-9);
  assert.ok(rivalGap(15, 1) > 0);
  assert.ok(rivalGap(-20, 1) < 0);
});

test("Macaron GO cue fires once per drift cycle near the narrowest gap", () => {
  assert.equal(hopCue(0, 0), "");
  assert.equal(hopCue(7, 0), "");
  const period = (2 * Math.PI) / 1.6;
  let go = 0;
  for (let k = 0; k < 400; k++) if (hopCue(3, (k / 400) * period) === "GO") go++;
  assert.ok(go > 60 && go < 260, "GO share " + go);
  // When the cue says GO, the gap at landing is at most 40% into its range.
  for (let k = 0; k < 50; k++) {
    const t = (k / 50) * period;
    const gap = Math.abs(padX(4, t + 0.4) - padX(3, t + 0.4));
    if (hopCue(3, t) === "GO") assert.ok(gap <= Math.abs(pads[4].x - pads[3].x) + 0.4 * 2 * pads[4].drift + 1e-9);
  }
});

test("beacon arrow is relative to the camera", () => {
  const p = { x: 0, y: 15, z: 0 };
  // angle 0: forward is -z.
  assert.match(steer(p, [0, -10, 15], 0), /^↑ 10m$/);
  assert.match(steer(p, [10, 0, 15], 0), /^→/);
  assert.match(steer(p, [0, 10, 15], 0), /^↓/);
  assert.match(steer(p, [0, -10, 20], 0), /▲$/);
  // Turned a quarter: forward becomes -x.
  assert.match(steer(p, [-10, 0, 15], Math.PI / 2), /^↑/);
  assert.equal(routes.mail.points.length, 4);
});

test("Nova Bounce timing warns before a ring arrives and jumping clears it", () => {
  const s = startEvent("pulse", 0, 1);
  s.delay = 0;
  s.launch = 99;
  s.waves.push({ r: 1, x: 0, z: 0 });
  s.x = 3;
  s.z = 0;
  const first = waveTiming(s);
  assert.ok(first > 0 && Number.isFinite(first));
  let hearts = s.life,
    jumped = false;
  for (let i = 0; i < 400 && !s.ended; i++) {
    const jump = !jumped && waveTiming(s) < 0.3;
    if (jump) jumped = true;
    stepEvent(s, 1 / 120, { jump });
  }
  assert.ok(jumped);
  assert.equal(s.life, hearts);
  assert.equal(waveTiming({ mode: "bloom" }), Infinity);
});

test("Echo Bloom remembers the wrong note", () => {
  const s = startEvent("bloom", 0, 7);
  for (let i = 0; i < 2000 && s.listen; i++) stepEvent(s, 1 / 120, {});
  assert.equal(s.listen, false);
  const wrong = (s.phrase[0] + 1) % 4;
  stepEvent(s, 1 / 120, { note: wrong });
  assert.deepEqual(s.miss, { at: 0, want: s.phrase[0], got: wrong });
});
