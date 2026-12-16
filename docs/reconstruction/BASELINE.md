# RocketSheep reconstruction · baseline record

Recorded 16 December 2026 on branch `claude/project-thread-df9lip`. Read-only analysis plus local test runs. Nothing on `main`, Pages or the live worker was changed.

## 1 · Release identity

| Item | Value |
|---|---|
| Repository | aiyhwhai/HWYH |
| main HEAD | `0b486de9c49ec8797d013633f9988e600a8d0382` |
| Brief baseline | `0b486de9c49ec8797d013633f9988e600a8d0382` (identical, no later work to reconcile) |
| Previous release | `df27ca5`, protected as `rollback/before-speed-df27ca5` |
| Public origin | https://aiyhwhai.github.io/HWYH/ |
| CI on HEAD | Verify RocketSheep Pages: success. pages build and deployment: success |
| Open PRs / issues | none |

## 2 · Capability matrix

| Service | Observed tool | Scope | Access | Target | Evidence | Fallback |
|---|---|---|---|---|---|---|
| GitHub | `gh api` REST, git over HTTPS | aiyhwhai/HWYH only | Read; write to `claude/project-thread-df9lip` only | Client repo | clone, fetch, CI run listing | none needed |
| Terminal | bash in a cloud container | Ephemeral disk | Read/write | Disposable checkout | this run | none needed |
| Browser testing | Playwright 1.x + Chromium at `/opt/pw-browsers/chromium-1243` | Headless, SwiftShader WebGL | Run | localhost:8021 | four suites passed (section 3) | none needed |
| Blender | Not installed. No Blender MCP bridge | n/a | n/a | art/*.py | `which blender` empty | `bpy==4.3.0` wheel from PyPI under Python 3.11 matches the Blender 4.3.2 used by the art scripts |
| Project file store | `/mnt/project-files/` | Shared across threads | Read/write | Handoff files | empty at time of check | Upload kit there |
| Production kit | RocketSheep-Studio.blend, eight source scenes, contact sheets, Handbook, CSV registers | not available | none | art review | not in repo or project files | Rebuild scenes from `art/build.py`, `art/master.py` (master needs capture of runtime) |
| Live Flock worker | Source and six SQL migrations | separate project | none | multiplayer, accounts, pool, screen, exchange host | PROJECT.md §07 | Test against production origin with guest sessions only. No worker changes possible |
| Hosting | GitHub Pages via main | deploys on push to main | not used | production | workflow | Deliver branch and PR; never push main |
| Market data | api.dexscreener.com | blocked by this sandbox's network policy | none | WallSheep | proxy 403 | Fixture data clearly labelled; live checks must run elsewhere |
| Wallets / trading | Phantom, Jupiter | out of scope | none | WallSheep, Cloudspire | brief §3 | Never sign, submit or simulate success |

## 3 · Baseline test evidence (local, headless Chromium, SwiftShader)

| Check | Command | Result |
|---|---|---|
| Unit and integration | `npm test` (Node 22.23) | 241 / 241 pass |
| Blender packs and interiors | `tests/atelier.py` | PASS ten core Blender packs, hero, plaza and interiors |
| Arcade entries | `tests/stargames.py` | exit 0 |
| Edge recovery | `tests/leap.py` | PASS fall, ignition, controlled flight |
| Garage and race | `tests/speed.py` | PASS workshop, paid upgrades, race, settlement, flight and reload |

Limits: emulated graphics only, no physical devices, no frame-rate measurement, DEX Screener unreachable from this sandbox, no live multiplayer run in this pass.

## 4 · Parity matrix

Imported from PROJECT.md §09. Columns after Status are new and get filled as each area is reconstructed.

| ID | Area | Requirement | Current status | Evidence | Open tasks | Gap | Proposed improvement | Acceptance test | Rollback impact |
|---|---|---|---|---|---|---|---|---|---|
| R01 | World | Keep the existing hub, interiors and side islands | Checked | atelier.py |  |  | | Open each interior, return and retain the save | |
| R02 | World | Add a reachable motor island with no port renumbering | Implemented | space.js and motor-view.js | T32 | Needs sign-off | | Star chart destination 27 and direct island link lead to the two platforms | |
| R03 | Progress | Preserve existing player inventory | Checked | motors.test.mjs |  |  | | A legacy save retains its balance and receives the two starters | |
| R04 | Garage | Browse six street and five orbit vehicles | Checked | motors.test.mjs |  |  | | All 11 IDs load the correct hull, window and class | |
| R05 | Garage | Purchase with shared candy credits | Checked | motors.test.mjs |  |  | | Spending rejects repeats and insufficient balances | |
| R06 | Garage | Keep independent equipped vehicles | Checked | speed.py and motors.test.mjs |  |  | | Buy in either class, switch, reload and see the same two IDs | |
| R07 | Garage | Allow live exterior edits | Implemented | motor-model.js | T26 | Needs sign-off | | Inspect paint, trim, glow, numbers, finishes and hardware before racing | |
| R08 | Garage | Offer six parts with three paid ranks | Checked | motors.test.mjs |  |  | | Next cost and stat are visible. A fourth purchase cannot debit credits. | |
| R09 | Garage | Offer six tuning controls and four presets | Checked | motors.test.mjs |  |  | | Every slider changes a computed parameter for each model | |
| R10 | Garage | Drive the selected build in races and space | Implemented | game.js and speed.py |  | Needs sign-off | | Use F with an equipped ship and return to pack flight on request | |
| R11 | Driving | Provide ten events across five districts | Checked | motors.test.mjs | T25 |  | | Complete all routes and both three-lap finals in simulation | |
| R12 | Driving | Separate Street and Orbit cup progression | Checked | motors.test.mjs |  |  | | Six stars unlock only the corresponding final | |
| R13 | Driving | Provide throttle, braking, drift, nitro, draft, pads and rivals | Implemented | velocity.js | T21, T22, T37 | Needs sign-off | | Launch and drift work with the starter. Collision impacts the run. | |
| R14 | Driving | Provide clear desktop and mobile controls | Implemented | motors.js and motors.css | T23 | Needs sign-off | | Reach pause, resume, cameras and workshop in both layouts | |
| R15 | Driving | Record personal bests and single settlements | Checked | speed.py | T24 |  | | One full race pays once and its record survives reload | |
| R16 | Driving | Allow multiplayer racing | Checked | speed-live.py | T10 |  | | Two guests see one another and move under a shared race seed | |
| R17 | Multiplayer | Cover every game with direct shared simulation | Partial | T09–T12 | T08, T09, T11, T12, T35 | Known gap | | Parallel challenges exist. Full shared physics and interaction are incomplete. | |
| R18 | WallSheep | Construct a dedicated exchange island and named towers | Implemented | frontier.js and bourse.py |  | Needs sign-off | | Four venue signs, central hall and desk actions are available | |
| R19 | WallSheep | Use the exact Solana token | Checked | motors.test.mjs |  |  | | Discard mismatched chains, addresses, duplicate pools and malformed data | |
| R20 | WallSheep | Show actual market data | Checked | exchange.py |  |  | | Render provider price, pool, liquidity, activity and local fetch time | |
| R21 | WallSheep | Show timeframe candles and activity fallback | Partial | T02 | T02 | Known gap | | Use valid candles or honest labelled trailing counts when unavailable | |
| R22 | WallSheep | Run an integrated swap form | Checked | exchange.py |  |  | | The user can open the isolated form with YHWH selected | |
| R23 | WallSheep | Provide native exchange parity across providers | Partial | T03–T05 | T03, T04, T05 | Known gap | | One embedded provider and three external routes. No native launch or pool creation. | |
| R24 | WallSheep | Keep player and trading identities separate | Implemented | exchange.js and worker/swap.js |  | Needs sign-off | | Opening the garage or earning credits never requests a transaction | |
| R25 | Traversal | Allow falling or jumping beyond supported land | Checked | leap.py and motion.js |  |  | | Drop, ignite once, finish a reverse turn, enter controllable flight | |
| R26 | Traversal | Respect reduced motion | Implemented | game.js | T34 | Needs sign-off | | The body spin and roll are suppressed when reduced motion is enabled | |
| R27 | Tennis | Improve stadium structure and spectators | Checked | exchange.py and Blender scene 02 |  |  | | Inspect the shaded stands, detailed seats, gallery, trusses and crowd movement | |
| R28 | Tennis | Improve field and match feedback | Implemented | stadium.js |  | Needs sign-off | | Surface changes appearance and score boards report current and longest rally | |
| R29 | Tennis | Preserve training, surfaces, skill shots and friendly play | Implemented | academy.js, tennis.js and friendly.js | T29 | Needs sign-off | | Tour, training and invitation paths still exist and use shared ball rules | |
| R30 | Surf | Score turns, cut-offs, flips and rolls | Checked | freestyle.test.mjs | T27 |  | | Bank cut-off, linked roundhouse, twisted flips and barrel roll in tests | |
| R31 | Snow | Support rail entries, switches, presses and exits | Checked | freestyle.test.mjs | T28 |  | | Score a 540, noseblunt, bluntslide and aerial exit | |
| R32 | Sports | Improve the full arcade loop | Implemented | app.js and stargames.py | T30, T31, T36 | Needs sign-off | | Twelve games launch from Games. First qualifying clear pays a stamp bonus. | |
| R33 | Art | Rebuild the packed assets in Blender | Checked | motors.test.mjs |  |  | | All 13 packs decode with valid triangle indices and finite positions | |
| R34 | Art | Deliver a working editable Blender project | Checked | master.py |  |  | | Reload the 13 scenes, verify packed image data and render six views | |
| R35 | Art | Review and improve every visual element individually | Partial | T13–T20 | T13, T14, T15, T16, T17, T18, T19, T20 | Known gap | | Each mesh, procedural prop and animation still needs per-camera art approval | |
| R36 | Reliability | Continue through failed model downloads | Checked | atelier.py | T33 |  | | Corrupt all ten startup packs and enter the playable fallback world | |
| R37 | Engineering | Keep recoverable releases | Implemented | Release procedure | T07, T40 | Needs sign-off | | Capture the base SHA, guard main, verify the resulting tree and keep a rollback reference | |
| R38 | Engineering | Supply the project context and work list | Implemented | PROJECT.md | T38 | Needs sign-off | | Provide an editable specification, requirement IDs, test evidence and sequenced tasks | |
| R39 | Devices | Check physical desktop and mobile environments | Partial | T01 | T01, T39 | Known gap | | Emulated Chromium passed. Hardware testing remains. | |
| R40 | Progress | Retain optional account backup | Partial | T06 | T06 | Known gap | | Versioned backup contract exists. Repeat a real cross-device garage restoration. | |

## 5 · Task register (imported)

| Task | Owner | Req. | Work | Status | Next action |
|---|---|---|---|---|---|
| T01 | QA | R39 | Run physical-device checks on iOS Safari, Android Chrome and desktop integrated graphics | Open | |
| T02 | Market | R21 | Verify all candle intervals against an actively trading pool and a quiet pool | Open | |
| T03 | Market | R23 | Define the intended exchange scope and supported-provider matrix | Open | |
| T04 | Security | R23 | Review the exchange integration before testing execution | Open | |
| T06 | Persistence | R40 | Validate cloud restore with a test account | Open | |
| T07 | Engineering | R37 | Add staged browser regression jobs for the critical path | Open | |
| T08 | Trust | R17 | Define which scores and rewards must be authoritative | Open | |
| T05 | Market | R23 | Add supported native provider journeys after T03 and T04 | Open | |
| T09 | Network | R17 | Create a versioned race service after T08 | Open | |
| T10 | Network | R16 | Stabilise live finishes and reconnects | Open | |
| T11 | Network | R17 | Test larger rooms and sync visible builds | Open | |
| T12 | Game design | R17 | Map shared rules to every mode | Open | |
| T13 | Art | R35 | Sign off the entire mesh inventory | Open | |
| T14 | Art | R35 | Review every procedural item absent from the mesh list | Open | |
| T15 | Art | R35 | Improve remaining vehicle close-ups | Open | |
| T16 | Art | R35 | Author higher-detail workshop interiors and hero vehicles | Open | |
| T17 | Art | R35 | Improve the audience and arena | Open | |
| T18 | Art | R35 | Review every movement transition | Open | |
| T19 | Art | R35 | Polish environmental effects and materials | Open | |
| T21 | Racing | R13 | Balance the two divisions with human playtests | Open | |
| T22 | Racing | R13 | Improve offline opponents | Open | |
| T23 | Racing | R14 | Add driving school and accessibility controls | Open | |
| T24 | Racing | R15 | Add recorded personal ghost replays | Open | |
| T27 | Sports | R30 | Make wave and tube lines easier to learn | Open | |
| T28 | Sports | R31 | Extend the rail park | Open | |
| T29 | Sports | R29 | Run tennis surface and opponent balance passes | Open | |
| T30 | Arcade | R32 | Check the passport economy end to end | Open | |
| T31 | Arcade | R32 | Improve short activities and festival readability | Open | |
| T32 | World | R02 | Audit map links and landings everywhere | Open | |
| T33 | Reliability | R36 | Strengthen slow and offline startup | Open | |
| T34 | Accessibility | R26 | Audit controller focus, readability and reduced motion | Open | |
| T35 | Community | R17 | Review room safety and privacy controls | Open | |
| T20 | Art tools | R35 | Make the master round-trip easier | Open | |
| T25 | Racing | R11 | Expand the island beyond the existing closed circuits | Open | |
| T26 | Racing | R07 | Add saved presets, decal placement and comparison | Open | |
| T36 | Story | R32 | Deepen the island story without mandatory trading | Open | |
| T37 | Audio | R13 | Give vehicles and sports distinct sound profiles | Open | |
| T38 | Localisation | R38 | Separate display strings from save IDs | Open | |
| T39 | Analytics | R39 | Make opt-in playtest evidence repeatable | Open | |
| T40 | Release | R37 | Rehearse release rollback and rescue of newer saves | Open | |

## 5b · Blender pipeline check

`bpy==4.3.0` (with `numpy<2`) installed in a Python 3.11 venv. `art/stardust.py` rebuilt `stardust.glb` in about 1 s in a scratch copy. The output has the same size (585,732 bytes) and differs in 204 bytes, most likely floating-point output from bpy 4.3.0 versus Blender 4.3.2. After rebuilding, the only failing unit test is the expected content-hash check, which `node tests/versions.test.mjs --write` refreshes. The committed asset was not changed.

## 5c · Full offline browser sweep

All 29 suites that need only a local server were run against `0b486de` in headless Chromium. 25 pass and now run in CI (`.github/workflows/browser.yml`). Four fail consistently on the baseline, both in parallel and alone:

| Suite | Failure | Likely cause | Next action |
|---|---|---|---|
| sky_cup.py | Expects 17 star-chart entries | Port list grew (motor club is destination 27) | Update assertion, then recheck guided flight |
| ascend.py | Dialog overflows horizontally at landscape size | Layout regression or stale check | Reproduce at the test viewport and fix the panel |
| music.py | Dialog overflow / view size check fails | Same family as ascend.py | Fix together with ascend.py |
| lines.py | Race prompt text never appears in 50 s | Prompt wording or flow changed | Compare with current prompt strings |

Suites that touch the live relay, accounts, Miniclip, YouTube or provider fixtures stay manual: accounts, chat, club_live, cloudspire, computer, exchange, heats, live, miniclip, moonpool, partners, planet, realm, speed-live, viva, volunteers.

## 6 · Safety boundaries for this work

- No pushes to `main`, no Pages deploys, no worker or database changes.
- No wallet connection, signing, swaps or token transfers, including in tests.
- No secrets, account backups or player records in files, screenshots or logs.
- Fixtures are labelled as fixtures and never reported as live checks.

## 7 · Next steps

1. Rebuild every remaining pack from `art/` to prove the pipeline reproduces the committed GLBs.
2. Capture desktop, phone portrait, phone landscape and reduced-motion screenshots for every destination.
3. Repair the four failing suites in 5c and add them to CI.
4. Begin the first redesign slice: hub, edge recovery, garage, one street race, one orbital race, settlement and return.

