// A small on-device record book for the sport district: head-to-head results
// against each tennis rival, best scores in the serve and volley drills, and
// the surf and snowboard moves a player has landed. It lives beside the save
// (not in it), so it never changes saved progress or rewards.
const KEY = "rocketsheep.sports";
const storage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
const count = (n) => (Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0);
const names = (list) =>
  Array.isArray(list)
    ? [...new Set(list.filter((n) => typeof n === "string" && n.length < 40))].slice(0, 80)
    : [];
export function readLog(store = storage()) {
  let data = {};
  try {
    data = JSON.parse(store?.getItem(KEY) || "{}") || {};
  } catch {}
  const h2h = {};
  for (const [name, pair] of Object.entries(data.h2h || {}))
    if (typeof name === "string" && name.length < 40 && Array.isArray(pair))
      h2h[name] = [count(pair[0]), count(pair[1])];
  return {
    h2h,
    drills: {
      serve: Math.min(10, count(data.drills?.serve)),
      volley: Math.min(10, count(data.drills?.volley)),
    },
    tricks: { surf: names(data.tricks?.surf), snow: names(data.tricks?.snow) },
  };
}
function write(log, store) {
  try {
    store?.setItem(KEY, JSON.stringify(log));
    return true;
  } catch {
    return false;
  }
}
/** Add a win or a loss against a rival. Returns the new [wins, losses]. */
export function recordMatch(rival, won, store = storage()) {
  const log = readLog(store);
  const pair = log.h2h[rival] || [0, 0];
  pair[won ? 0 : 1]++;
  log.h2h[rival] = pair;
  write(log, store);
  return pair;
}
export const headToHead = (rival, store = storage()) =>
  readLog(store).h2h[rival] || [0, 0];
export const h2hText = ([w, l]) =>
  w + l ? "Head-to-head " + w + "–" + l : "First meeting";
/** Keep the best score of a serve or volley drill. Returns the best. */
export function recordDrill(kind, score, store = storage()) {
  const log = readLog(store);
  if (!(kind in log.drills)) return 0;
  log.drills[kind] = Math.max(log.drills[kind], Math.min(10, count(score)));
  write(log, store);
  return log.drills[kind];
}
/** Add moves to a sport's trick book. Returns the names that were new. */
export function recordMoves(mode, moves, store = storage()) {
  const log = readLog(store);
  if (!log.tricks[mode]) return [];
  const known = new Set(log.tricks[mode]);
  const fresh = names([...moves]).filter((m) => !known.has(m));
  log.tricks[mode] = names([...known, ...fresh]);
  write(log, store);
  return fresh;
}
export const knownMoves = (mode, store = storage()) =>
  new Set(readLog(store).tricks[mode] || []);
