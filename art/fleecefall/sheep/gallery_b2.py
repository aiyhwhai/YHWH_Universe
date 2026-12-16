# ---- batch 2: numbers 31 to 40

ga_add(2, [('Blaze', 'blaze', '#E8742A', '#F3CFA8', '#6B3A1E'),
           ('Rally', 'rally', '#FFF1DD', '#3A2A2E', '#E0283C'),
           ('Wallsheep', 'wallsheep', '#D9D6E6', '#3A2A33', '#D9B44A'),
           ('Lyra', 'lyra', '#BDEFD0', '#F7D9BC', '#FF8A70'),
           ('Cinder', 'cinder', '#E8352A', '#2E2226', '#4A3A3A'),
           ('Rimewing', 'rimewing', '#F2F6FF', '#7DA8F0', '#C8D0E0'),
           ('Weaver', 'weaver', '#3A1F45', '#2A1830', '#1E1424'),
           ('Kumo', 'kumo', '#FFF1DD', '#F7D9BC', '#E5302A'),
           ('Flint', 'flint', '#9A938A', '#B8AFA6', '#8C7660'),
           ('Pip', 'pip', '#FFF1DD', '#26222A', '#E5302A')])


def ga_faces_of(verts, mi):
    """Give every face touching these new verts one material index."""
    for v in verts:
        for f in v.link_faces:
            f.material_index = mi


def ga_round_poly(pts, it=2):
    """Round a polygon's corners (Chaikin) so cut shapes keep soft edges."""
    return [(v[0], v[1]) for v in c_chaikin([Vector((x, y, 0.0)) for x, y in pts], it)]


def ga_crystal(bm, base, D, L, r, seg=6, hint=Vector((0.3, 0.7, 0.2))):
    """A six-sided crystal with a blunt, rounded tip (the style guide's no-spikes rule)."""
    c_lathe(bm, [(0.0, 0.0), (0.0, r*0.80), (L*0.68, r), (L*0.90, r*0.52), (L*0.975, r*0.20), (L, 0.0)], seg, c_frame_m4(base, D, hint))


def ga_scallop(bm, P, Nn, R, up=Vector((0, 0, 1)), ribs=9):
    """A scallop shell lying on a surface: a ribbed fan with two little ears at its hinge."""
    U, V = c_basis(Nn, up)
    rows = []
    for i in range(9):
        r = R*max(0.05, i/8)
        row = []
        for j in range(25):
            th = -1.10 + 2.2*j/24
            z = 0.32*R*math.sqrt(max(0.0, 1.0 - (r/R)**2))*0.7 + 0.10*R*(r/R)*max(0.0, math.cos(ribs*th))
            row.append(P + Nn*z + V*(r*math.cos(th) - R*0.42) + U*(r*math.sin(th)))
        rows.append(row)
    w_grid(bm, rows)
    for s in (1, -1):
        c_prism(bm, ga_round_poly([(0.0, 0.0), (s*R*0.32, -R*0.02), (s*R*0.30, -R*0.20), (0.0, -R*0.16)], 1), R*0.08,
                P + Nn*(R*0.04) - V*(R*0.40), U, V, Nn)


# ---- Blaze

def acc_swept_horns(ctx, base_dir=(0.18, 0.40, 0.86), L=0.46, R0=0.078, rise=0.32, back=(-1.0, 0.30, 0.22), drop=0.10,
                    color='#6B3A1E', tip='#3E2214', ridges=6, name='Horns'):
    """Blaze: two short horns from the brow, rising a little and swept straight back like
    speed lines, tapering to rounded tips in a darker tone."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for s in (1, -1):
        B, Nn = w_surface(ctx, (base_dir[0], s*base_dir[1], base_dir[2]))
        up = (Nn + Vector((0.0, 0.0, 0.6))).normalized()
        D = Vector((back[0], s*back[1], back[2])).normalized()
        keys = [B - Nn*0.05, B + up*(L*rise*0.6), B + up*(L*rise) + D*(L*0.40),
                B + up*(L*rise*0.9) + D*(L*0.80) - Vector((0, 0, drop*0.5)), B + up*(L*rise*0.7) + D*L - Vector((0, 0, drop))]
        path = catmull_open(keys, 8)
        m = len(path)
        rad = [max(0.017, R0*(1.0 - 0.78*(i/(m - 1))**0.85)*(1.0 + 0.07*math.cos(TAU*ridges*i/(m - 1)))) for i in range(m)]
        ga_tube(bm, path, rad, ring=16, closed=False, caps=True, mat_of=lambda i, m=m: 1 if i > 0.62*(m - 1) else 0)
        r = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=rad[-1]*1.06, matrix=Matrix.Translation(path[-1]))
        ga_faces_of(r['verts'], 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Horn', color, rough=0.32, coat=0.5), c_glossy(pfx + ' Horn tip', tip, rough=0.36, coat=0.4)], H, coll)


def acc_stripe_jacket(ctx, c1='#1C1A20', c2='#FF7A1A', zip_c='#C9D2DC', period=0.105, hem_z=0.62, top_z=1.40, pad=0.12,
                      v_top=0.30, v_z=1.20, sleeve_r=0.14):
    """Blaze: a black and orange striped jacket, open at the neck, with black ribbing and a zip.
    The stripes are rows of faces in two materials, not a texture: the game export cuts
    the jacket apart along them (GLB_SPLIT), so they stay crisp in the slimmed model."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def openf(z):
        if z <= v_z: return 0.004
        return max(0.004, v_top*((z - v_z)/(top_z - v_z))**0.9)
    n_s = max(4, int(round(2.0*(top_z - hem_z)/period)))
    half = (top_z - hem_z)/n_s
    mo = f2_mat(pfx + ' Jacket orange', c2, rough=0.42, coat=0.25, sheen=0.4)
    mk = f2_mat(pfx + ' Jacket black', c1, rough=0.42, coat=0.25, sheen=0.4)
    md = f2_mat(pfx + ' Jacket rib', c1, rough=0.6, sheen=0.4)
    o, radii, spt = ga_shell(ctx, 'Jacket', [mo, mk], hem_z, top_z, pad=pad, flare=0.04, rows=3*n_s, cols=120, open_fn=openf,
                             mat_fn=lambda i, j, z, ph: int((z - hem_z)/half) % 2)
    ga_sleeves(ctx, 'Sleeves', [mo, mk], r=sleeve_r, taper=0.10, cut=1, ring=24, cuff=(0.035, 1), step=half*0.5,
               mat_of=lambda i: (i//2) % 2)
    rb = bmesh.new(); zb = bmesh.new()
    hem = [spt(hem_z + 0.015, TAU*k/96, 0.008, lift) for k in range(96)]
    f2_sweep(rb, hem, [0.032]*96, ring=10, closed=True, caps=False)
    neck = [spt(top_z + 0.02, openf(top_z) + (TAU - 2*openf(top_z))*k/60, 0.02, lift) for k in range(61)]
    f2_sweep(rb, neck, [0.05]*61, ring=12, closed=False, caps=True)
    zp = [spt(z, 0.0, 0.012, lift) for z in [hem_z + (v_z - hem_z)*k/20 for k in range(21)]]
    f2_sweep(zb, zp, [0.012]*21, ring=8, closed=False, caps=True)
    P = spt(v_z - 0.02, 0.0, 0.025, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
    c_prism(zb, c_poly('rrect', w=0.022, h=0.05, r=0.01), 0.012, P - V*0.04, U, V, Wn, bevel=0.003)
    for b_ in (rb, zb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Jacket rib', rb, [md], root, coll)
    ob = f2_obj(pfx + ' Zip', zb, [c_glossy(pfx + ' Zip', zip_c, rough=0.2, metal=0.9, coat=0.3)], root, coll); c_sharp(ob, 40)


def acc_speed_hull(ctx, L=1.95, W=0.78, z=0.0, x0=-0.72, yaw=0.55, top='#E8333C', side='#F6F3EE', stripe='#1C1A20', metal='#3A3E48',
                   glow='#5CE1E6'):
    """Blaze: the red and white speed hull he rides standing up: a rounded arrowhead deck
    over a white hull, black chevrons on the nose, two tail fins and twin thrusters
    glowing at the back."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    X, Y, Z = Vector((math.cos(yaw), math.sin(yaw), 0)), Vector((-math.sin(yaw), math.cos(yaw), 0)), Vector((0, 0, 1))

    def half(t):
        if t <= 0.30:
            return W*0.5*(0.84 + 0.16*t/0.30)
        return max(0.02, W*0.5*(1.0 - ((t - 0.30)/0.70)**2)**0.62)
    n = 36
    upper = [(x0 + L*k/n, half(k/n)) for k in range(n + 1)]
    raw = upper + [(x, -y) for x, y in reversed(upper[:-1])]
    poly = ga_round_poly(raw, 2)
    hb = bmesh.new(); db = bmesh.new(); sb = bmesh.new(); fb = bmesh.new(); jb = bmesh.new(); gb = bmesh.new()
    zc = z + lift
    c_prism(hb, poly, 0.11, Vector((0, 0, zc + 0.075)), X, Y, Z, bevel=0.03, seg=3)
    cx = x0 + L*0.45
    inset = [(cx + (x - cx)*0.93, y*0.90) for x, y in poly]
    c_prism(db, inset, 0.045, Vector((0, 0, zc + 0.145)), X, Y, Z, bevel=0.018, seg=2)
    for k in range(3):
        xc = x0 + L*(0.74 - 0.075*k)
        w = half((xc - x0)/L)*0.62
        chev = [(0.05, 0.0), (-0.05, w), (-0.11, w), (-0.01, 0.0), (-0.11, -w), (-0.05, -w)]
        c_prism(sb, ga_round_poly(chev, 1), 0.012, X*xc + Z*(zc + 0.172), X, Y, Z)
    for s in (1, -1):
        fin = ga_round_poly([(0.0, 0.0), (0.30, 0.0), (0.06, 0.24), (-0.06, 0.26), (-0.08, 0.20)], 2)
        c_prism(fb, fin, 0.028, X*(x0 + 0.10) + Y*(s*W*0.34) + Z*(zc + 0.15), X, Z, Y, bevel=0.008)
        P = X*(x0 + 0.02) + Y*(s*0.17) + Z*(zc + 0.08)
        M4 = c_frame_m4(P, -X, Z)
        c_lathe(jb, [(-0.10, 0.0), (-0.10, 0.07), (0.02, 0.085), (0.10, 0.080), (0.12, 0.062), (0.12, 0.0)], 32, M4)
        c_lathe(gb, [(0.105, 0.0), (0.105, 0.058), (0.122, 0.050), (0.128, 0.0)], 32, M4)
    for b_ in (hb, db, sb, fb, jb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' Hull', hb, [c_glossy(pfx + ' Hull', side, rough=0.2, coat=0.8)], root, coll); c_sharp(o, 40)
    o = f2_obj(pfx + ' Hull deck', db, [c_glossy(pfx + ' Hull deck', top, rough=0.18, coat=0.9)], root, coll); c_sharp(o, 40)
    o = f2_obj(pfx + ' Hull chevrons', sb, [c_glossy(pfx + ' Hull chevron', stripe, rough=0.3, coat=0.6)], root, coll); c_sharp(o, 40)
    o = f2_obj(pfx + ' Hull fins', fb, [c_glossy(pfx + ' Hull deck', top, rough=0.18, coat=0.9)], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' Hull jets', jb, [c_glossy(pfx + ' Hull jet', metal, rough=0.25, metal=0.85, coat=0.4)], root, coll)
    f2_obj(pfx + ' Hull glow', gb, [c_glossy(pfx + ' Hull glow', glow, rough=0.1, coat=0.5, emit=glow, es=3.0)], root, coll)


# ---- Rally

def acc_headband(ctx, colors=('#E0283C', '#FFFFFF', '#E0283C'), c=(-0.02, 0.0, 0.30), tilt=(0.42, 0.0, 1.0), off=0.10, w=0.05,
                 tails=True, knot_a=math.pi*0.86):
    """Rally: a red and white striped sweatband round the brow, over the wool, with two
    tails flying from a knot at the back."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    C = Vector(c); Nax = Vector(tilt).normalized()
    U = (Vector((1, 0, 0)) - Nax*Nax.x).normalized(); V = Nax.cross(U).normalized()
    n = 72
    ring = []
    for k in range(n + 1):
        a = TAU*k/n
        d = (U*math.cos(a) + V*math.sin(a)).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(C + d*2.0, -d, 4.0)
        r = (loc - C).length if loc is not None else 0.46
        ring.append(C + d*(r + off))
    bms = [bmesh.new() for _ in colors]
    k3 = len(colors)
    for j in range(k3):
        sh = Nax*(w*(j - (k3 - 1)*0.5))
        w_ribbon(bms[j], [p + sh for p in ring], [w*1.04]*len(ring), 0.022, Nax)
    if tails:
        K = C + (U*math.cos(knot_a) + V*math.sin(knot_a))*0.0
        d = (U*math.cos(knot_a) + V*math.sin(knot_a)).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(C + d*2.0, -d, 4.0)
        K = C + d*(((loc - C).length if loc is not None else 0.46) + off + 0.02)
        r = bmesh.ops.create_uvsphere(bms[0], u_segments=16, v_segments=10, radius=w*1.0, matrix=Matrix.Translation(K))
        side = d.cross(Vector((0, 0, 1))).normalized()
        for k, (sd, drop, L) in enumerate(((0.35, -0.30, 0.42), (-0.25, -0.42, 0.36))):
            keys = [K, K + d*(L*0.35) + side*(sd*L*0.3) + Vector((0, 0, drop*0.25)),
                    K + d*(L*0.75) + side*(sd*L*0.55) + Vector((0, 0, drop*0.65)), K + d*L + side*(sd*L*0.7) + Vector((0, 0, drop))]
            path = catmull_open(keys, 6)
            m = len(path)
            w_ribbon(bms[0], path, [w*1.6*(1.0 - 0.25*i/(m - 1)) for i in range(m)], 0.018, Vector((0, 0, 1)))
            w_ribbon(bms[1], [p + Vector((0, 0, 0.003)) for p in path], [w*0.55*(1.0 - 0.25*i/(m - 1)) for i in range(m)], 0.022, Vector((0, 0, 1)))
    for j, b_ in enumerate(bms):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' Headband %d' % j, b_, [f2_mat(pfx + ' Headband %d' % j, colors[j], rough=0.7, sheen=0.7)], H, coll)


def acc_polo(ctx, base='#FBFAF6', trim='#E0283C', hem_z=0.78, top_z=1.40, pad=0.11, v_z=1.24, v_top=0.20, sleeve_r=0.145, sleeve=0.48):
    """Rally: a white polo shirt with short sleeves, red-tipped cuffs, a red-edged collar and
    a buttoned placket."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def openf(z):
        if z <= v_z: return 0.004
        return max(0.004, v_top*((z - v_z)/(top_z - v_z))**0.8)
    mw = c_add_bump(f2_mat(pfx + ' Polo', base, rough=0.75, sheen=0.6), scale=220.0, strength=0.12, dist=0.001)
    mr = f2_mat(pfx + ' Polo trim', trim, rough=0.55, sheen=0.4)
    o, radii, spt = ga_shell(ctx, 'Polo', [mw], hem_z, top_z, pad=pad, flare=0.03, rows=30, cols=112, open_fn=openf)
    sb = bmesh.new(); tb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        cut = max(3, int(len(path)*sleeve))
        p2 = path[:cut]
        rr = [sleeve_r*(1.0 + 0.10*k/max(1, cut - 1)) for k in range(cut)]
        ga_tube(sb, p2, rr, ring=24, closed=False, caps=True)
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        pts = [end - dv*0.012 + (e1*math.cos(TAU*k/32) + e2*math.sin(TAU*k/32))*rr[-1]*0.98 for k in range(32)]
        f2_sweep(tb, pts, [0.022]*32, ring=10, closed=True, caps=False)
    # the collar: a soft band standing round the neck, folded down at the front, red-edged
    cb = bmesh.new()
    a0 = openf(top_z) + 0.05
    rows = []
    for i in range(5):
        v = i/4
        row = []
        for j in range(49):
            ph = a0 + (TAU - 2*a0)*j/48
            front = max(0.0, math.cos(ph))
            p = spt(top_z - 0.01, ph, 0.025 + 0.07*v*front**2, lift) + Vector((0, 0, 0.11*v*(1.0 - 0.75*front)))
            row.append(p)
        rows.append(row)
    w_grid(cb, rows)
    edge = rows[-1]
    f2_sweep(tb, edge, [0.014]*len(edge), ring=8, closed=False, caps=True)
    for z in (v_z + 0.03, v_z - 0.07):
        P = spt(z, 0.0, 0.014, lift)
        Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
        bmesh.ops.create_uvsphere(tb, u_segments=12, v_segments=8, radius=0.02, matrix=Matrix.Translation(P + Wn*0.006))
    for b_ in (sb, tb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Polo sleeves', sb, [mw], root, coll)
    oc = f2_obj(pfx + ' Polo collar', cb, [mw], root, coll); w_solid(oc, 0.02)
    f2_obj(pfx + ' Polo trim', tb, [mr], root, coll)


def acc_pleated_skirt(ctx, color='#E0283C', band='#FFFFFF', top_z=0.90, hem_z=0.46, pad=0.15, flare=0.30, pleats=18, depth=0.030):
    """Rally: a red pleated tennis skirt with a white band near the hem and a waistband."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']

    def tri(x):
        f = x - math.floor(x)
        return 1.0 - 4.0*abs(f - 0.5)

    def ridge(z, ph):
        k = (top_z - z)/(top_z - hem_z)
        return depth*tri(pleats*ph/TAU)*(0.25 + 0.75*k)
    mr = f2_mat(pfx + ' Skirt', color, rough=0.55, sheen=0.5, coat=0.15)
    mb = f2_mat(pfx + ' Skirt band', band, rough=0.55, sheen=0.5)
    mat_fn = lambda i, j, z, ph: 1 if hem_z + 0.045 < z < hem_z + 0.085 else 0
    o, radii, spt = ga_shell(ctx, 'Skirt', [mr, mb], hem_z, top_z, pad=pad, flare=flare, rows=26, cols=pleats*8, ridge=ridge, mat_fn=mat_fn)
    wb = bmesh.new()
    pts = [spt(top_z - 0.01, TAU*k/96, 0.012, lift) for k in range(96)]
    f2_sweep(wb, pts, [0.03]*96, ring=10, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:])
    f2_obj(pfx + ' Waistband', wb, [mr], root, coll)


def acc_racket(ctx, hand='R', frame='#E0283C', grip='#F4F1EC', strings='#F4F1EC', Lh=0.32, head=(0.60, 0.46), tilt=0.15):
    """Rally: a red tennis racket held up: a wrapped grip, an open throat and an oval head
    strung in white."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Yh, Zh = ga_hand(ctx, hand)
    up = (hd + Vector((0, 0, tilt))).normalized()
    sideh = Vector((1.0, 0.0, 0.0))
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
        th = [t0, t0 + up*0.08 + S*(s*0.05), Hc - up*a*0.96 + S*(s*b*0.32)]
        f2_sweep(fb, catmull_open(th, 5), [0.024]*len(catmull_open(th, 5)), ring=10, closed=False, caps=True)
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


def acc_ball(ctx, hand='L', color='#D8F23A', seam='#FFFFFF', R=0.085, rise=0.16):
    """Rally: a fuzzy tennis ball balanced over one hoof, ready to toss."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Yh, Zh = ga_hand(ctx, hand)
    P = hc + hd*0.06 + Vector((0, 0, rise))
    bb = bmesh.new(); sb = bmesh.new()
    bmesh.ops.create_uvsphere(bb, u_segments=28, v_segments=18, radius=R, matrix=Matrix.Translation(P))
    pts = []
    for k in range(64):
        t = TAU*k/64
        d = Vector((math.cos(t), math.sin(t), 0.45*math.sin(2*t))).normalized()
        pts.append(P + d*R*1.005)
    f2_sweep(sb, pts, [0.008]*64, ring=6, closed=True, caps=False)
    for b_ in (bb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    m = f2_mat(pfx + ' Ball', color, rough=0.85, sheen=1.0)
    f2_obj(pfx + ' Ball', bb, [m], root, coll)
    f2_obj(pfx + ' Ball seam', sb, [f2_mat(pfx + ' Ball seam', seam, rough=0.6)], root, coll)


# ---- WallSheep

def acc_monocle(ctx, side='R', gold='#E2B43C', gx=0.185, gz=0.15, R=0.135, chain=True):
    """WallSheep: a gold monocle ring over one eye, a little glint, and a fine chain hanging
    from it to the collar."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    s = 1 if side == 'L' else -1
    P, Nn = ga_face_pt(ctx, s*gx, gz, 0.035)
    Nn = (Nn + Vector((0.6, 0.0, 0.0))).normalized()
    mb = bmesh.new(); cb = bmesh.new()
    M4 = c_frame_m4(P, Nn, Vector((0, 0, 1)))
    add_torus(mb, M4, R*1.12, 0.022, 48, 12)
    bmesh.ops.create_uvsphere(mb, u_segments=12, v_segments=8, radius=0.022, matrix=M4 @ Matrix.Translation((0.0, -R*1.12 - 0.02, 0.0)))
    if chain:
        a0 = M4 @ Vector((0.0, -R*1.12 - 0.04, 0.0))
        keys = [a0, a0 + Vector((-0.04, s*0.06, -0.16)), a0 + Vector((-0.12, s*0.10, -0.34)), a0 + Vector((-0.20, s*0.06, -0.48))]
        path = catmull_open(keys, 10)
        for i in range(0, len(path), 2):
            bmesh.ops.create_uvsphere(cb, u_segments=8, v_segments=6, radius=0.011, matrix=Matrix.Translation(path[i]))
    for b_ in (mb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mg = c_glossy(pfx + ' Monocle', gold, rough=0.16, metal=1.0, coat=0.5)
    f2_obj(pfx + ' Monocle', mb, [mg], H, coll)
    if chain:
        f2_obj(pfx + ' Monocle chain', cb, [mg], H, coll)


def acc_suit(ctx, color='#6E1A36', pin='#C98AA8', lapel='#55122A', gold='#E2B43C', hem_z=0.56, top_z=1.40, pad=0.12,
             v_z=1.02, v_top=0.46, sleeve_r=0.145):
    """WallSheep: a maroon pinstripe suit: a double-breasted jacket with wide lapels and gold
    buttons, matching trousers."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def openf(z):
        if z <= v_z: return 0.004
        return max(0.004, v_top*((z - v_z)/(top_z - v_z))**0.85)
    mp = ga_stripes(pfx + ' Pinstripe', [color]*5 + [pin], n=34, rough=0.5, coat=0.15, sheen=0.5)
    ml = f2_mat(pfx + ' Lapel', lapel, rough=0.45, sheen=0.6, coat=0.2)
    mg = c_glossy(pfx + ' Suit gold', gold, rough=0.16, metal=1.0, coat=0.5)
    o, radii, spt = ga_shell(ctx, 'Suit', [mp], hem_z, top_z, pad=pad, flare=0.06, rows=36, cols=120, open_fn=openf)
    ga_sleeves(ctx, 'Suit sleeves', [mp, ml], r=sleeve_r, taper=0.08, cut=1, ring=24, cuff=(0.03, 1))
    lb = bmesh.new()
    for s in (1, -1):
        zs = [v_z - 0.02 + (top_z + 0.02 - (v_z - 0.02))*k/16 for k in range(17)]
        edge = [spt(z, s*openf(z), 0.012, lift) for z in zs]
        outer = []
        for k, z in enumerate(zs):
            t = k/16
            wdt = 0.05 + 0.10*math.sin(math.pi*min(1.0, t*1.15))
            outer.append(spt(z, s*(openf(z) + wdt*1.6), 0.03, lift))
        rows = [edge, [e.lerp(o_, 0.5) + Vector((0, 0, 0.0)) for e, o_ in zip(edge, outer)], outer]
        if s < 0:
            rows = rows[::-1]
        w_grid(lb, rows)
    olb = f2_obj(pfx + ' Lapels', lb, [ml], root, coll); w_solid(olb, 0.018)
    bb = bmesh.new()
    for z in (0.74, 0.86, 0.98):
        for ph in (0.20, -0.20):
            P = spt(z, ph, 0.016, lift)
            Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
            c_lathe(bb, [(-0.006, 0.0), (-0.006, 0.030), (0.006, 0.028), (0.012, 0.018), (0.014, 0.0)], 24, c_frame_m4(P, Wn))
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' Suit buttons', bb, [mg], root, coll)
    ga_leg_tubes(ctx, 'Trousers', [mp], r0=0.115, r1=0.13, z0=0.19, z1=BP['hip_z'] + 0.12)


def acc_cravat(ctx, color='#2FB673', hi='#8FE3B0', pin='#E2B43C', z=1.30, fwd=0.02):
    """WallSheep: a green ruffled cravat tumbling from the collar, held by a gold pin."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c'])
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    C = Vector((nc.x + 0.40 + fwd, 0.0, z + lift))
    bm = bmesh.new(); kb = bmesh.new()
    for k, (dz, L, h) in enumerate(((0.0, 0.16, 0.10), (-0.10, 0.18, 0.11), (-0.21, 0.15, 0.10), (-0.30, 0.11, 0.08))):
        P = C + Vector((0.03 + 0.012*k, 0.0, dz))
        for s in (1, -1):
            A = (Y*s*0.85 - Z*0.55).normalized(); B = (Z*0.7 + Y*s*0.4).normalized(); T = X
            w_lobe(bm, P, A, B, T, L*0.62, h*0.75, 0.035)
        w_lobe(bm, P + Vector((0.01, 0.0, -0.02)), -Z, Y, X, L*0.55, h*0.9, 0.04)
    r = bmesh.ops.create_uvsphere(kb, u_segments=16, v_segments=10, radius=0.055, matrix=Matrix.Translation(C + Vector((0.04, 0, 0.03))))
    pb = bmesh.new()
    c_prism(pb, c_poly('star', n=4, r2=0.45, round=1), 0.02, C + Vector((0.095, 0, 0.03)), Y*0.032, Z*0.032, X, bevel=0.004)
    for b_ in (bm, kb, pb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mc = f2_mat(pfx + ' Cravat', color, rough=0.45, sheen=0.8, coat=0.2)
    f2_obj(pfx + ' Cravat', bm, [mc], root, coll)
    f2_obj(pfx + ' Cravat knot', kb, [f2_mat(pfx + ' Cravat knot', w_mix(color, '#0A3A20', 0.15), rough=0.45, sheen=0.8)], root, coll)
    o = f2_obj(pfx + ' Cravat pin', pb, [c_glossy(pfx + ' Suit gold', pin, rough=0.16, metal=1.0, coat=0.5)], root, coll); c_sharp(o, 40)


def acc_tablet(ctx, hand='R', W=0.36, Hh=0.26, T=0.026, case='#2A2630', screen='#0B2E22', bar='#29D27A', line='#7CFFB2', face=(1.0, -0.25, 0.30)):
    """WallSheep: a tablet held up to show the market: a green chart of rising bars and a
    bright line with an arrow climbing over them."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Yh, Zh = ga_hand(ctx, hand)
    Nn = Vector(face).normalized()
    U, V = c_basis(Nn)
    C = hc + V*(Hh*0.40) + Nn*0.05
    cb = bmesh.new(); sb = bmesh.new(); gb = bmesh.new(); lb = bmesh.new()
    c_prism(cb, c_poly('rrect', w=W*0.5, h=Hh*0.5, r=0.035), T, C, U, V, Nn, bevel=0.008)
    S = C + Nn*(T*0.5 + 0.002)
    c_prism(sb, c_poly('rrect', w=W*0.5 - 0.022, h=Hh*0.5 - 0.022, r=0.02), 0.004, S, U, V, Nn)
    x0 = -W*0.5 + 0.05; y0 = -Hh*0.5 + 0.04
    for k, hk in enumerate((0.05, 0.08, 0.07, 0.11, 0.15)):
        c_prism(gb, c_poly('rrect', w=0.018, h=hk*0.5, r=0.006), 0.006, S + Nn*0.004 + U*(x0 + 0.055*k + 0.02) + V*(y0 + hk*0.5), U, V, Nn)
    pts = [(-0.14, -0.02), (-0.08, 0.01), (-0.03, -0.005), (0.03, 0.04), (0.09, 0.075)]
    path = [S + Nn*0.012 + U*x + V*y for x, y in pts]
    f2_sweep(lb, path, [0.009]*len(path), ring=8, closed=False, caps=True)
    tip = path[-1]; dv = (path[-1] - path[-2]).normalized(); pv = Nn.cross(dv).normalized()
    c_prism(lb, ga_round_poly([(0.035, 0.0), (-0.015, 0.03), (-0.015, -0.03)], 1), 0.01, tip + dv*0.01, dv, pv, Nn)
    for b_ in (cb, sb, gb, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' Tablet', cb, [c_glossy(pfx + ' Tablet', case, rough=0.25, metal=0.4, coat=0.6)], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' Tablet screen', sb, [c_glossy(pfx + ' Tablet screen', screen, rough=0.08, coat=1.0, emit=screen, es=0.6)], root, coll)
    f2_obj(pfx + ' Chart bars', gb, [c_glossy(pfx + ' Chart bar', bar, rough=0.2, emit=bar, es=1.6)], root, coll)
    f2_obj(pfx + ' Chart line', lb, [c_glossy(pfx + ' Chart line', line, rough=0.2, emit=line, es=2.4)], root, coll)


# ---- Crown of Lyra

def acc_coral_crown(ctx, col='#FF8A70', tip='#FFD0BC', band='#E8B83A', gem='#2EC4C4', c=(0.0, 0.0, 0.34), tilt=(0.30, 0.0, 1.0),
                    off=0.10, seed=43):
    """Crown of Lyra: a gold circlet over the curls with branching coral rising from it and
    a big turquoise gem at the front."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    rnd = random.Random(seed)
    C = Vector(c); Nax = Vector(tilt).normalized()
    U = (Vector((1, 0, 0)) - Nax*Nax.x).normalized(); V = Nax.cross(U).normalized()
    ring = []
    for k in range(64):
        a = TAU*k/64
        d = (U*math.cos(a) + V*math.sin(a)).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(C + d*2.0, -d, 4.0)
        r = (loc - C).length if loc is not None else 0.46
        ring.append(C + d*(r + off))
    bb = bmesh.new(); cb = bmesh.new(); gb = bmesh.new()
    f2_sweep(bb, ring, [0.03]*64, ring=12, closed=True, caps=False)
    for a, L, r0 in ((0.0, 0.34, 0.042), (0.62, 0.28, 0.036), (-0.62, 0.28, 0.036), (1.25, 0.22, 0.032), (-1.25, 0.22, 0.032),
                     (2.1, 0.18, 0.028), (-2.1, 0.18, 0.028)):
        P = ring[int(round((a % TAU)/TAU*64)) % 64]
        out = (P - C); out.z = 0.0; out.normalize()
        D = (Nax*1.0 + out*0.35).normalized()
        side = out.cross(Nax).normalized()
        w_branch(cb, P, D, L, r0, 2, rnd, side)
    Pg = ring[0] + U*0.02 + Nax*0.03
    Mg = c_frame_m4(Pg, (U + Nax*0.15).normalized(), Nax)
    c_lathe(bb, [(-0.02, 0.0), (-0.02, 0.085), (0.01, 0.08), (0.02, 0.0)], 36, Mg)
    r = bmesh.ops.create_uvsphere(gb, u_segments=24, v_segments=14, radius=0.06, matrix=Mg @ Matrix.Translation((0, 0, 0.025)))
    for b_ in (bb, cb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Circlet', bb, [c_glossy(pfx + ' Circlet', band, rough=0.2, metal=0.9, coat=0.5)], H, coll)
    mg = c_mat_grad(pfx + ' Coral', [(0.0, w_mix(col, '#9A2A20', 0.20)), (0.45, col), (1.0, tip)], mode='RADIAL', lo=0.50, hi=1.02, rough=0.42)
    f2_obj(pfx + ' Coral', cb, [mg], H, coll)
    f2_obj(pfx + ' Crown gem', gb, [c_glossy(pfx + ' Crown gem', gem, rough=0.04, coat=1.0, emit=gem, es=0.5)], H, coll)


def acc_satchel(ctx, side='L', color='#8A5A2E', strap='#6B4424', buckle='#E2B43C', content='scrolls', W=0.34, Hh=0.26, D=0.12,
                z=0.80, ph=None, shell=False, pad=0.17):
    """A leather satchel on one hip with its strap across the chest from the other shoulder:
    scrolls stick out of it (Crown of Lyra) or letters with a star seal (Flint)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    s = 1 if side == 'L' else -1
    ph = s*1.15 if ph is None else ph
    radii, spt = c_coat_shape(BP, 0.50, 1.40, pad + D*0.5, 0.0, 2.4, 0.80)
    P = spt(z, ph, 0.0, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
    U = Vector((0, 0, 1)).cross(Wn).normalized(); V = Vector((0, 0, 1))
    bb = bmesh.new(); fb = bmesh.new(); kb = bmesh.new(); sb = bmesh.new(); xb = bmesh.new()
    c_prism(bb, c_poly('rrect', w=W*0.5, h=Hh*0.5, r=0.06), D, P, U, V, Wn, bevel=0.02, seg=2)
    flap = ga_round_poly([(-W*0.5, 0.02), (W*0.5, 0.02), (W*0.5, -Hh*0.30), (W*0.14, -Hh*0.42), (-W*0.14, -Hh*0.42), (-W*0.5, -Hh*0.30)], 2)
    c_prism(fb, flap, 0.02, P + Wn*(D*0.5 + 0.012) + V*(Hh*0.5 - 0.02), U, V, Wn, bevel=0.006)
    c_prism(kb, c_poly('rrect', w=0.035, h=0.03, r=0.01), 0.02, P + Wn*(D*0.5 + 0.03) + V*(Hh*0.5 - 0.02 - Hh*0.36), U, V, Wn, bevel=0.004)
    keys = [(z + Hh*0.4, ph - s*0.10), (1.18, ph*0.55), (1.40, -s*0.55), (1.42, -s*1.40), (1.22, -s*2.3), (z + Hh*0.4, ph + s*1.0 - s*TAU)]
    pts, nrms = ga_surface_path(ctx, keys, pad=pad)
    ga_strap(sb, pts, nrms, 0.055, 0.02)
    if content == 'scrolls':
        for k, (dx, ang) in enumerate(((-0.07, 0.15), (0.05, -0.10))):
            A = (V + U*ang).normalized()
            c0 = P + U*dx + V*(Hh*0.30) - Wn*0.01
            c_lathe(xb, [(0.0, 0.0), (0.0, 0.034), (0.20, 0.034), (0.20, 0.0)], 20, c_frame_m4(c0, A, Wn))
            for e in (0.0, 0.20):
                add_torus(kb, c_frame_m4(c0 + A*e, A, Wn), 0.037, 0.010, 20, 8)
    else:
        c_prism(xb, c_poly('rrect', w=W*0.36, h=0.08, r=0.012), 0.012, P + V*(Hh*0.42) - Wn*0.01, U, V, Wn)
        c_prism(kb, c_poly('star', n=5, r2=0.5, round=1), 0.012, P + V*(Hh*0.45) + Wn*0.004 + U*0.04, U*0.045, V*0.045, Wn)
    for b_ in (bb, fb, kb, sb, xb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    ml = c_add_bump(f2_mat(pfx + ' Satchel', color, rough=0.62, sheen=0.3, coat=0.15), scale=90.0, strength=0.25, dist=0.002)
    f2_obj(pfx + ' Satchel', bb, [ml], root, coll)
    f2_obj(pfx + ' Satchel flap', fb, [f2_mat(pfx + ' Satchel flap', w_mix(color, '#2A160A', 0.18), rough=0.6, sheen=0.3, coat=0.15)], root, coll)
    f2_obj(pfx + ' Satchel strap', sb, [f2_mat(pfx + ' Satchel strap', strap, rough=0.6, sheen=0.3)], root, coll)
    o = f2_obj(pfx + ' Satchel buckle', kb, [c_glossy(pfx + ' Satchel buckle', buckle if content == 'scrolls' else '#D2D9E2', rough=0.2, metal=0.9, coat=0.4)], root, coll)
    c_sharp(o, 40)
    if content == 'scrolls':
        f2_obj(pfx + ' Scrolls', xb, [f2_mat(pfx + ' Scroll', '#F4E6C8', rough=0.7, sheen=0.4)], root, coll)
    else:
        f2_obj(pfx + ' Letters', xb, [f2_mat(pfx + ' Letter', '#F6F1E6', rough=0.7, sheen=0.3)], root, coll)
    if shell:
        hb = bmesh.new()
        ga_scallop(hb, P + Wn*(D*0.5 + 0.03) + V*(Hh*0.5 - 0.02 - Hh*0.16), Wn, 0.07)
        bmesh.ops.recalc_face_normals(hb, faces=hb.faces[:])
        oh = f2_obj(pfx + ' Shell', hb, [c_glossy(pfx + ' Shell', '#FFE3D2', rough=0.3, coat=0.7)], root, coll); w_solid(oh, 0.01)


def acc_lyre(ctx, hand='L', gold='#E8B83A', strings='#FFF4D6', Hh=0.40, W=0.30, face=(1.0, 0.0, 0.0)):
    """Crown of Lyra: a golden lyre held by its base: two arms curling outwards, a crossbar
    and five strings."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Yh, Zh = ga_hand(ctx, hand)
    Nn = Vector(face).normalized()
    up = Vector((0, 0, 1)); S = up.cross(Nn).normalized()
    B = hc + Nn*0.06 + up*0.02
    fb = bmesh.new(); sb = bmesh.new()
    for s in (1, -1):
        keys = [B + S*(s*0.03), B + S*(s*W*0.30) + up*(Hh*0.12), B + S*(s*W*0.50) + up*(Hh*0.42),
                B + S*(s*W*0.40) + up*(Hh*0.75), B + S*(s*W*0.50) + up*(Hh*0.95), B + S*(s*W*0.64) + up*(Hh*0.90)]
        path = catmull_open(keys, 8)
        m = len(path)
        f2_sweep(fb, path, [0.026*(1.0 - 0.35*i/(m - 1)) for i in range(m)], ring=12, closed=False, caps=True)
        bmesh.ops.create_uvsphere(fb, u_segments=12, v_segments=8, radius=0.024, matrix=Matrix.Translation(path[-1]))
    f2_sweep(fb, [B + S*(-W*0.44) + up*(Hh*0.82), B + S*(W*0.44) + up*(Hh*0.82)], [0.018]*2, ring=10, closed=False, caps=True)
    c_lathe(fb, [(-0.04, 0.0), (-0.04, 0.07), (0.0, 0.08), (0.03, 0.05), (0.03, 0.0)], 24, c_frame_m4(B, up, Nn))
    for k in range(5):
        x = -W*0.24 + W*0.48*k/4
        f2_sweep(sb, [B + S*x*0.6 + up*0.04, B + S*x + up*(Hh*0.82)], [0.0045]*2, ring=6, closed=False, caps=True)
    for b_ in (fb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Lyre', fb, [c_glossy(pfx + ' Lyre', gold, rough=0.18, metal=1.0, coat=0.5)], root, coll)
    f2_obj(pfx + ' Lyre strings', sb, [c_glossy(pfx + ' Lyre string', strings, rough=0.2, metal=0.6, emit=strings, es=0.4)], root, coll)


def acc_sea_spray(ctx, cols=('#2EC4C4', '#8FF0E6', '#FFFFFF'), R=0.78, seed=17):
    """Crown of Lyra: a curl of sea water and foam swirling round the feet."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    rnd = random.Random(seed)
    wb = [bmesh.new() for _ in cols]
    for k in range(3):
        a0 = TAU*k/3 + 0.4
        pts = []
        n = 40
        for i in range(n + 1):
            t = i/n
            a = a0 + t*2.4
            r = R*(0.75 + 0.25*t)
            pts.append(Vector((r*math.cos(a), r*math.sin(a), 0.04 + 0.30*math.sin(math.pi*t)**1.5)))
        w_ribbon(wb[k % 2], pts, [0.10*math.sin(math.pi*min(1.0, 0.05 + i/n))**0.7 + 0.02 for i in range(n + 1)], 0.035, Vector((0, 0, 1)))
        tip = pts[-1]
        for j in range(5):
            bmesh.ops.create_uvsphere(wb[2], u_segments=10, v_segments=6, radius=0.035*rnd.uniform(0.6, 1.2),
                                      matrix=Matrix.Translation(tip + Vector((rnd.uniform(-0.08, 0.08), rnd.uniform(-0.08, 0.08), rnd.uniform(0.0, 0.10)))))
    for k, c in enumerate(cols):
        bmesh.ops.recalc_face_normals(wb[k], faces=wb[k].faces[:])
        f2_obj(pfx + ' Spray %d' % k, wb[k], [c_glossy(pfx + ' Spray %d' % k, c, rough=0.12, coat=0.9, emit=c, es=0.25)], root, coll)


def acc_tassels(ctx, pts=None, color='#E8B83A', L=0.12, R=0.035, bot_z=0.30, amax1=1.55, pad=0.20, flare=0.26):
    """Little gold tassels hanging at the given points; by default at the two front corners
    of a robe cape made with the same bot_z, amax1, pad and flare."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    if pts is None:
        lift = BP['lift']; C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r'])
        tz = (bot_z - C0.z)/Rr.z
        sh = math.sqrt(max(0.40, 1 - min(1.0, tz*tz)))
        rx = (Rr.x*0.9 + pad)*sh + flare; ry = (Rr.y*0.9 + pad)*sh + flare
        pts = [Vector((C0.x + rx*math.cos(math.pi + u*amax1), C0.y + ry*math.sin(math.pi + u*amax1), bot_z + lift - 0.02)) for u in (-1, 1)]
    bm = bmesh.new()
    for P in pts:
        P = Vector(P)
        bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=R*0.8, matrix=Matrix.Translation(P))
        c_lathe(bm, [(0.0, 0.0), (0.0, R*0.5), (L*0.4, R*0.9), (L, R*1.1), (L*1.05, 0.0)], 16, c_frame_m4(P, Vector((0, 0, -1))))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Tassels', bm, [c_glossy(pfx + ' Tassel', color, rough=0.35, metal=0.6, coat=0.3)], root, coll)


# ---- Cinder Regent

def acc_gi(ctx, color='#B81C26', lapel='#2A1C20', hem_z=0.60, top_z=1.40, pad=0.13, v_z=1.00, v_top=0.40, sleeve_r=0.16, sleeve=0.80,
           sash='#1C1A20', belt_z=0.86, tails=True, pants='#2A2226', name='Gi'):
    """A martial gi: a wrap top with a broad collar crossing at the chest, wide sleeves, a sash
    knotted at the front with two tails, and wide trousers (Cinder Regent, Kumo)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def openf(z):
        if z <= v_z: return 0.004
        return max(0.004, v_top*((z - v_z)/(top_z - v_z))**0.8)
    mg = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.72, sheen=0.6), scale=160.0, strength=0.15, dist=0.0015)
    ml = f2_mat(pfx + ' ' + name + ' collar', lapel, rough=0.65, sheen=0.5)
    o, radii, spt = ga_shell(ctx, name, [mg], hem_z, top_z, pad=pad, flare=0.06, rows=34, cols=112, open_fn=openf)
    sb = bmesh.new(); cb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        cut = max(3, int(len(path)*sleeve))
        p2 = path[:cut]
        rr = [sleeve_r*(1.0 + 0.22*(k/max(1, cut - 1))**1.5) for k in range(cut)]
        ga_tube(sb, p2, rr, ring=24, closed=False, caps=True)
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        pts = [end - dv*0.015 + (e1*math.cos(TAU*k/32) + e2*math.sin(TAU*k/32))*rr[-1]*0.98 for k in range(32)]
        f2_sweep(cb, pts, [0.022]*32, ring=10, closed=True, caps=False)
    # the collar band runs down both edges of the V and round the back of the neck
    zs = [v_z - 0.06 + (top_z + 0.01 - (v_z - 0.06))*k/14 for k in range(15)]
    left = [spt(z, openf(z) + 0.03, 0.02, lift) for z in zs]
    right = [spt(z, -openf(z) - 0.03, 0.02, lift) for z in zs]
    back = [spt(top_z + 0.01, openf(top_z) + 0.03 + (TAU - 2*openf(top_z) - 0.06)*k/30, 0.02, lift) for k in range(1, 30)]
    band = list(reversed(left)) + back + right
    w_ribbon(cb, band, [0.075]*len(band), 0.03, Vector((0, 0, 1)))
    # the sash
    xb = bmesh.new()
    ring = [spt(belt_z, TAU*k/96, 0.025, lift) for k in range(96)]
    if sash:
        w_ribbon(xb, ring + [ring[0]], [0.11]*97, 0.03, Vector((0, 0, 1)))
        K = spt(belt_z, 0.0, 0.06, lift)
        Wn = Vector((K.x - C0.x, K.y - C0.y, 0.0)).normalized()
        bmesh.ops.create_uvsphere(xb, u_segments=16, v_segments=10, radius=0.065, matrix=Matrix.Translation(K))
    if sash and tails:
        for s, (sw, L) in ((1, (0.10, 0.36)), (-1, (0.16, 0.30))):
            keys = [K, K + Wn*0.04 + Vector((0, s*sw*0.4, -L*0.35)), K + Wn*0.06 + Vector((0, s*sw*0.8, -L*0.70)), K + Wn*0.05 + Vector((0, s*sw, -L))]
            path = catmull_open(keys, 6)
            m = len(path)
            w_ribbon(xb, path, [0.09*(1.0 + 0.25*i/(m - 1)) for i in range(m)], 0.024, Wn.cross(Vector((0, 0, 1))))
    for b_ in (sb, cb, xb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' sleeves', sb, [mg], root, coll)
    f2_obj(pfx + ' ' + name + ' collar', cb, [ml], root, coll)
    if sash:
        f2_obj(pfx + ' Sash', xb, [f2_mat(pfx + ' Sash', sash, rough=0.6, sheen=0.6)], root, coll)
    else:
        xb.free()
    if pants:
        mp = c_add_bump(f2_mat(pfx + ' ' + name + ' trousers', pants, rough=0.72, sheen=0.6), scale=160.0, strength=0.15, dist=0.0015)
        ga_leg_tubes(ctx, name + ' trousers', [mp], r0=0.135, r1=0.15, z0=0.24, z1=BP['hip_z'] + 0.14, bulge=lambda t: 0.16*math.sin(math.pi*t))


def acc_wraps(ctx, color='#EFE6D8', arms=True, legs=True, turns=5, r=0.018, legs_z=(0.17, 0.34)):
    """Cloth wraps spiralling round the forearms and the ankles."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    bm = bmesh.new()
    if arms:
        for side in ('L', 'R'):
            path = ctx['body']['arm_paths'][side]
            m = len(path)
            seg = path[int(m*0.62):m - 1]
            if len(seg) < 2: continue
            L = sum((seg[i + 1] - seg[i]).length for i in range(len(seg) - 1))
            pts = []
            n = turns*16
            for k in range(n + 1):
                t = k/n
                x = t*(len(seg) - 1); i0 = min(len(seg) - 2, int(x)); f = x - i0
                c = seg[i0].lerp(seg[i0 + 1], f)
                dv = (seg[i0 + 1] - seg[i0]).normalized()
                e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
                a = TAU*turns*t
                rr = BP['arm_r1']*1.25 + 0.02
                pts.append(c + (e1*math.cos(a) + e2*math.sin(a))*rr)
            f2_sweep(bm, pts, [r]*len(pts), ring=8, closed=False, caps=True)
    if legs:
        for s in (-1, 1):
            hip = Vector((0.0, s*BP['leg_y'], BP['hip_z'])) + lift
            foot = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, BP['hoof_h'] + 0.02)) + lift
            pts = []
            n = turns*16
            for k in range(n + 1):
                t = k/n
                z = legs_z[0] + (legs_z[1] - legs_z[0])*t
                tt = (z - foot.z)/max(1e-4, hip.z - foot.z)
                c = foot.lerp(hip, tt)
                a = TAU*turns*t
                rr = BP['leg_r']*1.35 + 0.03
                pts.append(c + Vector((rr*math.cos(a), rr*math.sin(a), 0.0)))
            f2_sweep(bm, pts, [r*1.1]*len(pts), ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Wraps', bm, [f2_mat(pfx + ' Wraps', color, rough=0.8, sheen=0.5)], root, coll)


def acc_fireball(ctx, hand='R', R=0.15, fwd=0.10, core='#FFF2A8', mid='#FFB020', outer='#FF5A14', es=4.0, seed=19):
    """Cinder Regent: a fireball blazing in one hoof: a white-hot core, flame tongues
    curling off it and a ring of embers."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    rnd = random.Random(seed)
    hc, hd, Yh, Zh = ga_hand(ctx, hand)
    P = hc + hd*(fwd + R) + Vector((0, 0, 0.03))
    cb = bmesh.new(); mb = bmesh.new(); ob = bmesh.new()
    bmesh.ops.create_uvsphere(cb, u_segments=32, v_segments=20, radius=R*0.72, matrix=Matrix.Translation(P))
    bmesh.ops.create_uvsphere(mb, u_segments=32, v_segments=20, radius=R*0.92, matrix=Matrix.Translation(P - hd*0.01))
    for k in range(12):
        a = TAU*k/12 + rnd.uniform(-0.2, 0.2)
        D = (Vector((0.0, math.cos(a), math.sin(a))) + Vector((0.0, 0.0, 0.55)) - hd*0.25).normalized()
        side = D.cross(Vector((1, 0, 0))).normalized() if abs(D.x) < 0.9 else Vector((0, 1, 0))
        Lf = R*rnd.uniform(0.9, 1.6)*(1.3 if D.z > 0.3 else 1.0)
        w_flame(ob, P + D*R*0.6, D, side, Lf, R*0.32, wav=0.18, ph=a*2.0)
    for b_ in (cb, mb, ob):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Fire core', cb, [c_glossy(pfx + ' Fire core', core, rough=0.3, coat=0.0, emit=core, es=es)], root, coll)
    f2_obj(pfx + ' Fire mid', mb, [c_glossy(pfx + ' Fire mid', mid, rough=0.4, coat=0.0, emit=mid, es=es*0.6)], root, coll)
    f2_obj(pfx + ' Fire tongues', ob, [c_glossy(pfx + ' Fire tongue', outer, rough=0.5, coat=0.0, emit=outer, es=es*0.45)], root, coll)
    lo = bpy.data.objects.get(pfx + ' Fire light')
    if lo is None:
        lo = bpy.data.objects.new(pfx + ' Fire light', bpy.data.lights.new(pfx + ' Fire light', 'POINT')); coll.objects.link(lo)
    lo.parent = root; lo.matrix_parent_inverse = Matrix.Identity(4); lo.location = P + Vector((0.15, 0, 0.05))
    lo.data.energy = 70.0; lo.data.color = globals()['col4'](mid)[:3]; lo.data.shadow_soft_size = 0.15


# ---- Rimewing

def acc_crystal_wings(ctx, col='#A8DCFF', deep='#3F9CF0', base=(-0.30, 0.24, 1.30), n=9, span=(1.18, 0.55), r=0.09, es=0.7, seed=7):
    """Rimewing: wings of ice crystals fanning from the shoulder blades, long at the top and
    shorter below, each with a blunt rounded tip."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    rnd = random.Random(seed)
    bms = [bmesh.new(), bmesh.new()]
    for s in (1, -1):
        B = Vector((base[0], s*base[1], base[2] + lift))
        for k in range(n):
            t = k/(n - 1)
            el = 1.05 - 1.55*t
            D = Vector((-0.26 + 0.14*t, s*math.cos(el*0.85), math.sin(el))).normalized()
            L = span[0] + (span[1] - span[0])*t**0.8
            L *= rnd.uniform(0.92, 1.06)
            ga_crystal(bms[k % 2], B + D*0.06, D, L, r*(1.0 - 0.25*t)*rnd.uniform(0.9, 1.1), seg=6, hint=Vector((1.0, 0.0, 0.0)))
            if k < n - 2:
                D2 = (D + Vector((0.0, s*0.10, 0.22))).normalized()
                ga_crystal(bms[(k + 1) % 2], B + D*(L*0.45), D2, L*0.38, r*0.55, seg=6, hint=Vector((1.0, 0.0, 0.0)))
    for k, b_ in enumerate(bms):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        c = col if k == 0 else w_mix(col, deep, 0.70)
        o = f2_obj(pfx + ' Ice wing %d' % k, b_, [c_glossy(pfx + ' Ice %d' % k, c, rough=0.06, coat=1.0, emit=c, es=es)], root, coll)
        c_sharp(o, 30)


def acc_crystal_collar(ctx, metal='#D5DCE8', gem='#5FE3E0', z=1.38, R=0.40, gems=5):
    """Rimewing: a silver collar round the neck set with ice-blue crystals at the front."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c'])
    C = Vector((nc.x, 0.0, z + lift))
    mb = bmesh.new(); gb = bmesh.new()
    add_torus(mb, c_frame_m4(C, Vector((0.10, 0.0, 1.0)).normalized()), R, 0.035, 64, 12, sx=1.04)
    for k in range(gems):
        a = (k - (gems - 1)*0.5)*0.42
        D = Vector((math.cos(a), math.sin(a), -0.10)).normalized()
        P = C + D*(R*1.04 + 0.03) + Vector((0, 0, -0.04 - (0.05 if k == gems//2 else 0.0)))
        sz = 0.07 if k == gems//2 else 0.05
        U = Vector((0, 0, 1)).cross(D).normalized()
        c_prism(gb, c_poly('star', n=4, r2=0.55, round=1), sz*0.45, P, U*sz, Vector((0, 0, 1))*sz*1.25, D, bevel=0.006)
    for b_ in (mb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Collar', mb, [c_glossy(pfx + ' Collar', metal, rough=0.16, metal=1.0, coat=0.5)], root, coll)
    o = f2_obj(pfx + ' Collar gems', gb, [c_glossy(pfx + ' Collar gem', gem, rough=0.04, coat=1.0, emit=gem, es=0.6)], root, coll)
    c_sharp(o, 30)


def acc_aurora(ctx, cols=('#2EE89A', '#2EC4FF', '#9B6BFF'), R=0.95, es=3.0):
    """Rimewing: ribbons of aurora light swirling round the body."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    for k, c in enumerate(cols):
        bm = bmesh.new()
        a0 = TAU*k/len(cols) + 0.9
        n = 60
        pts = []
        for i in range(n + 1):
            t = i/n
            a = a0 + t*3.4
            r = R*(0.92 + 0.10*math.sin(3*t + k))
            pts.append(Vector((r*math.cos(a)*0.85, r*math.sin(a), 0.25 + 1.45*t + 0.10*math.sin(5*t + k) + lift)))
        w_ribbon(bm, pts, [0.16*math.sin(math.pi*t)**0.6 + 0.01 for t in [i/n for i in range(n + 1)]], 0.012, Vector((0, 0, 1)))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        f2_obj(pfx + ' Aurora %d' % k, bm, [c_glossy(pfx + ' Aurora %d' % k, c, rough=0.3, coat=0.2, emit=c, es=es)], root, coll)


# ---- The Night Weaver

def acc_hood(ctx, color='#5B2A86', lining='#2A1240', trim='#D9D2F0', off=0.15, e0=-0.70, e1=1.42, front0=0.95, front1=0.10,
             tip=0.16, rows=26, cols=64):
    """The Night Weaver: a soft hood up over the curls: it frames the face, falls to the
    shoulders and folds to a soft point at the back, trimmed in silver."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    C = Vector((-0.02, 0.0, 0.06))
    grid = []
    for i in range(rows + 1):
        v = i/rows
        e = e0 + (e1 - e0)*v
        fr = front0 + (front1 - front0)*v**1.3
        row = []
        for j in range(cols + 1):
            u = -1.0 + 2.0*j/cols
            th = math.pi - u*(math.pi - fr)
            d = Vector((math.cos(e)*math.cos(th), math.cos(e)*math.sin(th), math.sin(e))).normalized()
            loc, nrm, idx, dist = bvh.ray_cast(C + d*2.0, -d, 4.0)
            r = (loc - C).length if loc is not None else 0.48
            back = max(0.0, -d.x)
            bump = tip*max(0.0, -d.x*0.8 + d.z*0.6 - 0.35)**1.6
            sag = 0.04*max(0.0, -math.sin(e))
            row.append(C + d*(r + off + 0.05*back + bump + sag))
        grid.append(row)
    bm = bmesh.new(); w_grid(bm, grid)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    f = bm.faces[len(bm.faces)//2]
    if f.normal.dot(f.calc_center_median() - C) < 0:
        for f in bm.faces: f.normal_flip()
    mo = c_add_bump(f2_mat(pfx + ' Hood', color, rough=0.62, sheen=0.8), scale=140.0, strength=0.12, dist=0.0015)
    ml = f2_mat(pfx + ' Hood lining', lining, rough=0.6, sheen=0.8)
    mt = c_glossy(pfx + ' Hood trim', trim, rough=0.25, metal=0.7, coat=0.4)
    o = f2_obj(pfx + ' Hood', bm, [mo, ml, mt], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.035; sm.offset = -1.0; sm.material_offset = 1; sm.material_offset_rim = 2
    tb = bmesh.new()
    edge = [grid[i][0] for i in range(rows + 1)] + [grid[rows][j] for j in range(1, cols)] + [grid[i][cols] for i in range(rows, -1, -1)]
    f2_sweep(tb, edge, [0.03]*len(edge), ring=10, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' Hood trim', tb, [mt], H, coll)
    ctx['hood_grid'] = grid


def acc_star_chains(ctx, metal='#E6E0F2', star='#FFE9A8', es=2.6, sag=0.20, ts=((0.20, 0.55), (0.55, 0.88))):
    """The Night Weaver: fine silver chains looped between points on each horn, hung with
    little glowing stars."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    paths = ctx.get('horn_paths', {})
    cb = bmesh.new(); sb = bmesh.new()
    st = c_poly('star', r2=0.45, round=1)
    for s, (path, rad) in paths.items():
        m = len(path)
        for t0, t1 in ts:
            A = path[int(t0*(m - 1))]; B = path[int(t1*(m - 1))]
            ra = rad[int(t0*(m - 1))]; rb = rad[int(t1*(m - 1))]
            A = A + Vector((0, s*ra*0.6, -ra*0.5)); B = B + Vector((0, s*rb*0.6, -rb*0.5))
            mid = (A + B)*0.5 - Vector((0, 0, sag + 0.25*(A - B).length))
            pts = catmull_open([A, A.lerp(mid, 0.55) - Vector((0, 0, 0.02)), mid, B.lerp(mid, 0.55) - Vector((0, 0, 0.02)), B], 6)
            for i in range(0, len(pts), 2):
                bmesh.ops.create_uvsphere(cb, u_segments=8, v_segments=6, radius=0.017, matrix=Matrix.Translation(pts[i]))
            for i in (len(pts)//2, len(pts)//4, 3*len(pts)//4):
                P = pts[i] - Vector((0, 0, 0.06))
                f2_sweep(cb, [pts[i], P + Vector((0, 0, 0.03))], [0.006]*2, ring=6, closed=False, caps=True)
                sz = 0.075 if i == len(pts)//2 else 0.052
                c_prism(sb, [(x*sz, y*sz) for x, y in st], sz*0.45, P, Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0)), bevel=sz*0.08, seg=1)
    for b_ in (cb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Star chains', cb, [c_glossy(pfx + ' Star chain', metal, rough=0.15, metal=1.0, coat=0.4)], H, coll)
    o = f2_obj(pfx + ' Chain stars', sb, [c_glossy(pfx + ' Chain star', star, rough=0.2, coat=0.6, emit=star, es=es)], H, coll)
    c_sharp(o, 30)


def acc_forehead_moon(ctx, col='#F4EEFF', glow='#E8DCFF', d=(0.80, 0.0, 0.52), size=0.07, lift=0.02, rot=-1.2):
    """The Night Weaver: a small crescent moon on the brow."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = w_surface(ctx, d)
    dd, ri, th0 = 0.38, 0.95, math.radians(70.0)
    phi0 = math.atan2(math.sin(th0), math.cos(th0) - dd)
    poly = [(math.cos(th0 + (TAU - 2*th0)*q/32), math.sin(th0 + (TAU - 2*th0)*q/32)) for q in range(33)]
    poly += [(dd + ri*math.cos((TAU - phi0) - (TAU - 2*phi0)*q/32), ri*math.sin((TAU - phi0) - (TAU - 2*phi0)*q/32)) for q in range(33)]
    poly = [(x*math.cos(rot) - y*math.sin(rot), x*math.sin(rot) + y*math.cos(rot)) for x, y in poly]
    U = Vector((0, 1, 0)); V = Nn.cross(U).normalized()
    if V.z < 0: V = -V
    bm = bmesh.new(); c_prism(bm, [(x*size, y*size) for x, y in poly], size*0.25, P + Nn*lift, U, V, Nn, bevel=size*0.05, seg=2)
    o = f2_obj(pfx + ' Brow moon', bm, [c_glossy(pfx + ' Brow moon', col, rough=0.2, coat=0.8, emit=glow, es=1.0)], H, coll)
    c_sharp(o, 40)


def acc_cloak_moons(ctx, n=5, col='#D9D2F0', glow='#CFC4FF', size=0.075, seed=5):
    """The Night Weaver: silver crescent moons on the cloak, found on its surface by ray."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    o = bpy.data.objects.get(pfx + ' Cape')
    if o is None: return
    me = o.data
    bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    rnd = random.Random(seed)
    C0 = Vector(BP['torso_c']) + Vector((0, 0, BP['lift']))
    bm = bmesh.new()
    dd, ri, th0 = 0.38, 0.95, math.radians(70.0)
    phi0 = math.atan2(math.sin(th0), math.cos(th0) - dd)
    base = [(math.cos(th0 + (TAU - 2*th0)*q/24), math.sin(th0 + (TAU - 2*th0)*q/24)) for q in range(25)]
    base += [(dd + ri*math.cos((TAU - phi0) - (TAU - 2*phi0)*q/24), ri*math.sin((TAU - phi0) - (TAU - 2*phi0)*q/24)) for q in range(25)]
    placed = 0; tries = 0
    while placed < n and tries < 200:
        tries += 1
        a = math.pi + rnd.uniform(-1.2, 1.2); z = rnd.uniform(-0.45, 0.25)
        d = Vector((math.cos(a), math.sin(a), z)).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(C0 + d*3.0, -d, 6.0)
        if loc is None: continue
        nrm = nrm.normalized()
        if nrm.dot(d) < 0: nrm = -nrm
        U = Vector((0, 0, 1)).cross(nrm).normalized(); V = nrm.cross(U).normalized()
        rot = rnd.uniform(-0.8, 0.8)
        poly = [((x*math.cos(rot) - y*math.sin(rot))*size, (x*math.sin(rot) + y*math.cos(rot))*size) for x, y in base]
        c_prism(bm, poly, size*0.22, loc + nrm*0.035, U, V, nrm, bevel=size*0.04, seg=1)
        placed += 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = f2_obj(pfx + ' Cloak moons', bm, [c_glossy(pfx + ' Cloak moon', col, rough=0.2, metal=0.6, coat=0.5, emit=glow, es=0.5)], root, coll)
    c_sharp(ob, 40)


def acc_constellation(ctx, star='#FFE9F6', line='#FF6FD0', ring='#FF4FB8', core='#140A1E', R=0.24, fwd=0.20, es=2.2, seed=3):
    """The Night Weaver: a constellation woven between the hooves: glowing stars joined by
    fine light threads round a dark little star-gate."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    rnd = random.Random(seed)
    hl = ga_hand(ctx, 'L')[0]; hr = ga_hand(ctx, 'R')[0]
    C = (hl + hr)*0.5 + Vector((fwd, 0.0, 0.04))
    Nn = Vector((1.0, 0.0, 0.0)); U = Vector((0, 1, 0)); V = Vector((0, 0, 1))
    pts = []
    for k in range(8):
        a = TAU*k/8 + rnd.uniform(-0.25, 0.25)
        r = R*rnd.uniform(0.85, 1.35)
        pts.append(C + U*(r*math.cos(a)) + V*(r*math.sin(a)*0.85) + Nn*rnd.uniform(-0.05, 0.05))
    pts += [hl + (C - hl)*0.25, hr + (C - hr)*0.25]
    sb = bmesh.new(); lb = bmesh.new(); rb = bmesh.new(); cb = bmesh.new()
    st = c_poly('star', r2=0.42, round=1)
    for i, p in enumerate(pts):
        sz = 0.045 if i % 3 == 0 else 0.032
        c_prism(sb, [(x*sz, y*sz) for x, y in st], sz*0.4, p, U, V, Nn, bevel=sz*0.08, seg=1)
    order = list(range(8)) + [0]
    for a, b in zip(order[:-1], order[1:]):
        f2_sweep(lb, [pts[a], pts[b]], [0.006]*2, ring=6, closed=False, caps=True)
    for a, b in ((8, 3), (9, 7), (1, 5)):
        f2_sweep(lb, [pts[a], pts[b]], [0.005]*2, ring=6, closed=False, caps=True)
    add_torus(rb, c_frame_m4(C, Nn, V), R*0.42, 0.022, 48, 10)
    bmesh.ops.create_uvsphere(cb, u_segments=24, v_segments=14, radius=R*0.36, matrix=Matrix.Translation(C))
    for b_ in (sb, lb, rb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' Constellation stars', sb, [c_glossy(pfx + ' Woven star', star, rough=0.2, emit=star, es=es)], root, coll); c_sharp(o, 30)
    f2_obj(pfx + ' Constellation threads', lb, [c_glossy(pfx + ' Woven thread', line, rough=0.3, emit=line, es=es*0.9)], root, coll)
    f2_obj(pfx + ' Star gate', rb, [c_glossy(pfx + ' Star gate', ring, rough=0.2, emit=ring, es=es*1.2)], root, coll)
    f2_obj(pfx + ' Star gate core', cb, [c_glossy(pfx + ' Star gate core', core, rough=0.1, coat=1.0)], root, coll)


# ---- Kumo

def acc_face_mask(ctx, color='#26305E', top=0.04, off=0.028, a0=1.75, e_lo=-0.95, rows=14, cols=48):
    """Kumo: a navy ninja mask over the muzzle, up to just under the eyes and round to the ears."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    C = Vector((0.0, 0.0, 0.0))
    grid = []
    for i in range(rows + 1):
        v = i/rows
        row = []
        for j in range(cols + 1):
            u = -1.0 + 2.0*j/cols
            th = u*a0
            ztop = top - 0.10*abs(u)**1.6
            z = e_lo + (ztop - e_lo)*v
            d = Vector((math.cos(th), math.sin(th), z)).normalized()
            loc, nrm, idx, dist = bvh.ray_cast(C + d*3.0, -d, 6.0)
            r = (loc - C).length if loc is not None else 0.46
            row.append(C + d*(r + off))
        grid.append(row)
    bm = bmesh.new(); w_grid(bm, grid)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    f = bm.faces[len(bm.faces)//2]
    if f.normal.dot(f.calc_center_median() - C) < 0:
        for f in bm.faces: f.normal_flip()
    mm = c_add_bump(f2_mat(pfx + ' Mask', color, rough=0.75, sheen=0.6), scale=160.0, strength=0.15, dist=0.0015)
    o = f2_obj(pfx + ' Mask', bm, [mm], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.02; sm.offset = -1.0
    eb = bmesh.new()
    f2_sweep(eb, grid[rows], [0.018]*len(grid[rows]), ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(eb, faces=eb.faces[:])
    f2_obj(pfx + ' Mask edge', eb, [mm], H, coll)


def acc_long_scarf(ctx, color='#E5302A', z=1.42, R=0.44, r=0.09, L=1.05, flow=(-1.0, 0.25, 0.20), seed=9):
    """Kumo: a long red scarf wound round the neck, its two ends streaming out behind."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c']) + Vector((0, 0, lift))
    bm = bmesh.new()
    n = 64
    pts = [nc + Vector((R*math.cos(TAU*k/n)*1.02, R*math.sin(TAU*k/n), (z - nc.z + lift) + 0.03*math.sin(2*TAU*k/n + 0.4))) for k in range(n)]
    f2_sweep(bm, pts, [r*(1.0 + 0.12*math.sin(6*TAU*k/n)) for k in range(n)], ring=16, closed=True, caps=False)
    K = nc + Vector((-R*1.05, -R*0.30, z - nc.z + lift))
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r*1.3, matrix=Matrix.Translation(K))
    F = Vector(flow).normalized()
    for k, (dy, dz, LL, ph) in enumerate(((0.18, 0.10, L, 0.0), (-0.14, -0.12, L*0.82, 1.7))):
        keys = []
        for i in range(7):
            t = i/6
            keys.append(K + F*(LL*t) + Vector((0, dy*t, dz*t)) + Vector((0, 0.08*math.sin(TAU*t*1.3 + ph), 0.10*math.sin(TAU*t + ph)))*t)
        path = catmull_open(keys, 6)
        m = len(path)
        side = Vector((0, 0, 1)) if k == 0 else Vector((0, 0.3, 1)).normalized()
        w_ribbon(bm, path, [0.13 + 0.05*(i/(m - 1)) for i in range(m)], 0.022, side)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Scarf', bm, [f2_mat(pfx + ' Scarf', color, rough=0.55, sheen=0.3)], root, coll)


def acc_rope_belt(ctx, color='#D8232F', z=0.86, pad=0.16, tassel='#D8232F', knot=-0.25):
    """Kumo: a twisted red rope belt with a knot at the front and two tasselled ends."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, 0.50, 1.40, pad, 0.06, 2.4, 0.80)
    bm = bmesh.new()
    n = 160
    for k2 in range(2):
        pts = []
        for k in range(n):
            a = TAU*k/n
            tw = TAU*14*k/n + math.pi*k2
            p = spt(z + 0.016*math.sin(tw), a, 0.016*math.cos(tw), lift)
            pts.append(p)
        f2_sweep(bm, pts, [0.018]*n, ring=8, closed=True, caps=False)
    K = spt(z, knot, 0.045, lift)
    Wn = Vector((K.x - C0.x, K.y - C0.y, 0.0)).normalized()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=0.05, matrix=Matrix.Translation(K))
    tb = bmesh.new()
    for s, L in ((1, 0.30), (-1, 0.24)):
        keys = [K, K + Wn*0.03 + Vector((0, s*0.04, -L*0.5)), K + Wn*0.04 + Vector((0, s*0.06, -L))]
        path = catmull_open(keys, 6)
        f2_sweep(bm, path, [0.016]*len(path), ring=8, closed=False, caps=True)
        T = path[-1]
        c_lathe(tb, [(0.0, 0.0), (0.0, 0.02), (0.03, 0.03), (0.10, 0.04), (0.11, 0.0)], 16, c_frame_m4(T, Vector((0, 0, -1))))
    for b_ in (bm, tb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Rope belt', bm, [f2_mat(pfx + ' Rope', color, rough=0.6, sheen=0.5)], root, coll)
    f2_obj(pfx + ' Rope tassels', tb, [f2_mat(pfx + ' Rope tassel', tassel, rough=0.7, sheen=0.6)], root, coll)
    ctx['belt'] = (z, pad)


def acc_scroll(ctx, z=0.95, ph=0.45, paper='#F4E6C8', cap='#D8232F', L=0.30, R=0.04, pad=0.19):
    """Kumo: a rolled scroll tucked through the belt at one side."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, 0.50, 1.40, pad, 0.06, 2.4, 0.80)
    P = spt(z, ph, 0.0, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
    A = (Vector((0, 0, 1))*0.80 + Vector((0, 0, 1)).cross(Wn)*0.60).normalized()
    pb = bmesh.new(); cb = bmesh.new()
    M4 = c_frame_m4(P - A*L*0.5, A, Wn)
    c_lathe(pb, [(0.0, 0.0), (0.0, R), (L, R), (L, 0.0)], 24, M4)
    for e in (0.0, L):
        c_lathe(cb, [(e - 0.02, 0.0), (e - 0.02, R*1.25), (e + 0.02, R*1.25), (e + 0.02, 0.0)], 24, M4)
    add_torus(cb, M4 @ Matrix.Translation((0, 0, L*0.5)), R*1.08, 0.008, 24, 6)
    for b_ in (pb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Scroll', pb, [f2_mat(pfx + ' Scroll', paper, rough=0.7, sheen=0.4)], root, coll)
    f2_obj(pfx + ' Scroll caps', cb, [c_glossy(pfx + ' Scroll cap', cap, rough=0.3, coat=0.6)], root, coll)


def acc_cranes(ctx, at=((0.30, 0.95, 1.95, 0.4), (-0.10, -1.00, 1.55, -0.6), (0.55, -0.80, 2.25, 1.2)), color='#F6F1E6', size=0.16):
    """Kumo: little folded paper cranes flying round him."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for x, y, z, yaw in at:
        P = Vector((x, y, z))
        F = Vector((math.cos(yaw), math.sin(yaw), 0.0)); S = Vector((-math.sin(yaw), math.cos(yaw), 0.0)); U = Vector((0, 0, 1))
        s = size
        body = [P + F*(0.5*s), P + S*(0.10*s) + U*(0.05*s), P - F*(0.45*s), P - S*(0.10*s) + U*(0.05*s), P - U*(0.12*s)]
        vs = [bm.verts.new(v) for v in body]
        for a, b, c in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 3, 1), (1, 3, 2)):
            try: bm.faces.new((vs[a], vs[b], vs[c]))
            except ValueError: pass
        for sg in (1, -1):
            w = [P + S*(sg*0.06*s) + U*(0.04*s), P + S*(sg*0.62*s) + U*(0.30*s) - F*(0.08*s), P + S*(sg*0.10*s) + U*(0.03*s) - F*(0.22*s)]
            wv = [bm.verts.new(v) for v in w]
            bm.faces.new(wv)
        for tip, up_ in ((F*(0.85*s), 0.42*s), (-F*(0.80*s), 0.30*s)):
            tv = [bm.verts.new(P + tip*0.55 + U*(0.02*s)), bm.verts.new(P + tip + U*up_), bm.verts.new(P + tip*0.55 - U*(0.03*s))]
            bm.faces.new(tv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' Cranes', bm, [f2_mat(pfx + ' Crane', color, rough=0.7, sheen=0.3)], root, coll, smooth=False)
    w_solid(o, 0.008)


# ---- Flint

def acc_shag(ctx, palette=None, n=46, z=(0.62, 1.02), L=(0.16, 0.30), r=0.07, seed=61):
    """Flint: long shaggy tufts of wool hanging from the flanks and the belly."""
    root, coll, pfx, BP, M = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M']
    rnd = random.Random(seed)
    C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r']); lift = BP['lift']
    wo = GAL_COL[ctx['N']][0]
    palette = palette or [wo, w_mix(wo, '#FFFFFF', 0.18), w_mix(wo, '#5A4A3A', 0.18), w_mix(wo, '#FFFFFF', 0.08)]
    specs = []
    for k in range(n):
        a = TAU*k/n + rnd.uniform(-0.08, 0.08)
        zz = rnd.uniform(*z)
        tz = (zz - C0.z)/Rr.z
        sh = math.sqrt(max(0.15, 1 - tz*tz))
        P = Vector((C0.x + (Rr.x + 0.10)*sh*math.cos(a), C0.y + (Rr.y + 0.10)*sh*math.sin(a), zz + lift))
        Ll = rnd.uniform(*L)
        out = Vector((math.cos(a), math.sin(a), 0.0))
        for i in range(5):
            t = i/4
            specs.append((P + out*(0.04*t) - Vector((0, 0, Ll*t)), r*(1.0 - 0.45*t)*rnd.uniform(0.85, 1.15), 2))
    f2_obj(pfx + ' Shag', c_wool_bm(specs, palette, seed, lump=0.26, freq=2.6), [M['wool']], root, coll)


# ---- Pip

def acc_bell(ctx, gold='#E8B83A', z=1.24, fwd=0.45, R=0.095):
    """Pip: a little gold bell hanging at the front of the scarf."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c'])
    P = Vector((nc.x + fwd, 0.0, z + lift))
    bb = bmesh.new(); kb = bmesh.new()
    prof = [(0.0, 0.0), (0.0, R*0.30), (R*0.25, R*0.62), (R*0.65, R*0.82), (R*1.05, R*0.95), (R*1.25, R*1.12), (R*1.32, R*1.05), (R*1.32, 0.0)]
    M4 = c_frame_m4(P, Vector((0.15, 0.0, -1.0)).normalized())
    c_lathe(bb, prof, 32, M4)
    add_torus(bb, c_frame_m4(P + Vector((0, 0, 0.02)), Vector((1, 0, 0))), R*0.32, R*0.10, 20, 8)
    bmesh.ops.create_uvsphere(kb, u_segments=12, v_segments=8, radius=R*0.30, matrix=M4 @ Matrix.Translation((0, 0, R*1.32)))
    for b_ in (bb, kb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Bell', bb, [c_glossy(pfx + ' Bell', gold, rough=0.15, metal=1.0, coat=0.5)], root, coll)
    f2_obj(pfx + ' Bell clapper', kb, [c_glossy(pfx + ' Bell clapper', w_mix(gold, '#5A3A10', 0.4), rough=0.3, metal=0.8)], root, coll)


# ---- batch 2: the pilots

ARM_STRIKE_R = [(0.02, -0.40, 1.24), (0.34, -0.50, 1.22), (0.66, -0.34, 1.24)]
ARM_GUARD_L = [(0.02, 0.40, 1.24), (0.20, 0.62, 1.04), (0.40, 0.46, 1.30)]
ARM_PUSH_R = [(0.02, -0.40, 1.24), (0.30, -0.56, 1.10), (0.60, -0.40, 1.10)]
ARM_WEAVE_L = [(0.02, 0.40, 1.22), (0.26, 0.58, 1.06), (0.48, 0.36, 1.04)]
ARM_PALM_L = [(0.02, 0.40, 1.22), (0.24, 0.56, 1.14), (0.46, 0.42, 1.20)]
DARK_SKIN = dict(muzzle='#4E3A44', nose='#1E1418', lip='#7A3A44', earin='#E8879A', hoof='#2A1C1A', blush='#D86070', blush_k=0.45)


def ga_mirror_plumes(plumes):
    """Plumes for both sides from the left-hand ones (y > 0)."""
    out = []
    for d, offs, k in plumes:
        out.append((d, offs, k))
        if abs(d[1]) > 1e-6:
            out.append(((d[0], -d[1], d[2]), [(x, -y, z) for x, y, z in offs], k))
    return out


CAST['Blaze'] = ga_cast('Blaze', 211, iris='#5A2E14', arm_l=ARM_BACK_L, arm_r=ARM_POKE_R, body=dict(lift=0.17),
                        face=dict(m_w=0.26, m_h=0.21, teeth_n=7, tongue='in', m_tilt=0.03),
                        eyes=dict(lid=0.20, lid_tilt=0.36),
                        keep=ga_vkeep(0.62, 1.40, 1.20, 0.30),
                        acc=[('acc_brows', dict(color='#5A2410', gz=0.33, tilt=0.44, L=0.25, r=0.05, off=0.09)),
                             ('acc_curl_plume', dict(name='Mane', r=0.12, seed=71,
                                 palette=['#E8742A', '#F08A3A', '#D25E1C', '#F6A050', '#C8501A'], plumes=ga_mirror_plumes([
                                 ((0.30, 0.0, 0.95), [(0.02, 0.0, 0.16), (-0.12, 0.0, 0.28), (-0.32, 0.0, 0.30), (-0.54, 0.0, 0.22)], 1.5),
                                 ((0.25, 0.22, 0.92), [(-0.02, 0.08, 0.14), (-0.20, 0.16, 0.20), (-0.44, 0.22, 0.14)], 1.25),
                                 ((-0.20, 0.30, 0.85), [(-0.12, 0.10, 0.10), (-0.30, 0.18, 0.06), (-0.48, 0.22, -0.04)], 1.1),
                                 ((-0.45, 0.0, 0.80), [(-0.16, 0.0, 0.06), (-0.34, 0.0, 0.0), (-0.52, 0.0, -0.10)], 1.2)]))),
                             ('acc_swept_horns', dict(base_dir=(0.02, 0.52, 0.80), L=0.62, R0=0.095, rise=0.24, back=(-0.70, 0.75, 0.15), drop=0.06)),
                             ('acc_stripe_jacket', dict()), ('acc_speed_hull', dict())])

CAST['Rally'] = ga_cast('Rally', 212, iris='#5A3418', arm_l=ARM_PALM_L, arm_r=w_mirror(ARM_UP),
                        skin=dict(DARK_SKIN, limb='#3A2A2E'),
                        face=dict(m_w=0.22, m_h=0.18, teeth_n=6, tongue='in'),
                        eyes=dict(lid=0.20, lid_tilt=0.22, rim='#140C10'),
                        keep=ga_vkeep(0.46, 1.40, 1.24, 0.20),
                        acc=[('acc_headband', dict()), ('acc_polo', dict()), ('acc_pleated_skirt', dict()),
                             ('acc_leg_warmers', dict(colors=('#E0283C', '#FFFFFF'), period=0.06, z0=0.14, z1=0.42)),
                             ('acc_racket', dict(hand='R')), ('acc_ball', dict(hand='L'))])

CAST['Wallsheep'] = ga_cast('Wallsheep', 213, iris='#6A3A1A', arm_l=ARM_LIFT_L, arm_r=w_mirror(ARM_HOLD_L),
                            skin=dict(DARK_SKIN, limb='#3A2A33'),
                            face=dict(m_w=0.25, m_h=0.15, teeth_n=6, tongue=None, m_tilt=0.04),
                            eyes=dict(lid=0.16, lid_tilt=-0.12, rim='#140C10'),
                            keep=ga_vkeep(0.56, 1.40, 1.02, 0.46),
                            acc=[('acc_curl_plume', dict(name='Wig', r=0.115, seed=83,
                                     palette=['#D9D6E6', '#ECEAF4', '#C9C4D8', '#F6F4FB'], plumes=ga_mirror_plumes([
                                     ((0.35, 0.0, 0.92), [(0.06, 0.0, 0.14), (0.0, 0.0, 0.30), (-0.14, 0.0, 0.38), (-0.30, 0.0, 0.34)], 1.6),
                                     ((0.20, 0.30, 0.90), [(0.0, 0.10, 0.16), (-0.10, 0.18, 0.26), (-0.24, 0.20, 0.26)], 1.3),
                                     ((0.05, 0.60, 0.45), [(-0.10, 0.10, 0.0), (-0.25, 0.12, -0.02), (-0.40, 0.08, -0.04)], 1.15),
                                     ((-0.05, 0.62, 0.18), [(-0.10, 0.12, 0.0), (-0.26, 0.14, -0.03), (-0.40, 0.10, -0.06)], 1.05),
                                     ((-0.50, 0.0, 0.70), [(-0.14, 0.0, 0.0), (-0.24, 0.0, -0.18), (-0.24, 0.0, -0.38)], 1.25)]))),
                                 ('acc_brows', dict(color='#E6E2F0', gz=0.33, tilt=-0.12, L=0.22, r=0.04, wool=True, puff=1.1)),
                                 ('acc_monocle', dict(side='R')), ('acc_suit', dict()), ('acc_cravat', dict()),
                                 ('acc_coin', dict(hand='L')), ('acc_tablet', dict(hand='R'))])

CAST['Lyra'] = ga_cast('Lyra', 214, iris='#1FA7A4', arm_l=ARM_HOLD_L, arm_r=w_mirror(ARM_OUT),
                       face=dict(m_w=0.22, m_h=0.18, teeth_n=6, tongue='in'),
                       acc=[('acc_curl_plume', dict(name='Locks', r=0.10, seed=89,
                                palette=['#BDEFD0', '#D6F7E4', '#A6E2BF', '#8ED9B0'], plumes=ga_mirror_plumes([
                                ((0.10, 0.50, 0.50), [(0.0, 0.10, -0.15), (-0.04, 0.16, -0.38), (-0.10, 0.18, -0.60)], 1.0),
                                ((-0.30, 0.40, 0.45), [(-0.06, 0.12, -0.18), (-0.14, 0.16, -0.42), (-0.20, 0.16, -0.62)], 1.0),
                                ((0.45, 0.10, 0.85), [(0.08, 0.06, 0.08), (0.14, 0.12, 0.0)], 0.9)]))),
                            ('acc_coral_crown', dict()),
                            ('acc_robe_cape', dict(outer='#1F7A5A', lining='#BDEFD0', trim='#E8B83A', gem='#2EC4C4', stars=22, flare=0.30)),
                            ('acc_tassels', dict(flare=0.30)),
                            ('acc_satchel', dict(side='R', content='scrolls', shell=True)),
                            ('acc_lyre', dict(hand='L')), ('acc_sea_spray', dict())])

CAST['Cinder'] = ga_cast('Cinder', 215, iris='#FFB020', arm_l=ARM_GUARD_L, arm_r=ARM_PUSH_R,
                         skin=dict(muzzle='#4A3438', nose='#140C0E', lip='#7A3A3A', earin='#E8879A', hoof='#1E1416', limb='#2E2226',
                                   blush='#FF4A2A', blush_k=0.35),
                         face=dict(m_w=0.27, m_h=0.20, teeth_n=7, tongue='in', m_tilt=0.03),
                         eyes=dict(lid=0.30, lid_tilt=0.38, glow=1.2, rim='#140C10'),
                         keep=ga_vkeep(0.60, 1.40, 1.00, 0.40),
                         acc=[('acc_brows', dict(color='#E8352A', gz=0.31, tilt=0.48, L=0.26, r=0.05, off=0.085)),
                              ('acc_curl_plume', dict(name='Flame hair', r=0.115, seed=97,
                                  palette=['#E8352A', '#FF5A2A', '#C8202A', '#FF7A3A', '#FF9A4A'], plumes=ga_mirror_plumes([
                                  ((0.25, 0.0, 0.95), [(0.04, 0.0, 0.20), (-0.06, 0.0, 0.40), (-0.22, 0.0, 0.52), (-0.40, 0.0, 0.50)], 1.5),
                                  ((0.20, 0.25, 0.90), [(0.0, 0.08, 0.18), (-0.10, 0.16, 0.34), (-0.24, 0.20, 0.40)], 1.2),
                                  ((-0.35, 0.25, 0.80), [(-0.12, 0.10, 0.12), (-0.26, 0.18, 0.20), (-0.40, 0.22, 0.18)], 1.05),
                                  ((-0.45, 0.0, 0.80), [(-0.14, 0.0, 0.12), (-0.30, 0.0, 0.22), (-0.46, 0.0, 0.20)], 1.15)]))),
                              ('acc_ram_horns', dict(color='#4A3A3A', dark='#FF5A14', metal=0.05, rough=0.6, glow='#FF5A14', glow_es=2.5, ridges=13)),
                              ('acc_gi', dict(color='#8E1420', lapel='#1C1A20', sash='#1C1A20', pants='#2A2226')),
                              ('acc_wraps', dict()), ('acc_fireball', dict(hand='R'))])

CAST['Rimewing'] = ga_cast('Rimewing', 216, iris='#2FB8FF', arm_l=ARM_OUT, arm_r=w_mirror(ARM_OUT),
                           skin=dict(muzzle='#A8C6F7', nose='#3A4A8A', lip='#5A6AB0', earin='#F2A6C0', hoof='#3A4A6A', limb='#7DA8F0',
                                     blush='#F28AB0', blush_k=0.6),
                           face=dict(m_w=0.25, m_h=0.22, teeth_n=6, tongue='in'),
                           eyes=dict(glow=1.0),
                           acc=[('acc_curl_plume', dict(name='Swirls', r=0.11, seed=101,
                                    palette=['#F2F6FF', '#FFFFFF', '#DCE6FA', '#C9D8F5'], plumes=ga_mirror_plumes([
                                    ((0.30, 0.0, 0.95), [(0.06, 0.0, 0.18), (0.0, 0.0, 0.34), (-0.16, 0.0, 0.40)], 1.45),
                                    ((0.10, 0.35, 0.90), [(0.02, 0.12, 0.16), (-0.08, 0.24, 0.24), (-0.22, 0.30, 0.20)], 1.2),
                                    ((-0.40, 0.20, 0.80), [(-0.14, 0.10, 0.06), (-0.30, 0.20, -0.04), (-0.40, 0.26, -0.20)], 1.1)]))),
                                ('acc_ram_horns', dict(color='#D5DCE8', dark='#8E9BB8', metal=0.9, rough=0.16)),
                                ('acc_crystal_wings', dict()), ('acc_crystal_collar', dict()), ('acc_aurora', dict())])

CAST['Weaver'] = ga_cast('Weaver', 217, iris='#B48CFF', arm_l=ARM_WEAVE_L, arm_r=w_mirror(ARM_WEAVE_L), dark_wool=True,
                         skin=dict(muzzle='#3E2846', nose='#120A16', lip='#6A3A6A', earin='#E87AB8', hoof='#140C18', limb='#2A1830',
                                   blush='#E040A0', blush_k=0.45),
                         face=dict(m_w=0.20, m_h=0.12, teeth_n=6, tongue=None, m_tilt=0.03),
                         eyes=dict(lid=0.36, lid_tilt=0.12, glow=1.0, rim='#140C10'),
                         acc=[('acc_ram_horns', dict(color='#2A2233', dark='#120E18', metal=0.35, rough=0.22, r0=0.30, R0=0.15, turns=1.40)),
                              ('acc_hood', dict()), ('acc_star_chains', dict()), ('acc_forehead_moon', dict()),
                              ('acc_robe_cape', dict(outer='#5B2A86', lining='#2A1240', trim='#D9D2F0', gem='#FF5ADC', stars=34, flare=0.34)),
                              ('acc_cloak_moons', dict()), ('acc_constellation', dict())])

CAST['Kumo'] = ga_cast('Kumo', 218, iris='#3FAE4A', arm_l=ARM_BACK_L, arm_r=ARM_STRIKE_R,
                       face=dict(m_w=0.10, m_h=0.03, teeth_n=0, tongue=None),
                       eyes=dict(lid=0.32, lid_tilt=0.30),
                       keep=ga_vkeep(0.60, 1.40, 1.00, 0.40),
                       acc=[('acc_brows', dict(color='#F2E6D0', gz=0.31, tilt=0.40, L=0.22, r=0.04, wool=True, puff=1.0)),
                            ('acc_curl_plume', dict(name='Fringe', r=0.10, seed=107,
                                palette=['#FFF1DD', '#FFFFFF', '#F2E2C8', '#FFF8EE'], plumes=[
                                ((0.55, 0.12, 0.80), [(0.10, -0.06, 0.04), (0.14, -0.16, -0.04), (0.10, -0.28, -0.10)], 1.05),
                                ((0.45, -0.20, 0.85), [(0.10, -0.08, 0.06), (0.12, -0.18, 0.0)], 0.95),
                                ((0.40, 0.30, 0.85), [(0.08, 0.06, 0.08), (0.06, 0.16, 0.06)], 0.9)])),
                            ('acc_face_mask', dict()),
                            ('acc_gi', dict(color='#26305E', lapel='#3A4A82', sash=None, pants='#26305E')),
                            ('acc_rope_belt', dict()), ('acc_scroll', dict()),
                            ('acc_long_scarf', dict(z=1.36, R=0.50, r=0.10, flow=(-0.55, 0.80, 0.40))),
                            ('acc_wraps', dict()),
                            ('acc_cranes', dict(size=0.24, at=((0.25, 0.85, 2.05, 0.4), (-0.15, -0.95, 1.75, -0.6), (0.45, -0.70, 2.30, 1.2))))])

CAST['Flint'] = ga_cast('Flint', 219, iris='#B07A2A', arm_l=ARM_DOWN, arm_r=w_mirror(ARM_DOWN),
                        face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.14, m_h=0.04, m_tc=0.04, m_dip=0.05, m_depth=0.06, m_back=0.5,
                                  teeth_n=0, tongue=None),
                        ear=dict(pos=(-0.04, 0.44, -0.02), dir=(0.0, 1.0, -0.08), L=0.44, W=0.16),
                        eyes=dict(R=0.115, lid=0.38, lid_tilt=0.05, glow=0.2),
                        body=dict(curl_n=240, curl_r=(0.06, 0.095), torso_n=130),
                        acc=[('acc_ram_horns', dict(color='#A08566', dark='#5E4A38', metal=0.0, rough=0.62, r0=0.31, R0=0.155, ridges=30, turns=1.45)),
                             ('acc_brows', dict(color='#F4F0E8', gz=0.30, tilt=-0.15, L=0.26, r=0.055, wool=True, puff=1.25, off=0.12)),
                             ('acc_beard', dict(color='#F2EEE6', shade='#D2CABE', x0=0.44, z0=-0.48, L=0.40, W=0.17, mustache=False, n=70)),
                             ('acc_shag', dict()),
                             ('acc_satchel', dict(side='L', color='#7A4A2A', strap='#5A3418', content='letters'))])

CAST['Pip'] = ga_cast('Pip', 220, iris='#4A2A1A', arm_l=ARM_WAVE, arm_r=w_mirror(ARM_DOWN),
                      head=dict(k=1.12),
                      skin=dict(muzzle='#3A343C', nose='#0E0C0E', lip='#5A3A44', earin='#C86A80', hoof='#1A161A', limb='#26222A',
                                blush='#E06080', blush_k=0.35),
                      face=dict(m_w=0.20, m_h=0.16, teeth_n=0, tongue='in'),
                      ear=dict(L=0.44, W=0.17),
                      eyes=dict(R=0.15, rim='#0E0A0C', glow=0.5),
                      body=dict(curl_n=220, curl_r=(0.05, 0.08)),
                      acc=[('acc_scarf', dict(color='#E5302A', knot=0.4)), ('acc_bell', dict())])
CAST['Pip']['scale'] = 0.88
# Pip stands smaller, so his cameras aim lower to frame him like the rest of the cast
GA_PZ['Pip'] = 1.32
GA_ZC['Pip'] = 1.30

GAME_DROP.update({'Blaze': (' Hull',), 'Lyra': (' Spray ',), 'Rimewing': (' Aurora ',), 'Kumo': (' Cranes',)})
# (not Weaver: his horns are dark on dark, and the cut costs his phone copy its budget)
GLB_SPLIT.update({'Blaze': (' Jacket', ' Sleeves', ' Horns'), 'Rally': (' Skirt',), 'Cinder': (' Horns',), 'Rimewing': (' Horns',),
                  'Flint': (' Horns',)})
GLB_KEEP = tuple(sorted(set(GLB_KEEP + (' Chart bars', ' Chart line', ' Racket strings', ' Lyre strings', ' Constellation threads',
                                        ' Chain stars', ' Brow moon', ' Cloak moons'))))
