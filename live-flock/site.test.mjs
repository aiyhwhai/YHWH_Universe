// Per-environment settings (build list A3, A4): which game a deployment
// serves, which browser origins may call it, the Phantom sign-in text and the
// health check that releases and rollbacks read.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker/index.js";
import { siteOf, allowedOrigin } from "./worker/site.js";
import { memoryD1 } from "./testing/d1.mjs";

const staging = {
  GAME_URL: "https://fleecefall-staging.rocketsheep.workers.dev/",
  ALLOW_LOCALHOST: "on",
  ENVIRONMENT: "staging",
  RELEASE: "0123456789abcdef0123456789abcdef01234567",
};
const production = {
  GAME_URL: "https://aiyhwhai.github.io/YHWH_Universe/",
  ENVIRONMENT: "production",
};
const call = (env, origin, path = "/v1/account", body = { op: "options" }) =>
  worker.fetch(
    new Request("https://flock.test" + path, {
      method: "POST",
      headers: origin ? { Origin: origin, "Content-Type": "text/plain" } : {},
      body: JSON.stringify(body),
    }),
    { DB: memoryD1().DB, ...env },
  );

test("without settings a deployment keeps serving the original game", () => {
  const site = siteOf({});
  assert.equal(site.url, "https://aiyhwhai.github.io/HWYH/");
  assert.deepEqual(site.origins, ["https://aiyhwhai.github.io"]);
  assert(allowedOrigin(site, "https://aiyhwhai.github.io"));
  assert(!allowedOrigin(site, "http://localhost:8021"));
});

test("malformed settings fall back instead of opening the service", () => {
  const site = siteOf({
    GAME_URL: "javascript:alert(1)",
    GAME_ORIGINS: "*, https://ok.example, null, https://x.example/path",
    ALLOW_LOCALHOST: "yes",
  });
  assert.equal(site.url, "https://aiyhwhai.github.io/HWYH/");
  assert.deepEqual(site.origins, [
    "https://aiyhwhai.github.io",
    "https://ok.example",
  ]);
  assert(!allowedOrigin(site, "*"));
  assert(!allowedOrigin(site, "null"));
  assert(!allowedOrigin(site, null));
  assert(!allowedOrigin(site, "http://localhost:8021"));
});

test("each environment answers only its own game's origin", async () => {
  const ok = await call(staging, "https://fleecefall-staging.rocketsheep.workers.dev");
  assert.equal(ok.status, 200);
  assert.equal(
    ok.headers.get("Access-Control-Allow-Origin"),
    "https://fleecefall-staging.rocketsheep.workers.dev",
  );
  assert.equal(ok.headers.get("Vary"), "Origin");
  // Staging lets a developer's local copy in; production never does.
  const dev = await call(staging, "http://localhost:8021");
  assert.equal(dev.status, 200);
  assert.equal(dev.headers.get("Access-Control-Allow-Origin"), "http://localhost:8021");
  assert.equal((await call(staging, "http://localhost.evil.example")).status, 403);
  assert.equal((await call(staging, "https://aiyhwhai.github.io")).status, 403);
  assert.equal((await call(production, "http://localhost:8021")).status, 403);
  assert.equal(
    (await call(production, "https://fleecefall-staging.rocketsheep.workers.dev")).status,
    403,
  );
  const prod = await call(production, "https://aiyhwhai.github.io");
  assert.equal(prod.status, 200);
  assert.equal(prod.headers.get("Access-Control-Allow-Origin"), "https://aiyhwhai.github.io");
  assert.equal((await call(production, undefined)).status, 403);
});

test("the Phantom sign-in text names the environment's game", async () => {
  const key = "ab".repeat(32);
  const body = { op: "challenge", provider: "phantom", key };
  const s = await (await call(staging, "http://localhost:8021", "/v1/account", body)).json();
  assert(s.message.startsWith("fleecefall-staging.rocketsheep.workers.dev wants you to sign in"));
  assert(s.message.includes("\nURI: https://fleecefall-staging.rocketsheep.workers.dev/\n"));
  const p = await (await call(production, "https://aiyhwhai.github.io", "/v1/account", body)).json();
  assert(p.message.startsWith("aiyhwhai.github.io wants you to sign in"));
  assert(p.message.includes("\nURI: https://aiyhwhai.github.io/YHWH_Universe/\n"));
});

test("the health check names the release and reads no database", async () => {
  const r = await worker.fetch(new Request("https://flock.test/health"), staging);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), {
    ok: true,
    environment: "staging",
    release: staging.RELEASE,
  });
});

test("the service page links to the environment's game", async () => {
  const r = await worker.fetch(new Request("https://flock.test/"), production);
  assert.match(await r.text(), /href="https:\/\/aiyhwhai\.github\.io\/YHWH_Universe\/\?play"/);
});

test("only the environment's game may frame the swap page", async () => {
  const r = await worker.fetch(new Request("https://flock.test/exchange"), staging);
  assert.match(
    r.headers.get("Content-Security-Policy"),
    /frame-ancestors https:\/\/fleecefall-staging\.rocketsheep\.workers\.dev;/,
  );
});
