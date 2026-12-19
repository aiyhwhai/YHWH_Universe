// The game frame for games rebuilt inside Fleecefall (E20, section E).
//
// A rebuilt game is a module loaded on first play (K2 keeps the first load
// small). It gets an `api` with the renderer, the player's pilot, one control
// state for keyboard, touch and gamepad, the HUD, a countdown and `finish`.
// This frame owns everything around the play itself, the same for every game:
// pause (Resume, Restart, Leave, and the game's controls), the results screen
// with the medal strip and the Wool the run pays, and the way back to the
// district. Results go through `finishRun` as `finish` claims, so a signed-in
// player's Wool is paid by the server ledger and a guest's on this device.
//
// A game module exports `create(api, start)` and returns:
//   { update(dt, now), dispose(), help: [[keys, what]...], pad: [buttons],
//     restart?(), title?, events?, scene?, camera?, course?(), stick? }
// `stick: false` hides the touch move stick for a game played only by taps.
// `course()`, from 0 to 1, is how much of a course is behind the player. The
// frame passes it to the activity feed (src/activity-feed.js) with the run's
// start, finish and leave, so a game that has it can be raced in live heats.
// `start` is { event, ...options } from the game's event list.
import { T, make } from "./models.js?v=1eea3ae24252";
import { $, esc, fmt, t, openPanel, closePanel, panelOpen, toast, medalDots, setWool } from "./ui.js?v=c42bff08888d";
import { N_ } from "./strings.js?v=410b006c0d88";
import { sfx } from "./audio.js?v=655bde5407ca";
import { games, districts, ranks, tierNames, economy } from "./data.js?v=25e6fcd8e395";
import { finishRun, ff } from "./rules.js?v=11416bd45a5e";
import { woolBalance, gameTier } from "../../src/save/schema.js?v=5febe2362a5f";
import { reportStart, reportProgress, reportFinish, reportLeave } from "../../src/activity-feed.js?v=0f44afd7fdc8";
import { heatEventsOf } from "../../src/live-heats.js?v=96c8b64d096f";
import { storyState, newChapters } from "./story.js?v=4bcd0579cc58";
import { bellStamps, bellsFound } from "./lowfold-bells.js?v=15c906054d35";
import * as woolRun from "./lowfold-story.js?v=7eba679a00ca";
import { catalogue, eventOf, groups, options, locked } from "./play-events.js?v=fe3cecd66e64";

// Each rebuilt game's module, loaded the first time it is played.
export const modules = {
  "fleece-speed": () => import("./game-speed.js?v=af5c59304dae"),
  "cloud-court": () => import("./game-court.js?v=6d42bd6def35"),
  "comet-wing": () => import("./game-wing.js?v=a28a8f847430"),
  "lyras-lantern": () => import("./game-lyra.js?v=b72755375e65"),
  "sunbreak-surf": () => import("./game-festival.js?v=7abf66cbf340"),
  "snowboard-downhill": () => import("./game-festival.js?v=7abf66cbf340"),
  "wild-flock": () => import("./game-wild.js?v=87544e80493e"),
  "comet-capers": () => import("./game-capers.js?v=c900c36a70c0"),
  "rocket-circuit": () => import("./game-circuit.js?v=0284b3398342"),
  "ring-rally": () => import("./game-sky.js?v=e8614f2ff7d3"),
  "sky-mail": () => import("./game-sky.js?v=e8614f2ff7d3"),
  "comet-chase": () => import("./game-sky.js?v=e8614f2ff7d3"),
  lowfold: () => import("./game-lowfold.js?v=d4c44bbc42aa"),
};
export const isRebuilt = (game) => !!modules[game] && !!catalogue[game];

// A game with a story of its own (title, chapters, state(save), fresh(before,
// after), end): its card tells it and its results show the chapters a run opened.
export const tales = Object.freeze({ lowfold: woolRun });

// A game's choices on this device, with defaults filled in.
export function readPrefs(game, touch = false) {
  let p = {};
  try {
    p = JSON.parse(localStorage.getItem("fleecefall.play." + game + ".prefs") || "{}") || {};
  } catch {}
  const out = {};
  for (const o of options[game] || []) {
    if (o.values) out[o.id] = o.values.some(([v]) => v === p[o.id]) ? p[o.id] : o.values[0][0];
    else out[o.id] = typeof p[o.id] === "boolean" ? p[o.id] : !!(o.touch && touch);
  }
  return out;
}
function writePrefs(game, prefs) {
  try {
    localStorage.setItem("fleecefall.play." + game + ".prefs", JSON.stringify(prefs));
  } catch {}
}

const CSS = `
#play{position:fixed;inset:0;pointer-events:none;z-index:20;font-family:inherit;color:#fff}
#play[hidden]{display:none}
#play .pTop{position:absolute;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top));display:flex;gap:10px;align-items:flex-start;justify-content:space-between}
#play .pTitle{background:rgba(20,10,60,.72);border-radius:14px;padding:7px 12px;font-weight:800;letter-spacing:.02em;max-width:46vw}
#play .pTitle small{display:block;font-weight:600;opacity:.8;font-size:.78em}
#play .pStats{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
#play .pStats span{background:rgba(20,10,60,.72);border-radius:12px;padding:6px 10px;font-variant-numeric:tabular-nums;font-weight:700;min-width:3.2em;text-align:center}
#play .pStats span small{display:block;font-size:.66em;opacity:.75;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
#play .pStats span.hot{background:#ff6a3d}
#play .pStats span.good{background:#2a9d6a}
#play .pPause{pointer-events:auto;border:0;border-radius:50%;width:44px;height:44px;background:rgba(20,10,60,.72);color:#fff;font-size:18px;cursor:pointer;flex:none}
#play .pBar{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom));width:min(320px,60vw);height:10px;border-radius:6px;background:rgba(20,10,60,.6);overflow:hidden}
#play .pBar i{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#ff6a3d);transform-origin:left;transition:transform .1s}
#play .pBar[hidden]{display:none}
#play .pCount{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:min(22vw,150px);font-weight:900;text-shadow:0 6px 0 rgba(30,10,80,.55);opacity:0}
#play .pCount.on{animation:pPop .9s ease-out}
@keyframes pPop{0%{opacity:0;transform:scale(1.8)}20%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(.9)}}
#play .pCall{position:absolute;left:0;right:0;top:22%;text-align:center;font-weight:800;font-size:clamp(18px,3.4vw,30px);text-shadow:0 3px 0 rgba(30,10,80,.6);transition:opacity .3s}
#play .pCall:empty{opacity:0}
#play .pHint{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(40px + env(safe-area-inset-bottom));background:rgba(20,10,60,.72);border-radius:12px;padding:6px 12px;font-size:14px;max-width:80vw;text-align:center}
#play .pHint:empty{display:none}
#play .pMap{position:absolute;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));width:120px;height:120px;border-radius:14px;background:rgba(20,10,60,.55)}
#play .pMap[hidden]{display:none}
#play .pPad{position:absolute;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(2,auto);gap:10px;pointer-events:auto}
#play .pPad[hidden]{display:none}
#play .pPad button{width:74px;height:74px;border-radius:50%;border:3px solid rgba(255,255,255,.55);background:rgba(20,10,60,.55);color:#fff;font-weight:800;font-size:13px;touch-action:none;user-select:none}
#play .pPad button.on{background:#ff6a3d}
body.playing #hud .hudLeft,body.playing #hud .hudRight,body.playing #prompt,body.playing #teach,body.playing #fuel,body.playing #goal,body.playing #useBtn,body.playing #jumpBtn{display:none!important}
body.playing #touch:not([hidden]) #stickZone{right:50%}
body.playing.noStick #stickZone,body.playing.noStick #stick,body.playing.noStick #lookZone{display:none!important}
.resultHead{display:flex;align-items:center;gap:12px;margin:0 0 8px}
.resultHead .big{font-size:1.5em;font-weight:900}
.resultLines{display:grid;grid-template-columns:auto auto;gap:4px 16px;margin:8px 0}
.resultLines span:nth-child(2n){text-align:right;font-variant-numeric:tabular-nums;font-weight:700}
.eventList{display:grid;gap:6px;margin:8px 0}
.eventList button{display:flex;justify-content:space-between;align-items:center;gap:10px;text-align:left}
.eventList button small{opacity:.8}
.eventList button[disabled]{opacity:.5}
.eventList h4{margin:8px 0 0;font-size:.85em;text-transform:uppercase;letter-spacing:.06em;opacity:.8}
`;

export function createPlay(ctx) {
  const { engine, input } = ctx;
  if (!document.getElementById("playStyle")) {
    const st = document.createElement("style");
    st.id = "playStyle";
    st.textContent = CSS;
    document.head.append(st);
  }
  const root = document.createElement("div");
  root.id = "play";
  root.hidden = true;
  root.innerHTML = `<div class="pTop"><div class="pTitle"></div><div class="pStats" aria-live="off"></div><button class="pPause" type="button" aria-label="${esc(t("Pause menu"))}">❚❚</button></div>
    <div class="pCall" aria-live="polite"></div><div class="pCount" aria-hidden="true"></div><div class="pHint"></div>
    <canvas class="pMap" width="240" height="240" hidden aria-hidden="true"></canvas><div class="pBar" hidden><i></i></div><div class="pPad" hidden></div>`;
  document.body.append(root);
  const el = (s) => root.querySelector(s);
  el(".pPause").addEventListener("click", () => pause());

  // ---- Controls: keyboard, touch and gamepad as one state -------------------
  const keys = new Set();
  const once = new Set();
  const touch = new Set();
  const touchOnce = new Set();
  addEventListener("keydown", (e) => {
    if (!session || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
    if (!keys.has(e.code)) once.add(e.code);
    keys.add(e.code);
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"].includes(e.code)) e.preventDefault();
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => keys.clear());
  let padWas = [];
  function gamepad() {
    const gp = navigator.getGamepads?.().find((g) => g && g.connected);
    if (!gp) return null;
    const now = gp.buttons.map((b) => !!b?.pressed);
    const was = padWas;
    padWas = now;
    return { axes: gp.axes, held: (i) => now[i], pressed: (i) => now[i] && !was[i], trigger: (i) => gp.buttons[i]?.value || 0 };
  }
  // A control is a set of keys, gamepad buttons and a touch button name.
  const control = {
    held(codes = [], pad = [], button = null) {
      if (codes.some((c) => keys.has(c))) return true;
      if (button && touch.has(button)) return true;
      return pad.some((i) => frame.pad?.held(i));
    },
    pressed(codes = [], pad = [], button = null) {
      if (codes.some((c) => once.has(c))) return true;
      if (button && touchOnce.has(button)) return true;
      return pad.some((i) => frame.pad?.pressed(i));
    },
    // The move stick: WASD, arrows, the touch stick or the left stick.
    get move() {
      return input.state.move;
    },
    get touch() {
      return input.state.touch;
    },
    get device() {
      return input.state.lastDevice;
    },
  };
  const frame = { pad: null };
  function padButtons(list) {
    const pad = el(".pPad");
    pad.innerHTML = (list || []).map((b) => `<button type="button" data-b="${esc(b.id)}" aria-label="${esc(b.label)}">${esc(b.label)}</button>`).join("");
    pad.hidden = !input.state.touch || !list?.length;
    for (const b of pad.querySelectorAll("button")) {
      const id = b.dataset.b;
      const on = (e) => {
        e.preventDefault();
        b.setPointerCapture?.(e.pointerId);
        touch.add(id);
        touchOnce.add(id);
        b.classList.add("on");
      };
      const off = () => {
        touch.delete(id);
        b.classList.remove("on");
      };
      b.addEventListener("pointerdown", on);
      b.addEventListener("pointerup", off);
      b.addEventListener("pointercancel", off);
      b.addEventListener("lostpointercapture", off);
    }
  }

  // ---- Session ------------------------------------------------------------------
  let session = null;
  let paused = false;
  let ended = false;
  const toneWas = engine.renderer.toneMapping;
  const fogWas = engine.scene.fog;

  // `api` names its second argument `start`, so it reaches the function by this name.
  const startEvent = (game, eventId, opts) => start(game, eventId, opts);
  function api(game, start) {
    const a = {
      T,
      make,
      engine,
      renderer: engine.renderer,
      scene: new T.Scene(),
      camera: new T.PerspectiveCamera(55, 1, 0.1, 2000),
      save: ctx.save,
      game,
      start,
      phone: ctx.phone,
      reducedMotion: ctx.reducedMotion,
      pilot: ctx.save.pilot.sheep,
      control,
      fx: null,
      sfx,
      t,
      fmt,
      esc,
      // The game draws its own scene; the classic scenes want plain colour.
      show(scene, camera, { classic = false } = {}) {
        engine.show(scene, camera);
        engine.renderer.toneMapping = classic ? T.NoToneMapping : toneWas;
      },
      title(name, sub = "") {
        el(".pTitle").innerHTML = `${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ""}`;
      },
      // HUD figures: [[label, value, class?]...]
      stats(list) {
        const html = list.filter(Boolean).map(([l, v, c]) => `<span class="${c || ""}"><small>${esc(l)}</small>${esc(v)}</span>`).join("");
        const box = el(".pStats");
        if (box.innerHTML !== html) box.innerHTML = html;
      },
      bar(k) {
        const b = el(".pBar");
        b.hidden = k === null;
        if (k !== null) b.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, k))})`;
      },
      call(text) {
        const c = el(".pCall");
        if (c.textContent !== (text || "")) c.textContent = text || "";
      },
      hint(text) {
        const h = el(".pHint");
        if (h.textContent !== (text || "")) h.textContent = text || "";
      },
      map() {
        const c = el(".pMap");
        c.hidden = false;
        return c.getContext("2d");
      },
      countdown(n = 3) {
        return new Promise((done) => {
          const c = el(".pCount");
          let i = n;
          const step = () => {
            if (!session || session.api !== a) return done(false);
            c.classList.remove("on");
            void c.offsetWidth;
            c.textContent = i ? String(i) : t("Go!");
            c.classList.add("on");
            sfx(i ? "tick" : "go");
            if (!i) return done(true);
            i--;
            setTimeout(step, 1000);
          };
          step();
        });
      },
      toast,
      // Small per-game records kept on this device (ghosts, settings).
      local(key, value) {
        const k = "fleecefall.play." + game + "." + key;
        try {
          if (value === undefined) return JSON.parse(localStorage.getItem(k) || "null");
          localStorage.setItem(k, JSON.stringify(value));
        } catch {}
        return value;
      },
      // Progress the save keeps for this game (synced with the cloud backup).
      progress(update) {
        const p = ctx.save.progress[game] && typeof ctx.save.progress[game] === "object" ? ctx.save.progress[game] : {};
        if (update) {
          ctx.save.progress[game] = update(p) || p;
          ctx.commit();
        }
        return ctx.save.progress[game] || {};
      },
      prefs: () => readPrefs(game, input.state.touch),
      finish: (result) => results(result),
      // Start another event of the same game (open-world markers).
      play: (eventId, opts = {}) => startEvent(game, eventId, opts),
      leave: () => leave(),
      restart: () => restart(),
    };
    return a;
  }

  async function start(game, eventId, opts = {}) {
    const ev = eventOf(game, eventId);
    if (!modules[game] || !ev) return false;
    // A restart of the same event is not leaving it (a heat keeps going).
    if (session) {
      if (session.game === game && session.event === ev.id) ended = true;
      end();
    }
    // While the next game loads, the island underneath must not act on a
    // key pressed in the last one (an open-world marker's Use, say).
    ctx.playing = { loading: true };
    input.clear();
    closePanel(true);
    ended = false;
    paused = false;
    document.body.classList.add("playing");
    root.hidden = false;
    el(".pCall").textContent = el(".pHint").textContent = el(".pStats").innerHTML = "";
    el(".pTitle").textContent = t("Loading…");
    el(".pBar").hidden = true;
    el(".pMap").hidden = true;
    let mod;
    try {
      mod = await modules[game]();
    } catch (err) {
      console.warn(err);
      finishUp();
      toast(t("This game could not load. Check the connection and try again."));
      return false;
    }
    const a = api(game, { ...ev, ...opts });
    session = { game, event: ev.id, opts, story: storyState(ctx.save), tale: tales[game]?.state(ctx.save) ?? null, api: a, run: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
    ctx.playing = session;
    // Hide the district and the walking pilot while the game runs.
    if (ctx.world) ctx.world.group.visible = false;
    ctx.player.root.visible = false;
    a.title(games[game].name, ev.name);
    try {
      session.game$ = await mod.create(a, a.start);
    } catch (err) {
      console.error(err);
      finishUp();
      toast(t("This game could not start."));
      return false;
    }
    if (!session) return false;
    reportStart(game + "/" + ev.id);
    padButtons(session.game$.pad);
    document.body.classList.toggle("noStick", session.game$.stick === false);
    input.clear();
    keys.clear();
    sfx("whoosh");
    return true;
  }
  let scale = 1;
  function update(dt, now) {
    frame.pad = gamepad();
    const g = session?.game$;
    if (g && !paused && !ended) {
      g.update(dt * scale, now);
      if (g.course) reportProgress(session.game + "/" + session.event, g.course());
    }
    once.clear();
    touchOnce.clear();
  }
  function key(e) {
    if (e.code === "Escape" || e.key === "Escape") {
      if (panelOpen()) {
        if (ended) return false;
        closePanel();
        return false;
      }
      pause();
      return false;
    }
    if (panelOpen()) return false;
    return true;
  }
  function helpHtml() {
    const h = session?.game$?.help || [];
    return h.length ? `<div class="resultLines">${h.map(([k, w]) => `<span>${esc(w)}</span><span><kbd>${esc(k)}</kbd></span>`).join("")}</div>` : "";
  }
  function pause() {
    if (!session || ended || paused) return;
    paused = true;
    session.game$?.pause?.();
    sfx("open");
    openPanel(
      t("Paused"),
      `<p>${t("{game} · {event}", { game: esc(games[session.game].name), event: esc(eventOf(session.game, session.event).name) })}</p>
       ${helpHtml()}
       <div class="row"><button class="primary" type="button" data-play="resume">${t("Resume")}</button><button type="button" data-play="restart">${t("Restart")}</button><button type="button" data-play="leave">${t("Leave")}</button></div>
       <p class="note">${t("Esc or Start resumes.")}</p>`,
      { onClose: () => resume() },
    );
  }
  function resume() {
    if (!paused) return;
    paused = false;
    keys.clear();
    session?.game$?.resume?.();
  }
  async function restart() {
    if (!session) return;
    const { game, event, opts } = session;
    await start(game, event, opts);
  }
  function end() {
    if (!session) return;
    if (!ended) reportLeave(session.game + "/" + session.event);
    try {
      session.game$?.dispose?.();
    } catch (err) {
      console.warn(err);
    }
    session = null;
    ctx.playing = null;
  }
  function finishUp() {
    end();
    ctx.playing = null;
    root.hidden = true;
    document.body.classList.remove("playing", "noStick");
    engine.show();
    engine.renderer.toneMapping = toneWas;
    engine.scene.fog = fogWas;
    if (ctx.world) ctx.world.group.visible = true;
    ctx.player.root.visible = true;
    input.clear();
  }
  function leave() {
    const game = session?.game;
    closePanel(true);
    finishUp();
    ended = false;
    paused = false;
    ctx.refreshHud?.();
    if (game) panel(game);
  }

  // ---- Results ----------------------------------------------------------------
  function results(result) {
    if (!session || ended) return;
    ended = true;
    // A heat counts a finish that earned a medal; practice never races.
    const practiceRun = !!eventOf(session.game, session.event)?.practice;
    reportFinish(session.game + "/" + session.event, { won: !practiceRun && (result?.tier | 0) > 0 });
    const { game, event } = session;
    const ev = eventOf(game, event);
    session.resume = result.resume && eventOf(game, result.resume.event) ? result.resume : null;
    const practice = !!(result.practice || ev.practice);
    const before = gameTier(ctx.save, game);
    const rep = finishRun(ctx.save, game, event, result, { run: session.run, practice });
    ctx.commit();
    const tier = rep.tier;
    sfx(tier || (practice && result.tier) ? "medal" : "coin");
    if (rep.wool || rep.bonus) setWool(woolBalance(ctx.save), rep.server ? 0 : rep.wool + rep.bonus);
    const next = ev.next && !locked(game, eventOf(game, ev.next) || {}, ctx.save) ? eventOf(game, ev.next) : null;
    const lines = (result.lines || []).filter(Boolean);
    const shown = practice ? Math.max(0, Math.min(3, result.tier | 0)) : tier;
    const head = shown ? t("{tier} medal", { tier: tierNames[shown] }) : practice ? t("Practice") : t("Finished");
    const woolLine = practice
      ? `<p class="note">${result.note ? esc(result.note) : t("Practice runs pay no Wool and keep no medal.")}</p>`
      : rep.server
        ? `<p><b>${t("+{n} Wool", { n: fmt(rep.wool) })}</b> ${rep.bonus ? t("and a first-medal bonus of {n}", { n: fmt(rep.bonus) }) : ""}<br><small>${t("Signed in: the Wool is paid when the server checks this finish.")}</small></p>`
        : `<p><b>${t("+{n} Wool", { n: fmt(rep.wool + rep.bonus) })}</b>${rep.bonus ? ` <small>${t("including a first-medal bonus of {n}", { n: fmt(rep.bonus) })}</small>` : ""}${rep.halved ? `<br><small>${t("Repeat finishes of one event pay half after five a day.")}</small>` : ""}${rep.capped ? `<br><small>${t("Today's Wool from this event is used up. The medal still counts.")}</small>` : ""}</p>`;
    const rank = rep.ranks.at(-1);
    // A chapter of the island story (E13) that this run opened is told here.
    const story = newChapters(session.story, storyState(ctx.save))
      .map((c) => `<div class="storyNew"><p><b>${t("Island story · {title}", { title: esc(t(c.title)) })}</b></p><p class="note">${esc(t(c.text))}</p></div>`)
      .join("");
    // The game's own story: the chapters this run opened, and what was said of the run.
    const tale = tales[game];
    const told = tale && session.tale
      ? tale.fresh(session.tale, tale.state(ctx.save))
          .map((c) => `<div class="storyNew"><p><b>${esc(t(tale.title))} · ${esc(t(c.title))}</b></p><p class="note">${esc(t(c.text))}</p></div>`)
          .join("")
      : "";
    const quote = Array.isArray(result.quote) && result.quote[1] ? `<p class="storyLine"><b>${esc(result.quote[0])}</b> ${esc(result.quote[1])}</p>` : "";
    openPanel(
      head,
      `<div class="resultHead">${medalDots(shown)}<span class="big">${esc(result.headline || "")}</span></div>
       <p>${t("{game} · {event}", { game: esc(games[game].name), event: esc(ev.name) })}${(rep.best && !practice) || (practice && result.best) ? ` · <b>${t("New best")}</b>` : ""}${rep.raised ? ` · <b>${t("Medal raised")}</b>` : ""}</p>
       ${lines.length ? `<div class="resultLines">${lines.map(([a, b]) => `<span>${esc(a)}</span><span>${esc(b)}</span>`).join("")}</div>` : ""}
       ${quote}
       ${result.targets ? `<p class="note">${esc(result.targets)}</p>` : ""}
       ${woolLine}
       ${rep.games.length ? `<p><b>${t("{game} reached {tier}!", { game: esc(games[game].name), tier: tierNames[rep.games.at(-1).tier] })}</b></p>` : ""}
       ${story}
       ${told}
       ${rank ? `<p><b>${t("{district} district: {rank} rank", { district: districts[rank.district].name, rank: ranks[rank.rank].name })}</b> <small>${t("A new set piece is open in the builder.")}</small></p>` : ""}
       <div class="row">${result.resume ? `<button class="primary" type="button" data-play="resume-event">${esc(result.resume.label)}</button>` : ""}<button class="${result.resume ? "" : "primary"}" type="button" data-play="again">${t("Play again")}</button>${next ? `<button type="button" data-play="next">${t("Next: {event}", { event: esc(next.name) })}</button>` : ""}<button type="button" data-play="leave">${t("Leave")}</button></div>`,
      { onClose: () => ended && session && leave() },
    );
    if (rank) toast(t("{district} district: {rank} rank", { district: districts[rank.district].name, rank: ranks[rank.rank].name }), { big: true, ms: 5200 });
    if (before < gameTier(ctx.save, game) && ctx.world?.fillShelf) ctx.world.fillShelf();
  }

  // ---- The game card: events, medals, choices --------------------------------
  function best(m) {
    if (!m) return "";
    if (m.score) return t("{n} pts", { n: fmt(m.score) });
    if (m.time) return (m.time / 1000).toFixed(2) + " s";
    return "";
  }
  function panel(game, note = "") {
    const g = games[game];
    const evs = catalogue[game];
    const progress = ctx.save.progress[game] || {};
    let html = `<div class="gameCard"><h3>${esc(g.name)} <span class="tag">${g.kind === "flagship" ? t("Flagship") : t("Short game")}</span></h3><p>${esc(g.blurb)}</p>`;
    const tale = tales[game];
    if (tale) {
      const st = tale.state(ctx.save);
      html += `<div class="storyNew"><p><b>${esc(t(tale.title))}</b> · ${t("{n} of {total} chapters", { n: st.count, total: tale.chapters.length })}</p><p class="note">${esc(t(st.next ? st.next.goal : tale.end))}</p><button type="button" data-play-tale="${esc(game)}">${t("Read the story")}</button></div>`;
    }
    let group = null;
    html += `<div class="eventList">`;
    for (const ev of evs) {
      if (ev.group !== group) {
        group = ev.group;
        if (groups[group]) html += `<h4>${esc(t(groups[group]))}</h4>`;
      }
      const why = locked(game, ev, ctx.save);
      const m = ctx.save.medals[game + "/" + ev.id];
      const local = ev.practice || game === "lyras-lantern" ? sideRecord(game, ev, progress) : null;
      html += `<button type="button" data-play-start="${esc(ev.id)}" ${why ? "disabled" : ""} title="${esc(why ? t(why) : "")}"><span>${esc(ev.name)}<small> · ${esc(t(ev.kind))}${why ? " · " + esc(t(why)) : ""}</small></span><span>${local ? local : `${best(m) ? `<small>${esc(best(m))}</small> ` : ""}${medalDots(m?.tier || 0)}`}</span></button>`;
    }
    html += `</div>`;
    const opts = options[game] || [];
    if (opts.length) {
      const p = readPrefs(game, input.state.touch);
      html += `<h3>${t("Choices")}</h3><div class="eventList">${opts
        .map((o) =>
          o.values
            ? `<button type="button" data-play-opt="${o.id}"><span>${esc(t(o.name))}</span><span><b>${esc(t(o.values.find(([v]) => v === p[o.id])[1]))}</b></span></button>`
            : `<button type="button" data-play-opt="${o.id}" aria-pressed="${p[o.id]}"><span>${esc(t(o.name))}<small> · ${esc(t(o.note))}</small></span><span><b>${p[o.id] ? t("On") : t("Off")}</b></span></button>`,
        )
        .join("")}</div>`;
    }
    html += `<div class="row"><button type="button" data-act="board" data-game="${game}">${t("Friends board")}</button>${heatEventsOf(game).length ? `<button type="button" data-act="heats" data-game="${game}">${t("Race friends live")}</button>` : ""}${g.links.map((l) => `<button type="button" data-classic="${esc(l.open)}">${esc(t("Classic: {name}", { name: l.label }))}</button>`).join("")}</div></div>`;
    // Only a game with a classic version says so (the city has none).
    html += `<p class="note">${g.links?.length ? t("Every finish pays Wool and your first medal of each colour pays a bonus. The classic version still opens from here and its medals come home too.") : t("Every finish pays Wool and your first medal of each colour pays a bonus.")}</p>`;
    if (note) html = `<p class="note"><b>${esc(note)}</b></p>` + html;
    openPanel(g.name, html, { wide: true, focus: "[data-play-start]:not([disabled])" });
    panelGame = game;
  }
  // A game's own story: the chapters told so far, and how to open the next.
  function talePanel(game) {
    const tale = tales[game];
    if (!tale) return;
    const st = tale.state(ctx.save);
    const playable = (id) => id && eventOf(game, id) && !locked(game, eventOf(game, id), ctx.save);
    openPanel(
      t(tale.title),
      `<p>${t("{n} of {total} chapters. Every chapter opens by playing.", { n: st.count, total: tale.chapters.length })}</p>
       <div class="progress"><i style="width:${(st.count / tale.chapters.length) * 100}%"></i></div>
       ${tale.chapters
         .map((c, i) =>
           st.open[i]
             ? `<section class="storyChapter"><h3>${i + 1}. ${esc(t(c.title))}</h3><p>${esc(t(c.text))}</p></section>`
             : `<section class="storyChapter locked"><h3>${i + 1}. ${esc(t(c.title))}</h3><p class="note">${esc(t(c.goal))}</p>${playable(c.job) ? `<button type="button" data-play-start="${esc(c.job)}">${t("Play {event}", { event: esc(eventOf(game, c.job).name) })}</button>` : ""}</section>`,
         )
         .join("")}
       <div class="row"><button type="button" data-play-card="${esc(game)}">${t("Back to {game}", { game: esc(games[game].name) })}</button></div>`,
      { wide: true },
    );
    panelGame = game;
  }
  // Lessons, routes and free play keep their own records in the save's progress.
  function sideRecord(game, ev, progress) {
    if (game === "fleece-speed" && ev.lesson !== undefined) return medalDots(progress.school?.[ev.lesson] | 0);
    if (game === "fleece-speed" && ev.trip !== undefined) {
      const r = progress.routes?.[ev.trip * 2] || progress.routes?.[ev.trip * 2 + 1];
      return r ? `<small>P${r.place} · ${(r.ms / 1000).toFixed(1)} s</small>` : "";
    }
    if (game === "lyras-lantern") {
      const c = progress.chapters?.[ev.chapter];
      return c ? `<small>${t("{n}/3 seals", { n: (c.keys || []).length })}${c.won ? " · " + t("Cleared") : ""}</small> ${medalDots(ctx.save.medals[game + "/" + ev.id]?.tier || 0)}` : medalDots(ctx.save.medals[game + "/" + ev.id]?.tier || 0);
    }
    if (ev.festival) return medalDots(progress.festival?.[ev.festival] | 0);
    if (game === "lowfold" && ev.id === "roam") {
      const n = bellsFound(ctx.save).length;
      return `<small>${t("{n}/10 Golden Bells", { n })}${n === bellStamps.length ? " · " + t("Bell-ringer") : ""}</small>`;
    }
    if (ev.mode === "free") return progress.freeLap ? `<small>${t("Best lap {s} s", { s: (progress.freeLap / 1000).toFixed(1) })}</small>` : "";
    if (game === "cloud-court" && ev.drill !== undefined) {
      const k = ev.drill === true ? "target" : ev.drill;
      return progress.drills?.[k] ? `<small>${t("Best {n} of 10", { n: progress.drills[k] })}</small>` : "";
    }
    return "";
  }
  let panelGame = null;
  $("#panelBody").addEventListener("click", (e) => {
    const s = e.target.closest("[data-play-start]");
    if (s && panelGame) return start(panelGame, s.dataset.playStart);
    const tale = e.target.closest("[data-play-tale]");
    if (tale) return sfx("open"), talePanel(tale.dataset.playTale);
    const card = e.target.closest("[data-play-card]");
    if (card) return sfx("open"), panel(card.dataset.playCard);
    const o = e.target.closest("[data-play-opt]");
    if (o && panelGame) {
      const p = readPrefs(panelGame, input.state.touch);
      const def = (options[panelGame] || []).find((x) => x.id === o.dataset.playOpt);
      if (!def) return;
      if (def.values) {
        const i = def.values.findIndex(([v]) => v === p[def.id]);
        p[def.id] = def.values[(i + 1) % def.values.length][0];
      } else p[def.id] = !p[def.id];
      writePrefs(panelGame, p);
      sfx("open");
      panel(panelGame);
      document.querySelector(`[data-play-opt="${def.id}"]`)?.focus();
      return;
    }
  });
  $("#panelBody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-play]");
    if (!b) return;
    const what = b.dataset.play;
    if (what === "resume") return closePanel();
    if (what === "leave") return leave();
    if (!session) return;
    const { game, event, opts } = session;
    if (what === "restart" || what === "again") {
      paused = false;
      closePanel(true);
      return start(game, event, opts);
    }
    if (what === "resume-event" && session.resume) {
      const r = session.resume;
      closePanel(true);
      return start(game, r.event, r.opts || {});
    }
    if (what === "next") {
      const n = eventOf(game, event).next;
      closePanel(true);
      return start(game, n, opts);
    }
  });

  return {
    start,
    panel,
    update,
    key,
    pause,
    leave,
    get active() {
      return !!session;
    },
    get paused() {
      return paused;
    },
    // For the browser tests: the running game's own hooks (teleport ...).
    get game() {
      return session?.game$ ?? null;
    },
    // For the browser tests: run game time faster than the clock.
    set timeScale(k) {
      scale = Math.max(0.25, Math.min(8, Number(k) || 1));
    },
    get state() {
      return session ? { game: session.game, event: session.event, ended, paused, info: session.game$?.info?.() } : null;
    },
    control,
  };
}

// Strings shown by game modules through the frame.
export const frameStrings = [N_("Go!"), N_("Loading…")];
