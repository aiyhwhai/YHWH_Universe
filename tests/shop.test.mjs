// The island shop (F3, F4, F9, F10): one Wool catalogue for rocket parts,
// outfits, gear and the forge, shared with the server ledger.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freshSave, normalise, woolBalance } from "../src/save/schema.js";
import { item } from "../src/save/economy.js";
import { ownedItems, grantItem, itemsFromRows } from "../src/save/items.js";
import { buy, fit, blocked, catalogue, nextId } from "../src/save/shop.js";
import { rocketParts, outfits, gear, gearIds, gearSlots, gearUpgrade, MATERIAL_WOOL, AUREUS_YHWH } from "../src/save/catalog.js";
import { gear as classicGear } from "../src/progression.js";
import { mergeGarage } from "../fleecefall/src/rules.js";

const now = Date.UTC(2026, 11, 16, 12);
const fresh = (wool = 0) => {
  const s = freshSave({ now, random: () => 0.5 });
  s.wool.local = wool;
  return s;
};

test("every item the shop sells has an ID the ledger prices, inside the draft bands", () => {
  const all = catalogue();
  assert.ok(all.every(Boolean), "no item without a price");
  assert.equal(new Set(all.map((e) => e.id)).size, all.length, "IDs are unique");
  for (const e of all) {
    assert.ok(Number.isSafeInteger(e.price) && e.price > 0, e.id);
    assert.ok(e.price <= 500000, `${e.id} stays inside the landmark band`);
  }
  // F7, agreed by Fred: showpieces cost double the first draft.
  for (const [id, wool] of [["rocket/hull/golden", 240000], ["rocket/wings/halo-ring", 180000], ["rocket/engine/nova", 120000], ["outfit/helmet/crown", 150000], ["piece/observatory/1", 500000]]) {
    assert.equal(item(id)?.price, wool, id);
  }
  // Free starter parts and the three old trails are fitted, never sold.
  for (const slot of ["hull", "wings", "engine"]) assert.equal(item(`rocket/${slot}/starter`), null);
  for (const t of ["strawberry", "mint", "sunshine"]) assert.equal(item(`rocket/trail/${t}`), null);
  assert.equal(AUREUS_YHWH, 1_000_000, "Aureus keeps its 1M $YHWH holding check (Fred, 16 December)");
});

test("gear keeps the classic store's order and prices: credits at 1,000 Wool, recipes at the material rate", () => {
  assert.equal(gearIds.length, classicGear.length);
  classicGear.forEach((g, i) => {
    const [slot, how, price] = gear[gearIds[i]];
    assert.equal(slot, g.slot.toLowerCase(), g.name);
    assert.ok(gearSlots.includes(slot));
    if (g.cost) assert.deepEqual([how, price], ["store", g.cost * 1000], g.name);
    else assert.deepEqual([how, price], ["forge", (g.recipe[0] + g.recipe[1]) * MATERIAL_WOOL], g.name);
  });
  // Upgrades cost what the classic workshop did: rank r took r wool and r - 1 ore.
  assert.equal(gearUpgrade(2), 3 * MATERIAL_WOOL);
  assert.equal(gearUpgrade(3), 5 * MATERIAL_WOOL);
});

test("a guest buys with local Wool, rank by rank, and new gear goes straight on", () => {
  const s = fresh(100000);
  assert.deepEqual(buy(s, "gear/halo-shield/2"), { ok: false, why: "rank" });
  assert.equal(buy(s, "gear/halo-shield/1").ok, true);
  assert.equal(s.kit.worn.shield, "halo-shield");
  assert.equal(buy(s, "gear/halo-shield/2").spent, gearUpgrade(2));
  assert.equal(s.kit.gear["halo-shield"], 2);
  assert.equal(nextId(s, "gear/halo-shield"), "gear/halo-shield/3");
  assert.deepEqual(buy(s, "gear/halo-shield/2"), { ok: false, why: "owned" });
  assert.equal(buy(s, "rocket/wings/fins").ok, true);
  assert.deepEqual(buy(s, "rocket/wings/fins"), { ok: false, why: "owned" });
  assert.equal(woolBalance(s), 100000 - gear["halo-shield"][2] - gearUpgrade(2) - rocketParts.wings.fins);
  const r = buy(s, "rocket/hull/golden");
  assert.equal(r.why, "wool");
  assert.equal(r.need, rocketParts.hull.golden - woolBalance(s));
  assert.equal(blocked(s, "part/ram/0/1"), "vehicle");
  assert.equal(blocked(s, "nope/1"), "unknown");
});

test("signed in, nothing is spent locally: the ledger gets the item ID", () => {
  const s = fresh(100000);
  s.wool.server = { balance: 500000, revision: 3, at: now };
  const r = buy(s, "outfit/helmet/crown");
  assert.deepEqual(r, { ok: false, why: "ledger", item: "outfit/helmet/crown", price: outfits.helmet.crown });
  assert.equal(s.wool.local, 100000);
  assert.deepEqual(s.pilot.wardrobe, []);
});

test("fitting: starter and free parts always, bought ones once owned, one gear item per slot", () => {
  const s = fresh(1e6);
  assert.equal(fit(s, "rocket", "hull", "chrome"), false, "not owned yet");
  assert.equal(fit(s, "rocket", "trail", "mint"), true, "free trail");
  buy(s, "rocket/hull/chrome");
  assert.equal(fit(s, "rocket", "hull", "chrome"), true);
  assert.equal(fit(s, "rocket", "hull", null), true, "back to the starter");
  assert.equal(s.rocket.fitted.hull, "starter");
  buy(s, "outfit/face/visor");
  assert.equal(fit(s, "outfit", "face", "visor"), true);
  assert.equal(fit(s, "outfit", "helmet", "visor"), false, "wrong slot");
  assert.equal(fit(s, "outfit", "face", null), true);
  buy(s, "gear/comet-runners/1");
  buy(s, "gear/stardust-skates/1");
  assert.equal(s.kit.worn.boots, "stardust-skates", "the newest replaces the slot");
  assert.equal(fit(s, "gear", "boots", "comet-runners"), true);
  assert.equal(fit(s, "gear", "tool", "comet-runners"), false);
  assert.equal(fit(s, "gear", "boots", null), true);
  // Everything survives a save round trip.
  buy(s, "outfit/suit/cape");
  fit(s, "outfit", "suit", "cape");
  fit(s, "gear", "boots", "comet-runners");
  const back = normalise(JSON.parse(JSON.stringify(s)), { now });
  assert.equal(back.pilot.outfit.suit, "cape");
  assert.deepEqual(back.kit, s.kit);
  assert.deepEqual(back.rocket, s.rocket);
});

test("the save cleans gear: unknown items, bad ranks and unowned or misplaced worn items go", () => {
  const s = normalise({
    schema: 2,
    kit: {
      gear: { "halo-shield": 2, nope: 1, "comet-runners": 9, constructor: 1, "rally-racket": 3 },
      worn: { shield: "halo-shield", boots: "comet-runners", suit: "rally-racket", tool: "rally-racket" },
    },
  });
  assert.deepEqual(s.kit, { gear: { "halo-shield": 2, "rally-racket": 3 }, worn: { shield: "halo-shield", tool: "rally-racket" } });
});

test("owned items go to the ledger and come back: carry-over and the cloud copy agree", () => {
  const s = fresh(1e6);
  for (const id of ["rocket/engine/ion", "outfit/wool/galaxy", "gear/meteor-racket/1", "gear/meteor-racket/2"]) assert.equal(buy(s, id).ok, true, id);
  const ids = ownedItems(s);
  for (const id of ["rocket/engine/ion", "outfit/wool/galaxy", "gear/meteor-racket/2"]) assert.ok(ids.includes(id), id);
  const empty = fresh();
  for (const id of ids) grantItem(empty, id);
  assert.deepEqual(empty.kit.gear, { "meteor-racket": 2 });
  assert.deepEqual(empty.rocket.owned, ["engine/ion"]);
  assert.deepEqual(empty.pilot.wardrobe, ["wool/galaxy"]);
  assert.equal(grantItem(empty, "gear/meteor-racket/1"), false, "never lowers a rank");
  assert.deepEqual(itemsFromRows([{ item: "gear/meteor-racket", count: 2 }, { item: "rocket/engine/ion", count: 1 }]), ["gear/meteor-racket/2", "rocket/engine/ion"]);
});

test("the garage merges with the classic one instead of replacing it", () => {
  const mine = fresh().garage;
  mine.vehicles.ram = { ...mine.vehicles.merino, rank: [0, 2, 0, 0, 0, 0] };
  const classic = fresh().garage;
  classic.vehicles.merino = { ...classic.vehicles.merino, paint: "#ff0000", rank: [1, 0, 0, 0, 0, 0] };
  mergeGarage(mine, classic);
  assert.ok(mine.vehicles.ram, "a vehicle bought with Wool stays");
  assert.equal(mine.vehicles.merino.paint, "#ff0000", "the classic build comes across");
  assert.deepEqual(mine.vehicles.merino.rank, [1, 0, 0, 0, 0, 0]);
});

test("the shop loads on first use, and every action main.js forwards exists", () => {
  const main = readFileSync("fleecefall/src/main.js", "utf8");
  const listed = JSON.parse(/const shopActions = (\[[^\]]*\]);/.exec(main)[1]);
  const src = readFileSync("fleecefall/src/shop.js", "utf8");
  for (const a of listed) assert.match(src, new RegExp(`"${a}"|\\b${a}:`), a);
  assert.doesNotMatch(main, /from "\.\/shop\.js/, "shop.js is not a static import");
});

test("the classic garage spends the island's Wool, never credits, and both garages share what they own", async () => {
  const { woolWallet, pullGarage, vehicleItem, partItem, priceOf } = await import("../src/garage-wool.js");
  const { fleet, buy: buyCar, upgradePart, partCost, wool, buildSpec } = await import("../src/paddock.js");
  const { inventory } = await import("../src/progression.js");
  // Every classic price is the ledger's price.
  fleet.forEach((v, id) => {
    if (v.cost) assert.equal(priceOf(vehicleItem(id)), wool(v.cost), v.key);
    const spec = buildSpec(id);
    for (let k = 0; k < 6; k++) assert.equal(priceOf(partItem(id, spec, k)), wool(partCost(spec, k)), `${v.key} part ${k}`);
  });
  const store = new Map([["odyssey", JSON.stringify({ bag: { credits: 180 } })]]);
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const wallet = woolWallet(storage, () => now);
  assert.equal(wallet.balance(), 180000, "the old credits, converted once");
  const bag = inventory({ credits: 180 });
  const id = fleet.findIndex((v) => v.key === "manta");
  assert.equal(buyCar(bag, id, () => wallet.pay(vehicleItem(id)).ok), true);
  assert.equal(upgradePart(bag, id, 0, () => wallet.pay(partItem(id, bag.garage.cars.manta, 0)).ok), true);
  assert.equal(bag.credits, 180, "credits untouched");
  assert.equal(wallet.balance(), 180000 - 65000 - 9000);
  const v2 = JSON.parse(store.get("fleecefall.save"));
  assert.ok(v2.garage.vehicles.manta && v2.garage.vehicles.manta.rank[0] === 1);
  // Not enough Wool: nothing is bought and nothing is spent.
  const big = fleet.findIndex((v) => v.key === "halo");
  const before = wallet.balance();
  assert.equal(buyCar(bag, big, () => wallet.pay(vehicleItem(big)).ok), false);
  assert.equal(wallet.balance(), before);
  // Signed in: the ledger sells it, so the classic garage spends nothing.
  v2.wool.server = { balance: 1e6, revision: 2, at: now };
  store.set("fleecefall.save", JSON.stringify(v2));
  assert.equal(wallet.pay(vehicleItem(big)).why, "ledger");
  // A car bought on the island comes into the classic garage.
  v2.garage.vehicles.puff = { ...v2.garage.vehicles.merino, rank: [0, 0, 2, 0, 0, 0] };
  const fresh2 = inventory({ credits: 0 });
  assert.equal(pullGarage(fresh2, v2), true);
  assert.equal(fresh2.garage.cars.puff.rank[2], 2);
  assert.equal(fresh2.garage.cars.manta.rank[0], 1);
  assert.equal(pullGarage(fresh2, v2), false, "a second pull changes nothing");
});

test("keeping everything from both games keeps gear from both, at the higher rank", async () => {
  const { mergeSaves } = await import("../src/save/merge.js");
  const a = fresh(1e6), b = fresh(1e6);
  buy(a, "gear/halo-shield/1");
  buy(b, "gear/halo-shield/1");
  buy(b, "gear/halo-shield/2");
  buy(a, "gear/comet-runners/1");
  const m = mergeSaves(a, b, { now });
  assert.deepEqual(m.kit.gear, { "halo-shield": 2, "comet-runners": 1 });
});
