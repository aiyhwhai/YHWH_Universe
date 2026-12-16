// RocketSheep Fleecefall: straight into play. No title screen: the first visit
// opens with the crash landing and the tutorial, a returning player lands on
// their island. Everything else lives in the pause menu (Esc).
import { T } from "./models.js?v=9afa5df40308";
import { loadOverrides, dispose } from "./models.js?v=9afa5df40308";
import { createEngine, particles } from "./engine.js?v=a191a310c055";
import { createInput, bindable, keyName, reserved } from "./input.js?v=33e70e0d63a1";
import { createPlayer } from "./player.js?v=3ba3302780af";
import { buildHome, buildHub } from "./worlds.js?v=69a518261a02";
import { playOpening, createTutorial, repairRocket, popStations } from "./intro.js?v=0aa928f4b2fb";
import { createBuilder } from "./builder.js?v=16d07f2472a8";
import { createStarMap } from "./starmap.js?v=4e65b24fbfae";
import { createOnline } from "./online.js?v=cb213cadd752";
import { createSocial } from "./social.js?v=757c23700dfe";
import { $, $$, esc, fmt, toast, setWool, prompt, openPanel, closePanel, panelOpen, setPlace, setGoal, woolIcon, medalDots, tierTag, teach } from "./ui.js?v=452474b4708d";
import { sfx, setSound, soundOn } from "./audio.js?v=64e918c07eba";
import { openSave } from "../../src/save/store.js?v=744dc2c5e904";
import { woolBalance, gameTier, SCHEMA } from "../../src/save/schema.js?v=cb2c54483c37";
import { sheep as sheepIds, starters } from "../../src/save/catalog.js?v=2ed1dd4c5271";
import { sheepLooks } from "./models.js?v=9afa5df40308";
import { games, districts, destinations, economy, ranks, tierNames, vehicleNames, pieces, growth, islandRadius } from "./data.js?v=f8cb13a309c3";
import { syncClassic, has, flag, ff, takeTuft, finishTutorial, districtRank, nextRank, medalsIn, islandValue, nextGrowth, districtPoints, growIsland } from "./rules.js?v=e9a90e15ba6d";

const params = new URLSearchParams(location.search);
const VERSION = "0.1.0";

// ---- Start ----------------------------------------------------------------
function fail(title, text) {
  const boot = $("#boot");
  boot.classList.add("failed");
  boot.classList.remove("gone");
  boot.innerHTML = `<div class="bootMark" aria-hidden="true"></div><h2>${esc(title)}</h2><p>${esc(text)}</p>
    <button class="primary" type="button" onclick="location.reload()">Try again</button>
    <a class="ghost" style="color:#fff;margin-top:6px" href="../">Play RocketSheep Odyssey instead</a>`;
}
const gl = (() => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
})();
if (!gl) fail("Graphics could not start", "This browser could not open a WebGL 2 drawing surface. Try another browser, or close other 3D tabs. Your progress is safe on this device.");
else
  start().catch((e) => {
    console.error("Fleecefall", e);
    fail("Something went wrong", "The island could not be drawn. Reload to try again. Your progress is safe on this device.");
  });

async function start() {
  const storage = (() => {
    try {
      return localStorage;
    } catch {
      const m = new Map();
      return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
    }
  })();
  let handle = openSave(storage);
  let save = handle.save;
  ff(save).visits++;

  const settings = save.settings;
  const reducedMotion = settings.reducedMotion ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = settings.graphics === "phone" || (settings.graphics === "auto" && (matchMedia("(pointer: coarse)").matches || Math.min(innerWidth, innerHeight) < 600));
  applySettings();

  const engine = createEngine($("#view"), { phone, reducedMotion });
  const fx = particles(engine.scene, phone ? 90 : 180);
  const ctx = {
    engine,
    save,
    fx,
    sfx,
    reducedMotion,
    where: "home",
    world: null,
    cam: { yaw: 0, pitch: 0.32, dist: 8.5 },
    setGoal,
  };
  // Online parts (cloud backup, server Wool, Flock) start only with a session.
  const online = createOnline({ handle, storage });
  ctx.online = online;
  ctx.handle = handle;
  const input = createInput($("#view"), { onKey: key, bindings: settings.keys });
  ctx.input = input;
  input.menus(() => {
    try {
      return panelOpen() || map.open || builder.active || !!ctx.onSkip;
    } catch {
      return false;
    }
  });
  const player = createPlayer(engine.scene, save.pilot.sheep);
  ctx.player = player;

  // Persist after each change; reopen if another tab moved ahead.
  let dirty = false;
  function commit() {
    if (!handle.write()) {
      if (handle.stale) {
        toast("This island was changed in another tab. Reloading it…");
        setTimeout(() => location.reload(), 1400);
      } else if (!handle.durable) toast("Progress can't be saved in this browser. It lasts until you close the tab.");
    }
    dirty = false;
    refreshHud();
  }
  ctx.commit = commit;

  // Results from the classic game come home as medals and Wool.
  function sync(quiet = false) {
    let old = null;
    try {
      old = JSON.parse(storage.getItem("odyssey"));
    } catch {}
    const r = syncClassic(save, old);
    if (!r.changed) return r;
    commit();
    if (!quiet) celebrate(r);
    return r;
  }
  function celebrate(r) {
    const best = r.games.at(-1);
    if (best) {
      sfx("medal");
      toast(`${tierNames[best.tier]} medal · ${esc(games[best.game].name)}<small>+${fmt(r.wool)} Wool. It's on your trophy shelf.</small>`, { big: true, ms: 5200 });
    } else if (r.wool) toast(`+${fmt(r.wool)} Wool from your last games`);
    for (const k of r.ranks) toast(`${districts[k.district].name} district: ${ranks[k.rank].name} rank<small>A new set piece is open in the builder.</small>`, { big: true, ms: 5200 });
    for (const s of r.sheep) toast(`${esc(sheepLooks[s]?.name || s)} joined your wardrobe`);
    if (r.wool) setWool(woolBalance(save), r.wool);
    if (r.medals.length && !has(save, "keep-safe") && !save.wool.server) keepSafe();
    if (ctx.where === "home") ctx.world.fillShelf();
  }
  // C9: "Keep your island safe" appears once, after the first medal.
  function keepSafe() {
    flag(save, "keep-safe");
    commit();
    setTimeout(() => {
      if (panelOpen() || builder.active || map.open) return;
      openPanel(
        "Keep your island safe",
        `<p>You won your first medal. Sign in with Phantom or Google and back up your game, so your island, garage and medals survive a new phone or a cleared browser.</p>
         <p class="note">Signing in is optional. Guests keep playing either way.</p>
         <div class="row"><button class="primary" type="button" data-classic="account">Sign in and back up</button><button type="button" data-close>Not now</button></div>`,
      );
    }, 2600);
  }
  // Coming home from a classic game is a fresh page load: pay now, cheer once the island is on screen.
  const homecoming = sync(true);
  addEventListener("storage", (e) => e.key === "odyssey" && sync());
  addEventListener("pageshow", (e) => e.persisted && sync());

  // ---- Worlds ---------------------------------------------------------------
  let tutorial = null;
  function enter(where, { spawn = true } = {}) {
    if (ctx.world) {
      engine.scene.remove(ctx.world.group);
      dispose(ctx.world.group);
    }
    ctx.where = where;
    const w = where === "home" ? buildHome(save) : buildHub(where, save);
    ctx.world = w;
    player.world = w;
    engine.scene.add(w.group);
    if (spawn) {
      player.place(w.spawn.x, 0.3, w.spawn.z, w.spawn.yaw);
      ctx.cam.yaw = w.spawn.yaw;
      snapCamera();
    }
    if (where === "home") {
      engine.setSky("#0b0630", "#3b1d7a", "#ff9ad8");
      engine.setFog("#2a1a66", 70, 260);
    } else {
      const d = districts[where];
      engine.setSky("#0b0630", "#2b1a6a", d.color);
      engine.setFog("#25165e", 70, 260);
    }
    setPlace(w.name);
    setGoal("");
    $("#buildBtn").hidden = where !== "home" || !has(save, "tutorial");
    refreshHud();
  }
  ctx.rebuild = () => {
    const p = player.pos.clone(), yaw = player.yaw;
    enter(ctx.where, { spawn: false });
    player.place(p.x, Math.max(0, p.y), p.z, yaw);
  };
  // C10: growing is a moment. The island swells to its new size, a ring of
  // sparkles runs round the new rim, and the camera eases out to show it.
  ctx.grew = () => {
    const oldR = ctx.world?.radius ?? islandRadius(save.island.stage - 1);
    ctx.rebuild();
    const R = ctx.world.radius;
    if (!reducedMotion) ctx.world.growFrom?.(oldR);
    sfx("grow");
    toast(`Your island grew!<small>Stage ${save.island.stage + 1} of ${growth.length}: ${Math.round(Math.PI * (R * R - oldR * oldR))} m² more to build on.</small>`, { big: true, ms: 4600 });
    const n = phone ? 36 : 72;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      setTimeout(() => fx.emit(new T.Vector3(Math.cos(a) * R, 0.4, Math.sin(a) * R), { color: i % 2 ? "#7cf0c2" : "#ffcc33", v: [0, 3.2, 0], spread: 1.2, life: 1.3, size: 0.7, glow: true }), reducedMotion ? 0 : (i / n) * 900);
    }
    if (!builder.active && !reducedMotion) ctx.cam.dist = Math.min(ctx.cam.dist + 3, 16);
  };

  // ---- Camera ---------------------------------------------------------------
  const camTarget = new T.Vector3();
  function gameCamera() {
    const c = ctx.cam;
    const look = player.pos.clone().add(new T.Vector3(0, 1.3, 0));
    const pos = new T.Vector3(
      look.x - Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist,
      look.y + Math.sin(c.pitch) * c.dist,
      look.z - Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist,
    );
    return { pos, look };
  }
  ctx.gameCamera = gameCamera;
  function snapCamera() {
    const g = gameCamera();
    engine.camera.position.copy(g.pos);
    camTarget.copy(g.look);
    engine.camera.lookAt(camTarget);
  }
  function followCamera(dt) {
    const c = ctx.cam;
    const look = input.take("look");
    const speed = settings.camera / 100;
    c.yaw -= look.x * speed;
    c.pitch = Math.max(-0.15, Math.min(1.2, c.pitch + look.y * speed));
    c.dist = Math.max(4, Math.min(16, c.dist + input.take("zoom") * 0.8));
    // Gently swing behind the sheep while walking, unless the player is steering the camera.
    const moving = Math.hypot(input.state.move.x, input.state.move.y) > 0.1;
    if (moving && !look.x && input.state.move.y > -0.2) {
      let d = player.yaw - c.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      c.yaw += d * Math.min(1, dt * 0.9);
    }
    const g = gameCamera();
    // Keep the camera out of buildings: pull it in front of anything in the way.
    const from = g.look, to = g.pos;
    let k = 1;
    for (const col of ctx.world.colliders) {
      if (col.float) continue;
      const h = (col.top ?? 4.2) + 0.4;
      for (let s = 0.25; s <= 1; s += 0.125) {
        const x = from.x + (to.x - from.x) * s, y = from.y + (to.y - from.y) * s, z = from.z + (to.z - from.z) * s;
        if (y < h && Math.hypot(x - col.x, z - col.z) < col.r + 0.3) {
          k = Math.min(k, s - 0.125);
          break;
        }
      }
    }
    if (k < 1) g.pos.lerpVectors(from, to, Math.max(0.3, k));
    engine.camera.position.lerp(g.pos, Math.min(1, dt * 8));
    camTarget.lerp(g.look, Math.min(1, dt * 10));
    engine.camera.lookAt(camTarget);
  }

  // ---- HUD ------------------------------------------------------------------
  function medalTotal() {
    return Object.values(save.medals).filter((m) => m.tier > 0).length;
  }
  function refreshHud() {
    setWool(woolBalance(save));
    $("#medalCount").textContent = medalTotal();
    $("#medalChip").setAttribute("aria-label", medalTotal() + " medals");
    $("#mapBtn").hidden = !has(save, "tutorial");
    $("#buildBtn").hidden = ctx.where !== "home" || !has(save, "tutorial");
    $("#soundBtn").setAttribute("aria-pressed", String(soundOn()));
  }
  function applySettings() {
    document.body.classList.toggle("contrast", settings.highContrast);
    document.body.classList.toggle("still", !!(settings.reducedMotion ?? false));
    document.documentElement.style.setProperty("--scale", String(settings.textScale / 100));
    setSound(settings.audio.sfx, settings.audio.volume / 100);
  }
  $("#soundBtn").onclick = () => {
    settings.audio.sfx = !settings.audio.sfx;
    applySettings();
    commit();
    sfx("open");
  };
  $("#mapBtn").onclick = () => openMap();
  $("#buildBtn").onclick = () => openBuilder();
  $("#pauseBtn").onclick = () => pauseMenu();
  $("#woolChip").onclick = () => woolPanel();
  $("#medalChip").onclick = () => shelfPanel();
  $("#touch").hidden = !input.state.touch;

  // ---- Builder and star map --------------------------------------------------
  const builder = createBuilder(ctx);
  ctx.closeBuilder = () => {
    builder.close();
    snapCamera();
    setGoal("");
  };
  function openBuilder() {
    if (ctx.where !== "home") return toast("The builder works on your home island.");
    if (!has(save, "tutorial")) return toast("Fix your rocket first.");
    closePanel(true);
    builder.open();
    prompt(null);
    sfx("open");
  }
  const map = createStarMap(ctx);
  function openMap(select) {
    if (!has(save, "tutorial")) return toast("Fix your rocket first. It's the one in bits.");
    closePanel(true);
    if (builder.active) builder.close();
    prompt(null);
    $("#hud").hidden = true;
    $("#touch").hidden = true;
    map.show(select);
  }
  ctx.closeMap = () => {
    map.hide();
    $("#hud").hidden = false;
    $("#touch").hidden = !input.state.touch;
    snapCamera();
  };
  ctx.arrive = (id, warp) => {
    map.hide();
    $("#hud").hidden = false;
    $("#touch").hidden = !input.state.touch;
    enter(id);
    if (warp && !reducedMotion) flash();
    sfx("launch");
    const d = districts[id];
    toast(d ? `${esc(d.name)} district<small>${esc(d.title)}. Step onto a glowing pad to play.</small>` : "Home sweet home", { big: !!d });
    flag(save, "visited-" + id);
    commit();
  };
  ctx.openClassic = (key) => {
    commit();
    location.href = "../?open=" + encodeURIComponent(key) + "&from=fleecefall";
  };
  function flash() {
    const f = document.createElement("div");
    f.style.cssText = "position:fixed;inset:0;background:#fff;z-index:60;pointer-events:none;transition:opacity .6s";
    document.body.append(f);
    requestAnimationFrame(() => (f.style.opacity = "0"));
    setTimeout(() => f.remove(), 700);
  }

  // ---- Keys -----------------------------------------------------------------
  function key(e) {
    if (ctx.onSkip && ["Escape", "Enter", "Space"].includes(e.code || e.key)) {
      ctx.onSkip();
      e.preventDefault();
      return false;
    }
    if (e.code === "Escape" || e.key === "Escape") {
      if (map.open) return (map.key(e), false);
      if (builder.active) return (builder.key(e), false);
      if (panelOpen()) {
        closePanel();
        return false;
      }
      if (!opening) pauseMenu();
      return false;
    }
    if (panelOpen()) return false;
    if (map.open) return (map.key(e), false);
    if (builder.active) return (builder.key(e), false);
    if (opening) return false;
    if (input.is(e.code, "map")) (openMap(), e.preventDefault?.());
    else if (input.is(e.code, "build")) openBuilder();
    else if (input.is(e.code, "home") && ctx.where !== "home") goHome();
    return true;
  }

  // Panels can open classic links and close themselves.
  $("#panelBody").addEventListener("click", (e) => {
    const c = e.target.closest("[data-classic]")?.dataset.classic;
    if (c) return ctx.openClassic(c);
    if (e.target.closest("[data-close]")) return closePanel();
    const a = e.target.closest("[data-act]")?.dataset.act;
    if (a) actions[a]?.(e.target.closest("[data-act]"));
  });

  // ---- Panels ---------------------------------------------------------------
  const actions = {
    resume: () => closePanel(),
    map: () => openMap(),
    build: () => openBuilder(),
    home: () => goHome(),
    wardrobe: () => wardrobePanel(),
    shelf: () => shelfPanel(),
    garage: () => garagePanel(),
    settings: () => settingsPanel(),
    help: () => helpPanel(),
    controls: () => controlsPanel(),
    rebind: (b) => rebind(b),
    "keys-reset": () => {
      for (const k of Object.keys(settings.keys)) delete settings.keys[k];
      commit();
      controlsPanel("Keys reset to the defaults.");
    },
    wool: () => woolPanel(),
    opening: () => {
      closePanel(true);
      runOpening(true);
    },
    skipTutorial: () => {
      closePanel(true);
      completeTutorial(true);
    },
    pilot: (b) => {
      const id = b.dataset.id;
      if (!(sheepIds.indexOf(id) < starters || save.pilot.flock.includes(id))) return;
      save.pilot.sheep = id;
      if (save.pilot.buddy === id) save.pilot.buddy = null;
      player.dress(id);
      commit();
      sfx("coin");
      wardrobePanel();
    },
    toggle: (b) => {
      const k = b.dataset.key;
      if (k === "contrast") settings.highContrast = !settings.highContrast;
      if (k === "hints") settings.hints = !settings.hints;
      if (k === "motion") settings.reducedMotion = settings.reducedMotion === true ? false : true;
      if (k === "sound") settings.audio.sfx = !settings.audio.sfx;
      if (k === "graphics") settings.graphics = { auto: "full", full: "phone", phone: "auto" }[settings.graphics];
      applySettings();
      commit();
      settingsPanel();
      if (k === "graphics" || k === "motion") toast("Reload to apply the new graphics and motion settings.");
    },
  };
  function menuButton(act, title, sub = "", primary = false) {
    return `<button type="button" data-act="${act}" class="${primary ? "primary" : ""}"><span>${title}${sub ? `<small>${sub}</small>` : ""}</span></button>`;
  }
  function pauseMenu() {
    if (opening) return;
    sfx("open");
    const done = has(save, "tutorial");
    openPanel(
      "Paused",
      `<div class="menuList">
        ${menuButton("resume", "Resume", "", true)}
        ${done ? menuButton("map", "Star map", "Fly to the districts, the shared world and more · M") : ""}
        ${done && ctx.where === "home" ? menuButton("build", "Build", "Place set pieces bought with Wool · B") : ""}
        ${ctx.where !== "home" ? menuButton("home", "Fly home", "Back to your island · H") : ""}
        ${done ? menuButton("wardrobe", "Wardrobe", "Choose your pilot from the cast") : ""}
        ${menuButton("shelf", "Trophy shelf", "Medals and district ranks")}
        ${done ? menuButton("garage", "Garage", "Your vehicles and the race calendar") : ""}
        ${menuButton("wool", "Wool", "Your balance and how to earn more")}
        ${menuButton("settings", "Settings", "Sound, camera, graphics, motion, contrast, text size")}
        ${menuButton("help", "How to play", "Controls for keyboard, touch and gamepad")}
        ${tutorial?.active ? menuButton("skipTutorial", "Skip the tutorial", "Fix the rocket and open the island now") : ""}
        ${menuButton("opening", "Watch the opening again")}
        ${menuButton("flock", "Flock", online.hasSession ? "Friends, friend code and boards" : "Add friends after signing in")}
        ${menuButton("account", "Account and backup", online.hasSession ? "Backup, Wool history, your data" : "Sign in to keep your island safe")}
        <a class="ghost" href="../" style="color:inherit;text-decoration:none;text-align:center;border-radius:16px;padding:12px">Play RocketSheep Odyssey, the classic game</a>
      </div>
      <p class="note" style="margin-top:12px">Fleecefall ${VERSION} · save schema ${SCHEMA} · ${handle.durable ? "saved on this device" : "not saved: storage is blocked"}${save.origin.from === "odyssey-v1" ? " · carried over from RocketSheep Odyssey" : ""}</p>`,
    );
  }
  function settingsPanel() {
    const on = (v) => (v ? "On" : "Off");
    openPanel(
      "Settings",
      `<div class="setting"><span>Sound effects</span><button class="toggle" type="button" data-act="toggle" data-key="sound" aria-pressed="${settings.audio.sfx}">${on(settings.audio.sfx)}</button></div>
       <div class="setting"><label for="vol">Volume</label><input id="vol" type="range" min="0" max="100" value="${settings.audio.volume}"></div>
       <div class="setting"><label for="camspeed">Camera speed</label><input id="camspeed" type="range" min="40" max="180" value="${settings.camera}"></div>
       <div class="setting"><label for="textsize">Text size</label><input id="textsize" type="range" min="80" max="160" step="10" value="${settings.textScale}"></div>
       <div class="setting"><span>Graphics<br><small class="note">Auto picks phone mode on small touch screens</small></span><button class="toggle" type="button" data-act="toggle" data-key="graphics">${{ auto: "Auto", full: "Full", phone: "Phone" }[settings.graphics]}</button></div>
       <div class="setting"><span>Reduced motion<br><small class="note">Skips spins, shakes and fly-bys</small></span><button class="toggle" type="button" data-act="toggle" data-key="motion" aria-pressed="${settings.reducedMotion === true}">${settings.reducedMotion === null ? "System" : on(settings.reducedMotion)}</button></div>
       <div class="setting"><span>High contrast</span><button class="toggle" type="button" data-act="toggle" data-key="contrast" aria-pressed="${settings.highContrast}">${on(settings.highContrast)}</button></div>
       <div class="setting"><span>Hints</span><button class="toggle" type="button" data-act="toggle" data-key="hints" aria-pressed="${settings.hints}">${on(settings.hints)}</button></div>
       <div class="setting"><span>Keyboard controls<br><small class="note">Change any key</small></span><button type="button" data-act="controls">Controls</button></div>
       <p class="note" style="margin-top:12px">Settings stay on this device.</p>`,
    );
    const bind = (id, fn) => $("#" + id).addEventListener("change", (e) => (fn(+e.target.value), applySettings(), commit()));
    bind("vol", (v) => (settings.audio.volume = v));
    bind("camspeed", (v) => (settings.camera = v));
    bind("textsize", (v) => (settings.textScale = v));
  }
  // J4: rebind any key. Choosing a key another action uses swaps the two.
  function controlsPanel(note = "") {
    openPanel(
      "Keyboard controls",
      `${note ? `<p class="okNote" role="status">${esc(note)}</p>` : ""}
       <div class="controls">${bindable
         .map(([a, label]) => `<div class="setting"><span>${esc(label)}</span><button type="button" class="keycap" data-act="rebind" data-action="${a}" aria-label="${esc(label)}: ${esc(keyName(input.bound(a)))}. Change">${esc(keyName(input.bound(a)))}</button></div>`)
         .join("")}</div>
       <p class="note">Arrows, Enter and right Shift always work too. <kbd>Esc</kbd> always pauses.</p>
       <div class="row"><button type="button" data-act="keys-reset">Reset to defaults</button><button type="button" data-act="settings">Back to settings</button></div>`,
    );
  }
  function rebind(b) {
    const action = b.dataset.action;
    b.textContent = "Press a key…";
    b.classList.add("listening");
    input.capture((code) => {
      if (!code) return controlsPanel();
      if (reserved(code)) return controlsPanel(`${keyName(code)} can't be used. Pick another key.`);
      const old = input.bound(action);
      const clash = bindable.find(([a]) => a !== action && input.bound(a) === code)?.[0];
      settings.keys[action] = code;
      if (clash) settings.keys[clash] = old;
      commit();
      controlsPanel(clash ? `Swapped: ${bindable.find(([a]) => a === clash)[1]} is now ${keyName(old)}.` : `${bindable.find(([a]) => a === action)[1]}: ${keyName(code)}.`);
    });
  }
  function helpPanel() {
    const k = (a) => `<kbd>${esc(keyName(input.bound(a)))}</kbd>`;
    openPanel(
      "How to play",
      `<h3>Keyboard and mouse</h3>
       <p>${k("forward")}${k("left")}${k("back")}${k("right")} or arrows to walk, ${k("sprint")} to run, ${k("jump")} to jump. Hold ${k("jump")} in the air to fire the jetpack. ${k("use")} to use, ${k("map")} for the star map, ${k("build")} to build, ${k("home")} to fly home, <kbd>Esc</kbd> to pause. Drag to turn the camera, scroll to zoom. In menus, arrows and <kbd>Tab</kbd> move between buttons. <button type="button" class="linkish" data-act="controls">Change keys</button></p>
       <h3>Touch</h3>
       <p>Drag on the left half to walk and on the right half to look. <b>Jump</b> jumps, hold it in the air to fly. <b>Use</b> opens what you stand next to.</p>
       <h3>Gamepad</h3>
       <p>Left stick to walk, right stick to look, <kbd>A</kbd> to jump and fly, <kbd>X</kbd> to use, click the left stick or hold <kbd>RT</kbd> to run, <kbd>Y</kbd> for the star map, <kbd>RB</kbd> to build, <kbd>Select</kbd> to fly home, <kbd>Start</kbd> to pause. In menus and on the star map, the D-pad moves, <kbd>A</kbd> chooses and <kbd>B</kbd> goes back.</p>
       <h3>Building</h3>
       <p>Pick a piece from the tray and tap the island. A piece you don't own yet is bought when you place it. Tap a placed piece to rotate, move or store it. <kbd>R</kbd> rotates, <kbd>Del</kbd> stores, <kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes, and undoing a purchase refunds it.</p>
       <h3>Falling off</h3>
       <p>Walk off the edge and your sheep flips and rockets back. No harm done.</p>`,
    );
  }
  function woolPanel() {
    const pending = save.wool.pending.reduce((n, c) => n + c.amount, 0);
    openPanel(
      "Wool",
      `<p style="font-size:1.4em;color:var(--text)">${woolIcon} <b>${fmt(woolBalance(save))}</b> Wool</p>
       ${save.wool.server ? `<p class="note">Signed in. Your balance lives on the server. ${pending ? fmt(pending) + " Wool from recent games is waiting to be confirmed." : ""}</p>` : `<p class="note">Guest Wool, kept on this device.${save.origin.from === "odyssey-v1" ? " Your RocketSheep Odyssey credits came across at 1 credit to 1,000 Wool." : ""}</p>`}
       <h3>Earning Wool</h3>
       <div class="events" style="grid-template-columns:1fr auto">
         <span>Finishing the tutorial, once</span><b>${fmt(economy.tutorialGrant)}</b>
         <span>Today's Wool tufts on your island</span><b>${economy.tuftsPerDay} × ${fmt(economy.tuftValue)}</b>
         <span>A new medal in a short game (bronze to gold)</span><b>${fmt(economy.shortFinish[1])} to ${fmt(economy.shortFinish[3])}</b>
         <span>A new medal in a flagship game</span><b>${fmt(economy.flagshipFinish[1])} to ${fmt(economy.flagshipFinish[3])}</b>
         <span>First bronze, silver, gold in each game</span><b>${economy.firstMedal.slice(1).map(fmt).join(" / ")}</b>
       </div>
       <h3>Spending Wool</h3>
       <p>Set pieces for your island at the builder's bench. Garage parts and vehicles still use credits in the classic garage until the new garage opens.</p>
       <p class="note">Wool is earned in play. It can't be traded, sent or changed back into anything.</p>`,
    );
  }
  function shelfPanel() {
    const rows = Object.entries(districts)
      .map(([k, d]) => {
        const rank = districtRank(save, k), next = nextRank(save, k);
        return `<div class="gameCard"><h3 style="color:${d.color}">${esc(d.name)} ${tierTag(rank)} <span class="note" style="font-family:Nunito;font-size:13px">${ranks[rank].name} rank${next ? ` · ${next.need} to ${next.name}` : ""}</span></h3>
          <div class="progress"><i style="width:${(districtPoints(save, k) / 9) * 100}%"></i></div>
          <div class="events">${d.games.map((g) => `<span>${esc(games[g].name)}</span><span>${medalsIn(save, g).filter((m) => m.tier).length} events</span>${medalDots(gameTier(save, g))}`).join("")}</div></div>`;
      })
      .join("");
    openPanel("Trophy shelf", `<p>Each game shows its best medal. Three medal tiers in a district raise its rank, and each rank opens a new set piece for your island.</p>${rows}`, { wide: true });
  }
  function wardrobePanel() {
    const can = (id) => sheepIds.indexOf(id) < starters || save.pilot.flock.includes(id);
    const tile = (id) => {
      const l = sheepLooks[id];
      const face = l.art
        ? `<img class="portrait" src="../assets/fleecefall/sheep/${l.art}.webp" alt="" width="64" height="64" decoding="async">`
        : `<span class="swatch" style="background:${l.wool};--face:${l.face}"></span>`;
      return `<button type="button" data-act="pilot" data-id="${id}" aria-pressed="${save.pilot.sheep === id}" ${can(id) ? "" : "disabled"}>
        ${face}${esc(l.name)}${can(id) ? "" : "<small>Catch in Wild Flock</small>"}</button>`;
    };
    openPanel(
      "Wardrobe",
      `<p>Your pilot flies in every game. The eight starters are always here; Wild Flock sheep join when you catch them.</p>
       <h3>Starters</h3><div class="pilots">${sheepIds.slice(0, starters).map(tile).join("")}</div>
       <h3>Wild Flock · ${save.pilot.flock.length} of ${sheepIds.length - starters}</h3><div class="pilots">${sheepIds.slice(starters).map(tile).join("")}</div>
       <div class="row" style="margin-top:14px"><button type="button" data-classic="flock">Companions and pilot skills</button><button type="button" data-classic="guide">Wild Flock field guide</button></div>
       <p class="note" style="margin-top:8px">Seven starters now fly as their new 3D selves, twin-rocket pack included. BeetjiceeSheep, the Wild Flock and outfits arrive with the next art drop. Your choice is saved and carries over.</p>`,
      { wide: true, focus: '[aria-pressed="true"]' },
    );
  }
  function garagePanel() {
    const own = Object.keys(save.garage.vehicles);
    const list = (type) =>
      own
        .filter((k) => (type === "street" ? !["skip", "dart", "manta", "comet", "halo"].includes(k) : ["skip", "dart", "manta", "comet", "halo"].includes(k)))
        .map((k) => `<span>${esc(vehicleNames[k] || k)}</span><span>${save.garage.active[type] === k ? '<span class="tag gold">Active</span>' : ""}</span><span></span>`)
        .join("");
    openPanel(
      "Garage",
      `<p>Your vehicles, builds and race records came with you. The workshop, test drives and parts open in the classic garage for now.</p>
       <h3>Street cars</h3><div class="events">${list("street")}</div>
       <h3>SpaceSheeps</h3><div class="events">${list("orbit")}</div>
       <div class="row" style="margin-top:14px"><button class="primary" type="button" data-classic="garage">Street workshop</button><button type="button" data-classic="spacesheep">Orbit workshop</button><button type="button" data-classic="races">Race calendar</button></div>`,
    );
  }
  function aureusPanel() {
    openPanel(
      "Aureus",
      `<p>Aureus, the premium builder, reshapes sky, weather, gardens, architecture and arches from a spoken wish. It opens for wallets holding at least 1,000,000 $YHWH, checked read-only and never cached.</p>
       ${save.island.aureus ? `<p class="note">Your current look: ${esc(Object.values(save.island.aureus).join(", "))}.</p>` : ""}
       <p class="note">Everyone can visit Cloudspire and meet Aureus. The holding check and wishes run in the classic game for now.</p>
       <div class="row"><button class="primary" type="button" data-classic="aureus">Meet Aureus</button><button type="button" data-classic="cloudspire">Visit Cloudspire</button></div>`,
    );
  }
  function gamePanel(game) {
    const g = games[game], d = districts[ctx.where];
    const events = medalsIn(save, game);
    const tier = gameTier(save, game);
    openPanel(
      g.name,
      `<div class="gameCard"><h3>${esc(g.name)} ${tierTag(tier)} ${g.kind === "flagship" ? '<span class="tag">Flagship</span>' : '<span class="tag">Short game</span>'} ${g.soon ? '<span class="tag soon">Being built</span>' : ""}</h3>
        <p>${esc(g.blurb)}</p>
        ${events.length ? `<div class="events">${events.map((m) => `<span>${esc(m.event.replace(/-/g, " "))}</span><span>${m.time ? (m.time / 1000).toFixed(1) + " s" : m.score ? fmt(m.score) + " pts" : ""}</span>${medalDots(m.tier)}`).join("")}</div>` : '<p class="note">No medals yet. Every finish pays Wool, and your first bronze pays a bonus.</p>'}
        <div class="row">${g.links.map((l, i) => `<button class="${i ? "" : "primary"}" type="button" data-classic="${esc(l.open)}">${esc(l.label)}</button>`).join("")}
        <button type="button" data-act="board" data-game="${game}">Friends board</button></div></div>
       <p class="note">Plays in RocketSheep Odyssey with its classic rules while this game is rebuilt. Your medals and Wool come back here when you return with <b>My island</b>.</p>
       <p class="note">${esc(d.name)} district: ${ranks[districtRank(save, ctx.where)].name} rank.</p>`,
    );
  }
  function extrasPanel() {
    const d = districts[ctx.where];
    openPanel(
      "More in " + d.name,
      `<p>Every game from RocketSheep Odyssey has a home. These are this district's other games and places.</p>
       <div class="linkGrid">${d.extras.map((l) => `<button type="button" data-classic="${esc(l.open)}">${esc(l.label)}</button>`).join("")}</div>`,
    );
  }
  function boardPanel() {
    const k = ctx.where, d = districts[k];
    const rank = districtRank(save, k), next = nextRank(save, k);
    const unlocks = Object.entries(pieces).filter(([, p]) => p.rank?.[0] === k);
    openPanel(
      d.name + " medals",
      `<p>${ranks[rank].name} rank · ${districtPoints(save, k)} of 9 medal tiers.${next ? ` ${next.need} more for ${next.name}.` : " Mastered."}</p>
       <div class="progress"><i style="width:${(districtPoints(save, k) / 9) * 100}%"></i></div>
       <div class="events">${d.games.map((g) => `<span>${esc(games[g].name)}</span><span>${tierNames[gameTier(save, g)]}</span>${medalDots(gameTier(save, g))}`).join("")}</div>
       <h3>Rank rewards</h3>
       <div class="events">${unlocks.map(([, p]) => `<span>${esc(p.name)}</span><span>${ranks[p.rank[1]].name}</span><span>${rank >= p.rank[1] ? '<span class="tag gold">Open</span>' : '<span class="tag">Locked</span>'}</span>`).join("")}</div>`,
    );
  }
  function goHome() {
    if (ctx.where === "home") return;
    closePanel(true);
    if (reducedMotion) return ctx.arrive("home", true);
    openMap("home");
    map.travel("home", false);
  }

  // ---- Interactions -----------------------------------------------------------
  function nearestUse() {
    const p = player.pos, w = ctx.world;
    if (ctx.where === "home") {
      if (tutorial?.active) return tutorial.useHere ? { text: "Fix your rocket", run: () => completeTutorial(false) } : null;
      const S = w.spots;
      const opts = [
        ["pad", 3.6, "Launch · star map", () => openMap()],
        ["garage", 3.6, "Open the garage", garagePanel],
        ["shelf", 3.2, "Look at the trophy shelf", shelfPanel],
        ["wardrobe", 2.8, "Open the wardrobe", wardrobePanel],
        ["bench", 2.8, "Build", openBuilder],
        ["aureus", 2.6, "Talk to Aureus", aureusPanel],
      ];
      let best = null, bd = Infinity;
      for (const [k, r, text, run] of opts) {
        const d = Math.hypot(p.x - S[k].x, p.z - S[k].z);
        if (d < r && d < bd) (best = { text, run }), (bd = d);
      }
      return best;
    }
    let best = null, bd = Infinity;
    for (const u of w.uses) {
      const d = Math.hypot(p.x - u.x, p.z - u.z);
      if (d < u.r && d < bd) {
        bd = d;
        best = { text: u.text, run: () => (u.game ? gamePanel(u.game) : u.extras ? extrasPanel() : u.board ? boardPanel() : goHome()) };
      }
    }
    return best;
  }
  function tufts() {
    if (ctx.where !== "home") return;
    const p = player.pos;
    for (const tf of [...ctx.world.tufts]) {
      if (Math.hypot(p.x - tf.x, p.z - tf.z) < 1.2 && Math.abs(p.y + 0.6 - (tf.y + 0.8)) < 1.6) {
        if (takeTuft(save, tf.i)) {
          sfx("tuft");
          setWool(woolBalance(save), economy.tuftValue);
          for (let i = 0; i < 16; i++) fx.emit(tf.node.position, { color: "#fff6e6", v: [0, 2, 0], spread: 3, life: 0.8, size: 0.4, glow: true });
          commit();
        }
        ctx.world.group.remove(tf.node);
        ctx.world.tufts.splice(ctx.world.tufts.indexOf(tf), 1);
        if (!ctx.world.tufts.length && has(save, "tutorial")) toast("All of today's tufts collected. They regrow tomorrow.");
      }
    }
  }
  async function completeTutorial(skipped) {
    if (!tutorial) return;
    const ms = tutorial.finish();
    tutorial = null;
    player.frozen = true;
    prompt(null);
    await repairRocket(ctx);
    const grant = finishTutorial(save, skipped ? 0 : ms);
    ctx.world.setRepaired();
    popStations(ctx);
    commit();
    player.frozen = false;
    if (grant) {
      setWool(woolBalance(save), grant);
      sfx("coin");
      toast(`+${fmt(grant)} Wool · Welcome grant<small>Spend it at the builder's bench.</small>`, { ms: 5200 });
    }
    setGoal("<b>Your rocket is ready.</b> Walk onto the pad to open the star map, or build something first.");
    setTimeout(() => setGoal(""), 14000);
  }

  // ---- Opening ----------------------------------------------------------------
  let opening = false;
  async function runOpening(replay = false) {
    opening = true;
    $("#hud").hidden = true;
    $("#touch").hidden = true;
    if (replay) {
      // Replays use a bare copy of the island so nothing the player built moves.
      enter("home");
      ctx.world.nodes.rocket.position.set(0, -50, 0);
    }
    await playOpening(ctx);
    if (replay) enter("home");
    opening = false;
    flag(save, "opening");
    commit();
    $("#hud").hidden = false;
    $("#touch").hidden = !input.state.touch;
    snapCamera();
    if (!has(save, "tutorial") && !tutorial) tutorial = createTutorial(ctx);
  }

  // ---- Frame ------------------------------------------------------------------
  let promptKey = null;
  engine.tick((dt, t) => {
    input.poll();
    fx.update(dt);
    ctx.world?.update(dt, t);
    if (opening || map.open) return;
    if (builder.active) {
      builder.camera(dt, input);
      return;
    }
    const paused = panelOpen();
    player.update(dt, paused ? { move: { x: 0, y: 0 }, jump: false, jumpPressed: false, sprint: false } : input.state, ctx.cam.yaw, { reducedMotion, sfx, fx });
    if (!paused) followCamera(dt);
    engine.followShadow(player.pos);
    tufts();
    tutorial?.update(dt, t);
    // Fuel gauge while flying.
    const fuel = $("#fuel");
    fuel.classList.toggle("on", !player.grounded && player.fuel < 1.1);
    fuel.firstElementChild.style.transform = `scaleX(${Math.max(0, player.fuel / 1.15)})`;
    // Nearest thing to use.
    const use = paused ? null : nearestUse();
    const label = use ? use.text : null;
    if (label !== promptKey) {
      promptKey = label;
      prompt(label, input.state.touch ? "Use" : input.state.lastDevice === "gamepad" ? "X" : "E", () => use?.run());
    }
    if (input.take("use") && use && !paused) {
      sfx("open");
      use.run();
      promptKey = null;
    }
    // Walking onto the launch pad after the tutorial offers the map once.
    if (ctx.where === "home" && has(save, "tutorial") && !has(save, "first-launch")) {
      const S = ctx.world.spots.pad;
      if (Math.hypot(player.pos.x - S.x, player.pos.z - S.z) < 2.6) {
        flag(save, "first-launch");
        commit();
        toast("Pick a district on the star map. Each has three games and a medal board.", { ms: 4600 });
        openMap("speed");
      }
    }
  });

  // ---- Go ---------------------------------------------------------------------
  enter("home");
  const social = createSocial(ctx);
  Object.assign(actions, social.actions);
  ctx.refreshWool = () => setWool(woolBalance(save));
  ctx.reload = () => location.reload();
  online.start().then((st) => {
    if (st.status === "synced") refreshHud();
  });
  refreshHud();
  loadOverrides(new URL("../models.json", import.meta.url).href);
  $("#boot").classList.add("gone");
  setTimeout(() => $("#boot").remove(), 700);
  $("#hud").hidden = false;
  $("#touch").hidden = !input.state.touch;
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !input.state.touch) {
      input.state.touch = true;
      $("#touch").hidden = opening || map.open;
      promptKey = null;
    }
  });
  if (handle.kind === "newer") toast("This save is from a newer version of the game. It opens read-only here.", { ms: 6000 });
  if (handle.kind === "migrated") toast("Welcome back, pilot. Your RocketSheep Odyssey progress came with you.", { big: true, ms: 5600 });

  // For the browser tests: a read-only view of the running game.
  window.fleecefall = {
    get save() {
      return save;
    },
    get where() {
      return ctx.where;
    },
    get tutorial() {
      return tutorial?.step ?? null;
    },
    get opening() {
      return opening;
    },
    player: () => ({ x: player.pos.x, y: player.pos.y, z: player.pos.z, grounded: player.grounded, recovering: !!player.recovering, recoveries: player.recoveries || 0 }),
    builder,
    map,
    online,
    input,
    get radius() {
      return ctx.world.radius;
    },
    fps: () => engine.stats.fps,
    teleport: (x, y, z) => player.place(x, y, z, player.yaw),
  };

  // Share links: ?district=speed, ?map, ?build, ?wardrobe, ?shelf, ?opening
  const firstRun = !has(save, "opening");
  if (firstRun || params.has("opening")) await runOpening(!firstRun);
  else if (!has(save, "tutorial")) tutorial = createTutorial(ctx);
  if (has(save, "tutorial")) {
    const d = params.get("district");
    if (d && districts[d]) ctx.arrive(d, true);
    else if (params.has("map")) openMap();
    else if (params.has("build")) openBuilder();
    else if (params.has("wardrobe")) wardrobePanel();
    else if (params.has("shelf")) shelfPanel();
    else if (ff(save).visits > 1 && params.get("from") !== "classic") {
      const left = save.wool.server ? 0 : ctx.world.tufts.length;
      if (left) setGoal(`<b>${left} Wool tuft${left > 1 ? "s" : ""}</b> grew on your island today.`), setTimeout(() => setGoal(""), 9000);
    }
  }
  if (homecoming.changed) setTimeout(() => celebrate(homecoming), 600);
  if (params.toString()) history.replaceState(null, "", location.pathname);
  commit();

}
