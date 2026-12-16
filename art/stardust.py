"""Game props in metres. Blender local coordinates are converted by workshop."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
from workshop import *

gold,honey,ink,pearl,sky,ice,rose,blue,lime="ffb02c","ffe374","231b51","fff7de","32dbea","acfffe","ee2264","2359da","c2fa24"
def part(name):begin(name,"stardust")
def end(lod=.29):finish(lod=lod,ao=.2)
sides=(-1,1)
part("OrbitStar")
star(0,0,0,1.08,"e87814")
for s in sides:
    star(0,0,s*.14,.94,"ffc913")
    star(0,0,s*.262,.55,honey)
    oval((-.08,.12,s*.37),(.11,.055,.022),pearl,7,4,angle=.54)
end(.47)

part("CometPin")
lathe((0,0,0),[(-.26,.78),(-.19,1),(.1,1),(.21,.89)],ink,16,'z')
loop((0,0,.15),.88,.105,gold,'z',18)
oval((0,0,.16),(.84,.84,.19),blue,15,7)
star(0,0,.33,.741,honey)
for s in sides:
    for i,c in enumerate([pearl,sky,gold]):
        x=1.89-i*.24
        y=.57-i*.37
        prism([(s*.81,y-.26),(s*x,y+.24),(s*(x-.25),y-.24),(s*.82,y-.56)],-.13,.24,c)
end()

part("LaunchPod")
lathe((0,0,0),[(-.47,.2),(-.32,.19),(-.25,.25),(-.16,.33)],ink,16)
oval((0,0,0),(.399,.419,.399),pearl,16,10)
lathe((0,0,0),[(.17,.368),(.28,.329),(.411,.247),(.626,.041)],rose,16)
for y,r in [(-.427,.197),(-.174,.359),(.185,.372)]:
    loop((0,y,0),r,.026,gold,n=16)
oval((0,.63,0),.062,honey,8,6)
for s in sides:
    prism([(s*.253,.113),(s*.463,-.11),(s*.51,-.387),(s*.317,-.255)],0,.17,rose)
    oval((s*.401,-.208,0),(.064,.12,.099),gold,7,5)
loop((0,.029,.383),.189,.048,ink,'z',16)
oval((0,.029,.397),(.177,.177,.084),sky,12,8)
star(0,.026,.478,.12,honey)
oval((-.083,.124,.462),.033,pearl,8,4)
end()

# The outer hoop and strings remain separate so gear rank can recolour the frame.
part("TourGrip")
lathe((0,0,0),[(-.095,.079),(-.058,.09),(.013,.072),(.31,.065),(.39,.047)],ink,12)
for i in range(7):
    loop((0,i*.041,0),.07,.009,sky if i%3 else pearl,n=10,sides=4)
for s in sides:
    pipe([(0,.24,0),(.06*s,.36,0),(.22*s,.49,0),(.41*s,.651,0)],.046,gold)
    pipe([(.51*s*sin(i*pi/16),1+.51*cos(i*pi/16),.064) for i in range(17)],.019,ink,5)
    oval((s*.52,1,0),(.034,.12,.063),pearl,8,5)
star(0,.351,.059,.079,honey)
end(.35)
part("TourBall")
oval((0,0,0),1,lime,24,16)
for s in sides:
    def seam(a):
        u=.63+.37*sin(a)**2
        return (u*cos(a),u*sin(a),s*sqrt(max(.001,1-u*u)))
    pipe([seam(tau*i/32) for i in range(33)],.057,pearl,5)
end(.34)

part("RegattaCup")
lathe((0,0,0),[(0,.6),(.07,.67),(.19,.62),(.33,.51),(.46,.51)],ink,12)
lathe((0,0,0),[(.38,.54),(.48,.53),(.59,.29),(.77,.137),(1,.19),(1.2,.53),(1.61,.777),(1.85,.847),(1.97,.851),(2,.797),(1.84,.77),(1.41,.551),(1.37,.11)],gold,22)
for y,r in [(.14,.648),(.81,.196),(1.955,.86)]:
    loop((0,y,0),r,.049,honey,n=18)
for s in sides:
    pipe([(s*.81,1.8,0),(s*1.14,1.91,0),(s*1.24,1.76,0),(s*1.13,1.451,0),(s*.83,1.231,0),(s*.51,1.26,0)],.091,gold)
    oval((0,1.589,s*.756),(.345,.34,.102),blue,11,7)
    star(0,1.61,s*.859,.279,honey)
end()

# Swept, ribbed bodywork and a flared nozzle aligned with the wake ribbons.
part("DeltaJet")
for s in sides:
    def aero(x,y,z):
        return [(x,y+.12,z+.15),(x,y+.154,z-.16),(x,y+.018,z-.39),(x,y-.087,z-.33),(x,y-.041,z+.154)]
    layer([aero(s*x,y,z) for x,y,z in [(.29,.11,.44),(.51,.13,.373),(1.09,.096,-.314),(1.71,.12,-.933),(1.8,.24,-1.12)]],blue)
    prism([(s*1.04,.16),(s*1.55,.65),(s*1.74,.19),(s*1.6,.074)],-.985,.23,rose)
    lathe((s*.962,.137,0),[(-1.207,.163),(-.884,.269),(-.4,.221),(.152,.028)],ink,12,'z')
    for z,r,c in [(-1.168,.176,gold),(-1,.234,pearl),(-.55,.236,sky)]:loop((s*.962,.137,z),r,.031,c,'z',12)
    oval((s*.962,.137,-1.2),(.151,.151,.049),ice,10,5)
    pipe([(s*.49,.235,.541),(s*1.02,.216,-.137),(s*1.74,.284,-.886)],.052,pearl,6)
end()
part("MachPylon")
lathe((0,0,0),[(0,1.05),(.58,1.14),(2,.88),(5.4,.91),(7.7,1.15),(8.2,.74)],ink,10)
for s in sides:
    prism([(s*.5,1.22),(s*1.58,2.77),(s*.65,5.75),(s*.31,4.52)],.128,.79,blue)
    pipe([(s*.26,.48,1.051),(s*.25,1.32,.94),(s*.34,5.113,.889),(s*.5,7.236,1.08)],.093,sky if s==1 else rose)
for y,r in [(.69,1.124),(6.79,1.08),(7.52,1.17)]:
    loop((0,y,0),r,.126,pearl,n=12)
for j in range(3):
    pipe([(-.82,j*.8+2.7,.98),(0,j*.8+3.26,1.05),(.82,j*.8+2.7,.98)],.118,honey,5)
end()


# Both boards keep the centre flat under the rider and curve up at the tips.
for surf in (True,False):
    part("PearlLongboard" if surf else "FrostCarver")
    def curve(z):return max(0,abs(z)-.83)**2*(.49 if surf else .87)
    def width(z):
        f=abs(z)/((1.72 if z<0 else 1.33) if surf else 1.42)
        return (.51 if surf else .457+.082*f*f)*sqrt(max(.001,1-f**(2.4 if surf else 7)))
    def cut(j):
        z=(-(1.72 if surf else 1.42)*(-j) if j<0 else (1.33 if surf else 1.42)*j)/11
        return [(cos(a)*width(z),.065+.075*sgnpow(sin(a),.38)+curve(z),z) for a in [tau*i/14 for i in range(14)]]
    layer([cut(j) for j in range(-11,12)],"ffe07e" if surf else "3e2885")
    for s in sides:
        for i,col in enumerate((rose,sky)):
            pipe([(s*width(z)*(.61-.28*i),.137+curve(z),z) for z in [a*.12 for a in range(-11,11)]],.039 if not i else .027,col,6)
        oval((0,.149,s*.49),(.379,.032,.172),ink,10,5,k=.58)
        if surf:
            oval((s*.208,-.121,.89),(.029,.17,.185),blue,8,6,tilt=-.45)
        else:
            pipe([(-.29,.17,s*.49),(-.21,.29,s*.45),(.21,.291,s*.45),(.29,.17,s*.49)],.057,ice,6)
    for s in sides:
        pipe([(s*width(z)*.951,.096+curve(z),z) for z in [a*.12 for a in range(-11,11)]],.018,ice,5)
        for j in range(-1,2):
            oval((s*.241,.186,.48+j*.073),(.023,.011,.021),gold,6,4)
    for i in range(3):
        z=-1.24+.148*i
        pipe([(-.24,.148+curve(z),z),(0,.148+curve(z-.113),z-.113),(.24,.148+curve(z),z)],.045,pearl if i else rose,6)
    end()

part("CoralBuoy")
lathe((0,0,0),[(-.41,.4),(-.06,.56),(.22,.587),(.36,.44),(.47,.308),(.89,.17)],"ff4f29",14)
for y,r,c in [(-.04,.531,ink),(.22,.55,pearl),(.38,.389,pearl),(.819,.178,ink)]:
    loop((0,y,0),r,.075,c,n=14)
oval((0,.91,0),.21,honey,10,6)
star(0,.05,.6,.23,honey)
end()
part("Slidefin")
# Soft shell crab with two eyestalks
oval((0,0,0),(.594,.461,.5),"722ecc",14,9)
for s in sides:
    oval((s*.413,-.298,0),(.218,.16,.253),rose,9,6)
    oval((s*.264,.201,.354),(.198,.226,.199),pearl,11,7)
    oval((s*.245,.2,.509),(.103,.14,.079),ink,10,6)
    oval((s*.246-.029,.247,.581),.036,pearl,7,5)
    pipe([(s*.25,.284,0),(s*.45,.525,-.048),(s*.521,.64,-.111)],.052,ink,6)
    oval((s*.536,.65,-.111),.108,honey,9,6)
    oval((s*.341,-.032,.409),(.112,.047,.044),rose,7,5)
pipe([(-.147,-.092,.493),(0,-.041,.51),(.15,-.092,.493)],.023,ink,5)
end()
part("SundialMask")
oval((0,0,0),(.696,.651,.646),ink,12,8)
for s in sides:
    prism([(s*.012,.283),(s*.618,.581),(s*.479,.313),(s*.057,.142)],.476,.162,gold)
    oval((s*.228,.188,.566),(.143,.094,.069),honey,9,6,angle=s*.302)
    pipe([(s*.44,.027,0),(s*.726,.359,0),(s*.8,.677,-.098),(s*.696,.913,-.179)],lambda t:.241*(1-t)+.014,"9652e2",8)
    for j in range(3):
        prism([(s*.167,-j*.115),(s*.524,.09-j*.115),(s*.366,-.094-j*.115),(s*.077,-.081-j*.115)],.529,.111,blue if j else sky)
    oval((s*.601,-.197,.02),(.123,.244,.193),rose,9,6)
loop((0,.517,0),.503,.049,gold,n=16)
star(0,.611,.479,.203,ice)
end()
part("Chorus")
lathe((0,0,0),[(0,.64),(.18,.65),(.35,.394),(1.2,.25),(1.31,.45)],ink,12)
for h,r in [(.21,.604),(.444,.35),(1.216,.3)]:loop((0,h,0),r,.043,gold,n=12)
for i in range(7):
    a=tau*i/7
    oval((sin(a)*.475,1.66+cos(a)*.494,0),(.223,.381,.148),rose if i%2 else "ff9166",8,5,angle=-a)
oval((0,1.66,.018),(.436,.43,.207),gold,12,7)
star(0,1.66,.24,.341,honey)
end()
part("Waylight")
lathe((0,0,0),[(0,.339),(.183,.321),(.307,.166),(1.216,.118),(1.369,.272),(1.418,.273)],ink,10)
for h,r in [(.173,.295),(1.363,.259),(2.03,.256)]:loop((0,h,0),r,.039,gold,n=10)
oval((0,1.736,0),(.298,.396,.298),ice,10,8)
for s in sides:
    pipe([(s*.232,1.387,0),(s*.347,1.691,0),(s*.219,2.053,0)],.029,gold,5)
lathe((0,0,0),[(2,.321),(2.076,.318),(2.211,.159),(2.298,.094)],rose,12)
star(0,2.394,0,.199,honey)
end()

save_pack("stardust",str(base.parent/"assets/stardust.glb"))
if "--" in sys.argv:
    destination=Path(sys.argv[sys.argv.index("--")+1]).resolve()
    if destination.exists() or destination.suffix!='.blend':raise ValueError("Choose a new file")
    for i,ob in enumerate(art.values()):
        ob.scale*=2.6/max(ob.dimensions)
        ob.location=((i%5-2)*3.65,0,3.8-3.8*(i//5)-min(v.co.z for v in ob.data.vertices)*ob.scale.z)
    bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
