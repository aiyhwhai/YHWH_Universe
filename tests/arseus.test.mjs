// Arseus-de-YHWH (docs/fleecefall/arseus.md): the god in the clouds, his
// decree log, and Fred's two rules for the agent behind him.
//
// 1. Only a signed-in Phantom wallet holding 1,000,000 $YHWH can use him.
// 2. He can never delete a previous version on GitHub.
//
// Merges today have dropped lines more than once, so these read the files the
// rules live in and fail if a rule goes missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { decrees, decreeFields, validDecree, currentDecree, saying, defaults } from "../fleecefall/src/arseus.js";
import { AUREUS_YHWH } from "../src/save/catalog.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("rule 1: the server gate needs a Phantom session, the same wallet and 1,000,000 $YHWH on every request", () => {
  assert.equal(AUREUS_YHWH, 1_000_000);
  const gate = read("live-flock/worker/gate.js");
  assert.match(gate, /total >= 1000000n \* 10n \*\* BigInt\(scale\)/, "the 1,000,000 $YHWH threshold");
  assert.match(gate, /const MINT = "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump"/, "the $YHWH mint");
  const accounts = read("live-flock/worker/accounts.js");
  const op = accounts.slice(accounts.indexOf('if (op === "aureus")'), accounts.indexOf('if (op === "who")'));
  assert.match(op, /profile\.provider !== "phantom"/, "only a Phantom (Solana) sign-in");
  assert.match(op, /!permitted\(body\.intent, body\.patch\)/, "only the allowlisted wishes");
  assert.match(op, /"wrong-wallet"/, "the wallet asking must be the one signed in");
  assert.match(op, /await balanceGate\(/, "the balance is read fresh for each request");
  assert.match(op, /error: "holding" \}, 402/, "too small a holding is refused");
});

test("rule 2: the agent has no way to reach GitHub, so it can't delete any version there", async () => {
  const gate = read("live-flock/worker/gate.js");
  assert.match(gate, /^\/\/ No signing keys, repository access or writable RPC methods in this service\./);
  const worker = readdirSync(new URL("../live-flock/worker/", import.meta.url)).filter((f) => f.endsWith(".js"));
  for (const f of worker) {
    const code = read("live-flock/worker/" + f);
    assert.doesNotMatch(code, /api\.github\.com|GITHUB_TOKEN|GH_TOKEN|x-access-token|git\/refs/i, f + " must not talk to GitHub");
  }
  // GAME_URL names the github.io page the game is served from; no token or repository secret.
  assert.doesNotMatch(read("live-flock/wrangler.toml"), /GITHUB_TOKEN|GH_TOKEN|api\.github\.com|github\.com\//i, "the worker is given no GitHub secret");
  for (const f of ["arseus.js", "main.js", "worlds.js"])
    assert.doesNotMatch(read("fleecefall/src/" + f), /api\.github\.com|GITHUB_TOKEN/, f + " must not talk to GitHub");
  // Anything outside the five wish fields, a delete or a git command among
  // them, is refused before any balance is read.
  const { permitted } = await import("../live-flock/worker/gate.js");
  assert.equal(permitted("delete", undefined), false);
  assert.equal(permitted("apply", { git: "delete" }), false);
  assert.equal(permitted("apply", { sky: "aurora", branch: "main" }), false);
  assert.equal(permitted("apply", { sky: "aurora" }), true);
});

test("every decree is valid, numbered in order and dated", () => {
  assert(decrees.length >= 1);
  decrees.forEach((d, i) => {
    assert(validDecree(d), "decree " + d.id + " is valid");
    assert.equal(d.id, i + 1, "decrees are numbered 1, 2, 3 ... in order");
    if (i) assert(d.date >= decrees[i - 1].date, "dates never go back");
  });
  assert(Object.isFrozen(decrees));
});

test("a decree outside the allowlist is ignored whole, and the latest valid one wins", () => {
  assert.equal(validDecree({ ...decrees[0], set: { halo: "gold", git: "delete" } }), false);
  assert.equal(validDecree({ ...decrees[0], set: { halo: "black" } }), false);
  assert.equal(validDecree({ ...decrees[0], says: { en: "hi‮" } }), false);
  assert.equal(validDecree({ ...decrees[0], says: { en: "x".repeat(281) } }), false);
  const list = [
    { id: 1, date: "2026-12-16", asked: "a", set: { halo: "rose" }, says: { en: "one" } },
    { id: 2, date: "2026-12-17", asked: "b", set: { halo: "black" }, says: { en: "bad" } },
    { id: 3, date: "2026-12-18", asked: "c", set: { aura: "starfall" }, says: { en: "three", "pt-PT": "três" } },
  ];
  const now = currentDecree(list);
  assert.equal(now.halo, "rose");
  assert.equal(now.aura, "starfall");
  assert.equal(now.clouds, defaults.clouds);
  assert.equal(saying(now.last, "pt-PT"), "três");
  assert.equal(saying(now.last, "fr"), "three");
  for (const [k, v] of Object.entries(defaults)) assert(decreeFields[k].includes(v));
});

test("the decree log is append-only against main: no earlier decree is changed or removed", (t) => {
  let before;
  try {
    const old = execFileSync("git", ["show", "origin/main:fleecefall/src/arseus.js"], { stdio: ["ignore", "pipe", "ignore"] }).toString();
    before = old.slice(old.indexOf("export const decrees"), old.indexOf("]);", old.indexOf("export const decrees")));
  } catch {
    return t.skip("main has no decree log yet, or this checkout has no origin/main");
  }
  const now = read("fleecefall/src/arseus.js");
  const after = now.slice(now.indexOf("export const decrees"), now.indexOf("]);", now.indexOf("export const decrees")));
  assert(after.startsWith(before), "the decrees already on main are kept exactly; add new ones at the end");
});
