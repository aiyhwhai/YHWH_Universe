# RocketSheep Fleecefall style guide

Build list A9 (art and UI style guide) and I4 (style guide from the test). It
turns the look in the design document into rules a modeller, a UI change or a
reviewer can check: soft, chunky shapes with rounded bevels, bright pastel
colour against a deep night sky, strong rim light, colour from materials and
gradients with no textures, and silhouettes that read from across the sky.

The rules are written from the look the game ships today: the twenty pilots,
the pack, the rocket, the launch pad, the four stations, the island kit and the
island underside.
The island HUD is the first screen built entirely from it. Fred's sign-off on
the look (I3) can still change a rule; when it does, change the token or the
board here and the tests follow.

`tests/fleecefall-style.test.mjs` keeps the game to this guide. It fails when
the HUD uses a colour that is not a token, when HUD or panel text drops below
its contrast ratio, when a model uses a material outside the eight classes, when
a token here and in `fleecefall/fleecefall.css` disagree, or when the palette
and icon sheets below are stale.

## Shapes

![The shape rules, rendered in Blender with the game's lights](style/shapes.jpg)

- **Big, medium, small.** Every model has one big mass that gives its
  silhouette, two or three medium forms, and small details only where the
  camera gets close: faces, hooves, buttons, lights.
- **Round every outside edge.** The corner radius is about a tenth of the
  part's shortest side (8 to 15%), never less than 1 cm in Blender metres,
  with 2 or 3 segments. A hairline bevel still reads sharp on a phone.
  `s_box` in `art/fleecefall/island/stations.py` is the house box.
- **Hard where it should be flat.** Edges sharper than 50 degrees stay hard
  (`set_sharp_from_angle(50)`), so walls shade flat and a bevel reads as a few
  clean facets instead of a blur.
- **No spikes.** Cones, horns, crystals and antennae end in a ball, about a
  quarter of the base radius. Flat graphic shapes such as bolts and stars keep
  their points, but their extruded edges get the house bevel.
- **Thin parts are tubes.** Chains, rails, cords and antennae are tubes at
  least 2 cm across in Blender metres (the gold chain's links are 2.4 cm) with
  at least 8 sides, never flat strips. The phone version keeps them exact.
- **Wool is puffs.** Wool is overlapping balls in three sizes, never a noisy
  surface. The cast builds it from thousands of instanced puffs; props such as
  clouds and the Wool tuft use the same idea with a handful.
- **Readable silhouettes.** Every island has a skyline that reads from across
  the sky: Speed's volcano, Sport's stadium bowl, Sky's rings, Story's tower,
  Moonpool's hollow moon, WallSheep's four towers.
- **Islands float on stepped rock.** Every island hangs over the same Blender
  underside, scaled to its radius: strata that step inwards like a stack of
  plates, each with a lit lip and a shadowed underside, roots over the rim,
  floating crumbs, and crystals in the island's own colour. Never a noisy
  cone. Its spires, crystals and crumbs end in rounded tips like everything
  else, and the home island shows its growth underneath, one crystal a stage.

![The island underside before and after, in the game's own engine](style/island-underside.jpg)

## Materials

![The six main opaque material classes on one shape, lit like the game](style/materials.jpg)

Every model uses only the eight classes below, one material per class, shared
across the whole file. Colour lives in the vertex colours (`COLOR_0`, the `Col` layer in
Blender), so models have no textures and no UVs to keep. Cycles bakes the
look-dev materials into those
colours at export, clearcoats and colour layers included, and `g_class_mat`
in `art/fleecefall/sheep/cast.py` sorts each look-dev material into its class.

| Class | Roughness | Metallic | Use it for | GLB material name |
| --- | --- | --- | --- | --- |
| Matte | 0.68 | 0 | Wool, grass, rock, cloth, rubber | `FFH GLB matte` |
| Satin | 0.42 | 0 | Painted wood, plastic, faces, skin | `FFH GLB satin` |
| Paint | 0.30 | 0 | The rocket hull, which the garage paints | `FFH GLB paint` |
| Gloss | 0.18 | 0 | Hulls, helmets, visors, candy, eyes | `FFH GLB gloss` |
| Gloss fleece | 0.12 | 0 | A fleece of glass or pearl: Tachyon's, Opaline's | `FFH GLB gloss fleece` |
| Metal | 0.25 | 1 | Chains, bolts, coins, hinges, trims | `FFH GLB metal` |
| Emit | 0.20 | 0 | Lights, flames, screens, eye catch-lights | `FFH GLB emit <part>` |
| Glass | 0.06 | 0 | Only clear parts over a pilot's face: a dome, Vinyl's goggles | `FFH GLB glass` |

- A look-dev material counts as **emit** when its emission strength is 0.3 or
  more, **metal** when metallic is 0.5 or more, **gloss** under roughness 0.25,
  **satin** under 0.5, and **matte** otherwise.
- Wool is matte, and the game knows wool by that: the fleece dye colours a
  pilot's matte materials, and the phone copies thin them. A fleece that
  shines names its class itself, with the custom property `ffh_class` on its
  look-dev material (`gallery_b4.py`). **Gloss fleece** is the only one so
  far, Tachyon's blown-glass wool and Opaline's pearl: a little glassier
  than gloss, and still dyed and thinned as wool, because both go by the
  word fleece in the name.
- A fleece's look-dev material may carry a faint light of its own for the
  renders: under an emission strength of 0.3 the export still calls it matte
  and bakes only its colour, so in the game it is plain wool. Flicker's
  firefly yellow glows at 0.28 in his portrait, where the stage's pink and
  lilac light would turn it tan. From 0.3 up a material is a glow in the
  game too, and a glow is never dyed or thinned.
- **A pattern is made of faces.** Colour is baked to the corners of a model's
  triangles, so a stripe, a patch or any hard edge between two colours has to
  run along edges of the mesh: rows of faces in two materials (Taffy's
  candy-cane horns, Pogo's headband and tracksuit stripes), or a thin part of
  its own laid over the surface (Pogo's cream muzzle on a brown face,
  `acc_muzzle_patch` in `art/fleecefall/sheep/gallery_b7.py`). A stripe or a
  ramp drawn by a shader bakes to a jagged blur once the model is slimmed.
- **Emit** materials are the only ones that glow, one per glow colour, each
  named after its part. Every pilot's eyes carry a small emit catch-light so
  they read in shadow and at phone size.
- **Metal** is the only class with reflections: the game gives metals its
  pastel metal sky (`metalSky` in `fleecefall/src/models.js`), from `#e4dcff`
  at the top through `#ffd2ea` to `#5b4590` below.
- Every material is opaque except **glass**, and glass is only for clear
  parts over a pilot's face, where an opaque one would hide it: the domes
  some pilots wear over their heads (RocketSheep's bubble helmet) and the one
  wide lens of Vinyl's safety goggles, which lies over her eyes. It is
  alpha-blended at an eighth to a fifth of full opacity (the style test
  allows a fifth at most) and one-sided, so from outside a dome shows its
  near and far wall and nothing more. It casts no shadow and stays off grey
  statues. A look-dev material marked
  `ffh_glass` (`ga_glass` in `art/fleecefall/sheep/gallery.py`) becomes glass
  at export. Windows, visors and every other lens stay opaque: a dark gloss
  or a faint emit, like the rocket's portholes, so draw order never flickers.

## Palette

![The palette, drawn from fleecefall.css, data.js and engine.js](style/palette.svg)

- **Night first.** The sky and every panel are deep violet night, from
  `#0b0630` at the top of the sky to `--ink` and `--night` in the interface.
  The world never uses pure black: shadows take the hemisphere's ground colour.
- **Pastels on top.** Gold, pink, mint, sky and violet are the accents, light
  enough that ink text reads on them. Gold means Wool, rewards and the primary
  action. Mint means done or gained. Coral means spent. Pink and violet carry
  celebrations.
- **One colour per district.** Speed is orange, Sport sky blue, Sky violet,
  Story amber, Moonpool teal and the home island gold. Pins, kiosks, labels and
  each district's island grass and stone come from `districts` in
  `fleecefall/src/data.js`.
- **Never colour alone.** Medal tiers carry their letter, sync states carry
  words, and every icon button has a label (J5).

### Design tokens

The interface uses these tokens from `:root` in `fleecefall/fleecefall.css`.
The tables are checked against the CSS, value by value.

**The night and the text**

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#1a0b4a` | Deepest night: text on pastel pills, keys on the prompt |
| `--night` | `#20105b` | The night behind sheets and boards |
| `--panel` | `#2a1870f2` | Panels and the pause menu |
| `--line` | `#ffffff22` | Hairlines inside panels |
| `--line-strong` | `#ffffff33` | Edges of toasts and lessons over the world |
| `--text` | `#fff8ec` | Body text: a warm white, never pure white |
| `--soft` | `#d9cff7` | Secondary text and the goal line |

**Pastel accents**

| Token | Value | Use |
| --- | --- | --- |
| `--gold` | `#ffcc33` | Wool, rewards, medals, the focus ring |
| `--pink` | `#ff8fd0` | Celebrations, the start of the reward gradient |
| `--mint` | `#7cf0c2` | Done, gained, online |
| `--sky` | `#7ef9ff` | Information, syncing |
| `--violet` | `#9b7bff` | The end of the reward gradient, the star map orbit |
| `--coral` | `#ffc2c2` | Wool spent |
| `--wool` | `#fff4e0` | The Wool icon |
| `--bronze` | `#d38a4a` | Bronze medals |
| `--silver` | `#d9e1f2` | Silver medals |
| `--flame` | `#ff8a3d` | The jetpack fuel gauge, low end |
| `--flame-tip` | `#ffd23f` | The jetpack fuel gauge, full end |
| `--primary-top` | `#ffe06a` | Primary buttons, top of the gradient |
| `--primary-bottom` | `#ffb627` | Primary buttons, bottom of the gradient |

**Surfaces**

| Token | Value | Use |
| --- | --- | --- |
| `--glass` | `#ffffff1c` | Pill buttons inside panels, which already sit on the night |
| `--glass-hover` | `#ffffff30` | The same, hovered |
| `--hud-glass` | `#1a0b4ab8` | Everything in the HUD that holds text or icons over the world |
| `--hud-glass-hover` | `#2a1870c4` | The same, hovered |
| `--scrim` | `#1a0b4acc` | Lessons |
| `--scrim-strong` | `#1a0b4ae6` | Toasts |
| `--paper` | `#fff8ecf0` | The action prompt, ink on paper |
| `--done` | `#0f5c40d9` | A finished lesson |
| `--gold-glow` | `#ffcc3355` | The Wool counter's pulse when Wool arrives |
| `--track` | `#00000066` | The empty part of a gauge |

**Depth, shape, type and motion**

| Token | Value | Use |
| --- | --- | --- |
| `--shadow-1` | `0 2px 10px #00000044` | Pills and buttons |
| `--shadow-2` | `0 6px 20px #00000066` | Toasts and the prompt, which float higher |
| `--lift` | `inset 0 1px 0 #ffffff22` | The light top edge of a pill |
| `--text-shadow` | `0 1px 6px #000000aa` | Text over glass |
| `--text-shadow-strong` | `0 1px 2px #00000099, 0 2px 10px #000000aa` | Display text over glass |
| `--r-pill` | `999px` | Every button and chip is a pill |
| `--r-card` | `18px` | Lessons and cards |
| `--r-toast` | `16px` | Toasts and the goal line |
| `--tap` | `44px` | The smallest touch target |
| `--gap` | `8px` | Space between HUD items |
| `--edge` | `12px` | Space from the screen edge, plus the safe area |
| `--display` | `"Lilita One", system-ui, sans-serif` | Titles, place names, big toasts |
| `--body` | `"Nunito", system-ui, sans-serif` | Everything else |
| `--press` | `0.12s` | A press: buttons shrink to 96% |
| `--enter` | `0.3s` | Lessons and toasts rise in |
| `--scale` | `1` | The text-size setting multiplies every font size |
| `--safe-t` | `env(safe-area-inset-top, 0px)` | A phone's notch and rounded corners |
| `--safe-b` | `env(safe-area-inset-bottom, 0px)` | The same, bottom |
| `--safe-l` | `env(safe-area-inset-left, 0px)` | The same, left |
| `--safe-r` | `env(safe-area-inset-right, 0px)` | The same, right |

High contrast (the setting, or the system's "more contrast") swaps the glass
and scrims for the solid night: `--hud-glass`, `--scrim` and `--scrim-strong`
become `#0b0630f2`.

## Lighting

The game lights every scene the same way (`fleecefall/src/engine.js`), and
Blender look-dev copies it (`art/fleecefall/style/board.py`), so a model looks
in Blender the way it will in the game.

| Light | Game (three.js) | Blender |
| --- | --- | --- |
| Sky and ground | Hemisphere, sky `#cfd8ff`, ground `#5b3f6e`, 1.25 | World gradient by height, strength 1.25 / pi |
| Sun | `#fff1dc`, 2.1, from (18, 30, 14); one 2048 px shadow, none on phones | Sun `#fff1dc`, 2.1, from (18, -14, 30), 3 degrees soft |
| Rim | `#ff9ad8`, 1.0, from behind at (-20, 12, -26) | Sun `#ff9ad8`, 1.0, from (-20, 26, 12) |
| Sky dome | `#0b0630` top, `#3b1d7a` middle, `#ff9ad8` below | The same gradient for camera rays |
| Fog | `#2a1a66` from 70 to 260 m | None |
| Tone | ACES filmic, exposure 1.05 | View transform ACES 1.3, exposure 0.07 stops |

- The **rim light** is part of the look: it draws a pink edge on every
  silhouette against the night. Keep backs and tops of models rounded so it
  has something to catch.
- **Glows do not light the scene.** Emit parts glow at full colour; the game
  has no bloom on phones, so a light reads through its colour, not a halo.
- Districts may tint the sky and fog (`engine.setSky`, `setFog`) but keep the
  three lights.
- **Deep colours are lighter in the game than in a portrait.** The pilots'
  portraits are not look-dev: their stage is lit about a stop and a half
  brighter and graded soft, so a colour reads paler there, while the game's
  film curve darkens the middle tones and presses a deep, strong colour down
  to near black. One colour cannot serve both when it is deep: a navy that
  reads true in a portrait is a black shape in the game. So a pilot may list
  **game colours** for its deep parts (`GA_GAME_COL` in
  `art/fleecefall/sheep/gallery_b6.py`): the export builds the pilot in them,
  writes the game model and puts the portrait colours back. A game colour
  holds its hue when its strongest channel is about half or more and the
  other two are not near zero: Sumi's kimono is `#18225E` in her portrait and
  `#38489A` in the game, Iona's face `#6A3A22` and `#966040`, Morel's robe
  `#24105E` and `#5E36A0`, Sheep Devil's crimson curls `#8A000E` and
  `#D23A44`. Parts that are meant to be black (pupils, hooves,
  black horns) stay as they are. Check a new pilot in the game itself, or
  under its three lights and tone curve, before its colours are final.

## Budgets

Phone mode loads the phone version of every model (K3, `art/fleecefall/phone.mjs`).
`tests/fleecefall-models.test.mjs` enforces the per-file budgets.

| What | Desktop | Phone |
| --- | --- | --- |
| A pilot | 16,500 triangles, 720 KB | 14,000 triangles, 520 KB |
| A prop or station | 14,000 triangles, 320 KB | 7,000 triangles, 200 KB |
| The pack | 3,000 triangles, 80 KB | 1,500 triangles, 40 KB |
| Triangles on screen (K1 target) | 500,000 | 150,000 |
| Draw calls per frame (K1 target) | 300 | 120 |
| Textures | None | None |
| Pixel ratio | Up to 2 | Up to 1.25 |
| Shadows | One 2048 px sun shadow | None |

The frame, download and memory targets are in the design document's draft
performance budget (K1). Repeated pieces such as grass, flowers and stones are
instanced from the island kit and share its six materials.

## Characters

![The twenty pilots at phone size and as silhouettes](style/silhouettes.jpg)

- **One body, many looks.** Every pilot is the same rig: a root named after the
  pilot with `<Name>_Body` and `<Name>_Head`, the head at the neck pivot so the
  game can nod it. Pilots face +Z, stand on y = 0 and are built in Blender
  metres; the game scales them by `scale` in `fleecefall/models.json` (0.58).
- **Big heads.** The head with its horns, hat or helmet is about half the
  pilot's height (45 to 60%), so faces read at phone size.
- **Faces carry the feeling.** Big eyes with a glowing catch-light, an open
  smile with teeth, and a tongue for the cheeky ones. Sheep are brave, a little
  clumsy and delighted to have landed at all; they are never mean, scary or
  hurt.
- **One signature shape each.** GodSheep's curled horns and bolt, Party's hat,
  the Astronaut's helmet, Sleet's ice crown, Velvet's wings, Kip's fins. The
  signature must still read as a flat silhouette at 90 pixels tall: that is
  the test for any new pilot or outfit.
- **Wool is the costume.** Each pilot's wool colour and puff size is part of
  their identity; outfits sit on the wool, never replace it.
- **Original only.** No third-party characters, logos, brands or lettering on
  any model. BeetjiceeSheep's hoodie and chain are plain on purpose.
- **Readable for everyone.** Two pilots must never differ by colour alone:
  each also has its own silhouette or accessory.

## Type

- **Lilita One** (`--display`, `assets/display.woff2`) for titles, place
  names, district names, big toasts and panel headings, at weight 400 with
  0.01em letter spacing.
- **Nunito** (`--body`, `assets/text.woff2`) for everything else: 600 for body
  text, 800 for lessons and toasts, 900 for counts and primary buttons.
- Sizes, all multiplied by `--scale` (the text-size setting): 13 px for small
  print (the HUD's smallest; only captions under pictures in panels go to
  12 px), 14 px for the goal line, 15 px body, 16 px counts and lessons, 17 px
  place names, 22 px big toasts, 26 px panel titles.
- Line height 1.4. Write short lines: every string is translated into European
  Portuguese, which often runs a quarter longer, so leave room.
- Numbers use the player's locale (`fmt` in `fleecefall/src/strings.js`):
  1,360,000 in English and 1 360 000 in Portuguese.

## Icons

![The icon set, drawn from the masks in fleecefall.css](style/icons.svg)

- One colour, on a 24-unit grid. Each icon is an SVG mask in `--i`, painted
  with `currentColor` or one token, so it follows the text colour and the
  high-contrast setting.
- Filled shapes with rounded corners; outline icons use 2.4 to 2.6 unit
  strokes with round caps. Dashed 1-unit lines are only hints, never the shape.
- One idea per icon, and no two alike: the sync cloud carries an arrow so it
  never reads as the Wool tuft.
- Shown at 20 px (16 px in the sync chip), always inside a 44 px button or a
  chip, and always with a label: `aria-label` and `data-t-label` on the button.
- The set: `.ico.wool` Wool, `.ico.medal` medals, `.ico.sound` sound on and
  off, `.ico.map` star map, `.ico.build` build, `.ico.menu` pause menu,
  `.ico.home` home, `.ico.rotate` rotate, `.ico.sync` account and backup,
  `.ico.camera` photo mode. A new icon follows the same rules and joins this
  list; the style test checks both.

## The island HUD, built from the guide

![The island HUD and its parts](style/hud-anatomy.jpg)

1. **Counters**: Wool and medals in chips on the HUD glass. A Wool change
   floats beside the count, mint for a gain and coral for a spend, and the
   counter pulses gold.
2. **Place name**, in the display face. Phones hide it to save room.
3. **The goal**: what to do next, in one line, on the same glass.
4. **Round buttons**, 44 px: sound, star map, build and pause.
5. **Toasts**, top centre, three at most: rewards in ink on the pink to violet
   gradient, news on the night scrim.
6. **The action prompt**: ink on paper, with its key.
7. **Lessons**: one per control, turning green when done.

Everything sits 12 px from the edges plus the phone's safe area. Text over the
world always has a backing: the HUD glass, a scrim or paper. That rule fixed
three real problems, shown below over the brightest backdrop the island has.

![The HUD before and after the style guide, over the meadow](style/hud-before-after.jpg)

| Over the meadow | Before | After |
| --- | --- | --- |
| Wool and medal counts | 1.5:1 | 9:1 |
| The goal line | 1.1:1 | 6.5:1 |
| The medal toast | 2.0:1 | 5.6:1 or better |

The same pass gave the Wool counter back its gold pulse, which a later
animation of the same name had been overriding, and moved the colour of a Wool
spend from code into the stylesheet.

### Contrast rules

- Text needs 4.5:1 and icons 3:1, against the backing composited over white,
  black and the meadow's green, the three worst backdrops the world gives.
- The focus ring is 3 px of `--gold` with a 2 px gap, always visible, on every
  control.
- Motion: presses shrink to 96% in 0.12 s, lessons and toasts rise in over
  0.3 s, and the Wool count rolls up over 0.7 s. Reduced motion and the "still"
  setting turn every animation off.

## Making a new model

1. Block it in the shape rules: one big mass, the house bevel, no spikes,
   thin parts as tubes of 2 cm or more.
2. Use look-dev materials that map to one class each, and check it on the
   style boards' lights (`sb_build` in `art/fleecefall/style/board.py`).
3. Export through the cast or station exporters, which bake vertex colours and
   write the eight classes, then run `art/fleecefall/phone.mjs` for its phone
   version.
4. Check it in the game from the front, the side and far away (I17), and as a
   silhouette at phone size if it is a pilot or an outfit.
5. Run `node tests/fleecefall-models.test.mjs --write` and
   `node tests/fleecefall-style.test.mjs`.

The boards in this guide are made by `art/fleecefall/style/`: see its README.
