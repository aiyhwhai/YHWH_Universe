// Account screens on top of online.js: the sync badge and the "which game?"
// choice (B6, B7), the Flock with friend codes, requests and private names
// (G1), safety tools (G8), friend boards (G4), Wool history and account data
// export and deletion (B8). Guests see what signing in adds and a way to do it.
import { $, esc, fmt, toast, openPanel, closePanel, panelOpen, woolIcon } from "./ui.js?v=452474b4708d";
import { games, tierNames } from "./data.js?v=f8cb13a309c3";
import { sheepLooks } from "./models.js?v=887e30f2821a";

const reasons = [
  ["harassment", "Bullying or harassment"],
  ["hate", "Hate or slurs"],
  ["cheating", "Cheating"],
  ["inappropriate", "Inappropriate name or content"],
  ["spam", "Spam"],
  ["underage", "May be under age"],
  ["other", "Something else"],
];
const errors = {
  offline: "You're offline. Try again when the connection is back.",
  "signed-out": "Your sign-in ended. Sign in again to use the Flock.",
  "not-found": "No pilot has that code, or they aren't taking requests.",
  code: "That doesn't look like a friend code. Codes look like ABCD-2345.",
  full: "Your Flock list is full.",
  "social-off": "Turn on Flock features first to send requests.",
  self: "That's your own code.",
  busy: "You've sent a lot of reports today. Our team is on it.",
  retry: "Couldn't make a new code just now. Try again.",
};
const say = (r) => errors[r.body?.error] || errors[r.status === 0 ? "offline" : ""] || "Something went wrong. Nothing changed.";
const fmtTime = (ms) => {
  if (ms === null || ms === undefined) return "";
  const s = ms / 1000;
  return s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}` : `${s.toFixed(2)} s`;
};
const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

export function createSocial(ctx) {
  const { online, save } = ctx;
  let me = null;
  let shields = { blocked: [], muted: [] };
  let chosen = null;

  // ---- Sync badge and the guest-meets-account choice -----------------------
  const chip = $("#syncChip");
  const labels = {
    connecting: ["Connecting", "spin"],
    syncing: ["Saving", "spin"],
    synced: ["Saved to your account", "ok"],
    offline: ["Offline · saved here", "warn"],
    choose: ["Choose a game", "warn"],
    "signed-out": ["Signed out", "warn"],
    error: ["Not synced", "warn"],
  };
  online.subscribe((st) => {
    const l = labels[st.status];
    chip.hidden = !l;
    if (l) {
      chip.dataset.state = l[1];
      chip.title = l[0] + (st.lastSynced ? ` · ${ago(st.lastSynced)}` : "") + (st.pending ? ` · ${st.pending} reward${st.pending > 1 ? "s" : ""} waiting` : "");
      $("#syncText").textContent = l[0];
    }
    if (st.status === "choose" && !panelOpen()) choosePanel();
    ctx.refreshWool?.();
  });
  chip?.addEventListener("click", () => accountPanel());

  function summary(s, title) {
    return `<div class="gameCard"><b>${title}</b>
      <ul><li>${s.medals} medal${s.medals === 1 ? "" : "s"} (${s.gold} gold)</li><li>Island stage ${s.island + 1}, ${s.pieces} piece${s.pieces === 1 ? "" : "s"}</li>
      <li>${s.flock} sheep caught · ${s.vehicles} vehicles</li><li>${woolIcon}${fmt(s.wool)} Wool</li><li class="note">Last played ${ago(s.updated)}</li></ul></div>`;
  }
  function choosePanel() {
    const c = online.state.choice;
    if (!c) return;
    openPanel(
      "Two games found",
      `<p>This device has a game, and your account already has another one. Your Wool and anything you bought are safe on the account either way.</p>
       <div class="twoCol">${summary(c.device, "On this device")}${summary(c.cloud, "On your account")}</div>
       <div class="menuList">
         <button type="button" class="primary" data-act="sync-both"><span>Keep everything from both<small>Recommended. Medals, pieces and sheep from both games; this device's island layout and looks.</small></span></button>
         <button type="button" data-act="sync-device"><span>Continue this device's game<small>The account's game is kept for 30 days in case you change your mind.</small></span></button>
         <button type="button" data-act="sync-cloud"><span>Continue the account's game<small>This device's game is kept on this device as a backup.</small></span></button>
       </div>`,
      { focus: "[data-act=sync-both]" },
    );
  }
  async function resolve(option) {
    closePanel(true);
    const st = await online.choose(option);
    if (st.status === "synced") {
      toast("Your game is saved to your account.");
      ctx.reload?.();
    } else toast("Couldn't finish syncing. Your game is safe on this device.");
  }

  // ---- Account panel ---------------------------------------------------------
  function accountPanel() {
    if (!online.hasSession) {
      openPanel(
        "Account and backup",
        `<p>Sign in with Phantom or Google to keep your island, garage and medals safe on a new phone or after clearing the browser, and to add friends.</p>
         <ul class="perks"><li>Automatic backup of your whole game</li><li>Friends, friend codes and friend boards</li><li>Wool kept on your account, checked by the server</li></ul>
         <p class="note">Signing in is optional. Guests keep playing either way. Sign-in opens in the classic game and brings you back here.</p>
         <div class="row"><button class="primary" type="button" data-classic="account">Sign in</button><button type="button" data-close>Not now</button></div>`,
      );
      return;
    }
    const st = online.state;
    const status = labels[st.status]?.[0] || "Signed in";
    openPanel(
      "Account and backup",
      `<div class="gameCard"><b>${esc(status)}</b>
        <p class="note">${st.lastSynced ? `Last saved to your account ${ago(st.lastSynced)}.` : "Not saved to your account yet."}${st.pending ? ` ${st.pending} reward${st.pending > 1 ? "s" : ""} waiting for the server.` : ""}${st.error ? ` (${esc(st.error)})` : ""}</p>
        ${st.status === "offline" || st.status === "error" ? `<button type="button" data-act="sync-now">Try again now</button>` : ""}
        ${st.undo ? `<button type="button" data-act="sync-undo">Bring back the account's earlier game</button>` : ""}</div>
       <div class="menuList">
        <button type="button" data-act="flock"><span>Flock<small>Friends, friend code and boards</small></span></button>
        <button type="button" data-act="wool-history"><span>Wool history<small>Every Wool change on your account</small></span></button>
        <button type="button" data-act="safety"><span>Blocked and muted<small>People you've blocked or muted</small></span></button>
        <button type="button" data-act="export"><span>Download my data<small>Everything held about your account, as one file</small></span></button>
        <button type="button" data-act="delete"><span>Delete my account<small>Removes your account and its cloud game</small></span></button>
        <button type="button" data-act="sign-out"><span>Sign out<small>Your game stays on this device</small></span></button>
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
    const body = openPanel("Flock", `<p class="note">Loading your Flock…</p>`, { wide: true });
    const [a, b, c] = await Promise.all([online.call("me"), online.call("friends"), online.call("shields")]);
    if (a.status !== 200 || b.status !== 200) {
      body.innerHTML = `<p>${esc(say(a.status !== 200 ? a : b))}</p><div class="row"><button type="button" data-act="flock">Try again</button></div>`;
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
        <div><small>Your friend code</small><b id="myCode">${esc(me.code || "----")}</b></div>
        <button type="button" data-act="copy-code">Copy</button>
        <button type="button" data-act="new-code" title="Your old code stops working">New code</button>
      </div>
      <div class="setting"><span>Flock features<br><small class="note">Off: nobody can find you by code, you're hidden from boards, and friends see you as away.</small></span>
        <button class="toggle" type="button" data-act="social" aria-pressed="${me.social}">${me.social ? "On" : "Off"}</button></div>
      <form class="addFriend" data-form="add">
        <label for="friendCode">Add a friend by code</label>
        <div class="row"><input id="friendCode" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="11" placeholder="ABCD-2345" ${me.social ? "" : "disabled"}>
        <button class="primary" type="submit" ${me.social ? "" : "disabled"}>Send request</button></div>
      </form>
      ${received.length ? `<h3>Requests for you</h3><ul class="people">${received
        .map((f) => `<li><span class="who"><b>${esc(f.code || "A pilot")}</b><small>wants to join your Flock</small></span>
          <button type="button" class="primary" data-act="accept" data-pilot="${esc(f.pilot)}">Accept</button>
          <button type="button" data-act="remove" data-pilot="${esc(f.pilot)}">Decline</button>
          <button type="button" data-act="person" data-pilot="${esc(f.pilot)}" aria-label="Safety options">⋯</button></li>`)
        .join("")}</ul>` : ""}
      <h3>Friends <small>${friends.length}</small></h3>
      ${friends.length ? `<ul class="people">${friends
        .map((f) => `<li>${look(f.look?.sheep)}<span class="who"><b>${esc(f.label || f.code || "Friend")}</b>
            <small>${f.away ? "Away" : `Island stage ${(f.look?.island ?? 0) + 1} · ${f.medals} medal${f.medals === 1 ? "" : "s"} · ${f.gold} gold`}${muted(f.pilot) ? " · muted" : ""}</small></span>
            <button type="button" data-act="person" data-pilot="${esc(f.pilot)}">Options</button></li>`)
        .join("")}</ul>` : `<p class="note">No friends yet. Share your code, or add theirs above. Friends show up on boards for every game.</p>`}
      ${sent.length ? `<h3>Sent</h3><ul class="people">${sent
        .map((f) => `<li><span class="who"><b>${esc(f.label || "Request sent")}</b><small>Waiting for them to accept</small></span>
          <button type="button" data-act="remove" data-pilot="${esc(f.pilot)}">Withdraw</button></li>`)
        .join("")}</ul>` : ""}
      <p class="note">Friends see your sheep, island stage and medal counts, never your wallet or Google account. Names you give friends are private to you.</p>
      <div class="row"><button type="button" data-act="flock">Refresh</button><button type="button" data-act="safety">Blocked and muted (${shields.blocked.length + shields.muted.length})</button><button type="button" data-act="account">Account</button></div>`;
    ctx.flockCache = list;
  }
  function personPanel(pilot) {
    const f = (ctx.flockCache || []).find((x) => x.pilot === pilot) || { pilot, state: "none" };
    chosen = f;
    const name = f.label || f.code || "This pilot";
    const isMuted = shields.muted.includes(pilot);
    openPanel(
      name,
      `${f.state === "friends" ? `<form data-form="label"><label for="friendLabel">Private name<small class="note"> only you see it</small></label>
        <div class="row"><input id="friendLabel" name="label" maxlength="24" value="${esc(f.label || "")}" placeholder="${esc(f.code || "Friend")}"><button type="submit">Save</button></div></form>` : ""}
       <div class="menuList">
        <button type="button" data-act="${isMuted ? "unmute" : "mute"}" data-pilot="${esc(pilot)}"><span>${isMuted ? "Unmute" : "Mute"}<small>${isMuted ? "Hear and see their chat again" : "Hide their chat and voice from you. They aren't told."}</small></span></button>
        <button type="button" data-act="block" data-pilot="${esc(pilot)}"><span>Block<small>Ends the friendship, stops requests both ways and hides you from each other's boards</small></span></button>
        <button type="button" data-act="report-form" data-pilot="${esc(pilot)}"><span>Report<small>Tell our team. Reporting also mutes them for you.</small></span></button>
        ${f.state === "friends" ? `<button type="button" data-act="remove" data-pilot="${esc(pilot)}"><span>Remove from Flock<small>They aren't told, and can send a new request</small></span></button>` : ""}
        <button type="button" data-act="flock"><span>Back to Flock</span></button>
       </div>`,
    );
  }
  function reportPanel(pilot) {
    openPanel(
      "Report a pilot",
      `<form data-form="report" data-pilot="${esc(pilot)}">
        <fieldset class="reasons"><legend>What happened?</legend>
          ${reasons.map(([k, l], i) => `<label><input type="radio" name="reason" value="${k}" ${i ? "" : "checked"}> ${l}</label>`).join("")}
        </fieldset>
        <label for="reportNote">Anything else? <small class="note">optional, 280 characters</small></label>
        <textarea id="reportNote" name="note" maxlength="280" rows="3"></textarea>
        <p class="note">Reports are private. The pilot isn't told who reported them.</p>
        <div class="row"><button class="primary" type="submit">Send report</button><button type="button" data-act="person" data-pilot="${esc(pilot)}">Cancel</button></div>
      </form>`,
    );
  }
  async function safetyPanel() {
    const r = await online.call("shields");
    if (r.status !== 200) return toast(say(r));
    shields = r.body;
    const name = (p) => {
      const f = (ctx.flockCache || []).find((x) => x.pilot === p);
      return esc(f?.label || f?.code || "Pilot " + p.slice(0, 6));
    };
    const rows = (list, act, verb) =>
      list.length ? `<ul class="people">${list.map((p) => `<li><span class="who"><b>${name(p)}</b></span><button type="button" data-act="${act}" data-pilot="${esc(p)}">${verb}</button></li>`).join("")}</ul>` : `<p class="note">Nobody.</p>`;
    openPanel(
      "Blocked and muted",
      `<h3>Blocked</h3>${rows(shields.blocked, "unblock", "Unblock")}<h3>Muted</h3>${rows(shields.muted, "unmute", "Unmute")}
       <p class="note">Only you can see these lists.</p><div class="row"><button type="button" data-act="flock">Back to Flock</button></div>`,
    );
  }

  // ---- Boards ------------------------------------------------------------------
  async function boardPanel(game) {
    const g = games[game];
    if (!online.hasSession) {
      openPanel(`${g.name}: friends board`, `<p>Sign in and add friends to see how your medals compare.</p><div class="row"><button class="primary" type="button" data-classic="account">Sign in</button><button type="button" data-act="flock">Flock</button></div>`);
      return;
    }
    const body = openPanel(`${g.name}: friends board`, `<p class="note">Loading…</p>`);
    const r = await online.call("board", { ref: game });
    if (r.status !== 200) {
      body.innerHTML = `<p>${esc(say(r))}</p>`;
      return;
    }
    const e = r.body.entries;
    body.innerHTML = `${e.length > 1 ? "" : `<p class="note">Just you so far. Add friends from the Flock to fill this board.</p>`}
      <ol class="board">${e
        .map((x) => `<li class="${x.you ? "you" : ""}"><span class="rank">${x.rank}</span><span class="who">${x.you ? "You" : esc(x.name || "Friend")}</span>
          <span class="medal t${x.tier}" title="${tierNames[x.tier]}">${tierNames[x.tier]}</span>
          <span class="stat">${r.body.by === "medals" ? `${x.gold} gold · ${x.medals} medal${x.medals === 1 ? "" : "s"}` : r.body.by === "time" ? fmtTime(x.time) : fmt(x.score ?? 0)}</span></li>`)
        .join("")}</ol>
      <p class="note">Medals the server confirmed. Friendly, not ranked: replay checks come later.</p>
      <div class="row"><button type="button" data-act="flock">Flock</button></div>`;
  }

  // ---- Wool history and account data --------------------------------------------
  async function historyPanel() {
    const body = openPanel("Wool history", `<p class="note">Loading…</p>`);
    const h = await online.cloud.history();
    if (!h) {
      body.innerHTML = `<p>${esc(errors.offline)}</p>`;
      return;
    }
    const names = { earned: "Earned", carried: "Carried over", bought: "Bought", spent: "Spent", refunded: "Refunded" };
    const rows = h.rows || h.entries || [];
    body.innerHTML = rows.length
      ? `<ul class="history">${rows
          .map((x) => `<li><span>${names[x.source] || esc(x.source)}<small>${esc(x.ref || x.item || "")} · ${new Date(x.at).toLocaleString()}</small></span><b class="${x.amount < 0 ? "minus" : "plus"}">${x.amount < 0 ? "−" : "+"}${fmt(Math.abs(x.amount))}</b></li>`)
          .join("")}</ul>`
      : `<p class="note">No Wool changes on your account yet.</p>`;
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
    toast("Your data is downloading.");
  }
  function deletePanel() {
    openPanel(
      "Delete my account",
      `<p>This removes your account, its cloud game, friends, boards and Wool history, and signs you out everywhere. Signing in again starts an empty account.</p>
       <p class="warn">Wool on the account, including any you bought, is lost. Download your data first if you want a copy.</p>
       <p>Your game on this device stays, as a guest game.</p>
       <form data-form="delete"><label for="deletePhrase">Type <b>delete my account</b> to confirm</label>
        <div class="row"><input id="deletePhrase" name="phrase" autocomplete="off" spellcheck="false"><button class="danger" type="submit">Delete</button></div></form>
       <div class="row"><button type="button" data-act="export">Download my data</button><button type="button" data-act="account">Cancel</button></div>`,
      { focus: "#deletePhrase" },
    );
  }

  // ---- Wiring ----------------------------------------------------------------------
  async function act(op, extra, done) {
    const r = await online.call(op, extra);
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
      toast(r.ok ? "The account's earlier game is back." : "Couldn't bring it back.");
      if (r.ok) ctx.reload?.();
    },
    "sign-out": async () => {
      await online.signOut();
      closePanel();
      toast("Signed out. Your game stays on this device.");
    },
    "copy-code": async () => {
      try {
        await navigator.clipboard.writeText(me.code);
        toast("Code copied.");
      } catch {
        toast("Your code is " + me.code);
      }
    },
    "new-code": () => act("code-reset", {}, () => flockPanel("New code made. The old one no longer works.")),
    social: () => act("social", { on: !me.social }, (b) => flockPanel(b.social ? "Flock features are on." : "Flock features are off. You're hidden from codes and boards.")),
    accept: (b) => act("friend-accept", { pilot: b.dataset.pilot }, () => flockPanel("You're friends now.")),
    remove: (b) => act("friend-remove", { pilot: b.dataset.pilot }, () => flockPanel("Done.")),
    person: (b) => personPanel(b.dataset.pilot),
    mute: (b) => act("mute", { pilot: b.dataset.pilot }, () => (shields.muted.push(b.dataset.pilot), personPanel(b.dataset.pilot), toast("Muted."))),
    unmute: (b) =>
      act("unmute", { pilot: b.dataset.pilot }, () => {
        shields.muted = shields.muted.filter((p) => p !== b.dataset.pilot);
        chosen ? personPanel(b.dataset.pilot) : safetyPanel();
        toast("Unmuted.");
      }),
    block: (b) => act("block", { pilot: b.dataset.pilot }, () => flockPanel("Blocked. You won't see each other in the Flock or on boards.")),
    unblock: (b) => act("unblock", { pilot: b.dataset.pilot }, () => safetyPanel()),
    "report-form": (b) => reportPanel(b.dataset.pilot),
    board: (b) => boardPanel(b.dataset.game),
  };
  const forms = {
    add: (f) => act("friend-add", { code: f.code.value.trim() }, (b) => flockPanel(b.state === "friends" ? "You're friends now." : "Request sent. They'll show up once they accept.")),
    label: (f) => act("friend-label", { pilot: chosen.pilot, label: f.label.value.trim() || null }, () => flockPanel("Name saved.")),
    report: (f) =>
      act("report", { pilot: f.dataset.pilot, reason: f.reason.value, place: "fleecefall/" + ctx.where, ...(f.note.value.trim() ? { note: f.note.value.trim() } : {}) }, () => {
        shields.muted.push(f.dataset.pilot);
        flockPanel("Thanks. Your report was sent, and they're muted for you.");
      }),
    delete: async (f) => {
      if (f.phrase.value.trim().toLowerCase() !== "delete my account") return toast("Type the phrase exactly to confirm.");
      const r = await online.call("delete", { confirm: "delete my account" });
      if (r.status !== 200) return toast(say(r));
      await online.signOut().catch(() => {});
      closePanel();
      toast("Your account is deleted. Your game stays on this device as a guest.", { big: true, ms: 6000 });
    },
  };
  $("#panelBody").addEventListener("submit", (e) => {
    const f = e.target.closest("form[data-form]");
    if (!f) return;
    e.preventDefault();
    forms[f.dataset.form]?.(f);
  });

  return { actions, accountPanel, flockPanel, boardPanel, choosePanel };
}
