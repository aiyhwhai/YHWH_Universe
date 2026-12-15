import { holes, aimRay, targets } from "./billiards.js?v=aba7b153f181";
const tau = 2 * Math.PI;
const inks = [
  "#fff5d5",
  "#ffc000",
  "#1878f7",
  "#ef2838",
  "#9740ec",
  "#ff690a",
  "#00ad75",
  "#a62a48",
  "#131330",
];
export const colorOf = (i) => inks[i > 8 ? i - 8 : i];
const pad = 54;
function disk(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}
function panel(g, x, y, w, h, r, c) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = c;
  g.fill();
}
function line(g, x, y, u, v, size, color) {
  g.strokeStyle = color;
  g.lineWidth = size;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
}
function grad(g, x, y, u, v, colors) {
  const p = g.createLinearGradient(x, y, u, v);
  colors.forEach((c, i) => p.addColorStop(i / (colors.length - 1), c));
  return p;
}
const brass = ["#fffbd9", "#ffbf58", "#914629", "#e4ae63", "#703347"];
function frame(g) {
  const colors = grad(g, 0, -54, 0, 554, brass);
  panel(g, -54, -54, 1108, 608, 46, "#1b092b");
  panel(g, -51, -51, 1102, 602, 43, colors);
  panel(
    g,
    -48,
    -48,
    1096,
    596,
    40,
    grad(g, 0, -48, 0, 548, [
      "#bd6452",
      "#63203e",
      "#321430",
      "#813840",
      "#402035",
    ]),
  );
  for (let y = -43; y <= 543; y += 3) {
    let u = Math.cos(0.4 * y);
    line(
      g,
      -30,
      y,
      1030,
      y + u * 2,
      1,
      "rgba(255,195,110," + (0.056 + 0.046 * u) + ")",
    );
  }
  panel(g, -23, -23, 1046, 546, 28, colors);
  panel(g, -21, -21, 1042, 542, 26, "#004048");
  panel(
    g,
    -18,
    -18,
    1036,
    536,
    19,
    grad(g, 0, -18, 0, 518, ["#2fbda7", "#075a66", "#17bca2"]),
  );
  panel(g, -3, -3, 1006, 506, 17, "#083342");
  const cloth = g.createRadialGradient(458, 172, 80, 500, 250, 560);
  cloth.addColorStop(0, "#107c77");
  cloth.addColorStop(0.8, "#086565");
  cloth.addColorStop(1, "#085257");
  panel(g, 0, 0, 1000, 500, 15, cloth);
  for (let i = 0; i < 50000; i++) {
    const x = (i * 157.957) % 996,
      y = (i * 173.82747) % 494;
    g.fillStyle = i % 2 ? "#000f1310" : "#b9fff810";
    g.fillRect(x + 2, y + 2, 1.3, 1);
  }
  g.save();
  g.shadowBlur = 22;
  g.strokeStyle = "#0006";
  g.shadowColor = "#000";
  g.lineWidth = 7;
  g.strokeRect(-2, -2, 1004, 504);
  g.restore();
  line(g, 236, 2, 236, 498, 1, "#deffff33");
  disk(g, 750, 250, 4, "#fff7dd88");
  g.save();
  g.translate(500, 250);
  g.rotate(-0.16);
  g.textAlign = "center";
  g.fillStyle = "#c7ffcd1a";
  g.font = "italic 900 46px Georgia";
  g.fillText("Moonpool", 0, -1);
  g.font = "bold 14px sans-serif";
  g.fillText("★    R O C K E T S H E E P    ★", 0, 28);
  g.restore();
  for (const a of [-34, 534]) {
    for (let i = 1; i < 8; i++)
      if (i !== 4) disk(g, i * 125, a, 3.8, "#ffeab7");
    for (let i = 1; i < 4; i++)
      disk(g, a < 0 ? a : 1034, i * 125, 3.8, "#ffeab7");
  }
  for (const [x, y] of holes) {
    const r = x === 500 ? 27 : 30;
    disk(g, x, y, r + 5, grad(g, x, y - r, x, y + r, brass));
    disk(g, x, y, r, "#241128");
    disk(g, x, y + 1, r - 4, "#060615");
  }
}
function orb(g, n, x, y) {
  disk(g, x + 2, y + 5, 14.4, "#0005");
  disk(g, x + 1, y + 3, 14.2, "#00162768");
  g.save();
  g.translate(x, y);
  disk(g, 0, 0, 14, n > 8 ? "#fff7da" : colorOf(n));
  g.clip();
  if (n > 8) {
    g.rotate(-0.32);
    g.fillStyle = colorOf(n);
    g.fillRect(-15, -9, 30, 18);
    g.rotate(0.32);
  }
  if (n) {
    disk(g, 0, 0, 7.9, "#fffbe9");
    g.font = "900 12px Arial,sans-serif";
    g.textAlign = "center";
    g.fillStyle = "#150f24";
    g.fillText(n, 0, 4);
  }
  const shade = g.createRadialGradient(-4, -6, 3, -4, -5, 19);
  shade.addColorStop(0, "#ffffff15");
  shade.addColorStop(0.5, "#48203405");
  shade.addColorStop(0.91, "#0702248f");
  shade.addColorStop(1, "#ffffff50");
  disk(g, 0, 0, 14, shade);
  disk(g, -6.2, -8, 3, "#ffffffd4");
  disk(g, -1.7, -10, 1.3, "white");
  g.restore();
}
function guide(g, state, { cue, angle, power, call }) {
  const [x, y] = cue,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  const ray = aimRay(state.balls, cue, angle),
    legal = targets(state);
  const ok = legal.includes(ray.id);
  const c = ray.id && !ok ? "#ff8b89" : "#f2ffdf";
  g.save();
  if (legal[0] === 8)
    holes.forEach(([u, v], k) => {
      g.strokeStyle = k === call ? "#ffe05c" : "#ffffffaa";
      g.lineWidth = k === call ? 8 : 3;
      g.beginPath();
      g.arc(u, v, 35, 0, tau);
      g.stroke();
    });
  g.setLineDash([6, 7]);
  line(g, x, y, ray.x, ray.y, 2.4, c);
  g.setLineDash([]);
  disk(g, ray.x, ray.y, 14, c + "25");
  g.lineWidth = 2;
  g.strokeStyle = c;
  g.stroke();
  if (ray.id) {
    const [a, b] = state.balls[ray.id];
    line(g, a, b, a + (a - ray.x) * 3, b + (b - ray.y) * 3, 2.4, c);
  }
  g.translate(x, y);
  g.rotate(angle);
  g.translate(-21 - power * 13, 0);
  const shaft = grad(g, 0, -6, 0, 6, [
    "#66331f",
    "#ffeebb",
    "#ffc477",
    "#4d160e",
  ]);
  g.fillStyle = shaft;
  g.beginPath();
  g.moveTo(0, -3.3);
  g.lineTo(0, 3.3);
  g.lineTo(-293, 8);
  g.lineTo(-293, -8);
  g.fill();
  panel(g, -294, -8, 122, 16, 2, "#2c1633");
  for (const d of [175, 184, 257]) panel(g, -d, -8, 4, 16, 1, "#eeb154");
  panel(g, -5, -3.5, 6, 7, 2, "#7aedff");
  g.restore();
}
export function makeBoard(canvas, large = false) {
  const ratio = large ? 1 : 1.55,
    top = large ? 68 : 0;
  const surface = document.createElement("canvas");
  surface.width = canvas.width = Math.round(1108 * ratio);
  canvas.height = Math.round((608 + top) * ratio);
  surface.height = Math.round(608 * ratio);
  const g = canvas.getContext("2d"),
    bg = surface.getContext("2d");
  bg.scale(ratio, ratio);
  bg.translate(pad, pad);
  frame(bg);
  return (state, balls, aim, title) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (large) {
      g.fillStyle = "#160f32";
      g.fillRect(0, 0, 1108, 676);
      g.fillStyle = "#fff0ba";
      g.font = "900 italic 42px Georgia";
      g.fillText("Moonpool Club", 24, 47);
      g.fillStyle = "#77ffdf";
      g.font = "bold 26px sans-serif";
      g.textAlign = "right";
      g.fillText(title, 1083, 43, 724);
      g.textAlign = "left";
    }
    g.drawImage(surface, 0, top);
    g.scale(ratio, ratio);
    g.translate(pad, pad + top);
    if (aim) guide(g, state, aim);
    balls.forEach((p, n) => {
      if (p) orb(g, n, ...(n === 0 && aim ? aim.cue : p));
    });
  };
}
