# ---- part 32: Lowfold's pilot, number 101. Sheep Devil is the wool baron of Brimstone Mill and the
# villain of Lowfold's story (fleecefall/src/lowfold-story.js): a comic baron, nothing
# frightening. Load after gallery.py and gallery_b2.py to gallery_b6.py: it builds on their
# helpers. He is not from the concept gallery. His look is the one the three art universes share
# (art/fleecefall/universes/sheep.py, devil()), built here in the gallery's own style: crimson
# curls, a dark face, yellow eyes with slit pupils under mean brows, tall black horns hooked in
# at the tip, a black goatee, a black cape with a high gold-piped collar, a gold chain with a
# bobbin of his own red wool for a medallion, and a whip tail that ends in an arrowhead. He
# holds a rolled contract, the small print he is known for. His tail is a part of its own in the
# game model (the node Devil_Tail), so the game can swish it.

ga_add('lowfold', [('Devil', 'devil', '#B3202A', '#2A1418', '#15111A')])

GA_DEVIL = ['#8A000E', '#980616', '#7C000A', '#A40C1C']
GA_DEVIL_INK = ['#1E1826', '#28202F', '#17121C', '#2E2636']


# ---- his face: slit eyes, horns

def lf_out(bm, C):
    """Turn every face of bm to look away from C."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        if f.normal.dot(f.calc_center_median() - C) < 0:
            f.normal_flip()


def lf_slit_eyes(ctx, sclera='#FFD23F', iris='#FF9D1C', gx=0.185, gz=0.15, R=0.135, out=0.22, look=(1.0, -0.05, 0.05), lid=0.24,
                 lid_tilt=0.55, iris_ang=0.70, slit=(0.18, 0.60), rim='#140C10', glow=0.35):
    """Sheep Devil's eyes: yellow, with an orange iris and a tall slit for a pupil, round at both
    ends, under lids that slope down to the nose. The eyeball carries a light of its own, so the
    game shows the eyes lit in the dark. The parts are named as ga_eyes names them, but for the
    pupil: the slit is `Slit`, which the game export keeps as built."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    mw = c_glossy(pfx + ' Sclera', sclera, rough=0.14, coat=0.8, emit=sclera, es=glow)
    mi = c_glossy(pfx + ' Iris', iris, rough=0.10, coat=1.0, emit=iris, es=glow)
    ml = c_glossy(pfx + ' Limbal', c_darken(iris, 0.62), rough=0.1, coat=1.0)
    mp = c_glossy(pfx + ' Pupil', '#0B0809', rough=0.05, coat=1.0)
    mc = c_glossy(pfx + ' Catch', '#FFFFFF', rough=0.1, coat=0.0, emit='#FFFFFF', es=6.0)
    mr = f2_mat(pfx + ' Lash', rim, rough=0.4)
    Up = Vector((0, 0, 1))
    for s in (1, -1):
        tag = 'L' if s > 0 else 'R'
        loc, nrm, C = ga_eye_frame(ctx, s, gx, gz, R, out)
        eb = bmesh.new(); bmesh.ops.create_uvsphere(eb, u_segments=48, v_segments=28, radius=R, matrix=Matrix.Translation(C))
        f2_obj(pfx + ' Eye ' + tag, eb, [mw], H, coll)
        g = Vector((look[0], s*look[1], look[2])).normalized()
        for nm, rad, angc, mat in (('Limbal', 1.006, iris_ang, ml), ('Iris', 1.010, iris_ang*0.90, mi)):
            cb = bmesh.new(); c_sphere_cap(cb, C, R*rad, g, angc, rings=8, seg=56)
            lf_out(cb, C)
            f2_obj(pfx + ' ' + nm + ' ' + tag, cb, [mat], H, coll)
        U = Up.cross(g).normalized(); V = g.cross(U).normalized()
        sb = bmesh.new(); rings, seg = 3, 18
        top = sb.verts.new(C + g*(R*1.016)); prev = None
        for i in range(1, rings + 1):
            q = i/float(rings)
            ring = []
            for k in range(seg):
                t = TAU*k/seg
                d = (g + U*math.tan(slit[0]*q*math.cos(t)) + V*math.tan(slit[1]*q*math.sin(t))).normalized()
                ring.append(sb.verts.new(C + d*(R*1.016)))
            for k in range(seg):
                if prev is None:
                    sb.faces.new((top, ring[k], ring[(k + 1) % seg]))
                else:
                    sb.faces.new((prev[k], ring[k], ring[(k + 1) % seg], prev[(k + 1) % seg]))
            prev = ring
        lf_out(sb, C)
        f2_obj(pfx + ' Slit ' + tag, sb, [mp], H, coll)
        kb = bmesh.new()
        for off, rr in (((0.0, 0.30, 0.50), 0.16), ((0.0, -0.36, -0.30), 0.075)):
            cp = C + (g + Vector(off)).normalized()*R*1.03
            bmesh.ops.create_uvsphere(kb, u_segments=16, v_segments=10, radius=R*rr, matrix=Matrix.Translation(cp))
        f2_obj(pfx + ' Catch ' + tag, kb, [mc], H, coll)
        rb = bmesh.new()
        dep = R*max(0.12, out*0.92); rr_ = math.sqrt(max(0.0, R*R - dep*dep))
        add_torus(rb, c_frame_m4(C - nrm*dep, nrm), rr_*0.995, 0.014, 48, 12)
        f2_obj(pfx + ' Lid ' + tag, rb, [mr], H, coll)
        if lid > 0.0:
            Lb = bmesh.new()
            gg = (Quaternion(nrm, s*lid_tilt) @ Up).normalized()
            ang = math.acos(max(-1.0, min(1.0, 1.0 - 2.0*lid)))
            c_sphere_cap(Lb, C, R*1.045, gg, ang, rings=10, seg=48)
            lf_out(Lb, C)
            f2_obj(pfx + ' Eyelid ' + tag, Lb, [ctx['M']['face']], H, coll)


def lf_baron_horns(ctx, base_dir=(-0.04, 0.40, 0.90), rise=0.80, out=0.26, hook=0.13, back=0.05, R0=0.105, R1=0.026, color='#15111A',
                   ridges=5, ridge_a=0.028, ring=16, steps=10, name='Horns'):
    """Sheep Devil: tall black horns. Each leaves the crown going up and out, straightens, and
    hooks in at a round tip; low ridges ring its lower three fifths. ring and steps are even and
    each ridge takes an even count of steps, so the game copy can drop every other row of faces
    (GLB_UNSUB) and still show the ridges evenly."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    X = Vector((1, 0, 0)); Z = Vector((0, 0, 1))
    for s in (1, -1):
        B, Nn = w_surface(ctx, (base_dir[0], s*base_dir[1], base_dir[2]))
        Y = Vector((0, s, 0))
        keys = [B - Nn*0.07, B + Y*(out*0.30) + Z*(rise*0.16), B + Y*(out*0.74) + Z*(rise*0.40) - X*(back*0.5),
                B + Y*out + Z*(rise*0.66) - X*back, B + Y*(out*0.86) + Z*(rise*0.88) - X*back,
                B + Y*(out - hook) + Z*rise - X*(back*0.8)]
        path = catmull_open(keys, steps); m = len(path)
        rad = []
        for i in range(m):
            t = i/(m - 1.0)
            r = R1 + (R0 - R1)*(1.0 - t)**1.25
            if ridges and t < 0.6:
                r *= 1.0 + ridge_a*math.sin(TAU*ridges*t/0.6)*(1.0 - t/0.6)**0.5
            rad.append(r)
        ga_tube(bm, path, rad, ring=ring, closed=False, caps=True)
        bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=rad[-1]*1.02, matrix=Matrix.Translation(path[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Horn', color, rough=0.16, coat=1.0)], H, coll)


# ---- his clothes: the cape, its collar, the chain and its bobbin

def lf_cape_keep(r=0.13):
    """Body-wool filter for Sheep Devil: no wool tail, since a tail of his own grows there."""
    def make(BP):
        tc = Vector(BP['tail']) + Vector((0, 0, BP['lift']))
        return lambda p: (p - tc).length > r
    return make


def lf_body_bvh(ctx, parts=('Wool', 'Arm L', 'Arm R')):
    """A ray tree of the body wool and the arms, in the pilot's own space, for cloth to lie on."""
    vs = []; ps = []
    for nm in parts:
        o = bpy.data.objects.get(ctx['pfx'] + ' ' + nm)
        if o is None:
            continue
        n0 = len(vs); mb = o.matrix_basis
        vs.extend(mb @ v.co for v in o.data.vertices)
        ps.extend(tuple(n0 + i for i in p.vertices) for p in o.data.polygons)
    return BVHTree.FromPolygons(vs, ps)


def lf_spread(R, passes=2):
    """Let cloth span the hollows of what it lies on: every sample takes the largest of its
    neighbours, then the grid is blurred."""
    nv, nu = len(R), len(R[0])

    def at(G, j, i):
        return G[min(nv - 1, max(0, j))][min(nu - 1, max(0, i))]
    R = [[max(at(R, j + dj, i + di) for dj in (-1, 0, 1) for di in (-1, 0, 1)) for i in range(nu)] for j in range(nv)]
    for _ in range(passes):
        R = [[sum(at(R, j + dj, i + di) for dj in (-1, 0, 1) for di in (-1, 0, 1))/9.0 for i in range(nu)] for j in range(nv)]
    return R


def lf_grid(R, u, v):
    """R sampled at (u, v), each 0 to 1, between its four nearest samples."""
    nv, nu = len(R) - 1, len(R[0]) - 1
    x = min(nu - 1e-6, max(0.0, u*nu)); y = min(nv - 1e-6, max(0.0, v*nv))
    i, j = int(x), int(y)
    a, b = x - i, y - j
    return (R[j][i]*(1 - a) + R[j][i + 1]*a)*(1 - b) + (R[j + 1][i]*(1 - a) + R[j + 1][i + 1]*a)*b


def lf_baron_cape(ctx, color='#1A1520', lining='#1A1520', trim='#F2B81E', z_top=1.40, z_hem=0.42, half=1.40, half_neck=1.66, r_neck=0.45,
                  off=0.045, wing=0.34, folds=4.0, fold_a=0.05, rows=12, cols=18, edge=(0.055, 0.045), name='Cape'):
    """Sheep Devil's cape. It hangs from the collar over the shoulders and down the back to the
    calves, lying on the fleece where the rocket pack sits and hanging straight below it, and
    spreads out to both sides like wings, so it shows behind him from the front. The edge is
    piped in gold. half and half_neck are how far round from the back it reaches, below the
    shoulders and at the neck; wing is how far the sides spread at the hem."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    bvh = lf_body_bvh(ctx)
    nu, nv = 44, 30
    D = []
    for j in range(nv + 1):
        z = z_top + (z_hem - z_top)*j/float(nv) + lift
        row = []
        for i in range(nu + 1):
            ph = (2.0*i/nu - 1.0)*half_neck
            d = Vector((-math.cos(ph), math.sin(ph), 0.0))
            loc, nrm, idx, dist = bvh.ray_cast(Vector((0.0, 0.0, z)) + d*3.0, -d, 3.0)
            row.append(Vector((loc.x, loc.y, 0.0)).length + off if loc is not None else 0.0)
        D.append(row)
    D = lf_spread(D)
    D[0] = [max(r_neck, r) for r in D[0]]
    for j in range(1, nv + 1):      # cloth hangs straight down from the widest thing above it
        D[j] = [max(D[j][i], D[j - 1][i]) for i in range(nu + 1)]
    D = lf_spread(D, passes=1)

    def P(u, v):
        hm = half_neck + (half - half_neck)*ga_step(v/0.22)
        ph = u*hm
        r = lf_grid(D, 0.5 + 0.5*ph/half_neck, v)
        ws = ga_step((abs(ph) - 0.40)/(half - 0.40))
        wv = ga_step((v - 0.20)/0.80)**1.2
        r += wing*ws*wv + fold_a*wv*(0.35 + 0.65*ws)*math.sin(folds*math.pi*ph/half + 0.9)
        return Vector((-r*math.cos(ph), r*math.sin(ph), z_top + (z_hem - z_top)*v + lift))
    us = [-1.0] + [-1.0 + edge[0] + (2.0 - 2.0*edge[0])*k/(cols - 2.0) for k in range(cols - 1)] + [1.0]
    vs = [(1.0 - edge[1])*k/(rows - 1.0) for k in range(rows)] + [1.0]
    grid = [[P(u, v) for u in us] for v in vs]
    bm = bmesh.new(); w_grid(bm, grid)
    ga_outward(bm, Vector((0.0, 0.0, 0.0)))
    bm.faces.ensure_lookup_table()
    for i in range(rows):
        for j in range(cols):
            if i == rows - 1 or j == 0 or j == cols - 1:
                bm.faces[i*cols + j].material_index = 2
    mo = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.55, sheen=0.5), scale=160.0, strength=0.12, dist=0.0012)
    ml = f2_mat(pfx + ' ' + name + ' lining', lining, rough=0.5, sheen=0.4)
    mt = f2_mat(pfx + ' ' + name + ' trim', trim, rough=0.4, sheen=0.5)
    o = f2_obj(pfx + ' ' + name, bm, [mo, ml, mt, mt, mt], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.022; sm.offset = -1.0
    sm.material_offset = 1; sm.material_offset_rim = 2
    ctx['cape_hem'] = [P(u, 1.0) for u in us]


def lf_head_bvh(ctx, parts=('Head', 'Back wool', 'Head wool')):
    """A ray tree of the head and its wool, in the pilot's own space."""
    Hm = ctx['H'].matrix_basis
    vs = []; ps = []
    for nm in parts:
        o = bpy.data.objects.get(ctx['pfx'] + ' ' + nm)
        if o is None:
            continue
        n0 = len(vs); mb = Hm @ o.matrix_basis
        vs.extend(mb @ v.co for v in o.data.vertices)
        ps.extend(tuple(n0 + i for i in p.vertices) for p in o.data.polygons)
    return BVHTree.FromPolygons(vs, ps)


def lf_high_collar(ctx, color='#1A1520', trim='#F2B81E', z0=1.37, ax=-0.02, r0=0.46, tall=0.86, flare=(0.10, 0.38), half=1.55, peak=1.25,
                   back=0.78, low=0.22, gap=0.05, rows=8, cols=24, pipe=0.016, name='Collar'):
    """The cape's high collar. It stands up behind the head, close to it straight behind and
    spreading wide at the sides, where it rises to two round points that show beside the head
    from the front; at the front it is low, under the ears. Stiff cloth: it never leans back in
    as it rises. Gold piping runs up one front edge, along the top and down the other. flare is
    how fast it spreads as it rises, straight behind and at the sides."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    bvh = lf_head_bvh(ctx)

    def S(a):
        a = abs(a)
        if a <= peak:
            return back + (1.0 - back)*math.sin(0.5*math.pi*a/peak)**2
        return low + (1.0 - low)*math.cos(0.5*math.pi*min(1.0, (a - peak)/(half - peak)))**2
    nu, nv = 44, 24
    Hd = []
    for j in range(nv + 1):
        z = z0 + lift + tall*j/float(nv)
        row = []
        for i in range(nu + 1):
            ph = (2.0*i/nu - 1.0)*half
            d = Vector((-math.cos(ph), math.sin(ph), 0.0))
            loc, nrm, idx, dist = bvh.ray_cast(Vector((ax, 0.0, z)) + d*3.0, -d, 3.0)
            row.append(Vector((loc.x - ax, loc.y, 0.0)).length + gap if loc is not None else 0.0)
        Hd.append(row)
    Hd = lf_spread(Hd)
    for j in range(1, nv + 1):
        Hd[j] = [max(Hd[j][i], Hd[j - 1][i]) for i in range(nu + 1)]

    def P(u, v, inset=0.0):
        ph = u*half
        zz = tall*S(ph)*v
        fl = flare[0] + (flare[1] - flare[0])*math.sin(ph)**2
        r = max(r0 + fl*zz, lf_grid(Hd, 0.5 + 0.5*u, zz/tall)) - inset
        return Vector((ax - r*math.cos(ph), r*math.sin(ph), z0 + lift + zz))
    grid = [[P(-1.0 + 2.0*j/cols, i/float(rows)) for j in range(cols + 1)] for i in range(rows + 1)]
    bm = bmesh.new(); w_grid(bm, grid)
    ga_outward(bm, Vector((ax, 0.0, 0.0)))
    mo = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.55, sheen=0.5), scale=160.0, strength=0.12, dist=0.0012)
    o = f2_obj(pfx + ' ' + name, bm, [mo], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.020; sm.offset = -1.0
    line = ([P(-1.0, i/float(rows), 0.010) for i in range(rows + 1)] + [P(-1.0 + 2.0*j/cols, 1.0, 0.010) for j in range(1, cols + 1)]
            + [P(1.0, i/float(rows), 0.010) for i in range(rows - 1, -1, -1)])
    pb = bmesh.new(); f2_sweep(pb, line, [pipe]*len(line), ring=6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
    f2_obj(pfx + ' ' + name + ' piping', pb, [f2_mat(pfx + ' ' + name + ' trim', trim, rough=0.4, sheen=0.5)], root, coll)


def lf_gold_chain(ctx, gold='#F2B81E', z_back=1.38, drop=0.42, R=0.048, r=0.0145, sx=1.32, a_max=2.05, gap=0.86, extra=0.035, seg=16,
                  ring=6, name='Chain'):
    """A gold chain round the neck, lying on the chest: oval links, every other one turned on
    its edge. It runs from under the cape on one shoulder to the other; ctx['chain_low'] is its
    lowest point, where the bobbin hangs."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    spt = c_coat_shape(BP, 0.50, 1.40, 0.13, 0.06, 2.4, 0.80)[1]
    C0 = Vector(BP['torso_c']) + Vector((0, 0, lift))

    def pt(a):
        return spt(z_back - drop*((1.0 + math.cos(a))*0.5)**1.6, a, extra, lift)
    m = 400
    crv = [pt(-a_max + 2.0*a_max*k/m) for k in range(m + 1)]
    L = [0.0]
    for i in range(1, m + 1):
        L.append(L[-1] + (crv[i] - crv[i - 1]).length)
    step = 2.0*R*sx*gap
    n = max(3, int(round(L[-1]/step)))
    if n % 2 == 0:
        n += 1          # an odd count puts a flat link at the lowest point
    bm = bmesh.new()
    for k in range(n):
        s = L[-1]*(k + 0.5)/n
        i = max(1, min(m, next(j for j in range(1, m + 1) if L[j] >= s)))
        f = (s - L[i - 1])/max(1e-9, L[i] - L[i - 1])
        c = crv[i - 1].lerp(crv[i], f)
        T = (crv[i] - crv[i - 1]).normalized()
        Nn = Vector((c.x - C0.x, c.y - C0.y, 0.35*(c.z - C0.z)))
        Nn = (Nn - T*Nn.dot(T)).normalized()
        flat = (k - n//2) % 2 == 0
        ax_ = Nn if flat else T.cross(Nn).normalized()
        add_torus(bm, c_frame_m4(c + Nn*(r*(1.0 if flat else 1.6)), ax_, T), R, r, seg, ring, sx=sx)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Gold', gold, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    ctx['chain_low'] = pt(0.0)


def lf_bobbin(ctx, wool='#7C0C18', gold='#F2B81E', Hh=0.165, Rw=0.070, Rf=0.106, drop=0.050, fwd=0.04, turns=5, sides=16, name='Bobbin'):
    """The medallion on the chain: a bobbin of his own red wool, upright like a spool of thread,
    wound in turns between two gold ends and hanging by a small gold ring from the chain's
    lowest link. The thread is a shade deeper than his fleece, so it shows against his chest."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    Y = Vector((0, 1, 0)); X = Vector((1, 0, 0)); Z = Vector((0, 0, 1))
    top = ctx['chain_low'] + X*fwd - Z*drop
    M4 = c_frame_m4(top - Z*Hh, Z, X)
    gb = bmesh.new(); wb = bmesh.new()
    t = 0.022
    for z0, z1 in ((0.0, t), (Hh - t, Hh)):
        c_lathe(gb, [(z0, 0.0), (z0, Rf*0.90), (z0 + 0.005, Rf), (z1 - 0.005, Rf), (z1, Rf*0.90), (z1, 0.0)], sides, M4)
    prof = [(t, Rw*0.86)]
    span = Hh - 2.0*t
    for k in range(turns):
        za = t + span*k/float(turns); zb = t + span*(k + 1)/float(turns)
        bulge = 1.0 + 0.10*math.sin(math.pi*(k + 0.5)/turns)
        prof += [(za + (zb - za)*0.5, Rw*bulge), (zb, Rw*bulge*0.90)]
    c_lathe(wb, prof, sides, M4)
    add_torus(gb, c_frame_m4(top + Z*0.020, X, Y), 0.026, 0.008, 10, 4)
    for b_ in (gb, wb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, gb, [c_glossy(pfx + ' Gold', gold, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' wool', wb, [f2_mat(pfx + ' ' + name + ' wool', wool, rough=0.6, sheen=0.6)], root, coll)


# ---- his tail and what he holds

LF_TAIL = ((-0.34, 0.0, 0.62), (-0.52, 0.04, 0.40), (-0.64, 0.30, 0.25), (-0.52, 0.72, 0.21), (-0.30, 1.02, 0.30), (-0.12, 1.13, 0.58),
           (-0.04, 1.11, 0.88))


def lf_arrow_tail(ctx, keys=LF_TAIL, r0=0.042, r1=0.024, color='#4A2430', tip='#8A000E', flat=0.42, name='Tail'):
    """Sheep Devil's tail: a thin whip from under the cape's hem, out to one side and up, ending
    in an arrowhead: a broad leaf with two barbs, flat from front to back, round at its point.
    Both parts are named Tail, and the game model keeps them as a part of their own
    (GLB_NODES), which swings about the whip's first point: its `ffh_pivot`."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    path = catmull_open([Vector(k) + lift for k in keys], 6); m = len(path)
    tb = bmesh.new()
    ga_tube(tb, path, [r0 + (r1 - r0)*(i/(m - 1.0)) for i in range(m)], ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    o = f2_obj(pfx + ' ' + name, tb, [f2_mat(pfx + ' ' + name, color, rough=0.5, sheen=0.3)], root, coll)
    o['ffh_pivot'] = tuple(path[0])
    Dv = (path[-1] - path[-3]).normalized()
    ab = bmesh.new()
    M4 = c_frame_m4(path[-1] - Dv*0.012, Dv, Vector((1, 0, 0))) @ Matrix.Diagonal((flat, 1.0, 1.0, 1.0))
    c_lathe(ab, [(-0.030, 0.0), (-0.030, 0.050), (-0.058, 0.104), (-0.046, 0.126), (0.016, 0.108), (0.090, 0.070), (0.150, 0.032),
                 (0.174, 0.011), (0.178, 0.0)], 14, M4)
    bmesh.ops.recalc_face_normals(ab, faces=ab.faces[:])
    f2_obj(pfx + ' ' + name + ' tip', ab, [f2_mat(pfx + ' ' + name + ' tip', tip, rough=0.42, sheen=0.3, coat=0.25)], root, coll)


def lf_contract(ctx, hand='L', paper='#F3E2B4', dark='#D9BE84', ribbon='#C8202A', seal='#8A000E', gold='#F2B81E', L=0.40, R=0.046,
                axis=(0.10, 0.34, 0.93), band=0.72, sides=14, name='Contract'):
    """A rolled contract held in one hoof: the paper everyone in Lowfold has signed. A red ribbon
    ties it near the top, with a round wax seal on the knot facing the front."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    s = 1 if hand == 'L' else -1
    hc = ga_hand(ctx, hand)[0]
    A = Vector((axis[0], s*axis[1], axis[2])).normalized()
    X = Vector((1, 0, 0))
    M4 = c_frame_m4(hc - A*(L*0.46), A, X)
    pb = bmesh.new(); rb = bmesh.new(); sb = bmesh.new()
    ga_lathe_m(pb, [(0.0, R*0.30), (0.0, R*0.90), (0.006, R), (L - 0.006, R), (L, R*0.90), (L, R*0.30)], sides, M4, mi=0)
    for z0, z1 in ((0.0, 0.03), (L, L - 0.03)):      # the rolled ends: darker inside
        ga_lathe_m(pb, [(z0, R*0.30), (z1, R*0.30), (z1, 0.0)], sides, M4, mi=1)
    zb = L*band
    c_lathe(rb, [(zb - 0.020, R*0.98), (zb - 0.020, R*1.10), (zb + 0.020, R*1.10), (zb + 0.020, R*0.98)], sides, M4)
    Fd = (X - A*X.dot(A)).normalized()
    Sc = hc - A*(L*0.46) + A*zb + Fd*(R*1.10)
    c_lathe(sb, [(-0.006, 0.0), (-0.006, 0.040), (0.008, 0.044), (0.016, 0.036), (0.020, 0.018), (0.021, 0.0)], 12, c_frame_m4(Sc, Fd, A))
    Dn = Vector((0, 0, -1))
    for k, dy in enumerate((0.022, -0.022)):         # two ribbon ends hanging from under the seal
        Wd = A.cross(Fd).normalized()
        p0 = Sc + Wd*dy
        tail = [p0, p0 + Dn*0.05 + Fd*0.012 + Wd*(dy*0.6), p0 + Dn*0.11 + Fd*0.004 + Wd*(dy*1.4)]
        ga_band(rb, catmull_open(tail, 3), [0.016]*7, 0.006, Wd)
    for b_ in (pb, rb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, pb, [f2_mat(pfx + ' ' + name + ' paper', paper, rough=0.6, sheen=0.2),
                                  f2_mat(pfx + ' ' + name + ' inside', dark, rough=0.6)], root, coll)
    f2_obj(pfx + ' ' + name + ' ribbon', rb, [f2_mat(pfx + ' ' + name + ' ribbon', ribbon, rough=0.45, sheen=0.5)], root, coll)
    f2_obj(pfx + ' ' + name + ' seal', sb, [c_glossy(pfx + ' ' + name + ' seal', seal, rough=0.30, coat=0.5)], root, coll)


# ---- his fleece

def lf_rich_wool(ctx, name='Rich wool', sheen=0.18, tint='#FF5A5A', spec='#FF4050', skip=(' Goatee',), only=None):
    """Fleece that keeps a deep colour under the stage lights (Sheep Devil's crimson, and the
    black of his goatee): this pilot's own copy of the wool material, with less of the pale sheen
    that frosts every curl, and with what is left of it, and the highlights, tinted. It reaches
    every wool part but those whose names end as skip lists, or, given only, just the parts whose
    names end as only lists. The game export reads none of this, so in the game it is plain
    fleece. Call it last, so that it reaches every wool part."""
    pfx, M = ctx['pfx'], ctx['M']
    base = M['wool']
    nm = pfx + ' ' + name
    m = bpy.data.materials.get(nm)
    if m is None:
        m = base.copy(); m.name = nm
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Sheen Tint'].default_value = globals()['col4'](tint)
    b.inputs['Specular Tint'].default_value = globals()['col4'](spec)
    for o in ctx['coll'].objects:
        if o.type != 'MESH' or not o.name.startswith(pfx + ' '):
            continue
        if any(o.name.endswith(k) for k in only) if only is not None else not any(o.name.endswith(k) for k in skip):
            for k, sl in enumerate(o.data.materials):
                if sl == base:
                    o.data.materials[k] = m


# ---- Sheep Devil

ARM_SCROLL_L = [(0.02, 0.40, 1.24), (0.24, 0.66, 1.12), (0.44, 0.56, 1.34)]
ARM_AKIMBO_R = [(0.02, -0.40, 1.22), (0.04, -0.74, 1.04), (0.20, -0.54, 0.86)]

CAST['Devil'] = ga_cast('Devil', 301, arm_l=ARM_SCROLL_L, arm_r=ARM_AKIMBO_R, eyes=False,
                        skin=dict(base='#4A2430', muzzle='#5E323C', nose='#1E1014', lip='#7A3A4A', earin='#E06478', hoof='#15111A',
                                  limb='#4A2430', blush='#F2506E', blush_k=0.55),
                        face=dict(m_w=0.16, m_h=0.045, teeth_n=0, tongue=None, m_tilt=0.07),
                        keep=lf_cape_keep(),
                        acc=[('lf_slit_eyes', dict(sclera='#FFDC4A', iris='#FFB81A', glow=0.32)),
                             ('lf_baron_horns', dict(color='#15111A')),
                             ('acc_curl_plume', dict(name='Tuft', r=0.115, seed=131, palette=GA_DEVIL, plumes=[
                                 ((0.42, 0.0, 0.90), [(0.06, 0.0, 0.16), (0.16, 0.0, 0.25), (0.28, 0.0, 0.20)], 1.75),
                                 ((0.30, 0.16, 0.92), [(0.05, 0.05, 0.12), (0.12, 0.09, 0.14)], 1.15),
                                 ((0.30, -0.16, 0.92), [(0.05, -0.05, 0.12), (0.12, -0.09, 0.14)], 1.15)])),
                             ('acc_curl_plume', dict(name='Goatee', r=0.10, seed=137, palette=GA_DEVIL_INK, taper=0.80, plumes=[
                                 ((0.74, 0.0, -0.86), [(0.01, 0.0, -0.08), (0.04, 0.0, -0.16), (0.09, 0.0, -0.22), (0.14, 0.0, -0.24)], 0.72)])),
                             ('acc_brows', dict(color='#15111A', gz=0.305, tilt=0.66, L=0.27, r=0.050, off=0.085)),
                             ('lf_baron_cape', dict(color='#1A1520', lining='#1A1520')),
                             ('lf_high_collar', dict(color='#1A1520')),
                             ('lf_gold_chain', dict()),
                             ('lf_bobbin', dict(wool='#7C0C18')),
                             ('lf_arrow_tail', dict(color='#4A2430', tip='#8A000E')),
                             ('lf_contract', dict(seal='#8A000E')),
                             ('lf_rich_wool', dict()),
                             ('lf_rich_wool', dict(name='Ink wool', only=(' Goatee',), sheen=0.15, tint='#5A4E6E', spec='#7A6E90'))])
CAST['Devil']['wool'] = GA_DEVIL


# ---- his game model
# His horns, the chain, the collar's piping and the whip of his tail are built finer than the game
# needs: the game copy takes out every other row of their faces and keeps them whole. The cape,
# the collar, the brows, the bobbin, the contract and the arrowhead are light as built and are
# kept whole too, so the slimming cannot tear their thin sheets or flatten their small shapes.
GA_PZ.update({'Devil': 1.76})
GLB_TIDY = set(GLB_TIDY) | set(GAL_BATCH['lowfold'])
GLB_KEEP_PART['Devil'] = ('Cape', 'Collar', 'Brows', 'Bobbin', 'Bobbin wool', 'Contract', 'Contract ribbon', 'Contract seal', 'Tail tip')
GLB_UNSUB['Devil'] = {'Horns': 1, 'Chain': 1, 'Collar piping': 1, 'Tail': 1}

# His deep colours, lighter for the game (still colour -> game colour, as gallery_b6.py explains).
GA_GAME_COL['Devil'] = {'#8A000E': '#D23A44', '#980616': '#DC4850', '#7C000A': '#C4303A', '#A40C1C': '#E2545A',    # fleece, arrowhead, seal
                        '#4A2430': '#7A4450', '#5E323C': '#8C525E', '#7A3A4A': '#9A5262',                          # face, limbs and tail
                        '#1A1520': '#2E2636', '#15111A': '#241E2C', '#7C0C18': '#B01E2C',                          # cape; horns, hooves, brows; thread
                        '#1E1826': '#322A3C', '#28202F': '#3A3244', '#17121C': '#2A2234', '#2E2636': '#423A4C'}    # goatee

# Parts the game moves on their own (pilot -> node -> the names its parts begin with). Each
# becomes a node beside <N>_Head and <N>_Body, named <N>_<node>, with its origin where the part
# hinges: the `ffh_pivot` written on one of its parts, a point in that part's own space. The game
# finds the node through the model's rig in fleecefall/models.json ("tail": "Devil_Tail").
GLB_NODES = dict(globals().get('GLB_NODES', {}))
GLB_NODES['Devil'] = {'Tail': (' Tail',)}
GLB_NODE_PIVOT = {}

if not getattr(g_dup_game, '_nodes', False):
    _g_dup_game_b6 = g_dup_game


def g_dup_game(N, dg, tmp_coll, drop=(), yaw=-math.pi/2):
    """The export's copy of a pilot as gallery_b6.py makes it, and then: slit pupils (`Slit`) set
    as far out as the rebuilt round pupils are, and kept whole; and the parts GLB_NODES names moved
    to lists of their own (<node> and <node>Keep), with each node's pivot in GLB_NODE_PIVOT."""
    parts, pivot = _g_dup_game_b6(N, dg, tmp_coll, drop, yaw)
    pre = 'FFH GLB ' + N
    by = dict((ga_plain_name(o), o) for o in parts['Head'] + parts['HeadKeep'])
    for tag in ('L', 'R'):
        eye = by.get('%s Eye %s' % (pre, tag)); slit = by.get('%s Slit %s' % (pre, tag))
        if eye is None or slit is None:
            continue
        vs = eye.data.vertices
        Cw = eye.matrix_world @ (sum((v.co for v in vs), Vector())/len(vs))
        Cl = slit.matrix_world.inverted() @ Cw
        for v in slit.data.vertices:
            v.co = Cl + (v.co - Cl)*(1.042/1.016)
        slit.data.update()
        if slit in parts['Head']:
            parts['Head'].remove(slit); parts['HeadKeep'].append(slit)
    piv = {}
    for node, begins in GLB_NODES.get(N, {}).items():
        parts.setdefault(node, []); parts.setdefault(node + 'Keep', [])
        for grp in ('Head', 'Body', 'HeadKeep', 'BodyKeep'):
            for o in list(parts[grp]):
                nm = ga_plain_name(o)[len(pre):]
                if not any(nm == b or nm.startswith(b + ' ') for b in begins):
                    continue
                parts[grp].remove(o); parts[node + ('Keep' if grp.endswith('Keep') else '')].append(o)
                src = bpy.data.objects.get('FFH C ' + N + nm)
                if node not in piv and src is not None and src.get('ffh_pivot') is not None:
                    piv[node] = o.matrix_world @ Vector(src['ffh_pivot'])
    GLB_NODE_PIVOT[N] = piv
    return parts, pivot


g_dup_game._nodes = True
g_dup_game._keep_part = True

if not getattr(g_export_game, '_nodes', False):
    _g_export_game_plain = g_export_game


def g_export_game(N, target_tris=16000, samples=16, drop=None, ground=True, suffix='-game'):
    """The game model. A pilot in GLB_NODES is written with its moving parts as nodes of their
    own, each slimmed, kept and named as the head and body are and hinged at its pivot; every
    other pilot is written by the export in cast.py, as before."""
    nodes = GLB_NODES.get(N)
    if not nodes:
        return _g_export_game_plain(N, target_tris=target_tris, samples=samples, drop=drop, ground=ground, suffix=suffix)
    win = bpy.context.window
    src_scene = bpy.data.scenes[CAST_SCN]
    win.scene = src_scene
    dg = bpy.context.evaluated_depsgraph_get()
    drop = GAME_DROP.get(N, ()) if drop is None else drop
    tmp = bpy.data.scenes.get('FFH GLB Bake') or bpy.data.scenes.new('FFH GLB Bake')
    tmp.render.engine = 'CYCLES'; tmp.cycles.device = 'GPU'; tmp.cycles.samples = samples
    tc = bpy.data.collections.get('FFH GLB work') or bpy.data.collections.new('FFH GLB work')
    if tc.name not in tmp.collection.children:
        tmp.collection.children.link(tc)
    for o in list(tc.objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh): bpy.data.meshes.remove(d)
    parts, pivot = g_dup_game(N, dg, tc, drop)
    groups = ['Head', 'Body'] + [k for k in nodes if parts.get(k) or parts.get(k + 'Keep')]
    pivots = dict((k, v.copy()) for k, v in GLB_NODE_PIVOT.get(N, {}).items() if k in groups)
    pivots['Head'] = pivot.copy()
    win.scene = tmp
    prefs = bpy.context.preferences.addons['cycles'].preferences
    old_dev = prefs.compute_device_type
    info = {'name': N, 'dropped': list(drop), 'nodes': groups[2:]}
    try:
        prefs.compute_device_type = 'OPTIX'
        allo = [o for g in groups for o in parts[g] + parts[g + 'Keep']]
        t0 = time.time()
        saved = g_mat_override(allo)
        try:
            g_bake_colors(allo, samples)
        finally:
            g_mat_restore(saved)
        info['bake_s'] = round(time.time() - t0, 1)
        for o in allo:
            for i, m in enumerate(o.data.materials):
                o.data.materials[i] = g_class_mat(m)
            ca = o.data.color_attributes
            for a in [a.name for a in ca if a.name != 'Col']:
                ca.remove(ca[a])
            at = o.data.attributes
            for a in [a.name for a in at if a.name in ('wc', 'fx', 'sc')]:
                at.remove(at[a])
        # Stand the pilot on its own feet once props under it are gone.
        zmin = min((o.matrix_world @ v.co).z for o in allo for v in o.data.vertices)
        info['lift'] = round(zmin, 3)
        if ground and abs(zmin) > 1e-4:
            for o in allo:
                o.matrix_world = Matrix.Translation((0, 0, -zmin)) @ o.matrix_world
            for pv in pivots.values():
                pv.z -= zmin

        def join(lst, into=None):
            bpy.ops.object.select_all(action='DESELECT')
            for o in lst: o.select_set(True)
            if into is not None: into.select_set(True)
            bpy.context.view_layer.objects.active = into if into is not None else lst[0]
            if len(lst) + (into is not None) > 1:
                bpy.ops.object.join()
            j = bpy.context.view_layer.objects.active
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            return j
        joined = {}
        for part in groups:
            if not parts[part]: continue
            j = join(parts[part])
            j.name = N + '_' + part; j.data.name = N + '_' + part
            joined[part] = j
        tot = sum(g_tris(o) for o in joined.values())
        keep_t = sum(g_tris(o) for g in groups for o in parts[g + 'Keep'])
        info['tris_src'] = tot + keep_t; info['tris_kept'] = keep_t
        ratio = min(1.0, max(1000.0, target_tris - keep_t) / float(tot))
        for j in joined.values():
            if ratio < 0.999:
                md = j.modifiers.new('dec', 'DECIMATE'); md.ratio = ratio; md.use_collapse_triangulate = True
                bpy.ops.object.select_all(action='DESELECT'); j.select_set(True); bpy.context.view_layer.objects.active = j
                bpy.ops.object.modifier_apply(modifier='dec')
            for p in j.data.polygons: p.use_smooth = True
        for part in groups:
            ks = parts[part + 'Keep']
            if not ks: continue
            j = join(ks, joined.get(part))
            j.name = N + '_' + part; j.data.name = N + '_' + part
            for p in j.data.polygons: p.use_smooth = True
            joined[part] = j
        info['tris'] = sum(g_tris(o) for o in joined.values())
        info['tris_by_node'] = dict((k, g_tris(o)) for k, o in joined.items())
        lo = [min((v.co[i] for o in joined.values() for v in o.data.vertices)) for i in range(3)]
        hi = [max((v.co[i] for o in joined.values() for v in o.data.vertices)) for i in range(3)]
        info['size'] = [round(hi[i] - lo[i], 3) for i in range(3)]
        info['zmin'] = round(lo[2], 4)
        rootE = bpy.data.objects.new(N, None); tc.objects.link(rootE)
        for part, j in joined.items():
            pv = pivots.get(part)
            if pv is not None:
                j.data.transform(Matrix.Translation(-pv)); j.location = pv
        for j in joined.values():
            j.parent = rootE
        os.makedirs(GLB_DIR, exist_ok=True)
        fp = os.path.join(GLB_DIR, 'fleecefall-%s%s.glb' % (N.lower(), suffix))
        bpy.ops.object.select_all(action='DESELECT')
        rootE.select_set(True)
        for j in joined.values(): j.select_set(True)
        bpy.context.view_layer.objects.active = rootE
        kw = dict(filepath=fp, export_format='GLB', use_selection=True, use_active_scene=True, export_apply=True, export_yup=True,
                  export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False,
                  export_animations=False)
        try:
            bpy.ops.export_scene.gltf(export_vertex_color='MATERIAL', **kw)
        except TypeError:
            bpy.ops.export_scene.gltf(**kw)
        info['file'] = os.path.basename(fp); info['kb'] = round(os.path.getsize(fp) / 1024.0)
        info['head_pivot'] = [round(v, 3) for v in pivots['Head']]
        info['pivots'] = dict((k, [round(v, 3) for v in pv]) for k, pv in pivots.items())
    finally:
        prefs.compute_device_type = old_dev
        win.scene = src_scene
    return info


g_export_game._nodes = True
