CREATE TABLE IF NOT EXISTS snooker_tables (
 code TEXT PRIMARY KEY NOT NULL,
 version INTEGER NOT NULL,
 touched INTEGER NOT NULL,
 snapshot TEXT NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS snooker_tables_touched ON snooker_tables(touched);
