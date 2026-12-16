import { clamp, ease } from "./motion.js?v=d390ac36feec";
// Gates live above the islands. Pass through the circular opening from either
// side. Segment intersection keeps a fast pilot from skipping the trigger.
export const hoops = [
  [0, 12, -10],
  [2, 17, -29],
  [26, 18, -23],
  [44, 15, 0],
  [22, 14, 24],
  [-4, 18, 30],
  [-30, 16, 19],
  [-46, 14, 0],
  [-24, 16, -24],
].map(([x, y, z], i, a) => {
  const [x0, , z0] = i ? a[i - 1] : [0, 0, 5];
  const angle = Math.atan2(x - x0, z - z0);
  return { x, y, z, angle, nx: Math.sin(angle), nz: Math.cos(angle) };
});
export function crossed(a, b, g) {
  const depth = (p) => (p.x - g.x) * g.nx + (p.z - g.z) * g.nz;
  const d = depth(a),
    e = depth(b);
  if (d * e > 0 || d === e || !d) return false;
  const f = d / (d - e);
  const x = a.x + (b.x - a.x) * f - g.x,
    y = a.y + (b.y - a.y) * f - g.y,
    z = a.z + (b.z - a.z) * f - g.z;
  return x * x + y * y + z * z < 2.66 ** 2;
}
export function roll(m, side, altitude) {
  if (m.rollTime || m.rollCool > 0 || altitude < 3) return false;
  m.rollTime = 0.69;
  m.rollCool = 1.6;
  m.rollSide = side < 0 ? -1 : 1;
  return true;
}
export function bank(m, input, dt) {
  m.rollTime = Math.max(0, m.rollTime - dt);
  m.rollCool = Math.max(0, m.rollCool - dt);
  m.turn = ease(m.turn, clamp(input, -1, 1) * 1.95, 6.1, dt);
  return m.turn * dt;
}
export function bearing(p, g, yaw) {
  const turn = Math.atan2(g.x - p.x, p.z - g.z) + yaw;
  const h = g.y - p.y;
  return (
    ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
      ((Math.round((turn * 4) / Math.PI) % 8) + 8) % 8
    ] +
    " " +
    Math.round(Math.hypot(g.x - p.x, g.z - p.z)) +
    " m" +
    (Math.abs(h) > 1.65
      ? (h > 0 ? " · Climb " : " · Dive ") + Math.round(Math.abs(h)) + " m"
      : "")
  );
}
