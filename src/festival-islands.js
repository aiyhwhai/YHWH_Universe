import { piece } from "./atelier.js?v=04dc00b1f09e";
import {
  T,
  group,
  sheep,
  ball,
  ring,
  star,
  cyl,
  box,
  batch,
  white,
} from "./models.js?v=d9f1f303d1fb";
import { events, guideAt } from "./festival.js?v=0f6563cf9174";
const tau = Math.PI * 2;
const ground = ["#6b48b2", "#9bd6ff", "#ab355d", "#6645ae", "#28cbce"];
export function plant(root, kind, index, scale = 1) {
  const p = group(root);
  p.scale.setScalar(scale);
  if (kind === "surf") {
    for (let j = 0; j < 7; j++) {
      cyl(
        p,
        j % 2 ? "#a05637" : "#d68149",
        0.018 * j * j,
        0.31 + j * 0.57,
        0,
        0.29 - j * 0.011,
        0.68,
        0.36 - j * 0.01,
      ).rotation.z = -j * 0.05;
    }
    for (let j = 0; j < 8; j++) {
      const leaf = group(p, 0.75, 4.02, 0);
      leaf.rotation.y = (j * tau) / 8;
      ball(
        leaf,
        j % 2 ? "#28d895" : "#068b84",
        0,
        0.15,
        1,
        0.54,
        0.19,
        1.55,
      ).rotation.x = j % 2 ? 0.39 : -0.17;
    }
    for (let j = -1; j < 2; j++)
      ball(p, "#85402e", 0.68 + j * 0.4, 3.8, 0.32, 0.33);
  } else if (kind === "snow") {
    cyl(p, "#60487e", 0, 0.6, 0, 0.28, 1.28);
    for (let j = 0; j < 3; j++) {
      cyl(p, "#267daa", 0, 1.6 + 1.05 * j, 0, 0.08, 2, 1.48 - j * 0.29);
      cyl(p, "#f7ffff", 0, 1.88 + j * 1.05, 0, 0.05, 1.88, 1.39 - j * 0.29);
    }
  } else if (kind === "bloom") {
    cyl(p, "#228c83", 0, 1.9, 0, 0.16, 4);
    for (let j = 0; j < 2; j++)
      ball(
        p,
        "#67e99a",
        j ? 0.55 : -0.55,
        1.35 + j,
        0,
        0.91,
        0.37,
        0.52,
      ).rotation.z = j ? 0.47 : -0.47;
    const petals = group(p, 0, 4.1, 0);
    for (let j = 0; j < 7; j++) {
      const a = group(petals);
      a.rotation.z = (tau * j) / 7;
      ball(a, index % 2 ? "#ff8fd1" : "#b692ff", 0, 1, 0, 0.63, 1.16, 0.38);
    }
    ball(petals, "#ffca44", 0, 0, 0, 0.88, 0.88, 0.53);
    ball(petals, "!#ffed97", 0, 0, 0.39, 0.61, 0.61, 0.23);
  } else if (kind === "pulse") {
    cyl(p, "#542860", 0, 1.67, 0, 0.79, 3.8, 1.88);
    cyl(p, "#fa586a", 0, 3.09, 0, 0.85, 1.1, 1.28);
    ring(p, "!#ffad38", 0, 3.61, 0, 0.8, 0.18).rotation.x = Math.PI / 2;
    for (let j = 0; j < 4; j++)
      ball(
        p,
        j % 2 ? "!#ffe65c" : "!#ff6745",
        Math.sin(j * 4) * 0.46,
        3.85 + j * 0.64,
        0,
        0.29,
        0.41,
        0.26,
      );
  } else {
    for (let j = -1; j < 2; j++) {
      const spire = group(p, j * 0.67, 0, 0);
      spire.rotation.z = j * -0.23;
      const c = j ? "#de8bff" : "#80efff",
        h = j ? 3 : 5;
      cyl(spire, c, 0, h / 2, 0, 0.56, h, 0.58);
      cyl(spire, c, 0, h + 0.66, 0, 0.02, 1.38, 0.56);
      box(spire, "!#ffffff", 0.17, h / 2, 0.53, 0.08, h, 0.06);
    }
  }
  return p;
}
export function eventIsland(land, w) {
  const f = events[w.festival],
    type = w.type;
  const root = group(land, w.x, 0, w.z),
    base = group(root);
  cyl(root, ground[w.festival], 0, -0.69, 0, 18, 1.36, 17.4);
  if (
    !piece(
      root,
      "Cliff",
      0,
      -0.51,
      0,
      4.538,
      "stone",
      type === "snow" ? "#c9e8ff" : "#fff7e2",
    )
  )
    cyl(root, "#452158", 0, -6, 0, 17.4, 10, 6);
  ring(root, "!" + f.color, 0, -1.34, 0, 17.32, 0.19).rotation.x = Math.PI / 2;
  const prize = group(root, 0, 1.48, -4);
  star(prize, 0, 0, 0, 0.9);
  ring(prize, "!#fff4cf", 0, 0, 0, 1.37, 0.05);
  let gyre, drift, gate, flakes, guide, bob, board;
  function populate() {
    const decor = group(base);
    const spot = guideAt(w);
    const host = group(base, spot.x - w.x, 0, spot.z - w.z);
    cyl(host, "#36285e", 0, 0.07, 0, 1.58, 0.15);
    ring(host, "!" + f.color, 0, 0.16, 0, 1.4, 0.054).rotation.x = Math.PI / 2;
    guide = sheep(host, f.art, false);
    guide.scale.setScalar(0.82);
    bob = group(base, -5.7, 1.27, -4);
    if (type === "snow" || type === "surf") {
      for (let j = 0; j < 2; j++) {
        const rack = group(bob, -j * 0.94, 0, 0);
        ball(rack, j ? "#ff537d" : "#fae042", 0, 0, 0, 0.44, 1.54, 0.14);
        box(rack, "#51237a", 0, 0, 0.14, 0.13, 1.93, 0.05);
        star(rack, 0, 0.52, 0.18, 0.27, "!#fffede");
        rack.rotation.z = j ? 0.21 : -0.1;
      }
    }
    board = landmark(decor, base, type, f.color);
    for (let j = 0; j < 4; j++) {
      const a = group(decor);
      a.rotation.y = 1.14 + j * 0.395;
      for (let n = 0; n < 6; n++)
        ball(
          a,
          n % 2 ? "#ffef9e" : f.color,
          Math.cos(n) * 0.43,
          0.32,
          10 + Math.sin(n) * 0.43,
          0.36,
          0.54,
          0.35,
        );
      ball(a, "#ff9b37", 0, 0.59, 10, 0.41);
    }
    for (let j = 0; j < 28; j++) {
      const a = group(decor);
      a.rotation.y = (j * tau) / 28;
      const size = 0.8 + 0.7 * Math.abs(Math.sin(j * 71));
      ball(a, ground[w.festival], 0, -2.62, 16, 2.52, 2.56 * size, 2.06);
      if (j % 7 < 2) continue;
      const t = plant(a, type, j, size);
      t.position.z = 16.3;
      t.rotation.y = Math.PI + Math.cos(j) * 0.36;
      if (j % 2) ball(a, f.color, 0.7, 0.27, 15.3, 1, 0.69, 1.07);
    }
    for (let i = 0; i < 5; i++) {
      ring(
        decor,
        i % 2 ? "!" + f.color : "#ffebba",
        0,
        0.025,
        0,
        [4.7, 5.1, 12.7, 13, 17.8][i],
        0.067,
      ).rotation.x = Math.PI / 2;
    }
    for (let j = 0; j < 22; j++) {
      const g = group(decor);
      g.rotation.y = (j * tau) / 22;
      box(g, "!#fff6df", 0, 0.015, 11.9, 0.08, 0.067, 1.15);
    }
    for (let j = 0; j < 8; j++)
      box(
        decor,
        "!#fff3bb",
        1 + j * 0.51,
        0.04,
        1.51 - j * 0.67,
        0.76,
        0.05,
        0.19,
      ).rotation.y = -0.71;
    gate = group(base, 5, 2.21, -4);
    gate.rotation.y = -0.56;
    cyl(gate, "#512277", 0, -2.1, 0, 2.2, 0.24);
    ring(gate, "#411966", 0, 0, 0, 2.1, 0.36);
    ring(gate, "!" + f.color, 0, 0, 0.28, 2.05, 0.14);
    ball(gate, "#392377", 0, 0, 0, 1.92, 1.92, 0.22);
    gyre = group(gate, 0, 0, 0.36);
    for (let j = 0; j < 12; j++) {
      const bit = group(gyre);
      bit.rotation.z = (j * tau) / 12;
      star(bit, 0, 1.65, 0, j % 3 ? 0.085 : 0.23, "!#fff48a");
    }
    drift = group(gate, 0, 0, 0.51);
    if (type === "snow" || type === "surf") {
      const board = ball(
        drift,
        type === "surf" ? "#38ffdc" : "#ff4a8f",
        0,
        0,
        0,
        0.43,
        1.3,
        0.17,
      );
      board.rotation.z = -0.44;
      star(drift, 0, 0, 0.21, 0.31);
    } else star(drift, 0, 0, 0, 0.92, f.color);
    const p = new Float32Array(180 * 3);
    for (let i = 0; i < p.length; i += 3) {
      p[i] = 16 * Math.sin(i * 24);
      p[i + 1] = 12 * Math.abs(Math.cos(i * 241));
      p[i + 2] = 17 * Math.sin(i * 1.98);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(p, 3));
    flakes = new T.Points(
      geo,
      new T.PointsMaterial({
        color: type === "snow" ? white : f.color,
        size: 0.11,
        opacity: 0.8,
        transparent: true,
      }),
    );
    base.add(flakes);
    batch(decor);
  }
  return {
    base,
    prize,
    tick(p, t) {
      if (!gyre && Math.hypot(w.x - p.x, w.z - p.z) < 96) populate();
      if (!gyre) return;
      const near = Math.hypot(w.x - p.x, w.z - p.z) < 36;
      guide.visible = near;
      if (near) {
        guide.rotation.y = Math.atan2(p.x - w.x + 4.2, p.z - w.z + 2.45);
        guide.position.y = 0.93 + 0.12 * Math.sin(2.4 * t);
        guide.position.x = 0.31 * Math.sin(t * 0.8);
        guide.animate(t, Math.sin(t * 1.35) > 0.42, null);
        board.rotation.y = t * 0.71;
        board.position.y = 8.12 + 0.35 * Math.cos(t * 2.7);
      }
      gyre.rotation.z = t * 0.59;
      drift.position.y = 0.14 * Math.sin(t * 2);
      flakes.rotation.y = t * 0.09;
      flakes.position.y = Math.sin(t * 0.57) * 1.5;
    },
  };
}

function landmark(root, base, type, color) {
  const g = group(root, 0, 0, -13.6),
    beacon = group(base, 0, 8.12, -13.6);
  const cap = type === "snow" ? "#ec4379" : type === "surf" ? "#ff8b38" : color;
  const wall = type === "pulse" ? "#713367" : "#ffefec";
  if (type === "snow" || type === "surf") {
    for (const k of [-1, 1]) {
      box(g, wall, k * 2.65, 1.95, 0, 2.52, 3.8, 2.7);
      box(g, "#3d3d94", k * 2.65, 1.83, 1.4, 1.6, 1.77, 0.16);
      for (const j of [-1, 1]) {
        box(g, "!#ffeb80", k * 2.65 + j * 0.35, 1.9, 1.51, 0.55, 1.18, 0.08);
        box(g, cap, k * 2.65 + j * 0.94, 4.24, 0, 2.68, 0.56, 3.8).rotation.z =
          -j * 0.54;
        if (type === "snow")
          box(
            g,
            white,
            k * 2.65 + j * 0.94,
            4.57,
            0,
            2.68,
            0.28,
            3.85,
          ).rotation.z = -j * 0.54;
      }
    }
  }
  for (const s of [-1, 0, 1]) {
    const tower = group(g, s * 5.2, 0, 0);
    tower.scale.setScalar(s ? 0.68 : 1);
    cyl(tower, wall, 0, 2.8, 0, 1.37, 5.6, 1.8);
    for (const h of [0.58, 2.55, 5.53])
      cyl(tower, cap, 0, h, 0, 1.91 - h * 0.067, 0.33);
    cyl(tower, "#453171", 0, 6.21, 0, 1.1, 1.24);
    for (let k = 0; k < 8; k++) {
      const p = group(tower);
      p.rotation.y = (k * tau) / 8;
      box(p, "!#ffe389", 0, 6.21, 1.08, 0.62, 0.8, 0.14);
    }
    cyl(tower, cap, 0, 7.36, 0, 0.03, 1.5, 1.71);
    if (s) star(tower, 0, 8.4, 0, 0.64);
  }
  star(beacon, 0, 0.72, 0, 0.91);
  ring(beacon, "!#fff7a4", 0, 0.72, 0, 1.19, 0.054);
  return beacon;
}
