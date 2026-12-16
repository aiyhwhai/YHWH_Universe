// Item IDs the Wool ledger sells, and how they map onto a v2 save.
// Shared by the game and the Live Flock server (live-flock/worker/economy.js
// prices them).
//
//   vehicle/<id>                  a paid vehicle
//   part/<vehicle>/<slot>/<rank>  rank 1 to 3 of one of the six vehicle parts
//   piece/<id>/<n>                the nth copy of an island set piece
//
// Rocket parts and outfits get IDs here when F2 prices them.
import { vehicles, freeVehicles, vehicleParts, islandPieces } from "./catalog.js?v=2ed1dd4c5271";
import { vehicleSpec } from "./schema.js?v=cb2c54483c37";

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
  return out;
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
    row.item.startsWith("part/") || row.item.startsWith("piece/")
      ? `${row.item}/${row.count}`
      : row.item,
  );
