import { wild, havenAt, roadAt, effects } from "./wild.js?v=065088391fbe";
import { outpost, portFloor } from "./space.js?v=44c72b99e580";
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
      !!havenAt(x, z) ||
      roadAt(x, z) ||
      portFloor(x, z) ||
      outsidePlaza(x, z) ||
      venues.some((a) => Math.hypot(x - a.x, z - a.z) < a.r) ||
      (Math.abs(x) > 26 && Math.abs(x) < 36 && Math.abs(z - 2) < 1.76) ||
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
  ...wild.map((w) => [
    w.key,
    w.name,
    w.key + ".webp",
    w.move +
      " · " +
      effects[w.effect] +
      " Home of this sheep is " +
      w.place +
      ".",
  ]),
];
export const isles = [
  { x: -23, z: 2, style: "crazy", name: "CrazySheep", place: "Bounce Bay" },
  { x: 23, z: 2, style: "party", name: "Party Sheep", place: "Rainbow Palace" },
];
export const onPad = (x, z) => Math.hypot(x + 23, z - 2) < 1.44;
export const jupiterURL =
  "https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=" +
  mint;
export const lands = [
  { x: -23, z: -25, name: "Frost Forest", color: "#70deff" },
  { x: 0, z: -25, name: "Crown Keep", color: "#ffaccf" },
  { x: 23, z: -25, name: "Jupiter Station", color: "#38edd4" },
  { x: -23, z: 25, name: "Candy Grove", color: "#b497ff" },
  { x: 0, z: 25, name: "WallSheep", color: "#7b99ec" },
  { x: 23, z: 25, name: "Crystal Mine", color: "#919bff" },
];
export const atExchange = (x, z) => Math.hypot(x, z - 28.75) < 11.75;
export function outsidePlaza(x, z) {
  return (
    atExchange(x, z) ||
    lands.some((a) => Math.hypot(x - a.x, z - a.z) < 7.46) ||
    (Math.abs(x) <= 23 && Math.abs(Math.abs(z) - 25) < 1.9) ||
    (Math.abs(z) <= 25 &&
      Math.min(Math.abs(x), Math.abs(Math.abs(x) - 23)) < 1.82)
  );
}
export const items = ["Sugar rush", "Moon boots", "Star magnet"];
export function region(x, z) {
  const site = havenAt(x, z) || outpost(x, z);
  if (site) return site.name;
  const arena = venues.find((a) => Math.hypot(x - a.x, z - a.z) < a.r + 0.6);
  if (arena) return arena.name;
  if (atExchange(x, z)) return "WallSheep";
  const land = lands.find((a) => Math.hypot(x - a.x, z - a.z) < 8);
  if (land) return land.name;
  if (Math.hypot(x, z) < 11.6) return places[0].name;
  return (
    isles.find((i) => Math.hypot(x - i.x, z - i.z) < 5)?.place ||
    "Rainbow Bridge"
  );
}
export const venues = [
  { name: "Sky Tennis", x: -48, z: 2, r: 13.6 },
  { name: "Rocket Circuit", x: 53, z: 2, r: 19.1 },
];
