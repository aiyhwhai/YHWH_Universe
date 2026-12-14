import {
  T,
  group,
  ball,
  box,
  cyl,
  mesh,
  ring,
  line,
  star,
  sheep,
  batch,
  white,
  gold,
  red,
} from "./models.js";
import { places, gates } from "./rules.js";
const pink = "#ff54a8",
  blue = "#6642db",
  aqua = "#42efe4";
let spiral;
function candy(g, x, y, z, k) {
  let p = group(g, x, y, z);
  p.scale.setScalar(k);
  p.rotation.z = Math.sin(x) * 0.25;
  cyl(p, white, 0, 0.85, 0, 0.055, 1.7);
  ball(p, pink, 0, 1.8, 0, 0.54, 0.54, 0.14);
  let a = [];
  for (let i = 0; i < 80; i++)
    a.push([
      Math.sin(i * 0.22) * i * 0.006,
      1.8 + Math.cos(i * 0.22) * i * 0.006,
      0.14 - i * 0.0005,
    ]);
  mesh(
    p,
    (spiral ??= new T.TubeGeometry(
      new T.CatmullRomCurve3(a.map((v) => new T.Vector3(...v))),
      72,
      0.048,
      7,
    )),
    white,
  );
}
function castle(g) {
  for (let [x, z, k] of [
    [-2, 0, 0.74],
    [2, 0, 0.74],
    [0, -1, 1.35],
    [-1, -0.35, 1],
    [1, -0.35, 1],
  ]) {
    let p = group(g, x, 0, z);
    p.scale.setScalar(k);
    cyl(p, "#fff0d6", 0, 1.46, 0, 0.595, 3, 0.74);
    for (let y of [0.35, 2.7, 3]) cyl(p, gold, 0, y, 0, 0.725, 0.15);
    cyl(p, x === 0 || Math.abs(x) === 2 ? pink : blue, 0, 4, 0, 0.025, 2, 0.94);
    ball(p, gold, 0, 5, 0, 0.14);
    cyl(p, gold, 0, 5.26, 0, 0.028, 0.52);
    box(p, red, 0.24, 5.4, 0, 0.48, 0.27, 0.04);
    ball(p, blue, 0, 2, 0.628, 0.19, 0.405, 0.055);
  }
  box(g, "#ffc6eb", 0, 1, 0.48, 3, 2, 1.05);
  ball(g, blue, 0, 0.47, 1.02, 0.58, 1.08, 0.06);
  star(g, 0, 1.89, 1.14, 0.36);
}
function island(parent, x, y, z, k, fort = true) {
  let g = group(parent, x, y, z);
  g.scale.setScalar(k);
  cyl(g, "#8e48ca", 0, -2, 0, 3.8, 4, 0.65);
  for (let i = 0; i < 16; i++) {
    let a = i * 0.393,
      u = Math.cos(a) * 3.12,
      v = Math.sin(a) * 3.12;
    ball(g, i % 2 ? pink : "#ee8dff", u, -0.52, v, 1, 0.76, 1);
    ball(g, "#72ffce", u, -0.065, v, 0.94, 0.403, 0.98);
  }
  cyl(g, "#67fbcb", 0, 0, 0, 3.56, 0.39);
  for (let j = 0; j < 5; j++)
    cyl(
      g,
      j % 2 ? "!#7cffff" : "#17beff",
      0.53 + j * 0.244,
      -3.3,
      3.71,
      0.155,
      7.15,
      0.22,
    );
  if (fort) castle(g);
  candy(g, -2.62, 0.24, 1, 1.27);
  candy(g, 2.59, 0.22, 1.2, 0.9);
  batch(g);
  return g;
}
function rainbow(p, x, y, z, r) {
  let g = group(p, x, y, z);
  [red, "#ff912d", "#ffe44c", "#44ffcb", "#40bfff", "#b07bff"].forEach((c, i) =>
    mesh(
      g,
      new T.TorusGeometry(r - i * r * 0.065, r * 0.038, 10, 48, Math.PI),
      c,
    ),
  );
  return g;
}
export function scenery(parent) {
  let g = group(parent);
  const left = island(g, 0, 0, 0, 1),
    right = island(g, 0, 0, 0, 1, false),
    bridge = rainbow(g, 0, 0, 0, 3);
  const sparks = [
    [0.55, 0.31, 0.15],
    [0.89, 0.23, 0.23],
    [0.92, 0.56, 0.14],
    [0.52, 0.68, 0.2],
    [0.071, 0.55, 0.12],
    [0.812, 0.77, 0.13],
  ].map(([x, y, r], i) => {
    let o = star(g, 0, 0, 0, r, i === 4 ? "#5effed" : gold);
    o.rotation.z = i + 0.3;
    return { o, x, y };
  });
  return {
    g,
    layout(w, h, mobile) {
      let k = Math.min(w / 14, h / 8);
      left.scale.setScalar(0.29 * k);
      left.position.set(-w * 0.428, -h * 0.371, -0.16);
      right.scale.setScalar(0.32 * k);
      right.position.set(w * 0.461, -h * 0.343, -0.37);
      bridge.position.set(-w * 0.19, -h * 0.68, -0.6);
      bridge.scale.set(w * 0.118, h * 0.107, 1);
      bridge.rotation.z = -0.22;
      sparks.forEach(({ o, x, y }, i) => {
        if (mobile && i === 0) x = 0.083;
        o.position.set((x - 0.5) * w, (0.5 - y) * h, 0);
        o.scale.setScalar((mobile ? 0.09 : 0.16) * (1 + 0.3 * Math.cos(i)));
      });
    },
    tick(t) {
      sparks.forEach(({ o }, i) => (o.rotation.y = Math.sin(i + t) * 0.62));
    },
  };
}
function shadow(p, x, z, r) {
  ball(
    p,
    new T.MeshBasicMaterial({
      color: "#301268",
      transparent: true,
      opacity: 0.23,
    }),
    x,
    0.018,
    z,
    r,
    0.021,
    r * 0.77,
  );
}
function portal(p, x, z, color) {
  let g = group(p, x, 1.72, z);
  ring(g, blue, 0, 0, 0, 1.69, 0.265);
  ring(g, "!" + color, 0, 0, 0.19, 1.58, 0.114);
  ring(g, gold, 0, 0, 0.247, 1.78, 0.04);
  ball(
    g,
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.48 }),
    0,
    0,
    0,
    1.56,
    1.56,
    0.11,
  );
  for (let s of [-1, 1]) {
    cyl(g, gold, s * 1.52, -1.47, 0, 0.336, 0.53, 0.58);
    star(g, s * 1.61, 0, 0.34, 0.18);
  }
  star(g, 0, 1.75, 0.31, 0.376);
  shadow(p, x, z, 2);
  batch(g);
  return g;
}
function roomSet(g, id, obstacles) {
  let c = places[id].color;
  cyl(g, "#8061cc", 0, -0.17, 0, 10, 0.32);
  for (let i = -6; i <= 6; i++) {
    box(g, "#a993ef", i, 0, 0, 0.018, 0.012, 14);
    box(g, "#a993ef", 0, 0, i, 14, 0.012, 0.018);
  }
  for (let i = 0; i < 4; i++) {
    let side = group(g);
    side.rotation.y = (i * Math.PI) / 2;
    box(side, blue, 0, 0.52, -7, 14, 1, 0.4);
    box(side, "!" + c, 0, 1.07, -7, 14, 0.1, 0.5);
    box(side, blue, 0, 6.6, -7, 14, 1.4, 0.4);
    for (let x of [-6.9, -3.6, 3.6]) cyl(side, "#5432a8", x, 3, -7, 0.21, 6);
    for (let x of [-5, 5]) star(side, x, 4.7, -6.8, 0.4);
  }
  cyl(g, blue, 0, 7.4, 0, 10, 0.22);
  cyl(g, c, 0, 0.012, 0, 3.45, 0.02);
  ring(g, gold, 0, 0.04, 0, 3.29, 0.063).rotation.x = Math.PI / 2;
  if (id === 1) {
    box(g, "#301049", 0, 3.33, -6.63, 7.3, 4.26, 0.32);
    let tex = new T.TextureLoader().load("img/album-trampoline.webp");
    tex.colorSpace = T.SRGBColorSpace;
    tex.repeat.y = 0.55;
    tex.offset.y = 0.23;
    mesh(
      g,
      new T.PlaneGeometry(6.91, 3.9),
      new T.MeshBasicMaterial({ map: tex }),
      0,
      3.33,
      -6.45,
    );
    for (let x of [-3.6, -1.96, 1.96, 3.6])
      for (let z of [0, 2.1]) {
        box(g, "#652568", x, 0.36, z, 1.28, 0.72, 1.04);
        box(g, red, x, 0.96, z + 0.42, 1.31, 1.12, 0.34);
        box(g, pink, x, 0.74, z, 1.23, 0.22, 0.93);
        obstacles.push([x, z, 0.83]);
      }
    for (let s of [-1, 1])
      for (let i = 0; i < 6; i++)
        cyl(
          g,
          i % 2 ? red : "#b62061",
          s * (3.92 + 0.48 * i),
          3.35,
          -6.34,
          0.35,
          6.64,
        );
  } else if (id === 2) {
    for (let x of [-5, 0, 5]) {
      let z = x ? -1 : -5;
      obstacles.push([x, z, 1.15]);
      for (let y of [0.48, 4.52]) {
        cyl(g, blue, x, y, z, 1.13, 0.91);
        cyl(g, "!" + aqua, x, y + 0.31, z, 1.18, 0.107);
      }
      cyl(
        g,
        new T.MeshStandardMaterial({
          color: aqua,
          transparent: true,
          opacity: 0.26,
        }),
        x,
        2.5,
        z,
        1,
        3.4,
      );
      for (let i = 0; i < 9; i++)
        ball(
          g,
          "!#adfff2",
          x + 0.6 * Math.sin(i * 3),
          1.25 + i * 0.3,
          z + 0.42 * Math.cos(i),
          0.07 + i * 0.016,
        );
      mesh(g, new T.OctahedronGeometry(0.69), x ? gold : pink, x, 2.6, z);
    }
  } else {
    for (let s of [-1, 1]) {
      box(g, pink, s * 5, 0.67, 0, 1.74, 1.31, 4);
      box(g, "#ff91c4", s * 5.61, 1.42, 0, 0.58, 1.5, 4);
      for (let i = -1; i <= 1; i++) {
        ball(g, i ? gold : aqua, s * 5, 1.51, i * 1.18, 0.52);
        obstacles.push([s * 5, i * 1.33, 1.1]);
      }
    }
    for (let i = -1; i <= 1; i++) {
      let tex = new T.TextureLoader().load(
        "img/" + places[i + 1].picture + ".webp",
      );
      tex.colorSpace = T.SRGBColorSpace;
      mesh(
        g,
        new T.PlaneGeometry(2.04, 2.04),
        new T.MeshBasicMaterial({ map: tex }),
        i * 2.35,
        3.45,
        -6.55,
      );
    }
  }
}
export function build(parent, id) {
  let exit,
    g = group(parent),
    obstacles = [],
    targets = [],
    p = places[id];
  if (!id) {
    cyl(g, "#51bfab", 0, -0.39, 0, 12.21, 0.77);
    cyl(g, "#d58fbc", 0, 0, 0, 4.4, 0.012);
    ring(g, white, 0, 0.024, 0, 4.28, 0.08).rotation.x = Math.PI / 2;
    for (let i = 0; i < 24; i++) {
      let a = (i * Math.PI) / 12,
        x = Math.sin(a) * 11.88,
        z = Math.cos(a) * 11.88;
      ball(g, i % 2 ? pink : "#fc94f2", x, -0.55, z, 1.72, 0.84, 1.72);
      if (i % 3 === 1) {
        candy(g, x, 0, z, 1.36);
        obstacles.push([x, z, 0.22]);
      }
      for (let j = 0; j < 4; j++)
        ball(
          g,
          [white, pink, gold, blue][j],
          x * 0.84 + j * 0.18,
          0.12,
          z * 0.86 + 0.27 * Math.cos(i + j),
          0.151,
          0.25,
          0.16,
        );
    }
    island(g, 0, -0.74, -21, 1.46);
    island(g, -19, -1, -11, 1.32, false);
    island(g, 19, -1, -11, 1.3);
    rainbow(g, -10, -1, -15, 9);
    rainbow(g, 11, -1, -16, 9);
    gates.forEach(([x, z], i) => {
      let road = group(g);
      road.rotation.y = Math.atan2(-x, -z);
      for (let j = 0; j < 5; j++)
        box(
          road,
          [pink, gold, white, aqua, "#998aff"][j],
          (j - 2) * 0.41,
          0.006,
          -5.95,
          0.42,
          0.019,
          4.42,
        );
      portal(g, x, z, places[i + 1].color);
      targets.push({ x, z, name: places[i + 1].name, dest: i + 1, y: 3.98 });
    });
  } else {
    roomSet(g, id, obstacles);
    exit = portal(g, 0, 5.68, p.color);
    targets.push(
      { x: 0, z: 5.68, name: "Exit", dest: 0, y: 3.98 },
      {
        x: 0,
        z: -4.6,
        name: ["", "Watch episodes", "Rocket trails", "Photo album"][id],
        panel: ["", "cinema", "lab", "flock"][id],
        y: 2.26,
      },
    );
  }
  const x = id ? 3 : -3,
    z = id ? -2 : 0;
  obstacles.push([x, z, 0.64]);
  shadow(g, x, z, 0.88);
  targets.push({ x, z, name: p.who, panel: "talk", y: 3.21 });
  batch(g);
  let npc = sheep(g, p.style);
  npc.scale.setScalar(0.905);
  npc.position.set(x, 0.72, z);
  let prize;
  if (id) {
    prize = star(g, -3, -0.1, -3, 0.56);
    targets.push({ x: -3, z: -3, name: "Collect", panel: "collect", y: 2.25 });
  }
  return {
    g,
    exit,
    obstacles,
    targets,
    tick(t, player, collected) {
      npc.animate(t, true);
      npc.rotation.y = Math.atan2(player.x - x, player.z - z);
      if (prize) {
        prize.visible = !collected;
        prize.rotation.y = t * 1.8;
        prize.position.y = 1.21 + 0.19 * Math.sin(t * 3);
      }
    },
  };
}
