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
export const melody = [2, 0, 1];
export function enterRoom(s, n) {
  if (n === 4 && s.seals.length < 3) return false;
  Object.assign(s, {
    room: n,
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
  const count = n === 3 && !s.seals.includes(3) ? 4 : n === 4 ? 1 : 0;
  for (let i = 0; i < count; i++) {
    const boss = n === 4,
      hp = boss ? 18 : 3;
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
export function expedition(temple, skills, gear) {
  const max = 4 + Math.floor(skills.Life / 2);
  const s = {
    max,
    hp: max,
    gear,
    skills,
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
export function use(s, what) {
  if (s.result) return;
  if (what === "roll" && !s.roll) {
    s.roll = 1.4;
    s.dash = 0.215;
    s.immune = Math.max(s.immune, 0.325);
    return "roll";
  }
  if (what === "tool" && s.tool === 0) {
    if (s.gear[1] === 0) {
      if (s.hp === s.max) return;
      s.hp = Math.min(s.max, s.hp + 2);
      s.tool = Infinity;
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
  s.cool = 0.39;
  if (s.room === 2 && !s.seals.includes(2)) {
    const n = runes.findIndex((r) => dist(r, s) < 1.76);
    if (n < 0) return "near";
    if (n !== melody[s.played.length]) {
      s.played = [];
      return "wrong";
    }
    s.played.push(n);
    if (s.played.length === 3) seal(s);
    return "bell" + n;
  }
  const e = s.enemies.slice().sort((a, b) => dist(a, s) - dist(b, s))[0];
  const angle = e ? Math.atan2(e.x - s.x, e.z - s.z) : Math.atan2(s.dx, s.dz);
  for (const d of s.gear[0] === 2 ? [-0.236, 0, 0.236] : [0]) {
    s.shots.push({
      x: s.x,
      z: s.z,
      vx: Math.sin(angle + d) * 13,
      vz: Math.cos(angle + d) * 13,
      age: 0,
      arc: s.gear[0] === 1,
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
  const d = dist(s, e);
  const dir = Math.atan2(s.x - e.x, s.z - e.z);
  if (e.boss) {
    e.x = 3.31 * Math.sin(s.clock * 0.86);
    e.z = -1.85 + 1.06 * Math.sin(s.clock * 1.67);
    if (e.cool < 0) {
      const size = e.hp < 9 ? 12 : 8;
      for (let j = 0; j < size; j++) {
        const t = dir + (j * Math.PI * 2) / size;
        s.shots.push({
          x: e.x,
          z: e.z,
          vx: Math.sin(t) * 4.7,
          vz: Math.cos(t) * 4.7,
          age: 0,
          bad: true,
        });
      }
      e.cool = e.hp < 9 ? 1.54 : 2.16;
    }
  } else {
    if (d > 0.88) {
      e.x += Math.sin(dir) * dt * 1.42;
      e.z += Math.cos(dir) * dt * 1.42;
    }
    if (e.cool < 0) {
      s.shots.push({
        x: e.x,
        z: e.z,
        vx: Math.sin(dir) * 3.66,
        vz: Math.cos(dir) * 3.66,
        age: 0,
        bad: true,
      });
      e.cool = 3.36;
    }
  }
  if (d < (e.boss ? 1.47 : 0.91)) hurt(s);
}
export function stepShrine(s, dt, x, z) {
  if (s.result) return;
  s.clock += dt;
  for (const k of ["cool", "roll", "dash", "immune", "tool", "wait"])
    s[k] = Math.max(0, s[k] - dt);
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
  if (s.clock > 0.36) {
    const door = (s.room ? [back] : doors).find((d) => dist(s, d) < 1.11);
    if (door) {
      if (enterRoom(s, door.to)) return "room";
      s.z = -3.45;
      s.goal = null;
      return "locked";
    }
  }
  if (s.room === 1 && !s.seals.includes(1)) {
    // Both pressure tiles must be lit before the tide turns.
    if (s.charge > 0) {
      s.charge = Math.max(0, s.charge - dt);
      if (!s.charge) s.tiles = 0;
    }
    const n = stones.findIndex((p) => dist(s, p) < 1.02);
    if (n >= 0 && !(s.tiles & (1 << n))) {
      s.tiles |= 1 << n;
      if (s.tiles === 3) seal(s);
      else {
        s.charge = 1.6;
        s.last = "tide";
      }
    }
  }
  if (s.shield && dist(s, stones[s.shield - 1]) < 0.98) {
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
      const a = Math.atan2(s.x - orb.x, s.z - orb.z);
      orb.vx = Math.sin(a) * 13;
      orb.vz = Math.cos(a) * 13;
      if (dist(s, orb) < 0.46) orb.used = true;
    }
    orb.x += orb.vx * dt;
    orb.z += orb.vz * dt;
    if (orb.bad) {
      if (dist(orb, s) < 0.53) {
        hurt(s);
        orb.used = true;
      }
    } else
      for (const e of s.enemies) {
        if (!orb.seen.has(e) && dist(e, orb) < (e.boss ? 1.2 : 0.81)) {
          orb.seen.add(e);
          e.hp--;
          e.hit = 0.21;
          if (e.boss && (e.hp === 12 || e.hp === 6)) {
            s.shield = e.hp === 12 ? 1 : 2;
            e.x = 0;
            e.z = -2.5;
            e.cool = 1;
            s.goal = null;
            s.shots = [];
            s.last = "shield";
            break;
          }
          if (!orb.arc) {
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
