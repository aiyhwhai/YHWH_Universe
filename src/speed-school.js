import { newRun } from "./velocity.js?v=058a660ae5d5";
// The driving school: short lessons that each teach one part of the handling,
// with a bronze, silver and gold target. Lessons use the real race simulation;
// only the distance, the rivals and what is measured change.
export const lessons = [
  {
    name: "Launch control",
    ship: false,
    map: 0,
    length: 260,
    teach: "Tap Boost in the last half-second of the countdown. Too much power at low speed only spins the tyres.",
    measure: "time",
    unit: "s",
    goals: [7.6, 6.6, 5.9],
    value: (s) => s.time,
  },
  {
    name: "Brake, then turn",
    ship: false,
    map: 1,
    share: 0.4,
    teach: "Brake in a straight line before the hairpin, then turn. Braking and turning hard at once leaves the tyres nothing to steer with. Each wall contact adds two seconds.",
    measure: "time",
    unit: "s",
    goals: [20, 15.5, 14.1],
    value: (s) => s.time + s.contacts * 2,
  },
  {
    name: "Drift school",
    ship: false,
    map: 2,
    share: 0.5,
    teach: "Turn, hold Drift, and keep the slide at a steady angle. Straighten up to bank the points. Your best single drift counts.",
    measure: "points",
    unit: "pts",
    goals: [200, 500, 850],
    value: (s) => s.bestDrift,
  },
  {
    name: "Slipstream",
    ship: false,
    map: 3,
    share: 0.6,
    pace: { top: 57, distance: 16, lane: 0 },
    teach: "Tuck in close behind the pace car. The slipstream lowers drag and refills your boost. Seconds spent in the tow count.",
    measure: "draft",
    unit: "s",
    goals: [5, 10, 15],
    value: (s) => s.draftTime,
  },
  {
    name: "Flux pads",
    ship: false,
    map: 4,
    share: 1,
    teach: "Cyan flux pads give boost, a burst of speed and hull repair. Steer across them. There are eight on the lap.",
    measure: "pads",
    unit: "pads",
    goals: [2, 4, 6],
    value: (s) => s.pads,
  },
  {
    name: "Clean lap",
    ship: false,
    map: 0,
    share: 1,
    teach: "One lap with no contact. Each touch of a wall or a car adds three seconds.",
    measure: "time",
    unit: "s",
    goals: [30, 25, 22],
    value: (s) => s.time + s.contacts * 3,
  },
  {
    name: "Ion launch",
    ship: true,
    map: 0,
    length: 420,
    teach: "Ion boost spools up over half a second. Start it a moment early and keep it lit.",
    measure: "time",
    unit: "s",
    goals: [8.6, 7.2, 6.4],
    value: (s) => s.time,
  },
  {
    name: "Bank into bends",
    ship: true,
    map: 1,
    share: 1,
    teach: "A SpaceSheep banks slowly. Steer into the bend early so the bank is set when the bend arrives: a held bank adds grip. Seconds banked into bends count.",
    measure: "bank",
    unit: "s",
    goals: [1.5, 3, 4.5],
    value: (s) => s.bankTime,
  },
  {
    name: "Altitude",
    ship: true,
    map: 4,
    share: 0.5,
    teach: "Climb with E on straights for less drag, dive with Q before bends for grip. Each wall contact adds two seconds.",
    measure: "time",
    unit: "s",
    goals: [24, 18.5, 16.8],
    value: (s) => s.time + s.contacts * 2,
  },
  {
    name: "Air slide",
    ship: true,
    map: 2,
    share: 0.5,
    teach: "Slide a SpaceSheep through long bends and straighten up to bank the points. Your best single slide counts.",
    measure: "points",
    unit: "pts",
    goals: [120, 250, 400],
    value: (s) => s.bestDrift,
  },
];
export const lessonEvent = (i) => {
  const l = lessons[i];
  return {
    name: l.name,
    map: l.map,
    type: "School",
    laps: 1,
    prize: 10,
    id: "school-" + i,
    lesson: i,
    ship: l.ship,
  };
};
const higher = (l) => !["time"].includes(l.measure);
// Medal for a lesson result: 0 (try again) to 3 (gold).
export function lessonMedal(i, value) {
  const l = lessons[i];
  return l.goals.reduce(
    (m, goal, k) => ((higher(l) ? value >= goal : value <= goal) ? k + 1 : m),
    0,
  );
}
export const lessonText = (i, value) => {
  const l = lessons[i];
  return l.unit === "pts" || l.unit === "pads"
    ? Math.round(value) + " " + l.unit
    : value.toFixed(1) + " " + l.unit;
};
// Records keep the best value as hundredths in `points` (higher is better) or
// as milliseconds in `ms` (lower is better).
export function settleLesson(g, i, s) {
  if (!s.finished || s.paid) return;
  s.paid = true;
  const l = lessons[i],
    r = g.school[i],
    value = l.value(s),
    medal = lessonMedal(i, value);
  const best = higher(l)
    ? Math.round(value * 100) > r.points
    : !r.ms || Math.round(value * 1000) < r.ms;
  const credits = Math.max(0, medal - r.medal) * 3;
  r.runs++;
  r.medal = Math.max(r.medal, medal);
  if (higher(l)) r.points = Math.max(r.points, Math.round(value * 100));
  else if (medal) r.ms = r.ms ? Math.min(r.ms, Math.round(value * 1000)) : Math.round(value * 1000);
  return { value, medal, best, credits, xp: 4 + medal * 3 };
}
export const schoolStars = (g, ship) =>
  lessons.reduce((n, l, i) => n + (l.ship === ship ? g.school[i].medal : 0), 0);
// A ready-to-drive run for lesson i.
export function lessonRun(g, i, opts = {}) {
  const l = lessons[i];
  const s = newRun(g, null, false, {
    ...opts,
    event: lessonEvent(i),
    solo: true,
    rivals: l.pace
      ? [{ ...l.pace, top: l.pace.top * (l.ship ? 1.36 : 1), name: "Pace sheep" }]
      : [],
  });
  s.finishAt = l.length || s.road.length * l.share;
  return s;
}
