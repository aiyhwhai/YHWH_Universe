# Speed district (Sheep for Speed)

The Speed district keeps every car, SpaceSheep, event, record and medal of Sheep for Speed:
6 street cars and 5 SpaceSheeps (Merino RS and Skipper Mk I are free), 10 events over five race
districts in the Street and Orbit divisions, and a three-lap final in each. This page lists what
was rebuilt and added, the defaults chosen, and how it is tested.

Code: `src/velocity.js` (simulation), `src/paddock.js` (vehicles, parts, prices, save shape),
`src/motors.js` (workshop and HUD), `src/motor-view.js` and `src/motor-model.js` (3D),
`src/speed-school.js`, `src/speed-ghosts.js` and `src/speed-garage.js`.

## Handling

Every stat on the workshop card now changes real behaviour in `velocity.js`.

| Feature | What it does |
| --- | --- |
| Traction | Grip is shared between driving and cornering. Braking hard in a bend leaves less to steer with, so the car runs wide and scrubs speed. The HUD shows **Grip** when over the limit; telemetry shows grip in use. |
| Wheelspin | Below about 58 km/h a street car's power can exceed its tyres. High-power, lower-grip cars (Ramjet 72) spin more. Boosting off the line only spins the wheels. |
| Drift | The slide builds a drift angle. A held angle around 25 to 35 degrees scores best; an over-rotated slide scrubs more speed. |
| Boost | Car nitro hits at once. Ion boost on a SpaceSheep spools up over about half a second. |
| Braking | Brakes stop harder with upgrades; brake bias still trades turn-in for stopping. |
| Drafting | The slipstream is graded by gap (2.5 to 26 m) and line: up to 5% less drag and faster boost recharge. |
| Collisions | Contact shares momentum: the car behind loses speed and the car ahead is pushed on. Glancing a wall costs little; hitting it square, or riding along it, costs a lot. Damage lowers top speed and grip; flux pads repair. |

## Orbit flight

SpaceSheeps fly differently from cars:

- **Banking.** The bank follows the stick slowly. A bank set before the bend adds up to 22% grip through it.
- **Inertia.** The nose and the line respond more slowly than a car's, so momentum carries.
- **Altitude.** E climbs and Q dives (▲ ▼ on touch), between 0.5 and 3.2 m. High is up to 5% faster and has less grip; low hugs the track. Boost lifts the nose.
- **Boost.** Ion boost spools up and pays off at the top end.

## Computer drivers

Five named rivals, each with a style (Racer, Defender, Attacker, Steady) and a skill:

- they brake to the corner speed their grip allows and take the inside line;
- a faster rival pulls out of a slower car's slipstream to pass; defenders cover the inside;
- everyone holds their grid lane for the first seconds and never steers into a car alongside;
- they draft, collect damage and now and then run a little wide;
- a light hand keeps the field together (±3 to 4% when more than 140 m apart).

## Balance

Rival pace climbs the same ladder in both divisions: 0.93, 0.96, 0.98, 0.99 and 1.0 of a clean
starter's pace for the five events, with Orbit set 2.5% quicker to match the faster ships (6% on
point-to-point routes). `tests/speed-upgrades.test.mjs` checks that a starter on a clean line
finishes in the top three of every race, a fully upgraded car wins every race, and that the
average margin of the two divisions stays within 4%.

Medal targets that changed with the new handling (medals never go down for anyone who already holds one):

| Event | Before | Now |
| --- | --- | --- |
| Smoke show (drift) | 2,400 pts | 2,700 pts |
| Daybreak (time trial) | 45 s | 35 s |
| Vector rush (time trial) | 34 s | 20.5 s |

## Wool and the ranked edge

Prices are shown in Wool at the agreed 1 credit to 1,000 Wool (design document, F1). The pilot
save still counts credits until the shared wallet moves to Wool, so the Speed district converts
at the edge and every price is exact. `tests/speed-upgrades.test.mjs` checks every vehicle and part
price against the server catalogue in `src/save/economy.js`.

In ranked play (live races) every bought part together is capped at `RANKED_EDGE` = 2% on each
figure. A fully upgraded car is measured at 1.8 to 2.1% faster a lap than the same car stock;
in solo play it keeps its full 13 to 20%. Free tuning sliders keep their trade-offs. The Tune tab
shows how much of the cap a build uses.

## Driving school

Ten lessons, six Street and four Orbit, each with bronze, silver and gold targets, use the real race
handling over a short distance: Launch control, Brake then turn, Drift school, Slipstream (follow a
pace car), Flux pads, Clean lap, Ion launch, Bank into bends, Altitude and Air slide. A new medal
pays 3,000 Wool per step. Targets were set from scripted drivers: a plain run earns bronze, the
lesson's technique earns gold.

## Ghosts and replays

A run records five samples a second. The fastest solo run of each event and route is kept on this
device (`localStorage["rocketsheep.speedGhosts"]`) and shown as a see-through car, with the gap in
the HUD (**Ghost +0.42**). Live races never write a ghost. **Watch replay** on the results screen
plays the finished run back with its rivals and trackside cameras.

## Garage

- **Test drive** any car in the class, owned or not, with live telemetry: speed trace, grip in use, 0–100 km/h, 100–0 braking distance, slip angle, lateral g, draft and loop time.
- **Compare** against another vehicle or a saved build: six stats side by side and a lap estimate from the real simulation.
- **Saved builds**: up to four per vehicle. A build keeps the look, decal and tuning sliders; bought parts stay fitted.
- **Decals**: six placeholder shapes (Star, Bolt, Ram, Flame, Moon, Chequer) with position, height, size and sides. Final art can replace `decalTexture()` in `motor-model.js` behind the same names.
- **Undo and redo** for every cosmetic change, one step per field.
- **Visible costs**: every price in Wool, Wool spent on parts and still to buy.
- **360° inspection**: drag to orbit all the way round and underneath, wheel to zoom, and Front, Side, Rear, Top and Under cameras. Underneath, the hall steps aside as on a lift.

## Fleece Speed Loop

A connected free-drive district: one 3.3 km loop (`districts[5]`) with twelve flux pads and three
open island edges with no barrier, marked by a gold and rose kerb. Drive or fly anywhere; each loop
is timed.

Four **point-to-point** races run on stretches of the same roads: Harbour Dash, Ridge Run, Summit
Descent and Grand Traverse (0.9 to 1.8 km), in Street or Orbit, with five rivals, records, medals
by place and ghosts. Start one from the Races tab, or in free drive near its banner with **T** or
the **Race** button.

## Island-edge fall

Leave the road at an open edge and the car keeps its forward and sideways momentum through a fall,
does one full backflip with a bank, lights twin recovery rockets with sparks and a sound cue, and
flies back onto the road at about 70% of its speed. The camera pulls out beside the road to keep the fall
in frame. With reduced motion on, the spin is skipped and the recovery is a straight lift.
SpaceSheeps fly and do not fall.

## Tests

- `tests/speed-upgrades.test.mjs`: Wool prices against the catalogue, the ranked cap, traction and wheelspin, drafting, contact, Orbit altitude, bank and spool, rival braking and passing, division balance, lessons, ghosts, the edge fall with and without reduced motion, point-to-point routes, saved builds, undo, save cleaning and the lap estimate.
- `tests/motors.test.mjs`: the original workshop, events and payouts, unchanged.
- `tests/speed-upgrades.py` (browser, its own CI shard): Wool prices, compare, decals with undo and redo, a saved build, the underside camera, a test drive with telemetry, a lesson with its replay, free drive off an open edge and back, a route started from its banner, its ghost, Orbit altitude and reload.
- `tests/speed.py`: the original workshop, paid upgrades, race, settlement, flight and reload.
