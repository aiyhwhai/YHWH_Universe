import { gameAt, openStage } from "./festival.js?v=fddb3603bd23";
import { cast } from "./rules.js?v=b2eb0fcd8fb8";
import {
  courts,
  tracks,
  portGames,
  raceKey,
  restartRace,
} from "./galaxy.js?v=3e4d00fb7369";
import { available, specialties } from "./academy.js?v=b73efe40052e";
import { chapters } from "./capers.js?v=8d75cc385257";
import { worlds } from "./space.js?v=44c72b99e580";
import { readLog, h2hText } from "./sports-log.js?v=d57c9c76a112";
export function choice(key, done) {
  const [kind, part] = key.split("-");
  const i = Number(part);
  if (
    kind === "start" &&
    openStage(gameAt(part), Number(key.split("-")[2]), done)
  )
    return [part, Number(key.split("-")[2])];
  if (/^style-(snow|surf)-[012]$/.test(key))
    return [part, Number(key.at(-1)), 1];
  if (/^practice-(snow|surf)-[012]$/.test(key))
    return [part, Number(key.at(-1)), 2];
  if (key === "training") return ["tennis", 0, 0, true];
  if (key === "training-serve") return ["tennis", 0, 0, "serve"];
  if (key === "training-volley") return ["tennis", 0, 0, "volley"];
  if (kind === "match" && courts[i]) return ["tennis", 0, i];
  if ((kind === "race" || kind === "pulse") && tracks[i])
    return ["circuit", Number(kind === "pulse"), i];
  if (kind === "level" && chapters[i] && (!i || done.has("chapter" + (i - 1))))
    return ["comet", i];
}
// The serve and volley drills keep their best score in the sports log.
function drillButtons(b) {
  const best = readLog().drills;
  return (
    b("Serve drill · Hit the T and wide targets · Best " + best.serve + "/10", "training-serve") +
    b("Volley drill · Meet feeds at the net · Best " + best.volley + "/10", "training-volley")
  );
}
const versus = (rival) => {
  const [w, l] = readLog().h2h[rival] || [0, 0];
  return w + l ? " · " + w + "–" + l : "";
};
export function eventMenu(key, b, p, name, record, done) {
  const drills = () => drillButtons(b);
  const [type, n] = key.split("-"),
    i = Number(n);
  const list = (array, button) =>
    '<div class="events">' +
    array.map((v, id) => (v && id ? button(v, id) : "")).join("") +
    "</div>";
  const travel = (port) => b("Fly to " + worlds[port].name, "nav-" + port);
  const badge = (col, label) =>
    '<span class="leagueBadge" style="--arena:' +
    col +
    '">' +
    label +
    "</span>";
  if (key === "races")
    return [
      "Race calendar",
      b("Aurora Rush · Candy Kingdom", "grid") +
        list(tracks, (v, id) =>
          b(
            badge(v.light, worlds[v.port].name) +
              v.name +
              record(raceKey(id, 0)),
            "track-" + id,
          ),
        ) +
        b("Games", "trials"),
    ];
  if (type === "track" && tracks[i]) {
    const v = tracks[i];
    return [
      v.name,
      badge(v.light, worlds[v.port].name) +
        "<p>" +
        v.hint +
        " Two laps against four rivals.</p>" +
        b("Start race" + record(raceKey(i, 0)), restartRace(i, 0)) +
        b("Pulse · 18% faster" + record(raceKey(i, 1)), restartRace(i, 1)) +
        "<p>Steer with the stick or A and D. Hold Shift to boost, Space to brake. Air-brake into a corner, then release on mint for an exit boost. E or the item button uses your power. Three speed pads charge a Nova wave.</p>" +
        travel(v.port) +
        b("All circuits", "races"),
    ];
  }
  if (key === "shots")
    return [
      "Shot guide",
      "<p>Move with the stick or arrow keys. Hit is Space, Slice is X and Dash is Shift. Tap Hit to toss, then tap in the green zone to serve at full speed.</p>" +
        "<strong>Early combinations</strong><p>Tap twice in quick succession before contact. Hit → Hit sends a fast flat ball. Hit → Slice lobs over the net player. Slice → Hit lands a delicate drop just beyond the net.</p>" +
        "<strong>Playing the angles</strong><p>Hold Hit to charge. Steer to aim the pink marker. Press forward for topspin or back for a lob. Pull back with Slice to hit short. Move in to volley after the serve.</p>" +
        "<strong>Contact</strong><p>Meet the ball beside you and just in front. Late contact pushes the ball wide, early contact falls short, and a ball straight into your body is jammed. The gold ring shows where the incoming ball will bounce.</p>" +
        "<strong>Surfaces</strong><p>Clay kicks topspin up high and slows the ball. Grass keeps slices and drops low. Glass skids flat shots through.</p>" +
        "<strong>Specials</strong><p>Three returns charge Star Smash. Link different perfect returns for 12 extra Drive. At 100%, tap Drive or E to arm it. Choose Hit for a curving Comet Drive, or Slice for an Orbit Save. Save chases the incoming ball and lifts it deep. Trigger it early enough to reach the ball.</p>" +
        b("Target drill", "training") +
        drills() +
        b("Star Tour", "academy") +
        b("Sky Tennis", "serve"),
    ];
  if (key === "academy") {
    const unspent = available(p);
    return [
      "Star Tour",
      '<div class="tourHead">' +
        name +
        " · " +
        p.wins.length +
        "/4 wins</div>" +
        "<p>Beat a new rival to earn a training point. Collect all four court medals with this pilot.</p>" +
        b("Target drill · Best " + p.drill + "/10", "training") +
        drills() +
        b("Train your pilot · " + unspent + " points", "coach") +
        list(courts, (c, id) =>
          b(
            badge(worlds[c.port].color, worlds[c.port].name) +
              (p.wins.includes(id) ? "★ " : "") +
              c.court +
              " · " +
              c.name +
              versus(c.name),
            "court-" + id,
          ),
        ) +
        b("Shot guide · Combos & specials", "shots") +
        b("Activity · Train with phone motion", "activity") +
        "<p>In the drill, return ten feeds into the gold targets. Steer while holding Hit to aim. Pull back with Slice for a short target.</p>" +
        b("Sky Tennis", "serve"),
    ];
  }
  if (type === "court" && courts[i]) {
    const c = courts[i];
    const art = cast.find(([id]) => id === c.pilot)[2];
    const banter = [
      "",
      "I like a high lob. Think you can catch it before it bounces twice?",
      "My slices skim the glass. Stay low and aim for the corners.",
      "Keep dancing! Come up to the net if you want to catch my drop shots.",
      "My topspin kicks up off the clay. Show me your best smash!",
    ];
    return [
      c.court,
      badge(worlds[c.port].color, worlds[c.port].name) +
        "<p>" +
        c.hint +
        '</p><div class="challenger"><img alt="" src="img/' +
        art +
        '"><div><strong>' +
        c.name +
        "</strong><p>“" +
        banter[i] +
        "”</p><small>" +
        h2hText(readLog().h2h[c.name] || [0, 0]) +
        "</small></div></div>" +
        b("Play " + c.name + " · First to 5", "match-" + i) +
        "<p>Hold Hit to charge and move the pink aim marker. Tap twice to time your serve. Build Drive with rallies and perfect timing. At 100%, tap Drive or E to arm a powerful return or a defensive save.</p>" +
        b("Shot guide · Combos & specials", "shots") +
        b("Target drill", "training") +
        travel(c.port) +
        b("Star Tour", "academy"),
    ];
  }
  if (key === "coach")
    return [
      "Training room",
      '<div class="tourHead">' +
        name +
        " · " +
        available(p) +
        " points left</div><p>Earn a point at 3, 6 and 9 targets, and for each new Star Tour win. Training stays with this pilot.</p>" +
        specialties
          .map(
            (label, j) =>
              "<p>" +
              [
                "Faster steps and quicker dash recovery",
                "Longer reach and more time for perfect hits",
                "More pace on returns",
              ][j] +
              "</p>" +
              (p.ranks[j] === 3 || !available(p)
                ? "<strong>" + label + " · " + p.ranks[j] + "/3</strong>"
                : b("+ " + label + " · " + p.ranks[j] + "/3", "train-" + j)),
          )
          .join("") +
        b("Target drill · " + p.drill + "/10", "training") +
        b("Star Tour", "academy"),
    ];
  if (key === "capers")
    return [
      "Comet Capers",
      badge("#fd79b8", "Comet Orchard") +
        "<p>Run right to the rainbow. Tap Jump again in the air for a jetpack jump. Hold Jump as you bounce on a purple puffling to spring higher. Collect ten stars for a shield.</p>" +
        chapters
          .map((v, id) =>
            !id || done.has("chapter" + (id - 1))
              ? b(
                  (done.has("chapter" + id) ? "★ " : "") +
                    (id + 1) +
                    " · " +
                    v.name +
                    record("chapter" + id),
                  "level-" + id,
                )
              : "<p>" +
                v.name +
                " · Clear " +
                chapters[id - 1].name +
                " first</p>",
          )
          .join("") +
        "<p>Move with A and D or the stick. Space jumps and Shift sprints. Yellow pads launch you. Blue pads move and orange ones crumble. A flag saves your position for this run.</p>" +
        travel(3) +
        travel(14) +
        b("Games", "trials"),
    ];
  if (type === "port" && worlds[i])
    return [
      worlds[i].name,
      "<p>Choose an event to play here.</p>" +
        portGames(i)
          .map((v) => b(v.kind + " · " + v.name, v.link))
          .join("") +
        b("Star chart", "atlas"),
    ];
}
