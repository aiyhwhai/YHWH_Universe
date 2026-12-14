import {
  T,
  group,
  mesh,
  ball,
  box,
  cyl,
  ring,
  star,
  sheep,
  batch,
  white,
  gold,
} from "./models.js";
import { clamp, ease } from "./motion.js";
const radius = 13,
  lap = 2 * Math.PI * radius;
export const gates = [
  [9, 0, 1],
  [18, 0, 0],
  [25, 2, 1],
  [32, -1, 0],
  [41, -2, 1],
  [50, 1, 0],
  [59, 2, 1],
  [69, 0, 0],
  [75, -2, 1],
];
export function startRace(skills) {
  return {
    life: skills.Life,
    time: 0,
    distance: 0,
    lane: 0,
    lateral: 0,
    speed: 0,
    boost: 0,
    cool: 0,
    hit: 0,
    delay: 2.6,
    place: 3,
    pads: 0,
    skills,
  };
}
export function raceStep(r, dt, axis, boost, brake) {
  if (r.delay > 0) {
    r.delay -= dt;
    return;
  }
  r.time += dt;
  r.cool = Math.max(0, r.cool - dt);
  r.hit = Math.max(0, r.hit - dt);
  r.boost = Math.max(0, r.boost - dt);
  if (boost && !r.cool && !r.hit) {
    r.boost = 0.77;
    r.cool = 3.45 - 0.105 * r.skills.Boost;
  }
  r.lateral = ease(r.lateral, axis * 7.9, 14, dt);
  r.lane = clamp(r.lane + r.lateral * dt, -3.04, 3.04);
  const target = r.hit
    ? 4
    : brake
      ? 6
      : 9.5 + r.skills.Speed * 0.12 + (r.boost ? 6 : 0);
  r.speed = ease(r.speed, target, 6, dt);
  const old = r.distance;
  r.distance += r.speed * dt;
  r.place =
    1 +
    Number(r.distance < 11.94 * r.time) +
    Number(r.distance < 10.42 * r.time);
  let event;
  for (const [d, x, pad] of gates) {
    const at = d + lap * Math.floor(old / lap);
    if (
      at > old &&
      at <= r.distance &&
      Math.abs(x - r.lane) < (pad ? 1.12 : 1.04)
    ) {
      if (pad) {
        r.boost = 1.05;
        r.pads++;
        event = "pad";
      } else {
        r.life--;
        r.hit = 0.69;
        r.boost = 0;
        event = "hit";
      }
    }
  }
  if (!r.life || r.distance >= lap * 2) return "finish";
  return event;
}
export function track(parent) {
  const root = group(parent),
    base = group(root);
  function stripe(inner, outer, color, y) {
    const band = mesh(
      base,
      new T.RingGeometry(inner, outer, 128),
      color,
      0,
      y,
      0,
    );
    band.rotation.x = -Math.PI / 2;
  }
  stripe(9, 17, "#48328c", 0.037);
  for (const i of [9.18, 16.76]) stripe(i, i + 0.14, "!#fff9ca", 0.05);
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    const section = group(base);
    section.rotation.y = -a;
    for (const r of [8.98, 17.04])
      box(
        section,
        i % 2 ? "#ff3e8b" : white,
        r,
        0.14,
        0,
        0.236,
        0.26,
        r * 0.0787,
      );
    for (const r of [11.7, 14.3])
      box(section, "#9b95fa", r, 0.06, 0, 0.075, 0.025, 0.52);
    if (i % 5 === 0) {
      cyl(section, "#473180", 17.6, 1.12, 0, 0.078, 2.24);
      ball(section, i % 2 ? "!#7bfff7" : "!#fff08c", 17.6, 2.24, 0, 0.218);
    }
  }
  for (const [d, x, pad] of gates) {
    const g = group(base);
    g.rotation.y = -d / radius;
    if (pad) {
      box(g, "!#16efcb", radius + x, 0.092, 0, 2.2, 0.11, 2.21);
      for (const z of [-0.62, 0, 0.62])
        for (const side of [-1, 1])
          box(
            g,
            white,
            radius + x + 0.38 * side,
            0.174,
            z,
            0.91,
            0.041,
            0.19,
          ).rotation.y = side * 0.51;
    } else {
      cyl(g, "#ff2274", radius + x, 0.53, 0, 0.72, 1.01, 0.85);
      cyl(g, white, radius + x, 0.59, 0, 0.795, 0.224);
      ball(g, "!#ff5d60", radius + x, 1, 0, 0.642, 0.43, 0.642);
    }
  }
  for (let s of [-1, 1])
    cyl(base, gold, radius + s * 4.09, 2.53, 0, 0.157, 5.08);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 16; i++) {
      const c = (i + j) % 2 ? white : "#1c103c";
      box(base, c, radius - 3.75 + i * 0.5, 4.54 + j * 0.48, 0, 0.5, 0.5, 0.27);
      box(base, c, radius - 3.75 + i * 0.5, 0.067, j * 0.5, 0.5, 0.029, 0.5);
    }
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3;
    const g = group(base);
    g.rotation.y = a;
    for (let k = 0; k < 3; k++) {
      box(g, "#4c327d", 6 - k * 1.1, 0.38 + k * 0.54, 0, 1.15, 0.85, 5.74);
      for (let i = -3; i <= 3; i++)
        ball(
          g,
          [white, gold, "#ff73bb"][(i + k + 3) % 3],
          6 - k * 1.1,
          1.07 + k * 0.54,
          i * 0.78,
          0.37,
        );
    }
  }
  for (let i = 0; i < 3; i++)
    cyl(
      base,
      i % 2 ? white : gold,
      0,
      0.48 + i * 0.81,
      0,
      2.6 - i * 0.39,
      0.86,
    );
  star(base, 0, 4.15, 0, 1.66);
  batch(base);
  const shadows = [0, 1, 2].map(() =>
    ball(root, "#261962", 0, 0.1, 0, 0.68, 0.018, 0.49),
  );
  const riders = ["party", "lab"].map((key) => {
    const pilot = sheep(root, key, true);
    pilot.scale.setScalar(0.66);
    return pilot;
  });
  return {
    root,
    draw(r, t) {
      shadows[2].visible = !!r;
      if (r)
        shadows[2].position.set(
          Math.cos(r.distance / radius) * (radius + r.lane),
          0.105,
          Math.sin(r.distance / radius) * (radius + r.lane),
        );
      riders.forEach((pilot, i) => {
        const a = r
          ? ((i ? 10.42 : 11.94) * r.time) / radius
          : t * (i ? 0.69 : 0.79) + i * Math.PI;
        const distance = radius + (i ? -2.13 : 2.13);
        pilot.position.set(
          Math.cos(a) * distance,
          2.24 + 0.16 * Math.sin(a * 6),
          Math.sin(a) * distance,
        );
        shadows[i].position.set(pilot.position.x, 0.105, pilot.position.z);
        pilot.rotation.set(0.58, -a, 0.2, "YXZ");
        pilot.fly(t, 1.13, 0.2, i);
      });
    },
  };
}
export function renderRace(r, pos, player, camera, t, trail) {
  const a = r.distance / radius,
    dist = radius + r.lane;
  pos.set(
    Math.cos(a) * dist,
    31.72 + (r.hit ? 0.47 * Math.sin(r.hit * 5) : 0),
    Math.sin(a) * dist,
  );
  player.rotation.set(
    r.boost ? 0.79 : 0.54,
    -a,
    0.205 + r.lateral * 0.032,
    "YXZ",
  );
  player.position.y = 0.54;
  player.fly(t, r.boost ? 1.69 : 0.89, 0.24, trail);
  const back = a - 0.56,
    front = a + 0.31;
  camera.position.set(
    (dist + 1.48) * Math.cos(back),
    36.18,
    (dist + 1.48) * Math.sin(back),
  );
  camera.lookAt(
    Math.cos(front) * (radius + 0.85 + r.lane * 0.62),
    30.95,
    Math.sin(front) * (radius + 0.85 + r.lane * 0.62),
  );
}
export const lapNumber = (r) => Math.min(2, 1 + Math.floor(r.distance / lap));
