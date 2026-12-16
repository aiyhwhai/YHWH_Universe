import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "./worker/index.js";
import { playStroke } from "./worker/snooker-stroke.js";
const sql = new DatabaseSync(":memory:");
for (const file of ["0000_flock", "0001_screen", "0002_social", "0003_accounts", "0004_moonpool", "0005_screen_invites", "0008_snooker"])
  sql.exec(readFileSync(`drizzle/${file}.sql`, "utf8"));
const DB = {
  prepare(q) {
    return {
      bind:
        (...args) =>
        () => ({ results: sql.prepare(q).all(...args) }),
    };
  },
  batch(q) {
    return q.map((f) => f());
  },
};
const call = async (n, op = "read", extra = {}, room = "SNOOK1") => {
  const reply = await worker.fetch(
    new Request("https://example.test/v1/snooker", {
      method: "POST",
      headers: { Origin: "https://aiyhwhai.github.io", "Content-Type": "text/plain" },
      body: JSON.stringify({ secret: String(n).repeat(64), room, op, ...extra }),
    }),
    { DB },
  );
  assert.equal(reply.status, 200);
  const text = await reply.text();
  assert(!text.includes(String(n).repeat(64)), "a seat secret leaked");
  return JSON.parse(text);
};
const breakOff = { angle: Math.atan2(889 + 40 - (889 + 160), 2700 - 737), power: 0.55, top: 0, side: 0.3, cue: [737, 889 + 160] };

test("two seats, a spectator and one authoritative stroke", async () => {
  assert.equal((await call(1, "join")).seat, 0);
  const second = await call(2, "join");
  assert.equal(second.seat, 1);
  assert.equal((await call(3, "join")).error, "full");
  const rev = second.rev;
  assert.equal((await call(2, "strike", { rev, input: breakOff })).error, "turn");
  assert.equal((await call(3, "strike", { rev, input: breakOff })).error, "seat");
  // Out of the D, or no cue ball position while in hand.
  assert.equal((await call(1, "strike", { rev, input: { ...breakOff, cue: [900, 889] } })).error, "invalid");
  assert.equal((await call(1, "strike", { rev, input: { ...breakOff, cue: undefined } })).error, "invalid");
  assert.equal((await call(1, "strike", { rev, input: { ...breakOff, power: 3 } })).error, "invalid");
  const both = await Promise.all([call(1, "strike", { rev, input: breakOff }), call(1, "strike", { rev, input: breakOff })]);
  assert.deepEqual(both.map((r) => r.error).sort(), ["", "stale"]);
  const watcher = await call(3);
  assert.equal(watcher.seat, -1);
  assert.equal(watcher.frame.strokes, 1);
  assert(watcher.replay && watcher.replay.duration > 400);
  // The replay replays: the spectator reaches the same frame from the same stroke.
  const again = playStroke(watcher.replay.from, watcher.replay.input);
  assert.deepEqual(JSON.parse(JSON.stringify(again.next)), watcher.frame);
  assert.deepEqual(watcher.frame, (await call(2)).frame);
  // A stroke cannot land while the last one is still rolling.
  const live = await call(watcher.frame.turn + 1);
  const early = await call(watcher.frame.turn + 1, "strike", { rev: live.rev, input: { angle: 0, power: 0.3 } });
  assert.equal(early.error, "turn");
});

test("fouls are answered by the incoming player and frames can be replayed", async () => {
  const room = "SNOOK2";
  await call(4, "join", {}, room);
  let s = await call(5, "join", {}, room);
  // A stroke into nothing is a foul: the cue ball misses every red.
  s = await call(4, "strike", { rev: s.rev, input: { angle: Math.PI, power: 0.1, cue: [637, 989] } }, room);
  assert.equal(s.error, "");
  assert(s.frame.last.foul && s.frame.afterFoul);
  assert.equal(s.frame.turn, 1);
  const wait = s.stamp - s.now;
  assert(wait > 0);
  // Too early, then the wrong player, then the right one.
  assert.equal((await call(5, "decide", { rev: s.rev, choice: "putback" }, room)).error, "turn");
  await new Promise((r) => setTimeout(r, wait + 20));
  assert.equal((await call(4, "decide", { rev: s.rev, choice: "putback" }, room)).error, "turn");
  assert.equal((await call(5, "decide", { rev: s.rev, choice: "nonsense" }, room)).error, "invalid");
  const back = await call(5, "decide", { rev: s.rev, choice: "putback" }, room);
  assert.equal(back.error, "");
  assert.equal(back.frame.turn, 0);
  const conceded = await call(4, "decide", { rev: back.rev, choice: "concede" }, room);
  assert.equal(conceded.frame.winner, 1);
  assert.equal((await call(4, "again", { rev: conceded.rev }, room)).frame.over, true);
  const rematch = await call(5, "again", { rev: conceded.rev }, room);
  assert.equal(rematch.frame.strokes, 0);
  assert.equal(rematch.frame.turn, 1, "the other player breaks off the rematch");
});

test("a leaving player frees the seat and resets the frame", async () => {
  const room = "SNOOK3";
  await call(6, "join", {}, room);
  const s = await call(7, "join", {}, room);
  await call(6, "strike", { rev: s.rev, input: breakOff }, room);
  const left = await call(6, "leave", {}, room);
  assert.equal(left.seat, -1);
  assert.equal(left.frame.strokes, 0);
  assert.deepEqual(left.players, [false, true]);
  assert.equal((await call(8, "join", {}, room)).seat, 0);
  const bad = await worker.fetch(
    new Request("https://example.test/v1/snooker", {
      method: "POST",
      headers: { Origin: "https://aiyhwhai.github.io" },
      body: JSON.stringify({ secret: "9".repeat(64), room: "bad", op: "read" }),
    }),
    { DB },
  );
  assert.equal(bad.status, 400);
});
