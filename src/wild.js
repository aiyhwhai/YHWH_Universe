import { blades } from "./campaign.js?v=f7ef59c5cd2b";
import { worlds } from "./space.js?v=c34197377331";
// Stable keys back the collection. Keep the starter and guest indices in order.
export const islands = [
  {
    name: "Dewdrop Downs",
    x: -57,
    z: -61,
    tint: "#41daba",
    rim: "#157f94",
    tree: "bud",
  },
  {
    name: "Cinder Vale",
    x: 57,
    z: -61,
    tint: "#ffa16b",
    rim: "#aa3569",
    tree: "flame",
  },
  {
    name: "Honeycomb Haven",
    x: -57,
    z: 61,
    tint: "#ffd958",
    rim: "#e77755",
    tree: "hive",
  },
  {
    name: "Twilight Hollow",
    x: 57,
    z: 61,
    tint: "#a89afd",
    rim: "#5a45a1",
    tree: "moon",
  },
];
export const shrine = {
  name: "Lyra · Chapters",
  x: 0,
  z: 286,
  tint: "#6de6cf",
  rim: "#315aa5",
  tree: "temple",
};
export const havens = [...islands, shrine];
export const havenAt = (x, z) =>
  havens.find((h) => Math.hypot(x - h.x, z - h.z) < 14);
export const roadAt = (x, z) =>
  (Math.abs(x) >= 23 &&
    Math.abs(x) <= 57 &&
    Math.abs(Math.abs(z) - 25) < 1.76) ||
  (Math.abs(Math.abs(x) - 57) < 1.76 && Math.abs(z) >= 25 && Math.abs(z) <= 61);
export const elements = ["Spark", "Mist", "Bloom"];
export const effects = {
  stun: "Dazes the rival and cancels its next strike.",
  drain: "Restores half the damage as HP.",
  shield: "Reduces the next hit by 70%.",
  burst: "Deals extra damage. Can knock out a weakened rival.",
  echo: "Makes the next attack stronger.",
  slow: "Cuts the next two hits in half.",
};
const entries = [
  [
    "bonbon",
    "Bonbon",
    "Candy Kingdom",
    5.9,
    4.7,
    "#ff96c6",
    "#f51f74",
    "bow",
    2,
    "Candy Kiss",
    "drain",
    1,
    [6, 5, 4, 4, 4, 6],
  ],
  [
    "sleet",
    "Sleet",
    "Frost Forest",
    -25.6,
    -25.5,
    "#a4eaff",
    "#147ff6",
    "ice",
    1,
    "Glacier Bell",
    "slow",
    2,
    [4, 6, 6, 5, 3, 4],
  ],
  [
    "berry",
    "Berrybud",
    "Candy Grove",
    -25.6,
    24,
    "#b8ef78",
    "#43b928",
    "leaf",
    2,
    "Berry Bounce",
    "echo",
    2,
    [6, 4, 4, 4, 5, 7],
  ],
  [
    "quartz",
    "Quartz",
    "Crystal Mine",
    25.8,
    24,
    "#d1a5ff",
    "#883dff",
    "gem",
    0,
    "Prism Rush",
    "shield",
    3,
    [4, 6, 6, 4, 5, 5],
  ],
  [
    "kip",
    "Kip",
    islands[0].name,
    -57,
    -62,
    "#84eee1",
    "#265ec7",
    "fins",
    1,
    "Tidal Spin",
    "drain",
    3,
    [6, 6, 4, 6, 5, 3],
  ],
  [
    "flare",
    "Emberhorn",
    islands[1].name,
    57,
    -62,
    "#ff9861",
    "#ff342b",
    "flame",
    0,
    "Solar Stampede",
    "burst",
    4,
    [7, 4, 5, 3, 7, 4],
  ],
  [
    "buzz",
    "Bumble",
    islands[2].name,
    -57,
    60,
    "#ffd95b",
    "#803342",
    "bee",
    2,
    "Honey Hush",
    "stun",
    3,
    [7, 5, 3, 6, 6, 3],
  ],
  [
    "bat",
    "Velvet",
    islands[3].name,
    57,
    60,
    "#9c87de",
    "#ff54da",
    "bat",
    1,
    "Midnight Veil",
    "shield",
    4,
    [5, 6, 5, 4, 6, 5],
  ],
  [
    "lune",
    "Lunelle",
    worlds[0].name,
    -93,
    -149,
    "#dce4ff",
    "#7170fc",
    "moon",
    1,
    "Moon Waltz",
    "echo",
    4,
    [6, 7, 4, 5, 4, 5],
  ],
  [
    "storm",
    "Jolt",
    worlds[1].name,
    88,
    -154,
    "#ffda88",
    "#ee5627",
    "thunder",
    0,
    "Thunder Hooves",
    "stun",
    5,
    [7, 5, 4, 4, 7, 4],
  ],
  [
    "coral",
    "Coraline",
    worlds[2].name,
    191,
    36,
    "#ffa2a7",
    "#f84d85",
    "coral",
    2,
    "Reef Ripple",
    "slow",
    5,
    [4, 7, 4, 7, 5, 5],
  ],
  [
    "nova",
    "Supernova",
    worlds[7].name,
    -232,
    -217,
    "#807afa",
    "#42f9fc",
    "orbit",
    0,
    "Stellar Flare",
    "burst",
    6,
    [6, 6, 5, 5, 6, 5],
  ],
];
export const wild = entries.map(
  (
    [
      key,
      name,
      place,
      x,
      z,
      wool,
      color,
      look,
      type,
      move,
      effect,
      level,
      stats,
    ],
    i,
  ) => ({
    key,
    name,
    place,
    x,
    z,
    wool,
    color,
    look,
    type,
    move,
    effect,
    level,
    stats,
    index: i + 8,
    health: 52 + level * 9,
  }),
);
export const creature = Object.fromEntries(wild.map((w) => [w.key, w]));
const starter = [
  [0, "Bolt Dance", "stun"],
  [2, "Confetti Wave", "echo"],
  [1, "Dizzy Dash", "burst"],
  [1, "Cocoa Cloud", "drain"],
  [0, "Orbit Guard", "shield"],
  [1, "Chill Circuit", "slow"],
  [0, "Sunbeam", "burst"],
  [2, "Bass Bloom", "drain"],
];
export const power = (i) =>
  i < 8
    ? { type: starter[i][0], move: starter[i][1], effect: starter[i][2] }
    : wild[i - 8];
export const canPilot = (bag, i) =>
  Number.isInteger(i) &&
  i >= 0 &&
  (i < 8 || (!!wild[i - 8] && bag.caught.includes(wild[i - 8].key)));
export const tools = [
  [
    {
      name: "Star wand",
      text: "Fires a bright star in the shrine.",
      id: "wand",
    },
    {
      name: "Moon crescent",
      text: "A returning arc that can hit twice. Adds 4 signature damage.",
      id: "moon",
      need: 2,
    },
    {
      name: "Sun sceptre",
      text: "Three rays at once. Adds 7 signature damage.",
      id: "sun",
      shrine: true,
    },
    ...blades,
  ],
  [
    {
      name: "Dew flask",
      text: "Recover 2 hearts once per room. Stronger battle healing.",
      id: "flask",
    },
    {
      name: "Firefly lantern",
      text: "Light the room to stun nearby creatures. +12% catch chance.",
      id: "lantern",
      need: 1,
    },
    {
      name: "Prism ward",
      text: "A temporary protective bubble. Absorbs 3 damage per turn.",
      id: "ward",
      need: 4,
    },
    {
      name: "Phoenix charm",
      id: "charm",
      text: "Recover 3 hearts and gain a short shield. Rest restores 32 HP in wild battles.",
      realm: 1,
      source: "Clear Ember Vault",
    },
    {
      name: "Eclipse compass",
      id: "compass",
      text: "Freeze the room and recharge Nova. +16% wild catch chance.",
      realm: 3,
      source: "Clear Eclipse Spire",
    },
  ],
];
export const availableTool = (bag, g) =>
  g.blade !== undefined
    ? bag.blades[g.blade] > 0
    : g.realm
      ? bag.temple.stages[g.realm].won
      : g.shrine
        ? bag.temple.won
        : bag.caught.length >= (g.need || 0);
export const ballMax = 5;
export const advantage = (a, b) => (a + 1) % 3 === b;
export function battle(i, stats, w, gear, balls) {
  const max = 66 + stats.Life * 6 + stats.level * 2;
  return {
    i,
    stats,
    gear,
    w,
    balls,
    special: power(i),
    max,
    hp: max,
    foe: w.health,
    turn: 1,
    cool: 0,
    rest: 0,
    bonus: 0,
    weak: 0,
    guard: 0,
    result: "",
    misses: 0,
  };
}
export const catchLine = (s) => Math.floor(s.w.health * 0.3);
export function chance(s) {
  const ratio = s.foe / s.w.health;
  if (!s.foe || s.foe > catchLine(s)) return 0;
  if (ratio <= 0.1 || s.misses >= 1 || s.focus) return 100;
  return Math.min(
    98,
    Math.round(
      98 -
        ratio * 120 +
        s.stats.Accuracy * 2 +
        (s.gear[1] === 1 ? 12 : s.gear[1] === 4 ? 16 : 0),
    ),
  );
}
export function intent(s) {
  const big = (s.turn + s.w.level) % 3 === 0,
    hit = 6 + s.w.level * 2;
  return {
    big,
    name: big ? s.w.move : "Cloud bump",
    damage: big ? hit + 8 : hit,
  };
}
export function ready(s, act) {
  if (s.result) return false;
  return (
    act === "tap" ||
    act === "tag" ||
    (act === "power" && !s.cool) ||
    (act === "rest" && !s.rest) ||
    (act === "catch" && s.balls > 0 && chance(s) > 0)
  );
}
export function turn(s, act, random = Math.random) {
  if (!ready(s, act)) return null;
  const before = s.foe,
    hp = s.hp,
    rival = intent(s),
    sp = s.special;
  const out = {
    act,
    rival,
    damage: 0,
    loss: 0,
    heal: 0,
    stun: false,
    note: "",
  };
  const block = act === "rest" || act === "tag";
  s.swapWait = Math.max(0, (s.swapWait || 0) - 1);
  s.cool = Math.max(0, s.cool - 1);
  s.rest = Math.max(0, s.rest - 1);
  if (act === "catch") {
    s.balls--;
    if (random() * 100 < chance(s)) {
      s.result = "caught";
      return out;
    }
    s.misses++;
    out.note = "Broke free! Next throw is certain.";
  } else if (act === "rest") {
    s.rest = 2;
    s.hp = Math.min(
      s.max,
      s.hp + 18 + (s.gear[1] === 0 ? 10 : s.gear[1] === 3 ? 14 : 0),
    );
  } else if (act !== "tag") {
    let damage = 12 + Math.floor(s.stats.Speed / 3) + s.bonus;
    s.bonus = 0;
    if (act === "power") {
      damage +=
        9 +
        s.stats.level +
        [0, 4, 7, 3, 5, 7][s.gear[0]] +
        2 * (s.stats.sword || 0);
      s.cool = 2;
      if (advantage(sp.type, s.w.type)) {
        damage += 6;
        out.note = "Element bonus!";
      } else if (advantage(s.w.type, sp.type)) damage -= 4;
      if (sp.effect === "burst") damage += 9;
      if (sp.effect === "drain")
        s.hp = Math.min(s.max, s.hp + Math.floor(damage / 2));
      if (sp.effect === "echo") s.bonus = 10;
      if (sp.effect === "slow") s.weak = 2;
      if (sp.effect === "shield") s.guard = 1;
      out.stun = sp.effect === "stun";
    }
    damage = Math.max(2, damage - (s.armour || 0));
    s.armour = 0;
    s.foe = Math.max(act === "tap" ? 1 : 0, s.foe - damage);
  }
  out.damage = before - s.foe;
  out.heal = s.hp - hp;
  if (!s.foe) {
    s.result = "fainted";
    return out;
  }
  if (!out.stun) {
    let loss = rival.damage + (s.fury || 0);
    s.fury = 0;
    if (rival.big) {
      const fx = s.w.effect;
      if (fx === "drain" && !(act === "rest" && before <= catchLine(s)))
        s.foe = Math.min(s.w.health, s.foe + 4);
      if (fx === "echo") s.fury = 7;
      if (fx === "shield" || fx === "slow") s.armour = 5;
      if (fx === "burst") loss += 4;
      if (fx === "stun" && !block) s.cool = Math.max(1, s.cool);
    }
    if (s.weak) {
      loss *= 0.5;
      s.weak--;
    }
    if (s.guard) {
      loss *= 0.3;
      s.guard--;
    }
    s.hp = Math.max(
      0,
      s.hp -
        Math.max(
          0,
          Math.round(loss * (block ? 0.18 : 1)) - (s.gear[1] === 2 ? 3 : 0),
        ),
    );
  }
  // A well-timed brace gives exactly one throw window after the rival acts.
  s.focus =
    act === "rest" && rival.big && s.foe <= catchLine(s) && !!s.hp && !!s.balls;
  if (s.focus) out.note = "Perfect brace · next throw 100%";
  out.loss = hp + out.heal - s.hp;
  if (!s.hp) s.result = "lost";
  s.turn++;
  return out;
}
export function recordCatch(bag, s) {
  if (s.result !== "caught" || bag.caught.includes(s.w.key)) return false;
  bag.caught.push(s.w.key);
  return true;
}
