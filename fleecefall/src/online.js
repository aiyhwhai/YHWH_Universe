// The online side of Fleecefall: the Live Flock session, cloud sync of the v2
// save, server Wool, and plain account calls for friends, boards and account
// data (build list B6, B7, G1, G4, G8, B8). Everything here is optional. A
// guest never talks to the server, and a signed-in player keeps playing when
// the network drops: the save syncs and claims are sent once it is back.
//
// Signing in happens in the classic game's account panel (Phantom or Google),
// which keeps its session for this tab; Fleecefall picks it up from there.
import { createCloud, httpSend } from "../../src/save/cloud.js?v=5bc60b0d0acd";
import { endpoint as liveFlock } from "../../src/session.js?v=76171fd0082f";

const SESSION_KEY = "rsPilotSession";
const isToken = (t) => typeof t === "string" && /^[0-9a-f]{64}$/.test(t);

// The server to use. A page script (the browser tests' local Live Flock) may
// set `globalThis.FLEECEFALL_SERVER` before the game loads; nothing in the URL
// can change it, so a link can never send a session somewhere else.
export const server = () =>
  typeof globalThis.FLEECEFALL_SERVER === "string" &&
  /^https?:\/\/[\w.-]+(:\d+)?\/v1$/.test(globalThis.FLEECEFALL_SERVER)
    ? globalThis.FLEECEFALL_SERVER
    : liveFlock;

export function createOnline({ handle, storage = localStorage, tabStorage = sessionStorage, fetchImpl = globalThis.fetch }) {
  const send = httpSend(server() + "/account", fetchImpl);
  const cloud = createCloud({ handle, storage, send });
  let token = null;
  try {
    const t = tabStorage.getItem(SESSION_KEY);
    if (isToken(t)) token = t;
  } catch {}

  // One account call. Resolves { status, body }; status 0 means offline.
  async function call(op, extra = {}) {
    if (!token) return { status: 401, body: { error: "signed-out" } };
    try {
      const r = await send({ op, ...extra, session: token });
      if (r.status === 401) forget();
      return r;
    } catch {
      return { status: 0, body: { error: "offline" } };
    }
  }
  function forget() {
    token = null;
    try {
      tabStorage.removeItem(SESSION_KEY);
    } catch {}
    cloud.signOut();
  }

  return {
    cloud,
    call,
    get signedIn() {
      return !!token && !["guest", "signed-out"].includes(cloud.state.status);
    },
    get hasSession() {
      return !!token;
    },
    get state() {
      return cloud.state;
    },
    subscribe: (fn) => cloud.subscribe(fn),
    /** Pick up a session the classic game's sign-in left for this tab. */
    async start() {
      if (!token) return cloud.state;
      addEventListener("online", () => cloud.online());
      addEventListener("pagehide", () => cloud.flush());
      document.addEventListener("visibilitychange", () => document.hidden && cloud.flush());
      return cloud.signIn(token);
    },
    spend: (item) => cloud.spend(item),
    choose: (option) => cloud.choose(option),
    async signOut() {
      const closing = call("logout");
      forget();
      await closing;
    },
  };
}
