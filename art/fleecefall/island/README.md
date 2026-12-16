# Fleecefall island art: Blender sources

The player's rocket and the home island's launch pad in
`assets/fleecefall/island/` were built from code in Blender 5.3 with the cast's
helpers (`art/fleecefall/sheep/`), on a scene of their own, "Fleecefall •
Launch pad". `rocket_pad.py` is part 22 of that work, kept as it ran: it only
defines functions and data, so loading it changes nothing until you call a
builder.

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
- **The stage** (renders only): a slice of the home island under the
  Fleecefall sky, with grass, pebbles, two planets, a star field and launch
  smoke. Two Wild Flock pilots can stand by the pad as instances of the cast
  (`r_guest`), at the game's scale.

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

Then, for each GLB:

```sh
node art/fleecefall/sheep/quantize.mjs OUT/glb/fleecefall-rocket-game.glb assets/fleecefall/island/rocket.glb rocket
node art/fleecefall/sheep/quantize.mjs OUT/glb/fleecefall-pad-game.glb assets/fleecefall/island/pad.glb pad
node tests/fleecefall-models.test.mjs --write   # refresh the ?v= versions in fleecefall/models.json
```

## Conventions the game relies on

- Each GLB has a root (`Rocket_Root`, `Pad_Root`) and one child per game node:
  `Rocket_Body` and `Rocket_Flame`; `Pad_Body` and `Pad_Light_0` to
  `Pad_Light_11`. `fleecefall/models.json` names those nodes under `rig`, so
  the game lights the flame and runs the deck lights as it did on the
  placeholders.
- The rocket stands on y = 0 with its portholes facing +Z, in Blender metres,
  at scale 1, like the placeholder it replaces. The pad's deck top is at 0.28,
  the height of its collider.
- The hull bakes pure white into a material of its own, `FFH GLB paint`, which
  the game tints with the player's rocket paint (`"paint"` in the map entry).
  Every other colour is baked into vertex colours with the cast's material
  classes (matte, satin, gloss, metal and emit).
- Budgets, checked by `tests/fleecefall-models.test.mjs`: at most 14,000
  triangles and 320 KB each.
