// Server Wool ledger (B4), server-checked rewards (B5) and guest carry-over (B7).
//
// The balance of a signed-in pilot lives here and only here; the save holds a
// display copy. Every change is one append-only row in `wool_ledger`, and the
// database triggers in drizzle/0006_wool.sql refuse a row that does not extend
// the previous one exactly, so no code path can fork or overdraw a balance.
//
// Each write follows the same pattern: read a snapshot, decide in JavaScript,
// then write everything in one D1 batch (a transaction) that also asserts the
// snapshot is still current. If another request got in first the batch rolls
// back and the decision is made again from fresh data.
import {
  dayOf,
  weekOf,
  payouts,
  ceilings,
  bounds,
  practice,
  finishPay,
  item,
} from "../../src/save/economy.js";
import { freeVehicles } from "../../src/save/catalog.js";
import {
  goalsOfDay,
  goalOfWeek,
  dailyGoals,
  weeklyGoals,
  lightGoals,
  LIGHT_GOAL,
  weekStart,
  seasonOf,
  cupOf,
} from "../../src/save/goals.js";
import { isKey, medalKey } from "../../src/save/schema.js";

export const woolOps = Object.freeze([
  "wool",
  "history",
  "claim",
  "spend",
  "carry",
]);

const opId = (v) => typeof v === "string" && /^[a-z0-9-]{8,40}$/.test(v);
const whole = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
const attempts = 4;
// Share of a Loomworks focus block a member must be seen for to be paid.
export const focusShare = 0.8;

export function statements(db) {
  const q = (sql, ...args) => db.prepare(sql).bind(...args);
  return {
    q,
    // Run a batch and return each statement's rows.
    async run(list) {
      return (await db.batch(list)).map((r) => r.results ?? []);
    },
    // Add a row that the CHECK on wool_asserts refuses unless `cond` holds.
    assert: (cond, ...args) =>
      q(`INSERT INTO wool_asserts(ok) SELECT 0 WHERE NOT (${cond})`, ...args),
    account: (pilot, now) =>
      q(
        "INSERT OR IGNORE INTO wool_accounts(pilot,updated) VALUES(?,?)",
        pilot,
        now,
      ),
    head: (pilot) =>
      q(
        "SELECT balance,bought,revision,carried FROM wool_accounts WHERE pilot=?",
        pilot,
      ),
  };
}
const empty = { balance: 0, bought: 0, revision: 0, carried: 0 };

// Ledger rows for one decision, chained onto `state`, which they update.
function chain(s, pilot, state, now) {
  const rows = [];
  return {
    rows,
    add(source, amount, ref, op) {
      if (!amount) return;
      let bought = 0;
      if (source === "bought") bought = amount;
      if (source === "spent")
        // Earned and carried Wool is spent first, bought Wool last.
        bought = -Math.max(0, -amount - (state.balance - state.bought));
      state.revision++;
      state.balance += amount;
      state.bought += bought;
      rows.push(
        s.q(
          "INSERT INTO wool_ledger(pilot,seq,source,amount,bought,balance,ref,op,at) VALUES(?,?,?,?,?,?,?,?,?)",
          pilot,
          state.revision,
          source,
          amount,
          bought,
          state.balance,
          ref,
          op,
          now,
        ),
      );
    },
  };
}

// Run `decide` against fresh reads until its batch commits.
async function settle(s, read, decide) {
  for (let i = 1; ; i++) {
    const snapshot = await s.run(read());
    const plan = decide(snapshot);
    if (!plan.write?.length) return plan.answer;
    try {
      await s.run(plan.write);
      return plan.answer;
    } catch (error) {
      if (i === attempts) throw error;
    }
  }
}

const view = (h) => ({ balance: h.balance, revision: h.revision });

export async function wool(db, profile, body, now, reply) {
  const s = statements(db);
  const pilot = profile.pilot;
  const op = body.op;

  if (op === "wool") {
    const [h, items] = await s.run([
      s.head(pilot),
      s.q(
        "SELECT item,count,source FROM wool_items WHERE pilot=? ORDER BY item",
        pilot,
      ),
    ]);
    const head = h[0] ?? empty;
    return reply({
      ...view(head),
      bought: head.bought,
      carried: head.carried,
      carryLimit: ceilings.carried,
      items,
      at: now,
    });
  }

  if (op === "history") {
    // Newest first, 50 rows a page. Pass the last seq seen as `before`.
    const before = whole(body.before, 1, Number.MAX_SAFE_INTEGER)
      ? body.before
      : Number.MAX_SAFE_INTEGER;
    const [rows] = await s.run([
      s.q(
        "SELECT seq,source,amount,balance,ref,at FROM wool_ledger WHERE pilot=? AND seq<? ORDER BY seq DESC LIMIT 50",
        pilot,
        before,
      ),
    ]);
    return reply({ rows, more: rows.length === 50 });
  }

  if (op === "spend") return spend(s, pilot, body, now, reply);
  if (op === "claim") return claim(s, pilot, body, now, reply);
  if (op === "carry") return carry(s, pilot, body, now, reply);
  return reply({ error: "operation" }, 400);
}

// ---------------------------------------------------------------- spending

async function spend(s, pilot, body, now, reply) {
  const entry = item(body.item);
  if (
    !opId(body.id) ||
    !entry ||
    !whole(body.revision, 0, Number.MAX_SAFE_INTEGER)
  )
    return reply({ error: "spend" }, 400);
  const needsVehicle = entry.kind === "part" && entry.vehicle;
  const answer = await settle(
    s,
    () => [
      s.head(pilot),
      s.q("SELECT answer FROM wool_ops WHERE pilot=? AND op=?", pilot, body.id),
      s.q(
        "SELECT item,count FROM wool_items WHERE pilot=? AND item IN (?,?)",
        pilot,
        entry.key,
        needsVehicle ? "vehicle/" + entry.vehicle : entry.key,
      ),
    ],
    ([[h], [done], owned]) => {
      const head = h ?? empty;
      if (done)
        return { answer: { ...JSON.parse(done.answer), repeated: true } };
      const fail = (error, status) => ({
        answer: { error, status, ...view(head) },
      });
      if (head.revision !== body.revision) return fail("stale", 409);
      const has = (key) => owned.find((r) => r.item === key)?.count ?? 0;
      const current = has(entry.key);
      if (entry.kind === "piece") {
        // Island pieces are bought one copy at a time, in order.
        if (current !== entry.count - 1)
          return fail(current >= entry.count ? "owned" : "count", 409);
      } else if (entry.ranked) {
        // Vehicle parts and gear go up one rank at a time; a part needs its vehicle.
        if (entry.kind === "part") {
          const free = Object.values(freeVehicles).includes(entry.vehicle);
          if (!free && !has("vehicle/" + entry.vehicle))
            return fail("vehicle", 409);
        }
        if (current !== entry.count - 1)
          return fail(current >= entry.count ? "owned" : "rank", 409);
      } else if (current) return fail("owned", 409);
      if (head.balance < entry.price) return fail("funds", 402);
      const state = { ...head };
      const ledger = chain(s, pilot, state, now);
      ledger.add("spent", -entry.price, entry.id, body.id);
      const result = {
        spent: entry.price,
        item: entry.id,
        owned: entry.count,
        balance: state.balance,
        revision: state.revision,
      };
      return {
        answer: result,
        write: [
          s.assert(
            "(SELECT count FROM wool_items WHERE pilot=? AND item=?) IS ?",
            pilot,
            entry.key,
            current || null,
          ),
          ...ledger.rows,
          s.q(
            "INSERT INTO wool_items(pilot,item,count,source,at) VALUES(?,?,?,'bought',?) ON CONFLICT(pilot,item) DO UPDATE SET count=excluded.count,source='bought',at=excluded.at",
            pilot,
            entry.key,
            entry.count,
            now,
          ),
          s.q(
            "INSERT INTO wool_ops(pilot,op,kind,ref,day,amount,answer,at) VALUES(?,?,'spend',?,?,?,?,?)",
            pilot,
            body.id,
            entry.id,
            dayOf(now),
            -entry.price,
            JSON.stringify(result),
            now,
          ),
        ],
      };
    },
  );
  const { status = 200, ...rest } = answer;
  return reply(rest, status);
}

// ---------------------------------------------------------------- rewards

const optional = (v, lo, hi) =>
  v === null || v === undefined || whole(v, lo, hi);
// A result is possible when its numbers are in range, and a medal needs one.
function checkResult(ref, r) {
  if (!r || typeof r !== "object") return null;
  const tier = r.tier ?? 0,
    time = r.time ?? null,
    score = r.score ?? null;
  if (
    !whole(tier, 0, 3) ||
    !optional(time, bounds.minTime, bounds.maxTime) ||
    !optional(score, 0, bounds.maxScore) ||
    (tier > 0 && time === null && score === null)
  )
    return null;
  const target = bounds.targets[ref];
  let earned = tier;
  if (target) {
    // With targets set (D6), the server decides the tier and the game's claim
    // can only lower it.
    const value = target.by === "time" ? time : score;
    const reached =
      value === null
        ? 0
        : target.tier.filter((t) =>
            target.by === "time" ? value <= t : value >= t,
          ).length;
    earned = Math.min(tier, reached);
  }
  return { tier: earned, time, score };
}

async function claim(s, pilot, body, now, reply) {
  const list = body.claims;
  if (
    !Array.isArray(list) ||
    !list.length ||
    list.length > ceilings.claimsPerRequest
  )
    return reply({ error: "claims" }, 400);
  const day = dayOf(now),
    week = weekOf(now);
  const ids = list.map((c) => c?.id).filter(opId);
  const answers = await settle(
    s,
    () => [
      s.head(pilot),
      s.q(
        "SELECT op,answer FROM wool_ops WHERE pilot=? AND op IN (SELECT value FROM json_each(?))",
        pilot,
        JSON.stringify(ids),
      ),
      s.q(
        "SELECT kind,ref,COUNT(*) AS n,COALESCE(SUM(amount),0) AS wool FROM wool_ops WHERE pilot=? AND day=? GROUP BY kind,ref",
        pilot,
        day,
      ),
      s.q(
        "SELECT op FROM wool_ledger WHERE pilot=? AND (op='tutorial' OR op LIKE 'bonus/%' OR op=? OR op=? OR op LIKE ?)",
        pilot,
        "weekly/" + week,
        "light/" + week,
        `daily/${day}/%`,
      ),
      s.q(
        "SELECT medal,tier,time,score FROM pilot_medals WHERE pilot=?",
        pilot,
      ),
      s.q(
        "SELECT COUNT(*) AS n FROM wool_ops WHERE pilot=? AND day=?",
        pilot,
        day,
      ),
      // Loomworks focus blocks the claims name that this pilot took part in,
      // with their minutes in them, and whether each was claimed already.
      s.q(
        `SELECT f.id,f.ends,f.minutes AS need,m.minutes AS got,
           EXISTS(SELECT 1 FROM wool_ops o WHERE o.pilot=?1 AND o.kind='focus' AND o.ref=f.id) AS claimed
         FROM loom_focus f JOIN loom_focus_members m ON m.block=f.id AND m.pilot=?1
         WHERE f.id IN (SELECT value FROM json_each(?2))`,
        pilot,
        JSON.stringify(
          list.filter((c) => c?.kind === "focus").map((c) => c.ref),
        ),
      ),
      // This week's accepted finishes, for daily and weekly goals (F5).
      s.q(
        "SELECT ref,day,COALESCE(json_extract(answer,'$.run'),0) AS tier FROM wool_ops WHERE pilot=? AND kind='finish' AND day>=? AND json_extract(answer,'$.status')<>'practice'",
        pilot,
        weekStart(week),
      ),
    ],
    ([
      [h],
      done,
      today,
      paid,
      medalRows,
      [{ n: opsToday }],
      blockRows,
      weekRows,
    ]) => {
      const head = h ?? empty;
      const state = { ...head };
      const ledger = chain(s, pilot, state, now);
      const first = new Map(done.map((d) => [d.op, JSON.parse(d.answer)]));
      const once = new Set(paid.map((p) => p.op));
      const medals = new Map(medalRows.map((m) => [m.medal, m]));
      const count = (kind, ref) =>
        today.filter(
          (t) => t.kind === kind && (ref === undefined || t.ref === ref),
        );
      const blocks = new Map(blockRows.map((b) => [b.id, { ...b }]));
      const runs = weekRows.map((r) => ({
        game: r.ref.split("/")[0],
        tier: r.tier,
        day: r.day,
      }));
      const season = seasonOf(now);
      // Whether a goal is complete on the server's records, this batch included.
      const complete = (table, id, from) =>
        table[id].progress(
          runs.filter((r) => r.day >= from && !practice.includes(r.game)),
        ) >= table[id].need;
      const tally = {
        finishWool: count("finish").reduce((a, t) => a + t.wool, 0),
        finishes: new Map(count("finish").map((t) => [t.ref, t.n])),
        daily: paid.filter((p) => p.op.startsWith(`daily/${day}/`)).length,
        // Focus units (25 minutes each) paid today.
        focus: Math.round(
          count("focus").reduce((a, t) => a + t.wool, 0) / payouts.focus,
        ),
      };
      const write = [];
      const touched = new Set();
      const record = (c, kind, ref, amount, answer) => {
        write.push(
          s.q(
            "INSERT INTO wool_ops(pilot,op,kind,ref,day,amount,answer,at) VALUES(?,?,?,?,?,?,?,?)",
            pilot,
            c.id,
            kind,
            ref,
            day,
            amount,
            JSON.stringify(answer),
            now,
          ),
        );
        return answer;
      };
      // Goals are decided after everything else in the request, so finishes
      // sent with a goal's claim count towards it whatever their order.
      const goal = (c) =>
        c?.kind === "daily" || c?.kind === "weekly" || c?.kind === "light";
      const results = new Array(list.length);
      list.forEach((c, i) => {
        if (!goal(c)) results[i] = decide(c);
      });
      list.forEach((c, i) => {
        if (goal(c)) results[i] = decide(c);
      });
      function decide(c) {
        if (!c || !opId(c.id) || touched.has(c.id))
          return { id: c?.id ?? null, status: "invalid" };
        touched.add(c.id);
        if (first.has(c.id)) return { ...first.get(c.id), repeated: true };
        const kind = c.kind,
          ref = c.ref ?? "";
        if (kind === "finish") return finish(c, ref);
        if (kind === "tutorial")
          return single(c, "tutorial", "tutorial", payouts.tutorial);
        if (kind === "daily") {
          if (!isKey(ref)) return { id: c.id, status: "invalid" };
          const key = `daily/${day}/${ref}`;
          // Only today's goals, and only once the server's records show them
          // done. Neither answer is stored, so the claim can be sent again.
          if (!goalsOfDay(day).includes(ref))
            return { id: c.id, status: "not-today" };
          if (!once.has(key) && !complete(dailyGoals, ref, day))
            return { id: c.id, status: "not-done" };
          if (!once.has(key)) {
            if (tally.daily >= ceilings.dailyGoals)
              return record(c, kind, ref, 0, {
                id: c.id,
                status: "capped",
                wool: 0,
              });
            tally.daily++;
          }
          return single(c, kind, key, payouts.daily, ref);
        }
        if (kind === "weekly") {
          if (!isKey(ref)) return { id: c.id, status: "invalid" };
          if (ref !== goalOfWeek(week))
            return { id: c.id, status: "not-this-week" };
          if (
            !once.has("weekly/" + week) &&
            !complete(weeklyGoals, ref, weekStart(week))
          )
            return { id: c.id, status: "not-done" };
          return single(c, kind, "weekly/" + week, payouts.weekly, ref);
        }
        if (kind === "light") {
          if (ref !== LIGHT_GOAL) return { id: c.id, status: "invalid" };
          if (
            !once.has("light/" + week) &&
            !complete(lightGoals, ref, weekStart(week))
          )
            return { id: c.id, status: "not-done" };
          return single(c, kind, "light/" + week, payouts.light, ref);
        }
        if (kind === "focus") {
          if (typeof ref !== "string" || !/^[a-f0-9]{24}$/.test(ref))
            return { id: c.id, status: "invalid" };
          const block = blocks.get(ref);
          // Not a block this pilot took part in: final, nothing stored.
          if (!block) return { id: c.id, status: "not-found" };
          // Not over yet: nothing stored, the game asks again later.
          if (block.ends > now) return { id: c.id, status: "not-done" };
          if (block.claimed)
            return record(c, kind, ref, 0, {
              id: c.id,
              status: "done",
              wool: 0,
            });
          block.claimed = 1;
          // Seen for most of the block, or it pays nothing.
          if (block.got < Math.ceil(block.need * focusShare))
            return record(c, kind, ref, 0, {
              id: c.id,
              status: "absent",
              wool: 0,
            });
          // 2,500 Wool for each 25 minutes, up to the day's ceiling.
          const units = Math.min(
            block.need / 25,
            Math.max(0, ceilings.focusBlocks - tally.focus),
          );
          tally.focus += units;
          const pay = units * payouts.focus;
          ledger.add("earned", pay, "focus", "focus/" + ref);
          return record(c, kind, ref, pay, {
            id: c.id,
            status: pay ? "paid" : "capped",
            wool: pay,
          });
        }
        return { id: c.id, status: "invalid" };
      }

      // A reward paid at most once per player (tutorial) or per period.
      function single(c, kind, key, pay, ref = "") {
        const fresh = !once.has(key);
        if (fresh) {
          once.add(key);
          ledger.add("earned", pay, kind, key);
        }
        return record(c, kind, ref, fresh ? pay : 0, {
          id: c.id,
          status: fresh ? "paid" : "done",
          wool: fresh ? pay : 0,
        });
      }

      function finish(c, ref) {
        if (!medalKey(ref)) return { id: c.id, status: "invalid" };
        const game = ref.split("/")[0];
        const result = checkResult(ref, c.result);
        if (!result) return { id: c.id, status: "invalid" };
        if (practice.includes(game))
          return record(c, "finish", ref, 0, {
            id: c.id,
            status: "practice",
            wool: 0,
          });
        // Payout: halves after the fifth finish of the event today, stops after
        // the thirtieth, and never takes the day past the finish ceiling.
        const n = tally.finishes.get(ref) ?? 0;
        tally.finishes.set(ref, n + 1);
        let pay = finishPay(game, result.tier);
        if (n >= ceilings.paidFinishes) pay = 0;
        else if (n >= ceilings.fullFinishes) pay = Math.floor(pay / 2);
        pay = Math.max(
          0,
          Math.min(pay, ceilings.finishWoolPerDay - tally.finishWool),
        );
        tally.finishWool += pay;
        ledger.add("earned", pay, ref, c.id);
        // The confirmed medal keeps the best of each figure.
        const before = medals.get(ref);
        const best = {
          medal: ref,
          tier: Math.max(before?.tier ?? 0, result.tier),
          time:
            result.time !== null &&
            (before?.time == null || result.time < before.time)
              ? result.time
              : (before?.time ?? null),
          score:
            result.score !== null &&
            (before?.score == null || result.score > before.score)
              ? result.score
              : (before?.score ?? null),
        };
        medals.set(ref, best);
        write.push(
          s.q(
            "INSERT INTO pilot_medals(pilot,medal,tier,time,score,at) VALUES(?,?,?,?,?,?) ON CONFLICT(pilot,medal) DO UPDATE SET tier=excluded.tier,time=excluded.time,score=excluded.score,at=CASE WHEN excluded.tier>tier THEN excluded.at ELSE at END",
            pilot,
            ref,
            best.tier,
            best.time,
            best.score,
            now,
          ),
        );
        // First time the game reaches each tier pays a bonus, keyed by player,
        // game and tier, never by claim.
        let bonus = 0;
        for (let t = 1; t <= result.tier; t++) {
          const key = `bonus/${game}/${t}`;
          if (once.has(key)) continue;
          once.add(key);
          bonus += payouts.firstMedal[t];
          ledger.add(
            "earned",
            payouts.firstMedal[t],
            `medal/${game}/${t}`,
            key,
          );
        }
        runs.push({ game, tier: result.tier, day });
        // A medal in this season's cup game of its district keeps the best
        // as a badge (F6). It pays nothing.
        const cup = result.tier ? cupOf(game, season) : null;
        if (cup)
          write.push(
            s.q(
              "INSERT INTO pilot_cups(pilot,season,district,event,tier,at) VALUES(?,?,?,?,?,?) ON CONFLICT(pilot,season,district) DO UPDATE SET tier=excluded.tier,event=excluded.event,at=excluded.at WHERE excluded.tier>tier",
              pilot,
              season,
              cup,
              ref,
              result.tier,
              now,
            ),
          );
        return record(c, "finish", ref, pay, {
          id: c.id,
          status: pay || !finishPay(game, result.tier) ? "paid" : "capped",
          wool: pay,
          bonus,
          medal: best,
          // This run's own tier, which goals count (F5).
          run: result.tier,
          ...(cup ? { cup } : {}),
        });
      }

      if (!write.length && !ledger.rows.length) return { answer: results };
      return {
        answer: results,
        write: [
          s.account(pilot, now),
          // Nothing this decision read may have changed since.
          s.assert(
            "(SELECT COUNT(*) FROM wool_ops WHERE pilot=? AND day=?) = ?",
            pilot,
            day,
            opsToday,
          ),
          s.assert(
            "COALESCE((SELECT revision FROM wool_accounts WHERE pilot=?),0) = ?",
            pilot,
            head.revision,
          ),
          ...ledger.rows,
          ...write,
        ],
      };
    },
  );
  const [h] = await s.run([s.head(pilot)]);
  return reply({ results: answers, ...view(h[0] ?? empty) });
}

// ---------------------------------------------------------------- carry-over

// Move a guest save's Wool and owned items into the account (B7). Items are
// carried first, then Wool, all against one lifetime ceiling per account, so a
// new or edited guest save gains nothing past it. What does not fit stays on
// the device, still the player's in solo play.
async function carry(s, pilot, body, now, reply) {
  const save = body.save;
  if (
    typeof save !== "string" ||
    !/^s-[a-f0-9]{16}$/.test(save) ||
    !whole(body.rev, 0, Number.MAX_SAFE_INTEGER) ||
    !whole(body.wool, 0, 1e12) ||
    !Array.isArray(body.items) ||
    body.items.length > 400
  )
    return reply({ error: "carry" }, 400);
  const key = `carry/${save}/${body.rev}`;
  const answer = await settle(
    s,
    () => [
      s.head(pilot),
      s.q("SELECT answer FROM wool_ops WHERE pilot=? AND op=?", pilot, key),
      s.q("SELECT item,count FROM wool_items WHERE pilot=?", pilot),
    ],
    ([[h], [done], ownedRows]) => {
      const head = h ?? empty;
      if (done)
        return { answer: { ...JSON.parse(done.answer), repeated: true } };
      const owned = new Map(ownedRows.map((r) => [r.item, r.count]));
      let budget = ceilings.carried - head.carried;
      const moved = [],
        kept = [],
        upserts = [];
      const seen = new Set();
      for (const id of body.items) {
        const entry = item(id);
        if (!entry) {
          // Not sold by the server yet (no F2 price): it stays in the save.
          if (typeof id === "string" && id.length <= 80) kept.push(id);
          continue;
        }
        if (seen.has(entry.key)) continue;
        // A part comes over only with its vehicle, owned or carried before it.
        if (
          entry.kind === "part" &&
          !Object.values(freeVehicles).includes(entry.vehicle) &&
          !owned.has("vehicle/" + entry.vehicle)
        ) {
          kept.push(id);
          continue;
        }
        seen.add(entry.key);
        const have = owned.get(entry.key) ?? 0;
        if (have >= entry.count) continue;
        // Value of what is new to the account: for parts and gear, every rank above the
        // one already owned.
        let value = 0;
        for (let r = have + 1; r <= entry.count; r++)
          value += entry.ranked
            ? item(`${entry.key}/${r}`).price
            : entry.price;
        if (value > budget) {
          kept.push(id);
          continue;
        }
        budget -= value;
        owned.set(entry.key, entry.count);
        moved.push(id);
        upserts.push([entry.key, entry.count, value]);
      }
      const wool = Math.min(body.wool, Math.max(0, budget));
      const value = upserts.reduce((a, u) => a + u[2], 0) + wool;
      const state = { ...head };
      const ledger = chain(s, pilot, state, now);
      ledger.add("carried", wool, "save/" + save, key);
      const result = {
        carried: wool,
        excess: body.wool - wool,
        items: moved,
        kept,
        value,
        carryLeft: ceilings.carried - head.carried - value,
        balance: state.balance,
        revision: state.revision,
      };
      return {
        answer: result,
        write: [
          s.account(pilot, now),
          s.assert(
            "(SELECT carried FROM wool_accounts WHERE pilot=?) = ?",
            pilot,
            head.carried,
          ),
          ...ledger.rows,
          s.q(
            "UPDATE wool_accounts SET carried=carried+? WHERE pilot=?",
            value,
            pilot,
          ),
          ...upserts.map(([k, n]) =>
            s.q(
              "INSERT INTO wool_items(pilot,item,count,source,at) VALUES(?,?,?,'carried',?) ON CONFLICT(pilot,item) DO UPDATE SET count=MAX(count,excluded.count)",
              pilot,
              k,
              n,
              now,
            ),
          ),
          s.q(
            "INSERT INTO wool_ops(pilot,op,kind,ref,day,amount,answer,at) VALUES(?,?,'carry',?,?,?,?,?)",
            pilot,
            key,
            save,
            dayOf(now),
            wool,
            JSON.stringify(result),
            now,
          ),
        ],
      };
    },
  );
  return reply(answer);
}
