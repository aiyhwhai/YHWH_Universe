import {
  T,
  mesh,
  group,
  ball,
  cyl,
  ring,
  star,
  box,
  batch,
} from "./models.js?v=bf818d05c6b1";
import { plant } from "./festival-islands.js?v=55d117c2b026";
import { lineAt } from "./festival.js?v=24e2eb3bf0ba";
// Rendering uses distance along the course. Keeping the rider near the origin
// lets the same strip of vertices be re-used for a run of any length.
const bend = (d, surf) =>
  Math.sin(d * 0.022) * (surf ? 4 : 9) + Math.sin(d * 0.053) * 1.6;
function sheet(root, surf) {
  const nx = 48,
    nz = 80,
    geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(
    new Float32Array((nx + 1) * (nz + 1) * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Float32Array(pos.array.length), 3);
  const indices = [],
    c = new T.Color(),
    light = new T.Color(surf ? "#41ffdf" : "#ffffff"),
    deep = new T.Color(surf ? "#0072bd" : "#79b3f9");
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i;
      if (i < nx && j < nz)
        indices.push(k, k + 1, k + nx + 1, k + nx + 1, k + 1, k + nx + 2);
      const x = (i - nx / 2) * 0.63;
      c.copy(deep).lerp(
        light,
        surf
          ? 0.29 + 0.26 * Math.sin(x * 0.7) + 0.23 * Math.cos(j * 2.7)
          : Math.abs(x) > 7.8
            ? 0.29
            : 0.61 + 0.08 * Math.sin(i * 1.35),
      );
      if (surf && i < 6) c.set(i % 2 ? "#98fff5" : "#e7ffff");
      colors.setXYZ(k, c.r, c.g, c.b);
    }
  geometry.setAttribute("position", pos);
  geometry.setAttribute("color", colors);
  geometry.setIndex(indices);
  const m = mesh(
    root,
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: surf ? 0.23 : 0.91,
    }),
  );
  m.frustumCulled = false;
  return function (s, level) {
    const current = bend(s.d, surf);
    for (let j = 0; j <= nz; j++) {
      const a = j * 1.65 - 17,
        d = a + s.d,
        off = bend(d, surf) - current;
      for (let i = 0; i <= nx; i++) {
        const x = (i - nx / 2) * 0.63;
        const lip = surf ? Math.max(0, -x - 10.1) : 0;
        pos.setXYZ(
          j * (nx + 1) + i,
          off + x + lip * lip * 0.35,
          level(x, a),
          -a,
        );
      }
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}
function marker(root, surf) {
  const groupRoot = group(root),
    ok = group(groupRoot),
    risk = group(groupRoot);
  let prize;
  if (surf) {
    ring(ok, "!#fcffad", 0, 1.31, 0, 1.2, 0.12);
    ring(ok, "#ff9840", 0, 1.31, 0, 1.31, 0.07);
    ball(ok, "#ffdd8d", 0, 1.21, 0, 0.58);
    ball(ok, "!#fffafa", -0.16, 1.45, 0.47, 0.15);
    for (let i = -2; i <= 2; i++) {
      const c = cyl(
        risk,
        i % 2 ? "#ae2462" : "#ff4b57",
        i * 0.73,
        0.2,
        0,
        0.15,
        1.5,
        0.54,
      );
      c.rotation.z = i * 0.18;
    }
  } else {
    for (let k of [-1, 1]) {
      cyl(ok, "#242b97", 2.08 * k, 1.86, 0, 0.093, 4.7);
      box(ok, "#0075ef", 2.1 * k, 2.52, 0, 0.74, 2.65, 0.16);
      for (let i = 0; i < 2; i++)
        box(
          ok,
          "!#e9ffff",
          2.1 * k,
          2.49 - i * 0.83,
          0.1,
          0.68,
          0.26,
          0.05,
        ).rotation.z = k * -0.4;
      ball(ok, "!#77ffff", 2.08 * k, 4.16, 0, 0.18);
    }
    prize = star(ok, 0, 1.22, 0, 0.56);
    box(risk, "#f1175b", 0, 0.37, 0, 4, 0.83, 0.38);
    for (let j = -2; j <= 2; j++)
      box(risk, "!#fffdea", j * 0.74, 0.38, 0.2, 0.25, 0.79, 0.04).rotation.z =
        -0.41;
  }
  for (const k of [-1, 1])
    box(risk, "!#ffee83", k * 0.38, 1.51, 0, 1, 0.24, 0.13).rotation.z =
      -k * 0.62;
  batch(ok);
  batch(risk);
  return { root: groupRoot, ok, risk, prize };
}
function rideBoard(root, surf) {
  const deck = group(root);
  const hull = group(deck);
  const shape = new T.Shape();
  shape.moveTo(-0.43, -0.86);
  shape.quadraticCurveTo(-0.54, 0.58, -0.36, 1.03);
  shape.quadraticCurveTo(0, surf ? 2.16 : 1.55, 0.36, 1.03);
  shape.quadraticCurveTo(0.54, 0.58, 0.43, -0.86);
  shape.bezierCurveTo(0.42, -1.45, -0.42, -1.45, -0.43, -0.86);
  mesh(
    hull,
    new T.ExtrudeGeometry(shape, {
      depth: 0.084,
      bevelSegments: 2,
      bevelThickness: 0.05,
      bevelSize: 0.048,
    }),
    surf ? "#faff91" : "#361479",
  ).rotation.x = -Math.PI / 2;
  for (let j = -1; j < 2; j++)
    box(
      hull,
      j ? "#ff278d" : "#22dff4",
      j * 0.24,
      0.134,
      0,
      0.146,
      0.022,
      2.18,
    );
  for (const z of [-0.5, 0.47])
    box(hull, "#2b2451", 0, 0.163, z, 0.72, 0.059, 0.28);
  const upgrade = group(hull);
  for (let k of [-1, 1])
    box(upgrade, "!#83ffff", k * 0.45, 0.112, 0, 0.066, 0.06, 1.9);
  star(upgrade, 0, 0.164, 0.94, 0.21).rotation.x = -Math.PI / 2;
  // Higher ranks light up another stripe along the board.
  const decals = [-1, 0, 1].map((j) =>
    box(
      hull,
      j ? "!#ffe65c" : "!#fffaff",
      0,
      0.154,
      0.72 + j * 0.154,
      0.73,
      0.018,
      0.058,
    ),
  );
  return { deck, upgrade, decals };
}
export function boardwalk(root, surf) {
  const drawSheet = sheet(root, surf),
    side = group(root);
  const { deck, upgrade, decals } = rideBoard(root, surf);
  const shade = ball(
    root,
    new T.MeshBasicMaterial({
      color: surf ? "#24498e" : "#3859ad",
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    0,
    0,
    0,
    0.74,
    0.028,
    1.3,
  );
  const finish = group(root);
  for (const k of [-1, 1]) {
    cyl(finish, "#473776", k * 7.36, 3.8, 0, 0.17, 8.5);
    star(finish, k * 7.36, 8.03, 0, 0.69);
  }
  for (let j = 0; j < 20; j++)
    for (let row = 0; row < 2; row++)
      box(
        finish,
        (j + row) % 2 ? "#39266d" : "!#fff5fb",
        (j - 9.5) * 0.735,
        6.42 + 0.735 * row,
        0,
        0.736,
        0.736,
        0.19,
      );
  batch(finish);
  const spray = Array.from({ length: 24 }, () =>
    ball(root, "!#f3ffff", 0, 0, 0, 0.073),
  );
  const marks = Array.from({ length: 6 }, () => marker(root, surf));
  const path = Array.from({ length: 52 }, (_, i) =>
    box(
      root,
      surf ? "!#7bffb5" : i % 2 ? "#357de7" : "#ff318b",
      0,
      0,
      0,
      surf ? 0.27 : 0.16,
      0.085,
      surf ? 0.93 : 3.74,
    ),
  );
  const rows = Array.from({ length: 9 }, (_, i) => {
    const p = group(root);
    for (let k of [-1, 1]) {
      const bank = group(
        p,
        k * (surf ? 17 + (i % 3) : 10.7 + Math.sin(i)),
        surf ? -0.87 : 0,
        0,
      );
      if (surf) {
        if (k < 0 || i % 2) continue;
        ball(bank, "#f9be70", 0, -0.45, 0, 5.6, 1.9, 5.5);
        ball(bank, "#47cd77", 0, 0.63, 0, 3.8, 1.2, 3.7);
      }
      plant(bank, surf ? "surf" : "snow", i, 1.16 + (i % 3) * 0.28).rotation.y =
        i;
      if (!surf) ball(bank, "#c8dfff", k * 3, 0, -0.8, 4.2, 1.36, 5.2);
    }
    batch(p);
    return p;
  });
  for (let i = 0; i < 22; i++) {
    const x = (i % 2 ? 1 : -1) * (9 + i * 3.1),
      h = 14 + Math.abs(13 * Math.sin(32 * i));
    const ridge = group(side, x, -11, -81 - 12 * Math.sin(i * 27));
    if (surf) {
      ball(ridge, "#3364a0", 0, -2.25, 0, 13, h * 0.53, 10);
      ball(ridge, "#138e8c", 0, 0, 0, 9, h * 0.51, 9);
    } else {
      cyl(ridge, "#7662c4", 0, 0, 0, 0.02, h * 2, 22);
      cyl(ridge, "#fafaff", 0, h * 0.66, 0, 0.02, h * 0.77, 8.35);
    }
  }
  batch(side);
  const flakes = new Float32Array(3 * 480);
  for (let i = 0; i < flakes.length; i += 3) {
    flakes[i] = Math.sin(i * 13.127) * 15;
    flakes[i + 1] = Math.cos(i * 107.15) * 12 + 8;
    flakes[i + 2] = Math.sin(i * 45.9) * 35 - 28;
  }
  const particles = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(flakes, 3),
    ),
    new T.PointsMaterial({ color: "#ffffff", size: 0.089 }),
  );
  root.add(particles);
  particles.visible = !surf;
  return (s, walker, player, camera, t, still) => {
    const bonus = surf ? s.skills.Balance : s.skills.Carve;
    upgrade.visible = !!bonus;
    decals.forEach((g, i) => (g.visible = bonus > i + 1));
    const offset = (a) => bend(s.d + a, surf) - bend(s.d, surf);
    function level(x, a) {
      const d = s.d + a;
      if (!surf)
        return (
          -0.119 * a +
          0.46 * Math.sin(d * 0.11) +
          Math.max(0, Math.abs(x) - 6.5) ** 2 * 0.087
        );
      const curl = Math.max(0, -x - 5.3);
      return (
        0.1 * Math.cos(d * 0.8 - x) +
        0.41 * Math.sin(x * 0.51 + d * 0.088) +
        0.22 * Math.sin(d * 0.13 + t * 2) +
        curl * curl * (0.09 + 0.016 * Math.sin(d * 0.13)) +
        Math.sin(x * 0.25 - t * 1.65) * 0.25
      );
    }
    drawSheet(s, level);
    const remaining = s.end - s.d;
    finish.visible = remaining < 96;
    if (finish.visible)
      finish.position.set(offset(remaining), level(0, remaining), -remaining);
    for (let i = 0; i < marks.length; i++) {
      // Keep a gate behind the rider until it leaves the camera.
      const m = marks[i],
        l = s.lines[s.next + i - 1];
      m.root.visible = !!l;
      if (!l) continue;
      const a = l.d - s.d;
      if (a < -5 || a > 101) {
        m.root.visible = false;
        continue;
      }
      m.root.position.set(l.lane + offset(a), level(l.lane, a), -a);
      m.risk.visible = l.hazard;
      m.ok.visible = (!l.hazard || !surf) && (!l.hit || !surf);
      if (m.prize) m.prize.visible = !l.hit;
      if (l.hazard && surf) m.risk.position.y = 0.16;
    }
    path.forEach((g, i) => {
      const gap = surf ? 1.52 : 3.76;
      const a = ((surf ? i : Math.floor(i / 2)) + 1) * gap - (s.d % gap);
      const lane = surf
        ? lineAt("surf", s.d + a, s.stage)
        : (i % 2 ? 1 : -1) * 7.44;
      const next = surf ? lineAt("surf", s.d + a + 0.5, s.stage) : lane;
      g.position.set(lane + offset(a), level(lane, a) + 0.074, -a);
      g.rotation.set(
        Math.atan((level(next, a + 0.5) - level(lane, a)) * 2),
        -Math.atan((offset(a + 0.5) - offset(a) + next - lane) * 2),
        0,
      );
    });
    rows.forEach((p, i) => {
      const a = ((i * 11 + 9999 - s.d) % 99) - 9;
      p.position.set(offset(a), surf ? 0 : level(6, a), -a);
    });
    const floor = level(s.x, 0),
      yaw = -(offset(1) * 0.7 + s.vx * 0.043);
    shade.position.set(s.x, floor + 0.062, 0);
    shade.rotation.x = Math.atan(level(s.x, 1) - level(s.x, 0));
    shade.rotation.z = Math.atan(level(s.x + 0.5, 0) - level(s.x - 0.5, 0));
    shade.material.opacity = 0.36 / (1 + s.y);
    deck.position.set(s.x, floor + s.y + 0.105, 0);
    deck.rotation.set(
      s.spin ? Math.sin(s.spin * Math.PI * 2) * 0.38 : 0,
      yaw + (still ? 0 : s.spin * Math.PI * 2),
      -s.vx * 0.035,
    );
    walker.position.copy(deck.position);
    walker.position.y += 0.19;
    player.rotation.set(-0.09, 2.1 + deck.rotation.y, -s.vx * 0.032);
    player.position.y = s.tuck ? 0.44 : 0.57;
    player.animate(t, s.y > 0, 0);
    player.scale.setScalar(0.7);
    spray.forEach((p, i) => {
      const phase = (t * 2.3 + i / 24) % 1;
      p.visible = !still && s.y < 0.24 && s.speed > 1;
      p.position.set(
        s.x +
          (i % 2 ? 1 : -1) * (0.4 + phase * (0.95 + 0.58 * Math.sin(i * 13))),
        floor + 0.2 + phase * (1 - phase) * 3,
        0.6 + phase * 2.9,
      );
      p.scale.setScalar((1 - phase) * 0.153);
    });
    particles.position.y = still ? 0 : Math.sin(t * 0.65) * 2;
    const tight = camera.aspect < 0.88;
    const distance = tight ? 9.5 : 7;
    camera.position.set(
      s.x * (tight ? 0.9 : 0.7) - offset(3) * 0.27,
      5.36 + floor * 0.43 + s.y * 0.33,
      distance,
    );
    camera.lookAt(s.x * 0.66 + offset(9) * 0.32, surf ? 0.84 : 0.13, -6.7);
    if (!still) camera.rotateZ(-s.vx * 0.004);
  };
}
