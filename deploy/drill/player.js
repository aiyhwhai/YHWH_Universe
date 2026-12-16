// A scripted player for the rollback drill (deploy/drill.md). It runs inside
// a page on the staging site (Cloudflare Browser Rendering's addScriptTag),
// so its calls carry the staging origin like the game's. It signs in with a
// Phantom-style Ed25519 key and either seeds a cloud save or reads it back,
// then writes the result as JSON into <pre id="drill">.
//
//   window.DRILL = { mode: "seed" | "push" | "pull" | "smoke", server?, key?: pkcs8 hex,
//                    tufts?: n, base?: n, save? }
// "smoke" seeds, reads back, checks the Buy Wool desk is off and deletes the
// account again (used once against production, from the production page).
(async () => {
  const cfg = window.DRILL;
  const server = (cfg.server || "https://live-flock-staging.rocketsheep.workers.dev") + "/v1/account";
  const out = (v) => {
    const pre = document.createElement("pre");
    pre.id = "drill";
    pre.textContent = JSON.stringify(v);
    document.body.append(pre);
  };
  try {
    const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
    const unhex = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
    const call = async (body) => {
      const r = await fetch(server, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "text/plain" } });
      return { status: r.status, body: await r.json() };
    };
    let priv, pub;
    if (cfg.key) {
      priv = await crypto.subtle.importKey("pkcs8", unhex(cfg.key), "Ed25519", true, ["sign"]);
      const jwk = await crypto.subtle.exportKey("jwk", priv);
      pub = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x }, "Ed25519", true, ["verify"]);
    } else {
      const pair = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
      priv = pair.privateKey;
      pub = pair.publicKey;
    }
    const key = hex(await crypto.subtle.exportKey("raw", pub));
    const c = (await call({ op: "challenge", provider: "phantom", key })).body;
    const signature = hex(await crypto.subtle.sign("Ed25519", priv, new TextEncoder().encode(c.message)));
    const v = await call({ op: "verify", provider: "phantom", key, nonce: c.nonce, signature });
    const session = v.body.session;
    if (!session) return out({ error: "sign-in", detail: v });
    const as = (op, extra = {}) => call({ op, session, ...extra });
    if (cfg.mode === "seed" || cfg.mode === "smoke") await as("age", { birth: "1990-01" });
    const result = { pilot: v.body.pilot, key: cfg.key || hex(await crypto.subtle.exportKey("pkcs8", priv)) };
    if (cfg.mode === "seed" || cfg.mode === "push" || cfg.mode === "smoke") {
      const save = cfg.save;
      save.fleecefall = { ...(save.fleecefall || {}), tufts: cfg.tufts };
      save.rev = (save.rev || 0) + 1;
      result.push = await as("push", { save, base: cfg.base ?? 0 });
    }
    result.pull = await as("pull");
    result.desk = (await as("desk")).status;
    if (cfg.mode === "smoke") result.deleted = (await as("delete", { confirm: "delete my account" })).status;
    result.tufts = result.pull.body.save?.fleecefall?.tufts ?? null;
    result.version = result.pull.body.version ?? null;
    out(result);
  } catch (e) {
    out({ error: String(e?.message || e) });
  }
})();
