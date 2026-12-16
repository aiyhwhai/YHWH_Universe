// The activity feed: how a game tells the page around it how a run is going,
// part of the common game frame (E20, src/frame.js re-exports it). A game
// reports three things and needs to know nothing about who listens:
//
//   reportStart(event)            a run of `event` ("game/event") began
//   reportProgress(event, f)      f, from 0 to 1, of the course is behind it
//   reportFinish(event, { won })  the run ended; won if it reached the finish
//   reportLeave(event)            the player left the run before it ended
//
// Live heats (G6) listen to it, so any game that reports its progress can be
// raced live with no change to the game. A page that can start events
// registers a starter per game, so a heat knows where its event plays.
const listeners = new Set();
const starters = new Map();
let current = null;

function emit(kind, event, extra = {}) {
  const note = { kind, event, ...extra };
  for (const fn of listeners) {
    try {
      fn(note);
    } catch {}
  }
}

export function reportStart(event) {
  current = { event, fraction: 0 };
  emit("start", event);
}
export function reportProgress(event, fraction) {
  if (!Number.isFinite(fraction)) return;
  const f = Math.max(0, Math.min(1, fraction));
  if (current?.event !== event) reportStart(event);
  if (Math.abs(f - current.fraction) < 1e-3) return;
  current.fraction = f;
  emit("progress", event, { fraction: f });
}
export function reportFinish(event, { won = false } = {}) {
  if (current?.event !== event) reportStart(event);
  current = null;
  emit("finish", event, { won: !!won });
}
export function reportLeave(event) {
  if (current?.event !== event) return;
  current = null;
  emit("leave", event);
}
export const running = () => current && { ...current };

/** Listen to every report. Returns a function that stops listening. */
export function onActivity(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * A page that can play a game's events registers how to start one:
 * `start(event)` begins a run now. The last registration for a game wins.
 */
export function registerStarter(game, start, { lead = null } = {}) {
  const entry = { start, lead };
  starters.set(game, entry);
  return () => starters.get(game) === entry && starters.delete(game);
}
const entryFor = (event) => starters.get(String(event).split("/")[0]) || null;
export const starterFor = (event) => entryFor(event)?.start || null;
/**
 * How long before a heat's start the game must be started so its own
 * "Go" lands on the start (its countdown, and time to load), in ms.
 */
export const leadFor = (event) => entryFor(event)?.lead ?? null;
