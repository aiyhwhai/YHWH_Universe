// Fleecefall's Blender pilots. Every file fleecefall/models.json lists exists,
// is a glTF binary the game's own loader reads, matches its cache-busting
// version, stays inside its triangle and size budget, loads only when a model
// needs it, and dresses a rig the player code can still drive: a body to bob
// and flip, a head, and jet flames under the twin-rocket pack.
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
const budget = { pilot: { tris: 16500, bytes: 720 * 1024 }, pack: { tris: 3000, bytes: 80 * 1024 } };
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

test("models.json lists real, current, in-budget GLBs for the pilots and the pack", async () => {
  const { modelNames, sheepLooks } = await import("../fleecefall/src/models.js");
  const text = readFileSync(mapUrl, "utf8");
  const map = JSON.parse(text);
  let next = text;
  assert.ok(Object.keys(map).length >= 9, "the eight starter pilots and the pack");
  for (const [name, entry] of Object.entries(map)) {
    assert.match(name, /^ff\.[a-z.-]+$/, name);
    const base = name.split(".").slice(0, 2).join(".");
    assert.ok(modelNames.includes(base), name + " overrides a model the game makes");
    const path = pathOf(entry.url);
    assert.ok(existsSync(path), name + " points at " + entry.url);
    const v = new URL(entry.url, mapUrl).searchParams.get("v");
    const want = hashOf(path);
    if (v !== want) {
      if (write) next = next.replace(entry.url, entry.url.replace(/(\?v=[\da-f]+)?$/, "?v=" + want));
      else assert.fail(`${name} is at ?v=${v} but the file is ${want}; run node tests/fleecefall-models.test.mjs --write`);
    }
    const glb = readGlb(path);
    const kind = name === "ff.pack" ? "pack" : "pilot";
    assert.ok(glb.tris <= budget[kind].tris, `${name} has ${glb.tris} triangles`);
    assert.ok(glb.bytes <= budget[kind].bytes, `${name} is ${glb.bytes} bytes`);
    for (const e of glb.json.extensionsUsed || []) assert.ok(allowedExtensions.has(e), `${name} uses ${e}`);
    for (const e of glb.json.extensionsRequired || []) assert.ok(allowedExtensions.has(e), `${name} requires ${e}`);
    assert.equal((glb.json.images || []).length, 0, name + " carries its colour in vertices, not textures");
    if (kind === "pack") {
      assert.equal(entry.nozzles.length, 2);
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
    const nodes = (glb.json.nodes || []).map((n) => n.name);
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

  // A pilot without Blender art keeps its placeholder and legs.
  const bonbon = make("ff.sheep", { look: "bonbon" });
  assert.ok(bonbon.userData.placeholder);
  assert.equal(bonbon.userData.rig.legs.length, 4);
  assert.ok(!fetched.some((f) => /bonbon|club/.test(f)));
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

test("the wardrobe portraits are small", () => {
  for (const f of ["god", "party", "crazy", "cool", "astro", "engineer", "sunny"]) {
    const size = statSync(new URL(f + ".webp", sheepDir)).size;
    assert.ok(size < 12 * 1024, f + ".webp is " + size + " bytes");
    assert.equal(readFileSync(new URL(f + ".webp", sheepDir)).subarray(8, 12).toString(), "WEBP");
  }
});

if (pathToFileURL(process.argv[1]).href === import.meta.url && write) console.log("models.json versions refreshed");
