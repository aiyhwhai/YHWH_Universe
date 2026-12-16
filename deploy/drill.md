# Release and rollback drill on staging (A6, T40) and a real cloud restore (T06)

Run on 16 December 2026 against the staging environment (deploy/README.md), with a scripted player (`deploy/drill/player.js`) running in a page on the staging site through Cloudflare Browser Rendering, so every call carried the staging origin and went through the deployed Worker and database. Times are UTC.

| Time | Step | Result |
|---|---|---|
| 10:43 | **Release R1** `1cd67f0`: cloud build, 10 migrations applied to `live-flock-staging`, Worker version `a305fbc6`, site version at the same commit | Bundle SHA-256 `05cee260…bd8ba`, identical to `npm run build` on the same commit |
| 10:50:38 | **Player plays on R1**: a new Phantom-style pilot `11a4093b…` signs in and pushes a cloud save (`tufts = 41`, cloud version 1) | Pushed and read back |
| 10:50:38 | **Backup**: D1 Time Travel bookmark `00000003-00000075-00005143-25097f5e…` | Taken before the release |
| 10:53:17 | **Release R2** `34781e6` (server version `f0bb7857`, site version `f2e72d67`) | `/health` and `/__release` report `34781e6` |
| 10:53:28 | **Incident on R2**: the player's cloud save is overwritten with a bad copy (`tufts = 0`, cloud version 2) | Confirmed by a pull |
| 10:53:48 | **Rollback**: server and site redeployed at their previous versions (both back to `1cd67f0`) in **1.8 s**; database restored to the bookmark in **1.2 s** (the restore returned undo bookmark `00000004-ffffffff-00005143-d024273c…`) | |
| 10:54:20 | **Check**: the staging site serves `1cd67f0`; the same wallet signs in again and pulls its save | `tufts = 41`, cloud version 1; the D1 row agrees |
| 10:54:57 | **Roll forward** to R2 | `/health` reports `34781e6` |

Total time from incident to restored save: about 50 seconds, most of it the operator's.

## Rescue of newer saves (T40)

`tests/staging.py` §5 runs on every live check: on the staging copy, a save stamped with a newer schema (as a newer release would leave it) opens read-only with a notice, play continues, and the stored save stays byte for byte the same after play and a `pagehide`. A rollback of the game therefore never writes over progress made on a newer release; the cloud copy is guarded separately by the server's version check (a stale device's push is refused, `live-flock/testing/remote.mjs`).

## Real cloud restore (T06)

- **Server**: `remote.mjs` pushes a save from one device, signs the same wallet in as a second device, pulls the game back with server-owned items written in, refuses a stale push and undoes a replacement. Passed against staging from GitHub's runners (Live checks, PR 24).
- **Browser**: `tests/staging.py` §3 does it through the real game: a second browser signs in with the same wallet through the account panel, and Fleecefall restores the save id, the tutorial flag, the bought set piece and the server Wool balance.
- **Database**: the drill above restores a whole database to a bookmark and the save comes back.

## Production

Released at 10:55 from the same build (`34781e6`, bundle SHA-256 `05cee260…bd8ba`): 10 migrations applied to `live-flock-production`, Worker version `766cf70a`, first bookmark `00000001-0000002c-00005143-56c7872197a253ea…`. Checked from a page on the real game origin (`https://aiyhwhai.github.io`) in the desktop browser: Phantom-style sign-in with the text naming `https://aiyhwhai.github.io/YHWH_Universe/`, a cloud save pushed and read back, the Buy Wool desk answering 404, and the test account deleted again. `/health` reports `production 34781e6`.

## Lessons

- Worker rollbacks take effect in seconds; a `/health` read right after can still show the old release for a few seconds while the deployment propagates.
- Note the D1 bookmark *before* each release. Time Travel keeps 7 days on the free plan.
- A database restore rolls back every player, not one. For one player's save, the in-game *Undo* (30 days, `undo` op) is the right tool; use a database restore only for a bad migration or a release that damaged many saves.
