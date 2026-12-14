import {
  account,
  onAccountChange,
  request,
  restoreSession,
  verifyPhantom,
  signOut,
  verify,
} from "./session.js?v=7d6b0e6ef51c";
import { alias } from "./room.js?v=62e84b9258f9";
import { charm } from "./charms.js?v=0137473be930";

const home = "https://aiyhwhai.github.io/HWYH/";
const mobileLink =
  "https://phantom.app/ul/browse/" +
  encodeURIComponent(home + "?account=1") +
  "?ref=" +
  encodeURIComponent(home);
let googleSDK;
function loadGoogle() {
  if (window.google?.accounts?.id)
    return Promise.resolve(window.google.accounts.id);
  if (!googleSDK)
    googleSDK = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      const timer = setTimeout(() => reject(Error("sdk")), 16000);
      script.onload = () => {
        clearTimeout(timer);
        const sdk = window.google?.accounts?.id;
        if (sdk) resolve(sdk);
        else reject(Error("sdk"));
      };
      script.onerror = () => {
        clearTimeout(timer);
        reject(Error("sdk"));
      };
      document.head.append(script);
    }).catch((e) => {
      googleSDK = null;
      throw e;
    });
  return googleSDK;
}
const date = (n) =>
  new Date(n).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
const option = (id, icon, label, extra = "") =>
  `<button data-user="${id}">${charm(icon)}<span>${label}${extra ? `<small>${extra}</small>` : ""}</span>${charm("next")}</button>`;
function failure(e) {
  if (e.code === 4001 || e.name === "NotAllowedError")
    return "Sign-in cancelled. Guest play is still available.";
  if (e.status === 401)
    return "Sign-in expired or could not be verified. Please sign in again.";
  if (e.status === 409)
    return "The backup changed elsewhere. Review its new date before saving.";
  if (e.status === 413) return "This save is too large to back up.";
  if (e.message === "changed")
    return "The wallet changed during sign-in. Please try again.";
  if (e.message === "sdk")
    return "Google Sign-In could not load. Check your connection or use Phantom.";
  if (e.message === "local")
    return "This browser cannot save progress. Your game hasn’t been replaced.";
  return "Couldn’t complete that step. Check your connection and try again.";
}
export function accounts({ show, article, modal, snapshot, pilotImage }) {
  const button = document.querySelector("#signIn");
  function indicator(user) {
    button.dataset.signed = String(!!user);
    button.dataset.short = user ? alias(user).slice(-3) : "";
    button.setAttribute(
      "aria-label",
      user ? "Pilot account · " + alias(user) : "Sign in",
    );
    button.title = button.getAttribute("aria-label");
    button.innerHTML =
      charm(user ? "check" : "guard") +
      `<span>${user ? alias(user).slice(2) : "Sign in"}</span>`;
  }
  indicator(null);
  let googleClient;
  let currentAction = false;
  const active = () => modal.open && modal.dataset.page === "account";
  onAccountChange((user) => {
    indicator(user);
    if (active() && !currentAction) open();
  });
  restoreSession().catch(() => {});
  function open(message = "") {
    const user = account();
    const wallet = window.phantom?.solana;
    const connected = user?.provider === "phantom" ? "Phantom" : "Google";
    let undo = false;
    try {
      undo = !!localStorage.getItem("rsPreviousGame");
    } catch {}
    const saved = user?.saved;
    const actions = user
      ? `
    <div class="cloudInfo">${charm("star")}<div>Cloud backup<small>${saved ? date(saved) : "No backup yet"}</small></div></div>
    ${option("save", "guard", saved ? "Update backup" : "Back up this game", "Pilot, gear, credits, missions and scores")}
    ${saved ? option("restore", "turn", "Restore backup", "Load this game on the current device") : ""}
    ${saved ? option("clear", "close", "Delete cloud backup") : ""}
    ${option("logout", "back", "Sign out", "Keep local progress on this device")}
    <p>Signed in with ${connected} until ${date(user.expires)}. Other players see your callsign. Backups are manual.</p>`
      : `<p>Sign in for a lasting callsign and a private cloud backup. Play as a guest to keep progress on this device.</p>
     ${option("phantom", "guard", "Sign in with Phantom", "Verify a message · no payment")}
     <div class="googleArea" hidden></div>
     <div class="walletHelp" hidden><p>Open RocketSheep inside Phantom on your phone, or install the browser extension on desktop.</p>
      <a href="${mobileLink}" target="_blank" rel="noopener noreferrer">Open in Phantom ${charm("external")}</a>
      <a href="https://phantom.com/download" target="_blank" rel="noopener noreferrer">Get Phantom ${charm("external")}</a></div>
     <button data-panel="resume" class="guestPlay">Continue as guest</button>
     <small>Only approve a RocketSheep sign-in message. Never enter a seed phrase or approve a transfer to sign in.</small>`;
    show(
      "account",
      "Pilot account",
      `<section class="pilotLogin">
    <div class="idTag"><img src="img/${pilotImage()}" alt=""><div><small>RocketSheep Odyssey</small><strong>${user ? alias(user) : "Guest pilot"}</strong></div>${charm(user ? "guard" : "spark")}</div>
    <div class="authNotice" role="status"></div>
    ${actions}
    ${undo ? option("undo", "turn", "Undo last restore") : ""}
  </section>`,
    );
    const scope = article.querySelector(".pilotLogin"),
      notice = scope.querySelector(".authNotice");
    const visible = () => active() && scope.isConnected;
    const progress = () => {
      // Preferences and accessibility settings belong to each device.
      const { best, bag, pilot, done, trail } = snapshot();
      return { best, bag, pilot, done, trail };
    };
    notice.textContent = message;
    const area = scope.querySelector(".googleArea");
    function googleButton() {
      if (!area || !visible() || !googleClient) return;
      area.hidden = false;
      area.innerHTML = option(
        "google",
        "spark",
        "Sign in with Google",
        "Use your Google account",
      );
    }
    if (!user) {
      if (googleClient === undefined)
        request("options")
          .then((data) => {
            googleClient = data.google;
            googleButton();
          })
          .catch(() => {});
      else googleButton();
    }
    function wait(text) {
      currentAction = true;
      notice.textContent = text;
      for (const el of scope.querySelectorAll("button[data-user]"))
        el.disabled = true;
    }
    function reset() {
      currentAction = false;
      for (const el of scope.querySelectorAll("button[data-user]"))
        el.disabled = false;
    }
    async function attempt(job) {
      if (currentAction || !visible()) return;
      try {
        await job();
      } catch (e) {
        if (visible() && e.status === 401 && user) open(failure(e));
        else if (visible()) {
          notice.textContent = failure(e);
          if (e.status === 409) {
            await restoreSession().catch(() => {});
            if (visible()) open(failure(e));
          }
        }
      } finally {
        reset();
        if (
          active() &&
          !visible() &&
          !!account() !== !!article.querySelector('[data-user="logout"]')
        )
          open();
      }
    }
    const confirm = (op, question) => {
      notice.textContent = question;
      const buttons = document.createElement("div");
      buttons.innerHTML = `<button data-user="yes-${op}">Confirm</button><button data-user="no">Cancel</button>`;
      notice.append(buttons);
      scope.querySelector('[data-user="no"]').focus();
      modal.scrollTop = 0;
    };
    scope.onclick = (e) => {
      const cmd = e.target.closest("[data-user]")?.dataset.user;
      if (!cmd) return;
      attempt(async () => {
        if (cmd === "no") return open();
        if (cmd === "logout") {
          wait("Signing out…");
          const signedInWallet = user.provider === "phantom";
          const closing = signOut();
          if (signedInWallet)
            try {
              await wallet?.disconnect();
            } catch {}
          try {
            await closing;
          } catch {
            if (active())
              open(
                "Signed out here. The server session will expire automatically.",
              );
            return;
          }
          if (active()) open("Signed out. Your local game is unchanged.");
          return;
        }
        if (cmd === "phantom") {
          if (!wallet?.isPhantom) {
            scope.querySelector(".walletHelp").hidden = false;
            notice.textContent = "Phantom was not detected in this browser.";
            return;
          }
          wait("Check Phantom to connect and sign the message.");
          await verifyPhantom(wallet, visible);
          if (visible()) open("Signed in. Your local game is unchanged.");
        } else if (cmd === "google") {
          wait("Connecting to Google…");
          const [sdk, c] = await Promise.all([
            loadGoogle(),
            request("challenge", { provider: "google" }),
          ]);
          if (!visible()) return;
          sdk.initialize({
            client_id: googleClient,
            nonce: c.nonce,
            auto_select: false,
            callback: ({ credential }) =>
              attempt(async () => {
                wait("Verifying sign-in…");
                await verify({
                  provider: "google",
                  nonce: c.nonce,
                  credential,
                });
                if (visible()) open("Signed in. Your local game is unchanged.");
              }),
          });
          area.replaceChildren();
          sdk.renderButton(area, {
            theme: "outline",
            size: "large",
            shape: "pill",
            width: Math.min(360, scope.clientWidth - 4),
          });
          notice.textContent = "Choose your Google account.";
        } else if (cmd === "save" && saved)
          return confirm(
            "save",
            "Replace the cloud backup with the game on this device?",
          );
        else if (cmd === "restore")
          return confirm(
            "restore",
            "Load the cloud game and reload? You can undo this restore.",
          );
        else if (cmd === "clear")
          return confirm(
            "clear",
            "Delete the cloud backup? Your local game will stay here.",
          );
        else if (cmd === "undo")
          return confirm(
            "undo",
            "Go back to the local game from before your last restore?",
          );
        else if (cmd === "save" || cmd === "yes-save" || cmd === "yes-clear") {
          const removing = cmd === "yes-clear";
          wait(removing ? "Deleting backup…" : "Saving progress…");
          await request(removing ? "clear" : "save", {
            previous: saved,
            progress: removing ? undefined : progress(),
          });
          await restoreSession();
          if (visible())
            open(removing ? "Cloud backup deleted." : "Backup saved.");
        } else if (cmd === "yes-restore" || cmd === "yes-undo") {
          wait("Loading progress…");
          const local = cmd === "yes-undo";
          const remote = local ? null : await request("restore");
          if (!visible()) return;
          if (remote && remote.saved !== saved)
            throw Object.assign(Error("conflict"), { status: 409 });
          const result = local
            ? JSON.parse(localStorage.getItem("rsPreviousGame"))
            : remote.progress;
          if (!result?.bag || !Array.isArray(result.done))
            throw Error("progress");
          try {
            const before = snapshot();
            if (!local)
              localStorage.setItem(
                "rsPreviousGame",
                JSON.stringify(progress()),
              );
            localStorage.setItem(
              "odyssey",
              JSON.stringify({
                ...before,
                best: result.best,
                bag: result.bag,
                pilot: result.pilot,
                done: result.done,
                trail: result.trail,
              }),
            );
            if (local) localStorage.removeItem("rsPreviousGame");
          } catch {
            throw Error("local");
          }
          location.reload();
        }
      });
    };
  }
  return { open: () => open() };
}
