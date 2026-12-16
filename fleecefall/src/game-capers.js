// Comet Capers inside Fleecefall (E12): the classic side-scrolling chapters,
// played on the frame. The rules are the classic pure step (src/capers.js) and
// the levels are drawn by the classic view (src/capers-view.js), so a chapter
// plays exactly as it did; Fleecefall adds the frame's HUD, pause, touch and
// gamepad controls, the medal ladder and the finish claim.
import { adventure, capersStep, chapters } from "../../src/capers.js?v=3b8a0a09c258";
import { capersView } from "../../src/capers-view.js?v=b5a3a9fe9003";
import { sheep, group } from "../../src/models.js?v=d9f1f303d1fb";
import { skyDome, starField } from "./engine.js?v=e949e7e6704a";
import { capersTier } from "./play-events.js?v=e22c88f5b6f7";
import { t, N_ } from "./strings.js?v=ec22aa107e2e";

const cues = { flag: N_("Checkpoint!"), shield: N_("Star shield!"), respawn: N_("Back in action") };
const sounds = { jump: "tick", pack: "go", spring: "go", flag: "win", spark: "gate", shield: "win", bounce: "hit", respawn: "miss", block: "hit" };

export async function create(api, start) {
  if (start.hop) return (await import("./game-hop.js?v=6204d36b91c8")).create(api, start);
  const { T, control } = api;
  const level = chapters[start.chapter];
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(55, 1, 0.1, 420);
  const sky = skyDome();
  sky.scale.setScalar(0.4);
  scene.add(sky, starField(api.phone ? 300 : 700, 320));
  scene.fog = new T.Fog(new T.Color(level.tint).multiplyScalar(0.35), 60, 190);
  const sun = new T.DirectionalLight("#fff3e0", 2.6);
  sun.position.set(-6, 12, 9);
  const rim = new T.DirectionalLight(level.strip || "#9cfaff", 2.2);
  rim.position.set(5, 4, -6);
  scene.add(sun, rim, new T.HemisphereLight("#fff6ff", level.tint, 1.7));
  const walker = group(scene);
  const pilot = sheep(walker, api.pilot || "god", true);
  pilot.scale.setScalar(0.7);
  const view = capersView(scene, camera, walker);
  const run = adventure(start.chapter, 3);
  view.toggle(run);
  api.show(scene, camera, { classic: true });
  let delay = 1.2;
  let done = false;
  let jumpQueued = false;
  const self = {
    help: [
      [t("A D or ← →"), t("Run")],
      [t("Space, W or ↑"), t("Jump; jump again in the air for the rocket pack")],
      [t("Hold jump"), t("Jump higher, and bounce higher off a bug")],
      [t("Shift"), t("Sprint")],
      [t("Land on a bug"), t("Stomp it; every tenth star gives a shield")],
      [t("Gamepad"), t("Stick runs, A jumps, X sprints")],
    ],
    pad: [
      { id: "sprint", label: t("Sprint") },
      { id: "jump", label: t("Jump") },
    ],
    // How far along the chapter, for live heats (E20 feed).
    course: () => run.x / run.goal,
    info: () => ({ x: run.x, goal: run.goal, life: run.life, score: run.score, time: run.time, floor: run.floor, done }),
    update(dt, now) {
      const m = control.move;
      const axis = Math.max(-1, Math.min(1, (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0) || (Math.abs(m.x) > 0.15 ? m.x : 0)));
      const jumpKeys = ["Space", "KeyW", "ArrowUp"];
      if (control.pressed(jumpKeys, [0], "jump")) jumpQueued = true;
      const held = control.held(jumpKeys, [0], "jump");
      const sprint = control.held(["ShiftLeft", "ShiftRight"], [2], "sprint");
      const size = api.renderer.getSize(new T.Vector2());
      camera.aspect = size.x / size.y;
      if (delay > 0) {
        delay -= dt;
        if (delay <= 0) (api.sfx("go"), api.call(t("Go!")), setTimeout(() => api.call(""), 600));
      } else if (!done) {
        const steps = Math.max(1, Math.ceil(dt * 120));
        for (let j = 0; j < steps; j++) {
          const e = capersStep(run, dt / steps, axis, jumpQueued, held, sprint);
          jumpQueued = false;
          if (e === "finish") {
            done = true;
            api.sfx(run.cleared ? "win" : "miss");
            setTimeout(finish, 700);
            break;
          }
          if (e && sounds[e]) api.sfx(sounds[e]);
          if (cues[e]) api.toast(t(cues[e]));
        }
      }
      view.draw(run, pilot, dt, now / 1000);
      sky.position.copy(camera.position);
      const reach = Math.min(100, Math.max(0, Math.floor((run.x / run.goal) * 100)));
      api.stats([
        [t("Hearts"), "♥ " + Math.max(0, run.life), run.life <= 1 ? "hot" : ""],
        [t("Stars"), run.score + "/" + run.pickups.length],
        [t("Bugs"), String(run.stomps)],
        [t("Time"), run.time.toFixed(1)],
      ]);
      api.bar(reach / 100);
      api.hint(run.floor < 0 && run.charge ? t("Rocket pack ready") : "");
    },
    dispose() {
      view.toggle(null);
    },
  };
  function finish() {
    const total = run.pickups.length;
    const tier = capersTier(!!run.cleared, run.score, total, run.life, run.full);
    api.finish({
      tier,
      time: Math.round(run.time * 1000),
      score: run.score,
      headline: run.cleared ? t("{name} cleared", { name: level.name }) : t("Out of hearts at {n}%", { n: Math.floor((run.x / run.goal) * 100) }),
      targets: t("Clear for bronze, 60% of the stars for silver, 85% and no hearts lost for gold."),
      lines: [
        [t("Stars"), run.score + "/" + total],
        [t("Bugs stomped"), String(run.stomps)],
        [t("Hearts left"), String(Math.max(0, run.life)) + "/" + run.full],
        [t("Time"), run.time.toFixed(1) + " s"],
      ],
    });
  }
  return self;
}
