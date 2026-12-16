# ==== board.py
"""Style guide boards (build list A9 and I4): the material classes and the shape
rules, lit like the game.

Everything lives in its own scene, 'Fleecefall • Style guide', with its own
'FF Style' materials, so loading this file and building the boards changes
nothing else in the file. The lights copy fleecefall/src/engine.js: a sky and
ground hemisphere, the warm sun and the pink rim light from behind. three.js
positions (x, y, z) become Blender (x, -z, y).

    sb_build('materials')                    # or 'shapes'
    sb_render('materials', OUT + r'\\style\\materials.png')
"""
import bpy, bmesh, math
from mathutils import Vector

SB_SCN = 'Fleecefall • Style guide'
SB_TAG = 'FF Style'

# The six material classes the GLBs use (art/fleecefall/sheep/cast.py, g_class_mat):
# roughness, metallic, and the colour each swatch shows.
SB_CLASSES = (
    ('matte', 0.68, 0.0, '#7FD06A'),   # wool, grass, rock, cloth
    ('satin', 0.42, 0.0, '#FF7AA8'),   # painted wood, plastic, skin
    ('paint', 0.30, 0.0, '#F3EDFF'),   # the rocket hull the garage paints
    ('gloss', 0.18, 0.0, '#E0263F'),   # rocket hulls, helmets, candy, eyes
    ('metal', 0.25, 1.0, '#D9E1F2'),   # chains, bolts, hinges, coins
    ('emit', 0.20, 0.0, '#FFCC33'),    # lights, flames, glowing eyes
)


def sb_lin(h):
    """An sRGB hex colour as linear RGBA."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0])


def sb_v(x, y, z):
    """A three.js position as a Blender vector."""
    return Vector((x, -z, y))


def sb_scene():
    sc = bpy.data.scenes.get(SB_SCN) or bpy.data.scenes.new(SB_SCN)
    r = sc.render
    r.engine = 'CYCLES'
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1600, 900, 100
    r.film_transparent = False
    sc.cycles.samples = 96
    sc.cycles.use_denoising = True
    for vt in ('ACES 1.3', 'ACES 2.0', 'Khronos PBR Neutral', 'AgX'):
        try:
            sc.view_settings.view_transform = vt
            break
        except TypeError:
            continue
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0.07   # three.js toneMappingExposure 1.05
    return sc


def sb_clear(sc):
    for o in list(sc.collection.all_objects):
        if o.name.startswith(SB_TAG):
            d = o.data
            bpy.data.objects.remove(o, do_unlink=True)
            if d is not None and getattr(d, 'users', 1) == 0:
                if isinstance(d, bpy.types.Mesh):
                    bpy.data.meshes.remove(d)
                elif isinstance(d, bpy.types.Light):
                    bpy.data.lights.remove(d)
                elif isinstance(d, bpy.types.Camera):
                    bpy.data.cameras.remove(d)


def sb_world(sc):
    """Camera rays see the game's sky dome (top, mid, bottom); everything else is lit
    by its hemisphere light, sky #cfd8ff over ground #5b3f6e at 1.25 (1.25 / pi as a
    world strength, since a uniform sky of radiance L gives pi L)."""
    w = bpy.data.worlds.get(SB_TAG + ' sky') or bpy.data.worlds.new(SB_TAG + ' sky')
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    # The dome: the view direction's height picks the colour.
    dome = nt.nodes.new('ShaderNodeValToRGB')
    cr = dome.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.0, sb_lin('#FF9AD8')
    cr.elements[1].position, cr.elements[1].color = 1.0, sb_lin('#0B0630')
    e = cr.elements.new(0.5); e.color = sb_lin('#3B1D7A')
    e = cr.elements.new(0.62); e.color = sb_lin('#25105A')
    tc2 = nt.nodes.new('ShaderNodeTexCoord')
    sep2 = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc2.outputs['Generated'], sep2.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = -1.0, 1.0
    nt.links.new(sep2.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], dome.inputs['Fac'])
    bg_cam = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(dome.outputs['Color'], bg_cam.inputs['Color'])
    bg_cam.inputs['Strength'].default_value = 1.0
    # The hemisphere: sky above, ground below.
    hemi = nt.nodes.new('ShaderNodeValToRGB')
    hr = hemi.color_ramp
    hr.elements[0].position, hr.elements[0].color = 0.0, sb_lin('#5B3F6E')
    hr.elements[1].position, hr.elements[1].color = 1.0, sb_lin('#CFD8FF')
    mr2 = nt.nodes.new('ShaderNodeMapRange')
    mr2.inputs['From Min'].default_value, mr2.inputs['From Max'].default_value = -1.0, 1.0
    nt.links.new(sep.outputs['Z'], mr2.inputs['Value'])
    nt.links.new(mr2.outputs['Result'], hemi.inputs['Fac'])
    bg_light = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(hemi.outputs['Color'], bg_light.inputs['Color'])
    bg_light.inputs['Strength'].default_value = 1.25 / math.pi
    # Reflections: the pastel sky the game gives metals (models.js, metalSky):
    # #e4dcff at the top of the sides, #ffd2ea at the horizon, #5b4590 below.
    shine = nt.nodes.new('ShaderNodeValToRGB')
    sr = shine.color_ramp
    sr.elements[0].position, sr.elements[0].color = 0.0, sb_lin('#3F2F6E')
    sr.elements[1].position, sr.elements[1].color = 1.0, sb_lin('#FFF3FB')
    e = sr.elements.new(0.3); e.color = sb_lin('#5B4590')
    e = sr.elements.new(0.5); e.color = sb_lin('#FFD2EA')
    e = sr.elements.new(0.75); e.color = sb_lin('#E4DCFF')
    nt.links.new(mr2.outputs['Result'], shine.inputs['Fac'])
    bg_shine = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(shine.outputs['Color'], bg_shine.inputs['Color'])
    bg_shine.inputs['Strength'].default_value = 1.0
    lp = nt.nodes.new('ShaderNodeLightPath')
    mix_g = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Glossy Ray'], mix_g.inputs['Fac'])
    nt.links.new(bg_light.outputs[0], mix_g.inputs[1])
    nt.links.new(bg_shine.outputs[0], mix_g.inputs[2])
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs['Fac'])
    nt.links.new(mix_g.outputs[0], mix.inputs[1])
    nt.links.new(bg_cam.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    sc.world = w
    return w


def sb_light(sc, name, colour, strength, pos3, angle=2.0):
    d = bpy.data.lights.new(SB_TAG + ' ' + name, 'SUN')
    d.color = sb_lin(colour)[:3]
    d.energy = strength
    d.angle = math.radians(angle)
    o = bpy.data.objects.new(SB_TAG + ' ' + name, d)
    v = sb_v(*pos3).normalized()
    o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    return o


def sb_lights(sc):
    sb_light(sc, 'Sun', '#FFF1DC', 2.1, (18, 30, 14), angle=3.0)
    sb_light(sc, 'Rim', '#FF9AD8', 1.0, (-20, 12, -26), angle=6.0)


def sb_mat(name, colour, rough, metal=0.0, emit=0.0):
    m = bpy.data.materials.get(SB_TAG + ' ' + name) or bpy.data.materials.new(SB_TAG + ' ' + name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = sb_lin(colour)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Emission Color'].default_value = sb_lin(colour)
    p.inputs['Emission Strength'].default_value = emit
    return m


def sb_obj(sc, name, bm, mat, smooth=True, sharp=50):
    me = bpy.data.meshes.new(SB_TAG + ' ' + name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    o = bpy.data.objects.new(SB_TAG + ' ' + name, me)
    me.materials.append(mat)
    try:
        me.set_sharp_from_angle(angle=math.radians(sharp))
    except Exception:
        pass
    sc.collection.objects.link(o)
    return o


def sb_rbox(size, bevel, seg=3):
    """A box of the given size with rounded edges: bevel is the radius in metres."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=bevel, segments=seg,
                        profile=0.5, affect='EDGES', clamp_overlap=True)
    return bm


def sb_sphere(r, at=(0, 0, 0), seg=48, ring=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=r)
    bmesh.ops.translate(bm, vec=Vector(at), verts=bm.verts)
    return bm


def sb_cone(r, h, tip=0.0, seg=48):
    """A cone standing on z = 0. With tip > 0 the point is a ball of that radius."""
    bm = bmesh.new()
    if tip <= 0:
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=0.0, depth=h)
        bmesh.ops.translate(bm, vec=Vector((0, 0, h / 2)), verts=bm.verts)
        return bm
    # A lathe: the side line meets a ball of radius tip tangentially.
    a = math.atan2(r, h)                       # half-angle of the cone
    zc = h - tip / math.sin(a)                 # the ball's centre on the axis
    prof = [(0.0, 0.0), (r, 0.0)]
    zt = zc + tip * math.sin(a)                # where the side line meets the ball
    rt = tip * math.cos(a)
    for i in range(1, 9):
        t = i / 8
        prof.append((r + (rt - r) * t, zt * t))
    for i in range(1, 13):
        ang = a + (math.pi / 2 - a) * i / 12   # from the tangent point to the top
        prof.append((tip * math.cos(ang), zc + tip * math.sin(ang)))
    prof[-1] = (0.0, zc + tip)
    verts_ring = []
    for k in range(seg):
        th = 2 * math.pi * k / seg
        verts_ring.append([bm.verts.new((x * math.cos(th), x * math.sin(th), z)) for x, z in prof])
    for k in range(seg):
        A, B = verts_ring[k], verts_ring[(k + 1) % seg]
        for i in range(len(prof) - 1):
            vs = [A[i], B[i], B[i + 1], A[i + 1]]
            if vs[2] is vs[3] or vs[0] is vs[1]:
                continue
            try:
                bm.faces.new(vs)
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def sb_stage(sc):
    """A floating stage with the house bevel, its top at z = 0, in the sky like an island."""
    bm = sb_rbox((14.8, 3.4, 0.7), 0.22)
    bmesh.ops.translate(bm, vec=Vector((0, 0.2, -0.35)), verts=bm.verts)
    return sb_obj(sc, 'Stage', bm, sb_mat('stage', '#3B2F78', 0.68))


def sb_camera(sc, loc, tgt, lens=35.0):
    d = bpy.data.cameras.new(SB_TAG + ' Camera')
    d.lens = lens
    o = bpy.data.objects.new(SB_TAG + ' Camera', d)
    o.location = Vector(loc)
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    sc.camera = o
    return o


def sb_materials(sc):
    """Six swatches, left to right in SB_CLASSES order: a ball on a chunky block."""
    xs = [(-2.5 + i) * 2.3 for i in range(len(SB_CLASSES))]
    for x, (name, rough, metal, col) in zip(xs, SB_CLASSES):
        m = sb_mat(name, col, rough, metal, emit=1.0 if name == 'emit' else 0.0)
        bm = sb_rbox((1.5, 1.5, 0.5), 0.14)
        bmesh.ops.translate(bm, vec=Vector((x, 0, 0.25)), verts=bm.verts)
        sb_obj(sc, 'Block ' + name, bm, m)
        sb_obj(sc, 'Ball ' + name, sb_sphere(0.62, (x, 0, 1.12)), m)
    sb_camera(sc, (0, -15.0, 5.2), (0, 0, 0.35), lens=40)


def sb_shapes(sc):
    """The shape rules, left to right: no bevel, a hairline bevel, the house bevel,
    a sharp point, a rounded point and a wool puff."""
    pal = ('#7CF0C2', '#7EF9FF', '#9B7BFF', '#FF8FD0', '#FFB347', '#FFF4E0')
    xs = [(-2.5 + i) * 2.3 for i in range(6)]
    for i, (bev, seg) in enumerate(((0.0, 1), (0.02, 2), (0.14, 3))):
        bm = sb_rbox((1.4, 1.4, 1.4), bev, seg)
        bmesh.ops.translate(bm, vec=Vector((xs[i], 0, 0.7)), verts=bm.verts)
        sb_obj(sc, 'Bevel %d' % i, bm, sb_mat('satin %d' % i, pal[i], 0.42), sharp=50)
    sb_obj(sc, 'Point sharp', sb_cone(0.75, 1.9, 0.0), sb_mat('satin 3', pal[3], 0.42), sharp=80)
    bm = sb_cone(0.75, 1.9, 0.2)
    bmesh.ops.translate(bm, vec=Vector((xs[4], 0, 0)), verts=bm.verts)
    o = sb_obj(sc, 'Point round', bm, sb_mat('satin 4', pal[4], 0.42), sharp=80)
    bpy.data.objects[SB_TAG + ' Point sharp'].location.x = xs[3]
    # A wool puff: overlapping balls of three sizes, the cast's signature shape.
    wool = sb_mat('matte wool', pal[5], 0.68)
    puffs = ((0, 0, 0.62, 0.62), (0.45, 0.1, 0.55, 0.45), (-0.42, 0.12, 0.5, 0.42), (0.1, -0.05, 1.05, 0.42),
             (0.3, -0.3, 0.32, 0.3), (-0.3, -0.32, 0.3, 0.28), (-0.12, 0.25, 0.98, 0.33))
    for k, (px, py, pz, pr) in enumerate(puffs):
        sb_obj(sc, 'Puff %d' % k, sb_sphere(pr, (xs[5] + px, py, pz), seg=40, ring=20), wool)
    sb_camera(sc, (0, -15.0, 5.4), (0, 0, 0.55), lens=40)


def sb_build(board):
    sc = sb_scene()
    sb_clear(sc)
    sb_world(sc)
    sb_lights(sc)
    sb_stage(sc)
    {'materials': sb_materials, 'shapes': sb_shapes}[board](sc)
    return sc


def sb_render(board, path, samples=96):
    """Render one board on the GPU if there is one, then put the device setting back."""
    import os
    sc = sb_build(board)
    sc.cycles.samples = samples
    prefs = bpy.context.preferences.addons['cycles'].preferences
    before = prefs.compute_device_type
    try:
        for dev in ('OPTIX', 'CUDA'):
            try:
                prefs.compute_device_type = dev
                prefs.get_devices()
                if any(d.type == dev for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = d.type == dev
                    sc.cycles.device = 'GPU'
                    break
            except TypeError:
                continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        sc.render.filepath = path
        sc.render.image_settings.file_format = 'PNG'
        bpy.ops.render.render(write_still=True, scene=sc.name)
    finally:
        prefs.compute_device_type = before
    return path
