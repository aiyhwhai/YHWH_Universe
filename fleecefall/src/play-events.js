// The events of every game rebuilt inside Fleecefall (section E). Pure data,
// so tests/fleecefall-play.test.mjs can check it in Node.
//
// An event's `id` is the second half of its medal id, `game/event`. Ids match
// the classic game's (src/save/migrate.js), so a medal won there and one won
// here are the same medal. `practice` events (lessons, free play, routes)
// record their own progress in the game and pay no Wool: they are short and
// would otherwise pay a flagship's finish payout. `group` heads the list.
// Event names are product names and stay in English, like the game names.
import { N_ } from "./strings.js?v=b9d566980ed2";
import { speedEvents, circuitTracks, wingStages, capersChapters, lyraChapters } from "../../src/save/migrate.js?v=c0f88b98ebac";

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
});

const skyCup = [
  ["Mint Meadows", "Party"],
  ["Peach Crater", "Astro"],
  ["Midnight Finals", "GodSheep"],
];
const starTour = ["Luna Bowl · Astro", "Prism Lagoon · Cool", "Eclipse Lawn · Party", "Vega Open · GodSheep"];

const wingNames = ["Marshmallow Mile", "Aurora Narrows", "Solar Tempest"];
const wingKinds = [N_("Rookie route"), N_("Pro route"), N_("Ace route")];

const lyraNames = ["Sunken Shrine", "Ember Vault", "Glacier Keep", "Eclipse Spire"];

export const catalogue = Object.freeze({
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
  if (game === "cloud-court" && ev.cup > 1 && !tier("sky-cup-" + (ev.cup - 1))) return N_("Win the round before to play here.");
  if (game === "cloud-court" && ev.tourStop && !tier("sky-cup-1")) return N_("Opens when you win the first Sky Cup round.");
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

export function eventOf(game, id) {
  return catalogue[game]?.find((e) => e.id === id) || null;
}
export { circuitTracks, wingStages, capersChapters, lyraChapters };
