// Moonpool snooker table: deterministic ball physics on a full-size table.
//
// Shared verbatim with the Live Flock worker, which settles online strokes, so
// this module has no imports and every result is plain JSON. The same stroke
// on the same balls always ends in the same place.
//
// Units are millimetres and seconds, in the frame snooker.js uses: `x` runs
// from the baulk cushion (0) to the top cushion (LENGTH) and `y` runs across
// the table, growing to the right as seen from the baulk end. Lines are the
// cushion noses, so a ball centre stays at least RADIUS from them.
//
// Each ball carries a velocity and a spin. A struck ball slides on the cloth
// until friction turns the slide into natural roll, which is what makes stun,
// screw and follow work. Side spin bends the angle off a cushion. Cushions end
// in angled jaws, so a ball can rattle in a pocket and stay out.

export const LENGTH = 3569,
  WIDTH = 1778,
  RADIUS = 26.25;
// The corner cushions stop CORNER mm from the corner along each rail and the
// middle cushions MIDDLE mm either side of the centre line. The jaws behind
// them are JAW mm long.
export const CORNER = 72,
  MIDDLE = 56,
  JAW = 72;
export const BALLS = 22;
// Fastest cue ball speed at full power, in mm/s.
export const TOP_SPEED = 6000;

const R = RADIUS,
  G = 9810,
  // Sliding, rolling and spinning friction between ball and cloth.
  SLIDE = 0.18,
  ROLL = 0.016,
  TWIST = 0.012,
  // Restitution between balls and off a cushion.
  BOUNCE = 0.95,
  CUSHION = 0.8,
  // How much side spin a cushion turns into sideways speed.
  GRIP = 0.21,
  REST = 1.5,
  LIMIT = 40;
const S2 = Math.SQRT1_2;
const tidy = (n) => Math.round(n * 1000) / 1000;

/** Pocket centres in the order 0 baulk left, 1 left middle, 2 top left, 3 baulk right, 4 right middle, 5 top right. */
export const POCKETS = [
  [0, 0],
  [LENGTH / 2, 0],
  [LENGTH, 0],
  [0, WIDTH],
  [LENGTH / 2, WIDTH],
  [LENGTH, WIDTH],
];
export const pocketName = (k) =>
  [
    "baulk left",
    "left middle",
    "top left",
    "baulk right",
    "right middle",
    "top right",
  ][k] ?? "";

// Cushion noses and jaws as line segments [x1, y1, x2, y2].
function cushions() {
  const L = LENGTH,
    W = WIDTH,
    H = L / 2,
    c = CORNER,
    m = MIDDLE,
    j = JAW * S2,
    out = [];
  for (const y of [0, W]) {
    const s = y ? 1 : -1;
    out.push([c, y, H - m, y], [H + m, y, L - c, y]);
    // Corner jaws run out at 45 degrees, middle jaws straight back.
    out.push([c, y, c - j, y + s * j], [L - c, y, L - c + j, y + s * j]);
    out.push([H - m, y, H - m, y + s * JAW], [H + m, y, H + m, y + s * JAW]);
  }
  for (const x of [0, L]) {
    const s = x ? 1 : -1;
    out.push([x, c, x, W - c]);
    out.push([x, c, x + s * j, c - j], [x, W - c, x + s * j, W - c + j]);
  }
  return out;
}
export const SEGMENTS = cushions();

// The pocket a ball centre at (x, y) has dropped into, or -1.
function dropped(x, y) {
  const L = LENGTH,
    W = WIDTH,
    deep = CORNER * 0.5;
  if (x + y < deep) return 0;
  if (L - x + y < deep) return 2;
  if (x + W - y < deep) return 3;
  if (L - x + W - y < deep) return 5;
  if (y < -R * 0.5) return x < L / 2 ? (x < L / 4 ? 0 : 1) : x > L * 0.75 ? 2 : 1;
  if (y > W + R * 0.5)
    return x < L / 2 ? (x < L / 4 ? 3 : 4) : x > L * 0.75 ? 5 : 4;
  if (x < -R) return y < W / 2 ? 0 : 3;
  if (x > L + R) return y < W / 2 ? 2 : 5;
  return -1;
}

/** Ball speed in mm/s for a power between 0 and 1. */
export const speedOf = (power) => TOP_SPEED * power;

/**
 * Check a stroke. Returns a clean copy or null.
 *
 * angle  direction of the cue in radians, 0 points at the top cushion
 * power  0.02 to 1
 * side   -1 (left) to 1 (right) side spin
 * top    -1 (screw) to 1 (top spin); 0 strikes the centre of the cue ball
 */
export function cleanStroke(stroke) {
  if (!stroke || typeof stroke !== "object") return null;
  const { angle, power, side = 0, top = 0 } = stroke;
  if (
    ![angle, power, side, top].every(Number.isFinite) ||
    Math.abs(angle) > 7 ||
    power < 0.02 ||
    power > 1 ||
    Math.abs(side) > 1 ||
    Math.abs(top) > 1 ||
    // A tip further than half a radius from the centre miscues.
    side * side + top * top > 1.0001
  )
    return null;
  return { angle, power, side, top };
}

/**
 * Play a stroke. `balls` is the snooker.js array of [x, y] or null, with the
 * cue ball at index 0. Returns where everything stopped and what happened:
 *
 * firstHit     id of the first ball the cue ball struck, an array when it
 *              struck two at once, or null
 * potted       ids in the order they dropped, with `pockets` for each
 * positions    { id: [x, y] } for every ball left on the table
 * infractions  ["moved-touching-ball"] when the cue ball pushed a ball it was
 *              touching
 * events       contacts in time order: [t, kind, a, b, speed] where kind is
 *              "ball", "cushion" or "pot" (b is the pocket for a pot)
 * frames       with `record`, positions every 1/30 s for the replay
 * duration     seconds until the last ball stopped
 */
export function strike(balls, stroke, record = false) {
  const shot = cleanStroke(stroke);
  if (!shot || !Array.isArray(balls) || !balls[0]) return null;
  const n = balls.length,
    px = new Float64Array(n),
    py = new Float64Array(n),
    vx = new Float64Array(n),
    vy = new Float64Array(n),
    wx = new Float64Array(n),
    wy = new Float64Array(n),
    wz = new Float64Array(n),
    live = new Uint8Array(n),
    moving = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const p = balls[i];
    if (!p) continue;
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
    px[i] = p[0];
    py[i] = p[1];
    live[i] = 1;
  }
  const dx = Math.cos(shot.angle),
    dy = Math.sin(shot.angle),
    speed = speedOf(shot.power),
    infractions = [];
  // A push stroke: the cue ball starts against a ball and is struck into it.
  for (let i = 1; i < n; i++) {
    if (!live[i]) continue;
    const ox = px[i] - px[0],
      oy = py[i] - py[0];
    if (ox * ox + oy * oy <= (2 * R + 0.05) ** 2 && ox * dx + oy * dy > 0) {
      infractions.push({ code: "moved-touching-ball", ball: i });
      break;
    }
  }
  vx[0] = speed * dx;
  vy[0] = speed * dy;
  // Tip offset is half a radius at most. An offset of 0.4 R gives natural roll.
  const roll = (2.5 * speed * 0.5 * shot.top) / R;
  wx[0] = -dy * roll;
  wy[0] = dx * roll;
  wz[0] = (-2.5 * speed * 0.5 * shot.side) / R;
  moving[0] = 1;

  const potted = [],
    pockets = [],
    events = [],
    frames = [];
  let first = null,
    t = 0,
    nextFrame = 0;
  const note = (kind, a, b, v) => {
    if (events.length < 400) events.push([tidy(t), kind, a, b, Math.round(v)]);
  };
  const capture = () => {
    const f = new Array(n * 2);
    for (let i = 0; i < n; i++) {
      f[2 * i] = live[i] ? Math.round(px[i] * 10) / 10 : null;
      f[2 * i + 1] = live[i] ? Math.round(py[i] * 10) / 10 : null;
    }
    frames.push(f);
  };
  if (record) capture();

  while (t < LIMIT) {
    let fastest = 0,
      any = false;
    for (let i = 0; i < n; i++)
      if (moving[i]) {
        any = true;
        const s = vx[i] * vx[i] + vy[i] * vy[i];
        if (s > fastest) fastest = s;
      }
    if (!any) break;
    fastest = Math.sqrt(fastest);
    // Small enough steps that no ball moves more than a quarter radius.
    const dt = Math.min(0.005, Math.max(0.0004, (R * 0.25) / (fastest || 1)));
    t += dt;

    // Cloth friction and movement.
    for (let i = 0; i < n; i++) {
      if (!moving[i]) continue;
      let ux = vx[i] - R * wy[i],
        uy = vy[i] + R * wx[i];
      const slip = Math.sqrt(ux * ux + uy * uy);
      if (slip > 0.5) {
        const fall = 3.5 * SLIDE * G * dt;
        const k = slip <= fall ? slip / (3.5 * SLIDE * G) : dt;
        ux /= slip;
        uy /= slip;
        vx[i] -= SLIDE * G * ux * k;
        vy[i] -= SLIDE * G * uy * k;
        if (slip <= fall) {
          wx[i] = -vy[i] / R;
          wy[i] = vx[i] / R;
        } else {
          wx[i] -= ((2.5 * SLIDE * G * uy) / R) * dt;
          wy[i] += ((2.5 * SLIDE * G * ux) / R) * dt;
        }
      } else {
        const v = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]),
          fall = ROLL * G * dt;
        const k = v <= fall ? 0 : (v - fall) / v;
        vx[i] *= k;
        vy[i] *= k;
        wx[i] = -vy[i] / R;
        wy[i] = vx[i] / R;
      }
      const twist = ((5 * TWIST * G) / (2 * R)) * dt;
      wz[i] =
        Math.abs(wz[i]) <= twist ? 0 : wz[i] - (wz[i] > 0 ? twist : -twist);
      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;
      const still =
        vx[i] * vx[i] + vy[i] * vy[i] < REST * REST &&
        (vx[i] - R * wy[i]) ** 2 + (vy[i] + R * wx[i]) ** 2 < REST * REST;
      if (still) {
        vx[i] = vy[i] = wx[i] = wy[i] = wz[i] = 0;
        moving[i] = 0;
      }
    }

    // Ball to ball. Equal masses: the normal part of the closing speed moves
    // across and each ball keeps its own spin.
    const struck = [];
    for (let i = 0; i < n; i++) {
      if (!live[i]) continue;
      for (let j = i + 1; j < n; j++) {
        if (!live[j] || !(moving[i] || moving[j])) continue;
        const x = px[j] - px[i],
          y = py[j] - py[i],
          d2 = x * x + y * y;
        if (d2 >= 4 * R * R || !d2) continue;
        const d = Math.sqrt(d2),
          nx = x / d,
          ny = y / d,
          push = (2 * R - d) * 0.5;
        px[i] -= nx * push;
        py[i] -= ny * push;
        px[j] += nx * push;
        py[j] += ny * push;
        const closing = (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny;
        if (closing <= 0) continue;
        const f = closing * (1 + BOUNCE) * 0.5;
        vx[i] -= nx * f;
        vy[i] -= ny * f;
        vx[j] += nx * f;
        vy[j] += ny * f;
        moving[i] = moving[j] = 1;
        if (i === 0 && first === null) struck.push(j);
        note("ball", i, j, closing);
      }
    }
    if (struck.length) first = struck.length === 1 ? struck[0] : struck;

    // Cushions and jaws.
    for (let i = 0; i < n; i++) {
      if (!moving[i]) continue;
      const x = px[i],
        y = py[i];
      if (x > R + 1 && x < LENGTH - R - 1 && y > R + 1 && y < WIDTH - R - 1)
        continue;
      for (const [x1, y1, x2, y2] of SEGMENTS) {
        const sx = x2 - x1,
          sy = y2 - y1,
          along = Math.max(
            0,
            Math.min(
              1,
              ((px[i] - x1) * sx + (py[i] - y1) * sy) / (sx * sx + sy * sy),
            ),
          ),
          cx = px[i] - (x1 + sx * along),
          cy = py[i] - (y1 + sy * along),
          d2 = cx * cx + cy * cy;
        if (d2 >= R * R || !d2) continue;
        const d = Math.sqrt(d2),
          nx = cx / d,
          ny = cy / d;
        px[i] += nx * (R - d);
        py[i] += ny * (R - d);
        const vn = vx[i] * nx + vy[i] * ny;
        if (vn >= 0) continue;
        // Tangent along the cushion, and spin about the axes that roll the
        // ball along the normal (a) and along the cushion (b).
        const tx = -ny,
          ty = nx,
          vt = vx[i] * tx + vy[i] * ty,
          a = -wx[i] * ny + wy[i] * nx,
          b = -wx[i] * ty + wy[i] * tx;
        // Side spin grips the rubber and pushes the ball along the cushion.
        const english = Math.max(-1, Math.min(1, (R * wz[i]) / (-vn + 1)));
        const along2 = vt + GRIP * english * -vn * 1.0;
        const out = -vn * CUSHION;
        vx[i] = nx * out + tx * along2;
        vy[i] = ny * out + ty * along2;
        wz[i] *= 0.55;
        const a2 = a * 0.45;
        wx[i] = -(ny * a2 + ty * b);
        wy[i] = nx * a2 + tx * b;
        note("cushion", i, -1, -vn);
      }
    }

    // Pockets.
    for (let i = 0; i < n; i++) {
      if (!live[i] || !moving[i]) continue;
      const k = dropped(px[i], py[i]);
      if (k < 0) continue;
      live[i] = moving[i] = 0;
      potted.push(i);
      pockets.push(k);
      note("pot", i, k, Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]));
    }

    if (record && t >= nextFrame) {
      capture();
      nextFrame += 1 / 30;
    }
  }
  if (record) capture();

  const positions = {};
  for (let i = 0; i < n; i++)
    if (live[i]) {
      const x = tidy(Math.min(LENGTH - R, Math.max(R, px[i]))),
        y = tidy(Math.min(WIDTH - R, Math.max(R, py[i])));
      if (!balls[i] || balls[i][0] !== x || balls[i][1] !== y)
        positions[i] = [x, y];
    }
  return {
    stroke: shot,
    firstHit: first,
    potted,
    pockets,
    positions,
    infractions,
    events,
    frames,
    duration: tidy(t),
  };
}

/** Where every ball is after `strike`, as a snooker.js balls array. */
export function restingBalls(balls, result) {
  const out = balls.map((p) => p && [...p]);
  for (const id of result.potted) out[id] = null;
  for (const [id, p] of Object.entries(result.positions)) out[id] = [...p];
  return out;
}

/**
 * The first thing the cue ball meets along `angle`: the ball it strikes and
 * where (the ghost ball), with the object ball's line and the cue ball's
 * tangent line, or the cushion it reaches first. For the aiming guide.
 */
export function aimPath(balls, angle, from = balls[0]) {
  const [x, y] = from,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  let distance = Infinity,
    hit = 0;
  for (let i = 1; i < balls.length; i++) {
    const p = balls[i];
    if (!p) continue;
    const ox = p[0] - x,
      oy = p[1] - y,
      along = ox * dx + oy * dy,
      off = (ox * dy - oy * dx) ** 2,
      reach = 4 * R * R - off;
    if (reach < 0 || along <= 0) continue;
    const d = Math.max(0, along - Math.sqrt(reach));
    if (d < distance) {
      distance = d;
      hit = i;
    }
  }
  const wall = Math.min(
    dx > 0 ? (LENGTH - R - x) / dx : dx < 0 ? (R - x) / dx : Infinity,
    dy > 0 ? (WIDTH - R - y) / dy : dy < 0 ? (R - y) / dy : Infinity,
  );
  if (!hit || wall < distance) {
    const gx = x + dx * wall,
      gy = y + dy * wall;
    return { hit: 0, ghost: [gx, gy], distance: wall, cushion: true };
  }
  const gx = x + dx * distance,
    gy = y + dy * distance,
    [bx, by] = balls[hit];
  let ox = bx - gx,
    oy = by - gy;
  const len = Math.sqrt(ox * ox + oy * oy) || 1;
  ox /= len;
  oy /= len;
  // A stunned cue ball leaves along the tangent line, on the side it was aimed.
  const along = dx * ox + dy * oy;
  let tx = dx - along * ox,
    ty = dy - along * oy;
  const spread = Math.sqrt(tx * tx + ty * ty);
  if (spread > 1e-9) {
    tx /= spread;
    ty /= spread;
  } else tx = ty = 0;
  return {
    hit,
    ghost: [gx, gy],
    distance,
    object: [ox, oy],
    tangent: [tx, ty],
    cut: Math.acos(Math.max(-1, Math.min(1, dx * ox + dy * oy))),
  };
}
