import * as T from "../assets/three.module.min.js?v=f7cee3c75334";
import {
  bound,
  handling,
  calendar,
  districts,
  activeSpec,
  unlocked,
} from "./paddock.js?v=8331fb8f8b4e";
const wrap = (v, n) => ((v % n) + n) % n;
const routes = new Map();
export function circuit(e) {
  const key = e.map + 5 * Number(e.ship);
  if (routes.has(key)) return routes.get(key);
  const theme = districts[e.map];
  const curve = new T.CatmullRomCurve3(
    theme.points.map(
      ([x, y, z], i) =>
        new T.Vector3(x, e.ship ? y * 1.6 + 21 * Math.sin(i * 1.5) : y, z),
    ),
    true,
  );
  curve.arcLengthDivisions = 3600;
  const length = curve.getLength(),
    n = Math.ceil(length),
    step = length / n,
    up = new T.Vector3(0, 1, 0);
  const axes = Array.from({ length: n }, (_, i) => curve.getTangentAt(i / n));
  const path = axes.map((f, i) => {
    const r = f.clone().cross(up).normalize();
    const k =
      (axes[wrap(i + 8, n)].dot(r) - axes[wrap(i - 8, n)].dot(r)) / (16 * step);
    const bank = bound(k * (e.ship ? 36 : 6), -0.69, 0.69);
    r.applyAxisAngle(f, bank);
    return {
      p: curve.getPointAt(i / n),
      f,
      r,
      u: r.clone().cross(f).normalize(),
      k,
    };
  });
  const at = (d) => {
    const a = wrap(d, length) / step,
      i = Math.floor(a) % n,
      j = (i + 1) % n;
    const mix = (t) => path[i][t].clone().lerp(path[j][t], a - i);
    return { p: mix("p"), r: mix("r"), f: mix("f"), u: mix("u"), k: path[i].k };
  };
  const bend = (d) => path[Math.round(wrap(d, length) / step) % n].k;
  const pads = Array.from({ length: 8 }, (_, i) => ({
    d: ((i + 0.62) * length) / 8,
    x: [0, -4, 4, 0, 4, -4, -4, 4][i],
  }));
  const result = {
    at,
    bend,
    length,
    path,
    theme,
    pads,
    width: e.ship ? 10 : 8.6,
  };
  routes.set(key, result);
  return result;
}
const drivers = ["Pepper", "Cotton", "Nova", "Mochi", "Blaze"];
export function newRun(g, id, live = false) {
  const e = calendar[id];
  if (!e || !unlocked(g, e)) return;
  const car = activeSpec(g, e.ship),
    stats = handling(car),
    road = circuit(e);
  const solo = ["Time trial", "Drift"].includes(e.type);
  const rivals =
    live || solo
      ? []
      : drivers.map((name, i) => ({
          name,
          distance: 5.7 + Math.floor(i / 2) * 6.5,
          lane: i % 2 ? -3.2 : 3.2,
          speed: 0,
          turn: 0,
          top: (e.ship ? 77 : 56) * (0.76 + i * 0.049 + (id % 5) * 0.017),
          id: ((car.id + 1 + i) % (e.ship ? 5 : 6)) + (e.ship ? 6 : 0),
        }));
  return {
    e,
    road,
    car,
    stats,
    rivals,
    live,
    time: 0,
    distance: 0,
    speed: 0,
    lane: 0,
    lateral: 0,
    turn: 0,
    delay: 3,
    charge: 0.8,
    damage: 0,
    boost: false,
    drift: 0,
    chain: 0,
    score: 0,
    lap: 1,
    splits: [],
    cool: 0,
    burst: 0,
    place: rivals.length + 1,
    finished: false,
    call: "",
    notice: 0,
    paid: false,
    gear: 1,
    launch: false,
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
function step(s, h, input) {
  const { e, road, stats: v } = s;
  if (s.delay > 0) {
    if (input.boost && !s.held && s.delay < 0.5) s.launch = true;
    s.held = input.boost;
    s.delay = Math.max(0, s.delay - h);
    if (!s.delay && s.launch) {
      s.speed = 13;
      s.burst = 0.84;
      notice(s, "Perfect launch");
    }
    return;
  }
  const rate = e.ship ? 1.36 : 1;
  s.cool = Math.max(0, s.cool - h);
  s.notice = Math.max(0, s.notice - h);
  s.burst = Math.max(0, s.burst - h);
  const near = road.bend(s.distance + 6),
    turn = bound(input.turn || 0, -1, 1);
  const bend = bound(near * 47, -1, 1);
  const throttle = input.gas && !input.brake;
  const diff = turn - s.turn;
  s.turn += diff * (1 - Math.exp(-h * 7 * v.response));
  const sliding = input.drift && s.speed > 15 && Math.abs(s.turn) > 0.22;
  const draft = s.rivals.some(
    (r) =>
      r.distance > s.distance + 4 &&
      r.distance < s.distance + 23 &&
      Math.abs(r.lane - s.lane) < 2,
  );
  s.draft = draft;
  if (!input.boost || s.charge > 0.22) s.empty = false;
  s.boost = !!(input.boost && s.charge > 0 && !s.empty && throttle);
  if (s.boost) {
    s.charge = Math.max(0, s.charge - h / v.tank);
    if (!s.charge) s.empty = true;
  } else
    s.charge = Math.min(
      1,
      s.charge +
        h * (0.029 + (draft ? 0.091 : 0) + (sliding ? 0.08 : 0)) * v.charge,
    );
  const vmax =
    (v.top / 3.6) *
    (s.boost || s.burst ? v.boost : 1) *
    (1 - s.damage * 0.001) *
    (draft ? 1.047 : 1);
  const force = throttle
    ? v.accel *
      (1 - 0.39 * (s.speed / vmax) ** 2) *
      (s.boost || s.burst ? 1.63 : 1)
    : input.brake
      ? -v.brake
      : -4;
  s.speed = bound(
    s.speed + h * (force - (sliding ? 5 : 0) - Math.abs(s.turn) * 1.35),
    0,
    Math.max(vmax, s.speed - h * 14),
  );
  s.gear = Math.min(6, 1 + Math.floor((6 * s.speed) / (v.top / 3.6)));
  const pressure =
    ((s.speed / rate) ** 2 * near * 0.155) / (v.grip * (sliding ? 1.41 : 1));
  const response =
    (e.ship ? 14 : 11) *
    v.grip *
    Math.min(1, s.speed / 19) *
    (sliding ? v.slide * 1.15 : 1) *
    (input.brake ? 1 - v.bias * 0.037 : 1);
  s.lateral +=
    (s.turn * response - pressure - s.lateral) *
    (1 - Math.exp(-h * (sliding ? 3.5 : 6.7) * v.response));
  s.lane += s.lateral * h;
  if (sliding) {
    s.chain += h;
    s.drift +=
      h *
      s.speed *
      (1 + Math.abs(bend) * 3) *
      Math.min(3, 1 + s.chain * 0.42) *
      v.slide;
  } else if (s.chain) {
    if (s.chain > 0.24) {
      const points = Math.round(s.drift);
      s.score += points;
      notice(s, (e.ship ? "Air slide" : "Drift") + "  +" + points);
      if (s.chain > 1) s.burst = 0.27;
    }
    s.drift = s.chain = 0;
  }
  const limit = road.width - (e.ship ? 1.39 : 1.04);
  function contact(speedLoss, damage) {
    if (!s.cool) {
      s.speed *= speedLoss;
      s.damage = Math.min(100, s.damage + damage);
      s.drift = s.chain = s.burst = 0;
      s.cool = 0.66;
      notice(s, "Contact  −" + damage + "%");
    }
  }
  if (Math.abs(s.lane) > limit) {
    s.lane = Math.sign(s.lane) * (limit - 0.08);
    s.lateral = -Math.sign(s.lane) * 4;
    if (s.speed > 8) contact(0.71, 7);
  }
  for (const [i, r] of s.rivals.entries()) {
    const ahead = road.bend(r.distance + 30) * 42;
    const target =
      r.top * (1 - 0.31 * Math.min(1, Math.abs(ahead))) +
      Math.sin(s.time * 0.83 + i * 2) * 2.1;
    r.speed += bound(target - r.speed, -22 * h, rate * (8 + i * 0.54) * h);
    r.distance += r.speed * h;
    const steer =
      (i % 2 ? -1 : 1) * (2.6 + Math.sin(i * 5 + s.time * 0.68) * 1.7) +
      bound(ahead, -1, 1) * 1.85;
    r.turn = bound(steer - r.lane, -0.4, 0.4);
    r.lane += (steer - r.lane) * h * 1.94;
    const gap = r.distance - s.distance;
    if (
      Math.abs(gap) < 4.35 &&
      Math.abs(r.lane - s.lane) < (e.ship ? 2.45 : 1.94)
    ) {
      const side = s.lane > r.lane ? 1 : -1;
      s.lateral = side * 5;
      r.lane -= side * 0.19;
      if (gap > 0 && s.speed > r.speed + 2) contact(0.87, 3);
    }
  }
  const advance =
    h *
    s.speed *
    (1 + bound(near * s.lane, -0.09, 0.09)) *
    (sliding ? 0.96 : 1);
  const before = s.distance,
    total = road.length * e.laps;
  s.distance = Math.min(total, s.distance + advance);
  s.time +=
    s.distance === total
      ? (h * (total - before)) / Math.max(0.000001, advance)
      : h;
  for (const p of road.pads) {
    const gate = p.d + (s.lap - 1) * road.length;
    if (before < gate && s.distance >= gate && Math.abs(s.lane - p.x) < 2.05) {
      s.charge = Math.min(1, s.charge + 0.23);
      s.burst = 0.63;
      s.damage = Math.max(0, s.damage - 4);
      notice(s, "Flux pad  +23%");
    }
  }
  s.place = 1 + s.rivals.filter((r) => r.distance > s.distance).length;
  if (s.distance >= road.length * s.lap) {
    s.splits.push(s.time);
    if (s.lap === e.laps) {
      s.finished = true;
      if (s.chain > 0.24) s.score += Math.round(s.drift);
    } else {
      s.lap++;
      notice(s, "Lap " + s.lap + " / " + e.laps);
    }
  }
}
export function settleRace(g, s) {
  if (!s.finished || s.paid || s.distance < s.road.length * s.e.laps) return;
  s.paid = true;
  const { e, place, time, score } = s,
    r = g.records[e.id];
  const grade =
    e.type === "Drift"
      ? score / e.goal
      : e.type === "Time trial"
        ? e.goal / time
        : 0;
  const medal = e.goal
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
