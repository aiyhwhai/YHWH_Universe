# ---- part 28: gallery batch 3, numbers 41 to 50: the island sports flock (surf, snow and ice,
# the court, the snooker table, the skate park and the bike trails). Load after gallery.py and
# gallery_b2.py: it builds on their helpers. Wool, face and accent colours come from sheepLooks
# in fleecefall/src/models.js through ga_add, like the batches before.

ga_add(3, [('Mare', 'mare', '#F6CF5A', '#6B4A36', '#FF6A88'),
           ('Toru', 'toru', '#2A2230', '#F3D2C4', '#3FD7C8'),
           ('Slush', 'slush', '#C8642E', '#F7D9BC', '#B6E03C'),
           ('Solstice', 'solstice', '#2A2560', '#F3D6C8', '#8FE9FF'),
           ('Topspin', 'topspin', '#F2B84A', '#F7D9BC', '#8A5A34'),
           ('Clementine', 'clementine', '#FFE2C6', '#F7D9BC', '#FF8A2A'),
           ('Mint', 'mint', '#CFF5DD', '#2E2A2E', '#2E8A4A'),
           ('Rose', 'rose', '#D9234F', '#F7D9BC', '#FF7AA8'),
           ('Skippa', 'skippa', '#C08040', '#5A3A2A', '#A040E0'),
           ('Gale', 'gale', '#E8E6E0', '#F7D9BC', '#FF8A1F')])


# ---- shared helpers: decals that follow a surface, leg and garment frames, boards, roses

def ga_decal(bm, poly, place, rings=3, out=None):
    """A flat shape (a 2D outline, star-shaped round its middle) laid onto a curved surface:
    place(u, v) gives the surface point for its 2D coordinates. Rings of the outline shrunk
    toward the middle let it bend with the surface. With out (a direction, or a function of the
    point) its faces turn to face that way, so it can stay one-sided (light for the game
    export: do not recalculate its normals afterwards). Returns its faces."""
    n = len(poly)
    cx = sum(p[0] for p in poly)/n; cy = sum(p[1] for p in poly)/n
    rows = []
    for k in range(rings, 0, -1):
        f = k/rings
        rows.append([bm.verts.new(place(cx + (x - cx)*f, cy + (y - cy)*f)) for x, y in poly])
    c = bm.verts.new(place(cx, cy))
    res = []
    for a, b in zip(rows[:-1], rows[1:]):
        for i in range(n):
            res.append(bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])))
    inner = rows[-1]
    for i in range(n):
        res.append(bm.faces.new((inner[i], inner[(i + 1) % n], c)))
    if out is not None:
        for f in res:
            f.normal_update()
            o = out(f.calc_center_median()) if callable(out) else out
            if f.normal.dot(o) < 0:
                f.normal_flip()
    return res


def ga_strip(bm, cl, hw, place, nj=3):
    """A band laid on a surface: cl its 2D centre line, hw the half-width at each point, place(u, v)
    the surface. Returns its rows of verts."""
    n = len(cl); rows = []
    for i in range(n):
        a = cl[max(0, i - 1)]; b = cl[min(n - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]; ln = math.hypot(tx, ty) or 1.0
        nx_, ny_ = -ty/ln, tx/ln
        rows.append([place(cl[i][0] + nx_*hw[i]*(2*j/nj - 1), cl[i][1] + ny_*hw[i]*(2*j/nj - 1)) for j in range(nj + 1)])
    return w_grid(bm, rows)


def ga_xf2(poly, s=1.0, rot=0.0, dx=0.0, dy=0.0):
    """A 2D outline scaled by s, turned by rot and moved by (dx, dy)."""
    c, sn = math.cos(rot), math.sin(rot)
    return [(dx + s*(x*c - y*sn), dy + s*(x*sn + y*c)) for x, y in poly]


def ga_leaf_poly(L=1.0, W=0.44, n=20):
    """A pointed-oval leaf from its stem (0, 0) to its round tip (L, 0)."""
    pts = []
    for j in range(n):
        t = TAU*j/n
        u = 0.5*(1.0 - math.cos(t))
        pts.append((L*u, 0.5*W*math.sin(t)*(1.0 - 0.35*u)))
    return pts


def ga_leg_pt(BP, s, z):
    """The axis point of leg s (+1 the pilot's left, -1 the right) at body height z (measured
    without the lift), and the axis direction from the hoof to the hip."""
    lift = Vector((0, 0, BP['lift']))
    hip = Vector((0.0, s*BP['leg_y'], BP['hip_z'])) + lift
    foot = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, BP['hoof_h'] + 0.02)) + lift
    t = (z + BP['lift'] - foot.z)/max(1e-4, hip.z - foot.z)
    return foot.lerp(hip, max(-0.3, min(1.3, t))), (hip - foot).normalized()


def ga_leg_frame(BP, s, z):
    P, A = ga_leg_pt(BP, s, z)
    e1 = (Vector((1, 0, 0)) - A*A.x).normalized(); e2 = A.cross(e1).normalized()
    return P, A, e1, e2


def ga_leg_place(BP, s, zc, th0, R, off=0.006):
    """place(u, v) for ga_decal on a tube of radius R round leg s: u round the leg from the
    angle th0 (0 at the front, pi/2 toward the pilot's left), v up from height zc."""
    def place(u, v):
        P, A, e1, e2 = ga_leg_frame(BP, s, zc + v)
        ph = th0 + u/R
        return P + (e1*math.cos(ph) + e2*math.sin(ph))*(R + off)
    return place


def ga_shell_place(spt, lift, zc, ph0, rad, off=0.008):
    """place(u, v) for ga_decal on a garment shell from ga_shell (its spt), round from ph0, up from zc."""
    def place(u, v):
        return spt(zc + v, ph0 + u/rad, off, lift)
    return place


def ga_leg_ring(bm, BP, s, z, R, r, seg=32, ring=10):
    """A tube ring round leg s at height z (a hem, a cuff, a strap)."""
    P, A, e1, e2 = ga_leg_frame(BP, s, z)
    pts = [P + (e1*math.cos(TAU*k/seg) + e2*math.sin(TAU*k/seg))*R for k in range(seg)]
    f2_sweep(bm, pts, [r]*seg, ring=ring, closed=True, caps=False)


def ga_ribbon2(bm, pts, sides, widths, thick):
    """A ribbon rising from a base line: at each point it runs `widths` along its own `sides`
    direction, so it can lean out as it goes (petals)."""
    n = len(pts); rows = []
    for i, p in enumerate(pts):
        Tg = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        S = (sides[i] - Tg*sides[i].dot(Tg)).normalized()
        Nr = Tg.cross(S).normalized()
        w = widths[i]; h = thick*0.5
        rows.append([bm.verts.new(p + Nr*h), bm.verts.new(p + S*w + Nr*h), bm.verts.new(p + S*w - Nr*h), bm.verts.new(p - Nr*h)])
    for i in range(n - 1):
        a, b = rows[i], rows[i + 1]
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(list(reversed(rows[0]))); bm.faces.new(rows[-1])


def ga_rosebud(bm, C, Nn, R, turns=2.4, ph=0.0, n=42):
    """A rose: one petal ribbon wound in a widening spiral round its heart, the outer turns lower
    and leaning open. About 3.6 R across."""
    U, V = c_basis(Nn)
    pts, sides, widths = [], [], []
    for i in range(n + 1):
        t = i/n
        a = ph + TAU*turns*t
        rad = U*math.cos(a) + V*math.sin(a)
        r = R*(0.10 + 0.90*t**0.8)
        lean = 0.12 + 1.0*t**1.5
        pts.append(C + rad*r - Nn*(R*0.45*t))
        sides.append(Nn*math.cos(lean) + rad*math.sin(lean))
        widths.append(R*(0.60 + 0.45*t))
    ga_ribbon2(bm, pts, sides, widths, R*0.08)


def ga_under_hat(ctx, tilt=(-0.12, 0.0, 1.0), c_hi=0.60, c_lo=-0.20, front=0.30, n=300, r=(0.07, 0.10), seed=47, pal=None, name='Hair'):
    """Wool curls round the head below a hat's brim (the back, the sides and the temples, not the
    face), for pilots whose hat stands in for the crown wool."""
    H, coll, pfx, C, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C'], ctx['M']
    nax = Vector(tilt).normalized()
    rnd = random.Random(seed); specs = []
    for d in c_fib(n):
        c = d.dot(nax)
        if not (c_lo < c < c_hi) or d.x > front:
            continue
        P, Nn = w_surface(ctx, d)
        if P is None:
            continue
        specs.append((P + Nn*0.02, rnd.uniform(*r), 2))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal or C['wool'], seed, lump=0.2, freq=2.0), [M['wool']], H, coll)


def ga_board(bm, C, U, V, Wn, L, W, T, tail_w=0.58, nose_k=0.75, rocker=(0.05, 0.15), ny=72, nr=40):
    """A surfboard in the frame C (U along it from tail to nose, V across, Wn up): a round-pointed
    nose, a squash tail, rocker and soft rails; deck faces take material 0, the bottom 1.
    Returns top(s, t), the deck at s along (0 tail .. 1 nose) and t across (-1 .. 1), and hw(s)."""
    def hw_of(s):
        if s <= 0.5:
            h = W*0.5*(tail_w + (1.0 - tail_w)*math.sin(math.pi*s))
        else:
            h = W*0.5*max(0.0, math.cos(math.pi*(s - 0.5)))**nose_k
        return max(h, 0.016)

    def th_of(s):
        return T*(0.45 + 0.55*math.sin(math.pi*min(1.0, 0.04 + 0.96*s)))

    def rk_of(s):
        return rocker[0]*max(0.0, (0.22 - s)/0.22)**2 + rocker[1]*max(0.0, (s - 0.58)/0.42)**2
    rings = []
    for i in range(ny + 1):
        s = i/ny
        hw, th, rk = hw_of(s), th_of(s), rk_of(s)
        u = -L*0.5 + L*s
        ring = []
        for k in range(nr):
            a = TAU*k/nr
            ca, sa = math.cos(a), math.sin(a)
            x = hw*math.copysign(abs(ca)**0.8, ca)
            y = th*0.5*math.copysign(abs(sa)**0.8, sa)
            ring.append(bm.verts.new(C + U*u + V*x + Wn*(rk + y)))
        rings.append(ring)
    for i in range(ny):
        for k in range(nr):
            f = bm.faces.new((rings[i][k], rings[i][(k + 1) % nr], rings[i + 1][(k + 1) % nr], rings[i + 1][k]))
            f.material_index = 0 if math.sin(TAU*(k + 0.5)/nr) > -0.25 else 1
    for ring in (rings[0], rings[-1]):
        c = bm.verts.new(sum((v.co for v in ring), Vector())/nr)
        for k in range(nr):
            bm.faces.new((ring[k], ring[(k + 1) % nr], c))

    def top(s, t):
        s = min(1.0, max(0.0, s)); t = min(0.97, max(-0.97, t))
        hw, th, rk = hw_of(s), th_of(s), rk_of(s)
        return C + U*(-L*0.5 + L*s) + V*(hw*t) + Wn*(rk + th*0.5*(1.0 - abs(t)**2.5)**0.4)
    return top, hw_of


# ---- Mare

def acc_hibiscus(ctx, d=(0.10, -0.66, 0.62), color='#FF4F7A', deep='#C8164E', center='#FFD23F', leaf='#2FA84A', size=0.17,
                 lift=0.05, petals=5, face=0.55):
    """Mare: a big hibiscus over one ear: five broad ruffled petals, deep pink at the heart, a long
    stamen with a yellow tip and two glossy leaves behind it."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, d, lift)
    F = (Nn + Vector((face, 0.0, 0.0))).normalized()
    U, V = c_basis(F)
    pb = bmesh.new(); sb = bmesh.new(); hb = bmesh.new(); lb = bmesh.new()
    for k in range(petals):
        a = TAU*k/petals + 0.25
        A = (U*math.cos(a) + V*math.sin(a)).normalized()
        B = F.cross(A).normalized()
        rows = []
        for i in range(11):
            s = i/10
            w = size*0.44*math.sin(math.pi*(0.10 + 0.90*s**0.8))**0.55
            row = []
            for j in range(15):
                t = -1.0 + 2.0*j/14
                ruff = size*0.06*math.sin(4.0*t + 1.7*k)*s**2
                cup = size*(0.34*s*s - 0.10*s*t*t)
                row.append(P + A*(size*s*1.05) + B*(w*t) + F*(cup + ruff + 0.004*k))
            rows.append(row)
        w_grid(pb, rows)
    for f in pb.faces:
        f.material_index = 1 if (f.calc_center_median() - P).length < size*0.34 else 0
    bmesh.ops.create_uvsphere(hb, u_segments=14, v_segments=8, radius=size*0.11, matrix=Matrix.Translation(P + F*0.012))
    path = catmull_open([P, P + F*(size*0.45) + U*0.01, P + F*(size*0.85) + U*(size*0.12)], 6)
    f2_sweep(sb, path, [0.010]*len(path), ring=10, closed=False, caps=True)
    tip = path[-1]
    rnd = random.Random(5)
    for k in range(7):
        q = tip + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()*size*0.07
        bmesh.ops.create_uvsphere(hb, u_segments=10, v_segments=6, radius=size*0.045, matrix=Matrix.Translation(q))
    for sg, a in ((1, 2.2), (-1, 3.6)):
        D = (U*math.cos(a) + V*math.sin(a) - F*0.25).normalized()
        S = F.cross(D).normalized()
        w_leaf(lb, P - F*0.02, D, S, size*1.25, size*0.55, curl=0.18, droop=0.10)
    for b_ in (pb, sb, hb, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    op = f2_obj(pfx + ' Hibiscus', pb, [f2_mat(pfx + ' Petal', color, rough=0.42, sheen=0.22, sss=0.08), f2_mat(pfx + ' Petal heart', deep, rough=0.42, sheen=0.22)], H, coll)
    w_solid(op, 0.012)
    f2_obj(pfx + ' Stamen', sb, [f2_mat(pfx + ' Stamen', deep, rough=0.5)], H, coll)
    f2_obj(pfx + ' Stamen tip', hb, [f2_mat(pfx + ' Stamen tip', center, rough=0.55, sheen=0.6)], H, coll)
    ol = f2_obj(pfx + ' Hibiscus leaves', lb, [c_glossy(pfx + ' Hibiscus leaf', leaf, rough=0.3, coat=0.5)], H, coll)
    w_solid(ol, 0.01)


def acc_rash_vest(ctx, base='#FF6A88', band='#1FB5A8', foam='#FFFFFF', hem_z=0.64, top_z=1.40, pad=0.10, sleeve_r=0.14, sleeve=0.50):
    """Mare: a coral rash vest with a teal wave round the chest and a white foam line riding it,
    short sleeves with teal cuffs and a teal zip collar."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    wave = lambda ph: 1.02 + 0.05*math.sin(3.0*ph + 0.8)

    def mat_fn(i, j, z, ph):
        w0 = wave(ph)
        if abs(z - w0) < 0.055: return 1
        if w0 + 0.075 < z < w0 + 0.10: return 2
        return 0
    m0 = f2_mat(pfx + ' Rash vest', base, rough=0.38, sheen=0.3, coat=0.35, coat_r=0.2)
    m1 = f2_mat(pfx + ' Rash wave', band, rough=0.38, sheen=0.3, coat=0.35, coat_r=0.2)
    m2 = f2_mat(pfx + ' Rash foam', foam, rough=0.45, sheen=0.3)
    o, radii, spt = ga_shell(ctx, 'Rash vest', [m0, m1, m2], hem_z, top_z, pad=pad, flare=0.02, rows=64, cols=144, mat_fn=mat_fn)
    sb = bmesh.new(); tb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        cut = max(3, int(len(path)*sleeve))
        p2 = path[:cut]
        rr = [sleeve_r*(1.0 + 0.06*k/max(1, cut - 1)) for k in range(cut)]
        ga_tube(sb, p2, rr, ring=24, closed=False, caps=True)
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        pts = [end - dv*0.015 + (e1*math.cos(TAU*k/32) + e2*math.sin(TAU*k/32))*rr[-1]*0.98 for k in range(32)]
        f2_sweep(tb, pts, [0.03]*32, ring=10, closed=True, caps=False)
    # a short standing collar, open at the zip
    cb = bmesh.new(); rows = []
    for i in range(4):
        v = i/3
        rows.append([spt(top_z - 0.01, 0.10 + (TAU - 0.20)*j/64, 0.018 - 0.025*v, lift) + Vector((0, 0, 0.085*v)) for j in range(65)])
    w_grid(cb, rows)
    zb = bmesh.new()
    zp = [spt(z, 0.0, 0.012, lift) for z in [1.16 + (top_z - 1.16)*k/10 for k in range(11)]]
    zp.append(zp[-1] + Vector((0, 0, 0.07)))
    f2_sweep(zb, zp, [0.009]*len(zp), ring=8, closed=False, caps=True)
    Pz = spt(top_z + 0.03, 0.0, 0.04, lift)
    c_prism(zb, c_poly('rrect', w=0.016, h=0.03, r=0.012), 0.012, Pz, Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0)), bevel=0.003)
    for b_ in (sb, tb, cb, zb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Rash sleeves', sb, [m0], root, coll)
    f2_obj(pfx + ' Rash cuffs', tb, [m1], root, coll)
    oc = f2_obj(pfx + ' Rash collar', cb, [m1], root, coll); w_solid(oc, 0.018)
    f2_obj(pfx + ' Zip', zb, [c_glossy(pfx + ' Zip', '#D5DCE8', rough=0.2, metal=0.9, coat=0.3)], root, coll)


def acc_shorts(ctx, color='#1FB5A8', name='Shorts', z0=0.36, r0=0.15, r1=0.16, top=0.20, pad=0.12, hem=None, waist=None,
               rough=0.6, sheen=0.5):
    """Loose shorts or trousers (z0 low): a tube round each leg from z0 up into a seat round the
    hips, a waistband, and with hem a band round each leg's opening. Returns the seat's spt."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; hz = BP['hip_z']
    m = f2_mat(pfx + ' ' + name, color, rough=rough, sheen=sheen)
    ga_leg_tubes(ctx, name, [m], r0=r0, r1=r1, z0=z0 + lift, z1=hz + 0.06 + lift, n=12)
    o, radii, spt = ga_shell(ctx, name + ' seat', [m], hz - 0.10, hz + top, pad=pad, flare=0.04, rows=12, cols=96)
    wb = bmesh.new()
    pts = [spt(hz + top - 0.012, TAU*k/96, 0.01, lift) for k in range(96)]
    f2_sweep(wb, pts, [0.03]*96, ring=10, closed=True, caps=False)
    if hem:
        for s in (-1, 1):
            ga_leg_ring(wb, BP, s, z0 + 0.018, r0 + 0.004, 0.022)
    bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:])
    f2_obj(pfx + ' ' + name + ' band', wb, [f2_mat(pfx + ' ' + name + ' band', waist or hem or w_mix(color, '#000000', 0.12), rough=rough, sheen=sheen)], root, coll)
    return spt


def acc_surfboard(ctx, at=None, along=(0.0, 1.0, 0.0), up=(0.0, 0.0, 1.0), L=1.80, W=0.52, T=0.075, base='#FF7A5A',
                  accent='#FFE3A6', stringer='#FFFFFF', pattern='flame', fin=True, name='Surfboard'):
    """Mare and Toru: a surfboard with a round-pointed nose, a squash tail, rocker, soft rails, a
    stringer and a fin. By default it lies under the hooves (Mare riding); at, along and up stand
    it anywhere (Toru carries his on end). pattern: 'flame' (a cream swoosh) or 'bands' (diagonal
    stripes)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    if at is None:
        at = (BP['foot_dx'], 0.0, lift - T*0.5 + 0.004)
    C = Vector(at); U = Vector(along).normalized()
    Wn = Vector(up); Wn = (Wn - U*Wn.dot(U)).normalized(); V = Wn.cross(U).normalized()
    bm = bmesh.new()
    top, hw_of = ga_board(bm, C, U, V, Wn, L, W, T)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mb = c_glossy(pfx + ' ' + name, base, rough=0.16, coat=0.9)
    o = f2_obj(pfx + ' ' + name, bm, [mb, c_glossy(pfx + ' ' + name + ' bottom', w_mix(base, '#000000', 0.12), rough=0.2, coat=0.8)], root, coll)

    def place(u, v):
        s = u/L
        return top(s, v/max(0.02, hw_of(s))) + Wn*0.004
    db = bmesh.new()
    if pattern == 'flame':
        cl = []; hw = []
        for k in range(61):
            s = 0.10 + 0.78*k/60
            cl.append((s*L, 0.42*hw_of(s)*math.sin(TAU*(1.15*s + 0.05))))
            hw.append(0.035 + 0.06*math.sin(math.pi*(s - 0.10)/0.78)**0.8)
        ga_strip(db, cl, hw, place)
    else:
        for k in range(7):
            u0 = L*(0.20 + 0.10*k)
            cl = [(u0 + 0.10*(2*j/8 - 1), (2*j/8 - 1)*0.5*W) for j in range(9)]
            ga_strip(db, cl, [0.032]*9, place)
    bmesh.ops.recalc_face_normals(db, faces=db.faces[:])
    od = f2_obj(pfx + ' ' + name + ' art', db, [c_glossy(pfx + ' ' + name + ' art', accent, rough=0.16, coat=0.9)], root, coll)
    w_solid(od, 0.003)
    sb = bmesh.new()
    sp = [top(0.03 + 0.94*k/40, 0.0) + Wn*0.003 for k in range(41)]
    w_ribbon(sb, sp, [0.014]*len(sp), 0.004, V)
    if fin:
        Pf = C + U*(-L*0.5 + L*0.09) - Wn*(T*0.30)
        poly = ga_round_poly([(-0.07, 0.01), (0.09, 0.01), (-0.02, -0.15), (-0.08, -0.14)], 2)
        c_prism(sb, poly, 0.018, Pf, U, Wn, V, bevel=0.004)
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' ' + name + ' fin', sb, [c_glossy(pfx + ' ' + name + ' fin', stringer, rough=0.2, coat=0.8)], root, coll)
    c_sharp(o, 50)


def acc_wave_curl(ctx, cols=('#0E86A6', '#22B8C8', '#8FF0E6'), foam='#FFFFFF', X=0.78, x0=-0.25, seed=23):
    """Mare: the wave she rides: a curl of water rising beside the board's tail and breaking over,
    a lip of foam and spray, and foam where the board cuts through."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    rnd = random.Random(seed)
    prof = [Vector((0.0, y, z)) for y, z in ((-0.42, 0.02), (-0.80, 0.05), (-1.08, 0.22), (-1.20, 0.52), (-1.12, 0.84),
                                               (-0.94, 1.02), (-0.74, 1.02), (-0.64, 0.90))]
    prof = catmull_open(prof, 6)
    base = prof[0]
    NX = 28; m = len(prof)
    rows = []
    for i in range(NX + 1):
        x = -X + 2*X*i/NX
        bell = max(0.18, math.cos(0.5*math.pi*x/X)**0.8)
        rows.append([Vector((x + x0, 0.0, 0.0)) + base + (p - base)*bell for p in prof])
    bm = bmesh.new(); w_grid(bm, rows)
    bm.faces.ensure_lookup_table()
    for i in range(NX):
        for j in range(m - 1):
            t = (j + 0.5)/(m - 1)
            bm.faces[i*(m - 1) + j].material_index = 0 if t < 0.38 else (1 if t < 0.78 else 2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mats = [c_glossy(pfx + ' Wave %d' % k, c, rough=0.10, coat=0.9, emit=c, es=0.18) for k, c in enumerate(cols)]
    o = f2_obj(pfx + ' Wave', bm, mats, root, coll); w_solid(o, 0.05)
    # foam: a frothy crest along the breaking lip, clumped like fleece so it reads soft (never a
    # string of beads seen end-on), froth along the foot of the wave, and spray thrown over the lip
    specs = []
    for i, row in enumerate(rows):
        x = -X + 2*X*i/NX
        bell = max(0.18, math.cos(0.5*math.pi*x/X)**0.8)
        if bell > 0.80:
            for k in range(4):
                q = row[-1 - rnd.randrange(6)] + Vector((rnd.uniform(-0.03, 0.03), rnd.uniform(-0.05, 0.05), rnd.uniform(-0.01, 0.06)))
                specs.append((q, rnd.uniform(0.055, 0.09)*bell, 2))
        if i % 2 == 0:
            specs.append((row[0] + Vector((0.0, rnd.uniform(-0.04, 0.10), 0.03)), rnd.uniform(0.05, 0.08), 2))
    for k in range(10):
        p = Vector((x0 + rnd.uniform(-0.45, 0.45), rnd.uniform(0.75, 1.05)*(1 if k % 2 else -1), rnd.uniform(0.02, 0.10)))
        specs.append((p, rnd.uniform(0.04, 0.07), 2))
    f2_obj(pfx + ' Foam', c_wool_bm(specs, ['#FFFFFF', '#F2FCFF', '#E4F7FA', '#FFFFFF'], seed, lump=0.25, freq=2.6), [ctx['M']['wool']], root, coll)
    sb = bmesh.new()
    for k in range(16):
        p = Vector((x0 + rnd.uniform(-0.5, 0.5), rnd.uniform(-0.70, -0.25), rnd.uniform(0.98, 1.28)))
        bmesh.ops.create_uvsphere(sb, u_segments=10, v_segments=6, radius=rnd.uniform(0.016, 0.032), matrix=Matrix.Translation(p))
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Spray', sb, [c_glossy(pfx + ' Spray', foam, rough=0.2, coat=0.6, emit=foam, es=0.2)], root, coll)


# ---- Toru

def acc_board_shorts(ctx, base='#FF7A1F', leaf='#6A2FC0', leaf2='#9A5AE8', cord='#F4F1EC', z0=0.34, seed=31):
    """Toru: orange board shorts printed with purple tropical leaves, and a white drawstring."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; hz = BP['hip_z']
    r0, r1 = 0.155, 0.165
    z1 = hz + 0.06
    spt = acc_shorts(ctx, color=base, name='Board shorts', z0=z0, r0=r0, r1=r1, waist=w_mix(base, '#6A2FC0', 0.25))
    rnd = random.Random(seed)
    lb = bmesh.new()
    leafp = ga_leaf_poly(1.0, 0.46)
    for s in (-1, 1):
        for k, (th, zc) in enumerate(((0.25, 0.40), (1.40, 0.47), (2.70, 0.40), (-0.95, 0.46), (4.10, 0.45))):
            R = r0 + (r1 - r0)*(zc - z0)/(z1 - z0)
            poly = ga_xf2(leafp, rnd.uniform(0.10, 0.125), rnd.uniform(0, TAU), 0.0, 0.0)
            poly = ga_xf2(poly, 1.0, 0.0, -sum(p[0] for p in poly)/len(poly), -sum(p[1] for p in poly)/len(poly))
            fs = ga_decal(lb, poly, ga_leg_place(BP, s, zc, s*th, R), rings=2,
                          out=lambda p, s=s: p - Vector((BP['foot_dx'], s*BP['leg_y'], p.z)))
            for f in fs:
                f.material_index = k % 2
    for k, (ph, zc) in enumerate(((0.30, 0.71), (-0.42, 0.63), (1.15, 0.73), (-1.25, 0.68), (2.20, 0.66), (-2.35, 0.72), (3.05, 0.64))):
        poly = ga_xf2(leafp, rnd.uniform(0.11, 0.14), rnd.uniform(0, TAU))
        poly = ga_xf2(poly, 1.0, 0.0, -sum(p[0] for p in poly)/len(poly), -sum(p[1] for p in poly)/len(poly))
        fs = ga_decal(lb, poly, ga_shell_place(spt, lift, zc, ph, 0.46), rings=2,
                      out=lambda p: p - Vector((BP['torso_c'][0], BP['torso_c'][1], p.z)))
        for f in fs:
            f.material_index = (k + 1) % 2
    f2_obj(pfx + ' Shorts leaves', lb, [f2_mat(pfx + ' Leaf print', leaf, rough=0.6, sheen=0.4),
                                        f2_mat(pfx + ' Leaf print 2', leaf2, rough=0.6, sheen=0.4)], root, coll)
    cb = bmesh.new()
    for s in (1, -1):
        p0 = spt(hz + 0.20 - 0.03, s*0.05, 0.03, lift)
        pts = catmull_open([p0, p0 + Vector((0.03, s*0.03, -0.07)), p0 + Vector((0.035, s*0.05, -0.15))], 5)
        f2_sweep(cb, pts, [0.010]*len(pts), ring=8, closed=False, caps=True)
        bmesh.ops.create_uvsphere(cb, u_segments=10, v_segments=6, radius=0.017, matrix=Matrix.Translation(pts[-1]))
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    f2_obj(pfx + ' Drawstring', cb, [f2_mat(pfx + ' Drawstring', cord, rough=0.6)], root, coll)


def acc_goatee(ctx, color='#3FD7C8', shade='#2AAFA4', L=0.22, W=0.12, x0=0.46, z0=-0.48, n=44, burns=9, burn_r=(0.040, 0.054),
               burn_z=(-0.62, -0.26), seed=11, name='Beard'):
    """A short curly beard under the smile that comes to a soft point, with thin sideburns of
    small curls along the jaw (Toru's teal one, Slush's auburn one): never a bib over the chest."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    rnd = random.Random(seed)
    specs = []
    for k in range(n):
        t = rnd.random()**0.9
        w = W*(1.0 - t**1.4) + 0.025
        y = rnd.uniform(-1.0, 1.0)*w
        x = x0 - 0.10*t - 0.15*(y/(W + 0.025))**2 + rnd.uniform(-0.02, 0.02)
        specs.append((Vector((x, y, z0 - L*t)), (0.048 + 0.034*(1.0 - t))*rnd.uniform(0.85, 1.15), 2))
    for s in (1, -1):
        for k in range(burns):
            f = k/max(1, burns - 1)
            a = 0.45 + 1.00*f
            p, nrm = ga_head_pt(ctx, (0.62*math.cos(a), s*math.sin(a), burn_z[0] + (burn_z[1] - burn_z[0])*f), 0.015)
            specs.append((p, rnd.uniform(*burn_r), 2))
    pal = lambda k, c, r: w_mix(color, shade, r.random()*0.6)
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal, seed, lump=0.18, freq=2.4), [M['wool']], H, coll)


def acc_hoop(ctx, side='L', color='#D8DCE4', r=0.05, t=0.010, at=0.42):
    """A small silver hoop through the edge of one ear (Toru)."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    E = C['head']['ear']; s = 1 if side == 'L' else -1
    d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
    loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
    ax = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
    p = loc + ax*(E['L']*at) + Vector((0, 0, -0.06))
    bm = bmesh.new()
    add_torus(bm, c_frame_m4(p + Vector((0.0, 0.0, -r*0.7)), Vector((1, 0, 0))), r, t, 32, 10)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Hoop', bm, [c_glossy(pfx + ' Hoop', color, rough=0.15, metal=1.0, coat=0.4)], H, coll)


# ---- Slush

def acc_trapper_hat(ctx, color='#1C9C96', flake='#FFFFFF', fur=('#FFF1DE', '#FFFFFF', '#F2E2C8', '#FFF8EE'),
                    pom=('#FFF1DE', '#FFFFFF', '#F2E2C8', '#FFF8EE'), tilt=(-0.12, 0.0, 1.0), c0=0.60, off=0.075, h=0.10,
                    flap_ph=1.10, flap_w=0.40, flap_c=-0.30, flakes=9, seed=37):
    """Slush: a teal knitted trapper hat with white snowflakes, a cream fleece brim, ear flaps with
    braided ties and little pompoms, and a teal and white pompom on top."""
    H, coll, pfx, bvh, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh'], ctx['M']
    n = Vector(tilt).normalized()
    e1 = (Vector((1, 0, 0)) - n*n.x).normalized(); e2 = n.cross(e1).normalized()

    def kfrac(c):
        q = min(1.0, max(0.0, (c - c0)/(0.985 - c0)))
        return 1.0 - (1.0 - q)**(1.0/1.5)

    def surf(c, ph, extra=0.0):
        sn = math.sqrt(max(0.0, 1.0 - c*c))
        d = (n*c + (e1*math.cos(ph) + e2*math.sin(ph))*sn).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
        if loc is None:
            loc, nrm = d*0.47, d
        k = kfrac(c) if c >= c0 else 0.0
        return loc + nrm.normalized()*(off + h*k*k*0.6 + extra), nrm.normalized()
    rows, cols = 18, 96
    rings = []
    for i in range(rows + 1):
        q = 1.0 - (1.0 - i/rows)**1.5
        rings.append([surf(c0 + (0.985 - c0)*q, TAU*j/cols)[0] for j in range(cols)])
    cap = sum(rings[-1], Vector())/cols + n*0.02
    bm = bmesh.new(); c_grid(bm, rings, cap)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mk = c_add_bump(f2_mat(pfx + ' Trapper', color, rough=0.78, sheen=0.3), scale=220.0, strength=0.25, dist=0.002)
    f2_obj(pfx + ' Trapper hat', bm, [mk], H, coll)
    # snowflakes knitted round the crown
    fb = bmesh.new()
    fp = c_poly('star', n=6, r2=0.40, round=1)
    for k in range(flakes):
        ph = -2.10 + 4.2*k/(flakes - 1)
        cc = 0.71 if k % 2 == 0 else 0.86
        sz = 0.085 if k % 2 == 0 else 0.066
        th0 = math.acos(cc)

        def place(u, v, th0=th0, ph=ph):
            th = th0 - v/0.50
            return surf(math.cos(th), ph + u/(0.50*max(0.2, math.sin(th0))), 0.005)[0]
        ga_decal(fb, ga_xf2(fp, sz, 0.26*k), place, rings=2, out=lambda p: p)
    # ear flaps hanging in front of the ears
    lb = bmesh.new(); flaps = []
    NI, NJ = 12, 14
    for s in (1, -1):
        rws = []
        for i in range(NI + 1):
            tt = i/NI
            c = c0 + 0.02 - (c0 + 0.02 - flap_c)*tt
            half = flap_w
            if tt > 0.5:
                half = flap_w*max(0.10, math.sqrt(max(0.0, 1.0 - ((tt - 0.5)/0.5)**2)))
            rws.append([surf(c, s*flap_ph + half*(2*j/NJ - 1), 0.012)[0] for j in range(NJ + 1)])
        w_grid(lb, rws)
        flaps.append((s, rws))
        place = lambda u, v, s=s: surf(c0 - 0.30 - v*1.6, s*flap_ph + u*2.4, 0.034)[0]
        ga_decal(fb, ga_xf2(fp, 0.045, 0.4), place, rings=2, out=lambda p: p)
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    ol = f2_obj(pfx + ' Ear flaps', lb, [mk], H, coll); w_solid(ol, 0.03)
    f2_obj(pfx + ' Snowflakes', fb, [f2_mat(pfx + ' Snowflake', flake, rough=0.6, sheen=0.6)], H, coll)
    # the fleece: a roll round the brim and along each flap's edge
    rnd = random.Random(seed); specs = []
    for j in range(72):
        P, Nr = surf(c0 + 0.015, TAU*j/72, 0.02)
        specs.append((P, rnd.uniform(0.048, 0.064), 2))
    for s, rws in flaps:
        edge = [r[0] for r in rws] + rws[-1][1:-1] + [r[-1] for r in reversed(rws)]
        for p in edge[2:-2]:
            specs.append((p, rnd.uniform(0.036, 0.05), 2))
    f2_obj(pfx + ' Hat fleece', c_wool_bm(specs, list(fur), seed, lump=0.2, freq=2.4), [M['wool']], H, coll)
    # braided ties with little pompoms, and the big pompom on top
    tb = bmesh.new(); pspecs = []
    for s, rws in flaps:
        b0 = rws[-1][NJ//2]
        end = b0 + Vector((0.03, s*0.04, -0.24))
        for ph0 in (0.0, math.pi):
            hel = []
            for k in range(41):
                t = k/40
                a = ph0 + TAU*3.5*t
                hel.append(b0.lerp(end, t) + Vector((math.cos(a)*0.011, math.sin(a)*0.011, 0.0)))
            f2_sweep(tb, hel, [0.0105]*len(hel), ring=8, closed=False, caps=True)
        pspecs.append((end + Vector((0, 0, -0.035)), 0.045, 3))
        for d in c_fib(14):
            pspecs.append((end + Vector((0, 0, -0.035)) + d*0.035, rnd.uniform(0.022, 0.03), 2))
    pc = cap + n*0.11
    pspecs.append((pc, 0.11, 3))
    for d in c_fib(46):
        pspecs.append((pc + d*0.095, rnd.uniform(0.04, 0.058), 2))
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' Hat ties', tb, [f2_mat(pfx + ' Hat tie', w_mix(color, '#FFFFFF', 0.15), rough=0.7, sheen=0.6)], H, coll)
    f2_obj(pfx + ' Pompoms', c_wool_bm(pspecs, list(pom), seed + 1, lump=0.2, freq=2.6), [M['wool']], H, coll)


def acc_zip(ctx, hem_z=0.56, top_z=1.40, pad=0.13, extra=0.034, color='#2A2630', pull='#D5DCE8', ph=0.0):
    """A zip down the front of a closed jacket, with a pull tab at the top."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, hem_z, top_z, pad, 0.04, 2.4, 0.80)
    zb = bmesh.new(); pb = bmesh.new()
    pts = [spt(hem_z + 0.01 + (top_z - hem_z - 0.02)*k/30, ph, extra, lift) for k in range(31)]
    w_ribbon(zb, pts, [0.032]*len(pts), 0.008, Vector((0, 1, 0)))
    P = spt(top_z - 0.08, ph, extra + 0.012, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
    c_prism(pb, c_poly('rrect', w=0.018, h=0.04, r=0.014), 0.012, P, Vector((0, 1, 0)), Vector((0, 0, 1)), Wn, bevel=0.003)
    for b_ in (zb, pb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Zip line', zb, [f2_mat(pfx + ' Zip line', color, rough=0.5)], root, coll)
    f2_obj(pfx + ' Zip pull', pb, [c_glossy(pfx + ' Zip pull', pull, rough=0.2, metal=0.9, coat=0.3)], root, coll)


def acc_snow_jacket(ctx, color='#B6E03C', fur=('#FFF1DE', '#FFFFFF', '#F2E2C8', '#FFF8EE'), zip_c='#2A2630', hem_z=0.56, top_z=1.40):
    """Slush: the quilted snow jacket in lime with a cream sherpa collar and cuffs, no harness, and a
    dark zip."""
    acc_puffer(ctx, color=color, harness=False, wool=list(fur), hem_z=hem_z, top_z=top_z)
    acc_zip(ctx, hem_z=hem_z, top_z=top_z - 0.02, pad=0.13, extra=0.034, color=zip_c)


def acc_snow_boots(ctx, boot='#1E4A56', strap='#B6E03C', sole='#2A2630'):
    """Chunky snow boots over the hooves with two bright straps."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    bb = bmesh.new(); sb = bmesh.new(); ob = bmesh.new()
    for s in (-1, 1):
        x = BP['foot_dx'] + 0.03; y = s*BP['leg_y']*1.04
        c_lathe(bb, [(0.0, 0.0), (0.0, 0.15), (0.05, 0.16), (0.20, 0.13), (0.27, 0.125), (0.28, 0.0)], 32,
                Matrix.Translation((x, y, lift + 0.025)) @ Matrix.Diagonal((1.15, 0.92, 1.0, 1.0)))
        c_lathe(ob, [(0.0, 0.0), (0.0, 0.165), (0.03, 0.17), (0.035, 0.0)], 32,
                Matrix.Translation((x, y, lift)) @ Matrix.Diagonal((1.15, 0.94, 1.0, 1.0)))
        add_torus(sb, Matrix.Translation((x, y, 0.19 + lift)), 0.143, 0.022, 32, 8, sx=1.15)
        add_torus(sb, Matrix.Translation((x, y, 0.11 + lift)), 0.158, 0.02, 32, 8, sx=1.15)
    for b_ in (bb, sb, ob):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Boots', bb, [f2_mat(pfx + ' Boot', boot, rough=0.5, sheen=0.3, coat=0.2)], root, coll)
    f2_obj(pfx + ' Boot soles', ob, [f2_mat(pfx + ' Boot sole', sole, rough=0.7)], root, coll)
    f2_obj(pfx + ' Boot straps', sb, [f2_mat(pfx + ' Boot strap', strap, rough=0.45, sheen=0.3)], root, coll)
    ga_hide(ctx, 'Hooves')


def acc_cargo_pants(ctx, color='#8A8E96', pocket=None, z0=0.24):
    """Slush: baggy grey cargo trousers with a flapped pocket on the side of each thigh."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    pocket = pocket or w_mix(color, '#000000', 0.12)
    acc_shorts(ctx, color=color, name='Cargo pants', z0=z0, r0=0.15, r1=0.165, rough=0.75, sheen=0.5)
    pb = bmesh.new()
    for s in (-1, 1):
        P, A = ga_leg_pt(BP, s, 0.44)
        out = Vector((0.0, float(s), 0.0)); out = (out - A*out.dot(A)).normalized()
        U = A.cross(out).normalized()
        c_prism(pb, c_poly('rrect', w=0.08, h=0.085, r=0.025), 0.035, P + out*0.17, U, A, out, bevel=0.008)
        c_prism(pb, c_poly('rrect', w=0.085, h=0.028, r=0.014), 0.04, P + out*0.178 + A*0.075, U, A, out, bevel=0.006)
    bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
    f2_obj(pfx + ' Cargo pockets', pb, [f2_mat(pfx + ' Cargo pocket', pocket, rough=0.75, sheen=0.5)], root, coll)


def acc_stripe_board(ctx, L=1.42, W=0.36, z=-0.005, base='#FFD23F', stripe='#FFFFFF', under='#2A2630', kick=0.12, period=0.15):
    """Slush: a yellow snowboard with white diagonal stripes, under both feet."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    a = L*0.5 - W*0.5
    NY, NX = 72, 14

    def hw_at(y):
        ay = abs(y)
        return max(0.004, W*0.5 if ay <= a else W*0.5*math.sqrt(max(0.0, 1.0 - ((ay - a)/(W*0.5))**2)))

    def zz_at(y):
        ay = abs(y)
        return z + (kick*((ay - a*0.70)/(L*0.5 - a*0.70))**1.8 if ay > a*0.70 else 0.0)
    top = []
    for i in range(NY + 1):
        y = -L*0.5 + L*i/NY
        hw = hw_at(y)
        top.append([Vector((-hw + 2*hw*j/NX, y, zz_at(y) + lift)) for j in range(NX + 1)])
    bm = bmesh.new(); w_grid(bm, top)
    ext = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z -= 0.035
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.material_index = 1 if f.normal.z < -0.5 else 0
    o = f2_obj(pfx + ' Snowboard', bm, [c_glossy(pfx + ' Board', base, rough=0.18, coat=0.8), c_glossy(pfx + ' Board base', under, rough=0.3, coat=0.4)], root, coll)
    c_sharp(o, 40)

    def place(u, v):
        return Vector((max(-hw_at(u)*0.97, min(hw_at(u)*0.97, v)), u, zz_at(u) + lift + 0.004))
    db = bmesh.new()
    k = 0
    y0 = -a*0.95
    while y0 < a*0.95:
        cl = [(y0 + 0.09*(2*j/6 - 1), (2*j/6 - 1)*W*0.5) for j in range(7)]
        ga_strip(db, cl, [0.03]*7, place)
        y0 += period
    bmesh.ops.recalc_face_normals(db, faces=db.faces[:])
    od = f2_obj(pfx + ' Board stripes', db, [c_glossy(pfx + ' Board stripe', stripe, rough=0.2, coat=0.8)], root, coll)
    w_solid(od, 0.003)
    bb = bmesh.new()
    for s in (-1, 1):
        y = s*BP['leg_y']*1.04; x = BP['foot_dx'] + 0.03
        c_prism(bb, c_poly('rrect', w=0.20, h=0.16, r=0.06), 0.04, Vector((x, y, z + 0.035 + lift)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), bevel=0.01)
        pts = [Vector((x - 0.16, y, z + 0.05 + lift)), Vector((x - 0.17, y, z + 0.20 + lift)), Vector((x - 0.10, y, z + 0.27 + lift))]
        f2_sweep(bb, catmull_open(pts, 4), [0.025]*9, ring=10, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' Board bindings', bb, [c_glossy(pfx + ' Binding', '#2A2630', rough=0.35, coat=0.4)], root, coll)


def acc_rail(ctx, L=1.95, R=0.04, color='#C9D2DC', post='#8A929C', spark=('#FFE45A', '#FF9A1F'), seed=29):
    """Slush: the grind rail under his board, on two posts, with sparks flying off the tail."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; x = BP['foot_dx'] + 0.03
    zc = lift - 0.045 - R
    rb = bmesh.new(); pb = bmesh.new(); sb = bmesh.new()
    f2_sweep(rb, [Vector((x, -L*0.5 + L*k/12, zc)) for k in range(13)], [R]*13, ring=20, closed=False, caps=True)
    for y in (-0.72, 0.72):
        f2_sweep(pb, [Vector((x, y, 0.0)), Vector((x, y, zc))], [0.03, 0.03], ring=16, closed=False, caps=True)
        c_lathe(pb, [(0.0, 0.0), (0.0, 0.09), (0.02, 0.085), (0.022, 0.0)], 24, Matrix.Translation((x, y, 0.0)))
    rnd = random.Random(seed)
    P0 = Vector((x, -0.55, zc + R*0.6))
    for k in range(11):
        d = Vector((rnd.uniform(-0.6, 0.6), -rnd.uniform(0.5, 1.0), rnd.uniform(-0.1, 0.9))).normalized()
        Ls = rnd.uniform(0.10, 0.24)
        f2_sweep(sb, [P0 + d*0.02, P0 + d*Ls], [0.009, 0.003], ring=6, closed=False, caps=True)
    for b_ in (rb, pb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Rail', rb, [c_glossy(pfx + ' Rail', color, rough=0.15, metal=1.0, coat=0.4)], root, coll)
    f2_obj(pfx + ' Rail posts', pb, [c_glossy(pfx + ' Rail post', post, rough=0.3, metal=0.9)], root, coll)
    f2_obj(pfx + ' Sparks', sb, [c_glossy(pfx + ' Spark', spark[0], rough=0.3, emit=spark[1], es=6.0)], root, coll)


# ---- Solstice

def acc_bun(ctx, d=(-0.22, 0.0, 1.0), R=0.21, lift=0.02, seed=53, pal=None, n=64):
    """Solstice: her curls gathered into a high round bun."""
    H, coll, pfx, C, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C'], ctx['M']
    P, Nn = ga_head_pt(ctx, d, 0.0)
    pc = P + Nn*(R*0.62 + lift)
    rnd = random.Random(seed)
    specs = [(pc, R*0.78, 3)]
    for dd in c_fib(n):
        specs.append((pc + dd*R*0.70, rnd.uniform(0.07, 0.10), 2))
    for k in range(18):
        a = TAU*k/18
        q = P + (Vector((math.cos(a), math.sin(a), 0.0)) - Nn*Nn.dot(Vector((math.cos(a), math.sin(a), 0.0))))*R*0.65 + Nn*0.04
        specs.append((q, rnd.uniform(0.06, 0.08), 2))
    f2_obj(pfx + ' Bun', c_wool_bm(specs, pal or C['wool'], seed, lump=0.18, freq=2.2), [M['wool']], H, coll)
    ctx['bun'] = (pc, Nn, R)


def ga_snowflake(bm, P, F, size, U=None):
    """A six-armed snowflake with round tips and little branches, facing F."""
    if U is None:
        U, V = c_basis(F)
    else:
        V = F.cross(U).normalized()
    for k in range(6):
        a = TAU*k/6
        A = (U*math.cos(a) + V*math.sin(a)).normalized(); B = F.cross(A).normalized()
        c_prism(bm, c_poly('rrect', w=size*0.5, h=size*0.075, r=size*0.07), size*0.06, P + A*(size*0.5), A, B, F, bevel=size*0.015)
        for sg in (1, -1):
            A2 = (A*math.cos(sg*1.0) + B*math.sin(sg*1.0)).normalized(); B2 = F.cross(A2).normalized()
            c_prism(bm, c_poly('rrect', w=size*0.17, h=size*0.055, r=size*0.05), size*0.05, P + A*(size*0.60) + A2*(size*0.15), A2, B2, F, bevel=size*0.01)
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=size*0.085, matrix=Matrix.Translation(P + A*size))


def acc_snowflake_pin(ctx, size=0.15, col='#E8FBFF', glow='#8FE9FF', gem='#BFF4FF', side=1, beads=3):
    """Solstice: a snowflake pin at the side of her bun, shining softly, with a gem at its heart
    and a short string of ice beads hanging from it."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    pc, Nn, R = ctx.get('bun') or (Vector((-0.1, 0.0, 0.62)), Vector((0, 0, 1)), 0.2)
    P = pc + Vector((0.10, side*R*0.95, -R*0.10))
    F = Vector((0.75, side*0.65, 0.10)).normalized()
    bm = bmesh.new(); gb = bmesh.new()
    ga_snowflake(bm, P, F, size)
    c_lathe(gb, [(-0.01, 0.0), (-0.01, size*0.16), (0.012, size*0.15), (0.03, size*0.07), (0.035, 0.0)], 6, c_frame_m4(P, F))
    for k in range(beads):
        bmesh.ops.create_uvsphere(gb, u_segments=12, v_segments=8, radius=0.022 - 0.003*k, matrix=Matrix.Translation(P + Vector((0.02, side*0.03, -0.09 - 0.055*k))))
    for b_ in (bm, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' Snowflake pin', bm, [c_glossy(pfx + ' Snowflake pin', col, rough=0.12, metal=0.3, coat=1.0, emit=glow, es=0.6)], H, coll)
    c_sharp(o, 35)
    f2_obj(pfx + ' Pin gem', gb, [c_glossy(pfx + ' Pin gem', gem, rough=0.05, coat=1.0, emit=glow, es=0.8)], H, coll)


def acc_skate_dress(ctx, bodice='#3FC2DA', tiers=('#9AF0FF', '#62CFF2', '#3A92E8'), trim='#FFFFFF', sleeve='#CFF6FF',
                    top_z=1.40, waist_z=0.92, seed=59):
    """Solstice: an ice-blue skating dress: a fitted bodice, a skirt of three ruffled tiers darkening
    toward the hem, puffed sleeves in the palest ice, white trims, a sash and a snowflake brooch."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mb = f2_mat(pfx + ' Bodice', bodice, rough=0.32, sheen=0.7, coat=0.35, coat_r=0.15)
    o, radii, spt = ga_shell(ctx, 'Bodice', [mb], waist_z - 0.10, top_z, pad=0.10, flare=0.0, rows=26, cols=112)
    tb = bmesh.new()
    specs = ((0.95, 0.74, 0.60, 0.78), (0.79, 0.60, 0.68, 0.88), (0.65, 0.46, 0.78, 0.98))
    for ti, (zt, zh, rt, rh) in enumerate(specs):
        rws, cls = 14, 168
        grid = []
        for i in range(rws + 1):
            v = i/rws
            zz = zt + (zh - zt)*v
            r = rt + (rh - rt)*v**0.85
            row = []
            for j in range(cls):
                ph = TAU*j/cls
                rr = r + 0.035*math.sin(14*ph + ti*1.3)*v**2
                row.append(Vector((C0.x + rr*0.90*math.cos(ph), C0.y + rr*math.sin(ph), zz + lift)))
            grid.append(row)
        sk = bmesh.new(); c_grid(sk, grid, None, closed=True)
        ga_outward(sk, C0)
        ot = f2_obj(pfx + ' Skirt tier %d' % ti, sk, [f2_mat(pfx + ' Skirt tier %d' % ti, tiers[ti], rough=0.30, sheen=0.8, coat=0.25)], root, coll)
        w_solid(ot, 0.02)
        hem = [p + Vector((0, 0, -0.004)) for p in grid[-1]]
        f2_sweep(tb, hem, [0.014]*len(hem), ring=8, closed=True, caps=False)
    sash = [Vector((C0.x + 0.575*0.90*math.cos(TAU*k/96), C0.y + 0.575*math.sin(TAU*k/96), waist_z + 0.03 + lift)) for k in range(96)]
    f2_sweep(tb, sash, [0.036]*96, ring=12, closed=True, caps=False)
    f2_sweep(tb, [spt(top_z - 0.01, TAU*k/96, 0.012, lift) for k in range(96)], [0.02]*96, ring=10, closed=True, caps=False)
    # puffed sleeves with ruffled cuffs
    ms = f2_mat(pfx + ' Dress sleeves', sleeve, rough=0.3, sheen=1.0, sss=0.2, sss_r=(0.6, 0.9, 1.0))
    ends = ga_sleeves(ctx, 'Dress sleeves', [ms], r=0.12, taper=0.20, cut=1, ring=24, ridge=lambda t: 0.55*max(0.0, 1.0 - t/0.32)**2)
    for side, (end, dv, rr) in ends.items():
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        pts = [end - dv*0.01 + (e1*math.cos(TAU*k/48) + e2*math.sin(TAU*k/48))*(rr*1.05 + 0.02*math.sin(8*TAU*k/48)) for k in range(48)]
        f2_sweep(tb, pts, [0.018]*48, ring=8, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' Dress trim', tb, [f2_mat(pfx + ' Dress trim', trim, rough=0.4, sheen=0.8)], root, coll)
    bb = bmesh.new()
    P = spt(1.26, 0.0, 0.03, lift)
    ga_snowflake(bb, P, Vector((1.0, 0.0, 0.08)).normalized(), 0.07, U=Vector((0, 0, 1)))
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    ob = f2_obj(pfx + ' Brooch', bb, [c_glossy(pfx + ' Brooch', '#EFFFFF', rough=0.12, metal=0.4, coat=1.0, emit='#8FE9FF', es=0.5)], root, coll)
    c_sharp(ob, 35)
    rnd = random.Random(seed)
    gb = bmesh.new()
    for k in range(34):
        ti = k % 3
        zt, zh, rt, rh = specs[ti]
        v = rnd.uniform(0.2, 0.9); ph = rnd.uniform(-1.9, 1.9)
        r = rt + (rh - rt)*v**0.85 + 0.035*math.sin(14*ph + ti*1.3)*v**2 + 0.012
        p = Vector((C0.x + r*0.90*math.cos(ph), C0.y + r*math.sin(ph), zt + (zh - zt)*v + lift))
        bmesh.ops.create_uvsphere(gb, u_segments=8, v_segments=5, radius=rnd.uniform(0.008, 0.013), matrix=Matrix.Translation(p))
    bmesh.ops.recalc_face_normals(gb, faces=gb.faces[:])
    f2_obj(pfx + ' Sparkles', gb, [c_glossy(pfx + ' Sparkle', '#FFFFFF', rough=0.1, emit='#DFF8FF', es=2.5)], root, coll)


def acc_skates(ctx, boot='#FBFAF6', blade='#D5DCE8', lace='#8FE9FF', sole='#C9D2DC', h=0.30):
    """Solstice: white figure skates: tall laced boots with a heel, over steel blades that curl up
    round at the toe (no picks, the style guide's no-spikes rule)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    bb = bmesh.new(); lb = bmesh.new(); mb = bmesh.new()
    for s in (-1, 1):
        x = BP['foot_dx'] + 0.02; y = s*BP['leg_y']*1.04
        z0 = lift
        c_lathe(bb, [(0.05, 0.0), (0.05, 0.112), (0.16, 0.108), (h - 0.02, 0.116), (h, 0.124), (h + 0.016, 0.127), (h + 0.016, 0.0)], 32,
                Matrix.Translation((x - 0.03, y, z0)))
        f2_superell(bb, Vector((x + 0.05, y, z0 + 0.07)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), (0.175, 0.105, 0.075),
                    e=(0.7, 0.7, 0.7), seg=28, rings=16)
        c_prism(mb, c_poly('rrect', w=0.17, h=0.085, r=0.06), 0.018, Vector((x + 0.05, y, z0 + 0.004)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), bevel=0.004)
        c_prism(mb, c_poly('rrect', w=0.05, h=0.07, r=0.03), 0.05, Vector((x - 0.08, y, z0 + 0.01)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), bevel=0.006)
        poly = ga_round_poly([(-0.21, -0.012), (-0.22, -0.05), (-0.19, -0.082), (0.17, -0.082), (0.25, -0.06), (0.27, -0.015),
                              (0.24, 0.012), (0.20, 0.004), (-0.20, 0.004)], 2)
        c_prism(mb, poly, 0.014, Vector((x + 0.04, y, z0 - 0.004)), Vector((1, 0, 0)), Vector((0, 0, 1)), Vector((0, 1, 0)), bevel=0.003)
        for k in range(5):
            zz = z0 + 0.10 + 0.04*k
            p1 = Vector((x + 0.075, y - 0.045, zz)); p2 = Vector((x + 0.075, y + 0.045, zz + 0.04))
            p3 = Vector((x + 0.075, y - 0.045, zz + 0.04)); p4 = Vector((x + 0.075, y + 0.045, zz))
            f2_sweep(lb, [p1, p2], [0.008, 0.008], ring=6, closed=False, caps=True)
            f2_sweep(lb, [p4, p3], [0.008, 0.008], ring=6, closed=False, caps=True)
    for b_ in (bb, lb, mb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Skate boots', bb, [f2_mat(pfx + ' Skate boot', boot, rough=0.3, sheen=0.4, coat=0.5, coat_r=0.1)], root, coll)
    f2_obj(pfx + ' Skate laces', lb, [f2_mat(pfx + ' Skate lace', lace, rough=0.5)], root, coll)
    om = f2_obj(pfx + ' Skate blades', mb, [c_glossy(pfx + ' Skate blade', blade, rough=0.12, metal=1.0, coat=0.4)], root, coll)
    c_sharp(om, 40)
    ga_hide(ctx, 'Hooves')


def acc_ice_trail(ctx, col='#DFF8FF', glow='#8FE9FF', R=0.78, seed=61):
    """Solstice: the trail her skates carve: a ribbon of ice spiralling up round the back of her
    from a little rink of ice, scattered with round crystals and sparkles."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    rnd = random.Random(seed)
    rb = bmesh.new(); cb = bmesh.new(); ib = bmesh.new(); sb = bmesh.new()
    n = 96
    pts = []
    for i in range(n + 1):
        t = i/n
        a = -0.35 + t*TAU*0.92
        r = R*(1.0 - 0.18*t)
        pts.append(Vector((r*math.cos(a)*0.85, r*math.sin(a), 0.03 + 0.95*t**1.6)))
    w_ribbon(rb, pts, [0.03 + 0.10*math.sin(math.pi*min(1.0, i/n))**0.7 for i in range(n + 1)], 0.02, Vector((0, 0, 1)))
    for i in range(4, n, 6):
        p = pts[i]
        out = Vector((p.x, p.y, 0.0)).normalized()
        D = (out + Vector((0, 0, 0.9)) + Vector((rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), 0.0))).normalized()
        ga_crystal(cb, p - D*0.01, D, rnd.uniform(0.07, 0.14), rnd.uniform(0.02, 0.032))
    for k in range(22):
        p = pts[rnd.randrange(n)] + Vector((rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), rnd.uniform(0.0, 0.18)))
        bmesh.ops.create_uvsphere(sb, u_segments=8, v_segments=5, radius=rnd.uniform(0.010, 0.02), matrix=Matrix.Translation(p))
    c_lathe(ib, [(0.0, 0.0), (0.0, 0.62), (0.008, 0.60), (0.01, 0.0)], 64, Matrix.Translation((0.0, 0.0, 0.0)) @ Matrix.Diagonal((1.15, 1.0, 1.0, 1.0)))
    for b_ in (rb, cb, ib, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Ice trail', rb, [c_glossy(pfx + ' Ice trail', col, rough=0.06, coat=1.0, emit=glow, es=0.45)], root, coll)
    oc = f2_obj(pfx + ' Ice crystals', cb, [c_glossy(pfx + ' Ice crystal', w_mix(col, glow, 0.4), rough=0.05, coat=1.0, emit=glow, es=0.5)], root, coll)
    c_sharp(oc, 25)
    f2_obj(pfx + ' Ice rink', ib, [c_glossy(pfx + ' Ice rink', w_mix(col, glow, 0.25), rough=0.04, coat=1.0, emit=glow, es=0.12)], root, coll)
    f2_obj(pfx + ' Ice sparkles', sb, [c_glossy(pfx + ' Ice sparkle', '#FFFFFF', rough=0.1, emit='#FFFFFF', es=3.0)], root, coll)


# ---- Topspin

def acc_sun_visor(ctx, color='#B6E03C', under='#7FB020', z_front=0.36, z_back=0.22, off=0.09, w=0.075, brim=0.27, a0=1.30, droop=0.06):
    """Topspin: a lime sun visor: a band round the brow, higher at the front, and a wide curved brim
    over the eyes, open on top for his tuft and horns."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    slope = (z_front - z_back)/0.92
    Nax = Vector((-slope, 0.0, 1.0)).normalized()
    Cc = Vector((0.0, 0.0, 0.5*(z_front + z_back)))
    U = (Vector((1, 0, 0)) - Nax*Nax.x).normalized(); V = Nax.cross(U).normalized()

    def ring_pt(a, extra=0.0):
        d = (U*math.cos(a) + V*math.sin(a)).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(Cc + d*2.0, -d, 4.0)
        r = (loc - Cc).length if loc is not None else 0.46
        return Cc + d*(r + off + extra), d
    band = [ring_pt(TAU*k/96)[0] for k in range(97)]
    bb = bmesh.new()
    w_ribbon(bb, band, [w]*len(band), 0.02, Nax)
    pb = bmesh.new(); rows = []
    NJ = 44
    for i in range(8):
        v = i/7
        row = []
        for j in range(NJ + 1):
            a = -a0 + 2*a0*j/NJ
            p, d = ring_pt(a, 0.008)
            prof = math.cos(0.5*math.pi*a/a0)**0.6
            dh = (d - Nax*d.dot(Nax)).normalized()
            row.append(p - Nax*(w*0.42) + dh*(brim*v*prof) - Nax*(droop*v*v*prof))
        rows.append(row)
    w_grid(pb, rows)
    for b_ in (bb, pb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mv = c_glossy(pfx + ' Visor band', color, rough=0.3, coat=0.5)
    f2_obj(pfx + ' Visor band', bb, [mv], H, coll)
    op = f2_obj(pfx + ' Visor brim', pb, [mv], H, coll); w_solid(op, 0.022)
    eb = bmesh.new()
    f2_sweep(eb, rows[-1], [0.013]*len(rows[-1]), ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(eb, faces=eb.faces[:])
    f2_obj(pfx + ' Visor edge', eb, [c_glossy(pfx + ' Visor edge', under, rough=0.3, coat=0.5)], H, coll)


def acc_racket2(ctx, hand='R', frame='#2F6BFF', grip='#F4F1EC', strings='#F4F1EC', Lh=0.32, head=(0.60, 0.46), tilt=0.15,
                across=(0.0, 1.0, 0.0), throat=None):
    """Topspin and Clementine: acc_racket with the head turned so its strings face the camera
    (across is the direction the head spans besides its length)."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Yh, Zh = ga_hand(ctx, hand)
    up = (hd + Vector((0, 0, tilt))).normalized()
    sideh = Vector(across)
    S = (sideh - up*sideh.dot(up)).normalized()
    fb = bmesh.new(); gb = bmesh.new(); sb = bmesh.new()
    g0 = hc - up*0.10
    gpts = [g0 + up*(Lh*k/8) for k in range(9)]
    f2_sweep(gb, gpts, [0.034]*9, ring=12, closed=False, caps=True)
    bmesh.ops.create_uvsphere(gb, u_segments=12, v_segments=8, radius=0.04, matrix=Matrix.Translation(g0))
    t0 = g0 + up*Lh
    a, b = head[0]*0.5, head[1]*0.5
    Hc = t0 + up*(0.16 + a)
    oval = [Hc + up*(a*math.cos(TAU*k/64)) + S*(b*math.sin(TAU*k/64)) for k in range(64)]
    f2_sweep(fb, oval, [0.027]*64, ring=12, closed=True, caps=False)
    for s in (1, -1):
        th = catmull_open([t0, t0 + up*0.08 + S*(s*0.05), Hc - up*a*0.96 + S*(s*b*0.32)], 5)
        f2_sweep(fb, th, [0.024]*len(th), ring=10, closed=False, caps=True)
    f2_sweep(fb, [t0 + up*0.13 - S*0.07, t0 + up*0.13 + S*0.07], [0.016]*2, ring=8, closed=False, caps=True)
    for k in range(1, 8):
        u = -a + 2*a*k/8
        w = b*math.sqrt(max(0.0, 1 - (u/a)**2))*0.97
        f2_sweep(sb, [Hc + up*u - S*w, Hc + up*u + S*w], [0.0055]*2, ring=6, closed=False, caps=True)
    for k in range(1, 7):
        v = -b + 2*b*k/7
        h = a*math.sqrt(max(0.0, 1 - (v/b)**2))*0.97
        f2_sweep(sb, [Hc - up*h + S*v, Hc + up*h + S*v], [0.0055]*2, ring=6, closed=False, caps=True)
    for b_ in (fb, gb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Racket', fb, [c_glossy(pfx + ' Racket', frame, rough=0.2, coat=0.9)], root, coll)
    f2_obj(pfx + ' Racket grip', gb, [f2_mat(pfx + ' Racket grip', grip, rough=0.7, sheen=0.4)], root, coll)
    f2_obj(pfx + ' Racket strings', sb, [f2_mat(pfx + ' Racket strings', strings, rough=0.5)], root, coll)
    ctx['racket'] = (Hc, up, S, a, b)


def acc_ball_at(ctx, at=None, near_racket=None, color='#D8F23A', seam='#FFFFFF', R=0.085):
    """A fuzzy tennis ball anywhere: at a body point, or just off the racket's strings
    (near_racket=(along, across, out) in units of the head)."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    if near_racket is not None and ctx.get('racket'):
        Hc, up, S, a, b = ctx['racket']
        Nf = up.cross(S).normalized()
        if Nf.x < 0: Nf = -Nf
        P = Hc + up*(near_racket[0]*a) + S*(near_racket[1]*b) + Nf*(near_racket[2])
    else:
        P = Vector(at)
    bb = bmesh.new(); sb = bmesh.new()
    bmesh.ops.create_uvsphere(bb, u_segments=28, v_segments=18, radius=R, matrix=Matrix.Translation(P))
    pts = [P + Vector((math.cos(TAU*k/64), math.sin(TAU*k/64), 0.45*math.sin(2*TAU*k/64))).normalized()*R*1.005 for k in range(64)]
    f2_sweep(sb, pts, [0.008]*64, ring=6, closed=True, caps=False)
    for b_ in (bb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Ball', bb, [f2_mat(pfx + ' Ball', color, rough=0.85, sheen=1.0)], root, coll)
    f2_obj(pfx + ' Ball seam', sb, [f2_mat(pfx + ' Ball seam', seam, rough=0.6)], root, coll)


# ---- Clementine

def acc_braid(ctx, root=(-0.62, -0.20, 0.55), offs=((-0.16, -0.10, 0.0), (-0.32, -0.24, -0.06), (-0.44, -0.40, -0.16), (-0.50, -0.56, -0.30)),
              color='#FFE2C6', shade='#F2C8A0', R=0.085, ribbon='#FF8A2A', tuft=None, seed=41):
    """Clementine: a long three-strand braid flying out behind her, an orange ribbon bow where it
    starts and a band at its tip with a little tuft."""
    H, coll, pfx, M, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M'], ctx['C']
    P, Nn = ga_head_pt(ctx, root, -0.02)
    path = catmull_open([P] + [P + Vector(o) for o in offs], 14)
    L = [0.0]
    for i in range(1, len(path)):
        L.append(L[-1] + (path[i] - path[i - 1]).length)
    tot = L[-1]
    bm = bmesh.new()
    k = 0; s = R*0.4; i = 1
    while s < tot - R*0.6:
        while i < len(path) - 1 and L[i] < s:
            i += 1
        f = (s - L[i - 1])/max(1e-9, L[i] - L[i - 1])
        p = path[i - 1].lerp(path[i], min(1.0, max(0.0, f)))
        Tg = (path[i] - path[i - 1]).normalized()
        side = Tg.cross(Vector((0, 0, 1)))
        if side.length < 1e-3: side = Tg.orthogonal()
        side.normalize()
        sc = 1.0 - 0.45*(s/tot)
        sg = 1 if k % 2 == 0 else -1
        A = (Tg*math.cos(0.62) + side*(sg*math.sin(0.62))).normalized()
        Bv = A.cross(side).normalized()
        f2_superell(bm, p + side*(sg*R*0.30*sc), A, side, Bv, (R*0.95*sc, R*0.55*sc, R*0.62*sc), e=(0.9, 0.9, 0.9), seg=20, rings=12)
        s += R*0.95*sc; k += 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mb = c_add_bump(f2_mat(pfx + ' Braid', color, rough=0.55, sheen=0.8), scale=90.0, strength=0.15, dist=0.002)
    for f in bm.faces:
        f.material_index = 0
    f2_obj(pfx + ' Braid', bm, [mb], H, coll)
    rb = bmesh.new()
    T0 = (path[3] - path[0]).normalized()
    up = Vector((0, 0, 1)); A = T0.cross(up).normalized(); B = up
    ga_bow(rb, path[2] + Vector((0, 0, 0.04)), A, B, (-T0 + Vector((0, 0, 0.3))).normalized(), 0.13, rise=0.3, tails=True)
    tip = path[-1]
    Tl = (path[-1] - path[-3]).normalized()
    add_torus(rb, c_frame_m4(tip - Tl*0.02, Tl), R*0.50, 0.018, 24, 8)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    f2_obj(pfx + ' Braid ribbon', rb, [f2_mat(pfx + ' Braid ribbon', ribbon, rough=0.4, sheen=0.6, coat=0.2)], H, coll)
    rnd = random.Random(seed)
    specs = [(tip + Tl*0.05 + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()*0.03, rnd.uniform(0.03, 0.045), 2) for _ in range(9)]
    f2_obj(pfx + ' Braid tuft', c_wool_bm(specs, tuft or C['head'].get('crown_pal') or C['wool'], seed, lump=0.2, freq=2.2), [M['wool']], H, coll)


def acc_freckles(ctx, color='#D98A5A', n=7, gz=0.0, seed=43, size=0.014):
    """Clementine: a sprinkle of freckles over each cheek, under the eyes."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    rnd = random.Random(seed)
    bm = bmesh.new()
    spots = ((-0.055, 0.020), (0.0, 0.038), (0.052, 0.022), (-0.030, -0.022), (0.026, -0.016), (-0.002, -0.058), (0.060, -0.040))
    for s in (-1, 1):
        for k, (dy, dz) in enumerate(spots[:n]):
            y = s*(0.235 + dy + rnd.uniform(-0.008, 0.008))
            z = gz + dz + rnd.uniform(-0.008, 0.008)
            r = size*rnd.uniform(0.8, 1.15)

            def place(u, v, y=y, z=z):
                return ga_face_pt(ctx, y + u, z + v, 0.0)[0] + Vector((0.004, 0.0, 0.0))
            ga_decal(bm, [(r*math.cos(TAU*k/10), r*math.sin(TAU*k/10)) for k in range(10)], place, rings=1, out=Vector((1, 0, 0)))
    f2_obj(pfx + ' Freckles', bm, [f2_mat(pfx + ' Freckle', color, rough=0.6)], H, coll)


def acc_wristbands(ctx, color='#FBFAF6', stripe='#FF8A2A', R=None, r=0.042):
    """Clementine: fat terry wristbands with a stripe round the middle."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    R = R or BP['arm_r1'] + 0.035
    wb = bmesh.new(); sb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        p = path[-3]; dv = (path[-2] - path[-4]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        for bm_, rr, back in ((wb, r, 0.0), (sb, r*0.42, 0.0)):
            pts = [p - dv*back + (e1*math.cos(TAU*k/32) + e2*math.sin(TAU*k/32))*(R + (r - rr)*0.9) for k in range(32)]
            f2_sweep(bm_, pts, [rr]*32, ring=12, closed=True, caps=False)
    for b_ in (wb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Wristbands', wb, [c_add_bump(f2_mat(pfx + ' Wristband', color, rough=0.85, sheen=0.9), scale=260.0, strength=0.2, dist=0.001)], root, coll)
    f2_obj(pfx + ' Wristband stripes', sb, [f2_mat(pfx + ' Wristband stripe', stripe, rough=0.7, sheen=0.7)], root, coll)


def acc_clay_dust(ctx, cols=('#E8823A', '#D96A2E', '#F2A564'), n=26, seed=47, side=1):
    """Clementine: a spray of orange clay kicked up behind her slide."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    rnd = random.Random(seed)
    bms = [bmesh.new() for _ in cols]
    for k in range(n):
        t = k/(n - 1)
        a = math.pi*(0.55 + 0.60*t)*side
        r = 0.45 + 0.50*t
        R = 0.05 + 0.10*math.sin(math.pi*min(1.0, 0.15 + 0.85*t))
        p = Vector((r*math.cos(a), r*math.sin(a)*1.1, R*0.6 + 0.18*t*rnd.uniform(0.3, 1.0)))
        bmesh.ops.create_uvsphere(bms[k % len(cols)], u_segments=16, v_segments=10, radius=R*rnd.uniform(0.8, 1.2), matrix=Matrix.Translation(p))
        for j in range(2):
            q = p + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0, 1))).normalized()*R*1.4
            bmesh.ops.create_uvsphere(bms[(k + j + 1) % len(cols)], u_segments=10, v_segments=6, radius=R*rnd.uniform(0.25, 0.4), matrix=Matrix.Translation(q))
    for k, b_ in enumerate(bms):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' Clay dust %d' % k, b_, [f2_mat(pfx + ' Clay dust %d' % k, cols[k], rough=0.95, sheen=0.8)], root, coll)


# ---- Mint

def acc_shirt(ctx, color='#FBFAF6', hem_z=0.58, top_z=1.40, pad=0.10, sleeve=0.55, sleeve_r=0.14):
    """Mint: a white shirt, sleeves rolled to the elbow (a fat rolled cuff), and a pointed collar."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    mw = c_add_bump(f2_mat(pfx + ' Shirt', color, rough=0.7, sheen=0.5), scale=200.0, strength=0.1, dist=0.001)
    o, radii, spt = ga_shell(ctx, 'Shirt', [mw], hem_z, top_z, pad=pad, flare=0.03, rows=30, cols=112)
    sb = bmesh.new(); rb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        cut = max(3, int(len(path)*sleeve))
        p2 = path[:cut]
        rr = [sleeve_r*(1.0 + 0.12*k/max(1, cut - 1)) for k in range(cut)]
        ga_tube(sb, p2, rr, ring=24, closed=False, caps=True)
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        for back, rad in ((0.0, 0.042), (0.05, 0.036)):
            pts = [end - dv*back + (e1*math.cos(TAU*k/32) + e2*math.sin(TAU*k/32))*rr[-1]*1.02 for k in range(32)]
            f2_sweep(rb, pts, [rad]*32, ring=12, closed=True, caps=False)
    cb = bmesh.new()
    for s in (1, -1):
        rows = []
        for i in range(5):
            v = i/4
            row = []
            for j in range(13):
                u = j/12
                z = top_z + 0.03 - v*(0.17*(1 - u)**1.2 + 0.05*u)
                ph = s*(0.07 + 0.60*u + 0.16*v*(1 - u))
                row.append(spt(z, ph, 0.03 + 0.015*v, lift))
            rows.append(row)
        w_grid(cb, rows)
    for b_ in (sb, rb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Shirt sleeves', sb, [mw], root, coll)
    f2_obj(pfx + ' Shirt rolls', rb, [mw], root, coll)
    oc = f2_obj(pfx + ' Shirt collar', cb, [mw], root, coll); w_solid(oc, 0.016)


def acc_cue(ctx, hand='R', L=1.70, axis=(0.10, -0.10, 1.0), grip=None, wood='#E8C08A', butt='#3A2014', inlay='#E2B43C',
            ferrule='#F6F2EA', tip='#2F7BE8', r0=0.034, r1=0.014):
    """Mint and Rose: a snooker cue: a dark butt with gold rings and inlays, a pale maple shaft, a
    white ferrule and a blue chalked tip. With grip=None the butt rests by the hoof; otherwise the
    hand holds it `grip` of the way up (Rose twirls hers by the middle)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    hc, hd, Yh, Zh = ga_hand(ctx, hand)
    A = Vector(axis).normalized()
    if grip is None:
        p0 = hc - A*((hc.z - (BP['lift'] + 0.035))/max(0.2, A.z))
    else:
        p0 = hc - A*(L*grip)
    secs = [(0.0, 0.015, 1), (0.015, 0.30, 1), (0.30, 0.318, 2), (0.318, 0.44, 1), (0.44, 0.458, 2), (0.458, 0.975, 0), (0.975, 0.992, 3), (0.992, 1.0, 4)]
    bm = bmesh.new()
    for a, b, mi in secs:
        nseg = max(1, int((b - a)*40))
        pts = [p0 + A*(L*(a + (b - a)*k/nseg)) for k in range(nseg + 1)]
        rr = [r0 + (r1 - r0)*(a + (b - a)*k/nseg) for k in range(nseg + 1)]
        for f in f2_sweep(bm, pts, rr, ring=16, closed=False, caps=True):
            f.material_index = mi
    gb = bmesh.new()
    Bx = A.orthogonal().normalized(); By = A.cross(Bx)
    for k in range(4):
        a = TAU*k/4 + 0.4
        rad = Bx*math.cos(a) + By*math.sin(a)
        P = p0 + A*(L*0.20) + rad*(r0 - (r0 - r1)*0.20 + 0.001)
        c_prism(gb, [(0.06, 0.0), (0.0, 0.014), (-0.06, 0.0), (0.0, -0.014)], 0.005, P, A, rad.cross(A).normalized(), rad)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.recalc_face_normals(gb, faces=gb.faces[:])
    mats = [f2_mat(pfx + ' Cue wood', wood, rough=0.35, coat=0.6), c_glossy(pfx + ' Cue butt', butt, rough=0.2, coat=0.8),
            c_glossy(pfx + ' Cue gold', inlay, rough=0.18, metal=1.0, coat=0.5), c_glossy(pfx + ' Cue ferrule', ferrule, rough=0.3, coat=0.4),
            f2_mat(pfx + ' Cue tip', tip, rough=0.85, sheen=0.4)]
    f2_obj(pfx + ' Cue', bm, mats, root, coll)
    f2_obj(pfx + ' Cue inlays', gb, [mats[2]], root, coll)


def acc_pool_balls(ctx, balls=(((0.62, 0.42), '#F6F2EA'), ((0.80, -0.06), '#1C1A20'), ((0.55, -0.55), '#2E8A4A')), R=0.095,
                   hand=None, held='#FF4FB8'):
    """Mint and Rose: snooker balls on the floor by the hooves, and one held up on a hoof."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    cols = []
    bm = bmesh.new()
    items = [(Vector((x, y, R)), c) for (x, y), c in balls]
    if hand:
        hc, hd, Yh, Zh = ga_hand(ctx, hand)
        items.append((hc + hd*0.04 + Vector((0, 0, 0.10 + R*0.6)), held))
    for p, c in items:
        if c not in cols: cols.append(c)
        r = bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=18, radius=R, matrix=Matrix.Translation(p))
        for f in {f for v in r['verts'] for f in v.link_faces}:
            f.material_index = cols.index(c)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Pool balls', bm, [c_glossy(pfx + ' Pool ball %d' % k, c, rough=0.06, coat=1.0) for k, c in enumerate(cols)], root, coll)


# ---- Rose

def acc_rose_curls(ctx, cols=('#C8163E', '#A80F34', '#E0285A'), leaf='#2E8A4A', R=0.082, seed=67,
                   at=((0.30, 0.0, 0.95), (0.05, 0.40, 0.92), (0.05, -0.40, 0.92), (-0.30, 0.25, 0.90), (-0.30, -0.25, 0.90),
                       (0.28, 0.58, 0.62), (0.28, -0.58, 0.62), (-0.08, 0.72, 0.42), (-0.08, -0.72, 0.42), (-0.55, 0.0, 0.75),
                       (-0.45, 0.48, 0.32), (-0.45, -0.48, 0.32))):
    """Rose: her crimson curls bloom into roses: petal spirals over the crown and down the sides in
    three reds, with green leaves tucked between them."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    rnd = random.Random(seed)
    bms = [bmesh.new() for _ in cols]
    lb = bmesh.new()
    for k, d in enumerate(at):
        P, Nn = ga_head_pt(ctx, d, 0.05)
        r = R*rnd.uniform(0.85, 1.22)
        ga_rosebud(bms[k % len(cols)], P, Nn, r, ph=rnd.uniform(0, TAU))
        if k % 2 == 0:
            T1 = Nn.orthogonal().normalized()
            Dl = (T1*math.cos(k) + Nn.cross(T1)*math.sin(k)).normalized()
            w_leaf(lb, P + Dl*(r*1.2) - Nn*(r*0.3), (Dl + Nn*0.15).normalized(), Nn.cross(Dl).normalized(), 0.15, 0.065, curl=0.2, droop=0.12)
    for k, b_ in enumerate(bms):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' Rose curls %d' % k, b_, [f2_mat(pfx + ' Rose curls %d' % k, cols[k], rough=0.40, sheen=0.25, sss=0.08)], H, coll)
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    ol = f2_obj(pfx + ' Rose leaves', lb, [c_glossy(pfx + ' Rose leaf', leaf, rough=0.35, coat=0.4)], H, coll)
    w_solid(ol, 0.008)


def ga_tailcoat_keep(v_z=1.10, v_top=0.30, tail_z=0.36):
    """Body-wool filter for Rose: wool shows in the waistcoat's V, nowhere under the coat's tails."""
    base = ga_vkeep(0.70, 1.40, v_z, v_top)

    def make(BP):
        k0 = base(BP); C0 = Vector(BP['torso_c']); lift = BP.get('lift', 0.0)

        def keep(p):
            z = p.z - lift
            if tail_z - 0.03 <= z < 0.72:
                if abs(math.atan2(p.y - C0.y, p.x - C0.x)) > 1.40:
                    return False
            return k0(p)
        return keep
    return make


def acc_tailcoat(ctx, color='#D81B72', lapel='#9E1252', vest='#4A1038', gold='#E2B43C', hem_front=0.86, tail_z=0.36, top_z=1.40,
                 pad=0.14, v_z=0.98, v_top=0.52, sleeve_r=0.15, rose=('#D9234F', '#2E8A4A')):
    """Rose: a pink tailcoat cut away at the front over a plum waistcoat, wide lapels, gold buttons,
    two long tails behind, and a rose on the lapel."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def vopen(z):
        if z <= 1.10: return 0.004
        return max(0.004, 0.30*((z - 1.10)/(1.36 - 1.10))**0.85)
    mv = f2_mat(pfx + ' Waistcoat', vest, rough=0.42, sheen=0.7, coat=0.2)
    mg = c_glossy(pfx + ' Coat gold', gold, rough=0.16, metal=1.0, coat=0.5)
    ov, _, vspt = ga_shell(ctx, 'Waistcoat', [mv], 0.70, 1.36, pad=0.10, flare=0.03, rows=28, cols=112, open_fn=vopen)
    bb = bmesh.new()
    for z in (0.80, 0.90, 1.00):
        P = vspt(z, 0.0, 0.014, lift)
        Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
        c_lathe(bb, [(-0.006, 0.0), (-0.006, 0.026), (0.006, 0.024), (0.011, 0.015), (0.012, 0.0)], 24, c_frame_m4(P, Wn))
    radii, spt = c_coat_shape(BP, 0.60, top_z, pad, 0.05, 2.4, 0.80)

    def hem(ph):
        a = abs(math.atan2(math.sin(ph), math.cos(ph)))
        if a < 1.25:
            h = hem_front
        elif a < 2.15:
            t = (a - 1.25)/0.90; t = t*t*(3 - 2*t)
            h = hem_front + (tail_z - hem_front)*t
        else:
            h = tail_z
        return h + 0.40*max(0.0, 1.0 - abs(a - math.pi)/0.10)

    def open_at(z):
        if z >= v_z:
            return 0.08 + (v_top - 0.08)*((z - v_z)/(top_z - v_z))**0.85
        t = min(1.0, (v_z - z)/max(1e-3, v_z - hem_front))
        return 0.08 + 0.85*t**1.4
    NR, NC = 44, 160
    grid = []
    for i in range(NR + 1):
        v = i/NR
        row = []
        for j in range(NC + 1):
            u = j/NC
            z = hem_front + (top_z - hem_front)*v
            for _ in range(3):
                a = open_at(z)
                ph = a + (TAU - 2*a)*u
                hz = hem(ph)
                z = hz + (top_z - hz)*v
            row.append(spt(z, ph, 0.0, lift))
        grid.append(row)
    cb = bmesh.new(); w_grid(cb, grid)
    ga_outward(cb, C0)
    mc = f2_mat(pfx + ' Tailcoat', color, rough=0.4, sheen=0.35, coat=0.25)
    ml = f2_mat(pfx + ' Coat lapel', lapel, rough=0.35, sheen=0.4, coat=0.3)
    oc = f2_obj(pfx + ' Tailcoat', cb, [mc], root, coll)
    sm = oc.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.03; sm.offset = -1.0
    ga_sleeves(ctx, 'Coat sleeves', [mc, ml], r=sleeve_r, taper=0.08, cut=1, ring=24, cuff=(0.034, 1))
    lb = bmesh.new()
    for s in (1, -1):
        zs = [v_z - 0.02 + (top_z + 0.02 - (v_z - 0.02))*k/16 for k in range(17)]
        edge = [spt(z, s*open_at(z), 0.012, lift) for z in zs]
        outer = []
        for k, z in enumerate(zs):
            t = k/16
            wdt = 0.06 + 0.12*math.sin(math.pi*min(1.0, t*1.15))
            outer.append(spt(z, s*(open_at(z) + wdt*1.6), 0.032, lift))
        rows = [edge, [e.lerp(o_, 0.5) for e, o_ in zip(edge, outer)], outer]
        if s < 0:
            rows = rows[::-1]
        w_grid(lb, rows)
    olb = f2_obj(pfx + ' Coat lapels', lb, [ml], root, coll); w_solid(olb, 0.018)
    for s in (1, -1):
        for z in (v_z - 0.03, v_z - 0.13):
            P = spt(z, s*(open_at(z) + 0.07), 0.018, lift)
            Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
            c_lathe(bb, [(-0.006, 0.0), (-0.006, 0.032), (0.006, 0.030), (0.013, 0.019), (0.015, 0.0)], 24, c_frame_m4(P, Wn))
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' Coat buttons', bb, [mg], root, coll)
    if rose:
        rb = bmesh.new(); gl = bmesh.new()
        P = spt(1.24, 0.62, 0.06, lift)
        Nr = (Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized() + Vector((0.3, 0, 0.25))).normalized()
        ga_rosebud(rb, P, Nr, 0.036)
        Dl = (Vector((0, 0, -1)) + Vector((0, 0.3, 0))).normalized()
        w_leaf(gl, P - Nr*0.01, Dl, Nr.cross(Dl).normalized(), 0.10, 0.045, curl=0.2, droop=0.1)
        bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:]); bmesh.ops.recalc_face_normals(gl, faces=gl.faces[:])
        f2_obj(pfx + ' Boutonniere', rb, [f2_mat(pfx + ' Boutonniere', rose[0], rough=0.42, sheen=0.7)], root, coll)
        og = f2_obj(pfx + ' Boutonniere leaf', gl, [c_glossy(pfx + ' Boutonniere leaf', rose[1], rough=0.35, coat=0.4)], root, coll)
        w_solid(og, 0.008)


# ---- Skippa

def acc_bucket_hat(ctx, color='#8A3FD8', band='#6A2AB8', stitch='#B98AF2', tilt=(-0.22, 0.0, 1.0), c0=0.62, off=0.06, h=0.08,
                   brim=0.17, droop=0.07):
    """Skippa: a purple bucket hat: a soft round crown, a darker band, and a wide brim sloping down
    all round with rings of stitching."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    n = Vector(tilt).normalized()
    cs = [c0 + (0.985 - c0)*(1 - (1 - k/16.0)**1.4) for k in range(17)]
    rings = [c_ring_pts(bvh, n, c, off + h*(k/16.0)**0.8*0.5, nphi=96) for k, c in enumerate(cs)]
    cap = sum(rings[-1], Vector())/96 + n*0.01
    bm = bmesh.new(); c_grid(bm, rings, cap)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mh = c_add_bump(f2_mat(pfx + ' Bucket hat', color, rough=0.7, sheen=0.6), scale=160.0, strength=0.12, dist=0.0015)
    f2_obj(pfx + ' Bucket hat', bm, [mh], H, coll)
    rim = rings[0]
    axis_c = sum(rim, Vector())/len(rim)
    rows = []
    for i in range(7):
        v = i/6
        row = []
        for p in rim + [rim[0]]:
            out = p - axis_c; out = (out - n*out.dot(n)).normalized()
            row.append(p + out*(brim*v) - n*(droop*v**1.3) - n*0.01)
        rows.append(row)
    brb = bmesh.new(); w_grid(brb, rows)
    bmesh.ops.recalc_face_normals(brb, faces=brb.faces[:])
    ob = f2_obj(pfx + ' Hat brim', brb, [mh], H, coll); w_solid(ob, 0.024)
    sb = bmesh.new(); bb = bmesh.new()
    for v in (2, 4):
        f2_sweep(sb, [q + n*0.013 for q in rows[v][:-1]], [0.0045]*96, ring=6, closed=True, caps=False)
    f2_sweep(bb, [p + (p - axis_c - n*(p - axis_c).dot(n)).normalized()*0.006 + n*0.03 for p in rim], [0.032]*96, ring=10, closed=True, caps=False)
    for b_ in (sb, bb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Hat stitching', sb, [f2_mat(pfx + ' Hat stitch', stitch, rough=0.6)], H, coll)
    f2_obj(pfx + ' Hat band', bb, [f2_mat(pfx + ' Hat band', band, rough=0.6, sheen=0.5)], H, coll)


def acc_neck_phones(ctx, cup='#B6E03C', band='#2A2630', pad='#2A2630', R=0.40, z_back=1.44, z_cup=1.30, cup_ph=0.78, out=0.06, up=0.75):
    """Skippa: lime headphones round the neck: the band rises behind the neck and the two big cups
    rest low on the collar in front, under the chin, facing up and out."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c']) + Vector((0, 0, lift))
    bb = bmesh.new(); cb = bmesh.new(); pb = bmesh.new()
    pts = []
    for k in range(41):
        f = k/40
        ph = cup_ph + (TAU - 2*cup_ph)*f
        w = math.sin(math.pi*f)
        rr = R + out*(1.0 - w)
        pts.append(Vector((nc.x + rr*math.cos(ph)*1.04, nc.y + rr*math.sin(ph), z_cup + 0.04 + (z_back - z_cup - 0.04)*w**0.6 + lift)))
    f2_sweep(bb, pts, [0.03]*len(pts), ring=12, closed=False, caps=True)
    for s in (1, -1):
        ph = s*cup_ph
        Pc = Vector((nc.x + (R + out + 0.02)*math.cos(ph)*1.04, nc.y + (R + out + 0.02)*math.sin(ph), z_cup + lift))
        Nc = Vector((math.cos(ph), math.sin(ph), up)).normalized()
        c_lathe(cb, [(-0.05, 0.0), (-0.05, 0.10), (-0.04, 0.125), (0.03, 0.13), (0.045, 0.11), (0.05, 0.0)], 32, c_frame_m4(Pc, Nc))
        add_torus(cb, c_frame_m4(Pc + Nc*0.05, Nc), 0.085, 0.014, 32, 8)
        c_lathe(pb, [(-0.075, 0.0), (-0.075, 0.105), (-0.05, 0.11), (-0.05, 0.0)], 32, c_frame_m4(Pc, Nc))
    for b_ in (bb, cb, pb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Phones band', bb, [c_glossy(pfx + ' Phones band', band, rough=0.3, coat=0.5)], root, coll)
    f2_obj(pfx + ' Phones', cb, [c_glossy(pfx + ' Phones', cup, rough=0.22, coat=0.8)], root, coll)
    f2_obj(pfx + ' Phones pads', pb, [f2_mat(pfx + ' Phones pad', pad, rough=0.7, sheen=0.4)], root, coll)


def acc_knee_pads(ctx, color='#6A2AB8', strap='#2A2630', z=0.40, R=0.17):
    """Skippa and Gale: knee pads: a padded cap over each knee with a strap round the leg."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    kb = bmesh.new(); sb = bmesh.new()
    for s in (-1, 1):
        P, A, e1, e2 = ga_leg_frame(BP, s, z)
        f2_superell(kb, P + e1*(R*0.80), e1, e2, A, (0.07, 0.125, 0.12), e=(0.55, 0.6, 0.6), seg=28, rings=16)
        for dz in (-0.07, 0.07):
            ga_leg_ring(sb, BP, s, z + dz, R + 0.004, 0.018)
    for b_ in (kb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Knee pads', kb, [f2_mat(pfx + ' Knee pad', color, rough=0.35, sheen=0.3, coat=0.4)], root, coll)
    f2_obj(pfx + ' Knee straps', sb, [f2_mat(pfx + ' Knee strap', strap, rough=0.6)], root, coll)


def acc_star_board(ctx, deck='#7A2FD0', grip='#2A2630', star='#FFFFFF', wheel='#FF8A1F', truck='#C9D2DC', L=0.62, Wd=0.15,
                   at=(0.10, 0.0, 0.17), roll=-1.70):
    """Skippa: his purple skateboard mid-kickflip under his hooves: turned up so its underside
    shows white stars, kicked nose and tail, silver trucks and orange wheels."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    a = L - Wd
    poly = []
    for k in range(21): poly.append((Wd, -a + 2*a*k/20))
    for k in range(1, 12): t = math.pi*k/12; poly.append((Wd*math.cos(t), a + Wd*math.sin(t)))
    for k in range(21): poly.append((-Wd, a - 2*a*k/20))
    for k in range(1, 12): t = math.pi*k/12; poly.append((-Wd*math.cos(t), -a - Wd*math.sin(t)))
    bm = bmesh.new()
    c_prism(bm, poly, 0.03, Vector((0, 0, 0)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)

    def kick(y):
        ay = abs(y)
        return 0.10*((ay - a*0.62)/(L - a*0.62))**1.6 if ay > a*0.62 else 0.0
    for v in bm.verts:
        v.co.z += kick(v.co.y)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.material_index = 0 if f.normal.z > 0.6 else 1
    sb = bmesh.new()
    sp = c_poly('star', n=5, r2=0.46, round=1)
    for y, s_ in ((-0.30, 0.085), (0.0, 0.11), (0.30, 0.085), (-0.16, 0.05), (0.16, 0.05)):
        x = 0.0 if abs(y) in (0.0, 0.30) else (0.075 if y > 0 else -0.075)
        c_prism(sb, [(px*s_, py*s_) for px, py in sp], 0.006, Vector((x, y, -0.017)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, -1)), bevel=0.0015)
    tb = bmesh.new(); wb = bmesh.new()
    for sy in (-1, 1):
        yy = sy*a*0.78
        bmesh.ops.create_cube(tb, size=1.0, matrix=Matrix.Translation((0, yy, -0.045)) @ Matrix.Diagonal((0.16, 0.06, 0.05, 1.0)))
        f2_sweep(tb, [Vector((-0.15, yy, -0.07)), Vector((0, yy, -0.07)), Vector((0.15, yy, -0.07))], [0.012]*3, ring=8, closed=False, caps=True)
        for sx in (-1, 1):
            c_lathe(wb, [(-0.024, 0.0), (-0.024, 0.04), (-0.018, 0.05), (0.018, 0.05), (0.024, 0.04), (0.024, 0.0)], 24,
                    Matrix.Translation((sx*0.15, yy, -0.07)) @ Matrix.Rotation(math.pi/2, 4, 'Y'))
    M4 = Matrix.Translation(Vector(at)) @ Matrix.Rotation(roll, 4, 'Y')
    for b_ in (bm, sb, tb, wb):
        bmesh.ops.transform(b_, matrix=M4, verts=b_.verts[:])
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' Skateboard', bm, [f2_mat(pfx + ' Deck grip', grip, rough=0.85), c_glossy(pfx + ' Deck', deck, rough=0.25, coat=0.7)], root, coll)
    c_sharp(o, 40)
    os_ = f2_obj(pfx + ' Deck stars', sb, [c_glossy(pfx + ' Deck star', star, rough=0.25, coat=0.6)], root, coll); c_sharp(os_, 40)
    f2_obj(pfx + ' Trucks', tb, [c_glossy(pfx + ' Truck', truck, rough=0.3, metal=1.0)], root, coll)
    f2_obj(pfx + ' Wheels', wb, [c_glossy(pfx + ' Wheel', wheel, rough=0.35, coat=0.4)], root, coll)


# ---- Gale

def acc_bike_helmet(ctx, shell='#FFE03A', vent='#2A2630', strap='#1C1A20', peak='#1C1A20', R=0.53, center=(-0.04, 0.0, 0.06),
                    rim_front=0.32, rim_back=-0.10, vents=5):
    """Gale: a yellow trail helmet: a rounded shell with long dark vents front to back, a short
    black peak and chin straps."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    Cc = Vector(center)
    slope = (rim_front - rim_back)/(2.0*R)
    n = Vector((-slope, 0.0, 1.0)).normalized()
    P0 = Vector((Cc.x, 0.0, rim_back + slope*R))
    tmp = bmesh.new()
    bmesh.ops.create_uvsphere(tmp, u_segments=96, v_segments=48, radius=R, matrix=Matrix.Translation(Cc))
    bmesh.ops.bisect_plane(tmp, geom=tmp.verts[:] + tmp.edges[:] + tmp.faces[:], plane_co=P0, plane_no=n, clear_inner=True)
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces[:])
    ms = c_glossy(pfx + ' Helmet shell', shell, rough=0.2, coat=0.8)
    o = f2_obj(pfx + ' Bike helmet', tmp, [ms], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.045; sm.offset = 1.0
    Ro = R + 0.045 + 0.003
    vb = bmesh.new()
    for k in range(vents):
        ac = (k - (vents - 1)*0.5)*0.30
        d0 = Vector((0.10, math.sin(ac), math.cos(ac))).normalized()
        Tf = Vector((1, 0, 0)) - d0*d0.x; Tf.normalize()
        Ts = d0.cross(Tf).normalized()
        Lk = 0.20 - 0.03*abs(k - (vents - 1)*0.5)

        def place(u, v, d0=d0, Tf=Tf, Ts=Ts):
            return Cc + (d0 + Tf*(u/Ro) + Ts*(v/Ro)).normalized()*Ro
        ga_decal(vb, c_poly('rrect', w=Lk, h=0.028, r=0.026), place, rings=2, out=lambda p: p - Cc)
    f2_obj(pfx + ' Helmet vents', vb, [f2_mat(pfx + ' Helmet vent', vent, rough=0.6)], H, coll)
    dist = (P0 - Cc).dot(n)
    Cr = Cc + n*dist
    rr = math.sqrt(max(1e-6, R*R - dist*dist))
    e1 = (Vector((1, 0, 0)) - n*n.x).normalized(); e2 = n.cross(e1).normalized()

    def rim_pt(th, extra=0.0):
        return Cr + (e1*math.cos(th) + e2*math.sin(th))*(rr + extra)
    rb = bmesh.new()
    add_torus(rb, c_frame_m4(Cr + n*0.004, n), rr + 0.03, 0.024, 72, 10)
    pb = bmesh.new(); rows = []
    for i in range(5):
        v = i/4.0
        row = []
        for j in range(19):
            th = (-1 + 2*j/18)*0.85
            base = rim_pt(th, 0.04)
            outw = (base - Cr); outw.z = 0.0; outw.normalize()
            row.append(base + outw*(0.17*v) + Vector((0, 0, 0.02*v - 0.02*v*v)))
        rows.append(row)
    w_grid(pb, rows)
    sb = bmesh.new()
    for sgn in (1, -1):
        top = rim_pt(sgn*math.pi*0.5, 0.01)
        pts = [top, top + Vector((0.05, -sgn*0.02, -0.20)), Vector((0.28, sgn*0.20, -0.44)), Vector((0.34, 0.0, -0.50))]
        path = catmull_open(pts, 6)
        w_ribbon(sb, path, [0.045]*len(path), 0.014, Vector((0.3, 0, 1.0)))
    bmesh.ops.create_cube(sb, size=1.0, matrix=Matrix.Translation(Vector((0.34, 0.0, -0.50))) @ Matrix.Diagonal((0.03, 0.07, 0.05, 1.0)))
    for b_ in (rb, pb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mp = c_glossy(pfx + ' Helmet peak', peak, rough=0.3, coat=0.6)
    f2_obj(pfx + ' Helmet rim', rb, [mp], H, coll)
    op = f2_obj(pfx + ' Helmet peak', pb, [mp], H, coll)
    spk = op.modifiers.new('solid', 'SOLIDIFY'); spk.thickness = 0.024
    f2_obj(pfx + ' Chin strap', sb, [f2_mat(pfx + ' Chin strap', strap, rough=0.6)], H, coll)
    ctx['helmet'] = (Cc, Ro, n)


def acc_bike_goggles(ctx, lens='#FF8A1F', frame='#1C1A20', strap='#FF8A1F', el=0.62, span=0.62, hgt=0.075):
    """Gale: orange trail goggles pushed up onto the helmet's front: one wide opaque lens in a black
    frame, the strap round the helmet."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    Cc, Ro, n = ctx.get('helmet') or (Vector((-0.04, 0.0, 0.06)), 0.578, Vector((0, 0, 1)))
    Rg = Ro + 0.035
    d0 = Vector((math.cos(el), 0.0, math.sin(el)))
    Tf = Vector((0, 1, 0)); Ts = d0.cross(Tf).normalized()

    def place(u, v, extra=0.0):
        return Cc + (d0 + Tf*(u/Rg) + Ts*(v/Rg)).normalized()*(Rg + extra)
    poly = []
    for k in range(48):
        t = TAU*k/48
        c, s = math.cos(t), math.sin(t)
        poly.append((span*0.5*math.copysign(abs(c)**0.45, c), hgt*math.copysign(abs(s)**0.6, s) - 0.012*abs(c)**3))
    lb = bmesh.new(); ga_decal(lb, poly, lambda u, v: place(u, v, 0.012))
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    ol = f2_obj(pfx + ' Goggle lens', lb, [c_glossy(pfx + ' Goggle lens', lens, rough=0.05, metal=0.3, coat=1.0)], H, coll)
    w_solid(ol, 0.014)
    fb = bmesh.new()
    f2_sweep(fb, [place(u, v, 0.016) for u, v in poly], [0.019]*len(poly), ring=10, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' Goggle frame', fb, [c_glossy(pfx + ' Goggle frame', frame, rough=0.35, coat=0.5)], H, coll)
    sb = bmesh.new(); pts = []
    for k in range(49):
        a = math.pi*0.42 + (TAU - 2*math.pi*0.42)*k/48
        d = Vector((math.cos(el)*math.cos(a), math.sin(a), math.sin(el)*1.0 + 0.0)).normalized()
        pts.append(Cc + d*(Ro + 0.012))
    w_ribbon(sb, pts, [0.05]*len(pts), 0.012, Vector((0, 0, 1)))
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Goggle strap', sb, [f2_mat(pfx + ' Goggle strap', strap, rough=0.6, sheen=0.3)], H, coll)


def acc_jersey(ctx, base='#FF8A1F', panel='#2A2630', stripe='#FBFAF6', hem_z=0.56, top_z=1.40, pad=0.11, sleeve_r=0.14):
    """Gale: an orange trail jersey with dark side panels and a white chest band, long sleeves with
    dark cuffs, and padded elbow guards."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def mat_fn(i, j, z, ph):
        a = abs(math.atan2(math.sin(ph), math.cos(ph)))
        if 1.20 < a < 1.95: return 1
        if 1.13 < z < 1.21 and a < 1.20: return 2
        return 0
    mo = f2_mat(pfx + ' Jersey', base, rough=0.45, sheen=0.4, coat=0.2)
    mk = f2_mat(pfx + ' Jersey panel', panel, rough=0.55, sheen=0.4)
    mw = f2_mat(pfx + ' Jersey band', stripe, rough=0.5, sheen=0.4)
    o, radii, spt = ga_shell(ctx, 'Jersey', [mo, mk, mw], hem_z, top_z, pad=pad, flare=0.03, rows=56, cols=144, mat_fn=mat_fn)
    ends = ga_sleeves(ctx, 'Jersey sleeves', [mo, mk], r=sleeve_r, taper=0.12, cut=1, ring=24, cuff=(0.032, 1))
    nb = bmesh.new()
    f2_sweep(nb, [spt(top_z - 0.01, TAU*k/96, 0.012, lift) for k in range(96)], [0.026]*96, ring=10, closed=True, caps=False)
    eb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        m = len(path)//2
        p = path[m]; dv = (path[m + 1] - path[m - 1]).normalized()
        out = Vector((p.x - C0.x, p.y - C0.y, 0.0)); out = (out - dv*out.dot(dv)).normalized()
        f2_superell(eb, p + out*(sleeve_r*0.9), out, dv, out.cross(dv).normalized(), (0.05, 0.11, 0.10), e=(0.55, 0.6, 0.6), seg=24, rings=14)
    for b_ in (nb, eb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Jersey collar', nb, [mk], root, coll)
    f2_obj(pfx + ' Elbow guards', eb, [f2_mat(pfx + ' Elbow guard', panel, rough=0.35, sheen=0.3, coat=0.4)], root, coll)


def acc_gloves(ctx, color='#2A2630', cuff='#FF8A1F'):
    """Gale: padded riding gloves over the hooves, with orange cuffs."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    ga_hide(ctx, 'Hand L', 'Hand R')
    gb = bmesh.new(); cb = bmesh.new()
    for side in ('L', 'R'):
        hc, hd, Y, Z = ga_hand(ctx, side)
        f2_superell(gb, hc + hd*0.02, hd, Y, Z, (0.10, 0.088, 0.082), e=(0.8, 0.8, 0.8), seg=24, rings=16)
        e1 = hd.orthogonal().normalized(); e2 = hd.cross(e1)
        pts = [hc - hd*0.075 + (e1*math.cos(TAU*k/28) + e2*math.sin(TAU*k/28))*0.088 for k in range(28)]
        f2_sweep(cb, pts, [0.024]*28, ring=10, closed=True, caps=False)
    for b_ in (gb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Gloves', gb, [f2_mat(pfx + ' Glove', color, rough=0.55, sheen=0.4)], root, coll)
    f2_obj(pfx + ' Glove cuffs', cb, [f2_mat(pfx + ' Glove cuff', cuff, rough=0.5, sheen=0.4)], root, coll)


def acc_mtb(ctx, frame='#E0283C', black='#1C1A20', fork='#E8B83A', rim='#2A2630', tyre='#2A2628', spoke='#C9D2DC',
            x0=-0.70, y0=0.45, Rw=0.40, wb=1.14, seed=71):
    """Gale: his red mountain bike, standing behind him in profile with its front wheel out to his
    left: knobbly tyres, spoked wheels, a gold suspension fork, a sloping top tube, flat bars with
    grips, a saddle, pedals and a chainring."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    tr = 0.055
    zA = Rw + tr

    def P(y, z, x=0.0):
        return Vector((x0 + x, y0 + y, z))
    RA, FA = P(-wb*0.5, zA), P(wb*0.5, zA)
    BB = P(-0.10, 0.36)
    ST = P(-0.28, zA + 0.56)
    TT = P(-0.25, zA + 0.50)
    HT, HB = P(0.38, zA + 0.66), P(0.44, zA + 0.48)
    fb = bmesh.new(); kb = bmesh.new(); gb = bmesh.new(); tb = bmesh.new(); rb = bmesh.new(); sb = bmesh.new()
    for a, b, r in ((TT, HT, 0.034), (BB, HB, 0.040), (BB, ST, 0.034), (HB, HT, 0.042)):
        f2_sweep(fb, [a.lerp(b, k/8) for k in range(9)], [r]*9, ring=16, closed=False, caps=True)
    for sx in (-1, 1):
        for a, b, r in ((BB, RA, 0.020), (TT, RA, 0.018)):
            a2 = a + Vector((sx*0.045, 0, 0)); b2 = b + Vector((sx*0.05, 0, 0))
            f2_sweep(fb, [a2.lerp(b2, k/8) for k in range(9)], [r]*9, ring=12, closed=False, caps=True)
        f2_sweep(gb, [HB + Vector((sx*0.06, 0.0, 0.0)), FA.lerp(HB, 0.45) + Vector((sx*0.06, 0, 0))], [0.026, 0.026], ring=14, closed=False, caps=True)
        f2_sweep(kb, [FA.lerp(HB, 0.47) + Vector((sx*0.06, 0, 0)), FA + Vector((sx*0.06, 0, 0))], [0.031, 0.026], ring=14, closed=False, caps=True)
    bmesh.ops.create_cube(kb, size=1.0, matrix=Matrix.Translation(HB + Vector((0, 0.01, -0.01))) @ Matrix.Diagonal((0.17, 0.06, 0.045, 1.0)))
    f2_sweep(gb, [TT.lerp(BB, 0.25) + Vector((0, 0.02, 0)), TT.lerp(HT, 0.32) - Vector((0, 0, 0.03))], [0.028, 0.028], ring=14, closed=False, caps=True)
    stem = HT + Vector((0, 0.05, 0.07))
    f2_sweep(kb, [HT, stem], [0.025, 0.025], ring=12, closed=False, caps=True)
    f2_sweep(kb, [stem + Vector((-0.34, 0, 0.02)), stem + Vector((0.34, 0, 0.02))], [0.016, 0.016], ring=12, closed=False, caps=True)
    for sx in (-1, 1):
        f2_sweep(tb, [stem + Vector((sx*0.24, 0, 0.02)), stem + Vector((sx*0.35, 0, 0.02))], [0.024, 0.024], ring=12, closed=False, caps=True)
    seat = ST + Vector((0.0, -0.03, 0.13))
    f2_sweep(kb, [ST, seat], [0.017, 0.017], ring=12, closed=False, caps=True)
    f2_superell(tb, seat + Vector((0, 0.03, 0.03)), Vector((0, 1, 0)), Vector((1, 0, 0)), Vector((0, 0, 1)), (0.15, 0.06, 0.03), e=(0.6, 0.7, 0.7), seg=24, rings=12)
    add_torus(kb, c_frame_m4(BB + Vector((0.05, 0, 0)), Vector((1, 0, 0))), 0.10, 0.012, 40, 8)
    for sx, ang in ((1, 0.5), (-1, 0.5 + math.pi)):
        cr = BB + Vector((sx*0.07, 0.17*math.cos(ang), 0.17*math.sin(ang)))
        f2_sweep(kb, [BB + Vector((sx*0.07, 0, 0)), cr], [0.016, 0.016], ring=10, closed=False, caps=True)
        bmesh.ops.create_cube(kb, size=1.0, matrix=Matrix.Translation(cr + Vector((sx*0.05, 0, 0))) @ Matrix.Diagonal((0.10, 0.08, 0.025, 1.0)))
    rnd = random.Random(seed)
    for A_ in (RA, FA):
        M4 = c_frame_m4(A_, Vector((1, 0, 0)))
        add_torus(sb, M4, Rw, tr, 64, 12)
        add_torus(rb, M4, Rw - tr*0.9, 0.022, 64, 8)
        for k in range(44):
            a = TAU*k/44
            dvec = Vector((0.0, math.cos(a), math.sin(a)))
            for sx in (-1, 1) if k % 2 == 0 else (0,):
                c = A_ + dvec*(Rw + tr*0.92) + Vector((sx*tr*0.55, 0, 0))
                bmesh.ops.create_cube(sb, size=1.0, matrix=Matrix.Translation(c) @ c_frame_m4(Vector(), dvec, Vector((1, 0, 0))).to_3x3().to_4x4() @ Matrix.Diagonal((0.03, 0.035, 0.025, 1.0)))
        c_lathe(rb, [(-0.05, 0.0), (-0.05, 0.03), (0.05, 0.03), (0.05, 0.0)], 20, c_frame_m4(A_, Vector((1, 0, 0))))
        for k in range(16):
            a = TAU*k/16
            sx = 0.035 if k % 2 else -0.035
            f2_sweep(rb, [A_ + Vector((sx, 0, 0)), A_ + Vector((0.0, math.cos(a)*(Rw - tr - 0.01), math.sin(a)*(Rw - tr - 0.01)))], [0.004, 0.004], ring=5, closed=False, caps=True)
        c_lathe(gb, [(0.06, 0.0), (0.06, 0.09), (0.066, 0.09), (0.066, 0.0)], 32, c_frame_m4(A_, Vector((1, 0, 0))))
    for b_ in (fb, kb, gb, tb, rb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Bike frame', fb, [c_glossy(pfx + ' Bike frame', frame, rough=0.16, coat=0.9)], root, coll)
    f2_obj(pfx + ' Bike parts', kb, [c_glossy(pfx + ' Bike black', black, rough=0.3, metal=0.4, coat=0.4)], root, coll)
    f2_obj(pfx + ' Bike gold', gb, [c_glossy(pfx + ' Bike gold', fork, rough=0.18, metal=1.0, coat=0.5)], root, coll)
    f2_obj(pfx + ' Bike grips', tb, [f2_mat(pfx + ' Bike grip', black, rough=0.7)], root, coll)
    f2_obj(pfx + ' Bike wheels', rb, [c_glossy(pfx + ' Bike rim', rim, rough=0.3, metal=0.6, coat=0.3)], root, coll)
    f2_obj(pfx + ' Bike tyres', sb, [f2_mat(pfx + ' Bike tyre', tyre, rough=0.8, sheen=0.2)], root, coll)


# ---- batch 3: numbers 41 to 50

ARM_SURF_L = [(0.02, 0.40, 1.24), (0.12, 0.74, 1.22), (0.26, 0.98, 1.16)]
ARM_SURF_R = [(0.02, -0.40, 1.22), (-0.14, -0.66, 1.08), (-0.28, -0.80, 0.94)]
ARM_BOARD_R = [(0.02, -0.40, 1.22), (0.08, -0.62, 1.04), (0.12, -0.66, 0.88)]
ARM_GRACE_L = [(0.02, 0.40, 1.24), (0.10, 0.74, 1.34), (0.20, 0.98, 1.48)]
ARM_GRACE_R = [(0.02, -0.40, 1.24), (0.08, -0.74, 1.12), (0.16, -0.98, 1.02)]
ARM_SMASH_R = [(0.02, -0.40, 1.24), (0.06, -0.68, 1.44), (0.04, -0.78, 1.74)]
ARM_TOSS_L = [(0.02, 0.40, 1.24), (0.20, 0.66, 1.26), (0.38, 0.72, 1.46)]
ARM_REACH_R = [(0.02, -0.40, 1.22), (0.18, -0.70, 1.04), (0.36, -0.86, 0.94)]
ARM_HIP_L = [(0.02, 0.40, 1.22), (-0.06, 0.72, 1.04), (0.08, 0.56, 0.88)]
ARM_CUE_R = [(0.02, -0.40, 1.22), (0.12, -0.64, 1.04), (0.22, -0.70, 1.10)]
ARM_BATON_R = [(0.02, -0.40, 1.24), (0.10, -0.70, 1.40), (0.20, -0.82, 1.66)]
ARM_BALL_L = [(0.02, 0.40, 1.22), (0.24, 0.62, 1.12), (0.42, 0.60, 1.28)]
ARM_BIKE_L = [(0.02, 0.40, 1.22), (-0.10, 0.66, 1.16), (-0.30, 0.84, 1.16)]


def ga_gale_wool(k, c, rnd):
    """Gale's grey-and-cream fleece: cream curls with soft grey patches (a palette by position)."""
    v = math.sin(c.x*4.1 + 1.3)*math.sin(c.y*3.7 + 0.4) + 0.6*math.sin(c.z*3.3 + 2.0)
    pal = ('#8E8A84', '#77736E', '#A09C96') if v > 0.55 else ('#E8E6E0', '#F6F4EE', '#DCD8D0')
    return pal[rnd.randrange(3)]


CAST['Mare'] = ga_cast('Mare', 221, iris='#2A160E', arm_l=ARM_SURF_L, arm_r=ARM_SURF_R, body=dict(lift=0.10),
                       skin=dict(hoof='#2E1C14', blush='#E8707A', blush_k=0.5),
                       face=dict(m_w=0.25, m_h=0.22, teeth_n=6, tongue='in'),
                       eyes=dict(rim='#1A0E0A'),
                       keep=ga_closed_keep(0.50, 1.40),
                       acc=[('acc_curl_plume', dict(name='Curls', r=0.12, seed=113,
                                palette=['#F6CF5A', '#FFE08A', '#E8B83A', '#FFD86A', '#D9A030'], plumes=ga_mirror_plumes([
                                ((0.35, 0.0, 0.92), [(0.06, 0.0, 0.16), (-0.06, 0.0, 0.30), (-0.24, 0.0, 0.34)], 1.5),
                                ((0.15, 0.30, 0.92), [(0.0, 0.12, 0.14), (-0.14, 0.24, 0.18), (-0.30, 0.30, 0.10)], 1.3),
                                ((-0.15, 0.55, 0.55), [(-0.08, 0.14, -0.10), (-0.14, 0.22, -0.34), (-0.10, 0.24, -0.58), (-0.02, 0.20, -0.78)], 1.25),
                                ((-0.50, 0.15, 0.70), [(-0.16, 0.05, -0.05), (-0.24, 0.08, -0.30), (-0.24, 0.10, -0.56)], 1.3),
                                ((-0.55, 0.0, 0.75), [(-0.18, 0.0, 0.0), (-0.28, 0.0, -0.26), (-0.30, 0.0, -0.52)], 1.3)]))),
                            ('acc_hibiscus', dict(d=(0.22, -0.62, 0.50), lift=0.16, size=0.21, color='#FF3F6E')), ('acc_rash_vest', dict()),
                            ('acc_shorts', dict(color='#1FB5A8', z0=0.36, top=0.12)),
                            ('acc_surfboard', dict()), ('acc_wave_curl', dict())])

CAST['Toru'] = ga_cast('Toru', 222, iris='#3A2418', arm_l=ARM_WAVE, arm_r=ARM_BOARD_R, dark_wool=True,
                       face=dict(m_w=0.27, m_h=0.24, teeth_n=7, tongue='in', m_tilt=0.03),
                       eyes=dict(rim='#1A1014'),
                       keep=ga_closed_keep(0.52, 0.82),
                       acc=[('acc_curl_plume', dict(name='Fringe', r=0.10, seed=127,
                                palette=['#3FD7C8', '#6FE8DC', '#2AB8AC', '#8FF0E6'], plumes=[
                                ((0.50, 0.05, 0.86), [(0.12, -0.04, 0.06), (0.22, -0.14, 0.02), (0.26, -0.26, -0.06), (0.22, -0.36, -0.10)], 1.4),
                                ((0.42, 0.30, 0.86), [(0.10, 0.06, 0.06), (0.16, 0.12, -0.02)], 1.15),
                                ((0.30, -0.10, 0.95), [(0.04, -0.08, 0.10), (-0.04, -0.16, 0.12)], 1.0)])),
                            ('acc_goatee', dict(W=0.13, L=0.30, x0=0.56, z0=-0.45, n=56, burns=0)), ('acc_hoop', dict(side='L')),
                            ('acc_board_shorts', dict()),
                            ('acc_surfboard', dict(at=(-0.04, -0.86, 0.98), along=(0.0, -0.10, 1.0), up=(1.0, 0.0, 0.0), base='#7A2FD0',
                                                   accent='#FFFFFF', pattern='bands', L=1.86, W=0.50))])

CAST['Slush'] = ga_cast('Slush', 223, iris='#4A2A1A', arm_l=ARM_OUT, arm_r=w_mirror(ARM_OUT), body=dict(lift=0.32),
                        face=dict(m_w=0.25, m_h=0.22, teeth_n=6, tongue='in', m_tilt=0.03),
                        eyes=dict(closed=('L',)), crown=False, backwool=False,
                        keep=ga_closed_keep(0.44, 1.40),
                        acc=[('ga_under_hat', dict(c_hi=0.62, c_lo=-0.28, front=0.22, seed=131)),
                             ('acc_curl_plume', dict(name='Fringe', r=0.10, seed=137,
                                 palette=['#C8642E', '#E07A3A', '#B4561F', '#D8703A'], plumes=[
                                 ((0.62, 0.18, 0.52), [(0.10, -0.02, -0.04), (0.14, -0.08, -0.12)], 1.0),
                                 ((0.64, -0.10, 0.54), [(0.10, -0.04, -0.06), (0.12, -0.12, -0.12)], 0.95),
                                 ((0.50, 0.40, 0.50), [(0.08, 0.06, -0.08)], 0.9)])),
                             ('acc_trapper_hat', dict()), ('acc_snow_jacket', dict()), ('acc_cargo_pants', dict()),
                             ('acc_snow_boots', dict()), ('acc_stripe_board', dict()), ('acc_rail', dict())])

CAST['Solstice'] = ga_cast('Solstice', 224, iris='#2F6BD8', arm_l=ARM_GRACE_L, arm_r=ARM_GRACE_R, dark_wool=True, body=dict(lift=0.09),
                           face=dict(m_w=0.22, m_h=0.18, teeth_n=6, tongue='in'),
                           eyes=dict(lid=0.12, lid_tilt=-0.08, rim='#141030', glow=0.6),
                           keep=ga_closed_keep(0.42, 1.40),
                           acc=[('acc_bun', dict()), ('acc_snowflake_pin', dict()),
                                ('acc_curl_plume', dict(name='Locks', r=0.09, seed=139, palette=ga_pal('#2A2560', True), plumes=ga_mirror_plumes([
                                    ((0.25, 0.50, 0.45), [(0.04, 0.10, -0.15), (0.02, 0.14, -0.34)], 0.85)]))),
                                ('acc_skate_dress', dict()), ('acc_skates', dict()), ('acc_ice_trail', dict())])

CAST['Topspin'] = ga_cast('Topspin', 225, iris='#5A3418', arm_l=ARM_TOSS_L, arm_r=ARM_SMASH_R,
                          face=dict(m_w=0.27, m_h=0.24, teeth_n=7, tongue='in'),
                          eyes=dict(closed=('L', 'R')),
                          keep=ga_vkeep(0.50, 1.40, 1.24, 0.20),
                          acc=[('acc_ram_horns', dict(color='#8A5A34', dark='#5A3418', metal=0.0, rough=0.5, ridges=24)),
                               ('acc_curl_plume', dict(name='Tuft', r=0.10, seed=149,
                                   palette=['#E8862A', '#F29A3A', '#D8701E', '#F6B060'], plumes=[
                                   ((0.38, 0.0, 0.92), [(0.06, 0.0, 0.14), (0.00, 0.0, 0.26), (-0.12, 0.0, 0.30)], 1.25),
                                   ((0.30, 0.16, 0.92), [(0.04, 0.04, 0.12), (-0.04, 0.08, 0.20)], 1.0),
                                   ((0.30, -0.16, 0.92), [(0.04, -0.04, 0.12), (-0.04, -0.08, 0.20)], 1.0)])),
                               ('acc_sun_visor', dict()),
                               ('acc_polo', dict(base='#1E2A5A', trim='#F4F1EC', hem_z=0.66)),
                               ('acc_shorts', dict(color='#F4F1EC', name='Tennis shorts', z0=0.40, top=0.10)),
                               ('acc_leg_warmers', dict(colors=('#1E2A5A', '#F4F1EC'), period=0.05, z0=0.14, z1=0.36, r0=0.10, r1=0.095)),
                               ('acc_racket2', dict(hand='R', frame='#2F6BFF')),
                               ('acc_ball_at', dict(near_racket=(0.2, 0.6, 0.12)))])

CAST['Clementine'] = ga_cast('Clementine', 226, iris='#A0521E', arm_l=ARM_BACK_L, arm_r=ARM_REACH_R,
                             face=dict(m_w=0.16, m_h=0.07, teeth_n=6, tongue=None, m_tilt=-0.02),
                             eyes=dict(lid=0.30, lid_tilt=0.34),
                             crown_pal=['#FFE2C6', '#FFF1E2', '#F8CFA8', '#FFD8B8'],
                             keep=ga_vkeep(0.46, 1.40, 1.24, 0.20),
                             acc=[('acc_brows', dict(color='#D86A2A', gz=0.31, tilt=0.50, L=0.20, r=0.036, off=0.16)),
                                  ('acc_curl_plume', dict(name='Curls', r=0.11, seed=151,
                                      palette=['#FFE2C6', '#FFF1E2', '#F8C8A0', '#FFD0A8', '#F6B888'], plumes=ga_mirror_plumes([
                                      ((0.35, 0.0, 0.92), [(0.06, 0.0, 0.14), (0.0, 0.0, 0.26), (-0.14, 0.0, 0.30)], 1.35),
                                      ((0.20, 0.32, 0.88), [(0.02, 0.10, 0.12), (-0.08, 0.18, 0.16)], 1.1),
                                      ((0.45, 0.25, 0.70), [(0.08, 0.06, -0.04), (0.10, 0.10, -0.14)], 0.9)]))),
                                  ('acc_braid', dict()), ('acc_freckles', dict(gz=-0.07)),
                                  ('acc_polo', dict(base='#FBFAF6', trim='#FF8A2A')),
                                  ('acc_pleated_skirt', dict(color='#FF8A2A', band='#FFFFFF')),
                                  ('acc_wristbands', dict()),
                                  ('acc_leg_warmers', dict(colors=('#FBFAF6', '#FBFAF6'), period=0.06, z0=0.14, z1=0.30, r0=0.10, r1=0.095)),
                                  ('acc_racket2', dict(hand='R', frame='#5FD3A8', across=(0.4, 1.0, 0.0))),
                                  ('acc_ball_at', dict(near_racket=(0.1, -0.2, 0.14))),
                                  ('acc_clay_dust', dict())])

CAST['Mint'] = ga_cast('Mint', 227, iris='#E0A030', arm_l=ARM_HIP_L, arm_r=ARM_CUE_R,
                       skin=dict(DARK_SKIN, limb='#2E2A2E'),
                       face=dict(m_w=0.20, m_h=0.10, teeth_n=6, tongue=None, m_tilt=0.045),
                       eyes=dict(lid=0.28, lid_tilt=0.26, rim='#0E0A0C', glow=0.4),
                       keep=ga_closed_keep(0.50, 1.40),
                       acc=[('acc_curl_plume', dict(name='Pompadour', r=0.115, seed=157,
                                palette=['#CFF5DD', '#E6FCEE', '#B6EACB', '#A6E2BE'], plumes=ga_mirror_plumes([
                                ((0.45, 0.0, 0.90), [(0.10, 0.0, 0.18), (0.04, 0.0, 0.34), (-0.12, 0.0, 0.42), (-0.30, 0.0, 0.36)], 1.5),
                                ((0.30, 0.28, 0.90), [(0.04, 0.06, 0.16), (-0.08, 0.14, 0.28), (-0.24, 0.18, 0.28)], 1.2),
                                ((-0.30, 0.30, 0.85), [(-0.12, 0.10, 0.10), (-0.26, 0.14, 0.12)], 1.0)]))),
                            ('acc_brows', dict(color='#BFEFD2', gz=0.32, tilt=0.30, L=0.22, r=0.04, wool=True, puff=1.0)),
                            ('acc_shirt', dict()),
                            ('acc_vest', dict(c1='#2E8A4A', c2='#2E8A4A', trim='#E2B43C', n=13, hem_z=0.60, top_z=1.36, v_top=0.46, v_z=1.04,
                                              pad=0.14, buttons=4)),
                            ('acc_bow_tie', dict(colors=('#1C1A20', '#2A2630'), z=1.15, size=0.11, fwd=0.05)),
                            ('acc_shorts', dict(color='#2A2630', name='Trousers', z0=0.17, r0=0.135, r1=0.15, top=0.12)),
                            ('acc_cue', dict(hand='R')),
                            ('acc_pool_balls', dict())])

CAST['Rose'] = ga_cast('Rose', 228, iris='#6A1A34', arm_l=ARM_BALL_L, arm_r=ARM_BATON_R,
                       face=dict(m_w=0.24, m_h=0.20, teeth_n=6, tongue='in', m_tilt=0.03),
                       eyes=dict(closed=('R',), lid=0.10),
                       crown_pal=['#C8163E', '#D9234F', '#B8123A', '#E0285A'],
                       keep=ga_tailcoat_keep(),
                       acc=[('acc_curl_plume', dict(name='Curls', r=0.11, seed=163, palette=['#D9234F', '#E8365E', '#C21A44', '#F0506E'],
                                plumes=ga_mirror_plumes([
                                ((0.05, 0.55, 0.50), [(-0.06, 0.12, -0.14), (-0.10, 0.18, -0.36), (-0.08, 0.20, -0.58)], 1.15),
                                ((-0.40, 0.40, 0.55), [(-0.12, 0.10, -0.12), (-0.18, 0.14, -0.36), (-0.18, 0.14, -0.58)], 1.15)]))),
                            ('acc_rose_curls', dict()),
                            ('acc_tailcoat', dict()),
                            ('acc_bow_tie', dict(colors=('#9E1252', '#9E1252'), z=1.15, size=0.10, fwd=0.08)),
                            ('acc_cue', dict(hand='R', grip=0.5, axis=(0.25, -0.55, 0.80), L=1.55)),
                            ('acc_pool_balls', dict(balls=(((0.60, 0.40), '#8A3FD8'), ((0.78, -0.05), '#FF8A1F'), ((0.55, -0.50), '#2EC4B6')),
                                                    hand='L'))])

CAST['Skippa'] = ga_cast('Skippa', 229, iris='#2A160E', arm_l=ARM_OUT, arm_r=w_mirror(ARM_OUT), body=dict(lift=0.30),
                         skin=dict(hoof='#2A1A12', blush='#E8707A', blush_k=0.5),
                         face=dict(m_w=0.26, m_h=0.24, teeth_n=6, tongue='in'),
                         eyes=dict(rim='#140A08'),
                         crown=False, backwool=False,
                         coat=dict(hem_z=0.56, top_z=1.42, open_bot=0.0, open_top=0.0, margin=0.0),
                         acc=[('ga_under_hat', dict(tilt=(-0.22, 0.0, 1.0), c_hi=0.64, c_lo=-0.25, front=0.25, seed=167)),
                              ('acc_curl_plume', dict(name='Curls', r=0.10, seed=173, palette=['#C08040', '#D89A58', '#A86A30', '#E0A868'],
                                  plumes=ga_mirror_plumes([
                                  ((0.52, 0.30, 0.55), [(0.08, 0.04, -0.06), (0.10, 0.10, -0.14)], 0.95),
                                  ((0.20, 0.56, 0.45), [(0.02, 0.10, -0.10), (-0.02, 0.14, -0.22)], 1.0)]))),
                              ('acc_bucket_hat', dict()), ('acc_neck_phones', dict()),
                              ('acc_hoodie', dict(color='#3F8FE8', rib='#2F70C8', cord='#F4F1EC', lining='#B6E03C', tip='#F4F1EC', stripes=())),
                              ('acc_shorts', dict(color='#8A3FD8', name='Pants', z0=0.16, r0=0.15, r1=0.17, top=0.10)),
                              ('acc_knee_pads', dict(color='#6A2AB8', z=0.38)),
                              ('acc_star_board', dict())])

CAST['Gale'] = ga_cast('Gale', 230, iris='#4A2A1A', arm_l=ARM_BIKE_L, arm_r=w_mirror(ARM_FIST),
                       face=dict(m_w=0.26, m_h=0.22, teeth_n=7, tongue='in'),
                       crown=False, backwool=False,
                       keep=ga_closed_keep(0.50, 1.40),
                       acc=[('ga_under_hat', dict(tilt=(-0.40, 0.0, 1.0), c_hi=0.12, c_lo=-0.40, front=0.20, seed=179)),
                            ('acc_bike_helmet', dict()), ('acc_bike_goggles', dict()),
                            ('acc_jersey', dict()), ('acc_shorts', dict(color='#3A3E48', name='Bike shorts', z0=0.38, top=0.12)),
                            ('acc_knee_pads', dict(color='#2A2630', strap='#FF8A1F', z=0.32)),
                            ('acc_gloves', dict()), ('acc_mtb', dict())])
CAST['Gale']['wool'] = ga_gale_wool
# Rose: cream fleece on the body so her crimson rose curls and magenta coat stand out (as in her art)
CAST['Rose']['wool'] = ga_pal('#FCEBDA')

# props that only work in a still stay out of the game models
GAME_DROP.update({'Mare': (' Surfboard', ' Wave', ' Foam', ' Spray'), 'Toru': (' Surfboard',),
                  'Slush': (' Snowboard', ' Board stripes', ' Board bindings', ' Rail', ' Sparks'),
                  'Solstice': (' Ice trail', ' Ice crystals', ' Ice rink', ' Ice sparkles', ' Sparkles'),
                  'Clementine': (' Clay dust',), 'Mint': (' Pool balls',), 'Rose': (' Pool balls',),
                  'Skippa': (' Skateboard', ' Deck stars', ' Trucks', ' Wheels'),
                  'Gale': (' Bike frame', ' Bike parts', ' Bike gold', ' Bike grips', ' Bike wheels', ' Bike tyres')})
GLB_SPLIT.update({'Mare': (' Rash vest',), 'Topspin': (' Horns',), 'Gale': (' Jersey',)})
GLB_KEEP = tuple(sorted(set(GLB_KEEP + (' Snowflakes', ' Shorts leaves', ' Helmet vents', ' Freckles', ' Cue inlays'))))

# the lifted pilots (on a board, a rail or skates) need the cameras a little higher
GA_ZC.update({'Mare': 1.50, 'Slush': 1.62, 'Solstice': 1.50, 'Skippa': 1.60})
GA_PZ.update({'Mare': 1.72, 'Slush': 1.94, 'Solstice': 1.71, 'Skippa': 1.92})
