export const mint = "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump";
export const places = [
  {
    name: "Candy Kingdom",
    who: "GodSheep",
    style: "god",
    color: "#ffad27",
    picture: "yhwh",
    speech:
      "Never let hard times humble us! Three starlights fell into the rooms beyond the rainbow. Can you bring them back?",
  },
  {
    name: "Cinema",
    who: "Cool Sheep",
    style: "coat",
    color: "#ff5385",
    picture: "album-coat",
    speech:
      "I saved you a seat! Pick a short film at the screen. Look to the left for a lost starlight.",
  },
  {
    name: "Laboratory",
    who: "Engineer Sheep",
    style: "lab",
    color: "#19ecd6",
    picture: "album-bubble",
    speech:
      "My scanner spotted a starlight beside the reactor. Try the console to change your rocket trail.",
  },
  {
    name: "Clubhouse",
    who: "BeetjiceeSheep",
    style: "club",
    color: "#c388ff",
    picture: "beetjiceesheep",
    speech:
      "Together we rise. Together we moon. Our photo album is by the window. Take the starlight on your way!",
  },
];
export const gates = [
  [-7, -4],
  [0, -8],
  [7, -4],
];
export function allowed(x, z, room, obstacles) {
  let inside = room
    ? Math.abs(x) < 6.45 && Math.abs(z) < 6.45
    : Math.hypot(x, z) < 11.6 ||
      (Math.abs(x) > 10 && Math.abs(x) < 20 && Math.abs(z - 2) < 1.44) ||
      isles.some((i) => Math.hypot(x - i.x, z - i.z) < 4.73);
  return (
    inside &&
    !obstacles.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.42)
  );
}
export function quote(data) {
  if (!Array.isArray(data)) return null;
  return (
    data
      .filter(
        (p) =>
          p?.chainId === "solana" &&
          p.baseToken?.address === mint &&
          Number.isFinite(+p.priceUsd) &&
          +p.priceUsd > 0 &&
          +p.liquidity?.usd > 0,
      )
      .sort((a, b) => b.liquidity.usd - a.liquidity.usd)[0] ?? null
  );
}
export const cast = [
  [
    "god",
    "GodSheep",
    "god.gif",
    "Golden horns, pixel shades and a bolt of lightning.",
  ],
  [
    "party",
    "Party Sheep",
    "party.gif",
    "Rainbow cap and star shades. Always first on the dance floor.",
  ],
  [
    "crazy",
    "CrazySheep",
    "crazy.gif",
    "One blue eye, one pink eye and a love of trampolines.",
  ],
  [
    "coat",
    "Cool Sheep",
    "coat.gif",
    "The cinema host in a shearling coat and blue goggles.",
  ],
  [
    "astro",
    "Astronaut",
    "astro.gif",
    "Silver visor, tiny boots and a taste for adventure.",
  ],
  [
    "lab",
    "Engineer Sheep",
    "engineer.gif",
    "The inventor in the green flight cap.",
  ],
  [
    "sunny",
    "Sunny Sheep",
    "sunny.webp",
    "Yellow shades for a bright day above the clouds.",
  ],
  [
    "club",
    "BeetjiceeSheep",
    "beetjiceesheep.webp",
    "The original clubhouse host.",
  ],
];
export const isles = [
  { x: -23, z: 2, style: "crazy", name: "CrazySheep", place: "Bounce Bay" },
  { x: 23, z: 2, style: "party", name: "Party Sheep", place: "Rainbow Palace" },
];
export const onPad = (x, z) => Math.hypot(x + 23, z - 2) < 1.44;
