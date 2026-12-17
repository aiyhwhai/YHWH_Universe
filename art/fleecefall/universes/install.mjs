// Install one universe's Blender exports into the game.
//
//   GT=/path/to/node_modules node art/fleecefall/universes/install.mjs <exports> <style> [sheep]
//
// <exports> is the folder run.py writes to (it holds cartoonsheep/,
// hand-of-yhwh/ and real-sheep/, each with glb/ and its sheep.json and
// props.json). Every GLB is shrunk with glTF Transform (normals to 10 bits,
// vertex colours to 8 bits; positions stay floats so pivots and seats keep
// their units), copied to assets/fleecefall/universes/<id>/models/, and
// fleecefall/universes/<id>/models.json is written: the same stable model
// names as fleecefall/models.json, so the game swaps them in with no code of
// its own. GT points at a node_modules with @gltf-transform/core,
// extensions and functions 4 (not a game dependency).
//
// With "sheep" as a third argument only the pilots in the export's sheep.json
// are installed (a rebuild of some of them, say), and their entries replace
// the ones in models.json: every other model, and its file, is left as it is.
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const [, , exportsDir, style, only] = process.argv;
const ID = { cartoon: "cartoonsheep", hand: "hand-of-yhwh", real: "real-sheep" }[style];
if (!exportsDir || !ID || (only && only !== "sheep")) {
  console.error("usage: node install.mjs <exports> <cartoon|hand|real> [sheep]");
  process.exit(2);
}
const repo = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const need = createRequire(join(process.env.GT || join(repo, "node_modules"), "..", "x.js"));
const imp = (p) => import(pathToFileURL(need.resolve(p)).href);
const { NodeIO } = await imp("@gltf-transform/core");
const { ALL_EXTENSIONS, KHRMeshQuantization } = await imp("@gltf-transform/extensions");
const { quantize, prune, dedup } = await imp("@gltf-transform/functions");

const src = join(exportsDir, ID, "glb");
const dst = join(repo, "assets/fleecefall/universes", ID, "models");
mkdirSync(dst, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const hash = (p) => createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 12);

// The game tints the island kit per island through vertex colours (its kit
// material has vertexColors on), so kit meshes need a COLOR_0: a light
// gradient, darker at the root of each blade and stone like ambient occlusion.
function kitColours(doc) {
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) {
      if (prim.getAttribute("COLOR_0")) continue;
      const pos = prim.getAttribute("POSITION");
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < pos.getCount(); i++) {
        const y = pos.getElement(i, [])[1];
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      const out = new Float32Array(pos.getCount() * 3);
      for (let i = 0; i < pos.getCount(); i++) {
        const t = (pos.getElement(i, [])[1] - lo) / Math.max(hi - lo, 1e-4);
        out.fill(0.62 + 0.38 * Math.sqrt(t), i * 3, i * 3 + 3);
      }
      prim.setAttribute("COLOR_0", doc.createAccessor().setType("VEC3").setArray(out).setBuffer(pos.getBuffer()));
    }
}

async function install(file, sceneName) {
  const doc = await io.read(join(src, file));
  if (file === "kit.glb") kitColours(doc);
  await doc.transform(quantize({ pattern: /^(NORMAL|COLOR_0)$/, quantizeNormal: 10, quantizeColor: 8 }), dedup(), prune());
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  for (const s of doc.getRoot().listScenes()) s.setName(sceneName);
  doc.getRoot().getAsset().generator = `Fleecefall ${ID} (Blender 5.3 + glTF Transform)`;
  const out = join(dst, file);
  await io.write(out, doc);
  return `../../../assets/fleecefall/universes/${ID}/models/${file}?v=${hash(out)}`;
}

const sheep = JSON.parse(readFileSync(join(src, "sheep.json"), "utf8"));
const mapFile = join(repo, "fleecefall/universes", ID, "models.json");
// Pilots only: start from the map as installed and leave the props out.
const props = only ? {} : JSON.parse(readFileSync(join(src, "props.json"), "utf8"));
const map = only ? JSON.parse(readFileSync(mapFile, "utf8")) : {};
const P = (k) => props[k] && !props[k].error;

if (P("pack")) map["ff.pack"] = { url: await install("pack.glb", "pack"), lazy: true, nozzles: props.pack.nozzles };
if (P("rocket")) map["ff.rocket"] = { url: await install("rocket.glb", "rocket"), scale: 1, y: 0, lazy: true, paint: "FFH GLB paint", rig: { flame: "Rocket_Flame" } };
if (P("pad"))
  map["ff.station.pad"] = { url: await install("pad.glb", "pad"), scale: 1, y: 0, lazy: true, rig: { lights: Array.from({ length: 12 }, (_, i) => "Pad_Light_" + i) } };
for (const s of ["garage", "shelf", "wardrobe", "bench"]) if (P(s)) map["ff.station." + s] = { url: await install(s + ".glb", s), scale: 1, y: 0, lazy: true };
if (P("kit")) map["ff.island.kit"] = { url: await install("kit.glb", "kit"), scale: 1, y: 0, lazy: true };
// The twenty wardrobe pilots plus the roster's eighty (IDs 21-100, the same
// in every universe). A roster pilot the wardrobe doesn't list yet is mapped
// anyway: make() only asks for it once the wardrobe offers it.
const { sheepLooks } = await import(pathToFileURL(join(repo, "fleecefall/src/models.js")).href);
const roster = new Set(JSON.parse(readFileSync(new URL("./pilots.json", import.meta.url), "utf8")).pilots.map((p) => p.id));
for (const [id, m] of Object.entries(sheep)) {
  if (m.error) continue;
  if (!sheepLooks[id] && !roster.has(id)) {
    console.log("not a pilot, skipped", id);
    continue;
  }
  // Pilots export as sheep-<id>.glb (older runs wrote <id>.glb).
  if (!existsSync(join(src, "sheep-" + id + ".glb"))) {
    if (roster.has(id) && props[id]) throw new Error(`${id}.glb is the ${id} prop; re-export pilot ${id}`);
    copyFileSync(join(src, id + ".glb"), join(src, "sheep-" + id + ".glb"));
  }
  // The Real Sheep stand upright and taller, so they are drawn a little smaller.
  // A pilot with a part of its own to move (Sheep Devil's tail) names its node too.
  map["ff.sheep." + id] = { url: await install("sheep-" + id + ".glb", m.node), scale: ID === "real-sheep" ? 0.5 : 0.58, y: 0, lazy: true, rig: { head: m.node + "_Head", pack: m.pack, ...(m.parts || {}) } };
}
for (const k of Object.keys(props).sort()) {
  if (!P(k)) continue;
  const [kind, ...rest] = k.split("-");
  const id = rest.join("-");
  if (kind === "piece") map["ff.piece." + id] = { url: await install(k + ".glb", k), scale: 1, y: 0, lazy: true };
  if (kind === "landmark") map["ff.landmark." + id] = { url: await install(k + ".glb", k), scale: 1, y: 0, lazy: true };
  if (kind === "venue") map["ff.venue." + id] = { url: await install(k + ".glb", k), scale: 1, y: 0, lazy: true, rig: { top: "Venue_Top" } };
}
const lines = Object.entries(map).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
writeFileSync(mapFile, "{\n" + lines.join(",\n") + "\n}\n");
console.log(ID, only ? Object.keys(sheep).length + " pilots of" : "", Object.keys(map).length, "models ->", mapFile);
