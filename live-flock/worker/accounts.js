import { siteOf } from "./site.js";
import { balanceGate, permitted } from "./gate.js";
import { address } from "./solana.js";
import { ageGate, declareAge } from "./age.js";
import { wool, woolOps } from "./ledger.js";
import { cloud, cloudOps } from "./cloud.js";
import { social, socialOps } from "./social.js";
import { accountData, dataOps } from "./data.js";
import { desk, deskOps } from "./desk.js";
import { islands, islandOps } from "./islands.js";
import { goals, goalOps } from "./goals.js";
import { loom, loomOps } from "./loom.js";
import { heats, heatOps } from "./heats.js";
import { loomIce, iceOps } from "./turn.js";
// The site bundle includes this module alongside the Worker entry point.
// Challenges are consumed by a conditional DELETE, so even concurrent
// confirmations of the same proof can only create one session.
const lifetimeMs = 12 * 60 * 60 * 1000;
const challengeMs = 5 * 60 * 1000;
const utf = new TextEncoder();
const encode = (a) =>
  Array.from(new Uint8Array(a), (v) => v.toString(16).padStart(2, "0")).join(
    "",
  );
const random = (size) => encode(crypto.getRandomValues(new Uint8Array(size)));
const digest = async (text) =>
  encode(await crypto.subtle.digest("SHA-256", utf.encode(text)));
const hexString = (s, n) =>
  typeof s === "string" && s.length === n && /^[a-f0-9]+$/.test(s);
const unpack = (hex) =>
  Uint8Array.from(hex.match(/../g), (v) => parseInt(v, 16));
// The game's host and address come from the deployment (site.js); the game
// builds the same text itself (src/session.js) and refuses any other.
function signInMessage(site, key, nonce, issued) {
  return [
    site.host + " wants you to sign in with your Solana account:",
    address(key),
    "",
    "Sign in to RocketSheep Odyssey. This message does not authorize a transaction.",
    "",
    "URI: " + site.url,
    "Version: 1",
    "Chain ID: mainnet",
    "Nonce: " + nonce,
    "Issued At: " + new Date(issued).toISOString(),
    "Expiration Time: " + new Date(issued + challengeMs).toISOString(),
  ].join("\n");
}
async function phantomSubject(site, body, issued) {
  const { key, signature, nonce } = body;
  if (!hexString(key, 64) || !hexString(signature, 128)) return;
  const pk = await crypto.subtle.importKey(
    "raw",
    unpack(key),
    "Ed25519",
    false,
    ["verify"],
  );
  if (
    await crypto.subtle.verify(
      "Ed25519",
      pk,
      unpack(signature),
      utf.encode(signInMessage(site, key, nonce, issued)),
    )
  )
    return "solana/" + key;
}
// Resolve Google's keys only from the fixed issuer, never from a token URL.
let cached;
function fromJWT(s) {
  return Uint8Array.from(
    atob(s.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
}
async function googleSubject(body, client, now) {
  if (
    !client ||
    typeof body.credential !== "string" ||
    body.credential.length > 6000
  )
    return;
  const pieces = body.credential.split(".");
  if (pieces.length !== 3) return;
  const [header, data, sig] = pieces;
  const decode = (s) => JSON.parse(new TextDecoder().decode(fromJWT(s)));
  const h = decode(header);
  if (h.alg !== "RS256" || !h.kid || h.crit) return;
  if (!cached || cached.until < now) {
    const response = await fetch("https://www.googleapis.com/oauth2/v3/certs", {
      redirect: "manual",
    });
    if (!response.ok) throw Error();
    const ttl = Number(
      /max-age=(\d+)/.exec(response.headers.get("cache-control"))?.[1] || 300,
    );
    cached = {
      until: now + Math.min(ttl, 3600) * 1000,
      keys: (await response.json()).keys,
    };
  }
  const jwk = cached.keys.find(
    (k) =>
      k.kid === h.kid &&
      k.kty === "RSA" &&
      k.alg === "RS256" &&
      k.use === "sig",
  );
  if (!jwk) return;
  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, [
    "verify",
  ]);
  if (
    !(await crypto.subtle.verify(
      algorithm,
      key,
      fromJWT(sig),
      utf.encode(header + "." + data),
    ))
  )
    return;
  const claims = decode(data);
  if (
    !["https://accounts.google.com", "accounts.google.com"].includes(
      claims.iss,
    ) ||
    claims.aud !== client ||
    (claims.azp && claims.azp !== client) ||
    claims.nonce !== body.nonce ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= now / 1000 ||
    !Number.isFinite(claims.iat) ||
    claims.iat > now / 1000 + 60 ||
    claims.iat < now / 1000 - 360 ||
    typeof claims.sub !== "string" ||
    !claims.sub ||
    claims.sub.length > 255
  )
    return;
  return "google/" + claims.sub;
}

export async function account(env, body, now, reply) {
  const db = env.DB;
  const site = siteOf(env);
  const q = (sql, ...args) => db.prepare(sql).bind(...args);
  const one = async (statement) => (await db.batch([statement]))[0].results[0];
  const reject = () => reply({ error: "sign-in" }, 401);
  const client = /^[a-zA-Z0-9-]+\.apps\.googleusercontent\.com$/.test(
    env.GOOGLE_CLIENT_ID,
  )
    ? env.GOOGLE_CLIENT_ID
    : null;
  const { op, provider } = body;
  if (op === "options") return reply({ google: client });
  if (op === "challenge") {
    if (
      provider === "phantom"
        ? !hexString(body.key, 64)
        : !(provider === "google" && client)
    )
      return reply({ error: "provider" }, 400);
    const nonce = random(32);
    const results = await db.batch([
      q("DELETE FROM pilot_challenges WHERE issued<=?", now - challengeMs),
      q("DELETE FROM pilot_sessions WHERE expires<=?", now),
      q(
        "INSERT INTO pilot_challenges(nonce,provider,issued) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM pilot_challenges)<2048 RETURNING nonce",
        nonce,
        provider,
        now,
      ),
    ]);
    if (!results[2].results.length) return reply({ error: "busy" }, 429);
    return reply({
      nonce,
      expires: now + challengeMs,
      message:
        provider === "phantom"
          ? signInMessage(site, body.key, nonce, now)
          : undefined,
    });
  }
  if (op === "verify") {
    if (!hexString(body.nonce, 64)) return reject();
    const c = await one(
      q(
        "SELECT issued,provider FROM pilot_challenges WHERE nonce=? AND issued>?",
        body.nonce,
        now - challengeMs,
      ),
    );
    if (!c || provider !== c.provider) return reject();
    let subject;
    try {
      subject =
        provider === "phantom"
          ? await phantomSubject(site, body, c.issued)
          : await googleSubject(body, client, now);
    } catch {
      return reject();
    }
    if (!subject) return reject();
    const consumed = await one(
      q(
        "DELETE FROM pilot_challenges WHERE nonce=? AND issued>? RETURNING nonce",
        body.nonce,
        now - challengeMs,
      ),
    );
    if (!consumed) return reject();
    const user = await digest("rs-account/" + subject);
    const session = random(32),
      expires = now + lifetimeMs;
    const result = await db.batch([
      q(
        "INSERT OR IGNORE INTO pilots(subject,pilot) VALUES(?,?)",
        user,
        random(12),
      ),
      q(
        "INSERT INTO pilot_sessions(digest,pilot,provider,expires) SELECT ?,pilot,?,? FROM pilots WHERE subject=?",
        await digest(session),
        provider,
        expires,
        user,
      ),
      q("SELECT pilot,saved FROM pilots WHERE subject=?", user),
    ]);
    return reply({ ...result[2].results[0], session, provider, expires });
  }
  if (!hexString(body.session, 64)) return reject();
  const auth = await digest(body.session);
  if (op === "logout") {
    await db.batch([q("DELETE FROM pilot_sessions WHERE digest=?", auth)]);
    return reply({ signedOut: true });
  }
  const profile = await one(
    q(
      "SELECT s.pilot,provider,expires,saved FROM pilot_sessions s JOIN pilots p USING(pilot) WHERE digest=? AND expires>?",
      auth,
      now,
    ),
  );
  if (!profile) return reject();
  // Age rules: 16 and over for anything social, adults only to buy.
  const refused = await ageGate(db, profile.pilot, op, now);
  if (refused) return reply({ error: refused.error }, refused.status);
  if (op === "age") return declareAge(db, profile.pilot, body, now, reply);
  if (op === "aureus") {
    if (
      profile.provider !== "phantom" ||
      !hexString(body.key, 64) ||
      !permitted(body.intent, body.patch)
    )
      return reply({ error: "restricted" }, 403);
    const owner = await one(
      q(
        "SELECT pilot FROM pilots WHERE pilot=? AND subject=?",
        profile.pilot,
        await digest("rs-account/solana/" + body.key),
      ),
    );
    if (!owner) return reply({ error: "wrong-wallet" }, 403);
    const ok = await balanceGate(address(body.key), env, body.candidates);
    if (!ok) return reply({ error: "holding" }, 402);
    const sessionStillOpen = await one(
      q(
        "SELECT pilot FROM pilot_sessions WHERE digest=? AND expires>?",
        auth,
        Date.now(),
      ),
    );
    if (!sessionStillOpen) return reject();
    return reply({ allowed: true, intent: body.intent, patch: body.patch });
  }
  if (op === "who") return reply(profile);
  // Wool ledger, rewards and carry-over (B4, B5, B7) and cloud saves (B6).
  if (woolOps.includes(op)) return wool(db, profile, body, now, reply);
  if (cloudOps.includes(op)) return cloud(db, profile, body, now, reply);
  // Friends, safety tools and boards (G1, G8, G4), account data (B8) and the
  // Buy Wool desk (H5, H7, off unless configured).
  if (socialOps.includes(op)) return social(db, profile, body, now, reply);
  if (dataOps.includes(op)) return accountData(db, profile, body, now, reply);
  if (deskOps.includes(op)) return desk(env, profile, body, now, reply);
  // Island visits (G2), goals and cups (F5, F6).
  if (islandOps.includes(op)) return islands(db, profile, body, now, reply);
  if (goalOps.includes(op)) return goals(db, profile, body, now, reply);
  // Loomworks rooms.
  if (loomOps.includes(op)) return loom(db, profile, body, now, reply);
  // ICE servers (STUN, and TURN credentials) for Loomworks calls (G11).
  if (iceOps.includes(op)) return loomIce(env, profile, body, now, reply);
  // Live heats on the server's clock (G6).
  if (heatOps.includes(op)) return heats(db, profile, body, now, reply);
  if (op === "attach" && hexString(body.guestToken, 64)) {
    const id = (await digest(body.guestToken)).slice(0, 24);
    await db.batch([
      q("UPDATE pilot_sessions SET guest=NULL WHERE guest=?", id),
      q(
        "UPDATE pilot_sessions SET guest=? WHERE digest=? AND expires>?",
        id,
        auth,
        now,
      ),
    ]);
    return reply(profile);
  }
  if (op === "save") {
    const data = body.progress;
    if (
      !Array.isArray(data?.done) ||
      !data.bag ||
      typeof data.bag !== "object" ||
      !Number.isSafeInteger(body.previous)
    )
      return reply({ error: "progress" }, 400);
    const saved = await one(
      q(
        "UPDATE pilots SET progress=?,saved=? WHERE pilot=? AND saved=? RETURNING saved",
        JSON.stringify(data),
        now,
        profile.pilot,
        body.previous,
      ),
    );
    return saved ? reply(saved) : reply({ error: "conflict" }, 409);
  }
  if (op === "restore") {
    const row = await one(
      q("SELECT saved,progress FROM pilots WHERE pilot=?", profile.pilot),
    );
    return reply({
      saved: row.saved,
      progress: row.progress ? JSON.parse(row.progress) : null,
    });
  }
  if (op === "clear") {
    const row = await one(
      q(
        "UPDATE pilots SET progress=NULL,saved=0 WHERE pilot=? AND saved=? RETURNING saved",
        profile.pilot,
        body.previous,
      ),
    );
    return row ? reply(row) : reply({ error: "conflict" }, 409);
  }
  return reply({ error: "operation" }, 400);
}
