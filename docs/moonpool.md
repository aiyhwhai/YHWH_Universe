# Moonpool Club: snooker and 8-ball

Build list E15 to E18 (snooker), the house 8-ball table and G5 (online snooker). This page records how the club works and the defaults chosen while building it, so they can be changed in one place.

## Getting there

| Link | Opens |
|---|---|
| `?pool` | The Moonpool Club hub on the pool island: Snooker and 8-ball |
| `?pool=CODE` | The 8-ball house table with that code (an invitation) |
| `?snooker` | The snooker menu |
| `?snooker=CODE` | An online snooker table, seated if a seat is free, watching if not |

On the island, the action button reads **Moonpool Club · Snooker & 8-ball** and opens the hub. The Games menu has one entry for each game. The Miniclip link, its marquee and its test are gone. The 8-ball game is our own house table, with practice against Party Sheep, **Join table**, **Invite friend** and spectators, and its turns held by Live Flock (`/v1/pool`) exactly as before.

## Snooker

### Code

| File | Job |
|---|---|
| `src/snooker.js` | The rules engine (merged earlier): fouls, free ball, miss, re-spotted black, nominations |
| `src/snooker-table.js` | Table physics in millimetres: full-size 12 ft table, sliding and rolling friction, top, screw and side spin, cushions with angled jaws, pockets. Deterministic |
| `src/snooker-stroke.js` | One stroke from cue to scoreboard: physics, then rules. Checks the cue ball is in the D and the nomination is legal |
| `src/snooker-ai.js` | The three computer opponents |
| `src/snooker-challenges.js` | Practice routines, trick shots and medal tiers |
| `src/snooker-scene.js` | The Three.js hall, table, balls, cue, guide lines and cameras |
| `src/snooker-view.js`, `src/snooker.css` | The game screen: menus, scoreboard, aiming, spin pad, power, cards |
| `src/snooker-online.js` | The client for `/v1/snooker` |
| `src/snooker-sound.js` | Synthesised clicks and chimes; no audio files |
| `src/moonpool-rewards.js` | Wool and medals in the save |
| `live-flock/worker/snooker-room.js` | The server table for online frames |

`snooker.js`, `snooker-table.js` and `snooker-stroke.js` are shared with the worker. The copies in `live-flock/worker/` must match the game's, apart from the `?v=` cache tags on imports; `tests/snooker-play.test.mjs` checks this, as `tests/billiards-parity.test.mjs` does for 8-ball. After editing one, copy it with:

```sh
cp src/snooker.js src/snooker-table.js live-flock/worker/
sed -E 's/(\.js)\?v=[0-9a-f]+"/\1"/g' src/snooker-stroke.js > live-flock/worker/snooker-stroke.js
```

### Table

| Setting | Default |
|---|---|
| Playing area | 3569 × 1778 mm, balls 52.5 mm |
| Pocket mouths | Corners 72 mm from the cushion nose to the jaw, middles 56 mm either side of the centre line. A ball that is a little off line rattles in the jaws |
| Top speed | 6 m/s at full power |
| Friction | Sliding 0.18, rolling 0.016, spin on the spot 0.012 |
| Cushions | Restitution 0.8. Side spin pushes the ball along the cushion (grip 0.21) |
| Cue tip | Up to half a radius off centre. Top, screw and side may be combined inside the circle |

### Aiming and controls

- **Player view** sits behind the cue ball. Drag sideways to turn; tap a ball to aim straight at it.
- **Overhead view** (V) shows the whole table. Drag or tap to aim at a point.
- **◀ ▶** or the arrow keys fine-tune the angle; hold Shift for finer steps. Up and down change the power. Space shoots.
- **Power** slider and the **cue ball pad** for spin (low for screw, high for top, left or right for side).
- **Cue ball in hand:** drag it anywhere in the D (mouse or touch).
- **Guide:** full (ghost ball, object ball path and cue ball path), short or off (G). Online frames use the short guide at most, so a long guide is not an advantage between friends.
- **Undo** in practice and trick shots, **Re-rack** in practice, **Concede** against the computer and online.
- Sound on or off is remembered on the device.
- Layouts for desktop, landscape phones and portrait phones, where the cue bar runs along the bottom.

### Computer opponents

| Name | Level | Plays |
|---|---|---|
| Bonbon | Easy | Pots the easy ones and forgets about the next ball |
| Kip | Club | Plays for position and rolls up safe when nothing is on |
| Supernova | Pro | Builds breaks, plays safe off cushions and lays snookers |

Each level is the same search with different aim error, number of candidate strokes, safety skill and nerve. In repeated frames in Node, Supernova pots 85 to 90% of its attempts and makes breaks of 40 and more, Kip pots about three in four and Bonbon about one in three. The computer answers fouls itself (play on, put the player back in, or have the balls replaced after a miss). After a re-spotted black, lots are drawn for who plays first.

### Practice and trick shots

| Routine | Medal tiers (bronze, silver, gold) |
|---|---|
| Free table | No medal. Full rack, no opponent, Undo and Re-rack |
| The line-up | Break of 20, 50, 100 |
| Colours clearance | 9, 18, 27 (all six colours is 27) |

Nine trick shots, each judged by the rules engine plus its own condition: Moon landing, Middle cut, Screw back, Double the blue, The plant, Two in one, Escape artist, Lay a snooker and Around the world. Gold on the first attempt, silver on the second, bronze on the third. Every trick has a solution checked in the tests.

### Medals and Wool

Medals are stored in the Fleecefall save (v2) under `snooker/<level>`, `snooker-practice/<routine>` and `trick-shots/<trick>`, using the catalogue games `snooker`, `snooker-practice` and `trick-shots`. A medal only goes up.

| Reward | Wool |
|---|---|
| Bronze, silver, gold reached for the first time | 5, 10, 20 (so 35 for going straight to gold) |
| Frame won against Bonbon, Kip, Supernova | 4, 8, 15, every win |
| Frame medal against the computer | Bronze for a win, silver with a break of 20, gold with a break of 50 |

All of this is **local** Wool and medals (`wool.local`, `verified: false`), following [the trust rules](save/trust-rules.md): guest rewards stay on the device and enter no board. When B5 lands, these calls are the place to send a Recorded claim. Online frames pay nothing.

## Online snooker (G5)

`POST /v1/snooker` on Live Flock runs the frame, as `/v1/pool` does for 8-ball.

| Op | Does |
|---|---|
| `read` | Table, seats, revision, last replay |
| `join` / `leave` | Take or give up a seat (two seats, Mint and Rose). A seat key lives in `sessionStorage.snookerSeat` and is never sent in a link |
| `strike` | The player whose turn it is sends angle, power, spin, cue ball spot and nomination with the revision they saw. The server plays the stroke with the shared code and stores the result and a replay |
| `decide` | Foul choices (play on, put back, replace), who plays first after a re-spotted black, concede |
| `again` | Rematch when both agree; the breaker alternates |

Defaults: two minutes for a turn, a seat is freed after 55 seconds without a heartbeat, a stale revision is refused, and leaving resets the frame. Everyone else with the link watches; spectators and the other player replay each stroke from the same input, so every screen ends on the same table. The table lives in `snooker_tables` (migration `0008_snooker.sql`). The worker is not deployed by this change.

## Placeholder art

The hall, table and cue are built in code and named with stable names: `SnookerTable`, `SnookerCloth`, `SnookerCushion`, `SnookerFrame`, `SnookerPocket`, `SnookerLeg`, `SnookerLamp`, `SnookerCue`, `SnookerBall`, `MoonpoolLounge`. When the atelier has a Blender piece with one of these names, the scene uses it instead of the placeholder, so the final art drops in without code changes.

## Tests

- `node --test tests/snooker-play.test.mjs`: physics, spin, pockets, aiming guide, rules glue, shared-code parity, computer levels, trick solutions and rewards.
- `node --test live-flock/snooker.test.mjs`: seats, spectators, authoritative strokes, stale revisions, fouls, rematches.
- `python tests/snooker.py http://localhost:8021/`: a real browser plays a break against Bonbon, makes a trick shot for gold, opens practice and plays an online break between a laptop, a phone and a spectator. It starts `node live-flock/scripts/dev-server.mjs` (an in-memory worker) and routes the game's Live Flock calls to it. Runs in the browser CI.
- `python tests/moonpool.py http://localhost:8021/`: the hub and the 8-ball table (manual: its match part uses the live service).
