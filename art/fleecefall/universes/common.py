# Fleecefall universes: shared Blender helpers.
#
# Every universe pack (CartoonSheep, Hand of YHWH, The Real Sheep) is built by
# code in a background Blender 5.3 (`blender -b --factory-startup`), so the
# interactive Blender other work uses is never touched. This file holds what
# all three share: colour conversion, a material cache, mesh primitives,
# curves, metaballs, joining, decimation, GLB export with the game's
# conventions, and a small render rig for previews and portraits.
#
# Conventions (the same as art/fleecefall/sheep/README.md):
# - Blender units are the GLB's units. The game scales pilots by 0.58.
# - A model faces -Y in Blender, which the glTF exporter turns into +Z.
# - Up is +Z in Blender (+Y in the GLB). Models stand on z = 0.
import bpy, bmesh, math, random, json, os, sys, time
from mathutils import Vector, Matrix, Euler, noise

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("FF_UNIVERSES") or os.path.dirname(HERE)


def args():
    a = sys.argv
    return a[a.index("--") + 1:] if "--" in a else []


def log(*a):
    print("[ff]", *a, flush=True)


# ---- colour ---------------------------------------------------------------
def hex3(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def lin(c):
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def srgb(h):
    return lin(hex3(h))


def to_hex(c):
    return "#" + "".join("%02x" % max(0, min(255, round(x * 255))) for x in c)


def hsv(h):
    import colorsys
    return colorsys.rgb_to_hsv(*hex3(h))


def from_hsv(hh, s, v):
    import colorsys
    return to_hex(colorsys.hsv_to_rgb(hh % 1.0, max(0, min(1, s)), max(0, min(1, v))))


def mix(a, b, t):
    ca, cb = hex3(a), hex3(b)
    return to_hex(tuple(x + (y - x) * t for x, y in zip(ca, cb)))


def shade(h, s=1.0, v=1.0, hue=0.0):
    hh, ss, vv = hsv(h)
    return from_hsv(hh + hue, ss * s, vv * v)


# ---- scene ----------------------------------------------------------------
def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.metaballs, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.images):
        for d in list(coll):
            if d.users == 0:
                coll.remove(d)
    MATS.clear()


def gpu():
    p = bpy.context.preferences.addons["cycles"].preferences
    for t in ("OPTIX", "CUDA"):
        try:
            p.compute_device_type = t
            p.get_devices()
            ok = False
            for d in p.devices:
                d.use = d.type == t
                ok = ok or d.use
            if ok:
                return t
        except Exception:
            pass
    return "CPU"


def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


# ---- materials ------------------------------------------------------------
MATS = {}


def mat(name, color="#ffffff", rough=0.6, metal=0.0, emit=None, emit_s=1.0, alpha=1.0, kind="", sheen=0.0, coat=0.0, sss=0.0, transmission=0.0, ior=1.45, extra=None, sheen_tint=None):
    """A Principled material, cached by name. `kind` is written to the material
    as a custom property (`ff_kind`) that the glTF exporter puts in `extras`, so
    the game's universe layer knows how to shade it (wool, skin, eye, shine,
    ink, glow, glass, metal ...)."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*srgb(color), 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*srgb(emit), 1.0)
        b.inputs["Emission Strength"].default_value = emit_s
    if alpha < 1.0:
        b.inputs["Alpha"].default_value = alpha
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
        b.inputs["Sheen Roughness"].default_value = 0.5
        if sheen_tint:
            b.inputs["Sheen Tint"].default_value = (*srgb(sheen_tint), 1.0)
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.3, 0.12, 0.08)
    if transmission:
        b.inputs["Transmission Weight"].default_value = transmission
        b.inputs["IOR"].default_value = ior
    m.diffuse_color = (*srgb(color), alpha)
    m["ff_kind"] = kind or "base"
    m["ff_color"] = color
    for k, v in (extra or {}).items():
        m[k] = v
    MATS[name] = m
    return m


def set_mat(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


# ---- objects ----------------------------------------------------------------
def link(o, c=None):
    (c or bpy.context.scene.collection).objects.link(o)
    return o


def mesh_obj(name, bm, m=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    link(o)
    if m:
        set_mat(o, m)
    for p in me.polygons:
        p.use_smooth = smooth
    return o


def place(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o.location = Vector(loc)
    o.rotation_euler = Euler(rot)
    o.scale = Vector(scale) if hasattr(scale, "__len__") else Vector((scale, scale, scale))
    return o


def sphere(name, m, loc=(0, 0, 0), r=1.0, scale=(1, 1, 1), rot=(0, 0, 0), seg=32, ring=16, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=r)
    return place(mesh_obj(name, bm, m, smooth), loc, rot, scale)


def ico(name, m, loc=(0, 0, 0), r=1.0, sub=2, scale=(1, 1, 1), rot=(0, 0, 0), smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    return place(mesh_obj(name, bm, m, smooth), loc, rot, scale)


def cyl(name, m, loc=(0, 0, 0), r=1.0, depth=1.0, r2=None, seg=24, rot=(0, 0, 0), scale=(1, 1, 1), cap=True, smooth=True):
    """A cylinder or cone from z = -depth/2 (radius r) to +depth/2 (radius r2)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    o = place(mesh_obj(name, bm, m, smooth), loc, rot, scale)
    if smooth:
        auto_smooth(o, 40)
    return o


def box(name, m, loc=(0, 0, 0), size=(1, 1, 1), rot=(0, 0, 0), bevel=0.0, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = place(mesh_obj(name, bm, m, smooth=bevel > 0), loc, rot)
    if bevel > 0:
        md = o.modifiers.new("bev", "BEVEL")
        md.width = bevel
        md.segments = seg
        md.limit_method = "NONE"
        apply(o)
        auto_smooth(o, 35)
    return o


def torus(name, m, loc=(0, 0, 0), R=1.0, r=0.25, seg=32, ring=12, rot=(0, 0, 0), arc=math.tau, scale=(1, 1, 1)):
    bm = bmesh.new()
    full = arc >= math.tau - 1e-6
    rows = []
    n = seg if full else seg + 1
    for i in range(n):
        a = arc * i / seg
        row = []
        for j in range(ring):
            b = math.tau * j / ring
            row.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
        rows.append(row)
    for i in range(seg):
        i2 = (i + 1) % n if full else i + 1
        for j in range(ring):
            bm.faces.new((rows[i][j], rows[i2][j], rows[i2][(j + 1) % ring], rows[i][(j + 1) % ring]))
    return place(mesh_obj(name, bm, m), loc, rot, scale)


def tube(name, m, pts, radius=0.05, taper=None, res=8, sides=10, cap=True, closed=False):
    """A tube along a Catmull-Rom path through pts. radius may be a number or a
    function of t (0..1) along the path."""
    P = [Vector(p) for p in pts]
    path = catmull(P, res, closed)
    rad = radius if callable(radius) else (lambda t, r=radius: r)
    bm = bmesh.new()
    rings = []
    N = len(path)
    up0 = Vector((0, 0, 1))
    prev_n = None
    for i, p in enumerate(path):
        t = i / max(1, N - 1)
        if closed:
            tg = (path[(i + 1) % N] - path[i - 1])
        else:
            tg = (path[min(N - 1, i + 1)] - path[max(0, i - 1)])
        tg = tg.normalized() if tg.length > 1e-9 else Vector((0, 0, 1))
        if prev_n is None:
            ref = up0 if abs(tg.dot(up0)) < 0.95 else Vector((1, 0, 0))
            nrm = tg.cross(ref).normalized()
        else:
            nrm = (prev_n - tg * prev_n.dot(tg))
            nrm = nrm.normalized() if nrm.length > 1e-9 else tg.cross(up0).normalized()
        prev_n = nrm
        bi = tg.cross(nrm).normalized()
        r = rad(t)
        ring = []
        for j in range(sides):
            a = math.tau * j / sides
            ring.append(bm.verts.new(p + (nrm * math.cos(a) + bi * math.sin(a)) * r))
        rings.append(ring)
    segs = N if closed else N - 1
    for i in range(segs):
        a, b = rings[i], rings[(i + 1) % N]
        for j in range(sides):
            bm.faces.new((a[j], b[j], b[(j + 1) % sides], a[(j + 1) % sides]))
    if cap and not closed:
        for ring, rev in ((rings[0], True), (rings[-1], False)):
            c = bm.verts.new(sum((v.co for v in ring), Vector()) / len(ring))
            for j in range(sides):
                f = (c, ring[(j + 1) % sides], ring[j]) if rev else (c, ring[j], ring[(j + 1) % sides])
                bm.faces.new(f)
    return mesh_obj(name, bm, m)


def ribbon(name, m, pts, width=0.02, normal_fn=None, res=6):
    """A flat strip along a path; normal_fn(p) gives the surface normal the strip
    lies on (for ink strokes drawn onto a body)."""
    path = catmull([Vector(p) for p in pts], res)
    bm = bmesh.new()
    left, right = [], []
    w = width if callable(width) else (lambda t, w=width: w)
    for i, p in enumerate(path):
        t = i / max(1, len(path) - 1)
        tg = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized()
        n = normal_fn(p) if normal_fn else Vector((0, 0, 1))
        side = tg.cross(n).normalized() * w(t) * 0.5
        left.append(bm.verts.new(p + side))
        right.append(bm.verts.new(p - side))
    for i in range(len(path) - 1):
        bm.faces.new((left[i], right[i], right[i + 1], left[i + 1]))
    return mesh_obj(name, bm, m)


def sheet(name, m, fn, nu=16, nv=12, thick=0.0, smooth=True):
    """Cloth: a surface through fn(u, v) (u and v from 0 to 1), nu by nv quads,
    given a thickness with Solidify."""
    bm = bmesh.new()
    grid = [[bm.verts.new(Vector(fn(i / nu, j / nv))) for i in range(nu + 1)] for j in range(nv + 1)]
    for j in range(nv):
        for i in range(nu):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = mesh_obj(name, bm, m, smooth)
    if thick:
        mod(o, "SOLIDIFY", thickness=thick, offset=0.0)
        apply(o)
    return o


def catmull(P, n=8, closed=False):
    if len(P) < 2:
        return list(P)
    if closed:
        Q = [P[-1]] + P + [P[0], P[1]]
        spans = len(P)
    else:
        Q = [P[0] + (P[0] - P[1])] + P + [P[-1] + (P[-1] - P[-2])]
        spans = len(P) - 1
    out = []
    for i in range(1, spans + 1):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        for s in range(n):
            t = s / n
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    if not closed:
        out.append(P[-1].copy())
    return out


def spiral(base, axis_dir, out_dir, turns=1.2, r0=0.2, r1=0.06, length=0.25, n=14):
    """Points along a flattening spiral (a ram's horn): starts at base, curls
    around an axis, drifting along it."""
    ax = Vector(axis_dir).normalized()
    u = Vector(out_dir).normalized()
    u = (u - ax * u.dot(ax)).normalized()
    v = ax.cross(u)
    pts = []
    for i in range(n):
        t = i / (n - 1)
        a = turns * math.tau * t
        r = r0 + (r1 - r0) * t
        pts.append(Vector(base) + (u * (math.cos(a) - 1) * -1 * 0 + u * math.sin(a) * r + v * (1 - math.cos(a)) * r) + ax * length * t)
    return pts


def metaballs(name, m, balls, res=0.035, thresh=0.6, kind="BALL"):
    """A smooth union of balls: (loc, radius[, (sx, sy, sz)]). Converted to a
    mesh right away."""
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res
    mb.render_resolution = res
    mb.threshold = thresh
    for b in balls:
        e = mb.elements.new(type=kind if len(b) < 3 else "ELLIPSOID")
        e.co = Vector(b[0])
        e.radius = b[1]
        if len(b) >= 3:
            e.size_x, e.size_y, e.size_z = b[2]
        e.stiffness = 2.0
    o = bpy.data.objects.new(name + "_mb", mb)
    link(o)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.metaballs.remove(mb)
    me.name = name
    ob = bpy.data.objects.new(name, me)
    link(ob)
    if m:
        set_mat(ob, m)
    for p in me.polygons:
        p.use_smooth = True
    return ob


# ---- modifiers and mesh ops ---------------------------------------------------
def apply(o):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data
    o.modifiers.clear()
    o.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)
    return o


def mod(o, kind, **kw):
    md = o.modifiers.new(kind.lower(), kind)
    for k, v in kw.items():
        setattr(md, k, v)
    return md


def subsurf(o, levels=1):
    mod(o, "SUBSURF", levels=levels, render_levels=levels)
    return apply(o)


def remesh(o, voxel=0.02, smooth_iter=0):
    mod(o, "REMESH", mode="VOXEL", voxel_size=voxel, adaptivity=0.0)
    apply(o)
    if smooth_iter:
        mod(o, "SMOOTH", factor=0.5, iterations=smooth_iter)
        apply(o)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def displace_noise(o, strength=0.03, scale=1.0, seed=0, octaves=2, fn=None):
    """Push vertices along their normals by smooth noise (or fn(co, n))."""
    me = o.data
    me.calc_normals_split() if hasattr(me, "calc_normals_split") else None
    mw = o.matrix_world
    off = Vector((seed * 3.17, seed * 1.71, seed * 2.33))
    for v in me.vertices:
        co = v.co
        if fn:
            d = fn(co, v.normal)
        else:
            d = 0.0
            f, a = scale, 1.0
            for _ in range(octaves):
                d += noise.noise(co * f + off) * a
                f *= 2.1
                a *= 0.5
            d *= strength
        v.co = co + v.normal * d
    me.update()
    return o


def jitter(o, amount=0.01, scale=3.0, seed=0):
    """Low-frequency wobble in every direction: the hand-made look."""
    off = Vector((seed * 5.1, seed * 2.7, seed * 1.3))
    for v in o.data.vertices:
        w = v.co * scale + off
        v.co += Vector((noise.noise(w), noise.noise(w + Vector((19.1, 0, 0))), noise.noise(w + Vector((0, 31.7, 0))))) * amount
    o.data.update()
    return o


def auto_smooth(o, deg=35):
    try:
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(deg))
        o.select_set(False)
        apply(o)
    except Exception:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def world_matrix(o):
    """The object's world matrix, without waiting for a depsgraph update
    (matrix_world is stale right after setting location, rotation or scale)."""
    m = Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
    if o.parent:
        m = world_matrix(o.parent) @ o.matrix_parent_inverse @ m
    return m


def freeze(o):
    """Apply an object's transform into its mesh."""
    o.data.transform(world_matrix(o))
    o.parent = None
    o.location = (0, 0, 0)
    o.rotation_euler = (0, 0, 0)
    o.scale = (1, 1, 1)
    return o


def join(objs, name):
    objs = [o for o in objs if o and o.type == "MESH"]
    if not objs:
        return None
    for o in objs:
        if o.modifiers:
            apply(o)
        freeze(o)
    base = objs[0]
    if len(objs) > 1:
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = base
        bpy.ops.object.join()
    base.name = name
    base.data.name = name
    return base


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


KEEP = "ff_keep"


def _mark(o, group):
    g = o.vertex_groups.get(group) or o.vertex_groups.new(name=group)
    g.add(range(len(o.data.vertices)), 1.0, "REPLACE")
    return o


def keep_whole(o):
    """Mark a mesh as one that thinning must leave as it is: a ribbon cut from
    stripes, whose colours a collapsed edge would run together. It still counts
    toward the target; what is joined to it gives the triangles instead."""
    return _mark(o, KEEP)


AFLOAT = "ff_afloat"


def afloat(o):
    """Mark a mesh as something adrift in the air beside the head (a note of
    music): a portrait is framed on the face, and steps back only a little
    for what drifts round it (run.portrait_stage)."""
    return _mark(o, AFLOAT)


def marked(o, group):
    """Which of a mesh's vertices carry a mark, one flag for each."""
    g = o.vertex_groups.get(group)
    return [g is not None and any(e.group == g.index for e in v.groups) for v in o.data.vertices]


def decimate(o, target):
    t = tris(o)
    if t <= target:
        return o
    kw = dict(vertex_group=KEEP, invert_vertex_group=True) if KEEP in o.vertex_groups else {}
    md = mod(o, "DECIMATE", ratio=max(0.02, target / t), use_collapse_triangulate=True, **kw)
    apply(o)
    return o


def shell(o, name, m, centre, k):
    """A copy of o's shape grown by k about centre, in another material: a
    coat of paint over o that follows it everywhere, however o was wobbled."""
    freeze(o)
    c = bpy.data.objects.new(name, o.data.copy())
    link(c)
    set_mat(c, m)
    ce = Vector(centre)
    for v in c.data.vertices:
        v.co = ce + (v.co - ce) * k
    c.data.update()
    return c


def mirror_x(o):
    """A mirrored copy across x = 0."""
    c = o.copy()
    c.data = o.data.copy()
    link(c)
    c.location.x = -o.location.x
    c.rotation_euler = Euler((o.rotation_euler.x, -o.rotation_euler.y, -o.rotation_euler.z))
    c.scale = o.scale.copy()
    c.scale.x *= -1
    freeze(c)
    bm = bmesh.new()
    bm.from_mesh(c.data)
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(c.data)
    bm.free()
    c.name = o.name + "_R"
    return c


def cut(o, co, no, cap=True):
    """Keep the part of o on the side of the plane (co, no) that no points to,
    and close the cut with a flat face."""
    freeze(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=Vector(co), plane_no=Vector(no).normalized(), clear_inner=True, clear_outer=False)
    if cap:
        edges = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
        if edges:
            bmesh.ops.triangle_fill(bm, edges=edges, use_beauty=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    return o


def surface_point(target, origin, direction, dist=10.0):
    """Ray from origin along direction onto target (world space); returns
    (hit, location, normal)."""
    mw = world_matrix(target)
    inv = mw.inverted()
    o = inv @ Vector(origin)
    # The ray's reach is measured in the target's own space, which a scaled
    # object stretches: carry the far end across, not just the direction.
    d = inv @ (Vector(origin) + Vector(direction).normalized() * dist) - o
    ok, loc, nrm, _ = target.ray_cast(o, d.normalized(), distance=d.length)
    if not ok:
        return False, None, None
    return True, mw @ loc, (inv.to_3x3().transposed() @ nrm).normalized()


def hit_any(objs, origin, direction, dist=10.0):
    """The nearest hit of a ray on any of objs: (location, normal), or
    (None, None)."""
    o0, best = Vector(origin), None
    for o in objs:
        if o is None or o.type != "MESH":
            continue
        ok, p, n = surface_point(o, o0, direction, dist)
        if ok and (best is None or (p - o0).length < (best[0] - o0).length):
            best = (p, n)
    return best or (None, None)


def bounds(objs):
    lo = Vector((1e9, 1e9, 1e9))
    hi = -lo
    for o in objs:
        for c in o.bound_box:
            w = world_matrix(o) @ Vector(c)
            lo = Vector(map(min, lo, w))
            hi = Vector(map(max, hi, w))
    return lo, hi


# ---- vertex colour bake (ambient occlusion and shading for the web) ---------
def bake_ao(objs, samples=48, strength=1.0, floor=0.35, name="Col"):
    """Bake ambient occlusion into a colour attribute that the GLB carries as
    COLOR_0 (three.js multiplies it into the base colour)."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.bake_type = "AO"
    for o in objs:
        ca = o.data.color_attributes
        for a in list(ca):
            ca.remove(a)
        a = ca.new(name, "BYTE_COLOR", "CORNER")
        o.data.color_attributes.active_color = a
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    for o in objs:
        a = o.data.color_attributes[name]
        for d in a.data:
            c = d.color
            k = floor + (1 - floor) * (c[0] ** strength)
            d.color = (k, k, k, 1.0)


# ---- export -------------------------------------------------------------------
def export_glb(path, objs, colors=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
        for c in o.children_recursive:
            c.select_set(True)
    kw = dict(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_extras=True, export_texcoords=False, export_normals=True, export_cameras=False, export_lights=False, export_animations=False, export_skins=False, export_morph=False)
    props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    if "export_vertex_color" in props:
        kw["export_vertex_color"] = "ACTIVE" if colors else "NONE"
    elif "export_colors" in props:
        kw["export_colors"] = colors
    if "export_all_vertex_colors" in props:
        kw["export_all_vertex_colors"] = False
    if "export_materials" in props:
        kw["export_materials"] = "EXPORT"
    if "export_image_format" in props:
        kw["export_image_format"] = "WEBP" if "WEBP" in [i.identifier for i in bpy.ops.export_scene.gltf.get_rna_type().properties["export_image_format"].enum_items] else "AUTO"
    kw = {k: v for k, v in kw.items() if k in props}
    bpy.ops.export_scene.gltf(**kw)
    return os.path.getsize(path)


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    link(e)
    e.location = Vector(loc)
    if parent:
        e.parent = parent
    return e


def parent_keep(child, parent):
    mw = child.matrix_world.copy()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    child.matrix_world = mw


# ---- render rig ---------------------------------------------------------------
def render_setup(w=1080, h=1080, samples=64, engine="CYCLES", view="AgX", look=None, exposure=0.0, film_transparent=False):
    sc = bpy.context.scene
    sc.render.engine = engine
    if engine == "CYCLES":
        sc.cycles.device = "GPU"
        sc.cycles.samples = samples
        sc.cycles.use_denoising = True
        try:
            sc.cycles.denoiser = "OPTIX"
        except Exception:
            pass
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = film_transparent
    sc.view_settings.view_transform = view
    if look:
        try:
            sc.view_settings.look = look
        except Exception:
            pass
    sc.view_settings.exposure = exposure
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA" if film_transparent else "RGB"
    return sc


def world_color(top="#88aaff", bottom=None, strength=1.0):
    w = bpy.data.worlds.get("FF World") or bpy.data.worlds.new("FF World")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    if bottom:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = -0.3
        mr.inputs["From Max"].default_value = 0.8
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = (*srgb(bottom), 1)
        ramp.color_ramp.elements[1].color = (*srgb(top), 1)
        nt.links.new(tc.outputs["Generated"], sep.inputs[0])
        nt.links.new(tc.outputs["Window"], sep.inputs[0])
        nt.links.new(sep.outputs["Y"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    else:
        bg.inputs["Color"].default_value = (*srgb(top), 1)
    nt.links.new(bg.outputs[0], out.inputs[0])
    return w


def sky_world(strength=1.0, sun_el=25, sun_rot=40):
    w = bpy.data.worlds.get("FF Sky") or bpy.data.worlds.new("FF Sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    sky = nt.nodes.new("ShaderNodeTexSky")
    for t in ("NISHITA", "MULTIPLE_SCATTERING", "SINGLE_SCATTERING"):
        try:
            sky.sky_type = t
            break
        except Exception:
            pass
    try:
        sky.sun_elevation = math.radians(sun_el)
        sky.sun_rotation = math.radians(sun_rot)
    except Exception:
        pass
    bg.inputs["Strength"].default_value = strength
    nt.links.new(sky.outputs[0], bg.inputs[0])
    nt.links.new(bg.outputs[0], out.inputs[0])
    return w


def light(name, kind="AREA", loc=(0, 0, 5), target=(0, 0, 0), energy=500, color="#ffffff", size=2.0, angle=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = srgb(color)
    if kind == "AREA":
        ld.size = size
    if kind == "SUN" and angle is not None:
        ld.angle = math.radians(angle)
    o = bpy.data.objects.new(name, ld)
    link(o)
    o.location = Vector(loc)
    look_at(o, target)
    return o


def look_at(o, target):
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(loc, target, lens=50, ortho=None):
    cd = bpy.data.cameras.new("FF Cam")
    cd.lens = lens
    if ortho:
        cd.type = "ORTHO"
        cd.ortho_scale = ortho
    o = bpy.data.objects.new("FF Cam", cd)
    link(o)
    o.location = Vector(loc)
    look_at(o, target)
    bpy.context.scene.camera = o
    return o


def render(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


def ground_plane(m, size=40, z=0.0):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size)
    o = mesh_obj("Ground", bm, m)
    o.location.z = z
    return o


def save_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1)
