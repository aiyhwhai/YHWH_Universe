// Inputs are normalized axes. Speeds are in world units per second.
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const slalom = [
  [0, 0],
  [-3, 1],
  [3, 2],
  [5, -2],
  [0, -3],
  [-5, 1],
  [-1, 3],
  [5, 0],
  [1, -3],
  [-4, 2],
].map(([x, y], i) => ({ x, y: 17 + y, z: 4 - i * 14 }));
export const pads = [
  [0, 20, 1.9, 0],
  [0, 16.3, 1.48, 0.5],
  [2, 13, 1.44, 0.95],
  [0, 9.5, 1.75, 1.25],
  [-2, 6, 1.48, 1.62],
  [0, 2.4, 1.45, 2],
  [2.4, -1, 1.46, 2.32],
  [0, -4.6, 2, 2.75],
].map(([x, z, r, y], i) => ({
  x,
  z,
  r,
  y: 15 + y,
  drift: i === 4 || i === 6 ? 0.87 : 0,
}));
export const padX = (i, t) => pads[i].x + pads[i].drift * Math.sin(t * 1.6);
export const gateHit = (p, g) => Math.hypot(p.x - g.x, p.y - g.y) <= 2.15;
export function fresh() {
  return {
    vx: 0,
    vz: 0,
    vy: 0,
    grace: 0.11,
    buffer: 0,
    ground: true,
    dash: 0,
    cool: 0,
    steps: 0,
  };
}
export function groundMove(m, p, dt, input, canWalk, course = false) {
  const { x, z, fast, held } = input;
  const mag = Math.hypot(x, z),
    speed = (fast ? 8.6 : 6.25) / Math.max(1, mag);
  if (m.ground) m.grace = 0.115;
  const jump = m.buffer > 0 && m.grace > 0;
  if (jump) {
    m.vy = 8.4;
    m.buffer = m.grace = 0;
    m.ground = false;
  }
  m.grace = Math.max(0, m.grace - dt);
  m.buffer = Math.max(0, m.buffer - dt);
  const k = m.ground ? (mag ? 16 : 24) : 10;
  m.vx = ease(m.vx, x * speed, k, dt);
  m.vz = ease(m.vz, z * speed, k, dt);
  if (canWalk(p.x + m.vx * dt, p.z)) p.x += m.vx * dt;
  else m.vx = 0;
  if (canWalk(p.x, p.z + m.vz * dt)) p.z += m.vz * dt;
  else m.vz = 0;
  m.steps += Math.hypot(m.vx, m.vz) * dt * 2.39;
  if (!held && m.vy > 4.6 && !m.spring) m.vy = Math.max(4.6, m.vy - 32 * dt);
  const wasGround = m.ground;
  m.vy -= 20 * dt;
  const previous = p.y;
  p.y += m.vy * dt;
  let floor = course ? -Infinity : 0,
    index = -1;
  if (course)
    for (let [i, pad] of pads.entries()) {
      if (
        previous >= pad.y - 0.001 &&
        Math.hypot(p.x - padX(i, course.time), p.z - pad.z) <= pad.r + 0.1
      ) {
        floor = pad.y;
        index = i;
        break;
      }
    }
  m.ground = p.y <= floor && m.vy <= 0;
  if (m.ground) {
    p.y = floor;
    m.vy = 0;
    m.spring = false;
  }
  return { jump, land: m.ground && !wasGround, index: m.ground ? index : -1 };
}
export function flightMove(m, p, dt, input, racing) {
  const { x, z, lift, fast, angle } = input;
  m.cool = Math.max(0, m.cool - dt);
  m.dash = Math.max(0, m.dash - dt);
  if (fast && !m.cool) {
    m.dash = 0.78;
    m.cool = 2.8;
  }
  const speed = m.dash ? 22 : 11;
  if (racing) {
    m.vx = ease(m.vx, x * 8.6, 12, dt);
    m.vz = -(m.dash ? 14 : 8.4);
    m.vy = ease(m.vy, clamp(-z + lift, -1, 1) * 7, 12, dt);
  } else {
    const scale = speed / Math.max(1, Math.hypot(x, z));
    m.vx = ease(
      m.vx,
      (x * Math.cos(angle) + z * Math.sin(angle)) * scale,
      6,
      dt,
    );
    m.vz = ease(
      m.vz,
      (z * Math.cos(angle) - x * Math.sin(angle)) * scale,
      6,
      dt,
    );
    m.vy = ease(m.vy, lift * 7.5, 7, dt);
  }
  const prev = p.z;
  p.x = clamp(p.x + m.vx * dt, racing ? -8 : -44, racing ? 8 : 44);
  p.z = clamp(p.z + m.vz * dt, racing ? -150 : -43, 43);
  p.y = clamp(p.y + m.vy * dt, racing ? 12 : 4, racing ? 22 : 25);
  if (racing) {
    const gate = slalom[racing.next];
    if (gate && prev > gate.z && p.z <= gate.z) {
      const hit = gateHit(p, gate);
      racing.next++;
      if (hit) racing.score++;
      return hit ? "hit" : "miss";
    }
  }
}
