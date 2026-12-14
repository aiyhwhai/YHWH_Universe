import { events } from "./festival.js?v=03d2c254a474";
import { award } from "./progression.js?v=5fd4545253ad";
import { lands, places, venues } from "./rules.js?v=35ac435dfafd";
import { worlds } from "./space.js?v=e1ace96ce950";
import { hoops } from "./aerobatics.js?v=5bc6e66a7b40";
import { badge, charm } from "./charms.js?v=77fbe68f92ee";

// Objectives read the same persistent flags as pickups and badges. A returning
// player can redeem earlier adventures without re-collecting one-time items.
export function quests(done, bag) {
  const first = (prefix, n, start = 0) =>
    Array.from({ length: n }, (_, i) => i + start).filter(
      (i) => !done.has(prefix + i),
    );
  const stars = first("star", 3, 1),
    guides = first("talk", places.length),
    crystals = first("relic", lands.length);
  const community = worlds.flatMap((w, i) =>
    ["computer", "vivapath", "concert"].includes(w.type) ? [i] : [],
  );
  const tour = community.filter((i) => !done.has("port" + i));
  const eggs = first("egg", lands.length + venues.length);
  const games = ["tennis", "circuit", "race", "mail", "dash", "hop"];
  const room = stars[0] ?? 0,
    guide = guides[0] ?? 0;
  const chapter = bag.temple.stages;
  // Keep the original tour and its rewards attainable on old saves.
  const core = worlds.findIndex((w) => w.festival !== undefined);
  const hosts = first("host", events.length);
  const moon = first("moon", core);
  const planets = first("port", core);
  function goal(
    id,
    title,
    mark,
    color,
    n,
    total,
    hint,
    link,
    label,
    xp,
    credits,
  ) {
    return {
      id,
      title,
      mark,
      color,
      n,
      total,
      hint,
      link,
      label,
      xp,
      credits,
      ready: n >= total,
      claimed: done.has("quest-" + id),
    };
  }
  return [
    goal(
      "rescue",
      "Starlight rescue",
      "star",
      "sun",
      3 - stars.length + Number(done.has("hero")),
      4,
      [
        "Return all three stars to GodSheep in Candy Kingdom.",
        "Find the star left of the cinema screen.",
        "Pick up the star beside the reactor.",
        "Visit the clubhouse for the last star.",
      ][room],
      room,
      places[room].name,
      30,
      20,
    ),
    goal(
      "friends",
      "Friends of the flock",
      "herd",
      "mint",
      4 - guides.length,
      4,
      `Meet all four guides. Next up is ${places[guide].who} in ${places[guide].name}.`,
      guide,
      places[guide].name,
      18,
      12,
    ),
    goal(
      "tour",
      "Community tour",
      "screen",
      "rose",
      community.length - tour.length,
      community.length,
      `Collect the gold star at ${worlds[tour[0]]?.name}. Follow the compass when you arrive.`,
      "land-" + tour[0],
      "Warp there",
      36,
      24,
    ),

    goal(
      "wing-cup",
      "Earn your wings",
      "warp",
      "ice",
      3 - first("wing", 3).length,
      3,
      "Clear every Starwing course. Brake into sharp turns and boost on the straights.",
      "starwing",
      "Fly the cup",
      60,
      40,
    ),
    goal(
      "wing-gold",
      "Golden pilot",
      "cup",
      "sun",
      3 - first("goldwing", 3).length,
      3,
      "Hit every gate within the gold target on each Starwing course.",
      "starwing",
      "Chase gold",
      85,
      60,
    ),
    goal(
      "board-duo",
      "Snow to surf",
      "star",
      "rose",
      Number(done.has("snow0")) + Number(done.has("surf0")),
      2,
      "Clear the first downhill run and the first surf break.",
      done.has("snow0") ? "event-surf" : "event-snow",
      done.has("snow0") ? "Surf" : "Snowboard",
      30,
      20,
    ),
    ...events
      .filter((e) => e.levels)
      .map((e) =>
        goal(
          e.id,
          e.name,
          e.icon,
          ["mint", "ice", "rose", "sun"][e.host % 4],
          3 - first(e.id, 3).length,
          3,
          "Finish all three rounds at " + worlds[e.host].name + ".",
          "event-" + e.id,
          "Choose level",
          48,
          32,
        ),
      ),
    goal(
      "hosts",
      "Meet the coaches",
      "herd",
      "mint",
      events.length - hosts.length,
      events.length,
      "Meet the coach at " +
        worlds[events[hosts[0] ?? 0].host].name +
        " for supplies and a tip.",
      "land-" + events[hosts[0] ?? 0].host,
      "Meet coach",
      42,
      25,
    ),
    goal(
      "peak",
      "Mirrorpeak master",
      "crystal",
      "lilac",
      6 - first("chapter", 6).length,
      6,
      "Cross all six stages of Comet Capers, from Orchard Run to Skyglass Finale.",
      "capers",
      "Pick stage",
      76,
      52,
    ),
    ...["port", "moon"].map((key, j) => {
      const missing = first(key, events.length, core);
      const n = missing[0] ?? core;
      return goal(
        "outer" + key,
        j ? "Five new moons" : "Festival passport",
        j ? "moon" : "flag",
        j ? "lilac" : "mint",
        events.length - missing.length,
        events.length,
        (j
          ? "Fly into the moving moon ring above "
          : "Find the outpost star at ") +
          worlds[n].name +
          ".",
        "land-" + n,
        "Warp there",
        50,
        35,
      );
    }),
    goal(
      "sun",
      "Sun crystals",
      "crystal",
      "ice",
      lands.length - crystals.length,
      lands.length,
      `Look for a gold crystal in ${lands[crystals[0]]?.name}. A star magnet draws it closer.`,
      "isle-" + (2 + crystals[0]),
      "Find crystal",
      36,
      24,
    ),
    goal(
      "wings",
      "Skyway gates",
      "warp",
      "lilac",
      hoops.length - first("hoop", hoops.length).length,
      hoops.length,
      "Fly through the gold rings above the kingdom. Each ring refills boost.",
      "launch-gates",
      "Launch",
      44,
      32,
    ),
    goal(
      "flock",
      "A crew of three",
      "ball",
      "rose",
      Math.min(bag.caught.length, 3),
      3,
      "Catch three different wild sheep. Lower their HP before throwing a Rocket Ball.",
      "guide",
      "Find sheep",
      40,
      28,
    ),
    goal(
      "league",
      "All-rounder",
      "cup",
      "sun",
      games.filter((k) => done.has(k)).length,
      games.length,
      "Win Sky Tennis, Rocket Circuit, Ring Rally, Sky Mail, Comet Chase and Macaron Run.",
      "trials",
      "Games",
      50,
      40,
    ),
    goal(
      "lyra",
      "Guardians of Lyra",
      "blade",
      "mint",
      chapter.filter((s) => s.won).length,
      chapter.length,
      "Clear every Lyra chapter. Take a shield and a healing flask, or invite a friend.",
      "shrine",
      "Chapters",
      60,
      40,
    ),
    goal(
      "eggs",
      "Secret stash",
      "eye",
      "rose",
      8 - eggs.length,
      8,
      `Check behind the scenery in ${[...lands, ...venues][eggs[0]]?.name}. Each egg contains crafting supplies.`,
      "isle-" + (2 + eggs[0]),
      "Go there",
      42,
      30,
    ),
    goal(
      "voyage",
      "Across the cosmos",
      "orbit",
      "ice",
      core - planets.length,
      core,
      `Find the first eleven outpost stars. Fly to ${worlds[planets[0]]?.name} next.`,
      "nav-" + planets[0],
      "Fly there",
      65,
      48,
    ),
    goal(
      "moon",
      "Moon chaser",
      "moon",
      "lilac",
      core - moon.length,
      core,
      `Follow the moon signal and pass through the moving ring near ${worlds[moon[0]]?.name}.`,
      "land-" + moon[0],
      "Warp there",
      80,
      60,
    ),
  ];
}
export function redeem(id, done, bag, pilot) {
  const q = quests(done, bag).find((q) => q.id === id);
  if (!q?.ready || q.claimed || !bag.pilots[pilot]) return false;
  done.add("quest-" + q.id);
  award(bag, pilot, q.xp, q.credits, 0, 0);
  return true;
}
export function claimReady(done, bag, pilot) {
  let n = 0;
  for (const q of quests(done, bag))
    if (q.ready && !q.claimed && redeem(q.id, done, bag, pilot)) n++;
  return n;
}
export function missionFilters(article) {
  const tabs = article.querySelector(".missionTabs");
  if (!tabs) return;
  tabs.onclick = (e) => {
    const button = e.target.closest("[data-group]");
    if (!button) return;
    for (const tab of tabs.children)
      tab.setAttribute("aria-pressed", String(tab === button));
    for (const row of article.querySelectorAll("[data-progress]"))
      row.hidden =
        button.dataset.group !== "all" &&
        row.dataset.progress !== button.dataset.group;
  };
}
function card(q) {
  const route =
    typeof q.link === "number"
      ? `data-go="${q.link}"`
      : `data-panel="${q.link}"`;
  const reward = `+${q.xp} XP · ${q.credits} credits`;
  return `<section class="questCard ${q.ready ? "ready" : ""}" data-progress="${q.claimed ? "claimed" : q.ready ? "ready" : q.n ? "active" : "new"}">
 <div class="qHead">${badge(q.mark, q.color)}<div>${q.title}<div class="qBar"><i style="width:${(100 * q.n) / q.total}%"></i></div></div><b>${q.n}/${q.total}</b></div>
 <p>${q.ready ? (q.claimed ? "Mission complete. You collected " + reward + "." : "Mission complete! Collect your pilot’s reward.") : q.hint}</p>
 ${q.claimed ? "" : `<div class="qFoot"><span>${reward}</span>${q.ready ? `<button data-panel="claim-${q.id}">Claim</button>` : `<button ${route} data-track="${q.id}">${q.label} ${charm("next")}</button>`}</div>`}</section>`;
}
export function missionLog(done, bag) {
  const list = quests(done, bag);
  const badges = [
    ["wing0 wing1 wing2", "Flight school"],
    ["goldwing0 goldwing1 goldwing2", "Golden pilot"],
    ["circuit", "Circuit champion"],
    ["turbo", "Six speed pads"],
    ["tennis", "Sky Tennis"],
    ["rally", "Rally · 8 shots"],
    ["ace", "Win 5–0"],
    ["mail", "Sky Mail"],
    ["dash", "Comet Chase"],
    ["race", "Ring Rally"],
    ["hop", "Macaron Run"],
    ["perfect", "Perfect flight"],
    ["champion", "Beat Party Sheep"],
    ["hero", "Star Keeper"],
    ["talk0 talk1 talk2 talk3", "Friend of the flock"],
    ["party crazy", "Rainbow Explorer"],
  ];
  const count = list.filter((q) => q.ready).length;
  const open = list.filter((q) => !q.claimed);
  const ready = open.filter((q) => q.ready).length;
  const active = open.filter((q) => !q.ready && q.n > 0).length;
  const filters = [
    ["all", "All", open.length],
    ["ready", "Ready", ready],
    ["active", "Started", active],
    ["new", "New", open.length - active - ready],
  ];
  return `<section class="atlasUI">
 <div class="mapTop"><div role="status">${charm("cup")}${count}/${list.length} complete</div><button class="chartLink" data-panel="map">${charm("map")}World map</button></div>
 ${open.length ? `<div role="group" aria-label="Filter missions" class="missionTabs">${filters.map(([id, label, n]) => `<button data-group="${id}" aria-pressed="${id === "all"}" ${n ? "" : "disabled"}>${label}<span>${n}</span></button>`).join("")}</div>` : "<p>Every mission complete. All rewards collected!</p>"}
 ${ready > 1 ? `<button class="primary" data-panel="claim-all">Collect all ${ready} rewards</button>` : ""}
 <div class="questList">${open
   .sort(
     (a, b) =>
       Number(b.ready) - Number(a.ready) || b.n / b.total - a.n / a.total,
   )
   .map(card)
   .join("")}</div>
 ${
   list.some((q) => q.claimed)
     ? `<details class="claimed"><summary>Rewards collected · ${list.filter((q) => q.claimed).length}</summary><div class="questList">${list
         .filter((q) => q.claimed)
         .map(card)
         .join("")}</div></details>`
     : ""
 }
 <h3>Badges</h3>
 <div class="awards">${badges
   .map(([key, title]) => {
     const hit = key.split(" ").every((k) => done.has(k));
     return `<strong class="${hit ? "earned" : "pending"}">${hit ? "★" : "☆"} ${title}</strong>`;
   })
   .join("")}</div>
 <p>For Rainbow Explorer, meet CrazySheep in Bounce Bay and Party Sheep in Rainbow Palace.</p>
 <div class="mapRow"><button data-panel="trials">Games</button><button data-panel="atlas">Star chart</button><button data-panel="guide">Wild flock</button></div>
 </section>`;
}
