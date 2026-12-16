// The shared world's room chat with block, mute, report and age rules (G8),
// on the v1 relay, which stays compatible for guests who never sign in.
import test from "node:test";
import assert from "node:assert/strict";
import { server } from "./testing/pilot.mjs";

const NOON = Date.UTC(2026, 11, 16, 12);
const state = {
  p: 1,
  zone: 0,
  pose: 0,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  lean: 0,
  trail: 1,
};
const token = (n) => n.toString(16).padStart(64, "0");
const nonce = (n) => n.toString(16).padStart(12, "0");

// A player in the shared world: a guest tab, optionally signed in.
// The clock moves 100 ms with every relay request, from the last `at`.
let clock = NOON;
const at = (s, ms) => s.at((clock = ms));
function player(s, n, pilot) {
  let seq = 0;
  const me = {
    n,
    pilot,
    async attach() {
      await pilot.as("attach", { guestToken: token(n) });
    },
    async sync(extra = {}) {
      clock += 100;
      s.at(clock);
      return (await s.relay(token(n), ++seq, { ...state, ...extra })).body;
    },
    async say(message, k = seq + 1) {
      return me.sync({
        chat: { after: 0, message, nonce: nonce(n * 1000 + k) },
      });
    },
    async read() {
      return (await me.sync({ chat: { after: 0 } })).chat.map((c) => c.message);
    },
  };
  return me;
}
async function chatter(s, people, line) {
  for (const p of people) await p.say(line + " from " + p.n);
}

test("blocked pilots vanish from each other's rooms; muted ones lose chat and voice only", async () => {
  const s = server();
  at(s, NOON);
  const [ann, ben, cat] = [
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
  ];
  const a = player(s, 1, ann),
    b = player(s, 2, ben),
    c = player(s, 3, cat),
    guest = player(s, 4);
  for (const p of [a, b, c]) await p.attach();
  for (const p of [a, b, c, guest]) await p.sync();
  await chatter(s, [a, b, c, guest], "hello");
  assert.equal((await a.read()).length, 4);

  // Mute: Ben stays visible to Ann, without his voice or chat.
  const voice = { key: "a".repeat(16), muted: false };
  await b.sync({ voice });
  await ann.as("mute", { pilot: ben.pilot });
  let view = await a.sync({ chat: { after: 0 } });
  const benSeen = view.peers.find((p) => p.pilot === ben.pilot);
  assert(benSeen, "a muted pilot is still in the room");
  assert.equal(benSeen.voice, undefined, "but their voice is not offered");
  assert(!view.chat.some((m) => m.message.endsWith("from 2")));
  assert.equal(view.chat.length, 3);
  // Ben does not know: he still sees Ann and her lines.
  assert((await b.read()).some((m) => m.endsWith("from 1")));

  // Block: Ann and Cat no longer see each other at all.
  await cat.as("block", { pilot: ann.pilot });
  view = await a.sync({ chat: { after: 0 } });
  assert(!view.peers.some((p) => p.pilot === cat.pilot));
  assert(!view.chat.some((m) => m.message.endsWith("from 3")));
  view = await c.sync({ chat: { after: 0 } });
  assert(!view.peers.some((p) => p.pilot === ann.pilot));
  assert(!view.chat.some((m) => m.message.endsWith("from 1")));
  // Guests who never signed in see everyone, as before.
  view = await guest.sync({ chat: { after: 0 } });
  assert.equal(view.peers.length, 3);
  assert.equal(view.chat.length, 4);

  await cat.as("unblock", { pilot: ann.pilot });
  await ann.as("unmute", { pilot: ben.pilot });
  assert.equal((await a.read()).length, 4);
  s.at(null);
});

test("voice calls from a muted or blocked pilot never reach the other side", async () => {
  const s = server();
  at(s, NOON);
  const [ann, ben] = [await s.signIn(), await s.signIn()];
  const a = player(s, 1, ann),
    b = player(s, 2, ben);
  await a.attach();
  await b.attach();
  const va = { key: "a".repeat(16), muted: false },
    vb = { key: "b".repeat(16), muted: false };
  await a.sync({ voice: va });
  const me = await b.sync({ voice: vb });
  const call = (from, to, key, k) =>
    from.sync({
      voice: from === a ? va : vb,
      signal: {
        to,
        key,
        call: "c".repeat(15) + k,
        sdp: "v=0\r\nm=audio 9 UDP 0\r\n",
      },
    });
  const aid = (await a.sync({ voice: va })).id;
  await call(b, aid, va.key, 1);
  assert.equal(
    (await a.sync({ voice: va })).signals.length,
    1,
    "an ordinary call arrives",
  );
  await ann.as("mute", { pilot: ben.pilot });
  s.sql.exec("DELETE FROM signal");
  at(s, NOON + 60000);
  await call(b, aid, va.key, 2);
  assert.equal((await a.sync({ voice: va })).signals.length, 0);
  await ann.as("unmute", { pilot: ben.pilot });
  await ben.as("block", { pilot: ann.pilot });
  assert.equal(
    (await a.sync({ voice: va })).signals.length,
    0,
    "blocked either way",
  );
  assert.ok(me.id);
  s.at(null);
});

test("a pilot declared under 16 can neither send nor read room chat", async () => {
  const s = server();
  at(s, NOON);
  const kid = await s.signIn(undefined, { birth: "2012-03" });
  const adult = await s.signIn();
  const k = player(s, 1, kid),
    a = player(s, 2, adult);
  await k.attach();
  await a.attach();
  await a.sync();
  const sent = await k.say("hi everyone");
  assert(!sent.ack, "the line is not accepted");
  await a.say("hello");
  assert.deepEqual(await k.read(), []);
  assert.deepEqual(await a.read(), ["hello"]);
  // No voice either way: not offered, and calls are not passed on.
  const vk = { key: "c".repeat(16), muted: false },
    va = { key: "d".repeat(16), muted: false };
  const kidId = (await k.sync({ voice: vk })).id;
  const view = await a.sync({ voice: va });
  assert.equal(view.peers.find((p) => p.id === kidId).voice, undefined);
  assert.equal(
    (await k.sync({ voice: vk })).peers[0].voice,
    undefined,
    "and no one's voice is offered to them",
  );
  await a.sync({
    voice: va,
    signal: {
      to: kidId,
      key: vk.key,
      call: "e".repeat(16),
      sdp: "v=0\r\nm=audio 9 UDP 0\r\n",
    },
  });
  assert.equal(s.sql.prepare("SELECT COUNT(*) AS n FROM signal").get().n, 0);
  s.at(null);
});

test("reporting chat lines keeps a copy, finds the sender and mutes them", async () => {
  const s = server();
  at(s, NOON);
  const [ann, ben] = [await s.signIn(), await s.signIn()];
  const a = player(s, 1, ann),
    b = player(s, 2, ben),
    g = player(s, 3),
    far = player(s, 40);
  await a.attach();
  await b.attach();
  await a.sync();
  await b.say("you are terrible");
  at(s, NOON + 1500);
  await b.say("really terrible", 9);
  await g.say("guest line");
  const lines = (await a.sync({ chat: { after: 0 } })).chat;
  const bens = lines
    .filter((l) => l.sender === b.n || l.message.includes("terrible"))
    .map((l) => l.n);
  const guests = lines
    .filter((l) => l.message === "guest line")
    .map((l) => l.n);
  assert.equal(bens.length, 2);

  // The lines disappear from view after a minute, but can still be reported.
  at(s, NOON + 5 * 60000);
  const ann2 = await s.signIn(ann.pair);
  await ann2.as("attach", { guestToken: token(1) });
  await a.sync();
  assert.deepEqual(await a.read(), []);
  const r = await ann2.as("report", {
    chat: bens,
    reason: "harassment",
    place: "world/room",
  });
  assert.deepEqual(r.body, { reported: true, muted: ben.pilot, quoted: 2 });
  const row = s.sql.prepare("SELECT target,evidence FROM pilot_reports").get();
  assert.equal(row.target, ben.pilot);
  assert.deepEqual(
    JSON.parse(row.evidence).map((e) => e.text),
    ["you are terrible", "really terrible"],
  );
  // Reporting the same person again for the same reason adds the new lines.
  await b.say("still terrible", 10);
  const more = (await a.sync({ chat: { after: 0 } })).chat
    .filter((l) => l.message === "still terrible")
    .map((l) => l.n);
  assert.equal(
    more.length,
    0,
    "muted by the first report, so Ann doesn't see it",
  );
  const all = s.sql
    .prepare("SELECT n FROM chatter WHERE message='still terrible'")
    .all()
    .map((r) => r.n);
  await ann2.as("report", {
    chat: all,
    reason: "harassment",
    place: "world/room",
  });
  assert.deepEqual(
    JSON.parse(
      s.sql.prepare("SELECT evidence FROM pilot_reports").get().evidence,
    ).map((e) => e.text),
    ["you are terrible", "really terrible", "still terrible"],
  );
  // Lines from two people, a line never seen, or one's own: refused.
  assert.equal(
    (
      await ann2.as("report", {
        chat: [...bens, ...guests],
        reason: "spam",
        place: "world",
      })
    ).status,
    404,
  );
  assert.equal(
    (await ann2.as("report", { chat: [999], reason: "spam", place: "world" }))
      .status,
    404,
  );
  assert.equal(
    (
      await ann2.as("report", {
        chat: bens,
        pilot: ann.pilot,
        reason: "spam",
        place: "world",
      })
    ).status,
    404,
  );
  assert.equal(
    (await ann2.as("report", { chat: [], reason: "spam", place: "world" }))
      .status,
    400,
  );
  // A guest who never signed in is reported by their room identity.
  const gr = await ann2.as("report", {
    chat: guests,
    reason: "spam",
    place: "world",
  });
  assert.deepEqual(gr.body, { reported: true, muted: null, quoted: 1 });
  // Someone in another room cannot report lines they could not have seen.
  s.sql.exec(
    "UPDATE flock SET lobby=5 WHERE id IN (SELECT guest FROM pilot_sessions WHERE pilot='" +
      ann.pilot +
      "')",
  );
  assert.equal(
    (await ann2.as("report", { chat: bens, reason: "hate", place: "world" }))
      .status,
    404,
  );
  // After fifteen minutes the server has nothing left to quote.
  s.sql.exec("UPDATE flock SET lobby=0");
  at(s, NOON + 16 * 60000);
  const ann3 = await s.signIn(ann.pair);
  await ann3.as("attach", { guestToken: token(1) });
  await a.sync();
  assert.equal(
    (await ann3.as("report", { chat: bens, reason: "hate", place: "world" }))
      .status,
    404,
  );
  assert.ok(far);
  s.at(null);
});
