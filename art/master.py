"""Reconstruct editable assemblies with live-game placements and append eight native sculpt libraries."""
import bpy,sys,json,base64,math,tempfile
from pathlib import Path
from mathutils import Vector,Matrix
if not bpy.app.background or bpy.data.filepath:raise RuntimeError('Use factory startup in background mode')
stream,sources,destination=map(lambda x:Path(x).resolve(),sys.argv[sys.argv.index('--')+1:][:3])
if destination.exists() or destination.suffix!='.blend':raise ValueError("Choose a new blend file")
bpy.ops.wm.read_factory_settings(use_empty=True)
data=json.loads(stream.read_text())
basis=Matrix.Rotation(math.pi/2,4,'X')
meshes={}
images={}
paints={}
with tempfile.TemporaryDirectory() as temp:
    for name,png in data['images'].items():
        f=Path(temp)/(name+'.png')
        f.write_bytes(base64.b64decode(png.split(',')[1]))
        im=bpy.data.images.load(str(f))
        im.pack()
        im.filepath='//packed/'+f.name
        images[name]=im
for k,g in data['geo'].items():
    m=bpy.data.meshes.new(g['name'])
    idx=g['tri']
    m.from_pydata([basis.to_3x3()@Vector(p) for p in g['p']],[],[idx[j:j+3] for j in range(0,len(idx)-2,3)])
    if g['uv']:
        uv=m.uv_layers.new(name='Surface')
        uv.data.foreach_set("uv",[x for l in m.loops for x in g['uv'][l.vertex_index]])
    if g['colors']:
        ca=m.color_attributes.new(name="Dye",domain='POINT',type='FLOAT_COLOR')
        ca.data.foreach_set("color",[x for col in g['colors'] for x in col])
    if not g['name'].endswith('BoxGeometry'):
        for poly in m.polygons:poly.use_smooth=True
    m.validate(verbose=False)
    m.update()
    meshes[k]=m
def material(color,unlit=False,rough=.44,metal=.12,tex=None,painted=False):
    key=(tuple(color),unlit,rough,metal,tex,painted)
    if key in paints:return paints[key]
    mat=bpy.data.materials.new(('Glow' if unlit else 'Finish')+' %03d'%len(paints))
    paints[key]=mat
    mat.use_nodes=True
    mat.diffuse_color=(*color,1)
    n=mat.node_tree.nodes
    link=mat.node_tree.links.new
    shader=n['Principled BSDF']
    shader.inputs['Roughness'].default_value=.44 if rough is None else rough
    shader.inputs['Metallic'].default_value=.09 if metal is None else metal
    socket=shader.inputs['Base Color']
    socket.default_value=(*color,1)
    if painted or tex:
        if tex:
            reader=n.new('ShaderNodeTexImage')
            reader.image=images[tex]
        else:
            reader=n.new('ShaderNodeVertexColor')
            reader.layer_name='Dye'
        reader.location=(-700,250)
        mix=n.new('ShaderNodeMixRGB')
        mix.location=(-340,210)
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1
        mix.inputs[2].default_value=(*color,1)
        link(reader.outputs[0],mix.inputs[1]);link(mix.outputs[0],socket)
    if unlit:
        shader.inputs['Emission Strength'].default_value=1.18
        if socket.is_linked:link(socket.links[0].from_socket,shader.inputs['Emission Color'])
        else:shader.inputs['Emission Color'].default_value=(*color,1)
    return mat
def item(col,name,obj=None):
    o=bpy.data.objects.new(name,obj)
    col.objects.link(o)
    return o
def aim(o,xyz,target):
    o.location=xyz
    o.rotation_euler=(Vector(target)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
def arrange(scene,key):
    col=bpy.data.collections.new(key)
    scene.collection.children.link(col)
    root=item(col,key+' · pivot')
    root.empty_display_size=.33
    for g,mat,c,light,r,metal,tex,exhaust in data['scenes'][key]:
        m=meshes[g]
        a=material(c,light,r,metal,tex, bool(data['geo'][g]['colors']))
        if not len(m.materials):m.materials.append(a)
        o=item(col,data['geo'][g]['name'],m)
        o.parent=root
        o.material_slots[0].link='OBJECT'
        o.material_slots[0].material=a
        o.matrix_local=basis@Matrix([mat[i::4] for i in range(4)])@basis.inverted()
        if exhaust:
            size=o.scale.copy()
            for f,mul in [(1,0),(13,0),(14,.25),(16,1),(21,.9),(26,1),(31,.92),(37,1),(43,.95)]:
                o.scale=size*mul
                o.keyframe_insert('scale',frame=f)
    return root
def shoot(name,eye,target,size,first=False):
    s=bpy.context.scene if first else bpy.data.scenes.new(name)
    s.name=name
    s.world=bpy.data.worlds.new(name+' • Night')
    s.world.color=(.075,.069,.17)
    s.render.engine='CYCLES'
    s.cycles.samples=96
    s.cycles.use_denoising=False
    s.render.resolution_x=1440;s.render.resolution_y=900
    s.render.fps=30
    s.view_settings.view_transform='AgX'
    cam=item(s.collection,'Lens',bpy.data.cameras.new(name))
    s.camera=cam
    cam.data.lens=47
    aim(cam,eye,target)
    for i,(p,c,w) in enumerate([((.5,.4,1.6),(1,.89,.76),42),((-1,-.4,.74),(.2,.52,1),46),((.3,-1,1.05),(.98,.19,.4),35),((-.5,.9,.47),(.59,.89,1),14)]):
        a=item(s.collection,'Softbox '+str(i),bpy.data.lights.new('Area','AREA'))
        a.data.color=c;a.data.energy=w*size**2;a.data.size=size*.87
        aim(a,Vector(target)+Vector(p)*size,target)
    return s
def disc(s,name,outer,inner,z,base,glow=False):
    n=128
    p=[(r*math.cos(j*math.tau/n),r*math.sin(j*math.tau/n),z) for r in [outer,inner] for j in range(n)]
    m=bpy.data.meshes.new(name)
    m.from_pydata(p,[],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
    m.materials.append(material(base,glow,.26,.45))
    item(s.collection,name,m)
s=shoot('01 • Motor club | 11 turntables',(6.28,5.86,3.54),(0,0,.79),4,True)
disc(s,'Stage',38,.0001,-.029,(.024,.028,.054))
for i,r in enumerate([2.92,3.06,3.34]):
    disc(s,'Inlay',r,r-.017,-.022,(.075,.85,.82) if i!=1 else (.95,.05,.22),True)
s.frame_end=1320
for i,k in enumerate(key for key in data['scenes'] if key.startswith('Vehicle')):
    a=1+i*120
    s.timeline_markers.new(k,frame=a)
    root=arrange(s,k)
    for frame,scale in [(a-1,0),(a,1),(a+119,1),(a+120,0)]:
        root.scale=(scale,)*3
        root.keyframe_insert('scale',frame=frame)
    for frame,angle in [(a,0),(a+120,math.tau)]:
        root.rotation_euler.z=angle
        root.keyframe_insert('rotation_euler',index=2,frame=frame)
    for fc in root.animation_data.action.fcurves:
        for point in fc.keyframe_points:point.interpolation='LINEAR' if fc.data_path=='rotation_euler' else 'CONSTANT'
s.frame_set(1)
for num,(key,eye,target,size) in enumerate([
    ('Centre Court',(18,-36,25),(0,1,1),17),
    ('WallSheep',(21,-42,24),(0,0,.7),17),
    ('Sheep for Speed',(-24,-53,28),(0,0,-1),24),
    ('Rocket recovery',(7,-14,1.2),(0,0,-.8),5)
],2):
    world=shoot('%02d • '%num+key,eye,target,size)
    ctrl=arrange(world,key)
    if num==5:
        world.frame_end=43
        for f,d in [(1,0),(8,-.52),(14,-1.91),(19,-2.58),(23,-2.33),(32,.68),(43,1.44)]:
            k=min(1,(f-1)/22)
            ctrl.rotation_euler.x=-math.tau*k*k*(3-2*k)
            ctrl.rotation_euler.y=.74*math.sin(ctrl.rotation_euler.x)
            ctrl.location.z=d
            for prop in ['location','rotation_euler']:ctrl.keyframe_insert(prop,frame=f)
        for f,n in [(1,'Step off'),(14,'Ignition cue'),(23,'Full turn'),(32,'Flight')]:world.timeline_markers.new(n,frame=f)
        world.frame_set(1)
for j,name in enumerate(['build','Motors','WallSheep','centre_court','stardust','cloudspire','constellation','moonpool'],6):
    with bpy.data.libraries.load(str(sources/(name+'.blend')),link=False) as (src,dst):
        dst.scenes=list(src.scenes)
    for scene in dst.scenes:scene.name='%02d • Source | '%j+name
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.type='SOLID'
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.shading.show_shadows=True
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=10
            space.region_3d.view_distance=9
notes=bpy.data.texts.new('START HERE • RocketSheep')
notes.write("""RocketSheep Odyssey  /  16 December 2026
Use the scene menu at the top right. Scene 01 has 11 named collections, one ride every 120 frames.
Start frames 1, 121, 241, 361, 481, 601, 721, 841, 961, 1081, 1201. Inactive turntable pivots are scaled to zero.
Scenes 02 to 05 contain the stadium, WallSheep, the motor club island and a recovery motion study.
Scenes 06 to 13 are the appended source scenes. Toggle overlays to see rig pivots and cameras.
The presentation assemblies preserve the opaque game geometry and use packed maps and vertex colours in Cycles.
Interactive shaders, transparent effects, market data and game logic run in the browser. The recovery study uses keyframed exhaust ignition.
Source scenes and assemblies are independent. Edit art scripts to regenerate the shipped game packs.
This project includes no wallet, player data or live service credentials.""")
print('SCENES',len(bpy.data.scenes),'OBJECTS',len(bpy.data.objects),'IMAGES',len(images))
bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
