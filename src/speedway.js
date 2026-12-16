import { piece } from "./atelier.js?v=04dc00b1f09e";
import {
  T,
  group,
  mesh,
  box,
  cyl,
  ball,
  ring,
  star,
  batch,
} from "./models.js?v=0f7d92e42103";
import { width } from "./aurora.js?v=022ee738cf0a";
const shape = new T.Matrix4();
export function anchor(course, parent, d, x = 0, h = 0) {
  const { p, right, up, f } = course.frameAt(d);
  const obj = group(parent);
  obj.position.copy(p).addScaledVector(right, x).addScaledVector(up, h);
  obj.quaternion.setFromRotationMatrix(shape.makeBasis(right, up, f.negate()));
  return obj;
}
export function speedway(parent, course) {
  const { spec, length, path, frameAt, items, bendAt } = course;
  const cyan = "!" + spec.light,
    rose = "!" + spec.rail,
    lemon = "!#ffda57",
    ice = "!#f0fcff",
    steel = "#30305f",
    carbon = "#15152d";
  const place = (...args) => anchor(course, ...args);
  function paint(w, h, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    draw(ctx);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    return new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
  }
  function asphalt() {
    return paint(1024, 1024, (c) => {
      c.fillStyle = "#11132b";
      c.fillRect(0, 0, 1024, 1024);
      for (let col = 0; col < 6; col++) {
        const x = col * 160 + 32;
        const bottom = col % 2 ? 485 : 687;
        for (const [a, b] of [
          [0, bottom],
          [bottom, 1024],
        ]) {
          const g = c.createLinearGradient(x, 0, x + 160, 0);
          g.addColorStop(0, "#383d63");
          g.addColorStop(0.04, "#2a3050");
          g.addColorStop(0.83, "#242947");
          g.addColorStop(1, "#36395c");
          c.fillStyle = g;
          c.fillRect(x + 1, a + 2, 158, b - a - 3);
          c.fillStyle = "#141933";
          c.fillRect(x + 15, a + 14, 38, 7);
          for (let i = 0; i < 5; i++)
            c.fillRect(x + 106 + i * 7, b - 37, 4, 22);
        }
      }
      for (const s of [0, 1]) {
        c.save();
        if (s) {
          c.translate(1024, 0);
          c.scale(-1, 1);
        }
        const grad = c.createLinearGradient(0, 0, 235, 0);
        grad.addColorStop(0, "#02dbffbe");
        grad.addColorStop(0.38, "#196eaa55");
        grad.addColorStop(1, "#154bff00");
        c.fillStyle = grad;
        c.fillRect(0, 0, 235, 1024);
        c.fillStyle = "#befaff";
        c.fillRect(22, 0, 6, 1024);
        c.fillStyle = "#7e83af";
        c.fillRect(348, 15, 7, 282);
        c.fillRect(348, 527, 7, 282);
        for (let j = 0; j < 16; j++) {
          c.fillStyle = j % 4 ? "#2fcde4" : "#c6f8fe";
          c.beginPath();
          c.moveTo(41, j * 64);
          c.lineTo(69, j * 64 + 25);
          c.lineTo(69, j * 64 + 44);
          c.lineTo(41, j * 64 + 19);
          c.fill();
        }
        c.restore();
      }
      c.fillStyle = "#969fc5";
      c.font = "bold 15px monospace";
      c.fillText("RS // 01", 95, 108);
    });
  }
  // Join two profiles in the banked frame. Arc length also controls UV repeat.
  function ribbon(root, from, to, mat, repeat = 1, start = 0, end = length) {
    const count = Math.ceil(((end - start) / length) * path.length);
    const xyz = [],
      uv = [],
      index = [];
    for (let i = 0; i <= count; i++) {
      const d = start + ((end - start) * i) / count;
      const { p, right, up } = frameAt(d);
      for (const [j, [x, y]] of [from, to].entries()) {
        const v = p.clone().addScaledVector(right, x).addScaledVector(up, y);
        xyz.push(v.x, v.y, v.z);
        uv.push(j, (i / count) * repeat);
      }
      const k = i * 2;
      if (i < count) index.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    const material =
      typeof mat === "string"
        ? new T.MeshBasicMaterial({ color: mat, side: T.DoubleSide })
        : mat;
    mesh(root, geo, material);
  }
  function road(root) {
    ribbon(root, [-width, 0], [width, 0], asphalt(), 79);
    ribbon(root, [-9.1, -1.1], [9.1, -1.1], "#252850");
    for (const s of [-1, 1]) {
      const x = width * s;
      ribbon(root, [x, 0], [x + s * 0.43, 1.24], "#273051");
      ribbon(root, [x, 0.04], [x + s * 0.08, 0.26], spec.light);
      ribbon(root, [x + s * 0.34, 1.1], [x + s * 0.43, 1.29], spec.rail);
      ribbon(root, [x + s * 0.43, 1.29], [x + s * 0.9, 1.29], "#96ffff");
      ribbon(root, [x + s * 0.9, 1.29], [x + s * 0.6, -1.11], "#433476");
      ribbon(root, [x + s * 0.94, 0.72], [x + s * 0.94, 1], "#37dfeb");
    }
    for (let d = 0; d < length; d += 8) {
      const a = place(root, d);
      for (const s of [-1, 1]) {
        box(a, d % 24 ? ice : rose, 8.52 * s, 0.65, 0, 0.081, 0.29, 5.6);
        box(a, steel, 9.24 * s, 0.36, 0, 1.03, 2.1, 0.64);
      }
    }
  }
  function sign(label, sub, color) {
    return paint(1024, 176, (c) => {
      c.fillStyle = "#161132";
      c.fillRect(0, 0, 1024, 176);
      c.fillStyle = color;
      c.fillRect(0, 0, 1024, 6);
      c.fillRect(0, 170, 1024, 6);
      for (let x = 0; x < 3; x++)
        for (let y = 0; y < 4; y++) {
          c.fillStyle = (x + y) % 2 ? color : "#362651";
          c.fillRect(12 + x * 40, 8 + y * 40, 40, 40);
          c.fillRect(892 + x * 40, 8 + y * 40, 40, 40);
        }
      c.textAlign = "center";
      c.font = "italic 900 91px Pop, sans-serif";
      c.fillStyle = "#f9ffff";
      c.fillText(label, 512, 100, 710);
      c.font = "900 30px Round, sans-serif";
      c.fillStyle = color;
      c.fillText(sub, 512, 148, 710);
    });
  }
  function arch(root, d, text, sub, color) {
    const g = place(root, d);
    for (const s of [-1, 1]) {
      if (!piece(g, "MachPylon", s * 9.45, 0, 0, 1, "metal")) {
        box(g, steel, s * 9.38, 4, 0, 1.6, 8.1, 1.3);
        box(g, carbon, s * 9.25, 4, 0.72, 1.31, 7.44, 0.23);
        box(g, cyan, s * 9, 4, 0.9, 0.16, 7, 0.13);
        box(g, rose, s * 9.65, 4, 0.9, 0.18, 7, 0.13);
      }
      const wing = box(g, ice, s * 8, 7.2, 0, 4, 0.48, 1.21);
      wing.rotation.z = -s * 0.69;
    }
    box(g, carbon, 0, 9.61, 0, 22.3, 3.54, 1.4);
    mesh(
      g,
      new T.PlaneGeometry(22, 3.42),
      sign(text, sub, color),
      0,
      9.6,
      0.72,
    );
  }
  function gates(root) {
    arch(
      root,
      22,
      spec.name.toUpperCase(),
      "R O C K E T S H E E P    / /    0 1",
      "#26fff6",
    );
    arch(
      root,
      length * 0.312,
      spec.sections[1].toUpperCase(),
      "S E C T O R    / /    0 2",
      "#ff68bd",
    );
    arch(
      root,
      length * 0.665,
      spec.sections[2].toUpperCase(),
      "S E C T O R    / /    0 3",
      "#ffe960",
    );
    const start = place(root, 0);
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 2; j++)
        box(
          start,
          (i + j) % 2 ? ice : carbon,
          (i - 11.5) * 0.695,
          0.05,
          j * 0.69,
          0.695,
          0.05,
          0.69,
        );
    for (const [d, x, type] of items) {
      const pad = type === "pad",
        jump = type === "ramp",
        g = place(root, d, x);
      const accent = pad ? cyan : jump ? lemon : rose;
      box(g, accent, 0, 0.094, 0, 4.62, 0.06, 6.69);
      box(
        g,
        pad ? "!#017792" : jump ? "!#e75423" : "!#b21e76",
        0,
        0.148,
        0,
        4.31,
        0.062,
        6.36,
      );
      if (type === "cell") {
        for (const s of [-1, 1])
          box(
            g,
            ice,
            0,
            0.195,
            0,
            s === 1 ? 0.92 : 3,
            0.042,
            s === 1 ? 3 : 0.92,
          );
        const gem = mesh(g, new T.OctahedronGeometry(1.02), rose, 0, 1.73, 0);
        gem.scale.y = 1.27;
        ring(g, ice, 0, 1.69, 0, 1.27, 0.064);
      } else {
        for (let j = -1; j < 2; j++)
          for (const s of [-1, 1]) {
            const v = box(
              g,
              jump ? lemon : ice,
              s * 0.87,
              0.243,
              1.86 * j,
              2.23,
              0.084,
              0.63,
            );
            v.rotation.y = -s * 0.58;
          }
        if (jump)
          for (const s of [-1, 1])
            box(g, lemon, s * 2.15, 0.42, 0, 0.23, 0.62, 6.21);
      }
    }
    // Repeating arrow boards face oncoming riders on the outside of each bend.
    for (let d = 20; d < length; d += 13) {
      const bend = bendAt(d + 8);
      if (Math.abs(bend) < 0.43) continue;
      const s = Math.sign(bend);
      const g = place(root, d, -s * 9.94, 2.58);
      g.rotateY(s * 0.78);
      box(g, carbon, 0, 0, 0, 5.91, 2.47, 0.38);
      for (let i = -1; i < 2; i++)
        for (let k of [-1, 1]) {
          const b = box(
            g,
            Math.abs(bend) > 0.76 ? lemon : cyan,
            i * 1.72,
            k * 0.48,
            0.23,
            1.38,
            0.35,
            0.08,
          );
          b.rotation.z = -s * k * 0.84;
        }
    }
  }
  // Arched tunnel, interrupted at the outer edge to reveal the skyline.
  function tube(root) {
    for (let i = 0; i < 8; i++) {
      const edge = (k) => [
        Math.cos((k * Math.PI) / 8) * 10.25,
        Math.sin((k * Math.PI) / 8) * 10.25 + 0.41,
      ];
      if (i === 1 || i === 6) continue;
      ribbon(
        root,
        edge(i),
        edge(i + 1),
        i % 2 ? "#462659" : "#2e2050",
        1,
        length * 0.327,
        length * 0.432,
      );
    }
    for (let d = length * 0.326; d <= length * 0.434; d += 9) {
      const g = place(root, d, 0, 0.45);
      ring(g, steel, 0, 0, 0, 10.48, 0.57);
      ring(g, d % 2 ? rose : cyan, 0, 0, 0.18, 9.91, 0.163);
    }
    for (let d = length * 0.206; d < length * 0.259; d += 13)
      ring(place(root, d), lemon, 0, 0, 0, 11.44, 0.165);
  }
  function skyline(root) {
    let seed = 57;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const windows = ["#71edff", "#ffa1ef", "#968fff"].map((tint) =>
      paint(128, 512, (c) => {
        c.fillStyle = "#242150";
        c.fillRect(0, 0, 128, 512);
        for (let y = 0; y < 512; y += 12)
          for (let x = 4; x < 128; x += 16) {
            c.fillStyle =
              rand() < 0.23 ? tint : rand() < 0.4 ? "#524786" : "#322963";
            c.fillRect(x, y, 11, 6);
          }
      }),
    );
    const geo = new T.BoxGeometry();
    for (let i = 0; i < 440; i++) {
      const x = rand() * 510 - 248,
        z = rand() * 600 - 264;
      const w = 6 + rand() * 12;
      const nearest = path.reduce(
        (n, a) => Math.min(n, (a.p.x - x) ** 2 + (a.p.z - z) ** 2),
        Infinity,
      );
      if (nearest < (w * 0.73 + 17) ** 2) continue;
      const high = -27 + rand() * 106;
      const height = high + 108;
      const b = mesh(root, geo, windows[i % 3], x, high - height / 2, z);
      b.scale.set(w, height, w);
      box(root, steel, x, high, z, w + 0.14, 1.83, w + 0.14);
      box(
        root,
        i % 2 ? cyan : rose,
        x,
        high - 1.42,
        z,
        w + 0.27,
        0.64,
        w + 0.27,
      );
      if (i % 4 === 0) {
        box(root, steel, x, high + 5, z, 0.43, 11, 0.43);
        ball(root, rose, x, high + 10.55, z, 0.56);
      }
    }
    for (let d = 0; d < length; d += 41) {
      const { p } = frameAt(d);
      box(root, "#322c56", p.x, p.y - 55, p.z, 2.92, 106, 2.92);
    }
  }

  function terrain(root) {
    let seed = 315 + course.id;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rock = new T.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 330; i++) {
      const x = rand() * 584 - 292,
        z = rand() * 588 - 284,
        h = rand() * 54;
      const near = path.some(
        (a) => (a.p.x - x) ** 2 + (a.p.z - z) ** 2 < 32 ** 2,
      );
      if (near) continue;
      const y = rand() * 62 - 54;
      if (spec.land === "crystal") {
        for (let k = -1; k <= 1; k++) {
          const m = cyl(
            root,
            ["#357bdf", "#99faff", "#536bc7"][k + 1],
            x + k * 5,
            y,
            z,
            0,
            45 + h * (k ? 0.7 : 1),
            8,
          );
          m.rotation.z = k * 0.22;
        }
      } else if (spec.land === "grove") {
        cyl(root, "#a65087", x, y - 32, z, 1.72, 74);
        for (let k = -1; k <= 1; k++)
          ball(
            root,
            ["#ea65ba", "#ffcf9f", "#3ddfbd"][k + 1],
            x + 5 * k,
            y + 7 - 3 * Math.abs(k),
            z,
            6.6,
            10,
            6.6,
          );
        if (i % 4 === 0) star(root, x, y + 20, z, 3.8, lemon);
      } else if (spec.land === "sun") {
        const m = mesh(root, rock, i % 2 ? "#873a51" : "#38143b", x, y, z);
        m.scale.set(12, h + 12, 12);
        if (i % 3 === 0)
          ring(root, lemon, x, y + 18, z, 13, 0.44).rotation.x = 1.55;
      } else {
        for (let k = -1; k <= 1; k++)
          mesh(
            root,
            rock,
            ["#ff785f", "#ffbd87", "#ca4564"][k + 1],
            x + 7 * k,
            y - k * k * 3,
            z,
          ).scale.set(12, 9, 13);
      }
    }
    for (let d = 0; d < length; d += 42) {
      const g = place(root, d);
      const s = d % 84 ? 1 : -1;
      if (spec.land === "clouds") {
        for (let j = 0; j < 4; j++)
          box(
            g,
            ice,
            s * (15 + (j % 2) * 2),
            5 + j * 5.2,
            0,
            0.51,
            5.92,
            0.51,
          ).rotation.z = j % 2 ? 0.39 : -0.39;
      } else if (spec.land === "sun") {
        ring(g, d % 84 ? lemon : rose, 0, 0.22, 0, 12.5, 0.36);
      } else if (spec.land === "grove") {
        cyl(g, ice, s * 12, 4, 0, 0.29, 9);
        ball(g, d % 84 ? cyan : rose, s * 12, 9, 0, 2.1, 2.1, 0.79);
        ring(g, ice, s * 12, 9, 0.69, 1.14, 0.18);
      } else {
        cyl(g, cyan, s * 12, 4, 0, 0.08, 12, 1.2).rotation.z = -s * 0.18;
      }
    }
  }
  const root = group(parent);
  road(root);
  gates(root);
  tube(root);
  if (!course.id) skyline(root);
  else terrain(root);
  batch(root);
  return root;
}
