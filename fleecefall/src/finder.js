// Search by activity on the star map (D5): "tennis", "racing", "snooker",
// "cinema", "outfits"... Every game, every classic place and every panel is
// in one index, so the old navigation folds into the star map. Choosing a
// result flies there (guided flight) and points at the pad, or opens the
// place or panel directly. Pure data and matching; main.js draws it.
import { t, N_ } from "./strings.js?v=e1ea479dd7dc";
import { games, districts, destinations } from "./data.js?v=4c56041ea397";

// Words people search with, per district and per panel.
const districtWords = {
  speed: N_("racing race car cars drive driving kart speed track rally"),
  sport: N_("sport sports tennis surf surfing snowboard snow ball court"),
  sky: N_("fly flying flight plane wings sky delivery mail comet chase"),
  story: N_("story adventure quest puzzle chapters catch sheep"),
  moonpool: N_("snooker pool billiards cue table eight ball trick"),
};
// What each game is, in words its name and blurb may not use.
const gameWords = {
  "fleece-speed": N_("racing race cars driving"),
  "rocket-circuit": N_("racing race jetpack"),
  "ring-rally": N_("racing rings flying"),
  "cloud-court": N_("tennis"),
  "sunbreak-surf": N_("surf surfing waves"),
  "snowboard-downhill": N_("snowboard snow ski"),
  "comet-wing": N_("flying flight plane"),
  "sky-mail": N_("flying delivery"),
  "comet-chase": N_("flying chase"),
  "lyras-lantern": N_("adventure puzzle"),
  "comet-capers": N_("platform jumping"),
  "wild-flock": N_("catch battle sheep"),
  snooker: N_("snooker pool billiards"),
  "snooker-practice": N_("snooker pool practice"),
  "trick-shots": N_("snooker pool trick"),
  lowfold: N_("city open world driving cars streets roam missions stunts"),
};
const panels = [
  ["shop", "rocket", N_("Island shop"), N_("shop buy rocket parts outfits clothes hats gear forge upgrade")],
  ["shop", "garage", N_("Garage"), N_("garage cars vehicles parts upgrade tuning")],
  ["passport", null, N_("Passport"), N_("passport stamps missions eggs crystals xp level")],
  ["wardrobe", null, N_("Wardrobe"), N_("wardrobe pilot sheep character outfit")],
  ["build", null, N_("Build"), N_("build builder island pieces decorate")],
  ["goals", null, N_("Goals"), N_("goals daily weekly tasks")],
  ["cups", null, N_("Season cups"), N_("cups season trophy")],
  ["shelf", null, N_("Trophy shelf"), N_("trophies medals ranks shelf")],
  ["loom", null, N_("Loomworks rooms"), N_("loomworks rooms work focus chat")],
];

const fold = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ");
const districtOf = (game) => Object.keys(districts).find((k) => districts[k].games.includes(game));

/** Every activity a player can search for. Names are read in the current language. */
export function activities() {
  const out = [];
  for (const [id, g] of Object.entries(games)) {
    // Lowfold, at ground level, is a star-map stop of its own.
    if (g.ground) {
      out.push({ id: "game/" + id, kind: "game", name: g.name, where: id, game: id, sub: destinations[id].name, own: [g.blurb, t(g.blurb), gameWords[id] || "", gameWords[id] ? t(gameWords[id]) : ""], words: [destinations[id].title, t(destinations[id].title)] });
      continue;
    }
    const where = districtOf(id);
    if (!where) continue;
    out.push({ id: "game/" + id, kind: "game", name: g.name, where, game: id, sub: districts[where].name, own: [g.blurb, t(g.blurb), gameWords[id] || "", gameWords[id] ? t(gameWords[id]) : ""], words: [t(districtWords[where]), districtWords[where]] });
  }
  for (const [where, d] of Object.entries(districts))
    for (const l of d.extras) out.push({ id: "place/" + where + "/" + l.open, kind: "place", name: l.label, where, open: l.open, sub: d.name, words: [t(districtWords[where])] });
  for (const [where, d] of Object.entries(destinations))
    for (const l of d.links) out.push({ id: "place/" + where + "/" + l.open, kind: "place", name: l.label, where, open: l.open, sub: d.name, words: [d.title, d.name] });
  for (const [act, tab, name, words] of panels) out.push({ id: "panel/" + act + (tab ? "/" + tab : ""), kind: "panel", name: t(name), act, tab, sub: t("On your island"), words: [t(words), words] });
  return out;
}

/** Results for a query, best first: names that start with it, then names, then words. */
export function search(query, list = activities(), max = 8) {
  const words = fold(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const scored = [];
  for (const a of list) {
    const name = fold(a.name), own = fold([a.name, ...(a.own || [])].join(" ")), hay = fold([own, a.sub, ...a.words].join(" "));
    const tokens = hay.split(" ");
    if (!words.every((w) => tokens.some((x) => x.startsWith(w)))) continue;
    const q = words.join(" "), parts = name.split(" ").filter(Boolean);
    const inName = (w) => parts.some((x) => x.startsWith(w));
    const ownTokens = own.split(" ");
    const rank = parts.join(" ") === q ? 0 : parts.join(" ").startsWith(q) ? 1 : words.every(inName) ? 2 : inName(words[0]) ? 3 : words.every((w) => ownTokens.some((x) => x.startsWith(w))) ? 4 : 5;
    const score = rank * 10 + (a.kind === "game" ? 0 : a.kind === "place" ? 1 : 2);
    scored.push([score, a]);
  }
  // One result per name and place, so a link listed twice shows once.
  const seen = new Set();
  // When something matches by its own name or description, loose matches on
  // a district's words ("tennis" finding every Sport game) are left out.
  const best = Math.min(...scored.map(([sc]) => Math.floor(sc / 10)));
  return scored
    .filter(([sc]) => best > 4 || Math.floor(sc / 10) <= 4)
    .sort((x, y) => x[0] - y[0])
    .map(([, a]) => a)
    .filter((a) => !seen.has(a.name + a.where) && seen.add(a.name + a.where))
    .slice(0, max);
}
