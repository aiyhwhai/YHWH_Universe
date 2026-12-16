// Live heats (build list G6), the parts every page shares: which events can be
// raced live, how a game's progress becomes the server's checkpoints, the
// shared countdown on the server's clock, and the queue that reports
// checkpoints in order, spaced and retried. Pure: no DOM, no network; the
// runtime (fleecefall/src/live-heat.js) and the tests drive it.
//
// The server keeps the clock (live-flock/worker/heats.js, docs/server/world.md).
// A racer only says "I passed checkpoint n"; the server stamps it, refuses a
// skip (409 order), anything before the start (409 not-started), anything
// faster than 250 ms after the one before, and a finish under 3 s. Retries of
// a checkpoint already counted answer with the standing state.
//
// Any game takes part without knowing about heats: it reports its progress as
// a fraction through the activity feed (src/activity-feed.js). Checkpoints
// 1..n-1 are evenly spaced fractions of the course; checkpoint n is the
// finish, passed only on a won finish.
import {
  circuitTracks,
  wingStages,
  capersChapters,
  sportStages,
  quickModes,
} from "./save/migrate.js?v=8160e0ba6f87";

export const HEAT_CHECKPOINTS = 10;
export const limits = Object.freeze({
  // Server: the fastest a checkpoint can follow the one before (250 ms).
  // A little more, so clock jitter never makes one bounce.
  gap: 300,
  // How long before the start the game itself starts (its own ready count).
  lead: 1750,
  // Heartbeats: in the lobby and while racing (server: every 5 to 10 s).
  lobby: 2000,
  racing: 5000,
  // Retries of a lost checkpoint report.
  retry: 1000,
});

/**
 * Events that can be raced live, as server event ids ("game/event") with the
 * classic game's trial that plays them: [mode, stage, venue]. Only events
 * with a course and a finish line: matches (tennis, snooker), freestyle
 * sessions, puzzles and battles have no shared progress to race on.
 */
function table() {
  const list = [];
  const quick = Object.fromEntries(quickModes);
  for (const mode of ["race", "mail", "dash"])
    list.push({ event: quick[mode], trial: [mode, 0, 0] });
  circuitTracks.forEach((slug, venue) => {
    list.push({ event: "rocket-circuit/" + slug, trial: ["circuit", 0, venue] });
    list.push({ event: "rocket-circuit/" + slug + "-pulse", trial: ["circuit", 1, venue] });
  });
  wingStages.forEach((slug, stage) => list.push({ event: "comet-wing/" + slug, trial: ["wing", stage, 0] }));
  for (const [mode, game, stages] of sportStages)
    stages.forEach((slug, stage) => list.push({ event: game + "/" + slug, trial: [mode, stage, 0] }));
  capersChapters.forEach((slug, stage) => list.push({ event: "comet-capers/" + slug, trial: ["comet", stage, 0] }));
  return Object.freeze(list.map((e) => Object.freeze({ ...e, trial: Object.freeze(e.trial) })));
}
export const heatEvents = table();
const byEvent = new Map(heatEvents.map((e) => [e.event, e]));

export const isHeatEvent = (event) => byEvent.has(event);
export const heatEventsOf = (game) => heatEvents.filter((e) => e.event.startsWith(game + "/"));
/** The classic trial that plays `event`, or null. */
export const trialFor = (event) => byEvent.get(event)?.trial ?? null;
/**
 * The event a classic trial is, or null when it can't be raced live: a drill,
 * a freestyle session, practice or a mode with no course.
 */
export function classicEvent(mode, stage = 0, venue = 0, { drill = false, freestyle = false } = {}) {
  if (drill || freestyle) return null;
  const hit = heatEvents.find((e) => e.trial[0] === mode && e.trial[1] === stage && e.trial[2] === venue);
  return hit ? hit.event : null;
}
/** A readable name for an event slug: "aurora-rush-pulse" → "Aurora rush pulse". */
export const eventLabel = (event) => {
  const s = String(event || "").split("/")[1] || "";
  return s ? s[0].toUpperCase() + s.slice(1).replace(/-/g, " ") : "";
};

/**
 * The checkpoint a progress fraction has reached, for a heat of `n`
 * checkpoints. Never the finish: only a won finish passes checkpoint n.
 */
export function checkpointAt(fraction, n = HEAT_CHECKPOINTS) {
  if (!Number.isFinite(fraction) || n < 2) return 0;
  return Math.max(0, Math.min(n - 1, Math.floor(Math.min(1, fraction) * n + 1e-9)));
}

/**
 * The server's clock as seen from here: the offset to add to Date.now(),
 * from a reply carrying `now`, sent at `sent` and received at `got`. Of
 * several samples the one with the shortest round trip wins (`best`).
 */
export function clockSample(reply, sent, got, best = null) {
  if (!Number.isFinite(reply?.now) || !(got >= sent)) return best;
  const rtt = got - sent;
  const sample = { offset: reply.now - (sent + rtt / 2), rtt };
  return !best || rtt <= best.rtt ? sample : best;
}
/** Milliseconds to the start on the server's clock; negative once started. */
export const untilStart = (view, offset, now = Date.now()) =>
  Number.isFinite(view?.starts) ? view.starts - (now + offset) : null;

/** What the heat is doing for this racer: lobby, countdown, racing, finished, out or over. */
export function phase(view, me, offset = 0, now = Date.now()) {
  if (!view) return "lobby";
  if (view.over) return "over";
  const mine = (view.racers || []).find((r) => r.pilot === me);
  if (mine?.finish != null) return "finished";
  if (mine?.out) return "out";
  const left = untilStart(view, offset, now);
  if (left === null) return "lobby";
  return left > 0 ? "countdown" : "racing";
}

/** "1:23.4" from milliseconds. */
export function raceTime(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "–";
  const s = ms / 1000;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
}

/**
 * The standings, ready to draw: place, who, what they have done. `me` marks
 * the player; numbers are forced to numbers, since they come from a server.
 */
export function board(view) {
  const n = Math.max(1, Math.trunc(+view?.checkpoints) || 1);
  return (view?.racers || []).map((r) => {
    const cp = Math.max(0, Math.min(n, Math.trunc(+r.cp) || 0));
    const finish = Number.isFinite(+r.finish) && r.finish !== null ? +r.finish : null;
    return {
      pilot: String(r.pilot || ""),
      place: Math.max(1, Math.trunc(+r.place) || 1),
      cp,
      share: cp / n,
      finish,
      out: r.out === true,
    };
  });
}

/**
 * Reports checkpoints to the server in order, one at a time, at least
 * `limits.gap` apart, retrying lost replies (the server counts each once).
 * `send(cp)` resolves { status, body } (status 0: offline). `reach(cp)` asks
 * for every checkpoint up to cp; asking again for less does nothing.
 * `onView(view)` gets every state the server answers with.
 */
export function passQueue({ send, me = () => null, onView = () => {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)), now = () => Date.now() }) {
  let want = 0, done = 0, last = -Infinity, running = null, stopped = false;
  async function pump() {
    while (!stopped && done < want) {
      const next = done + 1;
      const pause = last + limits.gap - now();
      if (pause > 0) await wait(pause);
      if (stopped) break;
      let r;
      try {
        r = await send(next);
      } catch {
        r = { status: 0, body: {} };
      }
      if (r.body && Number.isFinite(r.body.now)) onView(r.body);
      const mine = Array.isArray(r.body?.racers) ? r.body.racers.find((x) => x.pilot === me()) : null;
      if (r.status === 200) {
        // The server may already be further on (an earlier retry got through).
        done = Math.max(next, Math.trunc(+mine?.cp) || 0);
        last = now();
        continue;
      }
      if (r.status === 409 && r.body?.error === "not-started") {
        await wait(limits.retry / 4);
        continue;
      }
      if (r.status === 409 && r.body?.error === "refused") {
        // Too soon after the one before, or the heat closed for us.
        last = now();
        if (r.body.over) break;
        continue;
      }
      if (r.status === 409 && r.body?.error === "order" && Number.isFinite(+mine?.cp)) {
        done = Math.trunc(+mine.cp);
        continue;
      }
      if (r.status === 0 || r.status >= 500) {
        await wait(limits.retry);
        continue;
      }
      // Anything else (heat gone, signed out, bad request): give up quietly.
      stopped = true;
    }
    running = null;
  }
  return {
    reach(cp) {
      if (stopped || !(cp > want)) return running;
      want = cp;
      return (running ??= pump());
    },
    get passed() {
      return done;
    },
    get wanted() {
      return want;
    },
    /** Start from what the server already has (a reload mid-race). */
    resume(cp) {
      done = Math.max(done, cp | 0);
      want = Math.max(want, done);
    },
    stop() {
      stopped = true;
    },
    settled: () => running || Promise.resolve(),
  };
}
