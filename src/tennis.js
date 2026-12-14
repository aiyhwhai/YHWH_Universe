import { clamp, ease } from "./motion.js?v=273c7809ff18";
const gravity = 12,
  baseline = 5.8;
export function match() {
  return {
    power: 0,
    charge: 0,
    cool: 0,
    dash: 0,
    shot: "",
    score: 0,
    opponent: 0,
    x: 0,
    v: 0,
    cpu: 0,
    ball: { x: 0, y: 1, z: baseline },
    phase: "serve",
    incoming: false,
    bounces: 0,
    timer: 0,
    arm: 0,
    other: 0,
    rally: 0,
    longest: 0,
    time: 0,
  };
}
function strike(s, aim, shot = "") {
  s.shot = shot;
  const b = s.ball,
    dir = s.incoming ? -1 : 1;
  // Solve the parabola so the first bounce lands inside the far service line.
  const duration =
    {
      Lob: 1.55,
      Topspin: 1.02,
      Slice: 1.17,
      Charged: 0.95,
      "Star Smash": 0.91,
    }[shot] || 1.22 - Math.min(0.24, s.rally * 0.026);
  b.vz = (dir * 4.12 - b.z) / duration;
  b.vx = (aim - b.x) / duration;
  b.vy = (0.18 - b.y) / duration + (gravity * duration) / 2;
  s.incoming = !s.incoming;
  s.bounces = 0;
  s.rally++;
  s.longest = Math.max(s.longest, s.rally);
  s.phase = "play";
}
export function tennisStep(s, dt, axis, swing, control = {}) {
  const {
    held,
    dash,
    spin = 0,
    ability = { Speed: 5, Tennis: 4, Accuracy: 4 },
  } = control;
  s.cool = Math.max(0, s.cool - dt);
  s.dash = Math.max(0, s.dash - dt);
  if (dash && !s.cool && axis) {
    s.cool = 1.8;
    s.dash = 0.19;
  }
  s.charge = held && s.incoming ? Math.min(1, s.charge + dt * 1.83) : 0;
  s.time += dt;
  s.arm = Math.max(0, s.arm - dt);
  s.other = Math.max(0, s.other - dt);
  const b = s.ball;
  if (s.phase === "point") {
    s.timer -= dt;
    if (s.timer <= 0) {
      if (s.score === 5 || s.opponent === 5) return "finish";
      Object.assign(s, match(), {
        score: s.score,
        opponent: s.opponent,
        time: s.time,
        longest: s.longest,
        power: s.power,
      });
    }
    return;
  }
  s.v = ease(
    s.v,
    axis * (s.dash ? 15 : 7.9 + (ability.Speed - 5) * 0.24),
    17,
    dt,
  );
  s.x = clamp(s.x + s.v * dt, -4.5, 4.5);
  if (swing && !s.arm) s.arm = 0.48;
  if (s.phase === "serve") {
    Object.assign(b, { x: s.x - 1.02, y: 1.12, z: baseline });
    if (!swing) return;
    s.incoming = true;
    strike(s, axis * 2.7);
    return "hit";
  }
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  b.vy -= gravity * dt;
  b.y += b.vy * dt;
  const target = s.incoming ? 0 : b.x;
  s.cpu += clamp(target - s.cpu, -dt * 3.35, dt * 3.35);
  let event;
  if (b.y <= 0.18 && b.vy < 0) {
    b.y = 0.18;
    b.vy *= -(s.shot === "Slice" ? 0.51 : s.shot === "Topspin" ? 0.79 : 0.69);
    s.bounces++;
    event = "bounce";
  }
  if (s.bounces === 1 && Math.abs(b.z) >= 5.04 && Math.abs(b.z) <= 6.86) {
    if (
      s.incoming &&
      (s.arm > 0.125 - (ability.Accuracy - 4) * 0.009 || s.charge > 0.22) &&
      Math.abs(b.x - s.x) < 1.56 + (ability.Tennis - 4) * 0.073
    ) {
      const aim =
        Math.abs(axis) > 0.24 ? axis * 3.16 : s.cpu > 0 ? -2.65 : 2.65;
      const shot =
        s.power === 3
          ? "Star Smash"
          : spin < -0.3
            ? "Topspin"
            : spin > 0.3
              ? "Lob"
              : s.charge > 0.45
                ? "Charged"
                : "Slice";
      s.power = s.power === 3 ? 0 : s.power + 1;
      strike(s, shot === "Star Smash" ? (s.cpu > 0 ? -3.43 : 3.43) : aim, shot);
      s.arm = 0.22;
      return "hit";
    }
    if (
      !s.incoming &&
      Math.abs(b.x - s.cpu) < (s.shot === "Star Smash" ? 0.28 : 1.16)
    ) {
      s.other = 0.4;
      strike(s, Math.sin(s.rally * 2.24 + s.score + s.opponent * 1.6) * 2.59);
      return "hit";
    }
  }
  if (s.bounces >= 2 || Math.abs(b.z) > 7.1) {
    if (s.incoming) s.opponent++;
    else s.score++;
    s.phase = "point";
    s.timer = 1.08;
    return s.incoming ? "lost" : "won";
  }
  return event;
}
