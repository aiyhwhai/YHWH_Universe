// The Wool tables: what each reward pays, the ceilings that stop farming, and
// what each item costs. The game reads them to show amounts and to pay guests
// locally; the Live Flock server pays signed-in players from its own copy, and
// requests never carry an amount or a price (docs/save/trust-rules.md,
// invariant 4).
//
// Figures follow the draft Wool economy (F1) in the game design document. They
// are a first proposal to tune in the economy playtest (F7); change them here
// and the ledger follows. docs/save/ledger.md lists every default chosen.
import {
  games,
  vehicles,
  freeVehicles,
  islandPieces,
  rocketParts,
  outfits,
  gear,
  gearUpgrade,
} from "./catalog.js?v=29097f4cf1ba";
import { WOOL_PER_CREDIT } from "./migrate.js?v=e0963ec6582a";

export const DAY = 864e5;
// Whole days since 1970 on the server clock (UTC). Clients never decide the day.
export const dayOf = (now) => Math.floor(now / DAY);
// Monday-based week number, 1 January 1970 was a Thursday.
export const weekOf = (now) => Math.floor((dayOf(now) + 3) / 7);

// The flagship of each district pays more per finish (5 to 8 minute events).
export const flagships = Object.freeze([
  "fleece-speed",
  "cloud-court",
  "comet-wing",
  "lyras-lantern",
  "wild-flock",
  "snooker",
]);
// Free practice pays nothing and records no medal (trust rules, "Local").
export const practice = Object.freeze(["snooker-practice"]);

export const payouts = Object.freeze({
  // Finish payout by medal tier: none, bronze, silver, gold.
  short: Object.freeze([1000, 1500, 2500, 4000]),
  flagship: Object.freeze([3000, 5000, 8000, 12000]),
  // First time a game reaches each tier, per player and game: 35,000 a game,
  // 525,000 across the 15 games.
  firstMedal: Object.freeze([0, 5000, 10000, 20000]),
  tutorial: 10000,
  daily: 5000,
  weekly: 50000,
  // The second, smaller weekly goal (10 finishes), within a casual player's reach.
  light: 15000,
  focus: 2500,
});

export const ceilings = Object.freeze({
  // Repeat payouts on one event halve after this many finishes in a day.
  fullFinishes: 5,
  // Finishes of one event that pay at all in a day. Later ones are recorded
  // (medals still count) but pay nothing.
  paidFinishes: 15,
  // Wool from finishes in a day, across all events (about five hours of play).
  finishWoolPerDay: 300000,
  dailyGoals: 3,
  focusBlocks: 4,
  // Everything carried into one account from guest saves, Wool and items at
  // catalogue price, over its whole life (B7). Far above honest play: about
  // 50 hours of earning, or the largest old credit balances once converted.
  carried: 3000000,
  // Claims handled in one request; a full offline queue is 200.
  claimsPerRequest: 50,
});

// Plausibility checks for a reported result (B5). A time below the floor or a
// score above the ceiling cannot be honest. D6 sets medal targets per event;
// until then `targets` is empty and the tier reported by the game is used,
// limited to what the result could earn.
export const bounds = Object.freeze({
  minTime: 3000,
  maxTime: 864e5,
  maxScore: 1e9,
  // "game/event": { tier: [bronze, silver, gold], by: "time" | "score" }
  targets: Object.freeze({}),
});

// Today's candy-credit prices, times the 1,000 Wool per old credit agreed for
// the migration (see migrate.js). live-flock/ledger.test.mjs checks
// these against src/paddock.js so the two cannot drift.
const vehicleCredits = Object.freeze({
  merino: 0,
  puff: 30,
  ram: 56,
  curl: 78,
  sol: 112,
  crown: 164,
  skip: 0,
  dart: 30,
  manta: 65,
  comet: 98,
  halo: 156,
});
// Rank 1 of each vehicle part slot; rank 2 costs twice that, rank 3 four times.
const partCredits = Object.freeze([9, 10, 8, 6, 8, 7]);

const free = Object.values(freeVehicles);
/**
 * The catalogue entry for an item ID, or null when the server does not sell it.
 *
 *   vehicle/<id>                  a paid vehicle, owned once
 *   part/<vehicle>/<slot>/<rank>  the next rank (1 to 3) of one of six parts
 *   piece/<id>/<n>                the nth copy of an island set piece
 *   rocket/<slot>/<id>            a rocket part, owned once (F4)
 *   outfit/<slot>/<id>            a pilot outfit, owned once (F9)
 *   gear/<id>/<rank>              rank 1 to 3 of a gear item (F9, F10)
 *
 * `ranked` entries are bought one rank at a time, in order.
 */
export function item(id) {
  if (typeof id !== "string" || id.length > 80) return null;
  const [kind, a, b, c, more] = id.split("/");
  if (more !== undefined) return null;
  if (kind === "vehicle" && b === undefined) {
    if (!vehicles.some(([k]) => k === a) || free.includes(a)) return null;
    return {
      id,
      kind,
      key: id,
      count: 1,
      max: 1,
      price: vehicleCredits[a] * WOOL_PER_CREDIT,
    };
  }
  if (kind === "part") {
    const slot = Number(b),
      rank = Number(c);
    if (
      !vehicles.some(([k]) => k === a) ||
      !/^[0-5]$/.test(b ?? "") ||
      !/^[1-3]$/.test(c ?? "")
    )
      return null;
    return {
      id,
      kind,
      // Ownership is stored per part, with the rank as its count.
      key: `part/${a}/${slot}`,
      count: rank,
      max: 3,
      ranked: true,
      vehicle: a,
      price: partCredits[slot] * [1, 2, 4][rank - 1] * WOOL_PER_CREDIT,
    };
  }
  if (kind === "piece" && b !== undefined && c === undefined) {
    // The nth copy of an island set piece; a player may own several.
    const n = Number(b);
    if (!Object.hasOwn(islandPieces, a) || !/^[1-9][0-9]?$/.test(b))
      return null;
    return {
      id,
      kind,
      key: `piece/${a}`,
      count: n,
      max: maxPieces,
      price: islandPieces[a],
    };
  }
  if ((kind === "rocket" || kind === "outfit") && c === undefined) {
    const slots = kind === "rocket" ? rocketParts : outfits;
    if (!Object.hasOwn(slots, a ?? "")) return null;
    const table = slots[a];
    // Free parts are fitted, never sold.
    if (!Object.hasOwn(table, b ?? "") || !(table[b] > 0)) return null;
    return { id, kind, key: id, count: 1, max: 1, slot: a, price: table[b] };
  }
  if (kind === "gear" && c === undefined) {
    if (!Object.hasOwn(gear, a) || !/^[1-3]$/.test(b ?? "")) return null;
    const rank = Number(b);
    return {
      id,
      kind,
      key: `gear/${a}`,
      count: rank,
      max: 3,
      ranked: true,
      slot: gear[a][0],
      price: rank === 1 ? gear[a][2] : gearUpgrade(rank),
    };
  }
  return null;
}
// Copies of one island piece a player can own (the save keeps up to 999).
export const maxPieces = 99;

// What a finish of `game` at `tier` pays before ceilings, and nothing for practice.
export function finishPay(game, tier) {
  if (practice.includes(game) || !games.includes(game)) return 0;
  return (
    (flagships.includes(game) ? payouts.flagship : payouts.short)[tier] ?? 0
  );
}
