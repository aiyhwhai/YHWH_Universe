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
export const gateHit = (p, g, bonus = 0) =>
  Math.hypot(p.x - g.x, p.y - g.y) <= 2.15 + bonus;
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
    thrust: 1,
    altitude: 6,
    impact: 0,
  };
}
export function groundMove(m, p, dt, input, canWalk, course = false) {
  const { x, z, fast, held } = input;
  const mag = Math.hypot(x, z),
    speed = ((fast ? 8.6 : 6.25) * (input.pace || 1)) / Math.max(1, mag);
  if (m.ground) m.grace = 0.115;
  const jump = m.buffer > 0 && m.grace > 0;
  if (jump) {
    m.vy = 8.4 + (input.jumpBonus || 0);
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
  m.impact = ease(m.impact, 0, 13, dt);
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
    if (!wasGround) m.impact = Math.min(1, -m.vy / 10);
    p.y = floor;
    m.vy = 0;
    m.spring = false;
  }
  return { jump, land: m.ground && !wasGround, index: m.ground ? index : -1 };
}
// The flight controller requests lift against gravity. The pack brakes before
// reaching a target height, with a limited rate of climb and a softer flare.
function liftTo(m, p, dt, target, landing) {
  const gravity = 20;
  const requested = clamp((target - p.y) * 3.2, landing ? -8 : -7.5, 10);
  const lift = clamp(gravity + 8 * (requested - m.vy), 0, 49);
  m.thrust = ease(m.thrust, lift / gravity, 13, dt);
  m.vy += (lift - gravity) * dt;
  p.y = Math.max(0, p.y + m.vy * dt);
}
export function approach(m, p, target, dt) {
  const dx = target.x - p.x,
    dz = target.z - p.z;
  const d = Math.hypot(dx, dz);
  const rate = Math.min(4, 14 / Math.max(0.01, d));
  m.vx = ease(m.vx, dx * rate, 10, dt);
  m.vz = ease(m.vz, dz * rate, 10, dt);
  p.x += m.vx * dt;
  p.z += m.vz * dt;
  liftTo(m, p, dt, d > 0.32 ? target.clearance : 0, true);
  if (p.y < 0.045 && d < 0.06) {
    p.y = 0;
    m.vx = m.vz = m.vy = 0;
    return true;
  }
  return false;
}
export function flightMove(m, p, dt, input, racing) {
  const { x, z, lift, fast, angle = 0, floor = 4 } = input;
  m.cool = Math.max(0, m.cool - dt);
  m.dash = Math.max(0, m.dash - dt);
  if (fast && !m.cool && (racing || Math.hypot(x, z) > 0.1)) {
    m.dash = 0.78;
    m.cool = input.recharge || 2.8;
  }
  const speed = (m.dash ? 22 : 11) * (input.pace || 1);
  if (racing) {
    m.vx = ease(m.vx, x * 8.6, 12, dt);
    m.vz = ease(m.vz, -(m.dash ? 14 : 8.4), 10, dt);
    const prevVy = m.vy;
    m.vy = ease(m.vy, clamp(-z + lift, -1, 1) * 7, 12, dt);
    m.thrust = ease(
      m.thrust,
      clamp(1 + (m.vy - prevVy) / (20 * dt), 0.3, 2),
      9,
      dt,
    );
    p.y = clamp(p.y + m.vy * dt, 12, 22);
  } else {
    const scale = speed / Math.max(1, Math.hypot(x, z));
    const dx = (x * Math.cos(angle) + z * Math.sin(angle)) * scale - m.vx;
    const dz = (z * Math.cos(angle) - x * Math.sin(angle)) * scale - m.vz;
    const accel = m.dash ? 49 : 35;
    const factor = Math.min(
      1 - Math.exp(-7 * dt),
      (dt * accel) / Math.max(0.001, Math.hypot(dx, dz)),
    );
    m.vx += dx * factor;
    m.vz += dz * factor;
    m.altitude = clamp(m.altitude + lift * dt * 8, floor, 25);
    liftTo(m, p, dt, m.altitude, false);
  }
  const prev = p.z,
    oldX = p.x,
    oldY = p.y - m.vy * dt;
  const nextX = p.x + m.vx * dt,
    nextZ = p.z + m.vz * dt;
  p.x = clamp(nextX, racing ? -8 : -64, racing ? 8 : 75);
  p.z = clamp(nextZ, racing ? -150 : -43, 43);
  if (nextX !== p.x) m.vx = 0;
  if (nextZ !== p.z) m.vz = 0;
  if (racing) {
    const gate = slalom[racing.next];
    if (gate && prev > gate.z && p.z <= gate.z) {
      const f = (prev - gate.z) / (prev - p.z);
      const hit = gateHit(
        { x: oldX + (p.x - oldX) * f, y: oldY + (p.y - oldY) * f },
        gate,
        input.aim,
      );
      racing.next++;
      if (hit) racing.score++;
      return hit ? "hit" : "miss";
    }
  }
}
