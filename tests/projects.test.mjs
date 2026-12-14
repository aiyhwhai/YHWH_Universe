import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readProject, teams } from "../src/projects.js";
import { slides, presentation } from "../src/pitch.js";
import { outpost, worlds, bodies } from "../src/space.js";
import { portGames } from "../src/galaxy.js";
test("VivaPath is a walkable project destination with a corresponding moon", () => {
  const i = worlds.findIndex((w) => w.type === "vivapath"),
    w = worlds[i];
  assert.equal(i, 10);
  assert.equal(portGames(i)[0].link, "viva");
  assert.ok(bodies[i]);
  for (const [x, z] of [
    [0, 5.8],
    [-3.68, 2.6],
    [0, -8.25],
    [9.6, -4],
  ])
    assert.equal(outpost(w.x + x, w.z + z), w);
});
test("All 27 presentation previews have readable text and local WebP assets", () => {
  const path = "presentations/vivapath/";
  const transcript = JSON.parse(readFileSync(path + "transcript.json", "utf8"));
  assert.equal(slides, 27);
  assert.equal(transcript.length, slides);
  for (let i = 0; i < slides; i++) {
    assert.ok(transcript[i].join("").trim());
    const bytes = readFileSync(
      path + "page-" + String(i + 1).padStart(2, "0") + ".webp",
    );
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
  }
});
test("The original PowerPoint reassembles exactly and rejects truncated downloads", async (t) => {
  const progress = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (name) => new Response(readFileSync(name)),
  );
  const deck = await presentation((n) => progress.push(n));
  assert.equal(deck.size, 15074001);
  assert.deepEqual(progress, [0.25, 0.5, 0.75, 1]);
  globalThis.fetch.mock.mockImplementation(
    async () => new Response("truncated"),
  );
  await assert.rejects(
    presentation(() => {}),
    /Incomplete/,
  );
});
test("VivaPath saves are bounded, including first and last volunteer assignments", () => {
  assert.equal(teams.length, 6);
  for (let i = 0; i < 12; i++) {
    const save = { slide: 26, offer: i };
    assert.deepEqual(readProject({ ...save, untrusted: "value" }), save);
  }
  for (const v of [
    undefined,
    null,
    {},
    { offer: "0", slide: 99 },
    { offer: -1, slide: NaN },
    { offer: 12, slide: -1 },
  ])
    assert.deepEqual(readProject(v), { offer: null, slide: 0 });
});
