// Wool and medals for Moonpool snooker, written to the Fleecefall save (v2).
//
// Guests earn local Wool and local medals (docs/save/trust-rules.md): both
// stay on the device and never enter a board. A medal only ever goes up.
// Wool is paid once for each new tier reached, and for each frame won against
// the computer. The amounts are the defaults recorded in docs/moonpool.md
// until the economy draft (F1) sets them.
import { openSave } from "./save/store.js?v=b6c6be1d72a8";
import { earnLocal, woolBalance, medalKey } from "./save/schema.js?v=8c71d5ae8bc7";

/** Wool for reaching bronze, silver and gold the first time. */
export const TIER_WOOL = [0, 5, 10, 20];
/** Wool for each frame won against Bonbon, Kip and Supernova. */
export const WIN_WOOL = { bonbon: 4, kip: 8, supernova: 15 };

const storage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/** The player's Wool balance, or null when there is no save on this device. */
export function balance(store = storage()) {
  if (!store) return null;
  try {
    return woolBalance(openSave(store).save);
  } catch {
    return null;
  }
}

/** Best medal tier held for a medal id such as "trick-shots/plant". */
export function tierOf(id, store = storage()) {
  if (!store) return 0;
  try {
    return openSave(store).save.medals[id]?.tier ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Record a result. `id` is "game/event" from the save catalogue, `tier` 0 to 3,
 * `score` an optional whole-number score and `bonus` extra Wool for the run.
 * Returns { wool, tier, previous, improved, balance } or null when the save
 * cannot be written (another tab owns a newer copy, or storage is full).
 */
export function award(id, { tier = 0, score = null, bonus = 0 } = {}, store = storage(), now = Date.now()) {
  if (!store || !medalKey(id)) return null;
  let handle;
  try {
    handle = openSave(store, { now });
  } catch {
    return null;
  }
  const save = handle.save,
    old = save.medals[id],
    previous = old?.tier ?? 0;
  const improved = tier > previous;
  let wool = Math.max(0, Math.floor(bonus));
  for (let t = previous + 1; t <= tier; t++) wool += TIER_WOOL[t];
  save.medals[id] = {
    tier: Math.max(previous, tier),
    time: old?.time ?? null,
    score:
      score == null
        ? (old?.score ?? null)
        : Math.max(old?.score ?? 0, Math.floor(score)),
    runs: (old?.runs ?? 0) + 1,
    at: improved ? now : (old?.at ?? now),
    verified: false,
  };
  if (wool && !earnLocal(save, wool)) wool = 0;
  if (!handle.write(now)) return null;
  return { wool, tier: Math.max(previous, tier), previous, improved, balance: woolBalance(save) };
}
