import { piece } from "./atelier.js?v=04dc00b1f09e";
import {
  T,
  ball,
  box,
  cyl,
  mesh,
  star,
  ring,
  sheep,
  batch,
  group,
  white,
  gold,
} from "./models.js?v=0f7d92e42103";
import { islands, havens, wild, shrine } from "./wild.js?v=065088391fbe";
const ice = "!#abfffc",
  rose = "#ff5998",
  ink = "#392764";
export function rocketBall(parent) {
  const g = group(parent);
  if (piece(g, "LaunchPod")) return g;
  ball(g, white, 0, 0, 0, 0.4, 0.45, 0.4);
  cyl(g, rose, 0, 0.45, 0, 0.045, 0.44, 0.356);
  ball(g, gold, 0, 0.68, 0, 0.075);
  cyl(g, ink, 0, -0.409, 0, 0.192, 0.119, 0.246);
  ring(g, ink, 0, 0.035, 0.37, 0.19, 0.041);
  ball(g, "!#52fff4", 0, 0.035, 0.372, 0.16, 0.16, 0.083);
  star(g, 0, 0.035, 0.468, 0.096);
  for (const s of [-1, 1])
    ball(g, rose, s * 0.358, -0.15, 0, 0.119, 0.3, 0.136).rotation.z = s * 0.48;
  ring(g, gold, 0, -0.052, 0, 0.401, 0.018).rotation.x = Math.PI / 2;
  batch(g);
  return g;
}
const oct = new T.OctahedronGeometry(1);
export function landmark(root, kind, x, z, size = 1) {
  const g = group(root, x, 0, z);
  g.scale.setScalar(size);
  if (kind === "flame" || kind === "moon") {
    for (let j = 0; j < 5; j++) {
      let a = j * 2.4;
      const m = mesh(
        g,
        oct,
        (kind === "moon"
          ? ["#835bfd", "#947aff", "#61dfef"]
          : ["#fc5962", "#ff9748", "#ffdb69"])[j % 3],
        0.65 * Math.cos(a),
        1.18,
        0.65 * Math.sin(a),
      );
      m.scale.set(0.65, 1.56 + j * 0.25, 0.73);
      m.rotation.z = 0.42 * Math.cos(a);
    }
    if (kind === "moon") star(g, 0, 4, 0, 0.48, "!#fff4c2");
  } else if (kind === "temple") {
    cyl(g, "#515194", 0, 1.89, 0, 0.64, 3.8, 0.78);
    for (let y of [0.22, 3.7]) cyl(g, "#fbd99d", 0, y, 0, 0.92, 0.35);
    mesh(g, oct, ice, 0, 4.55, 0).scale.set(0.39, 0.71, 0.39);
  } else {
    cyl(g, "#924769", 0, 1.31, 0, 0.25, 2.61, 0.408);
    if (kind === "hive") {
      for (let j = 0; j < 6; j++)
        cyl(
          g,
          j % 2 ? "#ff9925" : "#ffd23f",
          0,
          1.84 + 0.372 * j,
          0,
          1.45 - Math.pow((j - 2.2) * 0.31, 2),
          0.465,
        );
      ball(g, ink, 0, 2.47, 1.32, 0.316, 0.399, 0.15);
      ring(g, gold, 0, 2.51, 1.37, 0.38, 0.073);
    } else {
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4;
        ball(
          g,
          j % 2 ? "#32ddc6" : "#74f3a5",
          0.65 * Math.cos(a),
          2.3 + 0.23 * j,
          0.65 * Math.sin(a),
          1.02,
          1.24,
          1.02,
        );
        ball(
          g,
          rose,
          1.38 * Math.cos(a),
          2.49 + 0.199 * j,
          1.38 * Math.sin(a),
          0.28,
        );
      }
    }
  }
}
function island(parent, h, obs) {
  const g = group(parent, h.x, 0, h.z);
  cyl(g, h.rim, 0, -4, 0, 14.4, 7.88, 5.25);
  cyl(g, h.tint, 0, -0.34, 0, 14.5, 0.7);
  ring(g, white, 0, 0.021, 0, 13.7, 0.08).rotation.x = Math.PI / 2;
  for (let r of [2.91, 3.23, 7.71])
    ring(g, r > 3 ? white : gold, 0, 0.039, 0, r, 0.067).rotation.x =
      Math.PI / 2;
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14,
      u = Math.sin(a),
      v = Math.cos(a);
    ball(
      g,
      i % 2 ? h.rim : h.tint,
      u * 13.85,
      -1.34,
      v * 13.85,
      1.94,
      1.31,
      1.94,
    );
    if (Math.min(Math.abs(u), Math.abs(v)) < 0.21) continue;
    const x = u * 11.83,
      z = v * 11.83;
    landmark(g, h.tree, x, z, 0.88 + 0.29 * Math.sin(i * 1.72));
    obs.push([h.x + x, h.z + z, 1.3]);
    for (let j = 0; j < 5; j++)
      ball(
        g,
        [white, h.rim, rose, gold, white][j],
        u * (8 + j * 0.52),
        0.16,
        v * (8 + j * 0.52),
        0.28,
        0.23 + 0.08 * j,
        0.28,
      );
  }
  for (let s of [-1, 1]) {
    const x = s * 3;
    cyl(g, h.rim, x, 2.36, -7.2, 0.53, 4.71, 0.86);
    for (let y of [0.37, 3.5, 4.5]) cyl(g, gold, x, y, -7.2, 0.765, 0.187);
    star(g, x, 5, -7.2, 0.53);
    obs.push([h.x + x, h.z - 7.2, 0.85]);
  }
  box(g, h.rim, 0, 4, -7.2, 6.47, 0.66, 0.82);
  box(g, gold, 0, 4.3, -7.2, 6.74, 0.117, 0.98);
  star(g, 0, 4, -6.69, 0.75);
  if (h === shrine) {
    for (let i = 0; i < 3; i++)
      ring(g, i === 1 ? ice : gold, 0, 1.69, -4, 1.64 + 0.16 * i, 0.084);
    star(g, 0, 1.69, -4, 0.918, ice);
  }
  batch(g);
  return g;
}
function bridges(parent) {
  const g = group(parent);
  for (const h of islands) {
    const x = Math.sign(h.x),
      z = Math.sign(h.z);
    for (let i = 0; i < 2; i++) {
      const strip = group(g, i ? 57 * x : 43 * x, -0.128, i ? 37 * z : 25 * z);
      if (!i) strip.rotation.y = Math.PI / 2;
      for (let j = -2; j < 3; j++)
        box(
          strip,
          [rose, gold, white, h.tint, h.rim][j + 2],
          j * 0.797,
          0,
          0,
          0.805,
          0.23,
          i ? 24.4 : 28.2,
        );
      for (const side of [-1, 1])
        for (let n = -2; n <= 2; n++) {
          const post = group(strip, side * 1.871, 0.31, n * 4.82);
          cyl(post, ink, 0, 0, 0, 0.085, 0.78);
          ball(post, ice, 0, 0.474, 0, 0.187);
        }
    }
    cyl(g, h.tint, 57 * x, -0.12, 25 * z, 2.86, 0.24);
  }
  batch(g);
  return g;
}
export function habitats(scene, surface, bag) {
  const root = group(scene),
    roads = bridges(root),
    sites = havens.map((h) => island(root, h, surface.obstacles));
  // Lyra is visible from space. Its shrine is a physical landing destination.
  const globe = group(root, 0, 43, 323);
  ball(globe, "#398eaa", 0, 0, 0, 21);
  for (let j = 0; j < 5; j++)
    ring(
      globe,
      j % 2 ? "#77e4ab" : "#fff7b6",
      0,
      0,
      0,
      24 + j * 0.61,
      0.23,
    ).rotation.x = 1.37;
  globe.rotation.z = 0.34;
  batch(globe);
  surface.targets.push({
    name: "Enter Lyra Shrine",
    x: 0,
    z: shrine.z - 4,
    y: 3.9,
    panel: "lyra",
  });
  const units = wild.map((w, i) => {
    const t = {
      name: w.name + " ✦",
      x: w.x,
      z: w.z,
      y: 3.1,
      panel: "wild-" + i,
      wild: w,
    };
    surface.targets.push(t);
    return { w, t, i };
  });
  return {
    root,
    update(p, time, mode) {
      root.visible = mode === "walk" || mode === "fly";
      if (!root.visible) return;
      roads.visible = Math.hypot(p.x, p.z) < 180;
      sites.forEach(
        (g, i) =>
          (g.visible = Math.hypot(p.x - havens[i].x, p.z - havens[i].z) < 200),
      );
      globe.rotation.y = time * 0.029;
      for (const a of units) {
        const { w, t, i } = a;
        const d = Math.hypot(p.x - w.x, p.z - w.z);
        const caught = bag.caught.includes(w.key);
        t.gone = caught;
        if (d > 33 || caught || p.y > 24) {
          if (a.g) a.g.visible = false;
          continue;
        }
        if (!a.g) {
          a.g = group(root);
          a.model = sheep(a.g, w.key, false);
          a.model.scale.setScalar(0.68);
          a.mark = ring(a.g, "!#fff599", 0, 0.086, 0, 1.057, 0.044);
          a.mark.rotation.x = Math.PI / 2;
          ball(
            a.g,
            new T.MeshBasicMaterial({
              color: "#46205d",
              transparent: true,
              opacity: 0.36,
            }),
            0,
            0.081,
            0,
            0.73,
            0.01,
            0.58,
          );
          a.token = rocketBall(a.g);
          a.token.scale.setScalar(0.395);
        }
        const { model, g, token } = a;
        g.visible = true;
        const near = d < 4.8,
          tick = time * 1.67 + i;
        const wander = near ? 0.113 : 0.74;
        t.x += (w.x + Math.cos(tick) * wander - t.x) * 0.18;
        t.z += (w.z + Math.sin(tick) * wander * 0.69 - t.z) * 0.18;
        g.position.set(t.x, 0, t.z);
        model.position.y = 0.609 + 0.085 * Math.abs(Math.sin(tick * 3.4));
        const yaw = near
          ? Math.atan2(p.x - t.x, p.z - t.z)
          : Math.sin(tick) * 1.3;
        model.rotation.y +=
          Math.atan2(
            Math.sin(yaw - model.rotation.y),
            Math.cos(yaw - model.rotation.y),
          ) * 0.17;
        model.animate(time, near, near ? null : tick * 4);
        token.rotation.y = Math.sin(time * 2);
        token.position.y = 2.42 + 0.137 * Math.sin(time * 2 + i);
      }
    },
  };
}
