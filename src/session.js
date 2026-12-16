// A login is optional. Its secret never enters the shared room snapshot,
// progress backup, URL or the permanent guest save.
import { environmentFor } from "./environments.js?v=376f5e4958c3";

// The server and the sign-in address for this copy of the game (A4).
const environment = environmentFor(globalThis.location);
export const endpoint = environment.endpoint;
export const environmentName = environment.name;
const storage = "rsPilotSession";
const changes = new Set();
let session = "",
  profile = null,
  expiration;
if (typeof window !== "undefined") {
  try {
    const token = sessionStorage.getItem(storage);
    if (/^[0-9a-f]{64}$/.test(token)) session = token;
  } catch {}
}
export const account = () => profile;
export const onAccountChange = (fn) => {
  changes.add(fn);
  return () => changes.delete(fn);
};
function setProfile(next) {
  clearTimeout(expiration);
  profile = next;
  if (next)
    expiration = setTimeout(
      () => forget(),
      Math.max(1, next.expires - Date.now()),
    );
  for (const notify of changes) notify(next);
}
function forget() {
  session = "";
  try {
    sessionStorage.removeItem(storage);
  } catch {}
  setProfile(null);
}
export async function request(op, data = {}) {
  const current = session;
  const auth = ["challenge", "verify", "options"].includes(op)
    ? {}
    : { session };
  const controller = new AbortController();
  const stop = setTimeout(() => controller.abort(), 16000);
  try {
    const response = await fetch(endpoint + "/account", {
      method: "POST",
      body: JSON.stringify({ op, ...data, ...auth }),
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    });
    if (!response.ok) {
      if (response.status === 401 && auth.session && current === session)
        forget();
      throw Object.assign(new Error("Account request failed"), {
        status: response.status,
      });
    }
    return await response.json();
  } finally {
    clearTimeout(stop);
  }
}
function apply({ pilot, provider, expires, saved }) {
  if (
    !/^[a-f0-9]{24}$/.test(pilot) ||
    !["google", "phantom"].includes(provider) ||
    !Number.isSafeInteger(expires) ||
    !Number.isSafeInteger(saved)
  )
    throw Error("profile");
  setProfile({ pilot, provider, expires, saved });
}
export async function restoreSession() {
  if (!session) return;
  const token = session;
  const record = await request("who");
  if (token === session) apply(record);
}
export async function signOut() {
  const closing = request("logout");
  forget();
  await closing;
}
export async function verify(proof) {
  const result = await request("verify", proof);
  if (!/^[a-f0-9]{64}$/.test(result.session)) throw Error("session");
  session = result.session;
  try {
    sessionStorage.setItem(storage, session);
  } catch {}
  apply(result);
}
const hex = (bytes) =>
  Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
export async function verifyPhantom(wallet, active) {
  const connection = await wallet.connect();
  const key = hex(connection.publicKey.toBytes());
  if (!active()) return;
  const c = await request("challenge", { provider: "phantom", key });
  if (!active()) return;
  // Construct exactly one human-readable login statement locally. A response
  // from the server cannot cause the wallet to sign arbitrary content.
  if (!/^[0-9a-f]{64}$/.test(c.nonce) || !Number.isSafeInteger(c.expires))
    throw Error("challenge");
  const message = [
    new URL(environment.site).host +
      " wants you to sign in with your Solana account:",
    connection.publicKey.toString(),
    "",
    "Sign in to RocketSheep Odyssey. This message does not authorize a transaction.",
    "",
    "URI: " + environment.site,
    "Version: 1",
    "Chain ID: mainnet",
    "Nonce: " + c.nonce,
    "Issued At: " + new Date(c.expires - 300000).toISOString(),
    "Expiration Time: " + new Date(c.expires).toISOString(),
  ].join("\n");
  if (message !== c.message) throw Error("challenge");
  const signed = await wallet.signMessage(
    new TextEncoder().encode(message),
    "utf8",
  );
  if (!active()) return;
  if (
    (signed.publicKey && hex(signed.publicKey.toBytes()) !== key) ||
    !wallet.publicKey ||
    hex(wallet.publicKey.toBytes()) !== key
  )
    throw Error("changed");
  return verify({
    provider: "phantom",
    key,
    nonce: c.nonce,
    signature: hex(signed.signature),
  });
}
