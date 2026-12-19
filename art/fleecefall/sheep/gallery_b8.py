# ---- part 34: the gallery pilots, batch 8: numbers 91 to 100 of Fred's hundred-character
# gallery, the islanders and the cosmic legends. Load after gallery.py, gallery_b2.py to
# gallery_b7.py and lowfold.py: it builds on their helpers and on their export. Wool, face and
# accent colours come from fleecefall/src/models.js (sheepLooks); pale wools run a little deeper
# here so that they keep their colour under the stage's bright key.

ga_add(8, [('Postie', 'postie', '#FFF0DC', '#F7D9BC', '#FFD23F'),
           ('Brine', 'brine', '#FFF4E6', '#F7D9BC', '#A0603A'),
           ('Azulejo', 'azulejo', '#FFF4E6', '#F0B93A', '#2A5AC8'),
           ('Kepler', 'kepler', '#FFF0D4', '#F7D9BC', '#C8963A'),
           ('Orbit', 'orbit', '#FFF4E6', '#2A2E3A', '#FFC830'),
           ('Urze', 'urze', '#E8DCC8', '#D8CCBC', '#C8B08A'),
           ('Bram', 'bram', '#F0E6D8', '#2A2228', '#4A3A30'),
           ('Saffron', 'saffron', '#B8703A', '#C88A5A', '#4A80D8'),
           ('Onyx', 'onyx', '#241E22', '#1E1A1E', '#3A2E28'),
           ('Astral', 'astral', '#8FD8FF', '#1E1A4A', '#F2C640')])


# ---- Postie

POSTIE_CAP = (-0.20, 0.06, 1.0)


def acc_postal_cap(ctx, tilt=POSTIE_CAP, c0=0.50, off=0.035, band_h=0.085, h=0.25, R=1.28, rise=0.080, peak=0.25, navy='#2B3A8C',
                   band='#5A3423', gold='#F2C640', name='Cap'):
    """Postie: a postal cap: a brown leather band round the head, a soft navy crown that swells
    out over the band and stands a little higher at the front, a short navy peak, a gold button
    at each end of the band, and on the front of the crown a pair of gold wings about a round
    boss. Keeps ctx['cap'] = at(th, t, extra): the point on the crown at the angle th round it
    (0 the front) and the height t (0 the band's top, 1 the middle of the top)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    f = Vector((1, 0, 0)); f = (f - n*f.dot(n)).normalized(); l = n.cross(f).normalized()
    nth = 72
    ths = [TAU*k/nth for k in range(nth)]
    rim = ga_head_ring(ctx, n, c0, off, ths)
    cen = sum(rim, Vector())/nth
    z0 = max((p - cen).dot(n) for p in rim)
    Rb = sum(((p - cen) - n*(p - cen).dot(n)).length for p in rim)/nth

    def prof(t):
        if t <= 0.55:
            s = t/0.55
            return 1.03 + (R - 1.03)*s**0.9, h*0.80*s
        s = (t - 0.55)/0.45
        return R*math.cos(0.5*math.pi*s)**0.35, h*0.80 + h*0.20*math.sin(0.5*math.pi*s)

    def at(th, t, ex=0.0):
        rr, zz = prof(t)
        w = min(1.0, t/0.55)
        return cen + n*(z0 + band_h + zz + rise*math.cos(th)*w*(rr/R)) + (f*math.cos(th) + l*math.sin(th))*(Rb*rr + ex)
    rings = [[p - n*0.025 for p in rim]]
    nb = 4
    for i in range(1, nb + 1):
        t = i/float(nb); g = min(1.0, t*2.2)
        rings.append([rim[k].lerp(cen + n*(z0 + band_h*t) + (f*math.cos(ths[k]) + l*math.sin(ths[k]))*Rb*1.03, g) for k in range(nth)])
    for i in range(1, 15):
        rings.append([at(th, i/15.0) for th in ths])
    bm = bmesh.new(); c_grid(bm, rings, at(0.0, 1.0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mn = c_add_bump(f2_mat(pfx + ' ' + name, navy, rough=0.58, sheen=0.4), scale=170.0, strength=0.10, dist=0.0012)
    f2_obj(pfx + ' ' + name, bm, [mn], H, coll)
    # the band and its buttons, and the boss of the wings
    bb = bmesh.new(); gb = bmesh.new()
    zb = z0 + band_h*0.56
    loop = [cen + n*zb + (f*math.cos(th) + l*math.sin(th))*(Rb*1.03 + 0.008) for th in ths]
    ga_band(bb, loop + [loop[0]], [band_h*0.74]*(nth + 1), 0.012, n)
    for a in (-1.06, 1.06):
        o_ = f*math.cos(a) + l*math.sin(a)
        ga_dome(gb, cen + n*zb + o_*(Rb*1.03 + 0.018), o_, 0.032, seg=10, rows=5)
    t0 = 0.31
    Pb = at(0.0, t0, 0.016)
    ga_dome(gb, Pb, (f - n*0.20).normalized(), 0.052, flat=0.60, seg=14, rows=7)
    for b_ in (bb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' band', bb, [c_glossy(pfx + ' ' + name + ' band', band, rough=0.38, coat=0.4)], H, coll)
    mg = c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.24, metal=0.9, coat=0.4)
    f2_obj(pfx + ' ' + name + ' gold', gb, [mg], H, coll)
    # the wings: three feathers a side, laid on the crown

    def place(u, v):
        return at(u/(Rb*1.17), t0 + v/(h*1.50), 0.012)
    wb = bmesh.new()
    for s in (1, -1):
        for (Lf, wd, a) in ((0.205, 0.064, 0.36), (0.170, 0.056, 0.10), (0.128, 0.050, -0.16)):
            d = 0.040 + Lf*0.5
            poly = ga_xf2(c_poly('round', rx=Lf*0.5, ry=wd*0.5)[::2], 1.0, a if s > 0 else math.pi - a, s*d*math.cos(a), d*math.sin(a))
            ga_decal(wb, poly, place, rings=2, out=lambda c: c - cen)
    ow = f2_obj(pfx + ' ' + name + ' wings', wb, [mg], H, coll)
    sw = ow.modifiers.new('solid', 'SOLIDIFY'); sw.thickness = 0.016; sw.offset = 1.0
    # the peak
    pb = bmesh.new(); rows = []
    for i in range(5):
        v = i/4.0
        row = []
        for j in range(17):
            u = -1.0 + 2.0*j/16
            base = ga_head_ring(ctx, n, c0, off + 0.010, [u*0.95])[0]
            outw = base - cen; outw = outw - n*outw.dot(n); outw.normalize()
            row.append(base + outw*(peak*(1.0 - 0.55*abs(u)**2.6)*v) - n*(0.035*v + 0.055*v*v))
        rows.append(row)
    w_grid(pb, rows)
    bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
    op = f2_obj(pfx + ' ' + name + ' peak', pb, [c_glossy(pfx + ' ' + name + ' peak', w_mix(navy, '#000000', 0.25), rough=0.22, coat=0.8)], H, coll)
    sp = op.modifiers.new('solid', 'SOLIDIFY'); sp.thickness = 0.026
    ctx['cap'] = at


def acc_fringed_scarf(ctx, color='#F5AC00', z=1.34, R=0.47, r=0.082, folds=2, knot=-2.3,
                      tails=((((-0.08, -0.30, 0.10), (-0.18, -0.60, 0.30), (-0.16, -0.86, 0.30), (-0.24, -1.08, 0.46)), 0.25, 1.3),
                             (((-0.14, -0.30, -0.04), (-0.28, -0.58, -0.04), (-0.26, -0.82, -0.14), (-0.34, -1.04, -0.08)), 0.23, -1.2)),
                      fringe=(7, 0.085, 0.012), fringe_color=None, lite=False, name='Scarf', rough=0.62):
    """Postie: a scarf wound round the neck with its two long ends flying out on the wind
    (acc_wind_scarf), and a fringe of short strands at the end of each: (how many, their length,
    their thickness), in the scarf's colour or one of its own. `lite` makes each strand a plain
    four-sided peg, for the game, which takes fewer and fatter ones and keeps them whole."""
    acc_wind_scarf(ctx, color=color, tip=None, z=z, R=R, r=r, folds=folds, knot=knot, tails=tails, name=name, rough=rough)
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    for nm in (pfx + ' ' + name, pfx + ' ' + name + ' tip'):
        # little of the cloth's white sheen, which bleaches a yellow under the stage's key
        b = next(x for x in bpy.data.materials[nm].node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
        b.inputs['Sheen Weight'].default_value = 0.10
    lift = BP['lift']; nc = Vector(BP['neck_c'])
    K = Vector((nc.x + R*1.06*math.cos(knot), nc.y + R*1.04*math.sin(knot), z + lift - 0.03))
    bm = bmesh.new(); nf, Lf, rf = fringe
    for (keys, w, twist) in tails:
        path = catmull_open([K] + [K + Vector(o) for o in keys], 8)
        m = len(path)
        F = (path[-1] - path[0]).normalized()
        base = (Vector((0, 0, 1)) - F*F.z).normalized()
        we = ga_tail_widths(m, w, lead=0.14, end=0.16, end_k=0.55)[-1]
        Tg = (path[-1] - path[-2]).normalized()
        S = Quaternion(F, twist) @ base
        S = (S - Tg*S.dot(Tg)).normalized()
        for k in range(nf):
            u = -0.5 + (k + 0.5)/nf
            p0 = path[-1] + S*(we*u) - Tg*0.012
            d = (Tg + S*(0.40*u)).normalized()
            if lite:
                f2_sweep(bm, [p0, p0 + d*(Lf*0.5), p0 + d*Lf], [rf, rf, rf*0.8], ring=4, closed=False, caps=True)
            else:
                f2_sweep(bm, [p0, p0 + d*(Lf*0.5), p0 + d*Lf], [rf, rf, rf*0.8], ring=5, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name + ' fringe', bm, [f2_mat(pfx + ' ' + name + ' fringe', fringe_color or color, rough=rough, sheen=0.10)], root, coll)


def acc_postal_jacket(ctx, color='#2B3A8C', gold='#F2C640', pipe='#FFC81E', hem_z=0.72, top_z=1.40, pad=0.12, flare=0.085, sleeve_r=0.150,
                      col_ph=0.19, rows_z=(0.90, 1.04, 1.18), flap=0.40, button_seg=(12, 6), name='Jacket'):
    """Postie: a navy double-breasted jacket: a line where its front closes on the pilot's left,
    two columns of gold buttons, yellow piping round the hem and two rings of it on each deep
    cuff. button_seg is how finely a button is built (round, across)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mw = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.60, sheen=0.45), scale=200.0, strength=0.08, dist=0.001)
    mg = c_glossy(pfx + ' ' + name + ' button', gold, rough=0.22, metal=0.9, coat=0.4)
    mp = f2_mat(pfx + ' ' + name + ' piping', pipe, rough=0.5, sheen=0.4)
    o, radii, spt = ga_shell(ctx, name, [mw], hem_z, top_z, pad=pad, flare=flare, rows=28, cols=108)
    ends = ga_sleeves(ctx, name + ' sleeves', [mw], r=sleeve_r, taper=0.06, cut=1, ring=24)
    tb = bmesh.new(); bb = bmesh.new(); cb = bmesh.new(); yb = bmesh.new()
    zs = [hem_z + 0.01 + (top_z - hem_z - 0.02)*k/20.0 for k in range(21)]
    f2_sweep(tb, [spt(z, flap - 0.20*max(0.0, (z - 1.10)/(top_z - 1.10))**2, 0.010, lift) for z in zs], [0.013]*21, ring=8, closed=False,
             caps=True)
    f2_sweep(tb, [spt(top_z + 0.016, TAU*k/60, 0.012, lift) for k in range(60)], [0.036]*60, ring=10, closed=True, caps=False)
    f2_sweep(yb, [spt(hem_z + 0.006, TAU*k/72, 0.008, lift) for k in range(72)], [0.019]*72, ring=8, closed=True, caps=False)
    for s in (1, -1):
        for z in rows_z:
            P = spt(z, s*col_ph, 0.012, lift)
            ga_dome(bb, P, Vector((P.x - C0.x, P.y - C0.y, 0.30*(P.z - lift - C0.z))).normalized(), 0.040, seg=button_seg[0], rows=button_seg[1])
    for side in ('L', 'R'):
        end, dv, rr = ends[side]
        f2_sweep(cb, [end - dv*0.135, end - dv*0.125, end - dv*0.06, end, end + dv*0.008], [rr*1.02, rr*1.17, rr*1.20, rr*1.20, rr*1.05],
                 ring=24, closed=False, caps=True)
        e1 = Vector((0, 0, 1)) - dv*dv.z
        e1 = e1.normalized() if e1.length > 1e-3 else dv.orthogonal().normalized()
        e2 = dv.cross(e1)
        for d_ in (0.118, 0.022):
            f2_sweep(yb, [end - dv*d_ + (e1*math.cos(TAU*k/28) + e2*math.sin(TAU*k/28))*rr*1.215 for k in range(28)], [0.014]*28, ring=6,
                     closed=True, caps=False)
        ga_dome(bb, end - dv*0.070 + e1*rr*1.21, e1, 0.026, seg=max(6, button_seg[0] - 2), rows=max(3, button_seg[1] - 1))
    for b_, tag, m in ((tb, ' trim', mw), (cb, ' cuffs', mw), (bb, ' buttons', mg), (yb, ' piping', mp)):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)


def acc_mailbag(ctx, side='R', color='#D8232F', dark='#B01822', gold='#F2C640', paper='#FFF6E2', stamps=('#3F7BFF', '#E8333C', '#2FB673'),
                W=0.46, Hh=0.34, D=0.16, z=0.86, ph=None, pad=0.17, name='Mailbag'):
    """Postie: a red mailbag on one hip, its strap across the chest from the other shoulder: a
    flap held down by two straps with square gold buckles, and three letters standing out of
    its top, each with a stamp in its corner."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    s = 1 if side == 'L' else -1
    ph = s*0.92 if ph is None else ph
    radii, spt = c_coat_shape(BP, 0.50, 1.40, pad + D*0.5, 0.0, 2.4, 0.80)
    P = spt(z, ph, 0.0, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
    U = Vector((0, 0, 1)).cross(Wn).normalized(); V = Vector((0, 0, 1))
    bb = bmesh.new(); fb = bmesh.new(); kb = bmesh.new(); sb = bmesh.new(); xb = bmesh.new(); tb = bmesh.new()
    c_prism(bb, c_poly('rrect', w=W*0.5, h=Hh*0.5, r=0.07), D, P, U, V, Wn, bevel=0.024, seg=2)
    flap = ga_round_poly([(-W*0.5, 0.02), (W*0.5, 0.02), (W*0.5, -Hh*0.34), (W*0.20, -Hh*0.50), (-W*0.20, -Hh*0.50), (-W*0.5, -Hh*0.34)], 2)
    Pf = P + Wn*(D*0.5 + 0.012) + V*(Hh*0.5 - 0.02)
    c_prism(fb, flap, 0.022, Pf, U, V, Wn, bevel=0.006)
    for sg in (1, -1):
        Ps = Pf + U*(sg*W*0.24) + V*(-Hh*0.40) + Wn*0.014
        c_prism(fb, c_poly('rrect', w=0.026, h=0.075, r=0.008), 0.012, Ps, U, V, Wn, bevel=0.003)
        Pk = Ps + V*(-0.030) + Wn*0.010
        poly = c_poly('rrect', w=0.040, h=0.034, r=0.010)
        f2_sweep(kb, [Pk + U*x + V*y for x, y in poly], [0.010]*len(poly), ring=6, closed=True, caps=False)
        f2_sweep(kb, [Pk + V*0.030, Pk - V*0.006 + Wn*0.004], [0.007]*2, ring=5, closed=False, caps=True)
    keys = [(z + Hh*0.4, ph - s*0.10), (1.18, ph*0.55), (1.40, -s*0.55), (1.42, -s*1.40), (1.22, -s*2.3), (z + Hh*0.4, ph + s*1.0 - s*TAU)]
    pts, nrms = ga_surface_path(ctx, keys, pad=pad)
    ga_strap(sb, pts, nrms, 0.060, 0.02)
    for k, (dx, ang, up) in enumerate(((-0.130, 0.42, 0.085), (0.010, -0.06, 0.120), (0.135, -0.50, 0.070))):
        Ue = (U*math.cos(ang) + V*math.sin(ang)); Ve = (V*math.cos(ang) - U*math.sin(ang))
        Ce = P + U*dx + V*(Hh*0.5 + up) - Wn*(0.030 - 0.030*k)
        c_prism(xb, c_poly('rrect', w=0.112, h=0.078, r=0.008), 0.012, Ce, Ue, Ve, Wn, bevel=0.002)
        ga_prism_m(tb, c_poly('rrect', w=0.026, h=0.031, r=0.004), 0.006, Ce + Ue*0.066 + Ve*0.030 + Wn*0.008, Ue, Ve, Wn, mi=k % len(stamps))
    for b_ in (bb, fb, kb, sb, xb, tb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    ml = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.50, sheen=0.3, coat=0.25), scale=90.0, strength=0.20, dist=0.002)
    f2_obj(pfx + ' ' + name, bb, [ml], root, coll)
    f2_obj(pfx + ' ' + name + ' flap', fb, [f2_mat(pfx + ' ' + name + ' flap', dark, rough=0.5, sheen=0.3, coat=0.25)], root, coll)
    f2_obj(pfx + ' ' + name + ' strap', sb, [f2_mat(pfx + ' ' + name + ' strap', dark, rough=0.55, sheen=0.3)], root, coll)
    f2_obj(pfx + ' ' + name + ' buckles', kb, [c_glossy(pfx + ' ' + name + ' buckle', gold, rough=0.2, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' Letters', xb, [f2_mat(pfx + ' Letter', paper, rough=0.7, sheen=0.3)], root, coll)
    f2_obj(pfx + ' Stamps', tb, [f2_mat(pfx + ' Stamp %d' % k, c, rough=0.55) for k, c in enumerate(stamps)], root, coll)


def acc_love_letter(ctx, hand='L', W=0.36, Hh=0.25, face=(0.92, 0.10, 0.28), roll=0.26, at=(0.10, 0.46), paper='#FFF6E2', edge='#E2C9A0',
                    heart='#E8243C', name='Love letter'):
    """Postie: a love letter held up in one hoof: a cream envelope seen from its back, the two
    edges of its flap meeting under a red heart seal. `at` is where its middle lies from the
    hoof, across and up, in units of its width and height."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    s = 1 if hand == 'L' else -1
    hc = ga_hand(ctx, hand)[0]
    Nn = Vector((face[0], s*face[1], face[2])).normalized()
    Zv = Vector((0, 0, 1)); Vv = (Zv - Nn*Zv.dot(Nn)).normalized(); Uu = Vv.cross(Nn).normalized()
    if Uu.y*s < 0:
        Uu = -Uu
    q = Quaternion(Nn, s*roll); Uu = q @ Uu; Vv = q @ Vv
    C = hc + Uu*(W*at[0]) + Vv*(Hh*at[1]) + Nn*0.035
    pb = bmesh.new(); lb = bmesh.new(); hb = bmesh.new()
    c_prism(pb, c_poly('rrect', w=W*0.5, h=Hh*0.5, r=0.014), 0.018, C, Uu, Vv, Nn, bevel=0.004)
    x0, y0, yc = W*0.5 - 0.016, Hh*0.5 - 0.014, -Hh*0.10
    f2_sweep(lb, [C + Uu*(-x0) + Vv*y0 + Nn*0.010, C + Vv*yc + Nn*0.012, C + Uu*x0 + Vv*y0 + Nn*0.010], [0.0065]*3, ring=5, closed=False,
             caps=True)
    for sg in (1, -1):
        f2_sweep(lb, [C + Uu*(sg*x0) - Vv*y0 + Nn*0.010, C + Uu*(sg*x0*0.30) + Vv*(yc - Hh*0.10) + Nn*0.011], [0.0050]*2, ring=5, closed=False,
                 caps=True)
    ga_prism_m(hb, [(x*0.066, y*0.066) for x, y in c_poly('heart')[::2]], 0.024, C + Vv*(yc + 0.012) + Nn*0.018, Uu, Vv, Nn, bevel=0.007)
    for b_ in (pb, lb, hb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, pb, [f2_mat(pfx + ' ' + name, paper, rough=0.7, sheen=0.3)], root, coll)
    f2_obj(pfx + ' ' + name + ' folds', lb, [f2_mat(pfx + ' ' + name + ' fold', edge, rough=0.7)], root, coll)
    f2_obj(pfx + ' ' + name + ' heart', hb, [c_glossy(pfx + ' ' + name + ' heart', heart, rough=0.20, coat=0.8, emit=heart, es=0.15)], root, coll)


def acc_paper_plane(ctx, yaw=0.25, pitch=5.0, roll=22.0, L=1.90, ahead=1.00, W=0.62, keel=0.18, dihedral=0.05, drop=0.012, paper='#FFFDF4',
                    shade='#CBB8EE', ink='#8A5CE0', red='#E8333C', blue='#2F6BE8', name='Paper plane'):
    """Postie: the paper plane the pilot rides, for the stills: a dart folded from one sheet, two
    wings from a long nose and a keel folded down between them, pale lilac underneath and in
    the fold, a border of red and blue airmail stripes along both long edges, two fold lines
    and a few printed dashes on one wing. It flies across the picture toward the pilot's left, like
    a board under a surfer: its nose turned `yaw` toward the camera and `pitch` degrees down, and
    rolled `roll` degrees toward the camera so that the tops of both wings show from the front,
    with the keel under them. Both hooves stand on the fold, `ahead` back from the nose."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    Dv = Vector((math.sin(yaw), math.cos(yaw), -math.sin(math.radians(pitch)))).normalized()
    Up0 = (Vector((0, 0, 1)) - Dv*Dv.z).normalized()
    Xc = Dv.cross(Up0).normalized()
    Up = (Up0*math.cos(math.radians(roll)) + Xc*math.sin(math.radians(roll))).normalized()
    Sd = Up.cross(Dv).normalized()
    O = Vector((BP['foot_dx'], 0.0, lift - drop)) - Dv*(L - ahead)

    def P(u, v, w=0.0):
        return O + Dv*u + Sd*v + Up*w
    bm = bmesh.new()

    def tri(a, b, c, mi):
        f = bm.faces.new([bm.verts.new(a), bm.verts.new(b), bm.verts.new(c)]); f.material_index = mi; f.smooth = False
        return f
    for sg in (1, -1):
        f = tri(P(0.0, sg*W, dihedral), P(0.0, sg*0.085, 0.0), P(L, 0.0, 0.0), 0)
        if f.normal.dot(Up) < 0:
            f.normal_flip()
        f = tri(P(0.0, sg*0.085, 0.0), P(0.0, 0.0, -keel), P(L, 0.0, 0.0), 1)
        if f.normal.dot(Sd*sg) < 0:
            f.normal_flip()
    o = f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' ' + name, paper, rough=0.7, sheen=0.2), f2_mat(pfx + ' ' + name + ' under', shade, rough=0.7, sheen=0.2)],
               root, coll, smooth=False)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.014; sm.offset = -1.0; sm.material_offset = 1
    cf = 0.085; beta = dihedral/(W - cf)

    def on(u, v, off=0.005):
        """A point just over a wing's top. What is printed lies in three layers, the fold lines
        lowest, the dashes over them and the stripes on top: in one layer their faces shared a
        plane where they cross, and a renderer may draw either face there."""
        return P(u, v, beta*(abs(v) - cf*(1.0 - u/L)) + off)

    def quad(b_, pts, mi=0):
        f = b_.faces.new([b_.verts.new(p) for p in pts]); f.material_index = mi; f.smooth = False
        f.normal_update()
        if f.normal.dot(Up) < 0:
            f.normal_flip()
    ib = bmesh.new(); sb = bmesh.new()
    for k in range(6):
        u0 = 0.16 + 0.085*k; v0 = -(0.17 + 0.006*k); dv = -0.125*(1.0 - u0/L)
        quad(ib, [on(u0, v0), on(u0 + 0.030, v0), on(u0 + 0.078, v0 + dv), on(u0 + 0.048, v0 + dv)])
    ln = math.hypot(L, W); ns_ = 18; bw = 0.070
    for sg in (1, -1):
        nx, ny = -W/ln, -sg*L/ln

        def E(t, d, sg=sg, nx=nx, ny=ny):
            return on(L*t + nx*d, sg*W*(1.0 - t) + ny*d, 0.007)
        for k in range(ns_):
            t0 = 0.035 + 0.86*(k + 0.10)/ns_; t1 = 0.035 + 0.86*(k + 0.60)/ns_; sl = 0.86*0.30/ns_
            quad(sb, [E(t0, 0.012), E(t1, 0.012), E(t1 + sl, 0.012 + bw), E(t0 + sl, 0.012 + bw)], k % 2)
        # two fold lines from the nose
        for fv in (0.36, 0.66):
            quad(ib, [on(0.02, sg*(W*fv - 0.007), 0.003), on(0.02, sg*(W*fv + 0.007), 0.003), on(L*0.93, sg*(W*fv*0.07 + 0.004), 0.003),
                      on(L*0.93, sg*(W*fv*0.07 - 0.004), 0.003)], 1)
    f2_obj(pfx + ' ' + name + ' print', ib, [f2_mat(pfx + ' ' + name + ' ink', ink, rough=0.6), f2_mat(pfx + ' ' + name + ' fold', shade, rough=0.7)],
           root, coll, smooth=False)
    f2_obj(pfx + ' ' + name + ' stripes', sb, [f2_mat(pfx + ' ' + name + ' red', red, rough=0.6), f2_mat(pfx + ' ' + name + ' blue', blue, rough=0.6)],
           root, coll, smooth=False)


ARM_LETTER_L = [(0.02, 0.40, 1.24), (0.22, 0.64, 1.34), (0.40, 0.72, 1.60)]
ARM_BAG_R = [(0.02, -0.40, 1.22), (-0.04, -0.70, 1.06), (-0.12, -0.78, 0.86)]

CAST['Postie'] = ga_cast('Postie', 271, iris='#4A2A14', arm_l=ARM_LETTER_L, arm_r=ARM_BAG_R, crown=False, backwool=False,
                         body=dict(lift=0.40),
                         skin=dict(blush='#F2707E', blush_k=0.9),
                         face=dict(m_dir=(1.0, 0.0, -0.46), m_w=0.25, m_h=0.24, teeth_n=6, tongue='in'),
                         ear=dict(pos=(-0.02, 0.44, -0.04), dir=(0.02, 1.0, -0.20), L=0.64, W=0.19),
                         eyes=dict(R=0.142, closed=('L',), iris_ang=0.86, pupil_ang=0.52),
                         keep=ga_closed_keep(0.72, 1.40),
                         acc=[('ga_head_curls', dict(name='Hair', n=320, r=(0.065, 0.092), seed=271, pal=GA_CREAM,
                                                     keep=ga_hat_band(POSTIE_CAP, -0.32, 0.50, front=0.30, fringe=0.26))),
                              ('acc_postal_cap', dict()),
                              ('acc_freckles', dict(color='#E08A6A', n=5, gz=-0.03, size=0.013)),
                              ('acc_postal_jacket', dict()),
                              ('acc_fringed_scarf', dict()),
                              ('acc_mailbag', dict(side='R')),
                              ('acc_love_letter', dict(hand='L')),
                              ('ga_leg_wool', dict()),
                              ('acc_paper_plane', dict())])
CAST['Postie']['wool'] = GA_CREAM



# ---- Captain Brine

BRINE_HAT = (-0.10, -0.20, 1.0)
GA_MINT = ['#8FE6C0', '#A6EECE', '#78DCB0', '#B8F2D8']


def ga_plume_arcs(fb, base, up, S, Bn, feathers, m=10, ring=8, flat=0.50):
    """Feathers as fat, flattened arcs that rise from `base` along `up` and curl over toward S
    (Tambor's plume, Captain Brine's): each is (the angle it starts at, how far it curls over,
    its length, its width), and takes its own material index."""
    for j, (a0, curl, L, w0) in enumerate(feathers):
        p = base + Bn*((j - 0.5*(len(feathers) - 1))*0.014)
        rows_ = []
        for k in range(m + 1):
            t = k/float(m)
            a = a0 + curl*t**1.15
            Tg = up*math.cos(a) + S*math.sin(a)
            E = -up*math.sin(a) + S*math.cos(a)
            wd = w0*math.sin(math.pi*t**0.75)**0.8 + 0.012
            rows_.append([fb.verts.new(p + E*(math.cos(TAU*q/ring)*wd) + Bn*(math.sin(TAU*q/ring)*wd*flat)) for q in range(ring)])
            if k == 0:
                c0v = fb.verts.new(p - Tg*0.006)
            if k == m:
                c1v = fb.verts.new(p + Tg*0.008)
            p = p + Tg*(L/m)
        n0 = len(fb.faces)
        for ra, rb_ in zip(rows_[:-1], rows_[1:]):
            for q in range(ring):
                fb.faces.new((ra[q], ra[(q + 1) % ring], rb_[(q + 1) % ring], rb_[q]))
        for q in range(ring):
            fb.faces.new((c0v, rows_[0][(q + 1) % ring], rows_[0][q]))
            fb.faces.new((c1v, rows_[-1][q], rows_[-1][(q + 1) % ring]))
        fb.faces.ensure_lookup_table()
        for k in range(n0, len(fb.faces)):
            fb.faces[k].material_index = j


def acc_tricorn(ctx, tilt=BRINE_HAT, c0=0.56, off=0.045, h=0.25, front=(0.31, 0.11, 0.92, 1.40), back=(0.25, 0.0, 0.92, 1.32),
                corner=(0.44, 0.34, -0.24), sharp=5.0, lean=-0.30, navy='#222A68', gold='#F2C640',
                reds=('#C8141E', '#E02A30', '#A80E18', '#D41E28', '#B81620'),
                plume=((0.42, 2.30, 0.88, 0.170), (0.25, 2.15, 0.80, 0.155), (0.12, 2.00, 0.64, 0.135), (0.62, 2.20, 0.70, 0.125),
                       (-0.08, 1.80, 0.44, 0.110)), plume_at=(0.95, 0.12, 0.07), name='Tricorn'):
    """Captain Brine: a navy pirate's hat: a low round crown, and a wide brim turned up against
    it in two great flaps, front and back, that run out into a corner over each ear; the front
    flap rises to a peak over the brow (`lean` radians round toward the pilot's left), and the whole
    edge is bound in gold. On its left a great red plume, five fat feathers in reds of their own,
    pinned to the outside of the front flap by a gold button (plume_at is the angle round from
    the front, how far up the flap, and how far out), that rise and curl over to the side. A flap is (its reach, what
    its peak adds, the angle it leaves the crown at, the angle it ends at, in radians); corner
    is (its reach, the angle it leaves at, the angle it ends at); sharp is how tightly the
    corners are drawn out."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    f = Vector((1, 0, 0)); f = (f - n*f.dot(n)).normalized(); l = n.cross(f).normalized()
    nth = 96
    ths = [TAU*k/nth for k in range(nth)]
    rim = ga_head_ring(ctx, n, c0, off, ths)
    cen = sum(rim, Vector())/nth
    z0 = max((p - cen).dot(n) for p in rim)
    Rb = sum(((p - cen) - n*(p - cen).dot(n)).length for p in rim)/nth
    rings = [[p - n*0.02 for p in rim]]
    for i in range(1, 9):
        t = i/9.0
        circ = [cen + n*(z0 + h*math.sin(0.5*math.pi*t)) + (f*math.cos(th) + l*math.sin(th))*(Rb*1.02*math.cos(0.5*math.pi*t)**0.65) for th in ths]
        g = min(1.0, t*3.0)
        rings.append([rim[k].lerp(circ[k], g) for k in range(nth)])
    bm = bmesh.new(); c_grid(bm, rings, cen + n*(z0 + h))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mn = c_add_bump(f2_mat(pfx + ' ' + name, navy, rough=0.60, sheen=0.15), scale=170.0, strength=0.10, dist=0.0012)
    f2_obj(pfx + ' ' + name, bm, [mn], H, coll)
    # the brim: two flaps and two corners
    nv = 9; rows = [[] for _ in range(nv + 1)]
    for j in range(nth + 1):
        a = ths[j % nth]
        ks = abs(math.sin(a))**sharp
        ca = math.cos(a)
        fl = front if ca >= 0.0 else back
        pk = max(0.0, math.cos(a - lean))**3 if ca >= 0.0 else abs(ca)**3
        reach = (fl[0] + fl[1]*pk)*(1.0 - ks) + corner[0]*ks
        a0 = fl[2]*(1.0 - ks) + corner[1]*ks
        a1 = fl[3]*(1.0 - ks) + corner[2]*ks
        o_ = f*ca + l*math.sin(a)
        p = rim[j % nth] + o_*0.004
        rows[0].append(p)
        for i in range(1, nv + 1):
            ang = a0 + (a1 - a0)*((i - 0.5)/nv)
            p = p + (o_*math.cos(ang) + n*math.sin(ang))*(reach/nv)
            rows[i].append(p)
    brb = bmesh.new(); w_grid(brb, rows)
    bmesh.ops.recalc_face_normals(brb, faces=brb.faces[:])
    ob = f2_obj(pfx + ' ' + name + ' brim', brb, [mn], H, coll)
    sm = ob.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.026; sm.offset = 0.0
    # the plume, pinned to the outside of the front flap on the pilot's left by a gold button
    ja = int(round(plume_at[0]/TAU*nth)) % nth
    a = ths[ja]
    o_ = f*math.cos(a) + l*math.sin(a); t_ = l*math.cos(a) - f*math.sin(a)
    base = rows[max(1, min(nv, int(round(plume_at[1]*nv))))][ja] + o_*plume_at[2]
    up = (n*0.90 + o_*0.45).normalized()
    S = (t_*0.92 + o_*0.30).normalized(); S = (S - up*S.dot(up)).normalized(); Bn = up.cross(S).normalized()
    gb = bmesh.new()
    f2_sweep(gb, rows[nv][:-1], [0.021]*nth, ring=8, closed=True, caps=False)
    ga_dome(gb, base - up*0.03 - o_*0.02, o_, 0.050, flat=0.55, seg=14, rows=6)
    bmesh.ops.recalc_face_normals(gb, faces=gb.faces[:])
    f2_obj(pfx + ' ' + name + ' gold', gb, [c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.24, metal=0.9, coat=0.4)], H, coll)
    fb = bmesh.new()
    ga_plume_arcs(fb, base, up, S, Bn, plume, flat=0.40)
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' Plume', fb, [c_glossy(pfx + ' Plume %d' % k, c, rough=0.45, coat=0.0, emit=c, es=0.10) for k, c in enumerate(reds)], H, coll)

def acc_pirate_patch(ctx, side='R', color='#18161C', gx=0.185, gz=0.15, size=0.150, hair=0.135, name='Eye patch'):
    """Captain Brine: a black patch over one eye, a rounded shield of leather, on a thin strap
    that runs up across the brow under the hat and back past the ear, lying over the hair
    (`hair` above the head). The closed eye built under it is taken away."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    s = 1 if side == 'L' else -1
    ga_hide(ctx, 'Closed eye ' + side)
    poly = ga_round_poly([(-0.86, 0.60), (0.92, 0.72), (1.00, -0.14), (0.20, -0.96), (-0.80, -0.40)], 2)
    bm = bmesh.new()
    ga_face_decal(ctx, bm, [(s*x*size, y*size) for x, y in poly], s*gx, gz, off=0.018, rings=3)
    m = c_glossy(pfx + ' ' + name, color, rough=0.58, coat=0.12)
    o = f2_obj(pfx + ' ' + name, bm, [m], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.016; sm.offset = 1.0
    sb = bmesh.new()
    d0 = ga_face_pt(ctx, s*(gx - size*0.55), gz + size*0.55, 0.0)[0].normalized()
    d1 = Vector((0.58, -s*0.42, 0.70)).normalized()
    over = lambda t: 0.016 + (hair - 0.016)*min(1.0, t/0.26)**0.8
    f2_sweep(sb, catmull_open([ga_head_pt(ctx, d0.slerp(d1, k/9.0), over(k/9.0))[0] for k in range(10)], 4), [0.016]*37, ring=8, closed=False, caps=True)
    d0 = ga_face_pt(ctx, s*(gx + size*0.80), gz + size*0.25, 0.0)[0].normalized()
    d1 = Vector((0.10, s*0.96, 0.26)).normalized()
    f2_sweep(sb, catmull_open([ga_head_pt(ctx, d0.slerp(d1, k/7.0), over(k/7.0))[0] for k in range(8)], 4), [0.016]*29, ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' ' + name + ' strap', sb, [m], H, coll)


def acc_gold_tooth(ctx, at=0.055, gold='#F2C640', name='Gold tooth'):
    """Captain Brine: one of the upper teeth in gold: the tooth nearest `at` across the mouth
    (the pilot's left is positive) takes a gold material of its own."""
    pfx = ctx['pfx']
    o = bpy.data.objects.get(pfx + ' Teeth')
    if o is None:
        return
    me = o.data
    m = c_glossy(pfx + ' ' + name, gold, rough=0.18, metal=0.9, coat=0.5)
    if m.name not in [x.name for x in me.materials if x]:
        me.materials.append(m)
    mi = [x.name if x else '' for x in me.materials].index(m.name)
    bm = bmesh.new(); bm.from_mesh(me)
    best = None
    for comp in ga_islands(bm):
        c = sum((v.co for v in comp), Vector())/len(comp)
        if best is None or abs(c.y - at) < best[0]:
            best = (abs(c.y - at), comp)
    if best:
        for v in best[1]:
            for fc in v.link_faces:
                fc.material_index = mi
    bm.to_mesh(me); bm.free(); me.update()


def acc_braided_beard(ctx, color='#8FE6C0', shade='#5CC8A0', bead='#E8463C', seed=272, R=0.115,
                      keys=((0.42, 0.0, -0.62), (0.51, 0.0, -0.78), (0.51, 0.0, -0.96), (0.45, 0.0, -1.12)), bands=(0.26, 0.60, 0.92), tail=0.17,
                      name='Beard'):
    """Captain Brine: a great mint beard: a moustache that sweeps out over each cheek and curls
    up at its ends, a thick fringe of curls round the jaw, and down the chest a three-strand
    braid (keys are points in the head's own space) bound at three places by rings of red
    beads, ending in a loose tuft."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    rnd = random.Random(seed)
    acc_curl_mustache(ctx, color=color, shade=shade, L=0.34, r0=0.064, z0=-0.116, drop=0.115, curl=0.085, seed=seed, name='Moustache')
    specs = []
    for s in (1, -1):
        for k in range(8):
            a = s*(0.60 + 0.80*k/7.0)
            p, nrm = ga_head_pt(ctx, (0.62*math.cos(a), math.sin(a), -0.66), 0.035)
            specs.append((p, rnd.uniform(0.085, 0.110), 2))
    for k in range(18):
        t = rnd.random()
        specs.append((Vector((0.36 + 0.08*t + rnd.uniform(-0.02, 0.02), rnd.uniform(-1.0, 1.0)*0.25*(1.0 - 0.50*t), -0.585 - 0.12*t)), rnd.uniform(0.080, 0.110), 2))
    pal = lambda k, c, r: w_mix(color, shade, r.random()*0.5)
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal, seed, lump=0.18, freq=2.4), [M['wool']], H, coll)
    # the braid
    path = catmull_open([Vector(o) for o in keys], 14)
    Ls = [0.0]
    for i in range(1, len(path)):
        Ls.append(Ls[-1] + (path[i] - path[i - 1]).length)
    tot = Ls[-1]

    def along(sv):
        i = 1
        while i < len(path) - 1 and Ls[i] < sv:
            i += 1
        fr = (sv - Ls[i - 1])/max(1e-9, Ls[i] - Ls[i - 1])
        return path[i - 1].lerp(path[i], min(1.0, max(0.0, fr))), (path[i] - path[i - 1]).normalized()
    bm = bmesh.new(); kb = bmesh.new()
    k = 0; sv = R*0.35
    while sv < tot - R*0.3:
        p, Tg = along(sv)
        side = Tg.cross(Vector((1, 0, 0)))
        if side.length < 1e-3:
            side = Tg.orthogonal()
        side.normalize()
        sc = 1.0 - 0.34*(sv/tot)
        sg = 1 if k % 2 == 0 else -1
        A = (Tg*math.cos(0.62) + side*(sg*math.sin(0.62))).normalized()
        Bv = A.cross(side).normalized()
        f2_superell(bm, p + side*(sg*R*0.30*sc), A, side, Bv, (R*0.95*sc, R*0.55*sc, R*0.62*sc), e=(0.9, 0.9, 0.9), seg=18, rings=10)
        sv += R*0.95*sc; k += 1
    tip, Tl = along(tot)
    for (dy, dx, tw) in ((0.0, 0.0, 0.0), (0.06, 0.03, 1.2), (-0.055, 0.035, 2.4)):
        ks = [tip, tip + Tl*(tail*0.4) + Vector((dx*0.5, dy*0.6, 0.0)), tip + Tl*(tail*0.8) + Vector((dx, dy, 0.0)),
              tip + Tl*tail + Vector((dx + 0.04*math.cos(tw), dy + 0.05*math.sin(tw), 0.03))]
        pth = catmull_open(ks, 6); m_ = len(pth)
        f2_sweep(bm, pth, [R*0.50*(1.0 - 0.72*(j/(m_ - 1.0))**1.3) + 0.008 for j in range(m_)], ring=12, closed=False, caps=True)
    for b_ in bands:
        p, Tg = along(tot*b_)
        sc = 1.0 - 0.34*b_
        e1 = Tg.cross(Vector((1, 0, 0)))
        e1 = e1.normalized() if e1.length > 1e-3 else Tg.orthogonal().normalized()
        e2 = Tg.cross(e1)
        for q in range(9):
            a = TAU*q/9.0
            bmesh.ops.create_uvsphere(kb, u_segments=10, v_segments=6, radius=0.036,
                                      matrix=Matrix.Translation(p + (e1*math.cos(a)*1.25 + e2*math.sin(a)*0.72)*(R*0.70*sc)))
    for b_ in (bm, kb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mh = c_add_bump(f2_mat(pfx + ' ' + name + ' braid', color, rough=0.50, sheen=0.5, coat=0.10, coat_r=0.35), scale=60.0, strength=0.14, dist=0.002)
    f2_obj(pfx + ' ' + name + ' braid', bm, [mh], H, coll)
    f2_obj(pfx + ' ' + name + ' beads', kb, [c_glossy(pfx + ' ' + name + ' bead', bead, rough=0.18, coat=0.9)], H, coll)


def acc_striped_shirt(ctx, colors=('#FBF7EE', '#27306E'), hem_z=0.60, top_z=1.40, pad=0.095, half=1.10, stripes=9, cols=28, name='Shirt'):
    """Captain Brine: the front of a sailor's striped shirt, seen in the opening of his coat: bands
    of faces in two colours (never a shader's stripes), one-sided, from hem to neck."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    radii, spt = c_coat_shape(BP, hem_z, top_z, pad, 0.0, 2.4, 0.80)
    nr = stripes*2
    rows = [[spt(hem_z + (top_z - hem_z)*i/nr, -half + 2.0*half*j/cols, 0.0, lift) for j in range(cols + 1)] for i in range(nr + 1)]
    bm = bmesh.new(); w_grid(bm, rows)
    bm.faces.ensure_lookup_table()
    for i in range(nr):
        for j in range(cols):
            fc = bm.faces[i*cols + j]
            fc.material_index = (i//2) % 2
            fc.normal_update()
            if fc.normal.x < 0:
                fc.normal_flip()
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' ' + name + ' %d' % k, c, rough=0.62, sheen=0.4) for k, c in enumerate(colors)], root, coll)


def acc_pirate_coat(ctx, color='#A80E1A', gold='#F2C640', hem_z=0.56, top_z=1.40, pad=0.135, flare=0.11, open_bot=0.62, open_top=0.46,
                    sleeve_r=0.155, buttons=(0.74, 0.92, 1.10), button_seg=(12, 6), name='Coat'):
    """Captain Brine: a captain's red coat worn open over the shirt: gold braid down both front
    edges, round the hem and the collar; three big gold buttons down each front; deep turned-back
    cuffs edged in gold, a button on each."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    oh = c_coat_open(hem_z, top_z, open_bot, open_top)
    mc = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.58, sheen=0.12), scale=170.0, strength=0.10, dist=0.001)
    mg = c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.25, metal=0.9, coat=0.3)
    o, radii, spt = ga_shell(ctx, name, [mc], hem_z, top_z, pad=pad, flare=flare, rows=28, cols=108, open_fn=oh)
    ends = ga_sleeves(ctx, name + ' sleeves', [mc], r=sleeve_r, taper=0.05, cut=1, ring=24)
    gb = bmesh.new(); cb = bmesh.new(); kb = bmesh.new()
    a0 = oh(hem_z); a1 = oh(top_z)
    f2_sweep(gb, [spt(hem_z + 0.008, a0 + (TAU - 2*a0)*k/72, 0.010, lift) for k in range(73)], [0.021]*73, ring=8, closed=False, caps=True)
    f2_sweep(cb, [spt(top_z + 0.014, a1 + (TAU - 2*a1)*k/60, 0.016, lift) for k in range(61)], [0.050]*61, ring=10, closed=False, caps=True)
    f2_sweep(gb, [spt(top_z + 0.050, a1 + (TAU - 2*a1)*k/60, 0.040, lift) for k in range(61)], [0.013]*61, ring=6, closed=False, caps=True)
    zs = [hem_z + 0.01 + (top_z - hem_z - 0.01)*k/22.0 for k in range(23)]
    for s in (1, -1):
        f2_sweep(gb, [spt(z, s*oh(z), 0.012, lift) for z in zs], [0.021]*23, ring=8, closed=False, caps=True)
        for z in buttons:
            P = spt(z, s*(oh(z) + 0.19), 0.014, lift)
            ga_dome(kb, P, Vector((P.x - C0.x, P.y - C0.y, 0.30*(P.z - lift - C0.z))).normalized(), 0.046, seg=button_seg[0], rows=button_seg[1])
    for side in ('L', 'R'):
        end, dv, rr = ends[side]
        f2_sweep(cb, [end - dv*0.170, end - dv*0.160, end - dv*0.07, end, end + dv*0.008], [rr*1.02, rr*1.24, rr*1.30, rr*1.30, rr*1.08],
                 ring=24, closed=False, caps=True)
        e1 = Vector((0, 0, 1)) - dv*dv.z
        e1 = e1.normalized() if e1.length > 1e-3 else dv.orthogonal().normalized()
        e2 = dv.cross(e1)
        for d_, k_ in ((0.158, 1.25), (0.004, 1.31)):
            f2_sweep(gb, [end - dv*d_ + (e1*math.cos(TAU*k/28) + e2*math.sin(TAU*k/28))*rr*k_ for k in range(28)], [0.016]*28, ring=6,
                     closed=True, caps=False)
        ga_dome(kb, end - dv*0.080 + e1*rr*1.31, e1, 0.034, seg=max(6, button_seg[0] - 2), rows=max(3, button_seg[1] - 1))
    for b_, tag, m in ((gb, ' braid', mg), (cb, ' cuffs', mc), (kb, ' buttons', mg)):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)


def acc_spyglass(ctx, hand='R', axis=(0.70, -0.46, -0.28), L=0.86, grip=0.40, k=1.28, brass='#E6AE3C', dark='#9A6420', lens='#3FD8D0',
                 name='Spyglass'):
    """Captain Brine: a brass spyglass in one hoof, pointing out past the camera: three drawn
    tubes, each wider than the last, a dark ring at each joint, a flared rim and a teal lens.
    grip is where along it the hoof holds it."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    s = 1 if hand == 'L' else -1
    hc = ga_hand(ctx, hand)[0]
    D = Vector((axis[0], -s*axis[1], axis[2])).normalized()
    M4 = c_frame_m4(hc - D*(L*grip), D)
    bb = bmesh.new(); rb = bmesh.new(); lb = bmesh.new()
    prof = [(0.0, 0.0), (0.0, 0.034*k), (0.012, 0.040*k), (L*0.22, 0.040*k), (L*0.22, 0.052*k), (L*0.56, 0.052*k), (L*0.56, 0.068*k), (L*0.95, 0.070*k),
            (L*0.965, 0.086*k), (L, 0.086*k), (L, 0.066*k), (L - 0.03, 0.064*k), (L - 0.03, 0.0)]
    c_lathe(bb, prof, 28, M4)
    for (u, R_) in ((L*0.22, 0.054*k), (L*0.56, 0.070*k), (0.02, 0.042*k)):
        add_torus(rb, M4 @ Matrix.Translation(Vector((0, 0, u))), R_, 0.011*k, 28, 8)
    ga_dome(lb, M4 @ Vector((0, 0, L - 0.028)), D, 0.064*k, flat=0.30, seg=18, rows=8)
    for b_ in (bb, rb, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' ' + name, bb, [c_glossy(pfx + ' ' + name, brass, rough=0.22, metal=0.9, coat=0.4)], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' ' + name + ' rings', rb, [c_glossy(pfx + ' ' + name + ' ring', dark, rough=0.35, metal=0.8, coat=0.3)], root, coll)
    f2_obj(pfx + ' ' + name + ' lens', lb, [c_glossy(pfx + ' ' + name + ' lens', lens, rough=0.05, coat=1.0, emit=lens, es=0.5)], root, coll)


GA_GEMS = ('#FF3F8E', '#2FD27A', '#9B5DE5', '#3F9CFF', '#FF9F1C', '#FFD23F')


def ga_gem(bm, C, R, up=Vector((0, 0, 1)), mi=0, seg=8, turn=0.0):
    """A cut gem at C, R across its girdle: a table on top, a point below (flat faces)."""
    n0 = len(bm.faces)
    c_lathe(bm, [(-R*0.80, 0.0), (0.0, R), (R*0.34, R*0.62), (R*0.34, 0.0)], seg, c_frame_m4(C, up, Vector((math.cos(turn), math.sin(turn), 0.3))))
    bm.faces.ensure_lookup_table()
    for k in range(n0, len(bm.faces)):
        bm.faces[k].material_index = mi


def acc_treasure_chest(ctx, at=(0.34, 0.70), yaw=-0.55, W=0.48, Dp=0.34, Hh=0.26, lid_open=1.15, wood='#9A6232', dark='#6E4420',
                       gold='#F2C640', gems=GA_GEMS, sand='#F6DFAE', mound=(0.60, 0.16), seed=92, name='Chest'):
    """Captain Brine: a treasure chest beside him, for the stills: a wooden box banded and
    cornered in gold, with a lock plate; its barrel lid thrown open; heaped with cut gems in six
    colours and gold coins, and a few gems spilled in front of it. It stands level with his
    hooves on a low mound of sand heaped against his pedestal (mound is how far the sand
    reaches and how far down the stage floor lies)."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    rnd = random.Random(seed)
    U = Vector((-math.sin(yaw), math.cos(yaw), 0.0)); Fw = Vector((math.cos(yaw), math.sin(yaw), 0.0)); Z = Vector((0, 0, 1))
    O = Vector((at[0], at[1], 0.0))
    wb = bmesh.new(); gb = bmesh.new(); jb = bmesh.new(); cb = bmesh.new()
    # the box: its front in the plane U, Z, facing Fw
    c_prism(wb, c_poly('rrect', w=W*0.5, h=Hh*0.5, r=0.02), Dp, O + Z*(Hh*0.5), U, Z, Fw, bevel=0.012)
    # the straps stand a little proud of the bands they cross: at one depth their faces shared a plane, and a renderer may draw either face there
    for u in (-W*0.5 + 0.045, W*0.5 - 0.045):
        c_prism(gb, c_poly('rrect', w=0.036, h=Hh*0.5 + 0.008, r=0.008), Dp + 0.028, O + U*u + Z*(Hh*0.5), U, Z, Fw, bevel=0.006)
    c_prism(gb, c_poly('rrect', w=W*0.5 + 0.008, h=0.026, r=0.008), Dp + 0.020, O + Z*(Hh - 0.022), U, Z, Fw, bevel=0.006)
    c_prism(gb, c_poly('rrect', w=W*0.5 + 0.008, h=0.022, r=0.008), Dp + 0.020, O + Z*0.024, U, Z, Fw, bevel=0.006)
    c_prism(gb, c_poly('rrect', w=0.050, h=0.060, r=0.014), 0.022, O + Fw*(Dp*0.5 + 0.012) + Z*(Hh*0.62), U, Z, Fw, bevel=0.005)
    c_prism(wb, c_poly('round', rx=0.013, ry=0.020)[::4], 0.010, O + Fw*(Dp*0.5 + 0.026) + Z*(Hh*0.60), U, Z, Fw)
    # the lid: half a barrel, hinged on the back top edge and thrown back
    hinge = O - Fw*(Dp*0.5) + Z*Hh
    ca, sa = math.cos(lid_open), math.sin(lid_open)
    Lf = Fw*ca + Z*sa; Lz = -Fw*sa + Z*ca

    def lid(v, a, r):
        """A point of the lid: v across, a round its arc (0 the hinge edge, pi the front edge)."""
        return hinge + U*v + Lf*(Dp*0.5*(1.0 - math.cos(a))) + Lz*(r*math.sin(a))
    rows = [[lid(-W*0.5 + W*j/10.0, math.pi*i/12.0, Dp*0.40) for j in range(11)] for i in range(13)]
    lb = bmesh.new(); w_grid(lb, rows)
    for v in (-W*0.5, W*0.5):
        cv = lb.verts.new(hinge + U*v + Lf*(Dp*0.5))
        ring = [lb.verts.new(lid(v, math.pi*i/12.0, Dp*0.40)) for i in range(13)]
        for i in range(12):
            lb.faces.new((cv, ring[i], ring[i + 1]))
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    ol = f2_obj(pfx + ' ' + name + ' lid', lb, [f2_mat(pfx + ' ' + name + ' wood', wood, rough=0.6, coat=0.15)], root, coll)
    sl = ol.modifiers.new('solid', 'SOLIDIFY'); sl.thickness = 0.022; sl.offset = 0.0
    for v in (-W*0.5 + 0.045, W*0.5 - 0.045, 0.0):
        arc = [lid(v, math.pi*i/12.0, Dp*0.40 + 0.012) for i in range(13)]
        ga_band(gb, arc, [0.060 if v else 0.040]*13, 0.016, U)
    # the treasure
    top = O + Z*(Hh - 0.02)
    for k in range(26):
        u = rnd.uniform(-1.0, 1.0); w = rnd.uniform(-1.0, 1.0)
        hgt = 0.11*(1.0 - 0.55*(u*u + w*w)) + rnd.uniform(0.0, 0.03)
        C = top + U*(u*(W*0.5 - 0.07)) + Fw*(w*(Dp*0.5 - 0.06)) + Z*hgt
        up = Vector((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), 1.0)).normalized()
        if k % 3 == 2:
            ga_lathe_m(cb, [(0.0, 0.0), (0.0, 0.046), (0.012, 0.046), (0.012, 0.0)], 14, c_frame_m4(C, up), mi=0)
        else:
            ga_gem(jb, C, rnd.uniform(0.046, 0.066), up=up, mi=k % len(gems), turn=rnd.uniform(0.0, 3.0))
    for (u, d, R_, mi) in ((-0.30, 0.16, 0.058, 0), (-0.14, 0.24, 0.050, 3), (0.10, 0.20, 0.062, 2), (0.30, 0.13, 0.048, 4), (-0.02, 0.33, 0.044, 1)):
        ga_gem(jb, O + U*u + Fw*(Dp*0.5 + d) + Z*(R_*0.50), R_, up=Vector((rnd.uniform(-0.5, 0.5), rnd.uniform(-0.5, 0.5), 1.0)).normalized(), mi=mi,
               turn=rnd.uniform(0.0, 3.0))
    for b_ in (wb, gb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    bmesh.ops.recalc_face_normals(jb, faces=jb.faces[:])
    if mound:
        R_, dn = mound
        sb_ = bmesh.new()
        c_lathe(sb_, [(-dn, 0.0), (-dn, R_*1.10), (-dn*0.55, R_*0.96), (-dn*0.18, R_*0.82), (-0.012, R_*0.68), (0.006, R_*0.52), (0.008, 0.0)], 40,
                c_frame_m4(O + Fw*0.10 + U*0.04, Z))
        bmesh.ops.recalc_face_normals(sb_, faces=sb_.faces[:])
        f2_obj(pfx + ' ' + name + ' sand', sb_, [c_add_bump(f2_mat(pfx + ' ' + name + ' sand', sand, rough=0.85, sheen=0.2), scale=260.0, strength=0.22, dist=0.002)],
               root, coll)
    o = f2_obj(pfx + ' ' + name, wb, [f2_mat(pfx + ' ' + name + ' wood', wood, rough=0.6, coat=0.15)], root, coll); c_sharp(o, 40)
    o = f2_obj(pfx + ' ' + name + ' gold', gb, [c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.24, metal=0.9, coat=0.4)], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' ' + name + ' coins', cb, [c_glossy(pfx + ' ' + name + ' coin', gold, rough=0.20, metal=0.95, coat=0.4)], root, coll, smooth=False)
    f2_obj(pfx + ' ' + name + ' gems', jb, [c_glossy(pfx + ' ' + name + ' gem %d' % k, c, rough=0.06, coat=1.0, emit=c, es=0.35) for k, c in enumerate(gems)],
           root, coll, smooth=False)


ARM_SPY_R = [(0.02, -0.40, 1.22), (0.24, -0.62, 1.04), (0.46, -0.50, 0.98)]

CAST['Brine'] = ga_cast('Brine', 272, arm_l=ARM_HIP_L, arm_r=ARM_SPY_R, crown=False, backwool=False,
                        skin=dict(blush='#F2586A', blush_k=0.0),
                        face=dict(m_dir=(1.0, 0.0, -0.50), m_w=0.30, m_h=0.31, teeth_n=6, teeth_u=0.66, tooth_h=0.086, tongue='in'),
                        ear=dict(pos=(-0.02, 0.44, -0.02), dir=(0.04, 1.0, -0.14), L=0.66, W=0.20),
                        eyes=dict(closed=('L', 'R')),
                        keep=ga_closed_keep(0.60, 1.40),
                        acc=[('ga_head_curls', dict(name='Hair', n=320, r=(0.07, 0.10), seed=272, pal=GA_CREAM,
                                                    keep=ga_hat_band(BRINE_HAT, -0.32, 0.56, front=0.30, fringe=0.40))),
                             ('acc_tricorn', dict()),
                             ('acc_ram_horns', dict(base_dir=(-0.10, 0.76, 0.46), r0=0.21, R0=0.100, R1=0.034, ridges=10, color='#A0683A',
                                                    dark='#6E4424', metal=0.0, rough=0.45)),
                             ('acc_pirate_patch', dict(side='R')),
                             ('acc_cheek_marks', dict(color='#F2484E', n=3, gy=0.31, gz=-0.02, L=0.062, w=0.020)),
                             ('acc_gold_tooth', dict()),
                             ('acc_braided_beard', dict()),
                             ('acc_striped_shirt', dict()),
                             ('acc_pirate_coat', dict()),
                             ('acc_spyglass', dict(hand='R')),
                             ('ga_leg_wool', dict()),
                             ('acc_treasure_chest', dict())])
CAST['Brine']['wool'] = GA_CREAM


# ---- Azulejo

GA_TILE = ('#2447C8', '#7FA0F0', '#FBF7EE')
ARM_FADO_L = [(0.02, 0.40, 1.24), (0.36, 0.62, 1.10), (0.72, 0.40, 1.14)]
ARM_FADO_R = [(0.02, -0.40, 1.22), (0.38, -0.58, 0.98), (0.76, -0.16, 0.91)]


def acc_dull(ctx, names=(), sheen=0.10):
    """Take the pale sheen off cloth that a shared builder made (a strong red or yellow bleaches
    under the stage's key light): sets the sheen of this pilot's materials of those names."""
    for nm in names:
        m = bpy.data.materials.get(ctx['pfx'] + ' ' + nm)
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m else None
        if b is not None:
            b.inputs['Sheen Weight'].default_value = sheen


def ga_ring_poly(R, n=12, turn=0.0):
    """A round outline of n points."""
    return [(R*math.cos(turn + TAU*k/n), R*math.sin(turn + TAU*k/n)) for k in range(n)]


def ga_tile_flower(bms, mk, R, turn=0.0, n=5, m=6, rings=2, out=None):
    """A flower as it is painted on a blue-and-white tile, laid on a surface: n petals (into
    bms[0]), a paler heart (bms[1]) and a white eye (bms[2]), each a hair above the last.
    mk(level) gives the surface's place(u, v) at that level."""
    ga_decal(bms[0], ga_xf2(ga_rosette(n, 1.0, 0.50, m), R, turn), mk(0), rings, out)
    ga_decal(bms[1], ga_xf2(ga_rosette(n, 1.0, 0.36, max(3, m - 2)), R*0.54, turn + math.pi/n), mk(1), 1, out)
    ga_decal(bms[2], ga_ring_poly(R*0.17, 8), mk(2), 1, out)


def ga_tile_sprig(bm, mk, L, W, at=(0.0, 0.0), turn=0.0, pair=0.75, dots=2, m=12, out=None):
    """Two painted leaves that part from a point, with a few dots trailing off between them
    (the scrolls between a tile's flowers)."""
    for sg in (1, -1):
        ga_decal(bm, ga_xf2(ga_leaf_poly(L, W, m), 1.0, turn + sg*pair, at[0], at[1]), mk(0), 1, out)
    for k in range(dots):
        d = L*(0.50 + 0.42*k)
        ga_decal(bm, ga_xf2(ga_ring_poly(W*(0.30 - 0.07*k), 8), 1.0, 0.0, at[0] + d*math.cos(turn), at[1] + d*math.sin(turn)), mk(0), 1, out)


def acc_tile_curls(ctx, on=' Hair', blues=GA_TILE, off=0.012, lite=False, name='Tile paint',
                   motifs=(((0.44, 0.22, 0.87), 0.090, 0.2, 5), ((0.06, 0.66, 0.74), 0.085, 0.9, 6), ((0.14, 0.90, 0.26), 0.080, 0.4, 5),
                           ((0.12, -0.92, 0.10), 0.080, 1.1, 5), ((-0.10, 0.40, 0.92), 0.075, 0.6, 6)),
                   sprigs=(((0.30, 0.50, 0.82), 0.075, 2.3), ((0.10, 0.82, 0.52), 0.070, 1.2), ((0.16, 0.92, -0.06), 0.070, -1.4),
                           ((0.50, -0.02, 0.88), 0.065, 0.3), ((0.14, -0.90, 0.36), 0.065, 1.9))):
    """Azulejo: her white curls are painted like tiles: blue flowers and sprigs of leaves laid
    onto the wool itself, each following the curls under it. motifs are (the way out from the
    head's middle, the flower's size, its turn, its petals); sprigs (the way out, a leaf's
    length, its turn)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    o = bpy.data.objects.get(pfx + on)
    if o is None:
        return
    bvh = ga_mesh_bvh(o)
    fb = [bmesh.new() for _ in range(3)]

    def maker(d):
        Nn = Vector(d).normalized()
        U, V = c_basis(Nn)
        h0 = bvh.ray_cast(Nn*1.6, -Nn, 2.0)
        d0 = (h0[0] - Nn*1.6).length if h0[0] is not None else 1.05

        def mk(level):
            def place(u, v):
                org = U*u + V*v + Nn*1.6
                h = bvh.ray_cast(org, -Nn, 2.0)
                dist = (h[0] - org).length if h[0] is not None else d0
                dist = min(d0 + 0.030, max(d0 - 0.022, dist))
                return org - Nn*(dist - off - 0.004*level)
            return place
        return mk, Nn
    for (d, R, turn, n) in motifs:
        mk, Nn = maker(d)
        ga_tile_flower(fb, mk, R, turn, n=n, m=4 if lite else 7, rings=1 if lite else 3, out=Nn)
    for (d, L, turn) in sprigs:
        mk, Nn = maker(d)
        ga_tile_sprig(fb[0], mk, L, L*0.42, turn=turn, m=8 if lite else 14, out=Nn)
    for k, b_ in enumerate(fb):
        f2_obj(pfx + ' ' + name + ' %d' % k, b_, [f2_mat(pfx + ' Tile %d' % k, blues[k], rough=0.42, sheen=0.1)], H, coll)


def acc_carnation(ctx, d=(0.38, -0.52, 0.76), size=0.26, lift=0.085, face=(0.95, -0.10, 0.10), reds=('#C80E18', '#A00A14', '#D81E26', '#8C0812'),
                  heart='#8C0A14', leaf='#2FA84A', name='Carnation'):
    """Azulejo: a great red carnation in her hair: four rings of ruffled petals, each smaller and
    more upright than the last, round a dark heart, with three glossy leaves behind it."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, d, lift)
    F = (Nn + Vector(face)).normalized()
    U, V = c_basis(F)
    pb = bmesh.new(); hb = bmesh.new(); lb = bmesh.new()
    na = 64; ns = 7
    for k, (Rk, Hk, b0, mk_) in enumerate(((1.00, 0.10, 0.00, 7), (0.80, 0.30, 0.05, 6), (0.58, 0.46, 0.11, 5), (0.36, 0.58, 0.17, 4))):
        rings = []
        for i in range(ns + 1):
            s = i/float(ns)
            ring = []
            for j in range(na):
                a = TAU*j/na
                rr = size*Rk*(0.16 + 0.84*s)*(1.0 + 0.075*math.sin(mk_*a + 1.3*k)*s)*(1.0 + 0.035*math.sin(3.0*mk_*a + k)*s**3)
                hh = size*(b0 + Hk*s**1.5 + 0.055*math.sin(2.0*mk_*a + 0.7*k)*s*s)
                ring.append(P + (U*math.cos(a) + V*math.sin(a))*rr + F*hh)
            rings.append(ring)
        n0 = len(pb.faces)
        c_grid(pb, rings)
        pb.faces.ensure_lookup_table()
        for q in range(n0, len(pb.faces)):
            pb.faces[q].material_index = k
    ga_dome(hb, P + F*(size*0.16), F, size*0.17, flat=0.9, seg=16, rows=6)
    for a, L in ((2.5, 1.20), (3.5, 1.05), (4.6, 1.10)):
        D = (U*math.cos(a) + V*math.sin(a) - F*0.22).normalized()
        w_leaf(lb, P - F*0.02, D, F.cross(D).normalized(), size*L, size*0.42, curl=0.20, droop=0.10)
    for b_ in (pb, hb, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    op = f2_obj(pfx + ' ' + name, pb, [f2_mat(pfx + ' ' + name + ' %d' % k, c, rough=0.46, sheen=0.05, sss=0.04) for k, c in enumerate(reds)], H, coll)
    w_solid(op, 0.011)
    f2_obj(pfx + ' ' + name + ' heart', hb, [f2_mat(pfx + ' ' + name + ' heart', heart, rough=0.5)], H, coll)
    ol = f2_obj(pfx + ' ' + name + ' leaves', lb, [c_glossy(pfx + ' ' + name + ' leaf', leaf, rough=0.32, coat=0.5)], H, coll)
    w_solid(ol, 0.010)


def acc_tile_dress(ctx, color='#FBF7EE', blues=GA_TILE, top_z=1.30, waist_z=0.92, hem_z=0.37, pad=0.11, flare=0.10, bell=0.25, waves=7,
                   flowers=7, lite=False, name='Dress'):
    """Azulejo: a white dress painted like a wall of tiles: close over the body and belling out
    below the waist into a wide skirt of soft folds with a wavy hem; a blue line above the hem
    and a blue edge; big blue flowers round the skirt with sprigs of leaves between them and
    smaller flowers above; and full white sleeves with a blue roll at the wrist."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def hem(ph):
        return hem_z + 0.028*math.sin(waves*ph + 0.4)

    def folds(z, ph):
        if z >= waist_z:
            return 0.0
        t = (waist_z - z)/(waist_z - hem_z)
        return bell*t**1.5 + (0.006 + 0.046*t*t)*math.sin(waves*ph + 0.4 + 1.2*t)

    def band(i, j, z, ph):
        return 1 if 0.050 < z - hem(ph) < 0.082 else 0
    mw = f2_mat(pfx + ' ' + name, color, rough=0.52, sheen=0.25)
    mb = [f2_mat(pfx + ' Tile %d' % k, c, rough=0.42, sheen=0.1) for k, c in enumerate(blues)]
    o, spt, hemrow = ga_gown(ctx, name, [mw, mb[0]], hem, top_z, pad=pad, flare=flare, rows=40, cols=126, ridge=folds, mat_fn=band)
    tb = bmesh.new()
    f2_sweep(tb, [p + Vector((0.0, 0.0, 0.004)) for p in hemrow], [0.015]*len(hemrow), ring=6, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' ' + name + ' edge', tb, [mb[0]], root, coll)
    out = lambda p: Vector((p.x - C0.x, p.y - C0.y, 0.0))
    fb = [bmesh.new() for _ in range(3)]

    def maker(zc, ph0):
        P = spt(zc, ph0, folds(zc, ph0), lift)
        rad = max(0.2, math.hypot(P.x - C0.x, P.y - C0.y))

        def mk(level):
            return lambda u, v: spt(zc + v, ph0 + u/rad, 0.007 + 0.004*level + folds(zc + v, ph0 + u/rad), lift)
        return mk
    m_ = 4 if lite else 7; rg = 1 if lite else 3
    for k in range(flowers):
        ph = TAU*k/flowers + 0.24
        ga_tile_flower(fb, maker(hem(ph) + 0.255, ph), 0.105, turn=0.5*k, n=5 + k % 2, m=m_, rings=rg, out=out)
        ph2 = TAU*(k + 0.5)/flowers + 0.24
        mk = maker(hem(ph2) + 0.215, ph2)
        ga_tile_sprig(fb[0], mk, 0.095, 0.042, turn=0.5*math.pi, pair=0.95, dots=2, m=8 if lite else 14, out=out)
        ga_tile_flower(fb, maker(hem(ph2) + 0.430, ph2), 0.060, turn=0.3*k, n=6, m=max(3, m_ - 2), rings=1 if lite else 2, out=out)
        if not lite:
            for sg in (1, -1):
                ga_decal(fb[0], ga_ring_poly(0.014, 8), maker(hem(ph) + 0.425, ph + sg*0.10)(0), 1, out)
    for k, b_ in enumerate(fb):
        f2_obj(pfx + ' ' + name + ' paint %d' % k, b_, [mb[k]], root, coll)
    ga_sleeves(ctx, name + ' sleeves', [mw, mb[0]], r=0.150, taper=0.10, cut=1, cuff=(0.026, 1))


def acc_lace_shawl(ctx, color='#1E1A22', gold='#E8B83A', top_z=1.42, hem_z=1.03, back=0.20, pad=0.170, over=0.16, flare=0.05, fringe=(64, 0.17, 0.0095),
                   motifs=9, seed=93, lite=False, name='Shawl'):
    """Azulejo: a black shawl over her shoulders and upper arms (`over` is how far it stands out
    at the sides to cover them), longer behind, worked with gold flowers and a
    gold line, pinned at the breast with a gold flower brooch, and hung all along its hem with
    a long black fringe (fringe is how many strands, their length and thickness)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c']); Z = Vector((0, 0, 1))
    rnd = random.Random(seed)

    def hem(ph):
        return hem_z - back*max(0.0, -math.cos(ph))**1.6 + 0.012*math.sin(9.0*ph)

    def drape(z, ph):
        t = max(0.0, min(1.0, (top_z - z)/(top_z - hem_z + back)))
        return over*abs(math.sin(ph))**1.4*(0.30 + 0.70*t) + 0.012*math.sin(11.0*ph + 3.0*t)*t
    mk_ = f2_mat(pfx + ' ' + name, color, rough=0.55, sheen=0.10)
    o, spt, hemrow = ga_gown(ctx, name, [mk_], hem, top_z, pad=pad, flare=flare, rows=16, cols=112, ridge=drape, thick=0.022)
    fb = bmesh.new()
    nf, Lf, rf = fringe
    for k in range(nf):
        p = hemrow[int(k*len(hemrow)/nf)]
        od = Vector((p.x - C0.x, p.y - C0.y, 0.0)).normalized(); sd = Z.cross(od)
        Lk = Lf*rnd.uniform(0.85, 1.10); sw = rnd.uniform(-0.035, 0.035)
        path = catmull_open([p + Z*0.012, p - Z*(Lk*0.5) + od*0.014 + sd*(sw*0.4), p - Z*Lk + od*0.024 + sd*sw], 2 if lite else 3)
        f2_sweep(fb, path, [rf*(1.0 - 0.35*i/(len(path) - 1.0)) for i in range(len(path))], ring=4 if lite else 6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' ' + name + ' fringe', fb, [mk_], root, coll)
    gb = bmesh.new(); lb = bmesh.new()
    out = lambda q: Vector((q.x - C0.x, q.y - C0.y, 0.0))

    def place_at(zc, ph0):
        P = spt(zc, ph0, drape(zc, ph0), lift)
        rad = max(0.2, math.hypot(P.x - C0.x, P.y - C0.y))
        return lambda u, v: spt(zc + v, ph0 + u/rad, 0.006 + drape(zc + v, ph0 + u/rad), lift)
    for k in range(motifs):
        ph = TAU*(k + 0.5)/motifs
        pl = place_at(hem(ph) + 0.125, ph)
        ga_decal(gb, ga_xf2(ga_rosette(6, 1.0, 0.42, 3 if lite else 5), 0.050, 0.4*k), pl, 1 if lite else 2, out)
        if not lite:
            for sg in (1, -1):
                ga_decal(gb, ga_ring_poly(0.011, 8), place_at(hem(ph + sg*0.17) + 0.105, ph + sg*0.17), 1, out)
    line = [spt(hem(TAU*k/112.0) + 0.045, TAU*k/112.0, 0.004 + drape(hem(TAU*k/112.0) + 0.045, TAU*k/112.0), lift) for k in range(112)]
    f2_sweep(lb, line, [0.0065]*112, ring=5, closed=True, caps=False)
    # the brooch
    Pb = spt(1.20, 0.0, 0.018 + drape(1.20, 0.0), lift)
    Wn = Vector((1.0, 0.0, 0.12)).normalized(); Ub, Vb = c_basis(Wn)
    c_prism(lb, ga_rosette(6, 0.066, 0.36, 6), 0.022, Pb, Ub, Vb, Wn, bevel=0.007)
    ga_dome(lb, Pb + Wn*0.010, Wn, 0.028, flat=0.8, seg=14, rows=6)
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    mg = c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.26, metal=0.85, coat=0.4)
    f2_obj(pfx + ' ' + name + ' gold', gb, [mg], root, coll)
    f2_obj(pfx + ' Brooch', lb, [mg], root, coll)


def acc_fado_guitar(ctx, at=(0.67, -0.14, 0.86), neck=(0.0, 0.86, 0.50), face=(1.0, 0.0, 0.10), s=1.0, top='#F4B62A', side='#B06C1C',
                    dark='#3A2218', gold='#F2C640', tile=GA_TILE, name='Guitar'):
    """Azulejo: a Portuguese guitar: a round pear of a body with a golden top, a tiled ring
    round its sound hole, a dark fingerboard with gold frets, and at the head the fan of tuning
    rods, each ending in a gold bead. `s` scales it about `at`, the middle of its body, where
    the strumming hoof lies; the other hoof holds the neck."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Cg = Vector(at) + Vector((0.0, 0.0, BP['lift']))
    D = Vector(neck).normalized()
    Vv = Vector(face).normalized().cross(D).normalized(); Wn = D.cross(Vv).normalized()

    def at_(u, v, w=0.0):
        return Cg + (D*u + Vv*v + Wn*w)*s

    def sp(poly):
        return [(p[0]*s, p[1]*s) for p in poly]

    def pear(R, n=44):
        pts = []
        for k in range(n):
            t = TAU*k/n; c = math.cos(t)
            pts.append((R*c*(1.0 + 0.40*max(0.0, c)**1.5) - 0.045, R*math.sin(t)*(1.0 - 0.17*max(0.0, c)**2)))
        return pts
    bb = bmesh.new(); tb = bmesh.new(); kb = bmesh.new(); gb = bmesh.new(); wb = bmesh.new(); ub = bmesh.new(); sb = bmesh.new()
    c_prism(bb, sp(pear(0.265)), 0.105*s, Cg, D, Vv, Wn, bevel=0.022*s)
    c_prism(bb, sp([(0.30, -0.036), (0.80, -0.030), (0.80, 0.030), (0.30, 0.036)]), 0.050*s, at_(0.0, 0.0, 0.020), D, Vv, Wn, bevel=0.010*s)
    c_prism(tb, sp(pear(0.250)), 0.010*s, at_(0.0, 0.0, 0.0545), D, Vv, Wn, bevel=0.003*s)
    # the sound hole and its tiled ring
    hole = at_(0.035, 0.0, 0.0600)
    M4 = c_frame_m4(hole, Wn, D)
    c_lathe(wb, [(0.0, 0.056*s), (0.0035*s, 0.056*s), (0.0035*s, 0.094*s), (0.0, 0.094*s)], 40, M4)
    ga_dome(kb, hole, Wn, 0.057*s, flat=0.04, seg=24, rows=3)
    for k in range(12):
        a = TAU*k/12.0
        ga_dome(ub, hole + (D*math.cos(a) + Vv*math.sin(a))*(0.075*s) + Wn*(0.0035*s), Wn, 0.0125*s, flat=0.35, seg=8, rows=3)
    # the bridge, the fingerboard and its frets, the strings
    c_prism(kb, sp(c_poly('rrect', w=0.016, h=0.075, r=0.006)), 0.012*s, at_(-0.165, 0.0, 0.066), D, Vv, Wn, bevel=0.003*s)
    c_prism(kb, sp([(0.105, -0.037), (0.80, -0.030), (0.80, 0.030), (0.105, 0.037)]), 0.014*s, at_(0.0, 0.0, 0.066), D, Vv, Wn, bevel=0.003*s)
    for k in range(8):
        u = 0.20 + 0.078*k
        c_prism(gb, sp([(u - 0.004, -0.034), (u + 0.004, -0.034), (u + 0.004, 0.034), (u - 0.004, 0.034)]), 0.004*s, at_(0.0, 0.0, 0.0745), D, Vv, Wn)
    c_prism(sb, sp([(-0.165, -0.026), (0.80, -0.020), (0.80, 0.020), (-0.165, 0.026)]), 0.003*s, at_(0.0, 0.0, 0.0790), D, Vv, Wn)
    # the head: a fan plate and its rods
    fan = [(0.80, -0.030)] + [(0.80 + 0.135*math.cos(a), 0.135*math.sin(a)) for a in [-0.95 + 1.90*k/10.0 for k in range(11)]] + [(0.80, 0.030)]
    c_prism(gb, sp(fan), 0.020*s, at_(0.0, 0.0, 0.040), D, Vv, Wn, bevel=0.005*s)
    for k in range(9):
        a = -0.84 + 1.68*k/8.0
        p0 = at_(0.80 + 0.085*math.cos(a), 0.085*math.sin(a), 0.052); p1 = at_(0.80 + 0.215*math.cos(a), 0.215*math.sin(a), 0.052)
        f2_sweep(sb, [p0, p1], [0.0065*s]*2, ring=6, closed=False, caps=True)
        bmesh.ops.create_uvsphere(gb, u_segments=10, v_segments=6, radius=0.019*s, matrix=Matrix.Translation(p1))
    for b_, tag, m in ((bb, '', c_glossy(pfx + ' ' + name, side, rough=0.22, coat=0.8)),
                       (tb, ' top', c_glossy(pfx + ' ' + name + ' top', top, rough=0.16, coat=1.0)),
                       (kb, ' dark', c_glossy(pfx + ' ' + name + ' dark', dark, rough=0.40, coat=0.3)),
                       (gb, ' gold', c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.24, metal=0.9, coat=0.4)),
                       (wb, ' ring', f2_mat(pfx + ' ' + name + ' ring', tile[2], rough=0.35)),
                       (ub, ' dots', f2_mat(pfx + ' ' + name + ' dots', tile[0], rough=0.35)),
                       (sb, ' strings', f2_mat(pfx + ' ' + name + ' strings', '#E8ECF2', rough=0.35))):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)


def acc_carnation_petals(ctx, color='#E0202A', deep='#B40E18', seed=94, name='Petals',
                         at=((0.30, -1.02, 1.86), (0.20, 0.98, 2.30), (0.45, 1.04, 1.44), (0.50, -0.98, 0.74), (0.35, 0.92, 0.62),
                             (0.15, -0.72, 2.66), (0.40, 0.55, 2.78))):
    """Azulejo: carnation petals on the air round her, for the stills."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    rnd = random.Random(seed)
    pb = bmesh.new()
    for k, p in enumerate(at):
        D = Vector((rnd.uniform(-0.3, 0.3), rnd.uniform(-1.0, 1.0), rnd.uniform(-1.0, 1.0))).normalized()
        S = D.cross(Vector((1.0, rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4)))).normalized()
        n0 = len(pb.faces)
        w_leaf(pb, Vector(p) + Vector((0.0, 0.0, BP['lift'])), D, S, rnd.uniform(0.13, 0.17), rnd.uniform(0.075, 0.095), curl=0.35, droop=0.12)
        pb.faces.ensure_lookup_table()
        for q in range(n0, len(pb.faces)):
            pb.faces[q].material_index = k % 2
    bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
    o = f2_obj(pfx + ' ' + name, pb, [f2_mat(pfx + ' ' + name + ' %d' % k, c, rough=0.46, sheen=0.15, sss=0.06) for k, c in enumerate((color, deep))], root, coll)
    w_solid(o, 0.009)


# Her golden face (#F0B93A in her colour row) came out pale butter on the stage, whose bright soft
# light bleaches a strong colour as it does a deep one. The stills take a deeper gold for the
# face, for its muzzle (most of the front of a face shows the muzzle's colour) and for the top of
# the guitar, and a deeper red for the cheek marks; the game keeps the row's own colours
# (GA_GAME_COL, at the end of this file).
CAST['Azulejo'] = ga_cast('Azulejo', 273, arm_l=ARM_FADO_L, arm_r=ARM_FADO_R, crown=False, backwool=False,
                          skin=dict(base='#C8A000', muzzle='#D6AE10', limb='#FBF1E2', nose='#D86A78', blush='#F2606E', blush_k=0.0, sheen=0.12),
                          face=dict(m_dir=(1.0, 0.0, -0.56), m_w=0.25, m_h=0.25, teeth_n=6, tongue='in'),
                          ear=dict(pos=(-0.02, 0.44, -0.04), dir=(0.04, 1.0, -0.10), L=0.66, W=0.20),
                          eyes=dict(closed=('L', 'R')),
                          keep=ga_closed_keep(0.37, 1.42),
                          acc=[('ga_head_curls', dict(name='Hair', n=190, r=(0.100, 0.140), seed=273, pal=GA_CREAM, off=0.03,
                                                      keep=lambda d: (d.x <= 0.26 or d.z > 0.62) and d.z > -0.58)),
                               ('acc_tile_curls', dict()),
                               ('acc_carnation', dict()),
                               ('acc_cheek_marks', dict(color='#C4141E', n=2, gy=0.31, gz=-0.03)),
                               ('acc_tile_dress', dict()),
                               ('acc_sash', dict(color='#C8141E', z=0.935, w=0.125, knot=-0.80, knot_r=0.072, bow=0.13, tails=[
                                   (((0.13, -0.12, -0.02), (0.29, -0.28, -0.11), (0.42, -0.41, -0.05)), 0.20, 0.25),
                                   (((0.10, -0.10, -0.14), (0.22, -0.22, -0.32), (0.32, -0.32, -0.46)), 0.18, -0.20)])),
                               ('acc_dull', dict(names=('Sash',), sheen=0.10)),
                               ('acc_lace_shawl', dict()),
                               ('acc_fado_guitar', dict(top='#C87A00')),
                               ('ga_leg_wool', dict()),
                               ('acc_carnation_petals', dict())])
CAST['Azulejo']['wool'] = GA_CREAM


# ---- Kepler

ARM_SCOPE_L = [(0.02, 0.40, 1.24), (0.20, 0.60, 1.12), (0.44, 0.54, 1.31)]
ARM_WOW_R = [(0.02, -0.40, 1.22), (0.18, -0.72, 1.22), (0.30, -0.88, 1.52)]


def acc_round_glasses(ctx, gold='#E8B23A', gx=0.200, gz=0.16, eye_R=0.158, out=0.22, R=0.190, r=0.017, fwd=0.098, lean=(0.16, -0.13),
                      clear=0.012, glint='#FFFFFF', name='Glasses'):
    """Kepler: great round gold glasses: a rim round each eye, a bridge over the nose, arms back
    to the ears, and two short white glints on each (no lenses, so his eyes stay clear). Seen
    from the front each rim is a true circle; where the muzzle and the bridge of the nose stand
    proud of its plane the rim rides forward over them, `clear` above the face."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    bm = bmesh.new(); gb = bmesh.new()
    X = Vector((1, 0, 0)); cs = {}; inner = {}; n = 48

    def face_x(y, z):
        hit = bvh.ray_cast(Vector((3.0, y, z)), Vector((-1, 0, 0)), 6.0)[0]
        return None if hit is None else hit.x
    for s in (1, -1):
        loc, nrm, C = ga_eye_frame(ctx, s, gx, gz, eye_R, out)
        # each rim leans a little outward and down
        F = (X + Vector((0.0, s*lean[0], lean[1]))).normalized()
        Cr = loc + F*fwd
        cs[s] = Cr
        U, V = c_basis(F)
        ring = [Cr + U*(R*math.cos(TAU*k/n)) + V*(R*math.sin(TAU*k/n)) for k in range(n)]
        push = []
        for P in ring:
            fx = face_x(P.y, P.z)
            push.append(0.0 if fx is None else max(0.0, fx + r + clear - P.x))
        for _ in range(4):
            push = [max(push[k], 0.5*push[k] + 0.25*(push[k - 1] + push[(k + 1) % n])) for k in range(n)]
        ring = [P + X*push[k] for k, P in enumerate(ring)]
        f2_sweep(bm, ring, [r]*n, ring=10, closed=True, caps=False)
        inner[s] = min(ring, key=lambda P: s*P.y - 0.40*(P.z - Cr.z))
        side = Vector((0, s, 0))
        a0 = max(ring, key=lambda P: s*P.y)
        a1 = ga_head_pt(ctx, (0.08, s*0.97, 0.22), 0.02)[0]
        f2_sweep(bm, [a0, a0.lerp(a1, 0.5) + side*0.035, a1], [r*0.8]*3, ring=6, closed=False, caps=True)
        for (du, dv, w_, h_) in ((0.50, 0.60, 0.044, 0.011), (0.70, 0.36, 0.022, 0.010)):
            c_prism(gb, ga_xf2(c_poly('rrect', w=w_, h=h_, r=h_*0.9), 1.0, s*0.85), 0.004, Cr + U*(s*R*du) + V*(R*dv) + F*0.022, U, V, F)
    b0, b1 = inner[1], inner[-1]
    bmid = b0.lerp(b1, 0.5) + Vector((0.016, 0, 0.026))
    fx = face_x(0.0, bmid.z)
    if fx is not None:
        bmid.x = max(bmid.x, fx + r + clear)
    f2_sweep(bm, catmull_open([b0, bmid, b1], 5), [r*0.9]*11, ring=6, closed=False, caps=True)
    for b_ in (bm, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, gold, rough=0.22, metal=0.9, coat=0.4)], H, coll)
    f2_obj(pfx + ' ' + name + ' glint', gb, [c_glossy(pfx + ' ' + name + ' glint', glint, rough=0.3, coat=0.0, emit=glint, es=1.2)], H, coll)


GA_ARIES = (((-0.150, 0.020), (-0.030, 0.062), (0.080, 0.028), (0.135, -0.030)), ((0, 1), (1, 2), (2, 3)), 1)
GA_CROWN_STARS = (((-0.105, -0.010), (-0.050, 0.045), (0.015, 0.060), (0.080, 0.035), (0.115, -0.025)), ((0, 1), (1, 2), (2, 3), (3, 4)), 2)
GA_SMALL_DIPPER = (((-0.090, 0.040), (-0.035, 0.050), (0.020, 0.030), (0.060, -0.010), (0.110, -0.020), (0.105, -0.070), (0.055, -0.060)),
                   ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 3)), 0)


def ga_constellation(sb, lb, place, figure, out, big=0.046, small=0.024, line=0.0050, k=1.15):
    """A constellation drawn on a surface: its stars as four-pointed stars (figure's last entry
    is the one that is larger), joined by fine lines. place(u, v) is the surface."""
    pts, edges, lead = figure
    pts = [(x*k, y*k) for (x, y) in pts]
    for (a, b) in edges:
        (x0, y0), (x1, y1) = pts[a], pts[b]
        L = math.hypot(x1 - x0, y1 - y0) or 1.0
        g = min(0.45, 0.022/L)
        cl = [(x0 + (x1 - x0)*(g + (1.0 - 2.0*g)*k/4.0), y0 + (y1 - y0)*(g + (1.0 - 2.0*g)*k/4.0)) for k in range(5)]
        for f in ga_strip(lb, cl, [line]*5, place, nj=1):
            pass
    for k, (x, y) in enumerate(pts):
        ga_decal(sb, ga_xf2(ga_star4(big if k == lead else small, 0.24, 3), 1.0, 0.0, x, y), place, 1, out)


def acc_star_capelet(ctx, color='#1E2A78', gold='#F2C640', top_z=1.40, hem_z=0.99, back=0.08, pad=0.165, over=0.15, flare=0.07, open_a=(0.10, 0.34),
                     figures=((0.80, 0.165, GA_CROWN_STARS), (-0.80, 0.165, GA_SMALL_DIPPER), (math.pi, 0.230, GA_ARIES), (2.05, 0.185, GA_SMALL_DIPPER),
                              (-2.05, 0.185, GA_CROWN_STARS)), name='Capelet'):
    """Kepler: a short navy capelet over his shoulders, open in a V at the front, edged in gold
    and worked with constellations in gold: stars joined by fine lines (figures are the angle
    round the body, the height above the hem, and the constellation; Aries rides on his back)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def hem(ph):
        return hem_z - back*max(0.0, -math.cos(ph))**1.5

    def drape(z, ph):
        t = max(0.0, min(1.0, (top_z - z)/(top_z - hem_z + back)))
        return over*abs(math.sin(ph))**1.4*(0.30 + 0.70*t) + 0.010*math.sin(9.0*ph + 2.0*t)*t

    def openf(z):
        return open_a[0] + (open_a[1] - open_a[0])*max(0.0, min(1.0, (top_z - z)/(top_z - hem_z)))
    mc = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.55, sheen=0.15), scale=170.0, strength=0.08, dist=0.001)
    o, spt, hemrow = ga_gown(ctx, name, [mc], hem, top_z, pad=pad, flare=flare, rows=16, cols=104, open_fn=openf, ridge=drape, thick=0.024)
    tb = bmesh.new()
    f2_sweep(tb, [p + Vector((0.0, 0.0, 0.003)) for p in hemrow], [0.014]*len(hemrow), ring=6, closed=False, caps=True)
    for sg in (1, -1):
        edge = []
        for k in range(13):
            z = hem_z + (top_z - hem_z)*k/12.0
            a = sg*openf(z)
            edge.append(spt(z, a, drape(z, a) + 0.004, lift))
        f2_sweep(tb, edge, [0.014]*13, ring=6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    mg = c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.26, metal=0.85, coat=0.4)
    f2_obj(pfx + ' ' + name + ' trim', tb, [mg], root, coll)
    sb = bmesh.new(); lb = bmesh.new()
    out = lambda q: Vector((q.x - C0.x, q.y - C0.y, 0.0))
    for (ph0, dz, fig) in figures:
        zc = hem(ph0) + dz
        P = spt(zc, ph0, drape(zc, ph0), lift)
        rad = max(0.2, math.hypot(P.x - C0.x, P.y - C0.y))
        ga_constellation(sb, lb, lambda u, v, zc=zc, ph0=ph0, rad=rad: spt(zc + v, ph0 + u/rad, 0.007 + drape(zc + v, ph0 + u/rad), lift), fig, out)
    for f in lb.faces:
        f.normal_update()
        if f.normal.dot(out(f.calc_center_median())) < 0:
            f.normal_flip()
    ms = c_glossy(pfx + ' ' + name + ' star', '#FFE27A', rough=0.3, coat=0.2, emit='#FFD23F', es=0.5)
    f2_obj(pfx + ' ' + name + ' stars', sb, [ms], root, coll)
    f2_obj(pfx + ' ' + name + ' lines', lb, [mg], root, coll)


def ga_capelet_keep(hem_z=0.99, top_z=1.40, open_a=(0.10, 0.34), back=0.08, margin=0.22):
    """Body-wool filter for Kepler's capelet: no curls under it, so that none pokes through;
    the wool shows below its hem and in the V of its open front."""
    def make(BP):
        C0 = Vector(BP['torso_c']); lift = BP.get('lift', 0.0)

        def keep(p):
            z = p.z - lift
            ph = math.atan2(p.y - C0.y, p.x - C0.x)
            hem = hem_z - back*max(0.0, -math.cos(ph))**1.5
            if z < hem + 0.07 or z > top_z + 0.06:
                return True
            t = max(0.0, min(1.0, (top_z - z)/(top_z - hem_z)))
            return abs(ph) < open_a[0] + (open_a[1] - open_a[0])*t + margin
        return keep
    return make


def acc_star_bow(ctx, color='#1E2A78', gold='#F2C640', z=1.205, fwd=0.125, size=0.110, drop=0.185, R=0.074, name='Bow tie'):
    """Kepler: a navy bow tie with a gold knot under his scarf, and hanging from it on a short
    gold cord a round gold medallion with a four-pointed star raised on it."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    radii, spt = c_coat_shape(BP, 0.60, 1.40, 0.13, 0.0, 2.4, 0.80)
    P = spt(z, 0.0, fwd, lift)
    T = Vector((1, 0, 0.12)).normalized()
    bm = bmesh.new(); gb = bmesh.new(); sb = bmesh.new()
    ga_bow(bm, P, Vector((0, 1, 0)), Vector((0, 0, 1)), T, size, rise=0.10, tails=False)
    add_torus(gb, c_frame_m4(P + T*0.004, Vector((0, 1, 0))), size*0.36, 0.012, 20, 8)
    Pm = P + Vector((0.015, 0.0, -drop))
    U, V = c_basis(T)
    c_lathe(gb, [(0.0, 0.0), (0.0, R), (0.010, R), (0.016, R*0.90), (0.016, 0.0)], 32, c_frame_m4(Pm - T*0.008, T))
    add_torus(gb, c_frame_m4(Pm + T*0.008, T), R*0.86, 0.006, 32, 6)
    f2_sweep(gb, catmull_open([P - Vector((0, 0, size*0.30)), P.lerp(Pm, 0.5) + T*0.012, Pm + V*(R*0.95)], 4), [0.008]*9, ring=6, closed=False, caps=True)
    ga_star_solid(sb, Pm + T*0.010, T, R*0.70, 0.012, n=4, r2=0.36)
    for b_ in (bm, gb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' ' + name, color, rough=0.5, sheen=0.15)], root, coll)
    f2_obj(pfx + ' ' + name + ' gold', gb, [c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.24, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' Medallion star', sb, [c_glossy(pfx + ' Medallion star', '#FFF0B0', rough=0.2, metal=0.6, coat=0.5, emit='#FFE27A', es=0.3)], root, coll)


def acc_star_telescope(ctx, at=(0.62, 0.60, 1.28), axis=(0.60, 0.30, 0.74), L=1.00, pivot=0.42, rise=0.36, R=0.185, floor=-0.16, spread=0.38,
                       turn=0.769, brass='#E6AE3C', dark='#9A6420', wood='#9A5A2E', sky='#141C5A', name='Telescope'):
    """Kepler: a brass telescope on a wooden tripod beside him, for the stills: three drawn
    tubes and a wide front end, turned up to the sky and a little toward the camera, so that
    its great lens shows what he has found: a banded planet, two moons and a few stars. `at` is
    the middle of the tripod's top; its three wooden legs, shod and capped in brass and braced
    by a brass ring, run down to the stage floor."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Z = Vector((0, 0, 1))
    T = Vector(at) + Z*BP['lift']
    A = Vector(axis).normalized()
    wb = bmesh.new(); bb = bmesh.new(); rb = bmesh.new(); kb = bmesh.new(); jb = bmesh.new(); mb = bmesh.new(); sb = bmesh.new()
    # the tripod
    c_lathe(wb, [(-0.020, 0.0), (-0.020, 0.135), (-0.010, 0.150), (0.016, 0.150), (0.026, 0.135), (0.026, 0.0)], 32, c_frame_m4(T, Z))
    mid = []
    for k in range(3):
        ph = turn + TAU*k/3.0
        d = Vector((math.cos(ph), math.sin(ph), 0.0))
        top = T + d*0.075 - Z*0.02; foot = Vector((T.x + d.x*spread, T.y + d.y*spread, floor + BP['lift']*0.0))
        f2_sweep(wb, [top, top.lerp(foot, 0.5), foot], [0.032, 0.029, 0.025], ring=10, closed=False, caps=True)
        f2_sweep(bb, [top - Z*0.005, top.lerp(foot, 0.10)], [0.038, 0.037], ring=10, closed=False, caps=True)
        f2_sweep(bb, [top.lerp(foot, 0.93), foot + (foot - top).normalized()*0.01], [0.031, 0.022], ring=10, closed=False, caps=True)
        mid.append(top.lerp(foot, 0.52))
    cm = (mid[0] + mid[1] + mid[2])/3.0
    for k in range(3):
        f2_sweep(bb, [mid[k], cm], [0.011, 0.011], ring=6, closed=False, caps=True)
    bmesh.ops.create_uvsphere(bb, u_segments=12, v_segments=8, radius=0.026, matrix=Matrix.Translation(cm))
    # the mount: a stem, a ball, an arm up to the tube
    Pv = T + Z*rise
    side = (Z.cross(A)).normalized()
    c_lathe(bb, [(0.026, 0.0), (0.026, 0.062), (0.040, 0.050), (0.060, 0.034), (0.110, 0.030), (0.110, 0.0)], 20, c_frame_m4(T, Z))
    bmesh.ops.create_uvsphere(bb, u_segments=16, v_segments=10, radius=0.048, matrix=Matrix.Translation(T + Z*0.135))
    f2_sweep(bb, catmull_open([T + Z*0.135, T + Z*(rise*0.62) - side*0.06, Pv - side*0.045 - Z*0.05, Pv - Z*0.02], 5), [0.026]*16, ring=10, closed=False, caps=True)
    add_torus(bb, c_frame_m4(Pv, A), 0.086, 0.020, 28, 8)
    # the tube
    E = Pv - A*(L*pivot)
    M4 = c_frame_m4(E, A)
    prof = [(0.0, 0.0), (0.0, 0.040), (0.012, 0.050), (L*0.14, 0.050), (L*0.14, 0.066), (L*0.46, 0.070), (L*0.46, 0.088), (L*0.80, 0.094),
            (L*0.80, 0.112), (L*0.93, R*0.90), (L*0.95, R), (L, R), (L, R*0.90), (L - 0.035, R*0.88), (L - 0.035, 0.0)]
    c_lathe(bb, prof, 36, M4)
    for (u, R_) in ((L*0.14, 0.068), (L*0.46, 0.090), (L*0.80, 0.114), (0.02, 0.052)):
        add_torus(rb, M4 @ Matrix.Translation(Vector((0, 0, u))), R_, 0.011, 32, 8)
    c_lathe(rb, [(-0.012, 0.0), (-0.012, 0.034), (0.002, 0.040), (0.002, 0.0)], 20, M4)
    # what the lens shows
    Oc = E + A*(L - 0.034)
    Ul, Vl = c_basis(A)
    ga_dome(kb, Oc, A, R*0.885, flat=0.10, seg=32, rows=6)
    Jc = Oc + Ul*(R*0.16) + Vl*(R*0.10) + A*0.010; Rj = R*0.44
    Vb = (Vl*0.95 + Ul*0.30).normalized()
    n0 = len(jb.faces)
    ga_dome(jb, Jc, A, Rj, flat=0.34, seg=28, rows=12)
    jb.faces.ensure_lookup_table()
    for f in jb.faces[n0:]:
        t = (f.calc_center_median() - Jc).dot(Vb)/Rj
        f.material_index = 1 if t < -0.60 else 0 if t < -0.30 else 2 if t < -0.02 else 1 if t < 0.24 else 0 if t < 0.52 else 3
    ga_dome(sb, Jc + Ul*(Rj*0.34) - Vb*(Rj*0.42) + A*(Rj*0.26), A, Rj*0.17, flat=0.30, seg=12, rows=4)
    for (du, dv, r_, mi) in ((-0.56, -0.34, 0.110, 0), (-0.30, -0.62, 0.075, 1)):
        n0 = len(mb.faces)
        ga_dome(mb, Oc + Ul*(R*du) + Vl*(R*dv) + A*0.012, A, R*r_, flat=0.45, seg=14, rows=5)
        mb.faces.ensure_lookup_table()
        for f in mb.faces[n0:]:
            f.material_index = mi
    stb = bmesh.new()
    for (du, dv, r_) in ((-0.50, 0.42, 0.085), (0.10, 0.66, 0.055), (0.62, -0.38, 0.060), (-0.12, -0.24, 0.040)):
        ga_star_solid(stb, Oc + Ul*(R*du) + Vl*(R*dv) + A*0.014, A, R*r_, 0.006, up=Vl, n=4, r2=0.34)
    for b_ in (wb, bb, rb, kb, jb, mb, sb, stb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' Tripod', wb, [f2_mat(pfx + ' Tripod', wood, rough=0.55, coat=0.2)], root, coll)
    o = f2_obj(pfx + ' ' + name, bb, [c_glossy(pfx + ' ' + name, brass, rough=0.22, metal=0.9, coat=0.4)], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' ' + name + ' rings', rb, [c_glossy(pfx + ' ' + name + ' ring', dark, rough=0.35, metal=0.8, coat=0.3)], root, coll)
    f2_obj(pfx + ' ' + name + ' sky', kb, [c_glossy(pfx + ' ' + name + ' sky', sky, rough=0.10, coat=1.0, emit='#2438A8', es=0.25)], root, coll)
    f2_obj(pfx + ' ' + name + ' planet', jb, [f2_mat(pfx + ' ' + name + ' planet %d' % k, c, rough=0.5) for k, c in
                                              enumerate(('#E8B070', '#C8703A', '#F4DDB0', '#D88A4A'))], root, coll)
    f2_obj(pfx + ' ' + name + ' spot', sb, [f2_mat(pfx + ' ' + name + ' spot', '#C4442A', rough=0.5)], root, coll)
    f2_obj(pfx + ' ' + name + ' moons', mb, [f2_mat(pfx + ' ' + name + ' moon %d' % k, c, rough=0.55) for k, c in enumerate(('#E8DCC0', '#B8B0A8'))], root, coll)
    f2_obj(pfx + ' ' + name + ' stars', stb, [c_glossy(pfx + ' ' + name + ' star', '#FFFFFF', rough=0.3, coat=0.0, emit='#FFF6C8', es=2.0)], root, coll)


def acc_surprise(ctx, color='#FFD23F', at=(0.10, 0.42, 2.59), tilt=-0.42, n=3, L=0.16, w=0.036, fan=0.38, name='Surprise'):
    """Kepler: three short yellow strokes of surprise over his head, for the stills."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    C = Vector(at) + Vector((0, 0, BP['lift']))
    Wn = Vector((1, 0, 0)); U = Vector((0, 1, 0)); V = Vector((0, 0, 1))
    bm = bmesh.new()
    for k in range(n):
        a = math.pi/2 + tilt + fan*(k - (n - 1)*0.5)
        d = U*math.cos(a) + V*math.sin(a)
        Lk = L*(1.0 if k == n//2 else 0.78)
        c_prism(bm, ga_xf2(c_poly('rrect', w=Lk*0.5, h=w*0.5, r=w*0.45), 1.0, a), 0.022, C + d*(0.10 + Lk*0.5), U, V, Wn, bevel=0.006)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, color, rough=0.35, coat=0.3, emit=color, es=0.6)], root, coll)


CAST['Kepler'] = ga_cast('Kepler', 274, iris='#C8781E', arm_l=ARM_SCOPE_L, arm_r=ARM_WOW_R, backwool=False,
                         body=dict(tail=(-0.44, 0.0, 0.76)), keep=ga_capelet_keep(),
                         skin=dict(blush='#F2707E', blush_k=0.0),
                         head=dict(forelock=[((0.50, 0.0, 0.86), 0.150), ((0.30, 0.12, 0.97), 0.135), ((0.32, -0.12, 0.96), 0.125)]),
                         face=dict(m_dir=(1.0, 0.0, -0.50), m_w=0.125, m_h=0.200, m_tc=0.03, m_dip=0.0, teeth_n=0, tongue='in',
                                   tongue_sz=(0.085, 0.070, 0.035)),
                         ear=dict(pos=(-0.02, 0.44, -0.02), dir=(0.03, 1.0, -0.12), L=0.66, W=0.21),
                         eyes=dict(gx=0.200, gz=0.16, R=0.158, iris_ang=0.98, pupil_ang=0.50, glow=0.6),
                         acc=[('acc_ear_tips', dict(color='#5A3423', t0=0.68, inner=True)),
                              ('acc_eye_sparkles', dict(color='#FFFFFF', gx=0.200, gz=0.16, R=0.158, size=0.046)),
                              ('acc_round_glasses', dict()),
                              ('acc_cheek_marks', dict(color='#F06A6A', n=2, gy=0.33, gz=-0.07)),
                              ('acc_star_capelet', dict()),
                              ('acc_fringed_scarf', dict(color='#62AEEF', fringe_color='#FFE9B8', z=1.335, r=0.086, folds=1, knot=-1.9, fringe=(6, 0.11, 0.015), tails=(
                                  (((-0.06, -0.20, -0.05), (-0.12, -0.38, -0.12), (-0.10, -0.50, -0.08), (-0.16, -0.60, 0.02)), 0.22, 1.1),
                                  (((-0.10, -0.18, -0.16), (-0.20, -0.32, -0.32), (-0.18, -0.44, -0.40), (-0.24, -0.54, -0.36)), 0.20, -1.0)))),
                              ('acc_star_bow', dict()),
                              ('ga_leg_wool', dict()),
                              ('acc_star_telescope', dict()),
                              ('acc_surprise', dict())])


# ---- 095 Orbit

ORBIT_SCREEN = (0.345, 0.330, -0.03, 2.6)     # the screen seen from the front: half-width, half-height, the height of its middle, how square
ORBIT_YELLOW = '#FFD000'
ARM_MAG_R = [(0.02, -0.40, 1.22), (0.14, -0.70, 1.02), (0.36, -0.84, 1.12)]
ARM_OPEN_L = [(0.02, 0.40, 1.22), (0.08, 0.70, 1.06), (0.18, 0.84, 0.92)]


def ga_orient(bm, out):
    """Turn every face of bm to face the way `out` points: a direction, or a function of the
    face's middle (a one-sided part must face outward in the game)."""
    for f in bm.faces:
        f.normal_update()
        o = out(f.calc_center_median()) if callable(out) else out
        if f.normal.dot(o) < 0:
            f.normal_flip()


def ga_screen_r(y, z, S=ORBIT_SCREEN):
    """Where a point of the face, seen from the front, lies on Orbit's screen: 0 at its middle,
    1 on its edge."""
    A, B, z0, p = S
    return (abs(y/A)**p + abs((z - z0)/B)**p)**(1.0/p)


def acc_screen_face(ctx, screen='#07090E', bezel=ORBIT_YELLOW, led='#2EF58C', deep='#0C9A5E', S=ORBIT_SCREEN, gap=0.034, es=2.3, name='Screen'):
    """Orbit: his face is a screen: a plate of black glass over the whole face with a yellow
    bezel round it, and on it in green light two happy eyes (arcs of dots), two dashes of blush
    on each cheek, a small nose and a wide open smile. The base face's nose and lips come off."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    ga_hide(ctx, 'Lip', 'Nose', 'Tongue', 'Teeth', 'Gum')
    A, B, z0, p = S
    X = Vector((1, 0, 0))

    def scr(y, z, off=0.0):
        return ga_face_pt(ctx, y, z, 0.0)[0] + X*(gap + off)

    def edge(th, k=1.0):
        c, s_ = math.cos(th), math.sin(th)
        return (k*A*math.copysign(abs(c)**(2.0/p), c), z0 + k*B*math.copysign(abs(s_)**(2.0/p), s_))
    n, nr = 56, 7
    bm = bmesh.new()
    c_grid(bm, [[scr(*edge(TAU*k/n, 1.0 - j/float(nr))) for k in range(n)] for j in range(nr)], cap_pt=scr(0.0, z0), closed=True)
    ga_orient(bm, X)
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, screen, rough=0.20, coat=0.10, spec=0.5)], H, coll)
    bb = bmesh.new()
    f2_sweep(bb, [scr(*edge(TAU*k/n), -0.012) for k in range(n)], [0.028]*n, ring=10, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' ' + name + ' bezel', bb, [c_glossy(pfx + ' ' + name + ' bezel', bezel, rough=0.25, metal=0.0, coat=0.8)], H, coll)
    lb = bmesh.new(); db = bmesh.new()
    lit = lambda u, v: scr(u, v, 0.006)
    dim = lambda u, v: scr(u, v, 0.004)
    dot = ga_ring_poly(1.0, 8)
    for s in (1, -1):
        ey, ez = s*0.165, z0 + 0.095
        for (R_, m, r_, a0) in ((0.092, 8, 0.0148, 0.20), (0.056, 5, 0.0135, 0.30)):
            for k in range(m):
                a = a0 + (math.pi - 2.0*a0)*k/(m - 1.0)
                ga_decal(lb, ga_xf2(dot, r_, 0.0, ey + R_*math.cos(a), ez + R_*math.sin(a)), lit, 1, X)
        for k in (-1, 1):
            ga_decal(db, ga_xf2(c_poly('rrect', w=0.024, h=0.0070, r=0.0065), 1.0, 1.05, s*0.270 + k*0.019, z0 - 0.015), dim, 1, X)
    nz = z0 - 0.020
    for (u0, v0, u1, v1) in ((-0.020, 0.016, 0.0, 0.0), (0.020, 0.016, 0.0, 0.0), (0.0, 0.0, 0.0, -0.022)):
        ga_strip(lb, [(u0, nz + v0), (0.5*(u0 + u1), nz + 0.5*(v0 + v1)), (u1, nz + v1)], [0.0055]*3, lit, nj=1)
    W_, Hm, mz = 0.105, 0.125, z0 - 0.085
    poly = [(-W_ + 2.0*W_*k/12.0, mz + 0.010*((-W_ + 2.0*W_*k/12.0)/W_)**2) for k in range(13)]
    poly += [(W_*math.cos(math.pi*k/16.0), mz - Hm*math.sin(math.pi*k/16.0)) for k in range(1, 16)]
    ga_decal(db, poly, dim, 2, X)
    ga_decal(lb, [(0.064*math.cos(TAU*k/20.0), mz - Hm*0.64 + 0.036*math.sin(TAU*k/20.0)) for k in range(20)], lit, 1, X)
    ga_strip(lb, poly + [poly[0]], [0.0060]*(len(poly) + 1), lit, nj=1)
    ga_orient(lb, X)
    f2_obj(pfx + ' ' + name + ' light', lb, [c_glossy(pfx + ' ' + name + ' light', led, rough=0.3, coat=0.0, emit=led, es=es)], H, coll)
    f2_obj(pfx + ' ' + name + ' glow', db, [c_glossy(pfx + ' ' + name + ' glow', deep, rough=0.3, coat=0.0, emit=deep, es=es*0.55)], H, coll)


def acc_screen_hair(ctx, S=ORBIT_SCREEN, clear=1.16, ears=((-0.02, 1.0, 0.10), 0.40), n=250, r=(0.085, 0.120), seed=275, pal=None, off=0.03, name='Hair'):
    """Orbit: wool curls all round his head, clear of the screen and of his two ear hinges."""
    ed, ea = ears
    e = [Vector((ed[0], s*ed[1], ed[2])).normalized() for s in (1, -1)]

    def keep(d):
        if d.z < -0.80 or max(d.dot(e[0]), d.dot(e[1])) > math.cos(ea):
            return False
        if d.x <= 0.0:
            return True
        P, Nn = w_surface(ctx, d)
        return ga_screen_r(P.y, P.z, S) > clear
    ga_head_curls(ctx, name, keep, n=n, r=r, seed=seed, pal=pal or GA_CREAM, off=off)


def acc_metal_ears(ctx, color=ORBIT_YELLOW, steel='#C9CED6', dark='#2A2630', at=(-0.02, 1.0, 0.10), stand=0.16, L=0.56, W=0.27, T=0.050,
                   dirs=((0.0, 0.72, -0.69), (-0.18, -0.38, 0.90)), name='Ears'):
    """Orbit: his ears are yellow enamelled plates, each on a round hinge with a cross-head
    screw at the side of his head and with two small screws along it. `dirs` are the ways the
    left and the right one point: one droops, one is pricked up."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    ga_hide(ctx, 'Ear L', 'Ear R')
    yb = bmesh.new(); sb = bmesh.new(); kb = bmesh.new()
    X = Vector((1, 0, 0))
    m = 22
    half = [(L*k/float(m), 0.5*W*math.sin(math.pi*min(1.0, 0.16 + 0.84*k/float(m)))**0.55*(1.0 - 0.10*k/float(m))) for k in range(m + 1)]
    poly = half + [(u, -v) for (u, v) in reversed(half[:-1])]
    for s, d in ((1, dirs[0]), (-1, dirs[1])):
        P, Nn = ga_head_pt(ctx, (at[0], s*at[1], at[2]), 0.0)
        Hc = P + Nn*stand
        D = Vector(d).normalized()
        Wn = (X - D*X.dot(D)).normalized()          # each plate faces the front
        V = Wn.cross(D).normalized()
        c_prism(yb, poly, T, Hc, D, V, Wn, bevel=0.012)
        h = T*0.5 + 0.014
        c_lathe(yb, [(-h, 0.0), (-h, 0.078), (-h + 0.012, 0.092), (h - 0.012, 0.092), (h, 0.078), (h, 0.0)], 24, c_frame_m4(Hc, Wn))
        f2_sweep(sb, [P - Nn*0.03, Hc], [0.030, 0.030], ring=8, closed=False, caps=True)
        ga_dome(sb, Hc + Wn*h, Wn, 0.050, flat=0.36, seg=14, rows=6)
        for q in (0.0, math.pi/2):
            Uq = D*math.cos(q) + V*math.sin(q); Vq = Wn.cross(Uq)
            # the second slot of the cross is a little deeper than the first, so that their faces share no plane where they cross
            c_prism(kb, c_poly('rrect', w=0.034, h=0.0065, r=0.005), 0.009 if q else 0.008, Hc + Wn*(h + 0.050*0.36 - 0.001), Uq, Vq, Wn)
        for t in (0.46, 0.80):
            ga_dome(sb, Hc + D*(L*t) + Wn*(T*0.5), Wn, 0.019, flat=0.45, seg=10, rows=4)
    for b_ in (yb, sb, kb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, yb, [c_glossy(pfx + ' ' + name, color, rough=0.25, metal=0.0, coat=0.8)], H, coll)
    f2_obj(pfx + ' ' + name + ' screws', sb, [c_glossy(pfx + ' ' + name + ' screw', steel, rough=0.25, metal=0.9, coat=0.3)], H, coll)
    f2_obj(pfx + ' ' + name + ' slots', kb, [f2_mat(pfx + ' ' + name + ' slot', dark, rough=0.5)], H, coll)


def acc_spring_antenna(ctx, d=(0.05, 0.30, 1.0), lean=(0.0, 0.50, 1.0), sink=0.04, base=(0.14, 0.085, 0.058), Hs=0.15, turns=4.0, R=0.046, r=0.0125,
                       ball=0.070, color=ORBIT_YELLOW, steel='#B9BEC8', red='#E8333C', name='Antenna'):
    """Orbit: an antenna on a spring: a yellow socket standing out of his wool, a coil of steel
    wire that starts and ends on its axis, and a red ball on top that glows a little."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, d, 0.0)
    A = Vector(lean).normalized()
    M4 = c_frame_m4(P - A*sink, A)
    M3 = M4.to_3x3(); e1 = M3 @ Vector((1, 0, 0)); e2 = M3 @ Vector((0, 1, 0))
    hb, r0, r1 = base
    yb = bmesh.new(); sb = bmesh.new(); rb = bmesh.new()
    c_lathe(yb, [(0.0, 0.0), (0.0, r0), (hb*0.72, r0*0.94), (hb*0.90, r1*1.22), (hb, r1), (hb + 0.012, r1*0.86), (hb + 0.012, 0.0)], 24, M4)
    top = P + A*(hb - sink + 0.010)
    m = int(turns*14); pts = []
    for k in range(m + 1):
        t = k/float(m)
        rr = R*(1.0 - 0.30*t)*min(1.0, t/0.10, (1.0 - t)/0.10)
        pts.append(top + A*(Hs*t) + (e1*math.cos(TAU*turns*t) + e2*math.sin(TAU*turns*t))*rr)
    tipc = top + A*Hs
    pts.append(tipc + A*0.030)
    f2_sweep(sb, pts, [r]*len(pts), ring=8, closed=False, caps=True)
    bmesh.ops.create_uvsphere(rb, u_segments=20, v_segments=12, radius=ball, matrix=Matrix.Translation(tipc + A*(0.020 + ball*0.92)))
    for b_ in (yb, sb, rb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, yb, [c_glossy(pfx + ' ' + name, color, rough=0.25, metal=0.0, coat=0.8)], H, coll)
    f2_obj(pfx + ' ' + name + ' spring', sb, [c_glossy(pfx + ' ' + name + ' spring', steel, rough=0.28, metal=0.9, coat=0.3)], H, coll)
    f2_obj(pfx + ' ' + name + ' ball', rb, [c_glossy(pfx + ' ' + name + ' ball', red, rough=0.15, coat=1.0, emit=red, es=0.35)], H, coll)


def ga_egg(ctx, pad=0.065):
    """The shell round Orbit's body: pt(ph, z, off) gives a point of it (ph round the body from
    the front, z its height without the lift, off out along the normal) and the normal there;
    also its three radii and its middle."""
    BP = ctx['BP']
    zc = BP['torso_c'][2]
    C0 = Vector(BP['torso_c']) + Vector((0, 0, BP['lift'])); Rr = Vector(BP['torso_r'])
    ax, ay, az = Rr.x + pad, Rr.y + pad, Rr.z + pad

    def pt(ph, z, off=0.0):
        k = max(0.0, 1.0 - ((z - zc)/az)**2)**0.5
        c, s = math.cos(ph), math.sin(ph)
        rr = k/math.sqrt((c/ax)**2 + (s/ay)**2)
        P = Vector((rr*c, rr*s, z - zc))
        Nn = Vector((P.x/ax**2, P.y/ay**2, P.z/az**2)).normalized()
        return C0 + P + Nn*off, Nn
    return pt, (ax, ay, az), C0


def acc_egg_shell(ctx, color='#F2EEE6', ring=ORBIT_YELLOW, pad=0.065, top_z=1.345, cols=48, rows=18, name='Shell'):
    """Orbit: a glossy white shell round his body like an egg, closed underneath, with a yellow
    ring round its neck; his wool collar spills over the top of it."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    pt, (ax, ay, az), C0 = ga_egg(ctx, pad)
    zc = BP['torso_c'][2]
    a0 = math.asin((top_z - zc)/az); a1 = -math.pi/2 + 0.10
    rings = []
    for j in range(rows + 1):
        z = zc + az*math.sin(a0 + (a1 - a0)*j/float(rows))
        rings.append([pt(TAU*k/cols, z)[0] for k in range(cols)])
    bm = bmesh.new()
    c_grid(bm, rings, cap_pt=C0 - Vector((0, 0, az)), closed=True)
    ga_orient(bm, lambda q: q - C0)
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, color, rough=0.16, coat=0.9)], root, coll)
    tb = bmesh.new()
    f2_sweep(tb, rings[0], [0.020]*cols, ring=8, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' ' + name + ' ring', tb, [c_glossy(pfx + ' ' + name + ' ring', ring, rough=0.25, metal=0.0, coat=0.8)], root, coll)


def acc_tool_belt(ctx, pad=0.065, z=0.84, tilt=0.14, w=0.040, leather='#8A5530', pouch='#B8732E', flap='#9A5E24', steel='#C9CED6', yellow=ORBIT_YELLOW,
                  dark='#2A2630', blue='#2F6BFF', buckle_ph=0.12, badge_ph=-0.80, pouch_ph=0.95, panel=(-0.32, 0.70, 0.150, 0.082), name='Belt'):
    """Orbit: a leather tool belt slung round his shell, high on his right and low on his left:
    a steel buckle in front, a round steel badge with a yellow gear on the high side, and on
    the low side a pouch with two pockets that holds a wrench and a screwdriver. Below the belt
    a yellow panel is let into the shell, with three vent slots and a screw at each corner."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    pt, (ax, ay, az), C0 = ga_egg(ctx, pad)
    Z = Vector((0, 0, 1))
    out = lambda q: q - C0

    def zb(ph):
        return z - tilt*math.sin(ph)

    def frame(ph, dz=0.0, off=0.0):
        """A point on the belt line with the belt's direction, the way up the shell and the way out."""
        P, Nn = pt(ph, zb(ph) + dz, off)
        Tg = pt(ph + 0.03, zb(ph + 0.03) + dz, off)[0] - pt(ph - 0.03, zb(ph - 0.03) + dz, off)[0]
        Tg = (Tg - Nn*Tg.dot(Nn)).normalized()
        return P, Tg, Nn.cross(Tg).normalized(), Nn
    bb = bmesh.new(); nb = 96
    c_grid(bb, [[pt(TAU*k/nb, zb(TAU*k/nb) + dv, 0.013)[0] for k in range(nb)] for dv in (-w, 0.0, w)], closed=True)
    ga_orient(bb, out)
    o = f2_obj(pfx + ' ' + name, bb, [f2_mat(pfx + ' ' + name, leather, rough=0.6, sheen=0.1)], root, coll); w_solid(o, 0.020, -1.0)
    sb = bmesh.new(); yb = bmesh.new(); kb = bmesh.new(); pb = bmesh.new(); hb = bmesh.new()
    # the buckle
    P, Tg, Up, Nn = frame(buckle_ph, 0.0, 0.024)
    loop = [P + Tg*u + Up*v for (u, v) in c_poly('rrect', w=0.050, h=0.058, r=0.014)]
    f2_sweep(sb, loop, [0.011]*len(loop), ring=8, closed=True, caps=False)
    f2_sweep(sb, [P - Tg*0.050, P + Tg*0.020], [0.008, 0.008], ring=6, closed=False, caps=True)
    # the gear badge
    P, Tg, Up, Nn = frame(badge_ph, 0.0, 0.016)
    c_lathe(sb, [(0.0, 0.0), (0.0, 0.136), (0.016, 0.136), (0.026, 0.120), (0.026, 0.0)], 28, c_frame_m4(P, Nn))
    gear = []
    for k in range(8):
        a = TAU*k/8.0
        for (da, rr) in ((-0.27, 0.060), (-0.15, 0.090), (0.15, 0.090), (0.27, 0.060)):
            gear.append((rr*math.cos(a + da), rr*math.sin(a + da)))
    c_prism(yb, gear, 0.016, P + Nn*(0.026 + 0.008), Tg, Up, Nn)
    ga_dome(kb, P + Nn*(0.026 + 0.016), Nn, 0.030, flat=0.30, seg=14, rows=5)
    for k in range(6):
        a = TAU*(k + 0.5)/6.0
        ga_dome(kb, P + Nn*0.026 + (Tg*math.cos(a) + Up*math.sin(a))*0.112, Nn, 0.010, flat=0.5, seg=8, rows=4)
    # the pouch and its tools
    P, Tg, Up, Nn = frame(pouch_ph, 0.0, 0.0)
    Wp = Vector((Nn.x, Nn.y, 0.0)).normalized(); U = Z.cross(Wp).normalized()
    Dp, Wh, Hh = 0.085, 0.120, 0.095
    Cp = P + Wp*(Dp*0.5 + 0.016) - Z*(Hh - 0.035)
    n0 = len(pb.faces)
    c_prism(pb, c_poly('rrect', w=Wh, h=Hh, r=0.022), Dp, Cp, U, Z, Wp, bevel=0.014)
    n1 = len(pb.faces)
    for k in (-1, 1):
        Cq = Cp + Wp*(Dp*0.5 + 0.004) + U*(k*0.058)
        c_prism(pb, c_poly('rrect', w=0.050, h=0.052, r=0.012), 0.012, Cq - Z*0.030, U, Z, Wp, bevel=0.004)
        c_prism(pb, c_poly('rrect', w=0.053, h=0.024, r=0.010), 0.016, Cq + Z*0.030, U, Z, Wp, bevel=0.004)
        ga_dome(yb, Cq + Z*0.022 + Wp*0.009, Wp, 0.010, flat=0.5, seg=8, rows=4)
    pb.faces.ensure_lookup_table()
    for f in pb.faces[n1:]:
        f.material_index = 1
    Bt = Cp + Z*Hh
    At = (Z - U*0.16).normalized(); Ut = At.cross(Wp).normalized()
    c_prism(sb, c_poly('rrect', w=0.015, h=0.085, r=0.006), 0.012, Bt - U*0.055 + At*0.050, Ut, At, Wp, bevel=0.003)
    R_, f0, sw = 0.045, 0.52, 0.017
    jaw = [(R_*math.sin(f0 + (TAU - 2.0*f0)*k/20.0), R_*math.cos(f0 + (TAU - 2.0*f0)*k/20.0)) for k in range(21)]
    jaw += [(-sw, R_*math.cos(f0)), (-sw, -0.004), (sw, -0.004), (sw, R_*math.cos(f0))]
    c_prism(sb, jaw, 0.014, Bt - U*0.055 + At*(0.135 + R_*0.6), Ut, At, Wp, bevel=0.003)
    As = (Z + U*0.14).normalized(); Us = As.cross(Wp).normalized()
    B2 = Bt + U*0.052 - As*0.030
    c_lathe(hb, [(0.0, 0.0), (0.0, 0.024), (0.012, 0.029), (0.074, 0.029), (0.086, 0.022), (0.094, 0.012), (0.094, 0.0)], 12, c_frame_m4(B2, As))
    f2_sweep(sb, [B2 + As*0.090, B2 + As*0.215], [0.0085, 0.0085], ring=8, closed=False, caps=True)
    c_prism(sb, [(-0.012, 0.0), (0.012, 0.0), (0.014, 0.030), (-0.014, 0.030)], 0.006, B2 + As*0.212, Us, As, Wp)
    # the belly panel
    ph0, zp, hw, hh = panel
    P0 = pt(ph0, zp)[0]; rr = math.hypot(P0.x - C0.x, P0.y - C0.y)
    plc = lambda off: (lambda u, v: pt(ph0 + u/rr, zp + v, off)[0])
    rect = c_poly('rrect', w=hw, h=hh, r=0.034)
    qb = bmesh.new()
    ga_decal(qb, rect, plc(0.012), 3, out)
    tb = bmesh.new()
    f2_sweep(tb, [plc(0.010)(u, v) for (u, v) in rect], [0.010]*len(rect), ring=6, closed=True, caps=False)
    vb = bmesh.new()
    for k in range(3):
        ga_decal(vb, ga_xf2(c_poly('rrect', w=0.034, h=0.0085, r=0.008), 1.0, 1.05, 0.004 + 0.046*k, -0.006), plc(0.016), 1, out)
    for (u, v) in ((-hw + 0.030, hh - 0.028), (hw - 0.030, hh - 0.028), (-hw + 0.030, -hh + 0.028), (hw - 0.030, -hh + 0.028)):
        ga_dome(sb, plc(0.014)(u, v), pt(ph0 + u/rr, zp + v)[1], 0.011, flat=0.5, seg=8, rows=4)
    for b_ in (sb, yb, kb, pb, hb, tb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    ms = c_glossy(pfx + ' ' + name + ' steel', steel, rough=0.25, metal=0.9, coat=0.3)
    my = c_glossy(pfx + ' ' + name + ' yellow', yellow, rough=0.25, metal=0.0, coat=0.8)
    md = f2_mat(pfx + ' ' + name + ' dark', dark, rough=0.5)
    o = f2_obj(pfx + ' ' + name + ' steel', sb, [ms], root, coll); c_sharp(o, 40)
    o = f2_obj(pfx + ' ' + name + ' gear', yb, [my], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' ' + name + ' rivets', kb, [md], root, coll)
    o = f2_obj(pfx + ' Pouch', pb, [f2_mat(pfx + ' Pouch', pouch, rough=0.6, sheen=0.1), f2_mat(pfx + ' Pouch flap', flap, rough=0.6, sheen=0.1)], root, coll)
    f2_obj(pfx + ' Screwdriver', hb, [c_glossy(pfx + ' Screwdriver', blue, rough=0.3, coat=0.6)], root, coll)
    f2_obj(pfx + ' Panel', qb, [my], root, coll)
    f2_obj(pfx + ' Panel rim', tb, [my], root, coll)
    f2_obj(pfx + ' Panel vents', vb, [md], root, coll)


def acc_wool_tail(ctx, at=(-0.50, 0.0, 0.66), r=0.135, seed=276, pal=None, name='Tail'):
    """Orbit: a round tuft of wool for a tail, low on the back of his shell."""
    root, coll, pfx, BP, M = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M']
    rnd = random.Random(seed)
    P0 = Vector(at) + Vector((0, 0, BP['lift']))
    specs = [(P0, r, 2)]
    for k in range(7):
        a = TAU*k/7.0
        specs.append((P0 + Vector((-0.045 + 0.03*rnd.random(), math.cos(a)*r*0.62, math.sin(a)*r*0.62)), r*rnd.uniform(0.52, 0.66), 2))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal or GA_CREAM, seed, lump=0.2, freq=2.0), [M['wool']], root, coll)


def acc_bellows_limbs(ctx, rubber='#3A3340', white='#F2EEE6', yellow=ORBIT_YELLOW, r_arm=0.072, r_leg=0.078, rib=0.060, amp=0.17, pad=0.065, name='Limbs'):
    """Orbit: arms and legs of ribbed dark bellows, with a white ball joint where each arm
    leaves the shell, a white collar round each leg there, and at each wrist a white cuff with a
    yellow band. The base arms, hands, legs and hooves come off."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    ga_hide(ctx, 'Arm L', 'Arm R', 'Hand L', 'Hand R', 'Legs', 'Hooves')
    pt, (ax, ay, az), C0 = ga_egg(ctx, pad)
    rb = bmesh.new(); wb = bmesh.new(); yb = bmesh.new()
    for s, side in ((1, 'L'), (-1, 'R')):
        path = ga_resample(ctx['body']['arm_paths'][side], rib/4.0)
        n = len(path)
        f2_sweep(rb, path, [r_arm*(1.0 + amp*math.cos(TAU*k/4.0)) for k in range(n)], ring=10, closed=False, caps=True)
        # the first point of the arm outside the shell takes the joint
        j0 = next((k for k, q in enumerate(path) if ((q.x - C0.x)/ax)**2 + ((q.y - C0.y)/ay)**2 + ((q.z - C0.z)/az)**2 > 1.0), 1)
        bmesh.ops.create_uvsphere(wb, u_segments=18, v_segments=12, radius=r_arm*1.50, matrix=Matrix.Translation(path[j0]))
        Tg = (path[-1] - path[-4]).normalized()
        c_lathe(wb, [(-0.075, 0.0), (-0.075, r_arm*1.18), (-0.060, r_arm*1.30), (0.0, r_arm*1.30), (0.012, r_arm*1.15), (0.012, 0.0)], 20, c_frame_m4(path[-1], Tg))
        add_torus(yb, c_frame_m4(path[-1] - Tg*0.034, Tg), r_arm*1.30, 0.014, 24, 8)
        z_hi, z_lo = 0.58, 0.25
        m = int(round((z_hi - z_lo)/(rib/4.0))); rings = []
        for k in range(m + 1):
            P, A, e1, e2 = ga_leg_frame(BP, s, z_hi + (z_lo - z_hi)*k/float(m))
            rr = r_leg*(1.0 + amp*math.cos(TAU*k/4.0))
            rings.append([P + (e1*math.cos(TAU*j/12.0) + e2*math.sin(TAU*j/12.0))*rr for j in range(12)])
        c_grid(rb, rings, closed=True)
        P, A, e1, e2 = ga_leg_frame(BP, s, 0.4925)
        c_lathe(wb, [(-0.052, 0.0), (-0.052, r_leg*1.22), (-0.040, r_leg*1.36), (0.040, r_leg*1.36), (0.052, r_leg*1.22), (0.052, 0.0)], 20, c_frame_m4(P, A))
    for b_ in (rb, wb, yb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, rb, [f2_mat(pfx + ' ' + name, rubber, rough=0.42, coat=0.15)], root, coll)
    f2_obj(pfx + ' ' + name + ' cuffs', wb, [c_glossy(pfx + ' ' + name + ' cuff', white, rough=0.16, coat=0.9)], root, coll)
    f2_obj(pfx + ' ' + name + ' bands', yb, [c_glossy(pfx + ' ' + name + ' band', yellow, rough=0.25, metal=0.0, coat=0.8)], root, coll)


def acc_gripper_hand(ctx, side='L', metal='#4A4452', yellow=ORBIT_YELLOW, name='Gripper'):
    """Orbit: a three-fingered gripper for a hand: a dark round palm and three short stout
    fingers, curled a little, each with a yellow knuckle."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd = ga_hand(ctx, side)[:2]
    M3 = c_frame_m4(Vector(), hd).to_3x3(); Y = M3 @ Vector((1, 0, 0)); Zh = M3 @ Vector((0, 1, 0))
    mb = bmesh.new(); yb = bmesh.new()
    Pc = hc + hd*0.045
    bmesh.ops.create_uvsphere(mb, u_segments=16, v_segments=10, radius=0.066, matrix=Matrix.Translation(Pc))
    for k in range(3):
        a = TAU*k/3.0 + 0.5
        Rd = Y*math.cos(a) + Zh*math.sin(a)
        b0 = Pc + Rd*0.040 + hd*0.030
        f2_sweep(mb, [b0, b0 + hd*0.060 + Rd*0.034, b0 + hd*0.118 + Rd*0.020, b0 + hd*0.150 - Rd*0.006], [0.025, 0.024, 0.021, 0.017], ring=8, closed=False, caps=True)
        bmesh.ops.create_uvsphere(yb, u_segments=10, v_segments=6, radius=0.016, matrix=Matrix.Translation(b0 + hd*0.060 + Rd*0.054))
    for b_ in (mb, yb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, mb, [c_glossy(pfx + ' ' + name, metal, rough=0.32, metal=0.7, coat=0.3)], root, coll)
    f2_obj(pfx + ' ' + name + ' knuckles', yb, [c_glossy(pfx + ' ' + name + ' knuckle', yellow, rough=0.25, metal=0.0, coat=0.8)], root, coll)


def ga_magnet_frame(ctx, side, up, face, Rc, w):
    """Where Orbit's magnet sits on his hand: the hand, the middle of the magnet's bend, and its
    three axes (across the two arms, along them, and out of its face)."""
    hc = ga_hand(ctx, side)[0]
    V = Vector(up).normalized()
    Wn = Vector(face); Wn = (Wn - V*Wn.dot(V)).normalized()
    U = V.cross(Wn).normalized()
    return hc, hc + V*(Rc + w*0.5 + 0.035), U, V, Wn


def acc_magnet_hand(ctx, side='R', up=(0.10, -0.12, 0.99), face=(1.0, 0.10, -0.05), Rc=0.115, w=0.076, d=0.084, Lp=0.17, tip=0.060, red='#D8242C',
                    blue='#2F6BFF', steel='#D4D8DE', metal='#4A4452', name='Magnet'):
    """Orbit: his right hand is a horseshoe magnet: a square bar bent into a U on a dark ball
    joint, one arm red and one blue, with steel ends."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, C, U, V, Wn = ga_magnet_frame(ctx, side, up, face, Rc, w)
    nb = 14
    cl = [(-Rc, Lp), (-Rc, Lp - tip), (-Rc, (Lp - tip)*0.5), (-Rc, 0.0)]
    cl += [(Rc*math.cos(math.pi + math.pi*k/nb), Rc*math.sin(math.pi + math.pi*k/nb)) for k in range(1, nb)]
    cl += [(Rc, 0.0), (Rc, (Lp - tip)*0.5), (Rc, Lp - tip), (Rc, Lp)]
    bm = bmesh.new(); rings = []
    for i, (u, v) in enumerate(cl):
        a = cl[max(0, i - 1)]; b = cl[min(len(cl) - 1, i + 1)]
        tu, tv = b[0] - a[0], b[1] - a[1]; tl = math.hypot(tu, tv)
        Nq = U*(-tv/tl) + V*(tu/tl)
        P = C + U*u + V*v
        rings.append([bm.verts.new(P + Nq*(sa*w*0.5) + Wn*(sb_*d*0.5)) for (sa, sb_) in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    mid = len(cl)//2
    for i in range(len(cl) - 1):
        mi = 2 if i in (0, len(cl) - 2) else (0 if i < mid else 1)
        for j in range(4):
            f = bm.faces.new((rings[i][j], rings[i][(j + 1) % 4], rings[i + 1][(j + 1) % 4], rings[i + 1][j])); f.material_index = mi
    for ring_ in (rings[0], rings[-1]):
        f = bm.faces.new(ring_); f.material_index = 2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name + ' red', red, rough=0.3, coat=0.6), c_glossy(pfx + ' ' + name + ' blue', blue, rough=0.3, coat=0.6),
                                      c_glossy(pfx + ' ' + name + ' steel', steel, rough=0.25, metal=0.9, coat=0.3)], root, coll)
    c_sharp(o, 40)
    jb = bmesh.new()
    bmesh.ops.create_uvsphere(jb, u_segments=16, v_segments=10, radius=0.064, matrix=Matrix.Translation(hc + V*0.010))
    f2_obj(pfx + ' ' + name + ' joint', jb, [c_glossy(pfx + ' ' + name + ' joint', metal, rough=0.32, metal=0.7, coat=0.3)], root, coll)


def acc_magnet_pull(ctx, side='R', up=(0.10, -0.12, 0.99), face=(1.0, 0.10, -0.05), Rc=0.115, w=0.076, Lp=0.17, gap=0.15, R=0.100, steel='#C4C9D2',
                    dark='#3A3340', arc='#6FE8FF', spark='#FFD23F', seed=95, name='Nut'):
    """Orbit: a six-sided steel nut leaps up to his magnet, for the stills: two crooked arcs of
    blue light from the magnet's ends to the nut, and three yellow strokes beyond it."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, C, U, V, Wn = ga_magnet_frame(ctx, side, up, face, Rc, w)
    rnd = random.Random(seed)
    Cn = C + V*(Lp + gap + R*0.75) - U*0.02
    An = (Wn*0.78 + V*0.42 + U*0.46).normalized()
    nb = bmesh.new(); kb = bmesh.new(); ab = bmesh.new(); pb = bmesh.new()
    h = R*0.46; Ri = R*0.50
    c_lathe(nb, [(-h, Ri), (-h, R*0.90), (-h + 0.014, R), (h - 0.014, R), (h, R*0.90), (h, Ri), (-h, Ri)], 6, c_frame_m4(Cn, An))
    c_lathe(kb, [(-h*0.96, Ri*0.84), (h*0.96, Ri*0.84)], 14, c_frame_m4(Cn, An))
    for sg in (-1, 1):
        a = C + U*(sg*Rc) + V*(Lp + 0.004)
        b = Cn - V*(R*0.70) + U*(sg*R*0.30)
        pts = [a] + [a.lerp(b, k/5.0) + U*rnd.uniform(-0.035, 0.035) + Wn*rnd.uniform(-0.02, 0.02) for k in range(1, 5)] + [b]
        f2_sweep(ab, pts, [0.010, 0.009, 0.009, 0.008, 0.008, 0.006], ring=6, closed=False, caps=True)
    Xc = Vector((1, 0, 0)); Uc = Vector((0, 1, 0)); Vc = Vector((0, 0, 1))
    for k in range(3):
        a = math.pi*0.5 + 0.55 + 0.42*(k - 1)
        dd = Uc*math.cos(a) + Vc*math.sin(a)
        Lk = 0.085 if k == 1 else 0.065
        c_prism(pb, ga_xf2(c_poly('rrect', w=Lk*0.5, h=0.013, r=0.011), 1.0, a), 0.018, Cn + dd*(R + 0.055 + Lk*0.5), Uc, Vc, Xc, bevel=0.005)
    for b_ in (nb, ab, pb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' ' + name, nb, [c_glossy(pfx + ' ' + name, steel, rough=0.22, metal=0.9, coat=0.3)], root, coll, smooth=False)
    f2_obj(pfx + ' ' + name + ' thread', kb, [f2_mat(pfx + ' ' + name + ' thread', dark, rough=0.5)], root, coll)
    f2_obj(pfx + ' ' + name + ' arcs', ab, [c_glossy(pfx + ' ' + name + ' arc', arc, rough=0.3, coat=0.0, emit=arc, es=6.0)], root, coll)
    f2_obj(pfx + ' ' + name + ' sparks', pb, [c_glossy(pfx + ' ' + name + ' spark', spark, rough=0.35, coat=0.3, emit=spark, es=0.6)], root, coll)


def acc_thruster_hooves(ctx, metal='#4A4452', yellow=ORBIT_YELLOW, steel='#C9CED6', glow='#3FC8FF', top=0.27, R=(0.090, 0.112, 0.138), name='Thrusters'):
    """Orbit: his hooves are thrusters: six-sided dark nozzles that widen to the ground, a
    yellow band with a screw on each side round the top of each, and a band of blue light round
    the mouth."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    mb = bmesh.new(); yb = bmesh.new(); gb = bmesh.new(); sb = bmesh.new()
    Z = Vector((0, 0, 1))
    z1, z0 = top - 0.020, top - 0.085
    r1 = R[0]; r0 = R[0] + (R[1] - R[0])*(z1 - z0)/(z1 - top*0.55)
    for s in (1, -1):
        Cn = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, BP['lift']))
        M4 = c_frame_m4(Cn, Z) @ Matrix.Rotation(math.pi/6, 4, 'Z')
        c_lathe(mb, [(top, 0.0), (top, R[0]*0.80), (z1, R[0]), (top*0.55, R[1]), (0.035, R[2]), (0.0, R[2]*0.94), (0.0, R[2]*0.70), (0.045, R[2]*0.62), (0.045, 0.0)], 6, M4)
        c_lathe(yb, [(z1, r1), (z1, r1 + 0.011), (z0, r0 + 0.011), (z0, r0)], 6, M4)
        c_lathe(gb, [(0.030, R[2]*0.988), (0.030, R[2]*0.988 + 0.006), (0.006, R[2]*0.948 + 0.006), (0.006, R[2]*0.948)], 6, M4)
        for k in range(6):
            a = math.pi/3*k
            Dk = Vector((math.cos(a), math.sin(a), 0.0))
            ga_dome(sb, Cn + Dk*((0.5*(r0 + r1) + 0.011)*0.866) + Z*(0.5*(z0 + z1)), Dk, 0.012, flat=0.5, seg=8, rows=4)
    for b_ in (mb, yb, gb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' ' + name, mb, [c_glossy(pfx + ' ' + name, metal, rough=0.32, metal=0.7, coat=0.3)], root, coll); c_sharp(o, 30)
    o = f2_obj(pfx + ' ' + name + ' bands', yb, [c_glossy(pfx + ' ' + name + ' band', yellow, rough=0.25, metal=0.0, coat=0.8)], root, coll); c_sharp(o, 30)
    o = f2_obj(pfx + ' ' + name + ' light', gb, [c_glossy(pfx + ' ' + name + ' light', glow, rough=0.3, coat=0.0, emit=glow, es=3.0)], root, coll); c_sharp(o, 30)
    f2_obj(pfx + ' ' + name + ' screws', sb, [c_glossy(pfx + ' ' + name + ' screw', steel, rough=0.25, metal=0.9, coat=0.3)], root, coll)


def acc_thruster_flames(ctx, cols=('#1238FF', '#1C9CFF', '#9CE4FF'), L=0.16, R=0.112, es=2.0, name='Flames'):
    """Orbit: a short blue flame under each thruster, for the stills: a wide blue skirt, a
    longer light-blue tongue inside it and a pale core that reaches furthest."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Z = Vector((0, 0, 1))
    bms = [bmesh.new() for _ in cols]
    for s in (1, -1):
        Cn = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, BP['lift'] + 0.012))
        for i, b_ in enumerate(bms):
            k = 1.0 - 0.27*i; Lk = L*(0.62 + 0.19*i)
            # each inner flame starts a little lower than the one round it, so that their flat tops share no plane
            c_lathe(b_, [(0.0, 0.0), (0.0, R*k), (-Lk*0.30, R*k*0.86), (-Lk*0.70, R*k*0.42), (-Lk, 0.0)], 14, c_frame_m4(Cn - Z*(0.003*i), Z))
    for i, b_ in enumerate(bms):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + ' %d' % i, b_, [c_glossy(pfx + ' ' + name + ' %d' % i, '#040A2A', rough=0.6, coat=0.0, emit=cols[i], es=es*(1.0 + 0.25*i), spec=0.0)], root, coll)


CAST['Orbit'] = ga_cast('Orbit', 275, arm_l=ARM_OPEN_L, arm_r=ARM_MAG_R, crown=False, eyes=False,
                        body=dict(lift=0.22),
                        head=dict(snout_amt=0.12),
                        skin=dict(muzzle='#2A2E3A', blush_k=0.0, rough=0.35, sheen=0.1),
                        face=dict(m_w=0.10, m_h=0.08, m_depth=0.08, teeth_n=0, tongue='none', cheek_amp=0.0),
                        keep=ga_closed_keep(0.30, 1.24),
                        acc=[('acc_screen_face', dict()),
                             ('acc_screen_hair', dict()),
                             ('acc_metal_ears', dict()),
                             ('acc_spring_antenna', dict()),
                             ('acc_egg_shell', dict()),
                             ('acc_tool_belt', dict()),
                             ('acc_wool_tail', dict()),
                             ('acc_bellows_limbs', dict()),
                             ('acc_gripper_hand', dict(side='L')),
                             ('acc_magnet_hand', dict()),
                             ('acc_thruster_hooves', dict()),
                             ('acc_magnet_pull', dict()),
                             ('acc_thruster_flames', dict())])
CAST['Orbit']['wool'] = GA_CREAM


# ---- 096 Urze

GA_HEATHER = ('#B04C9A', '#C866B0', '#9A3E8A')


def acc_sweep_horns(ctx, keys=((-0.04, 0.20, 0.40), (-0.14, 0.33, 0.62), (-0.32, 0.50, 0.68), (-0.46, 0.68, 0.56), (-0.44, 0.82, 0.38)), R0=0.108, R1=0.032,
                    ridges=22, color='#C8B08A', dark='#AC9268', rough=0.6, sink=0.06, name='Horns'):
    """Urze: slender horns that rise from the crown, sweep back and curve out and down to blunt
    round tips. `keys` are the points the left one passes through (the right one mirrors it);
    ridged, in two tones. Each horn's path is kept in ctx['horn_paths']."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for s in (1, -1):
        ks = [Vector((x, s*y, z)) for (x, y, z) in keys]
        ks = [ks[0] + (ks[0] - ks[1]).normalized()*sink] + ks
        path = catmull_open(ks, 10)
        m = len(path)
        acc = [0.0]
        for i in range(1, m):
            acc.append(acc[-1] + (path[i] - path[i - 1]).length)
        seg_t = [a/acc[-1] for a in acc]
        rad = []
        for t in seg_t:
            tip = math.sqrt(max(0.0, 1.0 - ((t - 0.96)/0.04)**2)) if t > 0.96 else 1.0
            rad.append(max(0.004, (R0 + (R1 - R0)*t**0.85)*(1.0 + 0.05*math.cos(TAU*ridges*t))*tip))
        ga_tube(bm, path, rad, ring=16, closed=False, caps=True, mat_of=lambda i: 1 if math.cos(TAU*ridges*seg_t[min(i, m - 1)]) < -0.35 else 0)
        ctx.setdefault('horn_paths', {})[s] = (path, rad)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Horn', color, rough=rough, metal=0.0, coat=0.3),
                                  c_glossy(pfx + ' Horn ridge', dark, rough=rough + 0.1, metal=0.0, coat=0.2)], H, coll)


def acc_long_fleece(ctx, palette=None, rows=((1.25, 15, 0.26, 0.072), (1.09, 19, 0.32, 0.076), (0.93, 21, 0.36, 0.078), (0.77, 19, 0.36, 0.076),
                                             (0.62, 15, 0.30, 0.070)), pad=0.07, wave=0.040, arms=(7, 0.24, 0.060), seed=96, lite=False, name='Fleece'):
    """Urze: a long shaggy fleece: locks of wool in rows round her body (each row: its height,
    how many locks, their length and thickness), every lock hanging in a slow wave and thinning
    to its end, and a ring of shorter locks over each shoulder. `lite` makes fewer, simpler
    locks for the game."""
    root, coll, pfx, BP, M, C = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M'], ctx['C']
    rnd = random.Random(seed)
    C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r']); lift = BP['lift']
    Z = Vector((0, 0, 1))
    m = 3 if lite else 5
    specs = []

    def lock(P, out, side, L, r):
        ph = rnd.uniform(0, TAU)
        for i in range(m):
            t = i/(m - 1.0)
            q = P + out*(0.05*math.sin(math.pi*min(1.0, t*1.4))) - Z*(L*t) + side*(wave*math.sin(ph + 5.0*t)*t)
            specs.append((q, r*(1.0 - 0.55*t)*rnd.uniform(0.88, 1.12), 1 if (lite or i >= 3) else 2, (0.90, 0.90, 1.95) if lite else (0.86, 0.86, 1.55)))
    for (zz, n, L, r) in rows:
        n = int(round(n*0.56)) if lite else n
        a_off = rnd.uniform(0, TAU)
        for k in range(n):
            a = a_off + TAU*k/n + rnd.uniform(-0.07, 0.07)
            z0 = zz + rnd.uniform(-0.04, 0.04)
            sh = math.sqrt(max(0.12, 1.0 - ((z0 - C0.z)/Rr.z)**2))
            out = Vector((math.cos(a), math.sin(a), 0.0))
            P = Vector((C0.x + (Rr.x + pad)*sh*math.cos(a), C0.y + (Rr.y + pad)*sh*math.sin(a), z0 + lift))
            lock(P, out, Vector((-math.sin(a), math.cos(a), 0.0)), L*rnd.uniform(0.82, 1.15), r*(1.28 if lite else 1.0))
    na, La, ra = arms
    for s, sd in ((1, 'L'), (-1, 'R')):
        path = ctx['body']['arm_paths'][sd]
        P0 = path[max(1, len(path)//6)]
        for k in range(na if not lite else max(3, na - 3)):
            a = TAU*k/na + 0.3
            out = Vector((0.75*math.cos(a), s*abs(math.sin(a))*0.9 + s*0.25, 0.0)).normalized()
            lock(P0 + out*0.085 + Z*0.05, out, Z.cross(out), La*rnd.uniform(0.85, 1.15), ra)
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, palette or C['wool'], seed, lump=0.24, freq=2.6), [M['wool']], root, coll)


def acc_head_locks(ctx, n=7, az=(1.25, 2.75), zz=(-0.34, -0.12), L=(0.20, 0.32), r=0.062, m=5, seed=97, palette=None, name='Locks'):
    """Urze: locks of wool that hang from behind her ears down her neck (m curls to a lock: the
    game's have three, fatter)."""
    H, coll, pfx, M, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M'], ctx['C']
    rnd = random.Random(seed)
    Z = Vector((0, 0, 1)); specs = []
    for s in (1, -1):
        for k in range(n):
            a = az[0] + (az[1] - az[0])*(k + rnd.uniform(0.2, 0.8))/n
            z0 = rnd.uniform(*zz)
            c = math.sqrt(max(0.0, 1.0 - z0*z0))
            P, Nn = w_surface(ctx, (c*math.cos(a), s*c*math.sin(a), z0))
            out = Vector((Nn.x, Nn.y, 0.0)).normalized()
            Ll = rnd.uniform(*L); ph = rnd.uniform(0, TAU)
            for i in range(m):
                t = i/(m - 1.0)
                q = P + Nn*0.03 + out*(0.03*t) - Z*(Ll*t) + Z.cross(out)*(0.03*math.sin(ph + 5.0*t)*t)
                specs.append((q, r*(1.0 - 0.5*t)*rnd.uniform(0.9, 1.1), 1 if t > 0.6 else 2, (0.86, 0.86, 1.5 if m >= 5 else 1.9)))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, palette or C['wool'], seed, lump=0.24, freq=2.6), [M['wool']], H, coll)


def ga_collar_pt(ctx, z, R, w, tilt, bulge=0.012):
    """A woven collar round the neck: pt(a, v) for the angle a from the front and v from -1 (its
    lower edge) to 1; it sits a little lower in front."""
    BP = ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c'])

    def pt(a, v, off=0.0):
        rr = R + bulge*(1.0 - v*v) - 0.020*v + off
        return Vector((nc.x + rr*1.03*math.cos(a), nc.y + rr*math.sin(a), z + lift + v*w*0.5 - tilt*math.cos(a)))
    return pt, nc


def acc_woven_collar(ctx, z=1.29, R=0.47, w=0.150, tilt=0.05, red='#7E1230', white='#F6EFE2', diamonds=11, cols=154, rows=11, name='Collar'):
    """Urze: a woven collar: a heather-red band with a row of white diamonds, each with a red
    heart, between two white lines. The pattern is in the faces themselves, like the weave."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    pt, nc = ga_collar_pt(ctx, z, R, w, tilt)
    bm = bmesh.new()
    vv = [[bm.verts.new(pt(TAU*k/cols, -1.0 + 2.0*j/rows)) for k in range(cols)] for j in range(rows + 1)]
    for j in range(rows):
        v = -1.0 + 2.0*(j + 0.5)/rows
        for k in range(cols):
            u = (k + 0.5)/cols*diamonds
            q = abs(u - math.floor(u) - 0.5)*2.0 + abs(v)/0.62
            f = bm.faces.new((vv[j][k], vv[j][(k + 1) % cols], vv[j + 1][(k + 1) % cols], vv[j + 1][k]))
            f.material_index = 1 if (j in (1, rows - 2) or (1 < j < rows - 2 and 0.46 < q < 1.0)) else 0
    ga_orient(bm, lambda q: Vector((q.x - nc.x, q.y - nc.y, 0.0)))
    mr = c_add_bump(f2_mat(pfx + ' ' + name, red, rough=0.7, sheen=0.06), scale=220.0, strength=0.12, dist=0.001)
    mw = c_add_bump(f2_mat(pfx + ' ' + name + ' white', white, rough=0.7, sheen=0.06), scale=220.0, strength=0.12, dist=0.001)
    o = f2_obj(pfx + ' ' + name, bm, [mr, mw], root, coll); w_solid(o, 0.024, -1.0)


def acc_brass_bell(ctx, z=1.29, R=0.47, w=0.150, tilt=0.05, size=0.108, fwd=0.040, brass='#D9A63A', dark='#7A5A1E', strap='#6A3A22', name='Bell'):
    """Urze: a brass bell on a short strap from the front of her collar: round shoulders, a
    flared mouth with a rolled lip, a line round its waist and a clapper inside."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    pt, nc = ga_collar_pt(ctx, z, R, w, tilt)
    top = pt(0.0, -1.0, 0.010) + Vector((fwd, 0.0, -0.012))
    A = Vector((0.10, 0.0, -1.0)).normalized()
    k = size/0.104
    bb = bmesh.new(); kb = bmesh.new(); sb = bmesh.new()
    M4 = c_frame_m4(top + A*0.030, A)
    c_lathe(bb, [(0.0, 0.0), (0.0, 0.020*k), (0.008*k, 0.040*k), (0.030*k, 0.064*k), (0.072*k, 0.076*k), (0.098*k, 0.092*k), (0.108*k, 0.104*k), (0.116*k, 0.102*k),
                 (0.110*k, 0.090*k), (0.085*k, 0.072*k), (0.085*k, 0.0)], 28, M4)
    add_torus(bb, M4 @ Matrix.Translation(Vector((0, 0, 0.050*k))), 0.0715*k, 0.0045*k, 28, 6)
    add_torus(bb, c_frame_m4(top + A*0.012, Vector((0, 1, 0))), 0.020*k, 0.006*k, 16, 6)
    bmesh.ops.create_uvsphere(kb, u_segments=12, v_segments=8, radius=0.026*k, matrix=M4 @ Matrix.Translation(Vector((0, 0, 0.112*k))))
    f2_sweep(sb, [pt(0.0, -0.4, 0.014), top + Vector((0.004, 0.0, 0.004)), top + A*0.010], [0.012, 0.011, 0.010], ring=6, closed=False, caps=True)
    for b_ in (bb, kb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, bb, [c_glossy(pfx + ' ' + name, brass, rough=0.28, metal=0.85, coat=0.4)], root, coll)
    f2_obj(pfx + ' ' + name + ' clapper', kb, [c_glossy(pfx + ' ' + name + ' clapper', dark, rough=0.35, metal=0.8, coat=0.3)], root, coll)
    f2_obj(pfx + ' ' + name + ' strap', sb, [f2_mat(pfx + ' ' + name + ' strap', strap, rough=0.6)], root, coll)


def ga_heather(sb, fbs, base, D, L, rnd, n=13, bend=0.04, r=0.0080, bloom=0.021, lite=False):
    """One spike of heather from `base` along D: a thin stem that leans a little, and little
    round blossoms up its upper two thirds, in the tones of fbs (one bmesh per tone). `lite`
    makes a spike of five big blossoms of twenty faces each on a four-sided stem, for the game."""
    D = Vector(D).normalized()
    M3 = c_frame_m4(Vector(), D).to_3x3(); e1 = M3 @ Vector((1, 0, 0)); e2 = M3 @ Vector((0, 1, 0))
    lean = (e1*rnd.uniform(-1, 1) + e2*rnd.uniform(-1, 1))*bend

    def at(t):
        return base + D*(L*t) + lean*(t*t)
    if lite:
        f2_sweep(sb, [at(0.0), at(0.5), at(1.0)], [r*1.6, r*1.4, r*1.0], ring=4, closed=False, caps=True)
        for i in range(5):
            t = 0.34 + 0.66*(i + 0.5)/5.0
            a = 2.4*i + rnd.uniform(-0.3, 0.3)
            P = at(t) + (e1*math.cos(a) + e2*math.sin(a))*(bloom*0.9*(1.25 - 0.75*t))
            bmesh.ops.create_icosphere(fbs[i % len(fbs)], subdivisions=1, radius=bloom*1.9*(1.15 - 0.45*t), matrix=Matrix.Translation(P))
        return
    f2_sweep(sb, [at(k/4.0) for k in range(5)], [r, r*0.95, r*0.85, r*0.75, r*0.6], ring=5, closed=False, caps=True)
    for i in range(n):
        t = 0.30 + 0.70*(i + 0.5)/n
        a = 2.4*i + rnd.uniform(-0.3, 0.3)
        P = at(t) + (e1*math.cos(a) + e2*math.sin(a))*(bloom*1.15*(1.25 - 0.75*t))
        bmesh.ops.create_uvsphere(fbs[rnd.randrange(len(fbs))], u_segments=6, v_segments=4, radius=bloom*(1.15 - 0.45*t)*rnd.uniform(0.85, 1.15),
                                  matrix=Matrix.Translation(P))


def ga_heather_out(ctx, name, sb, fbs, parent, stem='#5E7A3A', tones=None):
    coll, pfx = ctx['coll'], ctx['pfx']
    tones = tones or GA_HEATHER
    for b_ in [sb] + list(fbs):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' stems', sb, [f2_mat(pfx + ' ' + name + ' stem', stem, rough=0.6)], parent, coll)
    for i, b_ in enumerate(fbs):
        f2_obj(pfx + ' ' + name + ' bloom %d' % i, b_, [f2_mat(pfx + ' ' + name + ' bloom %d' % i, tones[i], rough=0.55, sheen=0.2)], parent, coll)


def acc_heather_sprig(ctx, z=1.29, R=0.47, w=0.150, tilt=0.05, a=-0.56, spikes=((0.35, -0.55, 0.76, 0.42), (0.45, -0.74, 0.50, 0.36), (0.22, -0.34, 0.92, 0.33)),
                      seed=98, lite=False, stem='#5E7A3A', tones=None, name='Sprig'):
    """Urze: a sprig of heather tucked under her collar on her right: three spikes of little
    purple-pink blossoms fanning up and out (each: the way it points, and its length). `lite`
    makes it of few, big blossoms for the game, which keeps them whole and takes lighter
    `tones` and `stem`: slimmed with the rest, the sprig came out as a scatter of dark chips."""
    pt, nc = ga_collar_pt(ctx, z, R, w, tilt)
    rnd = random.Random(seed)
    sb = bmesh.new(); fbs = [bmesh.new() for _ in GA_HEATHER]
    base = pt(a, -0.5, 0.012)
    for (dx, dy, dz, L) in spikes:
        ga_heather(sb, fbs, base + Vector((0.0, 0.0, 0.01)), (dx, dy, dz), L, rnd, lite=lite)
    ga_heather_out(ctx, name, sb, fbs, ctx['root'], stem=stem, tones=tones)


def acc_heather_tufts(ctx, at=((0.10, 0.50, 0.40, 8), (-0.04, -0.52, 0.33, 7), (0.36, 0.36, 0.22, 5)), seed=99, name='Heather tuft'):
    """Urze: tufts of heather growing at her feet on the pedestal, for the stills (each: where,
    how tall, how many spikes)."""
    BP = ctx['BP']
    rnd = random.Random(seed)
    sb = bmesh.new(); fbs = [bmesh.new() for _ in GA_HEATHER]
    for (x, y, Hh, n) in at:
        for k in range(n):
            a = TAU*k/n + rnd.uniform(-0.3, 0.3)
            sp = rnd.uniform(0.15, 0.42)
            ga_heather(sb, fbs, Vector((x + 0.03*math.cos(a), y + 0.03*math.sin(a), 0.0)), (sp*math.cos(a), sp*math.sin(a), 1.0), Hh*rnd.uniform(0.75, 1.1), rnd,
                       n=11, bend=0.03)
    ga_heather_out(ctx, name, sb, fbs, ctx['root'])


CAST['Urze'] = ga_cast('Urze', 276, iris='#C8862A', arm_l=ARM_DOWN, arm_r=w_mirror(ARM_DOWN),
                       skin=dict(nose='#B98484', blush='#F0909A', blush_k=0.45, limb='#E6DCCB', hoof='#4A3A30'),
                       face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.14, m_h=0.04, m_tc=0.04, m_dip=0.05, m_depth=0.06, m_back=0.5, teeth_n=0, tongue=None),
                       ear=dict(pos=(-0.04, 0.44, -0.02), dir=(0.06, 1.0, -0.03), L=0.52, W=0.18),
                       eyes=dict(R=0.130, lid=0.20, lid_tilt=0.04, glow=0.3),
                       body=dict(curl_n=240, curl_r=(0.06, 0.095), torso_n=130),
                       acc=[('acc_sweep_horns', dict()),
                            ('acc_lashes', dict(color='#5A4030', R=0.128, n=3, L=0.070, r=0.013)),
                            ('acc_long_fleece', dict(palette=('#E8DCC8', '#F2E8D6', '#D8C8AC', '#E0D2BA'))),
                            ('acc_head_locks', dict()),
                            ('acc_woven_collar', dict()),
                            ('acc_brass_bell', dict()),
                            ('acc_heather_sprig', dict()),
                            ('ga_leg_wool', dict()),
                            ('acc_heather_tufts', dict())])



# ---- Bram

GA_JACOB_CREAM = ('#F0E6D8', '#F8F1E6', '#F4EBDF', '#E6D8C4')
GA_JACOB_DARK = ('#3E2216', '#4A2A1C', '#34190F')
BRAM_PATCHES = (((0.30, -0.30, 1.14), (0.30, 0.24, 0.27)), ((0.24, 0.36, 0.70), (0.26, 0.22, 0.19)), ((-0.40, 0.12, 1.10), (0.22, 0.30, 0.24)),
                ((-0.32, -0.32, 0.72), (0.24, 0.22, 0.18)), ((-0.04, 0.52, 1.20), (0.18, 0.15, 0.14)), ((0.02, -0.64, 0.95), (0.17, 0.15, 0.14)),
                ((0.10, 0.17, 0.40), (0.09, 0.11, 0.055)), ((0.10, -0.17, 0.33), (0.09, 0.11, 0.055)))


def ga_jacob_wool(k, c, rnd):
    """Bram's fleece: cream curls with dark brown patches (a palette by position). Each patch is a
    rounded region of his body (its middle and its radii); its edge wobbles a little, like a
    real one. The last two are the dark patches on his knees."""
    wob = 0.14*math.sin(c.x*9.0 + c.z*13.0) + 0.10*math.sin(c.y*11.0 - c.z*7.0)
    for (pc, pr) in BRAM_PATCHES:
        if ((c.x - pc[0])/pr[0])**2 + ((c.y - pc[1])/pr[1])**2 + ((c.z - pc[2])/pr[2])**2 < 1.0 + wob:
            return GA_JACOB_DARK[rnd.randrange(3)]
    return GA_JACOB_CREAM[rnd.randrange(4)]


def acc_keyhole_blaze(ctx, color=None, w=0.058, w0=0.175, z1=0.44, zs=0.10, zw=-0.12, z0=-0.20, off=0.004, lite=False, name='Blaze'):
    """Bram: the white of his muzzle running up between his eyes: a stripe from the brow that
    widens below the eyes to take in the nose and meet the muzzle (z1 its top, zs where it starts
    to widen, zw where it reaches its full half-width w0, z0 its lower end). Without a colour it
    wears the skin's own material in the muzzle's colour, so no edge shows where the two meet.
    `lite` makes it of fewer faces, for the game."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']

    def hw(z):
        t = min(1.0, max(0.0, (zs - z)/(zs - zw))); t = t*t*(3.0 - 2.0*t)
        a = w + (w0 - w)*t
        if z > z1 - w:
            a *= math.sqrt(max(0.0, 1.0 - ((z - (z1 - w))/w)**2))
        if z < z0 + 0.05:
            a *= math.sqrt(max(0.0, 1.0 - ((z0 + 0.05 - z)/0.05)**2))
        return max(a, 0.004)
    nz, ny = (18, 4) if lite else (34, 8)
    rows = []
    for i in range(nz + 1):
        z = z0 + 0.003 + (z1 - z0 - 0.006)*i/nz
        rows.append([ga_face_pt(ctx, hw(z)*(-1.0 + 2.0*j/ny), z, 0.0)[0] + Vector((off, 0.0, 0.0)) for j in range(ny + 1)])
    bm = bmesh.new()
    w_grid(bm, rows); ga_orient(bm, Vector((1, 0, 0)))
    sk = ctx['C']['skin']
    if color:
        m = f2_mat(pfx + ' ' + name, color, rough=sk.get('rough', 0.46), sheen=sk.get('sheen', 0.4))
    else:
        old = bpy.data.materials.get(pfx + ' ' + name)
        if old is not None:
            bpy.data.materials.remove(old)
        m = ctx['M']['face'].copy(); m.name = pfx + ' ' + name
        el = next(n for n in m.node_tree.nodes if n.type == 'VALTORGB').color_ramp.elements
        el[0].color = tuple(el[1].color)
    f2_obj(pfx + ' ' + name, bm, [m], H, coll)


def acc_dark_skin(ctx, spec=0.15, spec_hi=0.5, sheen=None):
    """Stills: a dark face that stays dark on the stage. A dark skin shows little of its own
    colour, so what the eye sees is the mirror of the two coloured rim lights, and a black patch
    reads lilac on one cheek and blue on the other. Here the skin's specular level follows the
    face's own colour ramp: `spec` where the face has its base colour and `spec_hi` where it has
    the muzzle's (0.5 is the usual level). `sheen` replaces the skin's sheen. It runs after the
    muzzle patch, whose ramp it reads, and after a blaze, which keeps the usual level. The game
    model bakes only the colour, so nothing changes there."""
    m = ctx['M']['face']
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    rp = next(n for n in nt.nodes if n.type == 'VALTORGB')
    el = rp.color_ramp.elements
    mr = nt.nodes.get('dk spec') or nt.nodes.new('ShaderNodeMapRange')
    mr.name = 'dk spec'; mr.clamp = True
    mr.inputs['From Min'].default_value = el[0].position; mr.inputs['From Max'].default_value = el[1].position
    mr.inputs['To Min'].default_value = spec; mr.inputs['To Max'].default_value = spec_hi
    nt.links.new(rp.inputs['Fac'].links[0].from_socket, mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], b.inputs['Specular IOR Level'])
    if sheen is not None:
        b.inputs['Sheen Weight'].default_value = sheen
    ctx['dark_skin'] = (spec, spec_hi, sheen)


def acc_leather_collar(ctx, z=1.30, R=0.465, w=0.105, tilt=0.05, color='#11702F', edge='#0A4A1F', brass='#D9A63A', buckle_a=0.62, lite=False,
                       name='Collar'):
    """Bram: a green leather collar with darker bound edges. On his left, its brass buckle with a
    prong, a keeper loop, and the strap's end lying over the band beyond it, punched with holes.
    `lite` makes a lighter band without the holes, for the game."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    pt, nc = ga_collar_pt(ctx, z, R, w, tilt, bulge=0.006)

    def out(q):
        return Vector((q.x - nc.x, q.y - nc.y, 0.0))

    def place(s, t, off):
        """s along the band from the buckle and t up from its middle, both as lengths."""
        return pt(buckle_a + s/R, t/(w*0.5), off)
    cols, rows = (48, 4) if lite else (96, 6)
    bm = bmesh.new()
    vv = [[bm.verts.new(pt(TAU*k/cols, -1.0 + 2.0*j/rows)) for k in range(cols)] for j in range(rows + 1)]
    for j in range(rows):
        for k in range(cols):
            f = bm.faces.new((vv[j][k], vv[j][(k + 1) % cols], vv[j + 1][(k + 1) % cols], vv[j + 1][k]))
            f.material_index = 1 if j in (0, rows - 1) else 0
    ga_orient(bm, out)
    ml = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.5, sheen=0.08), scale=120.0, strength=0.10, dist=0.001)
    me = c_add_bump(f2_mat(pfx + ' ' + name + ' edge', edge, rough=0.55, sheen=0.08), scale=120.0, strength=0.10, dist=0.001)
    o = f2_obj(pfx + ' ' + name, bm, [ml, me], root, coll); w_solid(o, 0.022, -1.0)
    # the strap's end beyond the buckle, and the keeper loop that holds it down
    sb = bmesh.new()
    ga_decal(sb, ga_xf2(c_poly('rrect', w=0.110, h=w*0.36, r=w*0.30), dx=0.095), lambda u, v: place(u, v, 0.009), rings=2, out=out)
    o = f2_obj(pfx + ' ' + name + ' end', sb, [ml], root, coll); w_solid(o, 0.009, -1.0)
    kb = bmesh.new()
    ts = (-1.0, -0.9, -0.6, 0.0, 0.6, 0.9, 1.0)
    w_grid(kb, [[place(0.060 + ds, (w*0.5 + 0.004)*tt, 0.004 + 0.012*math.sqrt(max(0.0, 1.0 - tt**4))) for tt in ts] for ds in (-0.009, 0.009)])
    ga_orient(kb, out)
    o = f2_obj(pfx + ' ' + name + ' keeper', kb, [me], root, coll); w_solid(o, 0.007, -1.0)
    # the buckle: a rounded brass frame, and the prong across it
    bb = bmesh.new()
    fr = [place(0.012 + u, v, 0.016) for (u, v) in c_poly('rrect', w=0.034, h=w*0.5 + 0.016, r=0.014)]
    f2_sweep(bb, fr, [0.0085]*len(fr), ring=8, closed=True, caps=False)
    f2_sweep(bb, [place(-0.022, 0.0, 0.021), place(0.012, 0.0, 0.025), place(0.050, 0.0, 0.021)], [0.0062, 0.0058, 0.0050], ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' ' + name + ' buckle', bb, [c_glossy(pfx + ' ' + name + ' brass', brass, rough=0.28, metal=0.85, coat=0.4)], root, coll)
    if not lite:
        hb = bmesh.new()
        for s in (0.102, 0.137, 0.172):
            ga_decal(hb, [(s + 0.0075*math.cos(TAU*i/10), 0.0075*math.sin(TAU*i/10)) for i in range(10)], lambda u, v: place(u, v, 0.0105), rings=1, out=out)
        f2_obj(pfx + ' ' + name + ' holes', hb, [f2_mat(pfx + ' ' + name + ' hole', '#0A2414', rough=0.7)], root, coll)


def acc_compass_medal(ctx, z=1.30, R=0.465, w=0.105, tilt=0.05, size=0.092, gap=0.010, lean=0.10, brass='#D9A63A', gold='#F4D062', field='#4A3216',
                      name='Medallion'):
    """Bram: a brass medallion hanging from the front of his collar on a ring: a round plate with
    a raised rim and, on its dark field, a compass star: four long points and four short ones
    between them, round a little boss. It hangs just clear of the wool on his chest."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    pt, nc = ga_collar_pt(ctx, z, R, w, tilt, bulge=0.006)
    S = size
    ring_c = pt(0.0, -1.0, 0.010) + Vector((0.004, 0.0, -0.016))
    cz = ring_c.z - 0.044 - S
    bvh = ga_mesh_bvh(ctx['body']['wool'])
    xw = 0.0
    for (u, v) in [(0.0, 0.0)] + [(0.8*S*math.cos(TAU*i/8), 0.8*S*math.sin(TAU*i/8)) for i in range(8)]:
        loc, nrm, idx, dist = bvh.ray_cast(Vector((3.0, u, cz + v)), Vector((-1, 0, 0)), 6.0)
        if loc is not None:
            xw = max(xw, loc.x)
    Nm = Vector((1.0, 0.0, lean)).normalized()
    U = Vector((0.0, 1.0, 0.0)); V = Nm.cross(U).normalized()
    Cm = Vector((max(xw + gap + 0.012, ring_c.x), 0.0, cz))
    M4 = c_frame_m4(Cm, Nm, U)
    pb = bmesh.new(); fb = bmesh.new(); sb = bmesh.new()
    c_lathe(pb, [(-0.010, 0.0), (-0.010, 0.94*S), (-0.006, S), (0.004, S), (0.009, 0.97*S), (0.009, 0.88*S), (0.003, 0.84*S), (0.003, 0.80*S)], 40, M4)
    add_torus(pb, c_frame_m4(ring_c, Vector((1, 0, 0))), 0.022, 0.0060, 20, 8)
    top = Cm + V*(S + 0.004)
    add_torus(pb, c_frame_m4(top, Vector((0, 1, 0))), 0.012, 0.0050, 12, 6)
    f2_sweep(pb, [ring_c + Vector((0.0, 0.0, -0.018)), (ring_c + Vector((0.0, 0.0, -0.018))).lerp(top, 0.5) + Vector((0.003, 0.0, 0.0)), top + V*0.004],
             [0.0062, 0.0062, 0.0062], ring=8, closed=False, caps=True)
    c_lathe(fb, [(0.0034, 0.0), (0.0034, 0.82*S)], 40, M4)
    c_prism(sb, ga_star4(R=0.50*S, k=0.26, rot=math.pi/4), 0.0050, Cm + Nm*0.0055, U, V, Nm, bevel=0.0012)
    n0 = len(sb.faces)
    c_prism(sb, ga_star4(R=0.78*S, k=0.20), 0.0080, Cm + Nm*0.0070, U, V, Nm, bevel=0.0018)
    ga_dome(sb, Cm + Nm*0.011, Nm, 0.0155, flat=0.6, seg=12, rows=6)
    sb.faces.ensure_lookup_table()
    for f in sb.faces[n0:]:
        f.material_index = 1
    for b_ in (pb, fb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mb = c_glossy(pfx + ' ' + name, brass, rough=0.28, metal=0.85, coat=0.4)
    f2_obj(pfx + ' ' + name, pb, [mb], root, coll)
    f2_obj(pfx + ' ' + name + ' field', fb, [c_glossy(pfx + ' ' + name + ' field', field, rough=0.45, metal=0.6, coat=0.2)], root, coll)
    f2_obj(pfx + ' ' + name + ' star', sb, [mb, c_glossy(pfx + ' ' + name + ' star', gold, rough=0.22, metal=0.9, coat=0.5)], root, coll)


BRAM_HORN = dict(color='#4E3E34', dark='#3A2C26', rough=0.55)
BRAM_COLLAR = dict(z=1.30, R=0.465, w=0.118, tilt=0.05)

CAST['Bram'] = ga_cast('Bram', 277, iris='#E09A2A', arm_l=ARM_HIP_L, arm_r=w_mirror(ARM_HIP_L), crown_pal=list(GA_JACOB_CREAM),
                       skin=dict(base='#1E181C', muzzle='#F6EEE2', nose='#CF8E92', lip='#A87474', earin='#7A5058', hoof='#2E2622', limb='#EDE3D2', blush_k=0.0,
                                 sheen=0.12),
                       face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.14, m_h=0.04, m_tc=0.04, m_dip=0.05, m_depth=0.06, m_back=0.5, teeth_n=0, tongue=None),
                       ear=dict(pos=(-0.10, 0.34, 0.28), dir=(-0.06, 1.0, 0.16), L=0.37, W=0.15),
                       eyes=dict(gx=0.195, R=0.120, lid=0.12, lid_tilt=0.06, iris_ang=1.0, pupil_ang=0.52, glow=0.5, rim='#120C0E'),
                       body=dict(curl_n=230, curl_r=(0.06, 0.095), torso_n=130),
                       acc=[('acc_muzzle_patch', dict(lo=0.895, hi=0.935)),
                            ('acc_keyhole_blaze', dict()),
                            ('acc_ram_horns', dict(BRAM_HORN, base_dir=(-0.22, 1.0, 0.16), out=(0.02, 0.21, 0.0), r0=0.215, decay=0.075, turns=0.92, drift=0.036,
                                                   R0=0.108, R1=0.034, ridges=19, metal=0.0, axis=(0.88, 0.47, 0.0), name='Side horns')),
                            ('acc_sweep_horns', dict(BRAM_HORN, keys=((-0.03, 0.14, 0.38), (-0.05, 0.17, 0.60), (-0.08, 0.24, 0.80), (-0.10, 0.34, 0.95),
                                                                      (-0.09, 0.45, 1.04)), R0=0.128, R1=0.036, ridges=30, name='Tall horns')),
                            ('acc_leather_collar', dict(BRAM_COLLAR)),
                            ('acc_compass_medal', dict(BRAM_COLLAR)),
                            ('ga_leg_wool', dict()),
                            ('acc_dark_skin', dict(spec=0.0)),
                            ('lf_rich_wool', dict(name='Jacob wool', sheen=0.18, tint='#FFE4C8', spec='#FFE8D0', skip=()))])
CAST['Bram']['wool'] = ga_jacob_wool



# ---- Saffron

SAFFRON_LIFT = 0.26
GA_RUSSET = ('#9C4210', '#B0521A', '#8A3A0C', '#BA6020')
ARM_LEAP_R = [(0.02, -0.40, 1.24), (0.08, -0.76, 1.16), (0.16, -0.98, 1.12)]
ARM_HAIL_L = [(0.02, 0.40, 1.24), (0.14, 0.78, 1.30), (0.22, 0.86, 1.58)]


def ga_sock_wool(ends, r=0.19, low=None, sock=('#FBF4EA', '#FFFFFF', '#F2E8DA'), pal=GA_RUSSET):
    """A palette by position: ginger curls, and white ones within r of each of `ends` and below
    the height `low` (Saffron's white socks: the ends of her arms, and the two lowest rings of
    curls on each leg)."""
    E = [Vector(e) for e in ends]

    def palette(k, c, rnd):
        c = Vector(c)
        if any((c - e).length < r for e in E) or (low is not None and c.z < low):
            return sock[rnd.randrange(len(sock))]
        return pal[rnd.randrange(len(pal))]
    return palette


SAFFRON_BLUES = ('#F4ECDC', '#1E4CC0', '#7FA4E8', '#14307A', '#FFFFFF')


def acc_ear_blend(ctx, soft=0.012, on=True, name='Ear blend'):
    """Ears whose pink inside meets the rim in a smooth line, for the stills. The base build
    (c_ear) paints the inside face by face, which leaves a stepped edge; it shows where a big ear
    stands up and faces the camera, and its rim is much darker than its inside (Saffron's). Here
    each ear takes one material, a copy of the skin that mixes in the ear's inside colour by a
    value kept on the ear's vertices: how far inside the pink region each one lies, in the units
    of the ball the ear was shaped from. The renderer interpolates it across each face, so the
    edge runs straight from vertex to vertex. Not for the game (on=False there): its colours are
    baked to the corners of the faces, and the face-by-face edge bakes cleaner."""
    if not on:
        return
    pfx, M = ctx['pfx'], ctx['M']
    sb = bmesh.new()
    sv = [v.co.copy() for v in bmesh.ops.create_uvsphere(sb, u_segments=28, v_segments=18, radius=1.0)['verts']]
    sb.free()
    nm = pfx + ' ' + name
    old = bpy.data.materials.get(nm)
    if old is not None:
        bpy.data.materials.remove(old)
    m = M['face'].copy(); m.name = nm
    nt = m.node_tree; N = nt.nodes.new; L = nt.links.new
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    src = b.inputs['Base Color'].links[0].from_socket
    pink = next(n for n in M['earin'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value[:]
    at = N('ShaderNodeAttribute'); at.attribute_name = 'ein'; at.attribute_type = 'GEOMETRY'
    mr = N('ShaderNodeMapRange'); mr.clamp = True
    mr.inputs['From Min'].default_value = -soft; mr.inputs['From Max'].default_value = soft
    L(at.outputs['Fac'], mr.inputs['Value'])
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MIX'
    L(mr.outputs['Result'], f2_sock(mx.inputs, 'Factor', 'VALUE')); L(src, f2_sock(mx.inputs, 'A', 'RGBA'))
    f2_sock(mx.inputs, 'B', 'RGBA').default_value = pink
    L(f2_sock(mx.outputs, 'Result', 'RGBA'), b.inputs['Base Color'])
    done = []
    for tag in ('L', 'R'):
        o = bpy.data.objects.get(pfx + ' Ear ' + tag)
        if o is None or len(o.data.vertices) != len(sv):
            continue
        me = o.data
        a = me.attributes.get('ein') or me.attributes.new('ein', 'FLOAT', 'POINT')
        for i, c in enumerate(sv):
            s = (c.x + 1.0)/2.0
            a.data[i].value = min(c.z - 0.25, 0.82 - abs(c.y), s - 0.10, 0.96 - s)
        me.materials[0] = m
        for p in me.polygons:
            p.material_index = 0
        me.update()
        done.append(tag)
    ctx['ear_blend'] = done


def acc_patch_bib(ctx, z=1.35, R=0.50, W=0.504, pad=0.135, g=0.0105, Rn=0.43, cols=SAFFRON_BLUES, lite=False, name='Bandana'):
    """Saffron: the front of her bandana: a triangle of blue patchwork lying on her chest, point
    down. A floral print, a gingham and a second print across the top, denim at the point with
    a white star; white stitches along the seams and the hems. The cloth is a square grid cut to
    the triangle, so every check and flower is a face of its own (cols: cream, blue, light blue,
    denim, white). `lite` makes the grid twice as coarse and leaves the stitches out, for the game."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    egg, _r, C0 = ga_egg(ctx, pad)
    nc = Vector(BP['neck_c']) + Vector((0, 0, lift))
    D = W; cell = 2.0*g
    gg = cell if lite else g

    def place(s, t, off=0.0):
        a = s/R; zz = z - t*0.94
        P = egg(a, zz, off)[0]
        k = max(0.0, 1.0 - t/0.11); k = k*k*(3.0 - 2.0*k)
        return P.lerp(Vector((nc.x + (Rn + off)*1.02*math.cos(a), nc.y + (Rn + off)*math.sin(a), zz + lift)), k)

    def out(q):
        return Vector((q.x - C0.x, q.y - C0.y, 0.25*(q.z - C0.z)))

    def mat_at(s, t):
        i = int(math.floor(s/cell + 1e-6)); j = int(math.floor(t/cell + 1e-6))
        if j >= 14:
            return 3
        if i < -8:
            return 1 if (i + 2*j) % 5 == 0 else 0
        if i < 7:
            return (4, 2, 2, 1)[(i % 2)*2 + (j % 2)]
        return 4 if (2*i + j) % 5 == 0 else 2
    nt = int(round(D/gg))
    bm = bmesh.new()
    rows = []
    for r in range(nt + 1):
        t = D*r/nt; h = W*(1.0 - r/float(nt))
        if h < 1e-6:
            xs = [0.0]
        else:
            n_in = int(math.floor((h - 1e-6)/gg))
            xs = [-h] + [k*gg for k in range(-n_in, n_in + 1)] + [h]
        rows.append([(s, t, bm.verts.new(place(s, t))) for s in xs])

    def face(vs):
        s = sum(v[0] for v in vs)/len(vs); t = sum(v[1] for v in vs)/len(vs)
        bm.faces.new([v[2] for v in vs]).material_index = mat_at(s, t)
    for r in range(nt):
        a, b = rows[r], rows[r + 1]
        if len(b) == 1:
            face(a + b)
            continue
        ai = a[1:-1]; bi = b[1:-1]
        o = (len(ai) - len(bi))//2
        for k in range(len(bi) - 1):
            face([ai[o + k], ai[o + k + 1], bi[k + 1], bi[k]])
        face(ai[o + len(bi) - 1:] + [a[-1], b[-1], bi[-1]])
        face([a[0]] + ai[:o + 1] + [bi[0], b[0]])
    ga_orient(bm, out)
    mats = [c_add_bump(f2_mat(pfx + ' ' + name + ' %d' % i, c, rough=0.75, sheen=0.25), scale=260.0, strength=0.10, dist=0.0008) for i, c in enumerate(cols)]
    o = f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    if not lite:
        w_solid(o, 0.008, -1.0)
    # the star on the denim
    sb = bmesh.new()
    ga_decal(sb, ga_star4(R=0.050, k=0.26), lambda u, v: place(u, 0.385 - v, 0.004), rings=2, out=out)
    if not lite:
        # stitches: short white dashes along the two hems and the three seams
        def dash(s0, t0, s1, t1, hw=0.0026):
            L = math.hypot(s1 - s0, t1 - t0); ns, nt_ = -(t1 - t0)/L*hw, (s1 - s0)/L*hw
            vs = [sb.verts.new(place(s, t, 0.0035)) for (s, t) in ((s0 - ns, t0 - nt_), (s1 - ns, t1 - nt_), (s1 + ns, t1 + nt_), (s0 + ns, t0 + nt_))]
            sb.faces.new(vs)

        def line(s0, t0, s1, t1, step=0.027, on=0.016):
            L = math.hypot(s1 - s0, t1 - t0); n = int(L/step)
            for k in range(n):
                f0 = (k*step + 0.5*(L - n*step) + 0.5*(step - on))/L; f1 = f0 + on/L
                dash(s0 + (s1 - s0)*f0, t0 + (t1 - t0)*f0, s0 + (s1 - s0)*f1, t0 + (t1 - t0)*f1)
        ins = 0.020
        for sg in (1, -1):
            line(sg*(W - ins*1.6), ins*0.35, sg*ins*0.2, D - ins*1.55)
        hs = W*(1.0 - 14*cell/D)
        line(-(hs - 0.03), 14*cell - 0.007, hs - 0.03, 14*cell - 0.007)
        line(-8*cell + 0.007, 0.012, -8*cell + 0.007, 14*cell - 0.016)
        line(7*cell - 0.007, 0.012, 7*cell - 0.007, 14*cell - 0.016)
        ga_orient(sb, out)
    f2_obj(pfx + ' ' + name + ' star', sb, [f2_mat(pfx + ' ' + name + ' star', '#FFFFFF', rough=0.6, sheen=0.2)], root, coll)


def acc_lamb_tail(ctx, keys=((-0.46, 0.0, 0.60), (-0.56, 0.0, 0.64), (-0.63, 0.0, 0.72), (-0.66, 0.0, 0.81)), r=(0.105, 0.060), pal=GA_RUSSET,
                  tip=('#E2A868', '#EAB87C'), seed=79, name='Tail'):
    """Saffron: a lamb's tail: a tuft of ringlets that turns up at the end, paler at its tip. It
    stays below where a jetpack sits."""
    root, coll, pfx, BP, M = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M']
    rnd = random.Random(seed); lift = Vector((0, 0, BP['lift']))
    path = catmull_open([Vector(k) + lift for k in keys], 4)
    m = len(path); specs = []
    for i, p in enumerate(path):
        t = i/(m - 1.0)
        rr = r[0] + (r[1] - r[0])*t
        specs.append((p, rr, 2))
        for k in range(3):
            a = TAU*(k/3.0 + 0.37*i)
            specs.append((p + Vector((0.0, math.cos(a), math.sin(a)))*rr*0.55, rr*rnd.uniform(0.55, 0.70), 2))

    def palette(k, c, rnd_):
        return (tip if Vector(c).z - lift.z > 0.745 else pal)[rnd_.randrange(2)]
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, palette, seed, lump=0.22, freq=2.6), [M['wool']], root, coll)


def acc_crocuses(ctx, at=((0.14, 0.47, 0.27, 0.2), (0.33, 0.27, 0.20, 1.1), (-0.04, -0.47, 0.28, 2.3), (0.27, -0.31, 0.21, 0.7), (0.40, -0.03, 0.17, 1.7),
                          (-0.20, 0.36, 0.25, 2.9), (-0.24, -0.22, 0.24, 0.4)),
                 petal='#7A3FCC', pale='#A77BEA', thread='#F0541E', stamen='#FFD23F', leaf='#4E8A3A', stem='#D8D0E6', seed=80, name='Crocus'):
    """Saffron: saffron crocuses growing on the pedestal for her to leap over, for the stills
    (each: x, y, how tall, its turn). Six pointed petals in a cup, three inside three; the three
    long red threads that are the spice, yellow stamens, a pale stem and narrow green leaves."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    rnd = random.Random(seed)
    Z = Vector((0, 0, 1))
    pbs = [bmesh.new(), bmesh.new()]; tb = bmesh.new(); yb = bmesh.new(); gb = bmesh.new(); lb = bmesh.new()
    for (x, y, Hh, turn) in at:
        base = Vector((x, y, 0.0)); top = base + Z*(Hh*0.42)
        R = Hh*0.30; Hp = Hh*0.58
        lean = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0.0))*0.02
        f2_sweep(gb, [base, base.lerp(top, 0.5) + lean, top], [0.011, 0.010, 0.013], ring=6, closed=False, caps=True)
        for k in range(6):
            a = turn + TAU*k/6.0; inner = k % 2
            o = Vector((math.cos(a), math.sin(a), 0.0)); sd = Vector((-math.sin(a), math.cos(a), 0.0))
            Rk = R*(0.74 if inner else 1.0); Hk = Hp*(1.06 if inner else 1.0); Wk = R*(0.52 if inner else 0.60)
            rows = []
            for i in range(8):
                t = i/7.0
                c = top + o*(Rk*math.sin(math.pi*0.78*t)**0.9) + Z*(Hk*t)
                w = Wk*math.sin(math.pi*(0.07 + 0.88*t))**0.75
                rows.append([c + sd*(w*j) - o*(0.34*w*j*j) for j in (-1.0, -0.5, 0.0, 0.5, 1.0)])
            w_grid(pbs[inner], rows)
        for k in range(3):
            a = turn + 0.5 + TAU*k/3.0
            o = Vector((math.cos(a), math.sin(a), 0.0))
            f2_sweep(tb, [top + Z*0.01, top + o*(R*0.30) + Z*(Hp*0.50), top + o*(R*0.95) + Z*(Hp*0.92), top + o*(R*1.30) + Z*(Hp*0.86)],
                     [0.0050, 0.0055, 0.0065, 0.0075], ring=6, closed=False, caps=True)
            a += TAU/6.0
            o = Vector((math.cos(a), math.sin(a), 0.0))
            f2_sweep(yb, [top + Z*0.01, top + o*(R*0.22) + Z*(Hp*0.42), top + o*(R*0.30) + Z*(Hp*0.62)], [0.0045, 0.0060, 0.0075], ring=6, closed=False, caps=True)
        for k in range(4):
            a = turn + 0.9 + TAU*k/4.0 + rnd.uniform(-0.3, 0.3)
            o = Vector((math.cos(a), math.sin(a), 0.0)); Ll = Hh*rnd.uniform(0.75, 1.05)
            f2_sweep(lb, [base + o*0.012, base + o*(0.05 + Ll*0.10) + Z*(Ll*0.55), base + o*(0.07 + Ll*0.34) + Z*(Ll*0.92), base + o*(0.08 + Ll*0.52) + Z*(Ll*0.86)],
                     [0.0085, 0.0080, 0.0065, 0.0045], ring=5, closed=False, caps=True)
    for b_ in pbs + [tb, yb, gb, lb]:
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    for i, (b_, c) in enumerate(zip(pbs, (petal, pale))):
        o = f2_obj(pfx + ' ' + name + ' petals %d' % i, b_, [f2_mat(pfx + ' ' + name + ' petal %d' % i, c, rough=0.5, sheen=0.3, sss=0.1)], root, coll)
        w_solid(o, 0.006)
    f2_obj(pfx + ' ' + name + ' threads', tb, [f2_mat(pfx + ' ' + name + ' thread', thread, rough=0.5)], root, coll)
    f2_obj(pfx + ' ' + name + ' stamens', yb, [f2_mat(pfx + ' ' + name + ' stamen', stamen, rough=0.5)], root, coll)
    f2_obj(pfx + ' ' + name + ' stems', gb, [f2_mat(pfx + ' ' + name + ' stem', stem, rough=0.55)], root, coll)
    f2_obj(pfx + ' ' + name + ' leaves', lb, [f2_mat(pfx + ' ' + name + ' leaf', leaf, rough=0.55)], root, coll)


def acc_butterfly(ctx, at=(0.30, 0.86, 1.86), size=0.105, face=(0.90, -0.25, 0.36), up=(0.0, 0.35, 1.0), open_a=0.62, wing='#FFD23F', edge='#F08A1E',
                  body='#4A3424', name='Butterfly'):
    """Saffron: a yellow butterfly just above her raised hand, for the stills: two pairs of
    wings with orange edges, open in a shallow V, a small dark body and two feelers with round
    ends (at: where, without the lift; face: the way its back looks; up: where its head points)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    C = Vector(at) + Vector((0, 0, BP['lift']))
    Wn = Vector(face).normalized()
    Up = Vector(up); Up = (Up - Wn*Up.dot(Wn)).normalized()
    Sd = Up.cross(Wn).normalized()
    wb = bmesh.new(); bb = bmesh.new()
    S = size
    for sg in (1, -1):
        Ax = (Sd*sg*math.cos(open_a) + Wn*math.sin(open_a)).normalized()       # the wing's own "out", lifted toward the viewer
        Nw = (Wn*math.cos(open_a) - Sd*sg*math.sin(open_a)).normalized()       # the way the wing's top looks
        # The hind wing lies a little under the fore wing: in one plane, where the two overlap,
        # a renderer may draw either one, and the orange edge of one broke up over the other.
        for (cu, cv, ru, rv, rot, under) in ((0.56, 0.30, 0.56, 0.42, 0.45, 0.0), (0.44, -0.34, 0.42, 0.36, -0.50, 0.005)):
            n = 18; rings = []
            for f in (1.0, 0.72, 0.38):
                ring = []
                for k in range(n):
                    a = TAU*k/n
                    u = ru*f*math.cos(a); v = rv*f*math.sin(a)
                    uu = cu + u*math.cos(rot) - v*math.sin(rot); vv = cv + u*math.sin(rot) + v*math.cos(rot)
                    ring.append(wb.verts.new(C + Ax*(uu*S) + Up*(vv*S) - Nw*under))
                rings.append(ring)
            cen = wb.verts.new(C + Ax*(cu*S) + Up*(cv*S) - Nw*under)
            for q in range(2):
                for k in range(n):
                    wb.faces.new((rings[q][k], rings[q][(k + 1) % n], rings[q + 1][(k + 1) % n], rings[q + 1][k])).material_index = 1 if q == 0 else 0
            for k in range(n):
                wb.faces.new((rings[2][k], rings[2][(k + 1) % n], cen))
    bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:])
    f2_sweep(bb, [C - Up*(0.36*S), C - Up*(0.10*S), C + Up*(0.22*S), C + Up*(0.40*S)], [0.030*S/0.092*0.6, 0.016, 0.017, 0.014], ring=8, closed=False, caps=True)
    for sg in (1, -1):
        tip = C + Up*(0.86*S) + Sd*(sg*0.30*S) + Wn*(0.10*S)
        f2_sweep(bb, [C + Up*(0.40*S), C + Up*(0.66*S) + Sd*(sg*0.14*S) + Wn*(0.06*S), tip], [0.0035, 0.0030, 0.0030], ring=5, closed=False, caps=True)
        bmesh.ops.create_uvsphere(bb, u_segments=8, v_segments=6, radius=0.0075, matrix=Matrix.Translation(tip))
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    o = f2_obj(pfx + ' ' + name, wb, [f2_mat(pfx + ' ' + name + ' wing', wing, rough=0.5, sheen=0.3), f2_mat(pfx + ' ' + name + ' edge', edge, rough=0.5, sheen=0.3)], root, coll)
    w_solid(o, 0.004)
    f2_obj(pfx + ' ' + name + ' body', bb, [f2_mat(pfx + ' ' + name + ' body', body, rough=0.6)], root, coll)


CAST['Saffron'] = ga_cast('Saffron', 278, iris='#7A4A1E', arm_l=ARM_HAIL_L, arm_r=ARM_LEAP_R, crown_pal=list(GA_RUSSET),
                          body=dict(lift=SAFFRON_LIFT, tail=(-0.44, 0.0, 0.66), curl_n=300, curl_r=(0.045, 0.072), puff_r=(0.11, 0.15), lump=0.20, freq=2.6),
                          head=dict(k=1.10, crown_n=300, crown_r=(0.065, 0.095),
                                    forelock=[((0.55, 0.0, 0.83), 0.100), ((0.48, 0.14, 0.86), 0.085), ((0.48, -0.13, 0.87), 0.090)]),
                          skin=dict(base='#8A4212', muzzle='#FBF3E8', nose='#E8909C', lip='#C2606A', earin='#DC8A68', hoof='#3A2A22', limb='#96501C', blush='#F27A7A',
                                    blush_k=0.25, sheen=0.15),
                          face=dict(m_w=0.21, m_h=0.21, teeth_n=0, tongue='in'),
                          ear=dict(pos=(-0.04, 0.38, 0.28), dir=(0.0, 0.80, 0.60), L=0.60, W=0.26),
                          eyes=dict(R=0.142, glow=0.4),
                          acc=[('acc_muzzle_patch', dict(lo=0.875, hi=0.920)),
                               ('acc_keyhole_blaze', dict(w=0.050, w0=0.185, zs=0.12, zw=-0.10, z0=-0.18, off=0.002)),
                               ('acc_eye_sparkles', dict(R=0.142, size=0.040)),
                               ('acc_wind_scarf', dict(color='#14307A', tip='#7FA4E8', z=1.36, R=0.44, r=0.058, folds=1, knot=-2.2, rough=0.7, name='Bandana roll', tails=(
                                   (((-0.08, -0.16, 0.06), (-0.14, -0.34, 0.18), (-0.10, -0.50, 0.22), (-0.18, -0.62, 0.34)), 0.16, 1.2),
                                   (((-0.12, -0.12, -0.05), (-0.24, -0.27, -0.03), (-0.22, -0.41, 0.05), (-0.32, -0.52, 0.04)), 0.14, -1.0)))),
                               ('acc_patch_bib', dict()),
                               ('acc_lamb_tail', dict()),
                               ('ga_leg_wool', dict()),
                               ('acc_ear_blend', dict()),
                               ('acc_crocuses', dict()),
                               ('acc_butterfly', dict()),
                               ('lf_rich_wool', dict(name='Ginger wool', sheen=0.22, tint='#FFB070', spec='#FFA860', skip=()))])
CAST['Saffron']['wool'] = ga_sock_wool([Vector(ARM_HAIL_L[-1]) + Vector((0, 0, SAFFRON_LIFT)), Vector(ARM_LEAP_R[-1]) + Vector((0, 0, SAFFRON_LIFT))],
                                       low=SAFFRON_LIFT + 0.40)



# ---- Onyx

GA_ONYX = ('#120E11', '#191418', '#0C090B', '#201A1E')
ARM_PROUD_R = [(0.02, -0.40, 1.22), (0.04, -0.74, 1.04), (0.20, -0.54, 0.86)]


def ga_silk(name, color, rough=0.42, metal=0.85, sheen=0.08, spec=0.5):
    """Satin: a soft broad shine in the cloth's own colour. Most of it is metal: with less, the
    stage's key lays a white shine over a cloth that faces it and a gold silk turns cream."""
    m = f2_mat(name, color, rough=rough, sheen=sheen, spec=spec)
    next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Metallic'].default_value = metal
    return m


def ga_fluted_tassel(bm, cb, E, A, k=1.0, flutes=12):
    """A tassel hanging from E along A: a round head, a bound neck (cb) and a fluted skirt of
    threads that opens a little toward its cut end."""
    A = Vector(A).normalized()
    M4 = c_frame_m4(E, A)
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.024*k, matrix=M4 @ Matrix.Translation(Vector((0, 0, 0.014*k))))
    add_torus(cb, M4 @ Matrix.Translation(Vector((0, 0, 0.036*k))), 0.0185*k, 0.0065*k, 14, 6)
    n = flutes*2
    rows = []
    for (zz, rr) in ((0.034, 0.016), (0.050, 0.024), (0.085, 0.031), (0.120, 0.036), (0.134, 0.035)):
        rows.append([M4 @ Vector((rr*k*(1.0 + 0.10*math.cos(flutes*TAU*j/n))*math.cos(TAU*j/n), rr*k*(1.0 + 0.10*math.cos(flutes*TAU*j/n))*math.sin(TAU*j/n), zz*k))
                     for j in range(n)])
    vv = [[bm.verts.new(p) for p in r] for r in rows]
    for i in range(len(vv) - 1):
        for j in range(n):
            bm.faces.new((vv[i][j], vv[i][(j + 1) % n], vv[i + 1][(j + 1) % n], vv[i + 1][j]))
    bm.faces.new(vv[-1])


def acc_silk_scarf(ctx, color='#B0700C', dark='#6E4606', z=1.37, R=0.455, r=0.062, knot=0.50,
                   cape=(((-0.08, 0.13, 0.02), (-0.26, 0.36, 0.06), (-0.50, 0.56, -0.02), (-0.76, 0.70, 0.08), (-1.00, 0.78, 0.02)), 0.15, 0.62),
                   tassels=((0.030, -0.050, 0.150), (0.020, 0.035, 0.225)), lite=False, silk=None, name='Scarf'):
    """Onyx: a scarf of gold silk: a band wound once round his neck and knotted in front of his
    left shoulder. From the knot two short ends hang, each finished with a gold tassel, and the
    long end flies out behind him like a cape, rippling (cape: the points it flies through from
    the knot, and how wide it is at the knot and at its end). `lite` makes the cape of fewer
    faces, for the game, and `silk` passes settings to the silk (ga_silk): the game's scarf is
    a lighter gold with no metal in it, since the bake keeps only what a surface scatters."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c']) + Vector((0, 0, lift))
    Z = Vector((0, 0, 1))
    bm = bmesh.new(); n = 64
    pts = [Vector((nc.x + R*1.02*math.cos(TAU*k/n), nc.y + R*math.sin(TAU*k/n), z + lift + 0.026*math.sin(2*TAU*k/n + 0.4))) for k in range(n)]
    f2_sweep(bm, pts, [r*(1.0 + 0.13*math.sin(5*TAU*k/n + 0.8)) for k in range(n)], ring=14, closed=True, caps=False)
    K = Vector((nc.x + R*1.06*math.cos(knot), nc.y + R*1.04*math.sin(knot), z + lift - 0.03))
    kn = bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=r*1.30, matrix=Matrix.Translation(K))
    for v in kn['verts']:
        v.co = K + Vector(((v.co.x - K.x)*0.85, (v.co.y - K.y)*1.10, (v.co.z - K.z)*0.95))
    # the two short ends, and their tassels
    tb = bmesh.new(); cb = bmesh.new()
    bvh = ga_mesh_bvh(ctx['body']['wool'])
    for (dx, dy, L) in tassels:
        E = K + Vector((dx, dy, -L))
        loc = bvh.ray_cast(Vector((3.0, E.y, E.z - 0.06)), Vector((-1, 0, 0)), 6.0)[0]
        if loc is not None:
            E.x = max(E.x, loc.x + 0.040)
        path = catmull_open([K + Vector((0.02, dy*0.3, -0.02)), K.lerp(E, 0.5) + Vector((0.035, 0.0, 0.0)), E], 6)
        ga_band(bm, path, [0.085 - 0.050*i/(len(path) - 1.0) for i in range(len(path))], 0.014, Vector((0.25, 1.0, 0.0)))
        ga_fluted_tassel(tb, cb, E, (dx*0.25, dy*0.25, -1.0))
    # the long end, flying
    keys, w0, w1 = cape
    path = catmull_open([K] + [K + Vector(o) for o in keys], 3 if lite else 6)
    m = len(path); nw = 4 if lite else 8
    acc = [0.0]
    for i in range(1, m):
        acc.append(acc[-1] + (path[i] - path[i - 1]).length)
    sb = bmesh.new(); rows = []
    for i, p in enumerate(path):
        t = acc[i]/acc[-1]
        Tg = (path[min(m - 1, i + 1)] - path[max(0, i - 1)]).normalized()
        S = (Z - Tg*Z.dot(Tg)).normalized()
        S = Quaternion(Tg, 0.45*math.sin(2.4*math.pi*t)) @ S
        Nr = Tg.cross(S).normalized()
        w = w0 + (w1 - w0)*(t**0.8)
        row = []
        for j in range(nw + 1):
            v = -1.0 + 2.0*j/nw
            d = 0.105*t*math.sin(TAU*1.55*t - 0.5 + 0.9*v) + 0.060*t*v*v
            row.append(p + S*(w*0.5*v) + Nr*d + Tg*(0.035*t*t*math.sin(2.6*v + 1.0)))
        rows.append(row)
    w_grid(sb, rows)
    for b_ in (bm, tb, cb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    ms = ga_silk(pfx + ' ' + name, color, **(silk or {}))
    f2_obj(pfx + ' ' + name, bm, [ms], root, coll)
    o = f2_obj(pfx + ' ' + name + ' cape', sb, [ms], root, coll); w_solid(o, 0.008)
    f2_obj(pfx + ' ' + name + ' tassels', tb, [c_add_bump(c_glossy(pfx + ' ' + name + ' tassel', color, rough=0.34, metal=0.75, coat=0.2), scale=260.0, strength=0.12, dist=0.0008)],
           root, coll)
    f2_obj(pfx + ' ' + name + ' binding', cb, [c_glossy(pfx + ' ' + name + ' binding', dark, rough=0.3, metal=0.85, coat=0.3)], root, coll)


CAST['Onyx'] = ga_cast('Onyx', 279, iris='#F0A020', arm_l=ARM_DOWN, arm_r=ARM_PROUD_R, crown_pal=list(GA_ONYX),
                       skin=dict(muzzle='#54464A', nose='#0C0A0C', lip='#7A545C', earin='#4A3840', hoof='#141012', limb='#1E1A1E', blush_k=0.0, sheen=0.10),
                       head=dict(snout_amt=0.30),
                       face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.14, m_h=0.04, m_tc=0.04, m_dip=0.05, m_depth=0.06, m_back=0.5, teeth_n=0, tongue=None,
                                 nose_h=(0.040, 0.082, 0.048)),
                       ear=dict(pos=(-0.04, 0.44, -0.02), dir=(0.0, 1.0, -0.08), L=0.44, W=0.16),
                       eyes=dict(R=0.124, lid=0.15, lid_tilt=0.20, iris_ang=0.98, glow=0.7, rim='#0A0808'),
                       body=dict(torso_n=140, puff_r=(0.13, 0.18), curl_n=260, curl_r=(0.06, 0.10)),
                       acc=[('acc_muzzle_patch', dict(lo=0.90, hi=0.945)),
                            ('acc_ram_horns', dict(color='#4A3C34', dark='#2A211D', metal=0.0, rough=0.5, r0=0.31, R0=0.155, ridges=32, turns=1.45)),
                            ('acc_shag', dict(palette=list(GA_ONYX))),
                            ('acc_silk_scarf', dict()),
                            ('ga_leg_wool', dict()),
                            ('acc_dark_skin', dict(spec=0.05, spec_hi=0.1, sheen=0.0)),
                            ('lf_rich_wool', dict(name='Black wool', sheen=0.14, tint='#5A4E5A', spec='#7A6E78', skip=()))])
CAST['Onyx']['wool'] = list(GA_ONYX)



# ---- Astral Crown

GA_GALAXY = ('#00B2D2', '#1670EA', '#3A3CD8', '#641EC8', '#A814B4', '#E22A80', '#F2601A')
ASTRAL_GOLD = '#E8B23A'
ARM_REGAL_L = [(0.02, 0.40, 1.24), (0.12, 0.70, 1.14), (0.26, 0.88, 1.06)]


def ga_ramp(stops, t):
    """The colour a fraction t of the way along a row of colours."""
    t = min(1.0, max(0.0, t))*(len(stops) - 1)
    i = min(len(stops) - 2, int(t))
    return w_mix(stops[i], stops[i + 1], t - i)


def ga_astral_crown(k, c, rnd, pal=None):
    """Astral Crown's curls: teal over her brow, deepening to blue and violet toward the back."""
    c = Vector(c)
    return ga_ramp((pal or GA_GALAXY)[:4], 0.30 - 0.85*c.x + 0.20*abs(c.y) + rnd.uniform(-0.07, 0.07))


# The game's light presses deep colours down, so her game model takes the galaxy a step lighter.
GA_GALAXY_GAME = ('#2FD0E8', '#3A96F6', '#5C66F0', '#8C4CE4', '#C844CC', '#F45AA2', '#FF8C4A')


def ga_astral_crown_game(k, c, rnd):
    return ga_astral_crown(k, c, rnd, GA_GALAXY_GAME)


def ga_star4_long(R, k=0.22, tall=1.28, rot=0.0, n=6):
    """A four-pointed star whose upright points are longer than its side ones."""
    return [(x, y*tall) for (x, y) in ga_star4(R, k=k, n=n, rot=rot)]


ASTRAL_LOCKS = ((((0.075, 0.340, 0.113), (0.132, 0.491, -0.038), (0.151, 0.547, -0.189), (0.132, 0.547, -0.302), (0.151, 0.491, -0.377)), 0.95, 0.00, 0.30, False),
                ((((-0.208, 0.302, -0.075), (-0.255, 0.566, -0.170), (-0.274, 0.792, -0.236), (-0.255, 0.943, -0.226), (-0.236, 1.019, -0.132), (-0.226, 0.990, -0.019))), 1.15, 0.22, 1.00,
                 True),
                ((((-0.208, 0.283, -0.151), (-0.245, 0.528, -0.283), (-0.245, 0.736, -0.377), (-0.217, 0.896, -0.415), (-0.198, 0.990, -0.358), (-0.198, 1.000, -0.264))), 1.15, 0.22, 1.00,
                 True),
                ((((-0.208, 0.264, -0.226), (-0.245, 0.472, -0.349), (-0.245, 0.642, -0.443), (-0.226, 0.774, -0.500), (-0.217, 0.849, -0.462))), 1.00, 0.20, 0.90, True),
                ((((-0.255, 0.283, 0.198), (-0.377, 0.585, 0.132), (-0.415, 0.830, 0.038), (-0.377, 0.962, 0.057), (-0.349, 1.019, 0.189), (-0.340, 0.972, 0.302))), 1.10, 0.35, 1.00,
                 True),
                ((((-0.302, 0.264, 0.292), (-0.434, 0.547, 0.302), (-0.472, 0.792, 0.340), (-0.434, 0.925, 0.434), (-0.396, 0.943, 0.566), (-0.377, 0.868, 0.642))), 1.05, 0.30, 0.95,
                 True))


def acc_galaxy_hair(ctx, locks=ASTRAL_LOCKS, webs=((3, 2), (2, 1), (1, 4), (4, 5)), web_to=0.72, r=0.135, sat=3, sat_k=0.66, taper=0.50, step=0.78, star='#FFFFFF',
                    pal=GA_GALAXY, seed=81, lite=False, name='Hair'):
    """Astral Crown: long locks of curls, each running through the colours of a galaxy from its
    root to its tip: teal, blue, violet, magenta, pink, orange (each lock: the points it flows
    through on her left, in the head's own space, how thick it is, where along the colours it
    starts and ends, and whether stars shine in it; her right side mirrors the left). One falls
    beside each cheek and stays teal; three fan out under each ear, over the shoulder and out
    to the side, their tips curling up; two rise like flames outside and above each horn.
    Between neighbouring locks (`webs`) more curls fill the first part of the way, so the hair
    is one wide wing each side and only its tips part. `lite` makes it of fewer and plainer
    curls, for the game, which keeps them whole."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    rnd = random.Random(seed)
    specs = []; cols = []; sb = bmesh.new()
    X = Vector((1, 0, 0))
    nsat = 1 if lite else sat; sub = 1 if lite else 2

    def lengths(path):
        L = [0.0]
        for i in range(1, len(path)):
            L.append(L[-1] + (path[i] - path[i - 1]).length)
        return L

    def even(path, n):
        L = lengths(path); tot = L[-1]; out = []; i = 1
        for k in range(n + 1):
            d = tot*k/n
            while i < len(path) - 1 and L[i] < d:
                i += 1
            out.append(path[i - 1].lerp(path[i], min(1.0, max(0.0, (d - L[i - 1])/max(1e-9, L[i] - L[i - 1])))))
        return out

    def strew(path, k, t0, t1, starry, s, frac=1.0, ns=None):
        ns = nsat if ns is None else ns
        L = lengths(path); tot = max(1e-6, L[-1])
        sdist = 0.0; i = 1; nb = 0
        while sdist <= tot and i < len(path):
            while i < len(path) - 1 and L[i] < sdist:
                i += 1
            f = min(1.0, max(0.0, (sdist - L[i - 1])/max(1e-9, L[i] - L[i - 1])))
            p = path[i - 1].lerp(path[i], f)
            tan = (path[i] - path[i - 1]).normalized()
            t = frac*sdist/tot
            rr = r*k*(1.0 - taper*t**1.2)*(1.25 if lite else 1.0)
            tc = t0 + (t1 - t0)*t**1.4
            specs.append((p, rr*rnd.uniform(0.92, 1.08), sub)); cols.append(ga_ramp(pal, tc + rnd.uniform(-0.03, 0.03)))
            perp = tan.orthogonal().normalized()
            for j in range(ns):
                q = Quaternion(tan, TAU*(j + nb*0.37 + rnd.uniform(-0.3, 0.3))/max(1, ns)) @ perp
                q = (q + tan*rnd.uniform(-0.45, 0.45)).normalized()
                specs.append((p + q*rr*rnd.uniform(0.62, 0.82), rr*(0.80 if lite else sat_k)*rnd.uniform(0.8, 1.12), sub))
                cols.append(ga_ramp(pal, tc + rnd.uniform(-0.06, 0.06)))
            if starry and nb % 3 == 1 and t > 0.22:
                ga_prism_m(sb, ga_star4(rnd.uniform(0.026, 0.040)*(1.25 if lite else 1.0), k=0.22, n=2 if lite else 6, rot=rnd.uniform(-0.3, 0.3)), 0.012,
                           p + X*(rr*1.04) + Vector((0, s*0.03, rnd.uniform(-0.04, 0.04))), Vector((0, 1, 0)), Vector((0, 0, 1)), X, bevel=0.0 if lite else 0.003)
            nb += 1
            sdist += max(0.02, rr*step*(1.9 if lite else 1.0)*rnd.uniform(0.85, 1.15))
    for s in (1, -1):
        paths = []
        for (pts, k, t0, t1, starry) in locks:
            ctrl = [Vector((p[0], s*p[1], p[2])) + (Vector((rnd.uniform(-0.012, 0.012), rnd.uniform(-0.012, 0.012), rnd.uniform(-0.015, 0.015))) if i else Vector((0, 0, 0)))
                    for i, p in enumerate(pts)]
            paths.append(catmull_open(ctrl, 10))
            strew(paths[-1], k, t0, t1, starry, s)
        for (a, b_) in webs:
            A = even(paths[a], 40); B = even(paths[b_], 40)
            n = int(40*web_to)
            mid = [(A[i] + B[i])*0.5 - X*0.025 for i in range(n + 1)]
            strew(mid, 0.88*0.5*(locks[a][1] + locks[b_][1]), 0.5*(locks[a][2] + locks[b_][2]), 0.5*(locks[a][3] + locks[b_][3]), False, s, frac=web_to,
                  ns=0 if lite else None)
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, lambda k_, c, rnd_: cols[k_], seed, lump=0.22, freq=2.2), [M['wool']], H, coll)
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' ' + name + ' stars', sb, [c_glossy(pfx + ' ' + name + ' star', star, rough=0.2, coat=0.4, emit=star, es=1.4)], H, coll)


def ga_pearl(m, tones=('#F8E2EA', '#F2BCD8', '#BCA2EE', '#8CCBF2'), stops=(0.0, 0.24, 0.48, 0.78), blend=0.50, film=470.0):
    """Turn a material to pearl: its colour runs through the tones by how far a face turns from
    the eye, under a clear coat with a thin film on it."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    lw = nt.nodes.get('FFH pearl weight') or nt.nodes.new('ShaderNodeLayerWeight'); lw.name = 'FFH pearl weight'
    cr = nt.nodes.get('FFH pearl ramp') or nt.nodes.new('ShaderNodeValToRGB'); cr.name = 'FFH pearl ramp'
    lw.inputs['Blend'].default_value = blend
    els = cr.color_ramp.elements
    while len(els) > 1:
        els.remove(els[len(els) - 1])
    els[0].position = stops[0]; els[0].color = globals()['col4'](tones[0])
    for t_, p_ in zip(tones[1:], stops[1:]):
        els.new(p_).color = globals()['col4'](t_)
    nt.links.new(lw.outputs['Facing'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    for nm, val in (('Thin Film Thickness', film), ('Thin Film IOR', 1.45), ('Coat Weight', 1.0)):
        if nm in b.inputs:
            b.inputs[nm].default_value = val
    return m


def acc_pearl_horns(ctx, pearl='#F8E2EA', groove='#D9B4EE', gold=ASTRAL_GOLD, ridges=11, lite=False, name='Horns', **kw):
    """Astral Crown: great curled horns of pearl, whose shine runs from rose through lilac to
    sky blue, dressed in gold: a ring in every groove, a spine along the outside of the curl,
    a collar where each horn leaves her curls and a round bead on its tip. `lite` leaves the
    rings out and makes the spine of fewer faces, for the game."""
    args = dict(color=pearl, dark=groove, metal=0.0, rough=0.20, r0=0.28, R0=0.14, R1=0.036, ridges=ridges, turns=1.32, name=name)
    args.update(kw)
    acc_ram_horns(ctx, **args)
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    ga_pearl(bpy.data.materials[pfx + ' Horn'])
    ga_pearl(bpy.data.materials[pfx + ' Horn ridge'], tones=('#E6C2EE', '#CFA0EA', '#A49EEE', '#86C8F0'))
    R0, R1 = args['R0'], args['R1']
    gb = bmesh.new()
    for s in (1, -1):
        path, rad = ctx['horn_paths'][s]
        m = len(path)
        L = [0.0]
        for i in range(1, m):
            L.append(L[-1] + (path[i] - path[i - 1]).length)
        tot = L[-1]
        T = [(path[min(m - 1, i + 1)] - path[max(0, i - 1)]).normalized() for i in range(m)]
        outs = [None]*m
        for i in range(m):
            a, b_, c = path[max(0, i - 4)], path[i], path[min(m - 1, i + 4)]
            kv = (a - b_) + (c - b_)
            kv = kv - T[i]*T[i].dot(kv)
            if kv.length > 1e-5:
                outs[i] = -kv.normalized()
        last = next(o for o in outs if o is not None)
        for i in range(m):
            if outs[i] is None:
                outs[i] = last
            last = outs[i]
        idx = [i for i in range(m) if 0.10 <= L[i]/tot <= 0.975][::(3 if lite else 1)]
        f2_sweep(gb, [path[i] + outs[i]*((R0 + (R1 - R0)*(L[i]/tot)**0.9)*1.07 + 0.002) for i in idx], [0.0150 - 0.0075*L[i]/tot for i in idx], ring=4 if lite else 6, closed=False, caps=True)
        if not lite:
            for k in range(ridges):
                t = (k + 0.5)/ridges
                if t < 0.12 or t > 0.95:
                    continue
                i = min(range(m), key=lambda j: abs(L[j]/tot - t))
                add_torus(gb, c_frame_m4(path[i], T[i]), rad[i] + 0.004, 0.0085 - 0.004*t, 24, 6)
        i = min(range(m), key=lambda j: abs(L[j]/tot - 0.105))
        add_torus(gb, c_frame_m4(path[i], T[i]), rad[i] + 0.010, 0.021, 14 if lite else 28, 5 if lite else 8)
        bmesh.ops.create_uvsphere(gb, u_segments=8 if lite else 12, v_segments=5 if lite else 8, radius=R1*1.45, matrix=Matrix.Translation(path[-1]))
    bmesh.ops.recalc_face_normals(gb, faces=gb.faces[:])
    f2_obj(pfx + ' ' + name + ' gold', gb, [c_glossy(pfx + ' Horn gold', gold, rough=0.24, metal=0.9, coat=0.4)], H, coll)


def acc_brow_star(ctx, d=(0.80, 0.0, 0.60), off=0.125, size=0.062, color='#EAFBFF', es=1.5, lite=False, name='Brow star'):
    """Astral Crown: the white star on her brow: a jewel resting on her curls between her eyes."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, d, off)
    U, V = c_basis(Nn)
    bm = bmesh.new()
    ga_prism_m(bm, ga_star4_long(size, k=0.22, tall=1.25, n=2 if lite else 6), 0.026, P, U, V, Nn, bevel=0.0 if lite else 0.006)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, color, rough=0.15, coat=0.6, emit=color, es=es)], H, coll)


def acc_star_crown(ctx, gold=ASTRAL_GOLD, star='#FFF6D8', glow='#FFE9A0', e0=1.0, a_max=1.25, off=0.115, R=0.118, halo=0.185, es=1.7, lite=False, name='Crown'):
    """Astral Crown: a gold crown over the top of her head: a band from temple to temple with five
    rounded arches, a gold bead on four of them and, standing on the middle one, a great
    four-pointed star that shines, with a second small star set across it and a thin gold halo
    with beads behind."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    Z = Vector((0, 0, 1))
    gb = bmesh.new(); sb = bmesh.new()

    def band(a):
        e = e0 - 0.25*(a/a_max)**2
        return ga_head_pt(ctx, (math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e)), off)
    n = 16 if lite else 40
    f2_sweep(gb, [band(-a_max + 2.0*a_max*k/n)[0] for k in range(n + 1)], [0.019]*(n + 1), ring=8, closed=False, caps=True)
    apex0 = None
    for (a, h) in ((0.0, 0.120), (0.40, 0.11), (-0.40, 0.11), (0.80, 0.08), (-0.80, 0.08)):
        P, Nn = band(a)
        up = (Nn + Z*0.8).normalized()
        A = P + up*h
        f2_sweep(gb, catmull_open([band(a - 0.17)[0], A, band(a + 0.17)[0]], 6), [0.0135]*13, ring=6, closed=False, caps=True)
        if a == 0.0:
            apex0 = (A, up)
        else:
            bmesh.ops.create_uvsphere(gb, u_segments=10, v_segments=6, radius=0.026, matrix=Matrix.Translation(A + up*0.018))
    A, up = apex0
    Wn = Vector((1.0, 0.0, 0.12)).normalized()
    U, V = c_basis(Wn)
    Cs = A + V*(R*1.28 + 0.005)
    ga_prism_m(sb, ga_star4_long(R, k=0.20, tall=1.28, n=3 if lite else 6), 0.050, Cs, U, V, Wn, mi=0, bevel=0.0 if lite else 0.012)
    ga_prism_m(gb, ga_star4(R*0.55, k=0.22, rot=math.pi/4), 0.030, Cs - Wn*0.014, U, V, Wn, bevel=0.006)
    Mh = c_frame_m4(Cs - Wn*0.036, Wn, U)
    add_torus(gb, Mh, halo, 0.0085, 32 if lite else 56, 6)
    for k in range(8):
        a = TAU*(k + 0.5)/8.0
        bmesh.ops.create_uvsphere(gb, u_segments=8, v_segments=6, radius=0.0155, matrix=Mh @ Matrix.Translation(Vector((halo*math.cos(a), halo*math.sin(a), 0.0))))
    for b_ in (gb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, gb, [c_glossy(pfx + ' ' + name, gold, rough=0.24, metal=0.9, coat=0.4)], H, coll)
    f2_obj(pfx + ' ' + name + ' star', sb, [c_glossy(pfx + ' ' + name + ' star', star, rough=0.2, coat=0.5, emit=glow, es=es)], H, coll)


def acc_star_mantle(ctx, top_z=1.36, bot_z=0.12, pad=0.26, flare=0.40, front=(1.10, 0.86), back=(0.42, 0.30), folds=5, fold_a=0.05,
                    cols=('#220A5E', '#3A1088', '#641484', '#8E1668'), lining='#16105A', gold=ASTRAL_GOLD,
                    stars=((0.30, 0.30, 0.050, 0.2), (0.62, 0.22, 0.036, 0.9), (0.20, 0.52, 0.040, 0.5), (0.52, 0.50, 0.062, 0.0), (0.80, 0.46, 0.038, 0.7),
                           (0.34, 0.74, 0.060, 0.3), (0.66, 0.76, 0.046, 1.1), (0.14, 0.86, 0.036, 0.6), (0.86, 0.74, 0.034, 0.1)),
                    R=0.45, lite=False, name='Cape'):
    """Astral Crown: a royal cape in two wide panels, one from each shoulder round to her back,
    spreading to both sides as they fall: purple at the shoulders, running through violet and
    magenta to pink at the hem, edged in gold and strewn with gold stars (each: how far round
    the panel, how far down, its size and its turn). The panels part at the middle of her back,
    which leaves the place where a jetpack sits clear. A gold ring round her neck holds them.
    `lite` makes them of fewer faces, for the game."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r']); nc = Vector(BP['neck_c'])
    rows, ncol = (12, 8) if lite else (26, 20)
    bm = bmesh.new(); lay = ga_wc(bm); col4 = globals()['col4']
    tb = bmesh.new(); sb = bmesh.new()

    def P(s, u, v):
        z = top_z + (bot_z - top_z)*v + v*v*(0.14*u*u - 0.05*(1.0 - u)**2)
        tz = (z - C0.z)/Rr.z
        sh = math.sqrt(max(0.40, 1.0 - min(1.0, tz*tz)))
        fl = flare*v**1.3
        rx = (Rr.x*0.9 + pad)*sh + fl; ry = (Rr.y*0.9 + pad)*sh + fl
        ph = (front[0] + (front[1] - front[0])*v)*(1.0 - u) + (math.pi - (back[0] + (back[1] - back[0])*v))*u
        rr = 1.0 + fold_a*math.sin(folds*math.pi*u + 0.6)*v
        return Vector((C0.x + rx*rr*math.cos(ph), s*(C0.y + ry*rr*math.sin(ph)), z + lift))
    for s in (1, -1):
        grid = [[P(s, j/float(ncol), i/float(rows)) for j in range(ncol + 1)] for i in range(rows + 1)]
        vv = w_grid(bm, grid)
        for i, row in enumerate(vv):
            c = col4(ga_ramp(cols, (i/float(rows))**1.1))
            for vtx in row:
                vtx[lay] = c
        for edge in ([grid[i][0] for i in range(rows + 1)], grid[rows], [grid[i][ncol] for i in range(rows + 1)]):
            f2_sweep(tb, edge, [0.018]*len(edge), ring=4 if lite else 8, closed=False, caps=True)
        for (u, v, sz, turn) in stars:
            p = P(s, u, v)
            nr = (P(s, u + 0.02, v) - p).cross(P(s, u, v + 0.02) - p).normalized()
            if nr.dot(Vector((p.x - C0.x, p.y - C0.y, 0.0))) < 0:
                nr = -nr
            U_, V_ = c_basis(nr)
            ga_prism_m(sb, ga_star4(sz, k=0.22, n=2 if lite else 6, rot=turn), 0.036, p, U_, V_, nr, bevel=0.0 if lite else 0.004)
    nl = 24 if lite else 48
    loop = [Vector((nc.x + R*1.02*math.cos(TAU*k/nl), nc.y + R*math.sin(TAU*k/nl), top_z + 0.01 + lift)) for k in range(nl)]
    f2_sweep(tb, loop, [0.021]*nl, ring=5 if lite else 8, closed=True, caps=False)
    for b_ in (bm, tb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' ' + name, bm, [ga_vcol_mat(pfx + ' ' + name, rough=0.5, sheen=0.08), f2_mat(pfx + ' ' + name + ' lining', lining, rough=0.55, sheen=0.05)], root, coll)
    w_solid(o, 0.016).modifiers['solid'].material_offset = 1
    mg = c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.24, metal=0.9, coat=0.4)
    f2_obj(pfx + ' ' + name + ' trim', tb, [mg], root, coll)
    f2_obj(pfx + ' ' + name + ' stars', sb, [c_glossy(pfx + ' ' + name + ' star', '#F6D46A', rough=0.22, metal=0.85, coat=0.4, emit='#F6C84A', es=0.35)], root, coll)


def acc_star_breastplate(ctx, z=1.12, size=0.24, pad=0.150, R=0.52, gold=ASTRAL_GOLD, bright='#F6D46A', gem='#2FE0D0', clasp=(0.98, 1.31), lite=False,
                         name='Breastplate'):
    """Astral Crown: a gold breastplate shaped like a heart, rimmed, with a teal star for a gem
    in a round bezel at its middle; a round gold clasp with a star on each shoulder, and two
    gold cords from each clasp to the plate."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    egg, _r, C0 = ga_egg(ctx, pad)
    Z = Vector((0, 0, 1))

    def place(s, t, off=0.0):
        return egg(s/R, z + t, off)[0]

    def out(q):
        return Vector((q.x - C0.x, q.y - C0.y, 0.3*(q.z - C0.z)))
    heart = [(x*size, y*size) for (x, y) in c_poly('heart')][::2 if lite else 1]
    pb = bmesh.new(); rb = bmesh.new(); gb = bmesh.new()
    ga_decal(pb, heart, lambda u, v: place(u, v), rings=3 if lite else 5, out=out)
    f2_sweep(rb, [place(u, v, 0.006) for (u, v) in heart], [0.0135]*len(heart), ring=6, closed=True, caps=False)
    if not lite:
        f2_sweep(rb, [place(u*0.62, v*0.62 + 0.012, 0.004) for (u, v) in heart], [0.0075]*len(heart), ring=6, closed=True, caps=False)
    Pg, Ng = egg(0.0, z + 0.03, 0.010)
    U, V = c_basis(Ng)
    ga_prism_m(gb, ga_star4_long(0.082, k=0.24, tall=1.15, n=3 if lite else 6), 0.030, Pg + Ng*0.014, U, V, Ng, bevel=0.0 if lite else 0.007)
    add_torus(rb, c_frame_m4(Pg + Ng*0.004, Ng), 0.104, 0.0085, 32, 6)
    for s in (1, -1):
        Pc, Nc = egg(s*clasp[0], clasp[1], 0.020)
        ga_dome(rb, Pc, Nc, 0.078, flat=0.45, seg=16, rows=8)
        n0 = len(rb.faces)
        ga_star_solid(rb, Pc + Nc*0.040, Nc, 0.042, 0.014, n=5, r2=0.5, mi=1)
        for (ph, zz, su, sv, r_) in ((0.62, 1.185, 0.150, 0.190, 0.0105), (0.66, 1.05, 0.215, 0.050, 0.0090)):
            f2_sweep(rb, catmull_open([Pc - Z*0.03, egg(s*ph, zz, 0.012)[0], place(s*su, sv, 0.010)], 8), [r_]*17, ring=6, closed=False, caps=True)
    for b_ in (rb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mg = c_glossy(pfx + ' ' + name, gold, rough=0.24, metal=0.9, coat=0.4)
    mb = c_glossy(pfx + ' ' + name + ' bright', bright, rough=0.2, metal=0.9, coat=0.5)
    o = f2_obj(pfx + ' ' + name, pb, [mg], root, coll); w_solid(o, 0.022, -1.0)
    f2_obj(pfx + ' ' + name + ' rim', rb, [mb, c_glossy(pfx + ' ' + name + ' star', '#FFF6D8', rough=0.2, coat=0.5, emit='#FFE9A0', es=1.2)], root, coll)
    f2_obj(pfx + ' ' + name + ' gem', gb, [c_glossy(pfx + ' ' + name + ' gem', gem, rough=0.12, coat=1.0, emit=gem, es=1.1)], root, coll)


def acc_gold_bands(ctx, gold=ASTRAL_GOLD, z=0.172, R=0.081, r=0.0145, wrist=0.86, wrist_R=0.102, name='Bands'):
    """Astral Crown: gold bands: two above each hoof, and a bangle on each wrist."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    for s in (1, -1):
        ga_leg_ring(bm, BP, s, z, R, r, seg=24, ring=8)
        ga_leg_ring(bm, BP, s, z + 0.036, R*0.97, r*0.7, seg=24, ring=6)
    for tag in ('L', 'R'):
        path = ctx['body']['arm_paths'][tag]
        P = ga_along(path, wrist); T = (ga_along(path, min(1.0, wrist + 0.05)) - ga_along(path, wrist - 0.05)).normalized()
        add_torus(bm, c_frame_m4(P, T), wrist_R, 0.017, 24, 8)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, gold, rough=0.24, metal=0.9, coat=0.4)], root, coll)


def ga_planet(bm, C, R, axis, pattern, seg=24, rows=14):
    """A banded planet: a ball at C whose faces take their material from `pattern` by how far
    up its `axis` they lie."""
    C = Vector(C); A = Vector(axis).normalized()
    n0 = len(bm.faces)
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rows, radius=R, matrix=c_frame_m4(C, A))
    bm.faces.ensure_lookup_table()
    nb = len(pattern)
    for k in range(n0, len(bm.faces)):
        f = bm.faces[k]
        f.material_index = pattern[min(nb - 1, int(((f.calc_center_median() - C).dot(A)/R*0.5 + 0.5)*nb))]


def acc_planet_orbits(ctx, c1=(0.0, 0.0, 1.03), R1=0.92, tilt1=(0.22, -0.03, 1.0), c2=(0.0, 0.0, 0.82), R2=0.70, tilt2=(0.14, 0.18, 1.0),
                      glow='#FFE6A8', glow2='#FF9AE0', es=1.5, name='Orbit'):
    """Astral Crown: planets in orbit round her, for the stills: two thin rings of light at a
    tilt, the outer one passing just under her hooves; on it a ringed orange planet in front
    of her, a teal one below her right hoof and a magenta one below her left; a few sparks on
    both rings."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    M1 = c_frame_m4(Vector(c1) + lift, Vector(tilt1)); M2 = c_frame_m4(Vector(c2) + lift, Vector(tilt2))

    def on(M, RR, a):
        return M @ Vector((RR*math.cos(a), RR*1.04*math.sin(a), 0.0))
    r1 = bmesh.new(); r2 = bmesh.new(); sb = bmesh.new()
    f2_sweep(r1, [on(M1, R1, TAU*k/128) for k in range(128)], [0.0085]*128, ring=6, closed=True, caps=False)
    f2_sweep(r2, [on(M2, R2, TAU*k/128) for k in range(128)], [0.0065]*128, ring=6, closed=True, caps=False)
    for (M, RR, a, sz) in ((M1, R1, 0.58, 0.040), (M1, R1, -0.50, 0.030), (M1, R1, -1.75, 0.034), (M1, R1, 1.70, 0.030), (M2, R2, 0.35, 0.030), (M2, R2, -0.75, 0.036),
                           (M2, R2, 1.9, 0.030)):
        ga_prism_m(sb, ga_star4(sz, k=0.20), 0.012, on(M, RR, a), Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0)), bevel=0.003)
    planets = ((on(M1, R1, 0.10), 0.115, (0.25, 0.10, 1.0), ('#D8641A', '#F0A22A', '#B8321E'), (0, 1, 0, 2, 1, 0, 2, 1, 0), 'amber'),
               (on(M1, R1, -1.08), 0.100, (-0.30, 0.20, 1.0), ('#0E9488', '#22C0A0', '#84CC3A'), (0, 1, 0, 2, 1, 1, 0, 2, 0), 'teal'),
               (on(M1, R1, 1.04), 0.095, (0.20, -0.35, 1.0), ('#8E1E86', '#CC3CA8', '#4E1E90'), (2, 0, 1, 0, 2, 1, 0, 1, 2), 'rose'))
    for (C, R, axis, tones, pat, tag) in planets:
        pb = bmesh.new()
        ga_planet(pb, C, R, axis, pat)
        bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
        f2_obj(pfx + ' Planet ' + tag, pb, [c_glossy(pfx + ' Planet %s %d' % (tag, i), w_mix(t_, '#000000', 0.45), rough=0.3, coat=0.6, emit=t_, es=0.8) for i, t_ in enumerate(tones)], root, coll)
    C, R, axis = planets[0][0], planets[0][1], Vector(planets[0][2])
    ab = bmesh.new()
    c_lathe(ab, [(0.004, R*1.38), (0.004, R*1.95), (-0.004, R*1.95), (-0.004, R*1.38), (0.004, R*1.38)], 40, c_frame_m4(C, axis))
    for b_ in (r1, r2, sb, ab):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Planet ring', ab, [c_glossy(pfx + ' Planet ring', '#FFD890', rough=0.3, coat=0.5, emit='#FFD890', es=0.6)], root, coll)
    f2_obj(pfx + ' ' + name + ' ring 1', r1, [c_glossy(pfx + ' ' + name + ' ring 1', glow, rough=0.3, coat=0.0, emit=glow, es=es)], root, coll)
    f2_obj(pfx + ' ' + name + ' ring 2', r2, [c_glossy(pfx + ' ' + name + ' ring 2', glow2, rough=0.3, coat=0.0, emit=glow2, es=es*0.85)], root, coll)
    f2_obj(pfx + ' ' + name + ' sparks', sb, [c_glossy(pfx + ' ' + name + ' spark', '#FFFFFF', rough=0.2, coat=0.3, emit='#FFFFFF', es=1.6)], root, coll)


CAST['Astral'] = ga_cast('Astral', 280, iris='#3FB8FF', arm_l=ARM_REGAL_L, arm_r=w_mirror(ARM_REGAL_L), crown_pal=ga_astral_crown,
                         skin=dict(base='#1A1644', muzzle='#2C2664', nose='#F08AB0', lip='#D85A9A', earin='#F29AA6', hoof='#2A2040', limb='#F6EBDD',
                                   blush='#C850D8', blush_k=0.45, sheen=0.12),
                         head=dict(forelock=[], crown_n=260, crown_r=(0.085, 0.125)),
                         face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.14, m_h=0.04, m_tc=0.04, m_dip=0.05, m_depth=0.06, m_back=0.5, teeth_n=0, tongue=None),
                         ear=dict(pos=(-0.02, 0.44, -0.04), dir=(0.04, 1.0, -0.22), L=0.58, W=0.20),
                         eyes=dict(R=0.138, lid=0.22, lid_tilt=0.06, iris_ang=0.92, glow=1.2, rim='#0C0828'),
                         acc=[('ga_ear_skin', dict(color='#F4E4DA')),
                              ('acc_lashes', dict(color='#0C0828', R=0.138, n=3, L=0.090, r=0.016)),
                              ('acc_eye_sparkles', dict(R=0.138, size=0.040)),
                              ('acc_star_freckles', dict(color='#D8F6FF', es=1.1)),
                              ('acc_brow_star', dict()),
                              ('acc_pearl_horns', dict()),
                              ('acc_galaxy_hair', dict()),
                              ('acc_star_crown', dict()),
                              ('acc_star_mantle', dict()),
                              ('acc_star_breastplate', dict()),
                              ('acc_gold_bands', dict()),
                              ('ga_leg_wool', dict()),
                              ('acc_planet_orbits', dict()),
                              ('lf_rich_wool', dict(name='Galaxy wool', sheen=0.22, tint='#D8B0FF', spec='#E0C0FF', only=(' Hair', ' Head wool')))])
CAST['Astral']['wool'] = ['#F7EEDD', '#FFF8EC', '#EFE2CC']


# ---- what the game model leaves out, and what its bake keeps crisp
GAME_DROP.update({'Postie': (' Paper plane',), 'Brine': (' Chest',), 'Azulejo': (' Petals',), 'Kepler': (' Telescope', ' Tripod', ' Surprise'), 'Orbit': (' Nut', ' Flames'), 'Urze': (' Heather tuft',), 'Saffron': (' Crocus', ' Butterfly'), 'Astral': (' Planet', ' Orbit ')})
GA_PZ.update({'Postie': 1.58, 'Brine': 1.33, 'Azulejo': 1.44, 'Kepler': 1.46, 'Orbit': 1.54, 'Urze': 1.46, 'Bram': 1.54, 'Saffron': 1.50, 'Onyx': 1.50, 'Astral': 1.50})
# Whole parts kept as built, by their exact name: small emblems, prints and stars, which the
# slimming would melt.
GLB_KEEP_PART.update({'Postie': ('Cap gold', 'Cap wings', 'Cap peak', 'Stamps', 'Love letter heart', 'Love letter folds', 'Jacket buttons', 'Scarf fringe'),
                      'Brine': ('Eye patch', 'Plume', 'Spyglass lens', 'Coat buttons'),
                      'Kepler': ('Capelet stars', 'Capelet lines', 'Glasses glint', 'Medallion star', 'Scarf fringe'),
                      'Orbit': ('Screen glow', 'Screen light', 'Magnet', 'Panel vents'),
                      'Bram': ('Collar', 'Medallion star', 'Medallion field', 'Muzzle patch'),
                      'Saffron': ('Bandana', 'Bandana star', 'Muzzle patch'),
                      'Onyx': ('Muzzle patch', 'Scarf cape'),
                      'Urze': ('Fleece', 'Sprig stems', 'Sprig bloom 0', 'Sprig bloom 1', 'Sprig bloom 2'),
                      'Astral': ('Crown star', 'Brow star', 'Breastplate gem', 'Cape', 'Cape stars', 'Hair', 'Hair stars')})
GLB_SPLIT.update({'Postie': (' Scarf',), 'Brine': (' Horns', ' Shirt'), 'Azulejo': (' Dress',), 'Kepler': (' Scarf',), 'Urze': (' Horns', ' Collar'),
                  'Bram': (' Side horns', ' Tall horns'), 'Saffron': (' Bandana roll',), 'Onyx': (' Horns',), 'Astral': (' Horns',)})
# Settings of an accessory that only the game model takes (the table and its use are in
# gallery_b7.py).
GA_GAME_ACC.update({'Postie': {'acc_postal_jacket': dict(button_seg=(8, 4)), 'acc_fringed_scarf': dict(lite=True, fringe=(4, 0.085, 0.021))},
                    'Kepler': {'acc_fringed_scarf': dict(lite=True, fringe=(4, 0.11, 0.024))},
                    'Brine': {'acc_pirate_coat': dict(button_seg=(8, 4))},
                    'Azulejo': {'acc_tile_curls': dict(lite=True), 'acc_tile_dress': dict(lite=True), 'acc_lace_shawl': dict(lite=True)},
                    'Urze': {'acc_long_fleece': dict(lite=True), 'acc_head_locks': dict(m=3, r=0.074), 'acc_woven_collar': dict(cols=88, rows=7),
                             'acc_heather_sprig': dict(lite=True, stem='#7E9A52', tones=('#D47AC4', '#E292D2', '#C066B4'))},
                    'Bram': {'acc_muzzle_patch': dict(shell=True), 'acc_keyhole_blaze': dict(lite=True, off=0.012), 'acc_leather_collar': dict(lite=True)},
                    'Saffron': {'acc_muzzle_patch': dict(shell=True), 'acc_keyhole_blaze': dict(lite=True, off=0.012), 'acc_patch_bib': dict(lite=True),
                                'acc_ear_blend': dict(on=False)},
                    'Onyx': {'acc_muzzle_patch': dict(shell=True), 'acc_silk_scarf': dict(lite=True, color='#DDA228', dark='#A8780E', silk=dict(metal=0.0, rough=0.38, spec=0.7)), 'acc_shag': dict(n=26)},
                    'Astral': {'acc_galaxy_hair': dict(lite=True, pal=GA_GALAXY_GAME), 'acc_pearl_horns': dict(lite=True), 'acc_star_crown': dict(lite=True),
                               'acc_brow_star': dict(lite=True),
                               'acc_star_mantle': dict(lite=True, cols=('#3A1A8E', '#5A22B0', '#8E2AA6', '#C8408E'), lining='#261C80'),
                               'acc_star_breastplate': dict(lite=True)}})
# The wool of a pilot who wears far more of it than the rest, as the game model takes it (pilot
# -> part of the recipe -> settings): fewer and larger curls, so that the slimming, which takes
# the same share from every part, leaves each curl enough faces to stay round. It goes with a
# pilot's game-only settings above, so such a pilot has an entry there too.
GA_GAME_SHAPE = {'Urze': dict(body=dict(torso_n=80, curl_n=30), head=dict(crown_n=170, crown_r=(0.095, 0.135))),
                 'Bram': dict(body=dict(torso_n=100, curl_n=140)),
                 'Saffron': dict(body=dict(torso_n=100, curl_n=150, curl_r=(0.055, 0.085)), head=dict(crown_n=220, crown_r=(0.075, 0.105))),
                 'Onyx': dict(body=dict(torso_n=100, curl_n=140)),
                 'Astral': dict(body=dict(torso_n=64, curl_n=90, puff_r=(0.14, 0.19), curl_r=(0.065, 0.095)), head=dict(crown_pal=ga_astral_crown_game))}

if not getattr(ga_game_build, '_shape', False):
    _ga_game_build_acc = ga_game_build


def ga_game_build(names, on=True):
    """Build pilots as the game takes them (gallery_b7.py), with their game wool."""
    out = {}
    for N in names:
        over = GA_GAME_SHAPE.get(N) if on else None
        still = CAST[N]
        try:
            if over:
                C = dict(still)
                for part, kw in over.items():
                    C[part] = dict(still[part], **kw)
                CAST[N] = C
            out.update(_ga_game_build_acc([N], on))
        finally:
            CAST[N] = still
    return out


ga_game_build._acc = True
ga_game_build._shape = True

# Game colours (the table and its reason are in gallery_b6.py).
GA_GAME_COL.update({
    'Bram': {'#1E181C': '#463C44',                                                                       # face
             '#3E2216': '#5E3A26', '#4A2A1C': '#6C4630', '#34190F': '#50301E',                           # dark patches
             '#4E3E34': '#6C5A4C', '#3A2C26': '#54443C'},                                                # horns
    'Saffron': {'#9C4210': '#C4621E', '#B0521A': '#D4722A', '#8A3A0C': '#B45618', '#BA6020': '#DE843A',  # ginger wool
                '#8A4212': '#C87838', '#96501C': '#CE7E3E',                                              # face and limbs
                '#14307A': '#2848A8'},                                                                   # the roll of the bandana
    'Onyx': {'#120E11': '#342D32', '#191418': '#3C343A', '#0C090B': '#2A2428', '#201A1E': '#463C44',     # wool
             '#1E1A1E': '#403840', '#54464A': '#84747A', '#0C0A0C': '#1C1719',                           # face and limbs, muzzle, nose
             '#4A3C34': '#6C5A4C', '#2A211D': '#443832'},                                                # horns
    'Astral': {'#1A1644': '#2C2670', '#2C2664': '#3E3688'},                                              # face, muzzle
    # A strong colour, not a deep one: the stage bleached her gold to pale butter, so the stills take
    # a deeper gold and the game takes the colour row's own back.
    'Azulejo': {'#C8A000': '#F0B93A', '#D6AE10': '#F4CE75',                                              # face, muzzle
                '#C87A00': '#F4B62A', '#C4141E': '#F0606A'},                                             # guitar top, cheek marks
})
GLB_TIDY = set(GLB_TIDY) | set(GAL_BATCH[8])

# Two pilots are made of small pieces that phone.mjs cannot slim (a piece is held to a quarter
# of its own thickness): the locks of Urze's fleece, and the curls and stars of Astral's hair.
# At 16,000 triangles their phone copies came to 14,147 triangles and 526 KB, and to 14,050
# triangles (the budget is 14,000 and 520 KB), so their game models are exported a little lower.
GA_EXPORT_TRIS.update({'Urze': 15200, 'Astral': 15500})
