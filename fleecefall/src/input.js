// Keyboard, mouse, touch and gamepad, merged into one small state object.
// Keys follow the classic game: WASD or arrows, Space to jump and hold for the
// jetpack, E to use, Esc to pause, M for the star map, B to build.
export function createInput(canvas, { onKey } = {}) {
  const keys = new Set();
  const state = {
    move: { x: 0, y: 0 },
    look: { x: 0, y: 0 },
    jump: false,
    jumpPressed: false,
    use: false,
    sprint: false,
    zoom: 0,
    touch: matchMedia("(pointer: coarse)").matches,
    enabled: true,
    lastDevice: "keyboard",
  };
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;
  addEventListener("keydown", (e) => {
    if (typing(e)) return;
    state.lastDevice = "keyboard";
    if (onKey?.(e) === false) return;
    if (!state.enabled) return;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    if (e.code === "Space" && !keys.has("Space")) state.jumpPressed = true;
    if (e.code === "KeyE" || e.code === "Enter") state.use = !e.repeat || state.use;
    keys.add(e.code);
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => keys.clear());

  // Drag on the canvas to turn the camera; the wheel zooms.
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && stick.id === e.pointerId) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    state.look.x += (e.clientX - drag.x) * 0.006;
    state.look.y += (e.clientY - drag.y) * 0.004;
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const end = (e) => drag?.id === e.pointerId && (drag = null);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("wheel", (e) => {
    state.zoom += Math.sign(e.deltaY);
    e.preventDefault();
  }, { passive: false });

  // Touch: a floating stick on the left half, buttons on the right.
  const stick = { id: null, ox: 0, oy: 0 };
  const pad = document.querySelector("#stick");
  const knob = pad?.querySelector("i");
  const zone = document.querySelector("#stickZone");
  zone?.addEventListener("pointerdown", (e) => {
    state.touch = true;
    state.lastDevice = "touch";
    stick.id = e.pointerId;
    stick.ox = e.clientX;
    stick.oy = e.clientY;
    zone.setPointerCapture(e.pointerId);
    pad.style.left = e.clientX + "px";
    pad.style.top = e.clientY + "px";
    pad.classList.add("on");
    e.preventDefault();
  });
  zone?.addEventListener("pointermove", (e) => {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
    const d = Math.hypot(dx, dy), max = 46;
    if (d > max) (dx *= max / d), (dy *= max / d);
    state.move.x = dx / max;
    state.move.y = -dy / max;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const stickEnd = (e) => {
    if (e.pointerId !== stick.id) return;
    stick.id = null;
    state.move.x = state.move.y = 0;
    knob.style.transform = "";
    pad.classList.remove("on");
  };
  zone?.addEventListener("pointerup", stickEnd);
  zone?.addEventListener("pointercancel", stickEnd);
  // Look by dragging the right half on phones.
  let lookTouch = null;
  document.querySelector("#lookZone")?.addEventListener("pointerdown", (e) => {
    lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  });
  document.querySelector("#lookZone")?.addEventListener("pointermove", (e) => {
    if (lookTouch?.id !== e.pointerId) return;
    state.look.x += (e.clientX - lookTouch.x) * 0.008;
    state.look.y += (e.clientY - lookTouch.y) * 0.005;
    lookTouch.x = e.clientX;
    lookTouch.y = e.clientY;
  });
  document.querySelector("#lookZone")?.addEventListener("pointerup", () => (lookTouch = null));
  const hold = (sel, on, off) => {
    const b = document.querySelector(sel);
    if (!b) return;
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      state.touch = true;
      b.setPointerCapture(e.pointerId);
      on();
    });
    const up = () => off?.();
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
  };
  let touchJump = false;
  hold("#jumpBtn", () => ((touchJump = true), (state.jumpPressed = true)), () => (touchJump = false));
  hold("#useBtn", () => (state.use = true));

  let padJump = false, padUse = false, padStart = false;
  function poll() {
    let x = 0, y = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) x -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) x += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) y += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) y -= 1;
    if (x || y) state.move.x = x, state.move.y = y;
    else if (stick.id === null && !gamepadMoving) state.move.x = state.move.y = 0;
    state.jump = keys.has("Space") || touchJump || padJump;
    state.sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
    // Gamepad.
    gamepadMoving = false;
    const gp = navigator.getGamepads?.().find((g) => g && g.connected);
    if (gp) {
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.18) {
        state.move.x = ax;
        state.move.y = -ay;
        gamepadMoving = true;
        state.lastDevice = "gamepad";
      }
      const rx = gp.axes[2] || 0, ry = gp.axes[3] || 0;
      if (Math.abs(rx) > 0.18) state.look.x += rx * 0.05;
      if (Math.abs(ry) > 0.18) state.look.y += ry * 0.03;
      const a = gp.buttons[0]?.pressed, xBtn = gp.buttons[2]?.pressed, start = gp.buttons[9]?.pressed;
      if (a && !padJump) state.jumpPressed = true;
      padJump = !!a;
      if (xBtn && !padUse) state.use = true;
      padUse = !!xBtn;
      if (start && !padStart) onKey?.({ code: "Escape", key: "Escape", preventDefault() {}, repeat: false, gamepad: true });
      padStart = !!start;
      if (a || xBtn) state.lastDevice = "gamepad";
    }
  }
  let gamepadMoving = false;
  return {
    state,
    poll,
    // Read and clear the one-shot presses.
    take(name) {
      const v = state[name];
      state[name] = name === "look" ? { x: 0, y: 0 } : name === "zoom" ? 0 : false;
      return v;
    },
    clear() {
      keys.clear();
      state.move.x = state.move.y = 0;
      state.jumpPressed = state.use = false;
    },
  };
}
