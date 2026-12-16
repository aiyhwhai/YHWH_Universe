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
8. **Shop preview and growth (F3, C10).** Choosing a piece shows it turning on a small card, with its price, size and how far it takes the island toward its next stage, before anything is bought. When the island grows it swells to its new size with a bounce, sparkles run round the new rim and the camera eases out.
9. **Account and backup (B6, B7).** Signing in happens in the classic game's account panel (Phantom or Google) and Fleecefall picks the session up for that tab. A badge by the Wool count shows *Saved to your account*, *Saving*, *Offline · saved here* or *Not synced*. If a guest game meets a different game on the account, the player chooses: keep everything from both (recommended), continue this device's game, or continue the account's game. Signed-in Wool is the server's balance: rewards wait as claims until the server pays them, and set pieces are bought through the server ledger.
10. **Flock (G1, G4, G8).** Your friend code (copy, or make a new one), add a friend by code, accept or decline requests, private names for friends, and a switch to turn Flock features off. Each game card has a friends board. Every person has Mute, Block, Report (with a reason and an optional note) and Remove, and a list of who you've blocked or muted.
11. **Your data (B8).** Wool history, *Download my data* (one JSON file), and *Delete my account* behind the typed phrase, with a warning that Wool on the account, bought Wool included, is lost.
12. **Controls and accessibility (J3, J4, J5, J9).** Every key but Esc can be rebound in Settings, Controls; choosing a key that another action uses swaps them, and the arrows, Enter and right Shift always work too. Arrow keys move through every menu, and the help page shows the keys as bound. A gamepad plays the game and drives every menu, the star map and the builder (D-pad moves, A chooses, B goes back, Y opens the map, RB builds, Select flies home, Start pauses). Medals carry their letter as well as their colour.

13. **One place for settings and help (J9).** The pause menu has one *Settings and help* entry with three tabs: Settings (language, sound, camera and graphics, accessibility), Controls (rebinding) and How to play.
14. **Phones (J2).** Every screen works by touch: the stick and look zones in play, pinch to zoom in play and in the builder, a *Rotate* button for the piece you are placing, drag to spin the star map and pinch to zoom it, and thumb-sized buttons (44 px or more) everywhere.
15. **Building without a mouse (J5).** With a piece chosen, the arrow keys (or the walk keys, or the D-pad) move it half a metre at a time as seen from the camera, R or Y turns it and Space, Enter or X places it. With nothing chosen, left and right step through the pieces on the island, and R, M and Del rotate, move and store the selected one. Tray buttons read as one sentence to a screen reader ("Puff bush, 2,500 Wool"), the builder hint is a live status, and the device's "more contrast" setting turns on high contrast.
16. **Languages (J7, J8).** All display text runs through `t()` in `fleecefall/src/strings.js`, with English as the key. European Portuguese is complete in `fleecefall/src/strings/pt-PT.js`. A Portuguese browser gets it from the first caption of the opening; Settings has a Language choice (*Same as this device*, English, Português) that applies at once, signs and all, and is saved with the other settings. Numbers follow the language too.

## Languages (J7, J8)

- **English is the key.** Code writes `t("Your island grew!")` where the text is used, so it reads naturally and a missing translation falls back to English. Slots such as `{n}` are filled after translating, so a sentence can reorder them. Plurals are separate sentences (`1 medal` and `{n} medals`).
- **Tables** (games, districts, pieces, ranks, key names, server errors) keep their English and translate when read: data tables through `localise()`, message tables marked with `N_()`.
- **Kept in English:** game names, sheep and character names, and place names from the classic game (Fleece Speed, Wild Flock, Cloudspire, Bounce Bay), which are product names. District names and set pieces are translated. *Wool* is *Lã* and the Flock is the *Rebanho*.
- **Register:** the game speaks to the player as *tu*, with Portugal's spelling and words (ecrã, telemóvel, comando, rato, transferir). Any Portuguese browser, Brazilian included, gets the European Portuguese text, which reads better than English for them; a Brazilian dictionary can be added beside it.
- **The checks.** `node tests/fleecefall-strings.mjs pt-PT` lists any string the Portuguese file lacks. `tests/fleecefall.test.mjs` fails on a missing line, an unused line, or a translation whose slots or tags differ from the English. The classic game stays in English.
- **Adding a language** is a new file in `fleecefall/src/strings/`, one line in `languages` in `strings.js`, and its code in `languages` in `src/save/catalog.js` so the save keeps the choice.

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

A medal pays when it first rises, so syncing twice never pays twice, and the medal and the Wool are written in one save write. Medals carried over by the B2 migration pay nothing (D7 decides their worth). A signed-in player's rewards go to `wool.pending`, never to `wool.local`, as claims in the shape the Live Flock ledger checks ([ledger.md](../save/ledger.md), B5): a `finish` with ref `game/event` and the run's `result`, and the one-off `tutorial`. Each has a fixed id, so a second sync queues nothing. The server adds the first-medal bonus to a finish itself, and Wool tufts are a guest treat it does not pay. Payout figures are read from `src/save/economy.js`, the same table the server uses, and a test keeps the flagship list in step. Signed in, set pieces are bought through the server ledger (`piece/<id>/<n>`), never from local Wool, per the trust rules, and `online.js` sends the queued claims.

## Decisions taken without Fred (please check)

- **Fleecefall lives at `/fleecefall/`.** The classic game stays at the root until Fleecefall matches it, as the design document asks. Switching the root over is one redirect later.
- **Games open in the classic game.** Rebuilding the fifteen games is section E. Until then every pad and card opens the classic game directly, so nothing from today is out of reach.
- **District rank thresholds** of 3, 6 and 9 medal tiers, and one builder reward at Bronze and one at Gold per district.
- **Daily tufts** (5 × 500 Wool) give a reason to come home each day and a first purchase inside five minutes, alongside the tutorial grant.
- **Repeat finishes do not pay yet.** The classic save doesn't record every finish, so only new or better medals pay. Per-finish payouts come with the common game frame (E20) or the server-checked results (B5).
- **Credits and Wool stay apart for now.** Classic credits keep buying parts in the classic garage; Wool buys set pieces. Credits were converted once by the B2 migration and are not converted again, so nothing is counted twice.
- **Moonpool Snooker** shows as *Being built* and links to the house 8-ball table and the lounge until the snooker thread lands.
- **Island pieces are sold by the server ledger** as `piece/<id>/<n>`, the nth copy, up to 99 of one piece, at the prices in `islandPieces` in `src/save/catalog.js`. The server doesn't check district ranks for district pieces; the game does, and those pieces are cosmetic.
- **A signed-in purchase can't be undone** in the builder (the server has no refunds until H3), so Undo stores the piece instead and it stays owned.
- **Wool tufts are for guests.** The ledger has no tuft reward, and F1's daily goals (F5) take their place for signed-in players.
- **Fleecefall doesn't sign in by itself.** It reuses the classic account panel and its session for the tab, so there is one sign-in flow to secure. The server address is the one in `src/session.js` (A4 moves it to our own deployment).
- **Gamepad layout**: A jump, X use, B back, Y star map, RB build, Select home, Start pause, left-stick click or RT run.
- **European Portuguese is the second language**, for any Portuguese browser, with the player addressed as *tu*. Game, character and classic place names stay in English.
- **Settings, Controls and How to play are tabs of one panel**, reached from one pause-menu entry.
- **Loomworks** appears on the star map with what exists today (the Big Computer and the VivaPath showcase), labelled as still being built, rather than as a dead end.

## Models

Every model is made through `make(name, options)` in `fleecefall/src/models.js`, under a stable name. Each name builds a chunky primitive placeholder first. When `fleecefall/models.json` maps a name to a GLB, that file replaces the placeholder in place, in the running scene, with no change to game code:

```json
{ "ff.piece.pine": { "url": "../assets/fleecefall/pine.glb?v=0123456789ab", "scale": 1, "y": 0 } }
```

A variant name (`ff.piece.pine`, `ff.landmark.speed`, `ff.sheep.party`) overrides one variant; the base name (`ff.piece`) overrides them all. GLBs load with three.js's GLTFLoader (vendored in `fleecefall/vendor/`, r169 to match the game's build). An entry loads when the map is read, or with `"lazy": true` only the first time something shows that model. Every copy shares one loaded GLB, and freeing a world leaves that shared data alone.

### The Blender pilots

All twenty pilots fly as their Blender models (`assets/fleecefall/sheep/`, sources and rebuild steps in `art/fleecefall/sheep/`). The eight starters are GodSheep, Party Sheep, CrazySheep, Cool Sheep, Astronaut, Engineer Sheep, Sunny Sheep and BeetjiceeSheep, at about 16,000 triangles and 500 to 670 KB each. The twelve Wild Flock sheep are Bonbon, Sleet, Berrybud, Quartz, Kip, Emberhorn, Bumble, Velvet, Lunelle, Jolt, Coraline and Supernova, at 14,000 triangles and about 480 KB each, each with its element look from the field guide. All are coloured by baked vertex colours with no textures, and all are lazy: a player downloads only the pilot they wear and the pack. The wardrobe shows Wild Flock sheep in grey until they are caught.

A pilot entry carries a `rig`, so the player code keeps driving the same parts as on the placeholder:

```json
"ff.sheep.god": { "url": "../assets/fleecefall/sheep/god.glb?v=…", "scale": 0.58, "y": 0, "lazy": true,
                  "rig": { "head": "God_Head", "pack": [0, 1.18, -0.5] } }
```

- `body` becomes a group around the whole model, so the walk bob, the airborne lean and the edge backflip move it as before. Pilots without leg joints waddle from foot to foot instead of swinging legs, and the head gives a slow idle nod and looks up while flying.
- `head` is the GLB node named in `rig.head`, which sits at the neck pivot.
- `rig.pack` seats the twin-rocket pack (`ff.pack`, the Engineer's own pack, 45 KB) on the pilot's back, and the two jet flames hang from its nozzles. The Engineer already wears one, so that entry lists the pack's nozzle exits (`rig.nozzles`) instead.
- All numbers are in the GLB's own units, before `scale`.

The game lights with a sky and a sun but no environment map, so metal (gold horns, chains, the pack's tanks) gets a small sky-gradient reflection of its own instead of rendering black. The Aureus station's statue and the Golden ram landmark use the real GodSheep cast in gold once its GLB is in. The wardrobe shows each pilot's rendered portrait (`<art>.webp`, about 3 KB each).

### The rocket and the launch pad

The player's rocket (`ff.rocket`) and the home island's launch pad (`ff.station.pad`) are Blender models too (`assets/fleecefall/island/`, sources and rebuild steps in `art/fleecefall/island/`): about 12,400 and 9,500 triangles, 250 and 270 KB, and lazy like the pilots. A model other than a pilot names, under `rig`, the GLB nodes that take over its placeholder's moving parts, and under `paint` the material to tint:

```json
"ff.rocket": { "url": "../assets/fleecefall/island/rocket.glb?v=…", "scale": 1, "y": 0, "lazy": true,
               "paint": "FFH GLB paint", "rig": { "flame": "Rocket_Flame" } }
```

- The hull is a white `paint` material. Each copy of the rocket gets its own copy of that material, tinted with the `paint` option it was made with (the player's `save.rocket.paint`), so two rockets can wear two paints.
- `rig.flame` becomes the model's own launch flame. A flame lit before the model arrived stays lit (the crash landing lights it at once), and it still casts no shadow.
- The pad's `rig.lights` lists its twelve deck lights, which the home island runs as a chase and district pads blink, as on the placeholder. Its deck top stays at the collider's height, 0.28, and its gantry stands clear of the rocket's fins.

| Name | Variants | What it is |
|---|---|---|
| `ff.sheep` | the 20 sheep IDs from `src/save/catalog.js` | Pilot with twin-rocket pack. Rig: `body`, `head`, `legs` (four on the placeholder, none on a Blender pilot), `flames[2]`, `pack` |
| `ff.pack` | | The twin-rocket pack a Blender pilot wears, in the pilot's units. Nozzle exits in `nozzles` |
| `ff.rocket` | | The player's rocket, a Blender model. Rig: `flame` (the model's `Rocket_Flame`); the hull takes the `paint` option |
| `ff.island` | | Floating island, built at the stage's radius |
| `ff.station.pad`, `.garage`, `.shelf`, `.wardrobe`, `.bench`, `.aureus` | | Home island stations. The pad is a Blender model with its gantry; rig `lights` (twelve) |
| `ff.medal` | tier 0 to 3 | Medal on a stand |
| `ff.kiosk` | | Game pad in district hubs |
| `ff.loom` | | The central wool-star |
| `ff.piece` | the 34 piece IDs in `fleecefall/src/data.js` | Builder set pieces |
| `ff.landmark` | `speed`, `sport`, `sky`, `story`, `moonpool` | District hub centrepieces |

## The common game frame (E20)

`src/frame.js` puts every classic game's pause and results screens in one frame. Pause always offers Resume, Restart and Leave (added only where a game's own screen lacks them) and says that Esc or Start resumes. Every results screen leads with the same strip: the medal the run raised, the game, and the Wool it pays on your island, worked out by the same `syncClassic` rules Fleecefall pays with, without changing either save. Signed in, it says the Wool waits for the server. With a Fleecefall island, a *Collect on my island* button goes home. The games' own summaries stay inside the frame, so nothing they show is lost; the rebuilt Fleecefall games will use the same frame directly.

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
| `fleecefall/models.json`, `assets/fleecefall/sheep/`, `assets/fleecefall/island/`, `art/fleecefall/` | The model map, the Blender pilots and pack with their portraits, the rocket and launch pad, and the Blender sources that built them |
| `fleecefall/src/online.js` | Live Flock session, cloud sync and account calls |
| `fleecefall/src/social.js` | Sync badge and choice, Flock, safety tools, boards, Wool history, data export and deletion |
| `fleecefall/src/strings.js`, `strings/pt-PT.js` | `t()`, the language choice, page text, and the European Portuguese dictionary |
| `src/classic-links.js` | Allowlist for links into the classic game |
| `src/frame.js` | The common game frame (E20) for pause and results screens |
| `live-flock/testing/dev-server.mjs` | The real worker on an in-memory database, for browser tests and local play: `node live-flock/testing/dev-server.mjs 8787 2` prints signed-in sessions |

Share links into Fleecefall itself: `?district=speed` (or any district), `?map`, `?build`, `?wardrobe`, `?shelf`, `?opening`.

## Tests

- `tests/fleecefall.test.mjs` (Node, in Verify): the catalogue and link allowlist, medal sync and payouts, signed-in claims, ranks, builder rules, growth, tufts and repair of the Fleecefall save section.
- `tests/fleecefall-models.test.mjs` (Node, in Verify): every file `fleecefall/models.json` lists exists, is a glTF binary at its current `?v=` version, uses only extensions the game reads, and stays inside its triangle and size budget; pilots download only when worn; a pilot made before its GLB arrives is dressed in place with the same rig object, standing on the ground at about the old height, with flames under the pack; the Engineer flies on the nozzles built into the model; a Wild Flock pilot shows its placeholder until its own GLB arrives; the rocket keeps a flame lit across the swap, casts no shadow from it and wears the player's paint, one material per copy; the pad runs its own twelve lights with its deck at the collider's height; the statue is the real GodSheep in gold; freeing a world keeps shared GLB data. Run it with `--write` after replacing a GLB to refresh the versions.
- `tests/fleecefall.py` (Playwright, in Browser suites): opening and skip, keyboard walking and jumping, the tutorial and grant, builder purchase, undo refund and reload, pause menu and wardrobe, edge recovery, star map flight to a hub and home, a game opening in the classic game with the My island link, a classic clear coming home as a medal paid once, a veteran save carrying over, the phone layout with touch controls and reduced motion, keyboard-only menus, key rebinding and a gamepad, and, against a local Live Flock, a synced signed-in game, the grant and a piece paid through the server, a friend request and accept, a private name, mute, report and block, and data export and deletion. It also builds by keyboard (arrows, R and Space), uses the touch Rotate button on a phone, and plays a Portuguese browser in European Portuguese, switching languages from Settings.
- `tests/fleecefall-strings.mjs` lists every display string, for the translation test.

## Next

The game frame (E20) can report finishes directly instead of through the classic save, as `finish` claims. Daily and weekly goals, seasonal cups, island visits and the Loomworks client follow once their server work (PR 13) is merged. Room-level mute needs the live relay to read the mute list. The garage (F4) and wardrobe outfits (C7) need their item catalogues. The other stations, the island set pieces and the district landmarks drop into `fleecefall/models.json` the same way the pilots, the rocket and the pad did.
