// Distances in metres, time in seconds. All pilots can fly all three routes.
// A flight record includes penalties. A replay samples the physical flight.
export const courses = [
  {
    name: "Marshmallow Mile",
    world: 11,
    art: "bonbon",
    hue: "#ff8fc8",
    band: "#a459db",
    accent: "#f8bfdb",
    sky: "#a684fe",
    className: "Rookie",
    goal: 7,
    par: 23.5,
    gates: [
      [0, 0],
      [1, 1],
      [4, 2],
      [5, 1],
      [3, -1],
      [-1, -1],
      [-4, 1],
      [-3, 3],
      [0, 2],
      [2, 0],
    ],
  },
  {
    name: "Aurora Narrows",
    world: 12,
    art: "sleet",
    hue: "#65fdff",
    band: "#208ff5",
    accent: "#52cedd",
    sky: "#6284d9",
    className: "Pro",
    goal: 10,
    par: 24,
    gates: [
      [0, 0],
      [-3, 2],
      [-5, 4],
      [-3, 1],
      [1, -1],
      [5, 0],
      [6, 3],
      [3, 4],
      [-2, 2],
      [-5, -1],
      [-3, -3],
      [1, -1],
      [3, 2],
    ],
  },
  {
    name: "Solar Tempest",
    world: 13,
    art: "flare",
    hue: "#ffb35a",
    band: "#ed4173",
    accent: "#fa7563",
    sky: "#be5979",
    className: "Ace",
    goal: 13,
    par: 25.5,
    gates: [
      [0, 0],
      [2, 2],
      [5, 4],
      [2, 2],
      [-2, -1],
      [-6, -2],
      [-4, 1],
      [1, 4],
      [5, 2],
      [2, -1],
      [-3, -3],
      [-6, 0],
      [-2, 3],
      [3, 2],
      [6, -1],
      [1, 0],
    ],
  },
];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const blend = (v, target, k, h) => v + (target - v) * (1 - Math.exp(-h * k));
const speed = [13, 15, 17];
const sampleRate = 10;
export function beginFlight(stage, skills = {}) {
  const c = courses[stage];
  const gates = c.gates.map(([x, y], i) => ({
    x,
    y,
    d: 32 + 31 * i,
    drift: i > 0 && i % 3 === 0 ? stage * 0.86 : 0,
  }));
  return {
    mode: "wing",
    stage,
    x: 0,
    y: 0,
    d: 0,
    vx: 0,
    vy: 0,
    speed: speed[stage],
    delay: 2.1,
    goal: c.goal,
    time: 0,
    penalty: 0,
    score: 0,
    combo: 0,
    longest: 0,
    perfect: 0,
    next: 0,
    flash: 0,
    charge: 1,
    burst: 0,
    stars: 0,
    ended: false,
    gates,
    reach:
      2.64 -
      0.24 * stage +
      clamp(((skills.Accuracy || 4) - 4) * 0.045, -0.1, 0.35),
    recover: clamp((skills.Boost || 5) * 0.009 + 0.083, 0.1, 0.24),
    pace: clamp(1 + 0.012 * ((skills.Speed || 5) - 5), 0.95, 1.12),
    trace: [0, 0, 0],
  };
}
export const gateX = (g, t) => g.x + g.drift * Math.sin(t * 1.6 + g.d * 0.1);
export function flyStep(
  s,
  h,
  { u = 0, v = 0, boost = false, brake = false } = {},
) {
  if (s.ended) return "finish";
  if (s.delay > 0) {
    s.delay = Math.max(0, s.delay - h);
    return;
  }
  s.time += h;
  s.flash = Math.max(0, s.flash - h);
  s.burst = Math.max(0, s.burst - h);
  const cruising = speed[s.stage] * s.pace;
  if (brake) s.burst = 0;
  else if (boost && !s.burst && s.charge >= 0.995) {
    s.charge = 0;
    s.burst = 1.05;
  }
  if (!s.burst) s.charge = Math.min(1, s.charge + h * s.recover);
  s.speed = blend(
    s.speed,
    cruising * (brake ? 0.62 : s.burst ? 1.62 : 1),
    4.4,
    h,
  );
  s.vx = blend(s.vx, clamp(u, -1, 1) * 9.4, 8.5, h);
  s.vy = blend(s.vy, clamp(v, -1, 1) * 7.4, 8.5, h);
  s.x = clamp(s.x + h * s.vx, -9, 9);
  s.y = clamp(s.y + h * s.vy, -6.8, 6.8);
  if (Math.abs(s.x) === 9) s.vx = 0;
  if (Math.abs(s.y) === 6.8) s.vy = 0;
  s.d += h * s.speed;
  if (s.trace.length / 3 <= s.time * sampleRate)
    s.trace.push(
      Math.round(s.d * 10),
      Math.round(s.x * 100),
      Math.round(s.y * 100),
    );
  const g = s.gates[s.next];
  if (s.d < g.d) return;
  const miss = Math.hypot(s.x - gateX(g, s.time), s.y - g.y);
  const cue = miss <= 1.12 ? "perfect" : miss < s.reach ? "hit" : "miss";
  s.last = cue;
  s.flash = 0.75;
  s.next++;
  if (cue === "miss") {
    s.combo = 0;
    s.penalty += 2;
  } else {
    s.score++;
    s.longest = Math.max(s.longest, ++s.combo);
    if (cue === "perfect") s.perfect++;
    s.charge = Math.min(1, s.charge + (cue === "perfect" ? 0.35 : 0.14));
  }
  if (s.next === s.gates.length) {
    s.ended = true;
    s.cleared = s.score >= s.goal;
    s.stars = !s.cleared
      ? 0
      : s.score < s.next
        ? 1
        : s.time + s.penalty <= courses[s.stage].par
          ? 3
          : 2;
    return "finish";
  }
  return cue;
}
export function ghostPosition(trace, t) {
  const index = Math.max(0, t) * sampleRate,
    i = Math.floor(index) * 3;
  if (i + 5 >= trace.length) return null;
  const v = (k) =>
    trace[i + k] + (trace[i + 3 + k] - trace[i + k]) * (index % 1);
  return { d: v(0) / 10, x: v(1) / 100, y: v(2) / 100 };
}
const key = (id) => "rsWing1-" + id;
export function replay(stage, record) {
  try {
    const { time, trace } = JSON.parse(localStorage.getItem(key(stage)));
    if (
      !record ||
      time !== record ||
      !Array.isArray(trace) ||
      trace.length % 3 ||
      trace.length > 2400 ||
      trace.length < 6
    )
      return;
    if (
      trace.every(
        (n, i) =>
          Number.isInteger(n) &&
          (i % 3 === 0 ? n >= 0 && n <= 5000 : Math.abs(n) <= 900),
      )
    )
      return trace;
  } catch {}
}
export function rememberFlight(stage, time, trace) {
  try {
    localStorage.setItem(key(stage), JSON.stringify({ time, trace }));
  } catch {}
}
export function flightResult(best, r) {
  const id = "wing" + r.stage;
  const pb = r.cleared && (!best[id] || r.seconds < best[id]);
  if (pb) best[id] = r.seconds;
  best["stars" + id] = Math.max(best["stars" + id] || 0, r.stars);
  return pb;
}
