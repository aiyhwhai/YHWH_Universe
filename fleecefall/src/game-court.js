// Cloud Court rebuilt inside Fleecefall (E6, E7).
//
// Sky Tennis keeps the classic game's rules and physics (src/tennis.js): the
// serve toss, charged returns, topspin, lobs, slices, drop shots, volleys,
// Star Smash, Comet Drive and Orbit Save, the four Sky Cup opponents and the
// Star Tour courts with their surfaces. The classic court and stadium
// (src/court.js) draw it, floating in Fleecefall's sky with the player's own
// pilot. Medals: a win is bronze, a win conceding little is silver or gold.
import { match, tennisStep, points, armDrive, opponentFor, tour } from "../../src/tennis.js?v=6b267296c705";
import { courts } from "../../src/galaxy.js?v=d8a9d0622d9e";
import { court, courtCue } from "../../src/court.js?v=e92bc8c8da2d";
import { sheep } from "../../src/models.js?v=d9f1f303d1fb";
import { skyDome, starField } from "./engine.js?v=97a785d0acb8";
import { courtTier } from "./play-events.js?v=2c363df259cb";
import { t } from "./strings.js?v=cb73d9cee082";

const pilots = ["god", "party", "crazy", "coat", "astro", "lab", "sunny", "club"];

export async function create(api, start) {
  const { T, control } = api;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(56, 1, 0.1, 2000);
  const sky = skyDome();
  const op = start.venue ? courts[start.venue] : tour[start.stage || 0];
  sky.material.uniforms.top.value.set("#0b0630");
  sky.material.uniforms.mid.value.set(op.edge || "#3b1d7a");
  sky.material.uniforms.bottom.value.set(op.paint || "#ff9ad8");
  scene.add(sky, starField(api.phone ? 400 : 900, 520));
  const light = new T.DirectionalLight("#fff1dd", 2.45);
  light.position.set(-5, 39, 6);
  const rim = new T.DirectionalLight("#9cfaff", 3.3);
  rim.position.set(3, 34, -4);
  scene.add(light, rim, new T.HemisphereLight("#fff6ff", "#ffadff", 1.8));
  scene.fog = new T.FogExp2("#9172cc", 0.0046);
  const field = court(scene);
  const player = sheep(field.root, pilots.includes(api.pilot) ? api.pilot : api.pilot || "god", true);
  player.scale.setScalar(0.68);
  player.rotation.order = "YXZ";
  api.show(scene, camera, { classic: true });

  let run = match(start.stage || 0, 0, 0, start.venue || 0, start.drill ?? false);
  let swing = false;
  let done = false;
  let pan = 0;
  let clock = 0;
  const help = [
    [t("A D or ← →, W S or ↑ ↓"), t("Run around your half")],
    [t("Space"), t("Toss and serve; tap again at the top for pace. Hit; hold to charge and steer to aim")],
    [t("W + Space / S + Space"), t("Topspin into the corners / lob")],
    [t("X"), t("Slice; back + slice plays a drop shot")],
    [t("Shift"), t("Dash to a wide ball")],
    [t("E"), t("Comet Drive when the meter is full")],
    [t("Gamepad"), t("Stick moves, A hits, X slices, B dashes, Y drives")],
  ];
  const self = {
    help,
    pad: [
      { id: "hit", label: t("Hit") },
      { id: "slice", label: t("Slice") },
      { id: "dash", label: t("Dash") },
      { id: "drive", label: t("Drive") },
    ],
    info: () => ({ phase: run.phase, score: run.score, opponent: run.opponent, rally: run.rally, x: run.x, z: run.z, ball: { ...run.ball }, incoming: run.incoming, drive: run.drive, finished: done }),
    update(dt, now) {
      clock += dt;
      const m = control.move;
      const u = Math.max(-1, Math.min(1, (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0) || (Math.abs(m.x) > 0.15 ? m.x : 0)));
      const w = Math.max(-1, Math.min(1, (control.held(["KeyS", "ArrowDown"]) ? 1 : 0) - (control.held(["KeyW", "ArrowUp"]) ? 1 : 0) || (Math.abs(m.y) > 0.15 && control.device !== "keyboard" ? -m.y : 0)));
      if (control.pressed(["Space", "Enter"], [0], "hit")) swing = true;
      if (control.pressed(["KeyX"], [2], "slice")) swing = "slice";
      if (control.pressed(["KeyE"], [3], "drive") && armDrive(run)) api.sfx(run.armed ? "gate" : "deny");
      if (!done) {
        const steps = Math.max(1, Math.ceil(dt * 120));
        for (let j = 0; j < steps && !done; j++) {
          const ev = tennisStep(run, dt / steps, u, swing, {
            held: control.held(["Space", "KeyX"], [0, 2], "hit") || control.held([], [], "slice"),
            slice: control.held(["KeyX"], [2], "slice") || swing === "slice",
            dash: control.held(["ShiftLeft", "ShiftRight"], [1], "dash"),
            spin: w,
          });
          swing = false;
          if (ev === "finish") {
            done = true;
            setTimeout(finish, 700);
          } else if (ev === "hit" || ev === "toss") api.sfx("hit");
          else if (ev === "won") api.sfx("gate");
          else if (ev === "lost") api.sfx("miss");
        }
      }
      player.position.set(run.x, player.position.y, run.z);
      field.draw(run, player, now, 0);
      const desired = run.x * 0.087 + run.ball.x * 0.041;
      pan = api.reducedMotion ? 0 : pan + (desired - pan) * Math.min(1, dt * 5.4);
      const size = api.renderer.getSize(new T.Vector2());
      camera.aspect = size.x / size.y;
      const fov = Math.max(size.y < 490 ? 65 : 56, (2 * Math.atan(6.08 / (camera.aspect * 14.6)) * 180) / Math.PI);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.position.set(pan, 42.9, 14.4);
      camera.lookAt(pan, 30.58, 0.92);
      const [a, b] = points(run);
      const [cue, sub] = courtCue(run);
      api.stats([
        [run.drill ? t("Hits") : t("You"), String(a)],
        [run.drill ? t("Ball") : opponentFor(run).name, String(b)],
        !run.drill ? [t("Drive"), Math.floor(run.drive) + "%", run.drive >= 100 ? "good" : ""] : null,
        [t("Rally"), String(run.rally)],
      ]);
      api.call(cue);
      api.hint(sub);
      api.bar(run.drill ? null : Math.min(1, run.drive / 100));
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose?.();
      });
    },
  };
  function finish() {
    const won = run.drill ? run.score >= 3 : run.score > run.opponent;
    const tier = run.drill ? 0 : courtTier(run.stage, run.score, run.opponent);
    const lines = [
      [t("Points"), run.score + " – " + run.opponent],
      [t("Longest rally"), String(run.longest || 0)],
      run.aces ? [t("Aces"), String(run.aces)] : null,
      run.volleys ? [t("Volleys"), String(run.volleys)] : null,
      run.smashes ? [t("Star Smashes"), String(run.smashes)] : null,
      run.drives ? [t("Comet Drives"), String(run.drives)] : null,
      [t("Match time"), Math.round(clock) + " s"],
    ];
    if (run.drill) {
      const key = start.drill === true ? "target" : start.drill;
      let best = false;
      api.progress((p) => {
        const drills = p.drills && typeof p.drills === "object" ? p.drills : {};
        best = run.score > (drills[key] | 0);
        drills[key] = Math.max(drills[key] | 0, run.score);
        return { ...p, drills };
      });
      return api.finish({
        practice: true,
        tier: run.score >= 8 ? 3 : run.score >= 6 ? 2 : run.score >= 3 ? 1 : 0,
        best,
        headline: t("{n} of 10", { n: run.score }),
        note: t("Drills keep your best on the game card. They pay no Wool."),
        targets: t("Bronze at 3, silver at 6, gold at 8 of 10."),
        lines,
      });
    }
    api.finish({
      tier,
      score: run.score,
      time: Math.round(run.time * 1000),
      headline: (won ? t("You win") : t("{name} wins", { name: opponentFor(run).name })) + " · " + run.score + "–" + run.opponent,
      targets: run.stage ? t("Bronze for a win, silver conceding two points or fewer, gold conceding none.") : t("Bronze for a win, silver conceding three points or fewer, gold conceding one or none."),
      lines,
    });
  }
  return self;
}
