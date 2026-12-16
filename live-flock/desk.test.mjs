// The Buy Wool desk (H5), receipts (H7) and the payment security cases of
// H6 / backlog T04. Fixture transactions only: no network, wallet or token.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { server } from "./testing/pilot.mjs";
import { MINT, deskRules } from "./worker/desk.js";
import { address, encode58 } from "./worker/solana.js";
import { DELETE_PHRASE } from "./worker/data.js";

const rand58 = () => encode58(crypto.getRandomValues(new Uint8Array(32)));
const sig58 = () => encode58(crypto.getRandomValues(new Uint8Array(64)));
const RECEIVER = rand58();
const env = { WOOL_DESK: "on", WOOL_RECEIVER: RECEIVER };
const E6 = 1000000n;

// A finalized getTransaction answer (jsonParsed) moving `wool` $YHWH.
function transfer({
  from,
  to = RECEIVER,
  reference,
  wool,
  mint = MINT,
  err = null,
  signer = from,
  decimals = 6,
  blockTime = Math.floor(Date.now() / 1000),
  keys = [],
}) {
  const raw = BigInt(wool) * E6;
  const bal = (owner, amount) => ({
    accountIndex: 1,
    mint,
    owner,
    programId: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
    uiTokenAmount: { amount: String(amount), decimals },
  });
  return {
    slot: 300000000,
    blockTime,
    meta: {
      err,
      preTokenBalances: [bal(from, 9000000n * E6), bal(to, 5n * E6)],
      postTokenBalances: [
        bal(from, 9000000n * E6 - raw),
        bal(to, 5n * E6 + raw),
      ],
    },
    transaction: {
      signatures: ["x"],
      message: {
        accountKeys: [
          { pubkey: signer, signer: true, writable: true },
          { pubkey: rand58(), signer: false, writable: true },
          ...(reference
            ? [{ pubkey: reference, signer: false, writable: false }]
            : []),
          ...keys,
        ],
      },
    },
  };
}

// The chain, as far as the desk can see it: signature -> transaction.
function chain(t) {
  const ledger = new Map();
  const state = { down: false, calls: [], during: null };
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const body = JSON.parse(init.body);
    state.calls.push(body.method);
    // H6: the service only ever reads. It never sends or signs anything.
    assert.equal(body.method, "getTransaction");
    assert.equal(body.params[1].commitment, "finalized");
    if (state.down) return new Response("", { status: 502 });
    if (state.during) state.during();
    return Response.json({
      jsonrpc: "2.0",
      id: 1,
      result: ledger.get(body.params[0]) ?? null,
    });
  });
  return { ledger, state };
}

async function buyer(s, { adult = true } = {}) {
  const p = await s.signIn(undefined, {
    birth: adult ? "1990-01" : "2009-01",
  });
  // Both rules: an adult birth month, and the verified-adult flag L4 sets.
  if (adult)
    s.sql
      .prepare("UPDATE pilot_profiles SET adult=1 WHERE pilot=?")
      .run(p.pilot);
  p.wallet = address(p.key);
  p.desk = (op, extra = {}) => p.as(op, { key: p.key, ...extra });
  p.quote = async (wool) => (await p.desk("buy-quote", { wool })).body;
  return p;
}

test("the desk does not exist unless it is switched on with a receiving wallet", async () => {
  for (const settings of [
    {},
    { WOOL_DESK: "on" },
    { WOOL_DESK: "yes", WOOL_RECEIVER: RECEIVER },
    { WOOL_DESK: "on", WOOL_RECEIVER: "not-a-wallet" },
  ]) {
    const s = server({ env: settings });
    const p = await buyer(s);
    assert.deepEqual(
      (await p.desk("receipts")).body,
      { receipts: [] },
      "receipts stay readable",
    );
    for (const op of ["desk", "buy-quote", "buy-confirm"])
      assert.equal(
        (await p.desk(op, { wool: 5000 })).status,
        404,
        `${op} with ${JSON.stringify(settings)}`,
      );
  }
});

test("H5: a quote names the amount, the receiver and a one-time reference, and asks the wallet to approve", async () => {
  const s = server({ env });
  const p = await buyer(s);
  const info = (await p.desk("desk")).body;
  assert.deepEqual(
    [info.open, info.rate, info.mint, info.receiver, info.adult],
    [true, 1, MINT, RECEIVER, true],
  );
  const q = await p.quote(25000);
  assert.equal(q.wool, 25000);
  assert.equal(q.raw, "25000000000");
  assert.equal(q.receiver, RECEIVER);
  assert.equal(q.decimals, 6);
  assert.equal(decodeURIComponent(q.pay.split("?")[0]), "solana:" + RECEIVER);
  const url = new URLSearchParams(q.pay.split("?")[1]);
  assert.deepEqual(
    [url.get("amount"), url.get("spl-token"), url.get("reference")],
    ["25000", MINT, q.reference],
  );
  assert.notEqual((await p.quote(25000)).reference, q.reference);
});

test("H5: only an adult account signed in with the paying wallet can buy", async () => {
  const s = server({ env });
  const minor = await buyer(s, { adult: false });
  assert.equal(
    (await minor.desk("buy-quote", { wool: 5000 })).body.error,
    "adult",
  );
  // A typed-in adult birth month alone is not enough: L4's check must pass.
  const unverified = await s.signIn();
  assert.equal(
    (await unverified.as("buy-quote", { key: unverified.key, wool: 5000 })).body
      .error,
    "adult",
  );
  assert.equal(
    (await unverified.as("desk", { key: unverified.key })).body.adult,
    false,
  );
  const p = await buyer(s);
  const other = await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ]);
  const otherKey = Buffer.from(
    await crypto.subtle.exportKey("raw", other.publicKey),
  ).toString("hex");
  const switched = await p.as("buy-quote", { key: otherKey, wool: 5000 });
  assert.deepEqual(
    [switched.status, switched.body.error],
    [403, "wrong-wallet"],
    "a wallet switched after sign-in",
  );
  assert.equal((await p.as("buy-quote", { wool: 5000 })).status, 403);
});

test("H3 drafts: amount bounds, open quotes and spending caps", async (t) => {
  const s = server({ env });
  const { ledger } = chain(t);
  const p = await buyer(s);
  for (const wool of [
    deskRules.minWool - 1,
    deskRules.maxWool + 1,
    1.5,
    "5000",
    -5,
  ])
    assert.equal((await p.desk("buy-quote", { wool })).status, 400);
  for (let i = 0; i < deskRules.openQuotes; i++) await p.quote(5000);
  assert.equal((await p.desk("buy-quote", { wool: 5000 })).status, 429);
  // A full day of buying stops at the daily cap.
  const s2 = server({ env });
  const q2 = await buyer(s2);
  const big = await q2.quote(deskRules.maxWool);
  const sig = sig58();
  ledger.set(
    sig,
    transfer({
      from: q2.wallet,
      reference: big.reference,
      wool: deskRules.maxWool,
    }),
  );
  assert.equal(
    (await q2.desk("buy-confirm", { reference: big.reference, signature: sig }))
      .status,
    200,
  );
  const r = await q2.desk("buy-quote", { wool: deskRules.minWool });
  assert.deepEqual([r.status, r.body.error], [409, "limit"]);
});

test("H5: a finalized, matching transfer credits Wool exactly once; H7 lists it", async (t) => {
  const s = server({ env });
  const { ledger } = chain(t);
  const p = await buyer(s);
  const q = await p.quote(40000);
  const sig = sig58();
  ledger.set(
    sig,
    transfer({ from: p.wallet, reference: q.reference, wool: 40000 }),
  );
  const confirm = { reference: q.reference, signature: sig };
  const ok = await p.desk("buy-confirm", confirm);
  assert.equal(ok.status, 200);
  assert.deepEqual([ok.body.credited, ok.body.balance], [40000, 40000]);
  const again = await p.desk("buy-confirm", confirm);
  assert.deepEqual(
    [again.body.credited, again.body.repeated, again.body.balance],
    [40000, true, 40000],
  );
  const wool = (await p.as("wool")).body;
  assert.deepEqual([wool.balance, wool.bought], [40000, 40000]);
  const row = (await p.as("history")).body.rows[0];
  assert.deepEqual([row.source, row.amount], ["bought", 40000]);
  const receipts = (await p.desk("receipts")).body.receipts;
  assert.equal(receipts.length, 1);
  assert.deepEqual(
    [
      receipts[0].signature,
      receipts[0].wool,
      receipts[0].raw,
      receipts[0].wallet,
      receipts[0].rate,
    ],
    [sig, 40000, "40000000000", p.wallet, "1 $YHWH = 1 Wool"],
  );
  assert.equal(receipts[0].explorer, "https://solscan.io/tx/" + sig);
});

test("H6: a transaction that is not finalized, or an RPC that is down, credits nothing yet", async (t) => {
  const s = server({ env });
  const { ledger, state } = chain(t);
  const p = await buyer(s);
  const q = await p.quote(5000);
  const sig = sig58();
  const confirm = { reference: q.reference, signature: sig };
  assert.equal((await p.desk("buy-confirm", confirm)).status, 202);
  state.down = true;
  assert.equal((await p.desk("buy-confirm", confirm)).status, 503);
  state.down = false;
  assert.equal((await p.as("wool")).body.balance, 0);
  ledger.set(
    sig,
    transfer({ from: p.wallet, reference: q.reference, wool: 5000 }),
  );
  assert.equal((await p.desk("buy-confirm", confirm)).body.credited, 5000);
});

test("H6: wrong mint, receiver, amount, payer, reference or time; failed and malformed transfers", async (t) => {
  const s = server({ env });
  const { ledger } = chain(t);
  const p = await buyer(s);
  const cases = [
    ["failed", (q) => ({ err: { InstructionError: [0, "Custom"] } })],
    ["not-paid", () => ({ mint: rand58() }), "a different token"],
    ["not-paid", () => ({ to: rand58() }), "a different receiving wallet"],
    ["amount", () => ({ wool: 4999 }), "less than quoted"],
    ["amount", () => ({ wool: 5001 }), "more than quoted"],
    ["reference", () => ({ reference: null }), "no reference"],
    ["reference", () => ({ reference: rand58() }), "another quote's reference"],
    ["wallet", () => ({ signer: rand58() }), "signed by a different wallet"],
    [
      "time",
      () => ({ blockTime: Math.floor(Date.now() / 1000) - 3600 }),
      "an older transfer",
    ],
    ["malformed", () => ({ decimals: 9 }), "wrong decimals"],
  ];
  for (const [error, make, why] of cases) {
    const q = await p.quote(5000);
    const sig = sig58();
    const extra = make(q);
    ledger.set(
      sig,
      transfer({
        from: p.wallet,
        reference: q.reference,
        wool: 5000,
        ...extra,
        ...("reference" in extra ? { reference: extra.reference } : {}),
      }),
    );
    const r = await p.desk("buy-confirm", {
      reference: q.reference,
      signature: sig,
    });
    assert.deepEqual([r.status, r.body.error], [422, error], why ?? error);
    s.sql
      .prepare("UPDATE wool_orders SET status='expired' WHERE reference=?")
      .run(q.reference);
  }
  // A payer other than the signed-in wallet, even with a matching reference.
  const q = await p.quote(5000);
  const sig = sig58();
  const tx = transfer({
    from: rand58(),
    reference: q.reference,
    wool: 5000,
    signer: p.wallet,
  });
  ledger.set(sig, tx);
  assert.equal(
    (await p.desk("buy-confirm", { reference: q.reference, signature: sig }))
      .body.error,
    "payer",
  );
  assert.equal((await p.as("wool")).body.balance, 0, "nothing was credited");
  assert.equal((await p.desk("receipts")).body.receipts.length, 0);
});

test("H6: a signature or quote is never paid twice, across quotes, pilots or racing tabs", async (t) => {
  const s = server({ env });
  const { ledger } = chain(t);
  const p = await buyer(s),
    q2 = await buyer(s);
  const a = await p.quote(5000),
    b = await p.quote(5000);
  const sig = sig58();
  ledger.set(
    sig,
    transfer({
      from: p.wallet,
      reference: a.reference,
      wool: 5000,
      keys: [{ pubkey: b.reference, signer: false }],
    }),
  );
  // Two tabs confirm at once.
  const release = s.pause();
  const racing = Promise.all([
    p.desk("buy-confirm", { reference: a.reference, signature: sig }),
    p.desk("buy-confirm", { reference: a.reference, signature: sig }),
  ]);
  release();
  const both = await racing;
  assert(both.every((r) => r.status === 200 && r.body.credited === 5000));
  assert.equal(both.filter((r) => r.body.repeated).length, 1);
  // The same signature for another quote, even one it names.
  const reuse = await p.desk("buy-confirm", {
    reference: b.reference,
    signature: sig,
  });
  assert.deepEqual([reuse.status, reuse.body.error], [409, "used"]);
  // Another pilot cannot claim it, nor confirm someone else's quote.
  const theirs = await q2.quote(5000);
  assert.equal(
    (
      await q2.desk("buy-confirm", {
        reference: theirs.reference,
        signature: sig,
      })
    ).status,
    409,
  );
  assert.equal(
    (await q2.desk("buy-confirm", { reference: a.reference, signature: sig }))
      .status,
    404,
  );
  // A second signature for an already paid quote.
  const sig2 = sig58();
  ledger.set(
    sig2,
    transfer({ from: p.wallet, reference: a.reference, wool: 5000 }),
  );
  assert.equal(
    (await p.desk("buy-confirm", { reference: a.reference, signature: sig2 }))
      .status,
    409,
  );
  assert.equal((await p.as("wool")).body.balance, 5000);
  assert.equal(
    s.sql.prepare("SELECT COUNT(*) AS n FROM wool_purchases").get().n,
    1,
  );
  for (const bad of [
    { reference: "x", signature: sig },
    { reference: a.reference, signature: "y" },
  ])
    assert.equal((await p.desk("buy-confirm", bad)).status, 400);
});

test("H6: nothing in the service can sign, send or hold a key, and Wool never turns back", () => {
  const dir = new URL("./worker/", import.meta.url);
  for (const f of readdirSync(dir)) {
    const text = readFileSync(new URL(f, dir), "utf8");
    assert.doesNotMatch(
      text,
      /sendTransaction|sendRawTransaction|signTransaction|secretKey|privateKey|"sign"/,
      f,
    );
  }
  const ledger = readFileSync(
    new URL("./worker/ledger.js", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(ledger, /withdraw|cash-?out|transfer\(/i);
});

test("bought Wool is spent last, and a deleted account keeps only an anonymous payment record", async (t) => {
  const s = server({ env });
  const { ledger } = chain(t);
  const p = await buyer(s);
  await p.as("carry", {
    save: "s-00000000000000bb",
    rev: 1,
    wool: 10000,
    items: [],
  });
  const q = await p.quote(40000);
  const sig = sig58();
  ledger.set(
    sig,
    transfer({ from: p.wallet, reference: q.reference, wool: 40000 }),
  );
  const paid = (
    await p.desk("buy-confirm", { reference: q.reference, signature: sig })
  ).body;
  await p.as("spend", {
    id: "op-desk-0001",
    item: "vehicle/puff",
    revision: paid.revision,
  });
  const w = (await p.as("wool")).body;
  assert.deepEqual(
    [w.balance, w.bought],
    [20000, 20000],
    "10,000 carried went first, then 20,000 bought",
  );
  await p.as("delete", { confirm: DELETE_PHRASE });
  const kept = s.sql.prepare("SELECT pilot,wool FROM wool_purchases").get();
  assert.match(kept.pilot, /^deleted-[a-f0-9]{16}$/);
  assert.equal(kept.wool, 40000);
});

test("review: open quotes count toward the caps, and parallel quotes cannot pass them", async () => {
  const s = server({ env });
  const p = await buyer(s);
  assert.equal(
    (await p.desk("buy-quote", { wool: deskRules.maxWool })).status,
    200,
  );
  const r = await p.desk("buy-quote", { wool: deskRules.minWool });
  assert.deepEqual(
    [r.status, r.body.error],
    [409, "limit"],
    "an unpaid quote holds its share of the day",
  );
  const q2 = await buyer(s);
  const release = s.pause();
  const many = Promise.all(
    Array.from({ length: 8 }, () =>
      q2.desk("buy-quote", { wool: deskRules.minWool }),
    ),
  );
  release();
  const answers = await many;
  assert.equal(
    answers.filter((a) => a.status === 200).length,
    deskRules.openQuotes,
  );
});

test("review: a quote is payable only while valid, and a payment made in time is credited however late it is confirmed", async (t) => {
  const s = server({ env });
  const { ledger } = chain(t);
  const p = await buyer(s);
  const late = await p.quote(5000);
  const sig = sig58();
  const lateTime = Math.floor(
    (Date.now() + deskRules.quoteMs + 5 * 60000) / 1000,
  );
  ledger.set(
    sig,
    transfer({
      from: p.wallet,
      reference: late.reference,
      wool: 5000,
      blockTime: lateTime,
    }),
  );
  assert.equal(
    (await p.desk("buy-confirm", { reference: late.reference, signature: sig }))
      .body.error,
    "expired",
  );

  const q = await p.quote(5000);
  const sig2 = sig58();
  ledger.set(
    sig2,
    transfer({ from: p.wallet, reference: q.reference, wool: 5000 }),
  );
  // The game confirms two hours later (the session is renewed meanwhile).
  s.at(Date.now() + 2 * 3600e3);
  const again = await s.signIn(p.pair);
  const r = await again.as("buy-confirm", {
    key: p.key,
    reference: q.reference,
    signature: sig2,
  });
  assert.equal(r.body.credited, 5000);
  s.at(null);
});

test("review: an account deleted while a payment is being checked gets no credit under its old id", async (t) => {
  const s = server({ env });
  const { ledger, state } = chain(t);
  const p = await buyer(s);
  const q = await p.quote(5000);
  const sig = sig58();
  ledger.set(
    sig,
    transfer({ from: p.wallet, reference: q.reference, wool: 5000 }),
  );
  const other = await s.signIn(p.pair);
  state.during = () => {
    state.during = null;
    // The same player deletes the account from another tab mid-check.
    for (const table of ["wool_orders", "wool_accounts", "pilot_profiles"])
      s.sql.prepare(`DELETE FROM ${table} WHERE pilot=?`).run(p.pilot);
    s.sql.prepare("DELETE FROM pilots WHERE pilot=?").run(p.pilot);
  };
  const r = await p.desk("buy-confirm", {
    reference: q.reference,
    signature: sig,
  });
  assert.notEqual(r.status, 200);
  assert.equal(
    s.sql.prepare("SELECT COUNT(*) AS n FROM wool_purchases").get().n,
    0,
  );
  assert.equal(
    s.sql
      .prepare("SELECT COUNT(*) AS n FROM wool_ledger WHERE pilot=?")
      .get(p.pilot).n,
    0,
  );
  void other;
});
