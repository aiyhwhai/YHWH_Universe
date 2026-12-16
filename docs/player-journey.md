# Player journey, end to end

This maps what a player goes through in RocketSheep Odyssey, from opening the page to keeping their progress. Each step names the code that drives it and says whether it needs an external service. Paths are under `src/` unless noted. For the full specification see [PROJECT.md](../PROJECT.md).

**One backend.** Everything marked *Live Flock* talks to a single worker at `https://rocketsheep-live-flock.safepesto5.chatgpt.site` (base `/v1`, set in `session.js`). Its source is not yet in this repository, which began as an identical copy of `aiyhwhai/HWYH`. Rebuilding the full experience means rebuilding or redeploying that worker as well.

## At a glance

| Step | Main code | External dependency |
|---|---|---|
| 1. First launch | `index.html`, `app.js`, `game.js`, `graphics.js` | None. GitHub Pages only |
| 2. Sign-in (optional) | `accounts.js`, `session.js` | Live Flock `/v1/account`; Phantom wallet or Google Identity Services |
| 3. Hub and main loop | `game.js`, `world.js`, `kingdom.js`, `frontier.js`, `navigation.js`, `quests.js`, `progression.js` | None, except the market panel (DEX Screener) |
| 4. Arcade games | `arcade.js`, `festival.js`, `app.js` passport, one module per game | None for solo play |
| 5. Multiplayer | `flock.js`, `room.js`, `heats.js`, `chat.js`, `pool-table.js`, `screen-link.js` | Live Flock `/v1`, `/v1/pool`, `/v1/snooker`, `/v1/screen` |
| 6. Cloudspire and Aureus | `cloud-travel.js`, `cloudspire.js`, `access.js`, `audience.js`, `wishes.js` | Live Flock `/v1/account` (`aureus` op); Phantom; Solana RPC |
| 7. Saves | `app.js` (`save`/`snapshot`), `accounts.js` (backup) | Local only, unless the player uses cloud backup (Live Flock) |

## 1. First launch

1. `index.html` paints the title screen (`#intro`: **Play now**, **How to play**, **Meet Aureus**) before any module loads. An inline script queues the last button the player taps and replays it once `app.js` arrives, so a tap during a cold start is not lost. If the module graph fails it offers **Retry** (`?play&retry=…`).
2. `app.js` reads the local save (see step 7), restores the chosen pilot and options, then `boot()` lazily imports `game.js`, opens a WebGL 2 context through `graphics.js` and starts the scene. Failures are split into `files`, `context`, `scene` and `lost`, each with its own panel. `?safe=1` forces the lighter renderer. Without WebGL 2 the cinema, album and token panels still work.
3. URL parameters route straight into content after boot: `?play`, `?speed` (`=orbit`, `=island`), `?wallsheep`, `?pool`, `?cloudspire` (plus `#wish=…`), `?starwing`, `?festival`, `?account`, `?project=vivapath`. `universe.html` redirects to play mode.
4. Assets are vendored and served from Pages: Three.js r169, fonts, the GLB packs in `assets/` decoded by `atelier.js`. Module URLs carry content hashes refreshed by `node tests/versions.test.mjs --write`.

**Backend:** none. The game is static files on GitHub Pages.

## 2. Sign-in (optional)

1. **Sign in** in the header, or **Pilot account** in the menu, opens the account panel in `accounts.js`. Guests skip this entirely and keep progress on the device.
2. Phantom: `session.verifyPhantom()` connects the wallet, asks the worker for a `challenge`, builds the sign-in message locally, checks it matches, has the wallet sign it, then sends `verify`. No transaction is ever requested.
3. Google: the panel calls `options`; the button only appears if the worker has a `GOOGLE_CLIENT_ID` configured. The Google script loads from `accounts.google.com`.
4. The session token (64 hex) lives in `sessionStorage.rsPilotSession` for up to 12 hours. `who` restores it on reload, `logout` ends it. Signing in also gives the multiplayer room a stable, verified callsign (`room.js` `attach`).

**Backend:** Live Flock `POST /v1/account` (ops `options`, `challenge`, `verify`, `who`, `logout`). Phantom extension or app, or Google Identity Services.

## 3. Hub and main loop

1. **Play now** calls `visit(0)` and drops the player into the plaza. `game.js` owns input, camera, interaction targets and the animation loop; `motion.js` handles running, jumping, jetpack flight and edge recovery.
2. The world is built by `world.js` (landing set, rooms), `kingdom.js` (gardens, rainbow bridges), `frontier.js` and `districts.js` (outer islands, stadiums, shops), `cosmos.js` and `sky.js` (sky, planets). Island positions and walkable bounds are in `rules.js`.
3. The loop: walk or fly, talk to guides, collect starlights, crystals and eggs, then claim rewards. **Map** and the star chart come from `navigation.js`; **Missions** (22 quests) from `quests.js` and `objectives.js`; XP, credits and gear from `progression.js`. Every reward calls `earn()` then `save()` in `app.js`.
4. Pilots and the art album open from **Pilots** (`models.js` for the 3D cast).
5. WallSheep and the `$YHWH` panel read market data from DEX Screener (`market.js`, `tape.js` also uses GeckoTerminal). The Jupiter tower embeds `/exchange` on the Live Flock origin (`exchange.js`). None of this is needed to progress.

**Backend:** none for play. Optional reads from `api.dexscreener.com` and `api.geckoterminal.com`; optional Jupiter frame on the worker origin.

## 4. Arcade games

1. **Games** lists the activities (`arcade.js`), with events and chapters defined in `festival.js`. Each game has its own module, for example `tennis.js`/`court.js` (Sky Tennis), `aurora.js`/`circuit.js` (Rocket Circuit), `freestyle.js`/`breakers.js` (surf and snow), `starwing.js`, `capers.js`, `wild.js` (Wild Flock), `lyra.js`, `skyways.js` (Sky Mail, Comet Chase, Ring Rally), `velocity.js`/`motors.js` (Sheep for Speed).
2. Results come back to `app.js`, which awards XP and credits and records bests in the save. The **Arcade passport** (12 games) stores a `passport-<mode>` flag in `done` and pays 10 extra credits for the first qualifying clear of each.
3. Some games keep a few extra local keys: `rsWing1-<stage>` (Starwing), `rsStride:<id>` (activity counts).

**Backend:** none for solo play. Live heats and co-op go through multiplayer (step 5).

## 5. Multiplayer

1. **Live Flock room.** `flock.js` starts the room automatically when the player is in the world, unless they chose Solo (`localStorage.odysseySolo = "1"`). `room.js` keeps posting the player's position, pose and state to the worker and receives up to 12 guests. Presence expires after 11.5 s.
2. On top of presence: map markers for other pilots, text chat (`chat.js`), friendly challenges (Sky Tennis, Flock Duel, Lyra co-op via `friendly.js`), live arcade heats (`heats.js`, `heat-view.js`) and live Sheep for Speed races. Peer results are friendly comparisons; they never touch the cup records or inventory.
3. **Moonpool.** `moonpool.js` opens the club hub. Snooker (`snooker-view.js` and its modules, see `docs/moonpool.md`) plays the computer, practice and trick shots on the device and online frames through `/v1/snooker`, with its seat key in `sessionStorage.snookerSeat`. The 8-ball house table (`pool-table.js`, rules in `billiards.js`) uses the worker for seats, turns and shot resolution, and its seat key is held in `sessionStorage.moonSeat`. **Big screen** tab sharing uses WebRTC with signalling through `screen-link.js`.

**Backend:** Live Flock `POST /v1` (presence, chat, heats), `/v1/pool` (8-ball house table), `/v1/snooker` (online snooker), `/v1/screen` (spectator signalling). If the worker is down the room shows offline and solo play continues.

## 6. Cloudspire gating

1. Anyone can visit. **Meet Aureus** on the title screen, **Map** → **Cloudspire**, or `?cloudspire` flies the player to the island at 68 m (`cloud-travel.js` for coordinates and walkable deck, `cloudspire.js` for the scene and NPC).
2. Talking to Aureus opens `access.js` (`meetGuardian`). Using Aureus needs all of: a signed-in **Phantom** session (not Google), the same wallet still connected, and at least 1,000,000 $YHWH on Solana mainnet.
3. Each wish calls the worker's `aureus` op with the intent and patch. The worker checks the session, wallet binding and confirmed Token-2022 balance every time and nothing is cached. If the worker answers 402, the client looks up the wallet's token accounts directly on `api.mainnet-beta.solana.com` and retries once with those as candidates. The server still decides.
4. Approved wishes are validated by `wishes.js` (five settings: sky, weather, gardens, architecture, arches) and applied in `audience.js`. An optional on-device model is used only if the browser's Prompt API has one installed.

**Backend:** Live Flock `/v1/account` (sign-in and `aureus`), Phantom, and Solana mainnet RPC. Exploring the island needs none of these.

## 7. Saves

| Key | Where | Holds |
|---|---|---|
| `odyssey` | localStorage, `app.js` | Main save: `best`, `bag` (credits, gear, garage, per-pilot XP), `pilot`, `buddy`, `ghost`, `done` (missions, passport stamps), `trail`, `eco`, `still`, `options` |
| `odyssey.cloudspire.1` | localStorage, `wishes.js` | Cloudspire look and up to 12 undo steps |
| `odysseySolo`, `odysseyRadio`, `odysseyViva` | localStorage | Solo toggle, radio preference, VivaPath progress |
| `rsWing1-*`, `rsStride:*` | localStorage | Starwing records, activity counts |
| `rsPreviousGame` | localStorage, `accounts.js` | The local game from before the last restore, for Undo |
| `rsPilotSession`, `moonSeat` | sessionStorage | Account session token, house-table seat key |

1. Every progress change writes `odyssey` straight away. If storage is blocked the game keeps running for that visit and shows a warning. Clearing site data clears progress.
2. Cloud backup is manual and needs sign-in. **Back up this game** sends the snapshot (`save`), **Restore backup** fetches it (`restore`), keeps local display and control options, and reloads. Writes include the previous saved version, so a stale device gets a conflict instead of overwriting. **Delete cloud backup** uses `clear`. Concurrent devices are never merged automatically.

**Backend:** local by default. Cloud backup uses Live Flock `/v1/account`.

## What a full rebuild needs

- GitHub Pages (or any static host) for this repository.
- The Live Flock worker and its database, from the separate service project. It backs sign-in, backups, the multiplayer room, live heats, the house pool table, spectator signalling, the Jupiter frame and the Cloudspire check. `worker/billiards.js` there must match `src/billiards.js` here.
- A Google OAuth Web client ID on the worker, if Google sign-in is wanted, with `https://aiyhwhai.github.io` as an allowed origin.
- Public third parties that need no keys from this repo: Solana mainnet RPC, DEX Screener, GeckoTerminal, Jupiter, Phantom.

## Where the previous specs leave off

The release evidence, requirements register (R01–R40) and backlog (T01–T40) handed over with the last release describe this same commit (`0b486de`). The journey above is mostly built; the open edges are:

- **Trust.** No score or reward is server-authoritative yet (R17 partial, T08). Live results are friendly comparisons between local simulations.
- **Saves.** Cloud restore across two real devices has not been repeated end to end (R40, T06). Saves are editable by the player.
- **Devices.** Only emulated Chromium was tested; physical iOS, Android and low-end desktop runs are open (R39, T01).
- **Exchange.** Scope, provider matrix and a security review are open before any execution path grows (R23, T03–T05).
- **Shared play.** Each mode still needs its spectator, ghost, co-op and versus contract (T09–T12), plus room safety controls (T35).
