import {
  match,
  tennisStep,
  point,
  strike,
  tour,
} from "./tennis.js?v=4e2b66493d61";
import { alias } from "./room.js?v=21aa0cda8b34";
import { cast } from "./rules.js?v=095544fbc059";
// Each player faces up court. The receiver simulates the incoming arc in full
// and is the only one to call its outcome. An unranked match has no XP payout.
const shots = [
  "Serve",
  "Slice",
  "Topspin",
  "Drop",
  "Lob",
  "Flat",
  "Volley",
  "Charged",
  "Star Smash",
  "Comet Drive",
  "Orbit Save",
];
export function friendly(other, guest) {
  const plan = {
    ...tour[0],
    name: alias(other),
    pilot: cast[other.p][0],
    court: "Live Tennis",
    surface: "FRIENDLY",
  };
  return match(0, 0, 0, 0, false, {
    plan,
    guest,
    n: 0,
    events: [],
    modified: 0,
    remote: null,
  });
}
export function packet(s) {
  return { x: +s.x.toFixed(2), z: +s.z.toFixed(2), events: s.duel.events };
}
function record(s, ...args) {
  const d = s.duel;
  d.events.push([++d.n, ...args]);
  if (d.events.length > 4) d.events.shift();
  d.modified = s.time;
}
function receive(s, dt) {
  const d = s.duel,
    a = d.remote;
  if (!a || s.phase === "point") return;
  s.cpu += (-a.x - s.cpu) * (1 - Math.exp(-dt * 13));
  s.cpuZ += (-a.z - s.cpuZ) * (1 - Math.exp(-dt * 13));
  const e = a.events.find((row) => row[0] === d.n + 1);
  if (!e) return;
  const [, code, x, y, z, aim, depth, duration] = e;
  const serving = s.phase === "serve" && s.cpuServe;
  const returning = (s.phase === "play" || s.phase === "wait") && !s.incoming;
  if (!serving && !returning) return;
  if (code < 2) {
    if (!returning) return;
    d.n++;
    d.modified = s.time;
    return point(s, code === 0, "remote");
  }
  const shot = shots[code - 2];
  if (!shot || serving !== (shot === "Serve")) return;
  d.n++;
  d.modified = s.time;
  Object.assign(s.ball, { x: -x, y, z: -z });
  return strike(s, -aim, depth, shot, duration, false);
}
export function friendlyStep(s, dt, axis, swing, control) {
  const event = receive(s, dt);
  if (event) return event;
  if (s.time - s.duel.modified > 55 && s.phase !== "point") return "timeout";
  const outcome = tennisStep(s, dt, axis, swing, control);
  if (outcome === "hit") {
    const { x, y, z } = s.contact;
    record(
      s,
      shots.indexOf(s.shot) + 2,
      x,
      y,
      z,
      s.landX,
      -s.landZ,
      s.remaining,
    );
  } else if (outcome === "won" || outcome === "lost")
    record(s, outcome === "won" ? 1 : 0);
  return outcome;
}
