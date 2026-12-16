import { styleTarget } from "./freestyle.js?v=eef320b34891";
import { cupLink } from "./hangar.js?v=5d3e5759e1c9";
import {
  events,
  entry,
  gameAt,
  openStage,
  targetFor,
  riding,
} from "./festival.js?v=853baad2ba69";
import { worlds } from "./space.js?v=44c72b99e580";
import { charm } from "./charms.js?v=77fbe68f92ee";
import { gear } from "./progression.js?v=c4513488f133";
import { trickBook } from "./trick-book.js?v=64d8043f5b52";
import { loadCoach, medalRow } from "./activity-coach.js?v=773c25ba4054";
import { knownMoves } from "./sports-log.js?v=d57c9c76a112";

const slot = {
  bloom: "Chime",
  surf: "Surfboard",
  snow: "Snowboard",
  pulse: "Shield",
};
const chapterCount = (e, done) =>
  e.levels.filter((_, k) => done.has(e.id + k)).length;
const card = (e, done) =>
  `<button class="eventTile ${e.id}" style="--shine:${e.color}" data-panel="${entry(e)}"><span class="festScape"></span><img src="img/${e.art}.webp" alt=""><span class="caption"><small>${charm(e.icon)} ${worlds[e.host].name}</small><b>${e.name}</b><span class="gemTrail">${e.levels.map((_, k) => `<i class="${done.has(e.id + k) ? "won" : ""}"></i>`).join("")} ${chapterCount(e, done)}/3</span></span></button>`;
const list = [
  [
    "capers",
    "crystal",
    "Comet Capers",
    "6 stages · double jumps and sky islands",
  ],
  ["shrine", "moon", "Lyra", "Four chapters · solo or co-op"],
  ["guide", "herd", "Wild Flock", "Find, battle and catch 12 sheep"],
  ["academy", "ball", "Star Tour", "Tennis academy and training drills"],
  ["serve", "cup", "Sky Tennis", "Quick play and the Candy Cup"],
  ["races", "flag", "Race calendar", "Five worlds · two speed classes"],
  ["grid", "bolt", "Rocket Circuit", "Aurora Rush · two laps"],
  ["play-mail", "compass", "Sky Mail", "Deliver four stars in 48 seconds"],
  ["play-dash", "orbit", "Comet Chase", "Catch seven moving beacons"],
  ["play-race", "warp", "Ring Rally", "Fly through eight out of ten rings"],
  ["play-hop", "spark", "Macaron Run", "Jump across seven moving platforms"],
];
const order = [1, 4, 0, 2];
export function arcade(done, best) {
  const won = loadCoach().medal;
  return `<section class="arcade">
 <div class="gameTop"><b>${charm("star")} Star Festival</b><span>${order.reduce((n, k) => n + chapterCount(events[k], done), 0)}/12 clears</span></div>
 <div class="eventRow">${order.map((k) => card(events[k], done)).join("")}</div>
 <div class="gameShort"><button data-panel="atlas">${charm("orbit")} Star chart</button><button data-panel="craft">${charm("bag")} Craft gear</button><button data-panel="activity">${charm("heart")} Activity</button></div>
 ${cupLink(best)}
 <div class="gameTop"><b>More adventures</b><button data-panel="missions">Missions ${charm("next")}</button></div>
 <div class="classicGames">${list
   .map(([key, icon, title, description], i) => {
     const id = key.replace("play-", ""),
       time = best[id],
       medal = won[id === "grid" ? "circuit" : id === "capers" ? "comet" : id];
     return `<button data-panel="${key}"><span class="gameIcon" style="--shine:${events[i % 5].color}">${charm(icon)}</span><span>${title}<small>${description}${time ? " · " + time.toFixed(1) + "s" : ""}</small></span>${medal ? medalRow(medal) : ""}${charm("next")}</button>`;
   })
   .join(
     "",
   )}</div><div class="gameShort"><button data-panel="profile">Pilot skills</button><button data-panel="help">Controls</button></div></section>`;
}
const medals = (n) =>
  `<span class="prizes" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<span class="${i <= n ? "won" : ""}">${charm("star")}</span>`).join("")}</span>`;
const gameBanner = (e) =>
  `<div class="eventTile eventStory ${e.id}" style="--shine:${e.color}"><span class="festScape"></span><img src="img/${e.art}.webp" alt=""><span class="caption"><small>${charm(e.icon)} ${worlds[e.host].name}</small><b>${e.kind} · 3 levels</b></span></div>`;
function trickGuide(e) {
  if (!riding(e.id)) return "";
  return `<details class="trickGuide"><summary>Trick guide & controls</summary>
  <p>Steer with the stick or A and D. Pull back to brake. Shift or ${e.id === "snow" ? "Tuck" : "Pump"} builds speed and uses a full boost meter.</p>
  <p>Jump with Space. Tap Spin (Z) early for a 360. Push forward for a front flip, pull back for a backflip, or steer hard sideways without Grab for a roll. Hold Spin off a high launch for a 720. Hold Grab (X) in the air and steer left or right for nose and tail grabs. Release before landing.</p>
  <p>${e.id === "snow" ? "On a rail the board drifts off line: steer against the lean shown on the balance bar, and ride off the end level for a clean exit. Red bars have a second rail line beside them. Pop right on a kicker's edge for a perfect pop." : "Watch the coral lip line: pop when the timing bar turns gold for a perfect pop and more air."} Let go of Grab before you land. Practice keeps every heart and shows what went wrong on each landing.</p>
  <p>${e.id === "snow" ? "Hold Grab on a gold rail. Tap Spin to switch stance, lean forward or back to press, or steer left for a 50-50 and right for a lipslide. Lean diagonally for a noseblunt or bluntslide. Chain three stance changes for a rail 540. Jump off and Spin diagonally for a Rodeo or Misty 360." : "Hold Grab near the mint trail inside the barrel. Reverse direction at the lip for a cutback or at the bottom to build speed. Link a bottom turn to a cutback with Grab for a roundhouse. Tap Spin on the crest for a cut-off. Spin diagonally in the air for a twisted flip."} Link different moves within three seconds to build a ×5 multiplier. Repeats earn less. A late rotation breaks the chain.</p></details>${trickBook(e.id, knownMoves(e.id))}`;
}
export function eventPage(e, done, best, pilot, bag, free = false) {
  // free is true for freestyle, or "practice" for practice runs.
  const practice = free === "practice";
  const id = pilot.slots[slot[e.id]];
  const equip = gear[id]
    ? gear[id].name + " · Rank " + bag.ranks[id]
    : "Craft " + gear.find((g) => g.recipe && g.slot === slot[e.id]).name;
  return `<section class="arcade">${gameBanner(e)}
 ${riding(e.id) ? `<div class="gameShort rideTabs"><button aria-pressed="${!free}" data-panel="event-${e.id}">Course</button><button aria-pressed="${free === true}" data-panel="freestyle-${e.id}">Freestyle</button><button aria-pressed="${practice}" data-panel="practice-${e.id}">Practice</button></div>` : ""}
 <p>${practice ? "No hearts to lose and no score to beat. Ride any level, try every move and read the coach after each landing." : free ? "Finish with the target style score. Link tricks, grabs and clean landings. " + (e.id === "surf" ? "Ride inside barrels to earn extra points." : "Grind the gold rails and launch off kickers.") : e.tips}</p>
 <div class="festivalLevels">${e.levels
   .map((name, i) => {
     const key = (free ? "style" : "") + e.id + i,
       unlocked = free || openStage(e, i, done);
     if (practice)
       return `<button data-panel="practice-${e.id}-${i}"><b>${i + 1}</b><span>${name}<small>Practice · no hearts lost</small></span></button>`;
     if (free)
       return `<button data-panel="style-${e.id}-${i}"><b>${i + 1}</b><span>${name}<small>${styleTarget(e.id, i)} pts${best[key] ? " · best " + best[key] : ""}</small></span>${medals(best["stars" + key] || 0)}</button>`;
     return `<button data-panel="start-${e.id}-${i}" ${unlocked ? "" : "disabled"}>
 <b>${i + 1}</b><span>${name}<small>${unlocked ? targetFor(e.id, i) + " " + e.label.toLowerCase() + (best[key] ? " · best " + best[key].toFixed(1) + "s" : "") : "Finish " + e.levels[i - 1]}</small></span>${unlocked ? medals(best["stars" + key] || 0) : charm("lock")}</button>`;
   })
   .join("")}</div>
 ${trickGuide(e)}
 <div class="gameShort"><button data-panel="land-${e.host}">${charm("warp")} Visit island</button><button data-panel="trials">All games</button></div>
 <button class="equipEvent" data-panel="craft">${charm("bag")} ${equip} ${charm("next")}</button>
 <small>${practice ? "Practice runs keep no records and pay nothing." : free ? "Reach the target for bronze, 1½ times for silver or double it for gold." : riding(e.id) ? "Earn three stars by finishing with full hearts and missing at most one target." : "Keep all your hearts for three stars."}</small>
 </section>`;
}
export function eventSummary(r, b, best) {
  const e = gameAt(r.mode),
    key = r.mode + r.stage;
  const extras = riding(e.id)
    ? `<p>${r.pops ? "Perfect pops " + r.pops + " · " : ""}${e.id === "snow" ? "Clean exits " + (r.cleanExits || 0) + " · " : ""}Moves landed ${r.learned?.length || 0}${r.fresh?.length ? " · New: " + r.fresh.join(", ") : ""}</p>`
    : "";
  if (r.practice)
    return `<section class="arcade"><div class="festivalRecap"><b>${e.levels[r.stage]} · Practice</b><span>${r.style} style · ${r.seconds.toFixed(1)}s</span><small>${r.bestMove ? "Best · " + r.bestMove + " " + r.peak + " pts" : "Try a jump and a grab"}</small></div>${extras}
 <div class="gameShort">${b("Practice again", "practice-" + e.id + "-" + r.stage)}${b("Level select", "practice-" + e.id)}</div>
 ${b("Course", entry(e))}${b("Freestyle", "freestyle-" + e.id)}</section>`;
  return `<section class="arcade"><div class="festivalRecap">${medals(r.stars)}<b>${e.levels[r.stage]}</b><span>${r.freestyle ? r.style + " / " + r.styleGoal + " pts" : e.label + " " + r.score + "/" + r.goal} · ${r.seconds.toFixed(1)}s</span>
 <small>${r.freestyle ? (r.record ? "New style record" : "Best · " + (best["style" + key] || 0) + " pts") : (r.style ? r.style + " style · " : "") + "Best streak " + r.longest}${!r.freestyle && best[key] ? " · Best time " + best[key].toFixed(1) + "s" : ""}</small></div>
 ${riding(e.id) ? `<p>${r.bestMove || "Best trick"} · ${r.peak || 0} pts &nbsp; ${e.id === "surf" ? "Barrel" : "Rail"} time · ${(r.barrelTime || r.grindTime || 0).toFixed(1)}s</p>` : ""}
 ${extras}
 ${r.won && r.stage < 2 ? b("Next · " + e.levels[r.stage + 1], (r.freestyle ? "style-" : "start-") + e.id + "-" + (r.stage + 1)) : ""}
 <div class="gameShort">${b("Try again", (r.freestyle ? "style-" : "start-") + e.id + "-" + r.stage)}${b("Level select", r.freestyle ? "freestyle-" + e.id : entry(e))}</div>
 ${b("All games", "trials")}</section>`;
}
export function eventPause(mode, stage, b, free = false) {
  const e = gameAt(mode);
  if (free === "practice")
    return [
      e.name + " · Practice",
      `<section class="arcade">${gameBanner(e)}${trickGuide(e)}${b("Resume · " + e.levels[stage], "resume")}<div class="gameShort">${b("Restart", "practice-" + mode + "-" + stage)}${b("All games", "trials")}</div></section>`,
    ];
  return [
    e.name,
    `<section class="arcade">${gameBanner(e)}<p>${e.tips}</p>${trickGuide(e)}${b("Resume · " + e.levels[stage], "resume")}<div class="gameShort">${b("Restart", (free ? "style-" : "start-") + mode + "-" + stage)}${b("All games", "trials")}</div>${b("Leave for " + worlds[e.host].name, "land-" + e.host)}</section>`,
  ];
}
