# Requirements traceability

Every requirement (R01–R40) and task (T01–T40) from Fred's reconstruction brief, and every Build list id, with its status in `aiyhwhai/YHWH_Universe` and the evidence for it, on 16 December 2026. The same data is in [traceability.csv](traceability.csv).

**How to read the status.** *Done*: merged into main. *In review*: in an open pull request, with the test named. *Kept* / *Kept in classic*: the brief's requirement is met by the classic game, which this repository still ships unchanged at its root, with the evidence test running in CI here. *Improved in PR 12*: an open PR changes it. *Partial*, *Started*, *Not started*, *Needs Fred*, *Blocked* mean what they say. Nothing is marked done that is not merged.

## R01–R40

| ID | Requirement | Build list | Status | Evidence |
|---|---|---|---|---|
| R01 | Keep the existing hub, interiors and side islands | D4, D5, L8 | Kept | Classic game unchanged at the root (atelier.py in CI). Fleecefall gives every room and side island a door; tests/fleecefall.test.mjs "every feature … has a door" (PR 11). |
| R02 | Add a reachable motor island with no port renumbering | D5 | Kept | Classic outpost 27 (space.js). Fleecefall Outer islands opens side-27 "Sheep for Speed" (PR 11). |
| R03 | Preserve existing player inventory | B2 | Done | Migration merged in PR 6 (save-migrate.test.mjs); veteran save carried over in tests/fleecefall.py §8. |
| R04 | Browse six street and five orbit vehicles | E1, F4 | Kept | Classic garage (motors.test.mjs in CI). Fleecefall garage lists all 11 vehicles with Wool prices (PR 11). |
| R05 | Purchase with shared candy credits | B4, F2, F4 | Changed by decision | Wool replaces candy credits (design decision). Server ledger sells vehicles and part ranks (PR 9, ledger.test.mjs); classic garage still spends credits until F4. |
| R06 | Keep independent equipped vehicles | E1 | Kept | Classic (speed.py, motors.test.mjs). Save v2 keeps garage.active for both classes (save-schema.test.mjs). |
| R07 | Allow live exterior edits | F12 | Kept in classic | Classic motor-model.js. Fleecefall rebuild F12 (T26) not started. |
| R08 | Offer six parts with three paid ranks | F4 | Kept | Classic (motors.test.mjs). Ledger prices part ranks 1-3 in order (PR 9, ledger.test.mjs); bought with Wool in both garages (PR 25). |
| R09 | Offer six tuning controls and four presets | E1 | Kept | Classic (motors.test.mjs). PR 12 makes every card stat drive handling. |
| R10 | Drive the selected build in races and space | D12 | Kept in classic | Classic game.js. Fleecefall D12 not started. |
| R11 | Provide ten events across five districts | E1 | Kept | Classic (motors.test.mjs). PR 12 keeps all 10 events and both finals. |
| R12 | Separate Street and Orbit cup progression | E1 | Kept | Classic (motors.test.mjs). |
| R13 | Provide throttle, braking, drift, nitro, draft, pads and rivals | E2, E3 | Improved in PR 12 | Classic velocity.js; PR 12 grip, wheelspin, drift angle, slipstream and crash changes (docs/speed.md there). E2/E3 playtests (T21, T22) not started. |
| R14 | Provide clear desktop and mobile controls | E4, J2, J3 | Partial | Classic layouts kept. Fleecefall touch, gamepad and rebinding (PR 11, fleecefall.py §3, §9). Driving school, assists and touch controls for every rebuilt game (E4, PR 21; tests/fleecefall-games.py). |
| R15 | Record personal bests and single settlements | B5, G3 | Partial | Classic (speed.py). Server-checked finishes pay once (PR 9). Ghost replays G3 (T24) not started. |
| R16 | Allow multiplayer racing | G6 | In review | Classic (speed-live.py). Live heats on the server's clock (PR 13, merged) with the client in PR 33: host or join by code from any game card with a course, shared countdown, live standings, result (live-heats.test.mjs against the real worker; tests/live_together.py with two browsers). |
| R17 | Cover every game with direct shared simulation | B3, G6, G7, G12 | Partial | Trust rules merged (PR 6). Live heats and 2/6/12-player simulation merged (PR 13); heats client in PR 33, raceable in 28 events through the activity feed. Online snooker in PR 12. Per-activity modes written in the design doc; most not built. |
| R18 | Construct a dedicated exchange island and named towers | H1, I14 | In review | Classic exchange island kept. Fleecefall WallSheep district with hall, four venue buildings and desk (PR 11, fleecefall.py §12). Final art I14 not started. |
| R19 | Use the exact Solana token | H1 | In review | fleecefall/src/market.js bestPool drops wrong chain, wrong mint, zero liquidity (fleecefall.test.mjs, PR 11); mint checked against src/rules.js. |
| R20 | Show actual market data | H1 | In review | Price, 24h/1h change, liquidity, volume, market cap, buys/sells and age (PR 11). Tested against a stubbed feed only: api.dexscreener.com is outside this sandbox's network allowlist. |
| R21 | Show timeframe candles and activity fallback | H8 | Needs Fred | Candles stay in the classic exchange. Fleecefall shows no chart. Scope decision H8 (T02, T03). |
| R22 | Run an integrated swap form | H8 | Kept in classic | Classic Jupiter form unchanged (exchange.py). Fleecefall links to Jupiter in a new tab instead; swap-desk is not on the share-link allowlist. |
| R23 | Provide native exchange parity across providers | H8, H5, H6 | Needs Fred | One embedded and three external routes in classic; scope decision H8 (T03) and security review H6 (T04) pending. |
| R24 | Keep player and trading identities separate | H2 | In review | Fleecefall has no wallet code; market code loads only in WallSheep; tests fail on signing, sending, wallet-connect or POST in market code (PR 11). |
| R25 | Allow falling or jumping beyond supported land | C4 | In review | Classic (leap.py). Fleecefall edge flip and rocket recovery (fleecefall.py §4). |
| R26 | Respect reduced motion | J5 | In review | Classic (game.js). Fleecefall: warps instead of flights and no looping animation when the device asks for less motion, checked on every screen by tests/fleecefall-a11y.py (PR 23); reduced motion now cycles System, On, Off. |
| R27 | Improve stadium structure and spectators | E6, I10 | Partial | Classic stadium kept. PR 12 adds crowd waves; arena art I10 not started. |
| R28 | Improve field and match feedback | E6 | Improved in PR 12 | Landing marker, graded contact, called serves (PR 12). |
| R29 | Preserve training, surfaces, skill shots and friendly play | E6, E7 | Improved in PR 12 | Training, surfaces and friendly kept; new drills and head-to-head records (PR 12). Balance pass E7 (T29) not started. |
| R30 | Score turns, cut-offs, flips and rolls | E8 | Improved in PR 12 | Classic freestyle.test.mjs; PR 12 timing coach and move list. |
| R31 | Support rail entries, switches, presses and exits | E8 | Improved in PR 12 | Classic freestyle.test.mjs; PR 12 rail balance and alternate lines. |
| R32 | Improve the full arcade loop | D7 | Kept in classic | Classic arcade and passport (stargames.py). Stamps, missions and XP come home to Fleecefall (D7, PR 25); sixteen games play inside Fleecefall on the common frame (PR 21, PR 28). |
| R33 | Rebuild the packed assets in Blender | I2, I3 | Started | Classic packs kept. Blender sheep, rocket and pad in Fleecefall in PR 14. |
| R34 | Deliver a working editable Blender project | I2 | Started | Scripted Blender pipeline (I2, per build list). |
| R35 | Review and improve every visual element individually | I17 | Not started | Per-element art sign-off I17 (T13-T20) not started. |
| R36 | Continue through failed model downloads | K2, K3 | Partial | Classic fallback world (atelier.py). Fleecefall keeps placeholders if a GLB fails; offline copy and measured first load (PR 11). Low-detail models K3 not started. |
| R37 | Keep recoverable releases | A6 | In review | PR 24: staging release and rollback drill run (deploy/drill.md): bad release rolled back in 1.8 s, save restored from a D1 Time Travel bookmark. Runbook deploy/README.md. |
| R38 | Supply the project context and work list | J7, A8 | In review | This handoff set, the build list and the design doc (A8 needs Fred). Strings separated from code (J7, PR 11). |
| R39 | Check physical desktop and mobile environments | K4 | Not started | Emulated Chromium only. Physical devices K4 (T01) need hardware. |
| R40 | Retain optional account backup | B6, B7 | In review | Cloud sync merged (PR 9). PR 24: real cloud restore on staging, server (live-flock/testing/remote.mjs) and browser second device (tests/staging.py §3), plus a database restore (deploy/drill.md). |

## T01–T40

The brief's backlog lists these by priority; they are in number order here.

| ID | Priority | Work | For | Build list | Status | Evidence |
|---|---|---|---|---|---|---|
| T01 | P0 | Run physical-device checks on iOS Safari, Android Chrome and desktop integrated graphics | R39 | K4 | Not started | Needs physical iOS, Android and integrated-graphics hardware. |
| T02 | P0 | Verify all candle intervals against an actively trading pool and a quiet pool | R21 | H8 | Needs Fred | Scope decision H8; live feed not reachable from this sandbox. |
| T03 | P0 | Define the intended exchange scope and supported-provider matrix | R23 | H8 | Needs Fred | Exchange scope decision H8. |
| T04 | P0 | Review the exchange integration before testing execution | R23 | H6 | Started | Desk cases tested server side in PR 10 (desk.test.mjs); desk stays off. |
| T05 | P1 | Add supported native provider journeys after T03 and T04 | R23 | H8, H5 | Blocked | Waits on T03 and T04. |
| T06 | P0 | Validate cloud restore with a test account | R40 | B6 | In review | PR 24: a real test account on staging pushes, restores on a second device, refuses a stale push and undoes a replacement (remote.mjs, tests/staging.py §3, Live checks workflow). |
| T07 | P0 | Add staged browser regression jobs for the critical path | R37 | A7 | In review | CI runs 26 browser suites plus Node and worker tests. PR 24 adds the Live checks workflow: 15 server checks and the browser critical path against the deployed staging, on server PRs, daily and by hand. |
| T08 | P0 | Define which scores and rewards must be authoritative | R17 | B3 | Done | docs/save/trust-rules.md (PR 6). |
| T09 | P1 | Create a versioned race service after T08 | R17 | G6 | In review | Server-stamped heats with replay log merged (PR 13); client in PR 33 (live-heats.test.mjs races two pilots through the real worker on a virtual clock). |
| T10 | P1 | Stabilise live finishes and reconnects | R16 | G6 | In review | Silent racer drop and idempotent retries merged (PR 13). Client queue in PR 33: checkpoints in order, spaced, a lost reply resent and counted once, a reload mid-race resumes from the server's count. |
| T11 | P1 | Test larger rooms and sync visible builds | R17 | G7 | In review | rooms.test.mjs at 2, 6 and 12 players with latency and loss in PR 13. |
| T12 | P1 | Map shared rules to every mode | R17 | G12 | Started | Modes written in the design doc (G12). |
| T13 | P1 | Sign off the entire mesh inventory | R35 | I17 | Not started | Build list I17: [Not started] |
| T14 | P1 | Review every procedural item absent from the mesh list | R35 | I17, I4 | Not started | Build list I17: [Not started] |
| T15 | P1 | Improve remaining vehicle close-ups | R35 | I9 | Not started | Build list I9: [Not started] |
| T16 | P1 | Author higher-detail workshop interiors and hero vehicles | R35 | I9 | Not started | Build list I9: [Not started] |
| T17 | P1 | Improve the audience and arena | R35 | I10 | Not started | Build list I10: [Not started] |
| T18 | P1 | Review every movement transition | R35 | I6 | Not started | Build list I6: [Not started] |
| T19 | P1 | Polish environmental effects and materials | R35 | I18 | Not started | Build list I18: [Not started] |
| T20 | P2 | Make the master round-trip easier | R35 | I2 | Not started | Build list I2: [Started] Scripted export, naming rules and the quantize step, tested in the game: PR 14; template and low-detail versions next |
| T21 | P1 | Balance the two divisions with human playtests | R13 | E2 | Started | E2: rival pace choice and assists in PR 21. Human playtests not started. |
| T22 | P1 | Improve offline opponents | R13 | E3 | Started | E3: per-player rival pace in PR 21. Smarter driving lines not started. |
| T23 | P1 | Add driving school and accessibility controls | R14 | E4 | Done | E4: driving school and assists in PR 21. |
| T24 | P1 | Add recorded personal ghost replays | R15 | G3 | Not started | Build list G3: [Not started] |
| T25 | P2 | Expand the island beyond the existing closed circuits | R11 | E21 | Done | E21: free drive and routes in PR 21. |
| T26 | P2 | Add saved presets, decal placement and comparison | R07 | F12 | Not started | Build list F12: [Not started] |
| T27 | P1 | Make wave and tube lines easier to learn | R30 | E8 | In review | Lip cue and timing coach in PR 12; novice tests not run. |
| T28 | P1 | Extend the rail park | R31 | E8 | In review | Alternate rail lines and balance in PR 12. |
| T29 | P1 | Run tennis surface and opponent balance passes | R29 | E7 | Started | Landing marker in PR 12; balance pass not run. |
| T30 | P1 | Check the passport economy end to end | R32 | D7 | In review | PR 25: stamp, mission and egg Wool paid once after the migration baseline, checked in Node and in the browser. |
| T31 | P1 | Improve short activities and festival readability | R32 | E22, J6 | In review | Every Fleecefall sound has a visual cue and captions (PR 11). E22 Star Festival with the classic riding coach in PR 28. |
| T32 | P1 | Audit map links and landings everywhere | R02 | D5 | In review | PR 25: every search result lands on a hub pad, an allowlisted classic place or a panel (tests/finder.test.mjs). |
| T33 | P1 | Strengthen slow and offline startup | R36 | K2 | In review | Measured: first play 2.95 s → 2.47 s on emulated Slow 4G, 0.2 s repeat visits, offline reload tested (PR 11). Low-detail packs K3 not started. |
| T34 | P1 | Audit controller focus, readability and reduced motion | R26 | J5 | In review | Repeatable checklist on 40+ screens in PR 23: axe-core WCAG 2.2 AA, keyboard focus and Tab trapping, 200% text on laptop and phone, contrast, reduced motion, 44 px targets (tests/fleecefall-a11y.py, -large.py; docs/handoff/accessibility.md). Screen readers and real phones still need people. |
| T35 | P1 | Review room safety and privacy controls | R17 | G8 | In review | Mute, block, report server side (PR 10, PR 13) and client (PR 11). |
| T36 | P2 | Deepen the island story without mandatory trading | R32 | E13 | In review | E13 island story, PR 28. |
| T37 | P2 | Give vehicles and sports distinct sound profiles | R13 | I20 | Not started | Build list I20: [Not started] |
| T38 | P2 | Separate display strings from save IDs | R38 | J7 | In review | Fleecefall strings in string files, full European Portuguese, tested (PR 11). Long labels were checked on the emulated phone layout only, not on real phones. |
| T39 | P2 | Make opt-in playtest evidence repeatable | R39 | K6 | In review | Opt-in local diagnostics without wallet, microphone or chat data (PR 11). |
| T40 | P2 | Rehearse release rollback and rescue of newer saves | R37 | A6 | In review | PR 24: drill on staging (deploy/drill.md); newer-save rescue checked on staging by tests/staging.py §5. |

## Build list (150 ids)

Status counts after tonight's PR 11 round: 64 not started, 40 started, 31 in review, 10 done, 5 needs fred. Rows changed tonight: D5, F2, H1, H2, J6, K1, K2, K5, K6. Other statuses are the build list's own.

| ID | Task | Brief ids | Status | Evidence |
|---|---|---|---|---|
| A1 | Merge the journey map |  | Done | PR 3 |
| A2 | Add the Live Flock server code to YHWH_Universe |  | Done | PR 2 |
| A3 | Own deployment of the server |  | In review | PR 24: live-flock-staging and live-flock on Fred's Cloudflare account, each with its own D1 database (deploy/README.md). Both deployed and checked. |
| A4 | Point the client at our server |  | In review | PR 24: src/environments.js; tests/deploy.test.mjs. The old chatgpt.site host is no longer used. |
| A5 | Staging site |  | In review | PR 24: https://fleecefall-staging.rocketsheep.workers.dev (deploy/staging-game). |
| A6 | Release and rollback drill | T40 | In review | PR 24: deploy/drill.md, deploy/api/rollback.js. |
| A7 | CI browser tests on the critical path | T07 | In review | PR 24: .github/workflows/staging.yml runs tests/staging.py and remote.mjs against staging. |
| A8 | Game design document |  | Needs Fred | Agree the design doc |
| A9 | Art and UI style guide |  | Not started |  |
| B1 | Save schema v2 |  | Done | PR 6 |
| B2 | Migration from the old odyssey save |  | Done | PR 6 |
| B3 | Trust rules | T08 | Done | PR 6 |
| B4 | Server Wool ledger |  | Done | PR 9 |
| B5 | Server-checked rewards |  | Done | PR 9 |
| B6 | Automatic cloud sync | T06 | Done | PR 9 |
| B7 | Guest to account upgrade |  | Done | PR 9 |
| B8 | Account deletion and data export |  | Started | Server side merged, PR 10 |
| B9 | No trading between players |  | Started | Holds by design in PR 9, PR 13 |
| C1 | Remove the title menu |  | In review | PR 11 |
| C2 | Crash-landing opening |  | In review | PR 11 |
| C3 | First-minute tutorial |  | In review | PR 11 |
| C4 | Home island hub |  | In review | PR 11 |
| C5 | Free island builder |  | In review | PR 11 |
| C6 | Aureus premium builder |  | Started | PR 11 |
| C7 | Wardrobe |  | Started | PR 11; all twenty pilots in 3D with portraits, Wild Flock greyed until caught, in PR 14; outfits next |
| C8 | Trophy shelf |  | Started | PR 11 |
| C9 | Sign-in prompt at first medal |  | Started | PR 11 |
| C10 | Island visual growth |  | In review | PR 11 |
| D1 | Launch pad and star map |  | In review | PR 11 |
| D2 | District travel |  | In review | PR 11 |
| D3 | District hubs |  | In review | PR 11 |
| D4 | Shared world |  | Started | PR 11: opens today's world |
| D5 | Fold old navigation into the star map | T32 | In review | PR 25: star-map search by activity (games, classic places, panels; English and Portuguese) and guided flight with a beam on the game pad (tests/finder.test.mjs, fleecefall-shop.py). |
| D6 | District medals |  | In review | PR 11 |
| D7 | Carry over missions, passport, eggs and XP | T30 | In review | PR 25: classic missions, arcade stamps, eggs, crystals and pilot XP come home to Fleecefall once, with a Passport panel (tests/passport.test.mjs, fleecefall-shop.py). |
| D8 | Loomworks district |  | Started | Rooms in PR 19; voice and view-only screen sharing in PR 33; desks and project shelf to build |
| D9 | Guides |  | Not started |  |
| D10 | Collectables and power cans |  | Not started |  |
| D11 | Watch together and radio |  | Not started |  |
| D12 | Fly your own ship | R10 | Not started |  |
| E1 | Speed: Fleece Speed |  | Done | PR 21: Fleece Speed plays inside Fleecefall on the frame (fleecefall/src/game-speed.js): Street and Orbit cups, ten events with classic medal ids, Finals open with six tiers (play-events.js), garage carried from the classic save. tests/fleecefall-play.test.mjs, tests/fleecefall-games.py. |
| E2 | Speed: balance divisions | T21 | Started | PR 21: rival pace choice (Relaxed, Standard, Fierce) and assists; assisted runs finish events 0, 1, 3, 5, 6, 7 hands-off (fleecefall-play.test.mjs). Human playtests (T21) not started. |
| E3 | Speed: better computer drivers | T22 | Started | PR 21: classic rivals with a per-player pace choice (speed-assist.js). Smarter driving lines (T22) not started. |
| E4 | Speed: driving school | T23 | Done | PR 21: ten driving-school lessons as practice events, auto gas, steering and braking help, touch and gamepad (speed-assist.js, play.js). |
| E5 | Speed: Rocket Circuit and Ring Rally |  | Done | PR 21: Rocket Circuit (both classes, Pulse opens per track) and Ring Rally (game-circuit.js, game-sky.js). Autopilot test: silver without boost, gold with it. |
| E6 | Sport: Cloud Court |  | Done | PR 12 tennis upgrades; PR 21: Cloud Court inside Fleecefall (game-court.js): quick play, Sky Cup, Star Tour and three drills. |
| E7 | Sport: tennis balance | T29 | Not started |  |
| E8 | Sport: Sunbreak Surf and Snowboard Downhill | T27, T28 | Done | PR 12 surf and snowboard upgrades; PR 28: course, freestyle and practice runs inside Fleecefall (game-festival.js). |
| E9 | Sky: Comet Wing |  | Done | PR 21: Comet Wing inside Fleecefall (game-wing.js), three routes, stars, best-flight ghost on this device. |
| E10 | Sky: Sky Mail and Comet Chase |  | Done | PR 21: Sky Mail and Comet Chase inside Fleecefall (game-sky.js) with arrow guidance; medal times checked by an autopilot test. |
| E11 | Story: Lyra's Lantern |  | Done | PR 21: Lyra's Lantern inside Fleecefall (game-lyra.js), four chapters solo, seals kept in progress. Online partner stays in the classic game. |
| E12 | Story: Comet Capers |  | Done | PR 21: Comet Capers inside Fleecefall (game-capers.js), six chapters open in order, classic medal ladder. |
| E13 | Story: island story arc | T36 | In review | PR 28: island story in seven chapters (fleecefall/src/story.js), opened by playing only, worked out from the save; new chapters told on the results card; Island story in the Story district. |
| E14 | Moonpool: snooker rules |  | Done | PR 5, PR 7 |
| E15 | Moonpool: snooker table |  | Started | PR 12: table in game, Blender model next |
| E16 | Moonpool: aiming and cue control |  | In review | PR 12 |
| E17 | Moonpool: computer opponent |  | In review | PR 12 |
| E18 | Moonpool: practice and trick shots |  | In review | PR 12 |
| E19 | Moonpool: our own online 8-ball |  | In review | PR 12 |
| E20 | Common game frame |  | Done | PR 11 frame; PR 21: play.js runs every rebuilt game: HUD, countdown, pause, touch, gamepad, results, finish claims (rules.js finishRun). Activity feed (src/activity-feed.js) in PR 33: games report start, progress, finish and leave, and live heats follow any game that does. |
| E21 | Speed: free drive and point-to-point | T25 | Done | PR 21: Fleece Speed free drive (street and orbit) and four point-to-point routes as practice events. |
| E22 | Sport: Star Festival | T31 | In review | PR 28: Star Festival inside Fleecefall: Sunbreak Surf, Snowboard Downhill, Echo Bloom and Nova Bounce (game-festival.js), classic riding HUD. |
| E23 | Sport: Activity |  | In review | PR 28: My activity step counter inside Fleecefall (activity.js, steps.js), same on-device total as the classic game; step bonuses count in Wild Flock. |
| E24 | Sky: free flight |  | Done | PR 21: free flight gates as a Ring Rally practice event with a best lap. |
| E25 | Story: Wild Flock and Flock Duel |  | Done | PR 21: Wild Flock trails (four, three battles each, catches join the flock) and Flock Duel against a computer rival (game-wild.js). Trail balance checked in fleecefall-play.test.mjs. |
| E26 | Story: Macaron Run |  | Done | PR 21: Macaron Run inside Fleecefall (game-hop.js) as a Comet Capers bonus run, classic ladder and GO / WAIT cue. |
| F1 | Wool economy model |  | Started | Draft tables in src/save/economy.js, PR 9 |
| F2 | Rescale prices and rewards |  | In review | PR 9 tables; PR 25 prices rocket parts, outfits and gear in Wool (src/save/catalog.js, docs/save/shop.md). |
| F3 | Island shop |  | In review | PR 11 |
| F4 | Rocket and car upgrades |  | In review | PR 25: rocket parts in Wool, car parts and vehicles bought in the island shop; the classic garage spends island Wool, not credits (tests/shop.test.mjs, speed.py). |
| F5 | Daily and weekly goals |  | In review | Server PR 13, client PR 19 |
| F6 | Seasonal cups |  | In review | Server PR 13, client PR 19 |
| F7 | Economy playtest |  | Started | PR 25: simulated economy playtest (tools/economy-sim.mjs, docs/save/economy-sim.md) with proposals; a human playtest is still needed. |
| F8 | Pilot XP and skills |  | Started | PR 25: pilot XP and levels carry over and grow with Fleecefall medals; skills come with the rebuilt games. |
| F9 | Gear and items |  | In review | PR 25: sixteen gear items and outfits with catalogue IDs and Wool prices, sold by the ledger, shown on the pilot. |
| F10 | Store and forge |  | In review | PR 25: gear store and forge (craft and ranks 2 to 3 for Wool). |
| F11 | Companion |  | Not started |  |
| F12 | Garage extras | T26 | Not started |  |
| G1 | Friend codes and list |  | Started | Server side merged, PR 10 |
| G2 | Island visits |  | In review | Server PR 13, client PR 19 |
| G3 | Ghost replays | T24 | Not started |  |
| G4 | Friend leaderboards |  | Started | Server side merged, PR 10 |
| G5 | Online snooker |  | In review | PR 12 |
| G6 | Live heats | T09, T10 | In review | Server PR 13 (merged); client in PR 33: src/live-heats.js, fleecefall/src/live-heat.js; tests/live-heats.test.mjs, tests/live_together.py |
| G7 | Larger rooms | T11 | In review | PR 13 |
| G8 | Safety tools | T35 | Started | Server side, PR 10, PR 13 |
| G9 | Common chat |  | Started | Server side, PR 13 |
| G10 | Invited rooms |  | Started | Server side, PR 13 |
| G11 | Loomworks coworking |  | In review | Server PR 13, rooms PR 19 (merged); voice and view-only screen sharing in PR 33 with TURN credentials from the Worker (docs/server/voice.md; live-flock/turn.test.mjs, tests/live_together.py) |
| G12 | Play together in every activity | T12 | Started | Modes written in the design doc |
| H1 | WallSheep district |  | In review | PR 11: opt-in WallSheep district (wallsheep.js); tests/fleecefall.py §12 |
| H2 | Lazy-load token code |  | In review | PR 11: market.js loaded by import() only; tests/fleecefall.test.mjs "H2: market code is not part of the game's start-up" |
| H3 | Payment wallet and rules |  | Needs Fred | Draft caps in PR 10 |
| H4 | Legal check |  | Needs Fred |  |
| H5 | Buy Wool desk |  | Started | Server side merged and switched off, PR 10 |
| H6 | Payment security review | T04 | Started | Cases tested in PR 10 |
| H7 | Payment receipts |  | Started | Server side merged, PR 10 |
| H8 | Exchange scope | T02, T03 | Needs Fred |  |
| I1 | Universe concept |  | Started | First concept map in the journey tab |
| I2 | Blender pipeline |  | Started | Scripted export, naming rules and the quantize step, tested in the game: PR 14; template and low-detail versions next |
| I3 | Style test |  | Started | Sheep, rocket and launch pad in the game in PR 14; the island ground is next; look to be agreed |
| I4 | Style guide from the test |  | Not started |  |
| I5 | Sheep character system |  | In review | Twenty-one sheep from one builder, all twenty pilots in the game: PR 14 |
| I6 | Sheep animation set |  | Not started |  |
| I7 | Home island kit |  | Started | The launch pad in PR 14 |
| I8 | Rocket kit |  | Started | The rocket in PR 14, one piece for now; swappable parts next |
| I9 | Speed island and vehicles |  | Not started |  |
| I10 | Sport island |  | Not started |  |
| I11 | Sky island |  | Not started |  |
| I12 | Story island |  | Not started |  |
| I13 | Moonpool lounge |  | Not started |  |
| I14 | WallSheep island |  | Not started |  |
| I15 | The Loom and sky |  | Not started |  |
| I16 | Opening cinematic |  | Not started |  |
| I17 | Model sign-off |  | Not started |  |
| I18 | Effects and materials |  | Not started |  |
| I19 | Music |  | Not started |  |
| I20 | Sound effects | T37 | Not started |  |
| I21 | Name and logo |  | Not started |  |
| I22 | The remaining pilots |  | In review | BeetjiceeSheep and the twelve Wild Flock sheep in PR 14 |
| J1 | New HUD and menus |  | Started | PR 11 |
| J2 | Phone controls |  | Started | PR 11: touch controls and touch building |
| J3 | Gamepad support |  | Started | PR 11: gamepad play and menus in Fleecefall |
| J4 | Key remapping |  | In review | PR 11 |
| J5 | Accessibility pass | T34 | In review | PR 23: checklist run on every screen and its failures fixed (docs/handoff/accessibility.md) |
| J6 | Non-audio cues | T31 | In review | PR 11: cues table in audio.js (test-enforced) and sound captions (fleecefall.py §12) |
| J7 | Separate text from code | T38 | In review | PR 11 |
| J8 | European Portuguese |  | In review | PR 11 |
| J9 | Help and settings |  | In review | PR 11 |
| J10 | Photo mode |  | In review | PR 23: photo mode with filters, frames, lenses, PNG save and share (fleecefall.py §14) |
| K1 | Performance budget |  | Started | PR 11: proposed budget in docs/fleecefall/README.md; needs Fred to agree |
| K2 | Faster first load | T33 | In review | PR 11: measured 2.95 s → 2.47 s (Slow 4G), 5.44 s → 4.50 s (Fast 3G), 0.2 s repeat |
| K3 | Low-detail models |  | Not started |  |
| K4 | Real-device testing | T01 | Not started |  |
| K5 | Offline and poor network |  | In review | PR 9 sync queue; PR 11 offline copy (sw.js), network chip, offline reload in fleecefall.py §12 |
| K6 | Opt-in diagnostics | T39 | In review | PR 11: diagnostics.js; scrubbing tested in fleecefall.test.mjs |
| L1 | Full regression suite |  | Started | CI runs the Node, server and browser suites |
| L2 | Security review |  | In review | PR 23: docs/handoff/security-review.md; S2–S5 fixed (sign-in flood limit, CSP, number coercion, referrer); S1 endpoint moves with the server deployment (A3/A4) |
| L3 | Privacy policy and terms |  | Needs Fred | PR 23: docs/legal/ privacy policy and terms drafts from the code; need a lawyer's review and Fred's details |
| L4 | Age and consent rules |  | In review | Server PR 13, age question PR 19 |
| L5 | External playtests |  | Not started |  |
| L6 | Bug bash |  | Started | PR 23: tests/fleecefall-bugbash.py and docs/handoff/bug-bash.md; 3 bugs found and fixed; repeat before M2 with people (L5) |
| L7 | Content-complete review |  | Not started |  |
| L8 | Feature parity sign-off | R01, R40 | Not started |  |
| M1 | Closed beta |  | Not started |  |
| M2 | Launch checklist |  | Not started |  |
| M3 | Store and site pages |  | Not started |  |
| M4 | Launch |  | Not started |  |
| M5 | Watch the first week |  | Not started |  |
| M6 | First content update |  | Not started |  |
