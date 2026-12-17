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
  // Eighty more from the 2026 gallery (numbers 21 to 100). The ten in the
  // Wild Flock group are caught like the first twelve; the others are earned
  // by playing (src/save/pilots.js).
  // Original collection.
  "rocket", "aureus", "candy", "goldgod", "frost",
  "bubble", "pepper", "cotton", "streak", "mochi",
  "blaze", "rally", "wallsheep", "lyra", "cinder",
  "rimewing", "weaver", "kumo", "flint", "pip",
  // Island sports.
  "mare", "toru", "slush", "solstice", "topspin",
  "clementine", "mint", "rose", "skippa", "gale",
  // Racing & workshop.
  "axle", "vinyl", "drift", "piston", "vesper",
  "wooldart", "manta", "halo", "rivet", "tachyon",
  // Wild Flock.
  "sporeling", "puddle", "bramble", "gloam", "dune",
  "nori", "opaline", "cumulus", "crackle", "flicker",
  // Heroes & adventurers.
  "kiri", "tsubaki", "sumi", "ryoku", "lotus",
  "orion", "fernwick", "iona", "morel", "zephyr",
  // Candy & music.
  "taffy", "sorbet", "mac", "truffle", "boba",
  "pogo", "tempo", "riff", "aria", "tambor",
  // Islanders & cosmic legends.
  "postie", "brine", "azulejo", "kepler", "orbit",
  "urze", "bram", "saffron", "onyx", "astral",
  // Lowfold (number 101): the villain of The Wool Run, who joins the flock
  // once his due is paid (a medal in Devil's Due).
  "devil",
]);
export const starters = 8;
// The Wild Flock: wild sheep caught in Wild Flock, then worn as pilots.
export const wildFlock = Object.freeze([
  "bonbon", "sleet", "berry", "quartz", "kip", "flare", "buzz", "bat", "lune", "storm", "coral", "nova",
  "sporeling", "puddle", "bramble", "gloam", "dune", "nori", "opaline", "cumulus", "crackle", "flicker",
]);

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
// Games that belong to no district: Lowfold, the city at ground level under
// the islands (docs/fleecefall/lowfold.md). They pay Wool and keep medals like
// any game, but count towards no district rank, cup or district goal.
export const ground = Object.freeze(["lowfold"]);
export const games = Object.freeze([...Object.values(districts).flat(), ...ground]);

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
// 40,000, landmark 120,000 to 500,000 (doubled after the F7 playtest). Names and shapes live in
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
  "loom-beacon": 150000,
  "golden-ram": 300000,
  "observatory": 500000,
  "checker-arch": 12000,
  "tennis-net": 12000,
  "ring-gate": 12000,
  "lantern-tree": 12000,
  "moon-lamp": 12000,
  "volcano-fountain": 120000,
  "cloud-podium": 120000,
  "comet-statue": 120000,
  "lyra-lamp": 120000,
  "pool-trophy": 120000,
});

// Rocket parts (F4), by slot. The first entry of hull, wings and engine is the
// free "starter" part every rocket has; the three trails the classic game gave
// away stay free. Prices are the F7 draft (docs/save/shop.md): small
// cosmetics 4,000 to 12,000 Wool, mid 15,000 to 45,000, showpieces 120,000 to
// 240,000 (doubled after the F7 playtest). The Wool ledger sells them as rocket/<slot>/<id>.
export const rocketParts = Object.freeze({
  hull: Object.freeze({
    starter: 0,
    "candy-stripe": 8000,
    chrome: 20000,
    moonstone: 45000,
    golden: 240000,
  }),
  wings: Object.freeze({
    starter: 0,
    fins: 6000,
    delta: 15000,
    swept: 30000,
    "halo-ring": 180000,
  }),
  engine: Object.freeze({
    starter: 0,
    twin: 10000,
    ion: 25000,
    nova: 120000,
  }),
  trail: Object.freeze({
    strawberry: 0,
    mint: 0,
    sunshine: 0,
    rainbow: 12000,
    comet: 18000,
    stardust: 25000,
    aurora: 40000,
  }),
});

// Pilot outfits (C7, F9), by slot. Every slot starts empty (the sheep's own
// look). The ledger sells them as outfit/<slot>/<id>.
export const outfits = Object.freeze({
  wool: Object.freeze({
    "cotton-candy": 5000,
    "mint-cloud": 5000,
    sunset: 12000,
    midnight: 12000,
    galaxy: 40000,
  }),
  face: Object.freeze({
    "star-shades": 4000,
    "heart-glasses": 6000,
    monocle: 6000,
    visor: 9000,
  }),
  helmet: Object.freeze({
    cap: 5000,
    "flower-crown": 8000,
    "space-bubble": 20000,
    halo: 50000,
    crown: 150000,
  }),
  suit: Object.freeze({
    scarf: 4000,
    "racing-suit": 15000,
    "space-suit": 25000,
    cape: 30000,
  }),
});

// Pilot gear (F9) from the classic store and workshop, with stable IDs in the
// classic game's order (index i of src/progression.js `gear` is gearIds[i]).
// Store items cost their old credits at 1,000 Wool each; crafted items cost
// their old recipe at `MATERIAL_WOOL` a unit (F10, the forge). Every item has
// three ranks: rank 1 buys or forges it, ranks 2 and 3 are forge upgrades.
// The ledger sells them as gear/<id>/<rank>.
export const MATERIAL_WOOL = 4000;
export const gearIds = Object.freeze([
  "comet-runners",
  "sunbeam-strings",
  "cloud-armour",
  "stardust-skates",
  "nova-regulator",
  "orbit-suit",
  "meteor-racket",
  "glacier-snowboard",
  "lagoon-surfboard",
  "petal-bells",
  "halo-shield",
  "rally-racket",
  "storm-fins",
  "jump-springs",
  "glider-snowboard",
  "foam-surfboard",
]);
// id: [slot, how it is made, rank 1 price]. "store" items are bought; "forge"
// items are made at the forge. Upgrades cost (2r - 1) material units for rank
// r, as the classic workshop's r wool + (r - 1) ore did.
export const gear = Object.freeze({
  "comet-runners": ["boots", "store", 25000],
  "sunbeam-strings": ["tool", "store", 35000],
  "cloud-armour": ["suit", "store", 40000],
  "stardust-skates": ["boots", "forge", 12000],
  "nova-regulator": ["tool", "forge", 16000],
  "orbit-suit": ["suit", "forge", 28000],
  "meteor-racket": ["tool", "forge", 40000],
  "glacier-snowboard": ["snowboard", "forge", 12000],
  "lagoon-surfboard": ["surfboard", "forge", 12000],
  "petal-bells": ["chime", "forge", 12000],
  "halo-shield": ["shield", "forge", 16000],
  "rally-racket": ["tool", "store", 18000],
  "storm-fins": ["drive", "forge", 16000],
  "jump-springs": ["boots", "forge", 12000],
  "glider-snowboard": ["snowboard", "store", 18000],
  "foam-surfboard": ["surfboard", "store", 18000],
});
export const gearSlots = Object.freeze([
  "boots",
  "tool",
  "suit",
  "snowboard",
  "surfboard",
  "chime",
  "shield",
  "drive",
]);
export const gearUpgrade = (rank) => (2 * rank - 1) * MATERIAL_WOOL;

// The one thing not sold for Wool: Aureus, the premium builder, opens for a
// wallet holding at least this much $YHWH, checked read-only (Fred, 16
// December 2026). Nothing in the game takes or moves the tokens.
export const AUREUS_YHWH = 1_000_000;
