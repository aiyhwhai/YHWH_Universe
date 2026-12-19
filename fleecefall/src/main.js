// RocketSheep Fleecefall: straight into play. No title screen: the first visit
// opens with the crash landing and the tutorial, a returning player lands on
// their island. Everything else lives in the pause menu (Esc).
import { T } from "./models.js?v=1eea3ae24252";
import { loadOverrides, dispose, setDetail } from "./models.js?v=1eea3ae24252";
import { createEngine, particles } from "./engine.js?v=85c94c8fea74";
import { createInput, bindable, keyName, reserved } from "./input.js?v=b786a753ff4f";
import { createPlayer } from "./player.js?v=68ac3cb47270";
import { buildHome, buildHub } from "./worlds.js?v=87249b7eefaa";
import { playOpening, createTutorial, repairRocket, popStations } from "./intro.js?v=0cdf2af0e36b";
import { createBuilder } from "./builder.js?v=e145f280809c";
import { createStarMap } from "./starmap.js?v=d3933aededdb";
import { createOnline } from "./online.js?v=d632aace0662";
import { createSocial } from "./social.js?v=17b75c9fc2b6";
import { t, N_, setLanguage, detectLanguage, translatePage, languages, language } from "./strings.js?v=410b006c0d88";
import { $, $$, esc, fmt, toast, setWool, prompt, openPanel, closePanel, panelOpen, setPlace, setGoal, woolIcon, medalDots, tierTag, teach } from "./ui.js?v=c42bff08888d";
import { sfx, setSound, soundOn, setCueHandler } from "./audio.js?v=655bde5407ca";
import { buildWallSheep, createWallSheep, wallsheepOpen, setWallsheep } from "./wallsheep.js?v=6cb443d3011d";
import { buildSkyport } from "./lowfold-port.js?v=f534f9e2aec1";
import { createDiagnostics } from "./diagnostics.js?v=ff4e6ceedb20";
import { syncPassport } from "./passport.js?v=ab4b11996b45";
import { wearOutfit } from "./looks.js?v=e17ce6bd529e";
import { item as shopItem } from "../../src/save/economy.js?v=2ab125c164ef";
import { heatEventsOf } from "../../src/live-heats.js?v=96c8b64d096f";
import { registerStarter } from "../../src/activity-feed.js?v=0f44afd7fdc8";
import { openSave } from "../../src/save/store.js?v=a6b888a2b419";
import { woolBalance, gameTier, SCHEMA, normalise } from "../../src/save/schema.js?v=5febe2362a5f";
import { sheep as sheepIds, vehicles as vehicleList, freeVehicles } from "../../src/save/catalog.js?v=e8ffea0d21b5";
import { canFly, flyable } from "../../src/save/pilots.js?v=874890512660";
import { sheepLooks, make } from "./models.js?v=1eea3ae24252";
import { pilotGroups, earnText } from "./pilots.js?v=e9c741fa0326";
import { games, districts, destinations, economy, ranks, tierNames, vehicleNames, pieces, growth, islandRadius, rebuiltGames } from "./data.js?v=25e6fcd8e395";
import { syncClassic, has, flag, ff, takeTuft, finishTutorial, districtRank, nextRank, medalsIn, islandValue, nextGrowth, districtPoints, growIsland } from "./rules.js?v=11416bd45a5e";
import { universes, universeById, chosenUniverse, chooseUniverse, loadLook } from "./universe.js?v=112dfaeb399e";
import { ARSEUS, decrees, currentDecree, validDecree, saying } from "./arseus.js?v=a5805259511a";

const params = new URLSearchParams(location.search);
const VERSION = "0.1.0";
// Actions of together.js, which loads on first use (tests keep this list in step).
// Actions of shop.js, which also loads on first use (F3, F4, F9, F10).
const shopActions = ["shop", "shop-tab", "shop-buy", "shop-fit", "shop-paint", "shop-drive"];
const togetherActions = ["goals", "cups", "goal-claim", "goal-claim-all", "island-visit", "island-like", "island-stats", "visit-shelf", "loom", "loom-open", "loom-code", "loom-kick", "loom-leave", "loom-focus", "loom-focus-join", "loom-focus-claim", "loom-unpin", "loom-report", "loom-voice", "loom-voice-leave", "loom-mic", "loom-share", "loom-share-stop", "loom-fullscreen"];

// ---- Start ----------------------------------------------------------------
function fail(title, text) {
  const boot = $("#boot");
  boot.classList.add("failed");
  boot.classList.remove("gone");
  boot.innerHTML = `<div class="bootMark" aria-hidden="true"></div><h2>${esc(t(title))}</h2><p>${esc(t(text))}</p>
    <button class="primary" type="button">${t("Try again")}</button>
    <a class="ghost" style="color:#fff;margin-top:6px" href="../">${t("Play RocketSheep Odyssey instead")}</a>`;
  // No inline handlers: the page's Content-Security-Policy refuses them (L2).
  boot.querySelector("button").addEventListener("click", () => location.reload());
}
// The browser's language until the save says otherwise (J8).
setLanguage(detectLanguage());
translatePage();
const gl = (() => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
})();
if (!gl) fail(N_("Graphics could not start"), N_("This browser could not open a WebGL 2 drawing surface. Try another browser, or close other 3D tabs. Your progress is safe on this device."));
else
  start().catch((e) => {
    console.error("Fleecefall", e);
    fail(N_("Something went wrong"), N_("The island could not be drawn. Reload to try again. Your progress is safe on this device."));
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
  setLanguage(settings.language ?? detectLanguage());
  translatePage();
  const reducedMotion = settings.reducedMotion ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = settings.graphics === "phone" || (settings.graphics === "auto" && (matchMedia("(pointer: coarse)").matches || Math.min(innerWidth, innerHeight) < 600));
  // K3: phone mode loads the lighter phone version of every Blender model.
  setDetail(phone ? "phone" : "full");
  applySettings();

  // The universe this device plays in (universe.js): only its art differs.
  const universe = chosenUniverse(params, storage);
  const look = await loadLook(universe, { phone, reducedMotion });
  const engine = createEngine($("#view"), { phone, reducedMotion, look });
  const fx = particles(engine.scene, phone ? 90 : 180, look);
  const ctx = {
    engine,
    save,
    fx,
    sfx,
    reducedMotion,
    phone,
    where: "home",
    world: null,
    cam: { yaw: 0, pitch: 0.32, dist: 8.5 },
    settings,
    setGoal,
  };
  // J10: photo mode (photo.js) once opened; declared early for the frame loop.
  let photo = null, photoLoad = null;
  // Online parts (cloud backup, server Wool, Flock) start only with a session.
  const online = createOnline({ handle, storage });
  ctx.online = online;
  ctx.handle = handle;
  const input = createInput($("#view"), { onKey: key, bindings: settings.keys });
  ctx.input = input;
  input.menus(() => {
    try {
      return panelOpen() || map.open || builder.active || !!ctx.onSkip || !!photo?.active;
    } catch {
      return false;
    }
  });
  // H1, H2: the opt-in market district; its market code loads only on arrival.
  const wallsheep = createWallSheep(ctx);
  // K6: opt-in diagnostics, kept on this device.
  const diag = createDiagnostics({ storage, engine, info: () => ({ game: "Fleecefall " + VERSION, graphics: phone ? "phone" : "full", language: language(), place: ctx.where }) });
  diag.set(settings.diagnostics);
  const player = createPlayer(engine.scene, save.pilot.sheep);
  ctx.player = player;

  // A pilot opens the moment its medal, rank, catch or milestone is in the
  // save; the wardrobe says so once. A quiet sync (coming home from a classic
  // game) leaves the news for the cheer once the island is on screen.
  const known = new Set(flyable(save));
  let hush = false;
  function notePilots() {
    for (const id of flyable(save))
      if (!known.has(id)) {
        known.add(id);
        toast(t("{name} joined your wardrobe", { name: esc(sheepLooks[id]?.name || id) }));
      }
  }

  // Persist after each change; reopen if another tab moved ahead.
  let dirty = false;
  function commit() {
    if (!handle.write()) {
      if (handle.stale) {
        toast(t("This island was changed in another tab. Reloading it…"));
        setTimeout(() => location.reload(), 1400);
      } else if (!handle.durable) toast(t("Progress can't be saved in this browser. It lasts until you close the tab."));
    }
    dirty = false;
    refreshHud();
    if (!hush) notePilots();
  }
  ctx.commit = commit;

  // Results from the classic game come home as medals and Wool.
  function sync(quiet = false) {
    let old = null;
    try {
      old = JSON.parse(storage.getItem("odyssey"));
    } catch {}
    const r = syncClassic(save, old);
    // D7: missions, stamps, eggs, crystals and XP come home too.
    const d7 = syncPassport(save, old, { raised: r.medals.reduce((n, m) => n + m.to - m.from, 0) });
    r.passport = d7;
    r.wool += d7.wool;
    r.changed ||= d7.changed;
    if (!r.changed) return r;
    hush = quiet;
    commit();
    hush = false;
    if (!quiet) celebrate(r);
    return r;
  }
  function celebrate(r) {
    const best = r.games.at(-1);
    if (best) {
      sfx("medal");
      toast(t("{tier} medal · {game}<small>+{wool} Wool. It's on your trophy shelf.</small>", { tier: tierNames[best.tier], game: esc(games[best.game].name), wool: fmt(r.wool) }), { big: true, ms: 5200 });
    } else if (r.wool) toast(t("+{wool} Wool from your last games", { wool: fmt(r.wool) }));
    for (const k of r.ranks) toast(t("{district} district: {rank} rank<small>A new set piece is open in the builder.</small>", { district: districts[k.district].name, rank: ranks[k.rank].name }), { big: true, ms: 5200 });
    const d7 = r.passport;
    if (d7?.missions.length || d7?.stamps.length || d7?.eggs || d7?.crystals)
      toast(t("Passport: {n} new<small>Missions, stamps and finds from the classic game. Open the passport from the pause menu.</small>", { n: d7.missions.length + d7.stamps.length + d7.eggs + d7.crystals }), { big: true, ms: 5200 });
    for (const l of d7?.levels || []) toast(t("{name} reached level {n}", { name: esc(sheepLooks[l.sheep]?.name || l.sheep), n: l.level }));
    notePilots();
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
        t("Keep your island safe"),
        `<p>${t("You won your first medal. Sign in with Phantom or Google and back up your game, so your island, garage and medals survive a new phone or a cleared browser.")}</p>
         <p class="note">${t("Signing in is optional. Guests keep playing either way.")}</p>
         <div class="row"><button class="primary" type="button" data-classic="account">${t("Sign in and back up")}</button><button type="button" data-close>${t("Not now")}</button></div>`,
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
    if (ctx.where === "wallsheep" && where !== "wallsheep") wallsheep.stop();
    if (where !== "visit") ctx.visiting = null;
    ctx.where = where;
    const w = where === "home" ? buildHome(save) : where === "visit" ? visitWorld() : where === "wallsheep" ? buildWallSheep(save, wallsheep) : where === "lowfold" ? buildSkyport(save, { drop: () => loadPlay().then((P) => P.start("lowfold", "roam")) }) : buildHub(where, save);
    ctx.world = w;
    player.world = w;
    engine.scene.add(w.group);
    if (spawn) {
      player.place(w.spawn.x, 0.3, w.spawn.z, w.spawn.yaw);
      ctx.cam.yaw = w.spawn.yaw;
      snapCamera();
    }
    if (where === "home" || where === "visit") {
      engine.setSky("#0b0630", "#3b1d7a", where === "visit" ? "#ffb3e0" : "#ff9ad8");
      engine.setFog("#2a1a66", 70, 260);
    } else {
      const d = districts[where] || destinations[where];
      engine.setSky("#0b0630", "#2b1a6a", d.color);
      engine.setFog("#25165e", 70, 260);
    }
    if (where === "wallsheep") wallsheep.start(w);
    setPlace(w.name);
    setGoal("");
    $("#buildBtn").hidden = where !== "home" || !has(save, "tutorial");
    refreshHud();
  }
  // G2: a friend's island, built from what the server showed (never their device).
  function visitWorld() {
    const v = ctx.visiting;
    const w = buildHome(ctx.visitSave);
    for (const tf of w.tufts) w.group.remove(tf.node);
    w.tufts.length = 0;
    w.name = t("{name}'s island", { name: v.name });
    const S = w.spots;
    // Their pilot waits by the trophy shelf; walk up to leave a like.
    const host = make("ff.sheep", { look: v.sheep });
    const hx = (S.shelf.x + S.pad.x) * 0.3, hz = (S.shelf.z + S.pad.z) * 0.3;
    host.position.set(hx, 0, hz);
    host.rotation.y = Math.atan2(-hx, -hz) + Math.PI;
    host.name = "ff.visit.host";
    w.group.add(host);
    w.colliders.push({ x: hx, z: hz, r: 0.7 });
    w.uses.push(
      { x: S.pad.x, z: S.pad.z, r: 3.6, home: true, text: t("Fly home") },
      { x: S.shelf.x, z: S.shelf.z, r: 3.2, text: t("Look at {name}'s trophy shelf", { name: v.name }), run: () => actions["visit-shelf"]() },
      { x: hx, z: hz, r: 2.2, text: v.liked ? t("Say hello") : t("Like {name}'s island", { name: v.name }), run: () => (ctx.visiting?.liked ? actions["visit-shelf"]() : actions["island-like"]({ dataset: { pilot: v.pilot } })) },
    );
    return w;
  }
  ctx.visitIsland = (v) => {
    const vehicles = Array.isArray(v.vehicles) ? v.vehicles : [];
    ctx.visiting = v;
    ctx.visitSave = normalise({
      schema: SCHEMA,
      pilot: { sheep: v.sheep },
      island: { stage: v.stage, pieces: Array.isArray(v.pieces) ? v.pieces : [] },
      garage: { vehicles: Object.fromEntries(vehicles.map((k) => [k, {}])), active: { street: vehicles.find((k) => vehicleList.some(([key, type]) => key === k && type === "street")) } },
      medals: Object.fromEntries((Array.isArray(v.shelf) ? v.shelf : []).map((m) => [m.medal, { tier: m.tier, time: m.time, score: m.score }])),
      flags: ["opening", "tutorial"],
    });
    map.hide();
    closePanel(true);
    $("#hud").hidden = false;
    $("#touch").hidden = !input.state.touch;
    enter("visit");
    if (!reducedMotion) flash();
    sfx("launch");
    toast(t("{name}'s island<small>Walk up to their pilot to leave a like. The rocket pad flies you home.</small>", { name: esc(v.name) }), { big: true, ms: 5200 });
  };
  // D5: guided flight. A search result flies to its district; on arrival a
  // beam of light stands on the game's pad until the pilot reaches it.
  let guideTarget = null, guide = null;
  function stopGuide() {
    if (!guide) return;
    guide.beam.removeFromParent();
    guide.stop?.();
    guide = null;
  }
  ctx.guideTo = (a) => (guideTarget = a);
  ctx.startGuide = () => {
    const a = guideTarget;
    guideTarget = null;
    stopGuide();
    const pad = a && ctx.world?.pads?.find((p) => p.game === a.game);
    if (!pad) return;
    const beam = new T.Mesh(
      new T.CylinderGeometry(0.95, 0.95, 40, 28, 1, true),
      new T.MeshBasicMaterial({ color: "#ffe27a", transparent: true, opacity: reducedMotion ? 0.35 : 0.26, depthWrite: false, side: T.DoubleSide }),
    );
    beam.name = "ff.guide";
    beam.position.set(pad.x, 20, pad.z);
    const group = ctx.world.group;
    group.add(beam);
    setGoal(t("<b>Follow the beam</b> to {game}.", { game: esc(a.name) }));
    const stop = engine.tick((dt) => {
      if (!guide || ctx.world.group !== group) return stopGuide();
      if (!reducedMotion) beam.material.opacity = 0.2 + Math.sin(performance.now() / 300) * 0.08;
      if (Math.hypot(player.pos.x - pad.x, player.pos.z - pad.z) < 2.2) {
        stopGuide();
        sfx("coin");
        setGoal(t("<b>{game}</b>: press Use to play.", { game: esc(a.name) }));
        setTimeout(() => setGoal(""), 6000);
      }
    });
    guide = { beam, stop, game: a.game };
  };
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
    toast(t("Your island grew!<small>Stage {stage} of {stages}: {area} m² more to build on.</small>", { stage: save.island.stage + 1, stages: growth.length, area: Math.round(Math.PI * (R * R - oldR * oldR)) }), { big: true, ms: 4600 });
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
    $("#medalChip").setAttribute("aria-label", t("{n} medals", { n: medalTotal() }));
    $("#mapBtn").hidden = !has(save, "tutorial");
    $("#buildBtn").hidden = ctx.where !== "home" || !has(save, "tutorial");
    $("#photoBtn").hidden = !has(save, "tutorial");
    $("#soundBtn").setAttribute("aria-pressed", String(soundOn()));
  }
  function applySettings() {
    document.body.classList.toggle("contrast", settings.highContrast);
    document.body.classList.toggle("still", !!(settings.reducedMotion ?? false));
    document.documentElement.style.setProperty("--scale", String(settings.textScale / 100));
    document.body.classList.toggle("bigText", settings.textScale >= 140);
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
  $("#photoBtn").onclick = () => openPhoto();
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
    if (ctx.where !== "home") return toast(t("The builder works on your home island."));
    if (!has(save, "tutorial")) return toast(t("Fix your rocket first."));
    closePanel(true);
    builder.open();
    prompt(null);
    sfx("open");
  }
  const map = createStarMap(ctx);
  function openMap(select) {
    if (!has(save, "tutorial")) return toast(t("Fix your rocket first. It's the one in bits."));
    closePanel(true);
    if (builder.active) builder.close();
    prompt(null);
    $("#hud").hidden = true;
    $("#touch").hidden = true;
    map.show(select);
  }
  ctx.mapAction = (a, tab) => actions[a]?.({ dataset: { tab: tab || undefined } });
  ctx.closeMap = () => {
    map.hide();
    $("#hud").hidden = false;
    $("#touch").hidden = !input.state.touch;
    snapCamera();
  };
  ctx.arrive = (id, warp) => {
    // H1: WallSheep opens only for players who chose it.
    if (id === "wallsheep" && !wallsheepOpen(save)) return openMap("wallsheep");
    map.hide();
    $("#hud").hidden = false;
    $("#touch").hidden = !input.state.touch;
    enter(id);
    if (warp && !reducedMotion) flash();
    sfx("launch");
    const d = districts[id];
    if (id === "wallsheep") toast(t("WallSheep<small>The market district. Prices to read, venues to visit; no wallet and no trading here.</small>"), { big: true });
    else if (id === "lowfold") toast(t("Skyport<small>Step into the Groundlift to drop down to Lowfold, the city at ground level.</small>"), { big: true });
    else toast(d ? t("{name} district<small>{title}. Step onto a glowing pad to play.</small>", { name: esc(d.name), title: esc(d.title) }) : t("Home sweet home"), { big: !!d });
    flag(save, "visited-" + id);
    commit();
  };
  // A guided flight starts its beam once the district is on screen.
  const arriveBase = ctx.arrive;
  ctx.arrive = (id, warp) => {
    arriveBase(id, warp);
    if (guideTarget?.where === id) ctx.startGuide();
    else guideTarget = null;
  };
  ctx.guide = () => (guide ? { game: guide.game } : null);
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
    // A rebuilt game owns the keys while it runs (E20).
    if (ctx.playing && ctx.play$) return ctx.play$.key(e);
    if (ctx.onSkip && ["Escape", "Enter", "Space"].includes(e.code || e.key)) {
      ctx.onSkip();
      e.preventDefault();
      return false;
    }
    if (photo?.active) return (photo.key(e) ? (e.preventDefault?.(), false) : false);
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
    else if (input.is(e.code, "photo") && has(save, "tutorial")) openPhoto();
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
    photo: () => openPhoto(),
    map: () => openMap(),
    build: () => openBuilder(),
    home: () => goHome(),
    wardrobe: () => wardrobePanel(),
    universe: () => universePanel(),
    "universe-go": (b) => enterUniverse(b.dataset.id),
    story: () => storyPanel(),
    game: (b) => gamePanel(b.dataset.game),
    activity: () => import("./activity.js?v=b336b29de8ed").then((m) => m.activityPanel(ctx)),
    // D7: the passport panel loads on first use.
    passport: () => import("./passport-panel.js?v=ba14dcf21047").then((m) => m.passportPanel(save, { names: Object.fromEntries(sheepIds.map((k) => [k, sheepLooks[k]?.name || k])) })),
    shelf: () => shelfPanel(),
    garage: () => garagePanel(),
    settings: () => settingsPanel(),
    help: () => helpPanel(),
    controls: () => controlsPanel(),
    rebind: (b) => rebind(b),
    "keys-reset": () => {
      for (const k of Object.keys(settings.keys)) delete settings.keys[k];
      commit();
      controlsPanel(t("Keys reset to the defaults."));
    },
    wool: () => woolPanel(),
    marketRefresh: () => wallsheep.refresh(),
    wallsheepOn: () => {
      setWallsheep(save, true);
      commit();
      sfx("open");
      if (map.open) map.refresh();
      else settingsPanel();
    },
    wallsheepOff: () => {
      setWallsheep(save, false);
      commit();
      if (ctx.where === "wallsheep") {
        closePanel(true);
        ctx.arrive("home", true);
      }
      if (map.open) map.refresh();
      else if (panelOpen()) settingsPanel();
      toast(t("WallSheep is hidden. Open it again from the star map or Settings."));
    },
    diagnostics: () => diagnosticsPanel(),
    diagCopy: async () => {
      try {
        await navigator.clipboard.writeText(diag.text());
        toast(t("Report copied."));
      } catch {
        toast(t("Copying is blocked here. Use Download instead."));
      }
    },
    diagDownload: () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([diag.text()], { type: "application/json" }));
      a.download = "fleecefall-diagnostics.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
    diagClear: () => {
      diag.clear();
      diagnosticsPanel();
      toast(t("Saved errors cleared."));
    },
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
      if (!canFly(save, id)) return;
      save.pilot.sheep = id;
      if (save.pilot.buddy === id) save.pilot.buddy = null;
      player.dress(id);
      ctx.wear();
      commit();
      sfx("coin");
      wardrobePanel();
    },
    toggle: (b) => {
      const k = b.dataset.key;
      if (k === "contrast") settings.highContrast = !settings.highContrast;
      if (k === "hints") settings.hints = !settings.hints;
      if (k === "captions") settings.captions = !settings.captions;
      if (k === "diagnostics") diag.set((settings.diagnostics = !settings.diagnostics));
      if (k === "motion") settings.reducedMotion = settings.reducedMotion === null ? true : settings.reducedMotion ? false : null;
      if (k === "sound") settings.audio.sfx = !settings.audio.sfx;
      if (k === "graphics") settings.graphics = { auto: "full", full: "phone", phone: "auto" }[settings.graphics];
      applySettings();
      commit();
      settingsPanel();
      if (k === "graphics" || k === "motion") toast(t("Reload to apply the new graphics and motion settings."));
    },
  };
  function menuButton(act, title, sub = "", primary = false) {
    return `<button type="button" data-act="${act}" class="${primary ? "primary" : ""}"><span>${title}${sub ? `<small>${sub}</small>` : ""}</span></button>`;
  }
  function pauseMenu() {
    if (opening) return;
    sfx("open");
    const done = has(save, "tutorial");
    const key = (a) => keyName(input.bound(a));
    openPanel(
      t("Paused"),
      `<div class="menuList">
        ${menuButton("resume", t("Resume"), "", true)}
        ${menuButton("universe", t("Universe"), t("{name}: switch the art style of the whole game", { name: universeById(universe).name }))}
        ${done ? menuButton("map", t("Star map"), t("Fly to the districts, the shared world and more · {key}", { key: key("map") })) : ""}
        ${done && ctx.where === "home" ? menuButton("build", t("Build"), t("Place set pieces bought with Wool · {key}", { key: key("build") })) : ""}
        ${ctx.where !== "home" ? menuButton("home", t("Fly home"), t("Back to your island · {key}", { key: key("home") })) : ""}
        ${done ? menuButton("wardrobe", t("Wardrobe"), t("Choose your pilot from the cast")) : ""}
        ${done ? menuButton("photo", t("Photo mode"), t("Pause, frame a shot and save it · {key}", { key: key("photo") })) : ""}
        ${menuButton("shelf", t("Trophy shelf"), t("Medals and district ranks"))}
        ${done ? menuButton("passport", t("Passport"), t("Stamps, missions, eggs, crystals and pilot levels")) : ""}
        ${done ? menuButton("goals", t("Goals"), t("Three a day and two a week, paid in Wool")) : ""}
        ${done ? menuButton("garage", t("Garage"), t("Your vehicles and the race calendar")) : ""}
        ${done ? menuButton("shop", t("Island shop"), t("Rocket parts, outfits, gear, the forge and the garage, for Wool")) : ""}
        ${menuButton("wool", t("Wool"), t("Your balance and how to earn more"))}
        ${menuButton("settings", t("Settings and help"), t("Sound, language, controls, accessibility and how to play"))}
        ${tutorial?.active ? menuButton("skipTutorial", t("Skip the tutorial"), t("Fix the rocket and open the island now")) : ""}
        ${menuButton("opening", t("Watch the opening again"))}
        ${menuButton("flock", t("Flock"), online.hasSession ? t("Friends, friend code and boards") : t("Add friends after signing in"))}
        ${done ? menuButton("loom", t("Loomworks rooms"), t("Work side by side: text and focus blocks")) : ""}
        ${menuButton("account", t("Account and backup"), online.hasSession ? t("Backup, Wool history, your data") : t("Sign in to keep your island safe"))}
        <a class="ghost" href="../" style="color:inherit;text-decoration:none;text-align:center;border-radius:16px;padding:12px">${t("Play RocketSheep Odyssey, the classic game")}</a>
      </div>
      <p class="note" style="margin-top:12px">Fleecefall ${VERSION} · ${t("save schema {n}", { n: SCHEMA })} · ${handle.durable ? t("saved on this device") : t("not saved: storage is blocked")}${save.origin.from === "odyssey-v1" ? " · " + t("carried over from RocketSheep Odyssey") : ""}</p>`,
    );
  }
  // K6: the report, readable before anything leaves the device.
  function diagnosticsPanel() {
    const r = diag.report();
    const f = r.frames;
    const row = (k, v) => `<span>${k}</span><b>${esc(v ?? "—")}</b>`;
    openPanel(
      t("Diagnostics report"),
      `<p>${t("This report stays on this device. Copy or download it to share it with us when you report a problem.")}</p>
       <div class="events mrows">
         ${row(t("First picture"), Number.isFinite(r.timing.firstFrameMs) ? t("{n} ms", { n: fmt(r.timing.firstFrameMs) }) : "—")}
         ${row(t("Ready to play"), Number.isFinite(r.timing.playableMs) ? t("{n} ms", { n: fmt(r.timing.playableMs) }) : "—")}
         ${row(t("Files and size"), t("{files} files · {kb} KB", { files: r.timing.files, kb: fmt(r.timing.transferKB) }))}
         ${row(t("Frame time (median · 95%)"), f ? t("{a} ms · {b} ms", { a: f.median, b: f.p95 }) : "—")}
         ${row(t("Slow frames"), f ? t("{n} of {total}", { n: f.over33, total: f.frames }) : "—")}
         ${row(t("Graphics"), r.graphics === "phone" ? t("Phone") : t("Full"))}
         ${row(t("Errors saved"), String(r.errors.length))}
       </div>
       <details style="margin-top:10px"><summary>${t("Everything in the report")}</summary><pre class="diag">${esc(diag.text())}</pre></details>
       <div class="row" style="margin-top:12px"><button class="primary" type="button" data-act="diagCopy">${t("Copy")}</button><button type="button" data-act="diagDownload">${t("Download")}</button><button type="button" data-act="diagClear">${t("Clear errors")}</button><button type="button" data-act="settings">${t("Back")}</button></div>`,
      { wide: true },
    );
  }
  // J6: sound captions, when Settings turns them on.
  const cueBox = document.createElement("div");
  cueBox.id = "cues";
  cueBox.setAttribute("aria-hidden", "true");
  document.body.append(cueBox);
  setCueHandler((name, cue) => {
    if (!settings.captions) return;
    const el = document.createElement("span");
    el.textContent = "♪ " + t(cue.caption);
    if (cue.warn) el.className = "warn";
    cueBox.append(el);
    while (cueBox.children.length > 3) cueBox.firstChild.remove();
    setTimeout(() => el.remove(), 2300);
  });
  // K5: say when the network is gone and when it is back. Play never waits on it.
  const netChip = document.createElement("div");
  netChip.id = "netChip";
  netChip.setAttribute("role", "status");
  netChip.hidden = true;
  document.body.append(netChip);
  let netTimer = 0;
  function network(online) {
    clearTimeout(netTimer);
    netChip.classList.toggle("back", online);
    netChip.textContent = online
      ? ctx.online?.hasSession
        ? t("Back online. Your island is syncing.")
        : t("Back online.")
      : t("Offline. Your island keeps playing and saving on this device.");
    netChip.hidden = false;
    if (online) netTimer = setTimeout(() => (netChip.hidden = true), 3500);
  }
  addEventListener("offline", () => network(false));
  addEventListener("online", () => network(true));
  if (navigator.onLine === false) network(false);
  // J9: settings, controls and help live in one panel with three tabs.
  function settingsTabs(on) {
    const tab = (act, label) =>
      `<button type="button" role="tab" data-act="${act}" aria-selected="${act === on}" ${act === on ? 'tabindex="-1"' : ""}>${label}</button>`;
    return `<div class="tabs" role="tablist" aria-label="${t("Settings and help")}">${tab("settings", t("Settings"))}${tab("controls", t("Controls"))}${tab("help", t("How to play"))}</div>`;
  }
  function settingsPanel() {
    const on = (v) => (v ? t("On") : t("Off"));
    const toggle = (key, value, label, note = "") =>
      `<div class="setting"><span id="set-${key}">${label}${note ? `<br><small class="note">${note}</small>` : ""}</span><button class="toggle" type="button" data-act="toggle" data-key="${key}" aria-describedby="set-${key}" ${typeof value === "boolean" ? `aria-pressed="${value}"` : ""}><span class="sr">${label}: </span>${typeof value === "boolean" ? on(value) : value}</button></div>`;
    const range = (id, label, min, max, value, step = 1) =>
      `<div class="setting"><label for="${id}">${label}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
    openPanel(
      t("Settings"),
      `${settingsTabs("settings")}
       <h3 class="section">${t("Language")}</h3>
       <div class="setting"><label for="lang">${t("Language")}</label><select id="lang">
         <option value=""${settings.language ? "" : " selected"}>${t("Same as this device")}</option>
         ${languages.map(([code, name]) => `<option value="${code}" lang="${code}"${settings.language === code ? " selected" : ""}>${esc(name)}</option>`).join("")}
       </select></div>
       <h3 class="section">${t("Sound")}</h3>
       ${toggle("sound", settings.audio.sfx, t("Sound effects"))}
       ${range("vol", t("Volume"), 0, 100, settings.audio.volume)}
       <h3 class="section">${t("Camera and graphics")}</h3>
       ${range("camspeed", t("Camera speed"), 40, 180, settings.camera)}
       ${toggle("graphics", { auto: t("Auto"), full: t("Full"), phone: t("Phone") }[settings.graphics], t("Graphics"), t("Auto picks phone mode on small touch screens"))}
       <h3 class="section">${t("Accessibility")}</h3>
       ${range("textsize", t("Text size"), 80, 200, settings.textScale, 10)}
       ${toggle("motion", settings.reducedMotion === null ? t("System") : on(settings.reducedMotion), t("Reduced motion"), t("Skips spins, shakes and fly-bys"))}
       ${toggle("contrast", settings.highContrast, t("High contrast"), t("Also follows your device's contrast setting"))}
       ${toggle("hints", settings.hints, t("Hints"))}
       ${toggle("captions", settings.captions, t("Sound captions"), t("Names each sound on screen, for playing without sound"))}
       <div class="setting"><span>${t("Keyboard controls")}<br><small class="note">${t("Change any key")}</small></span><button type="button" data-act="controls">${t("Controls")}</button></div>
       <h3 class="section">${t("Places")}</h3>
       <div class="setting"><span>${t("WallSheep market district")}<br><small class="note">${t("Opt-in. Token prices and outside venues appear only there.")}</small></span><button class="toggle" type="button" data-act="${wallsheepOpen(save) ? "wallsheepOff" : "wallsheepOn"}" aria-pressed="${wallsheepOpen(save)}"><span class="sr">${t("WallSheep market district")}: </span>${wallsheepOpen(save) ? t("Shown") : t("Hidden")}</button></div>
       <h3 class="section">${t("Diagnostics")}</h3>
       ${toggle("diagnostics", settings.diagnostics, t("Local diagnostics"), t("Keeps load times, frame times and errors on this device, to share if you report a problem. Never wallet, chat or account data."))}
       ${settings.diagnostics ? `<div class="setting"><span>${t("Diagnostics report")}</span><button type="button" data-act="diagnostics">${t("View")}</button></div>` : ""}
       <p class="note" style="margin-top:12px">${t("Settings stay on this device.")}</p>`,
    );
    const bind = (id, fn) => $("#" + id).addEventListener("change", (e) => (fn(+e.target.value), applySettings(), commit()));
    bind("vol", (v) => (settings.audio.volume = v));
    bind("camspeed", (v) => (settings.camera = v));
    bind("textsize", (v) => (settings.textScale = v));
    $("#lang").addEventListener("change", (e) => {
      settings.language = e.target.value || null;
      changeLanguage();
      settingsPanel();
      $("#lang")?.focus();
    });
  }
  // J8: a new language applies at once. Panels redraw, page text swaps, and
  // the world rebuilds so its signs read in the new language.
  function changeLanguage() {
    setLanguage(settings.language ?? detectLanguage());
    translatePage();
    commit();
    if (!opening && !builder.active) ctx.rebuild();
    else setPlace(ctx.world.name);
    promptKey = null;
    social?.refresh?.();
    toast(t("Language: {name}", { name: languages.find(([c]) => c === language())[1] }));
  }
  // J4: rebind any key. Choosing a key another action uses swaps the two.
  function controlsPanel(note = "") {
    openPanel(
      t("Controls"),
      `${settingsTabs("controls")}
       ${note ? `<p class="okNote" role="status">${esc(note)}</p>` : ""}
       <h3 class="section">${t("Keyboard")}</h3>
       <div class="controls">${bindable
         .map(([a, label]) => `<div class="setting"><span>${esc(t(label))}</span><button type="button" class="keycap" data-act="rebind" data-action="${a}" aria-label="${esc(t("{action}: {key}. Change", { action: t(label), key: keyName(input.bound(a)) }))}">${esc(keyName(input.bound(a)))}</button></div>`)
         .join("")}</div>
       <p class="note">${t("Arrows, Enter and right Shift always work too. <kbd>Esc</kbd> always pauses.")}</p>
       <div class="row"><button type="button" data-act="keys-reset">${t("Reset to defaults")}</button></div>`,
    );
  }
  function rebind(b) {
    const action = b.dataset.action;
    const name = (a) => t(bindable.find(([x]) => x === a)[1]);
    b.textContent = t("Press a key…");
    b.classList.add("listening");
    input.capture((code) => {
      if (!code) return controlsPanel();
      if (reserved(code)) return controlsPanel(t("{key} can't be used. Pick another key.", { key: keyName(code) }));
      const old = input.bound(action);
      const clash = bindable.find(([a]) => a !== action && input.bound(a) === code)?.[0];
      settings.keys[action] = code;
      if (clash) settings.keys[clash] = old;
      commit();
      controlsPanel(clash ? t("Swapped: {action} is now {key}.", { action: name(clash), key: keyName(old) }) : t("{action}: {key}.", { action: name(action), key: keyName(code) }));
    });
  }
  function helpPanel() {
    const k = (a) => `<kbd>${esc(keyName(input.bound(a)))}</kbd>`;
    const keys = { forward: k("forward"), left: k("left"), back: k("back"), right: k("right"), sprint: k("sprint"), jump: k("jump"), use: k("use"), map: k("map"), build: k("build"), home: k("home") };
    openPanel(
      t("How to play"),
      `${settingsTabs("help")}
       <h3>${t("Keyboard and mouse")}</h3>
       <p>${t("{forward}{left}{back}{right} or arrows to walk, {sprint} to run, {jump} to jump. Hold {jump} in the air to fire the jetpack. {use} to use, {map} for the star map, {build} to build, {home} to fly home, <kbd>Esc</kbd> to pause. Drag to turn the camera, scroll to zoom. In menus, arrows and <kbd>Tab</kbd> move between buttons.", keys)} <button type="button" class="linkish" data-act="controls">${t("Change keys")}</button></p>
       <h3>${t("Touch")}</h3>
       <p>${t("Drag on the left half to walk and on the right half to look. Pinch to zoom. <b>Jump</b> jumps, hold it in the air to fly. <b>Use</b> opens what you stand next to. The buttons at the top open the star map, the builder and this menu.")}</p>
       <h3>${t("Gamepad")}</h3>
       <p>${t("Left stick to walk, right stick to look, <kbd>A</kbd> to jump and fly, <kbd>X</kbd> to use, click the left stick or hold <kbd>RT</kbd> to run, <kbd>Y</kbd> for the star map, <kbd>RB</kbd> to build, <kbd>Select</kbd> to fly home, <kbd>Start</kbd> to pause. In menus and on the star map, the D-pad moves, <kbd>A</kbd> chooses and <kbd>B</kbd> goes back.")}</p>
       <h3>${t("Building")}</h3>
       <p>${t("Pick a piece from the tray and tap the island. A piece you don't own yet is bought when you place it. Tap a placed piece to rotate, move or store it. <kbd>R</kbd> rotates, <kbd>Del</kbd> stores, <kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes, and undoing a purchase refunds it.")}</p>
       <p>${t("Without a mouse: the arrow keys or the D-pad move the piece, <kbd>Space</kbd> or <kbd>X</kbd> places it, <kbd>R</kbd> or <kbd>Y</kbd> turns it. With nothing picked, left and right step through the pieces on your island. On a touch screen, the <b>Rotate</b> button turns the piece.")}</p>
       <h3>${t("Falling off")}</h3>
       <p>${t("Walk off the edge and your sheep flips and rockets back. No harm done.")}</p>`,
    );
  }
  function woolPanel() {
    const pending = save.wool.pending.reduce((n, c) => n + c.amount, 0);
    const span = (lo, hi) => t("{low} to {high}", { low: fmt(lo), high: fmt(hi) });
    openPanel(
      t("Wool"),
      `<p style="font-size:1.4em;color:var(--text)">${woolIcon} <b>${fmt(woolBalance(save))}</b> ${t("Wool")}</p>
       ${save.wool.server ? `<p class="note">${t("Signed in. Your balance lives on the server.")} ${pending ? t("{n} Wool from recent games is waiting to be confirmed.", { n: fmt(pending) }) : ""}</p>` : `<p class="note">${t("Guest Wool, kept on this device.")}${save.origin.from === "odyssey-v1" ? " " + t("Your RocketSheep Odyssey credits came across at 1 credit to 1,000 Wool.") : ""}</p>`}
       <h3>${t("Earning Wool")}</h3>
       <div class="events" style="grid-template-columns:1fr auto">
         <span>${t("Finishing the tutorial, once")}</span><b>${fmt(economy.tutorialGrant)}</b>
         <span>${t("Today's Wool tufts on your island")}</span><b>${economy.tuftsPerDay} × ${fmt(economy.tuftValue)}</b>
         <span>${t("A new medal in a short game (bronze to gold)")}</span><b>${span(economy.shortFinish[1], economy.shortFinish[3])}</b>
         <span>${t("A new medal in a flagship game")}</span><b>${span(economy.flagshipFinish[1], economy.flagshipFinish[3])}</b>
         <span>${t("First bronze, silver, gold in each game")}</span><b>${economy.firstMedal.slice(1).map(fmt).join(" / ")}</b>
       </div>
       <p class="note">${t("Signed-in players are paid for every finish, not only new medals (half pay after five finishes of one event in a day, none after fifteen), and for daily and weekly goals. Guests are paid for new or better medals only.")}</p>
       <h3>${t("Spending Wool")}</h3>
       <p>${t("Set pieces at the builder's bench; rocket parts, outfits, gear, vehicles and car parts in the island shop. The classic garage spends the same Wool.")}</p>
       <div class="row"><button type="button" class="primary" data-act="shop">${t("Open the island shop")}</button></div>
       <p class="note">${t("Wool is earned in play. It can't be traded, sent or changed back into anything.")}</p>`,
    );
  }
  function shelfPanel() {
    const rows = Object.entries(districts)
      .map(([k, d]) => {
        const rank = districtRank(save, k), next = nextRank(save, k);
        return `<div class="gameCard"><h3 style="color:${d.color}">${esc(d.name)} ${tierTag(rank)} <span class="note" style="font-family:Nunito;font-size:13px">${t("{rank} rank", { rank: ranks[rank].name })}${next ? " · " + t("{n} to {rank}", { n: next.need, rank: next.name }) : ""}</span></h3>
          <div class="progress"><i style="width:${(districtPoints(save, k) / 9) * 100}%"></i></div>
          <div class="events">${d.games.map((g) => `<span>${esc(games[g].name)}</span><span>${t("{n} events", { n: medalsIn(save, g).filter((m) => m.tier).length })}</span>${medalDots(gameTier(save, g))}`).join("")}</div></div>`;
      })
      .join("");
    openPanel(
      t("Trophy shelf"),
      `<p>${t("Each game shows its best medal. Three medal tiers in a district raise its rank, and each rank opens a new set piece for your island.")}</p>
       <div class="row" style="margin-bottom:10px"><button type="button" class="primary" data-act="cups">${t("Season cups")}</button><button type="button" data-act="goals">${t("Goals")}</button><button type="button" data-act="island-stats">${t("Island visitors")}</button></div>${rows}`,
      { wide: true },
    );
  }
  // Universes: the same island, save and Wool in four art styles. Switching
  // reloads into the chosen one; nothing in the save changes.
  function universePanel() {
    const card = (u) => `<button type="button" class="universeCard" data-act="universe-go" data-id="${u.id}" aria-pressed="${u.id === universe}">
        <img src="${u.card}" alt="" width="320" height="180" decoding="async">
        <span><b>${esc(u.name)}</b><small>${t(u.style)}</small><small class="note">${t(u.blurb)}</small></span></button>`;
    openPanel(
      t("Universe"),
      `<p>${t("Choose the universe you play in. Your island, pilots, medals, Wool and friends are the same in all of them; only the art changes.")}</p>
       <div class="universes">${universes.map(card).join("")}</div>
       <p class="note" style="margin-top:10px">${t("The choice is kept on this device. Switching reloads the game in the new universe.")}</p>`,
      { wide: true, focus: '[aria-pressed="true"]' },
    );
  }
  function enterUniverse(id) {
    if (id === universe) return closePanel();
    commit();
    if (!chooseUniverse(id, storage)) return toast(t("This device could not keep the choice. Storage is blocked."));
    const u = universeById(id);
    const veil = document.createElement("div");
    veil.id = "universeVeil";
    veil.dataset.to = id;
    veil.innerHTML = `<div><small>${t("Entering")}</small><b>${esc(u.name)}</b></div>`;
    document.body.append(veil);
    sfx("open");
    const url = new URL(location.href);
    url.searchParams.delete("universe");
    setTimeout(() => location.replace(url.href), reducedMotion ? 0 : 650);
  }
  function wardrobePanel() {
    const tile = (id) => {
      const l = sheepLooks[id];
      const can = canFly(save, id);
      // A universe has its own portrait of every pilot, named by id for the
      // roster pilots whose house-style art hasn't landed yet.
      const art = look?.portraits ? l.art || id : l.art;
      const face = art
        ? `<img class="portrait" src="${look?.portraits || "../assets/fleecefall/sheep/"}${art}.webp" alt="" width="64" height="64" decoding="async">`
        : `<span class="swatch" style="background:${l.wool};--face:${l.face}"></span>`;
      return `<button type="button" data-act="pilot" data-id="${id}" aria-pressed="${save.pilot.sheep === id}" ${can ? "" : "disabled"}>
        ${face}${esc(l.name)}${can ? "" : `<small>${esc(earnText(id))}</small>`}</button>`;
    };
    const groups = pilotGroups
      .map((g) => {
        const n = g.ids.filter((id) => canFly(save, id)).length;
        const title =
          g.id === "starters" ? t("Starters") : g.id === "wild" ? t("Wild Flock · {n} of {total}", { n, total: g.ids.length }) : t("{group} · {n} of {total}", { group: t(g.name), n, total: g.ids.length });
        return `<h3>${title}</h3><div class="pilots">${g.ids.map(tile).join("")}</div>`;
      })
      .join("");
    openPanel(
      t("Wardrobe"),
      `<p>${t("Your pilot flies in every game. The eight starters are always here, Wild Flock sheep join when you catch them, and the rest are earned by playing: medals, district ranks and a growing island. {n} of {total} can fly.", { n: flyable(save).length, total: sheepIds.length })}</p>
       ${groups}
       <div class="row" style="margin-top:14px"><button type="button" data-classic="flock">${t("Companions and pilot skills")}</button><button type="button" data-classic="guide">${t("Wild Flock field guide")}</button></div>
       <div class="row" style="margin-top:10px"><button type="button" class="primary" data-act="shop" data-tab="outfits">${t("Outfits")}</button><button type="button" data-act="shop" data-tab="gear">${t("Gear")}</button></div>
       <p class="note" style="margin-top:8px">${t("Pilots with a portrait fly as their 3D selves, twin-rocket pack included; the newest fly in their own colours until their models arrive. Locked pilots stay grey. Outfits fit every pilot. Your choice is saved and carries over.")}</p>`,
      { wide: true, focus: '[aria-pressed="true"]' },
    );
  }
  function garagePanel() {
    // F2: every vehicle with its Wool price from the one table the server sells from.
    const list = (type) =>
      vehicleList
        .filter(([, kind]) => kind === type)
        .map(([k]) => {
          const owned = !!save.garage.vehicles[k], price = shopItem("vehicle/" + k)?.price;
          const tag = save.garage.active[type] === k ? `<span class="tag gold">${t("Active")}</span>` : owned ? `<span class="tag">${t("Owned")}</span>` : "";
          return `<span>${esc(vehicleNames[k] || k)}</span><span>${tag}</span><span>${freeVehicles[type] === k ? t("Free") : woolIcon + " " + fmt(price)}</span>`;
        })
        .join("");
    let build = 0;
    for (let slot = 0; slot < 6; slot++) for (let rank = 1; rank <= 3; rank++) build += shopItem(`part/merino/${slot}/${rank}`)?.price || 0;
    openPanel(
      t("Garage"),
      `<p>${t("Your vehicles, builds and race records came with you. Buy vehicles and parts here for Wool; tuning and test drives open in the classic garage, which spends the same Wool.")}</p>
       <div class="row"><button type="button" class="primary" data-act="shop" data-tab="garage">${t("Buy vehicles and parts")}</button><button type="button" data-act="shop" data-tab="rocket">${t("Rocket parts")}</button></div>
       <h3>${t("Street cars")}</h3><div class="events">${list("street")}</div>
       <h3>SpaceSheeps</h3><div class="events">${list("orbit")}</div>
       <p class="note">${t("Prices in Wool, from the draft Wool economy. Parts go up in three ranks; a full six-part build costs {wool} Wool.", { wool: fmt(build) })}</p>
       <div class="row" style="margin-top:14px"><button type="button" data-classic="garage">${t("Street workshop")}</button><button type="button" data-classic="spacesheep">${t("Orbit workshop")}</button><button type="button" data-classic="races">${t("Race calendar")}</button></div>`,
    );
  }
  // Arseus-de-YHWH answers at the Aureus altar (arseus.js). Wishes are the
  // holders' own, checked by the server in the classic game; decrees change
  // the shared world and come only from the reviewed decree log.
  function arseusPanel() {
    const now = currentDecree();
    const lang = language();
    const recent = decrees.filter(validDecree).slice(-5).reverse();
    openPanel(
      ARSEUS,
      `<p>${t("Arseus-de-YHWH, the god of the clouds, watches over the sky islands from his throne above them. He answers here, at the Aureus altar.")}</p>
       ${now.last ? `<blockquote class="note">“${esc(saying(now.last, lang))}”</blockquote>` : ""}
       <h3>${t("Wishes")}</h3>
       <p>${t("Aureus, the premium builder, reshapes sky, weather, gardens, architecture and arches from a spoken wish. It opens for wallets holding at least 1,000,000 $YHWH, checked read-only and never cached.")}</p>
       ${save.island.aureus ? `<p class="note">${t("Your current look: {look}.", { look: esc(Object.values(save.island.aureus).join(", ")) })}</p>` : ""}
       <p class="note">${t("Everyone can visit Cloudspire and meet Aureus. The holding check and wishes run in the classic game for now.")}</p>
       <div class="row"><button class="primary" type="button" data-classic="aureus">${t("Meet Aureus")}</button><button type="button" data-classic="cloudspire">${t("Visit Cloudspire")}</button></div>
       <h3>${t("Decrees")}</h3>
       <p class="note">${t("His decrees change the world for everyone. Each one is kept for good: a new decree can follow an old one, but none is ever erased.")}</p>
       <ul>${recent.map((d) => `<li><b>${esc(d.date)}</b> ${esc(saying(d, lang))}</li>`).join("")}</ul>`,
    );
  }
  // Section E: games rebuilt inside Fleecefall, loaded on first use.
  let playing = null;
  const loadPlay = () => (playing ??= import("./play.js?v=fcf11fff912e").then((m) => (ctx.play$ = m.createPlay(ctx))));
  ctx.loadPlay = loadPlay;
  // G6: a live heat for a rebuilt game races right here. Each game's own
  // ready count (3 s in the sky games, about 2 s in the others) and its load
  // (a second or less on most devices)
  // set how early it starts, so its "Go" lands on the server's start.
  for (const g of rebuiltGames)
    if (heatEventsOf(g).length)
      registerStarter(g, (event) => loadPlay().then((P) => P.start(g, event.split("/")[1])), {
        lead: ["ring-rally", "sky-mail", "comet-chase"].includes(g) ? 4000 : 2800,
      });
  ctx.refreshHud = () => refreshHud();
  function gamePanel(game) {
    if (rebuiltGames.includes(game)) return loadPlay().then((P) => P.panel(game));
    const g = games[game], d = districts[ctx.where];
    const events = medalsIn(save, game);
    const tier = gameTier(save, game);
    openPanel(
      g.name,
      `<div class="gameCard"><h3>${esc(g.name)} ${tierTag(tier)} <span class="tag">${g.kind === "flagship" ? t("Flagship") : t("Short game")}</span> ${g.soon ? `<span class="tag soon">${t("Being built")}</span>` : ""}</h3>
        <p>${esc(g.blurb)}</p>
        ${events.length ? `<div class="events">${events.map((m) => `<span>${esc(m.event.replace(/-/g, " "))}</span><span>${m.time ? (m.time / 1000).toFixed(1) + " s" : m.score ? t("{n} pts", { n: fmt(m.score) }) : ""}</span>${medalDots(m.tier)}`).join("")}</div>` : `<p class="note">${t("No medals yet. Every finish pays Wool, and your first bronze pays a bonus.")}</p>`}
        <div class="row">${g.links.map((l, i) => `<button class="${i ? "" : "primary"}" type="button" data-classic="${esc(l.open)}">${esc(l.label)}</button>`).join("")}
        <button type="button" data-act="board" data-game="${game}">${t("Friends board")}</button>
        ${heatEventsOf(game).length ? `<button type="button" data-act="heats" data-game="${game}">${t("Race friends live")}</button>` : ""}</div></div>
       <p class="note">${t("Plays in RocketSheep Odyssey with its classic rules while this game is rebuilt. Your medals and Wool come back here when you return with <b>My island</b>.")}</p>
       <p class="note">${t("{district} district: {rank} rank.", { district: esc(d.name), rank: ranks[districtRank(save, ctx.where)].name })}</p>`,
    );
  }
  // The island story (E13): chapters told so far, and how to reach the next.
  function storyPanel() {
    import("./story.js?v=4bcd0579cc58").then(({ chapters, storyState }) => {
      const st = storyState(save);
      openPanel(
        t("Island story"),
        `<p>${t("{n} of {total} chapters. Every chapter opens by playing.", { n: st.count, total: chapters.length })}</p>
         <div class="progress"><i style="width:${(st.count / chapters.length) * 100}%"></i></div>
         ${chapters
           .map((c, i) =>
             st.open[i]
               ? `<section class="storyChapter"><h3>${i + 1}. ${esc(t(c.title))}</h3><p>${esc(t(c.text))}</p></section>`
               : `<section class="storyChapter locked"><h3>${i + 1}. ${esc(t(c.title))}</h3><p class="note">${esc(t(c.goal))}</p>${c.go ? `<button type="button" data-act="game" data-game="${c.go}">${t("Open {game}", { game: esc(games[c.go].name) })}</button>` : ""}</section>`,
           )
           .join("")}`,
        { wide: true },
      );
    });
  }
  function extrasPanel() {
    const d = districts[ctx.where];
    openPanel(
      t("More in {district}", { district: d.name }),
      `<p>${t("Every game from RocketSheep Odyssey has a home. These are this district's other games and places.")}</p>
       <div class="linkGrid">${d.extras.map((l) => (l.act ? `<button type="button" data-act="${esc(l.act)}">${esc(l.label)}</button>` : `<button type="button" data-classic="${esc(l.open)}">${esc(l.label)}</button>`)).join("")}</div>`,
    );
  }
  function boardPanel() {
    const k = ctx.where, d = districts[k];
    const rank = districtRank(save, k), next = nextRank(save, k);
    const unlocks = Object.entries(pieces).filter(([, p]) => p.rank?.[0] === k);
    openPanel(
      t("{district} medals", { district: d.name }),
      `<p>${t("{rank} rank · {n} of 9 medal tiers.", { rank: ranks[rank].name, n: districtPoints(save, k) })} ${next ? t("{n} more for {rank}.", { n: next.need, rank: next.name }) : t("Mastered.")}</p>
       <div class="progress"><i style="width:${(districtPoints(save, k) / 9) * 100}%"></i></div>
       <div class="events">${d.games.map((g) => `<span>${esc(games[g].name)}</span><span>${tierNames[gameTier(save, g)]}</span>${medalDots(gameTier(save, g))}`).join("")}</div>
       <h3>${t("Rank rewards")}</h3>
       <div class="events">${unlocks.map(([, p]) => `<span>${esc(p.name)}</span><span>${ranks[p.rank[1]].name}</span><span>${rank >= p.rank[1] ? `<span class="tag gold">${t("Open")}</span>` : `<span class="tag">${t("Locked")}</span>`}</span>`).join("")}</div>`,
    );
  }
  function goHome() {
    if (ctx.where === "home") return;
    closePanel(true);
    if (reducedMotion || ctx.where === "visit") return ctx.arrive("home", true);
    openMap("home");
    map.travel("home", false);
  }

  // ---- Interactions -----------------------------------------------------------
  function nearestUse() {
    const p = player.pos, w = ctx.world;
    if (ctx.where === "home") {
      if (tutorial?.active) return tutorial.useHere ? { text: t("Fix your rocket"), run: () => completeTutorial(false) } : null;
      const S = w.spots;
      const opts = [
        ["pad", 3.6, t("Launch · star map"), () => openMap()],
        ["garage", 3.6, t("Open the garage"), garagePanel],
        ["shelf", 3.2, t("Look at the trophy shelf"), shelfPanel],
        ["wardrobe", 2.8, t("Open the wardrobe"), wardrobePanel],
        ["bench", 2.8, t("Build"), openBuilder],
        ["aureus", 2.6, t("Speak to Arseus-de-YHWH"), arseusPanel],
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
        best = { text: u.text, run: () => (u.run ? u.run() : u.game ? gamePanel(u.game) : u.extras ? extrasPanel() : u.board ? boardPanel() : goHome()) };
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
        if (!ctx.world.tufts.length && has(save, "tutorial")) toast(t("All of today's tufts collected. They regrow tomorrow."));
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
      toast(t("+{n} Wool · Welcome grant<small>Spend it at the builder's bench.</small>", { n: fmt(grant) }), { ms: 5200 });
    }
    setGoal(t("<b>Your rocket is ready.</b> Walk onto the pad to open the star map, or build something first."));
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
  engine.tick((dt, now) => {
    input.poll();
    fx.update(dt);
    if (ctx.playing && ctx.play$) {
      ctx.play$.update(dt, now);
      return;
    }
    ctx.world?.update(dt, now);
    if (opening || map.open) return;
    if (photo?.active) {
      photo.update(dt);
      engine.followShadow(player.pos);
      return;
    }
    if (builder.active) {
      builder.camera(dt, input);
      return;
    }
    const paused = panelOpen();
    player.update(dt, paused ? { move: { x: 0, y: 0 }, jump: false, jumpPressed: false, sprint: false } : input.state, ctx.cam.yaw, { reducedMotion, sfx, fx });
    if (!paused) followCamera(dt);
    engine.followShadow(player.pos);
    tufts();
    tutorial?.update(dt, now);
    // Fuel gauge while flying.
    const fuel = $("#fuel");
    fuel.classList.toggle("on", !player.grounded && player.fuel < 1.1);
    fuel.firstElementChild.style.transform = `scaleX(${Math.max(0, player.fuel / 1.15)})`;
    // Nearest thing to use.
    const use = paused ? null : nearestUse();
    const label = use ? use.text : null;
    if (label !== promptKey) {
      promptKey = label;
      prompt(label, input.state.touch ? t("Use") : input.state.lastDevice === "gamepad" ? "X" : keyName(input.bound("use")), () => use?.run());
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
        toast(t("Pick a district on the star map. Each has three games and a medal board."), { ms: 4600 });
        openMap("speed");
      }
    }
  });

  // ---- Go ---------------------------------------------------------------------
  enter("home");
  const social = createSocial(ctx);
  Object.assign(actions, social.actions);
  // F5, F6, G2, L4 and Loomworks load on first use (K2 keeps first play small).
  let together = null;
  const loadTogether = () => (together ??= import("./together.js?v=7a71161e4e21").then((m) => m.createTogether(ctx)));
  for (const a of togetherActions)
    actions[a] = (b) => {
      if (map.open) ctx.closeMap();
      return loadTogether().then((T) => T.actions[a](b));
    };
  // G6: live heats load on first use too.
  actions.heats = (b) =>
    import("./live-heat.js?v=e96dc652c07d").then((m) => m.heatPanel(ctx, b.dataset.game, { openPanel, closePanel }));
  // J10: photo mode, loaded on first use.
  function openPhoto() {
    if (opening || builder.active || !has(save, "tutorial")) return;
    closePanel(true);
    if (map.open) ctx.closeMap();
    photoLoad ??= import("./photo.js?v=cccfd2a25fe3").then((m) => (photo = m.createPhoto(ctx)));
    return photoLoad.then((p) => p.open());
  }
  ctx.afterPhoto = () => (snapCamera(), (promptKey = null));
  ctx.askAge = (then) => loadTogether().then((T) => T.agePanel(then));
  let shop = null;
  const loadShop = () => (shop ??= import("./shop.js?v=0ddfa2e307a7").then((m) => m.createShop(ctx)));
  for (const a of shopActions)
    actions[a] = (b) => {
      if (map.open) ctx.closeMap();
      return loadShop().then((S) => S.actions[a](b));
    };
  ctx.vehicleNames = vehicleNames;
  ctx.wear = () => wearOutfit(player.root, save.pilot.outfit, player.model);
  ctx.wear();
  ctx.reportLine = (pilot, n) => social.reportPanel(pilot, n);
  ctx.refreshWool = () => setWool(woolBalance(save));
  ctx.reload = () => location.reload();
  online.start().then((st) => {
    if (st.status === "synced") refreshHud();
  });
  refreshHud();
  loadOverrides(new URL("../models.json", import.meta.url).href, look?.models);
  $("#boot").classList.add("gone");
  setTimeout(() => $("#boot").remove(), 700);
  // K2: time to first play, as the player sees it: the first frame drawn with the controls live.
  const playable = engine.tick(() => {
    performance.mark?.("ff-playable");
    playable();
  });
  // K5: keep a copy of the game on this device for poor or no network.
  if ("serviceWorker" in navigator && isSecureContext && !params.has("nosw"))
    navigator.serviceWorker
      .register(new URL("../sw.js?v=1c9af4739bdc", import.meta.url))
      .then(() => navigator.serviceWorker.ready)
      .then((r) => r.active?.postMessage({ warm: [location.href.split("?")[0], ...performance.getEntriesByType("resource").map((e) => e.name)] }))
      .catch(() => {});
  $("#hud").hidden = false;
  $("#touch").hidden = !input.state.touch;
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !input.state.touch) {
      input.state.touch = true;
      $("#touch").hidden = opening || map.open;
      promptKey = null;
    }
  });
  if (handle.kind === "newer") toast(t("This save is from a newer version of the game. It opens read-only here."), { ms: 6000 });
  if (handle.kind === "migrated") toast(t("Welcome back, pilot. Your RocketSheep Odyssey progress came with you."), { big: true, ms: 5600 });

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
    get language() {
      return language();
    },
    wallsheep,
    diagnostics: () => diag,
    player: () => ({ x: player.pos.x, y: player.pos.y, z: player.pos.z, grounded: player.grounded, recovering: !!player.recovering, recoveries: player.recoveries || 0 }),
    builder,
    map,
    online,
    get photo() {
      return photo;
    },
    openPhoto: () => openPhoto(),
    input,
    get radius() {
      return ctx.world.radius;
    },
    fps: () => engine.stats.fps,
    // Rebuilt games (section E): start an event, read the run, see the frame.
    story: () => storyPanel(),
    play: {
      start: (game, event, opts) => loadPlay().then((P) => P.start(game, event, opts)),
      panel: (game) => loadPlay().then((P) => P.panel(game)),
      get state() {
        return ctx.play$?.state ?? null;
      },
      leave: () => ctx.play$?.leave(),
      pause: () => ctx.play$?.pause(),
      fast: (k) => ctx.play$ && (ctx.play$.timeScale = k),
      teleport: (x, z, yaw, y) => ctx.play$?.game?.teleport?.(x, z, yaw, y),
    },
    teleport: (x, y, z) => player.place(x, y, z, player.yaw),
    // Loomworks calls in the open room, for the browser tests.
    get calls() {
      return ctx.loomCalls || null;
    },
    openGame: (game, district) => {
      if (district && ctx.where !== district) ctx.arrive(district, true);
      gamePanel(game);
    },
    guide: () => ctx.guide(),
    // Pieces hung on the rocket and the pilot by the shop's parts and outfits.
    looks: () => ({ rocket: ctx.world.nodes?.rocket?.getObjectByName("ff.rocket.kit")?.children.length ?? 0, outfit: player.root.getObjectByName("ff.outfit")?.children.length ?? 0 }),
    visitHost: () => {
      const h = ctx.where === "visit" && ctx.world.group.getObjectByName("ff.visit.host");
      return h ? { x: h.position.x, z: h.position.z } : null;
    },
  };

  // Share links: ?district=speed, ?map, ?build, ?wardrobe, ?shop=garage, ?shelf, ?passport, ?opening
  const firstRun = !has(save, "opening");
  if (firstRun || params.has("opening")) await runOpening(!firstRun);
  else if (!has(save, "tutorial")) tutorial = createTutorial(ctx);
  if (has(save, "tutorial")) {
    const d = params.get("district");
    if (d && (districts[d] || destinations[d]?.ground)) ctx.arrive(d, true);
    else if (params.has("map")) openMap();
    else if (params.has("build")) openBuilder();
    else if (params.has("wardrobe")) wardrobePanel();
    else if (params.has("shop")) actions.shop({ dataset: { tab: ["rocket", "outfits", "gear", "forge", "garage"].includes(params.get("shop")) ? params.get("shop") : "rocket" } });
    else if (params.has("shelf")) shelfPanel();
    else if (params.has("passport")) actions.passport();
    else if (params.has("settings")) settingsPanel();
    else if (params.has("wallsheep")) wallsheepOpen(save) ? ctx.arrive("wallsheep", true) : openMap("wallsheep");
    else if (ff(save).visits > 1 && params.get("from") !== "classic") {
      const left = save.wool.server ? 0 : ctx.world.tufts.length;
      if (left) setGoal(left > 1 ? t("<b>{n} Wool tufts</b> grew on your island today.", { n: left }) : t("<b>1 Wool tuft</b> grew on your island today.")), setTimeout(() => setGoal(""), 9000);
    }
  }
  if (homecoming.changed) setTimeout(() => celebrate(homecoming), 600);
  if (params.toString()) history.replaceState(null, "", location.pathname);
  commit();

}
