import { courts } from "./galaxy.js?v=3e4d00fb7369";
import { targetFor } from "./academy.js?v=b73efe40052e";
import { clamp, ease } from "./motion.js?v=d390ac36feec";
export const tour = [
  {
    name: "Sunny",
    pilot: "sunny",
    court: "Sky Tennis",
    surface: "HARD",
    grip: 0.86,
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
    surface: "GRASS",
    grip: 0.95,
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
    surface: "CLAY",
    grip: 0.78,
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
    surface: "HARD",
    grip: 0.86,
    speed: 4.7,
    reaction: 0.17,
    bounce: 1,
    paint: "#5031ae",
    edge: "#2498c4",
  },
];
const baseline = 5.8,
  ground = 0.18;
// How each surface changes the height of a spinning ball off the bounce.
// Only the vertical speed changes, so intercept() predictions stay exact.
export const surfaceKick = {
  CLAY: { Topspin: 1.16, Lob: 1.06, Slice: 1.04 },
  GRASS: { Slice: 0.8, Drop: 0.84, Topspin: 0.93, Volley: 0.9 },
  GLASS: { Slice: 0.88, Flat: 0.94 },
  LUNAR: { Lob: 1.08, Topspin: 1.05 },
};
export const kickFor = (surface, shot) => surfaceKick[surface]?.[shot] ?? 1;
/**
 * Where the racket met the ball. `gap` is how far in front of the player the
 * ball was (positive is in front), `dx` how far to the side and `y` its height.
 * Early and late contacts lose control, a ball into the body is jammed, and a
 * ball taken high off a bounce goes longer.
 */
export function contactOf(gap, dx, y, volley = false, smash = false) {
  if (gap < -0.2) return "Late";
  if (gap > 0.82) return "Early";
  if (dx < 0.2 && y < 1.3 && !volley) return "Jammed";
  if (y > 1.85 && !smash) return "High";
  return "Clean";
}
export const opponentFor = (s) =>
  s.duel?.plan || courts[s.venue] || tour[s.stage || 0];
export function armDrive(s) {
  if (s.drill || s.drive < 100 || s.saving || s.phase === "point") return false;
  s.armed = !s.armed;
  return true;
}
export function match(
  stage = 0,
  score = 0,
  opponent = 0,
  venue = 0,
  drill = false,
  duel = null,
) {
  // drill is true (targets), "serve" (serve into a box) or "volley" (meet
  // feeds at the net before they bounce).
  const cpuServe =
      (drill && drill !== "serve") ||
      (!drill &&
        (Math.floor((score + opponent) / 2) % 2 === 1) !== !!duel?.guest),
    side = (score + opponent) % 2 ? -1 : 1;
  return {
    stage,
    duel,
    venue,
    drill,
    drive: 0,
    armed: false,
    drives: 0,
    saves: 0,
    saving: false,
    combo: "",
    tapTime: 0,
    difficulty: venue ? Math.min(3, venue - 1) : stage,
    target: drill
      ? drill === "serve"
        ? serveTarget(score + opponent)
        : targetFor(score + opponent)
      : null,
    side,
    cpuServe,
    power: 0,
    charge: 0,
    cool: 0,
    dash: 0,
    shot: "",
    score,
    opponent,
    x: drill ? 0 : cpuServe ? side * 1.6 : side * 0.8,
    v: 0,
    z: drill === "volley" ? 2.7 : baseline,
    vz: 0,
    cpu: drill ? 0 : cpuServe ? -side * 0.8 : -side * 1.42,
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
/** Serve drill targets: alternate boxes, the T and the wide corner. */
export function serveTarget(n) {
  const side = (n % 2 ? -1 : 1) * -1,
    wide = Math.floor(n / 2) % 2 === 1;
  return { x: side * (wide ? 2.75 : 0.85), z: -3.05, r: 0.8, short: false, serve: true };
}
export const drillNames = {
  true: "Target drill",
  serve: "Serve drill",
  volley: "Volley drill",
};
export function gameOver(s) {
  if (s.duel) return Math.max(s.score, s.opponent) >= 3;
  if (s.drill) return s.score + s.opponent >= 10;
  return s.stage
    ? Math.max(s.score, s.opponent) >= 4 && Math.abs(s.score - s.opponent) >= 2
    : Math.max(s.score, s.opponent) >= 5;
}
export function points(s) {
  const a = s.score,
    b = s.opponent;
  if (s.drill) return [a, Math.min(10, a + b + (s.phase === "point" ? 0 : 1))];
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
export function point(s, won, why) {
  // A local prediction cannot award a point while a reply is in transit.
  if (s.duel && !s.incoming && why !== "remote") {
    s.phase = "wait";
    s.ball.y = ground;
    return;
  }
  if (why === "remote") why = undefined;
  s.lastWinner = won ? 1 : -1;
  if (won) {
    s.score++;
    s.winners++;
    if (s.rally === 1) s.aces++;
  } else s.opponent++;
  s.phase = "point";
  s.timer = s.drill ? 0.86 : 1.26;
  if (s.drill && !why) why = "Miss";
  call(
    s,
    why || (s.rally === 1 ? "Ace!" : won ? "Your point" : "Rival point"),
    1.26,
  );
  return won ? "won" : "lost";
}
// Solve a ballistic arc to a chosen spot. Lift and side spin affect the entire
// trajectory. A shorter touch shot must still clear the tape on a legal return.
export function strike(s, aim, depth, shot, seconds, player, quality = 0) {
  const b = s.ball,
    dir = player ? -1 : 1;
  const f = Math.abs(b.z) / (Math.abs(b.z) + depth);
  const g = (s.gravity =
    (shot === "Topspin" ? 15.4 : shot === "Lob" ? 10.8 : 12) *
    (opponentFor(s).gravity || 1));
  const clear =
    ((1.32 - (b.y * (1 - f) + ground * f)) * 2) /
    Math.max(0.05, g * f * (1 - f));
  const duration = Math.max(seconds, Math.sqrt(Math.max(0, clear)));
  s.curve =
    (shot === "Comet Drive"
      ? 9.6
      : shot === "Slice"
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
  s.combo = "";
  s.tapTime = 0;
  s.charge = 0;
  s.aim = 0;
  s.spin = 0;
  s.slice = false;
  s.contact = { x: b.x, y: b.y, z: b.z };
  if (player) {
    s.hitSide = b.x < s.x ? -1 : 1;
    s.arm = 0.34;
    // Link two different perfect returns inside a single rally.
    if (quality > 0) s.perfect++;
    const link =
      !s.drill &&
      quality &&
      s.rally > 2 &&
      s.lastPerfect &&
      s.lastPerfect !== shot &&
      shot !== "Comet Drive" &&
      shot !== "Orbit Save";
    s.lastPerfect = quality && shot !== "Serve" ? shot : null;
    if (link) {
      s.drive = Math.min(100, s.drive + 12);
      s.chain = (s.chain || 0) + 1;
    } else s.chain = 0;
    if (!s.drill && shot !== "Comet Drive" && shot !== "Orbit Save")
      s.drive = Math.min(
        100,
        s.drive + (shot === "Serve" ? 8 : 23) + (quality ? 18 : 0),
      );
  } else {
    s.otherSide = b.x < s.cpu ? -1 : 1;
    s.other = 0.34;
  }
  // Serve speed shown in km/h on a scale where a timed first serve is about
  // 180, and where it landed in the box.
  let detail = "";
  if (shot === "Serve") {
    const kmh = Math.round(Math.hypot(b.vx, b.vy, b.vz) * 15.5);
    const wide = Math.abs(aim);
    s.servePlace = wide < 1.25 ? "T" : wide > 2.35 ? "Wide" : "Body";
    s.serveSpeed = kmh;
    if (player) s.fastest = Math.max(s.fastest || 0, kmh);
    detail = " · " + kmh + " km/h · " + s.servePlace;
  }
  const mishit =
    player && shot !== "Serve" && s.contactQuality && s.contactQuality !== "Clean"
      ? s.contactQuality + " · "
      : "";
  if (player) s.contactQuality = "";
  call(
    s,
    mishit +
      (player && s.lunge
        ? "Stretch · "
        : player && s.chain
          ? "Perfect link · +12 Drive · "
          : quality
            ? "Perfect · "
            : "") +
      shot +
      detail,
  );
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
    (b.vx + s.curve * first) *
      (s.bounces
        ? 1
        : 0.86 /
          (s.shot === "Drop" ? 0.43 : s.shot === "Topspin" ? 0.97 : 0.82)) *
      after
  );
}
export function serveAim(s, axis) {
  return -s.side * clamp(1.67 - axis * s.side * 1.31, 0.55, 3.14);
}
function serve(s, dt, swing, axis) {
  s.serviceAim = serveAim(s, axis);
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
    if (s.drill && s.drill !== "serve") {
      if (s.timer < 1.02) return;
      const n = s.score + s.opponent;
      return s.drill === "volley"
        ? strike(s, Math.sin(n * 2.3) * 1.6, 5.6, "Feed", 1.05, false)
        : strike(s, Math.sin(n * 1.7) * 0.56, 3.8, "Feed", 1.24, false);
    }
    if (cpu && s.duel) return;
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
    : Math.abs(s.serviceAim);
  return strike(
    s,
    -s.side * k * cross,
    3.24,
    "Serve",
    timed ? 0.78 : cpu ? 1.05 - 0.032 * s.difficulty : 0.99,
    !cpu,
    timed,
  );
}
function opponentMove(s, dt) {
  const rival = opponentFor(s),
    b = s.ball;
  const ready = s.elapsed > rival.reaction && !s.incoming;
  const depth =
    ready && s.shot === "Drop"
      ? 2.56
      : ready && s.shot === "Lob"
        ? 6.66
        : s.difficulty >= 2 && s.rally > 2 && s.rally % 5 === 3
          ? 3.7
          : 5.74;
  const x = ready
    ? intercept(s, -depth)
    : s.incoming
      ? clamp(s.x * 0.22, -1, 1)
      : s.cpu;
  const dash =
    s.venue >= 3 &&
    ready &&
    s.rally >= 3 &&
    Math.abs(x - s.cpu) > 2.8 &&
    s.elapsed < 0.43;
  const step = rival.speed * (dash ? 1.55 : 1) * dt;
  s.cpu += clamp(x - s.cpu, -step, step);
  s.cpuZ += clamp(-depth - s.cpuZ, -step, step);
  if (!ready || b.z > -0.57 || b.y > 2.36 || (!s.bounces && s.rally === 1))
    return;
  const dz = Math.abs(s.cpuZ - b.z),
    dx = Math.abs(b.x - s.cpu);
  if (
    dz > 0.89 ||
    dx >
      (s.shot === "Comet Drive"
        ? 0.47
        : s.shot === "Star Smash"
          ? 0.67
          : 1.12 + s.difficulty * 0.047)
  )
    return;
  const phase = s.rally * 2.24 + s.score + s.opponent * 1.6;
  const corner = s.x > 0 ? -1 : 1;
  const pattern = (s.rally + s.score + 2 * s.opponent) % 4;
  // Each touring rival sets up a different reply once the return is legal.
  const signature =
    s.venue && pattern === 1
      ? ["", "Lob", "Slice", "Drop", "Topspin"][s.venue]
      : "";
  const shot =
    signature ||
    (s.z < 3
      ? "Lob"
      : s.difficulty > 1 && s.rally % 5 === 0
        ? "Drop"
        : s.rally % 3 === 0
          ? "Slice"
          : "Topspin");
  const target = clamp(
    Math.sin(phase) * 2.12 + corner * (0.3 + s.difficulty * 0.27),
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
      : 1.22 - 0.045 * s.difficulty - Math.min(0.17, s.rally * 0.017),
    false,
  );
}
function playerHit(s, axis, spin, slice, ability) {
  const b = s.ball,
    gap = s.z - b.z,
    dx = Math.abs(s.x - b.x);
  // A running lunge buys extra reach on the outside of a dash, at the
  // cost of depth and a brief recovery. A planted sweet spot stays precise.
  const stretched =
    s.dash && Math.sign(s.v) === Math.sign(b.x - s.x) && Math.abs(s.v) > 3;
  const reach =
    1.48 +
    0.07 * (ability.training?.[1] || 0) +
    (ability.Tennis - 4) * 0.073 +
    (s.dash ? (stretched ? 0.57 : 0.31) : 0);
  const volley = !s.bounces;
  if (
    !s.incoming ||
    b.z < 0.35 ||
    (volley && s.rally === 1 && s.drill !== "volley") ||
    gap > 1.08 ||
    gap < -0.71 ||
    dx > reach ||
    b.y > (s.power === 3 ? 3.26 : 2.55) ||
    (!s.ready && s.charge < 0.14)
  )
    return;
  const sweet =
    s.ready >
      0.29 -
        0.017 * (ability.training?.[1] || 0) -
        (ability.Accuracy - 4) * 0.008 &&
    Math.abs(gap) < 0.86 &&
    dx < reach * 0.88;
  const drive = s.armed && s.drive >= 100 && !s.saving;
  const smashing =
    !s.drill &&
    !drive &&
    !s.saving &&
    (s.power === 3 || (volley && b.y > 1.98));
  const smash = smashing;
  const contact =
    drive || s.saving ? "Clean" : contactOf(gap, dx, b.y, volley, smash);
  s.contactQuality = contact;
  if (contact === "Clean") s.clean = (s.clean || 0) + (sweet ? 1 : 0);
  else s.mishits = (s.mishits || 0) + 1;
  if (drive) {
    s.drive = 0;
    s.drives++;
    s.armed = false;
  }
  const shot = s.saving
    ? "Orbit Save"
    : drive
      ? "Comet Drive"
      : smash
        ? "Star Smash"
        : s.combo
          ? s.combo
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
  let aim = s.saving
    ? s.cpu > 0
      ? -2
      : 2
    : drive
      ? (Math.abs(axis) > 0.24 ? Math.sign(axis) : s.cpu > 0 ? -1 : 1) * 3.94
      : Math.abs(axis) > 0.24
        ? axis * (sweet ? 3.74 : 3.28)
        : (s.cpu > 0 ? -1 : 1) * (smash ? 3.68 : 2.54);
  let depth =
    {
      Flat: 5.34,
      "Orbit Save": 5.83,
      Lob: 5.68,
      Topspin: 5.19,
      Volley: 2.98,
      Drop: 1.6,
      Charged: 4.85,
      "Comet Drive": 5.67,
      "Star Smash": 4.72,
    }[shot] || 4.12;
  const base =
    {
      Flat: 0.86,
      "Orbit Save": 1.85,
      Lob: 1.59,
      Topspin: 1.05,
      Volley: 0.76,
      Drop: 0.98,
      Charged: 0.96,
      "Comet Drive": 0.61,
      "Star Smash": 0.76,
    }[shot] || 1.17;
  // A mistimed contact costs control: late pushes the ball wide to the
  // racket side, early falls short, a jammed ball loses depth and pace.
  let mistime = 0;
  if (contact === "Late") {
    aim = clamp(aim + (s.x > b.x ? -1 : 1) * 0.62, -4.3, 4.3);
    depth += 0.26;
    mistime = 0.04;
  } else if (contact === "Early") depth -= 0.28;
  else if (contact === "Jammed") {
    depth -= 0.45;
    mistime = 0.07;
  } else if (contact === "High") depth += 0.2;
  s.lunge =
    stretched && dx > reach - 0.33 && !drive && !smash && !s.saving && !s.drill
      ? 0.29
      : 0;
  const duration =
    base +
    mistime -
    (sweet && contact === "Clean" ? 0.06 : 0) -
    Math.min(0.11, s.charge * 0.12) +
    (s.lunge ? 0.082 : 0);
  if (s.saving) {
    s.saving = false;
    s.saves++;
  }
  s.power =
    s.drill || smash || drive || shot === "Orbit Save" ? 0 : s.power + 1;
  if (volley) s.volleys++;
  if (smash) s.smashes++;
  return strike(
    s,
    aim,
    depth,
    shot,
    duration - 0.03 * (ability.training?.[2] || 0),
    true,
    sweet && contact === "Clean",
  );
}
const carry = [
  "clean",
  "mishits",
  "fastest",
  "saves",
  "drive",
  "armed",
  "drives",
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
    "tapTime",
    "cool",
    "dash",
    "arm",
    "other",
    "ready",
    "callTime",
    "bounceTime",
  ])
    s[key] = Math.max(0, s[key] - dt);
  s.lunge = Math.max(0, (s.lunge || 0) - dt);
  s.time += dt;
  if (s.phase === "point") {
    s.timer -= dt;
    if (s.timer <= 0) {
      if (gameOver(s)) return "finish";
      const next = match(
        s.stage,
        s.score,
        s.opponent,
        s.venue,
        s.drill,
        s.duel,
      );
      for (const k of carry) next[k] = s[k];
      Object.assign(s, next);
    }
    return;
  }
  if (s.phase === "serve" || s.phase === "toss")
    return serve(s, dt, swing, axis);
  s.elapsed += dt;
  if (dash && !s.cool && (axis || spin)) {
    s.cool = 1.65 - 0.15 * (ability.training?.[0] || 0);
    s.dash = 0.19;
  }
  if (swing && s.incoming && !s.saving) {
    // A second press before contact changes the shot without changing footwork.
    if (s.armed && slice) {
      s.armed = false;
      s.drive = 0;
      s.saving = true;
      call(s, "Orbit Save!", 0.5);
    } else if (!s.drill && s.tapTime && !s.combo && !s.armed) {
      s.combo = s.slice ? (slice ? "Slice" : "Drop") : slice ? "Lob" : "Flat";
    }
    s.tapTime = 0.3;
    s.ready = 0.43;
    s.slice = slice;
    s.spin = spin;
    s.aim = axis;
  }
  s.charge =
    held && s.incoming
      ? Math.min(1, s.charge + dt * 1.85)
      : Math.max(0, s.charge - dt * 4);
  if (s.saving) {
    // Commit the meter when the rescue starts. Cover a short ball by running
    // forward, never teleporting or volleying an unbounced serve.
    const dest = s.shot === "Drop" ? 2.42 : 5.36;
    s.x += clamp(
      clamp(intercept(s, dest), -5.22, 5.22) - s.x,
      -dt * 18,
      dt * 18,
    );
    s.z += clamp(dest - s.z, -dt * 15, dt * 15);
    s.v = s.vz = 0;
    s.ready = 0.25;
    axis = 0;
  }
  const set = held && s.incoming;
  const direction = axis || s.aim || 0;
  const side =
    Math.abs(direction) > 0.24 ? Math.sign(direction) : s.cpu > 0 ? -1 : 1;
  s.previewX = s.armed
    ? side * 3.94
    : Math.abs(direction) > 0.24
      ? direction * 3.28
      : side * (s.power === 3 ? 3.68 : 2.54);
  s.previewZ = -(s.armed
    ? 5.67
    : s.power === 3
      ? 4.72
      : s.combo === "Lob"
        ? 5.68
        : s.combo === "Drop"
          ? 1.6
          : s.combo === "Flat"
            ? 5.34
            : s.combo === "Slice"
              ? 4.12
              : spin > 0.3
                ? slice
                  ? 1.6
                  : 5.68
                : spin < -0.3
                  ? 5.19
                  : slice
                    ? 4.12
                    : s.charge > 0.45
                      ? 4.85
                      : 4.12);
  const speed =
    (s.dash
      ? 14.7
      : 7.75 +
        0.39 * (ability.training?.[0] || 0) +
        (ability.Speed - 5) * 0.24) / Math.max(1, Math.hypot(axis, spin));
  s.v =
    s.drill && set
      ? 0
      : ease(s.v, axis * speed * (s.lunge ? 0.5 : set ? 0.34 : 1), 18, dt);
  s.vz =
    s.drill && set
      ? 0
      : ease(s.vz, set || s.saving ? 0 : spin * speed * 0.86, 18, dt);
  s.x = clamp(s.x + s.v * dt, -5.22, 5.22);
  s.z = clamp(s.z + s.vz * dt, 0.94, 7.23);
  if (s.phase === "wait") return;
  const b = s.ball,
    oldZ = b.z;
  s.remaining = Math.max(0, (s.remaining || 0) - dt);
  b.x += (b.vx + 0.5 * s.curve * dt) * dt;
  b.vx += s.curve * dt;
  b.z += b.vz * dt;
  b.y += (b.vy - 0.5 * s.gravity * dt) * dt;
  b.vy -= s.gravity * dt;
  if (oldZ * b.z <= 0 && b.y < 0.932 + 0.183 * (b.x / 4.78) ** 2 + ground)
    return point(s, s.incoming, "Net");
  let event;
  if (b.y <= ground && b.vy < 0) {
    if (s.drill === "volley" && s.incoming)
      return point(s, false, "Let it bounce");
    if (s.bounces) return point(s, !s.incoming);
    if (Math.abs(b.x) > 4.47 || Math.abs(b.z) > 6.87)
      return point(s, s.incoming, "Out");
    if (s.drill && !s.incoming) {
      const hit = Math.hypot(s.target.x - b.x, s.target.z - b.z) <= s.target.r;
      return point(s, hit, hit ? "Bullseye!" : "Wide");
    }
    b.y = ground;
    b.vy *=
      -(s.shot === "Drop"
        ? 0.34
        : s.shot === "Slice"
          ? 0.51
          : s.shot === "Topspin"
            ? 0.75
            : 0.65) *
      opponentFor(s).bounce *
      kickFor(opponentFor(s).surface, s.shot);
    b.vx *= opponentFor(s).grip || 0.86;
    b.vz *= s.shot === "Drop" ? 0.43 : s.shot === "Topspin" ? 0.97 : 0.82;
    s.curve = 0;
    b.vz *= (opponentFor(s).grip || 0.86) / 0.86;
    s.gravity = 12 * (opponentFor(s).gravity || 1);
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
      : s.drill || s.duel
        ? undefined
        : opponentMove(s, dt)) || event
  );
}
