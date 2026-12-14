import * as T from "../assets/three.module.min.js?v=f7cee3c75334";
// Shared unit spheres keep the same bounds, materials and animation at each detail level.
// Use the closest edge of a cluster and its largest member to protect nearby faces.
const tiny = new T.SphereGeometry(1, 7, 5),
  low = new T.SphereGeometry(1, 10, 7),
  mid = new T.SphereGeometry(1, 15, 11);
export const small = new T.SphereGeometry(1, 12, 9),
  sphere = new T.SphereGeometry(1, 22, 16);
const original = new WeakMap();
const reduced = new Set([tiny, low, mid]);
export function levelFor(pixels, base) {
  if (pixels < 4) return tiny;
  if (pixels < 11) return low;
  if (pixels < 25 && base === sphere) return mid;
  return base;
}
export function sceneryDetail(scene, context) {
  const eye = new T.Vector3(),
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
      if (geo !== small && geo !== sphere && !reduced.has(geo)) return;
      if (!original.has(o)) original.set(o, geo);
      const base = original.get(o);
      if (mode === "close") {
        o.geometry = base;
        return;
      }
      const scale = o.matrixWorld.getMaxScaleOnAxis();
      let edge = 0;
      if (o.isInstancedMesh) {
        if (!o.userData.unitRadius) return;
        if (!o.boundingSphere) o.computeBoundingSphere();
        center.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld);
        edge = o.boundingSphere.radius * scale;
      } else center.setFromMatrixPosition(o.matrixWorld);
      const distance = Math.max(0.01, center.distanceTo(eye) - edge);
      o.geometry = levelFor(
        (factor * scale * (o.userData.unitRadius || 1)) / distance,
        base,
      );
    });
  };
}
