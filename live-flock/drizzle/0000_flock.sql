CREATE TABLE flock (
 id TEXT PRIMARY KEY NOT NULL,
 lobby INTEGER NOT NULL,
 seq INTEGER NOT NULL,
 seen INTEGER NOT NULL,
 snapshot TEXT
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX flock_live ON flock(lobby,seen);
--> statement-breakpoint
CREATE INDEX flock_expiry ON flock(seen);
