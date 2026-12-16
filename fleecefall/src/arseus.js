// Arseus-de-YHWH, the god who lives in the clouds above the sky islands
// (docs/fleecefall/arseus.md). Two powers, kept apart on purpose:
//
// 1. Wishes. A player whose signed-in Phantom wallet holds at least
//    1,000,000 $YHWH can ask him to reshape their own sky, weather, gardens,
//    architecture and arches. That is the `aureus` operation on the Live Flock
//    service (live-flock/worker/accounts.js and gate.js): the server checks the
//    session, the wallet binding and the confirmed balance on every request and
//    only accepts the five allowlisted fields. Nothing here can widen it.
//
// 2. Decrees. Changes to the shared world are written into the log below by a
//    reviewed pull request, and only then reach every player. The game itself
//    holds no repository access, so nothing a player types can become a decree.
//
// The log is append-only: a decree is never edited or removed, a later one
// supersedes it. tests/arseus.test.mjs fails a change that rewrites or drops
// any decree already on main, so no earlier version of the world is erased.

export const ARSEUS = "Arseus-de-YHWH";

// What a decree may change, and to what. A decree naming anything else is
// ignored whole, so a mistyped field can't half-apply.
export const decreeFields = Object.freeze({
  halo: Object.freeze(["gold", "dawn", "rose", "ice", "violet"]),
  aura: Object.freeze(["calm", "sunburst", "starfall", "rainbow"]),
  clouds: Object.freeze(["light", "full", "storm"]),
});
export const haloColors = Object.freeze({ gold: "#ffd24a", dawn: "#ff9f5a", rose: "#ff7fb6", ice: "#8fe6ff", violet: "#b48cff" });
export const defaults = Object.freeze({ halo: "gold", aura: "calm", clouds: "full" });

export const decrees = Object.freeze([
  {
    id: 1,
    date: "2026-12-16",
    asked: "Fred: a god in the clouds above the sky islands, inspired by GodSheep, who changes the world when he is asked.",
    set: { halo: "gold", aura: "sunburst", clouds: "full" },
    says: {
      en: "I am Arseus-de-YHWH. I watch from the clouds above your islands. Ask, and the sky will listen.",
      "pt-PT": "Sou Arseus-de-YHWH. Vigio das nuvens por cima das vossas ilhas. Pede, e o céu ouvirá.",
    },
  },
]);

const day = /^\d{4}-\d{2}-\d{2}$/;
const text = (s) => typeof s === "string" && s.length > 0 && s.length <= 280 && !/[\u0000-\u001f‪-‮⁦-⁩]/.test(s);

/** A decree the game will apply: known fields, allowed values, short plain text. */
export function validDecree(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return false;
  if (!Number.isSafeInteger(d.id) || d.id < 1 || !day.test(d.date) || !text(d.asked)) return false;
  if (!d.says || typeof d.says !== "object" || !text(d.says.en)) return false;
  for (const [k, v] of Object.entries(d.says)) if (!["en", "pt-PT"].includes(k) || !text(v)) return false;
  const set = d.set ?? {};
  if (typeof set !== "object" || Array.isArray(set)) return false;
  return Object.entries(set).every(([k, v]) => Object.hasOwn(decreeFields, k) && decreeFields[k].includes(v));
}

/** The world as the decrees leave it: every valid decree applied in id order. */
export function currentDecree(list = decrees) {
  const state = { ...defaults };
  let last = null;
  for (const d of [...list].filter(validDecree).sort((a, b) => a.id - b.id)) {
    Object.assign(state, d.set || {});
    last = d;
  }
  return { ...state, last };
}

/** What he says, in the player's language when the decree has it. */
export const saying = (d, lang = "en") => (d ? d.says[lang] || d.says.en : "");
