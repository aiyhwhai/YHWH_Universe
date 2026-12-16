import {
  T,
  box,
  cyl,
  mesh,
  group,
  ring,
  batch,
  ball,
  star,
  sheep,
} from "./models.js?v=d9f1f303d1fb";
import { piece } from "./atelier.js?v=04dc00b1f09e";
import {
  vehicle,
  tex,
  panel3,
  stamp,
  dispose,
  own,
} from "./motor-model.js?v=a7ddbdacaf8b";
import { buildSpec, bound } from "./paddock.js?v=f75a472bfc08";
import { openSide, roadTrips } from "./velocity.js?v=058a660ae5d5";
const coal = "#10142a",
  iron = "#272d45",
  mint = "!#68ffed",
  pink = "!#ff4979";
const tau = 2 * Math.PI;
function label(
  text,
  tint = "#bcfc33",
  detail = "ROCKETSHEEP   /   MOTOR CLUB",
) {
  return tex(1024, 180, (c, w, h) => {
    c.fillStyle = "#101226";
    c.fillRect(0, 0, w, h);
    c.fillStyle = tint;
    for (let x = -28; x < 1080; x += 43) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 22, 0);
      c.lineTo(x + 9, 13);
      c.lineTo(x - 13, 13);
      c.fill();
    }
    c.font = "italic 1000 112px sans-serif";
    c.textAlign = "center";
    c.fillText(text, 512, 117, 977);
    c.font = "bold 29px sans-serif";
    c.fillStyle = "#fff";
    c.fillText(detail, 512, 158, 955);
  });
}
function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
export function pitIsland(land, w) {
  const base = group(land, w.x, 0, w.z),
    pit = group(base);
  if (!piece(pit, "Cliff", 0, -1.05, 0, 4.7, "stone", "#7c89b8"))
    cyl(pit, iron, 0, -6, 0, 18, 11, 8);
  cyl(pit, coal, 0, -0.415, 0, 18.1, 0.81);
  for (const r of [12, 14, 17.8])
    ring(pit, r === 14 ? pink : mint, 0, 0.001, 0, r, 0.059).rotation.x =
      Math.PI / 2;
  for (let i = 0; i < 64; i++) {
    const a = (tau * i) / 64;
    box(
      pit,
      i % 2 ? iron : "!#efffe5",
      Math.sin(a) * 13,
      0.02,
      Math.cos(a) * 13,
      1.28,
      0.05,
      1.58,
    ).rotation.y = a;
  }
  box(pit, coal, 0, 3.8, -9.6, 20, 7.6, 2.1);
  for (let s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const x = s * (9.6 + k * 0.97),
        h = 10 - k * 1.35;
      box(pit, iron, x, h / 2, -7, 1, h, 2);
      box(pit, k % 2 ? mint : pink, x, h / 2, -5.95, 0.27, h, 0.1);
    }
    const pod = group(pit, s * 5, 0, -4);
    for (let k = 0; k < 3; k++)
      cyl(pod, k === 1 ? mint : iron, 0, k * 0.119, 0, 3.47 - 0.07 * k, 0.119);
    piece(pod, "SpeedLift", 0, 0.35, -1.92);
    for (let i = 0; i < 8; i++)
      box(
        pit,
        i % 2 ? mint : pink,
        s * 5,
        4.74 + i * 0.22,
        -8.405,
        8.32,
        0.066,
        0.042,
      );
    for (let j = 0; j < 7; j++)
      box(pit, "!#ccff55", s * 2, 0.021, j * 1.78, 0.106, 0.019, 0.88);
  }
  panel3(pit, 17.8, 3.13, 0, 6.53, -8.18, label("SHEEP FOR SPEED"));
  for (const d of [-1, 1])
    panel3(
      pit,
      6.39,
      1.12,
      d * 5,
      3.69,
      -7.12,
      label(
        d < 0 ? "01   STREET" : "02   ORBIT",
        d < 0 ? "#63fbe8" : "#ff768e",
        "PERFORMANCE   /   CUSTOMS",
      ),
    );
  batch(pit);
  const prize = group(base, 0, 1.48, -4);
  star(prize, 0, 0, 0, 0.975);
  ring(prize, "!#ffe854", 0, 0, 0, 1.32, 0.049);
  let rides, host;
  return {
    base,
    prize,
    tick(p, t) {
      const near = Math.hypot(w.x - p.x, w.z - p.z) < 74;
      if (!rides && near) {
        host = sheep(base, "coat");
        host.position.set(-2.51, 1.02, 0.1);
        rides = [2, 8].map(
          (id, i) =>
            vehicle(group(base, i ? 5 : -5, 0.311, -4), buildSpec(id), false)
              .root,
        );
      }
      if (!rides) return;
      host.visible = near;
      rides.forEach((o, j) => {
        o.visible = near;
        o.rotation.y = Math.PI + (j ? -0.69 : 0.69) + 0.33 * Math.sin(t * 0.78);
      });
      if (near) host.animate(t, false);
    },
  };
}
function lighting(garage) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.08, 930);
  scene.background = new T.Color("#101530");
  const main = new T.DirectionalLight("#fff1e0", garage ? 2.45 : 2.17);
  main.position.set(-4, 7, -4);
  const rim = new T.DirectionalLight("#9dccff", 2.32);
  rim.position.set(3, 5, 4);
  scene.add(main, rim, new T.HemisphereLight("#f0e9ff", "#a37cd4", 1.362));
  return { scene, camera };
}
function skyline(scene, colorA, colorB, size) {
  const rng = random(1231),
    root = group(scene);
  const windows = tex(256, 512, (c) => {
    c.fillStyle = "#121632";
    c.fillRect(0, 0, 256, 512);
    for (let j = 0; j < 40; j++)
      for (let i = 0; i < 10; i++) {
        c.globalAlpha = rng() ** 4 * 0.81;
        c.fillStyle = rng() > 0.61 ? colorA : colorB;
        c.fillRect(i * 25 + 6, j * 13 + 1, 19, 6);
      }
  });
  const highrise = own(new T.MeshBasicMaterial({ map: windows }));
  for (let i = 0; i < 144; i++) {
    const angle = (tau * i) / 144,
      r = size * (0.81 + 0.21 * rng()),
      h = size * (0.04 + rng() ** 3 * 0.49);
    const b = group(root, r * Math.cos(angle), 0, r * Math.sin(angle));
    b.rotation.y = -angle;
    box(b, highrise, 0, h * 0.5 - 54, 0, 28, h + 90, 22);
    box(b, "!" + (i % 3 ? colorA : colorB), 0, h - 8, 0, 28.6, 0.91, 22.3);
    if (i % 3 === 0) box(b, iron, 0, h - 5, 0, 2, 27, 2);
  }
  batch(root);
}
export function showroom() {
  const { scene, camera } = lighting(true);
  scene.fog = new T.FogExp2("#291d4b", 0.021);
  const hall = group(scene);
  const floor = tex(1024, 1024, (c, w, h) => {
    c.fillStyle = "#11152b";
    c.fillRect(0, 0, w, h);
    const rng = random(453);
    for (let i = 0; i < 19000; i++) {
      c.fillStyle = "rgba(129,154,176," + rng() * 0.21 + ")";
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
    for (let i = 0; i < 1024; i += 128) {
      c.fillStyle = "#43425b";
      c.fillRect(i, 0, 1, h);
      c.fillRect(0, i, w, 1);
    }
  });
  floor.wrapS = floor.wrapT = T.RepeatWrapping;
  floor.repeat.set(5, 5);
  const deck = panel3(hall, 39, 39, 0, -0.137, 0, floor);
  deck.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18;
    const pillar = group(hall, Math.sin(a) * 10, 0, Math.cos(a) * 10);
    pillar.rotation.y = a;
    box(pillar, coal, 0, 3.4, 0, 3.71, 7, 0.31);
    box(pillar, iron, -1.65, 3.3, -0.24, 0.15, 7, 0.35);
    box(pillar, i % 2 ? mint : pink, -1.65, 2.63, -0.43, 0.035, 4.62, 0.052);
    for (let k = 0; k < 11; k++)
      box(pillar, "#20213b", 0, 0.2 + k * 0.26, -0.33, 3.18, 0.197, 0.191);
    if (i % 6 === 1)
      panel3(
        pillar,
        7.9,
        1.39,
        0,
        3.94,
        -0.77,
        label(
          "RAMWORKS",
          i % 2 ? "#7ffff4" : "#e9ff7d",
          "SHEEP FOR SPEED     /     PERFORMANCE",
        ),
      ).rotation.y = Math.PI;
  }
  for (const s of [-1, 1]) {
    const light = new T.PointLight(s < 0 ? "#865cff" : "#40f4ff", 69, 11);
    light.position.set(s * 4.9, 2, 2.6);
    hall.add(light);
    for (let i = 0; i < 5; i++) {
      box(
        hall,
        "!#e1faff",
        s * (4.62 + i * 0.72),
        -0.122,
        0.52,
        0.029,
        0.012,
        16,
      );
      box(
        hall,
        i % 2 ? mint : pink,
        s * (4.62 + i * 0.72),
        5.41,
        0.52,
        0.175,
        0.1,
        16,
      );
    }
  }
  cyl(hall, "#1b2138", 0, -0.067, 0, 3.62, 0.127);
  for (let j = 0; j < 90; j++) {
    const a = (tau * j) / 90;
    box(
      hall,
      j % 5 ? iron : "!#d4fbff",
      3.19 * Math.sin(a),
      0.002,
      3.19 * Math.cos(a),
      0.038,
      0.009,
      j % 5 ? 0.107 : 0.22,
    ).rotation.y = a;
  }
  for (const r of [3.04, 3.39, 3.51])
    ring(hall, r === 3.39 ? mint : iron, 0, -0.006, 0, r, 0.014).rotation.x =
      Math.PI / 2;
  batch(hall);
  let car;
  return {
    set(spec) {
      dispose(car?.root);
      car = vehicle(scene, spec);
    },
    draw(renderer, rect, angle, rise, zoom, t) {
      const size = renderer.getSize(new T.Vector2());
      camera.aspect = size.x / size.y;
      const frac = Math.min(
        rect.width / size.x,
        ((rect.height / size.y) * 1.59) / camera.aspect,
      );
      const distance = 6.75 * zoom;
      camera.fov =
        (Math.atan(2.99 / (Math.max(0.09, frac) * camera.aspect * 6.75)) *
          360) /
        Math.PI;
      // True 360: below the deck the floor fades so the underside shows.
      // Underneath, the hall and the floor shadow step aside, as on a lift.
      const under = rise < 0;
      hall.visible = !under;
      for (const o of car.shadows) o.visible = !under;
      const flat = under ? Math.cos(Math.min(1.1, -rise * 0.7)) : 1;
      camera.position.set(
        Math.sin(angle) * distance * flat,
        0.77 + distance * rise,
        -Math.cos(angle) * distance * flat,
      );
      camera.lookAt(0, 0.77, 0);
      camera.setViewOffset(
        size.x,
        size.y,
        size.x / 2 - rect.x - rect.width / 2,
        size.y / 2 - rect.y - rect.height / 2,
        size.x,
        size.y,
      );
      camera.updateProjectionMatrix();
      car.drive({ speed: 0, turn: 0 }, 0, t);
      renderer.render(scene, camera);
    },
    dispose() {
      dispose(scene);
    },
  };
}
function horizon(scene, theme) {
  const map = tex(2048, 1024, (c, w, h) => {
    const grad = c.createLinearGradient(0, 228, 0, 546);
    theme.sky.forEach((s, i) => grad.addColorStop([0, 0.66, 1][i], s));
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    const rng = random(884);
    for (let i = 0; i < 2900; i++) {
      c.fillStyle = i % 8 ? "#ffffff68" : "#fff7fd";
      c.fillRect(rng() * w, rng() * 499, 1.5, 1.4);
    }
    for (let i = 0; i < 4; i++) {
      const x = 185 + i * 512,
        y = 454 - (i % 2) * 45;
      const red = c.createRadialGradient(x, y, 0, x, y, 133);
      red.addColorStop(0, "#ffcc7ddd");
      red.addColorStop(1, "#ffaa4400");
      c.fillStyle = red;
      c.fillRect(x - 140, y - 140, 280, 280);
      c.fillStyle = "#fff3ac";
      c.beginPath();
      c.arc(x, y, 44, 0, tau);
      c.fill();
      for (let j = 0; j < 7; j++) {
        c.fillStyle = theme.sky[1];
        c.fillRect(x - 47, y + 5 + j * 5.7, 94, 0.8 + j * 0.4);
      }
    }
  });
  const dome = mesh(
    scene,
    own(new T.SphereGeometry(790, 48, 32)),
    own(new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false })),
  );
  return dome;
}
function asphalt(e) {
  return tex(1024, 1024, (c, w, h) => {
    const rng = random(873);
    const g = c.createLinearGradient(0, 0, w, 0);
    for (const [t, col] of [
      [0, "#56255d"],
      [0.08, "#242841"],
      [0.5, "#373851"],
      [0.92, "#24243e"],
      [1, "#105d78"],
    ])
      g.addColorStop(t, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 32000; i++) {
      c.fillStyle = i % 2 ? "#ffffff13" : "#08071420";
      c.fillRect(rng() * w, rng() * h, 1 + rng() * 3, e.ship ? 33 : 2);
    }
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? "#f4f4fa" : "#fb3868";
      c.fillRect(0, 64 * i, 35, 64);
      c.fillRect(989, i * 64, 35, 64);
    }
    for (let x of [51, 182, 339, 684, 841, 967]) {
      c.fillStyle = x < 100 || x > 900 ? "#eaeaff" : "#0d0e2341";
      c.fillRect(x, 0, x < 100 || x > 900 ? 6 : 23, h);
    }
    for (const x of [348, 676]) {
      c.fillStyle = "#dadafc99";
      c.fillRect(x, 0, 6, 308);
      c.fillRect(x, 512, 6, 308);
    }
    if (e.ship) {
      for (let i = 1; i < 12; i++) {
        c.fillStyle = "#9acaff55";
        c.fillRect(i * 84, 0, 2, 1024);
      }
      c.fillStyle = "#a6e9ff";
      c.fillRect(0, 0, 1024, 5);
    }
  });
}
export function roadScene(s) {
  const { scene, camera } = lighting(false),
    { road: r, e } = s,
    { width: w, theme } = r;
  const sky = horizon(scene, theme);
  scene.fog = new T.FogExp2(theme.sky[1], 0.0042);
  const city = group(scene);
  skyline(city, theme.rail, theme.other, 420);
  const track = group(scene);
  const at = (d, lane = 0, y = 0) => {
    const a = r.at(d);
    return a.p.addScaledVector(a.r, lane).addScaledVector(a.u, y);
  };
  const basis = new T.Matrix4();
  function place(o, d, lane, y) {
    const a = r.at(d);
    o.position.copy(a.p).addScaledVector(a.r, lane).addScaledVector(a.u, y);
    o.quaternion.setFromRotationMatrix(basis.makeBasis(a.r, a.u, a.f.negate()));
  }
  function ribbon(a, b, y, z, m, repeat = 1, skip = null) {
    const geo = own(new T.BufferGeometry()),
      verts = [],
      uv = [],
      faces = [];
    const n = Math.ceil(r.length / 2.5);
    for (let i = 0; i <= n; i++) {
      const d = (i / n) * r.length;
      verts.push(...at(d, a, y).toArray(), ...at(d, b, z).toArray());
      uv.push(0, (repeat * i) / n, 1, (repeat * i) / n);
      const j = i * 2;
      if (i < n && !skip?.(d)) faces.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
    }
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    mesh(
      track,
      geo,
      own(new T.MeshBasicMaterial({ ...m, side: T.DoubleSide })),
    );
  }
  const map = asphalt(e);
  map.wrapT = T.RepeatWrapping;
  ribbon(-w, w, 0, 0, { map }, Math.round(r.length / 18));
  const rng = random(8901);
  for (const side of [-1, 1]) {
    const x = w * side,
      color = side < 0 ? theme.other : theme.rail;
    // Open island edges have no barrier: a glowing kerb and chevrons instead.
    const open = (d) => openSide(r, d) === side;
    ribbon(x, x, -1.18, 0.86, { color: "#17172f" }, 1, open);
    for (const y of [0.15, 0.78])
      ribbon(x - side * 0.025, x - side * 0.025, y, y + 0.087, { color }, 1, open);
    for (const g of r.edges.filter((g) => g.side === side))
      for (let d = g.from; d < g.to; d += 4) {
        const k = group(track);
        place(k, d, x, 0.02);
        box(k, (d / 4) % 2 < 1 ? "!#ffd23d" : "!#ff3d6e", -side * 0.3, 0, 0, 0.6, 0.06, 3.6);
        box(k, "!#fff2a8", 0, -0.6, 0, 0.08, 1.2, 3.9);
      }
    for (let d = 5; d < r.length; d += 17) {
      if (open(d)) continue;
      const g = group(track);
      place(g, d, x, 0.1);
      box(g, iron, 0.131 * side, 1.2, 0, 0.23, 3.2, 0.35);
      box(g, "!" + color, -0.013 * side, 1.54, 0, 0.088, 1.96, 0.21);
      if (d % 3 === 2) {
        box(g, iron, side * 0.12, 3, 0, 0.236, 6, 0.19);
        box(g, "!#e1ffed", -side * 1.15, 5.91, 0, 2.81, 0.131, 0.375);
      }
      if (Math.sign(r.bend(d)) === -side && Math.abs(r.bend(d)) > 0.006) {
        for (let j of [-1, 1])
          box(
            g,
            "!#ffeb60",
            -side * 0.77,
            1.76 + j * 0.279,
            0.1,
            0.753,
            0.229,
            0.127,
          ).rotation.z = j * side * 0.81;
      }
    }
  }
  const sign = tex(1024, 180, (c, w, h) => {
    c.fillStyle = "#101226";
    c.fillRect(0, 0, w, h);
    c.font = "italic 1000 114px sans-serif";
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.fillText("SHEEP FOR SPEED", 512, 135, 968);
  });
  // Start gate, and on a point-to-point route a finish gate at the far end.
  for (const end of r.closed ? [0] : [0, r.length]) {
    const gate = group(track);
    place(gate, end, 0, 0);
    panel3(gate, w * 1.93, w * 0.32, 0, 6.88, 0, end ? label("FINISH", "#ffe95c", "POINT   TO   POINT") : sign);
    for (let j = -1; j < 2; j += 2) {
      box(gate, iron, j * (w - 0.2), 3.7, 0, 0.495, 7.56, 0.69);
      box(gate, "!" + theme.rail, j * (w - 0.2), 3.8, 0.371, 0.211, 7.6, 0.12);
    }
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 2; j++)
        box(
          gate,
          (i + j) % 2 ? "!#ffffff" : coal,
          ((i - 15.5) * w) / 16,
          0.034,
          -j * 0.49,
          w / 16,
          0.032,
          0.499,
        );
  }
  // Route banners in the free-drive district mark where each race begins.
  for (const st of r.starts) {
    const g = group(track);
    place(g, st.d + 30, 0, 0);
    panel3(g, w * 1.6, w * 0.26, 0, 6.2, 0, label(roadTrips[st.trip].name.toUpperCase(), "#7dffcf", "POINT   TO   POINT   /   T   TO   RACE"));
    for (let j = -1; j < 2; j += 2) box(g, iron, j * (w - 0.6), 3.1, 0, 0.4, 6.3, 0.5);
  }
  for (let j = 0; j < r.pads.length; j++) {
    const pad = r.pads[j],
      g = group(track);
    place(g, pad.d, pad.x, 0.076);
    box(g, "!#105878", 0, 0.002, 0, 3.9, 0.036, 6);
    for (let k = -1; k <= 1; k++)
      for (let side of [-1, 1])
        box(
          g,
          "!#77ffe6",
          side * 0.82,
          0.046,
          k * 1.665,
          1.99,
          0.031,
          0.531,
        ).rotation.y = -side * 0.49;
  }
  for (let j = 1; j < 10; j++) {
    const g = group(track);
    place(g, (j * r.length) / 10, 0, 0);
    const color = j % 2 ? theme.rail : theme.other;
    if (j === 5 || j === 8)
      panel3(
        g,
        12,
        2.2,
        0,
        7.47,
        0,
        label(
          theme.name.toUpperCase(),
          color,
          "ODYSSEY    /    SECTOR " + (j === 5 ? "02" : "03"),
        ),
      );
    for (let s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const u = group(g, s * (w + 1.8), 0, -k * 5);
        box(u, iron, 0, 3.06, 0, 0.69, 9, 0.62);
        box(u, "!" + color, -s * 0.439, 3.794, 0, 0.211, 7.556, 0.239);
        box(u, iron, -s * (w + 1.8) * 0.5, 7.551, 0, w + 2, 0.66, 0.68);
        box(
          u,
          "!" + color,
          -s * (w + 1.8) * 0.5,
          7.214,
          0.319,
          w + 2,
          0.164,
          0.141,
        );
      }
    }
  }
  // Keep roadside towers off converging sections of the course.
  for (let d = 38; d < r.length; d += 34) {
    const side = rng() > 0.5 ? 1 : -1,
      p = at(d, side * (32 + rng() * 17));
    if (
      r.path.some(
        (a, i) => i % 8 === 0 && Math.hypot(a.p.x - p.x, a.p.z - p.z) < 25,
      )
    )
      continue;
    const b = group(track, p.x, 0, p.z),
      height = 6 + rng() ** 2 * 43;
    b.rotation.y = rng();
    if (e.map === 1 || e.map === 3) {
      cyl(
        b,
        e.map === 1 ? "#773867" : "#275d78",
        0,
        height * 0.4 - 21,
        0,
        3,
        43 + height * 0.8,
        15,
      );
      for (let i = 0; i < 4; i++)
        ball(
          b,
          e.map === 1 ? "#dc5f96" : "#30bdb2",
          rng() * 5,
          height * 0.8 - 2,
          rng() * 4,
          5,
          5,
          5,
        );
    } else {
      box(b, iron, 0, height * 0.5 - 16, 0, 13, height + 32, 14);
      for (let i = 0; i < height; i += 3.8)
        box(
          b,
          i % 2 < 1 ? "!" + theme.rail : "!" + theme.other,
          0,
          height - i,
          0,
          13.2,
          0.28,
          14.2,
        );
    }
  }
  batch(track);
  const self = vehicle(scene, s.car),
    others = s.rivals.map((o) => vehicle(scene, buildSpec(o.id), false)),
    ghosts = [];
  const smoke = group(scene),
    dust = Array.from({ length: 18 }, () =>
      ball(smoke, "!" + s.car.glow, 0, 0, 0, 0.06),
    );
  // Ignition sparks for the twin-rocket recovery.
  const sparkle = group(scene),
    sparks = Array.from({ length: 16 }, (_, i) =>
      ball(sparkle, i % 2 ? "!#ffd15a" : "!#ff6a3d", 0, 0, 0, 0.07),
    );
  sparkle.visible = false;
  // The best-run ghost: a see-through copy of the car that set it.
  let ghost = null;
  function ghostCar(id, paint) {
    if (ghost?.id === id && ghost.paint === paint) return ghost;
    dispose(ghost?.root);
    const car = vehicle(scene, buildSpec(id, { paint }), false, false);
    car.root.traverse((o) => {
      if (!o.material) return;
      o.material = own(o.material.clone());
      o.material.transparent = true;
      o.material.opacity = 0.34;
      o.material.depthWrite = false;
    });
    return (ghost = { ...car, id, paint });
  }
  const hold = new T.Vector3();
  return {
    draw(renderer, dt, t, view, still, online, extra = {}) {
      function drawCar(car, o) {
        const lift = (o.alt ? (o.alt - 1.4) * 0.55 : 0) + (o.fall ? o.fall.y : 0);
        place(car.root, o.distance, o.lane, 0.048 + lift);
        car.root.rotateY(-o.turn * (o.chain ? 0.51 : 0.137));
        if (o.slip) car.root.rotateY(-o.slip * 0.6);
        if (o.bank) car.root.rotateZ(-o.bank * 0.42);
        if (o.fall) {
          car.root.translateY(0.6);
          car.root.rotateX(o.fall.flip);
          car.root.rotateZ(o.fall.roll);
          car.root.translateY(-0.6);
        }
        car.drive(o, dt, t);
      }
      drawCar(self, s);
      others.forEach((car, i) => drawCar(car, s.rivals[i]));
      if (ghost) ghost.root.visible = false;
      const g = extra.ghost;
      if (g?.state && !g.state.done) {
        const car = ghostCar(g.id, g.paint);
        drawCar(car, { ...g.state, chain: 0 });
        car.root.visible = Math.abs(g.state.distance - s.distance) > 1.2 || Math.abs(g.state.lane - s.lane) > 1.6;
      }
      ghosts.forEach((o) => (o.root.visible = false));
      online.slice(0, 5).forEach(({ heat: a }, i) => {
        if (a[12] || Math.abs(a[7] - s.distance) > 140) return;
        const id = a[9],
          paint = "#" + a[13].toString(16).padStart(6, "0");
        if (!ghosts[i] || ghosts[i].id !== id || ghosts[i].paint !== paint) {
          dispose(ghosts[i]?.root);
          const car = vehicle(scene, buildSpec(id, { paint }), false);
          ring(car.root, mint, 0, 2.42, 0, 0.41, 0.068).rotation.x =
            Math.PI / 2;
          ghosts[i] = { ...car, id, paint, d: a[7], x: a[8] };
        }
        const o = ghosts[i],
          k = 1 - Math.exp(-dt * 13);
        o.d += (a[7] + a[10] * 0.085 - o.d) * k;
        o.x += (a[8] - o.x) * k;
        drawCar(o, { distance: o.d, lane: o.x, speed: a[10], turn: a[11] });
        o.root.visible = Math.hypot(s.distance - o.d, s.lane - o.x) > 2.24;
      });
      const focus = at(s.distance + 10, s.lane * 0.91, 1.11),
        a = r.at(s.distance);
      const rect = renderer.getSize(new T.Vector2()),
        portrait = rect.x / rect.y < 0.85;
      camera.aspect = rect.x / rect.y;
      camera.fov =
        (portrait ? 77 : 58) +
        (still ? 0 : s.speed * 0.043 + (s.boost ? 5 : 0));
      camera.updateProjectionMatrix();
      const offset =
        view === 2 ? 1.06 : view === 1 ? -12.4 : portrait ? -10.62 : -8.05;
      let pos = at(
        s.distance + offset,
        s.lane,
        view === 2 ? 1.52 : view === 1 ? 5.42 : 3.26,
      );
      self.root.visible = view !== 2 || !!s.fall;
      if (s.fall) {
        // Pull back and up so the whole fall and recovery stay in frame.
        self.root.getWorldPosition(hold);
        pos = at(s.distance - 13, s.fall.side * (r.width + 7), 2.4);
        focus.copy(hold);
      } else if (view === 3) {
        // Replay: trackside cameras that the car drives past.
        const post = Math.floor((s.distance + 25) / 70) * 70 + 45;
        pos = at(post, (Math.floor(post / 70) % 2 ? 1 : -1) * (r.width + 4), 2.6);
        self.root.getWorldPosition(hold);
        focus.copy(hold).addScaledVector(a.u, 0.6);
      }
      camera.position.copy(pos);
      camera.up.copy(a.u);
      camera.lookAt(focus);
      city.position.set(pos.x, -20, pos.z);
      sky.position.copy(pos);
      smoke.visible = !still && !s.fall && !!(s.boost || s.burst || s.chain);
      if (smoke.visible)
        dust.forEach((o, i) => {
          const f = (t * 2 + i / 18) % 1;
          o.position.copy(
            at(
              s.distance - 2 - f * 5,
              s.lane + (i % 2 ? 1 : -1) * (0.72 + f),
              0.41 + f * 0.39,
            ),
          );
          o.scale.set(0.078, 0.08, 0.23 + f * 0.24);
        });
      sparkle.visible = !!s.fall?.sparks && !still;
      if (sparkle.visible) {
        self.root.getWorldPosition(hold);
        const k = 1 - s.fall.sparks / 0.5;
        sparks.forEach((o, i) => {
          const ang = i * 2.4;
          o.position.set(
            hold.x + Math.cos(ang) * (0.4 + k * 2.6),
            hold.y + 0.4 + Math.sin(i * 1.7) * k * 1.4 - k * k,
            hold.z + Math.sin(ang) * (0.4 + k * 2.6),
          );
          o.scale.setScalar(1 - k * 0.7);
        });
      }
      renderer.render(scene, camera);
    },
    dispose() {
      dispose(scene);
    },
  };
}
