// Fleecefall's Blender models: the twenty pilots, the twin-rocket pack, the
// player's rocket, the launch pad and the home island's stations. Every file
// fleecefall/models.json lists exists, is a glTF binary the game's own loader
// reads, matches its cache-busting version, stays inside its triangle and size
// budget, loads only when a model needs it, and dresses a rig the game code can
// still drive: a body to bob and flip, a head and jet flames for a pilot, the
// launch flame and paint for the rocket, and the running deck lights for the
// pad. The stations keep their colliders' footprints, and the trophy shelf
// keeps the medals the island hangs on it and a board under every medal. The
// island kit grows grass, flowers and stones on every big island, in each
// island's colours, and keeps the spots the worlds clear bare. Every model but
// the kit has a lighter phone version with the same nodes and materials, which
// phone mode loads instead, and phone mode grows half the meadow's grass (K3).
// Run node tests/fleecefall-models.test.mjs --write after replacing a GLB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url);
const mapUrl = new URL("fleecefall/models.json", root);
const sheepDir = new URL("assets/fleecefall/sheep/", root);
const write = process.argv.includes("--write");

// Budgets per file: pilots stay phone friendly, the pack is tiny.
const budget = {
  pilot: { tris: 16500, bytes: 720 * 1024 },
  pack: { tris: 3000, bytes: 80 * 1024 },
  prop: { tris: 14000, bytes: 320 * 1024 },
};
// Phone versions (art/fleecefall/phone.mjs) must be lighter than the full ones
// and inside these budgets.
const phoneBudget = {
  pilot: { tris: 14000, bytes: 520 * 1024 },
  pack: { tris: 1500, bytes: 40 * 1024 },
  prop: { tris: 7000, bytes: 200 * 1024 },
};
const allowedExtensions = new Set(["KHR_mesh_quantization", "KHR_materials_emissive_strength"]);

const fileOf = (url) => new URL(url, mapUrl);
const pathOf = (url) => fileURLToPath(Object.assign(fileOf(url), { search: "" }));
const hashOf = (path) => createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12);

function readGlb(path) {
  const b = readFileSync(path);
  assert.equal(b.readUInt32LE(0), 0x46546c67, path + " is not a glTF binary");
  assert.equal(b.readUInt32LE(4), 2, path + " is not glTF 2.0");
  assert.equal(b.readUInt32LE(8), b.length, path + " length header");
  assert.equal(b.readUInt32LE(16), 0x4e4f534a, path + " first chunk is JSON");
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8"));
  let tris = 0;
  for (const m of json.meshes || [])
    for (const p of m.primitives) tris += (p.indices !== undefined ? json.accessors[p.indices].count : json.accessors[p.attributes.POSITION].count) / 3;
  return { json, tris, bytes: b.length };
}

test("models.json lists real, current, in-budget GLBs for the pilots, the pack, the rocket, the pad, the stations and the island kit", async () => {
  const { modelNames, sheepLooks } = await import("../fleecefall/src/models.js");
  const text = readFileSync(mapUrl, "utf8");
  const map = JSON.parse(text);
  let next = text;
  assert.ok(Object.keys(map).length >= 28, "the twenty pilots, the pack, the rocket, the pad, four stations and the island kit");
  for (const [name, entry] of Object.entries(map)) {
    assert.match(name, /^ff\.[a-z.-]+$/, name);
    const base = name.split(".").slice(0, 2).join(".");
    assert.ok(modelNames.includes(name) || modelNames.includes(base), name + " overrides a model the game makes");
    const current = (url, what) => {
      const path = pathOf(url);
      assert.ok(existsSync(path), what + " points at " + url);
      const v = new URL(url, mapUrl).searchParams.get("v");
      const want = hashOf(path);
      if (v !== want) {
        if (write) next = next.replace(url, url.replace(/(\?v=[\da-f]+)?$/, "?v=" + want));
        else assert.fail(`${what} is at ?v=${v} but the file is ${want}; run node tests/fleecefall-models.test.mjs --write`);
      }
      const glb = readGlb(path);
      for (const e of glb.json.extensionsUsed || []) assert.ok(allowedExtensions.has(e), `${what} uses ${e}`);
      for (const e of glb.json.extensionsRequired || []) assert.ok(allowedExtensions.has(e), `${what} requires ${e}`);
      assert.equal((glb.json.images || []).length, 0, what + " carries its colour in vertices, not textures");
      return glb;
    };
    const path = pathOf(entry.url);
    const glb = current(entry.url, name);
    const kind = name === "ff.pack" ? "pack" : name.startsWith("ff.sheep.") ? "pilot" : "prop";
    assert.ok(glb.tris <= budget[kind].tris, `${name} has ${glb.tris} triangles`);
    assert.ok(glb.bytes <= budget[kind].bytes, `${name} is ${glb.bytes} bytes`);
    // K3: every model but the kit has a phone version, the same model in fewer
    // triangles and bytes, with the same nodes (rig, head, flame, lights) and
    // the same materials (the rocket's paint).
    if (name !== "ff.island.kit") {
      assert.ok(entry.phone, name + " has a phone version");
      const lite = current(entry.phone, name + " (phone)");
      assert.equal(pathOf(entry.phone), path.replace(/([\\/])([^\\/]+)$/, "$1phone$1$2"), name + " keeps its phone version in a phone/ folder beside it");
      assert.ok(lite.tris < glb.tris * 0.9, `${name} on phones has ${lite.tris} of ${glb.tris} triangles`);
      assert.ok(lite.bytes < glb.bytes, `${name} on phones is ${lite.bytes} of ${glb.bytes} bytes`);
      assert.ok(lite.tris <= phoneBudget[kind].tris && lite.bytes <= phoneBudget[kind].bytes, `${name} on phones: ${lite.tris} triangles, ${lite.bytes} bytes`);
      const names = (g, key) => (g.json[key] || []).map((x) => x.name).sort();
      assert.deepEqual(names(lite, "nodes"), names(glb, "nodes"), name + " keeps its nodes on phones");
      assert.deepEqual(names(lite, "materials"), names(glb, "materials"), name + " keeps its materials on phones");
    }
    if (kind === "pack") {
      assert.equal(entry.nozzles.length, 2);
      continue;
    }
    const nodes = (glb.json.nodes || []).map((n) => n.name);
    if (kind === "prop") {
      // A prop names the GLB nodes that take over its moving parts, and its paint.
      for (const [part, names] of Object.entries(entry.rig || {}))
        for (const n of [].concat(names)) assert.ok(nodes.includes(n), `${name} has ${n} for its ${part}`);
      if (entry.paint) assert.ok(glb.json.materials.some((m) => m.name === entry.paint), name + " has its paint material");
      continue;
    }
    // A pilot: a known look, lazy, a head node, and either a pack seat or its own nozzles.
    const look = name.split(".")[2];
    assert.ok(sheepLooks[look], name + " is one of the twenty pilots");
    assert.equal(entry.lazy, true, name + " downloads only when worn");
    assert.ok(entry.scale > 0 && entry.scale < 2, name + " scale");
    const stem = path.split(/[\\/]/).pop().replace(/\.glb$/, "");
    assert.equal(sheepLooks[look].art, stem, name + " look names its art");
    assert.ok(existsSync(new URL(stem + ".webp", sheepDir)), name + " has a wardrobe portrait");
    assert.ok(nodes.includes(entry.rig.head), `${name} has its head node ${entry.rig.head}`);
    const points = entry.rig.pack ? [entry.rig.pack] : entry.rig.nozzles;
    assert.ok(points?.length, name + " has a pack seat or nozzles");
    for (const p of points) assert.ok(p.length === 3 && p.every(Number.isFinite), name + " rig point " + p);
  }
  if (write && next !== text) writeFileSync(mapUrl, next);
});

// Serve files to three's FileLoader as fetch would, and count what downloads.
globalThis.ProgressEvent ??= class ProgressEvent extends Event {
  constructor(type, o = {}) {
    super(type);
    Object.assign(this, { lengthComputable: !!o.lengthComputable, loaded: o.loaded || 0, total: o.total || 0 });
  }
};
const fetched = [];
globalThis.fetch = async (req) => {
  const url = typeof req === "string" ? req : req.url;
  fetched.push(url.replace(root.href, "").replace(/\?.*$/, ""));
  const path = fileURLToPath(Object.assign(new URL(url), { search: "" }));
  if (!existsSync(path)) return new Response("missing", { status: 404 });
  return new Response(readFileSync(path), { status: 200 });
};
const until = async (ok, what) => {
  for (let i = 0; i < 400 && !ok(); i++) await new Promise((r) => setTimeout(r, 10));
  assert.ok(ok(), what);
};

test("pilots load only when shown, and dress in place with a working rig", async () => {
  const { make, loadOverrides, T } = await import("../fleecefall/src/models.js");
  // Made before the map loads, like the player at boot.
  const god = make("ff.sheep", { look: "god" });
  const rig = god.userData.rig;
  assert.equal(rig.legs.length, 4, "placeholder legs");
  assert.ok(god.userData.placeholder);
  await loadOverrides(mapUrl.href);
  await until(() => !god.userData.placeholder, "GodSheep dressed");
  assert.equal(god.userData.rig, rig, "the rig object the player holds is kept");
  assert.equal(rig.body.name, "body");
  assert.equal(rig.body.parent, god);
  assert.deepEqual(rig.legs, []);
  assert.equal(rig.head?.name, "God_Head");
  assert.equal(rig.flames.length, 2);
  assert.ok(rig.flames.every((f) => f.visible === false), "flames start off");
  await until(() => rig.pack && !rig.pack.userData.placeholder, "the Engineer's pack replaces the placeholder pack");
  assert.deepEqual(
    fetched.filter((f) => f.endsWith(".glb")).sort(),
    ["assets/fleecefall/sheep/god.glb", "assets/fleecefall/sheep/pack.glb"],
    "only the worn pilot and its pack download",
  );

  // Size and placement in game units: standing on the ground, about the old height.
  god.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(god);
  assert.ok(Math.abs(box.min.y) < 0.05, "feet on the ground: " + box.min.y);
  assert.ok(box.max.y > 1.3 && box.max.y < 1.9, "height " + box.max.y);
  for (const f of rig.flames) {
    const p = f.getWorldPosition(new T.Vector3());
    assert.ok(p.z < -0.2 && p.y > 0.3 && p.y < 0.8, "flame under the pack, behind the back: " + p.toArray());
  }
  // The player's flip and bob move the whole model.
  rig.body.rotation.x = Math.PI;
  god.updateMatrixWorld(true);
  assert.ok(new T.Box3().setFromObject(god).min.y < -1, "flipped upside down");
  rig.body.rotation.x = 0;

  // Engineer wears his own pack: flames at his nozzles, no second pack.
  const lab = make("ff.sheep", { look: "lab" });
  await until(() => !lab.userData.placeholder, "Engineer dressed");
  assert.equal(lab.userData.rig.pack, null);
  assert.equal(lab.userData.rig.flames.length, 2);
  assert.equal(lab.userData.rig.head?.name, "Engineer_Head");

  // A Wild Flock pilot shows its placeholder until its own GLB arrives.
  const bonbon = make("ff.sheep", { look: "bonbon" });
  assert.ok(bonbon.userData.placeholder);
  assert.equal(bonbon.userData.rig.legs.length, 4);
  await until(() => !bonbon.userData.placeholder, "Bonbon dressed");
  assert.equal(bonbon.userData.rig.head?.name, "Bonbon_Head");
  assert.ok(fetched.includes("assets/fleecefall/sheep/bonbon.glb"));
  assert.ok(!fetched.some((f) => /beetjicee|supernova|island\//.test(f)), "models nobody shows stay on the server");
});

test("the Blender rocket keeps its launch flame and the player's paint, and the pad runs its own lights", async () => {
  const { make, T } = await import("../fleecefall/src/models.js");
  const red = make("ff.rocket", { paint: "#ff3366" });
  const plain = make("ff.rocket", { paint: "#f6f7ed" });
  assert.ok(red.userData.placeholder);
  const rig = red.userData.rig;
  rig.flame.visible = true; // lit before the model arrives, as in the crash landing
  await until(() => !red.userData.placeholder && !plain.userData.placeholder, "rockets dressed");
  assert.equal(red.userData.rig, rig, "the rig object the game holds is kept");
  assert.equal(rig.flame.name, "Rocket_Flame", "the model's own flame");
  assert.equal(rig.flame.visible, true, "a flame lit before the swap stays lit");
  assert.equal(plain.userData.rig.flame.visible, false, "a parked rocket's flame is off");
  let inside = false;
  for (let p = rig.flame; p; p = p.parent) inside ||= p === red;
  assert.ok(inside, "the flame belongs to the rocket");
  rig.flame.traverse((m) => m.isMesh && assert.equal(m.castShadow, false, "flames cast no shadow"));
  const paints = (g) => {
    const s = new Set();
    g.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => m.name === "FFH GLB paint" && s.add(m)));
    return [...s];
  };
  assert.equal(paints(red).length, 1);
  assert.equal(paints(red)[0].color.getHexString(), "ff3366", "the player's paint");
  assert.equal(paints(plain)[0].color.getHexString(), "f6f7ed");
  assert.notEqual(paints(red)[0], paints(plain)[0], "each rocket wears its own paint");
  // Standing on its feet, about the placeholder's height, centred on the pad.
  red.updateMatrixWorld(true);
  const body = new T.Box3().setFromObject(red.getObjectByName("Rocket_Body"));
  assert.ok(Math.abs(body.min.y) < 0.05, "feet on the deck: " + body.min.y);
  assert.ok(body.max.y > 4.8 && body.max.y < 5.6, "height " + body.max.y);
  assert.ok(Math.abs(body.min.x + body.max.x) < 0.1, "centred");
  const flame = new T.Box3().setFromObject(rig.flame);
  assert.ok(flame.min.y < -1 && flame.max.y < 0.8, "the flame hangs under the nozzle");

  const pad = make("ff.station.pad");
  await until(() => !pad.userData.placeholder, "pad dressed");
  const lights = pad.userData.rig.lights;
  assert.equal(lights.length, 12);
  assert.ok(lights.every((l) => l.isMesh && l.name.startsWith("Pad_Light_")), "the model's own lights");
  lights[0].material = lights[1].material; // the island swaps materials to run them
  lights[2].visible = false; // and district pads blink them
  pad.updateMatrixWorld(true);
  const deck = new T.Box3().setFromObject(pad.getObjectByName("Pad_Body"));
  assert.ok(Math.abs(deck.max.x - 2.65) < 0.05 && Math.abs(deck.min.y) < 0.02, "the deck matches its collider");
  for (const l of lights) {
    const p = l.getWorldPosition(new T.Vector3());
    const b = new T.Box3().setFromObject(l).getCenter(new T.Vector3());
    assert.ok(Math.hypot(b.x, b.z) > 2.3 && Math.hypot(b.x, b.z) < 2.6 && b.y > 0.25, "a light on the rim " + b.toArray() + p.toArray());
  }
});

test("the Blender stations stand inside their colliders, and the trophy shelf keeps its medals and a board under each", async () => {
  const { make, T } = await import("../fleecefall/src/models.js");
  const shelf = make("ff.station.shelf");
  // The island hangs its medals on the shelf as soon as it is built, before the model arrives.
  const medals = new T.Group();
  medals.name = "medals";
  shelf.add(medals);
  assert.ok(shelf.userData.placeholder);
  await until(() => !shelf.userData.placeholder, "shelf dressed");
  assert.equal(shelf.getObjectByName("medals"), medals, "the medals stay when the model arrives");
  assert.equal(shelf.children.length, 2, "the placeholder is gone, the model and the medals are in");
  shelf.updateMatrixWorld(true);
  const boards = shelf.getObjectByName("Shelf_Body");
  const ray = new T.Raycaster();
  for (let row = 0; row < 5; row++)
    for (const x of [-1.3, 0, 1.3]) {
      // Where worlds.js fillShelf puts a medal, looking straight down.
      ray.set(new T.Vector3(x, 0.16 + row * 0.66 + 0.3, 0.1), new T.Vector3(0, -1, 0));
      const hit = ray.intersectObject(boards, true)[0];
      assert.ok(hit && Math.abs(hit.point.y - (0.15 + row * 0.66)) < 0.03, `a board under the medal at x ${x}, shelf ${row}: ${hit?.point.y}`);
    }
  // Half width, half depth and height in game units, inside each collider and under each label.
  const sizes = { garage: [2.95, 2.2, 4.6], shelf: [2.35, 0.55, 4.2], wardrobe: [1.4, 0.6, 3.8], bench: [1.2, 0.65, 2.9] };
  for (const [key, [hx, hz, top]] of Object.entries(sizes)) {
    const m = key === "shelf" ? shelf : make("ff.station." + key);
    await until(() => !m.userData.placeholder, key + " dressed");
    m.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(m.getObjectByName(key[0].toUpperCase() + key.slice(1) + "_Root"));
    assert.ok(Math.abs(b.min.y) < 0.02, key + " stands on the ground: " + b.min.y);
    assert.ok(b.max.y < top, key + " height " + b.max.y);
    assert.ok(Math.max(-b.min.x, b.max.x) < hx && Math.max(-b.min.z, b.max.z) < hz, key + " footprint " + b.min.toArray() + " " + b.max.toArray());
  }
  // The garage door faces the island (+Z) and is a node of its own, ready to roll up.
  const garage = make("ff.station.garage");
  await until(() => !garage.userData.placeholder, "garage dressed");
  garage.updateMatrixWorld(true);
  const door = new T.Box3().setFromObject(garage.getObjectByName("Garage_Door"));
  assert.ok(door.min.z > 1.6 && door.max.x - door.min.x > 2.4, "a wide door on the front: " + door.min.toArray());
});

test("the Aureus statue is the real GodSheep cast in gold, and freeing a world keeps shared GLB data", async () => {
  const { make, dispose } = await import("../fleecefall/src/models.js");
  const station = make("ff.station.aureus");
  const statue = station.userData.rig.statue;
  await until(() => statue.userData.statue.dressed, "statue dressed");
  const meshes = [];
  statue.traverse((o) => o.isMesh && meshes.push(o));
  assert.ok(meshes.length > 2);
  const gold = statue.userData.statue.material;
  assert.ok(meshes.every((m) => m.material === gold), "one gold material");
  assert.ok(meshes.some((m) => m.parent?.name === "God_Head" || m.name.startsWith("God_Head")), "GodSheep geometry");
  assert.equal(station.userData.rig.halo.position.z, 0.2, "halo over the real head");

  const god = make("ff.sheep", { look: "god" });
  let freed = 0;
  god.traverse((o) => o.isMesh && o.geometry.addEventListener("dispose", () => freed++));
  dispose(god);
  dispose(station);
  assert.equal(freed, 0, "GLB geometry is shared by every copy and must not be freed");
  const again = make("ff.sheep", { look: "god" });
  assert.equal(again.userData.placeholder, false, "a fresh copy dresses at once from the cache");
});

test("the Blender island kit grows grass, flowers and stones on big islands, in their colours, and keeps cleared spots bare", async () => {
  const { make, clearIsland, kitSpots, dispose, T } = await import("../fleecefall/src/models.js");
  const home = make("ff.island", { radius: 13, seed: 11, grass: "#8fdc7a", tuft: "#6fca6a", stone: "#b9a7d8" });
  const blue = make("ff.island", { radius: 17, seed: 61, grass: "#8fb4ff", tuft: "#b9ceff", stone: "#d8dcff" });
  const mini = make("ff.island", { radius: 3.2, seed: 5 });
  const isl = home.children[0];
  // The meadow: the island's grass in its vertices, lighter and darker in patches.
  const ground = isl.getObjectByName("ground");
  const c = ground.geometry.attributes.color;
  const greens = new Set();
  for (let i = 0; i < c.count; i += 37) greens.add(c.getX(i).toFixed(3) + c.getY(i).toFixed(3));
  assert.ok(greens.size > 20, "patches of lighter and darker grass");
  const pos = ground.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) if (Math.hypot(pos.getX(i), pos.getZ(i)) <= 12.4 + 1e-6) assert.equal(pos.getY(i), 0, "a flat meadow to walk on");

  await until(() => isl.userData.kit.dressed && blue.children[0].userData.kit.dressed, "islands dressed");
  assert.ok(fetched.includes("assets/fleecefall/island/kit.glb"));
  const kitOf = (g) => g.children.filter((o) => o.isInstancedMesh && o.name.startsWith("kit "));
  const pieces = new Set(kitOf(isl).map((o) => o.name.slice(4)));
  for (const n of ["Clump_0", "Clump_1", "Clump_2", "Daisy", "Blossom", "Moonbell", "Shroom", "Stone_0", "Stone_1", "Stone_2"]) assert.ok(pieces.has(n), "grows " + n);
  assert.ok(!isl.children.some((o) => o.isInstancedMesh && !o.name.startsWith("kit ")), "the placeholder tufts are gone");
  const grass = (g) => kitOf(g).find((o) => o.name === "kit Clump_0").material;
  assert.equal(grass(isl).color.getHexString(), "6fca6a", "the home island's tufts");
  assert.equal(grass(blue.children[0]).color.getHexString(), "b9ceff", "WallSheep's frosty tufts");
  assert.ok(grass(isl).vertexColors && grass(isl).side === T.DoubleSide);
  const bell = kitOf(isl).find((o) => o.name === "kit Moonbell" && o.material.emissive.getHex() !== 0);
  assert.ok(bell, "the moonbells glow");

  // Every spot is on the island, on the ground, and the layout is seeded.
  const spots = kitSpots(13, 11);
  assert.deepEqual(kitSpots(13, 11), spots, "the same island each visit");
  assert.ok(spots.length > 200 && spots.length < 400, spots.length + " spots");
  for (const s of spots) {
    assert.ok(Math.hypot(s.x, s.z) < 12.7, "on the island: " + [s.x, s.z]);
    assert.ok(s.y <= 0 && s.y > -0.2, "on the ground: " + s.y);
  }
  // A piece made of two materials has one copy in each; count each piece once.
  const firstParts = (g) => {
    const seen = new Set();
    return kitOf(g).filter((o) => !seen.has(o.name) && seen.add(o.name));
  };
  const total = (g) => firstParts(g).reduce((n, o) => n + o.count, 0);
  assert.equal(total(isl), spots.length, "one copy per spot");

  // A cleared spot is bare; the rest stays exactly where it was.
  clearIsland(home, [[4.6, 6.3, 1.55], [-7.8, -2, 2.25]]);
  const out = (s) => Math.hypot(s.x - 4.6, s.z - 6.3) >= 1.55 && Math.hypot(s.x + 7.8, s.z + 2) >= 2.25;
  assert.equal(total(isl), spots.filter(out).length);
  const m4 = new T.Matrix4(), p = new T.Vector3();
  const left = new Set(spots.filter(out).map((s) => s.x.toFixed(3) + "," + s.z.toFixed(3)));
  for (const im of firstParts(isl))
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m4);
      p.setFromMatrixPosition(m4);
      assert.ok(left.has(p.x.toFixed(3) + "," + p.z.toFixed(3)), "a kept spot: " + p.toArray());
    }
  clearIsland(home, []);
  assert.equal(total(isl), spots.length, "and grows back when the spot is free again");

  // The star map's little islands keep their simple tufts.
  assert.equal(mini.children[0].userData.kit.dressed, false);
  assert.ok(mini.children[0].children.some((o) => o.isInstancedMesh), "placeholder tufts");

  // Freeing an island frees its copies but not the kit itself.
  let freed = 0;
  for (const im of kitOf(isl)) im.geometry.addEventListener("dispose", () => freed++);
  dispose(home);
  assert.equal(freed, 0, "the kit's geometry is shared");
  const again = make("ff.island", { radius: 13, seed: 11, tuft: "#6fca6a" });
  assert.ok(again.children[0].userData.kit.dressed, "a new island dresses at once");
  assert.equal(total(again.children[0]), spots.length);
});

test("phone mode loads the phone versions and grows half the meadow's grass", async () => {
  // A second copy of the module, as a phone would run it from a fresh start.
  const phone = await import("../fleecefall/src/models.js?phone");
  const full = await import("../fleecefall/src/models.js");
  assert.equal(full.modelDetail(), "full");
  phone.setDetail("phone");
  assert.equal(phone.modelDetail(), "phone");
  const from = fetched.length;
  const kip = phone.make("ff.sheep", { look: "kip" });
  const rocket = phone.make("ff.rocket", { paint: "#ff3366" });
  const isl = phone.make("ff.island", { radius: 13, seed: 11, tuft: "#6fca6a" }).children[0];
  await phone.loadOverrides(mapUrl.href);
  const packed = () => kip.userData.rig.pack && !kip.userData.rig.pack.userData.placeholder;
  await until(() => !kip.userData.placeholder && packed() && !rocket.userData.placeholder && isl.userData.kit.dressed, "a phone's pilot, pack, rocket and island dressed");
  const got = fetched.slice(from).filter((f) => f.endsWith(".glb")).sort();
  assert.deepEqual(got, ["assets/fleecefall/island/kit.glb", "assets/fleecefall/island/phone/rocket.glb", "assets/fleecefall/sheep/phone/kip.glb", "assets/fleecefall/sheep/phone/pack.glb"], "phone versions, and the one kit");
  // The rig still works: head, pack flames, the rocket's flame and paint.
  assert.equal(kip.userData.rig.head?.name, "Kip_Head");
  assert.equal(kip.userData.rig.flames.length, 2);
  assert.ok(rocket.userData.rig.flame, "the rocket keeps its flame");
  // Half the meadow clumps; the fringe, every flower and every stone stay.
  const spots = phone.kitSpots(13, 11);
  const spare = spots.filter((x) => x.spare);
  assert.ok(spare.length > 50 && spare.every((x) => x.piece === "Clump_0" || x.piece === "Clump_1"), spare.length + " spare clumps, all in the meadow");
  const counts = (g) => {
    const seen = new Map();
    for (const o of g.children) if (o.isInstancedMesh && o.name.startsWith("kit ") && !seen.has(o.name)) seen.set(o.name, o.count);
    return seen;
  };
  const lite = counts(isl);
  const per = (p) => spots.filter((x) => x.piece === p && !x.spare).length;
  for (const p of ["Clump_0", "Clump_1", "Clump_2", "Daisy", "Blossom", "Moonbell", "Shroom", "Stone_0", "Stone_1", "Stone_2"]) assert.equal(lite.get("kit " + p), per(p), p + " on a phone");
  assert.equal(per("Clump_2"), spots.filter((x) => x.piece === "Clump_2").length, "the whole fringe");
  phone.dispose(isl.parent);
});

test("the wardrobe portraits are small", () => {
  for (const f of ["god", "party", "crazy", "cool", "astro", "engineer", "sunny"]) {
    const size = statSync(new URL(f + ".webp", sheepDir)).size;
    assert.ok(size < 12 * 1024, f + ".webp is " + size + " bytes");
    assert.equal(readFileSync(new URL(f + ".webp", sheepDir)).subarray(8, 12).toString(), "WEBP");
  }
});

if (pathToFileURL(process.argv[1]).href === import.meta.url && write) console.log("models.json versions refreshed");
