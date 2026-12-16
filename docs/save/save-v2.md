# Save schema v2

Build list tasks B1 and B2. This is the reference for the one save file behind RocketSheep Fleecefall and for how an old RocketSheep Odyssey save becomes one. The rules about what the server must confirm are in [trust-rules.md](trust-rules.md).

**Status.** The code is in `src/save/` and is covered by `tests/save-*.test.mjs`. Nothing in today's game imports it yet, so the live game is unchanged. The rebuilt game calls `openSave(localStorage)` at start, changes `handle.save`, and calls `handle.write()` after each change.

| File | Purpose |
|---|---|
| `src/save/catalog.js` | Stable IDs written into saves: sheep, vehicles, districts and games, trails, Aureus looks, languages |
| `src/save/schema.js` | `normalise`, `freshSave`, `recordRun`, `gameTier`, `woolBalance`, `earnLocal`, `spendLocal`, `serialise` and the limits |
| `src/save/migrate.js` | `migrateOdyssey`: old save to v2, with the old IDs it needs frozen inside |
| `src/save/store.js` | `openSave`, `upgrade`, `inspect`: storage keys, first-run migration, rescue of unreadable saves |

## Rules of the format

1. **One object, one key.** The whole save is one JSON object under `localStorage["fleecefall.save"]`. A new save is about 1 KB. The budget is 96 KB, enough for a full island of 400 pieces; `serialise` refuses anything larger instead of cutting it short.
2. **Any input gives a valid save.** `normalise` never throws. A missing or damaged field falls back to its default, and a damaged v2 save never gains Wool, medals or items from the repair. A repaired Wool balance can only go down.
3. **You can only select what you own.** A sheep must be a starter, in the flock, or earned (its rule in `src/save/pilots.js` is met by the rest of the save), an outfit item must be in the wardrobe, a vehicle must be in the garage, a rocket part must be owned, and an island piece can be placed at most as many times as it is owned.
4. **IDs are permanent, text is not.** Every ID in `catalog.js` is append-only. An ID is lower-case letters, digits and hyphens, up to 40 characters. Display names and translations live elsewhere (J7).
5. **`schema` only changes for a breaking change.** New features add a new top-level section. An older build keeps sections it does not know untouched (up to 16 sections of 4 KB each), so a release rollback does not lose them. A build that meets a higher `schema` shows the save read-only and never writes over it.
6. **Settings belong to the device.** `settings` is the only section cloud sync leaves out (`deviceOnly` in `schema.js`), as today's backup does.
7. **An older copy never overwrites a newer one.** Every write raises `rev`. If another tab has already stored a later `rev`, a different game or a newer `schema`, `write()` refuses, `handle.stale` turns true and the game reopens the save. If storage is blocked or full, `handle.durable` turns false and play continues for the visit.
8. **Whole numbers only for anything that counts.** Wool, times (milliseconds), scores and ranks are integers. Local Wool stops at 1,000,000,000,000, far above anything earnable, so adding a payout can never lose precision.

## Fields

| Field | Type | Meaning |
|---|---|---|
| `schema` | `2` | Format version |
| `id` | `s-` + 16 hex | Identity of this save, created once. Cloud sync uses it to tell two different games apart |
| `rev` | integer | Rises by one on every successful local write. With `id`, this is what sync compares to spot a stale device |
| `created`, `updated` | ms since 1970 | First creation and last write |
| `origin` | `{ from, at }` | `from` is `new` or `odyssey-v1` |
| `pilot.sheep` | sheep ID | The sheep being played, one of the hundred in `catalog.js`. Default `god`. Worked out after the rest of the save, because an earned pilot is kept only while its rule is met |
| `pilot.buddy` | sheep ID or null | Companion, never the same as `sheep` |
| `pilot.flock` | sheep IDs | Wild Flock sheep caught so far (the 22 in `catalog.wildFlock`, kept in that order). The eight starters are always available; the 70 other pilots are earned, not stored: `src/save/pilots.js` opens each from a medal tier, a district rank, an island stage or a milestone already in the save |
| `pilot.outfit` | `{ wool, face, helmet, suit }` | The owned item worn in each slot, null for the sheep's own look |
| `pilot.wardrobe` | list of `slot/item` | Outfit items owned |
| `island.stage` | 0 to 9 | Growth stage of the home island |
| `island.owned` | `{ pieceId: count }` | Set pieces bought, 1 to 999 each |
| `island.pieces` | list of `{ id, piece, x, y, z, rot }` | Placed pieces. `id` is unique in the save, positions are metres to 1 cm, `rot` is whole degrees. Up to 400 |
| `island.aureus` | look or null | The Aureus builder's current look (`sky`, `weather`, `garden`, `landmark`, `arch`) |
| `rocket.fitted` | `{ hull, wings, engine, trail }` | Fitted part per slot. `starter` parts and the three classic trails are free |
| `rocket.owned` | list of `slot/part` | Rocket parts bought |
| `rocket.paint` | `#rrggbb` | Hull colour |
| `garage.vehicles` | `{ vehicleId: build }` | Owned vehicles. `merino` and `skip` are always present |
| build | `{ paint, accent, glow, metal, number, look[9], rank[6], tune[6] }` | Colours and number are null for the model's default. `rank` is 0 to 3 per part, `tune` is -5 to 5 per slider |
| `garage.active` | `{ street, orbit }` | The vehicle used in each class |
| `garage.flight` | boolean | Fly the orbit ship instead of the jetpack in free flight |
| `wool.local` | integer | Wool earned on this device that the server does not hold. Never bought Wool. A new game starts at 0 |
| `wool.server` | `{ balance, revision, at }` or null | The last balance the server reported. A display copy only |
| `wool.pending` | list of `{ id, kind, ref, amount, at, result? }` | Rewards earned while signed in that the server has not confirmed yet. Up to 200, each with a unique `id` so it can be credited once. `amount` is only what the game expects to show; the server pays from its own table. A finish claim also carries the run's `result { tier, time, score }`, which the server checks |
| `medals` | `{ "game/event": medal }` | One entry per event played |
| medal | `{ tier, time, score, runs, at, verified }` | `tier` 0 none, 1 bronze, 2 silver, 3 gold. `time` is the best in ms, `score` the best points, either can be null. `runs` counts finishes and `at` is when the tier last rose. `verified` is true only after the server confirmed it |
| `progress` | `{ gameId: object }` | Per-game state that is not a medal, for example Lyra's keys per chapter |
| `flags` | list of IDs | One-time moments already seen, for example the opening or the sign-in prompt |
| `settings` | object | Sound, music, camera speed, graphics mode, reduced motion, high contrast, text size, hints, ghosts, solo mode, language, key bindings |
| `legacy` | object, optional | Only on migrated saves. See below |

`woolBalance(save)` gives the number to show: the server's balance when signed in, otherwise `wool.local`. `earnLocal` and `spendLocal` change a guest's Wool in whole amounts and refuse an overdraft; signed-in players go through the server ledger instead. `recordRun(save, "game/event", { tier, time, score })` keeps the best time, best score and highest tier, and reports whether the tier rose. `gameTier(save, game)` gives the best tier across a game's events, which is what district tiers and first-time medal bonuses are decided on.

Medal keys use the 15 game IDs in `catalog.js`: `fleece-speed`, `rocket-circuit`, `ring-rally`, `cloud-court`, `sunbreak-surf`, `snowboard-downhill`, `comet-wing`, `sky-mail`, `comet-chase`, `lyras-lantern`, `comet-capers`, `wild-flock`, `snooker`, `snooker-practice`, `trick-shots`.

## Migration from the old save

`openSave` looks for `fleecefall.save` first. If it is absent and the old `odyssey` key holds a game, that game is migrated, written under the new key and **left in place**. A rollback to the old client still finds its save, and nothing is converted twice because the new key now exists. `upgrade(value)` does the same for an old cloud backup or the pre-restore copy in `rsPreviousGame`.

| Old data | Becomes | Rule |
|---|---|---|
| `pilot`, `buddy` | `pilot.sheep`, `pilot.buddy` | Same sheep. A sheep that was never caught falls back to GodSheep, as today |
| `bag.caught` | `pilot.flock` | Same list |
| `bag.credits` | `wool.local` | **1 old candy credit becomes 1,000 Wool, and zero stays zero** (Fred's decision, 16 December 2026). A save with no readable balance counts as the 30 credits the old game showed for it, so 30,000 Wool |
| `bag.garage.cars`, `active`, `flight` | `garage` | Every owned vehicle with its paint, number, look, part ranks and tuning |
| `bag.garage.records` | `medals["fleece-speed/…"]` | Medal, best time, drift points and run count, one to one |
| Surf, snow and Starwing stars | medals in `sunbreak-surf`, `snowboard-downhill`, `comet-wing` | 1, 2 or 3 stars become bronze, silver or gold, with the best time or style score |
| Wins in Rocket Circuit, Ring Rally, Sky Mail, Comet Chase, Sky Tennis, Comet Capers, Lyra | bronze medal for that event, with the best time where one exists | A plain clear has no rating today, so it becomes bronze. D6 can raise these when it sets medal targets |
| `bag.temple`, `bag.balls` | `progress["lyras-lantern"]`, `progress["wild-flock"]` | Keys per chapter and Wild Flock balls |
| `trail` | `rocket.fitted.trail` | Strawberry, Mint or Sunshine |
| `options`, `eco`, `still`, `ghost`, `odysseyRadio`, `odysseySolo` | `settings` | Same values |
| `odyssey.cloudspire.1` | `island.aureus` | The current Aureus look. It does not carry access to Aureus, which the server still checks |
| Everything | `legacy.odyssey` | The complete old save, unchanged |

Migrated medals are marked `verified: false` and pay no Wool. Whether an old medal should also earn the new first-time medal bonus is for D7 to decide.

The rate is `WOOL_PER_CREDIT` in `migrate.js`. The economy draft multiplies today's vehicle and part prices by the same 1,000, so a migrated balance buys what it bought before.

**What is not converted yet.** XP and levels, the old wool and ore materials, gear and its ranks, academy training, swords, missions, passport stamps, eggs, starlights, and the retired games (Echo Bloom, Nova Bounce, Macaron Run). They stay intact in `legacy.odyssey` for task D7, which decides their worth in Wool and medals. `legacy.converted` records the Wool already paid for each old source (`{ credits: 1360000 }` for a save that held 1,360 credits), so D7 can add its own entries and never pay the same thing twice.

**Left alone on the device.** `rsWing1-*` replay traces, `rsStride:*` step counts, `odysseyViva` and `rsPreviousGame` are not part of the save and are not touched.

## Checks

- `tests/save-schema.test.mjs`: defaults, stability, ownership rules, limits, rollback-safe sections.
- `tests/save-migrate.test.mjs`: five fixture saves in `tests/fixtures/odyssey/` (new, veteran, zero balance, pre-garage, cloud backup), hostile input, storage behaviour.
- `tests/save-parity.test.mjs`: compares the migration with the old game's own reader on the fixtures and on 1,500 randomly damaged saves (balance, pilot, companion, flock, garage, records, Lyra, trail and settings), and checks the frozen ID tables against the old modules. Delete this one file when the old modules are removed.
- Checked by hand in Chromium: today's game wrote its own `odyssey` save, and `openSave(localStorage)` on the same page migrated it, kept the old key and opened as a v2 save the second time. A7 should turn this into a CI browser test once the new client exists.

## Notes for the next tasks

- **B4 to B7** are built: see [ledger.md](ledger.md). `src/save/cloud.js` syncs this save, `merge.js` combines two copies without losing progress, and `handle.replace()` in `store.js` adopts a merged copy.
- **C5 and F3.** Buying a piece adds to `island.owned`; placing adds to `island.pieces`. Piece IDs need a catalogue before the shop opens.
- **F1 and F2.** A new game starts with 0 Wool (`STARTER_WOOL` in `schema.js`), because the economy draft pays a grant for finishing the tutorial instead of a starting balance. Change the constant if the agreed economy says otherwise.
- **D6.** The first-time medal bonus is per game and tier. Compare `gameTier` before and after `recordRun` to know which bonuses a run has just earned.
