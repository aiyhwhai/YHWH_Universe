import { tour, intercept, points } from "./tennis.js?v=d6d4f1dde426";
import {
  T,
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
} from "./models.js?v=42c856f75c9a";
export function court(scene) {
  const root = group(scene, 0, 30, 0);
  const base = group(root);
  box(base, "#443baa", 0, -0.52, 0, 13.4, 0.9, 17.4);
  const lawn = new T.MeshStandardMaterial(),
    paint = new T.MeshStandardMaterial(),
    shadePaint = new T.MeshStandardMaterial();
  box(base, lawn, 0, -0.07, 0, 13.25, 0.13, 17.25);
  box(base, paint, 0, 0, 0, 8.86, 0.02, 13.66);
  for (let i = 0; i < 8; i++)
    box(base, shadePaint, 0, 0.011, (i - 3.75) * 1.7, 8.849, 0.002, 0.85);
  for (const k of [-1, 1]) {
    box(base, white, k * 3.91, 0.023, 0, 0.063, 0.029, 13.68);
    box(base, white, 0, 0.023, k * 6.66, 0.076, 0.031, 0.32);
    for (let i = 0; i < 6; i++)
      box(
        base,
        i % 2 ? "#ff3e86" : "#ffd14a",
        k * (i + 0.5) * 1.08,
        0.72,
        -8.66,
        1.08,
        1.44,
        0.19,
      );
    cyl(base, "#73348a", k * 6.25, 2.1, -8.65, 0.085, 4.2);
    ball(base, gold, k * 6.25, 4.2, -8.65, 0.24);
    for (let j = 0; j < 7; j++)
      box(
        base,
        j % 2 ? "#ff4589" : "#fff8ce",
        k * (6.48 + j * 0.31),
        3.7 - j * 0.035,
        -8.65,
        0.317,
        1.05 - 0.105 * j,
        0.12,
      );
    box(base, "#271748", k * 6.6, 0.24, 0, 0.25, 0.5, 16.9);
  }
  box(base, "#251653", 0, 0.73, -8.48, 12.42, 1.12, 0.22);
  box(base, "!#3dfff8", 0, 1.36, -8.45, 12.5, 0.098, 0.25);
  const crowds = [];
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
      const fans = group(root, s * (7.6 + j * 1.14), 0.6 * j, 0);
      crowds.push([fans, 0.6 * j]);
      const standFans = fans;
      for (let i = 0; i < 11; i++) {
        const y = 0.77 + 0.13 * Math.cos(i * j);
        ball(
          standFans,
          [gold, white, "#ff3280", "#80fff1"][(j + i) % 4],
          0,
          y,
          i * 1.17 - 5.8,
          0.47,
        );
        ball(
          standFans,
          "#432950",
          -s * 0.31,
          y,
          i * 1.17 - 5.8,
          0.21,
          0.23,
          0.29,
        );
        for (const k of [-1, 1]) {
          ball(
            standFans,
            white,
            -s * 0.508,
            y + 0.073,
            i * 1.17 - 5.8 + k * 0.091,
            0.035,
          );
          ball(
            standFans,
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
          standFans,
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
  for (const [fans] of crowds) batch(fans);
  box(base, white, 0, 0.02, 0, 0.07, 0.02, 7.16);
  for (let i = -23; i <= 23; i++)
    box(base, "#1c215e", i * 0.2, 0.48, 0, 0.025, 0.92, 0.025);
  for (let i = 1; i <= 5; i++)
    box(base, "#1c215e", 0, i * 0.16, 0, 9.42, 0.022, 0.025);
  box(base, white, 0, 0.96, 0, 9.6, 0.096, 0.088);
  for (let i = -5; i <= 5; i++) star(base, i * 1.14, 0.73, -8.28, 0.28);
  batch(base);
  const team = new Map();
  let rival,
    last = -1;
  const halo = ring(root, "!#79ffec", 0, 0.043, 0, 0.46, 0.039);
  halo.rotation.x = Math.PI / 2;
  const glint = group(root);
  for (let i = 0; i < 8; i++) {
    const a = group(glint);
    a.rotation.z = (Math.PI * i) / 4;
    box(a, i % 2 ? "!#ffff97" : "!#fffdfd", 0, 0.57, 0, 0.056, 0.38, 0.064);
  }
  batch(glint);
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
      const b = s.ball,
        idx = s.stage || 0,
        z = s.z ?? 5.8,
        far = s.cpuZ ?? -5.8;
      if (last !== idx) {
        last = idx;
        const plan = tour[idx];
        if (rival) rival.visible = false;
        if (!team.has(idx)) team.set(idx, sheep(root, plan.pilot, true));
        rival = team.get(idx);
        rival.scale.setScalar(0.64);
        rival.visible = true;
        lawn.color.set(plan.edge);
        paint.color.set(plan.paint);
        shadePaint.color.set(plan.paint).multiplyScalar(0.86);
      }
      for (const [i, [fans, y]] of crowds.entries())
        fans.position.y =
          y +
          (0.043 + (s.phase === "point" ? 0.28 : 0)) *
            Math.abs(Math.sin(t * 5 + i));
      glint.visible = !!s.contact && Math.max(s.arm, s.other) > 0.122;
      if (glint.visible) {
        glint.position.copy(s.contact);
        glint.scale.setScalar((0.35 - Math.max(s.arm, s.other)) * 5.94);
      }
      halo.visible = s.bounceTime > 0;
      if (halo.visible) {
        halo.position.set(s.bounceX, 0.05, s.bounceZ);
        halo.scale.setScalar(1.69 - 4 * s.bounceTime);
      }
      shadows[0].position.z = z;
      shadows[1].position.z = far;
      shadows[0].visible = !!player;
      shadows[0].position.x = s.x;
      shadows[1].position.x = s.cpu;
      if (player) {
        player.rotation.set(
          0.11 * s.charge,
          Math.PI - (0.15 * s.v) / 7 - 0.35 * s.hitSide * Math.sin(s.arm * 9),
          0.024 * s.v,
        );
        player.position.y =
          0.57 +
          (s.shot === "Star Smash" ? Math.sin(s.arm * 9) * 0.58 : 0) +
          0.07 *
            Math.abs(Math.sin(t * 16)) *
            Math.min(1, Math.hypot(s.v, s.vz) / 6);
        player.swing(
          t,
          s.arm * 2 + s.charge * 0.35,
          Math.hypot(s.v, s.vz) > 1 ? t * 16 : null,
          s.hitSide,
        );
      }
      rival.position.set(s.cpu, 0.56, far);
      rival.rotation.y = 0.27 * (s.otherSide || 1) * Math.sin(s.other * 9);
      rival.swing(t, s.other * 2);
      orb.position.set(b.x, b.y, b.z);
      orb.rotation.y = t * 8;
      charge.visible = !!player && s.charge > 0.1;
      charge.position.set(s.x, 0.072, z);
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
      if (spot.visible) {
        const line =
          s.shot === "Drop" ? 2.42 : Math.max(s.rally === 1 ? 4.22 : 1.04, z);
        spot.position.set(intercept(s, line), 0.056, line);
        spot.scale.setScalar(1 + 0.15 * Math.sin(t * 10));
      }
      rackets.forEach((r, i) => {
        r.visible = !!player || i === 1;
        const side = i ? s.otherSide || -1 : s.hitSide || 1;
        const swing = Math.sin((i ? s.other : s.arm) * 9.24);
        r.position.set(
          (i ? s.cpu : s.x) + side * 0.59,
          0.54 + (i ? 0 : player?.position.y - 0.57 || 0),
          i ? far + 0.34 : z - 0.34,
        );
        const toss = s.phase === "toss" && s.cpuServe === !!i;
        r.rotation.set(
          (i ? 1 : -1) * (0.21 + swing * 0.97),
          side * swing * 1.54,
          -side * (toss ? 0.08 : 0.91 - swing * 0.47),
        );
      });
    },
  };
}

export function scoreboard(s, $) {
  const [a, b] = points(s);
  const text = (id, v) => {
    const el = $(id);
    if (el.textContent !== String(v)) el.textContent = v;
  };
  text("#homePoints", a);
  text("#awayPoints", b);
  text("#opponent", tour[s.stage].name);
  text("#leagueName", s.stage ? "CUP " + s.stage + " / 3" : "QUICK PLAY");
  text(
    "#courtCall",
    s.phase === "serve"
      ? s.cpuServe
        ? "Receive"
        : "Serve"
      : s.phase === "toss"
        ? s.cpuServe
          ? "Ready"
          : Math.abs(s.timer - 0.39) < 0.115
            ? "Now!"
            : "Toss"
        : s.callTime
          ? s.call
          : s.incoming && s.ball.z > s.z - 2.1
            ? "Hit!"
            : "Rally " + s.rally,
  );
  text(
    "#courtNote",
    s.phase === "point" && s.stage && s.score === s.opponent && s.score >= 3
      ? "DEUCE"
      : s.power === 3
        ? "SMASH READY"
        : s.charge > 0.12
          ? "CHARGE " + Math.floor(s.charge * 100) + "%"
          : "RALLY " + s.rally,
  );
  text(
    "#score",
    a +
      " – " +
      b +
      " · " +
      (s.phase === "serve"
        ? s.cpuServe
          ? "Receive"
          : "Serve"
        : s.phase === "point"
          ? "Point"
          : "Rally " + s.rally),
  );
  text(
    "#jump",
    s.phase === "serve" && !s.cpuServe
      ? "Serve"
      : s.phase === "toss"
        ? "Hit"
        : s.power === 3
          ? "Smash"
          : "Hit",
  );
  text("#boost", s.cool > 0 ? s.cool.toFixed(1) : "Dash");
  $("#tennisHUD").style.setProperty("--star", (s.power / 3) * 100 + "%");
}
