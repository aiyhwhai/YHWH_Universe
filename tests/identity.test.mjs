import { test } from "node:test";
import assert from "node:assert/strict";
import { alias, validGuest } from "../src/room.js";
import { account, verifyPhantom } from "../src/session.js";
import { environments } from "../src/environments.js";

test("verified callsigns follow the pilot across different guest sessions", () => {
  const pilot = "0".repeat(21) + "ac9";
  const guest = {
    id: "1".repeat(24),
    seq: 1,
    age: 10,
    p: 0,
    zone: 0,
    pose: 0,
    trail: 0,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    lean: 0,
  };
  assert.ok(validGuest(guest));
  assert.ok(validGuest({ ...guest, pilot }));
  assert.equal(alias({ ...guest, pilot }), "✓ Nova AC9");
  assert.equal(
    alias({ pilot, id: "2".repeat(24) }),
    alias({ ...guest, pilot }),
  );
  assert.ok(!validGuest({ ...guest, pilot: "✓ Nova AC9" }));
  assert.notEqual(alias(guest), alias({ ...guest, pilot }));
});

function fixture(t) {
  const publicKey = {
    toBytes: () => new Uint8Array(32),
    toString: () => "1".repeat(32),
  };
  const original = globalThis.fetch;
  const nonce = "a".repeat(64),
    issued = Date.now(),
    expires = issued + 300000;
  const challenge = {
    nonce,
    expires,
    message: [
      // Outside a browser the game uses production (src/environments.js).
      new URL(environments.production.site).host +
        " wants you to sign in with your Solana account:",
      publicKey.toString(),
      "",
      "Sign in to RocketSheep Odyssey. This message does not authorize a transaction.",
      "",
      "URI: " + environments.production.site,
      "Version: 1",
      "Chain ID: mainnet",
      "Nonce: " + nonce,
      "Issued At: " + new Date(issued).toISOString(),
      "Expiration Time: " + new Date(expires).toISOString(),
    ].join("\n"),
  };
  const calls = [];
  globalThis.fetch = async (_, options) => {
    calls.push(JSON.parse(options.body).op);
    return Response.json(challenge);
  };
  t.after(() => {
    globalThis.fetch = original;
  });
  const wallet = {
    publicKey,
    connect: async () => ({ publicKey }),
    signMessage: async () => {
      calls.push("sign");
      return { publicKey, signature: new Uint8Array(64) };
    },
  };
  return { wallet, calls, challenge };
}
test("a modified statement never reaches the wallet", async (t) => {
  const { wallet, calls, challenge } = fixture(t);
  challenge.message += " extra content";
  await assert.rejects(
    verifyPhantom(wallet, () => true),
    /challenge/,
  );
  assert.deepEqual(calls, ["challenge"]);
  assert.equal(account(), null);
});
test("switching wallets during a prompt cancels verification", async (t) => {
  const { wallet, calls } = fixture(t);
  wallet.publicKey = { toBytes: () => new Uint8Array(32).fill(1) };
  await assert.rejects(
    verifyPhantom(wallet, () => true),
    /changed/,
  );
  assert.deepEqual(calls, ["challenge", "sign"]);
  assert.equal(account(), null);
});
test("closing the account menu cancels pending signature requests", async (t) => {
  const { wallet, calls } = fixture(t);
  await verifyPhantom(wallet, () => !calls.length);
  assert.deepEqual(calls, ["challenge"]);
});
