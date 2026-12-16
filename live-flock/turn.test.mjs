// ICE servers for Loomworks calls: STUN by default, TURN credentials minted
// per request from the Worker's settings, only for room members.
import test from "node:test";
import assert from "node:assert/strict";
import { server } from "./testing/pilot.mjs";
import { iceFor, turnProvider, cleanIce, publicStun, iceLimits } from "./worker/turn.js";

async function makeRoom(s) {
  const [ann, ben] = [await s.signIn(), await s.signIn()];
  const made = (await ann.as("loom-create", { name: "Desk" })).body;
  return { ann, ben, room: made.room };
}

test("a member gets public STUN when no relay is set up; others get nothing", async () => {
  const s = server();
  const { ann, ben, room } = await makeRoom(s);
  const r = await ann.as("loom-ice", { room });
  assert.equal(r.status, 200);
  assert.equal(r.body.provider, "stun");
  assert.deepEqual(r.body.iceServers, publicStun);
  assert.equal((await ben.as("loom-ice", { room })).status, 404, "not a member");
  assert.equal((await ann.as("loom-ice", { room: "nope" })).status, 400);
  const young = await s.signIn(undefined, { birth: "2015-01" });
  assert.equal((await young.as("loom-ice", { room })).status, 403, "under 16: no calls at all");
});

test("a fixed TURN login is passed as set", async () => {
  const env = { TURN_URLS: "turn:relay.example.org:3478", TURN_USERNAME: "u", TURN_CREDENTIAL: "p" };
  const r = await iceFor(env);
  assert.equal(r.provider, "static");
  assert.deepEqual(r.iceServers, [{ urls: ["turn:relay.example.org:3478"], username: "u", credential: "p" }]);
});

test("Cloudflare TURN: credentials minted by its API, cleaned, with STUN if it fails", async () => {
  const env = { TURN_KEY_ID: "key1", TURN_KEY_API_TOKEN: "tok" };
  assert.equal(turnProvider(env), "cloudflare");
  let asked;
  const ok = async (url, init) => {
    asked = { url, init };
    return new Response(
      JSON.stringify({
        iceServers: [
          { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.cloudflare.com:443"] },
          {
            urls: ["turn:turn.cloudflare.com:3478?transport=udp", "turns:turn.cloudflare.com:443?transport=tcp", "javascript:alert(1)"],
            username: "abc",
            credential: "xyz",
          },
          { urls: "turn:turn.cloudflare.com:80?transport=tcp" }, // no login: dropped
        ],
      }),
      { status: 201 },
    );
  };
  const r = await iceFor(env, ok);
  assert.equal(asked.url, "https://rtc.live.cloudflare.com/v1/turn/keys/key1/credentials/generate-ice-servers");
  assert.equal(asked.init.headers.Authorization, "Bearer tok");
  assert.deepEqual(JSON.parse(asked.init.body), { ttl: iceLimits.ttl }, "nothing about the player is sent");
  assert.equal(r.provider, "cloudflare");
  assert.deepEqual(r.iceServers, [
    { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.cloudflare.com:443"] },
    { urls: ["turn:turn.cloudflare.com:3478?transport=udp", "turns:turn.cloudflare.com:443?transport=tcp"], username: "abc", credential: "xyz" },
  ]);
  const down = await iceFor(env, async () => {
    throw new Error("offline");
  });
  assert.equal(down.provider, "stun");
  assert.deepEqual(down.iceServers, publicStun);
  const refused = await iceFor(env, async () => new Response("{}", { status: 401 }));
  assert.equal(refused.provider, "stun");
  assert.equal(cleanIce("x"), null);
});
