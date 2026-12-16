// Reads and writes the v2 save in browser storage and upgrades an old game the
// first time it is seen. Pass any Storage-like object (getItem / setItem).
import { SCHEMA, normalise, freshSave, serialise } from "./schema.js?v=6ed121a8fe1b";
import { isOdyssey, migrateOdyssey } from "./migrate.js?v=f5585da8d619";

export const KEY = "fleecefall.save";
export const OLD_KEY = "odyssey";
// A copy of whatever could not be read, kept so support can rescue it.
export const RESCUE_KEY = "fleecefall.save.unreadable";

const read = (storage, key) => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};
const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {}
};

// What a stored value is, without changing anything.
export function inspect(value) {
  if (value === null || value === undefined) return "empty";
  if (!value || typeof value !== "object" || Array.isArray(value))
    return "unreadable";
  if (value.schema === SCHEMA) return "current";
  if (Number.isInteger(value.schema) && value.schema > SCHEMA) return "newer";
  if (isOdyssey(value)) return "odyssey";
  return "unreadable";
}

// Upgrade any save object (local, cloud backup or the pre-restore copy) to v2.
// Returns null for a save written by a newer game, which must not be touched.
export function upgrade(value, options) {
  const kind = inspect(value);
  if (kind === "newer") return null;
  if (kind === "current") return normalise(value, options);
  if (kind === "odyssey") return migrateOdyssey(value, options);
  return freshSave(options);
}

/**
 * Open the player's save.
 *
 * - a v2 save is cleaned and returned;
 * - otherwise an old `odyssey` save is migrated, written under the new key and
 *   left in place, so rolling the game back still finds it;
 * - a save from a newer game is returned read-only (`writable: false`);
 * - an unreadable save is copied to the rescue key before a new game starts.
 */
export function openSave(
  storage,
  { now = Date.now(), random = Math.random } = {},
) {
  const options = { now, random };
  const text = read(storage, KEY);
  const stored = text === null ? null : parse(text);
  let kind =
    text === null ? "empty" : stored == null ? "unreadable" : inspect(stored);
  let save;
  if (kind === "newer") {
    // Show what we understand, but never write over a newer game's save.
    return api(
      storage,
      normalise({ ...stored, schema: SCHEMA }, options),
      "newer",
      false,
    );
  }
  if (kind === "current") save = normalise(stored, options);
  else {
    if (kind === "unreadable")
      try {
        storage.setItem(RESCUE_KEY, text);
      } catch {}
    const old = parse(read(storage, OLD_KEY));
    if (isOdyssey(old)) {
      const side = (key) => parse(read(storage, key));
      save = migrateOdyssey(old, {
        ...options,
        extras: {
          radio: side("odysseyRadio"),
          solo: read(storage, "odysseySolo") === "1",
          cloudspire: side("odyssey.cloudspire.1"),
        },
      });
      kind = "migrated";
    } else {
      save = freshSave(options);
      kind = kind === "unreadable" ? "replaced" : "new";
    }
  }
  const handle = api(storage, save, kind, true);
  if (kind === "migrated") handle.write(now);
  return handle;
}

function api(storage, save, kind, writable) {
  let durable = true,
    stale = false;
  return {
    save,
    // "current", "migrated", "new", "replaced" (unreadable, started over) or "newer".
    kind,
    writable,
    // False after a failed write: progress lasts this visit only.
    get durable() {
      return durable;
    },
    // True once another tab has saved a later game. This copy stops writing;
    // open the save again to continue from the stored one.
    get stale() {
      return stale;
    },
    // Persist after a change. Each successful write advances `rev` by one.
    write(at = Date.now()) {
      if (!writable || stale) return false;
      // Never write an older game over a newer one from another tab.
      const stored = parse(read(storage, KEY));
      const found = inspect(stored);
      if (
        found === "newer" ||
        (found === "current" &&
          (stored.id !== save.id ||
            (Number.isSafeInteger(stored.rev) && stored.rev > save.rev)))
      ) {
        stale = true;
        return false;
      }
      const next = {
        ...save,
        rev: save.rev + 1,
        updated: Math.max(save.updated, at),
      };
      const text = serialise(next);
      try {
        if (text === null) throw Error("size");
        storage.setItem(KEY, text);
      } catch {
        durable = false;
        return false;
      }
      save.rev = next.rev;
      save.updated = next.updated;
      durable = true;
      return true;
    },
    // Make `next` the current game in place of what is stored, for example a
    // copy merged with the cloud. It is written as newer than anything stored,
    // so other tabs see it as the later game. `handle.save` keeps its identity.
    // Like write(), it refuses when another tab has stored a later game.
    replace(next, at = Date.now()) {
      if (!writable || stale) return false;
      const stored = parse(read(storage, KEY));
      const found = inspect(stored);
      if (
        found === "newer" ||
        (found === "current" &&
          (stored.id !== save.id ||
            (Number.isSafeInteger(stored.rev) && stored.rev > save.rev)))
      ) {
        stale = true;
        return false;
      }
      const storedRev =
        found === "current" && Number.isSafeInteger(stored.rev)
          ? stored.rev
          : 0;
      const copy = {
        ...next,
        rev: Math.max(save.rev, storedRev, next.rev) + 1,
        updated: Math.max(next.updated, at),
      };
      const text = serialise(copy);
      try {
        if (text === null) throw Error("size");
        storage.setItem(KEY, text);
      } catch {
        durable = false;
        return false;
      }
      for (const k of Object.keys(save)) delete save[k];
      Object.assign(save, copy);
      stale = false;
      durable = true;
      return true;
    },
  };
}
