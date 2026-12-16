import { terminal } from "./swap.js";
import { screenSignal } from "./screen.js";
import { tableRoute } from "./pool.js";
import { snookerRoute } from "./snooker-room.js";
import { account } from "./accounts.js";
import { youngestBirth, MIN_AGE } from "./age.js";
import { allowed } from "./limits.js";
// Only the bearer of a per-tab, random 256-bit capability can update its digest.
// Never send that capability to other clients or write it into D1.
// The allowed origin is set per request from the deployment's settings
// (site.js); every other header is the same for all replies.
const headers = {
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Content-Type": "application/json; charset=utf-8",
  Vary: "Origin",
};
const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });
function range(x, a, b) {
  return Number.isFinite(x) && x >= a && x <= b;
}
const integer = (n, max) => Number.isInteger(n) && range(n, 0, max);
const code = (x, n) =>
  typeof x === "string" && x.length === n && /^[a-f0-9]+$/.test(x);
// The relay only sees opaque, short-lived, encrypted audio frames.
// A recipient gets its own wrapped key, never the keys of other pilots.
const base64 = (value, length) =>
  typeof value === "string" &&
  value.length === length &&
  /^[a-zA-Z0-9+/]+=*$/.test(value);
function speechPacket(v) {
  return (
    v &&
    integer(v.n, 2147483647) &&
    base64(v.body, 2752) &&
    Array.isArray(v.keys) &&
    v.keys.length > 0 &&
    v.keys.length <= 11 &&
    v.keys.every(
      (k) =>
        Array.isArray(k) &&
        k.length === 2 &&
        code(k[0], 24) &&
        base64(k[1], 80),
    )
  );
}
function validComms(s) {
  const { chat, voice, signal } = s;
  if (chat !== undefined) {
    if (!chat || !Number.isSafeInteger(chat.after) || chat.after < 0)
      return false;
    if (chat.message !== undefined) {
      if (
        !code(chat.nonce, 12) ||
        typeof chat.message !== "string" ||
        !chat.message.trim() ||
        chat.message.length > 160 ||
        /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(chat.message)
      )
        return false;
    }
  }
  if (
    voice !== undefined &&
    (!voice || !code(voice.key, 16) || typeof voice.muted !== "boolean")
  )
    return false;
  if (voice?.pub !== undefined && !base64(voice.pub, 88)) return false;
  if (
    s.speech !== undefined &&
    (!voice?.pub ||
      voice.muted ||
      !Array.isArray(s.speech) ||
      s.speech.length > 3 ||
      !s.speech.every(speechPacket))
  )
    return false;
  if (signal !== undefined) {
    if (
      !signal ||
      !voice ||
      !code(signal.to, 24) ||
      !code(signal.key, 16) ||
      !code(signal.call, 16) ||
      typeof signal.sdp !== "string" ||
      signal.sdp.length > 8192 ||
      !signal.sdp.startsWith("v=0\r\n") ||
      !/^m=audio /m.test(signal.sdp) ||
      (signal.sdp.match(/^m=/gm) || []).length !== 1
    )
      return false;
  }
  return true;
}
// Safety tools in the shared world (G8). A guest attached to a signed-in pilot
// carries that pilot's blocks and mutes: neither side of a block sees the
// other in a room, and a muted pilot's messages, voice and calls never reach
// the one who muted them. A pilot declared under 16 neither sends nor reads
// room chat, and has no voice with anyone. Guests who never sign in are unchanged, so v1 stays compatible.
const pilotOf = (guest, now) =>
  `(SELECT pilot FROM pilot_sessions WHERE guest=${guest} AND expires>${now})`;
// Whether `me` shields `them` (block or mute) or `them` blocked `me`.
const shielded = (me, them) =>
  `EXISTS(SELECT 1 FROM pilot_shields WHERE (owner=${me} AND target=${them}) OR (owner=${them} AND target=${me} AND kind='block'))`;
const blocked = (me, them) =>
  `EXISTS(SELECT 1 FROM pilot_shields WHERE kind='block' AND ((owner=${me} AND target=${them}) OR (owner=${them} AND target=${me})))`;
const underAge = (guest, now, youngest) =>
  `EXISTS(SELECT 1 FROM pilot_sessions ps JOIN pilots p ON p.pilot=ps.pilot
    LEFT JOIN pilot_profiles pp ON pp.pilot=ps.pilot LEFT JOIN age_locks l ON l.subject=p.subject
    WHERE ps.guest=${guest} AND ps.expires>${now} AND COALESCE(pp.birth,l.birth)>${youngest})`;
// Room chat shows for a minute; the server keeps it a little longer so that a
// player can report what they saw (report with `chat`, social.js).
export const chatShown = 60000;
export const chatKept = 15 * 60000;

// Bind chat identity and room to the accepted presence record. WebRTC signaling
// is directed, and voice fallback frames must include a recipient list.
function communications(queries, query, id, seq, now, s) {
  const { chat, voice, signal } = s || {};
  const read = {};
  const youngest = youngestBirth(now, MIN_AGE);
  if (!s || chat || voice || seq % 32 === 1) {
    queries.push(
      query("DELETE FROM chatter WHERE sent<?", now - chatKept),
      query("DELETE FROM signal WHERE sent<?", now - 24000),
    );
  }
  if (chat) {
    if (chat.message) {
      queries.push(
        query(
          `INSERT OR IGNORE INTO chatter(lobby,sender,nonce,sent,message)
     SELECT lobby,id,?4,?3,?5 FROM flock WHERE id=?1 AND lobby>=0 AND seq=?2 AND seen=?3
     AND NOT EXISTS(SELECT 1 FROM chatter WHERE sender=?1 AND sent>?3-1200)
     AND NOT ${underAge("?1", "?3", "?6")}`,
          id,
          seq,
          now,
          chat.nonce,
          chat.message.trim(),
          youngest,
        ),
      );
      read.ack =
        queries.push(
          query(
            "SELECT 1 AS ok FROM chatter WHERE sender=? AND nonce=?",
            id,
            chat.nonce,
          ),
        ) - 1;
    }
    read.chat =
      queries.push(
        query(
          `SELECT n,sender,message FROM chatter
      WHERE lobby=(SELECT lobby FROM flock WHERE id=?1) AND n>?2 AND sent>=?3
      AND NOT ${shielded(pilotOf("?1", "?4"), pilotOf("chatter.sender", "?4"))}
      AND NOT ${underAge("?1", "?4", "?5")}
      ORDER BY n DESC LIMIT 40`,
          id,
          chat.after,
          now - chatShown,
          now,
          youngest,
        ),
      ) - 1;
  }
  if (!voice) {
    if (!s || s.endVoice)
      queries.push(
        query("DELETE FROM signal WHERE sender=? OR recipient=?", id, id),
      );
    return read;
  }
  if (signal && signal.to !== id) {
    const packet = JSON.stringify({ sdp: signal.sdp, call: signal.call });
    queries.push(
      query(
        `INSERT INTO signal
     SELECT me.id,them.id,?4,?5,?3,?6 FROM flock me JOIN flock them ON me.lobby=them.lobby
      WHERE me.lobby>=0 AND me.id=?1 AND me.seq=?2 AND me.seen=?3 AND them.id=?7
      AND json_extract(them.snapshot,'$.voice.key')=?5
      AND NOT ${underAge("?1", "?3", "?8")} AND NOT ${underAge("?7", "?3", "?8")}
     ON CONFLICT(sender,recipient) DO UPDATE SET epoch=excluded.epoch,target=excluded.target,
      sent=excluded.sent,packet=excluded.packet WHERE signal.sent<=?3-600`,
        id,
        seq,
        now,
        voice.key,
        signal.key,
        packet,
        signal.to,
        youngest,
      ),
    );
    read.sent =
      queries.push(
        query(
          "SELECT 1 AS ok FROM signal WHERE sender=? AND recipient=? AND epoch=? AND target=? AND packet=?",
          id,
          signal.to,
          voice.key,
          signal.key,
          packet,
        ),
      ) - 1;
  }
  read.signals =
    queries.push(
      query(
        `SELECT sender,epoch,packet FROM signal JOIN flock ON flock.id=signal.sender
  WHERE recipient=?1 AND target=?2 AND sent>=?3 AND json_extract(flock.snapshot,'$.voice.key')=epoch
  AND flock.lobby=(SELECT lobby FROM flock WHERE id=?1)
  AND NOT ${shielded(pilotOf("?1", "?4"), pilotOf("signal.sender", "?4"))}
  AND NOT ${underAge("?1", "?4", "?5")} LIMIT 11`,
        id,
        voice.key,
        now - 24000,
        now,
        youngest,
      ),
    ) - 1;
  return read;
}
function socialView(read, list) {
  const rows = (key) => list[read[key]]?.results;
  return {
    chat: rows("chat")?.reverse(),
    ack: rows("ack")?.[0]?.ok,
    sent: rows("sent")?.[0]?.ok,
    signals: rows("signals")?.map((v) => ({
      from: v.sender,
      key: v.epoch,
      ...JSON.parse(v.packet),
    })),
  };
}

function event(e) {
  if (!Array.isArray(e) || !integer(e[0], 10000) || !integer(e[1], 14))
    return false;
  if (e[1] < 2) return e.length === 2;
  return (
    e.length === 8 &&
    range(e[2], -7, 7) &&
    range(e[3], 0, 4) &&
    range(e[4], 0, 8.7) &&
    range(e[5], -4, 4) &&
    range(e[6], 1, 6.1) &&
    range(e[7], 0.15, 4)
  );
}
// Radio listeners share the clock anywhere. Only the island can retune.
// Sample times come from the server so different phones need no shared clock.
const firstTrack = "kj2qdrFnrYg";
function screenPacket(s) {
  const p = s.screen;
  if (
    (s.listening !== true &&
      (s.zone !== 0 || Math.hypot(s.x, s.z + 248) > 18 || s.y > 4)) ||
    (s.listening === true && p?.action === "tune") ||
    !p ||
    typeof p !== "object" ||
    Array.isArray(p)
  )
    return false;
  if (!p.action) return Object.keys(p).length === 0;
  return (
    (p.action === "tune" || p.action === "tick") &&
    integer(p.version, Number.MAX_SAFE_INTEGER) &&
    typeof p.video === "string" &&
    /^[a-zA-Z0-9_-]{11}$/.test(p.video) &&
    typeof p.mix === "boolean" &&
    range(p.position, 0, 172800) &&
    (p.action !== "tune" ||
      (p.position === 0 && (!p.mix || p.video === firstTrack)))
  );
}

function channelBatch(query, id, seq, now, packet) {
  const eligible =
    "EXISTS(SELECT 1 FROM flock WHERE id=?1 AND seq=?2 AND lobby>=0 AND seen=?3)";
  const commands = [
    query(
      `INSERT INTO concert VALUES(1,?1,?2,1,0,?1,'',0,?1)
    ON CONFLICT(channel) DO UPDATE SET version=?1,video=?2,mix=1,position=0,sample=?1,conductor='',changed=0,seen=?1
    WHERE concert.seen<?1-25000`,
      now,
      firstTrack,
    ),
    query(
      "UPDATE concert SET seen=? WHERE channel=1 AND seen<?",
      now,
      now - 2000,
    ),
  ];
  if (packet.action === "tune") {
    // One conditional change per generation. Retried requests cannot start
    // the same video over, and track changes are limited across viewers.
    commands.push(
      query(
        `UPDATE concert SET version=version+1,video=?4,mix=?5,position=0,sample=?3,conductor=?1,changed=?3
    WHERE channel=1 AND version=?6 AND changed<=?3-4500 AND ${eligible}`,
        id,
        seq,
        now,
        packet.video,
        +packet.mix,
        packet.version,
      ),
    );
  } else if (packet.action === "tick") {
    commands.push(
      query(
        `UPDATE concert SET position=?4,sample=?3,conductor=?1
     WHERE channel=1 AND version=?5 AND video=?6 AND
     (conductor='' OR (conductor=?1 AND sample<?3-1200) OR sample<?3-8500) AND ${eligible}`,
        id,
        seq,
        now,
        packet.position,
        packet.version,
        packet.video,
      ),
    );
    // Only the active Mix player's own automatic YouTube transitions can
    // change the shared song without an explicit request from a listener.
    if (packet.mix)
      commands.push(
        query(
          `UPDATE concert SET version=version+1,video=?4,position=?5,sample=?3,changed=?3
     WHERE channel=1 AND version=?6 AND mix=1 AND video<>?4 AND conductor=?1 AND changed<=?3-4500 AND ${eligible}`,
          id,
          seq,
          now,
          packet.video,
          packet.position,
          packet.version,
        ),
      );
  }
  commands.push(query("SELECT * FROM concert WHERE channel=?", 1));
  return commands;
}
function concertView(row, id, now) {
  const age = Math.max(0, now - row.sample);
  return {
    version: row.version,
    video: row.video,
    mix: !!row.mix,
    position: row.position + (row.conductor ? age / 1000 : 0),
    lead: row.conductor === id,
    open: !row.conductor || age > 8500,
    wait: Math.max(0, row.changed + 4500 - now),
  };
}

// Opaque event, stage, course, drill, group, tally, centiseconds, metres,
// position, facing, phase and trick points. No chat, URLs or player names.
function validHeat(h) {
  return (
    Array.isArray(h) &&
    h.length === 14 &&
    integer(h[0], 12) &&
    integer(h[1], 11) &&
    integer(h[2], 15) &&
    integer(h[3], 1) &&
    integer(h[4], 2147483647) &&
    h[4] > 0 &&
    integer(h[5], 1000000) &&
    integer(h[6], 3600000) &&
    range(h[7], 0, 50000) &&
    h.slice(8, 11).every((n) => range(n, -5000, 5000)) &&
    range(h[11], -3.15, 3.15) &&
    integer(h[12], 3) &&
    integer(h[13], 100000000)
  );
}
function valid(s) {
  if (s.heat !== undefined && !validHeat(s.heat)) return false;
  if (
    !s ||
    !integer(s.p, 19) ||
    !integer(s.zone, 4) ||
    !integer(s.pose, 4) ||
    !range(s.x, -345, 345) ||
    !range(s.y, -5, 150) ||
    !range(s.z, -345, 345) ||
    !range(s.yaw, -3.15, 3.15) ||
    !range(s.lean, -1.7, 1.7) ||
    !integer(s.trail, 2)
  )
    return false;
  if (
    s.g &&
    (!Array.isArray(s.g) ||
      s.g.length !== 3 ||
      !integer(s.g[0], 3) ||
      !code(s.g[1], 12) ||
      !(s.g[2] === "" || code(s.g[2], 24)))
  )
    return false;
  if (
    s.gear !== undefined &&
    (!Array.isArray(s.gear) ||
      s.gear.length !== 2 ||
      !integer(s.gear[0], 5) ||
      !integer(s.gear[1], 4))
  )
    return false;
  if (s.help !== undefined && !integer(s.help, 11)) return false;
  if (!validComms(s)) return false;
  if (s.screen !== undefined && !screenPacket(s)) return false;
  if (s.link) {
    const l = s.link;
    if (l.mode !== undefined && !integer(l.mode, 2)) return false;
    if (
      l.d !== undefined &&
      (!l.mode ||
        l.play ||
        !Array.isArray(l.d) ||
        l.d.length > 350 ||
        !l.d.every((n) => Number.isInteger(n) && range(n, -10000, 10000)))
    )
      return false;
    if (l.mode && l.play) return false;
    if (
      !code(l.to, 24) ||
      !code(l.key, 16) ||
      !integer(l.phase, 5) ||
      l.phase === 0
    )
      return false;
    if (
      l.play &&
      (!range(l.play.x, -5.3, 5.3) ||
        !range(l.play.z, 0.9, 7.3) ||
        !Array.isArray(l.play.events) ||
        l.play.events.length > 4 ||
        !l.play.events.every(event))
    )
      return false;
  }
  return true;
}
function snapshot(s) {
  const { p, zone, pose, x, y, z, yaw, lean, trail, g, link } = s;
  const data = { p, zone, pose, x, y, z, yaw, lean, trail };
  if (s.voice) data.voice = { key: s.voice.key, muted: s.voice.muted };
  if (s.voice?.pub) data.voice.pub = s.voice.pub;
  if (s.speech) data.speech = s.speech;
  if (s.help !== undefined) data.help = s.help;
  if (s.gear) data.gear = s.gear;
  if (s.heat) data.heat = s.heat;
  if (g) data.g = g;
  if (link) {
    const { to, key, phase, play } = link;
    data.link = { to, key, phase };
    if (link.mode) {
      data.link.mode = link.mode;
      if (link.d) data.link.d = link.d;
    }
    if (play) data.link.play = { x: play.x, z: play.z, events: play.events };
  }
  return JSON.stringify(data);
}
const lifetime = 11500;
// Pack the first open room. Rejoining a live session keeps the same room.
// Assignment and presence are atomic inside a D1 batch, including at the cap.
const upsert = `WITH rooms(n) AS (VALUES ${Array.from({ length: 32 }, (_, n) => "(" + n + ")").join(",")})
INSERT INTO flock(id,lobby,seq,seen,snapshot)
SELECT ?1, COALESCE((SELECT lobby FROM flock WHERE id=?1),(
 SELECT n FROM rooms WHERE (SELECT COUNT(*) FROM flock WHERE lobby=n AND seen>=?5 AND snapshot IS NOT NULL)<12 ORDER BY n LIMIT 1
),-1),?2,?3,?4 WHERE true
ON CONFLICT(id) DO UPDATE SET seq=excluded.seq,seen=excluded.seen,snapshot=excluded.snapshot
WHERE excluded.seq>flock.seq AND (excluded.seen-flock.seen>=95 OR excluded.snapshot IS NULL)`;
async function sync(db, body, now) {
  const { token, seq, state } = body;
  if (
    !code(token, 64) ||
    !integer(seq, 2147483647) ||
    (state !== null && !valid(state))
  )
    return reply({ error: "packet" }, 400);
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  const id = Array.from(new Uint8Array(hash).slice(0, 12), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const cut = now - lifetime;
  const query = (sql, ...args) => db.prepare(sql).bind(...args);
  const queries = [
    query("DELETE FROM flock WHERE seen<? OR lobby<0", cut),
    query(upsert, id, seq, now, state ? snapshot(state) : null, cut),
    query("SELECT lobby,seq FROM flock WHERE id=?", id),
    // Pilots on either side of a block do not see each other at all.
    query(
      `SELECT id,seq,seen,snapshot,${pilotOf("flock.id", "?1")} AS pilot,
       ${shielded(pilotOf("?2", "?1"), pilotOf("flock.id", "?1"))} AS muted,
       ${underAge("flock.id", "?1", "?4")} OR ${underAge("?2", "?1", "?4")} AS young
       FROM flock WHERE lobby=(SELECT lobby FROM flock WHERE id=?2) AND id<>?2 AND seen>=?3 AND snapshot IS NOT NULL
       AND NOT ${blocked(pilotOf("?2", "?1"), pilotOf("flock.id", "?1"))} ORDER BY id LIMIT 11`,
      now,
      id,
      cut,
      youngestBirth(now, MIN_AGE),
    ),
  ];
  const read = communications(queries, query, id, seq, now, state);
  if (state?.screen)
    queries.push(...channelBatch(query, id, seq, now, state.screen));
  const list = await db.batch(queries);
  const self = list[2].results[0];
  if (!self || self.lobby < 0) return reply({ error: "full" }, 503);
  const peers = list[3].results.map((row) => {
    const data = JSON.parse(row.snapshot);
    if (data.speech) {
      if (!state?.voice?.pub || now - row.seen > 1600) delete data.speech;
      else
        data.speech = data.speech.flatMap((v) => {
          const pair = v.keys.find((k) => k[0] === id);
          return pair ? [{ n: v.n, body: v.body, key: pair[1] }] : [];
        });
    }
    if (data.link && data.link.to !== id) delete data.link;
    // Muted: still in the room, but no voice reaches the one who muted.
    // No voice either way for a pilot declared under 16.
    if (row.muted || row.young) {
      delete data.speech;
      delete data.voice;
    }
    return {
      id: row.id,
      seq: row.seq,
      age: Math.max(0, now - row.seen),
      ...data,
      pilot: row.pilot || undefined,
    };
  });
  return reply({
    id,
    room: self.lobby + 1,
    ...socialView(read, list),
    seq: self.seq,
    peers,
    screen: state?.screen
      ? concertView(list.at(-1).results[0], id, now)
      : undefined,
  });
}
// One service page per deployment: what the service does and a link to the
// game it serves.
function servicePage(site) {
  const play = site.url + "?play";
  return new Response(
    '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>RocketSheep Odyssey</title><style>body{display:grid;place-items:center;min-height:90vh;background:#160e39;color:#fff;font:1rem system-ui}main{max-width:31rem;padding:2rem}a{color:#7dffed}</style><main><h1>RocketSheep Odyssey</h1><p>This service connects pilots in the same game room. You can show a project role to your room until you withdraw it or leave. Room chat shows for a minute and is kept for fifteen so that players can report abuse. Signed-in players can block, mute and report others. Voice is optional and uses direct connections with an encrypted relay fallback. Choose Solo in the Live Flock menu to disconnect.</p><a href="' +
      play.replaceAll("&", "&amp;").replaceAll('"', "&quot;") +
      '">Play RocketSheep Odyssey</a></main>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const site = siteOf(env);
    if (path === "/exchange" && request.method === "GET")
      return terminal(site.origins);
    if (path === "/" && request.method === "GET") return servicePage(site);
    // A health check for deployments and monitors: which release is serving.
    // It reads nothing from the database and needs no origin.
    if (path === "/health" && request.method === "GET")
      return new Response(
        JSON.stringify({
          ok: true,
          environment: env.ENVIRONMENT || null,
          release: env.RELEASE || null,
        }),
        { headers: { ...headers, "Access-Control-Allow-Origin": "*" } },
      );
    if (
      path !== "/v1" &&
      path !== "/v1/account" &&
      path !== "/v1/pool" &&
      path !== "/v1/snooker" &&
      path !== "/v1/screen"
    )
      return reply({}, 404);
    if (request.headers.get("Origin") !== host) return reply({}, 403);
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return reply({}, 405);
    if (!/^text\/plain\b/i.test(request.headers.get("Content-Type") || ""))
      return reply({}, 415);
    // Account requests carry a whole v2 save for cloud sync (up to 96 KB of
    // JSON); everything else stays small.
    const cap = path === "/v1/account" ? 131072 : 26624;
    if (Number(request.headers.get("Content-Length")) > cap)
      return reply({}, 413);
    let payload;
    try {
      const reader = request.body.getReader(),
        buffer = new Uint8Array(cap);
      let length = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (length + value.length > cap) {
          await reader.cancel();
          return reply({}, 413);
        }
        buffer.set(value, length);
        length += value.length;
      }
      payload = JSON.parse(
        new TextDecoder().decode(buffer.subarray(0, length)),
      );
      if (!payload || typeof payload !== "object") throw new Error();
    } catch {
      return reply({}, 400);
    }
    try {
      if (path === "/v1/screen")
        return await screenSignal(env.DB, payload, Date.now(), reply);
      const digest = async (text) =>
        Array.from(
          new Uint8Array(
            await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
          ),
          (v) => v.toString(16).padStart(2, "0"),
        ).join("");
      if (path === "/v1/pool")
        return await tableRoute(env.DB, payload, Date.now(), reply, digest);
      if (path === "/v1/snooker")
        return await snookerRoute(env.DB, payload, Date.now(), reply, digest);
      if (path === "/v1/account") {
        if (!(await allowed(env, request, payload.op)))
          return reply({ error: "busy" }, 429);
        return await account(env, payload, Date.now(), reply);
      }
      return await sync(env.DB, payload, Date.now());
    } catch {
      return reply({ error: "retry" }, 503);
    }
  },
};
async function handle(request, env, path) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply({}, 405);
  if (!/^text\/plain\b/i.test(request.headers.get("Content-Type") || ""))
    return reply({}, 415);
  // Account requests carry a whole v2 save for cloud sync (up to 96 KB of
  // JSON); everything else stays small.
  const cap = path === "/v1/account" ? 131072 : 26624;
  if (Number(request.headers.get("Content-Length")) > cap)
    return reply({}, 413);
  let payload;
  try {
    const reader = request.body.getReader(),
      buffer = new Uint8Array(cap);
    let length = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (length + value.length > cap) {
        await reader.cancel();
        return reply({}, 413);
      }
      buffer.set(value, length);
      length += value.length;
    }
    payload = JSON.parse(
      new TextDecoder().decode(buffer.subarray(0, length)),
    );
    if (!payload || typeof payload !== "object") throw new Error();
  } catch {
    return reply({}, 400);
  }
  try {
    if (path === "/v1/screen")
      return await screenSignal(env.DB, payload, Date.now(), reply);
    const digest = async (text) =>
      Array.from(
        new Uint8Array(
          await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
        ),
        (v) => v.toString(16).padStart(2, "0"),
      ).join("");
    if (path === "/v1/pool")
      return await tableRoute(env.DB, payload, Date.now(), reply, digest);
    if (path === "/v1/snooker")
      return await snookerRoute(env.DB, payload, Date.now(), reply, digest);
    if (path === "/v1/account")
      return await account(env, payload, Date.now(), reply);
    return await sync(env.DB, payload, Date.now());
  } catch {
    return reply({ error: "retry" }, 503);
  }
}
