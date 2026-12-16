// Lowfold, the city at ground level under the floating islands
// (docs/fleecefall/lowfold.md). Pure data and rules, no DOM or Three.js, so
// tests/fleecefall-lowfold.test.mjs can check the layout, traffic, missions
// and medals in Node. The same city, ids and save in every universe; a
// universe changes only the art and its flavour (palette, sky, landmark, and
// a kit of roofs, trees, lamps and cars).
//
// Coordinates: metres, x east, z south, y up, ground at 0. The city is a grid
// of 6 × 6 blocks; road centre lines run along x = line(k) and z = line(k)
// for k = 0..6, with the outer ones forming a ring road. The harbour water
// lies south of the ring road.
import { N_ } from "./strings.js?v=7017b3cfd037";

export const BLOCKS = 6;
export const CELL = 54;
export const ROAD = 14;
export const BLOCK = CELL - ROAD; // 40
export const HALF = (BLOCKS * CELL) / 2; // 162
export const LANE = 3.5;
// Pavement ring a pedestrian walks, measured from a block's centre.
export const WALK = BLOCK / 2 - 1.5;
// Buildings stand inside this half-width of their block.
export const LOT = BLOCK / 2 - 3;
// The playable square, a little beyond the ring road.
export const LIMIT = HALF + ROAD / 2 + 4;
export const SHORE = HALF + ROAD / 2 + 6;

export const line = (k) => -HALF + k * CELL;
export const blockCentre = (b) => -HALF + CELL / 2 + b * CELL;
/** The block (0..5) a coordinate falls in, or -1 on a road or outside. */
export function blockAt(v) {
  const k = (v + HALF - ROAD / 2) / CELL;
  const b = Math.floor(k);
  if (b < 0 || b >= BLOCKS) return -1;
  return k - b <= BLOCK / CELL ? b : -1;
}
/** The nearest road line index and the distance to it. */
export function nearestLine(v) {
  const k = Math.max(0, Math.min(BLOCKS, Math.round((v + HALF) / CELL)));
  return [k, Math.abs(v - line(k))];
}
export const onRoad = (x, z) => nearestLine(x)[1] <= ROAD / 2 || nearestLine(z)[1] <= ROAD / 2;

export const quarters = Object.freeze({
  launch: { name: N_("Launch Yard") },
  park: { name: N_("Ridge Park") },
  old: { name: N_("Old Fold") },
  neon: { name: N_("Neon Row") },
  harbour: { name: N_("Harbour") },
});
/** Which quarter a block belongs to. */
export function quarterOf(bx, bz) {
  if (bz === 5) return "harbour";
  if (bx >= 4 && bz <= 1) return "launch";
  if (bx <= 1 && bz <= 1) return "park";
  if (bx >= 4) return "neon";
  return "old";
}
/** The quarter at a point (roads belong to the nearest block's quarter). */
export function quarterAt(x, z) {
  const c = (v) => Math.max(0, Math.min(BLOCKS - 1, Math.floor((v + HALF) / CELL)));
  if (z > HALF + ROAD / 2) return "harbour";
  return quarterOf(c(x), c(z));
}

// A small seeded random sequence, so every device builds the same city.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Special blocks.
export const PLAZA = [2, 2]; // the market square in Old Fold
export const DEPOT = [3, 3]; // the post depot
export const PAD = [4, 0]; // the Groundlift pad in the Launch Yard
export const GANTRY = [5, 0];

/**
 * The buildings of the city. Each lot is an axis-aligned box:
 * { x, z, w, d, h, quarter, kind, bx, bz } with (x, z) its centre.
 */
export function cityLots(seed = 7) {
  const rnd = seeded(seed);
  const lots = [];
  for (let bz = 0; bz < BLOCKS; bz++)
    for (let bx = 0; bx < BLOCKS; bx++) {
      const q = quarterOf(bx, bz);
      const cx = blockCentre(bx), cz = blockCentre(bz);
      const at = (x, z, w, d, h, kind = "house") => lots.push({ x: cx + x, z: cz + z, w, d, h: Math.round(h * 2) / 2, quarter: q, kind, bx, bz });
      if (q === "park") continue;
      if (bx === PLAZA[0] && bz === PLAZA[1]) {
        // The market square: four corner shops round an open plaza.
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) at(sx * 12.5, sz * 12.5, 9, 9, 6 + rnd() * 3, "shop");
        continue;
      }
      if (bx === PAD[0] && bz === PAD[1]) {
        // The Groundlift pad stands alone; two low hangars behind it.
        at(-10, -12, 14, 10, 8, "hangar");
        at(10, -12, 14, 10, 8, "hangar");
        continue;
      }
      if (bx === GANTRY[0] && bz === GANTRY[1]) {
        at(-9, 9, 14, 14, 10, "hangar");
        at(9, 9, 14, 14, 12, "hangar");
        continue;
      }
      if (bx === DEPOT[0] && bz === DEPOT[1]) {
        at(0, -7, 28, 14, 9, "depot");
        at(-8.5, 9, 16, 15, 10 + rnd() * 4);
        at(8.5, 9, 16, 15, 10 + rnd() * 4);
        continue;
      }
      if (q === "harbour") {
        at(0, -8.5, 32, 14, 7 + rnd() * 3, "warehouse");
        at(-8.5, 9, 15, 14, 6 + rnd() * 3, "warehouse");
        at(8.5, 9, 15, 14, 6 + rnd() * 3, "warehouse");
        continue;
      }
      if (q === "launch") {
        at(0, 0, 30, 24, 9 + rnd() * 3, "hangar");
        continue;
      }
      if (q === "neon") {
        // Towers: one tall, two mid, one low with a sign on its roof.
        const tall = Math.floor(rnd() * 4);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => at(sx * 8.5, sz * 8.5, 15, 15, i === tall ? 34 + rnd() * 14 : 14 + rnd() * 12, "tower"));
        continue;
      }
      // Old Fold: brick houses of three to five floors, some lots joined.
      if (rnd() < 0.3) {
        at(0, -8.5, 32, 15, 9 + rnd() * 5);
        at(-8.5, 8.5, 15, 15, 7 + rnd() * 6);
        at(8.5, 8.5, 15, 15, 7 + rnd() * 6);
      } else for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) at(sx * 8.5, sz * 8.5, 15, 15, 7 + rnd() * 7);
    }
  return lots;
}

/** Is (x, z) inside a lot, grown by r? Returns the lot or null. */
export function lotAt(lots, x, z, r = 0) {
  for (const l of lots) if (Math.abs(x - l.x) < l.w / 2 + r && Math.abs(z - l.z) < l.d / 2 + r) return l;
  return null;
}

// ---- Roofs -----------------------------------------------------------------------
// Each universe roofs its houses, shops and warehouses its own way (the
// flavour's kit.roof). A roof is a height field over the lot and as solid as
// the walls, so a sheep with a jetpack can land and walk on it. Towers, hangars
// and the depot keep a flat roof everywhere.
export const roofKinds = Object.freeze(["flat", "gable", "hip", "vault"]);
const ROOFED = new Set(["house", "shop", "warehouse"]);
/** How far a lot's roof rises above its walls at the highest point. */
export function roofRise(l, roof = "flat") {
  if (roof === "flat" || !roofKinds.includes(roof) || !ROOFED.has(l.kind)) return 0;
  const half = Math.min(l.w, l.d) / 2;
  return Math.round(Math.min(4, half * (roof === "hip" ? 0.5 : 0.42)) * 10) / 10;
}
/** Does the roof's ridge run east-west? It follows the longer side. */
export const ridgeAlongX = (l) => l.w >= l.d;
/**
 * The roof's height above the walls at (x, z): a gable is a tent along the
 * ridge, a vault a rounded loaf along it, a hip slopes up from all four
 * walls to a shorter ridge. Past the lot's edge the nearest point of the roof
 * counts, so a gable end is a wall.
 */
export function roofAt(l, x, z, roof = "flat") {
  const rise = roofRise(l, roof);
  if (!rise) return 0;
  const ex = Math.max(0, l.w / 2 - Math.abs(x - l.x)), ez = Math.max(0, l.d / 2 - Math.abs(z - l.z));
  const half = Math.min(l.w, l.d) / 2;
  if (roof === "hip") return rise * Math.min(1, Math.min(ex, ez) / half);
  // 0 on the ridge, 1 at the eaves.
  const u = 1 - Math.min(1, (ridgeAlongX(l) ? ez : ex) / half);
  return rise * (roof === "vault" ? 1 - u * u : 1 - u);
}
/** Push a circle of radius r at (x, z) out of every lot whose walls or roof stand above y. */
export function pushOut(lots, p, r, y = 0, roof = "flat") {
  let hit = null;
  for (const l of lots) {
    const dx = p.x - l.x, dz = p.z - l.z;
    const ox = l.w / 2 + r - Math.abs(dx), oz = l.d / 2 + r - Math.abs(dz);
    if (ox <= 0 || oz <= 0) continue;
    if (y >= l.h + roofAt(l, p.x, p.z, roof) - 0.05) continue;
    if (ox < oz) p.x += Math.sign(dx || 1) * ox;
    else p.z += Math.sign(dz || 1) * oz;
    hit = l;
  }
  return hit;
}
/** The roof height under (x, z) that a body at height y can stand on, or 0 on the ground. */
export function floorAt(lots, x, z, y, roof = "flat") {
  let top = 0;
  for (const l of lots) {
    if (Math.abs(x - l.x) >= l.w / 2 || Math.abs(z - l.z) >= l.d / 2) continue;
    const h = l.h + roofAt(l, x, z, roof);
    if (h <= y + 0.6 && h > top) top = h;
  }
  return top;
}
/** Keep a point inside the city square. */
export function clampCity(p, m = 0) {
  const lim = LIMIT - m;
  p.x = Math.max(-lim, Math.min(lim, p.x));
  p.z = Math.max(-lim, Math.min(lim, p.z));
  return p;
}

// ---- Stunt park ------------------------------------------------------------------
// Ramps in Ridge Park: [x, z, yaw, length, height]. A car or a running sheep that
// crosses one in the direction it faces is launched.
const pk = (bx, bz, x, z) => [blockCentre(bx) + x, blockCentre(bz) + z];
export const ramps = Object.freeze(
  [
    [...pk(0, 0, 0, -6), 0, 8, 2.2],
    [...pk(0, 0, -8, 10), Math.PI / 2, 7, 1.8],
    [...pk(1, 0, 6, 6), Math.PI, 8, 2.6],
    [...pk(1, 0, -10, -10), -Math.PI / 2, 7, 2.0],
    [...pk(0, 1, 6, -4), Math.PI / 2, 9, 3.0],
    [...pk(0, 1, -6, 8), 0, 7, 1.6],
    [...pk(1, 1, 0, 0), Math.PI / 4, 9, 3.2],
    [...pk(1, 1, 10, 10), (-3 * Math.PI) / 4, 7, 2.2],
  ].map((r) => Object.freeze(r)),
);
/** The ramp surface height at (x, z) and its launch speed up, or null. */
export function rampAt(x, z) {
  for (const [rx, rz, yaw, len, h] of ramps) {
    const dx = x - rx, dz = z - rz;
    // Along the ramp (0 at the low end, len at the lip) and across it.
    const along = dx * Math.sin(yaw) + dz * Math.cos(yaw) + len / 2;
    const across = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    if (along >= 0 && along <= len && Math.abs(across) <= 2.4) return { y: (along / len) * h, lip: along > len - 0.8, yaw, h, len };
  }
  return null;
}

// ---- Places --------------------------------------------------------------------------
const side = (bx, bz, s, along = 0) => {
  // A door on the pavement of block (bx, bz): s is n, e, s or w.
  const cx = blockCentre(bx), cz = blockCentre(bz), d = WALK;
  return s === "n" ? [cx + along, cz - d] : s === "s" ? [cx + along, cz + d] : s === "e" ? [cx + d, cz + along] : [cx - d, cz + along];
};
export const places = Object.freeze({
  pad: [blockCentre(PAD[0]), blockCentre(PAD[1]) + 4],
  bay: [blockCentre(PAD[0]) + 13, blockCentre(PAD[1]) + 10],
  depot: side(DEPOT[0], DEPOT[1], "n"),
  park: [blockCentre(1), blockCentre(1) + 18],
  bowl: [blockCentre(1), blockCentre(0) + 14],
  start: [line(1) + 10, line(6)],
  patrol: side(2, 4, "w"),
});
// Mission markers in free roam: event id and where it starts.
export const markers = Object.freeze([
  { event: "wool-express", at: places.depot, name: N_("Post depot"), icon: "✉" },
  { event: "lamb-roundup", at: places.park, name: N_("Lamb pen"), icon: "🐑" },
  { event: "harbour-sprint", at: [line(1) + 4, line(6) - 10], name: N_("Harbour start line"), icon: "🏁" },
  { event: "ridge-stunts", at: places.bowl, name: N_("Stunt bowl"), icon: "★" },
]);
// Hop cars: free cars at ranks round the city, for anyone on foot.
export const hopRanks = Object.freeze([
  side(2, 2, "e", -6),
  side(4, 3, "w", 6),
  side(1, 4, "n", 4),
  side(3, 5, "n", -8),
  side(1, 1, "s", -8),
]);

// ---- Traffic -----------------------------------------------------------------
// A car on the grid drives along one road line: `axis` "x" means it moves in x
// along the road at z = line(k). `dir` is +1 or -1. Traffic keeps right.
export function lanePos(c) {
  const off = LANE * (c.lane || 1);
  return c.axis === "x" ? [c.s, line(c.k) + c.dir * off] : [line(c.k) - c.dir * off, c.s];
}
export const heading = (c) => (c.axis === "x" ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : c.dir > 0 ? 0 : Math.PI);
/**
 * Move a traffic car `dist` metres. At a crossing it may turn (straight 60%,
 * left or right 20% each) and it always turns where the road ends.
 */
export function laneStep(c, dist, rnd) {
  const before = c.s;
  const after = c.s + c.dir * dist;
  // Crossings are the other axis's lines.
  const lo = Math.min(before, after), hi = Math.max(before, after);
  for (let j = 0; j <= BLOCKS; j++) {
    const at = line(j);
    if (!(at > lo && at <= hi)) continue;
    if (c.lastCross === j && Math.abs(before - at) < 1) continue;
    const atEnd = (c.dir > 0 && j === BLOCKS) || (c.dir < 0 && j === 0);
    const r = rnd();
    const turn = atEnd ? (r < 0.5 ? -1 : 1) : r < 0.6 ? 0 : r < 0.8 ? -1 : 1;
    if (turn === 0) continue;
    // Turn onto line j of the other axis. Left and right depend on heading.
    const k = c.k;
    const newAxis = c.axis === "x" ? "z" : "x";
    // Turning right when moving +x (east) goes +z (south); turning right when moving +z goes -x.
    let ndir = c.axis === "x" ? c.dir * turn : -c.dir * turn;
    // At the city's edge only the way back in is open.
    if ((k === 0 && ndir < 0) || (k === BLOCKS && ndir > 0)) ndir = -ndir;
    c.axis = newAxis;
    c.k = j;
    c.dir = ndir;
    c.s = line(k);
    c.lastCross = k;
    return c;
  }
  c.s = after;
  return c;
}
/** The starting traffic: n cars spread over the grid. */
export function trafficStart(n, seed = 11) {
  const rnd = seeded(seed);
  return Array.from({ length: n }, (_, i) => ({
    axis: i % 2 ? "x" : "z",
    k: Math.floor(rnd() * (BLOCKS + 1)),
    dir: rnd() < 0.5 ? -1 : 1,
    s: -HALF + 20 + rnd() * (2 * HALF - 40),
    lane: 1,
    speed: 9 + rnd() * 5,
    color: Math.floor(rnd() * 1e6),
  }));
}

// ---- Pedestrians ---------------------------------------------------------------
/** Where a pedestrian is: it walks round its block's pavement ring. */
export function pedAt(p) {
  const L = 8 * WALK;
  const u = (((p.t % L) + L) % L) / (2 * WALK);
  const side = Math.floor(u), f = u - side;
  const cx = blockCentre(p.bx), cz = blockCentre(p.bz), d = WALK;
  const a = -d + f * 2 * d;
  const [x, z, yaw] = side === 0 ? [cx + a, cz - d, Math.PI / 2] : side === 1 ? [cx + d, cz + a, 0] : side === 2 ? [cx - a, cz + d, -Math.PI / 2] : [cx - d, cz - a, Math.PI];
  return { x, z, yaw: p.speed < 0 ? yaw + Math.PI : yaw };
}
export function crowdStart(n, seed = 5) {
  const rnd = seeded(seed);
  return Array.from({ length: n }, () => {
    let bx, bz;
    do {
      bx = Math.floor(rnd() * BLOCKS);
      bz = Math.floor(rnd() * BLOCKS);
    } while (quarterOf(bx, bz) === "launch");
    return { bx, bz, t: rnd() * 8 * WALK, speed: (rnd() < 0.5 ? -1 : 1) * (1.1 + rnd() * 0.6), look: Math.floor(rnd() * 8), hop: 0 };
  });
}

// ---- Golden Bells (free roam collectables) ------------------------------------
/**
 * Ten bells: some on roofs (the jetpack reaches them), some in corners. The
 * same ten in every universe; a roof bell hangs a metre over that universe's roof.
 */
export function bells(lots = cityLots(), roof = "flat") {
  const roofs = lots.filter((l) => l.quarter === "old" && l.h <= 12).sort((a, b) => a.x - b.x || a.z - b.z);
  const tall = lots.filter((l) => l.quarter === "neon" && l.h < 24).sort((a, b) => a.z - b.z || a.x - b.x);
  const pick = (list, i) => list[Math.floor((i * list.length) / 4) % list.length];
  const over = (l) => [l.x, l.h + roofAt(l, l.x, l.z, roof) + 1, l.z];
  return [
    ...[0, 1, 2, 3].map((i) => pick(roofs, i)).map(over),
    ...[0, 2].map((i) => pick(tall, i)).map(over),
    [line(0) + 2, 1, line(0) + 2],
    [blockCentre(1) + 10, 4.2, blockCentre(1) + 10],
    [line(6) - 2, 1, line(6) + 9],
    [blockCentre(PLAZA[0]), 1, blockCentre(PLAZA[1])],
  ];
}

// ---- Events ---------------------------------------------------------------------
// Wool Express: five doors across the city, in delivery order.
export const doors = Object.freeze(
  [side(2, 4, "e", 4), side(4, 2, "s", -6), side(5, 4, "w", 8), side(3, 1, "n", 6), side(1, 3, "e", -4)].map((d) => Object.freeze(d)),
);
export const express = Object.freeze({ limit: 150, silver: 105, gold: 75, drop: 4.5, dropSpeed: 7 });
export function expressTier(delivered, time) {
  if (delivered < doors.length) return 0;
  return time <= express.gold ? 3 : time <= express.silver ? 2 : 1;
}

// Lamb Roundup: six lambs loose in Ridge Park.
export const lambs = Object.freeze({
  limit: 120,
  start: Object.freeze([pk(0, 0, -6, 4), pk(1, 0, 8, -8), pk(0, 1, 10, 8), pk(1, 1, -8, -10), pk(1, 1, 12, 6), pk(0, 0, 10, 12)].map((p) => Object.freeze(p))),
  speed: 6.4,
  scare: 9,
  catch: 1.5,
  gold: 60,
});
export function lambTier(caught, time) {
  if (caught >= 6) return time <= lambs.gold ? 3 : 2;
  return caught >= 4 ? 1 : 0;
}
/** One step of a lamb: it bolts away from the sheep when near, inside the park. */
export function lambStep(l, dt, from, rnd) {
  if (l.caught) return l;
  const dx = l.x - from.x, dz = l.z - from.z, d = Math.hypot(dx, dz) || 1;
  l.tired = Math.max(0, (l.tired || 0) - dt);
  if (d < lambs.scare && !l.tired) {
    l.run = (l.run || 0) + dt;
    l.x += (dx / d) * lambs.speed * dt;
    l.z += (dz / d) * lambs.speed * dt;
    l.yaw = Math.atan2(dx, dz);
    // A lamb runs out of puff after a few seconds and stops to graze.
    if (l.run > 2.8 + rnd() * 1.5) (l.run = 0), (l.tired = 1.4);
  } else l.run = 0;
  // Stay in the park (blocks 0 and 1 both ways, roads between included).
  const lo = line(0) + 4, hi = line(2) - 4;
  if (l.x < lo || l.x > hi) l.x = Math.max(lo, Math.min(hi, l.x));
  if (l.z < lo || l.z > hi) l.z = Math.max(lo, Math.min(hi, l.z));
  return l;
}

// Harbour Sprint: two laps round the harbour and Neon Row against three rivals.
export const sprintPath = Object.freeze(
  [
    [line(1), line(6)],
    [line(6), line(6)],
    [line(6), line(2)],
    [line(3), line(2)],
    [line(3), line(4)],
    [line(1), line(4)],
  ].map((p) => Object.freeze(p)),
);
export const sprint = Object.freeze({ laps: 2, gate: 9, rivals: Object.freeze([24.5, 23, 21.5]), names: Object.freeze(["Party", "Astro", "Sunny"]) });
export function pathLength(path = sprintPath) {
  let L = 0;
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length];
    L += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return L;
}
/** The point `s` metres along the closed path, with its heading. */
export function pathAt(s, path = sprintPath) {
  const L = pathLength(path);
  let r = ((s % L) + L) % L;
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (r <= l) {
      const f = r / l;
      return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    }
    r -= l;
  }
  return { x: path[0][0], z: path[0][1], yaw: 0 };
}
export function sprintTier(place, finished) {
  if (!finished) return 0;
  return place === 1 ? 3 : place === 2 ? 2 : place === 3 ? 1 : 0;
}

// Ridge Stunts: points for air time, spins and clean landings.
export const stunts = Object.freeze({ limit: 75, bronze: 1200, silver: 2600, gold: 4200 });
/** Points for one jump: air seconds, turns made in the air, and a clean landing. */
export function stuntPoints(air, turned, clean) {
  if (air < 0.35) return 0;
  const spins = Math.floor(Math.abs(turned) / (Math.PI * 2) + 0.15);
  return Math.round(air * 220) + spins * 400 + (clean ? 150 : 0);
}
export const stuntTier = (score) => (score >= stunts.gold ? 3 : score >= stunts.silver ? 2 : score >= stunts.bronze ? 1 : 0);

// ---- Fuss and the Sheepdog Patrol (free roam) ----------------------------------
export const fuss = Object.freeze({ max: 3, bump: 0.6, pavement: 0.25, cool: 8, decay: 0.2, catch: 3 });
/** Add fuss, kept between 0 and the maximum. */
export const addFuss = (f, n) => Math.max(0, Math.min(fuss.max, f + n));

// ---- Universes ----------------------------------------------------------------------
// The same streets everywhere; each universe brings its palette, its ground-level
// sky, a signature landmark and a kit: how it roofs its houses and what its
// trees, street lamps and cars look like. Colours are the base the universe's
// own restyler then shades in its style.
export const kitParts = Object.freeze({
  roof: roofKinds,
  tree: Object.freeze(["ball", "puff", "cypress", "oak"]),
  lamp: Object.freeze(["mast", "globe", "lantern", "iron"]),
  car: Object.freeze(["glide", "bubble", "wagon", "pickup"]),
});
export const flavours = Object.freeze({
  rocketsheep: {
    sky: ["#2a1a6e", "#8a5ad8", "#ffb27a"],
    fog: ["#9a7ad0", 120, 520],
    ground: "#5b4a7a",
    road: "#2f2a48",
    walk: "#a598c8",
    grass: "#6fd08a",
    water: "#3a7bd5",
    lines: "#ffe066",
    glow: 0.9,
    landmark: "gantry",
    kit: { roof: "flat", tree: "ball", lamp: "mast", car: "glide" },
    roofs: ["#8a86a8", "#9a98b8"],
    quarters: { old: ["#e7a08a", "#d98ab0", "#f2c48a", "#b99ae6"], neon: ["#4b3a8c", "#5b2f7a", "#2f4d8c", "#6a3a9a"], harbour: ["#8a9bb8", "#b8a07a", "#7a8aa0"], launch: ["#c8c8e0", "#a8b0d0"], shop: ["#ff9ad8", "#ffd23f", "#7ef9ff", "#ff6a3d"] },
    signs: ["#ff5fa8", "#7ef9ff", "#ffd23f", "#9b7bff", "#5ef0b4"],
  },
  cartoonsheep: {
    sky: ["#3f6dff", "#8fc2ff", "#ffffff"],
    fog: ["#bcd9ff", 160, 620],
    ground: "#8fd86a",
    road: "#5a5a7a",
    walk: "#ffe9b8",
    grass: "#7ce05a",
    water: "#4fc3ff",
    lines: "#ffffff",
    glow: 0.4,
    landmark: "watertower",
    kit: { roof: "vault", tree: "puff", lamp: "globe", car: "bubble" },
    roofs: ["#ff5fa8", "#5b8cff", "#ff9f3d", "#3ddc84", "#b06bff"],
    quarters: { old: ["#ff8f8f", "#ffd36b", "#8fe3a0", "#9fc9ff"], neon: ["#b48cff", "#ff8fd0", "#6bd6ff", "#ffb86b"], harbour: ["#ff9f6b", "#6bc9ff", "#ffe36b"], launch: ["#ffffff", "#d6e4ff"], shop: ["#ff5fa8", "#ffd23f", "#5ef0b4", "#ff6a3d"] },
    signs: ["#ff3d7f", "#2fd0ff", "#ffcf3d", "#8a5cff", "#3ddc84"],
  },
  "hand-of-yhwh": {
    sky: ["#d9cdb0", "#efe4c8", "#f7efdc"],
    fog: ["#efe4c8", 120, 480],
    ground: "#c9b892",
    road: "#8a7f6c",
    walk: "#e3d6b8",
    grass: "#a9c08a",
    water: "#8fb0c0",
    lines: "#f7efdc",
    glow: 0.2,
    landmark: "belltower",
    kit: { roof: "hip", tree: "cypress", lamp: "lantern", car: "wagon" },
    roofs: ["#b8603a", "#a8543a", "#c07048", "#8a5a48"],
    quarters: { old: ["#d8a88a", "#c9b08a", "#b8a890", "#d0b8a0"], neon: ["#9a8ab0", "#8a9ab0", "#a08aa0", "#b0a08a"], harbour: ["#a0a8b0", "#b8a888", "#98a098"], launch: ["#e0d8c8", "#c8c0b0"], shop: ["#d87a6a", "#d8b86a", "#7aa8b8", "#a87ab8"] },
    signs: ["#b8483a", "#3a6a8a", "#c8983a", "#6a4a8a", "#4a8a5a"],
  },
  "real-sheep": {
    sky: ["#6f8fb0", "#b8c8d8", "#e8e4dc"],
    fog: ["#c8ccd0", 140, 560],
    ground: "#6a6a5a",
    road: "#3a3a3e",
    walk: "#a8a49c",
    grass: "#5a7a3a",
    water: "#3a5a6a",
    lines: "#e8e0c8",
    glow: 0.3,
    landmark: "mill",
    kit: { roof: "gable", tree: "oak", lamp: "iron", car: "pickup" },
    roofs: ["#4a4e58", "#5a5e66", "#3e424a", "#6a5a52"],
    quarters: { old: ["#8a4a3a", "#9a5a42", "#7a4a3a", "#a87a5a"], neon: ["#5a6470", "#6a7480", "#4a545e", "#7a8088"], harbour: ["#6a5a4a", "#7a6a5a", "#5a5a5a"], launch: ["#b0b0b0", "#909498"], shop: ["#a8483a", "#c8a03a", "#3a6a8a", "#5a7a4a"] },
    signs: ["#c83a2a", "#2a7aa8", "#d8a82a", "#7a4aa8", "#3a9a5a"],
  },
});
export const flavourOf = (id) => flavours[id] || flavours.rocketsheep;

// ---- Display text used by the game module and the card -------------------------
export const eventText = Object.freeze({
  "wool-express": N_("Five parcels, five doors. Slow down by each glowing door to drop its parcel."),
  "lamb-roundup": N_("Six lambs got loose in Ridge Park. Run them down on foot and give each a hug."),
  "harbour-sprint": N_("Two laps round the harbour and Neon Row against Party, Astro and Sunny."),
  "ridge-stunts": N_("Ramps, bowls and air. Points for air time, spins and clean landings."),
  roam: N_("Explore the city. Find Golden Bells, start jobs from the glowing markers."),
});
