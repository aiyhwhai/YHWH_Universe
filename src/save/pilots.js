// Which pilots a save can fly (2026 gallery). The eight starters always; a
// Wild Flock sheep once it is caught; every other pilot once its rule below
// is met. The rules read only the save, so the game, its cloud copy and the
// Live Flock server agree, and no list of earned pilots is stored: a pilot
// opens the moment its medal, rank or milestone is in the save, and stays
// open because every rule reads something that only ever grows (medal tiers,
// island stage, owned parts and cars, set-once flags). Names, looks and how each rule
// is told to the player live in fleecefall/src/pilots.js.
import { sheep, starters, wildFlock, districts, vehicles, freeVehicles } from "./catalog.js?v=e8ffea0d21b5";

// What opens each earned pilot:
//   { flag }              a save flag: "first-launch" (the first trip to the
//                         star map from the launch pad)
//   { game, tier }        a medal of that tier or better in one game
//                         (1 bronze, 2 silver, 3 gold)
//   { event, tier }       a medal of that tier or better in one event, named
//                         by its medal id ("lowfold/devils-due")
//   { district, tier }    a district rank: 1 Bronze, 2 Silver, 3 Gold, from
//                         the best medal of each of its games (rankPoints).
//                         WallSheep opens with Moonpool's Bronze rank, not by
//                         opening the market district: that stays a free
//                         choice with no reward attached.
//   { stage }             the island grown to this stage (0 to 9) or more
//   { aureus: true }      Aureus has shaped the island: the 1,000,000 $YHWH gate
//   { goldInEvery: "district" }  a gold medal in every district
//   { car: true }         a street car besides the free one
//   { rocketPart: true }  a rocket part bought in the shop
//   { part: 3 }           any vehicle part at rank 3
export const earnRules = Object.freeze({
  rocket: { flag: "first-launch" },
  aureus: { aureus: true },
  candy: { stage: 4 },
  goldgod: { goldInEvery: "district" },
  frost: { game: "snowboard-downhill", tier: 2 },
  bubble: { game: "trick-shots", tier: 2 },
  pepper: { game: "fleece-speed", tier: 2 },
  cotton: { game: "comet-wing", tier: 2 },
  streak: { game: "ring-rally", tier: 2 },
  mochi: { game: "rocket-circuit", tier: 2 },
  blaze: { game: "sunbreak-surf", tier: 2 },
  rally: { game: "cloud-court", tier: 2 },
  wallsheep: { district: "moonpool", tier: 1 },
  lyra: { game: "lyras-lantern", tier: 2 },
  cinder: { game: "snooker", tier: 2 },
  rimewing: { game: "comet-chase", tier: 2 },
  weaver: { game: "comet-capers", tier: 2 },
  kumo: { game: "wild-flock", tier: 2 },
  flint: { game: "sky-mail", tier: 2 },
  pip: { stage: 1 },
  mare: { game: "sunbreak-surf", tier: 1 },
  toru: { game: "sunbreak-surf", tier: 3 },
  slush: { game: "snowboard-downhill", tier: 1 },
  solstice: { game: "snowboard-downhill", tier: 3 },
  topspin: { game: "cloud-court", tier: 1 },
  clementine: { game: "cloud-court", tier: 3 },
  mint: { game: "snooker", tier: 1 },
  rose: { game: "snooker", tier: 3 },
  skippa: { district: "sport", tier: 2 },
  gale: { district: "sport", tier: 3 },
  axle: { car: true },
  vinyl: { rocketPart: true },
  drift: { game: "fleece-speed", tier: 1 },
  piston: { game: "rocket-circuit", tier: 1 },
  vesper: { game: "fleece-speed", tier: 3 },
  wooldart: { game: "rocket-circuit", tier: 3 },
  manta: { game: "comet-wing", tier: 3 },
  halo: { game: "sky-mail", tier: 1 },
  rivet: { part: 3 },
  tachyon: { game: "ring-rally", tier: 3 },
  kiri: { game: "wild-flock", tier: 1 },
  tsubaki: { district: "story", tier: 2 },
  sumi: { game: "comet-capers", tier: 1 },
  ryoku: { game: "wild-flock", tier: 3 },
  lotus: { stage: 7 },
  orion: { game: "comet-chase", tier: 3 },
  fernwick: { game: "lyras-lantern", tier: 1 },
  iona: { game: "comet-capers", tier: 3 },
  morel: { game: "lyras-lantern", tier: 3 },
  zephyr: { game: "comet-wing", tier: 1 },
  taffy: { district: "speed", tier: 1 },
  sorbet: { district: "sport", tier: 1 },
  mac: { district: "sky", tier: 1 },
  truffle: { district: "story", tier: 1 },
  boba: { game: "trick-shots", tier: 1 },
  pogo: { district: "speed", tier: 2 },
  tempo: { district: "sky", tier: 2 },
  riff: { district: "speed", tier: 3 },
  aria: { district: "story", tier: 3 },
  tambor: { district: "sky", tier: 3 },
  postie: { game: "sky-mail", tier: 3 },
  brine: { game: "trick-shots", tier: 3 },
  azulejo: { stage: 6 },
  kepler: { game: "comet-chase", tier: 1 },
  orbit: { game: "ring-rally", tier: 1 },
  urze: { stage: 2 },
  bram: { stage: 5 },
  saffron: { stage: 3 },
  onyx: { stage: 8 },
  astral: { stage: 9 },
  // Sheep Devil joins the flock once he has been caught in Devil's Due.
  devil: { event: "lowfold/devils-due", tier: 1 },
});

// Medal points a district rank needs: the same bands as the trophy shelf
// (fleecefall/src/data.js, ranks).
export const rankPoints = Object.freeze([0, 3, 6, 9]);

// The best medal tier held in one game, across its events.
const tierIn = (save, game) =>
  Object.entries(save.medals).reduce((best, [id, m]) => (id.startsWith(game + "/") ? Math.max(best, m.tier) : best), 0);

/** A district's rank (0 Rookie to 3 Gold) from its games' best medals. */
export function districtTier(save, district) {
  const points = districts[district].reduce((n, game) => n + tierIn(save, game), 0);
  return rankPoints.reduce((r, need, i) => (points >= need ? i : r), 0);
}

const street = new Set(vehicles.filter(([, kind]) => kind === "street").map(([key]) => key));

/** True when a save meets one earn rule. */
export function met(save, rule) {
  if (!rule) return false;
  if (rule.flag) return save.flags.includes(rule.flag);
  if (rule.game) return tierIn(save, rule.game) >= rule.tier;
  if (rule.event) return (save.medals[rule.event]?.tier | 0) >= rule.tier;
  if (rule.district) return districtTier(save, rule.district) >= rule.tier;
  if (rule.stage !== undefined) return save.island.stage >= rule.stage;
  if (rule.aureus) return !!save.island.aureus;
  if (rule.goldInEvery) return Object.values(districts).every((games) => games.some((g) => tierIn(save, g) >= 3));
  if (rule.car) return Object.keys(save.garage.vehicles).some((k) => street.has(k) && k !== freeVehicles.street);
  if (rule.rocketPart) return save.rocket.owned.length > 0;
  if (rule.part) return Object.values(save.garage.vehicles).some((v) => v.rank.some((r) => r >= rule.part));
  return false;
}

/** Whether a save can fly a pilot. */
export function canFly(save, id) {
  const i = sheep.indexOf(id);
  if (i < 0) return false;
  if (i < starters) return true;
  if (wildFlock.includes(id)) return save.pilot.flock.includes(id);
  return met(save, earnRules[id]);
}

/** Every pilot a save can fly, in catalog order. */
export const flyable = (save) => sheep.filter((id) => canFly(save, id));
