// J10: photo mode. The game pauses, the HUD goes, and a free camera circles
// the sheep. A photo is the frame as drawn, with an optional filter, a frame
// and a caption, saved as a PNG on this device (or shared, where the device
// can share files). Nothing is uploaded. Loads on first use (K2).
import { T } from "./models.js?v=90a554a841dc";
import { $, t, esc, fmt } from "./ui.js?v=114611a80975";
import { language } from "./strings.js?v=3503204c4125";
import { filters, frames, lenses, filterSteps, applySteps, photoName } from "./photokit.js?v=a3ffee0086a7";
export { filters, frames, lenses, filterSteps, applySteps, photoName };

const canvasFilters = (() => {
  try {
    const c = document.createElement("canvas").getContext("2d");
    c.filter = "grayscale(1)";
    return c.filter === "grayscale(1)";
  } catch {
    return false;
  }
})();

export function createPhoto(ctx) {
  const { engine, player, input } = ctx;
  const view = $("#view");
  const box = $("#photo");
  const state = { active: false, filter: 0, frame: 0, lens: 0, sheep: true, hidden: false, last: null };
  const cam = { yaw: 0, pitch: 0.3, dist: 8, lift: 0 };
  const held = new Set();
  let prevFov = 55, back = null;

  const label = (list, i) => t(list[i][1]);
  function draw() {
    box.innerHTML = `
      <div class="photoTop">
        <h2 id="photoTitle">${t("Photo mode")}</h2>
        <p class="note" id="photoHelp">${t("Drag or use the arrows to circle, W and S to tilt, the wheel or + and − to zoom, R and F to raise or lower the camera.")}</p>
      </div>
      <div class="photoBar" role="toolbar" aria-labelledby="photoTitle" aria-describedby="photoHelp">
        <button type="button" class="primary shutter" data-photo="shot" aria-keyshortcuts="P"><i class="ico camera" aria-hidden="true"></i><span>${t("Take photo")}</span> <kbd>P</kbd></button>
        <button type="button" data-photo="filter" aria-keyshortcuts="C"><small>${t("Filter")}</small><span>${esc(label(filters, state.filter))}</span> <kbd>C</kbd></button>
        <button type="button" data-photo="frame" aria-keyshortcuts="G"><small>${t("Frame")}</small><span>${esc(label(frames, state.frame))}</span> <kbd>G</kbd></button>
        <button type="button" data-photo="lens" aria-keyshortcuts="L"><small>${t("Lens")}</small><span>${esc(label(lenses, state.lens))}</span> <kbd>L</kbd></button>
        <button type="button" data-photo="sheep" aria-pressed="${state.sheep}" aria-keyshortcuts="O"><small>${t("Your sheep")}</small><span>${state.sheep ? t("Shown") : t("Hidden")}</span> <kbd>O</kbd></button>
        <button type="button" data-photo="hide" aria-keyshortcuts="H"><span>${t("Hide buttons")}</span> <kbd>H</kbd></button>
        <button type="button" data-photo="done"><span>${t("Done")}</span> <kbd>Esc</kbd></button>
      </div>
      <div class="photoGuide" aria-hidden="true"><i></i><i></i></div>
      <div class="photoMask ${frames[state.frame][0]}" aria-hidden="true"></div>
      <p id="photoStatus" role="status" aria-live="polite"></p>`;
  }
  let sayTimer = 0;
  function say(text) {
    const s = $("#photoStatus");
    if (!s) return;
    s.textContent = text;
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => s.isConnected && s.textContent === text && (s.textContent = ""), 4000);
  }
  function apply() {
    view.style.filter = filters[state.filter][2];
    engine.camera.fov = lenses[state.lens][0] + (engine.camera.aspect < 1 ? 13 : 0);
    engine.camera.updateProjectionMatrix();
    player.root.visible = state.sheep;
    const mask = $(".photoMask", box);
    if (mask) mask.className = "photoMask " + frames[state.frame][0];
  }

  function open() {
    if (state.active) return;
    state.active = true;
    back = document.activeElement;
    Object.assign(cam, { yaw: ctx.cam.yaw, pitch: ctx.cam.pitch, dist: ctx.cam.dist, lift: 0 });
    prevFov = engine.camera.fov;
    player.frozen = true;
    $("#hud").hidden = true;
    $("#touch").hidden = true;
    document.body.classList.add("photoMode");
    draw();
    box.hidden = false;
    state.hidden = false;
    apply();
    addEventListener("keyup", up);
    addEventListener("blur", clear);
    $(".shutter", box)?.focus({ preventScroll: true });
    say(t("Photo mode. The game is paused."));
    ctx.sfx?.("open");
  }
  function close() {
    if (!state.active) return;
    state.active = false;
    box.hidden = true;
    box.querySelector(".photoShot")?.remove();
    box.classList.remove("bare", "shot");
    document.body.classList.remove("photoMode");
    view.style.filter = "";
    engine.camera.fov = prevFov;
    engine.camera.updateProjectionMatrix();
    player.root.visible = true;
    player.frozen = false;
    held.clear();
    removeEventListener("keyup", up);
    removeEventListener("blur", clear);
    $("#hud").hidden = false;
    $("#touch").hidden = !input.state.touch;
    ctx.cam.yaw = cam.yaw;
    ctx.cam.pitch = Math.max(-0.15, Math.min(1.2, cam.pitch));
    ctx.cam.dist = Math.max(4, Math.min(16, cam.dist));
    ctx.afterPhoto?.();
    (back && back.isConnected ? back : view)?.focus?.({ preventScroll: true });
  }
  const up = (e) => held.delete(e.code);
  const clear = () => held.clear();

  function setHidden(on) {
    state.hidden = on;
    box.classList.toggle("bare", on);
    if (on) say(t("Buttons hidden. Press any key or tap to show them."));
    else (say(""), $("[data-photo=hide]", box)?.focus({ preventScroll: true }));
  }
  const actions = {
    shot: () => shoot(),
    filter: () => ((state.filter = (state.filter + 1) % filters.length), redraw("filter"), say(label(filters, state.filter))),
    frame: () => ((state.frame = (state.frame + 1) % frames.length), redraw("frame"), say(label(frames, state.frame))),
    lens: () => ((state.lens = (state.lens + 1) % lenses.length), redraw("lens"), say(label(lenses, state.lens))),
    sheep: () => ((state.sheep = !state.sheep), redraw("sheep"), say(state.sheep ? t("Your sheep is in the picture.") : t("Your sheep is out of the picture."))),
    hide: () => setHidden(true),
    done: () => close(),
  };
  function redraw(focus) {
    draw();
    apply();
    $(`[data-photo=${focus}]`, box)?.focus({ preventScroll: true });
  }
  box.addEventListener("click", (e) => {
    const a = e.target.closest("[data-photo]")?.dataset.photo;
    if (a) actions[a]?.();
  });
  // With the buttons hidden, any tap or click brings them back.
  box.addEventListener("pointerdown", (e) => {
    if (state.hidden && !e.target.closest(".photoBar")) setTimeout(() => setHidden(false), 0);
  });
  view.addEventListener("pointerup", () => state.active && state.hidden && setHidden(false));

  // Tab stays inside photo mode's buttons (or the photo dialog).
  addEventListener("keydown", (e) => {
    if (!state.active || e.key !== "Tab" || box.querySelector(".photoShot")) return;
    const items = [...box.querySelectorAll(".photoBar button")].filter((b) => b.offsetParent);
    if (!items.length) return;
    const first = items[0], last = items.at(-1), at = document.activeElement;
    if (!box.contains(at)) (e.preventDefault(), (e.shiftKey ? last : first).focus());
    else if (e.shiftKey && at === first) (e.preventDefault(), last.focus());
    else if (!e.shiftKey && at === last) (e.preventDefault(), first.focus());
  });
  // Keys while photo mode is open. Returns true when the key was used.
  const keyActions = { KeyP: "shot", KeyC: "filter", KeyG: "frame", KeyL: "lens", KeyO: "sheep", KeyH: "hide" };
  function key(e) {
    if (!state.active) return false;
    const code = e.code || e.key;
    if (code === "Escape") {
      if (state.hidden) setHidden(false);
      else close();
      return true;
    }
    if (state.hidden) {
      if (!/^(Arrow|Key[WASDRFZX]|Equal|Minus|NumpadAdd|NumpadSubtract)/.test(code)) {
        setHidden(false);
        return true;
      }
    }
    if (keyActions[code] && !e.repeat) {
      actions[keyActions[code]]();
      return true;
    }
    if (/^(Arrow(Up|Down|Left|Right)|Key[WASDRFZX]|Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(code)) {
      held.add(code);
      e.preventDefault?.();
      return true;
    }
    return false;
  }

  // The free camera: orbit, tilt, zoom and lift around the sheep.
  const look = new T.Vector3();
  function update(dt) {
    const speed = ((ctx.settings?.camera ?? 100) / 100) * dt;
    const d = input.take("look");
    cam.yaw -= d.x;
    cam.pitch += d.y;
    cam.dist += input.take("zoom") * 0.8;
    const k = (c) => held.has(c);
    if (k("ArrowLeft") || k("KeyA")) cam.yaw += 1.6 * speed;
    if (k("ArrowRight") || k("KeyD")) cam.yaw -= 1.6 * speed;
    if (k("ArrowUp") || k("KeyW")) cam.pitch += 1.0 * speed;
    if (k("ArrowDown") || k("KeyS")) cam.pitch -= 1.0 * speed;
    if (k("Equal") || k("NumpadAdd") || k("KeyZ")) cam.dist -= 8 * speed;
    if (k("Minus") || k("NumpadSubtract") || k("KeyX")) cam.dist += 8 * speed;
    if (k("KeyR")) cam.lift += 3 * speed;
    if (k("KeyF")) cam.lift -= 3 * speed;
    cam.pitch = Math.max(-0.35, Math.min(1.45, cam.pitch));
    cam.dist = Math.max(1.6, Math.min(32, cam.dist));
    cam.lift = Math.max(-1.5, Math.min(12, cam.lift));
    look.copy(player.pos).add(new T.Vector3(0, 1.1 + cam.lift, 0));
    engine.camera.position.set(
      look.x - Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist,
      look.y + Math.sin(cam.pitch) * cam.dist,
      look.z - Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist,
    );
    engine.camera.lookAt(look);
  }

  // ---- The photo ------------------------------------------------------------
  function caption() {
    const when = new Date().toLocaleDateString(language(), { day: "numeric", month: "long", year: "numeric" });
    return { place: ctx.world?.name || t("My island"), when };
  }
  // Draw the current frame into a 2D canvas with the filter and the frame.
  function compose() {
    engine.renderNow();
    const src = engine.renderer.domElement;
    const w = src.width, h = src.height;
    const style = frames[state.frame][0];
    const u = Math.max(1, Math.round(Math.min(w, h) / 40));
    const pad = style === "postcard" ? u * 2 : style === "polaroid" ? u * 2.4 : 0;
    const foot = style === "postcard" ? u * 3.2 : style === "polaroid" ? u * 7 : 0;
    const out = document.createElement("canvas");
    out.width = w + pad * 2;
    out.height = h + pad * 2 + foot;
    const g = out.getContext("2d");
    const css = filters[state.filter][2];
    if (style !== "none") {
      g.fillStyle = style === "polaroid" ? "#fbf8f1" : style === "postcard" ? "#fff6e6" : "#000";
      g.fillRect(0, 0, out.width, out.height);
    }
    if (css && canvasFilters) g.filter = css;
    g.drawImage(src, pad, pad, w, h);
    g.filter = "none";
    if (css && !canvasFilters) {
      const img = g.getImageData(pad, pad, w, h);
      applySteps(img.data, filterSteps(css));
      g.putImageData(img, pad, pad);
    }
    const { place, when } = caption();
    if (style === "cinema") {
      const bar = Math.round(h * 0.11);
      g.fillStyle = "#000";
      g.fillRect(0, 0, w, bar);
      g.fillRect(0, h - bar, w, bar);
      g.fillStyle = "#fff6e6";
      g.font = `600 ${Math.round(bar * 0.32)}px Nunito, system-ui, sans-serif`;
      g.textBaseline = "middle";
      g.fillText(place, bar * 0.5, h - bar / 2);
      g.textAlign = "right";
      g.globalAlpha = 0.75;
      g.fillText("RocketSheep Fleecefall", w - bar * 0.5, h - bar / 2);
      g.globalAlpha = 1;
    } else if (style === "postcard" || style === "polaroid") {
      g.fillStyle = "#3a2a6a";
      g.textBaseline = "middle";
      const y = pad + h + foot / 2 + (style === "polaroid" ? pad / 2 : 0);
      g.font = `700 ${Math.round(u * (style === "polaroid" ? 1.7 : 1.3))}px Nunito, system-ui, sans-serif`;
      g.fillText(place, pad + u, y - (style === "polaroid" ? u * 0.9 : 0));
      g.font = `400 ${Math.round(u * 1.05)}px Nunito, system-ui, sans-serif`;
      if (style === "polaroid") g.fillText(when, pad + u, y + u * 1.2);
      g.textAlign = "right";
      g.fillText(style === "polaroid" ? "RocketSheep Fleecefall" : `RocketSheep Fleecefall · ${when}`, out.width - pad - u, style === "polaroid" ? y + u * 1.2 : y);
    }
    return out;
  }
  function shoot() {
    let out;
    try {
      out = compose();
    } catch {
      return say(t("This browser couldn't make the photo."));
    }
    ctx.sfx?.("shutter");
    if (!ctx.reducedMotion) {
      box.classList.remove("flash");
      void box.offsetWidth;
      box.classList.add("flash");
    }
    out.toBlob((blob) => {
      if (!blob) return say(t("This browser couldn't make the photo."));
      state.last = { blob, name: photoName(ctx.where === "home" ? "home" : ctx.where), url: URL.createObjectURL(blob), w: out.width, h: out.height };
      preview();
    }, "image/png");
  }
  function preview() {
    const p = state.last;
    const { place } = caption();
    const file = typeof File === "function" ? new File([p.blob], p.name, { type: "image/png" }) : null;
    const share = !!(file && navigator.canShare?.({ files: [file] }));
    box.querySelector(".photoShot")?.remove();
    const el = document.createElement("div");
    el.className = "photoShot";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "photoShotTitle");
    el.innerHTML = `
      <h2 id="photoShotTitle">${t("Your photo")}</h2>
      <img src="${p.url}" alt="${esc(t("Photo of {place}", { place }))}" width="${p.w}" height="${p.h}">
      <p class="note">${t("{w} × {h} pixels · saved only when you choose Save", { w: fmt(p.w), h: fmt(p.h) })}</p>
      <div class="row">
        <button type="button" class="primary" data-shot="save">${t("Save")}</button>
        ${share ? `<button type="button" data-shot="share">${t("Share")}</button>` : ""}
        <button type="button" data-shot="again">${t("Take another")}</button>
      </div>`;
    box.append(el);
    box.classList.add("shot");
    el.addEventListener("click", async (e) => {
      const a = e.target.closest("[data-shot]")?.dataset.shot;
      if (a === "save") {
        const link = document.createElement("a");
        link.href = p.url;
        link.download = p.name;
        document.body.append(link);
        link.click();
        link.remove();
        say(t("Photo saved as {name}.", { name: p.name }));
        const note = el.querySelector(".note");
        if (note) note.textContent = t("Saved to your downloads as {name}.", { name: p.name });
      } else if (a === "share") {
        try {
          await navigator.share({ files: [file], title: "RocketSheep Fleecefall", text: place });
        } catch {}
      } else if (a === "again") dismiss();
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        dismiss();
      } else if (e.key === "Tab") {
        const items = [...el.querySelectorAll("button")];
        const first = items[0], last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) (last.focus(), e.preventDefault());
        else if (!e.shiftKey && document.activeElement === last) (first.focus(), e.preventDefault());
      }
    });
    el.querySelector("[data-shot=save]").focus({ preventScroll: true });
    say(t("Photo taken. Save it, share it or take another."));
  }
  function dismiss() {
    const el = box.querySelector(".photoShot");
    if (!el) return false;
    el.remove();
    box.classList.remove("shot");
    say("");
    URL.revokeObjectURL(state.last?.url);
    state.last = null;
    $(".shutter", box)?.focus({ preventScroll: true });
    return true;
  }

  return {
    open,
    close,
    key: (e) => {
      if (box.querySelector(".photoShot")) {
        if ((e.code || e.key) === "Escape") return dismiss() || true;
        return false;
      }
      return key(e);
    },
    update,
    get active() {
      return state.active;
    },
    state,
    compose,
    shoot,
  };
}
