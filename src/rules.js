export const mint = "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump";
export const places = [
  {
    name: "Candy Kingdom",
    who: "GodSheep",
    style: "horns",
    color: "#ffad27",
    picture: "yhwh",
    speech:
      "Never let hard times humble us! Three starlights fell into the rooms beyond the rainbow. Can you bring them back?",
  },
  {
    name: "Cinema",
    who: "Cool Sheep",
    style: "cool",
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
    : Math.hypot(x, z) < 11.6;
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
