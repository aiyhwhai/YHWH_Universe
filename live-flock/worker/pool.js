import { rack, cleanShot, simulate } from "./billiards.js";
// Two seats per table. Digests never leave the worker. A spectator can only read.
export async function tableRoute(db, body, now, reply, hash) {
  const { room, op, secret } = body;
  if (
    typeof room !== "string" ||
    !/^[A-Z0-9]{6}$/.test(room) ||
    !["read", "join", "leave", "strike", "again"].includes(op) ||
    typeof secret !== "string" ||
    !/^[0-9a-f]{64}$/.test(secret)
  )
    return reply({ error: "table" }, 400);
  const actor = await hash("pool/" + secret);
  const q = (sql, ...args) => db.prepare(sql).bind(...args);
  const one = async (statement) => (await db.batch([statement]))[0].results[0];
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await one(
      q("SELECT version,snapshot FROM moon_tables WHERE code=?", room),
    );
    const t = row
      ? JSON.parse(row.snapshot)
      : {
          state: rack(),
          seats: [null, null],
          heartbeat: [0, 0],
          rev: 0,
          stamp: 0,
          replay: null,
          again: [false, false],
        };
    const reset = () => {
      t.rev++;
      t.state = rack();
      t.again = [false, false];
      t.replay = null;
      t.stamp = now;
    };
    let dirty = false;
    for (let i = 0; i < 2; i++) {
      if (!t.seats[i]) continue;
      const timed =
        t.seats[1 - i] &&
        now - t.stamp > 120000 &&
        (t.state.winner === null ? t.state.turn === i : !t.again[i]);
      if (now - t.heartbeat[i] > 55000 || timed) {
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
    if (op === "strike" || op === "again") {
      if (seat < 0 || !t.seats[1 - seat]) error = "seat";
      else if (body.rev !== t.rev) error = "stale";
      else if (op === "again") {
        if (t.state.winner === null) error = "active";
        else {
          t.again[seat] = true;
          if (t.again.every(Boolean)) {
            const next = 1 - t.state.winner;
            reset();
            t.state.turn = next;
          }
        }
      } else if (
        t.state.turn !== seat ||
        now < t.stamp ||
        t.state.winner !== null
      )
        error = "turn";
      else {
        const input = cleanShot(t.state, body.shot);
        if (!input) error = "invalid";
        else {
          const result = simulate(t.state, input);
          t.replay = {
            from: t.state,
            shot: input,
            start: now,
            duration: result.duration,
          };
          t.state = result.next;
          t.rev++;
          t.stamp = now + result.duration;
        }
      }
    }
    if (dirty) {
      const data = JSON.stringify(t);
      let ok;
      if (row) {
        ok = await one(
          q(
            "UPDATE moon_tables SET snapshot=?,version=version+1,touched=? WHERE code=? AND version=? RETURNING code",
            data,
            now,
            room,
            row.version,
          ),
        );
      } else {
        const replies = await db.batch([
          q("DELETE FROM moon_tables WHERE touched<?", now - 3600000),
          q(
            "INSERT OR IGNORE INTO moon_tables(code,version,touched,snapshot) SELECT ?,1,?,? WHERE (SELECT COUNT(*) FROM moon_tables)<512 RETURNING code",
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
      state: t.state,
      stamp: t.stamp,
      replay: t.stamp + 3200 > now ? t.replay : null,
    });
  }
  return reply({ error: "busy" }, 503);
}
