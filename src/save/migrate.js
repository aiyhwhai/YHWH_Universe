// Migration from today's RocketSheep Odyssey save (the `odyssey` localStorage
// key, also the shape of old cloud backups) to schema v2.
//
// Self-contained on purpose: the old modules are being rebuilt, so every legacy
// ID this needs is frozen here. tests/save-migrate.test.mjs checks these
// tables against the old modules for as long as those exist.
import { SCHEMA, limits, normalise, vehicleSpec } from "./schema.js?v=e243f4da8275";
import {
  sheep,
  starters,
  vehicles,
  freeVehicles,
  trails,
  aureusLook,
} from "./catalog.js?v=d94712c9af2c";

// Fred's decision of 16 December 2026: 1 old candy credit becomes 1,000 Wool,
// and zero stays zero. Vehicle and part prices are rescaled by the same factor
// (F2), so a migrated balance buys what it bought before.
export const WOOL_PER_CREDIT = 1000;
// What the old game showed when a save had no readable balance.
export const OLD_STARTER_CREDITS = 30;

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v : []);
const whole = (n) => Number.isSafeInteger(n) && n >= 0;

// Sheep for Speed calendar, in saved order: five street events, five orbit.
export const speedEvents = Object.freeze([
  "first-light",
  "hairpin-run",
  "smoke-show",
  "daybreak",
  "ram-royale",
  "skyline",
  "high-tide",
  "vector-rush",
  "afterburn",
  "zero-gravity",
]);
export const circuitTracks = Object.freeze([
  "aurora-rush",
  "jupiter-storm",
  "comet-slingshot",
  "glacier-divide",
  "solar-flare",
]);
export const wingStages = Object.freeze([
  "marshmallow-mile",
  "aurora-narrows",
  "solar-tempest",
]);
export const capersChapters = Object.freeze([
  "orchard-run",
  "taffy-tides",
  "nightfall-summit",
  "opal-crossing",
  "prism-pendulum",
  "skyglass-finale",
]);
export const lyraChapters = Object.freeze([
  "sunken-shrine",
  "ember-vault",
  "glacier-keep",
  "eclipse-spire",
]);
// Old festival id, new game, its three stages.
export const sportStages = Object.freeze([
  ["surf", "sunbreak-surf", ["first-swell", "coral-point", "sunset-barrel"]],
  [
    "snow",
    "snowboard-downhill",
    ["bunny-slope", "pine-chutes", "diamond-ridge"],
  ],
]);
// Old one-round modes that continue under a new game.
export const quickModes = Object.freeze([
  ["tennis", "cloud-court/quick-match"],
  ["mail", "sky-mail/delivery-round"],
  ["dash", "comet-chase/beacon-run"],
  ["race", "ring-rally/ring-course"],
]);

// True for anything that could be an old save, including a cloud backup.
export const isOdyssey = (v) =>
  !!v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  v.schema === undefined &&
  ["bag", "done", "best", "pilot", "options"].some((k) => k in v);

/**
 * Convert an old save. Never throws and never gives the player more than the
 * old game would have shown them.
 *
 * `extras` carries the old side keys when the caller has them:
 * radio (`odysseyRadio`), solo (`odysseySolo` === "1") and
 * cloudspire (`odyssey.cloudspire.1`, the Aureus look history).
 */
export function migrateOdyssey(
  old,
  { now = Date.now(), random, extras = {} } = {},
) {
  const v1 = obj(old),
    bag = obj(v1.bag),
    best = obj(v1.best);
  const done = new Set(list(v1.done).filter((v) => typeof v === "string"));
  const stars = (key) => {
    const n = best["stars" + key];
    return Number.isInteger(n) && n > 0 ? Math.min(n, 3) : 0;
  };
  const ms = (key) => {
    const s = best[key];
    return Number.isFinite(s) && s > 0 && s <= 3600
      ? Math.max(1, Math.round(s * 1000))
      : null;
  };
  const medals = {};
  // Star ratings and cup medals carry over one to one. A plain clear is bronze.
  const put = (id, tier, time = null, score = null, runs = 0) => {
    if (tier || time || score || runs)
      medals[id] = {
        tier,
        time,
        score,
        runs,
        at: tier ? now : 0,
        verified: false,
      };
  };

  // Pilot. Wild sheep are available only once caught, as today.
  const flock = sheep
    .slice(starters)
    .filter((k) => list(bag.caught).includes(k));
  const can = (k) =>
    sheep.indexOf(k) > -1 && (sheep.indexOf(k) < starters || flock.includes(k));
  const chosen = can(v1.pilot) ? v1.pilot : sheep[0];
  const buddy = Number.isInteger(v1.buddy) ? sheep[v1.buddy] : undefined;

  // Garage. A car is owned when its saved spec carries the matching fleet id.
  const g = obj(bag.garage),
    cars = {};
  // The two free starters keep their build whatever the saved id says.
  vehicles.forEach(([key, type], id) => {
    const spec = obj(obj(g.cars)[key]);
    if (spec.id === id || freeVehicles[type] === key)
      cars[key] = vehicleSpec(spec);
  });
  const active = {};
  ["street", "orbit"].forEach((type, i) => {
    const n = list(g.active)[i];
    const entry = Number.isInteger(n) ? vehicles[n] : undefined;
    if (entry?.[1] === type) active[type] = entry[0];
  });
  list(g.records).forEach((r, i) => {
    if (!speedEvents[i] || !r) return;
    // The same bounds the old garage applied; anything outside them is no record.
    put(
      "fleece-speed/" + speedEvents[i],
      whole(r.medal) && r.medal <= 3 ? r.medal : 0,
      whole(r.ms) && r.ms > 0 && r.ms <= 36e5 ? r.ms : null,
      whole(r.points) && r.points > 0 && r.points <= 1e6 ? r.points : null,
      whole(r.runs) && r.runs <= 1e7 ? r.runs : 0,
    );
  });

  // Rocket Circuit: the standard class and the faster Pulse class per track.
  circuitTracks.forEach((slug, id) => {
    for (const [prefix, suffix] of [
      ["aurora", ""],
      ["pulse", "-pulse"],
    ]) {
      const key = prefix + (id ? "-" + id : "");
      put(
        "rocket-circuit/" + slug + suffix,
        done.has(key + "Win") ? 1 : 0,
        ms(key),
      );
    }
  });
  for (const [mode, id] of quickModes)
    put(id, done.has(mode) ? 1 : 0, ms(mode));

  // Sport: timed stages and their freestyle sessions.
  for (const [mode, game, levels] of sportStages)
    levels.forEach((slug, i) => {
      const key = mode + i,
        tag = "style" + key;
      put(
        game + "/" + slug,
        Math.max(stars(key), done.has(key) ? 1 : 0),
        ms(key),
      );
      const style = best[tag];
      put(
        game + "/" + slug + "-freestyle",
        Math.max(stars(tag), done.has(tag) ? 1 : 0),
        null,
        Number.isFinite(style) && style > 0 ? Math.floor(style) : null,
      );
    });
  for (let n = 1; n <= 6; n++) {
    put("cloud-court/star-tour-" + n, done.has("tour" + n) ? 1 : 0);
    put("cloud-court/sky-cup-" + n, done.has("cup" + n) ? 1 : 0);
  }

  // Sky.
  wingStages.forEach((slug, i) => {
    const key = "wing" + i;
    put(
      "comet-wing/" + slug,
      Math.max(
        stars(key),
        done.has(key) ? 1 : 0,
        done.has("gold" + key) ? 3 : 0,
      ),
      ms(key),
    );
  });

  // Story. Lyra's chapters open in order; stage 0 lives at the top of `temple`.
  capersChapters.forEach((slug, i) =>
    put(
      "comet-capers/" + slug,
      done.has("chapter" + i) ? 1 : 0,
      ms("chapter" + i),
    ),
  );
  const temple = obj(bag.temple);
  const chapters = lyraChapters.map((_, i) => {
    const c = obj(i ? list(temple.stages)[i] : temple);
    return { won: c.won === true, keys: list(c.keys) };
  });

  // Credits become Wool at the agreed rate. A real zero stays zero; only a
  // save with no readable balance counts as the 30 credits the old game showed
  // for it.
  const credits = whole(bag.credits) ? bag.credits : OLD_STARTER_CREDITS;
  const local = Math.min(credits * WOOL_PER_CREDIT, limits.wool);

  const o = obj(v1.options),
    radio = obj(extras.radio);
  // The old game kept its Aureus history only when every entry was valid.
  const looks = list(extras.cloudspire);
  const validLook = (v) =>
    Object.keys(obj(v)).length === Object.keys(aureusLook).length &&
    Object.entries(aureusLook).every(([k, options]) =>
      options.includes(obj(v)[k]),
    );
  const look = looks.length && looks.every(validLook) ? looks.at(-1) : null;

  const save = normalise(
    {
      schema: SCHEMA,
      created: now,
      origin: { from: "odyssey-v1", at: now },
      pilot: {
        sheep: chosen,
        buddy: can(buddy) ? buddy : null,
        flock,
      },
      island: { aureus: look },
      rocket: {
        fitted: { trail: trails[[1, 2].indexOf(Number(v1.trail)) + 1] },
      },
      garage: { vehicles: cars, active, flight: g.flight === true },
      wool: { local },
      medals,
      progress: {
        "lyras-lantern": { chapters },
        "wild-flock": { balls: bag.balls },
      },
      settings: {
        audio: {
          sfx: o.enabled === true,
          volume: o.volume,
          music: {
            station: radio.station,
            volume: radio.volume,
            muted: radio.muted,
          },
        },
        camera: o.sensitivity,
        graphics: v1.eco ? "phone" : "auto",
        reducedMotion: typeof v1.still === "boolean" ? v1.still : null,
        hints: o.hints,
        quickTurns: o.fast,
        ghosts: v1.ghost !== false,
        solo: extras.solo === true,
      },
      // Everything the old game saved, untouched, so later conversions (D7)
      // can still read XP, materials, gear, missions, stamps and eggs.
      legacy: { odyssey: v1, converted: { credits: local } },
    },
    { now, random },
  );
  // Lyra medals come from the cleaned chapters, so a later chapter can never
  // count without the ones before it.
  save.progress["lyras-lantern"].chapters.forEach((c, i) => {
    if (c.won)
      save.medals["lyras-lantern/" + lyraChapters[i]] = {
        tier: 1,
        time: null,
        score: null,
        runs: 0,
        at: now,
        verified: false,
      };
  });
  return save;
}
