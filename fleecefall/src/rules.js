// Fleecefall game rules on top of save schema v2: medals and Wool payouts,
// district ranks, the island builder, island growth and daily Wool tufts.
// Pure functions over a save object; the caller writes the save afterwards.
import {
  gameTier,
  earnLocal,
  spendLocal,
  woolBalance,
  limits,
  recordRun,
} from "../../src/save/schema.js?v=e243f4da8275";
import { finishPay, ceilings } from "../../src/save/economy.js?v=9bcb9406754b";
import { migrateOdyssey, isOdyssey } from "../../src/save/migrate.js?v=3a41806cccfd";
import { sheep, starters } from "../../src/save/catalog.js?v=d94712c9af2c";
import {
  economy,
  games,
  districts,
  ranks,
  pieces,
  growth,
  islandRadius,
  stations,
  stationRadius,
  features,
} from "./data.js?v=bb8c7db75dc5";

// Fleecefall's own section of the save. Schema v2 keeps unknown sections
// untouched (up to 4 KB each), so older builds never lose it.
export function ff(save) {
  const s = save.fleecefall && typeof save.fleecefall === "object" ? save.fleecefall : {};
  save.fleecefall = {
    tufts: s.tufts && typeof s.tufts.day === "string" ? s.tufts : { day: "", got: [] },
    nextId: Number.isSafeInteger(s.nextId) && s.nextId > 0 ? s.nextId : 1,
    tutorialMs: Number.isSafeInteger(s.tutorialMs) ? s.tutorialMs : null,
    visits: Number.isSafeInteger(s.visits) ? s.visits : 0,
    log: Array.isArray(s.log) ? s.log.slice(-12) : [],
    // Today's finishes of the rebuilt games, for the guest copy of the
    // server's repeat-payout ceilings: { day, n: { "game/event": count }, wool }.
    fin: s.fin && typeof s.fin.day === "string" && s.fin.n && typeof s.fin.n === "object" ? { day: s.fin.day, n: s.fin.n, wool: Number.isSafeInteger(s.fin.wool) ? s.fin.wool : 0 } : { day: "", n: {}, wool: 0 },
  };
  return save.fleecefall;
}

export const has = (save, flag) => save.flags.includes(flag);
export function flag(save, id) {
  if (!save.flags.includes(id) && save.flags.length < limits.flags) save.flags.push(id);
}

// A short stable hash, so each reward has a fixed claim id the server can
// credit once (FNV-1a, two rounds for 16 hex digits).
export function hash(text) {
  let a = 0x811c9dc5,
    b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193) >>> 0;
    b = Math.imul(b ^ text.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}
// Pay Wool. Guests earn locally. A signed-in player's reward queues as a claim
// in the shape the Live Flock ledger checks (docs/save/ledger.md, B5): a
// `finish` with the run's result, or the one-off `tutorial`. The server adds
// the first-medal bonus to a finish itself, and tufts are a guest treat it
// does not pay, so neither queues a claim of its own.
export function pay(save, wool, kind, ref, now = Date.now(), result = null, run = "") {
  if (!Number.isSafeInteger(wool) || wool <= 0) return false;
  if (save.wool.server) {
    if (kind === "first") return true;
    if (kind !== "finish" && kind !== "tutorial") return false;
    // `run` makes each finish of a rebuilt game its own claim; a medal synced
    // from the classic game has none, so syncing twice queues it once.
    const id = kind.slice(0, 12) + "-" + hash(kind + ":" + ref + ":" + (result?.tier ?? "") + (run ? ":" + run : ""));
    if (save.wool.pending.some((c) => c.id === id)) return false;
    const claim = { id, kind, ref: String(ref).slice(0, 80), amount: wool, at: now };
    if (result) claim.result = { tier: result.tier, time: result.time ?? null, score: result.score ?? null };
    save.wool.pending.push(claim);
    if (save.wool.pending.length > limits.pending) save.wool.pending.shift();
    return true;
  }
  return earnLocal(save, wool);
}
// Spend Wool. Guests spend their local balance here; a signed-in player's
// Wool is spent only by the server ledger (`buyOnline`), so `spend` refuses.
export const canSpend = (save, wool) => woolBalance(save) >= wool;
export const spend = (save, wool) => !save.wool.server && spendLocal(save, wool);

// District rank from the best medal of each of its three games.
export function districtPoints(save, key) {
  return districts[key].games.reduce((n, g) => n + gameTier(save, g), 0);
}
export function districtRank(save, key) {
  const pts = districtPoints(save, key);
  let r = 0;
  ranks.forEach((rank, i) => pts >= rank.points && (r = i));
  return r;
}
export function nextRank(save, key) {
  const r = districtRank(save, key);
  return ranks[r + 1] ? { ...ranks[r + 1], need: ranks[r + 1].points - districtPoints(save, key) } : null;
}
export const medalsIn = (save, game) =>
  Object.entries(save.medals)
    .filter(([id]) => id.startsWith(game + "/"))
    .map(([id, m]) => ({ event: id.slice(game.length + 1), ...m }));

const districtOf = (game) => Object.keys(districts).find((k) => districts[k].games.includes(game));

/**
 * Bring results from the classic game into the save: medals, caught sheep and
 * the garage, which still lives there. Each medal that rises pays the finish
 * payout for its new tier, and each game that reaches a new tier pays the
 * first-time medal bonus. Nothing is paid for results that were already in the
 * save, so syncing twice never pays twice.
 */
export function syncClassic(save, old, now = Date.now()) {
  const report = { medals: [], games: [], ranks: [], wool: 0, sheep: [], changed: false };
  if (!isOdyssey(old)) return report;
  let derived;
  try {
    derived = migrateOdyssey(old, { now });
  } catch {
    return report;
  }
  const beforeGame = Object.fromEntries(Object.keys(games).map((g) => [g, gameTier(save, g)]));
  const beforeRank = Object.fromEntries(Object.keys(districts).map((k) => [k, districtRank(save, k)]));
  for (const [id, m] of Object.entries(derived.medals)) {
    const cur = save.medals[id];
    if (!cur && Object.keys(save.medals).length >= limits.medals) continue;
    const next = cur ? { ...cur } : { tier: 0, time: null, score: null, runs: 0, at: 0, verified: false };
    let changed = false;
    if (m.tier > next.tier) {
      report.medals.push({ id, from: next.tier, to: m.tier });
      next.tier = m.tier;
      next.at = now;
      next.verified = false;
      changed = true;
    }
    if (m.time && (!next.time || m.time < next.time)) (next.time = m.time), (changed = true);
    if (m.score !== null && (next.score === null || m.score > next.score)) (next.score = m.score), (changed = true);
    if (m.runs > next.runs) (next.runs = m.runs), (changed = true);
    if (changed || !cur) {
      save.medals[id] = next;
      report.changed = true;
    }
  }
  for (const { id, from, to } of report.medals) {
    const game = id.split("/")[0];
    const table = games[game]?.kind === "flagship" ? economy.flagshipFinish : economy.shortFinish;
    const wool = table[to] - (from ? table[from] : 0);
    const m = save.medals[id];
    if (pay(save, wool, "finish", id, now, { tier: to, time: m.time, score: m.score })) report.wool += wool;
  }
  for (const game of Object.keys(games)) {
    const after = gameTier(save, game);
    for (let t = beforeGame[game] + 1; t <= after; t++) {
      if (pay(save, economy.firstMedal[t], "first", game + "-" + t, now)) report.wool += economy.firstMedal[t];
      report.games.push({ game, tier: t });
    }
  }
  for (const k of Object.keys(districts)) {
    const r = districtRank(save, k);
    if (r > beforeRank[k]) report.ranks.push({ district: k, rank: r });
  }
  // Wild Flock catches join the wardrobe, and the garage mirrors the classic one.
  for (const k of derived.pilot.flock)
    if (!save.pilot.flock.includes(k)) {
      save.pilot.flock.push(k);
      report.sheep.push(k);
      report.changed = true;
    }
  save.pilot.flock = sheep.slice(starters).filter((k) => save.pilot.flock.includes(k));
  // The garage merges both ways: a vehicle or part rank bought with Wool here
  // is never lost, and builds tuned in the classic garage come across.
  const garage = JSON.stringify(save.garage);
  mergeGarage(save.garage, derived.garage);
  if (garage !== JSON.stringify(save.garage)) report.changed = true;
  if (report.wool) report.changed = true;
  return report;
}

// Every vehicle either garage owns, at the higher rank of each part. The
// classic build (paint, look, tuning) wins for vehicles it has; the active
// choice stays this save's.
export function mergeGarage(into, from) {
  for (const [k, spec] of Object.entries(from.vehicles)) {
    const mine = into.vehicles[k];
    into.vehicles[k] = { ...spec, rank: spec.rank.map((r, i) => Math.max(r, mine?.rank[i] ?? 0)) };
  }
  into.flight = into.flight || from.flight;
  return into;
}

/**
 * A finish in a game rebuilt inside Fleecefall (E20). It is recorded as the
 * medal `game/event` and paid as a `finish` claim for this run, in the shape
 * the Live Flock ledger checks. Guests are paid here with the same repeat
 * ceilings the server applies: full pay for the first five finishes of an
 * event in a day, half to the thirtieth, then nothing, and at most the daily
 * finish ceiling across all events. The first medal of each tier in a game
 * pays its bonus once (the server adds it to a signed-in player's claim).
 * `result` is { tier, time (ms), score }; `run` is a unique id for this run.
 * Practice (`practice: true`) records nothing and pays nothing.
 */
export function finishRun(save, game, event, result, { now = Date.now(), run = String(now), practice = false } = {}) {
  const id = game + "/" + event;
  const tier = Math.max(0, Math.min(3, Math.floor(result?.tier || 0)));
  const time = Number.isFinite(result?.time) && result.time >= 3000 ? Math.round(result.time) : null;
  const score = Number.isFinite(result?.score) && result.score >= 0 ? Math.floor(result.score) : null;
  const report = { id, tier, best: false, raised: false, previous: save.medals[id]?.tier || 0, wool: 0, bonus: 0, server: !!save.wool.server, games: [], ranks: [], halved: false, capped: false, practice };
  if (practice || !games[game]) return report;
  // The server refuses a medal with neither a time nor a score.
  const res = { tier: tier && time === null && score === null ? 0 : tier, time, score };
  report.tier = res.tier;
  const beforeGame = gameTier(save, game);
  const beforeRank = Object.fromEntries(Object.keys(districts).map((k) => [k, districtRank(save, k)]));
  const rec = recordRun(save, id, res, now);
  if (rec) Object.assign(report, { best: rec.best, raised: rec.raised });
  // Repeat ceilings, counted on this device for guests and by the server otherwise.
  const f = ff(save);
  const day = today(now);
  if (f.fin.day !== day) f.fin = { day, n: {}, wool: 0 };
  const n = f.fin.n[id] || 0;
  f.fin.n[id] = n + 1;
  let wool = finishPay(game, res.tier);
  if (!save.wool.server) {
    if (n >= ceilings.paidFinishes) (wool = 0), (report.capped = true);
    else if (n >= ceilings.fullFinishes) (wool = Math.floor(wool / 2)), (report.halved = true);
    const room = Math.max(0, ceilings.finishWoolPerDay - f.fin.wool);
    if (wool > room) (wool = room), (report.capped = true);
  }
  if (wool && pay(save, wool, "finish", id, now, res, run)) {
    report.wool = wool;
    if (!save.wool.server) f.fin.wool += wool;
  }
  const afterGame = gameTier(save, game);
  for (let t = beforeGame + 1; t <= afterGame; t++) {
    report.games.push({ game, tier: t });
    if (pay(save, economy.firstMedal[t], "first", game + "-" + t, now)) report.bonus += economy.firstMedal[t];
  }
  for (const k of Object.keys(districts)) {
    const r = districtRank(save, k);
    if (r > beforeRank[k]) report.ranks.push({ district: k, rank: r });
  }
  return report;
}

// Island growth. The value of everything owned decides the stage, which only rises.
export function islandValue(save) {
  return Object.entries(save.island.owned).reduce((n, [id, c]) => n + (pieces[id]?.price || 0) * c, 0);
}
export function growIsland(save) {
  const value = islandValue(save);
  let stage = save.island.stage;
  while (stage + 1 < growth.length && value >= growth[stage + 1]) stage++;
  const grew = stage > save.island.stage;
  save.island.stage = stage;
  return grew;
}
export const nextGrowth = (save) =>
  growth[save.island.stage + 1] === undefined ? null : growth[save.island.stage + 1] - islandValue(save);

// Builder rules.
export function pieceOpen(save, id) {
  const p = pieces[id];
  if (!p) return false;
  return !p.rank || districtRank(save, p.rank[0]) >= p.rank[1];
}
export const ownedCount = (save, id) => save.island.owned[id] || 0;
export const placedCount = (save, id) => save.island.pieces.filter((p) => p.piece === id).length;
export const spare = (save, id) => ownedCount(save, id) - placedCount(save, id);

// The ledger item for the next copy of a piece (src/save/economy.js).
export const pieceItem = (save, id) => `piece/${id}/${ownedCount(save, id) + 1}`;

export function buy(save, id) {
  const p = pieces[id];
  if (!p || !pieceOpen(save, id) || ownedCount(save, id) >= 999) return { ok: false, why: "locked" };
  if (Object.keys(save.island.owned).length >= limits.pieceKinds && !save.island.owned[id]) return { ok: false, why: "full" };
  if (save.wool.server) return { ok: false, why: "ledger", item: pieceItem(save, id) };
  if (!spend(save, p.price)) return { ok: false, why: "wool", need: p.price - woolBalance(save) };
  save.island.owned[id] = ownedCount(save, id) + 1;
  return { ok: true, grew: growIsland(save) };
}

// Where a piece may stand: on the island, clear of the stations and of every
// other piece except `ignore` (the one being moved).
export function stationSpots() {
  const R = stationRadius;
  const spots = Object.entries(stations).map(([key, s]) => ({
    key,
    x: Math.cos(s.angle) * R * s.at,
    z: Math.sin(s.angle) * R * s.at,
    r: s.r,
  }));
  // The car parked in front of the garage.
  const g = spots.find((s) => s.key === "garage");
  const d = Math.hypot(g.x, g.z);
  spots.push({ key: "car", x: g.x - (g.x / d) * 3.2, z: g.z - (g.z / d) * 3.2, r: 1.2 });
  spots.push({ key: "ledge", ...features.ledge }, { key: "skyrock", ...features.skyrock });
  features.tufts.forEach((t, i) => spots.push({ key: "tuft" + i, x: t.x, z: t.z, r: 0.5 }));
  return spots;
}
export function canPlace(save, id, x, z, ignore = null) {
  const p = pieces[id];
  if (!p || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  const R = islandRadius(save.island.stage);
  if (Math.hypot(x, z) > R - p.r - 0.6) return false;
  for (const s of stationSpots()) if (Math.hypot(x - s.x, z - s.z) < s.r + p.r) return false;
  for (const q of save.island.pieces) {
    if (q.id === ignore) continue;
    const other = pieces[q.piece];
    if (other && Math.hypot(x - q.x, z - q.z) < (other.r + p.r) * 0.82) return false;
  }
  return true;
}
const round = (v) => Math.round(v * 100) / 100;
export function place(save, id, x, z, rot = 0) {
  if (spare(save, id) < 1 || save.island.pieces.length >= limits.pieces || !canPlace(save, id, x, z)) return null;
  const f = ff(save);
  while (save.island.pieces.some((p) => p.id === f.nextId)) f.nextId++;
  const piece = { id: f.nextId++, piece: id, x: round(x), y: 0, z: round(z), rot: ((Math.round(rot) % 360) + 360) % 360 };
  save.island.pieces.push(piece);
  return piece;
}
export function move(save, uid, x, z, rot) {
  const p = save.island.pieces.find((q) => q.id === uid);
  if (!p || !canPlace(save, p.piece, x, z, uid)) return false;
  p.x = round(x);
  p.z = round(z);
  if (rot !== undefined) p.rot = ((Math.round(rot) % 360) + 360) % 360;
  return true;
}
// Put a placed piece back in storage. It stays owned and can be placed again.
export function store(save, uid) {
  const i = save.island.pieces.findIndex((q) => q.id === uid);
  if (i < 0) return null;
  return save.island.pieces.splice(i, 1)[0];
}

// Daily Wool tufts: five fixed spots per day, in local calendar days.
export const today = (now = Date.now()) => {
  const d = new Date(now);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};
export function tuftsLeft(save, now = Date.now()) {
  const t = ff(save).tufts;
  const got = t.day === today(now) ? t.got : [];
  return Array.from({ length: economy.tuftsPerDay }, (_, i) => i).filter((i) => !got.includes(i));
}
export function takeTuft(save, i, now = Date.now()) {
  const f = ff(save);
  if (!Number.isInteger(i) || i < 0 || i >= economy.tuftsPerDay) return false;
  if (f.tufts.day !== today(now)) f.tufts = { day: today(now), got: [] };
  if (f.tufts.got.includes(i)) return false;
  f.tufts.got.push(i);
  return pay(save, economy.tuftValue, "tuft", today(now) + "-" + i, now);
}

// One-time tutorial grant.
export function finishTutorial(save, ms, now = Date.now()) {
  if (has(save, "tutorial")) return 0;
  flag(save, "tutorial");
  ff(save).tutorialMs = Math.max(0, Math.round(ms));
  return pay(save, economy.tutorialGrant, "tutorial", "", now) ? economy.tutorialGrant : 0;
}

export { districtOf };
