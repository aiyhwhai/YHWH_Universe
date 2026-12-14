import { test } from "node:test";
import assert from "node:assert/strict";
import { mint } from "../src/rules.js";
import { readMarket } from "../src/market.js";

test("WallSheep recovers on an alternate response shape while checking the mint and liquidity", async (t) => {
  const pool = {
    baseToken: { address: mint },
    chainId: "solana",
    priceUsd: "0.00331",
    liquidity: { usd: 180 },
    pairAddress: "selected",
    dexId: "dex",
  };
  const wrong = {
    ...pool,
    baseToken: { address: "another" },
    liquidity: { usd: 9000 },
  };
  const get = t.mock.method(globalThis, "fetch", async (url) => {
    assert.ok(url.endsWith(mint));
    if (url.includes("token-pairs")) throw Error("timeout");
    return Response.json({ pairs: [wrong, pool] });
  });
  const q = await readMarket(true);
  assert.equal(q.address, "selected");
  assert.equal(get.mock.calls.length, 2);
  assert.equal(await readMarket(), q);
  assert.equal(get.mock.calls.length, 2);
  get.mock.mockImplementation(async () =>
    Response.json({ pairs: [wrong, { ...pool, liquidity: null }] }),
  );
  assert.equal(await readMarket(true), null);
});
