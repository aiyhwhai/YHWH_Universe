# Lowfold: the city at ground level

Fred's ask (16 December 2026): below the sky world of floating islands, at
ground level, every universe has a city where play becomes open-world free
roam, mixed with what the game already has. The sky keeps its islands; the
open world exists only on the ground.

This is an original city with open-world genre mechanics (free roam on foot
and by car, a living street, missions started from markers, side activities,
collectables, a "fuss" meter with a playful patrol). It copies no existing
game's map, districts, characters, story, missions, names, interface or art.

## Tone and rules

- A playful sheep game for every age the game already allows. Nothing hurts
  anyone: pedestrians hop out of the way, cars bump and bounce, the patrol
  "herds" you rather than arresting you. No weapons, no theft, no crime
  missions. You drive your own garage car or a free *Hop car* from a rank;
  you never take another driver's car.
- Single player. No chat, no other players, so the age rules (16+ for social
  features, 18+ for buying Wool) are not touched. Nothing can be traded.
- Results pay Wool only through the common game frame (`play.js`,
  `finishRun`), so signed-in players are paid by the server ledger as
  `finish` claims, guests on the device, with the same ceilings as every
  other game. Free roam is practice and pays nothing.

## How the player gets there

1. The star map gains a stop below the ring of islands: **Lowfold · ground
   level**. Flying there lands on the **Skyport**, a small sky dock with the
   **Groundlift**, a beam of light down through the clouds, and a kiosk with
   the city's card (events, medals, choices).
2. Stepping into the Groundlift drops the sheep through the clouds into the
   **Launch Yard**, the city's landing quarter. Play is now open-world.
3. In the city, the Groundlift pad sends the sheep back up to the Skyport
   (**Leave** in the pause menu does the same). The floating islands are
   visible high above the city the whole time.

## The city

A grid of 6 × 6 blocks (54 m a block including the road), about 330 m
across, with a ring road and the harbour water along the south edge.

| Quarter | Where | Character |
|---|---|---|
| Launch Yard | north-east | Groundlift pad, rocket gantry, hangars, your car's bay |
| Ridge Park | north-west | Open park with ramps, half-pipes and the stunt bowl |
| Old Fold | centre | Low brick streets, the market square and the post depot |
| Neon Row | east | Tall towers, shop signs from the island shop, arcade lights |
| Harbour | south | Warehouses, cranes, piers, the race start line |

What lives there: traffic on two lanes of every road that turns at
crossings and queues behind slower cars; sheep pedestrians on the pavements
(the starter pilots) who hop aside when a car comes close; the Sheepdog
Patrol; ten Golden Bells hidden on roofs and in corners (kept in the save's
progress, shown in the city card).

## Controls

| On foot | Car |
|---|---|
| WASD / stick walk, Shift run | W/S or stick gas and brake, A/D steer |
| Space jump, hold in the air for the jetpack | Space handbrake drift, Shift boost |
| E use (mission markers, cars, Groundlift) | E get out, H horn |
| V call your own car | V call your car back to you |

The minimap (bottom left) shows roads, the player, markers, the next target
and the patrol. Touch gets the stick and buttons for Jump/Gas, Use, Boost and
Horn; a gamepad uses A, X, B and RT like the other games.

## Fuss and the Sheepdog Patrol (free roam)

Bumping cars, driving on pavements and through the park raise **fuss**
(three paw marks). At one paw a patrol car comes to look; if it touches you
while you have fuss, you are **herded**: a friendly woof, fuss clears and the
car is parked. Keep out of the patrol's sight for eight seconds and fuss
fades a paw at a time. It costs nothing; it is a chase for fun.

## Events (medal ids `lowfold/<event>`)

| Event | Group | What you do | Medals |
|---|---|---|---|
| `roam` Free roam | Streets | Explore, find Golden Bells, start missions from markers | Practice, no Wool |
| `wool-express` | Jobs | Drive five parcels from the post depot to doors across the city | All five for bronze; silver and gold by time |
| `lamb-roundup` | Jobs | Six lambs escaped into Ridge Park; catch them on foot | Four for bronze, six for silver, six fast for gold |
| `harbour-sprint` | Street | Race three rivals round the harbour and Neon Row, two laps | Third, second, first |
| `ridge-stunts` | Street | 75 seconds in the stunt park: air, spins and clean landings | Points |

Later slices: `flock-taxi` (drive passengers to places), `rooftop-dash` (on
foot by jetpack across roofs), the patrol's own chase event, and passport
stamps for the Golden Bells.

## Saves, ids and server

- `lowfold` is a new game id in `src/save/catalog.js` (append-only, its own
  `ground` list, not a sixth district, so district ranks, cups and the
  "all five districts" goal are unchanged). Events and medals follow the
  usual `game/event` key, so the server ledger pays them with the short-game
  payouts and ceilings it already has.
- Free-roam progress (bells found) lives in `save.progress.lowfold`, which
  syncs with the cloud backup like other games' progress.
- The same city, ids and save in all four universes. A universe changes the
  art (every material goes through the universe's restyler, like the rest of
  the game) and its own flavour: palette, sky at ground level, a signature
  landmark and a **kit**: how it roofs its houses and what its trees, street
  lamps and cars look like.

| Universe | Ground-level flavour |
|---|---|
| The RocketSheep | Candy-neon evening, rocket gantry over the Launch Yard |
| CartoonSheep | Bright noon, a smiling water tower, chunky pastel blocks |
| Hand of YHWH | Warm paper daylight, an ink-drawn bell tower in Old Fold |
| The Real Sheep | Overcast morning, brick and stone, a wool-mill chimney and clock |

| Universe | Roofs | Trees | Street lamps | Cars |
|---|---|---|---|---|
| The RocketSheep | Flat, with roof boxes and beacon aerials on the towers | Round crowns | Masts with a light box | Glide cars with an under-glow |
| CartoonSheep | Rounded loaves (vaults) in candy colours | Three-puff clouds | Pink posts with a globe | Bubble cars with a glass dome |
| Hand of YHWH | Hipped terracotta tiles | Tall cypresses | Wooden posts with a paper lantern | Open wagons under a wooden canopy |
| The Real Sheep | Slate gables with brick chimneys | Broad oaks | Iron posts with a lantern | Pickups carrying a bale of wool |

![The same street in Old Fold in the four universes: flat roofs and round trees, candy vaults and puff trees, hipped tiles and cypresses, slate gables with chimneys and oaks](style/lowfold-kits-streets.jpg)

![The Hop car in the four universes: a glide car, a bubble car, a canopy wagon and a pickup with a bale of wool](style/lowfold-kits-cars.jpg)

The kit changes what the city looks like, never what it is. Streets, lots,
doors, markers, tree and lamp positions, car sizes and handling are the
same everywhere, so a medal means the same in every universe. Roofs are the
one part with a shape of its own: a roof is solid (`roofAt` in
`lowfold-data.js` is the height the physics and the mesh share), a sheep
with a jetpack can land on it and walk up to the ridge, and a roof bell
hangs a metre over whatever roof its house has in that universe. Towers,
hangars and the depot are flat everywhere.

## Code

- `fleecefall/src/lowfold-data.js`: pure layout, lanes, markers, events'
  rules and grading, roof shapes, universe flavours and kits (tested in Node).
- `fleecefall/src/game-lowfold.js`: the game module on the common frame:
  city meshes, the sheep on foot, cars, traffic, pedestrians, patrol,
  missions, minimap and camera.
- `fleecefall/src/lowfold-port.js`: the Skyport sky dock.
- `play.js` gains `api.play(event, opts)` (start another event of the same
  game, used by mission markers) and a result's `resume` button (*Back to
  the streets*).
