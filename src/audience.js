import { directions } from "./sky-guide.js?v=745ccb1d847e";
import {
  original,
  valid,
  interpret,
  decode,
  fromLink,
  link,
  message,
  planWithBrowser,
} from "./wishes.js?v=4999973a1def";

const describe = (state) =>
  Object.entries(state)
    .filter(([k, v]) => original[k] !== v)
    .map(([, v]) => v)
    .join(" · ") || "Original world";
const examples = [
  "Aurora and snow",
  "Sunset with a rainbow",
  "Grow crystals",
  "Build a palace",
  "Summon fireflies",
];
const prompts = examples
  .map(
    (q, i) =>
      `<button type="button" class="wishSample" data-example="${i}">${q}</button>`,
  )
  .join("");
const heading = "Aureus";
const ui = `<section class="petition">
 <div class="seer"><img src="img/aureus.gif" alt=""><div><small>CLOUDSPIRE</small><strong>Aureus</strong><span>Keeper of the skies</span></div></div>
 <div id="reply" role="status" aria-live="polite"></div>
 <div class="proposals" aria-label="Wish examples">${prompts}</div>
 <form id="wishForm">
 <label for="request">Your wish</label>
 <div class="wishField"><textarea rows="2" id="request" maxlength="480" placeholder="Turn the sky pink and make it snow…" autocomplete="off"></textarea>
 <button type="submit" id="wishGo">Wish</button></div>
 <div class="offer" hidden><span></span><button type="button" id="confirmWish">Apply</button><button type="button" id="cancelWish">Cancel</button></div>
 <label id="aiMode" hidden><input type="checkbox"> Use my browser’s installed AI</label>
 </form>
 <div class="yourWorld"><span>My world</span><strong id="realm"></strong></div>
 <div class="wishTools"><button id="undoWish">Undo</button><button id="resetWish">Reset</button><button id="copyRealm">Share look</button></div>
 <details class="relay"><summary>Continue in ChatGPT</summary>
 <p>I can’t read your private chat. Copy your wish and the five scenery settings into that chat. Paste the returned world link above to preview it.</p>
 <button id="copyWish">Copy wish for ChatGPT</button><textarea id="copyManually" aria-label="Copy manually" readonly hidden></textarea>
 </details>
 <div class="decree"><button data-go="0">See Candy Kingdom</button><button id="resumeCloud">Explore here</button></div>
 <small class="localOnly">Personal changes on this browser. Other players keep their own sky.</small>
 </section>`;
export function audience({
  game,
  modal,
  article,
  show,
  imported,
  visit,
  authorize,
}) {
  show("aureus", heading, ui);
  const get = (s) => article.querySelector(s),
    book = game.book,
    root = get(".petition"),
    reply = get("#reply"),
    area = get("#request"),
    offer = get(".offer"),
    submit = get("#wishGo"),
    advanced = get("#aiMode");
  let revision = 0,
    preview = null,
    controller = null,
    lastText = "",
    trip = null;
  const alive = () => root.isConnected && modal.open;
  const announce = (s) => (reply.textContent = s);
  const refresh = () => {
    get("#realm").textContent = describe(book.current());
    get("#undoWish").disabled = !book.canUndo();
    get("#resetWish").disabled = describe(book.current()) === "Original world";
    get(".localOnly").textContent = book.saved()
      ? "Personal changes on this browser. Other players keep their own sky."
      : "Storage unavailable. Changes last until reload.";
  };
  function cancel() {
    revision++;
    controller?.abort();
    controller = null;
    submit.disabled = false;
    offer.hidden = true;
    preview = null;
    trip = null;
    get("#confirmWish").textContent = "Apply";
  }
  function propose(patch) {
    if (!valid(patch)) return;
    preview = patch;
    get(".offer span").textContent = describe({ ...book.current(), ...patch });
    offer.hidden = false;
    announce("This is how your world would look. Shall I change it?");
  }
  async function allowed(intent, patch) {
    const id = revision;
    submit.disabled = true;
    announce("Verifying your wallet…");
    const ok = await authorize(intent, patch);
    if (!ok || id !== revision || !alive()) return false;
    submit.disabled = false;
    return true;
  }
  async function grant(patch) {
    cancel();
    if (!(await allowed("apply", patch))) return;
    if (book.apply(patch)) {
      game.bless();
      announce(
        describe(book.current()) === "Original world"
          ? "Your original world is back."
          : "Your wish is here. Explore Cloudspire or see the changes in Candy Kingdom.",
      );
    } else announce("That is already part of your world.");
    refresh();
  }
  async function undo() {
    cancel();
    if (!(await allowed("undo"))) return;
    if (book.undo()) {
      game.bless();
      announce("Your previous world is back.");
    } else announce("There’s no earlier wish on this device.");
    refresh();
  }
  function unsure() {
    announce(
      "I can change the sky, weather, gardens, arches and landmarks. For a bigger idea, use Continue in ChatGPT.",
    );
  }
  async function request(text) {
    const raw = text.trim();
    cancel();
    if (!raw) {
      announce("Tell me what you would change, or pick an example.");
      area.focus();
      return;
    }
    if (!(await allowed("request"))) return;
    lastText = raw;
    const imported = fromLink(raw) || decode(raw);
    if (imported) return propose(imported);
    if (raw.includes("://"))
      return announce("I can only read a RocketSheep world link.");
    const route = directions(raw);
    if (route) {
      trip = route;
      offer.hidden = false;
      get(".offer span").textContent = route.name;
      get("#confirmWish").textContent = "Travel";
      announce(
        route.who
          ? route.who + " is at " + route.name + ". Shall we go?"
          : "I can open a path to " + route.name + ". Ready to travel?",
      );
      return;
    }
    if (/\b(who are you|your name)\b/i.test(raw))
      return announce(
        "I’m Aureus. I watch over the flock from Cloudspire, 68 metres above the islands.",
      );
    if (
      /\b(my world|current (sky|weather|look))\b/i.test(raw) &&
      /\b(what|tell|describe)\b/i.test(raw)
    )
      return announce(
        "The skies remember your choices. " + describe(book.current()) + ".",
      );
    const result = interpret(raw);
    if (result?.action === "undo") return undo();
    if (result?.action === "reset") return grant(original);
    if (result?.action === "help")
      return announce(
        "Ask for shooting stars, a temple or a golden arch. I can also guide you. Try “Take me to Lyra” or “Where is Mahdiya?”",
      );
    if (!advanced.hidden && advanced.querySelector("input").checked) {
      const job = (controller = new AbortController());
      const deadline = setTimeout(() => job.abort(), 12500);
      submit.disabled = true;
      announce("Listening to the stars on this device…");
      try {
        const suggestion = await planWithBrowser(
          globalThis.LanguageModel,
          raw,
          book.current(),
          job.signal,
        );
        if (job !== controller || !alive()) return;
        if (suggestion) return propose(suggestion);
      } catch {
      } finally {
        clearTimeout(deadline);
        if (controller === job) submit.disabled = false;
      }
      if (job !== controller || !alive()) return;
      if (result?.patch) return propose(result.patch);
      return unsure();
    }
    if (result?.patch) {
      grant(result.patch);
      area.value = "";
      return;
    }
    unsure();
  }
  get("#wishForm").onsubmit = (e) => {
    e.preventDefault();
    request(area.value);
  };
  area.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (!submit.disabled) request(area.value);
    }
  };
  area.oninput = cancel;
  root.querySelectorAll("[data-example]").forEach(
    (b) =>
      (b.onclick = () => {
        area.value = examples[+b.dataset.example];
        request(area.value);
      }),
  );
  get("#undoWish").onclick = undo;
  get("#resetWish").onclick = () => grant(original);
  get("#resumeCloud").onclick = () => modal.close();
  get("#cancelWish").onclick = () => {
    cancel();
    announce("Nothing changed.");
  };
  get("#confirmWish").onclick = async () => {
    if (trip) {
      if ((await allowed("guide")) && trip) visit(trip.room, trip.side);
      return;
    }
    if (preview) {
      grant(preview);
      area.value = "";
    }
  };
  async function copy(value, success) {
    if (!(await allowed("share"))) return;
    try {
      await navigator.clipboard.writeText(value);
      if (alive()) announce(success);
    } catch {
      if (!alive()) return;
      get(".relay").open = true;
      const manual = get("#copyManually");
      manual.hidden = false;
      manual.value = value;
      manual.focus();
      manual.select();
      announce("Select Copy to take this with you.");
    }
  }
  get("#copyRealm").onclick = () =>
    copy(
      link(book.current()),
      "Look copied. A friend can open the link and choose whether to apply it.",
    );
  get("#copyWish").onclick = () => {
    const raw = area.value.trim() || lastText;
    if (!raw) {
      announce("Write your wish first, then copy it here.");
      area.focus();
      return;
    }
    copy(
      message(raw, book.current()),
      "Copied. Paste into your RocketSheep chat to continue.",
    );
  };
  if (globalThis.LanguageModel?.availability)
    globalThis.LanguageModel.availability({
      expectedInputs: [{ type: "text", languages: ["en"] }],
      expectedOutputs: [{ type: "text", languages: ["en"] }],
    })
      .then((status) => {
        if (alive() && status === "available") advanced.hidden = false;
      })
      .catch(() => {});
  modal.addEventListener("close", () => controller?.abort(), { once: true });
  refresh();
  announce(
    "What shall we change today? Wish for a new sky or ask me to take you anywhere.",
  );
  if (imported) propose(imported);
}
