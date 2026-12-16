// D5 and the T32 audit: search by activity on the star map, and every result
// lands somewhere real (a hub pad, a classic place on the allowlist or a panel).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { activities, search } from "../fleecefall/src/finder.js";
import { games, districts, destinations } from "../fleecefall/src/data.js";
import { isClassicLink } from "../src/classic-links.js";
// The same module instance finder.js uses (imports carry a version stamp).
const stamp = /from "\.\/strings\.js(\?v=[0-9a-z]+)"/.exec(readFileSync("fleecefall/src/finder.js", "utf8"))[1];
const { setLanguage } = await import("../fleecefall/src/strings.js" + stamp);

test("every game is found by its own name, first, and flies to the district whose hub has its pad", () => {
  setLanguage("en");
  for (const [id, g] of Object.entries(games)) {
    const hit = search(g.name)[0];
    assert.equal(hit?.game, id, g.name);
    if (g.ground) assert.equal(hit.where, id, `${g.name}: its own star-map stop`);
    else assert.ok(districts[hit.where].games.includes(id), `${g.name}: its hub has a pad`);
  }
});

test("T32: every place in the index is a classic link on the allowlist, on a real star-map stop", () => {
  const list = activities();
  const main = readFileSync("fleecefall/src/main.js", "utf8");
  for (const a of list) {
    if (a.kind === "place") {
      assert.ok(isClassicLink(a.open), `${a.name}: ${a.open} is on the allowlist`);
      assert.ok(districts[a.where] || destinations[a.where], a.where);
    }
    if (a.kind === "panel") assert.ok(new RegExp(`\\b${a.act}: \\(|"${a.act}"`).test(main), `${a.name}: main.js has the action ${a.act}`);
  }
  // Every link a destination card shows is searchable, so nothing in the old navigation is lost.
  for (const d of Object.values(destinations)) for (const l of d.links) assert.ok(list.some((a) => a.open === l.open), l.label);
  assert.equal(new Set(list.map((a) => a.id)).size, list.length, "IDs are unique");
});

test("search by activity: plain words, typos of case and accents, and Portuguese", () => {
  setLanguage("en");
  assert.equal(search("tennis")[0].game, "cloud-court");
  assert.ok(search("RACING").some((a) => a.where === "speed"));
  assert.ok(search("snooker").some((a) => a.where === "moonpool"));
  assert.ok(search("cinema").some((a) => a.kind === "place"));
  assert.equal(search("outfits")[0].act, "shop");
  assert.deepEqual(search(""), []);
  assert.deepEqual(search("zzzz"), []);
  setLanguage("pt-PT");
  assert.ok(search("ténis").some((a) => a.game === "cloud-court"), "Portuguese keywords");
  assert.ok(search("tenis").some((a) => a.game === "cloud-court"), "accents optional");
  assert.ok(search("corridas").some((a) => a.where === "speed"));
  setLanguage("en");
});
