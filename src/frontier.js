import { piece } from "./atelier.js?v=f40fd57c91b3";
import { crystalAt } from "./objectives.js?v=4e74c1c5eb37";
import {
  T,
  group,
  cyl,
  mesh,
  ball,
  ring,
  star,
  box,
  batch,
  white,
  gold,
} from "./models.js?v=b091acae56f7";
import { lands, items } from "./rules.js?v=35ac435dfafd";
const mint = "#37ffe2",
  pink = "#ff4d9d",
  blue = "#43388d";
function causeway(parent, x, z, length, side) {
  const g = group(parent, x, 0, z);
  if (side) g.rotation.y = Math.PI / 2;
  [pink, "#ffb34e", "#fff594", mint, "#809cff"].forEach((c, i) =>
    box(g, c, (i - 2) * 0.845, -0.19, 0, 0.852, 0.392, length),
  );
  for (let s of [-1, 1])
    for (let i = 1; i < length; i += 3) {
      cyl(g, blue, 2.1 * s, 0.304, i - length / 2, 0.095, 0.64);
      ball(g, "!#fffad9", 2.1 * s, 0.683, i - length / 2, 0.163);
    }
  batch(g);
}
function observatory(parent) {
  const g = group(parent, 0, 2.83, -3.9);
  const surface = document.createElement("canvas");
  surface.width = 512;
  surface.height = 256;
  const ctx = surface.getContext("2d");
  for (let j = 0; j < 256; j++) {
    ctx.fillStyle = [
      "#ffd8a9",
      "#db6b45",
      "#ffd2a0",
      "#fff3ca",
      "#b7564d",
      "#ffb772",
    ][Math.floor(j / 13 + Math.sin(j * 0.1) * 0.84) % 6];
    for (let x = 0; x < 512; x += 2)
      ctx.fillRect(x, j + 2 * Math.sin(x * 0.074 + j * 0.08), 2, 3);
  }
  ctx.fillStyle = "#bc4337";
  ctx.beginPath();
  ctx.ellipse(145, 164, 39, 14, 0, 0, 7);
  ctx.fill();
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  const planet = ball(g, new T.MeshStandardMaterial({ map }), 0, 0, 0, 2.48);
  planet.rotation.z = 0.24;
  ring(g, "!#63ffeb", 0, 0, 0, 3.2, 0.049).rotation.x = 1.19;
  ring(g, gold, 0, 0, 0, 3.34, 0.039).rotation.x = 1.19;
  for (let y of [0.22, 0.42, 0.68])
    cyl(parent, y === 0.42 ? mint : blue, 0, y, -3.9, 2.97 - y, 0.285);
  for (let s of [-1, 1]) {
    const tower = group(parent, 3.79 * s, 0, -3.8);
    cyl(tower, blue, 0, 1.52, 0, 0.341, 3, 0.8);
    for (let i = 0; i < 4; i++)
      cyl(tower, "!#4affe8", 0, 1 + i * 0.56, 0, 0.703 - i * 0.082, 0.108);
    mesh(tower, new T.OctahedronGeometry(0.642), gold, 0, 3.56, 0);
  }
  return planet;
}
export function frontier(root, obstacles, targets, castle, candy) {
  for (let side of [-1, 1]) {
    for (let x of [-23, 0, 23]) {
      const start = x === 0 ? 11.2 : side === 1 ? 6.3 : 2.4;
      causeway(root, x, (side * (start + 18.1)) / 2, 18.1 - start, false);
    }
    for (let x of [-11.5, 11.5]) causeway(root, x, 25 * side, 9.2, true);
  }
  const pickups = [],
    crystals = [],
    islands = [];
  let jupiter, board;
  function pickup(x, z, i) {
    let g = group(root, x, 0.81, z),
      c = [pink, mint, gold][i];
    cyl(g, c, 0, 0, 0, 0.276, 0.62, 0.368);
    cyl(g, white, 0, 0.37, 0, 0.248, 0.14);
    ring(g, "!#ffffff", 0, 0, 0, 0.32, 0.034).rotation.x = Math.PI / 2;
    star(g, 0, 0, 0.344, 0.165);
    ring(g, c, 0, -0.726, 0, 0.646, 0.057).rotation.x = Math.PI / 2;
    pickups.push({ x, z, g, i, ready: 0 });
  }
  pickup(2.8, 3, 0);
  pickup(-4.9, 3, 1);
  pickup(4, -1, 2);
  lands.forEach(({ x, z, color }, i) => {
    const land = group(root, x, 0, z);
    islands.push(land);
    cyl(land, color, 0, -0.32, 0, 7.88, 0.654, 7.65);
    if (!piece(land, "Cliff", 0, -0.17, 0, 2.025, "stone"))
      cyl(land, blue, 0, -2.36, 0, 7.68, 3.55, 3.41);
    for (const sign of [-1, 1]) {
      piece(land, "Lantern", sign * 5.442, 0, sign * 4.947, 0.863);
      piece(land, "Bloom", sign * 5.54, 0, sign * 4.7, 1);
    }
    ring(land, white, 0, 0.012, 0, 6.6, 0.049).rotation.x = Math.PI / 2;
    ring(land, gold, 0, 0.012, 0, 2.97, 0.062).rotation.x = Math.PI / 2;
    if (i === 4) {
      const hall = group(land);
      hall.rotation.y = Math.PI;
      board = exchange(hall);
      targets.push({ x, z: z + 1, name: "WallSheep", panel: "token", y: 2.24 });
      for (let s of [-1, 1])
        for (let j = 0; j < 3; j++)
          obstacles.push([x + s * (4.28 + j * 0.78), z + 4 - j * 0.79, 0.85]);
      for (let k = -4; k <= 4; k++) obstacles.push([x + k, z + 4.9, 0.55]);
    }
    if (i === 2) {
      jupiter = observatory(land);
      obstacles.push([x, z - 3.9, 2.54]);
      targets.push({
        x,
        z: z - 0.85,
        name: "Jupiter DEX",
        panel: "jupiter",
        y: 2.1,
      });
    }
    if (i === 1) {
      const fort = group(land, 0, 0, -4.75);
      fort.scale.setScalar(1.38);
      castle(fort);
      obstacles.push([x, z - 4.75, 3.1]);
    }
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6 + 0.27,
        u = Math.sin(a) * 6.12,
        v = Math.cos(a) * 6.12;
      if (Math.min(Math.abs(u), Math.abs(v)) < 2.1) continue;
      const prop = group(land, u, 0, v);
      obstacles.push([x + u, z + v, 0.585]);
      if (i === 0 || i === 4) {
        cyl(prop, "#964364", 0, 1, 0, 0.178, 2, 0.297);
        for (let k = 0; k < 6; k++) {
          if (i === 0)
            cyl(
              prop,
              k % 2 ? white : "#2684bb",
              0,
              1.16 + 0.43 * k,
              0,
              0.035,
              1.8,
              1.44 - 0.17 * k,
            );
          else
            ball(
              prop,
              "#2cb796",
              Math.cos(k) * 0.76,
              2.22,
              Math.sin(k) * 0.76,
              1.39,
              0.23,
              0.38,
            ).rotation.y = -k;
        }
      } else if (i === 3 || i === 1) candy(prop, 0, 0, 0, 1.34);
      else
        for (let j = -1; j < 2; j++) {
          let crystal = mesh(
            prop,
            new T.OctahedronGeometry(0.8),
            j ? mint : pink,
            j * 0.65,
            1.07,
            0,
          );
          crystal.scale.y = j ? 1.52 : 2.86;
          crystal.rotation.z = -j * 0.41;
        }
    }
    batch(land);
    const point = crystalAt({ x, z });
    const gem = group(root, point.x, 1.22, point.z);
    mesh(gem, new T.OctahedronGeometry(0.68), "#ffbd30");
    ring(gem, "!#fff2a1", 0, 0, 0, 0.94, 0.045);
    crystals.push(gem);
    pickup(x - 2.53, z + 1, i % 3);
  });
  return (t, p, collect, done, grab) => {
    if (Math.hypot(p.x, p.z - 25) < 21) board();
    jupiter.rotation.y = t * 0.27;
    islands.forEach(
      (o) =>
        (o.visible = Math.hypot(p.x - o.position.x, p.z - o.position.z) < 48),
    );
    pickups.forEach((o) => {
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      o.g.visible = t >= o.ready && d < 25;
      if (!o.g.visible) return;
      o.g.rotation.y = t * 2;
      if (collect && d < 0.94 && p.y < 1.7 && grab("item", o.i)) {
        o.ready = t + 16;
        o.g.visible = false;
      }
    });
    crystals.forEach((g, i) => {
      const d = Math.hypot(g.position.x - p.x, g.position.z - p.z);
      g.visible = !done.has("relic" + i) && d < 32;
      if (!g.visible) return;
      g.rotation.y = t * 2;
      g.position.y = 1.27 + 0.169 * Math.cos(t * 3);
      if (collect && p.y < 2.75) grab("gem", i, d);
    });
  };
}
import { readMarket } from "./market.js?v=6e757fb439ba";
function exchange(parent) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d"),
    texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  const screen = group(parent, 0, 3.55, -4.88);
  box(screen, blue, 0, 0, -0.17, 8.48, 4.41, 0.28);
  mesh(
    screen,
    new T.PlaneGeometry(8, 4),
    new T.MeshBasicMaterial({ map: texture }),
  );
  for (let s of [-1, 1]) {
    box(screen, gold, 0, s * 2.08, 0, 8.38, 0.09, 0.13);
    cyl(screen, blue, 3.4 * s, -2.61, 0, 0.22, 2);
    for (let j = 0; j < 3; j++) {
      let h = 8 - j * 1.94;
      box(
        parent,
        blue,
        s * (4.28 + j * 0.78),
        h / 2,
        -4 + j * 0.79,
        1.34,
        h,
        1.3,
      );
      for (let k = 1; k < h; k += 0.68)
        box(
          parent,
          k % 2 > 1 ? "!#fae28a" : "!#5cffea",
          s * (4.28 + j * 0.78),
          k,
          -3.33 + j * 0.79,
          1.05,
          0.23,
          0.062,
        );
    }
  }
  function paint(data) {
    ctx.fillStyle = "#0a1234";
    ctx.fillRect(0, 0, 1024, 512);
    ctx.textAlign = "center";
    ctx.font = "900 79px sans-serif";
    ctx.fillStyle = "#ffe68d";
    ctx.fillText("WALLSHEEP", 512, 106);
    ctx.font = "bold 34px sans-serif";
    ctx.fillStyle = "#66f2e7";
    ctx.fillText("SOLANA   /   $YHWH   /   MARKET HALL", 512, 163);
    ctx.fillStyle = "white";
    ctx.font = "bold 62px sans-serif";
    ctx.fillText(
      data?.rows[0][1] ||
        (data === undefined ? "Checking price…" : "Quotes offline"),
      512,
      266,
    );
    if (data) {
      ctx.font = "bold 42px sans-serif";
      ctx.fillText(
        "24h   " + data.rows[1][1] + "     •     Vol   " + data.rows[3][1],
        512,
        352,
        990,
      );
      ctx.fillStyle = "#c8c0ff";
      ctx.font = "30px sans-serif";
      ctx.fillText(
        "DEX Screener  ·  fetched " + new Date(data.at).toLocaleTimeString(),
        512,
        441,
      );
    }
    texture.needsUpdate = true;
  }
  paint(undefined);
  let next = 0;
  return () => {
    if (Date.now() > next) {
      next = Date.now() + 60000;
      readMarket().then(paint);
    }
  };
}
