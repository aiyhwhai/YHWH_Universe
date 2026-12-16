// Moonpool house rules. Shared verbatim with the server, which settles online shots.
export const BW = 1000,
  BH = 500,
  BR = 14;
export const holes = [
  [0, 0],
  [500, -5],
  [1000, 0],
  [0, 500],
  [500, 505],
  [1000, 500],
];
export const suit = (n) => (n === 8 || !n ? 0 : n < 8 ? 1 : 2);
export const team = (n) => ["Open", "Solids", "Stripes"][n];
const sq = (a, b) => a * a + b * b,
  tidy = (n) => Math.round(n * 1000) / 1000;
export function rack(first = 0) {
  const balls = Array(16);
  balls[0] = [236, 250];
  const order = [1, 10, 3, 6, 8, 12, 11, 7, 9, 4, 5, 14, 2, 13, 15];
  for (let i = 0, n = 0; i < 5; i++)
    for (let j = 0; j <= i; j++)
      balls[order[n++]] = [750 + i * 24.45, 250 + (j - i * 0.5) * 28.21];
  return {
    balls,
    turn: first,
    group: [0, 0],
    winner: null,
    n: 0,
    hand: false,
    note: "Break the rack",
    foul: false,
  };
}
export function targets(state) {
  const s = state.group[state.turn];
  const valid = state.balls.flatMap((p, n) =>
    p && suit(n) && (!s || s === suit(n)) ? [n] : [],
  );
  return valid.length ? valid : [8];
}
export function legalSpot(balls, x, y, except = 0) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= BR &&
    x <= BW - BR &&
    y >= BR &&
    y <= BH - BR &&
    !balls.some(
      (p, i) =>
        i !== except && p && sq(x - p[0], y - p[1]) < (BR * 2 + 0.01) ** 2,
    ) &&
    !holes.some(([u, v]) => sq(x - u, y - v) < 27 ** 2)
  );
}
function spot(balls, id, x) {
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 57; j++) {
      const u = x + (j % 2 ? -1 : 1) * Math.ceil(j / 2) * 15,
        v = 250 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 16;
      if (legalSpot(balls, u, v, id)) return [u, v];
    }
  throw Error("No spot");
}
export function cleanShot(state, shot) {
  if (!state || state.winner !== null || !shot) return null;
  const { angle, power, spin = 0, call = -1 } = shot;
  if (
    ![angle, power, spin].every(Number.isFinite) ||
    Math.abs(angle) > 7 ||
    power < 0.04 ||
    power > 1 ||
    Math.abs(spin) > 1 ||
    !Number.isInteger(call) ||
    call < -1 ||
    call > 5
  )
    return null;
  if (targets(state)[0] === 8 && call < 0) return null;
  const cue = state.hand ? shot.cue : state.balls[0];
  if (
    !Array.isArray(cue) ||
    cue.length !== 2 ||
    (state.hand && !legalSpot(state.balls, ...cue))
  )
    return null;
  return { angle, power, spin, call, cue: [...cue] };
}
// Contact prediction only shows the first obstruction. No omniscient shot scoring.
export function aimRay(balls, cue, angle) {
  const [x, y] = cue,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  let distance = Math.min(
      dx > 0 ? (BW - BR - x) / dx : dx < 0 ? (BR - x) / dx : Infinity,
      dy > 0 ? (BH - BR - y) / dy : dy < 0 ? (BR - y) / dy : Infinity,
    ),
    id = 0;
  for (let n = 1; n < balls.length; n++) {
    const p = balls[n];
    if (!p) continue;
    const u = p[0] - x,
      v = p[1] - y,
      d = u * dx + v * dy,
      h = 4 * BR * BR - (u * dy - v * dx) ** 2;
    if (h < 0 || d < 0) continue;
    const t = Math.max(0, d - Math.sqrt(h));
    if (t < distance) {
      distance = t;
      id = n;
    }
  }
  return { id, x: x + dx * distance, y: y + dy * distance, distance };
}
export function settle(state, balls, { first, rails, after, pots, call }) {
  const player = state.turn,
    other = 1 - player,
    breaking = state.n === 0;
  const allowed = targets(state),
    black = pots.find((p) => p.id === 8),
    scratch = !balls[0];
  const objects = pots.map((p) => p.id).filter((n) => suit(n));
  let reason = scratch
    ? "Scratch"
    : !first
      ? "No contact"
      : !allowed.includes(first)
        ? "Wrong ball first"
        : breaking && !objects.length && !black && rails < 4
          ? "Soft break"
          : !pots.length && !after
            ? "No rail after contact"
            : "";
  let group = state.group.slice(),
    winner = null;
  if (black) {
    if (breaking) balls[8] = spot(balls, 8, 750);
    else {
      if (allowed[0] !== 8) reason = "Early 8";
      else if (call !== black.hole) reason = "Wrong pocket";
      winner = reason ? other : player;
    }
  }
  if (!breaking && !reason && !group[player] && objects.length) {
    group[player] = suit(objects[0]);
    group[other] = 3 - group[player];
  }
  if (scratch) balls[0] = spot(balls, 0, 236);
  const keep =
    !reason &&
    (breaking
      ? objects.length > 0 || !!black
      : objects.some((n) => suit(n) === group[player]));
  const turn = keep ? player : other;
  return {
    balls,
    turn,
    group,
    winner,
    n: state.n + 1,
    hand: !!reason && winner === null,
    foul: !!reason,
    note:
      winner !== null
        ? reason || "Called 8"
        : reason
          ? reason + " · Ball in hand"
          : breaking && black
            ? "8 re-spotted"
            : keep
              ? "Keep shooting"
              : "Change of turn",
  };
}
export function simulate(state, input, animate = false) {
  const shot = cleanShot(state, input);
  if (!shot) return null;
  const { cue, angle, power, spin, call } = shot;
  const balls = state.balls.map((b) => b && b.slice());
  balls[0] = cue.slice();
  const speed = 160 + power * 1920,
    vel = balls.map(() => [0, 0]);
  vel[0] = [speed * Math.cos(angle), speed * Math.sin(angle)];
  let first = 0,
    after = false,
    step = 0,
    english = spin;
  const pots = [],
    rails = new Set(),
    frames = [];
  const capture = () => {
    if (animate) frames.push(balls.map((p) => p && p.slice()));
  };
  capture();
  // 200 fixed steps per second, equal masses with inelastic normal impulses.
  for (; step < 2000; step++) {
    let moving = false;
    for (let i = 0; i < 16; i++) {
      const p = balls[i],
        v = vel[i];
      if (!p) continue;
      const speed = Math.hypot(...v);
      if (speed < 1) {
        v[0] = v[1] = 0;
        continue;
      }
      moving = true;
      p[0] += v[0] * 0.005;
      p[1] += v[1] * 0.005;
      const decay = Math.max(0, 1 - ((173 + 0.205 * speed) * 0.005) / speed);
      v[0] *= decay;
      v[1] *= decay;
      const pocket = holes.findIndex(
        ([x, y]) => sq(p[0] - x, p[1] - y) < (x === 500 ? 26 : 29) ** 2,
      );
      if (pocket >= 0) {
        pots.push({ id: i, hole: pocket });
        balls[i] = null;
        continue;
      }
      for (let k = 0; k < 2; k++) {
        const hi = (k ? BH : BW) - BR;
        if (p[k] >= BR && p[k] <= hi) continue;
        const sign = p[k] < BR ? 1 : -1;
        p[k] = sign === 1 ? BR : hi;
        if (v[k] * sign >= 0) continue;
        v[k] *= -0.813;
        v[1 - k] *= 0.983;
        if (!i) {
          v[1 - k] += english * sign * (k ? -1 : 1) * Math.abs(v[k]) * 0.38;
          english *= 0.33;
        }
        if (first) after = true;
        if (i) rails.add(i);
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = balls[i];
      if (!a) continue;
      for (let j = i + 1; j < 16; j++) {
        const b = balls[j];
        if (!b) continue;
        const x = b[0] - a[0],
          y = b[1] - a[1],
          d2 = x * x + y * y;
        if (d2 >= 4 * BR * BR || !d2) continue;
        const d = Math.sqrt(d2),
          nx = x / d,
          ny = y / d,
          overlap = (2 * BR - d) * 0.50001;
        a[0] -= nx * overlap;
        a[1] -= ny * overlap;
        b[0] += nx * overlap;
        b[1] += ny * overlap;
        const va = vel[i],
          vb = vel[j],
          f = ((va[0] - vb[0]) * nx + (va[1] - vb[1]) * ny) * 0.979;
        if (f <= 0) continue;
        if (!i && !first) first = j;
        va[0] -= nx * f;
        va[1] -= ny * f;
        vb[0] += nx * f;
        vb[1] += ny * f;
      }
    }
    if (step % 4 === 3) capture();
    if (!moving) break;
  }
  for (const p of balls)
    if (p) {
      p[0] = tidy(Math.min(BW - BR, Math.max(BR, p[0])));
      p[1] = tidy(Math.min(BH - BR, Math.max(BR, p[1])));
    }
  const next = settle(state, balls, {
    first,
    rails: rails.size,
    after,
    pots,
    call,
  });
  if (next.hand && !legalSpot(next.balls, ...next.balls[0]))
    next.balls[0] = spot(next.balls, 0, 236);
  return {
    next,
    frames,
    duration: Math.min(10000, step * 5 + 140),
    pots,
    first,
  };
}
export function houseShot(s) {
  if (!s.n) return { angle: 0.006, power: 0.97 };
  const cue = s.balls[0],
    valid = targets(s);
  let best;
  for (const n of valid) {
    const [x, y] = s.balls[n];
    for (let k = 0; k < holes.length; k++) {
      const [u, v] = holes[k],
        a = Math.atan2(v - y, u - x);
      const tx = x - 2 * BR * Math.cos(a),
        ty = y - 2 * BR * Math.sin(a),
        angle = Math.atan2(ty - cue[1], tx - cue[0]);
      const path = aimRay(s.balls, cue, angle);
      if (path.id !== n || Math.cos(angle - a) < 0.29) continue;
      const score =
        (path.distance + Math.hypot(u - x, v - y)) / Math.cos(angle - a);
      if (!best || best.score > score) best = { score, angle, call: k };
    }
  }
  return {
    angle:
      (best?.angle ??
        Math.atan2(
          s.balls[valid[0]][1] - cue[1],
          s.balls[valid[0]][0] - cue[0],
        )) +
      0.009 * Math.sin(s.n * 71),
    power: best ? Math.min(0.86, 0.29 + best.score * 0.00026) : 0.65,
    call: best?.call ?? 0,
    cue: cue.slice(),
  };
}
