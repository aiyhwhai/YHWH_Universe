-- Age rules (L4 default), island visits and likes (G2), seasonal cups (F6),
-- Loomworks rooms and live heats (G6). docs/server/world.md explains them.
-- The declared birth month, as YYYY-MM. Set once; nothing finer is stored.
ALTER TABLE pilot_profiles ADD COLUMN birth TEXT;
--> statement-breakpoint
-- A declaration under 16, kept by the one-way digest of the sign-in identity
-- (pilots.subject), so that deleting the account and signing in again does
-- not lift it. Only the month is kept, and only until the player turns 16.
CREATE TABLE age_locks (
 subject TEXT PRIMARY KEY NOT NULL,
 birth TEXT NOT NULL,
 at INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
-- What a report is about, copied when it is made: the reported chat lines
-- (JSON), since room chat disappears from the server within 15 minutes.
ALTER TABLE pilot_reports ADD COLUMN evidence TEXT;
--> statement-breakpoint
-- One row per visitor per island per server day. liked: 0 or 1.
CREATE TABLE island_visits (
 owner TEXT NOT NULL,
 visitor TEXT NOT NULL,
 day INTEGER NOT NULL,
 liked INTEGER NOT NULL DEFAULT 0 CHECK (liked IN (0, 1)),
 at INTEGER NOT NULL,
 PRIMARY KEY (owner, visitor, day),
 CHECK (owner <> visitor)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX island_visits_visitor ON island_visits(visitor);
--> statement-breakpoint
-- Seasonal cup badges: cosmetic, one per pilot, season and district.
CREATE TABLE pilot_cups (
 pilot TEXT NOT NULL,
 season INTEGER NOT NULL,
 district TEXT NOT NULL,
 event TEXT NOT NULL,
 tier INTEGER NOT NULL CHECK (tier BETWEEN 1 AND 3),
 at INTEGER NOT NULL,
 PRIMARY KEY (pilot, season, district)
) WITHOUT ROWID;
--> statement-breakpoint
-- Loomworks: rooms joined only by invitation code.
CREATE TABLE loom_rooms (
 id TEXT PRIMARY KEY NOT NULL,
 code TEXT NOT NULL UNIQUE,
 owner TEXT NOT NULL,
 name TEXT NOT NULL,
 created INTEGER NOT NULL,
 -- The member showing a browser tab, view-only for everyone else.
 presenter TEXT,
 presenter_at INTEGER
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE loom_members (
 room TEXT NOT NULL,
 pilot TEXT NOT NULL,
 -- banned: removed by the owner, and cannot join again with the code.
 role TEXT NOT NULL CHECK (role IN ('owner', 'member', 'banned')),
 joined INTEGER NOT NULL,
 seen INTEGER NOT NULL,
 PRIMARY KEY (room, pilot)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX loom_members_pilot ON loom_members(pilot);
--> statement-breakpoint
CREATE TABLE loom_messages (
 n INTEGER PRIMARY KEY AUTOINCREMENT,
 room TEXT NOT NULL,
 pilot TEXT NOT NULL,
 nonce TEXT NOT NULL,
 text TEXT NOT NULL,
 at INTEGER NOT NULL,
 UNIQUE (pilot, nonce)
);
--> statement-breakpoint
CREATE INDEX loom_messages_room ON loom_messages(room, n);
--> statement-breakpoint
-- Directed WebRTC descriptions between two members of one room, short-lived.
CREATE TABLE loom_signals (
 room TEXT NOT NULL,
 sender TEXT NOT NULL,
 recipient TEXT NOT NULL,
 kind TEXT NOT NULL CHECK (kind IN ('voice', 'screen')),
 sdp TEXT NOT NULL,
 at INTEGER NOT NULL,
 PRIMARY KEY (room, sender, recipient, kind)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE loom_focus (
 id TEXT PRIMARY KEY NOT NULL,
 room TEXT NOT NULL,
 starter TEXT NOT NULL,
 minutes INTEGER NOT NULL CHECK (minutes IN (25, 50)),
 starts INTEGER NOT NULL,
 ends INTEGER NOT NULL
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX loom_focus_room ON loom_focus(room, ends);
--> statement-breakpoint
-- Who took part in a focus block, and in how many of its minutes they were
-- seen. A block pays only members present for most of it.
CREATE TABLE loom_focus_members (
 block TEXT NOT NULL,
 pilot TEXT NOT NULL,
 joined INTEGER NOT NULL,
 minutes INTEGER NOT NULL DEFAULT 0,
 last INTEGER NOT NULL,
 PRIMARY KEY (block, pilot)
) WITHOUT ROWID;
--> statement-breakpoint
-- Links to shared work pinned in a room (licence features, adults only).
CREATE TABLE loom_pins (
 room TEXT NOT NULL,
 url TEXT NOT NULL,
 pilot TEXT NOT NULL,
 at INTEGER NOT NULL,
 PRIMARY KEY (room, url)
) WITHOUT ROWID;
--> statement-breakpoint
-- Live heats (G6): the server holds the start, every checkpoint and the
-- finish order, on its own clock, as a replayable log.
CREATE TABLE heats (
 id TEXT PRIMARY KEY NOT NULL,
 code TEXT NOT NULL UNIQUE,
 host TEXT NOT NULL,
 event TEXT NOT NULL,
 checkpoints INTEGER NOT NULL CHECK (checkpoints BETWEEN 1 AND 64),
 created INTEGER NOT NULL,
 starts INTEGER,
 ends INTEGER
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE heat_racers (
 heat TEXT NOT NULL,
 pilot TEXT NOT NULL,
 joined INTEGER NOT NULL,
 cp INTEGER NOT NULL DEFAULT 0,
 last INTEGER NOT NULL,
 finish INTEGER,
 PRIMARY KEY (heat, pilot)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE heat_log (
 heat TEXT NOT NULL,
 pilot TEXT NOT NULL,
 cp INTEGER NOT NULL,
 at INTEGER NOT NULL,
 PRIMARY KEY (heat, pilot, cp)
) WITHOUT ROWID;
