// The free island builder (C5): buy set pieces with Wool, then place, move,
// rotate and store them. Every change is saved at once and can be undone,
// including a purchase made in this visit, which is refunded in full.
import { T, make, mat } from "./models.js?v=d46dbc5a196b";
import { $, $$, esc, fmt, woolIcon, toast, setWool, t } from "./ui.js?v=c06b96fb5d76";
import { pieces, pieceCategories, ranks, districts, growth } from "./data.js?v=72d5da1e9c53";
import { buy, place, move, store, spare, ownedCount, canPlace, pieceOpen, canSpend, growIsland, nextGrowth, islandValue } from "./rules.js?v=02510cb8467c";
import { woolBalance } from "../../src/save/schema.js?v=5b166a92115c";
import { islandRadius } from "./data.js?v=72d5da1e9c53";

export function createBuilder(ctx) {
  const { engine, save } = ctx;
  let active = false, cat = "nature", chosen = null, selected = null, moving = null, rot = 0;
  let ghost = null, ghostOk = false;
  const undo = [];
  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const hit = new T.Vector3();
  const view = { yaw: 0.6, pitch: 0.95, dist: 30, target: new T.Vector3() };
  const ring = new T.Mesh(new T.RingGeometry(0.9, 1, 40), new T.MeshBasicMaterial({ color: "#7cf0c2", transparent: true, opacity: 0.9, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 6;
  const edge = new T.Mesh(new T.RingGeometry(0.98, 1, 96), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false }));
  edge.rotation.x = -Math.PI / 2;
  edge.position.y = 0.04;

  function world() {
    return ctx.world;
  }
  function tray() {
    $("#cats").innerHTML = pieceCategories
      .map(([k, n]) => `<button role="tab" type="button" data-cat="${k}" aria-selected="${k === cat}">${esc(n)}</button>`)
      .join("");
    const wool = woolBalance(save);
    $("#items").innerHTML = Object.entries(pieces)
      .filter(([, p]) => p.cat === cat)
      .map(([id, p]) => {
        const open = pieceOpen(save, id);
        const free = spare(save, id);
        const need = p.rank ? t("{district} {rank}", { district: districts[p.rank[0]].name, rank: ranks[p.rank[1]].name }) : "";
        return `<button class="item${open ? "" : " locked"}${!free && wool < p.price ? " poor" : ""}" type="button" data-piece="${id}" aria-pressed="${chosen === id}" ${open ? "" : 'aria-disabled="true"'} aria-label="${esc(itemLabel(id, p, open, free, need))}">
          <span class="thumb" style="background-image:url(${thumb(id)})"></span>
          <span>${esc(p.name)}</span>
          ${open ? `<span class="price">${woolIcon}${fmt(p.price)}</span>` : `<span class="own">${t("Needs {rank}", { rank: esc(need) })}</span>`}
          <span class="own">${free ? t("{n} ready to place", { n: free }) : ownedCount(save, id) ? t("All placed") : "&nbsp;"}</span>
        </button>`;
      })
      .join("");
  }
  // J5: a tray button reads as one sentence to a screen reader.
  function itemLabel(id, p, open, free, need) {
    if (!open) return t("{name}, locked. Needs {rank}.", { name: p.name, rank: need });
    if (free) return t("{name}, {n} ready to place", { name: p.name, n: free });
    return t("{name}, {price} Wool", { name: p.name, price: fmt(p.price) });
  }
  // Small rendered thumbnails, made once per piece.
  const thumbs = new Map();
  let thumbRenderer;
  function thumb(id) {
    if (thumbs.has(id)) return thumbs.get(id);
    try {
      thumbRenderer ??= new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      thumbRenderer.setSize(108, 108);
      thumbRenderer.outputColorSpace = T.SRGBColorSpace;
      const s = new T.Scene();
      s.add(new T.HemisphereLight("#ffffff", "#6b5a8e", 2.2));
      const l = new T.DirectionalLight("#ffffff", 2);
      l.position.set(3, 5, 4);
      s.add(l);
      const m = make("ff.piece", { piece: id });
      s.add(m);
      const box = new T.Box3().setFromObject(m);
      const size = box.getSize(new T.Vector3()).length();
      const c = box.getCenter(new T.Vector3());
      const cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
      cam.position.set(c.x + size * 0.9, c.y + size * 0.6, c.z + size * 1.3);
      cam.lookAt(c);
      // A universe's materials (toon, watercolour, physical) on the thumbnail too.
      engine.look?.restyle?.(s);
      thumbRenderer.render(s, cam);
      thumbs.set(id, thumbRenderer.domElement.toDataURL());
    } catch {
      thumbs.set(id, "");
    }
    return thumbs.get(id);
  }

  // F3: a turntable preview of the chosen piece, so it can be seen from every
  // side before buying. Twelve frames in one strip, stepped by CSS.
  const spins = new Map();
  function turntable(id) {
    if (spins.has(id)) return spins.get(id);
    let url = "";
    try {
      const size = 150, frames = 12;
      thumbRenderer ??= new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      thumbRenderer.outputColorSpace = T.SRGBColorSpace;
      thumbRenderer.setSize(size, size);
      const strip = document.createElement("canvas");
      strip.width = size * frames;
      strip.height = size;
      const g2 = strip.getContext("2d");
      const s = new T.Scene();
      s.add(new T.HemisphereLight("#ffffff", "#6b5a8e", 2.2));
      const l = new T.DirectionalLight("#ffffff", 2);
      l.position.set(3, 5, 4);
      s.add(l);
      const m = make("ff.piece", { piece: id });
      s.add(m);
      const box = new T.Box3().setFromObject(m);
      const big = box.getSize(new T.Vector3()).length();
      const c = box.getCenter(new T.Vector3());
      const cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
      cam.position.set(c.x, c.y + big * 0.55, c.z + big * 1.55);
      cam.lookAt(c);
      engine.look?.restyle?.(s);
      for (let i = 0; i < frames; i++) {
        m.rotation.y = (i / frames) * Math.PI * 2;
        thumbRenderer.render(s, cam);
        g2.drawImage(thumbRenderer.domElement, i * size, 0);
      }
      url = strip.toDataURL();
    } catch {}
    thumbRenderer?.setSize(108, 108);
    spins.set(id, url);
    return url;
  }
  function preview(id) {
    const box = $("#preview");
    box.hidden = !id;
    if (!id) return;
    const p = pieces[id];
    const owned = ownedCount(save, id), free = spare(save, id);
    $("#pvSpin").style.backgroundImage = `url(${turntable(id)})`;
    $("#pvSpin").setAttribute("aria-label", t("{name}, turning", { name: p.name }));
    $("#pvName").textContent = p.name;
    $("#pvPrice").innerHTML = free ? t("Ready to place") : `${woolIcon}${fmt(p.price)}`;
    $("#pvMeta").textContent = [
      t("{n} m wide", { n: Math.round(p.r * 2 * 10) / 10 }),
      p.top ? t("you can stand on it") : "",
      p.bounce ? t("bouncy") : "",
      owned ? t("you own {n}", { n: owned }) : "",
    ].filter(Boolean).join(" · ");
    const next = nextGrowth(save);
    $("#pvGrow").textContent = free
      ? t("Tap the island to place it.")
      : next === null
        ? t("Tap the island to buy and place it.")
        : p.price >= next
          ? t("Buying this grows your island!")
          : t("Counts toward growing your island ({n} Wool to go).", { n: fmt(next) });
    // J5: sit just above the tray, however tall large text makes it.
    const tray = $("#builder .tray");
    if (tray) box.style.bottom = Math.round(tray.getBoundingClientRect().height + 10) + "px";
  }

  function setGhost(id) {
    if (ghost) engine.scene.remove(ghost);
    ghost = null;
    if (!id) return;
    ghost = make("ff.piece", { piece: id });
    ghost.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.6;
        o.castShadow = false;
      }
    });
    ghost.add(ring);
    ring.scale.setScalar(pieces[id].r);
    ring.position.y = 0.05;
    ghost.visible = false;
    engine.scene.add(ghost);
  }
  function pointer(e) {
    const r = engine.renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, engine.camera);
    return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
  }
  function pickPiece(e) {
    pointer(e);
    const nodes = [...world().pieceNodes.values()];
    const hits = ray.intersectObjects(nodes, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && o.userData.uid === undefined) o = o.parent;
    return o?.userData.uid ?? null;
  }
  const snap = (v) => Math.round(v * 2) / 2;
  function hover(e) {
    if (!active) return;
    const id = moving ? save.island.pieces.find((p) => p.id === moving)?.piece : chosen;
    if (!ghost || !id) return;
    const p = pointer(e);
    if (!p) return (ghost.visible = false);
    aim(id, e.shiftKey ? p.x : snap(p.x), e.shiftKey ? p.z : snap(p.z));
  }
  function aim(id, x, z) {
    ghost.position.set(x, 0, z);
    ghost.rotation.y = (rot * Math.PI) / 180;
    ghost.visible = true;
    ghostOk = canPlace(save, id, x, z, moving) && (moving || spare(save, id) > 0 || canSpend(save, pieces[id].price));
    ring.material.color.set(ghostOk ? "#7cf0c2" : "#ff6a6a");
  }
  // J5 and J4: keyboard and gamepad building. The arrows (or the walk keys)
  // move the ghost half a metre at a time, as seen from the camera, and Space
  // or Enter places it. With nothing chosen they step through placed pieces.
  function nudge(dx, dz) {
    const id = moving ? save.island.pieces.find((p) => p.id === moving)?.piece : chosen;
    if (!ghost || !id) return false;
    const R = islandRadius(save.island.stage);
    let x = ghost.visible ? ghost.position.x : 2, z = ghost.visible ? ghost.position.z : 2;
    // Screen right and screen up, on the ground, from the builder camera.
    const c = Math.cos(view.yaw), s = Math.sin(view.yaw);
    x += (dx * c - dz * s) * 0.5;
    z += (-dx * s - dz * c) * 0.5;
    const d = Math.hypot(x, z);
    if (d > R - 0.5) (x *= (R - 0.5) / d), (z *= (R - 0.5) / d);
    aim(id, snap(x), snap(z));
    $("#buildHint").textContent = ghostOk ? t("Space or Enter places it here.") : t("Not here: that spot is taken or off the island.");
    return true;
  }
  function stepSelection(dir) {
    const list = save.island.pieces;
    if (!list.length) return;
    const i = list.findIndex((q) => q.id === selected);
    const next = list[(i + dir + list.length) % list.length];
    select(next.id);
    $("#buildHint").textContent = t("{name} selected. R rotates, Del stores, M moves.", { name: pieces[next.piece].name });
  }
  let down = null;
  function onDown(e) {
    if (!active) return;
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
  }
  function onUp(e) {
    if (!active || !down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 8) return; // a drag turned the camera
    if (performance.now() - (ctx.input?.state.pinchAt || 0) < 350) return; // the end of a pinch
    hover(e);
    if (moving) return finishMove();
    if (chosen) return placeHere(e);
    const uid = pickPiece(e);
    select(uid);
  }
  function placeHere() {
    const id = chosen;
    if (!ghost?.visible) return;
    if (!ghostOk) {
      ctx.sfx("deny");
      if (!spare(save, id) && !canSpend(save, pieces[id].price)) {
        const need = pieces[id].price - woolBalance(save);
        toast(save.wool.server
          ? t("You need {n} more Wool.<small>Play games in the districts.</small>", { n: fmt(need) })
          : t("You need {n} more Wool.<small>Play games in the districts, or collect today's tufts.</small>", { n: fmt(need) }));
      } else toast(t("That spot is taken. Try a clear patch of grass."));
      return;
    }
    let bought = false;
    const at = { x: ghost.position.x, z: ghost.position.z };
    if (spare(save, id) < 1) {
      const before = save.island.stage;
      const r = buy(save, id);
      if (r.why === "ledger") return buyOnline(id, r.item, at);
      if (!r.ok) return ctx.sfx("deny");
      bought = true;
      undo.push({ type: "buy", id, price: pieces[id].price, stage: before });
      setWool(woolBalance(save), -pieces[id].price);
      if (r.grew) ctx.grew();
    }
    putDown(id, at, bought);
  }
  // Signed in, the server ledger sells the piece; it is placed once paid.
  // A server purchase can't be undone here, so undo stores it instead.
  let buying = false;
  async function buyOnline(id, item, at) {
    if (buying || !ctx.online) return;
    buying = true;
    $("#buildHint").textContent = t("Buying {name}…", { name: pieces[id].name });
    const before = woolBalance(save);
    const r = await ctx.online.spend(item);
    buying = false;
    $("#buildHint").innerHTML = hint();
    if (!r.ok) {
      ctx.sfx("deny");
      const why = {
        funds: () => t("Not enough Wool on your account for that."),
        stale: () => t("Your Wool changed on another device. Check the new balance and try again."),
        offline: () => t("You're offline. Buying with account Wool needs a connection."),
        "signed-out": () => t("Your sign-in ended. Sign in again from the pause menu to buy."),
        owned: () => t("Your account already has that copy. Refreshing your island."),
      }[r.reason];
      toast(why ? why() : t("The shop couldn't finish that. Nothing was charged."));
      return refresh();
    }
    setWool(woolBalance(save), woolBalance(save) - before);
    if (growIsland(save)) ctx.grew();
    if (active && chosen === id) putDown(id, at, false);
    else {
      ctx.commit();
      refresh();
    }
  }
  function putDown(id, at, bought) {
    const p = place(save, id, at.x, at.z, rot);
    if (!p) return ctx.sfx("deny");
    undo.push({ type: "place", uid: p.id, bought });
    world().addPiece(p);
    dust(p.x, p.z);
    ctx.sfx("place");
    ctx.commit();
    if (!spare(save, id) && !canSpend(save, pieces[id].price)) choose(null);
    refresh();
  }
  function select(uid) {
    selected = uid;
    const p = save.island.pieces.find((q) => q.id === uid);
    $("#selection").hidden = !p;
    if (p) $("#selName").textContent = pieces[p.piece].name;
    if (p) {
      ring.scale.setScalar(pieces[p.piece].r);
      ring.position.set(p.x, 0.05, p.z);
      ring.material.color.set("#ffd23f");
      engine.scene.add(ring);
    } else if (!ghost) engine.scene.remove(ring);
  }
  function startMove() {
    const p = save.island.pieces.find((q) => q.id === selected);
    if (!p) return;
    moving = p.id;
    rot = p.rot;
    setGhost(p.piece);
    world().pieceNodes.get(p.id).visible = false;
    $("#buildHint").textContent = t("Tap a new spot for the {name}.", { name: pieces[p.piece].name });
    $("#pvRotate").hidden = false;
  }
  function finishMove() {
    const p = save.island.pieces.find((q) => q.id === moving);
    if (!p || !ghostOk || !ghost.visible) return ctx.sfx("deny");
    const from = { x: p.x, z: p.z, rot: p.rot };
    if (move(save, p.id, ghost.position.x, ghost.position.z, rot)) {
      undo.push({ type: "move", uid: p.id, from });
      world().refreshPiece(p);
      dust(p.x, p.z);
      ctx.sfx("place");
      ctx.commit();
    }
    endMove();
    select(p.id);
  }
  function endMove() {
    if (moving) {
      const n = world().pieceNodes.get(moving);
      if (n) n.visible = true;
    }
    moving = null;
    setGhost(chosen);
    $("#buildHint").innerHTML = hint();
    $("#pvRotate").hidden = !chosen;
  }
  function rotate() {
    rot = (rot + 45) % 360;
    if (selected && !moving && !chosen) {
      const p = save.island.pieces.find((q) => q.id === selected);
      if (!p) return;
      const from = { x: p.x, z: p.z, rot: p.rot };
      if (move(save, p.id, p.x, p.z, (p.rot + 45) % 360)) {
        undo.push({ type: "move", uid: p.id, from });
        world().refreshPiece(p);
        ctx.commit();
      }
    }
    if (ghost) ghost.rotation.y = (rot * Math.PI) / 180;
  }
  function storeSelected() {
    const p = store(save, selected);
    if (!p) return;
    undo.push({ type: "store", piece: p });
    world().removePiece(p.id);
    ctx.sfx("close");
    ctx.commit();
    select(null);
    refresh();
    toast(t("{name} stored.<small>It stays yours. Place it again from the tray.</small>", { name: pieces[p.piece].name }));
  }
  function undoLast() {
    const a = undo.pop();
    if (!a) return;
    if (a.type === "place") {
      store(save, a.uid);
      world().removePiece(a.uid);
      const b = undo.at(-1);
      // Undoing a purchase refunds it in full.
      if (a.bought && b?.type === "buy") {
        undo.pop();
        save.island.owned[b.id]--;
        if (!save.island.owned[b.id]) delete save.island.owned[b.id];
        save.wool.local += b.price;
        save.island.stage = b.stage;
        setWool(woolBalance(save), b.price);
        if (islandRadius(b.stage) !== ctx.world.radius) ctx.rebuild?.();
      }
    } else if (a.type === "move") {
      const p = save.island.pieces.find((q) => q.id === a.uid);
      if (p) {
        Object.assign(p, a.from);
        world().refreshPiece(p);
      }
    } else if (a.type === "store") {
      save.island.pieces.push(a.piece);
      world().addPiece(a.piece);
    }
    select(null);
    ctx.commit();
    refresh();
  }
  function dust(x, z) {
    for (let i = 0; i < 14; i++) ctx.fx.emit(new T.Vector3(x, 0.3, z), { color: "#fff6e6", v: [0, 1.5, 0], spread: 3, life: 0.7, size: 0.6, grow: 1 });
  }
  const hint = () =>
    chosen
      ? ctx.input?.state.touch
        ? t("Tap the island to place. <b>Rotate</b> turns it.")
        : t("Click the island to place, or use the arrows and Space. <kbd>R</kbd> rotates.")
      : t("Pick a piece, or tap one on the island to move or store it.");
  function choose(id) {
    chosen = id;
    select(null);
    setGhost(id);
    preview(id);
    $("#buildHint").innerHTML = hint();
    $("#pvRotate").hidden = !id;
    refresh();
  }
  function refresh() {
    tray();
    preview(chosen);
    $("#buildUndo").disabled = !undo.length;
    const next = nextGrowth(save);
    ctx.setGoal(
      next === null
        ? t("<b>Island fully grown.</b> Stage {stage} of {stages}.", { stage: save.island.stage + 1, stages: growth.length })
        : t("<b>Island stage {stage}.</b> Add {n} Wool of pieces to grow it.", { stage: save.island.stage + 1, n: fmt(next) }),
    );
  }

  // Tray and selection buttons.
  $("#cats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    cat = b.dataset.cat;
    tray();
  });
  $("#items").addEventListener("click", (e) => {
    const b = e.target.closest("[data-piece]");
    if (!b) return;
    const id = b.dataset.piece;
    if (!pieceOpen(save, id)) {
      const p = pieces[id];
      toast(t("Earn {rank} rank in the {district} district to open this.", { rank: ranks[p.rank[1]].name, district: districts[p.rank[0]].name }));
      return ctx.sfx("deny");
    }
    choose(chosen === id ? null : id);
    ctx.sfx("open");
  });
  $("#selection").addEventListener("click", (e) => {
    const a = e.target.closest("[data-act]")?.dataset.act;
    if (a === "rotate") rotate();
    if (a === "move") startMove();
    if (a === "store") storeSelected();
  });
  $("#pvRotate").addEventListener("click", () => (rotate(), ctx.sfx("open")));
  $("#buildUndo").addEventListener("click", undoLast);
  $("#buildDone").addEventListener("click", () => ctx.closeBuilder());
  const canvas = engine.renderer.domElement;
  canvas.addEventListener("pointermove", hover);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);

  return {
    get active() {
      return active;
    },
    open() {
      active = true;
      $("#builder").hidden = false;
      document.body.classList.add("building");
      view.yaw = ctx.cam.yaw;
      edge.scale.setScalar(islandRadius(save.island.stage));
      engine.scene.add(edge);
      choose(null);
      undo.length = 0;
      refresh();
      $("#buildDone").focus({ preventScroll: true });
    },
    close() {
      active = false;
      if (moving) endMove();
      choose(null);
      select(null);
      engine.scene.remove(edge);
      $("#builder").hidden = true;
      document.body.classList.remove("building");
      ctx.setGoal("");
    },
    key(e) {
      if (!active) return false;
      if (e.code === "Escape") {
        if (moving) endMove();
        else if (chosen || selected) choose(null);
        else ctx.closeBuilder();
        return true;
      }
      if (e.code === "KeyR") (rotate(), e.preventDefault());
      if ((e.code === "Delete" || e.code === "Backspace") && selected) storeSelected();
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyZ") return (undoLast(), true);
      if (e.code === "KeyQ") view.yaw -= 0.3;
      if (e.code === "KeyE") view.yaw += 0.3;
      if (e.code === "KeyM" && selected && !moving) startMove();
      const inp = ctx.input;
      const is = (a, code) => e.code === code || inp?.is(e.code, a);
      const dir = is("left", "ArrowLeft") ? [-1, 0] : is("right", "ArrowRight") ? [1, 0] : is("forward", "ArrowUp") ? [0, 1] : is("back", "ArrowDown") ? [0, -1] : null;
      if (dir) {
        e.preventDefault?.();
        if (chosen || moving) nudge(dir[0], dir[1]);
        else if (dir[0]) stepSelection(dir[0]);
        return true;
      }
      if ((e.code === "Space" || e.code === "Enter" || e.code === "NumpadEnter") && (chosen || moving) && ghost?.visible) {
        e.preventDefault?.();
        if (moving) finishMove();
        else placeHere();
      }
      return true;
    },
    // The builder camera looks down on the island and turns with a drag.
    camera(dt, input) {
      const look = input.take("look");
      view.yaw -= look.x;
      view.pitch = Math.max(0.55, Math.min(1.35, view.pitch + look.y * 0.5));
      const z = input.take("zoom");
      const R = islandRadius(save.island.stage);
      view.dist = Math.max(12, Math.min(R * 3, view.dist + z * 2));
      const cam = engine.camera;
      const target = new T.Vector3(0, 0, 0);
      const want = new T.Vector3(
        target.x + Math.sin(view.yaw) * Math.cos(view.pitch) * view.dist,
        target.y + Math.sin(view.pitch) * view.dist,
        target.z + Math.cos(view.yaw) * Math.cos(view.pitch) * view.dist,
      );
      cam.position.lerp(want, Math.min(1, dt * 6));
      cam.lookAt(target);
      ring.rotation.z += dt;
    },
    // For tests and the help panel.
    state: () => ({ chosen, selected, moving, rot, undo: undo.length }),
    choose,
    placeAt(x, z) {
      if (!chosen) return false;
      setGhost(chosen);
      ghost.position.set(x, 0, z);
      ghost.visible = true;
      ghostOk = canPlace(save, chosen, x, z) && (spare(save, chosen) > 0 || canSpend(save, pieces[chosen].price));
      const n = save.island.pieces.length;
      const r = placeHere();
      // Signed in, the purchase goes to the server first.
      if (r instanceof Promise) return r.then(() => save.island.pieces.length > n);
      return save.island.pieces.length > n;
    },
    undo: undoLast,
  };
}
