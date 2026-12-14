// Vector badges use the same silhouettes at HUD and panel sizes.
const paths = {
  camera: "M2 7H7L9 4H15L17 7H22V20H2ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13",
  grid: "M8 3V21M16 3V21M3 8H21M3 16H21",
  minus: "M6 12H18",
  plus: "M5 12H19M12 5V19",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 1 1-6 0ZM5 11a7 7 0 1 0 14 0M12 18v4M9 22h6",
  chat: "M3 4H21V17H11L5 21V17H3ZM7 9H17M7 13H14",
  radio: "M4 8L19 2M2 8H22V21H2ZM6 12H18M6 17H10M16 15a2 2 0 1 0 .01 0",
  quiet: "M3 9H7L12 4V20L7 15H3ZM16 9 22 15M16 15 22 9",
  pause: "M8 5V19M16 5V19",
  skipBack: "M5 5V19M19 5 9 12 19 19Z",
  skipNext: "M19 5V19M5 5 15 12 5 19Z",
  external: "M6 18 18 6M7 6H18V17",
  copy: "M9 9H20V21H9ZM15 5V3H4V15H5",

  blade: "M20 3 19 9 10 18 6 14 15 5ZM4 12 12 20M3 21 8 16",
  crystal: "M8 3H16L21 10 12 22 3 10ZM3 10H21M9 10 12 3 15 10 12 22Z",
  flask: "M8 2H16M10 3V9A6.5 6.5 0 1 0 14 9V3M6 15Q9 13 12 15T18 15",
  compass: "M12 2a10 10 0 1 0 .01 0M17 7 14 14 7 17 10 10Z",
  light: "M7 6H17L20 18H4L7 6M9 6V4Q12 0 15 4V6M12 10V14M10 12H14M7 21H17",

  star: "M12 2 15 8.3 22 9.5 17 14.4 18.2 21.5 12 18 5.8 21.5 7 14.4 2 9.5 9 8.3Z",
  map: "M2 5 9 2 15 5 22 2V19L15 22 9 19 2 22ZM9 2V19M15 5V22",
  point:
    "M5 10a7 7 0 1 1 14 0c0 5-7 12-7 12S5 15 5 10ZM10 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  herd: "M6 17c0 6 12 6 12 0V10M6 10V17M6 10C-2 12 1 19 6 15M18 10C26 12 23 19 18 15M6 10C1 6 8 2 9 5Q12 0 15 5C16 2 23 6 18 10Q12 8 6 10M10 14v1M14 14v1",
  settings:
    "M3 6H13M18 6H21M3 18H6M11 18H21M16 3a3 3 0 1 0 0 6 3 3 0 1 0 0-6ZM8 15a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z",
  bag: "M9 5V2H15V5M5 11Q12 15 19 11M11 13V15H13V13M4 20V10Q4 5 10 5H14Q20 5 20 10V20Q12 22 4 20Z",
  play: "M7 3 21 12 7 21Z",
  cup: "M6 3H18V9C18 19 6 19 6 9ZM6 6H2Q2 12 7 12M18 6H22Q22 12 17 12M12 17V21M7 21H17",
  warp: "M3 14Q8 10 8 5L12 3 17 7 22 12 15 21 7 20ZM12 3 8 12 15 21M8 12H22",
  film: "M3 9H21V20H3ZM3 9 2 5 20 2 21 6ZM7 4 10 8M14 3 17 7M10 12 15 14.5 10 17Z",
  guide: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  home: "M2 11 12 2 22 11M5 9V21H10V15H14V21H19V9",
  moon: "M19 3C10 1 3 6 3 13A9 9 0 0 0 20 17C9 18 8 6 19 3ZM18 7V13M15 10H21",
  coin: "M12 2a10 10 0 1 0 .01 0M12 7 16 12 12 17 8 12Z",
  ball: "M12 2a10 10 0 1 0 .01 0M2 12H8M16 12H22M12 8a4 4 0 1 0 .01 0",
  bolt: "M14 2 3 14H11L10 22 21 9H13Z",
  leaf: "M20 3C19 7 3 2 4 15Q4 20 10 20C21 20 22 9 20 3ZM2 22 15 10",
  mist: "M2 9H13C20 9 17 1 13 5M3 13H18C24 13 22 6 19 8M2 17H12C17 17 15 23 12 21",
  sound: "M3 9H7L12 4V20L7 15H3ZM16 9Q19 12 16 15M19 5Q26 12 19 19",
  screen: "M2 4H22V17H2ZM8 21H16M12 17V21",
  orbit: "M12 4a8 8 0 1 0 .01 0M4 11C-8 26 33 4 20 8",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12ZM12 9a3 3 0 1 0 .01 0",
  turn: "M2 9H19M15 5 19 9 15 13M22 16H5M9 12 5 16 9 20",
  heart: "M12 21 3 12C-2 4 8 0 12 7C16 0 26 4 21 12Z",
  guard: "M3 5 12 2 21 5C21 15 18 19 12 22C6 19 3 15 3 5ZM9 12H15M12 9V15",
  spark: "M10 3Q10 11 2 13Q10 13 10 22Q11 14 18 13Q11 11 10 3ZM19 2V8M16 5H22",
  smile: "M12 2a10 10 0 1 0 .01 0M8 9v1M16 9v1M8 14Q12 20 16 14",
  flag: "M5 22V3M5 4Q9 1 14 4Q18 6 21 3V14Q17 17 13 14Q9 11 5 14",
  back: "M15 5 8 12 15 19",
  next: "M9 5 16 12 9 19",
  lock: "M5 10H19V21H5ZM8 10V7a4 4 0 0 1 8 0V10M12 15V17",
  wave: "M2 14C8 14 7 3 15 3Q21 3 22 10C18 6 13 10 16 15Q18 18 22 18M2 19Q5 16 9 19T16 19",
  mountain: "M1 19 9 4 14 13 17 8 23 19ZM6 10 9 12 12 10",
  check: "M4 12 9 17 21 5",
  close: "M5 5 19 19M19 5 5 19",
};
export const charm = (k) =>
  `<svg aria-hidden="true" class="charm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k] || paths.star}"/></svg>`;
export const badge = (k, color = "ice") =>
  `<span class="gem ${color}">${charm(k)}</span>`;
export const element = (t) => charm(["bolt", "mist", "leaf"][t]);

const equipment = {
  wand: ["spark", "ice"],
  moon: ["moon", "lilac"],
  sun: ["star", "sun"],
  comet: ["blade", "rose"],
  crystal: ["blade", "ice"],
  aurora: ["blade", "mint"],
  flask: ["flask", "mint"],
  lantern: ["light", "sun"],
  ward: ["guard", "ice"],
  charm: ["heart", "rose"],
  compass: ["compass", "lilac"],
};
export const gearBadge = (id) => badge(...equipment[id]);
