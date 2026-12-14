import { award } from "./progression.js?v=2fa8b016b81d";
import { lands, places, venues } from "./rules.js?v=095544fbc059";
import { worlds } from "./space.js?v=bbcc25101deb";
import { hoops } from "./aerobatics.js?v=337fd2ebfde1";
import { badge, charm } from "./charms.js?v=0137473be930";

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
  const moon = first("moon", worlds.length);
  const planets = first("port", worlds.length);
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
      worlds.length - planets.length,
      worlds.length,
      `Find a star at every outpost. Fly to ${worlds[planets[0]]?.name} next.`,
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
      worlds.length - moon.length,
      worlds.length,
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
function card(q) {
  const route =
    typeof q.link === "number"
      ? `data-go="${q.link}"`
      : `data-panel="${q.link}"`;
  const reward = `+${q.xp} XP · ${q.credits} credits`;
  return `<section class="questCard ${q.ready ? "ready" : ""}">
 <div class="qHead">${badge(q.mark, q.color)}<div>${q.title}<div class="qBar"><i style="width:${(100 * q.n) / q.total}%"></i></div></div><b>${q.n}/${q.total}</b></div>
 <p>${q.ready ? (q.claimed ? "Mission complete. You collected " + reward + "." : "Mission complete! Collect your pilot’s reward.") : q.hint}</p>
 ${q.claimed ? "" : `<div class="qFoot"><span>${reward}</span>${q.ready ? `<button data-panel="claim-${q.id}">Claim</button>` : `<button ${route} data-track="${q.id}">${q.label} ${charm("next")}</button>`}</div>`}</section>`;
}
export function missionLog(done, bag) {
  const list = quests(done, bag);
  const badges = [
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
  return `<section class="atlasUI">
 <div class="mapTop"><div role="status">${charm("cup")}${count}/${list.length} complete</div><button class="chartLink" data-panel="map">${charm("map")}World map</button></div>
 <div class="questList">${list
   .filter((q) => !q.claimed)
   .sort((a, b) => Number(b.ready) - Number(a.ready))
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
