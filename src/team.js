import {
  partnerUse,
  doors,
  back,
  pads,
  chimes,
} from "./shrine.js?v=dc6e24a6c8c6";
// Position, direction and local action timers in hundredths. A complete
// bounded room snapshot lets a partner resume after a missed update.
const quant = (n) => Math.round(n * 100);
function pack(p) {
  return [
    quant(p.x),
    quant(p.z),
    quant(p.dx),
    quant(p.dz),
    quant(p.cool),
    quant(p.roll),
    quant(p.dash),
    p.tool === Infinity ? -1 : quant(p.tool),
    quant(p.nova),
    quant(p.stride % 6.28),
  ];
}
function unpack(p, a) {
  const [x, z, dx, dz, cool, roll, dash, tool, nova, stride] = a.map(
    (n) => n / 100,
  );
  Object.assign(p, {
    x,
    z,
    dx,
    dz,
    cool,
    roll,
    dash,
    tool: tool < 0 ? Infinity : tool,
    nova,
    stride,
  });
}
export function frame(s) {
  const shots = s.shots.slice(0, 51);
  return [
    s.rev,
    s.level,
    s.room,
    s.hp,
    s.max,
    s.shield,
    s.tiles,
    quant(s.charge),
    quant(s.immune),
    s.result === "won" ? 1 : s.result === "lost" ? 2 : 0,
    s.seals.reduce((a, v) => a | (1 << v), 0),
    s.played.length,
    ...pack(s),
    ...pack(s.partner),
    s.enemies.length,
    ...s.enemies.flatMap((e) => [
      quant(e.x),
      quant(e.z),
      e.hp,
      e.max,
      +e.boss,
      e.hit ? 1 : 0,
    ]),
    ...shots.flatMap((o) => [quant(o.x), quant(o.z), o.bad ? 1 : 0]),
  ];
}
export function syncFrame(s, d, notify) {
  if (!Array.isArray(d) || d.length < 33 || !d.every(Number.isInteger)) return;
  const [
    rev,
    level,
    room,
    hp,
    max,
    shield,
    tiles,
    charge,
    immune,
    result,
    mask,
    notes,
  ] = d;
  const n = d[32],
    end = 33 + n * 6;
  if (
    rev < s.rev ||
    level < 0 ||
    level > 3 ||
    room < 0 ||
    room > 4 ||
    n < 0 ||
    n > 4 ||
    end > d.length ||
    shield < 0 ||
    shield > 2 ||
    notes < 0 ||
    notes > 6 ||
    hp < 0 ||
    hp > max ||
    max > 25 ||
    result < 0 ||
    result > 2 ||
    (d.length - end) % 3 ||
    d.length > end + 153
  )
    return;
  if (result === 1 && (n || room !== 4 || mask !== 14)) return;
  const changed = rev !== s.rev || s.level !== level || s.room !== room,
    phase = s.shield !== shield,
    prior = s.seals.length;
  Object.assign(s, {
    rev,
    level,
    room,
    hp,
    max,
    shield,
    tiles,
    charge: charge / 100,
    immune: immune / 100,
    result: ["", "won", "lost"][result],
    seals: [1, 2, 3].filter((v) => mask & (1 << v)),
    enemies: [],
    shots: [],
  });
  unpack(s.partner, d.slice(12, 22));
  unpack(s, d.slice(22, 32));
  s.notes = notes;
  for (let i = 33; i < end; i += 6)
    s.enemies.push({
      x: d[i] / 100,
      z: d[i + 1] / 100,
      hp: d[i + 2],
      max: d[i + 3],
      boss: !!d[i + 4],
      hit: d[i + 5],
    });
  for (let i = end; i < d.length; i += 3)
    s.shots.push({ x: d[i] / 100, z: d[i + 1] / 100, bad: d[i + 2] });
  if (changed) notify("room");
  if (s.seals.length > prior) notify("seal");
  if (phase) notify(shield ? "shield" : "open");
  if (s.result) notify(s.result);
}
const commands = ["fire", "roll", "tool", "nova", "retry"];
export function teamRun(s, link, notify, retry) {
  let serial = 0,
    handled = 0,
    op = -1,
    previous,
    at = 0;
  const send = (cmd, goal) => {
    op = cmd === "target" ? 10 + goal : commands.indexOf(cmd);
    serial = (serial + 1) % 9999;
    link.wake();
  };
  const step = (x, z, hold) => {
    const d = link.remote;
    if (link.guest) {
      if (previous !== d) {
        previous = d;
        syncFrame(s, d, notify);
      }
      link.data = [
        s.rev,
        quant(x),
        quant(z),
        hold ? 1 : 0,
        serial,
        op,
        s.skills.sword || 0,
        s.skills.Speed,
      ];
      return;
    }
    const p = s.partner;
    if (previous !== d) {
      at = Date.now();
      previous = d;
    }
    if (
      (d.length !== 6 && d.length !== 8) ||
      d[0] !== s.rev ||
      Date.now() - at > 2600
    ) {
      p.fire = false;
      p.mx = p.mz = 0;
      return;
    }
    const [, mx, mz, cast, id, what, rank = 1, speed = 6] = d;
    p.skills.sword = Math.min(3, Math.max(1, rank));
    p.skills.Speed = Math.min(12, Math.max(3, speed));
    p.mx = Math.max(-1, Math.min(1, mx / 100));
    p.mz = Math.max(-1, Math.min(1, mz / 100));
    p.fire = !!cast;
    if (mx || mz) p.pending = false;
    if (id === handled) return;
    handled = id;
    const cmd = commands[what];
    if (cmd === "retry") {
      if (s.result === "lost") retry();
      return;
    }
    if (cmd) {
      partnerUse(s, cmd);
      return;
    }
    const index = what - 10;
    if (index < 0 || index >= 10) return;
    const pos = [...doors, back, ...pads(s), ...chimes(s)][index];
    p.goal = { x: pos.x, z: pos.z };
    p.pending = s.room === 2 && index >= 7;
    if (s.room === 1 && s.tiles && index >= 5 && index < 7) {
      const a = Math.atan2(pos.x - p.x, pos.z - p.z);
      p.dx = Math.sin(a);
      p.dz = Math.cos(a);
      partnerUse(s, "roll");
    }
  };
  return {
    step,
    send,
    write() {
      if (!link.guest) link.data = frame(s);
    },
  };
}
