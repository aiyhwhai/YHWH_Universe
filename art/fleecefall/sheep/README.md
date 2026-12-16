# Fleecefall cast: Blender sources

The pilots in `assets/fleecefall/sheep/` were built entirely from code in
Blender 5.3: no sculpting, no hand-painted textures. Wool is thousands of
instanced puffs, faces are built from a parametric mouth, teeth, tongue and
nose, and every accessory (horns, shades, chain, bolt, party hat, goggles,
helmet, cape, coat, tool belt, pack, lollipop, skateboard) is a small
generator. These files are the exact code that ran, kept as it ran: they only
define functions and data, so loading them changes nothing until you call a
builder.

| File | What it holds |
| --- | --- |
| `base.py` | Seven small helpers from the first GodSheep pass (colour conversion, wool puffs, curves, tori, modifier baking) and the bolt outline. They ran in Blender before the rest was written down as files, so they were rebuilt from the live session and checked to compile to the same bytecode as the originals |
| `godsheep_face.py` | The face builder every pilot shares: head shape, mouth cut, lips, teeth, gums, tongue (in or out), nose and philtrum |
| `cast.py` | Bodies, wool, hooves, ears, every accessory, the lineup stage (pedestals, sky, clouds, planets, rocket), portraits, and the GLB exporters for the hero and game versions |
| `cast_pilots.py` | One entry per pilot in `CAST`: colours, proportions, face settings and accessories for Party, Crazy, Cool, Astronaut, Engineer, Sunny, Candy and GodSheep, plus the prop exporter for the Engineer's pack |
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
for n in ("God", "Party", "Crazy", "Cool", "Astro", "Engineer", "Sunny"):
    g_export_game(n)                   # 16k triangles each, standing on y = 0
g_export_prop("Engineer", ("Jetpack", "Nozzles"), "pack", origin=(0.0, 0.553, 1.2))
g_cleanup()
```

Cycles bakes the shaded colours into vertex colours, so the GLBs need no
textures and use five shared material classes (matte, satin, gloss, metal and
emit). A GPU helps: the bake switches Cycles to OptiX for the export and
switches it back after. Then, for each file:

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
  measured on the GLB. The Engineer wears his own pack, so his entry lists his
  nozzle exits instead (`rig.nozzles`).
- Budgets, checked by `tests/fleecefall-models.test.mjs`: at most 16,500
  triangles and 720 KB per pilot, 3,000 triangles and 80 KB for the pack.

## Still to come

BeetjiceeSheep (the clubhouse host) and the twelve Wild Flock sheep still use
the placeholder model. Candy Sheep is album art for now: her game export has
broken triangles after decimation and is not shipped.
