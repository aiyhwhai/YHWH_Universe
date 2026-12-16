# ---- part 23: the home island's stations for the game's "ff.station.garage",
# "ff.station.shelf", "ff.station.wardrobe" and "ff.station.bench". Each is built at the
# origin, standing on z = 0 with its front facing -Y (the game's +Z, which the island
# turns towards its centre), in a collection of its own. The "Fleecefall • Home stations"
# scene shows them in a row; the launch pad scene borrows them for the island shot.
# Footprints match the game's colliders, and the trophy shelf keeps the game's shelf
# heights (boards at 0.10 + k * 0.66) so the medals the game places still sit on them.
import random

ST_SCN = 'Fleecefall • Home stations'
ST_COLL = 'FFH Stations scene'
S_GROUPS = globals().get('S_GROUPS') or {}       # station -> part -> (object, game node)
S_NAMES = {'garage': 'Garage', 'shelf': 'Shelf', 'wardrobe': 'Wardrobe', 'bench': 'Bench'}
S_X, S_Y, S_Z = Vector((1.0, 0.0, 0.0)), Vector((0.0, 1.0, 0.0)), Vector((0.0, 0.0, 1.0))


def s_scene():
    sc = bpy.data.scenes.get(ST_SCN) or bpy.data.scenes.new(ST_SCN)
    coll = bpy.data.collections.get(ST_COLL) or bpy.data.collections.new(ST_COLL)
    if ST_COLL not in sc.collection.children:
        sc.collection.children.link(coll)
    g = bpy.data.scenes['Fleecefall • GodSheep']
    sc.render.engine = 'CYCLES'
    sc.render.resolution_x = 1920; sc.render.resolution_y = 1080
    vs = sc.view_settings
    vs.view_transform = g.view_settings.view_transform; vs.look = g.view_settings.look
    vs.exposure = g.view_settings.exposure; vs.gamma = g.view_settings.gamma
    return sc, coll


def s_coll(st):
    name = 'FFH St ' + S_NAMES[st]
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        c.use_fake_user = True
    return c


def s_obj(st, key, bm, mat, smooth=True, node='Body', sharp=50):
    """Stage one part. Edges sharper than `sharp` degrees stay hard, so big flat walls
    shade flat and bevels read as a few clean facets."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = c_stage_obj('FFH S %s %s' % (S_NAMES[st], key), bm, [mat], s_coll(st), smooth=smooth)
    try:
        o.data.set_sharp_from_angle(angle=math.radians(sharp))
    except Exception:
        pass
    S_GROUPS.setdefault(st, {})[key] = (o.name, node)
    return o


def s_reset(st):
    S_GROUPS[st] = {}
    c = s_coll(st)
    for o in list(c.objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh):
            bpy.data.meshes.remove(d)


def s_rrect(w, h, r, n=4):
    """A rounded rectangle of half extents w and h, n segments per corner (0: square)."""
    r = max(0.0, min(r, w * 0.95, h * 0.95))
    if r <= 1e-6 or n <= 0:
        return [(-w, -h), (w, -h), (w, h), (-w, h)]
    pts = []
    for cx, cy, a0 in ((w - r, -h + r, -math.pi / 2), (w - r, h - r, 0.0), (-w + r, h - r, math.pi / 2), (-w + r, -h + r, math.pi)):
        for i in range(n + 1):
            a = a0 + (math.pi / 2) * i / n
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def s_circle(rx, ry, n=24):
    return [(rx * math.cos(2 * math.pi * k / n), ry * math.sin(2 * math.pi * k / n)) for k in range(n)]


def s_box(b, half, C, U=None, V=None, Wn=None, r=0.04, bevel=0.02, seg=2, n=4):
    """A rounded box: half extents (u, v, w) along U, V and the extrusion axis Wn."""
    U = U or S_X; V = V or S_Y; Wn = Wn or S_Z
    c_prism(b, s_rrect(half[0], half[1], r, n), half[2] * 2.0, Vector(C), U, V, Wn, bevel=bevel, seg=seg)


def s_arch(b, rxo, rzo, rxi, rzi, z0, y0, y1, n=28, x0=0.0):
    """A solid arched band along Y (a Quonset roof or a rib): outer and inner half
    ellipses in X and Z from z0 up, closed at both ends and along the bottom."""
    O0, O1, I0, I1 = [], [], [], []
    for k in range(n + 1):
        a = math.pi * k / n; co, si = math.cos(a), math.sin(a)
        O0.append(b.verts.new((x0 + rxo * co, y0, z0 + rzo * si))); O1.append(b.verts.new((x0 + rxo * co, y1, z0 + rzo * si)))
        I0.append(b.verts.new((x0 + rxi * co, y0, z0 + rzi * si))); I1.append(b.verts.new((x0 + rxi * co, y1, z0 + rzi * si)))
    for k in range(n):
        b.faces.new((O0[k], O0[k + 1], O1[k + 1], O1[k]))
        b.faces.new((I0[k], I1[k], I1[k + 1], I0[k + 1]))
        b.faces.new((O0[k], I0[k], I0[k + 1], O0[k + 1]))
        b.faces.new((O1[k], O1[k + 1], I1[k + 1], I1[k]))
    b.faces.new((O0[0], O1[0], I1[0], I0[0]))
    b.faces.new((O0[n], I0[n], I1[n], O1[n]))


def s_ring(b, C, Ax, R, r, seg=32, ring=8):
    """A torus centred at C around the axis Ax."""
    add_torus(b, c_frame_m4(Vector(C), Vector(Ax)), R, r, seg, ring)


def s_chaikin(P, it=2):
    """Corner cutting for a 3D polyline, keeping both ends."""
    P = [Vector(p) for p in P]
    for _ in range(it):
        out = [P[0]]
        for a, b in zip(P[:-1], P[1:]):
            out.append(a * 0.75 + b * 0.25); out.append(a * 0.25 + b * 0.75)
        out.append(P[-1]); P = out
    return P


def s_tube(b, P, r, ring=10):
    f2_sweep(b, [Vector(p) for p in P], [r] * len(P), ring=ring)


def s_mats():
    M = r_mats()
    M['cream'] = c_glossy('FFH S Cream', '#F3EDFF', rough=0.4, coat=0.3)
    M['redDark'] = c_glossy('FFH S Red dark', '#B3172F', rough=0.3, coat=0.6)
    M['violet'] = c_glossy('FFH S Violet', '#5A4BD6', rough=0.35, coat=0.4)
    M['violetDeep'] = c_glossy('FFH S Violet deep', '#3A2FA0', rough=0.4, coat=0.3)
    M['wood'] = c_glossy('FFH S Wood', '#C98A5A', rough=0.55, coat=0.25)
    M['woodDark'] = c_glossy('FFH S Wood dark', '#8F5A3B', rough=0.55, coat=0.25)
    M['felt'] = f2_mat('FFH S Felt', '#3B2F78', rough=0.9)
    M['lav'] = c_glossy('FFH S Lavender', '#AC7FD6', rough=0.35, coat=0.5)
    M['purple'] = c_glossy('FFH S Purple', '#6F45A8', rough=0.35, coat=0.5)
    M['mirror'] = c_glossy('FFH S Mirror', '#EAF4FF', rough=0.03, metal=1.0, coat=0.0)
    M['blue'] = c_glossy('FFH S Blueprint', '#2F6BEA', rough=0.6, coat=0.0)
    M['blueLine'] = c_glossy('FFH S Blueprint line', '#8FB4FF', rough=0.6, coat=0.0)
    M['white'] = c_glossy('FFH S White', '#FFFFFF', rough=0.4, coat=0.3)
    M['rubber'] = f2_mat('FFH S Rubber', '#2A2438', rough=0.75)
    M['mint'] = c_glossy('FFH S Mint', '#7CF2C9', rough=0.35, coat=0.4)
    M['helmet'] = c_glossy('FFH S Helmet', '#FAFAFF', rough=0.2, coat=0.8)
    M['visor'] = c_glossy('FFH S Visor', '#FF9A3D', rough=0.06, coat=1.0)
    M['grass'] = c_glossy('FFH S Grass', '#7FD06A', rough=0.7, coat=0.0)
    M['rock'] = f2_mat('FFH S Rock', '#7A64A8', rough=0.85)
    M['warm'] = c_glossy('FFH S Warm light', '#FFF3D6', rough=0.2, emit='#FFE3A8', es=1.2)
    for nm, a, b_ in (('pink', '#FF7AA8', '#E0558A'), ('teal', '#3EE0C8', '#1FB39E'), ('sun', '#FFD84D', '#E8B020')):
        M['yarn_' + nm] = f2_mat('FFH S Yarn ' + nm, a, rough=0.85)
        M['yarn_' + nm + '2'] = f2_mat('FFH S Yarn ' + nm + ' 2', b_, rough=0.85)
    return M


# ---- The garage: a little Quonset hangar with a roll-up door -----------------------
def s_build_garage():
    M = s_mats(); st = 'garage'; s_reset(st)
    X, Y, Z = S_X, S_Y, S_Z
    rnd = random.Random(23)
    # Plinth, walls and the arched gables in one body, a red ribbed roof on top.
    b = bmesh.new(); s_box(b, (2.2, 1.96, 0.08), (0.0, 0.0, 0.08), r=0.3, bevel=0.035)
    s_obj(st, 'Plinth', b, M['base'], sharp=20)
    poly = [(-2.1, 0.16), (2.1, 0.16), (2.1, 2.15)]
    poly += [(2.1 * math.cos(math.pi * k / 24), 2.15 + 1.21 * math.sin(math.pi * k / 24)) for k in range(1, 24)]
    poly += [(-2.1, 2.15)]
    b = bmesh.new(); c_prism(b, poly, 3.3, Vector((0.0, 0.0, 0.0)), X, Z, Y, bevel=0.03, seg=3)
    s_obj(st, 'Walls', b, M['cream'], sharp=20)
    b = bmesh.new(); s_box(b, (2.15, 1.70, 0.12), (0.0, 0.0, 0.28), r=0.1, bevel=0.02)
    s_obj(st, 'Skirting', b, M['violetDeep'], sharp=20)
    b = bmesh.new(); s_arch(b, 2.32, 1.42, 2.16, 1.26, 2.12, -1.80, 1.80, n=28)
    s_obj(st, 'Roof', b, M['red'], sharp=20)
    b = bmesh.new()
    for yk in (-1.74, -0.87, 0.0, 0.87, 1.74):
        s_arch(b, 2.37, 1.47, 2.28, 1.38, 2.10, yk - 0.065, yk + 0.065, n=24)
    s_obj(st, 'Roof ribs', b, M['redDark'], sharp=20)
    # The roll-up door in a violet frame, its slats, and a hazard strip at the sill.
    yf = -1.65
    b = bmesh.new(); s_box(b, (1.3, 0.915, 0.04), (0.0, yf - 0.04, 1.085), U=X, V=Z, Wn=Y, r=0.06, bevel=0.012)
    s_obj(st, 'Door', b, M['violet'], node='Door', sharp=20)
    b = bmesh.new()
    for k in range(8):
        z = 0.30 + k * 0.225
        s_tube(b, [(-1.25, yf - 0.085, z), (1.25, yf - 0.085, z)], 0.02, ring=6)
    s_tube(b, [(-0.32, yf - 0.1, 0.36), (0.32, yf - 0.1, 0.36)], 0.035, ring=10)
    s_obj(st, 'Door slats', b, M['violetDeep'], node='Door')
    b = bmesh.new()
    for sx in (-1, 1):
        s_box(b, (0.1, 0.96, 0.075), (sx * 1.4, yf - 0.06, 1.12), U=X, V=Z, Wn=Y, r=0.04, bevel=0.015, seg=1, n=2)
    s_box(b, (1.5, 0.085, 0.075), (0.0, yf - 0.06, 2.1), U=X, V=Z, Wn=Y, r=0.04, bevel=0.015, seg=1, n=2)
    s_obj(st, 'Door frame', b, M['base'], sharp=20)
    b = bmesh.new(); s_box(b, (1.32, 0.1, 0.008), (0.0, -1.86, 0.168), r=0.03, bevel=0.0)
    s_obj(st, 'Sill', b, M['yellow'], sharp=20)
    b = bmesh.new()
    for k in range(11):
        x = -1.2 + k * 0.24
        c_prism(b, [(x - 0.07, -1.95), (x, -1.95), (x + 0.07, -1.77), (x, -1.77)], 0.006, Vector((0.0, 0.0, 0.175)), X, Y, Z)
    s_obj(st, 'Sill chevrons', b, M['stripe'], smooth=False)
    # A yellow sign with a cog over the door, and a round window in the gable.
    b = bmesh.new(); s_box(b, (0.62, 0.15, 0.03), (0.0, yf - 0.03, 2.33), U=X, V=Z, Wn=Y, r=0.07, bevel=0.012)
    s_obj(st, 'Sign', b, M['yellow'], sharp=20)
    b = bmesh.new()
    cog = []
    for k in range(40):
        a = 2 * math.pi * k / 40; rr = 0.135 if (k // 2) % 2 == 0 else 0.105
        cog.append((rr * math.cos(a), rr * math.sin(a)))
    c_prism(b, cog, 0.025, Vector((0.0, yf - 0.07, 2.33)), X, Z, Y)
    for sx in (-1, 1):
        c_prism(b, s_rrect(0.2, 0.022, 0.02, 2), 0.02, Vector((sx * 0.36, yf - 0.065, 2.33)), X, Z, Y)
    s_obj(st, 'Sign cog', b, M['base'], sharp=30)
    b = bmesh.new(); c_prism(b, s_circle(0.045, 0.045, 12), 0.03, Vector((0.0, yf - 0.075, 2.33)), X, Z, Y)
    for sx in (-1, 1):
        r_ball(b, Vector((sx * 0.55, yf - 0.065, 2.33)), 0.025, 10, 6)
    s_obj(st, 'Sign rivets', b, M['chrome'])
    wins = [((0.0, yf, 2.86), (0.0, -1.0, 0.0), 0.27)]
    for sx in (-1, 1):
        for wy in (-0.72, 0.72):
            wins.append(((sx * 2.1, wy, 1.32), (sx * 1.0, 0.0, 0.0), 0.27))
    b = bmesh.new()
    for C, Ax, R in wins:
        s_ring(b, Vector(C) + Vector(Ax) * 0.02, Ax, R, 0.05, 28, 6)
        Ax = Vector(Ax); U = Z.cross(Ax).normalized()
        for d in (U, Z):
            s_tube(b, [Vector(C) + Ax * 0.015 - d * R, Vector(C) + Ax * 0.015 + d * R], 0.018, ring=5)
    s_obj(st, 'Window frames', b, M['chrome'])
    b = bmesh.new()
    for C, Ax, R in wins:
        Ax = Vector(Ax); U = Z.cross(Ax).normalized()
        c_prism(b, s_circle(R - 0.01, R - 0.01, 28), 0.02, Vector(C) + Ax * 0.005, U, Z, Ax)
    s_obj(st, 'Window glass', b, M['glass'])
    # Gooseneck lamps beside the door.
    b = bmesh.new(); bs = bmesh.new(); bl = bmesh.new()
    for sx in (-1, 1):
        x = sx * 1.72
        pts = [Vector((x, yf, 1.9)), Vector((x, yf - 0.12, 2.06)), Vector((x, yf - 0.24, 2.12)), Vector((x, yf - 0.33, 2.08))]
        pts = s_chaikin(pts, 1)
        f2_sweep(b, pts, [0.022] * len(pts), ring=6)
        c_prism(b, s_circle(0.06, 0.06, 12), 0.03, Vector((x, yf - 0.01, 1.9)), X, Z, Y)
        c_lathe(bs, [(0.13, 0.0), (0.13, 0.035), (0.09, 0.09), (0.03, 0.135), (0.0, 0.145), (-0.004, 0.14)], 20,
                Matrix.Translation((x, yf - 0.36, 1.97)))
        r_ball(bl, Vector((x, yf - 0.36, 1.985)), 0.055, 12, 8)
    s_obj(st, 'Lamp arms', b, M['steel'])
    s_obj(st, 'Lamp shades', bs, M['base'])
    s_obj(st, 'Lamp bulbs', bl, M['warm'])
    # The weathervane: a golden sheep riding an arrow over the compass arms.
    b = bmesh.new()
    top = 2.12 + 1.42
    s_tube(b, [(0.0, 0.55, top - 0.1), (0.0, 0.55, top + 0.95)], 0.025, ring=6)
    r_ball(b, Vector((0.0, 0.55, top + 0.1)), 0.06, 10, 6)
    for d in (X, Y):
        s_tube(b, [Vector((0.0, 0.55, top + 0.3)) - d * 0.24, Vector((0.0, 0.55, top + 0.3)) + d * 0.24], 0.014, ring=5)
        for s_ in (-1, 1):
            r_ball(b, Vector((0.0, 0.55, top + 0.3)) + d * 0.25 * s_, 0.028, 6, 4)
    za = top + 0.62
    c_prism(b, [(-0.36, -0.012), (0.27, -0.012), (0.27, 0.012), (-0.36, 0.012)], 0.02, Vector((0.0, 0.55, za)), X, Z, Y)
    c_prism(b, [(0.26, -0.06), (0.4, 0.0), (0.26, 0.06)], 0.02, Vector((0.0, 0.55, za)), X, Z, Y)
    c_prism(b, [(-0.40, -0.07), (-0.30, -0.07), (-0.24, 0.0), (-0.30, 0.07), (-0.40, 0.07), (-0.34, 0.0)], 0.02,
            Vector((0.0, 0.55, za)), X, Z, Y)
    body = []
    for k in range(40):
        t = 2 * math.pi * k / 40; rr = 1.0 + 0.11 * abs(math.sin(5 * t))
        body.append((0.17 * rr * math.cos(t), 0.115 * rr * math.sin(t)))
    zs = za + 0.21
    c_prism(b, body, 0.03, Vector((0.0, 0.55, zs)), X, Z, Y)
    c_prism(b, s_circle(0.065, 0.05, 14), 0.032, Vector((0.205, 0.55, zs + 0.045)), X, Z, Y)
    for lx in (-0.08, 0.08):
        c_prism(b, s_rrect(0.018, 0.045, 0.015, 2), 0.03, Vector((lx, 0.55, zs - 0.15)), X, Z, Y)
    s_obj(st, 'Weathervane', b, M['gold'], sharp=40)
    # A roof vent, a stack of two tyres and a fuel can.
    b = bmesh.new()
    zr = 2.12 + 1.42 * math.sqrt(1.0 - (1.05 / 2.32) ** 2)
    c_lathe(b, [(zr - 0.1, 0.0), (zr - 0.1, 0.1), (zr + 0.22, 0.1), (zr + 0.22, 0.17), (zr + 0.3, 0.17), (zr + 0.36, 0.1),
                (zr + 0.38, 0.0)], 20, Matrix.Translation((-1.05, 0.85, 0.0)))
    s_obj(st, 'Vent', b, M['steel'])
    b = bmesh.new()
    for i in range(2):
        s_ring(b, (2.56, -1.0, 0.1 + i * 0.205), (0.0, 0.0, 1.0), 0.23, 0.1, 24, 8)
    s_obj(st, 'Tyres', b, M['rubber'])
    b = bmesh.new()
    for i in range(2):
        c_lathe(b, [(0.06 + i * 0.205, 0.0), (0.06 + i * 0.205, 0.17), (0.14 + i * 0.205, 0.17), (0.14 + i * 0.205, 0.0)], 20,
                Matrix.Translation((2.56, -1.0, 0.0)))
    s_obj(st, 'Tyre hubs', b, M['steel'], sharp=40)
    b = bmesh.new()
    s_box(b, (0.15, 0.09, 0.19), (-2.42, -1.05, 0.19), r=0.04, bevel=0.015)
    s_obj(st, 'Can', b, M['red'], sharp=20)
    b = bmesh.new()
    s_tube(b, [(-2.5, -1.05, 0.38), (-2.5, -1.05, 0.46), (-2.36, -1.05, 0.46), (-2.36, -1.05, 0.38)], 0.018, ring=6)
    c_lathe(b, [(0.36, 0.0), (0.36, 0.035), (0.45, 0.03), (0.45, 0.0)], 12, Matrix.Translation((-2.31, -1.05, 0.0)))
    s_obj(st, 'Can cap', b, M['dark'])
    return sorted(S_GROUPS[st])


# ---- The trophy shelf: a wooden cabinet on violet felt, crowned with a star --------
def s_build_shelf():
    M = s_mats(); st = 'shelf'; s_reset(st)
    X, Y, Z = S_X, S_Y, S_Z
    b = bmesh.new()
    for k in range(6):
        s_box(b, (2.06, 0.36, 0.05), (0.0, -0.02, 0.10 + k * 0.66), r=0.04, bevel=0.015, seg=2, n=2)
    s_obj(st, 'Boards', b, M['wood'], sharp=20)
    b = bmesh.new()
    for k in range(6):
        s_box(b, (2.0, 0.017, 0.01), (0.0, -0.388, 0.10 + k * 0.66), U=X, V=Z, Wn=Y, r=0.0, bevel=0.0, n=0)
    s_obj(st, 'Lips', b, M['gold'], sharp=30)
    b = bmesh.new()
    for k in range(1, 6):
        s_box(b, (1.92, 0.012, 0.005), (0.0, -0.3, 0.10 + k * 0.66 - 0.056), r=0.0, bevel=0.0, n=0)
    s_obj(st, 'Strip lights', b, M['warm'], sharp=30)
    b = bmesh.new()
    for sx in (-1, 1):
        s_box(b, (0.41, 1.79, 0.08), (sx * 2.13, -0.02, 1.79), U=Y, V=Z, Wn=X, r=0.12, bevel=0.025)
    s_obj(st, 'Sides', b, M['woodDark'], sharp=20)
    b = bmesh.new()
    for sx in (-1, 1):
        s_box(b, (0.28, 1.5, 0.01), (sx * 2.215, -0.02, 1.72), U=Y, V=Z, Wn=X, r=0.08, bevel=0.0)
    s_obj(st, 'Side panels', b, M['wood'], sharp=20)
    b = bmesh.new(); s_box(b, (2.08, 1.69, 0.025), (0.0, 0.355, 1.74), U=X, V=Z, Wn=Y, r=0.02, bevel=0.0)
    s_obj(st, 'Felt', b, M['felt'], sharp=20)
    b = bmesh.new(); s_box(b, (2.3, 0.47, 0.025), (0.0, -0.02, 0.025), r=0.08, bevel=0.01)
    s_obj(st, 'Plinth', b, M['base'], sharp=20)
    # The crest: an arch of dark wood, a gold star and two laurel branches.
    poly = [(1.3 * math.cos(math.pi * k / 28), 0.56 * math.sin(math.pi * k / 28)) for k in range(29)]
    b = bmesh.new(); c_prism(b, poly, 0.12, Vector((0.0, 0.22, 3.43)), X, Z, Y, bevel=0.02, seg=2)
    s_obj(st, 'Crest', b, M['woodDark'], sharp=20)
    b = bmesh.new()
    star = [(p[0] * 0.4, p[1] * 0.4) for p in c_poly('star', n=5, r2=0.5)]
    c_prism(b, star, 0.07, Vector((0.0, 0.13, 3.76)), X, Z, Y, bevel=0.015, seg=1)
    for sx in (-1, 1):
        for i in range(6):
            t = math.radians(198 + i * 12.5)
            x = 0.52 * math.cos(t); z = 3.77 + 0.32 * math.sin(t)
            ang = math.atan2(0.32 * math.cos(t), -0.52 * math.sin(t)) + (0.45 if i % 2 == 0 else -0.45)
            if sx > 0:
                x = -x; ang = math.pi - ang
            leaf = [(0.085 * math.cos(u) * math.cos(ang) - 0.034 * math.sin(u) * math.sin(ang),
                     0.085 * math.cos(u) * math.sin(ang) + 0.034 * math.sin(u) * math.cos(ang))
                    for u in [2 * math.pi * j / 10 for j in range(10)]]
            c_prism(b, leaf, 0.03, Vector((x, 0.15, z)), X, Z, Y)
    for sx in (-1, 1):
        r_ball(b, Vector((sx * 2.13, -0.02, 3.66)), 0.1, 12, 8)
    s_obj(st, 'Star', b, M['gold'], sharp=40)
    return sorted(S_GROUPS[st])


# ---- The wardrobe: a lavender armoire with a tall oval mirror ----------------------
def s_build_wardrobe():
    M = s_mats(); st = 'wardrobe'; s_reset(st)
    X, Y, Z = S_X, S_Y, S_Z
    b = bmesh.new(); s_box(b, (0.9, 0.44, 1.3), (0.0, 0.0, 1.45), r=0.12, bevel=0.035)
    s_obj(st, 'Body', b, M['lav'], sharp=20)
    b = bmesh.new()
    s_box(b, (0.96, 0.5, 0.11), (0.0, 0.0, 0.26), r=0.15, bevel=0.02)
    s_box(b, (0.98, 0.52, 0.06), (0.0, 0.0, 2.8), r=0.16, bevel=0.02)
    poly = [(0.93 * math.cos(math.pi * k / 24), 0.43 * math.sin(math.pi * k / 24)) for k in range(25)]
    c_prism(b, poly, 0.9, Vector((0.0, 0.0, 2.86)), X, Z, Y, bevel=0.03, seg=2)
    s_obj(st, 'Trim', b, M['purple'], sharp=20)
    b = bmesh.new(); s_box(b, (0.74, 0.17, 0.03), (0.0, -0.455, 0.58), U=X, V=Z, Wn=Y, r=0.05, bevel=0.01)
    s_obj(st, 'Drawer', b, M['purple'], sharp=20)
    b = bmesh.new(); c_prism(b, s_circle(0.5, 0.86, 40), 0.03, Vector((0.0, -0.445, 1.72)), X, Z, Y)
    s_obj(st, 'Mirror', b, M['mirror'])
    b = bmesh.new()
    oval = [Vector((0.53 * math.cos(2 * math.pi * k / 40), -0.47, 1.72 + 0.89 * math.sin(2 * math.pi * k / 40))) for k in range(40)]
    f2_sweep(b, oval, [0.045] * 40, ring=6, closed=True)
    for P in ((0.72, -0.47, 1.72), (-0.72, -0.47, 1.72), (0.0, -0.49, 0.58)):
        r_ball(b, Vector(P), 0.045, 10, 6)
    for sx in (-1, 1):
        for sy in (-1, 1):
            r_ball(b, Vector((sx * 0.78, sy * 0.34, 0.08)), 0.09, 12, 6, sq=(1.0, 1.0, 0.9))
    r_ball(b, Vector((0.0, 0.0, 3.3)), 0.07, 12, 8)
    star = [(p[0] * 0.2, p[1] * 0.2) for p in c_poly('star', n=5, r2=0.5)]
    c_prism(b, star, 0.05, Vector((0.0, 0.0, 3.5)), X, Z, Y, bevel=0.01, seg=2)
    medal = [(p[0] * 0.13, p[1] * 0.13) for p in c_poly('star', n=8, r2=0.6)]
    c_prism(b, medal, 0.03, Vector((0.0, -0.46, 3.03)), X, Z, Y, bevel=0.006, seg=1)
    s_obj(st, 'Gold', b, M['gold'], sharp=40)
    # A pilot's helmet on a hook on one side, a striped scarf on the other.
    b = bmesh.new()
    for sx in (-1, 1):
        s_tube(b, [(sx * 0.88, -0.05, 2.25), (sx * 1.0, -0.05, 2.25), (sx * 1.05, -0.05, 2.33)], 0.02, ring=6)
    s_tube(b, [(1.0, -0.05, 2.25), (1.08, -0.05, 2.08), (1.12, -0.05, 2.02)], 0.012, ring=6)
    s_obj(st, 'Hooks', b, M['gold'])
    b = bmesh.new(); r_ball(b, Vector((1.12, -0.05, 1.86)), 0.19, 20, 14, sq=(1.0, 1.0, 0.95))
    s_obj(st, 'Helmet', b, M['helmet'])
    b = bmesh.new(); s_ring(b, (1.12, -0.05, 1.86), (0.0, 1.0, 0.25), 0.19, 0.022, 36, 6)
    s_obj(st, 'Helmet stripe', b, M['red'])
    b = bmesh.new(); r_ball(b, Vector((1.16, -0.2, 1.83)), 0.12, 16, 10, sq=(1.0, 0.5, 0.75))
    s_obj(st, 'Helmet visor', b, M['visor'])
    b = bmesh.new()
    for i, (dy, ln) in enumerate(((-0.13, 0.62), (0.03, 0.5))):
        s_box(b, (0.085, ln / 2.0, 0.015), (-0.935 - i * 0.02, -0.05 + dy, 2.2 - ln / 2.0), U=Y, V=Z, Wn=X, r=0.04, bevel=0.0)
    s_box(b, (0.16, 0.07, 0.03), (-0.94, -0.05, 2.22), U=Y, V=Z, Wn=X, r=0.05, bevel=0.0)
    s_obj(st, 'Scarf', b, M['red'], sharp=30)
    b = bmesh.new()
    for i, (dy, ln) in enumerate(((-0.13, 0.62), (0.03, 0.5))):
        for k in range(3):
            z = 2.2 - ln + 0.07 + k * 0.1
            s_box(b, (0.087, 0.022, 0.017), (-0.935 - i * 0.02, -0.05 + dy, z), U=Y, V=Z, Wn=X, r=0.0, bevel=0.0, n=0)
    s_obj(st, 'Scarf stripes', b, M['yellow'], sharp=30)
    return sorted(S_GROUPS[st])


# ---- The builder's bench: a workbench with yarn, a blueprint and a little crane ----
def s_build_bench():
    M = s_mats(); st = 'bench'; s_reset(st)
    X, Y, Z = S_X, S_Y, S_Z
    rnd = random.Random(31)
    b = bmesh.new(); s_box(b, (1.15, 0.56, 0.07), (0.0, 0.0, 0.86), r=0.06, bevel=0.025)
    s_box(b, (1.02, 0.47, 0.025), (0.0, 0.0, 0.27), r=0.04, bevel=0.01)
    s_obj(st, 'Top', b, M['wood'], sharp=20)
    b = bmesh.new()
    for y in (-0.28, 0.0, 0.28):
        s_box(b, (1.12, 0.008, 0.003), (0.0, y, 0.931), r=0.0, bevel=0.0, n=0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            s_box(b, (0.07, 0.07, 0.395), (sx * 0.98, sy * 0.43, 0.395), r=0.025, bevel=0.01, seg=1, n=2)
    s_obj(st, 'Legs', b, M['woodDark'], sharp=20)
    # Yarn on the lower shelf, the island's crafting material.
    for nm, P, r in (('pink', (-0.62, -0.06, 0.445), 0.15), ('teal', (-0.25, 0.12, 0.425), 0.13), ('sun', (0.12, -0.12, 0.43), 0.135)):
        b = bmesh.new(); r_ball(b, Vector(P), r, 16, 10)
        s_obj(st, 'Yarn ' + nm, b, M['yarn_' + nm])
        b = bmesh.new()
        for i in range(3):
            ax = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()
            s_ring(b, P, ax, r * 0.985, 0.012, 24, 4)
        s_obj(st, 'Yarn %s wraps' % nm, b, M['yarn_' + nm + '2'])
    b = bmesh.new()
    pts = s_chaikin([Vector((-0.62, -0.2, 0.42)), Vector((-0.6, -0.42, 0.32)), Vector((-0.5, -0.5, 0.2)),
                     Vector((-0.42, -0.52, 0.06)), Vector((-0.3, -0.6, 0.012))], 2)
    f2_sweep(b, pts, [0.012] * len(pts), ring=6)
    s_obj(st, 'Yarn strand', b, M['yarn_pink2'])
    # A toolbox beside the yarn.
    b = bmesh.new(); s_box(b, (0.26, 0.15, 0.1), (0.64, 0.06, 0.395), r=0.04, bevel=0.015, n=3)
    s_obj(st, 'Toolbox', b, M['red'], sharp=20)
    b = bmesh.new()
    s_tube(b, [(0.5, 0.06, 0.49), (0.53, 0.06, 0.56), (0.75, 0.06, 0.56), (0.78, 0.06, 0.49)], 0.016, ring=6)
    s_box(b, (0.04, 0.012, 0.03), (0.64, -0.095, 0.43), U=X, V=Z, Wn=Y, r=0.01, bevel=0.0)
    s_obj(st, 'Toolbox handle', b, M['steel'])
    # The blueprint of a rocket, a rolled-up one behind it, and a mallet.
    a = 0.16; U = Vector((math.cos(a), math.sin(a), 0.0)); V = Vector((-math.sin(a), math.cos(a), 0.0))
    Cb = Vector((-0.2, -0.06, 0.935))
    b = bmesh.new(); c_prism(b, c_poly('rrect', w=0.44, h=0.31, r=0.015), 0.005, Cb, U, V, Z)
    s_obj(st, 'Blueprint', b, M['blue'], sharp=30)
    b = bmesh.new()
    for v in (-0.2, -0.1, 0.0, 0.1, 0.2):
        c_prism(b, s_rrect(0.41, 0.0035, 0.0, 0), 0.003, Cb + V * v + Z * 0.004, U, V, Z)
    for u in (-0.3, -0.15, 0.15, 0.3):
        c_prism(b, s_rrect(0.0035, 0.28, 0.0, 0), 0.003, Cb + U * u + Z * 0.004, U, V, Z)
    s_obj(st, 'Blueprint grid', b, M['blueLine'], smooth=False)
    rocket = [(0.0, 0.25), (0.05, 0.2), (0.075, 0.12), (0.08, -0.1), (0.15, -0.2), (0.15, -0.24), (0.075, -0.17),
              (0.045, -0.2), (-0.045, -0.2), (-0.075, -0.17), (-0.15, -0.24), (-0.15, -0.2), (-0.08, -0.1),
              (-0.075, 0.12), (-0.05, 0.2)]
    b = bmesh.new(); c_prism(b, [(p[1] * 1.0, p[0] * 1.0) for p in rocket], 0.004, Cb + Z * 0.006, U, V, Z)
    s_obj(st, 'Blueprint rocket', b, M['white'], smooth=False)
    b = bmesh.new(); c_prism(b, s_circle(0.035, 0.035, 12), 0.003, Cb + U * 0.06 + Z * 0.0095, U, V, Z)
    s_obj(st, 'Blueprint porthole', b, M['blue'], smooth=False)
    b = bmesh.new(); s_tube(b, [(-0.6, 0.36, 0.985), (0.1, 0.36, 0.985)], 0.05, ring=16)
    s_obj(st, 'Scroll', b, M['blue'])
    b = bmesh.new()
    for x in (-0.6, 0.1):
        c_prism(b, s_circle(0.05, 0.05, 14), 0.012, Vector((x, 0.36, 0.985)), Y, Z, X)
    s_obj(st, 'Scroll ends', b, M['white'])
    b = bmesh.new(); s_tube(b, [(0.28, -0.36, 0.958), (0.74, -0.2, 0.958)], 0.024, ring=10)
    s_obj(st, 'Mallet handle', b, M['woodDark'])
    d = Vector((0.74 - 0.28, -0.2 + 0.36, 0.0)).normalized(); n = Vector((-d.y, d.x, 0.0))
    b = bmesh.new()
    c_lathe(b, [(-0.14, 0.0), (-0.14, 0.05), (-0.13, 0.065), (0.13, 0.065), (0.14, 0.05), (0.14, 0.0)], 20,
            c_frame_m4(Vector((0.76, -0.19, 0.99)), n))
    s_obj(st, 'Mallet head', b, M['red'], sharp=40)
    # A model island on a stand, with its own tiny rocket.
    b = bmesh.new(); s_tube(b, [(0.62, 0.24, 0.93), (0.62, 0.24, 1.1)], 0.012, ring=6)
    c_lathe(b, [(0.93, 0.0), (0.93, 0.07), (0.945, 0.07), (0.945, 0.0)], 16, Matrix.Translation((0.62, 0.24, 0.0)))
    s_obj(st, 'Model stand', b, M['chrome'])
    b = bmesh.new(); c_lathe(b, [(1.18, 0.0), (1.18, 0.15), (1.165, 0.17), (1.15, 0.165)], 24, Matrix.Translation((0.62, 0.24, 0.0)))
    s_obj(st, 'Model grass', b, M['grass'])
    b = bmesh.new(); c_lathe(b, [(1.15, 0.165), (1.1, 0.13), (1.02, 0.06), (0.98, 0.0)], 12, Matrix.Translation((0.62, 0.24, 0.0)))
    s_obj(st, 'Model rock', b, M['rock'], smooth=False)
    b = bmesh.new(); c_lathe(b, [(1.18, 0.0), (1.18, 0.022), (1.26, 0.022), (1.3, 0.0)], 12, Matrix.Translation((0.66, 0.22, 0.0)))
    s_obj(st, 'Model rocket', b, M['red'])
    # The little crane with a crate on its hook.
    b = bmesh.new()
    s_box(b, (0.055, 0.055, 0.86), (-1.02, 0.43, 1.79), r=0.02, bevel=0.01, seg=1, n=2)
    s_box(b, (0.42, 0.05, 0.05), (-0.62, 0.43, 2.6), U=X, V=Z, Wn=Y, r=0.02, bevel=0.01, seg=1, n=2)
    s_obj(st, 'Crane', b, M['yellow'], sharp=20)
    b = bmesh.new()
    s_tube(b, [(-1.0, 0.43, 2.18), (-0.62, 0.43, 2.56)], 0.022, ring=6)
    s_tube(b, [(-0.24, 0.43, 2.52), (-0.24, 0.43, 1.74)], 0.008, ring=5)
    s_ring(b, (-0.24, 0.43, 1.7), (0.0, 1.0, 0.0), 0.04, 0.012, 16, 5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            s_tube(b, [(-0.24, 0.43, 1.67), (-0.24 + sx * 0.11, 0.43 + sy * 0.11, 1.555)], 0.006, ring=4)
    r_ball(b, Vector((-0.24, 0.43, 2.54)), 0.05, 12, 8)
    s_obj(st, 'Crane rigging', b, M['dark'])
    b = bmesh.new(); r_ball(b, Vector((-1.02, 0.43, 2.71)), 0.05, 12, 8)
    s_obj(st, 'Crane beacon', b, M['redlight'])
    b = bmesh.new(); s_box(b, (0.13, 0.13, 0.11), (-0.24, 0.43, 1.44), r=0.02, bevel=0.01, seg=1, n=2)
    s_obj(st, 'Crate', b, M['wood'], sharp=20)
    b = bmesh.new()
    for z in (1.37, 1.51):
        s_box(b, (0.135, 0.135, 0.014), (-0.24, 0.43, z), r=0.02, bevel=0.0, n=2)
    s_obj(st, 'Crate bands', b, M['woodDark'], sharp=20)
    return sorted(S_GROUPS[st])


# ---- Medals for the renders: the game places its own on the shelf ------------------
def s_build_medals():
    """Fifteen medals where the game puts them (x -1.3, 0, 1.3; on boards 0 to 4), a mix
    of gold, silver and bronze with a few still to win. Renders only; never exported."""
    name = 'FFH St Medals'
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name); c.use_fake_user = True
    for o in list(c.objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh):
            bpy.data.meshes.remove(d)
    X, Y, Z = S_X, S_Y, S_Z
    tiers = [3, 2, 3, 1, 3, 0, 2, 3, 1, 3, 3, 2, 0, 1, 3]
    cols = {1: '#D38A4A', 2: '#D9E1F2', 3: '#FFCC33'}
    mats = {t: c_glossy('FFH S Medal %d' % t, h, rough=0.22, metal=1.0, coat=0.0) for t, h in cols.items()}
    base = c_glossy('FFH S Medal base', '#3D3570', rough=0.4, coat=0.3)
    star = c_glossy('FFH S Medal star', '#FFFFFF', rough=0.3, emit='#FFF6D8', es=0.4)
    ghost = c_glossy('FFH S Medal ghost', '#FFFFFF', rough=0.3, coat=0.0)
    k = 0
    for row in range(5):
        for col in range(3):
            t = tiers[k]; k += 1
            C = Vector((-1.3 + col * 1.3, -0.1, 0.16 + (4 - row) * 0.66))
            s_ = 1.25
            if not t:
                b = bmesh.new(); c_prism(b, s_circle(0.2 * s_, 0.2 * s_, 24), 0.04 * s_, C + Z * 0.28 * s_, X, Z, Y)
                o = c_stage_obj('FFH S Medal %d' % k, b, [ghost], c)
                continue
            b = bmesh.new()
            s_box(b, (0.18 * s_, 0.1 * s_, 0.03 * s_), C + Z * 0.03 * s_, r=0.03, bevel=0.008, seg=1, n=2)
            s_tube(b, [C + Z * 0.05 * s_, C + Z * 0.2 * s_], 0.035 * s_, ring=8)
            c_stage_obj('FFH S Medal stand %d' % k, b, [base], c)
            b = bmesh.new(); c_prism(b, s_circle(0.2 * s_, 0.2 * s_, 32), 0.05 * s_, C + Z * 0.34 * s_, X, Z, Y, bevel=0.012, seg=2)
            o = c_stage_obj('FFH S Medal disc %d' % k, b, [mats[t]], c)
            b = bmesh.new()
            st5 = [(p[0] * 0.085 * s_, p[1] * 0.085 * s_) for p in c_poly('star', n=5, r2=0.5)]
            c_prism(b, st5, 0.012, C + Z * 0.34 * s_ - Y * 0.032 * s_, X, Z, Y)
            c_stage_obj('FFH S Medal star %d' % k, b, [star], c)
    return name


# ---- Showing them -------------------------------------------------------------------
def s_place(scene_coll, st, loc, look=None, yaw=None, tag=''):
    """An instance of a station's collection at loc, its front turned towards look."""
    nm = 'FFH S Show %s%s' % (S_NAMES[st], tag)
    e = bpy.data.objects.get(nm)
    if e is None:
        e = bpy.data.objects.new(nm, None); scene_coll.objects.link(e)
    e.instance_type = 'COLLECTION'; e.instance_collection = s_coll(st)
    e.location = (loc[0], loc[1], 0.0)
    if look is not None:
        dx, dy = look[0] - loc[0], look[1] - loc[1]
        yaw = math.atan2(dx, -dy)
    e.rotation_euler = (0.0, 0.0, yaw or 0.0)
    if st == 'shelf' and bpy.data.collections.get('FFH St Medals') is not None:
        m = bpy.data.objects.get(nm + ' medals')
        if m is None:
            m = bpy.data.objects.new(nm + ' medals', None); scene_coll.objects.link(m)
        m.instance_type = 'COLLECTION'; m.instance_collection = bpy.data.collections['FFH St Medals']
        m.location = e.location; m.rotation_euler = e.rotation_euler
    return e.name


def s_lineup():
    """The stations in a row on their own scene, under the pad scene's sky and lights."""
    sc, coll = s_scene()
    xs = {'garage': -6.2, 'shelf': -1.0, 'wardrobe': 2.6, 'bench': 5.6}
    for st, x in xs.items():
        s_place(coll, st, (x, 0.0), yaw=0.0)
    r_world(sc)
    r_light(coll, 'FFH S Key', 6500, (6.0, -9.5, 9.0), '#FFD6B0', 5.0, tgt=(0.0, 0.0, 1.6))
    r_light(coll, 'FFH S Fill', 1400, (-9.0, -6.0, 4.0), '#AFC4FF', 7.0, tgt=(0.0, 0.0, 1.6))
    r_light(coll, 'FFH S Rim P', 3600, (-7.0, 6.5, 6.0), '#FF5FB0', 4.0, tgt=(0.0, 0.0, 1.6))
    r_light(coll, 'FFH S Rim C', 3200, (7.0, 7.0, 5.0), '#4FD0FF', 4.0, tgt=(0.0, 0.0, 1.6))
    ground = c_glossy('FFH S Ground', '#7FD06A', rough=0.85, coat=0.0)
    b = bmesh.new(); c_lathe(b, [(0.0, 0.0), (0.0, 11.5), (-0.15, 12.0), (-0.5, 12.2)], 96, Matrix.Translation((0.0, 1.0, 0.0)))
    o = c_stage_obj('FFH S Ground', b, [ground], coll)
    cam = bpy.data.cameras.get('FFH S Line cam') or bpy.data.cameras.new('FFH S Line cam')
    cam.lens = 30.0; cam.clip_end = 400.0
    c = bpy.data.objects.get('FFH S Line cam')
    if c is None:
        c = bpy.data.objects.new('FFH S Line cam', cam); coll.objects.link(c)
    c.location = (0.2, -15.5, 4.2)
    c.rotation_euler = (Vector((0.0, 0.0, 1.5)) - Vector(c.location)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = c
    return sc.name


ST_ISLAND = {'garage': (-6.1, 1.0), 'shelf': (-3.3, 5.7), 'wardrobe': (3.3, 5.9), 'bench': (6.1, 1.9)}
ST_CLEAR = {'garage': 2.9, 'shelf': 2.5, 'wardrobe': 1.3, 'bench': 1.6}


def s_clear_ground():
    """Drop the pad scene's grass tufts and pebbles where the stations stand."""
    out = {}
    for nm in ('FFH R Env tufts', 'FFH R Env pebbles'):
        o = bpy.data.objects.get(nm)
        if o is None:
            continue
        bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
        seen = set(); kill = []
        for v in bm.verts:
            if v.index in seen:
                continue
            stack = [v]; comp = []
            while stack:
                x = stack.pop()
                if x.index in seen:
                    continue
                seen.add(x.index); comp.append(x)
                for e in x.link_edges:
                    w = e.other_vert(x)
                    if w.index not in seen:
                        stack.append(w)
            c = sum((x.co for x in comp), Vector()) / len(comp)
            for st, (px, py) in ST_ISLAND.items():
                if (c.x - px) ** 2 + (c.y - py) ** 2 < ST_CLEAR[st] ** 2:
                    kill.extend(comp); break
        bmesh.ops.delete(bm, geom=kill, context='VERTS')
        bm.to_mesh(o.data); bm.free(); o.data.update()
        out[nm] = len(kill)
    return out


def s_island(cam_loc=(1.2, -16.5, 7.4)):
    """Borrow the stations for the launch pad scene: around the pad, facing the camera."""
    sc, coll = r_scene()
    for st, xy in ST_ISLAND.items():
        s_place(coll, st, xy, look=(cam_loc[0], cam_loc[1]), tag=' island')
    s_clear_ground()
    return sc.name


def s_island_shot(fname, pct=100, samples=128, cam_loc=(1.2, -16.5, 7.4), tgt=(0.2, 2.2, 1.4), lens=29.0):
    sc, coll = r_scene()
    s_island(cam_loc)
    win = bpy.context.window
    old = win.scene
    try:
        win.scene = sc
        r_place_rocket(0.0, flame=False); r_show_smoke(False)
        r_cam('FFH S Cam', cam_loc, tgt, lens)
        return c_render(sc, fname, pct=pct, samples=samples, cam='FFH S Cam')
    finally:
        win.scene = old


def s_show_island(on):
    for st in ST_ISLAND:
        o = bpy.data.objects.get('FFH S Show %s island' % S_NAMES[st])
        if o is not None:
            o.hide_render = not on; o.hide_viewport = not on


# ---- Game export ---------------------------------------------------------------------
def s_export(st, samples=16, targets=None):
    """Bake the station's colours into vertex colours, class its materials like the
    cast's, join the parts of each game node and write fleecefall-<name>-game.glb with
    a root <Name>_Root and one child per node (<Name>_Body, <Name>_Door ...)."""
    targets = targets or {}
    Nm = S_NAMES[st]; name = st
    win = bpy.context.window
    old_scene = win.scene
    tmp = bpy.data.scenes.get('FFH GLB Bake') or bpy.data.scenes.new('FFH GLB Bake')
    tmp.render.engine = 'CYCLES'; tmp.cycles.device = 'GPU'; tmp.cycles.samples = samples
    tc = bpy.data.collections.get('FFH GLB work') or bpy.data.collections.new('FFH GLB work')
    if tc.name not in tmp.collection.children:
        tmp.collection.children.link(tc)
    for o in list(tc.objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh):
            bpy.data.meshes.remove(d)
    nodes = {}
    for key, (oname, node) in S_GROUPS[st].items():
        o = bpy.data.objects[oname]
        me = o.data.copy(); me.name = 'FFH GLB S ' + key
        no = bpy.data.objects.new(me.name, me); tc.objects.link(no)
        no.matrix_world = o.matrix_world.copy()
        nodes.setdefault(node, []).append(no)
    parts = [p for ps in nodes.values() for p in ps]
    info = {'name': name, 'nodes': {}}
    win.scene = tmp
    prefs = bpy.context.preferences.addons['cycles'].preferences
    old_dev = prefs.compute_device_type
    try:
        prefs.compute_device_type = 'OPTIX'
        saved = g_mat_override(parts)
        try:
            g_bake_colors(parts, samples)
        finally:
            g_mat_restore(saved)
        for o in parts:
            for i, m in enumerate(o.data.materials):
                o.data.materials[i] = g_class_mat(m)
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
