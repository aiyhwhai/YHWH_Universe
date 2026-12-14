import {
  group,
  ball,
  cyl,
  box,
  ring,
  star,
  batch,
  white,
  gold,
} from "./models.js";
import { venues } from "./rules.js";
import { court } from "./court.js";
import { track } from "./circuit.js";
export function districts(scene, root, targets, obstacles) {
  const field = court(scene),
    circuit = track(scene);
  const plaza = group(root);
  venues.forEach(({ x, z, name, r }, i) => {
    const s = Math.sign(x);
    cyl(plaza, i ? "#ff8cbe" : "#81f1dc", x, -0.23, z, r + 0.49, 0.47);
    cyl(plaza, "#4832aa", x, -2.81, z, r + 0.4, 4.87, r * 0.68);
    for (let j = 0; j < 5; j++)
      box(
        plaza,
        ["#ff3183", "#ffbb43", "#ffef91", "#5ff7ef", "#aa7bee"][j],
        s * 31.12,
        -0.18,
        z + (j - 2) * 0.82,
        9.96,
        0.38,
        0.84,
      );
    for (const side of [-1, 1])
      for (let n = 0; n < 4; n++) {
        const a = s * (28 + n * 2);
        cyl(plaza, "#553188", a, 0.31, z + side * 2, 0.062, 0.61);
        ball(plaza, "!#fff0c1", a, 0.72, z + side * 2, 0.156);
      }
    const tx = i ? x + 13 : x,
      tz = z + (i ? -1.98 : 7.8);
    targets.push({ x: tx, z: tz, name, panel: i ? "grid" : "serve", y: 3.26 });
  });
  for (let i = -4; i <= 4; i++) obstacles.push([-48 + i, 2, 0.37]);
  for (let x of [-56, -40])
    for (let j = -6; j <= 6; j++) obstacles.push([x, 2 + j, 1.27]);
  obstacles.push([53, 2, 6.65]);
  for (const s of [-1, 1]) {
    const shop = group(plaza, s * 23, 0, 21.32);
    const color = s < 0 ? "#ff3284" : "#14c8d6";
    box(shop, "#563495", 0, 1.51, 0, 4.62, 3.04, 2.52);
    box(shop, "#251359", 0, 1.53, 1.26, 3.95, 1.92, 0.1);
    box(shop, color, 0, 0.68, 1.5, 4.29, 0.94, 0.71);
    box(shop, white, 0, 1.13, 1.5, 4.42, 0.12, 0.8);
    for (let i = -4; i <= 4; i++) {
      const c = i % 2 ? white : color;
      box(shop, c, i * 0.56, 2.74, 1.57, 0.562, 0.24, 1.61).rotation.x = 0.29;
      ball(shop, c, i * 0.56, 2.46, 2.31, 0.284, 0.31, 0.169);
    }
    for (let i = -1; i <= 1; i++) {
      cyl(
        shop,
        [gold, "#ed377e", "#35ffef"][i + 1],
        i,
        1.52,
        1.42,
        0.243,
        0.64,
      );
      ball(shop, white, i, 1.86, 1.42, 0.256, 0.11, 0.256);
    }
    ring(shop, gold, 0, 3.68, 0, 0.95, 0.126);
    star(shop, 0, 3.68, 0, 0.697);
    targets.push({
      x: s * 23,
      z: 24,
      y: 4.81,
      name: s < 0 ? "Candy Store" : "Workshop",
      panel: s < 0 ? "shop" : "craft",
    });
    for (let j = -2; j <= 2; j++) obstacles.push([s * 23 + j, 21.5, 1.4]);
  }
  batch(plaza);
  const eggs = [
    [-26, -26],
    [4, -23],
    [26, -26],
    [-25, 28],
    [3, 27],
    [26, 27],
    [-50, -9],
    [54, 19],
  ].map(([x, z], i) => {
    const g = group(root, x, 0.81, z);
    ball(g, i % 2 ? "#ff5db0" : "#36fff3", 0, 0, 0, 0.39, 0.57, 0.39);
    ring(g, gold, 0, 0, 0, 0.388, 0.052).rotation.x = Math.PI / 2;
    star(g, 0, 0.02, 0.395, 0.127);
    return g;
  });
  function display(mode) {
    const match = mode === "tennis",
      race = mode === "circuit";
    field.root.position.set(...(match ? [0, 30, 0] : [-48, 0, 2]));
    circuit.root.position.set(...(race ? [0, 30, 0] : [53, 0, 2]));
    field.root.visible = match;
    circuit.root.visible = race;
  }
  function tick(p, t, done, collect, discover) {
    field.root.visible = Math.hypot(p.x + 48, p.z - 2) < 43;
    circuit.root.visible = Math.hypot(p.x - 53, p.z - 2) < 48;
    if (circuit.root.visible) circuit.draw(null, t);
    if (field.root.visible)
      field.draw(
        {
          x: 0,
          cpu: Math.sin(t) * 2,
          ball: { x: -1, y: 1, z: 5.8 },
          arm: 0,
          other: 0,
        },
        null,
        t,
      );
    eggs.forEach((g, i) => {
      const d = Math.hypot(p.x - g.position.x, p.z - g.position.z);
      g.visible = !done.has("egg" + i) && d < 17;
      if (!g.visible) return;
      g.rotation.y = t;
      g.position.y = 0.79 + 0.108 * Math.sin(t * 3 + i);
      if (collect && d < 1.31 && p.y < 1.8) discover(i);
    });
  }
  return { field, circuit, display, tick };
}
