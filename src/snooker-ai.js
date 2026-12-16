// Moonpool snooker computer opponent.
//
// The computer looks at the table the way a player does. It lists the pots it
// can see, estimates how likely each is with its own cueing, tests the best of
// them on the real table physics for pace and spin, and keeps the one that
// scores and leaves the best next ball. When nothing is on it plays safe:
// it tries thin contacts at different paces and keeps the stroke that leaves
// its opponent the least. The best level also looks for snookers.
//
// Levels differ in cueing accuracy, how far ahead they plan, and whether they
// play safe and snooker. Every choice runs on the same rules and physics as
// the player's strokes, so the computer can foul and miss like anyone else.
import {
  strike,
  restingBalls,
  aimPath,
  POCKETS,
  RADIUS,
  LENGTH,
  WIDTH,
  CORNER,
  MIDDLE,
} from "./snooker-table.js?v=2f3934bdc286";
import {
  nominations,
  ballOn,
  legalCuePlacement,
  isSnookered,
  value,
  isRed,
  SPOTS,
  BROWN,
  YELLOW,
  GREEN,
  TABLE,
  CUE,
} from "./snooker.js?v=70fdfeb2012e";
import { playStroke } from "./snooker-stroke.js?v=a68a0ae0a4fb";

const R = RADIUS;

export const LEVELS = [
  {
    id: "bonbon",
    name: "Bonbon",
    title: "Easy",
    blurb: "Pots the easy ones and forgets about the next ball.",
    aim: 0.011,
    pace: 0.12,
    tries: 4,
    safety: false,
    position: false,
    snooker: false,
    nerve: 0.18,
  },
  {
    id: "kip",
    name: "Kip",
    title: "Club",
    blurb: "Plays for position and rolls up safe when nothing is on.",
    aim: 0.0042,
    pace: 0.06,
    tries: 9,
    safety: true,
    position: true,
    snooker: false,
    nerve: 0.42,
  },
  {
    id: "supernova",
    name: "Supernova",
    title: "Pro",
    blurb: "Builds breaks, wraps the cue ball behind colours and lays snookers.",
    aim: 0.0009,
    pace: 0.03,
    tries: 16,
    safety: true,
    position: true,
    snooker: true,
    nerve: 0.55,
  },
];

/** A small seeded random source, so games and tests can be replayed. */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (rng) => {
  const u = Math.max(1e-9, rng()),
    v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
// Error function, for the chance a shot with angular error lands in a window.
function erf(x) {
  const s = Math.sign(x),
    a = Math.abs(x),
    t = 1 / (1 + 0.3275911 * a);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) *
      t +
      0.254829592) *
      t *
      Math.exp(-a * a);
  return s * y;
}

// Distance from point p to segment a-b.
function segmentGap(p, a, b) {
  const sx = b[0] - a[0],
    sy = b[1] - a[1],
    len = sx * sx + sy * sy || 1,
    k = Math.max(0, Math.min(1, ((p[0] - a[0]) * sx + (p[1] - a[1]) * sy) / len));
  return Math.hypot(p[0] - a[0] - sx * k, p[1] - a[1] - sy * k);
}
const clearLine = (balls, a, b, skip) =>
  balls.every(
    (p, i) => !p || skip.includes(i) || segmentGap(p, a, b) > 2 * R - 0.5,
  );

// Where an object ball aims for each pocket: a point just inside the mouth.
const mouths = POCKETS.map(([x, y], k) => {
  const middle = k === 1 || k === 4;
  if (middle) return [x, y ? y - 6 : y + 6];
  const sx = x ? -1 : 1,
    sy = y ? -1 : 1;
  return [x + sx * CORNER * 0.28, y + sy * CORNER * 0.28];
});

/**
 * Every pot the striker can see on `balls` from `cue`: target, pocket, the
 * cue angle, the cut and a rough chance of potting it with aim error `aim`.
 */
export function pots(balls, cue, targets, aim) {
  const out = [];
  for (const id of targets) {
    const b = balls[id];
    if (!b) continue;
    for (let k = 0; k < 6; k++) {
      const m = mouths[k],
        ox = m[0] - b[0],
        oy = m[1] - b[1],
        travel = Math.hypot(ox, oy),
        ux = ox / travel,
        uy = oy / travel;
      // Middle pockets refuse balls that arrive too thin along the cushion.
      if ((k === 1 || k === 4) && Math.abs(uy) < 0.42) continue;
      if (k !== 1 && k !== 4) {
        const ax = POCKETS[k][0] ? 1 : -1,
          ay = POCKETS[k][1] ? 1 : -1;
        if ((ux * ax + uy * ay) * Math.SQRT1_2 < 0.5) continue;
      }
      const ghost = [b[0] - ux * 2 * R, b[1] - uy * 2 * R];
      if (
        ghost[0] < R ||
        ghost[0] > LENGTH - R ||
        ghost[1] < R ||
        ghost[1] > WIDTH - R
      )
        continue;
      const gx = ghost[0] - cue[0],
        gy = ghost[1] - cue[1],
        reach = Math.hypot(gx, gy);
      if (reach < 1) continue;
      const cos = (gx * ux + gy * uy) / reach;
      if (cos < 0.17) continue;
      if (!clearLine(balls, b, m, [id, CUE])) continue;
      if (!clearLine(balls, cue, ghost, [id, CUE])) continue;
      const angle = Math.atan2(gy, gx);
      // The first ball along the line must be the target.
      if (aimPath(balls, angle, cue).hit !== id) continue;
      // Chance: the object ball must stay inside the pocket's window.
      const window =
        ((k === 1 || k === 4 ? MIDDLE * 2 : CORNER * 1.41) - 2 * R) * 0.5 + 6;
      const tolerance = window / travel,
        spread = (aim * (reach + 2 * R)) / (2 * R * Math.max(0.25, cos)) + 1e-6;
      const chance =
        erf(tolerance / (Math.SQRT2 * spread)) *
        (1 - 0.18 * (1 - cos)) *
        (1 - Math.min(0.4, (reach + travel) / 22000));
      out.push({ id, pocket: k, angle, cut: Math.acos(cos), reach, travel, chance });
    }
  }
  return out.sort((a, b) => b.chance - a.chance);
}

// Cue ball placements worth trying in the D.
function placements(state) {
  const [bx, by] = SPOTS[BROWN],
    r = TABLE.dRadius,
    out = [];
  for (let a = 0; a <= 180; a += 15) {
    const t = (a * Math.PI) / 180;
    for (const f of [0.35, 0.7, 0.98]) {
      const x = bx - r * f * Math.sin(t),
        y = by - r * f * Math.cos(t);
      if (legalCuePlacement(state, x, y)) out.push([x, y]);
    }
  }
  for (const id of [BROWN, YELLOW, GREEN]) {
    const [x, y] = SPOTS[id];
    for (const dx of [-60, -2 * R - 2])
      if (legalCuePlacement(state, x + dx, y)) out.push([x + dx, y]);
  }
  return out;
}

// The best chance the striker of `state` has to pot something on.
export function threat(state, aim = 0.003) {
  const on = nominations(state);
  if (!on.length) return 0;
  const cues = state.inHand || !state.balls[CUE] ? placements(state) : [state.balls[CUE]];
  let best = 0;
  for (const cue of cues) {
    const list = pots(state.balls, cue, on, aim);
    if (list.length) best = Math.max(best, list[0].chance);
  }
  return best;
}

const nominatedFor = (state, id) =>
  state.phase === "colour" || (state.freeBall && !ballOn(state).includes(id))
    ? id
    : null;

function makeInput(state, cue, angle, power, top, side, id) {
  const input = { angle, power, top, side, nominated: id == null ? null : nominatedFor(state, id) };
  if (state.inHand) input.cue = cue;
  return input;
}

/**
 * Choose a stroke for the player to move. Returns
 * { kind: "pot" | "safety" | "choice", input, plan } where input goes to
 * playStroke (with aiming error already applied), or { kind: "choice",
 * choice } for decide().
 *
 * options.rng     random source (Math.random by default)
 * options.pause   async function awaited between simulations, to keep a page
 *                 responsive; omit to run synchronously
 */
export async function chooseStroke(state, level = LEVELS[1], options = {}) {
  const rng = options.rng ?? Math.random,
    pause = options.pause;
  const me = state.turn;
  if (state.awaiting === "respot-choice") return { kind: "choice", choice: "first" };
  let sims = 0;
  const run = async (input) => {
    if (pause && ++sims % 6 === 0) await pause();
    return playStroke(state, input);
  };

  // After the opponent's foul: play on, put them back in, or replace the balls.
  const answer = state.afterFoul;
  const cues = state.inHand ? placements(state) : [state.balls[CUE]];
  const targets = nominations(state);
  const seen = [];
  for (const cue of cues)
    for (const p of pots(state.balls, cue, targets, level.aim))
      seen.push({ ...p, cue });
  seen.sort((a, b) => b.chance - a.chance);
  const bestChance = seen[0]?.chance ?? 0;
  if (answer && !state.freeBall) {
    if (answer.miss && level.safety && bestChance < 0.5)
      return { kind: "choice", choice: "replace" };
    if (bestChance < level.nerve * 0.6 && level.position)
      return { kind: "choice", choice: "putback" };
  }

  // Attack: test the likeliest pots for pace and spin.
  const paces = level.position ? [0.16, 0.24, 0.34, 0.48, 0.66] : [0.22, 0.34];
  const spins = level.position
    ? [
        [0, 0],
        [-0.65, 0],
        [0.55, 0],
        [0, 0.6],
        [0, -0.6],
      ]
    : [[0, 0]];
  let attack = null;
  const tested = new Set();
  for (const p of seen) {
    if (tested.size >= level.tries) break;
    const key = p.id + "/" + p.pocket + "/" + p.cue.join();
    if (tested.has(key)) continue;
    tested.add(key);
    for (const pace of paces) {
      // Pace to reach the pocket with some to spare.
      const need = Math.min(1, pace + (p.reach + p.travel * 1.6) / 26000);
      for (const [top, side] of spins) {
        const input = makeInput(state, p.cue, p.angle, need, top, side, p.id);
        const r = await run(input);
        if (!r) continue;
        const ok =
          !r.next.last.foul &&
          r.result.potted.includes(p.id) &&
          r.next.turn === me;
        if (!ok) continue;
        const after = r.next;
        let leave = 0;
        if (level.position && !after.over) leave = threat(after, level.aim);
        const worth = value(p.id) + (after.over ? 10 : 0);
        const score = p.chance * (1 + worth * 0.08 + leave * 1.6) - (1 - p.chance) * 0.35;
        if (!attack || score > attack.score)
          attack = { score, chance: p.chance, input, plan: p, leave };
      }
      if (!level.position) break;
    }
  }

  const wantSafe =
    level.safety && (!attack || attack.chance < level.nerve || attack.score < 0.3);
  if (attack && !wantSafe) return finish("pot", attack.input, attack.plan);

  if (level.safety) {
    const safe = await safety(state, level, run, rng);
    if (safe && (!attack || safe.score > attack.score * 0.8))
      return finish("safety", safe.input, safe.plan);
  }
  if (attack) return finish("pot", attack.input, attack.plan);
  // Nothing found: roll up to the nearest ball on.
  const cue = state.inHand ? cues[0] ?? SPOTS[BROWN] : state.balls[CUE];
  const target = targets
    .map((id) => [id, Math.hypot(state.balls[id][0] - cue[0], state.balls[id][1] - cue[1])])
    .sort((a, b) => a[1] - b[1])[0];
  const id = target?.[0] ?? null;
  const angle = id == null ? 0 : Math.atan2(state.balls[id][1] - cue[1], state.balls[id][0] - cue[0]);
  return finish("safety", makeInput(state, cue, angle, 0.3, 0, 0, id), { id });

  function finish(kind, input, plan) {
    const noisy = { ...input };
    noisy.angle += gauss(rng) * level.aim;
    noisy.power = Math.min(1, Math.max(0.02, input.power * (1 + gauss(rng) * level.pace)));
    return { kind, input: noisy, plan, sims };
  }
}

async function safety(state, level, run, rng) {
  const me = state.turn,
    targets = nominations(state).filter((id) => state.balls[id]);
  const cues = state.inHand ? placements(state).slice(0, 6) : [state.balls[CUE]];
  let best = null;
  const budget = level.snooker ? 70 : 36;
  let tried = 0;
  // Thin contacts on the nearest balls on, from both sides, at a few paces.
  const order = [];
  for (const cue of cues)
    for (const id of targets) {
      const b = state.balls[id],
        d = Math.hypot(b[0] - cue[0], b[1] - cue[1]);
      order.push({ cue, id, d });
    }
  order.sort((a, b) => a.d - b.d);
  const fractions = [0.92, -0.92, 0.75, -0.75, 0.5, -0.5, 0];
  const paces = [0.14, 0.22, 0.32, 0.45];
  for (const { cue, id, d } of order.slice(0, 5)) {
    const b = state.balls[id],
      centre = Math.atan2(b[1] - cue[1], b[0] - cue[0]);
    for (const f of fractions) {
      const angle = centre + Math.asin(Math.min(0.99, (f * 2 * R) / Math.max(d, 2 * R + 1)));
      if (aimPath(state.balls, angle, cue).hit !== id) continue;
      for (const pace of paces) {
        if (tried++ >= budget) break;
        const input = makeInput(state, cue, angle, pace, 0, 0, id);
        const r = await run(input);
        if (!r) continue;
        const next = r.next;
        let score;
        if (next.last.foul) score = -5 - next.last.penalty * 0.2;
        else if (next.turn === me && !next.over) score = 1.2; // potted by chance
        else {
          const danger = threat(next, 0.003);
          score = 1 - danger * 1.4;
          const cueAt = next.balls[CUE];
          if (cueAt) {
            // Far from the balls on, close to a cushion.
            const ons = nominations(next).map((i) => next.balls[i]).filter(Boolean);
            const near = Math.min(...ons.map((p) => Math.hypot(p[0] - cueAt[0], p[1] - cueAt[1])));
            score += Math.min(0.35, near / 6000);
            const rail = Math.min(cueAt[0], LENGTH - cueAt[0], cueAt[1], WIDTH - cueAt[1]);
            if (rail < 3 * R) score += 0.12;
          }
          if (level.snooker && isSnookered(next)) score += 0.7;
        }
        if (!best || score > best.score)
          best = { score, input, plan: { id, safety: true } };
      }
    }
  }
  return best;
}

/** Which player goes first after the draw for a re-spotted black. */
export const drawLots = (rng = Math.random) => (rng() < 0.5 ? 0 : 1);


