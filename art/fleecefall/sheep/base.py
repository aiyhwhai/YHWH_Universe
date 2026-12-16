# ---- base helpers shared by the cast scripts (from the first GodSheep pass)
# Load this before godsheep_face.py, cast.py and cast_pilots.py. These seven
# helpers ran inside Blender before the cast scripts were written down as files;
# they are rebuilt here line for line and checked against the originals.
import bpy, bmesh, math
from mathutils import Vector, noise

# The lightning bolt outline, in the bolt's own plane (x across, y up).
BOLT2D = [(0.1, 1.0), (-0.7, -0.1), (-0.1, -0.1), (-0.4, -1.0), (0.7, 0.16), (0.1, 0.16), (0.6, 1.0)]


def srgb(h):
    """'#RRGGBB' to linear RGB, the way Blender's colour fields want it."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def col4(h):
    return (*srgb(h), 1.0)


def add_puff(bm, c, r, sub=3, lump=0.12, freq=1.6, seed=0, sq=(1.0, 1.0, 1.0), M3=None):
    """One wool puff: an icosphere at c, radius r, made lumpy with two octaves of
    noise, squashed by sq and turned by M3. Returns its vertices."""
    ret = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    off = Vector((seed * 1.37 + 3.1, seed * 2.11 + 7.3, seed * 0.73 + 1.9))
    c = Vector(c)
    for v in ret['verts']:
        d = v.co.normalized()
        if lump > 0:
            n1 = noise.noise(d * freq + off)
            n2 = noise.noise(d * freq * 2.6 + off * 1.31)
            rr = r * (1.0 + lump * n1 + lump * 0.4 * n2)
        else:
            rr = r
        p = Vector((d.x * sq[0], d.y * sq[1], d.z * sq[2])) * rr
        if M3 is not None:
            p = M3 @ p
        v.co = c + p
    for f in bm.faces:
        f.smooth = True
    return ret['verts']


def cr_point(p0, p1, p2, p3, t):
    """A point on a Catmull-Rom segment between p1 and p2."""
    t2 = t * t; t3 = t2 * t
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)


def catmull_open(pts, n=10):
    """An open Catmull-Rom curve through pts, n samples per span, ends mirrored."""
    P_ = [Vector(p) for p in pts]
    P_ = [P_[0] + (P_[0] - P_[1])] + P_ + [P_[-1] + (P_[-1] - P_[-2])]
    out = []
    for i in range(1, len(P_) - 2):
        for s in range(n):
            out.append(cr_point(P_[i - 1], P_[i], P_[i + 1], P_[i + 2], s / n))
    out.append(P_[-2].copy())
    return out


def add_torus(bm, M4, R, r, seg=24, ring=12, sx=1.0):
    """A torus of radius R and tube r, stretched by sx along x, placed by M4."""
    vv = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        row = []
        for j in range(ring):
            b = 2 * math.pi * j / ring
            x = (R + r * math.cos(b)) * math.cos(a) * sx
            y = (R + r * math.cos(b)) * math.sin(a)
            z = r * math.sin(b)
            row.append(bm.verts.new(M4 @ Vector((x, y, z))))
        vv.append(row)
    for i in range(seg):
        for j in range(ring):
            f = bm.faces.new((vv[i][j], vv[(i + 1) % seg][j], vv[(i + 1) % seg][(j + 1) % ring], vv[i][(j + 1) % ring]))
            f.smooth = True


def apply_mods(obj):
    """Bake an object's modifiers into a fresh mesh and drop the old one."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    old = obj.data
    obj.modifiers.clear()
    obj.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)
    me.name = 'FFH ' + obj.name.replace('FFH ', '') + ' mesh'
    return obj
