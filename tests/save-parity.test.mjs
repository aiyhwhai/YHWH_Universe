// Checks the migration against the old game's own save reader. This file
// imports the old modules, so delete it when they are removed in the rebuild;
// tests/save-migrate.test.mjs keeps covering the migration from fixtures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inventory } from "../src/progression.js";
import { fleet, calendar, styles, parts, sliders } from "../src/paddock.js";
import { cast } from "../src/rules.js";
import { wild, canPilot } from "../src/wild.js";
import { companionChoice } from "../src/hangar.js";
import { tracks } from "../src/galaxy.js";
import { chapters } from "../src/capers.js";
import { realms } from "../src/campaign.js";
import { events } from "../src/festival.js";
import { choices, journal, original } from "../src/wishes.js";
import { readOptions } from "../src/panels.js";
import * as catalog from "../src/save/catalog.js";
import * as legacy from "../src/save/migrate.js";

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const fixture = (name) =>
  JSON.parse(
    readFileSync(new URL(`./fixtures/odyssey/${name}.json`, import.meta.url)),
  );

test("frozen legacy tables match the old game", () => {
  // The old game's twenty come first, in its order; the 2026 pilots follow.
  assert.deepEqual(
    catalog.sheep.slice(0, cast.length),
    cast.map(([id]) => id),
  );
  assert.equal(catalog.starters, cast.length - wild.length);
  assert.deepEqual(
    catalog.wildFlock.slice(0, wild.length),
    wild.map((w) => w.key),
  );
  assert.deepEqual(
    catalog.vehicles,
    fleet.map((v) => [v.key, v.ship ? "orbit" : "street"]),
  );
  assert.deepEqual(catalog.freeVehicles, {
    street: fleet.find((v) => !v.cost && !v.ship).key,
    orbit: fleet.find((v) => !v.cost && v.ship).key,
  });
  assert.deepEqual(
    catalog.lookSizes,
    styles.map((row) => row.length - 1),
  );
  assert.equal(catalog.vehicleParts, parts.length);
  assert.equal(catalog.vehicleSliders, sliders.length);
  assert.deepEqual(catalog.aureusLook, choices);
  assert.deepEqual(
    legacy.speedEvents,
    calendar.map((e) => slug(e.name)),
  );
  assert.deepEqual(
    legacy.circuitTracks,
    tracks.map((t) => slug(t.name)),
  );
  assert.deepEqual(
    legacy.capersChapters,
    chapters.map((c) => slug(c.name)),
  );
  assert.deepEqual(
    legacy.lyraChapters,
    realms.map((r) => slug(r.name)),
  );
  for (const [id, , levels] of legacy.sportStages)
    assert.deepEqual(levels, events.find((e) => e.id === id).levels.map(slug));
});

// What the old game would show for a stored save, read the way app.js reads it.
function oldView(save) {
  const bag = inventory(save.bag ?? {});
  let chosen = Math.max(
    0,
    cast.findIndex(([id]) => id === save.pilot),
  );
  if (!canPilot(bag, chosen)) chosen = 0;
  const buddy = companionChoice(bag, chosen, save.buddy);
  return {
    bag,
    pilot: cast[chosen][0],
    buddy: buddy === null ? null : cast[buddy][0],
    trail: [1, 2].includes(Number(save.trail)) ? Number(save.trail) : 0,
    eco: !!save.eco,
    still: typeof save.still === "boolean" ? save.still : null,
    ghost: save.ghost !== false,
    options: readOptions(save.options),
  };
}
function compare(save, label) {
  const old = oldView(structuredClone(save));
  const next = legacy.migrateOdyssey(structuredClone(save), { now: 1 });
  assert.equal(
    next.wool.local,
    Math.min(old.bag.credits * 1000, 1e12),
    label + " balance",
  );
  assert.equal(next.pilot.sheep, old.pilot, label + " pilot");
  assert.equal(
    next.rocket.fitted.trail,
    catalog.trails[old.trail],
    label + " trail",
  );
  const set = next.settings;
  assert.deepEqual(
    {
      eco: set.graphics === "phone",
      still: set.reducedMotion,
      ghost: set.ghosts,
      options: {
        volume: set.audio.volume,
        sensitivity: set.camera,
        fast: set.quickTurns,
        hints: set.hints,
        enabled: set.audio.sfx,
      },
    },
    {
      eco: old.eco,
      still: old.still,
      ghost: old.ghost,
      options: old.options,
    },
    label + " settings",
  );
  assert.equal(next.pilot.buddy, old.buddy, label + " companion");
  assert.deepEqual(next.pilot.flock, old.bag.caught, label + " flock");
  assert.deepEqual(
    Object.keys(next.garage.vehicles),
    Object.keys(old.bag.garage.cars),
    label + " vehicles owned",
  );
  assert.deepEqual(
    [next.garage.active.street, next.garage.active.orbit],
    old.bag.garage.active.map((i) => fleet[i].key),
    label + " active vehicles",
  );
  assert.equal(
    next.garage.flight,
    old.bag.garage.flight === true && save.bag?.garage?.flight === true,
    label + " flight",
  );
  for (const [key, spec] of Object.entries(old.bag.garage.cars)) {
    const got = next.garage.vehicles[key];
    assert.deepEqual(
      [got.look, got.rank, got.tune],
      [spec.look, spec.rank, spec.tune],
      label + " " + key + " build",
    );
    for (const k of ["paint", "accent", "glow", "metal"])
      if (got[k] !== null)
        assert.equal(
          got[k],
          spec[k].toLowerCase(),
          label + " " + key + " " + k,
        );
    if (got.number !== null) assert.equal(got.number, spec.number);
  }
  old.bag.garage.records.forEach((r, i) => {
    const m = next.medals["fleece-speed/" + legacy.speedEvents[i]];
    assert.deepEqual(
      m ? [m.tier, m.time ?? 0, m.score ?? 0, m.runs] : [0, 0, 0, 0],
      [r.medal, r.ms, r.points, r.runs],
      label + " record " + i,
    );
  });
  assert.deepEqual(
    next.progress["lyras-lantern"].chapters,
    old.bag.temple.stages,
    label + " Lyra",
  );
  assert.equal(
    next.progress["wild-flock"].balls,
    old.bag.balls,
    label + " balls",
  );
}

test("fixtures migrate to what the old game shows", () => {
  for (const name of ["fresh", "veteran", "broke", "early", "backup"])
    compare(fixture(name), name);
});

test("randomly damaged saves migrate to what the old game shows", () => {
  let seed = 20261216;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = (a) => a[Math.floor(random() * a.length)];
  const junk = () =>
    pick([
      null,
      undefined,
      -1,
      0,
      1,
      2,
      3,
      7,
      30,
      999,
      2.5,
      1e9,
      1e300,
      NaN,
      "",
      "3",
      "god",
      "nova",
      true,
      false,
      [],
      {},
      [1, 2, 3],
      { id: 3 },
      { won: true },
    ]);
  function damage(node, depth = 0) {
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++)
        if (random() < 0.08) node[i] = junk();
        else if (node[i] && typeof node[i] === "object")
          damage(node[i], depth + 1);
      if (random() < 0.05) node.length = Math.floor(random() * node.length);
    } else
      for (const k of Object.keys(node))
        if (random() < 0.08) {
          if (random() < 0.3) delete node[k];
          else node[k] = junk();
        } else if (node[k] && typeof node[k] === "object")
          damage(node[k], depth + 1);
  }
  for (let i = 0; i < 1500; i++) {
    const save = fixture(
      pick(["fresh", "veteran", "broke", "early", "backup"]),
    );
    damage(save);
    // JSON is what storage holds, so NaN and undefined arrive as null or absent.
    compare(JSON.parse(JSON.stringify(save)), "damaged save " + i);
  }
});

test("the Aureus look matches what the old game restores", () => {
  const look = {
    sky: "aurora",
    weather: "snow",
    garden: "trees",
    landmark: "temple",
    arch: "ice",
  };
  const histories = [
    [original],
    [original, look],
    [look, { ...look, arch: "gold" }],
    [look, { ...look, sky: "lava" }],
    [{ sky: "aurora" }],
    [look, null],
    Array.from({ length: 20 }, (_, i) => ({
      ...look,
      weather: choices.weather[i % choices.weather.length],
    })),
    [],
    "x",
    null,
  ];
  for (const history of histories) {
    const text = JSON.stringify(history);
    const store = { getItem: () => text, setItem() {} };
    const shown = journal(store).current();
    const next = legacy.migrateOdyssey(
      { done: [], bag: {} },
      { now: 1, extras: { cloudspire: JSON.parse(text) } },
    );
    // No stored look and the original look are the same thing on screen.
    assert.deepEqual(next.island.aureus ?? original, shown, text);
  }
});
