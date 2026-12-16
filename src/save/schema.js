// RocketSheep Fleecefall save, schema v2.
//
// One versioned object holds everything a player owns: pilot, home island,
// rocket, garage, Wool, medals and settings. `normalise` accepts anything and
// always returns a valid save, so a damaged or hand-edited file can never
// crash the game. docs/save/save-v2.md is the field-by-field reference.
import {
  sheep,
  vehicles,
  freeVehicles,
  lookSizes,
  lookDefaults,
  vehicleParts,
  vehicleSliders,
  games,
  trails,
  aureusLook,
  languages,
  gear as gearTable,
  wildFlock,
} from "./catalog.js?v=60b0d54eee84";
import { canFly } from "./pilots.js?v=2c68bf7112c2";

export const SCHEMA = 2;
// Wool a brand-new game starts with. The economy draft (F1) pays a grant for
// finishing the tutorial instead of a starting balance, so this is zero until
// F1 is agreed. Migrated players keep their converted credits (see migrate.js).
export const STARTER_WOOL = 0;
export const limits = Object.freeze({
  bytes: 96 * 1024,
  // Far above anything earnable, and low enough that adding a payout can never
  // leave the range of exact whole numbers.
  wool: 1e12,
  pieces: 400,
  pieceKinds: 200,
  rocketParts: 200,
  wardrobe: 400,
  pending: 200,
  medals: 400,
  flags: 400,
  keys: 64,
  legacyBytes: 48 * 1024,
  progressBytes: 4 * 1024,
  extras: 16,
});
// Sections that describe the device, not the player. Cloud sync leaves them out.
export const deviceOnly = Object.freeze(["settings"]);

const known = [
  "schema",
  "id",
  "rev",
  "created",
  "updated",
  "origin",
  "pilot",
  "island",
  "rocket",
  "garage",
  "kit",
  "wool",
  "medals",
  "progress",
  "flags",
  "settings",
  "legacy",
];

const maxTime = 8.64e15;
const int = (v, lo, hi, def) =>
  Number.isSafeInteger(v) && v >= lo && v <= hi ? v : def;
const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const obj = (v) => (isObject(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v : []);
// An ID: lower case letters, digits and hyphens. Names every object inherits,
// such as "constructor", are refused so an ID is always safe as a property.
export const isKey = (v) =>
  typeof v === "string" &&
  /^[a-z0-9][a-z0-9-]{0,39}$/.test(v) &&
  !(v in Object.prototype);
const hex = (c, d) =>
  typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c) ? c.toLowerCase() : d;
const bool = (v, def) => (typeof v === "boolean" ? v : def);
// A Wool amount: whole, never negative, never above the limit. Repairing a bad
// value can only lower it.
const amount = (v, def) =>
  typeof v === "number" && v >= 0 ? Math.min(Math.floor(v), limits.wool) : def;
const coord = (v, lim) =>
  Number.isFinite(v)
    ? Math.round(Math.max(-lim, Math.min(lim, v)) * 100) / 100
    : 0;
const json = (v, max) => {
  // A plain-data copy, or undefined when it is not JSON or is too large.
  try {
    const text = JSON.stringify(v);
    if (typeof text !== "string" || text.length > max) return;
    return JSON.parse(text);
  } catch {}
};
const saveId = (random) =>
  "s-" +
  Array.from({ length: 16 }, () =>
    (Math.floor(random() * 16) & 15).toString(16),
  ).join("");
// Up to `max` entries of an object that pass `keep`, in their stored order.
const entries = (v, max, keep) => {
  const out = [];
  for (const pair of Object.entries(obj(v))) {
    if (out.length === max) break;
    if (keep(pair)) out.push(pair);
  }
  return out;
};
// Owned things stored as "slot/item", for the rocket and the wardrobe.
const ownedIn = (v, slots, max) =>
  [
    ...new Set(
      list(v).filter((entry) => {
        if (typeof entry !== "string") return false;
        const [slot, item, more] = entry.split("/");
        return more === undefined && slots.includes(slot) && isKey(item);
      }),
    ),
  ].slice(0, max);
// The item fitted in a slot: free, or owned, or else the fallback.
const fittedIn = (v, slot, owned, free, fallback) =>
  typeof v === "string" && (free.includes(v) || owned.includes(slot + "/" + v))
    ? v
    : fallback;

const outfitSlots = ["wool", "face", "helmet", "suit"];
// The pilot comes last, from the rest of the save: an earned pilot can be
// worn only while its rule is met (src/save/pilots.js).
function pilot(d, rest) {
  d = obj(d);
  const flock = wildFlock.filter((k) => list(d.flock).includes(k));
  const can = (k) => canFly({ ...rest, pilot: { flock } }, k);
  const chosen = can(d.sheep) ? d.sheep : sheep[0];
  const wardrobe = ownedIn(d.wardrobe, outfitSlots, limits.wardrobe);
  return {
    sheep: chosen,
    buddy: can(d.buddy) && d.buddy !== chosen ? d.buddy : null,
    flock,
    // null wears the sheep's own look in that slot.
    outfit: Object.fromEntries(
      outfitSlots.map((slot) => [
        slot,
        fittedIn(obj(d.outfit)[slot], slot, wardrobe, [], null),
      ]),
    ),
    wardrobe,
  };
}

function island(d) {
  d = obj(d);
  const owned = Object.fromEntries(
    entries(
      d.owned,
      limits.pieceKinds,
      ([k, n]) => isKey(k) && int(n, 1, 999, 0),
    ),
  );
  const placed = new Map(),
    ids = new Set(),
    pieces = [];
  for (const p of list(d.pieces)) {
    if (pieces.length === limits.pieces) break;
    if (
      !p ||
      !isKey(p.piece) ||
      !Object.hasOwn(owned, p.piece) ||
      !int(p.id, 1, 1e9, 0) ||
      ids.has(p.id)
    )
      continue;
    // A piece can be placed at most as many times as it is owned.
    const count = placed.get(p.piece) || 0;
    if (count >= owned[p.piece]) continue;
    placed.set(p.piece, count + 1);
    ids.add(p.id);
    pieces.push({
      id: p.id,
      piece: p.piece,
      x: coord(p.x, 500),
      y: coord(p.y, 200),
      z: coord(p.z, 500),
      rot: int(p.rot, 0, 359, 0),
    });
  }
  const look = obj(d.aureus);
  const complete = Object.entries(aureusLook).every(([k, options]) =>
    options.includes(look[k]),
  );
  return {
    stage: int(d.stage, 0, 9, 0),
    owned,
    pieces,
    // The Aureus premium builder's current look, or null before a first wish.
    aureus: complete
      ? Object.fromEntries(Object.keys(aureusLook).map((k) => [k, look[k]]))
      : null,
  };
}

const rocketSlots = ["hull", "wings", "engine", "trail"];
function rocket(d) {
  d = obj(d);
  const owned = ownedIn(d.owned, rocketSlots, limits.rocketParts);
  const fitted = {};
  for (const slot of rocketSlots) {
    const free = slot === "trail" ? trails : ["starter"];
    fitted[slot] = fittedIn(obj(d.fitted)[slot], slot, owned, free, free[0]);
  }
  return { fitted, owned, paint: hex(d.paint, "#f6f7ed") };
}

export function vehicleSpec(d) {
  d = obj(d);
  return {
    paint: hex(d.paint, null),
    accent: hex(d.accent, null),
    glow: hex(d.glow, null),
    metal: hex(d.metal, null),
    number: int(d.number, 0, 99, null),
    look: lookSizes.map((n, i) =>
      int(list(d.look)[i], 0, n - 1, lookDefaults[i]),
    ),
    rank: Array.from({ length: vehicleParts }, (_, i) =>
      int(list(d.rank)[i], 0, 3, 0),
    ),
    tune: Array.from({ length: vehicleSliders }, (_, i) =>
      int(list(d.tune)[i], -5, 5, 0),
    ),
  };
}
function garage(d) {
  d = obj(d);
  const out = {};
  for (const [key, type] of vehicles)
    if (freeVehicles[type] === key || isObject(obj(d.vehicles)[key]))
      out[key] = vehicleSpec(obj(d.vehicles)[key]);
  const active = {};
  for (const type of ["street", "orbit"]) {
    const k = obj(d.active)[type];
    active[type] =
      out[k] && vehicles.some(([key, t]) => key === k && t === type)
        ? k
        : freeVehicles[type];
  }
  return { vehicles: out, active, flight: bool(d.flight, false) };
}

// Pilot gear (F9): what is owned at which rank, and what is worn in each slot.
// Gear is shared by every pilot, one item per slot.
function kit(d) {
  d = obj(d);
  const gear = Object.fromEntries(
    entries(d.gear, 64, ([k, r]) => Object.hasOwn(gearTable, k) && int(r, 1, 3, 0)),
  );
  const worn = {};
  for (const [slot, id] of Object.entries(obj(d.worn)))
    if (Object.hasOwn(gear, id) && gearTable[id][0] === slot) worn[slot] = id;
  return { gear, worn };
}

function wool(d, fresh) {
  d = obj(d);
  const s = d.server;
  const ids = new Set();
  return {
    // Wool earned on this device and not yet held by the server. Never bought Wool.
    local: amount(d.local, fresh ? STARTER_WOOL : 0),
    // Last balance the server reported. Display only; the server is the truth.
    server:
      s && int(s.balance, 0, Number.MAX_SAFE_INTEGER, -1) > -1
        ? {
            balance: s.balance,
            revision: int(s.revision, 0, Number.MAX_SAFE_INTEGER, 0),
            at: int(s.at, 0, maxTime, 0),
          }
        : null,
    // Rewards earned while signed in but not yet confirmed by the server.
    pending: list(d.pending)
      .filter(
        (c) =>
          c &&
          typeof c.id === "string" &&
          /^[a-z0-9-]{8,40}$/.test(c.id) &&
          isKey(c.kind) &&
          typeof c.ref === "string" &&
          c.ref.length <= 80 &&
          int(c.amount, 0, 1e6, -1) > -1 &&
          !ids.has(c.id) &&
          ids.add(c.id),
      )
      .slice(-limits.pending)
      .map((c) => {
        const claim = {
          id: c.id,
          kind: c.kind,
          ref: c.ref,
          amount: c.amount,
          at: int(c.at, 0, maxTime, 0),
        };
        // The run a finish claim reports, checked again by the server.
        if (isObject(c.result))
          claim.result = {
            tier: int(c.result.tier, 0, 3, 0),
            time: int(c.result.time, 1, 864e5, null),
            score: int(c.result.score, 0, 1e9, null),
          };
        return claim;
      }),
  };
}

export const medalKey = (id) => {
  if (typeof id !== "string") return false;
  const [game, event, more] = id.split("/");
  return more === undefined && games.includes(game) && isKey(event);
};
function medal(m) {
  m = obj(m);
  return {
    tier: int(m.tier, 0, 3, 0),
    time: int(m.time, 1, 864e5, null),
    score: int(m.score, 0, 1e9, null),
    runs: int(m.runs, 0, 1e7, 0),
    at: int(m.at, 0, maxTime, 0),
    // Set only from a server answer. A local or migrated medal is false.
    verified: m.verified === true,
  };
}
function medals(d) {
  return Object.fromEntries(
    entries(d, limits.medals, ([id]) => medalKey(id)).map(([id, m]) => [
      id,
      medal(m),
    ]),
  );
}

const progressShapes = {
  "lyras-lantern"(d) {
    // Chapters open in order. A won chapter always holds its three keys.
    let open = true;
    const chapters = [0, 1, 2, 3].map((i) => {
      const c = obj(list(d.chapters)[i]);
      const won = open && c.won === true;
      const keys = open
        ? [1, 2, 3].filter((k) => won || list(c.keys).includes(k))
        : [];
      open = won;
      return { won, keys };
    });
    return { chapters };
  },
  "wild-flock"(d) {
    return { balls: int(d.balls, 0, 5, 5) };
  },
  // Lowfold free roam: which of the ten Golden Bells were found.
  lowfold(d) {
    return { bells: [...new Set(list(d.bells).filter((n) => Number.isInteger(n) && n >= 0 && n < 10))].sort((a, b) => a - b) };
  },
};
function progress(d) {
  const out = {};
  for (const game of games) {
    const v = obj(d)[game];
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const clean = progressShapes[game]
      ? progressShapes[game](v)
      : json(v, limits.progressBytes);
    if (clean) out[game] = clean;
  }
  return out;
}

function settings(d) {
  d = obj(d);
  const a = obj(d.audio),
    m = obj(a.music);
  // Action ID to KeyboardEvent.code, for example { jump: "KeyK" }.
  const keys = Object.fromEntries(
    entries(
      d.keys,
      limits.keys,
      ([k, v]) =>
        isKey(k) && typeof v === "string" && /^[A-Za-z0-9]{1,24}$/.test(v),
    ),
  );
  return {
    audio: {
      sfx: bool(a.sfx, false),
      volume: int(a.volume, 0, 100, 80),
      music: {
        station: int(m.station, 0, 31, 0),
        volume: int(m.volume, 0, 100, 55),
        muted: bool(m.muted, false),
      },
    },
    camera: int(d.camera, 40, 180, 100),
    graphics: ["auto", "full", "phone"].includes(d.graphics)
      ? d.graphics
      : "auto",
    // null follows the system's reduced-motion preference.
    reducedMotion: bool(d.reducedMotion, null),
    highContrast: bool(d.highContrast, false),
    textScale: int(d.textScale, 80, 200, 100),
    hints: bool(d.hints, true),
    // J6: show each sound as a caption. K6: keep local diagnostics.
    captions: bool(d.captions, false),
    diagnostics: bool(d.diagnostics, false),
    quickTurns: bool(d.quickTurns, false),
    ghosts: bool(d.ghosts, true),
    solo: bool(d.solo, false),
    // null follows the browser language.
    language: languages.includes(d.language) ? d.language : null,
    keys,
  };
}

function legacy(d) {
  if (!isObject(d) || !isObject(d.odyssey)) return;
  const odyssey = json(d.odyssey, limits.legacyBytes);
  if (!odyssey) return;
  // Wool already paid for each old source, so nothing is converted twice.
  const converted = Object.fromEntries(
    entries(
      d.converted,
      64,
      ([k, n]) => isKey(k) && int(n, 0, Number.MAX_SAFE_INTEGER, -1) > -1,
    ),
  );
  return { odyssey, converted };
}

export function normalise(
  data,
  { now = Date.now(), random = Math.random } = {},
) {
  const d = obj(data);
  const fresh = d.schema !== SCHEMA;
  const created = int(d.created, 0, maxTime, now);
  const save = {
    schema: SCHEMA,
    id:
      typeof d.id === "string" && /^s-[a-f0-9]{16}$/.test(d.id)
        ? d.id
        : saveId(random),
    rev: int(d.rev, 0, Number.MAX_SAFE_INTEGER, 0),
    created,
    updated: int(d.updated, created, maxTime, created),
    origin: {
      from: obj(d.origin).from === "odyssey-v1" ? "odyssey-v1" : "new",
      at: int(obj(d.origin).at, 0, maxTime, created),
    },
    pilot: null,
    island: island(d.island),
    rocket: rocket(d.rocket),
    garage: garage(d.garage),
    kit: kit(d.kit),
    wool: wool(d.wool, fresh),
    medals: medals(d.medals),
    progress: progress(d.progress),
    flags: [...new Set(list(d.flags).filter(isKey))].slice(0, limits.flags),
    settings: settings(d.settings),
  };
  save.pilot = pilot(d.pilot, save);
  const old = legacy(d.legacy);
  if (old) save.legacy = old;
  // Sections added by a later build of schema 2 survive a rollback untouched.
  let extras = 0;
  for (const [k, v] of Object.entries(d)) {
    if (
      known.includes(k) ||
      !/^[a-z][a-zA-Z0-9]{0,23}$/.test(k) ||
      k in Object.prototype
    )
      continue;
    if (extras++ === limits.extras) break;
    const copy = json(v, limits.progressBytes);
    if (copy !== undefined) save[k] = copy;
  }
  return save;
}

export const freshSave = (options) => normalise(null, options);

// The balance to show. Signed-in players see the server's figure.
export const woolBalance = (save) =>
  save.wool.server ? save.wool.server.balance : save.wool.local;

// Guest Wool. Signed-in players earn and spend through the server ledger
// instead (docs/save/trust-rules.md); these two never touch `wool.server`.
const payable = (n) => Number.isSafeInteger(n) && n >= 0 && n <= limits.wool;
export function earnLocal(save, wool) {
  if (!payable(wool)) return false;
  save.wool.local = Math.min(save.wool.local + wool, limits.wool);
  return true;
}
export function spendLocal(save, wool) {
  if (!payable(wool) || wool > save.wool.local) return false;
  save.wool.local -= wool;
  return true;
}

// The best medal tier held in one game, across its events. District tiers and
// first-time medal bonuses are decided per game.
export const gameTier = (save, game) =>
  Object.entries(save.medals).reduce(
    (best, [id, m]) =>
      id.startsWith(game + "/") ? Math.max(best, m.tier) : best,
    0,
  );

// Record a finished run. `time` (ms) improves downwards, `score` upwards and
// `tier` never drops. Returns what changed so the caller can pay first-time rewards.
export function recordRun(
  save,
  id,
  { tier = 0, time = null, score = null } = {},
  now = Date.now(),
) {
  if (!medalKey(id)) return null;
  const before = medal(save.medals[id]);
  const run = medal({ tier, time, score });
  const next = {
    ...before,
    tier: Math.max(before.tier, run.tier),
    time:
      run.time && (!before.time || run.time < before.time)
        ? run.time
        : before.time,
    score:
      run.score !== null && (before.score === null || run.score > before.score)
        ? run.score
        : before.score,
    runs: Math.min(before.runs + 1, 1e7),
  };
  const raised = next.tier > before.tier;
  if (raised) {
    next.at = now;
    // A higher tier has to be confirmed again.
    next.verified = false;
  }
  save.medals[id] = next;
  return {
    raised,
    tier: next.tier,
    best: next.time !== before.time || next.score !== before.score,
  };
}

// Text ready for storage, or null when the save has outgrown its budget.
export function serialise(save) {
  const text = JSON.stringify(save);
  return text.length <= limits.bytes ? text : null;
}
