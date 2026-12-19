// The cast's Blender scripts (art/fleecefall/sheep) run one after another in
// one namespace, so a name a later script defines replaces an earlier
// script's. A later script extends an export step that way on purpose. By
// accident it breaks an earlier pilot: gallery batch 8 brought a ga_tassel and
// an acc_petals of its own, and six pilots of batch 6 no longer built once
// every script was loaded. `headless.py --batch all` builds every pilot, which
// is the whole check; this one needs no Blender.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dir = new URL("../art/fleecefall/sheep/", import.meta.url);
const read = (f) => readFileSync(new URL(f, dir), "utf8");
// The order the scripts are loaded in.
const files = read("headless.py")
  .match(/^FILES = \(([^)]*)\)/m)[1]
  .match(/[\w.]+\.py/g);
const sources = new Map(files.map((f) => [f, read(f)]));
// What a script defines at its top level: functions, and names it assigns.
const defined = (src) => new Set([...src.matchAll(/^(?:def\s+(\w+)\s*\(|([A-Za-z_]\w*)\s*=(?!=))/gm)].map((m) => m[1] || m[2]));

// Names a later script takes over on purpose.
const handedOn = [
  // every batch adds its own parts to the export's tables
  "GLB_KEEP",
  "GLB_TIDY",
  // a later step that wraps or replaces the earlier one, called the same way
  "c_lineup_build",
  "f2_ttop",
  "g_class_mat",
  "g_dup_game",
  "g_export_game",
  "ga_export",
  "ga_game_build",
];

test("the cast's scripts are the fourteen the guide loads, in its order", () => {
  assert.equal(files.length, 14);
  const loop = read("README.md").match(/^for f in \(([^)]*)\):$/m);
  assert.ok(loop, "the guide's loading loop");
  assert.deepEqual(loop[1].match(/[\w.]+\.py/g), files);
});

test("a script takes an earlier script's name only on purpose", () => {
  const owners = new Map();
  for (const [f, src] of sources) for (const n of defined(src)) owners.set(n, [...(owners.get(n) || []), f]);
  const shared = [...owners].filter(([, fs]) => fs.length > 1);
  const byAccident = shared.filter(([n]) => !handedOn.includes(n)).map(([n, fs]) => `${n}: ${fs.join(", ")}`);
  assert.deepEqual(byAccident, [], "give the later one a name of its own");
  // The list above stays true: a name on it that is no longer shared comes off.
  assert.deepEqual(shared.map(([n]) => n).sort(), [...handedOn].sort());
});

test("every builder a pilot's recipe names is defined", () => {
  const all = new Set([...sources.values()].flatMap((src) => [...defined(src)]));
  const missing = new Set();
  let recipes = 0;
  for (const [f, src] of sources)
    for (const m of src.matchAll(/\(\s*'([a-z][a-z0-9]*_\w+)',\s*dict\(/g)) {
      recipes++;
      if (!all.has(m[1])) missing.add(`${m[1]} (${f})`);
    }
  assert.ok(recipes > 500, `only ${recipes} recipe lines found`);
  assert.deepEqual([...missing], []);
});
