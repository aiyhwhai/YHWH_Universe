import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { allowed, gates, mint, quote, places } from "../src/rules.js";
test("portals, exits and stars are inside boundaries", () => {
  for (let [x, z] of gates) assert(allowed(x, z, 0, []));
  for (let i = 1; i <= 3; i++) {
    assert(allowed(0, 5.68, i, []));
    assert(allowed(-3, -3, i, []));
  }
});
test("player radius protects obstacles and world boundaries", () => {
  assert(!allowed(1.3, 0, 0, [[0, 0, 1]]));
  assert(!allowed(9, 9, 0, []));
  assert(!allowed(0, 6.6, 2, []));
  assert(allowed(0, 0, 2, [[1, 1, 0.6]]));
});
test("reject mismatched tokens, invalid quotes and empty pools", () => {
  const valid = {
    chainId: "solana",
    baseToken: { address: mint },
    priceUsd: "0.000002",
    liquidity: { usd: 9 },
  };
  assert.equal(
    quote([
      { ...valid, chainId: "ethereum" },
      { ...valid, baseToken: { address: "fake" } },
      { ...valid, priceUsd: "Infinity" },
      { ...valid, liquidity: { usd: 0 } },
      null,
    ]),
    null,
  );
  assert.equal(quote([{ ...valid, liquidity: { usd: 2 } }, valid]), valid);
  assert.equal(quote({}), null);
});
test("published files and portraits exist", () => {
  for (let name of [
    ...places.map((p) => "img/" + p.picture + ".webp"),
    "assets/ritual.mp4",
    "assets/sheep.mp4",
    "assets/display.woff2",
    "assets/text.woff2",
    "assets/three.module.min.js",
    "src/app.js",
    "src/game.js",
    "src/style.css",
  ])
    assert(statSync(name).size > 500);
  for (let name of ["index.html", "universe.html", "src/app.js"])
    assert(!/airdrop/i.test(readFileSync(name, "utf8")));
});

import { cast, isles, onPad } from "../src/rules.js";
test("each pilot has artwork and a unique key", () => {
  assert.equal(new Set(cast.map((c) => c[0])).size, 20);
  for (let [, name, file] of cast)
    assert(statSync("img/" + file).size > 500, name);
  for (let { style } of [...places, ...isles])
    assert(cast.some(([k]) => k === style));
});
test("bridges connect the plaza and islands without opening the edges", () => {
  for (let direction of [-1, 1]) {
    for (let x = 0; x <= 23; x += 0.05)
      assert(allowed(direction * x, 2, 0, []));
    assert(!allowed(direction * 15, 4, 0, []));
    assert(allowed(direction * 28, 2, 0, []));
    assert(!allowed(direction * 28, 5, 0, []));
  }
  assert(onPad(-23, 2));
  assert(!onPad(23, 2));
});
