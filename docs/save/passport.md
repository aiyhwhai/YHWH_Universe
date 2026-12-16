# Missions, passport, eggs, crystals and XP in Fleecefall (D7, F8, T30)

The classic game still plays its missions, arcade passport, secret eggs and
sun crystals. Fleecefall reads the classic save on every start, as it already
does for medals (`syncClassic`), and carries them home with `syncPassport` in
`fleecefall/src/passport.js`. The **Passport** panel (pause menu, or
`?passport`) shows them with the star-map places visited and every pilot's
level.

## What pays, once each (draft rates for Fred to check)

| Find | Classic flag | Wool |
|---|---|---|
| A mission claimed in the mission log | `quest-<id>` | 5,000 |
| An arcade passport stamp | `passport-<game>` | 2,500 |
| A secret egg | `egg0`–`egg7` | 3,000 |
| A sun crystal | `relic0`–`relic5` | 3,000 |
| A new pilot level (2 to 10) | pilot XP, 60 a level | 1,000 × the level |

The rates are `rates` in `fleecefall/src/passport.js`.

## Rules

- **Baseline.** For a save carried over from RocketSheep Odyssey, everything in
  the migrated copy (`legacy.odyssey`) is marked seen and pays nothing: its
  rewards were candy credits, which the migration already turned into Wool.
  Only later finds pay. Pilot levels already reached are the baseline too.
- **Once.** Each find is recorded in the save's `passport` section the moment it
  pays, so a second sync pays nothing.
- **Guests only for Wool.** The classic save is written by the device, so by the
  trust rules (`docs/save/trust-rules.md`) the server can't pay for it. A
  signed-in player gets the stamps, missions and levels on their passport, and
  the server keeps paying them for checked finishes. Guest Wool from finds
  carries into an account under the usual lifetime ceiling (B7).
- **XP.** Each pilot keeps the classic XP, plus 10 XP for every medal tier raised
  in Fleecefall, given to the pilot flying at the time. Levels stop at 10.
- **Save.** The `passport` section (`started`, `missions`, `stamps`, `eggs`,
  `crystals`, `classicXp`, `xp`, `levels`) is an unknown section to older
  builds, which keep it untouched.

## Tests

`tests/passport.test.mjs` covers first payment, the migration baseline (T30),
signed-in players, XP and levels, and medals and stamps in one sync.
`tests/fleecefall-shop.py` checks the same in the browser: a stamp and an egg
found later in the classic game pay once and show in the Passport panel.
