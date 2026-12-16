# Architecture and protocol reference

How RocketSheep Fleecefall, the classic game and the Live Flock server fit together in `aiyhwhai/YHWH_Universe`, as of 16 December 2026 on PR 11's branch. It describes the code, not plans. Where a part lives in another open PR, that PR is named.

## 1 · The pieces

```
                         GitHub Pages (static, no build step)
 ┌──────────────────────────────────────────────────────────────────────────┐
 │  /              RocketSheep Odyssey, the classic game (default)           │
 │                 index.html → src/game.js, src/app.js …                    │
 │  /fleecefall/   RocketSheep Fleecefall (PR 11)                            │
 │                 index.html → fleecefall/src/main.js                       │
 │                 sw.js (offline copy, Fleecefall pages only)               │
 │  src/save/      shared save, economy and cloud code (game and server)     │
 └───────────────┬──────────────────────────────────┬───────────────────────┘
                 │ localStorage                     │ HTTPS, text/plain JSON
                 ▼                                  ▼
        "fleecefall.save" (v2)            Live Flock worker (Cloudflare Worker + D1)
        "odyssey" (classic save)          /v1  /v1/account  /v1/pool  /v1/screen
        "rsPilotSession" (tab)            live-flock/worker/*.js, migrations in drizzle/
                                                    │
 WallSheep only: api.dexscreener.com (read-only GET, loaded on arrival)
```

- **No build step.** Every file is an ES module served as is. `tests/versions.test.mjs --write` stamps every import with `?v=<content hash>`; a changed file changes the address of everything that imports it, so browsers and the offline copy never mix versions.
- **Three.js r169**, one bundled file at `assets/three.module.min.js`. GLTFLoader is vendored in `fleecefall/vendor/` and loads only when `fleecefall/models.json` lists a model.
- **The classic game stays the default** at `/`. Fleecefall opens classic games with `../?open=<key>&from=fleecefall`; the classic game shows a *My island* button back. Only keys on `src/classic-links.js` are accepted, and none of them buy, spend, equip, claim or change settings.

## 2 · Fleecefall client modules

| Module | Role |
|---|---|
| `main.js` | Start-up, worlds (`enter`), HUD, panels, settings, share links, test hook `window.fleecefall` |
| `engine.js` | Renderer, sky, lights, frame loop, frame-time ring buffer, slow-frame fallback to pixel ratio 1 |
| `input.js` | Keyboard, mouse, touch, gamepad, rebinding (`bindable`), pinch |
| `player.js` | The sheep: walk, run, jump, jetpack, edge recovery flip |
| `worlds.js` | Home island (`buildHome`) and district hubs (`buildHub`) |
| `wallsheep.js` | WallSheep district, its gate helpers, price board and panels |
| `market.js` | Price feed, states, cache and venue links. **Only loaded by `import()` on arrival in WallSheep** |
| `starmap.js` | The star map scene, pins, cards, fly and warp |
| `builder.js` | Island builder: tray, ghost, place, move, store, undo |
| `intro.js` | Opening cinematic and tutorial |
| `rules.js` | Pure game rules: medal sync from the classic save, ranks, builder rules, growth, tufts |
| `data.js` | Pure data: games, districts, destinations, pieces, ranks, economy numbers |
| `online.js`, `social.js` | Session pick-up, cloud sync, Flock, safety tools, boards, account data |
| `audio.js` | Synthesised sounds and their visual cues (`cues`) |
| `diagnostics.js` | Opt-in local diagnostics |
| `strings.js`, `strings/pt-PT.js` | `t()`, language choice, European Portuguese |
| `ui.js` | DOM helpers, toasts, panels, prompts |
| `models.js` | Every model by stable name (`make("ff.…")`), GLB overrides |

`index.html` preloads every module in `main.js`'s static import graph (a test keeps the list exact). `market.js` is deliberately outside that graph; a test fails if it, the feed host, a venue host or the token mint enters it.

## 3 · The save

- **Key** `fleecefall.save` in `localStorage`, schema v2 (`src/save/schema.js`, documented in `docs/save/save-v2.md`). `normalise()` accepts anything and returns a valid save; unknown fields are dropped. The classic `odyssey` save is migrated on first load (`src/save/migrate.js`, 1 old credit = 1,000 Wool, zero stays zero) and re-read on every start and on `storage` events so classic medals come home (`syncClassic`).
- **Fleecefall's own section** is `save.fleecefall` (tufts, piece ids, tutorial time, visits) and flags in `save.flags` (`opening`, `tutorial`, `first-launch`, `visited-<id>`, `wallsheep` for the WallSheep opt-in).
- **Device-only settings** (`settings`): sound, camera, graphics (`auto`, `full`, `phone`), reduced motion, contrast, text scale, hints, `captions`, `diagnostics`, `language`, key bindings. They are never uploaded.
- **Other device keys**: `fleecefallMarket` (last good price reading, WallSheep only), `fleecefallDiagnostics` (errors, only while diagnostics are on), `rsPilotSession` in `sessionStorage` (the classic sign-in's session for this tab).
- **Rescue.** A save that can't be read is kept under `fleecefall.save.unreadable` before a fresh one starts; a newer-version save opens read-only.

## 4 · Server protocol (Live Flock worker)

All calls are `POST` with a `text/plain` JSON body (no CORS preflight) from the game's origin only. Size caps: 128 KB on `/v1/account`, 26 KB elsewhere. The endpoint is `src/session.js`; A3/A4 move it to Fred's own deployment.

### `/v1/account` (`{ op, session, … }`)

| Group | Ops | Reference |
|---|---|---|
| Sign-in | `options`, `challenge`, `verify` (Phantom Ed25519 signature or Google ID token), `logout`, `who`, `attach` (guest token), `aureus` (read-only holding check) | `worker/accounts.js`, `live-flock/README.md` |
| Wool ledger | `wool`, `history`, `spend { item, revision }`, `claim { claims[] }`, `carry` | `worker/ledger.js`, `docs/save/ledger.md` |
| Cloud save | `pull`, `push { save, revision }`, `undo` | `worker/cloud.js`, `docs/save/ledger.md` |
| Flock and safety | `me`, `social`, `code-reset`, `friends`, `friend-add`, `friend-accept`, `friend-remove`, `friend-label`, `block`, `mute`, `unblock`, `unmute`, `shields`, `report`, `board` | `worker/social.js`, `docs/server/social-and-desk.md` |
| Account data | `export`, `delete` (typed phrase) | `worker/data.js` |
| Buy Wool desk | `desk`, `buy-quote`, `buy-confirm`, `receipts`. **Off** unless `WOOL_DESK=on` and `WOOL_RECEIVER` are set; still needs H3, H4, H6 and L4 | `worker/desk.js` |

Rules that hold across all of them (`docs/save/trust-rules.md`):

1. A request never carries an amount or a price. The server reads prices and payouts from `src/save/economy.js`, the same file the game reads.
2. The ledger is append-only; database triggers refuse a row that does not extend the head revision by exactly one or that takes a balance below zero. `(pilot, op)` is unique, so retries apply once.
3. A reward is a claim with a stable id; the server pays it once and only when its own checks pass.
4. No endpoint moves Wool, items or prizes between players (B9).
5. Errors are plain codes (`stale`, `funds`, `owned`, `rank`, `signed-out` …) that the client turns into sentences.

### `/v1`, `/v1/pool`, `/v1/screen`

Guest presence for rooms of 12 (positions, gestures, rally events, self-reported so never trusted for payouts), the Moonpool house table, and watch-together screen sync. See `live-flock/README.md`. PR 12 adds `POST /v1/snooker` (server plays every stroke with the shared physics); PR 13 adds age rules, visits, goals, cups, Loomworks rooms and live heats (`docs/server/world.md` in that PR) and migration `0008_world.sql`. **Both PR 12 and PR 13 add a migration numbered 0008**; whichever merges second must be renumbered.

### WallSheep market feed (client only)

`GET https://api.dexscreener.com/token-pairs/v1/solana/<mint>`, falling back to `latest/dex/tokens/<mint>`. 6.7 s timeout, `credentials: "omit"`, `referrerPolicy: "no-referrer"`. The deepest Solana pool whose base token is the mint and whose price and liquidity are positive is used. States: loading, live (< 2 min), delayed (2–15 min, refresh failing), stale (> 15 min), unavailable. No other market host is called; no wallet API exists in Fleecefall.

## 5 · Offline copy (`fleecefall/sw.js`)

- Scope `/fleecefall/`. Same-origin GETs only; other hosts always go to the network.
- Files with `?v=` are cache-first (their address changes when their content does). Older versions of the same path are dropped when the page reports what it loaded.
- The Fleecefall page is network-first with the saved copy as fallback.
- Fonts, images, JSON and GLB without a version are network-first.
- `?nosw` skips registration (used for load measurements).

## 6 · Tests and CI

| Workflow | What it runs |
|---|---|
| `verify.yml` (Verify) | `node --check` on sources, every `tests/*.test.mjs` (361 on PR 11), the Live Flock tests, the worker bundle and `validate` |
| `browser.yml` (Browser suites) | Playwright Python suites in shards, one suite at a time per shard; `tests/fleecefall.py` runs in the fourth shard |

Details and the latest results are in [README.md](README.md#test-evidence).
