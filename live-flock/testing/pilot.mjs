// Sign a pilot in against an in-process Worker, the way the game does with
// Phantom, and call account operations as that pilot. For tests only.
import source from "../worker/index.js";
import { memoryD1 } from "./d1.mjs";

export const origin = "https://aiyhwhai.github.io";
const defaultOrigin = origin;

// `worker` defaults to the source; pass the built bundle to test that instead.
// `env` adds Worker settings, such as the Buy Wool desk's. `origin` is the
// game origin the requests claim (testing/remote.mjs uses a deployment's).
export function server({
  worker = source,
  env: extra = {},
  origin = defaultOrigin,
  ...options
} = {}) {
  const d1 = memoryD1(options);
  const real = Date.now;
  const env = { DB: d1.DB, ...extra };
  // Send one account request. Returns { status, body }.
  async function send(payload) {
    const response = await worker.fetch(
      new Request("https://example.test/v1/account", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "text/plain" },
        body: JSON.stringify(payload),
      }),
      env,
    );
    return { status: response.status, body: await response.json() };
  }
  // Signs in and, unless `birth` is null, declares an adult birth month.
  async function signIn(pair, { birth = "1990-01" } = {}) {
    pair ??= await crypto.subtle.generateKey("Ed25519", true, [
      "sign",
      "verify",
    ]);
    const key = Buffer.from(
      await crypto.subtle.exportKey("raw", pair.publicKey),
    ).toString("hex");
    const { body: challenge } = await send({
      op: "challenge",
      key,
      provider: "phantom",
    });
    const sig = await crypto.subtle.sign(
      "Ed25519",
      pair.privateKey,
      new TextEncoder().encode(challenge.message),
    );
    const { body } = await send({
      op: "verify",
      key,
      provider: "phantom",
      nonce: challenge.nonce,
      signature: Buffer.from(sig).toString("hex"),
    });
    const as = (op, extra = {}) =>
      send({ op, session: body.session, ...extra });
    if (birth && body.session)
      await send({ op: "age", session: body.session, birth });
    return { ...body, pair, key, as };
  }
  // One request to the v1 relay as the guest holding `token` (64 hex).
  async function relay(token, seq, state) {
    const response = await worker.fetch(
      new Request("https://example.test/v1", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "text/plain" },
        body: JSON.stringify({ token, seq, state }),
      }),
      env,
    );
    return { status: response.status, body: await response.json() };
  }
  return {
    ...d1,
    send,
    signIn,
    relay,
    // Fix the server clock (ms) for later requests; null restores real time.
    at(ms) {
      Date.now = ms === null ? real : () => ms;
    },
  };
}
