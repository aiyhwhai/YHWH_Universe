// The Buy Wool desk, server side (H5), and payment receipts (H7).
//
// OFF unless the operator sets WOOL_DESK="on" and a receiving wallet in
// WOOL_RECEIVER, which H3 and the legal check (H4) must settle first. With it
// off every desk operation answers 404, as if it did not exist.
//
// The service never builds, signs or submits a transaction and holds no keys.
// It gives a quote with a one-time reference key; the player's own wallet asks
// them to approve the transfer; the game then names the transaction signature.
// The server reads that finalized transaction from Solana itself and credits
// Wool only if it moved exactly the quoted amount of $YHWH, from the signed-in
// wallet, to the receiving wallet, with the reference attached. One credit per
// signature and per quote, ever. 1 $YHWH = 1 Wool. Wool never turns back.
import { address, isAddress, isSignature, encode58 } from "./solana.js";
import { statements } from "./ledger.js";
import { profileOf } from "./social.js";
import { ageOf, ADULT } from "./age.js";

export const deskOps = Object.freeze([
  "desk",
  "buy-quote",
  "buy-confirm",
  "receipts",
]);
export const MINT = "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump";
export const DECIMALS = 6;
// Draft spending rules for H3 to confirm.
export const deskRules = Object.freeze({
  minWool: 1000,
  maxWool: 5000000,
  perDay: 5000000,
  per30Days: 20000000,
  openQuotes: 3,
  quoteMs: 15 * 60 * 1000,
});

const digest = async (text) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");

export const deskOn = (env) =>
  env.WOOL_DESK === "on" && isAddress(env.WOOL_RECEIVER);

export async function desk(env, profile, body, now, reply) {
  const s = statements(env.DB);
  const pilot = profile.pilot;
  // Receipts stay readable when buying is paused or switched off.
  if (body.op !== "receipts" && !deskOn(env))
    return reply({ error: "operation" }, 404);
  const receiver = env.WOOL_RECEIVER;

  if (body.op === "receipts") {
    const [rows] = await s.run([
      s.q(
        "SELECT signature,wool,raw,wallet,at FROM wool_purchases WHERE pilot=? ORDER BY at DESC LIMIT 100",
        pilot,
      ),
    ]);
    return reply({
      receipts: rows.map((r) => ({
        ...r,
        token: "$YHWH",
        mint: MINT,
        rate: "1 $YHWH = 1 Wool",
        explorer: "https://solscan.io/tx/" + r.signature,
      })),
    });
  }

  // Everything else needs the wallet that signed in, and an adult account.
  const mine = await profileOf(s, pilot, now);
  const adult = (ageOf(mine.birth, now) ?? 0) >= ADULT;
  if (body.op === "desk")
    return reply({
      open: true,
      rate: 1,
      mint: MINT,
      receiver,
      adult: adult && !!mine.adult,
      rules: deskRules,
    });
  if (
    profile.provider !== "phantom" ||
    typeof body.key !== "string" ||
    !/^[a-f0-9]{64}$/.test(body.key)
  )
    return reply({ error: "wallet" }, 403);
  const [[owner]] = await s.run([
    s.q(
      "SELECT pilot FROM pilots WHERE pilot=? AND subject=?",
      pilot,
      await digest("rs-account/solana/" + body.key),
    ),
  ]);
  // A different wallet from the one that signed in: refused.
  if (!owner) return reply({ error: "wrong-wallet" }, 403);
  const wallet = address(body.key);
  // Adults only: a declared age of 18 or more, and the verified-adult flag
  // that only L4's adult check may set.
  if (!adult || !mine.adult) return reply({ error: "adult" }, 403);

  if (body.op === "buy-quote") {
    const wool = body.wool;
    if (
      !Number.isSafeInteger(wool) ||
      wool < deskRules.minWool ||
      wool > deskRules.maxWool
    )
      return reply({ error: "amount", rules: deskRules }, 400);
    // Caps count what was bought and every quote that can still be paid, so
    // several open quotes can never add up past them. They are checked here,
    // before the player pays, never after: a payment made is always credited.
    const committed = (since) =>
      `(SELECT COALESCE(SUM(wool),0) FROM wool_purchases WHERE pilot=?1 AND at>${since}) +
       (SELECT COALESCE(SUM(wool),0) FROM wool_orders WHERE pilot=?1 AND status='open' AND expires>?2)`;
    const open = `(SELECT COUNT(*) FROM wool_orders WHERE pilot=?1 AND status='open' AND expires>?2)`;
    const [[state]] = await s.run([
      s.q(
        `SELECT ${committed("?3")} AS day, ${committed("?4")} AS month, ${open} AS open`,
        pilot,
        now,
        now - 864e5,
        now - 30 * 864e5,
      ),
    ]);
    if (
      state.day + wool > deskRules.perDay ||
      state.month + wool > deskRules.per30Days
    )
      return reply({ error: "limit", rules: deskRules }, 409);
    if (state.open >= deskRules.openQuotes)
      return reply({ error: "busy" }, 429);
    const reference = encode58(crypto.getRandomValues(new Uint8Array(32)));
    const expires = now + deskRules.quoteMs;
    // The same limits again inside the insert, so parallel requests can't pass.
    const [[made]] = await s.run([
      s.q(
        `INSERT INTO wool_orders(reference,pilot,wallet,wool,created,expires)
         SELECT ?5,?1,?6,?7,?2,?8
         WHERE ${open} < ${deskRules.openQuotes}
           AND ${committed("?3")} + ?7 <= ${deskRules.perDay}
           AND ${committed("?4")} + ?7 <= ${deskRules.per30Days}
         RETURNING reference`,
        pilot,
        now,
        now - 864e5,
        now - 30 * 864e5,
        reference,
        wallet,
        wool,
        expires,
      ),
    ]);
    if (!made) return reply({ error: "busy" }, 429);
    const params = new URLSearchParams({
      amount: String(wool),
      "spl-token": MINT,
      reference,
      label: "RocketSheep Fleecefall",
      message: `${wool} Wool`,
    });
    return reply({
      reference,
      wool,
      raw: (BigInt(wool) * 10n ** BigInt(DECIMALS)).toString(),
      mint: MINT,
      decimals: DECIMALS,
      receiver,
      expires,
      // A Solana Pay transfer request for the player's wallet to show. The
      // wallet asks the player to approve it; nothing is ever sent for them.
      pay: `solana:${receiver}?${params}`,
    });
  }

  if (body.op === "buy-confirm") {
    if (!isAddress(body.reference) || !isSignature(body.signature))
      return reply({ error: "confirm" }, 400);
    const [[order], [used]] = await s.run([
      s.q("SELECT * FROM wool_orders WHERE reference=?", body.reference),
      s.q(
        "SELECT signature,reference,pilot,wool FROM wool_purchases WHERE signature=? OR reference=?",
        body.signature,
        body.reference,
      ),
    ]);
    if (!order || order.pilot !== pilot) return reply({ error: "quote" }, 404);
    if (order.wallet !== wallet) return reply({ error: "wrong-wallet" }, 403);
    if (used) {
      // The same confirmation again returns the first answer.
      if (
        used.signature === body.signature &&
        used.reference === body.reference
      )
        return reply(await settled(s, pilot, used, true));
      return reply({ error: "used" }, 409);
    }
    let tx;
    try {
      tx = await readTransaction(env, body.signature);
    } catch {
      return reply({ error: "retry" }, 503);
    }
    // Not finalized yet (or not found): try again shortly. Nothing is credited.
    if (!tx) return reply({ pending: true }, 202);
    if (order.status !== "open") return reply({ error: "used" }, 409);
    const problem = check(tx, {
      wallet,
      receiver,
      reference: body.reference,
      wool: order.wool,
      created: order.created,
      expires: order.expires,
    });
    if (problem) return reply({ error: problem }, 422);
    const op = "buy/" + body.signature;
    const raw = (BigInt(order.wool) * 10n ** BigInt(DECIMALS)).toString();
    try {
      // The ledger row, the receipt and the paid order land together or not
      // at all; the unique signature and reference make a second credit fail.
      const [[h]] = await s.run([s.head(pilot)]);
      const head = h ?? { balance: 0, bought: 0, revision: 0 };
      await s.run([
        s.account(pilot, now),
        // The order must still exist, be open and be this pilot's (an account
        // deleted meanwhile has none left).
        s.assert(
          "EXISTS(SELECT 1 FROM wool_orders WHERE reference=? AND pilot=? AND status='open')",
          body.reference,
          pilot,
        ),
        s.q(
          "INSERT INTO wool_purchases(signature,reference,pilot,wallet,wool,raw,slot,at) VALUES(?,?,?,?,?,?,?,?)",
          body.signature,
          body.reference,
          pilot,
          wallet,
          order.wool,
          raw,
          tx.slot,
          now,
        ),
        s.q(
          "UPDATE wool_orders SET status='paid' WHERE reference=?",
          body.reference,
        ),
        s.q(
          "INSERT INTO wool_ledger(pilot,seq,source,amount,bought,balance,ref,op,at) VALUES(?,?,'bought',?,?,?,?,?,?)",
          pilot,
          head.revision + 1,
          order.wool,
          order.wool,
          head.balance + order.wool,
          "desk/" + body.reference,
          op,
          now,
        ),
      ]);
    } catch {
      // Lost a race: whoever won decides the answer.
      const [[after]] = await s.run([
        s.q(
          "SELECT signature,reference,pilot,wool FROM wool_purchases WHERE signature=? OR reference=?",
          body.signature,
          body.reference,
        ),
      ]);
      if (after?.signature === body.signature && after.pilot === pilot)
        return reply(await settled(s, pilot, after, true));
      return reply({ error: after ? "used" : "retry" }, after ? 409 : 503);
    }
    return reply(
      await settled(
        s,
        pilot,
        { signature: body.signature, wool: order.wool },
        false,
      ),
    );
  }
  return reply({ error: "operation" }, 400);
}

async function settled(s, pilot, purchase, repeated) {
  const [[h]] = await s.run([s.head(pilot)]);
  return {
    credited: purchase.wool,
    signature: purchase.signature,
    balance: h?.balance ?? 0,
    revision: h?.revision ?? 0,
    ...(repeated ? { repeated: true } : {}),
  };
}

async function readTransaction(env, signature) {
  const url = env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTransaction",
        params: [
          signature,
          {
            encoding: "jsonParsed",
            commitment: "finalized",
            maxSupportedTransactionVersion: 0,
          },
        ],
      }),
    });
    if (!response.ok) throw Error("rpc");
    const payload = await response.json();
    if (payload.error) throw Error("rpc");
    return payload.result ?? null;
  } finally {
    clearTimeout(timer);
  }
}

// Why a transaction does not pay for the order, or null when it does.
export function check(
  tx,
  { wallet, receiver, reference, wool, created, expires = Infinity },
) {
  const meta = tx?.meta;
  const keys = tx?.transaction?.message?.accountKeys;
  if (!meta || !Array.isArray(keys) || !Number.isSafeInteger(tx.slot))
    return "malformed";
  if (meta.err !== null && meta.err !== undefined) return "failed";
  const key = (k) => (typeof k === "string" ? k : k?.pubkey);
  if (!keys.some((k) => key(k) === reference)) return "reference";
  if (!keys.some((k) => key(k) === wallet && k?.signer === true))
    return "wallet";
  // Paid while the quote was valid (a minute of clock slack either side):
  // never with an older transfer, and never long after the quote lapsed. When
  // it was paid in time it is credited, however late the game confirms it.
  if (
    !Number.isSafeInteger(tx.blockTime) ||
    tx.blockTime * 1000 < created - 60000
  )
    return "time";
  if (tx.blockTime * 1000 > expires + 60000) return "expired";
  const moved = (owner) => {
    let change = 0n;
    for (const [list, sign] of [
      [meta.postTokenBalances, 1n],
      [meta.preTokenBalances, -1n],
    ]) {
      if (!Array.isArray(list)) return null;
      for (const b of list) {
        if (b?.owner !== owner || b?.mint !== MINT) continue;
        const a = b.uiTokenAmount;
        if (a?.decimals !== DECIMALS || !/^\d{1,20}$/.test(a?.amount ?? ""))
          return null;
        change += sign * BigInt(a.amount);
      }
    }
    return change;
  };
  const expected = BigInt(wool) * 10n ** BigInt(DECIMALS);
  const received = moved(receiver),
    sent = moved(wallet);
  if (received === null || sent === null) return "malformed";
  if (received === 0n) return "not-paid";
  if (received !== expected) return "amount";
  if (sent !== -expected) return "payer";
  return null;
}
