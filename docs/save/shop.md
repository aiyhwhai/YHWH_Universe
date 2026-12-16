# The island shop: catalogue and prices (F3, F4, F9, F10)

Everything in RocketSheep Fleecefall is priced in Wool, earned in play. The one
exception is **Aureus**, the premium builder, which keeps its read-only check of
a wallet holding **1,000,000 $YHWH** (`AUREUS_YHWH` in `src/save/catalog.js`;
Fred's ruling of 16 December 2026). Nothing takes or moves tokens. Players can't
trade, gift or send Wool, items or prizes to each other (B9): no shop call names
another player.

**Prices are still drafts, with one change Fred agreed on 16 December 2026:** after the economy simulation, every item priced 60,000 Wool or more costs double (rocket parts, outfits and island set pieces; vehicles and their parts keep their classic credit price). The prices live in one table,
`src/save/catalog.js`, read by the game and by the Live Flock ledger, so changing
a number there changes it everywhere. The economy simulation
(`tools/economy-sim.mjs`, [economy-sim.md](economy-sim.md)) shows how long each
costs to earn.

## Item IDs

| ID | What | Save field |
|---|---|---|
| `rocket/<slot>/<id>` | a rocket part, owned once | `rocket.owned` (`"slot/id"`), fitted in `rocket.fitted` |
| `outfit/<slot>/<id>` | an outfit, owned once, worn by every pilot | `pilot.wardrobe`, worn in `pilot.outfit` |
| `gear/<id>/<rank>` | rank 1 to 3 of a gear item, bought in order | `kit.gear` (`{ id: rank }`), worn in `kit.worn` (`{ slot: id }`) |
| `vehicle/<id>`, `part/<vehicle>/<slot>/<rank>`, `piece/<id>/<n>` | unchanged (PR 9, PR 11) | `garage`, `island` |

IDs are append-only: rename the display text, never the ID. `kit` is a new save
section; an older build keeps it untouched as an unknown section, so a rollback
loses nothing.

## Rocket parts (F4)

Bands: small cosmetics 4,000 to 12,000 Wool, mid 15,000 to 45,000, showpieces 120,000 to 240,000 (doubled from 60,000 to 120,000).

| Slot | Parts and prices (Wool) |
|---|---|
| Hull | starter free, candy-stripe 8,000, chrome 20,000, moonstone 45,000, golden 240,000 |
| Wings | starter free, fins 6,000, delta 15,000, swept 30,000, halo-ring 180,000 |
| Engine | starter free, twin 10,000, ion 25,000, nova 120,000 |
| Trail | strawberry, mint, sunshine free (the classic game's three), rainbow 12,000, comet 18,000, stardust 25,000, aurora 40,000 |

Paint is free: eight swatches. Parts are cosmetic; they show on the rocket on the
pad, in district hubs and on the star map (`fleecefall/src/looks.js`).

## Outfits (F9, C7)

| Slot | Outfits and prices (Wool) |
|---|---|
| Fleece (dye) | cotton-candy 5,000, mint-cloud 5,000, sunset 12,000, midnight 12,000, galaxy 40,000 |
| Face | star-shades 4,000, heart-glasses 6,000, monocle 6,000, visor 9,000 |
| Head | cap 5,000, flower-crown 8,000, space-bubble 20,000, halo 50,000, crown 150,000 |
| Suit | scarf 4,000, racing-suit 15,000, space-suit 25,000, cape 30,000 |

## Gear, the store and the forge (F9, F10)

The sixteen items of the classic store and workshop, in the classic order
(`gearIds[i]` is `gear[i]` in `src/progression.js`; a test keeps them in step).
Store items cost their old credits × 1,000 Wool, the agreed credit rate. Workshop
items are made at the **forge** for their old wool + ore recipe at
`MATERIAL_WOOL` = 4,000 Wool a unit. Every item upgrades at the forge: rank 2
costs 12,000 and rank 3 20,000 (the classic workshop's r wool + r − 1 ore, at the
same unit rate). One item per slot, shared by every pilot.

| Item | Slot | Made at | Rank 1 (Wool) |
|---|---|---|---|
| comet-runners | boots | store | 25,000 |
| sunbeam-strings | tool | store | 35,000 |
| cloud-armour | suit | store | 40,000 |
| stardust-skates | boots | forge | 12,000 |
| nova-regulator | tool | forge | 16,000 |
| orbit-suit | suit | forge | 28,000 |
| meteor-racket | tool | forge | 40,000 |
| glacier-snowboard | snowboard | forge | 12,000 |
| lagoon-surfboard | surfboard | forge | 12,000 |
| petal-bells | chime | forge | 12,000 |
| halo-shield | shield | forge | 16,000 |
| rally-racket | tool | store | 18,000 |
| storm-fins | drive | forge | 16,000 |
| jump-springs | boots | forge | 12,000 |
| glider-snowboard | snowboard | store | 18,000 |
| foam-surfboard | surfboard | store | 18,000 |

## How buying works

- `src/save/shop.js` holds the rules (`buy`, `fit`, `blocked`), shared by
  Fleecefall and the classic garage.
- **Guests** spend local Wool on the device.
- **Signed in**, the shop sends only the item ID to the ledger (`spend`); the
  server prices it, checks ranks in order and ownership, and charges once. Ranked
  items (vehicle parts, gear) share one rule on the server (`entry.ranked`).
- A guest's rocket parts, outfits and gear carry into an account at catalogue
  value, rank by rank, under the lifetime carry ceiling (B7).
- The Fleecefall garage now merges with the classic garage instead of being
  replaced by it, so a vehicle or part bought with Wool is never lost.

## Decisions taken without Fred (please check)

- Gear keeps the classic buffs; ranks add one to the main skill, as before.
- The classic wool and ore **materials** are replaced by Wool at the forge.
  Converting a player's old materials to Wool is **not built**: it is waiting for
  Fred's decision. Old materials stay in the classic save untouched.
- Outfits are cosmetic and fit every pilot; the Wild Flock sheep wear them too.
- The Crown (150,000 Wool) is an ordinary outfit, not an Aureus perk.

## Island set pieces over 60,000 (doubled on 16 December 2026)

| Piece | Wool |
|---|---|
| District statues (volcano fountain, cloud podium, comet statue, Lyra lamp, pool trophy) | 120,000 each |
| Loom beacon | 150,000 |
| Golden ram | 300,000 |
| Observatory | 500,000 |

## Payouts agreed with the prices (F7)

- An event pays for **15 finishes a day** (full for five, then half); it was 30.
- A **second weekly goal**, the same every week: finish 10 games for **15,000 Wool**
  (server claim kind `light`, ledger key `light/<week>`), beside the 50,000 Wool goal
  picked from the pool.
- The Wool panel says that signed-in players are paid for every finish and guests
  only for new or better medals.
- Not built, waiting for a decision: a seasonal item set each 28-day season.
