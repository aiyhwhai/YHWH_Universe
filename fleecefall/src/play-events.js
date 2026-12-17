// The events of every game rebuilt inside Fleecefall (section E). Pure data,
// so tests/fleecefall-play.test.mjs can check it in Node.
//
// An event's `id` is the second half of its medal id, `game/event`. Ids match
// the classic game's (src/save/migrate.js), so a medal won there and one won
// here are the same medal. `practice` events (lessons, free play, routes)
// record their own progress in the game and pay no Wool: they are short and
// would otherwise pay a flagship's finish payout. `group` heads the list.
// Event names are product names and stay in English, like the game names.
import { N_ } from "./strings.js?v=4163687e5bdf";
import { jobWhy } from "./lowfold-story.js?v=651ba93f36e9";
import { speedEvents, circuitTracks, wingStages, capersChapters, lyraChapters, sportStages } from "../../src/save/migrate.js?v=bf0120c01658";

const list = (rows) => {
  rows.forEach((r, i) => {
    if (r.next === undefined && rows[i + 1] && rows[i + 1].group === r.group) r.next = rows[i + 1].id;
  });
  return Object.freeze(rows.map((r) => Object.freeze(r)));
};

const speedNames = ["First light", "Hairpin run", "Smoke show", "Daybreak", "Ram Royale", "Skyline", "High tide", "Vector rush", "Afterburn", "Zero gravity"];
const speedKinds = [N_("Sprint"), N_("Circuit"), N_("Drift"), N_("Time trial"), N_("Final"), N_("Sprint"), N_("Circuit"), N_("Time trial"), N_("Circuit"), N_("Final")];
const lessonNames = ["Launch control", "Brake then turn", "Drift school", "Slipstream", "Flux pads", "Clean lap", "Ion launch", "Bank into bends", "Altitude", "Air slide"];
const routeNames = ["Harbour Dash", "Ridge Run", "Summit Descent", "Grand Traverse"];

export const groups = Object.freeze({
  quick: N_("Quick play"),
  skycup: N_("Sky Cup"),
  startour: N_("Star Tour"),
  drills: N_("Drills"),
  routes: N_("Routes"),
  chapters: N_("Chapters"),
  street: N_("Street cup"),
  orbit: N_("Orbit cup"),
  school: N_("Driving school"),
  open: N_("Free drive and routes"),
  standard: N_("Standard class"),
  pulse: N_("Pulse class"),
  flights: N_("Flights"),
  free: N_("Free flight"),
  bonus: N_("Bonus run"),
  trails: N_("Wild trails"),
  course: N_("Course"),
  freestyle: N_("Freestyle"),
  practice: N_("Practice"),
  festival: N_("Star Festival"),
  duel: N_("Duel"),
  streets: N_("Streets"),
  jobs: N_("Jobs"),
  city: N_("Street events"),
  big: N_("Big jobs"),
});

const skyCup = [
  ["Mint Meadows", "Party"],
  ["Peach Crater", "Astro"],
  ["Midnight Finals", "GodSheep"],
];
const starTour = ["Luna Bowl · Astro", "Prism Lagoon · Cool", "Eclipse Lawn · Party", "Vega Open · GodSheep"];

const wingNames = ["Marshmallow Mile", "Aurora Narrows", "Solar Tempest"];
const wingKinds = [N_("Rookie route"), N_("Pro route"), N_("Ace route")];

const circuitNames = ["Aurora Rush", "Jupiter Storm", "Comet Slingshot", "Glacier Divide", "Solar Flare"];

const capersNames = ["Orchard Run", "Taffy Tides", "Nightfall Summit", "Opal Crossing", "Prism Pendulum", "Skyglass Finale"];

// Star Festival: the two riding games and the two festival extras.
const rideNames = { surf: ["First swell", "Coral point", "Sunset barrel"], snow: ["Bunny slope", "Pine chutes", "Diamond ridge"] };
const festivalNames = { bloom: ["First light", "Singing canopy", "Starlit symphony"], pulse: ["Firefly pool", "Magma dance", "Solar tide"] };
const rideEvents = (mode) => {
  const slugs = sportStages.find(([m]) => m === mode)[2];
  return [
    ...slugs.map((id, i) => ({ id, name: rideNames[mode][i], kind: N_("Course run"), group: "course", mode, stage: i })),
    ...slugs.map((id, i) => ({ id: id + "-freestyle", name: rideNames[mode][i], kind: N_("Freestyle: score style points"), group: "freestyle", mode, stage: i, freestyle: true })),
    { id: mode + "-practice", name: rideNames[mode][0], kind: N_("Practice: no hearts lost"), group: "practice", mode, stage: 0, drill: true, practice: true, next: null },
  ];
};
const festivalEvents = (mode, name) =>
  festivalNames[mode].map((stageName, i) => ({ id: mode + "-" + i, name: name + " · " + stageName, kind: mode === "bloom" ? N_("Memory song") : N_("Star chase"), group: "festival", mode, stage: i, festival: mode + i, practice: true }));

const lyraNames = ["Sunken Shrine", "Ember Vault", "Glacier Keep", "Eclipse Spire"];

export const catalogue = Object.freeze({
  "rocket-circuit": list([
    ...circuitTracks.map((id, i) => ({ id, name: circuitNames[i], kind: N_("Race four rivals"), group: "standard", track: i, pulse: false })),
    ...circuitTracks.map((id, i) => ({ id: id + "-pulse", name: circuitNames[i], kind: N_("Pulse class: faster, harder"), group: "pulse", track: i, pulse: true })),
  ]),
  "ring-rally": list([
    { id: "ring-course", name: "Canyon Rings", kind: N_("Ten rings round the island"), group: "flights", mode: "rings", next: null },
    { id: "free-flight", name: "Free flight gates", kind: N_("Laps with no clock"), group: "free", mode: "free", practice: true, next: null },
  ]),
  "sky-mail": list([{ id: "delivery-round", name: "Delivery round", kind: N_("Four stars, one clock"), group: "flights", mode: "mail" }]),
  "comet-chase": list([{ id: "beacon-run", name: "Beacon run", kind: N_("Seven moving beacons"), group: "flights", mode: "chase" }]),
  "comet-capers": list([
    ...capersChapters.map((id, i) => ({ id, name: capersNames[i], kind: N_("Platform chapter"), group: "chapters", chapter: i })),
    { id: "macaron-run", name: "Macaron Run", kind: N_("Eight macarons, two of them drifting"), group: "bonus", hop: true },
  ]),
  "sunbreak-surf": list([...rideEvents("surf"), ...festivalEvents("bloom", "Echo Bloom")]),
  "snowboard-downhill": list([...rideEvents("snow"), ...festivalEvents("pulse", "Nova Bounce")]),
  "wild-flock": list([
    { id: "meadow-trail", name: "Candy Meadow trail", kind: N_("Three wild sheep · levels 1 to 2"), group: "trails", foes: ["bonbon", "sleet", "berry"], tint: "#7ce08a" },
    { id: "island-trail", name: "Four Islands trail", kind: N_("Three wild sheep · level 3"), group: "trails", foes: ["quartz", "kip", "buzz"], tint: "#41daba" },
    { id: "ember-trail", name: "Ember and Twilight trail", kind: N_("Three wild sheep · level 4"), group: "trails", foes: ["flare", "bat", "lune"], tint: "#ffa16b" },
    { id: "star-trail", name: "Star Harbour trail", kind: N_("Three wild sheep · levels 5 to 6"), group: "trails", foes: ["storm", "coral", "nova"], tint: "#a89afd" },
    { id: "fernlight-trail", name: "Fernlight Hollow trail", kind: N_("Five wild sheep · levels 6 to 7"), group: "trails", foes: ["sporeling", "bramble", "gloam", "flicker", "crackle"], tint: "#b6e35a" },
    { id: "tidewind-trail", name: "Tidewind Cove trail", kind: N_("Five wild sheep · levels 7 to 8"), group: "trails", foes: ["puddle", "dune", "nori", "opaline", "cumulus"], tint: "#5ab8ff" },
    { id: "flock-duel", name: "Flock Duel", kind: N_("Both sides choose at once"), group: "duel", duel: true, tint: "#ffd958", next: null },
  ]),
  "lyras-lantern": list(lyraChapters.map((id, i) => ({ id, name: lyraNames[i], kind: N_("Three seals and a guardian"), group: "chapters", chapter: i }))),
  "comet-wing": list(wingStages.map((id, i) => ({ id, name: wingNames[i], kind: wingKinds[i], group: "routes", stage: i }))),
  "cloud-court": list([
    { id: "quick-match", name: "Sky Tennis · Sunny", kind: N_("First to five points"), group: "quick", stage: 0, next: "sky-cup-1" },
    ...skyCup.map(([court, who], i) => ({ id: "sky-cup-" + (i + 1), name: court + " · " + who, kind: N_("15, 30, 40, win by two"), group: "skycup", stage: i + 1, cup: i + 1 })),
    ...starTour.map((court, i) => ({ id: "star-tour-" + (i + 1), name: court, kind: N_("Star Tour court"), group: "startour", venue: i + 1, tourStop: i + 1 })),
    { id: "drill-target", name: "Target drill", kind: N_("10 balls"), group: "drills", drill: true, practice: true },
    { id: "drill-serve", name: "Serve drill", kind: N_("10 serves"), group: "drills", drill: "serve", practice: true },
    { id: "drill-volley", name: "Volley drill", kind: N_("10 feeds"), group: "drills", drill: "volley", practice: true },
  ]),
  // Lowfold, the city at ground level (game-lowfold.js). Free roam is practice.
  lowfold: list([
    { id: "roam", name: "Free roam", kind: N_("Explore the city, find Golden Bells"), group: "streets", practice: true, next: null },
    { id: "wool-express", name: "Wool Express", kind: N_("Five parcels against the clock"), group: "jobs" },
    { id: "lamb-roundup", name: "Lamb Roundup", kind: N_("Six runaway lambs, on foot"), group: "jobs", next: null },
    { id: "harbour-sprint", name: "Harbour Sprint", kind: N_("Two laps against three rivals"), group: "city" },
    { id: "ridge-stunts", name: "Ridge Stunts", kind: N_("Air, spins and clean landings"), group: "city" },
    { id: "flock-taxi", name: "Flock Taxi", kind: N_("Six fares, smooth and quick"), group: "city" },
    { id: "runaround", name: "The Runaround", kind: N_("Eighty seconds ahead of the Patrol's rookies"), group: "city", next: null },
    // The Wool Run's later jobs: each opens with medals in the jobs before it (lowfold-story.js `after`).
    { id: "harbour-drop", name: "Harbour Drop", kind: N_("Six bales out of the fog, three to a car"), group: "big" },
    { id: "loft-run", name: "Loft Run", kind: N_("Six skylights over the roofs, on foot"), group: "big" },
    { id: "devils-due", name: "Devil's Due", kind: N_("Catch Sheep Devil before he reaches his boat"), group: "big" },
  ]),
  "fleece-speed": list([
    ...speedEvents.map((id, i) => ({ id, name: speedNames[i], kind: speedKinds[i], group: i < 5 ? "street" : "orbit", race: i, final: i % 5 === 4 })),
    ...lessonNames.map((name, i) => ({ id: "school-" + i, name, kind: N_("Lesson"), group: "school", lesson: i, practice: true })),
    { id: "free-street", name: "Fleece Speed Loop", kind: N_("Free drive"), group: "open", free: true, ship: false, practice: true, next: null },
    { id: "free-orbit", name: "Fleece Speed Loop", kind: N_("Free flight"), group: "open", free: true, ship: true, practice: true, next: null },
    ...routeNames.map((name, i) => ({ id: "route-" + i, name, kind: N_("Point to point"), group: "open", trip: i, practice: true })),
  ]),
});

// Choices a game offers on its card, kept on this device in
// localStorage["fleecefall.play.<game>.prefs"]. A toggle is true or false;
// a choice is one of its values (the first is the default).
export const options = Object.freeze({
  "fleece-speed": [
    { id: "gas", name: N_("Auto gas"), note: N_("The car accelerates by itself; brake to slow down."), touch: true },
    { id: "steer", name: N_("Steering help"), note: N_("Nudges the car toward the racing line and away from walls.") },
    { id: "brake", name: N_("Braking help"), note: N_("Brakes for you when a bend is too fast for your grip.") },
    { id: "pace", name: N_("Rival pace"), values: [["standard", N_("Standard")], ["relaxed", N_("Relaxed")], ["fierce", N_("Fierce")]] },
    { id: "ship", name: N_("Free drive and routes in"), values: [["street", N_("Street car")], ["orbit", N_("SpaceSheep")]] },
  ],
});

// Why an event is closed, or "" when it is open. A Final opens with six
// medal tiers from the four other events of its cup, as in the classic game.
export function locked(game, ev, save) {
  if (game === "lyras-lantern" && ev.chapter > 0 && save.progress?.["lyras-lantern"]?.chapters?.[ev.chapter - 1]?.won !== true) return N_("Opens when the chapter before is cleared.");
  const tier = (id) => save.medals[game + "/" + id]?.tier || 0;
  if (game === "wild-flock" && ev.foes) {
    const order = ["meadow-trail", "island-trail", "ember-trail", "star-trail", "fernlight-trail", "tidewind-trail"];
    const i = order.indexOf(ev.id);
    if (i > 0 && !tier(order[i - 1])) return N_("Opens when you finish the trail before.");
  }
  if (ev.mode && ev.stage > 0 && (game === "sunbreak-surf" || game === "snowboard-downhill")) {
    if (ev.festival) {
      if (!(save.progress?.[game]?.festival?.[ev.mode + (ev.stage - 1)] > 0)) return N_("Opens when the stage before is cleared.");
    } else if (!tier(sportStages.find(([m]) => m === ev.mode)[2][ev.stage - 1] + (ev.freestyle ? "-freestyle" : ""))) return N_("Opens when the stage before is cleared.");
  }
  if (game === "comet-capers" && ev.chapter > 0 && !tier(capersChapters[ev.chapter - 1])) return N_("Opens when the chapter before is cleared.");
  if (game === "rocket-circuit" && ev.pulse && !tier(circuitTracks[ev.track])) return N_("Opens when you finish this track in the standard class.");
  if (game === "cloud-court" && ev.cup > 1 && !tier("sky-cup-" + (ev.cup - 1))) return N_("Win the round before to play here.");
  if (game === "cloud-court" && ev.tourStop && !tier("sky-cup-1")) return N_("Opens when you win the first Sky Cup round.");
  // A later job of The Wool Run opens with medals in the jobs its story names.
  if (game === "lowfold") return jobWhy(save, ev.id);
  if (game === "fleece-speed" && ev.final) {
    const first = ev.race - 4;
    let stars = 0;
    for (let i = first; i < ev.race; i++) stars += save.medals["fleece-speed/" + speedEvents[i]]?.tier || 0;
    return stars >= 6 ? "" : N_("Opens with six medal tiers from this cup's other four events.");
  }
  return "";
}

// Cloud Court medals: a win is bronze; conceding little makes it silver or gold.
// Quick play is first to five; the cup and tour play 15, 30, 40, win by two.
export function courtTier(stage, me, them) {
  if (me <= them) return 0;
  if (stage) return them === 0 ? 3 : them <= 2 ? 2 : 1;
  return them <= 1 ? 3 : them <= 3 ? 2 : 1;
}

// Lyra's Lantern: a cleared chapter is bronze, silver with half the hearts
// left, gold with all but one.
export function lyraTier(hp, max) {
  if (hp <= 0) return 1;
  return hp >= max - 1 ? 3 : hp * 2 >= max ? 2 : 1;
}

// Rocket Circuit, as in the classic ladder: finishing with shield left is
// bronze, a podium silver, a win gold.
export function circuitTier(place) {
  return place === 1 ? 3 : place <= 3 ? 2 : 1;
}

// Comet Capers, as in the classic ladder: clear for bronze, 60% of the stars
// for silver, 85% and no hearts lost for gold.
export function capersTier(cleared, stars, total, life, full) {
  if (!cleared) return 0;
  if (stars >= total * 0.85 && life >= full) return 3;
  return stars >= total * 0.6 ? 2 : 1;
}

// Macaron Run, as in the classic ladder: cross all seven gaps for bronze,
// under 24 s for silver, under 16 s with no falls for gold. Time includes
// the three seconds each fall costs.
export function hopTier(score, total, falls) {
  if (score < 7) return 0;
  if (!falls && total < 16) return 3;
  return total < 24 ? 2 : 1;
}

// Wild Flock trails: win every battle (a knock-out or a catch) for bronze,
// catch one for silver, all of them for gold. Star balls are scarce
// (five, and two back per finished trail), so gold is a choice.
export function wildTier(won, total, caught) {
  if (won < total) return 0;
  return caught >= total ? 3 : caught >= 1 ? 2 : 1;
}
// Flock Duel: a win is bronze, with 40 HP left silver, 70 gold.
export function duelTier(result, hp) {
  if (result !== "win") return 0;
  return hp >= 70 ? 3 : hp >= 40 ? 2 : 1;
}

// Jetpack games: finishing the round is bronze, a quick time silver or gold.
export function skyTier(mode, score, time) {
  if (mode === "mail") return score < 4 ? 0 : time < 12 ? 3 : time < 18 ? 2 : 1;
  if (mode === "chase") return score < 7 ? 0 : time < 15 ? 3 : time < 22 ? 2 : 1;
  if (mode === "rings") return score < 8 ? 0 : score < 10 ? 1 : time < 12.5 ? 3 : 2;
  return 0;
}

export function eventOf(game, id) {
  return catalogue[game]?.find((e) => e.id === id) || null;
}
export { circuitTracks, wingStages, capersChapters, lyraChapters };
