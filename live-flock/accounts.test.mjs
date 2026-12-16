import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import worker from "./worker/index.js";
const sql = new DatabaseSync(":memory:");
// Every migration, as the live database has them.
for (const f of readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort())
  sql.exec(readFileSync("drizzle/" + f, "utf8"));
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

const auth = (payload, env = {}, origin = "https://aiyhwhai.github.io") =>
  worker.fetch(
    new Request("https://example.test/v1/account", {
      method: "POST",
      headers: { Origin: origin },
      body: JSON.stringify(payload),
    }),
    { DB, ...env },
  );
const pair = await crypto.subtle.generateKey("Ed25519", true, [
  "sign",
  "verify",
]);
const key = Buffer.from(
  await crypto.subtle.exportKey("raw", pair.publicKey),
).toString("hex");
async function proof() {
  const { message, nonce } = await (
    await auth({ op: "challenge", key, provider: "phantom" })
  ).json();
  assert(message.startsWith("aiyhwhai.github.io"));
  assert(message.includes("URI: https://aiyhwhai.github.io/HWYH/"));
  const sig = await crypto.subtle.sign(
    "Ed25519",
    pair.privateKey,
    new TextEncoder().encode(message),
  );
  return {
    op: "verify",
    key,
    provider: "phantom",
    signature: Buffer.from(sig).toString("hex"),
    nonce,
  };
}
const login = async () => await (await auth(await proof())).json();
test("only origin-bound signed challenges mint sessions, once, within the time window", async () => {
  assert.equal(
    (await auth({ op: "options" }, {}, "https://wrong.example")).status,
    403,
  );
  assert.equal(
    (await auth({ op: "challenge", provider: "google" })).status,
    400,
  );
  const msg = await proof();
  assert.equal(
    (await auth({ ...msg, signature: "0".repeat(128) })).status,
    401,
  );
  const outcomes = await Promise.all([auth(msg), auth(msg)]);
  assert.deepEqual(outcomes.map((o) => o.status).sort(), [200, 401]);
  const old = await proof();
  sql.exec("UPDATE pilot_challenges SET issued=0");
  assert.equal((await auth(old)).status, 401);
});
test("private pilots can back up one save, detect conflicts and recover after signing in again", async () => {
  const a = await login(),
    b = await login();
  assert.match(a.session, /^[0-9a-f]{64}$/);
  assert.notEqual(a.session, b.session);
  assert.equal(a.pilot, b.pilot);
  const progress = { bag: { credits: 9 }, done: ["star1"] };
  const put = { op: "save", session: a.session, progress, previous: 0 };
  const { saved } = await (await auth(put)).json();
  assert(saved > 0);
  assert.equal((await auth(put)).status, 409);
  assert.equal((await auth({ op: "logout", session: a.session })).status, 200);
  assert.equal((await auth({ op: "restore", session: a.session })).status, 401);
  assert.deepEqual(
    (await (await auth({ op: "restore", session: b.session })).json()).progress,
    progress,
  );
  assert.equal(
    (await auth({ op: "clear", previous: saved, session: b.session })).status,
    200,
  );
  assert.equal(
    (await (await auth({ op: "restore", session: b.session })).json()).progress,
    null,
  );
});
test("only a bound live guest receives the pilot callsign and it disappears on sign-out", async () => {
  const { pilot, session } = await login();
  await call(9, 1, { ...state, pilot });
  const guest = async (n) =>
    (await (await call(n)).json()).peers.find((p) => p.id === who);
  const who = (await (await call(9, 2)).json()).id;
  assert.equal((await guest(10)).pilot, undefined);
  assert.equal(
    (await auth({ op: "attach", session, guestToken: "9".padStart(64, "0") }))
      .status,
    200,
  );
  const other = await guest(11);
  assert.equal(other.pilot, pilot);
  assert(
    !JSON.stringify(other).includes(session) &&
      !JSON.stringify(other).includes(key),
  );
  await auth({ op: "logout", session });
  assert.equal((await guest(12)).pilot, undefined);
});
test("verified Google credentials require the right key, audience, issuer and one-time nonce", async () => {
  const env = { GOOGLE_CLIENT_ID: "web-test.apps.googleusercontent.com" };
  const k = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  const jwk = await crypto.subtle.exportKey("jwk", k.publicKey);
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(url, "https://www.googleapis.com/oauth2/v3/certs");
    return Response.json({ keys: [{ ...jwk, kid: "local", use: "sig" }] });
  };
  try {
    const { nonce } = await (
      await auth({ op: "challenge", provider: "google" }, env)
    ).json();
    const now = Math.floor(Date.now() / 1000);
    const google = async (overrides) => {
      const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
      const unsigned =
        enc({ alg: "RS256", kid: "local" }) +
        "." +
        enc({
          sub: "sample",
          aud: env.GOOGLE_CLIENT_ID,
          iss: "https://accounts.google.com",
          exp: now + 60,
          iat: now,
          nonce,
          ...overrides,
        });
      const sig = await crypto.subtle.sign(
        "RSASSA-PKCS1-v1_5",
        k.privateKey,
        new TextEncoder().encode(unsigned),
      );
      return auth(
        {
          op: "verify",
          provider: "google",
          nonce,
          credential: unsigned + "." + Buffer.from(sig).toString("base64url"),
        },
        env,
      );
    };
    for (const claims of [
      { iss: "wrong" },
      { nonce: "wrong" },
      { aud: "wrong" },
      { exp: now - 1 },
    ])
      assert.equal((await google(claims)).status, 401);
    assert.equal((await google({})).status, 200);
    assert.equal((await google({})).status, 401);
  } finally {
    globalThis.fetch = original;
  }
});

test("Aureus requires a signed matching wallet and a fresh confirmed aggregate for each request", async (t) => {
  const { session } = await login();
  const op = (d = {}) =>
    auth({ session, op: "aureus", key, intent: "open", ...d });
  let raw = 499999999999n,
    reads = 0,
    broken = false;
  t.mock.method(globalThis, "fetch", async (url, params) => {
    reads++;
    const {
      method,
      params: [owner, { mint }, opts],
    } = JSON.parse(params.body);
    assert.equal(method, "getTokenAccountsByOwner");
    assert.equal(mint, "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump");
    assert.equal(opts.commitment, "confirmed");
    if (broken) throw Error();
    return Response.json({
      result: {
        context: { slot: 23 },
        value: [raw, 500000000000n].map((x, i) => ({
          pubkey: "acc" + i,
          account: {
            owner: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
            data: {
              parsed: {
                type: "account",
                info: {
                  mint,
                  owner,
                  tokenAmount: { amount: String(x), decimals: 6 },
                },
              },
            },
          },
        })),
      },
    });
  });
  assert.equal((await op({ session: "" })).status, 401);
  assert.equal((await op({ key: "4".repeat(64) })).status, 403);
  assert.equal((await op({ intent: "delete" })).status, 403);
  assert.equal(
    (await op({ intent: "apply", patch: { git: "delete" } })).status,
    403,
  );
  assert.equal(reads, 0);
  assert.equal((await op()).status, 402);
  raw++;
  assert.equal((await (await op()).json()).allowed, true);
  assert.equal(
    (await op({ intent: "apply", patch: { sky: "aurora" } })).status,
    200,
  );
  raw--;
  assert.equal((await op({ intent: "undo" })).status, 402);
  assert.equal(reads, 4);
  broken = true;
  assert.equal((await op()).status, 503);
});

import { associated, balanceGate, eligible } from "./worker/gate.js";
test("Token-2022 public address derivation and failover agree with SDK", async (t) => {
  const owner = "US517G5965aydkZ46HS38QLi7UQiSojurfbQfKCELFx",
    ata = "5tBnYtANS954wXpe6jYwbGpn5JVpjkLxHiFqnKqSTXgi";
  assert.equal(await associated(owner), ata);
  assert.equal(
    await associated("11111111111111111111111111111111"),
    "1wQdpgzxLHfX8u1V3xcnr9Frut3QaRCh9SdutF8c73q",
  );
  const info = {
    owner,
    mint: "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump",
    tokenAmount: { amount: "1000000000000", decimals: 6 },
  };
  const account = {
    owner: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
    data: { parsed: { type: "account", info } },
  };
  t.mock.method(globalThis, "fetch", async (url, params) => {
    const {
      method,
      params: [addresses],
    } = JSON.parse(params.body);
    if (method === "getTokenAccountsByOwner")
      return new Response("", { status: 403 });
    assert.deepEqual(addresses, [ata]);
    return Response.json({
      result: { context: { slot: 123 }, value: [account] },
    });
  });
  assert.equal(await balanceGate(owner, {}, [ata, ata]), true);
  const entry = { account, pubkey: ata };
  assert.throws(() =>
    eligible(
      { result: { context: { slot: 2 }, value: [entry, entry] } },
      owner,
    ),
  );
  info.owner = "other";
  await assert.rejects(balanceGate(owner, {}));
  info.owner = owner;
  info.mint = "wrong";
  await assert.rejects(balanceGate(owner, {}));
  info.mint = "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump";
  info.tokenAmount.decimals = 0;
  await assert.rejects(balanceGate(owner, {}));
});

// L2: one address can't fill the shared challenge table and lock others out.
test("sign-in challenges are limited per address", async () => {
  const ask = (ip) =>
    worker.fetch(
      new Request("https://example.test/v1/account", {
        method: "POST",
        headers: {
          Origin: "https://aiyhwhai.github.io",
          "Content-Type": "text/plain",
          "CF-Connecting-IP": ip,
        },
        body: JSON.stringify({ op: "challenge", provider: "phantom", key: "ab".repeat(32) }),
      }),
      { DB },
    );
  let refused = 0;
  for (let i = 0; i < 70; i++) if ((await ask("198.51.100.7")).status === 429) refused++;
  assert.equal(refused, 10, "60 a minute from one address, then 429");
  assert.equal((await ask("198.51.100.8")).status, 200, "another address is unaffected");
  // A deployment's rate-limiting binding decides when it is there.
  const { allowed } = await import("./worker/limits.js");
  const req = new Request("https://example.test/", { headers: { "CF-Connecting-IP": "203.0.113.1" } });
  assert.equal(await allowed({ RATE_LIMIT: { limit: async () => ({ success: false }) } }, req, "challenge"), false);
  assert.equal(await allowed({}, new Request("https://example.test/"), "challenge"), true, "no address, no limit");
});
