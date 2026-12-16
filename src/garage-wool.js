// The classic garage spends Wool (F4): vehicles and parts are bought from the
// Fleecefall save's Wool, the one wallet of the new economy, instead of the
// classic pilot's candy credits. Credits were converted to Wool once by the
// B2 migration (1 credit = 1,000 Wool) and are never converted again.
//
// Guests spend local Wool on this device. A signed-in player's Wool lives on
// the Live Flock server, so the garage sends them to their island's garage,
// which buys through the server ledger; nothing here sends a price anywhere.
// What either garage owns comes across both ways, so nothing bought is lost.
import { openSave } from "./save/store.js?v=9b66aa7e8acc";
import { woolBalance } from "./save/schema.js?v=ccd011f17a76";
import { buy } from "./save/shop.js?v=c35460d3db3e";
import { item } from "./save/economy.js?v=f093d584e477";
import { fleet, buildSpec } from "./paddock.js?v=5be989b87c42";

const local = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/** The item ID the ledger sells for a classic fleet car or one of its parts. */
export const vehicleItem = (id) => "vehicle/" + fleet[id].key;
export const partItem = (id, spec, k) => `part/${fleet[id].key}/${k}/${spec.rank[k] + 1}`;
/** Wool price of an item ID, from the ledger's own table. */
export const priceOf = (itemId) => item(itemId)?.price ?? 0;

export function woolWallet(storage = local(), clock = () => Date.now()) {
  const open = () => {
    if (!storage) return null;
    try {
      return openSave(storage, { now: clock() });
    } catch {
      return null;
    }
  };
  return {
    /** Wool to show: the server's figure when signed in. */
    balance() {
      const h = open();
      return h ? woolBalance(h.save) : 0;
    },
    signedIn() {
      return !!open()?.save.wool.server;
    },
    /**
     * Buy one item with guest Wool and write the save. Returns
     * { ok: true, spent } or { ok: false, why } where why is "wool" (with
     * `need`), "ledger" (signed in: buy on the island), "owned", "rank",
     * "vehicle" or "save" (this device can't write the save).
     */
    pay(itemId) {
      const h = open();
      if (!h || !h.writable) return { ok: false, why: "save" };
      const r = buy(h.save, itemId);
      if (r.ok && !h.write(clock())) return { ok: false, why: "save" };
      return r;
    },
    /** Bring what the island's garage owns into the classic bag. */
    pull(bag) {
      const h = open();
      return h ? pullGarage(bag, h.save) : false;
    },
  };
}

/**
 * Every vehicle the v2 save owns, at the higher rank of each part, joins the
 * classic garage. Classic builds (paint, look, tuning) stay as they are.
 * Returns true when the bag changed.
 */
export function pullGarage(bag, save) {
  let changed = false;
  const cars = bag.garage.cars;
  for (const [key, spec] of Object.entries(save.garage.vehicles)) {
    const id = fleet.findIndex((v) => v.key === key);
    if (id < 0) continue;
    if (!cars[key]) {
      cars[key] = buildSpec(id);
      changed = true;
    }
    spec.rank.forEach((r, k) => {
      if (r > (cars[key].rank[k] ?? 0)) {
        cars[key].rank[k] = r;
        changed = true;
      }
    });
  }
  return changed;
}
