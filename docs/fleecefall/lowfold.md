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
  them, no weapons, nobody hurt. What the player does in a job is what such
  a game has always done: deliver parcels, catch lambs, race, do stunts,
  fetch bales, carry yarn over the roofs and stay on a van's bumper until
  its paperwork blows out of the back.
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
across, with a ring road and the harbour water along the south edge. The
land ends at the shore, 175 m south of the centre, and the sea begins
there: the water lies a few centimetres lower than the road, so ground
under it would hide it.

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
progress, counted on the city card, and each a stamp in the Passport: see
*Golden Bells* below).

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

The patrol car finds its own way. It steers straight at the runner while
nothing stands between them, and when a building does it makes for the
corner that gives the shorter way round the block (`chaseAim` in
`lowfold-data.js`), so nobody shakes the Patrol off by parking behind a
house. Buildings that no car fits between count as one block to drive
round, and the gap between two houses is no way through. In Node a patrol
car is sent from four corners of the city to open ground every 18 m and to
the tight places (the lanes between the quay's sheds, the middle of the
market square, between the gantry's legs, hard against a block of houses)
and arrives every time.

To the Patrol a car is 4.3 m long and 2.2 m wide (`carGap`). A patrol car
has herded a runner in a car when it is within 0.4 m of that car, bumper or
flank, and it pulls up there instead of stopping a metre inside it
(`pullUp`). A runner's car that drives into a patrol car bounces off it the
same way and keeps half its speed. A runner on foot is herded from 3 m, as
before.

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
- **Your pilot is at the wheel.** The pilot the player flies drives the car
  and can be seen doing it: a car the player can drive (their own, or a Hop
  car) has clear glass under its roof in The RocketSheep, a glass dome in
  CartoonSheep, an open canopy in Hand of YHWH and a clear cab in The Real
  Sheep. Each kind of car has a bench height (`userData.bench` from
  `carMesh`), set so that head and shoulders show over the body. The cars of
  the traffic keep their tinted glass and a puff of wool for a driver. One
  other car has the clear cabin: Sheep Devil's own van in Devil's Due, where
  he is seen at the wheel, seated by the same rule as any pilot.
- **A pilot sits as its universe builds its pilots** (`seatFit` in
  `lowfold-data.js`). Each universe's kit says how its own pilot models are
  built (`kit.pilot`): round sheep on four legs, or upright, which only The
  Real Sheep's half-human pilots are. The box of a model cannot tell: Hand
  of YHWH's tallest round sheep are over twice as tall as wide, and The Real
  Sheep's stoutest half-human pilots only 1.6 times. The
  city measures the model it is given, once for the stand-in (a round sheep
  in every universe) and again when the universe's own model has loaded.
  - A round sheep rides at 0.62 of its size, or 0.58 beside a fare, with its
    feet on the bench. One too tall for the roof from there (a halo, a party
    hat, a crown) keeps its size and sits lower, its head just under the
    ceiling. The bench of the glide car suits the stand-in sheep, and the
    house's own models are taller: nearly all of them sit lower in it, by up
    to a third of a metre, the first pilot among them. Hand of YHWH's anime
    pilots stand about 1.1 to 1.6 m tall, and nearly all of them sit lower
    under the wagon's canopy too, by up to about 20 cm.
  - An upright pilot would be a doll at that size. It rides at full size
    (The Real Sheep's are about 0.4 to 0.7 m wide and 1.1 to 1.3 m tall),
    sunk 0.4 of its height into the seat so the car's side hides its legs.
    It is scaled down only if it is wider than half a metre, so two still fit
    side by side: about a quarter of them are, the widest to seven tenths.
  - No head meets the roof. Each kit's cabin (`cabs`: bench, the car's
    side, the ceiling, the roof's top) is data, and a Node test seats every
    pilot model of every universe in its universe's car, at the wheel and as
    a fare: head under the ceiling, the top two fifths of the pilot in view
    over the car's side, feet in the car. The browser suite takes a Hop car
    in all four universes and checks the seat against that universe's own
    model.

![The pilot's own garage car, boosting with its rocket trail's flames, in the four universes](style/lowfold-own.jpg)

## Events (medal ids `lowfold/<event>`)

| Event | Group | What you do | Medals |
|---|---|---|---|
| `roam` Free roam | Streets | Explore, find Golden Bells, start missions from markers | Practice, no Wool |
| `wool-express` | Jobs | Drive five parcels from the post depot to doors across the city | All five for bronze; silver and gold by time |
| `lamb-roundup` | Jobs | Six lambs escaped into Ridge Park; catch them on foot | Four for bronze, six for silver, six fast for gold |
| `harbour-sprint` | Street events | Race three rivals round the harbour and Neon Row, two laps | Third, second, first |
| `ridge-stunts` | Street events | 75 seconds in the stunt park: air, spins and clean landings | Points |
| `harbour-drop` | Big jobs | Fetch six bales out of the fog, three to a car, into Warehouse 7 | All six for bronze; silver in 115 s, gold in 85 s |
| `loft-run` | Big jobs | Carry six skeins over the roofs to six skylights, on foot with the jetpack | All six for bronze; silver in 85 s, gold in 60 s |
| `devils-due` | Big jobs | Stay on Sheep Devil's bumper until four pages of his ledger shake loose, before he reaches his boat | All four for bronze; silver in 60 s, gold in 42 s |
| `flock-taxi` | Street events | Drive six fares, one after another, from their kerb to the kerb they ask for, without bumps | All six for bronze; silver in 160 s, gold in 120 s |
| `runaround` The Runaround | Street events | Keep your car out of reach of the Patrol's three rookies for 80 seconds | 1,000 points, less 100 a herd: 400 for bronze, 700 for silver, 1,000 for gold |

The three **Big jobs** are the story's later chapters and open by playing:
Harbour Drop with a medal in Harbour Sprint, Loft Run with a medal in Ridge
Stunts, Devil's Due with a medal in each of the other two. Until then the
city's card shows the job greyed out with the reason ("Opens when you win a
medal in Harbour Sprint.") and the city has no marker for it. Their rules
are under *The later jobs* below.

**Flock Taxi** and **The Runaround** are jobs beside the story: open from
the first day, and no chapter hangs on them. Their rules are under *Flock
Taxi* and *The Runaround* below.

## Golden Bells

Ten Golden Bells hang in the city in free roam: six on roofs, which take
the jetpack, and four near the ground. A bell is taken by touching it:
within 1.8 m of the middle of a sheep on foot, or within 2.6 m of the middle
of a car, which is longer (`bellReach`, `bellsNear` in `lowfold-data.js`).
So the bell over the ramp by the lamb pen is out of reach from the grass,
and is taken by a jump from the ramp or by a car that drives up it. Bells
pay no Wool.

Each bell is a **stamp in the Passport**, with a name and a hint that says
where it hangs (`bellStamps` in `lowfold-bells.js`, in the order of
`bells()`). The game shows no compass, so the hints use none: they go by
the quarters (the city's title names the one the player is in), the places
that have a marker, the sea, and the edges of the map, which is drawn with
the sea at the bottom.

| Stamp | Hint |
|---|---|
| Low Roof Bell | On a low roof where Old Fold meets Ridge Park, at the left edge of the map. |
| Long Roof Bell | On a long roof in Old Fold, two blocks from the lamb pen towards the sea. |
| Top Row Bell | On a long roof beside Ridge Park, at the top edge of the map. |
| Crossing Bell | On a house roof across the crossing from the market square, towards the Launch Yard. |
| Corner Tower Bell | On a tower in the corner of Neon Row, between the Launch Yard and Old Fold. |
| Loft Bell | On the tower behind the loft, in the middle of Neon Row. |
| Far Corner Bell | Where the road turns round Ridge Park, in the top left corner of the map. |
| Ramp Bell | In the air over the ramp beside the lamb pen. Take a run at it. |
| Quay Bell | At the end of the quay behind Brimstone Mill, in the bottom right corner of the map. |
| Market Bell | In the market square, a few steps from the middle, towards the sea. |

- **Finding one** rings a bell and shows one message: the bell's name, the
  count and "A new stamp in your passport". The HUD and the city's card
  count them (`n/10 Golden Bells`).
- **The pause card** in free roam has a line for the bells: the count, and
  the hint for the nearest bell still to find.
- **The Passport** (pause menu, or `?passport`) has a tile with the count
  and a section, *Golden Bells of Lowfold*, with the ten stamps and their
  hints, found or not.
- **All ten** make the player the *Bell-ringer of Lowfold*: a fanfare and a
  big message, the title on the city's card and in the Passport, and from
  then on the horn rings like a bell in the city, in free roam and in jobs.
  The bell is a sound of its own with its own caption (*A bell rings*), so
  a find is no longer captioned as a Wool tuft.

![A Golden Bell found in the market square, the pause card's line for the nearest bell to find, the tenth bell taken from a car at the end of the quay, and the city's card with the bell-ringer's title](style/lowfold-bells.jpg)

![The Passport's section for the Golden Bells of Lowfold: ten stamps, three of them found, each with its hint](style/lowfold-bells-passport.jpg)

The Market Bell used to hang at the very middle of the square, inside the
universe's landmark, where it could be seen only between the legs of
CartoonSheep's water tower. It now hangs 8.5 m from the middle, towards the
sea, in front of the landmark in every universe (`PLAZA_BELL`). A save that
already has it keeps it: a bell is saved as its number, not its place.

![The Market Bell seen from the sea side of the square in the four universes, in front of the fountain, the water tower, the bell tower and the mill's clock tower](style/lowfold-bells-market.jpg)

Nothing new is saved and nothing is paid. The stamps are read from the
bells' numbers in `save.progress.lowfold.bells`, which older builds and the
cloud backup already keep, and the bell-ringer is whoever has all ten. The
finds are reported by the device, so by the trust rules they could not pay
a signed-in player anyway.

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
| Axle | Keeps Warehouse 7; gives Harbour Drop at its door | Pilot `axle` |
| Kiri | Runs the roofs; gives Loft Run at the loft's street door | Pilot `kiri` |
| Inspector Collie | Leads the Sheepdog Patrol; gives Devil's Due at the gate of Brimstone Mill | The Inspector's own figure (`collieMesh`): a black and white border collie in a navy patrol cap with a gold badge, a blue collar and a plume of a tail |
| Sheep Devil | Owns Brimstone Mill | Pilot `devil` (number 101): crimson wool, hooked black horns, yellow eyes, a goatee, a cape and an arrow tail |

Sheep Devil is pilot 101 of the character list (`docs/fleecefall/pilots.md`),
in a wardrobe group of his own, Lowfold. Any medal in Devil's Due opens him:
his is the one earn rule that names a single event (`{ event:
"lowfold/devils-due", tier: 1 }` in `src/save/pilots.js`). The city draws his
pilot model like the crew's: each universe's own model of him, The
RocketSheep's from Blender like its other pilots
(`art/fleecefall/sheep/lowfold.py`). While that model downloads the house
draws the stand-in sheep in his own pieces (`devilParts` in `models.js`).
Either way the city swishes his tail. Down here he walks and drives, so
he is made without the rocket pack (`make("ff.sheep", { look, pack: false
})`), and he stands a head taller than the flock. A runner who walks up to
the mill dressed as him gets a line for it.

![Sheep Devil as a pilot, worn on the home island in the four universes: The RocketSheep's Blender model of him and each art universe's own](style/lowfold-devil-pilot.jpg)

**Chapters.** Like the island story, The Wool Run is told in chapters that
open by playing, never by buying.

| # | Chapter | Opens with |
|---|---|---|
| 1 | Knock twice | Always open: the premise |
| 2 | The first run | Any medal in Wool Express |
| 3 | Friends in Ridge Park | Any medal in Lamb Roundup |
| 4 | The quay route | Any medal in Harbour Sprint |
| 5 | A grand distraction | Any medal in Ridge Stunts |
| 6 | Bales in the fog | Any medal in Harbour Drop (offered after chapter 4) |
| 7 | Mittens for the Inspector | Any medal in Loft Run (offered after chapter 5) |
| 8 | Devil's due | Any medal in Devil's Due (offered after chapters 6 and 7) |

The story ends well for everybody. The Inspector's laboratory finds the
Brimstone Blend is half polyester, which breaks the licence's own small
print; Sheep Devil bolts for his boat with the licence and the ledger, the
runner shakes the ledger out of his van a page at a time, and the licence
ends up on the Bobbin's wall "where anyone may borrow it". Sheep Devil has
to knit one honest jumper for every itchy one he sold, and asks whether the
Bobbin is hiring. After that he still stands at his mill, with a new line.

A job's `after` (in `lowfold-story.js`) names the jobs that must have a
medal before it is offered; `jobOpen` and `jobWhy` answer for a save, and
the frame's `locked()` asks them. However the medals are won, a save that
has not finished the story always has its next job open (tested for every
combination).

The story has no save field. Its state is worked out from the Lowfold medals
in the save (`state(save)`), so it follows a save to another device, is the
same story in every universe, and a save that already holds Lowfold medals
has their chapters open at once.

**Where the player meets it.**

- *The city's card* (at the Skyport kiosk and wherever the card opens) shows
  the story under the blurb: how many chapters are open, how to open the
  next one, and **Read the story**. That panel tells the open chapters in
  full and shows each closed one's goal with a button that starts its job.
- *In free roam* each offered job's giver stands by the job's marker and
  turns to the player (on a phone only the next job's giver, to keep the
  city light), Urze stands at the Bobbin, and Sheep Devil stands in front
  of Brimstone Mill with a line for any runner who walks up to him. Two red
  Brimstone vans drive in the traffic. The guide arrow leads to the story's
  next job, the minimap marks the mill, and a newcomer is hailed by Flint.
  A job that is not offered yet has no marker and no giver.
  Each of them stands under a name tag that hangs half a metre over the top
  of the figure itself, whatever that is: a bare head, a party hat, the
  Inspector's cap or Sheep Devil's horns. The city measures the figure for
  it (`hang` in `game-lowfold.js`), once for the stand-in and again when the
  universe's own model of it has loaded, so a tag sits as close over a
  short model as over a tall one (tested in the four universes). The half
  metre is in the figure's own measure: Sheep Devil is drawn a quarter
  larger than the flock, his tag and its gap with him.
- *In a job* the giver briefs the run over the radio as it starts, and one
  line cuts in part-way: Sheep Devil at the third door of Wool Express, on
  the second lap of the Harbour Sprint and at the second page of Devil's
  Due; Flint in Lamb Roundup and Ridge Stunts; Captain Brine at the first
  unloading of Harbour Drop; Urze at the third skylight of Loft Run.
- *On the results* the giver says what they make of the run (one line with a
  medal, another without), and a first medal tells the chapter it opened.

**Places.** Brimstone Mill is the red warehouse in the south-east corner of
the Harbour, with a 30 m banded chimney that glows and smokes, horns on its
roof and its sign. The Bobbin is a house in Old Fold, one block north of the
post depot, with four round washer windows, a gold awning and a hanging
bobbin. **Warehouse 7** is the small warehouse on the quay road in the
middle of the Harbour, with a roller door and its number over it. **The
loft** is the top of a tower on the edge of Neon Row that looks over Old
Fold: a street door with a brass plate (PIANO LESSONS · top floor) and the
Bobbin's reel on a mast on its roof. Sheep Devil's boat, the **S.S.
Polyester**, lies along the east pier. All of them stand on the same lots
in every universe (tested) and are restyled like the rest of the city.

![Sheep Devil in front of Brimstone Mill in the four universes, in each universe's model of him, his name tag over his horns](style/lowfold-story-devil.jpg)

![Brimstone Mill from a roof in Neon Row in the four universes: the red mill, its horns, its sign and its smoking chimney](style/lowfold-story-mill.jpg)

![Sheep Devil's boat, the S.S. Polyester, at the east pier in the four universes](style/lowfold-harbour.jpg)

![The Wool Run on the city's card, in the story panel, in a job's briefing on the radio and on the results](style/lowfold-story.jpg)

### The later jobs

![Harbour Drop in the fog in The Real Sheep, Loft Run over the roofs in Hand of YHWH, Devil's Due on his bumper in The RocketSheep, and Inspector Collie beside Sheep Devil at the mill gate in CartoonSheep](style/lowfold-jobs.jpg)

![Sheep Devil at the wheel of his van in Devil's Due in the four universes, behind clear glass, a runner dressed as him on the road beside it](style/lowfold-devil-van.jpg)

**Harbour Drop** (in the player's car, 170 seconds). The fog is in: the
harbour can be seen for about a hundred metres. Six bales lie along it, one
at the head of each of the four piers and two in the lane behind the
warehouses, each under a pale beam. Driving over a bale takes it aboard; a
car carries three, shown stacked on its roof. Slowing down at Warehouse 7's
door unloads whatever is aboard. Three red vans drive fixed rounds of the
harbour (the rest of the traffic stays home): a van that comes within three
metres of a loaded car shakes the last bale loose, and it goes back to
where it lay. A van cannot shake another for 3.5 seconds. Each van keeps to
one side of its road all the way round, whichever way it is heading: two
drive the pier side of the quay, past the bales at the pier heads, and one
the warehouse side, past the door. The guide points at the nearest bale
still out, or at the door with a full load.

**Loft Run** (on foot, 130 seconds). The run starts on the loft's roof with
a skein on the sheep's back. Six skylights wait on six roofs, from the edge
of Neon Row across Old Fold to the Bobbin, the same six in every universe;
each sits on that universe's roof, so on the ridge where the roof has one.
A skylight counts only for a sheep standing at it on the roof: the street
below does not count. They are taken in order, each lights up as its skein
goes down, and the guide shows ▲ or ▼ when the next one is more than three
metres above or below. A tank of jetpack climbs about 26 m and refills on
any roof, and nothing stops a sheep that drops to the street from flying
up again; it only costs time.

**Devil's Due** (in the player's car). Sheep Devil leaves the mill gate 42 m
ahead, at the wheel of a red van (his pilot model behind clear glass, horns
under the roof and two more on top of it), the long way round to his boat: once
round the city's inner roads, most of the way round again and out along
the quay to the east pier, 1,868 m. Each time the player's car comes within
3.6 m of his van a page of the ledger flies out and he finds more speed: a
surge for two seconds and a faster cruise for the rest of the run (19, 20,
21, then 22 m/s; the stock car does 30.8). He cannot lose another page for
three seconds. His van is solid and eases off in corners like any rival;
two more red vans come the other way on his road, on the runner's own side
of it (head-on, on purpose: the way round them is the other lane). The
fourth page stops the clock and his van rolls to a stop. If he drives the
whole way untouched he sails in 100 seconds, and the result is "He made his
boat" with whatever pages were won.

In all three, the medal is bronze for the whole job (six bales, six skeins,
four pages) with silver and gold by time, like Wool Express. A bot that
plays each job by its guide alone, in Node, wins at least silver, in Loft
Run on every kind of roof.

### Flock Taxi

![The cab in the four universes, a lit sign on its roof: the fare on the kerb side of the bench, the pilot at the wheel beside them](style/lowfold-taxi.jpg)

![A shift: a fare waits at the kerb under their name, says where to over the radio once aboard, a bump drops a stitch, and the results count the stitches](style/lowfold-taxi-shift.jpg)

**Flock Taxi** (in the player's car, 240 seconds) is a shift on the city's
cabs, taken at the Hop rank on the east side of the market square, where
Halo runs dispatch. It is a job beside the story (`aside` in
`lowfold-story.js`): it needs no medal, opens no chapter and is the same
job before and after The Wool Run is told. For the shift the player's car
wears a lit sign on its roof.

The marker stands eight metres down the pavement from the rank's Hop car.
*Use* starts a job within 3 m of its marker and opens a car's door within
3.2 m of the car, so no marker may stand where the same key could mean
either: every marker keeps more than 7 m from every Hop rank (tested).

Six fares ride, one after another, always the same six in the same order,
and between them they see all five quarters:

| # | Fare | Waits | Asks for |
|---|---|---|---|
| 1 | Truffle, with a bowl of molten chocolate | The market square, a few lengths ahead of the start | Neon Row |
| 2 | Aria, booked to sing at the mill | Neon Row | The gate of Brimstone Mill |
| 3 | Kepler, off to watch Saturn rise | The ring road east of the mill | Ridge Park |
| 4 | Pogo, who cannot sit still | The west side of Ridge Park | The Groundlift |
| 5 | Morel, with robes for the wash | The north side of the Launch Yard | The Bobbin |
| 6 | Postie, with a parcel for Captain Brine | The south side of the market square | The harbour start line |

- **A stop.** A fare waits at the edge of the pavement under the pink
  marker, which carries their name, and hops when the cab comes near. The
  cab takes them aboard when it is within 6.5 m of that kerb and slower
  than 3 m/s (about 11 km/h): a stop, not a drive-by. The fare sits on the
  kerb side of the bench and the pilot moves over to the left, the fare
  says where to over the radio, and the marker moves to that kerb under the
  place's name. Stopping there in the same way sets them down: they wave
  the cab off, and the next fare is waiting.
- **Always on the cab's side of the road.** The traffic keeps right, and
  every kerb in the job is on the right of a car that comes to it with the
  traffic, clear of the crossings, so no fare asks for a stop on the wrong
  side (tested against the traffic's own lanes).
- **A dropped stitch.** The fares knit as they ride. With a fare aboard, a
  bump into a wall at more than 6 m/s or into another car at more than
  5 m/s adds three seconds to the clock, at most once in 1.5 seconds, and
  the fare says so once a ride. An empty cab loses nothing by a bump.
- **One cab a fare.** A fare is set down only by the car they ride in: a
  runner who gets out and borrows another car leaves the fare waiting in
  the first one.
- **The medal.** All six fares inside 240 seconds is bronze; the clock that
  is graded is the time driven plus the stitches, 160 seconds for silver
  and 120 for gold. The bot that drives the shift by its guide in Node,
  turning round across the road and stopping at every kerb, takes 106
  seconds without a stitch.
- **On the radio.** Halo briefs the shift, Sheep Devil cuts in after the
  third fare (free cars are beyond him), and Halo has a line for the
  result. The fares are pilots of the character list, each in that
  universe's model; none of them is new.

### The Runaround

![The Patrol's kennel in the four universes: Sergeant Sheltie by the navy door under the blue lamp, and the job's marker on the pavement](style/lowfold-runaround.jpg)

![A drill: Sergeant Sheltie's briefing over the radio at the start, two rookies coming down the street, a herd at the bumper by the kennel's sign, and a silver medal on the results](style/lowfold-runaround-drill.jpg)

**The Runaround** (in the player's car, 80 seconds) is the Sheepdog
Patrol's training drill, taken at the Patrol's kennel in the Old Fold, two
blocks south of the market square, where **Sergeant Sheltie** trains the
rookies. Like Flock Taxi it is a job beside the story: no medal opens it
and no chapter hangs on it. The kennel is one of the Old Fold's houses,
the same one in every universe, with a navy door, a blue lamp and the
Patrol's name over it. Its door is on the north side of its block, where no
tree of the Old Fold grows in front of it. Sergeant Sheltie is the
Inspector's figure (`collieMesh`) in a sable and white coat, a little
smaller, with a silver whistle at the collar in place of the gold tag.

The runner is the practice. Three rookies in white patrol cars, each with
its number on the roof, try to herd the runner's car, and the runner keeps
out of reach until the clock runs out.

- **The start.** The drill starts in the lane outside the kennel, the
  runner at the wheel of their own car and the first rookie 40 m behind in
  the same lane. The ordinary traffic is off the streets for the drill.
- **A herd.** A rookie whose car comes within 0.4 m of the runner's,
  bumper or flank, has herded the runner: a friendly woof, both cars stop,
  and 100 of the drill's 1,000 points are gone. The rookie pulls up at the
  bumper; no patrol car drives into the runner's. Then the whole pack
  stays where it is for three seconds and until the runner is 25 m clear
  of every rookie, eight seconds at the most. A herd costs its points and
  no more, and a runner who does not drive off is herded again.
- **Three rookies.** The second rookie drives in after 20 seconds and the
  third after 40, each from a crossing 45 to 95 m from the runner, from
  another side where the streets allow, and never from the road ahead of a
  runner on the move. A rookie's car is the runner's own car, a little
  slower: 82%, 88% and 94% of its top speed and 90% of its pull, so a
  quicker car meets quicker rookies and the drill is the same in any car.
  The first rookie drives at the runner; the other two make for where the
  runner will be in 0.7 and 1.4 seconds. All three find their way round
  buildings like the patrol car in free roam, and queue behind one another
  instead of driving into each other.
- **At the wheel.** On foot there is nothing for a rookie to chase, so the
  door stays shut until the drill is over (*Use* says so). Sheep on the
  pavement hop out of a rookie's way as they do out of the runner's, and
  nothing in the drill raises fuss.
- **The medal.** The drill is seen through to its end, 80 seconds, and
  then the points are graded: 400 is bronze (six herds), 700 silver (three)
  and 1,000 gold, which is a drill without a herd. A finish with no medal
  still pays the short game's finish, like any event.
- **How it plays.** Bots drive it in Node with the stock car. One that
  never moves is herded ten times, for no points. One that drives round and
  round a single block is herded seven times. One that takes, at every
  crossing, the road leading furthest from the rookies and keeps its speed
  on the straights is herded once, for silver; with the boost, never.
- **On the radio.** Sergeant Sheltie briefs the drill and has a line for
  the result, and Inspector Collie has a word for rookie two once the
  second rookie is out. Neither is a pilot of the character list.

## Saves, ids and server

- `lowfold` is a new game id in `src/save/catalog.js` (append-only, its own
  `ground` list, not a sixth district, so district ranks, cups and the
  "all five districts" goal are unchanged). Events and medals follow the
  usual `game/event` key, so the server ledger pays them with the short-game
  payouts and ceilings it already has.
- Free-roam progress (bells found) lives in `save.progress.lowfold`, which
  syncs with the cloud backup like other games' progress. The bells'
  passport stamps and the bell-ringer's title are read from it: no new
  save field.
- The same city, ids and save in all four universes. A universe changes the
  art (every material goes through the universe's restyler, like the rest of
  the game) and its own flavour: palette, sky at ground level, a signature
  landmark and a **kit**: how it roofs its houses and what its trees, street
  lamps and cars look like.

| Universe | Ground-level flavour |
|---|---|
| The RocketSheep | Candy-neon evening, rocket gantry over the Launch Yard |
| CartoonSheep | Bright noon, a smiling water tower, chunky pastel blocks |
| Hand of YHWH | A summer noon in ink and cel: bright walls under orange tile roofs on a green plain, a white bell tower with a red spire in Old Fold |
| The Real Sheep | Overcast morning, brick and stone, a wool-mill chimney and clock |

| Universe | Roofs | Trees | Street lamps | Cars |
|---|---|---|---|---|
| The RocketSheep | Flat, with roof boxes and beacon aerials on the towers | Round crowns | Masts with a light box | Glide cars with an under-glow |
| CartoonSheep | Rounded loaves (vaults) in candy colours | Three-puff clouds | Pink posts with a globe | Bubble cars with a glass dome |
| Hand of YHWH | Hipped tiles in orange and red | Tall cypresses | Wooden posts with a paper lantern | Open wagons under a wooden canopy |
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
  own car and gear (`carSpec`, `carLook`, `ownBuild`, `driveStep`, `perks`),
  the sheep on foot (`footStep`), the story's places, the later jobs'
  rules (`dropStep`, `loftRoute`, `dueStep`), Flock Taxi's (`taxiStep`,
  `taxiStop`, `taxiJolt`), how a patrol car finds its way and meets another
  car (`carWays`, `chaseAim`, `chaseStep`, `carGap`, `pullUp`) and The
  Runaround's (`drillStep`, `drillEnter`, `drillTier`), all of it tested in
  Node.
- `fleecefall/src/lowfold-bells.js`: the Golden Bells' passport stamps:
  a name and a hint for each bell, and which bells a save has (pure data,
  tested in Node against the city itself; small, so the Passport panel
  shows the stamps without loading the city).
- `fleecefall/src/lowfold-story.js`: The Wool Run: the cast, each job's
  radio lines and what must be won before it is offered, the chapters and
  the state worked out from medals, and the people and lines of Flock Taxi
  and The Runaround (pure data, tested in Node).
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
