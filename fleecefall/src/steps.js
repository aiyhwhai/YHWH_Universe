// Pocket training steps (E23), read from this device only: the classic key
// rsStride:<pilot>, so Fleecefall and the classic game share one total.
import { bonuses } from "../../src/activity.js?v=bba53591caa6";

export const stepsKey = (id) => "rsStride:" + id;

/** This pilot's step total on this device. */
export function readSteps(id) {
  try {
    const n = Number(globalThis.localStorage?.getItem(stepsKey(id)));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
/** Skill bonuses from steps, as in the classic game: { Speed: 2, Life: 1, ... }. */
export const stepBonuses = (id) => bonuses(readSteps(id));
