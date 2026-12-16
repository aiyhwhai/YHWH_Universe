// Item IDs the Wool ledger sells, and how they map onto a v2 save.
// Shared by the game and the Live Flock server (live-flock/worker/economy.js
// prices them).
//
//   vehicle/<id>                  a paid vehicle
//   part/<vehicle>/<slot>/<rank>  rank 1 to 3 of one of the six vehicle parts
//   piece/<id>/<n>                the nth copy of an island set piece
//   rocket/<slot>/<id>            a rocket part (save: rocket.owned "slot/id")
//   outfit/<slot>/<id>            an outfit (save: pilot.wardrobe "slot/id")
//   gear/<id>/<rank>              a gear item at a rank (save: kit.gear)
import {
  vehicles,
  freeVehicles,
  vehicleParts,
  islandPieces,
  rocketParts,
  outfits,
  gear,
} from "./catalog.js?v=60b0d54eee84";
import { vehicleSpec } from "./schema.js?v=edef6906062c";

const free = Object.values(freeVehicles);
const paid = (key) => vehicles.some(([k]) => k === key) && !free.includes(key);

// Every ledger item a save owns, highest part rank only.
export function ownedItems(save) {
  const out = [];
  for (const [key, build] of Object.entries(save.garage.vehicles)) {
    if (paid(key)) out.push("vehicle/" + key);
    build.rank.forEach((rank, slot) => {
      if (rank > 0) out.push(`part/${key}/${slot}/${rank}`);
    });
  }
  for (const [id, n] of Object.entries(save.island.owned))
    if (Object.hasOwn(islandPieces, id)) out.push(`piece/${id}/${Math.min(n, 99)}`);
  for (const entry of save.rocket.owned)
    if (sold(rocketParts, entry)) out.push("rocket/" + entry);
  for (const entry of save.pilot.wardrobe)
    if (sold(outfits, entry)) out.push("outfit/" + entry);
  for (const [id, rank] of Object.entries(save.kit?.gear ?? {}))
    if (Object.hasOwn(gear, id)) out.push(`gear/${id}/${rank}`);
  return out;
}

// "slot/id" of a priced entry in a slot table.
function sold(table, entry) {
  const [slot, id, more] = String(entry).split("/");
  return (
    more === undefined &&
    Object.hasOwn(table, slot) &&
    Object.hasOwn(table[slot], id) &&
    table[slot][id] > 0
  );
}

// Add an item the server says is owned. Never removes or lowers anything.
// Returns true when the save changed.
export function grantItem(save, id) {
  if (typeof id !== "string") return false;
  const [kind, key, slot, rank] = id.split("/");
  if (kind === "piece") {
    const n = Number(slot);
    if (!Object.hasOwn(islandPieces, key) || !Number.isInteger(n) || n < 1 || n > 999 || rank !== undefined) return false;
    const owned = save.island.owned;
    if ((owned[key] || 0) >= n) return false;
    owned[key] = n;
    return true;
  }
  if (kind === "rocket" || kind === "outfit") {
    const entry = `${key}/${slot}`;
    const list = kind === "rocket" ? save.rocket.owned : save.pilot.wardrobe;
    if (rank !== undefined || !sold(kind === "rocket" ? rocketParts : outfits, entry) || list.includes(entry)) return false;
    list.push(entry);
    return true;
  }
  if (kind === "gear") {
    const r = Number(slot);
    if (!Object.hasOwn(gear, key) || rank !== undefined || !Number.isInteger(r) || r < 1 || r > 3) return false;
    save.kit ??= { gear: {}, worn: {} };
    if ((save.kit.gear[key] || 0) >= r) return false;
    save.kit.gear[key] = r;
    return true;
  }
  const known = vehicles.some(([k]) => k === key);
  if (!known) return false;
  const garage = save.garage.vehicles;
  if (kind === "vehicle" && slot === undefined) {
    if (garage[key]) return false;
    garage[key] = vehicleSpec(null);
    return true;
  }
  const s = Number(slot),
    r = Number(rank);
  if (kind !== "part" || !Number.isInteger(s) || s < 0 || s >= vehicleParts)
    return false;
  if (!Number.isInteger(r) || r < 1 || r > 3) return false;
  // A part needs its vehicle; the server only sells or carries parts for
  // vehicles that are owned, and a part never brings a vehicle with it.
  if (!garage[key]) return false;
  if (garage[key].rank[s] >= r) return false;
  garage[key].rank[s] = r;
  return true;
}

// The server's ownership rows ({ item, count }) as item IDs.
export const itemsFromRows = (rows) =>
  rows.map((row) =>
    row.item.startsWith("part/") ||
    row.item.startsWith("piece/") ||
    row.item.startsWith("gear/")
      ? `${row.item}/${row.count}`
      : row.item,
  );
