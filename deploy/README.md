# Deployments (build list A3 to A7)

Fleecefall's own server runs on Fred's Cloudflare account (`ai.yh.wh.ai@gmail.com`, account `72944bae9c5120bc4cef712a0fc5d41d`), on the free Workers plan. Nothing here costs money, uses a custom domain or touches DNS. The old Live Flock host (`rocketsheep-live-flock.safepesto5.chatgpt.site`) is not ours to change and keeps serving the HWYH site; this repository no longer calls it.

## What runs where

| Environment | Game | Live Flock server | Database (D1, western Europe) |
|---|---|---|---|
| **Production** | https://aiyhwhai.github.io/YHWH_Universe/ (GitHub Pages, `main`) | https://live-flock.rocketsheep.workers.dev | `live-flock-production` `5a51f7f4-1175-4862-a6ea-1fde66cbb479` |
| **Staging** | https://fleecefall-staging.rocketsheep.workers.dev (Worker `fleecefall-staging`, one pinned commit) | https://live-flock-staging.rocketsheep.workers.dev | `live-flock-staging` `41b2d4d2-77ef-437c-834f-b94a0bc5ede4` |
| Local | `python -m http.server` on localhost | staging (it allows localhost), or `live-flock/testing/local-flock.mjs` | in memory |

- **The game chooses its server by its own address** (`src/environments.js`): the public site uses production, the staging host and localhost use staging. Nothing in a link can change it.
- **Each server accepts only its own game's origin** (`live-flock/worker/site.js`, variables `GAME_URL`, `GAME_ORIGINS`, `ALLOW_LOCALHOST`). Production refuses localhost and staging; staging refuses the public site.
- **The Phantom sign-in text names the environment's game.** The game builds it from `environments.<name>.site`, the server from `GAME_URL`; `tests/deploy.test.mjs` keeps them equal.
- **`/health`** on each server answers `{ ok, environment, release }`; **`/__release`** on the staging site answers the commit it serves. Each staging page shows a yellow "Staging · release abc1234" strip.
- **The Buy Wool desk is off everywhere.** `WOOL_DESK` and `WOOL_RECEIVER` are not set; the live checks prove `desk` and `buy-quote` answer 404.
- **Sign-in is rate limited across isolates** by Cloudflare's rate limiter, bound as `RATE_LIMIT` (60 a minute per address; namespace 1002 on staging, 1001 in production; used by `worker/limits.js` from PR 23).
- **Secrets:** both servers hold a Cloudflare Realtime TURN key (`TURN_KEY_ID`, `TURN_KEY_API_TOKEN`; key "loomworks-voice", free tier of 1,000 GB a month, then $0.05/GB, approved by Fred) for Loomworks voice relay; the live checks prove it with `loom-ice` (`EXPECT_TURN`). Releases keep secrets (`keep_bindings`). No other secrets are set. Google sign-in stays hidden until a `GOOGLE_CLIENT_ID` secret is added (a Google OAuth web client with the game's origin); the holding check uses the public Solana RPC unless a `SOLANA_RPC_URL` secret is added.

Other things in the account, all made for this work: the `rocketsheep.workers.dev` subdomain, the `fleecefall-builds` KV namespace and the `fleecefall-builder` Worker (below).

## How a release is made

Releases go out from an exact commit of this public repository.

1. **Build in the cloud.** Write a request to the `fleecefall-builds` KV namespace under the key `request`:
   `{"id":"live-flock","sha":"<commit>","entry":"live-flock/worker/index.js","base":"live-flock","files":["live-flock/drizzle/0000_flock.sql", …every migration…, "deploy/staging-game/worker.js"]}`. A new migration file must be added to this list.
   Within a minute the `fleecefall-builder` Worker (`deploy/builder/worker.js`, a cron trigger) reads that commit from raw.githubusercontent.com, bundles it with the same code as `npm run build` (`live-flock/scripts/bundle.mjs`; `tests/deploy.test.mjs` proves the bytes match) and stores `build/<sha>/live-flock`. The builder has no address and no credentials.
2. **Release the server** with `deploy/api/release-server.js` (through the Cloudflare connector's `execute` tool, or any Cloudflare API client). It applies the migrations the database has not had, recording them in `d1_migrations` like wrangler does, uploads a new Worker version tagged with the commit and deploys it to 100%.
3. **Release the staging site**: deploy a new version of `fleecefall-staging`, with its code from the same build and its `RELEASE` variable set to the commit (`deploy/api/release-site.js`). The site reads that commit's files from raw.githubusercontent.com.
4. **Check it**: run the *Live checks* workflow (`.github/workflows/staging.yml`) by hand with the commit as `release`, or locally:
   `node live-flock/testing/remote.mjs https://live-flock-staging.rocketsheep.workers.dev https://fleecefall-staging.rocketsheep.workers.dev <commit>` and
   `python tests/staging.py https://fleecefall-staging.rocketsheep.workers.dev/ https://live-flock-staging.rocketsheep.workers.dev <commit>`.
5. **Production** follows only after staging passes: the same build, `release-server.js` with `environment = "production"`, then the live checks with `environment = production`. The production game updates when `main` changes (GitHub Pages).

**With wrangler instead** (needs an API token with Workers Scripts and D1 edit rights): `cd live-flock && npm run build && npx wrangler d1 migrations apply live-flock-staging --env staging --remote && npx wrangler deploy --env staging --var RELEASE:$(git rev-parse HEAD)`. `live-flock/wrangler.toml` holds the same settings as `release-server.js`.

## Rollback

- **Server or staging site**: deploy the previous version again. Every release is a Worker version tagged with its commit, so this is one call: `POST /accounts/<id>/workers/scripts/<script>/deployments` with `{ strategy: "percentage", versions: [{ version_id: <previous>, percentage: 100 }] }` (`deploy/api/rollback.js`), or *Deployments → Rollback* in the dashboard, or `wrangler rollback`. It takes effect in seconds.
- **Database**: D1 Time Travel keeps every change for 7 days on the free plan (30 on paid). Note a bookmark before each release (`GET /d1/database/<id>/time_travel/bookmark`); to restore, `POST /d1/database/<id>/time_travel/restore?bookmark=<b>` (or `wrangler d1 time-travel restore`). A restore also returns a bookmark of the state it replaced, so a restore can itself be undone. New tables from a newer migration are harmless to an older Worker, so a code rollback rarely needs a database restore.
- **Production game**: revert the merge on `main` (docs/handoff/README.md, Rollback).

## Drill record

See [drill.md](drill.md) for the release and rollback rehearsal on staging (A6, T40) and the real cloud restore (T06).
