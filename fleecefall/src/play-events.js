// The events of every game rebuilt inside Fleecefall (section E). Pure data,
// so tests/fleecefall-play.test.mjs can check it in Node.
//
// An event's `id` is the second half of its medal id, `game/event`. Ids match
// the classic game's (src/save/migrate.js), so a medal won there and one won
// here are the same medal. `practice` events (lessons, free play, routes)
// record their own progress in the game and pay no Wool: they are short and
// would otherwise pay a flagship's finish payout. `group` heads the list.
// Event names are product names and stay in English, like the game names.
import { N_ } from "./strings.js?v=45eecc1f6358";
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
  street: N_("Street cup"),
  orbit: N_("Orbit cup"),
  school: N_("Driving school"),
  open: N_("Free drive and routes"),
});

export const catalogue = Object.freeze({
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
  if (game === "fleece-speed" && ev.final) {
    const first = ev.race - 4;
    let stars = 0;
    for (let i = first; i < ev.race; i++) stars += save.medals["fleece-speed/" + speedEvents[i]]?.tier || 0;
    return stars >= 6 ? "" : N_("Opens with six medal tiers from this cup's other four events.");
  }
  return "";
}

export function eventOf(game, id) {
  return catalogue[game]?.find((e) => e.id === id) || null;
}
export { circuitTracks, wingStages, capersChapters, lyraChapters };
