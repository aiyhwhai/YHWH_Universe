import { skyLight } from "./celestial.js?v=a099ba4a49ec";
import { piece, loadOuter, available } from "./atelier.js?v=04dc00b1f09e";
import { eventIsland } from "./festival-islands.js?v=f0b3549b87dc";
import { starOffset } from "./objectives.js?v=a594a26a4d4e";
import { pitIsland } from "./motor-view.js?v=06d586da9b91";
import { moonIsland } from "./moon-island.js?v=0b43db5a77f7";
import { vivaIsland } from "./viva-island.js?v=eae82cecb78b";
import {
  T,
  group,
  mesh,
  cyl,
  ring,
  star,
  box,
  ball,
  batch,
  footprints,
  white,
  gold,
} from "./models.js?v=d9f1f303d1fb";
import { worlds, bodies } from "./space.js?v=44c72b99e580";
const tau = 2 * Math.PI;
function seeded(state) {
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
function texture(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  paint(ctx, w, h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = T.RepeatWrapping;
  return t;
}
function haze(c, x, y, r, tint) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tint);
  g.addColorStop(1, tint.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function nebula(c, w, h) {
  const rand = seeded(71),
    g = c.createLinearGradient(0, 0, 0, h);
  for (const [v, col] of [
    [0, "#020518"],
    [0.28, "#090d3c"],
    [0.42, "#110d43"],
    [0.54, "#261057"],
    [0.65, "#742b94"],
    [0.78, "#321c6e"],
    [1, "#342477"],
  ])
    g.addColorStop(v, col);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "screen";
  for (let i = 0; i < 1650; i++) {
    const u = rand(),
      x = u * w,
      v = u * tau;
    const y =
      h *
      (0.423 +
        0.135 * Math.sin(v * 2) +
        0.037 * Math.cos(7 * v) +
        0.19 * (rand() + rand() - 1));
    const r = 4 + rand() ** 3 * 105;
    for (const a of [x, x < w / 2 ? x + w : x - w])
      if (a + r > 0 && a - r < w)
        haze(c, a, y, r, ["#178eff17", "#ef39ce10", "#6844ff11"][i % 3]);
  }
  for (let i = 0; i < 15500; i++) {
    const u = rand(),
      x = u * w,
      v = tau * u,
      y =
        h *
        (0.423 +
          0.135 * Math.sin(v * 2) +
          0.037 * Math.cos(7 * v) +
          0.18 * (rand() + rand() - 1));
    c.fillStyle = i % 3 ? "#bce3ff5a" : "#ffcbf879";
    c.fillRect(x, y, rand() * 1.34, 0.9);
  }
  for (let i = 0; i < 390; i++) {
    const x = rand() * w,
      y = (0.14 + rand() * 0.65) * h;
    haze(c, x, y, 6, "#6afaff80");
    c.fillStyle = "#fffcee";
    c.fillRect(x - 1, y - 1, 2, 2);
    if (i % 6 === 0) {
      c.fillRect(x - 4, y, 8, 1);
      c.fillRect(x, y - 5, 1, 10);
    }
  }
}
function surface(colors, style, index) {
  const rand = seeded(index * 43 + 31);
  return texture(768, 384, (c, w, h) => {
    c.fillStyle = colors[1];
    c.fillRect(0, 0, w, h);
    if (style === "rock") {
      for (let i = 0; i < 520; i++) {
        const x = rand() * w,
          y = rand() * h,
          r = rand() ** 5 * 22 + 0.74;
        c.fillStyle = colors[0] + "88";
        c.strokeStyle = colors[2] + "b8";
        c.lineWidth = r * 0.16 + 0.3;
        c.beginPath();
        c.ellipse(x, y, r, r * 0.75, 0, 0, tau);
        c.fill();
        c.stroke();
      }
    } else {
      for (let y = -20; y < h + 20; ) {
        const height = rand() ** 2 * 23 + 1;
        c.fillStyle = colors[Math.floor(rand() * colors.length)];
        c.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const u = (x / w) * tau;
          const f =
            10 * Math.sin(2 * u + y * 0.02) +
            4 * Math.cos(8 * u - y * 0.11) +
            1.4 * Math.sin(u * 19 + 0.14 * y);
          c.lineTo(x, y + f);
        }
        c.lineTo(w, h + 40);
        c.lineTo(0, h + 40);
        c.fill();
        y += height;
      }
      if (style === "jupiter")
        for (const x of [140, 510]) {
          for (let i = 8; i > 0; i--) {
            c.fillStyle = ["#cf4e34", "#ee8054", "#ee623a", "#ffcd8b"][i % 4];
            c.beginPath();
            c.ellipse(x, h * 0.63, i * 6.6, i * 2.52, -0.1, 0, tau);
            c.fill();
          }
        }
    }
    for (let i = 0; i < 25000; i++) {
      c.fillStyle = i % 2 ? "#230d3a13" : "#fff7dd22";
      c.fillRect(rand() * w, rand() * h, style === "rock" ? 1 : 6, 1);
    }
  });
}
export function cosmos(scene) {
  const dome = group(scene),
    land = group(scene);
  const sky = mesh(
    dome,
    new T.SphereGeometry(985, 64, 40),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      map: texture(2048, 1024, nebula),
      depthWrite: false,
      fog: false,
    }),
  );
  const grade = skyLight(sky);
  sky.renderOrder = -99;
  const rand = seeded(912);
  const fields = Array.from({ length: 3 }, (_, k) => {
    const geometry = new T.BufferGeometry(),
      v = [];
    for (let i = 0; i < 1500; i++) {
      const a = rand() * tau,
        y = rand() * 2 - 1,
        l = Math.sqrt(1 - y * y);
      v.push(870 * Math.sin(a) * l, 870 * y, 870 * Math.cos(a) * l);
    }
    geometry.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    const field = new T.Points(
      geometry,
      new T.PointsMaterial({
        color: ["#fff5b4", "#bcfaff", "#fffaff"][k],
        size: [1.1, 1.42, 1.08][k],
        sizeAttenuation: false,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    dome.add(field);
    return field;
  });
  const celestial = group(scene);
  const planets = bodies.map(([x, y, z, r, colors, style], i) => {
    const root = group(celestial, x, y, z);
    root.rotation.z = i % 2 ? -0.24 : 0.34;
    const mat = new T.MeshPhongMaterial({
      map: surface(colors, style, i),
      specular: "#221433",
      shininess: 6,
      emissive: style === "sun" ? colors[1] : "#150630",
      fog: false,
    });
    const orb = mesh(root, new T.SphereGeometry(r, 56, 36), mat);
    const rim = mesh(
      root,
      new T.SphereGeometry(r * 1.065, 48, 32),
      new T.ShaderMaterial({
        vertexShader:
          "varying float q; void main(){vec4 p=modelViewMatrix*vec4(position,1.);q=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}",
        fragmentShader:
          "varying float q;void main(){gl_FragColor=vec4(.43,.79,1.,smoothstep(.0,.36,q)*.55);}",
        side: T.BackSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    if (style === "rings") {
      const positions = [],
        tints = [],
        indices = [];
      const tint = new T.Color();
      for (let j = 0; j < 15; j++) {
        tint.set(colors[j % 3]);
        for (let k = 0; k <= 96; k++) {
          const a = (k * tau) / 96,
            n = positions.length / 3;
          for (const d of [1.18, 1.21]) {
            const radius = r * (d + j * 0.048);
            positions.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
            tints.push(tint.r, tint.g, tint.b);
          }
          if (k) indices.push(n - 2, n - 1, n, n - 1, n + 1, n);
        }
      }
      const bands = new T.BufferGeometry();
      bands.setAttribute(
        "position",
        new T.Float32BufferAttribute(positions, 3),
      );
      bands.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
      bands.setIndex(indices);
      const mat = new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.58,
      });
      mat.forceSinglePass = true;
      mesh(root, bands, mat).rotation.x = 1.36;
    }
    if (style === "sun") {
      for (let j = 0; j < 20; j++) {
        const arc = group(root);
        arc.rotation.z = j * 0.314;
        ring(
          arc,
          "!" + colors[2],
          0,
          r * 0.947,
          0,
          2.38 + Math.sin(j * 4) * 1.32,
          0.37,
        );
      }
    }
    const satellite = group(celestial);
    ball(satellite, colors[2], 0, 0, 0, 1.9);
    const signal = group(satellite);
    ring(signal, "!#ffe582", 0, 0, 0, 4, 0.22);
    ring(signal, "!#fc79d9", 0, 0, 0, 4.52, 0.083);
    for (let j = 0; j < 4; j++)
      star(
        signal,
        Math.sin((j * Math.PI) / 2) * 4,
        Math.cos((j * Math.PI) / 2) * 4,
        0,
        0.69,
      );
    batch(signal);
    return { root, orb, satellite, signal };
  });
  const belt = group(celestial);
  const pebble = new T.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 330; i++) {
    const a = rand() * tau,
      r = 119 + rand() * 19;
    const stone = mesh(
      belt,
      pebble,
      ["#806699", "#a492bb", "#7961b0"][i % 3],
      Math.sin(a) * r,
      36 + 14 * Math.cos(a * 3) + rand() * 13,
      Math.cos(a) * r,
    );
    stone.scale.setScalar(0.32 + rand() ** 3 * 2.38);
    stone.rotation.set(a, i, i * 0.8);
  }
  batch(belt);
  const comets = Array.from({ length: 4 }, (_, i) => {
    const g = group(celestial);
    ball(g, "!#fffad3", 0, 0, 0, 0.68);
    ball(g, i % 2 ? "!#7ffbff" : "!#ff95bd", -9, 0, 0, 9, 0.27, 0.25);
    g.rotation.z = -0.29;
    return g;
  });
  // Keep the skyline in sight when the detailed city and ports are culled.
  const farCity = group(land);
  for (const [x, z, r] of [
    [0, 0, 11.6],
    [-23, 2, 5],
    [23, 2, 5],
    [-48, 2, 13.6],
    [53, 2, 19.1],
    ...[-23, 0, 23].flatMap((x) => [
      [x, -25, 7.46],
      [x, 25, 7.46],
    ]),
  ]) {
    const g = group(farCity, x, 0, z);
    cyl(g, "#733897", 0, -5, 0, r, 10, r * 0.36);
    cyl(g, "#ffa1de", 0, -0.55, 0, r, 1.15, r);
    if (r > 12) {
      ring(g, "!#52fff4", 0, 0.45, 0, r - 0.5, 0.49).rotation.x = Math.PI / 2;
    } else
      for (let i = -1; i <= 1; i++) {
        const h = x === 0 && z === -25 ? 9 : 5;
        cyl(g, white, i * 2.35, h * 0.39, 0, 1.13, h * 0.78);
        cyl(g, "#ff428e", i * 2.35, h, 0, 0.03, 3.8, 1.6);
      }
  }
  for (const x of [-23, 0, 23])
    box(farCity, "!#8dcfff", x, -0.4, 0, 3.38, 0.67, 50);
  for (const z of [-25, 2, 25])
    box(farCity, "!#ffd284", 0, -0.4, z, z === 2 ? 89 : 46, 0.64, 3.4);
  batch(farCity);
  const ports = worlds.map((w, i) => outpostModel(land, w, i));
  // Reuse the host planet surface in the sports sky, outside the local arena.
  const backdrops = planets.map(({ root }) => {
    const g = root.clone();
    g.visible = false;
    scene.add(g);
    return g;
  });
  return (
    mode,
    room,
    camera,
    p,
    t,
    orbits,
    done,
    collect,
    host = -1,
    palette = "cosmic",
    high = false,
  ) => {
    backdrops.forEach((g, i) => {
      g.visible = host === i && room === 0;
      if (!g.visible) return;
      const side = camera.aspect > 0.91 ? 1 : -1;
      if (mode === "circuit") {
        g.position.set(82, 153, -466);
        g.scale.setScalar(126 / bodies[i][3]);
      } else {
        const point = new T.Vector3(
          (mode === "comet" ? 0.26 : camera.aspect > 0.91 ? 0.52 : 0.255) *
            side,
          mode === "tennis" ? (camera.aspect > 0.91 ? 0.448 : 0.572) : 0.358,
          -1,
        ).multiplyScalar(118);
        if (mode === "comet") point.x -= p.x * 0.205;
        point.applyQuaternion(camera.quaternion);
        g.position.copy(point).add(camera.position);
        g.scale.setScalar((mode === "comet" ? 14 : 21) / bodies[i][3]);
      }
      g.children[0].rotation.y = t * 0.064;
    });
    const space =
      room === 0 &&
      ["walk", "fly", "mail", "dash", "hop", "race"].includes(mode);
    dome.visible = room === 0;
    celestial.visible = land.visible = space;
    if (!dome.visible) return;
    grade(palette, t, high);
    dome.position.copy(camera.position);
    dome.rotation.y = t * 0.003;
    fields.forEach(
      (v, i) => (v.material.opacity = 0.76 + 0.24 * Math.cos(i * 2 + t * 1.7)),
    );
    if (camera.far !== 1100) {
      camera.far = 1100;
      camera.updateProjectionMatrix();
    }
    if (!space) return;
    planets.forEach(({ root, orb, satellite, signal }, i) => {
      const { center, moon } = orbits[i];
      root.position.set(center[0], center[1], center[2]);
      satellite.position.copy(moon);
      signal.visible = mode === "fly" && !done.has("moon" + i);
      signal.quaternion.copy(camera.quaternion);
      signal.rotateZ(t * 0.54);
      orb.rotation.y = t * (0.028 + i * 0.005) + i;
    });
    farCity.visible = Math.hypot(p.x, p.z) >= 146;
    belt.rotation.y = t * 0.006;
    comets.forEach((g, i) => {
      const x = ((t * (19 + i * 2) + 127 * i) % 620) - 310;
      g.position.set(x, 71 + i * 9 - x * 0.29, [-227, -128, 156, 244][i]);
    });
    ports.forEach(({ base, prize, tick }, i) => {
      const w = worlds[i],
        d = Math.hypot(w.x - p.x, w.z - p.z);
      base.visible = d < 175;
      if (base.visible) tick?.(p, t);
      prize.visible = base.visible && !done.has("port" + i);
      prize.rotation.y = t * 1.46;
      prize.position.y = 1.49 + 0.21 * Math.sin(t * 2);
      if (
        mode === "walk" &&
        prize.visible &&
        Math.hypot(p.x - w.x - prize.position.x, p.z - w.z + 4) < 1.9
      )
        collect(i);
    });
  };
}
function amphitheatre(base) {
  // Front plane is 14.4 metres across. The seated camera aligns the native
  // player with this face without covering or sampling any YouTube pixels.
  const g = group(base, 0, 5.45, -8.25);
  box(g, "#21134b", 0, 0, -0.28, 15.75, 9.33, 0.79);
  box(g, "!#ff4886", 0, 0, 0.14, 15.33, 9.01, 0.11);
  box(g, "#3d287b", 0, 0, 0.21, 15, 8.69, 0.06);
  box(g, "!#14112e", 0, 0, 0.25, 14.4, 8.1, 0.04);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 15; i++)
      ball(
        g,
        i % 2 ? "!#7bfff5" : "!#fff1c1",
        s * (i * 0.5),
        4.56,
        0.36,
        0.078,
      );
    for (let i = 0; i < 11; i++)
      ball(g, "!#fff0ae", s * 7.7, 4 - i * 0.8, 0.36, 0.067);
    box(g, "#271647", s * 8.98, -1.45, 0, 2.1, 8, 2);
    for (let j = 0; j < 3; j++) {
      ring(
        g,
        j % 2 ? "!#ff5582" : "!#61ebff",
        s * 8.98,
        -3.96 + j * 2.52,
        1.05,
        0.8,
        0.079,
      );
      ball(g, "#433971", s * 8.98, -3.96 + j * 2.52, 1.03, 0.72, 0.72, 0.22);
      ball(g, "#161537", s * 8.98, -3.96 + j * 2.52, 1.21, 0.39, 0.39, 0.22);
    }
    for (let i = 0; i < 6; i++) {
      const n = 8 + i * 0.8;
      const h = 1.1 + 1.4 * Math.cos(i * 1.3) ** 2;
      box(base, "#392778", s * n, h / 2, -3, h * 0.04 + 0.46, h, 0.51);
      box(base, "!#9effef", s * n, h, -3, 0.46, 0.12, 0.65);
    }
    star(g, s * 8.95, 3.54, 0, 1.03, gold);
    for (let j = 0; j < 7; j++) {
      const col = j % 2 ? "!#ff5998" : "!#6fe8ff";
      box(base, col, s * 4, 0.035, j * 2.3 - 5, 0.15, 0.058, 1.36);
    }
  }
  for (let i = 0; i < 3; i++)
    ring(
      base,
      ["!#ff5db7", "!#d4adff", "!#51faff"][i],
      0,
      0.04,
      2,
      2 + i * 0.32,
      0.047,
    ).rotation.x = Math.PI / 2;
  const art = texture(1024, 576, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#331e89");
    bg.addColorStop(0.5, "#a0227c");
    bg.addColorStop(1, "#201e78");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 52; j++) {
      c.fillStyle = j % 3 ? "#ff8fd266" : "#83f5fb77";
      const a = 20 + Math.abs(Math.cos(j * 0.54)) ** 2 * 95;
      c.fillRect(j * 20, h - a, 14, a);
      c.fillRect(j * 20, 0, 14, a * 0.56);
    }
    c.fillStyle = "white";
    c.textAlign = "center";
    c.font = "76px Pop, sans-serif";
    c.fillText("YouTube Planet", 512, 367);
    c.font = "bold 32px sans-serif";
    c.fillStyle = "#9fffee";
    c.fillText("W A T C H   T O G E T H E R", 512, 430);
    c.fillStyle = "#fe153b";
    c.beginPath();
    (c.roundRect || c.rect).call(c, 410, 110, 204, 135, 34);
    c.fill();
    c.fillStyle = "white";
    c.beginPath();
    c.moveTo(493, 142);
    c.lineTo(493, 212);
    c.lineTo(552, 177);
    c.fill();
  });
  if (art)
    mesh(
      g,
      new T.PlaneGeometry(14.4, 8.1),
      new T.MeshBasicMaterial({ map: art }),
      0,
      0,
      0.28,
    );
}
function outpostModel(land, w, index) {
  if (w.festival !== undefined) return eventIsland(land, w);
  if (w.type === "speed") return pitIsland(land, w);
  if (w.type === "pool") return moonIsland(land, w);
  if (w.type === "vivapath") return vivaIsland(land, w);
  const root = group(land, w.x, 0, w.z),
    base = group(root);
  const rand = seeded(350 + index);
  if (
    !piece(
      root,
      "Cliff",
      0,
      -0.284,
      0,
      4.694,
      "stone",
      index % 2 ? "#ffeae2" : "#dceaff",
    )
  )
    cyl(root, "#443161", 0, -6, 0, 18, 11, 7);
  for (const s of [-1, 1]) {
    piece(base, "Lantern", s * 7.38, 0, 10.837, 1.486);
    piece(base, "Bloom", s * 7.49, 0, 10.966, 1.287);
    if (w.type === "grove" || w.type === "reef")
      piece(base, "Willow", s * 10.2, 0, -7.42, 2.266);
  }
  cyl(root, w.color, 0, -0.55, 0, 18.24, 1.06, 18);
  cyl(base, "#49307d", 0, -0.19, 0, 15, 0.36);
  for (const d of [5, 14.8, 17.92])
    ring(base, "!" + w.color, 0, 0.05, 0, d, 0.082).rotation.x = Math.PI / 2;
  const props = {
    scope: "Astrolabe",
    port: "Courier",
    grove: "BonbonTree",
    reef: "FrostQuartz",
  };
  const family = props[w.type];
  const rim = group(base),
    stamps = [],
    anchors = [];
  for (let j = 0; j < 28; j++) {
    const g = group(base);
    g.rotation.y = (j * tau) / 28;
    box(g, j % 2 ? white : w.color, 0, 0.071, 11, 0.16, 0.04, 4.6);
    ball(g, "!" + w.color, 0, 0.33, 17.8, 0.22);
    if (j % 7 < 2) continue;
    const a = (j * tau) / 28;
    const x = 16.3 * Math.sin(a),
      z = 16.3 * Math.cos(a);
    const deco = group(rim, x, 0, z);
    deco.rotation.y = a;
    const h = 3 + rand() * 6;
    stamps.push([x * 0.974, z * 0.974, 2.4, 1.9, a]);
    anchors.push({ x, z, a, h });
    if (w.type === "reef") {
      for (let k = -1; k <= 1; k++) {
        const spire = cyl(
          deco,
          k === 0 ? white : w.color,
          k * 0.8,
          h * 0.43,
          0,
          0.05,
          h * (k ? 0.64 : 1),
          0.98,
        );
        spire.rotation.z = k * -0.27;
      }
    } else if (w.type === "grove") {
      cyl(deco, "#9c537b", 0, h * 0.32, 0, 0.26, h * 0.69);
      for (let k = -1; k <= 1; k++)
        ball(
          deco,
          k === 0 ? white : w.color,
          k * 0.93,
          h * 0.72 - Math.abs(k) * 0.76,
          0,
          1.46,
          1.93,
          1.42,
        );
    } else if (w.type === "scope") {
      cyl(deco, "#554080", 0, h * 0.21, 0, 1.35, h * 0.42);
      ball(deco, white, 0, h * 0.42, 0, 1.34);
      const scope = group(deco, 0, h * 0.48, 0);
      scope.rotation.x = 1;
      cyl(scope, w.color, 0, 0.6, 0, 0.46, 3.54, 0.66);
      cyl(scope, "#251055", 0, 2.4, 0, 0.39, 0.09);
    } else {
      cyl(deco, white, 0, h * 0.4, 0, 0.94, h * 0.83);
      cyl(deco, w.color, 0, h * 0.94, 0, 0.04, h * 0.31, 1.04);
      ball(deco, "#15346e", 0, h * 0.68, -0.87, 0.42, 0.49, 0.28);
      for (const k of [-1, 1])
        ball(deco, w.color, k * 0.97, 1, 0, 0.42, 1.47, 0.34);
    }
  }
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * tau;
    ball(
      base,
      i % 3 ? w.color : "#76508b",
      Math.cos(a) * 16,
      -3 - rand() * 3,
      Math.sin(a) * 16,
      2.55,
      3.61,
      2.45,
    );
  }
  // A walk-up event gate occupies the same coordinates as the interaction target.
  if (w.type === "computer") workstation(base);
  else if (w.type === "concert") amphitheatre(base);
  else {
    const gate = group(base, 5, 1.77, -4);
    gate.rotation.y = -0.54;
    ring(gate, "#291654", 0, 0, 0, 1.756, 0.32);
    ring(gate, "!" + w.color, 0, 0, 0.25, 1.756, 0.109);
    ring(gate, "!#fffdeb", 0, 0, 0.03, 1.46, 0.049);
    ball(gate, "#1f1646", 0, 0, 0, 1.55, 1.55, 0.14);
    if ([0, 2, 4, 7].includes(index)) {
      ball(gate, "!#defa47", 0, 0, 0.22, 0.71);
      for (const s of [-1, 1]) ring(gate, white, s * 0.73, 0, 0.68, 0.5, 0.04);
    } else if (index === 3) star(gate, 0, 0, 0.31, 0.98);
    else
      for (let j = -1; j < 2; j++)
        for (const k of [-1, 1])
          box(
            gate,
            "!" + w.color,
            j * 0.61,
            k * 0.24,
            0.3,
            0.74,
            0.212,
            0.12,
          ).rotation.z = -k * 0.78;
    cyl(gate, "#402868", 0, -1.7, 0, 1.945, 0.29);
  }
  // Keep the light silhouette on distant islands until the player approaches.
  base.remove(rim);
  batch(rim);
  batch(base);
  base.add(rim);
  if (family)
    footprints(base, [
      ...stamps,
      [5, -4, 3.8, 2.1],
      [-7.38, 10.837, 2, 1.4],
      [7.38, 10.837, 2, 1.4],
    ]);
  let upgraded = false;
  const tick = (p) => {
    if (upgraded || !family || Math.hypot(w.x - p.x, w.z - p.z) > 78) return;
    upgraded = true;
    loadOuter().then(() => {
      if (!available(family)) return;
      const garden = group(base);
      for (const [i, { x, z, a, h }] of anchors.entries()) {
        const prop = piece(
          garden,
          family,
          x,
          0,
          z,
          0.68 + h * 0.091,
          "glaze",
          index >= 4 ? "#cfdeff" : "#fff7ef",
        );
        prop.rotation.y = a + 0.29 * Math.sin(i * 1.72);
        prop.scale.y *= 0.82 + h * 0.044;
      }
      batch(garden);
      base.remove(rim);
    });
  };
  const prize = group(root, starOffset(w.type), 1.48, -4);
  star(prize, 0, 0, 0, 1.01, gold);
  ring(prize, "!#fff7af", 0, 0, 0, 1.59, 0.07);
  return { base, prize, tick };
}
function workstation(base) {
  const shell = group(base, 0, 5.45, -8.25);
  for (const [z, color, w, h, d] of [
    [-0.7, "#502f88", 16.5, 10, 1.3],
    [0, "#c0beff", 16.2, 9.7, 0.3],
    [0.17, "!#85fdeb", 15.6, 9.14, 0.11],
    [0.23, "#201846", 15.14, 8.85, 0.06],
  ])
    box(shell, color, 0, 0, z, w, h, d);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const n = 9.6 + i * 1.1,
        height = 4 + 2.7 * Math.cos(i);
      box(base, "#292055", s * n, height / 2, -7, 1, height, 2);
      for (let j = 0; j < 4; j++)
        box(
          base,
          j % 2 ? "!#a2ffe5" : "!#ea90f1",
          s * n,
          height - 1 - j * 0.3,
          -5.95,
          0.58,
          0.08,
          0.08,
        );
      ball(base, "!#ffdd8e", s * n, height - 0.4, -5.95, 0.12);
    }
    for (let k = 0; k < 8; k++)
      box(
        base,
        k % 2 ? "!#ff8cc2" : "!#70ffe6",
        s * 6.7,
        0.05,
        -2 + k * 1.7,
        0.12,
        0.08,
        1.1,
      );
  }
  box(base, "#292057", 0, 0.14, -3.15, 12, 0.3, 3.8);
  box(base, "#79ffed", 0, 0.26, -3.15, 11.8, 0.15, 3.7);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 13; i++) {
      if (j === 3 && i >= 4 && i <= 8) continue;
      box(
        base,
        i === 12 ? "#ff82b7" : j === 0 ? "#9fe4ff" : "#e6dfff",
        (i - 6) * 0.87,
        0.4,
        -4.42 + j * 0.84,
        0.78,
        0.28,
        0.7,
      );
    }
  box(base, "#bdabff", 0, 0.4, -1.89, 4.23, 0.28, 0.7);
  ball(base, "#a897ff", 7, 0.27, -3, 0.72, 0.44, 1.14);
  box(base, "!#fcdd7e", 7, 0.7, -3.3, 0.14, 0.12, 0.43);
  for (let j = 0; j < 3; j++)
    ball(
      shell,
      ["!#ff6a8a", "!#ffe370", "!#5cffc5"][j],
      6.1 + 0.44 * j,
      -4.48,
      0.3,
      0.11,
    );
  const art = texture(1024, 576, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#313199");
    bg.addColorStop(1, "#008f88");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#87eede";
    c.fillRect(0, 0, w, 55);
    c.fillStyle = "#151341";
    c.font = "bold 25px monospace";
    c.fillText("RocketSheep  /  Big Computer Island", 25, 37);
    for (let j = 0; j < 100; j++) {
      c.fillStyle = "#eefffe88";
      c.fillRect(
        (j * 877) % w,
        65 + ((j * 31) % 490),
        (j % 4) + 1,
        (j % 4) + 1,
      );
    }
    c.textAlign = "center";
    c.fillStyle = "#fff";
    c.font = "106px Pop, sans-serif";
    c.fillText("ChatGPT", 512, 268);
    c.fillStyle = "#162045";
    c.beginPath();
    (c.roundRect || c.rect).call(c, 174, 328, 676, 84, 42);
    c.fill();
    c.fillStyle = "#abfff3";
    c.font = "bold 31px monospace";
    c.fillText("https://chatgpt.com/", 512, 380);
  });
  if (art)
    mesh(
      shell,
      new T.PlaneGeometry(14.4, 8.1),
      new T.MeshBasicMaterial({ map: art }),
      0,
      0,
      0.28,
    );
}
