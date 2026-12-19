// Universes: four art directions of the one game. The save, Wool, medals,
// accounts, rules and server are shared; a universe changes only how the world
// looks: its models (each pack replaces the same stable model names), lights,
// sky, materials, screen finish, effects and interface skin.
//
// The RocketSheep is the game as it was built and loads nothing extra. The
// other three are art packs in fleecefall/universes/<id>/, loaded on start
// with import() so a player only downloads the universe they are in.
//
// The choice is a device setting, kept under its own storage key (like the
// graphics setting, it is never uploaded): `?universe=<id>` picks one for a
// visit and remembers it.
import { N_ } from "./strings.js?v=410b006c0d88";

export const UNIVERSE_KEY = "fleecefall.universe";

export const universes = Object.freeze([
  Object.freeze({
    id: "rocketsheep",
    name: "The RocketSheep",
    style: N_("The original"),
    blurb: N_("Glossy candy colours, soft light and the cast as you first met them."),
    card: "../assets/fleecefall/universes/cards/rocketsheep.webp",
  }),
  Object.freeze({
    id: "cartoonsheep",
    name: "CartoonSheep",
    style: N_("Cel-shaded cartoon"),
    blurb: N_("Bold outlines, flat bright colour and bouncy chibi sheep, like a Saturday-morning cartoon."),
    card: "../assets/fleecefall/universes/cards/cartoonsheep.webp",
    load: () => import("../universes/cartoonsheep/look.js?v=ba95953c5470"),
  }),
  Object.freeze({
    id: "hand-of-yhwh",
    name: "Hand of YHWH",
    style: N_("Hand-drawn anime"),
    blurb: N_("Bold ink lines, flat cel colour and halftone dots, with speed lines when you fly. An anime drawn by hand on a comic page."),
    card: "../assets/fleecefall/universes/cards/hand-of-yhwh.webp",
    load: () => import("../universes/hand-of-yhwh/look.js?v=e302ed820092"),
  }),
  Object.freeze({
    id: "real-sheep",
    name: "The Real Sheep",
    style: N_("Realistic 3D"),
    blurb: N_("Real fleece, real light and brushed metal, like a nature film shot on a floating island."),
    card: "../assets/fleecefall/universes/cards/real-sheep.webp",
    load: () => import("../universes/real-sheep/look.js?v=97bb500d43e5"),
  }),
]);

export const universeById = (id) => universes.find((u) => u.id === id) || universes[0];

/** The universe for this visit: ?universe= wins (and is remembered), then the
 * device's choice, then The RocketSheep. */
export function chosenUniverse(params, storage) {
  const asked = params?.get?.("universe");
  if (asked && universes.some((u) => u.id === asked)) {
    try {
      storage?.setItem(UNIVERSE_KEY, asked);
    } catch {}
    return asked;
  }
  let kept = null;
  try {
    kept = storage?.getItem(UNIVERSE_KEY);
  } catch {}
  return universes.some((u) => u.id === kept) ? kept : "rocketsheep";
}

export function chooseUniverse(id, storage) {
  if (!universes.some((u) => u.id === id)) return false;
  try {
    storage?.setItem(UNIVERSE_KEY, id);
    return true;
  } catch {
    return false;
  }
}

/** Load a universe's look. Resolves to null for The RocketSheep, or when a
 * pack fails to load (the game then plays in The RocketSheep's look rather
 * than not at all). */
export async function loadLook(id, ctx) {
  const u = universeById(id);
  if (!u.load) return null;
  try {
    const m = await u.load();
    return await m.createLook({ ...ctx, universe: u });
  } catch (e) {
    console.warn("Fleecefall universe kept as The RocketSheep", id, e);
    return null;
  }
}
