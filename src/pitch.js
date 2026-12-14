export const slides = 27;
const path = "presentations/vivapath/";
const part = (i) => String(i).padStart(2, "0");
const fileHash =
  "78ddebe87d9b0b517e33981c8ade04f803f0a7a3ec7fc20f80173fe1ffae7c1c";
const chapters = [
  "VivaPath",
  "The nurse calls",
  "Cancellation",
  "Admission",
  "Discharge",
  "The problem",
  "Patient impact",
  "Hospital costs",
  "Theatre time",
  "Care guide",
  "App tour",
  "Maria’s journey",
  "Market",
  "Alternatives",
  "Business model",
  "Forecast",
  "Rollout",
  "Team",
  "Next steps",
  "VivaPath",
  "References I",
  "References II",
  "Renewal",
  "Pilot economics",
  "Funding I",
  "Funding II",
  "SWOT",
];
async function request(name) {
  const response = await fetch(path + name);
  if (!response.ok) throw Error("Unavailable");
  return response;
}
// Fetch the original file only on demand. Release assets fit the hosting upload limit.
export async function presentation(progress) {
  const parts = [];
  for (let n = 0; n < 16; n += 4) {
    const next = await Promise.all(
      [0, 1, 2, 3].map(async (j) =>
        (await request("pitch-" + part(n + j))).arrayBuffer(),
      ),
    );
    parts.push(...next);
    progress(parts.length / 16);
  }
  const file = new Blob(parts, {
    type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });
  if (file.size !== 15074001) throw Error("Incomplete deck");
  if (globalThis.crypto?.subtle) {
    const hash = new Uint8Array(
      await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
    );
    if (
      Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("") !==
      fileHash
    )
      throw Error("Damaged deck");
  }
  return file;
}
export function reader({ show, article, state, save }) {
  show(
    "viva-pitch",
    "VivaPath pitch",
    `<div class="slideScreen" tabindex="0" aria-label="Presentation slide"></div>
 <div class="slideBar"><button id="prevSlide" aria-label="Previous slide">←</button><select aria-label="Slide number">${chapters.map((t, i) => `<option value="${i}">${i + 1} / ${slides} · ${t}</option>`).join("")}</select><button id="nextSlide" aria-label="Next slide">→</button></div>
 <div class="slideTools"><button id="textSlide" aria-pressed="false">Text</button><button id="zoomSlide" aria-pressed="false">Zoom</button><button data-panel="viva-app">Try app</button><button id="downloadPitch">PPTX ↓</button><span role="status" class="slideStatus"></span></div>`,
  );
  const find = (s) => article.querySelector(s),
    screen = find(".slideScreen"),
    picker = find("select"),
    prev = find("#prevSlide"),
    next = find("#nextSlide"),
    text = find("#textSlide"),
    zoom = find("#zoomSlide"),
    download = find("#downloadPitch");
  let copy,
    asText = false,
    startX,
    startY;
  const draw = async (n) => {
    state.slide = Math.min(slides - 1, Math.max(0, n));
    save();
    const i = state.slide;
    picker.value = i;
    prev.disabled = i === 0;
    next.disabled = i === slides - 1;
    zoom.disabled = asText;
    zoom.setAttribute("aria-pressed", "false");
    text.setAttribute("aria-pressed", String(asText));
    text.textContent = asText ? "Image" : "Text";
    screen.classList.remove("zoom");
    screen.scrollTo(0, 0);
    screen.replaceChildren();
    if (!asText) {
      const img = new Image();
      img.alt =
        "Slide " +
        (i + 1) +
        " of " +
        slides +
        " · " +
        chapters[i] +
        ". Select Text to read.";
      img.onerror = () => {
        img.alt = "Slide unavailable. Select Text to read or try again.";
      };
      img.src = path + "page-" + part(i + 1) + ".webp";
      screen.append(img);
      return;
    }
    const words = document.createElement("div");
    screen.append(words);
    words.textContent = "Loading slide…";
    try {
      copy ??= await (await request("transcript.json")).json();
      words.textContent = copy[i].join("\n\n");
    } catch {
      words.textContent =
        "Couldn’t load the transcript. Switch to Image and try again.";
    }
  };
  prev.onclick = () => draw(state.slide - 1);
  next.onclick = () => draw(state.slide + 1);
  picker.onchange = () => draw(Number(picker.value));
  text.onclick = () => {
    asText = !asText;
    draw(state.slide);
  };
  zoom.onclick = () =>
    zoom.setAttribute("aria-pressed", String(screen.classList.toggle("zoom")));
  screen.onclick = () => {
    if (!asText) zoom.click();
  };
  screen.ontouchstart = (e) => {
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
  };
  screen.ontouchend = (e) => {
    if (screen.classList.contains("zoom") || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - startX,
      dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6)
      draw(state.slide + (dx > 0 ? -1 : 1));
  };
  download.onclick = async () => {
    const status = find(".slideStatus");
    download.disabled = true;
    status.textContent = "Preparing 15 MB…";
    try {
      const file = await presentation(
        (r) => (status.textContent = "Loading " + 100 * r + "%"),
      );
      if (!download.isConnected) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = "VivaPath.pptx";
      article.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      status.textContent = "Original ready";
    } catch {
      status.textContent = "Download failed. Retry PPTX.";
    } finally {
      download.disabled = false;
    }
  };
  draw(state.slide);
}
