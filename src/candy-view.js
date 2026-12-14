import {
  T,
  group,
  mesh,
  ball,
  ring,
  star,
  box,
  batch,
} from "./models.js?v=42c856f75c9a";
import { gifts } from "./candy-race.js?v=5be859d29b35";
import { anchor } from "./speedway.js?v=e47d9c31d322";
import { frameAt, length } from "./aurora.js?v=f1230d8a272c";
export function candyView(root) {
  const boxes = gifts.map(([d, x]) => {
    const g = anchor(root, d, x, 1.56);
    const gift = group(g);
    const jewel = mesh(gift, new T.OctahedronGeometry(1.02), "#ff7d13");
    jewel.rotation.x = 0.33;
    for (let i = 0; i < 4; i++) {
      const a = group(gift);
      a.rotation.y = (i * Math.PI) / 2;
      star(a, 0, 0, 0.68, 0.452, "!#fffbd3");
    }
    ring(g, "!#fe60ff", 0, 0, 0, 1.11, 0.075);
    ring(g, "!#ffe344", 0, 0, 0, 1.29, 0.043);
    box(g, "!#ff71ff", 0, -1.37, 0, 4, 0.069, 1.2);
    batch(gift);
    return { d, g, gift };
  });
  const pool = [];
  function prop() {
    const item = group(root);
    const candy = group(item);
    ball(candy, "!#fc629a", 0, 0, 0, 0.61);
    for (const sign of [-1, 1])
      ball(candy, "!#fef24f", sign * 0.77, 0, 0, 0.43, 0.33, 0.32);
    for (let i = 0; i < 3; i++)
      ring(candy, "!#fff9df", (i - 1) * 0.25, 0, 0, 0.59, 0.056).rotation.y =
        Math.PI / 2;
    const ice = group(item);
    for (let i = 0; i < 4; i++)
      ball(
        ice,
        i % 2 ? "!#7bfff5" : "!#6a99ff",
        (i - 1.5) * 0.87,
        0,
        0,
        0.74,
        0.18,
        1.3,
      );
    const nova = group(item);
    ring(nova, "!#ff96e4", 0, 0, 0, 2.4, 0.15).scale.x = 1.94;
    ring(nova, "!#ffe25f", 0, 0, 0.2, 2.16, 0.11).scale.x = 1.92;
    for (let i = -3; i <= 3; i++)
      star(nova, i * 1.14, 1.3 - 0.1 * i * i, 0, 0.34, "!#fff26a");
    batch(nova);
    return { item, candy, ice, nova };
  }
  const shells = Array.from({ length: 5 }, () =>
    ball(
      root,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        wireframe: true,
        color: 0x61fffe,
      }),
      0,
      0,
      0,
      1.72,
    ),
  );
  return (r, t) => {
    for (const { d, g, gift } of boxes) {
      const gap = (d - r.distance + length * 2) % length;
      g.visible = gap < 167;
      if (g.visible) {
        gift.rotation.y = t * 3;
        gift.position.y = 0.12 * Math.sin(d + t * 4);
      }
    }
    while (pool.length < r.treats.length) pool.push(prop());
    pool.forEach(({ item, ice, candy, nova }, i) => {
      const c = r.treats[i];
      item.visible = !!c;
      if (!c) return;
      const a = frameAt(c.distance);
      nova.visible = c.type === "Nova";
      ice.visible = !c.target && !nova.visible;
      candy.visible = !!c.target;
      item.position
        .copy(a.p)
        .addScaledVector(a.right, c.lane)
        .addScaledVector(
          a.up,
          c.target
            ? 1.66 + Math.sin(Math.min(1, c.age / 0.83) * Math.PI) * 2.12
            : 0.25,
        );
      item.up.copy(a.up);
      item.lookAt(item.position.clone().add(a.f));
      candy.rotation.z = t * 6;
    });
    shells.forEach((g, i) => {
      const p = i ? r.rivals[i - 1] : r;
      g.visible = !!(p.guard || p.sticky);
      if (!g.visible) return;
      const a = frameAt(p.distance);
      g.position
        .copy(a.p)
        .addScaledVector(a.right, p.lane)
        .addScaledVector(a.up, 1.48 + Math.sin(Math.PI * p.air) * 3.24);
      g.material.color.set(p.guard ? "#53feff" : "#ff4a99");
      g.rotation.y = t;
    });
  };
}
