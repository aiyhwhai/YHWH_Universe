import {
  inventory,
  acquire,
  award,
  stats,
  statPanel,
  kitPanel,
} from "./progression.js";
import { venues } from "./rules.js";
let bag = inventory();
import { renderMarket } from "./market.js";
import { lands, jupiterURL } from "./rules.js";
import { isles, cast, places, mint } from "./rules.js";
import { paint } from "./sky.js";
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
let still = reduced;
let chosen = 0;
let best = {},
  result,
  refresh;
let done = new Set();
try {
  const save = JSON.parse(localStorage.odyssey || "{}");
  done = new Set(save.done);
  bag = inventory(save.bag);
  best = save.best || {};
  trail = Number(save.trail) || 0;
  eco = !!save.eco;
  chosen = Math.max(
    0,
    cast.findIndex(([id]) => id === save.pilot),
  );
} catch {}
function save() {
  try {
    localStorage.odyssey = JSON.stringify({
      best,
      bag,
      pilot: cast[chosen][0],
      done: [...done],
      trail,
      eco,
    });
  } catch {
    toast("Storage unavailable · progress lasts this visit");
  }
}
function earn(xp, credits, fibre, ore) {
  award(bag, chosen, xp, credits, fibre, ore);
  save();
}
function tone(f = 660, pan = 0) {
  if (!enabled) return;
  let o = sound.createOscillator(),
    gain = sound.createGain(),
    p = sound.createStereoPanner();
  p.pan.value = Math.min(1, Math.max(-1, pan));
  o.frequency.value = f;
  gain.gain.setValueAtTime(0.065, sound.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, sound.currentTime + 0.55);
  o.connect(gain).connect(p).connect(sound.destination);
  o.start();
  o.stop(sound.currentTime + 0.6);
}
$("#audio").innerHTML = icon("off");
$("#audio").onclick = () => {
  try {
    sound ??= new AudioContext();
    sound.resume();
    enabled = !enabled;
    $("#audio").innerHTML = icon(enabled ? "on" : "off");
    $("#audio").ariaLabel = enabled ? "Mute sound" : "Enable sound";
    tone();
  } catch {
    toast("Audio unavailable");
  }
};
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
  pending;
function visit(i, side) {
  if (loading) {
    pending = i;
    toast("Loading the Candy Cosmos…");
    return;
  }
  if (!game) return panel("offline");
  modal.close();
  room = i;
  status();
  $("#intro").hidden = $("footer").hidden = i >= 0;
  $("#game").hidden = i < 0;
  game.visit(i, side);
  if (side !== undefined) {
    toast(
      isles[side]?.place || lands[side - 2]?.name || venues[side - 8]?.name,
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
$("#brand").onclick = () => visit(-1);
$("#play").onclick = () => visit(0);
$("#close").onclick = () => modal.close();
modal.onclose = () => {
  if (!modal.open) clearInterval(refresh);
  if (!modal.open) article.replaceChildren();
};
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
const b = (name, key) =>
  '<button data-panel="' + key + '">' + name + "</button>";
const go = (name, i) => '<button data-go="' + i + '">' + name + "</button>";
const link = (text, url) =>
  '<a target="_blank" rel="noopener" href="' + url + '">' + text + "</a>";
function report(run) {
  const { mode, seconds, score } = run;
  const won =
    mode === "circuit"
      ? run.place === 1 && run.life > 0
      : mode === "tennis"
        ? score === 5
        : mode === "mail"
          ? score === 4
          : mode === "dash"
            ? score === 7
            : mode === "race"
              ? score >= 8
              : score === 7;
  if (mode === "tennis" && run.longest >= 8) done.add("rally");
  if (mode === "tennis" && won && run.opponent === 0) done.add("ace");
  if (won) {
    done.add(mode);
    best[mode] = Math.min(best[mode] || Infinity, seconds);
  }
  if (mode === "race" && score === 10) done.add("perfect");
  if (mode === "race" && won && seconds < 15.16) done.add("champion");
  if (mode === "circuit" && run.pads >= 6) done.add("turbo");
  const payout = won ? [45, 24, 3, 2] : [15, 8, 1, 1];
  earn(...payout);
  result = { ...run, won, payout };
  save();
  tone(won ? 1060 : 280);
  panel("finish");
}
const record = (key) =>
  best[key] ? " · best " + Number(best[key]).toFixed(1) + "s" : "";
const challengeList = () =>
  b("Rocket Circuit" + record("circuit"), "grid") +
  b("Sky Tennis" + (done.has("tennis") ? " ★" : ""), "serve") +
  "<p>Race two pilots on the candy circuit or challenge Sunny Sheep to a match.</p>" +
  b("Sky Mail" + record("mail"), "play-mail") +
  "<p>Deliver four stars in 48 seconds. Follow the compass to each golden beacon. North is forward. Your backpack holds altitude when you release the controls.</p>" +
  b("Comet Chase" + record("dash"), "play-dash") +
  "<p>Catch seven beacons in 40 seconds. UP and DN tell you to climb or dive. Space rises, Q descends. Use Shift or Boost on long crossings.</p>" +
  b("Ring Rally" + record("race"), "play-race") +
  "<p>Fly through 8 of 10 rings. Steer left and right, push up to climb and pull down to dive. Use Shift or Boost to beat Party Sheep in under 15.16 seconds.</p>" +
  b("Macaron Run" + record("hop"), "play-hop") +
  "<p>Land on all seven platforms in order. Hold jump for height and steer in the air. Mint platforms slide. The first flag saves a checkpoint. Falls cost three seconds.</p>";
function mapGrid() {
  return (
    '<div id="mapGrid">' +
    [2, 3, 4, 0, -1, 1, 5, 6, 7]
      .map((i) =>
        i === -1
          ? go("Candy Kingdom", 0)
          : b(
              i < 2
                ? isles[i].place
                : lands[i - 2].name + (done.has("relic" + (i - 2)) ? " ✓" : ""),
              "isle-" + i,
            ),
      )
      .join("") +
    "</div>"
  );
}
function showPilot() {
  const [, name, art] = cast[chosen];
  $("#portrait").src = "img/" + art;
  $("#pilotName").textContent = name;
}
showPilot();
function panel(key) {
  if (key !== "copy") clearInterval(refresh);
  if (key.startsWith("kit-")) {
    const [, tab, id] = key.split("-");
    if (acquire(bag, chosen, Number(id))) {
      save();
      tone(860);
    }
    key = tab;
  }
  if (
    [
      "play-circuit",
      "play-tennis",
      "play-mail",
      "play-dash",
      "play-race",
      "play-hop",
    ].includes(key)
  ) {
    if (!game) return panel("offline");
    modal.close();
    room = 0;
    status();
    $("#intro").hidden = $("footer").hidden = true;
    $("#game").hidden = false;
    game.trial(key.slice(5));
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
    eco = !eco;
    save();
    resize();
    key = "menu";
  }
  if (key === "motion") {
    still = !still;
    key = "menu";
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
  if (["profile", "shop", "craft"].includes(key)) {
    title = { profile: "Pilot skills", shop: "Candy Store", craft: "Workshop" }[
      key
    ];
    body = kitPanel(bag, chosen, key);
  } else if (key === "grid") {
    title = "Rocket Circuit";
    body =
      "<strong>2 laps · 3 racers" +
      record("circuit") +
      "</strong><p>Beat Party Sheep and Engineer Sheep. Your pack accelerates automatically. Move left and right to steer. Ride mint arrows for speed and avoid red bumpers. Each impact costs one life.</p><p>Hold Shift or Boost for a burst. Space or Brake slows you down.</p>" +
      b("Start race", "play-circuit") +
      b("Check equipment", "profile") +
      b("Visit the track", "isle-9");
  } else if (key === "serve") {
    title = "Sky Tennis";
    body =
      "<strong>First to five · Sunny Sheep</strong><p>Move sideways to the yellow marker. Tap Hit or Space to serve, then swing after the bounce. Hold early to charge. Steer left or right to aim.</p><p>Push forward for topspin or pull back for a lob. Tap for a slice. Shift or Dash helps you reach wide shots. Three returns charge an automatic Star Smash.</p>" +
      b("Play match", "play-tennis") +
      b("Check equipment", "profile") +
      b("Visit the court", "isle-8");
  } else if (key === "finish") {
    title = result.won ? "Mission complete!" : "So close!";
    if (result.mode === "circuit") {
      title =
        result.life === 0
          ? "Out of lives"
          : result.won
            ? "Circuit champion!"
            : "Finish line";
      body =
        "<strong>" +
        ["", "1st", "2nd", "3rd"][result.place] +
        " · " +
        result.seconds.toFixed(2) +
        "s</strong><p>" +
        result.pads +
        " speed pads · " +
        result.life +
        " life left</p>" +
        b("Race again", "play-circuit") +
        b("More missions", "trials") +
        go("Back to the plaza", 0);
    } else if (result.mode === "tennis") {
      title = result.won ? "Match won!" : "Sunny wins!";
      body =
        "<strong>You " +
        result.score +
        " – " +
        result.opponent +
        " Sunny</strong><p>Longest rally · " +
        result.longest +
        " shots</p>" +
        b("Rematch", "play-tennis") +
        b("More missions", "trials") +
        go("Back to the plaza", 0);
    } else if (result.mode === "mail" || result.mode === "dash") {
      body =
        "<strong>" +
        result.score +
        " / " +
        (result.mode === "mail" ? 4 : 7) +
        " beacons · " +
        result.seconds.toFixed(1) +
        "s</strong>" +
        b("Try again", "play-" + result.mode) +
        b("More missions", "trials") +
        go("Back to the plaza", 0);
    } else
      body =
        "<strong>" +
        result.score +
        (result.mode === "race" ? " / 10 rings" : " / 7 platforms") +
        " · " +
        result.seconds.toFixed(1) +
        "s</strong><p>" +
        (result.mode === "race"
          ? result.won
            ? result.seconds < 15.16
              ? "You beat Party Sheep!"
              : "Boost on the straights to beat Party Sheep."
            : "Catch at least eight rings to earn your badge."
          : "You crossed the candy clouds!") +
        "</p>" +
        b("Try again", "play-" + result.mode) +
        go("Back to the plaza", 0);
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
      body +
      b("Skills & gear", "profile");
  } else if (key === "gear") {
    title = "Gear bag";
    body =
      b("Skills & equipment", "profile") +
      b("Candy Store", "shop") +
      b("Workshop", "craft") +
      "<p>Walk into a glowing can to pick it up. Tap Use or press B for a 22-second power.</p><strong>Pink · Sugar rush</strong><p>Sprint without holding Run.</p><strong>Mint · Moon boots</strong><p>Jump higher around the islands.</p><strong>Gold · Star magnet</strong><p>Pull sun crystals from seven metres away.</p>" +
      b("Open map", "map");
  } else if (key === "trials") {
    title = "Missions";
    body =
      '<div class="challengeList">' +
      b(
        "Skills · " + cast[chosen][1] + " · Lv " + stats(bag, chosen).level,
        "profile",
      ) +
      challengeList() +
      "</div>" +
      b("Island quests & badges", "missions") +
      b("How to play", "help");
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
    body =
      b("Play challenges", "trials") +
      "<strong>Sun crystals · " +
      lands.filter((_, i) => done.has("relic" + i)).length +
      "/6</strong><p>Find a golden crystal on each outer island. Walk close or use a star magnet.</p>" +
      mapGrid() +
      [
        "Circuit champion",
        "Six speed pads",
        "Sky Tennis",
        "Rally · 8 shots",
        "Win 5–0",
        "Sky Mail",
        "Comet Chase",
        "Ring Rally",
        "Macaron Run",
        "Perfect flight",
        "Beat Party Sheep",
      ]
        .map(
          (name, i) =>
            "<strong>" +
            (done.has(
              [
                "circuit",
                "turbo",
                "tennis",
                "rally",
                "ace",
                "mail",
                "dash",
                "race",
                "hop",
                "perfect",
                "champion",
              ][i],
            )
              ? "★ "
              : "☆ ") +
            name +
            "</strong>",
        )
        .join("") +
      "<strong>Hidden eggs · " +
      Array.from(done).filter((id) => String(id).startsWith("egg")).length +
      "/8</strong><p>Look behind the stands and in the six outer districts. Eggs give wool, ore, credits and XP.</p>" +
      "<strong>★ Starlight rescue · " +
      count() +
      "/3</strong><p>Collect one star in each room. Return to GodSheep in Candy Kingdom to earn Star Keeper.</p>" +
      places
        .slice(1)
        .map((v, i) =>
          go(v.name + (done.has("star" + (i + 1)) ? " ✓" : ""), i + 1),
        )
        .join("") +
      "<strong>" +
      (done.has("hero") ? "★" : "☆") +
      " Star Keeper</strong><strong>" +
      (places.every((v, i) => done.has("talk" + i)) ? "★" : "☆") +
      " Friend of the flock</strong><p>Talk to all four guides · " +
      places.filter((v, i) => done.has("talk" + i)).length +
      "/4</p>" +
      go("Candy Kingdom", 0) +
      "<strong>" +
      (done.has("party") && done.has("crazy") ? "★" : "☆") +
      " Rainbow Explorer</strong><p>Meet both sheep across the two bridges. Walk east or west from the main plaza.</p>" +
      isles.map((v, i) => b(v.place, "isle-" + i)).join("");
  } else if (key === "map") {
    title = "Choose a destination";
    body =
      mapGrid() +
      '<div class="kitnav">' +
      b("Sky Tennis", "isle-8") +
      b("Rocket Circuit", "isle-9") +
      '</div><div class="kitnav">' +
      b("Candy Store", "isle-5") +
      b("Workshop", "isle-7") +
      "</div>" +
      "<strong>Indoor portals</strong>" +
      places
        .slice(1)
        .map((v, i) => go(v.name, i + 1))
        .join("") +
      b("Play challenges", "trials");
  } else if (key === "help") {
    title = "How to play";
    body =
      "<p>Use WASD, arrow keys or the joystick to move. Drag the sky to turn. Hold Space or ↑ to jump higher. Hold Shift or Run to sprint. C resets the camera. Z and X turn it.</p><p>Use Fly or F outdoors to ignite the twin jetpack. Steer with the joystick or movement keys. Space rises, Q descends and Shift boosts. Release movement to brake and hover. Press F for a guided landing or press it again to cancel. The cyan bar shows boost recharge. Open the bag with B. R retries a challenge. Change pilots from the menu at any time.</p><p>Walk into a portal or open the map. Approach a sheep, screen or star and press E or tap the action button.</p><p>Cross the rainbow bridges to meet the island guides. Collect three starlights in the portal rooms and return to GodSheep. Progress saves on this device.</p>" +
      (room < 0 ? go("Play now", 0) : b("View missions", "missions"));
  } else if (key === "token" || key === "jupiter") {
    title = key === "token" ? "WallSheep" : "Jupiter Station";
    const trade =
      '<a id="trade" target="_blank" rel="noopener noreferrer" href="' +
      jupiterURL +
      '">Review SOL → $YHWH on Jupiter ↗</a>';
    const details =
      '<strong id="price">Checking price…</strong><div id="stats"></div><p>DEX Screener · highest-liquidity matching Solana pool. Data can lag. FDV means fully diluted valuation.</p>' +
      b("Refresh metrics", key) +
      '<a id="pool" target="_blank" rel="noopener" href="https://dexscreener.com/solana/' +
      mint +
      '">View pool on DEX Screener ↗</a>';
    const risk =
      "<p>Jupiter flagged an unverified token, low organic activity and high single-wallet ownership during testing. Check current warnings, the mint, price impact and fees before approving any swap. You can lose your entire purchase. No purchase is required to play.</p>";
    const address =
      "<code>" +
      mint +
      '</code><button id="copy" data-panel="copy">Copy address</button>';
    body =
      key === "token"
        ? "<strong>$YHWH · Market hall</strong>" +
          details +
          b("Visit Jupiter Station", "isle-4") +
          b("Swap details", "jupiter") +
          address +
          link("Pump.fun", "https://pump.fun/coin/" + mint)
        : "<strong>Solana · external swap</strong>" +
          address +
          risk +
          trade +
          b("View WallSheep metrics", "token");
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
            '<button aria-pressed="' +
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
      b("Fly with " + name, "select-" + i) +
      statPanel(bag, i) +
      b("Active pilot gear", "profile") +
      b("See the artwork", "album");
  } else if (key.startsWith("select-")) {
    chosen = Number(key.slice(7));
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
    title = "3D unavailable";
    body =
      "<p>Enable WebGL 2 and reload to play. You can still meet the flock and watch both episodes.</p>" +
      b("Watch episodes", "cinema") +
      b("The Flock", "flock");
  } else {
    title = "RocketSheep";
    body =
      (room >= 0
        ? go("Home", -1) + b("Map", "map") + b("Missions", "missions")
        : "") +
      b("Skills, crafting & store", "profile") +
      b("How to play", "help") +
      b("The Flock", "flock") +
      b("Watch episodes", "cinema") +
      b("Graphics · " + (eco ? "Eco" : "Standard"), "eco") +
      b("Ambient motion · " + (still ? "Off" : "On"), "motion") +
      link("Telegram", "https://t.me/+bZVNKXLy4b8zNzI0") +
      link("X · @aiyhwhai", "https://x.com/aiyhwhai") +
      "<p>ai.yh.wh.ai · Never let hard times humble us!</p>";
  }
  article.innerHTML = "<h2>" + title + "</h2>" + body;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  if (key === "token") {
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
});
function resize() {
  paint($("#sky"), innerWidth, innerHeight);
  game?.resize();
}
resize();
window.addEventListener("resize", resize);
try {
  let { start } = await import("./game.js");
  game = start({
    initial: cast[chosen][0],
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
    settings: () => ({ still, eco, trail }),
  });
  loading = false;
  if (pending !== undefined) visit(pending);
  else if (location.search.includes("play")) visit(0);
  else if (
    ["cinema", "join", "flock", "token", "lab"].includes(location.hash.slice(1))
  )
    panel(location.hash.slice(1).replace("join", "menu"));
} catch (error) {
  console.warn(error);
  loading = false;
  if (pending !== undefined) panel("offline");
  $("#view").hidden = true;
  document.body.classList.add("fallback");
}
