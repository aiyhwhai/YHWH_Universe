# Functional specification: RocketSheep Fleecefall (PR 11)

What a player can do in Fleecefall today, screen by screen, with every control. It describes the shipped behaviour on PR 11's branch; [the Fleecefall README](../fleecefall/README.md) gives the design reasons and the decisions to check. Games themselves still play in the classic game (section E of the build list rebuilds them; PR 12 upgrades several).

## 1 · Start

| Situation | What happens |
|---|---|
| First visit | Straight into the 13-second crash-landing opening, no title menu. Skip: the Skip button, Esc, Enter or Space. Then the tutorial. |
| Returning player | Lands on the home island. If tufts regrew today, a goal line says how many. |
| Coming back from the classic game | New classic medals become Fleecefall medals and Wool, celebrated once. |
| An old RocketSheep Odyssey save | Carried over once (pilot, garage, medals, Wool at 1 old credit = 1,000 Wool), with a welcome message. |
| No WebGL 2 | A plain message, *Try again*, and a link to the classic game. Progress is untouched. |
| Unreadable save | Kept aside under a rescue key; a fresh island starts. A save from a newer version opens read-only. |

**Tutorial.** Walk to a Wool tuft, jump onto a rock, fly the jetpack to a floating rock, then *Fix your rocket*. Pays the 10,000 Wool grant once. *Skip the tutorial* is in the pause menu.

## 2 · Home island

Stations, each used by walking up and pressing **Use**: rocket pad (star map), garage (vehicles with Wool prices; workshops open in the classic garage), trophy shelf (best medal per game, district ranks), wardrobe (101 pilots: the eight starters, Wild Flock sheep once caught, and the rest earned by playing, each locked tile saying how), builder's bench, Aureus (holding check and wishes in the classic game). Five Wool tufts regrow each local day, 500 Wool each, for guests. Walking off the edge flips the sheep and rockets it back (no spin with reduced motion).

## 3 · Builder

Opened with **Build**, the bench or the HUD button, home island only, after the tutorial. A tray of 34 set pieces in six categories with a turning preview card, price, size and growth progress. Placing a piece you do not own buys it (signed in: through the server ledger). A placed piece can be rotated, moved or stored. Undo covers the whole visit and refunds a guest purchase; signed in, undo stores the piece because the server has no refunds. District pieces open at Bronze and Gold ranks. The island grows through ten stages as its owned pieces add up.

## 4 · Star map and travel

Ten stops: home, the five districts (Speed, Sport, Sky, Story, Moonpool), Candy Kingdom (shared world), Loomworks, WallSheep (opt-in) and Outer islands (the 18 orbital outposts). A district card shows its games, your medals, its rank and the next rank's cost; *Fly there* animates a 2-second flight, *Warp* goes straight in (always under reduced motion). Classic stops list buttons that open each place in the classic game.

**Search by activity (D5).** The box at the top of the star map finds games, classic places and island panels by name or by what they are (*tennis*, *racing*, *snooker*, *cinema*, *outfits*; Portuguese words too). A game flies to its district and a beam of light stands on its pad until the pilot reaches it; a classic place opens its island's card with that button ready; a panel opens straight away.

## 5 · District hubs

A themed island per district: a pad per game (opens a game card with medals per event, a friends board and buttons that start each event inside Fleecefall; Moonpool's cards still start the classic table), a pad for the district's other games, a medal board with rank rewards, and the rocket home.

## 5b · Playing a game (section E)

A game card lists the game's events in groups (cups, chapters, trails, lessons, routes, practice), each with its medal or practice record; a locked event says what opens it. Fleece Speed's card also has its choices (auto gas, steering help, braking help, rival pace, free-drive vehicle). Choosing an event starts it on the common frame: the game's title and figures along the top, a countdown, calls and hints, and a bar (energy, progress). **Esc** or **Start** pauses: Resume, Restart, Leave and the game's keys. On a phone, touch buttons for the game's actions sit at the bottom right. The results card shows the medal, the run's figures, the medal targets, the Wool (or *practice pays no Wool*), a first-medal bonus, a game tier or district rank reached and any chapter of the island story the run opened, with **Play again**, **Next** (the next event, if open) and **Leave** (back to the card). Every game's keys are on its pause card; the main ones:

| Game | Keys | Gamepad |
|---|---|---|
| Fleece Speed | W/↑ gas, S/↓ brake, A/D steer, Space drift, Shift boost (perfect launch on the last beat), E/Q climb and dive in orbit, C camera | Stick steers, RT gas, LT brake, A drift, X boost, bumpers climb and dive |
| Cloud Court | WASD run, Space serve and hit (hold to charge, steer to aim), W/S + Space topspin or lob, X slice, Shift dash, E Comet Drive | Stick moves, A hits, X slices, B dashes, Y drives |
| Comet Wing | A/D steer, W/S climb and dive, Shift jet boost, Space air brake | Stick steers, X boosts, A brakes |
| Rocket Circuit | A/D steer, Shift or W boost, Space or S air brake, E candy | Stick, RT boost, LT brake, X item |
| Ring Rally, Sky Mail, Comet Chase | A/D turn, W/S faster and slower, Space climb, Q or Ctrl dive, Shift boost | Stick, A climb, B dive, X boost |
| Comet Capers | A/D run, Space/W/↑ jump (again in the air for the rocket pack), Shift sprint | Stick, A jump, X sprint |
| Macaron Run | WASD move, Space jump (hold for higher), Shift run; jump on GO | Stick, A jump, X run |
| Wild Flock | 1 Bop, 2 Power move, 3 Brace, 4 Throw, or the buttons | A, B, X, Y |
| Surf and snow | A/D carve, W/S pump and tuck, Space jump, Shift boost, X grab, Z spin | Stick, A jump, RT boost, X grab, B spin |
| Echo Bloom | 1–4 or the petals | A, B, X, Y |
| Nova Bounce | WASD run, Space jump the rings, Shift sprint | Stick, A jump |

The Sport district's *Step counter* opens **My activity** (start, stop and save, reset with a second press; steps stay on the device). The Story district's *Island story* opens the story journal: chapters reached, and for the rest what opens them with a button to that game's card.

## 5b · Island shop and passport (PR 25)

- **Island shop** (pause menu, the Wool panel, the garage and wardrobe buttons, or `?shop=rocket|outfits|gear|forge|garage`): tabs Rocket (hull, wings, engine, trail, free paint), Outfits (fleece dye, face, head, suit), Gear store, Forge (craft workshop gear, ranks 2 and 3) and Garage (vehicles, six parts in three ranks, make active). Everything costs Wool; a price you can't afford says how much is missing. Fitted parts show on the rocket and outfits on the pilot.
- **Passport** (pause menu or `?passport`): places visited, the twelve arcade stamps, missions, secret eggs, sun crystals and every pilot's level, with buttons to the classic mission log and arcade passport.

## 5c · Lowfold, the city at ground level

The star map's **Lowfold** stop (below the ring of islands, *Ground level*) lands on the **Skyport**, a sky dock with the city's card and the **Groundlift**. Stepping into the Groundlift and pressing **Use** drops the sheep into Lowfold's free roam: an original city of five quarters (Launch Yard, Ridge Park, Old Fold, Neon Row, Harbour) with traffic, sheep on the pavements and the Sheepdog Patrol. On foot: WASD, Shift run, Space jump and hold for the jetpack (roofs are reachable). **E** gets into your own car (**V** calls it) or a free Hop car at a rank and out again; in a car W/S gas and brake, A/D steer, Space drift, Shift boost, **H** horn, **C** camera. Glowing markers start **Wool Express**, **Lamb Roundup**, **Harbour Sprint**, **Ridge Stunts**, **Flock Taxi** and **The Runaround** on the common frame, and later the three **Big jobs** (**Harbour Drop**, **Loft Run**, **Devil's Due**); their results pay Wool and *Back to the streets* continues free roam where the job ended. Free roam is practice (no Wool) and keeps ten Golden Bells, each taken by touching it on foot or with a car, and each a named stamp in the **Passport** with a hint that says where it hangs; finding one shows its name and the count, the pause card names the nearest one still to find, and whoever has all ten is Lowfold's bell-ringer, named on the city's card, whose horn rings like a bell from then on. Fuss from bumping or pavement driving brings the Patrol, which herds rather than arrests. The Groundlift pad in the city, or **Leave**, returns to the Skyport. Same city in every universe, restyled, with its own sky, landmark and kit: flat roofs and glide cars in The RocketSheep, candy vaults and bubble cars in CartoonSheep, hipped tiles and canopy wagons in Hand of YHWH, slate gables with chimneys and pickups in The Real Sheep, each with its own trees and street lamps. Roofs are solid in every universe, so the sheep can land on them and walk to the ridge. **Your own things.** The car that V calls, and the car a job puts you in, is the garage car as built: its paint, its look, its six parts and its tuning (a Hop car is the stock car for everyone). The pilot the player flies sits at the wheel and can be seen there in every universe: a round sheep on the bench (lower in the seat when a halo or a hat would meet the roof), a half-human pilot of The Real Sheep at full size with its legs in the seat. Worn gear works on the ground (Comet runners and the Orbit suit run faster, Stardust skates and Jump springs jump higher, the Nova regulator and Storm fins stretch and refill the jetpack and the boost, Cloud armour and the Halo shield slow fuss, Petal bells make the guide point at a Golden Bell nearby), the pause card's help lists the gear that is doing something, and the car's boost flames take the colour of the rocket's trail. **The Wool Run.** The city has a story, a parody of smuggling sagas in which the product is wool: Sheep Devil's Brimstone Mill holds the only wool licence and sells an itchy blend, and the player runs real fleece for a launderette called the Bobbin. The city's card shows *The Wool Run · n of 8 chapters*, how to open the next chapter, and **Read the story**, which tells the open chapters and gives each closed one a button for its job. The first chapter is always open; each of the others opens with any medal in one job, worked out from the save's medals (no save field). The three Big jobs are the story's last chapters and open by playing: **Harbour Drop** (after a medal in Harbour Sprint) fetches six bales out of the harbour fog, three to a car, into Warehouse 7 while three red vans try to shake them loose; **Loft Run** (after a medal in Ridge Stunts) carries six skeins on foot over the roofs to six skylights; **Devil's Due** (after a medal in each of those two) is the showdown: Sheep Devil bolts for his boat with the licence and the ledger, and the player stays on his van's bumper until four pages have shaken loose. Any medal in it opens Sheep Devil himself in the wardrobe: pilot 101, in a group of his own (*Lowfold*). Until a Big job is offered its row on the card is greyed out with the reason and the city shows no marker for it. In free roam the givers of the offered jobs stand by their markers (Flint at the post depot, Fernwick at the lamb pen, Captain Brine at the start line, Skippa at the stunt bowl, Axle at Warehouse 7, Kiri at the loft's door in Neon Row, Inspector Collie at the gate of Brimstone Mill), Urze stands at the Bobbin in Old Fold, Sheep Devil stands in front of Brimstone Mill in the Harbour and has a line for a sheep who walks up to him, two red Brimstone vans drive in the traffic, and the guide arrow leads to the story's next job. A job opens with its giver's briefing and is cut into once part-way; its results quote the giver and tell the chapter a first medal opened. **Flock Taxi** is a job beside the story, open from the first day at the Hop rank by the market square: six pilots of the character list wait at six kerbs, one after another; stopping beside a fare takes them aboard, they say where to, and stopping at that kerb sets them down. A bump with a fare aboard is a dropped stitch and costs three seconds. All six fares is bronze, with silver and gold by the clock. **The Runaround** is the other job beside the story, taken at the Patrol's kennel in the Old Fold, where Sergeant Sheltie trains the Sheepdog Patrol's rookies: for 80 seconds, at the wheel of their own car, the player keeps out of reach of three rookie patrol cars, the second driving in after 20 seconds and the third after 40. A rookie that reaches the car's bumper has herded the player: both cars stop, 100 of the drill's 1,000 points are gone, and the pack waits until the player has driven clear. 400 points is bronze, 700 silver, and a drill without a herd is gold. The Patrol's cars, in the drill and in free roam, find their way round buildings, so parking behind a house shakes nobody off. Design: [Lowfold](../fleecefall/lowfold.md).

## 6 · WallSheep (opt-in)

- **Gate.** Until the player chooses *Open WallSheep* (star map card or Settings, Places), the card explains it and offers only *Open WallSheep* and *Not now*. `?wallsheep` opens the gate, never the district.
- **Market hall.** A board shows the $YHWH price, 24-hour change, the state and the reading's age. Use opens a panel with price, 24 h and 1 h change, liquidity, 24 h volume, market cap and 24 h buys and sells, the pool's exchange, the source, and *Read again*.
- **States, always in words:** Reading prices…, Live, Delayed, Stale, Unavailable (see the architecture reference for thresholds). Missing numbers show a dash.
- **Venue buildings** (Jupiter, pump.fun, Meteora, PancakeSwap): a panel says the site is outside RocketSheep and for adults, shows the token address to check, and offers *Open <venue>* in a new tab.
- **Buy Wool desk:** closed, with the reason. **Classic exchange kiosk:** opens classic WallSheep and the $YHWH panel.
- **Hide WallSheep** on its star map card or in Settings removes it again and, if inside, flies home.
- Nothing in WallSheep asks for a wallet, signs, trades or simulates a transaction.

## 7 · Account, Flock and data (signed-in players)

Sign-in happens in the classic game's account panel (Phantom or Google). A sync badge shows *Saved to your account*, *Saving*, *Offline · saved here* or *Not synced*. A conflict offers: keep everything from both, this device's game, or the account's game. Flock: friend code (copy, renew), add by code, accept or decline, private names, a switch for Flock features, friends boards on game cards, and Mute, Block, Report and Remove for every person, with the shield list. Account: Wool history, *Download my data*, *Delete my account* behind a typed phrase.

## 8 · Settings and help

One pause-menu entry, *Settings and help*, with tabs:

- **Settings.** Language (Same as this device, English, Português). Sound effects and volume. Camera speed, graphics (Auto, Full, Phone). Accessibility: text size 80–200%, reduced motion (System, On, Off), high contrast (also follows the device), hints, sound captions. Places: WallSheep shown or hidden. Diagnostics: local diagnostics on or off, and *View* (report with copy, download, clear errors). Settings stay on the device.
- **Controls.** Every bindable action with its key; choose an action, press a key. A key used elsewhere swaps. *Reset keys*.
- **How to play.** The keys as currently bound, by device.

## 8b · Photo mode (J10)

**P**, the camera button on the HUD, or *Photo mode* in the pause menu, after the tutorial. The game pauses and the HUD hides; a free camera circles the sheep. Buttons: **Take photo** (P), **Filter** (C: none, golden hour, candy dream, black and white, moonlight, old postcard), **Frame** (G: none, postcard, instant photo, cinema bars, all with the place and date), **Lens** (L: normal, wide, close-up), **Your sheep** shown or hidden (O), **Hide buttons** (H, any key or tap brings them back), **Done** (Esc). Camera: drag, arrows or A/D to circle, W/S to tilt, wheel, pinch, + / − or Z/X to zoom, R/F to raise or lower; right stick on a gamepad, A presses the focused button, B leaves. A photo is a PNG of the frame as drawn, shown first; it is saved only on **Save** (downloads, named `fleecefall-<place>-<date>-<time>.png`) or sent with **Share** where the device can share files. Nothing is uploaded.

## 9 · Complete controls

### Keyboard and mouse (play)

| Action | Default | Always also | Rebindable |
|---|---|---|---|
| Walk forward / back / left / right | W / S / A / D | ↑ / ↓ / ← / → | yes |
| Jump; hold in the air to fly the jetpack | Space | | yes |
| Run | Left Shift | Right Shift | yes |
| Use (the prompt on screen) | E | Enter | yes |
| Star map | M | | yes |
| Build | B | | yes |
| Fly home (from a hub) | H | | yes |
| Photo mode | P | | yes |
| Pause menu | Esc | | no |
| Turn the camera | drag on the game view | | no |
| Zoom | mouse wheel | | no |

Esc, Tab, F-keys, Alt, Ctrl and the OS keys cannot be bound.

### Menus and panels

Arrow keys move between buttons, Enter or Space chooses, Esc closes (back focus returns where it was). Text fields and sliders keep their own arrows.

### Builder

| Action | Keys |
|---|---|
| Choose a piece | click or tap the tray; Tab and Enter |
| Move the ghost half a metre (camera-relative) | arrows or W A S D (D-pad on a gamepad) |
| Place | Space, Enter or click (gamepad X) |
| Turn the piece | R (gamepad Y), or the *Rotate* button on touch |
| Turn the view | Q / E; drag; pinch or wheel zooms |
| Select a placed piece | click it; with nothing chosen, ← / → step through placed pieces |
| Move, store the selected piece | M, Del or Backspace |
| Undo | Ctrl+Z (⌘Z) or the Undo button |
| Leave the builder | Esc or *Done* |

### Star map

← / → or A / D move between islands; Enter on *Fly there* or *Warp*; M, Esc or the bound map key closes; drag spins the map; wheel or pinch zooms. / or F focuses *Find an activity*; type, then Enter takes the first result, ↓ / ↑ move through results, Esc clears the search and then closes the map.

### Opening

Skip with the button, Esc, Enter or Space.

### Touch (phones and tablets)

Left thumb stick moves; drag on the right half turns the camera; pinch zooms; **Jump** button (hold to fly); **Use** button appears with a prompt; HUD buttons for map, build, sound and pause. In the builder: tap to place, *Rotate* button, pinch to zoom. All touch targets are 44 px or more.

### Gamepad (standard mapping)

| Button | In play | In menus, star map and builder |
|---|---|---|
| Left stick | walk | |
| Right stick | camera | |
| A | jump (hold to fly) | choose |
| X | use | builder: place |
| B | | back / close |
| Y | star map | builder: turn piece |
| RB | build | |
| Select | fly home | |
| Start | pause | close |
| Left-stick click or RT | run | |
| D-pad | | move focus or the ghost piece |

## 10 · Accessibility and language

Keyboard-only play and menus, visible focus everywhere, rebinding, gamepad, text size to 200%, high contrast (and the device's *more contrast*), reduced motion (no spins, shakes or fly-bys; warps instead of flights), medals carry letters as well as colours, every sound has a visual cue and optional captions, screen-reader labels on HUD and tray items, a live status in the builder. English and European Portuguese, switching at once.

## 11 · Network

Guests never talk to the server. Signed-in play keeps going offline: saves and claims queue and send when the network returns. A chip says *Offline* and *Back online*. After the first visit the game opens from the device's copy, online or not. WallSheep shows the last reading with its age when offline, or *Unavailable* if it has none.
