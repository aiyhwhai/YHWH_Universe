import { T } from "./models.js?v=b091acae56f7";
import { boomRange, clamp } from "./motion.js?v=bf834d1f79ae";
import { region, places } from "./rules.js?v=35ac435dfafd";
import { cameraClearance } from "./space.js?v=e1ace96ce950";
import { charm } from "./charms.js?v=77fbe68f92ee";

// A separate lens keeps the gameplay camera, flight vector and steering intact.
export function studio({
  renderer,
  scene,
  camera,
  canvas,
  pos,
  read,
  reset,
  tone,
}) {
  const panel = document.querySelector("#studio"),
    lens = camera.clone(),
    surface = document.querySelector("#sky");
  const pointers = new Map();
  let active = false,
    dirty = false,
    pose = true,
    yaw = 0,
    tilt = 0,
    zoom = 0,
    caption = "",
    focus,
    epoch = 0;
  const find = (id) => panel.querySelector("#" + id);
  panel.innerHTML = `<div class="studioBar"><button id="leaveStudio" aria-label="Close photo mode">${charm("back")} Back</button>
 <span>Photo mode</span><button id="gridStudio" aria-label="Toggle grid" aria-pressed="false">${charm("grid")}</button></div>
 <div class="gridLines" hidden></div>
 <div class="lensTray">
 <div class="lensInfo"><span></span><small role="status">Drag to orbit · Pinch to zoom</small></div>
 <div class="lensTools"><button id="poseStudio" aria-pressed="true">${charm("herd")} Pose</button>
 <label>${charm("minus")}<input type="range" min="0" max="100" step="1" id="photoZoom" aria-label="Photo zoom">${charm("plus")}</label>
 <button id="resetStudio" aria-label="Reset camera">${charm("turn")}</button>
 <button id="saveStudio">${charm("camera")} Save</button></div></div>`;
  const message = panel.querySelector("[role=status]"),
    lines = panel.querySelector(".gridLines");
  const note = (txt) => (message.textContent = txt);
  const adjust = (n) => {
    zoom = clamp(Math.round(n), 0, 100);
    find("photoZoom").value = zoom;
    dirty = true;
  };
  function home() {
    yaw = read().angle;
    tilt = 0.13;
    adjust(43);
  }
  function open() {
    if (active || !read().ready) return;
    reset();
    focus = document.activeElement;
    active = dirty = pose = true;
    epoch++;
    panel.hidden = false;
    document.body.dataset.studio = "on";
    find("poseStudio").setAttribute("aria-pressed", "true");
    find("gridStudio").setAttribute("aria-pressed", "false");
    find("saveStudio").disabled = false;
    lines.hidden = true;
    caption = read().room ? places[read().room].name : region(pos.x, pos.z);
    panel.querySelector(".lensInfo span").textContent = caption;
    note(
      matchMedia("(pointer:coarse)").matches
        ? "Drag to orbit · Pinch to zoom"
        : "Drag to orbit · Scroll to zoom",
    );
    home();
    find("leaveStudio").focus({ preventScroll: true });
  }
  function close() {
    if (!active) return;
    active = false;
    epoch++;
    panel.hidden = true;
    delete document.body.dataset.studio;
    reset();
    pointers.clear();
    if (focus?.isConnected) focus.focus({ preventScroll: true });
  }
  function aim() {
    const { room, obstacles, fly, centers } = read();
    lens.aspect = camera.aspect;
    lens.fov = (lens.aspect < 0.82 ? 72 : 62) - zoom * 0.31;
    lens.far = camera.far;
    lens.updateProjectionMatrix();
    const x = Math.sin(yaw) * Math.cos(tilt),
      z = Math.cos(yaw) * Math.cos(tilt);
    let dist = (lens.aspect < 0.82 ? 9 : 8) - zoom * 0.044;
    if (room) {
      for (const [a, b] of [
        [pos.x, x],
        [pos.z, z],
      ])
        if (Math.abs(b) > 0.001)
          dist = Math.min(dist, (6.7 - Math.sign(b) * a) / Math.abs(b));
    } else if (!fly) dist = boomRange(pos.x, pos.z, x, z, dist, obstacles);
    const target = pos.y + 1.23;
    lens.position.set(
      pos.x + dist * x,
      Math.max(0.38, target + Math.sin(tilt) * dist),
      pos.z + dist * z,
    );
    if (room) lens.position.y = Math.min(lens.position.y, 5.25);
    if (fly) cameraClearance(pos, lens.position, centers);
    lens.up.set(0, 1, 0);
    lens.lookAt(pos.x, target, pos.z);
    lens.updateMatrixWorld();
  }
  function draw() {
    const { player, exit } = read();
    const old = player.quaternion.clone(),
      exitVisible = exit?.visible;
    try {
      aim();
      if (exit)
        exit.visible =
          lens.position.z < 5.2 || Math.abs(lens.position.x) > 2.35;
      if (pose) {
        player.rotation.set(-0.04, yaw - 0.21, -0.055, "YXZ");
        player.animate(1.48, true);
      }
      renderer.render(scene, lens);
    } finally {
      if (exit) exit.visible = exitVisible;
      player.quaternion.copy(old);
    }
    dirty = false;
  }
  async function save() {
    const key = epoch,
      button = find("saveStudio");
    button.disabled = true;
    note("Rendering…");
    try {
      const out = document.createElement("canvas");
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        scale = Math.min(2, Math.sqrt(2350000 / (w * h)));
      out.width = Math.round(w * scale);
      out.height = Math.round(h * scale);
      const ctx = out.getContext("2d");
      ctx.drawImage(surface, 0, 0, out.width, out.height);
      const old = renderer.getSize(new T.Vector2()),
        ratio = renderer.getPixelRatio();
      try {
        renderer.setDrawingBufferSize(out.width, out.height, 1);
        draw();
        ctx.drawImage(canvas, 0, 0, out.width, out.height);
      } finally {
        renderer.setDrawingBufferSize(old.x, old.y, ratio);
        dirty = true;
      }
      const blob = await new Promise((resolve) =>
        out.toBlob(resolve, "image/png"),
      );
      if (!blob) throw Error("Could not encode photo");
      if (key !== epoch) return;
      const link = document.createElement("a");
      link.download =
        "RocketSheep-" +
        caption.replace(/[^a-z0-9]+/gi, "-") +
        "-" +
        Date.now() +
        ".png";
      link.href = URL.createObjectURL(blob);
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      note("Photo ready · " + out.width + " × " + out.height);
      tone(940);
    } catch {
      if (key === epoch) note("Couldn’t save. Try again.");
    } finally {
      if (key === epoch) button.disabled = false;
    }
  }
  function move(x, y) {
    yaw -= x * 0.007;
    tilt = clamp(tilt + y * 0.005, -0.55, 1.22);
    dirty = true;
  }
  function spread() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!active) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);
    if (!active || !prev) return;
    const d = pointers.size === 2 ? spread() : 0;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (d) adjust(zoom + (spread() - d) * 0.29);
    else move(e.clientX - prev.x, e.clientY - prev.y);
  });
  for (const event of ["pointercancel", "lostpointercapture", "pointerup"])
    canvas.addEventListener(event, (e) => pointers.delete(e.pointerId));
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (active) {
        e.preventDefault();
        adjust(zoom - e.deltaY * 0.09);
      }
    },
    { passive: false },
  );
  find("photoZoom").oninput = (e) => adjust(+e.target.value);
  find("gridStudio").onclick = (e) => {
    lines.hidden = !lines.hidden;
    e.currentTarget.setAttribute("aria-pressed", String(!lines.hidden));
  };
  find("poseStudio").onclick = (e) => {
    pose = !pose;
    e.currentTarget.setAttribute("aria-pressed", String(pose));
    if (!pose) {
      const { player, fly, time, trail } = read();
      if (fly) player.fly(time, 1, 0, trail);
      else player.animate(time, false);
    }
    dirty = true;
  };
  find("resetStudio").onclick = home;
  find("saveStudio").onclick = save;
  find("leaveStudio").onclick = close;
  const shutter = document.querySelector("#openStudio");
  shutter.innerHTML = charm("camera");
  shutter.onclick = open;
  document.addEventListener(
    "keydown",
    (e) => {
      if (!active) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === "escape" || k === "p") {
        e.preventDefault();
        if (!e.repeat) close();
      } else if (e.target !== find("photoZoom") && k.startsWith("arrow")) {
        move(
          (Number(k === "arrowleft") - Number(k === "arrowright")) * 17,
          (Number(k === "arrowup") - Number(k === "arrowdown")) * 17,
        );
        e.preventDefault();
      } else if (k === "+" || k === "-") adjust(zoom + (k === "+" ? 4 : -4));
      e.stopImmediatePropagation();
    },
    true,
  );
  return {
    get active() {
      return active;
    },
    open,
    close,
    invalidate() {
      dirty = true;
    },
    frame() {
      if (dirty) draw();
    },
  };
}
