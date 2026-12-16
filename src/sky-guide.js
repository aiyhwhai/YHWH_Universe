import { places, lands, venues, isles } from "./rules.js?v=b2eb0fcd8fb8";
import { worlds } from "./space.js?v=44c72b99e580";
import { wild, shrine } from "./wild.js?v=065088391fbe";
const destinations = [
  ...places.map(({ name }, room) => ({ name, room })),
  ...[...isles, ...lands, ...venues, ...worlds].map((p, side) => ({
    name: p.place || p.name,
    room: 0,
    side,
  })),
  ...wild.map((w, i) => ({
    name: w.place,
    room: 0,
    side: i + 100,
    who: w.name,
  })),
  { name: shrine.name, room: 0, side: 112 },
];
function aliases(d) {
  const titles = [d.name, d.who];
  if (d.room === 2) titles.push("lab");
  if (d.room === 1) titles.push("movies");
  if (d.room === 0 && d.side === undefined) titles.push("plaza", "home");
  if (d.side === 112) titles.push("lyra");
  if (d.side === 8) titles.push("tennis", "tennis court");
  if (d.side === 9) titles.push("racing", "race track");
  if (d.side === 4) titles.push("jupiter");
  const type = worlds[d.side - 10]?.type;
  if (type === "surf") titles.push("surf", "surfing");
  if (type === "snow") titles.push("snowboarding", "snowboard");
  if (type === "speed")
    titles.push(
      "garage",
      "vehicle workshop",
      "spacesheep",
      "car racing",
      "sheep for speed",
    );
  if (type === "pool") titles.push("pool", "8 ball", "moonpool", "billiards");
  if (type === "vivapath") titles.push("vivapath", "mahdiya");
  if (type === "concert") titles.push("youtube");
  return titles.filter(Boolean).map((s) => s.toLowerCase());
}
const atlas = destinations
  .flatMap((d) => aliases(d).map((s) => [s, d]))
  .sort((a, b) => b[0].length - a[0].length);
export function directions(text) {
  const q = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9 ·]/g, " ");
  if (
    !/\b(teleport|warp|meet|take me|visit|go to|transport|send me|where|find|how do i get|bring me|leva me|ir para)\b/.test(
      q,
    )
  )
    return null;
  return (
    atlas.find(([key]) => (" " + q + " ").includes(" " + key + " "))?.[1] ??
    null
  );
}
