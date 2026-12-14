import {
  group,
  ball,
  cyl,
  ring,
  box,
  sheep,
  batch,
  white,
  gold,
  star,
} from "./models.js?v=fe71fea0ae1a";
export function court(scene) {
  const root = group(scene, 0, 30, 0);
  const base = group(root);
  box(base, "#443baa", 0, -0.52, 0, 13.4, 0.9, 17.4);
  box(base, "#20bfae", 0, -0.07, 0, 13.25, 0.13, 17.25);
  box(base, "#3455c7", 0, 0, 0, 8.86, 0.02, 13.66);
  for (const s of [-1, 1]) {
    for (const z of [3.58, 6.83])
      box(base, white, 0, 0.02, z * s, 8.9, 0.024, 0.083);
    box(base, white, s * 4.43, 0.02, 0, 0.084, 0.023, 13.74);
    cyl(base, "#ff3280", s * 4.74, 0.56, 0, 0.103, 1.12);
    ball(base, gold, s * 4.74, 1.19, 0, 0.157);
    for (let i = 0; i < 17; i++)
      ball(base, i % 2 ? white : "#ff6ca5", s * 6.53, 0, i - 8, 0.43);
    for (let j = 0; j < 3; j++) {
      const stand = group(base, s * (7.6 + j * 1.14), 0.6 * j, 0);
      box(stand, "#614bc3", 0, 0, 0, 1.2, 0.9, 13);
      for (let i = 0; i < 11; i++) {
        const y = 0.77 + 0.13 * Math.cos(i * j);
        ball(
          stand,
          [gold, white, "#ff3280", "#80fff1"][(j + i) % 4],
          0,
          y,
          i * 1.17 - 5.8,
          0.47,
        );
        ball(stand, "#432950", -s * 0.31, y, i * 1.17 - 5.8, 0.21, 0.23, 0.29);
        for (const k of [-1, 1]) {
          ball(
            stand,
            white,
            -s * 0.508,
            y + 0.073,
            i * 1.17 - 5.8 + k * 0.091,
            0.035,
          );
          ball(
            stand,
            "#572876",
            -s * 0.224,
            y + 0.119,
            i * 1.17 - 5.8 + k * 0.366,
            0.125,
            0.095,
            0.16,
          );
        }
        ball(
          stand,
          white,
          -s * 0.328,
          y + 0.252,
          i * 1.17 - 5.8,
          0.152,
          0.108,
          0.238,
        );
      }
    }
  }
  box(base, white, 0, 0.02, 0, 0.07, 0.02, 7.16);
  for (let i = -23; i <= 23; i++)
    box(base, "#1c215e", i * 0.2, 0.48, 0, 0.025, 0.92, 0.025);
  for (let i = 1; i <= 5; i++)
    box(base, "#1c215e", 0, i * 0.16, 0, 9.42, 0.022, 0.025);
  box(base, white, 0, 0.96, 0, 9.6, 0.096, 0.088);
  for (let i = -5; i <= 5; i++) star(base, i * 1.27, 0.28, -8.5, 0.34);
  batch(base);
  const rival = sheep(root, "sunny", true);
  rival.scale.setScalar(0.64);
  const orb = ball(root, "!#efff29", 0, 0, 0, 0.242);
  const tail = Array.from({ length: 8 }, (_, i) =>
    ball(root, "!#80fff7", 0, 0, 0, 0.17 - i * 0.019),
  );
  const charge = ring(root, "!#ffdf31", 0, 0.072, 5.8, 0.89, 0.047);
  charge.rotation.x = Math.PI / 2;
  ring(orb, white, 0, 0, 0, 1, 0.05);
  const shade = ball(root, "#1c2358", 0, 0.052, 0, 0.22, 0.025, 0.22);
  const spot = ring(root, "!#ffe471", 0, 0.055, 0, 0.71, 0.05);
  spot.rotation.x = Math.PI / 2;
  const shadows = [1, -1].map((side) =>
    ball(root, "#1c2358", 0, 0.046, side * 5.8, 0.64, 0.018, 0.411),
  );
  const rackets = [1, -1].map((side) => {
    const r = group(root);
    cyl(r, gold, 0, 0.26, 0, 0.063, 0.62);
    ring(r, side > 0 ? "#ff3883" : "#41fffa", 0, 1, 0, 0.51, 0.077);
    for (let i = -3; i <= 3; i++) {
      const h = 2 * Math.sqrt(0.25 - (i * 0.13) ** 2);
      box(r, white, i * 0.13, 1, 0, 0.024, h, 0.024);
      box(r, white, 0, 1 + i * 0.13, 0, h, 0.024, 0.024);
    }
    batch(r);
    return r;
  });
  return {
    root,
    draw(s, player, t) {
      const b = s.ball;
      shadows[0].visible = !!player;
      shadows[0].position.x = s.x;
      shadows[1].position.x = s.cpu;
      if (player) {
        player.rotation.set(0, Math.PI, 0);
        player.position.y = 0.57;
        player.swing(t, s.arm * 2);
      }
      rival.position.set(s.cpu, 0.56, -5.8);
      rival.swing(t, s.other * 2);
      orb.position.set(b.x, b.y, b.z);
      orb.rotation.y = t * 8;
      charge.visible = !!player && s.charge > 0.1;
      charge.position.x = s.x;
      charge.scale.setScalar(1.54 - (s.charge || 0) * 0.64);
      const tint =
        {
          Slice: 0x51fff3,
          Charged: 0xff65ae,
          Topspin: 0xff8522,
          Lob: 0xb873ff,
          "Star Smash": 0xffce21,
        }[s.shot] || 0xe6ff80;
      tail.forEach((dot, i) => {
        dot.visible = s.phase === "play";
        if (!dot.visible) return;
        dot.material.color.setHex(tint);
        const dt = (i + 1) * (s.shot === "Star Smash" ? 0.032 : 0.019);
        dot.position.set(
          b.x - b.vx * dt,
          Math.max(0.15, b.y - b.vy * dt - 6 * dt * dt),
          b.z - b.vz * dt,
        );
      });
      shade.position.set(b.x, 0.052, b.z);
      spot.visible = s.phase === "play" && s.incoming;
      if (spot.visible) spot.position.x = b.x + (b.vx * (5.8 - b.z)) / b.vz;
      spot.position.z = 5.8;
      rackets.forEach((r, i) => {
        r.visible = !!player || i === 1;
        const side = i ? -1 : 1;
        const swing = Math.sin((i ? s.other / 0.4 : s.arm / 0.48) * Math.PI);
        r.position.set((i ? s.cpu : s.x) + side * 0.59, 0.54, side * 5.49);
        r.rotation.set(
          -side * (0.21 + swing * 0.97),
          side * swing * 1.54,
          -side * (0.91 - swing * 0.47),
        );
      });
    },
  };
}
