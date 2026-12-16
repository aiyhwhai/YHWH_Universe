// Server Wool ledger (B4), server-checked rewards (B5) and carry-over (B7).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { server } from "./testing/pilot.mjs";
import { item, payouts, ceilings, dayOf, weekOf } from "../src/save/economy.js";
import {
  goalsOfDay,
  goalOfWeek,
  dailyGoals,
  weeklyGoals,
} from "../src/save/goals.js";
import { WOOL_PER_CREDIT } from "../src/save/migrate.js";
import { islandPieces, rocketParts, outfits, gear, gearUpgrade } from "../src/save/catalog.js";
import { fleet, parts } from "../src/paddock.js";

const id = (n) => "op-" + String(n).padStart(8, "0");
let next = 0;
const fresh = () => id(++next);
const DAY = 864e5;
const NOON = Date.UTC(2026, 11, 16, 12);

// Every pilot's ledger must be an unbroken chain whose last row is the balance.
function audit(sql) {
  const accounts = sql.prepare("SELECT * FROM wool_accounts").all();
  for (const a of accounts) {
    const rows = sql
      .prepare("SELECT * FROM wool_ledger WHERE pilot=? ORDER BY seq")
      .all(a.pilot);
    let balance = 0,
      bought = 0;
    rows.forEach((r, i) => {
      assert.equal(r.seq, i + 1, "sequence has no gaps");
      balance += r.amount;
      bought += r.bought;
      assert.equal(r.balance, balance, "each row carries the running balance");
      assert(balance >= 0 && bought >= 0 && bought <= balance);
    });
    assert.equal(a.balance, balance);
    assert.equal(a.bought, bought);
    assert.equal(a.revision, rows.length);
  }
  return accounts.length;
}

async function funded(s, wool) {
  const p = await s.signIn();
  if (wool) {
    const r = await p.as("carry", {
      save: "s-" + "a".repeat(16),
      rev: next++,
      wool,
      items: [],
    });
    assert.equal(r.body.carried, wool);
  }
  return p;
}

test("a new pilot reads an empty balance and a ledger history", async () => {
  const s = server();
  const p = await s.signIn();
  const { body } = await p.as("wool");
  assert.deepEqual(
    { balance: body.balance, revision: body.revision, items: body.items },
    { balance: 0, revision: 0, items: [] },
  );
  assert.equal(body.carryLimit, ceilings.carried);
  assert.deepEqual((await p.as("history")).body, { rows: [], more: false });
  assert.equal(
    (await s.send({ op: "wool", session: "f".repeat(64) })).status,
    401,
  );
});

test("prices come from the server and match today's garage at 1,000 Wool per credit", () => {
  for (const v of fleet) {
    const entry = item("vehicle/" + v.key);
    if (v.cost === 0) assert.equal(entry, null, "free vehicles are not sold");
    else assert.equal(entry.price, v.cost * WOOL_PER_CREDIT);
  }
  parts.forEach((p, slot) =>
    [1, 2, 4].forEach((m, r) =>
      assert.equal(
        item(`part/puff/${slot}/${r + 1}`).price,
        p[3] * m * WOOL_PER_CREDIT,
      ),
    ),
  );
  const full = parts.reduce((a, p) => a + p[3] * 7 * WOOL_PER_CREDIT, 0);
  assert.equal(
    full,
    336000,
    "a full six-part build costs what the economy draft says",
  );
  for (const bad of [
    "vehicle/nope",
    "part/puff/6/1",
    "part/puff/0/4",
    "piece/arch",
    "vehicle/puff/x",
    7,
  ])
    assert.equal(item(bad), null);
});

test("spending checks the revision, the balance and ownership, and charges once", async () => {
  const s = server();
  const p = await funded(s, 100000);
  const head = (await p.as("wool")).body;
  assert.equal(head.revision, 1);

  const stale = await p.as("spend", {
    id: fresh(),
    item: "vehicle/puff",
    revision: 0,
  });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.error, "stale");
  assert.equal(
    stale.body.revision,
    1,
    "a refusal tells the device the current revision",
  );

  const buy = { id: fresh(), item: "vehicle/puff", revision: 1 };
  const ok = await p.as("spend", buy);
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body, {
    spent: 30000,
    item: "vehicle/puff",
    owned: 1,
    balance: 70000,
    revision: 2,
  });

  // The same request again returns the first answer and changes nothing.
  const again = await p.as("spend", buy);
  assert.equal(again.body.balance, 70000);
  assert.equal(again.body.repeated, true);
  assert.equal((await p.as("wool")).body.balance, 70000);

  const twice = await p.as("spend", {
    id: fresh(),
    item: "vehicle/puff",
    revision: 2,
  });
  assert.equal(twice.body.error, "owned");
  const poor = await p.as("spend", {
    id: fresh(),
    item: "vehicle/crown",
    revision: 2,
  });
  assert.equal(poor.status, 402);
  assert.equal(poor.body.error, "funds");

  for (const bad of [
    { item: "vehicle/puff", revision: 2 },
    { id: "UPPER-CASE-ID", item: "vehicle/ram", revision: 2 },
    { id: fresh(), item: "vehicle/merino", revision: 2 },
    { id: fresh(), item: "vehicle/ram", revision: -1 },
  ])
    assert.equal((await p.as("spend", bad)).status, 400);
  // A price in the request is ignored; the server's table decides.
  const priced = await p.as("spend", {
    id: fresh(),
    item: "part/puff/0/1",
    revision: 2,
    price: 1,
  });
  assert.equal(priced.body.spent, 9000);
  audit(s.sql);
});

test("vehicle parts are bought rank by rank, only for owned vehicles", async () => {
  const s = server();
  const p = await funded(s, 200000);
  let rev = 1;
  const buy = async (it) => {
    const r = await p.as("spend", { id: fresh(), item: it, revision: rev });
    if (r.status === 200) rev = r.body.revision;
    return r;
  };
  assert.equal((await buy("part/ram/0/1")).body.error, "vehicle");
  assert.equal((await buy("part/merino/1/2")).body.error, "rank");
  assert.equal(
    (await buy("part/merino/1/1")).body.spent,
    10000,
    "free cars take parts",
  );
  assert.equal((await buy("part/merino/1/2")).body.spent, 20000);
  assert.equal((await buy("part/merino/1/2")).body.error, "owned");
  assert.equal((await buy("part/merino/1/3")).body.spent, 40000);
  const owned = (await p.as("wool")).body.items;
  assert.deepEqual(owned, [
    { item: "part/merino/1", count: 3, source: "bought" },
  ]);
  assert.equal((await p.as("wool")).body.balance, 130000);
  audit(s.sql);
});

test("island pieces are bought one copy at a time at the catalogue price", async () => {
  const s = server();
  const p = await funded(s, 20000);
  let rev = 1;
  const buy = async (it) => {
    const r = await p.as("spend", { id: fresh(), item: it, revision: rev });
    if (r.status === 200) rev = r.body.revision;
    return r;
  };
  assert.equal((await buy("piece/puff-bush/2")).body.error, "count");
  assert.equal((await buy("piece/puff-bush/1")).body.spent, islandPieces["puff-bush"]);
  assert.equal((await buy("piece/puff-bush/1")).body.error, "owned");
  assert.equal((await buy("piece/puff-bush/2")).body.spent, islandPieces["puff-bush"]);
  assert.equal((await buy("piece/observatory/1")).body.error, "funds");
  for (const bad of ["piece/nope/1", "piece/puff-bush/0", "piece/puff-bush/100", "piece/puff-bush"])
    assert.equal(item(bad), null, bad);
  const owned = (await p.as("wool")).body.items;
  assert.deepEqual(owned, [{ item: "piece/puff-bush", count: 2, source: "bought" }]);
  assert.equal((await p.as("wool")).body.balance, 20000 - 2 * islandPieces["puff-bush"]);
  audit(s.sql);
});

test("rocket parts, outfits and gear ranks are sold for Wool at the catalogue price (F4, F9, F10)", async () => {
  const s = server();
  const p = await funded(s, 200000);
  let rev = 1;
  const buy = async (it) => {
    const r = await p.as("spend", { id: fresh(), item: it, revision: rev });
    if (r.status === 200) rev = r.body.revision;
    return r;
  };
  assert.equal((await buy("rocket/hull/chrome")).body.spent, rocketParts.hull.chrome);
  assert.equal((await buy("rocket/hull/chrome")).body.error, "owned");
  assert.equal((await buy("outfit/helmet/cap")).body.spent, outfits.helmet.cap);
  assert.equal((await buy("gear/halo-shield/2")).body.error, "rank");
  assert.equal((await buy("gear/halo-shield/1")).body.spent, gear["halo-shield"][2]);
  assert.equal((await buy("gear/halo-shield/2")).body.spent, gearUpgrade(2));
  assert.equal((await buy("gear/halo-shield/2")).body.error, "owned");
  for (const bad of ["rocket/hull/starter", "rocket/trail/mint", "outfit/helmet/nope", "gear/halo-shield/4", "gear/constructor/1", "rocket/constructor/name"])
    assert.equal(item(bad), null, bad);
  const owned = (await p.as("wool")).body.items.map((r) => r.item + ":" + r.count).sort();
  assert.deepEqual(owned, ["gear/halo-shield:2", "outfit/helmet/cap:1", "rocket/hull/chrome:1"]);
  const spent = rocketParts.hull.chrome + outfits.helmet.cap + gear["halo-shield"][2] + gearUpgrade(2);
  assert.equal((await p.as("wool")).body.balance, 200000 - spent);
  // A guest's gear comes over with its ranks, valued rank by rank.
  const q = await s.signIn();
  const r = await q.as("carry", { save: "s-" + "b".repeat(16), rev: 1, wool: 0, items: ["gear/meteor-racket/3", "rocket/trail/aurora"] });
  assert.deepEqual(r.body.items, ["gear/meteor-racket/3", "rocket/trail/aurora"]);
  assert.equal(r.body.value, gear["meteor-racket"][2] + gearUpgrade(2) + gearUpgrade(3) + rocketParts.trail.aurora);
  audit(s.sql);
});

test("two devices spending the same Wool at once: exactly one wins", async () => {
  const s = server();
  const p = await funded(s, 60000);
  // Hold the database so every request reads the same snapshot first.
  const release = s.pause();
  const racing = Promise.all([
    p.as("spend", { id: fresh(), item: "vehicle/puff", revision: 1 }),
    p.as("spend", { id: fresh(), item: "vehicle/dart", revision: 1 }),
    p.as("spend", { id: fresh(), item: "part/merino/0/1", revision: 1 }),
  ]);
  release();
  const outcomes = await racing;
  assert.deepEqual(outcomes.map((o) => o.status).sort(), [200, 409, 409]);
  const { body } = await p.as("wool");
  const won = outcomes.find((o) => o.status === 200).body;
  assert.equal(body.balance, 60000 - won.spent);
  assert.equal(body.revision, 2);
  audit(s.sql);
});

test("a storm of spends from many tabs never overdraws or forks the ledger", async () => {
  const s = server();
  const p = await funded(s, 100000);
  // Every tab keeps buying whatever it can with the revision it last saw.
  const shop = [
    "part/merino/0/1",
    "part/merino/1/1",
    "part/merino/2/1",
    "part/merino/3/1",
    "part/skip/0/1",
    "part/skip/1/1",
    "part/skip/2/1",
    "part/skip/3/1",
    "part/skip/4/1",
    "part/skip/5/1",
  ];
  let wins = 0;
  async function tab(t) {
    let rev = 1;
    for (let i = 0; i < 12; i++) {
      const it = shop[(t + i) % shop.length];
      const r = await p.as("spend", { id: fresh(), item: it, revision: rev });
      if (r.status === 200) wins++;
      if (r.body.revision !== undefined) rev = r.body.revision;
    }
  }
  await Promise.all([0, 1, 2, 3, 4, 5].map(tab));
  const { body } = await p.as("wool");
  const spent = s.sql
    .prepare("SELECT -SUM(amount) AS n FROM wool_ledger WHERE source='spent'")
    .get().n;
  assert.equal(body.balance, 100000 - spent);
  assert(body.balance >= 0);
  assert.equal(
    body.items.length,
    wins,
    "one item per successful spend, none charged twice",
  );
  assert.equal(new Set(body.items.map((i) => i.item)).size, wins);
  audit(s.sql);
});

test("the database refuses a forked, overdrawn or rewritten ledger on its own", async () => {
  const s = server();
  const p = await funded(s, 5000);
  const insert = (seq, amount, balance) =>
    s.sql
      .prepare(
        "INSERT INTO wool_ledger(pilot,seq,source,amount,balance,ref,op,at) VALUES(?,?,?,?,?,?,?,0)",
      )
      .run(
        p.pilot,
        seq,
        amount < 0 ? "spent" : "earned",
        amount,
        balance,
        "x",
        fresh(),
      );
  assert.throws(() => insert(1, 10, 5010), /wool-chain/, "a second row 1");
  assert.throws(() => insert(3, 10, 5010), /wool-chain/, "a gap");
  assert.throws(
    () => insert(2, 10, 9999),
    /wool-chain/,
    "a wrong running balance",
  );
  assert.throws(
    () => insert(2, -6000, -1000),
    /wool-chain|CHECK/,
    "an overdraft",
  );
  assert.throws(
    () => s.sql.prepare("UPDATE wool_ledger SET amount=1").run(),
    /append-only/,
  );
  assert.throws(
    () =>
      s.sql
        .prepare(
          "INSERT INTO wool_ledger(pilot,seq,source,amount,balance,ref,op,at) VALUES(?,2,'spent',5,5005,'x','y',0)",
        )
        .run(p.pilot),
    /CHECK/,
    "a spend must be negative",
  );
  audit(s.sql);
});

test("earned and carried Wool is spent before bought Wool", async () => {
  const s = server();
  const p = await funded(s, 20000);
  // H5 will credit bought Wool after an on-chain check. Simulate its row here.
  s.sql
    .prepare(
      "INSERT INTO wool_ledger(pilot,seq,source,amount,bought,balance,ref,op,at) VALUES(?,2,'bought',50000,50000,70000,'tx','buy-1',0)",
    )
    .run(p.pilot);
  const a = await p.as("spend", {
    id: fresh(),
    item: "vehicle/puff",
    revision: 2,
  });
  assert.equal(a.body.balance, 40000);
  const acct = () =>
    s.sql
      .prepare("SELECT balance,bought FROM wool_accounts WHERE pilot=?")
      .get(p.pilot);
  assert.deepEqual(
    { ...acct() },
    { balance: 40000, bought: 40000 },
    "20,000 earned went first",
  );
  audit(s.sql);
});

test("finishes pay from the server's table, with first-medal bonuses once per game and tier", async () => {
  const s = server();
  s.at(NOON);
  const p = await s.signIn();
  const claim = async (...claims) => (await p.as("claim", { claims })).body;
  const fin = (ref, result, cid = fresh()) => ({
    id: cid,
    kind: "finish",
    ref,
    result,
  });

  let r = await claim(fin("ring-rally/gate-1", { tier: 1, time: 95000 }));
  assert.deepEqual(r.results[0], {
    id: r.results[0].id,
    status: "paid",
    wool: payouts.short[1],
    bonus: payouts.firstMedal[1],
    medal: { medal: "ring-rally/gate-1", tier: 1, time: 95000, score: null },
    run: 1,
  });
  assert.equal(r.balance, 1500 + 5000);

  // Gold in another event of the same game pays the silver and gold bonuses.
  r = await claim(fin("ring-rally/gate-2", { tier: 3, time: 80000 }));
  assert.equal(r.results[0].wool, 4000);
  assert.equal(r.results[0].bonus, 10000 + 20000);
  // Flagships pay more, and their bonuses are separate per game.
  r = await claim(
    fin("fleece-speed/sprint", { tier: 2, score: 4000, time: 61000 }),
  );
  assert.equal(r.results[0].wool, payouts.flagship[2]);
  assert.equal(r.results[0].bonus, 5000 + 10000);
  // Practice pays nothing and records nothing.
  r = await claim(fin("snooker-practice/drill-1", { tier: 3, score: 99 }));
  assert.equal(r.results[0].status, "practice");
  assert.equal(r.results[0].wool, 0);

  // Bonuses are keyed by player, game and tier, never by claim.
  r = await claim(fin("ring-rally/gate-1", { tier: 3, time: 70000 }));
  assert.equal(r.results[0].bonus, 0);
  assert.deepEqual(r.results[0].medal, {
    medal: "ring-rally/gate-1",
    tier: 3,
    time: 70000,
    score: null,
  });
  // A worse run keeps the best figures.
  r = await claim(fin("ring-rally/gate-1", { tier: 1, time: 99000 }));
  assert.deepEqual(r.results[0].medal, {
    medal: "ring-rally/gate-1",
    tier: 3,
    time: 70000,
    score: null,
  });
  audit(s.sql);
  s.at(null);
});

test("impossible results, unknown games and malformed claims pay nothing", async () => {
  const s = server();
  const p = await s.signIn();
  const one = async (c) =>
    (await p.as("claim", { claims: [{ id: fresh(), ...c }] })).body.results[0]
      .status;
  assert.equal(
    await one({
      kind: "finish",
      ref: "ring-rally/gate-1",
      result: { tier: 3, time: 1200 },
    }),
    "invalid",
    "faster than any course",
  );
  assert.equal(
    await one({
      kind: "finish",
      ref: "ring-rally/gate-1",
      result: { tier: 2 },
    }),
    "invalid",
    "a medal needs a time or score",
  );
  assert.equal(
    await one({
      kind: "finish",
      ref: "ring-rally/gate-1",
      result: { tier: 4, time: 9000 },
    }),
    "invalid",
  );
  assert.equal(
    await one({
      kind: "finish",
      ref: "ring-rally/gate-1",
      result: { score: 2e9 },
    }),
    "invalid",
  );
  assert.equal(
    await one({ kind: "finish", ref: "nova-bounce/x", result: { time: 9000 } }),
    "invalid",
  );
  assert.equal(
    await one({ kind: "finish", ref: "ring-rally", result: { time: 9000 } }),
    "invalid",
  );
  assert.equal(await one({ kind: "jackpot", ref: "x" }), "invalid");
  assert.equal(await one({ kind: "daily", ref: "Not A Key" }), "invalid");
  const bad = await p.as("claim", { claims: [{ id: "x", kind: "tutorial" }] });
  assert.equal(bad.body.results[0].status, "invalid");
  assert.equal(bad.body.balance, 0);
  assert.equal((await p.as("claim", { claims: [] })).status, 400);
  assert.equal(
    (
      await p.as("claim", {
        claims: Array.from({ length: 51 }, () => ({
          id: fresh(),
          kind: "tutorial",
        })),
      })
    ).status,
    400,
  );
  // An amount in the claim is ignored.
  const greedy = await p.as("claim", {
    claims: [{ id: fresh(), kind: "tutorial", amount: 1e9 }],
  });
  assert.equal(greedy.body.balance, payouts.tutorial);
});

test("each claim counts once, even sent twice in one request or from two tabs", async () => {
  const s = server();
  const p = await s.signIn();
  const c = {
    id: fresh(),
    kind: "finish",
    ref: "sky-mail/route-1",
    result: { time: 120000 },
  };
  const release = s.pause();
  const both = Promise.all([
    p.as("claim", { claims: [c, c] }),
    p.as("claim", { claims: [c] }),
  ]);
  release();
  const [a, b] = await both;
  assert.equal(
    a.body.results[1].status,
    "invalid",
    "a repeated id in one request",
  );
  const paid = [a.body.results[0], b.body.results[0]];
  assert.equal(paid.filter((x) => x.repeated).length, 1);
  assert(
    paid.every((x) => x.wool === 1000),
    "the repeat returns the first answer",
  );
  assert.equal((await p.as("wool")).body.balance, 1000);
  audit(s.sql);
});

test("repeat payouts halve after five a day, stop after fifteen, and the day has a ceiling", async () => {
  const s = server();
  s.at(NOON);
  let p = await s.signIn();
  // Sessions last 12 hours, so sign in again after moving the clock.
  const later = async (ms) => {
    s.at(ms);
    p = await s.signIn(p.pair);
  };
  const run = (ref, tier = 0) => ({
    id: fresh(),
    kind: "finish",
    ref,
    result: { tier, time: 100000 },
  });
  const r = await p.as("claim", {
    claims: Array.from({ length: 17 }, () => run("comet-chase/loop")),
  });
  const wool = r.body.results.map((x) => x.wool);
  assert.deepEqual(wool.slice(0, 5), [1000, 1000, 1000, 1000, 1000]);
  assert.deepEqual(wool.slice(5, 15), Array(10).fill(500));
  assert.deepEqual(wool.slice(15), [0, 0]);
  assert.equal(r.body.results[16].status, "capped");

  // The next day starts again.
  await later(NOON + DAY);
  const tomorrow = await p.as("claim", { claims: [run("comet-chase/loop")] });
  assert.equal(tomorrow.body.results[0].wool, 1000);

  // Across many events the day's finish Wool stops at the ceiling.
  await later(NOON + 2 * DAY);
  let total = 0;
  for (let e = 0; e < 12; e++) {
    const batch = Array.from({ length: 30 }, () =>
      run(`fleece-speed/e${e}`, 3),
    );
    const out = await p.as("claim", { claims: batch.slice(0, 30) });
    total += out.body.results.reduce((a, x) => a + x.wool, 0);
  }
  assert.equal(total, ceilings.finishWoolPerDay);
  audit(s.sql);
  s.at(null);
});

test("tutorial once ever; daily and both weekly goals pay only when the server's finishes show them done", async () => {
  const s = server();
  s.at(NOON);
  let p = await s.signIn();
  const later = async (ms) => {
    s.at(ms);
    p = await s.signIn(p.pair);
  };
  const claim = async (kind, ref, cid = fresh()) =>
    (await p.as("claim", { claims: [{ id: cid, kind, ref }] })).body.results[0];
  // Gold in each district's flagship: five finishes, every district, gold.
  const tour = () =>
    p.as("claim", {
      claims: [
        "fleece-speed/sprint",
        "cloud-court/rally",
        "comet-wing/loop",
        "lyras-lantern/glow",
        "snooker/frame",
      ].map((ref) => ({
        id: fresh(),
        kind: "finish",
        ref,
        result: { tier: 3, time: 60000 },
      })),
    });
  assert.equal((await claim("tutorial")).wool, 10000);
  assert.equal((await claim("tutorial")).status, "done");

  const today = goalsOfDay(dayOf(NOON));
  const other = Object.keys(dailyGoals).find((g) => !today.includes(g));
  assert.equal((await claim("daily", other)).status, "not-today");
  // Not done yet: not stored, so the same claim can be sent again later.
  const early = fresh();
  assert.equal((await claim("daily", today[0], early)).status, "not-done");
  await tour();
  assert.equal((await claim("daily", today[0], early)).wool, 5000);
  assert.equal(
    (await claim("daily", today[0])).status,
    "done",
    "the same goal twice in a day",
  );
  assert.equal((await claim("daily", today[1])).wool, 5000);
  assert.equal((await claim("daily", today[2])).wool, 5000);

  const week = goalOfWeek(weekOf(NOON));
  const otherWeek = Object.keys(weeklyGoals).find((g) => g !== week);
  assert.equal((await claim("weekly", otherWeek)).status, "not-this-week");
  if (week !== "district-tour")
    assert.equal((await claim("weekly", week)).status, "not-done");
  // The smaller weekly goal (F7): ten finishes, the same every week.
  assert.equal((await claim("light", "finish-25")).status, "invalid");
  assert.equal((await claim("light", "finish-10")).status, "not-done", "five finishes so far");
  await tour();
  const board = (await p.as("goals")).body;
  assert.deepEqual(
    [board.light.id, board.light.progress, board.light.done, board.light.claimed],
    ["finish-10", 10, true, false],
  );
  assert.equal((await claim("light", "finish-10")).wool, 15000);
  assert.equal((await claim("light", "finish-10")).status, "done");
  assert.equal((await p.as("goals")).body.light.claimed, true);
  for (let i = 0; i < 3; i++) await tour();
  assert.equal((await claim("weekly", week)).wool, 50000);
  assert.equal((await claim("weekly", week)).status, "done");
  // Focus blocks are checked against Loomworks rooms (loom.test.mjs).
  assert.equal((await claim("focus", "block")).status, "invalid");
  assert.equal((await claim("focus", "a".repeat(24))).status, "not-found");

  // A new day brings new goals; finishes and the claim can share a request.
  await later(NOON + DAY);
  const next = goalsOfDay(dayOf(NOON + DAY));
  const both = await p.as("claim", {
    claims: [
      ...[
        "fleece-speed/sprint",
        "cloud-court/rally",
        "comet-wing/loop",
        "lyras-lantern/glow",
        "snooker/frame",
      ].map((ref) => ({
        id: fresh(),
        kind: "finish",
        ref,
        result: { tier: 3, time: 60000 },
      })),
      { id: fresh(), kind: "daily", ref: next[0] },
    ],
  });
  assert.equal(both.body.results[5].wool, 5000, "a new day, new goals");
  assert.equal((await claim("tutorial")).status, "done");
  await later(NOON + 7 * DAY);
  const nextWeek = goalOfWeek(weekOf(NOON + 7 * DAY));
  if (nextWeek !== "district-tour")
    assert.equal((await claim("weekly", nextWeek)).status, "not-done");
  for (let i = 0; i < 5; i++) await tour();
  assert.equal((await claim("weekly", nextWeek)).wool, 50000, "a new week");
  const { body } = await p.as("history");
  assert.equal(body.rows[0].ref, "weekly");
  assert(
    body.rows.every((r, i, all) => i === 0 || all[i - 1].seq > r.seq),
    "newest first",
  );
  audit(s.sql);
  s.at(null);
});

test("guest carry-over: items first, then Wool, under one lifetime ceiling per account", async () => {
  const s = server();
  const p = await s.signIn();
  const save = (n) => "s-" + n.toString(16).padStart(16, "0");
  const first = await p.as("carry", {
    save: save(1),
    rev: 4,
    wool: 1250000,
    items: [
      "vehicle/crown",
      "part/crown/0/2",
      "part/merino/1/1",
      "piece/garden-arch",
      "vehicle/merino",
    ],
  });
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.items, [
    "vehicle/crown",
    "part/crown/0/2",
    "part/merino/1/1",
  ]);
  assert.deepEqual(
    first.body.kept,
    ["piece/garden-arch", "vehicle/merino"],
    "unsold items stay in the save",
  );
  assert.equal(first.body.carried, 1250000);
  assert.equal(first.body.value, 164000 + 9000 + 18000 + 10000 + 1250000);
  // Sending the same carry again changes nothing.
  const again = await p.as("carry", {
    save: save(1),
    rev: 4,
    wool: 1250000,
    items: [],
  });
  assert.equal(again.body.repeated, true);
  assert.equal((await p.as("wool")).body.balance, 1250000);

  // A second guest save, or an edited one, stops at the ceiling.
  const greedy = await p.as("carry", {
    save: save(2),
    rev: 0,
    wool: 9e9,
    items: ["vehicle/crown"],
  });
  assert.equal(
    greedy.body.items.length,
    0,
    "already owned items are not counted twice",
  );
  assert.equal(greedy.body.carried, ceilings.carried - first.body.value);
  assert.equal(greedy.body.excess, 9e9 - greedy.body.carried);
  assert.equal(greedy.body.carryLeft, 0);
  const third = await p.as("carry", {
    save: save(3),
    rev: 0,
    wool: 500,
    items: ["vehicle/halo"],
  });
  assert.deepEqual(
    [third.body.carried, third.body.items, third.body.kept],
    [0, [], ["vehicle/halo"]],
  );

  const { body } = await p.as("wool");
  assert.equal(body.carried, ceilings.carried);
  assert.equal(body.balance, 1250000 + greedy.body.carried);
  const rows = (await p.as("history")).body.rows;
  assert(
    rows.every((r) => r.source === "carried"),
    "carried Wool is labelled as carried",
  );
  for (const bad of [
    { save: "x", rev: 0, wool: 1, items: [] },
    { save: save(4), rev: 0, wool: -1, items: [] },
  ])
    assert.equal((await p.as("carry", bad)).status, 400);
  audit(s.sql);
});

test("the server day is UTC on the server clock", () => {
  assert.equal(
    dayOf(Date.UTC(2026, 11, 16, 23, 59)),
    dayOf(Date.UTC(2026, 11, 16, 0, 0)),
  );
  assert.notEqual(
    dayOf(Date.UTC(2026, 11, 17, 0, 0)),
    dayOf(Date.UTC(2026, 11, 16, 23, 59)),
  );
});

test("the migration is self-contained and keeps every existing table", () => {
  const text = readFileSync(
    new URL("./drizzle/0006_wool.sql", import.meta.url),
    "utf8",
  );
  assert(!/DROP|ALTER/i.test(text));
  const s = server();
  assert(audit(s.sql) === 0);
});
