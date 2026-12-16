// Comet Wing rebuilt inside Fleecefall (E9).
//
// The classic flight (src/starwing.js) and its gate courses (src/starwing-view.js):
// three routes of ten gates, a goal to clear, a par time for three stars,
// drifting gates on the later routes, jet boost and air brake. Stars are the
// medal: one for clearing, two for every gate, three for every gate inside par.
// The best flight of each route is kept on this device and flown as a ghost.
import { courses, beginFlight, flyStep, gateX } from "../../src/starwing.js?v=68db5bf9b1f2";
import { wingView } from "../../src/starwing-view.js?v=6df317bd0943";
import { sheep, group } from "../../src/models.js?v=d9f1f303d1fb";
import { skyDome, starField } from "./engine.js?v=e949e7e6704a";
import { t } from "./strings.js?v=ec22aa107e2e";

export async function create(api, start) {
  const { T, control } = api;
  const stage = start.stage;
  const c = courses[stage];
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(56, 1, 0.1, 2000);
  const sky = skyDome();
  sky.material.uniforms.top.value.set("#140a46");
  sky.material.uniforms.mid.value.set(c.sky);
  sky.material.uniforms.bottom.value.set(c.hue);
  scene.add(sky, starField(api.phone ? 400 : 900, 520));
  const light = new T.DirectionalLight("#fff1dd", 2.45);
  light.position.set(-5, 9, 6);
  const rim = new T.DirectionalLight("#9cfaff", 3.3);
  rim.position.set(3, 4, -4);
  scene.add(light, rim, new T.HemisphereLight("#fff6ff", "#ffadff", 1.8));
  scene.fog = new T.FogExp2(c.sky, 0.0075);
  const walker = group(scene);
  const pilot = sheep(walker, api.pilot || "god", true);
  pilot.rotation.order = "YXZ";
  const hud = document.createElement("div");
  hud.hidden = true;
  const view = wingView(scene, camera, walker, hud, () => {});
  const run = beginFlight(stage, {});
  const best = api.local("ghost-" + stage);
  if (best && Array.isArray(best.trace) && best.trace.length >= 6 && best.trace.length <= 2400 && best.trace.every(Number.isInteger)) run.ghost = best.trace;
  view.toggle(run);
  api.show(scene, camera, { classic: true });
  let done = false;
  let shown = -1;
  const self = {
    help: [
      [t("A D or ← →"), t("Steer left and right")],
      [t("W S or ↑ ↓"), t("Climb and dive")],
      [t("Shift"), t("Jet boost when the meter is full")],
      [t("Space"), t("Air brake")],
      [t("Gamepad"), t("Stick steers, X boosts, A brakes")],
    ],
    pad: [
      { id: "boost", label: t("Boost") },
      { id: "brake", label: t("Brake") },
    ],
    // Gates flown, for live heats (E20 feed).
    course: () => run.next / run.gates.length,
    info: () => ({ d: run.d, x: run.x, y: run.y, next: run.next, score: run.score, time: run.time, ended: run.ended, delay: run.delay }),
    update(dt, now) {
      const m = control.move;
      const kx = (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0);
      const ky = (control.held(["KeyW", "ArrowUp"]) ? 1 : 0) - (control.held(["KeyS", "ArrowDown"]) ? 1 : 0);
      const u = kx || (Math.abs(m.x) > 0.12 ? m.x : 0);
      const v = ky || (Math.abs(m.y) > 0.12 && control.device !== "keyboard" ? m.y : 0);
      const size = api.renderer.getSize(new T.Vector2());
      camera.aspect = size.x / size.y;
      camera.updateProjectionMatrix();
      if (!done) {
        const before = run.next;
        const finished = view.frame(run, pilot, dt, now, u, v, control.held(["ShiftLeft", "ShiftRight"], [2], "boost"), control.held(["Space"], [0], "brake"), api.reducedMotion, 0);
        if (run.next > before) api.sfx(run.last === "miss" ? "miss" : "gate");
        if (finished) {
          done = true;
          setTimeout(finish, 600);
        }
      } else view.frame(run, pilot, 0, now, 0, 0, false, false, api.reducedMotion, 0);
      const c3 = Math.ceil(run.delay);
      if (run.delay > 0 && c3 !== shown) {
        shown = c3;
        api.sfx("tick");
      } else if (!run.delay && shown > 0) {
        shown = 0;
        api.sfx("go");
      }
      const gate = run.gates[Math.min(run.next, run.gates.length - 1)];
      api.stats([
        [t("Gates"), run.score + "/" + run.gates.length],
        [t("Time"), (run.time + run.penalty).toFixed(1) + " s"],
        [t("Par"), c.par + " s"],
        [t("km/h"), String(Math.round(run.speed * 3.6))],
      ]);
      api.bar(run.charge);
      api.call(
        run.delay
          ? String(Math.ceil(run.delay))
          : run.flash
            ? { miss: t("Miss · +2 s"), perfect: t("Bullseye!"), hit: t("Gate clear") }[run.last] || ""
            : "",
      );
      const dx = gateX(gate, run.time) - run.x, dy = gate.y - run.y;
      api.hint(run.ended ? "" : t("Gate {n} · {m} m", { n: Math.min(run.next + 1, run.gates.length), m: Math.max(0, Math.ceil(gate.d - run.d)) }) + " " + (Math.abs(dx) > 0.8 ? (dx > 0 ? "→" : "←") : "") + (Math.abs(dy) > 0.8 ? (dy > 0 ? "↑" : "↓") : ""));
    },
    dispose() {},
  };
  function finish() {
    const total = run.time + run.penalty;
    let kept = false;
    if (run.cleared && (!best || total < best.time)) {
      api.local("ghost-" + stage, { time: total, trace: run.trace });
      kept = true;
    }
    api.finish({
      tier: run.stars,
      time: Math.round(total * 1000),
      score: run.score,
      headline: t("{n} of {m} gates", { n: run.score, m: run.gates.length }) + " · " + total.toFixed(1) + " s",
      targets: t("Clear {goal} gates for bronze, all ten for silver, all ten inside {par} s for gold.", { goal: c.goal, par: c.par }),
      lines: [
        [t("Bullseyes"), String(run.perfect)],
        [t("Longest streak"), String(run.longest)],
        [t("Penalties"), "+" + run.penalty + " s"],
        kept ? [t("Ghost"), t("Saved: race it next time")] : null,
      ],
    });
  }
  return self;
}
