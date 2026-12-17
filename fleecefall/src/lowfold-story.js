// The Wool Run: the story of Lowfold (docs/fleecefall/lowfold.md).
//
// A smuggling saga played straight, except that the product is wool. Sheep
// Devil's Brimstone Mill holds the city's only wool licence and sells an itchy
// blend; real fleece is spun in the back room of a launderette, the Bobbin,
// and run across town in parcels marked SOCKS. It is a parody of the genre:
// no drugs, no weapons, nobody hurt, and the contraband is a warm jumper.
//
// Like the island story (story.js) it is told in chapters that open by
// playing, never by buying. Its state is worked out from the save's Lowfold
// medals, so it needs no save field, follows a save to another device and is
// the same story in every universe. Pure data, so
// tests/fleecefall-lowfold.test.mjs can read it in Node.
import { N_ } from "./strings.js?v=9bca1473af35";

export const title = N_("The Wool Run");
/** What the card says once every chapter is open. */
export const end = N_("The wool trade is free. Every job still pays, and gold is still gold.");

const tier = (save, event) => save?.medals?.["lowfold/" + event]?.tier | 0;

// Who is in it. Names are product names and stay in English, like the pilots'.
// `look` is a pilot of the character list (models.js); Sheep Devil and the
// Patrol's inspector have figures of their own in the city.
export const cast = Object.freeze({
  flint: Object.freeze({ name: "Flint", look: "flint", role: N_("Runs the routes") }),
  urze: Object.freeze({ name: "Urze", look: "urze", role: N_("Spins the fleece") }),
  fernwick: Object.freeze({ name: "Fernwick", look: "fernwick", role: N_("Keeps Ridge Park") }),
  brine: Object.freeze({ name: "Captain Brine", look: "brine", role: N_("Lands the bales") }),
  skippa: Object.freeze({ name: "Skippa", look: "skippa", role: N_("Runs the stunt bowl") }),
  collie: Object.freeze({ name: "Inspector Collie", role: N_("Sheepdog Patrol") }),
  devil: Object.freeze({ name: "Sheep Devil", role: N_("Owns Brimstone Mill") }),
});

// What each job is in the story: who gives it (and waits by its marker) and
// what comes over the radio. `brief` as the job starts, `mid` part-way through
// (from whoever is named), `win` with a medal and `lose` without one.
export const jobs = Object.freeze({
  "wool-express": Object.freeze({
    who: "flint",
    brief: N_("Five parcels marked SOCKS. They are not socks. Knock twice at each door and keep clear of the red vans."),
    mid: Object.freeze(["devil", N_("Somebody is running fleece on my streets. I can smell the lanolin.")]),
    win: N_("Five doors, five bales, and not one itchy jumper in Old Fold tonight. You are a runner now."),
    lose: N_("The clock beat us. The knitters wait one more night."),
  }),
  "lamb-roundup": Object.freeze({
    who: "fernwick",
    brief: N_("The red vans handed out free Brimstone jumpers in the park, and six lambs bolted from the itch. Bring them home with a hug."),
    mid: Object.freeze(["flint", N_("Every lamb you bring home is a window left open for the Bobbin.")]),
    win: N_("Home and hugged. Round here we remember who helps, and we are terrible at remembering what a runner looks like."),
    lose: N_("Too many are still out there. Come back before dark."),
  }),
  "harbour-sprint": Object.freeze({
    who: "brine",
    brief: N_("Two laps, three rivals! The podium drives the quay route, and my bales go to the fastest wheels."),
    mid: Object.freeze(["devil", N_("I paid good money for this race. Somebody slow that runner down.")]),
    win: N_("Ha! The quay route is yours. I land the fleece at pier three. Or two. One of the piers."),
    lose: N_("Not this season. Come back with a faster car and I will save you a bale."),
  }),
  "ridge-stunts": Object.freeze({
    who: "skippa",
    brief: N_("Make it loud. Every sheepdog in Lowfold should be looking up at you while Urze moves the spinning wheels."),
    mid: Object.freeze(["flint", N_("The wagon is past the square. Keep them looking up.")]),
    win: N_("They never looked down once. Six spinning wheels across town, under a sheet that says PIANO."),
    lose: N_("The crowd drifted off and the wagon turned back. Bigger air next time."),
  }),
});

// The chapters, in the order they are told. The first is the premise and is
// always open; each of the others opens with any medal in its job.
export const chapters = Object.freeze(
  [
    {
      id: "knock",
      title: N_("Knock twice"),
      text: N_("Lowfold spins the wool that keeps the islands warm, and one ram owns all of it. Sheep Devil's Brimstone Mill holds the only wool licence in the city, and what it sells is the Brimstone Blend: itchy, scratchy and half polyester. Real fleece moves quietly now. It is spun in the back room of a launderette called the Bobbin, packed in parcels marked SOCKS, and carried across town by whoever drives fast and knocks twice. Flint, who ran these routes before you were shorn, needs a new runner."),
      goal: N_("Ride the Groundlift down to Lowfold."),
    },
    {
      id: "first-run",
      job: "wool-express",
      title: N_("The first run"),
      text: N_("Five doors, five parcels, five knitters who had almost forgotten what soft feels like. By morning half of Old Fold was whispering about a new runner, and a red van was parked outside the post depot with its engine running. \"You are in the wool trade now,\" said Flint. \"Nobody leaves it. The pay is too good and the jumpers are too warm.\""),
      goal: N_("Win any medal in Wool Express. Flint waits at the post depot."),
    },
    {
      id: "park",
      job: "lamb-roundup",
      title: N_("Friends in Ridge Park"),
      text: N_("The red vans tore through Ridge Park handing out free Brimstone jumpers, and six lambs bolted from the itch. You brought them home one hug at a time. Now every family round the park leaves a window open for the Bobbin's runners, and when Inspector Collie of the Sheepdog Patrol comes asking, nobody there has seen a thing."),
      goal: N_("Win any medal in Lamb Roundup. Fernwick waits at the lamb pen."),
    },
    {
      id: "quay",
      job: "harbour-sprint",
      title: N_("The quay route"),
      text: N_("The fastest drivers in the Harbour Sprint share the quay route for the season, and for years Sheep Devil simply bought the podium. Not this time. Captain Brine, who ships fleece down the coast under a tarpaulin marked FISH, shook your hoof and promised the Bobbin every bale he lands. He also promised to find the right pier next time."),
      goal: N_("Win any medal in Harbour Sprint. Captain Brine waits at the start line."),
    },
    {
      id: "show",
      job: "ridge-stunts",
      title: N_("A grand distraction"),
      text: N_("The Bobbin had outgrown its back room, and six spinning wheels do not cross a city unnoticed. So you put on a show. While every sheepdog in Lowfold watched a car turn somersaults over Ridge Park, Urze's wagon rolled the wheels to a loft above Neon Row, under a sheet that said PIANO. Inspector Collie clapped twice, then asked why a piano needs six pedals."),
      goal: N_("Win any medal in Ridge Stunts. Skippa waits at the stunt bowl."),
    },
  ].map((c) => Object.freeze(c)),
);

/** Is this chapter open in this save? */
export const chapterOpen = (save, c) => !c.job || tier(save, c.job) > 0;

/** Which chapters are open, and the next one to work on. */
export function state(save) {
  const open = chapters.map((c) => chapterOpen(save, c));
  const count = open.filter(Boolean).length;
  return { open, count, next: chapters.find((c, i) => !open[i]) || null, done: count === chapters.length };
}
/** Chapters that `after` has open and `before` had not. */
export const fresh = (before, after) => chapters.filter((c, i) => after.open[i] && !before.open[i]);

/** The line a job's giver says about a result: `win` with a medal, `lose` without. */
export function verdict(event, medal) {
  const j = jobs[event];
  return j ? [cast[j.who].name, medal > 0 ? j.win : j.lose] : null;
}

/** Flint's word to a newcomer who has run no job yet. */
export const hello = N_("New in town? I need a runner who knocks twice and asks nothing. Find me at the post depot.");

// What Sheep Devil says to a runner who comes near his mill, in turn; and
// what he mutters once the story is told.
export const taunts = Object.freeze([
  N_("That is a lovely fleece you are wearing. It would be a shame if somebody blended it."),
  N_("Brimstone Blend. All wool. The label says so, and I printed the label."),
  N_("Run along, runner. This city itches because I say so."),
]);
export const grumble = N_("Do not look at me. I am counting my polyester.");
