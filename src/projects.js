import { alias } from "./room.js?v=95fa57c5590d";
import { reader, slides } from "./pitch.js?v=78cdfabda42e";
import { charm } from "./charms.js?v=77fbe68f92ee";
const url = "https://met-pixel.github.io/vivapath/";
const island = "https://aiyhwhai.github.io/HWYH/?project=vivapath";
const telegram = "https://t.me/+bZVNKXLy4b8zNzI0";
export const teams = [
  ["Engineering", "Test the app on older phones", "Reproduce a prototype bug"],
  [
    "Design",
    "Review text size and contrast",
    "Test navigation with a keyboard",
  ],
  ["Languages", "Review translations", "Suggest plain-language labels"],
  ["Education", "Review the onboarding story", "Draft a guide for families"],
  ["Research", "Plan a usability interview", "Summarise published research"],
  ["Outreach", "Introduce a community partner", "Help organise a demo"],
];
const valid = (n) => Number.isInteger(n) && n >= 0 && n < teams.length * 2;
const team = (n) => teams[Math.floor(n / 2)];
const task = (n) => team(n)[1 + (n % 2)];
export function readProject(value) {
  return {
    slide:
      Number.isInteger(value?.slide) && value.slide >= 0 && value.slide < slides
        ? value.slide
        : 0,
    offer: valid(value?.offer) ? value.offer : null,
  };
}
const external = (href, label) =>
  `<a href="${href}" target="_blank" rel="noopener noreferrer">${label} ${charm("external")}</a>`;
const pathButton = (page, icon, title, sub) =>
  `<button class="projectAction" data-panel="viva-${page}">${charm(icon)}<span>${title}<small>${sub}</small></span>${charm("next")}</button>`;

export function createProjects({ show, article, modal, getGame }) {
  let state = readProject();
  try {
    state = readProject(JSON.parse(localStorage.odysseyViva));
  } catch {}
  const save = () => {
    try {
      localStorage.odysseyViva = JSON.stringify(state);
      return true;
    } catch {
      return false;
    }
  };
  const get = (s) => article.querySelector(s);
  modal.addEventListener("keydown", (e) => {
    if (
      modal.dataset.page !== "viva-pitch" ||
      e.target.matches("select") ||
      e.altKey ||
      e.ctrlKey
    )
      return;
    const side =
      e.key === "ArrowLeft" ? "prev" : e.key === "ArrowRight" ? "next" : "";
    if (side) {
      e.preventDefault();
      get("#" + side + "Slide").click();
    }
  });
  modal.addEventListener("close", () => {
    if (!modal.open) get(".vivaBrowser")?.remove();
  });
  let refresh;
  function open(key) {
    clearInterval(refresh);
    if (key === "viva-pitch") return reader({ show, article, state, save });
    if (key === "viva-join") return join();
    if (key === "viva-app") {
      show(
        key,
        "VivaPath",
        `<div class="vivaToolbar"><button data-panel="viva">Mahdiya</button><small>Prototype · Use fictional data only</small>${external(url, "New tab")}</div>
    <div class="appFrame"><div role="status">Opening VivaPath…</div><iframe title="VivaPath interactive prototype" class="vivaBrowser" sandbox="allow-scripts allow-same-origin allow-forms" allow="camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'" referrerpolicy="no-referrer" src="${url}"></iframe></div>`,
      );
      const frame = get(".vivaBrowser");
      const reveal = () => frame.parentElement?.classList.add("loaded");
      const timer = setTimeout(reveal, 5000);
      frame.addEventListener(
        "load",
        () => {
          clearTimeout(timer);
          reveal();
        },
        { once: true },
      );
      return;
    }
    show(
      "viva",
      "VivaPath Island",
      `<section class="projectHello">
    <img src="img/mahdiya.png" alt="Mahdiya, a sheep wearing teal glasses and a stethoscope">
    <div><small>Founder · VivaPath</small><h3>Hi, I’m Mahdiya!</h3><p>Imagine coming home after surgery with a page of instructions you can’t read. Would you know what to do next?</p></div>
   </section>
   <p class="projectStory">We’re building a guide that turns hospital instructions into daily steps in each patient’s language. Follow Maria, a fictional patient, from preparation through recovery.</p>
   <div class="projectActions">
   ${pathButton("app", "screen", "Explore the app", "Try the prototype with fictional data")}
   ${pathButton("pitch", "guide", "See the presentation", "ELEVATE · " + (state.slide ? "Resume at slide " + (state.slide + 1) : "27 slides") + " · Original PPTX")}
   ${pathButton("join", "herd", state.offer === null ? "Join my mission" : "Your contribution", state.offer === null ? "Offer a skill or share a resource" : team(state.offer)[0] + " · " + task(state.offer))}
   </div>
   <small class="projectNote">The prototype is awaiting clinical review. For medical advice, ask your care team.</small>`,
    );
  }
  function join() {
    const community = getGame()?.community,
      net = community?.network;
    let chosen = state.offer ?? 0;
    show(
      "viva-join",
      "Join VivaPath",
      `<div class="projectJoin">
   <p>Pick one way to help Mahdiya. Save it here, then introduce yourself to the team or share a public resource.</p>
   <div class="teamTiles">${teams.map(([title], i) => `<button data-team="${i}">${title}</button>`).join("")}</div>
   <div class="taskTiles"></div>
   <button id="saveOffer" class="mintAction">Save my offer</button>
   <div role="status" id="offerState"></div>
   <div id="volunteerActions"><button id="listOffer"></button><button id="chatOffer">Draft room message</button><button id="forgetOffer">Remove offer</button></div>
   <small id="offerScope"></small>
   <section id="roomOffers"><h3>Volunteers here now</h3><div></div></section>
   <div class="shareTools"><button id="copyOffer">Copy introduction</button>${external(telegram, "RocketSheep Telegram")}</div>
   <small>Share your introduction or resource in the community. Keep medical and personal details private.</small>
   <form id="resourceForm"><label for="resourceURL">Share a public resource in room chat</label><div><input id="resourceURL" type="url" required pattern="https://.+" maxlength="132" placeholder="https://…" autocomplete="off" spellcheck="false"><button>Draft</button></div><small>Check the link and press Send in chat when ready.</small></form>
   <textarea aria-label="Your introduction" hidden readonly></textarea>
  </div>`,
    );
    const status = get("#offerState"),
      list = get("#listOffer"),
      draft = get("#chatOffer"),
      saveBtn = get("#saveOffer"),
      copy = get("#copyOffer"),
      fallback = get("textarea");
    const message = () =>
      `I’d like to help VivaPath with ${team(chosen)[0].toLowerCase()}. My first task is to ${task(chosen).toLowerCase()}. ${island}`;
    function display() {
      const live = net?.status === "online";
      const saved = state.offer === chosen;
      const listed = valid(net?.offer);
      saveBtn.hidden = saved;
      get("#volunteerActions").hidden = !saved;
      list.hidden = !live && !listed;
      draft.hidden = !live;
      get("#resourceForm").hidden = !live;
      list.textContent = listed
        ? "Withdraw from room"
        : "List my offer in this room";
      get("#offerScope").textContent = listed
        ? "Your alias and task are visible in this room until you withdraw or leave."
        : live
          ? "Listing shares your pilot alias and task with this room for this session."
          : "Join Live Flock to find volunteers and list your offer in this room.";
      const guests = community?.peers().filter((p) => valid(p.help)) || [];
      const out = get("#roomOffers div");
      const lines = guests.map(
        (p) => alias(p) + " · " + team(p.help)[0] + " · " + task(p.help),
      );
      get("#roomOffers").hidden = !live;
      out.textContent = lines.join("\n") || "No other offers yet.";
    }
    function render() {
      fallback.hidden = true;
      copy.textContent = "Copy introduction";
      article
        .querySelectorAll("[data-team]")
        .forEach((b) =>
          b.setAttribute(
            "aria-pressed",
            Number(b.dataset.team) === Math.floor(chosen / 2),
          ),
        );
      get(".taskTiles").innerHTML = team(chosen)
        .slice(1)
        .map(
          (t, i) =>
            `<button aria-pressed="${i === chosen % 2}" data-task="${i}">${t}</button>`,
        )
        .join("");
      status.textContent =
        chosen === state.offer
          ? "Saved here · " + task(chosen)
          : valid(net?.offer)
            ? "Saving a new task withdraws the previous listing."
            : "Your choice stays on this device until you share it.";
      display();
    }
    const withdraw = () => {
      if (valid(net?.offer)) {
        delete net.offer;
        net.wake();
      }
    };
    get(".teamTiles").onclick = (e) => {
      if (e.target.dataset.team !== undefined) {
        chosen = 2 * Number(e.target.dataset.team);
        render();
      }
    };
    get(".taskTiles").onclick = (e) => {
      if (e.target.dataset.task !== undefined) {
        chosen = chosen - (chosen % 2) + Number(e.target.dataset.task);
        render();
        get('[data-task="' + (chosen % 2) + '"]').focus();
      }
    };
    saveBtn.onclick = () => {
      withdraw();
      state.offer = chosen;
      const stored = save();
      render();
      if (!stored) status.textContent = "Saved for this visit only.";
    };
    get("#forgetOffer").onclick = () => {
      withdraw();
      state.offer = null;
      save();
      render();
      status.textContent = "Offer removed.";
    };
    list.onclick = () => {
      if (valid(net?.offer)) withdraw();
      else if (net?.status === "online" && state.offer === chosen) {
        net.offer = chosen;
        net.wake();
      }
      display();
    };
    function prepare(text) {
      if (net?.status !== "online") return;
      net.comms.show();
      const field = get("#comms input");
      if (field) {
        field.value = text;
        field.focus();
      }
    }
    draft.onclick = () =>
      prepare(
        "VivaPath · I can help with " +
          team(chosen)[0].toLowerCase() +
          " — " +
          task(chosen).toLowerCase() +
          ". Who wants to team up?",
      );
    const resource = get("#resourceURL");
    resource.oninput = () => resource.setCustomValidity("");
    get("#resourceForm").onsubmit = (e) => {
      e.preventDefault();
      const value = resource.value.trim();
      let valid = false;
      try {
        const u = new URL(value);
        valid =
          u.protocol === "https:" &&
          !u.username &&
          !u.password &&
          !/\s/.test(value);
      } catch {}
      if (valid) prepare("VivaPath resource · " + value);
      else {
        resource.setCustomValidity(
          "Use a public HTTPS link without login details.",
        );
        resource.reportValidity();
      }
    };
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(message());
        copy.textContent = "Copied!";
      } catch {
        fallback.hidden = false;
        fallback.value = message();
        fallback.select();
        copy.textContent = "Copy selected text below";
      }
    };
    render();
    refresh = setInterval(() => {
      if (!modal.open || !status.isConnected) return clearInterval(refresh);
      display();
    }, 1200);
  }
  return { open };
}
