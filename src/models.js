import * as T from "../assets/three.module.min.js";
export { T };
const small = new T.SphereGeometry(1, 12, 9),
  sphere = new T.SphereGeometry(1, 22, 16),
  cube = new T.BoxGeometry(),
  mats = new Map();
export function group(p, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(p, geo, c, x = 0, y = 0, z = 0) {
  if (typeof c === "string") {
    if (!mats.has(c))
      mats.set(
        c,
        c.startsWith("!")
          ? new T.MeshBasicMaterial({ color: c.slice(1) })
          : new T.MeshStandardMaterial({ color: c, roughness: 0.36 }),
      );
    c = mats.get(c);
  }
  let m = new T.Mesh(geo, c);
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
export function ball(p, c, x, y, z, a, b = a, d = a) {
  let m = mesh(p, Math.max(a, b, d) < 0.36 ? small : sphere, c, x, y, z);
  m.scale.set(a, b, d);
  return m;
}
export function box(p, c, x, y, z, a, b, d) {
  let m = mesh(p, cube, c, x, y, z);
  m.scale.set(a, b, d);
  return m;
}
// Share identical geometries so static rooms can instance repeated props.
const geometries = new Map();
function geometry(key, create) {
  if (!geometries.has(key)) geometries.set(key, create());
  return geometries.get(key);
}
export function ring(p, c, x, y, z, r, w) {
  return mesh(
    p,
    geometry("ring/" + r + "/" + w, () => new T.TorusGeometry(r, w, 12, 48)),
    c,
    x,
    y,
    z,
  );
}
export function cyl(p, c, x, y, z, r, h, b = r) {
  return mesh(
    p,
    geometry(
      "cyl/" + r + "/" + b + "/" + h,
      () => new T.CylinderGeometry(r, b, h, 36),
    ),
    c,
    x,
    y,
    z,
  );
}
export function line(p, c, points, w) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a))),
      20,
      w,
      8,
    ),
    c,
  );
}
export const gold = "#ffad20",
  red = "#ff163e",
  white = "#fffafa",
  ink = "#30152c";
export function star(p, x, y, z, r, c = "#ffca16") {
  let s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    let a = (i * Math.PI) / 5,
      k = i % 2 ? 0.51 : 1;
    s[i ? "lineTo" : "moveTo"](k * Math.sin(a), k * Math.cos(a));
  }
  s.closePath();
  let m = mesh(
    p,
    geometry(
      "star",
      () =>
        new T.ExtrudeGeometry(s, {
          depth: 0.15,
          bevelThickness: 0.14,
          bevelSize: 0.12,
          bevelSegments: 4,
        }),
    ),
    c,
    x,
    y,
    z,
  );
  m.scale.setScalar(r);
  return m;
}
// Batch repeated opaque geometry locally, leaving animated joints independent.
export function batch(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.material.transparent || o.isInstancedMesh) return;
    let id = o.geometry.uuid + o.material.uuid;
    if (!sets.has(id)) sets.set(id, []);
    sets.get(id).push(o);
  });
  for (let list of sets.values()) {
    if (list.length < 2) continue;
    let m = new T.InstancedMesh(
      list[0].geometry,
      list[0].material,
      list.length,
    );
    list.forEach((o, i) => {
      m.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      o.removeFromParent();
    });
    root.add(m);
  }
}
export function sheep(p, style = "pilot") {
  const g = group(p),
    body = group(g),
    head = group(g, 0, 1.04, 0.08),
    eyes = group(head),
    wool = group(head);
  const cream = style === "horns" ? "#ffde82" : white,
    skin = "#ffa879";
  ball(body, cream, 0, 0, 0, 0.81, 0.82, 0.71);
  for (let i = 0; i < 14; i++) {
    let a = (i * Math.PI) / 7;
    ball(
      body,
      cream,
      0.65 * Math.sin(a),
      0.22 * Math.cos(3 * a),
      0.53 * Math.cos(a),
      0.26,
    );
  }
  ball(wool, cream, 0, 0.02, 0, 1.07, 1, 0.92);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 15; i++) {
      let a = ((i + j * 0.5) * Math.PI * 2) / 15,
        r = 0.29 + 0.06 * Math.sin(17 * a + j);
      ball(
        wool,
        cream,
        (j === 0 ? 0.81 : 0.91) * Math.sin(a),
        0.87 * Math.cos(a),
        0.48 - j * 0.47,
        r,
        r * 1.08,
        r,
      );
    }
  ball(head, skin, 0, -0.045, 0.64, 0.845, 0.76, 0.495);
  for (let i = -2; i <= 2; i++)
    ball(
      wool,
      cream,
      i * 0.29,
      0.67 - i * i * 0.033,
      0.795 - Math.abs(i) * 0.055,
      0.245 + 0.044 * Math.cos(i * 4),
    );
  ball(wool, cream, -0.08, 0.82, 0.96, 0.29, 0.26, 0.23);
  const arms = [],
    feet = [];
  for (let s of [-1, 1]) {
    const ear = group(head, s * 1.05, 0.05, 0.22);
    ear.rotation.z = -s * 0.39;
    ball(ear, skin, s * 0.22, 0, 0, 0.49, 0.246, 0.18);
    ball(ear, "#ff647c", s * 0.26, 0.01, 0.095, 0.34, 0.155, 0.095);
    const eye = group(eyes, s * 0.344, 0.015, 1.07);
    eye.rotation.y = s * 0.23;
    ball(eye, ink, 0, 0, 0, 0.145, 0.2, 0.087);
    ball(eye, "#71352c", 0, -0.095, 0.045, 0.099, 0.085, 0.043);
    ball(eye, "!#ffffff", -0.041, 0.076, 0.081, 0.053);
    ball(eye, "!#ffffff", 0.052, -0.06, 0.084, 0.023);
    ball(
      head,
      "#ff6178",
      s * 0.527,
      -0.207,
      1.002,
      0.145,
      0.079,
      0.032,
    ).rotation.y = s * 0.5;
    line(
      head,
      ink,
      [
        [s * 0.21, 0.282, 1.085],
        [s * 0.31, 0.33, 1.056],
        [s * 0.41, 0.309, 1.02],
      ],
      0.025,
    );
    const arm = group(g, s * 0.685, 0.08, 0.36);
    arms.push(arm);
    ball(arm, cream, 0, -0.18, 0.15, 0.235, 0.355, 0.24);
    ball(arm, ink, 0, -0.394, 0.24, 0.18, 0.194, 0.18);
    if (style === "walker") {
      const foot = group(g, s * 0.34, -0.44, 0);
      ball(foot, cream, 0, -0.045, 0, 0.225, 0.245, 0.21);
      ball(foot, ink, 0, -0.247, 0.01, 0.216, 0.156, 0.246);
      feet.push(foot);
    } else ball(body, ink, s * 0.56, -0.52, 0.47, 0.216, 0.237, 0.242);
    if (style === "horns") {
      ring(head, gold, s * 1.02, 0.34, 0.59, 0.395, 0.158);
      ball(head, gold, s * 0.98, 0.28, 0.59, 0.19);
    }
    if (style === "club") {
      box(head, ink, s * 0.34, 0.02, 1.15, 0.62, 0.34, 0.102);
      box(head, white, s * 0.34 - 0.1, 0.08, 1.21, 0.087, 0.089, 0.015);
      box(head, white, s * 0.34, 0.0, 1.21, 0.087, 0.089, 0.015);
      box(head, ink, 0, 0.06, 1.16, 0.19, 0.09, 0.08);
    }
    if (style === "cool") {
      ring(head, gold, s * 0.34, 0.02, 1.155, 0.3, 0.04);
      ball(head, "#262067", s * 0.34, 0.02, 1.15, 0.297, 0.29, 0.04);
      ball(
        head,
        "!#70edff",
        s * 0.34 - 0.1,
        0.1,
        1.19,
        0.084,
        0.038,
        0.02,
      ).rotation.z = 0.6;
    }
  }
  ball(head, "#622134", 0, -0.265, 1.112, 0.135, 0.122, 0.037);
  ball(head, "#ff5577", 0, -0.315, 1.137, 0.085, 0.052, 0.022);
  for (let s of [-1, 1])
    line(
      head,
      "#561c2d",
      [
        [0, -0.14, 1.152],
        [s * 0.092, -0.216, 1.143],
        [s * 0.19, -0.18, 1.116],
      ],
      0.019,
    );
  ball(head, "#71283b", 0, -0.113, 1.146, 0.085, 0.053, 0.04);
  ring(body, red, 0, 0.32, 0, 0.76, 0.122).rotation.x = Math.PI / 2;
  star(body, 0, 0.179, 0.86, 0.161);
  if (style === "lab") {
    cyl(head, "#22e2ef", 0, 1.14, 0, 0.58, 0.21);
    ball(head, gold, 0, 1.38, 0, 0.21);
  }
  if (style === "walker") {
    for (let s of [-1, 1]) {
      let pack = group(body, s * 0.3, -0.03, -0.657);
      cyl(pack, white, 0, 0, 0, 0.233, 0.68);
      cyl(pack, red, 0, 0.47, 0, 0.028, 0.33, 0.238);
      cyl(pack, gold, 0, -0.31, 0, 0.263, 0.102);
      cyl(pack, ink, 0, -0.43, 0, 0.152, 0.151, 0.215);
    }
    star(body, 0, -0.06, -0.856, 0.252);
  }
  if (style === "club") {
    ring(body, gold, 0, 0.03, 0.87, 0.19, 0.052);
    ball(body, gold, 0, 0.03, 0.87, 0.178, 0.178, 0.038);
  }
  batch(body);
  batch(wool);
  g.animate = (t, wave, stride = null) => {
    feet.forEach((f, i) => {
      f.rotation.x =
        stride === null ? 0 : Math.sin(stride + i * Math.PI) * 0.82;
      arms[i].rotation.x = -f.rotation.x * 0.66;
    });
    head.rotation.z = 0.075 * Math.sin(t * 1.5);
    eyes.scale.y = 1 - 0.97 * Math.pow(Math.max(0, Math.cos(t * 2)), 140);
    arms[0].rotation.z = wave ? -1.94 + 0.28 * Math.sin(t * 5) : -0.32;
    arms[1].rotation.z = 0.32 + 0.12 * Math.sin(t * 3);
  };
  return g;
}
export function pilot(p) {
  let g = group(p),
    rocket = group(g, 0, -1.03, 0);
  const hull = group(rocket);
  hull.rotation.z = -Math.PI / 2;
  ball(hull, "#eaf6ff", 0, 0, 0, 0.744, 1.87, 0.744);
  let pts = [];
  for (let i = 0; i <= 24; i++) {
    let u = i / 24;
    pts.push(new T.Vector2(0.648 * (1 - u ** 1.65), 0.98 + 1.21 * u));
  }
  mesh(hull, new T.LatheGeometry(pts, 48), red);
  for (let [y, r, c, w] of [
    [0.98, 0.647, gold, 0.045],
    [-1.21, 0.57, red, 0.105],
    [-1.47, 0.47, gold, 0.052],
  ])
    ring(hull, c, 0, y, 0, r, w).rotation.x = Math.PI / 2;
  cyl(hull, "#504496", 0, -1.59, 0, 0.395, 0.37, 0.53);
  for (let s of [-1, 1])
    ball(rocket, red, -1.28, s * 0.56, 0, 0.74, 0.205, 0.157).rotation.z =
      -s * 0.52;
  ball(rocket, red, -1.32, -0.22, 0.47, 0.67, 0.156, 0.17).rotation.z = 0.23;
  ring(rocket, gold, 0.26, 0, 0.725, 0.383, 0.081);
  ball(rocket, "#128dff", 0.26, 0, 0.732, 0.364, 0.364, 0.151);
  ball(rocket, "!#86faff", 0.17, 0.115, 0.869, 0.134, 0.061, 0.03).rotation.z =
    0.62;
  for (let i = 0; i < 8; i++)
    ball(
      rocket,
      white,
      0.26 + 0.38 * Math.cos(i * 0.785),
      0.38 * Math.sin(i * 0.785),
      0.81,
      0.022,
    );
  let flame = group(rocket, -1.74, 0, 0);
  for (let i = 0; i < 3; i++)
    ball(
      flame,
      ["!#ff5b24", "!#ffbd12", "!#fff69e"][i],
      -0.61 - i * 0.13,
      0,
      i * 0.16,
      0.98 + i * 0.16,
      0.423 - i * 0.094,
      0.33 - i * 0.064,
    );
  let rider = sheep(g);
  rider.position.set(-0.27, -0.015, 0);
  rider.rotation.y = 0.27;
  g.animate = (t) => {
    rider.animate(t, true);
    flame.scale.x = 1 + 0.1 * Math.sin(t * 22);
  };
  return g;
}
