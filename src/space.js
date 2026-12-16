// The foreground and navigation use metres. The star field is effectively
// infinitely distant and has no translation as the player moves.
export const extent = 340;
export const youtubePlanet = {
  name: "YouTube Planet",
  x: 0,
  z: -248,
  color: "#ff4973",
  type: "concert",
};
export const worlds = [
  {
    name: "Luna Observatory",
    x: -88,
    z: -146,
    color: "#ae9aff",
    type: "scope",
  },
  { name: "Jupiter Anchorage", x: 93, z: -151, color: "#ff9067", type: "port" },
  { name: "Prism Reef", x: 196, z: 39, color: "#39dfd6", type: "reef" },
  { name: "Comet Orchard", x: 82, z: 195, color: "#fe8bb5", type: "grove" },
  { name: "Eclipse Gardens", x: -123, z: 171, color: "#9493ff", type: "grove" },
  { name: "Aurora Spires", x: -207, z: -23, color: "#68c9fc", type: "reef" },
  { name: "Solstice Crown", x: 242, z: 217, color: "#ffb843", type: "port" },
  { name: "Vega Station", x: -227, z: -214, color: "#56faff", type: "scope" },
  youtubePlanet,
  {
    name: "Big Computer Island",
    x: 145,
    z: -242,
    color: "#53ffde",
    type: "computer",
  },
  {
    name: "VivaPath Island",
    x: -132,
    z: -250,
    color: "#47ffe1",
    type: "vivapath",
  },
  {
    name: "Bellflower Bay",
    x: -244,
    z: 98,
    color: "#ff87cb",
    type: "bloom",
    festival: 0,
  },
  {
    name: "Polar Cascade",
    x: 241,
    z: -102,
    color: "#57f7ff",
    type: "snow",
    festival: 1,
  },
  {
    name: "Ember Lagoon",
    x: -223,
    z: 241,
    color: "#ff9054",
    type: "pulse",
    festival: 2,
  },
  {
    name: "Mirrorpeak",
    x: 113,
    z: 100,
    color: "#b694ff",
    type: "mirror",
    festival: 3,
  },
  {
    name: "Sunbreak Atoll",
    x: -136,
    z: -48,
    color: "#43ffd5",
    type: "surf",
    festival: 4,
  },
  { name: "Moonpool Club", x: -13, z: 126, color: "#64ffd4", type: "pool" },
  { name: "Sheep for Speed", x: 243, z: -228, color: "#cafa32", type: "speed" },
];
export function outpost(x, z) {
  return worlds.find((w) => Math.hypot(w.x - x, w.z - z) < 17.65);
}
// Solid bodies are set above the transit lane. The low approach stays clear.
export const bodies = [
  [-70, 56, -198, 24, ["#696587", "#a697b4", "#e3d8d1"], "rock"],
  [
    102,
    71,
    -214,
    43,
    ["#923651", "#de6742", "#f89866", "#fff1c6", "#f6b798"],
    "jupiter",
  ],
  [229, 63, -7, 31, ["#144f92", "#468ddd", "#35c9cf", "#acffe4"], "rings"],
  [48, 72, 234, 37, ["#97235b", "#ef5576", "#ffbf88", "#ffe64d"], "swirl"],
  [-160, 67, 211, 29, ["#5a36a4", "#b575f0", "#e8e8ff"], "rings"],
  [-233, 52, -67, 22, ["#366d9b", "#75d5ff", "#ebffff"], "rock"],
  [251, 76, 267, 32, ["#fd4236", "#ff8429", "#ffbf52", "#fee999"], "sun"],
  [-248, 71, -260, 29, ["#4367eb", "#3494fe", "#68edff", "#e1ffff"], "sun"],
  [17, 54, -285, 22, ["#3f125d", "#ed1c5c", "#ff884d", "#ffd399"], "rings"],
  [187, 49, -267, 21, ["#3f4883", "#1680bf", "#36dacc", "#ccfaed"], "rock"],
  [-165, 52, -289, 20, ["#165588", "#29cfa6", "#90f2e8", "#fff6ca"], "rings"],
  [-274, 54, 132, 22, ["#7036b1", "#f15dbe", "#ffb5d6", "#fff1a7"], "rings"],
  [267, 57, -149, 26, ["#193986", "#2879b8", "#6beaf3", "#f6fcff"], "rock"],
  [-260, 62, 273, 24, ["#961849", "#fe6047", "#ffb438", "#fff094"], "sun"],
  [160, 65, 123, 24, ["#563ab0", "#967afa", "#efa5ff", "#85ffda"], "swirl"],
  [-143, 59, -89, 22, ["#2250a5", "#0ad6c2", "#ffc68a", "#ff83aa"], "rings"],
  [-25, 62, 171, 20, ["#3d1355", "#3764be", "#4bdad4", "#dffff3"], "rings"],
  [268, 60, -267, 23, ["#3b1a78", "#fc3674", "#daff35", "#51faff"], "swirl"],
];
export function avoidBody(p, m, centers = bodies) {
  for (const [x, y, z, r] of centers) {
    const dx = p.x - x,
      dy = p.y - y,
      dz = p.z - z;
    const d = Math.hypot(dx, dy, dz);
    if (d >= r + 5) continue;
    const ax = d ? dx / d : 0,
      ay = d ? dy / d : 1,
      az = d ? dz / d : 0;
    p.x = x + ax * (r + 5);
    p.y = y + ay * (r + 5);
    p.z = z + az * (r + 5);
    const into = Math.min(0, m.vx * ax + m.vy * ay + m.vz * az);
    m.vx -= ax * into;
    m.vy -= ay * into;
    m.vz -= az * into;
    m.altitude = p.y;
  }
}
export function approachVelocity(nav, p, angle) {
  const dx = nav.x - p.x,
    dz = nav.z - p.z,
    d = Math.hypot(dx, dz);
  const steer = Math.atan2(-dx, -dz) - angle;
  return {
    d,
    turn: Math.atan2(Math.sin(steer), Math.cos(steer)),
    x: dx / Math.max(4, d),
    z: dz / Math.max(4, d),
  };
}

// Advance the whole scene from one clock so physics, chase markers and
// rendering agree, including when the game is paused or motion is reduced.
export function orbitAt(t) {
  return bodies.map(([x, y, z, r], i) => {
    const phase = t * (0.022 + 0.004 * i);
    const center = [
      x + 14 * Math.sin(phase),
      y + 2.25 * Math.sin(phase * 2),
      z + 6 * (Math.cos(phase) - 1),
      r,
    ];
    const angle = t * 0.071 + i * 2,
      tilt = i % 2 ? -0.24 : 0.34,
      offset = r * 1.67;
    const moon = {
      index: i,
      x: center[0] + Math.cos(angle) * offset * Math.cos(tilt),
      y: center[1] + Math.cos(angle) * offset * Math.sin(tilt),
      z: center[2] - Math.sin(angle) * offset,
    };
    return { center, moon };
  });
}
export function nearestMoon(orbits, p, done) {
  let best = Infinity,
    target = null;
  for (const { moon } of orbits) {
    if (done.has("moon" + moon.index)) continue;
    const d = Math.hypot(moon.x - p.x, moon.y - p.y, moon.z - p.z);
    if (d < best) {
      best = d;
      target = moon;
    }
  }
  return target;
}
// Clip the chase arm to the first intersection with a planet's atmosphere.
export function cameraClearance(p, c, centers) {
  const dx = c.x - p.x,
    dy = c.y - p.y,
    dz = c.z - p.z,
    len = Math.hypot(dx, dy, dz);
  if (!len) return;
  let limit = len;
  for (const [x, y, z, r] of centers) {
    const ax = x - p.x,
      ay = y - p.y,
      az = z - p.z;
    const along = (ax * dx + ay * dy + az * dz) / len;
    if (along <= 0) continue;
    const disc = (r + 0.8) ** 2 - (ax * ax + ay * ay + az * az - along * along);
    if (disc >= 0)
      limit = Math.min(limit, Math.max(0, along - Math.sqrt(disc)));
  }
  if (limit < len) {
    c.x = p.x + (dx * limit) / len;
    c.y = p.y + (dy * limit) / len;
    c.z = p.z + (dz * limit) / len;
  }
}
export function portFloor(x, z) {
  const w = outpost(x, z);
  if (!w) return false;
  const dx = x - w.x,
    dz = z - w.z;
  if (dx * dx + dz * dz < 14 * 14) return true;
  const step = Math.PI / 14,
    j = Math.round(Math.atan2(dx, dz) / step);
  return (
    (j + 28) % 7 < 2 ||
    Math.hypot(dx - 16.3 * Math.sin(j * step), dz - 16.3 * Math.cos(j * step)) >
      1.7
  );
}

// Guided flight and instant travel should put the pilot on the same side of
// the display. Flying toward the centre can put the pilot behind the console.
export function arrival(i) {
  const world = worlds[i];
  const screen = ["computer", "concert", "vivapath", "pool"].includes(
    world.type,
  );
  return {
    ...world,
    z: world.z + (world.type === "speed" ? 6.4 : screen ? 5.8 : 2.4),
    pitch: screen ? 0.086 : 0.195,
  };
}
