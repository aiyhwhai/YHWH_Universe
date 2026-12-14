import { voiceRoom } from "./voice.js?v=e021db110bc9";
import { alias, hex } from "./room.js?v=7fd780b40d31";
import { charm } from "./charms.js?v=0137473be930";

const safeId = (s) => typeof s === "string" && /^[0-9a-f]{24}$/.test(s);
export function communications({ net, peers, muted, open, showPanel, $ }) {
  const dialog = $("dialog"),
    live = $("#live"),
    log = [],
    voice = voiceRoom(net, peers, render);
  const dock = document.createElement("div");
  dock.id = "voiceDock";
  dock.innerHTML = `<button aria-label="Toggle microphone"></button><button aria-label="Open room chat">${charm("chat")}</button>`;
  dock.hidden = true;
  document.body.append(dock);
  let pending,
    after = 0,
    unread = 0,
    lastSent = 0,
    room = 0,
    enabled = false,
    dirty = false,
    checked = 0;
  const visible = () => dialog.open && !!$("#comms");
  const updateLog = () => {
    const area = $("#messages");
    const bottom = area.scrollHeight - area.scrollTop - area.clientHeight < 50;
    area.replaceChildren();
    for (const m of log) {
      if (muted.has(m.sender)) continue;
      const mine = m.sender === net.id;
      const bubble = document.createElement("div"),
        name = document.createElement("b"),
        text = document.createElement("span");
      bubble.className = mine ? "ownChat" : "";
      name.textContent = mine ? "You" : alias({ id: m.sender });
      text.textContent = m.message;
      text.dir = "auto";
      bubble.append(name, text);
      if (!mine) {
        const hide = document.createElement("button");
        hide.dataset.hide = m.sender;
        hide.textContent = "Hide";
        hide.setAttribute("aria-label", "Hide " + name.textContent);
        bubble.append(hide);
      }
      area.append(bubble);
    }
    if (!area.childElementCount) area.textContent = "Say hello to your flock!";
    if (bottom || log.at(-1)?.sender === net.id)
      area.scrollTop = area.scrollHeight;
    dirty = false;
  };
  function show() {
    if (net.status !== "online") return;
    enabled = dirty = true;
    unread = 0;
    checked = 0;
    showPanel(
      "live",
      "Flock chat",
      `<div id="comms">
     <div class="chatRoom"><button id="roomList">${charm("herd")} Pilots</button><strong></strong></div>
     <div id="messages" role="log" aria-label="Room messages"></div>
     <form><input type="text" autocomplete="off" maxlength="160" placeholder="Message this room" aria-label="Message this room" required><button type="submit">Send</button></form>
     <small id="chatNote" role="status">Public room · Messages expire after 60 seconds.</small>
     <section class="voiceBar"><div class="voiceRow"><b>${charm("mic")} Voice</b><button id="toggleMic" hidden></button><button id="joinVoice">Join voice</button></div>
     <small id="voiceNotice" role="status"></small><button id="enableSound" hidden>Hear voice chat</button><div id="speakers"></div></section>
    </div>`,
    );
    const form = $("#comms form"),
      input = $("#comms input");
    form.onsubmit = (e) => {
      e.preventDefault();
      if (pending || net.status !== "online") return;
      const message = input.value
        .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, "")
        .trim();
      if (!message) return;
      pending = { message, nonce: hex(6) };
      lastSent = Date.now();
      input.value = "";
      render();
      net.wake();
    };
    $("#roomList").hidden = !!document.body.dataset.extra;
    $("#roomList").onclick = () => open();
    $("#joinVoice").onclick = () =>
      voice.session || voice.busy ? voice.leave() : voice.join();
    $("#toggleMic").onclick = voice.toggle;
    $("#enableSound").onclick = voice.allowSound;
    $("#comms").onclick = (e) => {
      const { silence, hide } = e.target.closest("button")?.dataset || {};
      if (hide) {
        muted.add(hide);
        voice.forget(hide);
        dirty = true;
        render();
      }
      if (silence) voice.silence(silence);
    };
    render();
    if (matchMedia("(pointer:fine)").matches) input.focus();
    net.wake();
  }
  function render() {
    const online = net.status === "online";
    const active = voice.session;
    const mic = active?.muted ? "Unmute" : "Mute";
    dock.hidden = !active;
    live.toggleAttribute("data-unread", unread > 0);
    if (active) {
      dock.dataset.muted = String(active.muted);
      dock.firstChild.textContent = mic;
    }
    const button = $(".showChat");
    if (button)
      button.dataset.mic = active ? (active.muted ? "muted" : "on") : "off";
    if (!visible()) return;
    $("#comms .chatRoom strong").textContent = online
      ? "Room " + net.number + " · " + alias(net)
      : "Disconnected";
    $("#comms form button").disabled = !online || !!pending;
    $("#comms form button").textContent = pending ? "Sending…" : "Send";
    if (dirty) updateLog();
    $("#toggleMic").hidden = !active;
    $("#toggleMic").textContent = mic;
    $("#joinVoice").disabled = !voice.available || !online;
    $("#joinVoice").textContent = active
      ? "Leave"
      : voice.busy
        ? "Cancel"
        : "Join voice";
    $("#voiceNotice").textContent = !voice.available
      ? "Voice is unavailable in this browser."
      : voice.error ||
        (active
          ? (active.muted ? "Microphone muted." : "Microphone on.") +
            " " +
            (voice.players().length ? "" : "Waiting for other pilots.")
          : voice.busy
            ? "Waiting for microphone permission…"
            : "Joining turns on your mic. Voice connects directly or via an encrypted relay. Peers may see your IP.");
    $("#enableSound").hidden = !voice.blocked;
    const speakers = $("#speakers");
    const rows = voice
      .players()
      .map(
        (p) =>
          `<div><span>${alias(p)} · ${p.voice.muted ? "Muted" : voice.status(p.id)}</span>${active ? `<button data-silence="${p.id}">${voice.quiet.has(p.id) ? "Hear" : "Silence"}</button>` : ""}</div>`,
      )
      .join("");
    if (speakers.innerHTML !== rows) speakers.innerHTML = rows;
  }
  const reset = () => {
    pending = null;
    after = room = unread = 0;
    enabled = false;
    log.length = 0;
    dirty = true;
    checked = 0;
    voice.leave();
  };
  function refresh() {
    if (!net.id || (room && room !== net.number)) {
      if (room || enabled) reset();
    }
    if (net.status !== "online") voice.leave();
    if (log.length && Date.now() - log[0].at > 60000) {
      while (log.length && Date.now() - log[0].at > 60000) log.shift();
      unread = Math.min(unread, log.length);
      dirty = true;
    }
    render();
  }
  function write(s) {
    if (net.peers.length && net.status === "online") enabled = true;
    if (
      enabled &&
      (pending || Date.now() - checked > (visible() ? 650 : 2100))
    ) {
      s.chat = { after, ...pending };
      checked = Date.now();
    }
    voice.write(s);
  }
  function receive(result, state) {
    if (room && room !== net.number) reset();
    room = net.number;
    voice.receive(result, state);
    if (!state.chat || !enabled) return;
    if (pending && pending.nonce === state.chat.nonce) {
      if (result.ack) pending = null;
      else if (Date.now() - lastSent > 9000) {
        if (visible()) {
          const input = $("#comms input");
          if (!input.value) input.value = pending.message;
          $("#chatNote").textContent =
            "Message not delivered. Please try again.";
        }
        pending = null;
      }
    }
    for (const m of result.chat || []) {
      if (
        !Number.isSafeInteger(m.n) ||
        m.n <= after ||
        !safeId(m.sender) ||
        typeof m.message !== "string" ||
        m.message.length > 160
      )
        continue;
      after = m.n;
      if (muted.has(m.sender)) continue;
      log.push({ ...m, at: Date.now() });
      if (log.length > 40) log.shift();
      if (!visible() && m.sender !== net.id) unread++;
      dirty = true;
    }
  }
  dock.firstChild.onclick = voice.toggle;
  dock.lastChild.onclick = show;
  window.addEventListener("keydown", (e) => {
    if (
      dialog.open ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      document.body.dataset.extra ||
      e.target.matches?.("input,textarea")
    )
      return;
    if (e.key.toLowerCase() === "t" && net.status === "online") {
      e.preventDefault();
      show();
    }
  });
  return {
    write,
    receive,
    refresh,
    show,
    forget: voice.forget,
    get unread() {
      return unread;
    },
  };
}
