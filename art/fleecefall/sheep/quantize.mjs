// Shrink a game GLB from Blender for the web, without moving anything.
//
//   node art/fleecefall/sheep/quantize.mjs <in.glb> <out.glb> [scene name] [--keep-empties]
//
// --keep-empties keeps nodes with nothing in them, which a model may use as
// markers (the island underside's crystal sockets); otherwise they go.
//
// Needs glTF Transform 4 (not a game dependency), for example installed in a
// scratch folder: npm i @gltf-transform/core@4 @gltf-transform/extensions@4
// @gltf-transform/functions@4, then run this file with NODE_PATH pointing there
// or copy it into that folder.
//
// Normals go to 10 bits and vertex colours to 8 bits (about 30% smaller).
// Positions stay 32-bit floats on purpose: quantizing them would fold a scale
// and offset into the node transforms, and the game reads the head node's
// pivot and seats the pack in the GLB's own units. KHR_mesh_quantization is
// declared required, which glTF Transform's CLI skips when positions are left
// alone; three.js reads it natively.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMeshQuantization } from "@gltf-transform/extensions";
import { quantize, prune, dedup } from "@gltf-transform/functions";

const keepEmpties = process.argv.includes("--keep-empties");
const [, , inp, out, sceneName] = process.argv.filter((a) => a !== "--keep-empties");
if (!inp || !out) {
  console.error("usage: node quantize.mjs <in.glb> <out.glb> [scene name] [--keep-empties]");
  process.exit(2);
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
await doc.transform(quantize({ pattern: /^(NORMAL|COLOR_0)$/, quantizeNormal: 10, quantizeColor: 8 }), dedup(), prune({ keepLeaves: keepEmpties }));
doc.createExtension(KHRMeshQuantization).setRequired(true);
for (const s of doc.getRoot().listScenes()) s.setName(sceneName || s.getName());
doc.getRoot().getAsset().generator = "RocketSheep Fleecefall cast (Blender 5.3 + glTF Transform)";
await io.write(out, doc);
const tris = doc
  .getRoot()
  .listMeshes()
  .flatMap((m) => m.listPrimitives())
  .reduce((a, p) => a + (p.getIndices() ? p.getIndices().getCount() / 3 : 0), 0);
console.log(out.split(/[\\/]/).pop(), tris, "triangles");
