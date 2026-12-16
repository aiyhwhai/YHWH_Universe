// Our own deployment (build list A3 to A5): which server each copy of the game
// uses, the cloud builder that turns a commit into the Worker bundle, and the
// staging copy of the site. deploy/README.md explains the pieces.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { environments, environmentFor } from "../src/environments.js";
import { bundle } from "../live-flock/scripts/bundle.mjs";
import { build } from "../deploy/builder/worker.js";
import { serve, sourcePath } from "../deploy/staging-game/worker.js";

const repo = new URL("..", import.meta.url);
const read = (path) => readFileSync(new URL(path, repo), "utf8");
const at = (hostname) => environmentFor({ hostname });

test("each copy of the game picks its server from its own address", () => {
  assert.equal(at("aiyhwhai.github.io"), environments.production);
  assert.equal(at("fleecefall-staging.rocketsheep.workers.dev"), environments.staging);
  // Cloudflare's per-version preview addresses of the staging copy.
  assert.equal(at("1a2b3c4d-fleecefall-staging.rocketsheep.workers.dev"), environments.staging);
  assert.equal(at("localhost"), environments.staging);
  assert.equal(at("127.0.0.1"), environments.staging);
  // Look-alikes and unknown hosts get production, which refuses their origin.
  assert.equal(at("fleecefall-staging.rocketsheep.workers.dev.evil.example"), environments.production);
  assert.equal(at("evilfleecefall-staging.rocketsheep.workers.dev"), environments.production);
  assert.equal(environmentFor(undefined), environments.production);
});

test("every server address is ours, uses HTTPS and ends in /v1", () => {
  for (const e of Object.values(environments)) {
    assert.match(e.endpoint, /^https:\/\/[a-z-]+\.rocketsheep\.workers\.dev\/v1$/);
    assert.match(e.site, /^https:\/\/[\w.-]+\/[\w/-]*$/);
  }
  assert.notEqual(environments.staging.endpoint, environments.production.endpoint);
});

test("the old chatgpt.site host is gone from the game", () => {
  const files = [
    "index.html",
    "fleecefall/index.html",
    ...readdirSync(new URL("src/", repo)).filter((f) => f.endsWith(".js")).map((f) => "src/" + f),
    ...readdirSync(new URL("fleecefall/src/", repo)).filter((f) => f.endsWith(".js")).map((f) => "fleecefall/src/" + f),
  ];
  for (const f of files) assert.doesNotMatch(read(f), /chatgpt\.site/, f);
});

test("the game and the server build the same Phantom sign-in text", () => {
  // src/session.js builds the text locally and refuses any other; the
  // Worker builds it from GAME_URL. Both must name the same address.
  const session = read("src/session.js");
  assert.match(session, /new URL\(environment\.site\)\.host \+\s*" wants you to sign in with your Solana account:"/);
  assert.match(session, /"URI: " \+ environment\.site/);
  const wrangler = read("live-flock/wrangler.toml");
  for (const [name, e] of Object.entries(environments)) {
    const block = wrangler.split(`[env.${name}`)[1];
    assert(block, name);
    assert(block.includes(`GAME_URL = "${e.site}"`), name);
  }
});

test("the cloud builder makes the same bundle as npm run build", async () => {
  const local = await bundle({ entry: "live-flock/worker/index.js", base: "live-flock", read });
  const asked = [];
  const result = await build(
    {
      id: "test",
      sha: "0".repeat(40),
      entry: "live-flock/worker/index.js",
      base: "live-flock",
      files: ["live-flock/drizzle/0000_flock.sql"],
    },
    async (url) => {
      asked.push(url);
      const path = url.split("/0000000000000000000000000000000000000000/")[1];
      return new Response(read(path));
    },
  );
  assert.equal(result.bundle, local.code);
  assert.deepEqual(result.modules, local.modules);
  assert.equal(result.files["live-flock/drizzle/0000_flock.sql"], read("live-flock/drizzle/0000_flock.sql"));
  assert(asked.every((u) => u.startsWith("https://raw.githubusercontent.com/aiyhwhai/YHWH_Universe/0000000000000000000000000000000000000000/")));
  // Each file is read once, and a build stays under the free plan's 50
  // subrequests per invocation.
  assert.equal(new Set(asked).size, asked.length);
  assert(asked.length < 50, asked.length);
});

test("the cloud builder refuses requests it cannot trust", async () => {
  const never = () => assert.fail("fetched");
  await assert.rejects(build({ id: "x", sha: "main" }, never), /sha/);
  await assert.rejects(build({ id: "../x", sha: "a".repeat(40) }, never), /id/);
  await assert.rejects(
    build({ id: "x", sha: "a".repeat(40), files: ["../secrets"] }, never),
    /path/,
  );
  await assert.rejects(
    build({ id: "x", sha: "a".repeat(40), files: ["a/b"] }, async () => new Response("", { status: 404 })),
    /HTTP 404/,
  );
});

const release = "c".repeat(40);
const fake = (files) => async (url) => {
  const path = url.slice(("https://raw.githubusercontent.com/aiyhwhai/YHWH_Universe/" + release).length);
  return path in files ? new Response(files[path]) : new Response("404: Not Found", { status: 404 });
};
const get = (path, env = { RELEASE: release }, files = {}, method = "GET") =>
  serve(new Request("https://fleecefall-staging.rocketsheep.workers.dev" + path, { method }), env, null, fake(files), null);

test("the staging copy serves the pinned commit like GitHub Pages", async () => {
  const files = {
    "/index.html": "<!doctype html><body><main>Game</main></body>",
    "/fleecefall/index.html": "<!doctype html><body>Fleecefall</body>",
    "/src/game.js": "export const x = 1;",
    "/assets/sheep.glb": "glTF",
  };
  const home = await get("/", undefined, files);
  assert.equal(home.headers.get("Content-Type"), "text/html; charset=utf-8");
  const html = await home.text();
  assert.match(html, /<main>Game<\/main><div role="note"[^>]*>Staging · release ccccccc/);
  assert.equal(home.headers.get("X-Release"), release);
  assert.equal(home.headers.get("Cache-Control"), "public, max-age=60");
  const js = await get("/src/game.js?v=abc", undefined, files);
  assert.equal(js.headers.get("Content-Type"), "text/javascript; charset=utf-8");
  assert.equal(js.headers.get("Cache-Control"), "public, max-age=86400, immutable");
  assert.equal(await js.text(), "export const x = 1;");
  assert.equal((await get("/assets/sheep.glb", undefined, files)).headers.get("Content-Type"), "model/gltf-binary");
  const folder = await get("/fleecefall?play", undefined, files);
  assert.equal(folder.status, 301);
  assert.equal(folder.headers.get("Location"), "https://fleecefall-staging.rocketsheep.workers.dev/fleecefall/?play");
  assert.equal((await get("/missing.js", undefined, files)).status, 404);
  const head = await get("/src/game.js", undefined, files, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.deepEqual(await (await get("/__release")).json(), { environment: "staging", release });
});

test("the staging copy hides the server, tests and dotfiles", async () => {
  for (const p of ["/live-flock/worker/index.js", "/deploy/README.md", "/tests/x.py", "/.github/workflows/verify.yml", "/.git/config", "/src/.env", "/a/%2e%2e/b", "/a/..%2fb", "/a%5cb"])
    assert.equal(sourcePath(p), null, p);
  assert.equal(sourcePath("/fleecefall/"), "/fleecefall/index.html");
  assert.equal(sourcePath("/%E0%A4%A"), null);
  assert.equal((await get("/live-flock/worker/index.js")).status, 404);
  assert.equal((await get("/", {})).status, 503);
  assert.equal((await get("/", { RELEASE: "main" })).status, 503);
  assert.equal((await get("/", undefined, {}, "POST")).status, 405);
});
