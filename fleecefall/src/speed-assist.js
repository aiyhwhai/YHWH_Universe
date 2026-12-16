// Fleece Speed's own rules on top of the classic simulation: the garage it
// reads, rival pace (E3) and the driving assists (E4). Pure, for Node tests.
import { garage as classicGarage, calendar, unlocked } from "../../src/paddock.js?v=f75a472bfc08";
import { catalogue } from "./play-events.js?v=a321ae7640f0";

// Rival pace (E3): a share of each rival's top speed. Standard is the classic ladder.
export const paces = Object.freeze({ relaxed: 0.955, standard: 1, fierce: 1.03 });

const LAT_CAP = { street: 11, orbit: 14 };

/** The classic garage as Fleece Speed reads it, with records from Fleecefall's
 * medals so a Final opens on the same six stars in either game. */
export function speedGarage(save, raw) {
  const g = classicGarage(raw && typeof raw === "object" ? raw : {});
  const ids = catalogue["fleece-speed"].filter((e) => e.race !== undefined);
  for (const e of ids) {
    const m = save.medals["fleece-speed/" + e.id];
    const r = g.records[e.race];
    if (m) {
      r.medal = Math.max(r.medal, m.tier);
      if (m.time && (!r.ms || m.time < r.ms)) r.ms = m.time;
      if (m.score && m.score > r.points) r.points = m.score;
    }
  }
  const school = save.progress?.["fleece-speed"]?.school;
  if (Array.isArray(school)) school.forEach((v, i) => g.school[i] && (g.school[i].medal = Math.max(g.school[i].medal, v | 0)));
  return g;
}
export const raceOpen = (g, i) => unlocked(g, calendar[i]);

// Corner speed the grip allows for the bend ahead, as the rivals judge it.
function cornerSpeed(s, look) {
  const orbit = s.e.ship;
  const k = Math.max(Math.abs(s.road.bend(s.distance + look * 0.5)), Math.abs(s.road.bend(s.distance + look)));
  return (orbit ? 1.36 : 1) * Math.sqrt((LAT_CAP[orbit ? "orbit" : "street"] * s.stats.grip * 1.12) / (0.155 * Math.max(1e-4, k)));
}
/** The assisted controls for one step: the player's input with the chosen help mixed in. */
export function assisted(s, input, on) {
  const out = { ...input };
  if (on.gas && !input.brake) out.gas = true;
  if (on.steer) {
    const near = s.road.bend(s.distance + 10);
    const limit = s.road.width - 1.4;
    const aim = Math.max(-limit, Math.min(limit, -Math.sign(near) * Math.min(1, Math.abs(near) * 40) * limit * 0.55));
    const auto = Math.max(-1, Math.min(1, (aim - s.lane) * 0.28 + near * 34));
    out.turn = Math.abs(input.turn || 0) > 0.15 ? (input.turn + auto * 0.35) : auto * 0.85;
    out.turn = Math.max(-1, Math.min(1, out.turn));
  }
  if (on.brake && !s.fall) {
    const v = cornerSpeed(s, Math.max(18, s.speed * 1.3));
    if (s.speed > v * 1.04 && s.speed > 18) {
      out.brake = true;
      out.gas = false;
      out.boost = false;
    }
  }
  return out;
}

