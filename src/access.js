import {
  account,
  onAccountChange,
  verifyPhantom,
  request,
} from "./session.js?v=7d6b0e6ef51c";
import { mint } from "./rules.js?v=102ef7895264";
import { audience } from "./audience.js?v=f143326cfa9e";
function connected(wallet) {
  if (wallet?.isPhantom && wallet.isConnected && wallet.publicKey)
    return Array.from(wallet.publicKey.toBytes(), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
}
// Some providers only resolve an individual SPL address. Never accept a balance
// from this search. Only the server can authorize addresses from this list.
async function findAccounts(owner) {
  const abort = new AbortController(),
    timeout = setTimeout(() => abort.abort(), 4800);
  try {
    const res = await fetch("https://api.mainnet-beta.solana.com", {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTokenAccountsByOwner",
        params: [
          owner,
          { mint },
          { encoding: "jsonParsed", commitment: "confirmed" },
        ],
      }),
      signal: abort.signal,
    });
    if (res.ok)
      return (await res.json()).result.value.map((v) => v.pubkey).slice(0, 40);
  } catch {
  } finally {
    clearTimeout(timeout);
  }
  return [];
}
const home = "https://aiyhwhai.github.io/HWYH/";
export function meetGuardian(options) {
  const { show, modal, article } = options;
  const wallet = window.phantom?.solana;
  let candidates,
    key,
    profile,
    root,
    dead = false,
    off;
  function active() {
    return !dead && modal.open && root?.isConnected;
  }
  function dispose() {
    dead = true;
    off?.();
    watch.disconnect();
    wallet?.removeListener?.("disconnect", lost);
    wallet?.removeListener?.("accountChanged", lost);
    modal.removeEventListener("close", dispose);
  }
  const watch = new MutationObserver(() => {
    if (!active()) dispose();
  });
  function lost() {
    if (active() && key)
      lock("Your wallet changed. Sign in again to continue.", true);
  }
  function lock(message, sign = false) {
    if (dead) return;
    key = null;
    candidates = undefined;
    off?.();
    off = null;
    const app =
      "https://phantom.app/ul/browse/" +
      encodeURIComponent(home + "?cloudspire&keeper") +
      "?ref=" +
      encodeURIComponent(home);
    show(
      "aureus",
      "Cloudspire",
      `<section class="petition gate">
 <div class="seer"><img src="img/aureus.gif" alt=""><div><small>CLOUDSPIRE</small><strong>Aureus</strong><span>Keeper of the skies</span></div></div>
 <div class="threshold">1,000,000 <span>$YHWH</span><small>Minimum balance · Solana mainnet</small></div>
 <div class="check" role="status"></div>
 <button id="verifyGate">Sign in with Phantom</button>
 ${!wallet?.isPhantom ? `<a href="${app}" target="_blank" rel="noopener noreferrer">Open in Phantom on mobile</a> <a href="https://phantom.com/download" target="_blank" rel="noopener noreferrer">Get Phantom</a>` : ""}
 <details><summary>How verification works</summary><p>Sign a login message. We send your public address to a Solana RPC provider to check the balance before each wish. No transfer or spending approval is needed.</p><code>${mint}</code></details>
 <button class="backCloud">Explore Cloudspire</button></section>`,
    );
    root = article.querySelector(".gate");
    root.querySelector(".check").textContent = message;
    root.querySelector(".backCloud").onclick = () => modal.close();
    const btn = root.querySelector("#verifyGate");
    if (!wallet?.isPhantom) btn.hidden = true;
    const needsLogin =
      sign || !connected(wallet) || account()?.provider !== "phantom";
    if (!needsLogin) btn.textContent = "Check balance again";
    btn.onclick = async () => {
      if (btn.disabled || !active()) return;
      btn.disabled = true;
      const original = root;
      root.querySelector(".check").textContent = needsLogin
        ? "Approve only the sign-in message in Phantom."
        : "Checking your balance…";
      try {
        if (needsLogin)
          await verifyPhantom(wallet, () => active() && root === original);
        if (active() && root === original) await open(btn);
      } catch {
        if (active() && root === original)
          lock(
            "Sign-in was cancelled or couldn’t be verified. No changes were made.",
            true,
          );
      }
    };
  }
  const valid = () =>
    active() &&
    key &&
    connected(wallet) === key &&
    profile === account() &&
    profile?.provider === "phantom";
  async function authorize(intent, patch) {
    if (!valid()) {
      lost();
      return false;
    }
    const current = root;
    try {
      const check = () => request("aureus", { intent, key, patch, candidates });
      let result;
      try {
        result = await check();
      } catch (err) {
        if (err.status !== 402 || candidates || !valid() || root !== current)
          throw err;
        const accounts = await findAccounts(wallet.publicKey.toString());
        if (!valid() || root !== current || !accounts.length) throw err;
        candidates = accounts;
        result = await check();
      }
      if (
        !valid() ||
        root !== current ||
        !result.allowed ||
        result.intent !== intent
      ) {
        if (root === current) lost();
        return false;
      }
      return true;
    } catch (e) {
      if (active() && root === current)
        lock(
          e.status === 402
            ? "We couldn’t confirm 1,000,000 $YHWH in this wallet. You can still explore every island and play the games."
            : e.status === 403 || e.status === 401
              ? "Sign in with the connected wallet to continue."
              : "Couldn’t verify a confirmed balance. Try again shortly.",
          [401, 403].includes(e.status),
        );
      return false;
    }
  }
  async function open(btn) {
    key = connected(wallet);
    profile = account();
    if (!key || profile?.provider !== "phantom")
      return lock("Connect your Solana wallet and sign in.", true);
    off = onAccountChange(lost);
    btn.disabled = true;
    root.querySelector(".check").textContent =
      "Checking your confirmed balance…";
    if ((await authorize("open")) && valid()) {
      audience({ ...options, authorize });
      root = article.querySelector(".petition");
    }
  }
  lock(
    wallet?.isPhantom
      ? "Connect a qualifying wallet to ask Aureus for a wish."
      : "Open the game in Phantom or use its browser extension to make a wish.",
  );
  watch.observe(article, { childList: true });
  modal.addEventListener("close", dispose, { once: true });
  wallet?.on?.("disconnect", lost);
  wallet?.on?.("accountChanged", lost);
  if (connected(wallet) && account()?.provider === "phantom")
    open(root.querySelector("#verifyGate"));
}
