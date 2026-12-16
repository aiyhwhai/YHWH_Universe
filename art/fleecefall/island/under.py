# ---- part 25: the island underside. The rock every island floats on, in place of the game's
# noisy cone (fleecefall/src/models.js, islandModel): five strata that step inwards like a stack
# of plates, three hanging spires, boulders bedded in the walls, roots spilling over the rim,
# glowing crystal clusters the game sets into sockets as the home island grows, and little
# floating crumbs, two of them wearing grass caps like tiny islands.
# Units are normalised: the rim is a circle of radius 0.97 at z = 0 (under the game's dirt band)
# and the deepest tip is at z = -1.05, so the game scales the lot by the island's radius, as it
# did the cone. Rock, roots and caps carry only their shading in white-based vertex colours, so
# each island tints them with its own rock, dirt and grass colours; the crystals glow in the
# island's crystal colour.

import zlib

U_SCN = 'Fleecefall • Island underside'
U_COLL = 'FFH U Under'
U_SEG = 36
# The strata from the top: top z, top radius, bottom z, bottom radius, lightness.
U_STRATA = (
    (0.00, 0.97, -0.15, 0.90, 1.00),
    (-0.17, 0.82, -0.33, 0.72, 0.86),
    (-0.355, 0.63, -0.53, 0.50, 0.97),
    (-0.555, 0.42, -0.73, 0.28, 0.84),
    (-0.755, 0.21, -0.93, 0.09, 0.93),
)
U_TIP = -1.05
U_PH = [tuple(random.Random(900 + i).uniform(0.0, 2.0 * math.pi) for _ in range(4)) for i in range(len(U_STRATA))]
# Satellite spires: angle, distance out, top z (inside the body), tip z, top radius, outward bend.
U_SPIRES = ((0.55, 0.40, -0.32, -0.80, 0.21, 0.06), (2.65, 0.47, -0.30, -0.66, 0.17, 0.05),
            (4.45, 0.27, -0.50, -0.90, 0.16, 0.04))
# Boulders bedded in the walls: angle, stratum, size.
U_BOULDERS = ((1.4, 1, 0.075), (3.5, 1, 0.06), (5.6, 2, 0.065), (0.2, 2, 0.05), (3.0, 3, 0.05))
# Crystal sockets: eleven round the walls, in the order the home island fills them as it grows
# (alternating sides, so each stage shows), then the heart under the tip for the fully grown island.
U_SOCKETS = ((1, 0.55), (2, 0.5), (1, 0.45), (3, 0.5), (2, 0.6), (1, 0.6), (3, 0.4), (2, 0.4), (4, 0.45), (3, 0.6), (1, 0.4))
U_ROOTS = 16


def u_scene():
    sc = bpy.data.scenes.get(U_SCN) or bpy.data.scenes.new(U_SCN)
    coll = bpy.data.collections.get(U_COLL)
    if coll is None:
        coll = bpy.data.collections.new(U_COLL)
    coll.use_fake_user = True
    if coll.name not in [c.name for c in sc.collection.children]:
        sc.collection.children.link(coll)
    return sc, coll


def u_cls(key):
    """matte for rock, roots and caps; crystal for the glow (an emit class)."""
    if key != 'crystal':
        return k_cls(key)
    name = 'FFH U src crystal'
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = 0.2
    b.inputs['Emission Color'].default_value = col4('#8FE9FF')
    b.inputs['Emission Strength'].default_value = 0.8
    return g_class_mat(m)


def u_wob(i, th):
    """A stratum's outline: a few slow waves, so each ledge juts out somewhere else."""
    a, b, c, _ = U_PH[i]
    return 0.55 * math.sin(3 * th + a) + 0.3 * math.sin(5 * th + b) + 0.15 * math.sin(8 * th + c)


def u_tilt(i, th):
    """Strata below the first lean a little, like bedded rock."""
    return 0.0 if i == 0 else 0.022 * math.sin(th + U_PH[i][3])


def u_amp(i):
    return 0.03 + 0.03 * i


def u_ring(i, which, th):
    """(radius, z) of one of a stratum's four rings at angle th, before jitter."""
    zt, rt, zb, rb, _ = U_STRATA[i]
    w = 1.0 + u_amp(i) * u_wob(i, th)
    t = u_tilt(i, th)
    if which == 'top':
        return (0.97, 0.0) if i == 0 else (rt * w, zt + t)
    if which == 'lip':
        return rt * w * 1.012, zt - 0.03 + t
    if which == 'mid':
        return (rt + rb) * 0.5 * w, (zt + zb) * 0.5 + t
    return rb * w, zb + t


def u_wall(i, th, f):
    """A point on stratum i's wall at angle th, f from its lip (0) to its foot (1)."""
    if f <= 0.5:
        (r0, z0), (r1, z1), g = u_ring(i, 'lip', th), u_ring(i, 'mid', th), f * 2.0
    else:
        (r0, z0), (r1, z1), g = u_ring(i, 'mid', th), u_ring(i, 'bot', th), f * 2.0 - 1.0
    return r0 + (r1 - r0) * g, z0 + (z1 - z0) * g


def u_hash(*k):
    """A repeatable jitter in [-1, 1] for a key (Python's own hash changes between runs)."""
    return random.Random(zlib.crc32(repr(k).encode())).uniform(-1.0, 1.0)


def u_normal(vs):
    n = Vector((0.0, 0.0, 0.0))
    co = [v.co for v in vs]
    for a, b in zip(co, co[1:] + co[:1]):
        n.x += (a.y - b.y) * (a.z + b.z)
        n.y += (a.z - b.z) * (a.x + b.x)
        n.z += (a.x - b.x) * (a.y + b.y)
    return n.normalized() if n.length > 1e-12 else Vector((0.0, 0.0, 1.0))


def u_depth(z):
    """Shading by depth: full at the rim, a little under half at the deepest tip."""
    return 0.45 + 0.55 * max(0.0, min(1.0, (z - U_TIP) / -U_TIP)) ** 0.8


def u_rock_col(L, vs, edge=False, seed=0):
    n = u_normal(vs)
    zc = sum(v.co.z for v in vs) / len(vs)
    f = 0.74 if n.z < -0.6 else (1.08 if n.z > 0.3 else 1.0)
    if edge:
        f *= 1.16
    L = L * u_depth(zc) * f * (1.0 + 0.06 * u_hash(seed, round(zc, 4), round(vs[0].co.x, 4)))
    # A touch warmer at the rim and cooler in the depths.
    d = u_depth(zc)
    return (min(1.0, L * (0.97 + 0.03 * d)), min(1.0, L * (0.97 + 0.02 * d)), min(1.0, L * (1.0 - 0.02 * d)))


def u_shell(K, rings, colour_of, key='matte'):
    """Faces between rings ordered upwards; a ring of one vertex closes a pole."""
    for j, (a, b) in enumerate(zip(rings[:-1], rings[1:])):
        n = max(len(a), len(b))
        for k in range(n):
            if len(a) == 1:
                vs = (a[0], b[(k + 1) % n], b[k])
            elif len(b) == 1:
                vs = (a[k], a[(k + 1) % n], b[0])
            else:
                vs = (a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])
            K.face(vs, colour_of(j, list(vs)), key, smooth=False)


def u_body(K):
    """The strata, top ring exact (it meets the dirt band), the rest wobbled and jittered."""
    rings = []     # top to bottom first, reversed below
    meta = []      # (stratum, ring kind) per ring
    for i in range(len(U_STRATA)):
        for which in ('top', 'lip', 'mid', 'bot'):
            ring = []
            for k in range(U_SEG):
                th = 2.0 * math.pi * k / U_SEG
                r, z = u_ring(i, which, th)
                if not (i == 0 and which == 'top'):
                    r *= 1.0 + 0.028 * u_hash('r', i, which, k)
                    z += 0.009 * u_hash('z', i, which, k)
                ring.append(K.v(Vector((r * math.cos(th), r * math.sin(th), z))))
            rings.append(ring)
            meta.append((i, which))
    # The tip ends in a little dome, not a point (the style guide's "no spikes").
    last = len(U_STRATA) - 1
    for z, r in ((U_TIP + 0.06, 0.062), (U_TIP + 0.02, 0.034)):
        ring = []
        for k in range(U_SEG):
            th = 2.0 * math.pi * k / U_SEG
            rr = r * (1.0 + 0.06 * u_hash('t', z, k))
            ring.append(K.v(Vector((0.012 + rr * math.cos(th), -0.008 + rr * math.sin(th), z + 0.004 * u_hash('tz', z, k)))))
        rings.append(ring)
        meta.append((last, 'cap'))
    tip = K.v(Vector((0.012, -0.008, U_TIP)))
    rings.append([tip])
    meta.append((last, 'tip'))
    rings.reverse()
    meta.reverse()

    def colour(j, vs):
        # Band j runs from ring j (lower) to ring j + 1 (upper).
        i, which = meta[j + 1]
        lo_i, lo_which = meta[j]
        step = lo_i != i            # from one stratum's foot in to the next one's top
        L = U_STRATA[lo_i if step else i][4]
        return u_rock_col(L, vs, edge=(which == 'top' and not step), seed=j)
    u_shell(K, rings, colour)


def u_spire(K, th, d, zt, ztip, rt, bend, seed):
    rnd = random.Random(seed)
    seg = 10
    lerp = lambda t: zt + (ztip - zt) * t
    prof = [(zt, rt), (lerp(0.28), rt * 0.9), (lerp(0.28) - 0.02, rt * 0.72), (lerp(0.56), rt * 0.58),
            (lerp(0.56) - 0.02, rt * 0.42), (lerp(0.8), rt * 0.26), (lerp(0.91), rt * 0.2), (lerp(0.97), rt * 0.11)]
    ph = rnd.uniform(0, 2 * math.pi)
    rings = []
    for j, (z, r) in enumerate(prof):
        t = (zt - z) / (zt - ztip)
        cx = (d + bend * t * t) * math.cos(th)
        cy = (d + bend * t * t) * math.sin(th)
        ring = []
        for k in range(seg):
            a = 2.0 * math.pi * k / seg + j * 0.21
            rr = r * (1.0 + 0.08 * math.sin(3 * a + ph) + 0.04 * rnd.uniform(-1, 1))
            ring.append(K.v(Vector((cx + rr * math.cos(a), cy + rr * math.sin(a), z + 0.008 * rnd.uniform(-1, 1)))))
        rings.append(ring)
    c = d + bend                     # where the last rings are centred, so the end is a dome
    rings.append([K.v(Vector((c * math.cos(th), c * math.sin(th), ztip)))])
    rings.reverse()
    Ls = (0.9, 0.97, 0.86, 0.95, 0.88, 0.93)
    u_shell(K, rings, lambda j, vs: u_rock_col(Ls[min(len(Ls) - 1, (len(rings) - 2 - j) // 2)], vs, seed=seed + j))


def u_boulder(K, th, i, s, seed):
    rnd = random.Random(seed)
    r, z = u_wall(i, th, 0.5)
    cen = Vector(((r - s * 0.35) * math.cos(th), (r - s * 0.35) * math.sin(th), z))
    tmp = bmesh.new()
    bmesh.ops.create_icosphere(tmp, subdivisions=1, radius=1.0)
    rot = Matrix.Rotation(th, 3, 'Z')
    vm = {}
    for v in tmp.verts:
        k = 0.8 + 0.3 * rnd.random()
        q = Vector((v.co.x * s * k, v.co.y * s * 0.85 * k, v.co.z * s * 0.7 * k))
        vm[v] = K.v(cen + rot @ q)
    for f in tmp.faces:
        vs = [vm[v] for v in f.verts]
        K.face(vs, u_rock_col(U_STRATA[i][4] * 1.04, vs, seed=seed), 'matte', smooth=False)
    tmp.free()


def u_rock():
    K = KMesh()
    u_body(K)
    for n, sp in enumerate(U_SPIRES):
        u_spire(K, *sp, seed=500 + n)
    for n, (th, i, s) in enumerate(U_BOULDERS):
        u_boulder(K, th, i, s, 600 + n)
    return K


def u_smooth_path(pts, per=3):
    """A Catmull-Rom path through pts, per points between each pair."""
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(per):
            t = s / per
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(pts[-1])
    return out


U_ROOT_B = (0.6, 0.58, 0.58)
U_ROOT_T = (0.86, 0.82, 0.8)


def u_roots():
    """Roots creep over the rim, down the first stratum's wall, then hang free and curl."""
    K = KMesh()
    rnd = random.Random(700)
    for j in range(U_ROOTS):
        th = 2.0 * math.pi * (j + rnd.uniform(-0.3, 0.3)) / U_ROOTS
        cs, sn = math.cos(th), math.sin(th)
        out = Vector((cs, sn, 0.0))
        side = Vector((-sn, cs, 0.0))
        pts = [Vector((0.95 * cs, 0.95 * sn, 0.012))]
        for f in (0.0, 0.35, 0.7, 1.0):
            r, z = u_wall(0, th, f)
            if f == 0.0:
                r, z = 0.985, -0.012
            pts.append(Vector((0.0, 0.0, z)) + out * (r + 0.02))
        L = rnd.uniform(0.1, 0.3) * (1.4 if j % 4 == 1 else 1.0)
        ph = rnd.uniform(0, 2 * math.pi)
        last = pts[-1]
        free = []
        for t in (0.25, 0.5, 0.75, 1.0):
            p = last + Vector((0.0, 0.0, -L * t)) + out * (0.012 * t) + side * (0.02 * math.sin(t * 4.5 + ph) * t)
            free.append(p)
        free[-1] = free[-1] - out * 0.018 + side * 0.01     # a curl at the end
        path = u_smooth_path(pts, per=1)[:-1] + u_smooth_path([pts[-1]] + free, per=2)
        k_tube(K, path, 0.0085 * rnd.uniform(0.8, 1.2), 0.0016, U_ROOT_B, U_ROOT_T, sides=8)
        if j % 3 == 0:
            b0 = free[0]
            br = [b0, b0 + side * 0.02 + Vector((0, 0, -0.03)), b0 + side * 0.035 + out * 0.01 + Vector((0, 0, -0.07)),
                  b0 + side * 0.04 + Vector((0, 0, -0.1))]
            k_tube(K, u_smooth_path(br, per=2), 0.0045, 0.0012, U_ROOT_B, U_ROOT_T, sides=8)
    return K


def u_crystal():
    """A cluster of five hexagonal crystals standing on z = 0, the tallest 0.12."""
    K = KMesh()
    spec = ((0.0, 0.0, 0.12, 0.017), (0.3, 0.42, 0.085, 0.0125), (2.2, 0.5, 0.068, 0.011),
            (4.1, 0.38, 0.09, 0.013), (5.25, 0.68, 0.055, 0.0095))
    for n, (az, tilt, L, r) in enumerate(spec):
        d = Vector((math.sin(tilt) * math.cos(az), math.sin(tilt) * math.sin(az), math.cos(tilt)))
        base = Vector((math.cos(az), math.sin(az), 0.0)) * (0.0 if n == 0 else 0.011) + Vector((0, 0, -0.022))
        u = d.orthogonal().normalized()
        w = d.cross(u)
        rings = []
        for z, rr in ((0.0, r * 0.92), (L * 0.78, r), (L * 0.95, r * 0.27), (L, 0.0)):
            if rr == 0.0:
                rings.append([K.v(base + d * z)])
                continue
            ring = []
            for k in range(6):
                a = 2.0 * math.pi * k / 6 + n * 0.4
                ring.append(K.v(base + d * z + (u * math.cos(a) + w * math.sin(a)) * rr))
            rings.append(ring)
        # Darker at the root, bright at the tip; each facet a little different, so they read.
        u_shell(K, rings, lambda j, vs: tuple([(0.38, 0.95, 1.0)[j] * (1.0 + 0.12 * u_hash('c', n, j, round(vs[0].co.x, 4)))] * 3), key='crystal')
    return K


U_CAP_B = (0.62, 0.66, 0.6)
U_CAP_T = (1.0, 1.0, 0.92)


def u_crumb(seed, prof, s, cap):
    """A little floating rock, rings (z, r) upwards in units of s; cap: a grassy top of its own."""
    rnd = random.Random(seed)
    K = KMesh()
    seg = 9
    rings = []
    for j, (z, r) in enumerate(prof):
        if r <= 0.0:
            rings.append([K.v(Vector((0.0, 0.0, z * s)))])
            continue
        ring = []
        for k in range(seg):
            a = 2.0 * math.pi * k / seg + j * 0.3
            rr = r * s * (1.0 + 0.1 * rnd.uniform(-1, 1))
            ring.append(K.v(Vector((rr * math.cos(a), rr * math.sin(a), (z + 0.03 * rnd.uniform(-1, 1)) * s))))
        rings.append(ring)
    Ls = [0.62 + 0.38 * (j / max(1, len(rings) - 2)) for j in range(len(rings))]
    u_shell(K, rings, lambda j, vs: u_rock_col(Ls[j], vs, seed=seed + j))
    C = None
    if cap:
        C = KMesh()
        top = max(z for z, r in prof)
        crings = []
        for j, (z, r) in enumerate(((top - 0.03, 1.08), (top + 0.07, 0.98), (top + 0.19, 0.66), (top + 0.27, 0.0))):
            if r == 0.0:
                crings.append([C.v(Vector((0.0, 0.0, z * s)))])
                continue
            ring = []
            for k in range(seg):
                a = 2.0 * math.pi * k / seg
                rr = r * s * (1.0 + 0.05 * rnd.uniform(-1, 1))
                ring.append(C.v(Vector((rr * math.cos(a), rr * math.sin(a), z * s))))
            crings.append(ring)
        cols = (U_CAP_B, k_mix(U_CAP_B, U_CAP_T, 0.6)[:3], U_CAP_T)
        u_shell(C, crings, lambda j, vs: cols[min(j, 2)])
    return K, C


U_CRUMBS = (
    (801, ((-0.95, 0.0), (-0.9, 0.1), (-0.7, 0.24), (-0.43, 0.45), (-0.4, 0.6), (-0.13, 0.78), (-0.1, 0.97), (0.0, 1.0), (0.01, 0.0)), 0.045, True),
    (802, ((-0.62, 0.0), (-0.58, 0.12), (-0.5, 0.3), (-0.3, 0.66), (-0.12, 0.9), (0.0, 1.0), (0.012, 0.0)), 0.04, True),
    (803, ((-0.9, 0.0), (-0.85, 0.11), (-0.55, 0.32), (-0.2, 0.7), (0.0, 0.85), (0.1, 0.6), (0.25, 0.0)), 0.035, False),
)


def u_sockets():
    """(location, direction) for each crystal socket: eleven on the walls, then the heart."""
    out = []
    for s, (i, f) in enumerate(U_SOCKETS):
        th = 0.6 + s * 2.39996
        r, z = u_wall(i, th, f)
        a = math.radians(40.0)
        d = Vector((math.cos(th) * math.cos(a), math.sin(th) * math.cos(a), -math.sin(a)))
        out.append((Vector((math.cos(th) * (r - 0.012), math.sin(th) * (r - 0.012), z)), d))
    out.append((Vector((0.012, -0.008, U_TIP + 0.045)), Vector((0.0, 0.0, -1.0))))
    return out


def u_make(coll, name, K):
    o = bpy.data.objects.get(name)
    if o is not None:
        old = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if old is not None and old.users == 0:
            bpy.data.meshes.remove(old)
    me = bpy.data.meshes.new(name)
    K.bm.normal_update()
    K.bm.to_mesh(me)
    K.bm.free()
    for key in K.slots:
        me.materials.append(u_cls(key))
    o = bpy.data.objects.new(name, me)
    coll.objects.link(o)
    return o


def u_build():
    """Make the underside's pieces and sockets in the underside collection."""
    sc, coll = u_scene()
    info = {}
    made = {'Rock': u_rock(), 'Roots': u_roots(), 'Crystal': u_crystal()}
    for n, (seed, prof, s, cap) in enumerate(U_CRUMBS):
        K, C = u_crumb(seed, prof, s, cap)
        made['Crumb_%d' % n] = K
        if C is not None:
            made['Crumb_%d_Cap' % n] = C
    for node, K in made.items():
        o = u_make(coll, 'FFH U ' + node, K)
        info[node] = sum(len(p.vertices) - 2 for p in o.data.polygons)
    for n in range(len(U_CRUMBS)):
        cap = bpy.data.objects.get('FFH U Crumb_%d_Cap' % n)
        if cap is not None:
            cap.parent = bpy.data.objects['FFH U Crumb_%d' % n]
    for s, (p, d) in enumerate(u_sockets()):
        name = 'FFH U Socket_%d' % s
        e = bpy.data.objects.get(name)
        if e is None:
            e = bpy.data.objects.new(name, None)
            coll.objects.link(e)
        e.empty_display_type = 'SINGLE_ARROW'
        e.empty_display_size = 0.06
        e.matrix_world = Matrix.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    info['total'] = sum(v for k, v in info.items())
    return info


U_NODES = ('Rock', 'Roots', 'Crystal', 'Crumb_0', 'Crumb_1', 'Crumb_2')


def u_export(fname='fleecefall-island-under-game.glb'):
    """Write the underside: Under_Root with the rock, the roots, a crystal cluster and three
    crumbs (two with a grass cap as a child), all in normalised units, and the sockets as empties."""
    sc, coll = u_scene()
    win = bpy.context.window
    old_scene = win.scene
    tmp = bpy.data.scenes.get('FFH GLB Bake') or bpy.data.scenes.new('FFH GLB Bake')
    tc = bpy.data.collections.get('FFH GLB work') or bpy.data.collections.new('FFH GLB work')
    if tc.name not in tmp.collection.children:
        tmp.collection.children.link(tc)
    for o in list(tc.objects):
        d = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh):
            bpy.data.meshes.remove(d)
    info = {'nodes': {}}
    try:
        win.scene = tmp
        rootE = bpy.data.objects.new('Under_Root', None)
        tc.objects.link(rootE)
        made = [rootE]

        def copy(src_name, name, parent):
            src = bpy.data.objects[src_name]
            me = src.data.copy()
            me.name = name
            o = bpy.data.objects.new(name, me)
            tc.objects.link(o)
            o.parent = parent
            made.append(o)
            info['nodes'][name] = sum(len(p.vertices) - 2 for p in me.polygons)
            return o
        for node in U_NODES:
            o = copy('FFH U ' + node, 'Under_' + node, rootE)
            if bpy.data.objects.get('FFH U ' + node + '_Cap') is not None:
                copy('FFH U ' + node + '_Cap', 'Under_' + node + '_Cap', o)
        s = 0
        while bpy.data.objects.get('FFH U Socket_%d' % s) is not None:
            e = bpy.data.objects.new('Under_Socket_%d' % s, None)
            tc.objects.link(e)
            e.parent = rootE
            e.matrix_basis = bpy.data.objects['FFH U Socket_%d' % s].matrix_world.copy()
            made.append(e)
            s += 1
        info['sockets'] = s
        os.makedirs(GLB_DIR, exist_ok=True)
        fp = os.path.join(GLB_DIR, fname)
        bpy.ops.object.select_all(action='DESELECT')
        for o in made:
            o.select_set(True)
        bpy.context.view_layer.objects.active = rootE
        kw = dict(filepath=fp, export_format='GLB', use_selection=True, use_active_scene=True, export_apply=True, export_yup=True,
                  export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False,
                  export_animations=False)
        try:
            bpy.ops.export_scene.gltf(export_vertex_color='MATERIAL', **kw)
        except TypeError:
            bpy.ops.export_scene.gltf(**kw)
        info['file'] = os.path.basename(fp)
        info['kb'] = round(os.path.getsize(fp) / 1024.0, 1)
    finally:
        win.scene = old_scene
    return info


# ---- Preview: an island at the game's size, lit like the game, seen from the side and below.

def u_tinted(m, hexs, glow=False):
    """A copy of a class material that multiplies its vertex colours by hexs, as the game tints."""
    name = 'FFH U prev %s %s' % (m.name, hexs)
    t = bpy.data.materials.get(name)
    if t is None:
        t = m.copy()
        t.name = name
        nt = t.node_tree
        vc = next(n for n in nt.nodes if n.type == 'VERTEX_COLOR')
        pb = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        vm = nt.nodes.new('ShaderNodeVectorMath')
        vm.operation = 'MULTIPLY'
        vm.inputs[1].default_value = k_lin(hexs)
        nt.links.new(vc.outputs['Color'], vm.inputs[0])
        nt.links.new(vm.outputs[0], pb.inputs['Base Color'])
        if glow:
            pb.inputs['Emission Color'].default_value = col4(hexs)
    return t


def u_flat(name, hexs, rough=0.9):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    pb = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    pb.inputs['Base Color'].default_value = col4(hexs)
    pb.inputs['Roughness'].default_value = rough
    return m


def u_light(sc, coll, name, colour, strength, pos3, angle):
    o = bpy.data.objects.get('FFH U ' + name)
    if o is None:
        o = bpy.data.objects.new('FFH U ' + name, bpy.data.lights.new('FFH U ' + name, 'SUN'))
        coll.objects.link(o)
    o.data.color = k_lin(colour)
    o.data.energy = strength
    o.data.angle = math.radians(angle)
    x, y, z = pos3
    o.rotation_euler = Vector((x, -z, y)).normalized().to_track_quat('Z', 'Y').to_euler()
    return o


def u_body_r(z):
    """About how far out the rock reaches at depth z (normalised), for placing crumbs clear of it."""
    return 0.97 * (1.0 - (min(1.05, -z) / 1.05) ** 1.25)


def u_preview(fname='fleecefall-island-under-v1.png', R=13.0, stage=9, samples=96, res=(1600, 900),
              cam=(2.62, -2.46, -0.46), tgt=(0.0, 0.0, -0.48), lens=38.0, grass='#8FDC7A', rock='#7A64A8',
              dirt='#A8735A', crystal='#8FE9FF', seed=11):
    """The underside under a plain island top of radius R, with the crystals of a growth stage."""
    sc, coll = u_scene()
    r = sc.render
    r.engine = 'CYCLES'
    r.resolution_x, r.resolution_y, r.resolution_percentage = res[0], res[1], 100
    r.film_transparent = False
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    for vt in ('ACES 1.3', 'ACES 2.0', 'Khronos PBR Neutral', 'AgX'):
        try:
            sc.view_settings.view_transform = vt
            break
        except TypeError:
            continue
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0.07
    sb_world(sc)
    pv = bpy.data.collections.get('FFH U Preview')
    if pv is None:
        pv = bpy.data.collections.new('FFH U Preview')
    if pv.name not in [c.name for c in sc.collection.children]:
        sc.collection.children.link(pv)
    for o in list(pv.objects):
        d = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh):
            bpy.data.meshes.remove(d)
    # Hide the pieces themselves; the preview shows copies.
    coll.hide_render = True
    coll.hide_viewport = False
    u_light(sc, pv, 'Sun', '#FFF1DC', 2.1, (18, 30, 14), 3.0)
    u_light(sc, pv, 'Rim', '#FF9AD8', 1.0, (-20, 12, -26), 6.0)
    # The island's top and dirt band, as the game makes them (groundTop and the band).
    K = KMesh()
    inner = R - 0.6
    prof = [(0.0, 0.0)] + [(inner * i / 8, 0.0) for i in range(1, 9)]
    prof += [(inner + math.sin(a) * 0.6, -0.6 + math.cos(a) * 0.6) for a in [(i / 8) * (math.pi / 2) for i in range(1, 9)]]
    prof += [(R, -1.15), (R * 0.97, -2.25)]
    rings = []
    for (rr, z) in reversed(prof):
        if rr < 1e-6:
            rings.append([K.v(Vector((0, 0, z)))])
        else:
            rings.append([K.v(Vector((rr * math.cos(2 * math.pi * k / 96), rr * math.sin(2 * math.pi * k / 96), z))) for k in range(96)])
    n_band = 1
    def col(j, vs):
        return (1.0, 1.0, 1.0)
    u_shell(K, rings, col)
    me = bpy.data.meshes.new('FFH U Prev top')
    K.bm.to_mesh(me)
    K.bm.free()
    for p in me.polygons:
        p.use_smooth = True
        zc = sum(me.vertices[v].co.z for v in p.vertices) / len(p.vertices)
        p.material_index = 1 if zc < -1.15 else 0
    me.materials.append(u_flat('FFH U prev grass', grass, 0.92))
    me.materials.append(u_flat('FFH U prev dirt', dirt, 1.0))
    top = bpy.data.objects.new('FFH U Prev top', me)
    pv.objects.link(top)
    base = Matrix.Translation((0.0, 0.0, -2.25)) @ Matrix.Scale(R, 4)

    def put(src, name, M, tint, glow=False):
        s = bpy.data.objects['FFH U ' + src]
        o = bpy.data.objects.new('FFH U Prev ' + name, s.data)
        pv.objects.link(o)
        o.matrix_world = M
        for i, slot in enumerate(o.material_slots):
            slot.link = 'OBJECT'
            slot.material = u_tinted(s.data.materials[i], tint, glow)
        return o
    put('Rock', 'rock', base, rock)
    put('Roots', 'roots', base, dirt)
    socks = u_sockets()
    grow = 0.85 + 0.05 * stage
    for s in range(min(stage, len(socks) - 1)):
        p, d = socks[s]
        put('Crystal', 'crystal %d' % s, base @ Matrix.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Scale(grow, 4), crystal, True)
    if stage >= 9:
        p, d = socks[-1]
        put('Crystal', 'heart', base @ Matrix.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Scale(2.4, 4), crystal, True)
    rnd = random.Random(seed)
    for i in range(6 + stage):
        y = -(0.15 + rnd.random() * 0.55)
        a = rnd.random() * 2 * math.pi
        dd = u_body_r(y) + 0.14 + rnd.random() * 0.3
        sz = 0.8 + rnd.random() * 0.6
        M = base @ Matrix.Translation((math.cos(a) * dd, math.sin(a) * dd, y)) @ Matrix.Rotation(rnd.random() * 6.28, 4, 'Z') @ Matrix.Scale(sz, 4)
        kind = i % 3
        put('Crumb_%d' % kind, 'crumb %d' % i, M, rock)
        if bpy.data.objects.get('FFH U Crumb_%d_Cap' % kind) is not None:
            put('Crumb_%d_Cap' % kind, 'cap %d' % i, M, grass)
    c = bpy.data.objects.get('FFH U Cam')
    if c is None:
        c = bpy.data.objects.new('FFH U Cam', bpy.data.cameras.new('FFH U Cam'))
        pv.objects.link(c)
    elif c.name not in pv.objects:
        pv.objects.link(c)
    loc = Vector(cam) * R
    t = Vector(tgt) * R
    c.location = loc
    c.rotation_mode = 'QUATERNION'
    c.rotation_quaternion = (t - loc).to_track_quat('-Z', 'Y')
    c.data.lens = lens
    c.data.clip_end = 2000.0
    sc.camera = c
    return u_render(sc, os.path.join(OUT, 'island', fname), samples)


def u_render(sc, path, samples=96):
    """Render on the GPU if there is one, then put the device setting back."""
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
