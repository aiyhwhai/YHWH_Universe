import { piece } from "./atelier.js?v=04dc00b1f09e";
import {
  T,
  group,
  mesh,
  ball,
  box,
  cyl,
  ring,
  batch,
  white,
} from "./models.js?v=d9f1f303d1fb";
import { opponentFor, points } from "./tennis.js?v=6b267296c705";

const midnight = "#19194d",
  steel = "#515780",
  lamp = "!#fffce2";
function board(parent, w, h, x, y, z, vertical = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = vertical ? 84 : 168;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({ map: texture });
  const panel = mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z);
  return {
    panel,
    write(label, color, detail = "") {
      const c = canvas.getContext("2d");
      if (!c) return;
      const H = canvas.height;
      c.fillStyle = "#101435";
      c.fillRect(0, 0, 1024, H);
      c.fillStyle = color;
      c.fillRect(0, 0, 1024, 5);
      c.fillRect(0, H - 5, 1024, 5);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = vertical
        ? "italic 58px Pop, sans-serif"
        : "italic 90px Pop,sans-serif";
      c.fillStyle = "white";
      c.fillText(label, 512, detail ? 69 : H / 2 + 3, 945);
      if (detail) {
        c.fillStyle = color;
        c.font = "900 40px Round, sans-serif";
        c.fillText(detail, 512, 130, 920);
      }
      texture.needsUpdate = true;
    },
  };
}
function surface(kind) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1536;
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, 1024, 1536);
  let seed = 318;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) {
    c.fillStyle =
      i % 2
        ? kind === "GRASS"
          ? "#1a283230"
          : kind === "CLAY"
            ? "#5d281508"
            : "#1a283214"
        : "#1c102204";
    c.fillRect(0, i * 96, 1024, 96);
  }
  c.fillStyle = "#34284c20";
  for (let i = 0; i < 106000; i++)
    c.fillRect(rand() * 1024, rand() * 1536, rand() * 3, rand() * 4);
  for (const x of [0, 1024]) {
    const edge = c.createLinearGradient(x, 0, x === 0 ? 157 : 867, 0);
    edge.addColorStop(0, "#00033d40");
    edge.addColorStop(1, "#00033d00");
    c.fillStyle = edge;
    c.fillRect(x === 0 ? 0 : 867, 0, 157, 1536);
  }
  // Soft contact at the back wall and fine aggregate under the paint.
  for (const y of [0, 1536]) {
    const fade = c.createLinearGradient(0, y, 0, y ? 1280 : 256);
    fade.addColorStop(0, "#0a0a3f44");
    fade.addColorStop(1, "#112b5600");
    c.fillStyle = fade;
    c.fillRect(0, y ? 1280 : 0, 1024, 256);
  }
  for (let i = 0; i < 80; i++) {
    c.strokeStyle = "#fffef313";
    c.lineWidth = 1 + rand() * 1.7;
    c.beginPath();
    c.arc(80 + 864 * rand(), rand() * 1536, 12 + rand() * 64, 0, rand() * 1.46);
    c.stroke();
  }
  if (kind === "CLAY" || kind === "GRASS") {
    for (const by of [96, 1440]) {
      for (let i = 0; i < 1700; i++) {
        c.fillStyle = i % 3 ? "#602d1b14" : "#ffe18517";
        const x = 512 + 450 * (rand() + rand() - 1),
          y = by + 119 * (rand() + rand() - 1);
        c.fillRect(x, y, kind === "CLAY" ? 13 : 4, rand() * 8);
      }
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const round = new T.SphereGeometry(1, 8, 6);
function fan(g, x, y, z, rotation, i) {
  const f = group(g, x, y, z);
  f.rotation.y = rotation + Math.sin(i * 31.1) * 0.25;
  f.scale.setScalar(0.87 + 0.16 * (0.5 + 0.5 * Math.sin(i * 73.9)));
  f.rotation.z = Math.sin(i * 2.821) * 0.103;
  if (
    piece(
      f,
      "Fan" + (Math.floor(Math.abs(Math.sin(i * 12.9898) * 43758.5453)) % 4),
    )
  )
    return;
  const dot = (color, x, y, z, w, h = w, d = w) =>
    mesh(f, round, color, x, y, z).scale.set(w, h, d);
  const jersey = [white, "#fe4864", "#5be5de", "#fab536", "#6572ff", white][
    (i * 7 + Math.floor(i / 5)) % 6
  ];
  dot(jersey, 0, 0, 0, 0.29, 0.26, 0.23);
  dot(white, 0, 0.28, 0.05, 0.255, 0.24, 0.21);
  dot("#3a2549", 0, 0.28, 0.203, 0.192, 0.177, 0.09);
  for (const s of [-1, 1]) {
    dot("#592d59", s * 0.24, 0.34, 0.071, 0.091, 0.069, 0.076);
    dot(lamp, s * 0.072, 0.31, 0.288, 0.034, 0.05, 0.026);
  }
  dot(jersey, 0, 0.473, 0.06, 0.21, 0.091, 0.204);
}
function lightTower(g, x, z, side) {
  const mast = group(g, x, 0, z);
  mast.rotation.y = -side * 0.53;
  for (const s of [-1, 1]) cyl(mast, steel, s * 0.33, 3.8, 0, 0.084, 7.6);
  for (let j = 0; j < 7; j++)
    box(mast, white, 0, j + 0.5, 0, 0.062, 1.26, 0.051).rotation.z =
      j % 2 ? 0.61 : -0.61;
  const lamps = group(mast, 0, 7.23, 0);
  lamps.rotation.x = 0.39;
  box(lamps, midnight, 0, 0, 0, 3.48, 1.48, 0.29);
  for (let i = -3; i <= 3; i++)
    for (let j = -1; j <= 1; j++)
      box(lamps, lamp, i * 0.465, j * 0.422, 0.171, 0.344, 0.32, 0.11);
}
export function grandstand(root) {
  const fixture = group(root),
    rear = group(root),
    fans = [],
    signs = [];
  let tex = surface(),
    materialKind;
  const paint = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.88,
      metalness: 0,
    }),
    edge = new T.MeshBasicMaterial({ map: tex }),
    trim = new T.MeshBasicMaterial();
  const shade = new T.MeshBasicMaterial({
    color: "#120e46",
    transparent: true,
    opacity: 0.156,
    depthWrite: false,
  });
  // Shadow of the tape and the two post anchors, biased off-centre.
  box(fixture, shade, 0, 0.043, 0.363, 9.7, 0.009, 0.434);
  for (const x of [-4.78, 4.78])
    ball(fixture, shade, x, 0.047, 0.373, 0.163, 0.006, 0.492);
  box(fixture, midnight, 0, -0.55, 0, 13.85, 1.08, 18.42);
  box(fixture, edge, 0, -0.065, 0, 13.55, 0.13, 18.26);
  box(fixture, paint, 0, 0.008, 0, 8.86, 0.015, 13.66);
  const line = (x, z, w, h) => box(fixture, lamp, x, 0.026, z, w, 0.012, h);
  for (const s of [-1, 1]) {
    piece(fixture, "RegattaCup", s * 5.87, 0, -7.77, 0.972, "metal");
    line(0, 6.83 * s, 8.94, 0.085);
    line(0, s * 3.58, 7.84, 0.058);
    line(s * 4.43, 0, 0.068, 13.69);
    line(s * 3.91, 0, 0.056, 13.67);
    line(0, s * 6.66, 0.067, 0.34);
    cyl(fixture, midnight, s * 4.78, 0.57, 0, 0.069, 1.14);
    cyl(fixture, white, s * 4.78, 0.6, 0, 0.079, 0.185);
    ball(fixture, white, s * 4.78, 1.16, 0, 0.088);
    box(fixture, midnight, s * 6.78, 0.46, 0, 0.21, 0.96, 18.2);
    box(fixture, trim, s * 6.78, 0.97, 0, 0.22, 0.076, 18.2);
    const sign = board(root, 13.68, 0.78, s * 6.662, 0.46, 0, true);
    sign.panel.rotation.y = (-s * Math.PI) / 2;
    signs.push(sign);
    for (let j = 0; j < 5; j++) {
      const x = s * (7.31 + 0.841 * j),
        y = j * 0.52;
      box(fixture, steel, x, y * 0.5, 0, 0.88, y + 0.6, 16.75);
      const section = group(root);
      fans.push(section);
      for (let i = -10; i <= 10; i++) {
        const z = i * 0.79;
        if (i === -5 || i === 5) {
          box(fixture, white, x, y + 0.31, z, 0.83, 0.08, 0.56);
          continue;
        }
        const seat = piece(fixture, "TerraceSeat", x, y + 0.682, z);
        if (seat) seat.rotation.y = (-s * Math.PI) / 2;
        else {
          box(
            fixture,
            (j + Math.abs(i)) % 2 ? midnight : "#484da3",
            x + s * 0.2,
            y + 0.68,
            z,
            0.26,
            0.78,
            0.72,
          );
          box(fixture, midnight, x, y + 0.376, z, 0.63, 0.17, 0.72);
        }
        if ((i + j * 3) % 11 !== 0)
          fan(
            section,
            x,
            y + 0.69,
            z,
            -s * Math.PI * 0.5,
            (i + 11) * 13 + j * 129 + (s + 1) * 31,
          );
      }
    }
    for (let i = -3; i <= 3; i++) {
      box(fixture, steel, s * 11.41, 2.4, i * 2.7, 0.12, 4.85, 0.13);
      box(
        fixture,
        white,
        s * 10.36,
        4.57,
        i * 2.7,
        2.43,
        0.094,
        0.1,
      ).rotation.z = -s * 0.18;
    }
    for (let section = 0; section < 6; section++) {
      const rib = piece(
        fixture,
        "SkyTruss",
        s * 9.57,
        4.51,
        -7 + section * 2.8,
      );
      if (rib) rib.rotation.y = (-s * Math.PI) / 2;
      const canopy = piece(
        fixture,
        "Parasol",
        s * 11.52,
        4.01,
        -7 + section * 2.8,
      );
      if (canopy) canopy.rotation.y = s > 0 ? Math.PI : 0;
      else
        box(
          fixture,
          midnight,
          s * 10.36,
          4.83,
          -7 + section * 2.8,
          2.78,
          0.19,
          2.81,
        ).rotation.z = -s * 0.18;
    }
    for (const z of [-4.04, 3.98]) {
      for (const sign of [-1, 1]) {
        const rail = box(
          fixture,
          white,
          s * 8.98,
          1.98,
          z + sign * 0.338,
          4.967,
          0.062,
          0.063,
        );
        rail.rotation.z = s * 0.551;
        for (let k = 0; k < 5; k++)
          cyl(
            fixture,
            steel,
            s * (7.31 + 0.841 * k),
            0.781 + 0.52 * k,
            z + sign * 0.338,
            0.029,
            0.89,
          );
      }
    }
    box(fixture, trim, s * 9, 5.095, 0, 0.075, 0.19, 17.45);
    lightTower(fixture, s * 8, -7.84, s);
    for (const z of [-5, 5]) {
      const bench = piece(fixture, "Sideline", s * 5.91, 0, z);
      if (bench) {
        bench.rotation.y = s > 0 ? Math.PI : 0;
        continue;
      }
      box(fixture, midnight, s * 5.91, 0.24, z, 0.68, 0.39, 1.92);
      box(fixture, white, s * 5.91, 0.51, z, 0.73, 0.147, 1.96);
      for (let i = 0; i < 3; i++)
        cyl(fixture, trim, s * 5.91, 0.73, z + 0.5 - 0.21 * i, 0.072, 0.32);
    }
  }
  line(0, 0, 0.052, 7.21);
  // The net tape dips in the middle. Mesh threads stop at the tape.
  const netHeight = (x) => 0.932 + 0.183 * (x / 4.78) ** 2;
  for (let i = -35; i <= 35; i++) {
    const x = (4.78 * i) / 35,
      y = netHeight(x);
    box(fixture, "#12152a", x, y / 2, 0, 0.016, y, 0.015);
  }
  for (let i = -8; i < 8; i++) {
    const x = i * 0.598 + 0.299,
      y = netHeight(x);
    for (let j = 1; j <= 9; j++) {
      const tape = j === 9;
      box(
        fixture,
        tape ? lamp : "#161737",
        x,
        (y * j) / 9,
        0,
        0.606,
        tape ? 0.067 : 0.017,
        tape ? 0.061 : 0.016,
      ).rotation.z = (0.016 * x * j) / 9;
    }
  }
  box(fixture, white, 0, 0.48, 0, 0.072, 0.92, 0.037);
  // Chair umpire, ladder, seat and canopy outside the doubles alley.
  for (const x of [-6.16, -5.56])
    for (const z of [-0.38, 0.38]) cyl(fixture, white, x, 1, z, 0.046, 2.04);
  for (let j = 0; j < 6; j++)
    box(fixture, white, -5.86, 0.21 + j * 0.31, 0.397, 0.65, 0.056, 0.067);
  box(fixture, midnight, -5.86, 2, 0, 0.96, 0.29, 1.16);
  const ump = group(fixture, -5.87, 2.47, 0);
  ump.scale.setScalar(1.46);
  fan(ump, 0, 0, 0, Math.PI / 2, 2);
  cyl(fixture, steel, -6.27, 2.86, 0, 0.053, 2.11);
  cyl(fixture, trim, -5.96, 3.95, 0, 0.29, 0.38, 0.99);
  // Match-only upper gallery keeps the island's rear walking route open.
  for (let j = 0; j < 4; j++) {
    const y = j * 0.51,
      z = -9.62 - j * 0.83;
    box(rear, steel, 0, y * 0.5, z, 21, 0.58 + y, 0.89);
    for (let i = -12; i <= 12; i++) {
      if (Math.abs(i) < 5 || Math.abs(i) === 9) continue;
      box(rear, midnight, i * 0.81, y + 0.71, z - 0.18, 0.72, 0.74, 0.24);
      fan(rear, i * 0.81, y + 0.67, z, 0, j * 15 + i + 34);
    }
  }
  box(rear, midnight, 0, 2.57, -10.51, 7.83, 2.69, 0.49);
  box(rear, trim, 0, 4.02, -10.51, 7.9, 0.13, 0.61);
  const main = board(rear, 7.52, 2.36, 0, 2.57, -10.23);
  const back = board(rear, 13.3, 1.07, 0, 0.57, -8.83, true);
  box(rear, midnight, 0, 0.54, -9, 13.61, 1.12, 0.25);
  // Cantilevered upper concourse wraps around the live scoreboard.
  const suites = group(rear);
  for (let j = -5; j <= 5; j++) {
    const x = j * 2.04,
      z = -12.972 + j * j * 0.047;
    const suite = group(suites, x, 2.36, z);
    suite.rotation.y = -j * 0.092;
    piece(suite, "MediaBox");
    for (let k = -1; k <= 1; k += 2)
      fan(suite, 0.399 * k, 0.89, 0.06, 0, 82 + j * 3 + k);
  }
  box(rear, midnight, 0, 2.23, -12.05, 22, 0.328, 1.48);
  for (let s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const flag = group(rear, s * (4.88 + k * 2.27), 4.34, -12.19 + k * 0.29);
      cyl(flag, white, 0, 0.933, 0, 0.042, 2.11);
      box(
        flag,
        [trim, "#ff7b99", "#ffcf46"][k],
        0.637,
        1.637,
        0,
        1.324,
        0.676,
        0.059,
      );
      piece(flag, "OrbitStar", 0.649, 1.64, 0.049, 0.259);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const z = -11.72 + i * i * 0.143;
    const beam = piece(rear, "SkyTruss", i * 2.8, 4.89, z);
    if (beam) beam.rotation.y = -i * 0.099;
    const roof = box(rear, midnight, i * 2.8, 5.19, z - 1.42, 2.88, 0.12, 3);
    roof.rotation.y = -i * 0.099;
    roof.rotation.x = -0.06;
    box(rear, trim, i * 2.8, 5.12, z, 2.86, 0.084, 0.093).rotation.y =
      -i * 0.099;
  }
  batch(fixture);
  batch(rear);
  // Keep only five instanced groups for synchronized crowd waves.
  const rows = [];
  for (let i = 0; i < 5; i++) {
    const r = group(root);
    r.add(fans[i], fans[i + 5]);
    batch(r);
    rows.push(r);
  }
  let previous, shown;
  return (s, t, match) => {
    const plan = opponentFor(s);
    rear.visible = match;
    if (plan !== previous) {
      previous = plan;
      shown = "";
      const kind = ["CLAY", "GRASS"].includes(plan.surface)
        ? plan.surface
        : "HARD";
      if (kind !== materialKind) {
        if (kind !== "HARD" || materialKind) {
          const old = tex;
          paint.map = edge.map = tex = surface(kind);
          old?.dispose();
        }
        paint.roughness =
          kind === "CLAY"
            ? 0.97
            : kind === "GRASS"
              ? 0.88
              : plan.surface === "GLASS"
                ? 0.38
                : 0.66;
        materialKind = kind;
      }
      paint.color.set(plan.paint);
      edge.color.set(plan.edge).multiplyScalar(0.69);
      trim.color.set(plan.edge);
      for (const sign of signs)
        sign.write("ROCKETSHEEP    •    ODYSSEY    •    SKY TOUR", plan.edge);
      back.write(
        (plan.court + "    /    " + (plan.surface || "SKY CUP")).toUpperCase(),
        plan.edge,
      );
    }
    if (match) {
      const value = points(s).join("   –   ");
      const label = s.drill
        ? s.drill === "serve"
          ? "SERVE DRILL"
          : s.drill === "volley"
            ? "VOLLEY DRILL"
            : "TARGET PRACTICE"
        : "YOU    " + value + "    " + plan.name.toUpperCase();
      const detail =
        plan.court.toUpperCase() +
        "   •   RALLY " +
        (s.rally || 0) +
        "   /   BEST " +
        (s.longest || 0);
      if (shown !== label + detail) {
        shown = label + detail;
        main.write(label, plan.edge, detail);
      }
    }
    rows.forEach((g, i) => {
      const x = match && s.ball ? s.ball.x || 0 : 0;
      g.position.x = x * 0.013;
      g.position.z =
        Math.cos(2 * t + i) * 0.017 +
        (match && s.phase === "point" ? 0.082 : 0);
    });
    // The crowd reacts to the play: a wave rolls round the stand after your
    // winners and long rallies, a smaller ripple for the rival's points, and
    // they hush and hold still through a long rally.
    const point = match && s.phase === "point",
      ours = point && s.lastWinner === 1,
      big = ours && ((s.longest || 0) >= 6 || s.rally >= 6 || s.rally === 1),
      hush = match && s.phase === "play" && (s.rally || 0) >= 6;
    rows.forEach((g, i) => {
      if (big) {
        const k = Math.sin(t * 7 - i * 1.15);
        g.position.y = 0.24 * Math.max(0, k);
        return;
      }
      g.position.y =
        (point
          ? ours
            ? 0.185
            : 0.07
          : hush
            ? 0.006
            : s.arm > 0.21 || s.other > 0.21
              ? 0.052
              : 0.018) * Math.abs(Math.sin(t * (4.6 + i * 0.24) - i * 0.76));
    });
  };
}
