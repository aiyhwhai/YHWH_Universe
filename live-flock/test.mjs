import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "./worker/index.js";
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("drizzle/0000_flock.sql", "utf8"));
sql.exec(readFileSync("drizzle/0001_screen.sql", "utf8"));
sql.exec(readFileSync("drizzle/0002_social.sql", "utf8"));
sql.exec(readFileSync("drizzle/0003_accounts.sql", "utf8"));
const DB = {
  prepare(q) {
    return {
      bind:
        (...args) =>
        () => ({
          results: sql
            .prepare(q.replaceAll(/\?(\d)/g, (_, n) => "$" + n))
            .all(
              ...(q.includes("?1")
                ? [Object.fromEntries(args.map((a, i) => ["$" + (i + 1), a]))]
                : args),
            ),
        }),
    };
  },
  batch(q) {
    return q.map((f) => f());
  },
};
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
const call = (n, seq = 1, s = state) =>
  worker.fetch(
    new Request("https://example.test/v1", {
      method: "POST",
      headers: { Origin: "https://aiyhwhai.github.io" },
      body: JSON.stringify({
        token: n.toString(16).padStart(64, "0"),
        state: s,
        seq,
      }),
    }),
    { DB },
  );
test("identity, isolation, expiry, untrusted packets and disconnect", async () => {
  const a = await (await call(1)).json();
  assert(a.id);
  const b = await (
    await call(2, 1, {
      ...state,
      link: { to: a.id, key: "b".repeat(16), phase: 1 },
      secret: "never",
    })
  ).json();
  assert.equal(b.peers[0].id, a.id);
  const c = await (await call(3)).json();
  assert(
    !JSON.stringify(c).includes("secret") &&
      !JSON.stringify(c).includes("link"),
  );
  assert.equal(
    (await (await call(1, 2)).json()).peers.find((x) => x.id === b.id).link
      .phase,
    1,
  );
  assert.equal((await call(4, 1, { ...state, x: -500 })).status, 400);
  for (let i = 4; i <= 12; i++)
    assert.equal((await (await call(i)).json()).room, 1);
  assert.equal((await (await call(13)).json()).room, 2);
  await call(1, 3, null);
  assert.equal((await (await call(14)).json()).room, 1);
  sql.exec("update flock set seen=0");
  assert.equal((await (await call(5, 3)).json()).peers.length, 0);
});
test("an unlocked wild pilot can appear in the lobby and unknown models are rejected", async () => {
  sql.exec("delete from flock");
  assert.equal((await call(16, 1, { ...state, p: 19 })).status, 200);
  const { peers } = await (await call(17)).json();
  assert.equal(peers[0].p, 19);
  assert.equal((await call(18, 1, { ...state, p: 20 })).status, 400);
});
test("visible gear and private bounded Lyra and arena frames", async () => {
  sql.exec("delete from flock");
  const a = await (await call(1)).json();
  const link = {
    to: a.id,
    key: "c".repeat(16),
    phase: 3,
    mode: 2,
    d: [4, 1, -240, 51, 2],
  };
  const b = await (await call(2, 1, { ...state, gear: [5, 4], link })).json();
  const observer = (await (await call(3)).json()).peers.find(
    (p) => p.id === b.id,
  );
  assert.deepEqual(observer.gear, [5, 4]);
  assert.equal(observer.link, undefined);
  assert.deepEqual(
    (await (await call(1, 2)).json()).peers.find((p) => p.id === b.id).link,
    link,
  );
  for (const change of [
    { gear: [6, 0] },
    { gear: [0, 5] },
    { gear: "0" },
    { link: { ...link, d: [null] } },
    { link: { ...link, mode: 4 } },
    { link: { ...link, d: Array(351).fill(1) } },
  ])
    assert.equal((await call(4, 1, { ...state, ...change })).status, 400);
  assert.equal(
    (await call(4, 1, { ...state, link: { ...link, mode: 1, d: [1, 2, 3] } }))
      .status,
    200,
  );
});
test("YouTube Planet shares one ephemeral video clock across rooms", async () => {
  sql.exec("DELETE FROM flock");
  const watch = (user, screen = {}) =>
    call(user, 1, { ...state, z: -248, screen });
  const open = await (await watch(17)).json();
  assert.equal(open.screen.video, "kj2qdrFnrYg");
  assert.ok(open.screen.open);
  const tick = {
    action: "tick",
    position: 35,
    video: open.screen.video,
    mix: true,
    version: open.screen.version,
  };
  const a = await (await watch(18, tick)).json();
  assert.ok(a.screen.lead);
  const b = await (await watch(19, { ...tick, position: 999 })).json();
  assert.ok(!b.screen.lead && b.screen.position < 37);
  const command = {
    ...tick,
    action: "tune",
    mix: false,
    video: "abc_def-012",
    position: 0,
  };
  const c = await (await watch(20, command)).json();
  assert.equal(c.screen.video, command.video);
  assert.ok(c.screen.lead && c.screen.version > open.screen.version);
  for (let i = 21; i <= 29; i++) await call(i);
  const d = await (
    await watch(30, { ...command, video: "xyz_def-012" })
  ).json();
  assert.notEqual(d.room, open.room);
  assert.equal(d.screen.video, command.video);
  const e = await (
    await watch(31, {
      ...command,
      video: "xyz_def-012",
      version: c.screen.version,
    })
  ).json();
  assert.equal(e.screen.video, command.video);
  const outside = await (await call(32)).json();
  assert.ok(!outside.screen && outside.peers.every((p) => !p.screen));
  assert.equal((await call(33, 1, { ...state, screen: {} })).status, 400);
  assert.equal(
    (await watch(34, { ...command, video: "invalid!" })).status,
    400,
  );
  sql.exec("UPDATE concert SET seen=0");
  assert.equal(
    (await (await watch(35)).json()).screen.video,
    open.screen.video,
  );
});

test("temporary room messages have server identities, length limits, throttling and expiry", async () => {
  sql.exec("DELETE FROM flock;DELETE FROM chatter");
  const send = (n, c, chat) =>
    call(n, c, { ...state, chat: { after: 0, ...chat } });
  const msg = { message: "Hi, ready to race?", nonce: "a".repeat(12) };
  const a = await (await send(1, 1, msg)).json();
  assert.equal(a.ack, 1);
  const b = await (await send(2, 1)).json();
  assert.equal(b.chat[0].sender, a.id);
  assert.equal(b.chat[0].message, msg.message);
  assert.equal(
    (await (await send(3, 1, { after: b.chat[0].n })).json()).chat.length,
    0,
  );
  const blocked = await (
    await send(1, 2, { ...msg, nonce: "b".repeat(12) })
  ).json();
  assert(!blocked.ack);
  assert.equal(
    (await send(3, 2, { ...msg, message: "x".repeat(161) })).status,
    400,
  );
  assert.equal(
    (await send(3, 3, { ...msg, message: "\u202ebad" })).status,
    400,
  );
  for (let i = 4; i <= 12; i++) await call(i);
  assert.equal((await (await send(13, 1)).json()).chat.length, 0);
  sql.exec("UPDATE chatter SET sent=0");
  assert.equal((await (await send(1, 3)).json()).chat.length, 0);
});
test("only opted-in audio peers with matching room and session get signaling", async () => {
  sql.exec("DELETE FROM flock; DELETE FROM signal");
  const voice = { key: "b".repeat(16), muted: false };
  const other = { key: "a".repeat(16), muted: true };
  const a = await (await call(1, 1, { ...state, voice })).json();
  const signal = {
    to: a.id,
    key: voice.key,
    call: "d".repeat(16),
    sdp: "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n",
  };
  assert.equal((await call(2, 1, { ...state, signal })).status, 400);
  assert.equal(
    (
      await call(2, 2, {
        ...state,
        voice: other,
        signal: { ...signal, sdp: signal.sdp + "m=video 9\r\n" },
      })
    ).status,
    400,
  );
  const b = await (await call(2, 3, { ...state, voice: other, signal })).json();
  assert.equal(b.sent, 1);
  assert.equal(
    (await (await call(3, 1, { ...state, voice })).json()).signals.length,
    0,
  );
  const result = await (await call(1, 2, { ...state, voice })).json();
  assert.equal(result.signals[0].from, b.id);
  assert.equal(result.signals[0].sdp, signal.sdp);
  assert(!JSON.stringify(result.peers).includes("sdp"));
  assert.equal(
    (await (await call(1, 3, { ...state, voice: other })).json()).signals
      .length,
    0,
  );
  await call(2, 4, null);
  assert.equal(sql.prepare("SELECT count(*) n FROM signal").get().n, 0);
});

test("audio fallback is bounded, addressed and excluded from ordinary room reads", async () => {
  sql.exec("DELETE FROM flock");
  const voice = { key: "c".repeat(16), muted: false, pub: "a".repeat(88) };
  const a = await (await call(1, 1, { ...state, voice })).json();
  const b = await (await call(2, 1, { ...state, voice })).json();
  const packet = {
    n: 123,
    body: "q".repeat(2752),
    keys: [
      [a.id, "x".repeat(80)],
      [b.id, "y".repeat(80)],
    ],
  };
  const c = await (
    await call(3, 1, { ...state, voice, speech: [packet] })
  ).json();
  assert(c.id);
  const frame = await (await call(1, 2, { ...state, voice })).json();
  const packets = frame.peers.find((p) => p.id === c.id).speech;
  assert.deepEqual(packets, [
    { n: packet.n, body: packet.body, key: "x".repeat(80) },
  ]);
  const outside = await (await call(4)).json();
  assert(outside.peers.every((p) => !p.speech));
  assert.equal(
    (
      await call(5, 1, {
        ...state,
        voice,
        speech: [{ ...packet, body: "long".repeat(5555) }],
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call(6, 1, {
        ...state,
        voice: { ...voice, muted: true },
        speech: [packet],
      })
    ).status,
    400,
  );
});
test("traveling listeners get the same clock, tuning stays on the island", async () => {
  sql.exec("DELETE FROM flock;DELETE FROM concert");
  const home = await (
    await call(501, 1, { ...state, z: -248, screen: {} })
  ).json();
  const tune = {
    version: home.screen.version,
    action: "tune",
    video: "newTrack123",
    position: 0,
    mix: false,
  };
  const radio = { ...state, zone: 4, listening: true, screen: {} };
  assert.equal((await call(502, 1, { ...radio, screen: tune })).status, 400);
  const stage = await (
    await call(503, 1, { ...state, z: -248, screen: tune })
  ).json();
  const result = await (await call(504, 1, radio)).json();
  assert.equal(result.screen.version, stage.screen.version);
  assert.equal(result.screen.video, tune.video);
  assert.equal((await call(505, 1, { ...state, screen: {} })).status, 400);
  assert(!result.peers.some((p) => p.listening || p.screen));
});
test("project offers are optional, room-scoped and limited to predefined contributions", async () => {
  sql.exec("DELETE FROM flock");
  const a = await (
    await call(601, 1, { ...state, help: 0, resource: "private" })
  ).json();
  const b = await (await call(602, 1, { ...state, help: 11 })).json();
  assert.equal(b.peers[0].id, a.id);
  assert.equal(b.peers[0].help, 0);
  assert.equal(b.peers[0].resource, undefined);
  assert.equal((await call(603, 1, { ...state, help: 12 })).status, 400);
  assert.equal((await call(603, 1, { ...state, help: "abc" })).status, 400);
  await call(601, 2, null);
  assert.equal((await (await call(604)).json()).peers.length, 1);
});

test("arcade heats accept bounded numbers only and stay with the guest", async () => {
  sql.exec("delete from flock");
  const heat = [0, 1, 1, 0, 16143, 13, 562, 50.2, 0, 1, -1.2, -2.61, 0, 111];
  assert.equal((await call(501, 1, { ...state, zone: 4, heat })).status, 200);
  const other = await (await call(502)).json();
  assert.deepEqual(other.peers[0].heat, heat);
  for (const bad of [
    {},
    heat.slice(0, 10),
    [...heat, 1],
    heat.with(5, "11"),
    heat.with(4, 0),
    heat.with(9, 999999),
    heat.with(12, -1),
  ])
    assert.equal((await call(503, 1, { ...state, heat: bad })).status, 400);
});

test("isolated exchange pins loader and supplies neither a wallet nor an amount", async () => {
  const response = await worker.fetch(
    new Request("https://example.test/exchange?buy=bogus"),
  );
  assert.match(
    response.headers.get("Content-Security-Policy"),
    /frame-ancestors https:\/\/aiyhwhai.github.io;/,
  );
  const html = await response.text();
  assert.match(html, /sha384-/);
  assert.match(
    html,
    /initialOutputMint:"2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump"/,
  );
  assert.doesNotMatch(
    html,
    /bogus|initialAmount|passthroughWalletContextState|autoConnect:true/,
  );
});
