"""Generate the celestial NPC separately from the launch scene."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
from workshop import bpy,save_pack,scene
from aureus import sculpt,stage

sculpt()
save_pack("cloudspire",str(base.parent/"assets/cloudspire.glb"))
stage()
scene.name="Cloudspire"
if "--" in sys.argv:
    destination = Path(sys.argv[sys.argv.index("--")+1]).resolve()
    if destination.exists() or destination.suffix != '.blend':
        raise ValueError('Choose a new .blend output file')
    bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
