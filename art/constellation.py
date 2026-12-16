"""Architectural families around the eight tournament islands, in game metres."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
from workshop import *

gold, navy, ivory, glass, cyan, pink = "ffb94e","221441","fff1d2","234cb8","4cf9ff","ef3177"
begin("Courier","outer")
lathe((0,0,0),[(0,.91),(.23,.94),(.33,.84),(.93,.65),(1.6,.9),(2.65,.85),(3.1,.71),(3.37,.54)],ivory)
lathe((0,0,0),[(3.07,.735),(3.26,.68),(3.5,.57),(3.84,.32),(4.1,.048)],pink)
for y,r in [(.33,.84),(.82,.67),(1.18,.74),(3.09,.71)]:
    loop((0,y,0),r,.063,gold,n=16)
for j in range(4):
    a=j*tau/4
    oval((1.01*cos(a),.8,1.01*sin(a)),(.399,.799,.399),pink,9,7)
    loop((1.01*cos(a),.307,1.01*sin(a)),.3,.037,gold,n=12)
    for k in range(2):
        oval((sin(a)*.839,2.25,cos(a)*.839),(.43-k*.12,.43-k*.12,.43-k*.12),gold if not k else glass,10,7)
    oval((sin(a)*1.13,2.25,cos(a)*1.13),.245,glass,10,6)
    oval((sin(a)*1.31,2.33,cos(a)*1.31),.101,cyan,8,5)
for k in range(14):
    a=tau*k/14
    oval((.808*sin(a),3.113,.808*cos(a)),.068,cyan,6,5)
finish(lod=.256,ao=.21)

begin("Astrolabe","outer")
lathe((0,0,0),[(0,1.3),(.22,1.3),(.38,1.12),(1.79,1.12),(1.88,1.27),(2.04,1.27)],ivory,20)
for y,r in [(.17,1.31),(.49,1.12),(1.58,1.12),(1.86,1.24),(2,1.29)]:
    loop((0,y,0),r,.058,gold,n=18)
for j in range(10):
    a=tau*j/10
    p=(sin(a)*1.08,1.05,cos(a)*1.08)
    oval(p,(.26,.465,.26),navy,8,6,k=.64)
    oval((p[0]*1.09,1.05,p[2]*1.09),(.185,.36,.185),cyan,8,6,k=.66)
lathe((0,2,0),[(0,1.23),(.25,1.21),(.68,1.03),(.93,.82),(1.14,.42),(1.18,.06)],glass,20,wave=.044)
for j in range(6):
    a=tau*j/6
    pipe([(cos(a)*1.26*cos(k*.24),2+1.18*sin(k*.24),sin(a)*1.26*cos(k*.24)) for k in range(7)],.038,gold,5)
for k in range(2):
    a=(0,2.59,-.34)
    def scope(t):return (0,2.59+t*.53,-.34-t*.85)
    if k==0:pipe([scope(0),scope(1.95)],.37,navy,12)
    else:
        for i in (.95,1.46,1.94):pipe([scope(i),scope(i+.081)],.43,gold,12)
        oval(scope(2.06),(.343,.343,.12),cyan,12,6,tilt=.56)
star(0,3.54,0,.37,gold)
finish(lod=.29,ao=.233)

begin("FrostQuartz","outer")
for i in range(7):
    a=i*2.399
    x,z=(.88*cos(a),.88*sin(a)) if i else (0,0)
    h=2.24+.52*cos(a*3) if i else 4.77
    c=["7fffe8","5777ff","8deaff","ffb5fa"][i%4]
    r=.635 if not i else .42
    def point(j,t,f):
        return (x*(.79+t*.82)+r*f*cos(j*tau/6),t*h,z*(.79+t*.82)+r*f*sin(j*tau/6))
    layer([[point(j,t,f) for j in range(6)] for t,f in [(0,.46),(.19,1),(.771,.873),(.782,.865),(.986,.07),(1,.008)]],c)
    for j in (0,2,4):pipe([point(j,.23,.997),point(j,.776,.879),point(j,1,.02)],.018,ivory,4)
    oval((x,.27,z),(.64,.36,.56),"8371e5",8,5)
loop((0,1.07,0),.66,.043,gold,n=10)
finish(lod=.34,ao=.17)

begin("BonbonTree","outer")
pipe([(0,0,0),(.16,.3,0),(.04,.77,.1),(-.15,1.24,0),(-.12,2.25,.04),(0,3,0)],lambda t:.43-t*.273,"963b62",10)
for j in range(5):
    a=j*tau/5
    x,z=cos(a),sin(a)
    pipe([(x*.89,.024,z*.89),(x*.4,.26,z*.4),(0,.57,0)],lambda t:.047+t*.15,"782950",7)
    pipe([(0,1.12,0),(x*.73,1.73,z*.73),(x,2.56,z)],.122,"943755",7)
    oval((x*.97,2.63+j*.096,z*.97),(.813,.904,.813),"ef649c" if j%2 else "ffaec3",11,8)
    oval((x*1.52,2.63,z*1.52),(.18,.22,.18),gold,8,6)
    for k in range(3):
        q=a+.42*k
        oval((.965*cos(q),3.37+.29*sin(q*3),.965*sin(q)),(.611,.74,.565),["ff7eb4","ff999c","ffbeaa"][k],9,6)
oval((0,3.69,0),(1.145,.826,1.11),"fff3d4",13,9)
oval((.055,4.52,0),.39,"d32559",10,8)
pipe([(0,4.83,0),(.16,5.08,0),(.43,5.21,0)],.046,"228755")
oval((-.22,4.947,0),(.364,.143,.22),"40ca84",9,6,angle=-.38)
finish(lod=.29,ao=.26)
save_pack("outer",str(base.parent/"assets/outer.glb"))
if "--" in sys.argv:
    destination=Path(sys.argv[sys.argv.index("--")+1]).resolve()
    if destination.exists() or destination.suffix!='.blend':raise ValueError("Choose a new file")
    for i,ob in enumerate(art.values()): ob.location.x=(i-1.5)*4.3
    bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
