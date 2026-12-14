// Mahdiya's accessories follow the flock's existing head and body rig.
export function vivaOutfit(head, body, { ball, box, ring, line, star }) {
  const mint = "#16cbb1",
    navy = "#0b4660",
    ice = "#e5fffa",
    coral = "#ff6883",
    gold = "#ffc75a";
  for (const s of [-1, 1]) {
    const x = s * 0.367;
    ring(head, navy, x, 0.091, 1.129, 0.285, 0.025);
    ring(head, "!#76f6ea", x, 0.091, 1.125, 0.311, 0.012);
    ball(head, coral, s * 0.55, -0.179, 0.983, 0.114, 0.05, 0.052);
    line(
      head,
      navy,
      [
        [s * 0.65, 0.1, 1.123],
        [s * 0.86, 0.13, 0.965],
        [s * 1.04, 0.17, 0.48],
      ],
      0.029,
    );
    ball(body, ice, s * 0.42, -0.19, 0.47, 0.406, 0.55, 0.37);
    box(body, ice, s * 0.25, -0.044, 0.862, 0.165, 0.55, 0.085).rotation.z =
      -s * 0.56;
    line(
      body,
      navy,
      [
        [s * 0.36, 0.34, 0.69],
        [s * 0.44, 0.06, 0.862],
        [s * 0.35, -0.3, 0.915],
        [s * 0.18, -0.405, 0.928],
        [0, -0.418, 0.93],
      ],
      0.034,
    );
    ball(head, gold, s * 1.432, -0.15, 0.52, 0.064);
  }
  line(
    head,
    navy,
    [
      [-0.081, 0.11, 1.14],
      [0, 0.14, 1.15],
      [0.081, 0.11, 1.14],
    ],
    0.03,
  );
  ball(body, mint, 0, -0.2, 0.624, 0.49, 0.61, 0.255);
  ball(body, navy, 0, -0.48, 0.93, 0.143, 0.143, 0.06);
  ball(body, "#91fff7", 0, -0.48, 0.994, 0.091, 0.091, 0.022);
  box(body, navy, 0.53, -0.196, 0.878, 0.25, 0.16, 0.03);
  box(body, ice, 0.53, -0.195, 0.91, 0.2, 0.11, 0.015);
  box(body, coral, 0.53, -0.195, 0.936, 0.12, 0.028, 0.012);
  box(body, coral, 0.53, -0.195, 0.936, 0.028, 0.1, 0.012);
  const hat = ball(head, mint, 0.055, 1.016, 0.356, 0.935, 0.439, 0.787);
  hat.rotation.z = -0.143;
  ball(head, navy, 0, 0.976, 0.726, 0.844, 0.122, 0.495);
  for (let s of [-1, 1])
    ball(head, coral, s * 0.077, 1.141, 1.14, 0.103, 0.15, 0.07).rotation.z =
      -s * 0.63;
  star(head, -0.813, 0.725, 0.871, 0.215, gold);
}
