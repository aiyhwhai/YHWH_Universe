# Fleecefall cast: Blender sources

The pilots in `assets/fleecefall/sheep/` were built entirely from code in
Blender 5.3: no sculpting, no hand-painted textures. Wool is thousands of
instanced puffs, faces are built from a parametric mouth, teeth, tongue and
nose, and every accessory (horns, shades, chain, bolt, party hat, goggles,
helmet, cape, coat, hoodie, coins, tool belt, pack, lollipop, skateboard, and
the Wild Flock's bows, crystals, leaves, fins, flames, wings, moons, bolts,
coral and orbit rings) is a small generator. These files are the exact code that ran, kept as it ran: they only
define functions and data, so loading them changes nothing until you call a
builder.

| File | What it holds |
| --- | --- |
| `base.py` | Seven small helpers from the first GodSheep pass (colour conversion, wool puffs, curves, tori, modifier baking) and the bolt outline. They ran in Blender before the rest was written down as files, so they were rebuilt from the live session and checked to compile to the same bytecode as the originals |
| `godsheep_face.py` | The face builder every pilot shares: head shape, mouth cut, lips, teeth, gums, tongue (in or out), nose and philtrum |
| `cast.py` | Bodies, wool, hooves, ears, every accessory, the lineup stage (pedestals, sky, clouds, planets, rocket), portraits, and the GLB exporters for the hero and game versions |
| `cast_pilots.py` | One entry per pilot in `CAST`: colours, proportions, face settings and accessories for Party, Crazy, Cool, Astronaut, Engineer, Sunny, Candy, GodSheep and BeetjiceeSheep, the prop exporter for the Engineer's pack, and BeetjiceeSheep's own pieces (part 20): GodSheep's head without the horns, a logo-free hoodie with mint drawstrings, sleeve stripes and a kangaroo pocket, a gold chain with a star coin, and a big star coin held high |
| `wild_flock.py` | The twelve Wild Flock sheep (part 21), built with the same builder: coloured wool, dark faces and big glossy eyes, with colours taken from the game's own data (`fleecefall/src/models.js` and `src/wild.js`). Each has its element look: Bonbon's polka-dot bow, Sleet's ice crown, Berrybud's sprout and berries, Quartz's amethyst clusters, Kip's fins, Emberhorn's flame horns, Bumble's stripes, wings and antennae, Velvet's bat ears, fangs and wings, Lunelle's glowing crescent, Jolt's lightning horns, Coraline's coral antlers and shell clip, and Supernova's orbit ring with two planets. Also their two-row lineup, portraits and camera |
| `gallery.py` | The gallery pilots, numbers 21 to 100 of the hundred-character roster (part 26), built ten at a time on the same builder in the gallery's own look: light faces, big glossy eyes with two catchlights, long pink-lined ears, open smiles and one outfit each. Batch 1 (21 to 30): RocketSheep's glass bubble helmet, harness and toy rocket; Aureus' ram horns, wizard beard, crown of light, royal cape and little sun; Candy Sheep's heart shades, striped top hat, waistcoat, bow tie and two sweets; Golden GodSheep's pixel shades, gold horns, curls like flames and a blaze behind; Frost's beanie, goggles, puffer, snow pants and board; Bubble's scarf, leg warmers and soap bubble; Pepper's white quiff, race jacket, pants and helmet under the arm; Cotton's bob, headset, flight suit and glider wings; Nova's (Streak in Blender) swept hair, rainbow visor and chrome suit; Mochi's racing helmet, bunches, bubblegum, overalls and chequered flag. Also the gallery stage spot, test shots, portraits and exports, and `GLB_SPLIT`, the export step that keeps stripes and ridges crisp in the game models (see below) |
| `gallery_b2.py` | Gallery batch 2 (31 to 40), loaded after `gallery.py`: Blaze's swept horns, striped racing jacket and speed hull; Rally's headband, polo, pleated skirt, striped socks, racket and ball; WallSheep's powdered curls, monocle on a chain, pinstripe suit, cravat, gold coin and chart tablet (a plain star on the coin, no logos); Crown of Lyra's coral crown, patterned cape with tassels, satchel of scrolls, golden lyre, seashell and sea spray; Cinder Regent's flame curls, lava-rock horns with glowing grooves, gi, wrapped hooves and fireball; Rimewing's silver horns, ice-crystal wings, crystal collar and aurora; The Night Weaver's hood, horns hung with chains of stars, moon on the brow, cloak of moons and a woven constellation; Kumo's mask, gi, rope belt, scroll, long scarf, hoof wraps and paper cranes; Flint's ridged ram horns, white brows and beard, shaggy fleece and mail satchel; Pip's red scarf and bell |
| `quantize.mjs` | The last step for the web: 10-bit normals and 8-bit colours, positions untouched |

## Rebuilding

In Blender's Python console, with an output folder of your choice:

```python
import os
OUT = r"C:\path\to\output"            # renders go here, GLBs to OUT\glb
SRC = r"C:\path\to\YHWH_Universe\art\fleecefall\sheep"
for f in ("base.py", "godsheep_face.py", "cast.py", "cast_pilots.py", "wild_flock.py", "gallery.py", "gallery_b2.py"):
    exec(open(os.path.join(SRC, f), encoding="utf-8").read())

c_lineup_build()                       # all pilots, on the cast scene
c_stage_lineup()                       # the stage, lights and lineup camera
c_portraits(["God", "Party", "Crazy", "Cool", "Astro", "Engineer", "Sunny", "Candy"])
c_solo_shot("Beetjicee", "fleecefall-portrait-beetjicee-v1.png", zc=1.75, pct=100, samples=128)
for n in ("God", "Party", "Crazy", "Cool", "Astro", "Engineer", "Sunny", "Beetjicee"):
    g_export_game(n)                   # 16k triangles each, standing on y = 0
g_export_prop("Engineer", ("Jetpack", "Nozzles"), "pack", origin=(0.0, 0.553, 1.2))

w_build()                              # the Wild Flock, on the same stage
w_lineup_shot("fleecefall-wild-flock-lineup-v1.png", pct=100, samples=96)
w_portraits(FLOCK)                     # shows the flock and hides the starters
for n in FLOCK:
    g_export_game(n, target_tris=14000)
w_show("starters")                     # back to the starters' lineup

ga_build(batch=1)                      # gallery batch 1, parked out of the lineups
ga_shots(GAL_BATCH[1], tag="t1")       # a front and a three-quarter test shot each
GA_PZ.update({"Aureus": 1.70, "Goldgod": 1.70})
ga_portraits(GAL_BATCH[1])             # fleecefall-portrait-<id>-v1.png
ga_export(GAL_BATCH[1])                # OUT/glb/fleecefall-<id>-game.glb
ga_build(batch=2)                      # batch 2 the same way; gallery_b2.py already
ga_shots(GAL_BATCH[2], tag="t2")       # aims Pip's cameras lower (GA_PZ, GA_ZC)
ga_portraits(GAL_BATCH[2])
ga_export(GAL_BATCH[2])
g_cleanup()
```

Cycles bakes the shaded colours into vertex colours, so the GLBs need no
textures and use the shared material classes (matte, satin, gloss, metal and
emit, and glass for the one clear dome, RocketSheep's helmet; see the style
guide). A GPU helps: the bake switches Cycles to OptiX for the export and
switches it back after. The wardrobe portraits are the square from (60, 60) to
(1020, 1020) of each 1080 by 1350 portrait, scaled to 160 pixels and saved as
WebP at quality 80. Then, for each GLB:

```sh
node art/fleecefall/sheep/quantize.mjs OUT/glb/fleecefall-god-game.glb assets/fleecefall/sheep/god.glb god
node art/fleecefall/phone.mjs god                # its phone version, in assets/fleecefall/sheep/phone/
node tests/fleecefall-models.test.mjs --write   # refresh the ?v= versions in fleecefall/models.json
```

`art/fleecefall/phone.mjs` (build list K3) writes the lighter phone version of
every model the map lists, or only the files you name; phone mode loads those
instead. It keeps the nodes, materials and vertex colours, keeps faces, shades,
teeth, glows and thin pieces exact, and thins wool curls and big surfaces. Its
header says what to install and why each rule is there.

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
  triangles and 720 KB per pilot, 3,000 triangles and 80 KB for the pack. The
  starters use 16,000 triangles; the Wild Flock uses 14,000, about 480 KB each.
- Tail pieces that sit where the pack goes stay out of the game versions:
  Emberhorn's tail flame and Jolt's bolt tail (`GAME_DROP`). So do pieces that
  only work in a still: Golden GodSheep's blaze, Frost's snowboard, Bubble's
  soap bubbles, Blaze's speed hull, Crown of Lyra's sea spray, Rimewing's aurora
  and Kumo's paper cranes. The renders keep them.
- Slimming a pilot to 16,000 triangles melts colour patterns into blotches:
  the decimator moves vertices without looking at the baked colours. Patterns
  that matter are therefore made of faces in two materials (Blaze's jacket
  stripes are rows of faces, not a texture), and `GLB_SPLIT` names the parts
  whose material borders the export cuts apart before slimming: Blaze's jacket,
  sleeves and horn tips, Rally's skirt band, and the ridged horns of Cinder
  Regent, Rimewing and Flint. The decimator keeps an open border's line, so the
  stripes stay straight, and still thins the border, so the triangle count is
  the same. Use it for garments over the body and ridged horns, checked in
  three.js, and never for faces or ears, where a hairline gap between the
  two sides would show. The Night Weaver's dark horns stay whole, which keeps
  his phone copy inside its 14,000 triangles.
- Pip is built at 0.88 of the others' size, but the export measures each
  pilot from its own root, so his GLB has the common rig (head pivot, pack
  seat) and `fleecefall/models.json` gives him `scale` 0.51 (0.58 times 0.88).
- The gallery pilots are built away from the lineups (`GAL_SPOT`) and hidden
  there, so the starters' and the flock's renders stay as they were; for their
  own pictures they step to the middle of the stage, where the lights aim.

## Still to come

Gallery batches 3 to 8 (pilots 41 to 100); until each lands, those pilots fly
as placeholders in their own colours. The first cast's album-art Candy Sheep,
whose game export never shipped, gave way to the gallery's Candy Sheep (pilot
23): `gallery.py` redefines `CAST["Candy"]`, so once it is loaded the starters'
lineup shows the new Candy too. Outfits and helmets for the wardrobe come next.
