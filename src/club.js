import { screenLink, screenSupported } from "./screen-link.js?v=ff701ba804a1";
export const official = "https://8ballpool.com/en/game";
export const house = /^[A-Z0-9]{6}$/i.test(
  new URLSearchParams(globalThis.location?.search).get("pool") || "",
);
const ticket = /^#watch=([\da-f]{64})$/.exec(
  globalThis.location?.hash || "",
)?.[1];
if (ticket) history.replaceState(null, "", location.pathname + location.search);
export const invited = !!ticket;
let surface,
  source,
  receiver,
  link,
  busy = false,
  gen = 0,
  update,
  shareURL = "",
  note = "";
export const feed = () => surface;
export function launch() {
  const a = document.createElement("a");
  a.href = official;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.click();
}
function inform(text, url = "") {
  note = text;
  shareURL = url;
  update?.();
  const btn = document.getElementById("clubTools");
  if (btn)
    btn.textContent = source
      ? link
        ? "Sharing •"
        : "On screen"
      : receiver
        ? "Watching •"
        : "Big screen";
  const stop = document.getElementById("stopCast");
  if (stop) {
    stop.hidden = !(source || receiver || link);
    stop.textContent = receiver
      ? "Stop watching"
      : link
        ? "End stream"
        : "Stop preview";
  }
}
function detach() {
  link?.close();
  link = null;
  if (receiver) receiver.getTracks().forEach((t) => t.stop());
  receiver = null;
  if (!source && surface) {
    surface.pause();
    surface.srcObject = null;
    surface = null;
  }
}
export function stopClub(text = "") {
  gen++;
  busy = false;
  if (source)
    for (const track of source.getTracks()) {
      track.onended = null;
      track.stop();
    }
  source = null;
  detach();
  inform(text);
}
export function leaveClub() {
  if (surface || link || busy) stopClub();
}
function play(stream) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  surface = video;
  video.play().catch(() => {
    if (surface === video) stopClub("Couldn’t play the selected feed.");
  });
}
async function preview(current) {
  const n = ++gen;
  busy = true;
  inform("Choose only the tab running 8 Ball Pool.");
  let media;
  try {
    media = await navigator.mediaDevices.getDisplayMedia({
      audio: false,
      video: {
        displaySurface: "browser",
        width: { ideal: 1280 },
        frameRate: { ideal: 15, max: 24 },
      },
      selfBrowserSurface: "exclude",
      monitorTypeSurfaces: "exclude",
      surfaceSwitching: "exclude",
    });
    const track = media.getVideoTracks()[0];
    if (
      !current() ||
      n !== gen ||
      track?.getSettings().displaySurface !== "browser"
    ) {
      media.getTracks().forEach((t) => t.stop());
      if (n === gen)
        stopClub(
          "Choose a browser tab only. Windows and desktops aren’t accepted.",
        );
      return;
    }
    source = media;
    track.onended = () => stopClub("Tab view ended.");
    play(media);
    busy = false;
    inform("Private preview · only you can see this tab.");
  } catch (e) {
    media?.getTracks().forEach((t) => t.stop());
    if (n === gen)
      stopClub(
        e.name === "NotAllowedError"
          ? "Tab selection cancelled."
          : "Tab capture unavailable in this browser.",
      );
  }
}
function connect(join = false) {
  if (link || !screenSupported() || (!join && !source)) return;
  const id = ++gen;
  inform(join ? "Joining the screen…" : "Making a single-use link…");
  try {
    link = screenLink({
      source,
      invite: join ? ticket : null,
      changed: (msg, url) => {
        if (id === gen) inform(msg, url);
      },
      receive: (stream) => {
        if (id !== gen) return;
        receiver = stream;
        play(stream);
        inform("Watching live");
      },
      end: (msg) => {
        if (id === gen) {
          detach();
          inform(msg);
        }
      },
    });
    inform(note);
  } catch {
    detach();
    inform("Direct video is unavailable in this browser.");
  }
}
const anchor = (url, label, css = "") =>
  `<a href="${url}" class="${css}" rel="noopener noreferrer" target="_blank">${label} ↗</a>`;
export function loungeMenu({ show, modal, article, canProject }) {
  const canSelect = !!navigator.mediaDevices?.getDisplayMedia;
  show(
    "moon-screen",
    "Moonpool Club",
    `<section class="poolCinema">
 <div class="poolBanner"><b>8</b><div><small>MINICLIP</small><strong>8 Ball Pool</strong></div></div>
 ${anchor(official, "Play on Miniclip", "officialGame")}
 <div class="storeLinks">${anchor("https://apps.apple.com/app/8-ball-pool/id543186831", "iPhone & iPad")}${anchor("https://play.google.com/store/apps/details?id=com.miniclip.eightballpool", "Android")}</div>
 <p>Play in the Miniclip tab. To challenge a friend, use the same platform and add each other in 8 Ball Pool.</p>
 <div class="projectPool" ${canProject ? "" : "hidden"}>
 <strong>Island screen</strong><p id="projectNote" role="status"></p>
 <video id="poolFeed" playsinline muted autoplay hidden></video>
 <button id="pickPool">Preview my game tab</button>
 <button id="viewPool">Watch invited screen</button>
 <p id="castPrivacy"></p>
 <button id="sendPool">Invite one viewer</button>
 <div class="sharePool" hidden><input readonly aria-label="One-use spectator link"><button id="copyPool">Copy link</button></div>
 <button id="unsharePool">Cancel invitation</button>
 <div class="storeLinks"><button id="seePool">View on island</button><button id="clearPool">Stop</button></div></div>
 <a class="otherPool" href="?pool=LOUNGE">RocketSheep house table · separate game</a>
 </section>`,
  );
  const root = article.querySelector(".poolCinema");
  const el = (id) => root.querySelector("#" + id);
  const alive = () => modal.open && root.isConnected;
  const video = el("poolFeed"),
    share = root.querySelector(".sharePool");
  const control = () => {
    if (!alive()) return;
    if (video.srcObject !== (source || receiver || null))
      video.srcObject = source || receiver || null;
    video.hidden = !surface;
    el("pickPool").hidden = !canSelect || !!surface || busy || !!link;
    el("viewPool").hidden =
      !ticket || !!surface || busy || !!link || !screenSupported();
    el("projectNote").textContent =
      note ||
      (ticket
        ? "A player invited you to watch. Only join a link you trust."
        : canSelect
          ? "Open your match first, then select that browser tab. Video only."
          : "To show your game here, open RocketSheep in a desktop browser that supports tab capture.");
    el("castPrivacy").hidden = !(
      (source && !link) ||
      (ticket && !surface && !link)
    );
    el("castPrivacy").textContent = source
      ? "The first person to use the link can see the entire tab and may learn your network address. Share only with someone you trust. Stop before signing in, purchasing or switching pages."
      : "Direct video can reveal your network address to the host. You won’t share your screen or microphone.";
    el("sendPool").hidden = !source || !!link || !screenSupported();
    el("unsharePool").hidden = !link || !source;
    el("unsharePool").textContent = shareURL
      ? "Cancel invitation"
      : "Disconnect viewer";
    el("seePool").hidden = !surface;
    el("clearPool").hidden = !surface && !link && !busy;
    share.hidden = !shareURL;
    share.querySelector("input").value = shareURL;
  };
  update = control;
  control();
  el("pickPool").onclick = () => preview(alive);
  el("viewPool").onclick = () => connect(true);
  el("sendPool").onclick = () => connect();
  el("unsharePool").onclick = () => {
    gen++;
    detach();
    inform("Private preview · invitation closed.");
  };
  el("seePool").onclick = () => modal.close();
  el("clearPool").onclick = () => stopClub("Screen cleared.");
  el("copyPool").onclick = async () => {
    const input = share.querySelector("input");
    input.select();
    try {
      await navigator.clipboard.writeText(input.value);
      el("copyPool").textContent = "Copied";
    } catch {
      el("copyPool").textContent = "Select & copy";
    }
  };
  const cleanup = () => {
    if (update === control) update = null;
    video.srcObject = null;
    observer.disconnect();
    modal.removeEventListener("close", cleanup);
  };
  const observer = new MutationObserver(() => {
    if (!root.isConnected) cleanup();
  });
  observer.observe(article, { childList: true });
  modal.addEventListener("close", cleanup, { once: true });
}
if (typeof window !== "undefined")
  window.addEventListener("pagehide", leaveClub);
