// Live heats (G6): the server holds the start, every checkpoint and the
// finish order on its own clock.
import test from "node:test";
import assert from "node:assert/strict";
import { server } from "./testing/pilot.mjs";
import { heatLimits, standings } from "./worker/heats.js";

const NOON = Date.UTC(2026, 11, 16, 12);

async function heat(s, host, checkpoints = 3, event = "ring-rally/gate-1") {
  const made = (await host.as("heat-create", { event, checkpoints })).body;
  assert.match(made.code, /^[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  return made;
}

test("a heat starts on the server's countdown and times every checkpoint on its clock", async () => {
  const s = server();
  s.at(NOON);
  const [ann, ben, cat] = [
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
  ];
  const h = await heat(s, ann);
  assert.equal(
    (await ben.as("heat-state", { heat: h.heat })).status,
    404,
    "not in it yet",
  );
  assert.deepEqual((await ben.as("heat-join", { code: h.code })).body, {
    heat: h.heat,
  });
  await cat.as("heat-join", { code: h.code });
  assert.equal(
    (await ben.as("heat-start", { heat: h.heat })).status,
    403,
    "the host starts",
  );
  const started = (await ann.as("heat-start", { heat: h.heat })).body;
  assert.equal(started.starts, NOON + heatLimits.countdown);
  assert.equal(
    started.now,
    NOON,
    "the server's clock, to line up the countdown",
  );
  assert.equal(started.code, null, "no more joining once started");
  const late = await s.signIn();
  assert.equal((await late.as("heat-join", { code: h.code })).status, 404);

  const pass = (p, cp) => p.as("heat-pass", { heat: h.heat, cp });
  assert.equal((await pass(ben, 1)).body.error, "not-started", "no jump start");
  const T = started.starts;
  s.at(T + 2000);
  await pass(ben, 1);
  s.at(T + 2100);
  await pass(ann, 1);
  assert.equal(
    (await pass(ann, 3)).body.error,
    "order",
    "checkpoints in order",
  );
  s.at(T + 2150);
  assert.equal(
    (await pass(ann, 2)).body.error,
    "refused",
    "faster than anyone can fly",
  );
  s.at(T + 4000);
  await pass(ann, 2);
  // A retry after a lost reply is answered, not counted twice.
  const again = (await pass(ann, 2)).body;
  assert.equal(again.racers.find((r) => r.pilot === ann.pilot).cp, 2);
  s.at(T + 5000);
  await pass(ben, 2);
  s.at(T + 6000);
  let view = (await pass(ann, 3)).body;
  assert.equal(view.racers[0].pilot, ann.pilot);
  assert.equal(view.racers[0].finish, 6000);
  s.at(T + 6500);
  view = (await pass(ben, 3)).body;
  assert.deepEqual(
    view.racers.map((r) => [r.pilot, r.place, r.finish]),
    [
      [ann.pilot, 1, 6000],
      [ben.pilot, 2, 6500],
      [cat.pilot, 3, null],
    ],
  );
  assert.equal(view.over, false, "cat is still out there");
  // Cat never moves: out after 30 seconds of silence, and the heat ends.
  s.at(T + heatLimits.silence + 1000);
  view = (await ann.as("heat-state", { heat: h.heat })).body;
  assert.equal(view.over, true);
  assert.equal(view.racers[2].out, true);
  assert.deepEqual(
    view.log.map((l) => [
      l.pilot === ann.pilot ? "ann" : "ben",
      l.cp,
      l.at - T,
    ]),
    [
      ["ben", 1, 2000],
      ["ann", 1, 2100],
      ["ann", 2, 4000],
      ["ben", 2, 5000],
      ["ann", 3, 6000],
      ["ben", 3, 6500],
    ],
    "the replayable log",
  );
  const rows = s.sql.prepare("SELECT COUNT(*) AS n FROM heat_log").get().n;
  assert.equal(rows, 6, "nothing counted twice");
  // After the end nothing more is accepted.
  assert.equal((await pass(cat, 1)).status, 409);
  s.at(null);
});

test("a heat cannot finish faster than any honest run, and leaving never hangs it", async () => {
  const s = server();
  s.at(NOON);
  const [ann, ben] = [await s.signIn(), await s.signIn()];
  const h = await heat(s, ann, 1);
  await ben.as("heat-join", { code: h.code });
  const T = (await ann.as("heat-start", { heat: h.heat })).body.starts;
  s.at(T + 1000);
  assert.equal(
    (await ann.as("heat-pass", { heat: h.heat, cp: 1 })).status,
    409,
    "a finish under the shortest possible time",
  );
  // Ben retires. A repeated start (a retry after a lost reply) changes
  // nothing and does not bring him back; a repeated join answers the same.
  await ben.as("heat-leave", { heat: h.heat });
  assert.equal((await ann.as("heat-start", { heat: h.heat })).body.starts, T);
  assert.deepEqual((await ben.as("heat-join", { code: h.code })).body, {
    heat: h.heat,
  });
  assert.equal(
    (await ann.as("heat-state", { heat: h.heat })).body.racers.find(
      (r) => r.pilot === ben.pilot,
    ).out,
    true,
  );
  s.at(T + 3500);
  const view = (await ann.as("heat-pass", { heat: h.heat, cp: 1 })).body;
  assert.equal(view.racers[0].finish, 3500);
  assert.equal(view.over, true, "the last racer in ends the heat");
  assert.equal(view.racers[1].out, true);
  s.at(null);
});

test("hosts can leave before the start, blocked pilots cannot share a heat, and heats are capped at twelve", async () => {
  const s = server();
  s.at(NOON);
  const [ann, ben, cat] = [
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
  ];
  assert.equal(
    (
      await ann.as("heat-create", {
        event: "snooker-practice/x",
        checkpoints: 2,
      })
    ).status,
    400,
  );
  assert.equal(
    (await ann.as("heat-create", { event: "nope/x", checkpoints: 2 })).status,
    400,
  );
  assert.equal(
    (await ann.as("heat-create", { event: "ring-rally/x", checkpoints: 65 }))
      .status,
    400,
  );
  const h = await heat(s, ann);
  s.at(NOON + 10);
  await ben.as("heat-join", { code: h.code });
  await cat.as("block", { pilot: ben.pilot });
  assert.equal((await cat.as("heat-join", { code: h.code })).status, 404);
  await ann.as("heat-leave", { heat: h.heat });
  const view = (await ben.as("heat-state", { heat: h.heat })).body;
  assert.equal(view.host, ben.pilot, "the next racer hosts");
  assert.equal(view.code, h.code);
  await ben.as("heat-leave", { heat: h.heat });
  assert.equal(
    s.sql.prepare("SELECT COUNT(*) AS n FROM heats").get().n,
    0,
    "an empty heat goes",
  );

  const h2 = await heat(s, ann);
  for (let i = 0; i < heatLimits.racers - 1; i++)
    assert.equal(
      (await (await s.signIn()).as("heat-join", { code: h2.code })).status,
      200,
    );
  assert.equal(
    (await (await s.signIn()).as("heat-join", { code: h2.code })).status,
    404,
  );
  s.at(null);
});

test("standings: finishers by time, then racers by checkpoint, then those out", () => {
  const heat = { starts: 0, ends: 100000 };
  const now = 40000;
  const rows = standings(
    heat,
    [
      { pilot: "e", cp: 3, last: 0, finish: null, at: 5000 },
      { pilot: "d", cp: 2, last: 39000, finish: null, at: 20000 },
      { pilot: "c", cp: 2, last: 38000, finish: null, at: 19000 },
      { pilot: "b", cp: 4, last: 30000, finish: 30000, at: 30000 },
      { pilot: "a", cp: 4, last: 25000, finish: 25000, at: 25000 },
    ],
    now,
  );
  assert.deepEqual(
    rows.map((r) => [r.pilot, r.place, r.out]),
    [
      ["a", 1, false],
      ["b", 2, false],
      ["c", 3, false],
      ["d", 4, false],
      ["e", 5, true],
    ],
  );
});
