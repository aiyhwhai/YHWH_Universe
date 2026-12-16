import { piece } from "./atelier.js?v=04dc00b1f09e";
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
} from "./models.js?v=0f7d92e42103";
import { barrel } from "./freestyle.js?v=eef320b34891";
import {
  breakers,
  horizon,
  waterHeight,
  parkProps,
} from "./breakers.js?v=0738d0ba3eb6";
import { plant } from "./festival-islands.js?v=2c626d23d138";
import { lineAt } from "./festival.js?v=853baad2ba69";
// Rendering uses distance along the course. Keeping the rider near the origin
// lets the same strip of vertices be re-used for a run of any length.
const bend = (d, surf) =>
  Math.sin(d * 0.022) * (surf ? 4 : 9) + Math.sin(d * 0.053) * 1.6;
function snowSheet(root) {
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
    light = new T.Color("#ffffff"),
    deep = new T.Color("#79b3f9");
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i;
      if (i < nx && j < nz)
        indices.push(k, k + 1, k + nx + 1, k + nx + 1, k + 1, k + nx + 2);
      const x = (i - nx / 2) * 0.63;
      c.copy(deep).lerp(
        light,
        Math.abs(x) > 7.8 ? 0.29 : 0.61 + 0.08 * Math.sin(i * 1.35),
      );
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
      roughness: 0.91,
    }),
  );
  m.frustumCulled = false;
  return function (s, level) {
    const current = bend(s.d, false);
    for (let j = 0; j <= nz; j++) {
      const a = j * 1.65 - 17,
        d = a + s.d,
        off = bend(d, false) - current;
      for (let i = 0; i <= nx; i++) {
        const x = (i - nx / 2) * 0.63;
        pos.setXYZ(j * (nx + 1) + i, off + x, level(x, a), -a);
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
    for (const side of [-1, 1]) piece(ok, "CoralBuoy", side * 1.39, 0, 0, 0.79);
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
      if (!piece(ok, "CometPin", k * 2.08, 4.14, 0, 0.337))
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
  if (!piece(hull, surf ? "PearlLongboard" : "FrostCarver")) {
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
  }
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
  const drawSheet = surf ? null : snowSheet(root),
    wave = surf ? breakers(root) : null,
    park = surf ? null : parkProps(root),
    sky = horizon(root, surf),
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
  const spray = new T.InstancedMesh(
      new T.SphereGeometry(1, 6, 4),
      new T.MeshBasicMaterial(),
      24,
    ),
    puff = new T.Matrix4();
  spray.frustumCulled = false;
  root.add(spray);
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
  // Surf lip line: coral dashes along the crest where a pop gets the most air.
  const lipLine = surf
    ? Array.from({ length: 22 }, () =>
        box(root, "!#ff8d6b", 0, 0, 0, 0.16, 0.06, 0.62),
      )
    : [];
  const lipPaint = lipLine[0]?.material.clone();
  for (const d of lipLine) d.material = lipPaint;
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
      if (!surf) {
        ball(bank, "#c8dfff", k * 3, 0, -0.8, 4.2, 1.36, 5.2);
        // Snow gathers on the tips of individual branches.
        const tree = group(bank);
        tree.scale.setScalar(1.16 + (i % 3) * 0.28);
        for (let l = 0; l < 3; l++)
          for (let j = 0; j < 7; j++) {
            const a = (j * 6.283) / 7 + l * 0.83 + i,
              reach = 1.04 - l * 0.23;
            const branch = group(
              tree,
              Math.sin(a) * reach,
              0.94 + l * 1.05,
              Math.cos(a) * reach,
            );
            branch.rotation.y = a;
            ball(
              branch,
              l % 2 ? "#246293" : "#147687",
              0,
              0,
              0,
              0.47,
              0.29,
              0.61,
            ).rotation.x = 0.29;
            ball(
              branch,
              "#f9fcff",
              0,
              0.24,
              0.084,
              0.44,
              0.26,
              0.56,
            ).rotation.x = 0.25;
            if (i % 3 === 0 && j % 2)
              ball(
                branch,
                j % 3 ? "!#ffcb36" : "!#ff4994",
                0,
                -0.17,
                0.54,
                0.127,
              );
          }
        if (i % 3 === 0) star(tree, 0, 5.08, 0, 0.41);
      }
    }
    batch(p);
    return p;
  });
  for (let i = 0; i < 22; i++) {
    const x = (i % 2 ? 1 : -1) * (16 + i * 3.1),
      h = 14 + Math.abs(13 * Math.sin(32 * i));
    const ridge = group(side, x, -11, -81 - 12 * Math.sin(i * 27));
    if (surf) {
      ball(ridge, "#3364a0", 0, -2.25, 0, 13, h * 0.53, 10);
      ball(ridge, "#138e8c", 0, 0, 0, 9, h * 0.51, 9);
    } else {
      cyl(
        ridge,
        i % 3 ? "#7067b3" : "#9381c6",
        0,
        0,
        0,
        0.03,
        h * 1.6,
        17,
      ).rotation.z = Math.sin(i) * 0.1;
      cyl(ridge, "#fff6ff", 0, h * 0.54, 0, 0.02, h * 0.548, 5.97).rotation.z =
        Math.sin(i) * 0.1;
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
  const local = new T.Quaternion(),
    stance = new T.Euler(),
    pivot = new T.Vector3(),
    cam = new T.Vector3();
  let prev = null,
    last = 0;
  return (s, walker, player, camera, t, still) => {
    sky(s.stage, t);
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
      return waterHeight(x, d, lineAt("surf", d, s.stage), t);
    }
    if (surf) wave(s, t, offset);
    else {
      drawSheet(s, level);
      park(s, level, offset);
    }
    const remaining = s.end - s.d;
    finish.visible = remaining < 96;
    if (finish.visible)
      finish.position.set(offset(remaining), level(0, remaining), -remaining);
    for (let i = 0; i < marks.length; i++) {
      // Retire a crossed gate before it blocks the chase camera.
      const m = marks[i],
        l = s.lines[s.next + i - 1];
      m.root.visible = !!l;
      if (!l) continue;
      const a = l.d - s.d;
      if (a < -0.45 || a > 101) {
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
    if (surf) {
      const ready = s.x - lineAt("surf", s.d, s.stage) <= -1.8 && !s.y;
      lipPaint.color.set(ready ? "#ffe36b" : "#ff8d6b");
      lipLine.forEach((g, i) => {
        const a = (i + 1) * 2.4 - (s.d % 2.4);
        const x = lineAt("surf", s.d + a, s.stage) - 1.95;
        g.position.set(x + offset(a), level(x, a) + 0.09, -a);
        g.rotation.y = -Math.atan(offset(a + 0.5) - offset(a));
      });
    }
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
    let lift = 0;
    if (s.rail) {
      const r = s.rail,
        a = r.d - s.d,
        b = r.end - s.d,
        f = -a / (b - a);
      lift = 1.09 + (1 - f) * level(r.x, a) + f * level(r.to, b) - floor;
    } else if (!surf && !s.y)
      for (const r of s.ramps) {
        const gap = r.d - s.d;
        if (gap > 0 && gap < 5 && Math.abs(s.x - r.x) < 1.9)
          lift = 1.13 * (1 - gap / 5);
      }
    const spin = still ? 0 : s.spin * s.rotDir * Math.PI * 2;
    const bank = surf
      ? Math.atan((level(s.x + 0.12, 0) - level(s.x - 0.12, 0)) / 0.24)
      : 0;
    // On a rail the rider visibly tips with the balance needle.
    const lean =
      -s.vx * 0.028 +
      bank * (s.y > 0 ? 0.16 : 0.86) +
      (s.rail ? (s.tilt || 0) * 0.42 : 0);
    const side = still
      ? 0
      : s.rail
        ? s.railMove === "Bluntslide" || s.railMove === "Noseblunt"
          ? 1.86 * s.stance
          : s.railMove === "50-50"
            ? 0
            : s.railMove === "Lipslide"
              ? -1.11
              : 1.38 * s.stance * Math.cos((Math.PI * s.shiftTime) / 0.271)
        : s.cutOff
          ? -1.57 * Math.sin((s.cutOff * Math.PI) / 0.54)
          : s.cut
            ? Math.sin(s.cut * 6.98) *
              (s.roundhouse ? 2.71 : 0.87) *
              s.carveSign
            : 0;
    const railLean =
      !still && s.rail
        ? s.railMove === "Noseblunt"
          ? -0.46
          : s.railMove === "Bluntslide"
            ? 0.46
            : s.railMove === "Nosepress"
              ? -0.287
              : s.railMove === "Tailpress"
                ? 0.287
                : 0
        : 0;
    const tuck = s.tuck || s.hand || s.tube > 0;
    const crouch = (tuck ? 0.43 : 0.57) - s.drop * 0.48;
    const takeOff =
      s.airName === "Kicker air" || s.airName === "Rail air"
        ? Math.max(0, 1 - s.air * 1.6) * 1.13
        : 0;
    const height = floor + s.y + 0.11 + lift + takeOff;
    const pitch = s.y
      ? Math.min(0.48, s.vy * 0.039)
      : Math.atan(level(s.x, 0.6) - level(s.x, -0.4));
    deck.rotation.set(
      pitch + railLean + (s.flip ? spin : 0) + (s.hand ? s.grabSide * 0.37 : 0),
      yaw +
        side +
        (s.cork ? s.cork * s.rotDir * spin : 0) +
        (s.flip || s.barrelRoll ? 0 : spin),
      lean + (s.barrelRoll ? spin : 0) + (s.hand ? 0.34 : 0) + s.slide * 1.36,
      "YXZ",
    );
    // Rotate the board and rider about their shared centre of mass.
    pivot.set(s.x, height + 0.81, 0);
    deck.position.set(0, -0.81, 0).applyQuaternion(deck.quaternion).add(pivot);
    walker.position
      .set(0, crouch + 0.19 - 0.81, 0)
      .applyQuaternion(deck.quaternion)
      .add(pivot);
    player.position.y = 0;
    stance.set(
      tuck ? -0.33 : -0.08,
      s.rail ? 1.65 : 2.08,
      s.hand ? -0.52 * (s.grabSide || 1) : -s.vx * 0.013,
      "YXZ",
    );
    player.quaternion
      .copy(deck.quaternion)
      .multiply(local.setFromEuler(stance));
    player.animate(t, s.y > 0 && !s.hand, 0);
    player.scale.setScalar(0.7);
    spray.visible = !still && s.y < 0.24 && s.speed > 1;
    if (spray.visible) {
      spray.material.color.set(
        s.rail ? "#ffdb50" : s.surge ? "#61ffff" : "#ecffff",
      );
      for (let i = 0; i < 24; i++) {
        const phase = (t * 2.3 + i / 24) % 1;
        const r = (1 - phase) * 0.153;
        puff
          .makeScale(r, r, r)
          .setPosition(
            s.x +
              (i % 2 ? 1 : -1) *
                (0.4 + phase * (0.95 + 0.58 * Math.sin(i * 13))),
            floor +
              lift +
              0.2 +
              phase * (1 - phase) * (3 + Math.abs(s.vx) * 0.27),
            0.6 + phase * 2.9,
          );
        spray.setMatrixAt(i, puff);
      }
      spray.instanceMatrix.needsUpdate = true;
    }
    particles.position.y = still ? 0 : Math.sin(t * 0.65) * 2;
    const tight = camera.aspect < 0.88;
    const distance = tight ? 8.65 : 6.85;
    const tube = surf ? barrel(s.d, s.stage) : 0;
    const ease =
      prev !== s ? 1 : 1 - Math.exp(-11 * Math.max(0, s.time - last));
    const focus = surf ? lineAt("surf", s.d, s.stage) : 0;
    const floorCam = surf ? Math.min(1.7, floor) : floor;
    cam.set(
      s.x * 0.86 + focus * 0.14 + (surf ? 0.84 : 0) - offset(3) * 0.22,
      (surf ? 3.93 - 1.42 * tube : 4.27) +
        floorCam * 0.62 +
        s.y * 0.39 +
        lift * 0.33,
      distance + (s.surge ? 0.65 : 0),
    );
    if (prev !== s || s.delay) camera.position.copy(cam);
    else camera.position.lerp(cam, ease);
    camera.lookAt(
      s.x * 0.66 + offset(9) * 0.32 + (surf ? focus * 0.34 : 0),
      (surf ? 1.5 : 0.96) + floorCam * 0.53 + s.y * 0.54 + lift * 0.42,
      -6.7,
    );
    if (!still)
      camera.rotateZ(
        -s.vx * 0.005 - s.cut * 0.125 * s.carveSign + s.cutOff * 0.133,
      );
    const base = tight ? 70 : 56;
    camera.fov +=
      (base +
        (still ? 0 : Math.min(10, s.speed * 0.16 + (s.surge ? 5 : 0))) -
        camera.fov) *
      (s.delay ? 1 : ease);
    camera.updateProjectionMatrix();
    prev = s;
    last = s.time;
  };
}
