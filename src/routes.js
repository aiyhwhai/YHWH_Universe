import { T, group, ring, star, ball, batch, gold } from "./models.js?v=d9f1f303d1fb";
export const routes = {
  mail: {
    name: "Sky Mail",
    limit: 48,
    points: [
      [-23, 2, 15],
      [-23, -25, 15],
      [23, -25, 15],
      [0, 25, 15],
    ],
  },
  dash: {
    name: "Comet Chase",
    limit: 40,
    points: [
      [0, -21, 16],
      [22, -23, 19],
      [24, 0, 14],
      [20, 25, 16],
      [-20, 25, 19],
      [-24, 0, 15],
      [0, 0, 18],
    ],
  },
};
export function beacon(scene) {
  const g = group(scene);
  for (let i = 0; i < 3; i++)
    ring(
      g,
      i === 1 ? "!#ff5fa8" : "!#fff69c",
      0,
      0,
      0,
      2.38,
      0.058,
    ).rotation.y = (i * Math.PI) / 3;
  star(g, 0, 0, 0, 1.04);
  for (let j = 1; j <= 9; j++) ball(g, gold, 0, -2.36 - j * 0.95, 0, 0.108);
  batch(g);
  return g;
}
export function direction(p, [x, z, y]) {
  const bearing = Math.round((Math.atan2(x - p.x, p.z - z) * 4) / Math.PI);
  const height = Math.abs(p.y - y) > 1.8 ? (p.y < y ? " UP" : " DN") : "";
  return (
    ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][(bearing + 8) % 8] +
    " " +
    Math.round(Math.hypot(p.x - x, p.z - z)) +
    "m" +
    height
  );
}

// Arrow relative to the camera heading, for the HUD. The camera yaw `angle`
// maps forward to (-sin a, -cos a) and right to (cos a, -sin a).
export function steer(p, [x, z, y], angle) {
  const dx = x - p.x,
    dz = z - p.z;
  const ahead = -dx * Math.sin(angle) - dz * Math.cos(angle),
    right = dx * Math.cos(angle) - dz * Math.sin(angle);
  const k = Math.round((Math.atan2(right, ahead) * 4) / Math.PI);
  const height = Math.abs(p.y - y) > 1.8 ? (p.y < y ? " ▲" : " ▼") : "";
  return (
    ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][(k + 8) % 8] +
    " " +
    Math.round(Math.hypot(dx, dz)) +
    "m" +
    height
  );
}
// A chevron that floats over the pilot and points at the next beacon.
export function pointer(scene) {
  const g = group(scene);
  const tip = new T.Mesh(
    new T.ConeGeometry(0.28, 0.8, 4),
    new T.MeshBasicMaterial({ color: "#fff69c", depthTest: false }),
  );
  tip.rotation.x = Math.PI / 2;
  tip.renderOrder = 5;
  g.add(tip);
  g.visible = false;
  return g;
}
