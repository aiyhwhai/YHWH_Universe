# Wool ledger, checked rewards, cloud sync and guest sign-in

Build list tasks B4 to B7. This is the reference for the server half of Wool and saves in the Live Flock worker, and for the game module that talks to it. It follows the [trust rules](trust-rules.md) and builds on [save schema v2](save-v2.md).

**Status.** Code and tests only. Nothing is deployed, the live game does not call any of it yet, and no payment, signing or on-chain step exists anywhere in it. Migration `0006_wool.sql` must be applied before the worker is served (A3).

| Task | Done when (build list) | Where |
|---|---|---|
| B4 Server Wool ledger | Each signed-in player has a server balance with revision checks; no double spend in tests | `live-flock/worker/ledger.js`, `live-flock/drizzle/0006_wool.sql` |
| B5 Server-checked rewards | Medals and Wool payouts named in B3 are confirmed by the server before crediting | `live-flock/worker/ledger.js`, `src/save/economy.js` |
| B6 Automatic cloud sync | Signed-in saves sync on change, show "synced", and handle a stale device without data loss (T06) | `src/save/cloud.js`, `src/save/merge.js`, `live-flock/worker/cloud.js` |
| B7 Guest to account upgrade | A guest who signs in keeps all local progress | `src/save/cloud.js`, carry-over in `ledger.js` |

## How the pieces fit

```
game ──── src/save/cloud.js ───── POST /v1/account { op, session, … } ───── worker/accounts.js
           │  merge.js  items.js                                              ├─ ledger.js   wool, history, claim, spend, carry
           │  economy.js (same tables as the server)                          └─ cloud.js    pull, push, undo
           └─ store.js (handle.write / handle.replace)                         D1: wool_* tables, pilot_medals, pilot_saves
```

The worker shares `src/save/` with the game: the server cleans every uploaded save with the same `normalise` the game uses, and prices and payouts come from one file. `live-flock/scripts/build.mjs` bundles those modules into the single worker file, each in its own scope, and `npm run validate` now runs a signed-in pilot through the ledger and cloud save against the bundle itself.

## B4: the ledger

One row per change in `wool_ledger`: pilot, sequence number, source (`earned`, `carried`, `bought`, `spent`, `refunded`), signed amount, running balance, the item or event it was for, and the operation that wrote it. `wool_accounts` holds the head: balance, the bought part of it, the revision (the newest sequence number) and the lifetime carried total.

The database itself keeps the ledger honest, whatever the worker code does:

- A trigger refuses any row whose sequence is not exactly the head's revision plus one, or whose running balance is not the head's balance plus its amount, or that takes the balance or the bought part below zero. So two requests can never both extend the same revision: one batch commits and the other rolls back.
- Rows can't be updated. `(pilot, op)` is unique, so an operation is applied at most once.
- Every write is one D1 batch (a transaction) that first asserts the data it decided on is unchanged, and is decided again from fresh data if not.

**Spending** (`op: "spend"`, `{ id, item, revision }`). The device names the item and the revision it last saw, never a price. The server refuses a stale revision (409 `stale`, with the current balance and revision), an item already owned (`owned`), a part rank out of order (`rank`), a part for a vehicle not owned (`vehicle`) and a balance that is too low (402 `funds`). Earned and carried Wool is spent before bought Wool (choice 3 in the trust rules). The answer is stored with the operation id: sending the same spend again, after a lost answer for example, returns the first answer and charges nothing.

**What the server sells today.** Paid vehicles (`vehicle/<id>`) and vehicle part ranks (`part/<vehicle>/<slot>/<rank>`), at today's candy-credit prices times 1,000, so a full six-part build costs 336,000 Wool, as in the economy draft. `ledger.test.mjs` checks the table against `src/paddock.js`. Island set pieces (`piece/<id>/<n>`, the nth copy, up to 99) sell at the prices in `islandPieces` in `src/save/catalog.js`, which the Fleecefall builder shows too; copies are bought in order, so a repeat answers `owned` and a gap answers `count`. Rocket parts, outfits and gear need catalogue IDs and prices from F2 before they can be bought with server Wool; `item()` in `src/save/economy.js` is the one place to add them.

**Reading** (`op: "wool"`): balance, revision, bought part, carried total and limit, and owned items. `op: "history"` pages the ledger newest first, 50 rows at a time, for a Wool history or receipts screen (H7).

## B5: rewards the server checks

The game queues each reward in `wool.pending` with a unique id; signed-in, nothing is paid locally. `op: "claim"` sends up to 50 at a time. Each comes back `paid`, `capped`, `done` (a once-only reward already paid), `practice`, `absent` (a focus block not attended), `not-found` (a focus block the pilot was not in) or `invalid`, and the game drops it from the queue. `not-done`, `not-today` and `not-this-week` are not stored. The game keeps a `not-done` claim and sends it again at the next sync, and drops the other two. The amount is always the server's: an `amount` in a claim is ignored.

| Claim | Pays | Limits |
|---|---|---|
| `finish`, ref `game/event`, `result { tier, time, score }` | Short game 1,000 / 1,500 / 2,500 / 4,000 by tier; flagship 3,000 / 5,000 / 8,000 / 12,000 | Halves after the 5th finish of one event in a day, nothing after the 30th, and at most 300,000 Wool from finishes a day. Practice games pay nothing |
| first medal bonus (automatic with a finish) | 5,000 / 10,000 / 20,000 the first time a game reaches bronze / silver / gold | Once per player, game and tier: 35,000 a game, 525,000 across the 15 |
| `tutorial` | 10,000 | Once per player |
| `daily`, ref goal ID | 5,000 | One of today's three goals, once each, when the server's finishes show it done (F5, `docs/server/world.md`) |
| `weekly`, ref goal ID | 50,000 | This week's goal, once, when the server's finishes show it done |
| `light`, ref `finish-10` | 15,000 | The smaller weekly goal (10 finishes, the same every week), once a week, when the server's finishes show it done |
| `focus`, ref Loomworks block | 2,500 per 25 minutes | A finished block the pilot was seen in for 80% of it; four 25-minute units a day |

The day is the server's UTC day and the week starts on Monday, so changing the device clock gains nothing. Flagships are Fleece Speed, Cloud Court, Comet Wing, Lyra's Lantern, Wild Flock and Moonpool Snooker.

**Medals.** A finish result is checked before anything is paid: a time under 3 seconds, a score over a billion or a medal tier with neither a time nor a score is `invalid`. The server keeps the best tier, time and score per event in `pilot_medals`; that record is what makes a medal `verified`, both in the claim answer and in every save the server hands out. A device can't upload a verified medal: the server clears the flag and sets it again from its own records. When D6 sets medal targets, they go into `bounds.targets` in `src/save/economy.js` and the server then decides the tier itself, using the game's tier only to lower it.

## B6: cloud sync

`createCloud({ handle, storage, send })` in `src/save/cloud.js` wraps `handle.write`, so any change the game saves is uploaded two seconds later, batched. `cloud.state.status` is what the sync badge shows:

| Status | Meaning |
|---|---|
| `guest` | Not signed in. Everything is local, as today |
| `connecting`, `syncing` | Talking to the server |
| `synced` | The cloud holds this device's game; `lastSynced` says when |
| `offline` | No network. Play continues; retries back off from 5 seconds to 5 minutes, and `cloud.online()` retries at once |
| `choose` | A guest's game met a different game on the account (B7). `state.choice` has both summaries |
| `signed-out` | The session expired. Sign in again; nothing is lost |
| `error` | Something else, in `state.error`. The next change or `flush()` tries again |

The server keeps one copy per pilot in `pilot_saves`, with a `version` that rises on every accepted upload. An upload must name the version it was based on.

**A stale device.** If another device uploaded first, the server answers 409 `stale` with its copy. The device merges and uploads again; nothing is overwritten. `mergeSaves` unites everything that counts as progress (owned items, the best tier, time and score of every medal, caught sheep, Lyra keys, island stage, flags) and settles choices that can't be combined (the sheep worn, island layout, paint, active vehicle) three-way, against the last copy both sides agreed on, so a choice changed on only one device keeps that change. Each device keeps its own settings, local Wool and reward queue.

**Server truths.** Every copy the server hands out carries its ledger balance in `wool.server`, the items it holds for the pilot and medal verification from its records, whatever was uploaded. Uploads leave out `settings`, local Wool and the reward queue, and are capped at the save budget of 96 KB; the account endpoint accepts requests up to 128 KB for this, other endpoints keep 26 KB.

Each device stores the last agreed copy under `fleecefall.sync.base` and its sync state under `fleecefall.sync`, so a reload knows whether it has changes the cloud has not seen. `handle.replace()` (new in `store.js`) adopts a merged copy and, like `write()`, refuses to overwrite a later game from another tab.

## B7: a guest signs in

1. **Wool and items move first.** `op: "carry"` moves the guest's `wool.local` and the vehicles and parts in the save into the account, labelled `carried`. Items go first, then Wool, all against one lifetime ceiling per account of 3,000,000 Wool at catalogue prices (choice 1 in the trust rules). Whatever doesn't fit stays in `wool.local` on that device, still spendable in solo play, so nothing is taken away. A part only comes with its vehicle. Carrying is idempotent per save and `rev`.
2. **Then the games meet.**
   - The account has no game yet: the guest's game is uploaded.
   - The account's game is the same game (same save `id`): merged as for a stale device.
   - This device's game is blank (a fresh install): it continues the account's game without asking.
   - The account's game is blank: the device's game replaces it.
   - Both hold real progress: status `choose`, once. `cloud.choose("both")` keeps everything from both, with this device's looks and layout (recommended); `"device"` makes this device's game the account's and keeps the cloud game for 30 days, which `cloud.undo()` restores; `"cloud"` continues the account's game here and keeps the device copy under `fleecefall.save.before-sync`.

Wool and owned items are already in the account before the question, so no answer can lose them. Guest medals stay unverified and pay no Wool, as the trust rules require.

## Defaults decided here

Fred was away; these follow the trust rules' recommended defaults and the economy draft, and are each one constant to change.

| Decision | Default | Where |
|---|---|---|
| Lifetime carry-over ceiling (trust rules choice 1) | 3,000,000 Wool per account, Wool and items together | `ceilings.carried` |
| Spending order (choice 3) | Earned and carried first, bought last | `chain()` in `ledger.js` |
| Repeat payouts | Full for 5 finishes of an event a day, half to 15, then nothing (30 until the F7 playtest) | `ceilings.fullFinishes`, `paidFinishes` |
| Daily finish ceiling | 300,000 Wool, about five hours of play | `ceilings.finishWoolPerDay` |
| First-medal bonus at gold straight away | Pays bronze, silver and gold bonuses together | `finish()` in `ledger.js` |
| Spends refused on any newer revision | Yes, as the trust rules say; the game shows the new balance and asks again | `spend()` |
| Choice when two games meet | Ask once, recommend keeping both | `cloud.choose()` |
| Undo window for a replaced cloud game | 30 days | `UNDO_MS` in `cloud.js` |
| Result floor | No finish faster than 3 seconds | `bounds.minTime` |

## What is left for other tasks

- **A3**: apply `0006_wool.sql` to staging and production databases and deploy the worker.
- **The client (C4, C9)**: create the cloud at start, show `state.status` as the sync badge, call `cloud.signIn` after Phantom or Google sign-in, `cloud.finish` after each run and `cloud.spend` in the shops, and wire `cloud.flush()` to page hide and `cloud.online()` to the browser's `online` event.
- **D6**: medal targets in `bounds.targets`. **F1, F2**: tune the tables and add prices for island pieces, rocket parts, outfits and gear. **F5**: the daily and weekly goal list is now `src/save/goals.js`; tune it there.
- **H5, B8**: since built, see [../server/social-and-desk.md](../server/social-and-desk.md). The desk credits `bought` rows and is off by default. **H3**: refunds, which the `refunded` source is ready for.
- **G4, G6**: ranked results need replay checks (T09) on top of the recorded medals here.

## Checks

- `live-flock/ledger.test.mjs` (16 tests): prices against today's garage, spending rules, two devices racing for the same Wool, a storm of concurrent spends from six tabs, the database refusing forked, overdrawn or rewritten rows on its own, spending order, finish payouts and bonuses, impossible results, duplicate claims across tabs, daily ceilings, goals, carry-over ceiling.
- `tests/save-cloud.test.mjs` (17 tests): the game module against the real worker in-process, with one storage per device: guest pay, guest sign-in keeping everything, a second device, automatic sync, two devices offline then reconnecting, every branch of the B7 choice including undo, offline reward queues with a lost answer, stale spends, a lost spend answer, server-side verification, expired sessions, merge rules, and the five cases found in review (below).
- `npm run validate` runs a pilot through the bundled worker.

**Review.** A code review of this change found five problems, all fixed with a test each: a carried part could bring its paid vehicle with it; a stale tab could overwrite a newer game while adopting a merge; a merge that failed to store could be followed by uploading the unmerged copy; choosing this device's game while another device uploaded could merge two different games; and an edit made during an upload could be treated as agreed and later reverted.
