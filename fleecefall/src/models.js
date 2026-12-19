// Models for Fleecefall, each behind a stable name.
//
// Every model the game shows is made through `make(name, ...)`. The name builds
// a clear, chunky placeholder from primitives. When fleecefall/models.json maps
// the name to a GLB (the Blender pilots are the first), that file replaces the
// placeholder in place, at the same position, with no change to game code.
// docs/fleecefall/README.md ("Models") lists every name.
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
// Looks for the twenty pilots: wool, face, horns and one accessory each. `art`
// names the Blender pilot in assets/fleecefall/sheep/ (portrait <art>.webp; the
// model itself is listed in fleecefall/models.json).
export const sheepLooks = Object.freeze({
  god: { name: "GodSheep", wool: "#fffaf0", face: "#3a2d3f", horn: "#ffbf2a", extra: "shades", art: "god" },
  party: { name: "Party Sheep", wool: "#ffe6f6", face: "#4a2b45", horn: "#f2c58a", extra: "cap", art: "party" },
  crazy: { name: "CrazySheep", wool: "#f4ffe6", face: "#3e3550", horn: "#e9c49b", extra: "oddeyes", art: "crazy" },
  coat: { name: "Cool Sheep", wool: "#f6efe6", face: "#40312b", horn: "#d8b48c", extra: "coat", art: "cool" },
  astro: { name: "Astronaut", wool: "#f3f6ff", face: "#33304a", horn: "#cfd6e6", extra: "helmet", art: "astro" },
  lab: { name: "Engineer Sheep", wool: "#f7fbef", face: "#353843", horn: "#d9bf8e", extra: "flightcap", art: "engineer" },
  sunny: { name: "Sunny Sheep", wool: "#fff6cf", face: "#4b3626", horn: "#f0c070", extra: "sunglasses", art: "sunny" },
  club: { name: "BeetjiceeSheep", wool: "#efe9ff", face: "#2d2640", horn: "#c9a7ff", extra: "headphones", art: "beetjicee" },
  bonbon: { name: "Bonbon", wool: "#ff96c6", face: "#5a2b47", horn: "#ffd0e6", art: "bonbon" },
  sleet: { name: "Sleet", wool: "#a4eaff", face: "#24405a", horn: "#e8fbff", art: "sleet" },
  berry: { name: "Berrybud", wool: "#b8ef78", face: "#3a4a22", horn: "#f7a1c4", art: "berrybud" },
  quartz: { name: "Quartz", wool: "#d1a5ff", face: "#3b2a5a", horn: "#f1e6ff", art: "quartz" },
  kip: { name: "Kip", wool: "#84eee1", face: "#1f4a46", horn: "#e9fff9", art: "kip" },
  flare: { name: "Emberhorn", wool: "#ff9861", face: "#4a2415", horn: "#ffd86b", art: "emberhorn" },
  buzz: { name: "Bumble", wool: "#ffd95b", face: "#3a2c12", horn: "#2a2a2a", art: "bumble" },
  bat: { name: "Velvet", wool: "#9c87de", face: "#251c3f", horn: "#5e4aa0", art: "velvet" },
  lune: { name: "Lunelle", wool: "#dce4ff", face: "#2c3157", horn: "#fff6c9", art: "lunelle" },
  storm: { name: "Jolt", wool: "#ffda88", face: "#3e2a13", horn: "#ee5627", art: "jolt" },
  coral: { name: "Coraline", wool: "#ffa2a7", face: "#4b1f2c", horn: "#f84d85", art: "coraline" },
  nova: { name: "Supernova", wool: "#807afa", face: "#1e1b4a", horn: "#42f9fc", art: "supernova" },
  // The eighty of the 2026 gallery (fleecefall/src/pilots.js). Until a pilot's
  // Blender model lands (models.json, art) it flies as this placeholder in its
  // own colours. `ornament` and `eyes` (dark unless the gallery names a
  // colour) dress the classic model in the classic-view games
  // (classic-sheep.js).
  rocket: { name: "RocketSheep", wool: "#fff4de", face: "#f7d9bc", horn: "#e8333c", extra: "helmet", art: "rocket" },
  aureus: { name: "Aureus", wool: "#f2c640", face: "#f3d6b0", horn: "#b8732e", art: "aureus" },
  candy: { name: "Candy Sheep", wool: "#fff1dd", face: "#f7d9bc", horn: "#ff5c9a", extra: "sunglasses", ornament: "bow", art: "candy" },
  goldgod: { name: "Golden GodSheep", wool: "#ffcb2e", face: "#f6d2a8", horn: "#ffb020", extra: "shades", ornament: "thunder", art: "goldgod" },
  frost: { name: "Frost", wool: "#fff4de", face: "#f7d9bc", horn: "#2f6bff", extra: "flightcap", ornament: "ice", art: "frost" },
  bubble: { name: "Bubble", wool: "#fff1dd", face: "#f7d9bc", horn: "#9ee6b8", extra: "helmet", art: "bubble" },
  pepper: { name: "Pepper", wool: "#2b2230", face: "#3a2a33", horn: "#e5202e", extra: "coat", ornament: "flame", eyes: "#e09a22", art: "pepper" },
  cotton: { name: "Cotton", wool: "#bff2d8", face: "#f7d9bc", horn: "#b6f03c", extra: "headphones", art: "cotton" },
  streak: { name: "Nova", wool: "#26246a", face: "#f3d2c4", horn: "#ff4fb8", extra: "sunglasses", art: "streak" },
  mochi: { name: "Mochi", wool: "#ffb8cf", face: "#f7d9bc", horn: "#e0408c", extra: "helmet", ornament: "bow", art: "mochi" },
  blaze: { name: "Blaze", wool: "#e8742a", face: "#f3cfa8", horn: "#6b3a1e", extra: "coat", ornament: "flame", art: "blaze" },
  rally: { name: "Rally", wool: "#fff1dd", face: "#3a2a2e", horn: "#e0283c", extra: "cap", art: "rally" },
  wallsheep: { name: "WallSheep", wool: "#d9d6e6", face: "#3a2a33", horn: "#d9b44a", extra: "coat", art: "wallsheep" },
  lyra: { name: "Crown of Lyra", wool: "#bdefd0", face: "#f7d9bc", horn: "#ff8a70", ornament: "coral", art: "lyra" },
  cinder: { name: "Cinder Regent", wool: "#e8352a", face: "#2e2226", horn: "#4a3a3a", ornament: "flame", art: "cinder" },
  rimewing: { name: "Rimewing", wool: "#f2f6ff", face: "#7da8f0", horn: "#c8d0e0", ornament: "ice", art: "rimewing" },
  weaver: { name: "The Night Weaver", wool: "#3a1f45", face: "#2a1830", horn: "#1e1424", ornament: "moon", art: "weaver" },
  kumo: { name: "Kumo", wool: "#fff1dd", face: "#f7d9bc", horn: "#e5302a", eyes: "#36a65b", art: "kumo" },
  flint: { name: "Flint", wool: "#9a938a", face: "#b8afa6", horn: "#8c7660", art: "flint" },
  pip: { name: "Pip", wool: "#fff1dd", face: "#26222a", horn: "#e5302a", art: "pip" },
  mare: { name: "Mare", wool: "#f6cf5a", face: "#6b4a36", horn: "#ff6a88", ornament: "coral", art: "mare" },
  toru: { name: "Toru", wool: "#2a2230", face: "#f3d2c4", horn: "#3fd7c8", ornament: "fins", art: "toru" },
  slush: { name: "Slush", wool: "#c8642e", face: "#f7d9bc", horn: "#b6e03c", extra: "flightcap", ornament: "ice", art: "slush" },
  solstice: { name: "Solstice", wool: "#2a2560", face: "#f3d6c8", horn: "#8fe9ff", ornament: "ice", art: "solstice" },
  topspin: { name: "Topspin", wool: "#f2b84a", face: "#f7d9bc", horn: "#8a5a34", extra: "cap", art: "topspin" },
  clementine: { name: "Clementine", wool: "#ffe2c6", face: "#f7d9bc", horn: "#ff8a2a", art: "clementine" },
  mint: { name: "Mint", wool: "#cff5dd", face: "#2e2a2e", horn: "#2e8a4a", art: "mint" },
  rose: { name: "Rose", wool: "#d9234f", face: "#f7d9bc", horn: "#ff7aa8", art: "rose" },
  skippa: { name: "Skippa", wool: "#c08040", face: "#5a3a2a", horn: "#a040e0", extra: "headphones", art: "skippa" },
  gale: { name: "Gale", wool: "#e8e6e0", face: "#f7d9bc", horn: "#ff8a1f", extra: "helmet", art: "gale" },
  axle: { name: "Axle", wool: "#b8b2aa", face: "#f3d2b8", horn: "#a0602e", extra: "cap", art: "axle" },
  vinyl: { name: "Vinyl", wool: "#e6c8f2", face: "#f7d9bc", horn: "#ff4fb8", art: "vinyl" },
  drift: { name: "Drift", wool: "#4a2a7a", face: "#f3d2c4", horn: "#e8e0f0", extra: "coat", art: "drift" },
  piston: { name: "Piston", wool: "#fff4e6", face: "#f7d9bc", horn: "#7a4a2a", extra: "flightcap", art: "piston" },
  vesper: { name: "Vesper", wool: "#b8203a", face: "#6b4a3a", horn: "#f2c640", art: "vesper" },
  wooldart: { name: "Wooldart", wool: "#ffd23f", face: "#3a2a2e", horn: "#f2f2f2", extra: "helmet", art: "wooldart" },
  manta: { name: "Manta", wool: "#d63f9a", face: "#2e2230", horn: "#222028", extra: "sunglasses", ornament: "fins", art: "manta" },
  halo: { name: "Halo", wool: "#fff4de", face: "#f7d9bc", horn: "#f2c640", extra: "sunglasses", ornament: "orbit", art: "halo" },
  rivet: { name: "Rivet", wool: "#b85a30", face: "#f3cfa8", horn: "#c8c0b0", art: "rivet" },
  tachyon: { name: "Tachyon", wool: "#3fa8ff", face: "#1e2a6a", horn: "#c8d8f0", ornament: "thunder", eyes: "#36a65b", art: "tachyon" },
  sporeling: { name: "Sporeling", wool: "#9cc84a", face: "#f7d9bc", horn: "#e8383c", ornament: "leaf", art: "sporeling" },
  puddle: { name: "Puddle", wool: "#b8a8f0", face: "#f7d9bc", horn: "#ffd23f", ornament: "leaf", eyes: "#3d8fe0", art: "puddle" },
  bramble: { name: "Bramble", wool: "#8a5a34", face: "#6b4a36", horn: "#c89a5a", ornament: "leaf", art: "bramble" },
  gloam: { name: "Gloam", wool: "#2a2e6a", face: "#f7d9bc", horn: "#cff2b0", ornament: "moon", art: "gloam" },
  dune: { name: "Dune", wool: "#e8c07a", face: "#f3cfa8", horn: "#a0603a", ornament: "gem", eyes: "#36a65b", art: "dune" },
  nori: { name: "Nori", wool: "#f4f8ff", face: "#f7d9bc", horn: "#3fa84a", ornament: "coral", eyes: "#3d8fe0", art: "nori" },
  opaline: { name: "Opaline", wool: "#f6d8e8", face: "#f7d9bc", horn: "#f2e6f8", ornament: "gem", art: "opaline" },
  cumulus: { name: "Cumulus", wool: "#a8a0b8", face: "#6a6278", horn: "#e8e8f0", ornament: "thunder", art: "cumulus" },
  crackle: { name: "Crackle", wool: "#5ab83a", face: "#f7d9bc", horn: "#ff8a2a", ornament: "flame", art: "crackle" },
  flicker: { name: "Flicker", wool: "#ffe04a", face: "#2e2a3a", horn: "#fff2a0", ornament: "bee", art: "flicker" },
  kiri: { name: "Kiri", wool: "#8a8494", face: "#5a5262", horn: "#3a3440", eyes: "#36a65b", art: "kiri" },
  tsubaki: { name: "Tsubaki", wool: "#ffb0c8", face: "#f7d9bc", horn: "#d8203a", ornament: "bow", art: "tsubaki" },
  sumi: { name: "Sumi", wool: "#f4f2ee", face: "#f7d9bc", horn: "#2a2228", art: "sumi" },
  ryoku: { name: "Ryoku", wool: "#6a8a2a", face: "#f3cfa8", horn: "#3fd77a", ornament: "leaf", art: "ryoku" },
  lotus: { name: "Lotus", wool: "#fff4e6", face: "#b8a0d8", horn: "#ff8ab8", ornament: "leaf", art: "lotus" },
  orion: { name: "Orion", wool: "#6a6278", face: "#f3d2c4", horn: "#1e1830", ornament: "orbit", art: "orion" },
  fernwick: { name: "Fernwick", wool: "#fff0d4", face: "#f7d9bc", horn: "#6a8a2a", ornament: "leaf", eyes: "#36a65b", art: "fernwick" },
  iona: { name: "Iona", wool: "#ffc8d8", face: "#6b4a3a", horn: "#e89ab0", art: "iona" },
  morel: { name: "Morel", wool: "#c8a8f0", face: "#f7d9bc", horn: "#f2c640", ornament: "moon", art: "morel" },
  zephyr: { name: "Zephyr", wool: "#fff0dc", face: "#f7d9bc", horn: "#3fa84a", ornament: "leaf", art: "zephyr" },
  taffy: { name: "Taffy", wool: "#ffb0d0", face: "#f7d9bc", horn: "#ffd23f", ornament: "bow", art: "taffy" },
  sorbet: { name: "Sorbet", wool: "#ffe680", face: "#f7d9bc", horn: "#ff6a88", ornament: "bow", art: "sorbet" },
  mac: { name: "Mac", wool: "#e8963a", face: "#f7d9bc", horn: "#ff4a5a", extra: "cap", art: "mac" },
  truffle: { name: "Truffle", wool: "#7a4a2e", face: "#f3cfa8", horn: "#e8c890", art: "truffle" },
  boba: { name: "Boba", wool: "#fff0d8", face: "#f7d9bc", horn: "#b890e0", art: "boba" },
  pogo: { name: "Pogo", wool: "#e8282e", face: "#6b4a36", horn: "#3fc8c0", ornament: "thunder", art: "pogo" },
  tempo: { name: "Tempo", wool: "#c8a0f0", face: "#f7d9bc", horn: "#ff8a2a", extra: "headphones", art: "tempo" },
  riff: { name: "Riff", wool: "#fff0e6", face: "#6b4a3a", horn: "#9a9aa8", ornament: "thunder", art: "riff" },
  aria: { name: "Aria", wool: "#f2d07a", face: "#6b4a3a", horn: "#e0b0f0", art: "aria" },
  tambor: { name: "Tambor", wool: "#fff0dc", face: "#6b4a3a", horn: "#f2c640", art: "tambor" },
  postie: { name: "Postie", wool: "#fff0dc", face: "#f7d9bc", horn: "#ffd23f", extra: "flightcap", art: "postie" },
  brine: { name: "Captain Brine", wool: "#fff4e6", face: "#f7d9bc", horn: "#a0603a", art: "brine" },
  azulejo: { name: "Azulejo", wool: "#fff4e6", face: "#f0b93a", horn: "#2a5ac8", art: "azulejo" },
  kepler: { name: "Kepler", wool: "#fff0d4", face: "#f7d9bc", horn: "#c8963a", ornament: "moon", art: "kepler" },
  orbit: { name: "Orbit", wool: "#fff4e6", face: "#2a2e3a", horn: "#ffc830", ornament: "orbit", art: "orbit" },
  urze: { name: "Urze", wool: "#e8dcc8", face: "#d8ccbc", horn: "#c8b08a", art: "urze" },
  bram: { name: "Bram", wool: "#f0e6d8", face: "#2a2228", horn: "#4a3a30", art: "bram" },
  saffron: { name: "Saffron", wool: "#b8703a", face: "#c88a5a", horn: "#4a80d8", art: "saffron" },
  onyx: { name: "Onyx", wool: "#241e22", face: "#1e1a1e", horn: "#3a2e28", eyes: "#e09a22", art: "onyx" },
  astral: { name: "Astral Crown", wool: "#8fd8ff", face: "#1e1a4a", horn: "#f2c640", ornament: "orbit", art: "astral" },
  // Number 101: the villain of Lowfold's story (lowfold-story.js), worn once
  // he has been caught in Devil's Due. His stand-in wears his own pieces
  // (devilParts), so he is himself in the wardrobe and in the city alike
  // while his Blender model (art/fleecefall/sheep/lowfold.py) downloads.
  devil: { name: "Sheep Devil", wool: "#b3202a", face: "#2a1418", horn: "#15111a", extra: "devil", ornament: "flame", eyes: "#ffd23f", art: "devil" },
});

// Sheep Devil's own pieces on the stand-in sheep: yellow eyes with slit pupils
// under mean brows, tall horns hooked at the tip, a goatee, a cape with a high
// collar, a gold chain with a bobbin for a medallion, and a thin tail with an
// arrow tip. Returns the tail, which the city swishes (rig.tail).
function devilParts(body, head, look) {
  const black = look.horn;
  const dark = { rough: 0.4, metal: 0.2 }, gold = { rough: 0.3, metal: 0.8 };
  // The cape over his back, and its collar standing up behind the head.
  ball(body, black, 0, 0.8, -0.16, 0.46, 0.3, 0.5, dark);
  for (const s of [-1, 1]) {
    box(body, black, s * 0.2, 0.92, 0.3, 0.3, 0.42, 0.04, dark).rotation.set(0, -s * 0.6, s * 0.3);
    ball(head, look.eyes, s * 0.11, 0.06, 0.33, 0.075, 0.085, 0.05, { glow: "#ffb000", glowI: 0.7 });
    ball(head, black, s * 0.11, 0.055, 0.372, 0.018, 0.06, 0.02, dark);
    // Brows that slope down to the nose.
    box(head, black, s * 0.12, 0.125, 0.36, 0.17, 0.035, 0.05, dark).rotation.z = -s * 0.5;
    // A horn: up and out, then hooked in at the tip.
    const horn = new T.Group();
    horn.position.set(s * 0.17, 0.24, 0.02);
    horn.rotation.z = -s * 0.42;
    cone(horn, black, 0, 0.19, 0, 0.075, 0.42, dark, 12);
    cone(horn, black, s * 0.05, 0.44, 0, 0.045, 0.2, dark, 12).rotation.z = s * 0.75;
    head.add(horn);
  }
  torus(body, "#ffcf3d", 0, 0.84, 0.46, 0.2, 0.13, gold).rotation.x = 1.15;
  cyl(body, "#ffcf3d", 0, 0.66, 0.62, 0.07, 0.03, 1, gold, 12).rotation.x = Math.PI / 2;
  cone(head, black, 0, -0.33, 0.25, 0.07, 0.24, dark, 12).rotation.x = Math.PI;
  const tail = new T.Group();
  tail.position.set(0, 0.72, -0.56);
  body.add(tail);
  cyl(tail, look.face, 0, 0.3, -0.13, 0.03, 0.7, 1, undefined, 12).rotation.x = -0.4;
  cone(tail, look.wool, 0, 0.7, -0.3, 0.1, 0.22, undefined, 12).rotation.x = -0.4;
  return tail;
}

// The stand-in pilot. `pack: false` leaves the rocket pack off: a pilot who
// walks the city as one of its people (Sheep Devil at his mill).
function sheepModel(o = {}) {
  const look = sheepLooks[o.look] || sheepLooks.god;
  const devil = look.extra === "devil";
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
    ball(leg, devil ? look.horn : look.face, 0, -0.4, 0.02, 0.09, 0.07, 0.11);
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
    if (devil) continue;
    const eyeColor = look.extra === "oddeyes" ? (s < 0 ? "#43a8ff" : "#ff63b4") : "#ffffff";
    ball(head, eyeColor, s * 0.11, 0.06, 0.33, 0.075, 0.09, 0.05);
    ball(head, "#14101c", s * 0.11, 0.055, 0.37, 0.04, 0.05, 0.03);
    const horn = torus(head, look.horn, s * 0.22, 0.17, -0.02, 0.12, 0.35, { rough: 0.4, metal: look.extra === "shades" ? 0.6 : 0 }, Math.PI * 1.4);
    horn.rotation.set(0, s * Math.PI / 2, s * 0.6);
  }
  ball(head, devil ? "#5a2a30" : "#ff9fb6", 0, -0.13, 0.36, 0.06, 0.035, 0.03);
  const ex = look.extra;
  const tail = devil ? devilParts(body, head, look) : null;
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
  if (o.pack === false) pack.visible = false;
  root.userData.rig = { body, head, legs, flames, pack };
  if (tail) root.userData.rig.tail = tail;
  return root;
}

// A pilot cast in one material, for statues. It shows the placeholder until
// that pilot's GLB loads (when models.json lists one), then the real model.
const statues = new Set();
function statue(look, color, o = {}, onDress) {
  const g = new T.Group();
  const material = mat(color, o);
  shine(material);
  g.userData.statue = { key: "ff.sheep." + look, material, onDress, dressed: false };
  const s = sheepModel({ look });
  s.traverse((m) => m.isMesh && !m.material.transparent && (m.material = material));
  s.userData.rig.flames.forEach((f) => (f.visible = false));
  g.add(s);
  statues.add(g);
  dressStatue(g);
  return g;
}
function dressStatue(g) {
  const st = g.userData.statue;
  const e = overrides.get(st.key);
  if (!e) {
    if (entries.has(st.key)) load(st.key);
    return;
  }
  const c = e.scene.clone(true);
  c.scale.setScalar(e.scale);
  c.position.y = e.y;
  // A statue is one solid colour, so a see-through part (RocketSheep's glass
  // helmet) would become a grey ball over the face: it stays out instead.
  c.traverse((m) => {
    if (!m.isMesh) return;
    if (m.material?.transparent) m.visible = false;
    else (m.material = st.material), (m.castShadow = m.receiveShadow = true);
  });
  g.clear();
  g.add(c);
  statues.delete(g);
  st.dressed = true;
  st.onDress?.(g);
}

// ---- Twin-rocket pack and jet flames -----------------------------------
// The pack every pilot GLB wears, in the pilots' own units: the origin is the
// middle of the face that rests on the wool, and the back is -z. The real pack
// is the Engineer's (assets/fleecefall/sheep/pack.glb); this shows only if it
// is missing. Nozzle exits, for the flames:
const PACK_NOZZLES = Object.freeze([[-0.27, -0.41, -0.15], [0.27, -0.41, -0.15]]);
function packModel() {
  const root = new T.Group();
  box(root, "#5a4bd6", 0, 0, -0.06, 0.6, 0.5, 0.12, { rough: 0.5 });
  for (const [x, y, z] of PACK_NOZZLES) {
    cyl(root, "#e9eef8", x, y + 0.33, z, 0.13, 0.56, 1, { metal: 0.3, rough: 0.35 });
    cone(root, "#ff5a5f", x, y + 0.7, z, 0.13, 0.18);
    cyl(root, "#3d3570", x, y + 0.03, z, 0.1, 0.06, 0.8);
  }
  return root;
}
// A jet flame hanging from a nozzle exit. Its origin is the nozzle, so scaling
// y (the player's flicker) stretches it downwards.
function flame() {
  const f = new T.Group();
  const outer = cone(f, "#ff9a2e", 0, -0.27, 0, 0.11, 0.54, { glow: "#ff7a00", glowI: 1.6, opacity: 0.78 });
  const core = cone(f, "#fff4cf", 0, -0.16, 0, 0.055, 0.32, { glow: "#ffe08a", glowI: 2.6 });
  for (const c of [outer, core]) {
    c.rotation.x = Math.PI;
    c.castShadow = c.receiveShadow = false;
  }
  f.visible = false;
  return f;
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
  // Top: a meadow with soft lighter and darker patches and a rounded rim.
  const top = new T.Mesh(groundTop(R, grass, o.seed || 7), kitMat("ground", "#ffffff"));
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
  const crumbs = [];
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2, d = R * (0.7 + rnd() * 0.5);
    const r = 0.5 + rnd() * 0.9;
    const crumb = cone(root, rock, Math.cos(a) * d, -4 - rnd() * 5, Math.sin(a) * d, r, r * 1.8, { flat: true }, 6);
    crumb.rotation.x = Math.PI;
    crumbs.push(crumb);
  }
  // The cone and its crumbs stand in until Blender's underside loads (below).
  root.userData.under = { o, R, seed: o.seed || 7, cone: u, stand: [u, ...crumbs], group: null };
  undersides.add(root);
  dressUnder(root);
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
  const stand = [tufts];
  const stones = Math.round(R * 2.2);
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * Math.PI * 2 + rnd() * 0.2;
    const s = 0.25 + rnd() * 0.35;
    stand.push(ball(root, o.stone || "#b9a7d8", Math.cos(a) * (R - 0.35), -0.05, Math.sin(a) * (R - 0.35), s, s * 0.6, s, { flat: true }));
  }
  // Big islands wear the Blender island kit once it loads; the tufts and edge
  // stones above stand in until then. The star map's little islands keep them.
  root.userData.kit = { o, R, seed: o.seed || 7, clear: [], stand, meshes: [], dressed: false };
  if (R >= 8) {
    islands.add(root);
    dressIsland(root);
  }
  return root;
}

// The island's grass top: rings out to the rim, then the rim's rounded edge
// down to the dirt band. Colour lives in the vertices: the island's grass with
// soft, seeded lighter and darker patches, a touch darker over the edge.
function groundTop(R, grass, seed) {
  const inner = R - 0.6;
  const prof = [];
  const rings = Math.max(6, Math.round(inner / 0.85));
  for (let i = 0; i <= rings; i++) prof.push([(inner * i) / rings, 0]);
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    prof.push([inner + Math.sin(a) * 0.6, -0.6 + Math.cos(a) * 0.6]);
  }
  prof.push([R, -1.2]);
  const seg = 96;
  const pos = new Float32Array(prof.length * seg * 3);
  const col = new Float32Array(prof.length * seg * 3);
  const hsl = new T.Color(grass).getHSL({});
  let s = (seed * 131 + 7) % 2147483647;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ph = [rnd(), rnd(), rnd(), rnd()].map((x) => x * Math.PI * 2);
  const c = new T.Color();
  let p = 0;
  for (const [r, y] of prof)
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const n = 0.5 * Math.sin(x * 0.45 + ph[0]) * Math.sin(z * 0.4 + ph[1]) + 0.3 * Math.sin(x * 1.1 + z * 0.8 + ph[2]) + 0.2 * Math.sin(z * 1.6 - x * 0.7 + ph[3]);
      const edge = Math.max(0, (r - inner) / 0.6);
      c.setHSL(hsl.h + n * 0.025, Math.min(1, hsl.s * (1 + n * 0.16)), Math.min(1, hsl.l * (1 + n * 0.2 - edge * 0.15)));
      pos.set([x, y, z], p * 3);
      col.set([c.r, c.g, c.b], p * 3);
      p++;
    }
  const idx = [];
  for (let j = 0; j < prof.length - 1; j++)
    for (let k = 0; k < seg; k++) {
      const a = j * seg + k, b = j * seg + ((k + 1) % seg), out = a + seg, outB = b + seg;
      if (j > 0) idx.push(a, b, out);
      idx.push(b, outB, out);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  g.setAttribute("color", new T.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---- Island kit --------------------------------------------------------
// Blender's grass clumps, daisies, blossoms, glowing moonbells, toadstools and
// faceted stones (assets/fleecefall/island/kit.glb, "ff.island.kit" in
// models.json), scattered over every big island once the kit has loaded. The
// grass and stones are white in the kit and take each island's own tuft and
// stone colours; the flowers keep theirs. The layout is seeded, so an island
// looks the same each visit, and the spots clearIsland names stay bare.
const KIT = "ff.island.kit";
const islands = new Set();
const kitMats = new Map();
function kitMat(kind, color) {
  const key = kind + color;
  if (!kitMats.has(key)) {
    const m = new T.MeshStandardMaterial({ color, vertexColors: true, roughness: kind === "stone" ? 0.85 : 0.92, side: kind === "grass" ? T.DoubleSide : T.FrontSide });
    kept.add(m);
    kitMats.set(key, m);
  }
  return kitMats.get(key);
}
// The kit's pieces by name ("Clump_0", "Daisy" ...), each a list of
// [geometry, material, matrix] parts, one per material the piece uses.
const kitParts = new WeakMap();
function kitPieces(scene) {
  if (!kitParts.has(scene)) {
    const parts = {};
    scene.updateMatrixWorld(true);
    for (const node of scene.getObjectByName("Kit_Root")?.children || []) {
      const list = [];
      node.traverse((m) => m.isMesh && list.push([m.geometry, m.material, m.matrixWorld.clone()]));
      parts[node.name.replace(/^Kit_/, "")] = list;
    }
    kitParts.set(scene, parts);
  }
  return kitParts.get(scene);
}
// Where everything grows on an island of radius R: meadow patches of grass,
// a fringe of tall grass along the rim, little beds of one kind of flower,
// stones round the edge with the odd toadstool in their shade, and a few
// stones out in the meadow. Every spot is drawn whatever is cleared later, so
// clearing a spot never moves the others.
export function kitSpots(R, seed) {
  let s = (seed * 7919 + 13) % 2147483647;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const inner = R - 0.6;
  const groundY = (r) => (r <= inner ? 0 : -0.6 + Math.sqrt(Math.max(0, 0.36 - (r - inner) ** 2)));
  const spots = [];
  const put = (piece, x, z, scale, tilt = 0) => {
    const s = { piece, x, z, y: groundY(Math.hypot(x, z)), scale, yaw: rnd() * Math.PI * 2, tilt: (rnd() - 0.5) * tilt, lean: rnd() * Math.PI * 2 };
    spots.push(s);
    return s;
  };
  const patches = Array.from({ length: Math.round(R * 0.9) }, () => {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (inner - 1);
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
  const n = Math.round(R * R);
  for (let i = 0; i < n; i++) {
    let x, z;
    if (rnd() < 0.75) {
      const [px, pz] = patches[Math.floor(rnd() * patches.length)];
      const a = rnd() * Math.PI * 2, d = rnd() * rnd() * 2.6;
      [x, z] = [px + Math.cos(a) * d, pz + Math.sin(a) * d];
    } else {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (inner - 0.4);
      [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    }
    const kind = rnd() < 0.55 ? "Clump_0" : "Clump_1";
    const scale = 0.95 + rnd() * 0.6;
    // Every other meadow clump is spare: phone mode leaves it out. The rim's
    // fringe, the flowers and the stones always grow, so the island keeps its
    // outline and colours.
    if (Math.hypot(x, z) < inner - 0.3) put(kind, x, z, scale, 0.25).spare = i % 2 === 1;
  }
  const fringe = Math.round(R * 2.4);
  for (let i = 0; i < fringe; i++) {
    const a = (i / fringe) * Math.PI * 2 + rnd() * 0.15, d = inner - 0.15 + rnd() * 0.3;
    put("Clump_2", Math.cos(a) * d, Math.sin(a) * d, 1.0 + rnd() * 0.6, 0.35);
  }
  // Beds take turns, so every island has each kind of flower.
  const kinds = ["Daisy", "Blossom", "Moonbell", "Daisy", "Blossom"];
  const beds = Math.round(R * 0.8);
  const first = Math.floor(rnd() * kinds.length);
  for (let b = 0; b < beds; b++) {
    const kind = kinds[(first + b) % kinds.length];
    const a = rnd() * Math.PI * 2, d = 1.5 + Math.sqrt(rnd()) * (inner - 2.5);
    const [cx, cz] = [Math.cos(a) * d, Math.sin(a) * d];
    const m = 4 + Math.floor(rnd() * 3);
    for (let i = 0; i < m; i++) {
      const aa = rnd() * Math.PI * 2, dd = 0.25 + rnd() * 0.7;
      put(kind, cx + Math.cos(aa) * dd, cz + Math.sin(aa) * dd, 1.15 + rnd() * 0.45, 0.3);
    }
  }
  const stones = Math.round(R * 2.2);
  const shade = Math.floor(rnd() * 6);
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * Math.PI * 2 + rnd() * 0.2, d = R - 0.35;
    put("Stone_" + Math.floor(rnd() * 3), Math.cos(a) * d, Math.sin(a) * d, 0.8 + rnd() * 1.0);
    if (i % 6 === shade) {
      const aa = a + (rnd() - 0.5) * 0.08, dd = d - 0.6 - rnd() * 0.3;
      put("Shroom", Math.cos(aa) * dd, Math.sin(aa) * dd, 1.1 + rnd() * 0.5, 0.1);
    }
  }
  for (let i = 0, k = Math.round(R * 0.5); i < k; i++) {
    const a = rnd() * Math.PI * 2, d = 2 + Math.sqrt(rnd()) * (inner - 3);
    put("Stone_" + Math.floor(rnd() * 3), Math.cos(a) * d, Math.sin(a) * d, 0.45 + rnd() * 0.45);
  }
  return spots;
}
function dressIsland(root) {
  const k = root.userData.kit;
  if (!overrides.has(KIT)) {
    if (entries.has(KIT)) load(KIT);
    return;
  }
  islands.delete(root);
  for (const p of k.stand) {
    root.remove(p);
    if (p.isInstancedMesh) {
      p.geometry.dispose();
      p.dispose();
    }
  }
  k.stand = [];
  k.dressed = true;
  scatterKit(root);
}
function scatterKit(root) {
  const k = root.userData.kit;
  for (const m of k.meshes) {
    root.remove(m);
    m.dispose();
  }
  k.meshes = [];
  const parts = kitPieces(overrides.get(KIT).scene);
  const bare = (x, z) => k.clear.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < r * r);
  const byPiece = new Map();
  for (const s of (k.spots ??= kitSpots(k.R, k.seed))) {
    if (!parts[s.piece] || bare(s.x, s.z) || (s.spare && detail === "phone")) continue;
    if (!byPiece.has(s.piece)) byPiece.set(s.piece, []);
    byPiece.get(s.piece).push(s);
  }
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), size = new T.Vector3();
  for (const [piece, list] of byPiece) {
    const kind = piece.startsWith("Clump") ? "grass" : piece.startsWith("Stone") ? "stone" : null;
    for (const [geometry, material, rel] of parts[piece]) {
      const m = kind ? kitMat(kind, kind === "grass" ? k.o.tuft || "#5fbf62" : k.o.stone || "#b9a7d8") : material;
      const im = new T.InstancedMesh(geometry, m, list.length);
      list.forEach((s, i) => {
        e.set(Math.cos(s.lean) * s.tilt, s.yaw, Math.sin(s.lean) * s.tilt);
        m4.compose(at.set(s.x, s.y, s.z), q.setFromEuler(e), size.setScalar(s.scale));
        im.setMatrixAt(i, m4.multiply(rel));
      });
      im.name = "kit " + piece;
      im.receiveShadow = true;
      im.castShadow = kind === "stone";
      root.add(im);
      k.meshes.push(im);
    }
  }
}
/** Keep spots of an island bare of the kit's grass, flowers and stones: a list
 * of [x, z, radius] in the island's own space (what stands on the ground). */
export function clearIsland(group, zones) {
  const root = group.userData.kit ? group : group.children.find((c) => c.userData.kit);
  if (!root) return;
  const k = root.userData.kit;
  k.clear = zones.filter((z) => z[2] > 0);
  if (k.dressed) scatterKit(root);
}

// ---- Island underside --------------------------------------------------
// Blender's rock under every island (assets/fleecefall/island/under.glb,
// "ff.island.under" in models.json): five strata stepping inwards, three
// hanging spires, roots spilling over the rim, little floating crumbs (two
// kinds wear grass caps) and twelve sockets where crystal clusters grow. It is
// modelled for an island of radius 1, so each island scales it by its own
// radius. The rock, roots and caps are white-based and take the island's rock,
// dirt and grass colours; the crystals glow in its crystal colour. The noisy
// cone and its cone crumbs stand in until it loads.
//
// Growth shows underneath too: on the home island (o.stage, 0 to 9) every stage
// sets one more crystal, a little bigger each time, and floats one more crumb,
// and the fully grown island gets a heart crystal under its tip. Other islands
// take o.crystals (default 3).
const UNDER = "ff.island.under";
const undersides = new Set();
const underMats = new Map();
function underMat(kind, color) {
  const key = kind + color;
  if (!underMats.has(key)) {
    const m =
      kind === "crystal"
        ? new T.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.2, emissive: color, emissiveIntensity: 0.8 })
        : new T.MeshStandardMaterial({ color, vertexColors: true, roughness: kind === "rock" ? 0.85 : 0.92 });
    kept.add(m);
    underMats.set(key, m);
  }
  return underMats.get(key);
}
// The underside's pieces by name ("Rock", "Roots", "Crystal", "Crumb_0" ...),
// each a list of [geometry, matrix, tint] parts, and its sockets' matrices.
const underParts = new WeakMap();
function underPieces(scene) {
  if (!underParts.has(scene)) {
    const parts = { sockets: [] };
    scene.updateMatrixWorld(true);
    for (const node of scene.getObjectByName("Under_Root")?.children || []) {
      const name = node.name.replace(/^Under_/, "");
      const socket = /^Socket_(\d+)$/.exec(name);
      if (socket) {
        parts.sockets[+socket[1]] = node.matrixWorld.clone();
        continue;
      }
      const list = [];
      const tint = name === "Roots" ? "dirt" : name === "Crystal" ? "crystal" : "rock";
      node.traverse((m) => m.isMesh && list.push([m.geometry, m.matrixWorld.clone(), /Cap$/.test(m.name) ? "grass" : tint]));
      parts[name] = list;
    }
    underParts.set(scene, parts);
  }
  return underParts.get(scene);
}
// About how far out the rock reaches at a depth y below the rim (radius 1), so
// crumbs float clear of it.
const underReach = (y) => 0.97 * (1 - Math.min(1, -y / 1.05) ** 1.25);
/** Where an island's underside crystals and crumbs go: crystals fill sockets in
 * order (the last socket, under the tip, is the heart's), crumbs are seeded. */
export function underSpots(R, seed, { stage = null, crystals = 3 } = {}) {
  let s = (seed * 4111 + 29) % 2147483647;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const grown = stage !== null;
  const n = Math.min(11, grown ? stage : crystals);
  const size = grown ? 0.9 + 0.04 * stage : 1;
  const gems = Array.from({ length: n }, (_, i) => ({ socket: i, scale: size }));
  if (grown && stage >= 9) gems.push({ socket: 11, scale: 2.4 });
  const crumbs = [];
  for (let i = 0, m = 6 + (grown ? stage : 0); i < m; i++) {
    const y = -(0.12 + rnd() * 0.55);
    const a = rnd() * Math.PI * 2;
    const d = underReach(y) + 0.16 + rnd() * 0.42;
    // Every other crumb is spare: phone mode leaves it out.
    crumbs.push({ piece: "Crumb_" + (i % 3), x: Math.cos(a) * d, y, z: Math.sin(a) * d, yaw: rnd() * Math.PI * 2, scale: 1.3 + rnd() * 0.9, spare: i % 2 === 1 });
  }
  return { gems, crumbs };
}
function dressUnder(root) {
  const u = root.userData.under;
  if (!overrides.has(UNDER)) {
    if (entries.has(UNDER)) load(UNDER);
    return;
  }
  undersides.delete(root);
  for (const p of u.stand) root.remove(p);
  u.cone.geometry.dispose();
  u.cone.material.dispose();
  u.stand = [];
  const { o, R } = u;
  const parts = underPieces(overrides.get(UNDER).scene);
  const colour = { rock: o.rock || "#6b5a8e", dirt: o.dirt || "#9a6b4f", grass: o.tuft || o.grass || "#5fbf62", crystal: o.crystal || "#5fd4ff" };
  const g = new T.Group();
  g.name = "underside";
  g.position.y = -2.25;
  g.scale.setScalar(R);
  for (const [geometry, rel, tint] of [...(parts.Rock || []), ...(parts.Roots || [])]) {
    const m = new T.Mesh(geometry, underMat(tint, colour[tint]));
    m.applyMatrix4(rel);
    g.add(m);
  }
  const spots = underSpots(R, u.seed, { stage: o.stage ?? null, crystals: o.crystals ?? 3 });
  const m4 = new T.Matrix4(), grow = new T.Matrix4(), q = new T.Quaternion(), at = new T.Vector3(), size = new T.Vector3();
  const gems = spots.gems.filter((c) => parts.sockets[c.socket]);
  if (gems.length)
    for (const [geometry, rel, tint] of parts.Crystal || []) {
      const im = new T.InstancedMesh(geometry, underMat(tint, colour[tint]), gems.length);
      gems.forEach((c, i) => im.setMatrixAt(i, m4.copy(parts.sockets[c.socket]).multiply(grow.makeScale(c.scale, c.scale, c.scale)).multiply(rel)));
      im.name = "underside crystals";
      g.add(im);
    }
  const byPiece = new Map();
  for (const c of spots.crumbs) {
    if (!parts[c.piece] || (c.spare && detail === "phone")) continue;
    if (!byPiece.has(c.piece)) byPiece.set(c.piece, []);
    byPiece.get(c.piece).push(c);
  }
  for (const [piece, list] of byPiece)
    for (const [geometry, rel, tint] of parts[piece]) {
      const im = new T.InstancedMesh(geometry, underMat(tint, colour[tint]), list.length);
      list.forEach((c, i) => {
        m4.compose(at.set(c.x, c.y, c.z), q.setFromAxisAngle(UP, c.yaw), size.setScalar(c.scale));
        im.setMatrixAt(i, m4.multiply(rel));
      });
      im.name = "underside " + piece;
      g.add(im);
    }
  root.add(g);
  u.group = g;
}
const UP = new T.Vector3(0, 1, 0);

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
  // The halo rides over the head; the real GodSheep's head sits further back.
  let halo;
  const s = statue("god", "#ffc23a", { metal: 0.75, rough: 0.28 }, () => halo && (halo.position.z = 0.2));
  s.scale.setScalar(1.2);
  s.position.y = 0.8;
  root.add(s);
  halo = torus(root, "#fff1a8", 0, 2.85, s.userData.statue.dressed ? 0.2 : 0.6, 0.38, 0.06, { glow: "#ffd24a", glowI: 1.2 });
  halo.rotation.x = Math.PI / 2;
  root.userData.rig = { halo, statue: s };
  return root;
}

// Arseus-de-YHWH, the god above the clouds (arseus.js): GodSheep grown huge,
// seated on a golden throne on a cloud bank, with a crown, a white-and-gold
// cape and a halo. The sheep inside is the real GodSheep model in every
// universe (ff.sheep.god), and the universe looks restyle the rest. A decree
// picks the halo colour, the aura and the clouds (o.halo, o.aura, o.clouds).
function arseusModel(o = {}) {
  const root = new T.Group();
  const halo = o.halo || "#ffd24a";
  const storm = o.clouds === "storm";
  const puffs = o.clouds === "light" ? 7 : 13;
  const cloud = new T.Group();
  root.add(cloud);
  for (let i = 0; i < puffs; i++) {
    const a = (i / puffs) * Math.PI * 2, r = 2.2 + (i % 3) * 0.9;
    const s = 1.5 + ((i * 7) % 5) * 0.28;
    ball(cloud, storm ? "#a9a6c4" : "#fbfaff", Math.cos(a) * r, (i % 2) * 0.5, Math.sin(a) * r, s, s * 0.62, s, { rough: 1 });
  }
  ball(cloud, storm ? "#b9b6d2" : "#ffffff", 0, 0.5, 0, 3.1, 1.5, 3.1, { rough: 1 });
  // Throne.
  cyl(root, "#f2c640", 0, 2.1, 0, 1.7, 0.5, 1, { metal: 0.8, rough: 0.3 }, 24);
  box(root, "#f2c640", 0, 4.2, -1.45, 3.0, 4.2, 0.4, { metal: 0.8, rough: 0.3 });
  for (const s of [-1, 1]) ball(root, "#fff1a8", s * 1.5, 6.4, -1.45, 0.32, 0.32, 0.32, { glow: halo, glowI: 0.9 });
  // The god: GodSheep at three times a pilot's size.
  const god = make("ff.sheep", { look: "god" });
  god.scale.setScalar(3);
  god.position.set(0, 2.2, 0);
  god.traverse((m) => m.name === "pack" && (m.visible = false));
  (god.userData.rig.flames || []).forEach((f) => (f.visible = false));
  root.add(god);
  // Cape, crown and halo sit outside the sheep, so they stay when its GLB loads.
  box(root, "#fffaf0", 0, 3.7, -1.1, 2.3, 2.6, 0.12, { rough: 0.8 });
  box(root, "#f2c640", 0, 2.45, -1.08, 2.35, 0.18, 0.16, { metal: 0.7, rough: 0.3 });
  const crown = new T.Group();
  crown.position.set(0, 6.0, 1.1);
  root.add(crown);
  cyl(crown, "#ffcb2e", 0, 0, 0, 0.55, 0.32, 1, { metal: 0.85, rough: 0.25 }, 10);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    cone(crown, "#ffcb2e", Math.cos(a) * 0.48, 0.32, Math.sin(a) * 0.48, 0.12, 0.34, { metal: 0.85, rough: 0.25 }, 6);
  }
  ball(crown, "#e8333c", 0, 0.12, 0.55, 0.1, 0.1, 0.06, { glow: "#ff3b4a", glowI: 0.6 });
  const ring = torus(root, "#fff1a8", 0, 6.1, -0.9, 1.6, 0.05, { glow: halo, glowI: 1.6 });
  // Aura behind the throne.
  const aura = new T.Group();
  aura.position.set(0, 5.2, -1.8);
  root.add(aura);
  if (o.aura === "sunburst")
    for (let i = 0; i < 12; i++) {
      const ray = box(aura, "#fff4c2", 0, 0, 0, 0.18, 4.4, 0.05, { glow: halo, glowI: 1.1, opacity: 0.75 });
      ray.rotation.z = (i / 12) * Math.PI * 2;
      ray.position.set(Math.sin(-ray.rotation.z) * 3.4, Math.cos(ray.rotation.z) * 3.4, 0);
    }
  else if (o.aura === "starfall")
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ball(aura, "#ffffff", Math.cos(a) * (3 + (i % 3)), Math.sin(a) * (3 + (i % 3)), 0, 0.14, 0.14, 0.14, { glow: halo, glowI: 1.8 });
    }
  else if (o.aura === "rainbow")
    ["#ff5a5f", "#ffb030", "#ffe04d", "#5fcf7a", "#4fb4ff", "#9c6bff"].forEach((c, i) =>
      torus(aura, c, 0, -2.2, -0.05 * i, 4.6 - i * 0.28, 0.035, { glow: c, glowI: 0.9 }, Math.PI));
  root.traverse((m) => m.isMesh && (m.castShadow = false));
  root.userData.rig = { cloud, god, ring, aura, crown };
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
    const s = statue("god", "#ffc23a", { metal: 0.8, rough: 0.25 });
    s.scale.setScalar(1.8);
    s.position.y = 1.2;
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
  "ff.arseus": arseusModel,
  "ff.medal": medalModel,
  "ff.kiosk": kioskModel,
  "ff.loom": loomModel,
  "ff.piece": pieceModel,
  "ff.landmark": landmarkModel,
  "ff.pack": packModel,
  "ff.venue": venueModel,
};
// The stable names, with the option that picks a variant (for example
// ff.piece.pine or ff.landmark.speed). A GLB for a variant overrides only it.
export const modelNames = Object.freeze(Object.keys(builders));

// Overrides from fleecefall/models.json map a model name to a GLB:
//   { "url": "...", "scale": 1, "y": 0, "lazy": false, "rig": {...} }
// Entries load when the map is read, or, with "lazy": true, the first time
// something shows that model (the twenty pilots must not all download at boot).
// A pilot entry has a "rig": the head node's name, and either "pack" (where the
// twin-rocket pack sits on its back) or "nozzles" (its own jet exits), all in
// the GLB's units before "scale". Any other model's "rig" names the GLB nodes
// that take over the placeholder's moving parts (the rocket's "flame", the
// pad's twelve "lights"), and "paint" names the material tinted with the
// colour the model was made with (the player's rocket paint).
// An entry may also name a "phone" GLB: the same model with fewer triangles
// (art/fleecefall/phone.mjs), loaded instead in phone mode (K3).
const entries = new Map();
const overrides = new Map();
const loading = new Map();
let detail = "full";
/** Phone mode (K3): load each model's phone GLB where models.json lists one,
 * and grow half the meadow grass on the islands. Call before models load. */
export function setDetail(d) {
  detail = d === "phone" ? "phone" : "full";
}
export const modelDetail = () => detail;
/** Does a model map (the game's or the universe's) list a GLB for this exact name, such as "ff.sheep.devil"? */
export const hasModel = (name) => entries.has(name);
const pending = new Set();
// The placeholder inside each made group, which a GLB swap replaces.
const standIns = new WeakSet();
// Geometry and materials that belong to a loaded GLB, shared by every copy.
const kept = new WeakSet();
let loader;
let base = typeof location === "undefined" ? "file:///" : location.href;
// Several maps may be given: a universe's own map (fleecefall/universes/<id>/
// models.json) comes after the game's and wins for the names it lists. Each
// entry's url is read relative to the map that lists it.
export async function loadOverrides(...urls) {
  try {
    const maps = await Promise.all(
      urls.filter(Boolean).map(async (url) => {
        const href = new URL(url, base).href;
        const res = await fetch(href, { cache: "no-cache" });
        return [href, res.ok ? await res.json() : {}];
      }),
    );
    if (maps.length) base = maps[0][0];
    for (const [href, list] of maps)
      for (const [k, v] of Object.entries(list || {}))
        if (/^ff\.[a-z.-]+$/.test(k) && v && typeof v.url === "string") entries.set(k, { ...v, url: new URL(v.url, href).href });
    if (!entries.size) return 0;
    const wanted = new Set([...entries].filter(([, v]) => !v.lazy).map(([k]) => k));
    for (const g of pending) {
      const k = entryFor(g.userData.model);
      if (k) wanted.add(k);
    }
    for (const g of statues) if (entries.has(g.userData.statue.key)) wanted.add(g.userData.statue.key);
    if (islands.size && entries.has(KIT)) wanted.add(KIT);
    if (undersides.size && entries.has(UNDER)) wanted.add(UNDER);
    await Promise.all([...wanted].map(load));
    return overrides.size;
  } catch {
    return 0;
  }
}
function load(name) {
  if (!loading.has(name))
    loading.set(
      name,
      (async () => {
        try {
          const { GLTFLoader } = await import("../vendor/GLTFLoader.js?v=671ecf68a9a2");
          loader ??= new GLTFLoader();
          const e = entries.get(name);
          const gltf = await loader.loadAsync(new URL(detail === "phone" && e.phone ? e.phone : e.url, base).href);
          provideModel(name, entries.get(name), gltf.scene);
        } catch (e) {
          console.warn("Fleecefall model kept as placeholder", name, e);
        }
      })(),
    );
  return loading.get(name);
}
// The game lights with a sky and a sun but no environment map, so metal (gold
// horns, chains, the pack's tanks) would render nearly black. Metals get a small
// sky-gradient cube of their own to reflect; three.js prefilters it.
let skyCube;
function metalSky() {
  if (skyCube !== undefined) return skyCube;
  if (typeof document === "undefined") return (skyCube = null);
  const faces = [];
  for (let i = 0; i < 6; i++) {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d");
    if (i === 2 || i === 3) g.fillStyle = i === 2 ? "#fff3fb" : "#3f2f6e";
    else {
      const v = g.createLinearGradient(0, 0, 0, 32);
      v.addColorStop(0, "#e4dcff");
      v.addColorStop(0.5, "#ffd2ea");
      v.addColorStop(1, "#5b4590");
      g.fillStyle = v;
    }
    g.fillRect(0, 0, 32, 32);
    faces.push(c);
  }
  skyCube = new T.CubeTexture(faces);
  skyCube.colorSpace = T.SRGBColorSpace;
  skyCube.needsUpdate = true;
  return skyCube;
}
function shine(m) {
  if (m.metalness > 0.5 && !m.envMap && metalSky()) {
    m.envMap = metalSky();
    m.needsUpdate = true;
  }
}
/** Use a loaded GLB scene for a model name, and dress every copy already in
 * the world. loadOverrides calls this; tests call it with a parsed GLB. */
export function provideModel(name, entry, scene) {
  if (!entries.has(name)) entries.set(name, entry);
  scene.traverse((m) => {
    if (!m.isMesh) return;
    kept.add(m.geometry);
    for (const x of [].concat(m.material)) kept.add(x), shine(x);
  });
  overrides.set(name, { ...entry, scene, scale: +entry.scale || 1, y: +entry.y || 0 });
  for (const g of [...pending]) if (entryFor(g.userData.model) === name) swap(g);
  for (const g of [...statues]) if (g.userData.statue.key === name) dressStatue(g);
  if (name === KIT) for (const g of [...islands]) dressIsland(g);
  if (name === UNDER) for (const g of [...undersides]) dressUnder(g);
}
// The entry that dresses a model: its variant's own, else its base name's.
function entryFor(model) {
  if (entries.has(model)) return model;
  const k = model.split(".").slice(0, 2).join(".");
  return entries.has(k) ? k : null;
}
function variantName(name, o) {
  const v = o.piece || o.district || o.look;
  return v ? name + "." + v : name;
}
function swap(group) {
  const o = overrides.get(entryFor(group.userData.model));
  if (!o) return;
  const clone = o.scene.clone(true);
  // Glass (alpha-blended) lets the light through, so it casts no shadow.
  clone.traverse((m) => m.isMesh && ((m.castShadow = !m.material?.transparent), (m.receiveShadow = true)));
  const rig = group.userData.rig;
  // Only the placeholder goes: what the game has hung on the model since (the
  // trophy shelf's medals) stays.
  for (const c of [...group.children]) if (standIns.has(c)) group.remove(c);
  if (o.rig && rig?.body) dressPilot(group, rig, clone, o);
  else {
    clone.scale.multiplyScalar(o.scale);
    clone.position.y += o.y;
    group.add(clone);
    if (o.rig && rig) dressParts(rig, clone, o.rig);
  }
  if (o.paint && group.userData.paint) paintCopy(clone, o.paint, group.userData.paint);
  group.userData.placeholder = false;
  pending.delete(group);
}
// The GLB's own nodes take over the placeholder's moving parts in the same rig
// object, keeping what the game already set: a flame lit before the model
// arrived stays lit, and a part that cast no shadow still casts none.
function dressParts(rig, clone, map) {
  for (const [part, names] of Object.entries(map)) {
    const nodes = [].concat(names).map((n) => clone.getObjectByName(n));
    if (!nodes.length || nodes.some((n) => !n)) continue;
    const was = rig[part];
    if (was && !Array.isArray(was) && !Array.isArray(names)) {
      nodes[0].visible = was.visible;
      if (was.castShadow === false) nodes[0].traverse((m) => (m.castShadow = false));
    }
    rig[part] = Array.isArray(names) ? nodes : nodes[0];
  }
}
// Each painted copy gets its own material, so two rockets can wear two paints.
function paintCopy(clone, name, color) {
  const made = new Map();
  const tint = (m) => {
    if (m.name !== name) return m;
    if (!made.has(m)) {
      const c = m.clone();
      c.color.set(color);
      made.set(m, c);
    }
    return made.get(m);
  };
  clone.traverse((o) => o.isMesh && (o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material)));
}
// A pilot GLB keeps the moving parts the game drives: a body to bob, lean and
// flip, the head, and jet flames under the pack. The rig object is updated in
// place, so code holding it keeps working. A map may name one more part by
// its node (Sheep Devil's `tail`): it joins the rig under that name.
function dressPilot(group, rig, clone, o) {
  const body = new T.Group();
  body.name = "body";
  const fit = new T.Group();
  fit.scale.setScalar(o.scale);
  fit.position.y = o.y;
  fit.add(clone);
  body.add(fit);
  group.add(body);
  const bare = group.userData.bare;
  let nozzles = bare ? [] : o.rig.nozzles || [];
  let pack = null;
  if (o.rig.pack && !bare) {
    const at = o.rig.pack;
    pack = make("ff.pack");
    pack.position.set(at[0], at[1], at[2]);
    fit.add(pack);
    nozzles = (entries.get("ff.pack")?.nozzles || PACK_NOZZLES).map((n) => [n[0] + at[0], n[1] + at[1], n[2] + at[2]]);
  }
  const flames = nozzles.map((n) => {
    const f = flame();
    f.position.set(n[0], n[1], n[2]);
    fit.add(f);
    return f;
  });
  Object.assign(rig, { body, head: clone.getObjectByName(o.rig.head) || null, legs: [], flames, pack });
  // The stand-in's own tail (Sheep Devil's) has gone with the stand-in; the
  // model's joins the rig below, if its map names one.
  if (rig.tail) rig.tail = null;
  for (const [part, node] of Object.entries(o.rig)) if (part !== "head" && typeof node === "string") rig[part] = clone.getObjectByName(node) || null;
}
/** A pilot that brings a tail of its own (Sheep Devil) swishes it: a lazy sway
 * standing still, and a flick in step with the walk. `t` is seconds, `stride`
 * the walk-cycle angle and `pace` the speed over the ground. `still` (the
 * reduced-motion setting) holds the tail where the model drew it. A rig with
 * no tail is left alone, so any loop that moves a pilot can call this. */
export function swishTail(rig, t, stride = 0, pace = 0, still = false) {
  const tail = rig?.tail;
  if (!tail) return;
  // The drawn pose, as plain numbers: a copy of the pilot keeps it (three
  // copies userData as JSON) and swings from the same rest.
  const rest = (tail.userData.rest ??= [tail.rotation.y, tail.rotation.z]);
  const k = still ? 0 : 1;
  tail.rotation.y = rest[0] + k * (Math.sin(t * 2.1) * 0.26 + Math.sin(stride) * Math.min(0.2, pace * 0.03));
  tail.rotation.z = rest[1] + k * Math.sin(t * 2.1 + 0.9) * 0.1;
}
/** Make a model by stable name. Returns a Group whose `userData.rig` holds the
 * moving parts; a GLB override replaces the placeholder in place, and a pilot
 * keeps a working rig (see dressPilot). */
export function make(name, o = {}) {
  const build = builders[name];
  if (!build) throw Error("Unknown model " + name);
  const group = new T.Group();
  group.name = variantName(name, o);
  group.userData.model = group.name;
  group.userData.placeholder = true;
  if (o.paint) group.userData.paint = o.paint;
  // A pilot without the rocket pack, on the stand-in and on the model that replaces it.
  if (o.pack === false) group.userData.bare = true;
  const inner = build(o);
  standIns.add(inner);
  group.add(inner);
  group.userData.rig = inner.userData.rig || {};
  const k = entryFor(group.name);
  if (k && overrides.has(k)) swap(group);
  else {
    if (k || !["ff.island", "ff.medal"].includes(name)) pending.add(group);
    if (k) load(k);
  }
  return group;
}
// Free a world that is no longer shown. Shared geometries and materials stay
// cached; one-off geometry (islands, rings) and label textures are released.
export function dispose(group) {
  const shared = new Set(geos.values());
  const sharedMats = new Set(mats.values());
  group.traverse((o) => {
    pending.delete(o);
    statues.delete(o);
    islands.delete(o);
    undersides.delete(o);
    // An instanced mesh's own per-copy buffer goes too (the island kit's).
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !shared.has(o.geometry) && !kept.has(o.geometry)) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      if (sharedMats.has(m) || kept.has(m)) continue;
      m.map?.dispose();
      m.dispose();
    }
  });
}
export { T };
