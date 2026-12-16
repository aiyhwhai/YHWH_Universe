// Moonpool snooker hall in 3D: table, balls, cue, aiming guide and cameras.
//
// Every visible part is a named placeholder built here, so the final Blender
// models can replace them one by one: a part from art/ with the same name
// (see PARTS) is used instead when the atelier has loaded it. The table works
// in snooker.js millimetres; this module converts to metres.
import * as T from "../assets/three.module.min.js?v=f7cee3c75334";
import { available, piece } from "./atelier.js?v=04dc00b1f09e";
import {
  LENGTH,
  WIDTH,
  RADIUS,
  POCKETS,
  SEGMENTS,
  JAW,
  aimPath,
} from "./snooker-table.js?v=2f3934bdc286";
import { SPOTS, TABLE } from "./snooker.js?v=70fdfeb2012e";

/** Stable part names for the Blender handoff (build list E15, I13). */
export const PARTS = Object.freeze({
  table: "SnookerTable",
  cloth: "SnookerCloth",
  cushion: "SnookerCushion",
  frame: "SnookerFrame",
  pocket: "SnookerPocket",
  leg: "SnookerLeg",
  lamp: "SnookerLamp",
  cue: "SnookerCue",
  ball: "SnookerBall",
  lounge: "MoonpoolLounge",
});

const M = 0.001,
  r = RADIUS * M,
  HL = (LENGTH * M) / 2,
  HW = (WIDTH * M) / 2;
/** Table millimetres to world metres. */
export const toWorld = (x, y, h = r) => new T.Vector3(x * M - HL, h, y * M - HW);

export const BALL_COLOURS = [
  "#fbf6e8", // cue
  ...Array(15).fill("#c8102e"),
  "#ffd21f",
  "#11843f",
  "#7a4a22",
  "#1d4fd6",
  "#ff7fa8",
  "#121217",
];

function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

// The bed texture covers the playing area plus EDGE mm under each cushion.
const EDGE = 80;
function clothTexture() {
  const S = 0.5; // px per mm
  return canvas(Math.round((LENGTH + 2 * EDGE) * S), Math.round((WIDTH + 2 * EDGE) * S), (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.62);
    grad.addColorStop(0, "#139a63");
    grad.addColorStop(1, "#0b6e47");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // Nap: fine streaks along the table.
    for (let i = 0; i < 9000; i++) {
      const x = (i * 197.31) % w,
        y = (i * 61.7) % h;
      g.fillStyle = i % 2 ? "#ffffff09" : "#00000010";
      g.fillRect(x, y, 6 + (i % 5), 1);
    }
    g.translate(EDGE * S, EDGE * S);
    g.strokeStyle = "#f3ffe9b0";
    g.lineWidth = 1.6;
    const bx = TABLE.baulk * S,
      my = (WIDTH / 2) * S;
    g.beginPath();
    g.moveTo(bx, 0);
    g.lineTo(bx, WIDTH * S);
    g.stroke();
    g.beginPath();
    g.arc(bx, my, TABLE.dRadius * S, Math.PI / 2, (Math.PI * 3) / 2);
    g.stroke();
    g.fillStyle = "#f3ffe9c0";
    for (const [x, y] of Object.values(SPOTS)) {
      g.beginPath();
      g.arc(x * S, y * S, 2.4, 0, Math.PI * 2);
      g.fill();
    }
    g.save();
    g.translate(bx * 0.45, my);
    g.rotate(-Math.PI / 2);
    g.textAlign = "center";
    g.fillStyle = "#e9fff31a";
    g.font = "italic 900 54px Georgia, serif";
    g.fillText("Moonpool", 0, 18);
    g.restore();
  });
}

function ballTexture(id) {
  return canvas(256, 128, (g, w, h) => {
    g.fillStyle = BALL_COLOURS[id];
    g.fillRect(0, 0, w, h);
    // A faint crescent on two sides shows the ball turning as it rolls.
    const mark = id === 0 ? "#d9372e" : id === 21 ? "#ffffff50" : "#ffffff4a";
    for (const cx of [w * 0.25, w * 0.75]) {
      g.fillStyle = mark;
      g.beginPath();
      g.arc(cx, h / 2, id === 0 ? 7 : 9, 0, Math.PI * 2);
      g.fill();
      if (id !== 0) {
        g.fillStyle = BALL_COLOURS[id];
        g.beginPath();
        g.arc(cx + 4, h / 2 - 2, 8, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

const shadowTexture = () =>
  canvas(64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, "#000000b0");
    grad.addColorStop(0.55, "#00000050");
    grad.addColorStop(1, "#00000000");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });

function environment(renderer) {
  const env = new T.Scene(),
    pm = new T.PMREMGenerator(renderer);
  const box = new T.Mesh(
    new T.BoxGeometry(12, 6, 12),
    new T.MeshBasicMaterial({ color: "#1a1236", side: T.BackSide }),
  );
  env.add(box);
  const lamp = new T.Mesh(
    new T.PlaneGeometry(4.2, 1.2),
    new T.MeshBasicMaterial({ color: "#ffffff", side: T.DoubleSide }),
  );
  lamp.position.y = 2.6;
  lamp.rotation.x = Math.PI / 2;
  env.add(lamp);
  for (const [x, c] of [
    [-5.5, "#7a3c8f"],
    [5.5, "#2b8d9a"],
  ]) {
    const glow = new T.Mesh(
      new T.PlaneGeometry(2, 3),
      new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }),
    );
    glow.position.set(x, 1, 0);
    glow.rotation.y = Math.PI / 2;
    env.add(glow);
  }
  const map = pm.fromScene(env, 0.035).texture;
  pm.dispose();
  return map;
}

// A cushion along one nose segment, with ends cut along its jaws.
function cushionShape([x1, y1, x2, y2], depth) {
  const dx = x2 - x1,
    dy = y2 - y1,
    len = Math.hypot(dx, dy),
    ux = dx / len,
    uy = dy / len;
  // Outward normal: away from the table centre.
  let nx = -uy,
    ny = ux;
  const mx = (x1 + x2) / 2 - LENGTH / 2,
    my = (y1 + y2) / 2 - WIDTH / 2;
  if (nx * mx + ny * my < 0) {
    nx = -nx;
    ny = -ny;
  }
  // Jaw direction at each end, found in SEGMENTS.
  const jaw = (px, py) => {
    for (const s of SEGMENTS) {
      const isJaw = Math.hypot(s[2] - s[0], s[3] - s[1]) <= JAW + 0.5;
      if (isJaw && Math.hypot(s[0] - px, s[1] - py) < 0.5) {
        const jx = s[2] - s[0],
          jy = s[3] - s[1],
          jl = Math.hypot(jx, jy);
        return [jx / jl, jy / jl];
      }
    }
    return [nx, ny];
  };
  const [ax, ay] = jaw(x1, y1),
    [bx, by] = jaw(x2, y2);
  const ka = depth / Math.max(0.3, ax * nx + ay * ny),
    kb = depth / Math.max(0.3, bx * nx + by * ny);
  return [
    [x1, y1],
    [x2, y2],
    [x2 + bx * kb, y2 + by * kb],
    [x1 + ax * ka, y1 + ay * ka],
  ];
}

function extrude(points, height, material, name) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x * M - HL, -(y * M - HW))));
  const g = new T.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
  });
  g.rotateX(-Math.PI / 2);
  const mesh = new T.Mesh(g, material);
  mesh.name = name;
  return mesh;
}

/**
 * Build the hall into `canvas`. Returns the controller the view uses.
 */
export function createScene(canvasEl) {
  const renderer = new T.WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene();
  scene.background = new T.Color("#120b26");
  scene.fog = new T.Fog("#120b26", 7, 15);
  scene.environment = environment(renderer);
  const camera = new T.PerspectiveCamera(42, 1, 0.02, 40);

  scene.add(new T.HemisphereLight("#d9e7ff", "#2a1238", 0.55));
  const key = new T.DirectionalLight("#fff1dc", 1.6);
  key.position.set(0.4, 3, 0.2);
  scene.add(key);
  const rim = new T.DirectionalLight("#7fe8ff", 0.35);
  rim.position.set(-4, 1.5, -2);
  scene.add(rim);

  // ---------------------------------------------------------------- table
  const table = new T.Group();
  table.name = PARTS.table;
  scene.add(table);
  const named = (mesh, name) => {
    mesh.name = name;
    return mesh;
  };
  const clothTex = clothTexture();
  clothTex.anisotropy = 4;
  const clothMat = new T.MeshStandardMaterial({ map: clothTex, roughness: 0.94 });
  const cloth = named(
    new T.Mesh(new T.PlaneGeometry((LENGTH + 2 * EDGE) * M, (WIDTH + 2 * EDGE) * M), clothMat),
    PARTS.cloth,
  );
  cloth.rotation.x = -Math.PI / 2;
  table.add(cloth);

  const cushionMat = new T.MeshStandardMaterial({ color: "#0c7c50", roughness: 0.85 });
  SEGMENTS.filter((s) => Math.hypot(s[2] - s[0], s[3] - s[1]) > JAW + 1).forEach((s, i) => {
    const c = extrude(cushionShape(s, 48), 0.03, cushionMat, PARTS.cushion + "_" + i);
    c.position.y = 0.004;
    table.add(c);
  });

  const wood = new T.MeshStandardMaterial({ color: "#5b2a1c", roughness: 0.42, metalness: 0.05 });
  const woodDark = new T.MeshStandardMaterial({ color: "#2c1410", roughness: 0.55 });
  const rail = 0.115,
    outerL = LENGTH * M + 2 * (0.05 + rail),
    outerW = WIDTH * M + 2 * (0.05 + rail);
  const woodwork = new T.Group();
  woodwork.name = PARTS.frame;
  table.add(woodwork);
  for (const [w, d, x, z] of [
    [outerL, rail, 0, HW + 0.05 + rail / 2],
    [outerL, rail, 0, -HW - 0.05 - rail / 2],
    [rail, outerW - 2 * rail, HL + 0.05 + rail / 2, 0],
    [rail, outerW - 2 * rail, -HL - 0.05 - rail / 2, 0],
  ]) {
    const b = new T.Mesh(new T.BoxGeometry(w, 0.05, d), wood);
    b.position.set(x, 0.013, z);
    woodwork.add(b);
  }
  const apron = new T.Mesh(new T.BoxGeometry(outerL - 0.06, 0.2, outerW - 0.06), woodDark);
  apron.position.y = -0.11;
  woodwork.add(apron);
  const legGeo = new T.CylinderGeometry(0.07, 0.055, 0.62, 18);
  for (const x of [-1, -0.33, 0.33, 1])
    for (const z of [-1, 1]) {
      const leg = named(new T.Mesh(legGeo, wood), PARTS.leg);
      leg.position.set(x * (HL - 0.05), -0.52, z * (HW - 0.02));
      table.add(leg);
    }
  // Pockets: a dark mouth on the bed and a leather cup under the jaws.
  const hole = new T.MeshStandardMaterial({ color: "#050307", roughness: 1 });
  const leather = new T.MeshStandardMaterial({ color: "#2a1a14", roughness: 0.7 });
  const brass = new T.MeshStandardMaterial({ color: "#d8a64e", roughness: 0.3, metalness: 0.8 });
  POCKETS.forEach(([x, y], k) => {
    const middle = k === 1 || k === 4;
    const p = new T.Group();
    p.name = PARTS.pocket + "_" + k;
    const at = toWorld(x, y, 0);
    const out = middle ? 0.012 : 0.018;
    p.position.set(at.x + Math.sign(at.x) * (middle ? 0 : out), 0, at.z + Math.sign(at.z) * out);
    const mouth = new T.Mesh(new T.CircleGeometry(middle ? 0.056 : 0.064, 32), hole);
    mouth.rotation.x = -Math.PI / 2;
    mouth.position.y = 0.0015;
    p.add(mouth);
    const cup = new T.Mesh(new T.CylinderGeometry(0.068, 0.05, 0.09, 24, 1, true), leather);
    cup.position.y = -0.045;
    p.add(cup);
    const ring = new T.Mesh(new T.TorusGeometry(middle ? 0.07 : 0.078, 0.009, 8, 32, Math.PI), brass);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    ring.rotation.z = middle
      ? at.z > 0
        ? Math.PI
        : 0
      : Math.atan2(-Math.sign(at.z), Math.sign(at.x)) - Math.PI / 4 + Math.PI / 2;
    p.add(ring);
    table.add(p);
  });

  // Lamp canopy over the table.
  const lamp = new T.Group();
  lamp.name = PARTS.lamp;
  const canopy = new T.Mesh(
    new T.BoxGeometry(2.6, 0.12, 0.62),
    new T.MeshStandardMaterial({ color: "#3a2448", roughness: 0.5, metalness: 0.4 }),
  );
  const glow = new T.Mesh(
    new T.PlaneGeometry(2.45, 0.5),
    new T.MeshBasicMaterial({ color: "#fff6df" }),
  );
  glow.rotation.x = Math.PI / 2;
  glow.position.y = -0.061;
  lamp.add(canopy, glow);
  lamp.position.y = 1.75;
  scene.add(lamp);
  // Lounge floor.
  const floor = new T.Mesh(
    new T.CircleGeometry(9, 48),
    new T.MeshStandardMaterial({
      map: canvas(256, 256, (g) => {
        const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
        grad.addColorStop(0, "#3b2463");
        grad.addColorStop(0.6, "#221440");
        grad.addColorStop(1, "#120b26");
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
      }),
      roughness: 0.9,
    }),
  );
  floor.name = PARTS.lounge;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.83;
  scene.add(floor);

  // ---------------------------------------------------------------- balls
  const sphere = new T.SphereGeometry(r, 36, 20);
  const shadowGeo = new T.PlaneGeometry(r * 3.4, r * 3.4);
  const shadowMat = new T.MeshBasicMaterial({
    map: shadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  const balls = BALL_COLOURS.map((_, id) => {
    const mesh = new T.Mesh(
      sphere,
      new T.MeshPhysicalMaterial({
        map: ballTexture(id),
        roughness: 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
      }),
    );
    mesh.name = PARTS.ball + "_" + String(id).padStart(2, "0");
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    const shade = new T.Mesh(shadowGeo, shadowMat);
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = 0.0008;
    scene.add(mesh, shade);
    return { mesh, shade, at: null, drop: null };
  });

  // ---------------------------------------------------------------- cue
  const cue = new T.Group();
  cue.name = PARTS.cue;
  const shaft = new T.Mesh(
    new T.CylinderGeometry(0.0048, 0.0145, 1.45, 20),
    new T.MeshStandardMaterial({ color: "#e7c48c", roughness: 0.38 }),
  );
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = -0.725 - 0.012;
  const butt = new T.Mesh(
    new T.CylinderGeometry(0.0132, 0.0148, 0.45, 20),
    new T.MeshStandardMaterial({ color: "#3a1c18", roughness: 0.35 }),
  );
  butt.rotation.z = Math.PI / 2;
  butt.position.x = -1.24;
  const ferrule = new T.Mesh(
    new T.CylinderGeometry(0.0049, 0.0049, 0.016, 16),
    new T.MeshStandardMaterial({ color: "#f8f4ea", roughness: 0.3 }),
  );
  ferrule.rotation.z = Math.PI / 2;
  ferrule.position.x = -0.008;
  const tip = new T.Mesh(
    new T.CylinderGeometry(0.0047, 0.0049, 0.006, 16),
    new T.MeshStandardMaterial({ color: "#2f6fe0", roughness: 0.9 }),
  );
  tip.rotation.z = Math.PI / 2;
  tip.position.x = 0.002;
  const stick = new T.Group();
  stick.add(shaft, butt, ferrule, tip);
  cue.add(stick);
  scene.add(cue);
  cue.visible = false;

  // ---------------------------------------------------------------- guide
  const guide = new T.Group();
  scene.add(guide);
  const lineMat = new T.LineDashedMaterial({
    color: "#f4fff0",
    dashSize: 0.022,
    gapSize: 0.014,
    transparent: true,
    opacity: 0.9,
  });
  const objMat = new T.LineBasicMaterial({ color: "#7dffdf", transparent: true, opacity: 0.95 });
  const tanMat = new T.LineBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0.75 });
  const mkLine = (mat) => {
    const g = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
    const l = new T.Line(g, mat);
    l.frustumCulled = false;
    guide.add(l);
    return l;
  };
  const aimLine = mkLine(lineMat),
    objLine = mkLine(objMat),
    tanLine = mkLine(tanMat);
  const ghost = new T.Mesh(
    new T.RingGeometry(r * 0.92, r, 40),
    new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8, side: T.DoubleSide }),
  );
  ghost.rotation.x = -Math.PI / 2;
  guide.add(ghost);
  const setLine = (line, points) => {
    line.geometry.setFromPoints(points);
    line.computeLineDistances?.();
    line.visible = points.length > 1;
  };
  // The D, lit while the cue ball is in hand.
  const dZone = new T.Mesh(
    new T.CircleGeometry(TABLE.dRadius * M, 48, Math.PI / 2, Math.PI),
    new T.MeshBasicMaterial({ color: "#9dfff0", transparent: true, opacity: 0.13, depthWrite: false }),
  );
  dZone.rotation.x = -Math.PI / 2;
  const dAt = toWorld(TABLE.baulk, WIDTH / 2, 0.0012);
  dZone.position.copy(dAt);
  scene.add(dZone);
  dZone.visible = false;
  // A marker for the nominated ball.
  const marker = new T.Mesh(
    new T.RingGeometry(r * 1.25, r * 1.5, 40),
    new T.MeshBasicMaterial({ color: "#ffe36b", transparent: true, opacity: 0.85, side: T.DoubleSide }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);

  // Swap in Blender parts by name when the atelier has them.
  function dress() {
    for (const [, name] of Object.entries(PARTS)) {
      if (!available(name)) continue;
      const placeholder = scene.getObjectByName(name);
      if (!placeholder) continue;
      const mesh = piece(placeholder.parent, name);
      if (mesh) {
        mesh.position.copy(placeholder.position);
        mesh.quaternion.copy(placeholder.quaternion);
        placeholder.visible = false;
      }
    }
  }
  dress();

  // ---------------------------------------------------------------- state
  let width = 1,
    height = 1,
    view = "player",
    portrait = false,
    dirty = true;
  const look = { pos: new T.Vector3(), target: new T.Vector3(), ready: false };
  const want = { pos: new T.Vector3(), target: new T.Vector3() };
  let aim = null,
    shot = null,
    focus = new T.Vector3();

  function resize() {
    const rect = canvasEl.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    portrait = height > width * 1.05;
    camera.updateProjectionMatrix();
    dirty = true;
  }

  // Screen space the HUD covers, so the overhead view frames the table in the rest.
  function reserve() {
    if (portrait && width <= 760) return { l: 0, r: 0, t: 78, b: 150 };
    if (height <= 520) return { l: 0, r: 120, t: 56, b: 44 };
    return { l: 0, r: 160, t: 84, b: 48 };
  }
  function overhead() {
    const fov = (camera.fov * Math.PI) / 180,
      { l, r: right, t, b } = reserve();
    const cx = (l + width - right) / 2,
      cy = (t + height - b) / 2;
    const fw = width + 2 * Math.abs(width / 2 - cx),
      fh = height + 2 * Math.abs(height / 2 - cy);
    const along = (portrait ? WIDTH : LENGTH) * M + 0.42,
      across = (portrait ? LENGTH : WIDTH) * M + 0.42;
    const room = (n) => Math.max(80, n) * 0.97;
    const h = Math.max(
      (along * fh) / (2 * Math.tan(fov / 2) * room(width - l - right)),
      (across * fh) / (2 * Math.tan(fov / 2) * room(height - t - b)),
    );
    if (camera.view?.fullWidth !== fw || camera.view?.fullHeight !== fh || camera.view?.offsetX !== fw / 2 - cx) {
      camera.setViewOffset(fw, fh, fw / 2 - cx, fh / 2 - cy, width, height);
    }
    want.pos.set(0, h, 0.0001);
    want.target.set(0, 0, 0);
    camera.up.set(portrait ? 1 : 0, 0, portrait ? 0 : -1);
  }
  function perspective() {
    if (camera.view?.enabled) camera.clearViewOffset();
  }
  function behind(from, angle, lift = 0.36, back = 1.0, ahead = 0.85) {
    perspective();
    const d = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
    want.pos.copy(from).addScaledVector(d, -back);
    want.pos.y = lift;
    want.target.copy(from).addScaledVector(d, ahead);
    want.target.y = 0;
    camera.up.set(0, 1, 0);
  }
  function broadcast() {
    perspective();
    want.pos.set(-HL - 1.3, 2.2, 0);
    want.target.set(0.15, 0, 0);
    camera.up.set(0, 1, 0);
  }

  function place(id, x, y) {
    const b = balls[id];
    if (x == null) {
      b.mesh.visible = b.shade.visible = false;
      b.at = null;
      return;
    }
    const p = toWorld(x, y);
    if (b.at) {
      const dx = p.x - b.at.x,
        dz = p.z - b.at.z,
        dist = Math.hypot(dx, dz);
      if (dist > 1e-6 && dist < 0.3) {
        const axis = new T.Vector3(dz / dist, 0, -dx / dist);
        const q = new T.Quaternion().setFromAxisAngle(axis, dist / r);
        b.mesh.quaternion.premultiply(q);
      }
    }
    b.at = p;
    b.mesh.position.copy(p);
    b.shade.position.set(p.x + 0.004, 0.0008, p.z + 0.003);
    b.mesh.visible = b.shade.visible = true;
    b.mesh.scale.setScalar(1);
  }

  function setBalls(list) {
    for (let id = 0; id < 22; id++) {
      const p = list[id];
      balls[id].drop = null;
      if (p) place(id, p[0], p[1]);
      else place(id, null);
    }
    dirty = true;
  }

  function showGuide(state) {
    guide.visible = false;
    cue.visible = false;
    marker.visible = false;
    dZone.visible = !!aim?.inHand;
    if (!aim) return;
    const from = aim.cue;
    const fw = toWorld(from[0], from[1]);
    // Cue: tip a little behind the cue ball, drawn back with power.
    const d = new T.Vector3(Math.cos(aim.angle), 0, Math.sin(aim.angle));
    const pull = 0.02 + aim.power * 0.16 + (aim.stroke ?? 0);
    const offSide = new T.Vector3(-d.z, 0, d.x);
    cue.position
      .copy(fw)
      .addScaledVector(d, -(r + pull))
      .addScaledVector(offSide, (aim.side ?? 0) * r * 0.5);
    cue.position.y = r + (aim.top ?? 0) * r * 0.5 + 0.004;
    cue.rotation.set(0, -aim.angle, 0);
    stick.rotation.z = 0.075; // butt raised over the cushion
    cue.visible = aim.showCue !== false;
    if (aim.guide === "off") return;
    const balls2 = state.balls.slice();
    balls2[0] = from;
    const path = aimPath(balls2, aim.angle, from);
    guide.visible = true;
    const g = path.ghost;
    const gw = toWorld(g[0], g[1], r * 0.12);
    setLine(aimLine, [toWorld(from[0], from[1], r * 0.12), gw]);
    ghost.position.set(gw.x, 0.0016, gw.z);
    ghost.visible = !!path.hit;
    objLine.visible = tanLine.visible = false;
    if (path.hit) {
      const b = state.balls[path.hit];
      const long = aim.guide === "full" ? 2.4 : 0.32;
      const end = objectRun(b, path.object, long / M);
      setLine(objLine, end.map(([x, y]) => toWorld(x, y, r * 0.12)));
      const tl = aim.guide === "full" ? 0.3 : 0.12;
      if (path.tangent[0] || path.tangent[1])
        setLine(tanLine, [gw, toWorld(g[0] + path.tangent[0] * tl / M, g[1] + path.tangent[1] * tl / M, r * 0.12)]);
      ghost.material.color.set(aim.legal?.includes(path.hit) ? "#ffffff" : "#ff7d7d");
      lineMat.color.set(aim.legal?.includes(path.hit) ? "#f4fff0" : "#ffb0a8");
    } else {
      lineMat.color.set("#f4fff0");
      // One cushion bounce so banks can be judged.
      if (aim.guide === "full") {
        const run = objectRun(g, [Math.cos(aim.angle), Math.sin(aim.angle)], 900, 1);
        setLine(objLine, run.map(([x, y]) => toWorld(x, y, r * 0.12)));
        objLine.material = tanMat;
      }
    }
    if (path.hit) objLine.material = objMat;
    if (aim.nominated != null && state.balls[aim.nominated]) {
      const p = state.balls[aim.nominated];
      marker.position.copy(toWorld(p[0], p[1], 0.0017));
      marker.visible = true;
    }
  }

  // A ball's straight run from p along dir for up to `length` mm, reflecting
  // off at most `bounces` cushions.
  function objectRun(p, dir, length, bounces = 1) {
    const pts = [[p[0], p[1]]];
    let [x, y] = p,
      [dx, dy] = dir,
      left = length;
    for (let b = 0; b <= bounces && left > 0; b++) {
      const t = Math.min(
        dx > 0 ? (LENGTH - RADIUS - x) / dx : dx < 0 ? (RADIUS - x) / dx : Infinity,
        dy > 0 ? (WIDTH - RADIUS - y) / dy : dy < 0 ? (RADIUS - y) / dy : Infinity,
        left,
      );
      x += dx * t;
      y += dy * t;
      left -= t;
      pts.push([x, y]);
      if (x <= RADIUS + 0.01 || x >= LENGTH - RADIUS - 0.01) dx = -dx;
      else dy = -dy;
    }
    return pts;
  }

  // ---------------------------------------------------------------- replay
  /**
   * Animate a physics result. `onEvent(kind, a, b, speed)` fires for each
   * contact as it happens; `done()` when everything has stopped.
   */
  function replay(from, result, { onEvent, done, speed = 1 } = {}) {
    shot = {
      frames: result.frames,
      events: result.events,
      next: 0,
      t: 0,
      speed,
      pots: new Map(result.potted.map((id, i) => [id, result.pockets[i]])),
      done,
      onEvent,
    };
    aim = null;
    showGuide({ balls: from });
    dirty = true;
  }
  function stepReplay(dt) {
    const s = shot;
    s.t += dt * s.speed;
    const f = s.t * 30,
      i = Math.min(s.frames.length - 1, Math.floor(f)),
      j = Math.min(s.frames.length - 1, i + 1),
      k = f - i;
    const a = s.frames[i],
      b = s.frames[j];
    let mx = 0,
      mz = 0,
      count = 0;
    for (let id = 0; id < 22; id++) {
      const ball = balls[id];
      if (ball.drop) {
        ball.drop.t += dt * s.speed;
        const q = Math.min(1, ball.drop.t / 0.3);
        ball.mesh.position.lerpVectors(ball.drop.from, ball.drop.to, q);
        ball.mesh.position.y = r - q * 0.06;
        ball.shade.visible = false;
        if (q >= 1) ball.mesh.visible = false;
        continue;
      }
      const x0 = a[2 * id],
        y0 = a[2 * id + 1];
      if (x0 == null) continue;
      const x1 = b[2 * id],
        y1 = b[2 * id + 1];
      if (x1 == null) {
        // Dropping: slide into the pocket and sink.
        const k2 = s.pots.get(id) ?? 0,
          [px, py] = POCKETS[k2];
        ball.drop = {
          t: 0,
          from: toWorld(x0, y0),
          to: toWorld(px + (px ? 1 : px === 0 ? -1 : 0) * 0, py, r),
        };
        ball.drop.to.x += Math.sign(ball.drop.to.x) * (k2 === 1 || k2 === 4 ? 0 : 0.018);
        ball.drop.to.z += Math.sign(ball.drop.to.z) * 0.018;
        continue;
      }
      const x = x0 + (x1 - x0) * k,
        y = y0 + (y1 - y0) * k;
      place(id, x, y);
      if (x1 !== x0 || y1 !== y0) {
        mx += x;
        mz += y;
        count++;
      }
    }
    while (s.next < s.events.length && s.events[s.next][0] <= s.t) {
      const [, kind, ea, eb, sp] = s.events[s.next++];
      s.onEvent?.(kind, ea, eb, sp);
    }
    if (count) focus.copy(toWorld(mx / count, mz / count, 0));
    if (f >= s.frames.length - 1 && balls.every((b) => !b.drop || !b.mesh.visible)) {
      const finished = s.done;
      shot = null;
      finished?.();
    }
    dirty = true;
  }

  // ---------------------------------------------------------------- loop
  let raf = 0,
    last = 0,
    alive = true,
    stateRef = null,
    hover = null;
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const raw = (now - (last || now)) / 1000,
      dt = Math.min(0.05, raw);
    last = now;
    // Replays keep to the clock on a slow device; recorded positions are
    // interpolated, so a long step skips frames rather than changing play.
    if (shot) stepReplay(Math.min(0.25, raw));
    // Camera target.
    lamp.visible = view !== "overhead";
    if (view === "overhead") overhead();
    else if (shot) {
      if (view === "player" && shot.cam) {
        perspective();
        want.pos.copy(shot.cam.pos);
        want.target.lerp(focus, 0.04);
      } else broadcast();
    } else if (aim)
      portrait
        ? behind(toWorld(aim.cue[0], aim.cue[1], 0), aim.angle, 0.7, 1.25, 1.5)
        : behind(toWorld(aim.cue[0], aim.cue[1], 0), aim.angle);
    else broadcast();
    const k = look.ready ? 1 - Math.exp(-dt * 7) : 1;
    look.pos.lerp(want.pos, k);
    look.target.lerp(want.target, k);
    look.ready = true;
    const moved =
      camera.position.distanceToSquared(look.pos) > 1e-10 || dirty || shot;
    if (!moved) return;
    camera.position.copy(look.pos);
    camera.lookAt(look.target);
    renderer.render(scene, camera);
    dirty = false;
  }
  resize();
  raf = requestAnimationFrame(frame);
  const observer = new ResizeObserver(resize);
  observer.observe(canvasEl);

  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), -r),
    hit = new T.Vector3();

  return {
    camera,
    renderer,
    scene,
    get view() {
      return view;
    },
    get busy() {
      return !!shot;
    },
    setView(v) {
      view = v;
      look.ready = true;
      dirty = true;
    },
    setBalls(list, state) {
      stateRef = state ?? stateRef;
      setBalls(list);
    },
    /** aim = { cue, angle, power, side, top, guide, legal, nominated, inHand, showCue, stroke } or null */
    setAim(next, state) {
      aim = next;
      stateRef = state ?? stateRef;
      if (aim && stateRef) {
        place(0, aim.cue[0], aim.cue[1]);
        showGuide(stateRef);
      } else showGuide({ balls: [] });
      dirty = true;
    },
    replay(from, result, opts) {
      if (view === "player" && aim) {
        shot = null;
        const keep = { pos: camera.position.clone().setY(Math.max(camera.position.y, 0.75)) };
        replay(from, result, opts);
        keep.pos.addScaledVector(
          new T.Vector3().subVectors(camera.position, look.target).setY(0).normalize(),
          0.4,
        );
        shot.cam = keep;
        focus.copy(look.target);
      } else replay(from, result, opts);
    },
    skip() {
      if (!shot) return;
      shot.t = shot.frames.length / 30 + 1;
      for (const b of balls) if (b.drop) b.drop.t = 1;
    },
    /** Table millimetres under a screen point, or null off the bed. */
    pick(clientX, clientY) {
      const rect = canvasEl.getBoundingClientRect();
      const v = new T.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      ray.setFromCamera(v, camera);
      if (!ray.ray.intersectPlane(plane, hit)) return null;
      return [(hit.x + HL) / M, (hit.z + HW) / M];
    },
    /** Screen position of a table point, in CSS pixels relative to the canvas. */
    project(x, y) {
      const p = toWorld(x, y).project(camera);
      return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height];
    },
    hover(id) {
      if (hover === id) return;
      hover = id;
      dirty = true;
    },
    invalidate() {
      dirty = true;
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        if (o.material) [o.material].flat().forEach((m) => {
          m.map?.dispose?.();
          m.dispose?.();
        });
      });
    },
  };
}
