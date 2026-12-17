// Fleecefall's universes: The RocketSheep (the original), CartoonSheep, Hand of
// YHWH and The Real Sheep. They are one game: the same save, rules and model
// names, with different art. This checks that each art universe ships a look
// (a module with the look API, its interface skin and fonts), that its model
// map overrides only names the game makes with current, in-budget GLBs whose
// rigs the game can drive, that every pilot has a wardrobe portrait and every
// universe a card, and that the choice of universe is kept and read as the
// game expects.
// Run node tests/fleecefall-universes.test.mjs --write after replacing a GLB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url);
const write = process.argv.includes("--write");
const { universes, chosenUniverse, chooseUniverse, UNIVERSE_KEY, universeById } = await import("../fleecefall/src/universe.js");
const { modelNames, sheepLooks } = await import("../fleecefall/src/models.js");
const hashOf = (path) => createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12);
const roster = new Set(JSON.parse(readFileSync(new URL("art/fleecefall/universes/pilots.json", root), "utf8")).pilots.map((p) => p.id));
const art = universes.filter((u) => u.id !== "rocketsheep");

const budget = {
  pilot: { tris: 24500, bytes: 900 * 1024 },
  pack: { tris: 3500, bytes: 120 * 1024 },
  prop: { tris: 16500, bytes: 720 * 1024 },
};
const allowedExtensions = new Set(["KHR_mesh_quantization", "KHR_materials_emissive_strength", "KHR_materials_sheen", "KHR_materials_clearcoat", "KHR_materials_specular", "KHR_materials_ior", "KHR_materials_transmission"]);

function readGlb(path) {
  const b = readFileSync(path);
  assert.equal(b.readUInt32LE(0), 0x46546c67, path + " is not a glTF binary");
  assert.equal(b.readUInt32LE(4), 2, path + " is not glTF 2.0");
  assert.equal(b.readUInt32LE(8), b.length, path + " length header");
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8"));
  let tris = 0;
  for (const m of json.meshes || [])
    for (const p of m.primitives) tris += (p.indices !== undefined ? json.accessors[p.indices].count : json.accessors[p.attributes.POSITION].count) / 3;
  return { json, tris, bytes: b.length };
}

test("the four universes: the original first, then the three art universes, each with a card", () => {
  assert.deepEqual(
    universes.map((u) => u.id),
    ["rocketsheep", "cartoonsheep", "hand-of-yhwh", "real-sheep"],
  );
  assert.deepEqual(
    universes.map((u) => u.name),
    ["The RocketSheep", "CartoonSheep", "Hand of YHWH", "The Real Sheep"],
  );
  assert.equal(universes[0].load, undefined, "The RocketSheep loads nothing extra");
  for (const u of universes) {
    assert.ok(existsSync(new URL(u.card.replace("../", "fleecefall/../"), root)), u.id + " has its card " + u.card);
    assert.ok(u.style && u.blurb, u.id + " says what it looks like");
  }
});

test("the choice is a device setting: ?universe= wins and is kept, unknown ids fall back", () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(chosenUniverse(new URLSearchParams(""), storage), "rocketsheep");
  assert.equal(chosenUniverse(new URLSearchParams("universe=hand-of-yhwh"), storage), "hand-of-yhwh");
  assert.equal(store.get(UNIVERSE_KEY), "hand-of-yhwh");
  assert.equal(chosenUniverse(new URLSearchParams(""), storage), "hand-of-yhwh", "kept for the next visit");
  assert.equal(chosenUniverse(new URLSearchParams("universe=nope"), storage), "hand-of-yhwh");
  assert.equal(chooseUniverse("real-sheep", storage), true);
  assert.equal(chosenUniverse(null, storage), "real-sheep");
  assert.equal(chooseUniverse("nope", storage), false);
  const blocked = { getItem: () => { throw Error("blocked"); }, setItem: () => { throw Error("blocked"); } };
  assert.equal(chosenUniverse(new URLSearchParams(""), blocked), "rocketsheep");
  assert.equal(chooseUniverse("cartoonsheep", blocked), false);
  assert.equal(universeById("nope").id, "rocketsheep");
});

// The Real Sheep tints each sheen between the surface's own colour and white.
// A preset with a sheen and no tint made that colour not a number, and every
// pilot's skin (face, arms and legs) drew flat black.
test("The Real Sheep: every material preset with a sheen says how it is tinted", () => {
  const js = readFileSync(new URL("fleecefall/universes/real-sheep/look.js", root), "utf8");
  const from = js.indexOf("const PRESET = {");
  const rows = [...js.slice(from, js.indexOf("\n};", from)).matchAll(/^ +(\w+): \{([^}]*)\}/gm)];
  assert.ok(rows.length >= 15, "the presets are read");
  const sheens = rows.filter(([, , body]) => /\bsheen:/.test(body));
  assert.ok(sheens.some(([, name]) => name === "skin") && sheens.some(([, name]) => name === "wool"));
  for (const [, name, body] of sheens) assert.match(body, /\bsheenTint: (0\.\d+|0|1)\b/, name + " has a sheen tint from 0 to 1");
  assert.match(js, /1 - \(pre\.sheenTint \?\? 1\)/, "a preset that forgets its tint still gets a colour");
});

for (const u of art) {
  const dir = new URL(`fleecefall/universes/${u.id}/`, root);
  test(`${u.name}: a look module with the look API, its skin and its fonts`, () => {
    const js = readFileSync(new URL("look.js", dir), "utf8");
    assert.match(js, /export function createLook\(/);
    for (const k of ["attach(", "render(", "resize(", "sky(", "fog(", "models:", "portraits:", "puff"]) assert.ok(js.includes(k), `${u.id} look has ${k}`);
    const css = readFileSync(new URL("look.css", dir), "utf8");
    assert.match(css, new RegExp(`data-universe="${u.id}"`), "the skin is scoped to its universe");
    for (const m of css.matchAll(/url\("([^"]+\.woff2)"\)/g)) assert.ok(existsSync(new URL(m[1], new URL("look.css", dir))), u.id + " font " + m[1]);
  });

  test(`${u.name}: its models are current, in budget, and keep the rigs the game drives`, () => {
    const mapUrl = new URL("models.json", dir);
    const text = readFileSync(mapUrl, "utf8");
    const map = JSON.parse(text);
    let next = text;
    const names = Object.keys(map);
    for (const need of ["ff.pack", "ff.rocket", "ff.station.pad", "ff.island.kit"]) assert.ok(names.includes(need), `${u.id} has ${need}`);
    for (const look of [...Object.keys(sheepLooks), ...roster]) assert.ok(names.includes("ff.sheep." + look), `${u.id} draws ${look}`);
    for (const [name, entry] of Object.entries(map)) {
      assert.match(name, /^ff\.[a-z.-]+$/, name);
      const base = name.split(".").slice(0, 2).join(".");
      assert.ok(modelNames.includes(name) || modelNames.includes(base), name + " overrides a model the game makes");
      assert.equal(entry.lazy, true, name + " downloads only when shown");
      const file = new URL(entry.url, mapUrl);
      const path = fileURLToPath(Object.assign(new URL(file), { search: "" }));
      assert.ok(existsSync(path), name + " points at " + entry.url);
      const want = hashOf(path);
      if (file.searchParams.get("v") !== want) {
        if (write) next = next.replace(entry.url, entry.url.replace(/(\?v=[\da-f]+)?$/, "?v=" + want));
        else assert.fail(`${u.id} ${name} is not at ?v=${want}; run node tests/fleecefall-universes.test.mjs --write`);
      }
      const glb = readGlb(path);
      const kind = name === "ff.pack" ? "pack" : name.startsWith("ff.sheep.") ? "pilot" : "prop";
      assert.ok(glb.tris <= budget[kind].tris, `${u.id} ${name} has ${glb.tris} triangles`);
      assert.ok(glb.bytes <= budget[kind].bytes, `${u.id} ${name} is ${glb.bytes} bytes`);
      for (const e of glb.json.extensionsRequired || []) assert.ok(allowedExtensions.has(e), `${name} requires ${e}`);
      for (const e of glb.json.extensionsUsed || []) assert.ok(allowedExtensions.has(e), `${name} uses ${e}`);
      assert.equal((glb.json.images || []).length, 0, name + " carries no textures");
      const nodes = (glb.json.nodes || []).map((n) => n.name);
      if (kind === "pack") {
        assert.equal(entry.nozzles.length, 2);
        continue;
      }
      if (kind === "prop") {
        for (const [part, n] of Object.entries(entry.rig || {}))
          for (const x of [].concat(n)) assert.ok(nodes.includes(x), `${u.id} ${name} has ${x} for its ${part}`);
        if (entry.paint) assert.ok(glb.json.materials.some((m) => m.name === entry.paint), name + " has its paint material");
        continue;
      }
      const look = name.split(".")[2];
      assert.ok(sheepLooks[look] || roster.has(look), name + " is a wardrobe or roster pilot");
      assert.ok(nodes.includes(entry.rig.head), `${u.id} ${name} has its head ${entry.rig.head}`);
      assert.ok(entry.rig.pack.length === 3 && entry.rig.pack.every(Number.isFinite), name + " pack seat");
      // Any other part the game moves (Sheep Devil's tail) is a node of the model.
      for (const [part, n] of Object.entries(entry.rig)) if (typeof n === "string") assert.ok(nodes.includes(n), `${u.id} ${name} has ${n} for its ${part}`);
      if (look === "devil") assert.equal(entry.rig.tail, "SheepDevil_Tail", u.id + " gives Sheep Devil a tail to swish");
      // The wardrobe shows this universe's own portrait of the pilot.
      const portrait = new URL(`assets/fleecefall/universes/${u.id}/sheep/${sheepLooks[look]?.art ?? look}.webp`, root);
      assert.ok(existsSync(portrait), `${u.id} has a portrait of ${look}`);
    }
    for (const v of ["ff.venue.jupiter", "ff.venue.pump", "ff.venue.meteora", "ff.venue.pancake"])
      if (map[v]) assert.equal(map[v].rig?.top, "Venue_Top", v + " gives Wall Sheep its sign");
    if (write && next !== text) writeFileSync(mapUrl, next);
  });
}
