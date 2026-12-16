import { newFrame } from "./snooker.js";
import { playStroke, cleanInput, decide } from "./snooker-stroke.js";
// Online snooker for two friends (build list G5). The server holds the seats,
// the turn and the frame, and plays every stroke on the shared physics, so a
// client can only ask for a stroke, never report one. Seat secrets are stored
// as digests and never returned. Anyone with the room code can watch.
const TURN = 120000,
  AWAY = 55000;
export async function snookerRoute(db, body, now, reply, hash, random = Math.random) {
  const { room, op, secret } = body;
  if (
    typeof room !== "string" ||
    !/^[A-Z0-9]{6}$/.test(room) ||
    !["read", "join", "leave", "strike", "decide", "again"].includes(op) ||
    typeof secret !== "string" ||
    !/^[0-9a-f]{64}$/.test(secret)
  )
    return reply({ error: "table" }, 400);
  const actor = await hash("snooker/" + secret);
  const q = (sql, ...args) => db.prepare(sql).bind(...args);
  const one = async (statement) => (await db.batch([statement]))[0].results[0];
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await one(
      q("SELECT version,snapshot FROM snooker_tables WHERE code=?", room),
    );
    const t = row
      ? JSON.parse(row.snapshot)
      : {
          frame: newFrame(),
          seats: [null, null],
          heartbeat: [0, 0],
          rev: 0,
          stamp: 0,
          replay: null,
          again: [false, false],
          breaker: 0,
        };
    const reset = (first = 0) => {
      t.rev++;
      t.frame = newFrame({ first });
      t.breaker = first;
      t.again = [false, false];
      t.replay = null;
      t.stamp = now;
    };
    let dirty = false;
    // Free a seat whose player left, or ran out of time with a friend waiting.
    for (let i = 0; i < 2; i++) {
      if (!t.seats[i]) continue;
      const timed =
        t.seats[1 - i] &&
        now - t.stamp > TURN &&
        (!t.frame.over ? t.frame.turn === i : !t.again[i]);
      if (now - t.heartbeat[i] > AWAY || timed) {
        t.seats[i] = null;
        dirty = true;
      }
    }
    if (dirty) reset();
    let seat = t.seats.indexOf(actor),
      error = "";
    if (op === "join" && seat < 0) {
      seat = t.seats.indexOf(null);
      if (seat >= 0) {
        t.seats[seat] = actor;
        reset();
        dirty = true;
      } else error = "full";
    }
    if (seat >= 0) {
      if (op === "leave") {
        t.seats[seat] = null;
        reset();
        seat = -1;
        dirty = true;
      } else if (now - t.heartbeat[seat] >= 9000 || op !== "read") {
        t.heartbeat[seat] = now;
        dirty = true;
      }
    }
    if (["strike", "decide", "again"].includes(op)) {
      const f = t.frame;
      if (seat < 0 || !t.seats[1 - seat]) error = "seat";
      else if (body.rev !== t.rev) error = "stale";
      else if (op === "again") {
        if (!f.over) error = "active";
        else {
          t.again[seat] = true;
          if (t.again.every(Boolean)) reset(1 - t.breaker);
        }
      } else if (f.over || f.turn !== seat || now < t.stamp) error = "turn";
      else if (op === "decide") {
        const choice = body.choice;
        const next =
          typeof choice === "string" &&
          ["putback", "replace", "first", "second", "concede"].includes(choice)
            ? decide(f, choice, seat)
            : null;
        if (!next) error = "invalid";
        else {
          t.frame = next;
          t.replay = null;
          t.rev++;
          t.stamp = now;
        }
      } else {
        const input = cleanInput(f, body.input);
        const played = input && playStroke(f, input);
        if (!played) error = "invalid";
        else {
          let next = played.next;
          // A tie re-spots the black. Lots decide who chooses the first stroke.
          if (next.awaiting === "respot-choice")
            next = { ...next, turn: random() < 0.5 ? 0 : 1 };
          const duration = Math.round(played.result.duration * 1000) + 400;
          t.replay = { from: f, input, start: now, duration };
          t.frame = next;
          t.rev++;
          t.stamp = now + duration;
        }
      }
    }
    if (dirty) {
      const data = JSON.stringify(t);
      let ok;
      if (row) {
        ok = await one(
          q(
            "UPDATE snooker_tables SET snapshot=?,version=version+1,touched=? WHERE code=? AND version=? RETURNING code",
            data,
            now,
            room,
            row.version,
          ),
        );
      } else {
        const replies = await db.batch([
          q("DELETE FROM snooker_tables WHERE touched<?", now - 3600000),
          q(
            "INSERT OR IGNORE INTO snooker_tables(code,version,touched,snapshot) SELECT ?,1,?,? WHERE (SELECT COUNT(*) FROM snooker_tables)<512 RETURNING code",
            room,
            now,
            data,
          ),
        ]);
        ok = replies[1].results[0];
      }
      if (!ok) continue;
    }
    return reply({
      room,
      seat,
      error,
      rev: t.rev,
      now,
      players: t.seats.map(Boolean),
      again: t.again,
      frame: t.frame,
      stamp: t.stamp,
      replay: t.stamp + 3200 > now ? t.replay : null,
    });
  }
  return reply({ error: "busy" }, 503);
}
