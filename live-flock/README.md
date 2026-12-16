# RocketSheep Live Flock

Guest presence for https://aiyhwhai.github.io/HWYH/. The game contains the client. A short-lived per-tab capability can only write the matching row. This service accepts compact in-game states and fixed gestures. It holds no accounts, chat messages, purchases or progress. A room has 12 slots. The latest status is overwritten, inactive rows expire after 11.5 seconds and the next request sweeps expired rows. A leave request clears the position immediately. Guests self-report positions and friendly rally events, so the results must never authorize payouts or leaderboard entries.

Run node --test and npm run build followed by npm run validate. Apply the schema under drizzle before serving the Worker. Only the deployed game origin is enabled for browser access.

YouTube Planet visitors may join a shared channel across rooms. Only viewers at the island send the optional screen packet. The server stores one current video ID, Mix flag, sample position, timing, version and temporary conductor ID. It resets the broadcast to the supplied Mix after 25 seconds without viewers. Manual changes use an optimistic version check and a 4.5 second cooldown. A new viewer may supply clock samples after 8.5 seconds of silence. Audio, video, past links and credentials are never stored. Old clients omit the optional field and keep the original presence behavior.

## Optional pilot accounts

POST /v1/account accepts the game origin and text/plain JSON. Phantom signs a single-use message. The public Solana key and signed message are verified using Ed25519. Set GOOGLE_CLIENT_ID to a Google OAuth Web client ID with the game's JavaScript origin to enable the optional Google button. Google ID tokens must pass the issuer, audience, signature, nonce and expiration checks.

Sessions expire in 12 hours. The service stores digests of session secrets and provider identifiers, a random public callsign ID and the user's optional game snapshot. Guest sessions are still separate. The snapshot is a private convenience save, never a trusted score or financial record. Use node --test test.mjs accounts.test.mjs before publishing. The schema-only 0003 migration leaves the existing relay tables untouched.


## Wool ledger and cloud saves

The same endpoint holds the signed-in player's Wool balance, checks rewards before paying them, keeps one cloud copy of the v2 save and moves a guest's progress into the account at sign-in (build list B4 to B7). The balance is an append-only ledger whose chain the database enforces with triggers; prices and payouts come from the server's own tables in `../src/save/economy.js`, never from a request. No payment, signing or on-chain step exists here. Apply `drizzle/0006_wool.sql` before serving. `docs/save/ledger.md` in the repository root documents every operation.

`npm run build` now bundles `worker/` with the shared modules in `../src/save/` (scripts/build.mjs), and `npm run validate` runs a signed-in pilot through the bundle. Friends, safety tools, friend boards, account export and deletion, and the Buy Wool desk (off unless `WOOL_DESK=on` and `WOOL_RECEIVER` are set) are documented in `docs/server/social-and-desk.md`; apply `drizzle/0007_flock_social.sql` too. Run `node --test test.mjs accounts.test.mjs moon.test.mjs ledger.test.mjs social.test.mjs desk.test.mjs snooker.test.mjs`.

## Online snooker

POST /v1/snooker runs Moonpool snooker frames between two friends, with anyone else holding the table link watching. Ops are read, join, leave, strike, decide and again. The worker plays every stroke itself with `worker/snooker-table.js` (physics), `worker/snooker.js` (rules) and `worker/snooker-stroke.js`, which are copies of the game's files and must stay identical apart from import cache tags (the game's `tests/snooker-play.test.mjs` checks this). Seat keys are stored as digests. A stale revision is refused, a turn lasts two minutes, a seat is freed after 55 seconds without a heartbeat, and leaving resets the frame. Apply `drizzle/0008_snooker.sql` before serving. `snooker.test.mjs` covers seats, spectators, fouls and rematches.

`node scripts/dev-server.mjs [port]` serves the worker locally with an in-memory database and every migration applied, for browser tests.
