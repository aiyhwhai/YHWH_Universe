# ---- part 21: the Wild Flock. Twelve wild sheep from the starters' builder: coloured
# wool, dark faces, big glossy eyes and one element look each (bow, ice, leaf, gem,
# fins, flame, bee, bat, moon, thunder, coral, orbit). Wool, face and horn colours
# come from fleecefall/src/models.js and the accents and looks from src/wild.js, so
# the 3D sheep match the game's own data.
from mathutils import Quaternion

FLOCK = ['Bonbon', 'Sleet', 'Berrybud', 'Quartz', 'Kip', 'Emberhorn', 'Bumble', 'Velvet', 'Lunelle', 'Jolt', 'Coraline', 'Supernova']
FLOCK_ID = dict(Bonbon='bonbon', Sleet='sleet', Berrybud='berry', Quartz='quartz', Kip='kip', Emberhorn='flare',
                Bumble='buzz', Velvet='bat', Lunelle='lune', Jolt='storm', Coraline='coral', Supernova='nova')
FLOCK_COL = {  # wool, face, horn, accent
    'Bonbon': ('#FF96C6', '#5A2B47', '#FFD0E6', '#F51F74'),
    'Sleet': ('#A4EAFF', '#24405A', '#E8FBFF', '#147FF6'),
    'Berrybud': ('#B8EF78', '#3A4A22', '#F7A1C4', '#43B928'),
    'Quartz': ('#D1A5FF', '#3B2A5A', '#F1E6FF', '#883DFF'),
    'Kip': ('#84EEE1', '#1F4A46', '#E9FFF9', '#265EC7'),
    'Emberhorn': ('#FF9861', '#4A2415', '#FFD86B', '#FF342B'),
    'Bumble': ('#FFD95B', '#3A2C12', '#2A2A2A', '#803342'),
    'Velvet': ('#9C87DE', '#251C3F', '#5E4AA0', '#FF54DA'),
    'Lunelle': ('#DCE4FF', '#2C3157', '#FFF6C9', '#7170FC'),
    'Jolt': ('#FFDA88', '#3E2A13', '#EE5627', '#EE5627'),
    'Coraline': ('#FFA2A7', '#4B1F2C', '#F84D85', '#F84D85'),
    'Supernova': ('#807AFA', '#1E1B4A', '#42F9FC', '#42F9FC'),
}
# Two rows on the lineup stage: six in front with a gap in the middle, six behind in the gaps.
FLOCK_SLOT = {'Sleet': (0, -5.1), 'Kip': (0, -3.4), 'Bonbon': (0, -1.7), 'Berrybud': (0, 1.7), 'Bumble': (0, 3.4), 'Quartz': (0, 5.1),
              'Velvet': (1, -4.25), 'Jolt': (1, -2.55), 'Supernova': (1, -0.85), 'Lunelle': (1, 0.85), 'Emberhorn': (1, 2.55), 'Coraline': (1, 4.25)}
FLOCK_STAGE = dict(back=1.75, ped=0.16, ped_back=0.62, cam=(16.6, 0.0, 2.85), tgt=(-0.9, 0.0, 1.80), lens=44.0)


def w_rgb(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def w_mix(a, b, t):
    A, B = w_rgb(a), w_rgb(b)
    return '#%02X%02X%02X' % tuple(int(round(A[i] + (B[i] - A[i])*t)) for i in range(3))


def w_mirror(pts):
    return [(x, -y, z) for (x, y, z) in pts]


ARM_DOWN = [(0.02, 0.40, 1.22), (0.08, 0.66, 0.98), (0.14, 0.64, 0.74)]
ARM_OUT = [(0.02, 0.40, 1.24), (0.06, 0.74, 1.14), (0.14, 0.96, 1.06)]
ARM_UP = [(0.02, 0.40, 1.24), (0.06, 0.70, 1.45), (0.10, 0.74, 1.86)]
ARM_WAVE = [(0.02, 0.40, 1.24), (0.12, 0.80, 1.36), (0.18, 0.88, 1.76)]
ARM_FIST = [(0.02, 0.40, 1.24), (0.22, 0.68, 1.16), (0.40, 0.52, 1.38)]


def w_cast(N, seed, arm_l=None, arm_r=None, head=None, face=None, ear=None, skin=None, body=None, eyes=None, acc=()):
    wo, fa, ho, ac = FLOCK_COL[N]
    arm_l = arm_l or ARM_DOWN
    C = dict(seed=seed, pos=(0, 0, 0), yaw=0.0, wild=True,
             wool=[wo, w_mix(wo, '#FFFFFF', 0.22), w_mix(wo, '#FFFFFF', 0.10), w_mix(wo, fa, 0.06)],
             skin=dict(base=fa, muzzle=w_mix(fa, wo, 0.30), nose=w_mix(fa, '#000000', 0.50), lip=w_mix(fa, ac, 0.35),
                       earin=w_mix(ac, '#FFFFFF', 0.25), hoof=w_mix(fa, '#000000', 0.50), limb=fa,
                       blush=ac, blush_k=0.18, rough=0.40, sheen=0.45, sss=0.05),
             body=dict(torso_n=96, puff_r=(0.12, 0.17), curl_n=150, curl_r=(0.055, 0.085),
                       arm_l=arm_l, arm_r=arm_r or w_mirror(arm_l)),
             head=dict(pos=(0.12, 0.0, 1.72), rot=(0.0, -0.04, 0.0), k=1.05,
                       head_r=(0.46, 0.43, 0.49), snout_dir=(1.0, 0.0, -0.28), snout_amt=0.32, snout_w=0.50, snout_p=2.2,
                       face=dict(m_dir=(1.0, 0.0, -0.60), m_w=0.24, m_h=0.21, m_tc=0.08, m_dip=0.04, m_depth=0.22,
                                 teeth_n=7, teeth_u=0.66, tooth_h=0.066, tongue='in', tongue_sz=(0.15, 0.11, 0.05),
                                 nose_dir=(1.0, 0.0, -0.02), nose_h=(0.034, 0.070, 0.042), nose_taper=0.5, nostril_k=0.6,
                                 philtrum=False),
                       ear=dict(pos=(0.0, 0.44, 0.10), dir=(0.05, 1.0, -0.25), inner=(1.0, 0.0, 0.5), L=0.42, W=0.12, T=0.04, cup=0.5),
                       crown_n=240, crown_zmin=0.08, crown_fx=0.24, crown_fz=0.60, crown_r=(0.085, 0.12),
                       forelock=[((0.55, 0.0, 0.83), 0.12)]),
             acc=[])
    if head: C['head'].update(head)
    if face: C['head']['face'].update(face)
    if ear: C['head']['ear'].update(ear)
    if skin: C['skin'].update(skin)
    if body: C['body'].update(body)
    ev = dict(iris=ac, rim=w_mix(fa, '#000000', 0.30))
    if eyes: ev.update(eyes)
    # curls over the back of the head too: the chase camera sees it all game long
    C['acc'] = [('w_eyes', ev), ('acc_backwool', dict(zmin=-0.45, seed=seed + 7))] + list(acc)
    return C


# ---- shared pieces

def w_surface(ctx, d):
    """Point and normal on the head along a head-local direction."""
    d = Vector(d).normalized()
    loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
    return loc, nrm.normalized()


def w_solid(o, thick, offset=0.0):
    md = o.modifiers.new('solid', 'SOLIDIFY'); md.thickness = thick; md.offset = offset; md.use_even_offset = True
    return o


def w_eyes(ctx, iris='#2BB8FF', rim='#222222', gx=0.175, gz=0.15, R=0.13, out=0.38, look=(1.0, -0.06, 0.08),
           lid=0.0, lid_tilt=0.0, iris_ang=0.72, pupil_ang=0.38, lash='#141018'):
    """Big glossy eyes, both irises one colour and looking at you, with optional upper lids
    (lid = how far they close, lid_tilt > 0 for a determined look, < 0 for a sleepy one)."""
    lx, ly, lz = look
    acc_eyes(ctx, gx=gx, gz=gz, R=R, out=out, irisL=iris, irisR=iris, lookL=(lx, ly, lz), lookR=(lx, -ly, lz),
             iris_ang=iris_ang, pupil_ang=pupil_ang, rim=rim, rim_r=0.016)
    if lid <= 0.0:
        return
    H, coll, bvh, pfx, M = ctx['H'], ctx['coll'], ctx['bvh'], ctx['pfx'], ctx['M']
    ml = f2_mat(pfx + ' Lash', lash, rough=0.4)
    for s in (1, -1):
        tag = 'L' if s > 0 else 'R'
        loc, nrm, idx, dist = bvh.ray_cast(Vector((3.0, s*gx, gz)), Vector((-1, 0, 0)), 6.0)
        nrm = nrm.normalized()
        C = loc + nrm*(R*out)
        g = (Quaternion(nrm, s*lid_tilt) @ Vector((0, 0, 1))).normalized()
        ang = math.acos(max(-1.0, min(1.0, 1.0 - 2.0*lid)))
        RL = R*1.045
        lb = bmesh.new(); c_sphere_cap(lb, C, RL, g, ang, rings=10, seg=48)
        bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
        for f in lb.faces:
            if f.normal.dot(f.calc_center_median() - C) < 0:
                f.normal_flip()
        f2_obj(pfx + ' Eyelid ' + tag, lb, [M['face']], H, coll)
        rb = bmesh.new()
        globals()['add_torus'](rb, c_frame_m4(C + g*(RL*math.cos(ang)), g), RL*math.sin(ang), 0.012, 48, 8)
        f2_obj(pfx + ' Lash ' + tag, rb, [ml], H, coll)


def w_grid(bm, rows):
    """Quads between rows of vertices (a list of equal-length lists of Vectors)."""
    vv = [[bm.verts.new(p) for p in r] for r in rows]
    for i in range(len(vv) - 1):
        for j in range(len(vv[i]) - 1):
            bm.faces.new((vv[i][j], vv[i][j + 1], vv[i + 1][j + 1], vv[i + 1][j]))
    return vv


def w_shard(bm, base, D, L, r, seg=6, tip=0.30, hint=Vector((0.3, 0.7, 0.2))):
    """A crystal: a six-sided prism with a pointed tip, standing on base along D."""
    c_lathe(bm, [(0.0, 0.0), (0.0, r*0.82), (L*(1.0 - tip), r), (L, 0.0)], seg, c_frame_m4(base, D, hint))


def w_speckle(ctx, n=36, colors=('#FFFFFF',), size=0.04, seed=5, include_head=True, front_bias=0.3, es=1.2, name='Stars'):
    """Little star shapes on the wool (the sprinkles' method, stars only, glowing)."""
    pfx, coll = ctx['pfx'], ctx['coll']
    rnd = random.Random(seed)
    m = c_glossy(pfx + ' ' + name, colors[0], rough=0.2, coat=0.6, emit=colors[0], es=es)
    star = c_poly('star', r2=0.45, round=0)
    targets = [ctx['body']['wool']]
    hw = bpy.data.objects.get(pfx + ' Head wool')
    if include_head and hw is not None:
        targets.append(hw)
    for ti, tgt in enumerate(targets):
        me = tgt.data
        bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        cen = sum((v.co for v in me.vertices), Vector())/len(me.vertices)
        bm = bmesh.new()
        cnt = n if ti == 0 else max(4, n//4); placed = 0; tries = 0
        while placed < cnt and tries < cnt*20:
            tries += 1
            d = Vector((rnd.gauss(front_bias, 0.7), rnd.gauss(0, 0.7), rnd.gauss(0.1, 0.6))).normalized()
            loc, nrm, idx, dist = bvh.ray_cast(cen + d*3.0, -d, 6.0)
            if loc is None: continue
            nrm = nrm.normalized(); t1 = nrm.orthogonal().normalized(); a = rnd.uniform(0, 2*math.pi)
            U = (t1*math.cos(a) + nrm.cross(t1)*math.sin(a)).normalized(); V = nrm.cross(U).normalized()
            sz = size*rnd.uniform(0.7, 1.3)
            c_prism(bm, [(u*sz, v*sz) for u, v in star], sz*0.4, loc + nrm*(sz*0.3), U, V, nrm)
            placed += 1
        o = f2_obj(pfx + ' ' + name + ' ' + str(ti), bm, [m], tgt.parent, coll)
        c_sharp(o, 30)


# ---- the looks

def w_lobe(bm, C, A, B, T, L, h, t, seg=28, rings=18):
    r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    for v in r['verts']:
        x, y, z = v.co.x, v.co.y, v.co.z
        u = (x + 1.0)*0.5; k = 0.40 + 0.60*u
        v.co = C + A*(u*L) + B*(y*h*k) + T*(z*t*k)


def w_lobe_pt(C, A, B, T, L, h, t, x, y):
    z = math.sqrt(max(0.0, 1.0 - x*x - y*y))
    u = (x + 1.0)*0.5; k = 0.40 + 0.60*u
    return C + A*(u*L) + B*(y*h*k) + T*(z*t*k), T


def acc_bow(ctx, color='#F51F74', dots='#FFFFFF', d=(0.05, 0.46, 0.89), size=0.30, lift=0.12, rise=0.35):
    """Bonbon: a big glossy candy bow with polka dots on the top of the head."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = w_surface(ctx, d)
    C = P + Nn*lift
    X = Vector((1, 0, 0))
    A = Nn.cross(X).normalized()
    T = (X - A*X.dot(A)).normalized()
    B = T.cross(A).normalized()
    if B.dot(Nn) < 0: B = -B; T = -T
    bb, kb, db = bmesh.new(), bmesh.new(), bmesh.new()
    L, h, t = size*1.15, size*0.62, size*0.34
    for sg in (1, -1):
        A1 = (A*sg*math.cos(rise) + B*math.sin(rise)).normalized()
        B1 = T.cross(A1).normalized()
        if B1.dot(B) < 0: B1 = -B1
        w_lobe(bb, C, A1, B1, T, L, h, t)
        # polka dots: flattened spheres on the front of each loop
        for (x, y) in ((0.55, 0.15), (0.20, -0.32), (0.08, 0.40), (-0.22, -0.02), (0.66, -0.42)):
            p, nn = w_lobe_pt(C, A1, B1, T, L, h, t, x, y)
            r = bmesh.ops.create_uvsphere(db, u_segments=14, v_segments=8, radius=1.0)
            for v in r['verts']:
                q = v.co.copy()
                v.co = p + A1*(q.x*size*0.085) + B1*(q.y*size*0.085) + T*(q.z*size*0.022)
    r = bmesh.ops.create_uvsphere(kb, u_segments=20, v_segments=14, radius=1.0)
    for v in r['verts']:
        q = v.co.copy()
        v.co = C + A*(q.x*size*0.22) + B*(q.y*size*0.27) + T*(q.z*size*0.24)
    for sg in (1, -1):
        pts = [C - B*(size*0.12) + T*(size*0.05), C + A*(sg*size*0.18) - B*(size*0.55) + T*(size*0.09),
               C + A*(sg*size*0.34) - B*(size*0.95) + T*(size*0.06)]
        path = globals()['catmull_open'](pts, 6)
        w_ribbon(kb, path, [size*(0.20 + 0.10*i/(len(path) - 1)) for i in range(len(path))], size*0.05, A)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:]); bmesh.ops.recalc_face_normals(kb, faces=kb.faces[:])
    bmesh.ops.recalc_face_normals(db, faces=db.faces[:])
    f2_obj(pfx + ' Bow', bb, [c_glossy(pfx + ' Bow', color, rough=0.26, coat=0.7)], H, coll)
    f2_obj(pfx + ' Bow knot', kb, [c_glossy(pfx + ' Bow knot', w_mix(color, '#000000', 0.12), rough=0.28, coat=0.7)], H, coll)
    f2_obj(pfx + ' Bow dots', db, [c_glossy(pfx + ' Bow dots', dots, rough=0.26, coat=0.7)], H, coll)


def w_ribbon(bm, pts, widths, thick, side_hint):
    n = len(pts); rows = []
    for i, p in enumerate(pts):
        Tg = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        S = (side_hint - Tg*side_hint.dot(Tg)).normalized()
        Nr = Tg.cross(S).normalized()
        w = widths[i]
        rows.append([bm.verts.new(p + S*w*0.5 + Nr*thick*0.5), bm.verts.new(p - S*w*0.5 + Nr*thick*0.5),
                     bm.verts.new(p - S*w*0.5 - Nr*thick*0.5), bm.verts.new(p + S*w*0.5 - Nr*thick*0.5)])
    for i in range(n - 1):
        a, b = rows[i], rows[i + 1]
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(list(reversed(rows[0]))); bm.faces.new(rows[-1])


def acc_ice_crown(ctx, col='#C9F6FF', deep='#4FB6FF', n=7, ring=0.62, L=(0.30, 0.48), r=(0.058, 0.082), seed=21):
    """Sleet: a crown of ice crystals growing out of the wool."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    rnd = random.Random(seed)
    b1, b2 = bmesh.new(), bmesh.new()
    items = [((0.02, 0.0, 1.0), 0.60, 0.095)]
    for k in range(n):
        a = 2*math.pi*k/n + 0.45
        items.append(((math.cos(a)*ring, math.sin(a)*ring, 1.0), rnd.uniform(*L), rnd.uniform(*r)))
    for i, (d, Ls, rs) in enumerate(items):
        P, Nn = w_surface(ctx, d)
        D = (Nn*0.55 + Vector(d).normalized()*0.45 + Vector((0, 0, 0.35))).normalized()
        w_shard(b1 if i % 2 == 0 else b2, P - Nn*0.02, D, Ls + 0.08, rs)
        if i > 0 and rnd.random() < 0.7:
            D2 = (D + Vector((rnd.uniform(-0.5, 0.5), rnd.uniform(-0.5, 0.5), 0.0))).normalized()
            w_shard(b2 if i % 2 == 0 else b1, P - Nn*0.01, D2, Ls*0.55 + 0.05, rs*0.65)
    o1 = f2_obj(pfx + ' Ice', b1, [c_glossy(pfx + ' Ice', col, rough=0.05, coat=1.0, emit=deep, es=0.22)], H, coll)
    o2 = f2_obj(pfx + ' Ice deep', b2, [c_glossy(pfx + ' Ice deep', w_mix(col, deep, 0.55), rough=0.05, coat=1.0, emit=deep, es=0.22)], H, coll)
    c_sharp(o1, 25); c_sharp(o2, 25)


def w_leaf(bm, base, D, S, L, W, curl=0.22, droop=0.18, ns=14, nt=8):
    Nl = D.cross(S).normalized()
    rows = []
    for i in range(ns + 1):
        s = i/ns
        w = max(0.003, W*math.sin(math.pi*s)**0.75*(1.0 - 0.2*s))
        row = []
        for j in range(nt + 1):
            t = -1.0 + 2.0*j/nt
            row.append(base + D*(s*L) + S*(t*w) + Nl*(curl*w*t*t - droop*L*s*s))
        rows.append(row)
    w_grid(bm, rows)


def acc_sprout(ctx, leaf='#43B928', stem='#2E8A1B', berry='#FF4F8B', d=(-0.08, 0.0, 1.0)):
    """Berrybud: a leafy sprout on the crown and a cluster of berries by one ear."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = w_surface(ctx, d)
    sb = bmesh.new()
    path = globals()['catmull_open']([P - Nn*0.02, P + Nn*0.16 + Vector((0.03, 0, 0)), P + Nn*0.30 + Vector((0.08, 0.02, 0.02))], 6)
    f2_sweep(sb, path, [0.032 - 0.010*i/(len(path) - 1) for i in range(len(path))], ring=12, closed=False, caps=True)
    top = path[-1]
    lb = bmesh.new()
    for (dv, sv, L, W) in (((0.55, 0.75, 0.55), (0.70, -0.55, 0.0), 0.44, 0.17), ((-0.35, -0.70, 0.62), (0.75, -0.35, 0.0), 0.38, 0.15),
                           ((0.15, 0.10, 1.0), (0.0, 1.0, 0.0), 0.26, 0.10)):
        D = Vector(dv).normalized(); S = Vector(sv); S = (S - D*S.dot(D)).normalized()
        w_leaf(lb, top - D*0.01, D, S, L, W)
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Sprout stem', sb, [f2_mat(pfx + ' Stem', stem, rough=0.45, sheen=0.2)], H, coll)
    o = f2_obj(pfx + ' Sprout leaves', lb, [c_glossy(pfx + ' Leaf', leaf, rough=0.35, coat=0.4)], H, coll)
    w_solid(o, 0.014)
    Pb, Nb = w_surface(ctx, (-0.10, 0.62, 0.60))
    cb = bmesh.new(); kb = bmesh.new()
    Ub, Vb = c_basis(Nb)
    for (u, v, rr) in ((0.0, 0.0, 0.075), (0.098, 0.045, 0.066), (0.026, 0.11, 0.068), (-0.078, 0.078, 0.060)):
        c = Pb + Nb*(0.10 + rr*0.4) + Ub*u + Vb*v
        bmesh.ops.create_uvsphere(cb, u_segments=20, v_segments=14, radius=rr, matrix=Matrix.Translation(c))
        c_prism(kb, [(x*rr*0.55, y*rr*0.55) for x, y in c_poly('star', r2=0.45, round=0)], rr*0.25, c + Nb*(rr*0.92), Ub, Vb, Nb)
    f2_obj(pfx + ' Berries', cb, [c_glossy(pfx + ' Berry', berry, rough=0.12, coat=1.0)], H, coll)
    f2_obj(pfx + ' Berry caps', kb, [f2_mat(pfx + ' Stem', stem, rough=0.45, sheen=0.2)], H, coll)


def acc_crystals(ctx, col='#C9A2FF', deep='#883DFF', seed=31):
    """Quartz: amethyst clusters on the crown and shoulders, and a faceted gem on the brow."""
    H, coll, pfx, root, BP = ctx['H'], ctx['coll'], ctx['pfx'], ctx['root'], ctx['BP']
    rnd = random.Random(seed)
    b1, b2, gb = bmesh.new(), bmesh.new(), bmesh.new()
    for i, (d, Ls, rs) in enumerate((((-0.10, 0.0, 1.0), 0.58, 0.100), ((0.10, 0.30, 0.95), 0.41, 0.078), ((-0.05, -0.32, 0.95), 0.44, 0.080),
                                     ((-0.35, 0.10, 0.90), 0.35, 0.070), ((0.18, -0.05, 0.98), 0.32, 0.062), ((-0.30, -0.22, 0.92), 0.26, 0.058))):
        P, Nn = w_surface(ctx, d)
        D = (Nn*0.5 + Vector(d).normalized()*0.5 + Vector((0, 0, 0.25))).normalized()
        w_shard(b1 if i % 2 == 0 else b2, P - Nn*0.02, D, Ls + 0.08, rs, tip=0.34)
    lift = Vector((0, 0, BP['lift']))
    sh1, sh2 = bmesh.new(), bmesh.new()
    for s in (1, -1):
        base = Vector((-0.04, s*0.40, 1.30)) + lift
        for k, (dv, Ls, rs) in enumerate((((0.05, 0.55, 0.85), 0.30, 0.064), ((-0.25, 0.70, 0.60), 0.22, 0.052), ((0.25, 0.75, 0.55), 0.18, 0.044))):
            D = Vector((dv[0], s*dv[1], dv[2])).normalized()
            w_shard(sh1 if k % 2 == 0 else sh2, base + Vector((0, s*0.04*k, -0.02*k)), D, Ls, rs, tip=0.34)
    Pg, Ng = w_surface(ctx, (0.62, 0.0, 0.62))
    c_lathe(gb, [(0.0, 0.0), (0.0, 0.066), (0.03, 0.072), (0.054, 0.045), (0.060, 0.0)], 8, c_frame_m4(Pg - Ng*0.012, Ng))
    m1 = c_glossy(pfx + ' Crystal', col, rough=0.06, coat=1.0, emit=deep, es=0.2)
    m2 = c_glossy(pfx + ' Crystal deep', w_mix(col, deep, 0.6), rough=0.06, coat=1.0, emit=deep, es=0.2)
    for nm, b, mm, par in (('Crystals', b1, m1, H), ('Crystals deep', b2, m2, H), ('Shoulder crystals', sh1, m1, root),
                           ('Shoulder crystals deep', sh2, m2, root), ('Brow gem', gb, m2, H)):
        o = f2_obj(pfx + ' ' + nm, b, [mm], par, coll); c_sharp(o, 25)


def acc_fin_crest(ctx, col='#265EC7', tip='#8FE3FF', n=22, a0=0.62, a1=-1.05, hmax=0.40, sweep=0.60):
    """Kip: a dorsal fin over the crown, cheek fins and a tail fin."""
    H, coll, pfx, root, BP = ctx['H'], ctx['coll'], ctx['pfx'], ctx['root'], ctx['BP']
    base = []
    for i in range(n + 1):
        a = a0 + (a1 - a0)*i/n
        base.append(w_surface(ctx, (math.sin(a), 0.0, math.cos(a))))
    rows = [[], [], []]
    for i, (P, Nn) in enumerate(base):
        s = i/n
        h = hmax*(math.sin(math.pi*min(1.0, s*1.08))**1.25)*(0.55 + 0.45*s)
        Tg = (base[min(n, i + 1)][0] - base[max(0, i - 1)][0]).normalized()
        for k, f in enumerate((0.0, 0.55, 1.0)):
            rows[k].append(P + Nn*(0.03 + (0.09 + h)*f) + Tg*(sweep*h*f*f))
    bm = bmesh.new(); w_grid(bm, rows)
    mg = c_mat_grad(pfx + ' Fin', [(0.0, col), (0.55, w_mix(col, tip, 0.45)), (1.0, tip)], mode='RADIAL', lo=0.50, hi=0.98, rough=0.3)
    o = f2_obj(pfx + ' Fin crest', bm, [mg], H, coll); w_solid(o, 0.026)
    cb = bmesh.new()
    for s in (1, -1):
        pts = [w_surface(ctx, (0.22 - 0.09*q, s*0.80, -0.38 + 0.03*q)) for q in range(5)]
        r3 = [[], [], []]
        for q, (P, Nn) in enumerate(pts):
            h = 0.18*math.sin(math.pi*min(1.0, q/4.0*1.1))**1.2
            for k, f in enumerate((0.0, 0.5, 1.0)):
                r3[k].append(P + Nn*(0.01 + h*f) + Vector((-0.10*f*f*(q/4.0 + 0.3), 0, 0.02*f)))
        w_grid(cb, r3)
    o = f2_obj(pfx + ' Cheek fins', cb, [mg], H, coll); w_solid(o, 0.02)
    lift = Vector((0, 0, BP['lift'])); tc = Vector(BP['tail']) + lift
    tb = bmesh.new()
    r3 = [[], [], []]
    for q in range(6):
        P = tc + Vector((-0.06 - 0.03*q, 0.0, -0.10 + 0.05*q))
        h = 0.28*math.sin(math.pi*min(1.0, q/5.0*1.05))**1.1
        for k, f in enumerate((0.0, 0.5, 1.0)):
            r3[k].append(P + Vector((-(0.06 + h)*f, 0.0, 0.10*h*f*f)))
    w_grid(tb, r3)
    mt = c_mat_grad(pfx + ' Tail fin', [(0.0, col), (1.0, tip)], mode='RADIAL', lo=0.55, hi=0.95, rough=0.3)
    o = f2_obj(pfx + ' Tail fin', tb, [mt], root, coll); w_solid(o, 0.03)


def w_flame(bm, base, D, side, L, R, wav=0.10, seg=14, n=16, ph=0.0):
    pts, rad = [], []
    for i in range(n + 1):
        s = i/n
        pts.append(base + D*(s*L) + side*(wav*L*math.sin(math.pi*1.6*s + ph)*s))
        rad.append(max(0.003, R*math.sin(math.pi*min(1.0, 0.16 + s*0.95))**0.8*(1.0 - s)**0.5))
    f2_sweep(bm, pts, rad, ring=seg, closed=False, caps=True)


def acc_flame_horns(ctx, horn='#FFD86B', cols=('#FF4A1C', '#FF9A1F', '#FFE76A'), L=0.62, R=0.11):
    """Emberhorn: golden horn stumps with three-tongued flames rising out of them, and a flame on the tail."""
    H, coll, pfx, root, BP = ctx['H'], ctx['coll'], ctx['pfx'], ctx['root'], ctx['BP']
    fb = [bmesh.new() for _ in cols]
    hb = bmesh.new()
    X = Vector((1, 0, 0))
    layers = ((1.0, 1.0, 0.0), (0.80, 0.70, 0.55), (0.55, 0.44, 0.95))

    def tongue_set(bms, b0, D, side, Ls, Rs, ph0, both=True):
        Sd = D.cross(X).normalized()
        tongues = [(D, Ls, Rs, ph0), ((D + Sd*0.60).normalized(), Ls*0.60, Rs*0.62, ph0 + 0.7), ((D - Sd*0.50).normalized(), Ls*0.52, Rs*0.58, ph0 + 1.4)]
        for ti, (Dt, Lt, Rt, ph) in enumerate(tongues):
            for k, (fl, fr, fw) in enumerate(layers):
                if k == 2 and ti > 0: continue
                for sgn in ((1, -1) if (both and k > 0) else (1,)):
                    w_flame(bms[k], b0 + X*(sgn*Rt*fw*0.5), Dt, side, Lt*fl, Rt*fr, wav=0.14, ph=ph + 0.4*k)

    for s in (1, -1):
        P, Nn = w_surface(ctx, (0.08, s*0.52, 0.85))
        D = (Nn*0.55 + Vector((0.0, s*0.25, 1.0))*0.45).normalized()
        c_lathe(hb, [(-0.03, 0.0), (-0.03, 0.088), (0.08, 0.076), (0.13, 0.056), (0.14, 0.0)], 22, c_frame_m4(P, D))
        tongue_set(fb, P + D*0.11, D, X*s, L, R, 0.0)
    lift = Vector((0, 0, BP['lift'])); tc = Vector(BP['tail']) + lift + Vector((-0.08, 0.0, 0.04))
    Dt = Vector((-0.55, 0.0, 0.85)).normalized()
    tb = [bmesh.new() for _ in cols]
    tongue_set(tb, tc, Dt, Vector((0, 1, 0)), 0.40, 0.085, 0.3)
    f2_obj(pfx + ' Horn stumps', hb, [c_glossy(pfx + ' Horn gold', horn, rough=0.22, metal=0.6, coat=0.6)], H, coll)
    for k, c in enumerate(cols):
        mf = c_glossy(pfx + ' Flame ' + str(k), c, rough=0.35, coat=0.2, emit=c, es=2.6)
        bmesh.ops.recalc_face_normals(fb[k], faces=fb[k].faces[:]); bmesh.ops.recalc_face_normals(tb[k], faces=tb[k].faces[:])
        f2_obj(pfx + ' Flame ' + str(k), fb[k], [mf], H, coll)
        f2_obj(pfx + ' Tail flame ' + str(k), tb[k], [mf], root, coll)


def acc_bee(ctx, stripe='#4A1F26', bands=((0.74, 0.88), (1.02, 1.16)), wing='#EEF8FF', edge='#5A2430', ant='#2A2A2A'):
    """Bumble: bee stripes through the wool, two pairs of wings, antennae and a little stinger."""
    H, coll, pfx, root, BP = ctx['H'], ctx['coll'], ctx['pfx'], ctx['root'], ctx['BP']
    col4 = globals()['col4']
    wool = ctx['body']['wool']; me = wool.data; lift = BP['lift']
    at = me.attributes.get('wc')
    sc = col4(stripe)
    for i, v in enumerate(me.vertices):
        z = v.co.z - lift + 0.012*math.sin(v.co.x*31.0 + v.co.y*17.0)
        if any(lo <= z <= hi for lo, hi in bands) and abs(v.co.y) < 0.62:
            at.data[i].color = sc
    lv = Vector((0, 0, lift))
    wb, eb = bmesh.new(), bmesh.new()
    for s in (1, -1):
        for (base, dv, L, W) in (((-0.30, 0.26, 1.44), (-0.30, 0.66, 0.68), 0.56, 0.21), ((-0.32, 0.30, 1.36), (-0.35, 0.88, 0.18), 0.40, 0.15)):
            B0 = Vector((base[0], s*base[1], base[2])) + lv
            D = Vector((dv[0], s*dv[1], dv[2])).normalized()
            Nw = Vector((-1.0, 0.0, 0.12)).normalized()
            S = Nw.cross(D).normalized()
            rows, outline = [], []
            ns, nt = 12, 6
            for i in range(ns + 1):
                t_ = i/ns
                w = max(0.004, W*math.sin(math.pi*t_)**0.65*(0.45 + 0.55*t_))
                rows.append([B0 + D*(t_*L) + S*(w*(-1.0 + 2.0*j/nt)) for j in range(nt + 1)])
            w_grid(wb, rows)
            outline = [r[-1] for r in rows] + [r[0] for r in reversed(rows)]
            f2_sweep(eb, outline, [0.009]*len(outline), ring=8, closed=True)
    o = f2_obj(pfx + ' Wings', wb, [c_glossy(pfx + ' Wing', wing, rough=0.08, coat=1.0)], root, coll); w_solid(o, 0.01)
    f2_obj(pfx + ' Wing edges', eb, [c_glossy(pfx + ' Wing edge', edge, rough=0.3, coat=0.5)], root, coll)
    ab = bmesh.new()
    for s in (1, -1):
        P, Nn = w_surface(ctx, (0.32, s*0.30, 0.90))
        pts = globals()['catmull_open']([P - Nn*0.02, P + Nn*0.18 + Vector((0.0, s*0.04, 0.06)), P + Vector((0.16, s*0.20, 0.44))], 6)
        f2_sweep(ab, pts, [0.017]*len(pts), ring=10, closed=False, caps=True)
        bmesh.ops.create_uvsphere(ab, u_segments=16, v_segments=10, radius=0.055, matrix=Matrix.Translation(pts[-1]))
    f2_obj(pfx + ' Antennae', ab, [c_glossy(pfx + ' Antenna', ant, rough=0.2, coat=0.8)], H, coll)
    sb = bmesh.new()
    tc = Vector(BP['tail']) + lv + Vector((-0.09, 0.0, 0.0))
    c_lathe(sb, [(0.0, 0.0), (0.0, 0.045), (0.05, 0.040), (0.13, 0.0)], 16, c_frame_m4(tc, Vector((-1.0, 0.0, -0.15))))
    f2_obj(pfx + ' Stinger', sb, [c_glossy(pfx + ' Antenna', ant, rough=0.2, coat=0.8)], root, coll)


def acc_bat_wings(ctx, membrane='#B13E9C', bone='#251C3F', scallop=0.22):
    """Velvet: bat wings from the shoulder blades, with scalloped edges."""
    coll, pfx, root, BP = ctx['coll'], ctx['pfx'], ctx['root'], ctx['BP']
    lv = Vector((0, 0, BP['lift']))
    mb, bb = bmesh.new(), bmesh.new()
    for s in (1, -1):
        A = Vector((-0.30, s*0.28, 1.40)) + lv
        tips = [A + Vector((-0.22, s*0.34, 0.62)), A + Vector((-0.30, s*0.86, 0.30)), A + Vector((-0.22, s*0.92, -0.18)), A + Vector((-0.10, s*0.55, -0.42))]
        m = 8; k = 6
        rows = []
        for sec in range(len(tips) - 1):
            a, b = tips[sec], tips[sec + 1]
            for j in range(m + (1 if sec == len(tips) - 2 else 0)):
                f = j/m
                e = a.lerp(b, f)
                e = A + (e - A)*(1.0 - scallop*math.sin(math.pi*f))
                rows.append([A.lerp(e, q/k) for q in range(k + 1)])
        w_grid(mb, rows)
        for tp in tips[:3]:
            f2_sweep(bb, [A.lerp(tp, q/6.0) for q in range(7)], [0.020 - 0.011*q/6.0 for q in range(7)], ring=10, closed=False, caps=True)
        c_lathe(bb, [(0.0, 0.0), (0.0, 0.022), (0.06, 0.0)], 10, c_frame_m4(tips[0], (tips[0] - A).normalized()))
    o = f2_obj(pfx + ' Wings', mb, [c_glossy(pfx + ' Membrane', membrane, rough=0.35, coat=0.3)], root, coll); w_solid(o, 0.012)
    f2_obj(pfx + ' Wing bones', bb, [f2_mat(pfx + ' Wing bone', bone, rough=0.4, sheen=0.3)], root, coll)


def acc_crescent(ctx, col='#FFF1B8', glow='#FFE58A', d=(0.30, 0.0, 0.95), size=0.25, lift=0.07, stars='#FFF6C9', rot=-0.55):
    """Lunelle: a glowing crescent moon on the brow and little stars in the wool."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = w_surface(ctx, d)
    dd, ri, th0 = 0.35, 0.97, math.radians(75.0)
    phi0 = math.atan2(math.sin(th0), math.cos(th0) - dd)
    poly = []
    for q in range(33):
        th = th0 + (2*math.pi - 2*th0)*q/32
        poly.append((math.cos(th), math.sin(th)))
    for q in range(33):
        ph = (2*math.pi - phi0) - (2*math.pi - 2*phi0)*q/32
        poly.append((dd + ri*math.cos(ph), ri*math.sin(ph)))
    poly = [(x*math.cos(rot) - y*math.sin(rot), x*math.sin(rot) + y*math.cos(rot)) for x, y in poly]
    X = Vector((1, 0, 0))
    Wn = (X*0.75 + Nn*0.25).normalized()
    U = Vector((0, 1, 0)); V = Wn.cross(U).normalized()
    if V.z < 0: V = -V
    C = P + Nn*lift + V*(size*0.25)
    bm = bmesh.new(); c_prism(bm, [(x*size, y*size) for x, y in poly], size*0.30, C, U, V, Wn, bevel=size*0.06, seg=2)
    o = f2_obj(pfx + ' Crescent', bm, [c_glossy(pfx + ' Moon', col, rough=0.18, coat=0.8, emit=glow, es=0.9)], H, coll)
    c_sharp(o, 40)
    sb = bmesh.new()
    st = c_poly('star', r2=0.45, round=1)
    for dv, sz in (((0.05, 0.58, 0.82), 0.075), ((-0.30, -0.50, 0.82), 0.066), ((-0.55, 0.25, 0.80), 0.058)):
        Ps, Ns = w_surface(ctx, dv)
        Us, Vs = c_basis(Ns)
        c_prism(sb, [(x*sz, y*sz) for x, y in st], sz*0.45, Ps + Ns*0.11, Us, Vs, Ns, bevel=sz*0.08, seg=1)
    o = f2_obj(pfx + ' Moon stars', sb, [c_glossy(pfx + ' Moon star', stars, rough=0.2, coat=0.6, emit=glow, es=1.2)], H, coll)
    c_sharp(o, 40)


def acc_bolt_horns(ctx, col='#FFD23F', core='#EE5627', scale=0.30, depth=0.075):
    """Jolt: lightning-bolt horns and a bolt for a tail."""
    H, coll, pfx, root, BP = ctx['H'], ctx['coll'], ctx['pfx'], ctx['root'], ctx['BP']
    poly = globals()['BOLT2D']
    cx = sum(u for u, v in poly)/len(poly); cy = sum(v for u, v in poly)/len(poly)
    inner = [((u - cx)*0.45 + cx, (v - cy)*0.45 + cy) for u, v in poly]
    bb, cb = bmesh.new(), bmesh.new()
    mb = c_glossy(pfx + ' Bolt', col, rough=0.2, coat=0.8, emit='#FFB000', es=0.7)
    mc = c_glossy(pfx + ' Bolt core', core, rough=0.25, coat=0.6, emit=core, es=0.9)
    X = Vector((1, 0, 0))
    for s in (1, -1):
        P, Nn = w_surface(ctx, (0.06, s*0.55, 0.84))
        Vb = (Nn*0.6 + Vector((0.0, s*0.35, 1.0))*0.4).normalized()
        Wn = (X - Vb*X.dot(Vb)).normalized()
        Ub = Vb.cross(Wn).normalized()
        if s < 0: Ub = -Ub
        C = P + Vb*(scale*0.80)
        c_prism(bb, [(u*scale, v*scale) for u, v in poly], depth, C, Ub, Vb, Wn, bevel=0.010, seg=2)
        c_prism(cb, [(u*scale, v*scale) for u, v in inner], depth*0.5, C + Wn*(depth*0.42), Ub, Vb, Wn)
    o = f2_obj(pfx + ' Bolt horns', bb, [mb], H, coll); c_sharp(o)
    f2_obj(pfx + ' Bolt cores', cb, [mc], H, coll)
    lv = Vector((0, 0, BP['lift'])); tc = Vector(BP['tail']) + lv + Vector((-0.10, 0.0, 0.10))
    tb, tcb = bmesh.new(), bmesh.new()
    Vt = Vector((-0.55, 0.0, 0.84)).normalized(); Wt = Vector((0, 1, 0)); Ut = Vt.cross(Wt).normalized()
    c_prism(tb, [(u*scale*0.85, v*scale*0.85) for u, v in poly], depth, tc + Vt*(scale*0.6), Ut, Vt, Wt, bevel=0.010, seg=2)
    for sgn in (1, -1):
        c_prism(tcb, [(u*scale*0.85, v*scale*0.85) for u, v in inner], depth*0.5, tc + Vt*(scale*0.6) + Wt*(sgn*depth*0.42), Ut, Vt, Wt)
    o = f2_obj(pfx + ' Bolt tail', tb, [mb], root, coll); c_sharp(o)
    f2_obj(pfx + ' Bolt tail core', tcb, [mc], root, coll)


def w_branch(bm, P0, D, L, r0, depth, rnd, side):
    n = 7
    bend = (side*0.18 + Vector((0, 0, 0.10)))
    pts = [P0 + D*(L*i/n) + bend*(L*(i/n)**2) for i in range(n + 1)]
    rad = [r0*(1.0 - 0.45*i/n) for i in range(n + 1)]
    f2_sweep(bm, pts, rad, ring=12, closed=False, caps=True)
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=rad[-1]*1.25, matrix=Matrix.Translation(pts[-1]))
    if depth <= 0:
        return
    for f, ang in ((0.45, 0.85), (0.72, -0.75)):
        i = int(n*f)
        Tg = (pts[i + 1] - pts[i]).normalized()
        Dn = (Quaternion(side if side.length > 0 else Vector((1, 0, 0)), ang*rnd.uniform(0.8, 1.2)) @ Tg).normalized()
        w_branch(bm, pts[i], Dn, L*rnd.uniform(0.45, 0.6), rad[i]*0.78, depth - 1, rnd, side)


def acc_coral(ctx, col='#F84D85', tip='#FFC6D8', shell='#FFE9DC', seed=41):
    """Coraline: branching coral antlers and a scallop-shell clip."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    rnd = random.Random(seed)
    bm = bmesh.new()
    for s in (1, -1):
        P, Nn = w_surface(ctx, (0.0, s*0.50, 0.86))
        D = (Nn*0.5 + Vector((0.0, s*0.30, 1.0))*0.5).normalized()
        w_branch(bm, P - Nn*0.03, D, 0.48, 0.052, 2, rnd, Vector((1.0, 0.0, 0.0)) if s > 0 else Vector((-1.0, 0.0, 0.0)))
    mg = c_mat_grad(pfx + ' Coral', [(0.0, w_mix(col, '#7A1030', 0.25)), (0.45, col), (1.0, tip)], mode='RADIAL', lo=0.48, hi=0.98, rough=0.42)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Coral', bm, [mg], H, coll)
    Pc, Nc = w_surface(ctx, (-0.08, -0.66, 0.55))
    Uc, Vc = c_basis(Nc)
    Rr = 0.10; rows = []
    for i in range(9):
        r = Rr*max(0.04, i/8)
        row = []
        for j in range(25):
            th = -1.15 + 2.3*j/24
            z = 0.30*Rr*math.sqrt(max(0.0, 1.0 - (r/Rr)**2))*0.6 + 0.012*(r/Rr)*math.cos(9*th)
            row.append(Pc + Nc*(0.09 + z) + Vc*(r*math.cos(th) - Rr*0.45) + Uc*(r*math.sin(th)))
        rows.append(row)
    sb = bmesh.new(); w_grid(sb, rows)
    o = f2_obj(pfx + ' Shell', sb, [c_glossy(pfx + ' Shell', shell, rough=0.3, coat=0.7)], H, coll); w_solid(o, 0.012)


def acc_orbit(ctx, col='#42F9FC', planet='#FF7AC6', planet2='#FFD23F', R=0.60, tilt=(0.12, 0.30, 1.0), cz=0.52):
    """Supernova: a glowing orbit ring with two little planets and a star circling the crown."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    ax = Vector(tilt).normalized(); C = Vector((0.0, 0.0, cz))
    M4 = c_frame_m4(C, ax)
    rb = bmesh.new(); globals()['add_torus'](rb, M4, R, 0.028, 128, 12)
    f2_obj(pfx + ' Orbit', rb, [c_glossy(pfx + ' Orbit', col, rough=0.15, coat=0.6, emit=col, es=2.0)], H, coll)
    pb, p2b, sb = bmesh.new(), bmesh.new(), bmesh.new()
    def on_ring(a):
        return M4 @ Vector((R*math.cos(a), R*math.sin(a), 0.0))
    bmesh.ops.create_uvsphere(pb, u_segments=24, v_segments=16, radius=0.095, matrix=Matrix.Translation(on_ring(math.radians(35))))
    c2 = on_ring(math.radians(205))
    bmesh.ops.create_uvsphere(p2b, u_segments=20, v_segments=14, radius=0.066, matrix=Matrix.Translation(c2))
    globals()['add_torus'](p2b, c_frame_m4(c2, Vector((0.4, -0.3, 1.0))), 0.11, 0.010, 48, 8)
    st = c_poly('star', r2=0.42, round=0)
    for a, sz in ((115, 0.08), (300, 0.07)):
        cs = on_ring(math.radians(a))
        Ws = (cs - C).normalized(); Us, Vs = c_basis(Ws)
        c_prism(sb, [(x*sz, y*sz) for x, y in st], sz*0.4, cs, Us, Vs, Ws)
    f2_obj(pfx + ' Planet', pb, [c_glossy(pfx + ' Planet', planet, rough=0.25, coat=0.7, emit=planet, es=0.35)], H, coll)
    f2_obj(pfx + ' Planet 2', p2b, [c_glossy(pfx + ' Planet 2', planet2, rough=0.25, coat=0.7, emit=planet2, es=0.35)], H, coll)
    o = f2_obj(pfx + ' Orbit stars', sb, [c_glossy(pfx + ' Orbit star', '#FFFFFF', rough=0.2, coat=0.6, emit='#FFFFFF', es=2.5)], H, coll)
    c_sharp(o, 30)


# ---- the twelve

CAST['Bonbon'] = w_cast('Bonbon', 101, arm_l=ARM_WAVE, arm_r=w_mirror(ARM_DOWN), head=dict(rot=(0.12, -0.04, 0.04)),
                        face=dict(tongue='out', tongue_side=0.30, tongue_out_len=0.17, tongue_out_w=0.070, teeth_n=6),
                        acc=[('acc_bow', dict()),
                             ('acc_sprinkles', dict(n=40, colors=('#FFFFFF', '#FF4FA3', '#7CF2B8', '#FFD23F', '#6FD6FF'), size=0.034, seed=13))])
CAST['Sleet'] = w_cast('Sleet', 102, eyes=dict(iris='#2FA2FF'),
                       acc=[('acc_ice_crown', dict()),
                            ('acc_sprinkles', dict(n=26, colors=('#FFFFFF', '#E6FAFF', '#C4EEFF'), size=0.03, seed=17))])
CAST['Berrybud'] = w_cast('Berrybud', 103, arm_r=w_mirror(ARM_WAVE), arm_l=ARM_DOWN, head=dict(rot=(-0.06, -0.04, -0.04)),
                          acc=[('acc_sprout', dict())])
CAST['Quartz'] = w_cast('Quartz', 104, eyes=dict(iris='#9B57FF'), acc=[('acc_crystals', dict())])
CAST['Kip'] = w_cast('Kip', 105, arm_l=ARM_OUT, head=dict(rot=(-0.08, -0.03, 0.05)), eyes=dict(iris='#2B86E8'),
                     acc=[('acc_fin_crest', dict())])
CAST['Emberhorn'] = w_cast('Emberhorn', 106, arm_l=ARM_FIST, eyes=dict(iris='#FF9A1F'),
                           face=dict(m_w=0.26, m_h=0.23, fangs=True, fang_u=0.80, fang_len=0.06, fang_r=0.02),
                           acc=[('acc_flame_horns', dict())])
CAST['Bumble'] = w_cast('Bumble', 107, eyes=dict(iris='#FFB627'), acc=[('acc_bee', dict())])
CAST['Velvet'] = w_cast('Velvet', 108, head=dict(rot=(0.0, 0.03, 0.0)), eyes=dict(lid=0.16, lid_tilt=-0.10),
                        face=dict(m_w=0.21, m_h=0.17, teeth_n=0, fangs=True, fang_u=0.62, fang_len=0.085, fang_r=0.024),
                        ear=dict(pos=(0.0, 0.36, 0.30), dir=(-0.05, 0.62, 0.78), inner=(1.0, 0.0, 0.2), L=0.50, W=0.17, cup=0.65),
                        acc=[('acc_bat_wings', dict())])
CAST['Lunelle'] = w_cast('Lunelle', 109, head=dict(rot=(0.10, -0.05, 0.0)), eyes=dict(lid=0.26, lid_tilt=-0.06),
                         face=dict(m_w=0.19, m_h=0.15, teeth_n=5), acc=[('acc_crescent', dict())])
CAST['Jolt'] = w_cast('Jolt', 110, arm_r=w_mirror(ARM_UP), arm_l=ARM_DOWN, head=dict(rot=(-0.06, -0.08, -0.06)),
                      eyes=dict(iris='#FF8A1F'), face=dict(m_w=0.26, m_h=0.23),
                      acc=[('acc_bolt_horns', dict())])
CAST['Coraline'] = w_cast('Coraline', 111, arm_l=ARM_WAVE, arm_r=w_mirror(ARM_DOWN), acc=[('acc_coral', dict())])
CAST['Supernova'] = w_cast('Supernova', 112, arm_l=ARM_UP, eyes=dict(iris='#42F9FC'),
                           acc=[('acc_orbit', dict()),
                                ('w_speckle', dict(n=34, colors=('#FFFFFF',), size=0.042, seed=23, es=1.5))])
for _N in FLOCK:
    PED_COL[_N] = w_mix(FLOCK_COL[_N][0], '#FFFFFF', 0.35)


# ---- staging, shots and export

def w_pos(N):
    row, y = FLOCK_SLOT[N]
    x = -STAGE['arc']*y*y - (FLOCK_STAGE['back'] if row else 0.0)
    z = FLOCK_STAGE['ped_back'] if row else FLOCK_STAGE['ped']
    cam = Vector(FLOCK_STAGE['cam'])
    yaw = math.atan2(cam.y - y, cam.x - x) - 0.08*math.copysign(1.0, y)*min(1.0, abs(y)/5.0)
    return (x, y, z), yaw


def w_build(names=None):
    out = {}
    for N in FLOCK:
        if names and N not in names: continue
        t0 = time.time()
        pos, yaw = w_pos(N)
        C = CAST[N]; C['pos'] = pos; C['yaw'] = yaw
        c_build_char(N, C)
        c_stage_ped(N, pos, PED_COL[N])
        out[N] = round(time.time() - t0, 1)
    return out


def w_is(o, names):
    nm = o.name
    return any(nm == 'FFH C ' + N or nm.startswith('FFH C ' + N + ' ') or nm in ('FFH Stage Ped ' + N, 'FFH Stage Ped ring ' + N) for N in names)


def w_show(group='flock'):
    """Show the Wild Flock or the starters on the stage (they share it)."""
    starters = [n for n, _ in LINEUP]
    on, off = (FLOCK, starters) if group == 'flock' else (starters, FLOCK)
    for o in bpy.data.collections[CAST_COLL].objects:
        if w_is(o, off):
            o.hide_render = True; o.hide_viewport = True
        elif w_is(o, on):
            o.hide_render = False; o.hide_viewport = False


def w_cam():
    sc, coll = c_scene()
    cam = bpy.data.objects.get('FFH Cam Flock')
    if cam is None:
        cam = bpy.data.objects.new('FFH Cam Flock', bpy.data.cameras.new('FFH Cam Flock')); coll.objects.link(cam)
    cam.location = FLOCK_STAGE['cam']
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = (Vector(FLOCK_STAGE['tgt']) - Vector(FLOCK_STAGE['cam'])).to_track_quat('-Z', 'Y')
    cam.data.lens = FLOCK_STAGE['lens']; cam.data.clip_end = 200.0; cam.data.dof.use_dof = False
    return cam


def w_lineup_shot(fname, pct=50, samples=64, res=(1920, 1080)):
    sc = bpy.data.scenes[CAST_SCN]
    w_show('flock')
    try:
        cam = w_cam()
        return c_render(sc, fname, pct=pct, samples=samples, cam=cam.name, res=res)
    finally:
        sc.camera = bpy.data.objects['FFH Cam Lineup']


W_ZC = {}


def w_portraits(names, ver='v1', samples=128, pct=100):
    sc = bpy.data.scenes[CAST_SCN]
    out = {}
    try:
        for N in names:
            c_portrait_solo(N)
            cam = c_portrait_cam(N, dist=6.0, lens=72.0, fstop=2.0, zc=W_ZC.get(N, 1.62))
            out[N] = c_render(sc, 'fleecefall-portrait-%s-%s.png' % (N.lower(), ver), pct=pct, samples=samples, cam=cam.name, res=(1080, 1350))['secs']
    finally:
        c_stage_show_all(); w_show('flock')
        sc.camera = bpy.data.objects['FFH Cam Lineup']
    return out


# The game versions leave out the tail pieces that sit where the twin-rocket pack goes
# (run before g_export_game for these two).
GAME_DROP['Emberhorn'] = (' Tail flame',)
GAME_DROP['Jolt'] = (' Bolt tail',)
