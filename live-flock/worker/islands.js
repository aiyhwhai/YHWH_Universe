// Island visits and likes (G2).
//
// A friend can visit an island and leave one like a day. What a visitor sees
// comes from the server's records, never from the owner's device (trust
// rules): set pieces the server holds for the owner, the vehicles it holds,
// and only verified medals on the trophy shelf (trust rules choice 2). The
// owner's stage, sheep and layout come from their cloud save, limited to
// those pieces. An Aureus look is shown only once the server approves wishes.
import { dayOf } from "../../src/save/economy.js";
import { normalise } from "../../src/save/schema.js";
import { freeVehicles } from "../../src/save/catalog.js";
import { statements } from "./ledger.js";

export const islandOps = Object.freeze(["visit", "like", "island-stats"]);
const callsign = (v) => typeof v === "string" && /^[a-f0-9]{24}$/.test(v);

// Friends, both with social features on, and no block either way.
const canVisit = `EXISTS(SELECT 1 FROM pilot_friends f WHERE f.owner=?1 AND f.friend=?2 AND f.state='friends')
  AND EXISTS(SELECT 1 FROM pilot_profiles p WHERE p.pilot=?2 AND p.social=1)
  AND NOT EXISTS(SELECT 1 FROM pilot_profiles p WHERE p.pilot=?1 AND p.social=0)
  AND NOT EXISTS(SELECT 1 FROM pilot_shields b WHERE b.kind='block' AND ((b.owner=?1 AND b.target=?2) OR (b.owner=?2 AND b.target=?1)))`;

export async function islands(db, profile, body, now, reply) {
  const s = statements(db);
  const me = profile.pilot;
  const day = dayOf(now);

  if (body.op === "island-stats") {
    const [[totals], recent] = await s.run([
      s.q(
        "SELECT COUNT(*) AS visits, COALESCE(SUM(liked),0) AS likes, COALESCE(SUM(day=?2),0) AS today, COALESCE(SUM(liked AND day=?2),0) AS likesToday FROM island_visits WHERE owner=?1",
        me,
        day,
      ),
      s.q(
        "SELECT visitor,liked,at FROM island_visits WHERE owner=? ORDER BY at DESC LIMIT 20",
        me,
      ),
    ]);
    return reply({ ...totals, recent });
  }

  if (!callsign(body.pilot) || body.pilot === me)
    return reply({ error: "pilot" }, 400);
  const owner = body.pilot;

  if (body.op === "like") {
    const [[ok], [row], [t]] = await s.run([
      s.q(`SELECT ${canVisit} AS ok`, me, owner),
      s.q(
        `UPDATE island_visits SET liked=1 WHERE owner=?2 AND visitor=?1 AND day=?3 AND liked=0 AND ${canVisit} RETURNING liked`,
        me,
        owner,
        day,
      ),
      s.q(
        "SELECT COALESCE(SUM(liked),0) AS likes, MAX(liked AND visitor=?2 AND day=?3) AS mine FROM island_visits WHERE owner=?1",
        owner,
        me,
        day,
      ),
    ]);
    if (!ok?.ok) return reply({ error: "not-found" }, 404);
    // Liking needs a visit today; a second like the same day changes nothing.
    if (!row && !t.mine) return reply({ error: "visit-first" }, 409);
    return reply({ likes: t.likes, liked: true });
  }

  if (body.op === "visit") {
    const [[ok]] = await s.run([s.q(`SELECT ${canVisit} AS ok`, me, owner)]);
    // Not a friend, blocked or opted out: the same answer as nobody there.
    if (!ok?.ok) return reply({ error: "not-found" }, 404);
    const [, [save], items, medals, [likes]] = await s.run([
      s.q(
        "INSERT OR IGNORE INTO island_visits(owner,visitor,day,at) VALUES(?,?,?,?)",
        owner,
        me,
        day,
        now,
      ),
      s.q("SELECT body FROM pilot_saves WHERE pilot=?", owner),
      s.q("SELECT item,count FROM wool_items WHERE pilot=?", owner),
      s.q(
        "SELECT medal,tier,time,score FROM pilot_medals WHERE pilot=? AND tier>0 ORDER BY tier DESC, medal",
        owner,
      ),
      s.q(
        "SELECT COALESCE(SUM(liked),0) AS likes, MAX(liked AND visitor=?2 AND day=?3) AS mine FROM island_visits WHERE owner=?1",
        owner,
        me,
        day,
      ),
    ]);
    let cloud = null;
    try {
      cloud = save ? normalise(JSON.parse(save.body), { now }) : null;
    } catch {}
    const held = new Map(items.map((r) => [r.item, r.count]));
    // Each placed piece must be held by the server, at most as often as held.
    const used = new Map();
    const pieces = (cloud?.island.pieces ?? []).filter((p) => {
      const n = used.get(p.piece) ?? 0;
      if (n >= (held.get("piece/" + p.piece) ?? 0)) return false;
      used.set(p.piece, n + 1);
      return true;
    });
    const vehicles = Object.keys(cloud?.garage.vehicles ?? {}).filter(
      (k) =>
        Object.values(freeVehicles).includes(k) || held.has("vehicle/" + k),
    );
    return reply({
      pilot: owner,
      // Placed pieces the server has no record of, which visitors don't see.
      // Until F2 sells pieces for server Wool, that is all of them.
      hidden: (cloud?.island.pieces.length ?? 0) - pieces.length,
      sheep: cloud?.pilot.sheep ?? null,
      stage: cloud?.island.stage ?? 0,
      pieces,
      aureus: null,
      vehicles,
      shelf: medals,
      likes: likes.likes,
      liked: !!likes.mine,
    });
  }
  return reply({ error: "operation" }, 400);
}
