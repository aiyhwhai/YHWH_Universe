import { garage } from "./paddock.js?v=8331fb8f8b4e";
import { activityBoost } from "./activity.js?v=bba53591caa6";
import { charm } from "./charms.js?v=77fbe68f92ee";
import { campaign } from "./campaign.js?v=f7ef59c5cd2b";
import { wild, tools, availableTool, ballMax } from "./wild.js?v=065088391fbe";
import { student } from "./academy.js?v=a25eea2b87de";
import { cast } from "./rules.js?v=b2eb0fcd8fb8";
const traits = ["Speed", "Accuracy", "Life", "Tennis", "Boost", "Jump"];
const base = [
  [5, 4, 5, 4, 6, 3],
  [7, 4, 3, 5, 5, 4],
  [5, 4, 4, 5, 3, 7],
  [4, 6, 4, 6, 4, 4],
  [5, 6, 3, 4, 6, 4],
  [4, 7, 4, 4, 6, 3],
  [5, 6, 3, 7, 3, 4],
  [6, 4, 4, 4, 5, 5],
  ...wild.map((w) => w.stats),
];
export const gear = [
  { name: "Comet runners", slot: "Boots", buff: { Speed: 2 }, cost: 25 },
  {
    name: "Sunbeam strings",
    slot: "Tool",
    buff: { Tennis: 2, Accuracy: 1 },
    cost: 35,
  },
  { name: "Cloud armour", slot: "Suit", buff: { Life: 2 }, cost: 40 },
  {
    name: "Stardust skates",
    slot: "Boots",
    buff: { Jump: 2, Speed: 1 },
    recipe: [2, 1],
  },
  {
    name: "Nova regulator",
    slot: "Tool",
    buff: { Boost: 2, Accuracy: 1 },
    recipe: [1, 3],
  },
  {
    name: "Orbit suit",
    slot: "Suit",
    buff: { Life: 1, Speed: 1, Boost: 1 },
    recipe: [4, 3],
  },
  {
    name: "Meteor racket",
    slot: "Tool",
    buff: { Accuracy: 2, Tennis: 3 },
    recipe: [5, 5],
  },
  {
    name: "Glacier snowboard",
    slot: "Snowboard",
    buff: { Carve: 2 },
    recipe: [2, 1],
    icon: "mountain",
    effect: "Quicker edge changes and wider gates",
  },
  {
    name: "Lagoon surfboard",
    slot: "Surfboard",
    buff: { Balance: 2 },
    recipe: [1, 2],
    icon: "wave",
    effect: "Steadier on the wave and better pearl reach",
  },
  {
    name: "Petal bells",
    slot: "Chime",
    buff: { Echo: 2 },
    recipe: [2, 1],
    icon: "spark",
    effect: "Longer light and sound cues in Echo Bloom",
  },
  {
    name: "Halo shield",
    slot: "Shield",
    buff: { Guard: 1, Life: 1 },
    recipe: [2, 2],
    icon: "guard",
    effect: "Extra protection in Nova Bounce and Lyra",
  },
  {
    name: "Rally racket",
    slot: "Tool",
    buff: { Tennis: 1, Accuracy: 1 },
    cost: 18,
    icon: "ball",
    effect: "Longer reach and easier shot timing",
  },
  {
    name: "Storm fins",
    slot: "Drive",
    buff: { Boost: 1, Speed: 1 },
    recipe: [2, 2],
    icon: "bolt",
    effect: "Quicker racing and flight recharge",
  },
  {
    name: "Jump springs",
    slot: "Boots",
    buff: { Spring: 1, Jump: 2 },
    recipe: [2, 1],
    icon: "warp",
    effect: "Extra lift in Comet Capers and Nova Bounce",
  },
  {
    name: "Glider snowboard",
    slot: "Snowboard",
    buff: { Carve: 1 },
    cost: 18,
    icon: "mountain",
  },
  {
    name: "Foam surfboard",
    slot: "Surfboard",
    buff: { Balance: 1 },
    cost: 18,
    icon: "wave",
  },
];
export function upgradeCost(bag, id) {
  const rank = bag.ranks[id];
  if (!gear[id] || !rank || rank === 3) return;
  return {
    wool: rank + 1,
    ore: rank,
    can: bag.parts[0] > rank && bag.parts[1] >= rank,
  };
}
export function upgrade(bag, id) {
  const cost = upgradeCost(bag, id);
  if (!cost?.can) return false;
  bag.parts[0] -= cost.wool;
  bag.parts[1] -= cost.ore;
  bag.ranks[id]++;
  return true;
}
export function inventory(data = {}) {
  const safe = (n) => Number.isSafeInteger(n) && n >= 0;
  const bag = {
    garage: garage(data.garage),
    caught: wild
      .filter((w) => Array.isArray(data.caught) && data.caught.includes(w.key))
      .map((w) => w.key),
    balls: safe(data.balls) ? Math.min(ballMax, data.balls) : ballMax,
    temple: campaign(data.temple),
    blades: [0, 1, 2].map((i) =>
      safe(data.blades?.[i]) ? Math.min(data.blades[i], 3) : 0,
    ),
    credits: safe(data.credits) ? data.credits : 30,
    parts: [0, 1].map((i) =>
      safe(data.parts?.[i]) ? data.parts[i] : [2, 1][i],
    ),
    owned: gear.map((_, i) => i).filter((i) => data.owned?.includes?.(i)),
    ranks: gear.map((_, k) =>
      data.owned?.includes?.(k)
        ? safe(data.ranks?.[k])
          ? Math.min(3, Math.max(1, data.ranks[k]))
          : 1
        : 0,
    ),
    pilots: cast.map((_, i) => {
      const p = data.pilots?.[i];
      return {
        carry: tools.map((set, j) =>
          set[p?.carry?.[j]] && Number.isInteger(p.carry[j]) ? p.carry[j] : 0,
        ),
        academy: student(p?.academy),
        xp: safe(p?.xp) ? p.xp : 0,
        slots: Object.fromEntries(
          gear.flatMap((g, k) =>
            data.owned?.includes?.(k) && p?.slots?.[g.slot] === k
              ? [[g.slot, k]]
              : [],
          ),
        ),
      };
    }),
  };
  if (bag.temple.stages[2].won) bag.blades[2] = Math.max(1, bag.blades[2]);
  for (const p of bag.pilots)
    p.carry = p.carry.map((k, j) => (availableTool(bag, tools[j][k]) ? k : 0));
  return bag;
}
export function stats(bag, index) {
  const p = bag.pilots[index],
    level = Math.min(10, 1 + Math.floor(p.xp / 60));
  const out = {
    level,
    sword: bag.blades[p.carry[0] - 3] || 0,
    training: p.academy.ranks,
  };
  const bonusStats = activityBoost(cast[index][0]);
  [...traits, "Carve", "Balance", "Echo", "Guard", "Spring"].forEach(
    (name, i) => {
      const trained =
        i >= traits.length ? 0 : Math.floor((level - 1 + (i % 3)) / 3);
      const bonus = Object.values(p.slots).reduce(
        (sum, k) =>
          sum +
          (gear[k].buff[name]
            ? gear[k].buff[name] +
              (Object.keys(gear[k].buff)[0] === name ? bag.ranks[k] - 1 : 0)
            : 0),
        0,
      );
      out[name] =
        (base[index][i] || 0) + trained + bonus + (bonusStats[name] || 0);
    },
  );
  return out;
}
export function award(bag, index, xp, credits, fibre, ore) {
  bag.pilots[index].xp += xp;
  bag.credits += credits;
  bag.parts[0] += fibre;
  bag.parts[1] += ore;
}
export function acquire(bag, index, id) {
  const g = gear[id],
    slots = bag.pilots[index].slots;
  if (!g) return false;
  if (bag.owned.includes(id)) {
    if (slots[g.slot] === id) delete slots[g.slot];
    else slots[g.slot] = id;
    return true;
  }
  if (g.recipe) {
    if (g.recipe.some((n, k) => bag.parts[k] < n)) return false;
    g.recipe.forEach((n, k) => (bag.parts[k] -= n));
  } else {
    if (bag.credits < g.cost) return false;
    bag.credits -= g.cost;
  }
  bag.owned.push(id);
  bag.ranks[id] = 1;
  slots[g.slot] = id;
  return true;
}
export function statPanel(bag, i) {
  const p = bag.pilots[i],
    values = stats(bag, i);
  return (
    '<div class="pilotCard"><img alt="" src="img/' +
    cast[i][2] +
    '"><div><strong>' +
    cast[i][1] +
    " · Lv " +
    values.level +
    "</strong><br>" +
    p.xp +
    " XP · " +
    (values.level === 10 ? "Max level" : 60 - (p.xp % 60) + " to level up") +
    '</div></div><div class="traits">' +
    [
      ...traits,
      ...["Carve", "Balance", "Echo", "Guard", "Spring"].filter(
        (k) => values[k],
      ),
    ]
      .map(
        (key) =>
          "<div>" +
          key +
          " <b>" +
          values[key] +
          '</b><meter min="0" max="16" value="' +
          values[key] +
          '"></meter></div>',
      )
      .join("") +
    "</div>"
  );
}
export function kitPanel(bag, i, tab) {
  const p = bag.pilots[i];
  const bonuses = Object.entries(activityBoost(cast[i][0]))
    .map(([k, n]) => "+" + n + " " + k)
    .join(" · ");
  const labels = { profile: "Skills", shop: "Store", craft: "Craft" };
  const nav =
    '<div class="kitnav">' +
    Object.keys(labels)
      .map(
        (k) =>
          '<button aria-pressed="' +
          (k === tab) +
          '" data-panel="' +
          k +
          '">' +
          labels[k] +
          "</button>",
      )
      .join("") +
    "</div>";
  const balance =
    '<div class="wallet">★ ' +
    bag.credits +
    " candy credits · " +
    bag.parts[0] +
    " wool · " +
    bag.parts[1] +
    " ore</div>";
  const rows = gear
    .map((g, id) => {
      const have = bag.owned.includes(id),
        eq = p.slots[g.slot] === id;
      if (tab === "profile" ? !have : tab === "shop" ? g.recipe : !g.recipe)
        return "";
      const cost = g.cost
        ? g.cost + " credits"
        : g.recipe[0] + " wool + " + g.recipe[1] + " ore";
      const can =
        have ||
        (g.cost
          ? bag.credits >= g.cost
          : g.recipe.every((n, k) => bag.parts[k] >= n));
      const costUp = upgradeCost(bag, id);
      const mark =
        g.icon ||
        ["warp", "ball", "guard", "spark", "bolt", "star", "ball"][id];
      const rank = bag.ranks[id];
      return (
        '<div class="item crafted ' +
        (eq ? "worn" : "") +
        '"><div><strong>' +
        charm(mark) +
        g.name +
        "</strong> · " +
        (have ? "Rank " + rank : g.slot) +
        "<br>" +
        Object.entries(g.buff)
          .map(([k, n], i) => "+" + (n + (!i && rank ? rank - 1 : 0)) + " " + k)
          .join(" · ") +
        (g.effect ? "<small>" + g.effect + "</small>" : "") +
        (have ? "" : "<br>" + cost) +
        '</div><button data-panel="kit-' +
        tab +
        "-" +
        id +
        '" ' +
        (can ? "" : "disabled") +
        ">" +
        (have ? (eq ? "Remove" : "Equip") : g.cost ? "Buy" : "Craft") +
        "</button>" +
        (costUp
          ? '<button class="upgrade" data-panel="upgrade-' +
            tab +
            "-" +
            id +
            '" ' +
            (costUp.can ? "" : "disabled") +
            ">Upgrade · " +
            costUp.wool +
            " wool + " +
            costUp.ore +
            " ore</button>"
          : "") +
        "</div>"
      );
    })
    .join("");
  return (
    nav +
    balance +
    '<button data-panel="garage">Vehicle workshop · Sheep for Speed</button>' +
    (tab === "profile"
      ? statPanel(bag, i)
      : "<strong>Equipping for " + cast[i][1] + "</strong>") +
    (tab === "profile"
      ? '<button data-panel="activity">My activity · ' +
        (bonuses || "Train with phone motion") +
        "</button>"
      : "") +
    (rows || "<p>Visit the store or craft your first item.</p>") +
    "<p>Finish missions, gather crystals and find hidden eggs for XP and supplies. Pilots train separately and share gear. One item per slot. Purchases and crafts equip immediately. Candy credits are earned in play and have no cash value.</p>" +
    (tab === "profile"
      ? "<p>Speed helps running and racing. Accuracy widens ring and return timing windows. Life protects you on the circuit. Tennis improves reach. Boost shortens recharge. Jump adds height.</p>"
      : "")
  );
}
