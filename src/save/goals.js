// Daily and weekly goals (F5) and seasonal cups (F6).
//
// The server sets the goals: three a day and two a week (one from a pool and
// a smaller one that is always ten finishes), the same for every
// player, picked from the pools below by the server's own day and week. A
// goal is complete only when the server's own finish records show it, so a
// claim cannot pay for play that never happened (trust rules, B5). The game
// imports this module to show the same goals and progress offline.
//
// A season lasts 28 days. In each season every district names one cup game
// (the next one each season, never free practice); a player's cup is the best
// medal they finish that game with during the season. Cups are badges only:
// they pay no Wool.
import { districts } from "./catalog.js?v=60b0d54eee84";
import { DAY, dayOf, weekOf, flagships, practice } from "./economy.js?v=ddd1df4458db";

const districtOf = new Map(
  Object.entries(districts).flatMap(([d, list]) => list.map((g) => [g, d])),
);
const districtNames = Object.keys(districts);

// A run is one finish the server accepted: { game, tier } (tier 0 to 3).
const count = (runs, test) => runs.filter(test).length;
// Games outside the districts (Lowfold at ground level) count towards no district.
const spread = (runs) => new Set(runs.map((r) => districtOf.get(r.game)).filter(Boolean)).size;

// Each goal: what it asks, as a target and the progress towards it.
const goal = (need, progress) => ({ need, progress });
export const dailyGoals = Object.freeze({
  "finish-3": goal(3, (runs) => runs.length),
  "finish-5": goal(5, (runs) => runs.length),
  flagship: goal(1, (runs) => count(runs, (r) => flagships.includes(r.game))),
  medal: goal(1, (runs) => count(runs, (r) => r.tier >= 1)),
  silver: goal(1, (runs) => count(runs, (r) => r.tier >= 2)),
  gold: goal(1, (runs) => count(runs, (r) => r.tier >= 3)),
  "two-districts": goal(2, spread),
  ...Object.fromEntries(
    districtNames.map((d) => [
      "district-" + d,
      goal(1, (runs) => count(runs, (r) => districtOf.get(r.game) === d)),
    ]),
  ),
});
export const weeklyGoals = Object.freeze({
  "district-tour": goal(districtNames.length, spread),
  "gold-3": goal(3, (runs) => count(runs, (r) => r.tier >= 3)),
  "finish-25": goal(25, (runs) => runs.length),
  "medals-10": goal(10, (runs) => count(runs, (r) => r.tier >= 1)),
});

// The second, smaller weekly goal: the same every week (F7 playtest: a casual
// player finishes about 15 games a week and never reached 25).
export const LIGHT_GOAL = "finish-10";
export const lightGoals = Object.freeze({
  [LIGHT_GOAL]: goal(10, (runs) => runs.length),
});

// A small, fixed pseudo-random sequence from a whole number, so every server
// and every game client picks the same goals for the same day.
function sequence(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Goals of one kind: a day never asks for two of the same kind.
const kindOf = (id) =>
  id.startsWith("district-")
    ? "district"
    : id.startsWith("finish-")
      ? "finish"
      : ["medal", "silver", "gold"].includes(id)
        ? "tier"
        : id;

/** The three goals of a server day, each of a different kind. */
export function goalsOfDay(day) {
  const next = sequence(day);
  const pool = Object.keys(dailyGoals);
  const out = [];
  while (out.length < 3) {
    const pick = pool.splice(Math.floor(next() * pool.length), 1)[0];
    if (out.some((g) => kindOf(g) === kindOf(pick))) continue;
    out.push(pick);
  }
  return out;
}

/** The goal of a week (weekOf numbering). */
export function goalOfWeek(week) {
  const pool = Object.keys(weeklyGoals);
  return pool[Math.floor(sequence(week + 7919)() * pool.length)];
}

/** The first server day of a week, so the week's runs can be read from it. */
export const weekStart = (week) => week * 7 - 3;

// Runs that count: not free practice, and only the games of the star map.
const counted = (runs) =>
  runs.filter((r) => districtOf.has(r.game) && !practice.includes(r.game));

/**
 * Today's goals and this week's goal, with progress from the runs given:
 * `today` are the day's runs, `week` the week's (both [{ game, tier }]).
 */
export function goalBoard(now, today, week) {
  const day = dayOf(now),
    w = weekOf(now);
  const show = (table, id, runs) => {
    const progress = Math.min(
      table[id].need,
      table[id].progress(counted(runs)),
    );
    return {
      id,
      need: table[id].need,
      progress,
      done: progress >= table[id].need,
    };
  };
  return {
    day,
    // When the server's day and week turn over, in ms since 1970 (UTC).
    resets: (day + 1) * DAY,
    daily: goalsOfDay(day).map((id) => show(dailyGoals, id, today)),
    week: w,
    weekResets: (weekStart(w) + 7) * DAY,
    weekly: show(weeklyGoals, goalOfWeek(w), week),
    light: show(lightGoals, LIGHT_GOAL, week),
  };
}

// Seasonal cups (F6).
export const SEASON_DAYS = 28;
export const seasonOf = (now) => Math.floor(dayOf(now) / SEASON_DAYS);
export const seasonStart = (season) => season * SEASON_DAYS;

/** Each district's cup game in a season: { speed: "ring-rally", ... }. */
export function cupGames(season) {
  return Object.fromEntries(
    districtNames.map((d) => {
      const list = districts[d].filter((g) => !practice.includes(g));
      return [d, list[season % list.length]];
    }),
  );
}

/** The district whose cup this game is in this season, or null. */
export function cupOf(game, season) {
  const d = districtOf.get(game);
  return d && cupGames(season)[d] === game ? d : null;
}
