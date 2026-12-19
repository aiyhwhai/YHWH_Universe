// The Star Festival inside Fleecefall (E22, and the Sport games E8 rides on):
// Sunbreak Surf, Snowboard Downhill, Echo Bloom and Nova Bounce. Rules and
// courses are the classic ones (src/festival.js, src/freestyle.js) and the
// classic view draws them with its own riding HUD (src/festival-view.js and
// src/festival.css), so the surf and snow coaching, the pop bar and the rail
// balance needle read as they did. Fleecefall adds the frame: pause, touch
// and gamepad, results and the finish claim.
import { startEvent, medals, gameAt, riding, targetFor } from "../../src/festival.js?v=853baad2ba69";
import { eventView } from "../../src/festival-view.js?v=6b01e1ad7d99";
import { sheep, group } from "./classic-sheep.js?v=38dc8a9fefa5";
import { skyDome, starField } from "./engine.js?v=85c94c8fea74";
import { t } from "./strings.js?v=410b006c0d88";

const sheets = [new URL("../../src/experience.css?v=6304b7b6b53f", import.meta.url).href];
const sheet = new URL("../../src/festival.css?v=b09efd90b71c", import.meta.url).href;
const css = `
#play .festivalUi{position:absolute;inset:0;pointer-events:none}
#play .festivalUi #eventHUD{position:absolute;inset:0}
#play .festivalUi #eventHUD,#play .festivalUi #eventHUD *{font-family:"Lilita One",Nunito,system-ui,sans-serif}
#play .festivalUi #eventHUD .petals button{pointer-events:auto}
/* Fleecefall's frame owns the top left (title) and top right (pause), so the
   riding HUD lines up under it. --ffTop is the bottom of the frame's top bar,
   kept current by the game, and --pad matches the frame's 12px margin. */
#play .festivalUi{--ffTop:61px;--pad:max(12px,env(safe-area-inset-left))}
#play .festivalUi .rideScore{left:var(--pad)!important;top:calc(var(--ffTop) + 10px)!important}
#play .festivalUi .rideCoach{left:var(--pad)!important;top:calc(var(--ffTop) + 112px)!important;width:180px}
@media (max-width:710px){
  #play .festivalUi .raceBar{top:calc(var(--ffTop) + 6px)!important;left:var(--pad)!important;right:max(12px,env(safe-area-inset-right))!important;min-width:0;transform:none}
  #play .festivalUi .racePrompt:not(:empty){top:calc(var(--ffTop) + 64px)!important}
  #play .festivalUi .rideScore{top:calc(var(--ffTop) + 64px)!important}
  #play .festivalUi #eventHUD:has(.rideScore) .racePrompt:not(:empty){left:auto!important;right:max(12px,env(safe-area-inset-right))!important;transform:none!important}
  #play .festivalUi .rideCoach{top:calc(var(--ffTop) + 146px)!important;width:150px}
}
@media (max-height:500px) and (min-width:711px){
  #play .festivalUi .rideCoach{top:calc(var(--ffTop) + 76px)!important;width:150px}
}
`;

export async function create(api, start) {
  const { T, control } = api;
  // The classic sheet styles the riding HUD; it comes and goes with the game.
  const links = [sheet, ...sheets].map((href) => Object.assign(document.createElement("link"), { rel: "stylesheet", href }));
  const style = document.createElement("style");
  style.textContent = css;
  const host = document.createElement("div");
  host.className = "festivalUi";
  // The classic sheets key the riding HUD off #game[data-event].
  host.id = "game";
  const hud = document.createElement("section");
  hud.id = "eventHUD";
  host.append(hud);
  document.head.append(...links);
  document.getElementById("play").append(style, host);
  // Keep the riding HUD under the frame's top bar, which grows when a long
  // title wraps on a narrow screen.
  const top = document.querySelector("#play .pTop");
  const place = () => top && host.style.setProperty("--ffTop", Math.round(top.getBoundingClientRect().bottom) + "px");
  const watchTop = typeof ResizeObserver === "function" ? new ResizeObserver(place) : null;
  if (top) watchTop?.observe(top);
  addEventListener("resize", place);
  place();
  await Promise.race([Promise.all(links.map((l) => new Promise((done) => (l.onload = l.onerror = done)))), new Promise((done) => setTimeout(done, 2000))]);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(57, 1, 0.1, 900);
  const sky = skyDome();
  sky.scale.setScalar(0.6);
  scene.add(sky, starField(api.phone ? 400 : 900, 420));
  const sun = new T.DirectionalLight("#fff1dd", 2.5);
  sun.position.set(-6, 12, 8);
  const rim = new T.DirectionalLight("#9cfaff", 2.4);
  rim.position.set(5, 5, -6);
  scene.add(sun, rim, new T.HemisphereLight("#fff6ff", "#8fd8ff", 1.8));
  const walker = group(scene);
  const pilot = sheep(walker, api.pilot || "god", true);
  const view = eventView(scene, camera, walker, hud, (f) => {
    if (f >= 900) api.sfx("gate");
    else if (f < 300) api.sfx("miss");
    else api.sfx("tick");
  });
  const s = startEvent(start.mode, start.stage, (Date.now() % 9973) + 1, {}, !!start.freestyle, !!start.drill);
  view.toggle(s);
  api.show(scene, camera, { classic: true });
  api.stats([]);
  let done = false;
  const ride = riding(start.mode);
  const bloom = start.mode === "bloom";
  const self = {
    help: bloom
      ? [
          [t("Watch"), t("The lanterns sing a phrase")],
          [t("1 2 3 4 or the petals"), t("Play the phrase back")],
          [t("Gamepad"), t("A B X Y play petals 1 to 4")],
        ]
      : ride
        ? [
            [t("A D or ← →"), t("Carve")],
            [t("W / S"), t("Pump and tuck, or check speed")],
            [t("Space"), t("Jump and pop off lips and kickers")],
            [t("Shift"), t("Boost when the drive meter is full")],
            [t("X"), t("Grab: ride the barrel or grind a rail")],
            [t("Z"), t("Spin in the air or switch on a rail")],
            [t("Gamepad"), t("Stick carves, A jumps, RT boosts, X grabs, B spins")],
          ]
        : [
            [t("WASD or the stick"), t("Run after the gold stars")],
            [t("Space"), t("Jump the pink rings")],
            [t("Shift"), t("Sprint")],
          ],
    // Echo Bloom is played on its own petal buttons, so on a touch screen
    // it shows neither the frame's round buttons nor the move stick.
    pad: bloom
      ? []
      : ride
        ? [
            { id: "spin", label: t("Spin") },
            { id: "grab", label: t("Grab") },
            { id: "boost", label: t("Boost") },
            { id: "jump", label: t("Jump") },
          ]
        : [
            { id: "boost", label: t("Sprint") },
            { id: "jump", label: t("Jump") },
          ],
    stick: !bloom,
    // How far along the run is, 0 to 1, for live heats (the activity feed).
    course: () => Math.min(1, Math.max(0, ride ? s.d / (s.end || 1) : s.score / (s.goal || 1))),
    info: () => ({ mode: s.mode, d: s.d, end: s.end, score: s.score, goal: s.goal, life: s.life, time: s.time, style: s.style, done }),
    update(dt, now) {
      const m = control.move;
      const u = Math.max(-1, Math.min(1, (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0) || m.x));
      const v = Math.max(-1, Math.min(1, (control.held(["KeyW", "ArrowUp"]) ? 1 : 0) - (control.held(["KeyS", "ArrowDown"]) ? 1 : 0) || m.y));
      if (bloom)
        for (let i = 0; i < 4; i++)
          if (control.pressed(["Digit" + (i + 1), "Numpad" + (i + 1)], [i], "n" + i)) view.press(i);
      const jump = !bloom && control.pressed(["Space"], [0], "jump");
      const boost = control.held(["ShiftLeft", "ShiftRight"], [7], "boost");
      const grab = control.held(["KeyX"], [2], "grab");
      const spin = control.pressed(["KeyZ"], [1], "spin") || control.held(["KeyZ"], [1], "spin");
      const size = api.renderer.getSize(new T.Vector2());
      camera.aspect = size.x / size.y;
      camera.updateProjectionMatrix();
      if (!done && view.frame(s, pilot, dt, now / 1000, u, v, jump, boost, api.reducedMotion, grab, spin)) {
        done = true;
        setTimeout(finish, 900);
      }
      sky.position.copy(camera.position);
      api.bar(null);
    },
    dispose() {
      watchTop?.disconnect();
      removeEventListener("resize", place);
      view.toggle(null);
      host.remove();
      style.remove();
      links.forEach((l) => l.remove());
    },
  };
  function finish() {
    const e = gameAt(s.mode);
    const tier = medals(s);
    const lines = [];
    if (ride) {
      lines.push([s.mode === "surf" ? t("Pearls") : t("Gates"), s.score + "/" + s.goal]);
      if (s.style) lines.push([t("Style"), Math.floor(s.style).toLocaleString()]);
      if (s.longest) lines.push([t("Longest streak"), "×" + s.longest]);
      if (s.barrelTime) lines.push([t("Barrel"), s.barrelTime.toFixed(1) + " s"]);
      if (s.grindTime) lines.push([t("Grind"), s.grindTime.toFixed(1) + " s"]);
    } else lines.push([bloom ? t("Echoes") : t("Stars"), s.score + "/" + s.goal]);
    lines.push([t("Hearts left"), String(Math.max(0, s.life))], [t("Time"), s.time.toFixed(1) + " s"]);
    if (start.practice && start.festival)
      api.progress((p) => {
        const best = { ...(p.festival || {}) };
        best[start.festival] = Math.max(best[start.festival] || 0, tier);
        return { ...p, festival: best };
      });
    api.finish({
      tier,
      time: Math.round(s.time * 1000),
      score: start.freestyle ? Math.floor(s.style) : s.score,
      headline: s.cleared ? t("{event} cleared", { event: e.name + " · " + e.levels[s.stage] }) : s.life <= 0 ? t("Out of hearts") : t("Time is up"),
      targets: start.freestyle
        ? t("Reach the style goal for bronze, half again for silver, double for gold.")
        : ride
          ? t("Reach {n} for bronze, keep two hearts for silver, and every heart and every line for gold.", { n: targetFor(s.mode, s.stage) })
          : t("Reach {n} for bronze; keep two hearts for silver, every heart for gold.", { n: targetFor(s.mode, s.stage) }),
      lines,
    });
  }
  return self;
}
