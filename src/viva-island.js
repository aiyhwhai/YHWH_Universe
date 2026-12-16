import { piece } from "./atelier.js?v=04dc00b1f09e";
import { starOffset } from "./objectives.js?v=a594a26a4d4e";
import {
  T,
  ball,
  box,
  cyl,
  mesh,
  group,
  ring,
  batch,
  sheep,
  star,
} from "./models.js?v=0f7d92e42103";
const teal = "#13c8b3",
  ink = "#122857",
  white = "#e4faff",
  mint = "!#79fff0",
  gold = "#ffc95c";
const tau = 2 * Math.PI;

// This display stays local until a visitor chooses to load the real prototype.
function welcome() {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const c = canvas.getContext("2d"),
    sky = c.createLinearGradient(0, 0, 1240, 670);
  sky.addColorStop(0, "#0c2759");
  sky.addColorStop(0.58, "#075473");
  sky.addColorStop(1, "#08bfa4");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1280, 720);
  c.lineJoin = c.lineCap = "round";
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s < 0 ? 0 : 1280, s < 0 ? 670 : 16);
    for (let i = 1; i <= 5; i++) {
      c.strokeStyle = "#81ffe32b";
      c.lineWidth = 7;
      c.beginPath();
      c.arc(0, 0, 72 * i, 0, tau);
      c.stroke();
    }
    c.restore();
  }
  for (let i = 0; i < 34; i++) {
    c.fillStyle = "#cefff9a0";
    c.beginPath();
    c.arc((i * 97) % 1280, (i * 193) % 720, 1 + (i % 4), 0, tau);
    c.fill();
  }
  c.textAlign = "center";
  c.fillStyle = "#9fffea";
  c.font = "bold 34px sans-serif";
  c.fillText("C O M M U N I T Y    P R O J E C T    /    0 1", 640, 123);
  c.fillStyle = "#1addc6";
  c.beginPath();
  (c.roundRect || c.rect).call(c, 138, 208, 162, 162, 45);
  c.fill();
  c.lineWidth = 12;
  c.strokeStyle = "#fff";
  c.beginPath();
  c.moveTo(163, 289);
  for (const [x, y] of [
    [190, 289],
    [205, 259],
    [231, 320],
    [246, 289],
    [275, 289],
  ])
    c.lineTo(x, y);
  c.stroke();
  c.fillStyle = "#ffffff";
  c.font = "900 187px sans-serif";
  c.fillText("VivaPath", 728, 352, 787);
  c.font = "50px sans-serif";
  c.fillText("Clarity along your care journey.", 640, 461);
  c.fillStyle = "#aeffec";
  c.beginPath();
  (c.roundRect || c.rect).call(c, 404, 530, 472, 100, 50);
  c.fill();
  c.fillStyle = "#0a3458";
  c.font = "bold 46px sans-serif";
  c.fillText("Explore the app  →", 640, 595);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}
export function vivaIsland(land, w) {
  const root = group(land, w.x, 0, w.z),
    base = group(root);
  if (!piece(root, "Cliff", 0, -0.253, 0, 4.694, "stone"))
    cyl(root, "#433978", 0, -6, 0, 18, 11, 7);
  for (const sign of [-1, 1]) {
    piece(base, "Willow", sign * 11.87, 0, -6, 1.98);
    piece(base, "Bloom", sign * 11.43, 0, -4, 1.888);
  }
  cyl(root, teal, 0, -0.55, 0, 18.24, 1.06, 18);
  cyl(base, "#36588c", 0, -0.22, 0, 14.4, 0.43);
  for (const r of [6.8, 14.1, 17.92])
    ring(base, mint, 0, 0.03, 0, r, 0.067).rotation.x = Math.PI / 2;
  for (let j = 0; j < 28; j++) {
    const g = group(base);
    g.rotation.y = (j * tau) / 28;
    ball(g, mint, 0, 0.27, 17.7, 0.19);
    box(g, white, 0, 0.018, 12.9, 0.18, 0.04, 1.3);
    if (j % 7 < 2) continue;
    const h = 3 + 2 * Math.cos(j * 2.7),
      bud = group(g, 0, 0, 16.3);
    cyl(bud, ink, 0, h / 2, 0, 0.21, h, 0.38);
    cyl(bud, white, 0, 0.45, 0, 1.34, 0.9, 1.05);
    cyl(bud, teal, 0, 0.89, 0, 1.45, 0.19);
    for (let i = -1; i <= 1; i++) {
      ball(
        bud,
        ["#fd8ba0", "#61e6c6", "#ffca72", "#a7a5ff"][j % 4],
        i * 0.96,
        h + 1 - Math.abs(i),
        0,
        1.38,
        1.85,
        1.41,
      );
      ball(bud, mint, i * 0.65, 1.15, -0.49, 0.18);
    }
  }
  // Starlit stepping stones lead from the landing pad to the keyboard.
  for (let i = 0; i < 12; i++) {
    const z = 12.4 - i * 1.41;
    box(
      base,
      i % 2 ? "#7ecaca" : "#8adfd4",
      Math.sin(i * 0.65) * 0.5,
      0.015,
      z,
      4.32,
      0.04,
      1.25,
    );
    for (const s of [-1, 1])
      ball(
        base,
        mint,
        s * 2.7 + Math.sin(i * 0.65) * 0.5,
        0.07,
        z,
        0.14,
        0.065,
        0.14,
      );
  }
  const display = group(base, 0, 5.45, -8.25);
  box(display, ink, 0, 0, -0.38, 15.92, 9.58, 1.05);
  box(display, white, 0, 0, 0.16, 15.6, 9.28, 0.15);
  box(display, teal, 0, 0, 0.23, 14.95, 8.66, 0.08);
  mesh(display, new T.PlaneGeometry(14.4, 8.1), welcome(), 0, 0, 0.28);
  for (const s of [-1, 1]) {
    const x = s * 8.15;
    cyl(display, white, x, 0, -0.3, 0.46, 9.8);
    for (const y of [-4.6, 4.6]) cyl(display, gold, x, y, -0.3, 0.53, 0.42);
    star(display, x, 5.45, -0.3, 0.65, gold);
    cyl(base, ink, x * 0.8, 0.6, -8.25, 0.84, 1.2, 1.08);
    cyl(base, mint, x * 0.8, 0.31, -8.25, 1.07, 0.15);
    for (let i = 0; i < 7; i++) {
      const g = group(base, s * (7.2 + 0.67 * i), 0, 5 + i * 0.62);
      for (let k = 0; k < 5; k++)
        ball(
          g,
          i % 2 ? "#ff7b99" : "#f2a0ff",
          0.36 * Math.cos((tau * k) / 5),
          0.31 + 0.36 * Math.sin((tau * k) / 5),
          0,
          0.28,
        );
      ball(g, gold, 0, 0.31, 0.2, 0.26);
    }
  }
  const keyboard = group(base, 0, 0.35, -4.9);
  keyboard.rotation.x = 0.19;
  box(keyboard, ink, 0, 0, 0, 9, 0.49, 2.1);
  for (let j = 0; j < 3; j++)
    for (let i = -7; i <= 7; i++) {
      if (j === 2 && Math.abs(i) <= 3) continue;
      box(
        keyboard,
        i === 7 || i === -7 ? teal : white,
        i * 0.56,
        0.31,
        (j - 1) * 0.6,
        0.497,
        0.2,
        0.493,
      );
    }
  box(keyboard, mint, 0, 0.32, 0.6, 3.8, 0.2, 0.49);
  ball(keyboard, white, 5.5, 0.04, 0, 0.61, 0.41, 0.88);
  box(keyboard, ink, 5.5, 0.44, -0.16, 0.13, 0.12, 0.3);
  cyl(base, "#203b63", -3.68, 0.078, 2.6, 1.63, 0.105);
  ring(base, mint, -3.68, 0.112, 2.6, 1.56, 0.079).rotation.x = Math.PI / 2;
  batch(base);
  const lead = sheep(base, "mahdiya");
  lead.position.set(-3.68, 1.24, 2.6);
  lead.scale.setScalar(1.13);
  const prize = group(root, starOffset(w.type), 1.49, -4);
  star(prize, 0, 0, 0, 1.01, gold);
  ring(prize, "!#fff7af", 0, 0, 0, 1.59, 0.07);
  return {
    base,
    prize,
    tick(p, t) {
      const dx = p.x - w.x + 3.68,
        dz = p.z - w.z - 2.6;
      const near = Math.hypot(dx, dz) < 11;
      lead.animate(t, near && Math.sin(t * 1.51) > -0.34);
      lead.rotation.y = near ? Math.atan2(dx, Math.max(4, dz)) : 0.25;
    },
  };
}
