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
import { N_ } from "./strings.js?v=410b006c0d88";
import { fleet, handling, buildSpec } from "../../src/paddock.js?v=5be989b87c42";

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
// The four piers of the harbour run south from the shore at these x.
export const piers = Object.freeze([-120, -40, 60, 130]);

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
// The Sheepdog Patrol's kennel: the north-west house of this block in Old Fold.
export const KENNEL = [2, 4];
export const places = Object.freeze({
  pad: [blockCentre(PAD[0]), blockCentre(PAD[1]) + 4],
  bay: [blockCentre(PAD[0]) + 13, blockCentre(PAD[1]) + 10],
  depot: side(DEPOT[0], DEPOT[1], "n"),
  park: [blockCentre(1), blockCentre(1) + 18],
  bowl: [blockCentre(1), blockCentre(0) + 14],
  start: [line(1) + 10, line(6)],
  // The kennel's door, on the pavement of its north side: Old Fold's trees
  // grow along the east and west pavements, so none stands in front of it.
  patrol: side(KENNEL[0], KENNEL[1], "n", -8.5),
});
// The Wool Run's later jobs (chapters 6 to 8): Warehouse 7 on the quay road,
// the loft's street door in Neon Row, and the gate of Brimstone Mill.
export const WAREHOUSE = [2, 5];
export const LOFT = [4, 3];
export const MILL = [5, 5];
export const BOBBIN = [3, 2];
const warehouseDoor = Object.freeze(side(WAREHOUSE[0], WAREHOUSE[1], "s", 8.5));
const loftDoor = Object.freeze(side(LOFT[0], LOFT[1], "w", -8.5));
const millGate = Object.freeze(side(MILL[0], MILL[1], "n", -14));
// Flock Taxi is taken at the Hop rank by the market square: a few steps down
// the pavement from the Hop car there, so E at the marker is not E at the car.
const taxiRank = Object.freeze(side(PLAZA[0], PLAZA[1], "e", 2));
// Mission markers in free roam: event id and where it starts.
export const markers = Object.freeze([
  { event: "wool-express", at: places.depot, name: N_("Post depot"), icon: "✉" },
  { event: "lamb-roundup", at: places.park, name: N_("Lamb pen"), icon: "🐑" },
  { event: "harbour-sprint", at: [line(1) + 4, line(6) - 10], name: N_("Harbour start line"), icon: "🏁" },
  { event: "ridge-stunts", at: places.bowl, name: N_("Stunt bowl"), icon: "★" },
  { event: "flock-taxi", at: taxiRank, name: N_("Hop rank"), icon: "🚕" },
  { event: "runaround", at: places.patrol, name: N_("Patrol kennel"), icon: "🐾" },
  { event: "harbour-drop", at: warehouseDoor, name: N_("Warehouse 7"), icon: "📦" },
  { event: "loft-run", at: loftDoor, name: N_("Loft door"), icon: "🧶" },
  { event: "devils-due", at: millGate, name: N_("Brimstone Mill gate"), icon: "📜" },
]);
// Hop cars: free cars at ranks round the city, for anyone on foot.
export const hopRanks = Object.freeze([
  side(2, 2, "e", -6),
  side(4, 3, "w", 6),
  side(1, 4, "n", 4),
  side(3, 5, "n", -8),
  side(1, 1, "s", -8),
]);

// ---- The Wool Run's places (lowfold-story.js) -------------------------------------
// Brimstone Mill is the big warehouse of the harbour's south-east block, with
// its chimney behind it; the Bobbin is the house across the road from the
// post depot; Warehouse 7 is the small warehouse by the quay road in the
// middle of the harbour; the loft is the top of a tower on the edge of Neon
// Row, looking over Old Fold. The same lots in every universe.
export function storyPlaces(lots = cityLots()) {
  const mill = lots.find((l) => l.bx === MILL[0] && l.bz === MILL[1] && l.w > 20);
  const bobbin = lots.find((l) => l.bx === BOBBIN[0] && l.bz === BOBBIN[1] && l.x < blockCentre(BOBBIN[0]) && l.z > blockCentre(BOBBIN[1]));
  const warehouse = lots.find((l) => l.bx === WAREHOUSE[0] && l.bz === WAREHOUSE[1] && l.x > blockCentre(WAREHOUSE[0]) && l.z > blockCentre(WAREHOUSE[1]));
  const loft = lots.find((l) => l.bx === LOFT[0] && l.bz === LOFT[1] && l.x < blockCentre(LOFT[0]) && l.z < blockCentre(LOFT[1]));
  const kennel = lots.find((l) => l.bx === KENNEL[0] && l.bz === KENNEL[1] && l.x < blockCentre(KENNEL[0]) && l.z < blockCentre(KENNEL[1]));
  return {
    mill,
    bobbin,
    warehouse,
    loft,
    kennel,
    chimney: [blockCentre(MILL[0]), blockCentre(MILL[1]) + 0.25],
    // Sheep Devil's boat lies along the east pier; the quay at the pier's head is where he runs to.
    boat: [piers[3] + 6.5, SHORE + 15],
    pier: [piers[3], line(BLOCKS)],
    // Sheep Devil keeps watch on the pavement in front of his mill.
    devil: [mill.x - 6, mill.z - mill.d / 2 - 1.1],
    // Urze by the Bobbin's door, on the road side.
    urze: [bobbin.x - 2.4, bobbin.z + bobbin.d / 2 + 0.9],
  };
}
// Where each job's giver waits: beside the marker, clear of the pavement's walkers.
export const stands = Object.freeze({
  "wool-express": Object.freeze([places.depot[0] + 2.6, places.depot[1] + 2.6]),
  "lamb-roundup": Object.freeze([places.park[0] + 2.6, places.park[1] - 2.4]),
  "harbour-sprint": Object.freeze([line(1) + 9.7, line(6) - 9.8]),
  "ridge-stunts": Object.freeze([places.bowl[0] + 2.6, places.bowl[1] - 0.6]),
  "harbour-drop": Object.freeze([warehouseDoor[0] + 2.6, warehouseDoor[1] - 1.3]),
  "loft-run": Object.freeze([loftDoor[0] + 1.3, loftDoor[1] + 2.6]),
  "devils-due": Object.freeze([millGate[0] + 2.6, millGate[1] + 1.9]),
  "flock-taxi": Object.freeze([taxiRank[0] - 2.6, taxiRank[1] + 1.6]),
  runaround: Object.freeze([places.patrol[0] + 2.6, places.patrol[1] + 1.3]),
});
// Two of the cars in traffic are Brimstone's red vans.
export const redVans = Object.freeze([3, 11]);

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
 * The last hangs in the market square, PLAZA_BELL metres towards the sea from
 * its middle: every universe's landmark stands in the middle (the widest, The
 * RocketSheep's fountain, reaches 5.5 m from it), and a bell inside a landmark
 * could not be seen. The bells' names and hints for the passport are in
 * lowfold-bells.js, in the same order.
 */
export const PLAZA_BELL = 8.5;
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
    [blockCentre(PLAZA[0]), 1, blockCentre(PLAZA[1]) + PLAZA_BELL],
  ];
}
// A bell is taken by touching it: within reach of the middle of a sheep on
// foot, or of a car (0.8 m over where either stands). A car reaches further,
// being longer than a sheep.
export const bellReach = Object.freeze({ foot: 1.8, car: 2.6 });
/** The bells (their indexes) that a body standing or flying at (x, y, z) touches. */
export function bellsNear(list, x, y, z, reach = bellReach.foot) {
  const near = [];
  list.forEach((b, k) => Math.hypot(x - b[0], y + 0.8 - b[1], z - b[2]) <= reach && near.push(k));
  return near;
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

// ---- The Wool Run's later jobs (lowfold-story.js, chapters 6 to 8) -------------------
const loop = (x0, z0, x1, z1) => Object.freeze([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map((p) => Object.freeze(p)));

// Harbour Drop: Captain Brine's six bales, left along the harbour in the fog.
// A car carries three, and all six go to Warehouse 7. Three red vans drive
// their rounds; a van that comes up against a loaded car shakes one bale
// loose, and it goes back to where it lay.
export const drop = Object.freeze({
  limit: 170,
  silver: 115,
  gold: 85,
  carry: 3,
  reach: 3.6,
  unload: 6.5,
  unloadSpeed: 7,
  shake: 3,
  calm: 3.5,
  door: warehouseDoor,
  // Four at the heads of the piers, two off the cart in the lane behind the warehouses.
  bales: Object.freeze(
    [...piers.map((x) => [x, line(6) + 5]), [blockCentre(0), line(5) + 3.5], [blockCentre(4), line(5) + 3.5]].map((p) => Object.freeze(p)),
  ),
  // Each van: metres a second, the side of the road it keeps, where on its
  // round it starts, and the round itself (a closed path, see pathAt).
  vans: Object.freeze([
    Object.freeze({ v: 12.5, lane: 3.5, s: 150, path: loop(line(0), line(5), line(3), line(6)) }),
    Object.freeze({ v: 13.5, lane: 3.5, s: 40, path: loop(line(3), line(5), line(6), line(6)) }),
    Object.freeze({ v: 11.5, lane: -3.5, s: 20, path: loop(line(2), line(5), line(4), line(6)) }),
  ]),
});
export function dropTier(delivered, time) {
  if (delivered < drop.bales.length) return 0;
  return time <= drop.gold ? 3 : time <= drop.silver ? 2 : 1;
}
/** Where a van on its round is: the path's point, moved to the van's side of the road. */
export function vanAt(van, s) {
  const q = pathAt(s, van.path);
  return { x: q.x + Math.cos(q.yaw) * van.lane, z: q.z - Math.sin(q.yaw) * van.lane, yaw: van.v < 0 ? q.yaw + Math.PI : q.yaw };
}
/** A fresh Harbour Drop: where each bale is ("out", "car" or "in"), what the car carries, the vans. */
export function dropStart() {
  return { bales: drop.bales.map(() => "out"), load: [], done: 0, calm: 0, vans: drop.vans.map((v) => ({ s: v.s, ...vanAt(v, v.s) })) };
}
/**
 * One step of Harbour Drop. `car` is the runner's car ({ x, z, speed }), or
 * null while the runner is on foot. The vans drive on, easing off in corners;
 * a bale within reach comes aboard, three at most; a van that comes up
 * against a loaded car shakes the last bale back to where it lay; a slow car
 * at the warehouse door unloads all it carries. Returns what happened, in
 * order: { got: bale }, { lost: bale, van } or { unloaded: how many }.
 */
export function dropStep(d, dt, car) {
  const out = [];
  d.calm = Math.max(0, d.calm - dt);
  d.vans.forEach((v, k) => {
    const van = drop.vans[k];
    const here = pathAt(v.s, van.path), ahead = pathAt(v.s + 14, van.path);
    const corner = Math.abs(Math.atan2(Math.sin(ahead.yaw - here.yaw), Math.cos(ahead.yaw - here.yaw))) > 0.3;
    v.s += van.v * (corner ? 0.72 : 1) * dt;
    Object.assign(v, vanAt(van, v.s));
  });
  if (!car) return out;
  drop.bales.forEach(([x, z], i) => {
    if (d.bales[i] !== "out" || d.load.length >= drop.carry || Math.hypot(x - car.x, z - car.z) > drop.reach) return;
    d.bales[i] = "car";
    d.load.push(i);
    out.push({ got: i });
  });
  d.vans.forEach((v, k) => {
    if (!d.load.length || d.calm > 0 || Math.hypot(v.x - car.x, v.z - car.z) > drop.shake) return;
    const i = d.load.pop();
    d.bales[i] = "out";
    d.calm = drop.calm;
    out.push({ lost: i, van: k });
  });
  if (d.load.length && Math.abs(car.speed) < drop.unloadSpeed && Math.hypot(drop.door[0] - car.x, drop.door[1] - car.z) < drop.unload) {
    const n = d.load.length;
    for (const i of d.load) d.bales[i] = "in";
    d.load.length = 0;
    d.done += n;
    out.push({ unloaded: n });
  }
  return out;
}

// Loft Run: six skeins from the loft over the roofs to six skylights, on foot
// with the jetpack. The skylights are the same six roofs in every universe;
// each sits on that universe's roof (on the ridge, where there is one).
export const loft = Object.freeze({
  limit: 130,
  silver: 85,
  gold: 60,
  reach: 2.6,
  door: loftDoor,
  // The middles of six roofs, from the edge of Neon Row across Old Fold to the Bobbin.
  stops: Object.freeze([[35.5, 36], [18.5, 72.5], [-18.5, 72.5], [-18.5, 35.5], [-14.5, -14.5], [18.5, -18.5]].map((p) => Object.freeze(p))),
});
/** The run in a universe: the start on the loft's roof and the six skylights, each [x, y, z]. */
export function loftRoute(lots = cityLots(), roof = "flat") {
  const on = (x, z) => {
    const l = lotAt(lots, x, z);
    return [x, l.h + roofAt(l, x, z, roof), z];
  };
  const top = storyPlaces(lots).loft;
  return { start: on(top.x, top.z), stops: loft.stops.map(([x, z]) => on(x, z)) };
}
/** Is a sheep at p ({ x, y, z }) standing at this skylight ([x, y, z])? In the street below does not count. */
export const loftAt = (stop, p) => Math.hypot(stop[0] - p.x, stop[2] - p.z) < loft.reach && Math.abs(p.y - stop[1]) < 1.5;
export function loftTier(done, time) {
  if (done < loft.stops.length) return 0;
  return time <= loft.gold ? 3 : time <= loft.silver ? 2 : 1;
}

// Devil's Due: Sheep Devil bolts from his mill for his boat with the licence
// and the ledger, the long way round. Each time the runner's car comes up to
// his bumper a page shakes loose and he finds a little more speed; with four
// pages gone the van is out of puff. If he drives the whole way, he sails.
// Two red vans come the other way on his road.
const legs = (path, n) => path.slice(0, n).reduce((L, a, i) => L + Math.hypot(path[i + 1][0] - a[0], path[i + 1][1] - a[1]), 0);
export const duePath = Object.freeze(
  [
    [line(5), line(5)],
    [line(1), line(5)],
    [line(1), line(2)],
    [line(4), line(2)],
    [line(4), line(4)],
    [line(6), line(4)],
    [line(6), line(6)],
    [line(5), line(6)],
  ].map((p) => Object.freeze(p)),
);
export const due = Object.freeze({
  pages: 4,
  reach: 3.6,
  solid: 2.8,
  calm: 3,
  surge: 1.45,
  surgeFor: 2,
  speeds: Object.freeze([19, 20, 21, 22]),
  corner: 0.72,
  lead: 42,
  // Metres from the mill gate to the pier where his boat waits: once round,
  // then six more legs and along the quay to the pier's head.
  run: pathLength(duePath) + legs(duePath, 6) + (line(6) - piers[3]),
  silver: 60,
  gold: 42,
  gate: millGate,
  vans: Object.freeze([Object.freeze({ v: -12, lane: -3.5, s: 420, path: duePath }), Object.freeze({ v: -13, lane: -3.5, s: 800, path: duePath })]),
});
/**
 * One step of Sheep Devil's van: `d` is { s, pages, surge, calm } (metres
 * driven, pages lost, seconds of surge and of calm left). He eases off in
 * corners like any rival. Returns where the van is.
 */
export function dueStep(d, dt) {
  if (d.pages < due.pages) {
    const here = pathAt(d.s, duePath), ahead = pathAt(d.s + 14, duePath);
    const corner = Math.abs(Math.atan2(Math.sin(ahead.yaw - here.yaw), Math.cos(ahead.yaw - here.yaw))) > 0.3;
    const v = due.speeds[Math.min(d.pages, due.speeds.length - 1)] * (d.surge > 0 ? due.surge : 1) * (corner ? due.corner : 1);
    d.s = Math.min(due.run, d.s + v * dt);
    d.v = v;
  } else d.v = Math.max(0, (d.v || 0) - 14 * dt), (d.s += d.v * dt);
  d.surge = Math.max(0, d.surge - dt);
  d.calm = Math.max(0, d.calm - dt);
  return pathAt(d.s, duePath);
}
/** The runner's car has come up to his bumper: a page goes, unless he is still shaken from the last. */
export function dueTag(d) {
  if (d.calm > 0 || d.pages >= due.pages) return false;
  d.pages++;
  d.calm = due.calm;
  d.surge = d.pages < due.pages ? due.surgeFor : 0;
  return true;
}
/** His van is solid: a car that runs into it (at q, from dueStep) is pushed back and held to just under his speed. */
export function dueBump(d, q, c) {
  const dx = c.x - q.x, dz = c.z - q.z, g = Math.hypot(dx, dz);
  if (g >= due.solid || g === 0) return false;
  c.x += (dx / g) * (due.solid - g);
  c.z += (dz / g) * (due.solid - g);
  c.speed = Math.min(c.speed, (d.v || 0) * 0.9);
  return true;
}
export function dueTier(pages, time) {
  if (pages < due.pages) return 0;
  return time <= due.gold ? 3 : time <= due.silver ? 2 : 1;
}

// ---- Flock Taxi ------------------------------------------------------------------
// Six fares in a fixed order, each from one kerb to another, round all five
// quarters. Traffic keeps right, and every kerb is on the right of a car that
// comes to it with the traffic, so no fare asks for a stop on the wrong side
// of the road. A stop is the car within `reach` of the kerb and nearly still.
// With a fare aboard a bump costs `jolt` seconds on the clock: passengers
// knit, and a jolt drops a stitch.
export const taxi = Object.freeze({
  limit: 240,
  silver: 160,
  gold: 120,
  reach: 6.5,
  stopSpeed: 3,
  jolt: 3,
  calm: 1.5,
  edge: 1.15,
  rank: taxiRank,
  // In the southbound lane up the road from the rank, the first fare a few lengths ahead.
  start: Object.freeze({ x: line(PLAZA[0] + 1) - LANE, z: taxiRank[1] - 15, yaw: 0 }),
  fares: Object.freeze(
    [
      { who: "truffle", from: side(2, 2, "e", 4), to: side(4, 2, "w", 4), place: N_("Neon Row") },
      { who: "aria", from: side(4, 2, "n", -4), to: millGate, place: N_("Brimstone Mill gate") },
      { who: "kepler", from: side(5, 5, "e", 0), to: side(1, 1, "s", 8), place: N_("Ridge Park") },
      { who: "pogo", from: side(1, 1, "w", -6), to: side(4, 0, "w", 4), place: N_("Groundlift") },
      { who: "morel", from: side(4, 0, "n", 0), to: side(3, 2, "s", -8.5), place: N_("The Bobbin") },
      { who: "postie", from: side(2, 2, "s", 6), to: side(1, 5, "s", -10), place: N_("Harbour start line") },
    ].map((f) => Object.freeze({ ...f, from: Object.freeze(f.from), to: Object.freeze(f.to) })),
  ),
});
/** A shift that has not started: `n` fares done, nobody aboard, no jolts yet. */
export const taxiStart = () => ({ n: 0, aboard: false, jolts: 0, calm: 0 });
/** Where the cab is wanted now: the next fare's kerb, or where the fare aboard is going. Null when the shift is done. */
export function taxiGoal(s) {
  const f = taxi.fares[s.n];
  return f ? (s.aboard ? f.to : f.from) : null;
}
/** The lane beside a kerb: where a car that keeps right stops for it, and the way it faces there. */
export function taxiStop(kerb) {
  const [ix, dx] = nearestLine(kerb[0]), [iz, dz] = nearestLine(kerb[1]);
  // The kerb's road is the nearer one; the lane is the half of it on the kerb's side.
  if (dx < dz) {
    const west = kerb[0] < line(ix);
    return { x: line(ix) + (west ? -LANE : LANE), z: kerb[1], yaw: west ? 0 : Math.PI };
  }
  const north = kerb[1] < line(iz);
  return { x: kerb[0], z: line(iz) + (north ? -LANE : LANE), yaw: north ? -Math.PI / 2 : Math.PI / 2 };
}
/**
 * Where a fare stands at a kerb: `edge` metres toward the lane, at the
 * pavement's edge and off the line the walkers keep, facing the road.
 */
export function taxiWait(kerb) {
  const stop = taxiStop(kerb), d = Math.hypot(stop.x - kerb[0], stop.z - kerb[1]);
  const ux = (stop.x - kerb[0]) / d, uz = (stop.z - kerb[1]) / d;
  return { x: kerb[0] + ux * taxi.edge, z: kerb[1] + uz * taxi.edge, yaw: Math.atan2(ux, uz) };
}
/**
 * One step of the shift: `car` is { x, z, speed } (null on foot). A cab that
 * stops at the kerb it is wanted at takes the fare aboard or sets it down.
 * Returns what happened: [{ pick: n }] or [{ drop: n }].
 */
export function taxiStep(s, dt, car) {
  s.calm = Math.max(0, s.calm - dt);
  const goal = taxiGoal(s);
  if (!goal || !car) return [];
  if (Math.hypot(car.x - goal[0], car.z - goal[1]) > taxi.reach || Math.abs(car.speed) > taxi.stopSpeed) return [];
  if (!s.aboard) return (s.aboard = true), [{ pick: s.n }];
  s.aboard = false;
  return [{ drop: s.n++ }];
}
/** The cab bumped into something: with a fare aboard that is a dropped stitch, unless the last one was a moment ago. */
export function taxiJolt(s) {
  if (!s.aboard || s.calm > 0) return false;
  s.jolts++;
  s.calm = taxi.calm;
  return true;
}
/** The clock a shift is graded on: the time driven and `jolt` seconds for every dropped stitch. */
export const taxiTime = (s, time) => time + s.jolts * taxi.jolt;
export function taxiTier(fares, time) {
  if (fares < taxi.fares.length) return 0;
  return time <= taxi.gold ? 3 : time <= taxi.silver ? 2 : 1;
}

// ---- Fuss and the Sheepdog Patrol (free roam) ----------------------------------
export const fuss = Object.freeze({ max: 3, bump: 0.6, pavement: 0.25, cool: 8, decay: 0.2, catch: 3 });
/** Add fuss, kept between 0 and the maximum. */
export const addFuss = (f, n) => Math.max(0, Math.min(fuss.max, f + n));

// ---- How a patrol car finds its way ----------------------------------------------
// A patrol car steers straight at whoever it is after while nothing stands in
// the way. When buildings do, it makes for the corner that gives the shorter
// way round them, so nobody shakes the Patrol off by parking behind a house.
// Buildings that no car fits between count as one obstacle.
const CAR = 1.4; // a car's radius against walls: what the city pushes cars out of buildings by
export const hunt = Object.freeze({
  clear: 1, // a wall this close to the straight line is in the way
  out: 1.9, // how far out from a corner the car aims, to pass it
  at: 0.9, // this near that point, the corner is behind it
  scrape: 9, // the speed a wall slows a patrol car to
  near: 12, // this close to what it steers at, a car slows to turn tightly
  accel: 12,
});
const turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Where along the way from a to b a box, grown by r, is first met (0 to 1), or null.
function meets(box, r, ax, az, bx, bz) {
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[ax, bx - ax, box.x0 - r, box.x1 + r], [az, bz - az, box.z0 - r, box.z1 + r]]) {
    if (Math.abs(d) < 1e-9) {
      // Along a wall: just `r` away still meets it, so the gap between two houses is no way through.
      if (p < lo || p > hi) return null;
      continue;
    }
    const u = (lo - p) / d, v = (hi - p) / d;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
    if (t0 >= t1) return null;
  }
  return t0;
}
// The first of these boxes on the way from a to b, or null.
function firstMet(boxes, ax, az, bx, bz) {
  let first = null, at = Infinity;
  for (const b of boxes) {
    const m = meets(b, hunt.clear, ax, az, bx, bz);
    if (m !== null && m < at) (first = b), (at = m);
  }
  return first;
}
/**
 * The city as a car finds its way through it: `walls` is every lot as a box
 * { x0, x1, z0, z1 }, and `blocks` is what a car must drive round, where lots
 * that no car fits between are one box (a block of four houses is one, the
 * market square's four shops are four).
 */
export function carWays(lots = cityLots()) {
  const walls = lots.map((l) => Object.freeze({ x0: l.x - l.w / 2, x1: l.x + l.w / 2, z0: l.z - l.d / 2, z1: l.z + l.d / 2 }));
  const blocks = [...walls], gap = CAR * 2;
  for (let again = true; again; ) {
    again = false;
    join: for (let i = 0; i < blocks.length; i++)
      for (let j = i + 1; j < blocks.length; j++) {
        const a = blocks[i], b = blocks[j];
        if (a.x0 - gap >= b.x1 || b.x0 - gap >= a.x1 || a.z0 - gap >= b.z1 || b.z0 - gap >= a.z1) continue;
        blocks[i] = Object.freeze({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) });
        blocks.splice(j, 1);
        again = true;
        break join;
      }
  }
  return Object.freeze({ lots, walls: Object.freeze(walls), blocks: Object.freeze(blocks) });
}
// The way round one block from (fx, fz) to (tx, tz): the corner to make for
// first, as [x, z]. A block has four corners; the shortest way round passes
// one of them, or two that share a side.
function roundBlock(b, fx, fz, tx, tz) {
  const o = hunt.out, r = hunt.clear;
  // In ring order, so each corner's neighbours are the ones before and after it.
  const cs = [[b.x0 - o, b.z0 - o], [b.x1 + o, b.z0 - o], [b.x1 + o, b.z1 + o], [b.x0 - o, b.z1 + o]];
  // A point within the block's edge (a car in a yard, or hard against a wall) counts from the nearest face.
  const outside = (x, z) => {
    const w = x - (b.x0 - r), e = b.x1 + r - x, n = z - (b.z0 - r), s = b.z1 + r - z;
    const m = Math.min(w, e, n, s);
    if (m <= 0) return [x, z];
    return m === w ? [x - w - 0.01, z] : m === e ? [x + e + 0.01, z] : m === n ? [x, z - n - 0.01] : [x, z + s + 0.01];
  };
  const [ax, az] = outside(fx, fz), [gx, gz] = outside(tx, tz);
  const sees = (x, z, c) => meets(b, r, x, z, c[0], c[1]) === null;
  const far = (x, z, c) => Math.hypot(c[0] - x, c[1] - z);
  // From each corner on to the goal: straight there if the goal is in sight of it.
  const on = cs.map((c) => (sees(gx, gz, c) ? far(gx, gz, c) : Infinity));
  const by = (i, s) => far(cs[i][0], cs[i][1], cs[(i + s) % 4]) + on[(i + s) % 4];
  let best = null, cost = Infinity;
  const take = (c, k) => k < cost && ((cost = k), (best = c));
  for (let i = 0; i < 4; i++) {
    if (!sees(ax, az, cs[i])) continue;
    const near = far(ax, az, cs[i]);
    // Already at this corner: on to the goal, or to the neighbour that leads there.
    if (near < hunt.at) take([gx, gz], near + on[i]), take(cs[(i + 1) % 4], near + by(i, 1)), take(cs[(i + 3) % 4], near + by(i, 3));
    else take(cs[i], near + Math.min(on[i], by(i, 1), by(i, 3)));
  }
  return best;
}
/**
 * Where a car at `from` should steer to reach `to` (both { x, z }): at `to`
 * itself while no wall is in the way, else at the corner of the block in the
 * way that gives the shorter way round. `ways` is carWays().
 */
export function chaseAim(ways, from, to) {
  if (!firstMet(ways.walls, from.x, from.z, to.x, to.z)) return to;
  let x = to.x, z = to.z;
  for (let k = 0; k < 4; k++) {
    const b = firstMet(ways.blocks, from.x, from.z, x, z);
    const c = b && roundBlock(b, from.x, from.z, x, z);
    if (!c || (c[0] === x && c[1] === z)) break;
    [x, z] = c;
  }
  return { x, z };
}
/**
 * One step of a patrol car `c` hunting `to`: it steers by chaseAim, eases off
 * for a sharp turn like any rival, and a wall slows it. With `hold` it brakes
 * to a stop instead. Returns how far it is from `to`.
 */
export function chaseStep(c, dt, to, spec, ways, hold = false) {
  const d = Math.hypot(to.x - c.x, to.z - c.z);
  let gas = c.speed > 0.5 ? -1 : 0, steer = 0;
  if (!hold) {
    const aim = chaseAim(ways, c, to);
    const off = turned(Math.atan2(aim.x - c.x, aim.z - c.z) - c.yaw), sharp = Math.abs(off);
    steer = Math.max(-1, Math.min(1, -off * 2));
    // Close to what it steers at, a car slows right down to turn inside its own circle: it never orbits.
    const near = Math.hypot(aim.x - c.x, aim.z - c.z) < hunt.near;
    gas = sharp > 1 ? (c.speed > (near ? 3.5 : 8) ? -1 : 0.5) : sharp > 0.45 ? (c.speed > (near ? 5 : 15) ? -0.4 : 0.8) : d > 6 ? 1 : 0.2;
  }
  driveStep(c, dt, { gas, steer }, spec);
  if (pushOut(ways.lots, c, CAR, 0)) c.speed = Math.min(c.speed, hunt.scrape);
  clampCity(c, 1);
  return d;
}

// ---- How close two cars are -------------------------------------------------------
// For the Patrol a car is two circles along its length, so a patrol car pulls
// up bumper to bumper or flank to flank with the car it has caught, not a
// metre inside it.
const NOSE = 1.05; // each circle's centre, this far along the car from its middle
const GIRTH = 1.1; // each circle's radius: half a car's width and a little
// The two circles, one of each car, that are nearest each other: the gap
// between them, and the way from b's to a's (x, z, one metre long).
function nearest(a, b) {
  const ax = Math.sin(a.yaw) * NOSE, az = Math.cos(a.yaw) * NOSE, bx = Math.sin(b.yaw) * NOSE, bz = Math.cos(b.yaw) * NOSE;
  let d = Infinity, x = 0, z = 0;
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const dx = a.x + ax * i - b.x - bx * j, dz = a.z + az * i - b.z - bz * j, h = Math.hypot(dx, dz);
      if (h < d) (d = h), (x = dx), (z = dz);
    }
  // One circle exactly on another: a is backed out the way it came.
  if (d < 1e-6) return { gap: -GIRTH * 2, x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) };
  return { gap: d - GIRTH * 2, x: x / d, z: z / d };
}
/** The gap between two cars { x, z, yaw } in metres: 0 when they touch, less when one is inside the other. */
export const carGap = (a, b) => nearest(a, b).gap;
/**
 * Car `c` has driven into car `p`: it is put back, straight away from the
 * part of `p` it met, until they only touch, and keeps `keep` of its speed
 * (a patrol car stops). Returns true when it had.
 */
export function pullUp(c, p, keep = 0) {
  let met = false;
  for (let k = 0; k < 6; k++) {
    const n = nearest(c, p);
    if (n.gap >= 0) break;
    (c.x += n.x * (0.02 - n.gap)), (c.z += n.z * (0.02 - n.gap));
    met = true;
  }
  if (met) c.speed *= keep;
  return met;
}

// ---- The Runaround (the Sheepdog Patrol's training drill) -----------------------
// Sergeant Sheltie's three rookies need practice at herding, and the runner
// is the practice. For `limit` seconds, at the wheel of their own car, the
// runner keeps out of reach: a rookie whose car comes within `reach` metres
// of theirs (carGap) has herded them: a friendly woof, and both cars stop.
// Then every rookie stays where it is for `rest` seconds and until the
// runner is `gap` metres clear of them all, or `wait` seconds at the most,
// so a herd costs its points and no more. The
// first rookie starts on the runner's tail; the others drive in from
// crossings some way off, each from another side. A rookie's car is the
// runner's own car, a little slower: `pace` of its top speed and `accel` of
// its pull. Each rookie is quicker than the last, and the later two make for
// where the runner is going, not where the runner is. The result is points:
// `points`, less `each` for every herd.
export const drill = Object.freeze({
  limit: 80,
  reach: 0.4,
  rest: 3,
  gap: 25,
  wait: 8,
  points: 1000,
  each: 100,
  bronze: 400,
  silver: 700,
  gold: 1000,
  accel: 0.9,
  // The crossings a rookie may drive in from: this far from the runner, no nearer and no further.
  enter: Object.freeze([45, 95]),
  // A runner faster than `moving` has a road ahead: no rookie drives in within `front` (radians) of it.
  moving: 5,
  front: 1.3,
  // When each rookie joins, its top speed beside the runner's car, and how many seconds ahead of the runner it aims.
  rookies: Object.freeze([Object.freeze({ at: 0, pace: 0.82, lead: 0 }), Object.freeze({ at: 20, pace: 0.88, lead: 0.7 }), Object.freeze({ at: 40, pace: 0.94, lead: 1.4 })]),
  kennel: places.patrol,
  // Outside the kennel, in the eastbound lane; the first rookie waits a few lengths behind.
  start: Object.freeze({ x: places.patrol[0] + 4, z: line(KENNEL[1]) + LANE, yaw: Math.PI / 2 }),
  tail: 40,
});
const rookie = (k, at) => ({ k, x: at.x, z: at.z, y: 0, yaw: at.yaw, speed: 0, slip: 0, meter: 1, air: false });
/** A drill that has not begun: no herds yet, and the first rookie on the runner's tail. */
export function drillStart() {
  const { x, z, yaw } = drill.start;
  return { herds: 0, held: null, cars: [rookie(0, { x: x - Math.sin(yaw) * drill.tail, z: z - Math.cos(yaw) * drill.tail, yaw })] };
}
/**
 * Where rookie k drives into the drill: a crossing of two roads within
 * `enter` of the runner `p`, facing the runner. Each rookie comes from
 * another side, the first of them from the middle of the city, and never
 * from the road ahead of a runner on the move: a rookie that appears in the
 * windscreen is no fair herd.
 */
export function drillEnter(k, p) {
  const want = Math.atan2(-p.x, -p.z) + (k * 2 * Math.PI) / 3;
  const going = Math.abs(p.speed) > drill.moving ? p.yaw + (p.speed < 0 ? Math.PI : 0) : null;
  let best = null, cost = Infinity;
  for (let i = 0; i <= BLOCKS; i++)
    for (let j = 0; j <= BLOCKS; j++) {
      const x = line(i), z = line(j), d = Math.hypot(x - p.x, z - p.z);
      if (d < drill.enter[0] || d > drill.enter[1]) continue;
      const way = Math.atan2(x - p.x, z - p.z);
      // A crossing in front of the runner is the last choice.
      const front = going !== null && Math.abs(turned(way - going)) < drill.front ? 10 : 0;
      const c = Math.abs(turned(way - want)) + d / 1000 + front;
      if (c < cost) (cost = c), (best = { x, z, yaw: Math.atan2(p.x - x, p.z - z) });
    }
  return best;
}
/**
 * One step of the drill. `p` is the runner's car { x, z, yaw, speed }, `spec`
 * its { top, accel } and `ways` carWays(). Rookies whose time has come drive
 * in, each hunts the runner, and one within reach herds them. Returns what
 * happened: { join: k } for a rookie driving in and { herd: k } for a herd
 * (the caller stops the runner's car).
 */
export function drillStep(s, dt, time, p, spec, ways) {
  const out = [];
  drill.rookies.forEach((r, k) => {
    if (k < s.cars.length || time < r.at) return;
    s.cars.push(rookie(k, drillEnter(k, p)));
    out.push({ join: k });
  });
  const off = (c) => Math.hypot(p.x - c.x, p.z - c.z);
  // After a herd the rookies stay put: for a moment, then until the runner is clear of them, but not for ever.
  if (s.held !== null) {
    s.held += dt;
    if (s.held >= drill.wait || (s.held >= drill.rest && s.cars.every((c) => off(c) >= drill.gap))) s.held = null;
  }
  for (const c of s.cars) {
    const r = drill.rookies[c.k];
    // Where the runner will be in `lead` seconds, if that is open ground and the rookie is not nearly there.
    let to = p;
    const ahead = Math.abs(p.speed) * r.lead;
    if (ahead > 0 && off(c) > ahead) {
      const spot = clampCity({ x: p.x + Math.sin(p.yaw) * p.speed * r.lead, z: p.z + Math.cos(p.yaw) * p.speed * r.lead }, 1);
      if (!lotAt(ways.lots, spot.x, spot.z, CAR)) to = spot;
    }
    chaseStep(c, dt, to, { top: spec.top * r.pace, accel: spec.accel * drill.accel }, ways, s.held !== null);
  }
  // Rookies keep off each other's bumpers: two that meet are each put back half
  // the way, and one that drove into the other slows to the other's pace.
  const into = (c, x, z) => (Math.sin(c.yaw) * x + Math.cos(c.yaw) * z) * Math.sign(c.speed) > 0.5;
  const apart = () => {
    let met = false;
    for (const a of s.cars)
      for (const b of s.cars) {
        const n = a.k < b.k ? nearest(a, b) : null;
        if (!n || n.gap >= 0) continue;
        const push = -n.gap / 2, pace = Math.min(Math.abs(a.speed), Math.abs(b.speed));
        (a.x += n.x * push), (a.z += n.z * push), (b.x -= n.x * push), (b.z -= n.z * push);
        if (into(a, -n.x, -n.z)) a.speed = Math.sign(a.speed) * pace;
        if (into(b, n.x, n.z)) b.speed = Math.sign(b.speed) * pace;
        met = true;
      }
    return met;
  };
  for (let k = 0; k < 3 && apart(); k++);
  if (s.held === null) {
    const c = s.cars.find((c) => carGap(c, p) < drill.reach);
    // A herd: the rookie pulls up by the runner's car.
    if (c) s.herds++, (s.held = 0), (c.speed = 0), out.push({ herd: c.k });
  }
  // No rookie drives into the runner's car, or is pushed into it by the one
  // behind: one that reaches it stops at the bumper, and the queue behind it settles.
  for (let k = 0; ; k++) {
    let met = false;
    for (const c of s.cars) met = pullUp(c, p) || met;
    if (!met || k === 3 || !apart()) break;
  }
  return out;
}
export const drillPoints = (herds) => Math.max(0, drill.points - herds * drill.each);
/** The medal for a drill seen through to the end: gold for never herded. */
export function drillTier(herds, time) {
  if (time < drill.limit) return 0;
  const points = drillPoints(herds);
  return points >= drill.gold ? 3 : points >= drill.silver ? 2 : points >= drill.bronze ? 1 : 0;
}

// ---- The player's own things -------------------------------------------------------
// The city is played with what the player already has: the garage car they
// built (its paint and look, its six parts and its tuning), the gear they wear
// and the trail of their rocket. Nothing here is new to buy, and nothing is
// taken away: a player with none of it drives the stock car and runs on bare
// hooves, as before.

const street = (key) => fleet.find((r) => r.key === key && !r.ship) || fleet[0];
const STOCK = Object.freeze([0, 0, 0, 0, 0, 0]);
const whole = (list, lo, hi) => STOCK.map((_, i) => (Number.isInteger(list?.[i]) ? Math.max(lo, Math.min(hi, list[i])) : 0));
const hex = (c, d) => (typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c) ? c : d);

// The garage's nine look rows, in its order, by the names the city uses.
export const carLooks = Object.freeze({
  finish: Object.freeze(["gloss", "satin", "chrome"]),
  graphics: Object.freeze(["clean", "twin", "offset", "circuit"]),
  aero: Object.freeze(["stock", "sport", "wide"]),
  wing: Object.freeze(["bare", "lip", "track", "split"]),
  wheels: Object.freeze(["star", "turbine", "mesh", "disc"]),
  ride: Object.freeze(["low", "standard", "high"]),
  glow: Object.freeze(["off", "soft", "neon"]),
  glass: Object.freeze(["smoke", "ice", "gold"]),
  lamps: Object.freeze(["white", "mint", "amber", "pink"]),
});
const lookRows = Object.keys(carLooks);
const lookStock = Object.freeze([0, 1, 1, 2, 0, 1, 1, 0, 0]);
const glassTints = Object.freeze({ smoke: "#172643", ice: "#204e74", gold: "#763524" });
const lampTints = Object.freeze({ white: "#e1fbff", mint: "#4bffb5", amber: "#ffbb40", pink: "#ff71ef" });

/** What a garage build looks like on a city car, by name, with its colours. */
export function carLook(key, build = {}) {
  const f = street(key);
  const out = {};
  lookRows.forEach((row, i) => {
    const v = build?.look?.[i];
    out[row] = carLooks[row][Number.isInteger(v) && v >= 0 && v < carLooks[row].length ? v : lookStock[i]];
  });
  return {
    ...out,
    paint: hex(build?.paint, f.paint),
    accent: hex(build?.accent, f.id === 0 ? "#ffe36e" : "#e6fcff"),
    glowColour: hex(build?.glow, "#37ffee"),
    metal: hex(build?.metal, "#c0c6d7"),
    glassColour: glassTints[out.glass],
    lampColour: lampTints[out.lamps],
  };
}

/**
 * A street car as the city drives it: half its track top speed in town, and
 * handling in the proportions the garage's own sums give its parts and tuning
 * (src/paddock.js `handling`), so the car built there is the car driven here.
 * Without a build it is the stock car (every ratio 1, no look of its own).
 */
export function carSpec(key, build = null) {
  const f = street(key);
  const rank = whole(build?.rank, 0, 3), tune = whole(build?.tune, -5, 5);
  const stock = handling({ id: f.id, rank: STOCK, tune: STOCK });
  const h = handling({ id: f.id, rank, tune });
  const k = (n) => h[n] / stock[n];
  return {
    key: f.key,
    name: f.name,
    paint: hex(build?.paint, f.paint),
    top: (f.top / 3.6) * 0.5 * k("top"),
    accel: f.accel * 0.85 * k("accel"),
    grip: k("grip"),
    brake: k("brake"),
    tank: k("tank"),
    charge: k("charge"),
    boost: k("boost"),
    slide: k("slide"),
    rank,
    tune,
    look: build ? carLook(f.key, build) : null,
  };
}

/**
 * The player's build of a car. The garage keeps two records: the island's (the
 * save: the car and the parts bought for Wool, and the build it had when the
 * save was made) and the classic workshop's (paint, look and tuning, in the
 * classic game's own storage on this device). Paint, look and tuning come from
 * the workshop where it has the car, otherwise from the save; the parts are
 * always the save's, the one record the Wool ledger writes.
 */
export function ownBuild(key, saved = null, classic = null) {
  const f = street(key);
  const mine = saved && typeof saved === "object" ? saved : {};
  const cars = classic && typeof classic === "object" && classic.cars && typeof classic.cars === "object" ? classic.cars : {};
  const theirs = Object.hasOwn(cars, f.key) && cars[f.key] && typeof cars[f.key] === "object" ? cars[f.key] : null;
  const b = buildSpec(f.id, theirs || mine);
  b.rank = whole(mine.rank, 0, 3);
  return b;
}

/** One step of arcade car handling. Pure, so Node tests can drive it. */
export function driveStep(c, dt, i, spec) {
  const grip = spec.grip ?? 1, brake = spec.brake ?? 1, tank = spec.tank ?? 1, charge = spec.charge ?? 1, surge = spec.boost ?? 1, slide = spec.slide ?? 1;
  const boost = !!(i.boost && c.meter > 0);
  const top = spec.top * (boost ? 1.35 * surge : 1);
  if (boost) c.meter = Math.max(0, c.meter - (dt * 0.4) / tank);
  else c.meter = Math.min(1, c.meter + dt * 0.12 * charge);
  c.boosting = boost;
  if (c.air) {
    // In the air: steering spins the car (stunts), nothing else changes.
    c.spin += (i.steer || 0) * 4.2 * dt;
    c.yaw -= (i.steer || 0) * 4.2 * dt;
  } else {
    const g = i.gas || 0;
    if (g > 0) c.speed += (c.speed < 0 ? spec.accel * 2.2 : spec.accel * (boost ? 1.6 : 1)) * g * dt;
    else if (g < 0) c.speed += (c.speed > 0.5 ? -spec.accel * 2.4 * brake : -spec.accel * 0.7) * -g * dt;
    else c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 3.2 * dt);
    if (i.drift) c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 5 * dt);
    c.speed = Math.max(-8, Math.min(top, c.speed));
    if (c.speed > top) c.speed = top;
    const v = Math.abs(c.speed);
    const turn = (i.steer || 0) * 2.1 * Math.min(1, v / 5) * (1 - (0.35 / grip) * Math.min(1, v / spec.top)) * (i.drift ? 1.55 : 1);
    c.yaw -= turn * Math.sign(c.speed || 1) * dt;
    c.slip += ((i.drift ? -(i.steer || 0) * 0.45 * slide : 0) - c.slip) * Math.min(1, dt * 4);
  }
  // In the air the car keeps flying the way it left the ramp.
  const dir = c.air && c.airDir !== undefined ? c.airDir : c.yaw + c.slip * 0.6;
  c.x += Math.sin(dir) * c.speed * dt;
  c.z += Math.cos(dir) * c.speed * dt;
  return c;
}

// The cabin of each kit's car a pilot is seen in, as the city builds it
// (carMesh): the height of the bench a seated pilot's feet rest on, of the
// car's side (a pilot shows above it, through clear glass or in the open), of
// the ceiling (the underside of the roof, or the crown of the bubble's dome)
// and of the roof's top, where a cab's sign or a van's horns stand.
export const cabs = Object.freeze({
  glide: Object.freeze({ bench: 0.6, side: 0.94, ceiling: 1.45, top: 1.51 }),
  bubble: Object.freeze({ bench: 0.72, side: 1.02, ceiling: 1.72, top: 1.78 }),
  wagon: Object.freeze({ bench: 1.1, side: 1.36, ceiling: 1.9, top: 2.0 }),
  pickup: Object.freeze({ bench: 0.85, side: 0.94, ceiling: 1.72, top: 1.82 }),
});
// How a pilot rides in a car. `width`: the room one of two has on the bench.
// `sunk`: how much of an upright pilot's height the seat takes. `headroom`:
// the gap kept under the ceiling.
export const seating = Object.freeze({ width: 0.5, sunk: 0.4, headroom: 0.02 });
/**
 * A pilot's place in a car. `shape` is { w, h }, the model's width and height
 * standing at full size; `car` is { bench, ceiling } (see `cabs`); `upright`
 * says the model stands on two legs, which its universe's kit tells
 * (kit.pilot) and the box of a model cannot: a party hat, a crown or a pair
 * of horns makes a round sheep as tall for its width as a half-human pilot.
 * A round sheep rides at `round` of its size with its feet on the bench, and
 * lower in the seat when a hat or horns would meet the roof. An upright pilot
 * would be a doll at that size: it rides at full size, no wider than its half
 * of the bench, sunk into the seat so the car's side hides its legs. Either
 * way the head stays under the ceiling.
 * Returns { upright, scale, y }: `y` is the height its feet are put at.
 */
export function seatFit(shape, car, round, upright = false) {
  const roof = car.ceiling - seating.headroom;
  // A model that could not be measured sits as a round sheep does.
  if (!upright || !(shape.w > 0 && shape.h > 0)) {
    const tall = shape.h * round;
    return { upright: false, scale: round, y: tall > roof - car.bench ? roof - tall : car.bench };
  }
  const scale = Math.min(1, seating.width / shape.w), tall = shape.h * scale;
  return { upright: true, scale, y: Math.min(car.bench - seating.sunk * tall, roof - tall) };
}

// On foot: metres a second walking and running, the jump, the jetpack's tank.
export const foot = Object.freeze({ walk: 5.2, run: 9.6, jump: 7.6, fuel: 1 });
export const GRAVITY = 22;
const turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/**
 * One step on foot: go toward the heading `i.want` at `i.mag` (0 to 1) of
 * walking or running speed, jump from a floor, hold the jetpack in the air
 * while the tank lasts, fall, and stand on the ground, a ramp or a roof.
 * Pure, like driveStep, so Node tests can fly the Loft Run. `m` holds the
 * pilot's numbers (walk, run, jump, fuel, charge) and the city (lots, roof).
 * Returns the sound the step made ("jump", "land") or null.
 */
export function footStep(p, dt, i, m) {
  const mag = Math.min(1, i.mag || 0);
  const speed = (i.run ? m.run : m.walk) * mag;
  if (mag > 0.05) {
    p.yaw += turnTo(i.want - p.yaw) * Math.min(1, dt * 12);
    p.x += Math.sin(i.want) * speed * dt;
    p.z += Math.cos(i.want) * speed * dt;
  }
  p.moving = speed;
  let sound = null;
  const ramp = rampAt(p.x, p.z);
  const floor = Math.max(floorAt(m.lots, p.x, p.z, p.y, m.roof), ramp ? ramp.y : 0);
  // Walking down a roof or a ramp, the sheep keeps its feet on the slope.
  if (p.grounded && !i.jumpOnce && p.y > floor && p.y - floor < 0.45) p.y = floor;
  if (p.grounded && i.jumpOnce) (p.vy = m.jump), (p.grounded = false), (sound = "jump");
  else if (!p.grounded && i.jump && p.fuel > 0 && p.vy < 7) {
    p.vy += 30 * dt;
    p.fuel = Math.max(0, p.fuel - dt * 0.38);
    p.thrust = true;
  } else p.thrust = false;
  p.vy -= GRAVITY * dt;
  p.y += p.vy * dt;
  if (p.y <= floor) {
    if (!p.grounded && p.vy < -6) sound = "land";
    p.y = floor;
    p.vy = 0;
    p.grounded = true;
    p.fuel = Math.min(m.fuel, p.fuel + dt * 0.5 * (m.charge || 1));
  } else if (p.y > floor + 0.05) p.grounded = false;
  pushOut(m.lots, p, 0.45, p.y, m.roof);
  return sound;
}

// What worn gear does on the ground, per rank (1 to 3). The names are the
// shop's own (fleecefall/src/shop.js `gearInfo`). Rackets and boards do
// nothing here yet: there is no court, slope or wave in the city.
export const gearPerks = Object.freeze({
  "comet-runners": Object.freeze({ name: N_("Comet runners"), run: 0.05, text: N_("You run faster") }),
  "stardust-skates": Object.freeze({ name: N_("Stardust skates"), jump: 0.06, run: 0.025, text: N_("You jump higher and run a little faster") }),
  "jump-springs": Object.freeze({ name: N_("Jump springs"), jump: 0.09, text: N_("You jump higher") }),
  "nova-regulator": Object.freeze({ name: N_("Nova regulator"), fuel: 0.1, tank: 0.08, text: N_("Your jetpack and your car's boost last longer") }),
  "orbit-suit": Object.freeze({ name: N_("Orbit suit"), run: 0.02, fuel: 0.06, tank: 0.04, text: N_("A little more speed, jetpack and boost") }),
  "cloud-armour": Object.freeze({ name: N_("Cloud armour"), calm: 0.1, text: N_("Fuss builds more slowly") }),
  "halo-shield": Object.freeze({ name: N_("Halo shield"), calm: 0.12, text: N_("Fuss builds more slowly") }),
  "petal-bells": Object.freeze({ name: N_("Petal bells"), chime: 30, text: N_("Your guide points to Golden Bells nearby") }),
  "storm-fins": Object.freeze({ name: N_("Storm fins"), charge: 0.12, text: N_("Boost and jetpack come back sooner") }),
});

/**
 * The perks of the gear a pilot wears (`save.kit`): multipliers for running,
 * the jump, the jetpack's tank, the car's boost tank and how fast both come
 * back; `fuss` scales how fast fuss builds (never under a quarter); `chime` is
 * how far away, in metres, the guide picks up a Golden Bell. `worn` lists the
 * gear that does something here, for the help card.
 */
export function perks(kit = null) {
  const out = { run: 1, jump: 1, fuel: 1, tank: 1, charge: 1, fuss: 1, chime: 0, worn: [] };
  const worn = kit && typeof kit.worn === "object" && kit.worn ? kit.worn : {};
  for (const id of Object.values(worn)) {
    const p = Object.hasOwn(gearPerks, id) ? gearPerks[id] : null;
    const owned = kit.gear?.[id];
    const rank = Number.isInteger(owned) ? Math.max(0, Math.min(3, owned)) : 0;
    if (!p || !rank) continue;
    for (const k of ["run", "jump", "fuel", "tank", "charge"]) out[k] += (p[k] || 0) * rank;
    out.fuss -= (p.calm || 0) * rank;
    out.chime += (p.chime || 0) * rank;
    out.worn.push({ id, rank, name: p.name, text: p.text });
  }
  out.fuss = Math.max(0.25, out.fuss);
  return out;
}

// ---- Universes ----------------------------------------------------------------------
// The same streets everywhere; each universe brings its palette, its ground-level
// sky, a signature landmark and a kit: how it roofs its houses and what its
// trees, street lamps and cars look like. Colours are the base the universe's
// own restyler then shades in its style. The kit also says how the universe's
// own pilot models are built, for their seat in a car (seatFit): round sheep
// on four legs, or upright (The Real Sheep's pilots are half human).
export const kitParts = Object.freeze({
  roof: roofKinds,
  tree: Object.freeze(["ball", "puff", "cypress", "oak"]),
  lamp: Object.freeze(["mast", "globe", "lantern", "iron"]),
  car: Object.freeze(["glide", "bubble", "wagon", "pickup"]),
  pilot: Object.freeze(["round", "upright"]),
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
    kit: { roof: "flat", tree: "ball", lamp: "mast", car: "glide", pilot: "round" },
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
    kit: { roof: "vault", tree: "puff", lamp: "globe", car: "bubble", pilot: "round" },
    roofs: ["#ff5fa8", "#5b8cff", "#ff9f3d", "#3ddc84", "#b06bff"],
    quarters: { old: ["#ff8f8f", "#ffd36b", "#8fe3a0", "#9fc9ff"], neon: ["#b48cff", "#ff8fd0", "#6bd6ff", "#ffb86b"], harbour: ["#ff9f6b", "#6bc9ff", "#ffe36b"], launch: ["#ffffff", "#d6e4ff"], shop: ["#ff5fa8", "#ffd23f", "#5ef0b4", "#ff6a3d"] },
    signs: ["#ff3d7f", "#2fd0ff", "#ffcf3d", "#8a5cff", "#3ddc84"],
  },
  "hand-of-yhwh": {
    sky: ["#1b50d8", "#58b2ff", "#c4eaff"],
    fog: ["#c4eaff", 120, 480],
    ground: "#7fd65f",
    road: "#626b85",
    walk: "#f3dcc0",
    grass: "#6fdd62",
    water: "#2a7fd8",
    lines: "#fffdf6",
    glow: 0.2,
    landmark: "belltower",
    kit: { roof: "hip", tree: "cypress", lamp: "lantern", car: "wagon", pilot: "round" },
    roofs: ["#e9683b", "#d8532f", "#f07f3e", "#c9482e"],
    quarters: { old: ["#f2c35b", "#ee8d6b", "#6fb7e9", "#6fd3b4"], neon: ["#5f7fe0", "#7a62d8", "#3fa7d6", "#e86fa8"], harbour: ["#4f9fb8", "#e0a04a", "#7a8fd0"], launch: ["#c7d3ee", "#8fa3d8"], shop: ["#e8546a", "#f2b632", "#3fb6c9", "#9a6fe0"] },
    signs: ["#e83a4f", "#2f8fe8", "#ffc21a", "#8a4fe0", "#2fc46b"],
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
    kit: { roof: "gable", tree: "oak", lamp: "iron", car: "pickup", pilot: "upright" },
    roofs: ["#4a4e58", "#5a5e66", "#3e424a", "#6a5a52"],
    quarters: { old: ["#8a4a3a", "#9a5a42", "#7a4a3a", "#a87a5a"], neon: ["#5a6470", "#6a7480", "#4a545e", "#7a8088"], harbour: ["#6a5a4a", "#7a6a5a", "#5a5a5a"], launch: ["#b0b0b0", "#909498"], shop: ["#a8483a", "#c8a03a", "#3a6a8a", "#5a7a4a"] },
    signs: ["#c83a2a", "#2a7aa8", "#d8a82a", "#7a4aa8", "#3a9a5a"],
  },
});
export const flavourOf = (id) => flavours[id] || flavours.rocketsheep;

// ---- Display text used by the game module and the card -------------------------
export const eventText = Object.freeze({
  "wool-express": N_("Five parcels marked SOCKS, five doors. Slow down by each glowing door and knock twice."),
  "lamb-roundup": N_("Six lambs bolted from the itchy Brimstone jumpers. Run them down on foot and give each a hug."),
  "harbour-sprint": N_("Two laps round the harbour and Neon Row against Party, Astro and Sunny. The podium drives the quay route."),
  "ridge-stunts": N_("Put on a show while the Bobbin's wagon slips across town. Points for air time, spins and clean landings."),
  "harbour-drop": N_("Six bales lie along the harbour in the fog. Drive over each one, three to a car, and unload at Warehouse 7. Keep clear of the red vans."),
  "loft-run": N_("Six skeins, six skylights, over the roofs on foot. Jump, hold the jetpack, land soft."),
  "devils-due": N_("Sheep Devil has bolted with the licence. Stay on his bumper until four pages of the ledger shake loose, before he reaches his boat."),
  "flock-taxi": N_("Six fares wait at six kerbs. Stop beside each sheep, drive them where they ask, and mind the bumps: they are knitting."),
  runaround: N_("Three rookies of the Sheepdog Patrol need herding practice. Stay at the wheel for eighty seconds and do not let them round you up."),
  roam: N_("Explore the city. Find Golden Bells, start jobs from the glowing markers."),
});
