// ICE servers for Loomworks voice and screen sharing (G11).
//
// Calls are peer to peer. STUN is enough when both members' networks allow a
// direct path; behind strict NATs and firewalls a TURN relay carries the
// media. TURN needs a secret, so the game never holds one: it asks here
// (`loom-ice { room }`) and gets short-lived credentials, only as a member of
// a room. Which relay is a setting of the Worker, never of the game:
//
//   TURN_KEY_ID + TURN_KEY_API_TOKEN   Cloudflare Realtime TURN (the default
//                                      choice, docs/server/voice.md): each
//                                      answer carries credentials minted for
//                                      a few hours by Cloudflare's API.
//   TURN_URLS + TURN_USERNAME +        Any TURN server with one fixed login.
//   TURN_CREDENTIAL
//   nothing                            STUN only, through Cloudflare's public
//                                      STUN; calls that need a relay fail
//                                      and the game says so.
//
// The relay sees only encrypted media (DTLS-SRTP). Nothing here is logged.
import { statements } from "./ledger.js";

export const iceOps = Object.freeze(["loom-ice"]);
export const iceLimits = Object.freeze({
  // How long minted credentials last: a long working session.
  ttl: 4 * 3600,
  // How long to wait for Cloudflare before falling back to STUN.
  timeout: 4000,
});
export const publicStun = Object.freeze([
  Object.freeze({
    urls: Object.freeze([
      "stun:stun.cloudflare.com:3478",
      "stun:stun.cloudflare.com:443",
    ]),
  }),
]);
const turnUrl = /^(turns?|stun):[a-z0-9.-]+(:\d{1,5})?(\?transport=(udp|tcp))?$/i;

/** Which relay the Worker's settings choose. */
export function turnProvider(env = {}) {
  if (env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN) return "cloudflare";
  const urls = urlsOf(env);
  if (urls.length && env.TURN_USERNAME && env.TURN_CREDENTIAL) return "static";
  return "stun";
}
const urlsOf = (env) =>
  String(env.TURN_URLS || "")
    .split(",")
    .map((u) => u.trim())
    .filter((u) => turnUrl.test(u));

// Keep only well-formed entries from an answer we did not write ourselves.
export function cleanIce(list) {
  if (!Array.isArray(list)) return null;
  const out = [];
  for (const s of list.slice(0, 4)) {
    const urls = (Array.isArray(s?.urls) ? s.urls : [s?.urls]).filter(
      (u) => typeof u === "string" && turnUrl.test(u),
    );
    if (!urls.length) continue;
    const entry = { urls };
    if (typeof s.username === "string" && typeof s.credential === "string") {
      entry.username = s.username.slice(0, 256);
      entry.credential = s.credential.slice(0, 256);
    } else if (urls.some((u) => /^turns?:/i.test(u))) continue;
    out.push(entry);
  }
  return out.length ? out : null;
}

/**
 * The ICE servers for one member now: { iceServers, ttl, provider }.
 */
export async function iceFor(env, fetchImpl = globalThis.fetch) {
  const provider = turnProvider(env);
  const ttl = iceLimits.ttl;
  if (provider === "cloudflare") {
    try {
      const controller = new AbortController();
      const stop = setTimeout(() => controller.abort(), iceLimits.timeout);
      const r = await fetchImpl(
        `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ttl }),
          signal: controller.signal,
        },
      );
      clearTimeout(stop);
      const body = r.ok ? await r.json() : null;
      const iceServers = cleanIce(body?.iceServers);
      if (iceServers) return { iceServers, ttl, provider };
    } catch {}
    // Cloudflare unreachable: calls still work wherever STUN is enough.
    return { iceServers: publicStun, ttl: 300, provider: "stun" };
  }
  const urls = urlsOf(env);
  if (provider === "static")
    return {
      iceServers: [
        { urls, username: String(env.TURN_USERNAME), credential: String(env.TURN_CREDENTIAL) },
      ],
      ttl,
      provider,
    };
  return { iceServers: publicStun, ttl, provider };
}

/** `loom-ice { room }`: only for a current member of that room. */
export async function loomIce(env, profile, body, now, reply, fetchImpl) {
  if (typeof body.room !== "string" || !/^[a-f0-9]{24}$/.test(body.room))
    return reply({ error: "room" }, 400);
  const s = statements(env.DB);
  const [[member]] = await s.run([
    s.q(
      "SELECT 1 AS n FROM loom_members WHERE room=? AND pilot=? AND role<>'banned'",
      body.room,
      profile.pilot,
    ),
  ]);
  if (!member) return reply({ error: "not-found" }, 404);
  return reply(await iceFor(env, fetchImpl));
}
