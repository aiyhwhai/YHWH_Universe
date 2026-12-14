import { charm } from "./charms.js?v=0137473be930";
import { monitor } from "./monitor.js?v=9990b58b71f6";
export const homepage = "https://chatgpt.com/";
export function address(value) {
  const raw = value.trim();
  if (!raw || raw.length > 2048 || /[\\\s]/.test(raw)) return;
  try {
    const url = new URL(/^https:\/\//i.test(raw) ? raw : "https://" + raw);
    if (
      url.protocol !== "https:" ||
      !url.hostname.includes(".") ||
      url.username ||
      url.password ||
      url.port ||
      /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) ||
      /\.(?:localhost|local)\.?$/i.test(url.hostname)
    )
      return;
    return url;
  } catch {}
}
export function computer(ui, net, leave, world) {
  ui.innerHTML = `<section class="auditorium terminal" aria-label="Big Computer Island">
   <div class="venueHead"><button class="exitShow">${charm("back")} Exit</button><b>Big Computer Island</b><span>Personal</span></div>
   <div class="workstation">
    <form class="browserTools">
      <button type="button" class="earlier" aria-label="Previous address">${charm("back")}</button>
      <button type="button" class="homeAddress" aria-label="ChatGPT home">${charm("home")}</button>
      <input type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Website address" placeholder="Enter a website" maxlength="2048">
      <button type="submit">Go</button>
    </form>
    <div class="monitor"></div>
    <div class="browserInfo"><small role="status"></small><a class="openTab" target="_blank" rel="noopener noreferrer">New tab ${charm("external")}</a></div>
   </div>
  </section>`;
  const get = (sel) => ui.querySelector(sel),
    screen = get(".monitor"),
    field = get("input"),
    note = get("small"),
    back = get(".earlier");
  const pages = [];
  function navigate(url, remember = true) {
    const href = url.href;
    if (remember && pages.at(-1) !== href) {
      pages.push(href);
      if (pages.length > 24) pages.shift();
    }
    field.value = href;
    back.disabled = pages.length < 2;
    get(".openTab").href = href;
    screen.replaceChildren();
    const chat =
      url.hostname === "chatgpt.com" ||
      url.hostname.endsWith(".chatgpt.com") ||
      url.hostname === "chat.openai.com";
    if (chat) {
      screen.innerHTML = `<div class="launchPad">
       <div class="crtStars" aria-hidden="true">${charm("star")} ${charm("orbit")} ${charm("star")}</div>
       <strong>ChatGPT</strong>
       <p>Open ChatGPT in a new tab or type a website above.</p>
       <a target="_blank" rel="noopener noreferrer">Open ChatGPT ${charm("external")}</a>
      </div>`;
      get(".launchPad a").href = href;
      note.textContent = "Your browsing stays out of room chat.";
    } else {
      const frame = document.createElement("iframe");
      frame.title = "Website preview · " + url.hostname;
      frame.setAttribute("sandbox", "allow-scripts allow-forms");
      frame.allow =
        "camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'";
      frame.referrerPolicy = "no-referrer";
      frame.src = href;
      screen.append(frame);
      note.textContent =
        "If the site blocks previews or needs a login, use New tab.";
    }
  }
  get("form").onsubmit = (e) => {
    e.preventDefault();
    const url = address(field.value);
    if (!url) {
      note.textContent = "Enter an HTTPS website such as example.org.";
      field.focus();
      return;
    }
    field.blur();
    navigate(url);
  };
  get(".exitShow").onclick = leave;
  get(".homeAddress").onclick = () => navigate(new URL(homepage));
  back.onclick = () => {
    if (pages.length > 1) {
      pages.pop();
      navigate(new URL(pages.at(-1)), false);
    }
  };
  field.onfocus = () => field.select();
  navigate(new URL(homepage));
  return monitor(get(".workstation"), world, leave, () => ui.replaceChildren());
}
