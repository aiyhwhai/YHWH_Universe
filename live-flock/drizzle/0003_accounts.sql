CREATE TABLE pilot_challenges (
 nonce TEXT PRIMARY KEY NOT NULL,
 provider TEXT NOT NULL,
 issued INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX challenge_time ON pilot_challenges(issued);
--> statement-breakpoint
CREATE TABLE pilots (
 subject TEXT PRIMARY KEY NOT NULL,
 pilot TEXT NOT NULL UNIQUE,
 saved INTEGER NOT NULL DEFAULT 0,
 progress TEXT
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE pilot_sessions (
 digest TEXT PRIMARY KEY NOT NULL,
 pilot TEXT NOT NULL,
 provider TEXT NOT NULL,
 expires INTEGER NOT NULL,
 guest TEXT
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX session_expiry ON pilot_sessions(expires);
--> statement-breakpoint
CREATE UNIQUE INDEX session_guest ON pilot_sessions(guest);
