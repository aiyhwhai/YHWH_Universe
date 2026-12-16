// Live heats (G6): races between pilots where the server keeps the clock.
//
// The host opens a heat for one event and shares its code. When the host
// starts it, the server sets the start a few seconds ahead, so every racer
// sees the same countdown whatever their latency. A racer reports only which
// checkpoint they passed; the server stamps it with its own clock, accepts
// checkpoints only in order and no faster than a pilot can fly, and writes
// each one to `heat_log`, so a heat can be replayed and checked afterwards.
// Finish order is the order of the server's stamps. A racer the server has not
// heard from for 30 seconds is out (DNF); a heat ends when every racer has
// finished or is out, or at its time limit, so nobody leaving can hang it.
//
// Reports are idempotent: a checkpoint sent again after a lost reply is
// answered with the state the server already has, never counted twice.
// A heat pays no Wool of its own; the game still sends its ordinary finish
// claim (ledger.js), and the heat result is the server's record of the race.
import { medalKey } from "../../src/save/schema.js";
import { practice, bounds } from "../../src/save/economy.js";
import { statements } from "./ledger.js";
import { newCode, readCode, showCode } from "./social.js";

export const heatOps = Object.freeze([
  "heat-create",
  "heat-join",
  "heat-leave",
  "heat-start",
  "heat-pass",
  "heat-state",
]);

export const heatLimits = Object.freeze({
  racers: 12,
  // From the start request to the start: the shared countdown.
  countdown: 5000,
  // The longest a heat runs after its start.
  duration: 15 * 60000,
  // Silence after which a racer is out.
  silence: 30000,
  // The fastest a checkpoint can follow the one before.
  segment: 250,
  // A heat nobody starts is removed after this long.
  idle: 30 * 60000,
});

const hex = (v, n) =>
  typeof v === "string" && v.length === n && /^[a-f0-9]+$/.test(v);
const random = (n) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const blockedWith = (a, b) =>
  `EXISTS(SELECT 1 FROM pilot_shields WHERE kind='block' AND ((owner=${a} AND target=${b}) OR (owner=${b} AND target=${a})))`;

/**
 * Places from the racers' rows, as the server sees them at `now`: finishers
 * by time, then those still racing by checkpoint (earliest first on a tie),
 * then those out.
 */
export function standings(heat, racers, now) {
  const over = heat.ends !== null && now >= heat.ends;
  const rows = racers.map((r) => {
    const out =
      r.finish === null &&
      heat.starts !== null &&
      now >= heat.starts &&
      (over || now - r.last > heatLimits.silence);
    return {
      pilot: r.pilot,
      cp: r.cp,
      at: r.at ?? null,
      finish: r.finish,
      out,
    };
  });
  rows.sort(
    (a, b) =>
      (a.finish === null) - (b.finish === null) ||
      (a.finish ?? 0) - (b.finish ?? 0) ||
      a.out - b.out ||
      b.cp - a.cp ||
      (a.at ?? 0) - (b.at ?? 0) ||
      (a.pilot < b.pilot ? -1 : 1),
  );
  return rows.map((r, i) => ({ ...r, place: i + 1 }));
}

export async function heats(db, profile, body, now, reply) {
  const s = statements(db);
  const me = profile.pilot;
  const op = body.op;

  if (op === "heat-create") {
    const game = typeof body.event === "string" ? body.event.split("/")[0] : "";
    if (!medalKey(body.event) || practice.includes(game))
      return reply({ error: "event" }, 400);
    if (
      !Number.isInteger(body.checkpoints) ||
      body.checkpoints < 1 ||
      body.checkpoints > 64
    )
      return reply({ error: "checkpoints" }, 400);
    const id = random(12);
    for (let i = 0; i < 5; i++) {
      const code = newCode();
      const [, , [made]] = await s.run([
        // Heats nobody started, and finished heats' codes, are cleared away.
        s.q(
          "DELETE FROM heat_racers WHERE heat IN (SELECT id FROM heats WHERE starts IS NULL AND created<?)",
          now - heatLimits.idle,
        ),
        s.q(
          "DELETE FROM heats WHERE starts IS NULL AND created<?",
          now - heatLimits.idle,
        ),
        s.q(
          "INSERT OR IGNORE INTO heats(id,code,host,event,checkpoints,created) VALUES(?,?,?,?,?,?) RETURNING id",
          id,
          code,
          me,
          body.event,
          body.checkpoints,
          now,
        ),
        s.q(
          "INSERT INTO heat_racers(heat,pilot,joined,last) SELECT id,host,created,created FROM heats WHERE id=?1 AND NOT EXISTS(SELECT 1 FROM heat_racers WHERE heat=?1)",
          id,
        ),
      ]);
      if (made) return reply({ heat: id, code: showCode(code) });
    }
    return reply({ error: "busy" }, 503);
  }

  if (op === "heat-join") {
    const code = readCode(body.code);
    if (!code) return reply({ error: "code" }, 400);
    // Unknown, started, full or blocked: all answer the same.
    const [[row]] = await s.run([
      s.q(
        `INSERT INTO heat_racers(heat,pilot,joined,last)
         SELECT h.id,?2,?3,?3 FROM heats h WHERE h.code=?1
           AND (EXISTS(SELECT 1 FROM heat_racers r WHERE r.heat=h.id AND r.pilot=?2)
             OR (h.starts IS NULL
               AND (SELECT COUNT(*) FROM heat_racers r WHERE r.heat=h.id)<?4
               AND NOT EXISTS(SELECT 1 FROM heat_racers r WHERE r.heat=h.id AND ${blockedWith("r.pilot", "?2")})))
         ON CONFLICT(heat,pilot) DO UPDATE SET last=excluded.last
           WHERE (SELECT starts FROM heats WHERE id=heat_racers.heat) IS NULL
         RETURNING heat`,
        code,
        me,
        now,
        heatLimits.racers,
      ),
    ]);
    if (row) return reply({ heat: row.heat });
    // A retry from a racer already in a heat that has started since.
    const [[already]] = await s.run([
      s.q(
        "SELECT r.heat FROM heat_racers r JOIN heats h ON h.id=r.heat WHERE h.code=? AND r.pilot=?",
        code,
        me,
      ),
    ]);
    return already
      ? reply({ heat: already.heat })
      : reply({ error: "not-found" }, 404);
  }

  if (!hex(body.heat, 24)) return reply({ error: "heat" }, 400);
  const id = body.heat;
  const read = () =>
    s.run([
      s.q(
        "SELECT id,code,host,event,checkpoints,created,starts,ends FROM heats WHERE id=?",
        id,
      ),
      s.q(
        `SELECT r.pilot,r.cp,r.last,r.finish,(SELECT MAX(at) FROM heat_log l WHERE l.heat=r.heat AND l.pilot=r.pilot) AS at
         FROM heat_racers r WHERE r.heat=?`,
        id,
      ),
    ]);
  let [[heat], racers] = await read();
  if (!heat || !racers.some((r) => r.pilot === me))
    return reply({ error: "not-found" }, 404);

  if (op === "heat-leave") {
    if (heat.starts === null) {
      await s.run([
        s.q(
          "DELETE FROM heat_racers WHERE heat=?1 AND pilot=?2 AND (SELECT starts FROM heats WHERE id=?1) IS NULL",
          id,
          me,
        ),
        // An empty heat is removed; otherwise the next racer to join hosts.
        s.q(
          "DELETE FROM heats WHERE id=?1 AND starts IS NULL AND NOT EXISTS(SELECT 1 FROM heat_racers WHERE heat=?1)",
          id,
        ),
        s.q(
          "UPDATE heats SET host=(SELECT pilot FROM heat_racers WHERE heat=?1 ORDER BY joined, pilot LIMIT 1) WHERE id=?1 AND host=?2 AND starts IS NULL",
          id,
          me,
        ),
      ]);
    } else {
      // Once racing, leaving is retiring: out at once.
      await s.run([
        s.q(
          "UPDATE heat_racers SET last=0 WHERE heat=? AND pilot=? AND finish IS NULL",
          id,
          me,
        ),
      ]);
    }
    return reply({ left: true });
  }

  if (op === "heat-start") {
    if (heat.host !== me) return reply({ error: "host" }, 403);
    // Already started (a retry after a lost reply): the start stands.
    if (heat.starts !== null) return reply(view(heat, racers, me, now));
    const starts = now + heatLimits.countdown;
    await s.run([
      s.q(
        "UPDATE heats SET starts=?2,ends=?3 WHERE id=?1 AND starts IS NULL",
        id,
        starts,
        starts + heatLimits.duration,
      ),
      // Everyone starts with a clean slate from the start.
      s.q(
        "UPDATE heat_racers SET last=?2 WHERE heat=?1 AND cp=0 AND (SELECT starts FROM heats WHERE id=?1)=?2",
        id,
        starts,
      ),
    ]);
    [[heat], racers] = await read();
    return reply(view(heat, racers, me, now));
  }

  if (op === "heat-pass") {
    const cp = body.cp;
    if (!Number.isInteger(cp) || cp < 1 || cp > heat.checkpoints)
      return reply({ error: "cp" }, 400);
    const mine = racers.find((r) => r.pilot === me);
    // Already counted (a retry after a lost reply): answer with what stands.
    if (mine.cp >= cp) return reply(view(heat, racers, me, now));
    if (heat.starts === null || now < heat.starts)
      return reply({ error: "not-started" }, 409);
    const finishing = cp === heat.checkpoints;
    const [, [moved]] = await s.run([
      s.q(
        `INSERT INTO heat_log(heat,pilot,cp,at)
         SELECT heat,pilot,?3,?4 FROM heat_racers r WHERE heat=?1 AND pilot=?2 AND cp=?3-1 AND finish IS NULL
           AND last>?4-?5 AND ?4>=(SELECT starts FROM heats WHERE id=?1) AND ?4<(SELECT ends FROM heats WHERE id=?1)
           AND ?4-COALESCE((SELECT MAX(at) FROM heat_log l WHERE l.heat=?1 AND l.pilot=?2),(SELECT starts FROM heats WHERE id=?1))>=?6
           AND (?7=0 OR ?4-(SELECT starts FROM heats WHERE id=?1)>=?8)`,
        id,
        me,
        cp,
        now,
        heatLimits.silence,
        heatLimits.segment,
        finishing ? 1 : 0,
        bounds.minTime,
      ),
      s.q(
        `UPDATE heat_racers SET cp=?3,last=?4,finish=CASE WHEN ?5 THEN ?4-(SELECT starts FROM heats WHERE id=?1) END
         WHERE heat=?1 AND pilot=?2 AND cp=?3-1 AND EXISTS(SELECT 1 FROM heat_log WHERE heat=?1 AND pilot=?2 AND cp=?3 AND at=?4)
         RETURNING cp`,
        id,
        me,
        cp,
        now,
        finishing ? 1 : 0,
      ),
      // When the last racer finishes or is out, the heat ends there.
      settle(s, id, now),
    ]);
    [[heat], racers] = await read();
    if (!moved) {
      const again = racers.find((r) => r.pilot === me);
      // A concurrent retry may have counted it first.
      if (again.cp < cp)
        return reply(
          {
            error: cp > again.cp + 1 ? "order" : "refused",
            ...view(heat, racers, me, now),
          },
          409,
        );
    }
    return reply(view(heat, racers, me, now));
  }

  if (op === "heat-state") {
    // A heartbeat: a racer still racing is not out.
    await s.run([
      s.q(
        "UPDATE heat_racers SET last=?3 WHERE heat=?1 AND pilot=?2 AND finish IS NULL AND last>0 AND (last>?3-?4 OR (SELECT starts FROM heats WHERE id=?1)>?3 OR (SELECT starts FROM heats WHERE id=?1) IS NULL)",
        id,
        me,
        now,
        heatLimits.silence,
      ),
      settle(s, id, now),
    ]);
    [[heat], racers] = await read();
    const result = view(heat, racers, me, now);
    // The replayable log, once the heat is over.
    if (result.over) {
      const [log] = await s.run([
        s.q(
          "SELECT pilot,cp,at FROM heat_log WHERE heat=? ORDER BY at, pilot",
          id,
        ),
      ]);
      result.log = log;
    }
    return reply(result);
  }

  return reply({ error: "operation" }, 400);
}

// Once every racer has finished or is out, the heat ends at the moment that
// became true: the last finish, or the last racer's silence running out.
const settle = (s, id, now) =>
  s.q(
    `UPDATE heats SET ends=MIN(ends,MAX(starts,(SELECT MAX(CASE WHEN finish IS NOT NULL THEN heats.starts+finish
       WHEN last=0 THEN 0 ELSE last+?3 END) FROM heat_racers WHERE heat=?1)))
     WHERE id=?1 AND starts<=?2 AND ends>?2 AND NOT EXISTS(
       SELECT 1 FROM heat_racers WHERE heat=?1 AND finish IS NULL AND last>?2-?3)`,
    id,
    now,
    heatLimits.silence,
  );

function view(heat, racers, me, now) {
  const over = heat.ends !== null && now >= heat.ends;
  return {
    heat: heat.id,
    event: heat.event,
    checkpoints: heat.checkpoints,
    host: heat.host,
    // Only the host shares the code, and only before the start.
    code: heat.host === me && heat.starts === null ? showCode(heat.code) : null,
    // The server's clock, so the game can line up its countdown.
    now,
    starts: heat.starts,
    ends: heat.ends,
    over,
    racers: standings(heat, racers, now),
  };
}
