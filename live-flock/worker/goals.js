// Daily and weekly goals (F5) and seasonal cups (F6): what the game shows.
// The goals themselves, and how a claim is checked, are in src/save/goals.js
// and the ledger's claim (ledger.js).
import { dayOf, weekOf, DAY } from "../../src/save/economy.js";
import {
  goalBoard,
  LIGHT_GOAL,
  weekStart,
  seasonOf,
  seasonStart,
  cupGames,
  SEASON_DAYS,
} from "../../src/save/goals.js";
import { statements } from "./ledger.js";

export const goalOps = Object.freeze(["goals", "cups"]);

export async function goals(db, profile, body, now, reply) {
  const s = statements(db);
  const me = profile.pilot;
  const day = dayOf(now),
    week = weekOf(now);

  if (body.op === "goals") {
    const [rows, paid] = await s.run([
      s.q(
        "SELECT ref,day,COALESCE(json_extract(answer,'$.run'),0) AS tier FROM wool_ops WHERE pilot=? AND kind='finish' AND day>=? AND json_extract(answer,'$.status')<>'practice'",
        me,
        weekStart(week),
      ),
      s.q(
        "SELECT op FROM wool_ledger WHERE pilot=? AND (op=? OR op=? OR op LIKE ?)",
        me,
        "weekly/" + week,
        "light/" + week,
        `daily/${day}/%`,
      ),
    ]);
    const runs = rows.map((r) => ({
      game: r.ref.split("/")[0],
      tier: r.tier,
      day: r.day,
    }));
    const board = goalBoard(
      now,
      runs.filter((r) => r.day === day),
      runs,
    );
    const claimed = new Set(paid.map((p) => p.op));
    return reply({
      ...board,
      daily: board.daily.map((g) => ({
        ...g,
        claimed: claimed.has(`daily/${day}/${g.id}`),
      })),
      weekly: { ...board.weekly, claimed: claimed.has("weekly/" + week) },
      light: { ...board.light, claimed: claimed.has("light/" + week) },
    });
  }

  if (body.op === "cups") {
    const season = seasonOf(now);
    const [mine, total, friends] = await s.run([
      s.q(
        "SELECT district,event,tier FROM pilot_cups WHERE pilot=? AND season=?",
        me,
        season,
      ),
      s.q(
        "SELECT COUNT(*) AS cups, COALESCE(SUM(tier=3),0) AS gold FROM pilot_cups WHERE pilot=?",
        me,
      ),
      // Friends who share social features and are not blocked either way.
      s.q(
        `SELECT c.pilot,c.district,c.tier FROM pilot_cups c
         JOIN pilot_friends f ON f.owner=?1 AND f.friend=c.pilot AND f.state='friends'
         JOIN pilot_profiles p ON p.pilot=c.pilot AND p.social=1
         WHERE c.season=?2 AND NOT EXISTS(SELECT 1 FROM pilot_shields b WHERE b.kind='block'
           AND ((b.owner=?1 AND b.target=c.pilot) OR (b.owner=c.pilot AND b.target=?1)))
         ORDER BY c.tier DESC, c.at LIMIT 500`,
        me,
        season,
      ),
    ]);
    return reply({
      season,
      ends: (seasonStart(season) + SEASON_DAYS) * DAY,
      games: cupGames(season),
      mine,
      ...total[0],
      friends,
    });
  }
  return reply({ error: "operation" }, 400);
}
