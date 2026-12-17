// Cloud sync for the v2 save, the server Wool ledger and guest sign-in
// (build list B4 to B7). The game creates one `cloud` per page:
//
//   const handle = openSave(localStorage);
//   const cloud = createCloud({ handle, storage: localStorage,
//                               send: httpSend(LIVE_FLOCK + "/v1/account") });
//   cloud.subscribe((state) => showSyncBadge(state.status));
//   await cloud.signIn(session);           // after Phantom or Google sign-in
//   handle.save.pilot.sheep = "astro";     // any change ...
//   handle.write();                        // ... syncs by itself
//   cloud.finish("ring-rally/gate-1", { tier: 2, time: 81234 });
//   await cloud.spend("vehicle/puff");
//
// Signed out, everything stays local, as for any guest. Signed in, the save is
// pushed a moment after each change, rewards wait in `wool.pending` until the
// server confirms them (also across reloads and offline spells), and Wool is
// spent only through the server. docs/save/ledger.md describes every state.
import { normalise, earnLocal } from "./schema.js?v=5febe2362a5f";
import {
  mergeSaves,
  cloudCopy,
  onDevice,
  summarise,
  isBlank,
} from "./merge.js?v=86a1b881ccdf";
import { ownedItems, grantItem } from "./items.js?v=005fbf70c8ed";
import { finishPay, payouts } from "./economy.js?v=2ab125c164ef";

export const META_KEY = "fleecefall.sync";
// The device copy a player replaced by choosing the cloud game, kept to rescue.
export const BEFORE_KEY = "fleecefall.save.before-sync";
// The copy last agreed with the cloud, so a merge knows which side changed what.
export const BASE_KEY = "fleecefall.sync.base";

// What the cloud would hold, ignoring counters and device-only parts.
const fingerprint = (save) => {
  const { rev, updated, settings, wool, ...progress } = save;
  return JSON.stringify(progress);
};
const same = (a, b) => !!a && !!b && fingerprint(a) === fingerprint(b);
const hex = (random, n) =>
  Array.from({ length: n }, () =>
    (Math.floor(random() * 16) & 15).toString(16),
  ).join("");

/** A `send` for the browser: POST text/plain JSON, resolve to { status, body }. */
export function httpSend(endpoint, fetchImpl = globalThis.fetch) {
  return async (payload) => {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(payload),
    });
    let body = {};
    try {
      body = await response.json();
    } catch {}
    return { status: response.status, body };
  };
}

/**
 * - `handle`: the object `openSave` returned.
 * - `storage`: localStorage or anything with getItem / setItem.
 * - `send(payload)`: resolves to { status, body }, rejects when offline.
 * - `delay`: ms to wait after a change before pushing (changes are batched).
 */
export function createCloud({
  handle,
  storage,
  send,
  now = Date.now,
  random = Math.random,
  schedule = (fn, ms) => setTimeout(fn, ms),
  cancel = (t) => clearTimeout(t),
  delay = 2000,
}) {
  const meta = loadMeta();
  if (!meta.device) {
    meta.device = "d-" + hex(random, 12);
    saveMeta();
  }
  let session = null;
  let state = {
    // guest, connecting, syncing, synced, offline, choose, signed-out, error
    status: "guest",
    pilot: null,
    version: meta.version ?? 0,
    lastSynced: null,
    error: null,
    // While status is "choose": summaries of both games for the player.
    choice: null,
    pending: handle.save.wool.pending.length,
    undo: false,
  };
  let base = loadBase();
  // Changes not yet in the cloud, also from before a reload.
  let dirty = !same(handle.save, base),
    timer = null,
    failures = 0,
    cloudCopyHeld = null;
  const listeners = new Set();
  const spendIds = new Map();
  // One network conversation at a time, in order.
  let queue = Promise.resolve();
  const serial = (fn) => (queue = queue.then(fn, fn));

  // Any successful game write marks the save for upload.
  const write = handle.write.bind(handle);
  handle.write = (...args) => {
    const ok = write(...args);
    if (ok) changed();
    return ok;
  };

  function loadMeta() {
    try {
      const m = JSON.parse(storage.getItem(META_KEY));
      if (m && typeof m === "object") return m;
    } catch {}
    return {};
  }
  function loadBase() {
    try {
      const b = JSON.parse(storage.getItem(BASE_KEY));
      if (b && b.id === handle.save.id)
        return normalise(b, { now: now(), random });
    } catch {}
    return null;
  }
  // Remember `save` as the copy the cloud now holds.
  function agreed(save) {
    const copy = cloudCopy(save);
    base = normalise(copy, { now: now(), random });
    try {
      storage.setItem(BASE_KEY, JSON.stringify(copy));
    } catch {}
  }
  function saveMeta() {
    try {
      storage.setItem(META_KEY, JSON.stringify(meta));
    } catch {}
  }
  function set(patch) {
    state = { ...state, ...patch, pending: handle.save.wool.pending.length };
    for (const fn of listeners) fn(state);
  }
  const signedIn = () => session !== null && state.status !== "signed-out";

  async function call(op, extra = {}) {
    let reply;
    try {
      reply = await send({ op, session, ...extra });
    } catch {
      const error = new Error("offline");
      error.offline = true;
      throw error;
    }
    if (reply.status === 401) {
      session = null;
      set({ status: "signed-out", error: "sign-in" });
      const error = new Error("sign-in");
      error.signedOut = true;
      throw error;
    }
    return reply;
  }

  function serverWool(w) {
    if (!w || !Number.isSafeInteger(w.revision)) return;
    const old = handle.save.wool.server;
    if (old && old.revision > w.revision) return;
    handle.save.wool.server = {
      balance: w.balance,
      revision: w.revision,
      at: now(),
    };
  }

  // Adopt a merged or downloaded copy as this device's game.
  // Nothing about the sync advances unless the copy is really stored.
  function adopt(next) {
    if (!handle.replace(next, now()))
      throw new Error(handle.stale ? "stale-tab" : "storage");
  }

  function backoff() {
    failures++;
    const wait = Math.min(5000 * 2 ** (failures - 1), 300000);
    retryIn(wait);
  }
  function retryIn(ms) {
    if (timer) cancel(timer);
    timer = schedule(() => {
      timer = null;
      sync(true);
    }, ms);
  }
  function failed(error) {
    if (error.signedOut) return;
    if (error.offline) {
      set({ status: "offline", error: null });
      backoff();
    } else set({ status: "error", error: error.message });
  }

  // ------------------------------------------------------------- the steps

  // Move guest Wool and items into the account (B7). Safe to repeat.
  async function carry() {
    const save = handle.save;
    const items = ownedItems(save);
    if (!save.wool.local && !items.length && meta.pilot === state.pilot) return;
    const { status, body } = await call("carry", {
      save: save.id,
      rev: save.rev,
      wool: save.wool.local,
      items,
    });
    if (status !== 200) throw new Error("carry");
    // What did not fit under the account's carry ceiling stays local.
    save.wool.local = body.excess;
    serverWool(body);
    write(now());
    return body;
  }

  // A copy from the server, cleaned like any other input.
  const fromCloud = (body) => ({
    ...body,
    save: body.save ? normalise(body.save, { now: now(), random }) : null,
  });

  async function pull() {
    const { status, body } = await call("pull");
    if (status !== 200) throw new Error("pull");
    return fromCloud(body);
  }

  async function push(replace = false) {
    for (let round = 0; round < 3; round++) {
      if (handle.stale) throw new Error("stale-tab");
      const sentRev = handle.save.rev;
      // What is sent is what becomes agreed, not later edits made meanwhile.
      const sent = cloudCopy(handle.save);
      const { status, body } = await call("push", {
        save: sent,
        base: meta.version ?? 0,
        device: meta.device,
        replace,
      });
      if (status === 200) {
        meta.version = body.version;
        saveMeta();
        agreed(sent);
        serverWool(body.wool);
        if (handle.save.rev === sentRev) dirty = false;
        return true;
      }
      if (status === 409 && body.error === "stale") {
        const cloud = fromCloud(body);
        if (cloud.save && cloud.save.id !== handle.save.id) {
          // A different game arrived meanwhile: never merge two games unasked.
          offerChoice(cloud);
          return false;
        }
        // Another device wrote first: take its copy, keep both sets of progress.
        await reconcile(cloud);
        continue;
      }
      if (status === 409 && body.error === "other-game") {
        offerChoice(fromCloud(body));
        return false;
      }
      throw new Error(body.error || "push");
    }
    throw new Error("busy");
  }

  // The cloud holds the same game, possibly newer: merge and carry on.
  async function reconcile(cloud) {
    if (!cloud.save) {
      meta.version = 0;
      return;
    }
    // Two different games are only ever combined by the player's choice.
    if (cloud.save.id !== handle.save.id) throw new Error("other-game");
    const local = dirty;
    // Without local changes the cloud's choices simply win.
    const merged = mergeSaves(handle.save, cloud.save, {
      base: base?.id === cloud.save.id ? base : null,
      prefer: local ? undefined : "cloud",
      now: now(),
    });
    adopt(merged);
    meta.version = cloud.version;
    saveMeta();
    agreed(cloud.save);
    // Push only if the merge holds something the cloud does not.
    dirty = !same(handle.save, base);
  }

  function offerChoice(cloud) {
    cloudCopyHeld = cloud;
    set({
      status: "choose",
      choice: {
        device: summarise(handle.save),
        cloud: summarise(cloud.save),
        // What the game should suggest: keep everything from both.
        recommended: "both",
      },
    });
  }

  async function claims() {
    const save = handle.save;
    // Claims before `from` were sent this time and wait on the server.
    let from = 0;
    while (from < save.wool.pending.length) {
      const batch = save.wool.pending.slice(from, from + 50);
      const { status, body } = await call("claim", { claims: batch });
      if (status !== 200) throw new Error("claim");
      const answered = new Set(),
        waiting = new Set();
      for (const r of body.results) {
        if (!r?.id) continue;
        answered.add(r.id);
        // A goal or focus block the server does not show done yet stays
        // queued, and is sent again at the next sync.
        if (r.status === "not-done") waiting.add(r.id);
        // A confirmed medal is verified up to the tier the server holds.
        const m = r.medal && save.medals[r.medal.medal];
        if (m && m.tier > 0 && m.tier <= r.medal.tier) m.verified = true;
      }
      // Malformed claims come back as "invalid" without an id match; drop the
      // batch's unanswered entries only if the server answered none of them.
      save.wool.pending = save.wool.pending.filter(
        (c, i) =>
          i < from ||
          i >= from + batch.length ||
          waiting.has(c.id) ||
          !(answered.has(c.id) || !answered.size),
      );
      from += batch.filter((c) => waiting.has(c.id)).length;
      serverWool(body);
      write(now());
      set({});
    }
  }

  // The conversation after a change; with `fresh`, also fetch what other
  // devices wrote (at sign-in, on reconnecting and on `flush`).
  async function sync(fresh = false) {
    if (!signedIn() || state.status === "choose") return;
    return serial(async () => {
      if (!signedIn() || state.status === "choose") return;
      set({ status: "syncing", error: null });
      try {
        if (handle.save.wool.local > 0 || meta.pilot !== state.pilot) {
          await carry();
          if (meta.pilot !== state.pilot) {
            // First time this device meets this account.
            const cloud = await pull();
            meta.pilot = state.pilot;
            meta.version = 0;
            saveMeta();
            if (!(await meet(cloud))) return;
            fresh = false;
          }
        }
        if (fresh) {
          const cloud = await pull();
          if (cloud.save && cloud.save.id !== handle.save.id) {
            // Another device gave the account a different game meanwhile.
            offerChoice(cloud);
            return;
          }
          if (cloud.version !== (meta.version ?? 0)) await reconcile(cloud);
          set({ undo: !!cloud.undo });
        }
        await claims();
        if (dirty || !meta.version) await push();
        if (state.status === "choose") return;
        failures = 0;
        set({ status: "synced", lastSynced: now(), version: meta.version });
      } catch (error) {
        failed(error);
      }
    });
  }

  // A guest's game meets the account's (B7). Returns false while the player
  // has to choose.
  async function meet(cloud) {
    set({ undo: !!cloud.undo });
    if (!cloud.save) return true; // First upload follows.
    if (cloud.save.id === handle.save.id) {
      await reconcile(cloud);
      return true;
    }
    if (isBlank(handle.save)) {
      // Nothing here to lose: continue the account's game on this device.
      adopt(onDevice(cloud.save, handle.save, { now: now() }));
      meta.version = cloud.version;
      saveMeta();
      agreed(cloud.save);
      dirty = false;
      return true;
    }
    if (isBlank(cloud.save)) {
      meta.version = cloud.version;
      await push(true);
      return true;
    }
    offerChoice(cloud);
    return false;
  }

  function changed() {
    dirty = true;
    if (!signedIn()) return;
    if (timer) cancel(timer);
    timer = schedule(() => {
      timer = null;
      sync();
    }, delay);
  }

  // ------------------------------------------------------------- the API

  return {
    get state() {
      return state;
    },
    subscribe(fn) {
      listeners.add(fn);
      fn(state);
      return () => listeners.delete(fn);
    },

    /** Start syncing with a Live Flock session (64 hex characters). */
    async signIn(newSession) {
      session = newSession;
      set({ status: "connecting", error: null, choice: null });
      try {
        const { status, body } = await call("who");
        if (status !== 200) throw new Error("who");
        set({ pilot: body.pilot });
      } catch (error) {
        failed(error);
        return state;
      }
      await sync(true);
      return state;
    },

    /** Stop syncing. The save stays on the device as it is. */
    signOut() {
      session = null;
      if (timer) cancel(timer);
      timer = null;
      set({ status: "guest", pilot: null, choice: null });
    },

    /** Upload and claim now, for example when the page is being hidden. */
    flush: () => sync(true),

    /** The network is back (wire to the window "online" event). */
    online() {
      failures = 0;
      return sync(true);
    },

    /**
     * Resolve a "choose" state when a guest's game met the account's game.
     * - "both": keep everything from both (recommended); this device's looks
     *   and layout win unless `prefer` is "cloud".
     * - "device": the account continues this device's game. The cloud game is
     *   kept for 30 days and `undo()` brings it back.
     * - "cloud": this device continues the account's game. The device's copy
     *   is kept under `BEFORE_KEY`.
     * Wool and server-owned items are never lost either way: they were moved
     *   into the account before the question was asked.
     */
    async choose(option, { prefer = "device" } = {}) {
      const cloud = cloudCopyHeld;
      if (state.status !== "choose" || !cloud) return state;
      return serial(async () => {
        cloudCopyHeld = null;
        set({ status: "syncing", choice: null });
        try {
          meta.version = cloud.version;
          saveMeta();
          if (option === "device") {
            await push(true);
            set({ undo: true });
          } else if (option === "cloud") {
            try {
              storage.setItem(BEFORE_KEY, JSON.stringify(handle.save));
            } catch {}
            adopt(onDevice(cloud.save, handle.save, { now: now() }));
            agreed(cloud.save);
            dirty = false;
          } else {
            adopt(mergeSaves(handle.save, cloud.save, { prefer, now: now() }));
            await push();
          }
          if (state.status === "choose") return state;
          await claims();
          set({ status: "synced", lastSynced: now(), version: meta.version });
        } catch (error) {
          failed(error);
        }
        return state;
      });
    },

    /** Bring back the cloud game a "device" choice replaced (within 30 days). */
    async undo() {
      return serial(async () => {
        try {
          const { status, body } = await call("undo", {
            base: meta.version ?? 0,
          });
          if (status !== 200) return { ok: false, reason: body.error };
          const restored = fromCloud(body).save;
          adopt(onDevice(restored, handle.save, { now: now() }));
          meta.version = body.version;
          saveMeta();
          agreed(restored);
          dirty = false;
          set({
            status: "synced",
            undo: body.undo,
            version: body.version,
            lastSynced: now(),
          });
          return { ok: true };
        } catch (error) {
          failed(error);
          return { ok: false, reason: error.message };
        }
      });
    },

    /**
     * Record a finished run and pay for it. Updates the medal (`recordRun` is
     * the caller's job), then, signed in, queues a claim the server checks and
     * pays; as a guest, pays the table amount into local Wool.
     * Returns the Wool the game can show now.
     */
    finish(ref, result) {
      const game = ref.split("/")[0];
      const expect = finishPay(game, result.tier ?? 0);
      return queueOrPay("finish", ref, expect, result);
    },
    /** A one-off reward: tutorial, daily (goal ID), weekly (goal ID), light (the ten-finish weekly goal), focus. */
    reward(kind, ref = "") {
      const expect = payouts[kind] ?? 0;
      return queueOrPay(kind, ref, expect);
    },

    /**
     * Buy an item with server Wool. Never works offline (trust rules,
     * invariant 6). Returns { ok: true, balance } or { ok: false, reason }:
     * "stale" (the balance changed elsewhere; show it and ask again),
     * "funds", "owned", "rank", "vehicle", "offline" or "signed-out".
     */
    async spend(item) {
      if (!signedIn()) return { ok: false, reason: "signed-out" };
      return serial(async () => {
        const save = handle.save;
        // A retry after a lost answer reuses the id, so it cannot charge twice.
        const id = spendIds.get(item) ?? "b-" + hex(random, 16);
        spendIds.set(item, id);
        try {
          const { status, body } = await call("spend", {
            id,
            item,
            revision: save.wool.server?.revision ?? 0,
          });
          spendIds.delete(item);
          serverWool(body);
          if (status === 200) {
            grantItem(save, item);
            handle.write(now());
            return { ok: true, balance: body.balance, spent: body.spent };
          }
          write(now());
          set({});
          return {
            ok: false,
            reason: body.error ?? "error",
            balance: body.balance,
          };
        } catch (error) {
          if (error.offline) return { ok: false, reason: "offline" };
          if (error.signedOut) return { ok: false, reason: "signed-out" };
          return { ok: false, reason: "error" };
        }
      });
    },

    /** The ledger's recent rows, newest first, for a Wool history screen. */
    async history(before) {
      if (!signedIn()) return null;
      const { status, body } = await call("history", before ? { before } : {});
      return status === 200 ? body : null;
    },
  };

  function queueOrPay(kind, ref, expect, result) {
    const save = handle.save;
    if (!session) {
      // Guests are paid locally from the same table.
      earnLocal(save, expect);
      handle.write(now());
      return expect;
    }
    const claim = {
      id: "c-" + hex(random, 16),
      kind,
      ref,
      amount: expect,
      at: now(),
    };
    if (result) claim.result = result;
    const before = save.wool.pending.length;
    save.wool.pending = normalise({
      ...save,
      wool: { ...save.wool, pending: [...save.wool.pending, claim] },
    }).wool.pending;
    if (save.wool.pending.length === before && before < 200) return 0;
    handle.write(now());
    set({});
    return expect;
  }
}
