// The island story (E13): Lyra's tale of how the Loom fell silent and how
// your island brings the five districts back, told in seven chapters. Each
// chapter opens by playing, never by trading or buying: a medal in a
// district, a cleared Lyra chapter, a sheep befriended in the wild. The
// state is worked out from the save (medals, flags, flock), so the story
// needs no new save field and follows a classic save carried over.
import { gameTier } from "../../src/save/schema.js?v=3857dc85c369";
import { districts } from "./data.js?v=37a427b5c9ce";
import { districtRank } from "./rules.js?v=8bc61f994727";
import { N_ } from "./strings.js?v=b33d7b76b1e8";

const anyMedal = (save, district) => districts[district].games.some((g) => gameTier(save, g) > 0);
const lyraWon = (save, i) => save.progress?.["lyras-lantern"]?.chapters?.[i]?.won === true;
const bronzeDistricts = (save) => Object.keys(districts).filter((k) => k !== "moonpool" && districtRank(save, k) >= 1).length;

// `open(save)` says whether a chapter has been reached; `goal` says how to
// reach it; `go` names the game whose card the Go button opens.
export const chapters = Object.freeze([
  {
    id: "landing",
    title: N_("The rocket that fell"),
    text: N_("A storm of wool knocked your rocket out of the sky. Lyra found you on a scrap of island no bigger than a rug and helped you fix the engine. \"The Loom that wove these islands has gone quiet,\" she said. \"Every district you wake up sings a little of it back.\""),
    goal: N_("Fix your rocket on the home island."),
    open: (save) => save.flags.includes("tutorial"),
  },
  {
    id: "canyon",
    title: N_("Neon Canyon wakes"),
    text: N_("The canyon roads were dark until your engine echoed off the volcano. One by one the neon signs blinked on, and the racers came out of their garages to see who had dared to drive."),
    goal: N_("Win any medal in the Speed district."),
    open: (save) => anyMedal(save, "speed"),
    go: "fleece-speed",
  },
  {
    id: "stadium",
    title: N_("The cloud stadium cheers"),
    text: N_("The stands of Cloud Stadium were full of sleeping sheep. A single rally woke them, and the surf bay rolled its first wave in a hundred seasons."),
    goal: N_("Win any medal in the Sport district."),
    open: (save) => anyMedal(save, "sport"),
    go: "cloud-court",
  },
  {
    id: "garden",
    title: N_("Stars over the asteroid garden"),
    text: N_("Comets used to carry the island's post. When you flew the gates, the old routes lit up again, and a beacon on the furthest rock started blinking hello."),
    goal: N_("Win any medal in the Sky district."),
    open: (save) => anyMedal(save, "sky"),
    go: "comet-wing",
  },
  {
    id: "shrine",
    title: N_("Lyra's lantern"),
    text: N_("Under Lyra's tower the Sunken Shrine kept the first thread of the Loom. With the seals broken, her lantern burned bright enough to show the path to the other three shrines."),
    goal: N_("Clear the Sunken Shrine in Lyra's Lantern."),
    open: (save) => lyraWon(save, 0),
    go: "lyras-lantern",
  },
  {
    id: "flock",
    title: N_("The wild flock returns"),
    text: N_("Wild sheep had scattered across the islands when the Loom fell silent. The first one you befriended told the others, and now they wander closer every evening."),
    goal: N_("Befriend a wild sheep on a Wild Flock trail."),
    open: (save) => (save.pilot.flock?.length || 0) > 0,
    go: "wild-flock",
  },
  {
    id: "loom",
    title: N_("The Loom sings again"),
    text: N_("With three districts awake and the Eclipse Spire cleared, the Loom hummed, then sang. Threads of light ran from your island to every district, and Lyra laughed for the first time since the storm. \"It was never the Loom that wove the islands,\" she said. \"It was everyone who played on them.\""),
    goal: N_("Reach Bronze rank in three districts and clear the Eclipse Spire."),
    open: (save) => bronzeDistricts(save) >= 3 && lyraWon(save, 3),
    go: "lyras-lantern",
  },
]);

/** Which chapters are open, and the next one to work on. The district
 * chapters open in any order; the last needs its own goal. */
export function storyState(save) {
  const open = chapters.map((c) => !!c.open(save));
  const count = open.filter(Boolean).length;
  return { open, count, next: chapters.find((c, i) => !open[i]) || null, done: count === chapters.length };
}
/** Chapters that `after` has open and `before` had not. */
export const newChapters = (before, after) => chapters.filter((c, i) => after.open[i] && !before.open[i]);
