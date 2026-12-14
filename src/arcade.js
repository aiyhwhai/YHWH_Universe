import { cupLink } from "./hangar.js?v=728d53fd70e8";
import {
  events,
  entry,
  gameAt,
  openStage,
  targetFor,
  riding,
} from "./festival.js?v=24e2eb3bf0ba";
import { worlds } from "./space.js?v=e1ace96ce950";
import { charm } from "./charms.js?v=ebaf7e697195";
import { gear } from "./progression.js?v=e096080afb0d";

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
  return `<section class="arcade">
 <div class="gameTop"><b>${charm("star")} Star Festival</b><span>${order.reduce((n, k) => n + chapterCount(events[k], done), 0)}/12 clears</span></div>
 <div class="eventRow">${order.map((k) => card(events[k], done)).join("")}</div>
 <div class="gameShort"><button data-panel="atlas">${charm("orbit")} Star chart</button><button data-panel="craft">${charm("bag")} Craft gear</button><button data-panel="activity">${charm("heart")} Activity</button></div>
 ${cupLink(best)}
 <div class="gameTop"><b>More adventures</b><button data-panel="missions">Missions ${charm("next")}</button></div>
 <div class="classicGames">${list
   .map(([key, icon, title, description], i) => {
     const time = best[key.replace("play-", "")];
     return `<button data-panel="${key}"><span class="gameIcon" style="--shine:${events[i % 5].color}">${charm(icon)}</span><span>${title}<small>${description}${time ? " · " + time.toFixed(1) + "s" : ""}</small></span>${charm("next")}</button>`;
   })
   .join(
     "",
   )}</div><div class="gameShort"><button data-panel="profile">Pilot skills</button><button data-panel="help">Controls</button></div></section>`;
}
const medals = (n) =>
  `<span class="prizes" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<span class="${i <= n ? "won" : ""}">${charm("star")}</span>`).join("")}</span>`;
const gameBanner = (e) =>
  `<div class="eventTile eventStory ${e.id}" style="--shine:${e.color}"><span class="festScape"></span><img src="img/${e.art}.webp" alt=""><span class="caption"><small>${charm(e.icon)} ${worlds[e.host].name}</small><b>${e.kind} · 3 levels</b></span></div>`;
export function eventPage(e, done, best, pilot, bag) {
  const id = pilot.slots[slot[e.id]];
  const equip = gear[id]
    ? gear[id].name + " · Rank " + bag.ranks[id]
    : "Craft " + gear.find((g) => g.recipe && g.slot === slot[e.id]).name;
  return `<section class="arcade">${gameBanner(e)}
 <p>${e.tips}</p>
 <div class="festivalLevels">${e.levels
   .map((name, i) => {
     const key = e.id + i,
       unlocked = openStage(e, i, done);
     return `<button data-panel="start-${e.id}-${i}" ${unlocked ? "" : "disabled"}>
 <b>${i + 1}</b><span>${name}<small>${unlocked ? targetFor(e.id, i) + " " + e.label.toLowerCase() + (best[key] ? " · best " + best[key].toFixed(1) + "s" : "") : "Finish " + e.levels[i - 1]}</small></span>${unlocked ? medals(best["stars" + key] || 0) : charm("lock")}</button>`;
   })
   .join("")}</div>
 <div class="gameShort"><button data-panel="land-${e.host}">${charm("warp")} Visit island</button><button data-panel="trials">All games</button></div>
 <button class="equipEvent" data-panel="craft">${charm("bag")} ${equip} ${charm("next")}</button>
 <small>${riding(e.id) ? "Earn three stars by finishing with full hearts and missing at most one target." : "Keep all your hearts for three stars."}</small>
 </section>`;
}
export function eventSummary(r, b, best) {
  const e = gameAt(r.mode),
    key = r.mode + r.stage;
  return `<section class="arcade"><div class="festivalRecap">${medals(r.stars)}<b>${e.levels[r.stage]}</b><span>${e.label} ${r.score}/${r.goal} · ${r.seconds.toFixed(1)}s</span>
 <small>${r.style ? r.style + " style · " : ""}Best streak ${r.longest}${best[key] ? " · Best time " + best[key].toFixed(1) + "s" : ""}</small></div>
 ${r.won && r.stage < 2 ? b("Next · " + e.levels[r.stage + 1], "start-" + e.id + "-" + (r.stage + 1)) : ""}
 <div class="gameShort">${b("Try again", "start-" + e.id + "-" + r.stage)}${b("Level select", entry(e))}</div>
 ${b("All games", "trials")}</section>`;
}
export function eventPause(mode, stage, b) {
  const e = gameAt(mode);
  return [
    e.name,
    `<section class="arcade">${gameBanner(e)}<p>${e.tips}</p>${b("Resume · " + e.levels[stage], "resume")}<div class="gameShort">${b("Restart", "start-" + mode + "-" + stage)}${b("All games", "trials")}</div>${b("Leave for " + worlds[e.host].name, "land-" + e.host)}</section>`,
  ];
}
