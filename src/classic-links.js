// Share links into RocketSheep Odyssey, the classic game, for RocketSheep
// Fleecefall's star map and district hubs: index.html?open=<key>&from=fleecefall
//
// A link can only show a place, a menu or start a game. Keys that buy, spend,
// equip, claim or change settings are never on this list, so a crafted link
// cannot act for the player. tests/fleecefall.test.mjs checks that every link
// Fleecefall uses is listed here.
export const classicPanels = Object.freeze([
  // Shared world and menus
  "play",
  "map",
  "atlas",
  "cinema",
  "watch",
  "listen",
  "missions",
  "passport",
  "flock",
  "craft",
  "gear",
  "activity",
  "trials",
  "token",
  "music",
  "help",
  "account",
  "album",
  "cloudspire",
  "cloud-flight",
  "aureus",
  "terminal",
  "island-viva",
  "viva",
  // Speed
  "garage",
  "races",
  "spacesheep",
  "island-speed",
  "grid",
  "play-circuit",
  "play-pulse",
  "play-race",
  // Sport
  "serve",
  "academy",
  "event-surf",
  "freestyle-surf",
  "event-snow",
  "freestyle-snow",
  "event-bloom",
  "event-pulse",
  // Sky
  "starwing",
  "launch-gates",
  "play-mail",
  "play-dash",
  // Story
  "shrine",
  "capers",
  "guide",
  "play-hop",
  // Moonpool
  "island-pool",
  "pool-lounge",
  "moonpool",
]);

// Rooms 1 to 3 are the Cinema, Laboratory and Clubhouse. Sides 0 to 7 are
// Bounce Bay, Rainbow Palace and the six bridge districts; 10 and up are the
// orbital outposts in src/space.js.
export function classicPlace(key, outposts) {
  const m = /^(room|side)-(\d{1,2})$/.exec(String(key));
  if (!m) return null;
  const n = Number(m[2]);
  if (m[1] === "room") return n >= 1 && n <= 3 ? { room: n } : null;
  return n <= 7 || (n >= 10 && n < 10 + outposts) ? { side: n } : null;
}

export const isClassicLink = (key, outposts = 18) =>
  classicPanels.includes(key) || !!classicPlace(key, outposts);
