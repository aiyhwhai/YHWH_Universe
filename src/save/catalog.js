// Stable IDs for save schema v2. These strings are written into player saves,
// so they are append-only: rename the display text, never the ID.
// Display names live elsewhere (J7); nothing here is shown to a player.

export const sheep = Object.freeze([
  // The eight starters are always available.
  "god",
  "party",
  "crazy",
  "coat",
  "astro",
  "lab",
  "sunny",
  "club",
  // The twelve Wild Flock sheep join the wardrobe once caught.
  "bonbon",
  "sleet",
  "berry",
  "quartz",
  "kip",
  "flare",
  "buzz",
  "bat",
  "lune",
  "storm",
  "coral",
  "nova",
]);
export const starters = 8;

// key, class. Street cars and orbit ships keep separate active slots.
export const vehicles = Object.freeze([
  ["merino", "street"],
  ["puff", "street"],
  ["ram", "street"],
  ["curl", "street"],
  ["sol", "street"],
  ["crown", "street"],
  ["skip", "orbit"],
  ["dart", "orbit"],
  ["manta", "orbit"],
  ["comet", "orbit"],
  ["halo", "orbit"],
]);
export const freeVehicles = Object.freeze({ street: "merino", orbit: "skip" });
// Options per look row (finish, graphics, aero, wing, wheels, ride, glow, glass, lamps).
export const lookSizes = Object.freeze([3, 4, 3, 4, 4, 3, 3, 3, 4]);
export const lookDefaults = Object.freeze([0, 1, 1, 2, 0, 1, 1, 0, 0]);
export const vehicleParts = 6;
export const vehicleSliders = 6;

// The five districts on the star map and their three games each.
// WallSheep is an opt-in district with no medals, so it is not listed.
export const districts = Object.freeze({
  speed: ["fleece-speed", "rocket-circuit", "ring-rally"],
  sport: ["cloud-court", "sunbreak-surf", "snowboard-downhill"],
  sky: ["comet-wing", "sky-mail", "comet-chase"],
  story: ["lyras-lantern", "comet-capers", "wild-flock"],
  moonpool: ["snooker", "snooker-practice", "trick-shots"],
});
export const games = Object.freeze(Object.values(districts).flat());

export const tiers = Object.freeze(["none", "bronze", "silver", "gold"]);

export const trails = Object.freeze(["strawberry", "mint", "sunshine"]);

export const aureusLook = Object.freeze({
  sky: ["cosmic", "sunrise", "sunset", "midnight", "aurora", "ocean", "rose"],
  weather: ["clear", "snow", "petals", "meteors", "fireflies", "rain"],
  garden: ["none", "crystals", "flowers", "trees", "lanterns"],
  landmark: ["none", "palace", "temple", "beacons"],
  arch: ["none", "rainbow", "gold", "ice"],
});

export const languages = Object.freeze(["en", "pt-PT"]);

// Island set pieces (C5, F3) and their Wool price, one of each per purchase.
// Prices follow the F1 draft bands: small 2,500 to 10,000, medium 15,000 to
// 40,000, landmark 75,000 to 250,000. Names and shapes live in
// fleecefall/src/data.js; the Wool ledger sells them as piece/<id>/<n>.
export const islandPieces = Object.freeze({
  "puff-bush": 2500,
  "candy-tree": 4000,
  "pine": 4500,
  "flower-bed": 3000,
  "mushroom": 3500,
  "boulder": 2500,
  "crystal": 7500,
  "lamp": 3000,
  "bench": 4000,
  "fence": 2500,
  "flag": 5000,
  "lantern-line": 9000,
  "wool-bale": 3500,
  "trampoline": 15000,
  "fountain": 25000,
  "telescope": 18000,
  "hammock": 16000,
  "cottage": 30000,
  "windmill": 40000,
  "tower": 35000,
  "arch": 20000,
  "loom-beacon": 75000,
  "golden-ram": 150000,
  "observatory": 250000,
  "checker-arch": 12000,
  "tennis-net": 12000,
  "ring-gate": 12000,
  "lantern-tree": 12000,
  "moon-lamp": 12000,
  "volcano-fountain": 60000,
  "cloud-podium": 60000,
  "comet-statue": 60000,
  "lyra-lamp": 60000,
  "pool-trophy": 60000,
});
