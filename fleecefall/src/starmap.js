// The star map (D1): the Fleece Belt around the Loom. Pick an island to see
// its games and medals, then fly or warp there (D2). Classic destinations open
// in RocketSheep Odyssey with a link back home.
import { T, make, mat, ball, cone } from "./models.js?v=f8cf16bd8305";
import { decorateRocket } from "./looks.js?v=bff18585911c";
import { search } from "./finder.js?v=69b2ca046589";
import { skyDome, starField, glowSprite } from "./engine.js?v=62551f76c45c";
import { $, $$, esc, fmt, medalDots, tierTag, t as tr } from "./ui.js?v=8e48cbcf4893";
import { localise } from "./strings.js?v=4b49f7192471";
import { districts, destinations, games, ranks } from "./data.js?v=bcbac944855e";
import { districtRank, districtPoints, nextRank } from "./rules.js?v=1cfa36978bf4";
import { gameTier } from "../../src/save/schema.js?v=5febe2362a5f";
import { wallsheepOpen } from "./wallsheep.js?v=6a9eefd12d55";

const RING = 46;
export function createStarMap(ctx) {
  const { engine, save } = ctx;
  const scene = new T.Scene();
  scene.fog = new T.Fog("#120a3a", 120, 320);
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 1500);
  scene.add(skyDome(), starField(ctx.phone ? 400 : 900, 500));
  scene.add(new T.HemisphereLight("#dcd6ff", "#3b1d7a", 1.6));
  const key = new T.DirectionalLight("#ffe6c4", 2.2);
  key.position.set(30, 40, 20);
  scene.add(key);
  const loom = make("ff.loom");
  loom.scale.setScalar(0.62);
  scene.add(loom);
  const glow = glowSprite("#ffd38a", 70);
  scene.add(glow);
  // The orbit ring the islands sit on.
  const orbit = new T.Mesh(new T.TorusGeometry(RING, 0.08, 6, 160), new T.MeshBasicMaterial({ color: "#9b7bff", transparent: true, opacity: 0.45 }));
  orbit.rotation.x = Math.PI / 2;
  scene.add(orbit);

  const places = [];
  const add = (id, d, kind) => {
    const g = new T.Group();
    const r = kind === "home" ? 4 : 3.2;
    // The home island shows its growth underneath here too.
    const grown = kind === "home" ? { stage: save.island.stage, crystal: "#5fd4ff" } : { crystal: d.accent || d.color };
    const isl = make("ff.island", { radius: r, seed: id.length * 13, grass: d.grass || d.color, rock: d.ground || "#5b4a8a", tuft: d.grass || d.color, dirt: d.ground || "#7a5a4a", ...grown });
    g.add(isl);
    // A tiny landmark so each silhouette reads from across the sky.
    if (kind === "district" || id === "wallsheep") {
      const lm = make("ff.landmark", { district: id });
      lm.scale.setScalar(0.22);
      g.add(lm);
    } else if (kind === "home") {
      const rk = make("ff.rocket", { paint: save.rocket.paint });
  decorateRocket(rk, save.rocket.fitted);
      rk.scale.setScalar(0.45);
      rk.position.set(0, 0, -1.4);
      g.add(rk);
      ball(g, "#4fbf6a", 1.4, 0.5, 1, 0.7);
    } else {
      ball(g, d.color, 0, 1.4, 0, 1.2, 1.2, 1.2, { glow: d.color, glowI: 0.35 });
      cone(g, "#ffffff", 1.6, 1, 1, 0.4, 1.6);
    }
    const a = d.angle ?? 0;
    const rr = kind === "home" ? RING + 14 : RING + (d.ring || 0);
    g.position.set(Math.cos(a) * rr, (kind === "district" ? 0 : 3) + Math.sin(a * 3) * 2, Math.sin(a) * rr);
    const halo = glowSprite(d.color || "#ffffff", r * 5);
    halo.position.y = -1;
    g.add(halo);
    scene.add(g);
    // Lowfold lies below the ring of islands, at ground level.
    if (d.ground) g.position.y = -18;
    places.push({ id, d, kind, node: g, bob: Math.random() * 6 });
  };
  add("home", localise({ name: "Home island", title: "Your island", color: "#ffcc33", angle: 2.4, grass: "#8fdc7a" }, "name", "title"), "home");
  for (const [k, d] of Object.entries(districts)) add(k, d, "district");
  for (const [k, d] of Object.entries(destinations)) add(k, d, "classic");

  let open = false, chosen = null, t = 0, yaw = 0.9, zoom = 1, flying = null;
  const pins = $("#mapPins");
  // Drawn on every show, so a new language reaches the pins too. Each starts
  // hidden and shows at the next frame's layout, never stacked in a corner.
  const drawPins = () =>
    (pins.innerHTML = places
      .map((p) => `<button class="pin" type="button" data-place="${p.id}" style="--c:${p.d.color};display:none">${esc(p.d.name)}<small>${esc(p.kind === "district" ? p.d.title : p.kind === "home" ? tr("Home") : p.d.ground ? tr("Ground level") : p.d.optIn ? (wallsheepOpen(save) ? tr("Market") : tr("Opt-in")) : tr("Classic"))}</small></button>`)
      .join(""));
  drawPins();
  pins.addEventListener("click", (e) => {
    const b = e.target.closest("[data-place]");
    if (b) pick(b.dataset.place);
  });
  $("#mapClose").onclick = () => ctx.closeMap();

  // D5: search by activity. Results fly there with a guide, or open the place.
  let results = [];
  function found(q) {
    results = search(q);
    const box = $("#mapFound");
    box.hidden = !q.trim();
    box.innerHTML = results.length
      ? results.map((a, i) => `<button type="button" role="listitem" data-find="${i}"><span>${esc(a.name)}<small>${esc(a.sub)}</small></span><b>${a.kind === "game" ? tr("Fly there") : a.kind === "panel" ? tr("Open") : tr("Show")}</b></button>`).join("")
      : `<p class="note">${tr("Nothing found. Try tennis, racing, snooker, cinema or outfits.")}</p>`;
  }
  const finder = $("#mapFind");
  finder.addEventListener("input", () => found(finder.value));
  finder.addEventListener("keydown", (e) => {
    if (e.code === "Enter" && results[0]) (e.preventDefault(), go(results[0]));
  });
  $("#mapFound").addEventListener("click", (e) => {
    const b = e.target.closest("[data-find]");
    if (b) go(results[+b.dataset.find]);
  });
  $("#mapFound").addEventListener("keydown", (e) => {
    if (e.code === "Escape") return finder.focus();
    if (!["ArrowDown", "ArrowUp"].includes(e.code)) return;
    const list = $$("#mapFound button"), i = list.indexOf(document.activeElement);
    (list[i + (e.code === "ArrowDown" ? 1 : -1)] || finder).focus();
    e.preventDefault();
  });
  function go(a) {
    if (!a) return;
    finder.value = "";
    found("");
    if (a.kind === "panel") return ctx.closeMap(), ctx.mapAction(a.act, a.tab);
    if (a.kind === "place") {
      // Show the island's card with the place's own button ready to press.
      pick(a.where);
      const b = [...$("#mapCard").querySelectorAll("[data-classic]")].find((x) => x.dataset.classic === a.open);
      if (b) b.classList.add("found"), b.focus({ preventScroll: true });
      return;
    }
    // Guided flight: fly to the district, then a beam marks the game's pad.
    ctx.guideTo(a);
    if (ctx.where === a.where) return ctx.closeMap(), ctx.startGuide();
    pick(a.where);
    travel(a.where, false);
  }

  function card(p) {
    const box = $("#mapCard");
    box.style.setProperty("--c", p.d.color);
    if (p.kind === "home") {
      box.innerHTML = `<h3>${tr("Home island")}</h3><p>${tr("Your rocket pad, garage, trophy shelf, wardrobe and builder's bench.")}</p>
        <div class="row"><button class="primary" type="button" data-go="home">${ctx.where === "home" ? tr("Stay home") : tr("Fly home")}</button><button type="button" data-warp="home">${tr("Warp")}</button></div>`;
    } else if (p.kind === "district") {
      const d = p.d, rank = districtRank(save, p.id), next = nextRank(save, p.id);
      const pts = districtPoints(save, p.id);
      box.innerHTML = `<h3>${esc(d.name)} · ${esc(d.title)}</h3><p>${esc(d.blurb)}</p>
        <div class="mapGames">${d.games.map((g) => `<div><span>${esc(games[g].name)}${games[g].soon ? ` <span class="tag soon">${tr("Being built")}</span>` : ""}</span>${medalDots(gameTier(save, g))}</div>`).join("")}</div>
        <div class="note">${tr("Rank: <b>{rank}</b>", { rank: ranks[rank].name })} · ${next ? (next.need === 1 ? tr("1 more medal tier for {rank}", { rank: next.name }) : tr("{n} more medal tiers for {rank}", { n: next.need, rank: next.name })) : tr("district mastered")}</div>
        <div class="progress"><i style="width:${(pts / 9) * 100}%"></i></div>
        <div class="row" style="margin-top:10px"><button class="primary" type="button" data-go="${p.id}">${ctx.where === p.id ? tr("You are here") : tr("Fly there")}</button><button type="button" data-warp="${p.id}">${tr("Warp")}</button></div>`;
    } else if (p.d.ground) {
      // Lowfold: the city at ground level, reached by the Skyport's Groundlift.
      const d = p.d;
      box.innerHTML = `<h3>${esc(d.name)} · ${esc(d.title)}</h3><p>${esc(d.blurb)}</p>
        <div class="mapGames"><div><span>${esc(games.lowfold.name)}</span>${medalDots(gameTier(save, "lowfold"))}</div></div>
        <div class="row" style="margin-top:10px"><button class="primary" type="button" data-go="${p.id}">${ctx.where === p.id ? tr("You are here") : tr("Fly there")}</button><button type="button" data-warp="${p.id}">${tr("Warp")}</button></div>`;
    } else if (p.d.optIn && !wallsheepOpen(save)) {
      // H1: the opt-in gate. Nothing about the market loads until the player says yes.
      const d = p.d;
      box.innerHTML = `<h3>${esc(d.name)}</h3><p>${esc(d.title)}. ${esc(d.blurb)}</p>
        <p class="note">${tr("<b>Opt-in.</b> WallSheep shows the public $YHWH token price and links to outside trading sites. It never asks for a wallet, never signs and never trades. You can hide it again at any time.")}</p>
        <div class="row" style="margin-top:10px"><button class="primary" type="button" data-act-map="wallsheepOn">${tr("Open WallSheep")}</button><button type="button" data-act-map="close">${tr("Not now")}</button></div>`;
    } else if (p.d.optIn) {
      const d = p.d;
      box.innerHTML = `<h3>${esc(d.name)}</h3><p>${esc(d.title)}. ${esc(d.blurb)}</p>
        <p class="note">${tr("The market hall, the four venue buildings and the closed Buy Wool desk.")}</p>
        <div class="row" style="margin-top:10px"><button class="primary" type="button" data-go="${p.id}">${ctx.where === p.id ? tr("You are here") : tr("Fly there")}</button><button type="button" data-warp="${p.id}">${tr("Warp")}</button></div>
        <div class="linkGrid" style="margin-top:10px">${d.links.map((l) => `<button type="button" data-classic="${esc(l.open)}">${esc(l.label)}</button>`).join("")}<button type="button" data-act-map="wallsheepOff">${tr("Hide WallSheep")}</button></div>`;
    } else {
      const d = p.d;
      box.innerHTML = `<h3>${esc(d.name)}</h3><p>${esc(d.title)}. ${esc(d.blurb)}</p>
        ${p.id === "loomworks" ? `<div class="row" style="margin-bottom:10px"><button class="primary" type="button" data-act-map="loom">${tr("Loomworks rooms")}</button></div>` : ""}
        <div class="linkGrid">${d.links.map((l) => `<button type="button" data-classic="${esc(l.open)}">${esc(l.label)}</button>`).join("")}</div>
        <p class="note" style="margin-top:10px">${tr("Opens in RocketSheep Odyssey, the classic game. Use <b>My island</b> at the top to come back.")}</p>`;
    }
    box.querySelector("[data-go], [data-act-map], [data-classic]")?.focus({ preventScroll: true });
  }
  $("#mapCard").addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]")?.dataset.go;
    const warp = e.target.closest("[data-warp]")?.dataset.warp;
    const classic = e.target.closest("[data-classic]")?.dataset.classic;
    const act = e.target.closest("[data-act-map]")?.dataset.actMap;
    if (act === "close") ctx.closeMap();
    else if (act) ctx.mapAction(act);
    else if (classic) ctx.openClassic(classic);
    else if (go) travel(go, false);
    else if (warp) travel(warp, true);
  });
  function pick(id) {
    chosen = places.find((p) => p.id === id);
    $$(".pin").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.place === id)));
    card(chosen);
    ctx.sfx("open");
  }

  // A small rocket flies from where the player is to the chosen island.
  const ship = make("ff.rocket", { paint: save.rocket.paint });
  decorateRocket(ship, save.rocket.fitted);
  ship.scale.setScalar(0.35);
  ship.visible = false;
  scene.add(ship);
  function travel(id, warp) {
    if (ctx.where === id) return ctx.closeMap();
    const from = places.find((p) => p.id === (ctx.where === "home" ? "home" : ctx.where)) || places[0];
    const to = places.find((p) => p.id === id);
    if (warp || ctx.reducedMotion) return ctx.arrive(id, true);
    ctx.sfx("launch");
    flying = { t: 0, from: from.node.position.clone().add(new T.Vector3(0, 2, 0)), to: to.node.position.clone().add(new T.Vector3(0, 2, 0)), id };
    ship.visible = true;
    $("#mapCard").innerHTML = "";
  }

  const up = new T.Vector3(0, 1, 0);
  const proj = new T.Vector3();
  const stop = engine.tick((dt) => {
    if (!open) return;
    t += dt;
    if (!ctx.reducedMotion) yaw += dt * 0.03;
    // J2: drag (mouse or finger) spins the map, the wheel or a pinch zooms.
    if (ctx.input) {
      yaw -= ctx.input.take("look").x * 0.8;
      zoom = Math.max(0.55, Math.min(1.5, zoom + ctx.input.take("zoom") * 0.06));
    }
    for (const p of places) p.node.position.y += Math.sin(t + p.bob) * 0.004;
    loom.userData.rig.threads?.forEach((th, i) => (th.rotation.z += dt * (0.1 + i * 0.04)));
    let focus = chosen ? chosen.node.position : new T.Vector3();
    const portrait = engine.camera.aspect < 1 ? 1.7 : 1;
    let dist = (chosen ? 70 : 118) * portrait * zoom;
    if (flying) {
      flying.t += dt;
      const k = Math.min(1, flying.t / 2.2);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const mid = flying.from.clone().lerp(flying.to, 0.5).multiplyScalar(0.55);
      mid.y += 16;
      const a = flying.from.clone().lerp(mid, e), b = mid.clone().lerp(flying.to, e);
      const pos = a.lerp(b, e);
      const dir = pos.clone().sub(ship.position);
      ship.position.copy(pos);
      if (dir.lengthSq() > 1e-6) ship.quaternion.setFromUnitVectors(up, dir.normalize());
      ship.userData.rig.flame.visible = true;
      focus = pos;
      dist = 50 * portrait;
      if (k >= 1) {
        const id = flying.id;
        flying = null;
        ship.visible = false;
        ctx.arrive(id, false);
      }
    }
    // On tall screens the card covers the lower half, so the island sits higher.
    if (portrait > 1) focus = focus.clone().add(new T.Vector3(0, -dist * 0.22, 0));
    const want = new T.Vector3(focus.x + Math.sin(yaw) * dist, focus.y + dist * 0.62, focus.z + Math.cos(yaw) * dist);
    camera.position.lerp(want, Math.min(1, dt * 2.5));
    camera.lookAt(focus);
    camera.aspect = engine.camera.aspect;
    camera.fov = engine.camera.fov;
    camera.updateProjectionMatrix();
    // Pins follow their islands on screen.
    const w = innerWidth, h = innerHeight;
    for (const p of places) {
      const b = pins.querySelector(`[data-place="${p.id}"]`);
      proj.copy(p.node.position).project(camera);
      const vis = proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1 && !flying;
      b.style.display = vis ? "" : "none";
      if (vis) {
        // J5: keep the whole label on screen, even with large text.
        const half = b.offsetWidth / 2 + 6;
        b.style.left = Math.min(w - half, Math.max(half, ((proj.x + 1) / 2) * w)) + "px";
        b.style.top = ((1 - proj.y) / 2) * h + "px";
      }
    }
    // J5: labels that land on each other (close islands, large text) are
    // nudged down until every one can be read and tapped on its own.
    const shown = [...pins.querySelectorAll(".pin")].filter((b) => b.style.display !== "none");
    shown.sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top));
    const boxes = [];
    // No label goes under the title row (its search box and Close button):
    // a pin drawn there would be partly covered (J5). Pins sit 12 px below `top`.
    const floor = $("#starmap .mapTop").getBoundingClientRect().bottom - 8;
    // Nor under the place card: a pin it would cover moves to the card's left,
    // or, with no room there, waits until the card closes (the card names it).
    const cardBox = $("#mapCard");
    const card = cardBox && cardBox.childElementCount ? cardBox.getBoundingClientRect() : null;
    // A label's box on screen: centred on `left`, from `top` + 12 down.
    const under = (left, top, wd, ht) => card && left + wd / 2 > card.left - 4 && left - wd / 2 < card.right + 4 && top + 12 + ht > card.top - 4 && top + 12 < card.bottom + 4;
    const bottom = innerHeight - 4;
    for (const b of shown) {
      let top = Math.max(floor, parseFloat(b.style.top));
      let left = parseFloat(b.style.left);
      const wd = b.offsetWidth, ht = b.offsetHeight;
      let placed = false;
      // Slide down past other labels, and left of the card, until clear.
      for (let tries = 0; tries < 16; tries++) {
        const hit = boxes.find((r) => Math.abs(r.x - left) < (r.w + wd) / 2 + 4 && Math.abs(r.y - top) < (r.h + ht) / 2 + 4);
        if (hit) {
          // One pixel past the gap the test asks for, so rounding never
          // leaves a label touching the one it just cleared.
          top = hit.y + (hit.h + ht) / 2 + 5;
          continue;
        }
        if (under(left, top, wd, ht)) {
          const moved = card.left - wd / 2 - 8;
          if (moved < wd / 2 + 6 || moved >= left) break;
          left = moved;
          continue;
        }
        placed = top + 12 + ht <= bottom;
        break;
      }
      // No clear spot while the card is open: the card names this place.
      if (!placed) {
        b.style.display = "none";
        continue;
      }
      b.style.left = left + "px";
      b.style.top = top + "px";
      boxes.push({ x: left, y: top, w: wd, h: ht });
    }
  });

  return {
    get open() {
      return open;
    },
    show(select) {
      $("#mapFind").placeholder = tr("Find an activity: tennis, racing, outfits…");
      open = true;
      chosen = null;
      $("#starmap").hidden = false;
      $("#mapCard").innerHTML = "";
      drawPins();
      engine.show(scene, camera);
      camera.position.set(0, 90, 120);
      pick(select || (ctx.where === "home" ? "speed" : "home"));
    },
    hide() {
      open = false;
      flying = null;
      ship.visible = false;
      $("#starmap").hidden = true;
      engine.show();
    },
    key(e) {
      if (!open) return false;
      // D5: typing in the activity search never steers or closes the map.
      if (e.target?.id === "mapFind") {
        if (e.code === "Escape") {
          if (e.target.value) (e.target.value = ""), found("");
          else ctx.closeMap();
        } else if (e.code === "ArrowDown") $("#mapFound button")?.focus(), e.preventDefault();
        return true;
      }
      if (e.target?.closest?.("#mapFound")) return true;
      if ((e.key === "/" || e.code === "KeyF") && !flying) {
        $("#mapFind").focus();
        e.preventDefault();
        return true;
      }
      if (e.code === "Escape" || e.code === "KeyM" || ctx.input?.is(e.code, "map")) {
        if (!flying) ctx.closeMap();
        return true;
      }
      if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(e.code) && !flying && !e.target.closest?.("#mapCard")) {
        const i = places.indexOf(chosen);
        const n = (i + (e.code === "ArrowRight" || e.code === "KeyD" ? 1 : -1) + places.length) % places.length;
        pick(places[n].id);
        e.preventDefault();
      }
      return true;
    },
    pick,
    // Redraw pins and the card after an opt-in change.
    refresh() {
      drawPins();
      if (chosen) pick(chosen.id);
    },
    travel,
    places: () => places.map((p) => p.id),
  };
}
