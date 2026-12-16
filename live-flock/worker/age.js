// Age rules: players are 16 or older, and only adults (18) can buy Wool.
//
// The default the build list asks L4 to confirm: a player declares a birth
// month once, at the first feature that needs it. Only the month is stored.
// The age is counted from the end of that month, so nobody is treated as
// older than they can be. A declaration under 16 locks the account to export,
// deletion and sign-out. A declaration cannot be changed afterwards, so a
// refused player cannot simply try another year; support can reset it.
import { statements } from "./ledger.js";
import { profileOf } from "./social.js";

export const MIN_AGE = 16;
export const ADULT = 18;

// Whole years a person born in `birth` ("YYYY-MM") is sure to have reached.
export function ageOf(birth, now) {
  const m = /^(\d{4})-(\d{2})$/.exec(birth ?? "");
  if (!m) return null;
  const d = new Date(now);
  const months =
    d.getUTCFullYear() * 12 +
    d.getUTCMonth() -
    (Number(m[1]) * 12 + Number(m[2]) - 1);
  // Born on the last day of the month at the latest: a full extra month.
  return Math.floor((months - 1) / 12);
}

// The latest birth month ("YYYY-MM") of someone sure to be `years` old now.
export function youngestBirth(now, years) {
  const d = new Date(now);
  const latest = d.getUTCFullYear() * 12 + d.getUTCMonth() - years * 12 - 1;
  return (
    String(Math.floor(latest / 12)).padStart(4, "0") +
    "-" +
    String((latest % 12) + 1).padStart(2, "0")
  );
}

const validBirth = (v, now) => {
  const m = /^(\d{4})-(\d{2})$/.exec(typeof v === "string" ? v : "");
  if (!m) return false;
  const year = Number(m[1]),
    month = Number(m[2]);
  const today = new Date(now);
  return (
    month >= 1 &&
    month <= 12 &&
    year >= 1900 &&
    year * 12 + month <= today.getUTCFullYear() * 12 + today.getUTCMonth() + 1
  );
};

// Operations each age band may use. Anything else needs 16 and over.
// Attaching the game's room identity is allowed too: it is what lets the
// relay apply an under-16 pilot's limits to their room chat.
const always = ["who", "logout", "age", "export", "delete", "attach"];
// Saves, Wool and rewards work before a declaration, as they did before
// these rules, so an older game client keeps working.
const beforeDeclaring = [
  "options",
  "aureus",
  "save",
  "restore",
  "clear",
  "wool",
  "history",
  "claim",
  "spend",
  "carry",
  "pull",
  "push",
  "undo",
  "goals",
];
const adultsOnly = ["buy-quote", "buy-confirm", "loom-pin", "loom-unpin"];

/**
 * Whether `op` is allowed for this pilot. Returns null when it is, or the
 * refusal to send: { error, status }.
 */
export async function ageGate(db, pilot, op, now) {
  if (always.includes(op)) return null;
  const s = statements(db);
  let birth = null;
  try {
    // A read only: a pilot who never declared has no profile row to make.
    const [[row]] = await s.run([s.q(birthOf, pilot)]);
    birth = row?.birth ?? null;
  } catch (error) {
    // A database not yet migrated (0008) still serves the older operations.
    if (!beforeDeclaring.includes(op)) throw error;
  }
  const age = ageOf(birth, now);
  if (age === null)
    return beforeDeclaring.includes(op)
      ? null
      : { error: "age-required", status: 403 };
  if (age < MIN_AGE) return { error: "age", status: 403 };
  if (adultsOnly.includes(op) && age < ADULT)
    return { error: "adult", status: 403 };
  return null;
}

// The declared birth month, or one locked for the sign-in identity.
export const birthOf = `SELECT COALESCE(
    (SELECT birth FROM pilot_profiles WHERE pilot=?1),
    (SELECT l.birth FROM age_locks l JOIN pilots p ON p.subject=l.subject WHERE p.pilot=?1)
  ) AS birth`;
const band = (age) =>
  age >= ADULT ? "adult" : age >= MIN_AGE ? "16+" : "under-16";

// Under 16, social features go off, so others no longer find, list, visit or
// rank the pilot anywhere (friend codes, boards, cups, islands, friend lists).
const hide = (s, pilot, age) =>
  age < MIN_AGE
    ? [s.q("UPDATE pilot_profiles SET social=0 WHERE pilot=?", pilot)]
    : [];

export async function declareAge(db, pilot, body, now, reply) {
  const s = statements(db);
  await profileOf(s, pilot, now);
  const [[known]] = await s.run([s.q(birthOf, pilot)]);
  if (known.birth) {
    // A lock from an earlier account with this sign-in becomes this one's.
    await s.run([
      s.q(
        "UPDATE pilot_profiles SET birth=? WHERE pilot=? AND birth IS NULL",
        known.birth,
        pilot,
      ),
      ...hide(s, pilot, ageOf(known.birth, now)),
    ]);
    return reply({ age: band(ageOf(known.birth, now)), locked: true });
  }
  if (!validBirth(body.birth, now)) return reply({ error: "birth" }, 400);
  const age = ageOf(body.birth, now);
  await s.run([
    s.q(
      "UPDATE pilot_profiles SET birth=? WHERE pilot=? AND birth IS NULL",
      body.birth,
      pilot,
    ),
    ...hide(s, pilot, age),
    // Locks of players who have turned 16 since are no longer needed.
    s.q("DELETE FROM age_locks WHERE birth<=?", youngestBirth(now, MIN_AGE)),
    ...(age < MIN_AGE
      ? [
          s.q(
            "INSERT OR IGNORE INTO age_locks(subject,birth,at) SELECT subject,?2,?3 FROM pilots WHERE pilot=?1",
            pilot,
            body.birth,
            now,
          ),
        ]
      : []),
  ]);
  return reply({ age: band(age) });
}
