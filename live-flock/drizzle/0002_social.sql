CREATE TABLE chatter (
 n INTEGER PRIMARY KEY AUTOINCREMENT,
 lobby INTEGER NOT NULL,
 sender TEXT NOT NULL,
 nonce TEXT NOT NULL,
 sent INTEGER NOT NULL,
 message TEXT NOT NULL,
 UNIQUE(sender, nonce)
);
--> statement-breakpoint
CREATE INDEX chat_live ON chatter(lobby,n);
--> statement-breakpoint
CREATE INDEX chat_expiry ON chatter(sent);
--> statement-breakpoint
CREATE TABLE signal (
 sender TEXT NOT NULL,
 recipient TEXT NOT NULL,
 epoch TEXT NOT NULL,
 target TEXT NOT NULL,
 sent INTEGER NOT NULL,
 packet TEXT NOT NULL,
 PRIMARY KEY (sender,recipient)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX signal_expiry ON signal(sent);
