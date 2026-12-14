import { charm } from "./charms.js?v=0137473be930";
import { stations, renderSong } from "./stations.js?v=55af04f5b57c";

export const viewport = {
  width: window.innerWidth,
  height: window.innerHeight,
};
export function measure() {
  const stage = document.getElementById("stage");
  viewport.width = stage.clientWidth;
  viewport.height = stage.clientHeight;
}

export const mix =
  "https://www.youtube.com/watch?v=kj2qdrFnrYg&list=RDkj2qdrFnrYg&start_radio=1";
const action = (id, label, icon) =>
  `<button type="button" data-radio="${id}" aria-label="${label}">${charm(icon)}</button>`;
const storage = "odysseyRadio";
const headerMeter =
  '<span class="meter" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

// The external playlist is always controlled by YouTube. Only our own
// instrumental stations go through the local audio graph and its controls.
export function radio(stopStation = () => {}) {
  const button = document.getElementById("radio");
  const root = document.querySelector("article");
  let station = 0,
    volume = 55,
    muted = false;
  try {
    const pref = JSON.parse(localStorage.getItem(storage));
    if (Number.isInteger(pref?.station) && stations[pref.station])
      station = pref.station;
    if (
      Number.isInteger(pref?.volume) &&
      pref.volume >= 0 &&
      pref.volume <= 100
    )
      volume = pref.volume;
    muted = pref?.muted === true;
  } catch {}
  function persist() {
    try {
      localStorage.setItem(storage, JSON.stringify({ station, volume, muted }));
    } catch {}
  }
  let context,
    gain,
    analyser,
    source,
    started = 0,
    offset = 0,
    version = 0,
    loading = false,
    error = "",
    pendingResume = false;
  const cache = new Map();
  const level = () => (muted ? 0 : volume);
  const gainValue = () => 0.61 * (level() / 100) ** 1.55;
  const menu = () => `<section id="receiver" aria-label="Game stations">
 <div class="tuner">
 <div class="dialHead">
 <div class="cover"><img alt=""><span></span></div>
 <div class="stationCopy"><div class="radioState" role="status"></div><strong></strong><small></small></div>
 </div>
 <div class="spectrum" aria-hidden="true">${"<i></i>".repeat(32)}</div>
 <div class="scale" aria-hidden="true"><span></span></div>
 <div class="presets">${stations.map((s, i) => `<button type="button" data-radio="${i}" aria-label="Tune to ${s.name}">${s.dial} FM</button>`).join("")}</div></div>
 <div class="transport">${action("prev", "Previous station", "skipBack")}${action("play", "Play radio", "play")}${action("next", "Next station", "skipNext")}</div>
 <div class="radioGain">${action("mute", "Mute radio", "sound")}<input type="range" min="0" max="100" step="1" aria-label="Radio volume"><output></output></div>
 <button data-panel="listen" id="listenPlanet">${charm("radio")} ${button.classList.contains("streaming") ? "Stop YouTube radio" : "Listen while playing"}<small>YouTube Planet</small></button>
 <button data-panel="watch" id="watchPlanet">${charm("screen")} Watch together on YouTube Planet ${charm("next")}</button>
 <div class="mixRow">
 <a id="openMix" href="${mix}" target="_blank" rel="noopener noreferrer">
 <svg viewBox="0 0 36 26" aria-hidden="true"><rect width="36" height="26" rx="8" fill="#ff174d"/><path d="M15 7 25 13 15 19Z" fill="white"/></svg>
 <span>Play YouTube Mix<small>Opens separately in YouTube</small></span>${charm("external")}</a>
 ${action("copy", "Copy YouTube playlist link", "copy")}
 </div>
 </section>`;
  function setVolume() {
    if (source && gain)
      gain.gain.setTargetAtTime(gainValue(), context.currentTime, 0.018);
    const wrap = root.querySelector(".radioGain");
    if (!wrap) return;
    const input = wrap.querySelector("input"),
      toggle = wrap.querySelector("button");
    const v = level();
    input.value = v;
    input.style.setProperty("--amount", v + "%");
    toggle.ariaLabel = v ? "Mute radio" : "Unmute radio";
    toggle.innerHTML = charm(v ? "sound" : "quiet");
    wrap.querySelector("output").textContent = v + "%";
  }
  let anim;
  function meter() {
    cancelAnimationFrame(anim);
    const bars = root.querySelectorAll(".spectrum i");
    if (
      !source ||
      !bars.length ||
      document.body.classList.contains("limitedMotion")
    ) {
      for (const bar of bars) bar.style.removeProperty("height");
      return;
    }
    const data = new Uint8Array(analyser.frequencyBinCount);
    let last = -100;
    function frame(now) {
      if (!bars[0].isConnected || !source || document.hidden) return;
      if (now - last > 65) {
        last = now;
        analyser.getByteFrequencyData(data);
        bars.forEach((bar, i) => {
          const bin = Math.round(1.16 ** i);
          const amp = Math.max(data[bin], data[bin + 1]);
          bar.style.height = 3 + amp * 0.115 + "px";
        });
      }
      anim = requestAnimationFrame(frame);
    }
    anim = requestAnimationFrame(frame);
  }
  button.addEventListener("stationchange", refresh);
  function refresh() {
    const s = stations[station],
      active = !!source;
    const streaming = button.classList.contains("streaming");
    button.title = streaming
      ? "Rocket Radio · YouTube Planet"
      : active
        ? "Rocket Radio · " + s.name
        : "Rocket Radio";
    button.ariaLabel = button.title;
    button.dataset.on = String(active || streaming);
    button.innerHTML = active ? headerMeter : charm("radio");
    meter();
    const panel = root.querySelector("#receiver");
    if (!panel) return;
    const listen = panel.querySelector("#listenPlanet");
    if (listen)
      listen.innerHTML =
        charm("radio") +
        (streaming ? "Stop YouTube radio" : "Listen while playing") +
        "<small>YouTube Planet</small>";
    panel.dataset.on = String(active);
    panel.dataset.station = station;
    panel.style.setProperty("--needle", ((1 + station * 2) * 100) / 6 + "%");
    panel.querySelector(".cover img").src = "img/" + s.art;
    panel.querySelector(".radioState").textContent =
      error ||
      (loading
        ? "Tuning…"
        : active
          ? "On air"
          : streaming
            ? "YouTube selected"
            : "Off air");
    panel.querySelector(".stationCopy strong").textContent = s.name;
    panel.querySelector(".stationCopy small").textContent =
      s.style + "  ·  " + s.bpm + " BPM";
    panel
      .querySelectorAll(".presets button")
      .forEach((el, i) =>
        el.setAttribute("aria-pressed", String(i === station)),
      );
    const play = panel.querySelector('[data-radio="play"]');
    play.ariaLabel = active
      ? "Pause radio"
      : loading
        ? "Cancel tuning"
        : "Play radio";
    play.innerHTML = charm(active || loading ? "pause" : "play");
    setVolume();
  }
  function pause() {
    version++;
    pendingResume = loading = false;
    if (source) {
      const time = context.currentTime;
      offset = (time - started) % source.loopEnd;
      gain.gain.setTargetAtTime(0, time, 0.012);
      source.stop(time + 0.05);
      source = null;
    }
    refresh();
  }
  // Resume on the initiating gesture. A superseded render may finish later,
  // but its version can never start a second station.
  async function tune(next = station) {
    stopStation();
    pause();
    if (next !== station) {
      offset = 0;
      station = next;
      persist();
    }
    const request = version;
    loading = true;
    error = "";
    refresh();
    try {
      if (!context) {
        context = new AudioContext();
        analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.72;
        analyser.connect(context.destination);
      }
      await context.resume();
      if (request !== version) return;
      if (!cache.has(next))
        cache.set(
          next,
          renderSong(next).catch((err) => {
            cache.delete(next);
            throw err;
          }),
        );
      const { buffer, seconds } = await cache.get(next);
      if (request !== version) return;
      source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopEnd = seconds;
      gain = context.createGain();
      gain.gain.value = 0;
      const path = gain;
      source.connect(gain).connect(analyser);
      source.onended = () => path.disconnect();
      started = context.currentTime - offset;
      source.start(0, offset);
      loading = false;
      refresh();
    } catch {
      if (request !== version) return;
      loading = false;
      source = null;
      error = "Audio unavailable";
      refresh();
    }
  }
  root.addEventListener("input", (e) => {
    if (!e.target.matches(".radioGain input")) return;
    volume = e.target.valueAsNumber;
    muted = false;
    setVolume();
    persist();
  });
  root.addEventListener("click", async (e) => {
    if (e.target.closest("#openMix")) {
      stopStation();
      pause();
      return;
    }
    const control = e.target.closest("[data-radio]");
    if (!control) return;
    const cmd = control.dataset.radio;
    if (cmd === "play") return source || loading ? pause() : tune();
    if (cmd === "prev" || cmd === "next")
      return tune(
        (station + (cmd === "next" ? 1 : -1) + stations.length) %
          stations.length,
      );
    if (cmd === "mute") {
      muted = level() > 0;
      if (!volume) volume = 55;
      setVolume();
      persist();
      return;
    }
    if (cmd === "copy") {
      try {
        await navigator.clipboard.writeText(mix);
        control.innerHTML = charm("check");
        control.ariaLabel = "Playlist link copied";
        setTimeout(() => {
          control.innerHTML = charm("copy");
          control.ariaLabel = "Copy YouTube playlist link";
        }, 1800);
      } catch {
        window.prompt("Copy the YouTube Mix link", mix);
      }
      return;
    }
    if (stations[+cmd]) tune(+cmd);
  });
  // Release active audio while the tab is away. An explicit handoff to
  // YouTube or a cinema episode cancels automatic resumption.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (source || loading)) {
      pause();
      pendingResume = true;
    } else if (!document.hidden && pendingResume) tune();
  });
  document.addEventListener(
    "play",
    (e) => {
      if (e.target.matches("article video")) pause();
    },
    true,
  );
  refresh();
  return {
    menu,
    refresh,
    pause,
    get active() {
      return !!source || button.classList.contains("streaming");
    },
  };
}
