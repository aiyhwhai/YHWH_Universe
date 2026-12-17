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
  "herds" you rather than arresting you. No weapons, no theft, nothing taken
  from anyone. You drive your own garage car or a free *Hop car* from a rank;
  you never take another driver's car.
- The city's story, **The Wool Run**, is a parody of smuggling sagas in which
  the product is wool (see below). It borrows the genre's manner and none of
  its content: no drugs, drink or smoke and nothing that stands for taking
  them, no weapons, nobody hurt. What the player does in a job stays what it
  was: deliver parcels, catch lambs, race and do stunts.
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

## Your own things

The city is played with what the player already has. Nothing here is new to
buy and nothing is taken away: a player with none of it drives the stock car
and runs on bare hooves, as before.

- **Your car is the car you built.** The car that V calls, and the car a job
  puts you in, is the save's garage car: its paint and accent, its nine look
  rows (finish, graphics, aero, wing, wheels, ride height, under-glow, glass
  and lamps) drawn on whatever kind of car the universe drives, and its
  handling. Handling is in the proportions the garage's own sums (`handling`
  in `src/paddock.js`) give its six parts and its tuning: top speed,
  acceleration, grip, brakes, the boost tank, how fast the tank refills, the
  boost's surge and the drift's slide. In town a car reaches half its track
  top speed. A Hop car is the stock car, the same for everyone.
- **Two garage records, one car** (`ownBuild`). Paint, look and tuning come
  from the classic workshop on this device where it has the car, otherwise
  from the save. The parts are always the save's, the one record the Wool
  ledger writes.
- **Worn gear works on the ground**, per rank (1 to 3):

  | Gear | On the ground, per rank |
  |---|---|
  | Comet runners | Run 5% faster |
  | Stardust skates | A 6% stronger jump, run 2.5% faster |
  | Jump springs | A 9% stronger jump |
  | Nova regulator | Jetpack tank 10% larger, the car's boost tank 8% larger |
  | Orbit suit | Run 2% faster, jetpack tank 6% and boost tank 4% larger |
  | Cloud armour | Fuss builds 10% more slowly |
  | Halo shield | Fuss builds 12% more slowly |
  | Petal bells | The guide points at an unfound Golden Bell within 30 m |
  | Storm fins | Boost and jetpack come back 12% sooner |

  Fuss never builds at less than a quarter of its usual rate. Rackets and
  boards do nothing here yet: the city has no court, slope or wave. The pause
  card's help lists the worn gear that does something.
- **Your rocket's trail** colours the two boost flames at the tail of your
  own car.

![The pilot's own garage car, boosting with its rocket trail's flames, in the four universes](style/lowfold-own.jpg)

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

## The Wool Run (the city's story)

Fred's ask (16 December 2026): the story of the ground-level world is about
sheep running a wool business, told the way stories about traffickers are
told, but with wool, and its villain is Sheep Devil.

**The premise.** Lowfold spins the wool that keeps the islands warm, and one
ram owns all of it. Sheep Devil's **Brimstone Mill** holds the only wool
licence in the city and sells the *Brimstone Blend*: itchy, scratchy and
half polyester. Real fleece is spun in the back room of a launderette, **the
Bobbin**, packed in parcels marked SOCKS and carried across town by runners
who drive fast and knock twice. The player is the Bobbin's new runner.

**The joke and its limits.** Everything is played as a smuggling saga, and
everything in it is wool:

| In the genre | In Lowfold |
|---|---|
| The product | Soft, real fleece; the licensed one is the itchy Brimstone Blend |
| The boss of the city | Sheep Devil, who holds the only wool licence |
| The front | The Bobbin, a launderette with spinning wheels in the back room |
| A drop | A parcel marked SOCKS and two knocks at a door |
| The heavies | Red Brimstone vans with horns on the roof, which only drive about |
| The law | Inspector Collie of the Sheepdog Patrol, who is curious and never rough |
| "Nobody leaves the trade" | "The pay is too good and the jumpers are too warm" |

It is a parody of a genre and of no work in particular: no name, line,
character or scene from any film, series or game, no real place or people,
and no accents. The limits on its words are tested: a Node test reads every
line of the story and of the jobs against a list of words it may not use
(drugs, drink, smoke, weapons, harm) and checks that what is run is wool, by
name. Nobody wants wool the way the genre's customers want its product:
fleece is simply nicer than polyester.

**Who is in it.**

| Who | In the story | Figure in the city |
|---|---|---|
| Flint | Runs the routes; gives Wool Express at the post depot | Pilot `flint` |
| Urze | Spins the fleece; stands at the Bobbin's door | Pilot `urze` |
| Fernwick | Keeps Ridge Park; gives Lamb Roundup at the lamb pen | Pilot `fernwick` |
| Captain Brine | Lands the bales; gives Harbour Sprint at the start line | Pilot `brine` |
| Skippa | Runs the stunt bowl; gives Ridge Stunts | Pilot `skippa` |
| Inspector Collie | Leads the Sheepdog Patrol | Named in the chapters; the patrol cars are the Inspector's |
| Sheep Devil | Owns Brimstone Mill | His own figure: crimson wool, hooked black horns, yellow eyes, a goatee, a cape and an arrow tail |

Sheep Devil joins the character list as pilot 101 in a later slice, with a
model and a portrait in every universe. Until then the city draws its own
figure for him (`devilMesh`), because every pilot on the list must have its
art in all the art universes (`tests/fleecefall-universes.test.mjs`).

**Chapters.** Like the island story, The Wool Run is told in chapters that
open by playing, never by buying.

| # | Chapter | Opens with |
|---|---|---|
| 1 | Knock twice | Always open: the premise |
| 2 | The first run | Any medal in Wool Express |
| 3 | Friends in Ridge Park | Any medal in Lamb Roundup |
| 4 | The quay route | Any medal in Harbour Sprint |
| 5 | A grand distraction | Any medal in Ridge Stunts |

The story has no save field. Its state is worked out from the Lowfold medals
in the save (`state(save)`), so it follows a save to another device, is the
same story in every universe, and a save that already holds Lowfold medals
has their chapters open at once.

**Where the player meets it.**

- *The city's card* (at the Skyport kiosk and wherever the card opens) shows
  the story under the blurb: how many chapters are open, how to open the
  next one, and **Read the story**. That panel tells the open chapters in
  full and shows each closed one's goal with a button that starts its job.
- *In free roam* each job's giver stands by the job's marker and turns to
  the player (on a phone only the next job's giver, to keep the city light),
  Urze stands at the Bobbin, and Sheep Devil stands in front of Brimstone
  Mill with a line for any runner who walks up to him. Two red Brimstone
  vans drive in the traffic. The guide arrow leads to the story's next job,
  the minimap marks the mill, and a newcomer is hailed by Flint.
- *In a job* the giver briefs the run over the radio as it starts, and one
  line cuts in part-way: Sheep Devil at the third door of Wool Express and
  on the second lap of the Harbour Sprint, Flint in the other two.
- *On the results* the giver says what they make of the run (one line with a
  medal, another without), and a first medal tells the chapter it opened.

**Places.** Brimstone Mill is the red warehouse in the south-east corner of
the Harbour, with a 30 m banded chimney that glows and smokes, horns on its
roof and its sign. The Bobbin is a house in Old Fold, one block north of the
post depot, with four round washer windows, a gold awning and a hanging
bobbin. Both stand on the same lots in every universe (tested) and are
restyled like the rest of the city.

![Sheep Devil in front of Brimstone Mill in the four universes](style/lowfold-story-devil.jpg)

![Brimstone Mill from a roof in Neon Row in the four universes: the red mill, its horns, its sign and its smoking chimney](style/lowfold-story-mill.jpg)

![The Wool Run on the city's card, in the story panel, in a job's briefing on the radio and on the results](style/lowfold-story.jpg)

Later slices: three more jobs with their chapters (Harbour Drop, Loft Run
and the showdown, Devil's Due), and Sheep Devil on the character list.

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
  rules and grading, roof shapes, universe flavours and kits, the player's
  own car and gear (`carSpec`, `carLook`, `ownBuild`, `driveStep`, `perks`)
  and the story's places (tested in Node).
- `fleecefall/src/lowfold-story.js`: The Wool Run: the cast, each job's
  radio lines, the chapters and the state worked out from medals (pure data,
  tested in Node).
- `fleecefall/src/game-lowfold.js`: the game module on the common frame:
  city meshes, the sheep on foot, cars, traffic, pedestrians, patrol,
  missions, the story's people and houses, minimap and camera.
- `fleecefall/src/lowfold-port.js`: the Skyport sky dock.
- `play.js` gains `api.play(event, opts)` (start another event of the same
  game, used by mission markers), a result's `resume` button (*Back to the
  streets*), and a game's own story: `tales` names the story module of a
  game, the card shows it and opens **Read the story**, the results tell the
  chapters a run opened, and a result's `quote` is one line somebody says
  about the run.
