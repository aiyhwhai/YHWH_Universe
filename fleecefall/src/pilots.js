// The eighty pilots of the 2026 gallery (numbers 21 to 100 of Fred's hundred)
// and Lowfold's Sheep Devil (number 101) in Fleecefall: the wardrobe groups,
// how each earned pilot is told to the player, every pilot's battle power
// and the ten new wild sheep's trails. Save IDs are in src/save/catalog.js,
// the rules that open each pilot in src/save/pilots.js, the looks in
// models.js (sheepLooks), and the roster with every pilot's traits in
// docs/fleecefall/pilots.md. Pure data and text, so tests/pilots.test.mjs
// checks it in Node.
import { sheep as sheepIds, starters, wildFlock } from "../../src/save/catalog.js?v=e8ffea0d21b5";
import { earnRules } from "../../src/save/pilots.js?v=874890512660";
import { games, districts, ranks, tierNames } from "./data.js?v=4c56041ea397";
import { t, N_ } from "./strings.js?v=e1ea479dd7dc";

// Wardrobe groups, in gallery order. Starters and the Wild Flock come first.
export const pilotGroups = Object.freeze(
  [
    { id: "starters", name: N_("Starters"), ids: sheepIds.slice(0, starters) },
    { id: "wild", name: N_("Wild Flock"), ids: [...wildFlock] },
    { id: "originals", name: N_("Original collection"), ids: ["rocket", "aureus", "candy", "goldgod", "frost", "bubble", "pepper", "cotton", "streak", "mochi", "blaze", "rally", "wallsheep", "lyra", "cinder", "rimewing", "weaver", "kumo", "flint", "pip"] },
    { id: "sports", name: N_("Island sports"), ids: ["mare", "toru", "slush", "solstice", "topspin", "clementine", "mint", "rose", "skippa", "gale"] },
    { id: "racing", name: N_("Racing and workshop"), ids: ["axle", "vinyl", "drift", "piston", "vesper", "wooldart", "manta", "halo", "rivet", "tachyon"] },
    { id: "heroes", name: N_("Heroes and adventurers"), ids: ["kiri", "tsubaki", "sumi", "ryoku", "lotus", "orion", "fernwick", "iona", "morel", "zephyr"] },
    { id: "candy", name: N_("Candy and music"), ids: ["taffy", "sorbet", "mac", "truffle", "boba", "pogo", "tempo", "riff", "aria", "tambor"] },
    { id: "islanders", name: N_("Islanders and cosmic legends"), ids: ["postie", "brine", "azulejo", "kepler", "orbit", "urze", "bram", "saffron", "onyx", "astral"] },
    // The city under the islands has one pilot so far: its villain, once caught.
    // Lowfold is a place name, the same in every language.
    { id: "lowfold", name: "Lowfold", ids: ["devil"] },
  ].map((g) => Object.freeze({ ...g, ids: Object.freeze(g.ids) })),
);

// The events an earn rule names, as the play menu calls them. That list
// (play-events.js) loads only when a game opens, so the names are written
// here too, and tests/pilots.test.mjs keeps the two in step.
const eventNames = Object.freeze({ "lowfold/devils-due": "Devil's Due" });

/** How a locked pilot is earned, in the player's language ("" when it is not earned). */
export function earnText(id) {
  if (wildFlock.includes(id)) return t("Catch in Wild Flock");
  const r = earnRules[id];
  if (!r) return "";
  if (r.game) return t("{tier} medal in {game}", { tier: tierNames[r.tier], game: games[r.game].name });
  // One event of a game, by its medal id: "Bronze medal in Devil's Due, Lowfold".
  if (r.event) return t("{tier} medal in {game}", { tier: tierNames[r.tier], game: eventNames[r.event] + ", " + games[r.event.split("/")[0]].name });
  if (r.district) return t("{district} district, {rank} rank", { district: districts[r.district].name, rank: ranks[r.tier].name });
  if (r.stage !== undefined) return t("Island stage {stage}", { stage: r.stage + 1 });
  if (r.flag === "first-launch") return t("Your first launch");
  if (r.aureus) return t("Aureus shapes your island");
  if (r.goldInEvery) return t("Gold in every district");
  if (r.car) return t("A second street car");
  if (r.rocketPart) return t("Buy a part for your rocket");
  if (r.part) return t("A vehicle part at rank {n}", { n: r.part });
  return "";
}

// Battle powers of the eighty and of Sheep Devil, for Wild Flock and Flock
// Duel: element (0 Spark, 1 Mist, 2 Bloom), move and effect (the classic
// effects in src/wild.js). The first twenty keep the classic table.
export const powers = Object.freeze({
  rocket: [0, "Launch Countdown", "burst"],
  aureus: [0, "Sovereign Sun", "shield"],
  candy: [2, "Sugar Rush", "echo"],
  goldgod: [0, "Golden Hour", "burst"],
  frost: [1, "Powder Carve", "slow"],
  bubble: [1, "Bubble Float", "shield"],
  pepper: [0, "Redline", "burst"],
  cotton: [1, "Slipstream Loop", "echo"],
  streak: [0, "Rainbow Streak", "stun"],
  mochi: [2, "Gum Pop", "stun"],
  blaze: [0, "Wake Burner", "burst"],
  rally: [2, "Baseline Rally", "drain"],
  wallsheep: [0, "Bull Run", "echo"],
  lyra: [1, "Lantern Ballad", "echo"],
  cinder: [0, "Ember Palm", "burst"],
  rimewing: [1, "Aurora Wing", "slow"],
  weaver: [1, "Starloom", "stun"],
  kumo: [1, "Cloud Step", "stun"],
  flint: [2, "Long Haul", "shield"],
  pip: [2, "Brave Bleat", "drain"],
  mare: [2, "Hibiscus Wave", "slow"],
  toru: [1, "Tube Ride", "drain"],
  slush: [1, "Rail Grind", "slow"],
  solstice: [1, "Midnight Spin", "echo"],
  topspin: [2, "Topspin Lob", "stun"],
  clementine: [0, "Clay Slide", "burst"],
  mint: [2, "Cool Break", "drain"],
  rose: [2, "Rose Spin", "echo"],
  skippa: [0, "Kickflip", "stun"],
  gale: [1, "Downhill Gale", "slow"],
  axle: [2, "Torque Wrench", "shield"],
  vinyl: [2, "Holo Wrap", "echo"],
  drift: [0, "Handbrake Turn", "slow"],
  piston: [2, "Mud Slinger", "slow"],
  vesper: [0, "Victory Lap", "burst"],
  wooldart: [0, "Afterburner", "burst"],
  manta: [1, "Wingsuit Dive", "stun"],
  halo: [1, "Halo Ring", "shield"],
  rivet: [0, "Spot Weld", "stun"],
  tachyon: [0, "Lightspeed", "burst"],
  sporeling: [2, "Spore Puff", "drain"],
  puddle: [1, "Drizzle", "slow"],
  bramble: [2, "Pinecone Roll", "shield"],
  gloam: [1, "Moth Glow", "stun"],
  dune: [0, "Sandstorm", "slow"],
  nori: [1, "Tide Hug", "drain"],
  opaline: [1, "Pearl Shine", "shield"],
  cumulus: [1, "Gust", "slow"],
  crackle: [0, "Hatchling Roar", "burst"],
  flicker: [0, "Firefly Trail", "echo"],
  kiri: [1, "Mist Veil", "shield"],
  tsubaki: [2, "Camellia Fan", "echo"],
  sumi: [1, "Ink Stroke", "stun"],
  ryoku: [2, "Jade Kick", "burst"],
  lotus: [2, "Calm Bloom", "drain"],
  orion: [0, "Galaxy Fist", "burst"],
  fernwick: [2, "Trailblazer", "echo"],
  iona: [1, "Lily Guard", "shield"],
  morel: [1, "Page Turner", "echo"],
  zephyr: [1, "Leaf Glide", "slow"],
  taffy: [2, "Taffy Stretch", "slow"],
  sorbet: [1, "Brain Freeze", "stun"],
  mac: [2, "Macaron Bounce", "echo"],
  truffle: [2, "Ganache Swirl", "drain"],
  boba: [1, "Pearl Pop", "stun"],
  pogo: [0, "Pogo Bounce", "stun"],
  tempo: [0, "Bass Drop", "stun"],
  riff: [0, "Power Chord", "burst"],
  aria: [1, "High Note", "echo"],
  tambor: [0, "Drumroll", "stun"],
  postie: [1, "Special Delivery", "echo"],
  brine: [1, "Broadside", "burst"],
  azulejo: [2, "Fado", "echo"],
  kepler: [1, "Star Chart", "echo"],
  orbit: [0, "Magnet Pull", "drain"],
  urze: [2, "Heather Hill", "shield"],
  bram: [2, "Four Horns", "stun"],
  saffron: [2, "Spring Leap", "burst"],
  onyx: [0, "Obsidian Charge", "burst"],
  astral: [1, "Galaxy Crown", "shield"],
  devil: [0, "Small Print", "drain"],
});

// The ten new wild sheep live on two longer trails after Star Harbour, five
// each (play-events.js): Fernlight Hollow (levels 6 to 7) and Tidewind Cove
// (levels 7 to 8). Level sets health (52 + 9 a level) and how hard they hit,
// as for the first twelve; stats are the classic pilot traits (Speed,
// Accuracy, Life, Tennis, Boost, Jump), kept so each has the classic shape.
export const wildLevels = Object.freeze({
  sporeling: [6, [6, 5, 5, 6, 5, 6]],
  bramble: [6, [7, 4, 5, 5, 6, 6]],
  gloam: [7, [5, 6, 6, 6, 5, 6]],
  flicker: [7, [5, 7, 6, 5, 6, 5]],
  crackle: [7, [7, 6, 5, 6, 6, 5]],
  puddle: [7, [6, 5, 6, 6, 6, 5]],
  dune: [7, [6, 6, 6, 5, 6, 6]],
  nori: [8, [7, 5, 6, 6, 6, 6]],
  opaline: [8, [6, 6, 6, 7, 6, 5]],
  cumulus: [8, [6, 7, 6, 6, 6, 6]],
});
