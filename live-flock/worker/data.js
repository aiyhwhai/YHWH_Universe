// Account data export and deletion (B8).
//
// `export` returns everything the service holds about the signed-in pilot as
// one JSON document. `delete` removes the account and all of it, after the
// player types the confirmation phrase. Payment records are the one
// exception: a confirmed Wool purchase is kept with the pilot replaced by an
// anonymous tag, because it records a payment that happened (H4 decides how
// long it must be kept). Reports other people filed about the pilot stay open
// for moderation, tied to the one-way digest of the sign-in identity.
import { statements } from "./ledger.js";

export const dataOps = Object.freeze(["export", "delete"]);
export const DELETE_PHRASE = "delete my account";

const tables = {
  ledger:
    "SELECT seq,source,amount,bought,balance,ref,op,at FROM wool_ledger WHERE pilot=? ORDER BY seq",
  operations:
    "SELECT op,kind,ref,day,amount,answer,at FROM wool_ops WHERE pilot=? ORDER BY at",
  items: "SELECT item,count,source,at FROM wool_items WHERE pilot=?",
  medals: "SELECT medal,tier,time,score,at FROM pilot_medals WHERE pilot=?",
  friends: "SELECT friend,state,label,at FROM pilot_friends WHERE owner=?",
  shields: "SELECT target,kind,at FROM pilot_shields WHERE owner=?",
  reportsFiled:
    "SELECT target,reason,place,note,at,status FROM pilot_reports WHERE reporter=?",
  orders:
    "SELECT reference,wallet,wool,created,expires,status FROM wool_orders WHERE pilot=?",
  purchases:
    "SELECT signature,wallet,wool,raw,slot,at FROM wool_purchases WHERE pilot=?",
};

export async function accountData(db, profile, body, now, reply) {
  const s = statements(db);
  const pilot = profile.pilot;

  if (body.op === "export") {
    const names = Object.keys(tables);
    const [account, wool, save, prof, ...rest] = await s.run([
      s.q(
        "SELECT p.pilot,p.saved,(SELECT COUNT(*) FROM pilot_sessions WHERE pilot=p.pilot) AS sessions FROM pilots p WHERE p.pilot=?",
        pilot,
      ),
      s.head(pilot),
      s.q(
        "SELECT save,version,rev,device,body,previous,previous_at,updated FROM pilot_saves WHERE pilot=?",
        pilot,
      ),
      s.q(
        "SELECT code,social,adult,created FROM pilot_profiles WHERE pilot=?",
        pilot,
      ),
      ...names.map((n) => s.q(tables[n], pilot)),
      s.q("SELECT progress FROM pilots WHERE pilot=?", pilot),
    ]);
    const old = rest.pop()[0]?.progress;
    const parse = (t) => {
      try {
        return t ? JSON.parse(t) : null;
      } catch {
        return null;
      }
    };
    const cloud = save[0];
    const out = {
      format: "fleecefall-account-export",
      version: 1,
      exported: now,
      account: {
        ...account[0],
        provider: profile.provider,
        // Sign-in identities are stored only as one-way digests, so the export
        // cannot list wallet addresses or Google IDs, and neither can anyone else.
      },
      profile: prof[0] ?? null,
      wool: wool[0] ?? { balance: 0, bought: 0, revision: 0, carried: 0 },
      cloudSave: cloud
        ? {
            ...cloud,
            body: parse(cloud.body),
            previous: parse(cloud.previous),
          }
        : null,
      oldBackup: parse(old),
    };
    names.forEach((n, i) => (out[n] = rest[i]));
    for (const op of out.operations) op.answer = parse(op.answer);
    return reply(out);
  }

  if (body.op === "delete") {
    if (body.confirm !== DELETE_PHRASE)
      return reply({ error: "confirm", phrase: DELETE_PHRASE }, 400);
    const tag =
      "deleted-" +
      Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
    await s.run([
      s.q("UPDATE wool_purchases SET pilot=? WHERE pilot=?", tag, pilot),
      s.q("DELETE FROM wool_orders WHERE pilot=?", pilot),
      s.q("DELETE FROM wool_ledger WHERE pilot=?", pilot),
      s.q("DELETE FROM wool_accounts WHERE pilot=?", pilot),
      s.q("DELETE FROM wool_ops WHERE pilot=?", pilot),
      s.q("DELETE FROM wool_items WHERE pilot=?", pilot),
      s.q("DELETE FROM pilot_medals WHERE pilot=?", pilot),
      s.q("DELETE FROM pilot_saves WHERE pilot=?", pilot),
      s.q("DELETE FROM pilot_friends WHERE owner=?1 OR friend=?1", pilot),
      s.q("DELETE FROM pilot_shields WHERE owner=?1 OR target=?1", pilot),
      s.q("DELETE FROM pilot_reports WHERE reporter=?", pilot),
      // Reports about the pilot stay open for moderation, linked to the
      // one-way digest of the sign-in identity, so leaving and coming back
      // with the same wallet or Google account does not wipe them.
      s.q(
        "UPDATE pilot_reports SET target='gone:'||COALESCE((SELECT subject FROM pilots WHERE pilot=?1),?2) WHERE target=?1",
        pilot,
        tag,
      ),
      s.q("DELETE FROM pilot_profiles WHERE pilot=?", pilot),
      s.q("DELETE FROM pilot_sessions WHERE pilot=?", pilot),
      s.q("DELETE FROM pilots WHERE pilot=?", pilot),
    ]);
    return reply({ deleted: true });
  }
  return reply({ error: "operation" }, 400);
}
