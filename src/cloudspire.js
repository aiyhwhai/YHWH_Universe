import {
  T,
  group,
  mesh,
  batch,
  ball,
  ring,
  cyl,
  star,
  box,
  sheep,
} from "./models.js?v=0f7d92e42103";
import { piece, summonAureus } from "./atelier.js?v=04dc00b1f09e";
import { cloud, colonnade } from "./cloud-travel.js?v=29609b389777";
import { waterfall } from "./atmosphere.js?v=2deabbcc5f87";

const gold = "#f6af35",
  ivory = "#fff1d2",
  opal = "!#70fffa",
  lemon = "!#ffe697",
  blue = "#5140bb",
  tau = 2 * Math.PI;
function halo(parent, y, r, w, color) {
  const o = ring(parent, color, 0, y, 0, r, w);
  o.rotation.x = Math.PI / 2;
  return o;
}
function glowTex() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d"),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.24, "#ffffff96");
  g.addColorStop(0.57, "#ffffff32");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(cv);
}
const gleams = new Map();
let texture;
function shine(g, x, y, z, size, color) {
  texture ??= glowTex();
  if (!gleams.has(color))
    gleams.set(
      color,
      new T.SpriteMaterial({
        map: texture,
        color,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
  const o = new T.Sprite(gleams.get(color));
  o.position.set(x, y, z);
  o.scale.set(size, size, 1);
  g.add(o);
  return o;
}
function astrolabe(base) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const c = cv.getContext("2d");
  c.translate(512, 512);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 512);
  for (const [p, col] of [
    [0, "#42249a"],
    [0.43, "#6145c9"],
    [0.61, "#7987f0"],
    [1, "#403299"],
  ])
    g.addColorStop(p, col);
  c.fillStyle = g;
  c.fillRect(-512, -512, 1024, 1024);
  function arc(r, w, paint) {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.strokeStyle = paint;
    c.lineWidth = w;
    c.stroke();
  }
  for (const r of [112, 120, 204, 348, 356, 425, 443, 506])
    arc(r, 3, "#ffe096");
  arc(437, 6, "#65e7f2");
  for (let j = 0; j < 48; j++) {
    c.rotate(tau / 48);
    c.fillStyle = j % 4 ? "#ffdb98" : "#ffe9c6";
    c.beginPath();
    c.moveTo(0, 423);
    c.lineTo(7, 392);
    c.lineTo(0, j % 4 ? 379 : 359);
    c.lineTo(-7, 392);
    c.fill();
    c.fillStyle = "#fdb5fd3d";
    c.fillRect(0, 123, 1.8, 225);
    if (j % 4) continue;
    c.beginPath();
    c.moveTo(0, 123);
    c.quadraticCurveTo(91, 184, 0, 337);
    c.quadraticCurveTo(-91, 184, 0, 123);
    c.strokeStyle = "#f8d5ff";
    c.lineWidth = 2;
    c.stroke();
    c.fill();
    c.fillStyle = "#fff7bf";
    c.beginPath();
    c.arc(0, 276, 6, 0, tau);
    c.fill();
  }
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  const o = mesh(
    base,
    new T.CircleGeometry(15.7, 96),
    new T.MeshStandardMaterial({ map: t, roughness: 0.43 }),
    0,
    0.01,
    0,
  );
  o.rotation.x = -Math.PI * 0.5;
}
function archway(g, x, z, i) {
  const p = group(g, x, 0, z);
  const h = 5.61 + 1.31 * Math.cos(i * 0.5712) ** 2;
  for (const [y, r, d, c, b] of [
    [0.25, 1.046, 0.46, blue],
    [0.549, 0.93, 0.13, gold],
    [0.751, 0.77, 0.34, ivory],
    [h / 2 + 0.38, 0.395, h - 0.52, ivory, 0.587],
    [h + 0.029, 0.857, 0.288, gold],
    [h + 0.295, 0.735, 0.266, blue],
    [h + 0.541, 0.899, 0.118, lemon],
  ]) {
    cyl(p, c, 0, y, 0, r, d, b);
  }
  for (const y of [1, 1.36, h - 0.414, h - 0.17])
    cyl(p, gold, 0, y, 0, y > 3 ? 0.51 : 0.62, 0.124);
  const crystal = mesh(
    p,
    new T.OctahedronGeometry(0.624),
    i % 2 ? "#ff88bc" : "#66edff",
    0,
    h + 1.521,
    0,
  );
  crystal.scale.y = 1.647;
  star(p, 0, h + 2.921, 0, 0.222, lemon);
  return h;
}
function keep(g) {
  const court = group(g);
  astrolabe(court);
  cyl(court, blue, 0, -0.469, 0, 15.7, 0.916, 15.19);
  for (const [r, y, c] of [
    [15.698, -0.11, gold],
    [15.476, -0.541, opal],
    [15.346, -0.846, gold],
  ])
    halo(court, y, r, 0.133, c);
  const stage = group(court, 0, 0.041, -1);
  cyl(stage, blue, 0, 0.138, 0, 3.126, 0.236);
  cyl(stage, gold, 0, 0.318, 0, 2.973, 0.141);
  cyl(stage, "#53287e", 0, 0.44, 0, 2.809, 0.128);
  halo(stage, 0.529, 2.69, 0.048, opal);
  for (let j = 0; j < 16; j++) {
    const t = (tau * j) / 16;
    star(stage, 2.96 * Math.sin(t), 0.51, 2.96 * Math.cos(t), 0.145, lemon);
  }
  colonnade.forEach(([x, z], i) => {
    const h = archway(court, x, z, i);
    if (!i) return;
    const [a, b] = colonnade[i - 1];
    const gate = group(court, (x + a) / 2, h, (z + b) / 2);
    gate.rotation.y = -Math.atan2(z - b, x - a);
    for (const [size, col] of [
      [2.48, gold],
      [2.25, ivory],
      [2.11, opal],
    ]) {
      const q = mesh(
        gate,
        new T.TorusGeometry(size, 0.098, 7, 24, Math.PI),
        col,
      );
      q.scale.y = 1.254;
    }
  });
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32;
    const p = group(court, 15.233 * Math.sin(a), 0, 15.233 * Math.cos(a));
    cyl(p, blue, 0, 0.491, 0, 0.198, 0.944);
    ball(p, lemon, 0, 1.046, 0, 0.237);
  }
  for (const s of [-1, 1]) {
    const waterfallRoot = group(court, s * 7.7, 0.143, 7.96);
    waterfallRoot.scale.set(1.946, 1.922, 1.652);
    waterfall(waterfallRoot);
    for (let i = 0; i < 5; i++) {
      const z = 4.33 - 1.566 * i,
        x = (5.793 + 0.781 * i) * s;
      piece(court, "Bloom", x, 0, z, 1.531);
      if (i === 2) piece(court, "Lantern", x, 0, z, 1.49);
    }
  }
  batch(court);
  return court;
}
function cloudBank(parent, x, y, z, r, seed, count) {
  const g = group(parent, x, y, z);
  for (let j = 0; j < count; j++) {
    const a = j * 2.39996,
      u = Math.sqrt(j / count);
    const s = (0.235 + 0.126 * Math.sin(412.78 * j + seed)) * r;
    ball(
      g,
      ["#f0e2ff", "#ffe4ee", "#c5c6fd", "#fff2df"][(j + seed) % 4],
      Math.sin(a) * u * r,
      -j * 0.011,
      Math.cos(a) * u * r * 0.761,
      1.42 * s,
      0.742 * s,
      s,
    );
  }
  if (count > 12) batch(g);
  return g;
}
function warden(parent) {
  const root = group(parent, 0, 3.368, -1),
    head = group(root, 0, 1.09, 0.446);
  root.scale.setScalar(1.359);
  const sun = piece(root, "Nimbus", 0, 1.11, -1.238, 1.174, "metal");
  if (!sun) {
    const fallback = sheep(root, "god", true);
    const ringlet = ring(root, gold, 0, 1, -1, 2.31, 0.075);
    return (t) => {
      root.position.y = 2.752 + 0.127 * Math.sin(t);
      ringlet.rotation.z = t;
      fallback.animate(t);
    };
  }
  piece(head, "Oracle", 0, 0, 0, 1, "skin");
  piece(head, "Helios", 0, 0, 0, 1, "metal");
  piece(head, "Diadem", 0, 0, 0, 1, "metal");
  piece(root, "Mantle", 0, 0, 0, 1, "stone");
  piece(root, "SolarChain", 0, 0, 0, 1, "metal");
  shine(root, 0, 1.21, -1.47, 8.31, "#ff9b27");
  // The blessing travels from each hoof toward the crown.
  const arms = [-1, 1].map((s) => {
    const arm = piece(root, "Offering", s * 1.143, 0.283, 0.138);
    arm.scale.x = s;
    const glint = shine(head, s * 0.317, 0.132, 0.866, 0.553, "#ffbe0d");
    const eye = ball(
      head,
      "!#fff9c6",
      s * 0.317,
      0.13,
      0.799,
      0.121,
      0.046,
      0.048,
    );
    eye.rotation.z = s * 0.197;
    const orb = group(root, s * 2, 0.494, 1.19);
    star(orb, 0, 0, 0, 0.194, s === 1 ? opal : lemon);
    shine(orb, 0, 0, 0, 0.91, s === 1 ? "#67ffff" : "#ffc52a");
    const arc = group(root);
    for (let i = 0; i < 5; i++) {
      const shard = mesh(
        arc,
        new T.OctahedronGeometry(0.073),
        i % 2 ? opal : lemon,
      );
      shard.scale.y = 1.88;
    }
    return { s, arm, orb, glint, arc };
  });
  return (t, p, talk, pulse) => {
    root.position.y = 3.368 + 0.141 * Math.sin(1.47 * t);
    head.rotation.y =
      (talk ? 0.04 : Math.max(-0.49, Math.min(0.49, (p.x - cloud.x) * 0.085))) +
      0.026 * Math.sin(0.861 * t);
    head.rotation.x =
      (talk ? 0.018 : 0.074) + 0.047 * Math.sin(t * 1.93) + pulse * 0.157;
    sun.rotation.z = t * 0.089;
    for (const { s, arm, orb, glint, arc } of arms) {
      arc.visible = pulse > 0;
      if (arc.visible)
        arc.children.forEach((v, i) => {
          const f = Math.max(0, Math.min(1, (1 - pulse) * 1.24 - i * 0.048));
          v.position.set(
            s * (1.85 + 1.07 * Math.sin(f * 3.86) - f),
            0.49 + f * 3.14,
            1.22 - 0.92 * f,
          );
          v.scale.setScalar(Math.sin(Math.PI * f) * 1.285);
          v.rotation.z = t * 4.2;
        });
      arm.rotation.z =
        s * (0.11 + 0.178 * Math.sin(t * 1.26 + s) + pulse * 0.48);
      orb.position.y = 0.427 + 0.179 * Math.sin(t * 1.764 + s) + pulse * 0.66;
      orb.rotation.y = t * 1.45 * s;
      glint.scale.setScalar(0.51 + 0.12 * Math.sin(t * 3) + pulse * 0.85);
    }
  };
}
export function cloudspire(scene) {
  const root = group(scene, cloud.x, cloud.y, cloud.z),
    banks = group(root);
  for (let i = 0; i < 19; i++) {
    const a = (tau * i) / 19;
    cloudBank(
      banks,
      15.31 * Math.sin(a),
      -1.591 - 0.776 * Math.cos(i),
      15.31 * Math.cos(a),
      4.115,
      i,
      12,
    );
  }
  batch(banks);
  const floats = [];
  for (let i = 0; i < 12; i++) {
    const a = (tau * (i + 0.33)) / 12;
    floats.push(
      cloudBank(
        root,
        Math.sin(a) * 34,
        1,
        Math.cos(a) * 34,
        6.45 + (i % 4),
        i,
        14,
      ),
    );
  }
  // Stepped brass underside with a hanging star and prism pendants.
  const hull = group(root);
  for (const [h, r, b, d, color] of [
    [-0.61, 15.46, 14.61, 1.1, blue],
    [-1.36, 14.67, 13.07, 0.5, gold],
    [-2.65, 13.23, 9.12, 2.13, "#7766d7"],
    [-3.73, 9.281, 8.35, 0.436, lemon],
    [-4.585, 8.35, 4.264, 1.262, "#6658e7"],
    [-5.335, 4.35, 4, 0.366, gold],
  ])
    cyl(hull, color, 0, h, 0, r, d, b);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24;
    const x = Math.sin(a),
      z = Math.cos(a);
    const jewel = mesh(
      hull,
      new T.OctahedronGeometry(1),
      ["#65f6f7", "#ea75ef", "#9272ff"][i % 3],
      x * 10.966,
      -3.343,
      z * 10.966,
    );
    jewel.scale.set(0.614, 1.066 + 0.67 * (1 + Math.cos(i * 5)), 0.614);
  }
  const jewel = mesh(
    root,
    new T.OctahedronGeometry(2.634),
    "#53ebed",
    0,
    -5.844,
    0,
  );
  jewel.scale.y = 1.617;
  halo(hull, -6.198, 3.535, 0.126, lemon);
  batch(hull);
  const distant = group(root);
  for (const [x, z] of colonnade) {
    cyl(distant, ivory, x, 3.042, z, 0.45, 6.11);
    cyl(distant, gold, x, 7, z, 0.001, 2.292, 1.01);
  }
  ring(distant, lemon, 0, 4.9, -2.36, 3.312, 0.162);
  batch(distant);
  let court,
    tick,
    avatar,
    requested = false;
  function reveal() {
    court = keep(root);
    avatar = group(root);
    summonAureus().then(() => {
      tick = warden(avatar);
    });
  }
  function frame(t, p, active, talk, pulse) {
    root.visible = active && Math.hypot(p.x - cloud.x, p.z - cloud.z) < 232;
    if (!root.visible) return;
    const close = Math.hypot(p.x - cloud.x, p.y - cloud.y, p.z - cloud.z) < 56;
    if (close && !requested) {
      requested = true;
      reveal();
    }
    if (court) court.visible = close;
    if (avatar) avatar.visible = close;
    distant.visible = !close;
    jewel.rotation.y = t * 0.418;
    floats.forEach((g, i) => {
      g.position.y =
        -1.482 + 2.294 * Math.cos(1.57 * i) + 0.568 * Math.sin(i + t * 0.302);
    });
    if (close) tick?.(t, p, talk, pulse);
  }
  return frame;
}
