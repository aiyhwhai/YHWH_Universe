// Cloud sync, server Wool and guest sign-in, end to end: the game's sync module
// (src/save/cloud.js) talking to the real Live Flock Worker in-process, with
// an in-memory database. Each "device" has its own storage and save.
import test from "node:test";
import assert from "node:assert/strict";
import { openSave, KEY } from "../src/save/store.js";
import { recordRun, freshSave, normalise } from "../src/save/schema.js";
import { createCloud, BEFORE_KEY, META_KEY } from "../src/save/cloud.js";
import { mergeSaves, cloudCopy, isBlank } from "../src/save/merge.js";
import { ownedItems, grantItem } from "../src/save/items.js";
import { payouts, dayOf } from "../src/save/economy.js";
import { goalsOfDay, dailyGoals } from "../src/save/goals.js";
import { server } from "../live-flock/testing/pilot.mjs";

class Memory {
  constructor() {
    this.map = new Map();
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.map.set(k, String(v));
  }
}

let seed = 1;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

function device(srv, name) {
  const storage = new Memory();
  const handle = openSave(storage, { random });
  const timers = [];
  const net = { up: true, loseReplies: false, during: null };
  const send = async (payload) => {
    if (!net.up) throw new Error("offline");
    // Something the player does while this request is on its way.
    if (net.during) {
      const fn = net.during;
      net.during = null;
      fn(payload);
    }
    const reply = await srv.send(payload);
    if (net.loseReplies) throw new Error("lost");
    return reply;
  };
  const cloud = createCloud({
    handle,
    storage,
    send,
    random,
    schedule: (fn) => (timers.push(fn), timers.length),
    cancel: (t) => (timers[t - 1] = null),
  });
  return {
    name,
    storage,
    handle,
    cloud,
    net,
    get save() {
      return handle.save;
    },
    // Run the debounced push, as the timer would.
    async tick() {
      const due = timers.splice(0).filter(Boolean);
      for (const fn of due) await fn();
      await cloud.flush();
    },
  };
}

// A guest who has played for a while.
function playAsGuest(d) {
  const s = d.save;
  s.pilot.flock.push("bonbon");
  recordRun(s, "ring-rally/gate-1", { tier: 2, time: 84000 });
  recordRun(s, "comet-wing/stage-1", { tier: 1, time: 151000 });
  s.progress["lyras-lantern"] = {
    chapters: [{ won: false, keys: [1, 3] }, {}, {}, {}],
  };
  grantItem(s, "vehicle/puff");
  s.garage.vehicles.puff.rank[0] = 2;
  s.garage.vehicles.puff.paint = "#ff00aa";
  s.wool.local = 52000;
  s.settings.camera = 150;
  d.handle.write();
}

test("a guest is paid locally, from the same table the server uses", async () => {
  const srv = server();
  const d = device(srv, "guest");
  assert.equal(d.cloud.state.status, "guest");
  assert.equal(
    d.cloud.finish("fleece-speed/sprint", { tier: 3, time: 60000 }),
    payouts.flagship[3],
  );
  assert.equal(d.cloud.reward("tutorial"), payouts.tutorial);
  assert.equal(d.save.wool.local, payouts.flagship[3] + payouts.tutorial);
  assert.equal(d.save.wool.pending.length, 0);
  assert.equal((await d.cloud.spend("vehicle/puff")).reason, "signed-out");
});

test("B7: a guest who signs in keeps all local progress, and their Wool moves to the server", async () => {
  const srv = server();
  const d = device(srv, "laptop");
  playAsGuest(d);
  const before = structuredClone(d.save);
  const pilot = await srv.signIn();
  const seen = [];
  d.cloud.subscribe((s) => seen.push(s.status));
  const state = await d.cloud.signIn(pilot.session);
  assert.equal(state.status, "synced");
  assert.equal(seen.indexOf("connecting") < seen.indexOf("syncing"), true);
  assert.equal(seen.at(-1), "synced");

  // Every bit of progress is still here.
  assert.deepEqual(d.save.pilot, before.pilot);
  assert.deepEqual(d.save.medals, before.medals);
  assert.deepEqual(d.save.progress, before.progress);
  assert.deepEqual(d.save.garage, before.garage);
  assert.deepEqual(d.save.settings, before.settings);
  // The Wool is in the ledger, labelled as carried, and no longer local.
  assert.equal(d.save.wool.local, 0);
  assert.equal(d.save.wool.server.balance, 52000);
  const wool = (await pilot.as("wool")).body;
  assert.equal(wool.balance, 52000);
  assert.deepEqual(
    wool.items.map((i) => i.item),
    ["part/puff/0", "vehicle/puff"],
    "the guest's vehicle and part are owned on the server too",
  );
  assert.equal((await pilot.as("history")).body.rows[0].source, "carried");
  // The cloud holds the game, without settings or local Wool.
  const row = srv.sql.prepare("SELECT body FROM pilot_saves").get();
  const stored = JSON.parse(row.body);
  assert.equal(stored.id, d.save.id);
  assert.equal(stored.settings, undefined);
  assert.deepEqual(stored.wool, { local: 0, server: null, pending: [] });
  assert.equal(JSON.parse(d.storage.getItem(META_KEY)).pilot, pilot.pilot);
});

test("B6: a second device picks the game up, and changes sync by themselves", async () => {
  const srv = server();
  const a = device(srv, "laptop"),
    b = device(srv, "phone");
  playAsGuest(a);
  const pilot = await srv.signIn();
  await a.cloud.signIn(pilot.session);
  b.save.settings.camera = 60;
  b.handle.write();
  assert(isBlank(b.save));
  assert.equal((await b.cloud.signIn(pilot.session)).status, "synced");
  assert.equal(
    b.save.id,
    a.save.id,
    "the blank phone continues the laptop's game",
  );
  assert.deepEqual(b.save.medals, a.save.medals);
  assert.equal(b.save.settings.camera, 60, "settings stay with each device");
  assert.equal(b.save.wool.server.balance, 52000);

  // A change on the laptop reaches the phone without any explicit save call.
  a.save.pilot.sheep = "astro";
  a.handle.write();
  assert.equal(a.cloud.state.status, "synced");
  await a.tick();
  await b.cloud.flush();
  assert.equal(b.save.pilot.sheep, "astro");
  assert.equal(b.cloud.state.status, "synced");
  assert(b.cloud.state.lastSynced > 0);
});

test("B6: a stale device merges instead of overwriting, so no progress is lost", async () => {
  const srv = server();
  const a = device(srv, "laptop"),
    b = device(srv, "phone");
  playAsGuest(a);
  const pilot = await srv.signIn();
  await a.cloud.signIn(pilot.session);
  await b.cloud.signIn(pilot.session);

  // Both play offline.
  a.net.up = b.net.up = false;
  a.save.pilot.flock.push("sleet");
  recordRun(a.save, "ring-rally/gate-1", { tier: 3, time: 79000 });
  a.handle.write();
  b.save.pilot.flock.push("kip");
  recordRun(b.save, "ring-rally/gate-1", { tier: 2, time: 77000 });
  recordRun(b.save, "sky-mail/route-2", { tier: 1, time: 200000 });
  b.save.island.owned["garden-arch"] = 2;
  b.handle.write();
  await a.tick();
  assert.equal(a.cloud.state.status, "offline");

  // The laptop reconnects first, then the stale phone.
  a.net.up = true;
  await a.cloud.online();
  b.net.up = true;
  await b.cloud.online();
  assert.equal(b.cloud.state.status, "synced");
  await a.cloud.flush();
  for (const d of [a, b]) {
    assert.deepEqual(d.save.pilot.flock.sort(), ["bonbon", "kip", "sleet"]);
    const m = d.save.medals["ring-rally/gate-1"];
    assert.deepEqual(
      [m.tier, m.time],
      [3, 77000],
      "the best tier and the best time",
    );
    assert.equal(d.save.medals["sky-mail/route-2"].tier, 1);
    assert.equal(d.save.island.owned["garden-arch"], 2);
  }
  assert.equal(
    srv.sql.prepare("SELECT COUNT(*) AS n FROM pilot_saves").get().n,
    1,
  );
});

test("B7: a guest game meeting an account game asks once, and 'both' keeps everything", async () => {
  const srv = server();
  const home = device(srv, "home");
  playAsGuest(home);
  const pilot = await srv.signIn();
  await home.cloud.signIn(pilot.session);

  const work = device(srv, "work");
  work.save.pilot.flock.push("nova");
  recordRun(work.save, "snooker/house-1", { tier: 3, score: 88 });
  work.save.wool.local = 7000;
  work.handle.write();
  const state = await work.cloud.signIn(pilot.session);
  assert.equal(state.status, "choose");
  assert.equal(state.choice.recommended, "both");
  assert.equal(state.choice.device.medals, 1);
  assert.equal(state.choice.cloud.medals, 2);
  // The guest's Wool already moved before the question.
  assert.equal(work.save.wool.local, 0);
  assert.equal(work.save.wool.server.balance, 59000);

  const done = await work.cloud.choose("both");
  assert.equal(done.status, "synced");
  assert.equal(
    work.save.id,
    home.save.id,
    "one game continues on both devices",
  );
  assert.deepEqual(work.save.pilot.flock.sort(), ["bonbon", "nova"]);
  assert.equal(Object.keys(work.save.medals).length, 3);
  await home.cloud.flush();
  assert.equal(home.save.medals["snooker/house-1"].tier, 3);
});

test("B7: choosing this device's game can be undone, choosing the cloud keeps a device copy", async () => {
  const srv = server();
  const home = device(srv, "home");
  playAsGuest(home);
  const pilot = await srv.signIn();
  await home.cloud.signIn(pilot.session);
  const homeId = home.save.id;

  const work = device(srv, "work");
  recordRun(work.save, "snooker/house-1", { tier: 1, score: 40 });
  work.handle.write();
  await work.cloud.signIn(pilot.session);
  assert.equal((await work.cloud.choose("device")).status, "synced");
  assert.equal(work.cloud.state.undo, true);
  assert.notEqual(
    JSON.parse(srv.sql.prepare("SELECT body FROM pilot_saves").get().body).id,
    homeId,
  );

  // The home device now meets a different game and is asked too.
  await home.cloud.flush();
  assert.equal(home.cloud.state.status, "choose");
  // Undo from work brings the home game back for everyone.
  assert.equal((await work.cloud.undo()).ok, true);
  assert.equal(work.save.id, homeId);
  assert.equal(work.save.wool.server.balance, 52000);

  const phone = device(srv, "phone");
  recordRun(phone.save, "comet-chase/loop", { tier: 2, time: 90000 });
  phone.handle.write();
  const mine = structuredClone(phone.save);
  await phone.cloud.signIn(pilot.session);
  await phone.cloud.choose("cloud");
  assert.equal(phone.save.id, homeId);
  assert.deepEqual(
    JSON.parse(phone.storage.getItem(BEFORE_KEY)).medals,
    mine.medals,
  );
});

test("B5: rewards wait until the server confirms them, survive offline spells and pay once", async () => {
  const srv = server();
  const d = device(srv, "laptop");
  const pilot = await srv.signIn();
  await d.cloud.signIn(pilot.session);
  recordRun(d.save, "ring-rally/gate-1", { tier: 1, time: 95000 });
  assert.equal(
    d.cloud.finish("ring-rally/gate-1", { tier: 1, time: 95000 }),
    payouts.short[1],
  );
  assert.equal(d.save.wool.local, 0, "signed in, nothing is paid locally");
  assert.equal(d.save.wool.pending.length, 1);
  assert.equal(d.save.medals["ring-rally/gate-1"].verified, false);

  // Offline: the claim stays queued, also across a reload.
  d.net.up = false;
  await d.tick();
  assert.equal(d.cloud.state.status, "offline");
  const reloaded = openSave(d.storage);
  assert.equal(reloaded.save.wool.pending.length, 1);
  assert.deepEqual(reloaded.save.wool.pending[0].result, {
    tier: 1,
    time: 95000,
    score: null,
  });

  // Back online, but the first answer is lost on the way back.
  d.net.up = true;
  d.net.loseReplies = true;
  await d.cloud.online();
  d.net.loseReplies = false;
  await d.cloud.online();
  assert.equal(d.save.wool.pending.length, 0);
  assert.equal(d.save.medals["ring-rally/gate-1"].verified, true);
  const expected = payouts.short[1] + payouts.firstMedal[1];
  assert.equal(d.save.wool.server.balance, expected);
  assert.equal(
    (await pilot.as("wool")).body.balance,
    expected,
    "paid exactly once",
  );
});

test("F5: a goal the server does not show done yet stays queued and pays once it is", async () => {
  const srv = server();
  const d = device(srv, "laptop");
  const pilot = await srv.signIn();
  await d.cloud.signIn(pilot.session);
  const [goal] = goalsOfDay(dayOf(Date.now()));
  const other = Object.keys(dailyGoals).find(
    (g) => !goalsOfDay(dayOf(Date.now())).includes(g),
  );
  d.cloud.reward("daily", goal);
  d.cloud.reward("daily", other);
  await d.cloud.online();
  assert.deepEqual(
    d.save.wool.pending.map((c) => c.ref),
    [goal],
    "today's goal waits; one that is not today's is dropped",
  );
  // A gold run in every district's flagship meets any day's goals.
  for (const ref of [
    "fleece-speed/sprint",
    "cloud-court/rally",
    "comet-wing/loop",
    "lyras-lantern/glow",
    "snooker/frame",
  ]) {
    recordRun(d.save, ref, { tier: 3, time: 60000 });
    d.cloud.finish(ref, { tier: 3, time: 60000 });
  }
  await d.cloud.online();
  assert.equal(d.save.wool.pending.length, 0);
  const paid = (await pilot.as("history")).body.rows.filter(
    (r) => r.source === "earned" && r.ref === "daily",
  );
  assert.equal(paid.length, 1);
  assert.equal(paid[0].amount, payouts.daily);
});

test("B4: buying uses server Wool; a stale balance or a lost answer never charges twice", async () => {
  const srv = server();
  const a = device(srv, "laptop"),
    b = device(srv, "phone");
  a.save.wool.local = 100000;
  a.handle.write();
  const pilot = await srv.signIn();
  await a.cloud.signIn(pilot.session);
  await b.cloud.signIn(pilot.session);
  assert.equal(b.save.wool.server.balance, 100000);

  const bought = await a.cloud.spend("vehicle/puff");
  assert.deepEqual(bought, { ok: true, balance: 70000, spent: 30000 });
  assert(a.save.garage.vehicles.puff, "the vehicle is in the garage");

  // The phone still shows the old balance: its spend is refused as stale.
  const stale = await b.cloud.spend("vehicle/dart");
  assert.equal(stale.reason, "stale");
  assert.equal(stale.balance, 70000);
  assert.equal(
    b.save.wool.server.balance,
    70000,
    "and the phone now shows the real balance",
  );
  assert.equal(
    (await b.cloud.spend("vehicle/dart")).ok,
    true,
    "asking again works",
  );

  // A lost answer: the retry reuses the same operation id.
  a.net.loseReplies = true;
  assert.equal((await a.cloud.spend("part/puff/0/1")).reason, "offline");
  a.net.loseReplies = false;
  await a.cloud.flush();
  const retry = await a.cloud.spend("part/puff/0/1");
  assert.equal(retry.ok, true);
  assert.equal(
    (await pilot.as("wool")).body.balance,
    100000 - 30000 - 30000 - 9000,
  );
  await b.cloud.flush();
  assert.equal(
    b.save.garage.vehicles.puff.rank[0],
    1,
    "items bought elsewhere arrive",
  );
  assert.equal((await a.cloud.spend("vehicle/crown")).reason, "funds");
});

test("the server decides what is verified, whatever a device uploads", async () => {
  const srv = server();
  const d = device(srv, "edited");
  const pilot = await srv.signIn();
  await d.cloud.signIn(pilot.session);
  recordRun(d.save, "comet-wing/stage-1", { tier: 3, time: 60000 });
  d.save.medals["comet-wing/stage-1"].verified = true;
  d.save.wool.server = { balance: 9e9, revision: 999, at: 0 };
  d.handle.write();
  await d.tick();
  const other = device(srv, "other");
  await other.cloud.signIn(pilot.session);
  assert.equal(other.save.medals["comet-wing/stage-1"].verified, false);
  assert.equal(other.save.wool.server.balance, 0);
});

test("an expired session stops syncing and says so", async () => {
  const srv = server();
  const d = device(srv, "laptop");
  const pilot = await srv.signIn();
  await d.cloud.signIn(pilot.session);
  await pilot.as("logout");
  d.save.pilot.sheep = "lab";
  d.handle.write();
  await d.tick();
  assert.equal(d.cloud.state.status, "signed-out");
  assert.equal(
    d.cloud.finish("ring-rally/gate-1", { tier: 0, time: 90000 }),
    1000,
  );
  d.cloud.signOut();
  assert.equal(d.cloud.state.status, "guest");
});

test("merging keeps the best of both copies and each device's own parts", () => {
  const a = freshSave({ random, now: 1000 }),
    b = freshSave({ random, now: 2000 });
  recordRun(a, "fleece-speed/sprint", { tier: 3, time: 70000, score: 10 });
  recordRun(b, "fleece-speed/sprint", { tier: 1, time: 65000, score: 30 });
  b.medals["fleece-speed/sprint"].verified = true;
  a.progress["lyras-lantern"] = {
    chapters: [{ won: false, keys: [1] }, {}, {}, {}],
  };
  b.progress["lyras-lantern"] = {
    chapters: [{ won: false, keys: [2] }, {}, {}, {}],
  };
  grantItem(a, "part/merino/2/3");
  grantItem(b, "part/merino/2/1");
  grantItem(b, "vehicle/halo");
  a.island.owned.arch = 1;
  b.island.owned.arch = 3;
  a.settings.camera = 77;
  a.wool.local = 5;
  b.wool.local = 999;
  a.newFeature = { kept: true };
  const m = mergeSaves(a, b, { now: 3000 });
  assert.equal(m.id, b.id);
  assert.deepEqual(
    [
      m.medals["fleece-speed/sprint"].tier,
      m.medals["fleece-speed/sprint"].time,
      m.medals["fleece-speed/sprint"].score,
    ],
    [3, 65000, 30],
  );
  assert.equal(
    m.medals["fleece-speed/sprint"].verified,
    false,
    "gold was never confirmed",
  );
  assert.deepEqual(m.progress["lyras-lantern"].chapters[0].keys, [1, 2]);
  assert.equal(m.garage.vehicles.merino.rank[2], 3);
  assert(m.garage.vehicles.halo);
  assert.equal(m.island.owned.arch, 3);
  assert.equal(m.settings.camera, 77, "settings come from the device copy");
  assert.equal(m.wool.local, 5, "local Wool belongs to the device");
  assert.deepEqual(
    m.newFeature,
    { kept: true },
    "sections from newer builds survive",
  );
  assert.deepEqual(ownedItems(m).sort(), [
    "part/merino/2/3",
    "piece/arch/3",
    "vehicle/halo",
  ]);
  assert.equal(
    JSON.stringify(normalise(m)),
    JSON.stringify(m),
    "the result is a clean save",
  );
  const copy = cloudCopy(a);
  assert.equal(copy.settings, undefined);
  assert.deepEqual(copy.wool, { local: 0, server: null, pending: [] });
});

test("replace() adopts a copy as the newest game and keeps the handle", () => {
  const storage = new Memory();
  const h = openSave(storage, { random });
  const save = h.save;
  h.write();
  const other = freshSave({ random });
  other.pilot.sheep = "club";
  assert.equal(h.replace(other), true);
  assert.equal(
    h.save,
    save,
    "the same object, so game code holding it stays current",
  );
  assert.equal(save.id, other.id);
  assert(save.rev > 1);
  assert.equal(JSON.parse(storage.getItem(KEY)).pilot.sheep, "club");
  assert.equal(h.write(), true, "writing continues normally");
});

test("a part never brings its paid vehicle with it", async () => {
  const srv = server();
  const pilot = await srv.signIn();
  const r = await pilot.as("carry", {
    save: "s-00000000000000c1",
    rev: 0,
    wool: 0,
    items: ["part/crown/0/1", "part/merino/0/1"],
  });
  assert.deepEqual(r.body.items, ["part/merino/0/1"]);
  assert.deepEqual(r.body.kept, ["part/crown/0/1"]);
  const save = freshSave({ random });
  await pilot.as("push", { save, base: 0 });
  const pulled = (await pilot.as("pull")).body.save;
  assert.equal(pulled.garage.vehicles.crown, undefined);
  assert.equal(pulled.garage.vehicles.merino.rank[0], 1);
  assert.equal(grantItem(pulled, "part/crown/0/1"), false);
});

test("replace() refuses to write over a later game from another tab", () => {
  const storage = new Memory();
  const a = openSave(storage, { random });
  a.write();
  const b = openSave(storage, { random });
  b.save.pilot.sheep = "party";
  b.write();
  const merged = structuredClone(a.save);
  merged.pilot.sheep = "lab";
  assert.equal(a.replace(merged), false);
  assert.equal(a.stale, true);
  assert.equal(JSON.parse(storage.getItem(KEY)).pilot.sheep, "party");
});

test("when the merged copy cannot be stored, nothing is uploaded over the cloud", async () => {
  const srv = server();
  const a = device(srv, "laptop"),
    b = device(srv, "phone");
  playAsGuest(a);
  const pilot = await srv.signIn();
  await a.cloud.signIn(pilot.session);
  await b.cloud.signIn(pilot.session);
  recordRun(b.save, "sky-mail/route-9", { tier: 3, time: 100000 });
  b.handle.write();
  await b.tick();
  const version = srv.sql
    .prepare("SELECT version FROM pilot_saves")
    .get().version;
  // The laptop's storage is full when it tries to store the merge.
  a.save.pilot.sheep = "lab";
  a.handle.write();
  const set = a.storage.setItem.bind(a.storage);
  a.storage.setItem = (k, v) => {
    if (k === KEY) throw new Error("quota");
    set(k, v);
  };
  await a.tick();
  assert.equal(a.cloud.state.status, "error");
  assert.equal(
    srv.sql.prepare("SELECT version FROM pilot_saves").get().version,
    version,
  );
  // Storage is back: the merge goes through and both changes survive.
  a.storage.setItem = set;
  await a.cloud.flush();
  await b.cloud.flush();
  assert.equal(b.save.medals["sky-mail/route-9"].tier, 3);
  assert.equal(b.save.pilot.sheep, "lab");
});

test("choosing this device's game never merges into a game that arrived meanwhile", async () => {
  const srv = server();
  const home = device(srv, "home");
  playAsGuest(home);
  const pilot = await srv.signIn();
  await home.cloud.signIn(pilot.session);
  const work = device(srv, "work");
  recordRun(work.save, "snooker/house-1", { tier: 1, score: 40 });
  work.handle.write();
  await work.cloud.signIn(pilot.session);
  assert.equal(work.cloud.state.status, "choose");
  // While the question is open, home plays on.
  recordRun(home.save, "ring-rally/gate-7", { tier: 1, time: 90000 });
  home.handle.write();
  await home.tick();
  const state = await work.cloud.choose("device");
  assert.equal(state.status, "choose", "asked again with the newer game");
  assert.notEqual(work.save.id, home.save.id);
  assert.equal(state.choice.cloud.medals, 3);
});

test("an edit made while an upload is on its way is not lost to a later merge", async () => {
  const srv = server();
  const a = device(srv, "laptop"),
    b = device(srv, "phone");
  playAsGuest(a);
  const pilot = await srv.signIn();
  await a.cloud.signIn(pilot.session);
  await b.cloud.signIn(pilot.session);
  a.save.pilot.sheep = "party";
  a.handle.write();
  a.net.during = (payload) => {
    if (payload.op !== "push") return;
    a.save.pilot.sheep = "astro";
    a.handle.write();
  };
  await a.tick();
  // The phone takes the pushed copy and changes something else.
  await b.cloud.flush();
  recordRun(b.save, "comet-chase/loop", { tier: 1, time: 90000 });
  b.handle.write();
  await b.tick();
  await a.tick();
  await b.cloud.flush();
  assert.equal(a.save.pilot.sheep, "astro");
  assert.equal(b.save.pilot.sheep, "astro");
  assert.equal(a.save.medals["comet-chase/loop"].tier, 1);
});
