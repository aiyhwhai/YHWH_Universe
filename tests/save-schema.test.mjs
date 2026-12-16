// Save schema v2 (B1): one versioned save for island, rocket, garage, Wool,
// medals and settings that survives any input.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SCHEMA,
  STARTER_WOOL,
  limits,
  normalise,
  freshSave,
  recordRun,
  earnLocal,
  spendLocal,
  gameTier,
  serialise,
  woolBalance,
  medalKey,
} from "../src/save/schema.js";
import { districts, games } from "../src/save/catalog.js";

const now = 1_800_000_000_000;
const seeded = () => {
  let n = 7;
  return () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
};
const fresh = () => freshSave({ now, random: seeded() });

test("a new save holds every section at its starting value", () => {
  const s = fresh();
  assert.equal(s.schema, SCHEMA);
  assert.match(s.id, /^s-[a-f0-9]{16}$/);
  assert.deepEqual(Object.keys(s), [
    "schema",
    "id",
    "rev",
    "created",
    "updated",
    "origin",
    "pilot",
    "island",
    "rocket",
    "garage",
    "kit",
    "wool",
    "medals",
    "progress",
    "flags",
    "settings",
  ]);
  assert.deepEqual(s.origin, { from: "new", at: now });
  assert.equal(s.pilot.sheep, "god");
  assert.deepEqual(s.island, { stage: 0, owned: {}, pieces: [], aureus: null });
  assert.deepEqual(s.rocket.fitted, {
    hull: "starter",
    wings: "starter",
    engine: "starter",
    trail: "strawberry",
  });
  assert.deepEqual(Object.keys(s.garage.vehicles), ["merino", "skip"]);
  assert.deepEqual(s.garage.active, { street: "merino", orbit: "skip" });
  assert.deepEqual(s.kit, { gear: {}, worn: {} });
  assert.deepEqual(s.wool, { local: STARTER_WOOL, server: null, pending: [] });
  assert.deepEqual(s.medals, {});
  assert.equal(s.settings.language, null);
});

test("five districts of three games each", () => {
  assert.deepEqual(Object.keys(districts), [
    "speed",
    "sport",
    "sky",
    "story",
    "moonpool",
  ]);
  // Fifteen district games, and Lowfold at ground level, which has no district.
  assert.equal(Object.values(districts).flat().length, 15);
  assert.deepEqual(games.slice(15), ["lowfold"]);
  assert.equal(new Set(games).size, 16);
});

test("normalising a valid save changes nothing", () => {
  const s = fresh();
  s.pilot = {
    ...s.pilot,
    flock: ["quartz", "nova"],
    sheep: "nova",
    buddy: "astro",
    wardrobe: ["helmet/space-helmet", "suit/racing-stripes"],
    outfit: { ...s.pilot.outfit, helmet: "space-helmet" },
  };
  s.island = {
    stage: 3,
    owned: { "palm-tree": 2, fountain: 1 },
    pieces: [
      { id: 1, piece: "palm-tree", x: 1.25, y: 0, z: -3.5, rot: 90 },
      { id: 2, piece: "palm-tree", x: -8, y: 0.5, z: 2, rot: 0 },
      { id: 5, piece: "fountain", x: 0, y: 0, z: 0, rot: 359 },
    ],
    aureus: {
      sky: "aurora",
      weather: "snow",
      garden: "trees",
      landmark: "temple",
      arch: "ice",
    },
  };
  s.rocket = {
    fitted: {
      hull: "starter",
      wings: "delta",
      engine: "starter",
      trail: "mint",
    },
    owned: ["wings/delta"],
    paint: "#ff359a",
  };
  s.garage.vehicles.curl = {
    ...s.garage.vehicles.merino,
    rank: [3, 0, 1, 0, 0, 2],
    paint: "#101010",
  };
  s.garage.active.street = "curl";
  s.wool = {
    local: 12,
    server: { balance: 5400, revision: 17, at: now },
    pending: [
      {
        id: "c-00000001",
        kind: "medal",
        ref: "comet-wing/solar-tempest",
        amount: 40,
        at: now,
      },
    ],
  };
  s.medals["comet-wing/solar-tempest"] = {
    tier: 2,
    time: 61234,
    score: null,
    runs: 4,
    at: now,
    verified: true,
  };
  s.progress["lyras-lantern"] = {
    chapters: [
      { won: true, keys: [1, 2, 3] },
      { won: false, keys: [2] },
      { won: false, keys: [] },
      { won: false, keys: [] },
    ],
  };
  s.progress.snooker = { highBreak: 47 };
  s.flags = ["intro-seen", "sign-in-prompt-shown"];
  s.settings.language = "pt-PT";
  s.settings.keys = { jump: "KeyK" };
  s.rev = 41;
  assert.deepEqual(normalise(structuredClone(s), { now: now + 5 }), s);
});

test("anything at all becomes a valid save without throwing", () => {
  const junk = [
    null,
    undefined,
    0,
    "save",
    [],
    [1, 2],
    true,
    NaN,
    { schema: 2 },
    { schema: "2" },
    {
      schema: 2,
      pilot: 7,
      island: "x",
      rocket: [],
      garage: null,
      wool: "lots",
      medals: [1],
      progress: 4,
      flags: {},
      settings: [],
      legacy: 3,
    },
  ];
  for (const v of junk) {
    const s = normalise(v, { now, random: seeded() });
    assert.equal(s.schema, SCHEMA);
    assert.deepEqual(
      normalise(structuredClone(s), { now }),
      s,
      "normalise is stable",
    );
    assert.ok(serialise(s));
  }
});

test("a damaged v2 save never invents Wool", () => {
  const repaired = (local) =>
    normalise({ schema: 2, wool: { local } }, { now }).wool.local;
  for (const local of [-1, "900", null, NaN, [5], { n: 5 }, true, -Infinity])
    assert.equal(repaired(local), 0);
  // A repair can only lower a balance: fractions round down, and nothing
  // passes the limit.
  assert.equal(repaired(1.9), 1);
  assert.equal(repaired(limits.wool), limits.wool);
  assert.equal(repaired(limits.wool + 1), limits.wool);
  assert.equal(repaired(2 ** 60), limits.wool);
  assert.equal(repaired(Infinity), limits.wool);
  assert.equal(normalise({ schema: 2 }, { now }).wool.local, 0);
  assert.equal(
    normalise({ schema: 2, wool: { local: 0 } }, { now }).wool.local,
    0,
  );
});

test("guests earn and spend local Wool in whole amounts they can afford", () => {
  const s = fresh();
  assert.equal(s.wool.local, STARTER_WOOL);
  assert.ok(earnLocal(s, 10_000));
  assert.ok(spendLocal(s, 2_500));
  assert.equal(s.wool.local, STARTER_WOOL + 7_500);
  for (const bad of [-1, 0.5, NaN, "100", null, Infinity, limits.wool + 1]) {
    assert.equal(earnLocal(s, bad), false);
    assert.equal(spendLocal(s, bad), false);
  }
  assert.equal(spendLocal(s, s.wool.local + 1), false, "no overdraft");
  assert.equal(s.wool.local, STARTER_WOOL + 7_500);
  // Earning at the limit stays at the limit and stays a valid save.
  s.wool.local = limits.wool - 10;
  assert.ok(earnLocal(s, 1_000_000));
  assert.equal(s.wool.local, limits.wool);
  assert.deepEqual(normalise(structuredClone(s), { now }), s);
  // The server copy is never touched by local play.
  s.wool.server = { balance: 9, revision: 1, at: now };
  assert.ok(spendLocal(s, 5));
  assert.equal(s.wool.server.balance, 9);
});

test("the best tier in a game looks across its events", () => {
  const s = fresh();
  assert.equal(gameTier(s, "sky-mail"), 0);
  recordRun(s, "sky-mail/delivery-round", { tier: 1 }, now);
  recordRun(s, "sky-mail/night-round", { tier: 3 }, now);
  recordRun(s, "comet-wing/solar-tempest", { tier: 2 }, now);
  assert.equal(gameTier(s, "sky-mail"), 3);
  assert.equal(gameTier(s, "comet-wing"), 2);
  assert.equal(gameTier(s, "comet"), 0, "a shorter name never matches");
});

test("the server balance is a display copy and is shown when present", () => {
  const s = fresh();
  s.wool.local = 80;
  assert.equal(woolBalance(s), 80);
  s.wool.server = { balance: 2500, revision: 3, at: now };
  assert.equal(woolBalance(normalise(s, { now })), 2500);
  assert.equal(
    normalise({ schema: 2, wool: { server: { balance: -4 } } }, { now }).wool
      .server,
    null,
  );
});

test("pending rewards keep unique ids and a bounded queue", () => {
  const claim = (i) => ({
    id: "c-" + String(i).padStart(8, "0"),
    kind: "medal",
    ref: "sky-mail/delivery-round",
    amount: 10,
    at: now,
  });
  const pending = [
    claim(1),
    claim(1),
    { id: "x" },
    { ...claim(2), amount: -5 },
    { ...claim(3), kind: "Bad Kind" },
    ...Array.from({ length: 300 }, (_, i) => claim(10 + i)),
  ];
  const out = normalise({ schema: 2, wool: { pending } }, { now }).wool.pending;
  assert.equal(out.length, limits.pending);
  assert.equal(new Set(out.map((c) => c.id)).size, limits.pending);
  assert.equal(out.at(-1).id, "c-00000309");
});

test("island pieces must be owned, unique and inside the island", () => {
  const { island } = normalise(
    {
      schema: 2,
      island: {
        stage: 99,
        owned: { bench: 1, "Bad Key": 3, lamp: 0, tree: 2 },
        pieces: [
          { id: 1, piece: "bench", x: 9999, y: -9999, z: 1.23456, rot: 720 },
          { id: 2, piece: "bench", x: 0, y: 0, z: 0, rot: 0 },
          { id: 1, piece: "tree", x: 0, y: 0, z: 0, rot: 0 },
          { id: 3, piece: "statue", x: 0, y: 0, z: 0, rot: 0 },
          { id: 4, piece: "tree", x: "a", y: NaN, z: null, rot: 45 },
          null,
        ],
        aureus: { sky: "aurora" },
      },
    },
    { now },
  );
  assert.equal(island.stage, 0);
  assert.deepEqual(island.owned, { bench: 1, tree: 2 });
  assert.deepEqual(island.pieces, [
    { id: 1, piece: "bench", x: 500, y: -200, z: 1.23, rot: 0 },
    { id: 4, piece: "tree", x: 0, y: 0, z: 0, rot: 45 },
  ]);
  assert.equal(island.aureus, null);
  const many = Array.from({ length: 600 }, (_, i) => ({
    id: i + 1,
    piece: "tree",
    x: i,
    y: 0,
    z: 0,
    rot: 0,
  }));
  assert.equal(
    normalise(
      { schema: 2, island: { owned: { tree: 999 }, pieces: many } },
      { now },
    ).island.pieces.length,
    limits.pieces,
  );
});

test("names that every object inherits are never accepted as IDs", () => {
  const s = normalise(
    {
      schema: 2,
      island: {
        owned: { constructor: 2, bench: 1 },
        pieces: [
          { id: 1, piece: "constructor", x: 0, y: 0, z: 0, rot: 0 },
          { id: 2, piece: "bench", x: 0, y: 0, z: 0, rot: 0 },
        ],
      },
      flags: ["constructor", "intro-seen"],
      constructor: { a: 1 },
      toString: "x",
      hasOwnProperty: 1,
    },
    { now },
  );
  assert.deepEqual(s.island.owned, { bench: 1 });
  assert.deepEqual(
    s.island.pieces.map((p) => p.piece),
    ["bench"],
  );
  assert.deepEqual(s.flags, ["intro-seen"]);
  assert.equal(Object.hasOwn(s, "constructor"), false);
  assert.equal(Object.hasOwn(s, "toString"), false);
  assert.equal(Object.hasOwn(s, "hasOwnProperty"), false);
  // A piece that is not owned cannot be placed, whatever it is called.
  const unowned = normalise(
    {
      schema: 2,
      island: {
        owned: {},
        pieces: [{ id: 1, piece: "constructor", x: 0, y: 0, z: 0, rot: 0 }],
      },
    },
    { now },
  );
  assert.deepEqual(unowned.island.pieces, []);
});

test("only owned sheep, outfits, vehicles and rocket parts can be selected", () => {
  const s = normalise(
    {
      schema: 2,
      pilot: {
        sheep: "nova",
        buddy: "god",
        flock: ["bonbon", "dragon"],
        wardrobe: ["helmet/visor", "helmet/visor", "hat/top", "suit/Bad", 7],
        outfit: { helmet: "visor", suit: "tuxedo", wool: 5, face: "visor" },
      },
      rocket: {
        fitted: { hull: "golden", wings: "delta", trail: "rainbow" },
        owned: ["wings/delta", "cup/holder", "hull/Bad Key"],
      },
      garage: {
        vehicles: { crown: { rank: [9, 1] }, tank: {} },
        active: { street: "sol", orbit: "crown" },
      },
    },
    { now },
  );
  assert.equal(s.pilot.sheep, "god");
  assert.equal(s.pilot.buddy, null);
  assert.deepEqual(s.pilot.flock, ["bonbon"]);
  assert.deepEqual(s.pilot.wardrobe, ["helmet/visor"]);
  assert.deepEqual(s.pilot.outfit, {
    wool: null,
    face: null,
    helmet: "visor",
    suit: null,
  });
  assert.deepEqual(s.rocket.fitted, {
    hull: "starter",
    wings: "delta",
    engine: "starter",
    trail: "strawberry",
  });
  assert.deepEqual(s.rocket.owned, ["wings/delta"]);
  assert.deepEqual(Object.keys(s.garage.vehicles), ["merino", "crown", "skip"]);
  assert.deepEqual(s.garage.vehicles.crown.rank, [0, 1, 0, 0, 0, 0]);
  assert.deepEqual(s.garage.active, { street: "merino", orbit: "skip" });
});

test("junk entries cannot crowd out real ones", () => {
  const junk = Object.fromEntries(
    Array.from({ length: 5000 }, (_, i) => ["Junk " + i, { tier: 3 }]),
  );
  const s = normalise(
    {
      schema: 2,
      medals: { ...junk, "sky-mail/delivery-round": { tier: 2 } },
      island: { owned: { ...junk, bench: 1 } },
      settings: { keys: { ...junk, jump: "KeyK" } },
      legacy: { odyssey: { done: [] }, converted: { ...junk, credits: 5 } },
    },
    { now },
  );
  assert.deepEqual(Object.keys(s.medals), ["sky-mail/delivery-round"]);
  assert.deepEqual(s.island.owned, { bench: 1 });
  assert.deepEqual(s.settings.keys, { jump: "KeyK" });
  assert.deepEqual(s.legacy.converted, { credits: 5 });
  // Legacy is kept only when it really holds an old save.
  for (const legacy of [[], {}, { odyssey: [] }, { odyssey: "x" }, 3])
    assert.equal("legacy" in normalise({ schema: 2, legacy }, { now }), false);
});

test("medals are keyed by game and event, and a medal is never verified by default", () => {
  assert.ok(medalKey("snooker/century-break"));
  for (const bad of [
    "snooker",
    "pinball/level-1",
    "snooker/a/b",
    "snooker/Bad",
    4,
    null,
  ])
    assert.equal(medalKey(bad), false);
  const { medals } = normalise(
    {
      schema: 2,
      medals: {
        "snooker/first-frame": {
          tier: 7,
          time: -1,
          score: 147,
          runs: 2,
          verified: "yes",
        },
        "pinball/x": { tier: 3 },
        "sky-mail/delivery-round": { tier: 3, verified: true },
      },
    },
    { now },
  );
  assert.deepEqual(medals, {
    "snooker/first-frame": {
      tier: 0,
      time: null,
      score: 147,
      runs: 2,
      at: 0,
      verified: false,
    },
    "sky-mail/delivery-round": {
      tier: 3,
      time: null,
      score: null,
      runs: 0,
      at: 0,
      verified: true,
    },
  });
});

test("recording runs keeps the best time, best score and highest medal", () => {
  const s = fresh();
  const id = "fleece-speed/first-light";
  assert.deepEqual(recordRun(s, id, { tier: 1, time: 50_000 }, now), {
    raised: true,
    tier: 1,
    best: true,
  });
  s.medals[id].verified = true;
  assert.deepEqual(recordRun(s, id, { tier: 0, time: 61_000 }, now + 1), {
    raised: false,
    tier: 1,
    best: false,
  });
  assert.equal(
    s.medals[id].verified,
    true,
    "a slower run leaves the confirmed medal alone",
  );
  assert.deepEqual(
    recordRun(s, id, { tier: 3, time: 44_000, score: 900 }, now + 2),
    { raised: true, tier: 3, best: true },
  );
  assert.deepEqual(s.medals[id], {
    tier: 3,
    time: 44_000,
    score: 900,
    runs: 3,
    at: now + 2,
    verified: false,
  });
  assert.equal(recordRun(s, "pinball/x", { tier: 3 }), null);
  assert.deepEqual(normalise(structuredClone(s), { now }), s);
});

test("sections from a later build of schema 2 survive a rollback", () => {
  const s = normalise(
    {
      schema: 2,
      flock: { friends: ["F-1234"] },
      goals: [1, 2],
      __proto__: { hack: 1 },
      "bad key": 1,
      constructor: undefined,
    },
    { now },
  );
  assert.deepEqual(s.flock, { friends: ["F-1234"] });
  assert.deepEqual(s.goals, [1, 2]);
  assert.equal("bad key" in s, false);
  assert.equal(Object.getPrototypeOf(s), Object.prototype);
});

test("an oversized save is refused instead of being cut short", () => {
  const s = fresh();
  assert.ok(serialise(s).length < 2048, "a new save is small");
  s.padding = "x".repeat(limits.bytes);
  assert.equal(serialise(s), null);
  const full = normalise(
    {
      schema: 2,
      island: {
        owned: { "a-very-long-piece-name-for-the-builder": 999 },
        pieces: Array.from({ length: 400 }, (_, i) => ({
          id: 1e8 + i,
          piece: "a-very-long-piece-name-for-the-builder",
          x: -499.99,
          y: -199.99,
          z: -499.99,
          rot: 359,
        })),
      },
    },
    { now },
  );
  assert.ok(serialise(full), "a full island fits the budget");
});
