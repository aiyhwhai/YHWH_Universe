import { monitor } from "./monitor.js?v=9990b58b71f6";
import { charm } from "./charms.js?v=0137473be930";
import {
  channel,
  firstTrack,
  initial,
  playlist,
  playerLink,
  watchLink,
  videoId,
} from "./channel.js?v=c896bfa92272";

// Load the official iframe API only once someone takes a seat. A slow or
// unavailable API must never block the native player or the exit control.
let api;
function youtube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!api)
    api = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timer = setTimeout(() => reject(Error("YouTube timeout")), 18000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        resolve(window.YT);
      };
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = () => {
        clearTimeout(timer);
        reject(Error("YouTube unavailable"));
      };
      document.head.append(script);
    }).catch((e) => {
      api = null;
      throw e;
    });
  return api;
}
export function concert(ui, net, leave, world, { keep, compact = false } = {}) {
  const solo = net.status === "offline";
  ui.innerHTML = `<section class="auditorium" aria-label="YouTube Planet">
 <div class="venueHead"><button type="button" class="exitShow">${charm("back")} Exit</button><b>YouTube Planet</b><span role="status"></span>${solo ? "" : '<button class="showChat" aria-label="Room chat and voice">' + charm("chat") + "</button>"}</div>
 <div class="screenFrame"></div>
 <div class="miniTools"><button aria-label="Move radio to other side" class="flipRadio">${charm("turn")}</button><button class="miniSync">Sync</button><a class="openTrack" target="_blank" rel="noopener noreferrer" aria-label="Continue this track in YouTube" title="Continue in YouTube">${charm("external")}<span>YouTube</span></a><button class="stopRadio" aria-label="Stop YouTube radio">${charm("close")}</button></div>
 <section class="djBox">
 <p class="nowSong" aria-live="polite"></p>
 <form><input type="text" inputmode="url" autocomplete="off" aria-label="YouTube video link or ID" maxlength="600" placeholder="Paste a YouTube video link" required><button type="submit">${solo ? "Play" : "Play for all"}</button></form>
 <div class="remote"><button type="button" class="restoreMix">${charm("turn")} Default Mix</button><button type="button" class="resync">${charm("play")} Sync</button><a target="_blank" rel="noopener noreferrer">YouTube ${charm("external")}</a></div>
 <div class="showFoot"><small role="status"></small><button class="keepRadio">${charm("radio")} Keep playing</button></div></section></section>`;
  const get = (q) => ui.querySelector(q),
    screen = get(".screenFrame"),
    status = get(".venueHead span"),
    label = get(".nowSong"),
    hint = get("small"),
    input = get("input"),
    submit = get("form button"),
    link = get(".remote a");
  let disposed = false,
    player,
    ready = false,
    number = 0,
    startTime = 0,
    stalled = 0,
    lastTitle = "",
    noteUntil = 0,
    screenError = "",
    trackTimer,
    entered = performance.now();
  const now = () => performance.now();
  function notify(text) {
    hint.textContent = text;
    noteUntil = now() + 4500;
  }
  function read() {
    if (!ready || !player) return;
    try {
      return {
        video: videoId(player.getVideoUrl()),
        state: player.getPlayerState(),
        playing: player.getPlayerState() === 1,
        position: player.getCurrentTime(),
        seek: (t) => player.seekTo(t, true),
      };
    } catch {}
  }
  const shared = channel({ now, notify, read, load, wake: net.wake });
  const external = get(".openTrack");
  let handedOff = false;
  function handoff() {
    const href = watchLink(shared.current || initial(), read());
    external.href = link.href = href;
  }
  function openTrack() {
    handoff();
    // A deliberate handoff must not cause two players to start on return.
    handedOff = true;
    resume = false;
    if (ready) player.pauseVideo();
  }
  external.onclick = link.onclick = openTrack;
  handoff();
  let pendingLoad,
    resume = false;
  const covered = () =>
    document.hidden ||
    [...document.querySelectorAll("article video")].some(
      (v) => !v.paused && !v.ended,
    ) ||
    !!document.querySelector("dialog[open]:not([data-dock])") ||
    (compact &&
      !!document.body.dataset.extra &&
      document.body.dataset.extra !== "concert");
  const setPortable = (value) => {
    compact = value;
    shared.portable = value;
    ui.classList.toggle("portable", value);
    document.getElementById("radio").classList.toggle("streaming", value);
    document.getElementById("radio").dispatchEvent(new Event("stationchange"));
    net.wake();
  };
  setPortable(compact);
  function load(state) {
    if (disposed) return;
    if (covered()) {
      pendingLoad = state;
      return;
    }
    handedOff = false;
    const ticket = ++number;
    ready = false;
    screenError = "";
    startTime = now();
    stalled = 0;
    lastTitle = "";
    try {
      player?.destroy?.();
    } catch {}
    player = null;
    const frame = document.createElement("iframe");
    frame.id = "youtubeScreen" + ticket;
    frame.title = "YouTube Planet · shared screen";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = playerLink(state, location.origin);
    screen.replaceChildren(frame);
    screen.dataset.video = state.video;
    screen.dataset.mix = String(state.mix);
    screen.dataset.version = String(state.version);
    link.href = external.href = watchLink(state);
    const valid = () => !disposed && ticket === number;
    youtube()
      .then((YT) => {
        if (!valid()) return;
        player = new YT.Player(frame, {
          events: {
            onReady: () => {
              if (valid()) ready = true;
            },
            onAutoplayBlocked: () => {
              if (valid()) notify("Tap Play on the screen to start.");
            },
            onError: () => {
              if (valid())
                screenError =
                  "Unavailable here. Choose a different video or open YouTube.";
            },
            onStateChange: (e) => {
              if (!valid()) return;
              clearTimeout(trackTimer);
              if (e.data === 1) {
                if (!covered()) handedOff = false;
                screenError = "";
              }
              if (e.data === 0) {
                trackTimer = setTimeout(() => {
                  if (!valid() || read()?.playing) return;
                  if (solo) {
                    load(initial());
                    return;
                  }
                  if (shared.current?.lead || shared.current?.open) {
                    if (compact)
                      load({ ...initial(), version: shared.current.version });
                    else shared.tune(firstTrack, true);
                  }
                }, 1700);
              }
            },
          },
        });
      })
      .catch(() => {
        if (valid())
          screenError = "Timing unavailable. Play here or open YouTube.";
      });
  }
  // A blocked stream may stay at BUFFERING indefinitely without an error.
  // Remove it completely before displaying the retry card.
  function unavailable() {
    ++number;
    clearTimeout(trackTimer);
    ready = false;
    try {
      player?.destroy?.();
    } catch {}
    player = null;
    screen.innerHTML = `<div class="screenRetry"><b>Playback interrupted</b><div><button type="button">Retry</button><a target="_blank" rel="noopener noreferrer">Open YouTube</a></div></div>`;
    screen.querySelector("a").href = link.href;
    screen.querySelector("button").onclick = () => get(".resync").click();
    screenError = "Try again, open YouTube or pick another video.";
  }
  function update() {
    if (disposed) return;
    const s = shared.current,
      active = read();
    if (covered()) {
      if (active?.playing) {
        resume = !handedOff;
        player.pauseVideo();
      }
      return;
    }
    if (pendingLoad) {
      const next = shared.current || pendingLoad;
      pendingLoad = null;
      resume = false;
      load(next);
      return;
    }
    handoff();
    if (resume && ready) {
      resume = false;
      player.playVideo();
    }

    status.textContent = solo
      ? "Solo"
      : net.status !== "online"
        ? "Connecting"
        : !s
          ? "Joining…"
          : s.lead
            ? "Hosting"
            : "Shared";
    status.dataset.linked = String(!solo && net.status === "online" && !!s);
    const wait = !solo && (!s || net.status !== "online" || shared.waiting);
    submit.disabled = get(".restoreMix").disabled = wait;
    const playerTitle = screen.querySelector("iframe")?.title;
    if (
      playerTitle &&
      !playerTitle.includes("shared screen") &&
      playerTitle !== "YouTube video player"
    )
      lastTitle = playerTitle;
    const title =
      lastTitle ||
      (s?.mix ? "RocketSheep · YouTube Mix" : "YouTube · Selected video");
    if (active?.state === 3 || active?.state === -1) {
      if (!stalled) stalled = now();
    } else stalled = 0;
    if (
      screen.querySelector("iframe") &&
      (screenError.startsWith("Unavailable") ||
        (stalled && now() - stalled > 23000))
    )
      unavailable();

    get(".miniSync").textContent = screenError ? "Retry" : "Sync";
    get(".miniSync").title = title;
    label.textContent = shared.waiting
      ? "Sending selection…"
      : !s
        ? "Joining the big screen…"
        : title;
    if (now() >= noteUntil) {
      hint.textContent =
        screenError ||
        (!active?.playing && now() - startTime > 5500
          ? "Tap Play if needed. If blocked, open YouTube."
          : solo
            ? "Solo screening · Join Live Flock to watch together."
            : "Everyone at the screen can change the video.");
    }
    if (!solo && !s && !screen.firstChild && now() - entered > 3800)
      load(initial());
  }
  function switchTo(id, mix = false) {
    if (solo) {
      shared.receive({
        ...initial(),
        mix,
        video: id,
        version: (shared.current?.version || 0) + 1,
      });
      return true;
    }
    const accepted = shared.tune(id, mix);
    if (accepted) update();
    return accepted;
  }
  get("form").onsubmit = (e) => {
    e.preventDefault();
    const mix = input.value.trim() === playlist;
    const id = mix ? firstTrack : videoId(input.value);
    if (!id) {
      notify("Paste a YouTube video link or its 11-character ID.");
      input.focus();
      return;
    }
    if (switchTo(id, mix)) {
      input.value = "";
      input.blur();
    }
  };
  get(".restoreMix").onclick = () => switchTo(firstTrack, true);
  get(".resync").onclick = () => {
    const s = shared.current;
    if (!s) {
      load(initial());
      return;
    }
    if (
      read()?.video === s.video &&
      !screenError &&
      player.getPlayerState() !== -1
    ) {
      if (!solo) player.seekTo(shared.position(), true);
      player.playVideo();
    } else load({ ...s, position: solo ? 0 : shared.position() });
  };
  if (!solo)
    get(".showChat").onclick = () => {
      if (net.status !== "online") {
        notify("Waiting for Live Flock…");
        return;
      }
      net.comms.show();
    };
  get(".exitShow").onclick = () => leave();
  get(".keepRadio").onclick = () => keep();
  get(".flipRadio").onclick = () => ui.classList.toggle("leftDock");
  get(".miniSync").onclick = () => get(".resync").click();
  get(".stopRadio").onclick = () => leave();

  // The menu docks next to the still-visible player. Pause only if hidden
  // or covered. Respect a manual pause and a deliberate external handoff.
  const visibility = () => {
    if (covered()) {
      if (!ready && screen.firstChild?.tagName === "IFRAME") {
        ++number;
        pendingLoad = shared.current || initial();
        screen.replaceChildren();
        try {
          player?.destroy?.();
        } catch {}
        player = null;
      }
      if (read()?.playing) {
        resume = !handedOff;
        player.pauseVideo();
      } else if (ready && read()?.state === 3) {
        resume = !handedOff;
        player.pauseVideo();
      }
    } else update();
  };
  const changes = new MutationObserver(visibility);
  changes.observe(document.querySelector("dialog"), {
    attributes: true,
    attributeFilter: ["open"],
  });
  changes.observe(document.body, {
    attributes: true,
    attributeFilter: ["data-extra"],
  });
  document.addEventListener("visibilitychange", visibility);
  document.addEventListener("play", visibility, true);
  document.addEventListener("pause", visibility, true);
  if (solo) shared.receive(initial());
  else net.viewing = shared;
  update();
  const timer = setInterval(update, 500);
  const display = monitor(screen, world, leave, () => {
    changes.disconnect();
    document.removeEventListener("play", visibility, true);
    document.removeEventListener("pause", visibility, true);
    ui.classList.remove("leftDock", "portable");
    document.getElementById("radio").classList.remove("streaming");
    document.getElementById("radio").dispatchEvent(new Event("stationchange"));
    disposed = true;
    clearTimeout(trackTimer);
    clearInterval(timer);
    document.removeEventListener("visibilitychange", visibility);
    if (net.viewing === shared) net.viewing = null;
    try {
      player?.destroy?.();
    } catch {}
    ui.replaceChildren();
  });
  return { ...display, setPortable, solo };
}
