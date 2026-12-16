// Stable IDs. The two starter keys survive imports from before the island existed.
export const fleet = [
  // key, model, series, cost, paint, top km/h, acceleration m/s², grip, brake, boost seconds, charge rate
  [
    "merino",
    "Merino RS",
    "Street coupé",
    0,
    "#ff433a",
    222,
    11.4,
    1.04,
    26,
    3.8,
    1,
  ],
  [
    "puff",
    "Puff GTi",
    "Rally hatch",
    30,
    "#1ce6b8",
    212,
    13.4,
    1.14,
    28,
    3.3,
    1.14,
  ],
  [
    "ram",
    "Ramjet 72",
    "Fastback V8",
    56,
    "#ffac24",
    255,
    13.9,
    0.91,
    24,
    4.2,
    0.93,
  ],
  [
    "curl",
    "Nightcurl R",
    "Drift spec",
    78,
    "#a58aff",
    240,
    12.6,
    1.02,
    27,
    4.7,
    1.26,
  ],
  [
    "sol",
    "Solaris LM",
    "Endurance",
    112,
    "#ff297d",
    266,
    12,
    1.17,
    31,
    4.1,
    1.09,
  ],
  [
    "crown",
    "Crown Apex",
    "Hypercar",
    164,
    "#f7f5e3",
    284,
    14.4,
    1.1,
    30,
    4.4,
    1.06,
  ],
  ["skip", "Skipper Mk I", "Twin pod", 0, "#48cfff", 302, 16, 1.05, 36, 4, 1],
  [
    "dart",
    "Wooldart X",
    "Interceptor",
    30,
    "#ffd638",
    341,
    16.9,
    0.94,
    34,
    4.4,
    0.94,
  ],
  [
    "manta",
    "Moon Manta",
    "Wide wing",
    65,
    "#f83d8c",
    312,
    17.2,
    1.22,
    40,
    4.1,
    1.16,
  ],
  [
    "comet",
    "Comet Nine",
    "Split prow",
    98,
    "#57ffc0",
    357,
    18.3,
    1.06,
    38,
    4.8,
    1.04,
  ],
  [
    "halo",
    "Halo Zero",
    "Orbital prototype",
    156,
    "#fcf9f4",
    382,
    19,
    1.13,
    42,
    4.6,
    1.12,
  ],
].map(
  (
    [key, name, series, cost, paint, top, accel, grip, brake, tank, charge],
    id,
  ) => ({
    key,
    name,
    series,
    cost,
    paint,
    top,
    accel,
    grip,
    brake,
    tank,
    charge,
    id,
    ship: id >= 6,
  }),
);
export const parts = [
  ["Engine", "Reactor", "Acceleration", 9],
  ["Turbo", "Thrusters", "Top speed", 10],
  ["Tyres", "Vector fins", "Corner grip", 8],
  ["Brakes", "Airbrakes", "Stopping power", 6],
  ["Nitro tank", "Capacitor", "Boost duration", 8],
  ["Recovery", "Induction", "Boost recharge", 7],
];
export const sliders = [
  ["Final drive", "Thrust curve", "Launch", "Top speed"],
  ["Downforce", "Wing angle", "Low drag", "Grip"],
  ["Differential", "Yaw control", "Stable", "Slide"],
  ["Brake bias", "Flare bias", "Turn-in", "Stopping"],
  ["Nitro flow", "Discharge", "Duration", "Power"],
  ["Spring rate", "Damping", "Soft ride", "Response"],
];
export const styles = [
  ["Finish", "Gloss", "Satin", "Chrome"],
  ["Graphics", "Clean", "Twin stripes", "Offset", "Circuit"],
  ["Aero kit", "Stock", "Sport", "Wide"],
  ["Wing", "Bare", "Lip", "Track", "Split"],
  ["Wheels", "Star", "Turbine", "Mesh", "Disc"],
  ["Ride height", "Low", "Standard", "High"],
  ["Underglow", "Off", "Soft", "Neon"],
  ["Glass", "Smoke", "Ice", "Gold"],
  ["Lamps", "White", "Mint", "Amber", "Pink"],
];
export function styleOptions(ship) {
  if (!ship) return styles;
  const out = styles.slice();
  out[2] = ["Pontoons", "Slim", "Blades", "Armoured"];
  out[3] = ["Stabilisers", "Bare", "Vane", "Delta", "Fork"];
  out[4] = ["Nozzles", "Ion", "Hex", "Triple", "Plasma"];
  out[5] = ["Hover", "Skim", "Float", "High"];
  return out;
}
export const swatches = [
  "#ff433a",
  "#ff901c",
  "#ffe12a",
  "#b4ff31",
  "#31ffc5",
  "#39caff",
  "#3258ff",
  "#ac69ff",
  "#ff359a",
  "#f6f7ed",
  "#8996b6",
  "#181933",
];
export const bound = (x, min, max) => Math.max(min, Math.min(x, max));
const safe = (v, lo, hi, def) =>
  Number.isInteger(v) && v >= lo && v <= hi ? v : def;
const hex = (c, d) =>
  typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c) ? c : d;
export function buildSpec(id, d = {}) {
  const v = fleet[id];
  return {
    id,
    paint: hex(d.paint, v.paint),
    accent: hex(d.accent, id === 0 ? "#ffe36e" : "#e6fcff"),
    glow: hex(d.glow, "#37ffee"),
    metal: hex(d.metal, "#c0c6d7"),
    number: safe(d.number, 0, 99, [7, 25, 72, 86, 34, 1, 3, 11, 45, 9, 0][id]),
    look: styles.map((row, i) =>
      safe(d.look?.[i], 0, row.length - 2, [0, 1, 1, 2, 0, 1, 1, 0, 0][i]),
    ),
    rank: parts.map((_, i) => safe(d.rank?.[i], 0, 3, 0)),
    tune: sliders.map((_, i) => safe(d.tune?.[i], -5, 5, 0)),
    decal: decalLimits.map(([lo, hi, def], i) =>
      safe(d.decal?.[i], lo, hi, def),
    ),
  };
}
// Decal: shape, position along the body, height, size and which sides.
export const decals = ["None", "Star", "Bolt", "Ram", "Flame", "Moon", "Chequer"];
export const decalSides = ["Both sides", "Left", "Right"];
const decalLimits = [
  [0, decals.length - 1, 0],
  [-5, 5, -3],
  [0, 4, 2],
  [1, 3, 2],
  [0, 2, 0],
];
// Wool replaces candy credits at 1 credit to 1,000 Wool (design document, F1).
// Garage prices stay written in credits here and convert at the edge, so
// every Wool price is exact; the ledger's table (src/save/economy.js) is
// checked against them by live-flock/ledger.test.mjs.
export const WOOL = 1000;
export const wool = (credits) => Math.round(credits * WOOL);
export const woolText = (credits) =>
  wool(credits).toLocaleString("en-GB") + " Wool";
// Cosmetic fields that a saved build or an undo step restores. Parts never move.
export const cosmetic = [
  "paint",
  "accent",
  "glow",
  "metal",
  "number",
  "look",
  "decal",
];
const cleanBuild = (id, b) => {
  if (!b || typeof b !== "object") return null;
  const spec = buildSpec(id, b);
  const out = { name: String(b.name || "Build").replace(/[<>&"]/g, "").slice(0, 18) || "Build" };
  for (const k of [...cosmetic, "tune"]) out[k] = spec[k];
  return out;
};
export function garage(d = {}) {
  const cars = {};
  for (const v of fleet)
    if (!v.cost || d?.cars?.[v.key]?.id === v.id)
      cars[v.key] = buildSpec(v.id, d?.cars?.[v.key] || {});
  const active = [0, 6].map((id, i) => {
    const n = d?.active?.[i];
    return Number.isInteger(n) && fleet[n]?.ship === !!i && cars[fleet[n].key]
      ? n
      : id;
  });
  const builds = {};
  for (const v of fleet) {
    const list = Array.isArray(d?.builds?.[v.key]) ? d.builds[v.key] : [];
    const kept = list
      .slice(0, 4)
      .map((b) => cleanBuild(v.id, b))
      .filter(Boolean);
    if (kept.length) builds[v.key] = kept;
  }
  const best = (r, n) =>
    Array.from({ length: n }, (_, i) => ({
      medal: safe(r?.[i]?.medal, 0, 3, 0),
      ms: safe(r?.[i]?.ms, 1, 36e5, 0),
      points: safe(r?.[i]?.points, 0, 1e6, 0),
      runs: safe(r?.[i]?.runs, 0, 1e7, 0),
    }));
  return {
    cars,
    active,
    builds,
    school: best(d?.school, 12),
    routes: best(d?.routes, 8),
    flight: !!d?.flight,
    records: calendar.map((_, i) => {
      const s = d?.records?.[i];
      return {
        medal: safe(s?.medal, 0, 3, 0),
        ms: safe(s?.ms, 1, 36e5, 0),
        points: safe(s?.points, 0, 1e6, 0),
        runs: safe(s?.runs, 0, 1e7, 0),
      };
    }),
  };
}
// How the garage pays. `pay(credits, part)` returns true once paid: the
// classic garage passes a Wool payer (src/garage-wool.js), so credits are
// only the fallback for callers that have no Wool wallet.
const credits = (bag) => (cost) => {
  if (bag.credits < cost) return false;
  bag.credits -= cost;
  return true;
};
export function buy(bag, id, pay = credits(bag)) {
  const v = fleet[id],
    g = bag.garage;
  if (!Number.isInteger(id) || !v || g.cars[v.key] || !pay(v.cost)) return false;
  g.cars[v.key] = buildSpec(id);
  return equip(bag, id);
}
export function equip(bag, id) {
  const v = fleet[id],
    g = bag.garage;
  if (!Number.isInteger(id) || !v || !g.cars[v.key]) return false;
  g.active[+v.ship] = id;
  if (v.ship) g.flight = true;
  return true;
}
export function activeSpec(g, ship) {
  return g.cars[fleet[g.active[+ship]].key];
}
export function partCost(spec, k) {
  const lvl = spec.rank[k];
  return lvl < 3 ? parts[k][3] * [1, 2, 4][lvl] : 0;
}
export function upgradePart(bag, id, k, pay = credits(bag)) {
  const spec = bag.garage.cars[fleet[id]?.key];
  if (!spec || !Number.isInteger(k) || !parts[k]) return false;
  const price = partCost(spec, k);
  if (!price || !pay(price)) return false;
  spec.rank[k]++;
  return true;
}
// In ranked heats every bought part together is worth at most RANKED_EDGE
// on each figure, about 2% of a lap. Free tuning keeps its trade-offs.
export const RANKED_EDGE = 0.02;
const capped = ["top", "accel", "grip", "brake", "tank", "charge"];
export function handling(spec, ranked = false) {
  if (ranked && spec.rank.some(Boolean)) {
    const full = handling(spec),
      stock = handling({ ...spec, rank: spec.rank.map(() => 0) });
    for (const k of capped)
      full[k] = Math.min(full[k], stock[k] * (1 + RANKED_EDGE));
    return full;
  }
  const v = fleet[spec.id],
    [a, b, c, d, e, f] = spec.rank,
    [ratio, aero, diff, bias, flow, spring] = spec.tune;
  const top = v.top * (1 + b * 0.041 + ratio * 0.014 - aero * 0.008);
  const accel = v.accel * (1 + a * 0.079 - ratio * 0.025);
  const grip =
    v.grip *
    (1 + 0.049 * c + 0.021 * aero - 0.011 * diff - 0.007 * Math.abs(spring));
  const brake = v.brake * (1 + d * 0.082 + 0.022 * bias);
  const tank = v.tank * (1 + e * 0.15 - 0.056 * flow);
  const charge = v.charge * (1 + f * 0.132);
  const boost = 1.255 + 0.022 * flow;
  const slide = 1 + diff * 0.058 + (spec.id === 3 ? 0.15 : 0);
  const response = 1 + spring * 0.049;
  return {
    top,
    accel,
    grip,
    brake,
    tank,
    charge,
    boost,
    slide,
    response,
    bias,
  };
}
// Free flight uses bounded ratios against the starter to keep guided landings stable.
export function flightSetup(spec) {
  const h = handling(spec);
  return {
    pace: h.top / 302,
    thrust: h.accel / 16,
    handling: (h.grip * h.response) / 1.05,
    stopping: h.brake / 36,
    duration: h.tank / 4,
    recovery: h.charge,
    surge: h.boost / 1.255,
  };
}
export const districts = [
  {
    name: "Lambent Quay",
    sky: ["#0e144d", "#a94c92", "#ff9964"],
    rail: "#60fff2",
    other: "#ff4385",
    points: [
      [0, 0, 80],
      [0, 0, -94],
      [68, 4, -177],
      [220, 8, -180],
      [306, 4, -86],
      [264, 2, 32],
      [174, 5, 87],
      [163, 9, 192],
      [50, 3, 229],
      [0, 0, 175],
    ],
  },
  {
    name: "Nougat Pass",
    sky: ["#121946", "#4e49a9", "#ff97bf"],
    rail: "#ffce48",
    other: "#52f6fd",
    points: [
      [0, 1, 100],
      [0, 0, -54],
      [-60, 12, -168],
      [5, 26, -249],
      [125, 30, -173],
      [207, 21, -232],
      [317, 7, -154],
      [258, 2, -20],
      [137, 3, 25],
      [222, 11, 158],
      [186, 21, 248],
      [49, 8, 232],
      [0, 1, 170],
    ],
  },
  {
    name: "Neon Fold",
    sky: ["#070720", "#182075", "#b644aa"],
    rail: "#f957d2",
    other: "#47ecff",
    points: [
      [0, 0, 50],
      [0, 0, -76],
      [70, 2, -146],
      [187, 0, -96],
      [230, 0, -196],
      [314, 1, -193],
      [354, 3, -49],
      [252, 4, 50],
      [321, 3, 193],
      [207, 1, 248],
      [134, 0, 142],
      [58, 0, 193],
      [-31, 0, 165],
    ],
  },
  {
    name: "Honeycomb Bay",
    sky: ["#145baa", "#39aee8", "#ffdb9c"],
    rail: "#ff673a",
    other: "#ffdd44",
    points: [
      [0, 0, 39],
      [0, 0, -171],
      [75, 3, -312],
      [247, 4, -286],
      [368, 13, -128],
      [316, 19, 31],
      [198, 12, -49],
      [147, 3, 91],
      [221, 0, 209],
      [116, 1, 362],
      [-70, 4, 295],
      [-81, 7, 167],
      [0, 1, 100],
    ],
  },
  {
    name: "Eclipse Crown",
    sky: ["#04071e", "#321775", "#e34074"],
    rail: "#9ffe49",
    other: "#ff3866",
    points: [
      [0, 2, 80],
      [0, 1, -165],
      [95, 4, -236],
      [229, 12, -188],
      [285, 25, -298],
      [428, 37, -257],
      [477, 26, -117],
      [329, 21, 25],
      [394, 12, 180],
      [278, 3, 303],
      [190, 5, 129],
      [145, 10, -10],
      [90, 4, 134],
      [74, 2, 269],
      [-40, 3, 233],
    ],
  },
];
// The free-drive district: one connected loop with open island edges.
districts.push({
  name: "Fleece Speed Loop",
  sky: ["#0b1647", "#3f6fc4", "#ffc58a"],
  rail: "#7dffcf",
  other: "#ff8a4c",
  points: [
    [0, 2, 120],
    [0, 0, -80],
    [60, 6, -230],
    [200, 14, -300],
    [360, 22, -260],
    [470, 30, -140],
    [520, 26, 20],
    [480, 18, 170],
    [560, 10, 300],
    [470, 6, 430],
    [300, 12, 470],
    [170, 24, 400],
    [60, 30, 470],
    [-90, 22, 520],
    [-230, 12, 430],
    [-280, 6, 280],
    [-200, 4, 190],
    [-310, 10, 60],
    [-260, 16, -90],
    [-130, 8, -40],
  ],
});
export const calendar = [
  ["First light", 0, "Sprint", 1, 14],
  ["Hairpin run", 1, "Circuit", 2, 22],
  ["Smoke show", 2, "Drift", 1, 18, 2700],
  ["Daybreak", 3, "Time trial", 1, 20, 35],
  ["Ram Royale", 4, "Final", 3, 40],
  ["Skyline", 0, "Sprint", 1, 15],
  ["High tide", 3, "Circuit", 2, 24],
  ["Vector rush", 1, "Time trial", 1, 21, 20.5],
  ["Afterburn", 2, "Circuit", 2, 26],
  ["Zero gravity", 4, "Final", 3, 44],
].map(([name, map, type, laps, prize, goal], id) => ({
  name,
  map,
  type,
  laps,
  prize,
  goal,
  id,
  ship: id >= 5,
}));
export const stars = (g, ship) =>
  g.records
    .slice(+ship * 5, +ship * 5 + 5)
    .reduce((sum, r) => sum + r.medal, 0);
export const unlocked = (g, e) => e.type !== "Final" || stars(g, e.ship) >= 6;
export const clock = (t) => {
  const cs = Math.round(t * 100);
  return (
    Math.floor(cs / 6000) +
    ":" +
    ((cs % 6000) / 100).toFixed(2).padStart(5, "0")
  );
};
