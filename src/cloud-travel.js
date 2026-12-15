// This island shares the open-world coordinates and multiplayer altitude.
// Its surface is independent of the bridges and islands at sea level.
export const cloud = { x: 36, y: 68, z: -76, name: "Cloudspire", side: 90 };
export const cloudPad = {
  x: cloud.x,
  y: cloud.y,
  z: cloud.z + 6.6,
  pitch: 0.115,
  name: cloud.name,
};
export const altitudeDistance = (x, z) => Math.hypot(x - cloud.x, z - cloud.z);
export const byCloud = (p) =>
  Math.abs(p.y - cloud.y) < 13 && altitudeDistance(p.x, p.z) < 17;
export const colonnade = Array.from({ length: 12 }, (_, i) => {
  const a = Math.PI * (0.28 + (1.44 * i) / 11);
  return [Math.sin(a) * 13, Math.cos(a) * 13];
});
export function cloudWalk(x, z) {
  const u = x - cloud.x,
    v = z - cloud.z;
  return (
    Math.hypot(u, v) < 14.6 &&
    Math.hypot(u, v + 1) > 3.19 &&
    !colonnade.some(([a, b]) => Math.hypot(u - a, v - b) < 1.17)
  );
}
// Resolve the flight envelope without allowing a boost through the underside.
export function respectCloud(p, m, before) {
  const d = altitudeDistance(p.x, p.z);
  if (d >= 16 || p.y >= cloud.y + 1.4 || p.y <= cloud.y - 5.8) return;
  if (before.y >= cloud.y) {
    p.y = Math.max(p.y, Math.min(before.y, cloud.y + 1.4));
    m.vy = Math.max(0, m.vy);
  } else if (before.y <= cloud.y - 5.8) {
    p.y = cloud.y - 5.8;
    m.vy = Math.min(0, m.vy);
    m.altitude = Math.min(p.y, m.altitude);
  } else {
    const nx = (p.x - cloud.x) / (d || 1),
      nz = (p.z - cloud.z) / (d || 1);
    const v = Math.min(0, nx * m.vx + nz * m.vz);
    p.x = cloud.x + nx * 16.02;
    p.z = cloud.z + nz * 16.02;
    m.vx -= nx * v;
    m.vz -= nz * v;
  }
}
export function approachCloud(p) {
  return p.y >= cloud.y - 2 && altitudeDistance(p.x, p.z) < 20;
}
