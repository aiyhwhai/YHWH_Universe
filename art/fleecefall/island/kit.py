# ---- part 24: the island kit. Grass clumps, flowers, moonbells, mushrooms and stones that the
# game scatters over every island's ground (fleecefall/src/models.js, "Island kit"). Grass and
# stones carry only their shading in their vertex colours (white based), so each island tints
# them with its own grass and stone colours; the flowers and mushrooms keep their own colours.
# Units are game units (the pilots stand about 1.4 tall), each piece stands on z = 0.

K_SCN = 'Fleecefall • Island kit'
K_COLL = 'FFH K Kit'
K_NODES = ('Clump_0', 'Clump_1', 'Clump_2', 'Daisy', 'Blossom', 'Moonbell', 'Shroom', 'Stone_0', 'Stone_1', 'Stone_2')


def k_scene():
    sc = bpy.data.scenes.get(K_SCN) or bpy.data.scenes.new(K_SCN)
    coll = bpy.data.collections.get(K_COLL)
    if coll is None:
        coll = bpy.data.collections.new(K_COLL)
    coll.use_fake_user = True
    if coll.name not in [c.name for c in sc.collection.children]:
        sc.collection.children.link(coll)
    return sc, coll


def k_mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3)) + (1.0,)


def k_lin(h):
    return tuple(col4(h)[:3])


class KMesh:
    """A bmesh with a corner colour layer 'Col' and one material slot per class key."""
    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new('Col')
        self.slots = []

    def v(self, co):
        return self.bm.verts.new(co)

    def face(self, verts, cols, key='matte', smooth=True):
        if key not in self.slots:
            self.slots.append(key)
        f = self.bm.faces.new(verts)
        f.material_index = self.slots.index(key)
        f.smooth = smooth
        for l in f.loops:
            c = cols[l.vert] if isinstance(cols, dict) else cols
            l[self.col] = c if len(c) == 4 else tuple(c) + (1.0,)
        return f


def k_cls(key):
    """The game's material classes; emissive ones get their glow colour here."""
    spec = {'matte': (0.7, None, 0.0), 'satin': (0.4, None, 0.0),
            'moon': (0.3, '#7FDBFF', 0.85), 'glow': (0.3, '#FFF1C9', 0.7)}[key]
    name = 'FFH K src ' + key
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = spec[0]
    if spec[1]:
        b.inputs['Emission Color'].default_value = col4(spec[1])
        b.inputs['Emission Strength'].default_value = spec[2]
    else:
        b.inputs['Emission Strength'].default_value = 0.0
    return g_class_mat(m)


def k_blade(K, base, ang, h, w, bend, cb, ct, key='matte'):
    """One grass blade: a folded, tapering strip that leans out along ang and curls."""
    d = Vector((math.cos(ang), math.sin(ang), 0.0))
    s = Vector((-d.y, d.x, 0.0))
    rows = 4
    L, C, R = [], [], []
    col = {}
    for i in range(rows):
        t = i / rows
        p = base + d * (bend * t * t) + Vector((0.0, 0.0, h * (t - 0.08 * t * t)))
        ww = w * (1.0 - t) ** 0.8
        c = k_mix(cb, ct, t ** 0.75)
        for lst, q in ((L, p - s * ww), (C, p - d * (0.45 * ww) + Vector((0, 0, 0.0))), (R, p + s * ww)):
            vv = K.v(q)
            lst.append(vv)
            col[vv] = c
    tip = K.v(base + d * bend * 1.05 + Vector((0.0, 0.0, h * 0.9)))
    col[tip] = k_mix(cb, ct, 1.0)
    for i in range(rows - 1):
        K.face((L[i], C[i], C[i + 1], L[i + 1]), col, key)
        K.face((C[i], R[i], R[i + 1], C[i + 1]), col, key)
    K.face((L[-1], C[-1], tip), col, key)
    K.face((C[-1], R[-1], tip), col, key)


# Grass is white based: dark, cool roots up to warm, sunlit tips. The island's colour multiplies it.
K_GRASS_ROOT = (0.20, 0.25, 0.30)
K_GRASS_TIP = (1.0, 1.0, 0.80)


def k_clump(seed, n, H, spread, bend, wid):
    rnd = random.Random(seed)
    K = KMesh()
    for i in range(n):
        a = 2.0 * math.pi * i / n + rnd.uniform(-0.35, 0.35)
        r = spread * (0.25 + 0.75 * rnd.random())
        base = Vector((math.cos(a) * r, math.sin(a) * r, -0.03))
        k_blade(K, base, a + rnd.uniform(-0.45, 0.45), H * rnd.uniform(0.6, 1.0), wid * rnd.uniform(0.8, 1.25),
                bend * rnd.uniform(0.55, 1.3), K_GRASS_ROOT, K_GRASS_TIP)
    # Two near-upright blades in the middle so the clump has a crown.
    for j in range(2):
        a = rnd.uniform(0, 2 * math.pi)
        k_blade(K, Vector((0.0, 0.0, -0.03)), a, H * rnd.uniform(0.9, 1.08), wid * 0.9, bend * 0.25, K_GRASS_ROOT, K_GRASS_TIP)
    return K


def k_tube(K, pts, r0, r1, cb, ct, sides=4, key='matte', ref=Vector((1.0, 0.0, 0.0))):
    """A tapering tube through pts (stems, mushroom stalks)."""
    rings = []
    col = {}
    n = len(pts)
    for i, p in enumerate(pts):
        t = i / (n - 1)
        tan = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        u = (ref - tan * tan.dot(ref)).normalized()
        w = tan.cross(u)
        r = r0 + (r1 - r0) * t
        ring = []
        for k in range(sides):
            a = 2.0 * math.pi * k / sides
            q = K.v(p + (u * math.cos(a) + w * math.sin(a)) * r)
            col[q] = k_mix(cb, ct, t)
            ring.append(q)
        rings.append(ring)
    for a, b in zip(rings[:-1], rings[1:]):
        for k in range(sides):
            K.face((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]), col, key)
    return rings


def k_lathe(K, prof, seg, M4, cols, key='matte', smooth=True):
    """Rings of (z, r) ordered upwards, so faces point out; r = 0 closes a pole."""
    rings = []
    col = {}
    for j, (z, r) in enumerate(prof):
        c = cols[j]
        if r < 1e-6:
            vv = K.v(M4 @ Vector((0.0, 0.0, z)))
            col[vv] = c
            rings.append([vv])
        else:
            ring = []
            for k in range(seg):
                a = 2.0 * math.pi * k / seg
                vv = K.v(M4 @ Vector((r * math.cos(a), r * math.sin(a), z)))
                col[vv] = c
                ring.append(vv)
            rings.append(ring)
    for a, b in zip(rings[:-1], rings[1:]):
        if len(a) == 1 and len(b) > 1:
            for k in range(seg):
                K.face((a[0], b[(k + 1) % seg], b[k]), col, key, smooth)
        elif len(b) == 1 and len(a) > 1:
            for k in range(seg):
                K.face((a[k], a[(k + 1) % seg], b[0]), col, key, smooth)
        elif len(a) > 1 and len(b) > 1:
            for k in range(seg):
                K.face((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]), col, key, smooth)


K_STEM_B = (0.035, 0.13, 0.035)
K_STEM_T = (0.13, 0.42, 0.09)


def k_leaves(K, rnd, n=2, h=0.13, w=0.035):
    for i in range(n):
        a = rnd.uniform(0, 2 * math.pi)
        k_blade(K, Vector((0.0, 0.0, -0.02)), a, h * rnd.uniform(0.8, 1.15), w, 0.08, K_STEM_B, K_STEM_T)


def k_daisy(seed=31):
    rnd = random.Random(seed)
    K = KMesh()
    H = 0.34
    pts = [Vector((0.0, 0.0, -0.03)), Vector((0.012, 0.0, 0.11)), Vector((0.03, 0.0, 0.23)), Vector((0.05, 0.0, H))]
    k_tube(K, pts, 0.009, 0.007, K_STEM_B, K_STEM_T)
    k_leaves(K, rnd, 3)
    M = Matrix.Translation(pts[-1]) @ Matrix.Rotation(0.5, 4, 'Y')
    yel = k_lin('#FFB21E')
    deep = k_lin('#E07A00')
    k_lathe(K, [(-0.008, 0.044), (0.014, 0.04), (0.028, 0.024), (0.033, 0.0)], 10, M, [deep, yel, yel, k_lin('#FFD45A')], 'satin')
    white_in = k_lin('#FFF4DD')
    white_out = k_lin('#FFFFFF')
    n = 16
    for i in range(n):
        a = 2.0 * math.pi * i / n + rnd.uniform(-0.04, 0.04)
        d = Vector((math.cos(a), math.sin(a), 0.0))
        s = Vector((-d.y, d.x, 0.0))
        L = 0.118 + rnd.uniform(-0.008, 0.01)
        cup = 0.02
        # A rounded petal: heart, two shoulders, two cheeks and a blunt tip.
        p_in = K.v(M @ (d * 0.03 + Vector((0, 0, 0.004))))
        p_l = K.v(M @ (d * (L * 0.45) + s * 0.019 + Vector((0, 0, cup * 0.5))))
        p_r = K.v(M @ (d * (L * 0.45) - s * 0.019 + Vector((0, 0, cup * 0.5))))
        q_l = K.v(M @ (d * (L * 0.85) + s * 0.016 + Vector((0, 0, cup * 0.9))))
        q_r = K.v(M @ (d * (L * 0.85) - s * 0.016 + Vector((0, 0, cup * 0.9))))
        p_t = K.v(M @ (d * L + Vector((0, 0, cup))))
        col = {p_in: white_in, p_l: white_out, p_r: white_out, q_l: white_out, q_r: white_out, p_t: white_out}
        K.face((p_in, p_r, p_l), col, 'satin')
        K.face((p_l, p_r, q_r, q_l), col, 'satin')
        K.face((q_l, q_r, p_t), col, 'satin')
    return K


def k_blossom(seed=47):
    rnd = random.Random(seed)
    K = KMesh()
    H = 0.3
    pts = [Vector((0.0, 0.0, -0.03)), Vector((-0.01, 0.0, 0.1)), Vector((-0.012, 0.0, 0.2)), Vector((0.0, -0.02, H))]
    k_tube(K, pts, 0.009, 0.007, K_STEM_B, K_STEM_T)
    k_leaves(K, rnd, 2, h=0.12, w=0.04)
    M = Matrix.Translation(pts[-1]) @ Matrix.Rotation(0.45, 4, 'X')
    base_c = k_lin('#D81B7A')
    mid_c = k_lin('#FF6FB5')
    edge_c = k_lin('#FFD3EC')
    n = 5
    for i in range(n):
        a0 = 2.0 * math.pi * i / n
        cen = K.v(M @ Vector((0.0, 0.0, 0.004)))
        arc = []
        for k in range(6):
            t = k / 5.0
            a = a0 + (t - 0.5) * (2.0 * math.pi / n) * 0.98
            # A rounded petal: narrow at the heart, widest two thirds out.
            rr = 0.04 + 0.075 * math.sin(math.pi * (0.15 + 0.7 * t)) ** 0.6
            arc.append(K.v(M @ Vector((math.cos(a) * rr, math.sin(a) * rr, 0.034 + 0.012 * math.sin(math.pi * t)))))
        heart = M @ Vector((0.0, 0.0, 0.004))
        mid = [K.v(heart.lerp(q.co, 0.45) + Vector((0.0, 0.0, 0.004))) for q in arc]
        col = {cen: base_c}
        for q in arc:
            col[q] = edge_c
        for q in mid:
            col[q] = mid_c
        for k in range(5):
            K.face((cen, mid[k], mid[k + 1]), col, 'satin')
            K.face((mid[k], arc[k], arc[k + 1], mid[k + 1]), col, 'satin')
    yel = k_lin('#FFE066')
    k_lathe(K, [(0.0, 0.024), (0.016, 0.018), (0.024, 0.0)], 8, M, [k_lin('#FFB300'), yel, yel], 'satin')
    return K


def k_moonbell(seed=59):
    """An arching stem with three glowing bells: the island's night light."""
    rnd = random.Random(seed)
    K = KMesh()
    pts = [Vector((0.0, 0.0, -0.03)), Vector((0.0, 0.0, 0.14)), Vector((0.0, 0.035, 0.27)), Vector((0.0, 0.1, 0.33)),
           Vector((0.0, 0.17, 0.325)), Vector((0.0, 0.22, 0.29))]
    k_tube(K, pts, 0.01, 0.006, K_STEM_B, K_STEM_T)
    k_leaves(K, rnd, 3, h=0.15, w=0.03)
    bell_top = k_lin('#9FE8FF')
    bell_lip = k_lin('#E6FBFF')
    # Three bells on short stalks that splay sideways, so they read from every side.
    for (x, y, z, s) in ((-0.045, 0.1, 0.33, 1.05), (0.05, 0.17, 0.325, 1.25), (-0.01, 0.225, 0.288, 1.4)):
        root_ = Vector((0.0, y, z - 0.012))
        drop = 0.03 * s
        bell = Vector((x, y, z - 0.012 - drop))
        M = Matrix.Translation(bell - Vector((0, 0, 0.05 * s)))
        # Bell rings ordered upwards: lip, waist, shoulder, crown.
        k_lathe(K, [(0.0, 0.042 * s), (0.012 * s, 0.034 * s), (0.034 * s, 0.026 * s), (0.048 * s, 0.014 * s), (0.052 * s, 0.0)],
                9, M, [bell_lip, bell_lip, bell_top, bell_top, bell_top], 'moon')
        k_tube(K, [root_, root_.lerp(bell, 0.5) + Vector((0, 0, 0.012)), bell], 0.004, 0.003, K_STEM_T, K_STEM_T, sides=3,
               ref=Vector((0.0, 1.0, 0.0)))
    return K


def k_shroom(seed=71):
    """Three toadstools with glowing spots."""
    rnd = random.Random(seed)
    K = KMesh()
    stalk_b = k_lin('#E9D9C4')
    stalk_t = k_lin('#FFF6EA')
    cap_rim = k_lin('#C2185B')
    cap_top = k_lin('#FF4F8B')
    spot = k_lin('#FFF7E8')
    for (x, y, h, r, spots) in ((0.0, 0.0, 0.17, 0.085, 5), (0.09, 0.05, 0.11, 0.058, 3), (-0.06, 0.08, 0.08, 0.042, 2)):
        lean = Vector((rnd.uniform(-0.02, 0.02), rnd.uniform(-0.02, 0.02), 0.0))
        b = Vector((x, y, -0.02))
        k_tube(K, [b, b + lean * 0.5 + Vector((0, 0, h * 0.5)), b + lean + Vector((0, 0, h))], r * 0.32, r * 0.24, stalk_b, stalk_t, sides=6)
        M = Matrix.Translation(b + lean + Vector((0, 0, h - 0.006)))
        k_lathe(K, [(-0.004, r * 0.35), (0.0, r * 0.98), (r * 0.25, r * 0.95), (r * 0.55, r * 0.72), (r * 0.78, r * 0.38), (r * 0.84, 0.0)],
                10, M, [stalk_t, cap_rim, cap_rim, cap_top, cap_top, cap_top], 'satin')
        for k in range(spots):
            a = rnd.uniform(0, 2 * math.pi)
            el = rnd.uniform(0.35, 0.85)
            rr = r * 0.95 * math.cos(el * 1.1)
            c = M @ Vector((math.cos(a) * rr, math.sin(a) * rr, r * 0.84 * math.sin(el * 1.25) + 0.002))
            n = (c - (M @ Vector((0, 0, -r * 0.3)))).normalized()
            Mm = Matrix.Translation(c) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
            k_lathe(K, [(-0.003, r * 0.17), (0.001, r * 0.13), (0.004, 0.0)], 5, Mm, [spot, spot, spot], 'glow')
    return K


def k_stone(seed, sq):
    """A faceted stone, sunk a little into the ground: light top, dark foot."""
    rnd = random.Random(seed)
    K = KMesh()
    tmp = bmesh.new()
    bmesh.ops.create_icosphere(tmp, subdivisions=2, radius=1.0)
    for v in tmp.verts:
        k = 0.78 + 0.32 * rnd.random()
        v.co = Vector((v.co.x * k * sq[0], v.co.y * k * sq[1], v.co.z * k * sq[2]))
    lo = min(v.co.z for v in tmp.verts)
    hi = max(v.co.z for v in tmp.verts)
    vm = {}
    for v in tmp.verts:
        vm[v] = K.v(Vector((v.co.x, v.co.y, v.co.z - lo - (hi - lo) * 0.18)))
    for f in tmp.faces:
        zc = sum(v.co.z for v in f.verts) / len(f.verts)
        t = (zc - lo) / (hi - lo)
        jit = 1.0 + rnd.uniform(-0.07, 0.07)
        c = tuple(min(1.0, x * jit) for x in k_mix((0.36, 0.36, 0.42), (1.0, 0.98, 1.0), t ** 0.8)[:3])
        K.face([vm[v] for v in f.verts], c, 'matte', smooth=False)
    tmp.free()
    return K


def k_build():
    """Make the kit's pieces as objects in the kit collection, each at the origin."""
    sc, coll = k_scene()
    makers = {
        'Clump_0': lambda: k_clump(101, 9, 0.32, 0.07, 0.13, 0.03),
        'Clump_1': lambda: k_clump(202, 7, 0.22, 0.06, 0.09, 0.034),
        'Clump_2': lambda: k_clump(303, 8, 0.42, 0.08, 0.2, 0.026),
        'Daisy': k_daisy,
        'Blossom': k_blossom,
        'Moonbell': k_moonbell,
        'Shroom': k_shroom,
        'Stone_0': lambda: k_stone(11, (0.3, 0.26, 0.17)),
        'Stone_1': lambda: k_stone(12, (0.24, 0.3, 0.2)),
        'Stone_2': lambda: k_stone(13, (0.34, 0.28, 0.14)),
    }
    info = {}
    for node in K_NODES:
        K = makers[node]()
        name = 'FFH K ' + node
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
            me.materials.append(k_cls(key))
        o = bpy.data.objects.new(name, me)
        coll.objects.link(o)
        info[node] = {'tris': sum(len(p.vertices) - 2 for p in me.polygons), 'mats': [m.name for m in me.materials]}
    return info


def k_lineup(spacing=0.55):
    """The pieces in two rows for a look, on the kit scene."""
    sc, coll = k_scene()
    for i, node in enumerate(K_NODES):
        o = bpy.data.objects['FFH K ' + node]
        row, col = divmod(i, 5)
        o.location = ((col - 2) * spacing + row * spacing * 0.5, row * spacing * 1.1, 0.0)
    return sc.name


def k_export(fname='fleecefall-island-kit-game.glb'):
    """Write the kit: a root Kit_Root with one child per piece, all at the origin."""
    sc, coll = k_scene()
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
        rootE = bpy.data.objects.new('Kit_Root', None)
        tc.objects.link(rootE)
        made = []
        for node in K_NODES:
            src = bpy.data.objects['FFH K ' + node]
            me = src.data.copy()
            me.name = 'Kit_' + node
            o = bpy.data.objects.new('Kit_' + node, me)
            tc.objects.link(o)
            o.parent = rootE
            made.append(o)
            info['nodes'][o.name] = sum(len(p.vertices) - 2 for p in me.polygons)
        os.makedirs(GLB_DIR, exist_ok=True)
        fp = os.path.join(GLB_DIR, fname)
        bpy.ops.object.select_all(action='DESELECT')
        rootE.select_set(True)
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


def k_preview(fname='fleecefall-island-kit-v1.png', samples=48, res=(1600, 700)):
    """The kit in a row on a patch of grass, for a look."""
    sc, coll = k_scene()
    k_lineup(0.5)
    g = bpy.data.objects.get('FFH K Preview ground')
    if g is None:
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=2, y_segments=2, size=6.0)
        me = bpy.data.meshes.new('FFH K Preview ground')
        bm.to_mesh(me); bm.free()
        g = bpy.data.objects.new('FFH K Preview ground', me)
        coll.objects.link(g)
        me.materials.append(c_glossy('FFH K Preview grass', '#6FB85E', rough=0.9, coat=0.0))
    # Grass and stones are white based in the kit: tint them for the look as the game does,
    # through object-level materials, so the kit's own (exported) materials stay as they are.
    def tinted(m, hexs):
        name = 'FFH K prev %s %s' % (m.name, hexs)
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
        return t
    tint = {'Clump': '#6FCA6A', 'Stone': '#B9A7D8'}
    for node in K_NODES:
        o = bpy.data.objects['FFH K ' + node]
        hexs = tint.get(node.split('_')[0])
        if not hexs:
            continue
        for i, slot in enumerate(o.material_slots):
            slot.link = 'OBJECT'
            slot.material = tinted(o.data.materials[i], hexs)
    if sc.world is None:
        sc.world = bpy.data.worlds.new('FFH K World')
    w = sc.world
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = col4('#2A1F55')
    bg.inputs['Strength'].default_value = 0.9
    sun = bpy.data.objects.get('FFH K Sun')
    if sun is None:
        sun = bpy.data.objects.new('FFH K Sun', bpy.data.lights.new('FFH K Sun', 'SUN'))
        coll.objects.link(sun)
    sun.data.energy = 3.2
    sun.data.color = k_lin('#FFE6CC')
    sun.data.angle = math.radians(6)
    sun.rotation_euler = (math.radians(50), 0.0, math.radians(35))
    cam = bpy.data.objects.get('FFH K Cam')
    if cam is None:
        cam = bpy.data.objects.new('FFH K Cam', bpy.data.cameras.new('FFH K Cam'))
        coll.objects.link(cam)
    loc = Vector((0.12, -2.75, 1.55)); tgt = Vector((0.12, 0.3, 0.14))
    cam.location = loc
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (tgt - loc).to_track_quat('-Z', 'Y')
    cam.data.lens = 42.0
    sc.camera = cam
    return c_render(sc, fname, pct=100, samples=samples, cam=cam.name, res=res)
