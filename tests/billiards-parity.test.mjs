import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The Live Flock worker settles online shots with the same rules the browser replays.
test("client and worker billiards rules are identical", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  assert.equal(
    read("../src/billiards.js"),
    read("../live-flock/worker/billiards.js"),
    "src/billiards.js and live-flock/worker/billiards.js must match",
  );
});
