"""Run in a fresh Blender background process. See README for the full command."""
import os
import sys
from pathlib import Path

base = Path(__file__).resolve().parent
sys.path.insert(0, str(base))
destination = None
if "--" in sys.argv:
    destination = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    if destination.exists() or destination.suffix != ".blend":
        raise ValueError("Choose a new .blend output file")

from workshop import bpy, packs, save_pack, scene
import display
import flock
import places

flock.cast()
places.build()
for name in packs:
    save_pack(name, os.fspath(base.parent / "assets" / (name + ".glb")))

display.assemble()
scene.name = "RocketSheep Odyssey"
if destination:
    bpy.ops.wm.save_as_mainfile(filepath=os.fspath(destination), compress=True)
