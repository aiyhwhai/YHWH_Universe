"""WallSheep. The Exchange and four independently modelled market towers."""
import sys
from pathlib import Path
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
from workshop import *

ink,steel,aqua,gold,cream,glow='221640','304887','29ddd4','ffb435','fff1cd','a7fcfc'
def pillar(x,z,H,r,c):
    lathe((x,0,z),[(0,r*1.14),(.241,r*1.16),(.528,r),(.92*H,.887*r),(H,.746*r)],c,12)
    for h in [.389,H*.928]:
        loop((x,h,z),r if h<.4 else r*.92,.082,gold,n=12)
    pipe([(x,.551,z+r),(x,H*.913,z+r*.887)],.046,glow,5)
def spire(x,h,z,r):
    lathe((x,h,z),[(0,r),(.213,r),(.284,r*.61),(.443,r*.5),(1.267,.046)],gold,10)
    oval((x,h+1.314,z),.132,cream,8,6)
begin('Bourse','bourse')
for j,(w,h) in enumerate([(4.62,6.45),(3.86,7.44),(2.12,8.339),(1.42,9.418)]):
    oval((0,h-2,-.8),(w,2,1.467-j*.15),steel if j%2 else ink,14,9,k=.23)
    pipe([(-w+.056,h-.22,.576-j*.15),(w-.056,h-.22,.576-j*.15)],.07,gold,6)
for s in [-1,1]:
    for j in range(3):
        x=s*(4.167-.42*j)
        pillar(x,.673,6.31+j*.53,.266,cream)
        spire(x,6.31+j*.53,.673,.251)
    for j in range(3):
        x=s*(1.55+j*.565)
        pipe([(x,.25,1.041),(x,6.87,1.041)],.091,gold)
    for j in range(4):
        pipe([(s*3.23,.61+j*.172,1.013),(s*.26,.61+j*.172,1.013)],.055,aqua)
spire(0,9.228,-.72,.579)
loop((0,8.261,.296),1.116,.104,gold,'z',24)
oval((0,8.261,.296),(1.047,1.047,.31),ink,15,8)
star(0,8.261,.662,.921,gold)
finish(lod=.18,ao=.215)
for j,(name,c,h) in enumerate([('OrbitExchange','29f2c9',8.4),('BubbleLaunch','7dd953',6.9),('SunriseVault','ffb335',6.41),('MeteorHall','e880ee',8.18)]):
    begin(name,'bourse')
    lathe((0,0,0),[(0,1.89),(.252,1.863),(.483,1.56),(h-1,1.387),(h,1.56)],ink,16)
    # Four silhouettes. The launchpad spirals, the orbital desk has a
    # ring gallery, the vault steps back and the meteor facade is folded.
    for k in range(8):
        a=tau*k/8
        r=1.48
        if j==3:
            pipe([(1.55*sin(a),.5,1.55*cos(a)),(1.93*sin(a+.24),h*.58,1.93*cos(a+.24)),(1.56*sin(a+.42),h+1.01,1.56*cos(a+.42))],.079,c,5)
        elif j==1:
            pipe([(1.63*sin(a+i*.177),.46+(h-.48)*i/10,1.63*cos(a+i*.177)) for i in range(11)],.092,c,5)
        elif j==2:
            for i in range(3):
                y=h*(.26+i*.267)
                pipe([(1.58*sin(a),y-1,1.58*cos(a)),(1.78*sin(a),y,1.78*cos(a))],.104,cream,5)
        else:
            pipe([(r*sin(a),.34,r*cos(a)),(r*sin(a),h+.12,r*cos(a))],.076,cream,5)
    for s in [-1,1]:
        pillar(s*.738,1.412,2.81,.139,cream)
        oval((s*.301,1.17,1.577),(.289,1.13,.061),"21609b",8,5,k=.24)
    oval((0,2.57,1.569),(1.24,.133,.612),c,10,5,k=.42)
    for i in range(1,8):
        y=.367+(h-1)*i/7
        loop((0,y,0),(1.941-.053*i if j==2 else 1.516-.012*i),.072,c if (i+j)%3 else glow,n=12,sides=5)
    for k in range(6):
        a=tau*(k+.5)/6
        pipe([(1.614*sin(a),.24,1.614*cos(a)),(1.524*sin(a),h-.67,1.524*cos(a)),(1.713*sin(a),h,1.713*cos(a))],.112,steel,6)
    for y in [.535,h]:loop((0,y,0),1.645,.133,gold,n=12,sides=5)
    oval((0,h-.953,0),(1.657,.344,1.663),c,16,6,k=.4)
    if not j:
        oval((0,h+.467,0),1.239,c,16,9)
        for i in range(2):
            pipe([(1.887*sin(a),h+.366+.55*sin(a)+i*.26,1.88*cos(a)) for a in [tau*i/24 for i in range(25)]],.085,gold if i else cream,6)
    elif j==1:
        for i in range(5):oval((.78*sin(i*2),h+.347+.375*i,.79*cos(i*2)),.723 if i%2 else .538,c if i%2 else cream,10,7)
    elif j==2:
        for i in range(3):
            oval((0,h+.223+i*.41,0),(1.263-i*.136,.256,1.263-i*.136),c if i%2==0 else cream,14,6,k=.6)
        spire(0,h+1.15,0,.368)
    else:
        for i in range(3):prism([(-.95+i*.731,h+.31),(-.58+i*.73,h+1.84+.77*(i%2)),(.162+i*.72,h+.47),(-.39+i*.74,h+.066)],0,.88,cream if i==1 else c)
    finish(lod=.17,ao=.26)
save_pack("bourse",str(base.parent/"assets/bourse.glb"))
if "--" in sys.argv:
    destination=Path(sys.argv[sys.argv.index("--")+1]).resolve()
    if destination.exists() or destination.suffix!='.blend':raise ValueError("Choose a new file")
    for x,ob in zip([0,-6.5,-11,11,6.5],art.values()): ob.location.x=x
    bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
