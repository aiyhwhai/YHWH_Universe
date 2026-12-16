// Distances are in metres along the fall line or the breaking wave.
// Course geometry and collision tests share these same functions.
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const approach = (a, b, k, h) => a + (b - a) * (1 - Math.exp(-k * h));
export const styleTarget = (id, k) =>
  (id === "surf" ? [1300, 5200, 11000] : [1200, 4000, 8500])[k];
export const lineAt = (id, d, k) =>
  id === "surf"
    ? (2.5 + k * 0.46) * Math.sin(d * (0.042 + k * 0.004)) +
      0.76 * Math.sin(d * 0.079)
    : 0;
export function barrel(d, k) {
  const phase = (d - 31) % (102 - k * 7);
  if (phase < 0) return 0;
  const t = clamp(Math.min(phase, 60 + 2 * k - phase) / 15, 0, 1);
  return t * t * (3 - 2 * t);
}
export function features(lines) {
  const ramps = [],
    rails = [];
  for (let i = 0; i < lines.length - 1; i += 3) {
    const l = lines[i];
    if (!l.hazard) ramps.push({ d: l.d - 14, x: l.lane });
    const next = lines[i + 1];
    if (!l.hazard && !next.hazard)
      rails.push({ d: l.d + 3, x: l.lane, to: next.lane, end: next.d - 3 });
  }
  // Alternate lines: beside every barrier a short rail offers a second way
  // through, away from the lane, for riders who would rather grind than jump.
  for (const l of lines) {
    if (!l.hazard) continue;
    const x = clamp(l.lane + (l.lane > 0 ? -3.6 : 3.6), -5.2, 5.2);
    rails.push({ d: l.d - 11, x, to: x, end: l.d + 5, alt: true });
  }
  // On expert courses every third gate is a barrier. Offer a second line beside it.
  for (let i = 2; i < lines.length - 1; i += 4) {
    const l = lines[i];
    if (!ramps.some((r) => Math.abs(r.d - l.d) < 16))
      ramps.push({ d: l.d - 3, x: l.lane > 0 ? -3.7 : 3.7 });
  }
  return { ramps, rails };
}
/**
 * How close the rider is to the best moment to pop, for the timing coach:
 * `value` 0 to 1 climbs as the lip or the next kicker nears, `ready` is the
 * perfect window. Null when there is nothing to pop off.
 */
export function popWindow(s) {
  if (s.y || s.rail) return null;
  if (s.mode === "surf") {
    const off = s.x - lineAt("surf", s.d, s.stage);
    return { value: clamp((-off - 0.4) / 1.4, 0, 1), ready: off <= -1.8, kind: "lip" };
  }
  const r = s.ramps.find((r) => r.d >= s.d && r.d - s.d < 14 && Math.abs(s.x - r.x) < 1.9);
  if (!r) return null;
  return { value: clamp(1 - (r.d - s.d) / 14, 0, 1), ready: r.d - s.d < 0.6, kind: "kicker" };
}
export function railX(r, d) {
  return r.x + (r.to - r.x) * clamp((d - r.d) / (r.end - r.d), 0, 1);
}
export function setupRide(s, freestyle, practice = false) {
  Object.assign(s, {
    freestyle: freestyle || practice,
    practice,
    venue: practice ? 2 : freestyle ? 1 : 0,
    tilt: 0,
    railLean: 0,
    pops: 0,
    cleanExits: 0,
    timing: "",
    timingShow: 0,
    landing: "",
    landingShow: 0,
    learned: new Set(),
    styleGoal: styleTarget(s.mode, s.stage),
    peak: 0,
    bestMove: "",
    moves: 0,
    grabSide: 0,
    mult: 1,
    link: 0,
    drive: 0,
    surge: 0,
    highlight: "",
    show: 0,
    rail: null,
    railTime: 0,
    tube: 0,
    barrelTime: 0,
    grindTime: 0,
    hand: false,
    grab: 0,
    rot: 0,
    rotDir: 1,
    flip: false,
    spinning: false,
    spinHeld: false,
    barrelRoll: false,
    backflip: false,
    cutOff: 0,
    carveSign: 1,
    shiftTime: 0,
    stance: 1,
    pressTime: 0,
    railMove: "",
    switchCount: 0,
    spinTime: 0,
    spinLength: 0,
    cooldown: 0,
    recover: 0,
    slide: 0,
    drop: 0,
    cut: 0,
    bonus: 0,
    airName: "",
    flow: 0,
    turn: 0,
    lastMove: "",
    repeats: 0,
    ...features(s.lines),
  });
}
function cash(s, name, base) {
  // Riding deeper into the same barrel still takes continuous steering.
  const repeat = s.lastMove === name && name !== "Tube ride";
  s.repeats = repeat ? s.repeats + 1 : 0;
  s.lastMove = name;
  const freshness = 1 / (1 + Math.min(s.repeats, 6) * 0.72);
  const score = Math.round(base * (repeat ? 1 : s.mult) * freshness);
  s.moves++;
  s.style += score;
  for (const part of name.split(/ (?:\+|·) /))
    if (part && !/^(Clean|Flow|Heavy)/.test(part)) s.learned?.add(part);
  if (score > s.peak) {
    s.peak = score;
    s.bestMove = name;
  }
  s.highlight = name + " +" + score;
  s.show = 1.12;
  s.drive = Math.min(1, s.drive + Math.min(0.5, base * 0.00135 * freshness));
  s.mult = repeat ? 1 : Math.min(5, s.mult + 1);
  s.link = 3.1;
}
function lose(s, why) {
  s.highlight = why;
  s.show = 0.82;
  s.mult = 1;
  s.link = 0;
  s.surge = 0;
  s.drive *= 0.55;
  s.combo = 0;
  s.slide = 0.56;
  s.rail = null;
}
function launch(s, v, name) {
  s.rail = null;
  s.buffer = 0;
  s.vy = v;
  s.airName = name;
  s.cork = 0;
  s.barrelRoll = s.backflip = false;
  s.grabSide = 0;
  s.spin = 0;
  s.air = 0;
  s.grab = 0;
  s.rot = 0;
  s.spinning = false;
  s.flip = false;
  s.hand = false;
}
function land(s, word) {
  s.landing = word;
  s.landingShow = 1.5;
}
function touchdown(s) {
  let cue = "land";
  if (s.spinning) {
    land(s, "Late rotation · start the spin sooner");
    lose(s, "Late rotation");
    s.recover = 0.73;
    cue = "hurt";
  } else if (s.air > 0.24) {
    const parts = [];
    if (s.rot)
      parts.push(
        s.cork
          ? s.mode === "snow"
            ? s.backflip
              ? "Rodeo 360"
              : "Misty 360"
            : s.backflip
              ? "Twisted backflip"
              : "Twisted front flip"
          : s.rot === 2
            ? "720"
            : s.barrelRoll
              ? s.mode === "surf"
                ? "Barrel roll"
                : "Cork roll"
              : s.backflip
                ? "Backflip"
                : s.flip
                  ? "Front Flip"
                  : s.mode === "surf"
                    ? "Air reverse"
                    : "360",
      );
    if (s.grab > 0.09)
      parts.push(
        s.grabSide < 0
          ? "Nose grab"
          : s.grabSide > 0
            ? "Tail grab"
            : s.grab > 0.34
              ? "Tweaked grab"
              : "Grab",
      );
    const clean = !s.hand;
    const linked =
      clean &&
      s.rot &&
      s.grab > 0.12 &&
      s.link > 0 &&
      s.lastMove !== parts.join(" + ");
    const pts =
      40 +
      Math.floor(85 * s.air) +
      (s.rot === 2
        ? 670
        : s.rot
          ? s.barrelRoll
            ? 420
            : s.backflip
              ? 395
              : s.flip
                ? 360
                : 250
          : 0) +
      Math.floor(295 * s.grab) +
      (s.cork ? 195 : 0);
    if (parts.length || s.airName)
      cash(s, parts.join(" + ") || s.airName, pts * (clean ? 1 : 0.52));
    if (linked) {
      s.flow = Math.max(s.flow, 1.3);
      s.drive = Math.min(1, s.drive + 0.15);
      s.highlight = "Flow · " + s.highlight;
    }
    if (!clean) {
      s.recover = 0.29;
      s.highlight = "Heavy landing · " + s.highlight;
      land(s, "Heavy · let go of Grab before you land");
    } else if (s.rot || s.grab > 0.09)
      land(s, linked ? "Stomped · linked" : "Stomped");
    s.drop = 0.26;
  }
  s.spin = s.air = s.rot = s.grab = 0;
  s.hand = false;
  s.spinning = false;
  s.flip = false;
  s.airName = "";
  return cue;
}
function shoot(s, h, u, v, grab, spin) {
  s.air += h;
  s.hand = grab;
  if (grab) {
    if (!s.grab && Math.abs(u) > 0.4) s.grabSide = Math.sign(u);
    s.grab += h;
  }
  if (spin && !s.rot && !s.spinning) {
    s.spinning = true;
    s.spinTime = 0;
    s.rotDir = u < -0.15 ? -1 : 1;
    s.backflip = v > 0.48;
    s.flip = v < -0.48 || s.backflip;
    s.barrelRoll = !s.flip && !grab && Math.abs(u) > 0.66;
    if (s.flip) s.rotDir = s.backflip ? -1 : 1;
    s.cork = s.flip && Math.abs(u) > 0.58 ? Math.sign(u) : 0;
    s.spinLength = s.cork ? 0.697 : s.barrelRoll ? 0.61 : s.flip ? 0.66 : 0.5;
  }
  if (s.spinning) {
    s.spinTime += h;
    const p = clamp(s.spinTime / s.spinLength, 0, 1);
    s.spin = s.rot + p * p * (3 - 2 * p);
    if (p === 1) {
      s.rot++;
      // Only sustained spins off big takeoffs have time for a second turn.
      const hang = (s.vy + Math.sqrt(s.vy * s.vy + 44 * s.y)) / 22;
      if (
        !s.flip &&
        !s.barrelRoll &&
        s.rot === 1 &&
        s.spinHeld &&
        hang > 0.49
      ) {
        s.spinLength = 0.46;
        s.spinTime = 0;
      } else s.spinning = false;
    }
  }
}
function water(s, h, grab, offset, hurt, press) {
  const skill = s.skills.Balance || 0;
  const safe = Math.abs(offset) < 2.32 + 0.12 * skill;
  const pocket = barrel(s.d, s.stage) > 0.55 && offset < 1.6 && offset > -2.7;
  if (s.y === 0) {
    s.balance = clamp(
      s.balance + h * (safe ? 18 : -14 - s.stage * 4 + skill * 1.6),
      0,
      100,
    );
    if (
      press &&
      !s.cooldown &&
      !s.slide &&
      !s.recover &&
      offset < -1.23 &&
      s.speed > 8
    ) {
      // A quick slash off the crest trades some speed for a return to the pocket.
      s.cutOff = 0.54;
      s.cooldown = 1.03;
      s.vx = Math.max(6, -s.vx * 0.84);
      s.speed *= 0.91;
      s.turn = 0;
      s.balance = Math.min(100, s.balance + 12);
      cash(s, "Cut-off", grab ? 223 : 157);
    }
    // Pump down the wave face, then change edges near the lip or at the bottom.
    if (
      !s.cooldown &&
      Math.abs(offset) > 1.35 &&
      s.vx * offset < -5.8 &&
      Math.abs(s.turn) > 3.6 &&
      s.turn * s.vx < 0
    ) {
      s.roundhouse =
        offset < 0 && grab && s.link > 0 && s.lastMove === "Bottom turn";
      cash(
        s,
        s.roundhouse
          ? "Roundhouse cutback"
          : offset > 0
            ? "Bottom turn"
            : "Cutback",
        s.roundhouse ? 365 : grab ? 165 : 95,
      );
      s.flow = 0.92;
      s.cut = 0.45;
      s.carveSign = Math.sign(offset);
      s.cooldown = 0.82;
    }
    if (Math.abs(s.vx) > 4 && offset * s.vx > 0) s.turn = s.vx;
    if (pocket && grab && !s.slide) {
      s.tube += h;
      s.barrelTime += h;
      if (s.tube > 0.68) {
        cash(s, "Tube ride", 150);
        s.tube -= 0.68;
      }
    } else s.tube = 0;
    if (s.balance <= 0) {
      s.balance = 78;
      lose(s, "Wipeout");
      return hurt(s);
    }
  } else s.tube = 0;
}
function park(s, h, grab, previousD, u, v, spin) {
  if (s.y > 0 || s.vy > 0 || s.recover > 0 || s.slide > 0) return;
  if (s.rail) {
    const r = s.rail;
    if (!grab || s.d >= r.end) {
      // Riding off the end of the rail still balanced is a clean exit.
      const clean = s.d >= r.end && Math.abs(s.tilt) < 0.4;
      if (s.railTime > 0.18) {
        cash(
          s,
          (s.railMove || "Boardslide") + (clean ? " · Clean exit" : ""),
          railPoints(s) * (clean ? 1.25 : 1),
        );
        if (clean) s.cleanExits++;
      }
      s.rail = null;
      s.railTime = 0;
      s.tilt = 0;
      s.cooldown = 0.29;
    } else {
      // Rail balance: the board drifts off its line and the lean grows
      // unless the rider steers against it. Steering is read for the slide
      // only in the first moments, then it balances.
      const wobble =
        Math.sin(s.railTime * 2.7 + r.d * 0.37) * (0.55 + 0.25 * s.stage);
      s.tilt += h * ((1 - 0.07 * (s.skills.Carve || 0)) * s.tilt + wobble);
      if (s.railTime > 0.4) {
        if (u * s.tilt < 0)
          s.tilt -=
            Math.sign(s.tilt) * Math.min(Math.abs(s.tilt), h * 3.2 * Math.abs(u));
        else s.tilt += h * 0.9 * u;
      } else s.railLean = u;
      if (Math.abs(s.tilt) >= 1) {
        land(s, "Lost balance · steer against the lean");
        lose(s, "Lost balance");
        s.tilt = 0;
        s.railTime = 0;
        s.cooldown = 0.4;
        return;
      }
      if (
        spin &&
        s.railTime > 0.085 &&
        !s.shiftTime &&
        r.end - s.d > 0.28 * s.speed
      ) {
        s.stance *= -1;
        s.shiftTime = 0.271;
        s.switchCount++;
      }
      const press = v < -0.48 ? -1 : v > 0.48 ? 1 : 0;
      const lean = s.railLean;
      if (press && !s.shiftTime) s.pressTime += h;
      if (press && s.pressTime > 0.15)
        s.railMove =
          Math.abs(lean) > 0.61
            ? press < 0
              ? "Noseblunt"
              : "Bluntslide"
            : press < 0
              ? "Nosepress"
              : "Tailpress";
      else if (s.switchCount)
        s.railMove =
          s.switchCount === 1
            ? "Switch slide"
            : s.switchCount === 2
              ? "Rail 360"
              : "Rail 540";
      else if (Math.abs(lean) > 0.61)
        s.railMove = lean > 0 ? "Lipslide" : "50-50";
      s.railTime += h;
      s.grindTime += h;
      s.x = railX(r, s.d);
      s.vx = ((r.to - r.x) / (r.end - r.d)) * s.speed;
    }
    return;
  }
  if (grab && !s.cooldown)
    for (const r of s.rails) {
      if (
        s.d >= r.d &&
        s.d < r.end - 2 &&
        Math.abs(s.x - railX(r, s.d)) < 1.32 + 0.1 * (s.skills.Carve || 0)
      ) {
        s.rail = r;
        s.tilt = 0;
        s.railLean = 0;
        s.stance = 1;
        s.pressTime = s.shiftTime = s.switchCount = 0;
        s.railMove = "Boardslide";
        s.railTime = 0;
        return;
      }
    }
  for (const r of s.ramps) {
    if (previousD <= r.d && s.d > r.d && Math.abs(s.x - r.x) < 1.9) {
      launch(s, 11.3 + Math.min(2, s.speed * 0.055), "Kicker air");
      return "jump";
    }
  }
}
function railPoints(s) {
  return Math.round(
    s.railTime * 265 +
      Math.min(s.switchCount, 3) * 127 +
      (s.railMove === "Noseblunt" || s.railMove === "Bluntslide" ? 122 : 0) +
      s.pressTime * 205 +
      (s.railMove === "Lipslide" ? 78 : 0),
  );
}
export function rideStep(s, h, u, v, fast, jump, grab, spin, gain, hurt) {
  const surf = s.mode === "surf",
    prev = s.d;
  for (const k of [
    "show",
    "cooldown",
    "recover",
    "slide",
    "drop",
    "cut",
    "cutOff",
    "shiftTime",
    "flow",
    "surge",
    "link",
    "timingShow",
    "landingShow",
  ])
    s[k] = Math.max(0, s[k] - h);
  if (!s.link) s.mult = 1;
  s.tuck = fast || v < -0.5;
  if (s.drive >= 1 && fast && !s.surge) {
    s.drive = 0;
    s.surge = 2;
  }
  const pace = (surf ? 14 : 16.5) + s.stage * 2.7;
  const factor = s.slide
    ? 0.46
    : s.recover
      ? 0.74
      : v > 0.48
        ? 0.62
        : (s.tuck ? 1.24 : 1) + (s.surge ? 0.42 : s.flow * 0.15);
  s.speed = approach(s.speed, pace * factor, 3, h);
  const edge = surf
    ? 6 + 0.45 * (s.skills.Balance || 0)
    : 8 + 0.82 * (s.skills.Carve || 0);
  s.vx = approach(
    s.vx,
    (surf && s.cutOff > 0.29 ? 7 : u * (surf ? 9.8 : 11.5)) *
      (s.slide ? 0.62 : 1),
    s.y > 0 ? 4 : edge,
    h,
  );
  s.x = clamp(s.x + h * s.vx, -6.15, 6.15);
  if (Math.abs(s.x) === 6.15) s.vx = 0;
  s.d += h * s.speed;
  const off = s.x - lineAt(s.mode, s.d, s.stage);
  let cue;
  if (jump) s.buffer = 0.16;
  s.buffer = Math.max(0, s.buffer - h);
  if (s.buffer && !s.y && !s.slide && !s.recover) {
    const lip = surf && off < -1.35;
    const kicker =
      !surf &&
      s.ramps.some(
        (r) => r.d >= s.d && r.d - s.d < 2.6 && Math.abs(s.x - r.x) < 1.9,
      );
    // Timing coach: pop at the top of the lip, or right on the kicker's edge.
    const ramp = !surf
      ? s.ramps.find((r) => r.d >= s.d && r.d - s.d < 2.6 && Math.abs(s.x - r.x) < 1.9)
      : null;
    const perfect = (lip && off <= -1.8) || (kicker && ramp && ramp.d - s.d < 0.6);
    if (lip || kicker) {
      s.timing = perfect ? "Perfect pop" : lip ? "Early · wait for the lip" : "Early · pop on the edge";
      if (perfect) {
        s.pops++;
        s.drive = Math.min(1, s.drive + 0.05);
      }
    } else if (!s.rail)
      s.timing = surf ? "Flat · ride up to the lip first" : "Flat · pop off a kicker";
    if (s.rail) s.timing = Math.abs(s.tilt) < 0.4 ? "Clean pop" : "Wobbly pop";
    s.timingShow = 1.1;
    if (s.rail && s.railTime > 0.18)
      cash(
        s,
        "Rail pop" +
          (s.railMove !== "Boardslide" ? " · " + s.railMove : "") +
          (Math.abs(s.tilt) < 0.4 ? " · Clean" : ""),
        140 + railPoints(s),
      );
    launch(
      s,
      kicker ? (perfect ? 14.1 : 13.2) : lip ? (perfect ? 12.6 : 11.8) : s.rail ? 11.8 : 8.6,
      kicker ? "Kicker air" : lip ? "Lip air" : s.rail ? "Rail air" : "",
    );
    cue = "jump";
  }
  const press = spin && !s.spinHeld;
  s.spinHeld = spin;
  if (!surf) cue = park(s, h, grab, prev, u, v, press) || cue;
  if (s.y || s.vy > 0) {
    shoot(s, h, u, v, grab, press);
    s.y = Math.max(0, s.y + h * s.vy - 11 * h * h);
    s.vy -= 22 * h;
    if (s.y === 0) {
      s.vy = 0;
      cue = touchdown(s);
    }
  }
  if (surf) cue = water(s, h, grab, off, hurt, press) || cue;
  const line = s.lines[s.next];
  if (line && s.d >= line.d) {
    line.passed = true;
    s.next++;
    const dx = Math.abs(s.x - line.lane);
    const reach =
      (surf
        ? 2.23 + 0.13 * (s.skills.Balance || 0)
        : 2.08 + 0.12 * (s.skills.Carve || 0)) -
      s.stage * 0.14;
    if (line.hazard && s.y < 0.58) {
      if (dx < 2.04) {
        lose(s, surf ? "Reef hit" : "Barrier hit");
        cue = hurt(s) || cue;
      }
      s.combo = 0;
    } else if (dx < reach) {
      line.hit = true;
      cue = gain(s);
      s.drive = Math.min(1, s.drive + 0.064);
      if (line.hazard) cash(s, surf ? "Reef hop" : "Clear jump", 85);
    } else s.combo = 0;
  }
  return cue;
}
