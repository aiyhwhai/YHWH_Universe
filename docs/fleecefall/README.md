# RocketSheep Fleecefall: the first playable slice

Build list sections C and D: straight-into-play start with an in-game pause menu (C1), the crash-landing opening (C2), the first-minute tutorial (C3), the home island hub (C4), the free island builder paid in Wool (C5), the launch pad and star map (D1), district travel (D2), district hubs (D3), the shared world on the star map (D4) and district medals (D6). It also covers parts of C6 (Aureus on the island), C7 (wardrobe), C8 (trophy shelf), C9 (the "Keep your island safe" prompt) and C10 (island growth).

Play it at `fleecefall/` next to the classic game. Serve the repository root with `python3 -m http.server 8021` and open http://localhost:8021/fleecefall/. RocketSheep Odyssey at the root is unchanged and stays the default until Fleecefall matches it.

## What a player sees

1. **No title screen.** A first visit opens straight into a 13-second crash landing: a rocket coughs its way across the Fleece Belt, past the Loom, and digs into a bare island. Skip it with the button, Esc, Enter or Space. A returning player lands on their island.
2. **Tutorial, no text wall.** Icons and key caps teach three things in order: walk to a Wool tuft, jump onto a rock, jump and hold to fly the jetpack to a floating rock. Then *Fix your rocket*. The rocket rights itself, hops onto its pad, the stations pop in and the player gets the 10,000 Wool welcome grant. A focused player finishes inside a minute. The keys shown follow the device in use (keyboard, touch or gamepad).
3. **Home island.** Rocket pad (opens the star map), garage (vehicles carried over, workshops in the classic garage), trophy shelf (one medal per game, a row per district), wardrobe (all twenty pilots; Wild Flock sheep unlock when caught), builder's bench, and Aureus. Five Wool tufts regrow every day. Walk off the edge and the sheep flips and rockets back: the signature fall from the design document, without the spin under reduced motion.
4. **Builder.** B, the bench or the HUD button. A tray of 34 set pieces in six categories, priced in the F1 draft bands. Placing a piece you don't own buys it. Tap a placed piece to rotate, move or store it. Undo covers everything in the visit, and undoing a purchase refunds it. The island grows through ten stages as its owned pieces add up, so it visibly widens over the first hour.
5. **Star map.** The five districts, Candy Kingdom (the shared world), Loomworks and the opt-in WallSheep around the Loom. Each card shows the district's games, your medals and its rank. *Fly there* animates a short flight (about 2 seconds); *Warp* goes straight in. Arrow keys move between islands.
6. **District hubs.** A themed island per district with a glowing pad for each of its three games, a pad for its other games, a medal board and the rocket home (H). Every pad opens a game card with your medals per event and buttons that start the game.
7. **Medals and ranks.** Bronze, silver and gold per game. The sum of a district's three best tiers (0 to 9) sets its rank: Bronze at 3, Silver at 6, Gold at 9. Bronze opens a district set piece in the builder and Gold opens a district landmark.

## How the classic game fits in

Every game still plays in RocketSheep Odyssey with its classic rules until its rebuild lands in section E. Fleecefall opens it with a share link, `../?open=<key>&from=fleecefall`, and the classic game shows a **My island** button that brings the player back.

- `src/classic-links.js` is the allowlist of keys a link may open: places, menus and games. Nothing that buys, spends, equips, claims or changes settings is on it, so a crafted link can't act for the player. `room-1` to `room-3` open the Cinema, Laboratory and Clubhouse; `side-0` to `side-7` the side islands and bridge districts; `side-10` and up the orbital outposts. `tests/fleecefall.test.mjs` checks every link Fleecefall uses is on the list.
- `src/app.js` gained only `openShared()` and the My island link. Without `?open` the classic game behaves exactly as before.
- On every start and whenever the classic save changes in another tab, Fleecefall reads the `odyssey` save, derives medals with the same `migrateOdyssey` rules that B2 uses, and merges them into the v2 save (`syncClassic` in `fleecefall/src/rules.js`). Caught Wild Flock sheep join the wardrobe and the garage mirrors the classic one.

## Wool in this slice

Numbers from the F1 draft, all in `fleecefall/src/data.js`:

| Source | Wool |
|---|---|
| Finishing the tutorial, once | 10,000 |
| Daily Wool tufts on the home island | 5 × 500 |
| A new or better medal on one event, short game | 1,000 / 1,500 / 2,500 / 4,000 by tier, paying only the difference on an upgrade |
| The same, flagship game | 3,000 / 5,000 / 8,000 / 12,000 |
| First bronze, silver, gold in each game | 5,000 / 10,000 / 20,000 |

A medal pays when it first rises, so syncing twice never pays twice, and the medal and the Wool are written in one save write. Medals carried over by the B2 migration pay nothing (D7 decides their worth). A signed-in player's rewards go to `wool.pending`, never to `wool.local`, as claims in the shape the Live Flock ledger checks ([ledger.md](../save/ledger.md), B5): a `finish` with ref `game/event` and the run's `result`, and the one-off `tutorial`. Each has a fixed id, so a second sync queues nothing. The server adds the first-medal bonus to a finish itself, and Wool tufts are a guest treat it does not pay. Payout figures are read from `src/save/economy.js`, the same table the server uses, and a test keeps the flagship list in step. Spending signed-in Wool in the builder waits until island pieces have catalogue IDs on the server (`item()` in `economy.js`), per the trust rules; Fleecefall doesn't start a cloud session yet.

## Decisions taken without Fred (please check)

- **Fleecefall lives at `/fleecefall/`.** The classic game stays at the root until Fleecefall matches it, as the design document asks. Switching the root over is one redirect later.
- **Games open in the classic game.** Rebuilding the fifteen games is section E. Until then every pad and card opens the classic game directly, so nothing from today is out of reach.
- **District rank thresholds** of 3, 6 and 9 medal tiers, and one builder reward at Bronze and one at Gold per district.
- **Daily tufts** (5 × 500 Wool) give a reason to come home each day and a first purchase inside five minutes, alongside the tutorial grant.
- **Repeat finishes do not pay yet.** The classic save doesn't record every finish, so only new or better medals pay. Per-finish payouts come with the common game frame (E20) or the server-checked results (B5).
- **Credits and Wool stay apart for now.** Classic credits keep buying parts in the classic garage; Wool buys set pieces. Credits were converted once by the B2 migration and are not converted again, so nothing is counted twice.
- **Moonpool Snooker** shows as *Being built* and links to the house 8-ball table and the lounge until the snooker thread lands.
- **Loomworks** appears on the star map with what exists today (the Big Computer and the VivaPath showcase), labelled as still being built, rather than as a dead end.

## Models

Every model is made through `make(name, options)` in `fleecefall/src/models.js`, under a stable name. Each name builds a chunky primitive placeholder first. When `fleecefall/models.json` maps a name to a GLB, that file replaces the placeholder in place, in the running scene, with no change to game code:

```json
{ "ff.piece.pine": { "url": "../assets/fleecefall/pine.glb?v=0123456789ab", "scale": 1, "y": 0 } }
```

A variant name (`ff.piece.pine`, `ff.landmark.speed`, `ff.sheep.party`) overrides one variant; the base name (`ff.piece`) overrides them all. GLBs load with three.js's GLTFLoader (vendored in `fleecefall/vendor/`, r169 to match the game's build). An entry loads when the map is read, or with `"lazy": true` only the first time something shows that model. Every copy shares one loaded GLB, and freeing a world leaves that shared data alone.

### The Blender pilots

Seven starters fly as their Blender models (`assets/fleecefall/sheep/`, sources and rebuild steps in `art/fleecefall/sheep/`): GodSheep, Party Sheep, CrazySheep, Cool Sheep, Astronaut, Engineer Sheep and Sunny Sheep. Each is about 16,000 triangles and 530 to 670 KB, coloured by baked vertex colours with no textures, and is lazy: a player downloads only the pilot they wear and the pack.

A pilot entry carries a `rig`, so the player code keeps driving the same parts as on the placeholder:

```json
"ff.sheep.god": { "url": "../assets/fleecefall/sheep/god.glb?v=…", "scale": 0.58, "y": 0, "lazy": true,
                  "rig": { "head": "God_Head", "pack": [0, 1.18, -0.5] } }
```

- `body` becomes a group around the whole model, so the walk bob, the airborne lean and the edge backflip move it as before. Pilots without leg joints waddle from foot to foot instead of swinging legs, and the head gives a slow idle nod and looks up while flying.
- `head` is the GLB node named in `rig.head`, which sits at the neck pivot.
- `rig.pack` seats the twin-rocket pack (`ff.pack`, the Engineer's own pack, 45 KB) on the pilot's back, and the two jet flames hang from its nozzles. The Engineer already wears his, so his entry lists his nozzle exits (`rig.nozzles`) instead.
- All numbers are in the GLB's own units, before `scale`.

The game lights with a sky and a sun but no environment map, so metal (gold horns, chains, the pack's tanks) gets a small sky-gradient reflection of its own instead of rendering black. The Aureus station's statue and the Golden ram landmark use the real GodSheep cast in gold once its GLB is in. The wardrobe shows each pilot's rendered portrait (`<art>.webp`, about 3 KB each).

BeetjiceeSheep and the twelve Wild Flock sheep keep the placeholder until their art lands.

| Name | Variants | What it is |
|---|---|---|
| `ff.sheep` | the 20 sheep IDs from `src/save/catalog.js` | Pilot with twin-rocket pack. Rig: `body`, `head`, `legs` (four on the placeholder, none on a Blender pilot), `flames[2]`, `pack` |
| `ff.pack` | | The twin-rocket pack a Blender pilot wears, in the pilot's units. Nozzle exits in `nozzles` |
| `ff.rocket` | | The player's rocket. Rig: `hull`, `flame`, `win` |
| `ff.island` | | Floating island, built at the stage's radius |
| `ff.station.pad`, `.garage`, `.shelf`, `.wardrobe`, `.bench`, `.aureus` | | Home island stations |
| `ff.medal` | tier 0 to 3 | Medal on a stand |
| `ff.kiosk` | | Game pad in district hubs |
| `ff.loom` | | The central wool-star |
| `ff.piece` | the 34 piece IDs in `fleecefall/src/data.js` | Builder set pieces |
| `ff.landmark` | `speed`, `sport`, `sky`, `story`, `moonpool` | District hub centrepieces |

## Code map

| File | Purpose |
|---|---|
| `fleecefall/index.html`, `fleecefall.css` | Page and the one interface system |
| `fleecefall/src/main.js` | Start, save, worlds, camera, HUD, pause menu and panels, interactions |
| `fleecefall/src/data.js` | Districts, games, destinations, set pieces, economy numbers, island layout |
| `fleecefall/src/rules.js` | Pure rules over a v2 save: classic sync, payouts, ranks, builder, growth, tufts, tutorial grant |
| `fleecefall/src/intro.js` | Opening cinematic, tutorial, rocket repair |
| `fleecefall/src/worlds.js` | Home island and district hub scenes |
| `fleecefall/src/builder.js` | Island builder |
| `fleecefall/src/starmap.js` | Star map and travel |
| `fleecefall/src/player.js` | Sheep movement, jetpack and edge recovery |
| `fleecefall/src/engine.js`, `input.js`, `models.js`, `ui.js`, `audio.js` | Renderer, controls, models (placeholders and GLB overrides), HTML helpers, sound |
| `fleecefall/models.json`, `assets/fleecefall/sheep/`, `art/fleecefall/sheep/` | The model map, the Blender pilots and pack with their portraits, and the Blender sources that built them |
| `src/classic-links.js` | Allowlist for links into the classic game |

Share links into Fleecefall itself: `?district=speed` (or any district), `?map`, `?build`, `?wardrobe`, `?shelf`, `?opening`.

## Tests

- `tests/fleecefall.test.mjs` (Node, in Verify): the catalogue and link allowlist, medal sync and payouts, signed-in claims, ranks, builder rules, growth, tufts and repair of the Fleecefall save section.
- `tests/fleecefall-models.test.mjs` (Node, in Verify): every file `fleecefall/models.json` lists exists, is a glTF binary at its current `?v=` version, uses only extensions the game reads, and stays inside its triangle and size budget; pilots download only when worn; a pilot made before its GLB arrives is dressed in place with the same rig object, standing on the ground at about the old height, with flames under the pack; the Engineer uses his own nozzles; the statue is the real GodSheep in gold; freeing a world keeps shared GLB data. Run it with `--write` after replacing a GLB to refresh the versions.
- `tests/fleecefall.py` (Playwright, in Browser suites): opening and skip, keyboard walking and jumping, the tutorial and grant, builder purchase, undo refund and reload, pause menu and wardrobe, edge recovery, star map flight to a hub and home, a game opening in the classic game with the My island link, a classic clear coming home as a medal paid once, a veteran save carrying over, and the phone layout with touch controls and reduced motion.

## Next

The game frame (E20) can report finishes directly instead of through the classic save. The garage (F4) and wardrobe outfits (C7) need their item catalogues. BeetjiceeSheep, the Wild Flock, the island set pieces and the district landmarks drop into `fleecefall/models.json` the same way the seven pilots did.
