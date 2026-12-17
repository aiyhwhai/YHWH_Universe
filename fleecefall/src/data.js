// RocketSheep Fleecefall: districts, games, set pieces and the economy numbers
// this slice uses. Pure data, no DOM or Three.js, so tests/fleecefall.test.mjs
// can check it in Node. IDs match src/save/catalog.js; names are display text.
import { districts as districtGames, islandPieces } from "../../src/save/catalog.js?v=60b0d54eee84";
import { payouts } from "../../src/save/economy.js?v=ddd1df4458db";
import { localise } from "./strings.js?v=3503204c4125";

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
export const ranks = Object.freeze(
  [
    { name: "Rookie", points: 0 },
    { name: "Bronze", points: 3 },
    { name: "Silver", points: 6 },
    { name: "Gold", points: 9 },
  ].map((r) => Object.freeze(localise(r, "name"))),
);
const tierEn = ["No medal", "Bronze", "Silver", "Gold"];
// Read in the current language (J8); the index is the medal tier.
export const tierNames = Object.freeze(localise([...tierEn], "0", "1", "2", "3"));

const L = (label, open) => localise({ label, open }, "label");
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
      "Find, battle and catch twenty-two wild sheep on six trails. Caught sheep join your wardrobe.",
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
  // Lowfold, the city at ground level under the islands (no district).
  lowfold: {
    name: "Lowfold",
    kind: "short",
    blurb:
      "The city at ground level, under the islands. Roam on foot or by car, run jobs, race the harbour and fly the stunt park. Free roam pays no Wool; jobs and street events do.",
    links: [],
    ground: true,
  },
});

// Games rebuilt inside Fleecefall (section E): their card lists the events
// and plays them here. The others still open in the classic game.
export const rebuiltGames = Object.freeze([
  "fleece-speed",
  "cloud-court",
  "comet-wing",
  "lyras-lantern",
  "rocket-circuit",
  "ring-rally",
  "sky-mail",
  "comet-chase",
  "comet-capers",
  "wild-flock",
  "sunbreak-surf",
  "snowboard-downhill",
  "lowfold",
]);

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
      Object.assign(L("Step counter", "activity"), { act: "activity" }),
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
      Object.assign(L("Island story", "shrine"), { act: "story" }),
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
for (const [k, d] of Object.entries(districts)) {
  d.games = districtGames[k];
  localise(d, "name", "title", "blurb");
}
// Game names are product names and stay as they are in every language.
for (const g of Object.values(games)) localise(g, "blurb");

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
      L("Cinema programme", "cinema"),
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
      L("Listening room", "listen"),
      L("Pilot album", "album"),
      L("Crafting", "craft"),
      L("Gear", "gear"),
      L("Cloud flight", "cloud-flight"),
      L("Activity", "activity"),
      L("Trials", "trials"),
      L("Help", "help"),
    ],
  },
  loomworks: {
    name: "Loomworks",
    title: "Coworking district (working name)",
    color: "#ffd9a0",
    angle: 5.25,
    blurb:
      "Rooms to work side by side are open: invitation codes, text and shared focus blocks that pay a little Wool. Desks and a project shelf are still being built; the Big Computer and the VivaPath showcase are open today.",
    links: [L("Big Computer", "terminal"), L("VivaPath showcase", "island-viva"), L("VivaPath", "viva")],
  },
  // The orbital outposts of the classic game (src/space.js), reached from one
  // island on the outer ring so every one of them keeps a door.
  outer: {
    name: "Outer islands",
    title: "Orbital outposts",
    color: "#9fe8ff",
    angle: 5.0,
    ring: 18,
    blurb: "Eighteen outposts beyond the Fleece Belt, from Luna Observatory to Sheep for Speed. Each opens in the classic game.",
    links: [
      L("Luna Observatory", "side-10"),
      L("Jupiter Anchorage", "side-11"),
      L("Prism Reef", "side-12"),
      L("Comet Orchard", "side-13"),
      L("Eclipse Gardens", "side-14"),
      L("Aurora Spires", "side-15"),
      L("Solstice Crown", "side-16"),
      L("Vega Station", "side-17"),
      L("YouTube Planet", "side-18"),
      L("Big Computer Island", "side-19"),
      L("VivaPath Island", "side-20"),
      L("Bellflower Bay", "side-21"),
      L("Polar Cascade", "side-22"),
      L("Ember Lagoon", "side-23"),
      L("Mirrorpeak", "side-24"),
      L("Sunbreak Atoll", "side-25"),
      L("Moonpool Club", "side-26"),
      L("Sheep for Speed", "side-27"),
    ],
  },
  wallsheep: {
    name: "WallSheep",
    title: "Market district · opt-in",
    color: "#7b99ec",
    angle: 5.85,
    blurb:
      "The market hall with the public $YHWH price, four venue buildings and the Buy Wool desk, all in one place. Nothing in the rest of the game needs a wallet.",
    links: [L("Walk into WallSheep", "side-6"), L("$YHWH panel", "token")],
    optIn: true,
  },
  // Below the ring of islands: the Skyport and its Groundlift down to Lowfold.
  lowfold: {
    name: "Lowfold",
    title: "The city at ground level",
    color: "#7ef9ff",
    angle: 0.6,
    blurb:
      "Far below the islands lies a whole city. Land on the Skyport and ride the Groundlift down to roam its streets on foot or by car.",
    links: [],
    ground: true,
  },
});
for (const d of Object.values(destinations)) localise(d, "title", "blurb");

// Set pieces for the free island builder. Prices live in src/save/catalog.js,
// which the server's Wool ledger sells from too.
// `r` is the footprint radius in metres; `rank` makes a piece need a district rank.
const P = (id, name, cat, r, extra = {}) => localise({ name, cat, price: islandPieces[id], r, ...extra }, "name");
export const pieces = Object.freeze({
  "puff-bush": P("puff-bush", "Puff bush", "nature", 0.7),
  "candy-tree": P("candy-tree", "Candy tree", "nature", 0.9),
  "pine": P("pine", "Starpine", "nature", 0.9),
  "flower-bed": P("flower-bed", "Flower bed", "nature", 0.9),
  "mushroom": P("mushroom", "Moon mushroom", "nature", 0.7),
  "boulder": P("boulder", "Boulder", "nature", 0.9, { top: 1.1 }),
  "crystal": P("crystal", "Crystal cluster", "nature", 0.8),
  "lamp": P("lamp", "Lamp post", "decor", 0.4),
  "bench": P("bench", "Bench", "decor", 0.9, { top: 0.55 }),
  "fence": P("fence", "Fence", "decor", 1.1),
  "flag": P("flag", "Flag pole", "decor", 0.4),
  "lantern-line": P("lantern-line", "Lantern line", "decor", 1.6),
  "wool-bale": P("wool-bale", "Wool bale", "decor", 0.8, { top: 0.9 }),
  "trampoline": P("trampoline", "Trampoline", "fun", 1.2, { bounce: 15 }),
  "fountain": P("fountain", "Fountain", "fun", 1.4),
  "telescope": P("telescope", "Telescope", "fun", 0.8),
  "hammock": P("hammock", "Hammock", "fun", 1.5),
  "cottage": P("cottage", "Cottage", "build", 2.1, { top: 2.8 }),
  "windmill": P("windmill", "Windmill", "build", 1.6),
  "tower": P("tower", "Lookout tower", "build", 1.4, { top: 4.2 }),
  "arch": P("arch", "Rainbow arch", "build", 2.2),
  "loom-beacon": P("loom-beacon", "Loom beacon", "landmark", 1.6),
  "golden-ram": P("golden-ram", "Golden ram statue", "landmark", 1.6),
  "observatory": P("observatory", "Observatory", "landmark", 2.6, { top: 3.4 }),
  // District rewards, opened by a district's Bronze rank.
  "checker-arch": P("checker-arch", "Finish line arch", "trophy", 2.2, { rank: ["speed", 1] }),
  "tennis-net": P("tennis-net", "Practice court", "trophy", 2.4, { rank: ["sport", 1] }),
  "ring-gate": P("ring-gate", "Comet ring", "trophy", 1.5, { rank: ["sky", 1] }),
  "lantern-tree": P("lantern-tree", "Lantern tree", "trophy", 1.1, { rank: ["story", 1] }),
  "moon-lamp": P("moon-lamp", "Moon lamp", "trophy", 0.8, { rank: ["moonpool", 1] }),
  // Gold ranks open a landmark for each district.
  "volcano-fountain": P("volcano-fountain", "Lava fountain", "trophy", 1.6, { rank: ["speed", 3] }),
  "cloud-podium": P("cloud-podium", "Champion podium", "trophy", 1.8, { rank: ["sport", 3], top: 1 }),
  "comet-statue": P("comet-statue", "Comet statue", "trophy", 1.4, { rank: ["sky", 3] }),
  "lyra-lamp": P("lyra-lamp", "Lyra's great lantern", "trophy", 1.2, { rank: ["story", 3] }),
  "pool-trophy": P("pool-trophy", "Golden cue", "trophy", 1, { rank: ["moonpool", 3] }),
});
export const pieceCategories = Object.freeze(
  [
    ["nature", "Nature"],
    ["decor", "Decor"],
    ["fun", "Fun"],
    ["build", "Buildings"],
    ["landmark", "Landmarks"],
    ["trophy", "District rewards"],
  ].map(([k, n]) => localise([k, n], "1")),
);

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
for (const st of Object.values(stations)) localise(st, "name");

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
