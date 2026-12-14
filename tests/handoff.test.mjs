import test from "node:test";
import assert from "node:assert/strict";
import { initial, watchLink, list, firstTrack } from "../src/channel.js";

test("Handing off a Mix opens the current track at its local playback position", () => {
  const link = new URL(
    watchLink(initial(), { video: "5NV6Rdv1a3I", position: 87.97 }),
  );
  assert.equal(link.origin, "https://www.youtube.com");
  assert.equal(link.searchParams.get("v"), "5NV6Rdv1a3I");
  assert.equal(link.searchParams.get("list"), list);
  assert.equal(link.searchParams.get("t"), "87s");
});
test("The official player handoff accepts only video IDs and finite playback offsets", () => {
  const link = new URL(
    watchLink(
      { video: "https://invalid.example", position: Infinity },
      { video: "?test", position: -15 },
    ),
  );
  assert.equal(link.href, "https://www.youtube.com/watch?v=" + firstTrack);
  assert.equal(
    watchLink({ ...initial(), mix: false, position: 30 }),
    link.href + "&t=30s",
  );
});
