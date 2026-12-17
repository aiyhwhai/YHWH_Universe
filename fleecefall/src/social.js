// Account screens on top of online.js: the sync badge and the "which game?"
// choice (B6, B7), the Flock with friend codes, requests and private names
// (G1), safety tools (G8), friend boards (G4), Wool history and account data
// export and deletion (B8). Guests see what signing in adds and a way to do it.
import { $, esc, fmt, toast, openPanel, closePanel, panelOpen, woolIcon, t } from "./ui.js?v=114611a80975";
import { N_, language } from "./strings.js?v=3503204c4125";
import { games, tierNames } from "./data.js?v=ee915be95423";
import { sheepLooks } from "./models.js?v=90a554a841dc";
// Numbers from the server are shown as whole numbers only (L2: defence in
// depth, since t() fills slots without escaping).
const num = (n) => (Number.isFinite(+n) ? Math.max(0, Math.trunc(+n)) : 0);

const reasons = [
  ["harassment", N_("Bullying or harassment")],
  ["hate", N_("Hate or slurs")],
  ["cheating", N_("Cheating")],
  ["inappropriate", N_("Inappropriate name or content")],
  ["spam", N_("Spam")],
  ["underage", N_("May be under age")],
  ["other", N_("Something else")],
];
const errors = {
  offline: N_("You're offline. Try again when the connection is back."),
  "signed-out": N_("Your sign-in ended. Sign in again to use the Flock."),
  "not-found": N_("No pilot has that code, or they aren't taking requests."),
  code: N_("That doesn't look like a friend code. Codes look like ABCD-2345."),
  full: N_("Your Flock list is full."),
  "social-off": N_("Turn on Flock features first to send requests."),
  self: N_("That's your own code."),
  busy: N_("You've sent a lot of reports today. Our team is on it."),
  retry: N_("Couldn't make a new code just now. Try again."),
  age: N_("Flock features, visits and Loomworks are for players 16 and over."),
  adult: N_("That's for players 18 and over."),
};
const say = (r) => t(errors[r.body?.error] || errors[r.status === 0 ? "offline" : ""] || N_("Something went wrong. Nothing changed."));
// The server checks this exact English phrase; players may type it translated.
const phrase = N_("delete my account");
const fmtTime = (ms) => {
  if (ms === null || ms === undefined) return "";
  const s = ms / 1000;
  return s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}` : t("{n} s", { n: s.toFixed(2) });
};
const ago = (when) => {
  const m = Math.round((Date.now() - when) / 60000);
  return m < 1 ? t("just now") : m < 60 ? t("{n} min ago", { n: m }) : m < 1440 ? t("{n} h ago", { n: Math.round(m / 60) }) : t("{n} d ago", { n: Math.round(m / 1440) });
};

export function createSocial(ctx) {
  const { online, save } = ctx;
  let me = null;
  let shields = { blocked: [], muted: [] };
  let chosen = null;

  // ---- Sync badge and the guest-meets-account choice -----------------------
  const chip = $("#syncChip");
  const labels = {
    connecting: [N_("Connecting"), "spin"],
    syncing: [N_("Saving"), "spin"],
    synced: [N_("Saved to your account"), "ok"],
    offline: [N_("Offline · saved here"), "warn"],
    choose: [N_("Choose a game"), "warn"],
    "signed-out": [N_("Signed out"), "warn"],
    error: [N_("Not synced"), "warn"],
  };
  const waiting = (n) => (n === 1 ? t("1 reward waiting") : t("{n} rewards waiting", { n }));
  function badge(st) {
    const l = labels[st.status];
    chip.hidden = !l;
    if (l) {
      chip.dataset.state = l[1];
      chip.title = t(l[0]) + (st.lastSynced ? ` · ${ago(st.lastSynced)}` : "") + (st.pending ? ` · ${waiting(st.pending)}` : "");
      chip.setAttribute("aria-label", t("Account and backup") + ": " + chip.title);
      $("#syncText").textContent = t(l[0]);
    }
  }
  online.subscribe((st) => {
    badge(st);
    if (st.status === "choose" && !panelOpen()) choosePanel();
    ctx.refreshWool?.();
  });
  chip?.addEventListener("click", () => accountPanel());

  function summary(s, title) {
    return `<div class="gameCard"><b>${title}</b>
      <ul><li>${s.medals === 1 ? t("1 medal ({gold} gold)", { gold: s.gold }) : t("{n} medals ({gold} gold)", { n: s.medals, gold: s.gold })}</li><li>${s.pieces === 1 ? t("Island stage {stage}, 1 piece", { stage: s.island + 1 }) : t("Island stage {stage}, {n} pieces", { stage: s.island + 1, n: s.pieces })}</li>
      <li>${t("{flock} sheep caught · {vehicles} vehicles", { flock: s.flock, vehicles: s.vehicles })}</li><li>${woolIcon}${t("{n} Wool", { n: fmt(s.wool) })}</li><li class="note">${t("Last played {when}", { when: ago(s.updated) })}</li></ul></div>`;
  }
  function choosePanel() {
    const c = online.state.choice;
    if (!c) return;
    openPanel(
      t("Two games found"),
      `<p>${t("This device has a game, and your account already has another one. Your Wool and anything you bought are safe on the account either way.")}</p>
       <div class="twoCol">${summary(c.device, t("On this device"))}${summary(c.cloud, t("On your account"))}</div>
       <div class="menuList">
         <button type="button" class="primary" data-act="sync-both"><span>${t("Keep everything from both")}<small>${t("Recommended. Medals, pieces and sheep from both games; this device's island layout and looks.")}</small></span></button>
         <button type="button" data-act="sync-device"><span>${t("Continue this device's game")}<small>${t("The account's game is kept for 30 days in case you change your mind.")}</small></span></button>
         <button type="button" data-act="sync-cloud"><span>${t("Continue the account's game")}<small>${t("This device's game is kept on this device as a backup.")}</small></span></button>
       </div>`,
      { focus: "[data-act=sync-both]" },
    );
  }
  async function resolve(option) {
    closePanel(true);
    const st = await online.choose(option);
    if (st.status === "synced") {
      toast(t("Your game is saved to your account."));
      ctx.reload?.();
    } else toast(t("Couldn't finish syncing. Your game is safe on this device."));
  }

  // ---- Account panel ---------------------------------------------------------
  function accountPanel() {
    if (!online.hasSession) {
      openPanel(
        t("Account and backup"),
        `<p>${t("Sign in with Phantom or Google to keep your island, garage and medals safe on a new phone or after clearing the browser, and to add friends.")}</p>
         <ul class="perks"><li>${t("Automatic backup of your whole game")}</li><li>${t("Friends, friend codes and friend boards")}</li><li>${t("Wool kept on your account, checked by the server")}</li></ul>
         <p class="note">${t("Signing in is optional. Guests keep playing either way. Sign-in opens in the classic game and brings you back here.")}</p>
         <div class="row"><button class="primary" type="button" data-classic="account">${t("Sign in")}</button><button type="button" data-close>${t("Not now")}</button></div>`,
      );
      return;
    }
    const st = online.state;
    const status = t(labels[st.status]?.[0] || N_("Signed in"));
    openPanel(
      t("Account and backup"),
      `<div class="gameCard"><b>${esc(status)}</b>
        <p class="note">${st.lastSynced ? t("Last saved to your account {when}.", { when: ago(st.lastSynced) }) : t("Not saved to your account yet.")}${st.pending ? " " + (st.pending === 1 ? t("1 reward waiting for the server.") : t("{n} rewards waiting for the server.", { n: st.pending })) : ""}${st.error ? ` (${esc(st.error)})` : ""}</p>
        ${st.status === "offline" || st.status === "error" ? `<button type="button" data-act="sync-now">${t("Try again now")}</button>` : ""}
        ${st.undo ? `<button type="button" data-act="sync-undo">${t("Bring back the account's earlier game")}</button>` : ""}</div>
       <div class="menuList">
        <button type="button" data-act="flock"><span>${t("Flock")}<small>${t("Friends, friend code and boards")}</small></span></button>
        <button type="button" data-act="wool-history"><span>${t("Wool history")}<small>${t("Every Wool change on your account")}</small></span></button>
        <button type="button" data-act="safety"><span>${t("Blocked and muted")}<small>${t("People you've blocked or muted")}</small></span></button>
        <button type="button" data-act="export"><span>${t("Download my data")}<small>${t("Everything held about your account, as one file")}</small></span></button>
        <button type="button" data-act="delete"><span>${t("Delete my account")}<small>${t("Removes your account and its cloud game")}</small></span></button>
        <button type="button" data-act="sign-out"><span>${t("Sign out")}<small>${t("Your game stays on this device")}</small></span></button>
       </div>`,
    );
  }

  // ---- Flock -------------------------------------------------------------------
  function look(sheep) {
    const s = sheepLooks[sheep];
    return `<i class="face" style="--wool:${s?.wool || "#fff"};--face:${s?.face || "#2b2142"}" aria-hidden="true"></i>`;
  }
  async function flockPanel(note = "") {
    if (!online.hasSession) return accountPanel();
    const body = openPanel(t("Flock"), `<p class="note">${t("Loading your Flock…")}</p>`, { wide: true });
    const [a, b, c] = await Promise.all([online.call("me"), online.call("friends"), online.call("shields")]);
    // L4: the first social screen asks the birth month once.
    if ([a, b].some((r) => r.body?.error === "age-required")) return ctx.askAge(() => flockPanel(note));
    if (a.status !== 200 || b.status !== 200) {
      body.innerHTML = `<p>${esc(say(a.status !== 200 ? a : b))}</p><div class="row"><button type="button" data-act="flock">${t("Try again")}</button></div>`;
      return;
    }
    me = a.body;
    if (c.status === 200) shields = c.body;
    const list = b.body.friends;
    const friends = list.filter((f) => f.state === "friends");
    const received = list.filter((f) => f.state === "received");
    const sent = list.filter((f) => f.state === "sent");
    const muted = (p) => shields.muted.includes(p);
    body.innerHTML = `
      ${note ? `<p class="okNote" role="status">${esc(note)}</p>` : ""}
      <div class="codeCard">
        <div><small>${t("Your friend code")}</small><b id="myCode">${esc(me.code || "----")}</b></div>
        <button type="button" data-act="copy-code">${t("Copy")}</button>
        <button type="button" data-act="new-code" title="${t("Your old code stops working")}">${t("New code")}</button>
      </div>
      <div class="setting"><span id="flockFeatures">${t("Flock features")}<br><small class="note">${t("Off: nobody can find you by code, you're hidden from boards, and friends see you as away.")}</small></span>
        <button class="toggle" type="button" data-act="social" aria-describedby="flockFeatures" aria-pressed="${me.social}"><span class="sr">${t("Flock features")}: </span>${me.social ? t("On") : t("Off")}</button></div>
      <form class="addFriend" data-form="add">
        <label for="friendCode">${t("Add a friend by code")}</label>
        <div class="row"><input id="friendCode" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="11" placeholder="ABCD-2345" ${me.social ? "" : "disabled"}>
        <button class="primary" type="submit" ${me.social ? "" : "disabled"}>${t("Send request")}</button></div>
      </form>
      ${received.length ? `<h3>${t("Requests for you")}</h3><ul class="people">${received
        .map((f) => `<li><span class="who"><b>${esc(f.code || t("A pilot"))}</b><small>${t("wants to join your Flock")}</small></span>
          <button type="button" class="primary" data-act="accept" data-pilot="${esc(f.pilot)}">${t("Accept")}</button>
          <button type="button" data-act="remove" data-pilot="${esc(f.pilot)}">${t("Decline")}</button>
          <button type="button" data-act="person" data-pilot="${esc(f.pilot)}" aria-label="${t("Safety options")}">⋯</button></li>`)
        .join("")}</ul>` : ""}
      <h3>${t("Friends")} <small>${friends.length}</small></h3>
      ${friends.length ? `<ul class="people">${friends
        .map((f) => `<li>${look(f.look?.sheep)}<span class="who"><b>${esc(f.label || f.code || t("Friend"))}</b>
            <small>${f.away ? t("Away") : t("Island stage {stage}", { stage: num(f.look?.island) + 1 }) + " · " + (num(f.medals) === 1 ? t("1 medal") : t("{n} medals", { n: num(f.medals) })) + " · " + t("{n} gold", { n: num(f.gold) })}${muted(f.pilot) ? " · " + t("muted") : ""}</small></span>
            ${f.away ? "" : `<button type="button" data-act="island-visit" data-pilot="${esc(f.pilot)}">${t("Visit")}</button>`}<button type="button" data-act="person" data-pilot="${esc(f.pilot)}">${t("Options")}</button></li>`)
        .join("")}</ul>` : `<p class="note">${t("No friends yet. Share your code, or add theirs above. Friends show up on boards for every game.")}</p>`}
      ${sent.length ? `<h3>${t("Sent")}</h3><ul class="people">${sent
        .map((f) => `<li><span class="who"><b>${esc(f.label || t("Request sent"))}</b><small>${t("Waiting for them to accept")}</small></span>
          <button type="button" data-act="remove" data-pilot="${esc(f.pilot)}">${t("Withdraw")}</button></li>`)
        .join("")}</ul>` : ""}
      <p class="note">${t("Friends see your sheep, island stage and medal counts, never your wallet or Google account. Names you give friends are private to you.")}</p>
      <div class="row"><button type="button" data-act="flock">${t("Refresh")}</button><button type="button" data-act="island-stats">${t("Island visitors")}</button><button type="button" data-act="safety">${t("Blocked and muted ({n})", { n: shields.blocked.length + shields.muted.length })}</button><button type="button" data-act="account">${t("Account")}</button></div>`;
    ctx.flockCache = list;
  }
  function personPanel(pilot) {
    const f = (ctx.flockCache || []).find((x) => x.pilot === pilot) || { pilot, state: "none" };
    chosen = f;
    const name = f.label || f.code || t("This pilot");
    const isMuted = shields.muted.includes(pilot);
    openPanel(
      name,
      `${f.state === "friends" ? `<form data-form="label"><label for="friendLabel">${t("Private name")}<small class="note"> ${t("only you see it")}</small></label>
        <div class="row"><input id="friendLabel" name="label" maxlength="24" value="${esc(f.label || "")}" placeholder="${esc(f.code || t("Friend"))}"><button type="submit">${t("Save")}</button></div></form>` : ""}
       <div class="menuList">
        ${f.state === "friends" ? `<button type="button" class="primary" data-act="island-visit" data-pilot="${esc(pilot)}"><span>${t("Visit their island")}<small>${t("See their island, vehicles and verified medals, and leave a like")}</small></span></button>` : ""}
        <button type="button" data-act="${isMuted ? "unmute" : "mute"}" data-pilot="${esc(pilot)}"><span>${isMuted ? t("Unmute") : t("Mute")}<small>${isMuted ? t("Hear and see their chat again") : t("Hide their chat and voice from you. They aren't told.")}</small></span></button>
        <button type="button" data-act="block" data-pilot="${esc(pilot)}"><span>${t("Block")}<small>${t("Ends the friendship, stops requests both ways and hides you from each other's boards")}</small></span></button>
        <button type="button" data-act="report-form" data-pilot="${esc(pilot)}"><span>${t("Report")}<small>${t("Tell our team. Reporting also mutes them for you.")}</small></span></button>
        ${f.state === "friends" ? `<button type="button" data-act="remove" data-pilot="${esc(pilot)}"><span>${t("Remove from Flock")}<small>${t("They aren't told, and can send a new request")}</small></span></button>` : ""}
        <button type="button" data-act="flock"><span>${t("Back to Flock")}</span></button>
       </div>`,
    );
  }
  function reportPanel(pilot, line) {
    openPanel(
      line ? t("Report a message") : t("Report a pilot"),
      `<form data-form="report" data-pilot="${esc(pilot)}"${line ? ` data-line="${+line}"` : ""}>
        <fieldset class="reasons"><legend>${t("What happened?")}</legend>
          ${reasons.map(([k, l], i) => `<label><input type="radio" name="reason" value="${k}" ${i ? "" : "checked"}> ${t(l)}</label>`).join("")}
        </fieldset>
        <label for="reportNote">${t("Anything else?")} <small class="note">${t("optional, 280 characters")}</small></label>
        <textarea id="reportNote" name="note" maxlength="280" rows="3"></textarea>
        <p class="note">${t("Reports are private. The pilot isn't told who reported them.")}</p>
        <div class="row"><button class="primary" type="submit">${t("Send report")}</button><button type="button" ${line ? "data-act=\"loom\"" : `data-act="person" data-pilot="${esc(pilot)}"`}>${t("Cancel")}</button></div>
      </form>`,
    );
  }
  async function safetyPanel() {
    const r = await online.call("shields");
    if (r.body?.error === "age-required") return ctx.askAge(() => safetyPanel());
    if (r.status !== 200) return toast(say(r));
    shields = r.body;
    const name = (p) => {
      const f = (ctx.flockCache || []).find((x) => x.pilot === p);
      return esc(f?.label || f?.code || t("Pilot {id}", { id: p.slice(0, 6) }));
    };
    const rows = (list, act, verb) =>
      list.length ? `<ul class="people">${list.map((p) => `<li><span class="who"><b>${name(p)}</b></span><button type="button" data-act="${act}" data-pilot="${esc(p)}">${verb}</button></li>`).join("")}</ul>` : `<p class="note">${t("Nobody.")}</p>`;
    openPanel(
      t("Blocked and muted"),
      `<h3>${t("Blocked")}</h3>${rows(shields.blocked, "unblock", t("Unblock"))}<h3>${t("Muted")}</h3>${rows(shields.muted, "unmute", t("Unmute"))}
       <p class="note">${t("Only you can see these lists.")}</p><div class="row"><button type="button" data-act="flock">${t("Back to Flock")}</button></div>`,
    );
  }

  // ---- Boards ------------------------------------------------------------------
  async function boardPanel(game) {
    const g = games[game];
    if (!online.hasSession) {
      openPanel(t("{game}: friends board", { game: g.name }), `<p>${t("Sign in and add friends to see how your medals compare.")}</p><div class="row"><button class="primary" type="button" data-classic="account">${t("Sign in")}</button><button type="button" data-act="flock">${t("Flock")}</button></div>`);
      return;
    }
    const body = openPanel(t("{game}: friends board", { game: g.name }), `<p class="note">${t("Loading…")}</p>`);
    const r = await online.call("board", { ref: game });
    if (r.body?.error === "age-required") return ctx.askAge(() => boardPanel(game));
    if (r.status !== 200) {
      body.innerHTML = `<p>${esc(say(r))}</p>`;
      return;
    }
    // Numbers from the server are drawn into the page, so keep them numbers.
    const e = (Array.isArray(r.body.entries) ? r.body.entries : []).map((x) => ({ ...x, rank: Math.max(1, Math.trunc(+x.rank) || 1), tier: [0, 1, 2, 3].includes(x.tier) ? x.tier : 0 }));
    body.innerHTML = `${e.length > 1 ? "" : `<p class="note">${t("Just you so far. Add friends from the Flock to fill this board.")}</p>`}
      <ol class="board">${e
        .map((x) => `<li class="${x.you ? "you" : ""}"><span class="rank">${x.rank}</span><span class="who">${x.you ? t("You") : esc(x.name || t("Friend"))}</span>
          <span class="medal t${x.tier}" title="${tierNames[x.tier]}">${tierNames[x.tier]}</span>
          <span class="stat">${r.body.by === "medals" ? t("{n} gold", { n: num(x.gold) }) + " · " + (num(x.medals) === 1 ? t("1 medal") : t("{n} medals", { n: num(x.medals) })) : r.body.by === "time" ? fmtTime(x.time) : fmt(x.score ?? 0)}</span></li>`)
        .join("")}</ol>
      <p class="note">${t("Medals the server confirmed. Friendly, not ranked: replay checks come later.")}</p>
      <div class="row"><button type="button" data-act="flock">${t("Flock")}</button></div>`;
  }

  // ---- Wool history and account data --------------------------------------------
  async function historyPanel() {
    const body = openPanel(t("Wool history"), `<p class="note">${t("Loading…")}</p>`);
    const h = await online.cloud.history();
    if (!h) {
      body.innerHTML = `<p>${esc(t(errors.offline))}</p>`;
      return;
    }
    const names = { earned: t("Earned"), carried: t("Carried over"), bought: t("Bought"), spent: t("Spent"), refunded: t("Refunded") };
    const rows = h.rows || h.entries || [];
    body.innerHTML = rows.length
      ? `<ul class="history">${rows
          .map((x) => `<li><span>${names[x.source] || esc(x.source)}<small>${esc(x.ref || x.item || "")} · ${new Date(x.at).toLocaleString(language())}</small></span><b class="${x.amount < 0 ? "minus" : "plus"}">${x.amount < 0 ? "−" : "+"}${fmt(Math.abs(x.amount))}</b></li>`)
          .join("")}</ul>`
      : `<p class="note">${t("No Wool changes on your account yet.")}</p>`;
  }
  async function exportData() {
    const r = await online.call("export");
    if (r.status !== 200) return toast(say(r));
    const blob = new Blob([JSON.stringify(r.body, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `fleecefall-account-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(t("Your data is downloading."));
  }
  function deletePanel() {
    openPanel(
      t("Delete my account"),
      `<p>${t("This removes your account, its cloud game, friends, boards and Wool history, and signs you out everywhere. Signing in again starts an empty account.")}</p>
       <p class="warn">${t("Wool on the account, including any you bought, is lost. Download your data first if you want a copy.")}</p>
       <p>${t("Your game on this device stays, as a guest game.")}</p>
       <form data-form="delete"><label for="deletePhrase">${t("Type <b>{phrase}</b> to confirm", { phrase: esc(t(phrase)) })}</label>
        <div class="row"><input id="deletePhrase" name="phrase" autocomplete="off" spellcheck="false"><button class="danger" type="submit">${t("Delete")}</button></div></form>
       <div class="row"><button type="button" data-act="export">${t("Download my data")}</button><button type="button" data-act="account">${t("Cancel")}</button></div>`,
      { focus: "#deletePhrase" },
    );
  }

  // ---- Wiring ----------------------------------------------------------------------
  async function act(op, extra, done) {
    const r = await online.call(op, extra);
    if (r.body?.error === "age-required") return ctx.askAge(() => act(op, extra, done));
    if (r.status !== 200) return toast(say(r));
    done?.(r.body);
  }
  const actions = {
    account: () => accountPanel(),
    flock: () => flockPanel(),
    safety: () => safetyPanel(),
    "wool-history": () => historyPanel(),
    export: () => exportData(),
    delete: () => deletePanel(),
    "sync-both": () => resolve("both"),
    "sync-device": () => resolve("device"),
    "sync-cloud": () => resolve("cloud"),
    "sync-now": () => online.cloud.online().then(() => accountPanel()),
    "sync-undo": async () => {
      const r = await online.cloud.undo();
      toast(r.ok ? t("The account's earlier game is back.") : t("Couldn't bring it back."));
      if (r.ok) ctx.reload?.();
    },
    "sign-out": async () => {
      await online.signOut();
      closePanel();
      toast(t("Signed out. Your game stays on this device."));
    },
    "copy-code": async () => {
      try {
        await navigator.clipboard.writeText(me.code);
        toast(t("Code copied."));
      } catch {
        toast(t("Your code is {code}", { code: esc(me.code) }));
      }
    },
    "new-code": () => act("code-reset", {}, () => flockPanel(t("New code made. The old one no longer works."))),
    social: () => act("social", { on: !me.social }, (b) => flockPanel(b.social ? t("Flock features are on.") : t("Flock features are off. You're hidden from codes and boards."))),
    accept: (b) => act("friend-accept", { pilot: b.dataset.pilot }, () => flockPanel(t("You're friends now."))),
    remove: (b) => act("friend-remove", { pilot: b.dataset.pilot }, () => flockPanel(t("Done."))),
    person: (b) => personPanel(b.dataset.pilot),
    mute: (b) => act("mute", { pilot: b.dataset.pilot }, () => (shields.muted.push(b.dataset.pilot), personPanel(b.dataset.pilot), toast(t("Muted.")))),
    unmute: (b) =>
      act("unmute", { pilot: b.dataset.pilot }, () => {
        shields.muted = shields.muted.filter((p) => p !== b.dataset.pilot);
        chosen ? personPanel(b.dataset.pilot) : safetyPanel();
        toast(t("Unmuted."));
      }),
    block: (b) => act("block", { pilot: b.dataset.pilot }, () => flockPanel(t("Blocked. You won't see each other in the Flock or on boards."))),
    unblock: (b) => act("unblock", { pilot: b.dataset.pilot }, () => safetyPanel()),
    "report-form": (b) => reportPanel(b.dataset.pilot),
    board: (b) => boardPanel(b.dataset.game),
  };
  const forms = {
    add: (f) => act("friend-add", { code: f.code.value.trim() }, (b) => flockPanel(b.state === "friends" ? t("You're friends now.") : t("Request sent. They'll show up once they accept."))),
    label: (f) => act("friend-label", { pilot: chosen.pilot, label: f.label.value.trim() || null }, () => flockPanel(t("Name saved."))),
    report: (f) =>
      act("report", { pilot: f.dataset.pilot, reason: f.reason.value, place: "fleecefall/" + (f.dataset.line ? "loomworks" : ctx.where), ...(f.dataset.line ? { loom: [+f.dataset.line] } : {}), ...(f.note.value.trim() ? { note: f.note.value.trim() } : {}) }, () => {
        shields.muted.push(f.dataset.pilot);
        if (f.dataset.line) return closePanel(), toast(t("Thanks. Your report was sent, and they're muted for you."));
        flockPanel(t("Thanks. Your report was sent, and they're muted for you."));
      }),
    delete: async (f) => {
      // The phrase can be typed in English or in the game's language.
      const typed = f.phrase.value.trim().toLowerCase();
      if (typed !== phrase && typed !== t(phrase).toLowerCase()) return toast(t("Type the phrase exactly to confirm."));
      const r = await online.call("delete", { confirm: "delete my account" });
      if (r.status !== 200) return toast(say(r));
      await online.signOut().catch(() => {});
      closePanel();
      toast(t("Your account is deleted. Your game stays on this device as a guest."), { big: true, ms: 6000 });
    },
  };
  $("#panelBody").addEventListener("submit", (e) => {
    const f = e.target.closest("form[data-form]");
    if (!f) return;
    e.preventDefault();
    forms[f.dataset.form]?.(f);
  });

  // A new language redraws the badge (J8).
  const refresh = () => badge(online.state);
  return { actions, accountPanel, flockPanel, boardPanel, choosePanel, reportPanel, refresh };
}
