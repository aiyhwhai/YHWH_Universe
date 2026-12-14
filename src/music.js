import { charm } from "./charms.js?v=bc5a0aabf563";
// Keep the YouTube player in its own portion of the screen. The game cameras
// and projected labels share this viewport, including after device rotation.
export const viewport = {
  width: window.innerWidth,
  height: window.innerHeight,
};
export const mix =
  "https://www.youtube.com/watch?v=kj2qdrFnrYg&list=RDkj2qdrFnrYg&start_radio=1";
export function measure() {
  const stage = document.getElementById("stage");
  viewport.width = stage.clientWidth;
  viewport.height = stage.clientHeight;
}
export function radio(resize) {
  const dock = document.getElementById("radio");
  function stop() {
    dock.replaceChildren();
    dock.hidden = true;
    document.body.classList.remove("withMusic");
    resize();
  }
  function start() {
    dock.innerHTML = `<div><b>${charm("sound")} YouTube Mix</b><a href="${mix}" target="_blank" rel="noopener">Open Mix</a><button type="button" aria-label="Stop music">${charm("close")}</button></div><p>Press play if needed. If playback is unavailable, open the Mix in YouTube.</p>`;
    const player = document.createElement("iframe");
    player.title = "RocketSheep soundtrack · YouTube Mix";
    player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    player.referrerPolicy = "strict-origin-when-cross-origin";
    player.src =
      "https://www.youtube.com/embed/kj2qdrFnrYg?list=RDkj2qdrFnrYg&listType=playlist&start_radio=1&autoplay=1&playsinline=1&controls=1&origin=" +
      encodeURIComponent(location.origin);
    dock.querySelector("button").onclick = stop;
    dock.hidden = false;
    document.body.classList.add("withMusic");
    dock.insertBefore(player, dock.querySelector("p"));
    resize();
  }
  return {
    get active() {
      return !dock.hidden;
    },
    toggle() {
      if (dock.hidden) start();
      else stop();
    },
  };
}
