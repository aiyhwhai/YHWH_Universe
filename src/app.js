import { cloud } from "./cloud-travel.js?v=29609b389777";
import { decode } from "./wishes.js?v=4999973a1def";
import { meetGuardian } from "./access.js?v=6edde63d753f";
import {
  invited,
  loungeMenu,
  stopClub,
  leaveClub,
} from "./club.js?v=d64f96015773";
import { playPool, moonpoolHub } from "./moonpool.js?v=0f3d4faaea10";
import { playSnooker } from "./snooker-view.js?v=0db963863841";
import { flightResult, rememberFlight } from "./starwing.js?v=68db5bf9b1f2";
import {
  companionChoice,
  wingPage,
  wingFinish,
  buddyPage,
  soloPause,
} from "./hangar.js?v=5d3e5759e1c9";
import { training, mountTraining } from "./activity.js?v=bba53591caa6";
import {
  gameAt,
  events,
  guides,
  gift,
  entry,
} from "./festival.js?v=853baad2ba69";
import {
  arcade,
  eventPause,
  eventPage,
  eventSummary,
} from "./arcade.js?v=8a18ab4e36a8";
import { accounts } from "./accounts.js?v=9e2720efae9d";
import {
  starChart,
  worldMap,
  chartControls,
} from "./navigation.js?v=2aa4f16c8ad9";
import {
  missionLog,
  missionFilters,
  claimReady,
  redeem,
  quests,
} from "./quests.js?v=ad39d3f9ac9d";
import { createProjects } from "./projects.js?v=b52567d8af28";
import {
  forge,
  forgeMenu,
  realms,
  unlocked,
} from "./campaign.js?v=f7ef59c5cd2b";
import { viewport, radio, measure } from "./music.js?v=a063d3f50b45";
import {
  panels,
  dashboard,
  preferences,
  controls,
  readOptions,
} from "./panels.js?v=98d4f2521ddc";
import {
  wildLink,
  guide,
  kit,
  lyraCard,
} from "./field-guide.js?v=4fbef5575d01";
import {
  wild,
  availableTool,
  canPilot,
  tools,
  shrine,
  ballMax,
} from "./wild.js?v=065088391fbe";
import { choice, eventMenu } from "./leagues.js?v=43b266685ed9";
import {
  tracks,
  courts,
  raceKey,
  restartRace,
} from "./galaxy.js?v=d8a9d0622d9e";
import {
  activities as coachInfo,
  grade,
  remember as coachRemember,
  coachBlock,
  howTo,
  tip as coachTip,
  loadCoach,
  saveCoach,
} from "./activity-coach.js?v=773c25ba4054";
import { chapters } from "./capers.js?v=3b8a0a09c258";
import { train, available, recordTennis } from "./academy.js?v=b73efe40052e";
import { recordMatch, recordDrill, h2hText, recordMoves } from "./sports-log.js?v=d57c9c76a112";
import { worlds } from "./space.js?v=44c72b99e580";
import { tour } from "./tennis.js?v=6b267296c705";
import { graphics } from "./graphics.js?v=2deafac3ec0b";
import {
  inventory,
  acquire,
  upgrade,
  award,
  stats,
  statPanel,
  kitPanel,
} from "./progression.js?v=01b1d3903469";
import { venues } from "./rules.js?v=b2eb0fcd8fb8";
let bag = inventory();
import { renderMarket } from "./market.js?v=e037de35c56e";
import {
  exchangePage,
  venues as exchanges,
} from "./exchange.js?v=c0852e86792d";
import { lands } from "./rules.js?v=b2eb0fcd8fb8";
import { isles, cast, places, mint } from "./rules.js?v=b2eb0fcd8fb8";
import { paint } from "./sky.js?v=b25c33e72fb8";
import { pauseFrame, resultsFrame, islandPayout } from "./frame.js?v=16844baa0ec7";
import { classicPlace, isClassicLink } from "./classic-links.js?v=e782e457ba9c";
const $ = (s) => document.querySelector(s),
  modal = $("dialog"),
  article = $("article");
const icons = {
  menu: "M4 6h16M4 12h16M4 18h16",
  coin: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 8l4 5 4-5m-4 5v4",
  play: "M5 3L21 12 5 21Z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2l-2 2m0 3v.2",
  x: "M3 3h5l13 18h-5ZM20 3l-6.5 7.5M4 21l6.6-7.7",
  telegram: "M2 11L22 3l-4 18-7-5 7-9-10 8Z",
  film: "M3 4H21V20H3ZM7 4V20M17 4V20M3 9H7M3 15H7M17 9H21M17 15H21",
  off: "M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15",
  on: "M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18",
  map: "M2 6L9 3 15 6 22 3V18L15 21 9 18 2 21ZM9 3V18M15 6V21",
  up: "M12 21V4M4 12L12 4 20 12",
};
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" fill="' +
    (["telegram", "play"].includes(k) ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[k] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("i")
  .forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
let sound,
  enabled = false,
  game,
  timer,
  room = -1,
  trail = 0,
  eco = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let still = reduced,
  opts = readOptions();
const dialogs = panels(modal, article, panel);
const projects = createProjects({
  show: dialogs.show,
  article,
  modal,
  getGame: () => game,
});

let chosen = 0,
  buddy = null,
  ghost = true;
let best = {},
  result,
  refresh;
let done = new Set();
try {
  const save = JSON.parse(localStorage.odyssey || "{}");
  done = new Set(
    Array.isArray(save.done)
      ? save.done.filter((v) => typeof v === "string")
      : [],
  );
  bag = inventory(save.bag ?? {});
  if (done.has("relic5")) bag.blades[1] = Math.max(1, bag.blades[1]);
  best = Object.fromEntries(
    Object.entries(save.best || {}).filter(
      ([, n]) => Number.isFinite(n) && n >= 0,
    ),
  );
  trail = [1, 2].includes(Number(save.trail)) ? Number(save.trail) : 0;
  eco = !!save.eco;
  opts = readOptions(save.options);
  if (typeof save.still === "boolean") still = save.still;
  chosen = Math.max(
    0,
    cast.findIndex(([id]) => id === save.pilot),
  );
  if (!canPilot(bag, chosen)) chosen = 0;
  buddy = companionChoice(bag, chosen, save.buddy);
  ghost = save.ghost !== false;
} catch {}
function checkRewards() {
  const n = quests(done, bag).filter((q) => q.ready && !q.claimed).length;
  $("#mission").classList.toggle("reward", n > 0);
  $("#mission").title = n
    ? n + " mission rewards ready"
    : "Missions and badges";
}
checkRewards();
function snapshot() {
  return {
    best,
    bag,
    pilot: cast[chosen][0],
    buddy,
    ghost,
    done: [...done],
    trail,
    eco,
    still,
    options: opts,
  };
}
function save() {
  checkRewards();
  try {
    localStorage.odyssey = JSON.stringify(snapshot());
  } catch {
    toast("Storage unavailable · progress lasts this visit");
  }
}
function earn(xp, credits, fibre, ore, i = chosen) {
  award(bag, i, xp, credits, fibre, ore);
  save();
}
function tone(f = 660, pan = 0) {
  if (!enabled || !opts.volume) return;
  let o = sound.createOscillator(),
    gain = sound.createGain(),
    p = sound.createStereoPanner();
  p.pan.value = Math.min(1, Math.max(-1, pan));
  o.frequency.value = f;
  gain.gain.setValueAtTime((0.065 * opts.volume) / 80, sound.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, sound.currentTime + 0.55);
  o.connect(gain).connect(p).connect(sound.destination);
  o.start();
  o.stop(sound.currentTime + 0.6);
}
// Both engines glide in pitch as the pack accelerates. Release them when
// leaving the course, pausing, muting or moving this tab to the background.
let engines;
function motor(run) {
  if (!enabled || !run || document.hidden || modal.open) {
    if (!engines) return;
    const { gain, voices } = engines;
    gain.gain.setTargetAtTime(0, sound.currentTime, 0.033);
    for (const voice of voices) voice.stop(sound.currentTime + 0.2);
    engines = null;
    return;
  }
  if (!engines) {
    const gain = sound.createGain();
    gain.gain.value = 0;
    gain.connect(sound.destination);
    const voices = ["triangle", "sine"].map((type) => {
      const v = sound.createOscillator();
      v.type = type;
      v.connect(gain);
      v.start();
      return v;
    });
    engines = { gain, voices };
  }
  const at = sound.currentTime;
  const pitch = 43 + run.speed * 1.22 + (run.boost ? 22 : 0);
  engines.voices[0].frequency.setTargetAtTime(pitch, at, 0.09);
  engines.voices[1].frequency.setTargetAtTime(
    pitch * 1.5 + run.turn * 4,
    at,
    0.08,
  );
  engines.gain.gain.setTargetAtTime(
    ((run.boost ? 0.031 : run.speed ? 0.019 : 0.009) * opts.volume) / 80,
    at,
    0.08,
  );
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) motor();
});
modal.addEventListener("focusin", () => motor());
$("#audio").innerHTML = icon(opts.enabled ? "on" : "off");
$("#audio").ariaLabel = opts.enabled
  ? "Mute sound effects"
  : "Enable sound effects";
function enable(value) {
  try {
    sound ??= new AudioContext();
    sound.resume();
    enabled = value;
    opts.enabled = enabled;
    save();
    if (!enabled) motor();
    $("#audio").innerHTML = icon(enabled ? "on" : "off");
    $("#audio").ariaLabel = enabled
      ? "Mute sound effects"
      : "Enable sound effects";
    tone();
  } catch {
    toast("Audio unavailable");
  }
}
$("#audio").onclick = () => enable(!opts.enabled);
for (const event of ["pointerdown", "keydown"])
  document.addEventListener(
    event,
    (e) => {
      if (opts.enabled && !enabled && !e.target.closest("#audio")) enable(true);
    },
    { once: true, capture: true },
  );
function reducedEffects() {
  document.body.classList.toggle("limitedMotion", still);
}
reducedEffects();
article.addEventListener("input", (e) => {
  const slider = e.target,
    key = slider.dataset.range;
  if (!["volume", "sensitivity"].includes(key)) return;
  opts[key] = slider.valueAsNumber;
  slider.style.setProperty(
    "--pct",
    (100 * (opts[key] - Number(slider.min))) /
      (Number(slider.max) - Number(slider.min)) +
      "%",
  );
  slider.nextElementSibling.textContent = slider.value + "%";
  save();
});
article.addEventListener("change", (e) => {
  if (e.target.dataset.range === "volume") tone(745);
});
function toast(msg) {
  clearTimeout(timer);
  $("#toast").textContent = msg;
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
const count = () => [1, 2, 3].filter((i) => done.has("star" + i)).length;
function status() {
  if (room >= 0)
    $("#mission").textContent = "★ " + count() + "/3 · " + places[room].name;
}
let loading = true,
  pending,
  failure,
  lost = false;
const params = new URLSearchParams(location.search);
let lightMode = params.has("safe");
const failures = {
  files: [
    "Game files didn’t load",
    "One or more 3D files could not load. Retry to fetch a fresh copy. Your saved progress stays on this device.",
  ],
  context: [
    "Graphics could not start",
    "The browser couldn’t open a WebGL 2 drawing surface for this tab. Try closing other 3D tabs, then retry.",
  ],
  scene: [
    "The 3D scene stopped",
    "The game encountered an error while setting up or drawing the world. Try again with lighter graphics.",
  ],
  lost: [
    "Graphics paused",
    "The browser interrupted the 3D session. The game will resume when the connection returns.",
  ],
};
function fail(stage, error) {
  console.warn("RocketSheep", stage, error);
  motor();
  failure = stage;
  loading = false;
  const playing = room >= 0;
  game?.shutdown();
  game = undefined;
  room = -1;
  $("#intro").hidden = $("footer").hidden = false;
  $("#game").hidden = $("#view").hidden = true;
  $("#game").dataset.mode = "walk";
  document.body.classList.add("fallback");
  if (params.has("snooker") && !modal.open) panel("snooker");
  else if (params.has("pool") && !modal.open)
    panel(params.get("pool") ? "moonpool" : "moonpool-hub");
  else if (params.get("project") === "vivapath" && !modal.open) panel("viva");
  else if (
    pending !== undefined ||
    playing ||
    params.has("festival") ||
    params.has("starwing") ||
    params.has("play")
  )
    panel("offline");
}
// RocketSheep Fleecefall opens places, menus and games here with ?open=<key>.
// Only keys in src/classic-links.js are accepted, so a link never buys or claims.
function openShared(key) {
  const place = classicPlace(key, worlds.length);
  if (place) return place.room ? visit(place.room) : visit(0, place.side);
  if (key === "play" || !isClassicLink(key, worlds.length)) return visit(0);
  if (room < 0 && !["garage", "spacesheep", "island-speed"].includes(key))
    visit(0);
  panel(key);
}
if (params.get("from") === "fleecefall") {
  const home = document.createElement("a");
  home.id = "fleecefallHome";
  home.href = "fleecefall/";
  home.textContent = "My island";
  home.setAttribute("aria-label", "Back to my island in RocketSheep Fleecefall");
  document.body.append(home);
}
// G6: a live heat whose event plays here (index.html?heat=<id>). The race
// runs in fleecefall/src/live-heat.js; the classic game only has to start the
// event's trial when the server's countdown says so. Loaded only for heats.
const heatId = /^[a-f0-9]{24}$/.test(params.get("heat") || "")
  ? params.get("heat")
  : null;
if (heatId) liveHeat(heatId);
async function liveHeat(id) {
  const [{ runHeat }, feed, { heatEvents, trialFor }, { httpSend }, ff] =
    await Promise.all([
      import("../fleecefall/src/live-heat.js?v=c923114e7cca"),
      import("./activity-feed.js?v=0f44afd7fdc8"),
      import("./live-heats.js?v=410479487e3f"),
      import("./save/cloud.js?v=d34808c9daea"),
      import("../fleecefall/src/online.js?v=eaee09d06c33"),
    ]);
  try {
    const lang = JSON.parse(localStorage.getItem("fleecefall.save"))?.settings
      ?.language;
    if (lang) (await import("../fleecefall/src/strings.js?v=a7311e8a5a1d")).setLanguage(lang);
  } catch {}
  const send = httpSend(ff.server() + "/account");
  const session = sessionStorage.getItem("rsPilotSession") || "";
  const call = async (op, extra = {}) => {
    if (!/^[0-9a-f]{64}$/.test(session))
      return { status: 401, body: { error: "signed-out" } };
    try {
      return await send({ op, ...extra, session });
    } catch {
      return { status: 0, body: { error: "offline" } };
    }
  };
  // Start an event's trial once the game is ready (it may still be loading).
  const play = (event) => {
    const args = trialFor(event);
    if (!args) return;
    if (!game || loading) return setTimeout(() => play(event), 100);
    modal.close();
    room = 0;
    status();
    $("#intro").hidden = $("footer").hidden = true;
    $("#game").hidden = false;
    game.trial(...args);
  };
  for (const g of new Set(heatEvents.map((e) => e.event.split("/")[0])))
    feed.registerStarter(g, play);
  window.liveHeat = runHeat({
    heat: id,
    call,
    home:
      params.get("from") === "fleecefall" ? "fleecefall/" : null,
  });
}
function retry(safe) {
  const url = new URL(location.href);
  url.searchParams.set("play", "1");
  url.searchParams.set("retry", Date.now());
  if (safe) url.searchParams.set("safe", "1");
  location.replace(url);
}

function visit(i, side, joinScreen = false) {
  if (loading) {
    pending = [i, side, joinScreen];
    toast("Loading the Candy Cosmos…");
    return;
  }
  if (!game || lost) return panel("offline");
  modal.close();
  room = i;
  status();
  $("#intro").hidden = $("footer").hidden = i >= 0;
  $("#game").hidden = i < 0;
  try {
    game.visit(i, side);
    if (joinScreen) game.watch(() => music.pause());
  } catch (error) {
    return fail("scene", error);
  }
  if (side === cloud.side) {
    toast("Cloudspire · Talk to Aureus");
    return;
  }
  if (side !== undefined) {
    toast(
      (side >= 100 ? wild[side - 100]?.place || shrine.name : null) ||
        isles[side]?.place ||
        lands[side - 2]?.name ||
        venues[side - 8]?.name ||
        worlds[side - 10]?.name,
    );
    return;
  }
  tone(440 + i * 90);
  toast(
    i === 0
      ? count() === 3
        ? "Talk to GodSheep"
        : "Find a starlight in each room"
      : "",
  );
}
window.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    !modal.open &&
    !e.repeat &&
    !document.body.dataset.extra &&
    ["walk", "fly"].includes($("#game").dataset.mode) &&
    room >= 0
  ) {
    e.preventDefault();
    panel("menu");
  }
});
$("#brand").onclick = () => visit(-1);
$("#play").onclick = () => visit(0);
$("#close").onclick = () => modal.close();
modal.onclose = () => {
  if (!modal.open) $("#jupFrame")?.remove();
  if (!modal.open) clearInterval(refresh);
  if (!modal.open) article.replaceChildren();
};
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  }
};
const b = (name, key) =>
  '<button data-panel="' + key + '">' + name + "</button>";
const go = (name, i) => '<button data-go="' + i + '">' + name + "</button>";
const link = (text, url) =>
  '<a target="_blank" rel="noopener" href="' + url + '">' + text + "</a>";
const stamps = [
  [
    "tennis",
    "Sky Tennis",
    "serve",
    "Win a match outside training. Aim diagonally to serve.",
  ],
  [
    "surf",
    "Sunbreak Surf",
    "event-surf",
    "Clear a stage. Carve back across the lip to stay on the wave.",
  ],
  [
    "snow",
    "Snowboard Downhill",
    "event-snow",
    "Finish a course on target. Grab over gold rails to start a grind.",
  ],
  [
    "circuit",
    "Rocket Circuit",
    "grid",
    "Win both laps as one race. Draft behind the leader before passing.",
  ],
  [
    "wing",
    "Starwing",
    "starwing",
    "Clear a flight course. Line up early for the next gate.",
  ],
  [
    "comet",
    "Comet Capers",
    "capers",
    "Clear a chapter. Save your second jump for the descent.",
  ],
  [
    "bloom",
    "Echo Bloom",
    "event-bloom",
    "Clear a melody. Remember the notes in pairs.",
  ],
  [
    "pulse",
    "Nova Bounce",
    "event-pulse",
    "Clear a stage. Jump as the approaching ripple reaches your feet.",
  ],
  [
    "mail",
    "Sky Mail",
    "play-mail",
    "Deliver all four stars before time runs out.",
  ],
  [
    "dash",
    "Comet Chase",
    "play-dash",
    "Intercept seven beacons. Aim ahead of each one.",
  ],
  ["race", "Ring Rally", "play-race", "Hit at least eight of the ten rings."],
  [
    "hop",
    "Macaron Run",
    "play-hop",
    "Cross seven platforms. Wait for the next one to move closer.",
  ],
];
const stamped = () =>
  stamps.filter(([id]) => done.has("passport-" + id)).length;
function report(run) {
  const { mode, seconds, score } = run;
  const festival = gameAt(mode);
  const prevBest = best[mode];
  // Surf and snowboard runs add the moves they landed to the trick book.
  if (run.learned?.length) run.fresh = recordMoves(mode, run.learned);
  // A practice run keeps no records and pays nothing.
  if (run.practice) {
    result = { ...run, won: false, payout: [0, 0, 0, 0], bonus: 0 };
    tone(760);
    panel("finish");
    return;
  }
  const won =
    festival || mode === "wing"
      ? run.cleared
      : run.drill
        ? score >= 3
        : mode === "comet"
          ? run.cleared
          : mode === "circuit"
            ? run.place === 1 && run.life > 0
            : mode === "tennis"
              ? score > run.opponent
              : mode === "mail"
                ? score === 4
                : mode === "dash"
                  ? score === 7
                  : mode === "race"
                    ? score >= 8
                    : score === 7;
  if (mode === "tennis") {
    recordTennis(bag.pilots[chosen].academy, run, won);
    if (run.drill && run.drill !== true)
      run.drillBest = recordDrill(run.drill, score);
    else if (!run.drill)
      run.h2h = recordMatch(
        (courts[run.venue] || tour[run.stage || 0]).name,
        won,
      );
    if (run.venue && won) done.add("tour" + run.venue);
  }
  if (mode === "wing") {
    if (won) done.add("wing" + run.stage);
    run.pb = flightResult(best, run);
    if (run.stars === 3) done.add("goldwing" + run.stage);
    if (run.pb && ghost) rememberFlight(run.stage, seconds, run.trace);
    delete run.trace;
  }
  if (festival && run.freestyle && run.style) {
    const tag = "style" + mode + run.stage;
    run.record = run.style > (best[tag] || 0);
    best[tag] = Math.max(best[tag] || 0, run.style);
  }
  if (run.freestyle && won) {
    const tag = "style" + mode + run.stage;
    done.add(tag);
    best["stars" + tag] = Math.max(best["stars" + tag] || 0, run.stars);
  } else if (festival && won) {
    const key = mode + run.stage;
    done.add(key);
    best[key] = Math.min(best[key] || Infinity, seconds);
    best["stars" + key] = Math.max(best["stars" + key] || 0, run.stars);
  }
  if (mode === "comet" && won) {
    const id = "chapter" + run.stage;
    done.add(id);
    best[id] = Math.min(best[id] || Infinity, seconds);
  }
  if (mode === "tennis" && run.longest >= 8) done.add("rally");
  if (mode === "tennis" && run.stage && won) done.add("cup" + run.stage);
  if (mode === "tennis" && won && run.opponent === 0 && score === 5)
    done.add("ace");
  if (won && !run.drill) {
    done.add(mode);
    // The race calendar already uses "pulse" for its faster racing class.
    // Festival records are scoped to a stage, including Nova Bounce.
    if (mode !== "circuit" && mode !== "wing" && !festival)
      best[mode] = Math.min(best[mode] || Infinity, seconds);
  }
  if (mode === "race" && score === 10) done.add("perfect");
  if (mode === "race" && won && seconds < 15.16) done.add("champion");
  if (mode === "circuit") {
    if (run.pads >= 6) done.add("turbo");
    if (run.splits.length === 2 && run.life > 0) {
      const key = raceKey(run.venue, run.stage);
      if (won) done.add(key + "Win");
      best[key] = Math.min(best[key] || Infinity, seconds);
    }
  }
  const payout =
    festival || mode === "wing"
      ? won
        ? [35 + 5 * run.stars, 18 + 4 * run.stars, 3, 2]
        : [5, 2, 0, 0]
      : won
        ? [45, 24, 3, 2]
        : [15, 8, 1, 1];
  const stamp = "passport-" + mode;
  const bonus =
    won && !run.drill && !done.has(stamp) && stamps.some(([id]) => id === mode)
      ? 10
      : 0;
  if (bonus) {
    done.add(stamp);
    payout[1] += bonus;
  }
  earn(...payout);
  result = { ...run, won, payout, bonus };
  // Medal ladder, cause-based tip and retry count for the coach card.
  if (coachInfo[mode] && !run.drill) {
    const store = loadCoach(),
      medal = grade(mode, result);
    result.coach = { medal, prevBest, ...coachRemember(store, mode, medal, won) };
    saveCoach(store);
  }
  save();
  tone(won ? 1060 : 280);
  panel("finish");
}
const record = (key) =>
  best[key] ? " · best " + Number(best[key]).toFixed(1) + "s" : "";
function showPilot() {
  const [, name, art] = cast[chosen];
  $("#portrait").src = "img/" + art;
  $("#pilotName").textContent = name;
}
showPilot();
function mapState() {
  return {
    done,
    room,
    where: game?.where(),
    peers: game?.community.peers() || [],
  };
}
const login = accounts({
  show: dialogs.show,
  article,
  modal,
  snapshot,
  pilotImage: () => cast[chosen][2],
});
function panel(key) {
  if (key === "cloudspire") return visit(0, cloud.side);
  if (key === "cloud-flight") {
    if (!game || lost) return panel("offline");
    modal.close();
    if (room !== 0 || game.atCloud()) visit(0);
    return game.navigate(cloud.side);
  }
  if (key === "aureus") {
    if (!game?.atCloud()) return visit(0, cloud.side);
    const code = location.hash.startsWith("#wish=")
      ? decode(location.hash.slice(6))
      : null;
    if (code)
      history.replaceState(null, "", location.pathname + location.search);
    return meetGuardian({
      game,
      modal,
      article,
      show: dialogs.show,
      imported: code,
      visit,
    });
  }
  if (key === "account") return login.open();
  if (["island-speed", "garage", "spacesheep"].includes(key)) {
    const side = 10 + worlds.findIndex((w) => w.type === "speed");
    visit(0, side);
    if (key !== "island-speed" && game && !lost)
      game.garage(key === "spacesheep");
    return;
  }
  if (key.startsWith("desk-") && Object.hasOwn(exchanges, key.slice(5))) {
    visit(0, 6);
    game?.desk(key.slice(5));
    return;
  }
  if (key === "island-pool")
    return lost
      ? panel("moonpool-hub")
      : visit(0, 10 + worlds.findIndex((w) => w.type === "pool"));
  if (key === "pool-lounge")
    return loungeMenu({
      show: dialogs.show,
      article,
      modal,
      canProject: !!game && !lost,
    });
  if (key === "moonpool-hub") return moonpoolHub({ show: dialogs.show });
  if (key === "moonpool") return playPool({ show: dialogs.show, article, modal });
  if (key === "snooker" || key.startsWith("snooker-")) {
    const code = params.get("snooker")?.toUpperCase();
    const start = /^[A-Z0-9]{6}$/.test(code || "") ? { room: code } : {};
    params.delete("snooker");
    if (key === "snooker-computer") start.menu = "levels";
    if (key === "snooker-practice") start.menu = "practice";
    if (key === "snooker-tricks") start.menu = "tricks";
    if (key === "snooker-friend") start.menu = "friend";
    return playSnooker({ show: dialogs.show, article, modal, start });
  }
  if (key === "island-viva") {
    if ((!game && !loading) || lost) return projects.open("viva");
    return visit(0, 10 + worlds.findIndex((w) => w.type === "vivapath"));
  }
  if (key === "viva" || key.startsWith("viva-")) return projects.open(key);
  if (key === "listen") {
    if (!game) return panel("offline");
    modal.close();
    if ($("#radio").classList.contains("streaming")) return game.stopStation();
    music.pause();
    if (room < 0) visit(0);
    return game.listen();
  }
  if (key === "terminal") {
    visit(0, 19);
    return;
  }
  if (key === "browse") {
    game?.watch(() => music.pause());
    return;
  }
  if (key === "venue" || key === "concert" || key === "watch") {
    if (key === "concert") game?.watch(() => music.pause());
    else visit(0, 18, key === "watch");
    return;
  }
  if (key.startsWith("wild-") || key === "lyra") {
    game?.encounter(key === "lyra" ? 12 : Number(key.slice(5)));
    return;
  }
  if (key.startsWith("warp-") || key.startsWith("route-")) {
    if (!game) return panel("offline");
    const i = Number(key.split("-")[1]);
    if (!Number.isInteger(i) || i < 0 || i > 12) return;
    modal.close();
    if (key.startsWith("warp-")) visit(0, 100 + i);
    else game.navigate(100 + i);
    return;
  }
  if (key.startsWith("realm-")) {
    const i = +key.slice(6);
    if (unlocked(bag.temple, i)) {
      bag.temple.selected = i;
      save();
      tone(860);
    }
    key = "shrine";
  }
  if (key.startsWith("forge-")) {
    if (forge(bag, +key.slice(6), chosen)) {
      save();
      game?.refreshKit();
      tone(1000);
    }
    key = "forge";
  }
  if (key.startsWith("hold-")) {
    const [, j, k] = key.split("-").map(Number),
      tool = tools[j]?.[k];
    if (tool && availableTool(bag, tool)) {
      bag.pilots[chosen].carry[j] = k;
      save();
      tone(860);
      game?.refreshKit();
    }
    key = "carry";
  }
  if (key.startsWith("refill-")) {
    bag.balls = ballMax;
    save();
    tone(995);
    key = "field-" + key.slice(7);
  }
  if (key === "retry" || key === "safe") return retry(key === "safe");
  if (key === "resume") return modal.close();
  if (key === "leave-game" || key === "retry-game") {
    modal.close();
    if (key === "leave-game") game?.leaveTrial();
    else game?.restartTrial();
    return;
  }
  if (key === "wing-home") {
    if (room === 0 && ["walk", "fly"].includes($("#game").dataset.mode))
      modal.close();
    else visit(0);
    return;
  }
  if (key === "ghost") {
    ghost = !ghost;
    save();
    key = "starwing";
  }
  if (key.startsWith("pal-")) {
    const id = key.slice(4);
    if (id === "none") buddy = null;
    else {
      const n = companionChoice(bag, chosen, Number(id));
      if (n === null) return;
      buddy = n;
    }
    save();
    tone(920);
    key = "buddies";
  }
  if (key.startsWith("claim-")) {
    if (
      key === "claim-all"
        ? claimReady(done, bag, chosen)
        : redeem(key.slice(6), done, bag, chosen)
    ) {
      save();
      tone(1080);
    }
    key = "missions";
  }
  if (key === "launch-gates") {
    if (!game) return panel("offline");
    visit(0);
    game.changeFlight();
    return;
  }
  if (key.startsWith("land-")) {
    const index = Number(key.slice(5));
    if (worlds[index]) return visit(0, 10 + index);
    return;
  }
  if (key.startsWith("nav-")) {
    if (!game) return panel("offline");
    modal.close();
    game.navigate(Number(key.slice(4)));
    return;
  }
  if (key === "live") return $("#live").click();
  if (key === "race-audio") {
    $("#audio").click();
    key = "race-pause";
  }
  if (key === "race-pause" && $("#game").dataset.mode !== "circuit") return;
  if (key !== "copy") clearInterval(refresh);
  const student = bag.pilots[chosen].academy;
  if (key.startsWith("train-")) {
    if (train(student, Number(key.at(-1)))) {
      save();
      tone(1080);
    }
    key = "coach";
  }
  const action = /^wing-[0-2]$/.test(key)
    ? ["wing", Number(key.at(-1))]
    : choice(key, done);
  if (key.startsWith("upgrade-")) {
    const [, tab, id] = key.split("-");
    if (upgrade(bag, Number(id))) {
      save();
      tone(1170);
    }
    key = tab;
  }
  if (key.startsWith("kit-")) {
    const [, tab, id] = key.split("-");
    if (acquire(bag, chosen, Number(id))) {
      save();
      tone(860);
    }
    key = tab;
  }
  // First visit to a short activity opens its guide; Start marks it seen.
  if (key.startsWith("go-")) {
    const store = loadCoach();
    store.seen[key.slice(3)] = true;
    saveCoach(store);
    key = "play-" + key.slice(3);
  } else if (
    /^play-(mail|dash|race|hop)$/.test(key) &&
    !loadCoach().seen[key.slice(5)]
  )
    key = "howto-" + key.slice(5);
  if (
    action ||
    [
      "play-circuit",
      "play-pulse",
      "play-tennis",
      "play-cup1",
      "play-cup2",
      "play-cup3",
      "play-mail",
      "play-dash",
      "play-race",
      "play-hop",
    ].includes(key)
  ) {
    if (!game || lost) return panel("offline");
    modal.close();
    room = 0;
    status();
    $("#intro").hidden = $("footer").hidden = true;
    $("#game").hidden = false;
    try {
      if (action) game.trial(...action);
      else if (key.startsWith("play-cup"))
        game.trial("tennis", Number(key.at(-1)));
      else if (key === "play-pulse") game.trial("circuit", 1);
      else game.trial(key.slice(5));
    } catch (error) {
      fail("scene", error);
    }
    return;
  }

  if (key === "collect") {
    if (!done.has("star" + room)) earn(15, 8, 1, 1);
    done.add("star" + room);
    save();
    status();
    tone(990, -0.56);
    toast(
      count() === 3
        ? "All three! Return to GodSheep."
        : "Starlight collected · " + count() + "/3",
    );
    return;
  }
  if (key === "eco") {
    eco = !(eco || lightMode);
    lightMode = false;
    save();
    resize();
    key = "settings";
  }
  if (key === "live-settings" && game) return $("#live").click();
  if (key === "motion") {
    still = !still;
    reducedEffects();
    save();
    key = "settings";
  }
  if (key === "sound") {
    $("#audio").click();
    key = "settings";
  }
  if (key === "fast" || key === "hints") {
    opts[key] = !opts[key];
    save();
    key = "settings";
  }
  if (key === "copy") {
    navigator.clipboard?.writeText(mint).then(
      () => $("#copy")?.replaceChildren("Copied!"),
      () => $("#copy")?.replaceChildren("Select the address above to copy"),
    );
    return;
  }
  let title, body;
  const p = places[room];
  if (key.startsWith("isle-")) {
    visit(0, +key.at(-1));
    return;
  }
  const league = eventMenu(key, b, student, cast[chosen][1], record, done);
  if (key === "starwing") {
    title = "Starwing Cup";
    body = wingPage(best, ghost, b);
  } else if (key === "buddies") {
    title = "Flight companions";
    body = buddyPage(chosen, buddy, bag, b);
  } else if (key === "solo-pause") {
    [title, body] = soloPause($("#game").dataset.mode, b);
  } else if (key.startsWith("mentor-") && guides[Number(key.slice(7))]) {
    const i = Number(key.slice(7)),
      e = events[i],
      [name, tip, later] = guides[i],
      flag = "host" + i,
      first = !done.has(flag);
    title = name + " · " + worlds[e.host].name;
    if (first) {
      done.add(flag);
      earn(10, 4, ...gift[i]);
      tone(900);
    }
    body = `<section class="motionLab"><div class="strideTop"><img src="img/${e.art}.webp" alt=""><div><small>${e.name} coach</small><strong>${name}</strong></div></div><p>${first ? tip : later}</p>${first ? '<div class="strideNext">Welcome gift · 10 XP, 4 credits, ' + gift[i][0] + " wool and " + gift[i][1] + " ore</div>" : ""}<div class="activityRun">${b("Play " + e.name, entry(e))}${b("Workshop", "craft")}</div></section>`;
  } else if (key === "activity") {
    title = "My activity";
    body = training(...cast[chosen]);
  } else if (key === "eventpause" && gameAt($("#game").dataset.mode))
    [title, body] = eventPause(
      $("#game").dataset.mode,
      Number($("#game").dataset.stage),
      b,
      $("#game").dataset.freestyle === "practice"
        ? "practice"
        : $("#game").dataset.freestyle === "yes",
    );
  else if (/^freestyle-(snow|surf)$/.test(key)) {
    const e = gameAt(key.slice(10));
    title = e.name;
    body = eventPage(e, done, best, bag.pilots[chosen], bag, true);
  } else if (/^practice-(snow|surf)$/.test(key)) {
    const e = gameAt(key.slice(9));
    title = e.name + " · Practice";
    body = eventPage(e, done, best, bag.pilots[chosen], bag, "practice");
  } else if (key.startsWith("event-") && gameAt(key.slice(6))?.levels) {
    const e = gameAt(key.slice(6));
    title = e.name;
    body = eventPage(e, done, best, bag.pilots[chosen], bag);
  } else if (league) [title, body] = league;
  else if (key === "guide" || key.startsWith("field-")) {
    title = "Wild Flock";
    const n =
      key === "guide"
        ? Math.max(
            0,
            wild.findIndex((w) => !bag.caught.includes(w.key)),
          )
        : Number(key.slice(6));
    body = guide(bag, n, game?.where());
  } else if (key === "carry") {
    title = "Gear";
    body = kit(bag, chosen);
  } else if (key === "forge") {
    title = "Star forge";
    body = forgeMenu(bag);
  } else if (key === "shrine") {
    title = "Lyra";
    body = lyraCard(bag);
  } else if (["profile", "shop", "craft"].includes(key)) {
    title = { profile: "Pilot skills", shop: "Candy Store", craft: "Workshop" }[
      key
    ];
    body =
      kitPanel(bag, chosen, key) +
      b("Gear", "carry") +
      b("Star forge", "forge");
  } else if (/^howto-(mail|dash|race|hop)$/.test(key)) {
    const m = key.slice(6);
    title = coachInfo[m].name;
    body = howTo(m, b, "go-" + m, loadCoach().medal[m] || 0);
  } else if (key === "grid") {
    title = "Aurora Rush";
    body =
      b("All circuits · Choose a world", "races") +
      '<div class="brief"><strong>2 laps · 5 pilots · 1.43 km per lap' +
      record("aurora") +
      "</strong><p>Your jetpack accelerates automatically. Steer with A / D, arrows or the stick. Tap Boost on the last half-second of the countdown for a perfect launch. Follow a rival to charge your slipstream, then steer out for a slingshot boost.</p><p>Hold Shift or Boost for a burst. Steer with Space or Brake to turn tighter. Z and X brake left and right. Brake into a bend and release when the light turns mint for an exit boost.</p><p><b>Mint</b> speeds you up. <b>Pink</b> repairs your shield after a scrape. Steer off a <b>gold</b> ramp for a roll boost.</p></div>" +
      "<p>Use E or tap your item. Taffy chases the next pilot. Sidestep an incoming sweet or block it with Bubble. Sorbet leaves a slippery patch behind you. Comet breaks free and boosts. Fly through star gifts to refill. Three speed pads charge Nova. Use it to send a star wave down your lane, then use your held item. Taffy drops behind you if nobody is in reach.</p>" +
      b("Start race", "play-circuit") +
      b("Pulse class · 18% faster" + record("pulse"), "play-pulse") +
      b("Check equipment", "profile") +
      b("Visit the track", "isle-9");
  } else if (key === "race-pause") {
    title = "Race paused";
    body =
      "<p>Steer into corners and hold Brake to tighten your line. Follow a rival to recharge Boost.</p>" +
      b("Resume", "resume") +
      b(
        "Restart",
        restartRace(+$("#game").dataset.venue, +$("#game").dataset.stage),
      ) +
      b(enabled ? "Mute sound effects" : "Enable sound effects", "race-audio") +
      b("All games", "trials") +
      go("Exit to plaza", 0);
  } else if (key === "serve") {
    title = "Sky Tennis";
    body =
      b("Star Tour · Four new courts", "academy") +
      b("Shot guide · Combos & specials", "shots") +
      b("Target drill · 10 balls", "training") +
      b("Serve drill · 10 serves", "training-serve") +
      b("Volley drill · 10 feeds", "training-volley") +
      b("Training room · " + available(student) + " points", "coach") +
      '<div class="cupIntro">★ SKY CUP ★</div><p>Win a game on grass, clay and the midnight court. Each round uses 15, 30, 40 and deuce. Win by two points.</p>' +
      tour
        .slice(1)
        .map(({ court, name }, i) =>
          i === 0 || done.has("cup" + i)
            ? b(
                (done.has("cup" + (i + 1)) ? "★ " : "") +
                  (i + 1) +
                  " · " +
                  court +
                  " · " +
                  name,
                "play-cup" + (i + 1),
              )
            : "<p>" +
              (i + 1) +
              " · " +
              court +
              " · Beat " +
              tour[i].name +
              " to unlock</p>",
        )
        .join("") +
      b("Quick play · Sunny · First to 5", "play-tennis") +
      "<p>Use the stick or movement keys to cover the full court. Hit or Space tosses the ball. Tap again at the top for extra pace. Hold to charge a return and steer to aim. Shift or Dash covers wide shots.</p><p>Move in for a volley. Forward + Hit adds topspin. Back + Hit lobs. X or Slice adds sidespin. Back + Slice plays a drop shot. Three returns charge Star Smash. Rally and time perfect shots to fill Comet Drive. Press E or tap Drive at 100% to power up your next return.</p>" +
      b("Check equipment", "profile") +
      b("Visit the court", "isle-8");
  } else if (key === "finish") {
    title = result.won ? "Mission complete!" : "So close!";
    if (result.mode === "wing") {
      title = result.won ? "Course cleared!" : "Try another flight";
      body = wingFinish(result, b, best);
    } else if (gameAt(result.mode)) {
      title = result.practice
        ? "Practice run"
        : result.won
          ? "Stage cleared!"
          : "Try another run";
      body = eventSummary(result, b, best);
      // Echo Bloom and Nova Bounce add a cause-based tip to the recap.
      const hint = !result.practice && coachTip(result.mode, result);
      if (hint) body = '<p class="coachTip">' + hint + "</p>" + body;
    } else if (result.mode === "comet") {
      const j = result.stage;
      title = result.won ? "Stage cleared!" : "Out of hearts";
      body =
        "<strong>" +
        chapters[j].name +
        "</strong><p>" +
        result.score +
        " stars · " +
        result.stomps +
        " bounces · " +
        result.seconds.toFixed(2) +
        "s</p>" +
        (result.coach
          ? coachBlock("comet", result, result.coach.medal, result.coach)
          : "") +
        (result.won && j < chapters.length - 1
          ? b("Next · " + chapters[j + 1].name, "level-" + (j + 1))
          : "") +
        b("Try again", "level-" + j) +
        b("All stages", "capers") +
        b("Games", "trials");
    } else if (result.drill && result.drill !== true) {
      const serve = result.drill === "serve";
      title =
        result.score >= 8
          ? serve
            ? "Ace server!"
            : "Net master!"
          : result.score >= 5
            ? "Good drill"
            : "Keep practising";
      body =
        "<strong>" +
        result.score +
        "/10 " +
        (serve ? "serves on target" : "volleys on target") +
        " · Best " +
        result.drillBest +
        "/10</strong><p>" +
        (serve
          ? "Steer before the toss to aim: toward the middle for the T, away for the wide corner. Tap again at the top for pace."
          : "Stay close to the net and hit every feed before it bounces. Steer to aim at the gold target.") +
        (result.fastest ? " Fastest serve " + result.fastest + " km/h." : "") +
        "</p>" +
        b("Try again", "training-" + result.drill) +
        b(serve ? "Volley drill" : "Serve drill", serve ? "training-volley" : "training-serve") +
        b("Star Tour", "academy");
    } else if (result.drill) {
      title =
        result.score >= 9
          ? "Gold medal"
          : result.score >= 6
            ? "Silver medal"
            : result.score >= 3
              ? "Bronze medal"
              : "Keep practising";
      body =
        "<strong>" +
        result.score +
        "/10 targets · Personal best " +
        student.drill +
        "/10</strong><p>You earn a point at 3, 6 and 9 targets.</p>" +
        b("Train · " + available(student) + " points", "coach") +
        b("Try again", "training") +
        b("Star Tour", "academy");
    } else if (result.mode === "circuit") {
      title = !result.life
        ? "Shield depleted"
        : result.won
          ? "Circuit champion!"
          : "Finish line";
      const rank = result.life
        ? ["", "1st", "2nd", "3rd", "4th", "5th"][result.place] + " of 5"
        : "Did not finish";
      const laps = result.splits.map(
        (split, i) =>
          "Lap " +
          (i + 1) +
          " · " +
          (split - (result.splits[i - 1] || 0)).toFixed(2) +
          "s",
      );
      body =
        "<strong>" +
        rank +
        " · " +
        result.seconds.toFixed(2) +
        "s</strong>" +
        (laps.length ? "<p>" + laps.join(" &nbsp; / &nbsp; ") + "</p>" : "") +
        "<p>" +
        result.pads +
        (result.pads === 1 ? " speed pad · " : " speed pads · ") +
        result.rolls +
        (result.rolls === 1 ? " roll · " : " rolls · ") +
        result.life +
        " shield left</p>" +
        "<p>Items used · " +
        result.used +
        " &nbsp; Hits · " +
        result.hits +
        "</p>" +
        (result.coach
          ? coachBlock("circuit", result, result.coach.medal, result.coach)
          : "") +
        b("Race again", restartRace(result.venue, result.stage)) +
        b("Change circuit", "races") +
        b("More games", "trials") +
        go("Back to the plaza", 0);
    } else if (result.mode === "tennis") {
      const stage = result.stage,
        opponent = (courts[result.venue] || tour[stage]).name;
      title = result.won
        ? result.venue && student.wins.length === 4
          ? "Star Tour champion!"
          : stage === 3
            ? "Sky Cup champion!"
            : "Match won!"
        : opponent + " wins!";
      body =
        "<strong>You " +
        result.score +
        " – " +
        result.opponent +
        " " +
        opponent +
        "</strong><p>Longest rally · " +
        result.longest +
        " shots</p><p>Perfect hits " +
        result.perfect +
        " · Volleys " +
        result.volleys +
        " · Aces " +
        result.aces +
        " · Smashes " +
        result.smashes +
        " · Drives " +
        result.drives +
        " · Saves " +
        result.saves +
        "</p><p>Clean contacts " +
        (result.clean || 0) +
        " · Mishits " +
        (result.mishits || 0) +
        (result.fastest ? " · Fastest serve " + result.fastest + " km/h" : "") +
        (result.h2h ? " · " + h2hText(result.h2h) + " vs " + opponent : "") +
        "</p>" +
        (result.won && stage > 0 && stage < 3
          ? b("Next · " + tour[stage + 1].court, "play-cup" + (stage + 1))
          : "") +
        (result.venue
          ? b("Star Tour · " + student.wins.length + "/4 medals", "academy") +
            b("Training room · " + available(student) + " points", "coach")
          : "") +
        b(
          "Rematch",
          result.venue
            ? "match-" + result.venue
            : stage
              ? "play-cup" + stage
              : "play-tennis",
        ) +
        b("Sky Cup", "serve") +
        b("More games", "trials") +
        go("Back to the plaza", 0);
    } else {
      // Sky Mail, Comet Chase, Ring Rally and Macaron Run.
      const m = result.mode,
        a = coachInfo[m],
        unit = { mail: "stars", dash: "beacons", race: "rings", hop: "platforms" }[m];
      title = result.won
        ? result.coach?.medal === 3
          ? "Gold run!"
          : "Mission complete!"
        : m === "race"
          ? "Missed the badge"
          : "So close!";
      body =
        "<strong>" +
        a.name +
        " · " +
        result.score +
        " / " +
        a.goal +
        " " +
        unit +
        " · " +
        result.seconds.toFixed(1) +
        "s</strong>" +
        (m === "race" && result.score >= 8
          ? "<p>" +
            (result.seconds < a.rival
              ? "You beat Party Sheep by " + (a.rival - result.seconds).toFixed(1) + "s!"
              : "Party Sheep was " + (result.seconds - a.rival).toFixed(1) + "s ahead.") +
            "</p>"
          : "") +
        (m === "hop" && result.falls
          ? "<p>" + result.falls + (result.falls === 1 ? " fall" : " falls") + " · +" + result.falls * 3 + "s</p>"
          : "") +
        coachBlock(m, result, result.coach?.medal || 0, result.coach || {}, result.coach?.prevBest) +
        '<div class="gameShort">' +
        b("Try again", "play-" + m) +
        b("How to play", "howto-" + m) +
        "</div>" +
        b("More games", "trials") +
        go("Back to the plaza", 0);
    }
    const [xp, credits, wool, ore] = result.payout;
    body =
      '<p class="wallet">+' +
      xp +
      " XP · +" +
      credits +
      " credits · +" +
      wool +
      " wool · +" +
      ore +
      " ore</p>" +
      (result.bonus
        ? b(
            `New stamp · ${stamped()}/12 · 10 bonus credits included`,
            "passport",
          )
        : "") +
      body +
      b("Skills & gear", "profile");
  } else if (key === "gear") {
    title = "Gear bag";
    body =
      wildLink(bag) +
      b("Magic weapons & utilities", "carry") +
      b("Skills & equipment", "profile") +
      b("Candy Store", "shop") +
      b("Vehicle workshop · SpaceSheeps", "spacesheep") +
      b("Workshop", "craft") +
      "<p>Walk into a glowing can to pick it up. Tap Use or press B for a 22-second power.</p><strong>Pink · Sugar rush</strong><p>Sprint without holding Run.</p><strong>Mint · Moon boots</strong><p>Jump higher around the islands.</p><strong>Gold · Star magnet</strong><p>Pull sun crystals from seven metres away.</p>" +
      b("Open map", "map");
  } else if (key === "passport") {
    title = "Arcade passport · " + stamped() + "/12";
    body =
      "<p>Earn 10 extra workshop credits for your first clear in each game since this passport opened. Training drills are separate.</p>" +
      b("Vehicle workshop", "garage") +
      stamps
        .map(
          ([id, label, link, hint]) =>
            b((done.has("passport-" + id) ? "★ " : "☆ ") + label, link) +
            "<p>" +
            hint +
            "</p>",
        )
        .join("") +
      b("Games", "trials");
  } else if (key === "trials") {
    title = "Games";
    body =
      b("Sheep for Speed · Race & tune", "garage") +
      b("Moonpool Snooker · Computer, practice & trick shots", "snooker") +
      b("Moonpool 8-ball · Online with friends", "moonpool") +
      b("Arcade passport · " + stamped() + "/12", "passport") +
      arcade(done, best);
  } else if (key === "crazy" || key === "party") {
    const [id, name, art] = cast.find(([k]) => k === key);
    title = name;
    done.add(id);
    save();
    body =
      '<img alt="" src="img/' +
      art +
      '"><p>' +
      (key === "crazy"
        ? "Jump on the star in the middle of my trampoline. You can steer while you fly!"
        : "Welcome to Rainbow Palace. The star glasses and rainbow cap are yours to try on!") +
      "</p>" +
      b(
        key === "crazy" ? "Try Macaron Run" : "Race Party Sheep",
        key === "crazy" ? "play-hop" : "play-race",
      ) +
      b("Play as " + name, "select-" + cast.findIndex(([k]) => k === key)) +
      b("View missions", "missions");
  } else if (key === "talk") {
    done.add("talk" + room);
    if (!room && count() === 3) done.add("hero");
    save();
    title = p.who;
    body =
      '<img alt="" src="img/' +
      cast.find(([key]) => key === p.style)[2] +
      '"><p>' +
      (done.has("hero") && !room
        ? "You lit up the whole Candy Cosmos! You earned the Star Keeper badge. Together we rise. Together we moon."
        : p.speech) +
      "</p>" +
      b("Take a challenge", "trials") +
      b("View missions", "missions");
  } else if (key === "missions") {
    title = "Missions & badges";
    body = missionLog(done, bag);
  } else if (key === "atlas") {
    title = "Star chart";
    body = starChart(mapState());
  } else if (key === "map") {
    title = "World map";
    body = worldMap(mapState());
  } else if (key === "help") {
    title = "How to play";
    body = controls();
  } else if (key === "music") {
    title = "Rocket Radio";
    body = music.menu();
  } else if (key === "settings") {
    title = "Settings";
    body = preferences(opts, eco || lightMode, still, enabled, music.active);
  } else if (
    key === "token" ||
    key === "swap-desk" ||
    Object.hasOwn(exchanges, key)
  ) {
    [title, body] = exchangePage(key);
  } else if (key === "flock" || key.startsWith("look-")) {
    const i = key === "flock" ? chosen : Number(key.slice(5));
    const [, name, art, desc] = cast[i];
    title = "Choose your pilot";
    body =
      '<img id="photo" alt="' +
      name +
      '" src="img/' +
      art +
      '"><div id="caption"><strong>' +
      name +
      "</strong><br>" +
      desc +
      '</div><div class="portraits">' +
      cast
        .map(
          ([, label, file], n) =>
            '<button class="' +
            (canPilot(bag, n) ? "" : "locked") +
            '" aria-pressed="' +
            (i === n) +
            '" aria-label="' +
            label +
            '" data-panel="look-' +
            n +
            '"><img alt="" src="img/' +
            file +
            '"></button>',
        )
        .join("") +
      "</div>" +
      (canPilot(bag, i)
        ? b("Fly with " + name, "select-" + i)
        : b("Find " + name + " · Wild Flock", "field-" + (i - 8))) +
      b("Flight companions", "buddies") +
      wildLink(bag) +
      b("Weapons & utilities", "carry") +
      statPanel(bag, i) +
      b("Active pilot gear", "profile") +
      b("See the artwork", "album");
  } else if (key.startsWith("select-")) {
    if (!canPilot(bag, Number(key.slice(7)))) return panel("guide");
    chosen = Number(key.slice(7));
    buddy = companionChoice(bag, chosen, buddy);
    game?.equip(cast[chosen][0]);
    showPilot();
    save();
    tone(860);
    modal.close();
    return;
  } else if (key === "album" || key.startsWith("art-")) {
    const photos = [
      ["kingdom.jpg", "GodSheep over Candy Kingdom"],
      ["party.webp", "Party Sheep"],
      ["crest.gif", "GodSheep"],
      ["candy.gif", "Candy Sheep"],
      ["golden.gif", "Golden GodSheep"],
      ["frost.gif", "Frost"],
      ["bubble.gif", "Bubble flight"],
      ["rocketsheep.webp", "RocketSheep"],
      ...cast.map(([, n, img]) => [img, n]),
    ];
    const i = key === "album" ? 0 : Number(key.slice(4));
    title = "Flock album";
    body =
      '<img id="art" alt="' +
      photos[i][1] +
      '" src="img/' +
      photos[i][0] +
      '"><div id="caption">' +
      photos[i][1] +
      " · " +
      (i + 1) +
      " / " +
      photos.length +
      '</div><div class="pair">' +
      b("← Back", "art-" + ((i + photos.length - 1) % photos.length)) +
      b("Next →", "art-" + ((i + 1) % photos.length)) +
      "</div>" +
      b("Choose pilot", "flock");
  } else if (key === "cinema") {
    title = "Sheepflix";
    body =
      "<p>Original shorts with subtitles</p>" +
      b("01 · The Ritual", "ritual") +
      b("02 · Sheep vs Bear", "sheep");
  } else if (["ritual", "sheep"].includes(key)) {
    title = key === "ritual" ? "The Ritual" : "Sheep vs Bear";
    body =
      '<video controls playsinline autoplay src="assets/' +
      key +
      '.mp4"></video>' +
      b("All episodes", "cinema");
  } else if (key === "lab") {
    title = "Rocket trails";
    body = ["Strawberry", "Mint", "Sunshine"]
      .map((v, i) => b(v + (i === trail ? " ✓" : ""), "trail" + i))
      .join("");
  } else if (key.startsWith("trail")) {
    trail = +key.at(-1);
    save();
    modal.close();
    tone();
    return;
  } else if (key === "offline") {
    if (loading) {
      toast("Loading the Candy Cosmos…");
      return;
    }
    const stage = lost ? "lost" : failure || "scene";
    title = failures[stage][0];
    body =
      '<p data-failure="' +
      stage +
      '">' +
      failures[stage][1] +
      "</p>" +
      b("Retry", "retry") +
      b("Try lighter graphics", "safe") +
      b("Explore VivaPath", "viva") +
      b("Watch episodes", "cinema") +
      b("The Flock", "flock");
  } else {
    title = "RocketSheep";
    body = dashboard(bag, chosen, room, game, best, buddy);
  }
  // E20: one frame for every game's pause and results screens.
  if (["solo-pause", "eventpause", "race-pause"].includes(key) && body)
    body = pauseFrame(body, b);
  if (key === "finish" && result)
    body = resultsFrame(body, result, islandPayout(), {
      fromIsland: !!document.getElementById("fleecefallHome"),
    });
  dialogs.show(key, title, body);
  if (key === "missions") missionFilters(article);
  if (key === "activity") mountTraining(article, cast[chosen][0]);
  if (key === "atlas") chartControls(article, mapState());
  if (key === "music") music.refresh();
  if (key === "token" || key === "swap-desk") {
    renderMarket(true);
    refresh = setInterval(() => {
      if (!document.hidden) renderMarket(true);
    }, 60000);
  }
}
document.addEventListener("click", (e) => {
  let el = e.target.closest("button");
  if (el?.dataset.panel) panel(el.dataset.panel);
  if (el?.dataset.go) visit(+el.dataset.go);
  if (el?.dataset.track && !modal.open) game?.track(el.dataset.track);
});
$("#stopCast").onclick = () => stopClub("Stream ended.");
const music = radio(() => game?.stopStation());
$("#radio").disabled = false;
function resize() {
  measure();
  paint($("#sky"), Math.max(1, viewport.width), Math.max(1, viewport.height));
  game?.resize();
}
resize();
window.addEventListener("resize", resize);
const canvas = $("#view");
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  leaveClub();
  lost = true;
  if (game) panel("offline");
});
canvas.addEventListener("webglcontextrestored", () => {
  lost = false;
  if (game) {
    if ($('[data-failure="lost"]')) modal.close();
    game.resize();
    toast("Graphics restored");
  }
});
async function boot() {
  let stage = "files";
  try {
    const { start } = await import("./game.js?v=64eb149c7c02");
    stage = "context";
    const { gl, lightweight } = graphics(canvas, eco || lightMode);
    lightMode = lightweight;
    stage = "scene";
    game = start({
      gl,
      fail,
      motor,
      initial: cast[chosen][0],
      bag,
      chosen: () => chosen,
      $,
      visit,
      panel,
      tone,
      done,
      save,
      toast,
      report,
      earn,
      skills: () => stats(bag, chosen),
      showPanel: dialogs.show,
      settings: () => ({
        still,
        buddy,
        ghost,
        flightRecord: (i) => best["wing" + i],
        eco: eco || lightMode,
        trail,
        sensitivity: opts.sensitivity / 100,
        fast: opts.fast,
        hints: opts.hints,
      }),
    });
  } catch (error) {
    fail(stage, error);
    return;
  }
  loading = false;
  if (pending !== undefined) visit(...pending);
  else if (params.has("open") && !modal.open) openShared(params.get("open"));
  else if (heatId && !modal.open) visit(0);
  else if (params.has("speed") && !modal.open)
    panel(
      params.get("speed") === "island"
        ? "island-speed"
        : params.get("speed") === "orbit"
          ? "spacesheep"
          : "garage",
    );
  else if (params.has("wallsheep") && !modal.open) visit(0, 6);
  else if (params.has("snooker") && !modal.open) {
    visit(0, 10 + worlds.findIndex((w) => w.type === "pool"));
    panel("snooker");
  } else if (params.has("pool") && !modal.open) {
    panel("island-pool");
    if (invited) panel("pool-lounge");
    else panel(params.get("pool") ? "moonpool" : "moonpool-hub");
  } else if (params.has("cloudspire") && !modal.open) {
    visit(0, cloud.side);
    if (
      (location.hash.startsWith("#wish=") || params.has("keeper")) &&
      game &&
      !lost
    )
      panel("aureus");
  } else if (params.has("starwing") && !modal.open) {
    visit(0);
    panel("starwing");
  } else if (params.has("festival") && !modal.open) {
    visit(0);
    const sport = params.get("festival");
    panel(
      sport === "snow" || sport === "surf" ? "freestyle-" + sport : "trials",
    );
  } else if (params.get("project") === "vivapath" && !modal.open)
    panel("island-viva");
  else if (params.has("play") && !modal.open) visit(0);
}
if (
  ["cinema", "join", "flock", "token", "lab"].includes(
    location.hash.slice(1),
  ) &&
  !params.has("play")
)
  panel(location.hash.slice(1).replace("join", "menu"));
boot();
if (params.has("account") && !modal.open) panel("account");
