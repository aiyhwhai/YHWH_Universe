// RocketSheep Fleecefall rules: medals and Wool from the classic game, district
// ranks, the island builder, growth, daily tufts and the share-link allowlist.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freshSave, normalise, woolBalance, gameTier, serialise } from "../src/save/schema.js";
import { migrateOdyssey } from "../src/save/migrate.js";
import { games as gameIds, districts as catalogDistricts } from "../src/save/catalog.js";
import { classicPanels, isClassicLink, classicPlace } from "../src/classic-links.js";
import { economy, games, districts, destinations, pieces, growth, ranks, stations, features } from "../fleecefall/src/data.js";
import {
  syncClassic,
  districtRank,
  districtPoints,
  buy,
  place,
  move,
  store,
  spare,
  canPlace,
  growIsland,
  islandValue,
  tuftsLeft,
  takeTuft,
  finishTutorial,
  pieceOpen,
  pay,
  stationSpots,
  ff,
  hash,
} from "../fleecefall/src/rules.js";

const fixture = (name) => JSON.parse(readFileSync(new URL("./fixtures/odyssey/" + name + ".json", import.meta.url)));
const opts = { now: 1765843200000, random: () => 0.5 };
const fresh = () => freshSave(opts);

test("every game and district in the save catalogue has a home in Fleecefall", () => {
  assert.deepEqual(Object.keys(games).sort(), [...gameIds].sort());
  assert.deepEqual(Object.keys(districts).sort(), Object.keys(catalogDistricts).sort());
  for (const [k, d] of Object.entries(districts)) assert.deepEqual(d.games, catalogDistricts[k]);
});

test("every classic link Fleecefall uses is on the allowlist, and nothing that spends is", () => {
  const used = [
    ...Object.values(games).flatMap((g) => g.links.map((l) => l.open)),
    ...Object.values(districts).flatMap((d) => d.extras.map((l) => l.open)),
    ...Object.values(destinations).flatMap((d) => d.links.map((l) => l.open)),
  ];
  for (const key of used) assert.ok(isClassicLink(key), key + " is not an allowed classic link");
  for (const bad of ["claim-all", "kit-gear-1", "upgrade-gear-2", "forge-3", "refill-1", "retry", "sound", "eco", "copy", "hold-0-1"])
    assert.equal(isClassicLink(bad), false, bad);
  assert.equal(classicPanels.some((k) => /^(claim|kit|upgrade|forge|hold|refill|buy)/.test(k)), false);
  assert.deepEqual(classicPlace("room-2", 18), { room: 2 });
  assert.deepEqual(classicPlace("side-6", 18), { side: 6 });
  assert.equal(classicPlace("side-8", 18), null);
  assert.equal(classicPlace("side-28", 18), null);
  assert.deepEqual(classicPlace("side-27", 18), { side: 27 });
  assert.equal(classicPlace("room-4", 18), null);
});

test("the classic game reads the share link before any other start parameter", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(app, /else if \(params\.has\("open"\) && !modal\.open\) openShared\(params\.get\("open"\)\)/);
  assert.match(app, /if \(key === "play" \|\| !isClassicLink\(key, worlds\.length\)\) return visit\(0\);/);
});

test("a migrated save syncs without paying for medals it already holds", () => {
  const old = fixture("veteran");
  const save = migrateOdyssey(old, opts);
  const before = woolBalance(save);
  const r = syncClassic(save, old, opts.now);
  assert.equal(r.wool, 0);
  assert.equal(r.medals.length, 0);
  assert.equal(woolBalance(save), before);
});

test("a new medal in the classic game pays its finish and first-medal bonus once", () => {
  const old = fixture("fresh");
  const save = migrateOdyssey(old, opts);
  const start = woolBalance(save);
  const tierBefore = gameTier(save, "sky-mail");
  assert.equal(tierBefore, 0);
  const next = structuredClone(old);
  next.done = [...(next.done || []), "mail"];
  const r = syncClassic(save, next, opts.now);
  assert.equal(gameTier(save, "sky-mail"), 1);
  const want = economy.shortFinish[1] + economy.firstMedal[1];
  assert.equal(r.wool, want);
  assert.equal(woolBalance(save), start + want);
  // A second sync of the same classic save pays nothing.
  const again = syncClassic(save, next, opts.now);
  assert.equal(again.wool, 0);
  assert.equal(woolBalance(save), start + want);
});

test("a better tier on a flagship pays the difference and the next first-medal bonus", () => {
  const old = fixture("fresh");
  const save = migrateOdyssey(old, opts);
  const a = structuredClone(old);
  a.done = [...(a.done || []), "wing0"];
  syncClassic(save, a, opts.now);
  const mid = woolBalance(save);
  const b = structuredClone(a);
  b.best = { ...(b.best || {}), stars0: 3 };
  b.best.starswing0 = 3;
  b.done.push("goldwing0");
  const r = syncClassic(save, b, opts.now);
  assert.equal(gameTier(save, "comet-wing"), 3);
  assert.equal(r.wool, economy.flagshipFinish[3] - economy.flagshipFinish[1] + economy.firstMedal[2] + economy.firstMedal[3]);
  assert.equal(woolBalance(save), mid + r.wool);
});

test("signed-in rewards queue as pending claims with stable ids, never local Wool", () => {
  const save = fresh();
  save.wool.server = { balance: 500, revision: 3, at: 1 };
  const result = { tier: 1, time: 61000, score: null };
  assert.ok(pay(save, 1000, "finish", "sky-mail/delivery-round-1", opts.now, result));
  assert.equal(pay(save, 1000, "finish", "sky-mail/delivery-round-1", opts.now, result), false);
  // A higher tier on the same event is a new finish.
  assert.ok(pay(save, 500, "finish", "sky-mail/delivery-round-1", opts.now, { ...result, tier: 2 }));
  // The server adds the first-medal bonus itself and does not pay tufts.
  assert.ok(pay(save, 5000, "first", "sky-mail-1"));
  assert.equal(pay(save, 500, "tuft", "1-0"), false);
  assert.equal(save.wool.local, 0);
  assert.equal(save.wool.pending.length, 2);
  // Claims match the ledger's shape (docs/save/ledger.md, B5).
  assert.deepEqual(
    { kind: save.wool.pending[0].kind, ref: save.wool.pending[0].ref, result: save.wool.pending[0].result },
    { kind: "finish", ref: "sky-mail/delivery-round-1", result },
  );
  assert.equal(finishTutorial(save, 60000, opts.now), economy.tutorialGrant);
  assert.equal(save.wool.pending.at(-1).kind, "tutorial");
  assert.equal(normalise(save, opts).wool.pending.length, 3);
  assert.match(save.wool.pending[0].id, /^[a-z0-9-]{8,40}$/);
  // The id survives normalisation, so the server can credit it once.
  assert.equal(normalise(save, opts).wool.pending[0].id, save.wool.pending[0].id);
  assert.equal(hash("a"), hash("a"));
  assert.notEqual(hash("a"), hash("b"));
  // A signed-in player cannot spend through the local path.
  save.island.owned = {};
  assert.equal(buy(save, "puff-bush").ok, false);
});

test("caught sheep and the classic garage follow into the save", () => {
  const old = fixture("fresh");
  const save = migrateOdyssey(old, opts);
  const next = structuredClone(old);
  next.bag = { ...(next.bag || {}), caught: ["kip", "nova"] };
  const r = syncClassic(save, next, opts.now);
  assert.deepEqual(r.sheep.sort(), ["kip", "nova"]);
  assert.deepEqual(save.pilot.flock, ["kip", "nova"]);
});

test("district ranks rise with medals across the district's three games", () => {
  const save = fresh();
  assert.equal(districtRank(save, "sky"), 0);
  save.medals["comet-wing/marshmallow-mile"] = { tier: 3, time: null, score: null, runs: 1, at: 1, verified: false };
  assert.equal(districtPoints(save, "sky"), 3);
  assert.equal(districtRank(save, "sky"), 1);
  assert.equal(pieceOpen(save, "ring-gate"), true);
  assert.equal(pieceOpen(save, "comet-statue"), false);
  for (const g of ["sky-mail/delivery-round", "comet-chase/beacon-run"])
    save.medals[g] = { tier: 3, time: null, score: null, runs: 1, at: 1, verified: false };
  assert.equal(districtRank(save, "sky"), ranks.length - 1);
  assert.equal(pieceOpen(save, "comet-statue"), true);
});

test("the builder buys, places, moves and stores pieces within the rules", () => {
  const save = fresh();
  assert.equal(buy(save, "pine").ok, false, "no Wool yet");
  assert.equal(finishTutorial(save, 42000), economy.tutorialGrant);
  assert.equal(finishTutorial(save, 1), 0, "the grant is paid once");
  assert.equal(woolBalance(save), economy.tutorialGrant);
  assert.equal(buy(save, "ring-gate").ok, false, "rank-locked piece");
  assert.ok(buy(save, "pine").ok);
  assert.equal(woolBalance(save), economy.tutorialGrant - pieces.pine.price);
  assert.equal(spare(save, "pine"), 1);
  const spot = { x: 2, z: -3 };
  assert.ok(canPlace(save, "pine", spot.x, spot.z));
  const p = place(save, "pine", spot.x, spot.z, 90);
  assert.ok(p);
  assert.equal(spare(save, "pine"), 0);
  assert.equal(place(save, "pine", -2, -3), null, "only as many as owned");
  // Not on a station, not off the island, not on top of another piece.
  for (const s of stationSpots()) assert.equal(canPlace(save, "pine", s.x, s.z), false, s.key);
  assert.equal(canPlace(save, "pine", 40, 0), false);
  assert.ok(buy(save, "puff-bush").ok);
  assert.equal(place(save, "puff-bush", spot.x + 0.3, spot.z), null);
  assert.ok(move(save, p.id, -2, -3, 45));
  assert.equal(save.island.pieces[0].rot, 45);
  assert.ok(store(save, p.id));
  assert.equal(save.island.pieces.length, 0);
  assert.equal(spare(save, "pine"), 1);
  // The save stays valid and small.
  const again = normalise(JSON.parse(serialise(save)), opts);
  assert.deepEqual(again.island.owned, save.island.owned);
  assert.ok(JSON.stringify(save.fleecefall).length < 4096);
});

test("piece ids stay unique when pieces are stored and placed again", () => {
  const save = fresh();
  save.wool.local = 1e6;
  const ids = new Set();
  for (let i = 0; i < 6; i++) {
    assert.ok(buy(save, "puff-bush").ok);
    const p = place(save, "puff-bush", -4 + (i % 3) * 2.5, -2 + Math.floor(i / 3) * 2.5);
    assert.ok(p, "placed " + i);
    ids.add(p.id);
  }
  store(save, [...ids][0]);
  const p = place(save, "puff-bush", -4, -2);
  assert.ok(p);
  assert.ok(!save.island.pieces.some((q, i, a) => a.findIndex((r) => r.id === q.id) !== i));
});

test("the island grows with what it holds and never shrinks", () => {
  const save = fresh();
  save.wool.local = 1e7;
  assert.equal(save.island.stage, 0);
  while (islandValue(save) < growth[1]) buy(save, "flower-bed");
  assert.equal(save.island.stage, 1);
  buy(save, "observatory");
  assert.ok(save.island.stage >= 4);
  const s = save.island.stage;
  save.island.owned = {};
  assert.equal(growIsland(save), false);
  assert.equal(save.island.stage, s);
});

test("five Wool tufts regrow each local day and each pays once", () => {
  const save = fresh();
  const day = new Date(2026, 11, 16, 10).getTime();
  assert.equal(tuftsLeft(save, day).length, economy.tuftsPerDay);
  assert.ok(takeTuft(save, 2, day));
  assert.equal(takeTuft(save, 2, day), false);
  assert.equal(tuftsLeft(save, day).length, economy.tuftsPerDay - 1);
  assert.equal(woolBalance(save), economy.tuftValue);
  const tomorrow = new Date(2026, 11, 17, 9).getTime();
  assert.equal(tuftsLeft(save, tomorrow).length, economy.tuftsPerDay);
  assert.ok(takeTuft(save, 2, tomorrow));
  assert.equal(takeTuft(save, 9, tomorrow), false);
  assert.equal(features.tufts.length, economy.tuftsPerDay);
});

test("the Fleecefall section repairs itself from damaged data", () => {
  const save = fresh();
  save.fleecefall = { tufts: "x", nextId: -4, log: "no" };
  const f = ff(save);
  assert.deepEqual(f.tufts, { day: "", got: [] });
  assert.equal(f.nextId, 1);
  assert.deepEqual(f.log, []);
});

test("prices sit in the F1 draft bands and stations fit on the first island", () => {
  for (const [id, p] of Object.entries(pieces)) {
    assert.ok(Number.isSafeInteger(p.price) && p.price >= 2500 && p.price <= 250000, id);
    assert.match(id, /^[a-z0-9][a-z0-9-]{0,39}$/);
  }
  const spots = stationSpots();
  for (let i = 0; i < spots.length; i++)
    for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i], b = spots[j];
      if (a.key.startsWith("tuft") && b.key.startsWith("tuft")) continue;
      if ([a.key, b.key].includes("skyrock")) continue; // floats above the ground
      if (a.key === "ledge" && b.key === "tuft1") continue; // the tuft sits on the ledge
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= Math.min(a.r, b.r), a.key + " overlaps " + b.key);
    }
  assert.equal(Object.keys(stations).length, 6);
});

test("payouts and flagships match the Wool table the server ledger uses", async () => {
  const { payouts, flagships, practice } = await import("../src/save/economy.js");
  assert.deepEqual(economy.shortFinish, payouts.short);
  assert.deepEqual(economy.flagshipFinish, payouts.flagship);
  assert.deepEqual(economy.firstMedal, payouts.firstMedal);
  assert.equal(economy.tutorialGrant, payouts.tutorial);
  for (const [id, g] of Object.entries(games)) {
    if (practice.includes(id)) continue;
    assert.equal(g.kind === "flagship", flagships.includes(id), id);
  }
});

test("the common game frame: pause always has Resume, Restart and Leave; results show the island payout", async () => {
  const { pauseFrame, resultsFrame, islandPayout } = await import("../src/frame.js");
  const b = (name, key) => `<button data-panel="${key}">${name}</button>`;
  const bare = pauseFrame("<p>Tips</p>", b);
  for (const key of ["resume", "retry-game", "leave-game"]) assert.match(bare, new RegExp(`data-panel="${key}"`));
  const full = pauseFrame(b("Resume", "resume") + b("Restart", "start-x") + b("Leave for Bay", "land-1"), b);
  assert.equal((full.match(/<button/g) || []).length, 3, "nothing doubled");
  // A guest with an island: a new bronze on Sky Mail shows its Wool.
  const save = fresh();
  const store = new Map([["fleecefall.save", JSON.stringify(save)]]);
  const old = migrateOdyssey(null, opts) && JSON.parse(readFileSync(new URL("./fixtures/odyssey/fresh.json", import.meta.url)));
  old.done = [...(old.done || []), "mail"];
  store.set("odyssey", JSON.stringify(old));
  const storage = { getItem: (k) => store.get(k) ?? null };
  const pay = islandPayout(storage, opts.now);
  assert.ok(pay.medals.length >= 1 && pay.wool > 0, pay);
  const html = resultsFrame("<p>Summary</p>", { won: true }, pay);
  assert.match(html, /Bronze medal · Sky Mail/);
  assert.match(html, /waiting on your island/);
  assert.match(html, /href="fleecefall\/"/);
  assert.equal(JSON.parse(store.get("fleecefall.save")).wool.local, save.wool.local, "previewing pays nothing");
  // No island yet: a plain strip and no island link.
  assert.equal(islandPayout({ getItem: () => null }), null);
  assert.doesNotMatch(resultsFrame("", { won: false }, null), /href=/);
});

// ---- Display text and languages (J7, J8) -------------------------------------------
test("every piece of display text has a European Portuguese translation with the same slots and tags", async () => {
  const { englishStrings } = await import("./fleecefall-strings.mjs");
  const all = await englishStrings();
  const pt = (await import("../fleecefall/src/strings/pt-PT.js")).default;
  assert.ok(all.size > 400, "the string scan found the game's text");
  const missing = [...all.keys()].filter((k) => !(k in pt));
  assert.deepEqual(missing, [], "strings with no pt-PT line");
  const unused = Object.keys(pt).filter((k) => !all.has(k));
  assert.deepEqual(unused, [], "pt-PT lines no code uses");
  const shape = (s) => [...(s.match(/\{\w+\}|<\/?\w+>/g) || [])].sort().join(" ");
  for (const [en, tr] of Object.entries(pt)) {
    assert.equal(shape(tr), shape(en), `slots and tags differ in: ${en}`);
    assert.ok(tr.trim(), `empty translation for: ${en}`);
  }
});

test("t() translates, fills slots and falls back to English", async () => {
  // The same module instance data.js uses: its import carries a ?v= hash.
  const spec = readFileSync(new URL("../fleecefall/src/data.js", import.meta.url), "utf8").match(/"\.\/(strings\.js[^"]*)"/)[1];
  const s = await import("../fleecefall/src/" + spec);
  assert.equal(s.setLanguage("pt-PT"), "pt-PT");
  assert.equal(s.t("Paused"), "Em pausa");
  assert.equal(s.t("{n} medals", { n: 4 }), "4 medalhas");
  assert.equal(s.t("A string nobody translated"), "A string nobody translated");
  assert.equal(pieces["puff-bush"].name, "Arbusto fofo", "data tables read in the current language");
  assert.equal(ranks[2].name, "Prata");
  assert.equal(s.setLanguage("klingon"), "en", "an unknown language falls back to English");
  assert.equal(pieces["puff-bush"].name, "Puff bush");
  assert.equal(s.t("{a} and {b}", { a: 1 }), "1 and {b}", "a missing slot stays visible");
  assert.equal(s.detectLanguage(["pt-BR", "en"]), "pt-PT");
  assert.equal(s.detectLanguage(["fr", "en-GB"]), "en");
  assert.equal(s.detectLanguage(["de"]), "en");
  // The save keeps the choice; anything else reads as "follow the device".
  assert.equal(normalise({ settings: { language: "pt-PT" } }).settings.language, "pt-PT");
  assert.equal(normalise({ settings: { language: "xx" } }).settings.language, null);
});

// ---- Round 4: WallSheep, cues, performance and reach --------------------------

// Every module main.js reaches through static imports (dynamic import() is not followed).
function staticGraph(start = "fleecefall/src/main.js") {
  const seen = new Set();
  const root = new URL("../", import.meta.url);
  const walk = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(new URL(file, root), "utf8");
    for (const m of code.matchAll(/^\s*(?:import|export)\s[^;]*?from\s*["']([^"']+)["']|^\s*import\s*["']([^"']+)["']/gm))
      walk(new URL((m[1] || m[2]).split("?")[0], new URL(file, root)).href.slice(root.href.length));
  };
  walk(start);
  return seen;
}

test("H2: market code is not part of the game's start-up; it loads only in WallSheep", () => {
  const graph = staticGraph();
  assert.ok(graph.has("fleecefall/src/wallsheep.js"));
  assert.ok(!graph.has("fleecefall/src/market.js"), "market.js must not be imported statically");
  const mintRe = /2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump/;
  for (const f of graph) {
    if (f.startsWith("assets/")) continue;
    const code = readFileSync(new URL("../" + f, import.meta.url), "utf8");
    assert.doesNotMatch(code, /dexscreener\.com|jup\.ag|pump\.fun\/coin/i, f + " carries market code");
    assert.doesNotMatch(code, mintRe, f + " carries the token mint");
  }
  const ws = readFileSync(new URL("../fleecefall/src/wallsheep.js", import.meta.url), "utf8");
  assert.match(ws, /import\("\.\/market\.js\?v=[\da-f]+"\)/, "WallSheep imports the market on demand");
});

test("H1: WallSheep only reads prices: no wallet, signing or transactions, and the same venues as the classic exchange", async () => {
  const m = await import("../fleecefall/src/market.js");
  const rules = readFileSync(new URL("../src/rules.js", import.meta.url), "utf8");
  assert.equal(rules.match(/export const mint = "(\w+)"/)[1], m.mint);
  const exchange = readFileSync(new URL("../src/exchange.js", import.meta.url), "utf8");
  for (const [id, v] of Object.entries(m.venues)) assert.ok(exchange.includes(v.url.replace(m.mint, "")), id + " links where the classic venue does");
  assert.deepEqual(Object.keys(m.venues), ["jupiter", "pump", "meteora", "pancake"]);
  for (const f of ["market.js", "wallsheep.js"]) {
    const code = readFileSync(new URL("../fleecefall/src/" + f, import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(code, /signTransaction|signMessage|sendTransaction|signAndSend|window\.solana|phantom|\.connect\(|method:\s*"POST"/i, f);
  }
});

test("H1: the market tells loading, live, delayed, stale and unavailable truthfully", async () => {
  const m = await import("../fleecefall/src/market.js");
  const pool = (o = {}) => ({ chainId: "solana", baseToken: { address: m.mint }, priceUsd: "0.0123", liquidity: { usd: 5000 }, priceChange: { h24: -3.2 }, volume: { h24: 900 }, dexId: "raydium", ...o });
  assert.equal(m.bestPool([pool({ chainId: "bsc" }), pool({ baseToken: { address: "x" } }), pool({ liquidity: { usd: 0 } })]), null);
  assert.equal(m.bestPool([pool(), pool({ liquidity: { usd: 9000 }, dexId: "meteora" })]).dexId, "meteora");
  let clock = 1_000_000, answer = [pool()], calls = 0;
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const fetchImpl = async (url) => {
    calls++;
    assert.ok(url.startsWith(m.feedHost) && url.endsWith(m.mint));
    if (answer instanceof Error) throw answer;
    return { ok: true, json: async () => answer };
  };
  const market = m.createMarket({ fetchImpl, storage, now: () => clock });
  assert.equal(market.read().state, "unavailable", "nothing read yet");
  const first = market.refresh();
  assert.equal(market.read().state, "loading");
  await first;
  let r = market.read();
  assert.equal(r.state, "live");
  assert.equal(r.snap.price, 0.0123);
  assert.equal(r.snap.change24, -3.2);
  assert.equal(r.snap.marketCap, null, "missing numbers stay missing, never zero");
  // The feed goes quiet: the old reading ages from delayed to stale.
  answer = new Error("offline");
  clock += 5 * 60e3;
  await market.refresh();
  r = market.read();
  assert.equal(r.state, "delayed");
  assert.equal(r.error, "network");
  clock += 20 * 60e3;
  assert.equal(market.read().state, "stale");
  // A later visit starts from the reading cached on this device, still marked stale.
  const again = m.createMarket({ fetchImpl, storage, now: () => clock });
  assert.equal(again.read().state, "stale");
  assert.equal(again.read().snap.price, 0.0123);
  // A feed with no pool for the token is unavailable, not a price of zero.
  const empty = m.createMarket({ fetchImpl: async () => ({ ok: true, json: async () => ({ pairs: [] }) }), storage: { getItem: () => null, setItem() {} }, now: () => clock });
  await empty.refresh();
  assert.equal(empty.read().state, "unavailable");
  assert.equal(empty.read().error, "no pool");
  assert.ok(calls >= 3);
});

test("J6: every sound has a visual cue, and captions name the ones the picture might not", async () => {
  const a = await import("../fleecefall/src/audio.js");
  assert.deepEqual(Object.keys(a.cues).sort(), a.soundNames().sort());
  for (const [k, c] of Object.entries(a.cues)) assert.ok(c.seen, k + " has no visual cue");
  for (const k of ["tuft", "coin", "medal", "deny", "launch", "crash", "grow"]) assert.ok(a.cues[k].caption, k + " has a caption");
  const seen = [];
  a.setCueHandler((name) => seen.push(name));
  a.sfx("coin");
  a.sfx("open");
  assert.deepEqual(seen, ["coin"], "captions fire even with sound off, and only for captioned sounds");
});

test("K6: diagnostics scrub addresses, tokens, emails and query strings, and sum up frame times", async () => {
  const d = await import("../fleecefall/src/diagnostics.js");
  const line = d.scrub("Failed at https://x.io/a?session=abc for 2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump token " + "ab".repeat(32) + " me@example.com");
  assert.doesNotMatch(line, /session=|2jw72|abab|example\.com/);
  assert.match(line, /\[address\].*\[hex\].*\[email\]/);
  const s = d.frameSummary([16, 16, 17, 16, 50, 16, 16, 16, 16, 18]);
  assert.equal(s.median, 16);
  assert.equal(s.worst, 50);
  assert.equal(s.over33, 1);
  assert.equal(d.frameSummary([]), null);
  assert.equal(normalise({}).settings.diagnostics, false, "off unless the player turns it on");
  assert.equal(normalise({}).settings.captions, false);
});

test("K2: the page preloads exactly the modules main.js needs, so they load in parallel", () => {
  const html = readFileSync(new URL("../fleecefall/index.html", import.meta.url), "utf8");
  const pre = new Set([...html.matchAll(/<link rel="modulepreload" href="([^"?]+)/g)].map((m) => new URL(m[1], "http://x/fleecefall/").pathname.slice(1)));
  assert.deepEqual([...pre].sort(), [...staticGraph()].sort());
});

test("every feature the classic game links to has a door in Fleecefall", () => {
  const src = ["data.js", "main.js", "social.js", "wallsheep.js", "starmap.js"].map((f) => readFileSync(new URL("../fleecefall/src/" + f, import.meta.url), "utf8")).join("\n");
  const used = new Set([...src.matchAll(/L\("[^"]*", "([\w-]+)"\)|data-classic="([\w-]+)"/g)].map((m) => m[1] || m[2]));
  // Reached inside another panel of the classic game.
  const inside = { "play-circuit": "grid" };
  for (const key of classicPanels) assert.ok(used.has(key) || used.has(inside[key]), key + " has no door");
  const places = ["room-1", "room-2", "room-3", ...Array.from({ length: 8 }, (_, i) => "side-" + i), ...Array.from({ length: 18 }, (_, i) => "side-" + (10 + i))];
  for (const p of places) assert.ok(used.has(p), p + " has no door");
  assert.equal(destinations.outer.links.length, 18);
});

test("playing together loads on first use, and every action main.js forwards exists in together.js", () => {
  assert.ok(![...staticGraph()].some((f) => f.endsWith("together.js")), "together.js stays out of start-up (K2)");
  assert.ok(![...staticGraph()].some((f) => f.endsWith("save/goals.js")));
  const main = readFileSync("fleecefall/src/main.js", "utf8");
  const listed = JSON.parse(/const togetherActions = (\[[^\]]*\]);/.exec(main)[1]);
  const src = readFileSync("fleecefall/src/together.js", "utf8");
  const block = src.slice(src.indexOf("const actions = {"), src.indexOf("const forms = {"));
  const defined = [...block.matchAll(/^    "?([\w-]+)"?: /gm)].map((m) => m[1]);
  assert.deepEqual([...listed].sort(), [...defined].sort());
});

test("F5: every server goal has words in the game, and district goals name real districts", async () => {
  const { dailyGoals, weeklyGoals } = await import("../src/save/goals.js");
  const src = readFileSync("fleecefall/src/together.js", "utf8");
  const words = src.slice(src.indexOf("const goalText = {"), src.indexOf("};", src.indexOf("const goalText = {")));
  for (const id of [...Object.keys(dailyGoals), ...Object.keys(weeklyGoals)]) {
    if (id.startsWith("district-") && districts[id.slice(9)]) continue;
    assert.ok(words.includes(`"${id}"`) || words.includes(`${id}:`), id);
  }
  // Every district the server names a goal after is one of the game's districts.
  const named = Object.keys(dailyGoals).filter((id) => id.startsWith("district-")).map((id) => id.slice(9));
  assert.deepEqual(named.sort(), Object.keys(districts).sort());
});

test("Loomworks: message nonces fit the server's rule, and room text is escaped before it is shown", () => {
  const src = readFileSync("fleecefall/src/together.js", "utf8");
  const server = readFileSync("live-flock/worker/loom.js", "utf8");
  const rule = new RegExp(/const nonce = \(v\) => typeof v === "string" && \/(.+)\/\.test\(v\);/.exec(server)[1]);
  const make = new Function(`return ${/nonce: (\[\.\.\.crypto[^;]+?\.join\(""\))/.exec(src)[1]}`);
  for (let i = 0; i < 50; i++) assert.match(make(), rule);
  // Every server string drawn into the room goes through esc().
  for (const field of ["m.text", "s.name", "x.name"]) {
    const uses = src.split(field).length - 1;
    const escaped = src.split(`esc(${field})`).length - 1 + src.split(`textContent = ${field}`).length - 1;
    assert.ok(uses > 0 && escaped >= 1, field);
  }
  assert.ok(!/innerHTML[^;]*\$\{m\.text\}/.test(src));
});

// L2: the page's Content-Security-Policy lets it reach only its own files, the
// Live Flock endpoint the game uses and the WallSheep price feed. Inline
// scripts and handlers are refused, so none may be written.
test("L2: the Content-Security-Policy names the real endpoint and the price feed, and no code uses inline handlers", async () => {
  const html = readFileSync(new URL("../fleecefall/index.html", import.meta.url), "utf8");
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  assert.ok(csp, "the page has a CSP");
  const rule = (name) => csp.split(";").map((r) => r.trim().split(/\s+/)).find(([n]) => n === name)?.slice(1) || [];
  assert.deepEqual(rule("script-src"), ["'self'"], "scripts only from the site, none inline");
  assert.deepEqual(rule("object-src"), ["'none'"]);
  const { endpoint } = await import("../src/session.js");
  assert.ok(rule("connect-src").includes(new URL(endpoint).origin), "connect-src allows " + new URL(endpoint).origin);
  const market = readFileSync(new URL("../fleecefall/src/market.js", import.meta.url), "utf8");
  for (const host of new Set([...market.matchAll(/https:\/\/(api\.[\w.-]+)/g)].map((m) => m[1])))
    assert.ok(rule("connect-src").includes("https://" + host), "connect-src allows the feed " + host);
  const { readdirSync } = await import("node:fs");
  for (const f of readdirSync(new URL("../fleecefall/src/", import.meta.url)).filter((f) => f.endsWith(".js"))) {
    const src = readFileSync(new URL("../fleecefall/src/" + f, import.meta.url), "utf8");
    assert.doesNotMatch(src, /\son[a-z]+="/, f + " writes an inline event handler");
    assert.doesNotMatch(src, /javascript:/i, f + " writes a javascript: URL");
  }
});

// J10: photo mode's filters give the same picture where canvas filters are
// missing (the colour-matrix fallback), and its files have readable names.
test("J10: photo filters fall back to colour matrices, and photos get dated names", async () => {
  const { filterSteps, applySteps, photoName, filters, frames, lenses } = await import("../fleecefall/src/photokit.js");
  const px = (css, rgb) => Array.from(applySteps(new Uint8ClampedArray([...rgb, 255]), filterSteps(css))).slice(0, 3).map(Math.round);
  assert.deepEqual(px("grayscale(1)", [255, 0, 0]), [54, 54, 54]);
  assert.deepEqual(px("brightness(0.5)", [200, 100, 50]), [100, 50, 25]);
  assert.deepEqual(px("contrast(0)", [10, 200, 90]), [128, 128, 128]);
  assert.deepEqual(px("", [10, 20, 30]), [10, 20, 30]);
  for (const [, , css] of filters) for (const step of filterSteps(css)) assert.equal(step.m.length, 9);
  assert.equal(filters.length, 6);
  assert.equal(frames.length, 4);
  assert.equal(lenses.length, 3);
  assert.equal(photoName("home", new Date(2026, 11, 16, 9, 5)), "fleecefall-home-2026-12-16-0905.png");
  assert.equal(photoName("Candy Kingdom!", new Date(2026, 0, 2, 23, 59)), "fleecefall-candy-kingdom-2026-01-02-2359.png");
});
