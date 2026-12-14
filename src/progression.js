import { campaign } from "./campaign.js?v=8502511ddb53";
import { wild, tools, availableTool, ballMax } from "./wild.js?v=4f457b9dee82";
import { student } from "./academy.js?v=a25eea2b87de";
import { cast } from "./rules.js?v=579086497c27";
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
];
export function inventory(data = {}) {
  const safe = (n) => Number.isSafeInteger(n) && n >= 0;
  const bag = {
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
  traits.forEach((name, i) => {
    const trained = Math.floor((level - 1 + (i % 3)) / 3);
    const bonus = Object.values(p.slots).reduce(
      (sum, k) => sum + (gear[k].buff[name] || 0),
      0,
    );
    out[name] = base[index][i] + trained + bonus;
  });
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
    traits
      .map(
        (key) =>
          "<div>" +
          key +
          " <b>" +
          values[key] +
          '</b><meter min="0" max="13" value="' +
          values[key] +
          '"></meter></div>',
      )
      .join("") +
    "</div>"
  );
}
export function kitPanel(bag, i, tab) {
  const p = bag.pilots[i];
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
      return (
        '<div class="item"><div><strong>' +
        g.name +
        "</strong> · " +
        g.slot +
        "<br>" +
        Object.entries(g.buff)
          .map(([k, n]) => "+" + n + " " + k)
          .join(" · ") +
        (have ? "" : "<br>" + cost) +
        '</div><button data-panel="kit-' +
        tab +
        "-" +
        id +
        '" ' +
        (can ? "" : "disabled") +
        ">" +
        (have ? (eq ? "Remove" : "Equip") : g.cost ? "Buy" : "Craft") +
        "</button></div>"
      );
    })
    .join("");
  return (
    nav +
    balance +
    (tab === "profile"
      ? statPanel(bag, i)
      : "<strong>Equipping for " + cast[i][1] + "</strong>") +
    (rows || "<p>Visit the store or craft your first item.</p>") +
    "<p>Finish missions, gather crystals and find hidden eggs for XP and supplies. Pilots train separately and share gear. One item per slot. Purchases and crafts equip immediately. Candy credits are earned in play and have no cash value.</p>" +
    (tab === "profile"
      ? "<p>Speed helps running and racing. Accuracy widens ring and return timing windows. Life protects you on the circuit. Tennis improves reach. Boost shortens recharge. Jump adds height.</p>"
      : "")
  );
}
