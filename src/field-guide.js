import { gearBadge } from "./charms.js?v=0137473be930";
import { realms, checkpoint, unlocked } from "./campaign.js?v=730c9ac21e7c";
import {
  wild,
  tools,
  availableTool,
  shrine,
  effects,
  elements,
  power,
  ballMax,
} from "./wild.js?v=5ea8726b7ad5";
import { cast } from "./rules.js?v=218782824248";
export const stars = (bag) =>
  "Wild Flock · " + bag.caught.length + "/" + wild.length;
const link = (text, id, css = "") =>
  '<button class="' + css + '" data-panel="' + id + '">' + text + "</button>";
export const wildLink = (bag) => link("✦ " + stars(bag), "guide", "wildLink");
const img = (i) => '<img alt="" src="img/' + cast[i][2] + '">';
export function kit(bag, i) {
  const p = power(i);
  return (
    '<div class="guideTop">' +
    img(i) +
    "<div><strong>" +
    cast[i][1] +
    "</strong><br>" +
    elements[p.type] +
    " · " +
    p.move +
    "<br>" +
    effects[p.effect] +
    "</div></div>" +
    link("Star forge · Craft & upgrade swords", "forge", "wildLink") +
    tools
      .map(
        (set, j) =>
          "<h3>" +
          ["Magic weapons", "Utility items"][j] +
          "</h3>" +
          set
            .map((g, k) => {
              const unlocked = availableTool(bag, g),
                eq = bag.pilots[i].carry[j] === k;
              return (
                '<button class="toolCard" data-panel="hold-' +
                j +
                "-" +
                k +
                '" aria-pressed="' +
                eq +
                '" ' +
                (unlocked ? "" : "disabled") +
                ">" +
                gearBadge(g.id) +
                "<span><b>" +
                g.name +
                (g.blade !== undefined && unlocked
                  ? " · Rank " + bag.blades[g.blade]
                  : "") +
                "</b><small>" +
                g.text +
                "</small></span><i>" +
                (eq
                  ? "Carried"
                  : unlocked
                    ? "Equip"
                    : g.shrine
                      ? "Clear Sunken Shrine"
                      : g.source || "Catch " + g.need) +
                "</i></button>"
              );
            })
            .join(""),
      )
      .join("") +
    link("Visit Lyra", "shrine") +
    wildLink(bag)
  );
}
export function lyraCard(bag) {
  const t = bag.temple,
    i = t.selected,
    stage = realms[i],
    progress = checkpoint(t, i);
  return (
    '<div class="lyraTitle">LYRA <span>✦</span></div>' +
    '<div class="realms">' +
    realms
      .map(
        (r, j) =>
          '<button data-panel="realm-' +
          j +
          '" aria-pressed="' +
          (i === j) +
          '" ' +
          (unlocked(t, j) ? "" : "disabled") +
          '><span style="color:' +
          r.color +
          '">0' +
          (j + 1) +
          "</span>" +
          r.name +
          "<small>" +
          (checkpoint(t, j).won
            ? "Cleared"
            : unlocked(t, j)
              ? checkpoint(t, j).keys.length + "/3 seals"
              : "Locked") +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    "<strong>" +
    stage.boss +
    " · " +
    progress.keys.length +
    "/3 seals</strong><p>" +
    stage.hint +
    " Reward · " +
    stage.reward +
    ".</p>" +
    link("Warp to Lyra", "warp-12", "wildLink") +
    link("Fly to Lyra", "route-12") +
    link("Gear & forge", "carry") +
    "<p>Tap gate and tile names to move or use WASD. Hold Space to cast, Shift to roll, E for a utility and Q for Nova. Invite a partner through Live Flock. The host chooses the chapter. Both pilots start with fresh seals and keep progress for chapters they have unlocked.</p>" +
    wildLink(bag)
  );
}
export function guide(bag, selected, pos) {
  const w = wild[selected],
    own = bag.caught.includes(w.key),
    places = [...wild, shrine];
  // This is a route diagram. Pin the nearest habitat, even far from the kingdom.
  const distances = places.map((p) =>
    Math.hypot((pos?.x ?? 0) - p.x, (pos?.z ?? 5) - p.z),
  );
  const closest = distances.indexOf(Math.min(...distances));
  const nodes = places.map((a, i) => {
    const [u, v] = [
      [53, 45],
      [34, 30],
      [34, 61],
      [65, 61],
      [13, 30],
      [86, 27],
      [14, 78],
      [82, 79],
      [34, 9],
      [66, 10],
      [91, 49],
      [11, 10],
      [51, 88],
    ][i];
    return (
      '<button style="left:' +
      u +
      "%;top:" +
      v +
      "%;--tint:" +
      (a.color || "#ffe780") +
      '" data-panel="' +
      (i === 12 ? "shrine" : "field-" + i) +
      '" aria-label="' +
      a.name +
      (i === closest ? " · nearest" : "") +
      '" aria-pressed="' +
      (i === selected) +
      '" class="mapDot ' +
      (bag.caught.includes(a.key) ? "checked" : "") +
      '">' +
      (i === 12 ? "✦" : img(i + 8)) +
      (i === closest ? '<i class="youDot" aria-hidden="true"></i>' : "") +
      "</button>"
    );
  });
  return (
    '<div class="guideCounts"><span>' +
    bag.caught.length +
    " of 12 caught</span><span>Rocket Balls " +
    bag.balls +
    "/" +
    ballMax +
    "</span></div>" +
    '<div class="fieldMap"><svg viewBox="0 0 268 268" aria-hidden="true"><circle cx="134" cy="131" r="118"/><circle cx="134" cy="131" r="82"/><path d="M82 75V187H186V75H82M82 108H186M82 154H186M134 108V154"/></svg>' +
    nodes.join("") +
    "</div>" +
    '<div class="guideTop">' +
    img(w.index) +
    "<div><strong>" +
    w.name +
    (own ? " ✓" : "") +
    "</strong> · " +
    elements[w.type] +
    "<br>" +
    w.place +
    " · " +
    w.health +
    " HP<br>" +
    w.move +
    " · " +
    effects[w.effect] +
    "</div></div>" +
    '<div class="routeButtons">' +
    (own
      ? link("Play as " + w.name, "select-" + w.index, "wildLink")
      : link("Warp nearby", "warp-" + selected, "wildLink")) +
    (own ? link("Warp nearby", "warp-" + selected) : "") +
    link("Fly there", "route-" + selected) +
    "</div>" +
    '<p class="guideTip">Choose a portrait to locate a sheep. Meet it on foot and tap Battle or press E. Use Soft bop to reach 30% HP, then throw a Rocket Ball. At 10% HP the catch is certain. The green dot marks your nearest habitat. Spark beats Mist, Mist beats Bloom and Bloom beats Spark.</p>' +
    link("Refill Rocket Balls · Free", "refill-" + selected) +
    link("Lyra · Chapters", "shrine") +
    link("Weapons & utilities", "carry") +
    '<h3>Field journal</h3><div class="journal">' +
    wild
      .map((a, i) =>
        link(
          img(a.index) +
            "<span>" +
            a.name +
            (i === closest ? " · nearest" : "") +
            (bag.caught.includes(a.key) ? " ✓" : "") +
            "</span>",
          "field-" + i,
        ),
      )
      .join("") +
    "</div>" +
    link("Choose pilot", "flock") +
    link("World map", "map")
  );
}
