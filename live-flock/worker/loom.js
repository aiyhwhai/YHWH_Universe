// Loomworks: small rooms to work side by side, joined only by invitation.
//
// A room is found only through its invitation code; there is no list or
// search. Members share text chat, voice calls and one view-only shared
// screen, and nothing of it reaches anyone outside the room. Calls are
// signalled through the server only between two members who are both in the
// room now and have not blocked each other, and never from someone the
// listener muted. A shared screen goes one way: the presenter's offer may only
// send, every viewer's answer may only receive, and neither may open a data
// channel, so a viewer can never control or send anything to the presenter.
//
// Focus blocks are 25 or 50 minutes of quiet work together. The server counts
// a member's minutes from their own heartbeats in the room, and a block pays
// Wool (through the ledger's `focus` claim) only to members it saw for most of
// it, under the daily ceiling for focus.
//
// Licence features, pinning links to shared work from a short list of known
// services, are for adults only (age.js); pins are hidden from under-18s.
import { statements } from "./ledger.js";
import { newCode, readCode, showCode } from "./social.js";
import { ageOf, ADULT, birthOf as birthQuery } from "./age.js";

export const loomOps = Object.freeze([
  "loom-create",
  "loom-join",
  "loom-leave",
  "loom-kick",
  "loom-code",
  "loom-rooms",
  "loom-state",
  "loom-say",
  "loom-signal",
  "loom-present",
  "loom-focus",
  "loom-focus-join",
  "loom-pin",
  "loom-unpin",
]);

export const loomLimits = Object.freeze({
  members: 12,
  owned: 5,
  joined: 20,
  name: 40,
  text: 500,
  // Messages kept per room; older ones are removed as new ones arrive.
  kept: 500,
  // One message a second per member.
  gap: 1000,
  // Heartbeats keep a member "here"; the game sends one every 10 to 15 s.
  here: 30000,
  // A signal waits this long for its recipient.
  signal: 30000,
  sdp: 16384,
  pins: 10,
});
// Services whose share links can be pinned (licence features).
export const pinHosts = Object.freeze([
  "docs.google.com",
  "drive.google.com",
  "www.figma.com",
  "figma.com",
  "github.com",
  "www.notion.so",
  "notion.so",
  "miro.com",
  "www.canva.com",
  "canva.com",
]);

const hex = (v, n) =>
  typeof v === "string" && v.length === n && /^[a-f0-9]+$/.test(v);
const random = (n) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
// Letters, digits, spaces and common punctuation in any script; no control
// or direction-changing characters.
const plain = (v, max) =>
  typeof v === "string" &&
  v.trim().length > 0 &&
  v.length <= max &&
  !/[\p{Cc}‪-‮⁦-⁩​-‏]/u.test(v);
const nonce = (v) => typeof v === "string" && /^[a-z0-9]{8,24}$/.test(v);

export function pinUrl(v) {
  if (typeof v !== "string" || v.length > 300) return null;
  let url;
  try {
    url = new URL(v);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    return null;
  if (!pinHosts.includes(url.hostname)) return null;
  url.hash = "";
  return url.href;
}

// Checks a WebRTC description for what the room allows. Voice: one audio
// section. Screen: video (and optionally audio) sections in one direction
// only, and never a data channel.
export function allowedSdp(kind, sdp, presenterSends) {
  if (
    typeof sdp !== "string" ||
    sdp.length > loomLimits.sdp ||
    !sdp.startsWith("v=0\r\n")
  )
    return false;
  const media = sdp.match(/^m=\S+/gm) || [];
  if (!media.length || media.some((m) => m === "m=application")) return false;
  if (kind === "voice") return media.length === 1 && media[0] === "m=audio";
  if (
    !media.includes("m=video") ||
    media.some((m) => m !== "m=video" && m !== "m=audio")
  )
    return false;
  // Every media section must carry the one direction allowed.
  const sections = sdp.split(/^(?=m=)/m).slice(1);
  const want = presenterSends ? "a=sendonly" : "a=recvonly";
  return sections.every(
    (part) =>
      part.includes(want) &&
      !/^a=(sendrecv|sendonly|recvonly|inactive)\r?$/m.test(
        part.replace(new RegExp("^" + want + "\\r?$", "gm"), ""),
      ),
  );
}

// Neither of two pilots has blocked the other.
const unblocked = (a, b) =>
  `NOT EXISTS(SELECT 1 FROM pilot_shields WHERE kind='block' AND ((owner=${a} AND target=${b}) OR (owner=${b} AND target=${a})))`;

export async function loom(db, profile, body, now, reply) {
  const s = statements(db);
  const me = profile.pilot;
  const op = body.op;

  if (op === "loom-create") {
    if (!plain(body.name, loomLimits.name))
      return reply({ error: "name" }, 400);
    const id = random(12);
    for (let i = 0; i < 5; i++) {
      const code = newCode();
      const [, [made]] = await s.run([
        s.q(
          `INSERT OR IGNORE INTO loom_rooms(id,code,owner,name,created)
           SELECT ?1,?2,?3,?4,?5 WHERE (SELECT COUNT(*) FROM loom_rooms WHERE owner=?3)<?6
             AND (SELECT COUNT(*) FROM loom_members WHERE pilot=?3 AND role<>'banned')<?7`,
          id,
          code,
          me,
          body.name.trim(),
          now,
          loomLimits.owned,
          loomLimits.joined,
        ),
        s.q(
          "INSERT INTO loom_members(room,pilot,role,joined,seen) SELECT id,owner,'owner',created,created FROM loom_rooms WHERE id=?1 AND owner=?2 AND NOT EXISTS(SELECT 1 FROM loom_members WHERE room=?1) RETURNING room",
          id,
          me,
        ),
      ]);
      if (made)
        return reply({
          room: id,
          code: showCode(code),
          name: body.name.trim(),
        });
      const [[taken]] = await s.run([
        s.q("SELECT 1 AS n FROM loom_rooms WHERE code=?", code),
      ]);
      if (!taken) return reply({ error: "limit" }, 409);
    }
    return reply({ error: "busy" }, 503);
  }

  if (op === "loom-join") {
    const code = readCode(body.code);
    if (!code) return reply({ error: "code" }, 400);
    // An unknown code, a full room, a ban or a block by the owner all answer
    // the same way, so a code reveals nothing about who is behind it.
    const [[row]] = await s.run([
      s.q(
        `INSERT INTO loom_members(room,pilot,role,joined,seen)
         SELECT r.id,?2,'member',?3,?3 FROM loom_rooms r WHERE r.code=?1
           AND ${unblocked("r.owner", "?2")}
           AND (EXISTS(SELECT 1 FROM loom_members m WHERE m.room=r.id AND m.pilot=?2)
             OR ((SELECT COUNT(*) FROM loom_members m WHERE m.room=r.id AND m.role<>'banned')<?4
             AND (SELECT COUNT(*) FROM loom_members m WHERE m.pilot=?2 AND m.role<>'banned')<?5))
         ON CONFLICT(room,pilot) DO UPDATE SET seen=excluded.seen WHERE role<>'banned'
         RETURNING room, role`,
        code,
        me,
        now,
        loomLimits.members,
        loomLimits.joined,
      ),
    ]);
    if (!row) return reply({ error: "not-found" }, 404);
    return reply({ room: row.room, role: row.role });
  }

  if (op === "loom-rooms") {
    const [rows] = await s.run([
      s.q(
        `SELECT r.id AS room, r.name, r.code, m.role,
           (SELECT COUNT(*) FROM loom_members x WHERE x.room=r.id AND x.role<>'banned') AS members,
           (SELECT COUNT(*) FROM loom_members x WHERE x.room=r.id AND x.role<>'banned' AND x.seen>?2) AS here
         FROM loom_members m JOIN loom_rooms r ON r.id=m.room
         WHERE m.pilot=?1 AND m.role<>'banned' ORDER BY m.seen DESC`,
        me,
        now - loomLimits.here,
      ),
    ]);
    return reply({
      rooms: rows.map((r) => ({
        ...r,
        // Only the owner hands out the invitation.
        code: r.role === "owner" ? showCode(r.code) : null,
      })),
    });
  }

  // Everything else is about one room the pilot belongs to.
  if (!hex(body.room, 24)) return reply({ error: "room" }, 400);
  const room = body.room;
  const [[mine], [info]] = await s.run([
    s.q(
      "SELECT role FROM loom_members WHERE room=? AND pilot=? AND role<>'banned'",
      room,
      me,
    ),
    s.q(
      "SELECT owner,name,presenter,presenter_at FROM loom_rooms WHERE id=?",
      room,
    ),
  ]);
  if (!mine || !info) return reply({ error: "not-found" }, 404);
  const owner = mine.role === "owner";
  const birth = await birthOf(s, me);
  const adult = (ageOf(birth, now) ?? 0) >= ADULT;

  if (op === "loom-leave") {
    // The longest-standing member takes over a room its owner leaves; a room
    // nobody is left in is removed with everything in it.
    await s.run([
      s.q("DELETE FROM loom_members WHERE room=? AND pilot=?", room, me),
      s.q(
        "DELETE FROM loom_signals WHERE room=?1 AND (sender=?2 OR recipient=?2)",
        room,
        me,
      ),
      s.q(
        "UPDATE loom_rooms SET presenter=NULL,presenter_at=NULL WHERE id=? AND presenter=?",
        room,
        me,
      ),
      ...(owner ? handOver(s, room) : []),
    ]);
    return reply({ left: true });
  }

  if (op === "loom-kick") {
    if (!owner) return reply({ error: "owner" }, 403);
    if (!hex(body.pilot, 24) || body.pilot === me)
      return reply({ error: "pilot" }, 400);
    const [[gone]] = await s.run([
      s.q(
        "UPDATE loom_members SET role='banned' WHERE room=? AND pilot=? AND role='member' RETURNING pilot",
        room,
        body.pilot,
      ),
      s.q(
        "DELETE FROM loom_signals WHERE room=?1 AND (sender=?2 OR recipient=?2)",
        room,
        body.pilot,
      ),
      s.q(
        "UPDATE loom_rooms SET presenter=NULL,presenter_at=NULL WHERE id=? AND presenter=?",
        room,
        body.pilot,
      ),
      s.q(
        "DELETE FROM loom_focus_members WHERE pilot=?2 AND block IN (SELECT id FROM loom_focus WHERE room=?1 AND ends>?3)",
        room,
        body.pilot,
        now,
      ),
    ]);
    return gone ? reply({ removed: true }) : reply({ error: "not-found" }, 404);
  }

  if (op === "loom-code") {
    if (!owner) return reply({ error: "owner" }, 403);
    for (let i = 0; i < 5; i++) {
      const code = newCode();
      const [[done]] = await s.run([
        s.q(
          "UPDATE OR IGNORE loom_rooms SET code=? WHERE id=? RETURNING code",
          code,
          room,
        ),
      ]);
      if (done) return reply({ code: showCode(done.code) });
    }
    return reply({ error: "busy" }, 503);
  }

  if (op === "loom-say") {
    if (!plain(body.text, loomLimits.text) || !nonce(body.nonce))
      return reply({ error: "text" }, 400);
    const [[said], [again]] = await s.run([
      s.q(
        `INSERT OR IGNORE INTO loom_messages(room,pilot,nonce,text,at)
         SELECT ?1,?2,?3,?4,?5 WHERE NOT EXISTS(SELECT 1 FROM loom_messages WHERE room=?1 AND pilot=?2 AND at>?5-?6)
         RETURNING n`,
        room,
        me,
        body.nonce,
        body.text.trim(),
        now,
        loomLimits.gap,
      ),
      s.q(
        "SELECT n FROM loom_messages WHERE pilot=? AND nonce=?",
        me,
        body.nonce,
      ),
      s.q(
        "DELETE FROM loom_messages WHERE room=?1 AND n<=(SELECT n FROM loom_messages WHERE room=?1 ORDER BY n DESC LIMIT 1 OFFSET ?2)",
        room,
        loomLimits.kept,
      ),
    ]);
    // A retried message with the same nonce answers with the first copy.
    if (said || again) return reply({ n: (said ?? again).n });
    return reply({ error: "slow" }, 429);
  }

  if (op === "loom-signal") {
    const kind = body.kind;
    if (
      !["voice", "screen"].includes(kind) ||
      !hex(body.to, 24) ||
      body.to === me
    )
      return reply({ error: "signal" }, 400);
    const live = info.presenter && info.presenter_at > now - loomLimits.here;
    if (kind === "screen") {
      // The presenter offers to a viewer; a viewer answers the presenter.
      const presenting = live && info.presenter === me;
      const answering = live && info.presenter === body.to;
      if (!presenting && !answering) return reply({ error: "presenter" }, 409);
      if (!allowedSdp("screen", body.sdp, presenting))
        return reply({ error: "view-only" }, 400);
    } else if (!allowedSdp("voice", body.sdp))
      return reply({ error: "signal" }, 400);
    // Both here now, not blocked, and the recipient has not muted a voice.
    // A refusal looks like a delivery, so a block or mute stays private.
    await s.run([
      s.q("DELETE FROM loom_signals WHERE at<?", now - loomLimits.signal),
      s.q(
        `INSERT INTO loom_signals(room,sender,recipient,kind,sdp,at)
         SELECT ?1,?2,?3,?4,?5,?6 WHERE EXISTS(SELECT 1 FROM loom_members WHERE room=?1 AND pilot=?3 AND role<>'banned' AND seen>?7)
           AND ${unblocked("?2", "?3")}
           AND NOT EXISTS(SELECT 1 FROM pilot_shields WHERE owner=?3 AND target=?2 AND kind='mute' AND ?4='voice')
         ON CONFLICT(room,sender,recipient,kind) DO UPDATE SET sdp=excluded.sdp,at=excluded.at`,
        room,
        me,
        body.to,
        kind,
        body.sdp,
        now,
        now - loomLimits.here,
      ),
    ]);
    return reply({ sent: true });
  }

  if (op === "loom-present") {
    if (typeof body.on !== "boolean") return reply({ error: "present" }, 400);
    const [[row]] = await s.run([
      body.on
        ? s.q(
            "UPDATE loom_rooms SET presenter=?2,presenter_at=?3 WHERE id=?1 AND (presenter IS NULL OR presenter=?2 OR presenter_at<=?4) RETURNING presenter",
            room,
            me,
            now,
            now - loomLimits.here,
          )
        : s.q(
            "UPDATE loom_rooms SET presenter=NULL,presenter_at=NULL WHERE id=? AND presenter=? RETURNING id AS presenter",
            room,
            me,
          ),
      s.q(
        "DELETE FROM loom_signals WHERE room=?1 AND kind='screen' AND (sender=?2 OR recipient=?2)",
        room,
        me,
      ),
    ]);
    if (body.on && !row) return reply({ error: "presenter" }, 409);
    return reply({ presenting: body.on });
  }

  if (op === "loom-focus") {
    if (![25, 50].includes(body.minutes))
      return reply({ error: "minutes" }, 400);
    const id = random(12);
    const [[made]] = await s.run([
      s.q(
        `INSERT INTO loom_focus(id,room,starter,minutes,starts,ends)
         SELECT ?1,?2,?3,?4,?5,?5+?4*60000 WHERE NOT EXISTS(SELECT 1 FROM loom_focus WHERE room=?2 AND ends>?5)
         RETURNING id, starts, ends`,
        id,
        room,
        me,
        body.minutes,
        now,
      ),
      s.q(
        "INSERT INTO loom_focus_members(block,pilot,joined,minutes,last) SELECT id,?2,?3,0,?3 FROM loom_focus WHERE id=?1",
        id,
        me,
        now,
      ),
    ]);
    if (!made) return reply({ error: "running" }, 409);
    return reply({
      block: made.id,
      starts: made.starts,
      ends: made.ends,
      minutes: body.minutes,
    });
  }

  if (op === "loom-focus-join") {
    const [[block]] = await s.run([
      s.q(
        `INSERT INTO loom_focus_members(block,pilot,joined,minutes,last)
         SELECT id,?2,?3,0,?3 FROM loom_focus WHERE room=?1 AND starts<=?3 AND ends>?3
         ON CONFLICT(block,pilot) DO NOTHING RETURNING block`,
        room,
        me,
        now,
      ),
    ]);
    const [[active]] = await s.run([
      s.q(
        "SELECT id,starts,ends,minutes FROM loom_focus WHERE room=? AND ends>?",
        room,
        now,
      ),
    ]);
    if (!active) return reply({ error: "not-found" }, 404);
    return reply({
      block: active.id,
      starts: active.starts,
      ends: active.ends,
      minutes: active.minutes,
      joined: !!block || undefined,
    });
  }

  if (op === "loom-pin" || op === "loom-unpin") {
    // age.js has already refused anyone under 18.
    const url = pinUrl(body.url);
    if (!url) return reply({ error: "url" }, 400);
    if (op === "loom-unpin") {
      await s.run([
        s.q(
          "DELETE FROM loom_pins WHERE room=? AND url=? AND (pilot=? OR ?)",
          room,
          url,
          me,
          owner ? 1 : 0,
        ),
      ]);
      return reply({ unpinned: true });
    }
    const [[pinned]] = await s.run([
      s.q(
        `INSERT OR IGNORE INTO loom_pins(room,url,pilot,at)
         SELECT ?1,?2,?3,?4 WHERE (SELECT COUNT(*) FROM loom_pins WHERE room=?1)<?5 RETURNING url`,
        room,
        url,
        me,
        now,
        loomLimits.pins,
      ),
    ]);
    return pinned ? reply({ pinned: url }) : reply({ error: "limit" }, 409);
  }

  if (op === "loom-state") {
    const after =
      Number.isSafeInteger(body.after) && body.after >= 0 ? body.after : 0;
    const results = await s.run([
      // A minute counted in a running focus block, but only while the member
      // keeps sending heartbeats: after a gap of more than 45 s the count
      // starts again from now, so time away is never credited.
      s.q(
        `UPDATE loom_focus_members SET minutes=MIN(minutes+1,(SELECT minutes FROM loom_focus WHERE id=block)),last=MAX(last+60000,?3-45000)
         WHERE pilot=?2 AND last<=?3-60000 AND block IN (SELECT id FROM loom_focus WHERE room=?1 AND starts<=?3 AND ends>?3)
           AND (SELECT seen FROM loom_members WHERE room=?1 AND pilot=?2)>?3-45000`,
        room,
        me,
        now,
      ),
      s.q(
        `UPDATE loom_focus_members SET last=?3
         WHERE pilot=?2 AND block IN (SELECT id FROM loom_focus WHERE room=?1 AND starts<=?3 AND ends>?3)
           AND (SELECT seen FROM loom_members WHERE room=?1 AND pilot=?2)<=?3-45000`,
        room,
        me,
        now,
      ),
      // The heartbeat itself: here now.
      s.q(
        "UPDATE loom_members SET seen=? WHERE room=? AND pilot=?",
        now,
        room,
        me,
      ),
      s.q(
        "UPDATE loom_rooms SET presenter_at=? WHERE id=? AND presenter=?",
        now,
        room,
        me,
      ),
      s.q(
        `SELECT m.pilot,m.role,m.seen>?3 AS here,
           EXISTS(SELECT 1 FROM pilot_shields WHERE owner=?2 AND target=m.pilot) AS shielded
         FROM loom_members m WHERE m.room=?1 AND m.role<>'banned'
           AND ${unblocked("?2", "m.pilot")} ORDER BY m.role<>'owner', m.joined, m.pilot`,
        room,
        me,
        now - loomLimits.here,
      ),
      // Text from members either side of a block, or that this member muted,
      // is left out for this member alone.
      s.q(
        `SELECT n,pilot,text,at FROM loom_messages WHERE room=?1 AND n>?2
           AND NOT EXISTS(SELECT 1 FROM pilot_shields WHERE (owner=?3 AND target=pilot) OR (owner=pilot AND target=?3 AND kind='block'))
         ORDER BY n DESC LIMIT 50`,
        room,
        after,
        me,
      ),
      s.q(
        `SELECT sender,kind,sdp,at FROM loom_signals WHERE room=?1 AND recipient=?2 AND at>?3
           AND ${unblocked("?2", "sender")}`,
        room,
        me,
        now - loomLimits.signal,
      ),
      s.q(
        `SELECT f.id,f.starter,f.minutes,f.starts,f.ends,
           (SELECT minutes FROM loom_focus_members WHERE block=f.id AND pilot=?2) AS mine,
           (SELECT COUNT(*) FROM loom_focus_members WHERE block=f.id) AS taking
         FROM loom_focus f WHERE f.room=?1 AND f.ends>?3 - 3600000 ORDER BY f.ends DESC LIMIT 1`,
        room,
        me,
        now,
      ),
      s.q("SELECT url,pilot,at FROM loom_pins WHERE room=? ORDER BY at", room),
    ]);
    const [, , , , members, messages, signals, [focus], pins] = results;
    const live =
      info.presenter &&
      (info.presenter === me || info.presenter_at > now - loomLimits.here);
    return reply({
      room,
      name: info.name,
      role: mine.role,
      members: members.map((m) => ({
        pilot: m.pilot,
        role: m.role,
        here: !!m.here,
        muted: !!m.shielded,
      })),
      messages: messages.reverse(),
      signals,
      presenter: live ? info.presenter : null,
      focus: focus
        ? {
            block: focus.id,
            starter: focus.starter,
            minutes: focus.minutes,
            starts: focus.starts,
            ends: focus.ends,
            running: focus.ends > now,
            taking: focus.taking,
            mine: focus.mine,
          }
        : null,
      // Licence features: adults only.
      pins: adult ? pins : [],
    });
  }

  return reply({ error: "operation" }, 400);
}

async function birthOf(s, pilot) {
  const [[row]] = await s.run([s.q(birthQuery, pilot)]);
  return row?.birth ?? null;
}

// Statements that pass a room to its longest-standing member, or remove it
// when nobody is left. Run after the owner's own row is gone.
export function handOver(s, room) {
  return [
    s.q(
      `UPDATE loom_members SET role='owner' WHERE room=?1 AND pilot=(
         SELECT pilot FROM loom_members WHERE room=?1 AND role='member' ORDER BY joined LIMIT 1)
       AND NOT EXISTS(SELECT 1 FROM loom_members WHERE room=?1 AND role='owner')`,
      room,
    ),
    s.q(
      "UPDATE loom_rooms SET owner=(SELECT pilot FROM loom_members WHERE room=?1 AND role='owner') WHERE id=?1 AND EXISTS(SELECT 1 FROM loom_members WHERE room=?1 AND role='owner')",
      room,
    ),
    // Nobody left: the room goes with its text, calls and pins. Finished
    // focus blocks stay, so members can still claim them.
    ...[
      "loom_messages WHERE room=?1",
      "loom_signals WHERE room=?1",
      "loom_pins WHERE room=?1",
      "loom_members WHERE room=?1",
      "loom_rooms WHERE id=?1",
    ].map((what) =>
      s.q(
        `DELETE FROM ${what} AND NOT EXISTS(SELECT 1 FROM loom_members WHERE room=?1 AND role='owner')`,
        room,
      ),
    ),
  ];
}
