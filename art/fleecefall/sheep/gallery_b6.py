# ---- part 31: gallery batch 6, numbers 71 to 80: heroes and adventurers, the pilots earned by
# medals, ranks and the Stage. Load after gallery.py and gallery_b2.py to gallery_b5.py: it
# builds on their helpers. Wool, face and accent colours follow sheepLooks in
# fleecefall/src/models.js through ga_add, like the batches before. This batch is the most
# dressed of the gallery: wrap robes, sashes, capes, hats, armour. Each pilot keeps what it
# wears and holds in the game, Zephyr's leaf glider included; the set pieces round them (mist,
# petals, a galaxy, a moth and a flying page) are for the stills. Its deep colours (navy, plum,
# dark faces) have lighter game colours, which the export builds in (GA_GAME_COL, at the end).

ga_add(6, [('Kiri', 'kiri', '#8A8494', '#5A5262', '#3A3440'),
           ('Tsubaki', 'tsubaki', '#FFB0C8', '#F7D9BC', '#D8203A'),
           ('Sumi', 'sumi', '#F4F2EE', '#F7D9BC', '#2A2228'),
           ('Ryoku', 'ryoku', '#6A8A2A', '#F3CFA8', '#3FD77A'),
           ('Lotus', 'lotus', '#FFF4E6', '#B8A0D8', '#FF8AB8'),
           ('Orion', 'orion', '#6A6278', '#F3D2C4', '#1E1830'),
           ('Fernwick', 'fernwick', '#FFF0D4', '#F7D9BC', '#6A8A2A'),
           ('Iona', 'iona', '#FFC8D8', '#6B4A3A', '#E89AB0'),
           ('Morel', 'morel', '#C8A8F0', '#F7D9BC', '#F2C640'),
           ('Zephyr', 'zephyr', '#FFF0DC', '#F7D9BC', '#3FA84A')])


# ---- shared helpers: bands of cloth, tassels, smooth manes, gowns with a shaped hem, sashes,
# billowing trousers, ear tips, motifs laid on a garment

def ga_band(bm, pts, widths, thick, side, mat_of=None):
    """A flat band of cloth along a path (w_ribbon with more say): `side` is the direction its
    width lies in, a vector or a function of the way along (0 to 1), so a band can twist as it
    flies; mat_of(i, n) gives the material index of segment i of n."""
    n = len(pts); rows = []
    for i, p in enumerate(pts):
        Tg = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        sh = side(i/(n - 1.0)) if callable(side) else side
        S = sh - Tg*sh.dot(Tg)
        if S.length < 1e-5:
            S = Tg.orthogonal()
        S.normalize()
        Nr = Tg.cross(S).normalized()
        w = widths[i]; h = thick*0.5
        rows.append([bm.verts.new(p + S*w*0.5 + Nr*h), bm.verts.new(p - S*w*0.5 + Nr*h),
                     bm.verts.new(p - S*w*0.5 - Nr*h), bm.verts.new(p + S*w*0.5 - Nr*h)])
    for i in range(n - 1):
        a, b = rows[i], rows[i + 1]
        mi = mat_of(i, n - 1) if mat_of else 0
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k])).material_index = mi
    f0 = bm.faces.new(list(reversed(rows[0]))); f1 = bm.faces.new(rows[-1])
    if mat_of:
        f0.material_index = mat_of(0, n - 1); f1.material_index = mat_of(n - 2, n - 1)


def ga_tail_widths(m, w, lead=0.16, end=0.14, end_k=0.5):
    """Widths for a flying tail of cloth of m points: it opens out of the knot over `lead` of its
    length and draws in a little over the last `end`, so it finishes soft, not cut square."""
    out = []
    for i in range(m):
        t = i/(m - 1.0)
        a = 0.45 + 0.55*min(1.0, t/lead)
        b = 1.0 if t < 1.0 - end else 1.0 - (1.0 - end_k)*((t - (1.0 - end))/end)**1.5
        out.append(w*a*b)
    return out


def ga_tassel(bm, P, D, L=0.11, R=0.034, seg=12):
    """A tassel hanging from P along D: a bound head and a skirt of threads with a rounded end."""
    c_lathe(bm, [(0.0, 0.0), (0.0, R*0.50), (L*0.12, R*0.64), (L*0.24, R*0.50), (L*0.31, R*0.66), (L*0.88, R),
                 (L*0.97, R*0.86), (L, R*0.5), (L, 0.0)], seg, c_frame_m4(P, D))


def ga_lock(bm, path, wa, wb, ctr=Vector((0, 0, 0)), mi=0, ring=12):
    """A lock of hair along a path: a flattened tube, wa wide and wb thick at each point, lying
    flat against the head (its thickness points away from ctr), with rounded ends."""
    n = len(path); rings = []; S_prev = None
    for i in range(n):
        Tg = (path[min(n - 1, i + 1)] - path[max(0, i - 1)]).normalized()
        Nh = (path[i] - ctr)
        S = Tg.cross(Nh)
        if S.length < 1e-4:
            S = S_prev if S_prev is not None else Tg.orthogonal()
        S = S.normalized()
        if S_prev is not None and S.dot(S_prev) < 0:
            S = -S
        S_prev = S
        Nr = S.cross(Tg).normalized()
        rings.append([bm.verts.new(path[i] + S*(math.cos(TAU*k/ring)*wa[i]) + Nr*(math.sin(TAU*k/ring)*wb[i])) for k in range(ring)])
    fs = []
    for a_, b_ in zip(rings[:-1], rings[1:]):
        for k in range(ring):
            fs.append(bm.faces.new((a_[k], a_[(k + 1) % ring], b_[(k + 1) % ring], b_[k])))
    T0 = (path[1] - path[0]).normalized(); T1 = (path[-1] - path[-2]).normalized()
    c0 = bm.verts.new(path[0] - T0*wb[0]*0.5); c1 = bm.verts.new(path[-1] + T1*wb[-1]*0.9)
    for k in range(ring):
        fs.append(bm.faces.new((c0, rings[0][(k + 1) % ring], rings[0][k])))
        fs.append(bm.faces.new((c1, rings[-1][k], rings[-1][(k + 1) % ring])))
    for f in fs:
        f.material_index = mi; f.smooth = True
    return fs


def acc_mane(ctx, locks, colors=('#F6F0FB', '#DCCFF0'), w=0.11, flat=0.42, name='Mane', ring=12, rough=0.46, taper=0.55):
    """Swept hair in broad smooth locks that lie on the head like roof tiles and hang free past
    it. Each lock is (keys, width, tone[, flatness]). A key (x, y, z, lift) is a point on the
    head along that direction, lifted off the scalp; a key (x, y, z) is a point in the head's
    own space, for the part that hangs or flies free. A lock is fullest a third of the way along
    and narrows to a rounded end, never a point."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for lk in locks:
        keys, k = lk[0], lk[1]
        mi = lk[2] if len(lk) > 2 else 0
        fl = lk[3] if len(lk) > 3 else flat
        pts = []
        for q in keys:
            if len(q) == 4:
                pts.append(ga_head_pt(ctx, q[:3], q[3])[0])
            else:
                pts.append(Vector(q))
        path = catmull_open(pts, 8)
        n = len(path)
        wa = []
        for i in range(n):
            t = i/(n - 1.0)
            body = (0.72 + 0.28*math.sin(math.pi*min(1.0, 0.10 + 0.95*t)))*(1.0 - taper*t**1.5)
            if t > 0.90:
                body *= math.sqrt(max(0.05, 1.0 - ((t - 0.90)/0.10)**2*0.75))
            wa.append(w*k*body)
        ga_lock(bm, path, wa, [max(0.022, x*fl) for x in wa], mi=mi, ring=ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mats = [c_add_bump(f2_mat(pfx + ' ' + name + ('' if i == 0 else ' %d' % i), c, rough=rough, sheen=0.5, coat=0.12, coat_r=0.35),
                       scale=34.0, strength=0.10, dist=0.002) for i, c in enumerate(colors)]
    f2_obj(pfx + ' ' + name, bm, mats, H, coll)


def ga_gown(ctx, name, mats, hem, top_z, pad=0.12, flare=0.06, se=2.4, shoulder=0.80, rows=30, cols=112, thick=0.03,
            open_fn=None, ridge=None, mat_fn=None, hem_lo=None):
    """A garment round the torso whose hem can rise and dip: hem is a height or a function of the
    angle round the body (0 at the front). Like ga_shell otherwise: open_fn(z) is the half-angle
    of a front opening, ridge(z, ph) adds to the radius (folds), mat_fn(i, j, z, ph) picks a
    material. Returns the object, its point function spt(z, ph, extra, lift) and its hem row."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    hf = hem if callable(hem) else (lambda ph: hem)
    lo = hem_lo if hem_lo is not None else min(hf(TAU*k/72.0) for k in range(72))
    radii, spt = c_coat_shape(BP, lo, top_z, pad, flare, se, shoulder)
    rings = []; zs = []; phs = []
    n = cols if not open_fn else cols + 1
    for i in range(rows + 1):
        row = []; prow = []; zrow = []
        for j in range(n):
            if open_fn:
                # the opening is read at the height this column would have with a level hem
                zref = lo + (top_z - lo)*i/rows
                a = open_fn(zref)
                ph = a + (TAU - 2*a)*j/cols
            else:
                ph = TAU*j/cols
            z = hf(ph) + (top_z - hf(ph))*i/rows
            ex = ridge(z, ph) if ridge else 0.0
            row.append(spt(z, ph, ex, lift)); prow.append(ph); zrow.append(z)
        rings.append(row); zs.append(zrow); phs.append(prow)
    bm = bmesh.new(); c_grid(bm, rings, closed=not open_fn)
    if mat_fn is not None:
        bm.faces.ensure_lookup_table()
        for i in range(rows):
            for j in range(cols):
                j2 = (j + 1) % len(phs[i])
                bm.faces[i*cols + j].material_index = mat_fn(i, j, 0.5*(zs[i][j] + zs[i + 1][j]), 0.5*(phs[i][j] + phs[i][j2]))
    ga_outward(bm, C0)
    o = f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    if thick:
        sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = thick; sm.offset = -1.0
    ctx['gown'] = dict(spt=spt, lift=lift, hem=hf, top_z=top_z, pad=pad)
    return o, spt, rings[0]


def ga_gown_place(ctx, zc, ph0, off=0.008, rad=0.55):
    """place(u, v) for ga_decal on the pilot's last gown: u round the body from the angle ph0, v up from zc."""
    g = ctx['gown']
    return ga_shell_place(g['spt'], g['lift'], zc, ph0, rad, off=off)


def ga_rosette(n=5, R=1.0, deep=0.24, m=10):
    """A flower outline of n round petals, one unit across at R = 1 (a peony, a camellia seen flat)."""
    pts = []
    for k in range(n*m):
        a = TAU*k/(n*m)
        pts.append((R*(1.0 - deep + deep*abs(math.cos(0.5*n*a)))*math.cos(a), R*(1.0 - deep + deep*abs(math.cos(0.5*n*a)))*math.sin(a)))
    return pts


def ga_crescent(R=1.0, k=0.62, n=22, turn=0.0):
    """A crescent moon outline with rounded horns, radius R, opening toward +x before `turn`."""
    out = []
    a0 = math.radians(52.0)
    for i in range(n + 1):
        a = a0 + (TAU - 2*a0)*i/n
        out.append((R*math.cos(a), R*math.sin(a)))
    cx = R*k; r2 = math.hypot(R*math.cos(a0) - cx, R*math.sin(a0))
    b0 = math.atan2(R*math.sin(a0), R*math.cos(a0) - cx)
    for i in range(1, n):
        b = (TAU - b0) - (TAU - 2*b0)*i/n
        out.append((cx + r2*math.cos(b), r2*math.sin(b)))
    pts = c_chaikin([Vector((x, y, 0.0)) for x, y in out], 1)
    return ga_xf2([(p.x, p.y) for p in pts], 1.0, turn)


def acc_sash(ctx, color='#FF6F8A', z=0.90, w=0.11, extra=0.022, knot=0.9, knot_r=0.062, tails=(), bow=0.0, name='Sash', rough=0.6,
             pad=None, hem_z=0.50, flare=0.06, tip=None, thick=0.026, shade=None):
    """A cloth sash round the waist over the pilot's gown (or over the body, with pad), tied at the
    angle `knot`. Each tail is (points it flies through, given out from the knot as (outward,
    sideways, up), its width, the twist over its length); bow adds two loops of that size."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    if pad is None and ctx.get('gown'):
        spt = ctx['gown']['spt']
    else:
        radii, spt = c_coat_shape(BP, hem_z, 1.40, pad if pad is not None else 0.14, flare, 2.4, 0.80)
    bm = bmesh.new()
    ring = [spt(z, TAU*k/96, extra, lift) for k in range(96)]
    ga_band(bm, ring + [ring[0]], [w]*97, thick, Vector((0, 0, 1)))
    K = spt(z, knot, extra + knot_r*0.55, lift)
    Wn = Vector((K.x - C0.x, K.y - C0.y, 0.0)).normalized()
    Sd = Vector((0, 0, 1)).cross(Wn).normalized()
    Up = Vector((0, 0, 1))
    r = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1.0)
    for v in r['verts']:
        q = v.co.copy()
        v.co = K + Wn*(q.x*knot_r*0.80) + Sd*(q.y*knot_r*1.05) + Up*(q.z*knot_r*1.15)
    if bow:
        for sg in (1, -1):
            A1 = (Sd*sg*math.cos(0.30) + Up*math.sin(0.30)).normalized()
            B1 = Wn.cross(A1).normalized()
            w_lobe(bm, K + Wn*0.01, A1, B1, Wn, bow*1.15, bow*0.60, bow*0.30, seg=18, rings=12)
    for (keys, tw, twist) in tails:
        pts = [K] + [K + Wn*a + Sd*b + Up*c for a, b, c in keys]
        path = catmull_open(pts, 7)
        m = len(path)
        F = (path[-1] - path[0]).normalized()
        base = Up - F*Up.dot(F)
        if base.length < 1e-4:
            base = Sd
        base.normalize()
        ga_band(bm, path, ga_tail_widths(m, tw), thick*0.85, lambda t, F=F, base=base, twist=twist: Quaternion(F, twist*t) @ base,
                mat_of=(lambda i, n_: 1 if i > 0.70*n_ else 0) if tip else None)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mats = [f2_mat(pfx + ' ' + name, color, rough=rough, sheen=0.6)]
    if tip:
        mats.append(f2_mat(pfx + ' ' + name + ' tip', tip, rough=rough, sheen=0.6))
    f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    ctx['sash'] = (K, Wn, Sd)


def acc_buckle_belt(ctx, color='#6B3A22', buckle='#F2C640', z=0.88, w=0.085, extra=0.020, ph=0.0, size=0.062, name='Belt', pad=None, hem_z=0.50,
                    flare=0.06, holes=False):
    """A leather belt round the waist over the pilot's gown (or the body, with pad), with a square
    metal buckle with rounded corners at the angle ph."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    if pad is None and ctx.get('gown'):
        spt = ctx['gown']['spt']
    else:
        radii, spt = c_coat_shape(BP, hem_z, 1.40, pad if pad is not None else 0.14, flare, 2.4, 0.80)
    bm = bmesh.new(); kb = bmesh.new()
    ring = [spt(z, TAU*k/96, extra, lift) for k in range(96)]
    ga_band(bm, ring + [ring[0]], [w]*97, 0.024, Vector((0, 0, 1)))
    K = spt(z, ph, extra + 0.018, lift)
    Wn = Vector((K.x - C0.x, K.y - C0.y, 0.0)).normalized()
    U = Vector((0, 0, 1)).cross(Wn).normalized(); V = Vector((0, 0, 1))
    outer = c_poly('rrect', w=size, h=size*0.86, r=size*0.30)
    inner = c_poly('rrect', w=size*0.60, h=size*0.48, r=size*0.16)
    n = len(outer)
    for sgn, dz in ((1, 0.010), (-1, -0.010)):
        ro = [kb.verts.new(K + U*u + V*v + Wn*dz) for u, v in outer]
        ri = [kb.verts.new(K + U*u + V*v + Wn*dz) for u, v in inner]
        for i in range(n):
            kb.faces.new((ro[i], ro[(i + 1) % n], ri[(i + 1) % n], ri[i]))
    kb.verts.ensure_lookup_table()
    vs = kb.verts[:]
    for i in range(n):
        j = (i + 1) % n
        kb.faces.new((vs[i], vs[j], vs[2*n + j], vs[2*n + i]))
        kb.faces.new((vs[n + i], vs[n + j], vs[3*n + j], vs[3*n + i]))
    f2_sweep(kb, [K - U*(size*0.60) + Wn*0.004, K + U*(size*0.10) + Wn*0.012], [size*0.10, size*0.08], ring=8, closed=False, caps=True)
    for b_ in (bm, kb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.55, sheen=0.3, coat=0.2), scale=90.0, strength=0.2, dist=0.002)], root, coll)
    o = f2_obj(pfx + ' ' + name + ' buckle', kb, [c_glossy(pfx + ' ' + name + ' buckle', buckle, rough=0.2, metal=0.9, coat=0.4)], root, coll)
    c_sharp(o, 40)
    ctx['belt'] = (z, 0.14)


def acc_knot_rope(ctx, color='#EFE0C8', z=0.82, extra=0.03, r=0.030, twists=13, knot=0.0, ends=(0.34, 0.27), tassel=None, name='Rope belt',
                  pad=None, hem_z=0.50, flare=0.06, cap=None, spread=1.0):
    """A thick rope of two strands twisted round the waist, tied at the front in a fat knot, its
    two ends hanging down with tassels (Kiri's cream one, Ryoku's red one, its tassels bound in
    gold with `cap`)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    if pad is None and ctx.get('gown'):
        spt = ctx['gown']['spt']
    else:
        radii, spt = c_coat_shape(BP, hem_z, 1.40, pad if pad is not None else 0.14, flare, 2.4, 0.80)
    bm = bmesh.new(); tb = bmesh.new(); cb = bmesh.new()
    n = 144
    for k2 in range(2):
        pts = []
        for k in range(n):
            a = TAU*k/n; tw = TAU*twists*k/n + math.pi*k2
            pts.append(spt(z + r*0.62*math.sin(tw), a, extra + r*0.62*math.cos(tw), lift))
        f2_sweep(bm, pts, [r*0.78]*n, ring=8, closed=True, caps=False)
    K = spt(z, knot, extra + r*1.4, lift)
    Wn = Vector((K.x - C0.x, K.y - C0.y, 0.0)).normalized()
    Sd = Vector((0, 0, 1)).cross(Wn).normalized(); Up = Vector((0, 0, 1))
    # the knot: two loops of rope crossing, and a turn round their middle
    for sg in (1, -1):
        loop = [K + Sd*(sg*r*2.3*(0.15 + 0.85*math.sin(math.pi*t))*math.cos(TAU*t*0.5 - 0.6)) + Up*(r*1.5*math.sin(TAU*t)*sg) + Wn*(r*0.9*math.sin(math.pi*t))
                for t in [q/15.0 for q in range(16)]]
        f2_sweep(bm, loop, [r*0.85]*16, ring=8, closed=False, caps=True)
    add_torus(bm, c_frame_m4(K + Wn*(r*0.5), Sd, Up), r*1.25, r*0.80, 16, 8)
    for s, L in ((1, ends[0]), (-1, ends[1])):
        keys = [K - Up*(r*0.6), K + Wn*0.035 + Sd*(s*0.035*spread) - Up*(L*0.45), K + Wn*0.045 + Sd*(s*0.060*spread) - Up*L]
        path = catmull_open(keys, 6)
        for k2 in range(2):
            pts = []
            m = len(path)
            for i, p in enumerate(path):
                tw = TAU*3.0*i/(m - 1.0) + math.pi*k2
                pts.append(p + Sd*(r*0.45*math.cos(tw)) + Wn*(r*0.45*math.sin(tw)))
            f2_sweep(bm, pts, [r*0.60]*m, ring=8, closed=False, caps=True)
        q = r/0.030
        ga_tassel(tb, path[-1] + Up*0.012, -Up, L=0.125*q, R=r*1.55)
        if cap:
            c_lathe(cb, [(0.0, 0.0), (0.0, r*1.02), (0.008*q, r*1.16), (0.036*q, r*1.16), (0.044*q, r*1.02), (0.044*q, 0.0)], 16,
                    c_frame_m4(path[-1] + Up*0.016, -Up))
    for b_ in (bm, tb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Rope', color, rough=0.62, sheen=0.5)], root, coll)
    f2_obj(pfx + ' Rope tassels', tb, [f2_mat(pfx + ' Rope tassel', tassel or color, rough=0.72, sheen=0.6)], root, coll)
    if cap:
        f2_obj(pfx + ' Rope caps', cb, [c_glossy(pfx + ' Rope cap', cap, rough=0.24, metal=0.9, coat=0.4)], root, coll)
    ctx['belt'] = (z, 0.16)


def acc_baggy_trousers(ctx, color='#2A3A8A', name='Trousers', z0=0.36, r_cuff=0.105, r_max=0.215, swell=0.32, spread=0.06, seat=(0.36, 0.46, 0.22),
                       seat_z=0.64, cuff=None, cuff_r=0.026, rough=0.72, taper=0.08):
    """Wide trousers that billow out and gather in at a cuff: round each leg a balloon that
    swells to its full width over `swell` of its length and leans outward as it does, so the two
    legs stay two, joined by a round seat (its radii) under the belly."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; hz = BP['hip_z']
    m = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=rough, sheen=0.3), scale=160.0, strength=0.15, dist=0.0015)

    def prof(t):
        s = min(1.0, t/swell)
        s = s*s*(3.0 - 2.0*s)
        return (r_cuff + (r_max - r_cuff)*s)*(1.0 - taper*max(0.0, t - swell)/(1.0 - swell)), s
    bm = bmesh.new(); n = 18; seg = 28
    for sd in (-1, 1):
        P0, A = ga_leg_pt(BP, sd, z0 - 0.006)
        rings = [[P0 + Vector((BP['leg_r']*1.05*math.cos(TAU*j/seg), BP['leg_r']*1.05*math.sin(TAU*j/seg), 0.0)) for j in range(seg)]]
        for k in range(n + 1):
            t = k/float(n)
            P, A = ga_leg_pt(BP, sd, z0 + (hz + 0.10 - z0)*t)
            r, sw = prof(t)
            c = P + Vector((0.015*sw, sd*spread*sw, 0.0))
            rings.append([c + Vector((r*1.08*math.cos(TAU*j/seg), r*math.sin(TAU*j/seg), 0.0)) for j in range(seg)])
        top = sum(rings[-1], Vector())/seg + Vector((0, 0, 0.02))
        c_grid(bm, rings, top, closed=True)
    f2_superell(bm, Vector((0.0, 0.0, seat_z + lift)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), seat, e=(1.0, 1.0, 1.0), seg=40, rings=20)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [m], root, coll)
    wb = bmesh.new()
    for sd in (-1, 1):
        ga_leg_ring(wb, BP, sd, z0 + 0.012, r_cuff + 0.004, cuff_r)
    bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:])
    f2_obj(pfx + ' ' + name + ' cuffs', wb, [f2_mat(pfx + ' ' + name + ' cuff', cuff or w_mix(color, '#000000', 0.16), rough=rough, sheen=0.5)], root, coll)


def acc_ear_tips(ctx, color='#6B3A2A', t0=0.62, zig=0.05, teeth=5, rough=0.5, name='Ear tip', inner=False):
    """The outer end of both ears in another colour (Tsubaki's brown tips): the faces of each
    ear's back and rim beyond t0 of its length take a tip material, the border a little toothed;
    with inner, the pink inside of the tip too."""
    H, pfx, C = ctx['H'], ctx['pfx'], ctx['C']
    E = C['head']['ear']
    m = f2_mat(pfx + ' ' + name, color, rough=rough, sss=0.1, sss_r=(0.7, 0.35, 0.25), sss_s=0.03, sheen=0.4)
    for s, side in ((1, 'L'), (-1, 'R')):
        o = bpy.data.objects.get(pfx + ' Ear ' + side)
        if o is None:
            continue
        me = o.data
        if m.name not in [x.name for x in me.materials if x]:
            me.materials.append(m)
        mi = [x.name if x else '' for x in me.materials].index(m.name)
        X = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
        inn = Vector(E.get('inner', (1.0, 0.0, 0.4)))
        Zi = (inn - X*inn.dot(X)).normalized(); Y = Zi.cross(X).normalized()
        bm = bmesh.new(); bm.from_mesh(me)
        xs = [v.co.dot(X) for v in bm.verts]; lo, hi = min(xs), max(xs)
        ys = [v.co.dot(Y) for v in bm.verts]; yc = 0.5*(max(ys) + min(ys)); yw = 0.5*(max(ys) - min(ys)) or 1.0
        for f in bm.faces:
            if f.material_index != 0 and not (inner and f.material_index == 1):
                continue
            c = f.calc_center_median()
            t = (c.dot(X) - lo)/(hi - lo)
            u = (c.dot(Y) - yc)/yw
            if t > t0 + zig*math.cos(math.pi*teeth*u):
                f.material_index = mi
        bm.to_mesh(me); bm.free(); me.update()


def acc_petals(ctx, at=(), cols=('#FF8FB4', '#FFB6CE', '#FF6F9E'), name='Petals'):
    """Petals on the wind (x, y, z, size, colour, spin). For the stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    leaf = ga_leaf_poly(L=1.0, W=0.62, n=18)
    for (x, y, z, sz, ci, sp) in at:
        Wn = Vector((1.0, 0.45*math.sin(sp), 0.40*math.cos(1.7*sp))).normalized()
        U, V = c_basis(Wn)
        U2 = U*math.cos(sp) + V*math.sin(sp); V2 = Wn.cross(U2).normalized()
        ga_prism_m(bm, [(px*sz, py*sz) for px, py in leaf], 0.012, Vector((x, y, z + BP['lift'])), U2, V2, Wn, mi=ci)
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Petal %d' % k, c, rough=0.45, sheen=0.5) for k, c in enumerate(cols)], root, coll)


# ---- Kiri

def acc_wind_scarf(ctx, color='#1FA59A', tip='#B6D94A', z=1.40, R=0.46, r=0.09, folds=2, knot=2.75,
                   tails=((((-0.22, -0.40, 0.10), (-0.44, -0.78, 0.36), (-0.34, -1.10, 0.30), (-0.52, -1.40, 0.56)), 0.25, 1.3),
                          (((-0.28, 0.34, 0.06), (-0.44, 0.70, -0.14), (-0.36, 1.02, 0.04), (-0.52, 1.34, -0.20)), 0.24, -1.4)),
                   name='Scarf', rough=0.62):
    """Kiri: a scarf wound round the neck in thick folds, its two long ends flying out on the wind
    to either side. Each tail is (points it flies through from the knot, width, twist over its
    length); the last third of each fades into `tip`."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c']) + Vector((0, 0, lift))
    bm = bmesh.new(); n = 64
    for q in range(folds):
        zz = z - 0.105*q; RR = R + 0.05*q; rr = r*(1.0 + 0.12*q)
        pts = [Vector((nc.x + RR*1.02*math.cos(TAU*k/n), nc.y + RR*math.sin(TAU*k/n),
                       zz + lift + 0.028*math.sin(2*TAU*k/n + 0.4 + 1.9*q))) for k in range(n)]
        f2_sweep(bm, pts, [rr*(1.0 + 0.12*math.sin(6*TAU*k/n + 1.3*q)) for k in range(n)], ring=14, closed=True, caps=False)
    K = Vector((nc.x + R*1.06*math.cos(knot), nc.y + R*1.04*math.sin(knot), z + lift - 0.03))
    bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=r*1.25, matrix=Matrix.Translation(K))
    for (keys, w, twist) in tails:
        path = catmull_open([K] + [K + Vector(o) for o in keys], 8)
        m = len(path)
        F = (path[-1] - path[0]).normalized()
        base = (Vector((0, 0, 1)) - F*F.z).normalized()
        ga_band(bm, path, ga_tail_widths(m, w, lead=0.14, end=0.16, end_k=0.55), 0.022,
                lambda t, F=F, base=base, twist=twist: Quaternion(F, twist*t) @ base, mat_of=lambda i, n_: 1 if i > 0.68*n_ else 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_add_bump(f2_mat(pfx + ' ' + name, color, rough=rough, sheen=0.4), scale=150.0, strength=0.14, dist=0.0015),
                                  f2_mat(pfx + ' ' + name + ' tip', tip or color, rough=rough, sheen=0.4)], root, coll)


def acc_mist(ctx, pal=('#DAD3F2', '#CFC6EC', '#E4DEF7', '#C6BCE6'), seed=77, R=1.05,
             curls=((0.25, 1.28, 0.52, 0.30, 1, 0.4), (-0.30, -1.32, 0.66, 0.34, -1, 2.0), (0.72, -1.05, 0.36, 0.24, 1, 4.0),
                    (-0.75, 1.02, 0.95, 0.26, -1, 1.2), (0.50, 1.36, 1.22, 0.20, 1, 3.0))):
    """Kiri: a low bank of mist rolling round the feet, and curls of vapour lifting off it (each:
    x, y, z, size, which way it winds, where it starts). For the stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    rnd = random.Random(seed); specs = []
    for k in range(26):
        a = TAU*k/26 + rnd.uniform(-0.1, 0.1)
        rad = R*rnd.uniform(0.55, 1.0)
        r = rnd.uniform(0.16, 0.26)
        specs.append((Vector((rad*math.cos(a), rad*math.sin(a)*1.15, r*0.50)), 1.0, 2, (r*1.25, r*1.25, r*0.62)))
    for k in range(10):       # the middle lies low, so the hooves stand in it
        a = TAU*k/10; rad = R*0.34*rnd.uniform(0.3, 1.0)
        r = rnd.uniform(0.14, 0.20)
        specs.append((Vector((rad*math.cos(a), rad*math.sin(a), 0.04)), 1.0, 2, (r*1.3, r*1.3, r*0.42)))
    f2_obj(pfx + ' Mist', c_wool_bm(specs, list(pal), seed, lump=0.10, freq=1.3), [ga_vcol_mat(pfx + ' Mist', rough=0.9, sheen=0.0)], root, coll)
    vb = bmesh.new()
    for (x, y, z, sz, turn, ph) in curls:
        pts = []
        for i in range(44):
            t = i/43.0
            a = ph + turn*TAU*1.35*t
            rho = sz*(1.0 - 0.82*t)
            pts.append(Vector((x + 0.10*sz*math.sin(3.0*t), y + rho*math.cos(a), z + lift + rho*math.sin(a))))
        f2_sweep(vb, pts, [0.050*(sz/0.30)*(1.0 - 0.62*i/43.0)*min(1.0, 0.35 + i/8.0) for i in range(44)], ring=10, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(vb, faces=vb.faces[:])
    f2_obj(pfx + ' Mist curls', vb, [f2_mat(pfx + ' Mist curl', pal[0], rough=0.9, sheen=0.0)], root, coll)


# ---- Tsubaki

def acc_cloud_buns(ctx, at=((-0.28, 0.60, 0.66),), R=0.38, pal=None, seed=91, name='Buns'):
    """Tsubaki: her curls gathered into two great round buns high at the back of the head, each a
    cloud of big puffs nearly the size of the head itself (at: the middle of the left one, in the
    head's own space; the right one mirrors it)."""
    H, coll, pfx, C, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C'], ctx['M']
    rnd = random.Random(seed); specs = []
    for (x, y, z) in at:
        for s in ((1, -1) if abs(y) > 1e-6 else (1,)):
            c = Vector((x, s*y, z))
            specs.append((c, R*0.80, 3))
            for d in c_fib(15):
                specs.append((c + Vector((d.x, d.y, d.z*0.92))*R*0.62, R*rnd.uniform(0.40, 0.50), 2))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal or C['wool'], seed, lump=0.16, freq=1.8), [M['wool']], H, coll)


def acc_camellia_bows(ctx, at=(0.42, 0.50, 0.62), ribbon='#4A1028', edge='#F2B81E', flower='#D8203A', heart='#FFD23F', leaf='#2E9A3A',
                      size=0.26, lift=0.13):
    """Tsubaki: at the foot of each bun a dark ribbon bow with a fine gold edge, and on its knot a
    red camellia: two rings of round petals, a gold heart and two green leaves."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bb = bmesh.new(); eb = bmesh.new(); fb = bmesh.new(); hb = bmesh.new(); lb = bmesh.new()
    for s in (1, -1):
        P, Nh = ga_head_pt(ctx, (at[0], s*at[1], at[2]), lift)
        Nn = (Nh*0.55 + Vector((1.0, s*0.25, 0.25))).normalized()      # the bow looks forward and a little out, not straight up
        a0 = Vector((0.0, float(s), 0.25))
        A = (a0 - Nn*a0.dot(Nn)).normalized()
        B = Nn.cross(A).normalized()
        if B.z < 0:
            B = -B
        ga_bow(bb, P, A, B, Nn, size, rise=0.30, tails=True)
        Lb, hb_, tb_ = size*1.15, size*0.62, size*0.34
        for sg in (1, -1):          # a gold line just inside each loop's edge
            A1 = (A*sg*math.cos(0.30) + B*math.sin(0.30)).normalized()
            B1 = Nn.cross(A1).normalized()
            if B1.dot(B) < 0:
                B1 = -B1
            loop = [w_lobe_pt(P, A1, B1, Nn, Lb, hb_, tb_, 0.12 + 0.70*math.cos(TAU*k/28), 0.74*math.sin(TAU*k/28))[0] + Nn*0.004 for k in range(28)]
            f2_sweep(eb, loop, [0.0065]*28, ring=5, closed=True, caps=False)
        Cf = P + Nn*(size*0.30)
        for ri, (rr, cnt, tilt, ph0) in enumerate(((size*0.50, 6, 0.30, 0.0), (size*0.33, 5, 0.80, 0.5))):
            for k in range(cnt):
                a = ph0 + TAU*k/cnt
                Dp = A*math.cos(a) + B*math.sin(a)
                Ax = (Dp*math.cos(tilt) + Nn*math.sin(tilt)).normalized()
                Bx = Nn.cross(Dp).normalized()
                Tx = Ax.cross(Bx).normalized()
                if Tx.dot(Nn) < 0:
                    Tx = -Tx
                w_lobe(fb, Cf + Nn*(0.014*ri), Ax, Bx, Tx, rr, rr*0.66, rr*0.20, seg=14, rings=8)
        bmesh.ops.create_uvsphere(hb, u_segments=12, v_segments=8, radius=size*0.14, matrix=Matrix.Translation(Cf + Nn*(size*0.20)))
        for (ang, Ll) in ((-1.05, size*0.95), (-2.10, size*0.85)):      # two leaves under the flower
            Dl = (A*math.cos(ang) + B*math.sin(ang) + Nn*0.12).normalized()
            Sl = Nn.cross(Dl).normalized()
            w_leaf(lb, Cf - Nn*(size*0.10) + Dl*(size*0.28), Dl, Sl, Ll, Ll*0.32, curl=0.25, droop=0.10, ns=10, nt=4)
    for b_ in (bb, eb, fb, hb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Bows', bb, [f2_mat(pfx + ' Bow', ribbon, rough=0.42, sheen=0.7, coat=0.2)], H, coll)
    f2_obj(pfx + ' Bow edges', eb, [c_glossy(pfx + ' Bow edge', edge, rough=0.3, metal=0.5, coat=0.4)], H, coll)
    f2_obj(pfx + ' Camellias', fb, [f2_mat(pfx + ' Camellia', flower, rough=0.40, sheen=0.6, coat=0.25)], H, coll)
    f2_obj(pfx + ' Camellia hearts', hb, [f2_mat(pfx + ' Camellia heart', heart, rough=0.5, sheen=0.4)], H, coll)
    ol = f2_obj(pfx + ' Camellia leaves', lb, [c_glossy(pfx + ' Camellia leaf', leaf, rough=0.35, coat=0.4)], H, coll)
    w_solid(ol, 0.012)


def ga_tri(x):
    """A triangle wave: +1 at even whole numbers, -1 at odd ones."""
    return 2.0*abs((x % 2.0) - 1.0) - 1.0


def acc_fan(ctx, hand='L', D=(0.0, 0.30, 0.95), Wn=(1.0, 0.10, 0.0), R=0.56, spread=1.28, paper='#D8203A', fold='#B5142E', rib='#F2B81E',
            disc='#FFF4DC', pleats=11, depth=0.012, name='Fan'):
    """Tsubaki: a folding fan open in one hand: gold sticks fanning out of a pivot, a pleated red
    leaf with a gold edge, and a great pale disc on it that follows the pleats. D is the way its
    middle stick points, Wn the way its face looks."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc = ga_hand(ctx, hand)[0]
    Dv = Vector(D).normalized(); Wv = Vector(Wn); Wv = (Wv - Dv*Wv.dot(Dv)).normalized()
    Sv = Wv.cross(Dv).normalized()
    P = hc + Dv*0.02 + Wv*0.02
    np_ = pleats*2
    r1 = R*0.40

    def pt(a, rr, dep=0.0):
        return P + (Dv*math.cos(a) + Sv*math.sin(a))*rr + Wv*dep

    def fold_pt(j, rr, extra=0.0):
        """A point on fold line j (0 .. np_) at the distance rr from the pivot."""
        return pt(-spread + 2.0*spread*j/np_, rr, (depth if j % 2 == 0 else -depth)*(rr/R) + extra)

    pb = bmesh.new()
    rows = [[fold_pt(j, rr) for j in range(np_ + 1)] for rr in (r1, 0.5*(r1 + R), R)]
    w_grid(pb, rows)
    pb.faces.ensure_lookup_table()
    for i in range(2):
        for j in range(np_):
            pb.faces[i*np_ + j].material_index = j % 2
    op = f2_obj(pfx + ' ' + name + ' leaf', pb, [f2_mat(pfx + ' Fan paper', paper, rough=0.5, sheen=0.5), f2_mat(pfx + ' Fan fold', fold, rough=0.5, sheen=0.5)],
                root, coll, smooth=False)
    w_solid(op, 0.008)
    sb = bmesh.new()
    for j in range(0, np_ + 1, 2):
        a = -spread + 2.0*spread*j/np_
        side = -Dv*math.sin(a) + Sv*math.cos(a)
        ga_band(sb, [fold_pt(j, -0.03, -0.011), fold_pt(j, r1*0.5, -0.011), fold_pt(j, r1, -0.011), fold_pt(j, R*0.96, -0.011)], [0.034, 0.036, 0.034, 0.024], 0.012, side)
    for rr, rad in ((R, 0.0085), (r1, 0.0070)):
        f2_sweep(sb, [fold_pt(j, rr) for j in range(np_ + 1)], [rad]*(np_ + 1), ring=5, closed=False, caps=True)
    r_ = bmesh.ops.create_uvsphere(sb, u_segments=10, v_segments=6, radius=0.026, matrix=Matrix.Translation(P + Wv*0.006))
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    os_ = f2_obj(pfx + ' ' + name + ' sticks', sb, [c_glossy(pfx + ' Fan stick', rib, rough=0.28, metal=0.6, coat=0.4)], root, coll)
    # the disc: strips that lie exactly on the pleats, cut where each line from the pivot crosses the circle
    db = bmesh.new()
    rc = R*0.70; rd = R*0.215; sub = 8
    for face_sign in (1.0, -1.0):
        for j in range(np_):
            a0 = -spread + 2.0*spread*j/np_; a1 = -spread + 2.0*spread*(j + 1)/np_
            e0 = Vector((math.cos(a0), math.sin(a0))); e1 = Vector((math.cos(a1), math.sin(a1)))
            d0 = (depth if j % 2 == 0 else -depth); d1 = -d0
            # the facet's own normal, to lift the disc clear of the paper
            q00 = fold_pt(j, r1); q01 = fold_pt(j, R); q10 = fold_pt(j + 1, r1)
            fn = (q01 - q00).cross(q10 - q00).normalized()
            if fn.dot(Wv) < 0:
                fn = -fn
            prev = None
            for k in range(sub + 1):
                s_ = k/float(sub)
                g = e0*(1.0 - s_) + e1*s_
                gc = g.x*rc; g2 = g.length_squared
                dsc = gc*gc - g2*(rc*rc - rd*rd)
                if dsc <= 0.0:
                    prev = None
                    continue
                rt = math.sqrt(dsc)
                cur = []
                for rr in ((gc - rt)/g2, (gc + rt)/g2):
                    p0 = pt(a0, rr, d0*(rr/R)); p1 = pt(a1, rr, d1*(rr/R))
                    cur.append(db.verts.new(p0.lerp(p1, s_) + fn*(0.0062*face_sign)))
                if prev is not None:
                    f = db.faces.new((prev[0], prev[1], cur[1], cur[0]))
                    f.normal_update()
                    if f.normal.dot(fn)*face_sign < 0:
                        f.normal_flip()
                prev = cur
    f2_obj(pfx + ' ' + name + ' disc', db, [f2_mat(pfx + ' Fan disc', disc, rough=0.5, sheen=0.4)], root, coll, smooth=False)


def acc_camellia_dress(ctx, color='#5E1030', trim='#F2B81E', top_z=1.40, waist_z=0.93, hem_z=0.63, point=0.13, pad=0.11, flare=0.30,
                       v_z=1.12, v_top=0.34,
                       motifs=((1.215, 0.50, 0.075), (1.10, -0.46, 0.060), (0.66, 0.0, 0.085), (0.74, 0.62, 0.062), (0.74, -0.62, 0.062),
                               (0.72, 2.50, 0.062), (0.72, -2.50, 0.062))):
    """Tsubaki: a short wrap dress of dark camellia red edged in gold: a V neck, gold bands over
    the shoulders, a flared skirt whose hem dips to a point at the front and back, and gold peonies
    on the chest and the skirt (each: height, angle round the body, size)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def hem(ph):
        c = math.cos(ph)
        return hem_z - point*max(0.0, c)**6 - 0.6*point*max(0.0, -c)**6

    def openf(z):
        if z <= v_z:
            return 0.004
        return max(0.004, v_top*((z - v_z)/(top_z - v_z))**0.8)
    lo = hem_z - point

    def folds(z, ph):
        if z >= waist_z:
            return 0.0
        return 0.030*math.sin(9.0*ph + 0.6)*((waist_z - z)/(waist_z - lo))**1.2
    md = f2_mat(pfx + ' Dress', color, rough=0.42, sheen=0.8, coat=0.15)
    o, spt, hemrow = ga_gown(ctx, 'Dress', [md], hem, top_z, pad=pad, flare=flare, rows=36, cols=120, open_fn=openf, ridge=folds)
    mt = c_glossy(pfx + ' Dress trim', trim, rough=0.28, metal=0.6, coat=0.4)
    tb = bmesh.new()
    f2_sweep(tb, [p + Vector((0, 0, 0.004)) for p in hemrow], [0.016]*len(hemrow), ring=8, closed=False, caps=True)
    zs = [v_z - 0.05 + (top_z + 0.005 - (v_z - 0.05))*k/14 for k in range(15)]
    left = [spt(z, openf(z) + 0.035, 0.016, lift) for z in zs]
    right = [spt(z, -openf(z) - 0.035, 0.016, lift) for z in zs]
    back = [spt(top_z + 0.005, openf(top_z) + 0.035 + (TAU - 2*openf(top_z) - 0.07)*k/30, 0.016, lift) for k in range(1, 30)]
    band = list(reversed(left)) + back + right
    ga_band(tb, band, [0.052]*len(band), 0.022, Vector((0, 0, 1)))
    # gold bands over the shoulders: a short cap round the top of each arm
    cb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        cut = max(3, int(len(path)*0.24))
        p2 = path[:cut]
        ga_tube(cb, p2, [0.118 - 0.012*k/max(1, cut - 1) for k in range(cut)], ring=20, closed=False, caps=True)
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        f2_sweep(tb, [end - dv*0.012 + (e1*math.cos(TAU*k/28) + e2*math.sin(TAU*k/28))*0.108 for k in range(28)], [0.017]*28, ring=8, closed=True, caps=False)
    # the peonies: a gold rosette, a small heart and two leaves, laid on the cloth
    gb = bmesh.new()
    ros = ga_rosette(n=5, R=1.0, deep=0.26, m=8)
    leafp = ga_leaf_poly(L=1.0, W=0.50, n=14)
    for (zc, ph, sz) in motifs:
        place = lambda u, v, zc=zc, ph=ph: spt(zc + v, ph + u/0.56, folds(zc + v, ph + u/0.56) + 0.006, lift)
        out = lambda p: Vector((p.x - C0.x, p.y - C0.y, 0.0))
        ga_decal(gb, [(x*sz, y*sz) for x, y in ros], place, rings=2, out=out)
        for (rot, dx, dy, s2) in ((0.5, 0.95, 0.30, 0.80), (2.7, -0.95, 0.20, 0.72)):
            ga_decal(gb, ga_xf2(leafp, sz*s2, rot, dx*sz, dy*sz), place, rings=1, out=out)
    for b_ in (tb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Dress trim', tb, [mt], root, coll)
    f2_obj(pfx + ' Dress caps', cb, [md], root, coll)
    f2_obj(pfx + ' Dress peonies', gb, [mt], root, coll)


# ---- Sumi

def ga_gown_keep(hem_z=0.50, ruff=True, top_z=1.40):
    """Body-wool filter for a closed gown from hem_z up: wool shows below the hem and, with ruff,
    round the neck above the collar."""
    def make(BP):
        lift = BP.get('lift', 0.0)

        def keep(p):
            z = p.z - lift
            return z < hem_z - 0.03 or z > (1.32 if ruff else top_z + 0.06)
        return keep
    return make


GA_INK = ('#2A2228', '#1F191D', '#352B31')
GA_PAPER = ('#F4F2EE', '#FFFFFF', '#E9E5DD')


def ga_ink_wool(k, c, rnd):
    """Sumi's fleece: white curls splashed with ink (a palette by position)."""
    v = math.sin(c.x*3.6 + 1.1)*math.sin(c.y*3.3 + 0.4) + 0.7*math.sin(c.z*3.1 + 2.2)
    return (GA_INK if v > 0.66 else GA_PAPER)[rnd.randrange(3)]


def ga_ink_crown(k, c, rnd):
    """Sumi's head wool: white, with a swirl of ink in the forelock and a splash behind one ear."""
    ink = ((c - Vector((0.36, -0.08, 0.42))).length < 0.20 or (c - Vector((-0.22, 0.40, 0.26))).length < 0.21
           or (c - Vector((-0.40, -0.25, 0.30))).length < 0.17)
    return (GA_INK if ink else GA_PAPER)[rnd.randrange(3)]


def ga_one_ear(ctx, side='R', color='#2A2228'):
    """One ear in another colour (Sumi's ink-black one)."""
    pfx = ctx['pfx']
    o = bpy.data.objects.get(pfx + ' Ear ' + side)
    if o is not None and len(o.data.materials):
        o.data.materials[0] = f2_mat(pfx + ' Ear ink', color, rough=0.5, sss=0.05, sss_r=(0.5, 0.3, 0.3), sss_s=0.02, sheen=0.4)


def acc_ink_mark(ctx, side='L', color='#1E181C', gy=0.215, gz=-0.035, L=0.17, W=0.044, rot=-1.36):
    """Sumi: a stroke of ink under one eye, fat at the top and running thin down the cheek."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    s = 1 if side == 'L' else -1
    bm = bmesh.new()
    leaf = [(L - x, y) for x, y in ga_leaf_poly(L=L, W=W, n=20)]       # fat end first
    ga_face_decal(ctx, bm, ga_xf2(leaf, 1.0, rot if s > 0 else math.pi - rot), s*gy, gz, off=0.005, rings=2)
    f2_obj(pfx + ' Ink mark', bm, [f2_mat(pfx + ' Ink mark', color, rough=0.45)], H, coll)


def ga_hanging_sleeves(ctx, name, mats, frac=0.80, r0=0.15, drop=0.30, thick=0.095, ring=24, step=0.03):
    """Kimono sleeves: round at the shoulder, deepening along the arm into a bag that hangs below
    the wrist, its mouth lined (material 1). Returns each side's frames (centre, forward, up, half
    height, half thickness) for laying motifs on it."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    bm = bmesh.new(); out = {}
    Up = Vector((0, 0, 1))
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        cut = max(4, int(len(path)*frac))
        p2 = ga_resample(path[:cut], step)
        n = len(p2); frames = []
        for i in range(n):
            Tg = (p2[min(n - 1, i + 1)] - p2[max(0, i - 1)]).normalized()
            U = Up - Tg*Up.dot(Tg)
            if U.length < 1e-4:
                U = Vector((1, 0, 0)) - Tg*Tg.x
            U.normalize()
            S = Tg.cross(U).normalized()
            if S.x < 0:
                S = -S
            t = i/(n - 1.0)
            a = r0 + drop*0.5*t**1.25
            b = r0 + (thick - r0)*min(1.0, t*1.8)
            c = p2[i] - U*(a - r0*(1.0 - 0.20*t))
            frames.append((c, S, U, a, b, Tg))
        rings = [[c + S*(b*math.cos(TAU*k/ring)) + U*(a*math.sin(TAU*k/ring)) for k in range(ring)] for (c, S, U, a, b, Tg) in frames]
        c0 = frames[0][0] - frames[0][5]*0.04
        vr = c_grid(bm, list(reversed(rings)), c0, closed=True)
        # the mouth: a lining turned in, then closed a little way inside
        c, S, U, a, b, Tg = frames[-1]
        inner = [bm.verts.new(c - Tg*0.035 + S*(b*0.80*math.cos(TAU*k/ring)) + U*(a*0.90*math.sin(TAU*k/ring))) for k in range(ring)]
        last = vr[0]
        for k in range(ring):
            bm.faces.new((last[k], last[(k + 1) % ring], inner[(k + 1) % ring], inner[k])).material_index = 1
        bm.faces.new(inner).material_index = 1
        out[side] = frames
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    return out


def ga_sleeve_place(frames, i0, v0, off=0.007, step=0.03):
    """place(u, v) for ga_decal and ga_strip on the forward face of a hanging sleeve: u along the
    arm from frame i0, v up from v0 (measured from the sleeve's middle line)."""
    n = len(frames)

    def place(u, v):
        x = min(n - 1.001, max(0.0, i0 + u/step))
        i = int(x); f = x - i
        c0, S0, U0, a0, b0, T0 = frames[i]; c1, S1, U1, a1, b1, T1 = frames[i + 1]
        c = c0.lerp(c1, f); S = S0.lerp(S1, f).normalized(); U = U0.lerp(U1, f).normalized()
        a = a0 + (a1 - a0)*f; b = b0 + (b1 - b0)*f
        vv = max(-0.96*a, min(0.96*a, v0 + v))
        return c + S*(b*math.sqrt(max(0.0, 1.0 - (vv/a)**2)) + off) + U*vv
    return place


def ga_wave_line(size=1.0, turns=1.30, n=34, flip=1.0, rot=0.0):
    """The centre line and half-widths of a wave curl: a stroke that sweeps in and winds up into a
    spiral, about `size` across."""
    cl = []; hw = []
    for i in range(n + 1):
        t = i/float(n)
        a = TAU*turns*t
        rho = size*0.5*(1.0 - 0.80*t)
        x, y = rho*math.cos(a + 2.6), flip*rho*math.sin(a + 2.6)
        c, s = math.cos(rot), math.sin(rot)
        cl.append((x*c - y*s, x*s + y*c))
        hw.append(size*(0.125*(1.0 - 0.62*t)*min(1.0, 0.35 + t*5.0)))
    return cl, hw


def ga_strip_out(bm, cl, hw, place, out):
    """ga_strip, its faces turned to look along `out` (a direction, or a function of the point)."""
    n0 = len(bm.faces)
    ga_strip(bm, cl, hw, place, nj=2)
    bm.faces.ensure_lookup_table()
    for k in range(n0, len(bm.faces)):
        f = bm.faces[k]; f.normal_update()
        o = out(f.calc_center_median()) if callable(out) else out
        if f.normal.dot(o) < 0:
            f.normal_flip()


def acc_kimono(ctx, color='#2A3A8A', lining='#F4EEDD', wave='#F4EEDD', hem_z=0.50, top_z=1.40, pad=0.125, flare=0.11, v_z=0.98, v_top=0.42,
               sleeve=0.80, drop=0.40, name='Kimono',
               body_waves=((0.66, 0.62, 0.25, 1.0, 0.3), (0.67, -0.70, 0.23, -1.0, 2.9), (0.67, 2.45, 0.24, 1.0, 1.0), (0.67, -2.50, 0.23, -1.0, 2.2)),
               sleeve_waves=((0.62, -0.12, 0.27, 1.0, 0.4), (0.30, -0.02, 0.17, -1.0, 2.4)), sleeve_thick=0.075, collar=None):
    """A short kimono: a wrap front with an under-collar showing at the neck and great hanging
    sleeves. Sumi's is navy with waves curling across it in cream (on the body: height, angle,
    size, which way it winds, turn; on each sleeve: how far along, height, size, which way,
    turn); Lotus's robe is the same cut in saffron with no waves and a collar of its own colour."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def openf(z):
        if z <= v_z:
            return 0.004
        return max(0.004, v_top*((z - v_z)/(top_z - v_z))**0.8)
    mk = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.62, sheen=0.3), scale=170.0, strength=0.12, dist=0.0012)
    ml = f2_mat(pfx + ' ' + name + ' lining', lining, rough=0.6, sheen=0.5)
    o, spt, hemrow = ga_gown(ctx, name, [mk], hem_z, top_z, pad=pad, flare=flare, rows=34, cols=112, open_fn=openf)
    cb = bmesh.new(); lb = bmesh.new()
    zs = [v_z - 0.06 + (top_z + 0.01 - (v_z - 0.06))*k/14 for k in range(15)]
    for (dph, ex, w, bm_) in ((0.050, 0.020, 0.080, cb), (-0.012, 0.006, 0.050, lb)):
        left = [spt(z, openf(z) + dph, ex, lift) for z in zs]
        right = [spt(z, -openf(z) - dph, ex, lift) for z in zs]
        at = openf(top_z) + dph
        back = [spt(top_z + 0.01, at + (TAU - 2*at)*k/30, ex, lift) for k in range(1, 30)]
        band = list(reversed(left)) + back + right
        ga_band(bm_, band, [w]*len(band), 0.026, Vector((0, 0, 1)))
    # the under-kimono showing in the V
    rows = []
    for k in range(13):
        z = v_z - 0.02 + (top_z - (v_z - 0.02))*k/12.0
        a = openf(z) + 0.02
        rows.append([spt(z, -a + 2*a*j/8.0, -0.012, lift) for j in range(9)])
    w_grid(lb, rows)
    f2_sweep(cb, [p + Vector((0, 0, 0.004)) for p in hemrow], [0.014]*len(hemrow), ring=8, closed=False, caps=True)
    frames = ga_hanging_sleeves(ctx, name + ' sleeves', [mk, ml], frac=sleeve, r0=0.155, drop=drop, thick=sleeve_thick)
    wb = bmesh.new()
    radial = lambda p: Vector((p.x - C0.x, p.y - C0.y, 0.0))
    for (zc, ph, sz, fl, rot) in body_waves:
        cl, hw = ga_wave_line(sz, flip=fl, rot=rot)
        ga_strip_out(wb, cl, hw, lambda u, v, zc=zc, ph=ph: spt(zc + v, ph + u/0.58, 0.008, lift), radial)
    for side in ('L', 'R'):
        fr = frames[side]; n = len(fr)
        for (t0, v0, sz, fl, rot) in sleeve_waves:
            cl, hw = ga_wave_line(sz, flip=fl*(1 if side == 'L' else -1), rot=rot)
            ga_strip_out(wb, cl, hw, ga_sleeve_place(fr, t0*(n - 1), v0 - fr[int(t0*(n - 1))][3]*0.35), fr[int(t0*(n - 1))][1])
    for b_ in (cb, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' collar', cb, [f2_mat(pfx + ' ' + name + ' collar', collar or w_mix(color, '#000000', 0.22), rough=0.6, sheen=0.6)], root, coll)
    f2_obj(pfx + ' ' + name + ' lining', lb, [ml], root, coll)
    if len(wb.faces):
        f2_obj(pfx + ' Waves', wb, [f2_mat(pfx + ' Wave', wave, rough=0.55, sheen=0.4)], root, coll)
    else:
        wb.free()


def acc_ink_brush(ctx, wood='#D8202A', gold='#F2B81E', hair='#F6F1E6', ink='#1E181C', tassel='#D8202A', R=0.058, butt=0.46, lead=0.22,
                  head=0.56, hr=0.21):
    """Sumi: a calligraphy brush as long as she is tall, held in both hands: a red lacquer handle
    with gold ferrules, a fat head of white hair dipped in ink, and a red tassel on a cord from
    its butt end."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hl = ga_hand(ctx, 'L')[0]; hr_ = ga_hand(ctx, 'R')[0]
    A = (hl - hr_).normalized()
    P0 = hr_ - A*butt; P1 = hl + A*lead
    Xh = Vector((1, 0, 0))
    M4 = c_frame_m4(P0, A, Xh); Ltot = (P1 - P0).length
    wb = bmesh.new(); gb = bmesh.new(); hb = bmesh.new(); tb = bmesh.new()
    c_lathe(wb, [(0.0, 0.0), (0.0, R), (Ltot, R), (Ltot, 0.0)], 20, M4)
    for z0, z1, rr in ((-0.03, 0.05, R*1.40), (Ltot - 0.08, Ltot + 0.03, R*1.55)):
        c_lathe(gb, [(z0, 0.0), (z0, rr*0.86), (z0 + 0.014, rr), (z1 - 0.014, rr), (z1, rr*0.86), (z1, 0.0)], 20, M4)
    k = head/0.40
    prof = [(0.0, R*1.3), (0.04*k, hr*0.80), (0.12*k, hr), (0.20*k, hr*0.93), (0.235*k, hr*0.82)]
    prof2 = [(0.235*k, hr*0.82), (0.29*k, hr*0.62), (0.34*k, hr*0.38), (0.378*k, hr*0.19), (0.398*k, hr*0.07), (0.40*k, 0.0)]
    M5 = c_frame_m4(P1 + A*0.025, A, Xh)
    ga_lathe_m(hb, [(0.0, 0.0)] + prof, 28, M5, mi=0)
    ga_lathe_m(hb, prof2, 28, M5, mi=1)
    Dn = Vector((0, 0, -1))
    B0 = P0 - A*0.03
    cord = catmull_open([B0, B0 - A*0.05 + Dn*0.05, B0 - A*0.06 + Dn*0.15, B0 - A*0.05 + Dn*0.24], 6)
    f2_sweep(tb, cord, [0.011]*len(cord), ring=8, closed=False, caps=True)
    add_torus(tb, c_frame_m4(cord[len(cord)//2], Vector((1, 0, 0))), 0.026, 0.010, 14, 8)
    ga_tassel(tb, cord[-1] + Vector((0, 0, 0.01)), Dn, L=0.21, R=0.058, seg=14)
    bmesh.ops.create_uvsphere(gb, u_segments=12, v_segments=8, radius=0.024, matrix=Matrix.Translation(cord[-1] + Vector((0, 0, 0.012))))
    for b_ in (wb, gb, hb, tb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Brush', wb, [c_glossy(pfx + ' Brush lacquer', wood, rough=0.16, coat=0.9)], root, coll)
    og = f2_obj(pfx + ' Brush ferrules', gb, [c_glossy(pfx + ' Brush gold', gold, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' Brush head', hb, [c_add_bump(f2_mat(pfx + ' Brush hair', hair, rough=0.6, sheen=0.6), scale=120.0, strength=0.2, dist=0.002),
                                    f2_mat(pfx + ' Brush ink', ink, rough=0.30, coat=0.5)], root, coll)
    f2_obj(pfx + ' Brush tassel', tb, [f2_mat(pfx + ' Brush tassel', tassel, rough=0.7, sheen=0.6)], root, coll)
    ctx['brush'] = (P1 + A*(0.025 + head), A)


def acc_ink_swoosh(ctx, color='#1A1418', x=-0.36, top=2.84, far=-1.10, wide=0.56,
                   drops=((-0.30, 0.70, 2.44, 0.045), (-0.30, 0.18, 2.56, 0.034), (-0.30, -0.45, 2.52, 0.040), (-0.30, -0.80, 2.24, 0.030),
                          (-0.30, -1.04, 1.40, 0.042), (-0.30, -0.96, 1.16, 0.030), (-0.30, 1.02, 2.06, 0.032))):
    """Sumi: the stroke her brush has just painted on the air: a broad arc of ink from the brush's
    tip up and over behind her, fattest a third of the way and thinning to a hair, with dry-brush
    streaks running on beside it and drops flying off. For the stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    tip, A = ctx.get('brush', (Vector((0.6, 1.0, 1.5 + lift)), Vector((0.0, 0.9, 0.4))))
    keys = [tip - A*0.10, tip + A*0.10 + Vector((x*0.4, -0.02, 0.20)), Vector((x, 0.96, top - 0.74 + lift)), Vector((x, 0.62, top - 0.14 + lift)),
            Vector((x, -0.28, top + lift)), Vector((x, -0.92, top - 0.36 + lift)), Vector((x, far, 2.12 + lift)), Vector((x, far + 0.05, 1.60 + lift))]
    path = catmull_open(keys, 10)
    m = len(path)
    ctr = Vector((x, 0.0, 1.70 + lift))
    side = lambda t: (path[min(m - 1, int(t*(m - 1)))] - ctr)
    width = lambda t: max(0.03, wide*(0.10 + 0.90*math.sin(math.pi*min(1.0, 0.02 + t*1.42))**0.8)*(1.0 - 0.90*t**1.2))
    bm = bmesh.new()
    ga_band(bm, path, [width(i/(m - 1.0)) for i in range(m)], 0.02, side)
    for (off, t0, t1, w) in ((0.20, 0.34, 0.92, 0.046), (-0.17, 0.42, 0.98, 0.036), (0.29, 0.50, 0.86, 0.028)):
        i0, i1 = int(t0*(m - 1)), int(t1*(m - 1))
        seg = []; wd = []
        for i in range(i0, i1 + 1):
            t = i/(m - 1.0)
            seg.append(path[i] + side(t).normalized()*(off*(1.0 - 0.5*t)) + Vector((0.014, 0.0, 0.0)))
            wd.append(max(0.008, w*math.sin(math.pi*(i - i0)/float(max(1, i1 - i0)))**0.6))
        ga_band(bm, seg, wd, 0.014, lambda tt, seg=seg: seg[min(len(seg) - 1, int(tt*(len(seg) - 1)))] - ctr)
    for (dx, dy, dz, r) in drops:
        mtx = Matrix.Translation(Vector((dx, dy, dz + lift))) @ Matrix.Diagonal((0.5, 1.0, 1.25, 1.0))
        bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=r, matrix=mtx)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Ink stroke', bm, [f2_mat(pfx + ' Ink stroke', color, rough=0.35, coat=0.3)], root, coll)


# ---- Ryoku

def acc_jaw_ruff(ctx, pal=('#F2C988', '#F6D49C', '#EDBE78'), n=5, a0=0.62, a1=1.42, e=-0.50, r=(0.075, 0.10), off=0.035, seed=37, name='Cheek ruff'):
    """Ryoku: the fluff of his cheeks: a few soft curls along the jaw on each side, the chin left clear."""
    rnd = random.Random(seed); pts = []
    for s in (1, -1):
        for k in range(n):
            a = s*(a0 + (a1 - a0)*k/(n - 1.0))
            zz = e + 0.24*(abs(a)/a1)**1.5
            p, nrm = ga_head_pt(ctx, (0.55*math.cos(a), math.sin(a), zz), off)
            pts.append((tuple(p), rnd.uniform(*r)))
    ga_head_puffs(ctx, name, pts, pal, seed=seed, sub=2, lump=0.18)


def acc_kungfu_vest(ctx, color='#2E9A3A', trim='#F4E3A8', swirl='#8FD46A', hem_z=0.60, top_z=1.40, pad=0.115, flare=0.08, collar=0.085,
                    knots=(1.23, 1.07, 0.91), name='Vest',
                    swirls=((1.14, 0.62, 0.085, 1.0), (0.86, 0.66, 0.075, -1.0), (1.14, -0.62, 0.085, -1.0), (0.86, -0.66, 0.075, 1.0))):
    """Ryoku: a sleeveless green jacket with a stand-up collar, pale piping, three knotted buttons
    with their loops down the front, and swirls stitched on the chest."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mv = f2_mat(pfx + ' ' + name, color, rough=0.5, sheen=0.35, coat=0.1)
    hem = lambda ph: hem_z - 0.06*max(0.0, math.cos(ph))**4
    o, spt, hemrow = ga_gown(ctx, name, [mv], hem, top_z, pad=pad, flare=flare, rows=30, cols=112)
    tb = bmesh.new(); kb = bmesh.new(); vb = bmesh.new(); sb = bmesh.new()
    f2_sweep(tb, [p + Vector((0, 0, 0.004)) for p in hemrow], [0.016]*len(hemrow), ring=8, closed=True, caps=False)
    front = [spt(hem(0.0) + (top_z - hem(0.0))*k/24.0, 0.0, 0.012, lift) for k in range(25)]
    ga_band(tb, front, [0.040]*25, 0.016, Vector((0, 1, 0)))
    # the collar: a low band standing round the neck, open at the throat
    gap = 0.16
    rows = []
    for i in range(4):
        z = top_z - 0.02 + (collar + 0.02)*i/3.0
        rows.append([spt(top_z, gap + (TAU - 2*gap)*j/40.0, 0.010 + 0.010*i/3.0, lift) + Vector((0, 0, z - top_z)) for j in range(41)])
    w_grid(vb, rows)
    f2_sweep(tb, rows[-1], [0.013]*41, ring=6, closed=False, caps=True)
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        q = path[max(2, int(len(path)*0.10))]; dv = (path[max(3, int(len(path)*0.10) + 1)] - q).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        f2_sweep(tb, [q + (e1*math.cos(TAU*k/28) + e2*math.sin(TAU*k/28))*0.150 for k in range(28)], [0.016]*28, ring=8, closed=True, caps=False)
    for z in knots:
        K = spt(z, 0.0, 0.026, lift)
        bmesh.ops.create_uvsphere(kb, u_segments=12, v_segments=8, radius=0.026, matrix=Matrix.Translation(K))
        f2_sweep(kb, [spt(z, -0.20 + 0.40*k/16.0, 0.016, lift) for k in range(17)], [0.0105]*17, ring=6, closed=False, caps=True)
        for s in (1, -1):
            E = spt(z, s*0.235, 0.014, lift)
            Wn = Vector((E.x - C0.x, E.y - C0.y, 0.0)).normalized()
            add_torus(kb, c_frame_m4(E, Wn, Vector((0, 0, 1))), 0.022, 0.0085, 14, 6)
    for (zc, ph0, sz, dr) in swirls:
        pts = []
        for i in range(25):
            t = i/24.0
            a = dr*TAU*1.35*t + 1.0
            rho = sz*(1.0 - 0.80*t)
            pts.append(spt(zc + rho*math.sin(a), ph0 + rho*math.cos(a)/0.52, 0.007, lift))
        f2_sweep(sb, pts, [0.0085 - 0.0035*i/24.0 for i in range(25)], ring=4, closed=False, caps=True)
    for b_ in (tb, kb, vb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mt = f2_mat(pfx + ' ' + name + ' trim', trim, rough=0.5, sheen=0.5)
    f2_obj(pfx + ' ' + name + ' trim', tb, [mt], root, coll)
    f2_obj(pfx + ' ' + name + ' knots', kb, [mt], root, coll)
    oc = f2_obj(pfx + ' ' + name + ' collar', vb, [mv], root, coll); w_solid(oc, 0.022)
    f2_obj(pfx + ' ' + name + ' swirls', sb, [f2_mat(pfx + ' ' + name + ' swirl', swirl, rough=0.5, sheen=0.5)], root, coll)


def acc_bandages(ctx, color='#FFFFFF', arms=(0.52, 0.94), legs=(0.14, 0.27), arm_r=None, leg_r=None, ribs=5, name='Wraps'):
    """Cloth wound in overlapping turns round the forearms and the ankles, close to the limb (for
    smooth arms and legs; acc_wraps is the looser cord for woolly ones)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    if arms:
        ar = arm_r or ((BP.get('arm_skin_r', 0.075) if BP.get('arm_mode') == 'skin' else BP['arm_r1']*1.2) + 0.016)
        for side in ('L', 'R'):
            path = ctx['body']['arm_paths'][side]; m = len(path)
            i0 = int(m*arms[0]); i1 = max(i0 + 2, int(m*arms[1]))
            seg = ga_resample(path[i0:i1], 0.012)
            n = len(seg)
            ga_tube(bm, seg, [ar*(1.0 + 0.08*abs(math.sin(math.pi*ribs*k/(n - 1.0)))**0.6) for k in range(n)], ring=18, closed=False, caps=True)
    if legs:
        lr = leg_r or (BP['leg_r'] + 0.022)
        for s in (-1, 1):
            pts = [ga_leg_pt(BP, s, legs[0] + (legs[1] - legs[0])*k/16.0)[0] for k in range(17)]
            ga_tube(bm, pts, [lr*(1.0 + 0.09*abs(math.sin(math.pi*3*k/16.0))**0.6) for k in range(17)], ring=18, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' ' + name, color, rough=0.8, sheen=0.5)], root, coll)


def acc_jade_swirl(ctx, hand='R', color='#5CFF9A', es=3.2, R=0.27,
                   rings=((1.0, 0.22, 0.0, 5.2, 0.085), (0.78, -0.30, 1.2, 4.6, 0.065), (1.24, 0.32, 2.6, 4.0, 0.060), (0.58, -0.18, 4.0, 5.0, 0.050))):
    """Ryoku: ribbons of jade light whirling round his fist, each a band that swells and runs out
    to a point (each: size, tilt, start, sweep, width). They turn about the line of his arm, clear
    of his chest. For the stills only."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, hY, hZ = ga_hand(ctx, hand)
    bm = bmesh.new()
    for (k_, tilt, ph, span, w) in rings:
        rr = R*k_
        axis = (hd*math.cos(tilt) + hY*(math.sin(tilt)*0.6) + hZ*(math.sin(tilt)*0.8)).normalized()
        e1 = axis.orthogonal().normalized(); e2 = axis.cross(e1)
        n = 44
        pts = [hc + hd*0.07 + (e1*math.cos(ph + span*k/n) + e2*math.sin(ph + span*k/n))*rr*(1.0 + 0.10*math.sin(3.0*span*k/n))
               + axis*(0.05*math.sin(span*k/n)) for k in range(n + 1)]
        ga_band(bm, pts, [max(0.006, w*math.sin(math.pi*k/n)**0.8) for k in range(n + 1)], 0.014, axis)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Jade swirl', bm, [c_glossy(pfx + ' Jade', color, rough=0.3, emit=color, es=es)], root, coll)
# ---- Lotus

def acc_topknot(ctx, d=(-0.10, 0.0, 1.0), R=0.27, lift=0.05, cord='#D8322A', bead='#F2C640', tassel='#D8322A', seed=61, pal=None, hang=0.30):
    """Lotus: her curls piled into a tall knot on the crown, a smaller swirl on top of it, bound
    round its foot with a twisted red cord whose two ends hang out to the sides, each with a gold
    bead and a red tassel."""
    H, coll, pfx, C, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C'], ctx['M']
    P, Nn = ga_head_pt(ctx, d, 0.0)
    pc = P + Nn*(R*0.78 + lift)
    rnd = random.Random(seed)
    specs = [(pc, R*0.80, 3)]
    for dd in c_fib(72):
        specs.append((pc + Vector((dd.x*R*0.76, dd.y*R*0.76, dd.z*R*0.64)), rnd.uniform(0.075, 0.105), 2))
    top = pc + Nn*(R*0.74)
    specs.append((top, R*0.44, 3))
    for dd in c_fib(24):
        specs.append((top + dd*(R*0.38), rnd.uniform(0.050, 0.072), 2))
    f2_obj(pfx + ' Topknot', c_wool_bm(specs, pal or C['head'].get('crown_pal') or C['wool'], seed, lump=0.18, freq=2.2), [M['wool']], H, coll)
    Y = Vector((0, 1, 0))
    e1 = (Y - Nn*Nn.dot(Y)).normalized(); e2 = Nn.cross(e1)
    base = P + Nn*(lift + 0.035)
    rc = R*0.88
    cb = bmesh.new(); gb = bmesh.new(); tb = bmesh.new()
    n = 96
    for k2 in range(2):
        pts = []
        for k in range(n):
            a = TAU*k/n; tw = TAU*12*k/n + math.pi*k2
            pts.append(base + (e1*math.cos(a) + e2*math.sin(a))*(rc + 0.013*math.cos(tw)) + Nn*(0.013*math.sin(tw)))
        f2_sweep(cb, pts, [0.017]*n, ring=8, closed=True, caps=False)
    Dn = Vector((0, 0, -1))
    for s in (1, -1):
        K = base + e1*(s*rc)
        keys = [K, K + e1*(s*hang*0.35) + Nn*0.03, K + e1*(s*hang*0.75) - Nn*0.02, K + e1*(s*hang) - Nn*0.10]
        path = catmull_open(keys, 6)
        f2_sweep(cb, path, [0.015]*len(path), ring=8, closed=False, caps=True)
        bmesh.ops.create_uvsphere(gb, u_segments=14, v_segments=10, radius=0.040, matrix=Matrix.Translation(path[-1]))
        c_lathe(gb, [(0.0, 0.0), (0.0, 0.030), (0.020, 0.035), (0.036, 0.030), (0.036, 0.0)], 14, c_frame_m4(path[-1] + Dn*0.030, Dn))
        ga_tassel(tb, path[-1] + Dn*0.058, Dn, L=0.19, R=0.060, seg=14)
    for b_ in (cb, gb, tb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Knot cord', cb, [f2_mat(pfx + ' Knot cord', cord, rough=0.6, sheen=0.5)], H, coll)
    f2_obj(pfx + ' Knot beads', gb, [c_glossy(pfx + ' Knot gold', bead, rough=0.22, metal=0.9, coat=0.4)], H, coll)
    f2_obj(pfx + ' Knot tassels', tb, [f2_mat(pfx + ' Knot tassel', tassel, rough=0.7, sheen=0.6)], H, coll)


def acc_brow_pearl(ctx, color='#F7EEFA', gold='#F2C640', gz=0.285, r=0.044):
    """Lotus: a pearl set in the middle of the brow, in a thin ring of gold."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    p, nrm = ga_face_pt(ctx, 0.0, gz, 0.0)
    bm = bmesh.new(); gb = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=r, matrix=Matrix.Translation(p + nrm*(r*0.30)))
    add_torus(gb, c_frame_m4(p + nrm*0.004, nrm), r*1.02, 0.008, 18, 6)
    f2_obj(pfx + ' Pearl', bm, [c_glossy(pfx + ' Pearl', color, rough=0.10, coat=1.0, emit='#E9C8FF', es=0.25)], H, coll)
    f2_obj(pfx + ' Pearl ring', gb, [c_glossy(pfx + ' Pearl gold', gold, rough=0.22, metal=0.9, coat=0.4)], H, coll)


def acc_prayer_beads(ctx, color='#35A56C', gold='#F2C640', tassel='#D8322A', r=0.072, big=0.112, z_back=1.40, drop=0.46, extra=0.0, name='Beads'):
    """Lotus: a rope of big jade beads round the neck and down the chest, lying on the robe, the
    largest at the bottom with a gold cap and a red tassel hanging from it."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    spt = ctx['gown']['spt'] if ctx.get('gown') else c_coat_shape(BP, 0.50, 1.40, 0.13, 0.06, 2.4, 0.80)[1]

    def pt(a, rr):
        z = z_back - drop*((1.0 + math.cos(a))*0.5)**1.6
        return spt(z, a, rr*0.92 + extra, lift)
    m = 400
    crv = [pt(TAU*k/m, r) for k in range(m + 1)]
    L = [0.0]
    for i in range(1, m + 1):
        L.append(L[-1] + (crv[i] - crv[i - 1]).length)
    tot = L[-1]

    def at(s):
        lo, hi = 0, m
        while hi - lo > 1:
            mid = (lo + hi)//2
            if L[mid] <= s:
                lo = mid
            else:
                hi = mid
        f = (s - L[lo])/max(1e-9, L[lo + 1] - L[lo])
        return crv[lo].lerp(crv[lo + 1], f)
    bm = bmesh.new(); gb = bmesh.new(); tb = bmesh.new()
    P0 = pt(0.0, big)
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=big, matrix=Matrix.Translation(P0))
    first = (big + r)*0.98
    rest = tot - 2*first
    nb = max(2, int(round(rest/(2*r*0.99))) + 1)
    for k in range(nb):
        bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r, matrix=Matrix.Translation(at(first + rest*k/(nb - 1.0))))
    Dn = Vector((0, 0, -1))
    c_lathe(gb, [(0.0, 0.0), (0.0, big*0.52), (0.012, big*0.62), (0.050, big*0.50), (0.062, big*0.30), (0.062, 0.0)], 16,
            c_frame_m4(P0 + Dn*(big*0.86), Dn))
    ga_tassel(tb, P0 + Dn*(big*0.86 + 0.055), Dn, L=0.20, R=0.062, seg=14)
    for b_ in (bm, gb, tb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Jade', color, rough=0.16, coat=0.9)], root, coll)
    f2_obj(pfx + ' ' + name + ' cap', gb, [c_glossy(pfx + ' Bead gold', gold, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' tassel', tb, [f2_mat(pfx + ' Bead tassel', tassel, rough=0.7, sheen=0.6)], root, coll)


def acc_kasaya(ctx, color='#D9391A', w=0.25, z_top=1.385, z_low=0.74, ph_top=0.42, ph_low=-1.35, extra=0.014, name='Drape'):
    """Lotus: the outer cloth of a monk's robe: a broad band from the left shoulder across the
    chest to the right hip and up across the back to the shoulder again, lying on the robe."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    spt = ctx['gown']['spt']
    pts = []; wd = []
    n = 96
    for k in range(n + 1):
        t = k/float(n)
        if t < 0.5:
            u = t/0.5
            ph = ph_top + (ph_low - ph_top)*u
        else:
            u = (t - 0.5)/0.5
            ph = ph_low + ((ph_top - TAU) - ph_low)*u
        u2 = u*u*(3.0 - 2.0*u)
        z = z_top + (z_low - z_top)*u2 if t < 0.5 else z_low + (z_top - z_low)*u2
        pts.append(spt(z, ph, extra, lift))
        wd.append(w*(0.52 + 0.48*abs(math.sin(math.pi*t))**0.6))
    bm = bmesh.new()

    def side(t):
        i = min(n, int(t*n))
        p = pts[i]
        Tg = (pts[min(n, i + 1)] - pts[max(0, i - 1)]).normalized()
        return Tg.cross(Vector((p.x - C0.x, p.y - C0.y, 0.0)).normalized())
    ga_band(bm, pts, wd, 0.022, side)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.62, sheen=0.7), scale=170.0, strength=0.12, dist=0.0012)], root, coll)


def acc_palm_orbs(ctx, color='#C77DFF', r=0.115, up=0.28, es=4.0):
    """Lotus: a ball of violet light floating over each open palm, a ring of light turning round
    it. For the stills only."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    bm = bmesh.new(); rb = bmesh.new()
    for s, side in ((1, 'L'), (-1, 'R')):
        c = ga_hand(ctx, side)[0] + Vector((0.0, 0.0, up))
        bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r, matrix=Matrix.Translation(c))
        add_torus(rb, c_frame_m4(c, Vector((0.30, 0.25*s, 0.92)).normalized()), r*1.75, 0.009, 40, 6)
        for (dx, dy, dz, rr) in ((0.05, 0.17, 0.13, 0.016), (0.02, -0.15, 0.17, 0.012), (0.06, 0.05, -0.19, 0.012)):
            bmesh.ops.create_uvsphere(rb, u_segments=8, v_segments=6, radius=rr, matrix=Matrix.Translation(c + Vector((dx, dy*s, dz))))
    f2_obj(pfx + ' Orbs', bm, [c_glossy(pfx + ' Orb', color, rough=0.3, emit=color, es=es)], root, coll)
    f2_obj(pfx + ' Orbs rings', rb, [c_glossy(pfx + ' Orb ring', '#E9C8FF', rough=0.3, emit='#E9C8FF', es=es*0.7)], root, coll)


def acc_lotus_seat(ctx, cols=('#F0509A', '#FF86BE', '#FFC2DC'), heart='#FFE27A', name='Lotus seat',
                   rings=((10, 0.42, 0.60, 0.21, 0.22, 0.0), (8, 0.36, 0.50, 0.20, 0.72, 0.39), (6, 0.30, 0.44, 0.19, 1.12, 0.0))):
    """Lotus: the flower she rises from: three rings of petals opening round her feet (each:
    how many, how far out they start, their length and half-width, how steeply they stand, their
    turn), the outer ones lying wide, the inner ones standing, and a golden heart. For the stills
    only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    bm = bmesh.new()
    Z = Vector((0, 0, 1))
    for ri, (n, r0, L, W, elev, ph0) in enumerate(rings):
        n0 = len(bm.faces)
        for k in range(n):
            a = ph0 + TAU*k/n
            Rd = Vector((math.cos(a), math.sin(a), 0.0)); Sd = Vector((-math.sin(a), math.cos(a), 0.0))
            D = (Rd*math.cos(elev) + Z*math.sin(elev)).normalized()
            w_leaf(bm, Vector((0, 0, lift + 0.025)) + Rd*r0, D, Sd, L, W, curl=0.55, droop=-0.10, ns=12, nt=6)
        bm.faces.ensure_lookup_table()
        for i in range(n0, len(bm.faces)):
            bm.faces[i].material_index = ri
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Lotus petal %d' % k, c, rough=0.42, sheen=0.6, sss=0.2) for k, c in enumerate(cols)], root, coll)
    w_solid(o, 0.016)
    hb = bmesh.new()
    c_lathe(hb, [(0.0, 0.0), (0.0, 0.40), (0.030, 0.38), (0.045, 0.0)], 40, c_frame_m4(Vector((0, 0, lift + 0.004)), Z))
    f2_obj(pfx + ' ' + name + ' heart', hb, [c_glossy(pfx + ' Lotus heart', heart, rough=0.4, emit=heart, es=0.8)], root, coll)


# ---- Orion

GA_STAR_MANE = ['#F6F2FB', '#FFFFFF', '#E4DDF2', '#EEE8F8']


def acc_bull_horns(ctx, base_dir=(0.05, 0.62, 0.70), out=0.34, rise=0.40, R0=0.105, color='#1A1620', fwd=0.06, name='Horns'):
    """Orion: a bull's horns, black and glossy: each leaves the side of the crown level, sweeps out
    and turns up to a blunt tip."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    X = Vector((1, 0, 0)); Z = Vector((0, 0, 1))
    for s in (1, -1):
        B, Nn = w_surface(ctx, (base_dir[0], s*base_dir[1], base_dir[2]))
        Y = Vector((0, s, 0))
        keys = [B - Nn*0.06, B + Y*(out*0.45) + Z*(rise*0.02), B + Y*(out*0.90) + Z*(rise*0.22) + X*(fwd*0.5),
                B + Y*(out*1.02) + Z*(rise*0.62) + X*fwd, B + Y*(out*0.86) + Z*rise + X*(fwd*1.2)]
        path = catmull_open(keys, 8); m = len(path)
        ga_tube(bm, path, [max(0.022, R0*(1.0 - 0.80*(i/(m - 1.0))**1.15)) for i in range(m)], ring=18, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Horn', color, rough=0.14, coat=1.0)], H, coll)


def ga_star4(R=1.0, k=0.22, n=6, rot=0.0):
    """The outline of a four-pointed star with hollow sides, its points up, down and to the sides
    (turned by rot)."""
    pts = []
    for q in range(4):
        a0 = math.pi/2 + q*math.pi/2 + rot; a1 = a0 + math.pi/2
        P0 = (R*math.cos(a0), R*math.sin(a0)); P1 = (R*math.cos(a1), R*math.sin(a1))
        Mx, My = k*R*math.cos(a0 + math.pi/4), k*R*math.sin(a0 + math.pi/4)
        for i in range(n):
            t = i/float(n)
            pts.append(((1 - t)**2*P0[0] + 2*t*(1 - t)*Mx + t*t*P1[0], (1 - t)**2*P0[1] + 2*t*(1 - t)*My + t*t*P1[1]))
    return pts


def acc_bracers(ctx, color='#C4CAD6', star='#FFFFFF', t0=0.50, t1=0.90, pad=0.034, size=0.085, name='Bracers', band=None, motif='star', glow=0.6):
    """Orion: a broad silver cuff on each forearm, rimmed at both ends, with a four-pointed star
    on the side that faces forward. With band its middle is enamelled in that colour, and with
    motif='fleur' it carries a fleur-de-lis pointing up the arm (Iona's vambraces)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new(); sb = bmesh.new()
    X = Vector((1, 0, 0))
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]; m = len(path)
        seg = ga_resample(path[int(m*t0):min(m, int(m*t1) + 1)], 0.018)
        n = len(seg); rad = []
        for i in range(n):
            t = i/(n - 1.0)
            rr = (BP['arm_r0'] + (BP['arm_r1'] - BP['arm_r0'])*(t0 + (t1 - t0)*t))*1.12 + pad
            rad.append(rr + (0.014 if (t < 0.12 or t > 0.88) else 0.0))
        ga_tube(bm, seg, rad, ring=24, closed=False, caps=True, mat_of=(lambda q, n=n: 1 if 0.22 < q/(n - 1.0) < 0.74 else 0) if band else None)
        i = n//2
        Tg = (seg[min(n - 1, i + 1)] - seg[i - 1]).normalized()
        F = (X - Tg*X.dot(Tg)).normalized()
        S = Tg.cross(F).normalized()

        def place(u, v, c=seg[i], Tg=Tg, F=F, S=S, r0=rad[i]):
            a = u/r0
            return c + Tg*v + (F*math.cos(a) + S*math.sin(a))*(r0 + 0.006)
        outf = lambda p, c=seg[i], Tg=Tg: (p - c) - Tg*(p - c).dot(Tg)
        if motif == 'star':
            ga_decal(sb, ga_star4(size), place, rings=3, out=outf)
        else:
            for part in ga_fleur_parts(size):
                ga_decal(sb, part, lambda u, v, place=place: place(-u, -v), rings=2, out=outf)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mats = [c_glossy(pfx + ' Bracer', color, rough=0.24, metal=0.9, coat=0.4)]
    if band:
        mats.append(c_glossy(pfx + ' Bracer band', band, rough=0.22, metal=0.2, coat=0.8))
    f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    ms = c_glossy(pfx + ' Bracer star', star, rough=0.3, emit=star, es=glow) if glow else c_glossy(pfx + ' Bracer motif', star, rough=0.3, metal=0.5, coat=0.4)
    f2_obj(pfx + ' ' + name + (' stars' if motif == 'star' else ' fleurs'), sb, [ms], root, coll)


def acc_star_gi(ctx, color='#232A66', trim='#C4CAD6', panel='#7A1E52', fluff=None, hem_z=0.52, top_z=1.40, pad=0.125, flare=0.12, v_z=0.96,
                v_top=0.50, belt_z=0.86, name='Gi'):
    """Orion: a sleeveless navy gi: a deep V with a broad collar edged in silver that lifts off
    the shoulders, a plum panel hanging at the front, silver round the hem and the armholes, and
    white fleece showing in the V."""
    root, coll, pfx, BP, M = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M']
    lift = BP['lift']

    def openf(z):
        if z <= v_z:
            return 0.004
        return max(0.004, v_top*((z - v_z)/(top_z - v_z))**0.85)
    mk = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.6, sheen=0.3), scale=170.0, strength=0.12, dist=0.0012)
    o, spt, hemrow = ga_gown(ctx, name, [mk], hem_z, top_z, pad=pad, flare=flare, rows=32, cols=112, open_fn=openf)
    tb = bmesh.new(); nb = bmesh.new(); pb = bmesh.new()
    zs = [v_z - 0.05 + (top_z + 0.01 - (v_z - 0.05))*k/14 for k in range(15)]
    for (w, ex, bm_) in ((0.130, 0.018, tb), (0.088, 0.028, nb)):
        lf = lambda z: ex + 0.030*((z - zs[0])/(zs[-1] - zs[0]))**2
        left = [spt(z, openf(z) + 0.060, lf(z), lift) for z in zs]
        right = [spt(z, -openf(z) - 0.060, lf(z), lift) for z in zs]
        at = openf(top_z) + 0.060
        back = [spt(top_z + 0.01, at + (TAU - 2*at)*k/30, ex + 0.030, lift) for k in range(1, 30)]
        band = list(reversed(left)) + back + right
        ga_band(bm_, band, [w]*len(band), 0.024, Vector((0, 0, 1)))
    f2_sweep(tb, [p + Vector((0, 0, 0.004)) for p in hemrow], [0.016]*len(hemrow), ring=8, closed=False, caps=True)
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        q = path[max(2, int(len(path)*0.10))]; dv = (path[max(3, int(len(path)*0.10) + 1)] - q).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        f2_sweep(tb, [q + (e1*math.cos(TAU*k/28) + e2*math.sin(TAU*k/28))*0.165 for k in range(28)], [0.017]*28, ring=8, closed=True, caps=False)
    # the panel: plum, hanging from under the sash to a point below the hem line of the jacket's front
    rows = []; nr = 12; nc = 10
    for k in range(nr + 1):
        z = belt_z - (belt_z - (hem_z + 0.03))*k/float(nr)
        half = 0.27 + 0.05*k/float(nr)
        rows.append([spt(z, -half + 2*half*j/float(nc), 0.016, lift) for j in range(nc + 1)])
    w_grid(pb, rows)
    edge = [r_[0] for r_ in rows] + rows[-1][1:-1] + [r_[-1] for r_ in reversed(rows)]
    f2_sweep(tb, [p + (p - Vector((0.0, p.y, p.z))).normalized()*0.006 for p in edge], [0.012]*len(edge), ring=6, closed=False, caps=True)
    for b_ in (tb, nb, pb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' trim', tb, [c_glossy(pfx + ' ' + name + ' trim', trim, rough=0.26, metal=0.85, coat=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' collar', nb, [mk], root, coll)
    op = f2_obj(pfx + ' ' + name + ' panel', pb, [f2_mat(pfx + ' ' + name + ' panel', panel, rough=0.6, sheen=0.3)], root, coll)
    w_solid(op, 0.018)
    specs = []
    for (z, ph, rr) in ((1.04, 0.0, 0.070), (1.13, -0.09, 0.082), (1.13, 0.09, 0.082), (1.23, -0.17, 0.086), (1.23, 0.17, 0.086), (1.22, 0.0, 0.090),
                        (1.32, -0.24, 0.082), (1.32, 0.24, 0.082), (1.32, 0.0, 0.092)):
        specs.append((spt(z, ph, -0.045, lift), rr, 2))
    f2_obj(pfx + ' Chest fleece', c_wool_bm(specs, fluff or GA_STAR_MANE, 41, lump=0.2, freq=2.0), [M['wool']], root, coll)


def acc_puff_tail(ctx, pal=None, R=0.21, seed=47, name='Tail'):
    """A big round tail of curls."""
    root, coll, pfx, BP, M, C = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M'], ctx['C']
    tc = Vector(BP['tail']) + Vector((-R*0.55, 0.0, BP['lift'] + 0.02))
    rnd = random.Random(seed)
    specs = [(tc, R*0.80, 3)]
    for dd in c_fib(40):
        specs.append((tc + dd*(R*0.72), rnd.uniform(0.07, 0.10), 2))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal or C['wool'], seed, lump=0.18, freq=2.0), [M['wool']], root, coll)


def acc_galaxy(ctx, z=2.82, R=0.48, tau=0.75, x=0.32, cols=('#6A3CFF', '#2F6BFF', '#A04CFF'), star='#FFFFFF', flame='#28B8FF', rock='#2A2440',
               name='Galaxy'):
    """Orion: the galaxy he holds up: three spiral arms of light turning round a blazing star,
    blue flames licking off the rim and rocks caught in the turn. For the stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    c = Vector((x, 0.0, z + BP['lift']))
    N = Vector((math.cos(tau), 0.0, math.sin(tau)))
    e1 = Vector((0, 1, 0)); e2 = N.cross(e1).normalized()
    on = lambda rr, a: c + (e1*math.cos(a) + e2*math.sin(a))*rr
    bm = bmesh.new()
    for a_ in range(3):
        pts = []; wd = []
        m = 40
        for i in range(m + 1):
            t = i/float(m)
            pts.append(on(R*(0.10 + 0.90*t), a_*TAU/3 + 1.7*math.pi*t) + N*(0.012*a_))
            wd.append(max(0.012, 0.19*math.sin(math.pi*min(1.0, 0.06 + t*1.1))**0.7*(1.0 - 0.45*t)))
        ga_band(bm, pts, wd, 0.016, lambda t, pts=pts: pts[min(m, int(t*m))] - c, mat_of=lambda i, n_, a_=a_: a_)
    db = bmesh.new()
    c_lathe(db, [(-0.008, 0.0), (-0.008, R*0.52), (0.0, R*0.56), (0.008, R*0.52), (0.008, 0.0)], 40, c_frame_m4(c - N*0.012, N))
    sb = bmesh.new()
    Xv = Vector((1, 0, 0)); Yv = Vector((0, 1, 0)); Zv = Vector((0, 0, 1))
    ga_prism_m(sb, ga_star4(0.30, k=0.10), 0.016, c + N*0.06, Yv, e2, N, mi=0)
    ga_prism_m(sb, ga_star4(0.17, k=0.12, rot=math.pi/4), 0.016, c + N*0.075, Yv, e2, N, mi=0)
    bmesh.ops.create_uvsphere(sb, u_segments=16, v_segments=10, radius=0.062, matrix=Matrix.Translation(c + N*0.06))
    fb = bmesh.new()
    for k in range(7):
        a = TAU*k/7 + 0.3
        p0 = on(R*0.94, a)
        Rd = (p0 - c).normalized(); Tn = N.cross(Rd).normalized()
        L = 0.30 + 0.10*math.sin(k*2.1)
        pts = [p0 + Tn*(L*t) + Rd*(0.16*L*t*t) + N*(0.30*L*t*t) for t in [q/10.0 for q in range(11)]]
        ga_band(fb, pts, [max(0.010, 0.13*math.sin(math.pi*min(1.0, 0.12 + 0.88*q/10.0))**0.8*(1.0 - 0.55*q/10.0)) for q in range(11)], 0.014,
                lambda t, Rd=Rd: Rd)
    rb = bmesh.new()
    rnd = random.Random(19)
    for k in range(6):
        a = TAU*k/6 + 0.9
        p = on(R*rnd.uniform(0.78, 1.06), a) + N*rnd.uniform(0.03, 0.10)
        r = bmesh.ops.create_icosphere(rb, subdivisions=1, radius=rnd.uniform(0.045, 0.075))
        M3 = Quaternion(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0.2, 1))).normalized(), rnd.uniform(0, 3.0)).to_matrix()
        sq = Vector((rnd.uniform(0.8, 1.25), rnd.uniform(0.7, 1.1), rnd.uniform(0.6, 0.95)))
        for v in r['verts']:
            v.co = p + M3 @ Vector((v.co.x*sq.x, v.co.y*sq.y, v.co.z*sq.z))
    for b_ in (bm, db, sb, fb, rb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Galaxy arm %d' % k, col, rough=0.4, emit=col, es=1.6) for k, col in enumerate(cols)], root, coll)
    f2_obj(pfx + ' ' + name + ' dust', db, [c_glossy(pfx + ' Galaxy dust', '#2A1E6A', rough=0.5, emit='#4A2EA8', es=0.8)], root, coll)
    f2_obj(pfx + ' ' + name + ' star', sb, [c_glossy(pfx + ' Galaxy star', star, rough=0.3, emit=star, es=4.5)], root, coll)
    f2_obj(pfx + ' ' + name + ' flames', fb, [c_glossy(pfx + ' Galaxy flame', flame, rough=0.4, emit=flame, es=1.8)], root, coll)
    f2_obj(pfx + ' ' + name + ' rocks', rb, [f2_mat(pfx + ' Galaxy rock', rock, rough=0.55)], root, coll, smooth=False)
# ---- shared by Fernwick, Iona, Morel and Zephyr: a bent hat, a cape in the wind, a fleur-de-lis

def acc_bent_hat(ctx, name='Hat', color='#C4571E', inner=None, tilt=(-0.14, 0.0, 1.0), c0=0.52, off=0.05, brim=0.36, droop=0.10, wave=(3, 0.07, 0.6),
                 wave2=(0.0, 0.0), height=0.62, bend=(-0.55, 0.20), tip=0.10, band='#6B3A1E', band_t=(0.05, 0.17), rough=0.62, nphi=72, hook=0.0):
    """A tall soft hat with a wide wavy brim and a crown that leans over toward its tip: Fernwick's
    ranger hat, Morel's wizard hat. bend is where the tip ends up, back and to the pilot's left,
    in units of the height; tip is how wide the crown still is just under its rounded end; hook
    makes the end of the crown droop back down past its highest point. Keeps
    ctx['hat'] for things that sit on it: pt(t, a, off) is the point on the crown at height t
    (0 the brim, 1 the tip) and angle a round it from the front."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    X = Vector((1, 0, 0))
    e1 = (X - n*X.dot(n)).normalized(); e2 = n.cross(e1)
    s0 = math.sqrt(max(0.0, 1.0 - c0*c0))
    rim = []
    for j in range(nphi):
        a = TAU*j/nphi
        loc, nrm = w_surface(ctx, n*c0 + (e1*math.cos(a) + e2*math.sin(a))*s0)
        rim.append(loc + nrm*off)
    axis_c = sum(rim, Vector())/nphi
    rad = [((p - axis_c) - n*(p - axis_c).dot(n)).length for p in rim]
    hgt = [(p - axis_c).dot(n) for p in rim]
    bv = (e1*bend[0] + e2*bend[1])*height

    def centre(t):
        return axis_c + n*(height*(t - hook*t**4)) + bv*(t**2.2)

    def tangent(t):
        return (n*(height*(1.0 - 4.0*hook*max(0.0, t)**3)) + bv*(2.2*max(0.0, t)**1.2)).normalized()

    def fat(t):
        if t <= 0.92:
            return tip + (1.0 - tip)*(1.0 - t/0.92)**1.2
        return tip*math.sqrt(max(0.0, 1.0 - ((t - 0.92)/0.08)**2))

    def pt(t, a, o=0.0):
        j = (a % TAU)/TAU*nphi
        j0 = int(j) % nphi; j1 = (j0 + 1) % nphi; fr = j - int(j)
        r = (rad[j0] + (rad[j1] - rad[j0])*fr)*fat(t) + o
        hz = (hgt[j0] + (hgt[j1] - hgt[j0])*fr)*max(0.0, 1.0 - t*4.0)
        return centre(t) + n.rotation_difference(tangent(t)) @ ((e1*math.cos(a) + e2*math.sin(a))*r) + n*hz
    ts = [k/18.0*0.92 for k in range(19)] + [0.95, 0.975, 0.992]
    rings = [[pt(t, TAU*j/nphi) for j in range(nphi)] for t in ts]
    bm = bmesh.new(); c_grid(bm, rings, centre(1.0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mh = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=rough, sheen=0.3), scale=150.0, strength=0.12, dist=0.0015)
    mi = f2_mat(pfx + ' ' + name + ' under', inner or w_mix(color, '#000000', 0.28), rough=rough, sheen=0.25)
    f2_obj(pfx + ' ' + name, bm, [mh], H, coll)
    wk, wa, wp = wave

    def brim_pt(a, v):
        j = (a % TAU)/TAU*nphi
        j0 = int(j) % nphi; j1 = (j0 + 1) % nphi; fr = j - int(j)
        p = rim[j0].lerp(rim[j1], fr)
        out = (e1*math.cos(a) + e2*math.sin(a))
        return p + out*(brim*v) + n*((wa*math.sin(wk*a + wp) + wave2[0]*math.sin(a + wave2[1]))*v**1.2 - droop*v**1.4 - 0.008)
    rows = [[brim_pt(TAU*j/nphi, i/8.0) for j in range(nphi + 1)] for i in range(9)]
    brb = bmesh.new(); w_grid(brb, rows)
    bmesh.ops.recalc_face_normals(brb, faces=brb.faces[:])
    brb.faces.ensure_lookup_table()
    f = brb.faces[0]
    if f.normal.dot(n) < 0:
        for f in brb.faces:
            f.normal_flip()
    ob = f2_obj(pfx + ' ' + name + ' brim', brb, [mh, mi], H, coll)
    sm = ob.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.024; sm.offset = -1.0; sm.material_offset = 1
    if band:
        tm = 0.5*(band_t[0] + band_t[1])
        loop = [pt(tm, TAU*j/nphi, 0.010) for j in range(nphi + 1)]
        bb = bmesh.new()
        ga_band(bb, loop, [height*(band_t[1] - band_t[0])]*len(loop), 0.022, lambda t: tangent(tm))
        bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
        f2_obj(pfx + ' ' + name + ' band', bb, [f2_mat(pfx + ' ' + name + ' band', band, rough=0.55, sheen=0.4)], H, coll)
    ctx['hat'] = dict(pt=pt, centre=centre, tangent=tangent, n=n, e1=e1, e2=e2, height=height, band_t=band_t, brim_pt=brim_pt, fat=fat,
                      rad=sum(rad)/nphi)


def ga_hat_frame(ctx, t, a, off=0.0):
    """A point on the hat's crown with the frame there: out of the cloth, round the crown, up it."""
    hat = ctx['hat']
    P = hat['pt'](t, a, off)
    Up = hat['tangent'](t)
    Nn = P - hat['centre'](t); Nn -= Up*Nn.dot(Up); Nn.normalize()
    return P, Nn, Up.cross(Nn).normalized(), Up


def acc_hat_buckle(ctx, gold='#F2C640', a=0.12, w=0.085, h=0.062, r=0.013, name='Hat buckle'):
    """A square gold buckle on the hat's band."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    hat = ctx['hat']
    P, Nn, Tu, Up = ga_hat_frame(ctx, 0.5*(hat['band_t'][0] + hat['band_t'][1]), a, 0.034)
    bm = bmesh.new()
    poly = c_poly('rrect', w=w, h=h, r=0.022)
    f2_sweep(bm, [P + Tu*x + Up*y for x, y in poly], [r]*len(poly), ring=8, closed=True, caps=False)
    f2_sweep(bm, [P + Tu*(-w*0.2) + Up*(h*0.0), P + Tu*(w*0.9) + Nn*0.004], [r*0.8]*2, ring=6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Hat gold', gold, rough=0.22, metal=0.9, coat=0.4)], H, coll)


def acc_wind_cape(ctx, color='#1E8A7A', lining=None, trim='#F2C640', z=1.30, R=0.47, roll=0.075, length=0.98, am0=1.25, wind=(-0.30, -0.95, 0.0),
                  start=(-0.14, -0.10, -0.14), h0=0.16, h1=0.36, sag=0.10, rise=0.0, notch=0.0, waves=1.5, fold_a=0.07, border=1, name='Cape',
                  rows=22, cols=14):
    """A short cape caught by a side wind: a roll of cloth round the neck, and the cape leaving the
    back half of it and streaming out to one side like a flag, so it shows beside the pilot from
    the front. Its top edge comes from the far shoulder across the back of the neck; with notch
    the end is cut into two tails. It has a border in the trim colour. Keeps
    ctx['cape'] = at(s0, t0, off), which gives place(x, y) round the point s0 along (0 the neck,
    1 the end) and t0 across (0 the top edge, 1 the bottom) for laying motifs on it: x runs along
    the cape, y up."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c'])
    zc = z + lift; cx = nc.x; kx = 1.02
    mo = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.55, sheen=0.35), scale=160.0, strength=0.12, dist=0.0012)
    ml = f2_mat(pfx + ' ' + name + ' lining', lining or w_mix(color, '#000000', 0.30), rough=0.5, sheen=0.35)
    mt = f2_mat(pfx + ' ' + name + ' trim', trim, rough=0.4, sheen=0.5)
    rb = bmesh.new()
    loop = [Vector((cx + R*kx*math.cos(TAU*k/64), R*math.sin(TAU*k/64), zc + 0.012*math.sin(3*TAU*k/64))) for k in range(64)]
    ga_tube(rb, loop, [roll*(1.0 + 0.12*math.sin(5*TAU*k/64 + 1.0)) for k in range(64)], ring=14, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    f2_obj(pfx + ' ' + name + ' roll', rb, [mo], root, coll)
    W = Vector(wind).normalized(); Up = Vector((0, 0, 1))
    Nf = Up.cross(W).normalized()
    if Nf.x < 0:
        Nf = -Nf
    C0 = Vector((cx - R*kx + start[0], start[1], zc + start[2]))

    def arc(t):
        a = math.pi - am0 + 2.0*am0*t
        return Vector((cx + (R + roll*0.3)*kx*math.cos(a), (R + roll*0.3)*math.sin(a), zc))

    def hh(s_):
        return h0 + (h1 - h0)*max(0.0, s_)**0.8

    def flag(s_, t):
        c = C0 + W*(length*s_) + Up*(rise*s_ - sag*s_*s_ + 0.035*math.sin(TAU*1.1*s_ + 0.6)*s_)
        rip = fold_a*math.sin(TAU*waves*s_ + 1.4*t + 0.5)*min(1.0, s_*2.5)
        return c + Up*(hh(s_)*(1.0 - 2.0*t)) + Nf*rip

    def P(s_, t):
        s_ = max(0.0, min(1.0, s_)); t = max(0.0, min(1.0, t))
        se = s_*(1.0 - notch*(1.0 - abs(2.0*t - 1.0))**1.5)
        w = min(1.0, se/0.32); w = w*w*(3.0 - 2.0*w)
        return arc(t)*(1.0 - w) + flag(se, t)*w + Vector((-1.0, 0.0, 0.0))*(0.14*math.sin(math.pi*w)*(1.0 - 0.6*t))
    grid = [[P(i/float(rows), j/float(cols)) for j in range(cols + 1)] for i in range(rows + 1)]
    bm = bmesh.new(); w_grid(bm, grid)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    f = bm.faces[(rows*3//4)*cols + cols//2]; f.normal_update()
    if f.normal.dot(Nf) < 0:
        for f in bm.faces:
            f.normal_flip()
    for i in range(rows):
        for j in range(cols):
            if i >= rows - border or j < border or j >= cols - border:
                bm.faces[i*cols + j].material_index = 2
    o = f2_obj(pfx + ' ' + name, bm, [mo, ml, mt, mt, mt], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.024; sm.offset = -1.0
    sm.material_offset = 1; sm.material_offset_rim = 2

    def at(s0, t0, off=0.006):
        e = 0.02
        Nn = (P(s0 + e, t0) - P(s0 - e, t0)).cross(P(s0, t0 - e) - P(s0, t0 + e))
        if Nn.dot(Nf) < 0:
            Nn = -Nn
        Nn.normalize()
        h2 = 2.0*hh(s0)

        def place(x, y):
            return P(s0 + x/length, t0 - y/h2) + Nn*off
        return place, Nn
    ctx['cape'] = at


def ga_fleur_parts(size=1.0):
    """A fleur-de-lis as outlines, each round its own middle: the tall middle petal, the two side
    petals leaning out with a curl at their ends, the band and the foot."""
    up = lambda poly, s, rot, dx, dy: ga_xf2(poly, s*size, rot, dx*size, dy*size)
    parts = [up(ga_leaf_poly(L=1.0, W=0.46, n=18), 1.00, math.pi/2, 0.0, -0.10)]
    for sg in (1, -1):
        parts.append(up(ga_leaf_poly(L=1.0, W=0.40, n=18), 0.72, math.pi/2 - sg*0.85, sg*0.04, -0.08))
        parts.append(up(ga_leaf_poly(L=1.0, W=0.55, n=14), 0.30, -0.9 if sg > 0 else math.pi + 0.9, sg*0.50, 0.36))
    parts.append([(x*size, y*size) for x, y in ((-0.30, -0.20), (0.30, -0.20), (0.30, -0.08), (-0.30, -0.08))])
    parts.append(up(ga_leaf_poly(L=1.0, W=0.46, n=18), 0.42, -math.pi/2, 0.0, -0.20))
    return parts


def ga_sprig_parts(size=1.0, n=5):
    """A sprig as outlines: a stem with leaves alternating up it and one at the tip."""
    parts = [[(x*size, y*size) for x, y in ((-0.022, 0.0), (0.022, 0.0), (0.016, 1.0), (-0.016, 1.0))]]
    for k in range(n):
        y = 0.16 + 0.70*k/float(n - 1)
        sg = 1 if k % 2 == 0 else -1
        parts.append(ga_xf2(ga_leaf_poly(L=1.0, W=0.48, n=14), 0.34*size*(1.0 - 0.25*k/float(n)), math.pi/2 - sg*0.95, 0.0, y*size))
    parts.append(ga_xf2(ga_leaf_poly(L=1.0, W=0.48, n=14), 0.30*size, math.pi/2, 0.0, 0.94*size))
    return parts


def acc_cape_motifs(ctx, kind='sprig', color='#F2C640', at=((0.80, 0.22, 0.26, -1.5708), (0.80, 0.78, 0.26, -1.5708)), metal=0.0, name='Cape motifs'):
    """Motifs on both faces of the cape (how far along, how far across from the top edge, size,
    turn): leafy sprigs for Fernwick, fleurs-de-lis for Iona."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for (u0, v0, size, rot) in at:
        place, Nn = ctx['cape'](u0, v0)
        parts = ga_sprig_parts(size) if kind == 'sprig' else ga_fleur_parts(size)
        inner, Nn2 = ctx['cape'](u0, v0, -0.030)
        for part in parts:
            ga_decal(bm, ga_xf2(part, 1.0, rot), place, rings=2, out=Nn)
            ga_decal(bm, ga_xf2(part, 1.0, rot), inner, rings=2, out=-Nn)
    m = c_glossy(pfx + ' ' + name, color, rough=0.28, metal=metal, coat=0.3) if metal else f2_mat(pfx + ' ' + name, color, rough=0.45, sheen=0.4)
    f2_obj(pfx + ' ' + name, bm, [m], root, coll)


# ---- Fernwick

def acc_hat_feather(ctx, a=-1.05, cream='#FFF3DC', tipc='#F28A1E', rib='#E8D2A8', L=0.80, lean=(-0.35, -0.85, 0.36), leaf=0.22):
    """Fernwick: a long feather tucked in the hat's band, cream with an orange tip."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    hat = ctx['hat']
    P, Nn, Tu, Up = ga_hat_frame(ctx, hat['band_t'][1], a, 0.02)
    D = Vector(lean).normalized()
    path = catmull_open([P - D*0.04, P + D*(L*0.35) + Nn*0.03, P + D*(L*0.72) + Nn*0.02 + Vector((0, 0, -0.03)), P + D*L + Vector((0, 0, -0.10))], 8)
    rb = bmesh.new(); cb = bmesh.new(); ob = bmesh.new(); junk = bmesh.new()
    ga_frond(rb, cb, path, n=13, L=leaf, r0=0.016, ref=Nn, lean=0.80, lift=0.06, W=0.36, t0=0.10, t1=0.66, curl=0.15, droop=0.10)
    ga_frond(junk, ob, path, n=6, L=leaf, r0=0.016, ref=Nn, lean=0.80, lift=0.06, W=0.36, t0=0.70, t1=0.97, curl=0.15, droop=0.10)
    junk.free()
    for b_ in (rb, cb, ob):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Feather rib', rb, [f2_mat(pfx + ' Feather rib', rib, rough=0.5)], H, coll)
    o1 = f2_obj(pfx + ' Feather', cb, [f2_mat(pfx + ' Feather', cream, rough=0.5, sheen=0.6)], H, coll); w_solid(o1, 0.008)
    o2 = f2_obj(pfx + ' Feather tip', ob, [f2_mat(pfx + ' Feather tip', tipc, rough=0.5, sheen=0.6)], H, coll); w_solid(o2, 0.008)


def acc_hat_sprigs(ctx, wood='#7A4A2A', leaf='#5FB83A', at=(1.75, -1.90), L=0.52, leaf_L=0.24, r=0.054, t=0.46):
    """Fernwick: two twigs growing out of the hat like antlers, each forking once, with green
    leaves at their tips."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    hat = ctx['hat']
    bm = bmesh.new(); lb = bmesh.new()
    for a in at:
        P, Nn, Tu, Up = ga_hat_frame(ctx, t, a, -0.01)
        s = 1.0 if math.sin(a) > 0 else -1.0
        Up = Vector((0.0, 0.0, 1.0))
        Nn = Vector((Nn.x*0.3, Nn.y, 0.0)).normalized()
        Tu = Up.cross(Nn).normalized()
        up = (Up*0.86 + Nn*0.50).normalized()
        main = catmull_open([P - up*0.05, P + up*(L*0.45), P + up*(L*0.80) + Nn*0.05, P + up*L + Nn*0.12], 8)
        m = len(main)
        f2_sweep(bm, main, [r - 0.5*r*i/(m - 1.0) for i in range(m)], ring=10, closed=False, caps=True)
        tips = [(main[-1], (main[-1] - main[-3]).normalized())]
        p = main[int(m*0.55)]; D = (Up*0.55 - Nn*0.20 + Tu*(0.75*s)).normalized()
        br = catmull_open([p, p + D*0.12 + Up*0.03, p + D*0.24 + Up*0.10], 6)
        f2_sweep(bm, br, [r*(0.70 - 0.30*i/(len(br) - 1.0)) for i in range(len(br))], ring=8, closed=False, caps=True)
        tips.append((br[-1], (br[-1] - br[-3]).normalized()))
        for (tp, td) in tips:
            bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=r*0.5, matrix=Matrix.Translation(tp))
            side = td.cross(Nn)
            if side.length < 1e-4:
                side = Tu
            side.normalize()
            for (da, ln) in ((0.0, leaf_L), (0.85, leaf_L*0.85), (-0.85, leaf_L*0.85)):
                Dl = (td*math.cos(da) + side*math.sin(da)).normalized()
                w_leaf(lb, tp, Dl, Dl.cross(Nn).normalized(), ln, ln*0.46, curl=0.25, droop=0.10, ns=8, nt=4)
    for b_ in (bm, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Hat twigs', bm, [f2_mat(pfx + ' Twig', wood, rough=0.55, sheen=0.3)], H, coll)
    ol = f2_obj(pfx + ' Hat leaves', lb, [f2_mat(pfx + ' Twig leaf', leaf, rough=0.45, sheen=0.5)], H, coll); w_solid(ol, 0.010)


def acc_leaf_clasp(ctx, gold='#F2C640', dark='#C8901E', z=1.30, R=0.47, roll=0.075, size=0.095, name='Clasp'):
    """Fernwick: the round gold clasp of his cape at the throat, an oak leaf raised on it."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    nc = Vector(BP['neck_c'])
    P = Vector((nc.x + R*1.02 + roll*0.9, 0.0, z + BP['lift'] - 0.02))
    Nn = Vector((1.0, 0.0, 0.10)).normalized()
    Yv = Vector((0, 1, 0)); Vv = Nn.cross(Yv).normalized()
    if Vv.z < 0:
        Vv = -Vv
    bm = bmesh.new(); lb = bmesh.new()
    c_lathe(bm, [(-0.012, 0.0), (-0.012, size), (0.010, size), (0.020, size*0.86), (0.020, 0.0)], 28, c_frame_m4(P, Nn))
    add_torus(bm, c_frame_m4(P + Nn*0.016, Nn), size*0.90, 0.010, 28, 6)
    leaf = [(x*size*1.35, (y - 0.56)*size*1.35) for x, y in ga_oak_leaf()]
    ga_prism_m(lb, leaf, 0.012, P + Nn*0.024, Yv, Vv, Nn, mi=0)
    for b_ in (bm, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Clasp gold', gold, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' leaf', lb, [c_glossy(pfx + ' Clasp leaf', dark, rough=0.3, metal=0.8, coat=0.3)], root, coll)


def acc_satchel_leaf(ctx, side='R', gold='#F2C640', z=0.80, ph=None, W=0.34, Hh=0.26, D=0.12, pad=0.17, size=0.11, name='Satchel leaf'):
    """Fernwick: a gold oak leaf on the flap of his satchel (the same place acc_satchel works out)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    s = 1 if side == 'L' else -1
    ph = s*1.15 if ph is None else ph
    radii, spt = c_coat_shape(BP, 0.50, 1.40, pad + D*0.5, 0.0, 2.4, 0.80)
    P = spt(z, ph, 0.0, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
    U = Vector((0, 0, 1)).cross(Wn).normalized(); V = Vector((0, 0, 1))
    bm = bmesh.new()
    leaf = [(x*size, (y - 0.56)*size) for x, y in ga_oak_leaf()]
    ga_prism_m(bm, leaf, 0.010, P + Wn*(D*0.5 + 0.034) + V*(Hh*0.5 - 0.02 - Hh*0.17), U, V, Wn, mi=0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Satchel leaf', gold, rough=0.25, metal=0.85, coat=0.4)], root, coll)


def acc_compass(ctx, gold='#E8B93A', dial='#FFF6E0', red='#D8322A', navy='#2A3A6A', z=0.99, ph=0.08, R=0.145, top=1.24, name='Compass'):
    """Fernwick: a brass compass hanging on his chest from a fine chain: a round case with a ring
    on top, a pale dial, and a compass rose in red and navy."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    P, d = ga_fleece_pt(ctx, z, ph, 0.055)
    d = Vector(d).normalized()
    Zv = Vector((0, 0, 1)); Vv = (Zv - d*Zv.dot(d)).normalized(); Uu = Vv.cross(d).normalized()
    gb = bmesh.new(); fb = bmesh.new(); rb = bmesh.new()
    M4 = c_frame_m4(P, d, Uu)
    c_lathe(gb, [(-0.020, 0.0), (-0.020, R*0.96), (0.000, R), (0.030, R), (0.044, R*0.90), (0.030, R*0.80), (0.030, 0.0)], 36, M4)
    c_lathe(fb, [(0.030, 0.0), (0.030, R*0.80), (0.036, R*0.78), (0.036, 0.0)], 36, M4)
    add_torus(gb, c_frame_m4(P + Vv*(R + 0.030), d), 0.034, 0.010, 20, 6)
    bmesh.ops.create_uvsphere(gb, u_segments=10, v_segments=6, radius=0.016, matrix=Matrix.Translation(P + d*0.046))
    ga_prism_m(rb, ga_star4(R*0.70, k=0.14), 0.008, P + d*0.040, Uu, Vv, d, mi=0)
    ga_prism_m(rb, ga_star4(R*0.40, k=0.16, rot=math.pi/4), 0.008, P + d*0.0385, Uu, Vv, d, mi=1)
    chain = [P + Vv*(R + 0.060)] + [ga_fleece_pt(ctx, zz, ph*0.5, 0.045)[0] for zz in (z + R + 0.14, 0.5*(z + R + 0.14 + top), top)]
    cpath = catmull_open(chain, 5)
    f2_sweep(gb, cpath, [0.008]*len(cpath), ring=6, closed=False, caps=True)
    for b_ in (gb, fb, rb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, gb, [c_glossy(pfx + ' Compass brass', gold, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' dial', fb, [f2_mat(pfx + ' Compass dial', dial, rough=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' rose', rb, [f2_mat(pfx + ' Compass red', red, rough=0.4), f2_mat(pfx + ' Compass navy', navy, rough=0.4)], root, coll)


def acc_map(ctx, hand='L', paper='#F3E2B4', back='#E0C88E', red='#D8322A', green='#4E9A3A', W=0.64, Hh=0.54, face=(1.0, 0.18, 0.10), name='Map'):
    """Fernwick: a treasure map held open in one hand: a sheet of parchment curling at its edges,
    with a dotted trail, little trees, hills, and a cross where the treasure lies."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    s = 1 if hand == 'L' else -1
    hc = ga_hand(ctx, hand)[0]
    Nn = Vector((face[0], s*face[1], face[2])).normalized()
    Zv = Vector((0, 0, 1)); Vv = (Zv - Nn*Zv.dot(Nn)).normalized(); Uu = Vv.cross(Nn).normalized()
    if Uu.y*s < 0:
        Uu = -Uu
    C = hc + Uu*(W*0.36) + Vv*(Hh*0.22) + Nn*0.05
    km = W/0.50

    def P(x, y):
        u = x/(W*0.5); v = y/(Hh*0.5)
        return (C + Uu*x + Vv*(y*(1.0 + 0.05*math.sin(4.0*u + 0.7))) + Nn*(0.09*u*u*abs(u) - 0.05*v*v + 0.020*math.sin(3.0*u + 1.0)*v))
    rows = [[P(-W*0.5 + W*i/20.0, -Hh*0.5 + Hh*j/14.0) for i in range(21)] for j in range(15)]
    bm = bmesh.new(); w_grid(bm, rows)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.dot(Nn) < 0:
        for f in bm.faces:
            f.normal_flip()
    o = f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Map', paper, rough=0.7), f2_mat(pfx + ' Map back', back, rough=0.7)], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.010; sm.offset = -1.0; sm.material_offset = 1
    place = lambda x, y: P(x, y) + Nn*0.006
    rb = bmesh.new(); gb = bmesh.new()
    dot = c_poly('round', rx=0.015*km, ry=0.015*km)[::4]
    trail = [(-0.19, -0.13), (-0.14, -0.10), (-0.10, -0.06), (-0.07, -0.01), (-0.02, 0.01), (0.03, -0.01), (0.07, -0.05), (0.11, -0.03), (0.13, 0.02)]
    for (x, y) in trail:
        ga_decal(rb, [(x*km + px, y*km + py) for px, py in dot], place, rings=1, out=Nn)
    for rot in (0.785, -0.785):
        ga_decal(rb, ga_xf2([(-0.040, -0.011), (0.040, -0.011), (0.040, 0.011), (-0.040, 0.011)], km, rot, 0.16*km, 0.08*km), place, rings=1, out=Nn)
    for (x, y, sz) in ((-0.17, 0.06, 0.050), (-0.10, 0.11, 0.042), (0.00, 0.12, 0.046), (0.15, -0.12, 0.050), (-0.02, -0.14, 0.040), (0.08, 0.14, 0.036)):
        x, y, sz = x*km, y*km, sz*km*1.15
        ga_decal(gb, ga_round_poly([(x - sz*0.55, y - sz*0.5), (x + sz*0.55, y - sz*0.5), (x, y + sz*0.8)], 1), place, rings=1, out=Nn)
    f2_obj(pfx + ' ' + name + ' trail', rb, [f2_mat(pfx + ' Map red', red, rough=0.6)], root, coll)
    f2_obj(pfx + ' ' + name + ' trees', gb, [f2_mat(pfx + ' Map green', green, rough=0.6)], root, coll)


# ---- Iona

def acc_knight_armor(ctx, steel='#D4D9E2', blue='#2443B8', white='#F6F7FA', hem_z=0.94, top_z=1.40, pad=0.115, name='Armor'):
    """Iona: a knight's plate in silver and blue: a breastplate with a blue field and a
    fleur-de-lis, round pauldrons banded in blue, a pointed blue fauld hanging at the front,
    and greaves with a fleur-de-lis on each shin. The fleece stays free round the hips."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    Xv = Vector((1, 0, 0))
    ms = c_glossy(pfx + ' Steel', steel, rough=0.24, metal=0.9, coat=0.4)
    mb = c_glossy(pfx + ' Enamel', blue, rough=0.22, metal=0.2, coat=0.8)
    mw = c_glossy(pfx + ' Fleur', white, rough=0.3, metal=0.5, coat=0.4)
    o, radii, spt = ga_shell(ctx, name, [ms], hem_z, top_z, pad=pad, flare=0.0, rows=24, cols=96)
    tb = bmesh.new(); bb = bmesh.new(); fb = bmesh.new()
    f2_sweep(tb, [spt(hem_z + 0.012, TAU*k/96, 0.010, lift) for k in range(96)], [0.028]*96, ring=10, closed=True, caps=False)
    f2_sweep(tb, [spt(top_z - 0.010, TAU*k/96, 0.012, lift) for k in range(96)], [0.030]*96, ring=10, closed=True, caps=False)
    poly = ga_round_poly([(-0.19, 0.13), (0.19, 0.13), (0.205, 0.02), (0.115, -0.11), (0.0, -0.17), (-0.115, -0.11), (-0.205, 0.02)], 2)
    pb = bmesh.new(); ga_decal(pb, poly, ga_shell_place(spt, lift, 1.135, 0.0, 0.55, off=0.014), rings=4, out=Xv)
    op = f2_obj(pfx + ' Breastplate', pb, [mb], root, coll); w_solid(op, 0.024)
    edge = ga_shell_place(spt, lift, 1.135, 0.0, 0.55, off=0.026)
    f2_sweep(tb, [edge(u, v) for u, v in poly], [0.015]*len(poly), ring=8, closed=True, caps=False)
    fl = ga_shell_place(spt, lift, 1.125, 0.0, 0.55, off=0.030)
    for part in ga_fleur_parts(0.125):
        ga_decal(fb, part, fl, rings=2, out=Xv)
    # the fauld: a pointed plate over the belly, lying on the fleece
    radii2, spt2 = c_coat_shape(BP, 0.50, 1.40, 0.19, 0.0, 2.4, 0.80)
    fpoly = ga_round_poly([(-0.21, 0.15), (0.21, 0.15), (0.21, -0.03), (0.0, -0.21), (-0.21, -0.03)], 2)
    qb = bmesh.new(); ga_decal(qb, fpoly, ga_shell_place(spt2, lift, 0.78, 0.0, 0.60, off=0.0), rings=4, out=Xv)
    oq = f2_obj(pfx + ' Fauld', qb, [mb], root, coll); w_solid(oq, 0.026)
    edge2 = ga_shell_place(spt2, lift, 0.78, 0.0, 0.60, off=0.014)
    f2_sweep(tb, [edge2(u, v) for u, v in fpoly], [0.015]*len(fpoly), ring=8, closed=True, caps=False)
    fl2 = ga_shell_place(spt2, lift, 0.785, 0.0, 0.60, off=0.018)
    for part in ga_fleur_parts(0.105):
        ga_decal(fb, part, fl2, rings=2, out=Xv)
    sb = bmesh.new()
    for s in (1, -1):
        f2_superell(sb, Vector((0.0, s*0.43, 1.31 + lift)), Vector((1, 0, 0)), Vector((0, s, 0)), Vector((0, 0, 1)), (0.20, 0.18, 0.13), e=(0.6, 0.6, 0.6),
                    seg=28, rings=16)
        sq = lambda c: math.copysign(abs(c)**0.6, c)
        f2_sweep(bb, [Vector((0.198*sq(math.cos(TAU*k/48)), s*0.43 + 0.178*sq(math.sin(TAU*k/48)), 1.275 + lift)) for k in range(48)], [0.028]*48,
                 ring=8, closed=True, caps=False)
    for b_ in (tb, bb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' trim', tb, [ms], root, coll)
    f2_obj(pfx + ' ' + name + ' bands', bb, [mb], root, coll)
    f2_obj(pfx + ' ' + name + ' shoulders', sb, [ms], root, coll)
    ga_leg_tubes(ctx, 'Greaves', [ms, mb], r0=0.100, r1=0.112, z0=0.15 + lift, z1=0.43 + lift, n=16, mat_of=lambda i: 1 if (i < 2 or i > 13) else 0)
    for s in (1, -1):
        gp = ga_leg_place(BP, s, 0.285, 0.0, 0.108, off=0.008)
        for part in ga_fleur_parts(0.062):
            ga_decal(fb, part, gp, rings=2, out=Xv)
    f2_obj(pfx + ' ' + name + ' fleurs', fb, [mw], root, coll)


def acc_lily_shield(ctx, side='L', blue='#2443B8', gold='#F2C640', white='#FBF7EE', R=0.47, at=(0.44, 0.72, 0.98), face=(0.80, 0.55, 0.12), dome=0.07,
                    name='Shield'):
    """Iona: a round shield on her arm: a blue field, a broad gold rim, a white lily with gold
    stamens in the middle and gold scrolls curling up beside its stem."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    s = 1 if side == 'L' else -1
    C = Vector((at[0], s*at[1], at[2] + BP['lift'])); Nn = Vector((face[0], s*face[1], face[2])).normalized()
    Zv = Vector((0, 0, 1)); Vv = (Zv - Nn*Zv.dot(Nn)).normalized(); Uu = Vv.cross(Nn).normalized()
    M4 = c_frame_m4(C, Nn, Uu)
    bb = bmesh.new(); gb = bmesh.new(); wb = bmesh.new()
    c_lathe(bb, [(-0.030, 0.0), (-0.030, R*0.95)] + [(dome*(1.0 - (k/12.0)**2), R*0.90*k/12.0) for k in range(12, -1, -1)], 56, M4)
    c_lathe(gb, [(-0.036, R*0.86), (-0.036, R), (0.000, R*1.02), (0.030, R*0.99), (0.040, R*0.93), (0.024, R*0.86), (-0.036, R*0.86)], 56, M4)
    k = R/0.47

    def place(x, y, o=0.010):
        rr = min(1.0, (x*x + y*y)/((R*0.90)**2))
        return C + Uu*x + Vv*y + Nn*(dome*(1.0 - rr) + o)
    c0 = (0.0, 0.05*k)
    for (ang, L, Wd) in ((90, 0.30, 0.46), (36, 0.29, 0.44), (144, 0.29, 0.44), (-14, 0.23, 0.42), (194, 0.23, 0.42)):
        ga_decal(wb, ga_xf2(ga_leaf_poly(L=1.0, W=Wd, n=18), L*k, math.radians(ang), c0[0], c0[1]), place, rings=2, out=Nn)
    for ang in (72, 90, 108):
        a = math.radians(ang)
        tipx, tipy = c0[0] + 0.135*k*math.cos(a), c0[1] + 0.135*k*math.sin(a)
        ga_decal(gb, ga_xf2([(-0.008, 0.0), (0.008, 0.0), (0.006, 0.12*k), (-0.006, 0.12*k)], 1.0, a - math.pi/2, c0[0] + 0.02*k*math.cos(a), c0[1] + 0.02*k*math.sin(a)),
                 lambda x, y: place(x, y, 0.016), rings=1, out=Nn)
        ga_decal(gb, [(tipx + px, tipy + py) for px, py in c_poly('round', rx=0.018*k, ry=0.018*k)[::4]], lambda x, y: place(x, y, 0.018), rings=1, out=Nn)
    ga_strip_out(gb, [(0.0, c0[1] - 0.01*k), (0.012*k, -0.10*k), (-0.008*k, -0.20*k), (0.0, -0.33*k)], [0.019*k]*4, lambda x, y: place(x, y, 0.012), Nn)
    for sg in (1, -1):
        cl, hw = ga_wave_line(0.25*k, turns=1.10, flip=sg, rot=math.pi*0.5)
        ga_strip_out(gb, [(sg*0.17*k + x, -0.19*k + y) for x, y in cl], [h*1.25 for h in hw], lambda x, y: place(x, y, 0.012), Nn)
        ga_decal(gb, ga_xf2(ga_leaf_poly(L=1.0, W=0.42, n=16), 0.16*k, math.radians(90 - sg*62), sg*0.015*k, -0.22*k), lambda x, y: place(x, y, 0.012), rings=2, out=Nn)
    for b_ in (bb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bb, [c_glossy(pfx + ' Shield blue', blue, rough=0.22, metal=0.2, coat=0.8)], root, coll)
    f2_obj(pfx + ' ' + name + ' gold', gb, [c_glossy(pfx + ' Shield gold', gold, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' lily', wb, [f2_mat(pfx + ' Shield lily', white, rough=0.4, sheen=0.4)], root, coll)


def acc_wing_brooch(ctx, gem='#2A55E0', silver='#D4D9E2', z=1.33, R=0.47, roll=0.045, size=0.066, name='Brooch'):
    """Iona: the clasp of her cape: an oval sapphire in a silver setting with a small wing at each
    side."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    nc = Vector(BP['neck_c'])
    P = Vector((nc.x + R*1.02 + roll*0.9, 0.0, z + BP['lift'] - 0.02))
    Nn = Vector((1.0, 0.0, 0.12)).normalized()
    Yv = Vector((0, 1, 0)); Vv = Nn.cross(Yv).normalized()
    if Vv.z < 0:
        Vv = -Vv
    gb = bmesh.new(); sb = bmesh.new()
    f2_superell(gb, P + Nn*0.018, Nn, Yv, Vv, (0.030, size*1.05, size*0.80), e=(1.0, 1.0, 1.0), seg=24, rings=12)
    f2_sweep(sb, [P + Nn*0.012 + Yv*(size*1.16*math.cos(TAU*k/32)) + Vv*(size*0.92*math.sin(TAU*k/32)) for k in range(32)], [0.015]*32, ring=8,
             closed=True, caps=False)
    for sg in (1, -1):
        for (ang, L) in ((0.10, 0.150), (0.52, 0.125), (0.95, 0.095)):
            D = (Yv*(sg*math.cos(ang)) + Vv*math.sin(ang)).normalized()
            Sx = Nn.cross(D).normalized()
            ga_prism_m(sb, ga_leaf_poly(L=L, W=L*0.36, n=14), 0.014, P + D*(size*1.0) + Nn*0.006, D, Sx, Nn, mi=0)
    for b_ in (gb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' gem', gb, [c_glossy(pfx + ' Sapphire', gem, rough=0.06, coat=1.0, emit=gem, es=0.35)], root, coll)
    f2_obj(pfx + ' ' + name, sb, [c_glossy(pfx + ' Brooch silver', silver, rough=0.24, metal=0.9, coat=0.4)], root, coll)
# ---- Morel

def ga_moon_line(R=1.0, open_a=1.0, fat=0.42, n=16, turn=0.0):
    """A crescent moon as a stroke: the centre line and half-widths of an arc that is fattest in
    the middle and runs out to small round horns. It opens toward +x before `turn`."""
    cl = []; hw = []
    for i in range(n + 1):
        t = i/float(n)
        a = open_a + (TAU - 2*open_a)*t + turn
        cl.append((R*0.80*math.cos(a), R*0.80*math.sin(a)))
        hw.append(R*fat*0.5*(0.12 + 0.88*math.sin(math.pi*t)**0.8))
    return cl, hw


def ga_hat_place(ctx, t0, a0, off=0.008):
    """place(x, y) on the crown of the pilot's hat: x round it from the angle a0, y up it from the
    height t0."""
    hat = ctx['hat']
    r0 = max(0.05, hat['rad']*hat['fat'](t0))

    def place(x, y):
        return hat['pt'](t0 + y/hat['height'], a0 + x/r0, off)
    return place


def acc_hat_moons(ctx, gold='#F2B21E', moons=((0.42, 0.25, 0.11, 0.5), (0.25, -0.95, 0.075, 2.6), (0.27, 1.25, 0.07, 0.9), (0.60, -0.55, 0.06, 2.0)),
                  stars=((0.33, -0.35, 0.034), (0.50, 0.95, 0.030), (0.22, 0.55, 0.030), (0.66, 0.30, 0.028), (0.38, -1.45, 0.030)), name='Hat moons'):
    """Morel: gold crescent moons (height up the crown, angle round it, size, turn) and little
    four-pointed stars (height, angle, size) sewn on his hat."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    hat = ctx['hat']
    bm = bmesh.new()
    for (t0, a0, size, turn) in moons:
        C = hat['centre'](t0)
        cl, hw = ga_moon_line(size, turn=turn)
        ga_strip_out(bm, cl, hw, ga_hat_place(ctx, t0, a0), lambda p, C=C: p - C)
    for (t0, a0, size) in stars:
        C = hat['centre'](t0)
        ga_decal(bm, ga_star4(size, k=0.30), ga_hat_place(ctx, t0, a0), rings=2, out=lambda p, C=C: p - C)
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Hat moon', gold, rough=0.45, sheen=0.3)], H, coll)


def acc_hat_gem(ctx, gem='#22C4B4', gold='#E8A81E', a=0.0, size=0.075, name='Hat gem'):
    """Morel: a round gem in a gold mount on the front of his hat band."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    hat = ctx['hat']
    P, Nn, Tu, Up = ga_hat_frame(ctx, 0.5*(hat['band_t'][0] + hat['band_t'][1]), a, 0.024)
    gb = bmesh.new(); mb = bmesh.new()
    c_lathe(mb, [(-0.012, 0.0), (-0.012, size*1.25), (0.010, size*1.25), (0.018, size*1.05), (0.006, size*0.92), (0.006, 0.0)], 28, c_frame_m4(P, Nn, Tu))
    f2_superell(gb, P + Nn*0.012, Nn, Tu, Up, (0.030, size*0.95, size*0.95), e=(1.0, 1.0, 1.0), seg=24, rings=12)
    for b_ in (gb, mb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, gb, [c_glossy(pfx + ' Hat gem', gem, rough=0.06, coat=1.0, emit=gem, es=0.5)], H, coll)
    f2_obj(pfx + ' ' + name + ' mount', mb, [c_glossy(pfx + ' Hat mount', gold, rough=0.22, metal=0.9, coat=0.4)], H, coll)


def acc_hat_tassels(ctx, gold='#F2B21E', drops=((0.30, 0.05, -0.04), (0.20, -0.07, 0.05)), R=0.050, L=0.16, name='Hat tassels'):
    """Morel: two gold tassels hanging on cords from the tip of his hat (each: how far it hangs,
    and how far its cord swings sideways and forward)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    hat = ctx['hat']
    T = hat['centre'](0.985)
    Dn = Vector((0, 0, -1))
    bm = bmesh.new()
    for (drop, sy, sx) in drops:
        end = T + Dn*drop + Vector((sx, sy, 0.0))
        path = catmull_open([T, T + Dn*(drop*0.45) + Vector((sx*0.7, sy*0.7, 0.0)), end], 6)
        f2_sweep(bm, path, [0.013]*len(path), ring=6, closed=False, caps=True)
        ga_tassel(bm, end, Dn, L=L, R=R, seg=14)
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.030, matrix=Matrix.Translation(T))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Hat tassel', gold, rough=0.5, sheen=0.5)], H, coll)


def acc_spectacles(ctx, gold='#E2A82A', gy=0.105, gz=-0.02, R=0.082, r=0.012, name='Spectacles'):
    """Morel: small round gold spectacles low on his nose: two rims, a bridge over the nose and
    short arms running back to the cheeks. No lenses, so his eyes stay clear."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    X = Vector((1, 0, 0)); cs = {}
    for s in (1, -1):
        P, Nn = ga_face_pt(ctx, s*gy, gz, 0.0)
        F = (Nn*0.5 + X).normalized()
        C = P + F*0.060
        cs[s] = C
        add_torus(bm, c_frame_m4(C, F), R, r, 28, 8)
        side = Vector((0, s, 0))
        a0 = C + (side - F*side.dot(F)).normalized()*R
        a1 = ga_face_pt(ctx, s*(gy + R + 0.15), gz + 0.02, 0.012)[0]
        f2_sweep(bm, [a0, a0.lerp(a1, 0.5) + X*0.02, a1], [r*0.8]*3, ring=6, closed=False, caps=True)
    b0 = cs[1] - Vector((0, R*0.96, 0)); b1 = cs[-1] + Vector((0, R*0.96, 0))
    f2_sweep(bm, catmull_open([b0, b0.lerp(b1, 0.5) + Vector((0.012, 0, 0.022)), b1], 5), [r*0.9]*11, ring=6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Spectacles', gold, rough=0.22, metal=0.9, coat=0.4)], H, coll)


def acc_curl_mustache(ctx, color='#FFFFFF', shade='#E4DDF2', L=0.30, r0=0.062, z0=-0.135, drop=0.11, curl=0.065, seed=17, name='Mustache'):
    """Morel: a great white moustache sweeping out from under his nose and curling up at its ends."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    rnd = random.Random(seed); specs = []
    for s in (1, -1):
        for k in range(12):
            t = k/11.0
            if t < 0.68:
                q = t/0.68
                y = 0.04 + L*q; z = z0 - drop*math.sin(0.5*math.pi*q)
            else:
                q = (t - 0.68)/0.32
                ph = 4.0*q; rho = curl*(1.0 - 0.45*q)
                y = 0.04 + L + rho*math.sin(ph); z = z0 - drop + curl - rho*math.cos(ph)
            p = ga_face_pt(ctx, s*y, z, 0.030)[0]
            specs.append((p + Vector((0.02*(1.0 - t), 0, 0)), r0*(1.0 - 0.52*t)*rnd.uniform(0.94, 1.06), 2))
    pal = lambda k, c, r: w_mix(color, shade, r.random()*0.5)
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal, seed, lump=0.16, freq=2.4), [M['wool']], H, coll)


def acc_bushy_brows(ctx, color='#FFFFFF', shade='#E8E2F2', gx=0.20, gz=0.27, L=0.16, arch=0.025, r=0.034, off=0.05, seed=5, name='Brows'):
    """Morel: short bushy white eyebrows, a row of small curls arched over each eye."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    rnd = random.Random(seed); specs = []
    for s in (1, -1):
        for k in range(6):
            t = -1.0 + 2.0*k/5.0
            p = ga_face_pt(ctx, s*(gx + t*L*0.5), gz + arch*(1.0 - t*t), off)[0]
            specs.append((p, r*(1.15 - 0.30*abs(t))*rnd.uniform(0.9, 1.1), 2))
    pal = lambda k, c, rr: w_mix(color, shade, rr.random()*0.5)
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal, seed, lump=0.14, freq=2.2), [M['wool']], H, coll)


def acc_long_beard(ctx, color='#FFFFFF', shade='#E4DDF2', L=0.46, W=0.32, x0=0.40, z0=-0.46, jaw_gap=0.55, seed=7, n=170, name='Beard'):
    """Morel: a long white beard of soft curls from under the mouth down the chest, narrowing to a
    wavy point, and curls up the jaw on each side that leave the mouth itself clear."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    rnd = random.Random(seed)
    specs = []
    for k in range(n):
        t = rnd.random()**0.85
        z = z0 - L*t
        w = W*(1.0 - t**1.6)*(0.85 + 0.15*math.sin(9.0*t)) + 0.04
        y = rnd.uniform(-1.0, 1.0)*w
        x = x0 + 0.10*(1.0 - t) - 0.18*(y/(W + 0.04))**2 + 0.08*t + rnd.uniform(-0.03, 0.03)
        r = (0.075 + 0.05*(1.0 - t))*rnd.uniform(0.85, 1.2)
        specs.append((Vector((x, y, z)), r, 2))
    for s in (1, -1):
        for k in range(8):
            a = s*(jaw_gap + (1.30 - jaw_gap)*k/7.0)
            p, nrm = ga_head_pt(ctx, (0.55*math.cos(a), math.sin(a), -0.55), 0.03)
            specs.append((p, rnd.uniform(0.07, 0.095), 2))
    pal = lambda k, c, r: w_mix(color, shade, r.random()*0.6)
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal, seed, lump=0.18, freq=2.4), [M['wool']], H, coll)


def acc_robe_moons(ctx, gold='#F2B21E', z=None, band=0.15, n=10, size=0.050, name='Robe trim'):
    """Morel: the border of his robe: two lines of gold piping round the hem with crescent moons
    and little stars between them."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    g = ctx['gown']; spt, lift = g['spt'], g['lift']
    hem = g['hem']
    z0 = ((hem(0.0) if callable(hem) else hem) if z is None else z) + 0.035
    C0 = Vector(BP['torso_c'])
    radial = lambda p: Vector((p.x - C0.x, p.y - C0.y, 0.0))
    pb = bmesh.new(); mb = bmesh.new()
    for zz in (z0, z0 + band):
        f2_sweep(pb, [spt(zz, TAU*k/96, 0.010, lift) for k in range(96)], [0.013]*96, ring=6, closed=True, caps=False)
    for k in range(n):
        ph = TAU*(k + 0.5)/n
        place = ga_shell_place(spt, lift, z0 + band*0.5, ph, 0.62, off=0.010)
        if k % 2 == 0:
            cl, hw = ga_moon_line(size, turn=0.5)
            ga_strip_out(mb, cl, hw, place, radial)
        else:
            ga_decal(mb, ga_star4(size*0.62, k=0.30), place, rings=2, out=radial)
    bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
    m = f2_mat(pfx + ' Robe gold', gold, rough=0.45, sheen=0.3)
    f2_obj(pfx + ' ' + name, pb, [m], root, coll)
    f2_obj(pfx + ' ' + name + ' moons', mb, [m], root, coll)


def acc_spellbook(ctx, hand='R', cover='#8A4A22', page='#FFF3D6', gold='#E8A81E', gem='#22C4B4', ribbon='#F06AA8', ink='#7A4AC8', W=0.30, Hh=0.40,
                  face=(0.63, 0.46, 0.63), name='Spellbook'):
    """Morel: his spellbook, held open on one hand so its pages show: a leather cover with gold
    corners and a gem at the foot of its spine, two leaves of pages bowing up from the spine, a
    ribbon marker, and a moon and lines of writing on the pages. `face` is the way the open pages
    look when it is held in the right hand."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    s = 1 if hand == 'L' else -1
    hc = ga_hand(ctx, hand)[0]
    Nn = Vector((face[0], -s*face[1], face[2])).normalized()
    Zv = Vector((0, 0, 1))
    A = (Zv - Nn*Zv.dot(Nn)).normalized()
    Wd = A.cross(Nn).normalized()
    C = hc + A*(Hh*0.32) + Nn*0.05

    def P(q, u, v, off=0.0):
        k = min(1.0, u/W)
        return C + Wd*(q*u) + A*v + Nn*(0.012 + 0.034*math.sin(math.pi*k**0.7) + off)
    pb = bmesh.new(); cb = bmesh.new(); gb = bmesh.new(); kb = bmesh.new(); ib = bmesh.new(); rb = bmesh.new()
    for q in (1, -1):
        rows = [[P(q, W*i/10.0, -Hh*0.5 + Hh*j/8.0) for i in range(11)] for j in range(9)]
        n0 = len(pb.faces)
        w_grid(pb, rows)
        pb.faces.ensure_lookup_table()
        for f in pb.faces[n0:]:
            f.normal_update()
            if f.normal.dot(Nn) < 0:
                f.normal_flip()
        # the board under this leaf of pages
        c_prism(cb, [(0.0, -Hh*0.5 - 0.022), (W + 0.022, -Hh*0.5 - 0.022), (W + 0.022, Hh*0.5 + 0.022), (0.0, Hh*0.5 + 0.022)], 0.016,
                C - Nn*0.040, Wd*q, A, Nn)
        # A corner wraps the board: it stands 3 mm proud of it on the page side and round the two
        # outer edges (and 6 mm underneath, as it always did). Flush with the board there, its
        # faces lay in the board's, 208 cm2 in all, and gold and leather flickered up close in
        # the game.
        for (cu, cv) in ((W + 0.022, -Hh*0.5 - 0.022), (W + 0.022, Hh*0.5 + 0.022)):
            sv = 1.0 if cv > 0 else -1.0
            c_prism(gb, [(cu + 0.003, cv + sv*0.003), (cu - 0.075, cv + sv*0.003), (cu + 0.003, cv - sv*0.075)], 0.025, C - Nn*0.0415, Wd*q, A, Nn)
    f2_sweep(cb, [C - A*(Hh*0.5 + 0.022) - Nn*0.032, C + A*(Hh*0.5 + 0.022) - Nn*0.032], [0.030, 0.030], ring=12, closed=False, caps=True)
    f2_superell(kb, C - A*(Hh*0.5 + 0.030) - Nn*0.030, A, Wd, Nn, (0.020, 0.036, 0.036), e=(1.0, 1.0, 1.0), seg=16, rings=10)
    add_torus(gb, c_frame_m4(C - A*(Hh*0.5 + 0.026) - Nn*0.030, A, Wd), 0.040, 0.012, 20, 6)
    # the ribbon marker hanging from the foot of the spine
    R0 = C - A*(Hh*0.5 - 0.02) + Nn*0.02
    path = catmull_open([R0, R0 - A*0.10 + Nn*0.02, R0 - A*0.16 - Zv*0.08 + Wd*0.02, R0 - A*0.17 - Zv*0.20 - Wd*0.02], 6)
    ga_band(rb, path, [0.045]*len(path), 0.008, Wd)
    # writing: a moon and lines on one page, a star and lines on the other
    place = lambda q: (lambda x, y: P(q, x, y, 0.004))
    cl, hw = ga_moon_line(0.060, turn=0.6)
    ga_strip_out(ib, [(W*0.50 + x, Hh*0.20 + y) for x, y in cl], hw, place(1), Nn)
    ga_decal(ib, [(W*0.50 + x, Hh*0.20 + y) for x, y in ga_star4(0.050, k=0.30)], place(-1), rings=2, out=Nn)
    for q in (1, -1):
        for j in range(4):
            y0 = Hh*0.02 - j*Hh*0.105
            ww = W*(0.56 if j % 2 == 0 else 0.44)
            ga_decal(ib, [(W*0.20, y0 - 0.008), (W*0.20 + ww, y0 - 0.008), (W*0.20 + ww, y0 + 0.008), (W*0.20, y0 + 0.008)], place(q), rings=1, out=Nn)
    for b_ in (cb, gb, kb, rb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' ' + name + ' pages', pb, [f2_mat(pfx + ' Book page', page, rough=0.7), f2_mat(pfx + ' Book edge', w_mix(page, '#B89A66', 0.35), rough=0.7)],
               root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.034; sm.offset = -1.0; sm.material_offset = 1; sm.material_offset_rim = 1
    f2_obj(pfx + ' ' + name, cb, [c_add_bump(f2_mat(pfx + ' Book cover', cover, rough=0.6, sheen=0.3, coat=0.15), scale=90.0, strength=0.2, dist=0.002)], root, coll)
    f2_obj(pfx + ' ' + name + ' gold', gb, [c_glossy(pfx + ' Book gold', gold, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' gem', kb, [c_glossy(pfx + ' Book gem', gem, rough=0.06, coat=1.0, emit=gem, es=0.5)], root, coll)
    f2_obj(pfx + ' ' + name + ' ribbon', rb, [f2_mat(pfx + ' Book ribbon', ribbon, rough=0.5, sheen=0.5)], root, coll)
    f2_obj(pfx + ' ' + name + ' writing', ib, [f2_mat(pfx + ' Book ink', ink, rough=0.6)], root, coll)


def acc_glow_moth(ctx, hand='L', color='#3FF2C8', body='#F4FFFB', size=0.19, at=(0.10, 0.14, 0.36), es=3.0, name='Moth'):
    """Morel: a moth of green light fluttering just over his raised hand, a trail of sparks curling
    away under it. For the stills only."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    s = 1 if hand == 'L' else -1
    C = ga_hand(ctx, hand)[0] + Vector((at[0], s*at[1], at[2]))
    Nn = Vector((1.0, -0.15*s, 0.10)).normalized()
    Zv = Vector((0, 0, 1)); Vv = (Zv - Nn*Zv.dot(Nn)).normalized(); Uu = Vv.cross(Nn).normalized()
    wb = bmesh.new(); bb = bmesh.new(); sb = bmesh.new()
    for q in (1, -1):
        # A side's two wings lie in one plane (each is spanned by its own D and by Vv, and the
        # two D differ only along Vv), so the hind wing sits 4 mm under the fore wing: at one
        # height their faces shared a plane where the wings overlap.
        for (ang, L, Wd, under) in ((0.55, 1.00, 0.62, 0.0), (-0.55, 0.70, 0.64, 0.004)):
            D = (Uu*(q*math.cos(ang)) + Vv*math.sin(ang) + Nn*0.22).normalized()
            S = (Vv - D*Vv.dot(D)).normalized()
            Nw = D.cross(S).normalized()
            ga_prism_m(wb, ga_leaf_poly(L=L*size, W=Wd*L*size, n=18), 0.006, C + D*(size*0.05) - Nw*(under if Nw.dot(Nn) > 0 else -under), D, S, Nw, mi=0)
        tip = C + Vv*(size*0.36) + Uu*(q*size*0.30) + Nn*0.02
        f2_sweep(bb, catmull_open([C + Vv*(size*0.20), C + Vv*(size*0.32) + Uu*(q*size*0.12), tip], 5), [0.006]*11, ring=6, closed=False, caps=True)
        bmesh.ops.create_uvsphere(bb, u_segments=8, v_segments=6, radius=0.012, matrix=Matrix.Translation(tip))
    f2_sweep(bb, [C - Vv*(size*0.34), C - Vv*(size*0.05), C + Vv*(size*0.14)], [size*0.035, size*0.070, size*0.060], ring=10, closed=False, caps=True)
    bmesh.ops.create_uvsphere(bb, u_segments=12, v_segments=8, radius=size*0.075, matrix=Matrix.Translation(C + Vv*(size*0.20)))
    for k in range(7):
        t = (k + 1)/7.0
        p = C - Vv*(size*0.5 + 0.34*t) + Uu*(0.13*math.sin(5.0*t))*(1.0 - 0.3*t) - Nn*(0.05*t)
        bmesh.ops.create_uvsphere(sb, u_segments=8, v_segments=6, radius=0.018*(1.0 - 0.6*t), matrix=Matrix.Translation(p))
    for b_ in (wb, bb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mg = c_glossy(pfx + ' Moth', color, rough=0.2, coat=0.4, emit=color, es=es)
    f2_obj(pfx + ' ' + name, wb, [mg], root, coll)
    f2_obj(pfx + ' ' + name + ' body', bb, [c_glossy(pfx + ' Moth body', body, rough=0.3, emit=body, es=es*0.6)], root, coll)
    f2_obj(pfx + ' ' + name + ' sparks', sb, [mg], root, coll)


def acc_flying_page(ctx, color='#D9B8F6', at=(0.45, 1.00, 0.82), W=0.26, Hh=0.34, face=(0.85, -0.25, 0.45), name='Page'):
    """Morel: a loose page caught in the air beside him. For the stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    C = Vector((at[0], at[1], at[2] + BP['lift']))
    Nn = Vector(face).normalized()
    Zv = Vector((0, 0, 1)); Vv = (Zv - Nn*Zv.dot(Nn)).normalized(); Uu = Vv.cross(Nn).normalized()
    rows = [[C + Uu*(W*(i/8.0 - 0.5)) + Vv*(Hh*(j/8.0 - 0.5)) + Nn*(0.05*math.sin(math.pi*i/8.0 + 0.6)*(j/8.0 - 0.3) + 0.03*math.sin(2.2*j/8.0))
             for i in range(9)] for j in range(9)]
    bm = bmesh.new(); w_grid(bm, rows)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Page', color, rough=0.7)], root, coll); w_solid(o, 0.008)


# ---- Zephyr

GA_ZEPHYR = ['#FFF0DC', '#FFF8EC', '#F6E4C8', '#FBEBD4']
GA_ZEPHYR_BROWN = ['#B06A3A', '#BC7644', '#A45E30', '#B8703E']
ZEPHYR_PATCHES = ((0.38, -0.28, 0.66, 0.27), (0.08, 0.50, 0.60, 0.22), (-0.42, 0.12, 0.92, 0.27), (-0.20, -0.46, 1.10, 0.20),
                  (0.05, -0.17, 0.40, 0.13), (0.0, 0.17, 0.27, 0.11), (0.16, 0.72, 1.50, 0.17))


def ga_zephyr_wool(k, c, rnd):
    """Zephyr's fleece: cream with brown patches (a palette by position)."""
    brown = any((c - Vector(p[:3])).length < p[3] for p in ZEPHYR_PATCHES)
    return (GA_ZEPHYR_BROWN if brown else GA_ZEPHYR)[rnd.randrange(4)]


def acc_ear_leaf(ctx, side='R', leaf='#4CAF3A', pale='#DDF2A8', band='#F2B21E', d=(-0.10, 0.80, 0.42), lean=(-0.30, 0.45, 0.84), L=0.52, name='Ear leaf'):
    """Zephyr: a long green leaf worn like a feather behind one ear, pale at its foot and bound with
    a gold ring. d and lean are given for the left ear."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    s = 1 if side == 'L' else -1
    P, Nn = ga_head_pt(ctx, (d[0], s*d[1], d[2]), 0.02)
    D = Vector((lean[0], s*lean[1], lean[2])).normalized()
    path = catmull_open([P - D*0.05, P + D*(L*0.35) + Nn*0.03, P + D*(L*0.70) + Nn*0.04, P + D*L + Nn*0.02], 8)
    rb = bmesh.new(); cb = bmesh.new(); ob = bmesh.new(); junk = bmesh.new(); gb = bmesh.new()
    ga_frond(rb, cb, path, n=15, L=0.17, r0=0.014, ref=Nn, lean=0.85, lift=0.05, W=0.40, t0=0.30, t1=0.97, curl=0.12, droop=0.08)
    ga_frond(junk, ob, path, n=5, L=0.13, r0=0.014, ref=Nn, lean=0.85, lift=0.05, W=0.40, t0=0.12, t1=0.27, curl=0.12, droop=0.08)
    junk.free()
    i = max(1, len(path)//10)
    add_torus(gb, c_frame_m4(path[i], (path[i + 1] - path[i - 1]).normalized()), 0.026, 0.012, 16, 6)
    for b_ in (rb, cb, ob, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' rib', rb, [f2_mat(pfx + ' Ear leaf rib', pale, rough=0.5)], H, coll)
    o1 = f2_obj(pfx + ' ' + name, cb, [f2_mat(pfx + ' Ear leaf', leaf, rough=0.45, sheen=0.5)], H, coll); w_solid(o1, 0.008)
    o2 = f2_obj(pfx + ' ' + name + ' foot', ob, [f2_mat(pfx + ' Ear leaf foot', pale, rough=0.5, sheen=0.5)], H, coll); w_solid(o2, 0.008)
    f2_obj(pfx + ' ' + name + ' ring', gb, [c_glossy(pfx + ' Ear leaf ring', band, rough=0.22, metal=0.9, coat=0.4)], H, coll)


def acc_leaf_glider(ctx, leaf='#43A636', under='#6CC24A', vein='#B9E36A', rope='#C8963C', wood='#8A5A2E', dew='#E6F27A', z=2.70, span=2.10, depth=1.05,
                    arch=0.30, tilt=0.50, x=0.20, grip=0.10, name='Glider'):
    """Zephyr: the great leaf he glides under, a wooden handle in each hand and ropes running up to
    its ribs, with drops of dew on it. He keeps it in the game, built lighter there (GLB_UNSUB);
    the veins on its underside are their own part, which the game copy leaves out."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    C = Vector((x, 0.0, z + BP['lift']))
    ct, st = math.cos(tilt), math.sin(tilt)
    Fx = Vector((ct, 0.0, -st)); Sy = Vector((0, 1, 0)); Nn = Vector((st, 0.0, ct))

    def P(u, v, off=0.0):
        hw = max(0.0, 1.0 - abs(u)**2.2)**0.62
        w = v*hw
        return C + Sy*(u*span*0.5) + Fx*(w*depth*0.5) + Nn*(-arch*u*u - 0.10*w*w + 0.035*math.sin(3.0*math.pi*u)*abs(u) + off)
    NU, NV = 40, 12
    rows = [[P(-0.985 + 1.97*i/NU, -1.0 + 2.0*j/NV) for i in range(NU + 1)] for j in range(NV + 1)]
    bm = bmesh.new(); w_grid(bm, rows)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    f = bm.faces[(NV//2)*NU + NU//2]; f.normal_update()
    if f.normal.dot(Nn) < 0:
        for f in bm.faces:
            f.normal_flip()
    o = f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Glider leaf', leaf, rough=0.4, sheen=0.4, coat=0.3), f2_mat(pfx + ' Glider under', under, rough=0.45, sheen=0.4)],
               root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.022; sm.offset = -1.0; sm.material_offset = 1; sm.material_offset_rim = 1
    vb = bmesh.new(); ub = bmesh.new(); rb = bmesh.new(); hb = bmesh.new(); db = bmesh.new()
    for off, eb in ((0.008, vb), (-0.030, ub)):
        mid = [P(-0.97 + 1.94*i/30.0, 0.0, off) for i in range(31)]
        f2_sweep(eb, mid, [0.020*(0.45 + 0.55*math.sin(math.pi*i/30.0)) for i in range(31)], ring=8, closed=False, caps=True)
        for k in range(1, 8):
            u0 = -1.0 + 2.0*k/8.0
            for sv in (1, -1):
                pts = [P(u0 + 0.10*t*(1 if u0 >= 0 else -1), sv*0.92*t, off) for t in (0.0, 0.25, 0.5, 0.75, 1.0)]
                f2_sweep(eb, pts, [0.012 - 0.007*q/4.0 for q in range(5)], ring=6, closed=False, caps=True)
    for sgn, side in ((1, 'L'), (-1, 'R')):
        hc = ga_hand(ctx, side)[0]
        f2_sweep(hb, [hc - Sy*grip + Vector((0, 0, 0.02)), hc + Sy*grip + Vector((0, 0, 0.02))], [0.032, 0.032], ring=10, closed=False, caps=True)
        for (du, dv) in ((0.30, 0.15), (0.58, -0.10), (0.84, 0.10)):
            top = P(sgn*du, dv, -0.030)
            a = hc + Sy*(sgn*(du - 0.58)*grip*2.6) + Vector((0, 0, 0.04))
            f2_sweep(rb, catmull_open([a, a.lerp(top, 0.5) + Vector((0.02, 0, -0.03)), top], 5), [0.011]*11, ring=6, closed=False, caps=True)
    for (u, v, r) in ((-0.62, 0.55, 0.050), (-0.20, 0.72, 0.040), (0.34, 0.60, 0.058), (0.74, 0.30, 0.044), (0.05, -0.15, 0.036)):
        bmesh.ops.create_uvsphere(db, u_segments=14, v_segments=10, radius=r, matrix=Matrix.Translation(P(u, v, r*0.55)))
    for b_ in (vb, ub, rb, hb, db):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mvn = f2_mat(pfx + ' Glider vein', vein, rough=0.45, sheen=0.3)
    f2_obj(pfx + ' ' + name + ' veins', vb, [mvn], root, coll)
    f2_obj(pfx + ' ' + name + ' veins under', ub, [mvn], root, coll)
    f2_obj(pfx + ' ' + name + ' ropes', rb, [f2_mat(pfx + ' Glider rope', rope, rough=0.6)], root, coll)
    f2_obj(pfx + ' ' + name + ' handles', hb, [f2_mat(pfx + ' Glider wood', wood, rough=0.55, sheen=0.3)], root, coll)
    f2_obj(pfx + ' ' + name + ' dew', db, [c_glossy(pfx + ' Glider dew', dew, rough=0.05, coat=1.0, emit=dew, es=0.25)], root, coll)


# ---- the pilots

ARM_SIGN_R = [(0.02, -0.40, 1.24), (0.32, -0.50, 1.04), (0.60, -0.14, 1.10)]
GA_KIRI = ['#655D70', '#71697C', '#595164', '#7A7286']
GA_KIRI_MANE = ['#F6F0FB', '#FFFFFF', '#E6DCF4', '#EDE4F8']


def ga_kiri_crown(k, c, rnd):
    """Kiri's head wool: white under the mane (the top, and the side it sweeps to), grey elsewhere."""
    white = c.z > 0.16 and c.y > -0.30 + 0.5*max(0.0, 0.30 - c.z)
    return (GA_KIRI_MANE if white else GA_KIRI)[rnd.randrange(4)]


CAST['Kiri'] = ga_cast('Kiri', 251, iris='#36A65B', arm_l=ARM_BACK_L, arm_r=ARM_SIGN_R,
                       skin=dict(base='#4A4254', muzzle='#6E5E78', nose='#2A2028', lip='#6A4A5A', earin='#F2707E', hoof='#4A3038', limb='#4A4254',
                                 blush='#E8483C', blush_k=0.0),
                       face=dict(m_w=0.10, m_h=0.03, teeth_n=0, tongue=None),
                       eyes=dict(lid=0.25, lid_tilt=0.50, rim='#140C10'),
                       crown_pal=ga_kiri_crown,
                       keep=ga_waist_keep(0.78),
                       acc=[('acc_ram_horns', dict(color='#5A4A52', dark='#33282E', metal=0.05, rough=0.45, r0=0.20, R0=0.105, R1=0.030, turns=1.05,
                                                   ridges=11, base_dir=(-0.06, 0.50, 0.86), out=(0.0, 0.20, 0.08))),
                            ('acc_curl_plume', dict(name='Mane', r=0.115, seed=113, palette=GA_KIRI_MANE, plumes=[
                                ((0.20, -0.05, 0.98), [(0.04, 0.02, 0.18), (-0.04, 0.10, 0.34), (-0.18, 0.20, 0.40), (-0.32, 0.26, 0.32)], 1.5),
                                ((-0.05, 0.30, 0.98), [(-0.04, 0.16, 0.12), (-0.10, 0.36, 0.10), (-0.16, 0.52, -0.04)], 1.5),
                                ((0.55, -0.22, 0.82), [(0.10, 0.12, 0.02), (0.12, 0.34, -0.06), (0.06, 0.54, -0.20), (-0.02, 0.66, -0.40)], 1.35),
                                ((0.05, 0.52, 0.82), [(0.0, 0.18, 0.0), (-0.04, 0.32, -0.22), (-0.06, 0.38, -0.50), (-0.02, 0.36, -0.78), (0.06, 0.30, -0.98)], 1.45),
                                ((-0.35, 0.42, 0.80), [(-0.08, 0.18, -0.04), (-0.14, 0.30, -0.28), (-0.14, 0.34, -0.58), (-0.08, 0.32, -0.84)], 1.35),
                                ((-0.55, 0.05, 0.80), [(-0.14, 0.06, 0.0), (-0.26, 0.14, -0.18), (-0.30, 0.20, -0.44)], 1.3),
                                ((0.30, -0.42, 0.86), [(0.04, -0.12, 0.06), (0.04, -0.26, 0.0), (0.0, -0.34, -0.14)], 1.0),
                                ((0.70, 0.0, 0.70), [(0.08, 0.04, -0.04), (0.12, 0.08, -0.14)], 0.8)])),
                            # the flick that stands up off the parting and curls over
                            ('acc_mane', dict(name='Flick', w=0.085, colors=('#F6F0FB',), locks=[
                                ([(0.15, -0.12, 1.0, 0.03), (0.08, -0.08, 0.78), (0.02, 0.0, 0.96), (-0.10, 0.12, 1.06), (-0.22, 0.20, 1.02),
                                  (-0.28, 0.24, 0.90)], 1.0, 0, 0.85)])),
                            ('acc_brows', dict(color='#3A3440', gz=0.325, tilt=0.50, L=0.20, r=0.030, off=0.07)),
                            ('acc_face_mask', dict(color='#0F8A80', top=-0.15)),
                            ('acc_cheek_marks', dict(color='#E8483C', n=3, gy=0.31, gz=-0.035, L=0.050, w=0.020, gap=0.036)),
                            ('acc_wind_scarf', dict(color='#0F8A80', tip='#A8CC3A')),
                            ('acc_baggy_trousers', dict(color='#18225E', z0=0.30, r_max=0.215)),
                            ('acc_knot_rope', dict(color='#EFE0C8', z=0.82, pad=0.17)),
                            ('ga_leg_wool', dict(z0=0.15, z1=0.30, r=0.058, R=0.074)),
                            ('acc_mist', dict()),
                            ('acc_blown_leaves', dict(at=((0.30, 1.30, 2.30, 0.30, 0, 0.6), (0.50, -1.30, 1.05, 0.26, 0, 2.2)),
                                                      cols=('#E0322A', '#F2781E', '#F2B81E')))])
CAST['Kiri']['wool'] = GA_KIRI

ARM_FAN_UP_L = [(0.02, 0.40, 1.24), (0.10, 0.72, 1.38), (0.20, 0.84, 1.64)]
ARM_FAN_LOW_R = [(0.02, -0.40, 1.22), (0.22, -0.62, 1.10), (0.44, -0.60, 1.00)]
GA_TSUBAKI = ['#FF8FB4', '#FFA4C2', '#FF7EA8', '#FFB6CE']

CAST['Tsubaki'] = ga_cast('Tsubaki', 252, iris='#C8203A', arm_l=ARM_FAN_UP_L, arm_r=ARM_FAN_LOW_R,
                          skin=dict(hoof='#4A2A22', blush_k=0.30),
                          body=dict(arm_mode='skin', arm_skin_r=0.078, thigh_r=0.15),
                          face=dict(m_w=0.25, m_h=0.22, teeth_n=6, tongue='in'),
                          ear=dict(dir=(0.05, 1.0, -0.55), inner=(-1.0, 0.0, 0.2), L=0.62, W=0.19),
                          eyes=dict(R=0.14, lid=0.06),
                          keep=ga_closed_keep(0.56, 1.40),
                          acc=[('acc_cloud_buns', dict()), ('acc_camellia_bows', dict()),
                               ('acc_lashes', dict(color='#3A1420', R=0.14)),
                               ('acc_cheek_marks', dict(color='#E8483C', n=2, gy=0.30, gz=-0.05)),
                               ('acc_ear_tips', dict(color='#6B3A2A', t0=0.60)),
                               ('acc_camellia_dress', dict(color='#5E1030')),
                               ('acc_sash', dict(color='#FF7A90', z=0.93, w=0.10, knot=0.85,
                                                 tails=[(((0.10, 0.25, 0.05), (0.16, 0.55, 0.12), (0.10, 0.90, 0.02)), 0.15, 1.2),
                                                        (((0.08, 0.22, -0.10), (0.18, 0.48, -0.26), (0.20, 0.74, -0.42)), 0.13, -0.9)])),
                               ('ga_leg_wool', dict(z0=0.40, z1=0.58, r=0.075, R=0.088)),
                               ('acc_fan', dict(hand='L', D=(0.0, 0.22, 0.97), Wn=(1.0, 0.10, 0.0), paper='#C8102A', fold='#A00A20')),
                               ('acc_fan', dict(hand='R', D=(0.10, -0.40, -0.90), Wn=(1.0, -0.15, 0.10), name='Fan low', paper='#C8102A', fold='#A00A20')),
                               ('acc_petals', dict(at=((0.60, 1.25, 2.30, 0.13, 0, 0.5), (0.30, -1.30, 2.00, 0.12, 1, 1.9), (0.70, -1.20, 0.50, 0.14, 2, 3.1),
                                                       (0.50, 1.35, 0.75, 0.12, 1, 4.4), (0.90, 0.55, 0.30, 0.11, 0, 5.2), (0.20, -1.45, 1.25, 0.10, 2, 0.9),
                                                       (0.80, 0.90, 2.60, 0.10, 1, 2.6))))])
CAST['Tsubaki']['wool'] = GA_TSUBAKI
CAST['Tsubaki']['head']['crown_pal'] = GA_TSUBAKI


ARM_BRUSH_L = [(0.02, 0.40, 1.24), (0.32, 0.54, 1.12), (0.56, 0.36, 1.22)]
ARM_BRUSH_R = [(0.02, -0.40, 1.22), (0.30, -0.56, 0.98), (0.52, -0.34, 0.94)]

CAST['Sumi'] = ga_cast('Sumi', 253, iris='#6B3A1E', arm_l=ARM_BRUSH_L, arm_r=ARM_BRUSH_R,
                       skin=dict(hoof='#5A3A2E'),
                       ear=dict(dir=(0.0, 1.0, -0.14), L=0.62, W=0.19),
                       face=dict(m_w=0.27, m_h=0.22, teeth_n=7, tongue='in', fangs=True, fang_len=0.075, m_tilt=0.04),
                       eyes=dict(R=0.125, lid=0.20, lid_tilt=0.42),
                       crown_pal=ga_ink_crown,
                       keep=ga_gown_keep(0.50),
                       acc=[('acc_ram_horns', dict(color='#5A4638', dark='#2A1E1A', metal=0.08, rough=0.40, r0=0.23, R0=0.125, ridges=20, turns=1.25,
                                                   base_dir=(-0.06, 0.52, 0.86), out=(0.0, 0.22, 0.08))),
                            ('acc_brows', dict(color='#2A2228', gz=0.35, tilt=0.50, L=0.24, r=0.048, off=0.11)),
                            ('ga_one_ear', dict(side='R')),
                            ('acc_ink_mark', dict(side='L')),
                            ('acc_cheek_marks', dict(color='#E8483C', n=3, gy=0.30, gz=-0.06)),
                            ('acc_kimono', dict(color='#18225E')),
                            ('acc_sash', dict(name='Obi', color='#F2B81E', z=0.90, w=0.15, knot=1.05, knot_r=0.070, bow=0.10,
                                              tails=[(((0.10, 0.22, 0.02), (0.18, 0.52, 0.06), (0.14, 0.86, -0.06)), 0.16, 1.1),
                                                     (((0.08, 0.18, -0.12), (0.14, 0.40, -0.26), (0.12, 0.62, -0.36)), 0.14, -0.8)])),
                            ('ga_leg_wool', dict(z0=0.22, z1=0.58, r=0.072, R=0.086, pal=ga_ink_wool)),
                            ('acc_ink_brush', dict()),
                            ('acc_ink_swoosh', dict())])
CAST['Sumi']['wool'] = ga_ink_wool

GA_RYOKU = ['#5E9A12', '#72AE1E', '#508A0A', '#84BE2A']

CAST['Ryoku'] = ga_cast('Ryoku', 254, iris='#B5651D', arm_l=ARM_GUARD_L, arm_r=ARM_STRIKE_R,
                        skin=dict(base='#EEB04E', muzzle='#F6CC80', limb='#EEB04E', hoof='#5A3423', blush_k=0.0),
                        body=dict(arm_mode='skin', arm_skin_r=0.088),
                        face=dict(m_w=0.26, m_h=0.21, teeth_n=7, tongue='in', fangs=True, fang_len=0.07, m_tilt=0.03),
                        eyes=dict(lid=0.10, lid_tilt=0.40),
                        keep=ga_gown_keep(0.50),
                        acc=[('acc_curl_plume', dict(name='Mane', r=0.12, seed=127, palette=GA_RYOKU, plumes=ga_mirror_plumes([
                                ((0.15, 0.0, 1.0), [(0.02, 0.0, 0.20), (0.0, 0.06, 0.40), (-0.12, 0.10, 0.52), (-0.26, 0.06, 0.48)], 1.6),
                                ((0.05, 0.35, 0.95), [(0.0, 0.14, 0.16), (-0.06, 0.32, 0.24), (-0.16, 0.46, 0.18)], 1.45),
                                ((-0.05, 0.60, 0.75), [(-0.02, 0.20, 0.04), (-0.08, 0.40, -0.04), (-0.14, 0.54, -0.22), (-0.12, 0.60, -0.44)], 1.5),
                                ((-0.45, 0.55, 0.55), [(-0.10, 0.16, -0.10), (-0.16, 0.30, -0.36), (-0.14, 0.38, -0.66), (-0.04, 0.46, -0.86)], 1.5),
                                ((-0.80, 0.25, 0.50), [(-0.16, 0.06, -0.10), (-0.26, 0.12, -0.36), (-0.28, 0.16, -0.66)], 1.5),
                                ((-0.90, 0.0, 0.45), [(-0.18, 0.0, -0.08), (-0.30, 0.0, -0.34), (-0.30, 0.0, -0.62)], 1.5),
                                ((0.55, 0.22, 0.80), [(0.08, 0.06, 0.02), (0.10, 0.14, -0.08)], 0.9)]))),
                             ('acc_nub_horns', dict(color='#8A4A2A', tip='#5A2E1A', L=0.42, R0=0.105, base_dir=(0.30, 0.50, 0.74), lean=(0.22, 0.82, 0.52),
                                                    hook=0.14, ridges=5)),
                             ('acc_brows', dict(color='#FFF3DC', gz=0.32, tilt=0.46, L=0.27, r=0.052, wool=True, puff=1.25, off=0.10)),
                             ('acc_jaw_ruff', dict()),
                             ('acc_cheek_marks', dict(color='#E8483C', n=3, gy=0.31, gz=-0.05)),
                             ('acc_kungfu_vest', dict()),
                             ('acc_baggy_trousers', dict(color='#F6EFE0', z0=0.22, r_cuff=0.10, r_max=0.25, swell=0.34, spread=0.09, cuff='#FFFFFF')),
                             ('acc_knot_rope', dict(color='#D8232F', z=0.80, r=0.040, knot=-0.85, ends=(0.40, 0.30), cap='#F2C640', spread=1.6)),
                             ('acc_bandages', dict()),
                             ('acc_jade_swirl', dict(hand='R'))])
CAST['Ryoku']['wool'] = GA_RYOKU
CAST['Ryoku']['head']['crown_pal'] = GA_RYOKU


ARM_LOTUS_L = [(0.02, 0.40, 1.22), (0.20, 0.66, 1.02), (0.40, 0.84, 1.08)]
GA_LOTUS = ['#FFF4E6', '#FFFFFF', '#F6E6CE', '#FBECD8']

CAST['Lotus'] = ga_cast('Lotus', 255, arm_l=ARM_LOTUS_L,
                        skin=dict(base='#7C46B6', muzzle='#9668CC', earin='#8E5CC4', nose='#4A2A6A', lip='#6A3A7A', hoof='#4A2E26', blush='#F2708E',
                                  blush_k=0.6),
                        ear=dict(dir=(0.0, 1.0, -0.40), L=0.68, W=0.20),
                        face=dict(m_w=0.26, m_h=0.25, teeth_n=6, tongue='in'),
                        eyes=dict(closed=('L', 'R')),
                        crown_pal=GA_LOTUS,
                        keep=ga_gown_keep(0.46),
                        acc=[('acc_topknot', dict()), ('acc_brow_pearl', dict()),
                             ('ga_one_ear', dict(side='L', color='#FFF4E6')), ('ga_one_ear', dict(side='R', color='#FFF4E6')),
                             ('acc_cheek_marks', dict(color='#F0506A', n=3, gy=0.30, gz=-0.05)),
                             ('acc_kimono', dict(name='Robe', color='#E67600', lining='#C82E10', collar='#F8BC2E', hem_z=0.46, flare=0.16, v_z=1.00,
                                                 v_top=0.40, drop=0.36, body_waves=(), sleeve_waves=())),
                             ('acc_kasaya', dict(color='#C82E10')),
                             ('acc_prayer_beads', dict()),
                             ('ga_leg_wool', dict(z0=0.20, z1=0.48, r=0.074, R=0.088)),
                             ('acc_palm_orbs', dict()), ('acc_lotus_seat', dict()),
                             ('acc_petals', dict(at=((0.50, 1.05, 2.45, 0.13, 0, 0.5), (0.30, -1.08, 2.20, 0.12, 1, 1.9), (0.60, -1.05, 0.95, 0.12, 2, 3.1),
                                                     (0.50, 1.10, 0.80, 0.11, 1, 4.4), (0.20, -0.95, 2.75, 0.10, 2, 0.9), (0.70, 0.80, 2.80, 0.10, 1, 2.6))))])
CAST['Lotus']['wool'] = GA_LOTUS

ARM_STAR_L = [(0.02, 0.40, 1.24), (0.20, 0.74, 1.50), (0.26, 0.80, 1.96)]

CAST['Orion'] = ga_cast('Orion', 256, iris='#2F7BEA', arm_l=ARM_STAR_L,
                        skin=dict(base='#4E4658', muzzle='#F3D2C4', limb='#4E4658', hoof='#3A2A30', blush='#F0506A', blush_k=0.35),
                        ear=dict(dir=(-0.40, 1.0, -0.22)),
                        face=dict(m_w=0.26, m_h=0.27, teeth_n=6, tongue='in', fangs=True, fang_len=0.07),
                        eyes=dict(lid=0.16, lid_tilt=0.46, glow=0.6),
                        crown_pal=GA_STAR_MANE,
                        keep=ga_gown_keep(0.50),
                        acc=[('acc_bull_horns', dict()),
                             ('acc_curl_plume', dict(name='Mane', r=0.115, seed=131, palette=GA_STAR_MANE, taper=0.78, plumes=ga_mirror_plumes([
                                 ((0.22, 0.0, 0.97), [(0.02, 0.0, 0.22), (-0.05, 0.02, 0.44), (-0.02, 0.06, 0.62), (0.06, 0.08, 0.70)], 1.8),
                                 ((0.12, 0.26, 0.94), [(0.0, 0.08, 0.14), (-0.04, 0.16, 0.24)], 1.3),
                                 ((-0.25, 0.0, 0.97), [(-0.06, 0.0, 0.16), (-0.14, 0.0, 0.26)], 1.4),
                                 ((0.45, 0.30, 0.78), [(0.06, 0.08, -0.02), (0.06, 0.18, -0.12)], 0.9)]))),
                             ('acc_jaw_ruff', dict(pal=GA_STAR_MANE, n=5, r=(0.085, 0.11))),
                             ('acc_brows', dict(color='#2A2430', gz=0.35, tilt=0.52, L=0.23, r=0.046, off=0.11)),
                             ('acc_cheek_marks', dict(color='#F0506A', n=3, gy=0.31, gz=-0.04)),
                             ('acc_star_gi', dict(color='#141A4A', panel='#6A1446')),
                             ('acc_baggy_trousers', dict(color='#141A4A', z0=0.30, r_max=0.22, cuff='#6A1446')),
                             ('acc_sash', dict(color='#7A2CC0', z=0.88, w=0.12, knot=0.55, knot_r=0.075,
                                               tails=[(((0.10, 0.24, 0.06), (0.18, 0.56, 0.16), (0.14, 0.92, 0.10)), 0.17, 1.2),
                                                      (((0.08, 0.20, -0.10), (0.16, 0.46, -0.24), (0.16, 0.74, -0.40)), 0.15, -0.9)])),
                             ('acc_bracers', dict()),
                             ('acc_puff_tail', dict(pal=GA_STAR_MANE)),
                             ('ga_leg_wool', dict(z0=0.15, z1=0.32, r=0.060, R=0.076)),
                             ('acc_galaxy', dict())])
CAST['Orion']['wool'] = ['#4E4658', '#5A5264', '#463E50', '#625A6C']

ARM_MAP_L = [(0.02, 0.40, 1.22), (0.24, 0.60, 1.02), (0.46, 0.56, 1.10)]
ARM_RUN_R = [(0.02, -0.40, 1.22), (0.14, -0.64, 1.02), (0.34, -0.54, 1.06)]
GA_FERN = ['#FFF0D4', '#FFF8E6', '#F6E2BC', '#FBEACB']
FERN_HAT = (-0.20, 0.0, 1.0)

CAST['Fernwick'] = ga_cast('Fernwick', 257, iris='#3FA82A', arm_l=ARM_MAP_L, arm_r=ARM_RUN_R, crown=False, backwool=False,
                           skin=dict(hoof='#5A3423', blush='#F2703A', blush_k=0.0),
                           ear=dict(dir=(0.0, 1.0, -0.12), L=0.66, W=0.20),
                           face=dict(m_dir=(1.0, 0.0, -0.46), m_w=0.27, m_h=0.26, teeth_n=6, tongue='in'),
                           eyes=dict(R=0.14, lid=0.04, glow=0.5),
                           acc=[('ga_head_curls', dict(name='Hair', n=320, seed=331, pal=GA_FERN,
                                                       keep=ga_hat_band(FERN_HAT, -0.30, 0.68, front=0.30, fringe=0.46))),
                                ('acc_bent_hat', dict(color='#9E3606', inner='#6A2408', tilt=FERN_HAT, c0=0.58, brim=0.42, droop=0.05,
                                                      wave=(2, 0.10, -1.5708), wave2=(0.06, 0.0), height=0.40, bend=(-0.85, 0.15), tip=0.34,
                                                      band='#5A2E14', band_t=(0.08, 0.30))),
                                ('acc_hat_buckle', dict(w=0.068, h=0.058)),
                                ('acc_hat_feather', dict()),
                                ('acc_hat_sprigs', dict()),
                                ('acc_freckles', dict(color='#E8743A', n=7, gz=-0.02)),
                                ('acc_cheek_marks', dict(color='#F2703A', n=2, gy=0.30, gz=-0.06)),
                                ('acc_wind_cape', dict(color='#0F6E62', lining='#0B5A50', trim='#F6E6B8', z=1.27, notch=0.34, h1=0.42, fold_a=0.09)),
                                ('acc_cape_motifs', dict(kind='sprig', color='#F2C640', at=((0.64, 0.24, 0.22, -1.5708), (0.64, 0.76, 0.22, -1.5708)))),
                                ('acc_leaf_clasp', dict(z=1.27)),
                                ('acc_satchel', dict(side='R', color='#9A5A2A', strap='#7A4424', content='scrolls', z=0.78, W=0.40, Hh=0.30)),
                                ('acc_satchel_leaf', dict(side='R', z=0.78, W=0.40, Hh=0.30, size=0.13)),
                                ('acc_compass', dict()),
                                ('acc_map', dict(hand='L')),
                                ('acc_blown_leaves', dict(at=((0.30, 1.10, 2.62, 0.26, 1, 0.6),), cols=('#D8281E', '#F2781E', '#F2B81E')))])
CAST['Fernwick']['wool'] = GA_FERN

ARM_SHIELD_L = [(0.02, 0.40, 1.22), (0.20, 0.62, 1.04), (0.36, 0.70, 1.00)]
GA_IONA = ['#FFA6BE', '#FFB8CC', '#FF98B4', '#FFC6D6']
ARM_VAMB_R = [(0.02, -0.40, 1.22), (0.12, -0.66, 1.02), (0.36, -0.58, 0.98)]

CAST['Iona'] = ga_cast('Iona', 258, iris='#1A3FD0', arm_l=ARM_SHIELD_L, arm_r=ARM_VAMB_R,
                       skin=dict(base='#6A3A22', muzzle='#7C4A30', nose='#3A2018', lip='#5A2A22', earin='#FF8FA8', hoof='#4A2A1E', limb='#6A3A22',
                                 blush='#F27A8A', blush_k=0.8),
                       ear=dict(dir=(0.05, 1.0, -0.44), L=0.68, W=0.20),
                       face=dict(m_dir=(1.0, 0.0, -0.48), m_w=0.27, m_h=0.24, teeth_n=6, tongue='in'),
                       eyes=dict(lid=0.12, lid_tilt=0.30, rim='#1E100C', glow=0.5),
                       crown_pal=GA_IONA,
                       keep=ga_closed_keep(0.94, 1.40),
                       acc=[('acc_ram_horns', dict(color='#E8527A', dark='#B8325A', metal=0.0, rough=0.14, r0=0.28, R0=0.130, R1=0.036, turns=1.20,
                                                   ridges=9, base_dir=(-0.04, 0.56, 0.83), out=(0.0, 0.30, 0.06))),
                            ('acc_curl_plume', dict(name='Curls', r=0.115, seed=137, palette=GA_IONA, taper=0.80, plumes=ga_mirror_plumes([
                                ((0.22, 0.0, 0.98), [(0.05, 0.0, 0.13), (0.03, 0.02, 0.25), (-0.05, 0.04, 0.29), (-0.10, 0.03, 0.22)], 1.45),
                                ((0.45, 0.34, 0.80), [(0.08, 0.10, -0.04), (0.10, 0.20, -0.20), (0.08, 0.24, -0.40)], 1.25),
                                ((0.30, 0.62, 0.55), [(0.06, 0.14, -0.14), (0.08, 0.18, -0.40), (0.06, 0.14, -0.64)], 1.35),
                                ((-0.30, 0.55, 0.70), [(-0.08, 0.14, -0.10), (-0.14, 0.22, -0.36), (-0.12, 0.24, -0.62)], 1.4),
                                ((-0.80, 0.25, 0.50), [(-0.14, 0.06, -0.12), (-0.22, 0.10, -0.38)], 1.4)]))),
                            ('ga_one_ear', dict(side='L', color='#FFE0D8')), ('ga_one_ear', dict(side='R', color='#FFE0D8')),
                            ('acc_lashes', dict(color='#2A1420')),
                            ('acc_brows', dict(color='#4A2418', gz=0.35, tilt=0.35, L=0.20, r=0.032, off=0.11)),
                            ('acc_knight_armor', dict(blue='#152C9A')),
                            ('acc_bracers', dict(name='Vambraces', color='#D4D9E2', star='#F6F7FA', band='#152C9A', motif='fleur', glow=0.0,
                                                 size=0.070)),
                            ('acc_wind_cape', dict(color='#C0141E', lining='#A00E18', trim='#E6E9F0', roll=0.045, z=1.33, am0=1.00, h1=0.46, waves=1.3, fold_a=0.09)),
                            ('acc_cape_motifs', dict(kind='fleur', color='#F0F2F6', at=((0.82, 0.30, 0.18, 0.0), (0.82, 0.84, 0.18, 0.0)))),
                            ('acc_wing_brooch', dict()),
                            ('acc_lily_shield', dict(side='L', blue='#152C9A')),
                            ('ga_leg_wool', dict(z0=0.44, z1=0.58, r=0.074, R=0.088))])
CAST['Iona']['wool'] = GA_IONA


ARM_MOTH_L = [(0.02, 0.40, 1.24), (0.30, 0.66, 1.36), (0.56, 0.78, 1.66)]
ARM_BOOK_R = [(0.02, -0.40, 1.22), (0.20, -0.60, 1.00), (0.42, -0.50, 1.04)]
GA_MOREL = ['#A274E4', '#B088EC', '#9566DA', '#BC98F0']
MOREL_HAT = (-0.34, -0.08, 1.0)

CAST['Morel'] = ga_cast('Morel', 259, iris='#8A5A2A', arm_l=ARM_MOTH_L, arm_r=ARM_BOOK_R, crown=False, backwool=False,
                        skin=dict(hoof='#5A3423', blush='#F27A8A', blush_k=0.0),
                        ear=dict(dir=(0.0, 1.0, -0.30), L=0.64, W=0.20),
                        face=dict(m_dir=(1.0, 0.0, -0.50), m_w=0.14, m_h=0.15, teeth_n=0, tongue='in'),
                        eyes=dict(R=0.125, lid=0.06, glow=0.5),
                        keep=ga_gown_keep(0.42),
                        acc=[('ga_head_curls', dict(name='Hair', n=320, seed=341, pal=GA_MOREL,
                                                    keep=ga_hat_band(MOREL_HAT, -0.30, 0.42, front=0.30))),
                             ('acc_bent_hat', dict(color='#3E0E8E', inner='#280C4E', tilt=MOREL_HAT, c0=0.56, brim=0.46, droop=0.08,
                                                   wave=(2, 0.07, -1.5708), wave2=(0.05, 0.0), height=1.30, bend=(-0.12, -0.62), hook=0.45,
                                                   tip=0.10, band='#8A4A22', band_t=(0.05, 0.16))),
                             ('acc_hat_moons', dict()),
                             ('acc_hat_gem', dict(a=0.15)),
                             ('acc_hat_tassels', dict(drops=((0.20, 0.04, -0.03), (0.13, -0.05, 0.04)))),
                             ('acc_bushy_brows', dict()),
                             ('acc_spectacles', dict(gy=0.098, gz=-0.03, R=0.072, r=0.011)),
                             ('acc_cheek_marks', dict(color='#F27A8A', n=2, gy=0.31, gz=-0.07)),
                             ('acc_long_beard', dict()),
                             ('acc_curl_mustache', dict(z0=-0.105, r0=0.052, drop=0.10, L=0.30, curl=0.060)),
                             ('acc_kimono', dict(name='Robe', color='#24105E', lining='#1C0C4C', collar='#F2C640', hem_z=0.42, flare=0.20,
                                                 v_z=1.02, v_top=0.36, sleeve=0.50, drop=0.36, body_waves=(), sleeve_waves=())),
                             ('acc_robe_moons', dict()),
                             ('acc_buckle_belt', dict(color='#7A3A9A', buckle='#F2B21E', z=0.86, w=0.10, size=0.075, ph=0.42)),
                             ('acc_spellbook', dict(hand='R')),
                             ('ga_leg_wool', dict(z0=0.20, z1=0.40, r=0.070, R=0.085)),
                             ('acc_glow_moth', dict(hand='L', at=(0.14, -0.04, 0.20))),
                             ('acc_flying_page', dict(at=(0.45, 0.92, 0.82)))])
CAST['Morel']['wool'] = GA_MOREL

ARM_GLIDE_L = [(0.02, 0.40, 1.24), (0.16, 0.66, 1.50), (0.24, 0.60, 1.92)]
GA_ZMANE = ['#FFFFFF', '#F6F0E6', '#FFFDF6', '#EFE8DC']

CAST['Zephyr'] = ga_cast('Zephyr', 260, iris='#D98A1E', arm_l=ARM_GLIDE_L, arm_r=w_mirror(ARM_GLIDE_L),
                         skin=dict(base='#FFF2E0', muzzle='#FFF6E8', hoof='#5A3423', limb='#FFF2E0', blush='#F2686E', blush_k=0.0),
                         ear=dict(dir=(-0.25, 1.0, -0.20), L=0.64, W=0.21),
                         face=dict(m_dir=(1.0, 0.0, -0.44), m_w=0.27, m_h=0.27, teeth_n=6, tongue='in'),
                         eyes=dict(R=0.14, lid=0.04, glow=0.5),
                         crown_pal=GA_ZMANE,
                         keep=ga_vkeep(0.72, 1.36, 1.00, 0.50),
                         acc=[('acc_face_spots', dict(spots=((-0.215, 0.165, 0.215, 1.3), (0.36, 0.04, 0.09, 3.6)), color='#A8643A')),
                              ('acc_curl_plume', dict(name='Mane', r=0.115, seed=141, palette=GA_ZMANE, taper=0.78, plumes=[
                                  ((0.30, 0.10, 0.95), [(0.05, -0.10, 0.14), (0.04, -0.24, 0.20), (0.0, -0.38, 0.16), (-0.02, -0.46, 0.06)], 1.9),
                                  ((-0.05, 0.25, 0.97), [(-0.02, -0.10, 0.16), (-0.06, -0.28, 0.24), (-0.10, -0.46, 0.20)], 1.5),
                                  ((0.40, 0.42, 0.62), [(0.04, 0.06, -0.08), (0.04, 0.08, -0.20)], 1.0)])),
                              ('acc_jaw_ruff', dict(pal=GA_ZEPHYR, n=5, r=(0.080, 0.105))),
                              ('acc_freckles', dict(color='#6B4226', n=5, gz=-0.03)),
                              ('acc_cheek_marks', dict(color='#F2686E', n=3, gy=0.30, gz=-0.03)),
                              ('acc_ear_leaf', dict(side='R', d=(-0.05, 0.86, 0.30), lean=(-0.10, 0.75, 0.65), L=0.62)),
                              ('acc_vest', dict(c1='#B03000', c2='#B03000', trim='#F2B83A', hem_z=0.72, top_z=1.36, v_top=0.50, v_z=1.00,
                                                buttons=2, pockets=False)),
                              ('acc_buckle_belt', dict(color='#6B3A22', z=0.80, pad=0.15, size=0.065)),
                              ('acc_wind_scarf', dict(color='#2E9A22', tip='#86CC36', z=1.27, R=0.50, r=0.065, folds=1, knot=3.9, tails=(
                                  (((-0.05, -0.25, 0.04), (-0.02, -0.48, 0.14), (0.04, -0.66, 0.06), (0.02, -0.74, 0.16)), 0.24, 1.2),
                                  (((-0.08, -0.22, -0.08), (-0.04, -0.44, -0.24), (0.02, -0.60, -0.16), (0.0, -0.72, -0.34)), 0.22, -1.1)))),
                              ('ga_leg_wool', dict(z0=0.20, z1=0.56, r=0.070, R=0.085, pal=ga_zephyr_wool)),
                              ('acc_leaf_glider', dict(leaf='#1E8A1E', under='#48A82E', z=2.78, span=2.30, depth=0.95, arch=0.52, tilt=0.50)),
                              ('acc_blown_leaves', dict(at=((0.50, 1.02, 1.10, 0.20, 0, 0.6), (0.60, -1.00, 0.52, 0.18, 1, 2.2), (0.40, 0.98, 0.40, 0.16, 2, 4.0)),
                                                        cols=('#3FA83A', '#6CC24A', '#9ADA4A')))])
CAST['Zephyr']['wool'] = ga_zephyr_wool


# ---- what the game model leaves out, and what its bake keeps crisp
# (Orion's puff tail sits where the rocket pack is seated, so it stays in the stills.)
GAME_DROP.update({'Kiri': (' Mist', ' Leaves'), 'Tsubaki': (' Petals', ' Bow edges'), 'Sumi': (' Ink stroke',), 'Ryoku': (' Jade swirl',),
                  'Lotus': (' Orbs', ' Lotus seat', ' Petals'), 'Orion': (' Galaxy', ' Tail '), 'Fernwick': (' Leaves',),
                  'Morel': (' Moth', ' Page'), 'Zephyr': (' Glider veins under', ' Leaves')})
GA_PZ.update({'Orion': 1.72})

# Thin prints and marks that the slimming would smear: kept whole.
GLB_KEEP = tuple(sorted(set(GLB_KEEP + (' Dress peonies', ' Ink mark', ' Vest swirls', ' Bracers stars', ' Cape motifs', ' Map trail',
                                        ' Map trees', ' Compass rose', ' Compass dial', ' Armor fleurs', ' Vambraces fleurs', ' Shield lily',
                                        ' Shield gold', ' Hat moons', ' Robe trim moons', ' Spellbook'))))
# Whole parts kept as built, by their exact name (pilot -> part names): flat sheets with few
# faces (fans, capes, a map) and thin rims, which the slimming would tear or fold.
GLB_KEEP_PART = {'Tsubaki': ('Fan leaf', 'Fan low leaf', 'Fan disc', 'Fan low disc'),
                 'Sumi': ('Waves',),
                 'Orion': ('Gi panel',),
                 'Fernwick': ('Cape', 'Map'),
                 'Iona': ('Cape', 'Breastplate', 'Fauld'),
                 'Morel': ('Spectacles',)}
# Parts whose stripes and bands are faces in several materials: cut apart at the borders before
# the export slims them, so the lines stay crisp.
GLB_SPLIT.update({'Sumi': (' Horns',), 'Iona': (' Horns', ' Vambraces', ' Greaves'), 'Kiri': (' Scarf',), 'Zephyr': (' Scarf',)})

# From this batch on the game copy is tidied before it is slimmed (pilot names): the flat prints
# that are kept whole lose the faces they do not need, and the thin layers of each eye are built
# again with few faces and wider gaps, so the slimming cannot press them into each other.
GLB_TIDY = set(globals().get('GLB_TIDY', ())) | set(GAL_BATCH[6])
GLB_SLIM = (' Cheek marks', ' Freckles', ' Dress peonies', ' Ink mark', ' Bracers stars', ' Cape motifs',
            ' Map trail', ' Map trees', ' Compass rose', ' Armor fleurs', ' Vambraces fleurs', ' Shield lily', ' Shield gold', ' Hat moons',
            ' Robe trim moons', ' Waves', ' Fan disc', ' Fan low disc', ' Spellbook writing')

# Prints lifted a little off the skin in the game copy (name fragment -> how far): the slimmed
# face under them is no longer the surface they were laid on, and would show through.
GLB_LIFT = {' Face spots': 0.009}
# Parts built finer than the game needs, thinned by taking out every other row of their faces
# and then kept whole (pilot -> part name -> how many times; 0 keeps the part as built).
GLB_UNSUB = {'Zephyr': {'Glider': 1, 'Glider veins': 1, 'Glider ropes': 1, 'Glider dew': 1, 'Glider handles': 0}}


def ga_plain_name(o):
    nm = o.name
    return nm[:-4] if len(nm) > 4 and nm[-4] == '.' and nm[-3:].isdigit() else nm


def ga_slim_flat(me, deg=6.0):
    """Merge the faces of a flat print that lie in one plane (within deg) and cut the result into
    triangles again: the outline stays, the faces inside it go. Returns the counts before and after."""
    bm = bmesh.new(); bm.from_mesh(me)
    n0 = sum(len(f.verts) - 2 for f in bm.faces)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(deg), use_dissolve_boundaries=False, verts=bm.verts[:], edges=bm.edges[:],
                             delimit={'MATERIAL'})
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    n1 = len(bm.faces)
    bm.to_mesh(me); bm.free()
    return n0, n1


def ga_game_eyes(N, parts):
    """The game copy's eyes: the limbal ring, iris, pupil and eyelid of each open eye built again as
    caps of few faces, each a little further out than in the stills, and the two catchlights as
    small balls; all of them are then kept whole. Returns the faces they take."""
    by = dict((ga_plain_name(o), o) for o in parts['Head'] + parts['HeadKeep'])
    used = 0

    def keep(o):
        if o in parts['Head']:
            parts['Head'].remove(o); parts['HeadKeep'].append(o)
    for tag in ('L', 'R'):
        eye = by.get('FFH GLB %s Eye %s' % (N, tag))
        if eye is None:
            continue
        vs = eye.data.vertices
        Cw = eye.matrix_world @ (sum((v.co for v in vs), Vector())/len(vs))
        for nm, was, rad, rings in (('Limbal', 1.006, 1.014, 3), ('Iris', 1.010, 1.028, 3), ('Pupil', 1.016, 1.042, 2),
                                    ('Eyelid', 1.045, 1.066, 3)):
            o = by.get('FFH GLB %s %s %s' % (N, nm, tag))
            if o is None:
                continue
            Cl = o.matrix_world.inverted() @ Cw
            ds = [v.co - Cl for v in o.data.vertices]
            Rl = sum(d.length for d in ds)/len(ds)
            g = sum((d.normalized() for d in ds), Vector()).normalized()
            ang = max(g.angle(d) for d in ds)
            bm = bmesh.new(); c_sphere_cap(bm, Cl, Rl*rad/was, g, ang, rings=rings, seg=24)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            for f in bm.faces:
                if f.normal.dot(f.calc_center_median() - Cl) < 0:
                    f.normal_flip()
            bmesh.ops.triangulate(bm, faces=bm.faces[:])
            used += len(bm.faces)
            bm.to_mesh(o.data); bm.free(); keep(o)
        o = by.get('FFH GLB %s Catch %s' % (N, tag))
        if o is not None:
            bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.index_update()
            seen = set(); balls = []
            for v in bm.verts:
                if v.index in seen:
                    continue
                seen.add(v.index); stack = [v]; comp = []
                while stack:
                    a = stack.pop(); comp.append(a.co.copy())
                    for e in a.link_edges:
                        b = e.other_vert(a)
                        if b.index not in seen:
                            seen.add(b.index); stack.append(b)
                c = sum(comp, Vector())/len(comp)
                balls.append((c, max((q - c).length for q in comp)))
            bm.free()
            big = max(r for c, r in balls) if balls else 0.0
            nb = bmesh.new()
            for c, r in balls:
                bmesh.ops.create_icosphere(nb, subdivisions=2 if r > big*0.7 else 1, radius=r, matrix=Matrix.Translation(c))
            used += len(nb.faces)
            nb.to_mesh(o.data); nb.free(); keep(o)
    return used


if not getattr(g_dup_game, '_keep_part', False):
    _g_dup_game_split = g_dup_game

GLB_TIDY_LOG = {}


def g_dup_game(N, dg, tmp_coll, drop=(), yaw=-math.pi/2):
    """The export's copy of a pilot, with the GLB_KEEP_PART parts moved to the lists that are kept
    whole and, for the GLB_TIDY pilots, the eyes rebuilt and the flat prints thinned."""
    parts, pivot = _g_dup_game_split(N, dg, tmp_coll, drop, yaw)
    want = set('FFH GLB %s %s' % (N, p) for p in GLB_KEEP_PART.get(N, ()))
    if want:
        for grp in ('Head', 'Body'):
            for o in list(parts[grp]):
                if ga_plain_name(o) in want:
                    parts[grp].remove(o); parts[grp + 'Keep'].append(o)
    uns = GLB_UNSUB.get(N, {})
    if uns:
        ulog = {}
        for grp in ('Head', 'Body'):
            for o in list(parts[grp]):
                nm = ga_plain_name(o)[len('FFH GLB ' + N) + 1:]
                if nm not in uns:
                    continue
                n0 = sum(len(p.vertices) - 2 for p in o.data.polygons)
                if uns[nm] > 0:
                    bm = bmesh.new(); bm.from_mesh(o.data)
                    bmesh.ops.unsubdivide(bm, verts=bm.verts[:], iterations=2*uns[nm])
                    bmesh.ops.triangulate(bm, faces=bm.faces[:])
                    bm.to_mesh(o.data); bm.free()
                ulog[nm] = (n0, len(o.data.polygons))
                parts[grp].remove(o); parts[grp + 'Keep'].append(o)
        GLB_TIDY_LOG[N + ' unsub'] = ulog
    if N in GLB_TIDY:
        log = {'eyes': ga_game_eyes(N, parts), 'slim': {}}
        for grp in ('HeadKeep', 'BodyKeep'):
            for o in parts[grp]:
                if any(k in o.name for k in GLB_SLIM):
                    log['slim'][ga_plain_name(o)[len('FFH GLB ' + N) + 1:]] = ga_slim_flat(o.data)
                for k, d in GLB_LIFT.items():
                    if k in o.name:
                        for v in o.data.vertices:
                            v.co = v.co + v.normal*d
                        o.data.update()
        GLB_TIDY_LOG[N] = log
    return parts, pivot


g_dup_game._keep_part = True


# ---- game colours
# The stills are lit bright and graded soft, so a deep colour reads true in them. The game does the
# opposite: its film curve darkens the middle tones and presses deep, strong colours down to near
# black, so a navy kimono or a dark face comes out as a black shape. A pilot therefore lists game
# colours for its deep parts here (still colour -> game colour, as written in its recipe). The
# export builds the pilot in them, writes the game model, and builds the still colours again.
GA_GAME_COL = {
    'Kiri': {'#655D70': '#827C8E', '#71697C': '#908A9E', '#595164': '#746E82', '#7A7286': '#9A94A8',     # fleece
             '#4A4254': '#6E6678', '#6E5E78': '#8A7890',                                                 # face and limbs
             '#0F8A80': '#1FA59A', '#18225E': '#3A4684', '#5A4A52': '#74626C', '#33282E': '#4A3C44'},    # mask and scarf, trousers, horns
    'Tsubaki': {'#5E1030': '#96223E'},                                                                   # dress
    'Sumi': {'#18225E': '#38489A'},                                                                      # kimono
    'Ryoku': {'#5E9A12': '#709A26', '#72AE1E': '#82AC32', '#508A0A': '#628C1E', '#84BE2A': '#92BC3E',    # mane and fleece
              '#EEB04E': '#F4C870', '#F6CC80': '#F8DA98'},                                               # face and limbs
    'Lotus': {'#7C46B6': '#AC84D6', '#9668CC': '#BE9EE0', '#8E5CC4': '#B48CDA',                          # face and ears
              '#E67600': '#F28E12', '#C82E10': '#D9391A'},                                               # robe, its lining and the drape
    'Orion': {'#4E4658': '#6C6478', '#5A5264': '#786F84', '#463E50': '#60586C', '#625A6C': '#847C90',    # fleece, face and limbs
              '#141A4A': '#383F8E', '#6A1446': '#8E2A62', '#7A2CC0': '#9A4AD8'},                         # gi and trousers, panel, sash
    'Fernwick': {'#9E3606': '#C8642A', '#6A2408': '#8A3C1C', '#0F6E62': '#1E8A7A', '#0B5A50': '#17756A'},  # hat, cape
    'Iona': {'#6A3A22': '#966040', '#7C4A30': '#A87050',                                                 # face and limbs
             '#152C9A': '#2A4CC4', '#C0141E': '#D8232F', '#A00E18': '#B81A28'},                          # blue of the plate, cape
    'Morel': {'#A274E4': '#B58AEC', '#B088EC': '#C39DF2', '#9566DA': '#A87CE4', '#BC98F0': '#CDAEF6',    # fleece
              '#3E0E8E': '#7A44C4', '#280C4E': '#4A2484', '#24105E': '#5E36A0', '#1C0C4C': '#40267E'},   # hat, robe
    'Zephyr': {'#B03000': '#C8622A', '#2E9A22': '#4CAF3A', '#86CC36': '#9ADA4A',                         # vest, scarf
               '#1E8A1E': '#3EA834', '#48A82E': '#62BE40'},                                              # glider
}
GA_PAL_KEYS = ('wool', 'crown_pal', 'pal', 'palette')
GA_GAME_HITS = {}


def ga_recolour(v, cmap, hits=None, key=None):
    """A copy of a recipe with the colours in cmap swapped: where a colour is written, in a
    palette, and in what a palette function hands back. hits counts the swaps by colour."""
    if isinstance(v, str):
        t = cmap.get(v.upper()) if v[:1] == '#' else None
        if t is None:
            return v
        if hits is not None:
            hits[v.upper()] = hits.get(v.upper(), 0) + 1
        return t
    if isinstance(v, dict):
        return dict((k, ga_recolour(x, cmap, hits, k)) for k, x in v.items())
    if isinstance(v, list):
        return [ga_recolour(x, cmap, hits, key) for x in v]
    if isinstance(v, tuple):
        return tuple(ga_recolour(x, cmap, hits, key) for x in v)
    if callable(v) and key in GA_PAL_KEYS:
        def pal(*a, **kw):
            return ga_recolour(v(*a, **kw), cmap, hits)
        return pal
    return v


def ga_game_build(names, on=True):
    """Build pilots in their game colours (on), or in their still colours again."""
    out = {}
    for N in names:
        cmap = dict((k.upper(), t) for k, t in GA_GAME_COL.get(N, {}).items())
        b = next(k for k, lst in GAL_BATCH.items() if N in lst)
        still = CAST[N]; hits = {}
        try:
            if on and cmap:
                CAST[N] = ga_recolour(still, cmap, hits)
            out[N] = ga_build([N], batch=b)[N]
        finally:
            CAST[N] = still
        GA_GAME_HITS[N] = dict(hits, unused=sorted(set(cmap) - set(hits)) if on else [])
    return out


if not getattr(ga_export, '_game_col', False):
    _ga_export_still = ga_export


def ga_export(names, target_tris=16000, restore=True):
    """The game models. A pilot with game colours is built in them for the export and, with
    restore, put back in its still colours after it."""
    out = {}
    for N in names:
        if not GA_GAME_COL.get(N):
            out.update(_ga_export_still([N], target_tris)); continue
        try:
            ga_game_build([N])
            out.update(_ga_export_still([N], target_tris))
            out[N]['game_colours'] = len(GA_GAME_COL[N])
            out[N]['game_colours_unused'] = GA_GAME_HITS[N]['unused']
        finally:
            if restore:
                ga_game_build([N], on=False)
    return out


ga_export._game_col = True
