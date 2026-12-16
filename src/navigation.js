import { byCloud } from "./cloud-travel.js?v=29609b389777";
import { events as festivalEvents } from "./festival.js?v=0f6563cf9174";
import { charm, badge } from "./charms.js?v=77fbe68f92ee";
import {
  places,
  lands,
  isles,
  venues,
  region,
} from "./rules.js?v=b2eb0fcd8fb8";
import { worlds } from "./space.js?v=44c72b99e580";
import { portGames, courts, tracks } from "./galaxy.js?v=3841afde0877";

// Grid order matches the walkable bridges. IDs are the existing travel/save IDs.
const grid = [2, 3, 4, 0, -1, 1, 5, 6, 7];
const art = [
  ["smile", "rose"],
  ["star", "sun"],
  ["spark", "ice"],
  ["flag", "lilac"],
  ["orbit", "mint"],
  ["leaf", "rose"],
  ["coin", "sun"],
  ["crystal", "ice"],
  ["ball", "mint"],
  ["bolt", "rose"],
];
const label = (i) =>
  i === -1
    ? places[0].name
    : (isles[i]?.place ?? lands[i - 2]?.name ?? venues[i - 8].name);
const destination = (i) =>
  i === -1 ? 'data-go="0"' : `data-panel="isle-${i}"`;

export function locationIndex({ where, room, peers = [] }) {
  const at = (zone, pos) =>
    zone === 0 && pos ? region(pos.x, pos.z) : places[zone]?.name;
  const here =
    room === 0 && where && byCloud(where)
      ? "Cloudspire"
      : room === 0 && where?.y > 3
        ? "In flight"
        : at(room, where);
  const visitors = new Map();
  for (const p of peers) {
    const place = at(p.zone, p);
    if (place) visitors.set(place, (visitors.get(place) || 0) + 1);
  }
  return { here, visitors };
}
function markers({ here, visitors }, name) {
  const count = visitors.get(name);
  return (
    (here === name ? '<span class="youTag">You</span>' : "") +
    (count
      ? `<span class="guestTag" aria-label="${count} other players">${charm("herd")}${count}</span>`
      : "")
  );
}
const options = [
  ["island-speed","flag","sun","Sheep for Speed","Vehicle workshop & racing"],
  ["island-pool", "ball", "mint", "Moonpool Club", "Snooker & 8-ball"],
  ["island-viva", "leaf", "mint", "VivaPath Island", "Meet Mahdiya"],
  ["venue", "play", "rose", "YouTube Planet", "Watch together"],
  ["terminal", "screen", "ice", "Big Computer Island", "Browse the web"],
  ["shrine", "moon", "lilac", "Lyra", "Chapters & co-op"],
  ["guide", "herd", "sun", "Wild flock", "Find a sheep"],
];
export function worldMap(state) {
  const { done } = state;
  const index = locationIndex(state);
  const pin = (i) => {
    const [mark, color] = art[i] || ["home", "sun"];
    const crystal = i >= 2 && i < 8;
    const found = crystal && done.has("relic" + (i - 2));
    const extra =
      i === 5 ? "Store" : i === 7 ? "Workshop" : i === 6 ? "Markets" : "";
    return `<button ${destination(i)} class="mapPin ${index.here === label(i) ? "current" : ""}">
 <span class="mapDisk">${badge(mark, color)}${crystal ? `<span class="crystalTag ${found ? "found" : ""}" aria-label="${found ? "Crystal collected" : "Find crystal"}">${charm(found ? "check" : "crystal")}</span>` : ""}</span>
 <span class="mapName">${label(i)}</span>${extra ? `<small>${extra}</small>` : ""}
 <span class="mapTags">${markers(index, label(i))}</span></button>`;
  };
  return `<section class="atlasUI">
 <div class="mapTop"><div>${charm("point")}${index.here || "Candy Cosmos"}</div><button class="chartLink" data-panel="atlas">${charm("orbit")} Star chart ${charm("next")}</button></div>
 <div class="cloudRoute"><button data-panel="cloudspire"><img src="img/aureus.gif" alt=""><span>Cloudspire <small>Aureus · 1M $YHWH</small></span></button>${index.here === "Cloudspire" ? '<button data-go="0">To plaza</button>' : '<button data-panel="cloud-flight">Fly there</button>'}</div>
 <div class="mapLayout">
 <div class="homeGrid"><div class="cosmic board">
 <svg class="bridges" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="arc"><stop stop-color="#ff69ad"/><stop offset=".35" stop-color="#ffde88"/><stop offset=".66" stop-color="#5af7ee"/><stop offset="1" stop-color="#ae8aff"/></linearGradient></defs>
 <path d="M50 50H250V250H50ZM0 150H300M150 50V250" fill="none" stroke="url(#arc)" stroke-width="5"/>
 <path d="M50 50H250V250H50ZM0 150H300M150 50V250" fill="none" stroke="white" stroke-width="1.8" stroke-dasharray="2 5"/>
 </svg>${grid.map(pin).join("")}</div>
 <div class="mapLegend">${charm("crystal")} ${lands.filter((_, i) => done.has("relic" + i)).length}/6 crystals <span>Pick an island to warp</span></div>
 <div class="mapRow">${venues.map(({ name }, i) => `<button ${destination(i + 8)}>${charm(art[i + 8][0])}${name}${markers(index, name)}</button>`).join("")}</div>
 <div class="mapRow">${places
   .slice(1)
   .map(
     ({ name }, i) =>
       `<button data-go="${i + 1}">${charm(["film", "flask", "herd"][i])}${name}${markers(index, name)}</button>`,
   )
   .join("")}</div>
 </div>
 <div class="ports"><button class="festivalMap" data-panel="trials">${badge("wave", "mint")}<span>Star Festival<small>Surf, snowboard & more</small></span>${charm("next")}</button>${options.map(([key, icon, color, title, hint]) => `<button data-panel="${key}">${badge(icon, color)}<span>${title}<small>${hint}</small></span>${markers(index, title)}${charm("next")}</button>`).join("")}
 <div class="mapRow"><button data-panel="trials">${charm("play")}Games</button><button data-panel="missions">${charm("flag")}Missions</button></div>
 </div></div></section>`;
}
const xy = ({ x, z }) => `left:${50 + x / 6}%;top:${52 + z / 6}%`;
function routePreview(i, done) {
  const w = worlds[i];
  const court = courts.find((c) => c?.port === i);
  const race = tracks.find((t) => t.port === i);
  const events = portGames(i);
  const f = festivalEvents[w.festival];
  const [mark, title, hint, art] = f
    ? [f.icon, f.name, f.tips, f.art + ".webp"]
    : court
      ? [
          "ball",
          "Play against " + court.name,
          court.hint,
          {
            astro: "album-astronaut",
            coat: "album-coat",
            party: "album-candy",
            god: "yhwh",
          }[court.pilot] + ".webp",
        ]
      : race
        ? ["flag", race.name, race.hint, null]
        : {
            speed:["flag","Sheep for Speed","Buy, tune and race cars and SpaceSheeps. Pick a vehicle to enter the Street or Orbit cup.",null],
            pool: [
              "ball",
              "Moonpool Club",
              "Snooker against the computer, practice and trick shots, and the online 8-ball house table.",
              null,
            ],
            vivapath: [
              "leaf",
              "Meet Mahdiya",
              "Explore the VivaPath prototype, view the presentation and discover ways to contribute.",
              "mahdiya.png",
            ],
            concert: [
              "play",
              "YouTube Planet",
              "Join the big screen and pick a track together. Keep the player with you while you explore.",
              null,
            ],
            computer: [
              "screen",
              "Big Computer",
              "Open the virtual browser or share a tab privately on a supported desktop.",
              "album-bubble.webp",
            ],
          }[w.type];
  const activities = events.filter(
    (g) =>
      f || ["Tennis", "Race", "Adventure", "Project", "Pool","Motors"].includes(g.kind),
  );
  return `<section class="routePreview" style="--planet:${w.color}">
 <div class="routeBanner">${art ? `<img alt="" src="img/${art}">` : badge(mark, "sun")}<div>${title}<p>${hint}</p></div></div>
 <div class="routeMedals">${[
   ["port", "star", "Outpost star"],
   ["moon", "moon", "Moon signal"],
 ]
   .map(
     ([key, icon, name]) =>
       `<span class="${done.has(key + i) ? "collected" : ""}">${charm(icon)}<span>${name}<small>${done.has(key + i) ? "Collected" : "To find"}</small></span></span>`,
   )
   .join("")}</div>
 ${activities.map((g) => `<button data-panel="${g.link}">${charm(g.kind === "Project" ? "leaf" : "play")} ${g.kind === "Project" ? "View VivaPath" : g.name} ${charm("next")}</button>`).join("")}
 </section>`;
}

export function starChart(state) {
  const index = locationIndex(state);
  const { room, where, done } = state;
  const start = room === 0 && where ? where : { x: 0, z: 0 };
  const row = (w, i) => {
    const events = portGames(i);
    const distance = Math.round(Math.hypot(w.x - start.x, w.z - start.z));
    const signals =
      (done.has("port" + i) ? "★ " : "") + (done.has("moon" + i) ? "☾ " : "");
    return `<div class="portCard" data-port="${i}" data-kinds="${events.map((g) => g.kind).join(" ")}" style="--planet:${w.color}">
  <div class="portInfo"><b>${i + 1}</b><div>${w.name} ${markers(index, w.name)}<small>${events.map((g) => g.name).join(" · ")}</small></div><span>${signals}${distance} m</span></div>
  <div class="mapRow"><button data-panel="nav-${i}" aria-label="Fly to ${w.name}">${charm("compass")} Fly</button>
  <button data-panel="land-${i}" aria-label="Warp to ${w.name}">${charm("warp")} Warp</button></div></div>`;
  };
  return `<section class="atlasUI mapLayout starChart">
 <div class="plot">
 <div class="cosmic skyPlot">
 <svg viewBox="0 0 600 600" class="bridges" aria-hidden="true">
 ${[78, 170, 215, 275, 326].map((r) => `<circle cx="300" cy="312" r="${r}" fill="none" stroke="#dedaff55" stroke-dasharray="4 7" stroke-width="2"/>`).join("")}
 <path class="trackLine" stroke="#ffffab" stroke-width="3" stroke-dasharray="5 6" fill="none"/>
 </svg>
 <button class="planetPin" data-go="0" style="left:50%;top:52%;--planet:#ffc654" aria-label="Return to Candy Kingdom">${charm("home")}</button>
 ${worlds.map((w, i) => `<button class="planetPin ${w.festival !== undefined ? "festivalPin" : ""}" data-pin="${i}" style="${xy(w)};--planet:${w.color}" aria-pressed="false" aria-label="Show ${w.name}" title="${w.name}">${i + 1}</button>`).join("")}
 <span class="chartSelf" style="${xy(start)}" aria-hidden="true"></span>
 </div>
 <div class="mapLegend">${charm("moon")} ${worlds.filter((_, i) => done.has("moon" + i)).length}/${worlds.length} moons <span>★ ${worlds.filter((_, i) => done.has("port" + i)).length}/${worlds.length} outpost stars</span></div>
 <p>Pick a planet or search by activity. <b>Fly</b> guides your pack to a landing. Steer to take over, or <b>Warp</b> to skip the flight.</p>
 <div class="mapRow"><button data-panel="map">${charm("map")}World map</button><button data-panel="missions">${charm("flag")}Missions</button></div>
 </div>
 <div class="portIndex"><div class="searchBar"><input type="search" aria-label="Find a destination or activity" placeholder="Find a planet, tennis, race…" autocomplete="off"/><button data-reset>All</button></div>
 <div class="destinations">${worlds.map(row).join("")}<div class="routeDetails" hidden></div><p class="emptyRoute" role="status" hidden>No matches. Try “tennis” or “VivaPath”.</p></div>
 </div></section>`;
}
export function chartControls(article, state) {
  const input = article.querySelector(".portIndex input");
  const line = article.querySelector(".trackLine");
  const cards = [...article.querySelectorAll("[data-port]")];
  const pins = [...article.querySelectorAll("[data-pin]")];
  const start = state.room === 0 && state.where ? state.where : { x: 0, z: 0 };
  function show(i = -1) {
    const q = input.value.trim().toLowerCase();
    cards.forEach((card, j) => {
      const matches =
        i >= 0
          ? i === j
          : (card.textContent + " " + card.dataset.kinds)
              .toLowerCase()
              .includes(q);
      card.hidden = !matches;
      pins[j].classList.toggle("dim", !matches);
      pins[j].setAttribute("aria-pressed", String(i === j));
    });
    article.querySelector(".emptyRoute").hidden = cards.some((c) => !c.hidden);
    article.querySelector(".destinations").scrollTop = 0;
    const filtered = cards.filter((c) => !c.hidden);
    const selected =
      filtered.length === 1 ? Number(filtered[0].dataset.port) : -1;
    const preview = article.querySelector(".routeDetails");
    preview.hidden = selected < 0;
    preview.innerHTML = selected < 0 ? "" : routePreview(selected, state.done);
    const w = worlds[selected];
    line.setAttribute(
      "d",
      w ? `M${300 + start.x} ${312 + start.z}L${300 + w.x} ${312 + w.z}` : "",
    );
  }
  pins.forEach(
    (pin, i) =>
      (pin.onclick = () => {
        input.value = "";
        if (pin.getAttribute("aria-pressed") === "true") return show();
        show(i);
        cards[i].scrollIntoView({ block: "nearest" });
      }),
  );
  input.oninput = () => show();
  article.querySelector("[data-reset]").onclick = () => {
    input.value = "";
    show();
    input.focus();
  };
}
