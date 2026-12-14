// Paint distant scenery once per resize. Near objects live in the 3D scene.
export function paint(canvas, w, h) {
  let d = Math.min(2, 2000 / Math.max(w, h)),
    seed = 58;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  canvas.width = w * d;
  canvas.height = h * d;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) return;
  c.scale(d, d);
  function gradient(x, y, X, Y, ...colors) {
    let g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function disc(x, y, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function glow(x, y, r, color) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    disc(x, y, r, g);
  }
  c.fillStyle = gradient(
    0,
    0,
    0,
    h,
    "#080934",
    "#241675",
    "#7133c8",
    "#ff68bd",
    "#ffc78b",
  );
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 220; i++) {
    let x = rand() * w,
      y = h * (0.81 - (0.72 * x) / w + rand() * 0.28 - 0.16);
    glow(x, y, h * (rand() * 0.21 + 0.025), i % 2 ? "#ff3fc124" : "#288aff23");
  }
  c.globalCompositeOperation = "screen";
  for (let i = 0; i < 1200; i++) {
    const u = rand(),
      x = w * u,
      y =
        h *
        (0.66 -
          0.51 * u +
          0.157 * Math.sin(6 * u) +
          0.26 * (rand() + rand() - 1));
    glow(x, y, (0.011 + rand() * 0.081) * h, i % 2 ? "#a232fc11" : "#2454fc11");
  }
  for (let i = 0; i < (w * h) / 240; i++) {
    const u = rand(),
      x = w * u,
      y =
        h *
        (0.66 -
          0.51 * u +
          0.157 * Math.sin(6 * u) +
          0.5 * (rand() + rand() - 1));
    disc(x, y, rand() * 0.95, "#ccf5ff77");
  }
  c.globalCompositeOperation = "source-over";
  glow(0.76 * w, 0.48 * h, 0.51 * h, "#33ddff92");
  for (let i = 0; i < (w * h) / 1150; i++) {
    let x = rand() * w,
      y = rand() * h,
      r = rand() ** 5 * 1.35 + 0.3;
    disc(x, y, r, "rgba(255,255,255," + (0.34 + rand() * 0.66) + ")");
    if (rand() < 0.053) {
      glow(x, y, 14, "#ffe9ff91");
      c.fillStyle = "#fffcde";
      c.beginPath();
      for (let j = 0; j < 8; j++) {
        let a = j * 0.785,
          k = j % 2 ? 1.4 : 5 * r + 2;
        c.lineTo(x + k * Math.cos(a), y + k * 1.38 * Math.sin(a));
      }
      c.fill();
    }
  }
  for (let i = 0; i < 12; i++) {
    let x = rand() * w,
      y = rand() * 0.64 * h,
      l = rand() * 130 + 33;
    c.fillStyle = gradient(x, y, x + l, y - l * 0.48, "#ffecff", "#ffc1ed00");
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + l, y - l * 0.48);
    c.lineTo(x + 3, y + 1.6);
    c.fill();
  }
  function planet(x, y, r, jupiter) {
    c.save();
    c.translate(x, y);
    c.rotate(jupiter ? 0.29 : -0.34);
    glow(0, 0, r * 1.85, jupiter ? "#ffad5288" : "#50ddff99");
    function orbit(from, to) {
      c.beginPath();
      c.ellipse(0, 0, r * 1.79, r * 0.375, 0, from, to);
      c.strokeStyle = "#ffca94";
      c.lineWidth = r * 0.139;
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, r * 1.98, r * 0.414, 0, from, to);
      c.strokeStyle = "#fff4bc";
      c.lineWidth = r * 0.026;
      c.stroke();
    }
    if (!jupiter) orbit(Math.PI, 2 * Math.PI);
    c.save();
    disc(0, 0, r, jupiter ? "#ffd19d" : "#52e9ff");
    c.clip();
    if (jupiter) {
      for (let i = -1; i < 1;) {
        let b = 0.017 + rand() * 0.12;
        c.fillStyle = ["#ffd798", "#ff8968", "#f56250", "#ffe8bf", "#e45555"][
          Math.floor(rand() * 5)
        ];
        c.beginPath();
        for (let j = -1; j < 1.05; j += 0.025)
          c.lineTo(
            j * r,
            r * (i + 0.083 * (1 - j * j) + 0.011 * Math.sin(j * 13 + i * 20)),
          );
        c.lineTo(r, r * (i + b + 0.13));
        c.lineTo(-r, r * (i + b + 0.13));
        c.fill();
        i += b;
      }
      for (let i = 3; i > 0; i--) {
        c.beginPath();
        c.ellipse(-r * 0.31, 0.31 * r, r * 0.087 * i, r * 0.041 * i, 0, 0, 7);
        c.fillStyle = ["", "#cb3b46", "#fe714b", "#ffcf91"][i];
        c.fill();
      }
    } else
      for (let i = -3; i < 5; i++) {
        c.fillStyle = i % 2 ? "#009ffb" : "#88faff";
        c.fillRect(-r, i * r * 0.32, r * 2, r * 0.082);
      }
    let g = c.createRadialGradient(
      -r * 0.42,
      -r * 0.55,
      0,
      -r * 0.32,
      -r * 0.36,
      r * 1.39,
    );
    ["#fffbdd99", "#ffeeef00", "#5c076386", "#270366de"].forEach((col, i) =>
      g.addColorStop(i / 3, col),
    );
    disc(0, 0, r, g);
    c.shadowBlur = r * 0.24;
    c.shadowColor = "white";
    c.strokeStyle = "#fff3db";
    c.lineWidth = r * 0.033;
    c.stroke();
    c.restore();
    if (!jupiter) orbit(0, Math.PI);
    c.restore();
  }
  planet(
    w * (w / h <= 0.8 ? 0.883 : 0.572),
    h * (w / h <= 0.8 ? 0.417 : 0.109),
    Math.min(w * 0.076, h * 0.089),
    true,
  );
  planet(
    0.092 * w,
    h * (w / h <= 0.8 ? 0.46 : 0.194),
    Math.min(w * 0.059, h * 0.049),
    false,
  );
  // Distant candy clouds with warm edges, scattered sugar and blue shadows.
  for (let layer = 0; layer < 4; layer++) {
    const size = Math.min(h, w) * 0.069;
    const stops = [
      ["#c34baf", "#ff8adc", "#fff8cf"],
      ["#9b39a9", "#fd86c5", "#ffecca"],
      ["#6346ae", "#c574e6", "#ffdbed"],
      ["#34307c", "#6570e8", "#ffd6f9"],
    ][layer];
    for (let j = 0; j < w / size + 1; j++) {
      let baseX = j * size,
        baseY =
          h * (0.9 + 0.069 * layer - 0.19 * Math.pow((2 * baseX) / w - 1, 4)) +
          (rand() - 0.6) * size;
      for (let k = 0; k < 8; k++) {
        const r = (0.39 + rand() * 0.63) * size,
          x = baseX + size * (rand() - 0.5),
          y = baseY + size * (0.15 * Math.sin(j) + k * 0.13);
        const g = c.createRadialGradient(
          x + r * 0.16,
          y + r * 0.48,
          0,
          x,
          y,
          r * 1.04,
        );
        g.addColorStop(0, stops[0]);
        g.addColorStop(0.71, stops[1]);
        g.addColorStop(0.96, stops[2]);
        g.addColorStop(1, stops[1]);
        disc(x, y, r, g);
      }
    }
  }
  // Film grain is optional when canvas readback is restricted.
  let pixel;
  try {
    pixel = c.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return;
  }
  for (let i = 0; i < pixel.data.length; i += 4) {
    const n = (rand() - 0.5) * 12;
    pixel.data[i] += n;
    pixel.data[i + 1] += n;
    pixel.data[i + 2] += n;
  }
  c.putImageData(pixel, 0, 0);
}
