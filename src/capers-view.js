import { piece } from "./atelier.js?v=04dc00b1f09e";
import {
  T,
  group,
  mesh,
  ball,
  ring,
  star,
  cyl,
  box,
  batch,
  white,
  gold,
} from "./models.js?v=0f7d92e42103";
import { chapters } from "./capers.js?v=3b8a0a09c258";
import { ease } from "./motion.js?v=621b9916d678";
const candy = ["#ff74a1", "#4cf8d7", "#ffd286", "#bd84fa"];
function orchard(root, stage, goal) {
  const rand = (i) => 0.5 + 0.5 * Math.sin(i * 129.173 + 4);
  const set = group(root);
  for (let i = 0; i < 55; i++) {
    const x = i * 4 - 22,
      z = -13 - 25 * rand(i),
      h = 1 + 9 * rand(i + 61);
    ball(set, candy[(stage + i) % 4], x, -9, z, 5.5, h + 9, 4.9);
    if (i % 2 === 0) {
      cyl(set, white, x, h, z, 0.19, 7.8);
      ball(set, candy[(stage + i + 1) % 4], x, h + 4, z, 2.2, 2.2, 0.92);
      for (let j = 0; j < 3; j++)
        ring(
          set,
          "!#fff0c1",
          x,
          h + 4,
          z + 0.89 - 0.103 * j,
          0.39 + j * 0.55,
          0.125,
        );
    }
    for (let j = 0; j < 4; j++)
      ball(
        set,
        i % 2 ? white : "#ffddea",
        x + j,
        -5 + rand(i + j),
        -6 - j * 1.27,
        2.24,
        2.19,
        2,
      );
  }
  for (let i = 0; i < 36; i++) {
    const x = i * 5,
      y = 8 + 6 * rand(i);
    star(set, x, y, -10, 0.41 + rand(i) * 0.45, "!#fff4c0");
  }
  for (const s of [-1, 1]) {
    const keep = group(set, goal + s * 2, 0, -4);
    cyl(keep, white, 0, 3.5, 0, 1.34, 13);
    cyl(keep, "#fc4687", 0, 11.51, 0, 0.03, 3.2, 1.72);
    ball(keep, gold, 0, 13.2, 0, 0.28);
    for (let y = 1; y < 10; y += 2)
      box(keep, "#4f2d85", 0, y, 1.29, 0.49, 0.95, 0.1);
  }
  batch(set);
}
function build(root, s) {
  const level = chapters[s.stage];
  orchard(root, s.stage, s.goal);
  const blocks = s.pads.map(({ a, b, y, kind }, i) => {
    const g = group(root),
      mid = (a + b) / 2,
      w = b - a;
    box(g, "#572d72", mid, y - 1.6, 0, w, 2.9, 3.85);
    box(g, level.tint, mid, y - 0.39, 0, w, 0.7, 4.08);
    const color =
      kind === "crumble"
        ? "#ff6638"
        : kind === "spring"
          ? "#fff576"
          : kind === "ferry"
            ? "#63f8ff"
            : level.strip;
    box(g, color, mid, y - 0.09, 0, w, 0.19, 4.14);
    for (let k = a + 0.45; k < b; k += 0.85) {
      ball(
        g,
        level.tint,
        k,
        y - 0.61,
        1.97,
        0.45,
        0.26 + 0.36 * Math.abs(Math.sin(k)),
        0.23,
      );
      box(g, "#9f4874", k, y - 2, 1.934, 0.48, 0.48, 0.11).rotation.z = 0.785;
    }
    for (const z of [-1, 0, 1])
      if (kind === "spring") {
        for (let j = -1; j <= 1; j++)
          box(g, "!#f11952", mid + j * 0.92, y + 0.036, z, 0.46, 0.046, 0.64);
      }
    if (kind === "flag") {
      cyl(g, white, a + 0.85, y + 1.5, -0.88, 0.079, 3.2);
      box(g, "!#62fff3", a + 1.58, y + 2.55, -0.88, 1.45, 0.83, 0.09);
      star(g, a + 1.58, y + 2.55, -0.78, 0.336);
    }
    if (i === s.pads.length - 1) {
      for (let k = 0; k < 4; k++)
        ring(g, "!" + candy[k], s.goal, y + 1.7, -0.64, 1.71 + k * 0.16, 0.11);
      star(g, s.goal, y + 3.82, -0.6, 0.6);
    }
    batch(g);
    return g;
  });
  const coins = s.pickups.map((o) => {
    const g = group(root, o.x, o.y, 0);
    if (!piece(g, "OrbitStar", 0, 0, 0, 0.352, "metal"))
      star(g, 0, 0, 0, 0.35, "!#ffdd2e");
    ring(g, gold, 0, 0, 0, 0.402, 0.036);
    return g;
  });
  const bugs = s.bugs.map(() => {
    const g = group(root);
    if (piece(g, "Slidefin")) return g;
    ball(g, "#5e2a99", 0, 0, 0, 0.59, 0.48, 0.49);
    for (const side of [-1, 1]) {
      ball(g, "#fd548d", side * 0.41, -0.296, 0, 0.225, 0.149, 0.21);
      ball(g, white, side * 0.195, 0.08, 0.42, 0.154, 0.181, 0.105);
      ball(g, "#220747", side * 0.195, 0.08, 0.52, 0.064, 0.089, 0.036);
      ball(g, "#8337b6", side * 0.37, 0.38, 0, 0.14, 0.24, 0.14);
    }
    return g;
  });
  const shield = mesh(
    root,
    new T.SphereGeometry(1.13, 18, 12),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.27,
      color: "#34ffef",
      depthWrite: false,
    }),
  );
  return { blocks, coins, bugs, shield };
}
export function capersView(scene, camera, walker) {
  const root = group(scene),
    levels = [];
  let viewY = null;
  root.visible = false;
  return {
    toggle(run) {
      root.visible = !!run;
      viewY = null;
      if (!run) return;
      if (!levels[run.stage]) {
        const stage = group(root);
        levels[run.stage] = { stage, ...build(stage, run) };
      }
      levels.forEach((v, i) => (v.stage.visible = i === run.stage));
    },
    draw(s, player, dt, t) {
      const { blocks, coins, bugs, shield } = levels[s.stage];
      blocks.forEach((g, i) => {
        const p = s.pads[i];
        g.position.set(
          p.dx,
          p.fall >= 2 ? Math.sin(s.time * 43) * 0.068 : 0,
          0,
        );
        g.visible =
          !(p.fall > 0 && p.fall < 2) && Math.abs(s.x - (p.a + p.b) / 2) < 32;
      });
      coins.forEach((g, i) => {
        const o = s.pickups[i];
        g.visible = !o.got && Math.abs(o.x - s.x) < 23;
        g.position.x = o.x + s.pads[o.pad].dx;
        g.rotation.y = 0.78 * Math.sin(t * 4 + i);
        g.position.y = o.y + 0.088 * Math.sin(i + t * 2);
      });
      bugs.forEach((g, i) => {
        const b = s.bugs[i];
        g.visible = !b.dead && blocks[b.pad].visible;
        g.position.set(b.x, b.y, 0);
        g.rotation.z = 0.116 * Math.sin(t * 7);
      });
      walker.position.set(s.x, s.y, 0);
      shield.visible = !!s.shield || s.inv > 0;
      shield.material.opacity = s.shield
        ? 0.27
        : 0.16 + 0.12 * Math.sin(s.time * 12);
      shield.position.set(s.x, s.y + 0.74, 0);
      player.position.y = 0.6;
      player.rotation.set(0, s.face * 1.13, -s.vx * 0.019);
      if (s.flame) player.fly(t, 1.54, 0, 1);
      else player.animate(t, s.floor < 0, s.floor >= 0 ? s.steps : 1.21);
      const aspect = camera.aspect;
      const d = aspect < 0.85 ? 14.4 : 12.95;
      const center = s.x + (aspect < 0.85 ? 1.64 : 3.37);
      const h = 2.77 + Math.max(0, s.y) * 0.71;
      viewY = viewY === null ? h : ease(viewY, h, 6, dt);
      camera.position.set(center, viewY + 3.73, d);
      camera.lookAt(center, viewY, 0);
      camera.fov = Math.max(
        48,
        (2 * Math.atan(5.5 / (aspect * d)) * 180) / Math.PI,
      );
      camera.updateProjectionMatrix();
    },
  };
}
