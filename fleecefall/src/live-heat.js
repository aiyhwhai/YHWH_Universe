// Live heats (G6): racing friends in real time on the server's clock.
//
// Two parts. `heatPanel` is Fleecefall's way in: host a heat for one of a
// game's events, or join one with a code. `runHeat` is the race itself: the
// lobby, the shared countdown, live standings while racing and the result.
// It runs on whichever page plays the event: the classic game today
// (index.html?heat=<id>), a rebuilt Fleecefall game once one registers a
// starter for its events in the activity feed. It knows nothing about any
// game: games report their progress to the feed (src/activity-feed.js), and
// that progress becomes the server's checkpoints (src/live-heats.js).
//
// Trust rules: the server keeps the clock and the order; a heat pays no Wool
// of its own. The game's ordinary finish claim is what pays.
import { esc, t } from "./ui.js?v=c42bff08888d";
import { N_ } from "./strings.js?v=410b006c0d88";
import { games } from "./data.js?v=25e6fcd8e395";
import {
  HEAT_CHECKPOINTS,
  limits,
  heatEventsOf,
  isHeatEvent,
  eventLabel,
  checkpointAt,
  clockSample,
  untilStart,
  phase,
  raceTime,
  board,
  passQueue,
} from "../../src/live-heats.js?v=96c8b64d096f";
import { onActivity, starterFor, leadFor } from "../../src/activity-feed.js?v=0f44afd7fdc8";

const errors = {
  offline: N_("You're offline. Try again when the connection is back."),
  "signed-out": N_("Sign in to race friends live. Your session for this tab ended."),
  age: N_("Live heats are for players 16 and over."),
  "age-required": N_("Answer the age question in the Flock first, then race."),
  "not-found": N_("No heat with that code is waiting. It may have started, filled up or closed."),
  code: N_("That doesn't look like a heat code."),
  event: N_("That event can't be raced live."),
  host: N_("Only the host can start the heat."),
};
const say = (r) => t(errors[r?.body?.error] || errors[r?.status === 0 ? "offline" : ""] || N_("Something went wrong. Nothing changed."));

export const eventName = (event) => {
  const [game] = String(event).split("/");
  return `${games[game]?.name || ""} · ${eventLabel(event)}`;
};
const validHeat = (id) => typeof id === "string" && /^[a-f0-9]{24}$/.test(id);

/** Where an event plays: here, if this page registered a starter, else the classic game. */
export function startLineUrl(heat, base = new URL("../", location.href)) {
  const url = new URL(base);
  url.searchParams.set("heat", heat);
  url.searchParams.set("from", "fleecefall");
  return url.href;
}

/**
 * Fleecefall's panel for one game: host a heat for any of its raceable
 * events, or join with a code. `ctx` is Fleecefall's (online, openPanel…).
 */
export function heatPanel(ctx, game, { openPanel, closePanel, go = (url) => location.assign(url) }) {
  const events = heatEventsOf(game);
  const signedIn = ctx.online.hasSession;
  openPanel(
    t("Race friends live"),
    `<p>${t("Start a heat, share its code, and race up to eleven friends on the same clock. Places come from the server, so a slow connection never costs you a place.")}</p>
     ${signedIn ? "" : `<p class="note">${t("Sign in first: live heats need the Flock.")}</p>`}
     ${events.length ? `<form data-form="heat-create" class="heatForm"><label for="heatEvent">${t("Event")}</label>
        <div class="row"><select id="heatEvent" name="event">${events.map((e) => `<option value="${esc(e.event)}">${esc(eventLabel(e.event))}</option>`).join("")}</select>
        <button class="primary" type="submit" ${signedIn ? "" : "disabled"}>${t("Host a heat")}</button></div></form>` : `<p class="note">${t("This game has no race to share yet.")}</p>`}
     <form data-form="heat-join" class="heatForm"><label for="heatCode">${t("Join with a code")}</label>
        <div class="row"><input id="heatCode" name="code" maxlength="11" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-2345"><button type="submit" ${signedIn ? "" : "disabled"}>${t("Join")}</button></div></form>
     <p class="note" id="heatNote" role="status"></p>`,
    { focus: events.length ? "#heatEvent" : "#heatCode" },
  );
  const note = (text) => {
    const el = document.getElementById("heatNote");
    if (el) el.textContent = text;
  };
  const enter = async (heat) => {
    // Where does the event play? Ask the server which event this heat is.
    const r = await ctx.online.call("heat-state", { heat });
    const event = r.body?.event;
    closePanel(true);
    if (r.status === 200 && starterFor(event)) return runHeat({ heat, call: ctx.online.call });
    go(startLineUrl(heat));
  };
  document.querySelector("form[data-form=heat-create]")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const event = e.target.event.value;
    if (!isHeatEvent(event)) return note(t(errors.event));
    note(t("Opening the heat…"));
    const r = await ctx.online.call("heat-create", { event, checkpoints: HEAT_CHECKPOINTS });
    if (r.status !== 200) return r.body?.error === "age-required" ? ctx.askAge?.(() => heatPanel(ctx, game, { openPanel, closePanel, go })) : note(say(r));
    enter(r.body.heat);
  });
  document.querySelector("form[data-form=heat-join]")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = e.target.code.value.trim();
    if (!code) return note(t(errors.code));
    note(t("Looking for the heat…"));
    const r = await ctx.online.call("heat-join", { code });
    if (r.status !== 200) return r.body?.error === "age-required" ? ctx.askAge?.(() => heatPanel(ctx, game, { openPanel, closePanel, go })) : note(say(r));
    enter(r.body.heat);
  });
}

// ---- The race ---------------------------------------------------------------
const style = `
.liveHeat{position:fixed;z-index:60;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));width:min(360px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;
  background:rgba(14,18,40,.92);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:14px 16px;font:15px/1.4 system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.4)}
.liveHeat h2{font-size:17px;margin:0 0 4px}.liveHeat small{opacity:.8}
.liveHeat .lhCode{display:flex;gap:8px;align-items:center;margin:8px 0;font:700 20px/1 ui-monospace,monospace;letter-spacing:.08em}
.liveHeat ol{list-style:none;margin:8px 0;padding:0;display:grid;gap:6px}
.liveHeat li{display:grid;grid-template-columns:2ch 1fr auto;gap:8px;align-items:center}
.liveHeat li.me{font-weight:700}.liveHeat li.out{opacity:.55}
.liveHeat .lhBar{grid-column:2/4;height:6px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}
.liveHeat .lhBar i{display:block;height:100%;background:linear-gradient(90deg,#ffd34d,#ff7ab8)}
.liveHeat button,.liveHeat a.lhBtn{min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:inherit;font:inherit;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.liveHeat .primary{background:#ffd34d;color:#1b1640;border-color:#ffd34d;font-weight:700}
.liveHeat button:focus-visible,.liveHeat a:focus-visible{outline:3px solid #8fd3ff;outline-offset:2px}
.liveHeat .lhRow{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.liveHeat .lhCount{font:800 64px/1 system-ui,sans-serif;text-align:center;margin:6px 0}
.liveHeat.racing{width:min(260px,calc(100vw - 24px));padding:10px 12px;font-size:14px}
.liveHeat.racing .lhBar{height:4px}
@media (prefers-reduced-motion:no-preference){.liveHeat .lhBar i{transition:width .4s}}
`;

/**
 * Run a heat on this page. `call(op, extra)` is an account call resolving
 * { status, body }. `start(event)` begins the run (by default, the starter
 * the page registered for the event's game). `names(pilot)` names a racer.
 */
// How long a call may wait for its reply before it counts as offline.
const CALL_WAIT = 8000;

export function runHeat({ heat, call, start, home = null, now = () => Date.now(), root = document.body }) {
  if (!validHeat(heat)) return null;
  if (!document.getElementById("liveHeatStyle")) {
    const s = document.createElement("style");
    s.id = "liveHeatStyle";
    s.textContent = style;
    document.head.append(s);
  }
  document.querySelector(".liveHeat")?.remove();
  const box = document.createElement("section");
  box.className = "liveHeat";
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", t("Live heat"));
  box.innerHTML = `<p>${t("Joining the heat…")}</p>`;
  root.append(box);

  let view = null, clock = null, me = null, started = false, ended = false, retired = false, closed = false;
  let timer = 0, ticker = 0, lastPhase = "", lastHtml = "", names = new Map();
  const offset = () => clock?.offset || 0;
  const queue = passQueue({
    send: (cp) => timed("heat-pass", { cp }),
    me: () => me,
    onView: (v) => accept(v),
    now,
  });

  async function timed(op, extra = {}) {
    const sent = now();
    // A reply that never comes counts as offline, so nothing waits forever:
    // heartbeats go on and a checkpoint is sent again (the server counts it once).
    const r = await Promise.race([call(op, { heat, ...extra }), new Promise((done) => setTimeout(() => done({ status: 0, body: { error: "offline" } }), CALL_WAIT))]);
    clock = clockSample(r.body, sent, now(), clock);
    return r;
  }
  function accept(v) {
    if (!v || v.heat !== heat) return;
    view = v;
    // A reload mid-race picks up from what the server counted.
    const mine = v.racers?.find((r) => r.pilot === me);
    if (mine) queue.resume(Math.trunc(+mine.cp) || 0);
    draw();
  }
  const nameOf = (pilot) => (pilot === me ? t("You") : names.get(pilot) || t("Pilot {id}", { id: String(pilot).slice(0, 6) }));

  // One heartbeat at a time. A reply that never comes (a stalled connection)
  // counts as offline after a while, and nothing can end the chain early:
  // the next heartbeat is always set, and tick() restarts a chain that went
  // quiet, so the standings never freeze.
  let polling = false, polled = 0;
  async function poll() {
    clearTimeout(timer);
    if (closed || polling) return;
    polling = true;
    let r = { status: 0, body: {} };
    try {
      r = await timed("heat-state");
      if (!closed && r.status === 200) accept(r.body);
    } catch {
    } finally {
      polling = false;
      polled = now();
    }
    if (closed) return;
    if (r.status === 404 || r.status === 401) return fail(r);
    const p = phase(view, me, offset(), now());
    if (p === "over") return;
    timer = setTimeout(poll, p === "lobby" ? limits.lobby : p === "countdown" ? Math.min(limits.lobby, Math.max(250, untilStart(view, offset(), now()) - 400)) : limits.racing);
  }
  function fail(r) {
    box.innerHTML = `<h2>${t("Live heat")}</h2><p>${esc(say(r))}</p><div class="lhRow">${homeLink()}<button type="button" data-lh="close">${t("Close")}</button></div>`;
    stop();
  }
  const homeLink = () => (home ? `<a class="lhBtn" href="${esc(home)}">${t("My island")}</a>` : "");

  // The countdown runs off the server's clock, ten times a second.
  function tick() {
    if (closed) return;
    const left = untilStart(view, offset(), now());
    if (left !== null && !started && left <= (leadFor(view.event) ?? limits.lead)) {
      started = true;
      const go = start || starterFor(view.event);
      try {
        go?.(view.event);
      } catch {}
    }
    const p = phase(view, me, offset(), now());
    if (p !== lastPhase || p === "countdown" || p === "racing") draw();
    if (p !== "over" && !polling && polled && now() - polled > 2 * limits.racing + CALL_WAIT) poll();
  }

  // Progress from the game, whichever game it is.
  const unlisten = onActivity((note) => {
    if (!view || note.event !== view.event || !started || ended || retired) return;
    if (note.kind === "progress") queue.reach(checkpointAt(note.fraction, view.checkpoints));
    else if (note.kind === "finish") {
      ended = true;
      if (note.won) queue.reach(view.checkpoints).then(poll);
      else retire();
    } else if (note.kind === "leave") retire();
  });
  async function retire() {
    if (retired || closed) return;
    retired = ended = true;
    await queue.settled();
    await timed("heat-leave");
    poll();
  }

  function draw() {
    if (closed || !view) return;
    const p = phase(view, me, offset(), now());
    lastPhase = p;
    const rows = board(view);
    const host = view.host === me;
    const racing = p === "racing" || (p === "finished" && !view.over);
    box.classList.toggle("racing", p === "racing");
    const list = `<ol aria-label="${esc(t("Standings"))}">${rows
      .map((r) => {
        const what = r.finish !== null ? raceTime(r.finish) : r.out ? t("Out") : p === "lobby" ? t("Ready") : t("{n} of {total}", { n: r.cp, total: view.checkpoints });
        return `<li class="${r.pilot === me ? "me" : ""} ${r.out ? "out" : ""}"><b>${r.place}</b><span>${esc(nameOf(r.pilot))}</span><small>${esc(what)}</small>${p === "lobby" ? "" : `<span class="lhBar" aria-hidden="true"><i style="width:${Math.round(r.share * 100)}%"></i></span>`}</li>`;
      })
      .join("")}</ol>`;
    const head = `<h2>${t("Live heat")} · ${esc(eventName(view.event))}</h2>`;
    let html;
    if (p === "lobby")
      html = `${head}
        ${view.code ? `<p>${t("Share this code. Up to twelve can race.")}</p><div class="lhCode"><span id="lhCode">${esc(view.code)}</span><button type="button" data-lh="copy">${t("Copy")}</button></div>` : `<p><small>${t("Waiting for the host to start.")}</small></p>`}
        ${list}
        <div class="lhRow">${host ? `<button class="primary" type="button" data-lh="start">${rows.length > 1 ? t("Start the heat") : t("Start on my own")}</button>` : ""}<button type="button" data-lh="leave">${t("Leave")}</button></div>`;
    else if (p === "countdown") {
      const left = Math.max(1, Math.ceil(untilStart(view, offset(), now()) / 1000));
      html = `${head}<p class="lhCount" aria-live="assertive">${left}</p><p><small>${t("Everyone starts on the server's count.")}</small></p>${list}`;
    } else if (racing) {
      const time = raceTime(Math.max(0, -untilStart(view, offset(), now())));
      html = `<h2>${t("Live heat")} <small>${esc(time)}</small></h2>${list}${p === "finished" ? `<p><small>${t("Finished. Waiting for the others…")}</small></p>` : ""}`;
    } else {
      const mine = rows.find((r) => r.pilot === me);
      const verdict = p === "out" && !view.over
        ? t("You're out of this heat. The others are still racing.")
        : mine?.finish != null
          ? t("You finished {place} of {n}.", { place: mine.place, n: rows.length })
          : t("You didn't finish this one.");
      html = `${head}<p aria-live="polite"><b>${esc(view.over ? t("Heat over.") : "")}</b> ${esc(verdict)}</p>${list}
        <p><small>${t("Heats pay no Wool of their own: your finish pays as usual.")}</small></p>
        <div class="lhRow">${homeLink()}<button type="button" data-lh="close">${t("Close")}</button></div>`;
    }
    // Redraw only what changed, and keep focus on a button that survives it.
    if (html === lastHtml) return;
    lastHtml = html;
    const focused = document.activeElement?.dataset?.lh;
    box.innerHTML = html;
    if (focused) box.querySelector(`[data-lh="${focused}"]`)?.focus();
  }

  box.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-lh]");
    if (!b) return;
    const act = b.dataset.lh;
    if (act === "copy") {
      try {
        await navigator.clipboard.writeText(view?.code || "");
        b.textContent = t("Copied");
      } catch {}
    } else if (act === "start") {
      b.disabled = true;
      const r = await timed("heat-start");
      if (r.status === 200) accept(r.body);
      poll();
    } else if (act === "leave") {
      await timed("heat-leave");
      close();
    } else if (act === "close") close();
  });

  function stop() {
    clearTimeout(timer);
    clearInterval(ticker);
    queue.stop();
    unlisten();
  }
  function close() {
    closed = true;
    stop();
    box.remove();
  }

  (async () => {
    const [a, b] = await Promise.all([call("me"), call("friends")]);
    if (a.status !== 200) return fail(a);
    me = a.body.pilot;
    for (const f of (b.status === 200 && Array.isArray(b.body?.friends) ? b.body.friends : []))
      if (f?.pilot) names.set(f.pilot, String(f.label || f.code || "").slice(0, 40));
    await poll();
    ticker = setInterval(tick, 100);
  })();

  return {
    get view() {
      return view;
    },
    get passed() {
      return queue.passed;
    },
    get offset() {
      return offset();
    },
    phase: () => phase(view, me, offset(), now()),
    close,
  };
}
