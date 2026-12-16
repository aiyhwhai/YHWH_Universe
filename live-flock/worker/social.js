// Friends (G1), safety tools (G8) and friend boards (G4).
//
// A pilot is known to others only by the random public callsign the rooms
// already show (`pilot`) and by a friend code they choose to share. Requests
// need the other side to accept. Blocking ends a friendship, stops requests
// both ways and hides each from the other's boards; muting is a private list
// the game applies to chat and voice. Turning social features off makes a
// pilot unfindable and unlisted. Nothing here reveals whether someone blocked
// you: a blocked request answers exactly like an unknown code.
import { games } from "../../src/save/catalog.js";
import { medalKey } from "../../src/save/schema.js";
import { bounds } from "../../src/save/economy.js";
import { statements } from "./ledger.js";

export const socialOps = Object.freeze([
  "me",
  "social",
  "code-reset",
  "friends",
  "friend-add",
  "friend-accept",
  "friend-remove",
  "friend-label",
  "block",
  "unblock",
  "mute",
  "unmute",
  "shields",
  "report",
  "board",
]);

export const socialLimits = Object.freeze({
  // Friends and requests together.
  friends: 200,
  // Requests waiting on others at once.
  sent: 50,
  // Requests waiting on this pilot. When full, the oldest one gives way.
  received: 100,
  shields: 1000,
  reportsPerDay: 10,
  label: 24,
  note: 280,
});
export const reasons = Object.freeze([
  "harassment",
  "hate",
  "cheating",
  "inappropriate",
  "spam",
  "underage",
  "other",
]);

const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newCode() {
  // 31 letters: values from 248 up are drawn again, so each is equally likely.
  let out = "";
  while (out.length < 8)
    for (const b of crypto.getRandomValues(new Uint8Array(8)))
      if (b < 248 && out.length < 8) out += alphabet[b % 31];
  return out;
}
// Accept "abcd-2345", "ABCD 2345" or "ABCD2345".
export const readCode = (v) => {
  if (typeof v !== "string" || v.length > 12) return null;
  const c = v.toUpperCase().replace(/[\s-]/g, "");
  return new RegExp(`^[${alphabet}]{8}$`).test(c) ? c : null;
};
export const showCode = (c) => c.slice(0, 4) + "-" + c.slice(4);
const callsign = (v) => typeof v === "string" && /^[a-f0-9]{24}$/.test(v);
const place = (v) =>
  typeof v === "string" && /^[a-z0-9][a-z0-9/-]{0,79}$/.test(v);
// A private label: letters, digits, spaces and simple punctuation.
const label = (v) =>
  typeof v === "string" &&
  v.trim().length > 0 &&
  v.length <= socialLimits.label &&
  /^[\p{L}\p{N} ._'-]+$/u.test(v);

// The pilot's profile, created with a fresh friend code on first use.
export async function profileOf(s, pilot, now) {
  for (let i = 0; i < 5; i++) {
    const [[row]] = await s.run([
      s.q(
        "SELECT code,social,adult,birth,created FROM pilot_profiles WHERE pilot=?",
        pilot,
      ),
    ]);
    if (row) return row;
    await s.run([
      s.q(
        "INSERT OR IGNORE INTO pilot_profiles(pilot,code,created) VALUES(?,?,?)",
        pilot,
        newCode(),
        now,
      ),
    ]);
  }
  throw Error("code");
}

export async function social(db, profile, body, now, reply) {
  const s = statements(db);
  const me = profile.pilot;
  const op = body.op;
  const mine = await profileOf(s, me, now);

  if (op === "me")
    return reply({
      pilot: me,
      code: showCode(mine.code),
      social: !!mine.social,
    });

  if (op === "social") {
    if (typeof body.on !== "boolean") return reply({ error: "social" }, 400);
    await s.run([
      s.q(
        "UPDATE pilot_profiles SET social=? WHERE pilot=?",
        body.on ? 1 : 0,
        me,
      ),
    ]);
    return reply({ social: body.on });
  }

  if (op === "code-reset") {
    // A new code stops anyone who has the old one from sending requests.
    for (let i = 0; i < 5; i++) {
      try {
        const code = newCode();
        // Unanswered requests go too, so a flood sent to an old code ends.
        await s.run([
          s.q("UPDATE pilot_profiles SET code=? WHERE pilot=?", code, me),
          s.q(
            "DELETE FROM pilot_friends WHERE (owner=?1 AND state='received') OR (friend=?1 AND state='sent')",
            me,
          ),
        ]);
        return reply({ code: showCode(code) });
      } catch {}
    }
    return reply({ error: "retry" }, 503);
  }

  if (op === "friends") return reply({ friends: await friendList(s, me) });

  if (op === "friend-add") {
    const code = readCode(body.code);
    if (!code) return reply({ error: "code" }, 400);
    if (!mine.social) return reply({ error: "social-off" }, 409);
    const [[target], [counts]] = await s.run([
      s.q(
        `SELECT p.pilot,
           EXISTS(SELECT 1 FROM pilot_shields WHERE kind='block' AND ((owner=?1 AND target=p.pilot) OR (owner=p.pilot AND target=?1))) AS blocked,
           (SELECT state FROM pilot_friends WHERE owner=?1 AND friend=p.pilot) AS state,
           (SELECT COUNT(*) FROM pilot_friends WHERE owner=p.pilot AND state='friends') AS theirs,
           (SELECT COUNT(*) FROM pilot_friends WHERE owner=p.pilot AND state='received') AS waiting
         FROM pilot_profiles p WHERE p.code=?2 AND p.social=1`,
        me,
        code,
      ),
      // Requests others sent me never count against my own limits.
      s.q(
        "SELECT SUM(state<>'received') AS total, SUM(state='sent') AS sent FROM pilot_friends WHERE owner=?",
        me,
      ),
    ]);
    // Unknown, opted out, yourself or blocked either way: the same answer.
    if (!target || target.pilot === me || target.blocked)
      return reply({ error: "not-found" }, 404);
    if (target.state === "friends" || target.state === "sent")
      return reply({ state: target.state, pilot: target.pilot });
    if (target.state === "received")
      return accept(s, me, target.pilot, now, reply);
    if (
      (counts.total ?? 0) >= socialLimits.friends ||
      (counts.sent ?? 0) >= socialLimits.sent
    )
      return reply({ error: "full" }, 409);
    if (target.theirs >= socialLimits.friends)
      return reply({ error: "not-found" }, 404);
    // A full inbox lets go of its oldest request to make room.
    const oldest = `SELECT friend FROM pilot_friends WHERE owner=?1 AND state='received' ORDER BY at LIMIT ?2`;
    const extra = target.waiting - socialLimits.received + 1;
    const drop =
      extra > 0
        ? [
            s.q(
              `DELETE FROM pilot_friends WHERE friend=?1 AND state='sent' AND owner IN (${oldest})`,
              target.pilot,
              extra,
            ),
            s.q(
              `DELETE FROM pilot_friends WHERE owner=?1 AND state='received' AND friend IN (${oldest})`,
              target.pilot,
              extra,
            ),
          ]
        : [];
    await s.run([
      ...drop,
      s.q(
        "INSERT OR IGNORE INTO pilot_friends(owner,friend,state,at) VALUES(?,?,'sent',?)",
        me,
        target.pilot,
        now,
      ),
      s.q(
        "INSERT OR IGNORE INTO pilot_friends(owner,friend,state,at) VALUES(?,?,'received',?)",
        target.pilot,
        me,
        now,
      ),
    ]);
    return reply({ state: "sent", pilot: target.pilot });
  }

  if (op === "friend-accept") {
    if (!callsign(body.pilot)) return reply({ error: "pilot" }, 400);
    return accept(s, me, body.pilot, now, reply);
  }

  if (op === "friend-remove") {
    // Also declines a request or withdraws one sent.
    if (!callsign(body.pilot)) return reply({ error: "pilot" }, 400);
    await s.run([unfriend(s, me, body.pilot)]);
    return reply({ removed: true });
  }

  if (op === "friend-label") {
    if (!callsign(body.pilot) || (body.label !== null && !label(body.label)))
      return reply({ error: "label" }, 400);
    const [[row]] = await s.run([
      s.q(
        "UPDATE pilot_friends SET label=? WHERE owner=? AND friend=? RETURNING friend",
        body.label === null ? null : body.label.trim(),
        me,
        body.pilot,
      ),
    ]);
    return row
      ? reply({ label: body.label })
      : reply({ error: "not-found" }, 404);
  }

  if (op === "block" || op === "mute") {
    if (!callsign(body.pilot) || body.pilot === me)
      return reply({ error: "pilot" }, 400);
    const [[known], [count]] = await s.run([
      s.q("SELECT pilot FROM pilots WHERE pilot=?", body.pilot),
      s.q("SELECT COUNT(*) AS n FROM pilot_shields WHERE owner=?", me),
    ]);
    if (!known) return reply({ error: "not-found" }, 404);
    if (count.n >= socialLimits.shields) return reply({ error: "full" }, 409);
    await s.run([
      s.q(
        "INSERT OR IGNORE INTO pilot_shields(owner,target,kind,at) VALUES(?,?,?,?)",
        me,
        body.pilot,
        op,
        now,
      ),
      ...(op === "block" ? [unfriend(s, me, body.pilot)] : []),
    ]);
    return reply({ [op === "block" ? "blocked" : "muted"]: body.pilot });
  }

  if (op === "unblock" || op === "unmute") {
    if (!callsign(body.pilot)) return reply({ error: "pilot" }, 400);
    await s.run([
      s.q(
        "DELETE FROM pilot_shields WHERE owner=? AND target=? AND kind=?",
        me,
        body.pilot,
        op === "unblock" ? "block" : "mute",
      ),
    ]);
    return reply({ removed: true });
  }

  if (op === "shields") {
    const [rows] = await s.run([
      s.q(
        "SELECT target,kind,at FROM pilot_shields WHERE owner=? ORDER BY at DESC",
        me,
      ),
    ]);
    return reply({
      blocked: rows.filter((r) => r.kind === "block").map((r) => r.target),
      muted: rows.filter((r) => r.kind === "mute").map((r) => r.target),
    });
  }

  if (op === "report") return report(s, me, body, now, reply);
  if (op === "board") return board(s, me, body, reply);
  return reply({ error: "operation" }, 400);
}

const unfriend = (s, a, b) =>
  s.q(
    "DELETE FROM pilot_friends WHERE (owner=?1 AND friend=?2) OR (owner=?2 AND friend=?1)",
    a,
    b,
  );

async function accept(s, me, other, now, reply) {
  const [[row]] = await s.run([
    s.q(
      "SELECT state FROM pilot_friends WHERE owner=? AND friend=?",
      me,
      other,
    ),
  ]);
  if (row?.state === "friends")
    return reply({ state: "friends", pilot: other });
  if (row?.state !== "received") return reply({ error: "not-found" }, 404);
  await s.run([
    s.q(
      "UPDATE pilot_friends SET state='friends',at=?1 WHERE (owner=?2 AND friend=?3) OR (owner=?3 AND friend=?2)",
      now,
      me,
      other,
    ),
  ]);
  return reply({ state: "friends", pilot: other });
}

// A friend card: what the friend's own cloud save shows, nothing private.
async function friendList(s, me) {
  const [rows] = await s.run([
    s.q(
      `SELECT f.friend AS pilot, f.state, f.label, f.at,
         p.code, p.social, sv.body,
         (SELECT COUNT(*) FROM pilot_medals m WHERE m.pilot=f.friend AND m.tier>0) AS medals,
         (SELECT COUNT(*) FROM pilot_medals m WHERE m.pilot=f.friend AND m.tier=3) AS gold
       FROM pilot_friends f
       LEFT JOIN pilot_profiles p ON p.pilot=f.friend
       LEFT JOIN pilot_saves sv ON sv.pilot=f.friend
       WHERE f.owner=? ORDER BY f.state='friends' DESC, f.at DESC`,
      me,
    ),
  ]);
  return rows.map((r) => {
    let look = null;
    try {
      const save = r.body ? JSON.parse(r.body) : null;
      if (save)
        look = {
          sheep: save.pilot?.sheep ?? null,
          island: save.island?.stage ?? 0,
        };
    } catch {}
    const hidden = r.state === "friends" && !r.social;
    return {
      pilot: r.pilot,
      state: r.state,
      label: r.label,
      // A pending request shows the code, so a player can tell who it is.
      code: r.code && r.state !== "sent" ? showCode(r.code) : null,
      since: r.at,
      ...(hidden || r.state !== "friends"
        ? {}
        : { look, medals: r.medals, gold: r.gold }),
      away: hidden,
    };
  });
}

// Chat lines a report can quote: room chat (`chat`, the shared world) or
// Loomworks room text (`loom`), by their numbers, from one sender.
const lines = (v) =>
  Array.isArray(v) &&
  v.length > 0 &&
  v.length <= 10 &&
  v.every((n) => Number.isSafeInteger(n) && n > 0);

// The sender and text of chat lines the reporter could see: room chat from
// the room their game is in, kept 15 minutes, or text of a Loomworks room
// they still belong to, from someone not blocked either way. null unless all lines exist and share one sender.
async function quoted(s, me, body, now) {
  const [rows] = await s.run([
    body.chat
      ? s.q(
          `SELECT c.n, c.sent AS at, c.message AS text, c.sender AS guest,
             (SELECT pilot FROM pilot_sessions WHERE guest=c.sender AND expires>?3) AS pilot
           FROM chatter c
           WHERE c.n IN (SELECT value FROM json_each(?1)) AND c.sent>?4
             AND c.lobby IN (SELECT f.lobby FROM flock f JOIN pilot_sessions ps ON ps.guest=f.id
               WHERE ps.pilot=?2 AND ps.expires>?3)`,
          JSON.stringify(body.chat),
          me,
          now,
          now - 15 * 60000,
        )
      : s.q(
          `SELECT m.n, m.at, m.text, NULL AS guest, m.pilot FROM loom_messages m
           WHERE m.n IN (SELECT value FROM json_each(?1))
             AND EXISTS(SELECT 1 FROM loom_members x WHERE x.room=m.room AND x.pilot=?2 AND x.role<>'banned')
             AND NOT EXISTS(SELECT 1 FROM pilot_shields WHERE (owner=?2 AND target=m.pilot AND kind='block') OR (owner=m.pilot AND target=?2 AND kind='block'))`,
          JSON.stringify(body.loom),
          me,
        ),
  ]);
  const want = new Set(body.chat ?? body.loom);
  if (rows.length !== want.size) return null;
  const who = new Set(rows.map((r) => r.pilot ?? "guest:" + r.guest));
  if (who.size !== 1) return null;
  return {
    target: [...who][0],
    evidence: rows
      .sort((a, b) => a.n - b.n)
      .map((r) => ({ at: r.at, text: r.text })),
  };
}

async function report(s, me, body, now, reply) {
  // A report about chat names its lines; the server finds who wrote them.
  let evidence = null;
  if (body.chat !== undefined || body.loom !== undefined) {
    if (
      (body.chat !== undefined) === (body.loom !== undefined) ||
      !lines(body.chat ?? body.loom)
    )
      return reply({ error: "report" }, 400);
    const found = await quoted(s, me, body, now);
    if (
      !found ||
      found.target === me ||
      (body.pilot && body.pilot !== found.target)
    )
      return reply({ error: "not-found" }, 404);
    evidence = found.evidence;
    body = { ...body, pilot: found.target };
  }
  const guest =
    typeof body.pilot === "string" && body.pilot.startsWith("guest:");
  if (
    !(callsign(body.pilot) || (guest && evidence)) ||
    body.pilot === me ||
    !reasons.includes(body.reason) ||
    !place(body.place) ||
    (body.note !== undefined &&
      (typeof body.note !== "string" || body.note.length > socialLimits.note))
  )
    return reply({ error: "report" }, 400);
  const [[known], [today]] = await s.run([
    guest
      ? s.q("SELECT ? AS pilot", body.pilot)
      : s.q("SELECT pilot FROM pilots WHERE pilot=?", body.pilot),
    s.q(
      "SELECT COUNT(*) AS n FROM pilot_reports WHERE reporter=? AND at>?",
      me,
      now - 864e5,
    ),
  ]);
  if (!known) return reply({ error: "not-found" }, 404);
  if (today.n >= socialLimits.reportsPerDay)
    return reply({ error: "busy" }, 429);
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  // The same report twice (same person, reason and place) is kept once.
  await s.run([
    s.q(
      // The same report again adds any newly quoted lines and reopens it.
      `INSERT INTO pilot_reports(id,reporter,target,reason,place,note,at,evidence) VALUES(?1,?2,?3,?4,?5,?6,?7,?8)
       ON CONFLICT(reporter,target,reason,place) DO UPDATE SET
         evidence=(SELECT json_group_array(json(value)) FROM (
           SELECT value FROM json_each(COALESCE(pilot_reports.evidence,'[]'))
           UNION ALL SELECT value FROM json_each(excluded.evidence))),
         note=COALESCE(excluded.note,pilot_reports.note), at=excluded.at, status='open'
       WHERE excluded.evidence IS NOT NULL`,
      id,
      me,
      body.pilot,
      body.reason,
      body.place,
      body.note?.trim() || null,
      now,
      evidence && JSON.stringify(evidence),
    ),
    // Reporting a pilot also mutes them for the reporter. A guest who never
    // signed in has no account to mute; the game hides them for the session.
    ...(guest
      ? []
      : [
          s.q(
            "INSERT OR IGNORE INTO pilot_shields(owner,target,kind,at) VALUES(?,?,'mute',?)",
            me,
            body.pilot,
            now,
          ),
        ]),
  ]);
  return reply({
    reported: true,
    muted: guest ? null : body.pilot,
    ...(evidence ? { quoted: evidence.length } : {}),
  });
}

// G4: a board among the player and their friends, from server-confirmed
// medals only (B5). `ref` is a game ("ring-rally") or one event
// ("ring-rally/gate-1"). Opted-out and blocked pilots are left out.
async function board(s, me, body, reply) {
  const ref = body.ref;
  const event = medalKey(ref);
  if (!event && !games.includes(ref)) return reply({ error: "ref" }, 400);
  const [rows] = await s.run([
    s.q(
      `WITH circle(pilot, label) AS (
         SELECT ?1, NULL
         UNION ALL
         SELECT f.friend, f.label FROM pilot_friends f
         JOIN pilot_profiles p ON p.pilot=f.friend AND p.social=1
         WHERE f.owner=?1 AND f.state='friends'
           AND NOT EXISTS(SELECT 1 FROM pilot_shields b WHERE b.kind='block'
             AND ((b.owner=?1 AND b.target=f.friend) OR (b.owner=f.friend AND b.target=?1))))
       SELECT c.pilot, c.label, p.code, m.medal, m.tier, m.time, m.score, m.at
       FROM circle c
       JOIN pilot_medals m ON m.pilot=c.pilot
       LEFT JOIN pilot_profiles p ON p.pilot=c.pilot
       WHERE ${event ? "m.medal=?2" : "m.medal LIKE ?2"}`,
      me,
      event ? ref : ref + "/%",
    ),
  ]);
  const target = event ? bounds.targets[ref] : null;
  // Time ranks when the event is timed, else score; tier always first.
  const byTime = target
    ? target.by === "time"
    : rows.some((r) => r.time !== null) || !rows.some((r) => r.score !== null);
  const best = new Map();
  for (const r of rows) {
    const old = best.get(r.pilot);
    const entry = event
      ? r
      : {
          ...r,
          // A game board ranks by best tier, then by golds and medals held.
          gold: (old?.gold ?? 0) + (r.tier === 3 ? 1 : 0),
          medals: (old?.medals ?? 0) + (r.tier > 0 ? 1 : 0),
          tier: Math.max(old?.tier ?? 0, r.tier),
          at: Math.min(old?.at ?? Infinity, r.at),
        };
    best.set(r.pilot, entry);
  }
  const cmp = (a, b) =>
    b.tier - a.tier ||
    (event
      ? byTime
        ? (a.time ?? Infinity) - (b.time ?? Infinity)
        : (b.score ?? -1) - (a.score ?? -1)
      : b.gold - a.gold || b.medals - a.medals) ||
    a.at - b.at;
  const list = [...best.values()].sort(cmp);
  return reply({
    ref,
    by: event ? (byTime ? "time" : "score") : "medals",
    // Results confirmed by the server (B5); replay checks arrive with T09.
    level: "recorded",
    entries: list.map((r, i) => ({
      rank: i + 1,
      you: r.pilot === me,
      pilot: r.pilot,
      name: r.label ?? (r.code ? showCode(r.code) : null),
      tier: r.tier,
      ...(event
        ? { time: r.time, score: r.score }
        : { gold: r.gold, medals: r.medals }),
      at: r.at,
    })),
  });
}
