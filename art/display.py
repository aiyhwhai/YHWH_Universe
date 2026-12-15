"""Link the game meshes into an editable, lit, camera-ready Blender diorama."""
from workshop import *

def assemble():
    # Keep modelling masters as linked sources alongside the posed illustration.
    for obj in list(art.values()):
        obj.hide_render=True
        obj.hide_set(True)
    def rig(name,parent,p=(0,0,0),k=1,roll=0,yaw=0):
        obj=bpy.data.objects.new(name,None)
        scene.collection.objects.link(obj)
        obj.empty_display_size=.15
        obj.parent=parent
        x,y,z=p
        obj.location=(x,-z,y)
        obj.scale=(k,k,k)
        obj.rotation_euler=(0,-roll,yaw)
        return obj
    def add(name,parent,p=(0,0,0),k=1,roll=0,yaw=0,tint=None):
        inst=bpy.data.objects.new(name+' • Odyssey',art[name].data)
        scene.collection.objects.link(inst)
        inst.parent=parent
        x,y,z=p
        inst.location=(x,-z,y)
        inst.scale=(k,k,k)
        inst.rotation_euler=(0,-roll,yaw)
        if tint:
            inst.material_slots[0].link='OBJECT'
            inst.material_slots[0].material=material(tint)
        return inst
    def unique(name,parent):
        obj=finish()
        obj.parent=parent
    body=rig("01   •   RocketSheep",None,(.21,.029,1.14),1.188,.192,-.217)
    face=rig("GodSheep • portrait",body,(-.29,.948,.08),1,.028,.282)
    add("Crown",face)
    add("Face",face,tint="ffac80")
    add("Laugh",face)
    add("Horn",face)
    add("Coat",body,(-.29,-.056,0))
    add("Booster",body,(0,-1.074,0))
    begin("Pixel shades","exhibit")
    for s in (-1,1):
        ear=add("Ear",face,(s*1.01,.07,.307),1,-s*.237,tint="ffc498")
        ear.scale.x=s
        for y,w,h in [(.161,.39,.166),(-.009,.324,.09),(-.113,.22,.059)]:
            x=s*.375
            prism([(x-w,y-h),(x-w,y+h),(x+w,y+h),(x+w,y-h)],1.169,.101,"171129",.038)
        for i in range(3):
            for j in range(2):
                x=s*.375-.302+i*.086+j*.179
                y=.224-.086*i
                prism([(x,y),(x+.086,y),(x+.086,y-.086),(x,y-.086)],1.236,.02,'fff9fd',0)
    unique("Shades",face)
    begin("Golden links","exhibit")
    for j in range(17):
        t=pi*j/16
        cx,cy,cz=.815*cos(t)-.29,.263-.407*sin(t),.947*sin(t)
        path=[]
        for i in range(17):
            a=tau*i/16
            u,v=.145*cos(a),.101*sin(a)
            path.append((cx-u*sin(t)+.68*v*cos(t)*(j%2),cy+v*(.54 if j%2 else 1),cz+u*cos(t)+.68*v*sin(t)*(j%2)))
        pipe(path,.044,G,9)
    unique("Necklace",body)
    add("Mitten",body,(-.993,.131,.476),1.354,-2.083)
    add("Mitten",body,(.433,.061,.46),1.03,.658)
    add("Boot",body,(-.802,-.477,.474),1.05,-.21)
    add("Boot",body,(.32,-.464,.55),1.08,.27)
    begin("Bolt","exhibit")
    prism([(-1.707,.462),(-2.311,1.026),(-2.537,.936),(-2.923,1.944),(-1.939,1.042),(-2.133,1.076)],1.119,.151,'09d8fc',.055)
    for i in range(5):
        h=.49-.086*i
        oval((-2.238-.182*i,-1.093,.025),(1.146+.155*i,h,h),['fe3958','ff8311','ffb30c','ffe75c','fffedc'][i],24,9)
    unique("Comet",body)
    for s in (-1,1):
        island=rig(("02   •   Royal court" if s<0 else "03   •   The crossing"),None,(s*5.312,-1.74,-4.24),.544 if s<0 else .553,0,-s*.312)
        add("Cliff",island)
        if s<0:add("Palace",island)
        else:
            add("Halo",island,(0,1.71,0))
            add("Atom",island,(0,1.742,.306))
        for sign in (-1,1):
            add("Willow",island,(sign*2.628,0,-1.164),.741)
            add("Twist",island,(sign*2.819,0,.998),1,-sign*.157)
            add("Bloom",island,(1.54*sign,0,2.352),1)
            add("Lantern",island,(2.14*sign,0,1.709),.765)
        begin("Island turf "+str(s),"exhibit")
        lathe((0,0,0),[(-.21,3.682),(-.036,3.816),(.064,3.726)],"59d4ad",52)
        for i,c in enumerate(["7ff8ff",M,"2a96ed","91faff","00ced7",ice]):
            pipe([(.71+i*.174, .091,3.264),(.71+i*.182,-.056,3.891),(.71+i*.188,-.491,4.118),(.71+i*.218,-6.134,4.235)],.122,c,8)
        unique("Turf",island)
    back=rig("04   •   Outer space",None)
    begin('Skyline','exhibit')
    for j,c in enumerate(["ef477c","ff8851",G,"59ecac","24c6ff","9277ff"]):
        r=7.8-.243*j
        pipe([(cos(i*pi/60)*r,-2+r*sin(i*pi/60),-8.735) for i in range(61)],.136,c,8)
    for j in range(41):
        x=rand.uniform(-11,11)
        y=rand.uniform(-5.4,-3.873)
        r=rand.uniform(.49,1.41)
        oval((x,y,-3+rand.random()*2),(1.26*r,r,.94*r),rand.choice(['f5ddee','d2bffb','ffbfd5','fff1ea']),14,11)
    for j in range(88):
        x=rand.uniform(-11,11)
        y=rand.uniform(-5.4,6.51)
        if j%6:oval((x,y,-10),rand.uniform(.016,.061),W,7,5)
        else:star(x,y,-9,rand.uniform(.062,.222),L)
    oval((5.726,3.055,-6.79),1.21,'ff8976',36,24)
    loop((5.726,3.055,-6.79),2.084,.099,'ffc460','y',48,10)
    oval((-6.831,3.26,-9.6),.789,S,32,18)
    unique("Stars",back)
    # A linked asset library below the camera, available for rearrangement.
    assets=rig("05   •   Character and venue library",None,(0,-10,-3))
    for j,key in enumerate(["Pack","Movies","Club","Velvet","Sofa","Window","Incubator"]):
        add(key,assets,((j-3)*3.42,0,0),.79)
    for key in ["09d8fc","7ff8ff","fffedc","ffe75c","ffe787"]:
        if key in materials:
            shader=materials[key].node_tree.nodes.get('Principled BSDF')
            shader.inputs['Emission Color'].default_value=(*linear(key),1.)
            shader.inputs['Emission Strength'].default_value=1.6 if key!="ffe787" else .45
    def lamp(name,p,target,c,w,r):
        light=bpy.data.lights.new(name,"AREA")
        light.energy=w
        light.shape='DISK'
        light.size=r
        light.color=linear(c)
        obj=bpy.data.objects.new(name,light)
        scene.collection.objects.link(obj)
        obj.location=p
        obj.rotation_euler=(V(target)-V(p)).to_track_quat('-Z','Y').to_euler()
    lamp('Key • sunrise',(-4.4,-5.7,7.77),(0,0,0),'fff3dc',1550,5.1)
    lamp('Fill • lagoon',(5.8,-3.82,3.44),(0,0,.2),'bbdeff',1104,4.1)
    lamp('Rim • sugar',(1.1,3.17,6.545),(0,0,0),'ffc9f1',1974,3.28)
    lamp('Bounce • sunset',(0,-3.7,-3.383),(0,0,-.8),'ffacbc',416,4.3)
    camera=bpy.data.cameras.new("Odyssey • 50mm")
    cam=bpy.data.objects.new("Candy Kingdom",camera)
    scene.collection.objects.link(cam)
    cam.location=(0,-15.8,1.465)
    cam.rotation_euler=(V((0,0,.01))-cam.location).to_track_quat('-Z','Y').to_euler()
    camera.lens=50
    scene.camera=cam
    scene.world=bpy.data.worlds.new("Periwinkle")
    scene.world.color=linear('342169')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(*linear("422289"),1)
    scene.render.engine='CYCLES'
    scene.cycles.samples=36
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1800
    scene.render.resolution_y=1125
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform="AgX"
    scene.view_settings.look="AgX - Medium High Contrast"
    for screen in [bpy.context.screen] if bpy.context.screen else []:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_perspective='CAMERA'
                space.region_3d.view_camera_zoom=8
                space.shading.type='SOLID'
                space.shading.color_type='MATERIAL'
                space.shading.show_cavity=True
                space.overlay.show_overlays=False
