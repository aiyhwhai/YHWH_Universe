import { tracks } from "./galaxy.js?v=d8a9d0622d9e";
import {
  gifts,
  effects,
  collect,
  tickCandy,
} from "./candy-race.js?v=359421ba2426";
// The mesh, handling, minimap and AI all sample the same arc-length course.
import { T } from "./models.js?v=0f7d92e42103";
import { clamp, ease } from "./motion.js?v=621b9916d678";
const original = [
  [0, 20, 90],
  [0, 20, 32],
  [30, 26, -18],
  [95, 32, -60],
  [113, 37, -120],
  [66, 39, -162],
  [0, 30, -142],
  [-62, 14, -160],
  [-108, 4, -117],
  [-86, 2, -65],
  [-29, 3, -27],
  [40, 4, 0],
  [90, 8, 50],
  [100, 14, 109],
  [140, 28, 165],
  [110, 38, 218],
  [46, 38, 232],
  [-16, 22, 207],
  [-62, 21, 205],
  [-108, 30, 162],
  [-88, 36, 117],
  [-45, 32, 134],
  [-11, 25, 136],
];
export const width = 8.5;
export const laps = 2;
const maps = new Map();
export function raceCourse(id = 0) {
  if (maps.has(id)) return maps.get(id);
  const spec = tracks[id];
  const curve = new T.CatmullRomCurve3(
    (spec.knots || original).map((p) => new T.Vector3(...p)),
    true,
  );
  curve.arcLengthDivisions = 3600;
  const length = curve.getLength();
  const n = Math.max(1024, Math.ceil(length / 1.4)),
    step = length / n;
  const wrap = (i, size) => ((i % size) + size) % size;
  const tangents = Array.from({ length: n }, (_, i) =>
    curve.getTangentAt(i / n),
  );
  const up = new T.Vector3(0, 1, 0);
  const path = tangents.map((f, i) => {
    const p = curve.getPointAt(i / n);
    const right = f.clone().cross(up).normalize();
    const change = tangents[wrap(i + 14, n)]
      .clone()
      .sub(tangents[wrap(i - 14, n)]);
    const bend = clamp((change.dot(right) / (28 * step)) * 37, -1, 1);
    const bank = bend * spec.bank;
    right.applyAxisAngle(f, bank);
    return { p, right, up: right.clone().cross(f), f, bend, bank };
  });
  function frameAt(d) {
    const u = wrap(d, length) / step,
      i = Math.floor(u) % n,
      a = path[i],
      b = path[(i + 1) % n];
    const blend = (k) => a[k].clone().lerp(b[k], u - i);
    return {
      p: blend("p"),
      right: blend("right"),
      up: blend("up"),
      f: blend("f"),
      bend: a.bend,
      bank: a.bank,
    };
  }
  const bendAt = (d) => path[Math.round(wrap(d, length) / step) % n].bend;

  const sector = (d) =>
    spec.sections[Math.floor((wrap(d, length) * 3) / length)];
  const pattern = [
    [42, 0, "pad"],
    [122, 4.6, "pad"],
    [201, -4, "cell"],
    [251, 1.9, "pad"],
    [310, 0, "ramp"],
    [420, -3.9, "pad"],
    [507, 4, "cell"],
    [566, 1.2, "pad"],
    [651, -4.3, "pad"],
    [736, 4, "pad"],
    [813, 1, "ramp"],
    [915, -4, "cell"],
    [977, 2.7, "pad"],
    [1060, -1.7, "pad"],
    [1130, 4.5, "cell"],
    [1188, -4.1, "pad"],
    [1286, 1, "pad"],
    [1364, 4.1, "cell"],
  ];

  const scatter = (list) =>
    list.map(([d, x, ...type], i) => [
      id ? length * (d / 1430 + 0.006 * Math.sin(i * 1.72 + id)) : d,
      id && (i + id) % 3 === 1 ? -x : x,
      ...type,
    ]);
  const course = {
    id,
    spec,
    length,
    path,
    bendAt,
    frameAt,
    sector,
    items: scatter(pattern),
    gifts: scatter(gifts),
  };
  maps.set(id, course);
  return course;
}
export const { length, path, bendAt, frameAt, sector, items } = raceCourse();
export const lapNumber = (r) =>
  Math.min(laps, 1 + Math.floor(r.distance / (r.course?.length || length)));
export const teams = [
  "party",
  "lab",
  "astro",
  "sunny",
  "club",
  "crazy",
  "coat",
  "god",
];
export function startRace(skills, pilot = "god", stage = 0, venue = 0) {
  const course = raceCourse(venue);
  const rivals = teams
    .filter((key) => key !== pilot)
    .slice(0, 4)
    .map((key, i) => ({
      ...effects(),
      key,
      course,
      distance: [5, 5, 12, 12][i],
      lane: [-4.1, 4.1, -2.5, 2.5][i],
      speed: 0,
      turn: 0,
      cruise: [55.6, 50.2, 58, 53][i],
      burst: 0,
      air: 0,
    }));
  return {
    ...effects(),
    rivals,
    course,
    venue,
    stage,
    treats: [],
    item: "Taffy",
    skills,
    distance: 0,
    life: skills.Life,
    energy: 1,
    speed: 0,
    lane: 0,
    lateral: 0,
    turn: 0,
    braking: false,
    place: 5,
    delay: 3,
    time: 0,
    splits: [],
    cool: 0,
    boost: 0,
    carve: 0,
    hit: 0,
    pads: 0,
    air: 0,
    roll: 0,
    rolls: 0,
    flash: "",
    flashTime: 0,
    draft: false,
    launchHeld: false,
    chargedStart: false,
    slip: 0,
    wakeReady: 0,
  };
}
function opponents(r, dt) {
  const { length, bendAt, items } = r.course;
  r.draft = false;
  for (const [i, o] of r.rivals.entries()) {
    if (o.finish !== undefined) continue;
    const bend = bendAt(o.distance + 15);
    let ideal = clamp(
      bend * 3.1 +
        Math.sin(o.distance * 0.026 + i * 2.7) * 3.1 +
        (i % 2 ? 1 : -1) * 1.5,
      -5.75,
      5.75,
    );
    // Leave a passing lane when a slower rider blocks the preferred line.
    for (const other of [...r.rivals, r]) {
      if (other === o) continue;
      const gap = other.distance - o.distance,
        span = o.lane - other.lane;
      if (gap < -3 || gap > 8 || Math.abs(span) >= 3.4) continue;
      const side =
        Math.abs(other.lane) > 4.4
          ? -Math.sign(other.lane)
          : Math.sign(span) || (i % 2 ? 1 : -1);
      ideal = clamp(other.lane + side * 3.54, -6.45, 6.45);
    }
    o.turn = ease(o.turn, clamp((ideal - o.lane) * 0.4, -1, 1), 6, dt);
    o.lane = clamp(o.lane + o.turn * 10 * dt, -6.8, 6.8);
    o.burst = Math.max(0, o.burst - dt);
    o.air = Math.max(0, o.air - dt);
    o.speed = ease(
      o.speed,
      o.cruise * (r.stage ? 1.18 : 1) * (o.sticky ? 0.69 : 1) -
        6 * Math.abs(bend) +
        (o.burst ? 15 : 0) +
        1.4 * Math.sin(i + r.time),
      2.8,
      dt,
    );
    const old = o.distance;
    o.distance += o.speed * dt;
    collect(r, o, old, length, i + 1);
    if (o.distance >= length * laps) {
      o.finish = r.time - (o.distance - length * laps) / o.speed;
      o.distance = length * laps;
      continue;
    }
    const d = old % length;
    for (const [at, x, type] of items) {
      if (at > d && at <= d + o.distance - old && Math.abs(o.lane - x) < 2.35) {
        if (type === "pad") {
          o.burst = 1.02;
          o.stars++;
        }
        if (type === "ramp") o.air = 1;
      }
    }
    const gap = o.distance - r.distance;
    if (gap > 2 && gap < 19 && Math.abs(r.lane - o.lane) < 1.9) r.draft = true;
  }
}
function announce(r, text, duration = 0.86) {
  r.flash = text;
  r.flashTime = duration;
}
export function raceStep(r, dt, axis, boost, brake) {
  const { length, bendAt, items } = r.course;
  if (r.delay > 0) {
    // A clean tap on the last beat delivers a burst without draining energy.
    if (boost && !r.launchHeld && r.delay <= 0.48 && !brake)
      r.chargedStart = true;
    if (brake) r.chargedStart = false;
    r.launchHeld = !!boost;
    const before = Math.ceil(r.delay);
    r.delay = Math.max(0, r.delay - dt);
    if (!r.delay) {
      if (r.chargedStart) {
        r.speed = 18;
        r.boost = 1.09;
        r.cool = 1.36;
        announce(r, "Perfect launch", 1.08);
      } else announce(r, "GO!", 0.68);
      return "go";
    }
    if (Math.ceil(r.delay) < before) return "tick";
    return;
  }
  r.time += dt;
  for (const k of ["cool", "boost", "hit", "flashTime"])
    r[k] = Math.max(0, r[k] - dt);
  const following = r.draft;
  opponents(r, dt);
  r.slip =
    r.draft && !r.hit
      ? Math.min(1, r.slip + dt * 1.36)
      : Math.max(0, r.slip - dt * 0.56);
  if (following && !r.draft && r.slip >= 0.75 && !r.hit) r.wakeReady = 0.69;
  r.wakeReady = Math.max(0, r.wakeReady - dt);
  if (r.hit || brake) {
    r.slip = 0;
    r.wakeReady = 0;
  }
  if (r.wakeReady && Math.abs(axis) > 0.32 && !r.sticky) {
    r.boost = Math.max(0.56, r.boost);
    r.slip = 0;
    r.wakeReady = 0;
    announce(r, "Slingshot");
  }
  tickCandy(r, dt);
  let event;
  if (boost && r.energy >= 0.42 && !r.cool && !r.hit && !brake) {
    r.boost = 1.35;
    r.cool = 1.78;
    r.energy -= 0.42;
    event = "boost";
    announce(r, "Overdrive");
  }
  r.energy = clamp(
    r.energy + dt * (0.018 + r.skills.Boost * 0.003 + (r.draft ? 0.13 : 0)),
    0,
    1,
  );
  const bend = bendAt(r.distance),
    bracing = brake && Math.abs(axis) > 0.1;
  // Bank speed only while air-braking into a real corner. A scrape drains it.
  if (
    r.braking &&
    !brake &&
    r.carve >= 0.24 &&
    !r.hit &&
    !r.boost &&
    !r.sticky
  ) {
    r.boost = 0.27 + r.carve * 0.63;
    event = "boost";
    announce(r, "Exit boost");
  }
  const banking =
    bracing &&
    Math.abs(bend) > 0.18 &&
    Math.sign(axis) === Math.sign(bend) &&
    !r.hit &&
    r.speed > 32 &&
    !r.air;
  r.carve = banking
    ? Math.min(0.83, r.carve + dt)
    : brake
      ? Math.max(0, r.carve - dt * 1.6)
      : 0;
  r.braking = brake;
  r.turn = ease(r.turn, axis, brake ? 14 : 7.7, dt);
  // Centrifugal drift grows with speed squared. Air brakes tighten the line.
  const drift =
    bend * (r.speed / (r.stage ? 56 : 51)) ** 2 * (brake ? 0.19 : 1);
  const side = r.turn * (bracing ? 21 : 15) - drift * 8.6;
  r.lateral = ease(r.lateral, side, brake ? 13 : 6.4, dt);
  r.lane += r.lateral * dt;
  if (Math.abs(r.lane) > width - 1.08) {
    r.carve = 0;
    const wall = Math.sign(r.lane);
    r.lane = wall * (width - 1.09);
    if (!r.hit && r.speed > 26) {
      if (r.guard) r.guard = 0;
      else r.life--;
      r.hit = 1.2;
      r.speed *= 0.65;
      r.boost = 0;
      event = "wall";
      announce(r, "Shield hit");
    }
    r.lateral = -wall * 8.4;
  }
  const thrust =
    48.2 + r.skills.Speed * 0.59 + (r.boost ? 24 : 0) + (r.draft ? 3.5 : 0);
  const target = brake
    ? bracing
      ? 37
      : 27
    : thrust * (r.stage ? 1.18 : 1) * (r.sticky ? 0.67 : 1) -
      3 * Math.abs(bend);
  r.speed = ease(r.speed, target, brake ? 4.8 : r.boost ? 4.2 : 2.55, dt);
  const old = r.distance;
  // On the inside of a bend the same travel covers more of the lap.
  r.distance += r.speed * dt * (1 + 0.012 * bend * r.lane);
  collect(r, r, old, length, 0);
  if (r.air > 0) {
    r.air = Math.max(0, r.air - dt);
    if (r.air > 0.6 && !r.roll && Math.abs(axis) > 0.45)
      r.roll = Math.sign(axis);
    if (!r.air && r.roll) {
      r.rolls++;
      r.roll = 0;
      r.boost = 1.2;
      event = "roll";
      announce(r, "Roll boost");
    }
  }
  const d = old % length;
  for (const [at, x, type] of items) {
    if (at <= d || at > d + (r.distance - old) || Math.abs(r.lane - x) > 2.35)
      continue;
    event = type;
    if (type === "pad") {
      r.boost = Math.max(1.05, r.boost);
      r.energy = Math.min(1, r.energy + 0.16);
      r.pads++;
      r.stars = Math.min(3, r.stars + 1);
      announce(r, "Speed pad");
    } else if (type === "cell") {
      r.energy = Math.min(1, r.energy + 0.42);
      const hurt = r.life < r.skills.Life;
      if (hurt) r.life++;
      announce(r, hurt ? "Shield +1" : "Charged");
    } else {
      r.air = 1;
      announce(r, "Steer to roll", 0.65);
    }
  }
  r.place =
    1 +
    r.rivals.filter((o) => o.distance > r.distance || o.finish !== undefined)
      .length;
  const line = (r.splits.length + 1) * length;
  if (r.distance >= line) {
    const crossing = r.time - ((r.distance - line) / (r.distance - old)) * dt;
    r.splits.push(crossing);
    if (r.splits.length === laps) {
      r.time = crossing;
      r.place = 1 + r.rivals.filter((o) => o.finish < crossing).length;
      return "finish";
    }
    announce(r, "Final lap", 1.45);
    event = "lap";
  }
  if (r.life <= 0) return "finish";
  return event;
}
