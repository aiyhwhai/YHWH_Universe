"""Sheep for Speed. Separate paint, glass and running gear for live modification."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
from workshop import *
white="ffffff"
ink="141631"
# Car sections run from the front splitter to the diffuser. Two shoulder
# curves flare around the matching wheel cut-outs. Negative Z is forward.
for i,(length,width,roof,nose,tail,screen,back,hips) in enumerate([
 (2.24,1,1.31,.53,.77,-1.02,1.48,.06),
 (1.97,.94,1.52,.64,.85,-1.12,1.70,.02),
 (2.46,1.05,1.29,.79,.78,-.77,1.49,.048),
 (2.30,1,1.25,.62,.75,-.91,1.60,.085),
 (2.43,1.12,1.14,.36,.78,-1.27,1.59,.102),
 (2.35,1.1,1.09,.39,.66,-1.51,1.28,.115)]):
    begin('Shell'+str(i),'motors')
    rows=[]
    for j in range(75):
        t=(j/74)*2-1
        z=t*length
        d=abs(abs(z)-length*.605)
        w=width*(.942-.165*abs(t)**13+.064*exp(-d*d/.2)+hips*max(0,t))
        h=.826-(.826-nose)*max(0,-t)**2-(.826-tail)*max(0,t)**3
        base_y=.145+.047*abs(t)**6
        if d<.435:base_y=.387+sqrt(.435**2-d**2)
        f=max(h-.058+.13*exp(-d*d/.244),base_y+.045)
        profile=[(0,h),(.43*w,h-.007),(.67*w,h-.031),(.83*w,f+.013),(.94*w,f),(w,f-.055),(.995*w,.43*f+.57*base_y),(.982*w,base_y),(.80*w,base_y-.01),(.69*w,.165),(0,.141)]
        rows.append([(x,y,z) for x,y in profile]+[(-x,y,z) for x,y in profile[-2:0:-1]])
    layer(rows,white)
    def canopy(q):
        z=screen+(back-screen)*q
        rise=min(1,q/(.27 if i==1 else .371),(1-q)/(.091 if i==1 else .321))
        w=width*(.852-.21*rise-.042*abs(2*q-1))
        h=.77+(roof-.78)*(.35*rise+.65*sin(rise*pi*.5))+.023*sin(q*pi)
        return w,h,z
    for s in [-1,1]:
        pipe([(s*w,h-.044,z) for w,h,z in [canopy(j/28) for j in range(29)]],.037,white,6)
        for t in [.58,.71 if i==1 else .82]:
            w,h,z=canopy(t)
            pipe([(s*w,h-.05,z),(s*width*.847,.779,z+.147)],.031,white,6)
        pipe([(s*.76,.855,-.468),(s*1.05,.859,-.492)],.035,white,7)
        oval((s*1.074,.89,-.488),(.156,.068,.095),white,10,5,k=.68)
    layer([[(w*x,h+.006+y,z) for x,y in [(-1,-.068),(-.94,-.01),(-.71,.008),(0,.027),(.71,.008),(.94,-.01),(1,-.068),(.89,-.089),(-.89,-.089)]] for w,h,z in [canopy(.36+j*(.52 if i==1 else .314)/9) for j in range(10)]],white)
    finish(ao=.17)
    begin('Glass'+str(i),'motors')
    layer([[(s*x,y,z) for s in [1,-1] for x,y in ([(.0,h),(.77*w,h-.021),(w,h-.066),(.848*width,.766),(.71*width,.708)] if s==1 else [(.71*width,.708),(.848*width,.766),(w,h-.066),(.77*w,h-.021)])] for w,h,z in [canopy(j/34) for j in range(35)]],white)
    finish(ao=.08)
# SpaceSheep shell, sponsons and lift strakes.
for j,(width,wing,sweep,nose,aft) in enumerate([(.64,1.48,1.21,-2.36,1.83),(.54,1.18,1.77,-2.89,2.1),(.74,2.13,.53,-2.11,1.61),(.53,1.69,-1.32,-1.85,1.92),(.61,1.8,1.62,-2.46,2.12)]):
    i=j+6
    begin('Shell'+str(i),'motors')
    def section(x,y,z,w,h):
        return [(x+u*w,y+v*h,z) for u,v in [(0,1),(.62,.85),(.91,.42),(1,-.25),(.81,-.74),(.22,-1),(-.22,-1),(-.81,-.74),(-1,-.25),(-.91,.42),(-.62,.85)]]
    layer([section(0,y,z,w*width,h) for z,y,w,h in [(nose,.58,.17,.052),(nose+.19,.59,.32,.102),(-1.28,.68,.77,.24),(-.51,.71,1,.31),(.49,.66,1.1,.39),(1.54,.72,.92,.28),(aft,.79,.51,.22)]],white)
    for s in [-1,1]:
        layer([[(s*x,y+a,z+b) for a,b in [(0,-l),(.102,-l*.46),(.112,.57*l),(0,l),(-.075,.71*l),(-.069,-.62*l)]] for x,y,z,l in [(.21,.57,.03,1.19),(.69,.61,.144,.99),(wing*.87,.71,sweep,.48),(wing,.97,sweep+.17,.219)]],white)
        layer([section(s*x,y,z,w,h) for x,y,z,w,h in [(.66,.62,-2.59 if j==3 else -.97-j*.148,.069,.067),(.81,.59,-.41,.2,.17),(.9,.71,.49,.296,.26),(.94,.77,1.39,.328,.318),(.94,.77,1.77,.28,.291)]],white)
        pipe([(s*.418,.776,-.88),(s*.375,1.018,-.19),(s*.35,1.008,.55),(s*.364,.815,.976)],.035,white,6)
    finish(ao=.23)
    begin('Glass'+str(i),'motors')
    oval((0,.965,-.084),(.441,.356,1.19),white,22,12,k=.91,tilt=.104)
    finish(ao=.1)
begin("RamMascot","motors")
oval((0,0,0),(.38,.337,.322),"fff6e3",16,11)
oval((0,-.036,-.205),(.278,.266,.214),ink,15,12)
for side in [-1,1]:
    oval((side*.377,.07,.01),(.162,.091,.095),ink,10,7,angle=side*.19)
    pipe([(side*(.317+.12*cos(t)),.176+.147*sin(t),-.054-t*.021) for t in [a*.28 for a in range(20)]],.046,G,8)
    oval((side*.116,-.024,-.406),(.046,.065,.016),"65ffed",9,6)
for n in range(5):oval((.226*cos(n*1.53),.219+.055*sin(n*1.53),-.144+.11*sin(n*1.53)),.143,"fffbee",9,7)
pipe([(-.049,-.152,-.39),(0,-.18,-.393),(.049,-.152,-.39)],.012,"ffadad",6)
finish(ao=.18)
begin("SpeedLift","motors")
for s in [-1,1]:
    for j in [-1,1]:
        x=s*2.88
        z=j*1.15
        lathe((x,0,z),[(0,.33),(.21,.323),(.31,.193),(3.68,.169),(3.86,.24),(4,.178)],ink,10)
        for y in [.29,1,3.54,3.79]:lathe((x,y,z),[(0,.235),(.095,.235)],"66fbde",10)
        pipe([(x,.21,z),(s*1.291,.21,z)],.108,"414564",6)
    pipe([(s*2.88,3.83,-1.15),(s*2.88,3.83,1.15)],.14,"535072",7)
finish(ao=.24)
save_pack("motors",str(base.parent/'assets/motors.glb'))
if '--' in sys.argv:
    output=Path(sys.argv[sys.argv.index('--')+1]).resolve()
    if output.exists() or output.suffix!='.blend':raise ValueError("Choose a new file")
    for i in range(11):
        for p in ["Shell","Glass"]:
            m=art[p+str(i)]
            m.location=((i%6-2.5)*4.4,6*(i//6),0)
            m.data.materials[0]=material("13365a" if p=="Glass" else ["ff4232","28eabd","ffbc29","947efc","f32287","ffffec"][i%6])
    art['RamMascot'].location=(3,-5,1)
    art['SpeedLift'].location=(-3,-5,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
