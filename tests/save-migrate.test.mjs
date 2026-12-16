// Migration from the old odyssey save (B2): every old save loads with its
// pilot, garage and progress, and zero balances stay zero.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SCHEMA,
  limits,
  normalise,
  serialise,
  earnLocal,
  spendLocal,
} from "../src/save/schema.js";
import {
  migrateOdyssey,
  isOdyssey,
  WOOL_PER_CREDIT,
} from "../src/save/migrate.js";
import {
  openSave,
  upgrade,
  inspect,
  KEY,
  OLD_KEY,
  RESCUE_KEY,
} from "../src/save/store.js";

const now = 1_800_000_000_000;
const fixture = (name) =>
  JSON.parse(
    readFileSync(new URL(`./fixtures/odyssey/${name}.json`, import.meta.url)),
  );
const names = ["fresh", "veteran", "broke", "early", "backup"];
const migrate = (v, extras) => migrateOdyssey(v, { now, extras });
function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

test("every fixture migrates to a clean, stable v2 save", () => {
  for (const name of names) {
    const old = fixture(name);
    assert.ok(isOdyssey(old), name);
    const input = structuredClone(old);
    const s = migrate(input);
    assert.deepEqual(input, old, name + " is not changed by migrating it");
    assert.equal(s.schema, SCHEMA);
    assert.deepEqual(s.origin, { from: "odyssey-v1", at: now });
    assert.deepEqual(
      normalise(structuredClone(s), { now }),
      s,
      name + " is already normal",
    );
    assert.deepEqual(s.legacy.odyssey, old, name + " keeps the whole old save");
    assert.ok(serialise(s).length < 16 * 1024, name + " stays small");
    assert.ok(Object.values(s.medals).every((m) => m.verified === false));
  }
});

test("a new old-game save keeps its 30 starter credits as 30,000 Wool", () => {
  const s = migrate(fixture("fresh"));
  assert.equal(s.wool.local, 30_000);
  assert.equal(s.pilot.sheep, "god");
  assert.deepEqual(Object.keys(s.garage.vehicles), ["merino", "skip"]);
  assert.deepEqual(s.medals, {});
});

test("zero balances stay zero", () => {
  const s = migrate(fixture("broke"));
  assert.equal(s.wool.local, 0);
  assert.equal(s.legacy.converted.credits, 0);
  assert.deepEqual(s.legacy.odyssey.bag.parts, [0, 0]);
  assert.equal(s.progress["wild-flock"].balls, 0);
  assert.equal(s.pilot.sheep, "party");
});

test("1 old candy credit becomes 1,000 Wool and is converted exactly once", () => {
  assert.equal(WOOL_PER_CREDIT, 1000);
  for (const [credits, wool] of [
    [0, 0],
    [1, 1_000],
    [29, 29_000],
    [30, 30_000],
    [31, 31_000],
    [318, 318_000],
    [1_000_000, 1_000_000_000],
  ]) {
    const s = migrate({ bag: { credits }, done: [] });
    assert.equal(s.wool.local, wool);
    // The record of what was paid, so a later conversion cannot pay it again.
    assert.equal(s.legacy.converted.credits, wool);
    assert.equal(s.legacy.odyssey.bag.credits, credits);
  }
  // An edited save with an absurd balance stops at the Wool limit.
  for (const credits of [1e9 + 1, 2 ** 40, Number.MAX_SAFE_INTEGER]) {
    const s = migrate({ bag: { credits }, done: [] });
    assert.equal(s.wool.local, limits.wool);
    assert.deepEqual(normalise(structuredClone(s), { now }), s);
  }
  // No readable balance: the old game showed its 30 starter credits.
  for (const credits of [
    undefined,
    null,
    -5,
    2.5,
    "400",
    NaN,
    Infinity,
    2 ** 60,
  ])
    assert.equal(migrate({ bag: { credits }, done: [] }).wool.local, 30_000);
  assert.equal(migrate({ done: ["star0"] }).wool.local, 30_000);
});

test("a veteran keeps pilot, companion, flock, garage and settings", () => {
  const old = fixture("veteran");
  const s = migrate(old);
  assert.equal(old.bag.credits, 1360);
  assert.equal(s.wool.local, 1_360_000);
  assert.deepEqual(s.pilot, {
    sheep: "quartz",
    buddy: "astro",
    flock: ["bonbon", "quartz", "lune", "nova"],
    outfit: { wool: null, face: null, helmet: null, suit: null },
    wardrobe: [],
  });
  assert.deepEqual(Object.keys(s.garage.vehicles), [
    "merino",
    "puff",
    "curl",
    "crown",
    "skip",
    "dart",
    "halo",
  ]);
  assert.deepEqual(s.garage.active, { street: "curl", orbit: "halo" });
  assert.equal(s.garage.flight, true);
  assert.deepEqual(s.garage.vehicles.curl, {
    paint: "#ac69ff",
    accent: "#e6fcff",
    glow: "#37ffee",
    metal: "#c0c6d7",
    number: 42,
    look: [2, 3, 1, 0, 2, 0, 2, 1, 3],
    rank: [3, 1, 1, 0, 1, 0],
    tune: [-5, 5, 0, 2, -1, 3],
  });
  assert.deepEqual(s.garage.vehicles.halo.rank, [0, 1, 0, 0, 0, 0]);
  assert.equal(s.rocket.fitted.trail, "sunshine");
  assert.deepEqual(s.settings.audio, {
    sfx: true,
    volume: 35,
    music: { station: 0, volume: 55, muted: false },
  });
  assert.equal(s.settings.camera, 140);
  assert.equal(s.settings.graphics, "phone");
  assert.equal(s.settings.reducedMotion, true);
  assert.equal(s.settings.hints, false);
  assert.equal(s.settings.quickTurns, true);
  assert.equal(s.settings.ghosts, false);
});

test("a veteran's records and clears become medals", () => {
  const { medals, progress } = migrate(fixture("veteran"));
  const m = (id) =>
    medals[id] && [
      medals[id].tier,
      medals[id].time,
      medals[id].score,
      medals[id].runs,
    ];
  // Cup medals carry over one to one with their times, points and run counts.
  assert.deepEqual(m("fleece-speed/first-light"), [3, 41230, null, 14]);
  assert.deepEqual(m("fleece-speed/hairpin-run"), [2, 98110, null, 6]);
  assert.deepEqual(m("fleece-speed/smoke-show"), [1, null, 3150, 3]);
  assert.deepEqual(m("fleece-speed/ram-royale"), [0, null, null, 2]);
  assert.deepEqual(m("fleece-speed/zero-gravity"), [2, 151900, null, 1]);
  assert.equal(m("fleece-speed/daybreak"), undefined);
  // Star ratings carry over one to one.
  assert.deepEqual(m("sunbreak-surf/first-swell"), [3, 48250, null, 0]);
  assert.deepEqual(m("sunbreak-surf/coral-point"), [1, 61500, null, 0]);
  assert.deepEqual(m("sunbreak-surf/first-swell-freestyle"), [
    2,
    null,
    18450,
    0,
  ]);
  assert.deepEqual(m("snowboard-downhill/bunny-slope"), [2, 39900, null, 0]);
  assert.deepEqual(m("comet-wing/marshmallow-mile"), [3, 52310, null, 0]);
  assert.deepEqual(m("comet-wing/aurora-narrows"), [2, 71040, null, 0]);
  assert.equal(m("comet-wing/solar-tempest"), undefined);
  // A plain clear is bronze. A time without a win is kept without a medal.
  assert.deepEqual(m("rocket-circuit/aurora-rush"), [1, 88400, null, 0]);
  assert.deepEqual(m("rocket-circuit/jupiter-storm"), [0, 95200, null, 0]);
  assert.deepEqual(m("rocket-circuit/comet-slingshot-pulse"), [
    1,
    79660,
    null,
    0,
  ]);
  assert.deepEqual(m("ring-rally/ring-course"), [1, 14900, null, 0]);
  assert.deepEqual(m("sky-mail/delivery-round"), [1, 41500, null, 0]);
  assert.deepEqual(m("comet-chase/beacon-run"), [1, 28250, null, 0]);
  assert.deepEqual(m("cloud-court/quick-match"), [1, null, null, 0]);
  assert.deepEqual(m("cloud-court/star-tour-2"), [1, null, null, 0]);
  assert.deepEqual(m("cloud-court/sky-cup-1"), [1, null, null, 0]);
  assert.equal(m("cloud-court/sky-cup-2"), undefined);
  assert.deepEqual(m("comet-capers/nightfall-summit"), [1, 58100, null, 0]);
  assert.equal(m("comet-capers/opal-crossing"), undefined);
  assert.deepEqual(m("lyras-lantern/ember-vault"), [1, null, null, 0]);
  assert.equal(m("lyras-lantern/glacier-keep"), undefined);
  assert.deepEqual(progress["lyras-lantern"].chapters, [
    { won: true, keys: [1, 2, 3] },
    { won: true, keys: [1, 2, 3] },
    { won: false, keys: [2] },
    { won: false, keys: [] },
  ]);
  assert.equal(progress["wild-flock"].balls, 3);
});

test("old systems wait untouched for their own conversion", () => {
  const old = fixture("veteran");
  const { legacy } = migrate(old);
  // `converted` holds the Wool already paid, per source.
  assert.deepEqual(legacy.converted, { credits: 1_360_000 });
  assert.equal(legacy.odyssey.bag.credits, 1360);
  assert.deepEqual(legacy.odyssey.bag.parts, old.bag.parts);
  assert.equal(legacy.odyssey.bag.pilots[0].xp, 540);
  assert.deepEqual(legacy.odyssey.bag.owned, old.bag.owned);
  assert.ok(legacy.odyssey.done.includes("passport-tennis"));
  assert.ok(legacy.odyssey.done.includes("egg3"));
  assert.equal(legacy.odyssey.best.bloom0, 30.5);
});

test("saves from before the garage and from a cloud backup load", () => {
  const early = migrate(fixture("early"));
  assert.equal(early.wool.local, 55_000);
  assert.equal(early.pilot.sheep, "astro");
  assert.equal(early.rocket.fitted.trail, "mint");
  assert.deepEqual(Object.keys(early.garage.vehicles), ["merino", "skip"]);
  assert.equal(early.medals["cloud-court/quick-match"].tier, 1);
  assert.equal(early.medals["cloud-court/quick-match"].time, 73500);
  const backup = migrate(fixture("backup"));
  assert.equal(backup.wool.local, 318_000);
  assert.equal(backup.pilot.sheep, "kip");
  assert.deepEqual(backup.pilot.flock, ["kip"]);
  assert.equal(backup.medals["comet-wing/marshmallow-mile"].time, 60000);
  assert.equal(
    backup.settings.audio.volume,
    80,
    "a backup carries no device settings",
  );
});

test("a pilot or vehicle the save does not own falls back safely", () => {
  const s = migrate({
    pilot: "nova",
    buddy: 19,
    done: [],
    bag: {
      caught: ["dragon"],
      garage: {
        cars: {
          crown: { id: 2 },
          halo: { id: 10, rank: [4, -1, 2] },
          curl: "yes",
        },
        active: [5, 3],
        flight: 1,
      },
      temple: {
        won: false,
        keys: [1],
        stages: [null, { won: true, keys: [1, 2, 3] }, { won: true }],
      },
    },
  });
  assert.equal(s.pilot.sheep, "god");
  assert.equal(s.pilot.buddy, null);
  assert.deepEqual(Object.keys(s.garage.vehicles), ["merino", "skip", "halo"]);
  assert.deepEqual(s.garage.vehicles.halo.rank, [0, 0, 2, 0, 0, 0]);
  assert.deepEqual(s.garage.active, { street: "merino", orbit: "skip" });
  assert.equal(s.garage.flight, false);
  // Lyra's later chapters cannot count before the first is won.
  assert.deepEqual(
    s.progress["lyras-lantern"].chapters.map((c) => c.won),
    [false, false, false, false],
  );
  assert.equal(
    Object.keys(s.medals).some((k) => k.startsWith("lyras-lantern/")),
    false,
  );
});

test("hostile and broken old saves never throw or mint rewards", () => {
  const hostile = [
    { bag: null, done: "all", best: [] },
    {
      bag: [],
      done: [1, {}, null, "wing0"],
      best: { wing0: "fast", starswing0: 99, surf0: -3, starssurf0: 2.5 },
    },
    {
      bag: {
        credits: 1e308,
        garage: {
          records: [{ medal: 9, ms: 1e12, points: -1, runs: 1.5 }, "x", null],
        },
      },
      done: [],
    },
    {
      bag: { garage: { cars: { __proto__: { id: 0 } } }, pilots: "x" },
      done: [],
      pilot: { toString: 1 },
      buddy: "length",
      trail: 7,
    },
    { done: Array.from({ length: 5000 }, (_, i) => "flag" + i), bag: {} },
    JSON.parse(
      '{"bag":{"__proto__":{"credits":99999}},"done":[],"__proto__":{"schema":3}}',
    ),
  ];
  for (const old of hostile) {
    const s = migrate(old);
    assert.equal(s.schema, SCHEMA);
    assert.deepEqual(normalise(structuredClone(s), { now }), s);
    assert.equal(
      s.wool.local,
      30_000,
      "no readable balance means the old starter amount",
    );
    for (const m of Object.values(s.medals))
      assert.ok(m.tier <= 3 && m.verified === false);
  }
  const s = migrate(hostile[1]);
  assert.deepEqual(s.medals["comet-wing/marshmallow-mile"], {
    tier: 3,
    time: null,
    score: null,
    runs: 0,
    at: now,
    verified: false,
  });
  assert.equal(s.medals["sunbreak-surf/first-swell"], undefined);
  assert.equal(
    migrate(hostile[2]).medals["fleece-speed/first-light"],
    undefined,
    "an impossible medal is no medal",
  );
});

test("side keys carry the radio, solo mode and the Aureus look", () => {
  const look = {
    sky: "aurora",
    weather: "snow",
    garden: "trees",
    landmark: "temple",
    arch: "ice",
  };
  const s = migrate(fixture("fresh"), {
    radio: { station: 2, volume: 20, muted: true },
    solo: true,
    cloudspire: [
      {
        sky: "cosmic",
        weather: "clear",
        garden: "none",
        landmark: "none",
        arch: "none",
      },
      look,
    ],
  });
  assert.deepEqual(s.settings.audio.music, {
    station: 2,
    volume: 20,
    muted: true,
  });
  assert.equal(s.settings.solo, true);
  assert.deepEqual(s.island.aureus, look);
  // As in the old game, one bad entry discards the whole history.
  for (const cloudspire of [
    [{ sky: "lava" }],
    [look, { ...look, sky: "lava" }],
    [{ ...look, extra: 1 }],
    [look, null],
    [],
    "aurora",
  ])
    assert.equal(migrate(fixture("fresh"), { cloudspire }).island.aureus, null);
});

test("opening storage migrates once and leaves the old save in place", () => {
  const old = JSON.stringify(fixture("veteran"));
  const storage = memory({
    [OLD_KEY]: old,
    odysseySolo: "1",
    odysseyRadio: '{"station":1,"volume":40,"muted":false}',
  });
  const first = openSave(storage, { now });
  assert.equal(first.kind, "migrated");
  assert.equal(first.save.rev, 1);
  assert.equal(first.save.wool.local, 1_360_000);
  assert.equal(first.save.settings.solo, true);
  assert.equal(first.save.settings.audio.music.volume, 40);
  assert.equal(
    storage.data.get(OLD_KEY),
    old,
    "rollback still finds the old game",
  );
  // Spend in the new game, then reopen: the old credits are not paid again.
  assert.ok(spendLocal(first.save, 360_000));
  assert.ok(first.write(now + 1000));
  const second = openSave(storage, { now: now + 2000 });
  assert.equal(second.kind, "current");
  assert.equal(second.save.wool.local, 1_000_000);
  assert.equal(second.save.rev, 2);
  assert.equal(second.save.id, first.save.id);
  assert.equal(second.save.updated, now + 1000);
});

test("opening empty storage starts a new game and writes nothing until asked", () => {
  const storage = memory();
  const h = openSave(storage, { now });
  assert.equal(h.kind, "new");
  assert.equal(storage.data.size, 0);
  assert.ok(h.write(now));
  assert.equal(JSON.parse(storage.data.get(KEY)).rev, 1);
  // An old key that is not a save is ignored.
  assert.equal(openSave(memory({ [OLD_KEY]: "{}" }), { now }).kind, "new");
  assert.equal(
    openSave(memory({ [OLD_KEY]: "not json" }), { now }).kind,
    "new",
  );
});

test("an unreadable save is set aside, not lost", () => {
  const storage = memory({
    [KEY]: '{"schema":2,"wool":',
    [OLD_KEY]: JSON.stringify(fixture("broke")),
  });
  const h = openSave(storage, { now });
  assert.equal(h.kind, "migrated");
  assert.equal(storage.data.get(RESCUE_KEY), '{"schema":2,"wool":');
  assert.equal(h.save.wool.local, 0);
  const alone = memory({ [KEY]: "[1,2,3]" });
  assert.equal(openSave(alone, { now }).kind, "replaced");
  assert.equal(alone.data.get(RESCUE_KEY), "[1,2,3]");
});

test("a save from a newer game is shown but never overwritten", () => {
  const newer = JSON.stringify({
    schema: 3,
    wool: { local: 777 },
    pilot: { sheep: "party" },
    future: { x: 1 },
  });
  const storage = memory({
    [KEY]: newer,
    [OLD_KEY]: JSON.stringify(fixture("veteran")),
  });
  const h = openSave(storage, { now });
  assert.equal(h.kind, "newer");
  assert.equal(h.writable, false);
  assert.equal(h.save.wool.local, 777);
  assert.equal(h.write(now), false);
  assert.equal(storage.data.get(KEY), newer);
  assert.equal(upgrade(JSON.parse(newer), { now }), null);
});

test("a second tab never overwrites a later save", () => {
  const storage = memory();
  const first = openSave(storage, { now });
  assert.ok(first.write(now));
  const second = openSave(storage, { now });
  assert.equal(second.save.id, first.save.id);
  // The first tab earns and saves; the second still holds the older game.
  earnLocal(first.save, 5_000);
  assert.ok(first.write(now + 1));
  earnLocal(second.save, 1_000);
  assert.equal(second.write(now + 2), false);
  assert.equal(second.stale, true);
  assert.equal(second.durable, true);
  assert.equal(JSON.parse(storage.data.get(KEY)).wool.local, 5_000);
  assert.equal(second.write(now + 3), false, "a stale copy stays read-only");
  // Reopening picks up the stored game, and the first tab carries on.
  const again = openSave(storage, { now: now + 4 });
  assert.equal(again.save.wool.local, 5_000);
  assert.ok(again.write(now + 5));
  assert.equal(first.write(now + 6), false, "now the first tab is the old one");

  // A different game restored in another tab is not overwritten either.
  const other = memory();
  const mine = openSave(other, { now });
  assert.ok(mine.write(now));
  const restored = { ...mine.save, id: "s-0123456789abcdef", rev: 0 };
  other.data.set(KEY, JSON.stringify(restored));
  assert.equal(mine.write(now + 1), false);
  assert.equal(JSON.parse(other.data.get(KEY)).id, "s-0123456789abcdef");

  // Nor is a save written by a newer build while this tab was open.
  const upgraded = memory();
  const old = openSave(upgraded, { now });
  assert.ok(old.write(now));
  upgraded.data.set(KEY, JSON.stringify({ ...old.save, schema: 3 }));
  assert.equal(old.write(now + 1), false);
  assert.equal(JSON.parse(upgraded.data.get(KEY)).schema, 3);
});

test("blocked storage keeps the game running for this visit", () => {
  const blocked = {
    getItem() {
      throw Error("denied");
    },
    setItem() {
      throw Error("denied");
    },
  };
  const h = openSave(blocked, { now });
  assert.equal(h.kind, "new");
  assert.equal(h.write(now), false);
  assert.equal(h.durable, false);
  assert.equal(h.save.rev, 0);
  // A full disk during migration still leaves the old save alone.
  const old = JSON.stringify(fixture("veteran"));
  const full = {
    getItem: (k) => (k === OLD_KEY ? old : null),
    setItem() {
      throw Error("quota");
    },
  };
  const m = openSave(full, { now });
  assert.equal(m.kind, "migrated");
  assert.equal(m.durable, false);
  assert.equal(m.save.wool.local, 1_360_000);
});

test("any stored object upgrades through one function", () => {
  assert.equal(inspect(null), "empty");
  assert.equal(inspect(fixture("backup")), "odyssey");
  assert.equal(inspect({ schema: 2 }), "current");
  assert.equal(inspect({ schema: 9 }), "newer");
  assert.equal(inspect({ hello: 1 }), "unreadable");
  assert.equal(upgrade(fixture("backup"), { now }).wool.local, 318_000);
  assert.equal(
    upgrade({ schema: 2, wool: { local: 5 } }, { now }).wool.local,
    5,
  );
  assert.equal(upgrade(undefined, { now }).origin.from, "new");
  // Migrating twice from the same old save gives the same game.
  const a = upgrade(fixture("veteran"), { now, random: () => 0.5 });
  const b = upgrade(fixture("veteran"), { now, random: () => 0.5 });
  assert.deepEqual(a, b);
});
