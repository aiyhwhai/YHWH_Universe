# Fleecefall cast: Blender sources

The pilots in `assets/fleecefall/sheep/` were built entirely from code in
Blender 5.3: no sculpting, no hand-painted textures. Wool is thousands of
instanced puffs, faces are built from a parametric mouth, teeth, tongue and
nose, and every accessory (horns, shades, chain, bolt, party hat, goggles,
helmet, cape, coat, hoodie, coins, tool belt, pack, lollipop, skateboard) is a
small generator. These files are the exact code that ran, kept as it ran: they only
define functions and data, so loading them changes nothing until you call a
builder.

| File | What it holds |
| --- | --- |
| `base.py` | Seven small helpers from the first GodSheep pass (colour conversion, wool puffs, curves, tori, modifier baking) and the bolt outline. They ran in Blender before the rest was written down as files, so they were rebuilt from the live session and checked to compile to the same bytecode as the originals |
| `godsheep_face.py` | The face builder every pilot shares: head shape, mouth cut, lips, teeth, gums, tongue (in or out), nose and philtrum |
| `cast.py` | Bodies, wool, hooves, ears, every accessory, the lineup stage (pedestals, sky, clouds, planets, rocket), portraits, and the GLB exporters for the hero and game versions |
| `cast_pilots.py` | One entry per pilot in `CAST`: colours, proportions, face settings and accessories for Party, Crazy, Cool, Astronaut, Engineer, Sunny, Candy, GodSheep and BeetjiceeSheep, the prop exporter for the Engineer's pack, and BeetjiceeSheep's own pieces (part 20): GodSheep's head without the horns, a logo-free hoodie with mint drawstrings, sleeve stripes and a kangaroo pocket, a gold chain with a star coin, and a big star coin held high |
| `quantize.mjs` | The last step for the web: 10-bit normals and 8-bit colours, positions untouched |

## Rebuilding

In Blender's Python console, with an output folder of your choice:

```python
import os
OUT = r"C:\path\to\output"            # renders go here, GLBs to OUT\glb
SRC = r"C:\path\to\YHWH_Universe\art\fleecefall\sheep"
for f in ("base.py", "godsheep_face.py", "cast.py", "cast_pilots.py"):
    exec(open(os.path.join(SRC, f), encoding="utf-8").read())

c_lineup_build()                       # all pilots, on the cast scene
c_stage_lineup()                       # the stage, lights and lineup camera
c_portraits(["God", "Party", "Crazy", "Cool", "Astro", "Engineer", "Sunny", "Candy"])
c_solo_shot("Beetjicee", "fleecefall-portrait-beetjicee-v1.png", zc=1.75, pct=100, samples=128)
for n in ("God", "Party", "Crazy", "Cool", "Astro", "Engineer", "Sunny", "Beetjicee"):
    g_export_game(n)                   # 16k triangles each, standing on y = 0
g_export_prop("Engineer", ("Jetpack", "Nozzles"), "pack", origin=(0.0, 0.553, 1.2))
g_cleanup()
```

Cycles bakes the shaded colours into vertex colours, so the GLBs need no
textures and use five shared material classes (matte, satin, gloss, metal and
emit). A GPU helps: the bake switches Cycles to OptiX for the export and
switches it back after. The wardrobe portraits are the square from (60, 60) to
(1020, 1020) of each 1080 by 1350 portrait, scaled to 160 pixels and saved as
WebP at quality 80. Then, for each GLB:

```sh
node art/fleecefall/sheep/quantize.mjs OUT/glb/fleecefall-god-game.glb assets/fleecefall/sheep/god.glb god
node tests/fleecefall-models.test.mjs --write   # refresh the ?v= versions in fleecefall/models.json
```

## Conventions the game relies on

- Each pilot GLB has a root node named after the pilot with two children,
  `<Name>_Body` and `<Name>_Head`. The head node sits at the neck pivot, so the
  game can nod it.
- The pilot faces +Z, stands on y = 0, and is in Blender metres. The game scales
  it with `scale` in `fleecefall/models.json`.
- The pack's origin is the middle of the face that rests on the wool; its back
  is -Z. Each pilot entry says where that face sits on its back (`rig.pack`),
  measured on the GLB: the back's deepest point between y = 0.85 and 1.45
  (|x| < 0.3), moved 0.16 forward so the pack sinks into the wool or the
  hoodie. The Engineer already wears the pack, so that entry lists the nozzle
  exits instead (`rig.nozzles`).
- Budgets, checked by `tests/fleecefall-models.test.mjs`: at most 16,500
  triangles and 720 KB per pilot, 3,000 triangles and 80 KB for the pack.

## Still to come

The twelve Wild Flock sheep still use the placeholder model. Candy Sheep is
album art for now: its game export has broken triangles after decimation and
is not shipped.
