# Fleecefall universes

One game, four art directions. A player picks a universe in the pause menu
(*Universe*), or with `?universe=<id>` on the URL, and the game reloads in it.
The choice is a device setting (`localStorage["fleecefall.universe"]`, never
uploaded), like the graphics setting.

| id | Name | Style | What changes |
| --- | --- | --- | --- |
| `rocketsheep` | The RocketSheep | The original | Nothing: the game as built. Loads no extra code. |
| `cartoonsheep` | CartoonSheep | Cel-shaded | Toon ramp with two hard bands and a rim band, thick violet outlines from depth and colour edges that thin with distance, saturated flat colour, a bright day sky with cotton clouds, outlined cartoon puffs, Fredoka lettering and sticker-style buttons. Chibi pilots with giant eyes. |
| `hand-of-yhwh` | Hand of YHWH | Hand-drawn | Watercolour washes with wobbly light/shade edges, pigment granulation and pooling, pencil hatching in shade, an ink line that boils at 8 fps (still under reduced motion), paper grain, fibres and a warm vignette, a painted paper sky, ink-scribble puffs, Caveat and Patrick Hand lettering on an ink-wash sketchbook interface. Egg-shaped pilots with scribbled curls and stick legs. |
| `real-sheep` | The Real Sheep | Realistic 3D | Physical materials (fleece sheen, brushed and polished metal, clear-coated paint, wet eyes, glass), an image-based sky environment, AgX tone mapping, 4K soft shadows, bloom on hot parts, a gentle lens (vignette, corner fringe) and film grain, skies graded toward daylight, Inter lettering on a quiet frosted-glass overlay. Its pilots are half human, half sheep: they stand upright with human proportions, wear their lock-displaced fleece like a thick jumper over chest, shoulders and thighs, and have bare sheep-skin forearms and shins, hands with three fingers and a thumb tipped with hoof-horn nails, cloven hooves for feet, a sheep's muzzle and ears, ridged horns where the pilot has them, and forward-looking eyes with irises, brows and lips. They wear real clothes cut to that body: sleeves, trousers, skirts, hats that sit on the head. A pilot keeps more of its look's own colours than the graded land round it, so a red jacket reads as red. Ambient occlusion is baked in. |

## How it is built

- `fleecefall/src/universe.js`: the registry (ids, names, cards, blurbs), the
  choice (`chosenUniverse`, `chooseUniverse`) and `loadLook`, which imports
  `fleecefall/universes/<id>/look.js` only for the universe in use. If a pack
  fails to load, the game plays in The RocketSheep's look rather than not at
  all.
- `fleecefall/universes/look-common.js`: the shared machinery. A *restyler*
  swaps every mesh material once (cached per source material) for the
  universe's own, whether it came from a placeholder, a GLB or a material the
  game assigns while playing, and copies what the game reads and writes
  (colour, opacity, emissive ...). Blender materials carry their class in
  glTF `extras.ff_kind` (wool, skin, eye, horn, metal, gold, glass, glow, ink
  ...), so each universe shades each class its own way. A *finisher* draws
  the scene into an offscreen target (MSAA, depth texture) and finishes it in
  one full-screen pass; The Real Sheep adds a mip-chain bloom.
- `fleecefall/universes/<id>/look.js`: `createLook()` returns `attach`
  (lights, tone mapping, sky, stars), `render`, `resize`, `sky` and `fog`
  (each district keeps its mood, translated into the universe), `puff` (the
  particle sprite), `models` (its model map) and `portraits` (its wardrobe
  pictures). The two drawn looks fade their lines out with distance, and
  `fog` brings that fade in when a game sets a thick fog (Lowfold's Harbour
  Drop), so that nothing is outlined beyond what can be seen. Beyond 12 to
  28 m, Hand of YHWH's ink line also needs a step in depth (`ffStep`): flat
  ground seen at a low angle (the end of a long street, the sea) changes
  depth as fast as a rim does, and was inked solid before.
- `fleecefall/universes/<id>/look.css`: the interface skin, scoped to
  `html[data-universe="<id>"]`. Its two `@font-face` rules re-point the
  game's own font names, so every label changes with no other CSS.
- `fleecefall/universes/<id>/models.json`: the same stable model names as
  `fleecefall/models.json` (`ff.sheep.<look>`, `ff.pack`, `ff.rocket`,
  `ff.station.*`, `ff.island.kit`, `ff.piece.<id>`, `ff.landmark.<district>`,
  `ff.venue.<id>`), loaded on top of the game's map by `loadOverrides`, so
  the game swaps the art in with no code of its own. The rig contract is the
  same: pilots name their head node and pack seat, the rocket its paint and
  flame, the pad its twelve lights, venues their sign (`Venue_Top`); pieces
  and landmarks name their moving parts `spin`, `jet` and `cloth`. A pilot
  may name one more part by its node, and it joins the rig under that name:
  Sheep Devil's `tail` (`SheepDevil_Tail`, pivoted where it leaves the body).
  `swishTail(rig, t, stride, pace, still)` in `models.js` moves it, a lazy
  sway at rest and a wider flick in step with a run, held still under
  reduced motion; `player.js` calls it every frame, and it leaves a rig
  with no tail alone, so any loop that walks a pilot can call it too.
- The engine needs three hooks only: `createEngine(canvas, { look })`,
  `particles(scene, max, look)`, and `setSky`/`setFog` deferring to the look.

## Assets

Per universe, under `assets/fleecefall/universes/<id>/`: `models/` (152
GLBs: 101 pilots, the pack, rocket, pad, four stations, the island kit, 33
set pieces, 6 landmarks and 4 venues) and `sheep/` (101 wardrobe portraits).
The 81 roster pilots (IDs 21-101, `art/fleecefall/universes/pilots.json`,
copied from the character roster) are built from their written look, so a
new roster line becomes a model in all three styles. They are mapped as
`ff.sheep.<id>` before the wardrobe lists them; `make()` only asks for one
once the wardrobe offers it, and the portrait is `sheep/<id>.webp` (so the
wardrobe entry's `art` is its id).

A look is read in two steps. `parts.py` turns the sentence into pieces (a
racing helmet, striped overalls, a checkered flag, cherry blossom) and into
traits of the body: horns only where the look names them and of the kind it
names (a ram's curl, a bull's upswept pair, big, small, nubs, a shell
spiral, a Jacob sheep's four), a dark face or a white muzzle, closed eyes,
curls in two colours.
`wear.py` then builds each piece on whichever body the universe gives the
pilot, four-legged in CartoonSheep and Hand of YHWH, upright in The Real
Sheep: a hat sits on the head's own hat frame and hides the curls it covers,
a garment is cut to the fleece under it (with sleeves and legs, and with its
stripes, panels or tiles cut into the cloth), and what the pilot holds goes
to a hand or, on four legs, to the shoulder. What a look says is worked on
the cloth (gold peonies, white waves, moons, fleurs-de-lis, piping along an
edge, knotted buttons) is laid on the cut garment where rays from the front,
the sides and above land on it, so it shows on every body, and a cape is cut
to the garment under it, not to the fleece. What floats round a pilot
(petals, planets, a galaxy swirl, a leaf to glide under) and what it rides
(a board, a macaron, a lotus) is built too; a vehicle is not. The fleece
that the clothes hide is removed, and a pilot over its triangle budget has
its fleece thinned before anything else, so faces and clothes keep their
shape. The wording of the looks, and the gallery pictures they describe
(`docs/fleecefall/style/pilots-batch-*.jpg`), belong to the character
roster; when a look changes there, copy it into `pilots.json` and rebuild
that pilot.

Sheep Devil (pilot 101, `devil`, Lowfold's wool baron) is the one roster
pilot with a builder of his own, `devil()` in `sheep.py`: crimson fleece, a
dark face, yellow slit eyes under a scowl, tall black horns hooked in at the
tip, a black goatee, a black cape with a high gold-piped collar, a gold chain
with a bobbin of his own wool, and a whip tail with an arrowhead. The cape
lies over his back in CartoonSheep and Hand of YHWH and hangs from his
shoulders in The Real Sheep, where he stands upright like everyone else; the
pack sits on the cape. He is mapped as `ff.sheep.devil` with the usual rig
(`SheepDevil_Head`, a pack seat) and his tail as a part of its own
(`rig.tail`), which swishes as he stands and walks (`swishTail`), so
Lowfold can draw him as a pilot wherever a universe maps him and keep the
tail alive with the same call.
`assets/fleecefall/universes/cards/` holds the four switcher cards and
`fonts/` the four OFL fonts (see its README).

Everything is made in Blender 5.3 from the scripts in
[art/fleecefall/universes](../../art/fleecefall/universes/README.md). The
Golden Ram, Aureus, the kiosk, the Loom and the medals keep their shared
models and are restyled by each look's materials.

## Tests

`tests/fleecefall-universes.test.mjs` checks the registry and the choice,
each look's API and skin, and every model map: names the game makes, files
that exist at their cache version, triangle and size budgets, allowed glTF
extensions, rigs the game drives, a portrait for every pilot and a card for
every universe. After replacing GLBs run
`node tests/fleecefall-universes.test.mjs --write`.

It also checks that every material preset of The Real Sheep with a sheen
names its `sheenTint` (how far the sheen takes the surface's own colour, 1,
rather than white, 0). A sheen with no tint has a colour that is not a
number, which three.js draws as flat black: that is how every pilot's skin
went black there until the skin preset got its tint.
