import { piece } from "./atelier.js?v=04dc00b1f09e";
import {
  T,
  mesh,
  group,
  cyl,
  ball,
  box,
  star,
  ring,
  white,
  gold,
  batch,
  sheep,
} from "./models.js?v=0f7d92e42103";
import { isles, gates, places } from "./rules.js?v=b2eb0fcd8fb8";
const palette = [
  "#ff3883",
  "#ff954c",
  "#ffe242",
  "#40eead",
  "#08cefc",
  "#8160ff",
  "#ed71ff",
];
export function garden(root) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const c = canvas.getContext("2d");
  c.translate(768, 768);
  const grad = c.createRadialGradient(0, 0, 70, 0, 0, 760);
  grad.addColorStop(0, "#baacfc");
  grad.addColorStop(0.4, "#7e72cb");
  grad.addColorStop(0.65, "#42899e");
  grad.addColorStop(1, "#276c91");
  c.fillStyle = grad;
  c.fillRect(-768, -768, 1536, 1536);
  for (let i = 0; i < 48; i++) {
    c.rotate(Math.PI / 24);
    c.strokeStyle = i % 2 ? "#e1faff42" : "#ffe6b242";
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, -288);
    c.lineTo(0, -763);
    c.stroke();
    if (i % 6 === 3) {
      c.beginPath();
      c.moveTo(0, -375);
      c.lineTo(-45, -486);
      c.lineTo(0, -694);
      c.lineTo(45, -486);
      c.closePath();
      c.fillStyle = "#99f1d937";
      c.fill();
      c.stroke();
    }
  }
  for (const r of [308, 315, 553, 560, 706, 716, 753]) {
    c.strokeStyle = "#fff3be8c";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  let seed = 5;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function circle(x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = fill;
    c.fill();
  }
  for (let i = 0; i < 5600; i++) {
    const u = rand() * 6.284,
      r = Math.sqrt(rand()) * 767;
    circle(r * Math.sin(u), r * Math.cos(u), rand() * 6.2, "#ffebfa35");
  }
  for (let i = 0; i < 46; i++) {
    let a = i * 2.4,
      r = 380 + rand() * 360;
    const x = r * Math.sin(a),
      z = r * Math.cos(a);
    const shade = c.createRadialGradient(x, z, 0, x, z, 138);
    shade.addColorStop(0, "#5536a28e");
    shade.addColorStop(1, "#613a8a00");
    circle(x, z, 138, shade);
  }
  for (let i = 0; i < 8; i++) {
    c.save();
    c.rotate((i * Math.PI) / 4);
    for (let j = 0; j < 8; j++) {
      const tile = c.createLinearGradient(0, -254 - j * 67, 0, -194 - j * 67);
      const color = ["#ffd3c5", "#fff1e0", "#ffd8f1"][j % 3];
      tile.addColorStop(0, "#fff8df");
      tile.addColorStop(0.18, color);
      tile.addColorStop(0.79, color);
      tile.addColorStop(1, "#c680b8");
      c.shadowColor = "#542064a0";
      c.shadowBlur = 6;
      c.shadowOffsetY = 6;
      c.fillStyle = tile;
      c.strokeStyle = "#fff0c1";
      c.lineWidth = 2.6;
      c.beginPath();
      if (c.roundRect) c.roundRect(-74, -254 - j * 67, 148, 60, 24);
      else c.rect(-74, -254 - j * 67, 148, 60);
      c.fill();
      c.shadowColor = "transparent";
      c.stroke();
    }
    c.restore();
  }
  for (let [r, col] of [
    [288, "#433999"],
    [283, "#ffb32b"],
    [273, "#fffcdd"],
    [266, "#655ac3"],
    [235, "#fff2dc"],
    [231, "#4e56b6"],
    [202, "#707bdb"],
  ])
    circle(0, 0, r, col);
  for (let i = 0; i < 40; i++) {
    c.rotate(Math.PI / 20);
    circle(0, 251, 7, "#fffae8");
  }
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    let a = (i * Math.PI) / 5,
      r = i % 2 ? 93 : 191;
    c.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
  }
  c.closePath();
  c.fillStyle = "#ffdb63";
  c.lineWidth = 11;
  c.strokeStyle = "#fffae7";
  c.lineJoin = "round";
  c.stroke();
  c.fill();
  function spill(x, z, r, stretch, tint) {
    c.save();
    c.translate(x * 63, z * 63);
    c.scale(1, stretch);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, tint);
    glow.addColorStop(1, tint.slice(0, 7) + "00");
    circle(0, 0, r, glow);
    c.restore();
  }
  gates.forEach(([x, z], i) => {
    spill(x, z - 0.55, 216, 0.63, "#381352db");
    spill(x, z + 0.69, 152, 0.53, places[i + 1].color + "c7");
    for (const side of [-1, 1]) spill(x + side * 1.52, z, 45, 0.8, "#51186cdf");
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  mesh(
    root,
    new T.CircleGeometry(12.2, 96),
    new T.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0.02 }),
    0,
    0.01,
    0,
  ).rotation.x = -Math.PI / 2;
  const bloom = group(root);
  for (let [x, z] of [
    [-5, 3],
    [5, 3],
    [-4, -6],
    [4, -6],
    [-8, -0.35],
    [8, -0.35],
    [-2, 8],
    [2, 8],
    [-9, 6],
    [9, 6],
    [-8, -7],
    [8, -7],
  ]) {
    spill(x + 0.1, z - 0.14, 110, 0.65, "#381b6dcf");
    const flower = piece(
      bloom,
      "Bloom",
      x,
      0,
      z,
      1.027,
      "glaze",
      z > 2 ? "#fff1c7" : "#e7fcff",
    );
    if (flower) {
      flower.rotation.y = 0.772 * Math.sin(z);
      continue;
    }
    for (let j = 0; j < 13; j++) {
      let u = x + (rand() - 0.5) * 2,
        v = z + (rand() - 0.5) * 1.1,
        r = 0.07 + rand() * 0.194;
      let m = ball(
        bloom,
        palette[j % 7],
        u,
        r * 0.53,
        v,
        r * 0.77,
        r * 1.72,
        r * 0.78,
      );
      m.rotation.z = rand() - 0.5;
    }
    for (let i = 0; i < 5; i++)
      ball(
        bloom,
        "#fff0d3",
        x + 0.173 * Math.sin(i * 1.257),
        0.29 + 0.17 * Math.cos(i * 1.257),
        z + 0.29,
        0.113,
      );
    ball(bloom, gold, x, 0.29, z + 0.39, 0.125);
  }
  batch(bloom);
}
function trampoline(g) {
  cyl(g, "#301855", 0, 0.085, 0, 1.52, 0.125);
  for (let i = 0; i < 3; i++)
    ring(
      g,
      ["#ff498e", "#12e7ef", "#ff498e"][i],
      0,
      0.16,
      0,
      1.48 - i * 0.21,
      0.086 - i * 0.025,
    ).rotation.x = Math.PI / 2;
  star(g, 0, 0.174, 0, 0.722, "#ff66cd").rotation.x = -Math.PI / 2;
}
function bridge(g, s) {
  const p = group(g, 15.62 * s, 0, 2);
  palette.forEach((v, i) =>
    box(p, v, 0, -0.099, (i - 3) * 0.51, 8.5, 0.231, 0.515),
  );
  for (let a of [-1, 1]) {
    box(p, gold, 0, 0.085, a * 1.78, 8.5, 0.18, 0.1);
    for (let i = -3; i <= 3; i += 2) {
      if (Math.abs(i) === 3 && piece(p, "Waylight", i, 0, a * 1.78, 0.681))
        continue;
      cyl(p, "#ff8ece", i, 0.426, a * 1.78, 0.075, 0.82);
      ball(p, "!#fff6b8", i, 0.876, a * 1.78, 0.141);
    }
  }
}
export function outerLands(g, obstacles, targets, candy, castle) {
  const friends = [];
  isles.forEach(({ x, z, style, name }, i) => {
    const s = Math.sign(x);
    bridge(g, s);
    const land = group(g, x, 0, z);
    cyl(land, i ? "#ffa1d6" : "#91f7ea", 0, -0.205, 0, 5.17, 0.44);
    if (!piece(land, "Cliff", 0, -0.092, 0, 1.343, "stone"))
      cyl(land, "#652eaf", 0, -2.07, 0, 5.1, 3.54, 1.36);
    for (let j = 0; j < 30; j++) {
      const a = (j * Math.PI) / 15,
        u = 4.94 * Math.sin(a),
        v = 4.94 * Math.cos(a);
      ball(land, palette[j % 7], u, -0.379, v, 0.61);
      if (j % 6 === 0 && Math.abs(v) > 2.1 && Math.abs(u) > 1.4)
        candy(land, u, 0, v, 0.96);
    }
    if (i) {
      const palace = group(land, 2.12, 0, -2.6);
      palace.scale.setScalar(0.73);
      castle(palace);
      obstacles.push([x + 2.12, z - 2.6, 1.57]);
      ring(land, gold, 0, 0.061, 0.9, 1.7, 0.063).rotation.x = Math.PI / 2;
    } else trampoline(land);
    const a = x + s * 2.78,
      b = z + 0.6;
    obstacles.push([a, b, 0.65]);
    targets.push({ x: a, z: b, y: 2.96, name, panel: style });
    batch(land);
    const npc = sheep(land, style);
    npc.position.set(s * 2.78, 0.77, 0.6);
    npc.scale.setScalar(0.89);
    friends.push({ npc, a, b });
  });
  return (t, pos) =>
    friends.forEach(({ npc, a, b }, i) => {
      npc.visible = Math.abs(pos.x - a) < 18;
      if (!npc.visible) return;
      npc.animate(t, true);
      npc.rotation.y = Math.atan2(pos.x - a, pos.z - b);
      if (!i) npc.position.y = 0.79 + 0.35 * Math.abs(Math.sin(t * 2.8));
    });
}
export function portalWindow(g, id) {
  const map = new T.TextureLoader().load(
    "img/" +
      ["kingdom.jpg", "coat.gif", "engineer.gif", "beetjiceesheep.webp"][id],
  );
  map.colorSpace = T.SRGBColorSpace;
  const glass = mesh(
    g,
    new T.CircleGeometry(1.48, 48),
    new T.MeshBasicMaterial({ map }),
    0,
    0,
    0.117,
  );
  for (let j = 0; j < 22; j++) {
    const a = (j * Math.PI) / 11;
    ball(g, "!#fff8c7", 1.72 * Math.sin(a), 1.72 * Math.cos(a), 0.28, 0.054);
  }
  return glass;
}
export function cushions(g, x, z) {
  if (piece(g, "Velvet", x, 0, z)) return;
  const p = group(g, x, 0, z);
  cyl(p, "#3d164f", 0, 0.256, 0, 0.48, 0.487);
  ball(p, "#df195c", 0, 0.63, 0, 0.704, 0.24, 0.578);
  ball(p, "#941647", 0, 1.04, 0.437, 0.676, 0.737, 0.217);
  ball(p, "#ed2462", 0, 1.1, 0.324, 0.621, 0.605, 0.155);
  for (let s of [-1, 1]) {
    ball(p, "#682057", s * 0.64, 0.752, 0.019, 0.092, 0.331, 0.478);
    ball(p, gold, s * 0.64, 0.977, 0.011, 0.098, 0.106, 0.424);
  }
  for (let a of [-1, 0, 1])
    ball(p, gold, a * 0.241, 1.25 - Math.abs(a) * 0.09, 0.643, 0.041);
}
export function roomTrim(g, id) {
  const shade = ["", "#651237", "#191952", "#561b6b"][id];
  for (let j = 0; j < 4; j++) {
    let p = group(g);
    p.rotation.y = (j * Math.PI) / 2;
    box(p, shade, 0, 5.87, -6.84, 14, 0.373, 0.326);
    box(p, gold, 0, 5.641, -6.81, 14, 0.06, 0.36);
    for (let k = -8; k <= 8; k++)
      ball(
        p,
        id === 2 ? "!#74feff" : "!#fff0ae",
        k * 0.774,
        5.866,
        -6.635,
        0.091,
      );
    for (let s of [-1, 1]) {
      cyl(p, shade, s * 6.52, 3, -6.59, 0.316, 5.96);
      for (let y of [1.01, 5.42])
        cyl(p, gold, s * 6.52, y, -6.59, 0.415, 0.207);
    }
  }
  if (id === 1) {
    for (let i = 0; i < 22; i++) {
      const x = (i - 10.5) * 0.331;
      for (let y of [1.228, 5.42]) ball(g, "!#ffe79d", x, y, -6.401, 0.062);
    }
    for (let s of [-1, 1]) {
      for (let j = 0; j < 7; j++)
        ball(
          g,
          "#cb1554",
          s * (0.53 + j * 0.939),
          5.694,
          -6.08,
          0.923,
          0.608,
          0.388,
        );
      box(g, gold, s * 0.83, 0.047, 0, 0.064, 0.03, 10);
      for (let j = -5; j <= 5; j++)
        ball(g, "!#fff6b8", s * 0.832, 0.105, j, 0.077);
    }
  } else if (id === 2) {
    for (let s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const orbit = ring(
          g,
          i ? "#00ffde" : "#ffb541",
          s * 3.436,
          3.257,
          -6,
          1.18,
          0.042,
        );
        orbit.scale.y = 0.39;
        orbit.rotation.z = (i * Math.PI) / 3;
      }
      ball(g, "!#b6faff", s * 3.436, 3.257, -6, 0.231);
    }
    for (let i = 0; i < 3; i++)
      ring(g, "!#84eafa", 0, 0.049, 0, 2.4 + i * 0.218, 0.023).rotation.x =
        Math.PI / 2;
  } else {
    for (let i = -1; i <= 1; i++)
      box(g, gold, i * 2.35, 3.45, -6.651, 2.22, 2.22, 0.134);
    for (let s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        ball(
          g,
          "#b8367e",
          s * 5.56,
          1.445,
          i * 0.798 - 1.6,
          0.51,
          0.871,
          0.501,
        );
        ball(
          g,
          "#ffb7d9",
          s * 4.77,
          1.23,
          i * 0.798 - 1.6,
          0.681,
          0.336,
          0.507,
        );
      }
      for (let j = 0; j < 6; j++)
        star(
          g,
          s * (0.51 + j * 0.833),
          5.15 - 0.46 * Math.sin(j * 0.72),
          -5.7,
          0.215,
          palette[j],
        );
    }
  }
}
