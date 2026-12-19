# RocketSheep Fleecefall: the first playable slice

> The handoff set (architecture, functional specification with all controls, traceability of R01–R40, T01–T40 and the Build list, what remains, test evidence and rollback) is in [docs/handoff](../handoff/README.md).

Build list sections C and D: straight-into-play start with an in-game pause menu (C1), the crash-landing opening (C2), the first-minute tutorial (C3), the home island hub (C4), the free island builder paid in Wool (C5), the launch pad and star map (D1), district travel (D2), district hubs (D3), the shared world on the star map (D4) and district medals (D6). It also covers parts of C6 (Aureus on the island), C7 (wardrobe), C8 (trophy shelf), C9 (the "Keep your island safe" prompt) and C10 (island growth).

The look, the palette, the materials and the interface follow the [style guide](style-guide.md) (A9, I4), which `tests/fleecefall-style.test.mjs` keeps the island HUD and every model to.

Play it at `fleecefall/` next to the classic game. Serve the repository root with `python3 -m http.server 8021` and open http://localhost:8021/fleecefall/. RocketSheep Odyssey at the root is unchanged and stays the default until Fleecefall matches it.

## What a player sees

1. **No title screen.** A first visit opens straight into a 13-second crash landing: a rocket coughs its way across the Fleece Belt, past the Loom, and digs into a bare island. Skip it with the button, Esc, Enter or Space. A returning player lands on their island.
2. **Tutorial, no text wall.** Icons and key caps teach three things in order: walk to a Wool tuft, jump onto a rock, jump and hold to fly the jetpack to a floating rock. Then *Fix your rocket*. The rocket rights itself, hops onto its pad, the stations pop in and the player gets the 10,000 Wool welcome grant. A focused player finishes inside a minute. The keys shown follow the device in use (keyboard, touch or gamepad).
3. **Home island.** Rocket pad (opens the star map), garage (vehicles carried over, workshops in the classic garage), trophy shelf (one medal per game, a row per district), wardrobe (101 pilots in the gallery's groups and one for Lowfold: the eight starters, 22 Wild Flock sheep that unlock when caught, and 71 more earned by medals, district ranks, island growth and a few milestones, each locked tile saying how), builder's bench, and Aureus. Five Wool tufts regrow every day. Walk off the edge and the sheep flips and rockets back: the signature fall from the design document, without the spin under reduced motion.
4. **Builder.** B, the bench or the HUD button. A tray of 34 set pieces in six categories, priced in the F1 draft bands. Placing a piece you don't own buys it. Tap a placed piece to rotate, move or store it. Undo covers everything in the visit, and undoing a purchase refunds it. The island grows through ten stages as its owned pieces add up, so it visibly widens over the first hour.
5. **Star map.** The five districts, Candy Kingdom (the shared world), Loomworks and the opt-in WallSheep around the Loom. Each card shows the district's games, your medals and its rank. *Fly there* animates a short flight (about 2 seconds); *Warp* goes straight in. Arrow keys move between islands.
6. **District hubs.** A themed island per district with a glowing pad for each of its three games, a pad for its other games, a medal board and the rocket home (H). Every pad opens a game card with your medals per event and buttons that start the game.
7. **Medals and ranks.** Bronze, silver and gold per game. The sum of a district's three best tiers (0 to 9) sets its rank: Bronze at 3, Silver at 6, Gold at 9. Bronze opens a district set piece in the builder and Gold opens a district landmark.
8. **Shop preview and growth (F3, C10).** Choosing a piece shows it turning on a small card, with its price, size and how far it takes the island toward its next stage, before anything is bought. When the island grows it swells to its new size with a bounce, sparkles run round the new rim and the camera eases out.
9. **Account and backup (B6, B7).** Signing in happens in the classic game's account panel (Phantom or Google) and Fleecefall picks the session up for that tab. A badge by the Wool count shows *Saved to your account*, *Saving*, *Offline · saved here* or *Not synced*. If a guest game meets a different game on the account, the player chooses: keep everything from both (recommended), continue this device's game, or continue the account's game. Signed-in Wool is the server's balance: rewards wait as claims until the server pays them, and set pieces are bought through the server ledger.
10. **Flock (G1, G4, G8).** Your friend code (copy, or make a new one), add a friend by code, accept or decline requests, private names for friends, and a switch to turn Flock features off. Each game card has a friends board. Every person has Mute, Block, Report (with a reason and an optional note) and Remove, and a list of who you've blocked or muted.
11. **Your data (B8).** Wool history, *Download my data* (one JSON file), and *Delete my account* behind the typed phrase, with a warning that Wool on the account, bought Wool included, is lost.
12. **Controls and accessibility (J3, J4, J5, J9).** Every key but Esc can be rebound in Settings, Controls; choosing a key that another action uses swaps them, and the arrows, Enter and right Shift always work too. Arrow keys move through every menu, and the help page shows the keys as bound. A gamepad plays the game and drives every menu, the star map and the builder (D-pad moves, A chooses, B goes back, Y opens the map, RB builds, Select flies home, Start pauses). Medals carry their letter as well as their colour.

13. **One place for settings and help (J9).** The pause menu has one *Settings and help* entry with three tabs: Settings (language, sound, camera and graphics, accessibility, places, diagnostics), Controls (rebinding) and How to play.
14. **Phones (J2).** Every screen works by touch: the stick and look zones in play, pinch to zoom in play and in the builder, a *Rotate* button for the piece you are placing, drag to spin the star map and pinch to zoom it, and thumb-sized buttons (44 px or more) everywhere.
15. **Building without a mouse (J5).** With a piece chosen, the arrow keys (or the walk keys, or the D-pad) move it half a metre at a time as seen from the camera, R or Y turns it and Space, Enter or X places it. With nothing chosen, left and right step through the pieces on the island, and R, M and Del rotate, move and store the selected one. Tray buttons read as one sentence to a screen reader ("Puff bush, 2,500 Wool"), the builder hint is a live status, and the device's "more contrast" setting turns on high contrast.
16. **Languages (J7, J8).** All display text runs through `t()` in `fleecefall/src/strings.js`, with English as the key. European Portuguese is complete in `fleecefall/src/strings/pt-PT.js`. A Portuguese browser gets it from the first caption of the opening; Settings has a Language choice (*Same as this device*, English, Português) that applies at once, signs and all, and is saved with the other settings. Numbers follow the language too.
17. **WallSheep, the opt-in market district (H1, H2).** On the star map WallSheep first shows a gate: what it is, that it never asks for a wallet, signs or trades, and *Open WallSheep* or *Not now*. Once opened it is a district of its own: a columned market hall with a live price board, four venue buildings (Jupiter, pump.fun, Meteora, PancakeSwap), a Buy Wool desk that says why it is closed, and a kiosk to the classic exchange. *Hide WallSheep* (on the star map or in Settings) takes it away again. See [WallSheep](#wallsheep-h1-h2) below.
18. **Wool prices in the garage (F2).** The garage lists every vehicle with its Wool price from the one table the server sells from, and the cost of a full six-part build.
19. **Sound you can see (J6).** Every sound has a picture that carries the same news, listed in `cues` in `fleecefall/src/audio.js`. *Sound captions* in Settings also names the ones that matter (Wool paid, medal, rocket launch, not possible…) at the side of the screen.
20. **Fast first load, offline play and diagnostics (K2, K5, K6).** The page fetches all its modules at once, the loading mark is 16 KB instead of 476 KB, and after the first visit the game opens from this device in about 0.2 s, network or not. A chip says when the network goes and comes back; play and saving never wait for it. *Local diagnostics* in Settings keeps load and frame times and recent errors on the device, to read, copy or download. Phone mode is lighter: a lower pixel ratio and fewer stars on top of no shadows or antialiasing.
21. **Every kept feature has a door (Feature map).** Candy Kingdom now also opens the cinema programme, listening room, pilot album, crafting, gear, cloud flight, activity, trials and help; Loomworks adds VivaPath; a new *Outer islands* stop on the outer ring opens all eighteen orbital outposts. A test fails if any place or panel on the classic allowlist has no door in Fleecefall.
22. **Goals and season cups (F5, F6).** *Goals* in the pause menu and on the trophy shelf: today's three goals and the week's goal, with progress from the finishes the server recorded, reset countdowns and *Claim* or *Claim all*, paid through the ledger. *Season cups* shows each district's cup game this season, your cups, your totals and friends' cups.
23. **Visiting friends (G2).** *Visit* on a friend flies you to their island as the server shows it (stage, owned pieces and vehicles, verified medals). Their pilot waits by the shelf; walk up to like the island. *Island visitors* lists your visits, likes and recent visitors.
24. **Loomworks rooms (G11).** Make a room or join by code; text, who is here, 25- or 50-minute focus blocks with a live clock and a Wool claim, owner tools (code, remove), mute and report for people and single messages, and pinned share links for adults.
25. **The age question (L4).** The first social screen asks the birth month and year once. Under 16 keeps everything but the Flock; adult-only tools stay hidden under 18.
26. **Four universes, one game.** *Universe* in the pause menu switches the art direction of the whole game: The RocketSheep (the original), CartoonSheep (cel-shaded), Hand of YHWH (hand-drawn anime in ink and cel) and The Real Sheep (realistic 3D). The save, Wool, medals, friends and rules are the same in all four; only models, materials, light, sky, screen finish and the interface skin change. See [universes.md](universes.md).

## Languages (J7, J8)

- **English is the key.** Code writes `t("Your island grew!")` where the text is used, so it reads naturally and a missing translation falls back to English. Slots such as `{n}` are filled after translating, so a sentence can reorder them. Plurals are separate sentences (`1 medal` and `{n} medals`).
- **Tables** (games, districts, pieces, ranks, key names, server errors) keep their English and translate when read: data tables through `localise()`, message tables marked with `N_()`.
- **Kept in English:** game names, sheep and character names, and place names from the classic game (Fleece Speed, Wild Flock, Cloudspire, Bounce Bay), which are product names. District names and set pieces are translated. *Wool* is *Lã* and the Flock is the *Rebanho*.
- **Register:** the game speaks to the player as *tu*, with Portugal's spelling and words (ecrã, telemóvel, comando, rato, transferir). Any Portuguese browser, Brazilian included, gets the European Portuguese text, which reads better than English for them; a Brazilian dictionary can be added beside it.
- **The checks.** `node tests/fleecefall-strings.mjs pt-PT` lists any string the Portuguese file lacks. `tests/fleecefall.test.mjs` fails on a missing line, an unused line, or a translation whose slots or tags differ from the English. The classic game stays in English.
- **Adding a language** is a new file in `fleecefall/src/strings/`, one line in `languages` in `strings.js`, and its code in `languages` in `src/save/catalog.js` so the save keeps the choice.

## WallSheep (H1, H2)

- **One opt-in place.** The choice is a save flag (`wallsheep`), so it follows a signed-in player between devices. Until it is set, the star map card is a gate and `?wallsheep` links open that gate, never the district.
- **Market code loads only there.** `fleecefall/src/market.js` holds the price feed address, the token mint and the venue links. Only `wallsheep.js` loads it, with `import()`, when the player arrives. `tests/fleecefall.test.mjs` walks the static imports of `main.js` and fails if `market.js`, the feed host, the venue hosts or the mint appear in them; the browser test checks no market request is made before arrival. The wallet check stays with Aureus in the classic game, so it too loads only there.
- **Truthful states.** *Live* (read in the last 2 minutes), *Delayed* (the last good reading is 2 to 15 minutes old because refreshing failed), *Stale* (older than 15 minutes, shown greyed and struck through), *Unavailable* (no reading on this device and none from the feed, or no pool for the token). Each is written in words beside its colour, with how old the reading is. A missing number shows as a dash, never zero. The last good reading is kept on the device so a later visit shows it, marked by age. The feed is read every minute while the player is there and again when the network returns.
- **No trades, signing or pretend transactions.** WallSheep has no wallet code at all: the four venues are outside links that open in a new tab with `rel="noopener noreferrer"`, after a note that the site is not part of RocketSheep, that it is for adults, and the token address to check. A test fails if `market.js` or `wallsheep.js` gain signing, sending or wallet-connect calls or a POST. The Buy Wool desk is closed until its legal check and security review (H4, H6).
- **Same venues as the classic exchange.** A test keeps the venue addresses in step with `src/exchange.js` and the mint with `src/rules.js`.

## Performance and network (K1, K2, K5, K6)

Measured on 16 December 2026 in Chromium with network throttling, a gzip server like GitHub Pages, a fresh profile and three runs each (median shown). "Ready" is the first frame drawn with the controls live (`ff-playable`).

| Connection | Before this round | Now, first visit | Now, repeat visit |
|---|---|---|---|
| Slow 4G (1.6 Mbps, 150 ms) | 2.95 s, 808 KB | 2.47 s, 365 KB | 0.2 s |
| Fast 3G (1.5 Mbps, 560 ms) | 5.44 s, 808 KB | 4.50 s, 365 KB | 0.2 s |
| Broadband (20 Mbps, 40 ms) | 0.54 s | 0.47 s | 0.2 s |

- **Proposed budget (K1, please check):** ready within 3 s on Slow 4G, 5 s on Fast 3G and 1 s on broadband; repeat visits within 0.5 s; 60 fps on desktop and 30 fps or better on a mid-range phone in phone mode. The load figures above meet it; the measuring machine has a fast CPU, so a phone adds parse time, which the opt-in diagnostics will show from real devices.
- **What changed:** every module `main.js` needs is preloaded in `index.html` (a test keeps the list exact), so they load in parallel rather than one import level at a time; the 476 KB loading mark and favicon became a 16 KB WebP and a 6 KB icon; the display font is preloaded so signs never draw in a fallback font.
- **Offline (K5):** `fleecefall/sw.js` keeps every versioned file (`?v=` addresses never change) after first use and serves the page from the network first, falling back to the saved copy. Other hosts (the price feed, Live Flock) always go to the network. The browser test reloads the game offline. Cloud sync already queues while offline and flushes when the network returns (B6).
- **Phone versions (K3):** in phone mode (the Graphics setting, or Auto on a small touch screen) every Blender model loads its phone version instead (see "Phone versions" under Models): the twenty pilots are about 30% lighter, the rocket, pad and stations about half, 8 MB instead of 11.8 MB for the whole set, and the islands grow half the meadow's grass. A new player's home island on a phone downloads 1.1 MB of models (GodSheep, the pack, the rocket, the pad, four stations and the kit) instead of 1.9 MB.
- **Diagnostics (K6):** off by default. When on, it keeps load timing, a frame-time summary (median, 95th percentile, slow frames), graphics mode, screen size and the last 20 errors on this device. Error text is cut short and scrubbed of addresses, long hex, emails and query strings; it never includes the save, wallet, chat or account data, and nothing is sent anywhere.

## How the classic game fits in

Every game still plays in RocketSheep Odyssey with its classic rules until its rebuild lands in section E. Fleecefall opens it with a share link, `../?open=<key>&from=fleecefall`, and the classic game shows a **My island** button that brings the player back.

- `src/classic-links.js` is the allowlist of keys a link may open: places, menus and games. Nothing that buys, spends, equips, claims or changes settings is on it, so a crafted link can't act for the player. `room-1` to `room-3` open the Cinema, Laboratory and Clubhouse; `side-0` to `side-7` the side islands and bridge districts; `side-10` and up the orbital outposts. `tests/fleecefall.test.mjs` checks every link Fleecefall uses is on the list.
- `src/app.js` gained only `openShared()` and the My island link. Without `?open` the classic game behaves exactly as before.
- On every start and whenever the classic save changes in another tab, Fleecefall reads the `odyssey` save, derives medals with the same `migrateOdyssey` rules that B2 uses, and merges them into the v2 save (`syncClassic` in `fleecefall/src/rules.js`). Caught Wild Flock sheep join the wardrobe and the garage mirrors the classic one.

## Wool in this slice

All prices and payouts come from the F1 draft tables in `src/save/economy.js` and `src/save/catalog.js`, the same ones the server ledger uses (F2): set pieces, vehicles and parts are priced there, and a test checks every Fleecefall payout against them. Rocket parts, outfits and gear have catalogue IDs and draft prices too, sold in the island shop and the forge ([shop.md](../save/shop.md)); missions, stamps, eggs, crystals and XP come home through the passport ([passport.md](../save/passport.md)).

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
- **Sixteen games play inside Fleecefall** (section E, see [The rebuilt games](#the-rebuilt-games-section-e)); Moonpool Snooker and its two side games still open the classic table. Every rebuilt card keeps links to the classic version of its game.
- **District rank thresholds** of 3, 6 and 9 medal tiers, and one builder reward at Bronze and one at Gold per district.
- **Daily tufts** (5 × 500 Wool) give a reason to come home each day and a first purchase inside five minutes, alongside the tutorial grant.
- **Repeat finishes do not pay yet.** The classic save doesn't record every finish, so only new or better medals pay. Per-finish payouts come with the common game frame (E20) or the server-checked results (B5).
- **The garage spends Wool everywhere.** The classic Sheep for Speed garage buys vehicles and parts with the island's Wool, at the ledger's prices; signed-in players buy in the island shop. Candy credits were converted once by the B2 migration and are not converted again; classic race prizes and the classic pilot store still use them.
- **Star map search** finds games, classic places and panels in English and Portuguese; a game result flies there and a beam marks its pad. Press `/` or F on the star map to search.
- **Moonpool Snooker** shows as *Being built* and links to the house 8-ball table and the lounge until the snooker thread lands.
- **Island pieces are sold by the server ledger** as `piece/<id>/<n>`, the nth copy, up to 99 of one piece, at the prices in `islandPieces` in `src/save/catalog.js`. The server doesn't check district ranks for district pieces; the game does, and those pieces are cosmetic.
- **A signed-in purchase can't be undone** in the builder (the server has no refunds until H3), so Undo stores the piece instead and it stays owned.
- **Wool tufts are for guests.** The ledger has no tuft reward, and F1's daily goals (F5) take their place for signed-in players.
- **Fleecefall doesn't sign in by itself.** It reuses the classic account panel and its session for the tab, so there is one sign-in flow to secure. The server address is the one in `src/session.js` (A4 moves it to our own deployment).
- **Gamepad layout**: A jump, X use, B back, Y star map, RB build, Select home, Start pause, left-stick click or RT run.
- **European Portuguese is the second language**, for any Portuguese browser, with the player addressed as *tu*. Game, character and classic place names stay in English.
- **Settings, Controls and How to play are tabs of one panel**, reached from one pause-menu entry.
- **WallSheep is a Fleecefall district now, still opt-in.** It holds the price board and the venue links; the classic exchange (its tape and the Jupiter form) stays one kiosk away rather than being rebuilt, since trading is outside the game. The Jupiter swap form is not linked from Fleecefall directly: `swap-desk` is not on the classic allowlist because it starts a trade.
- **Market states:** live under 2 minutes, delayed to 15 minutes, stale after that, read every minute while in WallSheep. Prices come from DexScreener's public API, as in the classic game.
- **Sound captions are off by default** (every sound already has a picture); diagnostics are off by default and never leave the device unless the player copies or downloads them.
- **The offline copy covers Fleecefall only.** The classic game at the root is unchanged; it opens online as before.
- **Outer islands** is one star-map stop for the eighteen orbital outposts, on the outer ring beside Loomworks, so the Fleece Belt keeps its eight main islands.
- **Loomworks** appears on the star map with its rooms and what else exists today (the Big Computer and the VivaPath showcase); desks and the project shelf are labelled as still being built.
- **Goals need an account.** Guests see the day's goals but can't claim them, because only the server's records say a goal is done.
- **A visited island is read-only and built from the server's answer**, with the owner's pilot standing by the shelf as the place to like it. Tufts, the builder and the owner's stations don't work there.
- **The age question asks month and year with two lists**, never the day, and appears only when a social screen needs it.
- **Loomworks heartbeats every 12 seconds** while a room is open, and stop when it closes; a focus block counts only while the room stays open.
- **Live heats have ten checkpoints**, one at each tenth of a course, and the last only on a won finish. Heats are offered for the 28 events with a course and a finish line (rings, deliveries, beacons, circuit tracks, wing courses, surf and snow courses, Comet Capers chapters); matches, freestyle, puzzles and battles have none. The race plays wherever the event plays: the classic game today, a rebuilt game once it registers with the activity feed.
- **A run that ends without winning retires from the heat**, and so does leaving it; restarting during a heat keeps the checkpoints already passed but not the time.
- **Voice is everyone-in-voice-hears-everyone** in a room (up to twelve, peer to peer), with mute and leave; there is no push-to-talk yet. **Screen sharing is one presenter at a time, video only**, with a hint to share a window rather than the whole screen.
- **TURN relay: Cloudflare Realtime TURN** (decided; free-tier key set on staging and production, see `docs/server/voice.md`), minted by the Worker per call; STUN only where it is not configured.

## Models

Every model is made through `make(name, options)` in `fleecefall/src/models.js`, under a stable name. Each name builds a chunky primitive placeholder first. When `fleecefall/models.json` maps a name to a GLB, that file replaces the placeholder in place, in the running scene, with no change to game code:

```json
{ "ff.piece.pine": { "url": "../assets/fleecefall/pine.glb?v=0123456789ab", "scale": 1, "y": 0 } }
```

A variant name (`ff.piece.pine`, `ff.landmark.speed`, `ff.sheep.party`) overrides one variant; the base name (`ff.piece`) overrides them all. GLBs load with three.js's GLTFLoader (vendored in `fleecefall/vendor/`, r169 to match the game's build). An entry loads when the map is read, or with `"lazy": true` only the first time something shows that model. Every copy shares one loaded GLB, and freeing a world leaves that shared data alone.

### The 101 pilots

Fred's 2026 gallery added eighty pilots (numbers 21 to 100) to the twenty the game shipped with, and Lowfold's story added its villain, Sheep Devil (number 101), who joins the wardrobe in his own group once he has been caught: any medal in Devil's Due, the first rule that names one event of a game instead of the whole game. `docs/fleecefall/pilots.md` is the roster (name, save ID, the traits every art style keeps, colours, personality, battle move and how each is earned), and `docs/fleecefall/pilots.json` the same data. The save IDs follow the twenty in `src/save/catalog.js`; `src/save/pilots.js` holds the rules that open each earned pilot, read straight from the save (medal tiers, district ranks, island stage, owned parts and cars, set-once flags), so nothing extra is stored and an earned pilot never locks again. Aureus keeps the 1,000,000 $YHWH gate; nothing else is sold. WallSheep opens with Moonpool's Bronze rank, so opening the market district stays a free choice with nothing to win.

In the game, `fleecefall/src/pilots.js` has the wardrobe groups, the earn text and every pilot's battle power; the looks are in `sheepLooks` (`models.js`). The ten new Wild Flock sheep live on two longer trails after Star Harbour, Fernlight Hollow and Tidewind Cove, five sheep each. A pilot opening shows a "joined your wardrobe" note once. The classic-view games draw the newer pilots in their own colours through `fleecefall/src/classic-sheep.js`, which registers them with the classic model (`extraLooks` in `src/models.js`). While a pilot's Blender model downloads it flies as the placeholder sheep in its colours; the models arrived in batches of ten, by gallery group, and all eight batches are in: RocketSheep, Aureus, Candy Sheep, Golden GodSheep, Frost, Bubble, Pepper, Cotton, Nova and Mochi, then Blaze, Rally, WallSheep, Crown of Lyra, Cinder Regent, Rimewing, The Night Weaver, Kumo, Flint and Pip, then the island sports flock: Mare, Toru, Slush, Solstice, Topspin, Clementine, Mint, Rose, Skippa and Gale, then the racing and workshop flock: Axle, Vinyl, Drift, Piston, Vesper, Wooldart, Manta, Halo, Rivet and Tachyon, then the ten new Wild Flock sheep: Sporeling, Puddle, Bramble, Gloam, Dune, Nori, Opaline, Cumulus, Crackle and Flicker, then the heroes and adventurers: Kiri, Tsubaki, Sumi, Ryoku, Lotus, Orion, Fernwick, Iona, Morel and Zephyr, then the sweet shop and the band: Taffy, Sorbet, Mac, Truffle, Boba, Pogo, Tempo, Riff, Aria and Tambor, then the islanders and the cosmic legends: Postie, Captain Brine, Azulejo, Kepler, Orbit, Urze, Bram, Saffron, Onyx and Astral Crown. Sheep Devil (101) has his Blender model too, built on his own after batch 6 (`art/fleecefall/sheep/lowfold.py`), with his tail as a moving part. The sports flock's boards, bike and set pieces (wave, rail, ice trail) stay in the portraits, and so do Axle's wheel, Vinyl's flying paint, Vesper's confetti and Tachyon's pixel trail, and the new Wild Flock's set pieces (Sporeling's fern, Puddle's raindrops, Bramble's acorns, Dune's sand, Nori's bubbles, Opaline's shell, Cumulus's gust and leaves, Crackle's egg, Flicker's trail of lights) and the heroes' (Kiri's mist, Tsubaki's petals, Sumi's stroke of ink, Ryoku's jade swirl, Lotus's orbs and lotus, Orion's galaxy, Morel's butterfly and flying page) and the sweet shop's and the band's (Sorbet's puff tail, Mac's macarons, Truffle's ribbon of chocolate, Boba's splashes of tea, Pogo's pogo stick, the music notes round Tempo and Aria, Tambor's confetti) and the islanders' and the cosmic legends' (Postie's paper plane, Captain Brine's treasure chest, Azulejo's petals, Kepler's telescope, the nut at Orbit's magnet and his thrusters' flames, Urze's heather, Saffron's crocuses and butterfly, Astral Crown's planets); in the game the pilots carry what they hold (rackets, cues, Drift's steering wheel, Vesper's trophy, Rivet's wrench, Puddle's umbrella, Gloam's star, Nori's starfish, Tsubaki's fans, Sumi's brush, Fernwick's map, Iona's shield, Morel's spellbook, Zephyr's leaf glider, Taffy's ribbon of taffy, Sorbet's sundae, Truffle's whisk and bowl, Boba's cup and straw, Tempo's deck, Riff's guitar, Aria's microphone, Tambor's drum and sticks, Postie's mailbag and love letter, Captain Brine's spyglass, Azulejo's guitar, Orbit's magnet and tool belt) and wear the rest. The heroes' deep colours (navy, purple, dark faces) are a step lighter in their game models than in their portraits, because the game's film look darkens a deep colour to near black: the style guide's lighting section has the rule. The same holds for the band's brown faces and deep jackets, and a few small parts are built differently for the game than for the portrait where slimming would spoil them (Pogo's cream muzzle, Aria's pearls, Truffle's buttons, Taffy's sweets). In the last batch the deep colours of Bram, Saffron, Onyx and Astral Crown are lighter in the game in the same way, and the woolliest pilots (Urze, Bram, Saffron, Onyx, Astral Crown) are built with fewer, larger curls for the game, so that slimming leaves each curl round; Urze's long fleece and Astral Crown's galaxy hair are built coarse and kept whole. Postie, Orbit and Saffron are in the air in their portraits (a paper plane, thrusters, a leap) and stand on their hooves in the game. The racing flock's vehicles in the gallery art (a drift car, a rally truck, a jet dart, a turbine) are not built: the garage has the game's own. Pip is the little one: his model is the same size as the rest and `fleecefall/models.json` flies him at 0.88 of their scale. RocketSheep's bubble helmet and Vinyl's safety goggles are the only see-through parts in any model: the style guide's glass class, faint and one-sided, with no shadow and left off grey statues. Tachyon's blown-glass fleece is not see-through: it is a glossy fleece (the material class `gloss fleece`), which the fleece dye colours like any other wool, and Opaline's pearl fleece is the same class. Cumulus is carried by a whirlwind instead of legs, and with the thundercloud on his head he is the tallest pilot (1.88 in game units, where GodSheep is 1.70).

### The Blender pilots

All twenty pilots fly as their Blender models (`assets/fleecefall/sheep/`, sources and rebuild steps in `art/fleecefall/sheep/`). The eight starters are GodSheep, Party Sheep, CrazySheep, Cool Sheep, Astronaut, Engineer Sheep, Sunny Sheep and BeetjiceeSheep, at about 16,000 triangles and 500 to 670 KB each. The twelve Wild Flock sheep are Bonbon, Sleet, Berrybud, Quartz, Kip, Emberhorn, Bumble, Velvet, Lunelle, Jolt, Coraline and Supernova, at 14,000 triangles and about 480 KB each, each with its element look from the field guide. All are coloured by baked vertex colours with no textures, and all are lazy: a player downloads only the pilot they wear and the pack. The wardrobe shows Wild Flock sheep in grey until they are caught. The ten new Wild Flock sheep came with the gallery (batch 5, above) and are built like its other pilots, at about 16,000 triangles and 495 to 634 KB each.

A pilot entry carries a `rig`, so the player code keeps driving the same parts as on the placeholder:

```json
"ff.sheep.god": { "url": "../assets/fleecefall/sheep/god.glb?v=…", "scale": 0.58, "y": 0, "lazy": true,
                  "rig": { "head": "God_Head", "pack": [0, 1.18, -0.5] } }
```

- `body` becomes a group around the whole model, so the walk bob, the airborne lean and the edge backflip move it as before. Pilots without leg joints waddle from foot to foot instead of swinging legs, and the head gives a slow idle nod and looks up while flying.
- `head` is the GLB node named in `rig.head`, which sits at the neck pivot.
- Any other part an entry names by its node joins the rig under that name. Sheep Devil's `tail` is the first, in the house's map (`"tail": "Devil_Tail"`) and in the art universes': `swishTail` in `models.js` sways it at rest and flicks it wider at a run, and holds it still under reduced motion. The node's origin is the hinge, where the tail leaves his back.
- `rig.pack` seats the twin-rocket pack (`ff.pack`, the Engineer's own pack, 45 KB) on the pilot's back, and the two jet flames hang from its nozzles. The Engineer already wears one, so that entry lists the pack's nozzle exits (`rig.nozzles`) instead.
- `make("ff.sheep", { look, pack: false })` leaves the pack and its flames off, on the placeholder and on the GLB that replaces it: a pilot who walks a city as one of its people (Sheep Devil at his mill in Lowfold).
- `rig.tail` is optional: a GLB may name a tail node for the game to swish, as the placeholder Sheep Devil's is and as his Blender model does. Without it the rig's `tail` is empty once the model arrives.
- All numbers are in the GLB's own units, before `scale`.

The game lights with a sky and a sun but no environment map, so metal (gold horns, chains, the pack's tanks) gets a small sky-gradient reflection of its own instead of rendering black. The Aureus station's statue and the Golden ram landmark use the real GodSheep cast in gold once its GLB is in. The wardrobe shows each pilot's rendered portrait (`<art>.webp`, about 3 KB each).

### The rocket, the launch pad, the stations, the island kit and the underside

The player's rocket (`ff.rocket`) and the home island's launch pad (`ff.station.pad`) are Blender models too (`assets/fleecefall/island/`, sources and rebuild steps in `art/fleecefall/island/`): about 12,400 and 9,500 triangles, 250 and 270 KB, and lazy like the pilots. A model other than a pilot names, under `rig`, the GLB nodes that take over its placeholder's moving parts, and under `paint` the material to tint:

```json
"ff.rocket": { "url": "../assets/fleecefall/island/rocket.glb?v=…", "scale": 1, "y": 0, "lazy": true,
               "paint": "FFH GLB paint", "rig": { "flame": "Rocket_Flame" } }
```

- The hull is a white `paint` material. Each copy of the rocket gets its own copy of that material, tinted with the `paint` option it was made with (the player's `save.rocket.paint`), so two rockets can wear two paints.
- `rig.flame` becomes the model's own launch flame. A flame lit before the model arrived stays lit (the crash landing lights it at once), and it still casts no shadow.
- The pad's `rig.lights` lists its twelve deck lights, which the home island runs as a chase and district pads blink, as on the placeholder. Its deck top stays at the collider's height, 0.28, and its gantry stands clear of the rocket's fins.
- The garage, trophy shelf, wardrobe and builder's bench are Blender models as well (about 9,300, 3,200, 5,000 and 6,000 triangles; 120 to 290 KB). Each keeps inside its collider and under its label, faces the island's centre like the placeholder, and needs no rig. The garage's roll-up door is a node of its own (`Garage_Door`), ready to animate.
- When a model arrives, only the placeholder it replaces is removed. Anything the game has hung on the model since stays, such as the medals `fillShelf` puts on the trophy shelf. The shelf keeps the game's board heights (a board top at 0.15 + 0.66 per shelf), so every medal still sits on a board.
- The island kit (`ff.island.kit`, 1,800 triangles and 70 KB) is the ground cover of every big island: three grass clumps, daisies, pink blossoms, glowing moonbells, toadstools and three faceted stones, built in Blender. It loads the first time an island of radius 8 or more shows; until then the island keeps its simple tufts and edge stones, and the star map's little islands always do. `kitSpots(R, seed)` draws where everything grows: meadow patches of grass, a fringe of tall grass along the rim, beds of one kind of flower (every island gets each kind), stones round the edge with toadstools in their shade, and a few stones in the meadow. Each piece is one instanced mesh per material. The grass takes the island's `tuft` colour and the stones its `stone` colour; the flowers keep theirs.
- `clearIsland(island, [[x, z, r], ...])` keeps spots bare. The home island clears every station and the car (before the tutorial shows them too), the rocket (the crash site grows over once the rocket stands on the pad), the ledge and each placed piece, again whenever a piece is placed or removed; the district hubs clear their landmark, game pads, medal board and rocket pad, and WallSheep its plaza. Every spot is drawn whatever is cleared, so clearing one never moves the rest.
- The island's grass top carries its colour in its vertices: the island's `grass`, lighter and darker in soft seeded patches, and a little darker over the rim.
- The island's underside (`ff.island.under`, about 6,300 triangles and 220 KB) is the Blender rock every island floats on, in place of the noisy cone: five strata stepping inwards like a stack of plates down to a rounded tip, three hanging spires, boulders bedded in the walls, sixteen roots spilling over the rim, glowing crystal clusters, and little floating crumbs, two kinds of them wearing grass caps like tiny islands. It is modelled for an island of radius 1, hung under the dirt band and scaled by each island's radius, so one file serves every island from the star map's minis to WallSheep's stage. It loads the first time any island shows; until then the cone stands in. The rock, roots and caps take the island's `rock`, `dirt` and `tuft` colours, and the crystals glow in its `crystal` colour: cyan at home, each hub's accent, gold under WallSheep.
- The home island grows underneath too. `underSpots(R, seed, { stage })` sets one crystal per growth stage (0 to 9) in the model's sockets, a little bigger each stage, floats one more crumb per stage, and gives the fully grown island a big heart crystal under its tip. Other islands take `crystals` (hubs and WallSheep 5, the default 3). The crumbs are seeded, so an island looks the same each visit, and float clear of the rock.

### Phone versions (K3)

Every model in `fleecefall/models.json` except the island kit also names a `phone` GLB, in a `phone/` folder beside the full one. `setDetail("phone")`, which `main.js` calls in phone mode before anything loads, makes the loader fetch those instead; desktop never downloads them, and the offline copy keeps whichever version was played.

```json
"ff.sheep.god": { "url": "../assets/fleecefall/sheep/god.glb?v=…", "phone": "../assets/fleecefall/sheep/phone/god.glb?v=…", … }
```

- A phone version is the same model with fewer triangles: the same nodes (so the rig, head, pack seat, flames and pad lights work unchanged), the same materials (the rocket's paint) and the same vertex colours. `art/fleecefall/phone.mjs` makes all of them from the full GLBs in one run.
- Eyes, shades, teeth, tongues, glows and every part under 500 triangles keep every triangle, and the head's skin round the mouth moves at most half as far as the rest, so faces look the same. Thin pieces (chain links, fur strands, drawstrings) are held to a quarter of their own thickness, so they keep their shape; round wool curls and big surfaces lose the triangles a phone screen can't show.
- Pilots go from 14,000–16,000 triangles to 8,800–13,600 (Cool Sheep's fur coat keeps the most), and from 455–660 KB to 270–490 KB. The rocket goes from 12,400 to 6,200 triangles, the pad from 9,500 to 6,200, the stations to about half, and the pack from 2,400 to 740.
- In phone mode `kitSpots` marks every other meadow clump as spare and the island leaves those out; the tall fringe along the rim, every flower and every stone still grow, so an island keeps its outline and colours.
- The underside's phone version is about 2,300 triangles, and phone mode floats every other crumb; every crystal still grows.

| Name | Variants | What it is |
|---|---|---|
| `ff.sheep` | every sheep ID from `src/save/catalog.js` (all 101 have a Blender model: the first 20, the gallery's eight batches, 021 to 100, and Sheep Devil, 101) | Pilot with twin-rocket pack. Rig: `body`, `head`, `legs` (four on the placeholder, none on a Blender pilot), `flames[2]`, `pack` |
| `ff.pack` | | The twin-rocket pack a Blender pilot wears, in the pilot's units. Nozzle exits in `nozzles` |
| `ff.rocket` | | The player's rocket, a Blender model. Rig: `flame` (the model's `Rocket_Flame`); the hull takes the `paint` option |
| `ff.island` | `kit` (the ground cover), `under` (the rock beneath) | Floating island, built at the stage's radius; `ff.island.kit` is the Blender ground cover it scatters and `ff.island.under` the Blender rock it hangs under itself, with its crystals and crumbs (see above) |
| `ff.station.pad`, `.garage`, `.shelf`, `.wardrobe`, `.bench`, `.aureus` | | Home island stations. All but Aureus are Blender models; the pad's rig is `lights` (twelve), the Aureus statue is the GodSheep GLB in gold |
| `ff.medal` | tier 0 to 3 | Medal on a stand |
| `ff.kiosk` | | Game pad in district hubs |
| `ff.loom` | | The central wool-star |
| `ff.piece` | the 34 piece IDs in `fleecefall/src/data.js` | Builder set pieces |
| `ff.landmark` | `speed`, `sport`, `sky`, `story`, `moonpool`, `wallsheep` | District hub centrepieces; `wallsheep` is the market hall |
| `ff.venue` | `jupiter`, `pump`, `meteora`, `pancake` | WallSheep's venue buildings. Rig: `top` (the spinning emblem) |

## The common game frame (E20)

`src/frame.js` puts every classic game's pause and results screens in one frame. Pause always offers Resume, Restart and Leave (added only where a game's own screen lacks them) and says that Esc or Start resumes. Every results screen leads with the same strip: the medal the run raised, the game, and the Wool it pays on your island, worked out by the same `syncClassic` rules Fleecefall pays with, without changing either save. Signed in, it says the Wool waits for the server. With a Fleecefall island, a *Collect on my island* button goes home. The games' own summaries stay inside the frame, so nothing they show is lost; the rebuilt Fleecefall games will use the same frame directly.

## The rebuilt games (section E)

Every game but Moonpool's plays inside Fleecefall on one frame, `fleecefall/src/play.js`: a game card lists its events by group with your medals and why a locked one is locked, choices the game offers (Fleece Speed's assists and rival pace), a friends board and classic links. A run gets the frame's HUD (title, figures, a bar, calls, hints, a countdown), Esc or Start pauses (Resume, Restart, Leave, the game's keys), touch buttons on a phone and a gamepad. The results card shows the medal, the lines the game reports, its medal targets, the Wool (guest pay, the signed-in claim, or *practice pays no Wool*), a first-medal bonus, a game tier or district rank reached and, when the run opened one, a chapter of the island story. Results go through `finishRun` in `rules.js` as `finish` claims, with the ledger's ceilings.

Rules come from the classic pure modules, so a game plays as it did and its medal ids are the classic ones (`src/save/migrate.js`): a medal won in either game is the same medal.

| Game | Module | Events |
|---|---|---|
| Fleece Speed | `game-speed.js`, `speed-assist.js` | Street and Orbit cups (ten events; the Finals open with six tiers from their cup), ten driving-school lessons, free drive (street or orbit) and four routes. Choices: auto gas (on by default with touch), steering help, braking help, rival pace, vehicle for free drive |
| Cloud Court | `game-court.js` | Quick play, Sky Cup (three rounds in order), Star Tour (four courts after the first Sky Cup round), three drills |
| Comet Wing | `game-wing.js` | Three routes; best-flight ghost on this device |
| Lyra's Lantern | `game-lyra.js` | Four chapters in order, solo; seals kept in the save |
| Rocket Circuit | `game-circuit.js` | Five tracks; Pulse class per track after finishing it in the standard class |
| Ring Rally | `game-sky.js` | Ten rings round the Speed island; free-flight gates (E24) with a best lap |
| Sky Mail, Comet Chase | `game-sky.js` | Four stars, seven moving beacons, with an arrow and height cue |
| Comet Capers | `game-capers.js` | Six chapters in order; Macaron Run (E26, `game-hop.js`) as a bonus run |
| Wild Flock | `game-wild.js` | Four trails of three wild sheep (caught sheep join the flock and the wardrobe); Flock Duel against a computer rival |
| Sunbreak Surf, Snowboard Downhill | `game-festival.js` | Course, freestyle and practice on three stages each; Echo Bloom on the Surf card and Nova Bounce on the Snow card (Star Festival, E22) |

Also in Fleecefall: **My activity** (E23, `activity.js`, the Sport district's *Step counter*), the classic pocket step counter with the same on-device total; and the **island story** (E13, `story.js`, the Story district's *Island story*), seven chapters that open by playing.

Medal ladders, where the classic game had none or they needed a Fleecefall version (please check):

- **Cloud Court:** a win is bronze. Quick play (first to five): silver conceding three or fewer, gold one or fewer. Cup and tour (15, 30, 40): silver conceding two or fewer, gold to love.
- **Lyra's Lantern:** cleared is bronze, half the hearts left silver, all but one gold.
- **Rocket Circuit:** finishing with shield is bronze, a podium silver, a win gold (the classic ladder).
- **Ring Rally:** eight rings bronze, ten silver, ten in under 12.5 s gold. **Sky Mail:** all four bronze, under 18 s silver, under 12 s gold. **Comet Chase:** all seven bronze, under 22 s silver, under 15 s gold. An autopilot test checks that flying without boost is silver and with it gold; playtests should tune these (the classic ladders were for a different course).
- **Comet Capers** and **Macaron Run:** the classic ladders.
- **Wild Flock trails:** win all three battles bronze, catch one silver, catch all three gold. Star balls are kept in the save (five, two back per finished trail), so gold is a choice. **Flock Duel:** a win bronze, with 40 HP left silver, 70 gold.
- **Surf and snow:** the classic `medals()`.

Other decisions: lessons, routes, free play, drills, practice runs and the two festival extras are *practice*: they keep their own record in the game's progress and pay no Wool (a lesson would otherwise pay a flagship's finish). Echo Bloom and Nova Bounce have no medal id in the save schema, so they live on the Surf and Snow cards. Lyra's online partner stays in the classic game. Wild Flock battle stats grow one level per sheep caught, plus step bonuses from My activity.

Tests: `tests/fleecefall-play.test.mjs` (payouts and ceilings, catalogue ids against the classic medals, locks, assists finishing races hands-off, jetpack and hop autopilots against their ladders, Wild Flock trail balance, the story) and `tests/fleecefall-games.py` (every card, every kind of event starting, pause, four games to the results card, My activity, the story and the phone layout; its own CI shard).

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
| `fleecefall/models.json`, `assets/fleecefall/sheep/`, `assets/fleecefall/island/`, `art/fleecefall/` | The model map, the Blender pilots and pack with their portraits, the rocket, the launch pad, the stations, the island kit and the underside, and the Blender sources that built them |
| `fleecefall/src/online.js` | Live Flock session, cloud sync and account calls |
| `fleecefall/src/social.js` | Sync badge and choice, Flock, safety tools, boards, Wool history, data export and deletion |
| `fleecefall/src/strings.js`, `strings/pt-PT.js` | `t()`, the language choice, page text, and the European Portuguese dictionary |
| `fleecefall/src/wallsheep.js` | The WallSheep district, its gate, price board and panels |
| `fleecefall/src/market.js` | Price feed, states and venue links; loaded only in WallSheep |
| `fleecefall/src/diagnostics.js` | Opt-in local diagnostics |
| `fleecefall/src/play.js`, `play-events.js`, `game-*.js` | The rebuilt games: the frame, the event catalogue with locks and medal ladders, and one module per game |
| `fleecefall/src/activity.js`, `steps.js`, `story.js` | My activity and the island story |
| `fleecefall/src/together.js` | Goals, season cups, island visits, Loomworks rooms and the age question; loaded on first use |
| `fleecefall/src/loom-calls.js` | Loomworks voice and the view-only shared screen over WebRTC (G11) |
| `fleecefall/src/live-heat.js`, `src/live-heats.js` | Live heats (G6): the panel, the race overlay, and the shared event table, clock and checkpoint queue |
| `src/activity-feed.js` | Part of the common frame: games report start, progress, finish and leave; live heats listen |
| `fleecefall/sw.js` | The offline copy |
| `src/classic-links.js` | Allowlist for links into the classic game |
| `src/frame.js` | The common game frame (E20) for pause and results screens |
| `live-flock/testing/dev-server.mjs` | The real worker on an in-memory database, for browser tests and local play: `node live-flock/testing/dev-server.mjs 8787 2` prints signed-in sessions |

Share links into Fleecefall itself: `?district=speed` (or any district), `?map`, `?build`, `?wardrobe`, `?shelf`, `?settings`, `?wallsheep` (the gate until the player opts in), `?opening`. `?nosw` skips the offline copy, for measuring.

## Tests

- `tests/pilots.test.mjs` (Node, in Verify): the 101 save IDs and the roster data, every earn rule against the roster, district ranks against the trophy shelf, a save opening pilots as it grows, a hand-edited save unable to wear a locked pilot, every pilot's look, group, earn text (English and Portuguese) and battle power, the new wild sheep in the classic shape, and the two long trails cleared by careful play and lost by charging in.
- `tests/fleecefall.test.mjs` (Node, in Verify): the catalogue and link allowlist, medal sync and payouts, signed-in claims, ranks, builder rules, growth, tufts and repair of the Fleecefall save section.
- `tests/fleecefall-models.test.mjs` (Node, in Verify): every file `fleecefall/models.json` lists exists, is a glTF binary at its current `?v=` version, uses only extensions the game reads, and stays inside its triangle and size budget; pilots download only when worn; a pilot made before its GLB arrives is dressed in place with the same rig object, standing on the ground at about the old height, with flames under the pack; the Engineer flies on the nozzles built into the model; a Wild Flock pilot shows its placeholder until its own GLB arrives; the rocket keeps a flame lit across the swap, casts no shadow from it and wears the player's paint, one material per copy; the pad runs its own twelve lights with its deck at the collider's height; each station stands on the ground inside its collider and under its label; the trophy shelf keeps the medals hung on it before its model arrived, with a board under every medal; the statue is the real GodSheep in gold; freeing a world keeps shared GLB data; the island kit grows every piece on a big island in that island's colours, the same seeded layout each visit, with the moonbells glowing, cleared spots bare (and growing back when freed) and the star map's little islands left alone; the Blender underside replaces the cone under every island, hangs from the dirt band's foot at the island's radius, its rim on the band's foot and no rock poking up through the meadow, wears the island's rock, dirt, grass and crystal colours, sets one crystal per growth stage on the home island (and the heart at the last), floats its seeded crumbs clear of the rock, and frees nothing shared; the house's own Sheep Devil wears his stand-in's tail until his model arrives, then hinges the model's tail at his back, clear of the ground, swings it both ways at a run, rests it under reduced motion, and seats the pack on his cape when he flies; every model but the kit has a phone version that is lighter in triangles and bytes, inside its phone budget, with the same nodes and materials, and phone mode loads only those and grows half the meadow's grass while keeping the fringe, flowers and stones, and floats half the underside's crumbs. Run it with `--write` after replacing a GLB to refresh the versions, the phone ones included.
- `tests/fleecefall.py` (Playwright, in Browser suites): opening and skip, keyboard walking and jumping, the tutorial and grant, builder purchase, undo refund and reload, pause menu and wardrobe, edge recovery, star map flight to a hub and home, a game opening in the classic game with the My island link, a classic clear coming home as a medal paid once, a veteran save carrying over, the phone layout with touch controls and reduced motion, keyboard-only menus, key rebinding and a gamepad, and, against a local Live Flock, a synced signed-in game, the grant and a piece paid through the server, a friend request and accept, a private name, mute, report and block, and data export and deletion. It also builds by keyboard (arrows, R and Space), uses the touch Rotate button on a phone, and plays a Portuguese browser in European Portuguese, switching languages from Settings. Section 13 plays goals with a server-paid claim, season cups, a visit and a like, the owner's visitor list, a Loomworks room between two pilots with text and a focus block, and the age question for a pilot who hasn't declared one. Round 4 adds WallSheep end to end (the gate, no market request before arrival, live, stale and unavailable prices from a stubbed feed, a venue link), sound captions, the diagnostics report, the offline chip and an offline reload.
- `tests/fleecefall.test.mjs` also checks that market code stays out of start-up, the market states and cache, that every sound has a visual cue, the diagnostics scrubbing, the preload list, and that every classic place and panel has a door.
- `tests/fleecefall-strings.mjs` lists every display string, for the translation test.

## Next

Playtests should tune the new medal ladders and Fleece Speed's divisions (E2, T21) and rivals (E3, T22). Live heats (G6) and Loomworks voice and screen sharing are in PR 33; calls need the TURN settings in `docs/server/voice.md` for strict networks. Room-level mute needs the live relay to read the mute list. The garage (F4) and wardrobe outfits (C7) need their item catalogues. The set pieces and the district landmarks drop into `fleecefall/models.json` the same way the pilots, the rocket, the pad, the stations, the island kit and the underside did.
