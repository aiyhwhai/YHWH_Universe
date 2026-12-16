// Combine two copies of a v2 save without losing progress (B6, B7).
//
// Used when two devices changed the same game (a stale device) and when a
// guest signs in to an account that already has a game. Anything that counts
// as progress is united: owned things, the best of every medal, caught sheep,
// Lyra keys, flags. Choices that cannot be combined (which sheep is worn, the
// island layout, paint) come from the `prefer` side. Device-only parts (settings,
// local Wool and the reward queue) always stay with the device copy.
import { normalise, deviceOnly } from "./schema.js?v=2b0d8f419e75";

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const union = (a, b) => [...new Set([...a, ...b])];

function medal(a, b) {
  if (!a) return { ...b };
  if (!b) return { ...a };
  const tier = Math.max(a.tier, b.tier);
  const best = (x, y, lower) =>
    x === null ? y : y === null ? x : lower ? Math.min(x, y) : Math.max(x, y);
  // Verified only if a copy at the merged tier was verified.
  const verified = [a, b].some((m) => m.tier === tier && m.verified);
  const at = [a, b]
    .filter((m) => m.tier === tier)
    .reduce((t, m) => Math.min(t, m.at || t), Infinity);
  return {
    tier,
    time: best(a.time, b.time, true),
    score: best(a.score, b.score, false),
    runs: Math.max(a.runs, b.runs),
    at: Number.isFinite(at) ? at : Math.max(a.at, b.at),
    verified,
  };
}

function lyra(a, b) {
  const ca = obj(a).chapters,
    cb = obj(b).chapters;
  if (!Array.isArray(ca)) return b;
  if (!Array.isArray(cb)) return a;
  const keys = (c) => (Array.isArray(obj(c).keys) ? c.keys : []);
  return {
    chapters: ca.map((c, i) => ({
      won: obj(c).won === true || obj(cb[i]).won === true,
      keys: union(keys(c), keys(cb[i])).sort(),
    })),
  };
}

const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const at = (save, path) => path.reduce((v, k) => (v == null ? v : v[k]), save);

/**
 * Merge `device` and `cloud` (both normalised v2 saves) into a new save.
 *
 * - `base`: the copy both sides last agreed on (the last one synced), when
 *   known. A choice changed on only one side since then keeps that change.
 * - `prefer`: "device" or "cloud", whose choices win where both changed them
 *   (or always, without a base). Defaults to the copy written last.
 * - The result keeps the cloud copy's `id`, so both devices continue one game.
 */
export function mergeSaves(
  device,
  cloud,
  { base = null, prefer, now = Date.now() } = {},
) {
  const pick = prefer ?? (device.updated >= cloud.updated ? "device" : "cloud");
  const p = pick === "device" ? device : cloud,
    o = pick === "device" ? cloud : device;
  // A choice: the side that changed it since the base, else the preferred one.
  const choice = (...path) => {
    const pv = at(p, path),
      ov = at(o, path);
    if (base && pv !== undefined && ov !== undefined) {
      const bv = at(base, path);
      if (same(pv, bv)) return structuredClone(ov);
      if (same(ov, bv)) return structuredClone(pv);
    }
    return structuredClone(pv !== undefined ? pv : ov);
  };

  const island = {
    stage: Math.max(p.island.stage, o.island.stage),
    owned: { ...o.island.owned },
    pieces: choice("island", "pieces"),
    aureus: choice("island", "aureus") ?? p.island.aureus ?? o.island.aureus,
  };
  for (const [k, n] of Object.entries(p.island.owned))
    island.owned[k] = Math.max(n, island.owned[k] ?? 0);

  const vehicles = {};
  for (const key of union(
    Object.keys(p.garage.vehicles),
    Object.keys(o.garage.vehicles),
  )) {
    const a = p.garage.vehicles[key],
      b = o.garage.vehicles[key];
    if (!a || !b) {
      vehicles[key] = structuredClone(a ?? b);
      continue;
    }
    const build = {};
    for (const field of Object.keys(a))
      build[field] = choice("garage", "vehicles", key, field);
    build.rank = a.rank.map((r, i) => Math.max(r, b.rank[i]));
    vehicles[key] = build;
  }

  const medals = {};
  for (const id of union(Object.keys(p.medals), Object.keys(o.medals)))
    medals[id] = medal(p.medals[id], o.medals[id]);

  const progress = {};
  for (const game of union(Object.keys(p.progress), Object.keys(o.progress)))
    progress[game] = choice("progress", game);
  if (p.progress["lyras-lantern"] || o.progress["lyras-lantern"])
    progress["lyras-lantern"] = lyra(
      p.progress["lyras-lantern"],
      o.progress["lyras-lantern"],
    );

  const merged = {};
  // Sections a newer build added survive from either copy.
  for (const k of union(Object.keys(p), Object.keys(o))) merged[k] = choice(k);
  Object.assign(merged, {
    id: cloud.id,
    rev: Math.max(device.rev, cloud.rev),
    created: Math.min(device.created, cloud.created),
    updated: Math.max(device.updated, cloud.updated, now),
    origin: (device.created <= cloud.created ? device : cloud).origin,
    pilot: {
      sheep: choice("pilot", "sheep"),
      buddy: choice("pilot", "buddy"),
      outfit: choice("pilot", "outfit"),
      flock: union(p.pilot.flock, o.pilot.flock),
      wardrobe: union(p.pilot.wardrobe, o.pilot.wardrobe),
    },
    island,
    rocket: {
      fitted: choice("rocket", "fitted"),
      paint: choice("rocket", "paint"),
      owned: union(p.rocket.owned, o.rocket.owned),
    },
    garage: {
      vehicles,
      active: choice("garage", "active"),
      flight: choice("garage", "flight"),
    },
    // Gear from both games at the higher rank; what is worn follows the choice.
    kit: {
      gear: Object.fromEntries(
        union(Object.keys(p.kit?.gear ?? {}), Object.keys(o.kit?.gear ?? {})).map((k) => [
          k,
          Math.max(p.kit?.gear?.[k] ?? 0, o.kit?.gear?.[k] ?? 0),
        ]),
      ),
      worn: choice("kit", "worn"),
    },
    wool: {
      local: device.wool.local,
      pending: device.wool.pending,
      server:
        [device.wool.server, cloud.wool.server]
          .filter(Boolean)
          .sort((x, y) => y.revision - x.revision || y.at - x.at)[0] ?? null,
    },
    medals,
    progress,
    flags: union(p.flags, o.flags),
    settings: device.settings,
  });
  const legacy = p.legacy ?? o.legacy;
  if (legacy) merged.legacy = structuredClone(legacy);
  else delete merged.legacy;
  return normalise(merged, { now });
}

// The copy sent to the cloud: no device-only sections, no local Wool and no
// reward queue, which each device keeps and claims for itself.
export function cloudCopy(save) {
  const copy = structuredClone(save);
  for (const k of deviceOnly) delete copy[k];
  copy.wool = { local: 0, server: null, pending: [] };
  return copy;
}

// Bring a cloud copy onto this device: its progress with this device's own
// settings, local Wool and reward queue.
export function onDevice(cloud, device, { now = Date.now() } = {}) {
  return normalise(
    {
      ...cloud,
      settings: device.settings,
      wool: {
        local: device.wool.local,
        pending: device.wool.pending,
        server: cloud.wool.server ?? device.wool.server,
      },
    },
    { now },
  );
}

// What a player needs to see to choose between two games.
export function summarise(save) {
  const medals = Object.values(save.medals);
  return {
    id: save.id,
    updated: save.updated,
    sheep: save.pilot.sheep,
    flock: save.pilot.flock.length,
    medals: medals.filter((m) => m.tier > 0).length,
    gold: medals.filter((m) => m.tier === 3).length,
    island: save.island.stage,
    pieces: save.island.pieces.length,
    vehicles: Object.keys(save.garage.vehicles).length,
    wool: save.wool.server ? save.wool.server.balance : save.wool.local,
  };
}

// True when a save holds nothing a player would miss: no medals, no items,
// no caught sheep, no island and no Wool. Such a copy never needs a choice.
export function isBlank(save) {
  const s = summarise(save);
  return (
    !s.flock &&
    !Object.keys(save.medals).length &&
    !s.island &&
    !Object.keys(save.island.owned).length &&
    s.vehicles <= 2 &&
    !save.rocket.owned.length &&
    !save.pilot.wardrobe.length &&
    !save.wool.local &&
    !save.wool.pending.length &&
    !save.legacy
  );
}
