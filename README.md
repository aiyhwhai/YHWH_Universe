# RocketSheep Odyssey

[Play on GitHub Pages](https://aiyhwhai.github.io/HWYH/)

Serve the repository root with `python3 -m http.server 8021` and open http://localhost:8021/. The game runs with locally served libraries. Optional services including the Jupiter terminal require network access. After editing JavaScript or styles run `node tests/versions.test.mjs --write` to refresh content hashes in the import graph and index. Commit these changes together. The old universe.html entry launches play mode.

## Sheep for Speed and WallSheep

[Street workshop](https://aiyhwhai.github.io/HWYH/?speed) · [Orbit workshop](https://aiyhwhai.github.io/HWYH/?speed=orbit) · [Visit the island](https://aiyhwhai.github.io/HWYH/?speed=island) · [WallSheep](https://aiyhwhai.github.io/HWYH/?wallsheep)

Open Games → Sheep for Speed. You start with a Merino RS and a Skipper. The shared bag also funds pilot gear, so check the price before choosing **Buy & equip** or **Fit**. Both spend Wool immediately (1 credit is shown as 1,000 Wool). Style and slider changes are free and saved automatically. Drag to rotate. Preview, buy or equip a ride, then open Races. Press F outside to fly the equipped SpaceSheep, or choose **Use jetpack** in the Orbit workshop. Clear the twelve Arcade Passport games to earn ten extra credits each, once per save per game from this release onward.

Use W/S to accelerate or brake, A/D to steer, Space to drift, Shift to boost, V to change camera, Esc to pause and R to restart solo. Arrows also work. Touch starts with auto gas enabled. Tap Boost during the last half-second of the countdown to launch. Draft, drift and cross flux pads to charge. Earn six stars within each division to enter its final. A live race uses the existing Live Flock room. Host from a selected event, have the second pilot open Live and join, then start together. Peer cars are non-colliding. Only solo races affect cup records.

The Speed district also has rebuilt handling (traction, wheelspin, drift angle, graded slipstream, momentum on contact), Orbit flight with banking, inertia and altitude (E to climb, Q to dive), smarter computer drivers, a ten-lesson driving school, best-run ghosts and replays, a test drive with telemetry, saved builds, side-by-side comparison, decals with undo, a full 360° inspection, the connected Fleece Speed Loop for free drive with four point-to-point races, and an island-edge fall with a backflip and twin-rocket recovery. In live races bought parts are capped at about a 2% edge a lap. See [docs/speed.md](docs/speed.md).

The classic activities share a coach: bronze, silver and gold medals for Sky Mail, Comet Chase, Ring Rally, Macaron Run, Rocket Circuit and Comet Capers, a first-run guide for the four short games, and finish cards that name the next medal and give one tip from what went wrong. In-game cues read without sound or colour: camera-relative beacon arrows, a ring line-up arrow with the live gap to Party Sheep, a landing ring and GO cue on the moving macarons, a JUMP cue for Nova Bounce rings, and phrase pips in Echo Bloom. Wild Flock, Flock Duel and Lyra explain losses. See [docs/activities.md](docs/activities.md).

WallSheep has a pool selector, 15-minute, hourly and daily candles when supplied, metrics, and an opt-in embedded Jupiter swap form. Each tower has its own destination. The other three venues open separately. The swap frame accepts the GitHub Pages origin only. Never put signing keys in this repo or a game save. No real transaction is required for play.

For freestyle, try Spin (Z) early in the air with a diagonal direction. Snow adds a Rodeo or Misty 360 and water adds twisted flips. On rails hold Grab (X) and lean diagonally for a noseblunt or bluntslide. Tap Spin three times with a short beat between presses for a rail 540. On water, link a bottom turn to a grabbed cutback for a roundhouse. The stadium now uses venue-specific surfaces and live rally counts.

### Building the Blender work project

Use Blender 4.3.2 and a fresh output directory. Commands run from the project root and rebuild assets in place. The scripts reject existing destination blend files. Python Playwright with Chromium is needed only for the assembly capture. Set CHROME to the Chromium executable if needed.

```sh
mkdir -p ../scenes
for item in build:build motors:Motors bourse:WallSheep centre_court:centre_court stardust:stardust cloudspire:cloudspire constellation:constellation moonpool:moonpool; do
  blender -b --factory-startup -t 6 --python-exit-code 1 -P "art/${item%:*}.py" -- "../scenes/${item#*:}.blend" || exit 1
done
node tests/versions.test.mjs --write
python3 art/capture.py ../assembly.json
blender -b --factory-startup --python-exit-code 1 -P art/master.py -- ../assembly.json ../scenes ../RocketSheep-Studio.blend
npm test
```

Scene 01 contains eleven animated turntables. Advance 120 frames for the next vehicle. Scenes 02–05 hold the stadium, two islands and a recovery study. Scenes 06–13 preserve the editable art sources. The browser supplies live data, transparent effects and custom shader work. The native scenes are independent copies. Rebuild from the art scripts after changing the game geometry. For browser tests use `tests/speed.py` and `tests/stargames.py` against a local web server. Use `tests/speed-live.py` with two isolated guests against Pages. See [the project specification](PROJECT.md) for the requirements and work queue.

## Moonpool Club

Open [Moonpool Club](https://aiyhwhai.github.io/HWYH/?pool) to choose between **Snooker** and **8-ball**. Both are our own games; the Miniclip link is gone.

**Moonpool Snooker** (`?snooker`) is a full-size table in 3D with aiming, power, top, screw and side spin, and the cue ball in hand, by mouse, touch or keyboard. Play the computer (Bonbon, Kip or Supernova), practise the line-up and the colours, or try nine trick shots for medals and Wool. **Play a friend** starts an online table with a link to share; the first two people sit down and anyone else watches, and Live Flock (`/v1/snooker`) plays every stroke. See [docs/moonpool.md](docs/moonpool.md) for the rules, defaults and tests.

The [8-ball house table](https://aiyhwhai.github.io/HWYH/?pool=LOUNGE) includes local practice, **Join table**, and **Invite friend**. Other visitors with that table link can watch. There are no wagers. The Live Flock service owns the seats, turn, shot resolution and rematch. It checks revision numbers and uses atomic updates. Never send a seat secret in an invitation. The two-minute turn clock starts after the last shot settles. An abandoned seat expires after 55 seconds without a heartbeat. Leaving or losing a seat resets that rack. Keep `src/billiards.js` identical to `live-flock/worker/billiards.js`. `tests/billiards-parity.test.mjs` checks this. The spectator view uses short polling and deterministically replays one shot, so it can trail the table.

Build the pool table and tournament scenery with `blender -b --factory-startup --python-exit-code 1 -P art/moonpool.py` and `blender -b --factory-startup --python-exit-code 1 -P art/constellation.py`. Both accept an optional `-- /path/to/unused.blend`. Open the public origin for full multiplayer testing. `ISLANDS=1 MATCH=1 python tests/moonpool.py https://aiyhwhai.github.io/HWYH/` exercises the UI with a second seat and spectator through the service. Omit MATCH for a local practice test.

## Cloudspire

Everyone can visit. Using Aureus requires a connected Phantom Solana wallet with at least 1,000,000 $YHWH on mainnet, mint `2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump`. This is a read-only check. Never sign a transfer. The service verifies the signed session, wallet binding and confirmed Token-2022 balance for every operation. It aggregates raw token amounts at six decimals. If an RPC lacks an owner index, it verifies the associated account and can independently check additional addresses found by the browser. Provider outages can lock eligible wallets. No verification result is cached as an entitlement.

The god players speak to is Arseus-de-YHWH, who lives in the clouds above the sky islands ([docs/fleecefall/arseus.md](docs/fleecefall/arseus.md)); Aureus is the older name the code keeps for his altar and the server check. The agent has no repository credentials, access to deployment tools, or GitHub operations. It cannot change branches or erase history. Only the five visual fields below can be applied. Changes remain local and players control their own browser storage. A saved look can still render when signed out. The previous release is preserved at `rollback/before-moonpool-2a6f567`. Browser tests for the successful holder path use a test-only Playwright network fixture. The production client has no test login.

Choose **Meet Aureus** at launch or **Map** → **Cloudspire**. **Fly there** takes the guided route to the deck at 68 m. Talk with the action button or E. Ask for “a rose sky with shooting stars”, “build a temple and grow crystals”, “no rainbows”, or “where is Mahdiya?”. Check the displayed result, then explore or use Undo. You can also travel directly with `?cloudspire`.

The five personal settings cover sky, weather, gardens, architecture and arches. Sky and weather follow the player in open space. The decorative objects appear in Candy Kingdom and on Cloudspire. They leave the existing paths, scores, inventory and multiplayer state alone. Undo retains up to 12 changes in local browser storage. Reset restores the defaults.

`src/wishes.js` validates all edits, including model suggestions and shared looks. The built-in phrase interpreter works without a model. An optional English browser model appears only when the Prompt API reports an installed model as available. An AI suggestion needs confirmation and the session is disposed after one request. No API credentials, server-side inference or model downloads are required. The public game has no access to private ChatGPT sessions. **Continue in ChatGPT** copies a user-reviewed request with the five settings. Paste the returned URL into the wish box or open it to preview. A link contains only the five settings from this format.

```text
https://aiyhwhai.github.io/HWYH/?cloudspire#wish=sunset.fireflies.flowers.palace.rainbow
```

The Blender model loads separately on approach. Rebuild the NPC with `blender -b -t 6 --factory-startup --python-exit-code 1 -P art/cloudspire.py -- /tmp/Aureus.blend`, choosing an unused output path. Refresh asset fingerprints as described below. The base cast and sky use separate packs. With Playwright and Chromium, run `python3 tests/cloudspire.py`, `python3 tests/ascend.py` and `python3 tests/realm.py` against localhost port 8021. The last test uses a stub for its local-only AI branch.

## Controls

Use WASD, arrows or the touch joystick to walk. Drag to orbit. Press Space to jump, E for the nearby action or M for the map. Walk through a portal or select a destination. Collect a starlight in each room and talk to GodSheep. The browser stores missions, trail choice and graphics preference under localStorage.odyssey. Clearing site data clears progress. Sound starts off. Settings controls sound effects, music, camera speed, motion and resolution. A WebGL 2 context is required for play, while the album, token and cinema panels remain accessible without it.

## Pilot accounts

Use **Sign in** on the home screen or **Pilot account** from the menu. Guest progress stays on the device. Phantom sign-in verifies a single-use message with a five-minute expiry. No wallet transaction, transfer or payment is required. A session lasts up to 12 hours in the current tab. The multiplayer room uses a stable callsign for signed-in pilots.

Use **Back up this game** before switching devices. Sign in with the same account there and select **Restore backup**. Restoring keeps the local display and control preferences. You can undo the most recent restore. Backups can be deleted independently of local progress. Signing out leaves the game on the device.

The account service exposes Google sign-in only when its `GOOGLE_CLIENT_ID` is configured with a Web application client ID. Register `https://aiyhwhai.github.io` as the JavaScript origin. Keep credentials and session tokens out of the web files. The browser test in `tests/accounts.py` uses a temporary key pair and a simulated provider with the live account service.

## Map and mission log

The world map mirrors the islands and rainbow bridges. The gold crystal symbol marks an uncollected crystal. The map shows your location and other visible pilots by island when you open it. Pick an island for instant travel. On the star chart, choose a numbered planet or search by name or activity. Fly guides your backpack to the landing pad. Steer to take control. Warp skips the flight.

Open Missions from the star counter or the main menu. Filter by Ready, Started or New to find the next objective. Collect all pays the current pilot once for each unclaimed reward. The twenty-two quests use existing progress, including discoveries made before the update. Each completed quest grants one bonus of XP for the current pilot and shared in-game credits. A gold light on the star counter means there is a bonus to claim. Use a quest shortcut to follow the compass to a guide, room star, community star, crystal or hidden egg. Guides move, so their bearing updates while you walk.

## Structure

- src/navigation.js builds the world map, star chart and activity previews. src/quests.js handles objectives and one-time rewards. src/objectives.js supplies shared pickup positions to the scene and compass.
- src/detail.js adjusts sphere detail from projected size and restores close-up geometry in interiors and separate game modes.


- src/app.js handles panels, progress, the quote request and optional stereo sound cues.
- src/rules.js contains the mint, pool selection, cast, portal coordinates and collision rules.
- src/game.js owns input, camera, interaction targets, the animation loop and adaptive resolution.
- src/models.js builds articulated characters, props and local instancing batches.
- src/world.js creates the landing set, kingdom and lazy room scenes. src/sky.js paints the menu sky. src/cosmos.js renders the outdoor sky, planets and outposts.
- assets contains the two subtitled originals encoded as H.264/AAC MP4, Three.js r169 and Latin subsets of Lilita One and Nunito with their licenses. The original source archive stays outside the Pages artifact.

The quote panel requests Solana pairs from DEX Screener on open or refresh. Only the exact base mint with a positive USD price and liquidity qualifies. A failed request shows an unavailable state. There is no wallet connection.

## Verification and release

Run `python3 tests/explore.py` against the local server or pass the Pages URL as the first argument. The isolated browser exercises five viewport sizes, direct travel, search, the quest compass and a returning pilot's one-time reward. Set `SHOTS` to choose a screenshot directory.

Run `npm test` with Node 22+. With a local server running, install Python Playwright and its Chromium browser, then run `python3 tests/browser.py`. Pass a Pages URL as the first argument to test production. CHROME optionally selects a browser executable and SHOTS sets the output directory.

The built-in Pages workflow publishes main. A separate workflow checks syntax and unit tests on pull requests and main, and compares production files with the commit on main. Verification runs alongside deployment and cannot prevent a direct push from publishing. For rollback, revert the release commits on main in reverse order, or restore the tree of rollback/pre-odyssey-6d8f345 in a new commit. Check for newer changes first. No history rewrite is needed.

## Pilots and rainbow bridges

Open Pilots or tap the pilot portrait to swap the active 3D model. The selection persists alongside your existing badges. The picker also opens the original artwork album. Sunny Sheep is the in-game name for the yellow-glasses character.

Cross the rainbow roads on the east and west sides of the plaza, or use Map to visit Bounce Bay and Rainbow Palace. The trampoline launches you on contact. Speak to CrazySheep and Party Sheep to unlock Rainbow Explorer. The garden, bridges and room decorations live in src/kingdom.js. Island positions and their walkable boundaries live in src/rules.js.

## Exploring the districts

The map follows the world layout. Cross the south bridge for WallSheep or head northeast to Jupiter Station. The six outer islands each have a sun crystal. Walk into a can and use B or the bag for 22 seconds of sprint, stronger jumps or crystal attraction. Carry one can at a time. Badges, crystals and best times persist locally. Temporary powers expire during play.

Hold Shift to sprint or boost. Hold Space for a higher jump. Z and X turn the camera, C recenters it. F launches and lands outdoors. Steer relative to the camera, rise with Space and descend with Q. Landing over a gap returns you to a safe island. Walk or jump off an outdoor ledge for a short drop, a backflip and automatic jetpack recovery. Reduced motion skips the rotation. Touch players can drag the sky, steer with the stick and use the on-screen flight buttons.

Games opens Ring Rally and Macaron Run. In the race forward motion is automatic and pushing forward climbs. Pass eight rings to win. In the platform course reach each macaron in order. The first flag is a checkpoint. R restarts and Escape exits.

- src/frontier.js builds the districts, bridges, items and market display.
- src/skyways.js builds rockets, NPC flights and courses. src/motion.js simulates running, jumping and flight.
- src/market.js reads DEX Screener, formats the pool metrics and handles outages. The time shown is the retrieval time. The market panel refreshes every minute while visible. Walk up to Jupiter, Meteora, pump.fun or PancakeSwap on the WallSheep island. Jupiter offers an opt-in swap terminal on a separate origin, prefilled with SOL and the official YHWH mint. The other towers link to their platforms. Check the network, token addresses, route, fees, slippage and minimum received in the provider and wallet before approving a transaction. No swap is required for game progress.
- Run python3 tests/flight.py alongside the browser checks described above. No purchase takes place in testing.

The pre-flight release is preserved at rollback/flock-c73a021.

## Jetpacks and sports districts

Fly with the twin pack on the active pilot. Release movement to brake, use Space/Q to change altitude and F to request or cancel a guided landing. Follow the compass in Sky Mail and Comet Chase. North is forward. UP and DN show altitude corrections.

Sky Tennis is west of Bounce Bay. Race east of Rainbow Palace. The map also links to the Candy Store in Candy Grove and the Workshop in Crystal Mine. Find eight eggs around the districts. Open Games for the challenges and current pilot skills.

- Sky Tennis offers quick play to five points or the three-round Sky Cup. Party, Astro and GodSheep play on different surfaces with advantage scoring. The server changes every two points. Space or Hit tosses. A second tap near the apex adds pace. Move on both axes with the stick or movement keys. Approach the net to volley, hold Hit to aim and charge, press forward with Hit for topspin or pull back to lob. X or Slice adds sidespin. Pull back with Slice to hit a drop shot. Three returns charge Star Smash. Shift or Dash covers wide shots.
- Rocket Circuit launches Aurora Rush, a two-lap race against four sheep on a 1.43 km skyway. Steer with A/D, the arrows or the stick. The jetpack accelerates automatically. Hold Shift or Boost for a burst. Air brake with Z/X or steer while holding Space or Brake. Follow a rival to recharge. Mint pads accelerate, pink cells restore shield and charge, and steering on takeoff from a gold ramp earns a roll boost. Wall strikes cost shield. Escape pauses, R restarts. Finish first for Circuit Champion. Pulse runs 18% faster and keeps a separate record. Press E or tap the item button to launch Taffy, shield with Bubble, drop Sorbet or break free with Comet. A sidestep or shield counters an incoming sweet. Charge Nova at three speed pads to sweep your lane before using your held item. Rivals collect and use items too.
- Each pilot gains XP separately. Level increases every 60 XP up to level 10. The shared inventory starts with 30 candy credits, two wool and one ore. Credits are fictional game points. No wallet, purchase with real money or token ownership is required. Finishing challenges and collecting crystals, starlights or hidden eggs earns supplies. Equipment applies to one slot per pilot. The localStorage.odyssey save includes profiles and equipment.
- src/tennis.js and src/court.js handle match rules and visuals. src/circuit.js builds the launch arena. src/aurora.js defines the shared course, opponents and physics. src/speedway.js and src/race-view.js render the track, riders and instruments. src/progression.js manages stats and inventory. src/districts.js connects stadiums and shops to the world.
- Additional Playwright checks are in tests/jetpack.py and tests/league.py. The release before these changes is rollback/pre-jetpack-37dbb05.

## Graphics and release recovery

Run `python3 tests/startup.py` against the local server to simulate a mismatched module, context creation failures, restricted canvas APIs and graphics interruption. Use `?play&safe=1` for a lower resolution session without multisample antialiasing. If a browser cannot provide a WebGL 2 context, the cinema and album still work. Retry requests a new page without deleting local progress. The last pre-Blender build is on `rollback/before-blender-02e4c25`.

### Sports and exchange assets

Generate the sports equipment with `blender -b --factory-startup --python-exit-code 1 -P art/stardust.py`. Run the same command with `art/centre_court.py` and `art/bourse.py` for the stadium and market district. Append `-- /path/to/unused.blend` for an editable copy. Rebuild the content hashes after any change.

### Blender workshop

The browser reads ten core indexed GLB packs. Six come from the character and scenery workshop below. The remaining four add the vehicle workshop, stadium seating and spectators, exchange architecture and sports gear. The outer districts, Moonpool and Cloudspire have their own packs. The game positions the separate local-coordinate parts on its animated joints. For the posed scene, use the Blender source below. The viewport includes a linked library underneath the framed shot.

Run these commands from the repository root with Blender 4.3.2 and Node. Choose a new destination for the editable file. The script runs in a fresh background process and regenerates the files in `assets/`. Do not run it inside an open Blender project.

```sh
blender -b -t 6 --factory-startup --python-exit-code 1 -P art/build.py -- /tmp/RocketSheep.blend
node tests/versions.test.mjs --write
npm test
```

`art/flock.py` defines the fleece, face, hooves and hard surfaces. `art/places.py` defines the architecture, botanical models and furniture. `art/workshop.py` bakes ambient occlusion into vertex colors and writes the compact GLBs. `art/display.py` poses linked instances for a Cycles illustration. `src/atelier.js` decodes this specific format, without support for arbitrary user files. `src/detail.js` swaps resolution based on projected size. A missing pack falls back independently of other downloads.

Serve the root on localhost port 8021 and run `python3 tests/atelier.py` with Playwright and Chromium. It checks all ten core model requests, desktop and touch layouts, three rooms and a local-only corrupted-download test. Set `CHROME` to a custom browser executable if needed.


## Star chart and orbital flight

Map → Star chart lists eighteen walkable outposts. Pick a destination for a guided flight and landing. Steer manually to take over. Walk up to a gold star at each port for supplies. In free flight, follow the nine gates above the kingdom, or climb above 31 m or leave the inner islands to chase the nearest uncollected moon signal. The compass shows the turn, horizontal distance and climb or dive. Enter the gold halo around a moon to recover its signal. Landing pads are on the islands and outposts. Planet surfaces deflect the pilot.

Free flight spans 680 × 680 m and reaches 145 m in altitude. G engages cruise, A and D steer in cruise or strafe in hover. B air brakes and E rolls in the selected direction. V switches chase views, I and J tilt the camera, Z and X turn, C resets. Touch players can drag the view and use the stick and flight buttons. The ambient motion setting also freezes the sky.

- src/space.js defines the shared orbital positions, collision constraints and camera clearance. src/aerobatics.js and src/airspace.js run the gate challenge and flight HUD.
- src/candy-race.js simulates items and counters. src/candy-view.js draws pickups and effects.
- Run python3 tests/sky_cup.py with a local server or pass the deployed URL to check interplanetary navigation, Sky Cup and Pulse. The rollback branch for the earlier Sky Cup release is rollback/pre-skycup-aaa16e5.

## Orbital games

Open Games to play directly. Map → Star chart also flies you to the sixteen orbital outposts. Use the Play prompt on a landing pad or press E. Leaving an orbital game returns you to its host outpost.

| Outpost | Event | What changes |
| --- | --- | --- |
| Luna Observatory | Luna Bowl | Astro favours lobs on a low-gravity court |
| Jupiter Anchorage | Jupiter Storm | Long banked turns and a diving spiral |
| Prism Reef | Prism Lagoon | Cool plays skidding slices on glass |
| Comet Orchard | Comet Slingshot and Comet Capers | Race the orchard switchback or play three side-scrolling stages |
| Eclipse Gardens | Eclipse Lawn | Party plays short drops on low-bouncing grass |
| Aurora Spires | Glacier Divide | Climb through the spires and brake for the S bends |
| Solstice Crown | Solar Flare | Cross a high bridge before the final hairpin |
| Vega Station | Vega Open | GodSheep plays topspin on slow, high-bouncing clay |
| YouTube Planet | Shared screen | Join the channel with other pilots |
| Big Computer Island | Web terminal | Browse supported sites |
| VivaPath Island | Meet Mahdiya | Explore the project and offer to help |
| Bellflower Bay | Echo Bloom | Repeat the sequence of coloured notes |
| Polar Cascade | Snowboard Downhill | Carve between gates and jump barriers |
| Ember Lagoon | Nova Bounce | Gather stars and dodge expanding waves |
| Mirrorpeak | Comet Capers | Unlock three more stages after Nightfall Summit |
| Sunbreak Atoll | Sunbreak Surf | Collect pearls and keep your balance |

### Starwing Cup and companions

[Fly the Starwing Cup](https://aiyhwhai.github.io/HWYH/?starwing=1) or open Games → Starwing Cup. Steer with the stick, arrows or WASD. Follow the aiming dot until it turns green. Hold Shift to boost when charged or Space to brake. Centre hits restore extra boost. Your pilot’s Speed affects cruising, Accuracy increases the catch radius and Boost shortens recharge time.

| Course | Gates to clear | Gold with every gate |
| --- | --- | --- |
| Marshmallow Mile | 7 of 10 | 23.5 s |
| Aurora Narrows | 10 of 13 | 24 s |
| Solar Tempest | 13 of 16 | 25.5 s |

Misses add two seconds. A clear earns one star, hitting every gate earns two and reaching the gold time as well earns three. Each course remembers its fastest clear and highest star count separately. With Show best flight enabled, setting a new best also saves a local position trace at ten samples per second. A mint marker shows a faster previous run ahead of you. Solo games can be paused with Escape or P and pause automatically when the tab is hidden. Live duels continue in real time.

Open Menu → Companion to pick a second unlocked sheep. Your companion follows you around the overworld and extends sun crystal pickup range to three metres. Choose Fly solo to dismiss them. Companions and flight replays stay on this device.

Run `python3 tests/starwing.py` against a local server for the full keyboard flight, replay, mobile layouts, reward and companion checks. The release before these changes is preserved at `rollback/before-expeditions-8b782a4`.

### Star Festival

Open [Games](https://aiyhwhai.github.io/HWYH/?festival=1) for the four solo events. Each has three levels with separate best times and stars. Choose Visit island or fly from the star chart. Tap a coach’s label to learn a technique and collect their one-time gift of wool, ore, XP and credits. The Meet the coaches mission guides you to all five. Existing pilots keep their original tour rewards.

Use the stick or A and D to carve. Press Jump or Space to clear red hazards. Hold Shift to accelerate and pull back to brake. Follow the mint trail on water. In Nova Bounce jump through the pink waves. Echo Bloom uses the numbered pads or keys 1–4.

**Board sports** — [Snowboard Downhill](https://aiyhwhai.github.io/HWYH/?festival=snow) and [Surf](https://aiyhwhai.github.io/HWYH/?festival=surf) each offer three Freestyle challenges alongside the existing Course progression. Freestyle stages are open from the start. Style records and medals save independently from course times. Bronze requires reaching the target with a heart left. Silver requires 1.5 times the target and gold requires twice the target.

Jump with Space. Tap Z early to spin. Use forward with Z for a front flip, back with Z for a backflip or hard left or right with Z and no grab for a roll. Hold Z after a big launch to turn twice. Hold X while airborne to grab the board and release before touchdown. Steer when starting a grab to choose the nose or tail. Link distinct moves within three seconds to build the multiplier. Repeating one move loses the bonus. Hold Shift to use a full boost gauge. Touch players can use Jump, Spin, Grab and Tuck or Pump.

On snow, the striped ramps provide extra airtime. Hold X on gold rails to slide and jump from the rail for more height. Tap Spin during a grind to switch stance. Lean forward or back for a nosepress or tailpress, steer left for a 50-50 or right for a lipslide. On water, reverse at the edge of the wave face for a cutback. Tap Spin near the left lip with speed for a cut-off. Hold X on the mint line under the curling wave to ride the barrel. Jump from the left lip for a higher aerial.

**Photo mode** — Use the camera icon or P while walking or flying. Drag to orbit, pinch or scroll to zoom, toggle the pose and grid, and save a PNG locally. Escape or P returns to the original camera. Photo mode suspends local gameplay. It does not pause other players.

Open Bag → Skills & equipment to switch gear. Craft with wool and ore or spend earned candy credits at the store. All sixteen pieces of equipment have three ranks. Upgrades increase the first stat shown on the item. The pilot’s loadout controls which bonuses apply. Choose a board for each sport, a racket for tennis, Storm fins for flight and racing, Petal bells for Echo Bloom, a Halo shield for Nova Bounce and Lyra or Jump springs for platforming. Use the Star forge for swords.

### Optional activity

Choose Games → Activity and start a step session on a supported phone over HTTPS. The counter uses foreground motion samples only after the player taps Start and grants any permission the browser requests. It estimates steps after three regular peaks. It cannot read previous steps. It stops on closing the panel, leaving the page or hiding the game. A browser without usable readings reports that the sensor is unavailable.

Only the estimated total for each pilot is retained locally, separately from cloud saves and multiplayer. Players on the same browser profile using the same pilot share the total. Reset steps removes it and the corresponding bonuses. Speed, Tennis, Life, Boost and Accuracy bonuses are capped at six total points. Strava, Sweat, TiePlayer and Playtomic account connections are unavailable pending approved provider access. There are no file imports.

### Star Tour tennis

Beat each opponent in a first-to-five match. Each new medal gives the active pilot one training point. A ten-ball target drill gives another point at each personal best of three, six and nine targets. Spend up to three points each on Footwork, Placement and Power. The seven available points let pilots specialise. Old saves start with an empty training record and keep existing equipment and XP.

Press Hit (Space) twice before a return for a flat shot, Hit then Slice (X) for a lob or Slice then Hit for a drop. Enter both presses within 300 ms before contact. In the drill, hold a shot and aim at the target. For a short target, pull back while holding Slice. In a match, arm a full Drive meter with E or the Drive button. Hit fires a Comet Drive. Slice triggers an Orbit Save that chases the incoming ball for a deep defensive lob. Start the save early enough to cover the distance.

### Comet Capers and racing

Use the stick or A and D, hold Shift to run and press Space or Jump again in the air for a jetpack jump. Bounce on pufflings, collect ten stars for a shield and touch the flag for a checkpoint. The final gate opens the next chapter. Best clear times and chapter unlocks persist locally. Checkpoints last for the current attempt.

The race calendar includes Aurora Rush and four orbital circuits. Each route keeps separate standard and Pulse times. Road geometry, rivals, pickups, the minimap and handling all sample the same course.

### Release checks

Run `python3 tests/studio.py` to test photo downloads, `python3 tests/ride.py` for end-to-end Freestyle runs and `python3 tests/lines.py` for rail and barrel play. Pass a server URL as the first argument and set `CHROME` to a Chromium executable if needed.

Use `python3 tests/festival.py` to check the games, level menus, coach rewards, crafting, all sixteen destinations and simulated motion permission in a temporary browser profile. The pre-festival version is preserved at `rollback/before-festival-f0a6d40`.

Run `node tests/versions.test.mjs --write` after source changes, then `npm test`. With Playwright and a local server on port 8021, run `python3 tests/orbits.py` for courts, controls, navigation, platforming and racing. Use `python3 tests/training.py` to play the full target drill and check training after a reload. Pass a deployed URL as the first argument to test Pages. Set SHOTS to an output directory. The pre-release code is preserved at `rollback/pre-orbital-games-ac22941`.

## Live Flock

Use Live or press L in the kingdom. Tap a name above a sheep to wave, dance, cheer, exchange a high five, meet up or invite the pilot to a tennis match. A mutual high five within six metres triggers a shared celebration. Meet works between interiors, islands and flight. Friends can open the same game link. The service fills public rooms in order, so the link does not reserve a place in a particular room.

Sky Tennis friendlies are first to three. Every pilot plays from the near baseline. The receiver simulates the incoming shot and calls the point. Unranked friendlies give no credits or XP. The first player can cancel an invitation and the other can decline. Leaving a match returns the other player to the plaza. For a shared challenge, pause an arcade activity and choose **Restart as live challenge**. Friends in the same room open **Live** and join the host’s forming event. The host selects **Start together** to release the group. The start signal travels over the network, so screens can start slightly apart. Late arrivals play from their own start.

All twelve arcade activities share stage, seed and standings. Movement games can show up to three nearby non-colliding riders. Each player simulates their own course, obstacles, pickups, AI and results. Players can also join an available wild encounter to compare catch progress. Results are friendly comparisons. They cannot transfer items or award another player currency. Direct tennis matches, flock duels, co-op Lyra and the house table keep their own rules.

Cloud Court tennis grades every contact (late, early, jammed), marks where the incoming ball will bounce, calls serve speed and placement, and adds serve and volley drills and head-to-head records. Sunbreak Surf and Snowboard Downhill add a timing coach, rail balance, alternate rail lines, a practice tab and a full move list. See [docs/sports.md](docs/sports.md). On Rocket Circuit tap Boost in the final half-second of the countdown. Tuck behind a CPU racer, then pull out to slingshot. In tennis use the landing marker to aim before serving and Dash to reach a wide return.

For browser QA run `python tests/stargames.py` and `python tests/leap.py` against the local server. `python tests/heats.py` uses two guest sessions on the deployed site. Set HEAT to circuit, surf or tennis. `python tests/exchange.py https://aiyhwhai.github.io/HWYH/` verifies the presence of the swap UI without connecting a wallet. `python tests/snooker.py` plays snooker against the computer, a trick shot and an online frame against a local worker.

Open Menu → Live Flock → Play solo before starting to explore privately. You can also switch modes during exploration. Solo is remembered locally. Live play shares an automatically assigned alias, character, movement, room, status, gestures and match events. Opening chat shows recent public messages in your room. Voice requires a separate opt-in. The two visible equipment IDs travel with each pilot. Inventory ownership, credits and saves stay on your device.

### Hosting and tests

GitHub Pages serves the client. A separate [Live Flock worker](https://live-flock.rocketsheep.workers.dev/) on our own Cloudflare account ([deploy/README.md](deploy/README.md); staging at https://live-flock-staging.rocketsheep.workers.dev) accepts versioned HTTPS snapshots from the production origin. Each public room holds up to twelve pilots. The worker stores a short hash of the tab's random identifier and the latest snapshot. It drops inactive guests from the room after 11.5 seconds and prunes old rows on the next request. The client limits in-flight requests and retries with backoff. Lost connectivity does not stop local play. Friendly scoring trusts the players and is unsuitable for competitive rankings.

- `src/room.js` handles guest sessions, request ordering and reconnects.
- `src/visitors.js` animates nearby guests, reuses their models and keeps their nameplates clear of destination labels.
- `src/flock.js` manages the roster, invitations, gestures and solo preference.
- `src/friendly.js` exchanges numbered contacts and points over the shared tennis engine.
- `src/atmosphere.js` draws the cascades, portal lights, clouds and floating particles. Walking outdoors, press jump again in midair to fire the pack once. It recharges on landing.

Localhost stays solo. Run `python3 tests/plaza.py` against a server on port 8021 to check movement and controls at five viewport sizes. Run `python3 tests/live.py` to pair two independent Chromium sessions through the production service. With `CHECKOUT=1` the same test substitutes local game files only. Both variants join a real public room and interact with each other. Use `SHOTS` to select the screenshot folder.

The previous game build is on `rollback/pre-radio-a76e9ac`. Revert the client release on main to trigger a fresh Pages deployment. The server accepts previous presence packets.

## Wild Flock and Lyra

Open **Wild Flock** with H while exploring. Pick a portrait, warp nearby or take a guided flight, then approach on foot and tap Battle or press E. Four rainbow roads extend to Dewdrop Downs, Cinder Vale, Honeycomb Haven and Twilight Hollow. The twelve wild pilots live in separate habitats across the kingdom, these islands and the orbital outposts.

- **1** uses Soft bop. It always leaves at least 1 HP.
- **2** activates the current pilot’s signature power. Spark beats Mist, Mist beats Bloom and Bloom beats Spark.
- **3** braces and heals. Watch the rival’s next move before choosing.
- **4** throws a Rocket Ball once the rival has 30% HP or less. At 10% or less the catch is guaranteed. Refill all five balls for free in the field guide.
- Select a captured pilot right after a catch, from the field guide or from Pilots. Each pilot remembers a magic weapon and utility item. Open Menu → Gear & forge to equip them. Catching one, two and four sheep unlocks the Firefly lantern, Moon crescent and Prism ward respectively.

Visit **Menu → Lyra**. Travel to the island, then enter the shrine on foot. Move with WASD, arrows or the stick, or tap gate names and tiles. Hold Space or Cast for the equipped attack, Shift to roll and E to use a utility. Solve Tide Hall and Crystal Chimes and clear the orchard. The Crown guardian shields twice. Reach the lit tile each time to break the shield. The first victory earns the Sun sceptre, 120 XP and 60 candy credits.

Wild captures stay local to each player, including during a live challenge. Lyra supports solo and two-player expeditions. The Live Flock relay accepts all twenty pilot IDs. Captures, gear, room seals and rewards stay in the local browser save. Keep pilot indices stable in the client and relay. Existing saves gain the eight starter pilots and free starter gear.

### Verification and rollback

Run `npm test` for the game simulations and asset checks. Serve this directory with `python3 -m http.server 8021`. With Playwright and Chromium available run `python3 tests/wild.py` and `python3 tests/lyra.py` to play both adventures. Run `python3 tests/habitats.py` to check the arrival action at every wild habitat. All three scripts accept an optional base URL and use fresh saves. Set `SHOTS` to choose a screenshot directory. After changes to the static modules run `node tests/versions.test.mjs --write` to update cache keys.

The rollback branch for this release is `rollback/pre-wild-flock-e20d6a6`. Reverting the Wild Flock commit on main redeploys the previous game. The updated relay also accepts the previous client.

## Lyra chapters and gear

Open Menu → Lyra. Select a chapter, warp to the island and use Enter Lyra Shrine. Each of four chapters has a court, two puzzle rooms, an orchard and a guardian. The next chapter opens on the first clear. Old Sunken Shrine saves carry forward. The tide countdown starts when the last pilot steps off the first tile. Read the chime order at the top. Q or Nova clears hostile stars, grants brief immunity and sends a ring of light when the guardian is vulnerable.

| Chapter | Guardian | First clear |
| --- | --- | --- |
| Sunken Shrine | Crown of Lyra | Sun sceptre |
| Ember Vault | Cinder Regent | Phoenix charm for healing and a shield |
| Glacier Keep | Rimewing | Aurora sword with a three-way cast |
| Eclipse Spire | The Night Weaver | Eclipse compass to freeze enemies and reset Nova |

Menu → Gear & forge opens the current pilot’s loadout. Start with two wool and one ore to forge a Comet sword. Find the gold sun crystal at Crystal Mine for the Crystal sword. The Star forge upgrades all three swords to rank 3. Materials and ranks are shared across your pilots. Forging equips the sword on the active pilot. Wild battles let you press T to switch to a reserve pilot. Switching costs a turn and preserves individual HP and cooldowns. Up to three pilots can participate in one encounter.

### Pair play

Select a pilot, then open Live and choose a guest in the same room. Flock Duel resolves simultaneous moves with 100 HP each. After 24 turns the higher HP wins, with a draw on a tie. Duels are friendly and award no currency or captures. Explore Lyra together starts the host’s selected chapter with fresh seals and a shared heart pool. Both pilots can move, use items, solve puzzles and fight. Each keeps progress for chapters already unlocked on their own device. Leaving ends the session. Pair snapshots are routed to the chosen guest. The inviter runs the co-op simulation.

### Music

Use the radio icon or Settings → Music. Three original instrumental stations play in the game with independent volume, mute and tuning. The station and volume are saved locally. Music starts only on request. Choose **Listen while playing** to tune in to YouTube Planet from anywhere, or **Keep playing** to take the big screen with you. The visible mini-player can switch sides and has Sync and Stop buttons. Listeners in Live Flock share the same selection and clock. Only visitors at the venue can request a change. Each player opts in. Solo uses a private player. Pausing a race and opening a menu leave the player visible and interactive alongside the menu. The mini-player’s **YouTube** button opens the official watch page with the current video and time when the player supplies them. The embedded player pauses while the tab is hidden or the screen is covered. It attempts to resume on return if it was playing. A manual pause is respected. The three original stations keep playing across tab switches when the device allows audio. Use the YouTube player’s own audio controls.

Run `python3 tests/listening.py` to verify menu docking, return from a hidden tab and race pause against a deterministic player double. Run `python3 tests/music.py` to check the original soundtrack, gain and link handling. The two-player test in `tests/planet.py` uses real embeds. YouTube availability must be checked separately from player lifecycle.

### YouTube Planet

Choose Watch together or Map → YouTube Planet, then press E at the big screen. In live mode the show is shared across rooms. An empty venue starts with the [requested Mix](https://youtube.com/playlist?list=RDkj2qdrFnrYg&playnext=1&si=1wDD7Xj_53eOtsyZ). Play for all accepts a YouTube video link or ID. Default Mix restores the original selection. Changes are spaced at least 4.5 seconds apart. Screens exchange a video ID and time samples. One playing browser leads, and a new leader can take over after a missed heartbeat. The channel resets after 25 seconds without viewers.

Tap Play if required, or Sync to rejoin after pausing. The chat icon opens your room conversation. Each viewer controls their own sound. Playback and Mix recommendations depend on YouTube. Regional restrictions, unavailable videos, ads and buffering can prevent exact alignment. The YouTube link opens the original destination. Solo mode has a private screen.

### Big Computer Island

Choose the island on the map or fly there and use the computer. Its default address opens ChatGPT in a new tab because ChatGPT restricts framing. Type a public HTTPS address and press Go to load a sandboxed preview. Previous address and Home navigate the local address list. New tab opens the submitted URL, including for websites that block framing. The previews deny camera, microphone, geolocation, payment and popup privileges. Only the dedicated VivaPath link preserves its own app origin. On compatible desktop browsers, open ChatGPT, return to the game, choose **Show live tab** and select that tab. A private video-only view appears on your monitor. Interact with ChatGPT in the original tab. The browser asks for permission, and the game rejects windows and whole displays. Use Stop view, change address or exit to end the stream. The relay never receives browsing addresses. The temporary address list is cleared on exit.

### VivaPath Island

Choose VivaPath from the menu, map or [direct link](https://aiyhwhai.github.io/HWYH/?project=vivapath). Fly there via the star chart or land directly. Press E to meet Mahdiya, or tap the monitor to explore the [live prototype](https://met-pixel.github.io/vivapath/). Use fictional data only. The project is awaiting clinical review. The presentation reflects the project team’s pitch, including its estimates and projections.

The presentation has 27 slide previews. Swipe, use arrow keys, jump by slide number, zoom or use Text. The reader saves the last slide locally. Select PPTX for the original PowerPoint. The browser reassembles the 16 parts in presentations/vivapath on demand and validates the file before download. This keeps 15 MB out of game startup. The supplied deck’s QR placeholder is preserved. Use Try app from the reader.

**Join my mission** saves a task on the current device. In Live Flock, choose **List my offer in this room** to share a temporary task code under the pilot alias. Withdraw it at any time. Leaving the room ends the listing. Copy an introduction to take to the RocketSheep Telegram community, or draft an introduction or public resource link for room chat. Drafts only go out when you press Send. There is no permanent registration or private patient data exchange.

### Room chat and voice

Press T or choose Live → Room chat & voice. Messages are public within the room, limited to 160 characters and delivered as plain text. The server stops returning messages after one minute and prunes expired records during subsequent requests. Hide a pilot to remove them from your roster and conversation. Avoid sharing sensitive information.

Join voice requests your microphone. Joining connects to other voice participants in your room. You can mute yourself, silence an individual, or leave. Leaving, hiding the page and switching to Solo release the microphone. Voice uses WebRTC and direct connections can expose your network address to other participants. Where direct audio fails, the game can send short encrypted mono audio frames over HTTPS. This has more delay than a direct call. The game uses temporary keys and includes only the intended participants in each frame. The relay handles ephemeral signaling and the latest encrypted frames. No permanent recordings or voice profiles are created by the game. This is a public room without verified identities or human moderation.

### Additional checks

Serve the checkout and run the Playwright scripts in tests. Use panels.py for desktop, phone, landscape and tablet layouts, gear.py for persistence and switching, guardians.py for late-game gate saves, and music.py for radio playback, volume, layout and external handoff. Use viva.py for the island, prototype and original download, volunteers.py for two-player offers, planet.py for two viewers, computer.py for private browsing with a simulated tab stream and chat.py for a two-way conversation using Chromium test microphones. These scripts use the live service. Run them sequentially in an empty test room. Keep SWITCH unset unless the shared screening is empty. For two isolated sessions on the live site use python3 tests/partners.py followed by PAIR=coop python3 tests/partners.py. CHECKOUT=1 loads client files locally while using the public relay.

Restore the tree at rollback/pre-review-88d9af4 in a new commit to roll this client back. The relay continues to support pre-update pilots.
