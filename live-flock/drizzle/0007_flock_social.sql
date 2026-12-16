-- Friends (G1), safety tools (G8), friend boards (G4), account export and
-- deletion (B8) and the Buy Wool desk (H5, H7). docs/server/social-and-desk.md
-- explains every table.
CREATE TABLE pilot_profiles (
 pilot TEXT PRIMARY KEY NOT NULL,
 -- Friend code, 8 characters without look-alike letters. Can be changed.
 code TEXT NOT NULL UNIQUE,
 -- 0 turns every social feature off: not findable, not listed, no requests.
 social INTEGER NOT NULL DEFAULT 1 CHECK (social IN (0, 1)),
 -- Set only when L4's adult check passes. Nothing in this service sets it.
 adult INTEGER NOT NULL DEFAULT 0 CHECK (adult IN (0, 1)),
 created INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
-- One row per direction. state: sent, received or friends. label is a private
-- name the owner gives the friend, seen by the owner only.
CREATE TABLE pilot_friends (
 owner TEXT NOT NULL,
 friend TEXT NOT NULL,
 state TEXT NOT NULL CHECK (state IN ('sent', 'received', 'friends')),
 label TEXT,
 at INTEGER NOT NULL,
 PRIMARY KEY (owner, friend),
 CHECK (owner <> friend)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX pilot_friends_back ON pilot_friends(friend);
--> statement-breakpoint
-- Blocks and mutes, both private to their owner. kind: block or mute.
CREATE TABLE pilot_shields (
 owner TEXT NOT NULL,
 target TEXT NOT NULL,
 kind TEXT NOT NULL CHECK (kind IN ('block', 'mute')),
 at INTEGER NOT NULL,
 PRIMARY KEY (owner, target, kind),
 CHECK (owner <> target)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX pilot_shields_back ON pilot_shields(target);
--> statement-breakpoint
CREATE TABLE pilot_reports (
 id TEXT PRIMARY KEY NOT NULL,
 reporter TEXT NOT NULL,
 target TEXT NOT NULL,
 reason TEXT NOT NULL,
 place TEXT NOT NULL,
 note TEXT,
 at INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
 UNIQUE (reporter, target, reason, place)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX pilot_reports_target ON pilot_reports(target, status);
--> statement-breakpoint
CREATE INDEX pilot_reports_day ON pilot_reports(reporter, at);
--> statement-breakpoint
-- A price quote for buying Wool: the amount and a one-time reference key the
-- transfer must include. The client never reports an amount at confirmation.
CREATE TABLE wool_orders (
 reference TEXT PRIMARY KEY NOT NULL,
 pilot TEXT NOT NULL,
 wallet TEXT NOT NULL,
 wool INTEGER NOT NULL CHECK (wool > 0),
 created INTEGER NOT NULL,
 expires INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid', 'expired'))
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX wool_orders_pilot ON wool_orders(pilot, created);
--> statement-breakpoint
-- One credit per transaction signature, ever (trust rules, H5). Kept after an
-- account is deleted, with the pilot replaced, as the record of a payment.
CREATE TABLE wool_purchases (
 signature TEXT PRIMARY KEY NOT NULL,
 reference TEXT NOT NULL UNIQUE,
 pilot TEXT NOT NULL,
 wallet TEXT NOT NULL,
 wool INTEGER NOT NULL CHECK (wool > 0),
 raw TEXT NOT NULL,
 slot INTEGER NOT NULL,
 at INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX wool_purchases_pilot ON wool_purchases(pilot, at);
