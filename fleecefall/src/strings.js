// RocketSheep Fleecefall: display text (J7) and languages (J8).
//
// English is the source language and the key: every piece of display text is
// written in English where it is used, wrapped in t(). Other languages are
// dictionaries from that English to the translation, in ./strings/. A string
// a dictionary lacks falls back to English, so a missing line never breaks
// the game; tests/fleecefall.test.mjs fails on any that are missing.
//
// Slots such as {n} or {name} are filled after translating, so a translation
// can move them around the sentence.
import ptPT from "./strings/pt-PT.js?v=d4ef5ab94ada";

export const languages = Object.freeze([
  ["en", "English"],
  ["pt-PT", "Português (Portugal)"],
]);
const dictionaries = { "pt-PT": ptPT };
let current = "en";
let dict = null;

// The language a new player gets: the browser's first language we have.
// Any Portuguese browser gets European Portuguese, the one we translate.
export function detectLanguage(list = globalThis.navigator?.languages || [globalThis.navigator?.language || "en"]) {
  for (const l of list) {
    const code = String(l || "").toLowerCase();
    if (code.startsWith("pt")) return "pt-PT";
    if (code.startsWith("en")) return "en";
  }
  return "en";
}

export function setLanguage(code) {
  current = dictionaries[code] ? code : "en";
  dict = dictionaries[current] || null;
  if (globalThis.document) document.documentElement.lang = current;
  return current;
}
export const language = () => current;

export function t(en, vars) {
  let s = (dict && dict[en]) || en;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}

// Numbers in the reader's language: 12,500 in English, 12 500 in Portuguese.
export const fmt = (n) => Math.round(n).toLocaleString(current === "en" ? "en-GB" : current);

// Static text in index.html: data-t holds the English text of an element,
// data-t-label its aria-label. Called on start and on a language change.
export function translatePage(root = globalThis.document) {
  if (!root) return;
  for (const el of root.querySelectorAll("[data-t]")) el.innerHTML = t(el.dataset.t);
  for (const el of root.querySelectorAll("[data-t-label]")) el.setAttribute("aria-label", t(el.dataset.tLabel));
}

// Data tables keep their English and translate when read: a field defined
// this way reads as t(english) in the current language.
export function localise(obj, ...fields) {
  for (const f of fields) {
    if (typeof obj[f] !== "string") continue;
    const en = obj[f];
    Object.defineProperty(obj, f, { get: () => t(en), enumerable: true, configurable: false });
  }
  return obj;
}

// Marks English text that is translated later, where it is shown (gettext's
// N_). Tables of messages use it so the string check can find them.
export const N_ = (en) => en;
