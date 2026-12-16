// Placeholder models for Fleecefall, each behind a stable name.
//
// Every model the game shows is made through `make(name, ...)`. Until the
// Blender packs land (build list I5 to I16) the name builds a clear, chunky
// placeholder from primitives. When fleecefall/models.json maps the name to a
// GLB, that file replaces the placeholder in place, at the same position, with
// no change to game code. docs/fleecefall/models.md lists every name.
import * as T from "../../assets/three.module.min.js?v=f7cee3c75334";

const mats = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key))
    mats.set(
      key,
      new T.MeshStandardMaterial({
        color,
        roughness: o.rough ?? 0.72,
        metalness: o.metal ?? 0,
        emissive: o.glow ? new T.Color(o.glow) : new T.Color(0),
        emissiveIntensity: o.glowI ?? 1,
        transparent: o.opacity !== undefined,
        opacity: o.opacity ?? 1,
        flatShading: !!o.flat,
        side: o.double ? T.DoubleSide : T.FrontSide,
        depthWrite: o.opacity === undefined || o.opacity > 0.6,
      }),
    );
  return mats.get(key);
}
const geos = new Map();
const geo = (key, make) => {
  if (!geos.has(key)) geos.set(key, make());
  return geos.get(key);
};
export const sphereG = () => geo("s", () => new T.SphereGeometry(1, 20, 14));
const cylG = (top = 1, seg = 20) => geo("c" + top + seg, () => new T.CylinderGeometry(top, 1, 1, seg));
const boxG = () => geo("b", () => new T.BoxGeometry(1, 1, 1));
const coneG = (seg = 20) => geo("k" + seg, () => new T.ConeGeometry(1, 1, seg));
const torusG = (t = 0.25, arc = Math.PI * 2) =>
  geo("t" + t + arc, () => new T.TorusGeometry(1, t, 10, 32, arc));
const capG = () => geo("cap", () => new T.CapsuleGeometry(0.5, 1, 6, 14));

function add(parent, g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.castShadow = true;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
export const ball = (p, c, x, y, z, r, ry = r, rz = r, o) => add(p, sphereG(), mat(c, o), x, y, z, r, ry, rz);
export const box = (p, c, x, y, z, w, h, d, o) => add(p, boxG(), mat(c, o), x, y, z, w, h, d);
export const cyl = (p, c, x, y, z, r, h, top = 1, o, seg) => add(p, cylG(top, seg), mat(c, o), x, y, z, r, h, r);
export const cone = (p, c, x, y, z, r, h, o, seg) => add(p, coneG(seg), mat(c, o), x, y, z, r, h, r);
export const torus = (p, c, x, y, z, r, t = 0.25, o, arc) => add(p, torusG(t, arc), mat(c, o), x, y, z, r, r, r);
export const capsule = (p, c, x, y, z, r, h, o) => add(p, capG(), mat(c, o), x, y, z, r * 2, h, r * 2);

// Text drawn on a canvas, as a sprite or a plane. Kept short: sign labels only.
export function label(text, { size = 64, color = "#fff", bg = "#20105bcc", width = 1.6, pad = 18, font = "800" } = {}) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  g.font = `${font} ${size}px "Lilita One", system-ui, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + pad * 2;
  c.width = w;
  c.height = size + pad * 1.4;
  g.font = `${font} ${size}px "Lilita One", system-ui, sans-serif`;
  if (bg) {
    g.fillStyle = bg;
    const r = c.height / 2;
    g.beginPath();
    g.moveTo(r, 0);
    g.arcTo(w, 0, w, c.height, r);
    g.arcTo(w, c.height, 0, c.height, r);
    g.arcTo(0, c.height, 0, 0, r);
    g.arcTo(0, 0, w, 0, r);
    g.fill();
  }
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, c.height / 2 + size * 0.04);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  s.scale.set(width * (w / c.height) * 0.42, width * 0.42, 1);
  s.renderOrder = 5;
  return s;
}

// ---- Sheep -------------------------------------------------------------
// Looks for the twenty pilots: wool, face, horns and one accessory each.
export const sheepLooks = Object.freeze({
  god: { name: "GodSheep", wool: "#fffaf0", face: "#3a2d3f", horn: "#ffbf2a", extra: "shades" },
  party: { name: "Party Sheep", wool: "#ffe6f6", face: "#4a2b45", horn: "#f2c58a", extra: "cap" },
  crazy: { name: "CrazySheep", wool: "#f4ffe6", face: "#3e3550", horn: "#e9c49b", extra: "oddeyes" },
  coat: { name: "Cool Sheep", wool: "#f6efe6", face: "#40312b", horn: "#d8b48c", extra: "coat" },
  astro: { name: "Astronaut", wool: "#f3f6ff", face: "#33304a", horn: "#cfd6e6", extra: "helmet" },
  lab: { name: "Engineer Sheep", wool: "#f7fbef", face: "#353843", horn: "#d9bf8e", extra: "flightcap" },
  sunny: { name: "Sunny Sheep", wool: "#fff6cf", face: "#4b3626", horn: "#f0c070", extra: "sunglasses" },
  club: { name: "BeetjiceeSheep", wool: "#efe9ff", face: "#2d2640", horn: "#c9a7ff", extra: "headphones" },
  bonbon: { name: "Bonbon", wool: "#ff96c6", face: "#5a2b47", horn: "#ffd0e6" },
  sleet: { name: "Sleet", wool: "#a4eaff", face: "#24405a", horn: "#e8fbff" },
  berry: { name: "Berrybud", wool: "#b8ef78", face: "#3a4a22", horn: "#f7a1c4" },
  quartz: { name: "Quartz", wool: "#d1a5ff", face: "#3b2a5a", horn: "#f1e6ff" },
  kip: { name: "Kip", wool: "#84eee1", face: "#1f4a46", horn: "#e9fff9" },
  flare: { name: "Emberhorn", wool: "#ff9861", face: "#4a2415", horn: "#ffd86b" },
  buzz: { name: "Bumble", wool: "#ffd95b", face: "#3a2c12", horn: "#2a2a2a" },
  bat: { name: "Velvet", wool: "#9c87de", face: "#251c3f", horn: "#5e4aa0" },
  lune: { name: "Lunelle", wool: "#dce4ff", face: "#2c3157", horn: "#fff6c9" },
  storm: { name: "Jolt", wool: "#ffda88", face: "#3e2a13", horn: "#ee5627" },
  coral: { name: "Coraline", wool: "#ffa2a7", face: "#4b1f2c", horn: "#f84d85" },
  nova: { name: "Supernova", wool: "#807afa", face: "#1e1b4a", horn: "#42f9fc" },
});

function sheepModel(o = {}) {
  const look = sheepLooks[o.look] || sheepLooks.god;
  const root = new T.Group();
  const body = new T.Group();
  body.name = "body";
  root.add(body);
  const wool = look.wool;
  // Puffy body from overlapping balls.
  ball(body, wool, 0, 0.62, 0, 0.5, 0.42, 0.58);
  for (const [x, y, z, r] of [
    [0.28, 0.72, 0.25, 0.26], [-0.28, 0.72, 0.25, 0.26], [0.3, 0.7, -0.25, 0.27], [-0.3, 0.7, -0.25, 0.27],
    [0, 0.92, 0, 0.32], [0, 0.85, -0.42, 0.24], [0, 0.82, 0.38, 0.24], [0.36, 0.52, 0, 0.22], [-0.36, 0.52, 0, 0.22],
  ])
    ball(body, wool, x, y, z, r);
  // Legs.
  const legs = [];
  for (const [x, z] of [[0.2, 0.25], [-0.2, 0.25], [0.2, -0.25], [-0.2, -0.25]]) {
    const leg = new T.Group();
    leg.position.set(x, 0.42, z);
    cyl(leg, look.face, 0, -0.2, 0, 0.075, 0.42, 1);
    ball(leg, look.face, 0, -0.4, 0.02, 0.09, 0.07, 0.11);
    body.add(leg);
    legs.push(leg);
  }
  // Head.
  const head = new T.Group();
  head.name = "head";
  head.position.set(0, 1.0, 0.5);
  body.add(head);
  ball(head, look.face, 0, 0, 0.1, 0.27, 0.3, 0.3);
  ball(head, wool, 0, 0.2, 0.02, 0.22, 0.14, 0.2);
  for (const s of [-1, 1]) {
    const ear = ball(head, look.face, s * 0.3, 0.05, 0, 0.13, 0.06, 0.08);
    ear.rotation.z = s * 0.4;
    const eyeColor = look.extra === "oddeyes" ? (s < 0 ? "#43a8ff" : "#ff63b4") : "#ffffff";
    ball(head, eyeColor, s * 0.11, 0.06, 0.33, 0.075, 0.09, 0.05);
    ball(head, "#14101c", s * 0.11, 0.055, 0.37, 0.04, 0.05, 0.03);
    const horn = torus(head, look.horn, s * 0.22, 0.17, -0.02, 0.12, 0.35, { rough: 0.4, metal: look.extra === "shades" ? 0.6 : 0 }, Math.PI * 1.4);
    horn.rotation.set(0, s * Math.PI / 2, s * 0.6);
  }
  ball(head, "#ff9fb6", 0, -0.13, 0.36, 0.06, 0.035, 0.03);
  const ex = look.extra;
  if (ex === "shades" || ex === "sunglasses") {
    box(head, ex === "shades" ? "#111" : "#ffcf2e", 0, 0.07, 0.38, 0.42, 0.09, 0.04, { rough: 0.25 });
  } else if (ex === "cap") {
    const c = cone(head, "#ff5fa2", 0, 0.42, 0, 0.18, 0.34);
    c.rotation.z = 0.15;
    ball(head, "#ffe04d", 0.05, 0.6, 0, 0.06);
  } else if (ex === "coat") {
    torus(body, "#a0673e", 0, 0.66, 0, 0.5, 0.18).rotation.x = Math.PI / 2;
    box(head, "#4fb4ff", 0, 0.08, 0.36, 0.4, 0.1, 0.05, { rough: 0.2 });
  } else if (ex === "helmet") {
    ball(head, "#bfe7ff", 0, 0.05, 0.1, 0.42, 0.42, 0.42, { opacity: 0.3, rough: 0.05 });
  } else if (ex === "flightcap") {
    ball(head, "#4caf63", 0, 0.22, 0.02, 0.27, 0.16, 0.27);
  } else if (ex === "headphones") {
    torus(head, "#6b4cff", 0, 0.05, 0.05, 0.31, 0.08, {}, Math.PI).rotation.z = 0;
    for (const s of [-1, 1]) ball(head, "#6b4cff", s * 0.3, 0.02, 0.05, 0.08, 0.1, 0.1);
  }
  // Twin-rocket backpack.
  const pack = new T.Group();
  pack.name = "pack";
  pack.position.set(0, 0.9, -0.5);
  body.add(pack);
  box(pack, "#5a4bd6", 0, 0, 0.05, 0.42, 0.36, 0.14, { rough: 0.5 });
  const flames = [];
  for (const s of [-1, 1]) {
    cyl(pack, "#e9eef8", s * 0.15, 0, -0.06, 0.09, 0.46, 1, { metal: 0.3, rough: 0.35 });
    cone(pack, "#ff5a5f", s * 0.15, 0.3, -0.06, 0.09, 0.16);
    const f = cone(pack, "#ffb030", s * 0.15, -0.36, -0.06, 0.08, 0.32, { glow: "#ff8a00", glowI: 1.6 });
    f.rotation.x = Math.PI;
    f.castShadow = false;
    f.visible = false;
    flames.push(f);
  }
  root.userData.rig = { body, head, legs, flames, pack };
  return root;
}

// ---- Rocket ------------------------------------------------------------
function rocketModel(o = {}) {
  const root = new T.Group();
  const paint = o.paint || "#f6f7ed";
  const hull = new T.Group();
  hull.name = "hull";
  root.add(hull);
  cyl(hull, paint, 0, 2.4, 0, 0.9, 3.2, 0.95, { rough: 0.45 }, 28);
  cone(hull, "#ff5a6a", 0, 4.6, 0, 0.86, 1.3, { rough: 0.45 }, 28);
  ball(hull, "#ffe14d", 0, 5.3, 0, 0.14);
  torus(hull, "#5a4bd6", 0, 1.1, 0, 0.92, 0.08).rotation.x = Math.PI / 2;
  torus(hull, "#5a4bd6", 0, 3.85, 0, 0.88, 0.08).rotation.x = Math.PI / 2;
  // Porthole.
  const win = cyl(hull, "#7fe3ff", 0, 3.0, 0.86, 0.34, 0.12, 1, { rough: 0.1, glow: "#1a9cff", glowI: 0.35 });
  win.rotation.x = Math.PI / 2;
  torus(hull, "#c8cbe0", 0, 3.0, 0.9, 0.36, 0.12, { metal: 0.5, rough: 0.3 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const fin = box(hull, "#ff5a6a", Math.sin(a) * 1.05, 1.0, Math.cos(a) * 1.05, 0.12, 1.4, 0.8);
    fin.rotation.y = a;
  }
  cyl(hull, "#4a4f6a", 0, 0.55, 0, 0.55, 0.5, 0.8, { metal: 0.6, rough: 0.3 });
  const flame = cone(hull, "#ffb030", 0, -0.2, 0, 0.5, 1.4, { glow: "#ff7a00", glowI: 2 });
  flame.rotation.x = Math.PI;
  flame.visible = false;
  flame.castShadow = false;
  root.userData.rig = { hull, flame, win };
  return root;
}

// ---- Island ------------------------------------------------------------
// A floating island: a rounded grass top and a jagged rock underside.
function islandModel(o = {}) {
  const R = o.radius || 13;
  const root = new T.Group();
  const grass = o.grass || "#7fd07a";
  const rock = o.rock || "#6b5a8e";
  // Top: a lathe profile with a soft rim.
  const pts = [];
  pts.push(new T.Vector2(0, 0));
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    pts.push(new T.Vector2(R - 0.6 + Math.sin(a) * 0.6, -0.6 + Math.cos(a) * 0.6));
  }
  pts.push(new T.Vector2(R, -1.2));
  const top = new T.Mesh(new T.LatheGeometry(pts.reverse(), 72), mat(grass, { rough: 0.95 }));
  top.receiveShadow = true;
  top.name = "ground";
  root.add(top);
  // Dirt band.
  const band = new T.Mesh(new T.CylinderGeometry(R, R * 0.97, 1.1, 72, 1, true), mat(o.dirt || "#9a6b4f", { rough: 1 }));
  band.position.y = -1.7;
  root.add(band);
  // Underside: a noisy cone, seeded so it looks the same each visit.
  const under = new T.ConeGeometry(R * 0.97, R * 1.05, 48, 6, true);
  under.rotateX(Math.PI);
  const p = under.attributes.position;
  let seed = o.seed || 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const col = [];
  const c1 = new T.Color(rock), c2 = new T.Color(o.deep || "#2b2250");
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const t = (y + R * 0.525) / (R * 1.05);
    if (t < 0.98) {
      const k = 1 + (rnd() - 0.5) * 0.28;
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
      p.setY(i, y + (rnd() - 0.5) * 0.8);
    }
    const c = c2.clone().lerp(c1, Math.min(1, t * 1.2));
    col.push(c.r, c.g, c.b);
  }
  under.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  under.computeVertexNormals();
  const um = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  const u = new T.Mesh(under, um);
  u.position.y = -2.25 - R * 0.525;
  root.add(u);
  // Floating crumbs under the rim.
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2, d = R * (0.7 + rnd() * 0.5);
    const r = 0.5 + rnd() * 0.9;
    const crumb = cone(root, rock, Math.cos(a) * d, -4 - rnd() * 5, Math.sin(a) * d, r, r * 1.8, { flat: true }, 6);
    crumb.rotation.x = Math.PI;
    crumb.userData.bob = rnd() * 6;
  }
  // Grass tufts and edge stones, instanced.
  const tuftG = new T.ConeGeometry(0.09, 0.4, 4);
  tuftG.translate(0, 0.2, 0);
  const n = Math.round(R * R * 1.1);
  const tufts = new T.InstancedMesh(tuftG, mat(o.tuft || "#5fbf62", { rough: 1 }), n);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (R - 0.8);
    e.set((rnd() - 0.5) * 0.4, rnd() * 3, (rnd() - 0.5) * 0.4);
    const s = 0.6 + rnd() * 0.9;
    m4.compose(new T.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), q.setFromEuler(e), new T.Vector3(s, s, s));
    tufts.setMatrixAt(i, m4);
  }
  tufts.receiveShadow = true;
  root.add(tufts);
  const stones = Math.round(R * 2.2);
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * Math.PI * 2 + rnd() * 0.2;
    const s = 0.25 + rnd() * 0.35;
    ball(root, o.stone || "#b9a7d8", Math.cos(a) * (R - 0.35), -0.05, Math.sin(a) * (R - 0.35), s, s * 0.6, s, { flat: true });
  }
  return root;
}

// ---- Stations on the home island ---------------------------------------
function padModel() {
  const root = new T.Group();
  cyl(root, "#3d3570", 0, 0.12, 0, 2.6, 0.24, 1, { rough: 0.6 }, 40);
  cyl(root, "#ffd23f", 0, 0.25, 0, 2.2, 0.04, 1, { rough: 0.5 }, 40);
  cyl(root, "#3d3570", 0, 0.27, 0, 2.0, 0.04, 1, {}, 40);
  const lights = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    lights.push(ball(root, "#7ef9ff", Math.cos(a) * 2.4, 0.28, Math.sin(a) * 2.4, 0.1, 0.1, 0.1, { glow: "#3fd8ff", glowI: 1.5 }));
  }
  // A clamp tower beside the rocket.
  box(root, "#8c88b8", 2.2, 2.2, -1.2, 0.25, 4.4, 0.25, { metal: 0.4 });
  box(root, "#8c88b8", 1.7, 3.6, -1.2, 1.0, 0.18, 0.18, { metal: 0.4 });
  ball(root, "#ff5a6a", 2.2, 4.5, -1.2, 0.16, 0.16, 0.16, { glow: "#ff2a4a", glowI: 1.5 });
  root.userData.rig = { lights };
  return root;
}
function garageModel() {
  const root = new T.Group();
  box(root, "#e8e2f8", 0, 1.3, 0, 4.2, 2.6, 3.4, { rough: 0.6 });
  // A barrel-vault roof running front to back.
  const vault = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 3.6, 24, 1, false, -Math.PI / 2, Math.PI), mat("#ff6a5a", { rough: 0.6, double: true }));
  vault.rotation.x = -Math.PI / 2;
  vault.scale.set(1, 1, 0.55);
  vault.position.y = 2.6;
  vault.castShadow = true;
  root.add(vault);
  box(root, "#5a4bd6", 0, 1.05, 1.71, 3.0, 2.1, 0.08);
  for (let i = 0; i < 5; i++) box(root, "#4537b8", 0, 0.3 + i * 0.4, 1.76, 3.0, 0.05, 0.04);
  box(root, "#ffd23f", 0, 2.4, 1.75, 1.8, 0.36, 0.08);
  return root;
}
function shelfModel() {
  const root = new T.Group();
  const wood = "#c98a5a", dark = "#8f5a3b";
  box(root, dark, -2.1, 1.7, 0, 0.18, 3.4, 0.7);
  box(root, dark, 2.1, 1.7, 0, 0.18, 3.4, 0.7);
  box(root, dark, 0, 1.7, -0.3, 4.2, 3.4, 0.1);
  for (let i = 0; i < 6; i++) box(root, wood, 0, 0.1 + i * 0.66, 0, 4.2, 0.1, 0.72);
  const top = box(root, "#ffd23f", 0, 3.75, 0, 1.8, 0.4, 0.15);
  top.userData.sign = true;
  return root;
}
function wardrobeModel() {
  const root = new T.Group();
  box(root, "#b78ad8", 0, 1.5, 0, 1.8, 3.0, 0.9, { rough: 0.55 });
  cone(root, "#8f62bf", 0, 3.25, 0, 1.25, 0.55, {}, 4).rotation.y = Math.PI / 4;
  const mirror = ball(root, "#cdefff", 0, 1.7, 0.46, 0.55, 0.85, 0.06, { rough: 0.05, metal: 0.8 });
  torus(root, "#ffd23f", 0, 1.7, 0.47, 0.6, 0.08, { metal: 0.6, rough: 0.3 }).scale.set(0.6, 0.92, 0.6);
  for (const s of [-1, 1]) ball(root, "#ffd23f", s * 0.75, 1.5, 0.46, 0.06);
  // A hanger rail with three tiny coats.
  ["#ff7aa8", "#7ac8ff", "#ffd84d"].forEach((c, i) => box(root, c, -0.5 + i * 0.5, 0.45, 0.5, 0.3, 0.45, 0.08));
  return root;
}
function benchModel() {
  const root = new T.Group();
  box(root, "#c98a5a", 0, 0.9, 0, 2.2, 0.16, 1.1);
  for (const [x, z] of [[-0.95, -0.4], [0.95, -0.4], [-0.95, 0.4], [0.95, 0.4]]) box(root, "#8f5a3b", x, 0.45, z, 0.14, 0.9, 0.14);
  // Blueprint and a mallet.
  const bp = box(root, "#3f7bff", -0.3, 1.0, 0, 0.9, 0.02, 0.65);
  bp.rotation.y = 0.2;
  box(root, "#ffffff", -0.3, 1.02, 0, 0.6, 0.01, 0.03).rotation.y = 0.2;
  cyl(root, "#8f5a3b", 0.6, 1.05, 0.1, 0.04, 0.7).rotation.z = Math.PI / 2;
  box(root, "#9aa0b8", 0.95, 1.05, 0.1, 0.18, 0.22, 0.22, { metal: 0.5 });
  // A little crane arm with a hook.
  box(root, "#ffd23f", -1.0, 1.9, -0.45, 0.14, 1.9, 0.14);
  box(root, "#ffd23f", -0.5, 2.8, -0.45, 1.1, 0.14, 0.14);
  return root;
}
function aureusModel() {
  const root = new T.Group();
  cyl(root, "#efe6c9", 0, 0.4, 0, 1.1, 0.8, 0.9, { rough: 0.5 }, 8);
  const s = sheepModel({ look: "god" });
  s.scale.setScalar(1.2);
  s.position.y = 0.8;
  s.traverse((o) => {
    if (o.isMesh && !o.material.transparent) o.material = mat("#ffc23a", { metal: 0.75, rough: 0.28 });
  });
  s.userData.rig.flames.forEach((f) => (f.visible = false));
  root.add(s);
  const halo = torus(root, "#fff1a8", 0, 2.85, 0.6, 0.38, 0.06, { glow: "#ffd24a", glowI: 1.2 });
  halo.rotation.x = Math.PI / 2;
  root.userData.rig = { halo, statue: s };
  return root;
}

// ---- Medals and kiosks -------------------------------------------------
const medalColors = ["#5b5675", "#d38a4a", "#d9e1f2", "#ffcc33"];
function medalModel(o = {}) {
  const tier = o.tier || 0;
  const root = new T.Group();
  if (!tier) {
    const ghost = cyl(root, "#ffffff", 0, 0.28, 0, 0.2, 0.04, 1, { opacity: 0.18 }, 24);
    ghost.rotation.x = Math.PI / 2;
    return root;
  }
  box(root, "#3d3570", 0, 0.03, 0, 0.36, 0.06, 0.2);
  cyl(root, "#3d3570", 0, 0.12, 0, 0.04, 0.16);
  const disc = cyl(root, medalColors[tier], 0, 0.34, 0, 0.2, 0.05, 1, { metal: 0.85, rough: 0.25 }, 28);
  disc.rotation.x = Math.PI / 2;
  const star = cyl(root, "#ffffff", 0, 0.34, 0.03, 0.08, 0.02, 1, { glow: medalColors[tier], glowI: 0.4 }, 5);
  star.rotation.x = Math.PI / 2;
  root.userData.rig = { disc };
  return root;
}
function kioskModel(o = {}) {
  const root = new T.Group();
  const c = o.color || "#ffffff";
  cyl(root, "#2d2850", 0, 0.1, 0, 1.6, 0.2, 1, {}, 36);
  const glow = cyl(root, c, 0, 0.22, 0, 1.35, 0.04, 1, { glow: c, glowI: 0.7 }, 36);
  const ring = torus(root, c, 0, 1.6, 0, 1.2, 0.03, { glow: c, glowI: 1.2, opacity: 0.85 });
  ring.rotation.x = Math.PI / 2;
  const ring2 = torus(root, c, 0, 2.3, 0, 0.9, 0.03, { glow: c, glowI: 1.2, opacity: 0.7 });
  ring2.rotation.x = Math.PI / 2;
  const icon = ball(root, c, 0, 2.0, 0, 0.32, 0.32, 0.32, { glow: c, glowI: 0.8, rough: 0.2 });
  root.userData.rig = { ring, ring2, icon, glow };
  return root;
}
function loomModel() {
  const root = new T.Group();
  ball(root, "#fff4d6", 0, 0, 0, 7, 7, 7, { glow: "#ffd38a", glowI: 1.4 });
  const threads = [];
  for (let i = 0; i < 4; i++) {
    const t = torus(root, ["#ff8fd0", "#7ef9ff", "#ffd23f", "#b48cff"][i], 0, 0, 0, 10 + i * 1.6, 0.05, { glow: ["#ff8fd0", "#7ef9ff", "#ffd23f", "#b48cff"][i], glowI: 1.5 });
    t.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    t.castShadow = false;
    threads.push(t);
  }
  root.traverse((o) => (o.castShadow = false));
  root.userData.rig = { threads };
  return root;
}

// ---- Set pieces --------------------------------------------------------
const pieceMakers = {
  "puff-bush"(r) {
    for (const [x, y, z, s] of [[0, 0.45, 0, 0.5], [0.35, 0.35, 0.1, 0.36], [-0.3, 0.32, -0.1, 0.34], [0.05, 0.7, -0.05, 0.32]])
      ball(r, "#5fcf7a", x, y, z, s);
  },
  "candy-tree"(r) {
    cyl(r, "#fff0f6", 0, 0.9, 0, 0.12, 1.8, 0.8);
    for (let i = 0; i < 5; i++) torus(r, "#ff6fa8", 0, 0.3 + i * 0.32, 0, 0.13, 0.12).rotation.x = Math.PI / 2;
    ball(r, "#ff9fd0", 0, 2.1, 0, 0.75, 0.62, 0.75);
    ball(r, "#ffd1ea", 0.35, 2.35, 0.2, 0.35);
  },
  pine(r) {
    cyl(r, "#8f5a3b", 0, 0.4, 0, 0.14, 0.8);
    cone(r, "#3faf7a", 0, 1.3, 0, 0.85, 1.2, {}, 10);
    cone(r, "#4cc48a", 0, 2.0, 0, 0.65, 1.0, {}, 10);
    cone(r, "#5fd89a", 0, 2.6, 0, 0.42, 0.8, {}, 10);
    ball(r, "#ffe14d", 0, 3.05, 0, 0.12, 0.12, 0.12, { glow: "#ffcc00", glowI: 1.2 });
  },
  "flower-bed"(r) {
    cyl(r, "#8f5a3b", 0, 0.12, 0, 0.85, 0.24, 1, {}, 18);
    cyl(r, "#5a3b2b", 0, 0.25, 0, 0.78, 0.04, 1, {}, 18);
    const cols = ["#ff6fa8", "#ffd23f", "#7ac8ff", "#ffffff", "#c58aff"];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, d = 0.2 + (i % 3) * 0.2;
      cyl(r, "#4caf63", Math.cos(a) * d, 0.4, Math.sin(a) * d, 0.02, 0.3);
      ball(r, cols[i % 5], Math.cos(a) * d, 0.58, Math.sin(a) * d, 0.1, 0.07, 0.1);
    }
  },
  mushroom(r) {
    cyl(r, "#fff6e6", 0, 0.4, 0, 0.16, 0.8, 0.8);
    ball(r, "#7f6bff", 0, 0.85, 0, 0.6, 0.35, 0.6, { glow: "#4b3cff", glowI: 0.25 });
    for (const [x, z] of [[0.3, 0.2], [-0.25, 0.3], [0, -0.35]]) ball(r, "#e6f0ff", x, 1.05, z, 0.08, 0.04, 0.08);
  },
  boulder(r) {
    ball(r, "#a89cc8", 0, 0.45, 0, 0.9, 0.65, 0.8, { flat: true });
    ball(r, "#bdb2dc", 0.35, 0.8, 0.1, 0.35, 0.3, 0.35, { flat: true });
  },
  crystal(r) {
    [[0, 0.8, 0, 0.3, 1.6], [0.35, 0.5, 0.1, 0.2, 1.0], [-0.3, 0.45, 0.2, 0.18, 0.9], [0.05, 0.4, -0.35, 0.16, 0.8]].forEach(([x, y, z, s, h], i) => {
      const c = cone(r, "#7ef9ff", x, y, z, s, h, { glow: "#3fd8ff", glowI: 0.6, rough: 0.15 }, 6);
      c.rotation.z = (i - 1.5) * 0.18;
    });
  },
  lamp(r) {
    cyl(r, "#3d3570", 0, 1.2, 0, 0.07, 2.4);
    cyl(r, "#3d3570", 0, 0.08, 0, 0.25, 0.16);
    ball(r, "#fff1a8", 0, 2.5, 0, 0.22, 0.22, 0.22, { glow: "#ffd24a", glowI: 1.6 });
    cone(r, "#3d3570", 0, 2.78, 0, 0.3, 0.2);
  },
  bench(r) {
    box(r, "#c98a5a", 0, 0.5, 0, 1.6, 0.1, 0.5);
    box(r, "#c98a5a", 0, 0.85, -0.22, 1.6, 0.4, 0.08);
    for (const x of [-0.65, 0.65]) box(r, "#3d3570", x, 0.25, 0, 0.1, 0.5, 0.45);
  },
  fence(r) {
    box(r, "#fff0dc", 0, 0.55, 0, 2.0, 0.1, 0.08);
    box(r, "#fff0dc", 0, 0.3, 0, 2.0, 0.1, 0.08);
    for (let i = 0; i < 5; i++) {
      box(r, "#fff6ea", -0.9 + i * 0.45, 0.4, 0, 0.14, 0.8, 0.1);
      cone(r, "#fff6ea", -0.9 + i * 0.45, 0.88, 0, 0.1, 0.16, {}, 4);
    }
  },
  flag(r) {
    cyl(r, "#e9eef8", 0, 1.6, 0, 0.05, 3.2, 1, { metal: 0.4 });
    ball(r, "#ffd23f", 0, 3.25, 0, 0.09);
    const f = box(r, "#ff5a6a", 0.45, 2.8, 0, 0.9, 0.55, 0.03);
    f.name = "cloth";
  },
  "lantern-line"(r) {
    for (const x of [-1.4, 1.4]) cyl(r, "#8f5a3b", x, 1.1, 0, 0.07, 2.2);
    const cols = ["#ff8fd0", "#ffd23f", "#7ef9ff", "#b48cff", "#7cf09a"];
    for (let i = 0; i < 5; i++) {
      const x = -1.0 + i * 0.5, y = 2.05 - Math.sin((i / 4) * Math.PI) * 0.35;
      ball(r, cols[i], x, y - 0.15, 0, 0.13, 0.17, 0.13, { glow: cols[i], glowI: 1.1 });
    }
    box(r, "#3d3570", 0, 2.05, 0, 2.8, 0.03, 0.03);
  },
  "wool-bale"(r) {
    const b = cyl(r, "#fff6e6", 0, 0.45, 0, 0.5, 1.2, 1, { rough: 1 });
    b.rotation.z = Math.PI / 2;
    for (const x of [-0.3, 0.3]) torus(r, "#c98a5a", x, 0.45, 0, 0.51, 0.04).rotation.y = Math.PI / 2;
  },
  trampoline(r) {
    cyl(r, "#3d3570", 0, 0.35, 0, 1.15, 0.12, 1, {}, 28);
    cyl(r, "#ff6fa8", 0, 0.42, 0, 1.0, 0.04, 1, { rough: 0.4 }, 28);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      cyl(r, "#3d3570", Math.cos(a) * 1.05, 0.17, Math.sin(a) * 1.05, 0.05, 0.34);
    }
  },
  fountain(r) {
    cyl(r, "#d9d2ef", 0, 0.3, 0, 1.35, 0.6, 1, {}, 28);
    cyl(r, "#59c7ff", 0, 0.58, 0, 1.2, 0.06, 1, { rough: 0.05, metal: 0.2, opacity: 0.85 }, 28);
    cyl(r, "#d9d2ef", 0, 1.0, 0, 0.2, 1.2);
    cyl(r, "#d9d2ef", 0, 1.6, 0, 0.6, 0.14, 1, {}, 20);
    const jet = ball(r, "#bdf0ff", 0, 2.0, 0, 0.2, 0.5, 0.2, { opacity: 0.6, glow: "#59c7ff", glowI: 0.3 });
    jet.name = "jet";
  },
  telescope(r) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const l = cyl(r, "#8f5a3b", Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3, 0.04, 1.3);
      l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    }
    const t = cyl(r, "#5a4bd6", 0, 1.35, 0.1, 0.14, 1.4, 0.75, { metal: 0.4, rough: 0.3 });
    t.rotation.x = -0.9;
    ball(r, "#ffd23f", 0, 1.25, 0, 0.12);
  },
  hammock(r) {
    for (const x of [-1.2, 1.2]) {
      cyl(r, "#8f5a3b", x, 0.9, 0, 0.1, 1.8);
      ball(r, "#4fbf6a", x, 2.0, 0, 0.45, 0.4, 0.45);
    }
    const h = ball(r, "#ffb3d1", 0, 0.75, 0, 1.1, 0.22, 0.4);
    h.name = "net";
  },
  cottage(r) {
    box(r, "#fff0dc", 0, 1.0, 0, 2.6, 2.0, 2.2);
    const roof = cone(r, "#ff6a5a", 0, 2.6, 0, 2.1, 1.4, { flat: true }, 4);
    roof.rotation.y = Math.PI / 4;
    box(r, "#8f5a3b", 0, 0.65, 1.11, 0.7, 1.3, 0.06);
    for (const x of [-0.85, 0.85]) box(r, "#7fe3ff", x, 1.2, 1.11, 0.5, 0.5, 0.05, { glow: "#ffd38a", glowI: 0.3 });
    box(r, "#c9b7a6", 0.7, 3.0, -0.4, 0.35, 0.9, 0.35);
  },
  windmill(r) {
    cyl(r, "#fff0dc", 0, 1.6, 0, 0.9, 3.2, 0.6, {}, 12);
    cone(r, "#5a4bd6", 0, 3.6, 0, 0.75, 0.9, {}, 12);
    const hub = new T.Group();
    hub.name = "spin";
    hub.position.set(0, 3.0, 0.75);
    r.add(hub);
    for (let i = 0; i < 4; i++) {
      const blade = box(hub, "#ffd23f", 0, 1.0, 0, 0.36, 2.0, 0.05);
      blade.position.set(Math.sin((i * Math.PI) / 2) * 1.0, Math.cos((i * Math.PI) / 2) * 1.0, 0);
      blade.rotation.z = (-i * Math.PI) / 2;
    }
    ball(hub, "#ff6a5a", 0, 0, 0.05, 0.18);
  },
  tower(r) {
    for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) box(r, "#c98a5a", x, 2.0, z, 0.2, 4.0, 0.2);
    box(r, "#e8d0b0", 0, 4.1, 0, 2.2, 0.2, 2.2);
    cone(r, "#5a4bd6", 0, 5.1, 0, 1.6, 1.2, {}, 4).rotation.y = Math.PI / 4;
    for (let i = 0; i < 6; i++) box(r, "#8f5a3b", 0, 0.4 + i * 0.6, 1.05, 0.8, 0.08, 0.12);
  },
  arch(r) {
    ["#ff5a6a", "#ffa63d", "#ffe14d", "#5fd89a", "#59c7ff", "#9b7bff"].forEach((c, i) => {
      const t = torus(r, c, 0, 0, 0, 2.0 - i * 0.16, 0.08, { rough: 0.5 }, Math.PI);
    });
    for (const x of [-2.1, 2.1]) ball(r, "#ffffff", x, 0.2, 0, 0.45, 0.35, 0.45);
  },
  "loom-beacon"(r) {
    cyl(r, "#3d3570", 0, 0.3, 0, 1.4, 0.6, 1, {}, 8);
    cyl(r, "#e9e2ff", 0, 2.3, 0, 0.35, 3.6, 0.6, {}, 8);
    const orb = ball(r, "#fff4d6", 0, 4.6, 0, 0.6, 0.6, 0.6, { glow: "#ffd38a", glowI: 2 });
    orb.name = "orb";
    const t = torus(r, "#ff8fd0", 0, 4.6, 0, 0.95, 0.04, { glow: "#ff8fd0", glowI: 1.4 });
    t.name = "spin";
  },
  "golden-ram"(r) {
    cyl(r, "#efe6c9", 0, 0.6, 0, 1.3, 1.2, 0.9, {}, 8);
    const s = sheepModel({ look: "god" });
    s.scale.setScalar(1.8);
    s.position.y = 1.2;
    s.traverse((o) => o.isMesh && (o.material = mat("#ffc23a", { metal: 0.8, rough: 0.25 })));
    s.userData.rig.flames.forEach((f) => (f.visible = false));
    r.add(s);
  },
  observatory(r) {
    cyl(r, "#e8e2f8", 0, 1.4, 0, 2.4, 2.8, 1, {}, 24);
    const dome = ball(r, "#9b7bff", 0, 2.8, 0, 2.3, 2.0, 2.3, { metal: 0.3, rough: 0.35 });
    dome.scale.y = 1.6;
    box(r, "#3d3570", 0, 3.6, 1.2, 0.8, 2.0, 1.5);
    const scope = cyl(r, "#ffd23f", 0, 4.2, 1.2, 0.3, 2.4, 0.8, { metal: 0.5 });
    scope.rotation.x = -0.7;
    box(r, "#8f5a3b", 0, 0.9, 2.41, 1.0, 1.8, 0.06);
  },
  "checker-arch"(r) {
    for (const x of [-2.0, 2.0]) cyl(r, "#e9eef8", x, 1.5, 0, 0.14, 3.0);
    for (let i = 0; i < 10; i++) box(r, i % 2 ? "#111" : "#fff", -1.8 + i * 0.4, 3.0, 0, 0.4, 0.5, 0.06);
    for (let i = 0; i < 10; i++) box(r, i % 2 ? "#fff" : "#111", -1.8 + i * 0.4, 3.5, 0, 0.4, 0.5, 0.06);
  },
  "tennis-net"(r) {
    box(r, "#59b36a", 0, 0.03, 0, 4.4, 0.06, 2.6);
    box(r, "#ffffff", 0, 0.07, 0, 4.2, 0.02, 0.05);
    box(r, "#f0f0f0", 0, 0.5, 0, 0.04, 0.9, 2.4, { opacity: 0.7 });
    ball(r, "#e6ff4d", 1.2, 0.14, 0.6, 0.12);
  },
  "ring-gate"(r) {
    const t = torus(r, "#9b7bff", 0, 1.6, 0, 1.3, 0.14, { glow: "#7ef9ff", glowI: 0.6 });
    t.name = "spin";
    cyl(r, "#3d3570", 0, 0.15, 0, 0.6, 0.3);
  },
  "lantern-tree"(r) {
    cyl(r, "#6a4a3a", 0, 1.0, 0, 0.2, 2.0, 0.7);
    ball(r, "#4fb37a", 0, 2.4, 0, 1.0, 0.75, 1.0);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26;
      ball(r, "#ffd38a", Math.cos(a) * 0.9, 1.7, Math.sin(a) * 0.9, 0.12, 0.16, 0.12, { glow: "#ffb030", glowI: 1.4 });
    }
  },
  "moon-lamp"(r) {
    cyl(r, "#2c3d55", 0, 0.8, 0, 0.08, 1.6);
    ball(r, "#e8fff8", 0, 1.9, 0, 0.45, 0.45, 0.45, { glow: "#3ef0c8", glowI: 0.9 });
  },
  "volcano-fountain"(r) {
    cone(r, "#4a2a3a", 0, 0.9, 0, 1.5, 1.8, { flat: true }, 10);
    ball(r, "#ff6a3d", 0, 1.9, 0, 0.45, 0.35, 0.45, { glow: "#ff4a00", glowI: 1.5 });
  },
  "cloud-podium"(r) {
    box(r, "#ffffff", 0, 0.5, 0, 1.2, 1.0, 1.2);
    box(r, "#d9e1f2", -1.2, 0.35, 0, 1.2, 0.7, 1.2);
    box(r, "#d38a4a", 1.2, 0.25, 0, 1.2, 0.5, 1.2);
    ball(r, "#ffcc33", 0, 1.3, 0, 0.3, 0.3, 0.3, { metal: 0.8, rough: 0.2 });
  },
  "comet-statue"(r) {
    cyl(r, "#3d3570", 0, 0.3, 0, 0.9, 0.6);
    ball(r, "#7ef9ff", 0, 2.0, 0, 0.5, 0.5, 0.5, { glow: "#3fd8ff", glowI: 1 });
    const tail = cone(r, "#b48cff", -0.9, 2.3, 0, 0.45, 1.8, { opacity: 0.7, glow: "#9b7bff", glowI: 0.6 });
    tail.rotation.z = Math.PI / 2.4;
  },
  "lyra-lamp"(r) {
    cyl(r, "#6a4a3a", 0, 1.4, 0, 0.12, 2.8);
    box(r, "#ffd38a", 0, 3.0, 0, 0.8, 1.0, 0.8, { glow: "#ffb030", glowI: 1.2, opacity: 0.9 });
    cone(r, "#6a4a3a", 0, 3.7, 0, 0.6, 0.4, {}, 4).rotation.y = Math.PI / 4;
  },
  "pool-trophy"(r) {
    cyl(r, "#2c3d55", 0, 0.3, 0, 0.7, 0.6);
    const cue = cyl(r, "#ffcc33", 0, 1.8, 0, 0.06, 2.8, 0.5, { metal: 0.8, rough: 0.2 });
    cue.rotation.z = 0.25;
    ball(r, "#ffffff", 0.3, 0.75, 0.2, 0.16);
  },
};
function pieceModel(o = {}) {
  const root = new T.Group();
  (pieceMakers[o.piece] || pieceMakers.boulder)(root);
  return root;
}

// ---- District landmarks ------------------------------------------------
const landmarkMakers = {
  speed(r, d) {
    const v = cone(r, "#4a2a3a", 0, 3.2, 0, 4.5, 6.4, { flat: true }, 12);
    ball(r, "#ff6a3d", 0, 6.2, 0, 1.3, 0.4, 1.3, { glow: "#ff4a00", glowI: 1.8 });
    const road = torus(r, "#2a2440", 0, 0.05, 0, 9.5, 0.5);
    road.rotation.x = Math.PI / 2;
    road.scale.z = 0.08;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      box(r, "#ffd23f", Math.cos(a) * 9.5, 0.1, Math.sin(a) * 9.5, 0.6, 0.04, 0.12).rotation.y = -a;
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      cone(r, "#ff7a2a", Math.cos(a) * 10.8, 0.3, Math.sin(a) * 10.8, 0.2, 0.6);
    }
  },
  sport(r) {
    for (let i = 0; i < 3; i++) {
      const t = torus(r, i % 2 ? "#ffffff" : "#d9e7ff", 0, 0.6 + i * 0.9, 0, 6 + i * 1.0, 0.5, { rough: 0.9 }, Math.PI * 1.2);
      t.rotation.x = Math.PI / 2;
      t.rotation.z = Math.PI * 0.9;
    }
    box(r, "#59b36a", 0, 0.05, 0, 6, 0.1, 3.4);
    box(r, "#ffffff", 0, 0.12, 0, 0.06, 0.02, 3.4);
    box(r, "#f0f0f0", 0, 0.55, 0, 0.05, 0.9, 3.3, { opacity: 0.7 });
    for (const [x, z] of [[-6, -5], [6, -5]]) ball(r, "#ffffff", x, 2.5, z, 1.8, 1.0, 1.4);
  },
  sky(r) {
    for (let i = 0; i < 5; i++) {
      const t = torus(r, i % 2 ? "#7ef9ff" : "#b48cff", Math.cos(i * 1.3) * 6, 3 + i * 1.1, Math.sin(i * 1.3) * 6, 1.3, 0.1, { glow: i % 2 ? "#3fd8ff" : "#9b7bff", glowI: 0.9 });
      t.rotation.y = i;
      t.name = "spin";
    }
    for (let i = 0; i < 7; i++)
      ball(r, "#8a7ab8", Math.cos(i * 0.9) * 9, 5 + (i % 3) * 2, Math.sin(i * 0.9) * 9, 0.6 + (i % 3) * 0.3, 0.5, 0.6, { flat: true });
  },
  story(r) {
    cyl(r, "#e6dcc8", 0, 4, 0, 1.6, 8, 0.8, {}, 10);
    cone(r, "#5a4bd6", 0, 8.9, 0, 1.8, 2.2, {}, 10);
    box(r, "#ffd38a", 0, 6.6, 1.25, 0.6, 0.9, 0.1, { glow: "#ffb030", glowI: 1.3 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const x = Math.cos(a) * 8, z = Math.sin(a) * 8;
      cyl(r, "#6a4a3a", x, 1.0, z, 0.2, 2.0, 0.7);
      ball(r, "#4fb37a", x, 2.4, z, 1.0, 0.75, 1.0);
      ball(r, "#ffd38a", x + 0.7, 1.7, z, 0.13, 0.17, 0.13, { glow: "#ffb030", glowI: 1.4 });
    }
  },
  moonpool(r) {
    const shell = ball(r, "#cfd8e6", 0, 3.5, -4, 6, 6, 6, { double: true, rough: 0.9, flat: true });
    shell.scale.set(6, 4.5, 3.2);
    box(r, "#1f7a6a", 0, 0.75, 0, 3.6, 0.18, 1.9);
    box(r, "#5a3b2b", 0, 0.45, 0, 3.9, 0.5, 2.2);
    for (const [x, z] of [[-1.7, -0.8], [1.7, -0.8], [-1.7, 0.8], [1.7, 0.8]]) cyl(r, "#5a3b2b", x, 0.2, z, 0.12, 0.4);
    ["#ff3b3b", "#ffd23f", "#3ef0c8", "#ffffff"].forEach((c, i) => ball(r, c, -0.8 + i * 0.5, 0.92, 0.2 - (i % 2) * 0.4, 0.09));
    for (let i = 0; i < 4; i++) ball(r, "#c9fff2", -6 + i * 4, 5.5, -2, 0.3, 0.3, 0.3, { glow: "#3ef0c8", glowI: 1.2 });
  },
  // WallSheep's market hall (H1): a columned exchange with a glowing frieze.
  // The live price board is added by the district, in front of the doors.
  wallsheep(r) {
    box(r, "#3a3f6e", 0, 0.2, 0, 9.4, 0.4, 5.4);
    box(r, "#4a5288", 0, 0.55, 0.2, 8.6, 0.3, 5.0);
    box(r, "#e9ecff", 0, 2.6, -0.6, 7.6, 3.8, 3.2, { rough: 0.8 });
    for (let i = 0; i < 6; i++) cyl(r, "#f6f4ff", -3.5 + i * 1.4, 2.65, 1.6, 0.26, 3.9, 0.85, {}, 14);
    box(r, "#d8dcff", 0, 4.75, 0.2, 8.4, 0.45, 4.6);
    box(r, "#7b99ec", 0, 5.05, 1.6, 8.0, 0.22, 0.1, { glow: "#7b99ec", glowI: 1.1 });
    const roof = cone(r, "#c9cff8", 0, 5.85, 0.2, 1, 1.5, { flat: true }, 4);
    roof.scale.set(6.2, 1.5, 3.4);
    roof.rotation.y = Math.PI / 4;
    box(r, "#2a2f5a", 0, 1.75, 0.95, 1.6, 2.2, 0.1);
    ball(r, "#ffd23f", 0, 6.9, 0.2, 0.45, 0.45, 0.45, { glow: "#ffd23f", glowI: 1.3 });
  },
};
// The four venue buildings in WallSheep, one per outside venue; `look` picks
// the venue (ff.venue.jupiter, ff.venue.pump, ff.venue.meteora, ff.venue.pancake).
const venueShapes = {
  jupiter: (r, c) => {
    ball(r, c, 0, 5.4, 0, 1.25, 1.25, 1.25, { glow: c, glowI: 0.5 });
    const ringV = torus(r, "#e9fffb", 0, 5.4, 0, 1.9, 0.06, { glow: c, glowI: 1.2 });
    ringV.rotation.x = 1.2;
    return ringV;
  },
  pump: (r, c) => {
    capsule(r, c, 0, 5.3, 0, 0.6, 1.0, { glow: c, glowI: 0.5 });
    return ball(r, "#ffffff", 0, 6.3, 0, 0.32, 0.32, 0.32, { glow: c, glowI: 1.4 });
  },
  meteora: (r, c) => {
    for (let i = 0; i < 3; i++) cone(r, c, -0.7 + i * 0.7, 5.1 + (i % 2) * 0.4, 0, 0.35, 1.1 + (i % 2) * 0.5, { glow: c, glowI: 0.6 }, 6);
    return ball(r, "#ffffff", 0, 6.4, 0, 0.22, 0.22, 0.22, { glow: c, glowI: 1.6 });
  },
  pancake: (r, c) => {
    for (let i = 0; i < 3; i++) cyl(r, i === 2 ? "#ffe9b0" : c, 0, 4.7 + i * 0.32, 0, 1.05 - i * 0.08, 0.26, 1, { glow: c, glowI: 0.35 }, 24);
    return ball(r, "#7a4a1a", 0, 5.75, 0, 0.3, 0.16, 0.3);
  },
};
function venueModel(o = {}) {
  const root = new T.Group();
  const c = o.color || "#7b99ec";
  box(root, "#2d2850", 0, 0.15, 0, 3.2, 0.3, 3.2);
  box(root, "#e4e8ff", 0, 2.0, 0, 2.4, 3.4, 2.4, { rough: 0.85 });
  box(root, c, 0, 3.85, 0, 2.7, 0.32, 2.7, { glow: c, glowI: 0.6 });
  for (const x of [-0.6, 0.6]) box(root, "#9fd8ff", x, 2.6, 1.21, 0.5, 0.7, 0.04, { glow: "#9fd8ff", glowI: 0.6 });
  box(root, "#3a2f6a", 0, 1.05, 1.21, 0.9, 1.5, 0.05);
  cyl(root, "#2d2850", 0, 4.3, 0, 0.12, 0.7);
  const top = (venueShapes[o.look] || venueShapes.jupiter)(root, c);
  root.userData.rig = { top };
  return root;
}
function landmarkModel(o = {}) {
  const r = new T.Group();
  (landmarkMakers[o.district] || landmarkMakers.sky)(r, o);
  return r;
}

// ---- Registry ----------------------------------------------------------
const builders = {
  "ff.sheep": sheepModel,
  "ff.rocket": rocketModel,
  "ff.island": islandModel,
  "ff.station.pad": padModel,
  "ff.station.garage": garageModel,
  "ff.station.shelf": shelfModel,
  "ff.station.wardrobe": wardrobeModel,
  "ff.station.bench": benchModel,
  "ff.station.aureus": aureusModel,
  "ff.medal": medalModel,
  "ff.kiosk": kioskModel,
  "ff.loom": loomModel,
  "ff.piece": pieceModel,
  "ff.landmark": landmarkModel,
  "ff.venue": venueModel,
};
// The stable names, with the option that picks a variant (for example
// ff.piece.pine or ff.landmark.speed). A GLB for a variant overrides only it.
export const modelNames = Object.freeze(Object.keys(builders));

// Overrides from fleecefall/models.json map a model name to a url, scale and y offset.
const overrides = new Map();
const pending = new Set();
let loader;
export async function loadOverrides(url) {
  try {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) return 0;
    const list = await res.json();
    const entries = Object.entries(list || {}).filter(([k, v]) => /^ff\.[a-z.-]+$/.test(k) && v && typeof v.url === "string");
    if (!entries.length) return 0;
    const { GLTFLoader } = await import("../vendor/GLTFLoader.js?v=671ecf68a9a2");
    loader ??= new GLTFLoader();
    await Promise.all(
      entries.map(async ([name, v]) => {
        try {
          const gltf = await loader.loadAsync(new URL(v.url, new URL(url, location.href)).href);
          overrides.set(name, { scene: gltf.scene, scale: +v.scale || 1, y: +v.y || 0 });
        } catch (e) {
          console.warn("Fleecefall model kept as placeholder", name, e);
        }
      }),
    );
    // Swap any placeholder already in the world.
    for (const g of pending) swap(g);
    return overrides.size;
  } catch {
    return 0;
  }
}
function variantName(name, o) {
  const v = o.piece || o.district || o.look;
  return v ? name + "." + v : name;
}
function swap(group) {
  const key = group.userData.model;
  const o = overrides.get(key) || overrides.get(key.split(".").slice(0, 2).join("."));
  if (!o) return;
  const clone = o.scene.clone(true);
  clone.scale.multiplyScalar(o.scale);
  clone.position.y += o.y;
  clone.traverse((m) => m.isMesh && ((m.castShadow = true), (m.receiveShadow = true)));
  group.clear();
  group.add(clone);
  group.userData.placeholder = false;
  pending.delete(group);
}
/** Make a model by stable name. Returns a Group whose `userData.rig` holds the
 * moving parts of the placeholder; a GLB override replaces the whole group. */
export function make(name, o = {}) {
  const build = builders[name];
  if (!build) throw Error("Unknown model " + name);
  const group = new T.Group();
  group.name = variantName(name, o);
  group.userData.model = group.name;
  group.userData.placeholder = true;
  const inner = build(o);
  group.add(inner);
  group.userData.rig = inner.userData.rig || {};
  if (overrides.has(group.name) || overrides.has(name)) swap(group);
  else if (!["ff.island", "ff.medal"].includes(name)) pending.add(group);
  return group;
}
// Free a world that is no longer shown. Shared geometries and materials stay
// cached; one-off geometry (islands, rings) and label textures are released.
export function dispose(group) {
  const shared = new Set(geos.values());
  const sharedMats = new Set(mats.values());
  group.traverse((o) => {
    pending.delete(o);
    if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      if (sharedMats.has(m)) continue;
      m.map?.dispose();
      m.dispose();
    }
  });
}
export { T };
