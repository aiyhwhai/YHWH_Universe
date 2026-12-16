// Missions, the passport, eggs, crystals and pilot XP in Fleecefall (D7, F8).
//
// The classic game keeps playing them; Fleecefall reads its save on every
// start (as it does for medals) and carries them home:
//
//   - claimed missions ("quest-<id>"), arcade passport stamps ("passport-<id>"),
//     secret eggs ("egg<n>") and sun crystals ("relic<n>") each pay a one-off
//     amount of Wool the first time Fleecefall sees them;
//   - every pilot's XP comes across, and Fleecefall adds XP of its own for
//     each medal tier raised; each new pilot level pays a one-off bonus;
//   - the passport also stamps every star-map stop the player has visited.
//
// What the B2 migration already converted (the old credits, which included
// every mission and stamp reward claimed before) is the baseline: it is marked
// seen and never paid again. Classic results are reported by the device, so
// by the trust rules only guests are paid for them in Wool; a signed-in player
// gets the stamps, badges and levels, and the server pays them for finishes.
import { N_ } from "./strings.js?v=29c0949f72fc";
import { pay } from "./rules.js?v=88cdfae4a1b9";
import { sheep } from "../../src/save/catalog.js?v=d94712c9af2c";
import { districts, destinations } from "./data.js?v=4fec2a1cb6b8";

// Draft D7 rates (docs/save/passport.md). Change them here.
export const rates = Object.freeze({ mission: 5000, stamp: 2500, egg: 3000, crystal: 3000, level: 1000 });
export const XP_PER_LEVEL = 60;
export const MAX_LEVEL = 10;
export const XP_PER_TIER = 10;
export const EGGS = 8;
export const CRYSTALS = 6;

export const stampNames = Object.freeze({
  tennis: "Sky Tennis",
  surf: "Sunbreak Surf",
  snow: "Snowboard Downhill",
  circuit: "Rocket Circuit",
  wing: "Starwing",
  comet: "Comet Capers",
  bloom: "Echo Bloom",
  pulse: "Nova Bounce",
  mail: "Sky Mail",
  dash: "Comet Chase",
  race: "Ring Rally",
  hop: "Macaron Run",
});
export const missionNames = {
  rescue: N_("Starlight rescue"),
  friends: N_("Friends of the flock"),
  tour: N_("Community tour"),
  "wing-cup": N_("Earn your wings"),
  "wing-gold": N_("Golden pilot"),
  "board-duo": N_("Snow to surf"),
  hosts: N_("Meet the coaches"),
  peak: N_("Mirrorpeak master"),
  sun: N_("Sun crystals"),
  wings: N_("Skyway gates"),
  flock: N_("A crew of three"),
  league: N_("All-rounder"),
  lyra: N_("Guardians of Lyra"),
  eggs: N_("Secret stash"),
  voyage: N_("Across the cosmos"),
  moon: N_("Moon chaser"),
  bloom: N_("Echo Bloom festival"),
  snow: N_("Snowboard festival"),
  pulse: N_("Nova Bounce festival"),
  surf: N_("Sunbreak Surf festival"),
  outerport: N_("Festival passport"),
  outermoon: N_("Five new moons"),
};

const key = (v) => typeof v === "string" && /^[a-z0-9-]{1,24}$/.test(v);
const whole = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
const ids = (v, max) => (Array.isArray(v) ? [...new Set(v.filter(key))].slice(0, max) : []);

/** Fleecefall's passport section of the save (kept by older builds as is). */
export function passport(save) {
  const p = save.passport && typeof save.passport === "object" && !Array.isArray(save.passport) ? save.passport : {};
  const map = (v) =>
    Object.fromEntries(Object.entries(v && typeof v === "object" ? v : {}).filter(([k, n]) => sheep.includes(k) && whole(n)).map(([k, n]) => [k, Math.min(n, 1e6)]));
  save.passport = {
    started: p.started === true,
    missions: ids(p.missions, 40),
    stamps: ids(p.stamps, 20).filter((s) => Object.hasOwn(stampNames, s)),
    eggs: ids(p.eggs, EGGS),
    crystals: ids(p.crystals, CRYSTALS),
    classicXp: map(p.classicXp),
    xp: map(p.xp),
    levels: map(p.levels),
  };
  return save.passport;
}

/** What the classic save holds, read defensively. */
export function classicProgress(old) {
  const done = new Set(Array.isArray(old?.done) ? old.done.filter((v) => typeof v === "string") : []);
  const pick = (prefix, test) => [...done].filter((f) => f.startsWith(prefix)).map((f) => f.slice(prefix.length)).filter(test);
  const xp = {};
  const pilots = Array.isArray(old?.bag?.pilots) ? old.bag.pilots : [];
  pilots.forEach((p, i) => {
    if (sheep[i] && whole(p?.xp)) xp[sheep[i]] = Math.min(p.xp, 1e6);
  });
  return {
    missions: pick("quest-", key),
    stamps: pick("passport-", (s) => Object.hasOwn(stampNames, s)),
    eggs: pick("egg", (s) => /^[0-7]$/.test(s)),
    crystals: pick("relic", (s) => /^[0-5]$/.test(s)),
    xp,
  };
}

export const xpOf = (p, id) => (p.classicXp[id] || 0) + (p.xp[id] || 0);
export const levelOf = (xp) => Math.min(MAX_LEVEL, 1 + Math.floor(xp / XP_PER_LEVEL));

/**
 * Carry missions, stamps, eggs, crystals and XP home from the classic save.
 * `raised` is the number of medal tiers Fleecefall just raised, which earns
 * the active pilot XP. Pays each new thing once. Returns what changed.
 */
export function syncPassport(save, old, { raised = 0, now = Date.now() } = {}) {
  const p = passport(save);
  const c = classicProgress(old);
  const report = { missions: [], stamps: [], eggs: 0, crystals: 0, levels: [], wool: 0, changed: false };
  if (!p.started) {
    // The baseline: what the migration already counted in converted credits.
    const legacy = save.origin.from === "odyssey-v1" ? classicProgress(save.legacy?.odyssey) : null;
    if (legacy) {
      p.missions = legacy.missions.slice(0, 40);
      p.stamps = legacy.stamps;
      p.eggs = legacy.eggs;
      p.crystals = legacy.crystals;
      for (const [k, xp] of Object.entries(legacy.xp)) p.levels[k] = levelOf(xp);
    }
    p.started = true;
    report.changed = true;
  }
  const take = (list, have, kind, max, rate) => {
    const fresh = list.filter((x) => !have.includes(x));
    for (const x of fresh) {
      if (have.length >= max) break;
      have.push(x);
      if (pay(save, rate, "d7-" + kind, kind + "/" + x, now)) report.wool += rate;
    }
    return fresh;
  };
  report.missions = take(c.missions, p.missions, "mission", 40, rates.mission);
  report.stamps = take(c.stamps, p.stamps, "stamp", 20, rates.stamp);
  report.eggs = take(c.eggs, p.eggs, "egg", EGGS, rates.egg).length;
  report.crystals = take(c.crystals, p.crystals, "crystal", CRYSTALS, rates.crystal).length;
  for (const [k, xp] of Object.entries(c.xp))
    if (xp > (p.classicXp[k] || 0)) (p.classicXp[k] = xp), (report.changed = true);
  if (raised > 0) {
    const who = save.pilot.sheep;
    p.xp[who] = Math.min(1e6, (p.xp[who] || 0) + raised * XP_PER_TIER);
    report.changed = true;
  }
  for (const k of sheep) {
    const level = levelOf(xpOf(p, k));
    const had = p.levels[k] || 1;
    if (level > had) {
      for (let l = had + 1; l <= level; l++) if (pay(save, rates.level * l, "d7-level", k + "/" + l, now)) report.wool += rates.level * l;
      p.levels[k] = level;
      report.levels.push({ sheep: k, level });
    }
  }
  if (report.missions.length || report.stamps.length || report.eggs || report.crystals || report.levels.length || report.wool) report.changed = true;
  return report;
}

/** Stops the passport stamps on the star map: districts and destinations visited. */
export const mapStops = () => [...Object.keys(districts), ...Object.keys(destinations)];
