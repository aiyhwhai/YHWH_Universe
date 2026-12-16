# Style guide boards

The pictures in `docs/fleecefall/style-guide.md` and where they come from.

| Picture | Made by |
| --- | --- |
| `style/materials.jpg`, `style/shapes.jpg` | `board.py` in Blender 5.3, then `boards.cjs` for the labels |
| `style/silhouettes.jpg` | `lineup.html`, the pilots' own GLBs in three.js |
| `style/palette.svg`, `style/icons.svg` | `node tests/fleecefall-style.test.mjs --write`, from the CSS and the game data |
| `style/hud-anatomy.jpg`, `style/hud-before-after.jpg` | Screenshots of the island HUD with a veteran's save, labelled in the same fonts |
| `style/island-underside.jpg` | Screenshots of one island at radius 13 in the game's own engine (the cone from the code before `ff.island.under`, then a new and a fully grown home island), labelled in the same fonts |

## The Blender boards

`board.py` builds its own scene, `Fleecefall • Style guide`, with its own
`FF Style` materials, so it changes nothing else in the file. The scene copies
the game's lights from `fleecefall/src/engine.js` (the sky and ground
hemisphere, the warm sun and the pink rim light) and its tone mapping (ACES),
and gives metals the game's pastel reflection sky. Use it as the look-dev rig
for any new model.

```python
OUT = r"C:\path\to\output"
exec(open(r"C:\path\to\YHWH_Universe\art\fleecefall\style\board.py", encoding="utf-8").read())
sb_render("materials", OUT + r"\style\materials.png")   # about 5 s on an RTX GPU
sb_render("shapes", OUT + r"\style\shapes.png")
sb_build("materials")                                    # the scene only, to light your own model
```

`sb_render` switches Cycles to the GPU for the render and puts the device
setting back after.

## Labels, the lineup and the sheets

```sh
node art/fleecefall/style/boards.cjs <folder with the two renders> docs/fleecefall/style
python3 -m http.server 8000      # from the repository root, then open
# http://localhost:8000/art/fleecefall/style/lineup.html at 1600 by 900
node tests/fleecefall-style.test.mjs --write
```

Both scripts need Playwright with Chromium. The labels use the game's own
fonts from `assets/`, so the boards read like the game.
