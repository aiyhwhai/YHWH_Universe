// An original Moonpool lobby poster. The game itself always opens on Miniclip.
export function poster(canvas) {
  const g = canvas.getContext("2d"),
    tau = Math.PI * 2;
  g.save();
  g.scale(canvas.width / 1108, canvas.height / 676);
  const shade = (grad, ...colors) => {
    colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v));
    return grad;
  };
  const circle = (x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
  };
  const stroke = (c, width) => {
    g.strokeStyle = c;
    g.lineWidth = width;
    g.stroke();
  };
  const text = (x, y, t, size, c, font = "Pop") => {
    g.fillStyle = c;
    g.font = `${size}px ${font},sans-serif`;
    g.fillText(t, x, y);
  };
  const line = (x, y, u, v, c, r) => {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    stroke(c, r);
  };
  const flare = (x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    for (let n = 0; n < 8; n++) {
      const a = (tau * n) / 8,
        d = r * (n % 2 ? 0.18 : 1);
      g.lineTo(x + d * Math.cos(a), y + d * Math.sin(a) * 1.3);
    }
    g.fill();
  };
  g.fillStyle = shade(
    g.createRadialGradient(716, 184, 30, 627, 332, 722),
    "#246c81",
    "#133961",
    "#241745",
    "#0a0c24",
  );
  g.fillRect(0, 0, 1108, 676);
  for (let i = 0; i < 176; i++) {
    const x = (i * 147.74) % 1108,
      y = 338 + 286 * Math.sin(13.71 * i);
    circle(x, y, (i % 3) + 1, i % 4 ? "#ffffff99" : "#68e1de");
  }
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.ellipse(612, 342, 673 + i * 23, 213 + i * 13, -0.32, 0, tau);
    stroke(i === 2 ? "#fbe39a99" : "#44eada38", i === 2 ? 3 : 2);
  }
  g.lineCap = "round";
  for (const [x, y, a] of [
    [-60, 48, 0.75],
    [-70, 624, -0.95],
  ]) {
    line(x, y, x + 430, y + 390 * a, "#431442", 27);
    line(x, y - 2, x + 430, y + 390 * a, "#fdb251", 18);
    line(x, y - 5, x + 430, y + 390 * a, "#fff2ca", 5);
  }
  function sphere(x, y, r, n, c, ang) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    circle(5, 16, r, "#03082277");
    circle(
      0,
      0,
      r,
      shade(
        g.createRadialGradient(-r * 0.36, -r * 0.52, 0, 0, 0, r),
        "#feffff",
        c,
        c,
        "#080f2b",
      ),
    );
    stroke("#ffda93", r * 0.03);
    circle(2, 1, r * 0.48, "#fff4d6");
    g.textAlign = "center";
    g.textBaseline = "middle";
    text(0, 7, n, r * 0.87, "#120e2d");
    g.beginPath();
    g.arc(0, 0, r * 0.84, 3.8, 4.73);
    stroke("#ffffffc0", r * 0.07);
    g.beginPath();
    g.arc(0, 0, r * 0.9, 0.02, 0.97);
    stroke("#77fff8a1", r * 0.034);
    g.restore();
  }
  sphere(93, 420, 75, 3, "#f7336a", 0.39);
  sphere(222, 477, 69, 1, "#ffaa23", 0.21);
  sphere(976, 92, 44, 2, "#13aeef", 0.19);
  sphere(237, 294, 179, 8, "#1c1942", -0.22);
  g.textAlign = "center";
  text(708, 158, "M O O N P O O L    C L U B", 34, "#92f3db", "Round");
  g.save();
  g.translate(712, 332);
  g.transform(0.91, -0.045, -0.1, 1, 0, 0);
  for (let i = 13; i > 0; i--)
    text(0, i, "8 Ball Pool", 132, i > 7 ? "#0c1331" : "#ca6e42");
  text(
    0,
    0,
    "8 Ball Pool",
    132,
    shade(
      g.createLinearGradient(0, -95, 0, 12),
      "#fff5cd",
      "#fffef4",
      "#ffc968",
    ),
  );
  g.restore();
  text(720, 413, "by Miniclip", 55, "#fbf8de");
  line(520, 487, 910, 487, "#81f1dc", 3);
  text(714, 551, "O F F I C I A L   W E B   G A M E", 28, "#afefea", "Round");
  for (const [x, y, r] of [
    [418, 176, 21],
    [127, 119, 24],
    [344, 433, 26],
    [969, 402, 26],
    [815, 83, 13],
    [430, 534, 16],
  ])
    flare(x, y, r, "#fff3ba");
  g.restore();
}
export function project(canvas, video) {
  const g = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  g.fillStyle = "#060715";
  g.fillRect(0, 0, w, h);
  if (video.readyState < 2 || !video.videoWidth) return;
  const scale = Math.min(w / video.videoWidth, h / video.videoHeight);
  const a = video.videoWidth * scale,
    b = video.videoHeight * scale;
  g.drawImage(video, (w - a) / 2, (h - b) / 2, a, b);
}
