// A tab stream belongs to one monitor only. No audio, canvas, storage or peer connection.
export function tabView(screen, note, stop) {
  const supported = !!navigator.mediaDevices?.getDisplayMedia;
  let stream,
    generation = 0;
  function clear() {
    generation++;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    const video = screen.querySelector("video");
    if (video) {
      video.srcObject = null;
      video.remove();
    }
    stop.hidden = true;
  }
  function bind(button, restore) {
    button.hidden = !supported;
    if (!supported) return;
    button.onclick = async () => {
      button.disabled = true;
      const ticket = ++generation;
      const current = () => ticket === generation && screen.isConnected;
      note.textContent = "Select your ChatGPT tab in the browser picker.";
      try {
        const selected = await navigator.mediaDevices.getDisplayMedia({
          audio: false,
          video: {
            displaySurface: "browser",
            frameRate: { ideal: 12, max: 20 },
          },
          selfBrowserSurface: "exclude",
          monitorTypeSurfaces: "exclude",
          surfaceSwitching: "exclude",
        });
        if (!current()) {
          selected.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = selected;
        const track = stream.getVideoTracks()[0];
        if (!track || track.getSettings().displaySurface !== "browser") {
          clear();
          note.textContent =
            "Choose a browser tab only. Windows and desktops aren’t displayed.";
          return;
        }
        const video = document.createElement("video");
        video.playsInline = true;
        video.muted = true;
        video.disablePictureInPicture = true;
        video.setAttribute("aria-label", "Live view of the tab you selected");
        video.srcObject = stream;
        screen.replaceChildren(video);
        track.onended = () => {
          if (current()) restore();
        };
        stop.onclick = restore;
        stop.hidden = false;
        note.textContent =
          "Live · Only you see this tab. Type in the original tab.";
        await video.play();
      } catch (error) {
        if (!current()) return;
        if (stream) restore();
        note.textContent =
          error.name === "NotAllowedError"
            ? "Tab view cancelled. Nothing is being displayed."
            : "Tab view unavailable. Open ChatGPT in a new tab.";
      } finally {
        button.disabled = false;
      }
    };
  }
  return { supported, bind, clear };
}
