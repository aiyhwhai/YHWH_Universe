import { extent, avoidBody } from "./space.js?v=44c72b99e580";
// Inputs are normalized axes. Speeds are in world units per second.
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// Radial shaping keeps diagonal and straight movement equally responsive.
export function stickAxes(x, z, radius, dead = 0.115) {
  const d = Math.hypot(x, z);
  if (!(radius > 0) || d <= radius * dead) return [0, 0];
  const n = clamp((d / radius - dead) / (1 - dead), 0, 1);
  const gain = (n * (0.72 + 0.28 * n)) / d;
  return [x * gain, z * gain];
}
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
// Macaron Run timing cue. Standing on platform i, "GO" means the gap to the
// next platform will be near its narrowest by the time a jump lands.
export function hopCue(i, t, flight = 0.4) {
  const next = pads[i + 1];
  if (!pads[i] || !next || (!next.drift && !pads[i].drift)) return "";
  const gap = (s) => Math.abs(padX(i + 1, s) - padX(i, s));
  let lo = Infinity,
    hi = 0;
  const period = (2 * Math.PI) / 1.6;
  for (let k = 0; k < 32; k++) {
    const g = gap((k / 32) * period);
    lo = Math.min(lo, g);
    hi = Math.max(hi, g);
  }
  return gap(t + flight) - lo <= 0.4 * (hi - lo) ? "GO" : "WAIT";
}
// Ring Rally line-up arrow toward ring n: a dot when lined up.
export function ringCue(p, n) {
  const g = slalom[n];
  if (!g) return "";
  const dx = g.x - p.x,
    dy = g.y - p.y;
  if (Math.hypot(dx, dy) < 1.2) return "●";
  const k = Math.round((Math.atan2(dx, dy) * 4) / Math.PI);
  return ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][(k + 8) % 8];
}
// Seconds the player trails Party Sheep (negative when ahead).
export const rivalGap = (z, seconds) => (z - (19 - 9.17 * seconds)) / 9.17;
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
    rollTime: 0,
    rollCool: 0,
    turn: 0,
    cruise: false,
    wide: false,
    brake: false,
    bank: 0,
    impact: 0,
    packReady: true,
    flare: 0,
    dive: 0,
    ignited: false,
  };
}
// The last step has the same coyote window as a jump. Below the lip, preserve
// momentum, tumble once and ramp into the ordinary flight controller.
export function rescue(m, p, dt, surface = 0) {
  m.dive += dt;
  const ignition = !m.ignited && (p.y < surface - 1.82 || m.dive >= 0.45);
  if (ignition) m.ignited = true;
  const before = m.vy;
  m.vy = clamp(m.vy + (m.ignited ? 36 : -20) * dt, -10, 10);
  p.y += dt * (before + m.vy) * 0.5;
  p.x += dt * m.vx;
  p.z += dt * m.vz;
  m.thrust = m.ignited ? 2 : 0;
  const f = clamp(m.dive / 0.72, 0, 1);
  const flip = -Math.PI * 2 * f * f * (3 - 2 * f);
  return {
    ignition,
    flip,
    clear: f === 1 && m.ignited && p.y > surface + 0.43,
  };
}
export function groundMove(m, p, dt, input, canWalk, course = false) {
  const { x, z, fast, held } = input;
  const mag = Math.hypot(x, z),
    speed = ((fast ? 8.6 : 6.25) * (input.pace || 1)) / Math.max(1, mag);
  if (m.ground) m.grace = 0.115;
  const jump = m.buffer > 0 && m.grace > 0;
  m.flare = Math.max(0, m.flare - dt);
  const pulse =
    !!input.jet &&
    !course &&
    m.packReady &&
    !m.ground &&
    !jump &&
    m.buffer > 0 &&
    p.y > (input.surface ?? 0) + 0.24;
  if (pulse) {
    m.packReady = false;
    m.flare = 0.34;
    m.vy = clamp(m.vy * 0.24 + 7.85, 7.2, 9.3);
    m.spring = true;
    m.buffer = m.grace = 0;
  }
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
  const nx = p.x + m.vx * dt,
    nz = p.z + m.vz * dt;
  if (canWalk(nx, nz)) {
    p.x = nx;
    p.z = nz;
  } else slide(m, p, dt, canWalk, input.obstacles || []);
  m.steps += Math.hypot(m.vx, m.vz) * dt * 2.39;
  if (!held && m.vy > 4.6 && !m.spring) m.vy = Math.max(4.6, m.vy - 32 * dt);
  m.impact = ease(m.impact, 0, 13, dt);
  const wasGround = m.ground;
  m.vy -= 20 * dt;
  const previous = p.y;
  p.y += (m.vy + (course ? 0 : 10 * dt)) * dt;
  let floor = course ? -Infinity : (input.surface ?? 0),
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
  if (!course && input.support && !input.support(p.x, p.z)) {
    if (p.y < floor - 0.166 && m.vy < 0) {
      m.dive = 0.001;
      m.ignited = false;
      m.grace = m.buffer = m.flare = 0;
      m.packReady = false;
    }
    floor = -Infinity;
  }
  m.ground = p.y <= floor && m.vy <= 0;
  if (m.ground) {
    if (!wasGround) m.impact = Math.min(1, -m.vy / 10);
    p.y = floor;
    m.vy = 0;
    m.spring = false;
    m.packReady = true;
    m.flare = 0;
  }
  return {
    jump,
    pulse,
    land: m.ground && !wasGround,
    index: m.ground ? index : -1,
  };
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
  const floor = target.y ?? 0;
  liftTo(m, p, dt, d > 0.32 ? target.clearance : floor, true);
  if (Math.abs(p.y - floor) < 0.045 && d < 0.06) {
    p.y = floor;
    m.vx = m.vz = m.vy = 0;
    return true;
  }
  return false;
}
export function flightMove(m, p, dt, input, racing) {
  const { x, z, lift, fast, angle = 0, floor = 4 } = input;
  m.cool = Math.max(0, m.cool - dt);
  m.dash = Math.max(0, m.dash - dt);
  m.brake = !!input.brake && !racing;
  if (m.brake) {
    m.dash = 0;
    m.cruise = false;
  }
  if (!m.brake && fast && !m.cool && (racing || Math.hypot(x, z) > 0.1)) {
    m.dash = 0.78 * (input.drive?.duration || 1);
    m.cool = input.recharge || 2.8;
  }
  const travel = input.space
    ? clamp((Math.hypot(p.x, p.z) - 54) / 60, 0, 1)
    : 0;
  const speed =
    (m.dash ? 22 * (input.drive?.surge || 1) : 11) *
    (input.pace || 1) *
    (1 + travel * 0.87);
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
    // Spend some of the dive speed on forward travel, bleed it on climb.
    const scale =
      (speed + (m.cruise ? 3.5 : 0) - clamp(m.vy * 0.35, -3, 2.4)) /
      Math.max(1, Math.hypot(x, z));
    const rollBurst = m.rollTime
      ? Math.sin((m.rollTime / 0.69) * Math.PI) * m.rollSide * 10
      : 0;
    const dx =
      (m.brake
        ? 0
        : (x * Math.cos(angle) + z * Math.sin(angle)) * scale +
          Math.cos(angle) * rollBurst) - m.vx;
    const dz =
      (m.brake
        ? 0
        : (z * Math.cos(angle) - x * Math.sin(angle)) * scale -
          Math.sin(angle) * rollBurst) - m.vz;
    const accel = m.brake
      ? 72 * (input.drive?.stopping || 1)
      : (m.rollTime ? 56 : m.dash ? 49 : 32) * (input.drive?.thrust || 1);
    const factor = Math.min(
      1 - Math.exp(-(m.brake ? 16 : 6.7 * (input.drive?.handling || 1)) * dt),
      (dt * accel) / Math.max(0.001, Math.hypot(dx, dz)),
    );
    m.vx += dx * factor;
    m.vz += dz * factor;
    if (m.lifting && !lift)
      m.altitude = clamp(p.y + m.vy * 0.08, 4, input.space ? 145 : 30);
    m.lifting = lift;
    m.altitude = clamp(
      m.altitude + lift * dt * (p.y > 24 ? 12 : 8),
      4,
      input.space ? 145 : 30,
    );
    liftTo(m, p, dt, Math.max(floor, m.altitude), false);
    const sideways =
      ((dx * Math.cos(angle) - dz * Math.sin(angle)) * factor) /
      Math.max(0.001, dt);
    m.bank = ease(
      m.bank,
      clamp(sideways / 48 + 0.19 * m.turn, -0.84, 0.84),
      7,
      dt,
    );
    m.thrust += Math.min(0.22, Math.hypot(dx, dz) * factor * 0.38) * dt * 10;
  }
  const prev = p.z,
    oldX = p.x,
    oldY = p.y - m.vy * dt;
  const nextX = p.x + m.vx * dt,
    nextZ = p.z + m.vz * dt;
  p.x = input.space
    ? clamp(nextX, -extent, extent)
    : clamp(nextX, racing ? -8 : -64, racing ? 8 : 75);
  p.z = input.space
    ? clamp(nextZ, -extent, extent)
    : clamp(nextZ, racing ? -150 : -43, 43);
  if (nextX !== p.x) m.vx = 0;
  if (nextZ !== p.z) m.vz = 0;
  if (input.space) avoidBody(p, m, input.centers);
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

// Shorten the walking camera boom at the first silhouette along its ray.
// Low chairs and moving sheep stay below the lens.
export function boomRange(x, z, sx, sz, length, obstacles) {
  const horizontal = Math.hypot(sx, sz);
  if (horizontal < 0.01) return length;
  for (const [a, b, r] of obstacles) {
    if (r !== 0.22 && r < 1.24) continue;
    const u = a - x,
      v = b - z,
      along = (sx * u + sz * v) / horizontal;
    if (along < 0) continue;
    const side = (sz * u - sx * v) / horizontal,
      radius = r === 0.22 ? 1.26 : r + 0.33;
    if (Math.abs(side) >= radius) continue;
    const edge =
      (along - Math.sqrt(radius * radius - side * side)) / horizontal;
    length = Math.min(length, Math.max(1.7, edge - 0.32));
  }
  return length;
}

// Remove the inward velocity at round walls. The remaining tangent component
// lets the player round corners without gaining speed or passing through gaps.
function slide(m, p, dt, canWalk, obstacles) {
  for (const [x, z, r] of obstacles) {
    const dx = p.x - x,
      dz = p.z - z;
    if (Math.hypot(dx + m.vx * dt, dz + m.vz * dt) >= r + 0.42) continue;
    const dot = dx * m.vx + dz * m.vz;
    if (dot >= 0) continue;
    const f = dot / Math.max(0.00001, dx * dx + dz * dz);
    m.vx -= f * dx;
    m.vz -= f * dz;
  }
  if (canWalk(p.x + m.vx * dt, p.z + m.vz * dt)) {
    p.x += m.vx * dt;
    p.z += m.vz * dt;
  } else {
    if (canWalk(p.x + m.vx * dt, p.z)) p.x += m.vx * dt;
    else m.vx = 0;
    if (canWalk(p.x, p.z + m.vz * dt)) p.z += m.vz * dt;
    else m.vz = 0;
  }
}
