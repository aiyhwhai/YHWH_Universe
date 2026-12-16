// An in-memory stand-in for a Cloudflare D1 binding, for tests.
//
// It follows the parts of D1 the Worker relies on: `prepare(sql).bind(...)`,
// `?NNN` and `?` parameters, RETURNING rows, and `batch()` running its
// statements as one transaction that rolls back completely if any statement
// fails. `pause` lets a test hold every batch until it releases them, to make
// requests from two devices interleave on purpose.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const drizzle = resolve(fileURLToPath(new URL("../drizzle", import.meta.url)));

export function memoryD1({ migrations } = {}) {
  const sql = new DatabaseSync(":memory:");
  const files =
    migrations ??
    readdirSync(drizzle)
      .filter((f) => f.endsWith(".sql"))
      .sort();
  for (const f of files) sql.exec(readFileSync(resolve(drizzle, f), "utf8"));
  let gate = null;
  const stats = { batches: 0, failed: 0 };
  const run = (text, args) => {
    const statement = sql.prepare(
      text.replaceAll(/\?(\d+)/g, (_, n) => "$" + n),
    );
    const params = /\?\d/.test(text)
      ? [Object.fromEntries(args.map((a, i) => ["$" + (i + 1), a]))]
      : args;
    return statement.columns().length
      ? { results: statement.all(...params), success: true }
      : (statement.run(...params), { results: [], success: true });
  };
  const DB = {
    prepare(text) {
      return {
        bind: (...args) => ({ text, args }),
        text,
        args: [],
      };
    },
    async batch(statements) {
      if (gate) await gate;
      stats.batches++;
      sql.exec("BEGIN");
      try {
        const out = statements.map((s) => run(s.text, s.args));
        sql.exec("COMMIT");
        return out;
      } catch (error) {
        sql.exec("ROLLBACK");
        stats.failed++;
        throw new Error("D1_ERROR: " + error.message);
      }
    },
  };
  return {
    DB,
    sql,
    stats,
    // Hold every batch until the returned function is called.
    pause() {
      let release;
      gate = new Promise((r) => (release = r));
      return () => {
        gate = null;
        release();
      };
    },
  };
}
