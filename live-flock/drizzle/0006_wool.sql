-- Wool ledger, server-checked rewards and cloud saves (build list B4 to B7).
-- docs/save/ledger.md explains every table. The ledger is append-only: the
-- balance of a pilot is the balance written on its newest row, and the
-- triggers below refuse any row that does not follow the previous one exactly.
CREATE TABLE wool_accounts (
 pilot TEXT PRIMARY KEY NOT NULL,
 balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
 -- The part of the balance that was bought. Spent last, refunded exactly.
 bought INTEGER NOT NULL DEFAULT 0 CHECK (bought >= 0 AND bought <= balance),
 -- Sequence number of the newest ledger row. Clients send it with a spend.
 revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
 -- Lifetime value carried over from guest saves, Wool and items together.
 carried INTEGER NOT NULL DEFAULT 0 CHECK (carried >= 0),
 updated INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE wool_ledger (
 pilot TEXT NOT NULL,
 seq INTEGER NOT NULL,
 source TEXT NOT NULL CHECK (source IN ('earned', 'carried', 'bought', 'spent', 'refunded')),
 amount INTEGER NOT NULL CHECK (amount <> 0 AND ((source = 'spent') = (amount < 0))),
 -- Change to the bought part of the balance made by this row.
 bought INTEGER NOT NULL DEFAULT 0,
 balance INTEGER NOT NULL CHECK (balance >= 0),
 -- What the row is for: an item, an event, a goal or a save.
 ref TEXT NOT NULL,
 -- The operation that wrote the row. Unique, so nothing is applied twice.
 op TEXT NOT NULL,
 at INTEGER NOT NULL,
 PRIMARY KEY (pilot, seq),
 UNIQUE (pilot, op)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TRIGGER wool_ledger_chain BEFORE INSERT ON wool_ledger
WHEN NEW.seq IS NOT (SELECT revision + 1 FROM wool_accounts WHERE pilot = NEW.pilot)
 OR NEW.balance IS NOT (SELECT balance + NEW.amount FROM wool_accounts WHERE pilot = NEW.pilot)
 OR (SELECT bought + NEW.bought FROM wool_accounts WHERE pilot = NEW.pilot) NOT BETWEEN 0 AND NEW.balance
BEGIN
 SELECT RAISE(ABORT, 'wool-chain');
END;
--> statement-breakpoint
CREATE TRIGGER wool_ledger_head AFTER INSERT ON wool_ledger
BEGIN
 UPDATE wool_accounts
 SET balance = NEW.balance, bought = bought + NEW.bought, revision = NEW.seq, updated = NEW.at
 WHERE pilot = NEW.pilot;
END;
--> statement-breakpoint
CREATE TRIGGER wool_ledger_frozen BEFORE UPDATE ON wool_ledger
BEGIN
 SELECT RAISE(ABORT, 'wool-append-only');
END;
--> statement-breakpoint
-- Every reward claim, spend and carry-over, with the answer first given, so a
-- repeated request gets the same answer and changes nothing.
CREATE TABLE wool_ops (
 pilot TEXT NOT NULL,
 op TEXT NOT NULL,
 kind TEXT NOT NULL,
 ref TEXT NOT NULL,
 -- Server day (whole days since 1970, UTC) the operation was decided on.
 day INTEGER NOT NULL,
 amount INTEGER NOT NULL,
 answer TEXT NOT NULL,
 at INTEGER NOT NULL,
 PRIMARY KEY (pilot, op)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX wool_ops_day ON wool_ops(pilot, day, kind, ref);
--> statement-breakpoint
-- Things owned through the server: bought with server Wool or carried over.
-- count is 1 for a vehicle, the rank for a vehicle part, the number owned for
-- an island piece.
CREATE TABLE wool_items (
 pilot TEXT NOT NULL,
 item TEXT NOT NULL,
 count INTEGER NOT NULL CHECK (count > 0),
 source TEXT NOT NULL CHECK (source IN ('bought', 'carried')),
 at INTEGER NOT NULL,
 PRIMARY KEY (pilot, item)
) WITHOUT ROWID;
--> statement-breakpoint
-- Medals confirmed by the server. The best of each.
CREATE TABLE pilot_medals (
 pilot TEXT NOT NULL,
 medal TEXT NOT NULL,
 tier INTEGER NOT NULL CHECK (tier BETWEEN 0 AND 3),
 time INTEGER,
 score INTEGER,
 at INTEGER NOT NULL,
 PRIMARY KEY (pilot, medal)
) WITHOUT ROWID;
--> statement-breakpoint
-- One cloud copy of the v2 save per pilot. version rises by one on every
-- accepted write; a write must name the version it was based on.
CREATE TABLE pilot_saves (
 pilot TEXT PRIMARY KEY NOT NULL,
 save TEXT NOT NULL,
 version INTEGER NOT NULL CHECK (version > 0),
 rev INTEGER NOT NULL,
 device TEXT,
 body TEXT NOT NULL,
 -- The copy a player chose to replace, kept so the choice can be undone.
 previous TEXT,
 previous_at INTEGER,
 updated INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
-- A batch adds a row here to assert a condition. The CHECK refuses the row,
-- which rolls back the whole batch, so a write never lands on stale reads.
CREATE TABLE wool_asserts (
 ok INTEGER NOT NULL CHECK (ok = 1)
);
