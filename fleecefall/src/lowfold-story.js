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
import { N_ } from "./strings.js?v=4163687e5bdf";

export const title = N_("The Wool Run");
/** What the card says once every chapter is open. */
export const end = N_("The wool trade is free. Every job still pays, and gold is still gold.");

const tier = (save, event) => save?.medals?.["lowfold/" + event]?.tier | 0;

// Who is in it. Names are product names and stay in English, like the pilots'.
// `look` is a pilot of the character list (models.js): the crew, and Sheep
// Devil himself, who is number 101 and joins the wardrobe once he is caught.
// The Patrol's inspector and its training sergeant, sheepdogs both, have
// figures of the city's own.
export const cast = Object.freeze({
  flint: Object.freeze({ name: "Flint", look: "flint", role: N_("Runs the routes") }),
  urze: Object.freeze({ name: "Urze", look: "urze", role: N_("Spins the fleece") }),
  fernwick: Object.freeze({ name: "Fernwick", look: "fernwick", role: N_("Keeps Ridge Park") }),
  brine: Object.freeze({ name: "Captain Brine", look: "brine", role: N_("Lands the bales") }),
  skippa: Object.freeze({ name: "Skippa", look: "skippa", role: N_("Runs the stunt bowl") }),
  axle: Object.freeze({ name: "Axle", look: "axle", role: N_("Keeps Warehouse 7") }),
  kiri: Object.freeze({ name: "Kiri", look: "kiri", role: N_("Runs the roofs") }),
  collie: Object.freeze({ name: "Inspector Collie", role: N_("Sheepdog Patrol") }),
  devil: Object.freeze({ name: "Sheep Devil", look: "devil", role: N_("Owns Brimstone Mill") }),
  // Flock Taxi, a job outside the story: the Hop rank's dispatcher and six fares.
  halo: Object.freeze({ name: "Halo", look: "halo", role: N_("Runs the Hop rank") }),
  truffle: Object.freeze({ name: "Truffle", look: "truffle", role: N_("A fare") }),
  aria: Object.freeze({ name: "Aria", look: "aria", role: N_("A fare") }),
  kepler: Object.freeze({ name: "Kepler", look: "kepler", role: N_("A fare") }),
  pogo: Object.freeze({ name: "Pogo", look: "pogo", role: N_("A fare") }),
  morel: Object.freeze({ name: "Morel", look: "morel", role: N_("A fare") }),
  postie: Object.freeze({ name: "Postie", look: "postie", role: N_("A fare") }),
  // The Runaround, the other job outside the story: the sergeant who trains the Patrol's rookies.
  sheltie: Object.freeze({ name: "Sergeant Sheltie", role: N_("Trains the Patrol's rookies") }),
});

// What each job is in the story: who gives it (and waits by its marker) and
// what comes over the radio. `brief` as the job starts, `mid` part-way through
// (from whoever is named), `win` with a medal and `lose` without one. A job
// with `after` is offered once those jobs have a medal each; `why` says so on
// the city's card until then.
// A job with `aside` is not part of the story and opens no chapter.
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
  "harbour-drop": Object.freeze({
    who: "axle",
    after: Object.freeze(["harbour-sprint"]),
    why: N_("Opens when you win a medal in Harbour Sprint."),
    brief: N_("Brine landed four bales on the piers and lost two off the cart in the back lane. Three to a car. Get all six into Warehouse 7 before the red vans find them."),
    mid: Object.freeze(["brine", N_("Was it pier two? Try pier two. They all look alike in this fog.")]),
    win: N_("Six bales, stacked and counted twice. Warehouse 7 has not been this full since the licence."),
    lose: N_("The fog lifted and the vans found the rest. We try again on the next tide."),
  }),
  "loft-run": Object.freeze({
    who: "kiri",
    after: Object.freeze(["ridge-stunts"]),
    why: N_("Opens when you win a medal in Ridge Stunts."),
    brief: N_("The streets are watched, so the yarn goes over the roofs. Six skylights, six skeins. Jump, hold the jetpack, land soft."),
    mid: Object.freeze(["urze", N_("The Inspector's mittens are in the last skein. Mind the gutters.")]),
    win: N_("Six skylights, six skeins. The red vans are still watching the front door."),
    lose: N_("Too slow. The knitters have gone to bed. Come back at dusk."),
  }),
  "devils-due": Object.freeze({
    who: "collie",
    after: Object.freeze(["harbour-drop", "loft-run"]),
    why: N_("Opens when you win medals in Harbour Drop and Loft Run."),
    brief: N_("Sheep Devil has bolted with the licence and the ledger. Stay on his bumper: every nudge shakes a page loose. Four pages and his van is out of puff."),
    mid: Object.freeze(["devil", N_("Get off my bumper! That ledger is private.")]),
    win: N_("Four pages, one licence and one very quiet ram. Lowfold thanks you. So does my jumper drawer."),
    lose: N_("He made his boat. The tide brings him back tomorrow, and it brings me too."),
  }),
  // A job beside the story (`aside`): it has no chapter. The city's cabs, open from the first day.
  "flock-taxi": Object.freeze({
    who: "halo",
    aside: true,
    brief: N_("Hop dispatch. Six fares are waiting at six kerbs. Stop beside each one, drive gently and watch the clock. They knit as they ride."),
    mid: Object.freeze(["devil", N_("Free cars. Free! Will somebody explain to me how that is a business?")]),
    win: N_("Six fares, six doors, and hardly a dropped stitch. The rank is yours whenever you like."),
    lose: N_("The fares are still at the kerb and the clock has gone home. Come back when the roads are kinder."),
  }),
  // The Patrol's training drill, beside the story too: the runner is what the rookies practise on.
  runaround: Object.freeze({
    who: "sheltie",
    aside: true,
    brief: N_("Sergeant Sheltie, Patrol training. My three rookies could not herd a sofa. Give them the runaround for eighty seconds, runner. No hard feelings, and no bumping."),
    mid: Object.freeze(["collie", N_("Rookie two, the runner went left. Your other left.")]),
    win: N_("That is what I call a runaround. They will sleep like puppies tonight. Same time tomorrow?"),
    lose: N_("Rounded up like a Sunday flock. The rookies are very pleased with themselves. Come back and give them a harder day."),
  }),
});

// Flock Taxi: what each fare says, climbing in. Where they go is in
// lowfold-data.js (`taxi.fares`), in the same order.
export const fares = Object.freeze({
  truffle: N_("Neon Row, and gently. This bowl is full of molten chocolate, and my whites are white."),
  aria: N_("Brimstone Mill, driver. Sheep Devil has booked a singer to cheer up the knitting. He pays in jumpers."),
  kepler: N_("Ridge Park, please. Saturn rises at nine, and the hill has the best seat in the city."),
  pogo: N_("The Groundlift! Go, go, go! I can bounce in my seat. There is plenty of room."),
  morel: N_("To the launderette with the golden reel for a sign. I knew a spell for clean robes once. I forget how it ends."),
  postie: N_("Harbour start line. One parcel for Captain Brine. I never lose a letter, so this one stays on my lap."),
});
/** What a fare says when the cab bumps into something, in turn. */
export const stitches = Object.freeze([N_("Careful! I dropped a stitch."), N_("Mind the bumps, driver!"), N_("Was that the kerb?")]);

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
    {
      id: "fog",
      job: "harbour-drop",
      title: N_("Bales in the fog"),
      text: N_("The fog came in thick as a fleece, and Captain Brine's boat came in under it. He landed four bales on four piers and lost two more off the cart in the lane behind the warehouses, a stone's throw from Brimstone Mill. You had all six stacked in Warehouse 7 before the red vans had finished arguing about whose turn it was to look. Axle counted them twice. Lowfold had not seen that much soft wool in one place since the licence."),
      goal: N_("Win any medal in Harbour Drop. Axle waits at Warehouse 7."),
    },
    {
      id: "roofs",
      job: "loft-run",
      title: N_("Mittens for the Inspector"),
      text: N_("The loft spun day and night, and the red vans watched every street, so the yarn went out over the rooftops. Kiri showed you the way: six skylights, six skeins, and not a van in Lowfold thought to look up. The last skein was an unusual order: mittens for Inspector Collie, strictly for research. The Inspector wore them for a week, then sent one mitten and one Brimstone jumper to the Patrol's laboratory. The report was one line long: the jumper is half polyester, and its label is a fib."),
      goal: N_("Win any medal in Loft Run. Kiri waits at the loft door in Neon Row."),
    },
    {
      id: "due",
      job: "devils-due",
      title: N_("Devil's due"),
      text: N_("Inspector Collie drove to Brimstone Mill to read Sheep Devil the small print of his own licence: pure wool, or no licence. He did not wait for the end of the sentence. He took the licence, the ledger and the fastest red van, and bolted for his boat. You stayed on his bumper until four pages had shaken loose and the van ran out of puff. The licence hangs on the Bobbin's wall now, where anyone may borrow it. Sheep Devil must knit one honest jumper for every itchy one he sold, and has asked, through his lawyer, whether the Bobbin is hiring."),
      goal: N_("Win any medal in Devil's Due. Inspector Collie waits at the gate of Brimstone Mill."),
    },
  ].map((c) => Object.freeze(c)),
);

/** Is this job offered in this save? Every job its `after` names has a medal. */
export const jobOpen = (save, event) => (jobs[event]?.after || []).every((id) => tier(save, id) > 0);
/** Why a job is not offered yet (a string to translate), or "". */
export const jobWhy = (save, event) => (jobOpen(save, event) ? "" : jobs[event].why);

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

// What Sheep Devil says to a runner who comes near his mill, in turn; what he
// mutters once the story is told; and what he says to a runner who has come
// dressed as him.
export const taunts = Object.freeze([
  N_("That is a lovely fleece you are wearing. It would be a shame if somebody blended it."),
  N_("Brimstone Blend. All wool. The label says so, and I printed the label."),
  N_("Run along, runner. This city itches because I say so."),
]);
export const grumble = N_("Do not look at me. I have nine hundred honest jumpers to knit.");
export const twin = N_("Is that my cape? Are those my horns? This city has room for one of me, runner.");
