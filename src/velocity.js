import * as T from "../assets/three.module.min.js?v=f7cee3c75334";
import {
  bound,
  handling,
  calendar,
  districts,
  activeSpec,
  unlocked,
} from "./paddock.js?v=5be989b87c42";
const wrap = (v, n) => ((v % n) + n) % n;
const routes = new Map();
// The free-drive district is one connected loop. Point-to-point races run on
// stretches of the same roads, so every route starts and ends somewhere you
// can drive to.
export const freeLoop = districts[5];
export const roadTrips = [
  ["Harbour Dash", [0, 1, 2, 3, 4, 5, 6], 18],
  ["Ridge Run", [5, 6, 7, 8, 9, 10, 11], 20],
  ["Summit Descent", [10, 11, 12, 13, 14, 15, 16], 22],
  ["Grand Traverse", [14, 15, 16, 17, 18, 19, 0, 1, 2, 3, 4, 5], 30],
].map(([name, stops, prize], id) => ({ name, stops, prize, id }));
// One event for a stretch of the loop, in a car (Street) or a ship (Orbit).
export function tripEvent(i, ship) {
  const r = roadTrips[i];
  return {
    name: r.name,
    map: 5,
    type: "Point to point",
    laps: 1,
    prize: r.prize,
    id: "trip-" + i,
    trip: i,
    slot: i * 2 + Number(ship),
    ship,
  };
}
export const freeEvent = (ship) => ({
  name: "Free drive",
  map: 5,
  type: "Free drive",
  laps: 1,
  prize: 0,
  id: "free",
  free: true,
  ship,
});
// Open stretches without a barrier on one side, as fractions of the free loop.
// Leaving the road there drops you off the island edge.
const openEdges = [
  [0.205, 0.245, 1],
  [0.47, 0.515, -1],
  [0.775, 0.81, 1],
];
function build(points, ship, closed) {
  const curve = new T.CatmullRomCurve3(
    points.map(
      ([x, y, z], i) =>
        new T.Vector3(x, ship ? y * 1.6 + 21 * Math.sin(i * 1.5) : y, z),
    ),
    closed,
  );
  curve.arcLengthDivisions = Math.max(3600, points.length * 300);
  const length = curve.getLength(),
    n = Math.ceil(length),
    step = length / n,
    up = new T.Vector3(0, 1, 0),
    span = closed ? n : n + 1;
  const index = (i) => (closed ? wrap(i, n) : bound(i, 0, n));
  const axes = Array.from({ length: span }, (_, i) =>
    curve.getTangentAt(Math.min(1, i / n)),
  );
  const path = axes.map((f, i) => {
    const r = f.clone().cross(up).normalize();
    const a = axes[index(i + 8)],
      b = axes[index(i - 8)];
    const k = (a.dot(r) - b.dot(r)) / (16 * step);
    const bank = bound(k * (ship ? 36 : 6), -0.69, 0.69);
    r.applyAxisAngle(f, bank);
    return {
      p: curve.getPointAt(Math.min(1, i / n)),
      f,
      r,
      u: r.clone().cross(f).normalize(),
      k,
    };
  });
  // Beyond the ends of an open route the road carries straight on.
  const at = (d) => {
    if (!closed && (d < 0 || d > length)) {
      const end = path[d < 0 ? 0 : n],
        over = d < 0 ? d : d - length;
      return {
        p: end.p.clone().addScaledVector(end.f, over),
        r: end.r.clone(),
        f: end.f.clone(),
        u: end.u.clone(),
        k: 0,
      };
    }
    const a = (closed ? wrap(d, length) : d) / step,
      i = Math.floor(a) % span,
      j = closed ? (i + 1) % n : Math.min(n, i + 1);
    const mix = (t) => path[i][t].clone().lerp(path[j][t], a - i);
    return { p: mix("p"), r: mix("r"), f: mix("f"), u: mix("u"), k: path[i].k };
  };
  const bend = (d) =>
    closed
      ? path[Math.round(wrap(d, length) / step) % n].k
      : d < 0 || d > length
        ? 0
        : path[Math.round(d / step)].k;
  return { at, bend, length, path, closed };
}
export function circuit(e) {
  const key =
    e.trip !== undefined ? "trip-" + e.slot : e.map + "-" + Number(e.ship);
  if (routes.has(key)) return routes.get(key);
  const theme = districts[e.map];
  const points =
    e.trip !== undefined
      ? roadTrips[e.trip].stops.map((i) => theme.points[i])
      : theme.points;
  const road = build(points, e.ship, e.trip === undefined);
  const { length } = road;
  const padCount = e.map === 5 ? 12 : 8;
  const pads = Array.from({ length: padCount }, (_, i) => ({
    d: ((i + 0.62) * length) / padCount,
    x: [0, -4, 4, 0, 4, -4, -4, 4][i % 8],
  }));
  const edges =
    e.map === 5 && e.trip === undefined
      ? openEdges.map(([a, b, side]) => ({ from: a * length, to: b * length, side }))
      : [];
  // Route starts in the free-drive district, where a race can be called up.
  const starts =
    e.map === 5 && e.trip === undefined
      ? roadTrips.map((r) => ({
          trip: r.id,
          d: road.path.reduce(
            (best, a, i) =>
              a.p.distanceToSquared(trip(r)) <
              road.path[best].p.distanceToSquared(trip(r))
                ? i
                : best,
            0,
          ) *
            (length / road.path.length),
        }))
      : [];
  function trip(r) {
    const [x, y, z] = theme.points[r.stops[0]];
    return new T.Vector3(x, e.ship ? y * 1.6 + 21 * Math.sin(r.stops[0] * 1.5) : y, z);
  }
  const result = {
    ...road,
    theme,
    pads,
    edges,
    starts,
    width: e.ship ? 10 : 8.6,
  };
  routes.set(key, result);
  return result;
}
// Which side of the road is open at distance d (0 when both have barriers).
export function openSide(road, d) {
  if (!road.edges.length) return 0;
  const x = wrap(d, road.length);
  for (const g of road.edges) if (x >= g.from && x <= g.to) return g.side;
  return 0;
}
// Computer drivers. Each has a pace, a style and a little inconsistency.
export const drivers = [
  ["Pepper", "Racer", 0.985],
  ["Cotton", "Defender", 0.97],
  ["Nova", "Attacker", 1],
  ["Mochi", "Steady", 0.955],
  ["Blaze", "Attacker", 0.99],
];
function seeded(seed) {
  let x = seed >>> 0 || 1;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}
// Rival pace for each event, as a share of a reference driver's lap. Street and
// Orbit climb the same ladder so the two divisions feel alike.
const ladder = [0.93, 0.96, 0.98, 0.99, 1];
export function newRun(g, id, live = false, opts = {}) {
  const e =
    opts.event ||
    (typeof id === "number" ? calendar[id] : null);
  if (!e || (e.id === id && !unlocked(g, e))) return;
  const car = opts.car || activeSpec(g, e.ship),
    stats = handling(car, live),
    road = circuit(e);
  const solo =
    ["Time trial", "Drift", "School"].includes(e.type) ||
    e.free ||
    opts.solo;
  const rank = typeof e.id === "number" ? e.id % 5 : e.trip !== undefined ? 2 + (e.trip % 3) : 1;
  const pace =
    opts.pace ??
    ladder[rank] * (e.ship ? (e.trip !== undefined ? 1.06 : 1.025) : 1);
  const rand = seeded(7919 * (String(e.id).length + 3) + rank * 131 + (e.ship ? 17 : 0));
  const base = (e.ship ? 79 : 58) * 1.2 * (opts.base ?? 1);
  const rivals =
    live || solo
      ? (opts.rivals || []).map((r) => ({ ...rivalBase(), ...r }))
      : drivers.map(([name, style, skill], i) => ({
          ...rivalBase(),
          name,
          style,
          skill,
          distance: 5.7 + Math.floor(i / 2) * 6.5,
          lane: i % 2 ? -3.2 : 3.2,
          top: base * pace * (0.86 + i * 0.026),
          id: ((car.id + 1 + i) % (e.ship ? 5 : 6)) + (e.ship ? 6 : 0),
        }));
  function rivalBase() {
    return {
      name: "Pace sheep",
      style: "Steady",
      skill: 0.97,
      distance: 12,
      lane: 0,
      speed: 0,
      turn: 0,
      top: base * pace,
      grip: 1,
      damage: 0,
      draft: 0,
      slip: 0,
      push: 0,
      mistake: 0,
      offset: 0,
      id: e.ship ? 6 : 0,
    };
  }
  return {
    e,
    road,
    car,
    stats,
    rivals,
    live,
    ranked: live,
    rand,
    corner: opts.corner,
    lesson: opts.lesson || null,
    still: !!opts.still,
    start: opts.start || 0,
    finishAt: e.free ? Infinity : road.length * e.laps,
    time: 0,
    distance: opts.start || 0,
    speed: opts.speed || 0,
    lane: 0,
    lateral: 0,
    turn: 0,
    delay: opts.delay ?? 3,
    charge: 0.8,
    damage: 0,
    boost: false,
    drift: 0,
    chain: 0,
    slip: 0,
    score: 0,
    lap: 1,
    splits: [],
    cool: 0,
    burst: 0,
    spool: 0,
    alt: e.ship ? 1.4 : 0,
    altAim: e.ship ? 1.4 : 0,
    bank: 0,
    draft: 0,
    traction: 1,
    load: 0,
    wheelspin: 0,
    contacts: 0,
    pads: 0,
    bestDrift: 0,
    topSpeed: 0,
    zeroTo100: 0,
    brakeTest: 0,
    braking: null,
    draftTime: 0,
    bankTime: 0,
    place: rivals.length + 1,
    finished: false,
    call: "",
    notice: 0,
    paid: false,
    gear: 1,
    launch: false,
    fall: null,
    falls: 0,
    trace: [],
    sample: 0,
  };
}
function notice(s, msg) {
  s.notice = 1.05;
  s.call = msg;
}
export function stepRun(s, dt, input) {
  if (s.finished) return;
  // Small steps keep lane contacts, finish timing and recharge independent of refresh rate.
  const n = Math.max(1, Math.ceil(dt * 120));
  for (let i = 0; i < n && !s.finished; i++) step(s, dt / n, input);
}
// Lateral grip that steering can use before the tyres (or the ship's field) give up.
const latCap = (ship) => (ship ? 14 : 11);
function record(s, h) {
  // Five samples a second rebuild a ghost or a replay.
  s.sample -= h;
  if (s.sample > 0) return;
  s.sample = 0.2;
  s.trace.push([
    Math.round(s.time * 100),
    Math.round(s.distance * 10),
    Math.round(s.lane * 100),
    Math.round(s.speed * 10),
    Math.round(s.turn * 100),
    s.boost || s.burst ? 1 : 0,
    Math.round((s.alt + (s.fall ? s.fall.y : 0)) * 100),
    ...s.rivals.flatMap((r) => [Math.round(r.distance * 10), Math.round(r.lane * 100)]),
  ]);
  if (s.trace.length > 9000) s.trace.splice(0, 1);
}
// Off an open island edge: momentum carries you out, a backflip with a bank,
// then twin rockets lift you back onto the road. Reduced motion skips the spin.
function startFall(s) {
  const side = Math.sign(s.lane);
  s.fall = {
    t: 0,
    side,
    y: 0,
    vy: 1.6 + s.speed * 0.02,
    out: Math.max(3, Math.abs(s.lateral)) * side,
    flip: 0,
    roll: 0,
    rockets: false,
    sparks: 0,
    speed: s.speed,
  };
  s.falls++;
  s.drift = s.chain = s.burst = 0;
  s.boost = false;
  notice(s, "Off the edge!");
}
function fallStep(s, h) {
  const f = s.fall,
    limit = s.road.width - 1.04;
  f.t += h;
  s.time += h;
  s.distance += s.speed * h;
  if (s.distance >= s.road.length * s.lap && s.road.closed) s.lap++;
  s.speed = Math.max(f.speed * 0.72, s.speed - h * 3);
  if (!f.rockets) {
    // Free fall: the car keeps its forward and sideways momentum.
    f.vy -= 9.8 * h;
    s.lane += f.out * h;
    f.out *= 1 - h * 0.6;
    if (f.t > 1.25) {
      f.rockets = true;
      f.sparks = 0.5;
      notice(s, "Twin rockets!");
    }
  } else {
    // The rockets steer back over the road and climb to it.
    const home = f.side * (limit - 2.4);
    s.lane += (home - s.lane) * (1 - Math.exp(-h * 2.6));
    f.vy += (16 - f.vy * 1.4 + (f.y < -2 ? 6 : 0)) * h;
    f.sparks = Math.max(0, f.sparks - h);
  }
  f.y = Math.min(f.rockets && f.t > 1.9 ? 0 : 4, f.y + f.vy * h);
  if (!s.still) {
    // One full backflip with a bank, finished before the rockets light.
    const k = bound((f.t - 0.15) / 1, 0, 1);
    f.flip = -2 * Math.PI * (k * k * (3 - 2 * k));
    f.roll = f.side * 0.55 * Math.sin(Math.PI * k);
  }
  s.turn *= 1 - h * 3;
  s.lateral = 0;
  if (f.rockets && f.t > 1.9 && f.y >= 0 && Math.abs(s.lane) < limit - 0.6) {
    s.fall = null;
    s.lane = bound(s.lane, -limit + 0.6, limit - 0.6);
    s.burst = 0.5;
    notice(s, "Back on the road");
  }
  record(s, h);
}
function step(s, h, input) {
  const { e, road, stats: v } = s;
  if (s.fall) return fallStep(s, h);
  if (s.delay > 0) {
    if (input.boost && !s.held && s.delay < 0.5) s.launch = true;
    s.held = input.boost;
    s.delay = Math.max(0, s.delay - h);
    if (!s.delay && s.launch) {
      s.speed = Math.max(s.speed, 13);
      s.burst = 0.84;
      notice(s, "Perfect launch");
    }
    return;
  }
  const orbit = e.ship,
    rate = orbit ? 1.36 : 1;
  s.cool = Math.max(0, s.cool - h);
  s.notice = Math.max(0, s.notice - h);
  s.burst = Math.max(0, s.burst - h);
  s.scrape = Math.max(0, (s.scrape || 0) - h);
  const near = road.bend(s.distance + 6),
    turn = bound(input.turn || 0, -1, 1);
  const bend = bound(near * 47, -1, 1);
  const throttle = input.gas && !input.brake;
  // Ships carry more inertia: the nose follows the stick more slowly.
  s.turn += (turn - s.turn) * (1 - Math.exp(-h * (orbit ? 4.8 : 7) * v.response));
  const sliding = input.drift && s.speed > 15 && Math.abs(s.turn) > 0.22;
  // Slipstream: strongest close behind and straight in line, gone past 26 m.
  let draft = 0;
  for (const r of s.rivals) {
    const gap = r.distance - s.distance,
      side = Math.abs(r.lane - s.lane);
    if (gap > 2.5 && gap < 26 && side < 2.4)
      draft = Math.max(draft, (1 - (gap - 2.5) / 23.5) * (1 - side / 2.4));
  }
  s.draft = Math.round(draft * 100) / 100;
  if (orbit) {
    // Altitude: climb for less drag, dive for grip. Boost lifts the nose.
    s.altAim = bound(s.altAim + (input.lift || 0) * h * 1.8, 0.5, 3.2);
    const aim = Math.min(3.4, s.altAim + (s.boost ? 0.45 : 0));
    s.alt += (aim - s.alt) * (1 - Math.exp(-h * 2.4));
    // The bank lags the stick; a bank set early holds a bend best.
    s.bank += (s.turn * 0.9 - s.bank) * (1 - Math.exp(-h * 2.6));
  }
  const altK = orbit ? (s.alt - 0.5) / 2.7 : 0;
  if (!input.boost || s.charge > 0.22) s.empty = false;
  s.boost = !!(input.boost && s.charge > 0 && !s.empty && throttle);
  // Ion boost spools up; a car's nitro hits at once.
  s.spool = s.boost
    ? Math.min(1, s.spool + h / (orbit ? 0.55 : 0.12))
    : Math.max(0, s.spool - h * 2.5);
  if (s.boost) {
    s.charge = Math.max(0, s.charge - h / v.tank);
    if (!s.charge) s.empty = true;
  } else
    s.charge = Math.min(
      1,
      s.charge +
        h * (0.029 + 0.1 * draft + (sliding ? 0.08 : 0)) * v.charge,
    );
  const surge = Math.max(s.boost ? s.spool : 0, s.burst ? 1 : 0);
  const vmax =
    (v.top / 3.6) *
    (1 + (v.boost - 1) * surge) *
    (1 - s.damage * 0.0012) *
    (1 + 0.05 * draft) *
    (orbit ? 0.985 + 0.05 * altK : 1);
  const banked = orbit
    ? 0.22 * Math.max(0, s.bank * Math.sign(near)) * Math.min(1, Math.abs(bend) * 2)
    : 0;
  const grip =
    v.grip *
    (1 - s.damage * 0.0016) *
    (orbit ? 1.1 - 0.26 * altK + banked : 1);
  let force = throttle
    ? v.accel * (1 - 0.39 * (s.speed / vmax) ** 2) * (1 + 0.63 * surge)
    : input.brake
      ? -v.brake
      : -4;
  // Wheelspin off the line: too much power for the tyres at low speed.
  let spin = 1;
  if (!orbit && throttle && s.speed < 16)
    spin = Math.min(1, (grip * 10.4 + s.speed * 0.6) / force);
  force *= spin;
  s.wheelspin = Math.round((1 - spin) * 100) / 100;
  const pressure =
    ((s.speed / rate) ** 2 * near * 0.155) / (grip * (sliding ? 1.41 : 1));
  // Traction circle: braking or driving hard in a bend leaves less for turning.
  const use = Math.hypot(
    (0.6 * Math.abs(force)) / (Math.max(v.accel, v.brake) * 1.15),
    Math.abs(pressure) / latCap(orbit),
  );
  const over = Math.max(0, use - 1);
  s.load = Math.round(use * 100) / 100;
  s.traction = Math.round(bound(1 - over, 0, 1) * 100) / 100;
  // Drift angle builds while sliding and settles when you straighten up.
  s.slip +=
    ((sliding ? s.turn * 0.62 * v.slide : 0) - s.slip) *
    (1 - Math.exp(-h * (sliding ? 2.6 : 5)));
  const scrub =
    over * 7 + (sliding ? 5 + 6 * Math.max(0, Math.abs(s.slip) - 0.55) : 0);
  s.speed = bound(
    s.speed + h * (force - scrub - Math.abs(s.turn) * 1.35),
    0,
    Math.max(vmax, s.speed - h * 14),
  );
  s.topSpeed = Math.max(s.topSpeed, s.speed);
  // Telemetry: 0 to 100 km/h, braking from 100 to rest, time in the slipstream
  // and time spent banked into a bend.
  if (!s.zeroTo100 && s.speed >= 100 / 3.6) s.zeroTo100 = s.time;
  if (input.brake && !throttle) {
    if (!s.braking && s.speed >= 100 / 3.6) s.braking = { from: s.distance };
    if (s.braking && s.speed < 0.5) {
      const m = s.distance - s.braking.from;
      s.brakeTest = s.brakeTest ? Math.min(s.brakeTest, m) : m;
      s.braking = null;
    }
  } else s.braking = null;
  if (draft > 0.3) s.draftTime += h;
  if (banked > 0.08) s.bankTime += h;
  s.gear = Math.min(6, 1 + Math.floor((6 * s.speed) / (v.top / 3.6)));
  const response =
    latCap(orbit) *
    grip *
    Math.min(1, s.speed / 19) *
    (sliding ? v.slide * 1.15 : 1) *
    (input.brake ? 1 - v.bias * 0.037 : 1) /
    (1 + over * 1.5);
  s.lateral +=
    (s.turn * response - pressure - s.lateral) *
    (1 - Math.exp(-h * (sliding ? 3.5 : orbit ? 3.6 : 6.7) * v.response));
  s.lane += s.lateral * h;
  if (sliding) {
    s.chain += h;
    // A held angle between about 25 and 35 degrees scores best.
    const angle = 0.75 + 0.6 * Math.min(1, Math.abs(s.slip) / 0.45);
    s.drift +=
      h *
      s.speed *
      (1 + Math.abs(bend) * 3) *
      Math.min(3, 1 + s.chain * 0.42) *
      v.slide *
      angle;
  } else if (s.chain) {
    if (s.chain > 0.24) {
      const points = Math.round(s.drift);
      s.score += points;
      s.bestDrift = Math.max(s.bestDrift, points);
      notice(s, (orbit ? "Air slide" : "Drift") + "  +" + points);
      if (s.chain > 1) s.burst = 0.27;
    }
    s.drift = s.chain = 0;
  }
  const limit = road.width - (orbit ? 1.39 : 1.04);
  function contact(speedLoss, damage) {
    if (!s.cool) {
      s.speed *= speedLoss;
      s.damage = Math.min(100, s.damage + damage);
      s.drift = s.chain = s.burst = 0;
      s.cool = 0.66;
      s.contacts++;
      notice(s, "Contact  −" + damage + "%");
    }
  }
  if (Math.abs(s.lane) > limit) {
    const side = Math.sign(s.lane);
    if (openSide(road, s.distance) === side && !orbit) return startFall(s);
    // Glancing blows cost little; hitting the wall square on costs a lot.
    const impact = Math.abs(s.lateral);
    // Riding the wall scrapes speed away every moment it lasts.
    s.speed = Math.max(0, s.speed - h * (6 + 0.25 * s.speed));
    s.scrape = 0.15;
    s.lane = side * (limit - 0.08);
    s.lateral = -side * Math.max(2.5, impact * 0.45);
    if (s.speed > 8)
      contact(
        1 - Math.min(0.3, 0.05 + impact * 0.022),
        Math.round(Math.min(12, 2 + impact * 0.8)),
      );
  }
  rivalsStep(s, h, orbit, rate);
  const advance =
    h *
    s.speed *
    (1 + bound(near * s.lane, -0.09, 0.09)) *
    (sliding ? 0.96 : 1);
  const before = s.distance,
    total = s.finishAt;
  s.distance = Math.min(total, s.distance + advance);
  s.time +=
    s.distance === total
      ? (h * (total - before)) / Math.max(0.000001, advance)
      : h;
  for (const p of road.pads) {
    const lapStart = road.closed
      ? Math.floor(before / road.length) * road.length
      : 0;
    const gate = p.d + lapStart;
    if (before < gate && s.distance >= gate && Math.abs(s.lane - p.x) < 2.05) {
      s.charge = Math.min(1, s.charge + 0.23);
      s.burst = 0.63;
      s.damage = Math.max(0, s.damage - 4);
      s.pads++;
      notice(s, "Flux pad  +23%");
    }
  }
  s.place = 1 + s.rivals.filter((r) => r.distance > s.distance).length;
  record(s, h);
  if (e.free) {
    if (s.distance >= road.length * s.lap) {
      s.splits.push(s.time);
      s.lap++;
      notice(s, "Loop " + (s.lap - 1) + " · " + (s.time - (s.splits.at(-2) || 0)).toFixed(1) + "s");
    }
    return;
  }
  if (s.distance >= Math.min(total, road.length * s.lap)) {
    s.splits.push(s.time);
    if (s.distance >= total) {
      s.finished = true;
      if (s.chain > 0.24) s.score += Math.round(s.drift);
    } else {
      s.lap++;
      notice(s, "Lap " + s.lap + " / " + e.laps);
    }
  }
}
// Rivals read the road ahead: they brake to a corner speed their grip allows,
// take the inside line, pull out of the slipstream to pass, defend, and now and
// then run a little wide.
function rivalsStep(s, h, orbit, rate) {
  const { road } = s,
    cap = latCap(orbit) * (s.corner ?? 1.15);
  const cars = s.rivals;
  for (const [i, r] of cars.entries()) {
    const look = Math.max(18, r.speed * 1.25);
    const k = Math.max(
      Math.abs(road.bend(r.distance + look * 0.5)),
      Math.abs(road.bend(r.distance + look)),
    );
    const corner =
      rate * Math.sqrt((cap * r.grip * r.skill) / (0.155 * Math.max(1e-4, k)));
    let draft = 0;
    for (const o of [s, ...cars]) {
      if (o === r) continue;
      const gap = o.distance - r.distance;
      if (gap > 2.5 && gap < 26 && Math.abs(o.lane - r.lane) < 2.4)
        draft = Math.max(draft, 1 - (gap - 2.5) / 23.5);
    }
    r.draft = draft;
    const behind = s.distance - r.distance;
    // A light hand on the field: nobody runs away or drops out of sight.
    const band = behind > 140 ? 1.04 : behind < -160 ? 0.97 : 1;
    r.mistake = Math.max(0, r.mistake - h);
    if (!r.mistake && s.rand() < h * (1.05 - r.skill) * 0.5) r.mistake = 0.7;
    const target =
      Math.min(
        r.top * (1 + 0.05 * draft) * (1 - r.damage * 0.0012) * band,
        corner,
      ) *
        (r.mistake ? 0.88 : 1) +
      Math.sin(s.time * 0.83 + i * 2) * 1.2;
    r.speed += bound(
      target - r.speed,
      -(orbit ? 30 : 24) * h,
      rate * (8 + i * 0.54) * h,
    );
    r.distance += r.speed * h;
    // Racing line: inside of the coming bend, held a little wide when the bend is gentle.
    const ahead = road.bend(r.distance + look * 0.6);
    let line = bound(ahead * 120, -3.4, 3.4);
    // Pass: a slower car ahead in our lane makes us pick the side with room.
    let blocked = null;
    for (const o of [s, ...cars]) {
      if (o === r) continue;
      const gap = o.distance - r.distance;
      if (gap > 0 && gap < 12 && Math.abs(o.lane - r.lane) < 2.3 && o.speed < r.speed + 1)
        blocked = o;
    }
    if (blocked) {
      const room = blocked.lane > 0 ? -1 : 1;
      r.offset += (room * 3 - r.offset) * h * (r.style === "Attacker" ? 2.4 : 1.5);
    } else r.offset *= 1 - h * 0.8;
    // Defenders cover the inside when you close in behind them.
    if (r.style === "Defender" && behind < 0 && behind > -14)
      line += bound(s.lane - r.lane, -1.2, 1.2) * 0.6;
    if (r.mistake) line *= -0.5;
    // Off the line everyone holds their grid lane for the first seconds.
    r.home ??= r.lane;
    const settle = Math.min(1, s.time / 4);
    let steer = bound(r.home * (1 - settle) + (line + r.offset) * settle, -5.4, 5.4);
    // Never steer into a car that is alongside.
    for (const o of [s, ...cars]) {
      if (o === r || Math.abs(o.distance - r.distance) > 5) continue;
      const side = o.lane - r.lane;
      if (Math.abs(side) < 3 && Math.sign(steer - r.lane) === Math.sign(side))
        steer = r.lane - Math.sign(side) * 0.3;
    }
    r.turn = bound(steer - r.lane, -0.4, 0.4);
    r.lane += (steer - r.lane) * h * 1.94 + r.push * h;
    r.push *= 1 - h * 4;
    const gap = r.distance - s.distance;
    // Contact shares momentum: the car behind loses speed, the car ahead gains a little.
    if (
      Math.abs(gap) < 4.35 &&
      Math.abs(r.lane - s.lane) < (orbit ? 2.45 : 1.94)
    ) {
      const side = s.lane > r.lane ? 1 : -1;
      s.lateral = side * 5;
      r.push = -side * 2.4;
      const closing = gap > 0 ? s.speed - r.speed : r.speed - s.speed;
      if (closing > 2 && !s.cool) {
        const share = Math.min(closing, 9) * 0.35;
        if (gap > 0) {
          s.speed -= share;
          r.speed += share * 0.6;
        } else {
          r.speed -= share;
          s.speed += share * 0.6;
        }
        const dmg = Math.round(Math.min(8, 1 + closing * 0.5));
        r.damage = Math.min(60, r.damage + dmg);
        if (gap > 0) {
          s.damage = Math.min(100, s.damage + dmg);
          s.contacts++;
          s.drift = s.chain = s.burst = 0;
          notice(s, "Contact  −" + dmg + "%");
        } else notice(s, "Bump!");
        s.cool = 0.66;
      }
    }
  }
  // Rivals keep their own space from each other.
  for (let i = 0; i < cars.length; i++)
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i],
        b = cars[j];
      if (Math.abs(a.distance - b.distance) < 4 && Math.abs(a.lane - b.lane) < 1.9) {
        const side = a.lane > b.lane ? 1 : -1;
        a.lane += side * h * 2;
        b.lane -= side * h * 2;
      }
    }
  const limit = road.width - (orbit ? 1.39 : 1.04);
  for (const r of cars) r.lane = bound(r.lane, -limit, limit);
}
export function settleRace(g, s) {
  if (!s.finished || s.paid || s.distance < s.finishAt) return;
  s.paid = true;
  const { e, place, time, score } = s,
    r =
      e.trip !== undefined
        ? g.routes[e.slot]
        : g.records[e.id];
  const grade =
    e.type === "Drift"
      ? score / e.goal
      : e.type === "Time trial"
        ? e.goal / time
        : 0;
  const medal =
    e.goal && e.type !== "Point to point"
      ? grade >= 1
        ? 3
        : grade >= 0.77
          ? 2
          : 1
      : place === 1
        ? 3
        : place <= 3
          ? 2
          : 1;
  const ms = Math.round(time * 1000);
  const pb = e.type === "Drift" ? score > r.points : !r.ms || ms < r.ms;
  // A live heat is a separate, friendly competition. Only solo heats advance the cups.
  const credits = s.live
    ? Math.round(e.prize * 0.6)
    : Math.round(e.prize * (0.25 + 0.25 * medal)) +
      Math.max(0, medal - r.medal) * 4;
  if (!s.live) {
    r.runs++;
    r.medal = Math.max(r.medal, medal);
    r.points = Math.max(r.points, score);
    r.ms = r.ms ? Math.min(r.ms, ms) : ms;
  }
  return {
    credits,
    medal: s.live ? 0 : medal,
    pb: pb && !s.live,
    xp: 8 + (s.live ? 2 : medal * 4),
  };
}
