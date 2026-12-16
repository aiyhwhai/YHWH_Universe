import { cupLink } from "./hangar.js?v=5d3e5759e1c9";
import { present } from "./listening.js?v=f6fbd8e4c70d";
import { badge, charm } from "./charms.js?v=77fbe68f92ee";
import { cast } from "./rules.js?v=b2eb0fcd8fb8";
import { stats } from "./progression.js?v=c4513488f133";
import { wild, power, elements } from "./wild.js?v=065088391fbe";

const row = (key, name, mark, color, caption = "", attrs = "") =>
  `<button class="lane" data-panel="${key}" ${attrs}>${badge(mark, color)}<span>${name}${caption ? `<small>${caption}</small>` : ""}</span>${charm("next")}</button>`;
const feature = (key, name, caption, art, style) =>
  `<button class="feature ${style}" data-panel="${key}">${art ? `<img src="img/${art}" alt="">` : '<span class="aquaPlanet"></span>'}<span><small>${caption}</small>${name}</span></button>`;

export function dashboard(bag, i, room, online, best = {}, buddy = null) {
  const p = bag.pilots[i],
    { level } = stats(bag, i);
  const next = wild.find((w) => !bag.caught.includes(w.key)) || wild[0];
  return `<button class="identity" data-panel="flock"><img src="img/${cast[i][2]}" alt=""><span><b>${cast[i][1]}</b><small>Level ${level} · ${level === 10 ? "Max level" : (p.xp % 60) + " / 60 XP"}</small><span class="progress"><span style="width:${level === 10 ? 100 : ((p.xp % 60) / 60) * 100}%"></span></span></span><span class="bank">${charm("coin")} ${bag.credits}<small>Credits</small></span></button>
 ${cupLink(best)}
 <button class="festivalLink" data-panel="garage"><img src="img/astro.gif" alt=""><span>Sheep for Speed<small>Cars, SpaceSheeps & tuning</small></span>${charm("next")}</button>
 <button class="festivalLink" data-panel="trials"><img alt="" src="img/sleet.webp"><span>Star Festival<small>Snowboard, surf & play</small></span>${charm("next")}</button>
 <div class="features">${feature("guide", "Wild Flock", bag.caught.length + " / 12 caught", next.key + ".webp", "candy")}${feature("shrine", "Lyra", bag.temple.won ? bag.temple.stages.filter((s) => s.won).length + " / 4 cleared" : bag.temple.keys.length + " / 3 seals", "", "water")}</div>
 <button class="projectLane" data-panel="island-viva"><img src="img/mahdiya.png" alt=""><span><small>Community projects</small>VivaPath Island</span>${charm("next")}</button>
 <div class="lanes">
 ${row("buddies", "Companion", "herd", "mint", buddy === null ? "Choose a sheep" : cast[buddy][1])}
 ${row("activity", "My activity", "heart", "rose")}
 ${row("account", "Pilot account", "guard", "mint")}
 ${row("map", "World map", "map", "ice")}
 ${row("missions", "Missions", "cup", "sun")}

 ${row("carry", "Gear & forge", "bag", "lilac")}
 ${row("profile", "Skills & store", "bolt", "sun")}
 ${online ? row("live-settings", "Live Flock", "herd", "mint") : ""}
 ${row("cinema", "Sheepflix", "film", "rose")}
 ${row("settings", "Settings", "settings", "ice")}
 </div>
 <div class="menuFoot">${room >= 0 ? '<button data-go="-1">' + charm("home") + "Home</button>" : ""}<button data-panel="help">${charm("guide")}Controls</button><a href="https://t.me/+bZVNKXLy4b8zNzI0" target="_blank" rel="noopener">Telegram</a><a href="https://x.com/aiyhwhai" target="_blank" rel="noopener">X</a></div>`;
}

export function readOptions(value = {}) {
  const pct = (n, fallback, min, max) =>
    Number.isInteger(n) && n >= min && n <= max ? n : fallback;
  return {
    volume: pct(value?.volume, 80, 0, 100),
    sensitivity: pct(value?.sensitivity, 100, 40, 180),
    fast: value?.fast === true,
    hints: value?.hints !== false,
    enabled: value?.enabled === true,
  };
}
export function preferences(opts, eco, still, enabled, music) {
  const toggle = (key, name, caption, active, mark, color) =>
    `<button data-panel="${key}" role="switch" aria-checked="${active}" class="pref">${badge(mark, color)}<span>${name}<small>${caption}</small></span><span class="toggle"></span></button>`;
  const slider = (key, name, min, max) =>
    `<label class="dial"><span>${name}</span><input aria-label="${name}" data-range="${key}" type="range" min="${min}" max="${max}" step="5" value="${opts[key]}" style="--pct:${((opts[key] - min) * 100) / (max - min)}%"><output>${opts[key]}%</output></label>`;
  return `<div class="preferences">
 <section><h3>Sound & camera</h3>
 <button data-panel="music" class="pref radioPref">${badge("radio", "rose")}<span>Music · Rocket Radio<small>${music ? "On air · Tune or pause" : "Game stations and YouTube Mix"}</small></span>${charm("next")}</button>
 ${toggle("sound", "Sound effects", "Flight, moves and rewards", enabled, "sound", "rose")}
 ${slider("volume", "Effects volume", 0, 100)}${slider("sensitivity", "Camera speed", 40, 180)}</section>
 <section><h3>Display</h3>
 ${toggle("eco", "Eco graphics", "Lower resolution for smoother play", eco, "screen", "mint")}
 ${toggle("motion", "Reduce motion", "Limit camera effects and action animations", still, "eye", "ice")}</section>
 <section><h3>Wild battles</h3>
 ${toggle("fast", "Quick turns", "Shorter attacks and throws", opts.fast, "bolt", "sun")}
 ${toggle("hints", "Move previews", "Show damage and knockout warnings", opts.hints, "spark", "lilac")}</section></div>
 <div class="menuFoot"><button data-panel="help">${charm("guide")}Controls</button><button data-panel="lab">${charm("spark")}Rocket trails</button></div>`;
}

export function controls() {
  const cards = [
    [
      "Moving around",
      "map",
      "mint",
      [
        ["WASD", "Walk or steer with the stick"],
        ["Space", "Hold to jump higher. Tap twice for a jet jump"],
        ["Shift", "Run"],
        ["E", "Talk or interact"],
        ["T", "Open room chat in Live Flock"],
        ["C", "Reset the camera. Drag to turn"],
        ["P", "Photo mode while exploring. Drag to orbit and pinch to zoom"],
        ["B", "Use your pickup"],
        ["M", "World map"],
        ["L", "Live Flock"],
      ],
    ],
    [
      "Flying",
      "orbit",
      "ice",
      [
        ["F", "Take off or land"],
        ["Space / Q", "Rise or descend"],
        ["Shift", "Boost"],
        ["E", "Barrel roll"],
        ["G", "Cruise"],
        ["B", "Brake"],
        ["V", "Change camera"],
        ["Z / X", "Turn"],
        ["I / J", "Look up or down"],
      ],
    ],
    [
      "Wild Flock",
      "ball",
      "rose",
      [
        ["H", "Open the field guide"],
        ["1", "Soft bop leaves at least 1 HP"],
        ["2", "Signature power"],
        ["3", "Brace and heal"],
        ["4", "Throw a Rocket Ball at 30% HP or lower"],
        ["T", "Switch pilots"],
        ["10% HP", "Guaranteed catch"],
      ],
    ],
    [
      "Lyra",
      "moon",
      "lilac",
      [
        ["Space", "Cast at the closest rival"],
        ["Shift", "Roll"],
        ["E", "Use your utility"],
        ["Q", "Nova clears enemy stars and casts a ring of light"],
        ["Tap", "Move to a named gate or tile"],
      ],
    ],
    [
      "Arcade",
      "cup",
      "sun",
      [
        ["Esc / P", "Pause a solo game. Resume, retry or leave from the menu."],
        ["R", "Retry a challenge"],
        ["Starwing", "Steer towards the dot. Shift boosts and Space brakes."],
        ["Tennis", "Space to hit, X to slice and Shift to dash"],
        ["Circuit", "Steer with A and D. E activates an item"],
      ],
    ],
  ];
  return (
    "<p>Use the on-screen controls or these keyboard shortcuts. Progress saves in this browser.</p>" +
    cards
      .map(
        ([name, mark, color, keys], i) =>
          `<details ${i === 0 ? "open" : ""}><summary>${badge(mark, color)}${name}${charm("next")}</summary>${keys.map(([k, d]) => `<div><kbd>${k}</kbd><span>${d}</span></div>`).join("")}</details>`,
      )
      .join("")
  );
}

const categories = {
  viva: ["leaf", "mint"],
  "viva-pitch": ["guide", "sun"],
  "viva-app": ["screen", "mint"],
  "viva-join": ["herd", "rose"],
  music: ["radio", "rose"],
  forge: ["blade", "rose"],
  starwing: ["warp", "ice"],
  buddies: ["herd", "rose"],
  "solo-pause": ["play", "mint"],
  menu: ["star", "sun"],
  settings: ["settings", "ice"],
  gear: ["bag", "rose"],
  carry: ["bag", "rose"],
  profile: ["bolt", "sun"],
  shop: ["coin", "sun"],
  craft: ["warp", "mint"],
  map: ["map", "mint"],
  activity: ["heart", "rose"],
  account: ["guard", "mint"],
  missions: ["cup", "sun"],
  guide: ["ball", "rose"],
  shrine: ["moon", "mint"],
  help: ["guide", "ice"],
  flock: ["herd", "rose"],
  finish: ["cup", "sun"],
  atlas: ["orbit", "lilac"],
  album: ["eye", "lilac"],
  token: ["coin", "sun"],
  cinema: ["film", "rose"],
  lab: ["spark", "mint"],
  grid: ["flag", "rose"],
  serve: ["ball", "ice"],
  trials: ["play", "lilac"],
  live: ["herd", "mint"],
};
const group = (k) =>
  k.startsWith("look-")
    ? "flock"
    : k.startsWith("field-")
      ? "guide"
      : k.startsWith("art-")
        ? "album"
        : k;
export function panels(dialog, article, open) {
  let history = [],
    current = "",
    returning = null;
  const back = dialog.querySelector("#panelBack"),
    close = dialog.querySelector("#close");
  back.innerHTML = charm("back");
  close.innerHTML = charm("close");
  function reset() {
    history = [];
    current = "";
    returning = null;
    delete dialog.dataset.page;
    back.hidden = true;
  }
  dialog.addEventListener("close", () => {
    if (!dialog.open) reset();
  });
  back.onclick = () => {
    returning = history.pop();
    if (returning) open(returning.key);
  };
  dialog.addEventListener("cancel", (e) => {
    if (history.length) {
      e.preventDefault();
      back.click();
    }
  });
  function show(key, title, html) {
    const type = group(key);
    if (!dialog.open) reset();
    const same = group(current) === type;
    const direction = returning ? -1 : 1,
      slide = dialog.open && !same;
    const oldY = dialog.scrollTop;
    if (current && !same && !returning) {
      const earlier = history.findIndex((h) => group(h.key) === type);
      if (earlier >= 0) history.splice(earlier);
      else history.push({ key: current, y: oldY });
    }
    const restore = returning?.y ?? (same && key === current ? oldY : 0);
    returning = null;
    current = key;
    back.hidden = !history.length;
    dialog.dataset.page = type;
    const [mark, color] = categories[type] || ["spark", "lilac"];
    const action = document.activeElement?.dataset.panel;
    article.innerHTML =
      `<h2 class="panelHead" tabindex="-1" id="panelName">${badge(mark, color)}<span>${title}</span></h2>` +
      html;
    decorate(article, type);
    const h = article.querySelector("h2");
    dialog.setAttribute("aria-label", title);
    present(dialog);
    const focused =
      same &&
      action &&
      [...article.querySelectorAll("button[data-panel]")].find(
        (el) => el.dataset.panel === action,
      );
    (focused || h).focus({ preventScroll: true });
    dialog.scrollTop = restore;
    if (slide && !document.body.classList.contains("limitedMotion"))
      article.animate?.(
        [
          { opacity: 0.65, transform: `translateX(${direction * 13}px)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: 165, easing: "ease-out" },
      );
  }
  return { show, reset };
}

// Apply one visual language to the campaign, sports, shop and world panels.
export function decorate(article, type) {
  const adorn = {
    venue: ["screen", "rose"],
    guide: ["ball", "rose"],
    shrine: ["moon", "mint"],
    atlas: ["orbit", "ice"],
    trials: ["play", "lilac"],
    carry: ["bag", "mint"],
    gear: ["bag", "lilac"],
    flock: ["herd", "rose"],
    profile: ["bolt", "sun"],
    grid: ["flag", "rose"],
    serve: ["ball", "ice"],
    cinema: ["film", "rose"],
    token: ["coin", "sun"],
    academy: ["cup", "sun"],
    coach: ["herd", "mint"],
    shots: ["guide", "ice"],
    settings: ["settings", "ice"],
    missions: ["cup", "sun"],
    map: ["map", "mint"],
  };
  for (const btn of article.querySelectorAll(
    ":scope > button:not([class]), :scope > button.wildLink, :scope > a",
  )) {
    const key = btn.dataset.panel || "";
    const [mark, color] =
      adorn[key] ||
      (key.startsWith("nav-")
        ? ["orbit", "mint"]
        : key.startsWith("trail")
          ? ["spark", ["rose", "mint", "sun"][+key.at(-1)]]
          : key.startsWith("play-") ||
              key.startsWith("select-") ||
              key.startsWith("level-")
            ? ["play", "sun"]
            : btn.hasAttribute("data-go") || key.startsWith("isle-")
              ? ["point", "ice"]
              : ["star", "lilac"]);
    if (btn.querySelector("img") || btn.id === "copy") continue;
    btn.classList.add("lane");
    const label = document.createElement("span");
    label.append(...btn.childNodes);
    btn.append(label);
    btn.insertAdjacentHTML("afterbegin", badge(mark, color));
    btn.insertAdjacentHTML("beforeend", charm("next"));
  }
  if (type === "guide") {
    const map = article.querySelector(".fieldMap");
    const section = document.createElement("div");
    section.className = "guideLayout";
    map.before(section);
    section.append(
      map,
      article.querySelector(".guideTop"),
      article.querySelector(".routeButtons"),
    );
  }
  if (type === "flock") {
    const photo = article.querySelector("#photo");
    const id = article
      .querySelector(".portraits [aria-pressed=true]")
      .dataset.panel.split("-")[1];
    const hero = document.createElement("div");
    hero.className = "pilotHero";
    photo.before(hero);
    const text = article.querySelector("#caption");
    text.insertAdjacentHTML(
      "beforeend",
      `<small>${elements[power(+id).type]} · ${power(+id).move}</small>`,
    );
    hero.append(photo, text);
    const pick = article.querySelector(
      ":scope > [data-panel^=select-], :scope > [data-panel^=field-]",
    );
    hero.after(pick);
    pick.classList.add("wildLink");
    for (const e of article.querySelectorAll(".portraits button.locked"))
      e.insertAdjacentHTML("beforeend", charm("lock"));
  }
  if (
    type === "trials" ||
    type === "serve" ||
    type === "atlas" ||
    type === "grid"
  ) {
    for (const btn of article.querySelectorAll(":scope > .lane")) {
      const next = btn.nextElementSibling;
      if (next?.tagName === "P" && next.textContent.length < 260) {
        const desc = document.createElement("small");
        desc.append(...next.childNodes);
        btn.children[1].appendChild(desc);
        next.remove();
      }
    }
  }
}
