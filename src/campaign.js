import { gearBadge } from "./charms.js?v=77fbe68f92ee";
export const realms = [
  {
    name: "Sunken Shrine",
    boss: "Crown of Lyra",
    color: "#55dfe8",
    song: [2, 0, 1],
    tiles: [
      [-3, -1.3],
      [3, -1.3],
    ],
    timer: 1.6,
    reward: "Sun sceptre",
    hint: "Find three seals to reach the Crown.",
  },
  {
    name: "Ember Vault",
    boss: "Cinder Regent",
    color: "#ff835e",
    song: [0, 1, 2, 1],
    tiles: [
      [-3.4, 1.3],
      [3.5, -2.8],
    ],
    timer: 1.55,
    reward: "Phoenix charm",
    hint: "Dodge rings of embers. Roll diagonally across the switches.",
  },
  {
    name: "Glacier Keep",
    boss: "Rimewing",
    color: "#65baff",
    song: [1, 2, 0, 2, 1],
    tiles: [
      [-3.6, -2.9],
      [3.7, 1.7],
    ],
    timer: 1.52,
    reward: "Aurora sword",
    hint: "Twin waves cross the arena. Use Nova to clear them.",
  },
  {
    name: "Eclipse Spire",
    boss: "The Night Weaver",
    color: "#e891ff",
    song: [1, 0, 2, 0, 1, 2],
    tiles: [
      [-4.5, -1],
      [4.5, -1],
    ],
    timer: 1.54,
    reward: "Eclipse compass",
    hint: "The guardian twists its waves. Save your roll for the long crossing.",
  },
];
export function campaign(data) {
  let open = true;
  const stages = realms.map((_, i) => {
    const v = i ? data?.stages?.[i] : data;
    const won = open && v?.won === true;
    const keys = open
      ? [1, 2, 3].filter(
          (k) => won || (Array.isArray(v?.keys) && v.keys.includes(k)),
        )
      : [];
    open = won;
    return { won, keys };
  });
  const selected =
    Number.isInteger(data?.selected) &&
    data.selected > 0 &&
    data.selected < realms.length &&
    stages[data.selected - 1].won
      ? data.selected
      : 0;
  return { ...stages[0], stages, selected };
}
export const checkpoint = (t, i) => (i ? t.stages[i] : t);
export const unlocked = (t, i) =>
  Number.isInteger(i) &&
  i >= 0 &&
  i < realms.length &&
  (!i || checkpoint(t, i - 1).won);
export function remember(t, i, keys, complete = false) {
  if (!unlocked(t, i)) return false;
  const st = checkpoint(t, i);
  st.keys = [...new Set([...st.keys, ...keys])];
  const first = complete && st.keys.length === 3 && !st.won;
  if (first) st.won = true;
  if (!i) t.stages[0] = { keys: [...t.keys], won: t.won };
  return first;
}

export const blades = [
  {
    name: "Comet sword",
    text: "Twin waves of starlight.",
    id: "comet",
    blade: 0,
    source: "Forge with 2 wool and 1 ore",
  },
  {
    name: "Crystal sword",
    text: "A piercing beam of ice.",
    id: "crystal",
    blade: 1,
    source: "Find the Crystal Mine relic",
  },
  {
    name: "Aurora sword",
    text: "A three-way volley of light.",
    id: "aurora",
    blade: 2,
    source: "Clear Glacier Keep",
  },
];
export function swordRank(bag, i) {
  return bag.blades[i - 3] || 0;
}
export function recipe(bag, i) {
  const n = bag.blades[i];
  if (!blades[i] || n === 3 || (!n && i !== 0)) return null;
  const wool = 2 + n,
    ore = 1 + 2 * n;
  return { wool, ore, can: bag.parts[0] >= wool && bag.parts[1] >= ore };
}
export function forge(bag, i, pilot) {
  const cost = recipe(bag, i);
  if (!cost?.can || !bag.pilots[pilot]) return false;
  bag.parts[0] -= cost.wool;
  bag.parts[1] -= cost.ore;
  bag.blades[i]++;
  bag.pilots[pilot].carry[0] = i + 3;
  return true;
}
export function forgeMenu(bag) {
  return (
    `<div class="wallet">${bag.parts[0]} wool · ${bag.parts[1]} ore</div>
 <p>Find materials around the islands and in wild battles. Forging equips your active pilot. Each rank speeds up casting in Lyra and adds 2 damage to your wild signature move.</p>` +
    blades
      .map((blade, i) => {
        const n = bag.blades[i],
          cost = recipe(bag, i);
        const action = n === 3 ? "Mastered" : n ? "Upgrade" : "Forge";
        return `<div class="item forgeBlade">${gearBadge(blade.id)}<div><strong>${blade.name} · ${n ? "Rank " + n : "Locked"}</strong><div class="rankDots" aria-hidden="true">${[1, 2, 3].map((step) => (step <= n ? "<b></b>" : "<i></i>")).join("")}</div>${blade.text}<br>${cost ? cost.wool + " wool + " + cost.ore + " ore" : n ? "Maximum rank" : blade.source}</div>${cost ? `<button data-panel="forge-${i}" ${cost.can ? "" : "disabled"}>${action}</button>` : n ? "" : `<button data-panel="${i === 1 ? "isle-7" : "shrine"}">Travel</button>`}</div>`;
      })
      .join("") +
    '<button data-panel="carry">Gear</button><button data-panel="craft">Workshop</button>'
  );
}
