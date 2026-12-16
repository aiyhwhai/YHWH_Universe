import { events, entry } from "./festival.js?v=0f6563cf9174";
// Port indices are stable save IDs. Index zero in each sport is the home stadium.
export const tracks = [
  {
    name: "Aurora Rush",
    port: -1,
    sections: ["Prism Heights", "Ion Tunnel", "Cloudline"],
    fog: "#7e71bf",
    rail: "#ff3888",
    light: "#26faff",
    bank: 0.68,
  },
  {
    name: "Jupiter Storm",
    port: 1,
    sections: ["Red Spot", "Cyclone", "Thunder Rise"],
    fog: "#d27053",
    rail: "#ff563b",
    light: "#ffe174",
    bank: 0.75,
    land: "clouds",
    hint: "Long banks and a diving spiral through the cloud bands.",
    knots: [
      [0, 32, 144],
      [0, 31, 68],
      [48, 18, 3],
      [125, 12, -30],
      [167, 19, -102],
      [142, 26, -171],
      [58, 39, -207],
      [-73, 43, -193],
      [-141, 25, -124],
      [-118, 22, -54],
      [-51, 38, -27],
      [10, 56, -82],
      [64, 72, -99],
      [96, 74, -54],
      [83, 63, 29],
      [145, 52, 80],
      [136, 32, 167],
      [63, 16, 220],
      [-65, 7, 213],
      [-148, 26, 146],
      [-131, 39, 62],
      [-80, 42, 45],
      [-53, 48, 105],
      [-57, 38, 151],
      [-24, 32, 180],
    ],
  },
  {
    name: "Comet Slingshot",
    port: 3,
    sections: ["Orchard Rise", "Ribbon Run", "Sugar Bend"],
    fog: "#b55291",
    rail: "#fc4ed6",
    light: "#9aff93",
    bank: 0.55,
    land: "grove",
    hint: "A fast orchard sprint with a switchback and a long home straight.",
    knots: [
      [0, 8, 90],
      [0, 13, 13],
      [-33, 22, -53],
      [-12, 40, -114],
      [72, 49, -137],
      [138, 36, -86],
      [170, 18, 10],
      [141, 10, 57],
      [91, 14, 39],
      [62, 29, -7],
      [39, 42, 17],
      [53, 46, 99],
      [128, 44, 154],
      [125, 20, 211],
      [51, 9, 230],
      [-17, 8, 193],
    ],
  },
  {
    name: "Glacier Divide",
    port: 5,
    sections: ["Ice Shelf", "Crystal Cavern", "Blue Drop"],
    fog: "#4698c1",
    rail: "#6973fe",
    light: "#77fffb",
    bank: 0.82,
    land: "crystal",
    hint: "Climb above the spires, then brake through the icy S bends.",
    knots: [
      [0, 16, 108],
      [0, 23, 41],
      [-36, 33, -2],
      [-107, 57, -12],
      [-148, 70, -66],
      [-107, 59, -151],
      [-24, 40, -174],
      [52, 30, -144],
      [81, 26, -86],
      [55, 38, -44],
      [50, 41, 20],
      [128, 28, 44],
      [165, 14, 106],
      [135, 10, 173],
      [71, 20, 179],
      [29, 34, 140],
      [-36, 55, 106],
      [-103, 68, 124],
      [-126, 57, 195],
      [-49, 34, 243],
      [15, 26, 211],
    ],
  },
  {
    name: "Solar Flare",
    port: 6,
    sections: ["Photosphere", "Sun Loop", "Corona"],
    fog: "#c9614d",
    rail: "#ff461e",
    light: "#ffe88a",
    bank: 0.72,
    land: "sun",
    hint: "Sweeping turns, a high bridge and a hot final hairpin.",
    knots: [
      [0, 14, 110],
      [0, 14, 27],
      [66, 29, -45],
      [164, 36, -60],
      [202, 51, -143],
      [143, 44, -205],
      [38, 23, -204],
      [-51, 20, -154],
      [-139, 21, -181],
      [-204, 39, -129],
      [-208, 58, -38],
      [-154, 64, 15],
      [-61, 67, 0],
      [44, 56, 22],
      [92, 47, 83],
      [176, 38, 135],
      [139, 27, 217],
      [52, 24, 222],
      [-13, 26, 180],
      [-97, 51, 195],
      [-137, 52, 141],
      [-101, 47, 86],
      [-57, 34, 131],
      [-15, 23, 158],
    ],
  },
];
export const courts = [
  null,
  {
    court: "Luna Bowl",
    port: 0,
    name: "Astro",
    pilot: "astro",
    speed: 3.58,
    reaction: 0.32,
    bounce: 1.04,
    gravity: 0.79,
    grip: 0.87,
    paint: "#4560ac",
    edge: "#687aad",
    hint: "Lunar hard court · longer hang time",
    surface: "LUNAR",
  },
  {
    court: "Prism Lagoon",
    port: 2,
    name: "Cool",
    pilot: "coat",
    speed: 3.84,
    reaction: 0.3,
    bounce: 0.91,
    gravity: 1,
    grip: 0.95,
    paint: "#047b98",
    edge: "#29bb91",
    hint: "Polished reef · quick skidding shots",
    surface: "GLASS",
  },
  {
    court: "Eclipse Lawn",
    port: 4,
    name: "Party",
    pilot: "party",
    speed: 4.03,
    reaction: 0.23,
    bounce: 0.83,
    gravity: 1,
    grip: 0.9,
    paint: "#186d55",
    edge: "#438246",
    hint: "Grass · low bounce and fast volleys",
    surface: "GRASS",
  },
  {
    court: "Vega Open",
    port: 7,
    name: "GodSheep",
    pilot: "god",
    speed: 4.51,
    reaction: 0.2,
    bounce: 1.1,
    gravity: 1.03,
    grip: 0.71,
    paint: "#bd4829",
    edge: "#ee8254",
    hint: "Solar clay · high bounce and slower rallies",
    surface: "CLAY",
  },
];
export function portGames(port) {
  const games = [];
  const court = courts.findIndex((v) => v?.port === port);
  const track = tracks.findIndex((v) => v.port === port);
  if (court > 0)
    games.push({
      name: courts[court].court,
      link: "court-" + court,
      kind: "Tennis",
    });
  if (track > 0)
    games.push({
      name: tracks[track].name,
      link: "track-" + track,
      kind: "Race",
    });
  if (port === 3)
    games.unshift({ name: "Comet Capers", link: "capers", kind: "Adventure" });
  if (port === 17)
    games.push({
      name: "Sheep for Speed · Race & workshop",
      kind: "Motors",
      link: "garage",
    });
  if (port === 16)
    games.push({
      name: "Moonpool Club · Snooker & 8-ball",
      kind: "Cue sports",
      link: "moonpool-hub",
    });
  if (port === 10)
    games.push({ name: "Meet Mahdiya", kind: "Project", link: "viva" });
  if (port === 9)
    games.push({ name: "Browse the web", kind: "Computer", link: "browse" });
  if (port === 8)
    games.push({ name: "Big screen", kind: "Music", link: "concert" });
  const event = events.find((v) => v.host === port);
  if (event)
    games.push({ name: event.name, link: entry(event), kind: event.kind });
  return games;
}
export const raceKey = (id, stage) =>
  (stage ? "pulse" : "aurora") + (id ? "-" + id : "");
export const restartRace = (id, stage) =>
  id
    ? (stage ? "pulse-" : "race-") + id
    : stage
      ? "play-pulse"
      : "play-circuit";
