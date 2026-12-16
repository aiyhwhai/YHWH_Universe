// A heat shares a stage, seed and clock signal. The relay never awards
// inventory. Live scores are friendly comparisons between local simulations.
export const events = [
  "circuit",
  "surf",
  "snow",
  "wing",
  "comet",
  "bloom",
  "pulse",
  "mail",
  "dash",
  "race",
  "hop",
  "tennis",
  "catch",
];
const names = [
  "Rocket Circuit",
  "Sunbreak Surf",
  "Snowboard",
  "Starwing",
  "Comet Capers",
  "Echo Bloom",
  "Nova Bounce",
  "Sky Mail",
  "Comet Chase",
  "Ring Rally",
  "Macaron Run",
  "Sky Tennis",
  "Wild Flock",
];
export const liveName = (h) =>
  (h[0] === 0 && h[2] >= 5
    ? "Sheep for Speed · " + (h[1] ? "Orbit" : "Street")
    : names[h[0]]) +
  (h[3]
    ? " training"
    : (h[0] === 1 || h[0] === 2) && h[2]
      ? " freestyle"
      : "") +
  (h[12] === 3 ? " · forming" : "");
export const sameHeat = (a, b) =>
  a && b && a.slice(0, 5).every((v, i) => b[i] === v);
const bounded = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export function validHeat(h) {
  if (!Array.isArray(h) || h.length !== 14 || !h.every(Number.isFinite))
    return false;
  const [
    event,
    stage,
    venue,
    drill,
    seed,
    score,
    clock,
    d,
    x,
    y,
    z,
    yaw,
    phase,
    style,
  ] = h;
  return (
    bounded(event, 12) &&
    bounded(stage, [1, 2, 2, 2, 5, 2, 2, 0, 0, 0, 0, 3, 11][event]) &&
    bounded(venue, [14, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0][event]) &&
    (event !== 0 ||
      venue < 5 ||
      (stage === Number(venue >= 10) &&
        bounded(y, 10) &&
        stage === Number(y >= 6) &&
        Math.abs(x) <= 10 &&
        z >= 0 &&
        z <= 200 &&
        style <= 0xffffff)) &&
    bounded(drill, event === 11 ? 1 : 0) &&
    bounded(seed, 2147483647) &&
    seed > 0 &&
    bounded(score, 1e6) &&
    bounded(clock, 36e5) &&
    d >= 0 &&
    d <= 5e4 &&
    Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 5000 &&
    Math.abs(yaw) <= 3.15 &&
    bounded(phase, 3) &&
    bounded(style, 1e8) &&
    !(event === 11 && ((stage && venue) || (drill && (stage || venue)))) &&
    !(event === 12 && phase === 3)
  );
}
export const forming = (h) => h && h[12] === 3;
export const joinable = (p) =>
  !!p.heat &&
  p.zone === 4 &&
  p.age < 4500 &&
  (p.heat[12] === 0 || forming(p.heat));
export const makeSeed = () => 1 + Math.floor(Math.random() * 2147483646);
const round = (n) => Math.round(n * 100) / 100;
export function reading(key, s, pos, yaw, phase = 0) {
  const event = events[key[0]],
    catching = event === "catch";
  const score = catching ? s.w.health - s.foe : s.score || 0;
  const distance = event === "circuit" ? s.distance : s.d || 0;
  const h = [
    ...key,
    Math.max(0, Math.round(score)),
    Math.round(100 * (catching ? s.turn : (s.time || 0) + (s.penalty || 0))),
    round(Math.max(0, distance)),
    round(pos.x),
    round(pos.y),
    round(pos.z),
    round(Math.atan2(Math.sin(yaw), Math.cos(yaw))),
    s.e && s.finished ? 1 : phase,
    s.e ? parseInt(s.car.paint.slice(1), 16) : Math.round(s.style || 0),
  ];
  return validHeat(h) ? h : undefined;
}
export function line(h) {
  const [id, , , , , score, time, d, , , , , phase, style] = h;
  const result = phase === 1 ? "✓ " : phase === 2 ? "× " : "";
  if (phase === 3) return "Ready";
  if (id === 12)
    return (
      result +
      (phase === 1 ? "Caught" : score + " HP off") +
      " · T" +
      time / 100
    );
  const elapsed = (time / 100).toFixed(1) + "s";
  if (id === 0 && h[2] === 7) return result + score + " pts";
  if (id === 0) return result + (phase === 1 ? elapsed : Math.floor(d) + " m");
  if ((id === 1 || id === 2) && h[2]) return result + style + " pts";
  return result + score + " · " + elapsed;
}
export function compareHeats(a, b) {
  const quality = (h) => (h[12] === 1 ? 2 : h[12] === 2 ? 0 : 1);
  const value = (h) =>
    h[0] === 0 && h[2] === 7
      ? h[5]
      : h[0] === 0
        ? h[12] === 1
          ? 0
          : h[7]
        : (h[0] === 1 || h[0] === 2) && h[2]
          ? h[13]
          : h[0] === 12 && h[12] === 1
            ? 0
            : h[5];
  return quality(b) - quality(a) || value(b) - value(a) || a[6] - b[6];
}
