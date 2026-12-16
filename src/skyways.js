import {
  T,
  group,
  ball,
  cyl,
  mesh,
  star,
  ring,
  box,
  sheep,
  batch,
  white,
  gold,
} from "./models.js?v=0f7d92e42103";
import { slalom, pads, padX } from "./motion.js?v=621b9916d678";
const pink = "#ff2073",
  mint = "#15f7eb";
export function traffic(parent) {
  const racers = ["party", "astro"].map((style, i) => {
    const g = group(parent),
      rider = sheep(g, style, true);
    rider.position.y = 0.55;
    rider.scale.setScalar(0.78);
    g.scale.setScalar(0.82);
    return { g, rider };
  });
  return (t, p, mode, seconds, camera) => {
    racers.forEach(({ g, rider }, i) => {
      const a = t * (i ? -0.37 : 0.41) + i * 2.65;
      const race = mode === "race";
      g.visible = mode !== "hop" && (!race || !i);
      if (!g.visible) return;
      if (race) {
        g.position.set(
          -7.3,
          17 + 1.65 * Math.sin(seconds * 2),
          19 - 9.17 * seconds,
        );
        g.rotation.y = Math.PI;
      } else {
        const radius = i ? 17 : 11;
        g.position.set(
          Math.sin(a) * radius,
          5.1 + 1.1 * Math.cos(a * 3) + i * 1.87,
          Math.cos(a) * radius * 0.75 - 4,
        );
        g.rotation.y =
          Math.atan2(Math.cos(a), -0.75 * Math.sin(a)) + (i ? Math.PI : 0);
      }
      if (
        g.position.distanceTo(p) < 3.9 ||
        (camera && g.position.distanceTo(camera.position) < 3.8)
      )
        g.visible = false;
      g.rotation.z = 0.16 * Math.sin(a * 2);
      rider.rotation.x = 0.45 + 0.075 * Math.cos(a * 3);
      rider.fly(t, race ? 1.26 : 0.96, g.rotation.z, i);
    });
  };
}
export function tracks(parent) {
  const race = group(parent),
    hop = group(parent);
  const gates = slalom.map(({ x, y, z }, i) => {
    const g = group(race, x, y, z);
    ring(g, i % 2 ? pink : mint, 0, 0, 0, 2.49, 0.195);
    ring(g, "!#fff9b7", 0, 0, 0.165, 2.39, 0.056);
    for (let j = 0; j < 12; j++)
      ball(
        g,
        gold,
        2.52 * Math.cos((j * Math.PI) / 6),
        2.52 * Math.sin((j * Math.PI) / 6),
        0.17,
        0.102,
      );
    star(g, 0, 2.56, 0.31, 0.52);
    const halo = ring(g, "!#ffdf40", 0, 0, 0.05, 2.81, 0.087);
    batch(g);
    return { g, halo };
  });
  // Candy beacons frame the race without obscuring the next ring.
  const banks = group(race);
  for (let i = 0; i < 28; i++) {
    const x = (i % 2 ? 1 : -1) * (12 + 4 * Math.sin(i)),
      z = 8 - i * 5;
    const g = group(banks, x, 11 + Math.cos(i) * 3, z);
    for (let j = 0; j < 7; j++)
      ball(
        g,
        j % 2 ? "#ffade2" : "#dfbaff",
        Math.sin(j) * 2,
        Math.cos(j * 2) * 0.75,
        Math.cos(j) * 2,
        1.6,
      );
    cyl(g, white, 0, 2, 0, 0.11, 4);
    ball(g, i % 2 ? mint : pink, 0, 4.7, 0, 1.34, 1.34, 0.4);
    ring(g, white, 0, 4.7, 0.32, 0.88, 0.14);
  }
  batch(banks);
  const platforms = pads.map(({ x, y, z, r, drift }, i) => {
    let g = group(hop, x, y, z),
      c = i === 7 || i === 3 ? gold : drift ? mint : pink;
    cyl(g, c, 0, -0.35, 0, r, 0.63, r * 0.9);
    cyl(g, "#fffae7", 0, -0.37, 0, r * 0.986, 0.136);
    ring(g, white, 0, -0.016, 0, r * 0.863, 0.046).rotation.x = Math.PI / 2;
    for (let j = 0; j < 12; j++)
      ball(
        g,
        c,
        Math.sin((j * Math.PI) / 6) * r * 0.85,
        -0.59,
        Math.cos((j * Math.PI) / 6) * r * 0.85,
        0.235,
      );
    if (i === 3 || i === 7) {
      cyl(g, gold, -r * 0.78, 1, 0, 0.05, 2);
      box(
        g,
        i === 7 ? pink : mint,
        -r * 0.78 + 0.35,
        1.78,
        0,
        0.72,
        0.44,
        0.066,
      );
    }
    batch(g);
    let prize = star(g, 0, 1, 0, 0.35);
    // Moving macarons ride a visible rail with a shadow beneath them, so the
    // drift range and the current position read without relying on colour.
    let shade = null;
    if (drift) {
      const rail = group(hop, x, y - 1.35, z);
      const bar = cyl(rail, white, 0, 0, 0, 0.05, 2 * drift + 2 * r);
      bar.rotation.z = Math.PI / 2;
      for (const side of [-1, 1])
        ball(rail, gold, side * (drift + r), 0, 0, 0.16);
      batch(rail);
      shade = mesh(
        hop,
        new T.CircleGeometry(r * 0.92, 32),
        new T.MeshBasicMaterial({
          color: "#2a1640",
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        }),
      );
      shade.rotation.x = -Math.PI / 2;
      shade.position.set(x, y - 1.3, z);
    }
    return { g, prize, shade };
  });
  // The next platform wears a pulsing landing ring.
  const target = group(hop);
  ring(target, "!#ffb926", 0, 0, 0, 1, 0.11).rotation.x = Math.PI / 2;
  ring(target, "!#fffbe0", 0, 0.02, 0, 0.78, 0.05).rotation.x = Math.PI / 2;
  return (mode, run, t) => {
    race.visible = mode === "race";
    hop.visible = mode === "hop";
    if (race.visible)
      gates.forEach(({ g, halo }, i) => {
        g.visible = i >= run.next;
        halo.visible = i === run.next;
        halo.scale.setScalar(1 + 0.045 * Math.sin(t * 5));
      });
    if (hop.visible)
      platforms.forEach(({ g, prize, shade }, i) => {
        g.position.x = padX(i, run.time);
        if (shade) shade.position.x = g.position.x;
        prize.visible = i > run.score;
        prize.rotation.y = t * 2;
      });
    if (hop.visible) {
      const n = run.score + 1,
        pad = pads[n];
      target.visible = !!pad;
      if (pad) {
        target.position.set(padX(n, run.time), pad.y + 0.1 + 0.06 * Math.sin(t * 5), pad.z);
        target.scale.setScalar(pad.r * (0.92 + 0.06 * Math.sin(t * 5)));
      }
    }
  };
}
export function sparks(scene) {
  const cloud = group(scene),
    dots = [];
  for (let i = 0; i < 24; i++)
    dots.push(
      box(cloud, [gold, pink, mint, white][i % 4], 0, 0, 0, 0.115, 0.18, 0.049),
    );
  cloud.visible = false;
  let age = 2;
  return {
    fire(p) {
      cloud.position.copy(p);
      age = 0;
    },
    tick(dt) {
      age += dt;
      cloud.visible = age < 0.77;
      if (!cloud.visible) return;
      dots.forEach((o, i) => {
        const r = 0.4 + age * (2 + (i % 4));
        o.position.set(
          r * Math.cos(i * 2.4),
          0.65 + age * (3 + (i % 5)) - 8 * age ** 2,
          r * Math.sin(i * 2.4),
        );
        o.rotation.set(age * 9, i + age * 7, i);
        o.scale.set(0.115, 0.18, 0.049).multiplyScalar(1 - age * 0.99);
      });
    },
  };
}
