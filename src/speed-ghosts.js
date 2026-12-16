// Ghosts and replays. A run records five samples a second (velocity.js);
// the best solo run of each event is kept on this device as a ghost, and the
// last finished run can be watched back with its rivals.
const KEY = "rocketsheep.speedGhosts";
// Sample layout: [centiseconds, decimetres, lane cm, speed dm/s, turn %,
// boost, altitude cm, then each rival's decimetres and lane cm].
const store = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
export function readGhosts(s = store()) {
  if (!s) return {};
  try {
    const d = JSON.parse(s.getItem(KEY) || "{}");
    return d && typeof d === "object" && !Array.isArray(d) ? d : {};
  } catch {
    return {};
  }
}
export const ghostKey = (e) =>
  typeof e.id === "number" ? "event-" + e.id : e.trip !== undefined ? "trip-" + e.slot : null;
const valid = (g) =>
  g &&
  Number.isFinite(g.ms) &&
  Number.isInteger(g.car) &&
  Array.isArray(g.s) &&
  g.s.length > 1 &&
  g.s.every((a) => Array.isArray(a) && a.length >= 7 && a.every(Number.isFinite));
export function ghostFor(e, s = store()) {
  const key = ghostKey(e),
    g = key && readGhosts(s)[key];
  return valid(g) ? g : null;
}
// Keep the run as the event's ghost when it is the fastest so far.
export function keepGhost(run, s = store()) {
  const key = ghostKey(run.e);
  if (!s || !key || run.live || !run.finished || run.trace.length < 2) return false;
  const all = readGhosts(s),
    ms = Math.round(run.time * 1000);
  if (valid(all[key]) && all[key].ms <= ms) return false;
  all[key] = {
    ms,
    car: run.car.id,
    paint: run.car.paint,
    s: run.trace.map((a) => a.slice(0, 7)),
  };
  try {
    s.setItem(KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}
export function forgetGhost(e, s = store()) {
  const key = ghostKey(e),
    all = readGhosts(s);
  if (!s || !key || !all[key]) return;
  delete all[key];
  s.setItem(KEY, JSON.stringify(all));
}
// The sampled state at time t (seconds), interpolated between samples.
export function sampleAt(trace, t) {
  if (!trace?.length) return null;
  const cs = t * 100;
  let lo = 0,
    hi = trace.length - 1;
  if (cs <= trace[0][0]) hi = 0;
  else if (cs >= trace[hi][0]) lo = hi;
  else
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (trace[mid][0] <= cs) lo = mid;
      else hi = mid;
    }
  const a = trace[lo],
    b = trace[hi],
    k = b[0] > a[0] ? (cs - a[0]) / (b[0] - a[0]) : 0;
  const mix = (i) => a[i] + (b[i] - a[i]) * k;
  const rivals = [];
  for (let i = 7; i + 1 < a.length; i += 2)
    rivals.push({ distance: mix(i) / 10, lane: mix(i + 1) / 100 });
  return {
    time: cs / 100,
    distance: mix(1) / 10,
    lane: mix(2) / 100,
    speed: mix(3) / 10,
    turn: mix(4) / 100,
    boost: a[5] === 1,
    alt: mix(6) / 100,
    rivals,
    done: cs >= trace.at(-1)[0],
  };
}
// The gap to the ghost in seconds: positive when you are behind.
export function ghostGap(trace, distance, time) {
  if (!trace?.length) return null;
  const d = distance * 10;
  let i = trace.findIndex((a) => a[1] >= d);
  if (i < 0) return null;
  if (i === 0) return time - trace[0][0] / 100;
  const a = trace[i - 1],
    b = trace[i],
    k = (d - a[1]) / Math.max(1, b[1] - a[1]);
  return time - (a[0] + (b[0] - a[0]) * k) / 100;
}
