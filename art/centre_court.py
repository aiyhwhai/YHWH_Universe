"""Centre court: tensioned canopies, recessed lighting and a flock of supporters."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
from workshop import *

ink,navy,gold,glass,pearl,sky,plum="191538","333670","ffbc37","3faee0","fffbe1","66ffe9","612462"
# Sightlines follow the court normal (+Z). Hands, cap styles and ear tilt
# vary independently of the row animation and cotton colour.
for i,(c,f) in enumerate([("f52861",ink),("23dfa8","7b3040"),("4882f4",plum),("ff9926","4e2862")]):
    begin("Fan"+str(i),"centrecourt")
    oval((0,.027,0),(.263,.298,.191),c,9,6,.83)
    oval((0,.342,.027),(.279,.276,.254),pearl,10,7)
    oval((0,.327,.219),(.203,.196,.1),f,10,6)
    for s in [-1,1]:
        oval((s*.286,.403,.034),(.111,.062,.083),f,7,5,angle=s*(.25-i*.111))
        oval((s*.083,.353,.309),(.042,.063,.029),pearl,6,4)
        oval((s*.077,.361,.333),(.017,.032,.011),ink,6,4)
        up=i==1 or i==3 or s==1 and i==2
        a=s*.336 if up else s*.166
        b=.328 if up else .085
        pipe([(s*.204,.087,.051),(a,b,.213)],.072,c,6)
        oval((a,b,.227),(.077,.086,.07),f,7,4)
        oval((s*.133,-.177,.172),(.096,.081,.099),ink,7,4)
    if i%2==0:
        oval((0,.532,.053),(.246,.149,.246),c,9,6)
        oval((0,.516,.212),(.261,.051,.207),gold,9,4)
    else:
        for j in [-1,0,1]:
            oval((j*.136,.548-.036*abs(j),.129),(.118,.136,.14),pearl,7,5)
        pipe([(-.16,.582,.209),(0,.64,.206),(.16,.582,.209)],.032,c,5)
    for s in [-1,1]:
        oval((s*.13,.258,.305),(.038,.018,.009),"fa987e",6,4)
        oval((s*.061,.379,.345),(.012,.017,.007),pearl,6,4)
    pipe([(-.059,.282,.312),(0,.257,.325),(.057,.282,.312)],.011,pearl,5)
    if i%2:pipe([(-.211,.181,.144),(0,.133,.211),(.215,.181,.144)],.038,gold,6)
    else:
        for j in range(3):oval((.15*(j-1),.519,.22),(.074,.067,.058),pearl,7,5)
    star(0,-.006,.189,.099,gold)
    finish(lod=.225,ao=.21)
# Prefabricated truss, bolted catwalk and curved roof ribs.
begin('SkyTruss','centrecourt')
for s in [-1,1]:
    pipe([(-1.41,.2*s,.06), (1.41,.2*s,.06)],.041,pearl,6)
    pipe([(s*1.37,-.76,-.07),(s*1.37,.23,-.07)],.052,navy,6)
pipe([(-1.4+j*.35,(-1)**j*.18,.06) for j in range(9)],.032,sky,5)
for j in [-1,0,1]:
    oval((j*.81,-.24,.08),(.324,.087,.152),gold,8,4,.48)
    oval((j*.81,-.267,.128),(.281,.071,.123),pearl,8,4,.42)
finish(lod=.286,ao=.14)
begin('TerraceSeat','centrecourt')
oval((0,-.226,0),(.357,.083,.301),navy,8,5,k=.43)
oval((0,.071,-.22),(.355,.382,.076),navy,9,6,k=.49,tilt=-.107)
pipe([(-.311,.41,-.239),(0,.465,-.24),(.311,.41,-.239)],.029,glass,5)
finish(lod=.34,ao=.28)

# Fabric, folded edge, ribs and tie rods. The panel repeats every 2.8m.
begin('Parasol','centrecourt')
def arc(u,v):
    return (3.3*u,.82*sin(2.346*u)+.31*u-.243*sin(pi*v)*sin(pi*u),2.8*v-1.4)
layer([[arc(i/9,j/6) for i in range(10)]+[(x,y-.068,z) for x,y,z in [arc(i/9,j/6) for i in range(9,-1,-1)]] for j in range(7)],pearl)
for side in [0,1]:
    pipe([arc(i/9,side) for i in range(10)],.053,navy,6)
    pipe([(0,-.63,2.8*side-1.4),arc(.721,side)],.066,glass,6)
pipe([arc(1,0),arc(1,1)],.108,navy,8)
pipe([(3.339,.91,-1.4),(3.339,.91,1.4)],.047,gold,6)
for j in [1,3,5]:
    pipe([arc(i/9,j/6) for i in range(10)],.042,sky if j==3 else navy,5)
finish(lod=.37,ao=.17)

begin("Sideline","centrecourt")
for s in [-1,1]:
    oval((s*.19,.237,0),(.059,.25,.852),navy,8,5,k=.41)
oval((0,.422,0),(.402,.1,1.048),pearl,9,6,k=.43)
oval((-.316,.687,0),(.066,.341,1.019),navy,10,6,k=.39,angle=.12)
for j in range(3):
    lathe((.023,0,.758-j*.143),[(.517,.052),(.751,.059),(.8,.031)],sky if j else glass,8)
    lathe((.023,0,.758-j*.143),[(.783,.044),(.832,.044)],gold,8)
for j in range(3):oval((.052+j*.019,.563+.088*j,-.396),(.247,.062,.422),pearl if j%2==0 else sky,8,5,k=.455)
finish(lod=.317,ao=.25)

begin('MediaBox','centrecourt')
for s in [-1,1]:
    pipe([(s*.754,.084,-.56),(s*.757,1.6,-.46),(s*.957,2.496,.273)],.081,pearl)
    pipe([(s*.691,.363,.36),(s*.727,.897,.36)],.031,pearl,5)
oval((0,.085,0),(1.074,.12,.721),ink,10,6,k=.348)
oval((0,.489,.384),(1.054,.377,.165),navy,10,6,k=.36)
oval((0,2.257,0),(1.047,.113,.912),navy,10,6,k=.39,tilt=.105)
pipe([(-1,2.124,.858),(1,2.124,.858)],.051,sky,6)
star(0,.49,.569,.304,gold)
finish(lod=.32,ao=.22)
save_pack('centrecourt',str(base.parent/'assets/centrecourt.glb'))
if '--' in sys.argv:
    destination=Path(sys.argv[sys.argv.index('--')+1]).resolve()
    if destination.exists() or destination.suffix!='.blend':raise ValueError("Choose a new file")
    for j,obj in enumerate(art.values()):
        obj.location=((-2+j)*1.21,0,.32) if j<5 else ((j-6)*4.1-1,4,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
