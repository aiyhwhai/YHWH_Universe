// Phone versions of Fleecefall's Blender models (build list K3).
//
//   node art/fleecefall/phone.mjs            every model fleecefall/models.json lists
//   node art/fleecefall/phone.mjs god rocket only the files with these names
//
// Each GLB in the map (except the island kit, which is already light and gets
// thinner grass in phone mode instead) is written again beside itself, in a
// phone/ folder, with the same nodes, names, materials and vertex colours and
// fewer triangles. Then run node tests/fleecefall-models.test.mjs --write to
// refresh the ?v= versions in models.json.
//
// Needs glTF Transform 4 and meshoptimizer 1.x, which are not game
// dependencies. Node finds ES module packages only in node_modules folders on
// the file's own path (NODE_PATH does not apply), so install them next to the
// repository, from its root: npm i --prefix .. @gltf-transform/core@4
// @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer@1
//
// How it simplifies, and why:
// - The Blender models are covered in colour and normal seams (about 1.2
//   vertices per triangle), where a plain simplifier stops, so it barely
//   shrinks a sheep. meshoptimizer's attribute-aware simplifier runs in
//   permissive mode instead: it may collapse across a seam while weighing the
//   colour and normal it changes.
// - A part is simplified one connected piece at a time. Each piece is held to
//   the smaller of the part-wide error (3.5% of the part's size; half that for
//   mid-sized parts and for the head's skin round the mouth) and a quarter of
//   the piece's own thickness. Thin pieces (chain links, fur strands,
//   drawstrings) keep their shape; round wool curls and big surfaces lose the
//   triangles nobody sees on a phone.
// - Eyes, shades, teeth, tongues, anything that glows and any part under 500
//   triangles keep every triangle: the face is what players look at.
// - A glossy fleece is wool all the same. Its material's name ends in
//   "fleece" (Tachyon's blown-glass wool is "FFH GLB gloss fleece"), and it is
//   thinned like matte wool instead of kept whole with the other glossy parts.
import { readFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMeshQuantization } from "@gltf-transform/extensions";
import { dequantize, weld, quantize, dedup, prune, compactPrimitive } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";

const RATIO = 0.3; // aim for 30% of each piece's triangles ...
const ERROR = 0.035; // ... but never move a surface more than 3.5% of its part's size
const SMALL = 500; // parts under this many triangles stay exact
const MID = 1500; // parts under this many triangles get half the error
const THIN = 0.25; // a piece moves at most a quarter of its own thickness
const WEIGHTS = [0.25, 0.25, 0.25, 1, 1, 1]; // normal x, y, z, then colour r, g, b
const SKIP = new Set(["ff.island.kit"]);

const map = new URL("../../fleecefall/models.json", import.meta.url);
const only = new Set(process.argv.slice(2));
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

for (const [name, entry] of Object.entries(JSON.parse(readFileSync(map, "utf8")))) {
  if (SKIP.has(name)) continue;
  const src = fileURLToPath(Object.assign(new URL(entry.url, map), { search: "" }));
  const stem = basename(src, ".glb");
  if (only.size && !only.has(stem)) continue;
  const out = join(dirname(src), "phone", stem + ".glb");
  mkdirSync(dirname(out), { recursive: true });
  const [before, after] = await phone(src, out);
  console.log(`${name.padEnd(18)} ${String(before).padStart(6)} -> ${String(after).padStart(6)} triangles, ${(statSync(src).size / 1024).toFixed(0)} -> ${(statSync(out).size / 1024).toFixed(0)} KB`);
}

async function phone(src, out) {
  const doc = await io.read(src);
  const prims = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
  const count = () => prims().reduce((a, p) => a + p.getIndices().getCount() / 3, 0);
  const before = count();
  await doc.transform(dequantize(), weld());
  const meshOf = new Map(doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives().map((p) => [p, m.getName()])));
  for (const p of prims()) {
    const idx = new Uint32Array(p.getIndices().getArray());
    const tris = idx.length / 3;
    const mat = p.getMaterial()?.getName() || "";
    const head = /_Head$/.test(meshOf.get(p) || "");
    const fleece = /fleece$/.test(mat);
    if (tris < SMALL || (/emit|gloss/.test(mat) && !fleece) || (head && /satin/.test(mat))) continue;
    const pos = p.getAttribute("POSITION").getArray();
    const attrs = attributes(p, pos.length / 3);
    const partErr = (tris < MID || (head && (fleece || /matte/.test(mat))) ? ERROR / 2 : ERROR) * diagonal(idx, pos);
    const kept = [];
    for (const piece of pieces(idx, pos)) {
      const target = Math.max(3, Math.floor((piece.idx.length / 3) * RATIO) * 3);
      const err = Math.min(partErr, THIN * piece.thick);
      const [next] = MeshoptSimplifier.simplifyWithAttributes(piece.idx, pos, 3, attrs, WEIGHTS.length, WEIGHTS, null, target, err, ["Permissive", "ErrorAbsolute"]);
      kept.push(...(next.length >= 3 ? next : piece.idx));
    }
    const n = pos.length / 3;
    p.getIndices().setArray(n <= 65535 ? new Uint16Array(kept) : new Uint32Array(kept));
    compactPrimitive(p);
  }
  // The same last step as quantize.mjs: 10-bit normals, 8-bit colours, positions untouched.
  // Empty nodes stay: a game GLB keeps only the ones the game reads (the
  // underside's crystal sockets).
  await doc.transform(quantize({ pattern: /^(NORMAL|COLOR_0)$/, quantizeNormal: 10, quantizeColor: 8 }), dedup(), prune({ keepLeaves: true }));
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.getRoot().getAsset().generator = "RocketSheep Fleecefall phone version (glTF Transform + meshoptimizer)";
  await io.write(out, doc);
  return [before, count()];
}

// Normal and colour per vertex, for the simplifier to weigh.
function attributes(p, n) {
  const nrm = p.getAttribute("NORMAL")?.getArray();
  const col = p.getAttribute("COLOR_0");
  const cs = col ? col.getElementSize() : 0;
  const ca = col?.getArray();
  const a = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    if (nrm) for (let k = 0; k < 3; k++) a[i * 6 + k] = nrm[i * 3 + k];
    if (ca) for (let k = 0; k < 3; k++) a[i * 6 + 3 + k] = ca[i * cs + k];
  }
  return a;
}

// The connected pieces of a primitive, joined by shared positions, each with
// its own index list and its thickness: the smallest side of its bounding box.
function pieces(idx, pos) {
  const ids = new Map();
  const up = [];
  const find = (x) => {
    while (up[x] !== x) x = up[x] = up[up[x]];
    return x;
  };
  const of = new Uint32Array(pos.length / 3);
  for (let i = 0; i < of.length; i++) {
    const k = `${pos[i * 3]},${pos[i * 3 + 1]},${pos[i * 3 + 2]}`;
    if (!ids.has(k)) ids.set(k, ids.size), up.push(up.length);
    of[i] = ids.get(k);
  }
  for (let t = 0; t < idx.length; t += 3) {
    const a = find(of[idx[t]]);
    const b = find(of[idx[t + 1]]);
    up[a] = b;
    up[find(b)] = find(of[idx[t + 2]]);
  }
  const groups = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const r = find(of[idx[t]]);
    let g = groups.get(r);
    if (!g) groups.set(r, (g = { tri: [], b: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] }));
    for (let j = 0; j < 3; j++) {
      const v = idx[t + j];
      g.tri.push(v);
      for (let k = 0; k < 3; k++) {
        g.b[k] = Math.min(g.b[k], pos[v * 3 + k]);
        g.b[k + 3] = Math.max(g.b[k + 3], pos[v * 3 + k]);
      }
    }
  }
  return [...groups.values()].map((g) => ({ idx: new Uint32Array(g.tri), thick: Math.min(g.b[3] - g.b[0], g.b[4] - g.b[1], g.b[5] - g.b[2]) }));
}

// The bounding-box diagonal of the triangles in an index list.
function diagonal(idx, pos) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const v of idx)
    for (let k = 0; k < 3; k++) {
      b[k] = Math.min(b[k], pos[v * 3 + k]);
      b[k + 3] = Math.max(b[k + 3], pos[v * 3 + k]);
    }
  return Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]);
}
