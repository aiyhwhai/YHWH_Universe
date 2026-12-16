// J10: the parts of photo mode that need no browser: filters, frames, lenses,
// the colour-matrix fallback for filters and photo file names. photo.js uses
// them; tests/fleecefall.test.mjs checks them in Node.
import { N_ } from "./strings.js?v=d19f788c1270";

// Filters as CSS filter lists: shown live on the canvas and applied to the
// photo. Browsers without canvas filters (older Safari) get the same result
// from the colour matrices of the Filter Effects spec, in `matrix` below.
export const filters = Object.freeze([
  ["none", N_("No filter"), ""],
  ["warm", N_("Golden hour"), "sepia(0.25) saturate(1.25) brightness(1.04)"],
  ["dream", N_("Candy dream"), "saturate(1.45) hue-rotate(-12deg) brightness(1.08) contrast(0.92)"],
  ["mono", N_("Black and white"), "grayscale(1) contrast(1.12)"],
  ["night", N_("Moonlight"), "saturate(0.7) hue-rotate(18deg) brightness(0.86) contrast(1.15)"],
  ["retro", N_("Old postcard"), "sepia(0.65) contrast(0.9) brightness(1.05)"],
]);
export const frames = Object.freeze([
  ["none", N_("No frame")],
  ["postcard", N_("Postcard")],
  ["polaroid", N_("Instant photo")],
  ["cinema", N_("Cinema bars")],
]);
export const lenses = Object.freeze([
  [55, N_("Normal lens")],
  [80, N_("Wide lens")],
  [30, N_("Close-up lens")],
]);

// Colour matrices (Filter Effects Module Level 1, section 15.7) for the
// filter functions used above. 3x3 on RGB plus an offset, in linear 0..1.
function fnMatrix(name, v) {
  const id = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  if (name === "grayscale" || name === "sepia" || name === "saturate") {
    if (name === "saturate") {
      const s = v;
      return [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
    }
    const a = 1 - Math.min(1, v);
    if (name === "grayscale")
      return [0.2126 + 0.7874 * a, 0.7152 - 0.7152 * a, 0.0722 - 0.0722 * a, 0.2126 - 0.2126 * a, 0.7152 + 0.2848 * a, 0.0722 - 0.0722 * a, 0.2126 - 0.2126 * a, 0.7152 - 0.7152 * a, 0.0722 + 0.9278 * a];
    return [0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a, 0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a, 0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a];
  }
  if (name === "hue-rotate") {
    const r = (v * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072];
  }
  return id;
}
// A filter list as steps: each is a matrix with an offset, applied in order.
export function filterSteps(css) {
  const steps = [];
  for (const [, name, raw] of css.matchAll(/([a-z-]+)\(([-\d.]+)(?:deg)?\)/g)) {
    const v = parseFloat(raw);
    if (name === "brightness") steps.push({ m: [v, 0, 0, 0, v, 0, 0, 0, v], o: 0 });
    else if (name === "contrast") steps.push({ m: [v, 0, 0, 0, v, 0, 0, 0, v], o: 0.5 - 0.5 * v });
    else steps.push({ m: fnMatrix(name, v), o: 0 });
  }
  return steps;
}
export function applySteps(data, steps) {
  const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    for (const { m, o } of steps) {
      const R = clamp(m[0] * r + m[1] * g + m[2] * b + o), G = clamp(m[3] * r + m[4] * g + m[5] * b + o), B = clamp(m[6] * r + m[7] * g + m[8] * b + o);
      r = R;
      g = G;
      b = B;
    }
    data[i] = r * 255;
    data[i + 1] = g * 255;
    data[i + 2] = b * 255;
  }
  return data;
}
// A file name a person can find again: fleecefall-home-2026-12-16-1032.png
export function photoName(place, when = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  const slug = String(place || "island").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "island";
  return `fleecefall-${slug}-${when.getFullYear()}-${p(when.getMonth() + 1)}-${p(when.getDate())}-${p(when.getHours())}${p(when.getMinutes())}.png`;
}

