# ---- part 22: the player's rocket and the home island's launch pad, for the game's
# "ff.rocket" and "ff.station.pad", built with the cast's helpers on a scene of their own.
# The rocket stands on z = 0 with its porthole facing -Y (the game's +Z). Its hull paint
# is a material of its own, exported as a white "paint" class that the game tints with
# the player's rocket paint. The launch flame and the pad's twelve deck lights are nodes
# of their own, so the game can light the flame and run the lights.
import random

PAD_SCN = 'Fleecefall • Launch pad'
PAD_COLL = 'FFH Pad scene'
R_TOP = 0.28                                               # the pad's deck height in the game
R_FINS = (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)  # back, front left, front right
R_FRONT = -math.pi / 2                                     # -Y: the porthole side
R_HULL = [(0.62, 0.60), (0.66, 0.70), (0.74, 0.79), (0.88, 0.87), (1.10, 0.92), (1.45, 0.955), (1.90, 0.965),
          (2.40, 0.955), (2.90, 0.925), (3.35, 0.885), (3.80, 0.845)]
R_GROUPS = globals().get('R_GROUPS') or {'rocket': {}, 'pad': {}, 'env': {}}  # group -> part -> (object, game node); kept on reload
R_TOWER = (1.52, 1.52)                                     # the gantry, between two deck lights


def r_scene():
    sc = bpy.data.scenes.get(PAD_SCN) or bpy.data.scenes.new(PAD_SCN)
    coll = bpy.data.collections.get(PAD_COLL) or bpy.data.collections.new(PAD_COLL)
    if PAD_COLL not in sc.collection.children:
        sc.collection.children.link(coll)
    g = bpy.data.scenes['Fleecefall • GodSheep']
    sc.render.engine = 'CYCLES'
    sc.render.resolution_x = 1920; sc.render.resolution_y = 1080
    vs = sc.view_settings
    vs.view_transform = g.view_settings.view_transform; vs.look = g.view_settings.look
    vs.exposure = g.view_settings.exposure; vs.gamma = g.view_settings.gamma
    return sc, coll


def r_smooth(P, it=2):
    """Chaikin corner cutting for an open profile, keeping both ends."""
    for _ in range(it):
        out = [P[0]]
        for a, b in zip(P[:-1], P[1:]):
            out.append((a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25))
            out.append((a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75))
        out.append(P[-1]); P = out
    return P


def r_hull_r(z):
    P = R_HULL
    if z <= P[0][0]:
        return P[0][1]
    for (z0, r0), (z1, r1) in zip(P[:-1], P[1:]):
        if z <= z1:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return P[-1][1]


def r_at(ang, r, z):
    return Vector((r * math.cos(ang), r * math.sin(ang), z))


def r_obj(group, key, bm, mat, smooth=True, node='Body'):
    sc, coll = r_scene()
    o = c_stage_obj('FFH R ' + key, bm, [mat], coll, smooth=smooth)
    R_GROUPS[group][key] = (o.name, node)
    return o


def r_ball(bm, c, r, seg=12, rings=8, sq=(1.0, 1.0, 1.0)):
    ret = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    for v in ret['verts']:
        v.co = c + Vector((v.co.x * r * sq[0], v.co.y * r * sq[1], v.co.z * r * sq[2]))
    return ret['verts']


def r_bend(bm, ang, rh, zc):
    """Bend a detail built flat (x right, y up, z out of the hull) around the hull,
    centred at angle ang and height zc on a hull of radius rh."""
    for v in bm.verts:
        x, y, z = v.co
        v.co = r_at(ang + x / rh, rh + z, zc + y)


def r_mats():
    M = {}
    M['paint'] = c_glossy('FFH R Paint', '#F6F7ED', rough=0.22, coat=0.8)
    M['red'] = c_glossy('FFH R Red', '#E8233D', rough=0.2, coat=0.8)
    M['trim'] = c_glossy('FFH R Trim', '#FFD23F', rough=0.24, coat=0.6)
    M['band'] = c_glossy('FFH R Band', '#4A3BC8', rough=0.3, coat=0.5)
    M['gold'] = c_glossy('FFH R Gold', '#FFC93A', rough=0.25, metal=1.0, coat=0.2)
    M['chrome'] = c_glossy('FFH R Chrome', '#DCDFF0', rough=0.14, metal=1.0, coat=0.0)
    M['steel'] = c_glossy('FFH R Steel', '#9094B0', rough=0.3, metal=1.0, coat=0.0)
    M['dark'] = f2_mat('FFH R Dark', '#241E3C', rough=0.65)
    M['glass'] = c_glossy('FFH R Glass', '#7FE3FF', rough=0.04, coat=1.0, emit='#1A9CFF', es=0.45)
    M['beacon'] = c_glossy('FFH R Beacon', '#FFE14D', rough=0.2, emit='#FFC21A', es=2.0)
    M['wool'] = c_glossy('FFH R Wool', '#FFFFFF', rough=0.5, coat=0.0)
    M['face'] = c_glossy('FFH R Face', '#2B2140', rough=0.3, coat=0.4)
    M['flame'] = r_flame_mat()
    M['base'] = c_glossy('FFH P Base', '#3D3570', rough=0.45, coat=0.3)
    M['deck'] = c_glossy('FFH P Deck', '#8C88B8', rough=0.4, coat=0.2)
    M['plate'] = c_glossy('FFH P Plate', '#4A4380', rough=0.55, coat=0.0)
    M['yellow'] = c_glossy('FFH P Yellow', '#FFD23F', rough=0.35, coat=0.4)
    M['stripe'] = f2_mat('FFH P Stripe', '#2A2450', rough=0.5)
    M['tower'] = c_glossy('FFH P Tower', '#C9C5EC', rough=0.3, coat=0.5)
    M['redlight'] = c_glossy('FFH P Red light', '#FF5A6A', rough=0.2, emit='#FF2A4A', es=2.0)
    M['lamp'] = c_glossy('FFH P Lamp', '#FFF6D8', rough=0.1, emit='#FFF1C0', es=3.0)
    M['bulb'] = c_glossy('FFH P Bulb', '#7EF9FF', rough=0.15, emit='#3FD8FF', es=1.5)
    return M


def r_flame_mat():
    """Hot white at the nozzle to red at the tip. The base colour bakes into the game's
    vertex colours; the unlinked emission colour is the game's glow."""
    m = c_mat_grad('FFH R Flame', [(0.0, '#FF3A1A'), (0.45, '#FF8A1E'), (0.8, '#FFD36A'), (1.0, '#FFF6D8')],
                   axis='Z', lo=-1.6, hi=0.5, rough=0.4)
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    rp = next(n for n in nt.nodes if n.type == 'VALTORGB')
    nt.links.new(rp.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Color'].default_value = col4('#FF7A1A')
    b.inputs['Emission Strength'].default_value = 5.0
    return m


def r_paint_mat():
    """The game's paint class: vertex colour (white where painted) times the paint."""
    m = bpy.data.materials.get('FFH GLB paint')
    if m is None:
        m = bpy.data.materials.new('FFH GLB paint'); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
        out = N('ShaderNodeOutputMaterial'); pb = N('ShaderNodeBsdfPrincipled'); L(pb.outputs[0], out.inputs[0])
        ca = N('ShaderNodeVertexColor'); ca.layer_name = 'Col'; L(ca.outputs['Color'], pb.inputs['Base Color'])
        pb.inputs['Roughness'].default_value = 0.3
        pb.inputs['Metallic'].default_value = 0.0
    return m


# ---- The rocket --------------------------------------------------------------------
def r_build_rocket():
    M = r_mats()
    I = Matrix.Identity(4)
    R_GROUPS['rocket'].clear()
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    # Hull: a fat painted capsule, closed underneath.
    b = bmesh.new(); c_lathe(b, [(0.62, 0.0)] + r_smooth(R_HULL, 2), 64, I)
    r_obj('rocket', 'Hull', b, M['paint'])
    # Nose: a red ogive, a gold collar and the beacon on top.
    nose = [(3.72, 0.0), (3.72, 0.80), (3.77, 0.845)]
    for i in range(1, 19):
        t = i / 18.0
        nose.append((3.80 + 1.25 * t, 0.845 * max(0.0, 1.0 - t ** 1.9) ** 0.6))
    nose[-1] = (5.05, 0.0)
    b = bmesh.new(); c_lathe(b, nose, 64, I); r_obj('rocket', 'Nose', b, M['red'])
    b = bmesh.new(); add_torus(b, Matrix.Translation((0, 0, 5.0)), 0.18, 0.036, 32, 8); r_obj('rocket', 'Collar', b, M['gold'])
    b = bmesh.new(); r_ball(b, Vector((0, 0, 5.08)), 0.13, 16, 10); r_obj('rocket', 'Beacon', b, M['beacon'])
    # Two purple belts, the top one hiding the nose seam, with gold rivets.
    b = bmesh.new()
    for za, zb in ((1.00, 1.20), (3.56, 3.84)):
        ra, rb = r_hull_r(za), r_hull_r(zb)
        c_lathe(b, [(za - 0.01, ra - 0.03), (za, ra + 0.012), (za + 0.03, ra + 0.03), (zb - 0.03, rb + 0.03),
                    (zb, rb + 0.012), (zb + 0.01, rb - 0.03)], 64, I)
    r_obj('rocket', 'Bands', b, M['band'])
    b = bmesh.new()
    for zc in (1.10, 3.70):
        for k in range(18):
            r_ball(b, r_at(2 * math.pi * (k + 0.5) / 18, r_hull_r(zc) + 0.032, zc), 0.024, 8, 6)
    r_obj('rocket', 'Rivets', b, M['gold'])
    # Portholes on the front: chrome rims with bolts, domed glass, bent around the hull.
    for key, zc, R, tube, bolts in (('Porthole', 2.62, 0.34, 0.06, 8), ('Porthole small', 3.24, 0.17, 0.035, 0)):
        rh = r_hull_r(zc)
        b = bmesh.new(); add_torus(b, Matrix.Translation((0, 0, 0.01)), R + tube * 0.4, tube, 48, 12)
        for k in range(bolts):
            a = 2 * math.pi * (k + 0.5) / bolts
            r_ball(b, Vector(((R + tube * 0.4) * math.cos(a), (R + tube * 0.4) * math.sin(a), 0.01 + tube * 0.95)), 0.022, 8, 6)
        r_bend(b, R_FRONT, rh, zc); r_obj('rocket', key + ' rim', b, M['chrome'])
        b = bmesh.new()
        c_lathe(b, [(-0.08, 0.0), (-0.08, R), (0.0, R * 0.98), (R * 0.12, R * 0.78), (R * 0.19, R * 0.45), (R * 0.22, 0.0)], 40, I)
        r_bend(b, R_FRONT, rh, zc); r_obj('rocket', key + ' glass', b, M['glass'])
    # The flock badge under the porthole: a purple disc with a sheep's face in its wool.
    rh = r_hull_r(1.62)
    b = bmesh.new()
    c_prism(b, c_poly('round', rx=0.27, ry=0.27), 0.05, Vector((0, 0, 0)), X, Y, Z, bevel=0.012, seg=2)
    r_bend(b, R_FRONT, rh, 1.62); r_obj('rocket', 'Badge', b, M['band'], smooth=False)
    b = bmesh.new()
    for k in range(11):
        a = 2 * math.pi * k / 11 + 0.15
        r_ball(b, Vector((0.148 * math.cos(a), 0.165 * math.sin(a) + 0.012, 0.035)), 0.058, 12, 8, sq=(1.0, 1.0, 0.6))
    for x, y in ((-0.055, 0.155), (0.0, 0.178), (0.055, 0.155)):
        r_ball(b, Vector((x, y, 0.05)), 0.05, 12, 8, sq=(1.0, 1.0, 0.6))
    for s_ in (-1, 1):
        r_ball(b, Vector((s_ * 0.034, -0.002, 0.098)), 0.024, 12, 8, sq=(1.0, 1.15, 0.55))
    r_bend(b, R_FRONT, rh, 1.62); r_obj('rocket', 'Badge wool', b, M['wool'])
    b = bmesh.new()
    r_ball(b, Vector((0.0, -0.02, 0.05)), 0.09, 16, 10, sq=(0.95, 1.2, 0.55))
    for s_ in (-1, 1):
        r_ball(b, Vector((s_ * 0.155, 0.045, 0.045)), 0.065, 12, 8, sq=(1.0, 0.45, 0.4))
        r_ball(b, Vector((s_ * 0.036, -0.006, 0.112)), 0.012, 8, 6, sq=(1.0, 1.0, 0.6))
    r_bend(b, R_FRONT, rh, 1.62); r_obj('rocket', 'Badge face', b, M['face'])
    # The hatch on the right-hand side, with a small window and a gold handle.
    rh = r_hull_r(1.95)
    b = bmesh.new()
    c_prism(b, c_poly('rrect', w=0.27, h=0.50, r=0.13), 0.05, Vector((0, 0, 0)), X, Y, Z, bevel=0.012, seg=2)
    r_bend(b, 0.0, rh, 1.95); r_obj('rocket', 'Hatch', b, M['band'], smooth=False)
    b = bmesh.new(); add_torus(b, Matrix.Translation((0, 0.22, 0.03)), 0.095, 0.022, 32, 8)
    r_bend(b, 0.0, rh, 1.95); r_obj('rocket', 'Hatch rim', b, M['chrome'])
    b = bmesh.new()
    c_lathe(b, [(-0.02, 0.0), (-0.02, 0.085), (0.03, 0.083), (0.05, 0.06), (0.06, 0.0)], 24, Matrix.Translation((0, 0.22, 0.0)))
    r_bend(b, 0.0, rh, 1.95); r_obj('rocket', 'Hatch glass', b, M['glass'])
    b = bmesh.new()
    f2_sweep(b, [Vector((0.17, -0.10, 0.02)), Vector((0.19, -0.08, 0.075)), Vector((0.19, 0.04, 0.075)), Vector((0.17, 0.06, 0.02))],
             [0.02] * 4, ring=8)
    r_bend(b, 0.0, rh, 1.95); r_obj('rocket', 'Hatch handle', b, M['gold'])
    # Three swept fins with yellow leading edges, standing on steel feet.
    FIN = [(0.66, 2.12), (0.96, 1.94), (1.22, 1.50), (1.42, 0.92), (1.54, 0.38), (1.58, 0.10), (1.50, 0.02),
           (1.36, 0.10), (1.16, 0.36), (0.92, 0.60), (0.66, 0.70)]
    pts = c_chaikin([Vector((u, v, 0.0)) for u, v in FIN], 2)
    bf = bmesh.new(); bt = bmesh.new(); bft = bmesh.new()
    for a in R_FINS:
        U = Vector((math.cos(a), math.sin(a), 0.0)); Wn = Vector((-math.sin(a), math.cos(a), 0.0))
        c_prism(bf, [(p.x, p.y) for p in pts], 0.13, Vector((0, 0, 0)), U, Z, Wn, bevel=0.03, seg=2)
        edge = pts[4:21]
        f2_sweep(bt, [U * p.x + Z * p.y for p in edge], [0.074] * len(edge), ring=10)
        c_lathe(bft, [(0.0, 0.0), (0.0, 0.17), (0.03, 0.185), (0.07, 0.17), (0.085, 0.12), (0.085, 0.0)], 24,
                Matrix.Translation(U * 1.50))
    r_obj('rocket', 'Fins', bf, M['red'])
    r_obj('rocket', 'Fin edges', bt, M['trim'])
    r_obj('rocket', 'Feet', bft, M['steel'])
    # The engine: a steel skirt and a wide bell, dark inside.
    b = bmesh.new(); c_lathe(b, [(0.64, 0.585), (0.60, 0.55), (0.56, 0.47), (0.555, 0.0)], 48, I)
    r_obj('rocket', 'Skirt', b, M['steel'])
    b = bmesh.new()
    c_lathe(b, [(0.57, 0.33), (0.50, 0.38), (0.42, 0.445), (0.33, 0.52), (0.25, 0.575), (0.20, 0.605), (0.185, 0.595), (0.19, 0.565)], 48, I)
    r_obj('rocket', 'Bell', b, M['steel'])
    b = bmesh.new(); c_lathe(b, [(0.19, 0.565), (0.26, 0.505), (0.35, 0.435), (0.45, 0.365), (0.53, 0.30), (0.545, 0.0)], 48, I)
    r_obj('rocket', 'Bell inside', b, M['dark'])
    # The launch flame, a node of its own that the game lights.
    b = bmesh.new()
    c_lathe(b, [(0.50, 0.0), (0.50, 0.30), (0.36, 0.42), (0.12, 0.47), (-0.25, 0.42), (-0.70, 0.30), (-1.15, 0.16),
                (-1.50, 0.05), (-1.62, 0.0)], 32, I)
    r_obj('rocket', 'Flame', b, M['flame'], node='Flame')
    r_place_rocket(0.0, flame=False)
    return {k: v[0] for k, v in R_GROUPS['rocket'].items()}


def r_place_rocket(lift=0.0, flame=False):
    """Stand the rocket on the pad (lift raises it) and show or hide the flame."""
    for key, (name, node) in R_GROUPS['rocket'].items():
        o = bpy.data.objects[name]
        o.location = (0.0, 0.0, R_TOP + lift)
        if node == 'Flame':
            o.hide_render = not flame; o.hide_viewport = not flame


# ---- The launch pad ----------------------------------------------------------------
def r_build_pad():
    M = r_mats()
    I = Matrix.Identity(4)
    R_GROUPS['pad'].clear()
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    # The platform: a purple drum with a rounded rim, its top at the game's deck height.
    b = bmesh.new()
    c_lathe(b, [(0.0, 0.0), (0.0, 2.56), (0.04, 2.63), (0.20, 2.65), (0.25, 2.62), (0.28, 2.56), (0.28, 2.30),
                (0.27, 2.28), (0.27, 0.0)], 72, I)
    r_obj('pad', 'Pad base', b, M['base'])
    # A yellow hazard ring with dark chevrons.
    b = bmesh.new(); c_lathe(b, [(0.27, 2.31), (0.30, 2.30), (0.305, 2.27), (0.305, 2.06), (0.30, 2.03), (0.27, 2.02)], 72, I)
    r_obj('pad', 'Pad hazard', b, M['yellow'])
    b = bmesh.new()
    for k in range(30):
        a = 2 * math.pi * k / 30
        Rd = Vector((math.cos(a), math.sin(a), 0.0)); T_ = Vector((-math.sin(a), math.cos(a), 0.0))
        c_prism(b, [(-0.10, -0.095), (0.0, -0.095), (0.10, 0.095), (0.0, 0.095)], 0.006, Rd * 2.165 + Vector((0, 0, 0.306)), T_, Rd, Z)
    r_obj('pad', 'Pad chevrons', b, M['stripe'], smooth=False)
    # The deck plates with their seams, and the blast grate in the middle.
    b = bmesh.new(); c_lathe(b, [(0.27, 2.03), (0.29, 2.02), (0.29, 0.99), (0.27, 0.98)], 72, I)
    r_obj('pad', 'Pad deck', b, M['deck'])
    b = bmesh.new()
    for k in range(12):
        a = 2 * math.pi * (k + 0.5) / 12
        Rd = Vector((math.cos(a), math.sin(a), 0.0)); T_ = Vector((-math.sin(a), math.cos(a), 0.0))
        c_prism(b, [(-0.018, 1.0), (0.018, 1.0), (0.018, 2.0), (-0.018, 2.0)], 0.008, Vector((0, 0, 0.292)), T_, Rd, Z)
    r_obj('pad', 'Pad seams', b, M['stripe'], smooth=False)
    b = bmesh.new(); c_lathe(b, [(0.27, 0.99), (0.285, 0.98), (0.285, 0.0)], 72, I)
    r_obj('pad', 'Pad grate', b, M['plate'])
    b = bmesh.new()
    for R in (0.32, 0.58, 0.84):
        add_torus(b, Matrix.Translation((0, 0, 0.285)), R, 0.018, 64, 6)
    r_obj('pad', 'Pad grate rings', b, M['stripe'])
    # Twelve deck lights in steel cups around the rim (the game runs them like a chase).
    b = bmesh.new()
    for k in range(12):
        c_lathe(b, [(0.27, 0.0), (0.27, 0.13), (0.30, 0.135), (0.315, 0.12), (0.315, 0.0)], 20,
                Matrix.Translation(r_at(-2 * math.pi * k / 12, 2.43, 0.0)))
    r_obj('pad', 'Pad cups', b, M['steel'])
    for k in range(12):
        b = bmesh.new()
        c_lathe(b, [(0.30, 0.0), (0.30, 0.095), (0.345, 0.085), (0.375, 0.06), (0.392, 0.03), (0.397, 0.0)], 16,
                Matrix.Translation(r_at(-2 * math.pi * k / 12, 2.43, 0.0)))
        r_obj('pad', 'Pad light %d' % k, b, M['bulb'], node='Light_%d' % k)
    # The gantry: a lattice tower, a yellow swing arm, a floodlight and a red beacon.
    C0 = Vector((R_TOWER[0], R_TOWER[1], R_TOP)); hgt = 4.45; s = 0.25
    corners = [C0 + Vector((sx * s, sy * s, 0.0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    b = bmesh.new()
    for c in corners:
        f2_sweep(b, [c, c + Vector((0, 0, hgt))], [0.05, 0.05], ring=8)
    lv = 7
    for i in range(lv + 1):
        z = 0.12 + i * (hgt - 0.24) / lv
        for j in range(4):
            p, q = corners[j], corners[(j + 1) % 4]
            f2_sweep(b, [p + Vector((0, 0, z)), q + Vector((0, 0, z))], [0.03, 0.03], ring=6)
            if i < lv:
                z2 = 0.12 + (i + 1) * (hgt - 0.24) / lv
                a_, b_ = (p, q) if (i + j) % 2 == 0 else (q, p)
                f2_sweep(b, [a_ + Vector((0, 0, z)), b_ + Vector((0, 0, z2))], [0.022, 0.022], ring=6)
    c_prism(b, c_poly('rrect', w=0.36, h=0.36, r=0.06), 0.08, C0 + Vector((0, 0, hgt + 0.04)), X, Y, Z, bevel=0.015, seg=2)
    r_obj('pad', 'Tower', b, M['tower'])
    b = bmesh.new()
    d = Vector((-R_TOWER[0], -R_TOWER[1], 0.0)).normalized()
    side = Vector((-d.y, d.x, 0.0))
    p0 = C0 + Vector((0, 0, 3.27)); p1 = Vector((d.x * -1.05, d.y * -1.05, R_TOP + 3.27))
    L_ = (p1 - p0).length
    c_prism(b, c_poly('rrect', w=0.09, h=0.075, r=0.03), L_, (p0 + p1) * 0.5, side, Z, d, bevel=0.0)
    f2_sweep(b, [C0 + Vector((0, 0, 2.6)) + d * 0.05, (p0 + p1) * 0.5 - Vector((0, 0, 0.06))], [0.03, 0.03], ring=8)
    r_obj('pad', 'Tower arm', b, M['yellow'], smooth=False)
    b = bmesh.new(); r_ball(b, p1 + d * 0.03, 0.10, 16, 10, sq=(1.0, 1.0, 0.8)); r_obj('pad', 'Tower arm pad', b, M['dark'])
    b = bmesh.new(); r_ball(b, C0 + Vector((0, 0, hgt + 0.13)), 0.12, 16, 10, sq=(1.0, 1.0, 0.85))
    r_obj('pad', 'Tower beacon', b, M['redlight'])
    # Floodlight on the tower, looking down at the rocket.
    fl = (Vector((0.0, 0.0, 2.4)) - (C0 + Vector((0, 0, 3.95)))).normalized()
    Uf = Z.cross(fl).normalized(); Vf = fl.cross(Uf).normalized()
    Cf = C0 + Vector((0, 0, 3.95)) + fl * 0.30
    b = bmesh.new(); c_prism(b, c_poly('rrect', w=0.17, h=0.12, r=0.04), 0.16, Cf, Uf, Vf, fl, bevel=0.01, seg=2)
    r_obj('pad', 'Tower flood', b, M['steel'])
    b = bmesh.new(); c_prism(b, c_poly('rrect', w=0.14, h=0.09, r=0.03), 0.01, Cf + fl * 0.085, Uf, Vf, fl)
    r_obj('pad', 'Tower flood lamp', b, M['lamp'])
    return {k: v[0] for k, v in R_GROUPS['pad'].items()}


# ---- The render stage: a slice of the home island under the Fleecefall sky ----------
def r_world(sc):
    w = bpy.data.worlds.get('FFH Pad World') or bpy.data.worlds.new('FFH Pad World')
    w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputWorld')
    tc = N('ShaderNodeTexCoord'); sx = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Generated'], sx.inputs[0])
    mr = N('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.10; mr.inputs['From Max'].default_value = 0.55
    L(sx.outputs['Z'], mr.inputs['Value'])
    rp = N('ShaderNodeValToRGB'); cr = rp.color_ramp
    stops = [(0.0, '#FFB4DF'), (0.18, '#F27CC9'), (0.45, '#7B50C8'), (0.75, '#2C1E72'), (1.0, '#110C36')]
    cr.elements[0].position = stops[0][0]; cr.elements[0].color = col4(stops[0][1])
    cr.elements[1].position = stops[-1][0]; cr.elements[1].color = col4(stops[-1][1])
    for p, c in stops[1:-1]:
        e = cr.elements.new(p); e.color = col4(c)
    L(mr.outputs['Result'], rp.inputs['Fac'])
    bgc = N('ShaderNodeBackground'); L(rp.outputs['Color'], bgc.inputs['Color']); bgc.inputs['Strength'].default_value = 1.0
    # A star field in the upper sky, as in the game.
    vo = N('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 70.0; vo.inputs['Randomness'].default_value = 1.0
    L(tc.outputs['Generated'], vo.inputs['Vector'])
    st = N('ShaderNodeMapRange'); st.inputs['From Min'].default_value = 0.0; st.inputs['From Max'].default_value = 0.09
    st.inputs['To Min'].default_value = 1.0; st.inputs['To Max'].default_value = 0.0; st.clamp = True
    L(vo.outputs['Distance'], st.inputs['Value'])
    hz = N('ShaderNodeMapRange'); hz.inputs['From Min'].default_value = 0.18; hz.inputs['From Max'].default_value = 0.5; hz.clamp = True
    L(sx.outputs['Z'], hz.inputs['Value'])
    mm = N('ShaderNodeMath'); mm.operation = 'MULTIPLY'; L(st.outputs['Result'], mm.inputs[0]); L(hz.outputs['Result'], mm.inputs[1])
    m2 = N('ShaderNodeMath'); m2.operation = 'MULTIPLY'; L(mm.outputs[0], m2.inputs[0]); m2.inputs[1].default_value = 5.0
    bgs = N('ShaderNodeBackground'); bgs.inputs['Color'].default_value = col4('#FFF6D8'); L(m2.outputs[0], bgs.inputs['Strength'])
    ad = N('ShaderNodeAddShader'); L(bgc.outputs[0], ad.inputs[0]); L(bgs.outputs[0], ad.inputs[1])
    bgl = N('ShaderNodeBackground'); bgl.inputs['Color'].default_value = col4('#C7B6F2'); bgl.inputs['Strength'].default_value = 0.22
    lp = N('ShaderNodeLightPath')
    mx = N('ShaderNodeMixShader'); L(lp.outputs['Is Camera Ray'], mx.inputs['Fac']); L(bgl.outputs[0], mx.inputs[1]); L(ad.outputs[0], mx.inputs[2])
    L(mx.outputs[0], out.inputs['Surface'])
    sc.world = w
    return w


def r_light(coll, name, energy, loc, color, size, tgt=(0.0, 0.0, 2.4)):
    ld = bpy.data.lights.get(name) or bpy.data.lights.new(name, 'AREA')
    ld.energy = energy; ld.color = col4(color)[:3]; ld.size = size; ld.shape = 'DISK'
    o = bpy.data.objects.get(name)
    if o is None:
        o = bpy.data.objects.new(name, ld); coll.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def r_cam(name, loc, tgt, lens):
    sc, coll = r_scene()
    cd = bpy.data.cameras.get(name) or bpy.data.cameras.new(name)
    cd.lens = lens; cd.clip_end = 400.0
    cam = bpy.data.objects.get(name)
    if cam is None:
        cam = bpy.data.objects.new(name, cd); coll.objects.link(cam)
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    return cam


def r_build_env():
    sc, coll = r_scene()
    R_GROUPS['env'].clear()
    I = Matrix.Identity(4)
    rnd = random.Random(22)
    grass = c_glossy('FFH R Grass', '#7FD06A', rough=0.85, coat=0.0)
    tuft = c_glossy('FFH R Tuft', '#6FCA6A', rough=0.8, coat=0.0)
    dirt = f2_mat('FFH R Dirt', '#A8735A', rough=0.9)
    rock = f2_mat('FFH R Rock', '#7A64A8', rough=0.85)
    pebble = c_glossy('FFH R Pebble', '#B7A8E0', rough=0.6, coat=0.0)
    b = bmesh.new(); c_lathe(b, [(0.0, 0.0), (0.0, 8.6), (-0.12, 9.05), (-0.42, 9.25), (-0.75, 9.22)], 128, I)
    r_obj('env', 'Env grass', b, grass)
    b = bmesh.new(); c_lathe(b, [(-0.70, 9.22), (-1.1, 9.12), (-1.55, 8.9)], 128, I); r_obj('env', 'Env dirt', b, dirt)
    b = bmesh.new(); c_lathe(b, [(-1.5, 8.95), (-3.2, 7.2), (-5.2, 4.6), (-7.2, 2.0), (-8.4, 0.0)], 96, I)
    for v in b.verts:
        if v.co.z < -1.6:
            k = 0.16 + 0.12 * rnd.random()
            v.co.x *= 1 + (rnd.random() - 0.5) * k; v.co.y *= 1 + (rnd.random() - 0.5) * k
            v.co.z += (rnd.random() - 0.5) * 0.5
    r_obj('env', 'Env rock', b, rock, smooth=False)
    b = bmesh.new()
    for i in range(240):
        r = 3.1 + 5.6 * math.sqrt(rnd.random()); a = rnd.random() * 2 * math.pi
        if abs(math.atan2(math.sin(a - math.pi / 4), math.cos(a - math.pi / 4))) < 0.25 and r < 3.6:
            continue
        h = 0.22 + rnd.random() * 0.3; w = 0.07 + rnd.random() * 0.05
        c_lathe(b, [(0.0, 0.0), (0.0, w), (h, 0.0)], 5, Matrix.Translation(r_at(a, r, -0.02)))
    r_obj('env', 'Env tufts', b, tuft, smooth=False)
    b = bmesh.new()
    for i in range(26):
        r = 3.3 + 5.2 * math.sqrt(rnd.random()); a = rnd.random() * 2 * math.pi; s = 0.12 + rnd.random() * 0.2
        r_ball(b, r_at(a, r, 0.02), s, 10, 7, sq=(1.0, 0.8 + rnd.random() * 0.3, 0.5))
    r_obj('env', 'Env pebbles', b, pebble)
    pa = c_glossy('FFH R Planet pink', '#FF8FC8', rough=0.6, coat=0.0, emit='#FF8FC8', es=0.55)
    pb = c_glossy('FFH R Planet teal', '#7EF9FF', rough=0.5, coat=0.0, emit='#7EF9FF', es=0.5)
    rg = c_glossy('FFH R Planet ring', '#FFD23F', rough=0.4, coat=0.0, emit='#FFD23F', es=0.5)
    b = bmesh.new(); r_ball(b, Vector((-65.0, 41.0, 15.0)), 7.0, 48, 32); r_obj('env', 'Env planet A', b, pa)
    b = bmesh.new()
    add_torus(b, Matrix.Translation((-65.0, 41.0, 15.0)) @ Matrix.Rotation(0.45, 4, 'X') @ Matrix.Rotation(0.3, 4, 'Y'), 11.0, 0.55, 96, 8)
    r_obj('env', 'Env planet A ring', b, rg)
    b = bmesh.new(); r_ball(b, Vector((-26.0, 84.0, 20.0)), 3.5, 32, 24); r_obj('env', 'Env planet B', b, pb)
    # Launch smoke, shown only in the launch shot: a low ring that leaves the flame in view.
    smoke = c_glossy('FFH R Smoke', '#F4EEFF', rough=0.9, coat=0.0)
    b = bmesh.new()
    cam_a = math.atan2(-10.4, 7.8)       # leave the side facing the launch camera open
    for i in range(30):
        a = 2 * math.pi * i / 30 + rnd.random() * 0.15
        if abs(math.atan2(math.sin(a - cam_a), math.cos(a - cam_a))) < 0.75:
            continue
        r = 2.3 + rnd.random() * 1.3; s_ = 0.32 + rnd.random() * 0.34
        add_puff(b, r_at(a, r, 0.18 + s_ * 0.55), s_, sub=3, lump=0.2, freq=1.5, seed=i)
    for i in range(9):
        a = 2 * math.pi * i / 9 + 0.3
        if abs(math.atan2(math.sin(a - cam_a), math.cos(a - cam_a))) < 0.75:
            continue
        add_puff(b, r_at(a, 1.45 + rnd.random() * 0.4, 0.42), 0.3 + rnd.random() * 0.12, sub=3, lump=0.2, freq=1.5, seed=40 + i)
    r_obj('env', 'Env smoke', b, smoke)
    r_world(sc)
    r_light(coll, 'FFH R Key', 5200, (6.5, -7.5, 8.5), '#FFD6B0', 4.0)
    r_light(coll, 'FFH R Fill', 1000, (-8.0, -5.0, 4.0), '#AFC4FF', 6.0)
    r_light(coll, 'FFH R Rim P', 3600, (-5.5, 6.5, 6.0), '#FF5FB0', 3.0)
    r_light(coll, 'FFH R Rim C', 3000, (6.0, 7.0, 5.0), '#4FD0FF', 3.0)
    r_light(coll, 'FFH R Top', 700, (0.0, 0.0, 12.0), '#FFF0E0', 8.0)
    r_show_smoke(False)
    return {k: v[0] for k, v in R_GROUPS['env'].items()}


def r_show_smoke(on):
    o = bpy.data.objects.get('FFH R Env smoke')
    if o is not None:
        o.hide_render = not on; o.hide_viewport = not on


def r_shot(fname, view='hero', pct=100, samples=96):
    """hero: parked on the pad. launch: lifting off in a ring of smoke. back: from behind."""
    sc, coll = r_scene()
    win = bpy.context.window
    old = win.scene
    try:
        win.scene = sc
        if view == 'launch':
            r_place_rocket(2.6, flame=True); r_show_smoke(True)
            bpy.data.objects['FFH R Flame'].scale = (1.0, 1.0, 1.35)
            r_cam('FFH R Cam', (7.8, -10.4, 2.0), (0.3, 0.0, 3.45), 30.0)
        elif view == 'back':
            r_place_rocket(0.0, flame=False); r_show_smoke(False)
            r_cam('FFH R Cam', (-6.0, 10.6, 4.4), (0.4, 0.2, 2.5), 34.0)
        else:
            r_place_rocket(0.0, flame=False); r_show_smoke(False)
            r_cam('FFH R Cam', (7.6, -9.7, 3.3), (0.35, 0.0, 2.75), 35.0)
        return c_render(sc, fname, pct=pct, samples=samples, cam='FFH R Cam')
    finally:
        bpy.data.objects['FFH R Flame'].scale = (1.0, 1.0, 1.0)
        r_place_rocket(0.0, flame=False); r_show_smoke(False)
        win.scene = old


def r_guest(N, xy, look=(7.6, -9.7), scale=0.58):
    """Instance pilot N from the cast stage next to the pad, at the game's scale (0.58),
    turned to face the point look. Nothing is copied: the instance follows the cast."""
    sc, coll = r_scene()
    root = bpy.data.objects['FFH C ' + N + ' root']
    gc = bpy.data.collections.get('FFH Pad guest ' + N) or bpy.data.collections.new('FFH Pad guest ' + N)
    for o in bpy.data.collections[CAST_COLL].objects:
        if o.name.startswith('FFH C ' + N + ' ') and o.name not in gc.objects:
            gc.objects.link(o)
    gc.instance_offset = root.matrix_world.translation
    e = bpy.data.objects.get('FFH R Guest ' + N)
    if e is None:
        e = bpy.data.objects.new('FFH R Guest ' + N, None); coll.objects.link(e)
    e.instance_type = 'COLLECTION'; e.instance_collection = gc
    e.location = (xy[0], xy[1], 0.0)
    face = math.atan2(look[1] - xy[1], look[0] - xy[0])
    e.rotation_euler = (0.0, 0.0, face - root.matrix_world.to_euler().z)
    e.scale = (scale, scale, scale)
    return e.name


# ---- Game export -------------------------------------------------------------------
def r_export(group, name, origin_z=0.0, targets=None, samples=16):
    """Bake the group's colours into vertex colours, class their materials like the
    cast's (the hull paint becomes the white "FFH GLB paint"), join the parts of each
    game node and write fleecefall-<name>-game.glb: a root <Name>_Root with one child per
    node (<Name>_Body, <Name>_Flame, <Name>_Light_0 ...). targets caps a node's triangles."""
    targets = targets or {}
    Nm = name.capitalize()
    win = bpy.context.window
    old_scene = win.scene
    sc, coll = r_scene()
    win.scene = sc
    r_place_rocket(0.0, flame=True)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    tmp = bpy.data.scenes.get('FFH GLB Bake') or bpy.data.scenes.new('FFH GLB Bake')
    tmp.render.engine = 'CYCLES'; tmp.cycles.device = 'GPU'; tmp.cycles.samples = samples
    tc = bpy.data.collections.get('FFH GLB work') or bpy.data.collections.new('FFH GLB work')
    if tc.name not in tmp.collection.children:
        tmp.collection.children.link(tc)
    for o in list(tc.objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh):
            bpy.data.meshes.remove(d)
    R = Matrix.Translation((0.0, 0.0, -origin_z))
    nodes = {}
    for key, (oname, node) in R_GROUPS[group].items():
        o = bpy.data.objects[oname]
        oe = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(oe, preserve_all_data_layers=True, depsgraph=dg)
        me.name = 'FFH GLB R ' + key
        no = bpy.data.objects.new(me.name, me); tc.objects.link(no)
        no.matrix_world = R @ o.matrix_world
        nodes.setdefault(node, []).append(no)
    r_place_rocket(0.0, flame=False)
    parts = [p for ps in nodes.values() for p in ps]
    info = {'name': name, 'nodes': {}}
    win.scene = tmp
    prefs = bpy.context.preferences.addons['cycles'].preferences
    old_dev = prefs.compute_device_type
    try:
        prefs.compute_device_type = 'OPTIX'
        saved = g_mat_override(parts)
        # The paint bakes pure white, so the game's paint colour comes out exact.
        pb = next(n for n in bpy.data.materials['FFH R Paint'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        paint_was = tuple(pb.inputs['Base Color'].default_value)
        pb.inputs['Base Color'].default_value = (1.0, 1.0, 1.0, 1.0)
        try:
            g_bake_colors(parts, samples)
        finally:
            g_mat_restore(saved)
            pb.inputs['Base Color'].default_value = paint_was
        for o in parts:
            for i, m in enumerate(o.data.materials):
                o.data.materials[i] = r_paint_mat() if (m is not None and m.name == 'FFH R Paint') else g_class_mat(m)
            ca = o.data.color_attributes
            for a in [a.name for a in ca if a.name != 'Col']:
                ca.remove(ca[a])
        rootE = bpy.data.objects.new(Nm + '_Root', None); tc.objects.link(rootE)
        joined = []
        for node, ps in nodes.items():
            bpy.ops.object.select_all(action='DESELECT')
            for o in ps:
                o.select_set(True)
            bpy.context.view_layer.objects.active = ps[0]
            if len(ps) > 1:
                bpy.ops.object.join()
            j = bpy.context.view_layer.objects.active
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            j.name = Nm + '_' + node; j.data.name = j.name
            src = g_tris(j)
            t = targets.get(node)
            if t and src > t:
                md = j.modifiers.new('dec', 'DECIMATE'); md.ratio = float(t) / src; md.use_collapse_triangulate = True
                bpy.ops.object.select_all(action='DESELECT'); j.select_set(True); bpy.context.view_layer.objects.active = j
                bpy.ops.object.modifier_apply(modifier='dec')
            try:
                j.data.set_sharp_from_angle(angle=math.radians(50))
            except Exception:
                pass
            j.parent = rootE
            info['nodes'][j.name] = {'src': src, 'tris': g_tris(j)}
            joined.append(j)
        lo = [min(min((j.matrix_world @ v.co)[i] for v in j.data.vertices) for j in joined) for i in range(3)]
        hi = [max(max((j.matrix_world @ v.co)[i] for v in j.data.vertices) for j in joined) for i in range(3)]
        info['min'] = [round(x, 3) for x in lo]; info['max'] = [round(x, 3) for x in hi]
        os.makedirs(GLB_DIR, exist_ok=True)
        fp = os.path.join(GLB_DIR, 'fleecefall-%s-game.glb' % name)
        bpy.ops.object.select_all(action='DESELECT')
        rootE.select_set(True)
        for j in joined:
            j.select_set(True)
        bpy.context.view_layer.objects.active = rootE
        kw = dict(filepath=fp, export_format='GLB', use_selection=True, use_active_scene=True, export_apply=True, export_yup=True,
                  export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False,
                  export_animations=False)
        try:
            bpy.ops.export_scene.gltf(export_vertex_color='MATERIAL', **kw)
        except TypeError:
            bpy.ops.export_scene.gltf(**kw)
        info['file'] = os.path.basename(fp); info['kb'] = round(os.path.getsize(fp) / 1024.0)
    finally:
        prefs.compute_device_type = old_dev
        win.scene = old_scene
    return info
