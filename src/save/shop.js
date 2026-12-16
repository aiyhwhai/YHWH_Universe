// Buying and fitting with Wool, shared by Fleecefall's shop (F3, F4, F9, F10)
// and the classic garage. Pure functions over a v2 save; the caller writes it.
//
// Every price comes from `item()` in economy.js, the table the Live Flock
// server sells from. A guest spends local Wool here. A signed-in player's Wool
// lives on the server, so `buy` answers { why: "ledger" } and the caller sends
// the item ID to the ledger instead (trust rules, invariant 1: a request never
// carries a price). Nothing here moves Wool or items to another player (B9).
import { item } from "./economy.js?v=a5be6c676814";
import { grantItem } from "./items.js?v=671b45f5859d";
import { spendLocal, woolBalance } from "./schema.js?v=5b166a92115c";
import {
  freeVehicles,
  vehicles,
  rocketParts,
  outfits,
  gear,
} from "./catalog.js?v=1a7443568214";

const free = Object.values(freeVehicles);

/** How many of an item's key the save holds: a rank, a copy count, or 0/1. */
export function held(save, entry) {
  const [kind, a, b] = entry.id.split("/");
  if (kind === "vehicle") return save.garage.vehicles[a] ? 1 : 0;
  if (kind === "part") return save.garage.vehicles[a]?.rank[Number(b)] ?? 0;
  if (kind === "piece") return save.island.owned[a] || 0;
  if (kind === "rocket") return save.rocket.owned.includes(`${a}/${b}`) ? 1 : 0;
  if (kind === "outfit") return save.pilot.wardrobe.includes(`${a}/${b}`) ? 1 : 0;
  if (kind === "gear") return save.kit.gear[a] || 0;
  return 0;
}

/** The next ID to buy for a ranked or counted key, e.g. "gear/halo-shield". */
export function nextId(save, key) {
  const [kind] = key.split("/");
  if (kind === "gear") return `${key}/${(save.kit.gear[key.split("/")[1]] || 0) + 1}`;
  if (kind === "part") {
    const [, v, slot] = key.split("/");
    return `${key}/${(save.garage.vehicles[v]?.rank[Number(slot)] ?? 0) + 1}`;
  }
  if (kind === "piece") return `${key}/${(save.island.owned[key.split("/")[1]] || 0) + 1}`;
  return key;
}

/**
 * Whether `id` can be bought now, before any Wool is checked.
 * Returns null when it can, or the reason: "unknown", "owned", "rank" (buy
 * the rank below first) or "vehicle" (a part needs its vehicle).
 */
export function blocked(save, id) {
  const entry = item(id);
  if (!entry) return "unknown";
  const have = held(save, entry);
  if (entry.kind === "part" && !free.includes(entry.vehicle) && !save.garage.vehicles[entry.vehicle])
    return "vehicle";
  if (entry.ranked || entry.kind === "piece")
    return have >= entry.count ? "owned" : have !== entry.count - 1 ? "rank" : null;
  return have ? "owned" : null;
}

/**
 * Buy `id` with guest Wool. Returns { ok: true, spent } or { ok: false, why }:
 * the reasons from `blocked`, "ledger" (signed in: send `item` to the
 * server) or "wool" with `need`, the Wool still missing.
 */
export function buy(save, id) {
  const why = blocked(save, id);
  if (why) return { ok: false, why };
  const entry = item(id);
  if (save.wool.server) return { ok: false, why: "ledger", item: id, price: entry.price };
  if (!spendLocal(save, entry.price))
    return { ok: false, why: "wool", need: entry.price - woolBalance(save) };
  grantItem(save, id);
  // A new piece of gear goes straight on, as the classic store did.
  if (entry.kind === "gear" && entry.count === 1) save.kit.worn[entry.slot] = id.split("/")[1];
  return { ok: true, spent: entry.price };
}

/**
 * Fit something owned (or free): a rocket part, an outfit or a piece of gear.
 * `id` null takes the slot off (outfits and gear) or fits the starter part.
 * Returns true when the save changed.
 */
export function fit(save, kind, slot, id) {
  if (kind === "rocket") {
    if (!Object.hasOwn(rocketParts, slot)) return false;
    const table = rocketParts[slot];
    const starter = Object.keys(table)[0];
    const want = id ?? starter;
    if (!Object.hasOwn(table, want)) return false;
    if (table[want] > 0 && !save.rocket.owned.includes(`${slot}/${want}`)) return false;
    if (save.rocket.fitted[slot] === want) return false;
    save.rocket.fitted[slot] = want;
    return true;
  }
  if (kind === "outfit") {
    if (!Object.hasOwn(outfits, slot)) return false;
    if (id !== null && !save.pilot.wardrobe.includes(`${slot}/${id}`)) return false;
    if (save.pilot.outfit[slot] === id) return false;
    save.pilot.outfit[slot] = id;
    return true;
  }
  if (kind === "gear") {
    if (id === null) {
      if (!save.kit.worn[slot]) return false;
      delete save.kit.worn[slot];
      return true;
    }
    if (!Object.hasOwn(gear, id) || gear[id][0] !== slot || !save.kit.gear[id]) return false;
    if (save.kit.worn[slot] === id) return false;
    save.kit.worn[slot] = id;
    return true;
  }
  return false;
}

/** Every item the shop sells, as catalogue entries, for lists and tests. */
export function catalogue() {
  const ids = [];
  for (const [v] of vehicles) {
    if (!free.includes(v)) ids.push(`vehicle/${v}`);
    for (let s = 0; s < 6; s++) for (let r = 1; r <= 3; r++) ids.push(`part/${v}/${s}/${r}`);
  }
  for (const [slot, table] of Object.entries(rocketParts))
    for (const [id, price] of Object.entries(table)) if (price) ids.push(`rocket/${slot}/${id}`);
  for (const [slot, table] of Object.entries(outfits))
    for (const id of Object.keys(table)) ids.push(`outfit/${slot}/${id}`);
  for (const id of Object.keys(gear)) for (let r = 1; r <= 3; r++) ids.push(`gear/${id}/${r}`);
  return ids.map(item);
}
