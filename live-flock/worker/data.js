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

// handOver (loom.js) for every room the pilot owns, once their own
// membership is gone.
function handOverAll(s, pilot) {
  const each = "(SELECT id FROM loom_rooms WHERE owner=?1)";
  return [
    s.q(
      `UPDATE loom_members SET role='owner' WHERE role='member' AND room IN ${each}
       AND joined||pilot=(SELECT MIN(x.joined||x.pilot) FROM loom_members x WHERE x.room=loom_members.room AND x.role='member')
       AND NOT EXISTS(SELECT 1 FROM loom_members y WHERE y.room=loom_members.room AND y.role='owner')`,
      pilot,
    ),
    s.q(
      `UPDATE loom_rooms SET owner=(SELECT pilot FROM loom_members WHERE room=loom_rooms.id AND role='owner')
       WHERE id IN ${each} AND EXISTS(SELECT 1 FROM loom_members WHERE room=loom_rooms.id AND role='owner')`,
      pilot,
    ),
    ...[
      ["loom_messages", "room"],
      ["loom_signals", "room"],
      ["loom_pins", "room"],
      ["loom_members", "room"],
      ["loom_rooms", "id"],
    ].map(([t, c]) => s.q(`DELETE FROM ${t} WHERE ${c} IN ${each}`, pilot)),
  ];
}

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
    "SELECT target,reason,place,note,evidence,at,status FROM pilot_reports WHERE reporter=?",
  orders:
    "SELECT reference,wallet,wool,created,expires,status FROM wool_orders WHERE pilot=?",
  purchases:
    "SELECT signature,wallet,wool,raw,slot,at FROM wool_purchases WHERE pilot=?",
  islandVisitsMade:
    "SELECT owner,day,liked,at FROM island_visits WHERE visitor=?",
  islandVisitsReceived:
    "SELECT visitor,day,liked,at FROM island_visits WHERE owner=?",
  cups: "SELECT season,district,event,tier,at FROM pilot_cups WHERE pilot=?",
  loomRooms:
    "SELECT r.id,r.name,m.role,m.joined FROM loom_members m JOIN loom_rooms r ON r.id=m.room WHERE m.pilot=?",
  loomMessages:
    "SELECT room,n,text,at FROM loom_messages WHERE pilot=? ORDER BY n",
  loomPins: "SELECT room,url,at FROM loom_pins WHERE pilot=?",
  focusBlocks:
    "SELECT f.room,f.id,f.minutes,f.starts,f.ends,m.minutes AS seen FROM loom_focus_members m JOIN loom_focus f ON f.id=m.block WHERE m.pilot=?",
  heats:
    "SELECT h.id,h.event,h.starts,h.ends,r.cp,r.finish FROM heat_racers r JOIN heats h ON h.id=r.heat WHERE r.pilot=?",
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
        "SELECT code,social,adult,birth,created FROM pilot_profiles WHERE pilot=?",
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
      // Visits and likes either way, cups, and everything in Loomworks rooms.
      // A room the pilot owned passes to its longest-standing member.
      s.q("DELETE FROM island_visits WHERE owner=?1 OR visitor=?1", pilot),
      s.q("DELETE FROM pilot_cups WHERE pilot=?", pilot),
      s.q("DELETE FROM loom_messages WHERE pilot=?", pilot),
      s.q("DELETE FROM loom_pins WHERE pilot=?", pilot),
      s.q("DELETE FROM loom_signals WHERE sender=?1 OR recipient=?1", pilot),
      s.q("DELETE FROM loom_focus_members WHERE pilot=?", pilot),
      s.q(
        "UPDATE loom_rooms SET presenter=NULL,presenter_at=NULL WHERE presenter=?",
        pilot,
      ),
      s.q("DELETE FROM loom_members WHERE pilot=?", pilot),
      ...handOverAll(s, pilot),
      s.q("UPDATE loom_focus SET starter=? WHERE starter=?", tag, pilot),
      // A heat not started yet: leave it as heat-leave does, handing the host
      // on, or removing it when nobody is left.
      s.q(
        "DELETE FROM heat_racers WHERE pilot=? AND heat IN (SELECT id FROM heats WHERE starts IS NULL)",
        pilot,
      ),
      s.q(
        "DELETE FROM heats WHERE starts IS NULL AND host=?1 AND NOT EXISTS(SELECT 1 FROM heat_racers WHERE heat=heats.id)",
        pilot,
      ),
      s.q(
        "UPDATE heats SET host=(SELECT r.pilot FROM heat_racers r WHERE r.heat=heats.id ORDER BY r.joined, r.pilot LIMIT 1) WHERE starts IS NULL AND host=?",
        pilot,
      ),
      // A heat that has started keeps its results for the others; the
      // pilot's place in it is kept under an anonymous tag.
      s.q("UPDATE heat_racers SET pilot=? WHERE pilot=?", tag, pilot),
      s.q("UPDATE heat_log SET pilot=? WHERE pilot=?", tag, pilot),
      s.q("UPDATE heats SET host=? WHERE host=?", tag, pilot),
      s.q("DELETE FROM pilot_profiles WHERE pilot=?", pilot),
      s.q("DELETE FROM pilot_sessions WHERE pilot=?", pilot),
      s.q("DELETE FROM pilots WHERE pilot=?", pilot),
    ]);
    return reply({ deleted: true });
  }
  return reply({ error: "operation" }, 400);
}
