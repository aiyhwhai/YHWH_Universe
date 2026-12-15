import { T, ball, batch, mesh, group } from "./models.js?v=3ea8284f45bb";
import { gates, places } from "./rules.js?v=35ac435dfafd";

// The same texture flows over every cascade, including the two title islands.
let water;
function flowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  for (const [x, c] of [
    [0, "#a4fdff"],
    [0.14, "#17bfea"],
    [0.32, "#48f3ff"],
    [0.55, "#00acff"],
    [0.77, "#35edff"],
    [1, "#eaffff"],
  ])
    g.addColorStop(x, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  // Wrapped highlights avoid a visible seam.
  for (let i = 0; i < 78; i++) {
    const x = (i * 47) % 128,
      y = (i * i * 57) % 256,
      len = 9 + ((i * 19) % 72);
    for (const top of [y - 256, y]) {
      const h = ctx.createLinearGradient(0, top, 0, top + len);
      h.addColorStop(0, "#ffffff00");
      h.addColorStop(0.7, "#defcff99");
      h.addColorStop(1, "#ffffff00");
      ctx.fillStyle = h;
      ctx.fillRect(x, top, 1 + (i % 4), len);
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

let ribbon;
function cascadeGeometry() {
  const geo = new T.PlaneGeometry(1, 1, 16, 24);
  const { position, uv } = geo.attributes,
    shades = [];
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) - 0.5,
      t = 1 - uv.getY(i);
    const splash = Math.sin(21 * u) * 0.059;
    // Horizontal lip, accelerating water, dispersed spray below the island.
    position.setXYZ(
      i,
      1 + u * (1.17 + 0.68 * t * t),
      0.33 - 8.6 * t * t,
      3.54 + 1.85 * t + splash,
    );
    const alpha = (1 - Math.pow(t, 3)) * (0.77 + 0.22 * Math.cos(23 * u));
    shades.push(1, 1, 1, alpha);
    uv.setY(i, 1 - t * 2.7);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(shades, 4));
  geo.computeVertexNormals();
  return geo;
}
export function waterfall(root) {
  water ??= new T.MeshBasicMaterial({
    map: flowTexture(),
    side: T.DoubleSide,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  });
  mesh(root, (ribbon ??= cascadeGeometry()), water, 0, 0, 0);
  for (let i = 0; i < 10; i++) {
    const r = 0.11 + 0.06 * Math.cos(i * 8);
    ball(
      root,
      i % 2 ? "!#ebffff" : "#6dfaff",
      0.43 + i * 0.118,
      0.288 + Math.sin(i * 12) * 0.042,
      3.61 + Math.cos(i) * 0.07,
      r,
    );
  }
}
export function currents(t) {
  if (water) water.map.offset.y = (t * 0.66) % 1;
}

function halo() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const c = canvas.getContext("2d");
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [r, a] of [
    [0, 1],
    [0.12, 0.91],
    [0.32, 0.42],
    [0.61, 0.14],
    [1, 0],
  ])
    g.addColorStop(r, "rgba(255,255,255," + a + ")");
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}

export function islandAir(root) {
  const haze = group(root),
    glow = halo();
  const lanterns = gates.map(([x, z], i) => {
    const lamp = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: places[i + 1].color,
        blending: T.AdditiveBlending,
        opacity: 0.6,
        depthWrite: false,
      }),
    );
    lamp.position.set(x, 3.49, z + 0.25);
    lamp.scale.setScalar(3.2);
    haze.add(lamp);
    return lamp;
  });
  const clouds = group(haze);
  // Cloud banks are below the play surface with clear gaps underneath bridges.
  for (let i = 0; i < 22; i++) {
    const r = 19 + ((i * 37) % 38),
      a = 2.4 * i;
    const x = r * Math.sin(a),
      z = r * Math.cos(a);
    for (let j = 0; j < 7; j++) {
      const w = 2.4 + 1.18 * Math.cos(7 * j + i);
      ball(
        clouds,
        ["#aa88ee", "#ffc2e4", "#c7bcff"][i % 3],
        x + j * 1.6 - 4,
        -10 + 1.7 * Math.sin(i) + Math.cos(j * i),
        z + 2.7 * Math.sin(j),
        w * 1.4,
        w * 0.85,
        w,
      );
    }
  }
  batch(clouds);
  const count = 105,
    geo = new T.BufferGeometry(),
    points = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geo.setAttribute("position", points.setUsage(T.DynamicDrawUsage));
  const pollen = new T.Points(
    geo,
    new T.PointsMaterial({
      map: glow,
      transparent: true,
      color: "#fff2ce",
      size: 0.23,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  pollen.frustumCulled = false;
  haze.add(pollen);
  return (t, p) => {
    haze.visible = Math.hypot(p.x, p.z) < 112;
    if (!haze.visible) return;
    clouds.position.x = 2.6 * Math.sin(t * 0.07);
    clouds.position.y = 0.53 * Math.cos(0.18 * t);
    const close = Math.hypot(p.x, p.z) < 36 && p.y < 17;
    pollen.visible = close;
    if (!close) return;
    lanterns.forEach(
      (lamp, i) => (lamp.material.opacity = 0.58 + 0.16 * Math.cos(t * 2 + i)),
    );
    for (let i = 0; i < count; i++) {
      const [x, z] = gates[i % 3],
        a = i * 2.4 + 0.54 * t,
        r = 1.9 + 0.2 * Math.cos(i * 6 + t);
      const u = i * 0.147 + t * 0.125;
      if (i < 54)
        points.setXYZ(
          i,
          x + Math.sin(a) * r,
          1.79 + r * 0.91 * Math.cos(a),
          z + 0.34 + 0.5 * Math.cos(i),
        );
      else
        points.setXYZ(
          i,
          (4 + (i % 8)) * Math.cos(5 * i) + Math.cos(u * 5),
          0.3 + 4 * (u % 1),
          (4 + (i % 8)) * Math.sin(5 * i) + Math.sin(u * 4),
        );
    }
    points.needsUpdate = true;
  };
}
