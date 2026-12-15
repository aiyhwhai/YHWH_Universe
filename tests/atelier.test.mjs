import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeParts } from "../src/atelier.js";
import { hasDetail } from "../src/detail.js";
const manifest = {
  flock: "Crown Coat Face Ear Mitten Boot Horn",
  flight: "Pack Laugh Booster",
  land: "Bloom Twist Willow Cliff Lantern",
  lounge: "Window Sofa Incubator Velvet",
  gates: "Movies Halo Atom Club",
  palace: "Palace",
};
test("Blender models contain valid indexed triangles, baked colors and lighter distant meshes", () => {
  let bytes = 0;
  for (const [name, parts] of Object.entries(manifest)) {
    const buf = readFileSync("assets/" + name + ".glb");
    bytes += buf.byteLength;
    const meshes = decodeParts(
      buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    );
    for (const key of parts.split(" ")) {
      const m = meshes.get(key);
      assert.ok(m, key);
      if (!["Movies", "Club", "Booster", "Atom"].includes(key)) {
        let far = meshes.get(key + "_far");
        assert.ok(hasDetail(m) && hasDetail(far), key);
        assert.ok(far.index.count < m.index.count, key);
      }
    }
    for (const [id, m] of meshes) {
      const { position, normal, color } = m.attributes;
      assert.ok(
        Number.isFinite(m.boundingSphere.radius) && m.boundingSphere.radius > 0,
        id,
      );
      assert.equal(normal.count, position.count);
      assert.equal(color.count, position.count);
      assert.ok(normal.normalized && color.normalized);
      assert.equal(m.index.count % 3, 0);
      assert.ok(
        m.index.array.every((i) => i < position.count),
        id,
      );
      assert.doesNotThrow(() => JSON.stringify(m.userData));
    }
  }
  assert.ok(bytes <= 3 * 1024 * 1024);
});
test("Reject truncated packs before attaching partial geometry", () => {
  const buf = readFileSync("assets/land.glb");
  assert.throws(
    () =>
      decodeParts(
        buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength - 4),
      ),
    /Invalid GLB/,
  );
});
