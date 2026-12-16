"""Shared modeling and export functions. Coordinates at the drawing interface
are game metres (X right, Y up, Z forward). The editable file is Z up.
"""
import bpy
import bmesh
import math
import os
import json
import struct
import random
from math import sin,cos,pi,sqrt,exp,tau
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Run art/build.py in a new background Blender process with --factory-startup.")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
rand=random.Random(677)
W='fff3e1'
G='ffb62e'
L='ffe787'
D='392658'
B='372671'
S='339ded'
P='fd4484'
M='38e5d1'
ice='cbf9ff'
red='e21744'
plum='6b377c'
V=Vector
art={}
materials={}
packs={}
def rgb(hex):
    return [int(hex[i:i+2],16)/255 for i in [0,2,4]]
def linear(hex):
    return [((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in rgb(hex)]
def material(c):
    if c not in materials:
        m=bpy.data.materials.new("Enamel "+c)
        m.use_nodes=True
        m.diffuse_color=(*linear(c),1)
        n=m.node_tree.nodes.get('Principled BSDF')
        n.inputs['Base Color'].default_value=m.diffuse_color
        n.inputs['Roughness'].default_value=.31
        if c in [G,L,'bb591a']:
            n.inputs['Metallic'].default_value=.39
        materials[c]=m
    return materials[c]
def begin(name,pack='land'):
    global verts,faces,colors,part,bundle
    part,bundle=name,pack
    verts,faces,colors=[],[],[]
def layer(rows,c,closed=True,caps=True):
    n=len(rows[0])
    off=len(verts)
    for i,row in enumerate(rows):
        verts.extend(row)
        if i:
            for j in range(n if closed else n-1):
                a=off+i*n+j
                b=off+i*n+(j+1)%n
                faces.append((a-n,b-n,b,a))
                colors.append(c if isinstance(c,str) else c(i-1,j))
    if closed and caps:
        for i in [0,len(rows)-1]:
            faces.append(tuple(off+i*n+j for j in range(n)))
            colors.append(c if isinstance(c,str) else c(max(0,i-1),0))
def sgnpow(x,q):
    return math.copysign(abs(x)**q,x)
def oval(p,r,c=W,n=12,h=8,k=1,angle=0,tilt=0,form=None):
    if isinstance(r,(int,float)):r=(r,r,r)
    def point(a,b):
        x=r[0]*sgnpow(cos(b)*cos(a),k)
        y=r[1]*sgnpow(sin(b),k)
        z=r[2]*sgnpow(cos(b)*sin(a),k)
        if form:x,y,z=form(x,y,z)
        y,z=y*cos(tilt)-z*sin(tilt),z*cos(tilt)+y*sin(tilt)
        return (p[0]+x*cos(angle)-y*sin(angle),p[1]+x*sin(angle)+y*cos(angle),p[2]+z)
    layer([[point(tau*i/n,(j/h-.5)*(pi-.025)) for i in range(n)] for j in range(h+1)],c)
def lathe(p,profile,c,n=18,axis='y',wave=0):
    def point(a,h,r):
        x=r*sin(a)*(1+wave*cos(a*8))
        z=r*cos(a)*(1+wave*cos(a*8))
        b={'y':(x,h,z),'x':(h,x,z),'z':(x,z,h)}[axis]
        return tuple(p[i]+b[i] for i in range(3))
    layer([[point(tau*i/n,h,r) for i in range(n)] for h,r in profile],c)
def pipe(path,r,c,n=8):
    rows=[]
    pts=list(map(V,path))
    b=None
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        if b is None:b=V((0,0,1)) if abs(d.z)<.89 else V((1,0,0))
        a=d.cross(b).normalized()
        b=a.cross(d).normalized()
        rad=r if isinstance(r,(int,float)) else r(i/(len(pts)-1))
        rows.append([tuple(p+rad*(a*cos(tau*j/n)+b*sin(tau*j/n))) for j in range(n)])
    layer(rows,c)
def loop(p,r,w,c,axis="y",n=28,sides=6,ar=1):
    def point(a):
        u,v=r*cos(a),r*sin(a)*ar
        b={'z':(u,v,0),'y':(u,0,v),'x':(0,u,v)}[axis]
        return tuple(p[i]+b[i] for i in range(3))
    pipe([point(tau*i/n) for i in range(n+1)],w,c,sides)
def prism(contour,z,t,c,bevel=.12):
    x=sum(x for x,y in contour)/len(contour)
    y=sum(y for x,y in contour)/len(contour)
    layer([[(x+(a-x)*q,y+(b-y)*q,z+t*d) for a,b in contour] for q,d in [(1-bevel,-.5),(1,-.28),(1,.22),(1-bevel,.5)]],c)
def star(x,y,z,r,c=L):
    prism([(x+sin(i*pi/5)*r*(.52 if i%2 else 1),y+cos(i*pi/5)*r*(.52 if i%2 else 1)) for i in range(10)],z,r*.43,c,.21)
def active(obj):
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
def apply(obj,typ,**opts):
    active(obj)
    m=obj.modifiers.new(typ,typ)
    for k,v in opts.items():setattr(m,k,v)
    bpy.ops.object.modifier_apply(modifier=m.name)
def finish(voxel=None,limit=None,lod=0,ao=.3):
    mesh=bpy.data.meshes.new(part)
    mesh.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
    palette=list(dict.fromkeys(colors))
    for c in palette:mesh.materials.append(material(c))
    ids={c:i for i,c in enumerate(palette)}
    mesh.polygons.foreach_set('material_index',[ids[c] for c in colors])
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj=bpy.data.objects.new(part,mesh)
    scene.collection.objects.link(obj)
    if voxel:
        active(obj)
        mesh.remesh_voxel_size=voxel
        bpy.ops.object.voxel_remesh()
        apply(obj,"SMOOTH",factor=.67,iterations=4)
        obj.data.calc_loop_triangles()
        apply(obj,'DECIMATE',ratio=min(1.,limit/len(obj.data.loop_triangles)),use_collapse_triangulate=True)
        for v in obj.data.vertices:
            x,y,z=v.co
            v.co+=v.normal*(.004*sin(x*46+z*13)*cos(y*33-z*9)+.003*cos(x*27+y*39-z*28))
    art[part]=obj
    packs.setdefault(bundle,[]).append((obj,ao))
    obj.data.polygons.foreach_set("use_smooth",[True]*len(obj.data.polygons))
    obj.select_set(False)
    if lod:
        low=obj.copy()
        low.data=obj.data.copy()
        low.name=part+"_far"
        scene.collection.objects.link(low)
        apply(low,"DECIMATE",ratio=lod,use_collapse_triangulate=True)
        packs[bundle].append((low,ao))
        low.select_set(False)
        low.hide_render=True
        low.hide_set(True)
    return obj

# Static, indexed GLB. Keep each rig segment in local coordinates so it can be
# reused by every pilot. Bake soft occlusion into COLOR_0 using the Blender BVH.
def save_pack(pack,filename):
    blob=bytearray()
    doc=dict(asset=dict(version="2.0",generator="RocketSheep Blender workshop"),nodes=[],meshes=[],accessors=[],bufferViews=[],scenes=[dict(nodes=[])],scene=0,
        extensionsUsed=["KHR_mesh_quantization"],extensionsRequired=["KHR_mesh_quantization"],
        materials=[dict(pbrMetallicRoughness=dict(metallicFactor=.04,roughnessFactor=.5))])
    def add(data,ty,component,count,target=34962,**fields):
        while len(blob)%4:blob.append(0)
        view=dict(buffer=0,byteOffset=len(blob),byteLength=len(data),target=target)
        if ty=='VEC3' and component==5120:view["byteStride"]=4
        doc["bufferViews"].append(view)
        a=dict(bufferView=len(doc["bufferViews"])-1,componentType=component,type=ty,count=count,**fields)
        doc["accessors"].append(a)
        blob.extend(data)
        return len(doc['accessors'])-1
    for obj,reach in packs[pack]:
        m=obj.data
        m.update()
        m.calc_loop_triangles()
        tree=BVHTree.FromPolygons([v.co for v in m.vertices],[t.vertices for t in m.loop_triangles],all_triangles=True)
        shades=[x.diffuse_color[:3] for x in m.materials]
        pos,norm,col,idx=[bytearray() for _ in range(4)]
        low=[100.]*3
        high=[-100.]*3
        seen={}
        ao={}
        for t in m.loop_triangles:
            for i in t.vertices:
                key=i,t.material_index
                if key not in seen:
                    seen[key]=len(seen)
                    v=m.vertices[i]
                    q=v.co
                    n=v.normal.normalized()
                    if i not in ao:
                        total=0.
                        right=n.orthogonal().normalized()
                        up=n.cross(right)
                        source=q+n*.004
                        for j in range(17):
                            phi=j*2.39996
                            # Fibonacci hemisphere with a cosine-weighted distribution.
                            radius=sqrt((j+.5)/17)
                            d=n*sqrt(1-radius*radius)+(right*cos(phi)+up*sin(phi))*radius
                            hit=tree.ray_cast(source,d,reach)
                            if hit[0]!=None:total+=1-hit[3]/reach
                        # Warm skylight on top surfaces, cooler indirect light below.
                        ao[i]=max(.24,1-total*.046)*(.939+.061*n.z)
                    vertex=(q.x,q.z,-q.y)
                    for j,k in enumerate(vertex):
                        low[j]=min(low[j],k)
                        high[j]=max(high[j],k)
                    pos.extend(struct.pack('<fff',*vertex))
                    norm.extend(struct.pack('<bbbb',round(n.x*127),round(n.z*127),round(-n.y*127),0))
                    col.extend(struct.pack('<4H',*[round(min(1,c*ao[i]*bounce)*65535) for c,bounce in zip(shades[t.material_index],(1+.024*n.z,1,1-.062*n.z))],65535))
                idx.extend(struct.pack('<H',seen[key]))
        count=len(seen)
        attrs=dict(POSITION=add(pos,'VEC3',5126,count,min=low,max=high),NORMAL=add(norm,'VEC3',5120,count,normalized=True),COLOR_0=add(col,'VEC4',5123,count,normalized=True))
        item=dict(attributes=attrs,indices=add(idx,'SCALAR',5123,len(idx)//2,34963),material=0)
        doc['scenes'][0]['nodes'].append(len(doc['nodes']))
        doc['nodes'].append(dict(mesh=len(doc['meshes']),name=obj.name))
        doc['meshes'].append(dict(name=obj.name,primitives=[item]))
        print(obj.name,count,len(idx)//6,flush=True)
    while len(blob)%4:blob.append(0)
    doc['buffers']=[dict(byteLength=len(blob))]
    data=json.dumps(doc,separators=(',',':')).encode()
    data+=b' '*(-len(data)%4)
    with open(filename,'wb') as f:
        f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(blob),len(data),b'JSON'))
        f.write(data)
        f.write(struct.pack('<I4s',len(blob),b'BIN\0'))
        f.write(blob)
