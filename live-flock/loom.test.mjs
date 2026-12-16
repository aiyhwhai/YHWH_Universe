// Loomworks rooms: invitation-only rooms with text, voice signalling kept to
// members, a view-only shared screen, paid focus blocks and adults-only
// licence features.
import test from "node:test";
import assert from "node:assert/strict";
import { server } from "./testing/pilot.mjs";
import { allowedSdp, pinUrl, loomLimits } from "./worker/loom.js";

const NOON = Date.UTC(2026, 11, 16, 12);
const MIN = 60000;
let k = 0;
const nonce = () => "n" + String(++k).padStart(9, "0");
const op = () => "op-" + String(++k).padStart(8, "0");

const voiceSdp =
  "v=0\r\no=- 1 1 IN IP4 0.0.0.0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=sendrecv\r\n";
const screenOffer =
  "v=0\r\no=- 1 1 IN IP4 0.0.0.0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\na=sendonly\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=sendonly\r\n";
const viewerAnswer =
  "v=0\r\no=- 1 1 IN IP4 0.0.0.0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\na=recvonly\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=recvonly\r\n";

async function room(s, owner, name = "Study corner") {
  const made = (await owner.as("loom-create", { name })).body;
  assert.match(made.code, /^[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  return made;
}
const state = (p, room, extra = {}) =>
  p.as("loom-state", { room, ...extra }).then((r) => r.body);

test("rooms are joined only by invitation code, up to twelve members", async () => {
  const s = server();
  s.at(NOON);
  const ann = await s.signIn(),
    ben = await s.signIn();
  const r = await room(s, ann);
  assert.equal(
    (await ben.as("loom-state", { room: r.room })).status,
    404,
    "no way in without the code",
  );
  assert.equal((await ben.as("loom-join", { code: "ZZZZ-ZZZZ" })).status, 404);
  assert.deepEqual(
    (await ben.as("loom-join", { code: r.code.toLowerCase() })).body,
    {
      room: r.room,
      role: "member",
    },
  );
  const rooms = (await ben.as("loom-rooms")).body.rooms;
  assert.deepEqual(
    [rooms[0].room, rooms[0].name, rooms[0].code, rooms[0].members],
    [r.room, "Study corner", null, 2],
    "only the owner sees the invitation code",
  );
  assert.equal((await ann.as("loom-rooms")).body.rooms[0].code, r.code);
  const view = await state(ben, r.room);
  assert.deepEqual(
    view.members.map((m) => [m.pilot, m.role, m.here]),
    [
      [ann.pilot, "owner", true],
      [ben.pilot, "member", true],
    ],
  );

  // Twelve members at most.
  const more = [];
  for (let i = 0; i < loomLimits.members - 2; i++) {
    const p = await s.signIn();
    assert.equal((await p.as("loom-join", { code: r.code })).status, 200);
    more.push(p);
  }
  const late = await s.signIn();
  assert.equal((await late.as("loom-join", { code: r.code })).status, 404);
  assert.equal(
    (await more[0].as("loom-join", { code: r.code })).status,
    200,
    "a member opening the invitation again is still let in",
  );

  // A new code shuts the old one; a removed member cannot come back.
  const fresh = (await ann.as("loom-code", { room: r.room })).body.code;
  assert.notEqual(fresh, r.code);
  await more[0].as("loom-leave", { room: r.room });
  assert.equal((await more[0].as("loom-join", { code: r.code })).status, 404);
  assert.equal((await ben.as("loom-code", { room: r.room })).status, 403);
  assert.deepEqual(
    (await ann.as("loom-kick", { room: r.room, pilot: ben.pilot })).body,
    {
      removed: true,
    },
  );
  assert.equal((await ben.as("loom-state", { room: r.room })).status, 404);
  assert.equal((await ben.as("loom-join", { code: fresh })).status, 404);
  assert.equal((await late.as("loom-join", { code: fresh })).status, 200);

  // The owner's block keeps the blocked pilot out too.
  const r2 = await room(s, ann, "Second");
  await ann.as("block", { pilot: late.pilot });
  assert.equal((await late.as("loom-join", { code: r2.code })).status, 404);
  // Five rooms of one's own at most.
  for (let i = 0; i < 3; i++) await room(s, ann, "Room " + i);
  assert.equal((await ann.as("loom-create", { name: "Sixth" })).status, 409);
  assert.equal((await ann.as("loom-create", { name: "‮evil" })).status, 400);
  s.at(null);
});

test("room text: rate-limited, retry-safe, and never shown across a block or mute", async () => {
  const s = server();
  let t = NOON;
  s.at(t);
  const ann = await s.signIn(),
    ben = await s.signIn(),
    cat = await s.signIn();
  const r = await room(s, ann);
  await ben.as("loom-join", { code: r.code });
  await cat.as("loom-join", { code: r.code });
  const say = async (p, text, n = nonce()) => {
    s.at((t += 1500));
    return (await p.as("loom-say", { room: r.room, text, nonce: n })).body;
  };
  const once = nonce();
  const first = await say(ann, "morning all", once);
  const again = await ann.as("loom-say", {
    room: r.room,
    text: "morning all",
    nonce: once,
  });
  assert.deepEqual(
    again.body,
    { n: first.n },
    "a retried message is not doubled",
  );
  assert.equal(
    (
      await ann.as("loom-say", {
        room: r.room,
        text: "too fast",
        nonce: nonce(),
      })
    ).status,
    429,
  );
  assert.equal(
    (
      await ben.as("loom-say", {
        room: r.room,
        text: "x".repeat(501),
        nonce: nonce(),
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await ben.as("loom-say", {
        room: r.room,
        text: "bad\u0007",
        nonce: nonce(),
      })
    ).status,
    400,
  );
  await say(ben, "hi from ben");
  await say(cat, "hi from cat");
  assert.deepEqual(
    (await state(ann, r.room)).messages.map((m) => m.text),
    ["morning all", "hi from ben", "hi from cat"],
  );
  const after = (await state(ann, r.room)).messages.at(-1).n;
  assert.deepEqual((await state(ann, r.room, { after })).messages, []);

  await ann.as("mute", { pilot: ben.pilot });
  await cat.as("block", { pilot: ann.pilot });
  assert.deepEqual(
    (await state(ann, r.room)).messages.map((m) => m.text),
    ["morning all"],
    "muted and blocking members are left out for Ann",
  );
  assert.deepEqual(
    (await state(cat, r.room)).messages.map((m) => m.text),
    ["hi from ben", "hi from cat"],
  );
  const members = (await state(ann, r.room)).members;
  assert(
    !members.some((m) => m.pilot === cat.pilot),
    "a block hides the member too",
  );
  assert.equal(members.find((m) => m.pilot === ben.pilot).muted, true);

  // Text from the room can be reported, with a copy kept.
  const lines = (await state(ben, r.room)).messages
    .filter((m) => m.pilot === cat.pilot)
    .map((m) => m.n);
  const rep = await ben.as("report", {
    loom: lines,
    reason: "spam",
    place: "loom/" + r.room,
  });
  assert.deepEqual(rep.body, { reported: true, muted: cat.pilot, quoted: 1 });
  await ann.as("loom-kick", { room: r.room, pilot: ben.pilot });
  assert.equal(
    (
      await ben.as("report", {
        loom: lines,
        reason: "hate",
        place: "loom/" + r.room,
      })
    ).status,
    404,
    "a removed member can no longer quote the room",
  );
  const outsider = await s.signIn();
  assert.equal(
    (
      await outsider.as("report", {
        loom: lines,
        reason: "spam",
        place: "loom",
      })
    ).status,
    404,
    "only members can quote a room",
  );
  s.at(null);
});

test("voice is signalled only between members here now, never across a block or a mute", async () => {
  const s = server();
  s.at(NOON);
  const [ann, ben, cat, out] = [
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
  ];
  const r = await room(s, ann);
  await ben.as("loom-join", { code: r.code });
  await cat.as("loom-join", { code: r.code });
  const call = (from, to, sdp = voiceSdp) =>
    from.as("loom-signal", { room: r.room, to: to.pilot, kind: "voice", sdp });
  const inbox = async (p) => (await state(p, r.room)).signals;

  assert.deepEqual((await call(ann, ben)).body, { sent: true });
  assert.deepEqual(
    (await inbox(ben)).map((x) => [x.sender, x.kind]),
    [[ann.pilot, "voice"]],
  );
  // Not a member: nothing to call, and outsiders cannot call in.
  await call(ann, out);
  assert.equal(
    (
      await out.as("loom-signal", {
        room: r.room,
        to: ann.pilot,
        kind: "voice",
        sdp: voiceSdp,
      })
    ).status,
    404,
  );
  // Only one audio section; no data channels.
  assert.equal(
    (await call(ann, ben, voiceSdp + "m=video 9 UDP 96\r\n")).status,
    400,
  );
  assert.equal(
    (await call(ann, ben, voiceSdp.replace("m=audio", "m=application"))).status,
    400,
  );
  // Someone who left the room a while ago is not "here".
  s.at(NOON + 31000);
  await state(ann, r.room);
  await call(ann, cat);
  s.at(NOON + 32000);
  assert.deepEqual(await inbox(cat), [], "cat was away when the call came");
  // Mute and block: the call looks sent and never arrives.
  await cat.as("mute", { pilot: ann.pilot });
  assert.deepEqual((await call(ann, cat)).body, { sent: true });
  assert.deepEqual(await inbox(cat), []);
  await cat.as("unmute", { pilot: ann.pilot });
  await ann.as("block", { pilot: cat.pilot });
  await call(cat, ann);
  assert.deepEqual(await inbox(ann), []);
  await ann.as("unblock", { pilot: cat.pilot });
  await call(cat, ann);
  assert.equal((await inbox(ann)).length, 1);
  s.at(null);
});

test("a shared screen is view-only: one presenter sends, viewers only receive", async () => {
  assert(allowedSdp("screen", screenOffer, true));
  assert(allowedSdp("screen", viewerAnswer, false));
  assert(!allowedSdp("screen", screenOffer, false), "a viewer may not send");
  assert(
    !allowedSdp(
      "screen",
      viewerAnswer.replace("a=recvonly", "a=sendrecv"),
      false,
    ),
  );
  assert(!allowedSdp("screen", viewerAnswer + "a=sendrecv\r\n", false));
  assert(
    !allowedSdp(
      "screen",
      screenOffer +
        "m=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=sendonly\r\n",
      true,
    ),
  );
  assert(
    !allowedSdp("screen", "v=0\r\nm=audio 9 X 1\r\na=sendonly\r\n", true),
    "a screen has video",
  );

  const s = server();
  s.at(NOON);
  const [ann, ben, cat] = [
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
  ];
  const r = await room(s, ann);
  await ben.as("loom-join", { code: r.code });
  await cat.as("loom-join", { code: r.code });
  const screen = (from, to, sdp) =>
    from.as("loom-signal", { room: r.room, to: to.pilot, kind: "screen", sdp });

  assert.equal(
    (await screen(ann, ben, screenOffer)).status,
    409,
    "nobody is presenting",
  );
  assert.deepEqual(
    (await ann.as("loom-present", { room: r.room, on: true })).body,
    { presenting: true },
  );
  assert.equal(
    (await ben.as("loom-present", { room: r.room, on: true })).status,
    409,
    "one presenter",
  );
  assert.equal((await state(cat, r.room)).presenter, ann.pilot);
  assert.equal((await screen(ann, ben, screenOffer)).status, 200);
  assert.equal((await screen(ben, ann, viewerAnswer)).status, 200);
  assert.equal(
    (await screen(ben, ann, screenOffer)).status,
    400,
    "a viewer cannot send a screen back",
  );
  assert.equal(
    (await screen(ben, cat, viewerAnswer)).status,
    409,
    "viewers only talk to the presenter",
  );
  assert.equal((await state(ben, r.room)).signals[0].kind, "screen");

  // A presenter who goes quiet loses the screen to the next member.
  s.at(NOON + 31000);
  await state(ben, r.room);
  assert.equal((await state(cat, r.room)).presenter, null);
  assert.equal(
    (await ben.as("loom-present", { room: r.room, on: true })).status,
    200,
  );
  await ben.as("loom-present", { room: r.room, on: false });
  assert.equal((await state(cat, r.room)).presenter, null);
  s.at(null);
});

test("focus blocks pay members seen for most of the block, 2,500 Wool per 25 minutes, four a day", async () => {
  const s = server();
  let t = NOON;
  s.at(t);
  let ann = await s.signIn(),
    ben = await s.signIn();
  const r = await room(s, ann);
  await ben.as("loom-join", { code: r.code });
  const claim = async (p, block, id = op()) =>
    (await p.as("claim", { claims: [{ id, kind: "focus", ref: block }] })).body
      .results[0];
  // Heartbeats every 15 s for `minutes`; Ben stays for `benFor` minutes.
  async function work(minutes, benFor) {
    const end = t + minutes * MIN;
    for (; t < end; t += 15000) {
      s.at(t);
      await state(ann, r.room);
      if (t < end - (minutes - benFor) * MIN) await state(ben, r.room);
    }
    s.at((t = end + 1000));
    ann = await s.signIn(ann.pair);
    ben = await s.signIn(ben.pair);
  }

  const block = (await ann.as("loom-focus", { room: r.room, minutes: 25 }))
    .body;
  assert.equal(block.ends - block.starts, 25 * MIN);
  assert.equal(
    (await ann.as("loom-focus", { room: r.room, minutes: 25 })).status,
    409,
    "one block at a time",
  );
  assert.equal(
    (await ann.as("loom-focus", { room: r.room, minutes: 30 })).status,
    400,
  );
  assert.equal(
    (await ben.as("loom-focus-join", { room: r.room })).body.block,
    block.block,
  );
  assert.equal(
    (await claim(ann, block.block)).status,
    "not-done",
    "not over yet",
  );
  await work(25, 10);
  const view = await state(ann, r.room);
  assert(view.focus.mine >= 20 && !view.focus.running);
  const early = op();
  const paid = await claim(ann, block.block, early);
  assert.deepEqual([paid.status, paid.wool], ["paid", 2500]);
  assert.equal(
    (await claim(ann, block.block)).status,
    "done",
    "a block pays once",
  );
  assert.equal((await claim(ann, block.block, early)).repeated, true);
  assert.equal(
    (await claim(ben, block.block)).status,
    "absent",
    "ten minutes of twenty-five",
  );
  const outsider = await s.signIn();
  assert.equal((await claim(outsider, block.block)).status, "not-found");

  // Dropping in every 75 seconds is not presence: nothing is credited.
  const drop = (await ben.as("loom-focus", { room: r.room, minutes: 25 })).body;
  for (const end = t + 25 * MIN; t < end; t += 75000) {
    s.at(t);
    await state(ben, r.room);
  }
  s.at((t = drop.ends + 1000));
  ann = await s.signIn(ann.pair);
  ben = await s.signIn(ben.pair);
  assert.equal((await claim(ben, drop.block)).status, "absent");

  // A 50-minute block counts as two; the fourth 25 minutes ends the day.
  const long = (await ann.as("loom-focus", { room: r.room, minutes: 50 })).body;
  await work(50, 50);
  assert.equal((await claim(ann, long.block)).wool, 5000);
  const third = (await ann.as("loom-focus", { room: r.room, minutes: 50 }))
    .body;
  await ben.as("loom-focus-join", { room: r.room });
  await work(50, 50);
  assert.deepEqual(
    [
      (await claim(ann, third.block)).wool,
      (await claim(ben, third.block)).wool,
    ],
    [2500, 5000],
    "Ann reaches the ceiling of four; Ben had only this block",
  );
  s.at(null);
});

test("licence features are for adults: pins of known services, hidden from under-18s", async () => {
  assert.equal(
    pinUrl("https://www.figma.com/file/abc#frame"),
    "https://www.figma.com/file/abc",
  );
  for (const bad of [
    "http://github.com/x",
    "https://evil.example/x",
    "javascript:alert(1)",
    "https://user:pw@github.com/x",
    "https://github.com:8443/x",
    "https://github.com.evil.example/x",
  ])
    assert.equal(pinUrl(bad), null, bad);

  const s = server();
  s.at(NOON);
  const adult = await s.signIn(),
    teen = await s.signIn(undefined, { birth: "2009-06" });
  const r = await room(s, adult);
  await teen.as("loom-join", { code: r.code });
  assert.deepEqual(
    (
      await adult.as("loom-pin", {
        room: r.room,
        url: "https://github.com/aiyhwhai/notes",
      })
    ).body,
    { pinned: "https://github.com/aiyhwhai/notes" },
  );
  assert.equal(
    (await adult.as("loom-pin", { room: r.room, url: "https://evil.example" }))
      .status,
    400,
  );
  assert.equal(
    (await teen.as("loom-pin", { room: r.room, url: "https://github.com/x" }))
      .body.error,
    "adult",
  );
  assert.deepEqual(
    (await state(teen, r.room)).pins,
    [],
    "hidden from under-18s",
  );
  assert.equal((await state(adult, r.room)).pins.length, 1);
  for (let i = 0; i < 9; i++)
    await adult.as("loom-pin", {
      room: r.room,
      url: "https://github.com/x/" + i,
    });
  assert.equal(
    (await adult.as("loom-pin", { room: r.room, url: "https://github.com/y" }))
      .status,
    409,
  );
  await adult.as("loom-unpin", { room: r.room, url: "https://github.com/x/0" });
  assert.equal((await state(adult, r.room)).pins.length, 9);
  s.at(null);
});

test("an owner leaving hands the room on; the last one out closes it", async () => {
  const s = server();
  s.at(NOON);
  const [ann, ben, cat] = [
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
  ];
  const r = await room(s, ann);
  s.at(NOON + 1000);
  await ben.as("loom-join", { code: r.code });
  s.at(NOON + 2000);
  await cat.as("loom-join", { code: r.code });
  await ann.as("loom-say", { room: r.room, text: "bye", nonce: nonce() });
  await ann.as("loom-leave", { room: r.room });
  const view = await state(ben, r.room);
  assert.deepEqual(
    view.members.map((m) => [m.pilot, m.role]),
    [
      [ben.pilot, "owner"],
      [cat.pilot, "member"],
    ],
  );
  assert.equal((await ben.as("loom-rooms")).body.rooms[0].code, r.code);
  await ben.as("loom-leave", { room: r.room });
  await cat.as("loom-leave", { room: r.room });
  for (const t of ["loom_rooms", "loom_members", "loom_messages"])
    assert.equal(s.sql.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n, 0, t);
  s.at(null);
});

test("deleting an account hands its rooms on and keeps others' heat results", async () => {
  const s = server();
  s.at(NOON);
  const [ann, ben, cat] = [
    await s.signIn(),
    await s.signIn(),
    await s.signIn(),
  ];
  const shared = await room(s, ann, "Shared");
  const alone = await room(s, ann, "Alone");
  s.at(NOON + 1000);
  await ben.as("loom-join", { code: shared.code });
  await ann.as("loom-say", { room: shared.room, text: "mine", nonce: nonce() });
  await ann.as("loom-pin", {
    room: shared.room,
    url: "https://github.com/a/b",
  });
  const focus = (await ann.as("loom-focus", { room: shared.room, minutes: 25 }))
    .body;
  const waiting = (
    await ann.as("heat-create", { event: "ring-rally/gate-2", checkpoints: 1 })
  ).body;
  await ben.as("heat-join", { code: waiting.code });
  const h = (
    await cat.as("heat-create", { event: "ring-rally/gate-1", checkpoints: 1 })
  ).body;
  await ann.as("heat-join", { code: h.code });
  const T = (await cat.as("heat-start", { heat: h.heat })).body.starts;
  s.at(T + 4000);
  await ann.as("heat-pass", { heat: h.heat, cp: 1 });
  const exported = (await ann.as("export")).body;
  assert.equal(exported.loomRooms.length, 2);
  assert.equal(exported.loomMessages[0].text, "mine");
  assert.equal(exported.heats.find((x) => x.id === h.heat).finish, 4000);

  assert.equal(
    (await ann.as("delete", { confirm: "delete my account" })).status,
    200,
  );
  const view = await state(ben, shared.room);
  assert.deepEqual(
    view.members.map((m) => [m.pilot, m.role]),
    [[ben.pilot, "owner"]],
  );
  assert.deepEqual(view.messages, []);
  assert.deepEqual(view.pins, []);
  assert.equal(
    s.sql
      .prepare("SELECT COUNT(*) AS n FROM loom_rooms WHERE id=?")
      .get(alone.room).n,
    0,
  );
  const left = s.sql
    .prepare("SELECT COUNT(*) AS n FROM loom_members WHERE pilot=?")
    .get(ann.pilot).n;
  assert.equal(left, 0);
  assert.match(
    s.sql.prepare("SELECT starter FROM loom_focus WHERE id=?").get(focus.block)
      .starter,
    /^deleted-/,
  );
  const handed = (await ben.as("heat-state", { heat: waiting.heat })).body;
  assert.equal(
    handed.host,
    ben.pilot,
    "an unstarted heat passes to the next racer",
  );
  assert.deepEqual(
    handed.racers.map((r) => r.pilot),
    [ben.pilot],
  );
  const result = (await cat.as("heat-state", { heat: h.heat })).body.racers;
  assert.equal(result[0].finish, 4000, "the race result stays for the others");
  assert.match(result[0].pilot, /^deleted-/);
  s.at(null);
});
