import { charm } from "./charms.js?v=77fbe68f92ee";
import { cast } from "./rules.js?v=0ae8478fd9fe";
import { canPilot } from "./wild.js?v=3415e7b27c00";
import { courses, replay } from "./starwing.js?v=68db5bf9b1f2";

const medalBar = (n) =>
  `<span class="wingStars" aria-label="${n} of 3 stars">${[1, 2, 3].map((v) => `<i class="${n >= v ? "won" : ""}">${charm("star")}</i>`).join("")}</span>`;
export const cupLink = (best) =>
  `<button class="wingLink" data-panel="starwing"><img alt="" src="img/astro.gif"><span><small>Flight school</small>Starwing Cup</span><strong>${charm("star")}${courses.reduce((s, _, i) => s + (best["starswing" + i] || 0), 0)}/9</strong>${charm("next")}</button>`;
function courseCard(c, i, best) {
  const key = "wing" + i,
    record = best[key];
  return `<button class="wingCard" data-panel="wing-${i}" style="--floor:${c.band};--accent:${c.hue}">
 <span class="ribbons"></span><img src="img/${c.art}.webp" alt=""><span><small>${c.className} · Hit ${c.goal} of ${c.gates.length}</small><b>${c.name}</b>
 <span class="wingGrade">${medalBar(best["stars" + key] || 0)}${record ? record.toFixed(2) + "s" : "Gold · " + c.par + "s"}</span></span>
 </button>`;
}
export function wingPage(best, ghost, b) {
  const available = courses.some((_, i) => replay(i, best["wing" + i]));
  return `<section class="hangar"><div class="wingTop"><span>${charm("bolt")} Choose a course</span><button data-panel="profile">Pilot skills</button></div>
 ${courses.map((c, i) => courseCard(c, i, best)).join("")}
 <p>Use the stick, arrows or WASD to steer towards the dot until it turns green. Hold Shift to boost and Space to brake. Centre hits recharge boost faster.</p>
 <p>Hit the course goal for bronze. Hit every gate for silver and finish within the target time for gold. Each miss adds two seconds.</p>
 <button role="switch" aria-checked="${ghost}" data-panel="ghost">${charm("orbit")} Show best flight · ${ghost ? "On" : "Off"}</button>
 <small>${!ghost ? "Your best time still saves. Flight replays are off." : available ? "Follow the mint marker when your best flight pulls ahead." : "Set a personal best to save a replay on this device."}</small>
 <div class="gameShort">${b("All games", "trials")}${b("Workshop", "craft")}</div></section>`;
}
export function wingFinish(r, b, best) {
  const course = courses[r.stage],
    record = best["wing" + r.stage];
  return `<section class="hangar"><div class="wingReport">${medalBar(r.stars)}<b>${course.name}</b>
 <strong>${r.seconds.toFixed(2)}s</strong>
 <small>${r.pb ? "New personal best" : record ? "Best · " + record.toFixed(2) + "s" : "Target · " + course.goal + " gates"}</small></div>
 <div class="wingNumbers"><div>${r.score}/${course.gates.length}<small>Gates</small></div><div>${r.perfect}<small>Bullseyes</small></div><div>+${r.penalty}s<small>Penalty</small></div></div>
 <p>${!r.won ? "Brake before sharp turns and line up the next star." : r.stars === 1 ? "Aim for every gate to earn silver." : r.stars === 2 ? "Beat " + course.par + "s for gold. Save boosts for the straights." : "Gold flight! You cleared every gate in time."}</p>
 <div class="gameShort">${b("Fly again", "wing-" + r.stage)}${b("All courses", "starwing")}</div>
 ${r.won && r.stage + 1 < courses.length ? b("Next · " + courses[r.stage + 1].name, "wing-" + (r.stage + 1)) : ""}</section>`;
}
export function buddyPage(chosen, buddy, bag, b) {
  const crew = cast
    .map(([key, name, image], i) => {
      if (i === chosen || !canPilot(bag, i)) return "";
      return `<button class="pal" aria-label="${name}" aria-pressed="${buddy === i}" data-panel="pal-${i}"><img alt="" src="img/${image}"><span>${name}</span></button>`;
    })
    .join("");
  return `<section class="hangar">
 <div class="crewPic"><img alt="" src="img/${cast[chosen][2]}"><div><small>${cast[chosen][1]}’s crew</small><strong>${buddy === null ? "Flying solo" : cast[buddy][1]}</strong></div>${buddy === null ? charm("herd") : `<img src="img/${cast[buddy][2]}" alt="">`}</div>
 <p>Choose an unlocked sheep to join you on walks and flights. Your companion spots sun crystals from 3 metres away and stays with you between visits. Only you can see them.</p>
 <div class="pals">${crew}</div>
 ${buddy !== null ? b("Fly solo", "pal-none") : ""}
 <div class="gameShort">${b("Find more sheep", "guide")}${b(buddy === null ? "Explore solo" : "Explore together", "wing-home")}</div></section>`;
}
const pauseInfo = {
  wing: [
    "Starwing Cup",
    "Aim for the centre star. Boost with Shift and brake with Space.",
  ],
  tennis: [
    "Sky Tennis",
    "Use Hit to serve or return. Hold to charge and move to aim. Try Slice for a spin shot.",
  ],
  comet: [
    "Comet Capers",
    "Use a second jump in the air to reach the next platform.",
  ],
  race: [
    "Ring Rally",
    "Steer up and down through the gates. Press Shift to boost.",
  ],
  hop: [
    "Macaron Run",
    "Jump from pad to pad. Use the shadows to judge your landing.",
  ],
  mail: [
    "Sky Mail",
    "Fly to the gold beacon. Use Space to climb and Q to descend.",
  ],
  dash: [
    "Comet Chase",
    "Follow the compass to the moving beacon. Use Space to climb and Q to descend.",
  ],
};
export function soloPause(mode, b) {
  const [name, tip] = pauseInfo[mode] || ["Adventure", ""];
  return [
    name + " · Paused",
    `<section class="hangar"><p>${tip}</p><button class="primary" data-panel="resume">${charm("play")} Resume</button><div class="gameShort">${b("Restart", "retry-game")}${b("Settings", "settings")}</div>
 ${mode === "wing" ? b("Starwing Cup", "starwing") : ""}${b("All games", "trials")}${b("Leave game", "leave-game")}</section>`,
  ];
}
export function companionChoice(bag, chosen, n) {
  return n !== chosen && canPilot(bag, n) ? n : null;
}
