// D7 and T30: missions, the passport, eggs, crystals and XP come home from the
// classic game into Fleecefall, each paid once, never on top of the credits the
// migration already converted.
import { test } from "node:test";
import assert from "node:assert/strict";
import { freshSave, woolBalance, normalise } from "../src/save/schema.js";
import { migrateOdyssey } from "../src/save/migrate.js";
import { syncPassport, passport, rates, levelOf, xpOf, classicProgress, XP_PER_TIER } from "../fleecefall/src/passport.js";
import { syncClassic } from "../fleecefall/src/rules.js";

const now = Date.UTC(2026, 11, 16, 12);
const fresh = () => freshSave({ now, random: () => 0.5 });
const classic = (done = [], pilots = []) => ({ bag: { credits: 50, pilots }, done });

test("a new island pays every new stamp, mission, egg and crystal once", () => {
  const save = fresh();
  const old = classic(["passport-tennis", "passport-mail", "quest-rescue", "egg3", "relic0", "relic9", "passport-nope"]);
  const r = syncPassport(save, old, { now });
  assert.deepEqual(r.stamps, ["tennis", "mail"]);
  assert.deepEqual(r.missions, ["rescue"]);
  assert.equal(r.eggs, 1);
  assert.equal(r.crystals, 1, "relic9 is not a crystal");
  assert.equal(r.wool, 2 * rates.stamp + rates.mission + rates.egg + rates.crystal);
  assert.equal(woolBalance(save), r.wool);
  const again = syncPassport(save, old, { now });
  assert.equal(again.wool, 0, "syncing twice pays nothing");
  assert.equal(again.changed, false);
  // Kept across a save round trip.
  const back = normalise(JSON.parse(JSON.stringify(save)), { now });
  assert.deepEqual(passport(back).stamps, ["tennis", "mail"]);
});

test("T30: what the migration converted is the baseline, and only later play pays", () => {
  const before = classic(["passport-tennis", "quest-rescue", "egg0"], [{ xp: 130 }]);
  const save = migrateOdyssey(before, { now, random: () => 0.5 });
  const start = woolBalance(save);
  assert.equal(start, 50000, "50 old credits, converted once");
  let r = syncPassport(save, before, { now });
  assert.equal(r.wool, 0, "nothing claimed before the migration pays again");
  assert.equal(levelOf(xpOf(passport(save), "god")), 3);
  // Later in the classic game: a new stamp, an egg and a level.
  const after = classic(["passport-tennis", "passport-surf", "quest-rescue", "egg0", "egg5"], [{ xp: 190 }]);
  r = syncPassport(save, after, { now });
  assert.deepEqual(r.stamps, ["surf"]);
  assert.equal(r.eggs, 1);
  assert.deepEqual(r.levels, [{ sheep: "god", level: 4 }]);
  assert.equal(r.wool, rates.stamp + rates.egg + rates.level * 4);
  assert.equal(woolBalance(save), start + r.wool);
});

test("signed in, classic finds are recorded but pay no Wool (the device can't vouch for them)", () => {
  const save = fresh();
  save.wool.server = { balance: 0, revision: 0, at: now };
  const r = syncPassport(save, classic(["passport-hop", "egg1"]), { now });
  assert.equal(r.wool, 0);
  assert.deepEqual(passport(save).stamps, ["hop"]);
  assert.equal(save.wool.pending.length, 0, "no claim the server would refuse");
});

test("Fleecefall medals earn the active pilot XP, and every pilot keeps its own level", () => {
  const save = fresh();
  save.pilot.sheep = "party";
  assert.deepEqual(syncPassport(save, null, { raised: 5, now }).levels, []);
  assert.equal(xpOf(passport(save), "party"), 5 * XP_PER_TIER);
  const r = syncPassport(save, classic([], [{ xp: 10 }, { xp: 10 }]), { raised: 0, now });
  assert.equal(xpOf(passport(save), "party"), 60);
  assert.deepEqual(r.levels, [{ sheep: "party", level: 2 }]);
  assert.equal(levelOf(1e6), 10, "levels stop at 10");
});

test("syncClassic and the passport together: a classic medal and a stamp come home in one sync", () => {
  const save = fresh();
  const old = classic(["mail", "passport-mail"]);
  const r = syncClassic(save, old, now);
  const d7 = syncPassport(save, old, { raised: r.medals.reduce((n, m) => n + m.to - m.from, 0), now });
  assert.ok(r.wool > 0 && d7.stamps.includes("mail"));
  assert.ok(xpOf(passport(save), "god") > 0);
  assert.deepEqual(classicProgress({ done: "junk" }), { missions: [], stamps: [], eggs: [], crystals: [], xp: {} });
});
