# RocketSheep Odyssey

**Product, engineering and art handoff · 16 December 2026**

[Play](https://aiyhwhai.github.io/HWYH/) · [Street garage](https://aiyhwhai.github.io/HWYH/?speed) · [Orbit garage](https://aiyhwhai.github.io/HWYH/?speed=orbit) · [WallSheep](https://aiyhwhai.github.io/HWYH/?wallsheep) · [Client repository](https://github.com/aiyhwhai/HWYH)

## 01 · Project context

RocketSheep is a persistent browser playground built around sheep pilots, floating candy islands, sport, exploration and the community around $YHWH. The main player loop is to discover a destination, meet a guide, take on an activity, earn gear or credits and bring the result back to the wider world. Sheep for Speed connects that loop to a shared collection of cars and flying vehicles. WallSheep keeps optional market tools in their own district.

The art direction combines expressive faces, wool tufts, curled horns, candy-coloured silhouettes and illuminated orbital architecture. The motor club uses original vehicle shapes, racing numbers and a ram mascot. Street and anti-gravity racing borrow familiar arcade conventions. There are no licensed cars, third-party game assets, tokenised vehicles, paid entry fees, cash rewards or transferable in-game balances in this release.

**Current scope.** The client runs as a static site. An independent worker handles optional network services. The game has local progression, guest multiplayer, specific shared activities and optional backups. It supports browser keyboard and touch play. The latest client extends the existing project at `df27ca5`. The protected recovery point is `rollback/before-speed-df27ca5`. No change to the live relay or its database was needed for this release.

**Decisions to preserve.** Keep stable IDs, guest entry and the existing saved inventory. Do not mix the vehicle ledger with trading. Retain the old sports and character abilities when adding new modes. Keep a recoverable branch and verify the deployed assets after every release. The editable work project preserves both assembled examples and native sculpt sources. The browser remains the runtime for interaction, networking and effects.

### Roles and access

| Role | Can do | Boundary |
|---|---|---|
| Local pilot | Explore, collect, customise, train and play solo | Browser data may disappear if storage is cleared |
| Live guest | Enter a room, join a challenge and use optional social tools | Reported results are friendly and untrusted |
| Signed-in pilot | Save a versioned backup and restore progress | Authentication is separate from transaction approval |
| Market visitor | Read pool metrics and choose a venue | External providers determine liquidity, token support and trade availability |
| Creator or maintainer | Edit scripts, run Blender, rebuild packs, test and deploy | A game avatar or in-world assistant has no release credentials |

### First five minutes

1. Open the garage. Inspect the Merino RS and the Skipper Mk I. Both are free. Buying a second vehicle spends credits instantly.
2. Drag the vehicle, change its colour, choose a number and adjust the free sliders. Fit one paid part to compare its stat change.
3. Pick First light, turn on automatic acceleration if needed, follow the arrows and drive over the charge pads. Finish to see the award and personal record.
4. Equip a SpaceSheep, leave the club and press F to fly. In walking mode, step off an unsupported island edge to trigger the recovery.
5. Open Games → Arcade passport for a new challenge. For the exchange, visit WallSheep or go to its venue directory. Opening the form is sufficient for a smoke test.

## 02 · World and existing game systems

The hub contains Candy Kingdom, the Cinema, Laboratory and Clubhouse portals, the Bounce Bay and Rainbow Palace side islands, sports venues and six bridge districts. The districts are Frost Forest, Crown Keep, Jupiter Station, Candy Grove, WallSheep and Crystal Mine. Cloudspire is a separate raised deck. Jupiter Station and the Jupiter swap tower have separate functions.

Movement uses WASD or arrows, Space to jump, E for the nearby action, M for the map and F for flight. Drag to orbit. In free flight, Space climbs and Q descends. Follow the star chart for guided routes or steer to take over. Nearby actions and event-specific prompts override ordinary walking controls. The camera icon or P opens photo mode in exploration. Mobile provides a stick and contextual buttons.

### Star chart

The table uses the client’s destination numbers and horizontal world coordinates. Keep the existing array order when adding a port. Use the same destination in the map, landing logic and guide.

| ID | Destination | Type | X | Z |
| --- | --- | --- | --- | --- |
| 10 | Luna Observatory | scope | -88 | -146 |
| 11 | Jupiter Anchorage | port | 93 | -151 |
| 12 | Prism Reef | reef | 196 | 39 |
| 13 | Comet Orchard | grove | 82 | 195 |
| 14 | Eclipse Gardens | grove | -123 | 171 |
| 15 | Aurora Spires | reef | -207 | -23 |
| 16 | Solstice Crown | port | 242 | 217 |
| 17 | Vega Station | scope | -227 | -214 |
| 18 | YouTube Planet | concert | 0 | -248 |
| 19 | Big Computer Island | computer | 145 | -242 |
| 20 | VivaPath Island | vivapath | -132 | -250 |
| 21 | Bellflower Bay | bloom | -244 | 98 |
| 22 | Polar Cascade | snow | 241 | -102 |
| 23 | Ember Lagoon | pulse | -223 | 241 |
| 24 | Mirrorpeak | mirror | 113 | 100 |
| 25 | Sunbreak Atoll | surf | -136 | -48 |
| 26 | Moonpool Club | pool | -13 | 126 |
| 27 | Sheep for Speed | speed | 243 | -228 |

### Pilots, rewards and communities

The current cast comprises GodSheep, Party Sheep, CrazySheep, Cool Sheep, Astronaut, Engineer Sheep, Sunny Sheep, BeetjiceeSheep, Bonbon, Sleet, Berrybud, Quartz, Kip, Emberhorn, Bumble, Velvet, Lunelle, Jolt, Coraline, Supernova. Unlocking a pilot, choosing a companion, buying an item and equipping it are different actions. XP and academy training belong to the selected pilot. Inventory, discoveries, vehicle configurations and money are shared in a save. Initial balances are 30 candy credits, two wool and one ore. A new pilot level takes 60 XP up to level ten. Sixteen pieces of gear have three ranks. Spend materials on crafting or use the store. A selected companion increases crystal collection range. The mission log reads saved flags and offers claimable rewards.

| System | Required behaviour and success condition |
|---|---|
| Star Festival | Echo Bloom repeats a sequence. Nova Bounce times jumps against hazards. Each has three stages. Surf and snow add timed runs and freestyle. Stage stars, personal bests and style records remain separate. |
| Comet Capers | Six chapters combine moving platforms, spring pads and a second jump. Reach the goal and save the chapter clear. |
| Starwing Cup | Fly Marshmallow Mile, Aurora Narrows or Solar Tempest. Missed gates cost two seconds each. Save fast clears and optional local replay traces. |
| Rocket Circuit | Keep the jetpack series separate from the motor club. Aurora Rush, Jupiter Storm, Comet Slingshot, Glacier Divide and Solar Flare support two speed classes, two laps, boost, pads, drafting and an item system. A surviving first-place finish wins. |
| Quick challenges | Sky Mail requires four deliveries. Comet Chase requires seven moving beacons. Ring Rally requires eight of ten rings. Macaron Run requires seven platforms. |
| Sky Tennis | Quick play, Candy Cup, training, tour venues and friendly invitations share ball rules. Return timing, aim, charge, surface and movement matter. A normal match is first to five points. |
| Wild Flock | Find and catch twelve wild sheep. Encounters, gear and collection status belong to the game save. |
| Lyra | Sunken Shrine, Ember Vault, Glacier Keep and Eclipse Spire form a four-chapter expedition with keys, progression, checkpoints and optional pair play. |
| Moonpool | The club hub offers snooker and 8-ball. Snooker: full-size 3D table with spin and cue ball in hand, three computer levels, practice routines, nine trick shots with medals, and online frames between friends with spectators. 8-ball: the house table with practice, linked play and viewers. See docs/moonpool.md. |
| Cloudspire | Visitors can land on the deck. Aureus checks the configured holding threshold for personal-world changes. Only allowlisted sky, weather, garden, architecture and arch choices are applied. A built-in parser works without a downloaded model. |
| Community | YouTube Planet supports a shared programme and per-viewer playback. Big Computer and VivaPath have project readers and outbound links. Room offers are optional. Music, photos, microphone and activity tracking have separate controls. |

### Arcade passport

The passport covers Sky Tennis, Sunbreak Surf, Snowboard Downhill, Rocket Circuit, Starwing, Comet Capers, Echo Bloom, Nova Bounce, Sky Mail, Comet Chase, Ring Rally and Macaron Run. The first qualifying victory in each from this release earns 10 extra credits, up to 120 across the save. A stamp is stored under `passport-<mode>`. Training drills are excluded. The summary includes the bonus in its payout. Earlier completion flags do not silently consume these stamps. The motor club has separate cups.

## 03 · Vehicle workshop

**Entry points.** Use Games → Sheep for Speed or Gear bag → Vehicle workshop. Direct links are `?speed`, `?speed=orbit` and `?speed=island`. The island hosts a street platform, an orbital platform, a sheep mechanic and a central interaction point. The garage uses a separate 3D camera and a persistent HUD. The preview has manual orbit, tilt, front, rear, spin and zoom. Closing returns the pilot to the island.

**Ownership.** Previewing a locked model is free. Buy & equip validates the ID, ownership and price, deducts once, creates a default configuration and equips it. A vehicle remains equipped independently for each division. The style and tuning tabs are available for owned vehicles. The race calendar uses the active vehicle. Insufficient funds disable purchases. Buying or equipping a SpaceSheep enables ordinary free flight with that build. Use jetpack switches back without removing the ship.

### Catalogue and base performance

Acceleration and braking use metres per second squared. Grip and recovery are simulation multipliers. Tank is the base boost duration in seconds. Prices are candy credits.

| Key | Vehicle | Price | km/h | Accel. | Grip | Brake | Tank | Recharge | Frame |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| merino | Merino RS | Free | 222 | 11.4 | 1.04 | 26 | 3.8 | 1 | 1 |
| puff | Puff GTi | 30 | 212 | 13.4 | 1.14 | 28 | 3.3 | 1.14 | 121 |
| ram | Ramjet 72 | 56 | 255 | 13.9 | 0.91 | 24 | 4.2 | 0.93 | 241 |
| curl | Nightcurl R | 78 | 240 | 12.6 | 1.02 | 27 | 4.7 | 1.26 | 361 |
| sol | Solaris LM | 112 | 266 | 12 | 1.17 | 31 | 4.1 | 1.09 | 481 |
| crown | Crown Apex | 164 | 284 | 14.4 | 1.1 | 30 | 4.4 | 1.06 | 601 |
| skip | Skipper Mk I | Free | 302 | 16 | 1.05 | 36 | 4 | 1 | 721 |
| dart | Wooldart X | 30 | 341 | 16.9 | 0.94 | 34 | 4.4 | 0.94 | 841 |
| manta | Moon Manta | 65 | 312 | 17.2 | 1.22 | 40 | 4.1 | 1.16 | 961 |
| comet | Comet Nine | 98 | 357 | 18.3 | 1.06 | 38 | 4.8 | 1.04 | 1081 |
| halo | Halo Zero | 156 | 382 | 19 | 1.13 | 42 | 4.6 | 1.12 | 1201 |

### Appearance

| Channel | Street options | Orbit options |
|---|---|---|
| Colour | Body, accent, glow and rim colour. Twelve swatches or custom six-digit RGB | Body, accent, glow and trim |
| Identity | Numbers 00–99, gloss, satin, chrome | Same |
| Graphics | Clean, twin stripes, offset, circuit | Same |
| Body | Stock, sport, wide | Slim, blades, armoured pontoons |
| Rear | Bare, lip, track, split wing | Bare, vane, delta, fork stabilisers |
| Rolling or thrust hardware | Star, turbine, mesh, disc | Ion, hex, triple, plasma nozzles |
| Stance | Low, standard, high | Skim, float, high |
| Lighting | Off, soft or neon underglow. White, mint, amber or pink lamps | Same |
| Canopy | Smoke, ice or gold | Same |

Style edits are free. Reset appearance preserves installed parts and tuning. Tuning presets are Stock, Grip, Slide and Speed. Stock resets the six sliders, leaving purchased upgrades installed. Cosmetic choices do not change competitive stats.

### Parts, prices and effects

| Street part | Orbit part | Rank 1 / 2 / 3 costs | Effect per installed rank |
|---|---|---|---|
| Engine | Reactor | 9 / 18 / 36 | +7.9% base acceleration |
| Turbo | Thrusters | 10 / 20 / 40 | +4.1% base top speed |
| Tyres | Vector fins | 8 / 16 / 32 | +4.9% base grip |
| Brakes | Airbrakes | 6 / 12 / 24 | +8.2% base braking |
| Nitro tank | Capacitor | 8 / 16 / 32 | +15% base duration |
| Recovery | Induction | 7 / 14 / 28 | +13.2% base recharge |

A complete six-part build costs 336 credits beyond the vehicle price. Every slider is an integer from −5 to +5. The rules below use one positive step. A negative step reverses the signed terms.

| Street / Orbit setting | Change |
|---|---|
| Final drive / Thrust curve | +1.4% base speed and −2.5% base acceleration |
| Downforce / Wing angle | −0.8% base speed and +2.1% base grip |
| Differential / Yaw control | −1.1% base grip and +0.058 slide multiplier. Nightcurl has a further 0.15 slide bonus. |
| Brake bias / Flare bias | +2.2% base stopping force and less steering while braking |
| Nitro flow / Discharge | −5.6% base duration, +0.022 to the 1.255 boost multiplier |
| Spring rate / Damping | +0.049 response. Each step away from zero in either direction removes 0.7% of base grip. |

For a given stat the listed rank and slider terms add against the base. For example, the Merino with one engine rank and final drive +2 accelerates at 11.4 × (1 + 0.079 − 0.05) = 11.73 m/s² before the driving model applies drag and boost. Orbit flight normalises the tuned parameters against the Skipper. Guided routes and specialised events retain their own controls.

## 04 · Sheep for Speed racing

Select an event, inspect its route and goal, then launch solo or host through Live Flock. Street and Orbit have separate 15-star totals. Each final needs six stars in its own division. Both divisions use the same five named districts. Orbit changes altitude, banking, width and handling. A sprint is one traversal of a closed route.

| Cup | Event | District | Type | Laps | km | Gold | Base cr |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Street | First light | Lambent Quay | Sprint | 1 | 1.21 | 1st | 14 |
| Street | Hairpin run | Nougat Pass | Circuit | 2 | 3.25 | 1st | 22 |
| Street | Smoke show | Neon Fold | Drift | 1 | 1.6 | 2400 pts | 18 |
| Street | Daybreak | Honeycomb Bay | Time trial | 1 | 2.08 | 45 s | 20 |
| Street | Ram Royale | Eclipse Crown | Final | 3 | 7.33 | 1st | 40 |
| Orbit | Skyline | Lambent Quay | Sprint | 1 | 1.22 | 1st | 15 |
| Orbit | High tide | Honeycomb Bay | Circuit | 2 | 4.2 | 1st | 24 |
| Orbit | Vector rush | Nougat Pass | Time trial | 1 | 1.65 | 34 s | 21 |
| Orbit | Afterburn | Neon Fold | Circuit | 2 | 3.25 | 1st | 26 |
| Orbit | Zero gravity | Eclipse Crown | Final | 3 | 7.4 | 1st | 44 |

**Driving.** W or Up accelerates. S or Down brakes. A/D or Left/Right steer. Space initiates a drift or air slide at speed. Shift boosts, V cycles three cameras, Escape pauses and R restarts solo. Touch has auto gas, steering, drift, boost and braking. Pause includes the auto-gas setting. The HUD shows position, lap, timer, route, speed, gear or ion drive, charge and hull. The finish panel offers splits, rewards, a retry, an eligible next event and the workshop.

**Simulation.** The car follows a sampled 3D path with lateral freedom and inertia. Catmull–Rom control points define a closed route with 3,600 arc subdivisions and approximately metre-spaced samples. Local tangent, side, up and signed curvature determine banking, corner pressure and camera alignment. Collision and control steps are at most 1/120 s. Each event starts with a three-second countdown, 80% charge and an undamaged vehicle. A fresh boost press in the final 0.5 s gives a 13 m/s launch and short burst.

**Risk and reward.** Five simulated opponents run in position races. The time trial and drift challenges are solo. Drafting, sliding and passive recovery recharge boost. Eight pads per lap restore up to 23 percentage points of charge and repair four points. Wall contact reduces speed, adds seven damage and loses an unbanked drift when the cooldown allows. Damage imposes a speed penalty capped at ten percent. Releasing a drift after 0.24 s banks its score. A chain longer than one second also adds an exit burst.

**Scoring.** Place first for gold or finish second or third for silver. Other finishes are bronze. Challenge performance equals drift score divided by goal or goal time divided by time. Gold requires at least 1.00 and silver at least 0.77. A completed solo race pays the rounded base prize times (0.25 + 0.25 × stars), plus four credits per star improved over the prior record. XP equals 8 + 4 × stars. Each run settles once. Personal records retain the best medal, lowest milliseconds, maximum drift points and run count. An abandoned run pays nothing.

**Live.** The host opens an event and forms a race. A second guest in the same room picks that pilot under Live and joins the forming challenge. Start together synchronises the challenge. Each client owns its simulation. A visible remote rider uses the remote vehicle and paint and does not collide. Live completions pay rounded 60% of the event base and 10 XP, with no solo stars or record advancement. Live drift compares points. Other live finishes compare times. This is friendly competition with no trusted global ranking.

## 05 · WallSheep Exchange

The exchange island is at x 0, z 25. Approach the central market hall or choose a tower from the directory. The walkable district contains a central price board, separate tower entrances and location-specific actions. Use **Go to the building** to move to a desk. The game does not require a wallet to explore.

| Venue | Local building | User action |
|---|---|---|
| Jupiter | OrbitExchange | Open the integrated SOL → YHWH form on demand, change the pair in Jupiter or continue directly on its site |
| pump.fun | BubbleLaunch | Open the token page for the project mint |
| Meteora | MeteorHall | Open the provider’s liquidity application and verify the pool |
| PancakeSwap | SunriseVault | Continue to the Solana swap interface and verify the pair |

**Market identity.** The expected Solana mint is `2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump`. The display symbol alone cannot identify the token. Copy the full mint from the panel. Market discovery accepts positive-liquidity Solana base-token pools matching that mint. Validated addresses are deduplicated and sorted by liquidity, with a maximum of 20 rows.

**Quotes and charts.** DEX Screener supplies the current price, hourly, six-hour and daily change, liquidity, volume, market cap, fully diluted valuation and activity when present. The client shares an in-flight request, retains a successful snapshot for 30 seconds and allows manual refresh. The island board polls at most once per minute while nearby. A timestamp is the local fetch time. Selecting a pool changes its metrics and link. A second request to GeckoTerminal asks for up to 52 USD candles at 15-minute, hourly or daily resolution. Pointer movement displays open, high, low, close and volume. The newest selection wins if requests complete out of order.

**Failure behaviour.** An invalid or empty candle response falls back to actual DEX Screener buy/sell counts for the available trailing periods. These bars have independent periods and are labelled separately. Missing data is unavailable. The client does not invent price history. If the swap widget fails, the user can leave via the direct Jupiter link. The game must continue without these services.

**Execution boundary.** Jupiter hosts the trading interface in a separate origin served by the existing worker. The form starts with auto-connect disabled. The game has no custody, seed phrase form, automatic signing, original exchange contracts, native liquidity engine, limit-order matcher or in-world token launch service. The other three venues use outbound links. Displayed metrics are indicative and are separate from an executable provider quote. The user must verify the asset, output, fees and wallet request. Market tools are optional. No trade or wallet signing was performed in the release checks.

## 06 · Recovery and sport

### Island-edge recovery

During exploration the support test distinguishes valid landings from a true departure. Preserve horizontal momentum through the fall. The vertical controller accelerates downwards at 20 units/s² until ignition, then upwards at 36 units/s². Vertical speed is clamped to ±10. Start the jets once the pilot is more than 1.82 units below the surface or the recovery clock reaches 0.45 s. Play one smooth 360° reverse rotation over 0.72 s with a 0.74-radian sinusoidal bank. Trigger the ignition cue once, animate the two fans and fire trails, then hand control to flight after a full turn and at least 0.43 units of clearance. Reduced motion skips the body spin. Dedicated platform challenges keep their own loss and respawn rules.

### Sky Tennis

The Blender kit contains four spectator variations, seats, canopies, media boxes and trusses. The renderer assembles terraces, aisles, lighting, a rear gallery, flags, the umpire’s chair, trophy props and animated crowd sections. The match scoreboard combines names and points with the court, current rally and best rally. Aggregate grain, service lines, doubles alleys, net shadows, grass wear and clay marks distinguish venues. Court colour and surface response follow the opponent plan. The four destinations beyond the home arena are Luna Bowl, Prism Lagoon, Eclipse Lawn and Vega Open.

Move into position and aim into the diagonal service box. Press Hit or Space twice to toss and strike. Hold a return to charge it. Forward gives topspin, back lobs, X slices and back with X plays a drop shot. Shift dashes. A driven rally fills special meters. The academy has Footwork, Placement and Power. Tour medals and personal drill milestones award training. Friendly tennis invitations use the live duel path, distinct from parallel score challenges.

### Freestyle surf and snow

Select the Freestyle entry at Sunbreak Atoll or Polar Cascade. Normal gate challenges remain available. Style targets for levels 1–3 are 1,300 / 5,200 / 11,000 on water and 1,200 / 4,000 / 8,500 on snow. The game measures motion through time. A move earns points on landing or release. A late rotation breaks the combo. Repeated moves lose value. Link different moves within about three seconds for up to ×5.

| Action | Input and timing | Outcome |
|---|---|---|
| Carve or gain speed | A/D or stick, Shift to pump or tuck, back to brake | Manage speed, boost and balance |
| Jump | Space, use a wave lip or kicker for height | Early rotations have time to finish |
| Spin and grab | Tap Z in air. Hold on high takeoff for a second turn. Hold X and steer for nose or tail, then release before landing. | 360, 720, air reverse and linked grabs |
| Flip or roll | Z with back or forward, or hard lateral input without a grab | Backflip, front flip, barrel roll or cork roll |
| Off-axis | Z plus forward/back and strong lateral input | Twisted surf flip or snow Misty / Rodeo 360 |
| Lip moves | Reverse at the lip, or at the bottom, at speed. Tap Z on the lip while grounded. | Cutback, bottom turn or cut-off. A cut-off redirects speed and restores balance. |
| Roundhouse and barrel | Follow a bottom turn with a grabbed cutback during the link window. Hold X inside a tube. | Roundhouse cutback or a sustained tube ride |
| Rail entry | Hold X inside the rail capture width. Steer left or right. | Boardslide, 50-50 or lipslide |
| Rail balance | Press forward or back for at least 0.15 s. Add hard sideways input. | Nosepress, tailpress, noseblunt or bluntslide |
| Rail rotation | Tap Z after entry. Wait for each shift before the next press. Release X or pop with Space. | Switch slide, rail 360 or rail 540 with an optional aerial exit |

## 07 · Technical architecture

**Runtime.** GitHub Pages serves `index.html` and the ES modules without a bundler. Three.js and fonts are vendored with licences. The normal renderer needs WebGL 2. At startup it can retry without antialiasing. A model-load failure uses lighter procedural geometry. A missing graphics context is a separate error. The same renderer hosts the world, garage and race scenes, with dedicated cameras and input lifecycles. Optional online integrations can fail independently of local play.

| Area | Main files under src/ | Responsibility |
|---|---|---|
| Startup and state | app.js, game.js, panels.js, rules.js | Entry routes, save, dialogs, game loop, activity dispatch, rewards |
| Navigation | space.js, galaxy.js, cosmos.js, sky-guide.js, navigation.js, motion.js, airspace.js | Coordinates, map, support, flight and camera transitions |
| Art | atelier.js, detail.js, models.js, graphics.js, atmosphere.js | Decode GLBs, choose detail, instance repeated meshes and apply shader finishes |
| Vehicle data | paddock.js, progression.js | Validated garage, prices, loadouts, inventory and performance |
| Driving | velocity.js, motors.js, motor-view.js, motor-model.js, motors.css | Physics, calendar, input, sound, vehicles, road generation, HUD and results |
| Market | frontier.js, exchange.js, tape.js, market.js | Architecture, venues, mint checks, metrics, history, fallback and external links |
| Tennis | stadium.js, court.js, tennis.js, academy.js, friendly.js | Display, timing, training, AI, surfaces and friendly rally protocol |
| Board sports | festival.js, freestyle.js, arcade.js, boardwalk.js, breakers.js | Wave and rail geometry, progression, scoring and movement presentation |
| Other games | aurora.js, circuit.js, starwing.js, capers.js, wild.js, campaign.js, lyra.js, moonpool.js | Original races, flight, exploration, encounters, story and house table |
| Social | room.js, flock.js, heats.js, heat-view.js, chat.js, voice.js, voice-bridge.js | Presence, room signals, guests, heat state, text and optional voice |
| Accounts and personalisation | session.js, accounts.js, access.js, wishes.js, cloudspire.js | Sign-in, backup, access checks and constrained personal-world choices |
| Media and community | studio.js, channel.js, screen-link.js, computer.js, projects.js, music.js, activity.js | Photos, shared viewing, readers, audio and local activity |

### Save contract and migrations

The local key is `odyssey`. Its snapshot contains `best`, `bag`, `pilot`, `buddy`, `ghost`, `done`, `trail`, `eco`, `still` and `options`. The restored bag validates ownership, rank bounds, pilot slots and progression. If the browser rejects a write the session continues with a warning. A local save is editable and untrusted.

| Field | Contract |
|---|---|
| bag.credits | Nonnegative safe integer. New save default 30. A valid zero stays zero. |
| bag.garage.cars | Map keyed by stable model key. Require the matching ID for non-starters. Inject both starter builds on old saves. |
| Vehicle configuration | id, paint, accent, glow, metal, number, look[9], rank[6] and tune[6]. Validate six-digit hex and per-field integer ranges. |
| bag.garage.active | Two owned integer IDs in street/ship order. Fall back to 0 and 6 on missing or cross-class references. |
| bag.garage.flight | Boolean selecting ship versus wearable pack in free flight |
| bag.garage.records | Ten entries in calendar order. Each stores medal 0–3, best ms, best points and completed solo runs. |
| done | A set serialised as an array. Prefix new flags to avoid old activity collisions. |
| Backups | A voluntary signed-in snapshot uses the previous saved version. Stale writes return a conflict. Restoring preserves local display and controls. |

Do not reorder the model, port, calendar or pilot arrays without an explicit migration. Append new entries, test the pre-change snapshot and preserve zero balances. A backup can move a build to another device. Concurrent play does not merge separate saves automatically.

### Multiplayer and worker

The worker runs on our own Cloudflare account: production `https://live-flock.rocketsheep.workers.dev`, staging `https://live-flock-staging.rocketsheep.workers.dev` (deploy/README.md; the game picks one by its own address in `src/environments.js`). The old host `rocketsheep-live-flock.safepesto5.chatgpt.site` still serves the HWYH site and is no longer used here. Its source lives in `live-flock/` (export v19, service commit `14247fe`), which the Pages build excludes. See `live-flock/README.md` for the routes, tests, build and the nine SQL migrations in `live-flock/drizzle/`. Releases, rollbacks and database restores are in `deploy/README.md`. It contains no production database, deployment credential, player backup or session token.

| Endpoint | Function | Operating constraint |
|---|---|---|
| POST /v1 | Guest presence, room events, chat, shared playback and game state | 12 guest slots per room. Presence expires after 11.5 s. A guest updates its own row. |
| POST /v1/account | Optional Phantom challenge or configured Google identity, profile, save and restore | Sign-in messages are separate from payments. Sessions expire after 12 hours. Google depends on server configuration. |
| POST /v1/pool | 8-ball house-table coordination | Keep table state separate from race scores |
| POST /v1/snooker | Online snooker frames: seats, turn, foul choices, rematch | The server plays each stroke with the shared rules and physics. Two-minute turns, 55 s seat expiry |
| POST /v1/screen | One-use spectator signalling | Explicit sharing, short-lived invitation and spectator consent |
| GET /exchange | Isolated Jupiter host | Restricted parent origin and pinned plug-in. The local development origin cannot embed it. |

Heat messages have 14 numeric fields in order. These are event, stage, venue, drill, seed, score, elapsed centiseconds, distance, x, y, z, yaw, phase and style. Motor races reuse circuit event 0. Venues 0–4 remain the original circuit. Venues 5–9 identify Street and 10–14 Orbit. Stage is 0 or 1 respectively. The three position fields carry lane, model ID and speed. Style carries 24-bit body colour. Phase 3 is forming, 0 running, 1 finished and 2 unsuccessful. Reject invalid shapes, out-of-range model/venue pairs and stale guests. Up to five nearby opponents are drawn as interpolated non-colliding vehicles. Detailed cosmetic builds and peer impacts are not synchronised.

**Privacy and failure modes.** Solo disconnects room presence. Room chat is visible to that room and expires from the feed after one minute. Voice, tab sharing and activity tracking require separate player actions. WebRTC can disclose network addresses to peers. Sensor counts are local estimates. Keep account tokens, social data and trading state out of the art project, screenshots and game exports. Treat remote names as text, restrict destinations, keep secrets off Pages and require explicit user review for external trading.

## 08 · Blender production and asset register

The master `RocketSheep-Studio.blend` was assembled with Blender 4.3.2. It contains 13 scenes, 3,097 objects and 41 packed generated images. Open the scene selector at the top right. Scene 01 has a 1,320-frame timeline at 30 fps. A vehicle is active for 120 frames, then its pivot scales to zero and the next turntable appears. Start frames are listed in the vehicle table. For material and decal inspection use a rendered view. Toggle viewport overlays to find pivots.

| Scene | Purpose |
|---|---|
| 01 | Motor club, eleven turntables, individual pivots, cameras and lighting |
| 02 | Assembled stadium with seating, spectators, roof, umpire chair, court and score boards |
| 03 | WallSheep exchange model with static signage and four venue towers |
| 04 | Sheep for Speed island, display vehicles, mechanic and workshop frontage |
| 05 | Keyframed rocket recovery study. Step off at frame 1, ignition at 14, rotation complete at 23 and flight cue at 32. |
| 06–13 | Native source scenes for the main world, motors, exchange, centre court, sports, Cloudspire, outer districts and pool |

The master reconstructs opaque runtime parts and instance transforms, maps Y-up game coordinates to Z-up Blender coordinates and packs selected canvas textures. These are editable snapshots. Transparent effects, live trading, game physics and the special enamel shader remain browser features. The original source collections are independent of their presentation copies. Editing a snapshot alone will not change a published model.

### Measured model inventory

The 13 GLBs total **6,622,196 bytes**, with **89** full-detail parts, **53** lower-detail variants and **299,594** full-detail triangles. Counts measure one of each source mesh. Drawn totals depend on repetition, visibility and level of detail. Ten packs load at startup. Outer districts, the pool and Cloudspire are requested separately.

| Pack | Bytes | Near | Far | Triangles | Named parts |
| --- | --- | --- | --- | --- | --- |
| bourse.glb | 493,664 | 5 | 5 | 21,874 | Bourse, OrbitExchange, BubbleLaunch, SunriseVault, MeteorHall |
| centrecourt.glb | 267,932 | 9 | 9 | 10,508 | Fan0, Fan1, Fan2, Fan3, SkyTruss, TerraceSeat, Parasol, Sideline, MediaBox |
| cloudspire.glb | 955,652 | 7 | 0 | 48,902 | Oracle, Helios, Diadem, Mantle, SolarChain, Offering, Nimbus |
| flight.glb | 409,796 | 3 | 2 | 19,272 | Pack, Laugh, Booster |
| flock.glb | 711,628 | 7 | 7 | 29,540 | Crown, Coat, Face, Ear, Mitten, Boot, Horn |
| gates.glb | 385,196 | 4 | 1 | 17,074 | Halo, Movies, Atom, Club |
| land.glb | 560,776 | 5 | 5 | 23,156 | Cliff, Twist, Bloom, Willow, Lantern |
| lounge.glb | 324,904 | 4 | 4 | 13,070 | Velvet, Sofa, Incubator, Window |
| motors.glb | 720,756 | 24 | 0 | 38,460 | Shell0, Glass0, Shell1, Glass1, Shell2, Glass2, Shell3, Glass3, Shell4, Glass4, Shell5, Glass5, Shell6, Glass6, Shell7, Glass7, Shell8, Glass8, Shell9, Glass9, Shell10, Glass10, RamMascot, SpeedLift |
| outer.glb | 396,848 | 4 | 4 | 16,206 | Courier, Astrolabe, FrostQuartz, BonbonTree |
| palace.glb | 504,352 | 1 | 1 | 21,800 | Palace |
| pool.glb | 304,960 | 1 | 0 | 16,604 | Baize |
| stardust.glb | 585,732 | 15 | 15 | 23,128 | OrbitStar, CometPin, LaunchPod, TourGrip, TourBall, RegattaCup, DeltaJet, MachPylon, PearlLongboard, FrostCarver, CoralBuoy, Slidefin, SundialMask, Chorus, Waylight |

All packs were regenerated through the Blender workflow. Shared shading was revised and selected geometry was changed. A complete artistic review of each runtime prop, shader and animation against every camera is still open. Geometry validation alone does not establish that level of polish.

### Build and release procedure

1. Serve the checked-out client directory with `python3 -m http.server 8021`. Open `http://localhost:8021/?speed`. Avoid file URLs because modules and model fetches need HTTP.
2. Follow the build commands in README.md to regenerate source scenes. `art/workshop.py` writes the packed indexed GLBs. `art/capture.py` launches a temporary local server and Chromium to collect poses. `art/master.py` appends native scenes and builds the presentation project. Each Blender invocation expects a new output file.
3. After any module, CSS or asset change run `node tests/versions.test.mjs --write`. It propagates twelve-character content fingerprints through nested imports. Review the resulting changes. Run syntax checks and `npm test` under Node 22 or compatible.
4. Run `tests/speed.py`, `tests/leap.py`, `tests/stargames.py` and `tests/atelier.py` against localhost. Use an installed Playwright Chromium or set CHROME. Set SHOTS for a new output directory. In the relay source run `node --test *.test.mjs`. Build and validate any changed worker separately.
5. The live origin is required for the exchange frame and guest relay. The checkout tests can serve local code on the permitted origin using Playwright routing. Test the released URL separately after Pages publishes. Do not sign a trade for a smoke test.
6. Protect the current main SHA on a rollback branch. Build the tree on that parent, compare hashes and use a fast-forward update with an expected head. Watch the Pages build and Verify RocketSheep Pages. Compare deployed bytes for the entry files, source, assets and images. Roll back by restoring the protected tree in a new commit. Avoid force pushes and history rewrites. Preserve a new save before testing compatibility with old clients.

### Verification record

Client unit and integration suite, 241 passing. Worker suite, eight passing. The driving simulations completed all ten events with a starter. The tests cover old saves, invalid configurations, credit conservation, tuning sensitivity, race gates, once-only payouts, model arrays, invalid pool data and scoring transitions. Two independent guest sessions exercised the real relay. Chromium checked touch and desktop layouts, the workshop, spending, race finish, reload, ordinary flight, edge recovery, twelve arcade entries, the three interior portals, the isolated form and broken-model fallback. The master project was reopened and representative frames were rendered. Device emulation cannot establish sustained frame rate or real mobile wallet behaviour.

**Remaining verification.** No wallet approval, execution, custody or mainnet transfer was tested. The observed exchange form selected YHWH. The candle source was unavailable on a staged request despite a valid pool price. Provider coverage is variable. Real hardware, longer multiplayer sessions, authenticated restore of new vehicle saves and exhaustive artist approval are tracked below.


## 09 · Requirements register

Checked means a named test or render exercised that behaviour. Implemented means the feature is present and the full acceptance condition still needs sign-off. Partial identifies a known scope or verification gap. This is the current baseline. Each follow-up has a task ID.

| ID | Area | Requirement | Acceptance or current limit | Status | Evidence or next task |
| --- | --- | --- | --- | --- | --- |
| R01 | World | Keep the existing hub, interiors and side islands | Open each interior, return and retain the save | Checked | atelier.py |
| R02 | World | Add a reachable motor island with no port renumbering | Star chart destination 27 and direct island link lead to the two platforms | Implemented | space.js and motor-view.js |
| R03 | Progress | Preserve existing player inventory | A legacy save retains its balance and receives the two starters | Checked | motors.test.mjs |
| R04 | Garage | Browse six street and five orbit vehicles | All 11 IDs load the correct hull, window and class | Checked | motors.test.mjs |
| R05 | Garage | Purchase with shared candy credits | Spending rejects repeats and insufficient balances | Checked | motors.test.mjs |
| R06 | Garage | Keep independent equipped vehicles | Buy in either class, switch, reload and see the same two IDs | Checked | speed.py and motors.test.mjs |
| R07 | Garage | Allow live exterior edits | Inspect paint, trim, glow, numbers, finishes and hardware before racing | Implemented | motor-model.js |
| R08 | Garage | Offer six parts with three paid ranks | Next cost and stat are visible. A fourth purchase cannot debit credits. | Checked | motors.test.mjs |
| R09 | Garage | Offer six tuning controls and four presets | Every slider changes a computed parameter for each model | Checked | motors.test.mjs |
| R10 | Garage | Drive the selected build in races and space | Use F with an equipped ship and return to pack flight on request | Implemented | game.js and speed.py |
| R11 | Driving | Provide ten events across five districts | Complete all routes and both three-lap finals in simulation | Checked | motors.test.mjs |
| R12 | Driving | Separate Street and Orbit cup progression | Six stars unlock only the corresponding final | Checked | motors.test.mjs |
| R13 | Driving | Provide throttle, braking, drift, nitro, draft, pads and rivals | Launch and drift work with the starter. Collision impacts the run. | Implemented | velocity.js |
| R14 | Driving | Provide clear desktop and mobile controls | Reach pause, resume, cameras and workshop in both layouts | Implemented | motors.js and motors.css |
| R15 | Driving | Record personal bests and single settlements | One full race pays once and its record survives reload | Checked | speed.py |
| R16 | Driving | Allow multiplayer racing | Two guests see one another and move under a shared race seed | Checked | speed-live.py |
| R17 | Multiplayer | Cover every game with direct shared simulation | Parallel challenges exist. Full shared physics and interaction are incomplete. | Partial | T09–T12 |
| R18 | WallSheep | Construct a dedicated exchange island and named towers | Four venue signs, central hall and desk actions are available | Implemented | frontier.js and bourse.py |
| R19 | WallSheep | Use the exact Solana token | Discard mismatched chains, addresses, duplicate pools and malformed data | Checked | motors.test.mjs |
| R20 | WallSheep | Show actual market data | Render provider price, pool, liquidity, activity and local fetch time | Checked | exchange.py |
| R21 | WallSheep | Show timeframe candles and activity fallback | Use valid candles or honest labelled trailing counts when unavailable | Partial | T02 |
| R22 | WallSheep | Run an integrated swap form | The user can open the isolated form with YHWH selected | Checked | exchange.py |
| R23 | WallSheep | Provide native exchange parity across providers | One embedded provider and three external routes. No native launch or pool creation. | Partial | T03–T05 |
| R24 | WallSheep | Keep player and trading identities separate | Opening the garage or earning credits never requests a transaction | Implemented | exchange.js and worker/swap.js |
| R25 | Traversal | Allow falling or jumping beyond supported land | Drop, ignite once, finish a reverse turn, enter controllable flight | Checked | leap.py and motion.js |
| R26 | Traversal | Respect reduced motion | The body spin and roll are suppressed when reduced motion is enabled | Implemented | game.js |
| R27 | Tennis | Improve stadium structure and spectators | Inspect the shaded stands, detailed seats, gallery, trusses and crowd movement | Checked | exchange.py and Blender scene 02 |
| R28 | Tennis | Improve field and match feedback | Surface changes appearance and score boards report current and longest rally | Implemented | stadium.js |
| R29 | Tennis | Preserve training, surfaces, skill shots and friendly play | Tour, training and invitation paths still exist and use shared ball rules | Implemented | academy.js, tennis.js and friendly.js |
| R30 | Surf | Score turns, cut-offs, flips and rolls | Bank cut-off, linked roundhouse, twisted flips and barrel roll in tests | Checked | freestyle.test.mjs |
| R31 | Snow | Support rail entries, switches, presses and exits | Score a 540, noseblunt, bluntslide and aerial exit | Checked | freestyle.test.mjs |
| R32 | Sports | Improve the full arcade loop | Twelve games launch from Games. First qualifying clear pays a stamp bonus. | Implemented | app.js and stargames.py |
| R33 | Art | Rebuild the packed assets in Blender | All 13 packs decode with valid triangle indices and finite positions | Checked | motors.test.mjs |
| R34 | Art | Deliver a working editable Blender project | Reload the 13 scenes, verify packed image data and render six views | Checked | master.py |
| R35 | Art | Review and improve every visual element individually | Each mesh, procedural prop and animation still needs per-camera art approval | Partial | T13–T20 |
| R36 | Reliability | Continue through failed model downloads | Corrupt all ten startup packs and enter the playable fallback world | Checked | atelier.py |
| R37 | Engineering | Keep recoverable releases | Capture the base SHA, guard main, verify the resulting tree and keep a rollback reference | Implemented | Release procedure |
| R38 | Engineering | Supply the project context and work list | Provide an editable specification, requirement IDs, test evidence and sequenced tasks | Implemented | PROJECT.md |
| R39 | Devices | Check physical desktop and mobile environments | Emulated Chromium passed. Hardware testing remains. | Partial | T01 |
| R40 | Progress | Retain optional account backup | Versioned backup contract exists. Repeat a real cross-device garage restoration. | Partial | T06 |

## 10 · Project work queue

These are proposed follow-ups, separate from the features already delivered. P0 covers important verification and scope decisions before wider release. P1 covers the next engineering and art passes. P2 covers follow-on improvements. Teams are suggested owners. The list does not schedule work, spend money or authorise external transactions.

**First pass.** Run device and exchange verification, agree on the exchange boundary, prove restore safety and establish how competitive scores can be trusted. In parallel, start the per-asset review from the included inventory. Address any critical failures before expanding the routes or content.

### P0

| Task | Owner | Req. | Work | Acceptance |
| --- | --- | --- | --- | --- |
| T01 | QA | R39 | Run physical-device checks on iOS Safari, Android Chrome and desktop integrated graphics | Record 15-minute frame times, memory, rotation, lost focus, touch input and stalled network results for each device |
| T02 | Market | R21 | Verify all candle intervals against an actively trading pool and a quiet pool | Match observed OHLC and volume to provider data, test outages, 429 responses and stale selections |
| T03 | Market | R23 | Define the intended exchange scope and supported-provider matrix | Document which users need swaps, liquidity, charts and launch tools, with provider support and ownership for every operation |
| T04 | Security | R23 | Review the exchange integration before testing execution | Recheck isolated origin, integrity hash, mint and token warnings, expired routes, user rejection, wallet disconnects and no auto-submit |
| T06 | Persistence | R40 | Validate cloud restore with a test account | Equip both types, change ranks, back up, restore on a second profile, force a stale write, undo and compare the complete bag |
| T07 | Engineering | R37 | Add staged browser regression jobs for the critical path | CI verifies old saves, one race payment, lost WebGL, garage exits, market failure and one sport on a phone viewport |
| T08 | Trust | R17 | Define which scores and rewards must be authoritative | Publish a trust boundary and threat review before any transferable stakes or competitive prizes are considered |

### P1

| Task | Owner | Req. | Work | Acceptance |
| --- | --- | --- | --- | --- |
| T05 | Market | R23 | Add supported native provider journeys after T03 and T04 | Use approved APIs to preview pools and liquidity positions, gate unsupported actions, test with a controlled non-production environment and explicit consent |
| T09 | Network | R17 | Create a versioned race service after T08 | Server checks input, checkpoints, timestamps and finish order with replayable logs on a test environment |
| T10 | Network | R16 | Stabilise live finishes and reconnects | Persist final standings through exits and recover a disconnected host without duplicate credits or a hung lobby |
| T11 | Network | R17 | Test larger rooms and sync visible builds | Simulate 2, 6 and 12 guests with latency and packet loss. Keep identity stable and send bounded style IDs. |
| T12 | Game design | R17 | Map shared rules to every mode | Document spectator, ghost, co-op and versus contracts per activity, then implement the missing authoritative interactions in agreed priority order |
| T13 | Art | R35 | Sign off the entire mesh inventory | Add front, side and silhouette renders for each of the 89 parts, material review and a near/far transition where supported |
| T14 | Art | R35 | Review every procedural item absent from the mesh list | Catalogue generator functions across world, sports, vehicles and HUD. Record keep, improve or replace for every visible family. |
| T15 | Art | R35 | Improve remaining vehicle close-ups | Inspect each of 11 models at all stance and wing settings. Fix any tyre clipping, floating lights, disconnected nozzles or obscured numbers. |
| T16 | Art | R35 | Author higher-detail workshop interiors and hero vehicles | Give each class distinct cockpit, brake, suspension or thruster details with low-detail variants and a measured render budget |
| T17 | Art | R35 | Improve the audience and arena | Add facial and outfit variants, individual head tracking, celebration poses and surface-specific foot contact. Verify sight lines at every venue. |
| T18 | Art | R35 | Review every movement transition | Record land, jump, tumble, ignition, free flight, touchdown, grab and rail exit in slow motion. Fix feet, exhaust and camera intersections. |
| T19 | Art | R35 | Polish environmental effects and materials | Compare water spray, foam, snow tracks, shadows and board reflections in full, eco and reduced-motion modes |
| T21 | Racing | R13 | Balance the two divisions with human playtests | Run stock and maximum builds on every course. Log median lap, damage, restart, drift score, award and time to first purchase. |
| T22 | Racing | R13 | Improve offline opponents | Test pass lanes, braking points, overtakes and obstruction avoidance. Avoid unavoidable contact on the first corner. |
| T23 | Racing | R14 | Add driving school and accessibility controls | Teach launch, corner, drift, pad and braking in a short challenge. Support remapping, gamepad, adjustable steer and automatic acceleration. |
| T24 | Racing | R15 | Add recorded personal ghost replays | Validate trace size, route and build version, sync across frame rates and discard incompatible replays without losing the best record |
| T27 | Sports | R30 | Make wave and tube lines easier to learn | Add a lip cue and timing coach. Test all three targets with novice players using touch and keyboard. |
| T28 | Sports | R31 | Extend the rail park | Add kinked rails, alternate lines, balance feedback and landing practice. Verify scoring and alignment at low frame rates. |
| T29 | Sports | R29 | Run tennis surface and opponent balance passes | Collect serve success, rally length, court coverage and shot mix at all venues. Add accessible ball and landing indicators. |
| T30 | Arcade | R32 | Check the passport economy end to end | Run all 12 first clears and 12 repeats with and without a backup. Confirm 120 maximum extra credits per save and no training payout. |
| T31 | Arcade | R32 | Improve short activities and festival readability | Test clearer melody cues, ripple timing, moving-platform shadows and beacon direction. Provide non-audio and non-colour cues. |
| T32 | World | R02 | Audit map links and landings everywhere | Visit every port from map, flight and guide. Record wrong prompts, edge catches, camera occlusion and inaccessible rewards. |
| T33 | Reliability | R36 | Strengthen slow and offline startup | Measure time to first interaction. Add low detail to heavy packs and retry downloads without discarding session progress. |
| T34 | Accessibility | R26 | Audit controller focus, readability and reduced motion | Keyboard-only navigation, readable focus, high contrast, text zoom, narrow landscape and sensory settings pass a repeatable checklist |
| T35 | Community | R17 | Review room safety and privacy controls | Confirm mute, block, report, permission expiry and opt-out behaviours for room, voice and spectator sessions before wider use |

### P2

| Task | Owner | Req. | Work | Acceptance |
| --- | --- | --- | --- | --- |
| T20 | Art tools | R35 | Make the master round-trip easier | Publish an explicit Blender export mapping for artist changes, preserve named anchors and compare exported geometry against browser snapshots |
| T25 | Racing | R11 | Expand the island beyond the existing closed circuits | Prototype an explorable street grid, independent point-to-point sprints, route choice and workshop parking in an original district |
| T26 | Racing | R07 | Add saved presets, decal placement and comparison | Preview two owned builds side by side, save multiple designs, undo paint changes and show true cost before paid changes |
| T36 | Story | R32 | Deepen the island story without mandatory trading | Create optional mechanic quests, seasonal cups, skill challenges and cosmetic-only rewards that work in solo mode |
| T37 | Audio | R13 | Give vehicles and sports distinct sound profiles | Mix engine, ion, slip, rail, water, crowd and impact cues. Preserve mute, volume and reduced-sensory settings. |
| T38 | Localisation | R38 | Separate display strings from save IDs | Add an English and European Portuguese glossary, translate controls and error messages, and test long labels on phones |
| T39 | Analytics | R39 | Make opt-in playtest evidence repeatable | Add local session diagnostics for frame times and event outcomes without wallet, microphone or chat data |
| T40 | Release | R37 | Rehearse release rollback and rescue of newer saves | Build a disposable staging copy, revert the client by new commit and demonstrate restoration of a backed-up garage |


### Definition of done

For an implementation task, link its requirement to the change, add an automated regression where practical, inspect desktop and touch layouts, compare a pre-change save, identify remaining limitations and include the result in release notes. For an art task, supply model name, editable source, camera views, performance impact and runtime evidence. Verify new releases against the deployed URL and record a recovery reference.

### Project continuation brief

Start with the deployed main SHA and compare it with the packaged release manifest. Check for changes by other contributors before editing. Keep the credits economy, current maps, art sources, multiplayer and guest access compatible. Read the requirement and task IDs, reproduce the acceptance condition and update the status with evidence. Preserve the difference between browser presentation, native Blender scenes and external provider features. The README carries build commands and individual game notes. The project bundle carries the source, editable Blender files, release evidence and structured registers.
