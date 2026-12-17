// The common game frame (build list E20): every game's pause and results
// screens share one shape. Pause always offers Resume, Restart and Leave, in
// that order, under the game's own tips. Results always lead with the same
// medal and payout strip, worked out by the same rules Fleecefall pays with
// (fleecefall/src/rules.js), so a player sees in every game what a run is
// worth on their island before they get there. The games' own summaries and
// buttons stay inside the frame, unchanged.
import { syncClassic } from "../fleecefall/src/rules.js?v=e1595c1b06bf";
import { games, tierNames } from "../fleecefall/src/data.js?v=0aad7c985257";
import { KEY } from "./save/store.js?v=bb4845a128e4";
import { normalise } from "./save/schema.js?v=edef6906062c";

const fmt = (n) => Math.round(n).toLocaleString("en-US");
const has = (html, key) => html.includes(`data-panel="${key}"`);

/**
 * Wrap a pause screen. `b(label, key)` is the game's button maker; `restart`
 * is the panel key that restarts this game (games that have their own pass it).
 */
export function pauseFrame(body, b, { restart = "retry-game" } = {}) {
  const missing = [];
  if (!has(body, "resume")) missing.push(b("Resume", "resume"));
  if (!/>\s*Restart/.test(body) && !has(body, restart)) missing.push(b("Restart", restart));
  if (!has(body, "leave-game") && !/>\s*(Leave|Exit)/.test(body)) missing.push(b("Leave game", "leave-game"));
  return `<div class="gameFrame" data-frame="pause">${body}${missing.length ? `<div class="frameBar">${missing.join("")}</div>` : ""}<p class="frameKeys">Esc or Start resumes</p></div>`;
}

/**
 * What this run is worth in Fleecefall: the medals it raised and the Wool
 * they pay, without changing either save. Null when the player has no
 * Fleecefall island yet (the first visit sets one up and pays from there).
 */
export function islandPayout(storage = globalThis.localStorage, now = Date.now()) {
  try {
    const text = storage.getItem(KEY);
    const old = JSON.parse(storage.getItem("odyssey"));
    if (!text || !old) return null;
    const save = normalise(JSON.parse(text), { now });
    const r = syncClassic(save, old, now);
    return { ...r, signedIn: !!save.wool.server };
  } catch {
    return null;
  }
}

/** Wrap a results screen with the shared medal and payout strip. */
export function resultsFrame(body, run, payout, { fromIsland = false } = {}) {
  let strip;
  const best = payout?.medals.reduce((a, m) => (m.to > (a?.to ?? 0) ? m : a), null);
  if (best) {
    const game = games[best.id.split("/")[0]];
    const first = payout.games.length ? " Includes a first-medal bonus." : "";
    strip = `<div class="frameStrip t${best.to}" role="status"><b class="frameMedal">${tierNames[best.to]}</b><span><strong>${tierNames[best.to]} medal · ${game?.name ?? "this game"}</strong><small>+${fmt(payout.wool)} Wool ${payout.signedIn ? "once the server confirms it" : "waiting on your island"}.${first}</small></span></div>`;
  } else if (payout) {
    strip = `<div class="frameStrip" role="status"><b class="frameMedal">–</b><span><strong>${run.won ? "No new medal this time" : "No medal this run"}</strong><small>${run.won ? "Beat your best time or score to raise your medal." : "Finish to earn a medal and Wool for your island."}</small></span></div>`;
  } else {
    strip = `<div class="frameStrip" role="status"><b class="frameMedal">★</b><span><strong>${run.won ? "Run complete" : "Run over"}</strong><small>Medals from this game come with you to your own island in RocketSheep Fleecefall.</small></span></div>`;
  }
  const home = fromIsland || payout ? `<div class="frameBar"><a class="frameHome" href="fleecefall/">${best ? "Collect on my island" : "My island"}</a></div>` : "";
  return `<div class="gameFrame" data-frame="results">${strip}${body}${home}</div>`;
}

// The activity feed (games report progress and finishes through the frame;
// live heats and anything else listen to it).
export {
  reportStart,
  reportProgress,
  reportFinish,
  reportLeave,
  onActivity,
  registerStarter,
} from "./activity-feed.js?v=0f44afd7fdc8";
