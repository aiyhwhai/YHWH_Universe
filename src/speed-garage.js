// Garage extras: saved builds, undo for cosmetic edits, side-by-side
// comparison with a lap estimate from the real simulation, and test telemetry.
import {
  fleet,
  buildSpec,
  handling,
  cosmetic,
  parts,
  partCost,
  wool,
  RANKED_EDGE,
  garage as freshGarage,
} from "./paddock.js?v=f75a472bfc08";
import { newRun, stepRun } from "./velocity.js?v=058a660ae5d5";
const copy = (v) => JSON.parse(JSON.stringify(v));
export const MAX_BUILDS = 4;
export function saveBuild(g, spec, name) {
  const key = fleet[spec.id].key,
    list = (g.builds[key] ||= []);
  if (list.length >= MAX_BUILDS) return false;
  const b = { name: (name || "Build " + (list.length + 1)).slice(0, 18) };
  for (const k of [...cosmetic, "tune"]) b[k] = copy(spec[k]);
  list.push(b);
  return true;
}
export function loadBuild(g, spec, i) {
  const b = g.builds[fleet[spec.id].key]?.[i];
  if (!b) return false;
  for (const k of [...cosmetic, "tune"]) spec[k] = copy(b[k]);
  return true;
}
export function dropBuild(g, spec, i) {
  const list = g.builds[fleet[spec.id].key];
  if (!list?.[i]) return false;
  list.splice(i, 1);
  if (!list.length) delete g.builds[fleet[spec.id].key];
  return true;
}
// Undo and redo for paint, decals and other free cosmetic changes.
export function history(limit = 40) {
  let back = [],
    ahead = [];
  const snap = (spec) => Object.fromEntries(cosmetic.map((k) => [k, copy(spec[k])]));
  return {
    // Call before a change.
    mark(spec) {
      const s = JSON.stringify(snap(spec));
      if (back.at(-1) === s) return;
      back.push(s);
      if (back.length > limit) back.shift();
      ahead = [];
    },
    undo(spec) {
      if (!back.length) return false;
      ahead.push(JSON.stringify(snap(spec)));
      Object.assign(spec, JSON.parse(back.pop()));
      return true;
    },
    redo(spec) {
      if (!ahead.length) return false;
      back.push(JSON.stringify(snap(spec)));
      Object.assign(spec, JSON.parse(ahead.pop()));
      return true;
    },
    get canUndo() {
      return back.length > 0;
    },
    get canRedo() {
      return ahead.length > 0;
    },
    clear() {
      back = [];
      ahead = [];
    },
  };
}
// Wool already spent on a build's parts, and what is left to buy.
export function invested(spec) {
  let spent = 0,
    left = 0;
  parts.forEach((p, k) => {
    for (let lvl = 0; lvl < 3; lvl++) {
      const price = p[3] * [1, 2, 4][lvl];
      if (lvl < spec.rank[k]) spent += price;
      else left += price;
    }
  });
  return { spent: wool(spent), left: wool(left), next: (k) => wool(partCost(spec, k)) };
}
// How much of the ranked cap the bought parts use, as a share of a lap.
export function rankedEdge(spec) {
  const full = handling(spec, true),
    stock = handling({ ...spec, rank: spec.rank.map(() => 0) });
  const gain = Math.max(full.top / stock.top, full.accel / stock.accel) - 1;
  return Math.min(RANKED_EDGE, Math.max(0, gain));
}
// Estimated lap of a reference circuit with a steady driver, in seconds.
const estimates = new Map();
export function lapEstimate(spec) {
  const key = JSON.stringify([spec.id, spec.rank, spec.tune]);
  if (estimates.has(key)) return estimates.get(key);
  const v = fleet[spec.id],
    g = freshGarage();
  const s = newRun(g, v.ship ? 6 : 1, false, {
    solo: true,
    car: buildSpec(spec.id, spec),
    delay: 0,
  });
  s.finishAt = s.road.length;
  for (let i = 0; i < 12000 && !s.finished; i++)
    stepRun(s, 1 / 30, {
      gas: true,
      boost: s.charge > 0.3,
      turn: s.road.bend(s.distance + 14) * 45 - s.lane * 0.2,
    });
  const t = Math.round(s.time * 100) / 100;
  estimates.set(key, t);
  if (estimates.size > 60) estimates.delete(estimates.keys().next().value);
  return t;
}
const rows = [
  ["top", "Top speed", (x) => Math.round(x) + " km/h"],
  ["accel", "Acceleration", (x) => x.toFixed(1) + " m/s²"],
  ["grip", "Grip", (x) => x.toFixed(2)],
  ["brake", "Brakes", (x) => Math.round(x)],
  ["tank", "Boost", (x) => x.toFixed(1) + " s"],
  ["charge", "Recharge", (x) => Math.round(x * 100) + "%"],
];
// Side-by-side table of two builds with bars and the difference.
export function compareHtml(a, b, nameA, nameB) {
  const ha = handling(a),
    hb = handling(b);
  const la = lapEstimate(a),
    lb = lapEstimate(b);
  const max = {
    top: 420,
    accel: 24,
    grip: 1.5,
    brake: 60,
    tank: 8,
    charge: 2,
  };
  const bar = (x, k, cls) =>
    `<i class="${cls}" style="width:${Math.min(100, (x / max[k]) * 100).toFixed(1)}%"></i>`;
  return `<div class="sfsCompare"><div class="sfsVs"><b>${nameA}</b><span>vs</span><b>${nameB}</b></div>${rows
    .map(([k, label, fmt]) => {
      const d = hb[k] - ha[k],
        better = Math.abs(d) < 1e-6 ? "" : d > 0 ? "up" : "down";
      return `<div class="sfsCmpRow"><small>${label}</small><span>${fmt(ha[k])}</span><div>${bar(ha[k], k, "a")}${bar(hb[k], k, "b")}</div><span class="${better}">${fmt(hb[k])}</span></div>`;
    })
    .join(
      "",
    )}<div class="sfsCmpRow lap"><small>Lap estimate</small><span>${la.toFixed(2)} s</span><div></div><span class="${lb < la ? "up" : lb > la ? "down" : ""}">${lb.toFixed(2)} s</span></div><p>Lap estimates use the same physics as a race, with a steady driver on ${a.id >= 6 || b.id >= 6 ? "High tide" : "Hairpin run"}.</p></div>`;
}
// A small line chart of recent telemetry samples.
export function sparkline(values, max, color, w = 180, h = 44) {
  if (values.length < 2) return "";
  const pts = values
    .map(
      (v, i) =>
        ((i / (values.length - 1)) * w).toFixed(1) +
        "," +
        (h - (Math.max(0, Math.min(max, v)) / max) * h).toFixed(1),
    )
    .join(" ");
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2"/></svg>`;
}
