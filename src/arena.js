import { advantage, battle, power, turn } from "./wild.js?v=0e6cf870bbcc";
import { cast } from "./rules.js?v=095544fbc059";
import { stats } from "./progression.js?v=2fa8b016b81d";

export const plays = ["tap", "power", "rest"];
const fighter = (i, gear) => ({
  i,
  gear,
  sp: power(i),
  hp: 100,
  cool: 0,
  rest: 0,
  bonus: 0,
  weak: 0,
});
export const friendlyTeam = (me, rival) => [
  fighter(me.p, me.gear),
  fighter(rival.p, rival.gear),
];
// Resolve simultaneously. Both clients use the same order-independent rules.
// A round can be reconstructed after packet loss from the two move lists.
export function resolve(players, moves, round) {
  const sides = players.map((p, i) => {
    const act = plays[moves[i]];
    if (!act || (act === "power" && p.cool) || (act === "rest" && p.rest))
      return null;
    const fx = act === "power" ? p.sp.effect : "",
      other = players[1 - i];
    let hit = act === "rest" ? 0 : 16 + p.bonus;
    if (act === "power")
      hit +=
        7 +
        [0, 2, 4, 2, 3, 4][p.gear[0]] +
        (advantage(p.sp.type, other.sp.type)
          ? 5
          : advantage(other.sp.type, p.sp.type)
            ? -3
            : 0) +
        (fx === "burst" ? 8 : 0);
    return {
      act,
      fx,
      hit,
      block: act === "rest" ? 0.25 : fx === "shield" ? 0.3 : 1,
    };
  });
  if (sides.some((x) => !x)) return null;
  const events = players.map((p, i) => {
    const { act, fx, block } = sides[i],
      foe = sides[1 - i];
    const heal = Math.min(
      100 - p.hp,
      act === "rest"
        ? p.gear[1] === 0 || p.gear[1] === 3
          ? 18
          : 13
        : fx === "drain"
          ? 10
          : 0,
    );
    const damage = Math.max(
      0,
      Math.round(
        foe.hit *
          block *
          (fx === "stun" ? 0.35 : p.weak || fx === "slow" ? 0.6 : 1),
      ) - (p.gear[1] === 2 ? 3 : 0),
    );
    p.cool = act === "power" ? 2 : Math.max(0, p.cool - 1);
    p.rest = act === "rest" ? 3 : Math.max(0, p.rest - 1);
    p.bonus = fx === "echo" ? 11 : act === "rest" ? p.bonus : 0;
    p.weak = fx === "slow" ? 1 : Math.max(0, p.weak - 1);
    const loss = Math.min(p.hp + heal, damage);
    p.hp += heal - loss;
    return { act, heal, loss };
  });
  const [a, b] = players;
  const result =
    a.hp && b.hp && round < 24
      ? ""
      : a.hp === b.hp
        ? "draw"
        : a.hp > b.hp
          ? "win"
          : "lost";
  return {
    ...events[0],
    rival: {
      name:
        sides[1].act === "power"
          ? b.sp.move
          : sides[1].act === "rest"
            ? "Brace"
            : "Bop",
    },
    damage: events[1].loss,
    enemyHeal: events[1].heal,
    result,
  };
}
export function duel(link, me) {
  const pair = friendlyTeam(me, link.peer),
    [a, b] = pair;
  const foe = {
    index: b.i,
    health: 100,
    name: cast[b.i][1],
    type: b.sp.type,
    level: 1,
    move: b.sp.move,
    effect: b.sp.effect,
    wool: b.sp.wool || "#ffaecb",
  };
  const s = {
    i: a.i,
    gear: a.gear,
    special: a.sp,
    w: foe,
    hp: 100,
    max: 100,
    foe: 100,
    turn: 1,
    cool: 0,
    rest: 0,
    result: "",
    stats: { level: 1 },
  };
  const mine = (link.data = []);
  function submit(act) {
    const n = plays.indexOf(act);
    if (
      s.result ||
      n < 0 ||
      mine.length === s.turn ||
      (n === 1 && s.cool) ||
      (n === 2 && s.rest)
    )
      return;
    mine.push(n);
    link.wake();
  }
  function read() {
    if (s.result || mine.length < s.turn || link.remote.length < s.turn) return;
    const k = s.turn - 1;
    const event = resolve(pair, [mine[k], link.remote[k]], s.turn);
    if (!event) return;
    Object.assign(s, {
      hp: a.hp,
      foe: b.hp,
      cool: a.cool,
      rest: a.rest,
      bonus: a.bonus,
      weak: a.weak,
      turn: s.turn + 1,
      result: event.result,
    });
    return event;
  }
  return { s, submit, read, waiting: () => mine.length === s.turn };
}

const pilotState = ({
  i,
  stats,
  gear,
  special,
  max,
  hp,
  cool,
  rest,
  bonus,
  weak,
  guard,
}) => ({ i, stats, gear, special, max, hp, cool, rest, bonus, weak, guard });
export function bench(s, bag) {
  const pool = cast
    .map(([key], i) => i)
    .filter((i) => bag.caught.includes(cast[i][0]) && i !== s.i);
  if (s.i >= 8) pool.push(0);
  const slots = new Map();
  for (const i of pool)
    slots.set(
      i,
      pilotState(battle(i, stats(bag, i), s.w, bag.pilots[i].carry, 0)),
    );
  const original = s.i;
  function swap(i) {
    if (s.result || !slots.has(i) || (s.swapWait || 0) > 0) return;
    // Only two reserves can enter one encounter, with no free HP reset.
    if (!used.has(i) && used.size >= 3) return;
    const next = slots.get(i);
    slots.delete(i);
    slots.set(s.i, pilotState(s));
    used.add(i);
    Object.assign(s, next);
    const action = turn(s, "tag");
    s.swapWait = 2;
    return action;
  }
  const used = new Set([original]);
  return { slots, allowed: (i) => used.has(i) || used.size < 3, swap };
}
export function preview(s, act) {
  const tmp = { ...s },
    out = turn(tmp, act);
  return out
    ? { ...out, remaining: tmp.foe, ko: tmp.result === "fainted" }
    : null;
}
