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
  white,
  gold,
} from "./models.js?v=46664d1ef16b";
import { worlds, bodies } from "./space.js?v=b82a8ae025bd";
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
      for (let y = -20; y < h + 20;) {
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
    if (style === "rings")
      for (let j = 0; j < 15; j++) {
        const disc = mesh(
          root,
          new T.RingGeometry(
            r * (1.18 + j * 0.048),
            r * (1.21 + j * 0.048),
            96,
          ),
          new T.MeshBasicMaterial({
            color: colors[j % 3],
            side: T.DoubleSide,
            transparent: true,
            opacity: 0.58,
          }),
        );
        disc.rotation.x = 1.36;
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
  return (mode, room, camera, p, t, orbits, done, collect, host = -1) => {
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
    ports.forEach(({ base, prize }, i) => {
      const w = worlds[i],
        d = Math.hypot(w.x - p.x, w.z - p.z);
      base.visible = d < 245;
      prize.visible = base.visible && !done.has("port" + i);
      prize.rotation.y = t * 1.46;
      prize.position.y = 1.49 + 0.21 * Math.sin(t * 2);
      if (
        mode === "walk" &&
        prize.visible &&
        Math.hypot(p.x - w.x, p.z - w.z + 4) < 1.9
      )
        collect(i);
    });
  };
}
function outpostModel(land, w, index) {
  const root = group(land, w.x, 0, w.z),
    base = group(root);
  const rand = seeded(350 + index);
  cyl(root, "#443161", 0, -6, 0, 18, 11, 7);
  cyl(root, w.color, 0, -0.55, 0, 18.24, 1.06, 18);
  cyl(base, "#49307d", 0, -0.19, 0, 15, 0.36);
  for (const d of [5, 14.8, 17.92])
    ring(base, "!" + w.color, 0, 0.05, 0, d, 0.082).rotation.x = Math.PI / 2;
  for (let j = 0; j < 28; j++) {
    const g = group(base);
    g.rotation.y = (j * tau) / 28;
    box(g, j % 2 ? white : w.color, 0, 0.071, 11, 0.16, 0.04, 4.6);
    ball(g, "!" + w.color, 0, 0.33, 17.8, 0.22);
    if (j % 7 < 2) continue;
    const deco = group(g, 0, 0, 16.3);
    const h = 3 + rand() * 6;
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
  batch(base);
  const prize = group(root, 0, 1.48, -4);
  star(prize, 0, 0, 0, 1.01, gold);
  ring(prize, "!#fff7af", 0, 0, 0, 1.59, 0.07);
  return { base, prize };
}
