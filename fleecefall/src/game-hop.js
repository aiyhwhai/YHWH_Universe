// Macaron Run inside Fleecefall (E26): hop across eight floating macarons
// above the Story island. The course, the two drifting macarons, the
// landing ring and the GO / WAIT cue are the classic ones (src/skyways.js,
// src/motion.js), and the hop uses the classic ground movement, so jumps
// feel as they did. A fall costs three seconds and returns you to the gold
// checkpoint macaron.
import { tracks } from "../../src/skyways.js?v=7a6e4fad8998";
import { groundMove, pads, padX, hopCue } from "../../src/motion.js?v=621b9916d678";
import { sheep, group } from "../../src/models.js?v=d9f1f303d1fb";
import { skyDome, starField } from "./engine.js?v=8ce437efd0b3";
import { hopTier } from "./play-events.js?v=2c363df259cb";
import { t } from "./strings.js?v=cb73d9cee082";

const fresh = () => ({ vx: 0, vz: 0, vy: 0, ground: true, grace: 0, buffer: 0, flare: 0, steps: 0, impact: 0, spring: false, packReady: true });

/** One step of the run. Pure apart from `m` and `p`, so a Node test can play it. */
export function hopStep(run, m, p, dt, input) {
  if (run.delay > 0) {
    run.delay -= dt;
    return null;
  }
  run.time += dt;
  if (m.ground && run.standing >= 0) p.x += padX(run.standing, run.time) - padX(run.standing, run.time - dt);
  const ev = groundMove(m, p, dt, input, () => true, run);
  let out = ev.jump ? "jump" : null;
  if (ev.land) run.standing = ev.index;
  if (ev.index >= 0 && ev.index === run.score + 1) {
    run.score++;
    if (run.score === 3) run.checkpoint = 3;
    out = run.score === pads.length - 1 ? "finish" : "pad";
  }
  if (p.y < 11) {
    const a = pads[run.checkpoint];
    p.x = padX(run.checkpoint, run.time);
    p.y = a.y;
    p.z = a.z;
    Object.assign(m, fresh());
    run.penalty += 3;
    run.falls++;
    run.standing = run.checkpoint;
    run.score = run.checkpoint;
    run.delay = 0.68;
    out = "fall";
  }
  return out;
}
export const newHop = () => ({ time: 0, score: 0, standing: 0, checkpoint: 0, penalty: 0, falls: 0, delay: 0 });

export async function create(api, start) {
  const { T, control } = api;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 400);
  const sky = skyDome();
  sky.scale.setScalar(0.4);
  scene.add(sky, starField(api.phone ? 300 : 700, 300));
  const sun = new T.DirectionalLight("#fff1dd", 2.5);
  sun.position.set(-5, 12, 7);
  const rim = new T.DirectionalLight("#ffc6f0", 2.2);
  rim.position.set(4, 5, -8);
  scene.add(sun, rim, new T.HemisphereLight("#fff6ff", "#ff9ccf", 1.8));
  const course = tracks(scene);
  const walker = group(scene);
  const pilot = sheep(walker, api.pilot || "god", true);
  pilot.scale.setScalar(0.62);
  walker.rotation.y = Math.PI;
  const shadow = new T.Mesh(new T.CircleGeometry(0.42, 24), new T.MeshBasicMaterial({ color: "#2a1640", transparent: true, opacity: 0.3, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  api.show(scene, camera, { classic: true });
  const run = newHop();
  run.delay = 1.4;
  const m = fresh();
  const p = { x: pads[0].x, y: pads[0].y, z: pads[0].z };
  const cam = new T.Vector3(p.x, p.y + 5, p.z + 8);
  let done = false;
  let shown = 2;
  const self = {
    help: [
      [t("WASD or arrows"), t("Move")],
      [t("Space"), t("Jump; hold for a higher hop")],
      [t("Shift"), t("Run faster")],
      [t("GO / WAIT"), t("On a drifting macaron, jump on GO")],
      [t("Gamepad"), t("Stick moves, A jumps, X runs")],
    ],
    pad: [
      { id: "run", label: t("Run") },
      { id: "jump", label: t("Jump") },
    ],
    info: () => ({ x: p.x, y: p.y, z: p.z, score: run.score, standing: run.standing, falls: run.falls, time: run.time, delay: run.delay, done }),
    update(dt, now) {
      const mv = control.move;
      const x = (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0) || mv.x;
      const f = (control.held(["KeyW", "ArrowUp"]) ? 1 : 0) - (control.held(["KeyS", "ArrowDown"]) ? 1 : 0) || mv.y;
      const len = Math.hypot(x, f);
      const input = { x: len > 1 ? x / len : x, z: -(len > 1 ? f / len : f), fast: control.held(["ShiftLeft", "ShiftRight"], [2], "run"), held: control.held(["Space"], [0], "jump") };
      if (control.pressed(["Space"], [0], "jump")) m.buffer = 0.15;
      const size = api.renderer.getSize(new T.Vector2());
      camera.aspect = size.x / size.y;
      if (!done) {
        const before = run.delay;
        const steps = Math.max(1, Math.ceil(dt * 120));
        for (let j = 0; j < steps && !done; j++) {
          const ev = hopStep(run, m, p, dt / steps, input);
          if (ev === "finish") {
            done = true;
            api.sfx("win");
            setTimeout(finish, 800);
          } else if (ev === "pad") api.sfx("gate");
          else if (ev === "jump") api.sfx("tick");
          else if (ev === "fall") (api.sfx("miss"), api.toast(t("Checkpoint · +3 seconds")));
        }
        if (before > 0 && run.time === 0) {
          const n = Math.ceil(run.delay);
          if (n < shown && n > 0) (shown = n), api.call(String(n));
        } else if (before > 0 && shown) (shown = 0), api.sfx("go"), api.call(t("Go!")), setTimeout(() => api.call(""), 600);
      }
      course("hop", run, now / 1000);
      walker.position.set(p.x, p.y, p.z);
      const speed = Math.hypot(m.vx, m.vz);
      if (speed > 0.3) walker.rotation.y = Math.atan2(m.vx, m.vz);
      pilot.animate?.(now / 1000, !m.ground, m.ground ? m.steps : 1.2);
      const below = pads.findIndex((a, i) => Math.hypot(p.x - padX(i, run.time), p.z - a.z) < a.r + 0.06 && p.y >= a.y);
      shadow.visible = below >= 0;
      if (below >= 0) {
        shadow.position.set(p.x, pads[below].y + 0.06, p.z);
        shadow.material.opacity = 0.3 / (1 + Math.max(0, p.y - pads[below].y) * 0.4);
      }
      const want = new T.Vector3(p.x * 0.6, p.y + 5.6, p.z + 9.4);
      cam.lerp(want, api.reducedMotion ? 1 : Math.min(1, dt * 4));
      camera.position.copy(cam);
      camera.lookAt(p.x, p.y, p.z - 4);
      sky.position.copy(camera.position);
      const cue = m.ground ? hopCue(run.standing, run.time) : "";
      api.hint(cue === "GO" ? t("GO") : cue === "WAIT" ? t("WAIT") : "");
      api.stats([
        [t("Macarons"), run.score + "/" + (pads.length - 1)],
        [t("Time"), (run.time + run.penalty).toFixed(1)],
        [t("Falls"), String(run.falls), run.falls ? "hot" : ""],
      ]);
      api.bar(run.score / (pads.length - 1));
    },
  };
  function finish() {
    const total = run.time + run.penalty;
    api.finish({
      tier: hopTier(run.score, total, run.falls),
      time: Math.round(total * 1000),
      headline: t("Across in {s} s", { s: total.toFixed(1) }),
      targets: t("Cross all seven for bronze, under 24 s for silver, under 16 s with no falls for gold."),
      lines: [
        [t("Time"), run.time.toFixed(1) + " s"],
        [t("Falls"), String(run.falls) + (run.falls ? " · +" + run.penalty + " s" : "")],
      ],
    });
  }
  return self;
}
