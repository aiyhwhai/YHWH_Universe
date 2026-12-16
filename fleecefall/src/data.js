// RocketSheep Fleecefall: districts, games, set pieces and the economy numbers
// this slice uses. Pure data, no DOM or Three.js, so tests/fleecefall.test.mjs
// can check it in Node. IDs match src/save/catalog.js; names are display text.
import { districts as districtGames } from "../../src/save/catalog.js?v=d732861da27c";
import { payouts } from "../../src/save/economy.js?v=9f830797c9d1";

// Economy, from the F1 draft in the game design document. Not final: F7 tunes it.
// Payouts come from the one Wool table the server ledger also uses.
export const economy = Object.freeze({
  tutorialGrant: payouts.tutorial,
  // First time a game reaches bronze, silver, gold (per game, once).
  firstMedal: payouts.firstMedal,
  // A new or better medal on one event: none, bronze, silver, gold.
  shortFinish: payouts.short,
  flagshipFinish: payouts.flagship,
  // Wool tufts that regrow on the home island each day (guests only; F1 has
  // daily goals for signed-in players, which arrive with the goals board).
  tuftValue: 500,
  tuftsPerDay: 5,
});

// District ranks: the sum of the best medal tier of each of its three games
// (0 to 9). Reaching a rank opens that district's set piece in the builder.
export const ranks = Object.freeze([
  { name: "Rookie", points: 0 },
  { name: "Bronze", points: 3 },
  { name: "Silver", points: 6 },
  { name: "Gold", points: 9 },
]);
export const tierNames = Object.freeze(["No medal", "Bronze", "Silver", "Gold"]);

const L = (label, open) => ({ label, open });
// Every game keeps its classic rules and runs in the classic game until its
// rebuild lands (section E). `links` are classic share-link keys.
export const games = Object.freeze({
  "fleece-speed": {
    name: "Fleece Speed",
    kind: "flagship",
    blurb:
      "Street and Orbit cups across ten events. Your garage, eleven vehicles and every record carry over.",
    links: [
      L("Race calendar", "races"),
      L("Street garage", "garage"),
      L("Orbit workshop", "spacesheep"),
    ],
  },
  "rocket-circuit": {
    name: "Rocket Circuit",
    kind: "short",
    blurb: "Jetpack racing on five tracks, in two speed classes.",
    links: [L("Race", "grid"), L("Pulse class", "play-pulse")],
  },
  "ring-rally": {
    name: "Ring Rally",
    kind: "short",
    blurb: "Fly through at least eight of the ten rings.",
    links: [L("Fly", "play-race")],
  },
  "cloud-court": {
    name: "Cloud Court",
    kind: "flagship",
    blurb:
      "Sky Tennis with quick play, the Sky Cup, the Star Tour, the academy and five courts.",
    links: [L("Quick play and cups", "serve"), L("Academy", "academy")],
  },
  "sunbreak-surf": {
    name: "Sunbreak Surf",
    kind: "short",
    blurb: "Course runs and freestyle: cutbacks, roundhouses, barrels and flips.",
    links: [L("Course", "event-surf"), L("Freestyle", "freestyle-surf")],
  },
  "snowboard-downhill": {
    name: "Snowboard Downhill",
    kind: "short",
    blurb: "Course runs and freestyle on rails, kickers and off-axis spins.",
    links: [L("Course", "event-snow"), L("Freestyle", "freestyle-snow")],
  },
  "comet-wing": {
    name: "Comet Wing",
    kind: "flagship",
    blurb: "Three gate courses with stars, gold times and a best-flight ghost.",
    links: [L("Fly a course", "starwing")],
  },
  "sky-mail": {
    name: "Sky Mail",
    kind: "short",
    blurb: "Deliver four stars by jetpack before the clock runs out.",
    links: [L("Deliver", "play-mail")],
  },
  "comet-chase": {
    name: "Comet Chase",
    kind: "short",
    blurb: "Catch seven moving beacons. Aim ahead of each one.",
    links: [L("Chase", "play-dash")],
  },
  "lyras-lantern": {
    name: "Lyra's Lantern",
    kind: "flagship",
    blurb: "Four chapters of puzzle rooms and guardians, solo or with a partner.",
    links: [L("Chapters", "shrine")],
  },
  "comet-capers": {
    name: "Comet Capers",
    kind: "short",
    blurb: "Six side-scrolling platform chapters.",
    links: [L("Play", "capers")],
  },
  "wild-flock": {
    name: "Wild Flock",
    kind: "flagship",
    blurb:
      "Find, battle and catch twelve wild sheep. Caught sheep join your wardrobe.",
    links: [L("Field guide", "guide")],
  },
  snooker: {
    name: "Moonpool Snooker",
    kind: "flagship",
    blurb:
      "Full-size snooker against three computer levels. The table is being built; the house 8-ball table is open now.",
    links: [L("House 8-ball table", "moonpool"), L("Moonpool lounge", "island-pool")],
    soon: true,
  },
  "snooker-practice": {
    name: "Practice table",
    kind: "short",
    blurb: "Free practice and drills. Opens with the snooker table.",
    links: [L("Practise on the house table", "moonpool")],
    soon: true,
  },
  "trick-shots": {
    name: "Trick shots",
    kind: "short",
    blurb: "Set-piece shot challenges. Opens with the snooker table.",
    links: [L("Visit the lounge", "island-pool")],
    soon: true,
  },
});

// Districts on the star map. `angle` places each island around the Loom.
export const districts = Object.freeze({
  speed: {
    name: "Speed",
    title: "Neon Canyon",
    color: "#ff6a3d",
    accent: "#ffd23f",
    ground: "#3b2a4f",
    grass: "#6e4ad8",
    angle: 0.15,
    blurb: "Canyon roads around a sleepy volcano. Fleece Speed, Rocket Circuit and Ring Rally.",
    extras: [
      L("Sheep for Speed island", "island-speed"),
      L("Free flight gates", "launch-gates"),
    ],
  },
  sport: {
    name: "Sport",
    title: "Cloud Stadium",
    color: "#35c9ff",
    accent: "#ffffff",
    ground: "#5d6aa8",
    grass: "#7ce08a",
    angle: 1.05,
    blurb: "A cloud stadium with a surf bay and a snow peak.",
    extras: [
      L("Echo Bloom", "event-bloom"),
      L("Nova Bounce", "event-pulse"),
      L("Star Festival coaches", "trials"),
      L("Step counter", "activity"),
    ],
  },
  sky: {
    name: "Sky",
    title: "Asteroid Garden",
    color: "#9b7bff",
    accent: "#7ef9ff",
    ground: "#40366e",
    grass: "#a6b7ff",
    angle: 1.95,
    blurb: "Rings, beacons and drifting rocks. Comet Wing, Sky Mail and Comet Chase.",
    extras: [L("Free flight gates", "launch-gates")],
  },
  story: {
    name: "Story",
    title: "Lantern Forest",
    color: "#ffb347",
    accent: "#fff1a8",
    ground: "#4a3a3a",
    grass: "#4fb37a",
    angle: 2.85,
    blurb: "A lantern forest under Lyra's tower. Lyra's Lantern, Comet Capers and Wild Flock.",
    extras: [
      L("Macaron Run", "play-hop"),
      L("Flock Duel and the field guide", "guide"),
    ],
  },
  moonpool: {
    name: "Moonpool",
    title: "Hollow Moon Lounge",
    color: "#3ef0c8",
    accent: "#c9fff2",
    ground: "#2c3d55",
    grass: "#1f7a6a",
    angle: 3.75,
    blurb: "A velvet lounge inside a hollow moon. Snooker, practice and trick shots.",
    extras: [L("House 8-ball table", "moonpool"), L("Lounge and big screen", "pool-lounge")],
  },
});
for (const [k, d] of Object.entries(districts))
  d.games = districtGames[k];

// Other destinations on the star map. They open in the classic game.
export const destinations = Object.freeze({
  shared: {
    name: "Candy Kingdom",
    title: "The shared world",
    color: "#ff8fd0",
    angle: 4.6,
    blurb:
      "The plaza, rooms, bridges and outposts, with other pilots, guides, missions and collectables.",
    links: [
      L("The plaza", "play"),
      L("Cinema", "room-1"),
      L("Laboratory", "room-2"),
      L("Clubhouse", "room-3"),
      L("Bounce Bay", "side-0"),
      L("Rainbow Palace", "side-1"),
      L("Frost Forest", "side-2"),
      L("Crown Keep", "side-3"),
      L("Jupiter Station", "side-4"),
      L("Candy Grove", "side-5"),
      L("Crystal Mine", "side-7"),
      L("Cloudspire", "cloudspire"),
      L("Watch together", "watch"),
      L("Star chart", "atlas"),
      L("World map", "map"),
      L("Missions", "missions"),
      L("Passport", "passport"),
      L("Radio", "music"),
    ],
  },
  loomworks: {
    name: "Loomworks",
    title: "Coworking district (working name)",
    color: "#ffd9a0",
    angle: 5.25,
    blurb:
      "Desks, focus blocks and a project shelf are still being built. The Big Computer and the VivaPath showcase are open today.",
    links: [L("Big Computer", "terminal"), L("VivaPath showcase", "island-viva")],
  },
  wallsheep: {
    name: "WallSheep",
    title: "Market district · opt-in",
    color: "#7b99ec",
    angle: 5.85,
    blurb:
      "Prices, charts, the venue towers and the Jupiter form live here and only here. Nothing in the rest of the game needs a wallet.",
    links: [L("Walk into WallSheep", "side-6"), L("$YHWH panel", "token")],
    optIn: true,
  },
});

// Set pieces for the free island builder. Prices follow the F1 draft bands:
// small 2,500 to 10,000, medium 15,000 to 40,000, landmark 75,000 to 250,000.
// `r` is the footprint radius in metres; `rank` makes a piece need a district rank.
const P = (name, cat, price, r, extra = {}) => ({ name, cat, price, r, ...extra });
export const pieces = Object.freeze({
  "puff-bush": P("Puff bush", "nature", 2500, 0.7),
  "candy-tree": P("Candy tree", "nature", 4000, 0.9),
  "pine": P("Starpine", "nature", 4500, 0.9),
  "flower-bed": P("Flower bed", "nature", 3000, 0.9),
  "mushroom": P("Moon mushroom", "nature", 3500, 0.7),
  "boulder": P("Boulder", "nature", 2500, 0.9, { top: 1.1 }),
  "crystal": P("Crystal cluster", "nature", 7500, 0.8),
  "lamp": P("Lamp post", "decor", 3000, 0.4),
  "bench": P("Bench", "decor", 4000, 0.9, { top: 0.55 }),
  "fence": P("Fence", "decor", 2500, 1.1),
  "flag": P("Flag pole", "decor", 5000, 0.4),
  "lantern-line": P("Lantern line", "decor", 9000, 1.6),
  "wool-bale": P("Wool bale", "decor", 3500, 0.8, { top: 0.9 }),
  "trampoline": P("Trampoline", "fun", 15000, 1.2, { bounce: 15 }),
  "fountain": P("Fountain", "fun", 25000, 1.4),
  "telescope": P("Telescope", "fun", 18000, 0.8),
  "hammock": P("Hammock", "fun", 16000, 1.5),
  "cottage": P("Cottage", "build", 30000, 2.1, { top: 2.8 }),
  "windmill": P("Windmill", "build", 40000, 1.6),
  "tower": P("Lookout tower", "build", 35000, 1.4, { top: 4.2 }),
  "arch": P("Rainbow arch", "build", 20000, 2.2),
  "loom-beacon": P("Loom beacon", "landmark", 75000, 1.6),
  "golden-ram": P("Golden ram statue", "landmark", 150000, 1.6),
  "observatory": P("Observatory", "landmark", 250000, 2.6, { top: 3.4 }),
  // District rewards, opened by a district's Bronze rank.
  "checker-arch": P("Finish line arch", "trophy", 12000, 2.2, { rank: ["speed", 1] }),
  "tennis-net": P("Practice court", "trophy", 12000, 2.4, { rank: ["sport", 1] }),
  "ring-gate": P("Comet ring", "trophy", 12000, 1.5, { rank: ["sky", 1] }),
  "lantern-tree": P("Lantern tree", "trophy", 12000, 1.1, { rank: ["story", 1] }),
  "moon-lamp": P("Moon lamp", "trophy", 12000, 0.8, { rank: ["moonpool", 1] }),
  // Gold ranks open a landmark for each district.
  "volcano-fountain": P("Lava fountain", "trophy", 60000, 1.6, { rank: ["speed", 3] }),
  "cloud-podium": P("Champion podium", "trophy", 60000, 1.8, { rank: ["sport", 3], top: 1 }),
  "comet-statue": P("Comet statue", "trophy", 60000, 1.4, { rank: ["sky", 3] }),
  "lyra-lamp": P("Lyra's great lantern", "trophy", 60000, 1.2, { rank: ["story", 3] }),
  "pool-trophy": P("Golden cue", "trophy", 60000, 1, { rank: ["moonpool", 3] }),
});
export const pieceCategories = Object.freeze([
  ["nature", "Nature"],
  ["decor", "Decor"],
  ["fun", "Fun"],
  ["build", "Buildings"],
  ["landmark", "Landmarks"],
  ["trophy", "District rewards"],
]);

// Island growth stages (C10): the island widens as its owned pieces add up.
// Stage 4 lands near the 70,000 Wool "visibly grown" pacing target.
export const growth = Object.freeze([0, 8000, 22000, 45000, 70000, 120000, 200000, 330000, 520000, 800000]);
export const islandRadius = (stage) => 13 + stage * 1.5;

// Fixed places on the home island, as angles (radians, 0 = +x) at a fraction
// of the first-stage radius, so growth adds room without moving anything.
// Pieces cannot be placed on them.
export const stationRadius = 13;
export const stations = Object.freeze({
  pad: { name: "Rocket pad", angle: -Math.PI / 2, at: 0.62, r: 3.1 },
  garage: { name: "Garage", angle: -0.2, at: 0.66, r: 2.6 },
  shelf: { name: "Trophy shelf", angle: Math.PI + 0.25, at: 0.62, r: 2.2 },
  wardrobe: { name: "Wardrobe", angle: Math.PI * 0.72, at: 0.62, r: 1.6 },
  bench: { name: "Builder's bench", angle: Math.PI * 0.3, at: 0.6, r: 1.6 },
  aureus: { name: "Aureus", angle: -Math.PI * 0.82, at: 0.7, r: 1.4 },
});

// Fixed spots from the opening and tutorial, and the five daily Wool tufts.
export const features = Object.freeze({
  crash: { x: 0.8, z: -1.2, r: 1.8 },
  spawn: { x: -0.6, z: 2.4, yaw: -1.45 },
  ledge: { x: 3.6, z: 3.6, r: 1.4, top: 1.05 },
  skyrock: { x: -1.6, z: 6.0, r: 1.3, top: 4.0 },
  tufts: [
    { x: -3.8, y: 0, z: 2.8 },
    { x: 3.6, y: 1.05, z: 3.6 },
    { x: -1.6, y: 4.0, z: 6.0 },
    { x: -5.8, y: 0, z: -2.4 },
    { x: 5.2, y: 0, z: -4.6 },
  ],
});

export const vehicleNames = Object.freeze({
  merino: "Merino RS",
  puff: "Puff GTi",
  ram: "Ramjet 72",
  curl: "Nightcurl R",
  sol: "Solaris LM",
  crown: "Crown Apex",
  skip: "Skipper Mk I",
  dart: "Wooldart X",
  manta: "Moon Manta",
  comet: "Comet Nine",
  halo: "Halo Zero",
});
