import { realms } from "./campaign.js?v=f7ef59c5cd2b";
const clamp = (v, n) => Math.max(-n, Math.min(v, n));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const chambers = [
  "Sky court",
  "Tide hall",
  "Crystal chimes",
  "Orchard",
  "Crown of Lyra",
];
export const doors = [
  { x: -6, z: 0, to: 1, name: "Tide" },
  { x: 6, z: 0, to: 2, name: "Chimes" },
  { x: 0, z: 5, to: 3, name: "Orchard" },
  { x: 0, z: -5, to: 4, name: "Crown" },
];
export const back = { x: 0, z: 5, to: 0, name: "Return" };
export const runes = [
  { x: -3, z: 0, color: "#ff6a99", name: "Pink" },
  { x: 0, z: -2, color: "#ffdb46", name: "Gold" },
  { x: 3, z: 0, color: "#49f3ff", name: "Blue" },
];
export function chimes(s) {
  const layout = [
    null,
    [
      [-4, 1.1],
      [0, -2.8],
      [3.6, 0.6],
    ],
    [
      [-3.4, -2.3],
      [0, 1.7],
      [3.4, -2.3],
    ],
    [
      [0, -2.6],
      [4, 0.3],
      [-4, 0.3],
    ],
  ][s.level];
  return layout
    ? runes.map((r, i) => ({ ...r, x: layout[i][0], z: layout[i][1] }))
    : runes;
}
export const melody = [2, 0, 1];
export function enterRoom(s, n) {
  if (n === 4 && s.seals.length < 3) return false;
  Object.assign(s, {
    room: n,
    rev: (s.rev || 0) + 1,
    nova: 0,
    shield: 0,
    last: null,
    x: 0,
    z: n ? 2.45 : 0,
    dx: 0,
    dz: -1,
    cool: 0,
    dash: 0,
    roll: 0,
    immune: 1.75,
    tiles: 0,
    step: 0,
    wait: 0,
    tool: 0,
    played: [],
    enemies: [],
    shots: [],
    goal: null,
    clock: 0,
    charge: 0,
  });
  if (s.partner) {
    s.x = -0.9;
    Object.assign(s.partner, {
      x: 0.9,
      z: s.z,
      dx: 0,
      dz: -1,
      roll: 0,
      tool: 0,
      cool: 0,
      dash: 0,
      nova: 0,
      goal: null,
      pending: null,
      stride: 0,
    });
  }
  const count = n === 3 && !s.seals.includes(3) ? 4 : n === 4 ? 1 : 0;
  for (let i = 0; i < count; i++) {
    const boss = n === 4,
      hp = boss
        ? 18 + 6 * s.level + (s.partner ? 6 : 0)
        : 3 + s.level + (i === 0 && s.level ? 4 : 0);
    s.enemies.push({
      x: boss ? 0 : (i % 2 ? 1 : -1) * 4,
      z: boss ? -2 : i < 2 ? -2 : 1.6,
      hp,
      max: hp,
      cool: 1 + i * 0.36,
      hit: 0,
      boss,
    });
  }
  return true;
}
export function expedition(temple, skills, gear, level = 0, partner = null) {
  const max =
    4 +
    (skills.Guard || 0) +
    Math.floor(skills.Life / 2) +
    (partner ? 5 : 0) +
    level;
  const s = {
    max,
    hp: max,
    gear,
    skills,
    level,
    partner: partner ? { gear: partner, skills: { Speed: 6, sword: 1 } } : null,
    seals: [...temple.keys],
    result: "",
    stride: 0,
  };
  enterRoom(s, 0);
  return s;
}
const seal = (s) => {
  if (s.seals.includes(s.room)) return;
  s.seals.push(s.room);
  s.hp = Math.min(s.max, s.hp + 2);
  s.last = "seal";
};
export const stones = [
  { x: -3, z: -1.3 },
  { x: 3, z: -1.3 },
];
export const pads = (s) => realms[s.level].tiles.map(([x, z]) => ({ x, z }));
export function use(s, what) {
  if (s.result) return;
  if (what === "roll" && !s.roll) {
    s.roll = 1.4;
    s.dash = 0.215;
    s.immune = Math.max(s.immune, 0.325);
    return "roll";
  }
  if (what === "nova" && s.nova === 0) {
    s.nova = 7;
    s.immune = Math.max(s.immune, 1.2);
    s.shots = s.shots.filter((o) => !o.bad);
    if (!s.shield)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        s.shots.push({
          x: s.x,
          z: s.z,
          vx: Math.cos(a) * 10,
          vz: Math.sin(a) * 10,
          age: 0,
          seen: new Set(),
          pulse: true,
        });
      }
    return "nova";
  }
  if (what === "tool" && s.tool === 0) {
    if (s.gear[1] === 0) {
      if (s.hp === s.max) return;
      s.hp = Math.min(s.max, s.hp + 2);
      s.tool = Infinity;
    } else if (s.gear[1] === 3) {
      s.hp = Math.min(s.max, s.hp + 3);
      s.immune = 2;
      s.tool = 9;
    } else if (s.gear[1] === 4) {
      s.nova = 0;
      s.wait = 3.5;
      s.tool = 11;
    } else if (s.gear[1] === 1) {
      s.tool = 6;
      s.wait = 2.8;
    } else {
      s.tool = 6;
      s.immune = 3;
    }
    return "tool";
  }
  if (what !== "fire" || s.cool > 0 || s.shield) return;
  s.cool = s.gear[0] >= 3 ? 0.43 - 0.042 * (s.skills.sword || 1) : 0.39;
  if (s.room === 2 && !s.seals.includes(2)) {
    const n = chimes(s).findIndex((r) => dist(r, s) < 1.76);
    if (n < 0) return "near";
    if (n !== realms[s.level].song[s.played.length]) {
      s.played = [];
      return "wrong";
    }
    s.played.push(n);
    if (s.played.length === realms[s.level].song.length) seal(s);
    return "bell" + n;
  }
  const e = s.enemies.slice().sort((a, b) => dist(a, s) - dist(b, s))[0];
  const angle = e ? Math.atan2(e.x - s.x, e.z - s.z) : Math.atan2(s.dx, s.dz);
  for (const d of [2, 5].includes(s.gear[0])
    ? [-0.236, 0, 0.236]
    : s.gear[0] === 3
      ? [-0.078, 0.078]
      : [0]) {
    s.shots.push({
      x: s.x,
      z: s.z,
      vx: Math.sin(angle + d) * 13,
      vz: Math.cos(angle + d) * 13,
      age: 0,
      arc: s.gear[0] === 1,
      pierce: s.gear[0] === 4,
      damage: s.gear[0] === 4 ? 2 : 1,
      friend: s.asGuest,
      seen: new Set(),
    });
  }
  return "fire";
}
function hurt(s) {
  if (s.immune || s.result) return;
  s.immune = 1.24;
  s.hp--;
  s.last = "hit";
  if (!s.hp) s.result = "lost";
}
function sentry(s, e, dt) {
  e.hit = Math.max(0, e.hit - dt);
  if (s.wait || s.shield) return;
  e.cool -= dt;
  const prey = s.partner && dist(s.partner, e) < dist(s, e) ? s.partner : s;
  const d = dist(prey, e);
  const dir = Math.atan2(prey.x - e.x, prey.z - e.z);
  if (e.boss) {
    e.x =
      (3.31 + 0.28 * s.level) * Math.sin(s.clock * (0.86 + 0.065 * s.level));
    e.z = -1.85 + 1.06 * Math.sin(s.clock * 1.67);
    if (e.cool < 0) {
      const size = (e.hp < e.max / 2 ? 12 : 8) + s.level;
      for (let j = 0; j < size; j++) {
        const t =
          dir + (j * Math.PI * 2) / size + (s.level === 3 ? s.clock : 0);
        s.shots.push({
          x: e.x,
          z: e.z,
          vx: Math.sin(t) * 4.7,
          vz: Math.cos(t) * 4.7,
          age: 0,
          bad: true,
          twist: s.level === 3 ? 0.6 : 0,
        });
      }
      e.cool = (e.hp < e.max / 2 ? 1.54 : 2.16) - 0.1 * s.level;
      if (s.level === 2)
        for (let k = -2; k <= 2; k++)
          s.shots.push({
            x: k * 2.35,
            z: -5.2,
            vx: 0,
            vz: 3,
            age: 0,
            bad: true,
          });
    }
  } else {
    if (d > 0.88) {
      e.x += Math.sin(dir) * dt * 1.42;
      e.z += Math.cos(dir) * dt * 1.42;
    }
    if (e.cool < 0) {
      // The lead sentry borrows its realm's attack before the boss fight.
      const fan = e.max > 6 ? [-0.33, 0, 0.33] : [0];
      for (const offset of fan)
        s.shots.push({
          x: e.x,
          z: e.z,
          vx: Math.sin(dir + offset) * 3.66,
          vz: Math.cos(dir + offset) * 3.66,
          twist: s.level === 3 ? 0.42 : 0,
          age: 0,
          bad: true,
        });
      e.cool = 3.36;
    }
  }
  if (d < (e.boss ? 1.47 : 0.91)) hurt(s);
}
function motion(s, dt, x, z) {
  if (x || z) s.goal = null;
  if (s.goal) {
    x = s.goal.x - s.x;
    z = s.goal.z - s.z;
    if (Math.hypot(x, z) < 0.094) {
      s.goal = null;
      x = z = 0;
    }
  }
  const len = Math.hypot(x, z);
  if (len > 0.075 && !s.dash) {
    s.dx = x / len;
    s.dz = z / len;
  }
  const speed = s.dash ? 13 : len > 0.075 ? 4.65 + 0.088 * s.skills.Speed : 0;
  const f = dt * speed;
  s.x = clamp(s.x + f * s.dx, 6.11);
  s.z = clamp(s.z + f * s.dz, 5.08);
  s.stride += f * 2.15;
}
// The host simulates both pilots. They share room, hazards, hearts and rewards,
// while skills, movement, gear and action timers belong to each pilot.
export function partnerUse(s, what) {
  const p = s.partner;
  if (!p) return;
  const fields = [
    "x",
    "z",
    "dx",
    "dz",
    "cool",
    "roll",
    "dash",
    "tool",
    "nova",
    "gear",
    "skills",
  ];
  const swap = () => {
    for (const k of fields) [p[k], s[k]] = [s[k], p[k]];
  };
  swap();
  s.asGuest = true;
  try {
    return use(s, what);
  } finally {
    swap();
    s.asGuest = false;
  }
}
export function stepShrine(s, dt, x, z) {
  if (s.result) return;
  s.clock += dt;
  for (const k of ["cool", "roll", "dash", "immune", "tool", "wait", "nova"])
    s[k] = Math.max(0, s[k] - dt);
  motion(s, dt, x, z);
  const actors = s.partner ? [s, s.partner] : [s];
  if (s.partner) {
    const p = s.partner;
    for (const k of ["cool", "roll", "dash", "tool", "nova"])
      p[k] = Math.max(0, p[k] - dt);
    motion(p, dt, p.mx || 0, p.mz || 0);
    if (((p.fire && s.room !== 2) || (!p.goal && p.pending)) && !p.cool) {
      p.pending = false;
      partnerUse(s, "fire");
    }
  }
  if (s.clock > 0.36) {
    const door = (s.room ? [back] : doors).find((d) =>
      actors.some((actor) => dist(actor, d) < 1.11),
    );
    if (door) {
      if (enterRoom(s, door.to)) return "room";
      for (const actor of actors)
        if (dist(door, actor) < 1.11) {
          actor.z = -3.45;
          actor.goal = null;
        }
      return "locked";
    }
  }
  if (s.room === 1 && !s.seals.includes(1)) {
    // Both pressure tiles must be lit before the tide turns.
    // Timing starts when the last pilot steps off the charged tile.
    // Touch, keyboard and co-op players get the same crossing window.
    const active = pads(s)[s.tiles - 1];
    if (s.charge > 0 && active && !actors.some((a) => dist(a, active) < 1.02)) {
      s.charge = Math.max(0, s.charge - dt);
      if (!s.charge) s.tiles = 0;
    }
    const n = pads(s).findIndex(
      (p, i) => !(s.tiles & (1 << i)) && actors.some((a) => dist(a, p) < 1.02),
    );
    if (n >= 0 && !(s.tiles & (1 << n))) {
      s.tiles |= 1 << n;
      if (s.tiles === 3) seal(s);
      else {
        s.charge = realms[s.level].timer;
        s.last = "tide";
      }
    }
  }
  if (s.shield && actors.some((a) => dist(a, pads(s)[s.shield - 1]) < 0.98)) {
    s.shield = 0;
    s.last = "open";
    s.immune = 1.6;
    s.goal = null;
  }
  for (const e of s.enemies) sentry(s, e, dt);
  for (const orb of s.shots) {
    if (s.shield) break;
    if (orb.bad && s.wait) continue;
    orb.age += dt;
    if (orb.arc && !orb.back && orb.age > 0.56) {
      orb.back = true;
      orb.seen.clear();
    }
    if (orb.back) {
      const parent = orb.friend ? s.partner : s;
      const a = Math.atan2(parent.x - orb.x, parent.z - orb.z);
      orb.vx = Math.sin(a) * 13;
      orb.vz = Math.cos(a) * 13;
      if (dist(parent, orb) < 0.46) orb.used = true;
    }
    if (orb.twist) {
      const theta = orb.twist * dt;
      const x = orb.vx;
      orb.vx = x * Math.cos(theta) - orb.vz * Math.sin(theta);
      orb.vz = x * Math.sin(theta) + orb.vz * Math.cos(theta);
    }
    orb.x += orb.vx * dt;
    orb.z += orb.vz * dt;
    if (orb.bad) {
      const deflector = actors.find(
        (a) => a.dash > 0.095 && a.roll > 1.27 && dist(orb, a) < 0.81,
      );
      if (deflector && !s.shield) {
        // One counter per roll. Bounce the incoming star back toward a live sentry.
        const target = s.enemies
          .filter((e) => e.hp > 0)
          .sort((a, b) => dist(a, orb) - dist(b, orb))[0];
        if (target) {
          const a = Math.atan2(target.x - orb.x, target.z - orb.z);
          Object.assign(orb, {
            vx: Math.sin(a) * 10,
            vz: Math.cos(a) * 10,
            bad: false,
            twist: 0,
            age: 0,
            seen: new Set(),
            damage: 2,
          });
          deflector.roll = 0.69;
          deflector.nova = Math.max(0, deflector.nova - 1.25);
          s.last = "counter";
          continue;
        }
      }
      if (actors.some((a) => dist(orb, a) < 0.53)) {
        hurt(s);
        orb.used = true;
      }
    } else
      for (const e of s.enemies) {
        if (!orb.seen.has(e) && dist(e, orb) < (e.boss ? 1.2 : 0.81)) {
          orb.seen.add(e);
          const was = e.hp;
          e.hp -= orb.damage || 1;
          const line = [(2 * e.max) / 3, e.max / 3].find(
            (v) => was > v && e.hp <= v,
          );
          e.hit = 0.21;
          if (e.boss && line) {
            e.hp = line;
            s.shield = e.hp > e.max / 2 ? 1 : 2;
            e.x = 0;
            e.z = -2.5;
            e.cool = 1;
            s.goal = null;
            s.shots = [];
            s.last = "shield";
            break;
          }
          if (!orb.arc && !orb.pierce) {
            orb.used = true;
            break;
          }
        }
      }
  }
  s.shots = s.shots.filter(
    (o) =>
      !o.used &&
      o.age < 3.6 &&
      (o.arc || (Math.abs(o.x) < 7.5 && Math.abs(o.z) < 6.6)),
  );
  s.enemies = s.enemies.filter((e) => e.hp > 0);
  if (s.result === "lost") return "lost";
  if (!s.enemies.length) {
    if (s.room === 3) seal(s);
    if (s.room === 4) {
      s.result = "won";
      return s.result;
    }
  }
  const output = s.last;
  s.last = null;
  return output;
}
