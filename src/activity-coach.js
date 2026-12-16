// Shared coaching layer for the classic activities: rules, a first-run
// "How to play" card, medal ladders, a cause-based tip after every run and a
// small local record of medals and retries. Pure apart from the optional
// localStorage helpers at the bottom, so tests can drive it directly.
import { charm } from "./charms.js?v=77fbe68f92ee";

export const COACH_KEY = "rocketsheep.coach";

// Each entry keeps what makes the activity distinct (the "keep" line) next to
// its rules, three onboarding steps and the medal ladder shown before play.
export const activities = {
  mail: {
    name: "Sky Mail",
    keep: "A calm courier route: four fixed stars, one clock, pure flying.",
    rules: "Deliver all four stars before 48 seconds run out.",
    steps: [
      "Fly with WASD or the stick. Space climbs, Q dives.",
      "Follow the arrow beside the timer to the next star.",
      "Tap Shift (Dash) on long legs. The boost ring refills in about 3 seconds.",
    ],
    medals: ["All 4 stars", "Under 30 seconds", "Under 20 seconds"],
    limit: 48,
    goal: 4,
  },
  dash: {
    name: "Comet Chase",
    keep: "A longer seven-beacon loop that rewards height changes and dash timing.",
    rules: "Catch all seven beacons before 40 seconds run out.",
    steps: [
      "Beacons sit at different heights. Climb with Space, dive with Q.",
      "The arrow points to the next beacon and shows UP or DOWN.",
      "Dash out of each catch so the boost is ready again for the next one.",
    ],
    medals: ["All 7 beacons", "Under 30 seconds", "Under 22 seconds"],
    limit: 40,
    goal: 7,
  },
  race: {
    name: "Ring Rally",
    keep: "A straight sprint against Party Sheep where line-up matters more than steering skill.",
    rules: "Fly through at least eight of the ten rings. Beat Party Sheep's 15.2 seconds for the badge.",
    steps: [
      "You fly forward on your own. Steer left, right, up and down.",
      "The arrow in the score shows where the next ring is from you. A dot means lined up.",
      "Boost with Shift on the straights between rings to catch Party Sheep.",
    ],
    medals: ["8 rings", "9 rings or beat Party Sheep", "All 10 and beat Party Sheep"],
    goal: 10,
    rival: 15.16,
  },
  hop: {
    name: "Macaron Run",
    keep: "A short platform hop over the clouds with two drifting macarons.",
    rules: "Cross all seven platforms. A fall returns you to the gold checkpoint and adds 3 seconds.",
    steps: [
      "Jump with Space. Steer in the air with WASD or the stick.",
      "Your shadow shows where you will land. Mint platforms drift side to side.",
      "Wait for GO on a moving platform, then jump.",
    ],
    medals: ["Cross all 7", "Under 24 seconds", "Under 16 seconds, no falls"],
    goal: 7,
  },
  circuit: {
    name: "Rocket Circuit",
    keep: "Five-pilot jetpack racing with items, slipstream and speed pads.",
    rules: "Two laps against four rivals. Keep your shield up and finish first.",
    steps: [
      "Your jetpack accelerates by itself. Steer with A and D.",
      "Mint pads speed you up, pink pads repair your shield, gold ramps give a roll boost.",
      "Follow a rival to charge your slipstream, then steer out to pass.",
    ],
    medals: ["Finish the race", "Podium (top 3)", "Win"],
  },
  comet: {
    name: "Comet Capers",
    keep: "Side-on platforming with double jumps, bounces and checkpoint flags.",
    rules: "Reach the end of the stage before your hearts run out.",
    steps: [
      "Run with A and D. Jump with Space and jump again in the air.",
      "Bounce on bugs to defeat them. Flags save your place.",
      "Collect stars along the way: every tenth star helps you.",
    ],
    medals: ["Clear the stage", "Clear with 60% of the stars", "Clear with 85% of the stars and no hearts lost"],
  },
  wing: {
    name: "Starwing",
    keep: "Time-trial gates with bullseyes, penalties and a ghost of your best flight.",
    rules: "Fly through the gates. Missed gates add time. Aim for the centre star.",
    steps: [
      "Steer with the stick. Shift boosts, Space brakes.",
      "Brake before sharp turns and line up the next star.",
      "Turn on the ghost to race your best flight.",
    ],
    medals: ["Clear the course", "Every gate", "Every gate under par"],
  },
  bloom: {
    name: "Echo Bloom",
    keep: "A memory game: watch the lanterns, then play their song back.",
    rules: "Repeat each phrase on the numbered petals. A wrong note costs a heart and repeats the phrase.",
    steps: [
      "Watch. Each lantern lights with its number and its note.",
      "Play the numbers back with the petals or keys 1 to 4.",
      "The dots above the petals show how far through the phrase you are.",
    ],
    medals: ["Clear with a heart left", "Clear with 2 hearts", "Clear with every heart"],
  },
  pulse: {
    name: "Nova Bounce",
    keep: "An arena dodge: chase stars while jumping the expanding rings.",
    rules: "Collect the target stars before time runs out. A ring that catches you on the ground costs a heart.",
    steps: [
      "Run with WASD or the stick. Shift sprints.",
      "Jump with Space when the cue says JUMP: the ring is a step away.",
      "Sprint between stars and only jump when a ring is close.",
    ],
    medals: ["Clear with a heart left", "Clear with 2 hearts", "Clear with every heart"],
  },
  wild: {
    name: "Wild Flock",
    keep: "Find, battle and befriend twelve wild sheep across four islands.",
    rules: "Lower a wild sheep below the catch line, then throw a Star ball.",
    steps: [
      "Find wild sheep on the islands. The field guide shows where.",
      "Spark beats Mist, Mist beats Bloom and Bloom beats Spark.",
      "Stop attacking at the catch line and throw. Soft bop never knocks them out.",
    ],
    medals: ["Catch one", "Catch six", "Catch all twelve"],
  },
  duel: {
    name: "Flock Duel",
    keep: "A turn-based friendly duel between two players' sheep.",
    rules: "Both players pick a move at the same time each turn. The sheep with more HP after 24 rounds, or the last one standing, wins.",
    steps: [
      "Share the link with a friend to start.",
      "Power hits hardest, then cools down for two turns. Rest blocks most of a hit and heals.",
      "Elements count: Spark beats Mist, Mist beats Bloom, Bloom beats Spark.",
    ],
    medals: ["Play a duel", "Win a duel", "Win three duels"],
  },
  lyra: {
    name: "Lyra",
    keep: "A four-chapter shrine adventure, solo or co-op, with seals that persist.",
    rules: "Restore each chapter's seals and defeat the guardian. Seals you restore stay restored.",
    steps: [
      "Move and strike. Hold back when a sentry winds up.",
      "Restore seals to gain hearts. Nova (Q) clears the room around you.",
      "Bring a partner for five extra hearts and a second blade.",
    ],
    medals: ["Restore a seal", "Clear a chapter", "Clear all four"],
  },
};

export const coached = (mode) => !!activities[mode];

// Medal 0 to 3 for the activities whose ladder lives here. Starwing and the
// festival keep their own star ladders; pass their stars through.
export function grade(mode, r) {
  if (!r || r.practice) return 0;
  const won = !!r.won;
  if (mode === "mail" || mode === "dash") {
    if (!won) return 0;
    const [silver, gold] = mode === "mail" ? [30, 20] : [30, 22];
    return r.seconds <= gold ? 3 : r.seconds <= silver ? 2 : 1;
  }
  if (mode === "race") {
    if (r.score < 8) return 0;
    const fast = r.seconds < activities.race.rival;
    if (r.score === 10 && fast) return 3;
    return r.score >= 9 || fast ? 2 : 1;
  }
  if (mode === "hop") {
    if (!won) return 0;
    const falls = r.falls ?? Math.round((r.penalty || 0) / 3);
    if (r.seconds <= 16 && falls === 0) return 3;
    return r.seconds <= 24 ? 2 : 1;
  }
  if (mode === "circuit") {
    if (!r.life || (r.splits?.length ?? 0) < 2) return 0;
    return r.place === 1 ? 3 : r.place <= 3 ? 2 : 1;
  }
  if (mode === "comet") {
    if (!won) return 0;
    const share = r.total ? r.score / r.total : 0;
    const clean = r.full == null || r.life >= r.full;
    if (share >= 0.85 && clean) return 3;
    return share >= 0.6 ? 2 : 1;
  }
  if (r.stars != null) return r.stars;
  return won ? 1 : 0;
}

const s1 = (n) => n.toFixed(1) + "s";

// What the next medal asks for, in one line. Empty once gold is in hand.
export function nextGoal(mode, r, medal) {
  if (medal >= 3) return "";
  const a = activities[mode];
  if (!a) return "";
  if (mode === "mail" || mode === "dash") {
    if (!medal) return "Next · deliver all " + a.goal + (mode === "mail" ? " stars" : " beacons") + " in " + a.limit + "s";
    const target = medal === 1 ? 30 : mode === "mail" ? 20 : 22;
    return "Next · " + a.medals[medal] + " (" + s1(Math.max(0, r.seconds - target)) + " to find)";
  }
  if (mode === "race") {
    if (!medal) return "Next · " + (8 - r.score) + " more ring" + (8 - r.score === 1 ? "" : "s") + " for bronze";
    if (medal === 1) return "Next · one more ring, or beat Party Sheep";
    return r.score < 10
      ? "Next · catch all 10 rings and beat Party Sheep"
      : "Next · beat Party Sheep by " + s1(Math.max(0.1, r.seconds - a.rival));
  }
  if (mode === "hop") {
    if (!medal) return "Next · cross all 7 platforms";
    if (medal === 1) return "Next · finish under 24s";
    return "Next · under 16s without a fall";
  }
  if (mode === "circuit") {
    if (!medal) return "Next · finish both laps with shield left";
    return medal === 1 ? "Next · reach the podium" : "Next · win the race";
  }
  return "Next · " + a.medals[medal];
}

// One tip chosen from the cause of the result, not a generic line.
export function tip(mode, r) {
  if (!r) return "";
  const won = !!r.won;
  switch (mode) {
    case "mail":
    case "dash": {
      const goal = activities[mode].goal;
      if (!won)
        return (
          (goal - r.score) +
          (mode === "mail" ? " star" : " beacon") +
          (goal - r.score === 1 ? "" : "s") +
          " left when the clock ran out. Follow the arrow and dash on every long leg."
        );
      if (mode === "dash") return "Dash out of each catch. The ring on the boost button shows when it is ready.";
      return "Cut the corners: aim at the next star as soon as you collect one.";
    }
    case "race":
      if (r.score < 8)
        return "You missed " + (10 - r.score) + " rings. Line up early: the arrow shows where the next ring sits.";
      if (r.seconds >= activities.race.rival)
        return "Boost on the straights. Party Sheep crosses in 15.2 seconds.";
      return r.score < 10 ? "Fast enough! Now catch every ring." : "Perfect run. Try it again for a faster time.";
    case "hop": {
      const falls = r.falls ?? Math.round((r.penalty || 0) / 3);
      if (falls)
        return falls + (falls === 1 ? " fall" : " falls") + " cost " + falls * 3 + " seconds. Watch your shadow and wait for GO on the mint platforms.";
      return "Jump as soon as you land on still platforms. Only the mint ones need waiting for.";
    }
    case "circuit":
      if (!r.life) return "Shield gone. Fly through pink pads to repair and stay off the walls.";
      if ((r.pads || 0) < 3) return "Only " + (r.pads || 0) + " speed pads. Mint pads are the quickest way to gain places.";
      if (r.place > 1) return "Follow a rival to charge the slipstream, then steer out for the slingshot.";
      return "Try Pulse class for 18% more speed.";
    case "comet":
      if (!won)
        return "You reached " + Math.round(100 * Math.min(1, r.reach || 0)) + "% of the stage. Flags save your place. Jump again at the top of your jump to go further.";
      if (r.total && r.score / r.total < 0.85) return "Collected " + r.score + " of " + r.total + " stars. Take the high route for more.";
      return "Stomp bugs for bounces and keep every heart for gold.";
    case "bloom":
      if (!won) return "Say the numbers out loud as they light, then play them back. The dots show your place.";
      return r.stars < 3 ? "Keep every heart for three stars. Wait for 'Your turn' before you play." : "Every heart kept. Try the next level.";
    case "pulse":
      if (!won && r.life === 0) return "Jump when the cue says JUMP. Rings only hurt when you are on the ground.";
      if (!won) return "Out of time. Sprint with Shift between stars and only jump for close rings.";
      return r.stars < 3 ? "Keep every heart for three stars: jump only when JUMP shows." : "Every heart kept!";
    default:
      return "";
  }
}

// Wild Flock battle tips after a loss or a knock-out. `s` is the battle state.
export const elementNames = ["Spark", "Mist", "Bloom"];
export function wildTip(s) {
  if (!s?.result) return "";
  if (s.result === "fainted")
    return "Stop attacking at the catch line, then throw a Star ball. Soft bop never knocks a sheep out.";
  if (s.result === "lost") {
    const foe = s.w?.type;
    if (!Number.isInteger(foe)) return "Rest before your HP runs low.";
    const counter = (foe + 2) % 3;
    return elementNames[foe] + " sheep lose to " + elementNames[counter] + ". Pilot a " + elementNames[counter] + " sheep and Rest before your HP runs low.";
  }
  return "";
}

// Lyra loss tip from the room and what last hit the player.
export function lyraTip(s) {
  if (s?.result !== "lost") return "";
  if (s.room === 1) return "In the tide room, light one tile and run straight to the other before the tide turns.";
  if (s.room === 2) return "The guardian winds up before each strike. Step back, then strike twice.";
  return "Strike right after a sentry swings, and use Nova (Q) when you are surrounded." + (s.partner ? "" : " A partner adds five hearts.");
}

// Flock Duel summary line.
export function duelLine(won, turns) {
  return (won ? "You won" : "Good duel") + " in " + turns + (turns === 1 ? " turn" : " turns") + ". " + (won ? "Rematch to see if they adapt." : "Rest when their Power is ready, and Power while theirs cools down.");
}

// ---- Local records --------------------------------------------------------
export const emptyStore = () => ({ seen: {}, medal: {}, runs: {}, fails: {} });
export function cleanStore(raw) {
  const s = emptyStore();
  if (!raw || typeof raw !== "object") return s;
  for (const k of Object.keys(activities)) {
    if (raw.seen?.[k] === true) s.seen[k] = true;
    const m = Number(raw.medal?.[k]);
    if (m >= 1 && m <= 3) s.medal[k] = Math.floor(m);
    const n = Number(raw.runs?.[k]);
    if (n > 0) s.runs[k] = Math.min(1e6, Math.floor(n));
    const f = Number(raw.fails?.[k]);
    if (f > 0) s.fails[k] = Math.min(99, Math.floor(f));
  }
  return s;
}
// Updates the store for a finished run. Returns what changed for the card.
export function remember(store, mode, medal, won) {
  if (!activities[mode]) return { improved: false, previous: 0, fails: 0 };
  const previous = store.medal[mode] || 0;
  store.runs[mode] = (store.runs[mode] || 0) + 1;
  store.fails[mode] = won ? 0 : Math.min(99, (store.fails[mode] || 0) + 1);
  if (medal > previous) store.medal[mode] = medal;
  return { improved: medal > previous, previous, fails: store.fails[mode] };
}

// ---- HTML ----------------------------------------------------------------
export const medalRow = (n) =>
  `<span class="prizes coachMedals" aria-label="${n} of 3 medals">${[1, 2, 3].map((i) => `<span class="${i <= n ? "won" : ""}">${charm("star")}</span>`).join("")}</span>`;
const steps = (a) => `<ol class="coachSteps">${a.steps.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const ladder = (a) =>
  `<ul class="coachLadder">${a.medals.map((t, i) => `<li><span>${["Bronze", "Silver", "Gold"][i]}</span>${t}</li>`).join("")}</ul>`;

// First-run card. `start` is the panel key that launches the run.
export function howTo(mode, b, start, medal = 0) {
  const a = activities[mode];
  return `<section class="coachCard"><p class="coachRules">${a.rules}</p>${steps(a)}${ladder(a)}${medal ? `<p>Your best · ${medalRow(medal)}</p>` : ""}${b("Start", start)}</section>`;
}

// Coaching block for a finish card. `info` comes from remember().
export function coachBlock(mode, r, medal, info, prevBest) {
  const a = activities[mode];
  if (!a) return "";
  let delta = "";
  if (r.won && Number.isFinite(prevBest) && !["circuit", "comet"].includes(mode)) {
    const d = r.seconds - prevBest;
    delta = d < 0 ? "New best · " + (-d).toFixed(1) + "s faster" : "Best " + prevBest.toFixed(1) + "s · " + d.toFixed(1) + "s behind";
  }
  const next = nextGoal(mode, r, medal);
  return `<div class="coachBox" data-medal="${medal}">${medalRow(medal)}<b>${medal ? ["Bronze", "Silver", "Gold"][medal - 1] + (info.improved ? " · new medal!" : "") : "No medal yet"}</b>${delta ? `<small>${delta}</small>` : ""}${next ? `<small>${next}</small>` : ""}<p class="coachTip">${tip(mode, r)}</p>${info.fails >= 2 ? `<details class="coachHelp" open><summary>How to play</summary>${steps(a)}</details>` : ""}</div>`;
}

// ---- Storage --------------------------------------------------------------
export function loadCoach(storage = globalThis.localStorage) {
  try {
    return cleanStore(JSON.parse(storage?.getItem(COACH_KEY) || "null"));
  } catch {
    return emptyStore();
  }
}
export function saveCoach(store, storage = globalThis.localStorage) {
  try {
    storage?.setItem(COACH_KEY, JSON.stringify(store));
  } catch {
    /* Private mode or a full quota keeps the run working. */
  }
}
