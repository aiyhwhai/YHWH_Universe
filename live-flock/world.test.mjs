// Age rules, island visits and likes (G2), goals (F5) and seasonal cups (F6).
import test from "node:test";
import assert from "node:assert/strict";
import { server } from "./testing/pilot.mjs";
import { ageOf } from "./worker/age.js";
import { normalise } from "../src/save/schema.js";
import { dayOf } from "../src/save/economy.js";
import {
  goalsOfDay,
  goalOfWeek,
  cupGames,
  seasonOf,
  dailyGoals,
} from "../src/save/goals.js";

let n = 0;
const id = () => "op-" + String(++n).padStart(8, "0");
const NOON = Date.UTC(2026, 11, 16, 12);
const DAY = 864e5;

async function friends(s, a, b) {
  const code = (await b.as("me")).body.code;
  await a.as("friend-add", { code });
  await b.as("friend-accept", { pilot: a.pilot });
}
const finish = (p, ref, tier = 3) =>
  p.as("claim", {
    claims: [{ id: id(), kind: "finish", ref, result: { tier, time: 60000 } }],
  });

test("age is counted from the end of the birth month, never older than it can be", () => {
  const now = Date.UTC(2026, 11, 16);
  assert.equal(ageOf("2010-12", now), 15, "could be born on 31 December");
  assert.equal(ageOf("2010-11", now), 16);
  assert.equal(ageOf("2008-12", now), 17);
  assert.equal(ageOf("2008-11", now), 18);
  assert.equal(ageOf("1990-01", now), 36);
  assert.equal(ageOf(null, now), null);
  assert.equal(ageOf("1990-1", now), null);
});

test("age rules: undeclared pilots keep saves and Wool, social needs 16, a declaration is final", async () => {
  const s = server();
  s.at(NOON);
  const kid = await s.signIn(undefined, { birth: null });
  // Saves, Wool and rewards work as before; anything social asks first.
  assert.equal((await kid.as("wool")).status, 200);
  assert.equal((await kid.as("who")).status, 200);
  for (const op of ["me", "friends", "goals", "cups", "visit", "loom-rooms"])
    assert.equal(
      (await kid.as(op)).body.error,
      op === "goals" ? undefined : "age-required",
      op,
    );
  for (const birth of ["2030-01", "1990-13", "1899-12", "90-01", 199001])
    assert.equal((await kid.as("age", { birth })).status, 400, String(birth));
  assert.deepEqual((await kid.as("age", { birth: "2012-05" })).body, {
    age: "under-16",
  });
  // Under 16: export, deletion and sign-out only.
  for (const op of ["me", "wool", "claim", "save", "goals", "friends"])
    assert.deepEqual(
      [op, (await kid.as(op)).status, (await kid.as(op)).body.error],
      [op, 403, "age"],
    );
  assert.equal((await kid.as("export")).status, 200);
  // Trying another year changes nothing.
  assert.deepEqual((await kid.as("age", { birth: "1990-01" })).body, {
    age: "under-16",
    locked: true,
  });
  assert.equal((await kid.as("me")).status, 403);
  // Deleting the account and signing in again does not lift it either.
  await kid.as("delete", { confirm: "delete my account" });
  const again = await s.signIn(kid.pair, { birth: null });
  assert.notEqual(again.pilot, kid.pilot);
  assert.equal((await again.as("me")).body.error, "age");
  assert.deepEqual((await again.as("age", { birth: "1990-01" })).body, {
    age: "under-16",
    locked: true,
  });

  // Friends from before the rules: declaring under 16 hides the pilot from
  // visits, boards and friend codes.
  const pal = await s.signIn();
  const young = await s.signIn(undefined, { birth: null });
  for (const [a, b] of [
    [pal.pilot, young.pilot],
    [young.pilot, pal.pilot],
  ])
    s.sql
      .prepare(
        "INSERT INTO pilot_friends(owner,friend,state,at) VALUES(?,?,'friends',0)",
      )
      .run(a, b);
  await young.as("claim", {
    claims: [
      {
        id: "op-young-0001",
        kind: "finish",
        ref: "ring-rally/gate-1",
        result: { tier: 1, time: 90000 },
      },
    ],
  });
  await young.as("age", { birth: "2012-02" });
  assert.equal((await pal.as("visit", { pilot: young.pilot })).status, 404);
  assert(
    !(await pal.as("board", { ref: "ring-rally" })).body.entries.some(
      (e) => e.pilot === young.pilot,
    ),
  );
  assert.equal(
    (await pal.as("friends")).body.friends[0].away,
    true,
    "a friend under 16 shows as away",
  );

  const teen = await s.signIn(undefined, { birth: "2009-06" });
  assert.equal((await teen.as("me")).status, 200, "16 and over plays socially");
  assert.equal((await teen.as("loom-rooms")).status, 200);
  for (const op of ["buy-quote", "buy-confirm", "loom-pin"])
    assert.deepEqual(
      [op, (await teen.as(op)).body.error],
      [op, "adult"],
      "purchases and licence features are for adults",
    );
  const adult = await s.signIn();
  assert.equal((await adult.as("age", { birth: "2012-01" })).body.locked, true);
  assert.notEqual((await adult.as("buy-quote")).body.error, "adult");
  s.at(null);
});

test("G2: friends visit an island and see only what the server holds", async () => {
  const s = server();
  s.at(NOON);
  const ann = await s.signIn(),
    ben = await s.signIn(),
    cat = await s.signIn();
  await friends(s, ann, ben);

  // Ann's cloud save places three lamps and one bench; the server knows of
  // two lamps only, and nothing about the bench or the Crown.
  const save = normalise({}, { now: NOON });
  save.island.stage = 3;
  save.island.owned = { lamp: 3, bench: 1 };
  save.island.pieces = [1, 2, 3, 4].map((n) => ({
    id: n,
    piece: n === 4 ? "bench" : "lamp",
    x: n,
    y: 0,
    z: 0,
    rot: 0,
  }));
  save.garage.vehicles.crown = save.garage.vehicles.merino;
  s.sql
    .prepare(
      "INSERT INTO pilot_saves(pilot,save,version,rev,body,updated) VALUES(?,?,1,1,?,?)",
    )
    .run(ann.pilot, "s-1", JSON.stringify(save), NOON);
  s.sql
    .prepare(
      "INSERT INTO wool_items(pilot,item,count,source,at) VALUES(?,'piece/lamp',2,'bought',?)",
    )
    .run(ann.pilot, NOON);
  await finish(ann, "ring-rally/gate-1", 2);
  await finish(ann, "sky-mail/route-1", 0);

  assert.deepEqual((await ben.as("like", { pilot: ann.pilot })).body, {
    error: "visit-first",
  });
  assert.equal((await cat.as("like", { pilot: ann.pilot })).status, 404);
  const visit = (await ben.as("visit", { pilot: ann.pilot })).body;
  assert.equal(visit.stage, 3);
  assert.equal(visit.hidden, 2, "the third lamp and the bench");
  assert.deepEqual(
    visit.pieces.map((p) => p.piece),
    ["lamp", "lamp"],
    "only pieces the server records, as many as it records",
  );
  assert.deepEqual(visit.vehicles.sort(), ["merino", "skip"]);
  assert.deepEqual(
    visit.shelf.map((m) => [m.medal, m.tier]),
    [["ring-rally/gate-1", 2]],
    "verified medals only, no empty ones",
  );
  assert.equal(visit.aureus, null);
  assert.deepEqual([visit.likes, visit.liked], [0, false]);

  assert.deepEqual((await ben.as("like", { pilot: ann.pilot })).body, {
    likes: 1,
    liked: true,
  });
  assert.equal(
    (await ben.as("like", { pilot: ann.pilot })).body.likes,
    1,
    "one like a day",
  );
  await ben.as("visit", { pilot: ann.pilot });
  let stats = (await ann.as("island-stats")).body;
  assert.deepEqual(
    [stats.visits, stats.likes, stats.today, stats.likesToday],
    [1, 1, 1, 1],
    "a second visit the same day counts once",
  );
  assert.equal(stats.recent[0].visitor, ben.pilot);

  // A new day: another visit, another like.
  s.at(NOON + DAY);
  const ben2 = await s.signIn(ben.pair);
  const ann2 = await s.signIn(ann.pair);
  await ben2.as("visit", { pilot: ann.pilot });
  assert.equal((await ben2.as("like", { pilot: ann.pilot })).body.likes, 2);
  stats = (await ann2.as("island-stats")).body;
  assert.deepEqual([stats.visits, stats.likes, stats.today], [2, 2, 1]);

  // Strangers, blocked friends and opted-out owners all look like nobody.
  const cat2 = await s.signIn(cat.pair);
  assert.equal((await cat2.as("visit", { pilot: ann.pilot })).status, 404);
  assert.equal((await ann2.as("visit", { pilot: ann.pilot })).status, 400);
  assert.equal((await ben2.as("visit", { pilot: "nobody" })).status, 400);
  await ann2.as("social", { on: false });
  assert.equal((await ben2.as("visit", { pilot: ann.pilot })).status, 404);
  await ann2.as("social", { on: true });
  await friends(s, ann2, ben2);
  assert.equal((await ben2.as("visit", { pilot: ann.pilot })).status, 200);
  await ann2.as("block", { pilot: ben.pilot });
  assert.equal((await ben2.as("visit", { pilot: ann.pilot })).status, 404);
  assert.equal((await ben2.as("like", { pilot: ann.pilot })).status, 404);
  s.at(null);
});

test("F5: the server sets three goals a day and one a week, and shows progress from its own records", async () => {
  // The same day always gives the same three goals, each of a different kind.
  for (let day = 20000; day < 20400; day++) {
    const goals = goalsOfDay(day);
    assert.equal(new Set(goals).size, 3);
    assert(goals.every((g) => g in dailyGoals));
    assert.deepEqual(goalsOfDay(day), goals);
  }
  const seen = new Set();
  for (let w = 0; w < 200; w++) seen.add(goalOfWeek(w));
  assert.equal(seen.size, 4, "every weekly goal comes up");

  const s = server();
  s.at(NOON);
  const p = await s.signIn();
  let board = (await p.as("goals")).body;
  assert.equal(board.day, dayOf(NOON));
  assert.deepEqual(
    board.daily.map((g) => g.id),
    goalsOfDay(dayOf(NOON)),
  );
  assert(board.daily.every((g) => g.progress === 0 && !g.done && !g.claimed));
  assert.equal(board.resets, (dayOf(NOON) + 1) * DAY);
  assert(board.weekResets > NOON && board.weekResets <= NOON + 7 * DAY);

  // Practice counts for nothing; real finishes do.
  await finish(p, "snooker-practice/drill-1");
  board = (await p.as("goals")).body;
  assert(board.daily.every((g) => g.progress === 0));
  for (const ref of [
    "fleece-speed/sprint",
    "cloud-court/rally",
    "comet-wing/loop",
    "lyras-lantern/glow",
    "snooker/frame",
  ])
    await finish(p, ref);
  board = (await p.as("goals")).body;
  assert(
    board.daily.every((g) => g.done),
    "a gold tour meets any day",
  );
  const goal = board.daily[0].id;
  await p.as("claim", { claims: [{ id: id(), kind: "daily", ref: goal }] });
  board = (await p.as("goals")).body;
  assert.equal(board.daily[0].claimed, true);
  assert.equal(board.daily[1].claimed, false);
  s.at(null);
});

test("F6: each season names a cup game per district and keeps the best medal in it as a badge", async () => {
  const season = seasonOf(NOON);
  const games = cupGames(season);
  assert.deepEqual(Object.keys(games), [
    "speed",
    "sport",
    "sky",
    "story",
    "moonpool",
  ]);
  for (let k = 0; k < 6; k++)
    assert.notEqual(cupGames(k).moonpool, "snooker-practice");
  assert.notDeepEqual(cupGames(season + 1), games, "the cups rotate");

  const s = server();
  s.at(NOON);
  const ann = await s.signIn(),
    ben = await s.signIn();
  await friends(s, ann, ben);
  const before = (await ann.as("wool")).body.balance;
  let r = (await finish(ann, games.speed + "/one", 1)).body.results[0];
  assert.equal(r.cup, "speed");
  await finish(ann, games.speed + "/two", 3);
  await finish(ann, games.speed + "/one", 2);
  r = (
    await finish(
      ann,
      games.speed === "ring-rally" ? "fleece-speed/x" : "ring-rally/x",
    )
  ).body.results[0];
  assert.equal(r.cup, undefined, "only the season's cup game counts");
  await finish(ann, games.sky + "/one", 0);

  const cups = (await ann.as("cups")).body;
  assert.equal(cups.season, season);
  assert.deepEqual(cups.games, games);
  assert.deepEqual(cups.mine, [
    { district: "speed", event: games.speed + "/two", tier: 3 },
  ]);
  assert.deepEqual([cups.cups, cups.gold], [1, 1]);
  assert(cups.ends > NOON);
  assert.deepEqual(
    (await ben.as("cups")).body.friends,
    [{ pilot: ann.pilot, district: "speed", tier: 3 }],
    "friends see each other's cups",
  );
  // Cups are badges: the Wool came from the finishes alone.
  const after = (await ann.as("wool")).body.balance;
  const paid = s.sql
    .prepare(
      "SELECT COALESCE(SUM(amount),0) AS w FROM wool_ledger WHERE pilot=? AND op NOT LIKE 'op-%' AND op NOT LIKE 'bonus/%'",
    )
    .get(ann.pilot).w;
  assert.equal(paid, 0);
  assert(after > before);

  await ann.as("block", { pilot: ben.pilot });
  assert.deepEqual((await ben.as("cups")).body.friends, []);
  // The next season starts empty; badges already earned stay.
  s.at((Math.floor(dayOf(NOON) / 28) + 1) * 28 * DAY + 1000);
  const later = await s.signIn(ann.pair);
  const next = (await later.as("cups")).body;
  assert.deepEqual(next.mine, []);
  assert.equal(next.cups, 1);
  s.at(null);
});
