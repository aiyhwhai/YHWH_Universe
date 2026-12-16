import { clamp, ease } from "./motion.js?v=621b9916d678";
// [left edge, right edge, top, behaviour]. A rocket pack provides one second
// jump per landing. The checkpoint restores both the footing and the pack.
export const chapters = [
  {
    name: "Orchard Run",
    tint: "#fc629d",
    strip: "#ffcb75",
    start: 0,
    pads: [
      [-4, 10, 0],
      [12, 17, 0.6],
      [19, 27, 1.3],
      [29, 34, 2, "spring"],
      [37, 44, 4],
      [46, 53, 2.4],
      [55, 66, 1, "flag"],
      [68, 74, 2, "ferry"],
      [77, 84, 2],
      [86, 92, 0.5, "spring"],
      [95, 104, 3.8],
      [106, 118, 2],
    ],
    bugs: [2, 4, 6, 8, 10],
  },
  {
    name: "Taffy Tides",
    tint: "#37d6b7",
    strip: "#96ffff",
    pads: [
      [-4, 8, 0],
      [10, 15, 0.8, "ferry"],
      [18, 25, 1.4],
      [27, 32, 1, "crumble"],
      [35, 39, 2],
      [42, 48, 1, "spring"],
      [52, 60, 4],
      [63, 73, 2, "flag"],
      [76, 83, 1, "ferry"],
      [86, 90, 2, "crumble"],
      [93, 100, 2.3],
      [103, 108, 3.4, "ferry"],
      [111, 122, 1.5],
    ],
    bugs: [2, 6, 7, 10],
  },
  {
    name: "Nightfall Summit",
    tint: "#a28ffb",
    strip: "#ff9dd2",
    pads: [
      [-4, 9, 0],
      [12, 17, 1, "crumble"],
      [19, 25, 2.2],
      [28, 33, 2, "ferry"],
      [36, 41, 3, "spring"],
      [45, 54, 5.9],
      [57, 63, 4, "crumble"],
      [66, 76, 3, "flag"],
      [79, 84, 3.8, "ferry"],
      [87, 92, 3.2, "crumble"],
      [95, 101, 2, "spring"],
      [105, 111, 5, "ferry"],
      [114, 121, 4.7],
      [124, 130, 3.7, "crumble"],
      [133, 146, 5],
    ],
    bugs: [2, 5, 7, 9, 12, 14],
  },
  {
    name: "Opal Crossing",
    tint: "#7567ed",
    strip: "#94fff7",
    port: 14,
    pads: [
      [-4, 9, 0],
      [11, 18, 1, "ferry"],
      [20, 27, 2],
      [29, 34, 2, "crumble"],
      [36, 42, 1, "spring"],
      [46, 54, 5],
      [56, 64, 4, "ferry"],
      [66, 76, 3, "flag"],
      [78, 84, 3, "crumble"],
      [86, 94, 4],
      [96, 101, 2, "spring"],
      [105, 113, 6],
      [115, 122, 5, "crumble"],
      [124, 132, 4, "ferry"],
      [134, 146, 3],
    ],
    bugs: [2, 5, 7, 9, 11, 14],
  },
  {
    name: "Prism Pendulum",
    tint: "#ff9a54",
    strip: "#fff390",
    port: 14,
    pads: [
      [-4, 8, 0],
      [11, 17, 1, "crumble"],
      [19, 25, 1, "ferry"],
      [27, 34, 2],
      [36, 41, 3, "spring"],
      [45, 53, 6],
      [55, 61, 5, "crumble"],
      [63, 71, 4],
      [73, 83, 3, "flag"],
      [86, 92, 4, "crumble"],
      [94, 101, 3],
      [103, 108, 3, "spring"],
      [112, 120, 7],
      [122, 128, 6, "crumble"],
      [130, 138, 4, "ferry"],
      [140, 153, 3],
    ],
    bugs: [3, 7, 8, 12, 15],
  },
  {
    name: "Skyglass Finale",
    tint: "#1fbecb",
    strip: "#ffb2ee",
    port: 14,
    pads: [
      [-4, 8, 0],
      [11, 18, 1, "ferry"],
      [20, 26, 2, "crumble"],
      [28, 34, 2, "spring"],
      [38, 46, 6],
      [48, 55, 5, "ferry"],
      [57, 62, 4, "crumble"],
      [64, 71, 3, "spring"],
      [75, 85, 7, "flag"],
      [87, 94, 6, "ferry"],
      [96, 102, 5, "crumble"],
      [104, 111, 4],
      [113, 119, 4, "spring"],
      [123, 130, 7, "ferry"],
      [132, 138, 6, "crumble"],
      [140, 146, 5, "ferry"],
      [148, 155, 4],
      [157, 170, 3],
    ],
    bugs: [1, 4, 5, 8, 11, 13, 16, 17],
  },
];
export function adventure(stage = 0, life = 3) {
  const level = chapters[stage];
  const pads = level.pads.map(([a, b, y, kind], i) => ({
    a,
    b,
    y,
    kind,
    i,
    dx: 0,
    fall: 0,
  }));
  const pickups = pads.flatMap((p, i) => {
    const center = (p.a + p.b) / 2;
    return [-1, 0, 1].map((j) => ({
      pad: i,
      x: center + j * Math.min(1.48, (p.b - p.a) / 4),
      y: p.y + 1.6 + (j === 0 ? 0.73 : 0),
      got: false,
    }));
  });
  return {
    pads,
    pickups,
    stage,
    life,
    full: life,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    face: 1,
    floor: 0,
    grace: 0.1,
    buffer: 0,
    charge: true,
    flame: 0,
    inv: 0,
    checkpoint: 0,
    time: 0,
    steps: 0,
    score: 0,
    stomps: 0,
    shield: 0,
    goal: pads.at(-1).b - 3.5,
    bugs: level.bugs.map((k) => ({
      pad: k,
      x: 0,
      y: pads[k].y + 0.42,
      dead: false,
    })),
  };
}
export function capersStep(s, h, axis, jump, held, sprint) {
  s.time += h;
  for (const k of ["flame", "inv", "buffer", "grace"])
    s[k] = Math.max(0, s[k] - h);
  for (const p of s.pads) {
    if (p.kind === "ferry") {
      const old = p.dx;
      p.dx = Math.sin(s.time * 1.72 + p.i) * 1.12;
      if (s.floor === p.i) s.x += p.dx - old;
    }
    if (p.fall > 0) p.fall = Math.max(0, p.fall - h);
  }
  if (jump) s.buffer = 0.155;
  if (s.floor >= 0) s.grace = 0.106;
  let result;
  if (s.buffer && (s.grace || s.charge)) {
    const launch = !s.grace;
    if (launch) {
      s.charge = false;
      s.flame = 0.24;
    }
    s.vy = (launch ? 9.8 : 10.4) + 0.23 * (s.springs || 0);
    s.floor = -1;
    s.grace = 0;
    s.buffer = 0;
    result = launch ? "pack" : "jump";
  }
  if (axis) s.face = Math.sign(axis);
  s.vx = ease(s.vx, axis * (sprint ? 9.2 : 6.25), s.floor >= 0 ? 21 : 10, h);
  s.x = clamp(s.x + s.vx * h, -2.8, s.goal + 0.4);
  s.steps += Math.abs(s.vx) * h * 2.15;
  const last = s.y;
  s.vy -= (held || s.vy < 0 ? 23 : 33) * h;
  s.y += s.vy * h;
  s.floor = -1;
  for (const p of s.pads) {
    if (p.fall > 0 && p.fall < 2) continue;
    if (
      s.x < p.a + p.dx - 0.16 ||
      s.x > p.b + p.dx + 0.16 ||
      s.vy > 0 ||
      last < p.y - 0.001 ||
      s.y > p.y
    )
      continue;
    s.y = p.y;
    s.vy = 0;
    s.floor = p.i;
    s.charge = true;
    if (p.kind === "flag" && s.checkpoint !== p.i) {
      s.checkpoint = p.i;
      result = "flag";
    }
    if (p.kind === "spring") {
      s.vy = 18;
      s.floor = -1;
      s.grace = 0;
      result = "spring";
    }
    if (p.kind === "crumble" && !p.fall) p.fall = 3.12;
  }
  for (const item of s.pickups) {
    if (
      !item.got &&
      Math.hypot(s.x - item.x - s.pads[item.pad].dx, s.y + 0.86 - item.y) < 0.99
    ) {
      item.got = true;
      s.score++;
      if (s.score % 10 === 0) {
        s.shield = 1;
        result = "shield";
      } else result = result || "spark";
    }
  }
  let hurt = s.y < -4;
  for (const bug of s.bugs) {
    const p = s.pads[bug.pad];
    bug.x =
      p.dx +
      (p.a + p.b) / 2 +
      Math.sin(s.time * 1.87 + p.i) * (p.b - p.a) * 0.28;
    bug.y = p.y + 0.4 + 0.095 * Math.abs(Math.sin(s.time * 5));
    if (
      (p.fall > 0 && p.fall < 2) ||
      bug.dead ||
      s.inv ||
      Math.abs(s.x - bug.x) > 0.79 ||
      s.y > bug.y + 0.53 ||
      s.y + 1.25 < bug.y - 0.34
    )
      continue;
    if (s.vy < 0 && last >= bug.y + 0.29) {
      bug.dead = true;
      // A held jump converts a stomp into a high rebound without consuming the pack.
      s.vy = held ? 12.62 : 10.72;
      if (held) s.flame = 0.17;
      s.charge = true;
      s.stomps++;
      result = "bounce";
    } else if (s.shield) {
      s.shield = 0;
      s.inv = 1.27;
      bug.dead = true;
      result = "block";
    } else hurt = true;
  }
  if (hurt) {
    if (--s.life <= 0) return "finish";
    const p = s.pads[s.checkpoint];
    Object.assign(s, {
      x: s.checkpoint ? p.a + 1 : 0,
      y: p.y,
      floor: p.i,
      charge: true,
      vx: 0,
      vy: 0,
      inv: 1.75,
      buffer: 0,
      flame: 0,
    });
    return "respawn";
  }
  if (s.x >= s.goal && s.floor === s.pads.length - 1) {
    s.cleared = true;
    return "finish";
  }
  return result;
}
