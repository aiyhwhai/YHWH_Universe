import * as T from "../assets/three.module.min.js?v=f7cee3c75334";
// Shared unit spheres keep the same bounds, materials and animation at each detail level.
// Compute the largest on-screen radius of a real instance. Mixing a distant
// tower's radius with a nearby flower's distance over-tessellated whole islands.
const speck = new T.SphereGeometry(1, 5, 4),
  tiny = new T.SphereGeometry(1, 7, 5),
  low = new T.SphereGeometry(1, 10, 7),
  mid = new T.SphereGeometry(1, 15, 11);
export const small = new T.SphereGeometry(1, 12, 9),
  sphere = new T.SphereGeometry(1, 22, 16);
const original = new WeakMap();
export const hasDetail = (geo) =>
  geo === small || geo === sphere || Boolean(geo.odysseyLevels);
const reduced = new Set([speck, tiny, low, mid]);
export function levelFor(pixels, base) {
  if (pixels < 2.25) return speck;
  if (pixels < 5.4) return tiny;
  if (pixels < 12) return low;
  if (pixels < 25 && base === sphere) return mid;
  return base;
}
export function sceneryDetail(scene, context) {
  const eye = new T.Vector3(),
    matrix = new T.Matrix4(),
    center = new T.Vector3();
  let last = -Infinity,
    previous;
  // Three has already updated world matrices at this point.
  scene.onBeforeRender = (renderer, scene, camera) => {
    const mode = context();
    if (mode === previous && performance.now() - last < 170) return;
    previous = mode;
    last = performance.now();
    if (mode === "home") return;
    const factor =
      renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
    eye.setFromMatrixPosition(camera.matrixWorld);
    scene.traverseVisible((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry;
      const levels = geo.odysseyLevels;
      if (!levels && geo !== small && geo !== sphere && !reduced.has(geo))
        return;
      if (!levels && !original.has(o)) original.set(o, geo);
      const base = levels?.near ?? original.get(o);
      if (mode === "close") {
        o.geometry = base;
        return;
      }
      const scale = o.matrixWorld.getMaxScaleOnAxis();
      let pixels = 0;
      if (o.isInstancedMesh) {
        const sizes = o.userData.radii;
        if (!sizes) return;
        const matrices = o.instanceMatrix.array;
        for (let i = 0; i < o.count; i++) {
          if (levels)
            center
              .copy(base.boundingSphere.center)
              .applyMatrix4(matrix.fromArray(matrices, 16 * i))
              .applyMatrix4(o.matrixWorld);
          else
            center.fromArray(matrices, 16 * i + 12).applyMatrix4(o.matrixWorld);
          const distance = center.distanceTo(eye);
          pixels = Math.max(
            pixels,
            (factor * scale * sizes[i]) / Math.max(0.01, distance),
          );
          if (pixels > (levels ? 41 : 25)) break;
        }
      } else {
        if (levels)
          center.copy(base.boundingSphere.center).applyMatrix4(o.matrixWorld);
        else center.setFromMatrixPosition(o.matrixWorld);
        pixels =
          (factor * scale * (levels ? base.boundingSphere.radius : 1)) /
          Math.max(0.01, center.distanceTo(eye));
      }
      o.geometry = levels
        ? pixels < (geo === levels.far ? 41 : 34)
          ? levels.far
          : base
        : levelFor(pixels, base);
    });
  };
}
