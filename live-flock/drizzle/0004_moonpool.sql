CREATE TABLE IF NOT EXISTS moon_tables (
 code TEXT PRIMARY KEY NOT NULL,
 version INTEGER NOT NULL,
 touched INTEGER NOT NULL,
 snapshot TEXT NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS moon_tables_touched ON moon_tables(touched);
