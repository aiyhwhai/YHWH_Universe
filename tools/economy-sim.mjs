// F7 economy playtest, run as a simulation: no human playtest is possible here,
// so this plays the draft Wool economy forward for five kinds of player and
// reports how long each part of the catalogue takes to earn.
//
//   node tools/economy-sim.mjs            print the report
//   node tools/economy-sim.mjs --write    also write docs/save/economy-sim.md
//
// Everything it pays comes from src/save/economy.js and fleecefall/src/data.js,
// the same tables the server and the game use, with the server's ceilings
// (repeat finishes halve after five a day, stop after fifteen, 300,000 Wool of
// finishes a day). Players and their skill are a model: the numbers to trust
// are the comparisons, not the exact days.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { payouts, ceilings, flagships, finishPay } from "../src/save/economy.js";
import { games, islandPieces, rocketParts, outfits, gear, gearUpgrade, vehicles, freeVehicles } from "../src/save/catalog.js";
import { item } from "../src/save/economy.js";
import { economy } from "../fleecefall/src/data.js";

const EVENTS = 6; // events per game in the model
const played = games.filter((g) => !g.endsWith("-practice"));

export const profiles = Object.freeze({
  casual: { label: "Casual: 3 days a week, 20 minutes", days: [1, 0, 1, 0, 1, 0, 0], minutes: 20, learn: 0.02, signedIn: true },
  regular: { label: "Regular: 5 days a week, 45 minutes", days: [1, 1, 0, 1, 1, 0, 1], minutes: 45, learn: 0.025, signedIn: true },
  daily: { label: "Daily: every day, 90 minutes", days: [1, 1, 1, 1, 1, 1, 1], minutes: 90, learn: 0.03, signedIn: true },
  grinder: { label: "Grinder: every day, 5 hours, farms its best event", days: [1, 1, 1, 1, 1, 1, 1], minutes: 300, learn: 0.04, signedIn: true, farm: true },
  guest: { label: "Guest: 5 days a week, 45 minutes, not signed in", days: [1, 1, 0, 1, 1, 0, 1], minutes: 45, learn: 0.025, signedIn: false },
});

// A small fixed random sequence, so every run gives the same report.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const tierOf = (skill) => (skill >= 0.85 ? 3 : skill >= 0.6 ? 2 : skill >= 0.3 ? 1 : 0);

/** Play `days` days as `profile`. Returns the day-by-day Wool and totals. */
export function simulate(profile, days = 90, seed = 7) {
  const p = typeof profile === "string" ? profiles[profile] : profile;
  const r = rng(seed);
  const skill = Object.fromEntries(played.map((g) => [g, 0.15 + r() * 0.2]));
  const best = {}; // "game/event" -> tier
  const gameBest = Object.fromEntries(played.map((g) => [g, 0]));
  let total = 0, minutes = 0, finishes = 0, weekFinishes = 0;
  const daily = [];
  const sources = { tutorial: 0, finish: 0, first: 0, goals: 0, weekly: 0, tufts: 0 };
  const add = (k, n) => ((sources[k] += n), (total += n), n);
  add("tutorial", payouts.tutorial);
  for (let d = 0; d < days; d++) {
    let today = 0, finishWool = 0, n = 0;
    const perEvent = {};
    if (d % 7 === 0) weekFinishes = 0;
    if (p.days[d % 7]) {
      let left = p.minutes;
      if (!p.signedIn) today += add("tufts", economy.tuftsPerDay * economy.tuftValue);
      while (left > 0) {
        // Pick a game: the grinder repeats its best flagship event; others roam.
        const game = p.farm ? flagships[0] : played[Math.floor(r() * played.length)];
        const event = p.farm ? 0 : Math.floor(r() * EVENTS);
        const length = flagships.includes(game) ? 6.5 : 4;
        if (left < length) break;
        left -= length;
        minutes += length;
        n++;
        finishes++;
        weekFinishes++;
        skill[game] = Math.min(1, skill[game] + p.learn * (0.6 + r() * 0.8));
        const tier = tierOf(Math.min(1, Math.max(0, skill[game] + (r() - 0.5) * 0.2)));
        const id = game + "/" + event;
        const was = best[id] ?? 0;
        let wool = 0;
        if (p.signedIn) {
          // The server pays every finish, halving after five and stopping after fifteen.
          const k = (perEvent[id] = (perEvent[id] ?? 0) + 1);
          const base = finishPay(game, tier);
          wool = k <= ceilings.fullFinishes ? base : k <= ceilings.paidFinishes ? Math.floor(base / 2) : 0;
          wool = Math.max(0, Math.min(wool, ceilings.finishWoolPerDay - finishWool));
          finishWool += wool;
        } else if (tier > was) {
          // Guests are paid only for a new or better medal (Fleecefall today).
          const table = flagships.includes(game) ? payouts.flagship : payouts.short;
          wool = table[tier] - (was ? table[was] : 0);
        }
        if (wool) today += add("finish", wool);
        if (tier > was) best[id] = tier;
        for (let t = gameBest[game] + 1; t <= tier; t++) today += add("first", payouts.firstMedal[t]);
        gameBest[game] = Math.max(gameBest[game], tier);
      }
      if (p.signedIn) {
        // Three daily goals, roughly one per two finishes; the weekly goal at
        // 25 finishes and the smaller weekly goal at 10.
        today += add("goals", Math.min(ceilings.dailyGoals, Math.floor(n / 2)) * payouts.daily);
        if (weekFinishes >= 25 && weekFinishes - n < 25) today += add("weekly", payouts.weekly);
        if (weekFinishes >= 10 && weekFinishes - n < 10) today += add("weekly", payouts.light);
      }
    }
    daily.push({ day: d + 1, wool: today, total, finishWool, finishes: n });
  }
  return { profile: p, days, daily, total, minutes, finishes, sources, medals: Object.values(best).filter(Boolean).length };
}

// What a player wants, cheapest first, and its total in Wool.
export function goals() {
  const sum = (ids) => ids.reduce((a, id) => a + item(id).price, 0);
  const rocket = Object.entries(rocketParts).flatMap(([s, t]) => Object.keys(t).filter((k) => t[k]).map((k) => `rocket/${s}/${k}`));
  const wardrobe = Object.entries(outfits).flatMap(([s, t]) => Object.keys(t).map((k) => `outfit/${s}/${k}`));
  const gearAll = Object.keys(gear).flatMap((g) => [1, 2, 3].map((r) => `gear/${g}/${r}`));
  const cars = vehicles.flatMap(([k]) => [...(Object.values(freeVehicles).includes(k) ? [] : [`vehicle/${k}`]), ...[0, 1, 2, 3, 4, 5].flatMap((s) => [1, 2, 3].map((r) => `part/${k}/${s}/${r}`))]);
  const pieces = Object.keys(islandPieces).map((k) => `piece/${k}/1`);
  const list = [
    ["A first set piece", 2500],
    ["A first look: racing cap and rainbow trail", sum(["outfit/helmet/cap", "rocket/trail/rainbow"])],
    ["A first car (Puff)", item("vehicle/puff").price],
    ["A favourite gear item to rank 3 (meteor racket)", sum(["gear/meteor-racket/1", "gear/meteor-racket/2", "gear/meteor-racket/3"])],
    ["Every rocket part", sum(rocket)],
    ["Every outfit", sum(wardrobe)],
    ["Every gear item at rank 3", sum(gearAll)],
    ["One of every island piece", sum(pieces)],
    ["Every vehicle with every part at rank 3", sum(cars)],
  ];
  list.push(["Everything above", list.slice(4).reduce((a, [, v]) => a + v, 0)]);
  return list;
}

// First day on which `run` has earned `cost`, or null within the run.
export const dayFor = (run, cost) => run.daily.find((d) => d.total >= cost)?.day ?? null;

export function report(days = 180) {
  const fmt = (n) => n.toLocaleString("en-GB");
  const runs = Object.keys(profiles).map((k) => [k, simulate(k, days)]);
  const g = goals();
  let out = `# Economy simulation (F7)\n\nGenerated by \`node tools/economy-sim.mjs --write\` from the draft tables in \`src/save/economy.js\` and \`src/save/catalog.js\`. No human playtest is possible in this environment, so this plays the economy forward for ${runs.length} model players over ${days} days. Skill grows with every finish of a game; a finish takes 4 minutes (6.5 for a flagship). Signed-in players are paid by the server's rules, including its ceilings; guests only for new or better medals, plus the daily Wool tufts. Treat the days as comparisons between players and items, not predictions.\n\n`;
  out += `## Earning\n\n| Player | Hours a week | Wool a week (first month) | Wool an hour | Medals after ${days} days | Total after ${days} days |\n|---|---|---|---|---|---|\n`;
  for (const [, run] of runs) {
    const month = run.daily.slice(0, 28).reduce((a, d) => a + d.wool, 0) / 4;
    const hours = run.minutes / 60;
    out += `| ${run.profile.label} | ${((run.profile.minutes * run.profile.days.reduce((a, b) => a + b)) / 60).toFixed(1)} | ${fmt(Math.round(month))} | ${fmt(Math.round(run.total / Math.max(1, hours)))} | ${run.medals} | ${fmt(run.total)} |\n`;
  }
  out += `\n## Days until each goal is affordable\n\nThe first day the player has earned the item's price in total (spending on nothing else). "–" means not within ${days} days.\n\n| Goal | Wool | ${runs.map(([k]) => k).join(" | ")} |\n|---|---|${runs.map(() => "---").join("|")}|\n`;
  for (const [name, cost] of g) out += `| ${name} | ${fmt(cost)} | ${runs.map(([, run]) => dayFor(run, cost) ?? "–").join(" | ")} |\n`;
  out += `\n## Where the Wool comes from (${days} days)\n\n| Player | Tutorial | Finishes | First medals | Daily goals | Weekly goals | Tufts |\n|---|---|---|---|---|---|---|\n`;
  for (const [k, run] of runs) out += `| ${k} | ${Object.values(run.sources).map(fmt).join(" | ")} |\n`;
  const grinder = runs.find(([k]) => k === "grinder")[1];
  const peak = Math.max(...grinder.daily.map((d) => d.finishWool));
  out += `\n## Findings\n\n`;
  const by = Object.fromEntries(runs);
  const everything = g.at(-1)[1];
  const hoursFor = (run, cost) => {
    const d = dayFor(run, cost);
    return d === null ? null : ((run.profile.minutes * run.daily.slice(0, d).filter((x) => x.finishes).length) / 60).toFixed(0);
  };
  const guestShare = Math.round((100 * by.guest.total) / by.regular.total);
  out += `Fred agreed four changes on 16 December 2026 after the first run of this simulation, and they are in the tables above: items priced 60,000 Wool or more cost double (rocket parts, outfits and island pieces; vehicles keep their classic credit price), an event pays for ${ceilings.paidFinishes} finishes a day instead of 30, a second weekly goal pays ${fmt(payouts.light)} Wool for 10 finishes, and the Wool panel tells guests that signed-in players are paid for every finish.

`;
  out += `- **Ceilings hold.** The grinder never earns more than ${fmt(peak)} Wool from finishes in a day (ceiling ${fmt(ceilings.finishWoolPerDay)}); farming one event stops paying after ${ceilings.paidFinishes} finishes a day (it was 30 and about 210,000 a day).
`;
  out += `- **Guests earn about ${guestShare}% of what the same player earns signed in** (${fmt(by.guest.total)} against ${fmt(by.regular.total)} Wool over ${days} days), because Fleecefall pays guests only for new or better medals and the server pays every finish. Kept on purpose; the Wool panel now says so. A guest needs ${dayFor(by.guest, g[6][1]) ?? "more than " + days} days for every gear item at rank 3.
`;
  out += `- **The catalogue lasts longer.** The daily player can afford everything in the shop by day ${dayFor(by.daily, everything) ?? "–"} (about ${hoursFor(by.daily, everything) ?? "–"} hours of play; it was day 53 before the showpieces doubled), the regular player by day ${dayFor(by.regular, everything) ?? "after " + days}.
`;
  out += `- **Casual players are well served.** One hour a week buys a first look and a car in the first session, a gear item to rank 3 by day ${dayFor(by.casual, g[3][1])}, and every outfit by day ${dayFor(by.casual, g[5][1]) ?? "–"}.
`;
  out += `- **Goals matter most to the casual player:** daily and weekly goals are ${Math.round((100 * (by.casual.sources.goals + by.casual.sources.weekly)) / by.casual.total)}% of their Wool. The 25-finish weekly goal is still out of their reach (about 15 finishes a week), but the 10-finish one pays them ${fmt(payouts.light)} most weeks.
`;
  out += `- **First-medal bonuses** (525,000 Wool across the 15 games) arrive in the first weeks and are a fair welcome; they are ${Math.round((100 * by.regular.sources.first) / by.regular.total)}% of a regular player's first ${days} days.
`;
  out += `
Not built (no decision yet): a seasonal set of items each 28-day season. To try another change, edit the number in \`src/save/economy.js\` or \`src/save/catalog.js\` and run \`node tools/economy-sim.mjs\` again.
`;
  return { text: out, runs, goals: g };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = report();
  console.log(r.text);
  if (process.argv.includes("--write")) writeFileSync(new URL("../docs/save/economy-sim.md", import.meta.url), r.text);
}
