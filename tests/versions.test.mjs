// Keep the no-build Pages site cache-safe. Run with --write after editing the
// source. A changed leaf also changes the URL of each module that imports it.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
const fingerprints = new Map();
const modified = [];
function fingerprint(file) {
  if (fingerprints.has(file)) return fingerprints.get(file);
  const code = readFileSync(file, file.endsWith(".glb") ? null : "utf8");
  const next = file.startsWith("assets/")
    ? code
    : code.replace(
        /(["'])([.\w/-]+\.(?:js|css|glb))(?:\?v=[\da-f]+)?\1/g,
        (_, quote, relative) =>
          quote +
          relative +
          "?v=" +
          fingerprint(join(dirname(file), relative)) +
          quote,
      );
  if (code !== next) {
    modified.push(file);
    if (process.argv.includes("--write")) writeFileSync(file, next);
  }
  const hash = createHash("sha256").update(next).digest("hex").slice(0, 12);
  fingerprints.set(file, hash);
  return hash;
}
test("Pages loads matching versions of scripts, styles and nested imports", () => {
  fingerprint("index.html");
  fingerprint("fleecefall/index.html");
  assert(fingerprints.has("src/game.js"));
  assert(fingerprints.has("fleecefall/src/main.js"));
  if (!process.argv.includes("--write"))
    assert.deepEqual(
      modified,
      [],
      "Run node tests/versions.test.mjs --write to refresh " +
        modified.join(", "),
    );
});
