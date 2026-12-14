import { clamp, ease } from "./motion.js?v=0462685c5537";
export const tour = [
  {
    name: "Sunny",
    pilot: "sunny",
    court: "Sky Tennis",
    speed: 3.34,
    reaction: 0.36,
    bounce: 1,
    paint: "#4160d5",
    edge: "#30ceb6",
  },
  {
    name: "Party",
    pilot: "party",
    court: "Mint Meadows",
    speed: 3.52,
    reaction: 0.32,
    bounce: 0.89,
    paint: "#168778",
    edge: "#6dd480",
  },
  {
    name: "Astro",
    pilot: "astro",
    court: "Peach Crater",
    speed: 4.12,
    reaction: 0.24,
    bounce: 1.07,
    paint: "#d96045",
    edge: "#ffc181",
  },
  {
    name: "GodSheep",
    pilot: "god",
    court: "Midnight Finals",
    speed: 4.7,
    reaction: 0.17,
    bounce: 1,
    paint: "#5031ae",
    edge: "#2498c4",
  },
];
const baseline = 5.8,
  ground = 0.18;
export function match(stage = 0, score = 0, opponent = 0) {
  const cpuServe = Math.floor((score + opponent) / 2) % 2 === 1,
    side = (score + opponent) % 2 ? -1 : 1;
  return {
    stage,
    side,
    cpuServe,
    power: 0,
    charge: 0,
    cool: 0,
    dash: 0,
    shot: "",
    score,
    opponent,
    x: cpuServe ? side * 1.6 : side * 0.8,
    v: 0,
    z: baseline,
    vz: 0,
    cpu: cpuServe ? -side * 0.8 : -side * 1.42,
    cpuZ: -baseline,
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
    elapsed: 0,
    spin: 0,
    curve: 0,
    gravity: 12,
    call: "",
    callTime: 0,
    ready: 0,
    hitSide: 1,
    otherSide: -1,
    perfect: 0,
    volleys: 0,
    smashes: 0,
    winners: 0,
    aces: 0,
    bounceTime: 0,
  };
}
export function gameOver(s) {
  return s.stage
    ? Math.max(s.score, s.opponent) >= 4 && Math.abs(s.score - s.opponent) >= 2
    : Math.max(s.score, s.opponent) >= 5;
}
export function points(s) {
  const a = s.score,
    b = s.opponent;
  if (!s.stage) return [a, b];
  if (gameOver(s)) return a > b ? ["WIN", "–"] : ["–", "WIN"];
  if (Math.min(a, b) >= 3)
    return a === b ? ["40", "40"] : a > b ? ["AD", "40"] : ["40", "AD"];
  return [[0, 15, 30, 40][a], [0, 15, 30, 40][b]];
}
function call(s, word, time = 0.64) {
  s.call = word;
  s.callTime = time;
}
function point(s, won, why) {
  if (won) {
    s.score++;
    s.winners++;
    if (s.rally === 1) s.aces++;
  } else s.opponent++;
  s.phase = "point";
  s.timer = 1.26;
  call(
    s,
    why || (s.rally === 1 ? "Ace!" : won ? "Your point" : "Rival point"),
    1.26,
  );
  return won ? "won" : "lost";
}
// Solve a ballistic arc to a chosen spot. Lift and side spin affect the entire
// trajectory. A shorter touch shot must still clear the tape on a legal return.
function strike(s, aim, depth, shot, seconds, player, quality = 0) {
  const b = s.ball,
    dir = player ? -1 : 1;
  const f = Math.abs(b.z) / (Math.abs(b.z) + depth);
  const g = (s.gravity =
    shot === "Topspin" ? 15.4 : shot === "Lob" ? 10.8 : 12);
  const clear =
    ((1.24 - (b.y * (1 - f) + ground * f)) * 2) /
    Math.max(0.05, g * f * (1 - f));
  const duration = Math.max(seconds, Math.sqrt(Math.max(0, clear)));
  s.curve =
    (shot === "Slice"
      ? -2.85
      : shot === "Topspin"
        ? 1.14
        : shot === "Drop"
          ? 1.6
          : 0) * (aim > b.x ? 1 : -1);
  b.vz = (dir * depth - b.z) / duration;
  b.vx = (aim - b.x) / duration - s.curve * duration * 0.5;
  b.vy = (ground - b.y) / duration + g * duration * 0.5;
  s.landX = aim;
  s.landZ = depth * dir;
  s.remaining = duration;
  s.incoming = !player;
  s.bounces = 0;
  s.elapsed = 0;
  s.shot = shot;
  s.rally++;
  s.longest = Math.max(s.longest, s.rally);
  s.phase = "play";
  s.ready = 0;
  s.charge = 0;
  s.aim = 0;
  s.spin = 0;
  s.slice = false;
  s.contact = { x: b.x, y: b.y, z: b.z };
  if (player) {
    s.hitSide = b.x < s.x ? -1 : 1;
    s.arm = 0.34;
    if (quality > 0) s.perfect++;
  } else {
    s.otherSide = b.x < s.cpu ? -1 : 1;
    s.other = 0.34;
  }
  call(s, (quality ? "Perfect · " : "") + shot);
  return "hit";
}
export function intercept(s, z) {
  const b = s.ball;
  if (!b.vz) return b.x;
  const dt = (z - b.z) / b.vz;
  const first = clamp(s.remaining || 0, 0, Math.max(0, dt));
  const after = dt - first;
  return (
    b.x +
    b.vx * first +
    0.5 * s.curve * first * first +
    (b.vx + s.curve * first) * (s.bounces ? 1 : 0.86) * after
  );
}
function serve(s, dt, swing, axis) {
  const cpu = s.cpuServe,
    k = cpu ? -1 : 1,
    b = s.ball;
  if (s.phase === "serve") {
    s.timer += dt;
    Object.assign(b, {
      x: (cpu ? s.cpu : s.x) + 0.62 * k,
      z: k * baseline,
      y: 1.05,
    });
    if (cpu ? s.timer < 1.12 : !swing) return;
    s.phase = "toss";
    s.timer = 0;
    return "toss";
  }
  s.timer += dt;
  b.y = 1.05 + 7.5 * s.timer - 9.6 * s.timer * s.timer;
  const timed = !cpu && swing && Math.abs(s.timer - 0.39) < 0.115;
  if (!timed && s.timer < 0.54) return;
  // Alternate service boxes. The second tap near the apex adds pace.
  const cross = cpu
    ? 1.26 + Math.abs(Math.sin(s.time)) * 1.28
    : clamp(1.67 - axis * s.side * 1.31, 0.55, 3.14);
  return strike(
    s,
    -s.side * k * cross,
    3.24,
    "Serve",
    timed ? 0.78 : cpu ? 1.05 - 0.032 * s.stage : 0.99,
    !cpu,
    timed,
  );
}
function opponentMove(s, dt) {
  const rival = tour[s.stage],
    b = s.ball;
  const ready = s.elapsed > rival.reaction && !s.incoming;
  const depth =
    ready && s.shot === "Drop"
      ? 2.56
      : ready && s.shot === "Lob"
        ? 6.66
        : s.stage >= 2 && s.rally > 2 && s.rally % 5 === 3
          ? 3.7
          : 5.74;
  const x = ready
    ? intercept(s, -depth)
    : s.incoming
      ? clamp(s.x * 0.22, -1, 1)
      : s.cpu;
  const step = rival.speed * dt;
  s.cpu += clamp(x - s.cpu, -step, step);
  s.cpuZ += clamp(-depth - s.cpuZ, -step, step);
  if (!ready || b.z > -0.57 || b.y > 2.36 || (!s.bounces && s.rally === 1))
    return;
  const dz = Math.abs(s.cpuZ - b.z),
    dx = Math.abs(b.x - s.cpu);
  if (
    dz > 0.89 ||
    dx > (s.shot === "Star Smash" ? 0.67 : 1.12 + s.stage * 0.047)
  )
    return;
  const phase = s.rally * 2.24 + s.score + s.opponent * 1.6;
  const corner = s.x > 0 ? -1 : 1;
  const shot =
    s.z < 3
      ? "Lob"
      : s.stage > 1 && s.rally % 5 === 0
        ? "Drop"
        : s.rally % 3 === 0
          ? "Slice"
          : "Topspin";
  const target = clamp(
    Math.sin(phase) * 2.12 + corner * (0.3 + s.stage * 0.27),
    -3.35,
    3.35,
  );
  return strike(
    s,
    target,
    shot === "Drop"
      ? 1.76
      : shot === "Lob"
        ? 5.72
        : 4.36 + 0.59 * Math.sin(phase),
    shot,
    shot === "Lob"
      ? 1.65
      : 1.22 - 0.045 * s.stage - Math.min(0.17, s.rally * 0.017),
    false,
  );
}
function playerHit(s, axis, spin, slice, ability) {
  const b = s.ball,
    gap = s.z - b.z,
    dx = Math.abs(s.x - b.x);
  const reach = 1.48 + (ability.Tennis - 4) * 0.073 + (s.dash ? 0.31 : 0);
  const volley = !s.bounces;
  if (
    !s.incoming ||
    b.z < 0.35 ||
    (volley && s.rally === 1) ||
    gap > 1.08 ||
    gap < -0.71 ||
    dx > reach ||
    b.y > (s.power === 3 ? 3.26 : 2.55) ||
    (!s.ready && s.charge < 0.14)
  )
    return;
  const sweet =
    s.ready > 0.29 - (ability.Accuracy - 4) * 0.008 &&
    Math.abs(gap) < 0.86 &&
    dx < reach * 0.88;
  const smash = s.power === 3 || (volley && b.y > 1.98);
  const shot = smash
    ? "Star Smash"
    : slice && spin > 0.3
      ? "Drop"
      : spin > 0.3
        ? "Lob"
        : slice
          ? "Slice"
          : spin < -0.3
            ? "Topspin"
            : volley
              ? "Volley"
              : s.charge > 0.45
                ? "Charged"
                : "Slice";
  const aim =
    Math.abs(axis) > 0.24
      ? axis * (sweet ? 3.74 : 3.28)
      : (s.cpu > 0 ? -1 : 1) * (smash ? 3.68 : 2.54);
  const depth =
    {
      Lob: 5.68,
      Topspin: 5.19,
      Volley: 2.98,
      Drop: 1.6,
      Charged: 4.85,
      "Star Smash": 4.72,
    }[shot] || 4.12;
  const base =
    {
      Lob: 1.59,
      Topspin: 1.05,
      Volley: 0.76,
      Drop: 0.98,
      Charged: 0.96,
      "Star Smash": 0.76,
    }[shot] || 1.17;
  const duration = base - (sweet ? 0.06 : 0) - Math.min(0.11, s.charge * 0.12);
  s.power = smash ? 0 : s.power + 1;
  if (volley) s.volleys++;
  if (smash) s.smashes++;
  return strike(s, aim, depth, shot, duration, true, sweet);
}
const carry = [
  "time",
  "longest",
  "power",
  "perfect",
  "smashes",
  "volleys",
  "winners",
  "aces",
];
export function tennisStep(s, dt, axis, swing, control = {}) {
  const {
    held,
    dash,
    spin = 0,
    slice = false,
    ability = { Speed: 5, Tennis: 4, Accuracy: 4 },
  } = control;
  for (const key of [
    "cool",
    "dash",
    "arm",
    "other",
    "ready",
    "callTime",
    "bounceTime",
  ])
    s[key] = Math.max(0, s[key] - dt);
  s.time += dt;
  if (s.phase === "point") {
    s.timer -= dt;
    if (s.timer <= 0) {
      if (gameOver(s)) return "finish";
      const next = match(s.stage, s.score, s.opponent);
      for (const k of carry) next[k] = s[k];
      Object.assign(s, next);
    }
    return;
  }
  if (s.phase === "serve" || s.phase === "toss")
    return serve(s, dt, swing, axis);
  s.elapsed += dt;
  if (dash && !s.cool && (axis || spin)) {
    s.cool = 1.65;
    s.dash = 0.19;
  }
  if (swing && s.incoming) {
    s.ready = 0.43;
    s.slice = slice;
    s.spin = spin;
    s.aim = axis;
  }
  s.charge =
    held && s.incoming
      ? Math.min(1, s.charge + dt * 1.85)
      : Math.max(0, s.charge - dt * 4);
  const set = held && s.incoming;
  const speed =
    (s.dash ? 14.7 : 7.75 + (ability.Speed - 5) * 0.24) /
    Math.max(1, Math.hypot(axis, spin));
  s.v = ease(s.v, axis * speed * (set ? 0.34 : 1), 18, dt);
  s.vz = ease(s.vz, set ? 0 : spin * speed * 0.86, 18, dt);
  s.x = clamp(s.x + s.v * dt, -5.22, 5.22);
  s.z = clamp(s.z + s.vz * dt, 0.94, 7.23);
  const b = s.ball,
    oldZ = b.z;
  s.remaining = Math.max(0, (s.remaining || 0) - dt);
  b.x += (b.vx + 0.5 * s.curve * dt) * dt;
  b.vx += s.curve * dt;
  b.z += b.vz * dt;
  b.y += (b.vy - 0.5 * s.gravity * dt) * dt;
  b.vy -= s.gravity * dt;
  if (oldZ * b.z <= 0 && b.y < 1.14) return point(s, s.incoming, "Net");
  let event;
  if (b.y <= ground && b.vy < 0) {
    if (s.bounces) return point(s, !s.incoming);
    if (Math.abs(b.x) > 4.47 || Math.abs(b.z) > 6.87)
      return point(s, s.incoming, "Out");
    b.y = ground;
    b.vy *=
      -(s.shot === "Drop"
        ? 0.34
        : s.shot === "Slice"
          ? 0.51
          : s.shot === "Topspin"
            ? 0.75
            : 0.65) * tour[s.stage].bounce;
    b.vx *= 0.86;
    b.vz *= s.shot === "Drop" ? 0.43 : s.shot === "Topspin" ? 0.97 : 0.82;
    s.curve = 0;
    s.gravity = 12;
    s.bounces++;
    s.bounceTime = 0.32;
    s.bounceX = b.x;
    s.bounceZ = b.z;
    event = "bounce";
  }
  if (Math.abs(b.z) > 8.62) return point(s, !s.incoming);
  return (
    (s.incoming
      ? playerHit(
          s,
          axis || s.aim || 0,
          spin || s.spin,
          slice || s.slice,
          ability,
        )
      : opponentMove(s, dt)) || event
  );
}
