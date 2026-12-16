// Rocket Circuit rebuilt inside Fleecefall (E5).
//
// Jetpack racing on the five classic tracks (src/aurora.js, drawn by
// src/race-view.js): two laps against four rivals with speed pads, charge
// cells, ramps with barrel rolls, slipstream, air-brake carving, candy items
// and a perfect-launch start. Two classes: the standard class and the faster
// Pulse class. A win is gold, second silver, third bronze.
import { startRace, raceStep, laps } from "../../src/aurora.js?v=002f5155c71d";
import { raceView } from "../../src/race-view.js?v=4993f58f2548";
import { useCandy } from "../../src/candy-race.js?v=359421ba2426";
import { sheep, group } from "../../src/models.js?v=d9f1f303d1fb";
import { skyDome, starField } from "./engine.js?v=97a785d0acb8";
import { circuitTier } from "./play-events.js?v=71ba16620396";
import { t } from "./strings.js?v=a7311e8a5a1d";

const stubIds = ["raceRank", "raceItem", "raceTip", "raceLap", "raceSpeed", "raceTimer", "raceSector", "raceLife", "raceInfo", "raceHUD", "boost"];
const starters = ["god", "party", "crazy", "coat", "astro", "lab", "sunny", "club"];

export async function create(api, start) {
  const { T, control } = api;
  // The classic race HUD writes into these elements; Fleecefall shows its own.
  const stub = document.createElement("div");
  stub.hidden = true;
  stub.innerHTML = stubIds.map((id) => (id === "raceItem" ? `<button id="${id}"></button>` : `<span id="${id}"></span>`)).join("") + '<svg id="courseMap"></svg>';
  document.body.append(stub);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 370);
  const sky = skyDome();
  sky.scale.setScalar(0.35);
  scene.add(sky, starField(api.phone ? 400 : 900, 300));
  const light = new T.DirectionalLight("#fff1dd", 2.45);
  light.position.set(-5, 9, 6);
  const rim = new T.DirectionalLight("#9cfaff", 3.3);
  rim.position.set(3, 4, -4);
  scene.add(light, rim, new T.HemisphereLight("#fff6ff", "#ffadff", 1.8));
  const walker = group(scene);
  const pilot = sheep(walker, api.pilot || "god", true);
  pilot.scale.setScalar(0.68);
  const view = raceView(scene, walker, camera);
  const run = startRace({ Life: 5, Speed: 5 }, starters.includes(api.pilot) ? api.pilot : "god", start.pulse ? 1 : 0, start.track);
  view.toggle(run);
  api.show(scene, camera, { classic: true });
  let done = false;
  const self = {
    help: [
      [t("A D or ← →"), t("Steer")],
      [t("Shift or W"), t("Boost while you have energy")],
      [t("Space or S"), t("Air brake; hold through a bend to carve, release to boost")],
      [t("E"), t("Use your candy item")],
      [t("Shift on the last beat"), t("Perfect launch")],
      [t("Gamepad"), t("Stick steers, RT boost, LT brake, X item")],
    ],
    pad: [
      { id: "boost", label: t("Boost") },
      { id: "brake", label: t("Brake") },
      { id: "item", label: t("Item") },
    ],
    // How much of the race is behind the pilot, for live heats (E20 feed).
    course: () => run.distance / ((run.course?.length || 1) * laps),
    info: () => ({ distance: run.distance, place: run.place, lap: run.splits.length + 1, life: run.life, time: run.time, delay: run.delay, done }),
    update(dt, now) {
      const m = control.move;
      const axis = Math.max(-1, Math.min(1, (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0) || (Math.abs(m.x) > 0.12 ? m.x : 0)));
      const boost = control.held(["ShiftLeft", "ShiftRight", "KeyW", "ArrowUp"], [7], "boost") || (control.device !== "keyboard" && m.y > 0.6);
      const brake = control.held(["Space", "KeyS", "ArrowDown"], [6], "brake") || (control.device !== "keyboard" && m.y < -0.62);
      if (control.pressed(["KeyE"], [2], "item") && useCandy(run)) api.sfx("gate");
      const size = api.renderer.getSize(new T.Vector2());
      camera.aspect = size.x / size.y;
      if (!done) {
        const steps = Math.max(1, Math.ceil(dt * 120));
        for (let j = 0; j < steps; j++) {
          const ev = raceStep(run, dt / steps, axis, boost, brake);
          if (ev === "finish") {
            done = true;
            setTimeout(finish, 900);
            break;
          }
          if (ev === "tick") api.sfx("tick");
          else if (ev === "go") api.sfx("go");
          else if (ev === "pad" || ev === "cell" || ev === "lap") api.sfx("gate");
          else if (ev === "wall") api.sfx("miss");
        }
      }
      view.draw(run, pilot, done ? 0 : dt, now, { still: api.reducedMotion, trail: 0 });
      sky.position.copy(camera.position);
      api.stats([
        [t("Place"), run.place + "/5"],
        [t("Lap"), Math.min(2, run.splits.length + 1) + "/2"],
        [t("Time"), run.time.toFixed(2)],
        [t("km/h"), String(Math.round(run.speed * 3.6))],
        [t("Shield"), "♥ " + run.life, run.life <= 1 ? "hot" : ""],
        [t("Item"), run.stars >= 3 ? "Nova" : run.item || "–"],
      ]);
      api.bar(run.energy);
      api.call(document.getElementById("raceInfo")?.textContent || "");
    },
    dispose() {
      view.toggle(null);
      stub.remove();
    },
  };
  function finish() {
    const crashed = run.life <= 0;
    api.finish({
      tier: crashed ? 0 : circuitTier(run.place),
      time: Math.round(run.time * 1000),
      headline: crashed ? t("Out of shield") : "P" + run.place + " · " + run.time.toFixed(2) + " s",
      targets: t("Finish with shield left for bronze, a podium for silver, a win for gold."),
      lines: [
        ...run.splits.map((v, i) => [t("Lap {n}", { n: i + 1 }), (v - (run.splits[i - 1] || 0)).toFixed(2) + " s"]),
        [t("Speed pads"), String(run.pads)],
        [t("Barrel rolls"), String(run.rolls)],
        [t("Shield left"), String(Math.max(0, run.life))],
      ],
    });
  }
  return self;
}
