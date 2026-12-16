// Cloud copy of the v2 save (B6) and the choice when a guest's game meets an
// account's game (B7).
//
// One copy per pilot. Every accepted write raises `version`, and a write must
// name the version it was based on, so a device that missed a newer copy is
// told so and given that copy to merge, instead of overwriting it. A different
// game (another save `id`) is never replaced unless the player chose it, and
// the replaced copy is kept for 30 days so the choice can be undone.
//
// The server stores progress, never authority: the balance, owned items and
// medal verification are written into every copy it hands out from its own
// tables, whatever the device sent.
import { SCHEMA, limits, normalise, serialise } from "../../src/save/schema.js";
import { cloudCopy } from "../../src/save/merge.js";
import { grantItem, itemsFromRows } from "../../src/save/items.js";
import { statements } from "./ledger.js";

export const cloudOps = Object.freeze(["pull", "push", "undo"]);
export const UNDO_MS = 30 * 864e5;

const whole = (v) => Number.isSafeInteger(v) && v >= 0;
const device = (v) =>
  typeof v === "string" && /^d-[a-f0-9]{12}$/.test(v) ? v : null;

// The copy to hand to a device: the stored progress plus server truths.
function present(body, now, { head, items, medals }) {
  const save = normalise(JSON.parse(body), { now });
  save.wool = {
    local: 0,
    pending: [],
    server: {
      balance: head?.balance ?? 0,
      revision: head?.revision ?? 0,
      at: now,
    },
  };
  for (const id of itemsFromRows(items)) grantItem(save, id);
  const confirmed = new Map(medals.map((m) => [m.medal, m.tier]));
  for (const [id, m] of Object.entries(save.medals))
    m.verified = m.tier > 0 && (confirmed.get(id) ?? -1) >= m.tier;
  return save;
}

// What is stored: the device's progress, cleaned, with nothing it may not claim.
function stored(input, now) {
  if (!input || typeof input !== "object" || input.schema !== SCHEMA)
    return null;
  if (typeof input.id !== "string" || !/^s-[a-f0-9]{16}$/.test(input.id))
    return null;
  const save = normalise(input, { now });
  // Verification is the server's to give, on every read.
  for (const m of Object.values(save.medals)) m.verified = false;
  const text = serialise(cloudCopy(save));
  return text && { save, text };
}

export async function cloud(db, profile, body, now, reply) {
  const s = statements(db);
  const pilot = profile.pilot;
  const read = () =>
    s.run([
      s.q(
        "SELECT save,version,rev,device,body,previous,previous_at,updated FROM pilot_saves WHERE pilot=?",
        pilot,
      ),
      s.head(pilot),
      s.q("SELECT item,count FROM wool_items WHERE pilot=?", pilot),
      s.q("SELECT medal,tier FROM pilot_medals WHERE pilot=?", pilot),
    ]);
  const truths = ([, [head], items, medals]) => ({ head, items, medals });
  const copy = (row, facts) =>
    row && {
      version: row.version,
      save: present(row.body, now, facts),
      device: row.device,
      updated: row.updated,
      undo: !!row.previous && row.previous_at > now - UNDO_MS,
    };

  if (body.op === "pull") {
    const r = await read();
    const row = r[0][0];
    return reply(
      copy(row, truths(r)) ?? { version: 0, save: null, undo: false },
    );
  }

  if (!whole(body.base)) return reply({ error: "base" }, 400);

  if (body.op === "undo") {
    const r = await read();
    const row = r[0][0];
    if (!row?.previous || row.previous_at <= now - UNDO_MS)
      return reply({ error: "nothing-to-undo" }, 409);
    if (row.version !== body.base)
      return reply({ error: "stale", ...copy(row, truths(r)) }, 409);
    const prev = JSON.parse(row.previous);
    const [[done]] = await s.run([
      s.q(
        "UPDATE pilot_saves SET save=?,rev=?,body=previous,previous=body,previous_at=?,version=version+1,updated=? WHERE pilot=? AND version=? RETURNING version",
        prev.id,
        prev.rev,
        now,
        now,
        pilot,
        body.base,
      ),
    ]);
    if (!done) return reply({ error: "retry" }, 503);
    const after = await read();
    return reply(copy(after[0][0], truths(after)));
  }

  if (body.op === "push") {
    const next = stored(body.save, now);
    if (!next) return reply({ error: "save" }, 400);
    const r = await read();
    const row = r[0][0];
    const facts = truths(r);
    if (row && row.save !== next.save.id && body.replace !== true)
      return reply({ error: "other-game", ...copy(row, facts) }, 409);
    if ((row?.version ?? 0) !== body.base)
      return reply(
        { error: "stale", ...(copy(row, facts) ?? { version: 0, save: null }) },
        409,
      );
    const replacing = row && row.save !== next.save.id;
    const write = row
      ? s.q(
          `UPDATE pilot_saves SET save=?,rev=?,device=?,body=?,version=version+1,updated=?${
            replacing ? ",previous=body,previous_at=?" : ""
          } WHERE pilot=? AND version=? RETURNING version`,
          ...[
            next.save.id,
            next.save.rev,
            device(body.device),
            next.text,
            now,
            ...(replacing ? [now] : []),
            pilot,
            body.base,
          ],
        )
      : s.q(
          "INSERT INTO pilot_saves(pilot,save,version,rev,device,body,updated) VALUES(?,?,1,?,?,?,?) ON CONFLICT(pilot) DO NOTHING RETURNING version",
          pilot,
          next.save.id,
          next.save.rev,
          device(body.device),
          next.text,
          now,
        );
    const [[done]] = await s.run([write]);
    if (!done) {
      // Another device wrote in between. Hand back what it wrote.
      const again = await read();
      return reply(
        { error: "stale", ...copy(again[0][0], truths(again)) },
        409,
      );
    }
    return reply({
      version: done.version,
      updated: now,
      wool: {
        balance: facts.head?.balance ?? 0,
        revision: facts.head?.revision ?? 0,
        at: now,
      },
      bytes: next.text.length,
      limit: limits.bytes,
    });
  }
  return reply({ error: "operation" }, 400);
}
