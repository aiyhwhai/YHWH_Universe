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
| `gallery_b3.py` | Gallery batch 3 (41 to 50), the island sports flock, loaded after `gallery_b2.py`: Mare's golden curls, hibiscus, zipped rash vest with a wave band, shorts, flame surfboard and breaking wave; Toru's teal fringe, pointed beard and ear hoop, leaf-print board shorts and striped surfboard; Slush's snowflake trapper hat with ear flaps, braided ties and pompoms, puffer snow jacket, cargo pants, snow boots, striped snowboard and grind rail; Solstice's bun with a snowflake pin, three-tier skating dress, lace-up skates and ice trail; Topspin's ram horns, sun visor, polo, shorts, striped socks, racket and ball; Clementine's braid in a ribbon, freckles and fierce brows, polo and pleated skirt, wristbands, racket and clay dust; Mint's pompadour, rolled-sleeve shirt, waistcoat, bow tie, trousers, cue and pool balls; Rose's rose-bud curls, cut-away tailcoat over a waistcoat, bow tie, boutonniere, baton cue and pool balls; Skippa's bucket hat, neck headphones, hoodie, baggy pants, knee pads and star skateboard; Gale's patched fleece, vented trail helmet, pushed-up goggles, panelled jersey, elbow and knee guards, gloves and mountain bike |
| `gallery_b4.py` | Gallery batch 4 (51 to 60), the racing and workshop flock, loaded after `gallery_b3.py`: Axle's striped ram horns, backwards red cap, bushy grey beard and handlebar moustache, grease smudges, olive jumpsuit open over a dark tee with rolled sleeves, a pocket of tools and a knotted belt, and a chrome wheel; Vinyl's lilac and mint curls, see-through pink safety goggles, hoop earrings, chequered tee, paint-splashed teal dungarees with brushes in the pocket, a roll of holographic wrap with a flame print, and flying paint drops; Drift's purple mane with a white streak, nub horns, purple race suit with a chequered yoke and arm bands, harness straps, chequered legs and steering wheel; Piston's cow-spotted fleece, face and ears, cream leather aviator cap with ear flaps and red stripes, amber goggles, blond fringe and long red scarf; Vesper's crimson waves and long plait tied in gold, brown fleece cuffs, black winner's suit with magenta panels piped in gold, laurel collar and thigh print, gold trophy and confetti; Wooldart's golden fleece and dark face, white racing helmet with an orange visor, gold wings at the ears and a gold bolt down the back; Manta's magenta fleece, dark mask round a white muzzle, silver nub horns, mirrored goggles pushed up, chest harness and wingsuit membranes with glowing vents; Halo's cream topknot, opaque gold visor with a blade at each temple, white armoured flight suit with a tinted breastplate, and the hover ring with thruster pods round the waist; Rivet's dark curls, cream ram horns, auburn fleece and side puffs, freckles, welding mask flipped up, navy shirt and rolled trousers, leather tool apron with stitching, and wrench; Tachyon's blown-glass blue fleece with glowing circuit traces, navy face, lime eyes and cheek marks, dark horns with lit tips, robot limbs and a trail of pixels. Also `ffh_class`, a material that names its own game class (see below) |
| `gallery_b5.py` | Gallery batch 5 (61 to 70), the ten new Wild Flock sheep of Fernlight Hollow and Tidewind Cove, loaded after `gallery_b4.py`. Each wears a star somewhere, the flock's mark: Sporeling's moss curls, big red toadstool cap with white spots, freckles, little mushrooms in the fleece and fern; Puddle's lilac and blue rain curls, lily-pad hat, mint muzzle, worried brows and tears, yellow umbrella, striped raindrop tail and falling drops; Bramble's cream fleece, brown face with a cream patch by one eye and fierce brows, twig antlers with two autumn leaves, pinecone back of brown scales, star pendant and acorns; Gloam's midnight curls with gold moons and stars, feathered antennae, cream ruff and leg tufts, luna-moth wings with eye spots and long tails, and a glowing star held in both hooves; Dune's sand curls in four swirls, striped spiral horns like shells, turquoise star gem, sand spray and pebbles; Nori's cloud-white fleece, navy mask round a white muzzle with a white blaze and gold star freckles, kelp sprouts on the head, kelp belt, smiling starfish and bubbles; Opaline's pearl fleece in six pastel tints, striped pearl spiral horns, swirl of curls, lashes and eye sparkles, ruffled collar, two strings of pearls with a pink star brooch, and the ribbed opal shell open behind her; Cumulus's fog-grey fleece and dark storm face, thundercloud overhead, white tuft on the brow, one eye shut and red cheeks blowing a gust of wind, a whirlwind in place of his legs with his hooves riding round in it, and blown leaves; Crackle's hatchling-green curls, leaf crest, mint nub horns, piece of eggshell for a hat, two little fangs, orange dragon wings, long curled tail with a gold tip, and the speckled egg he hatches from; Flicker's glowing yellow curls, dark face and limbs, star antennae, firefly wings in three tints, lantern tail, a spark on one hoof and a trail of lights. Also the helpers they share: surfaces of revolution with ripples, lobed and oak leaves, fronds, kelp ribbons, flat wind streams, curls under a hat's brim, and `acc_glow_wool`, a fleece with a faint glow of its own (see below) |
| `gallery_b6.py` | Gallery batch 6 (71 to 80), the heroes and adventurers, loaded after `gallery_b5.py`; the most dressed batch of the gallery: Kiri's swept white mane with a standing flick, dark ridged ram horns, stern brows, teal mask and long wind scarf, navy baggy trousers, knotted rope belt, mist and blown leaves; Tsubaki's two cloud buns with camellia bows, lashes, brown ear tips, wine dress with gold peonies, pink sash, two red folding fans and petals; Sumi's ink-patched fleece, striped ram horns, one ink-black ear, ink mark under one eye, navy kimono with white waves, gold obi, giant calligraphy brush and stroke of ink; Ryoku's mane of green curls, woolly brows, nub horns, cheek fluff, kung-fu jacket with knotted buttons and swirls, baggy white trousers, red knotted rope, wrapped forearms and ankles, and jade swirl; Lotus's topknot bound with a red cord, brow pearl, closed eyes, orange wrap robe with a red drape, jade prayer beads, palm orbs, lotus and petals; Orion's star mane, black bull horns, navy gi edged in silver with a plum panel, purple sash, silver bracers with four-pointed stars, puff tail and galaxy; Fernwick's bent ranger hat with a buckle, a feather and two leafy twigs, freckles, wind cape with gold sprigs and a leaf clasp, satchel of scrolls, brass compass and treasure map; Iona's pink ridged ram horns and curls, lashes, knight's plate in silver and blue with fleurs-de-lis, vambraces, greaves, red wind cape, winged sapphire brooch and round lily shield; Morel's bent wizard hat with moons, a gem and tassels, bushy brows, round gold spectacles (rims only, so his eyes stay clear), long beard and curled moustache, robe with a hem of moons, belt, open spellbook, moth of light and flying page; Zephyr's patched fleece and face, mane, leaf behind one ear, vest, wind scarf and leaf glider with dewdrops. Also the helpers they share (bands of cloth, tassels, gowns with a shaped hem, hanging sleeves, sashes, belts, wind capes, bent hats, motifs laid on a garment), the export's tidy step and the game colours (both below) |
| `lowfold.py` | Lowfold's pilot, number 101 (part 32), loaded after `gallery_b6.py`: Sheep Devil, the wool baron of Brimstone Mill, in the look the three art universes share (`art/fleecefall/universes/sheep.py`), built in the gallery's own style: crimson curls, a dark face with a smirk, yellow eyes with slit pupils under heavy lids and mean brows, tall glossy black horns hooked in at a round tip, a black goatee, a black cape with gold piping and a high collar, a gold chain with a bobbin of his own red wool for a medallion, a rolled contract with a wax seal in one hoof, and a whip tail that ends in an arrowhead. Also what came with him: slit eyes (`lf_slit_eyes`), a pilot's own copy of the wool for a deep fleece (`lf_rich_wool`) and game models with more moving parts than a head (`GLB_NODES`), all below |
| `gallery_b7.py` | Gallery batch 7 (81 to 90), the sweet shop and the band (part 33), loaded after `lowfold.py`, whose own-wool helper its deep fleeces use: Taffy's candy-floss curls, candy-cane ram horns, lashes, eye sparkles and freckles, two swirl lollipops and two wrapped sweets in her curls, mint overalls with rolled legs and peppermint buttons, and a ribbon of pulled taffy between her hooves; Sorbet's fleece in three scoops, waffle-cone hat on a cap of dripping icing with sprinkles, closed eyes, cherry earring, striped bow tie, puff tail, and a sundae in a footed glass with a wafer and two wafer rolls; Mac's ginger curls and long forelock, cap worn backwards with a tuft through its gap, bold brows, open bomber jacket with ribbing, wind scarf with two tails, the giant macaron he rides and two small ones with crumbs; Truffle's cocoa curls, striped ram horns, handlebar moustache, pleated toque, double-breasted chef's coat with chocolate buttons, neckerchief, balloon whisk, copper bowl of molten chocolate and a flung ribbon of chocolate; Boba's cream curls studded with tapioca pearls, tea leaf on a stem, lashes and eye sparkles, brown ears, a bubble-tea cup worn round the middle with cream swirls, pearls and a rolled rim, a fat straw and leaping tea; Pogo's red mop with tufts, ears standing up, cream muzzle patch on a brown face, closed eyes and two front teeth, striped sweatband, tracksuit jacket with a chest panel, a bolt and striped sleeves, striped trousers, and the pogo stick; Tempo's side-swept curls with a pink streak, eyes squeezed shut, tongue out, headphones, bomber jacket, DJ deck on a strap with a record, pads and knobs, and music notes; Riff's mohawk, ridged silver ram horns, closed eyes, ear rings, studded leather waistcoat, woolly legs and flying-V guitar; Aria's blonde curls and side lock, orchid, closed lilac lids with lashes, pearl drops and two strands of pearls, sequined gown with a belled hem, sash with a bow, wool cuffs, broadcast microphone on its stand and golden notes; Tambor's cream curls, gold star freckles, shako with a peak, a cord, a rosette and a rainbow plume, bandsman's tunic with buttons, cords, epaulettes and drum straps, marching snare drum with rope swags, two sticks and confetti. Also the helpers they share (a brown skin for the stage's bright light, a muzzle patch, music notes, striped bands and bows, a bomber jacket with a panel and striped sleeves, wool parts in colours of their own), the game-only settings and the per-pilot triangle count (both below) |
| `gallery_b8.py` | Gallery batch 8 (91 to 100), the islanders and the cosmic legends (part 34), loaded after `gallery_b7.py`: Postie's cream curls, wink and freckles, postal cap with a leather band, gold wings and a short peak, jacket with gold buttons and yellow piping, fringed scarf with two flying ends, mailbag of stamped letters, love letter with a heart and the paper plane he rides; Captain Brine's ridged horns, tricorn bound in gold with a plume of five feathers, eye patch, gold tooth, braided mint beard with beads, striped shirt, coat with gold edges and buttons, spyglass and treasure chest of coins and gems; Azulejo's golden face, curls painted with tile flowers, carnation, belled dress with tile flowers, sprigs and a wave at the hem, sash with a bow, lace shawl with gold flowers, a brooch and a long fringe, Portuguese guitar and falling petals; Kepler's round gold glasses, brown ear tips, capelet with gold constellations (Aries, the Northern Crown and the Little Dipper), scarf, bow tie with a star, brass telescope on a wooden tripod with a planet in its lens, and surprise marks; Orbit's screen face with pixel eyes and a smile, curls round the screen, riveted metal ears, spring antenna, egg-shaped shell, tool belt with a pouch, a spanner and a gear badge, bellows arms and legs, gripper hand, horseshoe-magnet hand with the nut it pulls, thruster hooves and their flames; Urze's swept horns, lashes, long fleece in hanging locks, locks behind the ears, woven collar with diamonds, brass bell, sprig of heather and heather tufts; Bram's patched Jacob fleece, white blaze and muzzle on a black face, two curled and two tall ridged horns, leather collar with a buckle and compass medallion; Saffron's ginger ringlets with white socks, blaze and muzzle, pricked ears, bandana with a patchwork bib (gingham, two flower prints, denim and a star) and two flying ends, lamb's tail, crocuses and butterfly; Onyx's black fleece and mane, great ridged horns, grey muzzle, and silk scarf with a knot, two tasselled ends and a long flying end; Astral Crown's galaxy hair (locks of curls, and curls webbed between them, running through seven colours and strewn with stars), indigo face with star freckles and a brow star, pearl horns with gold rings, a gold spine and tip beads, star crown with a halo, mantle with a colour ramp, a lining, gold trim and stars, heart breastplate with a gem, clasps and cords, gold bands, and three planets on two orbit rings. Also the helpers they share (a silk and a pearl material, a keyhole blaze, a wool palette by position for socks and patches, and for the stills a dark skin and a smooth edge to an ear's pink), their game-only settings, the game-only wool (`GA_GAME_SHAPE`) and two pilots' triangle counts (all below) |
| `headless.py` | The same scripts without Blender's window, on a machine with no graphics card and without the artist's Blender file: one command builds, shoots, renders or exports the pilots of a batch, or builds every pilot to show that the scripts still build together (see below). The game models of batches 7 and 8 were made this way |
| `coplanar.py` | Finds faces that share a plane, in built pilots and in game models (see "Faces in one plane" below) |
| `quantize.mjs` | The last step for the web: 10-bit normals and 8-bit colours, positions untouched |

## Rebuilding

In Blender's Python console, with an output folder of your choice:

```python
import os
OUT = r"C:\path\to\output"            # renders go here, GLBs to OUT\glb
SRC = r"C:\path\to\YHWH_Universe\art\fleecefall\sheep"
for f in ("base.py", "godsheep_face.py", "cast.py", "cast_pilots.py", "wild_flock.py", "gallery.py", "gallery_b2.py", "gallery_b3.py", "gallery_b4.py", "gallery_b5.py", "gallery_b6.py", "lowfold.py", "gallery_b7.py", "gallery_b8.py"):
    exec(open(os.path.join(SRC, f), encoding="utf-8").read())

c_test_stage()                         # the world's soft lilac light, and the first test rig
c_lineup_build()                       # all pilots, on the cast scene
c_stage_lineup()                       # the stage, lights and lineup camera (hides the rig, keeps the light)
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
ga_build(batch=3)                      # batch 3; gallery_b3.py raises the cameras for
ga_shots(GAL_BATCH[3], tag="t3")       # the pilots who stand on a board, a rail or skates
ga_portraits(GAL_BATCH[3])
ga_export(GAL_BATCH[3])
ga_build(batch=4)                      # batch 4, the racing and workshop flock
ga_shots(GAL_BATCH[4], tag="t4")
ga_portraits(GAL_BATCH[4])
ga_export(GAL_BATCH[4])
ga_build(batch=5)                      # batch 5, the ten new Wild Flock sheep;
ga_shots(GAL_BATCH[5], tag="t5")       # gallery_b5.py raises Cumulus's cameras
ga_portraits(GAL_BATCH[5])             # for the cloud over his head
ga_export(GAL_BATCH[5])
ga_build(batch=6)                      # batch 6, the heroes and adventurers
ga_shots(GAL_BATCH[6], tag="t6")
ga_portraits(GAL_BATCH[6])
ga_export(GAL_BATCH[6])                # builds each in its game colours, exports it,
                                       # and builds its portrait colours again
ga_build(batch="lowfold")              # Sheep Devil, pilot 101 (lowfold.py)
ga_shots(GAL_BATCH["lowfold"], tag="t101", sides=(0.0, 0.62, 3.14159, -1.5708))
ga_portraits(GAL_BATCH["lowfold"])     # lowfold.py raises his camera for the horns
ga_export(GAL_BATCH["lowfold"])        # his tail is a node of its own, Devil_Tail
ga_build(batch=7)                      # batch 7, the sweet shop and the band;
ga_shots(GAL_BATCH[7], tag="t7")       # gallery_b7.py aims five pilots' cameras
ga_portraits(GAL_BATCH[7])             # (GA_PZ) for a hat, a mohawk or a long gown
ga_export(GAL_BATCH[7])                # builds each with its game-only settings too
ga_build(batch=8)                      # batch 8, the islanders and the cosmic legends
ga_shots(GAL_BATCH[8], tag="t8")
ga_portraits(GAL_BATCH[8])             # gallery_b8.py aims every pilot's camera (GA_PZ)
ga_export(GAL_BATCH[8])                # the woolliest are built with their game wool too
g_cleanup()
```

Cycles bakes the shaded colours into vertex colours, so the GLBs need no
textures and use the shared material classes (matte, satin, gloss, metal and
emit, and glass for the two clear parts, RocketSheep's helmet dome and
Vinyl's safety goggles; see the style guide). A GPU helps: the bake switches Cycles to OptiX for the export and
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
teeth, glows and thin pieces exact, and thins wool curls and big surfaces
(Tachyon's glossy fleece too: wool is any material named `... fleece`). Its
header says what to install and why each rule is there.

### Without Blender's window

`headless.py` runs the same scripts with Blender as a Python module, on a
machine with no graphics card:

```sh
python3 -m venv venv && . venv/bin/activate && pip install bpy==5.3.1
python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch 7 --names Aria,Tambor --shots
python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch 7 --portraits --export
```

The scripts were written against the artist's own Blender file, and three
things in that file are made by no script here: the scene `Fleecefall •
GodSheep`, whose colour settings the cast scene copies; the compositor group
`FFH Comp G`, its bloom; and the four mouth materials every pilot shares.
`headless.py` makes stand-ins for them before it loads the scripts. The mouth
materials are made with the GodSheep build's own calls. The colour settings
and the bloom (`LOOK` and `BLOOM`) were read from the artist's file on 19
December 2026: AgX with the Punchy look at an exposure of -0.15, and a bloom
at threshold 0.9, strength 0.8 and size 0.7.

One step the artist's file once ran had been left out of the steps above and
of `headless.py`: `c_test_stage`, the first test rig. The stage build hides
its lamps and floor, but its world stays, a soft lilac light from all round,
and every picture from the artist's file has it. Without it a pilot comes out
darker, by about two levels in 255 in red and green and three to four in
blue, while the sky behind hardly changes. With it and the values above, the
scene these scripts build from nothing is the artist's scene: on the artist's
machine, in a new Blender session with only these scripts, full-size
portraits of Kiri, Sumi and Morel came out as the artist's own of them, 96
pixels in 100 equal and none more than two levels away. Rendered this way, on
a processor at half size and 32 samples, the same three agree with the
artist's, halved, to about one level (1.1 to 1.3 on average), with no offset
either way. Until then `headless.py` had neither the light nor the true
values: its look was fitted against test shots (exposure 0; bloom 0.8, 0.65
and 0.5), which made up for the missing light with a brighter picture.

Cycles and the compositor run on the processor there. On four cores a test
shot takes 20 to 30 seconds, a portrait 6 to 11 minutes and an export about
half a minute. A model exported twice on one machine holds the same triangles
(only their order in the file may differ). Against the artist's own exports,
six pilots of batch 6 exported this way have the same triangle counts and
99.2 to 100% of the same triangles: Sumi's are all the same, and the others
differ in about a hundred of sixteen thousand, where the slimming of a head
or a body chose differently. Part of that is the machine (Kiri's 106 differ
when only the scripts up to `gallery_b6.py` are loaded, too), and part is
the later scripts, whose export steps reach earlier pilots (Lotus is the
artist's triangle for triangle with the scripts up to `gallery_b6.py`, and
75 triangles away with all of them). So a pilot that has shipped keeps his
model: export him again only to change him, and compare the result with what
shipped.

The models of batches 7 and 8 were made this way, and at first their
portraits too, with the fitted values (Astral Crown's, with the most parts
and the most lights of its own, took 11 minutes). The portraits were then
rendered again on the artist's machine, in the scene described above (built
from nothing by these scripts, with the true values and the world's light),
about 8 seconds each on its graphics card, and the wardrobe portraits and the
batch pictures are cut from those.

A fourth thing has no stand-in: GodSheep's finished head, which he and
BeetjiceeSheep wear. Those two are built in the artist's file only.

A processor and a graphics card do not draw every picture alike: see "Faces
in one plane" below. `--coplanar` lists such faces for the pilots it builds.

### One namespace

The scripts run one after another in one namespace, so a name a later script
defines replaces an earlier script's. A later script extends an export step
that way on purpose (`ga_export`, `g_dup_game`, `GLB_KEEP`). By accident it
takes an earlier pilot's builder away, and that pilot no longer builds once
every script is loaded: batch 6's belt took the Engineer's `acc_belt`, batch
7's chest bolt GodSheep's `acc_bolt`, and batch 8's tassel and petals batch
6's `ga_tassel` and `acc_petals`, which stopped Kiri, Tsubaki, Sumi, Ryoku,
Lotus and Morel. What shipped was built before the later script existed and
is as it should be; the later builders have names of their own now
(`acc_buckle_belt`, `acc_chest_bolt`, `ga_fluted_tassel`,
`acc_carnation_petals`). Give a new builder, and a new palette or pose, a
name no earlier script has. Two checks keep it so:

```sh
node --test tests/fleecefall-art.test.mjs        # no name is shared by accident; needs no Blender
python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch all
```

The second builds every pilot but the two above, one at a time (about seven
minutes on four cores), and fails if one does not build. Run it after adding
a script.

## Conventions the game relies on

- Each pilot GLB has a root node named after the pilot with two children,
  `<Name>_Body` and `<Name>_Head`. The head node sits at the neck pivot, so the
  game can nod it.
- A pilot may have more moving parts. `GLB_NODES` in `lowfold.py` names them,
  node name to the endings of the parts that go in it: Sheep Devil's is
  `{'Tail': (' Tail',)}`, so his whip tail and its arrowhead are a third
  child, `Devil_Tail`. The part's builder says where the node hinges
  (`lf_arrow_tail` writes the tail's root on its object as `ffh_pivot`), the
  export puts the node's origin there, and the pilot's entry in
  `fleecefall/models.json` names the node (`"tail": "Devil_Tail"` in its
  `rig`), which is all the game needs to swish it (`swishTail` in
  `models.js`). A node's parts are slimmed at the same ratio as the head
  and the body, and the parts listed in `GLB_KEEP_PART` or `GLB_UNSUB` are
  kept as they are, in their node: all of his tail is, at 344 triangles. The
  phone copy keeps the nodes.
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
  and Kumo's paper cranes; and the island sports flock's boards and set pieces:
  Mare's surfboard and wave, Toru's surfboard, Slush's snowboard and rail,
  Solstice's ice trail, Clementine's clay dust, the pool balls round Mint and
  Rose, Skippa's skateboard and Gale's mountain bike; and from the racing and
  workshop flock, Axle's wheel, Vinyl's flying paint drops, Vesper's confetti
  and Tachyon's pixel trail; and from the new Wild Flock, Sporeling's fern,
  Puddle's falling raindrops, Bramble's acorns, Dune's sand spray and pebbles,
  Nori's bubbles, Opaline's opal shell, Cumulus's gust, leaves and the cloud's
  trailing puffs (which would make him three metres wide), Crackle's egg and
  shell bits, and Flicker's trail of lights; and from the heroes and
  adventurers, Kiri's mist and leaves, Tsubaki's petals and the gold edges of
  her bows, Sumi's stroke of ink, Ryoku's jade swirl, Lotus's orbs, lotus and
  petals, Orion's galaxy and puff tail (the tail sits where the pack goes),
  Fernwick's and Zephyr's blown leaves, the veins under Zephyr's glider, and
  Morel's moth and flying page; and from the sweet shop and the band, Sorbet's
  puff tail (it sits where the pack goes), the macaron Mac rides, the two
  small ones and their crumbs, Truffle's flung chocolate, Boba's leaping tea,
  Pogo's pogo stick, Tempo's and Aria's notes, the lower pole and the foot of
  Aria's microphone stand, and Tambor's confetti; and from the islanders and
  the cosmic legends, the paper plane Postie rides, Captain Brine's treasure
  chest, Azulejo's falling petals, Kepler's telescope, its tripod and his
  surprise marks, the nut flying to Orbit's magnet and his thrusters' flames,
  the heather at Urze's hooves, Saffron's crocuses and butterfly, and Astral
  Crown's planets and orbit rings. The renders keep them. A
  set piece made for the stills must sit inside the portrait's frame, which
  reaches about 1.1 m either side of the pilot, and never in front of the
  face: Mac's two flying macarons were first cut by the frame's
  edge. A
  pilot built standing on a board is lifted in Blender (`body.lift`); the
  export puts its hooves back on y = 0.
- The export also raises a model whose lowest point is under the ground, so
  nothing may hang below the hooves: Gloam's wing tails stop 9 cm above the
  ground for that reason. Cumulus has no legs to stand on: his whirlwind
  replaces them (`acc_twister` hides the legs and hooves and carries two
  small hooves round in the funnel), and its tip rests on y = 0.
- Slimming a pilot to 16,000 triangles melts colour patterns into blotches:
  the decimator moves vertices without looking at the baked colours. Patterns
  that matter are therefore made of faces in two materials (Blaze's jacket
  stripes are rows of faces, not a texture), and `GLB_SPLIT` names the parts
  whose material borders the export cuts apart before slimming: Blaze's jacket,
  sleeves and horn tips, Rally's skirt band, the ridged horns of Cinder
  Regent, Rimewing, Flint and Topspin, Mare's rash vest, Gale's jersey,
  Vinyl's chequered tee, Drift's and Vesper's race suits, Manta's wing
  membranes, Dune's and Opaline's striped shell horns, Gloam's and Flicker's
  wings, Puddle's raindrop tail, the bands of Cumulus's whirlwind, Sumi's and
  Iona's ridged horns, Iona's vambraces and greaves, Kiri's and Zephyr's
  scarves, the striped horns of Taffy, Truffle and Riff, Sorbet's bow tie and
  sundae, Mac's scarf, Pogo's tracksuit jacket and trousers, Postie's and
  Kepler's scarves, Captain Brine's striped shirt, Azulejo's dress, Urze's
  woven collar, the roll of Saffron's bandana, and the ridged horns of
  Captain Brine, Urze, Bram, Onyx and Astral Crown. The
  decimator keeps an open border's line, so the
  stripes stay straight, and still thins the border, so the triangle count is
  the same. Use it for garments over the body, ridged horns, wings and tails,
  checked in three.js, and never for faces or ears, where a hairline gap between the
  two sides would show. The Night Weaver's dark horns stay whole, which keeps
  his phone copy inside its 14,000 triangles.
- Small prints are one-sided decals laid on the surface under them (`ga_decal`
  in `gallery_b3.py`): the snowflakes on Slush's hat, the leaves on Toru's
  shorts, the vents on Gale's helmet and Clementine's freckles. They cost one
  face layer instead of a solid shell, and `GLB_KEEP` lists them, with the
  cues' small gold inlays, so the export keeps every one of their triangles.
  Batch 4 adds Axle's grease smudges, Piston's face and ear spots, Vinyl's
  paint splats and the flame on her wrap, Drift's leg checks, Vesper's laurel
  print, the painted cheek marks, the scratches on Rivet's mask, the stitching
  on her apron and Tachyon's circuit traces. Vinyl's chequered sleeve cuffs
  are kept whole too: at six triangles a check they are already as light as
  they can be. Batch 5 adds the spots on Sporeling's cap, Nori's blaze and
  star freckles and the sparkles in Opaline's eyes. Batch 6 adds the peonies
  on Tsubaki's dress, Sumi's ink mark, the swirls on Ryoku's jacket, the stars
  on Orion's bracers, the motifs on Fernwick's and Iona's capes, the trail and
  trees of Fernwick's map and his compass rose, Iona's fleurs-de-lis and the
  lily and gold of her shield, and Morel's moons and spellbook.
- Kept decals are paid for twice: every triangle the export keeps is taken
  from the rest of the pilot, and Iona's kept prints once took a third of her
  16,000. From batch 6 on the export tidies its copy of a pilot before
  slimming it (`g_dup_game` in `gallery_b6.py`, for the pilots in
  `GLB_TIDY`). Flat prints named in `GLB_SLIM` lose the faces they do not
  need (a limited dissolve at 6 degrees, which keeps their outline; a fleur
  goes from 1,248 triangles to 372). `GLB_KEEP_PART` keeps whole parts by
  their exact name: flat sheets with few faces that slimming would tear or
  fold (Tsubaki's fans, Fernwick's cape and map, Iona's cape and plate) and
  thin rims (Morel's spectacles). `GLB_UNSUB` un-subdivides a part built
  finer than the game needs and then keeps it: Zephyr's leaf glider goes from
  5,516 triangles to 1,414, and he keeps it in the game, where a pilot with
  both hooves up and nothing over them looked as if he were holding his ears.
  `GLB_LIFT` pushes a print a little off the skin (Zephyr's face patches, 9
  mm), because the slimmed face under it is no longer the surface it was
  laid on. Batch 7 keeps whole the small sweets and trims that slimming
  would melt: Taffy's swirl lollipops, wrapped sweets, peppermint buttons and
  ribbon of taffy, the lattice of Sorbet's cone, her sprinkles and cherries,
  Truffle's whisk wires and coat buttons, the cream swirls and the straw of
  Boba's cup, Pogo's sweatband and muzzle patch, Aria's orchid, microphone
  head, eyelids, lashes and pearls, and Tambor's plume, snare drum and jacket
  fringe. Batch 8 keeps whole the gold, the wings and the peak of Postie's
  cap, his stamps, the heart and folds of his love letter, his jacket's
  buttons and his scarf's fringe, Captain Brine's eye patch, plume, spyglass
  lens and coat buttons, the stars and lines of Kepler's constellations, the
  glint of his glasses and his scarf's fringe, the lights of Orbit's screen,
  his magnet and the vents of his panel, Bram's collar and medallion,
  Saffron's bandana and its star, the flying end of Onyx's scarf, Urze's
  fleece and her sprig of heather, Astral Crown's hair, cape, stars and
  gem, and the muzzles of Bram, Saffron and Onyx.
- The tidy step also builds each eye again for the game (`ga_game_eyes`).
  In the stills the iris, pupil and limbal ring are caps a fraction of a
  millimetre apart; slimming pressed them into each other and the eyes came
  out blotched. The game copy has them as coarse caps with wider gaps (rings
  at 1.014, 1.028 and 1.042 of the eye's radius, the lid at 1.066), kept
  whole: about 1,060 triangles a pilot, and a clean iris at any size.
- A deep colour has two values: the one in the portrait and a lighter game
  colour (`GA_GAME_COL` in `gallery_b6.py`, still colour to game colour, as
  written in the pilot's recipe). The stage's light is bright and soft, and
  the game's film curve darkens the middle tones and presses a deep, strong
  colour down to near black, so one value cannot serve both (the style guide's
  lighting section has the rule and the numbers). `ga_export` builds a pilot
  with game colours in them (`ga_game_build`), writes the game model, and
  builds the portrait colours again; `ga_recolour` swaps the colours in a
  copy of the recipe, in its palettes and in what its palette functions hand
  back, and the export reports any game colour the recipe never used. A
  garment's default colour has to be written in the recipe to have a game
  colour (Tsubaki's dress). Batch 7's are in `gallery_b7.py`: the four brown
  faces (Pogo, Riff, Aria, Tambor), Truffle's cocoa fleece and the chocolate
  in his bowl, Boba's tea and ears, Tempo's jacket, Riff's vest, Aria's gown
  and orchid, and Tambor's tunic, shako and drum. Batch 8's are in
  `gallery_b8.py`: Bram's black face, dark patches and horns, Saffron's
  ginger wool, face and bandana roll, all of Onyx (wool, face, muzzle, nose
  and horns), and Astral Crown's indigo face. Azulejo's are for a strong
  colour, not a deep one: the stage bleaches that too, and her golden face
  came out pale butter, so the stills take a deeper gold for her face, its
  muzzle and the top of her guitar and a deeper red for her cheek marks, and
  her game colours are her colour row's own. A colour that is a
  builder's default, or one a builder mixes, is not reached by the table:
  Astral Crown's galaxy hair and cape and Onyx's scarf take their game
  colours as game-only arguments instead (next but one).
- A brown face needs its own skin in the stills (`BROWN_SKIN` in
  `gallery_b7.py`): deeper and warmer than its colour row, which the stage's
  bright light washes out to grey, and with little of the skin's white sheen
  (0.10), which lays a grey veil over a dark colour. Closed eyes on it take a
  near-black line (`rim='#1E100C'`), so they still read.
- A pilot can be built differently for the game than for its portrait
  (`GA_GAME_ACC` in `gallery_b7.py`: pilot, accessory, and the arguments to
  add to that accessory's in the recipe). `ga_game_build` builds the pilot
  with them for the export and the portrait's build comes back after it, as
  for game colours. Four pilots use it. Aria's pearls are balls of few faces
  in the game (icospheres of one subdivision) and Truffle's coat buttons are 8
  by 4 segments, both kept whole: slimmed with the rest they came out as
  pebbles and rough diamonds. Taffy's swirl lollipops and wrapped sweets are
  built with fewer segments. Pogo's cream muzzle is a part of its own (next).
  Nine of batch 8 use it, most of them for lighter parts: buttons of 8 by 4
  segments on Postie's jacket and Captain Brine's coat, the fringes of
  Postie's and Kepler's scarves (four fat pegs to an end), the tile paint on
  Azulejo's curls and dress and the flowers of her shawl drawn with fewer
  faces, Urze's fleece, collar and sprig of heather, Bram's and Saffron's
  blazes and Bram's collar, Saffron's patchwork bib on a grid twice as
  coarse, Onyx's mane and scarf, and Astral Crown's hair, horns, crown,
  mantle and breastplate. A material can change with it too: the game's copy
  of Onyx's scarf is a lighter gold with no metal in it, because the bake
  keeps only what a surface scatters, and a silk that is mostly metal bakes
  to brown; and the game's sprig of heather takes lighter tones.
- Look at every game model once at twice the usual size. Three faults of
  batch 8 showed only there, each a small part slimmed with the rest: coat
  buttons came out as rough diamonds (now kept whole, like Truffle's), the
  fringe of a scarf as needles, and Urze's sprig of heather, forty little
  blossoms on three stems, as a scatter of dark chips. The cure is the same
  each time: build the part for the game from a few pieces of few faces
  (pegs of four sides; five blossoms of twenty faces to a spike) and keep
  it whole.
- A woolly pilot can have fewer, larger curls in the game (`GA_GAME_SHAPE`
  in `gallery_b8.py`: pilot, then the part of the recipe, `body` or `head`,
  and the settings to change in it; `ga_game_build` there puts them in for
  the export and takes them out again). The export slims every part that is
  not kept by one shared ratio, and a woolly pilot is slimmed to about a
  tenth (the five of batch 8 have 119,000 to 142,000 triangles before it),
  so a curl of 80 faces comes out as a shard of five or six. Fewer and
  larger curls leave each curl enough faces to stay round, and cost fewer
  bytes: a shard's corners share no vertices, so a model full of shards is
  large for its triangles. Urze, Bram, Saffron, Onyx and Astral Crown use
  it.
- A coat of long locks or a mane of big curls is kept whole and built coarse
  for the game (`lite=True`): Urze's fleece is three long curls to a lock,
  each an icosphere of one subdivision stretched to twice its width, and
  Astral Crown's galaxy hair is one-subdivision curls a quarter larger and
  twice as far apart. Slimmed with the rest they came out as hanging
  splinters.
- A hard edge between two colours on a face needs a part of its own in the
  game. The skin's colours are a ramp in its shader; the export bakes them to
  the corners of the face's triangles, and a face slimmed to its share of
  16,000 has triangles too large to hold a line. Pogo's cream muzzle on a
  brown face came out as a jagged blotch, and a softer ramp only washed the
  brown out. So `acc_muzzle_patch(shell=True)` gives the game model a face in
  one colour and lays the muzzle over it as a thin skin: the face's own
  surface, cut cleanly along the middle of the ramp, lifted 8 mm, slimmed to
  0.3 of its faces and kept whole (`GLB_KEEP_PART`). The portrait keeps the
  shader's ramp, which is smoother up close.
- A pilot can have a triangle count of its own (`GA_EXPORT_TRIS` in
  `gallery_b7.py`). `phone.mjs` keeps every glossy part whole, and Taffy
  wears a good many glossy sweets: at 16,000 triangles and with her sweets
  at their full detail her phone copy came to 14,336 triangles, over its
  14,000. Her game model is exported at 15,300 with the lighter sweets, and
  her phone copy is 13,410. Urze and Astral Crown have one too
  (`gallery_b8.py`): `phone.mjs` holds each piece to a quarter of its own
  thickness, so it cannot slim a model made of many small pieces, the locks
  of a fleece or the curls and stars of a head of hair, and at 16,000 their
  phone copies came out over the budget (14,147 triangles and 526 KB, and
  14,050 triangles). Small stars are cheap to make lighter first: a
  four-pointed star with six points to a side is 92 triangles, and with two
  it is 28 and looks the same at the size of a freckle.
- A garment worn under another stops behind the outer one's belt or hem and
  sits 2 cm inside it (Vinyl's tee under her dungarees). Slimming moves both
  surfaces, and a layer only 1 cm inside shows through in white slivers.
- A deep, strong fleece needs its own wool in the stills. The shared wool
  material has a white sheen (weight 0.75), which is what makes a pastel
  fleece soft, and it frosts a crimson one pink however dark the palette:
  three darker palettes barely moved Sheep Devil's. `lf_rich_wool` in
  `lowfold.py` gives a pilot its own copy of the wool with a low sheen in the
  fleece's own hue (0.18, tinted red, for his curls; a second copy in ink for
  his goatee) and leaves the shared material alone. The game model is not
  affected: the export bakes the colour, not the sheen. Four of batch 8 use
  it: Onyx's black fleece (0.14; with the shared wool it was charcoal grey),
  Saffron's ginger (0.22; it was salmon pink), Bram's whole fleece for the
  sake of its dark brown patches (0.18, tinted cream) and Astral Crown's
  galaxy hair and head wool only (0.22), while her cream fleece keeps the
  shared wool.
- A black face needs more than a dark colour in the stills. A dark skin
  shows little of its own colour, so what the eye sees on it is the mirror
  of the stage's two rim lights: a black patch reads lilac on one cheek and
  blue on the other, and a darker base colour changes nothing (Bram's read
  the same at `#2A2228` and at `#1E181C`). `acc_dark_skin` in
  `gallery_b8.py` ties the skin's specular level to the face's own colour
  ramp: none where the face is dark, the usual 0.5 where it has the
  muzzle's white. Halving the level does not do it, because what shows is
  the reflection at grazing angles, and that stays until the level is next
  to nothing. Bram and Onyx use it. The game is not affected.
- A silk that faces the key light turns cream however gold its colour, as
  long as the colour is in what the cloth scatters. `ga_silk` makes Onyx's
  scarf mostly metal (0.85), which puts the colour in its reflection, where
  a bright light deepens a gold instead of bleaching it. The game's copy
  cannot be metal (the bake would leave it brown), so it is a lighter gold
  with none, as a game-only argument.
- The pink inside of an ear is painted face by face, and on a big ear held
  up to the camera the edge shows as steps. `acc_ear_blend` gives Saffron's
  pricked ears one material in which the pink is a smooth function of the
  place on the ear: the same border, softened over a centimetre. It is for
  the stills only (`on=False` in the game, whose export reads the painted
  faces).
- Lights of a pilot's own add up in the bloom. Astral Crown wears a good
  many (the stars in her hair and on her cape, her crown's star and halo,
  her brow star and her gem): at strengths of 2 to 3 they laid a haze over
  her whole portrait, and at 1.4 to 1.7 they still read as lit and the
  picture keeps its depth.
- How far the bloom reaches depends on the size of the render, so a dark
  part in front of the bright stage reads lighter or darker in a test than
  in the portrait. Blender builds the bloom from a whole number of halvings
  of the picture, and that number goes up by one where the picture's short
  side, times the glare's size (0.7 in the artist's scene), passes a power
  of two: at 366 px (34% of a portrait) and at 732 px (68%). Each step
  doubles the reach, and between two steps the reach is a fixed count of
  pixels, so the smaller picture shows more of it. Onyx's chest read 61, 42,
  54 at 33% and 82, 63, 80 at 35%; 78, 59, 74 at 40%, 70, 51, 65 at 50% and
  58, 40, 51 at 67%; 79, 60, 76 at 69%; and 67, 49, 62 in his full-size
  portrait (the sizes rendered on a processor at 32 samples, the portrait on
  a graphics card at 128). Judge how dark a dark part is, and check a
  finished portrait against a fresh render, at half size
  (`ga_portraits(names, ver='chk', samples=32, pct=50)`), where the reach is
  the same share of the picture as at full size: his chest is three levels
  from the portrait there, and up to eighteen at the other sizes. The test
  shots (`ga_shots`, 40%) show shape and colour, not that.
- Eyes with a shape of their own keep it in the game. `ga_game_eyes` builds
  a round pupil; Sheep Devil's slit is named `Slit`, not `Pupil`, and
  `lowfold.py` moves it out to the game pupil's gap and keeps it whole. His
  eyeballs carry a little light of their own (0.32, just over the 0.3 at
  which a part becomes an emit material), so the game shows them lit at
  night.
- A cape hangs from the collar over the place the pack is seated, so the
  pack sits on the cape: measure `rig.pack` on the finished GLB as for any
  pilot (the cape is then the back's deepest point), and keep collar and cape
  from flaring out behind the back's centre line there. A tail that swings
  is measured at the ends of its swing, on the GLB (0.46 rad either way and
  0.1 of roll, the most `swishTail` turns it): his clears the arm, the cape
  and the wool by 5 cm or more and the ground by 11 cm.
- A pilot's own material can name its game class with the custom property
  `ffh_class` (`gallery_b4.py`). Tachyon's blown-glass fleece is `gloss
  fleece`: as shiny as gloss, and wool by its name, so the game's fleece dye
  colours it and `phone.mjs` thins it like other wool. A named class needs a
  value of its own (this one's roughness is 0.12, a little glassier than
  gloss): `quantize.mjs` merges materials that are equal, whatever their names.
  Opaline's pearl fleece is the second gloss fleece (`acc_glass_wool`, from
  `gallery_b4.py`, with her own tints).
- A fleece may glow a little in the renders and still be plain wool in the
  game. Flicker's yellow goes tan under the stage's pink and lilac light, so
  `acc_glow_wool` (`gallery_b5.py`) gives him his own copy of the wool
  material with an emission of 0.28. The export bakes only a material's
  colour and calls it a glow from 0.3 up, so his fleece stays matte in the
  game, where the dye and the phone copies treat it as wool. Keep such a
  glow under 0.3.
- Pip is built at 0.88 of the others' size, but the export measures each
  pilot from its own root, so his GLB has the common rig (head pivot, pack
  seat) and `fleecefall/models.json` gives him `scale` 0.51 (0.58 times 0.88).
- The gallery pilots are built away from the lineups (`GAL_SPOT`) and hidden
  there, so the starters' and the flock's renders stay as they were; for their
  own pictures they step to the middle of the stage, where the lights aim.

## Faces in one plane

Two faces that lie in one plane, face the same way and overlap are drawn as
either one, and nothing settles which. In a still, Cycles on a processor and
on a graphics card choose differently, and one face may shade the other; in
the game the two flicker as the camera moves (z-fighting). It is easily
built: two boxes of one thickness that cross, two prints at one height over
a sheet, two wings in one plane.

Batches 7 and 8 had such props. They came to light when their portraits were
rendered a second time, on the artist's graphics card, and compared with the
processor's:

| Prop | What shared a plane | What it looked like | Now |
| --- | --- | --- | --- |
| Tempo's and Aria's notes | the faces of a beam or a flag and of the stems, all of one thickness | dark patches at the crossings on a processor, none on the card | a beam is thicker than its stems and reaches past them, and their tops end inside it; a flag is thinner and starts inside its stem |
| Captain Brine's chest | the gold straps and the gold bands they cross | a wedge of shade on the card, none on a processor | the straps stand proud of the bands |
| Postie's paper plane | the stripes, the dashes and the fold lines, printed at one height | the two machines drew the stripes differently | three layers: fold lines, dashes, stripes |
| Saffron's butterfly | the fore wing and the hind wing | the orange edge of one broke up over the other, on both machines | the hind wing lies a little under the fore wing |
| Sorbet's wafer | the lines one way and the lines the other way, where they cross | nothing a portrait showed | the lines one way stand over the others |
| Orbit's flames and ear screws | the flat tops of the three flames; the two slots of a cross | nothing a portrait showed | each inner flame starts lower; one slot is deeper |

The cure is a real step, a millimetre or more, or one part that ends inside
the other. A step of a few hundredths of a millimetre serves a render and
not the game, whose depth buffer tells faces apart less finely the further
away they are (with 24 bits and the game's near plane of 0.1, about 0.06 mm
at 10 metres and 0.24 mm at 20).

`coplanar.py` finds such faces:

```sh
python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch 8 --names Saffron,Postie --coplanar
python3 art/fleecefall/sheep/coplanar.py assets/fleecefall/sheep/*.glb
```

The first builds pilots and lists the overlaps between their parts as they
are rendered, by part and material, with the place of the largest in the
pilot's own space. In Blender's own console, with this folder on `sys.path`,
it is `import coplanar; coplanar.pilot_report(globals(), ["Saffron"])`. Two
triangles count when their normals agree to 0.002, every corner of each lies
within 0.02 mm of the other's plane, and they reach more than 0.1 mm into
each other. Faces that meet back to back (a box standing on a box) are not
listed: they face opposite ways, and neither can be seen.

The second reads game models and needs numpy and nothing else. It allows 0.1
mm between the planes (`--gap-mm=`), and tells one colour over itself, which
costs triangles and shows nothing, from two colours (more than 0.06 apart,
`--colour-step=`), which a player can see.

Read a list with the picture beside it: an overlap no camera can reach (the
back of a star against its plate) does no harm. What the two find in all 101
pilots today (19 December 2026):

- Game models: Pepper's check squares share their ledges (27.25 cm² in
  black and white, strips 8 mm deep, too small to see). Nothing else over
  0.05 cm². The check's first find was Morel's open book: its brass corners
  lay in the plane of the cover (208.5 cm², and 38 in the phone copy) and
  flickered between brass and brown up close, and his portrait showed no
  brass there at all. It was so in his builder (`acc_spellbook`). The
  corners now wrap the board, 3 mm proud of it, and his model was exported
  again: the picture below shows two of them in the game's renderer, before
  and after. His moth's hind wings, which lay in the plane of the fore
  wings (42 cm² of one material over itself, stills only), sit 4 mm under
  them now.
- Stills, two materials: besides Pepper's, Rally's three headband stripes
  overlap their neighbours by a strip under 3 mm (304 cm² round the whole
  band), and the bright cores of the lightning bolts of Jolt (41 cm²) and
  GodSheep (14 cm²) lie in the faces of the bolts. Their portraits, from the
  artist's card, are clean.
- Stills, one material over itself: Weaver's star chains (75 cm²) and cape
  trim (26), Solstice's skate laces (29) and snowflake pin (14), Bram's
  medallion star (20, its back, against the disc), Aureus's cape trim (17),
  Goldgod's pixel shades (16), Riff's guitar (14, its back, against his
  body), Flicker's wing veins (13), Mochi's flower (4), and about thirty
  more under 3 cm² (the seam of a sash or a belt, tools in a pocket). The
  card draws these clean; a processor may shade one face by the other, as
  it did with the notes. Give such a prop a real step when its builder is
  next changed, and render its portrait again.

![The brass corners of Morel's book in the game's renderer: flickering stripes where corner and cover share a plane, and clean brass once the corner stands proud](../../../docs/fleecefall/style/faces-in-one-plane.jpg)

The older game models' eyes are a different fault, which this check does not
look for: there the iris and the pupil are curved caps that slimming pressed
through each other (see `ga_game_eyes` above). Batches 6 to 8 have the eyes
built again for the game; the starters, the flock and batches 1 to 5 are to
be exported again with them.

## Still to come

All hundred gallery pilots and Sheep Devil are in. The first cast's album-art Candy Sheep,
whose game export never shipped, gave way to the gallery's Candy Sheep (pilot
23): `gallery.py` redefines `CAST["Candy"]`, so once it is loaded the starters'
lineup shows the new Candy too. Outfits and helmets for the wardrobe come next.
