// Live checks against a deployed Live Flock (build list A3, A7, T06, T40).
//
//   node live-flock/testing/remote.mjs <base> <game origin> [release] [--keep]
//   node live-flock/testing/remote.mjs https://live-flock-staging.rocketsheep.workers.dev \
//     https://fleecefall-staging.rocketsheep.workers.dev
//
// It signs in throwaway pilots with Phantom keys made up on the spot and runs
// every server feature the game uses: rooms, the ledger and rewards, cloud
// save with a restore on a second device, friends, safety, boards, goals,
// island visits, Loomworks rooms, live heats, age rules, Moonpool, snooker
// and the shared screen. It then deletes the pilots it made, unless --keep
// (the rollback drill keeps one to restore later; it prints its key).
// With `release` it also checks that /health reports that commit.
// Prints one line per check and exits non-zero on the first failure.
import assert from "node:assert/strict";
import { server } from "./pilot.mjs";
import { freshSave } from "../../src/save/schema.js";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const keep = process.argv.includes("--keep");
const [base, origin, release] = args;
if (!/^(https:\/\/[\w.-]+|http:\/\/localhost:\d+)$/.test(base || "") || !/^https?:\/\/[\w.:-]+$/.test(origin || "")) {
  console.error("usage: remote.mjs <base> <game origin> [release] [--keep]");
  process.exit(2);
}

// A stand-in for the Worker that forwards each request to the deployment.
const remote = {
  async fetch(request) {
    const url = new URL(request.url);
    const response = await fetch(base + url.pathname, {
      method: request.method,
      headers: request.headers,
      body: request.method === "GET" ? undefined : await request.text(),
    });
    return response;
  },
};
const s = server({ worker: remote, origin });
const results = [];
async function check(name, fn) {
  const start = Date.now();
  try {
    const note = await fn();
    results.push({ name, ok: true, ms: Date.now() - start });
    console.log(`PASS ${name} (${Date.now() - start} ms)${note ? " · " + note : ""}`);
  } catch (e) {
    console.log(`FAIL ${name}: ${e.message}`);
    results.push({ name, ok: false, error: e.message });
    await cleanup();
    process.exit(1);
  }
}
const post = (path, body, from = origin) =>
  fetch(base + path, {
    method: "POST",
    headers: { Origin: from, "Content-Type": "text/plain" },
    body: JSON.stringify(body),
  });
const made = [];
async function cleanup() {
  if (keep) return;
  for (const p of made.splice(0))
    await p.as("delete", { confirm: "delete my account" }).catch(() => {});
}
const hex = (n) => crypto.getRandomValues(new Uint8Array(n)).reduce((s, b) => s + b.toString(16).padStart(2, "0"), "");

await check("health names the environment and release", async () => {
  const h = await (await fetch(base + "/health")).json();
  assert.equal(h.ok, true);
  if (release) assert.equal(h.release, release);
  return `${h.environment} ${String(h.release).slice(0, 7)}`;
});

await check("only the game's origin may call the service", async () => {
  assert.equal((await post("/v1/account", { op: "options" }, "https://evil.example")).status, 403);
  const ok = await post("/v1/account", { op: "options" });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("access-control-allow-origin"), origin);
});

await check("the Buy Wool desk is off and no payment runs", async () => {
  const p = await s.signIn();
  made.push(p);
  assert.equal((await p.as("desk")).status, 404);
  assert.equal((await p.as("buy-quote", { pack: "small" })).status, 404);
});

let pilot, friend, pair;
await check("Phantom sign-in and the age question", async () => {
  pair = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
  pilot = await s.signIn(pair);
  friend = await s.signIn();
  made.push(pilot, friend);
  assert.match(pilot.session, /^[0-9a-f]{64}$/);
  const me = (await pilot.as("me")).body;
  assert.equal(me.pilot ?? pilot.pilot, pilot.pilot);
  const young = await s.signIn(undefined, { birth: "2015-01" });
  made.push(young);
  assert.equal((await young.as("me")).body.error, "age");
});

await check("guest rooms: two guests meet in one room and leave", async () => {
  const state = { p: 1, zone: 0, pose: 0, x: 0, y: 0, z: 0, yaw: 0, lean: 0, trail: 1 };
  const a = hex(32), b = hex(32);
  const first = await s.relay(a, 1, state);
  assert.equal(first.status, 200);
  await s.relay(b, 1, { ...state, x: 3 });
  const again = await s.relay(a, 2, state);
  assert(again.body.peers.length >= 1, "the other guest is visible");
  assert.equal(again.body.room, first.body.room);
  return `room ${first.body.room}`;
});

await check("Wool ledger: carry, spend, reward claim", async () => {
  const carry = await pilot.as("carry", { save: "s-" + hex(8), rev: 1, wool: 40000, items: [] });
  assert.equal(carry.body.balance, 40000);
  const buy = await pilot.as("spend", { id: "remote-buy-1", item: "vehicle/puff", revision: 1 });
  assert.deepEqual([buy.status, buy.body.balance], [200, 10000]);
  const again = await pilot.as("spend", { id: "remote-buy-1", item: "vehicle/puff", revision: 1 });
  assert.equal(again.body.balance, 10000, "a retried spend applies once");
  const paid = await pilot.as("claim", {
    claims: [{ id: "remote-run-1", kind: "finish", ref: "ring-rally/gate-1", result: { tier: 1, time: 90000 } }],
  });
  assert.equal(paid.body.balance, 16500);
  const history = (await pilot.as("history")).body;
  const balances = history.rows.map((r) => r.balance);
  assert.deepEqual([balances[0], balances.at(-1)], [16500, 40000]);
});

let saved;
await check("cloud save: push on one device, restore on another (T06)", async () => {
  saved = freshSave();
  saved.fleecefall = { ...(saved.fleecefall || {}), tufts: 7 };
  const pushed = await pilot.as("push", { save: saved, base: 0 });
  assert.equal(pushed.body.version, 1);
  // A second device: a fresh sign-in with the same wallet key.
  const device = await s.signIn(pair, { birth: null });
  const pulled = (await device.as("pull")).body;
  assert.equal(pulled.save.id, saved.id);
  assert(pulled.save.garage.vehicles.puff, "server-owned items come back with the copy");
  assert.equal(pulled.version, 1);
  // A stale device cannot overwrite a newer copy.
  const second = { ...pulled.save, fleecefall: { ...pulled.save.fleecefall, tufts: 9 } };
  assert.equal((await device.as("push", { save: second, base: 1 })).body.version, 2);
  const stale = await pilot.as("push", { save: saved, base: 1 });
  assert.notEqual(stale.status, 200, "a stale push is refused");
  // Starting a different game over it can be undone: the copy comes back.
  const other = freshSave();
  assert.equal((await device.as("push", { save: other, base: 2, replace: true })).body.version, 3);
  const undo = await device.as("undo", { base: 3 });
  assert.equal(undo.status, 200, JSON.stringify(undo.body).slice(0, 200));
  const back = (await pilot.as("pull")).body;
  assert.equal(back.save.id, saved.id);
  assert.equal(back.save.fleecefall.tufts, 9);
  return `save ${saved.id.slice(0, 10)}…`;
});

await check("friends, board and account export", async () => {
  const { code } = (await friend.as("me")).body;
  assert.equal((await pilot.as("friend-add", { code })).body.state, "sent");
  assert.equal((await friend.as("friend-accept", { pilot: pilot.pilot })).body.state, "friends");
  const board = await friend.as("board", { ref: "ring-rally/gate-1" });
  assert.equal(board.body.entries[0].pilot, pilot.pilot);
  assert.equal((await pilot.as("export")).body.account.pilot, pilot.pilot);
});

await check("goals, cups and island visits", async () => {
  const goals = (await pilot.as("goals")).body;
  assert.equal(goals.daily.length, 3);
  assert.equal((await friend.as("visit", { pilot: pilot.pilot })).status, 200);
});

await check("Loomworks rooms", async () => {
  const room = (await pilot.as("loom-create", { name: "Remote room" })).body;
  assert.equal((await friend.as("loom-join", { code: room.code })).body.room, room.room);
  assert.equal((await friend.as("loom-state", { room: room.room })).body.members.length, 2);
  // Voice relay for members (worker/turn.js). With EXPECT_TURN set, the
  // server must hand out Cloudflare TURN credentials, which proves its
  // TURN_KEY_ID and TURN_KEY_API_TOKEN secrets work; without, STUN will do.
  const ice = await friend.as("loom-ice", { room: room.room });
  assert.equal(ice.status, 200, JSON.stringify(ice.body));
  assert(ice.body.iceServers.length > 0);
  const urls = ice.body.iceServers.flatMap((s) => [].concat(s.urls));
  if (process.env.EXPECT_TURN) {
    assert.equal(ice.body.provider, "cloudflare");
    assert(urls.some((u) => u.startsWith("turn:") || u.startsWith("turns:")), urls.join(" "));
    assert(ice.body.ttl >= 3600, String(ice.body.ttl));
  }
  return `voice relay: ${ice.body.provider}, ${urls.length} addresses, ttl ${ice.body.ttl} s`;
});

await check("live heats", async () => {
  const heat = (await pilot.as("heat-create", { event: "ring-rally/gate-1", checkpoints: 2 })).body;
  assert.equal((await friend.as("heat-join", { code: heat.code })).body.heat, heat.heat);
});

await check("safety: mute, block and unblock (blocking ends the friendship)", async () => {
  assert.equal((await pilot.as("mute", { pilot: friend.pilot })).status, 200);
  assert.equal((await pilot.as("block", { pilot: friend.pilot })).status, 200);
  const shields = (await pilot.as("shields")).body;
  assert(JSON.stringify(shields).includes(friend.pilot));
  assert.equal((await pilot.as("unblock", { pilot: friend.pilot })).status, 200);
  assert.equal((await pilot.as("unmute", { pilot: friend.pilot })).status, 200);
});

await check("Moonpool house table", async () => {
  const room = hex(3).toUpperCase();
  const r = await post("/v1/pool", { secret: hex(32), room, op: "join" });
  assert.equal(r.status, 200);
  const body = await r.json();
  assert(body.seat === 0 || body.seat === 1 || "table" in body, JSON.stringify(body).slice(0, 120));
});

await check("snooker: two seats and one server-played stroke", async () => {
  const room = "R" + hex(3).toUpperCase().slice(0, 5);
  const a = hex(32), b = hex(32);
  const call = async (secret, op, extra = {}) => (await post("/v1/snooker", { secret, room, op, ...extra })).json();
  assert.equal((await call(a, "join")).seat, 0);
  const second = await call(b, "join");
  assert.equal(second.seat, 1);
  const input = { angle: Math.atan2(889 + 40 - (889 + 160), 2700 - 737), power: 0.55, top: 0, side: 0.3, cue: [737, 889 + 160] };
  assert.equal((await call(a, "strike", { rev: second.rev, input })).error, "");
  const watcher = await call(hex(32), "read");
  assert.equal(watcher.frame.strokes, 1);
  assert(watcher.replay.duration > 400);
});

await check("shared screen answers", async () => {
  const r = await post("/v1/screen", {});
  assert(r.status === 200 || r.status === 400, `status ${r.status}`);
});

await cleanup();
if (keep) console.log(`KEPT pilot ${pilot.pilot} key ${Buffer.from(await crypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("hex")}`);
console.log(`All ${results.length} live checks passed against ${base}`);
