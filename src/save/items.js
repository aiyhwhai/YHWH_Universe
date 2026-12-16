// Item IDs the Wool ledger sells, and how they map onto a v2 save.
// Shared by the game and the Live Flock server (live-flock/worker/economy.js
// prices them).
//
//   vehicle/<id>                  a paid vehicle
//   part/<vehicle>/<slot>/<rank>  rank 1 to 3 of one of the six vehicle parts
//
// Island pieces, rocket parts and outfits get IDs here when F2 prices them.
import { vehicles, freeVehicles, vehicleParts } from "./catalog.js";
import { vehicleSpec } from "./schema.js";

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
  return out;
}

// Add an item the server says is owned. Never removes or lowers anything.
// Returns true when the save changed.
export function grantItem(save, id) {
  if (typeof id !== "string") return false;
  const [kind, key, slot, rank] = id.split("/");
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
  // A part needs its vehicle; the server only sells parts for owned ones.
  if (!garage[key]) {
    if (!free.includes(key)) garage[key] = vehicleSpec(null);
    else return false;
  }
  if (garage[key].rank[s] >= r) return false;
  garage[key].rank[s] = r;
  return true;
}

// The server's ownership rows ({ item, count }) as item IDs.
export const itemsFromRows = (rows) =>
  rows.map((row) =>
    row.item.startsWith("part/") ? `${row.item}/${row.count}` : row.item,
  );
