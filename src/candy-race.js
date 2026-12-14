import { clamp } from "./motion.js?v=bf834d1f79ae";
// Gates respawn independently per pilot. The order varies by lap and grid slot.
export const gifts = [
  [82, 2],
  [169, -3],
  [273, 1],
  [373, 3],
  [465, -1],
  [553, 2],
  [684, -3],
  [791, 1],
  [891, -2],
  [1028, 2],
  [1167, -2],
  [1255, 1],
  [1392, -1],
];
export const powers = ["Taffy", "Bubble", "Sorbet", "Comet"];
export const effects = () => ({
  item: "",
  guard: 0,
  sticky: 0,
  recover: 0,
  used: 0,
  hits: 0,
  pickups: 0,
  aiDelay: 0,
  stars: 0,
});
function message(r, text) {
  r.flash = text;
  r.flashTime = 0.83;
}
export function collect(r, p, old, length, slot) {
  const d = old % length;
  for (const [i, [at, x]] of (r.course?.gifts || gifts).entries()) {
    if (
      p.item ||
      at <= d ||
      at > d + p.distance - old ||
      Math.abs(x - p.lane) > 2.17
    )
      continue;
    p.item = powers[(i + slot + Math.floor(old / length)) % 4];
    p.pickups++;
    if (p === r) message(r, p.item + " ready");
    else p.aiDelay = 0.76 + 0.13 * slot;
  }
}
export function useCandy(r, p = r) {
  if (r.delay > 0 || p.finish !== undefined) return false;
  if (p.stars >= 3) {
    p.stars = 0;
    p.used++;
    r.treats.push({
      type: "Nova",
      owner: p,
      lane: p.lane,
      distance: p.distance,
      time: 1.55,
      age: 0,
      touched: new Set(),
    });
    if (p === r) message(r, "Star wave!");
    return true;
  }
  if (!p.item) return false;
  const type = p.item;
  if (type === "Bubble") {
    p.guard = 4.3;
    p.sticky = 0;
  } else if (type === "Comet") {
    p.sticky = 0;
    p.recover = 1.54;
    if (p === r) {
      r.boost = 1.64;
      r.energy = Math.min(1, r.energy + 0.21);
    } else p.burst = 1.64;
  } else if (type === "Sorbet") {
    r.treats.push({
      type,
      owner: p,
      lane: p.lane,
      distance: p.distance - 1.6,
      time: 4.7,
    });
  } else {
    const target = [r, ...r.rivals]
      .filter(
        (q) =>
          q !== p &&
          q.finish === undefined &&
          q.distance > p.distance &&
          q.distance - p.distance < 103,
      )
      .sort((a, b) => a.distance - b.distance)[0];
    if (!target) {
      if (p !== r) return false;
      r.treats.push({
        type: "Sorbet",
        owner: p,
        lane: p.lane,
        distance: p.distance - 1.6,
        time: 4.7,
      });
      message(r, "Rear drop");
      p.item = "";
      p.used++;
      return true;
    }
    r.treats.push({
      type,
      owner: p,
      target,
      lane: p.lane,
      distance: p.distance,
      time: 2.4,
      age: 0,
    });
  }
  if (p === r) message(r, type + "!");
  p.item = "";
  p.used++;
  return true;
}
function tag(r, c, q) {
  if (q.guard > 0) {
    q.guard = 0;
    if (q === r || c.owner === r) message(r, "Bubble block");
  } else if (!q.recover && q.air <= 0.04) {
    q.sticky = 1.13;
    q.recover = 2.65;
    q.speed *= 0.79;
    c.owner.hits++;
    if (c.owner === r) {
      message(r, "Sweet hit!");
      r.energy = Math.min(1, r.energy + 0.18);
    }
    if (q === r) message(r, c.type + " slow");
  }
  c.time = 0;
}
export function tickCandy(r, dt) {
  for (const p of [r, ...r.rivals]) {
    for (const k of ["guard", "sticky", "recover"])
      p[k] = Math.max(0, p[k] - dt);
    if (p !== r && (p.item || p.stars >= 3)) {
      p.aiDelay -= dt;
      if (p.aiDelay <= 0) {
        if (!useCandy(r, p) && p.aiDelay < -2) p.item = "";
      }
    }
  }
  r.warning = false;
  for (let i = r.treats.length - 1; i >= 0; i--) {
    const c = r.treats[i];
    c.time -= dt;
    if (c.type === "Nova") {
      c.age += dt;
      c.distance += 99 * dt;
      for (const pilot of [r, ...r.rivals]) {
        if (
          pilot === c.owner ||
          pilot.finish !== undefined ||
          c.touched.has(pilot)
        )
          continue;
        const gap = pilot.distance - c.distance;
        if (pilot === r && gap > 0 && gap < 48) r.warning = true;
        if (Math.abs(gap) < 1.65) {
          c.touched.add(pilot);
          if (Math.abs(pilot.lane - c.lane) < 4.8) {
            const remaining = c.time;
            tag(r, c, pilot);
            c.time = remaining;
          }
        }
      }
    } else if (c.target) {
      const q = c.target;
      c.age += dt;
      const gap = q.distance - c.distance;
      // A telegraphed lane lock leaves time to sidestep or use a bubble.
      if (c.age < 0.42) c.lane += clamp(q.lane - c.lane, -24 * dt, 24 * dt);
      if (q === r) r.warning = true;
      c.distance +=
        Math.min(116, q.speed + Math.max(0, c.age - 0.45) * 135) * dt;
      if (q.finish !== undefined) c.time = 0;
      else if (c.age >= 0.83 && gap <= 1.2) {
        if (Math.abs(q.lane - c.lane) < 2.35) tag(r, c, q);
        else {
          if (q === r) message(r, "Dodged!");
          c.time = 0;
        }
      } else if (c.age < 0.83 && c.distance > q.distance - 2)
        c.distance = q.distance - 2;
    } else {
      for (const q of [r, ...r.rivals])
        if (
          q !== c.owner &&
          !q.air &&
          Math.abs(q.distance - c.distance) < 1.17 &&
          Math.abs(q.lane - c.lane) < 2.33
        ) {
          tag(r, c, q);
          break;
        }
    }
    if (c.time <= 0) r.treats.splice(i, 1);
  }
}
