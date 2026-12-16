import test from "node:test";
import assert from "node:assert/strict";
import { startEvent, stepEvent, medals, lineAt } from "../src/festival.js";
import { barrel, railX } from "../src/freestyle.js";

const dt = 1 / 120;
function ride(mode, k = 0) {
  const s = startEvent(mode, k, 1, {}, true);
  s.delay = 0;
  return s;
}
function ticks(s, n, input = {}) {
  for (let i = 0; i < n; i++) stepEvent(s, dt, input);
}

test("big takeoffs reward sustained spins, directional grabs and clean releases", () => {
  const s = ride("snow");
  s.d = s.ramps[0].d - 1;
  s.speed = 16;
  stepEvent(s, dt, { jump: true, spin: true, u: 1, grab: true });
  ticks(s, 74, { spin: true, grab: true });
  assert.equal(s.rot, 1);
  assert.ok(s.spinning);
  ticks(s, 72);
  assert.match(s.highlight, /720 \+ Tail grab/);
  assert.equal(s.moves, 1);
  assert.ok(s.style > 900);
  assert.equal(s.peak, s.style);
  assert.ok(!s.slide);
});
test("a late rotation breaks the combo, a heavy landing costs points", () => {
  const s = ride("surf");
  s.mult = 4;
  s.link = 2;
  stepEvent(s, dt, { jump: true });
  ticks(s, 50);
  stepEvent(s, dt, { spin: true });
  ticks(s, 45);
  assert.match(s.highlight, /Late rotation/);
  assert.equal(s.mult, 1);
  assert.equal(s.style, 0);
  assert.ok(s.recover > 0);
  const compare = (hold) => {
    const surf = ride("surf");
    stepEvent(surf, dt, { jump: true, grab: true });
    ticks(surf, 75, { grab: true });
    ticks(surf, 20, { grab: hold });
    return surf.style;
  };
  assert.ok(compare(true) < compare(false));
});
test("a grind follows the sloped rail and can be popped into a flip", () => {
  const s = ride("snow"),
    r = s.rails[0];
  s.d = r.d;
  s.speed = 16;
  s.x = r.x;
  ticks(s, 55, { grab: true });
  assert.ok(s.rail);
  assert.ok(s.grindTime > 0.4);
  assert.ok(Math.abs(s.x - railX(r, s.d)) < 0.001);
  stepEvent(s, dt, { jump: true, spin: true, v: -1 });
  assert.ok(!s.rail && s.vy > 11);
  assert.match(s.highlight, /Rail pop/);
  ticks(s, 131);
  assert.equal(s.moves, 2);
  assert.match(s.highlight, /Flip/);
  assert.equal(s.mult, 3);
});
test("only an open pocket grants tube time, pumping with full charge boosts", () => {
  const s = ride("surf");
  s.d = 46;
  s.speed = 14;
  s.next = 1;
  s.x = lineAt("surf", 46, 0);
  assert.equal(barrel(s.d, 0), 1);
  ticks(s, 90, { grab: true });
  assert.ok(s.barrelTime > 0.68);
  assert.match(s.highlight, /Tube ride/);
  const duration = s.barrelTime;
  ticks(s, 18);
  assert.equal(s.barrelTime, duration);
  assert.equal(s.tube, 0);
  s.drive = 1;
  stepEvent(s, dt, { boost: true });
  assert.ok(s.surge > 1.9 && s.drive === 0);
});
test("rotations can chain, but spamming a single move pays less", () => {
  const s = ride("snow");
  s.x = 5;
  const turn = (v) => {
    const score = s.style;
    stepEvent(s, dt, { jump: true, spin: true, v });
    ticks(s, 94);
    return s.style - score;
  };
  const first = turn(0),
    repeat = turn(0),
    flip = turn(-1);
  assert.ok(repeat < first && flip > first);
});
for (const id of ["snow", "surf"])
  for (let level = 0; level < 3; level++) {
    test(
      id + " freestyle " + level + " can earn gold with starter gear",
      () => {
        const s = ride(id, level);
        let count = 0;
        for (let i = 0; i < 120 * 90 && !s.ended; i++) {
          const next = s.lines[s.next];
          const target =
            id === "surf"
              ? lineAt(id, s.d + s.speed * 0.18, level)
              : next?.lane || 0;
          const jump =
            !(s.y || s.recover || s.slide) &&
            (!next?.hazard ||
              next.d - s.d < 0.4 * s.speed ||
              next.d - s.d > 1.2 * s.speed);
          if (jump) count++;
          stepEvent(s, dt, {
            u: (target - s.x) * 0.82,
            jump,
            v: jump && count % 2 ? -1 : 0,
            spin: jump,
            grab: s.y > 0.6 && s.vy > 0,
          });
        }
        assert.equal(
          medals(s),
          3,
          "Hearts " + s.life + " score " + s.style + " goal " + s.styleGoal,
        );
        assert.ok(s.ended && s.cleared);
        assert.equal(s.venue, 1);
      },
    );
  }

test("Backflips and side rolls bank on landing for surf and snow", () => {
  for (const mode of ["surf", "snow"])
    for (const [axes, name] of [
      [{ v: 1 }, /Backflip/],
      [{ u: 1, v: 1 }, mode === "surf" ? /Twisted backflip/ : /Rodeo 360/],
      [{ u: -1, v: -1 }, mode === "surf" ? /Twisted front flip/ : /Misty 360/],
      [{ u: 1 }, mode === "surf" ? /Barrel roll/ : /Cork roll/],
    ]) {
      const s = ride(mode);
      stepEvent(s, dt, { jump: true, spin: true, ...axes });
      ticks(s, 103);
      assert.match(s.highlight, name);
      assert.ok(s.style > 0);
    }
});
test("A quick lip cut-off scores without a jump", () => {
  const s = ride("surf");
  s.x = lineAt("surf", 0, 0) - 1.77;
  s.speed = 14;
  stepEvent(s, dt, { spin: true });
  assert.match(s.highlight, /Cut-off/);
  assert.ok(s.style > 0);
});
test("Switch rail stances and presses cash out on release", () => {
  for (const [keys, move] of [
    [{ spin: true }, /Switch slide/],
    [{ v: -1 }, /Nosepress/],
    [{ v: 1 }, /Tailpress/],
    [{ u: 1, v: 1 }, /Bluntslide/],
    [{ u: -1, v: -1 }, /Noseblunt/],
    [{ u: 1 }, /Lipslide/],
    [{ u: -1 }, /50-50/],
  ]) {
    const s = ride("snow");
    const r = s.rails[0];
    s.d = r.d;
    s.x = r.x;
    s.speed = 16;
    ticks(s, 15, { grab: true });
    ticks(s, 23, { grab: true, ...keys });
    ticks(s, 1);
    assert.match(s.highlight, move);
    assert.ok(s.style > 0 && !s.rail);
  }
});

test("Link a bottom turn to a grabbed roundhouse cutback", () => {
  const s = ride("surf");
  s.d = 20;
  s.speed = 14;
  s.turn = 7;
  s.vx = -6;
  s.x = lineAt("surf", 20, 0) + 2.05;
  stepEvent(s, dt, { u: -1 });
  assert.equal(s.lastMove, "Bottom turn");
  ticks(s, 103, { u: -1 });
  s.turn = -7;
  s.vx = 6;
  s.x = lineAt("surf", s.d, 0) - 2.15;
  stepEvent(s, dt, { u: 1, grab: true });
  assert.equal(s.lastMove, "Roundhouse cutback");
});
test("Chain three completed stance changes and land the rail 540", () => {
  const s = ride("snow");
  const r = s.rails[0];
  s.d = r.d;
  s.x = r.x;
  s.speed = 12;
  ticks(s, 14, { grab: true });
  for (let i = 0; i < 3; i++) {
    ticks(s, 1, { grab: true, spin: true });
    ticks(s, 34, { grab: true });
  }
  ticks(s, 1);
  assert.equal(s.lastMove, "Rail 540");
});
