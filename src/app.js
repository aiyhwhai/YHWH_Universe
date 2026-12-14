import { isles, cast, places, mint, quote } from "./rules.js";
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
let done = new Set();
try {
  const save = JSON.parse(localStorage.odyssey || "{}");
  done = new Set(save.done);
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
      pilot: cast[chosen][0],
      done: [...done],
      trail,
      eco,
    });
  } catch {
    toast("Storage unavailable · progress lasts this visit");
  }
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
    toast(isles[side].place);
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
async function market() {
  let el = $("#price"),
    control = new AbortController(),
    timeout = setTimeout(() => control.abort(), 8000);
  try {
    const res = await fetch(
      "https://api.dexscreener.com/token-pairs/v1/solana/" + mint,
      { signal: control.signal, cache: "no-store" },
    );
    if (!res.ok) throw Error();
    let pair = quote(await res.json());
    if (!pair) throw Error();
    el.textContent =
      "USD $" +
      Number(pair.priceUsd).toLocaleString("en-US", {
        maximumSignificantDigits: 5,
      }) +
      " · fetched " +
      new Date().toLocaleTimeString();
  } catch {
    el.textContent = "Price unavailable · check the source below.";
  } finally {
    clearTimeout(timeout);
  }
}
function showPilot() {
  const [, name, art] = cast[chosen];
  $("#portrait").src = "img/" + art;
  $("#pilotName").textContent = name;
}
showPilot();
function panel(key) {
  if (key === "collect") {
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
  if (key === "crazy" || key === "party") {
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
      b("View missions", "missions");
  } else if (key === "missions") {
    title = "Missions & badges";
    body =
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
      places
        .map((v, i) => go(v.name + (i === room ? " · here" : ""), i))
        .join("") + isles.map((v, i) => b(v.place, "isle-" + i)).join("");
  } else if (key === "help") {
    title = "How to play";
    body =
      "<p>Use WASD, arrow keys or the joystick to move. Drag the sky to turn. Jump with Space or the up button. Change pilots from the menu at any time.</p><p>Walk into a portal or open the map. Approach a sheep, screen or star and press E or tap the action button.</p><p>Cross the rainbow bridges to meet the island guides. Collect three starlights in the portal rooms and return to GodSheep. Progress saves on this device.</p>" +
      (room < 0 ? go("Play now", 0) : b("View missions", "missions"));
  } else if (key === "token") {
    title = "$YHWH on Solana";
    body =
      "<code>" +
      mint +
      '</code><button id="copy" data-panel="copy">Copy address</button><strong id="price">Checking price…</strong><p>Highest-liquidity matching pool reported by DEX Screener. Quotes may be delayed.</p>' +
      b("Refresh quote", "token") +
      link("DEX Screener", "https://dexscreener.com/solana/" + mint) +
      link("Pump.fun", "https://pump.fun/coin/" + mint);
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
  if (key === "token") market();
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
