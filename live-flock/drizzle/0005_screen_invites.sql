-- Opaque connection descriptions only. The video travels directly between browsers.
CREATE TABLE screen_invites(
  id TEXT PRIMARY KEY,
  controller TEXT NOT NULL,
  offer TEXT NOT NULL,
  answer TEXT,
  expires INTEGER NOT NULL
);
CREATE INDEX screen_expiry ON screen_invites(expires);
