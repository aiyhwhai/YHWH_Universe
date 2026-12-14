import {
  wild,
  tools,
  availableTool,
  shrine,
  effects,
  elements,
  power,
  ballMax,
} from "./wild.js?v=05e3235bd6a3";
import { cast } from "./rules.js?v=25031d1589b5";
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
                "><span><b>" +
                g.name +
                "</b><small>" +
                g.text +
                "</small></span><i>" +
                (eq
                  ? "Carried"
                  : unlocked
                    ? "Equip"
                    : g.shrine
                      ? "Beat Lyra"
                      : "Catch " + g.need) +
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
  return (
    '<div class="lyraTitle">LYRA <span>✦</span></div><strong>Sunken Shrine · ' +
    bag.temple.keys.length +
    "/3 seals</strong><p>Cross the tide hall, light the crystal chimes in order, and clear the orchard. Three seals open the guardian’s room. Win the Sun sceptre for your flock.</p><p>Tap the gate and tile names to move or use the stick or WASD. Hold Cast or Space to aim at the nearest guardian. Roll with Shift and use your utility with E.</p>" +
    link("Warp to Lyra", "warp-12", "wildLink") +
    link("Fly to Lyra", "route-12") +
    link("Weapons & utilities", "carry") +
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
    link("Lyra · Sunken Shrine", "shrine") +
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
