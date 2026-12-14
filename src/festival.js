export const guides = [
  [
    "Bonbon",
    "Flowers sing in four colours here. When they go quiet, play their numbers back. I remember tough tunes in pairs.",
    "Slow down the lanterns with Petal bells if the last echo gets tricky.",
  ],
  [
    "Sleet",
    "Watch the next pair of flags, not your feet. Lean early into a turn, then let go just before the blue gate.",
    "Pull back to slow down on Diamond ridge. Tuck again on the straight.",
  ],
  [
    "Emberhorn",
    "The lava bubbles sing just before they pop. Chase the next star and jump when a pink ripple reaches you.",
    "A Halo shield buys you extra hearts. Try jumping towards a ring to clear it faster.",
  ],
  [
    "Quartz",
    "I used to take one huge jump and fall right through the clouds. Now I save my jet jump until I start falling.",
    "Yellow springs do half the work. Save your pack for the next floating ledge.",
  ],
  [
    "Coraline",
    "Watch where the mint trail curves. Turn before the wave reaches you, then straighten and ride out.",
    "Keep your balance bar full by carving short arcs. Jump the red reefs and land on the trail.",
  ],
];
export const gift = [
  [2, 1],
  [2, 1],
  [2, 2],
  [2, 1],
  [1, 2],
];
export const guideAt = (w) => ({ x: w.x - 4.2, z: w.z - 2.45 });
// The ids below are permanent save keys. World indices are append-only.
export const events = [
  {
    id: "bloom",
    name: "Echo Bloom",
    host: 11,
    icon: "spark",
    color: "#ff8ad7",
    art: "bonbon",
    kind: "Memory",
    label: "Echoes",
    levels: ["First light", "Singing canopy", "Starlit symphony"],
    tips: "Watch the lanterns, then replay their song. Tap the numbered petals or press 1–4. A wrong note spends a heart and repeats the phrase.",
  },
  {
    id: "snow",
    name: "Snowboard Downhill",
    host: 12,
    icon: "mountain",
    color: "#77e3ff",
    art: "sleet",
    kind: "Snow",
    label: "Gates",
    levels: ["Bunny slope", "Pine chutes", "Diamond ridge"],
    tips: "Carve through the blue gates with the stick or A and D. Jump the red barriers with Space. Hold Shift to tuck, or pull back to brake. Land a spin for bonus style.",
  },
  {
    id: "pulse",
    name: "Nova Bounce",
    host: 13,
    icon: "bolt",
    color: "#ff975f",
    art: "flare",
    kind: "Arcade",
    label: "Stars",
    levels: ["Firefly pool", "Magma dance", "Solar tide"],
    tips: "Chase gold stars with WASD or the stick. Jump the expanding pink rings with Space. Hold Shift to sprint. Collect the target before the clock runs out.",
  },
  {
    id: "mirror",
    name: "Comet Capers",
    host: 14,
    icon: "crystal",
    color: "#ca9aff",
    art: "quartz",
    kind: "Adventure",
    tips: "Three new skyglass stages beyond Nightfall Summit. Ride the moving platforms and double jump between the peaks.",
  },
  {
    id: "surf",
    name: "Sunbreak Surf",
    host: 15,
    icon: "wave",
    color: "#60ffcf",
    art: "coral",
    kind: "Surf",
    label: "Pearls",
    levels: ["First swell", "Coral point", "Sunset barrel"],
    tips: "Carve left and right to catch the pearls. Follow the mint line to keep your balance. Jump over reefs with Space. Hold Shift to pump for speed or pull back to slow down.",
  },
];
export const gameAt = (id) => events.find((v) => v.id === id);
export const entry = (v) => (v.id === "mirror" ? "capers" : "event-" + v.id);
export const openStage = (v, level, done) =>
  !!v?.levels?.[level] &&
  Number.isInteger(level) &&
  (level === 0 || done.has(v.id + (level - 1)));
export const notes = ["#ff649a", "#4fffe5", "#ffcd38", "#c598ff"];
export const pitch = [392, 493.88, 587.33, 783.99];
export const riding = (id) => id === "surf" || id === "snow";
export const targetFor = (id, stage) =>
  ({
    bloom: [3, 4, 5],
    snow: [7, 11, 15],
    pulse: [6, 9, 12],
    surf: [8, 12, 16],
  })[id][stage];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const chase = (v, goal, k, dt) => v + (goal - v) * (1 - Math.exp(-k * dt));
export function lineAt(id, d, k) {
  return id === "surf"
    ? (2.5 + k * 0.46) * Math.sin(d * (0.042 + k * 0.004)) +
        0.76 * Math.sin(d * 0.079)
    : 0;
}
export function courseAt(id, k) {
  const surf = id === "surf";
  const result = [];
  const count = (surf ? 13 : 12) + 5 * k;
  const gap = surf ? 22 : 25;
  for (let j = 0; j < count; j++) {
    const d = 32 + j * gap;
    const lane = surf
      ? lineAt(id, d, k)
      : j === 0
        ? 0
        : (3.3 + k * 0.74) * Math.sin(j * (1.17 + k * 0.09));
    const hazard = j > 0 && j !== count - 1 && j % (5 - k) === 2;
    result.push({ d, lane, hazard });
  }
  return result;
}
function song(s) {
  s.phrase = [];
  const size = 2 + s.stage + s.score;
  for (let i = 0; i < size; i++) {
    s.seed = (s.seed * 16807) % 2147483647;
    const prev = s.phrase.at(-1),
      n = (s.seed >>> 8) % 4;
    s.phrase.push(prev === n ? (n + 1) % 4 : n);
  }
  replay(s);
}
function replay(s) {
  s.listen = true;
  s.index = 0;
  s.next = 0;
  s.timer = 0.65;
  s.glow = 0;
  s.beat = -1;
}
function placeStar(s) {
  const a = 0.45 + s.score * 2.39 + s.stage * 0.61;
  const r = [3.9, 3.3, 4.4, 2.4, 4.1][s.score % 5];
  s.star = { x: Math.cos(a) * r, z: Math.sin(a) * r };
}
export function startEvent(id, stage, seed = 1, skills = {}) {
  const s = {
    mode: id,
    stage,
    life: 3,
    score: 0,
    combo: 0,
    longest: 0,
    time: 0,
    delay: 1.75,
    goal: targetFor(id, stage),
    x: 0,
    z: 0,
    y: 0,
    vy: 0,
    vx: 0,
    vz: 0,
    inv: 0,
    flash: 0,
    buffer: 0,
    steps: 0,
    style: 0,
    cleared: false,
    ended: false,
  };
  s.skills = skills;
  s.extra = 0;
  if (id === "pulse") {
    s.extra = Math.min(2, skills.Guard || 0);
    s.life += s.extra;
  }
  if (id === "bloom") {
    s.seed = seed;
    s.delay = 0.8;
    s.hop = 0;
    s.beam = 0;
    s.tone = -1;
    s.beat = -1;
    s.fromX = 0;
    s.fromZ = 0;
    s.aimX = 0;
    s.aimZ = 0;
    song(s);
  } else if (id === "pulse") {
    s.limit = 35 + 6 * stage;
    s.waves = [];
    s.launch = 1.5;
    placeStar(s);
  } else {
    s.lines = courseAt(id, stage);
    s.next = 0;
    s.speed = 0;
    s.d = 0;
    s.end = s.lines.at(-1).d + 14;
    s.balance = 100;
    s.air = 0;
    s.spin = 0;
    s.tuck = false;
  }
  return s;
}
function gain(s) {
  s.combo++;
  s.longest = Math.max(s.longest, s.combo);
  s.score++;
  s.flash = 0.4;
  return "gain";
}
function hurt(s) {
  if (s.inv > 0) return;
  s.life--;
  s.combo = 0;
  s.inv = 1.3;
  return "hurt";
}
function echo(s, h, n) {
  s.glow = Math.max(0, s.glow - h);
  s.hop = Math.max(0, s.hop - h);
  const f = 1 - s.hop / 0.29;
  s.x = s.fromX + (s.aimX - s.fromX) * f;
  s.z = s.fromZ + (s.aimZ - s.fromZ) * f;
  s.y = 1.25 * Math.sin(f * Math.PI);
  if (s.listen) {
    s.timer -= h;
    if (s.timer > 0) return;
    if (s.next === s.phrase.length) {
      s.listen = false;
      s.beat = -1;
      return "ready";
    }
    s.beat = s.phrase[s.next++];
    s.glow = 0.52 - 0.045 * s.stage + 0.07 * (s.skills.Echo || 0);
    s.timer = s.glow + 0.19;
    return "note";
  }
  if (!Number.isInteger(n) || n < 0 || n > 3) return;
  s.hop = 0.29;
  s.fromX = s.x;
  s.fromZ = s.z;
  s.aimX = (n - 1.5) * 2.65;
  s.aimZ = n === 1 || n === 2 ? 0.86 : -0.6;
  s.beat = n;
  s.glow = 0.26;
  if (n !== s.phrase[s.index]) {
    s.inv = 0;
    replay(s);
    s.timer = 1.18;
    return hurt(s);
  }
  if (++s.index === s.phrase.length) {
    const event = gain(s);
    if (s.score < s.goal) {
      song(s);
      s.timer = 1.24;
    }
    return event;
  }
  return "note";
}
function hop(s, h, jump) {
  if (jump) s.buffer = 0.14;
  s.buffer = Math.max(0, s.buffer - h);
  const start = s.buffer > 0 && s.y === 0;
  if (start) {
    s.vy = 8.6 + (s.mode === "pulse" ? 0.38 * (s.skills.Spring || 0) : 0);
    s.buffer = 0;
  }
  s.vy -= 22 * h;
  s.y = Math.max(0, s.y + h * s.vy);
  if (!s.y) s.vy = 0;
  return start ? "jump" : undefined;
}
function nova(s, h, u, v, boost, e) {
  const speed =
    ((boost ? 7.9 : 5.86) * (1 + 0.017 * ((s.skills.Speed || 5) - 5))) /
    Math.max(1, Math.hypot(u, v));
  s.vx = chase(s.vx, speed * u, 13, h);
  s.vz = chase(s.vz, speed * v, 13, h);
  s.steps += Math.hypot(s.vx, s.vz) * h * 2.1;
  s.x += h * s.vx;
  s.z += h * s.vz;
  const r = Math.hypot(s.x, s.z);
  if (r > 5.4) {
    s.x *= 5.4 / r;
    s.z *= 5.4 / r;
  }
  if ((s.launch -= h) <= 0) {
    s.waves.push({
      r: 0,
      x: Math.sin(s.time) * 1.6,
      z: Math.cos(s.time * 1.7) * 1.6,
    });
    s.launch = 2.75 - s.stage * 0.52;
  }
  for (const wave of s.waves) {
    wave.r += h * (3.25 + 0.57 * s.stage);
    if (
      !wave.hit &&
      Math.abs(Math.hypot(s.x - wave.x, s.z - wave.z) - wave.r) < 0.32
    ) {
      if (s.y < 0.44) {
        wave.hit = true;
        e = hurt(s) || e;
      }
    }
  }
  while (s.waves[0]?.r > 8.5) s.waves.shift();
  if (Math.hypot(s.star.x - s.x, s.star.z - s.z) < 1.02) {
    e = gain(s);
    placeStar(s);
  }
  return e;
}
function board(s, h, u, v, fast, e) {
  const surf = s.mode === "surf";
  s.tuck = fast || v < -0.5;
  const speed = (surf ? 14 : 16.5) + s.stage * 2.7;
  s.speed = chase(
    s.speed,
    speed * (v > 0.45 ? 0.62 : s.tuck ? 1.26 : 1),
    2.6,
    h,
  );
  s.vx = chase(
    s.vx,
    u * (surf ? 9.8 : 11.5),
    s.y > 0
      ? 4
      : surf
        ? 6 + 0.45 * (s.skills.Balance || 0)
        : 8 + 0.82 * (s.skills.Carve || 0),
    h,
  );
  s.x = clamp(s.x + h * s.vx, -6.15, 6.15);
  if (Math.abs(s.x) === 6.15) s.vx = 0;
  s.d += h * s.speed;
  if (s.y > 0) {
    s.air += h;
    s.spin = Math.min(1, s.air / 0.765);
  } else if (s.air > 0) {
    if (s.air > 0.73 && s.inv === 0) {
      s.style += 50;
      e = "land";
    }
    s.air = s.spin = 0;
  }
  if (surf) {
    const off = Math.abs(s.x - lineAt(s.mode, s.d, s.stage));
    if (!s.y)
      s.balance = clamp(
        s.balance +
          h *
            (off < 2.32 + 0.12 * (s.skills.Balance || 0)
              ? 20
              : -15 - s.stage * 4 + 1.6 * (s.skills.Balance || 0)),
        0,
        100,
      );
    if (s.balance <= 0) {
      e = hurt(s) || e;
      s.balance = 75;
    }
  }
  const line = s.lines[s.next];
  if (line && s.d >= line.d) {
    line.passed = true;
    s.next++;
    const dx = Math.abs(s.x - line.lane);
    const reach =
      (surf
        ? 2.23 + 0.13 * (s.skills.Balance || 0)
        : 2.08 + 0.12 * (s.skills.Carve || 0)) -
      s.stage * 0.14;
    if (line.hazard && s.y < 0.58) {
      if (dx < 2.04) e = hurt(s) || e;
      s.combo = 0;
    } else if (dx < reach) {
      line.hit = true;
      e = gain(s);
      if (line.hazard) s.style += 75;
    } else s.combo = 0;
  }
  return e;
}
// Inputs are edge-triggered for jumping and notes. Run physics in small steps
// even on a phone that only renders a handful of frames per second.
export function stepEvent(
  s,
  h,
  { u = 0, v = 0, boost = false, jump = false, note = -1 } = {},
) {
  if (s.ended) return "finish";
  s.inv = Math.max(0, s.inv - h);
  s.flash = Math.max(0, s.flash - h);
  if (s.delay > 0) {
    s.delay = Math.max(0, s.delay - h);
    return;
  }
  s.time += h;
  let e;
  if (s.mode === "bloom") e = echo(s, h, note);
  else {
    e = hop(s, h, jump);
    e =
      s.mode === "pulse"
        ? nova(s, h, u, v, boost, e)
        : board(s, h, clamp(u, -1, 1), v, boost, e);
  }
  const stop = riding(s.mode) ? s.d >= s.end : s.score >= s.goal;
  if (stop || s.life === 0 || s.time >= s.limit) {
    s.cleared = s.life > 0 && s.score >= s.goal;
    s.ended = true;
    return "finish";
  }
  return e;
}
export function medals(s) {
  if (!s.cleared) return 0;
  const full = riding(s.mode)
    ? s.score >= s.lines.length - 1
    : s.life === 3 + s.extra;
  return 1 + Number(s.life >= 2) + Number(s.life === 3 + s.extra && full);
}
