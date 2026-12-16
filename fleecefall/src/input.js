// Keyboard, mouse, touch and gamepad, merged into one small state object.
// Keys follow the classic game: WASD or arrows, Space to jump and hold for the
// jetpack, E to use, Esc to pause, M for the star map, B to build. Every key
// but Esc can be rebound (J4); the arrows, Enter and right Shift always work
// as a second key, so a bad binding can't lock a player out.

// [action, label, default key]. Saved bindings live in save.settings.keys.
export const bindable = Object.freeze([
  ["forward", "Walk forward", "KeyW"],
  ["back", "Walk back", "KeyS"],
  ["left", "Walk left", "KeyA"],
  ["right", "Walk right", "KeyD"],
  ["jump", "Jump, hold to fly", "Space"],
  ["sprint", "Run", "ShiftLeft"],
  ["use", "Use", "KeyE"],
  ["map", "Star map", "KeyM"],
  ["build", "Build", "KeyB"],
  ["home", "Fly home", "KeyH"],
]);
const second = { forward: "ArrowUp", back: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", use: "Enter", sprint: "ShiftRight" };
const defaults = Object.fromEntries(bindable.map(([a, , k]) => [a, k]));
// Keys that can't be bound: they pause, move focus or belong to the browser.
export const reserved = (code) => /^(Escape|Tab|Meta|OS|ContextMenu|F\d+|Alt|Control)/.test(code);
// A short readable name for a KeyboardEvent.code.
export function keyName(code) {
  if (!code) return "None";
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  const names = { Space: "Space", ShiftLeft: "Shift", ShiftRight: "Right Shift", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Enter: "Enter", Backspace: "Backspace", Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]", Minus: "-", Equal: "=", Backquote: "`", Backslash: "\\" };
  return names[code] || code.replace(/^Numpad/, "Num ").replace(/Left$|Right$/, "");
}

export function createInput(canvas, { onKey, bindings = {} } = {}) {
  const bound = (action) => bindings[action] || defaults[action];
  const is = (code, action) => code === bound(action) || code === second[action];
  const held = (action) => keys.has(bound(action)) || (second[action] && keys.has(second[action]));
  let capture = null;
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
    if (capture) {
      // Rebinding: the next key is the answer; Esc cancels.
      e.preventDefault();
      e.stopImmediatePropagation();
      const done = capture;
      capture = null;
      done(e.code === "Escape" ? null : e.code);
      return;
    }
    if (onKey?.(e) === false) return;
    if (!state.enabled) return;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code) || is(e.code, "jump")) e.preventDefault();
    if (is(e.code, "jump") && !keys.has(e.code)) state.jumpPressed = true;
    if (is(e.code, "use")) state.use = !e.repeat || state.use;
    keys.add(e.code);
  }, true);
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

  let padJump = false;
  function poll() {
    let x = 0, y = 0;
    if (held("left")) x -= 1;
    if (held("right")) x += 1;
    if (held("forward")) y += 1;
    if (held("back")) y -= 1;
    if (x || y) state.move.x = x, state.move.y = y;
    else if (stick.id === null && !gamepadMoving) state.move.x = state.move.y = 0;
    state.jump = held("jump") || touchJump || padJump;
    state.sprint = held("sprint") || padSprint;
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
      const btn = (i) => !!gp.buttons[i]?.pressed;
      const now = gp.buttons.map((b) => !!b?.pressed);
      const was = padWas;
      const pressed = (i) => now[i] && !was[i];
      padWas = now;
      if (now.some(Boolean)) state.lastDevice = "gamepad";
      // Menus, the star map and the builder: the D-pad and A, B behave like
      // the arrow keys, Enter and Esc, so every screen works on a controller.
      if (menus?.()) {
        const send = (key, code = key) => dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true }));
        if (pressed(12)) send("ArrowUp");
        if (pressed(13)) send("ArrowDown");
        if (pressed(14)) send("ArrowLeft");
        if (pressed(15)) send("ArrowRight");
        if (pressed(0)) {
          const f = document.activeElement;
          if (f && f !== document.body && f.click) f.click();
          else send("Enter");
        }
        if (pressed(1) || pressed(9)) onKey?.({ code: "Escape", key: "Escape", preventDefault() {}, repeat: false, gamepad: true });
        padJump = false;
        return;
      }
      if (btn(0) && !padJump) state.jumpPressed = true;
      padJump = btn(0);
      if (pressed(2)) state.use = true;
      padSprint = btn(10) || btn(7);
      if (pressed(9)) onKey?.({ code: "Escape", key: "Escape", preventDefault() {}, repeat: false, gamepad: true });
      // Y opens the star map, the right bumper the builder, Select flies home.
      if (pressed(3)) onKey?.({ code: bound("map"), key: "m", preventDefault() {}, repeat: false, gamepad: true });
      if (pressed(5)) onKey?.({ code: bound("build"), key: "b", preventDefault() {}, repeat: false, gamepad: true });
      if (pressed(8)) onKey?.({ code: bound("home"), key: "h", preventDefault() {}, repeat: false, gamepad: true });
    }
  }
  let padWas = [], padSprint = false, menus = null;
  let gamepadMoving = false;
  return {
    state,
    poll,
    // Is this key bound to that action?
    is,
    bound,
    // Wait for the next key press (rebinding); calls back with null on Esc.
    capture(fn) {
      capture = fn;
    },
    // Tell the gamepad when a menu-like screen is up.
    menus(fn) {
      menus = fn;
    },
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
