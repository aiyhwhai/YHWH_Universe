# Fleecefall island art: Blender sources

The player's rocket, the home island's launch pad and its four other
stations in `assets/fleecefall/island/` were built from code in Blender 5.3
with the cast's helpers (`art/fleecefall/sheep/`). `rocket_pad.py` (part 22)
builds the rocket and pad on a scene of their own, "Fleecefall • Launch pad";
`stations.py` (part 23) builds the garage, trophy shelf, wardrobe and builder's
bench, each in a collection of its own, shown in a row on "Fleecefall • Home
stations"; `kit.py` (part 24) builds the island kit, the small things the game
scatters over every island's ground, on "Fleecefall • Island kit". All three
are kept as they ran: they only define functions and data, so loading one
changes nothing until you call a builder.

- **The rocket** (`ff.rocket`): a fat painted capsule with a red ogive nose, a
  gold collar and a glowing beacon, two purple belts with gold rivets, two
  chrome portholes with domed glass, the flock badge (a sheep's face in its
  wool), a purple hatch with a window and a gold handle, three swept red fins
  with yellow leading edges standing on steel feet, a steel engine bell, and
  the launch flame. About 12,400 triangles and 250 KB.
- **The launch pad** (`ff.station.pad`): a purple drum with its deck at the
  game's 0.28, a yellow hazard ring with dark chevrons, deck plates with seams,
  a blast grate, twelve deck lights in steel cups, and a lattice gantry with a
  yellow swing arm, a floodlight and a red beacon. About 9,500 triangles and
  270 KB.
- **The garage** (`ff.station.garage`): a little Quonset hangar on a violet
  plinth, cream walls under a red ribbed barrel roof, a violet roll-up door in
  its frame with a hazard sill, a yellow sign with a cog, chrome porthole
  windows, two gooseneck lamps, a roof vent, a stack of tyres, a fuel can, and
  a golden weathervane with a sheep riding the arrow. About 9,300 triangles
  and 290 KB.
- **The trophy shelf** (`ff.station.shelf`): a wooden cabinet on violet felt,
  boards at the game's heights with gold lips and warm strip lights under them,
  and a crest with a gold star in a laurel wreath. The game puts the medals on
  it. About 3,200 triangles and 120 KB.
- **The wardrobe** (`ff.station.wardrobe`): a lavender armoire on gold bun
  feet with an arched bonnet and a star finial, a tall oval mirror in a gold
  frame, a drawer, a pilot's helmet with a visor on one side and a striped
  scarf on the other. About 5,000 triangles and 145 KB.
- **The builder's bench** (`ff.station.bench`): a butcher-block workbench with
  a rocket blueprint, a rolled-up plan, a mallet and a model island on a stand,
  yarn balls and a toolbox on the lower shelf, and a little yellow crane with
  a crate on its hook. About 6,000 triangles and 190 KB.
- **The island kit** (`ff.island.kit`): ten pieces in one file. Three grass
  clumps (lush, short, and a tall one for the rim) of folded, curling blades;
  a daisy with sixteen rounded petals; a pink five-petal blossom; moonbells, an
  arching stem with three glowing bells for the night side of the sky; a
  cluster of three toadstools with glowing spots; and three faceted stones.
  About 1,800 triangles and 70 KB in all.
- **The stage** (renders only): a slice of the home island under the
  Fleecefall sky, with grass, pebbles, two planets, a star field and launch
  smoke. Two Wild Flock pilots can stand by the pad as instances of the cast
  (`r_guest`), at the game's scale.

The home island render (`s_island_shot`) borrows the four stations for the
launch pad scene as collection instances around the pad, clears the grass tufts
under them, fills the shelf with render-only medals (`s_build_medals`) and adds
three starters as guests.

## Rebuilding

After the cast scripts (see `art/fleecefall/sheep/README.md`; the Wild Flock
must be built for the guests), in Blender's Python console:

```python
exec(open(os.path.join(SRC, "..", "island", "rocket_pad.py"), encoding="utf-8").read())

r_build_rocket(); r_build_pad(); r_build_env()
r_guest("Bonbon", (-1.30, -3.06)); r_guest("Supernova", (3.24, 0.75))
r_shot("fleecefall-rocket-pad-v1.png", "hero", pct=100, samples=128)
r_shot("fleecefall-rocket-launch-v1.png", "launch", pct=100, samples=128)
r_shot("fleecefall-rocket-back-v1.png", "back", pct=100, samples=128)
r_export("rocket", "rocket", origin_z=R_TOP, targets={"Body": 12000})
r_export("pad", "pad", origin_z=0.0, targets={"Body": 8000})
g_cleanup()
```

For the stations, after the above:

```python
exec(open(os.path.join(SRC, "..", "island", "stations.py"), encoding="utf-8").read())

for st in ("garage", "shelf", "wardrobe", "bench"):
    globals()["s_build_" + st]()
s_build_medals(); s_lineup()
r_guest("Engineer", (4.6, 0.4), look=(1.0, -17.5)); r_guest("Party", (-3.9, -2.0), look=(1.0, -17.5))
r_guest("God", (-2.8, 2.4), look=(1.0, -17.5))
s_island_shot("fleecefall-home-island-v1.png", cam_loc=(1.0, -17.5, 5.8), tgt=(-0.2, 2.6, 1.3), lens=31.0)
for st in ("garage", "shelf", "wardrobe", "bench"):
    s_export(st)
```

The starters share the cast stage with the Wild Flock, so show them
(`w_show("starters")`) or unhide their parts for the render.

For the island kit, which needs only the cast's helpers:

```python
exec(open(os.path.join(SRC, "..", "island", "kit.py"), encoding="utf-8").read())

k_build()
k_preview("fleecefall-island-kit-v1.png", samples=96, res=(1920, 840))
k_export()                             # OUT\glb\fleecefall-island-kit-game.glb
```

Then, for each GLB:

```sh
node art/fleecefall/sheep/quantize.mjs OUT/glb/fleecefall-rocket-game.glb assets/fleecefall/island/rocket.glb rocket
node art/fleecefall/sheep/quantize.mjs OUT/glb/fleecefall-pad-game.glb assets/fleecefall/island/pad.glb pad
node art/fleecefall/sheep/quantize.mjs OUT/glb/fleecefall-garage-game.glb assets/fleecefall/island/garage.glb garage   # and shelf, wardrobe, bench
node art/fleecefall/sheep/quantize.mjs OUT/glb/fleecefall-island-kit-game.glb assets/fleecefall/island/kit.glb kit
node art/fleecefall/phone.mjs rocket pad garage shelf wardrobe bench   # phone versions, in assets/fleecefall/island/phone/
node tests/fleecefall-models.test.mjs --write   # refresh the ?v= versions in fleecefall/models.json
```

The island kit has no phone version: it is already light, and phone mode grows
half the meadow's grass instead.

## Conventions the game relies on

- Each GLB has a root (`Rocket_Root`, `Pad_Root`, `Garage_Root` ...) and one
  child per game node: `Rocket_Body` and `Rocket_Flame`; `Pad_Body` and
  `Pad_Light_0` to `Pad_Light_11`; `Garage_Body` and `Garage_Door`;
  `Shelf_Body`, `Wardrobe_Body` and `Bench_Body`. `fleecefall/models.json`
  names the moving ones under `rig`, so the game lights the flame and runs the
  deck lights as it did on the placeholders.
- The stations stand on y = 0 with their fronts facing +Z, the way the island
  turns them towards its centre, inside their colliders' footprints and under
  their labels. The trophy shelf's board tops sit at 0.15 + 0.66 per shelf,
  where `fillShelf` puts the medals.
- The rocket stands on y = 0 with its portholes facing +Z, in Blender metres,
  at scale 1, like the placeholder it replaces. The pad's deck top is at 0.28,
  the height of its collider.
- The hull bakes pure white into a material of its own, `FFH GLB paint`, which
  the game tints with the player's rocket paint (`"paint"` in the map entry).
  Every other colour is baked into vertex colours with the cast's material
  classes (matte, satin, gloss, metal and emit).
- The island kit has a root `Kit_Root` with one child per piece (`Kit_Clump_0`
  to `Kit_Clump_2`, `Kit_Daisy`, `Kit_Blossom`, `Kit_Moonbell`, `Kit_Shroom`,
  `Kit_Stone_0` to `Kit_Stone_2`), each standing on y = 0 at the origin in game
  units. The grass and stones carry only their shading in white-based vertex
  colours, so the game tints them with each island's tuft and stone colours;
  the flowers and toadstools keep their own. The game decides where they grow
  (`kitSpots` in `fleecefall/src/models.js`).
- Budgets, checked by `tests/fleecefall-models.test.mjs`: at most 14,000
  triangles and 320 KB each.
