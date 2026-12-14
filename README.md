# RocketSheep Odyssey

[Play on GitHub Pages](https://aiyhwhai.github.io/HWYH/)

Serve the repository root with `python3 -m http.server 8021` and open http://localhost:8021/. No runtime CDN is required. After editing JavaScript or styles run `node tests/versions.test.mjs --write` to refresh content hashes in the import graph and index. Commit these changes together. The old universe.html entry launches play mode.

## Controls

Use WASD, arrows or the touch joystick to walk. Drag to orbit. Press Space to jump, E for the nearby action or M for the map. Walk through a portal or select a destination. Collect a starlight in each room and talk to GodSheep. The browser stores missions, trail choice and graphics preference under localStorage.odyssey. Clearing site data clears progress. Sound starts off. Menu controls ambient motion and resolution. A WebGL 2 context is required for play, while the album, token and cinema panels remain accessible without it.

## Structure

- src/app.js handles panels, progress, the quote request and optional stereo sound cues.
- src/rules.js contains the mint, pool selection, cast, portal coordinates and collision rules.
- src/game.js owns input, camera, interaction targets, the animation loop and adaptive resolution.
- src/models.js builds articulated characters, props and local instancing batches.
- src/world.js creates the landing set, kingdom and lazy room scenes. src/sky.js paints the distant background at bounded resolution.
- assets contains the two subtitled originals encoded as H.264/AAC MP4, Three.js r169 and Latin subsets of Lilita One and Nunito with their licenses. The original source archive stays outside the Pages artifact.

The quote panel requests Solana pairs from DEX Screener on open or refresh. Only the exact base mint with a positive USD price and liquidity qualifies. A failed request shows an unavailable state. There is no wallet connection.

## Verification and release

Run `npm test` with Node 22+. With a local server running, install Python Playwright and its Chromium browser, then run `python3 tests/browser.py`. Pass a Pages URL as the first argument to test production. CHROME optionally selects a browser executable and SHOTS sets the output directory.

The built-in Pages workflow publishes main. A separate workflow checks syntax and unit tests on pull requests and main, and compares production files with the commit on main. Verification runs alongside deployment and cannot prevent a direct push from publishing. For rollback, revert the release commits on main in reverse order, or restore the tree of rollback/pre-odyssey-6d8f345 in a new commit. Check for newer changes first. No history rewrite is needed.

## Pilots and rainbow bridges

Open Pilots or tap the pilot portrait to swap the active 3D model. The selection persists alongside your existing badges. The picker also opens the original artwork album. Sunny Sheep is the in-game name for the yellow-glasses character.

Cross the rainbow roads on the east and west sides of the plaza, or use Map to visit Bounce Bay and Rainbow Palace. The trampoline launches you on contact. Speak to CrazySheep and Party Sheep to unlock Rainbow Explorer. The garden, bridges and room decorations live in src/kingdom.js. Island positions and their walkable boundaries live in src/rules.js.

## Exploring the districts

The map follows the world layout. Cross the south bridge for WallSheep or head northeast to Jupiter Station. The six outer islands each have a sun crystal. Walk into a can and use B or the bag for 22 seconds of sprint, stronger jumps or crystal attraction. Carry one can at a time. Badges, crystals and best times persist locally. Temporary powers expire during play.

Hold Shift to sprint or boost. Hold Space for a higher jump. Z and X turn the camera, C recenters it. F launches and lands outdoors. Steer relative to the camera, rise with Space and descend with Q. Landing over a gap returns you to a safe island. Touch players can drag the sky, steer with the stick and use the on-screen flight buttons.

Missions opens Ring Rally and Macaron Run. In the race forward motion is automatic and pushing forward climbs. Pass eight rings to win. In the platform course reach each macaron in order. The first flag is a checkpoint. R restarts and Escape exits.

- src/frontier.js builds the districts, bridges, items and market display.
- src/skyways.js builds rockets, NPC flights and courses. src/motion.js simulates running, jumping and flight.
- src/market.js reads DEX Screener, formats the pool metrics and handles outages. The time shown is the retrieval time. The market panel refreshes every minute while visible. Jupiter opens separately with the official mint selected. The game never requests a wallet signature.
- Run python3 tests/flight.py alongside the browser checks described above. No purchase takes place in testing.

The pre-flight release is preserved at rollback/flock-c73a021.

## Jetpacks and sports districts

Fly with the twin pack on the active pilot. Release movement to brake, use Space/Q to change altitude and F to request or cancel a guided landing. Follow the compass in Sky Mail and Comet Chase. North is forward. UP and DN show altitude corrections.

Sky Tennis is west of Bounce Bay. Race east of Rainbow Palace. The map also links to the Candy Store in Candy Grove and the Workshop in Crystal Mine. Find eight eggs around the districts. Open Missions for the challenges and current pilot skills.

- Sky Tennis is a first-to-five singles game against Sunny Sheep. Steer sideways, serve and swing with Space or Hit. A tap slices, a hold charges, forward adds topspin and back lobs. Three successful returns ready Star Smash for the next shot. Shift or Dash covers the sidelines.
- Rocket Circuit launches Aurora Rush, a two-lap race against four sheep on a 1.43 km skyway. Steer with A/D, the arrows or the stick. The jetpack accelerates automatically. Hold Shift or Boost for a burst. Air brake with Z/X or steer while holding Space or Brake. Follow a rival to recharge. Mint pads accelerate, pink cells restore shield and charge, and steering on takeoff from a gold ramp earns a roll boost. Wall strikes cost shield. Escape pauses, R restarts. Finish first for Circuit Champion. The new best time is stored separately from the previous course.
- Each pilot gains XP separately. Level increases every 60 XP up to level 10. The shared inventory starts with 30 candy credits, two wool and one ore. Credits are fictional game points. No wallet, purchase with real money or token ownership is required. Finishing challenges and collecting crystals, starlights or hidden eggs earns supplies. Equipment applies to one slot per pilot. The localStorage.odyssey save includes profiles and equipment.
- src/tennis.js and src/court.js handle match rules and visuals. src/circuit.js builds the launch arena. src/aurora.js defines the shared course, opponents and physics. src/speedway.js and src/race-view.js render the track, riders and instruments. src/progression.js manages stats and inventory. src/districts.js connects stadiums and shops to the world.
- Additional Playwright checks are in tests/jetpack.py and tests/league.py. The release before these changes is rollback/pre-jetpack-37dbb05.

## Graphics and release recovery

Run `python3 tests/startup.py` against the local server to simulate a mismatched module, context creation failures, restricted canvas APIs and graphics interruption. Use `?play&safe=1` for a lower resolution session without multisample antialiasing. If a browser cannot provide a WebGL 2 context, the cinema and album still work. Retry requests a new page without deleting local progress. The previous source release is preserved at rollback/pre-aurora-8ec8fba.
