// HTML interface: toasts, the interaction prompt, lessons, panels and the Wool
// counter. Panels trap focus and give it back when they close.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
import { t as tr, fmt } from "./strings.js?v=b9d566980ed2";
export { fmt, tr as t };
export const woolIcon = '<i class="ico wool" aria-hidden="true"></i>';
// Medal tiers never rely on colour alone (J5): each filled dot carries its
// letter, and the row reads as a count of filled dots.
export const medalDots = (tier) =>
  `<span class="medals" role="img" aria-label="${tr(["No medal", "Bronze", "Silver", "Gold"][tier])}">${[1, 2, 3].map((t) => `<i class="${tier >= t ? "t" + t : ""}">${tier >= t ? tr("BSG")[t - 1] : ""}</i>`).join("")}</span>`;
export const tierTag = (tier) =>
  tier ? `<span class="tag ${["", "bronze", "silver", "gold"][tier]}">${tr(["", "Bronze", "Silver", "Gold"][tier])}</span>` : "";

export function toast(html, { big = false, ms = 3200 } = {}) {
  const box = $("#toasts");
  const t = document.createElement("div");
  t.className = "toast" + (big ? " big" : "");
  t.innerHTML = html;
  // The same message twice in a row shows once, for longer.
  const same = [...box.children].find((c) => c.innerHTML === t.innerHTML && !c.classList.contains("out"));
  if (same) {
    clearTimeout(same._out);
    clearTimeout(same._gone);
    same._out = setTimeout(() => same.classList.add("out"), ms);
    same._gone = setTimeout(() => same.remove(), ms + 450);
    return same;
  }
  box.append(t);
  while (box.children.length > 3) box.firstElementChild.remove();
  t._out = setTimeout(() => t.classList.add("out"), ms);
  t._gone = setTimeout(() => t.remove(), ms + 450);
  return t;
}

let shown = 0;
export function setWool(n, delta = 0) {
  const el = $("#wool");
  const from = shown;
  shown = n;
  if (!delta || matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("still")) {
    el.textContent = fmt(n);
  } else {
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 700);
      el.textContent = fmt(from + (n - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  if (delta) {
    const d = $("#woolDelta");
    d.textContent = (delta > 0 ? "+" : "−") + fmt(Math.abs(delta));
    d.style.color = delta > 0 ? "" : "#ffb0b0";
    d.classList.remove("show");
    void d.offsetWidth;
    d.classList.add("show");
    $("#woolChip").classList.remove("pulse");
    void $("#woolChip").offsetWidth;
    $("#woolChip").classList.add("pulse");
  }
  $("#woolChip").setAttribute("aria-label", fmt(n) + " Wool");
}

let promptAction = null;
export function prompt(text, key, action) {
  const p = $("#prompt");
  if (!text) {
    p.hidden = true;
    promptAction = null;
    return;
  }
  const html = `<kbd>${esc(key)}</kbd>${esc(text)}`;
  if (p.innerHTML !== html) p.innerHTML = html;
  p.hidden = false;
  promptAction = action;
}
$("#prompt")?.addEventListener("click", () => promptAction?.());

export function teach(lessons) {
  const box = $("#teach");
  const html = lessons.map((l) => `<div class="lesson${l.done ? " done" : ""}">${l.html}</div>`).join("");
  if (box.innerHTML !== html) box.innerHTML = html;
}

// Panels: one at a time. `onClose` runs once when it closes by any route.
let current = null;
export function openPanel(title, html, { onClose, wide = false, focus } = {}) {
  closePanel(true);
  const panel = $("#panel");
  $("#panelTitle").textContent = title;
  $("#panelBody").innerHTML = html;
  panel.style.width = wide ? "min(820px, calc(100vw - 20px))" : "";
  panel.hidden = $("#veil").hidden = false;
  current = { onClose, back: document.activeElement };
  const target = (focus && $(focus, panel)) || $("#panelBody button, #panelBody [tabindex]", panel) || $("#panelClose");
  target?.focus({ preventScroll: true });
  return $("#panelBody");
}
export function closePanel(quiet = false) {
  if (!current) return false;
  const c = current;
  current = null;
  $("#panel").hidden = $("#veil").hidden = true;
  if (!quiet) c.back?.focus?.({ preventScroll: true });
  c.onClose?.();
  return true;
}
export const panelOpen = () => !!current;
$("#panelClose")?.addEventListener("click", () => closePanel());
$("#veil")?.addEventListener("click", () => closePanel());
// Arrow keys (and a gamepad's D-pad) move between the panel's buttons, so
// menus work with the keyboard alone (J5). Text fields and sliders keep theirs.
addEventListener("keydown", (e) => {
  if (!current || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  const f = document.activeElement;
  if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && f.type !== "radio" && f.type !== "checkbox") return;
  const items = $$("#panel button:not([disabled]), #panel a[href], #panel input[type=radio]:checked").filter((el) => el.offsetParent);
  if (!items.length) return;
  e.preventDefault();
  const i = items.indexOf(f);
  const back = e.key === "ArrowUp" || e.key === "ArrowLeft";
  const next = i < 0 ? items[back ? items.length - 1 : 0] : items[(i + (back ? -1 : 1) + items.length) % items.length];
  next.focus();
  next.scrollIntoView?.({ block: "nearest" });
});
// Keep Tab inside the open panel.
addEventListener("keydown", (e) => {
  if (!current || e.key !== "Tab") return;
  const items = $$("#panel button:not([disabled]), #panel input, #panel textarea, #panel a[href], #panel [tabindex]");
  if (!items.length) return;
  const first = items[0], last = items.at(-1);
  if (e.shiftKey && document.activeElement === first) (last.focus(), e.preventDefault());
  else if (!e.shiftKey && document.activeElement === last) (first.focus(), e.preventDefault());
});

export function setPlace(name) {
  $("#place").textContent = name || "";
}
export function setGoal(html) {
  const g = $("#goal");
  if (g.innerHTML !== html) g.innerHTML = html || "";
}
