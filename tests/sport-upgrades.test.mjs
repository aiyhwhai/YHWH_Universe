import { test } from "node:test";
import assert from "node:assert/strict";
import {
  match,
  tennisStep,
  strike,
  contactOf,
  kickFor,
  serveTarget,
  intercept,
} from "../src/tennis.js";
import { recordTennis, student } from "../src/academy.js";
import { startEvent, stepEvent, medals, lineAt } from "../src/festival.js";
import { popWindow, railX } from "../src/freestyle.js";
import { MOVES, trickBook } from "../src/trick-book.js";
import {
  readLog,
  recordMatch,
  recordDrill,
  recordMoves,
  knownMoves,
  h2hText,
} from "../src/sports-log.js";

const h = 1 / 120;
const memory = () => {
  const data = {};
  return {
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => (data[k] = String(v)),
  };
};

test("contact is graded by timing, height and room", () => {
  assert.equal(contactOf(0.4, 0.7, 1), "Clean");
  assert.equal(contactOf(-0.4, 0.7, 1), "Late");
  assert.equal(contactOf(0.95, 0.7, 1), "Early");
  assert.equal(contactOf(0.3, 0.05, 0.9), "Jammed");
  assert.equal(contactOf(0.3, 0.05, 0.9, true), "Clean", "a volley can be taken in front of the body");
  assert.equal(contactOf(0.3, 0.6, 2.1), "High");
  assert.equal(contactOf(0.3, 0.6, 2.1, false, true), "Clean");
});

function incoming(s, gap, dx) {
  Object.assign(s, {
    phase: "play",
    rally: 3,
    incoming: true,
    bounces: 1,
    ready: 0.43,
    ball: { x: s.x + dx, y: 0.9, z: s.z - gap, vx: 0, vy: 1, vz: 6 },
    gravity: 12,
    curve: 0,
  });
}
test("a late contact pushes the ball wide and is called", () => {
  const clean = match(),
    late = match();
  for (const s of [clean, late]) {
    tennisStep(s, h, 0, true);
    s.z = 4;
  }
  incoming(clean, 0.3, 0.7);
  incoming(late, -0.5, 0.7);
  assert.equal(tennisStep(clean, h, 0.6, true), "hit");
  assert.equal(tennisStep(late, h, 0.6, true), "hit");
  assert.match(late.call, /^Late · /);
  assert.doesNotMatch(clean.call, /Late|Early|Jammed/);
  assert(Math.abs(late.landX) > Math.abs(clean.landX) || Math.abs(late.landZ) > Math.abs(clean.landZ));
  assert.equal(late.mishits, 1);
});

test("clay kicks topspin higher, grass keeps slice low", () => {
  assert(kickFor("CLAY", "Topspin") > 1);
  assert(kickFor("GRASS", "Slice") < 1);
  assert.equal(kickFor("HARD", "Topspin"), 1);
  const bounceHeight = (stage) => {
    const s = match(stage);
    tennisStep(s, h, 0, true);
    // Rally 1: the rival lets it bounce.
    Object.assign(s, { phase: "play", rally: 0 });
    s.ball = { x: 0, y: 1, z: 2 };
    strike(s, 0, 4.5, "Topspin", 1, true);
    for (let i = 0; i < 400; i++)
      if (tennisStep(s, h, 0, false) === "bounce") return s.ball.vy;
    return 0;
  };
  // Stage 1 is Mint Meadows (grass), stage 2 Peach Crater (clay).
  assert(bounceHeight(2) > bounceHeight(0));
});

test("serves report speed and placement; the drills keep their own rules", () => {
  const s = match(1);
  tennisStep(s, h, 0, true);
  for (let i = 0; i < 80 && s.phase === "toss"; i++) tennisStep(s, h, 0, i === 45);
  assert.match(s.call, /km\/h · (T|Body|Wide)$/);
  assert(s.fastest > 150, "a timed serve is fast: " + s.fastest);

  const drill = match(0, 0, 0, 0, "serve");
  assert(!drill.cpuServe && drill.target.serve);
  assert.deepEqual(serveTarget(1).x, -serveTarget(0).x);
  // Aim at the target: serveAim = -side * (1.67 - axis * side * 1.31).
  const axis = ((1.67 - Math.abs(drill.target.x)) / 1.31) * drill.side;
  tennisStep(drill, h, axis, true);
  let call = "";
  for (let i = 0; i < 400 && drill.phase !== "point"; i++)
    tennisStep(drill, h, axis, drill.phase === "toss" && i === 45);
  call = drill.call;
  assert.equal(call, "Bullseye!");
  assert.equal(drill.score, 1);

  const volley = match(0, 0, 0, 0, "volley");
  assert.equal(volley.z, 2.7);
  for (let i = 0; i < 600 && volley.phase !== "point"; i++) tennisStep(volley, h, 0, false);
  assert.equal(volley.call, "Let it bounce");

  const p = student({ drill: 4 });
  recordTennis(p, { drill: "serve", score: 9 }, true);
  assert.equal(p.drill, 4, "serve drills do not overwrite the target drill best");
});

test("the sports log keeps head-to-head, drill bests and the trick book", () => {
  const store = memory();
  assert.deepEqual(recordMatch("Party", true, store), [1, 0]);
  assert.deepEqual(recordMatch("Party", false, store), [1, 1]);
  assert.equal(h2hText(readLog(store).h2h.Party), "Head-to-head 1–1");
  assert.equal(h2hText([0, 0]), "First meeting");
  assert.equal(recordDrill("serve", 6, store), 6);
  assert.equal(recordDrill("serve", 3, store), 6);
  assert.equal(recordDrill("volley", 99, store), 10);
  assert.equal(recordDrill("bogus", 5, store), 0);
  assert.deepEqual(recordMoves("snow", ["360", "Lipslide"], store), ["360", "Lipslide"]);
  assert.deepEqual(recordMoves("snow", ["360", "50-50"], store), ["50-50"]);
  assert.deepEqual([...knownMoves("snow", store)].sort(), ["360", "50-50", "Lipslide"]);
  store.setItem("rocketsheep.sports", "{not json");
  assert.deepEqual(readLog(store).h2h, {});
  assert.match(trickBook("snow", new Set(["360"])), /1\/24 landed/);
});

const ride = (mode, k = 0, practice = false) => {
  const s = startEvent(mode, k, 1, {}, !practice, practice);
  s.delay = 0;
  return s;
};
function onRail(s, r) {
  s.d = r.d;
  s.x = r.x;
  s.speed = 16;
  s.next = s.lines.findIndex((l) => l.d > r.d);
}
test("rail balance: steering against the lean keeps you on, steering with it throws you off", () => {
  const steady = ride("snow", 2),
    wild = ride("snow", 2);
  const r = steady.rails[0];
  onRail(steady, r);
  onRail(wild, r);
  let fell = false;
  for (let i = 0; i < 300 && (steady.rail || i < 3); i++) {
    const u = steady.railTime > 0.4 ? -Math.sign(steady.tilt) * Math.min(1, Math.abs(steady.tilt) * 3) : 0;
    stepEvent(steady, h, { grab: true, u });
  }
  assert.match(steady.highlight, /Clean exit/);
  assert.equal(steady.cleanExits, 1);
  for (let i = 0; i < 300 && (wild.rail || i < 3); i++) {
    const u = wild.railTime > 0.4 ? Math.sign(wild.tilt) || 1 : 0;
    stepEvent(wild, h, { grab: true, u });
    if (/Lost balance/.test(wild.highlight)) fell = true;
  }
  assert(fell, "leaning into the tilt loses the rail");
  assert.match(wild.landing, /Lost balance/);
});

test("every barrier has an alternate rail line clear of the gate", () => {
  for (let k = 0; k < 3; k++) {
    const s = ride("snow", k);
    const hazards = s.lines.filter((l) => l.hazard);
    assert(hazards.length);
    for (const l of hazards) {
      const alt = s.rails.find((r) => r.alt && r.d < l.d && r.end > l.d);
      assert(alt, "an alternate line beside the barrier at " + l.d);
      assert(Math.abs(railX(alt, l.d) - l.lane) > 2.04 + 1, "the alt line passes clear of the bar");
    }
  }
});

test("the timing coach rewards a pop at the lip and on the kicker edge", () => {
  const air = (mode, place) => {
    const s = ride(mode);
    s.speed = 14;
    place(s);
    stepEvent(s, h, { jump: true });
    return s;
  };
  const surfAt = (off) => (s) => {
    s.d = 20;
    s.x = lineAt("surf", 20, 0) + off;
  };
  const perfect = air("surf", surfAt(-2.05)),
    early = air("surf", surfAt(-1.5)),
    flat = air("surf", surfAt(0));
  assert.equal(perfect.timing, "Perfect pop");
  assert.match(early.timing, /^Early/);
  assert.match(flat.timing, /^Flat/);
  assert(perfect.vy > early.vy && early.vy > flat.vy);
  assert.equal(perfect.pops, 1);
  const kick = air("snow", (s) => {
    s.d = s.ramps[0].d - 0.6;
    s.x = s.ramps[0].x;
  });
  assert.equal(kick.timing, "Perfect pop");
  const s = ride("surf");
  s.d = 20;
  s.x = lineAt("surf", 20, 0) - 2;
  assert.deepEqual(popWindow(s).ready, true);
});

test("practice keeps every heart, pays no medal and fills the trick book", () => {
  const s = ride("snow", 0, true);
  assert.equal(s.venue, 2);
  assert(s.practice && s.freestyle);
  for (let i = 0; i < 120 * 60 && !s.ended; i++) {
    const jump = !s.y && i % 90 === 0;
    stepEvent(s, h, { jump, spin: jump, grab: s.y > 0.6 && s.vy > 0 });
  }
  assert(s.ended);
  assert.equal(s.life, 3);
  assert.equal(medals(s), 0);
  assert(s.learned.size > 0);
  const names = new Set(MOVES.snow.map(([n]) => n));
  for (const move of s.learned) assert(names.has(move), move + " is in the move list");
});

test("landings are coached", () => {
  const s = ride("surf", 0, true);
  stepEvent(s, h, { jump: true, spin: true });
  for (let i = 0; i < 103; i++) stepEvent(s, h, {});
  assert.match(s.landing, /^Stomped/);
  const heavy = ride("surf", 0, true);
  stepEvent(heavy, h, { jump: true, grab: true });
  for (let i = 0; i < 103; i++) stepEvent(heavy, h, { grab: true });
  assert.match(heavy.landing, /^Heavy/);
});
