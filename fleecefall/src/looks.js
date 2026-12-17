// What the shop's rocket parts and outfits look like (F4, F9, C7).
//
// Each part is a small group of primitives hung on the rocket or the pilot, so
// it shows on the placeholder and on the Blender models alike and survives a
// GLB swap (only the placeholder's own children are replaced). The Blender art
// pack can replace any of them later by model name, `ff.part.<slot>.<id>`.
import * as T from "../../assets/three.module.min.js?v=f7cee3c75334";
import { mat } from "./models.js?v=3184d3709cee";

// Colours of each part, also used for the shop's swatches.
export const partColors = Object.freeze({
  hull: { starter: "#f6f7ed", "candy-stripe": "#ff7fbf", chrome: "#d9dee8", moonstone: "#b7a4ff", golden: "#ffc93a" },
  wings: { starter: "#ff5a8a", fins: "#3ec7ff", delta: "#ff9a3c", swept: "#7d5cff", "halo-ring": "#ffe27a" },
  engine: { starter: "#9aa3b5", twin: "#ff6b5e", ion: "#4fd6ff", nova: "#ffb23d" },
  trail: { strawberry: "#ff6f9e", mint: "#5ef0b4", sunshine: "#ffd84a", rainbow: "#ff5ad1", comet: "#8fd3ff", stardust: "#d8c4ff", aurora: "#58ffa8" },
  wool: { "cotton-candy": "#ffb8e0", "mint-cloud": "#b6f5da", sunset: "#ffb070", midnight: "#4a4ea8", galaxy: "#7b5cff" },
  face: { "star-shades": "#1d1430", "heart-glasses": "#ff4f8b", monocle: "#ffd36b", visor: "#57e1ff" },
  helmet: { cap: "#ff5b5b", "flower-crown": "#ffd1f0", "space-bubble": "#cdeeff", halo: "#fff1a3", crown: "#ffc93a" },
  suit: { scarf: "#ff4f6d", "racing-suit": "#3a7bff", "space-suit": "#f1f4ff", cape: "#8a3cff" },
});
export const paints = Object.freeze(["#f6f7ed", "#ff7fbf", "#ffd84a", "#5ef0b4", "#4fb4ff", "#9b7bff", "#ff6b5e", "#2a2550"]);

function part(parent, geo, m, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
const shiny = (c, o = {}) => mat(c, { rough: 0.3, metal: 0.4, ...o });
const glow = (c, o = {}) => mat(c, { rough: 0.4, glow: c, glowI: 0.8, ...o });

/** Hang the fitted rocket parts on a rocket made with make("ff.rocket"). */
export function decorateRocket(rocket, fitted) {
  rocket.getObjectByName("ff.rocket.kit")?.removeFromParent();
  const kit = new T.Group();
  kit.name = "ff.rocket.kit";
  const c = (slot) => partColors[slot][fitted[slot]] || "#fff";
  // Hull: bands round the body in the hull's finish.
  if (fitted.hull !== "starter") {
    const m = fitted.hull === "moonstone" ? glow(c("hull")) : shiny(c("hull"), { metal: fitted.hull === "candy-stripe" ? 0 : 0.8 });
    const bands = fitted.hull === "candy-stripe" ? [1.3, 1.9, 2.5, 3.1, 3.7] : [1.4, 2.4, 3.4];
    for (const y of bands) part(kit, new T.TorusGeometry(0.93, 0.07, 8, 32), m, 0, y).rotation.x = Math.PI / 2;
    if (fitted.hull === "golden") part(kit, new T.ConeGeometry(0.3, 0.6, 16), shiny(c("hull"), { metal: 0.9 }), 0, 4.6);
  }
  // Wings: fins, a delta pair, swept fins or a ring.
  const wm = shiny(c("wings"), { metal: 0.2 });
  if (fitted.wings === "halo-ring") {
    const ring = part(kit, new T.TorusGeometry(1.45, 0.09, 10, 48), glow(c("wings")), 0, 1.1);
    ring.rotation.x = Math.PI / 2;
  } else if (fitted.wings !== "starter") {
    const n = fitted.wings === "delta" ? 2 : fitted.wings === "swept" ? 4 : 3;
    const [w, h] = fitted.wings === "delta" ? [1.1, 1.4] : fitted.wings === "swept" ? [0.7, 1.2] : [0.55, 0.8];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / 4;
      const fin = part(kit, new T.BoxGeometry(0.06, h, w), wm, Math.sin(a) * 1.05, 1.2, Math.cos(a) * 1.05);
      fin.rotation.y = a;
      if (fitted.wings === "swept") fin.rotation.x = -0.35;
    }
  }
  // Engine: boosters or a glowing core under the hull.
  if (fitted.engine !== "starter") {
    const em = fitted.engine === "twin" ? shiny(c("engine")) : glow(c("engine"));
    if (fitted.engine === "ion") part(kit, new T.TorusGeometry(0.75, 0.12, 10, 32), em, 0, 0.75).rotation.x = Math.PI / 2;
    else {
      const n = fitted.engine === "nova" ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        part(kit, new T.CylinderGeometry(0.22, 0.3, 1.3, 14), em, Math.sin(a) * 1.05, 1.3, Math.cos(a) * 1.05);
      }
      if (fitted.engine === "nova") part(kit, new T.SphereGeometry(0.42, 16, 12), glow("#ffdf7a"), 0, 0.55);
    }
  }
  // Trail: a glowing ring where the flame leaves, in the trail's colour.
  part(kit, new T.TorusGeometry(0.5, 0.05, 8, 24), glow(c("trail"), { glowI: 1.2 }), 0, 0.62).rotation.x = Math.PI / 2;
  rocket.add(kit);
  rocket.userData.trail = c("trail");
  return kit;
}

// Head height of the pilots, measured on the Blender models at scale 0.58.
const HEAD = { y: 1.32, z: 0.18, top: 1.62, face: 0.5 };

/** Dress the pilot's root (player.root or a statue) in an outfit. */
export function wearOutfit(root, outfit, model = null) {
  root.getObjectByName("ff.outfit")?.removeFromParent();
  const g = new T.Group();
  g.name = "ff.outfit";
  const c = (slot) => partColors[slot][outfit[slot]];
  const { y, z, top, face } = HEAD;
  switch (outfit.helmet) {
    case "cap": {
      part(g, new T.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(c("helmet")), 0, top - 0.12, z);
      part(g, new T.BoxGeometry(0.42, 0.04, 0.3), mat(c("helmet")), 0, top - 0.12, z + 0.32);
      break;
    }
    case "flower-crown": {
      part(g, new T.TorusGeometry(0.3, 0.05, 8, 24), mat("#5fbf6a"), 0, top - 0.06, z).rotation.x = Math.PI / 2;
      ["#ff7fbf", "#ffd84a", "#9b7bff", "#ffffff", "#ff6b5e", "#5ef0b4"].forEach((col, i) => {
        const a = (i / 6) * Math.PI * 2;
        part(g, new T.SphereGeometry(0.075, 10, 8), mat(col), Math.sin(a) * 0.3, top - 0.03, z + Math.cos(a) * 0.3);
      });
      break;
    }
    case "space-bubble":
      part(g, new T.SphereGeometry(0.5, 24, 16), mat(c("helmet"), { opacity: 0.28, rough: 0.05 }), 0, y + 0.05, z + 0.08);
      part(g, new T.TorusGeometry(0.46, 0.05, 8, 28), shiny("#d9dee8", { metal: 0.8 }), 0, y - 0.38, z + 0.05).rotation.x = Math.PI / 2;
      break;
    case "halo":
      part(g, new T.TorusGeometry(0.26, 0.035, 8, 28), glow(c("helmet"), { glowI: 1.4 }), 0, top + 0.22, z).rotation.x = Math.PI / 2;
      break;
    case "crown": {
      part(g, new T.CylinderGeometry(0.24, 0.26, 0.16, 16, 1, true), shiny(c("helmet"), { metal: 0.9, double: true }), 0, top, z);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        part(g, new T.ConeGeometry(0.05, 0.14, 8), shiny(c("helmet"), { metal: 0.9 }), Math.sin(a) * 0.24, top + 0.14, z + Math.cos(a) * 0.24);
      }
      part(g, new T.SphereGeometry(0.05, 10, 8), glow("#ff4f8b"), 0, top + 0.05, z + 0.26);
      break;
    }
  }
  switch (outfit.face) {
    case "star-shades":
    case "heart-glasses":
      for (const s of [-1, 1]) {
        const lens = part(g, new T.SphereGeometry(0.085, 12, 8), outfit.face === "heart-glasses" ? glow(c("face"), { glowI: 0.4 }) : shiny(c("face"), { metal: 0.6 }), s * 0.11, y + 0.06, z + face);
        lens.scale.set(1.1, outfit.face === "heart-glasses" ? 1 : 0.7, 0.35);
      }
      part(g, new T.BoxGeometry(0.1, 0.02, 0.02), mat(c("face")), 0, y + 0.08, z + face);
      break;
    case "monocle":
      part(g, new T.TorusGeometry(0.075, 0.015, 8, 20), shiny(c("face"), { metal: 0.9 }), 0.11, y + 0.06, z + face);
      break;
    case "visor": {
      const v = part(g, new T.BoxGeometry(0.42, 0.1, 0.05), mat(c("face"), { opacity: 0.6, rough: 0.1, glow: c("face"), glowI: 0.5 }), 0, y + 0.07, z + face);
      v.rotation.x = -0.1;
      break;
    }
  }
  switch (outfit.suit) {
    case "scarf":
      part(g, new T.TorusGeometry(0.32, 0.08, 8, 24), mat(c("suit")), 0, y - 0.32, z - 0.05).rotation.x = Math.PI / 2;
      part(g, new T.BoxGeometry(0.12, 0.34, 0.05), mat(c("suit")), 0.16, y - 0.5, z + 0.25).rotation.z = 0.2;
      break;
    case "racing-suit": {
      const vest = part(g, new T.SphereGeometry(0.52, 18, 12), mat(c("suit"), { rough: 0.5 }), 0, 0.82, -0.02);
      vest.scale.set(1, 0.72, 1.12);
      part(g, new T.BoxGeometry(0.06, 0.5, 1.12), mat("#ffffff"), 0, 0.86, -0.02);
      break;
    }
    case "space-suit":
      part(g, new T.BoxGeometry(0.42, 0.32, 0.12), shiny(c("suit"), { metal: 0.2 }), 0, 0.92, 0.42);
      part(g, new T.SphereGeometry(0.05, 8, 6), glow("#4fd6ff"), 0.1, 0.98, 0.49);
      part(g, new T.SphereGeometry(0.05, 8, 6), glow("#ff6b5e"), -0.1, 0.98, 0.49);
      part(g, new T.TorusGeometry(0.34, 0.06, 8, 24), shiny("#d9dee8", { metal: 0.7 }), 0, y - 0.32, z - 0.05).rotation.x = Math.PI / 2;
      break;
    case "cape": {
      // A curved cape round the back, open at the front, wider at the hem.
      part(g, new T.CylinderGeometry(0.4, 0.58, 0.72, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76), mat(c("suit"), { double: true, rough: 0.6 }), 0, 0.86, -0.08);
      part(g, new T.TorusGeometry(0.33, 0.05, 8, 24), shiny("#ffc93a", { metal: 0.8 }), 0, y - 0.32, z - 0.05).rotation.x = Math.PI / 2;
      break;
    }
  }
  root.add(g);
  dye(model, outfit.wool ? c("wool") : null);
  return g;
}

// Fleece dye: the pilot's matte (wool) materials take the dye's colour. Each
// dyed pilot gets its own copies, so other pilots and statues stay as made.
export function dye(model, color) {
  if (!model) return;
  model.userData.dye = color;
  model.traverse((m) => {
    if (!m.isMesh) return;
    const list = [].concat(m.material);
    const out = list.map((x) => {
      const orig = x.userData.undyed || x;
      if (!color) return orig;
      if (!/matte|wool|fleece/i.test(orig.name || "") && !(orig.roughness > 0.68 && orig.metalness < 0.1)) return orig;
      const copy = orig.clone();
      copy.userData.undyed = orig;
      copy.color = orig.color.clone().lerp(new T.Color(color), 0.55);
      return copy;
    });
    m.material = Array.isArray(m.material) ? out : out[0];
  });
}
