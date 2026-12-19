// Playing together, on top of the batch 3 server (docs/server/world.md): the
// age question (L4), daily and weekly goals (F5), seasonal cups (F6), visits
// to a friend's island with likes (G2), and Loomworks rooms with text and
// focus blocks. Loaded only when a player first opens one of these, so the
// first play of a new visitor stays as small as before (K2).
//
// Trust rules: goals and cups come from the server's own records. The game
// shows the same goals offline from src/save/goals.js, but only the server
// says a goal is done, and only a claim the server accepts pays Wool.
import { $, esc, fmt, toast, openPanel, closePanel, woolIcon, medalDots, t } from "./ui.js?v=c42bff08888d";
import { N_, language } from "./strings.js?v=410b006c0d88";
import { games, districts } from "./data.js?v=25e6fcd8e395";
import { goalBoard, cupGames, seasonOf, seasonStart, SEASON_DAYS } from "../../src/save/goals.js?v=d105bce123a1";
import { createCalls } from "./loom-calls.js?v=ac996fb6a65f";
import { DAY, payouts } from "../../src/save/economy.js?v=2ab125c164ef";

// ---- Words --------------------------------------------------------------------
const goalText = {
  "finish-3": N_("Finish 3 games"),
  "finish-5": N_("Finish 5 games"),
  flagship: N_("Finish a flagship game"),
  medal: N_("Win any medal"),
  silver: N_("Win a silver medal or better"),
  gold: N_("Win a gold medal"),
  "two-districts": N_("Finish games in two districts"),
  "district-tour": N_("Finish a game in all five districts"),
  "gold-3": N_("Win three gold medals"),
  "finish-25": N_("Finish 25 games"),
  "medals-10": N_("Win ten medals"),
  "finish-10": N_("Finish 10 games"),
};
export const goalName = (id) =>
  id.startsWith("district-") && districts[id.slice(9)]
    ? t("Finish a game in {district}", { district: districts[id.slice(9)].name })
    : t(goalText[id] || id);

const errors = {
  offline: N_("You're offline. Try again when the connection is back."),
  "signed-out": N_("Your sign-in ended. Sign in again to use the Flock."),
  age: N_("Flock features, visits and Loomworks are for players 16 and over."),
  adult: N_("That's for players 18 and over."),
  "not-found": N_("Not found. It may have closed, or the code changed."),
  code: N_("That doesn't look like a room code."),
  limit: N_("You've reached the limit for that."),
  running: N_("A focus block is already running here."),
  slow: N_("One message a second, please."),
  "visit-first": N_("Visit the island first, then you can like it."),
  name: N_("Give the room a name of up to 40 characters."),
  url: N_("Pins take a share link from Google Docs or Drive, Figma, GitHub, Notion, Miro or Canva."),
  owner: N_("Only the room's owner can do that."),
  birth: N_("Choose your birth month and year."),
  text: N_("Messages are up to 500 characters of plain text."),
};
const say = (r) => t(errors[r.body?.error] || errors[r.status === 0 ? "offline" : ""] || N_("Something went wrong. Nothing changed."));

const left = (ms) => {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 2880 ? t("{n} days", { n: Math.round(m / 1440) }) : m >= 60 ? t("{h} h {m} min", { h: Math.floor(m / 60), m: m % 60 }) : t("{n} min", { n: m });
};
const clock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const bar = (have, need, label = "") => `<div class="progress" role="progressbar" aria-label="${esc(label || t("Progress"))}" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${have}"><i style="width:${Math.min(100, (have / need) * 100)}%"></i></div>`;
const tier = (n) => ([0, 1, 2, 3].includes(n) ? n : 0);
const num = (n) => (Number.isFinite(+n) ? Math.max(0, Math.trunc(+n)) : 0);

export function createTogether(ctx) {
  const { online, save } = ctx;
  let ageBand = null; // "adult", "16+", "under-16" once known this session
  let myPilot = null;

  // Names: the private name the player gave a friend, else their code, else a
  // short tag. Pilot ids never show in full.
  const nameOf = (pilot) => {
    if (pilot && pilot === myPilot) return t("You");
    const f = (ctx.flockCache || []).find((x) => x.pilot === pilot);
    return f?.label || f?.code || t("Pilot {id}", { id: String(pilot || "").slice(0, 6) });
  };
  async function whoAmI() {
    if (myPilot) return myPilot;
    const r = await online.call("me");
    if (r.status === 200) myPilot = r.body.pilot;
    return myPilot;
  }

  // ---- L4: the age question --------------------------------------------------
  // Asked once, the first time something social needs it. Only the month and
  // year are sent, and the server locks the answer.
  function agePanel(then) {
    const now = new Date();
    const fmtMonth = new Intl.DateTimeFormat(language(), { month: "long" });
    const months = Array.from({ length: 12 }, (_, i) => `<option value="${String(i + 1).padStart(2, "0")}">${esc(fmtMonth.format(new Date(2020, i, 15)))}</option>`).join("");
    const years = Array.from({ length: 100 }, (_, i) => now.getFullYear() - i)
      .map((y) => `<option value="${y}">${y}</option>`)
      .join("");
    openPanel(
      t("Before you join in"),
      `<p>${t("Friends, island visits and Loomworks rooms are for players 16 and over. Buying Wool and a few Loomworks tools are for adults.")}</p>
       <form data-form="age" class="ageForm">
         <fieldset><legend>${t("When were you born?")}</legend>
           <div class="row"><label class="sr" for="ageMonth">${t("Month")}</label><select id="ageMonth" name="month" required><option value="">${t("Month")}</option>${months}</select>
           <label class="sr" for="ageYear">${t("Year")}</label><select id="ageYear" name="year" required><option value="">${t("Year")}</option>${years}</select></div>
         </fieldset>
         <p class="note">${t("We keep only the month and year, never the day. You can't change it later, so please be accurate. Your game, Wool and backup keep working whatever you answer.")}</p>
         <div class="row"><button class="primary" type="submit">${t("Continue")}</button><button type="button" data-close>${t("Not now")}</button></div>
       </form>`,
      { focus: "#ageMonth" },
    );
    pendingAfterAge = then;
  }
  let pendingAfterAge = null;
  async function declare(f) {
    const month = f.month.value, year = f.year.value;
    if (!month || !year) return toast(t(errors.birth));
    const r = await online.call("age", { birth: `${year}-${month}` });
    if (r.status !== 200) return toast(say(r));
    ageBand = r.body.age;
    if (ageBand === "under-16") return youngPanel();
    toast(r.body.locked ? t("Your age was already set.") : t("Thanks. You're all set."));
    const then = pendingAfterAge;
    pendingAfterAge = null;
    then ? then() : closePanel();
  }
  function youngPanel() {
    openPanel(
      t("Flock features stay off"),
      `<p>${t("Friends, visits, boards and Loomworks rooms open when you turn 16. Until then nobody can find you, and you can't be messaged.")}</p>
       <p>${t("Everything else is yours: your island, every game, medals, Wool and the backup of your game.")}</p>
       <div class="row"><button class="primary" type="button" data-close>${t("Back to the game")}</button></div>`,
    );
  }
  // What the band is, without asking: a declared player gets it back, locked.
  async function band() {
    if (ageBand) return ageBand;
    const r = await online.call("age", {});
    if (r.status === 200) ageBand = r.body.age;
    return ageBand;
  }
  /** Handles the server's age answers. True when it took over. */
  function guard(r, retry) {
    const e = r.body?.error;
    if (e === "age-required") return agePanel(retry), true;
    if (e === "age") return youngPanel(), true;
    return false;
  }
  async function call(op, extra, retry) {
    const r = await online.call(op, extra);
    if (r.status === 200) return r;
    if (!guard(r, retry)) toast(say(r));
    return null;
  }
  function signInFirst(title, why) {
    openPanel(title, `<p>${why}</p><div class="row"><button class="primary" type="button" data-classic="account">${t("Sign in")}</button><button type="button" data-close>${t("Not now")}</button></div>`);
  }

  // ---- F5: daily and weekly goals ------------------------------------------------
  const current = () => ctx.handle?.save || save;
  const balance = () => current().wool.server?.balance ?? null;
  const waiting = (kind, ref) => current().wool.pending.some((c) => c.kind === kind && c.ref === ref);
  function goalRow(kind, g, live) {
    const pay = payouts[kind];
    const state = !live
      ? `<span class="tag">${t("Sign in to track")}</span>`
      : g.claimed
        ? `<span class="tag gold">${t("Claimed")}</span>`
        : waiting(kind, g.id)
          ? `<span class="tag">${t("Waiting for the server")}</span>`
          : g.done
            ? `<button class="primary" type="button" data-act="goal-claim" data-kind="${kind}" data-goal="${esc(g.id)}">${t("Claim {n}", { n: fmt(pay) })}</button>`
            : `<span class="tag">${woolIcon} ${fmt(pay)}</span>`;
    return `<li class="goal${g.done ? " done" : ""}${g.claimed ? " claimed" : ""}" data-goal="${esc(g.id)}">
      <span class="what"><b>${esc(goalName(g.id))}</b>${live ? `<small>${t("{have} of {need}", { have: num(g.progress), need: num(g.need) })}</small>${bar(num(g.progress), num(g.need) || 1, goalName(g.id))}` : ""}</span>${state}</li>`;
  }
  async function goalsPanel(note = "") {
    const now = Date.now();
    if (!online.hasSession) {
      const b = goalBoard(now, [], []);
      openPanel(
        t("Goals"),
        `<p>${t("Three goals a day and two a week, the same for everyone. Finished goals pay Wool once the server has checked your finishes.")}</p>
         <h3>${t("Today")} <small class="note">${t("New goals in {time}", { time: left(b.resets - now) })}</small></h3><ul class="goals">${b.daily.map((g) => goalRow("daily", g, false)).join("")}</ul>
         <h3>${t("This week")} <small class="note">${t("Resets in {time}", { time: left(b.weekResets - now) })}</small></h3><ul class="goals">${goalRow("light", b.light, false)}${goalRow("weekly", b.weekly, false)}</ul>
         <p class="note">${t("Sign in to track goals and claim their Wool. Goals count finishes the server has recorded, so they need an account.")}</p>
         <div class="row"><button class="primary" type="button" data-classic="account">${t("Sign in")}</button><button type="button" data-act="cups">${t("Season cups")}</button></div>`,
        { wide: true },
      );
      return;
    }
    const body = openPanel(t("Goals"), `<p class="note">${t("Loading…")}</p>`, { wide: true });
    const r = await online.call("goals");
    const live = r.status === 200;
    if (!live && guard(r, () => goalsPanel())) return;
    const b = live ? r.body : goalBoard(now, [], []);
    const daily = (Array.isArray(b.daily) ? b.daily : []).filter((g) => typeof g?.id === "string");
    const weekly = b.weekly && typeof b.weekly.id === "string" ? b.weekly : null;
    const light = b.light && b.light.id === "finish-10" ? b.light : null;
    const all = [...daily.map((g) => ["daily", g]), ...(light ? [["light", light]] : []), ...(weekly ? [["weekly", weekly]] : [])];
    const ready = all.filter(([k, g]) => g.done && !g.claimed && !waiting(k, g.id)).length;
    body.innerHTML = `${note ? `<p class="okNote" role="status">${esc(note)}</p>` : ""}
      ${live ? "" : `<p class="warn">${esc(say(r))} ${t("These are today's goals; progress shows when you're back online.")}</p>`}
      <h3>${t("Today")} <small class="note">${t("New goals in {time}", { time: left(num(b.resets) - now) })}</small></h3>
      <ul class="goals">${daily.map((g) => goalRow("daily", g, live)).join("")}</ul>
      <h3>${t("This week")} <small class="note">${t("Resets in {time}", { time: left(num(b.weekResets) - now) })}</small></h3>
      <ul class="goals">${light ? goalRow("light", light, live) : ""}${weekly ? goalRow("weekly", weekly, live) : ""}</ul>
      <p class="note">${t("Free practice doesn't count. A finish counts on the server's day (UTC) when it reaches the server, so play offline and it still counts once it syncs.")}</p>
      <div class="row">${ready > 1 ? `<button class="primary" type="button" data-act="goal-claim-all">${t("Claim all ({n})", { n: ready })}</button>` : ""}<button type="button" data-act="goals">${t("Refresh")}</button><button type="button" data-act="cups">${t("Season cups")}</button></div>`;
    ctx.goalsReady?.(ready);
  }
  async function claim(list) {
    const before = balance();
    for (const [kind, id] of list) if (!waiting(kind, id)) online.cloud.reward(kind, id);
    await online.cloud.flush();
    ctx.refreshWool?.();
    const still = list.filter(([k, id]) => waiting(k, id)).length;
    const after = balance();
    const got = before !== null && after !== null ? after - before : 0;
    goalsPanel(still ? t("Sent. The server hasn't seen every finish yet; it will check again at the next sync.") : got > 0 ? t("+{n} Wool from goals.", { n: fmt(got) }) : t("Claimed."));
  }

  // ---- F6: seasonal cups ----------------------------------------------------------
  async function cupsPanel() {
    const now = Date.now();
    let b = null, why = "";
    if (online.hasSession) {
      openPanel(t("Season cups"), `<p class="note">${t("Loading…")}</p>`, { wide: true });
      const r = await online.call("cups");
      if (r.status === 200) b = r.body;
      else if (guard(r, () => cupsPanel())) return;
      else why = say(r);
    }
    const season = b ? num(b.season) : seasonOf(now);
    const ends = b ? num(b.ends) : (seasonStart(season) + SEASON_DAYS) * DAY;
    const cupGame = b?.games && typeof b.games === "object" ? b.games : cupGames(season);
    const mine = new Map((Array.isArray(b?.mine) ? b.mine : []).map((c) => [c.district, tier(c.tier)]));
    const friends = Array.isArray(b?.friends) ? b.friends : [];
    const rows = Object.entries(districts)
      .map(([d, info]) => {
        const g = cupGame[d];
        const pals = friends.filter((f) => f.district === d);
        return `<div class="cup"><span class="cupIcon t${mine.get(d) || 0}" aria-hidden="true">🏆</span>
          <span class="what"><b style="color:${info.color}">${esc(info.name)}</b><small>${esc(games[g]?.name || g || "")}</small>
          ${pals.length ? `<small class="pals">${pals.slice(0, 4).map((f) => esc(nameOf(f.pilot)) + " " + medalDots(tier(f.tier))).join(" · ")}</small>` : ""}</span>
          ${medalDots(mine.get(d) || 0)}</div>`;
      })
      .join("");
    openPanel(
      t("Season cups"),
      `<p>${t("Season {n} · ends in {time}. Each district names one cup game a season; your best medal in it during the season is your cup. Cups are badges and pay no Wool.", { n: season + 1, time: left(ends - now) })}</p>
       ${why ? `<p class="warn">${esc(why)}</p>` : ""}
       <div class="cups">${rows}</div>
       ${b ? `<p class="note">${t("All seasons: {cups} cups, {gold} gold.", { cups: num(b.cups), gold: num(b.gold) })}</p>` : online.hasSession ? "" : `<p class="note">${t("Sign in to win cups. They're recorded with each finish the server accepts.")}</p>`}
       <div class="row"><button type="button" data-act="goals">${t("Goals")}</button><button type="button" data-act="shelf">${t("Trophy shelf")}</button></div>`,
      { wide: true },
    );
  }

  // ---- G2: island visits and likes ------------------------------------------------
  async function visit(pilot) {
    if (!online.hasSession) return signInFirst(t("Visit a friend"), t("Sign in and add friends to visit their islands."));
    const r = await call("visit", { pilot }, () => visit(pilot));
    if (!r) return;
    closePanel(true);
    ctx.visitIsland({ ...r.body, pilot, name: nameOf(pilot) });
  }
  async function like(pilot) {
    const r = await call("like", { pilot });
    if (!r) return;
    if (ctx.visiting?.pilot === pilot) Object.assign(ctx.visiting, { liked: true, likes: num(r.body.likes) });
    toast(t("You liked {name}'s island.", { name: esc(nameOf(pilot)) }));
    ctx.sfx?.("coin");
    if (ctx.visiting?.pilot === pilot) visitShelf();
  }
  // Their shelf: medals the server verified, best first.
  function visitShelf() {
    const v = ctx.visiting;
    if (!v) return;
    const shelf = (Array.isArray(v.shelf) ? v.shelf : []).slice(0, 60);
    openPanel(
      t("{name}'s island", { name: v.name }),
      `<p>${t("Island stage {stage} · {pieces} set pieces · {vehicles} vehicles", { stage: num(v.stage) + 1, pieces: (v.pieces || []).length, vehicles: (v.vehicles || []).length })}${v.hidden ? " · " + t("{n} pieces aren't shown yet", { n: num(v.hidden) }) : ""}</p>
       <div class="likeRow"><span class="likes" aria-live="polite">♥ ${fmt(num(v.likes))}</span>
         ${v.liked ? `<span class="tag gold">${t("You liked it today")}</span>` : `<button class="primary" type="button" data-act="island-like" data-pilot="${esc(v.pilot)}">♥ ${t("Like")}</button>`}</div>
       <h3>${t("Trophy shelf")}</h3>
       ${shelf.length ? `<div class="events">${shelf.map((m) => { const [g, ev] = String(m.medal).split("/"); return `<span>${esc(games[g]?.name || g)}</span><span>${esc((ev || "").replace(/-/g, " "))}</span>${medalDots(tier(m.tier))}`; }).join("")}</div>` : `<p class="note">${t("No verified medals yet.")}</p>`}
       <p class="note">${t("Visitors see only what the server has on record: verified medals and set pieces and vehicles it knows are owned.")}</p>
       <div class="row"><button type="button" data-act="home">${t("Fly home")}</button></div>`,
    );
  }
  async function statsPanel() {
    if (!online.hasSession) return signInFirst(t("Island visitors"), t("Sign in and add friends so they can visit your island."));
    const body = openPanel(t("Island visitors"), `<p class="note">${t("Loading…")}</p>`);
    const r = await call("island-stats", {}, () => statsPanel());
    if (!r) return closePanel(true);
    const s = r.body;
    const recent = Array.isArray(s.recent) ? s.recent : [];
    body.innerHTML = `<div class="statGrid"><div><b>${fmt(num(s.visits))}</b><small>${t("visits")}</small></div><div><b>${fmt(num(s.likes))}</b><small>${t("likes")}</small></div><div><b>${fmt(num(s.today))}</b><small>${t("visits today")}</small></div><div><b>${fmt(num(s.likesToday))}</b><small>${t("likes today")}</small></div></div>
      <h3>${t("Recent visitors")}</h3>
      ${recent.length ? `<ul class="people">${recent.map((v) => `<li><span class="who"><b>${esc(nameOf(v.visitor))}</b><small>${new Date(num(v.at)).toLocaleString(language())}${v.liked ? " · ♥" : ""}</small></span><button type="button" data-act="island-visit" data-pilot="${esc(v.visitor)}">${t("Visit back")}</button></li>`).join("")}</ul>` : `<p class="note">${t("No visitors yet. Friends can visit from their Flock.")}</p>`}
      <p class="note">${t("Only friends can visit, and only while both of you have Flock features on.")}</p>`;
  }

  // ---- Loomworks rooms ---------------------------------------------------------------
  // Room parts redraw on every heartbeat and the focus clock every second.
  // Write a part only when it changed, and if the keyboard was on a control
  // inside it, put focus back on the same control, so Tab never falls out of
  // the panel and a button never vanishes under a press.
  const focusKey = (e) =>
    e?.id ? "#" + CSS.escape(e.id) : e?.dataset?.act ? `[data-act="${CSS.escape(e.dataset.act)}"]${["pilot", "min", "url", "block", "n"].map((k) => (e.dataset[k] !== undefined ? `[data-${k}="${CSS.escape(e.dataset[k])}"]` : "")).join("")}` : null;
  function swap(box, html) {
    if (!box || box.dataset.html === html) return;
    const had = box.contains(document.activeElement) ? document.activeElement : null;
    const key = focusKey(had);
    const value = had && "value" in had ? had.value : null;
    box.innerHTML = box.dataset.html = html;
    if (!had) return;
    const again = (key && box.querySelector(key)) || box.querySelector("button, input, select, textarea, a[href]") || box.closest("#panel")?.querySelector("#panelClose");
    if (again) {
      if (value !== null && "value" in again && again.tagName !== "BUTTON") again.value = value;
      again.focus({ preventScroll: true });
    }
  }
  let room = null; // the open room: { id, after, messages, timer, tick, state }
  function stopRoom() {
    if (!room) return;
    clearTimeout(room.timer);
    clearInterval(room.tick);
    room.calls?.close();
    room = null;
  }
  async function loomPanel(note = "") {
    stopRoom();
    if (!online.hasSession) return signInFirst("Loomworks", t("Sign in to make or join a Loomworks room: a small room to work side by side, with text and shared focus blocks that pay a little Wool."));
    const body = openPanel(t("Loomworks rooms"), `<p class="note">${t("Loading…")}</p>`, { wide: true });
    const r = await online.call("loom-rooms");
    if (r.status !== 200) {
      if (guard(r, () => loomPanel())) return;
      body.innerHTML = `<p>${esc(say(r))}</p><div class="row"><button type="button" data-act="loom">${t("Try again")}</button></div>`;
      return;
    }
    const rooms = Array.isArray(r.body.rooms) ? r.body.rooms : [];
    body.innerHTML = `${note ? `<p class="okNote" role="status">${esc(note)}</p>` : ""}
      <p>${t("Small rooms to work side by side, joined only by invitation code. Start a focus block together: members seen for most of it earn {n} Wool per 25 minutes.", { n: fmt(payouts.focus) })}</p>
      ${rooms.length ? `<ul class="people rooms">${rooms.map((x) => `<li><span class="who"><b>${esc(x.name)}</b><small>${x.role === "owner" ? t("Your room") : t("Member")} · ${t("{n} members, {here} here now", { n: num(x.members), here: num(x.here) })}${x.code ? " · " + t("code {code}", { code: esc(x.code) }) : ""}</small></span><button class="primary" type="button" data-act="loom-open" data-room="${esc(x.room)}">${t("Open")}</button></li>`).join("")}</ul>` : `<p class="note">${t("No rooms yet. Make one and share its code, or join with a code a friend gave you.")}</p>`}
      <div class="twoCol">
        <form data-form="loom-create"><label for="loomName">${t("Make a room")}</label><div class="row"><input id="loomName" name="name" maxlength="40" autocomplete="off" placeholder="${esc(t("Study table"))}"><button class="primary" type="submit">${t("Make")}</button></div></form>
        <form data-form="loom-join"><label for="loomCode">${t("Join with a code")}</label><div class="row"><input id="loomCode" name="code" maxlength="11" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-2345"><button type="submit">${t("Join")}</button></div></form>
      </div>
      <p class="note">${t("Twelve members a room. There is no list or search of rooms. Report or mute anyone from the member list.")}</p>
      <div class="linkGrid" style="margin-top:8px"><button type="button" data-classic="terminal">${t("Big Computer")}</button><button type="button" data-classic="island-viva">${t("VivaPath showcase")}</button></div>`;
  }

  async function openRoom(id) {
    stopRoom();
    await whoAmI();
    band();
    room = { id, after: 0, messages: [], state: null, code: null };
    openPanel(
      "Loomworks",
      `<div id="loomRoom" class="loomRoom" data-room="${esc(id)}">
        <div class="loomHead"><b id="loomName">…</b><span id="loomCodeBox"></span></div>
        <figure id="loomScreen" class="loomScreen" hidden><video id="loomVideo" autoplay playsinline muted></video><figcaption><span id="loomScreenWho"></span><button type="button" data-act="loom-fullscreen">${t("Full screen")}</button></figcaption></figure>
        <div class="loomCols">
          <section class="loomChat"><ol id="loomLog" class="loomLog" aria-live="polite" aria-label="${t("Room text")}"></ol>
            <form data-form="loom-say" class="row"><label class="sr" for="loomText">${t("Message")}</label><input id="loomText" name="text" maxlength="500" autocomplete="off" placeholder="${esc(t("Say something to the room"))}"><button class="primary" type="submit">${t("Send")}</button></form></section>
          <aside><h3>${t("Voice and screen")}</h3><div id="loomCall" class="loomCall"></div><h3>${t("Focus")}</h3><div id="loomFocus"></div><h3>${t("Members")}</h3><ul id="loomMembers" class="people"></ul><div id="loomPins"></div>
            <div class="row"><button type="button" data-act="loom">${t("All rooms")}</button><button type="button" data-act="loom-leave">${t("Leave room")}</button></div></aside>
        </div></div>`,
      { wide: true, focus: "#loomText", onClose: stopRoom },
    );
    room.calls = ctx.loomCalls = createCalls({ room: id, me: myPilot, call: online.call, onChange: () => drawCall() });
    room.tick = setInterval(drawFocus, 1000);
    await beat(id);
  }
  // The heartbeat: every 12 s while the room is open (the server wants 10 to
  // 15), and faster while a call or a shared screen is being set up or live.
  async function beat(id) {
    if (!room || room.id !== id) return;
    clearTimeout(room.timer);
    const gen = (room.gen = (room.gen || 0) + 1);
    await poll();
    if (!room || room.id !== id || room.gen !== gen) return;
    room.timer = setTimeout(() => beat(id), room.calls?.pace() ?? 12000);
  }
  async function poll() {
    if (!room) return;
    const id = room.id;
    const r = await online.call("loom-state", { room: id, after: room.after });
    if (!room || room.id !== id || !$("#loomRoom")) return stopRoom();
    if (r.status !== 200) {
      if (r.status === 404) {
        stopRoom();
        return loomPanel(t("That room closed, or you're no longer a member."));
      }
      if (guard(r, () => openRoom(id))) return stopRoom();
      $("#loomName").textContent = say(r);
      return;
    }
    const s = r.body;
    room.state = s;
    const fresh = (Array.isArray(s.messages) ? s.messages : []).filter((m) => num(m.n) > room.after);
    for (const m of fresh) room.after = Math.max(room.after, num(m.n));
    room.messages.push(...fresh);
    if (room.messages.length > 200) room.messages.splice(0, room.messages.length - 200);
    draw(fresh);
    // Calls collapse heartbeats that arrive while they are busy into the latest.
    room.calls.update(s).catch(() => {});
  }
  function draw(fresh) {
    const s = room.state;
    $("#loomName").textContent = s.name || "Loomworks";
    const owner = s.role === "owner";
    swap($("#loomCodeBox"), owner ? `<button type="button" data-act="loom-code">${room.code ? t("Code {code} · new code", { code: esc(room.code) }) : t("Show the invitation code")}</button>` : "");
    const log = $("#loomLog");
    const atEnd = log.scrollTop + log.clientHeight >= log.scrollHeight - 30;
    if (!log.children.length && !fresh.length) log.innerHTML = `<li class="note">${t("No messages yet. Say hello.")}</li>`;
    if (fresh.length && log.querySelector(".note")) log.innerHTML = "";
    for (const m of fresh) {
      const li = document.createElement("li");
      const mine = m.pilot === myPilot;
      li.className = mine ? "mine" : "";
      li.innerHTML = `<b>${esc(nameOf(m.pilot))}</b> <small>${new Date(num(m.at)).toLocaleTimeString(language(), { hour: "2-digit", minute: "2-digit" })}</small>${mine ? "" : ` <button type="button" class="linkish" data-act="loom-report" data-pilot="${esc(m.pilot)}" data-n="${num(m.n)}" aria-label="${esc(t("Report this message"))}">${t("Report")}</button>`}<p>${esc(m.text)}</p>`;
      log.append(li);
    }
    if (atEnd || fresh.some((m) => m.pilot === myPilot)) log.scrollTop = log.scrollHeight;
    const members = Array.isArray(s.members) ? s.members : [];
    swap($("#loomMembers"), members
      .map((m) => `<li data-pilot="${esc(m.pilot)}"><span class="dot ${m.here ? "on" : ""}" role="img" aria-label="${m.here ? t("here now") : t("away")}"></span><span class="who"><b>${esc(nameOf(m.pilot))}</b><small>${m.role === "owner" ? t("Owner") : t("Member")}${m.muted ? " · " + t("muted") : ""}<span class="callTag"></span></small></span>
        ${m.pilot !== myPilot ? `<button type="button" data-act="person" data-pilot="${esc(m.pilot)}" aria-label="${esc(t("Safety options"))}">⋯</button>${owner ? `<button type="button" data-act="loom-kick" data-pilot="${esc(m.pilot)}">${t("Remove")}</button>` : ""}` : ""}</li>`)
      .join(""));
    const pins = Array.isArray(s.pins) ? s.pins : [];
    swap($("#loomPins"),
      ageBand === "adult"
        ? `<h3>${t("Pinned links")}</h3>${pins.length ? `<ul class="pins">${pins.map((p) => `<li><a href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">${esc(host(p.url))}</a><button type="button" class="linkish" data-act="loom-unpin" data-url="${esc(p.url)}">${t("Unpin")}</button></li>`).join("")}</ul>` : ""}
           <form data-form="loom-pin" class="row"><label class="sr" for="loomPin">${t("Pin a share link")}</label><input id="loomPin" name="url" type="url" inputmode="url" placeholder="https://docs.google.com/…"><button type="submit">${t("Pin")}</button></form>`
        : "");
    drawFocus();
    drawCall();
  }

  // ---- Voice and the shared screen (G11) -------------------------------------
  const callErrors = {
    "mic-denied": N_("The browser blocked the microphone. Allow it for this site, then join again."),
    "mic-missing": N_("No microphone was found."),
    "no-screen": N_("Screen sharing needs a computer browser. You can still watch someone else's."),
    taken: N_("Someone else is sharing their screen. One at a time."),
    failed: N_("That didn't work. Try again."),
  };
  let drawing = false;
  function drawCall() {
    if (drawing || !room?.calls) return;
    drawing = true;
    requestAnimationFrame(() => {
      drawing = false;
      const box = $("#loomCall");
      if (!room?.calls || !box) return;
      const c = room.calls, v = c.voice, sc = c.screen;
      const peers = new Map(v.peers.map((p) => [p.pilot, p.state]));
      const other = sc.presenter && sc.presenter !== myPilot ? sc.presenter : null;
      const html = `
        ${v.on
          ? `<p class="note" role="status">${t("You're in voice.")} ${peers.size ? t("{n} connected.", { n: [...peers.values()].filter((x) => x === "connected").length }) : t("Waiting for others to join.")}</p>
             <div class="row"><button type="button" data-act="loom-mic" aria-pressed="${!v.mic}">${v.mic ? t("Mute my mic") : t("Unmute my mic")}</button><button type="button" data-act="loom-voice-leave">${t("Leave voice")}</button></div>`
          : `${v.calling.length ? `<p class="okNote" role="status">${t("{name} is in voice.", { name: esc(nameOf(v.calling[0])) })}</p>` : ""}
             <div class="row"><button class="${v.calling.length ? "primary" : ""}" type="button" data-act="loom-voice" ${c.canTalk() ? "" : "disabled"}>${t("Join voice")}</button></div>`}
        ${sc.presenting
          ? `<p class="note" role="status">${t("You're sharing your screen. {n} watching.", { n: sc.viewers.filter((x) => x.state === "connected").length })}</p><div class="row"><button class="primary" type="button" data-act="loom-share-stop">${t("Stop sharing")}</button></div>`
          : other
            ? `<p class="note">${t("{name} is sharing their screen.", { name: esc(nameOf(other)) })}</p>`
            : c.canShare()
              ? `<div class="row"><button type="button" data-act="loom-share">${t("Share my screen")}</button></div>`
              : ""}
        <p class="note">${t("A shared screen is view-only: others watch, nobody can control it, and no logins are shared. Share a window rather than your whole screen when you can.")}</p>
        ${v.error || sc.error ? `<p class="warn" role="alert">${esc(t(callErrors[v.error || sc.error] || callErrors.failed))}</p>` : ""}`;
      // Only redraw what changed, so a button never moves under a press.
      swap(box, html);
      for (const li of document.querySelectorAll("#loomMembers li[data-pilot]")) {
        const p = li.dataset.pilot, tag = li.querySelector(".callTag");
        const st = p === myPilot ? (v.on ? "connected" : null) : peers.get(p);
        const bits = [];
        if (st === "connected") bits.push(t("in voice"));
        else if (st) bits.push(t("joining voice"));
        else if (v.calling.includes(p)) bits.push(t("in voice"));
        if (sc.presenter === p) bits.push(t("sharing screen"));
        if (tag) tag.textContent = bits.length ? " · " + bits.join(" · ") : "";
      }
      const fig = $("#loomScreen"), video = $("#loomVideo");
      const stream = sc.presenting ? sc.localStream : sc.stream;
      fig.hidden = !stream;
      if (video.srcObject !== stream) video.srcObject = stream || null;
      $("#loomScreenWho").textContent = sc.presenting ? t("Your screen, as the room sees it") : other ? t("{name}'s screen · view only", { name: nameOf(other) }) : "";
    });
  }
  const safeUrl = (u) => (/^https:\/\//.test(u) ? u : "#");
  const host = (u) => {
    try {
      const x = new URL(u);
      return x.hostname + (x.pathname.length > 1 ? x.pathname.slice(0, 24) + (x.pathname.length > 24 ? "…" : "") : "");
    } catch {
      return u;
    }
  };
  function drawFocus() {
    const box = $("#loomFocus");
    if (!room?.state || !box) return;
    const f = room.state.focus;
    const now = Date.now();
    let html;
    if (f && f.ends > now) {
      const starting = f.starts > now;
      const share = f.mine === null || f.mine === undefined ? null : num(f.mine);
      html = `<div class="focusClock${starting ? " soon" : ""}"><b>${clock((starting ? f.starts : f.ends) - now)}</b><small>${starting ? t("starts in") : t("{n}-minute block · {k} taking part", { n: num(f.minutes), k: num(f.taking) })}</small></div>
        ${share === null ? `<button class="primary" type="button" data-act="loom-focus-join">${t("Join the focus block")}</button>` : `${bar(share, num(f.minutes) || 25, t("Focus block"))}<p class="note">${t("{n} of {total} minutes counted. Keep this room open; time away isn't counted.", { n: share, total: num(f.minutes) })}</p>`}`;
    } else {
      const ended = f && f.mine !== null && f.mine !== undefined;
      const claimed = ended && (room.claimed?.has(f.block) || waiting("focus", f.block));
      html = `${ended ? `<p class="note">${t("Last block: {n} of {total} minutes counted.", { n: num(f.mine), total: num(f.minutes) })}</p>${claimed ? `<span class="tag">${t("Claim sent")}</span>` : `<button class="primary" type="button" data-act="loom-focus-claim" data-block="${esc(f.block)}">${t("Claim focus Wool")}</button>`}` : ""}
        <div class="row"><button type="button" data-act="loom-focus" data-min="25">${t("Start 25 minutes")}</button><button type="button" data-act="loom-focus" data-min="50">${t("Start 50 minutes")}</button></div>
        <p class="note">${t("Seen for 80% of a block pays {n} Wool per 25 minutes, up to four a day.", { n: fmt(payouts.focus) })}</p>`;
    }
    swap(box, html);
  }
  async function roomAct(op, extra = {}, then) {
    if (!room) return;
    const r = await call(op, { room: room.id, ...extra }, () => openRoom(room.id));
    if (!r) return;
    await then?.(r.body);
    await poll();
  }
  let unsent = null;
  let leaving = 0;

  const actions = {
    goals: () => goalsPanel(),
    cups: () => cupsPanel(),
    "goal-claim": (b) => claim([[b.dataset.kind, b.dataset.goal]]),
    "goal-claim-all": () => {
      const list = [...$("#panelBody").querySelectorAll("[data-act=goal-claim]")].map((b) => [b.dataset.kind, b.dataset.goal]);
      claim(list);
    },
    "island-visit": (b) => visit(b.dataset.pilot),
    "island-like": (b) => like(b.dataset.pilot),
    "island-stats": () => statsPanel(),
    "visit-shelf": () => visitShelf(),
    loom: () => loomPanel(),
    "loom-open": (b) => openRoom(b.dataset.room),
    "loom-code": () => roomAct("loom-code", {}, (b) => (room.code = b.code, toast(t("New code: {code}. The old one stopped working.", { code: esc(b.code) })))),
    "loom-kick": (b) => roomAct("loom-kick", { pilot: b.dataset.pilot }, () => toast(t("Removed. They can't join this room again."))),
    "loom-leave": async (b) => {
      // A second press confirms, so a stray tap never leaves a room. The
      // button says so for ten seconds, long enough on a slow device.
      if (Date.now() - leaving > 10000) {
        const asked = (leaving = Date.now());
        b.textContent = t("Press again to leave");
        // Once the ten seconds are over a press only asks again, so the
        // button stops promising that one more press leaves.
        setTimeout(() => leaving === asked && b.isConnected && (b.textContent = t("Leave room")), 10050);
        return;
      }
      leaving = 0;
      const id = room?.id;
      stopRoom();
      const r = await call("loom-leave", { room: id });
      if (r) loomPanel(t("You left the room."));
    },
    "loom-focus": (b) => roomAct("loom-focus", { minutes: +b.dataset.min }, () => toast(t("Focus block started. Stay in the room to have it counted."))),
    "loom-focus-join": () => roomAct("loom-focus-join", {}, () => toast(t("You joined the focus block."))),
    "loom-focus-claim": async (b) => {
      const block = b.dataset.block;
      const before = balance();
      online.cloud.reward("focus", block);
      (room.claimed ??= new Set()).add(block);
      drawFocus();
      await online.cloud.flush();
      ctx.refreshWool?.();
      const after = balance();
      const got = before !== null && after !== null ? after - before : 0;
      toast(got > 0 ? t("+{n} Wool for focusing.", { n: fmt(got) }) : waiting("focus", block) ? t("Sent. It pays once the block is over.") : t("No Wool this time: blocks pay when you were here for 80% of them, up to four a day."));
    },
    "loom-unpin": (b) => roomAct("loom-unpin", { url: b.dataset.url }),
    "loom-report": (b) => ctx.reportLine?.(b.dataset.pilot, +b.dataset.n),
    "loom-voice": () => room?.calls.joinVoice().then(() => room && beat(room.id)),
    "loom-voice-leave": () => room?.calls.leaveVoice(),
    "loom-mic": () => room?.calls.setMic(!room.calls.voice.mic),
    "loom-share": () => room?.calls.present().then((ok) => ok && (toast(t("Your screen is shared with the room, view-only.")), room && beat(room.id))),
    "loom-share-stop": () => room?.calls.stopPresenting(),
    "loom-fullscreen": () => $("#loomVideo")?.requestFullscreen?.().catch(() => {}),
  };
  const forms = {
    age: declare,
    "loom-create": async (f) => {
      const name = f.name.value.trim();
      if (!name) return toast(t(errors.name));
      const r = await call("loom-create", { name }, () => loomPanel());
      if (r) {
        await openRoom(r.body.room);
        if (room) room.code = r.body.code;
        toast(t("Room made. Share the code {code} with people you want in it.", { code: esc(r.body.code) }), { ms: 6000 });
      }
    },
    "loom-join": async (f) => {
      const code = f.code.value.trim();
      if (!code) return toast(t(errors.code));
      const r = await call("loom-join", { code }, () => loomPanel());
      if (r) openRoom(r.body.room);
    },
    "loom-say": async (f) => {
      const text = f.text.value.trim();
      if (!text || !room) return;
      f.text.value = "";
      // A resend after a lost answer reuses the nonce, so it never posts twice.
      if (unsent?.text !== text) unsent = { text, nonce: [...crypto.getRandomValues(new Uint8Array(12))].map((x) => (x % 36).toString(36)).join("") };
      const r = await online.call("loom-say", { room: room.id, text, nonce: unsent.nonce });
      if (r.status === 200) unsent = null;
      else {
        f.text.value = text;
        if (!guard(r, () => openRoom(room.id))) toast(say(r));
        return;
      }
      await poll();
    },
    "loom-pin": (f) => roomAct("loom-pin", { url: f.url.value.trim() }, () => (f.url.value = "")),
  };
  $("#panelBody").addEventListener("submit", (e) => {
    const f = e.target.closest("form[data-form]");
    if (!f || !forms[f.dataset.form]) return;
    e.preventDefault();
    forms[f.dataset.form](f);
  });

  return { actions, agePanel, guard, goalsPanel, cupsPanel, visit, visitShelf, statsPanel, loomPanel, openRoom, stopRoom, band, goalName };
}
