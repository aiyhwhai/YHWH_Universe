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

sql.exec(readFileSync("drizzle/0004_moonpool.sql", "utf8"));
const play = async (n, op = "read", extra = {}) => {
  const reply = await worker.fetch(
    new Request("https://example.test/v1/pool", {
      method: "POST",
      headers: { Origin: "https://aiyhwhai.github.io" },
      body: JSON.stringify({
        secret: String(n).repeat(64),
        room: "ROOM11",
        op,
        ...extra,
      }),
    }),
    { DB },
  );
  assert.equal(reply.status, 200);
  const txt = await reply.text();
  assert(!txt.includes("1".repeat(64)));
  return JSON.parse(txt);
};
test("two seats, spectator, one authoritative shot and consistent replay under concurrency", async () => {
  assert.equal((await play(1, "join")).seat, 0);
  const { rev, seat } = await play(2, "join");
  assert.equal(seat, 1);
  assert.equal((await play(3, "join")).error, "full");
  const extra = { rev, shot: { angle: 0, power: 1 } };
  const strike = (n) => play(n, "strike", extra);
  assert.equal((await strike(2)).error, "turn");
  assert.equal((await strike(3)).error, "seat");
  assert.equal(
    (await play(1, "strike", { rev, shot: { angle: null, power: 1 } })).error,
    "invalid",
  );
  const outcomes = await Promise.all([strike(1), strike(1)]);
  assert.deepEqual(outcomes.map((x) => x.error).sort(), ["", "stale"]);
  const spectator = await play(3);
  assert.equal(spectator.state.n, 1);
  assert.equal(spectator.seat, -1);
  assert(spectator.replay.duration > 300);
  assert.deepEqual(spectator.state, (await play(2)).state);
  await play(1, "leave");
  assert.equal((await play(3, "join")).seat, 0);
  assert.equal((await play(3)).state.n, 0);
});

sql.exec(readFileSync("drizzle/0005_screen_invites.sql", "utf8"));
test("only one spectator can claim an invite, only the host can read or end the answer", async () => {
  const id = "a".repeat(64),
    owner = "b".repeat(64),
    data = "c".repeat(100);
  const post = (op, extra = {}) =>
    worker.fetch(
      new Request("https://example.test/v1/screen", {
        method: "POST",
        headers: { Origin: "https://aiyhwhai.github.io" },
        body: JSON.stringify({ id, op, ...extra }),
      }),
      { DB },
    );
  assert.equal((await post("offer", { owner, data: "bad" })).status, 400);
  assert.equal((await post("offer", { owner, data })).status, 200);
  assert.deepEqual(await (await post("read")).json(), { offer: data });
  assert.equal((await post("offer", { owner, data })).status, 410);
  const race = await Promise.all([
    post("answer", { data }),
    post("answer", { data }),
  ]);
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 410]);
  assert.equal((await post("read")).status, 410);
  assert.equal((await post("poll", { owner: id })).status, 410);
  assert.equal((await post("stop", { owner: id })).status, 410);
  assert.deepEqual(await (await post("poll", { owner })).json(), {
    answer: data,
  });
  assert.equal((await post("stop", { owner })).status, 200);
  assert.equal((await post("poll", { owner })).status, 410);
  await post("offer", { owner, data });
  sql.exec("UPDATE screen_invites SET expires=0");
  assert.equal((await post("read")).status, 410);
});
