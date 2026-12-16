// Friends (G1), safety tools (G8), friend boards (G4) and account data (B8).
import test from "node:test";
import assert from "node:assert/strict";
import { server } from "./testing/pilot.mjs";
import { readCode, newCode, socialLimits } from "./worker/social.js";
import { DELETE_PHRASE } from "./worker/data.js";

let n = 0;
const id = () => "op-" + String(++n).padStart(8, "0");

async function friends(s, a, b) {
  const code = (await b.as("me")).body.code;
  await a.as("friend-add", { code });
  await b.as("friend-accept", { pilot: a.pilot });
}
const finish = (p, ref, result) =>
  p.as("claim", { claims: [{ id: id(), kind: "finish", ref, result }] });

test("friend codes are short, unambiguous and read in any common spelling", () => {
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const c = newCode();
    assert.match(c, /^[2-9A-HJKMNP-Z]{8}$/);
    seen.add(c);
  }
  assert(seen.size > 1990);
  assert.equal(readCode("abcd-2345"), "ABCD2345");
  assert.equal(readCode(" ABCD 2345 "), "ABCD2345");
  for (const bad of ["ABCD-234O", "ABCD-2341", "ABC", 12345678, "ABCD-2345-X"])
    assert.equal(readCode(bad), null);
});

test("G1: a friend request needs the other side to accept, and either can remove it", async () => {
  const s = server();
  const ann = await s.signIn(),
    ben = await s.signIn();
  const me = (await ann.as("me")).body;
  assert.match(me.code, /^[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  assert.equal(me.social, true);
  assert.equal((await ann.as("me")).body.code, me.code, "the code is stable");

  const benCode = (await ben.as("me")).body.code;
  const sent = await ann.as("friend-add", { code: benCode.toLowerCase() });
  assert.deepEqual(sent.body, { state: "sent", pilot: ben.pilot });
  const incoming = (await ben.as("friends")).body.friends;
  assert.equal(incoming[0].state, "received");
  assert.equal(incoming[0].code, me.code, "a request shows who it is from");
  assert.equal(incoming[0].look, undefined, "but nothing more until accepted");
  assert.equal((await ann.as("friends")).body.friends[0].code, null);

  assert.equal(
    (await ben.as("friend-accept", { pilot: ann.pilot })).body.state,
    "friends",
  );
  for (const p of [ann, ben])
    assert.equal((await p.as("friends")).body.friends[0].state, "friends");

  // A private label is seen by its owner only.
  assert.equal(
    (await ann.as("friend-label", { pilot: ben.pilot, label: "Ben from work" }))
      .status,
    200,
  );
  assert.equal(
    (await ann.as("friends")).body.friends[0].label,
    "Ben from work",
  );
  assert.equal((await ben.as("friends")).body.friends[0].label, null);
  assert.equal(
    (await ann.as("friend-label", { pilot: ben.pilot, label: "<script>" }))
      .status,
    400,
  );

  await ben.as("friend-remove", { pilot: ann.pilot });
  assert.deepEqual((await ann.as("friends")).body.friends, []);
  assert.deepEqual((await ben.as("friends")).body.friends, []);
});

test("G1: adding back a pending request accepts it; codes can be changed", async () => {
  const s = server();
  const ann = await s.signIn(),
    ben = await s.signIn();
  const annCode = (await ann.as("me")).body.code,
    benCode = (await ben.as("me")).body.code;
  await ann.as("friend-add", { code: benCode });
  assert.equal(
    (await ben.as("friend-add", { code: annCode })).body.state,
    "friends",
  );
  assert.equal(
    (await ann.as("friend-add", { code: benCode })).body.state,
    "friends",
  );
  assert.equal(
    (await ann.as("friend-add", { code: annCode })).status,
    404,
    "not yourself",
  );
  assert.equal((await ann.as("friend-add", { code: "ZZZZ-ZZZZ" })).status, 404);
  assert.equal((await ann.as("friend-add", { code: "nope" })).status, 400);
  const fresh = (await ben.as("code-reset")).body.code;
  assert.notEqual(fresh, benCode);
  const cat = await s.signIn();
  assert.equal(
    (await cat.as("friend-add", { code: benCode })).status,
    404,
    "the old code stops working",
  );
  assert.equal((await cat.as("friend-add", { code: fresh })).status, 200);
});

test("G1: friend lists and pending requests are capped", async () => {
  const s = server();
  const ann = await s.signIn();
  for (let i = 0; i < socialLimits.sent; i++) {
    const other = await s.signIn();
    const code = (await other.as("me")).body.code;
    assert.equal((await ann.as("friend-add", { code })).status, 200);
  }
  const one = await s.signIn();
  const r = await ann.as("friend-add", {
    code: (await one.as("me")).body.code,
  });
  assert.deepEqual([r.status, r.body.error], [409, "full"]);
});

test("G8: blocking ends a friendship, hides both ways and looks like an unknown code", async () => {
  const s = server();
  const ann = await s.signIn(),
    ben = await s.signIn();
  await friends(s, ann, ben);
  assert.deepEqual((await ann.as("block", { pilot: ben.pilot })).body, {
    blocked: ben.pilot,
  });
  assert.deepEqual((await ben.as("friends")).body.friends, []);
  const annCode = (await ann.as("me")).body.code,
    benCode = (await ben.as("me")).body.code;
  const tried = await ben.as("friend-add", { code: annCode });
  const unknown = await ben.as("friend-add", { code: "ZZZZ-ZZZZ" });
  assert.deepEqual(
    [tried.status, tried.body],
    [unknown.status, unknown.body],
    "nothing reveals the block",
  );
  assert.equal(
    (await ann.as("friend-add", { code: benCode })).status,
    404,
    "nor can the blocker add them",
  );
  assert.deepEqual((await ann.as("shields")).body, {
    blocked: [ben.pilot],
    muted: [],
  });
  assert.deepEqual(
    (await ben.as("shields")).body,
    { blocked: [], muted: [] },
    "blocks are private",
  );
  await ann.as("unblock", { pilot: ben.pilot });
  assert.equal((await ben.as("friend-add", { code: annCode })).status, 200);
  assert.equal((await ann.as("block", { pilot: ann.pilot })).status, 400);
  assert.equal((await ann.as("block", { pilot: "f".repeat(24) })).status, 404);
});

test("G8: mutes are a private list; reports are validated, limited and mute the reported", async () => {
  const s = server();
  const ann = await s.signIn(),
    ben = await s.signIn();
  await ann.as("mute", { pilot: ben.pilot });
  assert.deepEqual((await ann.as("shields")).body.muted, [ben.pilot]);
  await ann.as("unmute", { pilot: ben.pilot });
  assert.deepEqual((await ann.as("shields")).body.muted, []);

  const report = (extra) =>
    ann.as("report", {
      pilot: ben.pilot,
      reason: "harassment",
      place: "plaza/room-3",
      ...extra,
    });
  assert.deepEqual((await report({ note: "Kept following me" })).body, {
    reported: true,
    muted: ben.pilot,
  });
  assert.equal((await report()).status, 200, "the same report again");
  assert.equal(
    s.sql.prepare("SELECT COUNT(*) AS n FROM pilot_reports").get().n,
    1,
  );
  assert.deepEqual((await ann.as("shields")).body.muted, [ben.pilot]);
  for (const bad of [
    { reason: "boring" },
    { place: "Not A Place" },
    { note: "x".repeat(281) },
    { pilot: ann.pilot },
  ])
    assert.equal((await report(bad)).status, 400);
  for (let i = 1; i < socialLimits.reportsPerDay; i++)
    assert.equal(
      (await report({ place: "plaza/room-" + (10 + i) })).status,
      200,
    );
  assert.equal((await report({ place: "plaza/room-99" })).status, 429);
});

test("G8: turning social features off makes a pilot unfindable and unlisted", async () => {
  const s = server();
  const ann = await s.signIn(),
    ben = await s.signIn();
  await friends(s, ann, ben);
  await finish(ben, "ring-rally/gate-1", { tier: 3, time: 70000 });
  await ben.as("social", { on: false });
  const card = (await ann.as("friends")).body.friends[0];
  assert.equal(card.away, true);
  assert.equal(card.medals, undefined);
  const board = (await ann.as("board", { ref: "ring-rally/gate-1" })).body
    .entries;
  assert.equal(board.length, 0);
  const cat = await s.signIn();
  assert.equal(
    (await cat.as("friend-add", { code: (await ben.as("me")).body.code }))
      .status,
    404,
  );
  assert.equal(
    (await ben.as("friend-add", { code: (await cat.as("me")).body.code })).body
      .error,
    "social-off",
  );
  await ben.as("social", { on: true });
  assert.equal(
    (await ann.as("board", { ref: "ring-rally/gate-1" })).body.entries.length,
    1,
  );
});

test("G4: friend boards rank server-confirmed results among friends only", async () => {
  const s = server();
  const [ann, ben, cat, dan] = [
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
  ];
  await friends(s, ann, ben);
  await friends(s, ann, cat);
  await ann.as("friend-label", { pilot: cat.pilot, label: "Cat" });
  await finish(ann, "ring-rally/gate-1", { tier: 2, time: 81000 });
  await finish(ben, "ring-rally/gate-1", { tier: 3, time: 79000 });
  await finish(cat, "ring-rally/gate-1", { tier: 2, time: 80000 });
  await finish(cat, "ring-rally/gate-2", { tier: 3, time: 60000 });
  await finish(dan, "ring-rally/gate-1", { tier: 3, time: 50000 }); // not a friend
  // A result the server refused never appears.
  await finish(ben, "ring-rally/gate-1", { tier: 3, time: 10 });

  const event = (await ann.as("board", { ref: "ring-rally/gate-1" })).body;
  assert.equal(event.by, "time");
  assert.equal(event.level, "recorded");
  assert.deepEqual(
    event.entries.map((e) => [e.rank, e.pilot, e.tier, e.time, e.you]),
    [
      [1, ben.pilot, 3, 79000, false],
      [2, cat.pilot, 2, 80000, false],
      [3, ann.pilot, 2, 81000, true],
    ],
  );
  assert.equal(event.entries[1].name, "Cat", "the viewer's own label");
  assert.match(event.entries[0].name, /^[2-9A-Z]{4}-[2-9A-Z]{4}$/);

  const game = (await ann.as("board", { ref: "ring-rally" })).body;
  assert.equal(game.by, "medals");
  assert.deepEqual(
    game.entries.map((e) => [e.pilot, e.gold, e.medals]),
    [
      [cat.pilot, 1, 2],
      [ben.pilot, 1, 1],
      [ann.pilot, 0, 1],
    ],
  );
  // Each viewer sees their own circle: Ben is friends with Ann only.
  const benView = (await ben.as("board", { ref: "ring-rally/gate-1" })).body
    .entries;
  assert.deepEqual(
    benView.map((e) => e.pilot).sort(),
    [ann.pilot, ben.pilot].sort(),
  );
  await ben.as("block", { pilot: ann.pilot });
  assert.deepEqual(
    (await ann.as("board", { ref: "ring-rally/gate-1" })).body.entries.map(
      (e) => e.pilot,
    ),
    [cat.pilot, ann.pilot],
  );
  assert.equal((await ann.as("board", { ref: "nope/x" })).status, 400);
});

test("B8: a player can download everything held about them", async () => {
  const s = server();
  const ann = await s.signIn(),
    ben = await s.signIn();
  await friends(s, ann, ben);
  await ann.as("carry", {
    save: "s-00000000000000aa",
    rev: 1,
    wool: 50000,
    items: [],
  });
  await ann.as("spend", { id: id(), item: "vehicle/puff", revision: 1 });
  await finish(ann, "ring-rally/gate-1", { tier: 1, time: 90000 });
  await ann.as("mute", { pilot: ben.pilot });
  await ann.as("report", { pilot: ben.pilot, reason: "spam", place: "plaza" });
  const { body } = await ann.as("export");
  assert.equal(body.format, "fleecefall-account-export");
  assert.equal(body.account.pilot, ann.pilot);
  assert.equal(body.wool.balance, 50000 - 30000 + 1500 + 5000);
  assert.equal(body.ledger.length, 4);
  assert.equal(body.items[0].item, "vehicle/puff");
  assert.equal(body.medals[0].medal, "ring-rally/gate-1");
  assert.equal(body.friends[0].friend, ben.pilot);
  assert.equal(body.shields[0].kind, "mute");
  assert.equal(body.reportsFiled[0].reason, "spam");
  assert(typeof body.operations[0].answer === "object");
  assert(!JSON.stringify(body).includes(ann.session), "no session secret");
  // Nothing about other people beyond their public callsign.
  const benExport = (await ben.as("export")).body;
  assert.equal(
    benExport.reportsFiled.length,
    0,
    "reports about Ben are not shown to Ben",
  );
});

test("B8: deleting an account removes everything and needs the typed phrase", async () => {
  const s = server();
  const ann = await s.signIn(),
    ben = await s.signIn();
  await friends(s, ann, ben);
  await ann.as("carry", {
    save: "s-00000000000000ab",
    rev: 1,
    wool: 9000,
    items: ["part/merino/0/1"],
  });
  await finish(ann, "ring-rally/gate-1", { tier: 1, time: 90000 });
  await ann.as("push", {
    save: (await import("../src/save/schema.js")).freshSave(),
    base: 0,
  });
  await ben.as("report", { pilot: ann.pilot, reason: "spam", place: "plaza" });
  await ann.as("block", { pilot: (await s.signIn()).pilot });
  assert.equal((await ann.as("delete", { confirm: "yes" })).status, 400);
  assert.deepEqual((await ann.as("delete", { confirm: DELETE_PHRASE })).body, {
    deleted: true,
  });
  assert.equal((await ann.as("wool")).status, 401, "the session ends");
  const left = (table, col = "pilot") =>
    s.sql
      .prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${col}=?`)
      .get(ann.pilot).n;
  for (const t of [
    "pilots",
    "pilot_sessions",
    "wool_accounts",
    "wool_ledger",
    "wool_ops",
    "wool_items",
    "pilot_medals",
    "pilot_saves",
    "pilot_profiles",
  ])
    assert.equal(left(t), 0, t);
  assert.equal(left("pilot_friends", "friend"), 0);
  assert.equal(left("pilot_reports", "target"), 0);
  assert.deepEqual((await ben.as("friends")).body.friends, []);
  // Signing in again with the same wallet starts a new, empty account.
  const again = await s.signIn(ann.pair);
  assert.notEqual(again.pilot, ann.pilot);
  assert.equal((await again.as("wool")).body.balance, 0);
});

test("review: a flood of requests cannot lock a pilot out, and a new code clears it", async () => {
  const s = server();
  const victim = await s.signIn();
  const code = (await victim.as("me")).body.code;
  const senders = [];
  for (let i = 0; i < socialLimits.received + 5; i++) {
    const x = await s.signIn();
    senders.push(x);
    assert.equal((await x.as("friend-add", { code })).status, 200);
  }
  const inbox = (await victim.as("friends")).body.friends;
  assert.equal(
    inbox.length,
    socialLimits.received,
    "the oldest requests gave way",
  );
  assert(!inbox.some((f) => f.pilot === senders[0].pilot));
  // The victim can still add friends of their own.
  const pal = await s.signIn();
  assert.equal(
    (await victim.as("friend-add", { code: (await pal.as("me")).body.code }))
      .status,
    200,
  );
  await victim.as("code-reset");
  assert.deepEqual(
    (await victim.as("friends")).body.friends.map((f) => f.state),
    ["sent"],
  );
  assert.deepEqual((await senders.at(-1).as("friends")).body.friends, []);
});

test("review: reports about a deleted account stay open for moderation", async () => {
  const s = server();
  const ann = await s.signIn(),
    ben = await s.signIn();
  await ann.as("report", {
    pilot: ben.pilot,
    reason: "harassment",
    place: "plaza",
  });
  await ben.as("delete", { confirm: DELETE_PHRASE });
  const r = s.sql.prepare("SELECT target,status FROM pilot_reports").get();
  assert.equal(r.status, "open");
  assert.match(r.target, /^gone:[a-f0-9]{64}$/);
});
