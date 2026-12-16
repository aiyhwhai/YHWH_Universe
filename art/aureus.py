"""Aureus, guardian of Cloudspire. Articulated parts in game coordinates."""
from workshop import *

sun = 'ffaf20'
honey = 'b05a19'
ivory = 'ffedd1'
light = 'fff9eb'
rose = 'bd6142'
midnight = '211544'
lapis = '4842ba'
aether = '36efff'

def plait(x,y,z,dx,dy,dz,r,c,twist=0):
    # A tapered, swept lock with a curved tip and a softly ribbed section.
    path=[]
    for j in range(10):
        f=j/9
        path.append((x+dx*f+twist*sin(tau*f)*f,y+dy*f,z+dz*f+r*sin(pi*f)*.42))
    pipe(path,lambda f:r*(.022+sin(pi*(f**.701))**.81),c,9)

def portrait():
    begin('Oracle','cloudspire')
    # Burnished fur and a long tapered bridge, high cheekbones, velvet ears.
    oval((0,.024,0),(.815,.998,.742),'f2c99b',32,19,form=lambda x,y,z:(x*(1+.133*y),y,z))
    for sign in (-1,1):
        a=sign
        oval((a*.966,-.036,.01),(.573,.239,.176),ivory,16,10,angle=.208*a)
        oval((a*1.042,-.049,.132),(.398,.15,.07),'d6805b',16,9,angle=.233*a)
        oval((a*.439,-.123,.463),(.346,.29,.269),'ffdeb3',20,11,angle=.29*a)
        oval((a*.314,.134,.67),(.222,.119,.099),'623434',19,10,angle=.19*a)
        oval((a*.317,.132,.724),(.167,.081,.079),'ff9e13',20,9,angle=.19*a)
        oval((a*.317,.132,.761),(.136,.057,.063),'fffacc',18,9,angle=.19*a)
        oval((a*.356,.271,.679),(.341,.121,.156),light,16,9,angle=.322*a)
        plait(a*.264,.291,.783,a*.49,.197,-.233,.101,ivory,.04)
        for k in range(5):
            plait(a*(.528+.072*k),.465-.135*k,.133,a*.164,-.765,-.082,.222,'ffeac6' if k%2 else W,a*.153)
        for k in range(4):
            plait(a*(.038+.147*k),.412+.069*k,.563-.055*k,a*(.146+.086*k),.593,-.556,.168,ivory if k%2 else W,.05)
    oval((0,.594,-.22),(.94,.623,.76),ivory,22,12)
    oval((0,-.071,.716),(.228,.432,.161),'ffdcad',20,14,form=lambda x,y,z:(x*(1-.57*y),y,z-.31*y))
    for a in [-1,1]:
        oval((a*.149,-.342,.799),(.242,.194,.213),ivory,18,11)
        oval((a*.083,-.264,1.016),(.112,.063,.049),'893f2d',14,8,angle=.278*a)
        pipe([(0,-.347,1.017),(a*.086,-.429,1.003),(a*.195,-.428,.992),(a*.264,-.463,.96)],.018,'592731')
    # The central tuft projects forward, on top of two layers of wavy strands.
    oval((0,-.783,.535),(.564,.636,.336),ivory,20,14,form=lambda x,y,z:(x*(1+.394*y),y,z))
    for i in range(-6,7):
        x=i*.108
        plait(x,-.299-.114*cos(x*3),.558-.33*x*x,-.29*x,-1.167+.584*abs(x),.216,.196,'ffdfbb' if i%2 else ivory,.177)
    for i in range(-4,5):
        x=i*.116
        plait(x,-.454,.784-.51*x*x,.143*x,-1.206+.806*abs(x),.12,.166,W if i%2 else ivory,-.13)
    for a in [-1,1]:
        plait(a*.133,-.45,.888,a*.583,-.526,-.313,.157,light,a*.134)
        plait(a*.319,-.554,.849,a*.163,-.765,-.091,.139,light,a*.115)
    plait(-.015,-.52,.865,.015,-1.13,.124,.215,light,.12)
    finish(ao=.173)

    begin('Helios','cloudspire')
    for s in (-1,1):
        # Paired spirals and smaller rising horns, ridges cut across the grain.
        def horn(t):
            a=1.99-4.91*t
            return (s*(1.106+(.832-.369*t)*cos(a)),.067+(.904-.366*t)*sin(a),-.21+.494*t)
        def tusk(t):
            return (s*(1.02+2.442*t-1.281*t**5),-.445+.056*t-.531*sin(2.177*pi*t),.266+.541*t)
        for curve,w,n in [(horn,.318,60),(tusk,.191,44)]:
            pipe([curve(i/n) for i in range(n+1)],lambda f:w*(1-.976*f**1.41)*(1-.106*cos(f*n*pi/3)**10),lambda j,k:('bd5b10' if j%3==0 else ('ffb12b' if k<6 else 'e98012')),12)
        loop((s*.705,.752,-.187),.334,.052,L,'x',22)
    finish(ao=.097)

    begin('Diadem','cloudspire')
    for r,h in [(.701,.859),(.675,.944)]:
        loop((0,h,-.14),r,.055,sun,'y',34)
    for j in range(9):
        x=(j-4)*.154
        h=.36+.384*(1-abs(x))**3+(.142 if not j%2 else 0)
        z=.502-.85*x*x
        path=[(x+x*t*.381+.066*sin(t*6.28),.889+t*h,z-.083*t) for t in (0,.23,.49,.66,.85,1)]
        pipe(path,lambda f:.014+.114*(1-f**1.4),lambda j,k:['e47a12','ff9c12','ffcf30','ffe043','fff1a7'][j],9)
    prism([(-.186,.875),(0,1.191),(.186,.875),(0,.63)],.597,.146,G)
    prism([(-.092,.875),(0,1.052),(.092,.875),(0,.72)],.677,.113,aether)
    finish(ao=.096)

def regalia():
    begin('Mantle','cloudspire')
    lathe((0,0,0),[(-1.5,.817),(-1.465,.968),(-1.375,.924),(-.727,.761),(-.256,1.017),(.24,1.232),(.676,.644)],lapis,44,wave=.055)
    for h,r,c in [(-1.483,.976,G),(-1.346,.921,L),(-1.26,.883,aether)]:
        lathe((0,0,0),[(h-.039,r),(h,r+.035),(h+.039,r)],c,44,wave=.055)
    for a in [-1,1]:
        oval((a*1.09,.269,-.033),(.599,.551,.656),W,20,12)
        for i in range(7):
            oval((a*(1.109+.415*cos(i)),.31+.359*sin(i),.289),.226,ivory if i%2 else W)
        for i in range(3):
            plait(a*(.424+.331*i),-.28,.81-i*.277,a*.397,-1.084+.32*i,-.41,.295,'5c59d0',.13)
    for k in range(24):
        phi=tau*k/24
        r=.939*(1+.055*cos(phi*8))
        oval((r*sin(phi),-1.397,r*cos(phi)),.046,G if k%2 else aether,7,5)
    finish(ao=.253)
    begin('SolarChain','cloudspire')
    for i in range(19):
        t=pi*i/18
        path=[]
        for j in range(17):
            a=tau*j/16
            u,v=.192*cos(a),.118*sin(a)
            path.append((1.434*cos(t)-u*sin(t)+.691*v*cos(t)*(i%2),.342-.994*sin(t)**2+v*(.427 if i%2 else 1)-.84*sin(2*t)*u,1.11*sin(t)+u*cos(t)+.684*v*sin(t)*(i%2)+.184))
        pipe(path,.065,sun,9)
    oval((0,-.928,1.113),(.286,.314,.122),midnight)
    loop((0,-.923,1.19),.292,.063,L,'z',24)
    star(0,-.918,1.322,.245,aether)
    finish(ao=.084)
    begin('Offering','cloudspire')
    oval((.246,-.318,.214),(.423,.636,.412),'5751c8',16,11,angle=.576)
    oval((.458,-.568,.518),(.425,.372,.485),W,16,10)
    for j in range(7):
        oval((.441+.321*cos(tau*j/7),-.519+.263*sin(tau*j/7),.67),.154,ivory,10,7)
    for z in [.726,.843]:loop((.457,-.515,z),.369,.065,G,'z',18)
    for a in [-1,1]:
        oval((.464+.144*a,-.478,1.021),(.193,.243,.317),'4a2336',16,10,.78,tilt=-.206)
    finish(ao=.147)
    begin('Nimbus','cloudspire')
    for r,w,c in [(2.19,.075,G),(2.064,.025,L),(1.922,.031,'fc8e2c')]:
        loop((0,0,0),r,w,c,'z',64)
    for j in range(32):
        a=tau*j/32
        if not j%4:star(2.184*sin(a),2.184*cos(a),.145,.162,L)
        else:
            oval((2.186*sin(a),2.186*cos(a),.077),.054,light,8,5)
        pipe([(sin(a)*2.22,cos(a)*2.22,0),(sin(a)*(2.445 if j%2 else 2.71),cos(a)*(2.445 if j%2 else 2.71),0)],lambda f:.078-.075*f,G,6)
    finish(ao=.082)

def sculpt():
    portrait()
    regalia()

def stage():
    for k in ['Oracle','Helios','Diadem']:
        art[k].location.z=1.09
        art[k].location.y=-.446
    art['Nimbus'].location=(0,1.238,1.11)
    art['Nimbus'].scale=(1.174,)*3
    right=art['Offering']
    right.location=(1.143,-.138,.283)
    left=right.copy()
    scene.collection.objects.link(left)
    left.scale.x=-1
    left.location.x=-1.143
    begin("Courtyard","stage")
    rng=random.Random(222)
    for i in range(89):
        r=rng.uniform(.39,1.1)
        x=rng.uniform(-7,7)
        y=rng.uniform(-3.978,-2.16)+abs(x)*.159
        oval((x,y,rng.uniform(-6,.36)),(1.34*r,r,1.16*r),rng.choice([W,'ffdcf6','dfe5ff','f9e9ff']),16,10)
    for i in range(172):
        x=rng.uniform(-7,7)
        y=rng.uniform(-2.898,6.167)
        star(x,y,-4.56,.082 if i%7==0 else .024,L)
    for r,h,c in [(2.13,-1.91,lapis),(2.09,-1.81,sun),(1.98,-1.71,light),(1.69,-1.68,midnight)]:
        lathe((0,0,0),[(h-.1,r),(h-.022,r+.04),(h,r)],c,56)
    finish()
    for c,intensity in [('fffacc',7),('ff9e13',2),('fff1a7',3),('ffe787',1.23),(aether,1.6)]:
        n=materials[c].node_tree.nodes.get('Principled BSDF')
        n.inputs['Emission Color'].default_value=(*linear(c),1)
        n.inputs['Emission Strength'].default_value=intensity
    def lamp(k,p,c,w,r):
        lightdata=bpy.data.lights.new(k,"AREA")
        lightdata.energy=w
        lightdata.shape="DISK"
        lightdata.size=r
        lightdata.color=linear(c)
        ob=bpy.data.objects.new(k,lightdata)
        scene.collection.objects.link(ob)
        ob.location=p
        ob.rotation_euler=(V((0,0,.4))-ob.location).to_track_quat('-Z','Y').to_euler()
    lamp("Dawn",(-3,-5,6.5),"ffedcd",819,3.8)
    lamp("Blue hour",(5,-4,1.2),"badfff",509,3.4)
    lamp("Afterglow",(-3,2,2.7),"ff80bc",851,3.1)
    lamp("Sky",(3,2,4.4),"99ceff",860,2.36)
    lamp("Chin",(0,-4,-1),"ffb078",110,1.7)
    camera=bpy.data.cameras.new("Portrait")
    cam=bpy.data.objects.new('Aureus • Keeper of Cloudspire',camera)
    scene.collection.objects.link(cam)
    cam.location=(1.182,-11.91,1.224)
    cam.rotation_euler=(V((0,0,.59))-cam.location).to_track_quat('-Z','Y').to_euler()
    camera.lens=59
    scene.camera=cam
    scene.world=bpy.data.worlds.new("Royal blue")
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value=(*linear("281476"),1)
    scene.render.engine='CYCLES'
    scene.cycles.samples=72
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1440
    scene.render.resolution_y=1440
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look="AgX - Medium High Contrast"
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.camera=cam
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=4
            space.shading.type='SOLID'
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.overlay.show_overlays=False
            area.tag_redraw()
