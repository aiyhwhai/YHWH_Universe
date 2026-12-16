"""Hand-built Moonpool table. Run blender -b --factory-startup -P art/moonpool.py."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
from workshop import *

gold, enamel, rosewood, oak, ivory, baize, inset = 'ffbd58','191438','62213a','c66a47','fff6cb','119780','063439'
begin('Baize','pool')
# Turned feet, brass collars and a fluted walnut apron
for end in (-1,1):
    for side in (-1,1):
        p=(end*2.15,0,side*.88)
        lathe(p,[(0,.2),(.045,.23),(.16,.18),(.22,.11),(.37,.14),(.59,.22),(.64,.2),(.76,.19)],rosewood,18,wave=.072)
        for h,r in [(.06,.206),(.2,.14),(.57,.214),(.72,.212)]:
            loop((p[0],h,p[2]),r,.027,gold,n=16)
    pipe([(2.15*end,.31,-.85),(2.15*end,.31,.85)],.052,gold)
for y,rx,ry,rz,c in [(.79,2.724,.195,1.355,enamel),(.69,2.71,.045,1.34,gold),(.925,2.802,.107,1.49,rosewood),(.977,2.81,.023,1.498,gold),(1.019,2.788,.047,1.47,oak),(1.067,2.595,.021,1.345,baize)]:
    oval((0,y,0),(rx,ry,rz),c,32,8,k=.122)
for side in (-1,1):
    for end in (-1,1):
        oval((end*1.25,1.084,side*1.364),(1.121,.068,.123),inset,20,8,k=.17)
        for i in (.625,1.25,1.875):
            oval((i*end,1.066,side*1.438),(.036,.012,.036),ivory,8,4)
        for k in range(1,6):
            prism([(k*.394*end+.069*sin(i*pi/2),.825+.058*cos(i*pi/2)) for i in range(4)],1.353*side,.025,gold,.17)
    oval((side*2.62,1.082,0),(.127,.069,1.10),inset,16,6,k=.18)
    star(0,.821,side*1.36,.129,gold)
    for i in (-1,0,1):
        p=(2.51*i,1.109,1.26*side)
        loop(p,.144,.024,gold,n=18)
        oval(p,(.14,.018,.14),'07051b',18,5)
# Crossed outboard cues in a rack
for z,c in [(-.55,oak),(-.32,rosewood)]:
    p=(-2.97,0,z)
    lathe(p,[(0,.061),(.084,.061),(.09,.046),(.87,.037)],c,12)
    lathe(p,[(.87,.037),(2.85,.02)],ivory,12)
    loop((p[0],.87,p[2]),.04,.01,gold,n=12)
    lathe(p,[(2.85,.02),(2.89,.02)],'47ecff',12)
oval((-2.97,.055,-.43),(.16,.07,.29),gold,k=.4)
# Ivory sights and leather pocket surrounds.
for s in (-1,1):
    for k in (-1,0,1):
        loop((k*2.51,1.093,s*1.26),.182,.026,rosewood,n=18)
    for k in (-1,0,1):
        oval((s*2.696,1.123,.615*k),(.035,.013,.046),ivory,8,4)
finish(ao=.19)
save_pack("pool",str(base.parent/"assets/pool.glb"))
if "--" in sys.argv:
    destination=Path(sys.argv[sys.argv.index("--")+1]).resolve()
    if destination.exists() or destination.suffix!='.blend':raise ValueError("Choose a new file")
    bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
