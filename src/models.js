import { piece, available } from "./atelier.js?v=04dc00b1f09e";
import { vivaOutfit } from "./mahdiya.js?v=9698ad1501e7";
import { creature } from "./wild.js?v=065088391fbe";
import * as T from "../assets/three.module.min.js?v=f7cee3c75334";
export { T };
import { small, sphere, hasDetail } from "./detail.js?v=2fe475c08b80";
// Plain colour materials can share a draw call via linear instance colours.
// Bespoke shaders, animated uniforms and mapped surfaces keep their own material.
const plain = new WeakSet();
const whitePaint = new T.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.36,
});
const whiteGlow = new T.MeshBasicMaterial({ color: 0xffffff });
const cube = new T.BoxGeometry(),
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
    plain.add(c);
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
    geometry(
      "ring/" + r + "/" + w,
      () => new T.TorusGeometry(r, w, w < 0.09 ? 7 : 10, r < 0.35 ? 24 : 48),
    ),
    c,
    x,
    y,
    z,
  );
}
export function cyl(p, c, x, y, z, r, h, b = r) {
  if (r === b && r > 0) {
    const sides = r < 0.22 ? 14 : r < 0.85 ? 24 : 36;
    const unit = geometry(
      "unit/" + sides,
      () => new T.CylinderGeometry(1, 1, 1, sides),
    );
    const part = mesh(p, unit, c, x, y, z);
    part.scale.set(r, h, r);
    return part;
  }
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
  if (c === "#ffca16" || c === gold) {
    const cameo = piece(p, "OrbitStar", x, y, z, r, "metal");
    if (cameo) return cameo;
  }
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
    const paint = plain.has(o.material)
      ? o.material.isMeshBasicMaterial
        ? whiteGlow
        : whitePaint
      : o.material;
    let id = o.geometry.uuid + paint.uuid;
    // Keep far islands out of the plaza's instance bounds.
    if (hasDetail(o.geometry)) {
      const local = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const cell = (n) => Math.round(n / 22);
      id += "/" + cell(local.elements[12]) + "/" + cell(local.elements[14]);
    }
    if (!sets.has(id)) sets.set(id, []);
    sets.get(id).push(o);
  });
  for (let list of sets.values()) {
    if (list.length < 2) continue;
    const base = list[0].material;
    const painted = plain.has(base);
    const material = painted
      ? base.isMeshBasicMaterial
        ? whiteGlow
        : whitePaint
      : base;
    let m = new T.InstancedMesh(list[0].geometry, material, list.length);
    const sizes = hasDetail(m.geometry) ? new Float32Array(list.length) : null;
    list.forEach((o, i) => {
      const transform = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      if (sizes)
        sizes[i] =
          transform.getMaxScaleOnAxis() *
          (o.geometry.boundingSphere?.radius ?? 1);
      if (painted) m.setColorAt(i, o.material.color);
      m.setMatrixAt(i, transform);
      o.removeFromParent();
    });
    if (sizes) m.userData.radii = sizes;
    root.add(m);
  }
}
// A soft baked footprint under a group of props in one draw per island.
let diffuseStamp, stampPlane;
export function footprints(parent, areas) {
  if (!diffuseStamp) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 96;
    const paint = tile.getContext("2d"),
      grad = paint.createRadialGradient(48, 48, 1, 48, 48, 48);
    grad.addColorStop(0, "#090423d1");
    grad.addColorStop(0.42, "#0b05237e");
    grad.addColorStop(1, "#12092100");
    paint.fillStyle = grad;
    paint.fillRect(0, 0, 96, 96);
    const map = new T.CanvasTexture(tile);
    map.colorSpace = T.SRGBColorSpace;
    diffuseStamp = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    });
    stampPlane = new T.PlaneGeometry(2, 2);
  }
  const shade = new T.InstancedMesh(stampPlane, diffuseStamp, areas.length);
  const tmp = new T.Object3D();
  areas.forEach(([x, z, rx, rz, a = 0], i) => {
    tmp.rotation.set(-Math.PI / 2, a, 0, "YXZ");
    tmp.position.set(x, 0.033, z);
    tmp.scale.set(rx, rz, 1);
    tmp.updateMatrix();
    shade.setMatrixAt(i, tmp.matrix);
  });
  parent.add(shade);
}
// Fabric shading with a fine fibre grain and a soft rim on the curls.
const fleece = new T.MeshStandardMaterial({ color: "#fff6e9", roughness: 1 });
fleece.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 outgoingLight=outgoingLight*(.89+.13*grain)+vec3(.21,.125,.095)*edge;
 #include <opaque_fragment>`,
  );
};
const metal = new T.MeshStandardMaterial({
  color: "#ffad14",
  roughness: 0.245,
  metalness: 0.27,
});
function curl(parent, s) {
  // Taper the horn continuously along its spiral, with ridges across the grain.
  const path = new T.CatmullRomCurve3(
    Array.from({ length: 42 }, (_, i) => {
      const t = i / 41,
        a = 2.79 - t * 5.45;
      return new T.Vector3(
        s * (1.07 + (0.66 - 0.34 * t) * Math.cos(a)),
        0.3 + (0.76 - 0.41 * t) * Math.sin(a),
        0.24 + 0.65 * t,
      );
    }),
  );
  const geo = geometry("horn" + s, () => {
    const tube = new T.TubeGeometry(path, 112, 1, 16),
      pos = tube.attributes.position,
      v = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const u = Math.floor(i / 17) / 112,
        origin = path.getPointAt(u);
      const r =
        (0.305 - 0.265 * u ** 1.48) *
        (1 - 0.105 * Math.pow(Math.sin(u * 19 * Math.PI), 10));
      v.fromBufferAttribute(pos, i).sub(origin).multiplyScalar(r).add(origin);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    tube.computeVertexNormals();
    return tube;
  });
  mesh(parent, geo, metal);
}
function bolt(arm) {
  const shape = new T.Shape();
  [
    [-0.12, 0.08],
    [0.22, 0.72],
    [0.028, 0.72],
    [0.26, 1.51],
    [-0.37, 0.54],
    [-0.13, 0.54],
  ].forEach(([x, y], i) => shape[i ? "lineTo" : "moveTo"](x, y));
  shape.closePath();
  const zap = group(arm);
  zap.rotation.z = -0.264;
  zap.rotation.x = 0.52;
  zap.scale.setScalar(1.2);
  mesh(
    zap,
    geometry(
      "zap",
      () =>
        new T.ExtrudeGeometry(shape, {
          depth: 0.07,
          bevelSegments: 2,
          bevelSize: 0.034,
          bevelThickness: 0.03,
        }),
    ),
    "#008aff",
    0,
    0,
    -0.12,
  );
  const core = mesh(
    zap,
    geometry("glowbolt", () => new T.ShapeGeometry(shape)),
    "!#afffff",
  );
  core.position.z = 0.002;
  return zap;
}
function frames(head, s, style) {
  const lens = group(head, s * 0.385, 0.105, 1.11);
  lens.rotation.y = s * 0.19;
  const party = style === "party",
    pixel = style === "god" || style === "club";
  if (pixel) {
    box(lens, "#100d21", 0, 0.055, 0, 0.774, 0.32, 0.115);
    box(lens, "#100d21", 0, -0.127, 0, 0.595, 0.092, 0.113);
    box(lens, "#100d21", 0, -0.192, 0, 0.404, 0.068, 0.11);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++)
        box(
          lens,
          "!#fffafa",
          -0.258 + i * 0.087 + j * 0.169,
          0.132 - i * 0.087,
          0.063,
          0.087,
          0.087,
          0.017,
        );
  } else {
    const frame = party ? "#00fbff" : "#ffce17";
    const glass = geometry("glasses", () => {
      let sh = new T.Shape();
      sh.moveTo(-0.344, 0.185);
      sh.quadraticCurveTo(-0.34, 0.29, 0, 0.29);
      sh.quadraticCurveTo(0.34, 0.29, 0.344, 0.185);
      sh.lineTo(0.298, -0.14);
      sh.quadraticCurveTo(0.25, -0.3, 0, -0.293);
      sh.quadraticCurveTo(-0.26, -0.3, -0.298, -0.14);
      sh.closePath();
      return new T.ExtrudeGeometry(sh, {
        depth: 0.04,
        bevelSegments: 3,
        bevelSize: 0.034,
        bevelThickness: 0.02,
      });
    });
    mesh(lens, glass, frame);
    mesh(lens, glass, "#251346", 0, 0, 0.06).scale.set(0.85, 0.81, 0.56);
    box(lens, frame, -s * 0.345, 0.13, 0, 0.18, 0.124, 0.12);
    if (party) star(lens, 0, 0, 0.108, 0.218, "#ff1591");
    else
      ball(
        lens,
        "#975eaa",
        -0.126,
        0.119,
        0.108,
        0.114,
        0.023,
        0.013,
      ).rotation.z = 0.22;
  }
  box(
    head,
    pixel ? "#110e23" : party ? "#11dcee" : gold,
    s * 0.834,
    0.164,
    0.66,
    0.095,
    0.105,
    0.87,
  );
}
function partyCap(head) {
  for (let i = 0; i < 6; i++)
    ball(
      head,
      ["#00e7f3", "#ff258d", "#ffbf22"][i % 3],
      0.34 + i * 0.196,
      1.176 + 0.29 * Math.sin(i * 0.72),
      -0.12,
      0.66 - i * 0.08,
      0.37 - i * 0.032,
      0.61 - i * 0.07,
    );
  for (let j = 0; j < 7; j++)
    ball(
      head,
      fleece,
      1.49 + 0.166 * Math.sin(j),
      1.022 + 0.175 * Math.cos(j),
      -0.079,
      0.177,
    );
}
function grin(head, crazy) {
  const mouth = group(head, 0, -0.36, 1.11);
  ball(mouth, "#421128", 0, 0, 0, 0.384, 0.31, 0.093);
  ball(mouth, "#ff2467", 0, -0.155, 0.077, 0.222, 0.12, 0.038);
  if (crazy)
    ball(mouth, "#ff3e80", -0.08, -0.28, 0.157, 0.15, 0.25, 0.056).rotation.z =
      -0.42;
  for (let s of [-1, 1]) {
    ball(mouth, "#fff7e2", s * 0.131, 0.148, 0.096, 0.145, 0.092, 0.047);
    cyl(mouth, white, s * 0.265, 0.062, 0.105, 0.062, 0.154, 0.009);
  }
}
const woolen = new Map();
function dyed(color) {
  if (!woolen.has(color)) {
    const m = fleece.clone();
    m.color.set(color);
    m.onBeforeCompile = fleece.onBeforeCompile;
    woolen.set(color, m);
  }
  return woolen.get(color);
}
function ornaments(head, body, w) {
  const c = w.color,
    a = w.look;
  const pole = (x, y, z, dx, dy, dz, r, col) => {
    const o = cyl(
      head,
      col,
      x + dx / 2,
      y + dy / 2,
      z + dz / 2,
      r,
      Math.hypot(dx, dy, dz),
      r * 1.6,
    );
    o.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(dx, dy, dz).normalize(),
    );
  };
  const gem = (x, y, z, r, col) => {
    const m = mesh(
      head,
      geometry("gem", () => new T.OctahedronGeometry(1)),
      col,
      x,
      y,
      z,
    );
    m.scale.set(r, 1.56 * r, r);
    return m;
  };
  for (const s of [-1, 1]) {
    if (a === "bow") {
      ball(head, c, s * 0.35, 1.16, 0.19, 0.48, 0.325, 0.28).rotation.z =
        s * 0.32;
      ball(head, "#fff4d8", s * 0.43, 1.27, 0.39, 0.123);
    }
    if (a === "ice" || a === "gem") {
      for (let j = 1; j <= 2; j++)
        gem(
          s * j * 0.31,
          1.14 - 0.087 * j,
          0.22,
          0.29 - j * 0.04,
          j === 1 ? white : c,
        ).rotation.z = -s * j * 0.26;
      gem(1.38 * s, -0.18, 0.48, 0.122, c);
    }
    if (a === "bee") {
      pole(s * 0.26, 1, 0, s * 0.27, 0.54, 0.11, 0.041, ink);
      ball(head, ink, s * 0.53, 1.54, 0.11, 0.185);
      ball(
        body,
        "#c0faff",
        s * 0.89,
        0.19,
        -0.45,
        0.54,
        0.25,
        0.12,
      ).rotation.z = s * 0.54;
      ring(body, ink, 0, s * 0.12, 0, 0.82, 0.065).rotation.x = Math.PI / 2;
    }
    if (a === "leaf" || a === "bow" || a === "coral") {
      ball(
        head,
        a === "bow" ? "#fabbff" : "#69e547",
        s * 0.32,
        1.16,
        -0.05,
        0.48,
        0.16,
        0.245,
      ).rotation.z = s * 0.59;
    }
    if (a === "bat" || a === "flame") {
      for (let j = 0; j < 4; j++)
        ball(
          head,
          a === "bat" ? "#382251" : "#b5372c",
          s * (0.68 + j * 0.116),
          0.83 + j * 0.15,
          0.18,
          0.291 - j * 0.05,
          0.285 - j * 0.03,
          0.24 - j * 0.031,
        );
      if (a === "bat")
        for (let j = 0; j < 3; j++)
          ball(
            body,
            j % 2 ? "#7842b3" : "#492577",
            s * (0.78 + j * 0.26),
            -0.04 + j * 0.16,
            -0.32,
            0.23,
            0.49 - j * 0.066,
            0.115,
          ).rotation.z = -s * 0.55;
    }
    if (a === "coral") {
      pole(s * 0.52, 0.85, 0.25, s * 0.22, 0.8, 0, 0.095, c);
      for (let j = 0; j < 2; j++) {
        pole(
          s * (0.55 + j * 0.065),
          1 + j * 0.21,
          0.25,
          s * (j ? -0.25 : 0.45),
          0.34,
          0,
          0.066,
          c,
        );
        ball(
          head,
          "#fff1c8",
          s * (j ? 0.365 : 1),
          1.34 + j * 0.21,
          0.25,
          0.107,
        );
      }
    }
    if (a === "fins")
      for (let i = 0; i < 3; i++)
        ball(
          head,
          i % 2 ? white : c,
          s * (1.14 - i * 0.09),
          0.57 + i * 0.136,
          -0.095,
          0.44,
          0.126,
          0.116,
        ).rotation.z = s * (0.4 + i * 0.3);
    if (a === "thunder") {
      for (let j = 0; j < 3; j++)
        gem(
          s * (0.88 + j * 0.162),
          0.63 + j * 0.205,
          0.24,
          0.21 - j * 0.024,
          j % 2 ? gold : c,
        ).rotation.z = -s * 0.73;
    }
    if (a === "orbit" || a === "moon") {
      star(head, s * 0.84, 0.64, 0.76, 0.18, a === "moon" ? gold : c);
    }
    ball(head, c, s * 0.562, -0.164, 1.003, 0.106, 0.055, 0.046);
  }
  if (a === "bow") star(head, 0, 1.18, 0.55, 0.227);
  if (a === "leaf")
    for (let k = 0; k < 6; k++)
      ball(
        head,
        white,
        Math.cos(k * 1.047) * 0.25,
        1.29 + 0.25 * Math.sin(k * 1.047),
        0.38,
        0.165,
      );
  if (a === "leaf") ball(head, gold, 0, 1.29, 0.43, 0.19);
  if (a === "moon") {
    for (let j = 0; j < 16; j++) {
      let t = 0.71 + j * 0.32;
      ball(
        head,
        gold,
        0.399 * Math.cos(t),
        1.41 + 0.399 * Math.sin(t),
        0.1,
        0.048 + 0.085 * Math.sin((j / 15) * Math.PI),
      );
    }
    star(head, 0.21, 1.41, 0.2, 0.17, "!#ffebb0");
  }
  if (a === "fins")
    for (let i = 0; i < 4; i++)
      ball(
        head,
        c,
        0,
        1.28 - i * 0.09,
        0.34 - i * 0.27,
        0.118,
        0.334,
        0.22,
      ).rotation.x = -0.5;
  if (a === "ice" || a === "gem") gem(0, 1.27, 0.33, 0.31, c);
  if (a === "orbit") {
    ring(head, gold, 0, 1.32, 0, 0.72, 0.061).rotation.set(1.14, 0.11, -0.37);
    ball(head, c, 0, 1.35, 0, 0.382);
    ball(head, gold, 0.7, 1.34, 0.08, 0.134);
  }
  if (a === "thunder" || a === "flame") {
    for (let i = 0; i < 4; i++)
      gem(
        0.112 * i,
        1.03 + 0.171 * i,
        0.12,
        0.298 - 0.045 * i,
        i % 2 ? gold : c,
      ).rotation.z = -0.42;
  }
  star(body, 0, -0.013, 0.89, 0.178, c);
}
// Each relic is assembled once per pilot and moves with the hoof joint.
function relic(arm, slot, k) {
  const s = slot ? 1 : -1;
  const o = group(arm, s * 0.2, -0.55, 0.29);
  if (!slot && k >= 3) {
    const sw = group(o, -0.16, 0.06, 0.12);
    sw.rotation.z = 0.49;
    const gem = ["!#ff649c", "!#68f3ff", "!#bc8aff"][k - 3];
    cyl(sw, metal, 0, 0, 0, 0.071, 0.7);
    ball(sw, gold, 0, 0.27, 0, 0.41, 0.09, 0.11);
    ball(sw, gem, 0, 0.26, 0.09, 0.129);
    const prism = mesh(sw, new T.OctahedronGeometry(1), gem, 0, 1.05, 0);
    prism.scale.set(0.225, 0.84, 0.105);
    ball(sw, white, 0, 1.04, 0.082, 0.038, 0.58, 0.032);
    star(sw, 0, -0.3, 0, 0.165, gold);
    for (const j of [-1, 1])
      star(sw, j * 0.32, 0.355, 0, 0.13, k === 5 ? gem : gold);
  } else if (slot && k >= 3) {
    ring(o, gold, 0, 0.03, 0.13, 0.286, 0.054);
    star(o, 0, 0.03, 0.17, 0.27, k === 3 ? "!#ff7548" : "!#64fff3");
    for (let i = 0; i < 5; i++)
      ball(
        o,
        k === 3 ? "#ff568b" : gold,
        0.3 * Math.sin(i * 1.257),
        0.03 + 0.3 * Math.cos(i * 1.257),
        0.12,
        0.071,
      );
  } else if (!slot) {
    const wand = group(o, -0.18, 0.16, 0.06);
    wand.rotation.z = 0.45;
    cyl(wand, metal, 0, 0.34, 0, 0.063, 1.38);
    cyl(wand, "#562076", 0, 0, 0, 0.079, 0.52);
    ball(wand, gold, 0, -0.335, 0, 0.112);
    if (k === 1) {
      for (let j = 0; j <= 12; j++) {
        const t = 0.84 + j * 0.39;
        ball(
          wand,
          "!#95fbff",
          0.36 * Math.cos(t),
          1.33 + 0.36 * Math.sin(t),
          0,
          0.05 + 0.08 * Math.sin((j * Math.PI) / 12),
        );
      }
    } else {
      ring(wand, metal, 0, 1.27, 0, 0.33, 0.046);
      star(
        wand,
        0,
        1.27,
        0,
        k === 2 ? 0.52 : 0.39,
        k === 2 ? "!#ff7246" : "!#fff180",
      );
      ball(wand, "#ff6a3d", 0, 1.27, 0.09, 0.121);
    }
  } else if (k === 0) {
    ball(o, "#39eaff", 0, -0.086, 0, 0.228, 0.255, 0.212);
    cyl(o, white, 0, 0.16, 0, 0.109, 0.18);
    cyl(o, gold, 0, 0.29, 0, 0.105, 0.106);
    ring(o, gold, 0, 0.162, 0, 0.139, 0.028).rotation.x = Math.PI / 2;
  } else if (k === 1) {
    ring(o, metal, 0, 0.19, 0, 0.19, 0.033);
    ball(o, "!#ffed76", 0, -0.083, 0, 0.217, 0.268, 0.217);
    for (let s of [-1, 1]) cyl(o, metal, 0, -0.08 + s * 0.244, 0, 0.249, 0.09);
  } else {
    ball(o, "#6675ff", 0, 0, 0.18, 0.476, 0.547, 0.175);
    ring(o, gold, 0, 0, 0.207, 0.45, 0.05);
    star(o, 0, 0, 0.367, 0.297, "!#85fff4");
  }
  batch(o);
  return o;
}
// Looks this game does not know, in the wild creatures' shape: { wool, color
// (ornament), eyes, skin, look (an ornament kind) }. Fleecefall fills it
// with its newer pilots so the games it borrows from here draw each in its own
// colours; this game never adds to it.
export const extraLooks = new Map();
export function sheep(p, style = "god", walking = false) {
  const g = group(p),
    body = group(g),
    head = group(g, 0, 1.045, 0.085),
    eyes = group(head);
  const god = style === "god",
    crazy = style === "crazy",
    astro = style === "astro",
    lab = style === "lab",
    coat = style === "coat",
    party = style === "party";
  const shades = god || party || style === "sunny" || style === "club";
  const w = creature[style] || extraLooks.get(style);
  const skin = w
    ? w.skin ||
      (["orbit", "bat", "flame", "ice"].includes(w.look) ? "#583c67" : "#ffbf95")
    : crazy
      ? "#31314b"
      : coat
        ? "#a95339"
        : lab
          ? "#fff5dc"
          : party
            ? "#fff2dc"
            : "#ffab80";
  const cream = w ? dyed(w.wool) : fleece,
    hoof = crazy ? "#191930" : "#481d28";
  const sculpt = available("Crown"),
    dyecolor = w?.wool || "#fffaf3",
    ears = [];
  if (sculpt) {
    piece(body, "Coat", 0, 0, 0, 1, "wool", dyecolor);
    piece(head, "Crown", 0, 0, 0, 1, "wool", dyecolor);
    piece(head, "Face", 0, 0, 0, 1, "skin", skin);
  } else {
    ball(body, cream, 0, 0, 0, 0.785, 0.825, 0.659);
    for (let i = 0; i < 38; i++) {
      let y = 1 - (2 * (i + 0.5)) / 38,
        a = i * 2.4,
        r = Math.sqrt(1 - y * y);
      ball(
        body,
        cream,
        0.696 * r * Math.sin(a),
        y * 0.694,
        0.59 * r * Math.cos(a),
        0.215 + 0.05 * Math.sin(i * 9),
      );
    }
    ball(head, cream, 0, 0.05, 0, 1.025, 1, 0.902);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 17; i++) {
        let a = ((i + j * 0.48) * Math.PI * 2) / 17,
          r = 0.238 + 0.048 * Math.sin(i * 31.7 + j * 3),
          k = [0.81, 0.94, 0.88, 0.565][j];
        ball(
          head,
          cream,
          k * Math.sin(a),
          0.048 + k * Math.cos(a),
          0.59 - j * 0.431,
          r,
          r * 1.14,
          r,
        );
      }
    ball(head, skin, 0, -0.01, 0.636, 0.823, 0.787, 0.472);
    for (let i = -3; i <= 3; i++)
      ball(
        head,
        cream,
        i * 0.219,
        0.746 - i * i * 0.021,
        0.829 - Math.abs(i) * 0.041,
        0.22 + 0.051 * Math.cos(i * 4),
      );
    for (let i = -2; i <= 2; i++)
      ball(head, cream, i * 0.258, 0.941 - i * i * 0.019, 0.61, 0.232);
  }
  const smiling = (god || party) && piece(head, "Laugh");
  if (!smiling && (god || crazy || party)) grin(head, crazy);
  if (god) piece(head, "Horn", 0, 0, 0, 1, "metal");

  const arms = [],
    feet = [];
  for (const s of [-1, 1]) {
    const ear = group(head, s * 1.01, 0.072, 0.317);
    ear.rotation.z = s * (crazy || style === "sunny" ? 0.485 : -0.278);
    if (sculpt) {
      ears.push([ear, ear.rotation.z]);
      piece(ear, "Ear", 0, 0, 0, 1, "skin", skin).scale.x = s;
    } else {
      ball(ear, skin, s * 0.205, 0, 0, 0.532, 0.225, 0.153);
      ball(
        ear,
        crazy ? "#7b2459" : "#eb5460",
        s * 0.27,
        0.013,
        0.082,
        0.362,
        0.151,
        0.093,
      );
    }
    if (shades) frames(head, s, style);
    else if (!astro) {
      let eye = group(eyes, s * 0.366, 0.091, 1.051);
      eye.rotation.y = s * 0.235;
      if (crazy) {
        ball(eye, white, 0, 0, 0, 0.249);
        ball(eye, s === 1 ? "#ff1174" : "#00e6ff", -0.021, 0.036, 0.181, 0.14);
        ball(eye, ink, -0.027, 0.023, 0.257, 0.069);
      } else {
        ring(
          head,
          w?.eyes || w?.color || (lab ? "#44353f" : "#0a94d8"),
          s * 0.366,
          0.097,
          1.096,
          0.244,
          0.041,
        );
        ball(
          eye,
          w?.eyes || w?.color || (lab ? "#282636" : "#21eaff"),
          0,
          0,
          0,
          0.232,
          0.235,
          0.103,
        );
        if (!lab) ball(eye, "#131430", 0, 0, 0.073, 0.175, 0.183, 0.091);
      }
      ball(eye, "!#ffffff", -0.058, 0.088, crazy ? 0.315 : 0.16, 0.051);
    }
    if (god && !sculpt) curl(head, s);
    if (!smiling && (god || party || lab)) {
      ball(
        head,
        lab ? "#fff9e6" : "#ffe3bd",
        s * 0.157,
        -0.099,
        1.129,
        0.226,
        0.139,
        0.136,
      );
    }
    if (god)
      for (let i = 0; i < 5; i++)
        ball(
          head,
          cream,
          s * (0.554 - i * 0.124),
          -0.38 - i * 0.092,
          0.966 - i * 0.039,
          0.139,
          0.224,
          0.16,
        );
    const arm = group(g, s * 0.714, 0.132, 0.423);
    arms.push(arm);
    if (sculpt && !coat && !w && !crazy)
      piece(arm, "Mitten", 0, 0, 0, 1, "skin");
    else {
      ball(
        arm,
        coat ? "#574862" : cream,
        0,
        -0.225,
        0.143,
        0.213,
        0.416,
        0.207,
      );
      ball(arm, cream, 0, -0.369, 0.196, 0.231, 0.155, 0.235);
      ball(arm, hoof, 0, -0.539, 0.239, 0.181, 0.184, 0.198);
    }
    if (god && s === -1 && !walking) {
      arm.scale.y = 1.56;
      arm.rotation.x = -0.59;
    }
    const foot = group(
      g,
      s * (walking ? 0.34 : 0.577),
      -0.42,
      walking ? 0 : 0.47,
    );
    if (sculpt && !crazy) piece(foot, "Boot");
    else {
      ball(foot, cream, 0, -0.067, 0, 0.251, 0.235, 0.212);
      ball(foot, hoof, 0, -0.277, 0.044, 0.208, 0.165, 0.249);
    }
    if (astro) box(foot, gold, 0, -0.238, 0.274, 0.215, 0.074, 0.043);
    feet.push(foot);
  }
  if (astro) {
    // Curved, clipped visor and its silver rim.
    const visor = mesh(
      head,
      geometry(
        "visor",
        () => new T.SphereGeometry(1, 40, 22, 0, Math.PI * 2, 0, 1.72),
      ),
      "#413c62",
      0,
      0.12,
      0.717,
    );
    visor.scale.set(0.851, 0.671, 0.599);
    const border = ring(head, "#e1cfbf", 0, -0.003, 0.934, 0.809, 0.048);
    border.scale.y = 0.94;
    ball(
      head,
      "!#e1eaff",
      -0.306,
      0.392,
      1.241,
      0.168,
      0.069,
      0.023,
    ).rotation.z = 0.55;
    for (let s of [-1, 1]) ball(head, "#fff6d8", s * 0.633, 0.092, 1.12, 0.042);
  }
  if (lab) {
    cyl(head, "#13b375", 0, 1.123, 0.066, 0.505, 0.62, 0.94);
    cyl(head, gold, 0, 0.902, 0.289, 0.961, 0.127);
    ball(head, metal, 0, 1.476, 0, 0.114);
  }
  if (coat)
    for (let s of [-1, 1]) {
      ball(body, "#4e455c", s * 0.532, -0.11, 0.397, 0.376, 0.608, 0.422);
      for (let i = 0; i < 3; i++)
        ball(body, metal, s * 0.36, 0.064 - i * 0.18, 0.795, 0.05);
    }
  if (party) partyCap(head);
  if (!crazy && !god && !party) {
    const smile = group(head, 0, astro ? -0.337 : -0.203, lab ? 1.269 : 1.101);
    for (let s of [-1, 1])
      line(
        smile,
        ink,
        [
          [0, 0, 0],
          [s * 0.079, -0.083, 0],
          [s * 0.173, -0.012, -0.021],
        ],
        0.018,
      );
    line(
      smile,
      ink,
      [
        [0, 0, 0],
        [0, 0.05, 0.01],
        [0, 0.111, 0],
      ],
      0.018,
    );
    ball(smile, "#5d2432", 0, 0.106, 0.017, 0.089, 0.057, 0.044);
  } else if (!smiling)
    ball(
      head,
      crazy ? "#17142c" : "#682537",
      0,
      -0.031,
      1.26,
      0.115,
      0.074,
      0.056,
    );
  if (god || style === "club") {
    for (let i = 0; i <= 16; i++) {
      let a = (i * Math.PI) / 16;
      let o = ring(
        body,
        metal,
        0.815 * Math.cos(a),
        0.319 - 0.387 * Math.sin(a),
        0.968 * Math.sin(a),
        0.115,
        0.046,
      );
      o.rotation.y = a - Math.PI / 2;
      o.rotation.x = i % 2 ? 0.97 : 0;
      o.scale.x = 1.26;
    }
  } else if (!coat && !crazy)
    ring(body, party ? "#00dfff" : red, 0, 0.255, 0, 0.797, 0.081).rotation.x =
      Math.PI / 2;
  if (walking && sculpt)
    piece(body, "CometPin", 0, 0.018, -1.198, 0.175, "metal");
  if (walking && !piece(body, "Pack")) {
    box(body, ink, 0, -0.02, -0.75, 0.91, 0.67, 0.38);
    for (const side of [-1, 1]) {
      const pack = group(body, side * 0.37, 0, -0.86);
      cyl(pack, white, 0, 0, 0, 0.261, 0.76);
      cyl(pack, red, 0, 0.52, 0, 0.028, 0.37, 0.266);
      for (const y of [-0.32, 0.318]) cyl(pack, metal, 0, y, 0, 0.279, 0.081);
      cyl(pack, ink, 0, -0.441, 0, 0.16, 0.19, 0.238);
      cyl(pack, metal, 0, -0.54, 0, 0.242, 0.062);
      box(pack, red, 0, 0.016, -0.247, 0.082, 0.393, 0.031);
    }
    star(body, 0, 0.012, -1.11, 0.206);
  }
  if (crazy) {
    body.scale.set(1.36, 1.18, 1.18);
    head.scale.setScalar(0.85);
  }
  if (!sculpt)
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 18) * 0.65;
      ball(
        head,
        cream,
        r * Math.cos(a),
        r * Math.sin(a),
        -0.84 + r * r * 0.48,
        0.176 + 0.04 * Math.cos(i),
      );
    }
  if (w) ornaments(head, body, w);
  if (style === "mahdiya")
    vivaOutfit(head, body, { ball, box, ring, line, star });
  const props = new Map();
  g.carry = (kit) => {
    for (const obj of props.values()) obj.visible = false;
    kit?.forEach((k, i) => {
      const key = i * 10 + k;
      if (!props.has(key)) props.set(key, relic(arms[i], i, k));
      props.get(key).visible = true;
    });
  };
  eyes.removeFromParent();
  batch(body);
  batch(head);
  head.add(eyes);
  // Keep the two exhausts outside the static instance batch, in tank coordinates.
  const jets = walking
    ? [-1, 1].map((side) => {
        const jet = group(body, side * 0.37, -0.575, -0.86);
        cyl(jet, "!#87fcff", 0, 0, 0, 0.201, 0.066);
        const rotor = group(jet, 0, -0.05, 0);
        for (let i = 0; i < 3; i++) {
          const vane = group(rotor);
          vane.rotation.y = (i * Math.PI * 2) / 3;
          box(vane, "#5e83d1", 0.203, 0, 0, 0.252, 0.038, 0.077).rotation.x =
            0.34;
          box(vane, "!#ffe570", 0.335, 0, 0, 0.055, 0.047, 0.085);
        }
        batch(rotor);
        jet.name="Jet exhaust";
        const flame = group(jet);
        for (const [color, y, w, h] of [
          ["!#ff5d43", -0.64, 0.137, 0.74],
          ["!#ffc548", -0.39, 0.175, 0.55],
          ["!#fffbd9", -0.21, 0.19, 0.35],
        ]) {
          ball(flame, color, 0, y, 0, w, h, w);
        }
        const sparks = Array.from({ length: 5 }, () =>
          ball(flame, new T.MeshBasicMaterial(), 0, 0, 0, 0.07),
        );
        jet.visible = false;
        return { jet, flame, sparks, rotor };
      })
    : [];
  g.fly = (t, power, bank, trail = 0) => {
    g.animate(t, false);
    jets.forEach(({ jet, flame, sparks, rotor }, i) => {
      const side = i * 2 - 1;
      jet.visible = true;
      rotor.rotation.y = t * side * (29 + 9 * power);
      jet.rotation.x = 0.16 + power * 0.18;
      flame.scale.y =
        power * (1 + 0.085 * Math.sin(32 * t + i) + side * bank * 0.23);
      sparks.forEach((spark, j) => {
        const k = (j / 5 + t * 2.7 + 0.23 * i) % 1;
        spark.position.set(
          0.085 * Math.sin(j * 5 + t * 16),
          -1.11 - k * 1.12,
          0.064 * Math.cos(j + t * 8),
        );
        spark.scale.setScalar(0.078 * (1 - k));
        spark.material.color.set(["#ff76aa", "#36fff2", "#ffdc34"][trail]);
      });
      feet[i].rotation.x = 0.67 + power * 0.19 + side * 0.14 * Math.sin(5 * t);
      arms[i].rotation.z = side * (1.11 + 0.12 * Math.sin(3 * t)) + bank * 0.5;
      arms[i].rotation.x = 0.53;
    });
    head.rotation.x = -g.rotation.x * 0.73;
  };
  g.swing = (t, amount, stride = null, side = 1) => {
    g.animate(t, false, stride);
    const arm = side === 1 ? 0 : 1;
    arms[arm].rotation.z = -side * 1.05;
    arms[arm].rotation.x = -amount * 1.8;
    arms[1 - arm].rotation.z = side * 0.82;
  };
  const lightning = god && !walking ? bolt(g) : null;
  g.animate = (t, wave, stride = null) => {
    jets.forEach(({ jet }) => (jet.visible = false));
    head.rotation.x = 0;
    feet.forEach((f, i) => {
      f.rotation.x =
        stride === null ? 0 : Math.sin(stride + i * Math.PI) * 0.82;
      if (walking) arms[i].rotation.x = -f.rotation.x * 0.66;
    });
    head.rotation.z = 0.074 * Math.sin(t * 1.5);
    for (const [ear, base] of ears) {
      const phase = t * 2.7 + Math.sign(base) * 0.83;
      ear.rotation.z =
        base +
        0.05 * Math.sin(phase) +
        0.17 * Math.pow(Math.max(0, Math.sin(phase * 0.68)), 19);
    }
    const hop = stride === null ? 0 : Math.pow(Math.sin(stride), 2);
    head.position.y = 1.045 + 0.018 * Math.sin(t * 2.36) + hop * 0.042;
    body.scale.y =
      (crazy ? 1.18 : 1) * (1 + 0.017 * Math.sin(t * 2.36) - 0.031 * hop);
    head.rotation.y = 0.048 * Math.sin(t * 1.14);

    eyes.scale.y = 1 - 0.96 * Math.pow(Math.max(0, Math.cos(t * 2 + 0.9)), 140);
    arms[0].rotation.z = wave ? -1.94 + 0.155 * Math.sin(t * 5) : -0.32;
    if (lightning) {
      arms[0].updateMatrix();
      lightning.position.set(0, -0.54, 0.284).applyMatrix4(arms[0].matrix);
      lightning.position.z += 0.21;
      lightning.rotation.z = 0.195 + 0.042 * Math.sin(t * 5);
    }
    arms[1].rotation.z = 0.32 + 0.12 * Math.sin(t * 3);
  };
  return g;
}
export function pilot(p, style) {
  let g = group(p),
    rocket = group(g, 0, -1.03, 0);
  if (!piece(rocket, "Booster")) {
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
    ball(
      rocket,
      "!#86faff",
      0.17,
      0.115,
      0.869,
      0.134,
      0.061,
      0.03,
    ).rotation.z = 0.62;
    for (let i = 0; i < 8; i++)
      ball(
        rocket,
        white,
        0.26 + 0.38 * Math.cos(i * 0.785),
        0.38 * Math.sin(i * 0.785),
        0.81,
        0.022,
      );
  }
  const badge = new T.TextureLoader().load("img/god.gif");
  badge.colorSpace = T.SRGBColorSpace;
  mesh(
    rocket,
    new T.CircleGeometry(0.349, 48),
    new T.MeshBasicMaterial({ map: badge }),
    0.26,
    0,
    0.895,
  );
  const exhaust = group(rocket, -1.82, 0, -0.32);
  for (let i = 0; i < 34; i++) {
    let k = i / 34;
    ball(
      exhaust,
      ["#ff5b2c", "#ff921a", "#ffe136", "#fff7a4"][i % 4],
      -0.6 - k * 2.21,
      Math.sin(i * 2.4) * (0.16 + 0.27 * k) - k * k * 0.155,
      -k * 0.3,
      0.185 + 0.19 * k,
      0.135 + 0.16 * k,
      0.18,
    );
  }
  batch(exhaust);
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
  let rider;
  g.equip = (model) => {
    rider?.removeFromParent();
    rider = model;
    g.add(rider);
    rider.position.set(-0.27, -0.015, 0);
    rider.rotation.y = 0.39;
  };
  g.equip(style);
  g.animate = (t) => {
    rider.animate(t, true);
    flame.scale.x = 1 + 0.1 * Math.sin(t * 22);
  };
  return g;
}
