# ---- part 33: the gallery pilots, batch 7: numbers 81 to 90 of Fred's hundred-character
# gallery, the sweet shop and the band. Load after gallery.py, gallery_b2.py to gallery_b6.py and
# lowfold.py: it builds on their helpers and on their export. Wool, face and accent colours come
# from fleecefall/src/models.js (sheepLooks); pale wools run a little deeper here so that they
# keep their colour under the stage's bright key.
#
# Stripes in this batch are faces of their own (never a shader's stripes), so the game model's
# colours, which are baked to the corners of its faces, keep them crisp: candy canes, a ribbon of
# taffy, a striped bow tie, wafer rolls, a headband.

ga_add(7, [('Taffy', 'taffy', '#FFB0D0', '#F7D9BC', '#FFD23F'),
           ('Sorbet', 'sorbet', '#FFE680', '#F7D9BC', '#FF6A88'),
           ('Mac', 'mac', '#E8963A', '#F7D9BC', '#FF4A5A'),
           ('Truffle', 'truffle', '#7A4A2E', '#F3CFA8', '#E8C890'),
           ('Boba', 'boba', '#FFF0D8', '#F7D9BC', '#B890E0'),
           ('Pogo', 'pogo', '#E8282E', '#6B4A36', '#3FC8C0'),
           ('Tempo', 'tempo', '#C8A0F0', '#F7D9BC', '#FF8A2A'),
           ('Riff', 'riff', '#FFF0E6', '#6B4A3A', '#9A9AA8'),
           ('Aria', 'aria', '#F2D07A', '#6B4A3A', '#E0B0F0'),
           ('Tambor', 'tambor', '#FFF0DC', '#6B4A3A', '#F2C640')])


# ---- shared helpers: curls recoloured after the build, striped bands and bows, a cherry, a bomber jacket

# A brown face under the stage's bright key: deeper and warmer than the catalogue's colour, which
# the key would wash out to grey (as for Iona in batch 6), and with little of the skin's white
# sheen, which lays a grey veil over a dark colour.
BROWN_SKIN = dict(base='#6A3A22', muzzle='#7C4A30', nose='#3A2018', lip='#5A2A22', earin='#FF8FA8', hoof='#4A2A1E', limb='#6A3A22',
                  blush='#F27A8A', blush_k=0.8, sheen=0.10)


def acc_muzzle_patch(ctx, lo=0.865, hi=0.925, shell=False, lift=0.008, slim=0.30, name='Muzzle patch'):
    """A light muzzle on a dark face. The skin's ramp fades from the face's colour to the muzzle's
    over most of the face, which washes a dark face out; this holds the muzzle's colour to a patch
    round the nose and the mouth. lo and hi are the ramp's two stops: the cosine of the angle from
    the muzzle's axis.
    shell is for the game model. Its colours are baked to the corners of a slimmed face, which has
    too few of them to hold the patch's edge. So there the face is one colour all over, and the
    patch is a thin skin of its own over it: the face's own surface inside the middle of the ramp,
    cut cleanly along it, lifted `lift` and slimmed to `slim` of its faces (kept whole, GLB_KEEP_PART)."""
    face = ctx['M']['face']
    el = next(n for n in face.node_tree.nodes if n.type == 'VALTORGB').color_ramp.elements
    if not shell:
        el[0].position = lo; el[1].position = hi
        return None
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    dot = next(n for n in face.node_tree.nodes if n.type == 'VECT_MATH' and n.operation == 'DOT_PRODUCT')
    A = Vector(dot.inputs[1].default_value).normalized()
    t = 0.5*(lo + hi)
    muzzle = tuple(el[1].color)
    el[1].position = 1.0; el[0].position = 0.9995
    old = bpy.data.materials.get(pfx + ' Muzzle skin')
    if old is not None:
        bpy.data.materials.remove(old)
    pm = face.copy(); pm.name = pfx + ' Muzzle skin'
    next(n for n in pm.node_tree.nodes if n.type == 'VALTORGB').color_ramp.elements[0].color = muzzle
    head = bpy.data.objects[pfx + ' Head']
    mi = [i for i, m in enumerate(head.data.materials) if m == face][0]
    bm = bmesh.new(); bm.from_mesh(head.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.normal_update()
    nrm = dict((v, v.normal.copy()) for v in bm.verts)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != mi], context='FACES')
    fv = dict((v, v.co.normalized().dot(A)) for v in bm.verts)
    cut = set()
    for e in list(bm.edges):
        a, b = e.verts
        fa, fb = fv[a], fv[b]
        if (fa - t)*(fb - t) >= 0.0:
            continue
        k = (t - fa)/(fb - fa)
        co = a.co.lerp(b.co, k); n = nrm[a].lerp(nrm[b], k).normalized()
        ne, nv = bmesh.utils.edge_split(e, a, k)
        nv.co = co; nrm[nv] = n; fv[nv] = t; cut.add(nv)
    for f in list(bm.faces):
        cv = [v for v in f.verts if v in cut]
        if len(cv) == 2 and not any(set(e.verts) == set(cv) for e in f.edges):
            bmesh.utils.face_split(f, cv[0], cv[1])
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if min(fv[v] for v in f.verts) < t - 1e-6], context='FACES')
    for v in bm.verts:
        v.co = v.co + nrm[v]*lift
    for f in bm.faces:
        f.material_index = 0
    o = f2_obj(pfx + ' ' + name, bm, [pm], H, coll)
    if slim < 0.999:
        md = o.modifiers.new('slim', 'DECIMATE'); md.ratio = slim
    return o


def acc_notes(ctx, notes=((0.30, 0.95, 2.20, 0.16, 0, True, 0.2),), cols=('#FF4FB8', '#1FC8BE'), es=0.0, name='Notes'):
    """Music notes hanging in the air round the pilot, for the stills, facing the camera. Each is
    (x, y, z, size, colour index, beamed pair or single, lean): a single note has a flag."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Lz = Vector((0.0, 0.0, BP['lift']))
    Wn = Vector((1.0, 0.0, 0.0)); bm = bmesh.new()
    for (x, y, z, sz, ci, pair, lean) in notes:
        n0 = len(bm.faces)
        C = Vector((x, y, z)) + Lz
        U = Vector((0.0, math.cos(lean), math.sin(lean))); V = Wn.cross(U).normalized()
        heads = [(0.0, 0.0)] + ([(1.25, 0.18)] if pair else [])
        tops = []
        # No face of a beam or a flag lies in the plane of a stem's face. Where two faces share a
        # plane a renderer may draw either one, or shade one by the other: as boxes of one
        # thickness ending flush, the crossings came out as dark patches on a processor and clean
        # on a graphics card. So a beam is a little thicker than its stems, reaches a little past
        # them, and their tops end inside it; a flag is a little thinner than its stem and starts
        # inside it.
        for (hu, hv) in heads:
            r = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=1.0)
            ca, sa = math.cos(0.38), math.sin(0.38)
            for v_ in r['verts']:
                q = v_.co.copy()
                a, b = q.x*0.50*sz, q.y*0.36*sz
                v_.co = C + U*(hu*sz + a*ca - b*sa) + V*(hv*sz + a*sa + b*ca) + Wn*(q.z*0.16*sz)
            top = (hu + 0.43, hv + 1.65)
            st = top[1] - (0.05 if pair else 0.0)
            ga_prism_m(bm, [((hu + 0.36)*sz, (hv + 0.05)*sz), ((hu + 0.50)*sz, (hv + 0.05)*sz), ((hu + 0.50)*sz, st*sz), ((hu + 0.36)*sz, st*sz)],
                       0.16*sz, C, U, V, Wn, mi=0)
            tops.append(top)
        if pair:
            (u0, v0), (u1, v1) = tops
            sl = (v1 - v0)/(u1 - u0 + 0.14); e = 0.008       # the beam's slope; how far it reaches past a stem
            ga_prism_m(bm, [((u0 - 0.07 - e)*sz, (v0 - 0.30 - e*sl)*sz), ((u1 + 0.07 + e)*sz, (v1 - 0.30 + e*sl)*sz), ((u1 + 0.07 + e)*sz, (v1 + e*sl)*sz),
                            ((u0 - 0.07 - e)*sz, (v0 - e*sl)*sz)], 0.176*sz, C, U, V, Wn, mi=0)
        else:
            (u0, v0) = tops[0]
            k = 0.04                                         # how far inside the stem the flag starts, along its own edges
            ga_prism_m(bm, [((u0 - 0.07 + k)*sz, (v0 - k*0.42/0.62)*sz), ((u0 + 0.55)*sz, (v0 - 0.42)*sz), ((u0 + 0.62)*sz, (v0 - 0.85)*sz),
                            ((u0 + 0.42)*sz, (v0 - 0.52)*sz), ((u0 - 0.07 + k)*sz, (v0 - 0.34 - k*0.18/0.49)*sz)], 0.144*sz, C, U, V, Wn, mi=0)
        for k, f in enumerate(bm.faces):
            if k >= n0:
                f.material_index = ci
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name + ' %d' % k, c, rough=0.25, coat=0.6, emit=c if es else None, es=es) for k, c in enumerate(cols)],
           root, coll)

def ga_islands(bm):
    """The connected pieces of a mesh, each a list of its verts."""
    bm.verts.index_update()
    seen = set(); out = []
    for v in bm.verts:
        if v.index in seen:
            continue
        seen.add(v.index); stack = [v]; comp = []
        while stack:
            a = stack.pop(); comp.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen:
                    seen.add(b.index); stack.append(b)
        out.append(comp)
    return out


def acc_wool_tint(ctx, parts=('Arm L', 'Arm R'), pal=('#FFFFFF',), seed=5):
    """Wool parts in colours of their own (Sorbet's strawberry arms): every curl of the named
    parts takes a colour from pal, a list, or a function of the curl's middle and a random source."""
    pfx = ctx['pfx']; rnd = random.Random(seed); col4 = globals()['col4']
    for nm in parts:
        o = bpy.data.objects.get(pfx + ' ' + nm)
        if o is None:
            continue
        bm = bmesh.new(); bm.from_mesh(o.data)
        lay = bm.verts.layers.float_color.get('wc')
        if lay is not None:
            for comp in ga_islands(bm):
                c = sum((v.co for v in comp), Vector())/len(comp)
                col = col4(pal(c, rnd) if callable(pal) else pal[rnd.randrange(len(pal))])
                for v in comp:
                    v[lay] = col
            bm.to_mesh(o.data)
        bm.free()


def ga_stripe_band(bm, pts, widths, thick, side, cols, edge=0.35):
    """A band of something soft along a path, striped along its length: cols lists the material
    index of each stripe across its width. It is thickest down its middle and thins to `edge` of
    that at its sides. `side` is the direction its width lies in, as in ga_band."""
    n = len(pts); ns = len(cols); rows = []
    for i, p in enumerate(pts):
        Tg = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        sh = side(i/(n - 1.0)) if callable(side) else side
        S = sh - Tg*sh.dot(Tg)
        if S.length < 1e-5:
            S = Tg.orthogonal()
        S.normalize()
        Nr = Tg.cross(S).normalized()
        w = widths[i]; top = []; bot = []
        for j in range(ns + 1):
            u = -1.0 + 2.0*j/ns
            h = thick*0.5*(edge + (1.0 - edge)*math.sqrt(max(0.0, 1.0 - u*u)))
            top.append(bm.verts.new(p + S*(w*0.5*u) + Nr*h)); bot.append(bm.verts.new(p + S*(w*0.5*u) - Nr*h))
        rows.append((top, bot))
    for i in range(n - 1):
        (t0, b0), (t1, b1) = rows[i], rows[i + 1]
        for j in range(ns):
            bm.faces.new((t0[j], t0[j + 1], t1[j + 1], t1[j])).material_index = cols[j]
            bm.faces.new((b0[j + 1], b0[j], b1[j], b1[j + 1])).material_index = cols[j]
        bm.faces.new((t0[0], t1[0], b1[0], b0[0])).material_index = cols[0]
        bm.faces.new((t0[ns], b0[ns], b1[ns], t1[ns])).material_index = cols[-1]
    for (top, bot), flip in ((rows[0], False), (rows[-1], True)):
        for j in range(ns):
            vs = (top[j], bot[j], bot[j + 1], top[j + 1])
            bm.faces.new(tuple(reversed(vs)) if flip else vs).material_index = cols[j]


def ga_stripe_lobe(bm, C, A, B, T, L, h, t, nu=14, nv=16, mi=(0, 1), per=2):
    """One loop of a bow, shaped like w_lobe but built in rings across its length, so that it can
    be striped: every `per` rings the material changes."""
    rings = []
    for i in range(nu + 1):
        x = -1.0 + 2.0*i/nu
        u = (x + 1.0)*0.5; k = 0.40 + 0.60*u
        s = math.sqrt(max(0.0, 1.0 - x*x))
        if s < 1e-6:
            rings.append([bm.verts.new(C + A*(u*L))])
        else:
            rings.append([bm.verts.new(C + A*(u*L) + B*(math.cos(TAU*j/nv)*s*h*k) + T*(math.sin(TAU*j/nv)*s*t*k)) for j in range(nv)])
    for i, (a, b) in enumerate(zip(rings[:-1], rings[1:])):
        m = mi[(i//per) % len(mi)]
        for j in range(nv):
            j2 = (j + 1) % nv
            if len(a) == 1:
                f = bm.faces.new((a[0], b[j2], b[j]))
            elif len(b) == 1:
                f = bm.faces.new((a[j], a[j2], b[0]))
            else:
                f = bm.faces.new((a[j], a[j2], b[j2], b[j]))
            f.material_index = m


def acc_stripe_bow(ctx, colors=('#E8333C', '#FFD23F'), z=1.30, size=0.14, fwd=0.05, rise=0.12, name='Bow tie', nu=14, per=2):
    """A big bow tie under the chin, striped across its loops (the knot in the first colour)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    radii, spt = c_coat_shape(BP, 0.60, 1.40, 0.13, 0.0, 2.4, 0.80)
    P = spt(z, 0.0, fwd, lift)
    A0 = Vector((0, 1, 0)); B0 = Vector((0, 0, 1)); T = Vector((1, 0, 0.15)).normalized()
    L, h, t = size*1.15, size*0.62, size*0.34
    bm = bmesh.new()
    for sg in (1, -1):
        A1 = (A0*sg*math.cos(rise) + B0*math.sin(rise)).normalized()
        B1 = T.cross(A1).normalized()
        if B1.dot(B0) < 0:
            B1 = -B1
        ga_stripe_lobe(bm, P, A1, B1, T, L, h, t, nu=nu, mi=(1, 0), per=per)
    r = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=1.0)
    for v in r['verts']:
        q = v.co.copy()
        v.co = P + A0*(q.x*size*0.22) + B0*(q.y*size*0.27) + T*(q.z*size*0.24)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name + ' %d' % k, c, rough=0.3, coat=0.6) for k, c in enumerate(colors)], root, coll)


def ga_cherry(fb, sb, C, R=0.05, up=Vector((0, 0, 1)), lean=Vector((0.3, 0.2, 0.0)), stem=0.10):
    """A cherry at C into the mesh fb, and its stem, rising from the dimple at its top and leaning
    as it goes, into sb."""
    up = Vector(up).normalized()
    M4 = c_frame_m4(Vector(C), up)
    prof = [(-R*0.96, 0.0), (-R*0.90, R*0.40), (-R*0.62, R*0.80), (-R*0.10, R), (R*0.40, R*0.92), (R*0.72, R*0.62), (R*0.86, R*0.30),
            (R*0.80, 0.0)]
    c_lathe(fb, prof, 20, M4)
    P0 = Vector(C) + up*(R*0.80)
    pts = [P0 + up*(stem*q) + Vector(lean)*(stem*q*q) for q in (0.0, 0.25, 0.5, 0.75, 1.0)]
    f2_sweep(sb, pts, [R*0.085]*4 + [R*0.13], ring=6, closed=False, caps=True)


def acc_bomber(ctx, color='#F7EBD0', rib='#D8232F', line=None, zip_c='#C9D2DC', hem_z=0.78, top_z=1.40, pad=0.125, open_bot=0.30,
               open_top=0.40, sleeve_r=0.150, pocket=None, name='Jacket', blouse=0.022, rough=0.62, panel=None, stripes=None):
    """A short bomber jacket worn open: a body that blouses out over a ribbed hem, a ribbed collar
    and cuffs, a zip down each front edge and, with pocket, a slanted welt on each front. `line`
    draws two thin stripes along the ribbing. Use it with coat=dict(hem_z, top_z, open_bot,
    open_top) in the recipe, so that the wool shows in the opening. panel=(z from, z to, half
    angle, colour) lays a panel of another colour across the chest; stripes=(middle, sides) runs
    a three-band stripe down the outside of each sleeve. Both are faces of the jacket's own."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    oh = c_coat_open(hem_z, top_z, open_bot, open_top)
    mc = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=rough, sheen=0.5), scale=170.0, strength=0.10, dist=0.001)
    mr = f2_mat(pfx + ' ' + name + ' rib', rib, rough=0.75, sheen=0.7)

    def ridge(z, ph):
        t = (z - hem_z)/(top_z - hem_z)
        return blouse*math.sin(math.pi*t/0.55)**0.7 if 0.0 < t < 0.55 else 0.0
    mats = [mc]; mat_fn = None
    if panel:
        mats.append(f2_mat(pfx + ' ' + name + ' panel', panel[3], rough=rough, sheen=0.5))
        mat_fn = lambda i, j, z, ph: 1 if (panel[0] < z < panel[1] and abs(ga_wrap(ph)) < panel[2]) else 0
    o, radii, spt = ga_shell(ctx, name, mats, hem_z, top_z, pad=pad, flare=0.0, rows=28, cols=108, open_fn=oh, ridge=ridge, mat_fn=mat_fn)
    if stripes:
        ends = ga_track_sleeves(ctx, name + ' sleeves', [mc, mr] + [f2_mat(pfx + ' ' + name + ' stripe %d' % k, c, rough=rough, sheen=0.5)
                                                                  for k, c in enumerate(stripes)], r=sleeve_r, taper=0.06, cut=1, cuff=(0.042, 1))
    else:
        ends = ga_sleeves(ctx, name + ' sleeves', [mc, mr], r=sleeve_r, taper=0.06, cut=1, ring=24, cuff=(0.042, 1))
    rb = bmesh.new(); lb = bmesh.new(); zb = bmesh.new()
    a0 = oh(hem_z); a1 = oh(top_z)
    hem = [spt(hem_z + 0.018, a0 + (TAU - 2*a0)*k/72, 0.012, lift) for k in range(73)]
    f2_sweep(rb, hem, [0.040]*73, ring=10, closed=False, caps=True)
    neck = [spt(top_z + 0.012, a1 + (TAU - 2*a1)*k/60, 0.018, lift) for k in range(61)]
    f2_sweep(rb, neck, [0.046]*61, ring=10, closed=False, caps=True)
    if line:
        for dz in (-0.013, 0.013):
            f2_sweep(lb, [spt(hem_z + 0.018 + dz, a0 + (TAU - 2*a0)*k/72, 0.012 + 0.034, lift) for k in range(73)], [0.0085]*73, ring=6,
                     closed=False, caps=True)
            f2_sweep(lb, [spt(top_z + 0.012 + dz, a1 + (TAU - 2*a1)*k/60, 0.018 + 0.040, lift) for k in range(61)], [0.0085]*61, ring=6,
                     closed=False, caps=True)
        for side in ('L', 'R'):
            end, dv, rr = ends[side]
            e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
            for dz in (-0.012, 0.012):
                f2_sweep(lb, [end - dv*(0.02 + dz) + (e1*math.cos(TAU*k/24) + e2*math.sin(TAU*k/24))*(rr*0.95 + 0.036) for k in range(24)],
                         [0.0085]*24, ring=6, closed=True, caps=False)
    # the zip: its teeth down each front edge, and the pull on the pilot's left
    for s in (1, -1):
        edge = [spt(z, s*oh(z), 0.016 + ridge(z, 0.0), lift) for z in [hem_z + 0.055 + (top_z - hem_z - 0.07)*k/22 for k in range(23)]]
        f2_sweep(zb, edge, [0.011]*23, ring=6, closed=False, caps=True)
    zc = hem_z + 0.10
    P = spt(zc, oh(zc), 0.030 + ridge(zc, 0.0), lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
    c_prism(zb, c_poly('rrect', w=0.020, h=0.040, r=0.009), 0.012, P - V*0.02, U, V, Wn, bevel=0.003)
    parts = [(rb, ' rib', mr), (zb, ' zip', c_glossy(pfx + ' ' + name + ' zip', zip_c, rough=0.2, metal=0.9, coat=0.3))]
    if line:
        parts.append((lb, ' lines', f2_mat(pfx + ' ' + name + ' line', line, rough=0.7, sheen=0.6)))
    if pocket:
        pb = bmesh.new()
        for s in (1, -1):
            zp = hem_z + 0.21; ph = s*(oh(zp) + 0.40)
            P = spt(zp, ph, ridge(zp, ph) + 0.014, lift)
            Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
            a = -s*0.45
            U2 = U*math.cos(a) + V*math.sin(a); V2 = Wn.cross(U2)
            c_prism(pb, c_poly('rrect', w=0.085, h=0.021, r=0.015), 0.016, P, U2, V2, Wn, bevel=0.004)
        parts.append((pb, ' pockets', f2_mat(pfx + ' ' + name + ' pocket', pocket, rough=0.7, sheen=0.6)))
    for b_, tag, m in parts:
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)
    ctx['jacket'] = (spt, oh, ridge)
    return spt, oh


def ga_track_sleeves(ctx, name, mats, r=0.15, taper=0.06, cut=1, ring=28, cuff=None, stripe=(2, 3)):
    """ga_sleeves with a three-band stripe down the outside of each arm: the row of faces along
    the top takes the material stripe[0], the row each side of it stripe[1]."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    bm = bmesh.new(); ends = {}
    for side, s in (('L', 1), ('R', -1)):
        path = ctx['body'].get('arm_paths', {}).get(side)
        if not path:
            continue
        p2 = path[:-cut] if cut else path
        n = len(p2); ref = Vector((-0.15, s*0.75, 0.65)).normalized()
        rows = []
        for i, p in enumerate(p2):
            Tg = (p2[min(n - 1, i + 1)] - p2[max(0, i - 1)]).normalized()
            S = (ref - Tg*ref.dot(Tg)).normalized(); B = Tg.cross(S)
            rr = r*(1.0 - taper*i/max(1, n - 1))
            rows.append([bm.verts.new(p + (S*math.cos(TAU*(k - 0.5)/ring) + B*math.sin(TAU*(k - 0.5)/ring))*rr) for k in range(ring)])
        for i in range(n - 1):
            for k in range(ring):
                f = bm.faces.new((rows[i][k], rows[i][(k + 1) % ring], rows[i + 1][(k + 1) % ring], rows[i + 1][k]))
                f.material_index = stripe[0] if k == 0 else stripe[1] if k in (1, ring - 1) else 0
        bm.faces.new(list(reversed(rows[0]))); bm.faces.new(rows[-1])
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized(); rr = r*(1.0 - taper)
        ends[side] = (end, dv, rr)
        if cuff:
            e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
            pts = [end - dv*0.02 + (e1*math.cos(TAU*k/24) + e2*math.sin(TAU*k/24))*rr*0.95 for k in range(24)]
            for f in f2_sweep(bm, pts, [cuff[0]]*24, ring=10, closed=True, caps=False):
                f.material_index = cuff[1]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    return ends


# ---- Taffy

GA_TAFFY = ['#FF9CC6', '#FFAED2', '#FF8ABA', '#FFC0DC']


def ga_swirl(bm, M4, R=0.15, r=0.030, gap=0.86, mi=(0, 1), ring=8, seg=24, fat=1.5):
    """A swirl sweet lying in the xy plane of M4: two ropes of candy wound side by side from its
    middle out to the radius R, each rope `fat` times as deep as it is wide."""
    rho0 = r*gap; pitch = 4.0*r*gap
    th1 = TAU*(R - r - rho0)/pitch
    Mf = M4 @ Matrix.Diagonal((1.0, 1.0, fat, 1.0))
    for j in (0, 1):
        pts = []; rad = []
        for i in range(seg + 1):
            t = i/float(seg); th = th1*t
            rho = rho0 + pitch*th/TAU
            a = th + math.pi*j
            pts.append(Vector((rho*math.cos(a), rho*math.sin(a), 0.0)))
            rad.append(r*min(1.0, 0.62 + 2.4*t)*(1.0 if t < 0.86 else 1.0 - 0.45*((t - 0.86)/0.14)**2))
        n0 = len(bm.verts)
        for f in f2_sweep(bm, pts, rad, ring=ring, closed=False, caps=True):
            f.material_index = mi[j]
        bm.verts.ensure_lookup_table()
        for k in range(n0, len(bm.verts)):
            bm.verts[k].co = Mf @ bm.verts[k].co


def ga_bonbon(bm, C, A, R=0.07, L=1.25, fan=0.085, stripes=6, mi=(0, 1, 2), seg=24):
    """A wrapped sweet at C along the axis A: a plump middle striped round its axis, and a pleated
    fan of wrapper at each end."""
    M4 = c_frame_m4(Vector(C), Vector(A))
    nr = 8

    def body(i, k):
        t = -1.0 + 2.0*i/nr
        return t*R*L, R*max(0.0, 1.0 - t*t)**0.42
    ga_rev(bm, M4, body, nr, seg, mat_of=lambda i, k: mi[(k*stripes//seg) % 2])
    for sg in (1, -1):
        def fn(i, k, sg=sg):
            if i == 5:
                return sg*(R*L*0.86 + fan - 0.014), 0.0
            t = i/4.0
            return (sg*(R*L*0.86 + fan*t),
                    (R*0.20 + R*0.74*t**0.8)*(1.0 + 0.16*t*math.cos(math.pi*k)))
        ga_rev(bm, M4, fn, 5, seg, mat_of=lambda i, k: mi[2])


def ga_mint(bm, C, Wn, R=0.055, T=0.026, wedges=8, mi=(0, 1), seg=24, swirl=1):
    """A peppermint facing Wn: a round sweet whose wedges of two colours turn as they run out to its rim."""
    M4 = c_frame_m4(Vector(C), Vector(Wn), Vector((0, 0, 1)))
    prof = [(T*0.50, 0.0), (T*0.50, R*0.34), (T*0.46, R*0.68), (T*0.30, R*0.92), (0.0, R), (-T*0.40, R*0.90), (-T*0.50, 0.0)]
    per = max(1, seg//wedges)
    ga_rev(bm, M4, lambda i, k: prof[i], len(prof) - 1, seg, mat_of=lambda i, k: mi[((k + swirl*i)//per) % 2] if i < 4 else mi[1])


def acc_sweets(ctx, swirls=(((0.34, -0.26, 0.90), (0.90, -0.10, 0.42), 0.200, 0, 0.17), ((0.02, 0.30, 0.95), (0.84, 0.14, 0.52), 0.185, 2, 0.19)),
               bonbons=(((0.12, -0.58, 0.80), (0.10, -0.93, 0.36), 0.080, 0.17), ((0.06, 0.62, 0.78), (0.10, 0.93, 0.36), 0.080, 0.17)),
               cols=('#FF3F98', '#FFD0E4', '#FFB81A', '#FFE98A'), wrap=('#FF3F98', '#FFFFFF', '#FF8FC0'), fine=(8, 24, 24)):
    """Taffy: the sweets tucked into her curls. Two swirl sweets stand in the wool on top (each: its
    direction on the head, the way it faces, its radius, the first of its two colours, how far it
    stands out), and a wrapped sweet sits over each temple (direction, axis, size, how far out).
    fine is how finely they are built (a swirl's rope round and along, a wrapped sweet round); the
    game model, which keeps them whole, takes fewer."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    sb = bmesh.new()
    for (d, face, R, c0, off) in swirls:
        P, Nn = ga_head_pt(ctx, d, off)
        ga_swirl(sb, c_frame_m4(P, Vector(face).normalized(), Vector((0, 0, 1))), R=R, mi=(c0, c0 + 1), ring=fine[0], seg=fine[1])
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Swirls', sb, [c_glossy(pfx + ' Swirl %d' % k, c, rough=0.16, coat=0.9) for k, c in enumerate(cols)], H, coll)
    bb = bmesh.new()
    for (d, ax, R, off) in bonbons:
        P, Nn = ga_head_pt(ctx, d, off)
        ga_bonbon(bb, P, Vector(ax).normalized(), R=R, seg=fine[2])
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' Bonbons', bb, [c_glossy(pfx + ' Bonbon %d' % k, c, rough=0.18, coat=0.9) for k, c in enumerate(wrap)], H, coll)


def acc_mint_buttons(ctx, bib=(0.96, 1.30, 0.62), pad=0.11, R=0.066, cols=('#FF2F8E', '#FFFFFF'), extra=0.048, name='Peppermints'):
    """Taffy: a peppermint for a button where each strap of her dungarees meets the bib."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii2, spt2 = c_coat_shape(BP, 0.50, 1.40, pad, 0.0, 2.4, 0.80)
    bm = bmesh.new()
    for s in (1, -1):
        P = spt2(bib[1] - 0.04, s*bib[2]*0.78, extra, lift)
        Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
        ga_mint(bm, P, (Wn + Vector((0, 0, 0.25))).normalized(), R=R, swirl=s)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name + ' %d' % k, c, rough=0.16, coat=0.9) for k, c in enumerate(cols)], root, coll)


def acc_taffy(ctx, cols=('#FF3F98', '#FFF4FA', '#FFC81E'), order=(0, 1, 2, 1, 0), w=(0.27, 0.150), thick=0.056, sag=0.50, fwd=0.28,
              lean=1.1, n=28, stub=(0.15, 0.13), name='Taffy'):
    """Taffy: a ribbon of pulled taffy stretched between her hooves. It lies over each hoof, hangs
    in a loop in front of her, fat at the hooves and thin where it has been pulled, turns over
    once in the middle, and a short end droops beyond each hoof. Striped along its length."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hl = ga_hand(ctx, 'L'); hr = ga_hand(ctx, 'R')
    up = Vector((0, 0, 1))
    TL = hl[0] + up*(0.072 + thick*0.5); TR = hr[0] + up*(0.072 + thick*0.5)
    F = (TR - TL).normalized()
    X = (Vector((1, 0, 0)) - F*F.x).normalized()
    span = (TR - TL).length

    def sm(x):
        x = min(1.0, max(0.0, x))
        return x*x*(3.0 - 2.0*x)
    us = [-(4 - k)/4.0*stub[0]/span for k in range(4)] + [k/float(n) for k in range(n + 1)] + [1.0 + (k + 1)/4.0*stub[0]/span for k in range(4)]
    pts = []; wid = []
    for u in us:
        if u < 0.0:
            q = -u*span/stub[0]
            pts.append(TL - F*(-u*span) - up*(stub[1]*q**1.6)); wid.append(w[0]*(1.0 - 0.38*q**2))
        elif u > 1.0:
            q = (u - 1.0)*span/stub[0]
            pts.append(TR + F*((u - 1.0)*span) - up*(stub[1]*q**1.6)); wid.append(w[0]*(1.0 - 0.38*q**2))
        else:
            s = math.sin(math.pi*u)
            pts.append(TL.lerp(TR, u) + X*(fwd*s**1.2) - up*(sag*s)); wid.append(w[1] + (w[0] - w[1])*abs(2.0*u - 1.0)**1.6)

    def side(t):
        u = us[min(len(us) - 1, max(0, int(round(t*(len(us) - 1)))))]
        a = -lean*sm(u/0.18) + math.pi*sm((u - 0.38)/0.24) + lean*sm((u - 0.82)/0.18)
        return Quaternion(F, a) @ X
    bm = bmesh.new()
    ga_stripe_band(bm, pts, wid, thick, side, order)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name + ' %d' % k, c, rough=0.20, coat=0.85) for k, c in enumerate(cols)], root, coll)


ARM_TAFFY_L = [(0.02, 0.40, 1.22), (0.16, 0.66, 1.10), (0.32, 0.80, 1.16)]

CAST['Taffy'] = ga_cast('Taffy', 261, iris='#E0408C', arm_l=ARM_TAFFY_L, arm_r=w_mirror(ARM_TAFFY_L),
                        skin=dict(blush='#FF7FA8', blush_k=0.9),
                        face=dict(m_w=0.24, m_h=0.20, teeth_n=6, tongue='out', tongue_side=0.07, tongue_out_len=0.14, tongue_out_w=0.095,
                                  tongue_out_t=0.024),
                        ear=dict(pos=(0.04, 0.44, -0.20), dir=(0.10, 1.0, -0.42), L=0.56),
                        eyes=dict(R=0.142, glow=0.6, iris_ang=0.98, pupil_ang=0.56, lid=0.06),
                        keep=ga_overalls_keep(),
                        acc=[('acc_ram_horns', dict(base_dir=(-0.08, 0.76, 0.58), r0=0.225, R0=0.105, R1=0.036, ridges=9, color='#FFF6FA',
                                                    dark='#FF2F8E', metal=0.0, rough=0.18)),
                             ('acc_lashes', dict(color='#3A1E2A', R=0.142, n=3, L=0.075)),
                             ('acc_eye_sparkles', dict(color='#FFF0F8', R=0.142, size=0.042)),
                             ('acc_freckles', dict(color='#F2708A', n=5, gz=-0.03, size=0.013)),
                             ('acc_sweets', dict()),
                             ('acc_overalls', dict(cream='#8FE6BA', pink='#6FD6A2', belt='#5CC894', metal='#FFD23F')),
                             ('acc_leg_rolls', dict(color='#F2FBF4', z=0.19)),
                             ('acc_mint_buttons', dict()),
                             ('acc_taffy', dict())])
CAST['Taffy']['wool'] = GA_TAFFY


# ---- Sorbet

GA_LEMON = ['#FFD93A', '#FFE25C', '#FFCF24', '#FFE878']
GA_BERRY = ['#FF8FAE', '#FFA2BC', '#FF7EA2', '#FFB4C8']
GA_PISTA = ['#A8E27A', '#B8EA8E', '#98D868', '#C6F0A0']
SORBET_HAT = (-0.06, -0.30, 1.0)


def ga_sorbet_wool(k, c, rnd):
    """Sorbet's fleece in three scoops: strawberry over the chest and shoulders, pistachio below
    them, and lemon for her tail (a palette by position)."""
    c = Vector(c)
    if c.x < -0.40 and abs(c.y) < 0.22 and 0.78 < c.z < 1.12:
        return GA_LEMON[rnd.randrange(4)]
    edge = 1.05 + 0.045*math.sin(5.0*math.atan2(c.y, c.x) + 0.8)
    return (GA_BERRY if c.z > edge else GA_PISTA)[rnd.randrange(4)]


def acc_cone_hat(ctx, tilt=SORBET_HAT, R=0.215, h=0.54, sink=0.045, cone='#E9A84C', rib='#BF7A30', icing='#FFF9F2', ribs=7, turn=1.9,
                 c_top=0.965, c_edge=0.56, wave=(7, 0.035), off=0.105,
                 drips=((0.35, 0.22), (1.45, 0.30), (2.35, 0.18), (-0.70, 0.26), (-1.75, 0.20), (-2.75, 0.28), (3.05, 0.16)),
                 sprinkle=('#FF5FA2', '#3FC5FF', '#FFE14D', '#7CF2B8', '#B48CFF'), n_spr=14, seed=71):
    """Sorbet: a wafer cone worn upside down for a hat, its round tip up, on a cap of icing that
    runs down over her curls in drips (each: the angle round the hat, how far it runs), with
    sprinkles. The cone's lattice is thin raised strips."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    Ptop, Nn = w_surface(ctx, n)
    Cb = Ptop + n*(off - sink)
    M4 = c_frame_m4(Cb, n, Vector((1, 0, 0)))
    X3 = M4.to_3x3()
    tipr = 0.040; hc = h - tipr*1.1

    def rad(t):
        return R + (tipr - R)*t
    prof = ([(-0.03, R*0.96), (0.0, R)] + [(hc*q, rad(q)) for q in (0.25, 0.5, 0.75, 1.0)]
            + [(hc + tipr*0.55, tipr*0.80), (hc + tipr*0.95, tipr*0.42), (hc + tipr*1.10, 0.0)])
    cb = bmesh.new(); c_lathe(cb, prof, 32, M4)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    f2_obj(pfx + ' Cone', cb, [f2_mat(pfx + ' Cone', cone, rough=0.55, sheen=0.3)], H, coll)
    rb = bmesh.new()
    for sgn in (1, -1):
        for j in range(ribs):
            pts = []; nrm = []
            for q in range(9):
                t = 0.02 + 0.93*q/8.0
                a = TAU*j/ribs + sgn*turn*t + (0.0 if sgn > 0 else math.pi/ribs)
                rr = rad(t) + 0.004
                pts.append(M4 @ Vector((rr*math.cos(a), rr*math.sin(a), hc*t)))
                nrm.append((X3 @ Vector((math.cos(a), math.sin(a), (R - tipr)/hc))).normalized())

            def side(tt, pts=pts, nrm=nrm):
                i = min(len(pts) - 1, max(0, int(round(tt*(len(pts) - 1)))))
                Tg = (pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
                return nrm[i].cross(Tg)
            ga_band(rb, pts, [0.020*(1.0 - 0.45*q/8.0) for q in range(9)], 0.012, side)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    f2_obj(pfx + ' Cone ribs', rb, [f2_mat(pfx + ' Cone rib', rib, rough=0.55, sheen=0.3)], H, coll)
    # the icing: a soft cap from under the cone to a wavy edge, the edge turned under
    nth = 64; nr = 6

    def edge(th):
        return c_edge + wave[1]*math.sin(wave[0]*th + 0.7)
    rings = []
    lip = [ga_head_ring(ctx, n, edge(TAU*k/nth) - 0.045, 0.030, [TAU*k/nth])[0] for k in range(nth)]
    rings.append(lip)
    for i in range(nr, -1, -1):
        q = i/float(nr)
        rings.append([ga_head_ring(ctx, n, c_top + (edge(TAU*k/nth) - c_top)*q, off + 0.012*math.sin(math.pi*q), [TAU*k/nth])[0] for k in range(nth)])
    ib = bmesh.new(); c_grid(ib, rings, Ptop + n*off)
    for (th, ln) in drips:
        ce = edge(th)
        pts = [ga_head_ring(ctx, n, ce + 0.05 - (ln + 0.05)*q/7.0, off + 0.012 + 0.025*math.sin(math.pi*min(1.0, q/5.0)),
                            [th + 0.05*math.sin(q*0.9)])[0] for q in range(8)]
        f2_sweep(ib, pts, [0.040, 0.043, 0.041, 0.038, 0.037, 0.040, 0.046, 0.040], ring=8, closed=False, caps=True)
        bmesh.ops.create_uvsphere(ib, u_segments=10, v_segments=6, radius=0.049, matrix=Matrix.Translation(pts[-1]))
    bmesh.ops.recalc_face_normals(ib, faces=ib.faces[:])
    f2_obj(pfx + ' Icing', ib, [c_glossy(pfx + ' Icing', icing, rough=0.24, coat=0.7)], H, coll)
    rnd = random.Random(seed); sp = bmesh.new()
    for k in range(n_spr):
        th = TAU*(k + rnd.uniform(-0.3, 0.3))/n_spr; q = rnd.uniform(0.42, 0.90)
        P = ga_head_ring(ctx, n, c_top + (edge(th) - c_top)*q, off + 0.012*math.sin(math.pi*q) + 0.010, [th])[0]
        Nq = P.normalized()
        U = Nq.orthogonal().normalized(); V = Nq.cross(U)
        a = rnd.uniform(0.0, math.pi)
        D = U*math.cos(a) + V*math.sin(a)
        for f in f2_sweep(sp, [P - D*0.022, P + D*0.022], [0.011, 0.011], ring=6, closed=False, caps=True):
            f.material_index = k % len(sprinkle)
    bmesh.ops.recalc_face_normals(sp, faces=sp.faces[:])
    f2_obj(pfx + ' Sprinkles', sp, [c_glossy(pfx + ' Sprinkle %d' % k, c, rough=0.3, coat=0.5) for k, c in enumerate(sprinkle)], H, coll)


def acc_cherry_earring(ctx, side='R', R=0.072, at=0.50, drop=0.04, fruit='#D8172A', stem='#4E9A3A', name='Cherry'):
    """Sorbet: a cherry hanging by its stem from one ear."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    E = C['head']['ear']; s = 1 if side == 'L' else -1
    d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
    loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
    ax = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
    p = loc + ax*(E['L']*at) + Vector((0.02, 0.0, -drop))
    fb = bmesh.new(); sb = bmesh.new()
    ga_cherry(fb, sb, p + Vector((0.0, 0.0, -0.085 - R*0.80)), R=R, lean=Vector((0, 0, 0)), stem=0.085)
    for b_ in (fb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, fb, [c_glossy(pfx + ' ' + name, fruit, rough=0.10, coat=1.0)], H, coll)
    f2_obj(pfx + ' ' + name + ' stem', sb, [f2_mat(pfx + ' ' + name + ' stem', stem, rough=0.5)], H, coll)


def acc_sundae(ctx, hand='L', glass='#EAF6FF', layers=('#FF8FAE', '#FFF3DC', '#E8333C', '#FFF3DC', '#FF8FAE'),
               scoops=('#FFD93A', '#FF8FAE', '#A8E27A'), cream='#FFF8EA', sauce='#E0283C', wafer='#E9A84C', roll=('#F2D9A8', '#8A5A2E'),
               tilt=(0.10, 0.06, 1.0), size=1.0, name='Sundae'):
    """Sorbet: a sundae standing on one hoof. A tall footed glass, its bowl banded with what is in
    it; three scoops (lemon, strawberry, pistachio); a swirl of cream with red sauce running down
    from under it and a cherry on top; a wafer and two wafer rolls stuck in behind."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    up = Vector(tilt).normalized()
    F0 = hc + Vector((0, 0, 0.075))
    M4 = c_frame_m4(F0, up, Vector((1, 0, 0)))
    X3 = M4.to_3x3()

    def grow(b_):
        if size != 1.0:
            bmesh.ops.scale(b_, vec=(size, size, size), space=Matrix.Translation(-F0), verts=b_.verts[:])
        return b_
    prof = [(0.0, 0.0), (0.0, 0.088), (0.012, 0.092), (0.022, 0.070), (0.034, 0.026), (0.115, 0.022), (0.135, 0.040),
            (0.175, 0.082), (0.225, 0.106), (0.275, 0.120), (0.325, 0.128), (0.360, 0.138), (0.368, 0.130), (0.350, 0.0)]
    gb = bmesh.new()
    ga_rev(gb, M4, lambda i, k: prof[i], len(prof) - 1, 28, mat_of=lambda i, k: 0 if i < 6 or i > 10 else i - 5)
    bmesh.ops.recalc_face_normals(gb, faces=gb.faces[:])
    f2_obj(pfx + ' ' + name, grow(gb), [c_glossy(pfx + ' ' + name + ' glass', glass, rough=0.08, coat=1.0)]
           + [c_glossy(pfx + ' ' + name + ' layer %d' % k, c, rough=0.14, coat=1.0) for k, c in enumerate(layers)], root, coll)
    top = 0.36
    sp = [(M4 @ Vector((0.062*math.cos(a), 0.062*math.sin(a), top + 0.030)), rr, 3) for a, rr in ((2.5, 0.088), (0.2, 0.092), (-1.9, 0.086))]
    f2_obj(pfx + ' ' + name + ' scoops', grow(c_wool_bm(sp, lambda k, c, rnd: scoops[k % len(scoops)], 7, lump=0.10, freq=2.2)),
           [ga_vcol_mat(pfx + ' ' + name + ' scoop', rough=0.42, sheen=0.2, coat=0.25)], root, coll)
    cb = bmesh.new(); pts = []; rad = []
    for q in range(31):
        t = q/30.0; a = TAU*2.6*t
        rr = 0.070*(1.0 - t)**0.9 + 0.004
        pts.append(M4 @ Vector((rr*math.cos(a), rr*math.sin(a), top + 0.085 + 0.165*t)))
        rad.append(0.040*(1.0 - 0.72*t))
    f2_sweep(cb, pts, rad, ring=8, closed=False, caps=True)
    sb = bmesh.new()
    for a in (2.2, 2.85, -0.1, 0.55, -1.6, -2.2):
        keys = [M4 @ Vector((r_*math.cos(a + 0.06*j), r_*math.sin(a + 0.06*j), z_)) for j, (r_, z_) in
                enumerate(((0.030, top + 0.128), (0.072, top + 0.124), (0.108, top + 0.112), (0.136, top + 0.086), (0.150, top + 0.050)))]
        path = catmull_open(keys, 3)
        m = len(path)
        f2_sweep(sb, path, [0.017*(1.0 - 0.25*i/(m - 1.0)) for i in range(m)], ring=6, closed=False, caps=True)
        bmesh.ops.create_uvsphere(sb, u_segments=8, v_segments=5, radius=0.019, matrix=Matrix.Translation(path[-1]))
    wb = bmesh.new()
    Wc = M4 @ Vector((-0.085, 0.045, top + 0.150))
    Wn = (X3 @ Vector((1.0, -0.25, 0.35))).normalized()
    U, V = c_basis(Wn, X3 @ Vector((0.25, 0.0, 1.0)))
    ga_prism_m(wb, c_poly('rrect', w=0.075, h=0.075, r=0.012), 0.018, Wc, U, V, Wn, mi=0, bevel=0.004)
    # the lines one way stand a little over the lines the other way: at one height their tops shared a plane where they cross
    for q in (-0.036, 0.0, 0.036):
        for (A, B, hw, th) in ((U, V, 0.0110, 0.0060), (V, U, 0.0112, 0.0076)):
            n0 = len(wb.faces)
            ga_band(wb, [Wc + A*q - B*0.066 + Wn*hw, Wc + A*q + B*0.066 + Wn*hw], [0.008]*2, th, A)
            wb.faces.ensure_lookup_table()
            for k in range(n0, len(wb.faces)):
                wb.faces[k].material_index = 2
    for (a, dx) in ((-2.25, 0.50), (-2.80, 0.36)):
        base = M4 @ Vector((0.070*math.cos(a), 0.070*math.sin(a), top + 0.060))
        D = (X3 @ Vector((math.cos(a)*dx, math.sin(a)*dx, 1.0))).normalized()
        fs = f2_sweep(wb, [base + D*(0.25*j/10.0) for j in range(11)], [0.021]*11, ring=8, closed=False, caps=True)
        for i in range(10):
            for k in range(8):
                fs[i*8 + k].material_index = 2 if (k - i) % 4 == 0 else 1
        for f in fs[80:]:
            f.material_index = 1
    fb = bmesh.new(); tb = bmesh.new()
    ga_cherry(fb, tb, M4 @ Vector((0.0, 0.0, top + 0.270)), R=0.042, up=up, lean=X3 @ Vector((0.25, 0.30, 0.0)), stem=0.09)
    mw = f2_mat(pfx + ' ' + name + ' wafer', wafer, rough=0.6, sheen=0.3)
    for b_, tag, mats in ((cb, ' cream', [f2_mat(pfx + ' ' + name + ' cream', cream, rough=0.45, sheen=0.3, coat=0.2)]),
                          (sb, ' sauce', [c_glossy(pfx + ' ' + name + ' sauce', sauce, rough=0.12, coat=1.0)]),
                          (wb, ' wafers', [mw, f2_mat(pfx + ' ' + name + ' roll', roll[0], rough=0.6, sheen=0.3),
                                           f2_mat(pfx + ' ' + name + ' roll line', roll[1], rough=0.6, sheen=0.3)]),
                          (fb, ' cherry', [c_glossy(pfx + ' Cherry', '#D8172A', rough=0.10, coat=1.0)]),
                          (tb, ' cherry stem', [f2_mat(pfx + ' Cherry stem', '#4E9A3A', rough=0.5)])):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, grow(b_), mats, root, coll)


ARM_SUNDAE_L = [(0.02, 0.40, 1.24), (0.26, 0.62, 1.14), (0.46, 0.66, 1.34)]
ARM_SWING_R = [(0.02, -0.40, 1.22), (0.10, -0.70, 1.06), (0.26, -0.82, 0.94)]

CAST['Sorbet'] = ga_cast('Sorbet', 262, arm_l=ARM_SUNDAE_L, arm_r=ARM_SWING_R, crown=False, backwool=False,
                         skin=dict(blush='#F2707E', blush_k=0.0),
                         face=dict(m_dir=(1.0, 0.0, -0.52), m_w=0.27, m_h=0.26, teeth_n=6, tongue='in'),
                         eyes=dict(closed=('L', 'R')),
                         acc=[('ga_head_curls', dict(name='Hair', n=320, r=(0.065, 0.092), seed=262, pal=GA_LEMON,
                                                     keep=ga_hat_band(SORBET_HAT, -0.30, 0.57, front=0.30, fringe=0.24))),
                              ('acc_cone_hat', dict()),
                              ('acc_cheek_marks', dict(color='#F2484E', n=3, gy=0.285, gz=-0.045, gap=0.034)),
                              ('acc_cherry_earring', dict(side='R')),
                              ('acc_stripe_bow', dict(colors=('#E8333C', '#FFD23F'), z=1.20, size=0.175, fwd=0.085)),
                              ('acc_wool_tint', dict(parts=('Arm L', 'Arm R'), pal=GA_BERRY, seed=262)),
                              ('acc_puff_tail', dict(pal=GA_LEMON, R=0.19, seed=268)),
                              ('acc_sundae', dict(hand='L', size=1.32))])
CAST['Sorbet']['wool'] = ga_sorbet_wool


# ---- Mac

GA_GINGER = ['#E8862A', '#F09A3E', '#DC7A1E', '#F4AC52']


def ga_macaron(sb, cb, M4, R=0.60, hs=0.15, hc=0.07, seed=3, seg=64):
    """A macaron lying in the xy plane of M4, its underside at z = 0: two shells with their ruffled
    feet into sb, and the cream between them into cb."""
    prof = [(1.00, 0.0), (0.985, 0.45), (0.91, 0.78), (0.72, 0.95), (0.44, 1.0), (0.20, 0.985), (0.0, 0.93)]
    for (z0, sg) in ((hs, -1.0), (hs + hc, 1.0)):
        def fn(i, k, z0=z0, sg=sg):
            hq, rq = prof[i]
            return z0 + sg*hs*hq, R*rq
        ga_rev(sb, M4, fn, len(prof) - 1, seg)
        ring = [M4 @ Vector((R*0.955*math.cos(TAU*k/seg), R*0.955*math.sin(TAU*k/seg), z0 + sg*hs*0.10)) for k in range(seg)]
        f2_sweep(sb, ring, [hs*0.20*(1.0 + 0.22*math.sin(11*TAU*k/seg + seed) + 0.14*math.sin(27*TAU*k/seg + 1.7*seed)) for k in range(seg)],
                 ring=8, closed=True, caps=False)
    c_lathe(cb, [(hs - 0.012, 0.0), (hs - 0.012, R*0.86), (hs + hc*0.5, R*0.915), (hs + hc + 0.012, R*0.86), (hs + hc + 0.012, 0.0)], seg, M4)


def acc_macaron(ctx, R=0.62, hs=0.15, hc=0.07, color='#E8324A', cream='#FFF1D6', at=(0.03, 0.0), name='Macaron'):
    """Mac: the giant raspberry macaron he rides, under his hooves. For stills only; give the
    recipe body=dict(lift=...) of its height."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    sb = bmesh.new(); cb = bmesh.new()
    ga_macaron(sb, cb, Matrix.Translation((at[0], at[1], 0.0)), R=R, hs=hs, hc=hc, seed=3)
    for b_ in (sb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name + ' shells', sb, [c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.34, sheen=0.3, coat=0.35), scale=260.0,
                                                           strength=0.05, dist=0.0008)], root, coll)
    f2_obj(pfx + ' ' + name + ' cream', cb, [f2_mat(pfx + ' ' + name + ' cream', cream, rough=0.5, sheen=0.3)], root, coll)


def acc_macarons(ctx, at=((0.34, -0.95, 1.04, 0.135, 0, (0.3, -0.5, 0.8)), (0.50, -0.80, 0.70, 0.150, 1, (0.5, 0.3, 0.8))),
                 cols=(('#9A6AE8', '#FFF1D6'), ('#3FC8D8', '#FFF1D6')),
                 crumbs=((0.55, 0.62, 0.10, 0.045), (0.72, 0.30, 0.34, 0.034), (0.60, -0.66, 0.12, 0.040), (0.86, -0.20, 0.06, 0.030),
                         (0.30, 0.80, 0.30, 0.030), (0.78, 0.48, 0.56, 0.026), (0.40, -0.84, 0.44, 0.028)), crumb='#E8324A'):
    """Mac: two small macarons tumbling beside him (each: where, its radius, its colours, its
    axis) and crumbs flying from the big one. For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    sbs = [bmesh.new() for _ in cols]; cbs = [bmesh.new() for _ in cols]
    for (x, y, z, R, ci, ax) in at:
        M4 = c_frame_m4(Vector((x, y, z + BP['lift'])), Vector(ax))
        ga_macaron(sbs[ci], cbs[ci], M4 @ Matrix.Translation((0, 0, -R*0.31)), R=R, hs=R*0.25, hc=R*0.12, seed=5 + ci, seg=32)
    for k, (cs, cc) in enumerate(cols):
        for b_, tag, c in ((sbs[k], ' shells %d' % k, cs), (cbs[k], ' cream %d' % k, cc)):
            bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
            f2_obj(pfx + ' Macarons' + tag, b_, [f2_mat(pfx + ' Macarons' + tag, c, rough=0.36, sheen=0.3, coat=0.3)], root, coll)
    f2_obj(pfx + ' Crumbs', c_wool_bm([(Vector((x, y, z)), r, 1) for x, y, z, r in crumbs], [crumb, w_mix(crumb, '#FFFFFF', 0.12)], 9, lump=0.30,
                                      freq=2.6), [ga_vcol_mat(pfx + ' Crumb', rough=0.5, sheen=0.3)], root, coll)


ARM_POINT_L = [(0.02, 0.40, 1.24), (0.16, 0.72, 1.24), (0.34, 1.00, 1.32)]
MAC_CAP = (-0.10, -0.06, 1.0)

CAST['Mac'] = ga_cast('Mac', 263, iris='#5A3216', arm_l=ARM_POINT_L, arm_r=w_mirror(ARM_HIP_L), crown=False, backwool=False,
                      body=dict(lift=0.36),
                      skin=dict(blush='#F2586A', blush_k=0.0),
                      face=dict(m_dir=(1.0, 0.0, -0.50), m_w=0.26, m_h=0.22, teeth_n=6, tongue='in', m_tilt=0.03),
                      eyes=dict(lid=0.16, lid_tilt=0.34),
                      coat=dict(hem_z=0.78, top_z=1.40, open_bot=0.30, open_top=0.40, margin=0.10),
                      acc=[('ga_under_hat', dict(tilt=MAC_CAP, c_hi=0.46, c_lo=-0.32, front=0.26, seed=263, pal=GA_GINGER)),
                           ('acc_back_cap', dict(color='#FFD02A', dark='#D9A410', snap='#FFF3C4', tuft=GA_GINGER, tilt=MAC_CAP, c0=0.50,
                                                 off=0.078, puff=0.110, brim=0.36)),
                           ('acc_curl_plume', dict(name='Forelock', r=0.100, seed=265, palette=GA_GINGER, plumes=[
                               ((0.66, 0.08, 0.74), [(0.10, 0.06, 0.10), (0.08, 0.22, 0.22), (-0.04, 0.42, 0.28), (-0.16, 0.58, 0.22),
                                                     (-0.20, 0.66, 0.30)], 1.55)])),
                           ('acc_brows', dict(color='#B85A14', gz=0.300, tilt=0.44, L=0.21, r=0.046, off=0.05)),
                           ('acc_cheek_marks', dict(color='#F2484E', n=2, gy=0.29, gz=-0.05)),
                           ('acc_bomber', dict(pocket='#D8232F')),
                           ('acc_wind_scarf', dict(color='#2F8BE8', tip='#6AB4F6', z=1.37, R=0.47, r=0.085, knot=-1.9, tails=(
                               (((-0.12, -0.36, 0.10), (-0.26, -0.76, 0.30), (-0.20, -1.10, 0.24), (-0.34, -1.42, 0.46)), 0.25, 1.3),
                               (((-0.20, -0.30, -0.06), (-0.40, -0.62, -0.20), (-0.36, -0.94, -0.10), (-0.52, -1.22, -0.28)), 0.23, -1.4)))),
                           ('acc_macaron', dict()), ('acc_macarons', dict())])
CAST['Mac']['wool'] = GA_GINGER


# ---- Truffle

GA_COCOA = ['#7A4A2A', '#8A5632', '#6C4024', '#96623A']
TRUFFLE_HAT = (-0.06, -0.20, 1.0)


def acc_toque(ctx, tilt=TRUFFLE_HAT, c0=0.60, off=0.040, band_h=0.20, R=1.42, h=0.46, lean=(-0.06, -0.26), pleats=11, color='#FFFDF8',
              name='Toque'):
    """Truffle: a chef's toque: a tall straight band round the crown and, gathered into it, a
    pleated top that billows out over the band and flops to one side."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    f = Vector((1, 0, 0)); f = (f - n*f.dot(n)).normalized(); l = n.cross(f).normalized()
    nth = 78
    ths = [TAU*k/nth for k in range(nth)]
    rim = ga_head_ring(ctx, n, c0, off, ths)
    cen = sum(rim, Vector())/nth
    z0 = max((p - cen).dot(n) for p in rim)
    Rb = sum(((p - cen) - n*(p - cen).dot(n)).length for p in rim)/nth

    def ring_at(cc, rr, t=0.0, puff=0.0):
        row = []
        for th in ths:
            pl = 1.0 + puff*(0.085*math.cos(pleats*th)*(1.0 - 0.80*t) + 0.045*math.cos(3*th + 0.8)*math.sin(math.pi*min(1.0, t*1.2)))
            row.append(cc + (f*math.cos(th) + l*math.sin(th))*Rb*rr*pl)
        return row
    rings = [[p - n*0.025 for p in rim]]
    nb = 5
    for i in range(1, nb + 1):
        t = i/float(nb); g = min(1.0, t*2.2)
        circ = ring_at(cen + n*(z0 + band_h*t), 1.03)
        rings.append([rim[k].lerp(circ[k], g) for k in range(nth)])
    top0 = z0 + band_h; Lv = f*lean[0] + l*lean[1]; np_ = 14
    for i in range(1, np_):
        t = i/float(np_)
        if t <= 0.30:
            s = t/0.30
            rr = 1.03 + (R - 1.03)*math.sin(0.5*math.pi*s)**1.1
            zz = h*0.34*s - 0.030*math.sin(math.pi*s)
        else:
            s = (t - 0.30)/0.70
            rr = R*math.cos(0.5*math.pi*s)**0.62
            zz = h*0.34 + h*0.66*math.sin(0.5*math.pi*s)
        rings.append(ring_at(cen + n*(top0 + zz) + Lv*max(0.0, zz/h)**1.4, rr, t, 1.0))
    bm = bmesh.new(); c_grid(bm, rings, cen + n*(top0 + h*0.992) + Lv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mt = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.62, sheen=0.5), scale=190.0, strength=0.08, dist=0.001)
    f2_obj(pfx + ' ' + name, bm, [mt], H, coll)


def ga_dome(bm, P, Wn, R, flat=0.55, seg=12, rows=6):
    """A button: a flattened ball at P, its flat side along Wn."""
    r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rows, radius=R)
    M3 = c_frame_m4(Vector(), Vector(Wn)).to_3x3()
    for v in r['verts']:
        q = v.co.copy(); v.co = P + M3 @ Vector((q.x, q.y, q.z*flat))


def acc_chef_coat(ctx, color='#FFFDF8', button='#5A3018', hem_z=0.74, top_z=1.40, pad=0.12, flare=0.085, sleeve_r=0.150, col_ph=0.20,
                  rows_z=(0.90, 1.03, 1.16), flap=0.46, button_seg=(12, 6), name='Coat'):
    """Truffle: chef's whites: a double-breasted jacket, its front flap closing on the pilot's
    left under two columns of chocolate buttons; a stand collar, deep cuffs turned back with a
    button each, and a hem that flares over the fleece. button_seg is how finely a button is
    built (round, across); the game model takes fewer and keeps the buttons whole."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mw = c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.66, sheen=0.5), scale=200.0, strength=0.08, dist=0.001)
    mb = c_glossy(pfx + ' ' + name + ' button', button, rough=0.16, coat=1.0)
    o, radii, spt = ga_shell(ctx, name, [mw], hem_z, top_z, pad=pad, flare=flare, rows=28, cols=108)
    ends = ga_sleeves(ctx, name + ' sleeves', [mw], r=sleeve_r, taper=0.06, cut=1, ring=24)
    tb = bmesh.new(); bb = bmesh.new(); cb = bmesh.new()
    zs = [hem_z + 0.01 + (top_z - hem_z - 0.02)*k/20.0 for k in range(21)]
    f2_sweep(tb, [spt(z, flap - 0.20*max(0.0, (z - 1.10)/(top_z - 1.10))**2, 0.010, lift) for z in zs], [0.013]*21, ring=8, closed=False,
             caps=True)
    f2_sweep(tb, [spt(hem_z + 0.006, TAU*k/72, 0.006, lift) for k in range(72)], [0.017]*72, ring=8, closed=True, caps=False)
    f2_sweep(tb, [spt(top_z + 0.016, TAU*k/60, 0.012, lift) for k in range(60)], [0.036]*60, ring=10, closed=True, caps=False)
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
        ga_dome(bb, end - dv*0.065 + e1*rr*1.21, e1, 0.026, seg=max(6, button_seg[0] - 2), rows=max(3, button_seg[1] - 1))
    for b_, tag, m in ((tb, ' trim', mw), (cb, ' cuffs', mw), (bb, ' buttons', mb)):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)


def acc_whisk(ctx, hand='L', axis=(0.10, 0.12, 1.0), grip=0.085, handle=0.27, L=0.48, R=0.135, wires=5, wire_r=0.0105, steel='#E6ECF2',
              name='Whisk'):
    """Truffle: a balloon whisk held up in one hoof: a steel handle and wire loops that cross at
    the tip. Its tip, its axis and its frame are kept in ctx['whisk']."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    A = Vector(axis).normalized()
    M4 = c_frame_m4(hc - A*grip, A, Vector((1, 0, 0)))
    X3 = M4.to_3x3()
    hb = bmesh.new()
    c_lathe(hb, [(-0.012, 0.0), (-0.010, 0.020), (0.0, 0.028), (0.02, 0.031), (handle*0.55, 0.027), (handle - 0.035, 0.024),
                 (handle - 0.022, 0.033), (handle - 0.004, 0.033), (handle + 0.010, 0.022), (handle + 0.012, 0.0)], 16, M4)
    wb = bmesh.new()
    for j in range(wires):
        a = math.pi*j/wires
        e = X3 @ Vector((math.cos(a), math.sin(a), 0.0))
        pts = []
        for q in range(21):
            ph = math.pi*q/20.0
            s2 = math.sin(2.0*ph)
            lat = R*math.copysign(abs(s2)**0.8, s2) + 0.014*math.cos(ph)
            pts.append(M4 @ Vector((0.0, 0.0, handle + L*math.sin(ph)**0.9)) + e*lat)
        f2_sweep(wb, pts, [wire_r]*21, ring=4, closed=False, caps=True)
    ms = c_glossy(pfx + ' ' + name, steel, rough=0.20, metal=0.9, coat=0.3)
    for b_, tag in ((hb, ''), (wb, ' wires')):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [ms], root, coll)
    ctx['whisk'] = (M4 @ Vector((0.0, 0.0, handle + L)), A, M4, handle, L)


def acc_choc_bowl(ctx, hand='R', R=0.26, h=0.20, at=(0.10, 0.03, 0.070), tilt=(0.10, -0.06, 1.0), copper='#DE7E3E', choc='#5E3016',
                  drips=((0.5, 0.11), (1.9, 0.07), (-0.9, 0.13), (-2.3, 0.08), (3.0, 0.10)), name='Bowl'):
    """Truffle: a copper mixing bowl of molten chocolate on one hoof: a foot ring, a rolled rim,
    the chocolate swirled to a peak in the middle and running over the rim in drips (each: the
    angle round the bowl, how far it runs)."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    up = Vector(tilt).normalized()
    F0 = hc + Vector(at)
    M4 = c_frame_m4(F0, up, Vector((1, 0, 0)))
    outer = [(0.020, R*0.42), (h*0.14, R*0.56), (h*0.32, R*0.76), (h*0.55, R*0.90), (h*0.78, R*0.975), (h*0.94, R*1.0), (h, R*1.03)]
    prof = ([(0.0, 0.0), (0.0, R*0.40), (0.010, R*0.44)] + outer
            + [(h + 0.012, R*1.04), (h + 0.020, R*1.02), (h + 0.014, R*0.985), (h*0.90, R*0.955), (h*0.80, R*0.93)])
    kb = bmesh.new(); c_lathe(kb, prof, 40, M4)

    def r_out(z):
        for (z0, r0), (z1, r1) in zip(outer[:-1], outer[1:]):
            if z <= z1:
                return r0 + (r1 - r0)*max(0.0, min(1.0, (z - z0)/(z1 - z0)))
        return outer[-1][1]
    zc = h*0.86
    cb = bmesh.new()

    def fn(i, k):
        t = i/10.0
        swirl = 0.011*math.sin(TAU*(2.6*t - 2.0*k/40.0))*min(1.0, 5.0*t)*(1.0 - t)**0.4
        return zc + swirl + 0.065*t**3.0, R*0.95*(1.0 - t)
    ga_rev(cb, M4, fn, 10, 40)
    for (a, ln) in drips:
        keys = [(R*0.93, zc + 0.004), (R*0.985, h + 0.024), (R*1.050, h + 0.026)]
        for q in range(1, 5):
            z = h - ln*q/4.0
            keys.append((r_out(z) + 0.016, z))
        pts = [M4 @ Vector((r*math.cos(a), r*math.sin(a), z)) for r, z in keys]
        path = catmull_open(pts, 3)
        m = len(path)
        f2_sweep(cb, path, [0.021*(1.0 - 0.20*i/(m - 1.0)) for i in range(m)], ring=8, closed=False, caps=True)
        bmesh.ops.create_uvsphere(cb, u_segments=10, v_segments=6, radius=0.026, matrix=Matrix.Translation(path[-1]))
    mk = c_glossy(pfx + ' Copper', copper, rough=0.24, metal=0.9, coat=0.4)
    mc = c_glossy(pfx + ' Chocolate', choc, rough=0.12, coat=1.0)
    for b_, tag, m in ((kb, '', mk), (cb, ' chocolate', mc)):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)
    ctx['choc'] = mc


def acc_choc_ribbon(ctx, arc=((0.00, 0.06, 0.16), (-0.02, 0.08, 0.34), (-0.05, 0.00, 0.50), (-0.08, -0.14, 0.56), (-0.10, -0.24, 0.48)),
                    drops=((0.02, -0.22, 0.20, 0.070), (0.04, -0.36, 0.62, 0.055), (-0.04, 0.04, 0.70, 0.042)),
                    name='Choc ribbon'):
    """Truffle, for the stills: chocolate whipped up on the whisk and flung on in a curl, with
    drops flying (each: its place from the whisk's tip, and its size)."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    tip, A, M4, handle, L = ctx['whisk']
    keys = [M4 @ Vector((0.0, 0.0, handle + L*0.52)), M4 @ Vector((0.0, 0.0, handle + L*0.80)), tip] + [tip + Vector(o) for o in arc]
    path = catmull_open(keys, 6)
    m = len(path)
    rad = []
    for i in range(m):
        t = i/(m - 1.0)
        rad.append(max(0.014, 0.092*(1.0 - t)**0.60*(0.74 + 0.26*math.cos(TAU*1.5*t)) + 0.012))
    bm = bmesh.new()
    f2_sweep(bm, path, rad, ring=12, closed=False, caps=True)
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=rad[-1]*1.25, matrix=Matrix.Translation(path[-1]))
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.105, matrix=Matrix.Translation(M4 @ Vector((0.0, 0.0, handle + L*0.66))))
    db = bmesh.new()
    for (x, y, z, sz) in drops:
        C = tip + Vector((x, y, z))
        ga_drop(db, C, (C - tip + Vector((0, 0, 0.25))).normalized(), Vector((1, 0, 0)), sz)
    for b_, nm in ((bm, name), (db, 'Choc drops')):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + nm, b_, [ctx['choc']], root, coll)


ARM_WHISK_L = [(0.02, 0.40, 1.24), (0.22, 0.70, 1.22), (0.46, 0.80, 1.50)]
ARM_BOWL_R = [(0.02, -0.40, 1.22), (0.26, -0.56, 1.02), (0.58, -0.44, 0.94)]

CAST['Truffle'] = ga_cast('Truffle', 264, iris='#4A2A14', arm_l=ARM_WHISK_L, arm_r=ARM_BOWL_R, crown=False, backwool=False,
                          skin=dict(blush='#F2707E', blush_k=0.9),
                          face=dict(m_dir=(1.0, 0.0, -0.52), m_w=0.24, m_h=0.24, teeth_n=2, teeth_u=0.36, tooth_h=0.070, tongue='in'),
                          ear=dict(pos=(0.04, 0.44, -0.20), dir=(0.10, 1.0, -0.42), L=0.56),
                          eyes=dict(R=0.140, iris_ang=0.76, pupil_ang=0.46),
                          keep=ga_closed_keep(0.74, 1.40),
                          acc=[('ga_head_curls', dict(name='Hair', n=320, r=(0.065, 0.092), seed=264, pal=GA_COCOA,
                                                      keep=ga_hat_band(TRUFFLE_HAT, -0.32, 0.57, front=0.28, fringe=0.36))),
                               ('acc_toque', dict()),
                               ('acc_ram_horns', dict(base_dir=(-0.06, 0.84, 0.36), r0=0.20, R0=0.098, R1=0.034, ridges=8, color='#F6CE6A',
                                                      dark='#7A4420', metal=0.0, rough=0.20)),
                               ('acc_handlebar', dict(color='#4A2816', L=0.30, r=0.058, curl=0.085)),
                               ('acc_chef_coat', dict()),
                               ('acc_scarf', dict(color='#F2308C', z=1.36, R=0.46, r=0.085, knot=0.45)),
                               ('acc_whisk', dict(hand='L')), ('acc_choc_bowl', dict(hand='R', choc='#5E3016')), ('acc_choc_ribbon', dict()),
                               ('lf_rich_wool', dict(sheen=0.22, tint='#FFC896', spec='#FFD2A8', skip=()))])
CAST['Truffle']['wool'] = GA_COCOA


# ---- Boba

GA_CREAM = ['#FFEFD2', '#FFF6E2', '#FBE6C2', '#FFF9EC']


def acc_tapioca(ctx, head=((0.30, -0.36, 0.88), (0.30, 0.42, 0.86), (0.12, -0.74, 0.66), (0.14, 0.78, 0.60), (-0.30, 0.04, 0.95),
                           (-0.56, -0.50, 0.66), (-0.56, 0.52, 0.66), (-0.92, 0.0, 0.38), (-0.30, -0.86, 0.30), (-0.34, 0.84, 0.26)),
                body=((0.86, -0.12, 0.50), (0.84, 0.26, 0.16), (-0.10, 0.92, 0.38), (-0.15, -0.90, 0.42), (-0.86, 0.25, 0.44), (-0.84, -0.30, 0.12)),
                R=0.072, off=0.105, color='#4A2412', name='Pearls'):
    """Boba: tapioca pearls nestled in the fleece: dark glossy balls, half sunk among the curls
    of the head (directions in the head's space) and of the body (directions from the torso's
    middle)."""
    H, root, coll, pfx, BP = ctx['H'], ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    mp = c_glossy(pfx + ' Pearl', color, rough=0.10, coat=1.0)
    hb = bmesh.new()
    for d in head:
        P, Nn = ga_head_pt(ctx, Vector(d).normalized(), off)
        bmesh.ops.create_uvsphere(hb, u_segments=14, v_segments=9, radius=R, matrix=Matrix.Translation(P))
    bb = bmesh.new()
    C0 = Vector(BP['torso_c']) + Vector((0.0, 0.0, BP['lift'])); Rr = Vector(BP['torso_r'])
    for d in body:
        u = Vector(d).normalized()
        rad = 1.0/math.sqrt((u.x/Rr.x)**2 + (u.y/Rr.y)**2 + (u.z/Rr.z)**2)
        bmesh.ops.create_uvsphere(bb, u_segments=14, v_segments=9, radius=R*0.95, matrix=Matrix.Translation(C0 + u*(rad + off + 0.02)))
    for b_, tag, par in ((hb, '', H), (bb, ' body', root)):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [mp], par, coll)


def acc_top_leaf(ctx, d=(0.06, 0.10, 1.0), lean=(0.30, 0.62, 0.72), L=0.36, W=0.19, stem=0.10, color='#6FCB3C', vein='#3F9A24', name='Leaf'):
    """Boba: a fresh tea leaf on the crown, on a short stem: folded a little along its rib and
    bending over at the tip."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, Vector(d).normalized(), 0.06)
    A = Vector(lean).normalized()
    S = A.cross(Vector((1.0, 0.0, 0.25))).normalized(); Nl = S.cross(A).normalized()
    B0 = P + Nn*stem*0.6 + A*stem*0.6
    nu, nv = 12, 4
    rows = []
    for i in range(nu + 1):
        u = i/float(nu)
        w = W*0.5*math.sin(math.pi*u**0.75)**0.85 + 0.004
        c = B0 + A*(L*u) - Nl*(0.16*L*u*u)
        rows.append([c + S*(w*v/float(nv)) + Nl*(0.30*w*abs(v)/float(nv)) for v in range(-nv, nv + 1)])
    lb = bmesh.new(); w_grid(lb, rows)
    sb = bmesh.new()
    path = catmull_open([P - Nn*0.03, P + Nn*stem*0.45, B0, B0 + A*0.02], 4)
    f2_sweep(sb, path, [0.014]*len(path), ring=6, closed=False, caps=True)
    f2_sweep(sb, [rows[i][nv] - Nl*0.004 for i in range(nu + 1)], [0.010*(1.0 - 0.8*i/float(nu)) + 0.002 for i in range(nu + 1)], ring=5,
             closed=False, caps=True)
    for b_ in (lb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    ol = f2_obj(pfx + ' ' + name, lb, [c_glossy(pfx + ' ' + name, color, rough=0.32, coat=0.5)], H, coll); w_solid(ol, 0.012)
    f2_obj(pfx + ' ' + name + ' stem', sb, [f2_mat(pfx + ' ' + name + ' vein', vein, rough=0.5)], H, coll)


def acc_tea_cup(ctx, z0=0.24, z1=0.80, R0=0.40, R1=0.60, level=0.755, tea='#A868E0', cream='#FFF3DC', rim='#F7F3FF', pearl='#4A2412',
                swirls=((0.60, 0.060, 0.4, 0.085), (0.44, 0.045, 2.3, 0.060)),
                drips=((0.9, 0.12), (2.3, 0.08), (-0.7, 0.15), (-2.0, 0.09), (3.0, 0.11)), name='Cup'):
    """Boba: a bubble-tea cup worn round the middle, the legs out through its base: taro tea with
    cream swirled through it (each swirl: its height, its wave, where it starts, its width),
    tapioca pearls lying at the bottom, a rolled rim with cream running over it (each drip: the
    angle round the cup, how far it runs) and the tea's own surface round the fleece."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Lz = Vector((0.0, 0.0, BP['lift'])); M4 = Matrix.Translation(Lz)
    slope = (R1 - R0)/(z1 - z0)

    def rad(z):
        return R0 + slope*(z - z0)
    cb = bmesh.new()
    c_lathe(cb, [(z0, 0.0), (z0, R0*0.90), (z0 + 0.014, rad(z0 + 0.014))] + [(z0 + (z1 - z0)*q/5.0, rad(z0 + (z1 - z0)*q/5.0)) for q in range(1, 6)],
            48, M4)
    rb = bmesh.new()
    add_torus(rb, Matrix.Translation(Lz + Vector((0.0, 0.0, z1))), R1 + 0.004, 0.028, 48, 8)
    tb = bmesh.new()
    surf = ((level, 0.26), (level, 0.44), (level + 0.010, rad(level) - 0.004))
    ga_rev(tb, M4, lambda i, k: surf[i], 2, 48)
    sb = bmesh.new()
    for (zm, amp, ph0, w0) in swirls:
        pts = []; nrm = []
        for k in range(73):
            a = TAU*k/72.0
            z = zm + amp*math.sin(2.0*a + ph0) + 0.35*amp*math.sin(5.0*a + 1.3*ph0)
            rr = rad(z) + 0.003
            pts.append(Lz + Vector((rr*math.cos(a), rr*math.sin(a), z)))
            nrm.append(Vector((math.cos(a), math.sin(a), -slope)).normalized())

        def side(tt, pts=pts, nrm=nrm):
            i = min(len(pts) - 1, max(0, int(round(tt*(len(pts) - 1)))))
            Tg = (pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
            return nrm[i].cross(Tg)
        ga_band(sb, pts, [w0*(1.0 + 0.45*math.sin(3.0*TAU*k/72.0 + ph0)) for k in range(73)], 0.008, side)
    pb = bmesh.new()
    for (z, n, a0) in ((z0 + 0.075, 9, 0.2), (z0 + 0.175, 8, 0.55)):
        for k in range(n):
            a = a0 + TAU*k/n
            ga_dome(pb, Lz + Vector(((rad(z) + 0.004)*math.cos(a), (rad(z) + 0.004)*math.sin(a), z)),
                    Vector((math.cos(a), math.sin(a), -slope)).normalized(), 0.060, flat=0.62, seg=10, rows=6)
    db = bmesh.new()
    for (a, ln) in drips:
        keys = [(R1 - 0.055, level + 0.012), (R1 - 0.010, z1 + 0.030), (R1 + 0.040, z1 + 0.022)]
        for q in range(1, 5):
            z = z1 - ln*q/4.0
            keys.append((rad(z) + 0.018, z))
        path = catmull_open([Lz + Vector((rr*math.cos(a), rr*math.sin(a), z)) for rr, z in keys], 3)
        m = len(path)
        f2_sweep(db, path, [0.026*(1.0 - 0.20*i/(m - 1.0)) for i in range(m)], ring=8, closed=False, caps=True)
        bmesh.ops.create_uvsphere(db, u_segments=10, v_segments=6, radius=0.031, matrix=Matrix.Translation(path[-1]))
    mt = c_glossy(pfx + ' Tea', tea, rough=0.10, coat=1.0)
    mc = c_glossy(pfx + ' Tea cream', cream, rough=0.20, coat=0.8)
    for b_, tag, m in ((cb, '', mt), (rb, ' rim', c_glossy(pfx + ' ' + name + ' rim', rim, rough=0.08, coat=1.0)),
                       (tb, ' tea', c_glossy(pfx + ' Tea top', w_mix(tea, '#FFFFFF', 0.22), rough=0.08, coat=1.0)), (sb, ' swirls', mc),
                       (pb, ' pearls', c_glossy(pfx + ' Pearl', pearl, rough=0.10, coat=1.0)), (db, ' drips', mc)):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)
    ctx['tea'] = mt


def acc_straw(ctx, base=(-0.22, 0.42, 0.55), top=(-0.30, 0.88, 1.70), r=0.052, color='#F2603E', inner='#A8321C', name='Straw'):
    """Boba: a fat bubble-tea straw standing in the cup, leaning out past the shoulder, its open
    end dark inside."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Lz = Vector((0.0, 0.0, BP['lift']))
    P0 = Vector(base) + Lz; P1 = Vector(top) + Lz
    A = (P1 - P0).normalized(); L = (P1 - P0).length
    prof = [(0.0, 0.0), (0.0, r), (L, r), (L + 0.004, r*0.86), (L - 0.035, r*0.80), (L - 0.035, 0.0)]
    bm = bmesh.new()
    ga_rev(bm, c_frame_m4(P0, A), lambda i, k: prof[i], len(prof) - 1, 14, mat_of=lambda i, k: 1 if i >= 3 else 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, color, rough=0.22, coat=0.8), f2_mat(pfx + ' ' + name + ' inside', inner, rough=0.6)],
           root, coll)


def acc_tea_splash(ctx, z1=0.80, R1=0.60, crests=((1.42, 0.20, 0.27, 0.090), (1.92, 0.12, 0.17, 0.066), (-1.48, 0.22, 0.30, 0.094),
                                                   (-2.02, 0.13, 0.18, 0.068), (-0.98, 0.10, 0.14, 0.056), (1.00, 0.09, 0.13, 0.054)),
                   drops=((1.30, 0.96, 1.26, 0.085), (1.62, 1.06, 1.08, 0.060), (-1.36, 1.00, 1.32, 0.090), (-1.72, 1.10, 1.10, 0.062),
                          (-2.25, 0.92, 1.12, 0.052), (2.15, 0.90, 1.06, 0.050)), name='Tea splash'):
    """Boba, for the stills: tea leaping over the rim in crests, fat at the root and round at the
    tip, never looping back down (each: the angle round the cup, how far out, how high, how
    thick), with drops flung beyond them (angle, distance out, height, size)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Lz = Vector((0.0, 0.0, BP['lift']))
    bm = bmesh.new()
    for (a, out, up, r) in crests:
        e = Vector((math.cos(a), math.sin(a), 0.0))
        keys = [e*(R1 - 0.12) + Vector((0, 0, z1 - 0.06)), e*(R1 - 0.05) + Vector((0, 0, z1 + up*0.40)),
                e*(R1 + out*0.45) + Vector((0, 0, z1 + up*0.86)), e*(R1 + out) + Vector((0, 0, z1 + up))]
        path = catmull_open([k + Lz for k in keys], 6)
        m = len(path)
        f2_sweep(bm, path, [r*(1.55 - 0.80*(i/(m - 1.0))**0.8) for i in range(m)], ring=10, closed=False, caps=True)
        bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=r*0.90, matrix=Matrix.Translation(path[-1]))
    for (a, dist, z, sz) in drops:
        ga_drop(bm, Lz + Vector((dist*math.cos(a), dist*math.sin(a), z)), Vector((math.cos(a)*0.9, math.sin(a)*0.9, 1.0)), Vector((1, 0, 0)), sz)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [ctx['tea']], root, coll)


ARM_BOBA_L = [(0.02, 0.40, 1.22), (0.30, 0.52, 1.06), (0.53, 0.26, 0.93)]

CAST['Boba'] = ga_cast('Boba', 265, iris='#5A3216', arm_l=ARM_BOBA_L, arm_r=w_mirror(ARM_BOBA_L),
                       skin=dict(blush='#F2707E', blush_k=0.0),
                       face=dict(m_w=0.22, m_h=0.23, teeth_n=6, tongue='in'),
                       eyes=dict(R=0.150, glow=0.5, iris_ang=0.94, pupil_ang=0.54),
                       keep=ga_closed_keep(0.0, 0.78),
                       acc=[('ga_ear_skin', dict(color='#7A4A2E')),
                            ('acc_lashes', dict(color='#3A1E12', R=0.150, n=3, L=0.070)),
                            ('acc_eye_sparkles', dict(color='#FFFFFF', R=0.150, size=0.042)),
                            ('acc_cheek_marks', dict(color='#F2603E', n=3, gy=0.295, gz=-0.045, gap=0.034)),
                            ('acc_tapioca', dict()), ('acc_top_leaf', dict()),
                            ('ga_wool_cuffs', dict(wrists=False, ankles=True, ankle_z=0.185, ankle_R=0.10, r=0.050)),
                            ('acc_tea_cup', dict(tea='#A868E0')), ('acc_straw', dict()), ('acc_tea_splash', dict())])
CAST['Boba']['wool'] = GA_CREAM


# ---- Pogo

GA_RED = ['#E8242C', '#F03A3E', '#D81A24', '#F4504E']
POGO_BAND = dict(c=(0.0, 0.0, 0.31), tilt=(-0.20, 0.0, 1.0))


def ga_mop_keep(c=(0.0, 0.0, 0.31), tilt=(-0.20, 0.0, 1.0), half=0.112, lo=-0.45, front=0.26, rad=0.46):
    """A keep for ga_head_curls: a mop of curls over the whole crown above a headband, and round
    the sides and the back below it, with none under the band (the slab `half` either side of
    its plane) and none on the face."""
    C = Vector(c); n = Vector(tilt).normalized()

    def keep(d):
        h = (d*rad - C).dot(n)
        if abs(h) < half or d.z < lo:
            return False
        return h > 0.0 or d.x <= front
    return keep


def acc_sweatband(ctx, colors=('#14A89E', '#FFFFFF'), c=(0.0, 0.0, 0.31), tilt=(-0.20, 0.0, 1.0), W=0.150, off=0.046, stripes=5, seg=44,
                  name='Headband'):
    """Pogo: a towelling sweatband round the brow, striped round its length. One light band: its
    stripes are rows of its own faces, and its edges tuck in to the head."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    C = Vector(c); Nax = Vector(tilt).normalized()
    U = (Vector((1, 0, 0)) - Nax*Nax.x).normalized(); V = Nax.cross(U).normalized()
    hs = [-0.58] + [-0.5 + k/float(stripes) for k in range(stripes + 1)] + [0.58]
    offs = [off*0.35] + [off]*(stripes + 1) + [off*0.35]
    offs[1] = offs[-2] = off*0.88
    rings = []
    for hh, of in zip(hs, offs):
        O = C + Nax*(hh*W)
        row = []
        for k in range(seg):
            a = TAU*k/seg
            d = U*math.cos(a) + V*math.sin(a)
            loc, nrm, idx, dist = bvh.ray_cast(O + d*2.0, -d, 4.0)
            row.append(O + d*(((loc - O).length if loc is not None else 0.40) + of))
        rings.append(row)
    bm = bmesh.new(); c_grid(bm, rings, closed=True)
    bm.faces.ensure_lookup_table()
    for i in range(len(rings) - 1):
        ci = min(stripes - 1, max(0, i - 1))
        for k in range(seg):
            bm.faces[i*seg + k].material_index = ci % 2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' ' + name + ' %d' % j, cc, rough=0.75, sheen=0.7) for j, cc in enumerate(colors)], H, coll)


def acc_track_trousers(ctx, color='#FFC81E', stripe=('#14A89E', '#FFFFFF'), cuff='#14A89E', z0=0.25, r_cuff=0.112, r_max=0.168, swell=0.34,
                       spread=0.030, seat=(0.34, 0.44, 0.21), seat_z=0.64, cuff_r=0.036, name='Trousers'):
    """Pogo: tracksuit trousers: easy legs gathered into ribbed cuffs and joined by a round seat,
    with a three-band stripe down the outside of each leg (rows of the legs' own faces)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; hz = BP['hip_z']
    mats = [c_add_bump(f2_mat(pfx + ' ' + name, color, rough=0.66, sheen=0.5), scale=170.0, strength=0.10, dist=0.001),
            f2_mat(pfx + ' ' + name + ' stripe 0', stripe[0], rough=0.66, sheen=0.5),
            f2_mat(pfx + ' ' + name + ' stripe 1', stripe[1], rough=0.66, sheen=0.5)]
    bm = bmesh.new(); n = 16; seg = 28
    for sd in (-1, 1):
        mid = 6 if sd > 0 else 20
        rings = []
        for k in range(n + 1):
            t = k/float(n)
            P, A = ga_leg_pt(BP, sd, z0 + (hz + 0.10 - z0)*t)
            s = min(1.0, t/swell); s = s*s*(3.0 - 2.0*s)
            r = r_cuff + (r_max - r_cuff)*s
            c = P + Vector((0.010*s, sd*spread*s, 0.0))
            rings.append([c + Vector((r*1.06*math.cos(TAU*(j + 0.5)/seg), r*math.sin(TAU*(j + 0.5)/seg), 0.0)) for j in range(seg)])
        n0 = len(bm.faces)
        c_grid(bm, rings, sum(rings[-1], Vector())/seg + Vector((0, 0, 0.02)), closed=True)
        bm.faces.ensure_lookup_table()
        for i in range(n):
            for j in (mid - 1, mid, mid + 1):
                bm.faces[n0 + i*seg + j].material_index = 1 if j == mid else 2
    f2_superell(bm, Vector((0.0, 0.0, seat_z + lift)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), seat, e=(1.0, 1.0, 1.0), seg=32, rings=16)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    wb = bmesh.new()
    for sd in (-1, 1):
        ga_leg_ring(wb, BP, sd, z0 + 0.012, r_cuff + 0.004, cuff_r)
    bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:])
    f2_obj(pfx + ' ' + name + ' cuffs', wb, [f2_mat(pfx + ' ' + name + ' cuff', cuff, rough=0.75, sheen=0.7)], root, coll)


def acc_chest_bolt(ctx, z=1.135, ph=0.40, size=1.0, color='#FFFFFF', name='Bolt'):
    """Pogo: a lightning bolt on the jacket's chest (the jacket must be built first)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    spt, oh, ridge = ctx['jacket']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    P = spt(z, ph, ridge(z, ph) + 0.010, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
    poly = [(0.012, 0.085), (-0.050, -0.008), (-0.006, -0.008), (-0.028, -0.085), (0.050, 0.016), (0.004, 0.016)]
    bm = bmesh.new()
    c_prism(bm, [(u*size, v*size) for u, v in poly], 0.014, P, U, V, Wn)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' ' + name, color, rough=0.5, sheen=0.3)], root, coll)


def acc_pogo_stick(ctx, tip_x=0.10, top=(0.62, 1.10), bar=0.40, red='#E8242C', steel='#D5DCE6', shaft=('#14A89E', '#FFC81E'), name='Stick'):
    """Pogo, for the stills: the pogo stick the pilot bounces on, leaning into the bounce:
    handlebars with red grips in the hooves' hold, a striped shaft, two red foot plates, a steel
    spring round the rod and a rubber tip."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    T0 = Vector((tip_x, 0.0, 0.05)); T1 = Vector((top[0], 0.0, lift + top[1]))
    A = (T1 - T0).normalized(); L = (T1 - T0).length
    M4 = c_frame_m4(T0, A, Vector((0, 1, 0)))
    zp = (lift - 0.035 - T0.z)/A.z
    sb = bmesh.new(); rb = bmesh.new(); tb = bmesh.new()
    c_lathe(sb, [(0.0, 0.0), (0.0, 0.024), (zp, 0.024), (zp, 0.0)], 12, M4)
    turns = 5.5; per = 14; nq = int(turns*per)
    coil = [M4 @ Vector((0.082*math.cos(TAU*q/per), 0.082*math.sin(TAU*q/per), 0.040 + (zp - 0.090)*q/float(nq))) for q in range(nq + 1)]
    f2_sweep(sb, coil, [0.018]*len(coil), ring=6, closed=False, caps=True)
    c_lathe(sb, [(zp - 0.045, 0.0), (zp - 0.045, 0.062), (zp - 0.035, 0.070), (zp + 0.035, 0.070), (zp + 0.045, 0.062), (zp + 0.045, 0.0)], 20, M4)
    c_lathe(sb, [(L - 0.085, 0.0), (L - 0.085, 0.052), (L - 0.075, 0.060), (L + 0.030, 0.060), (L + 0.040, 0.050), (L + 0.040, 0.0)], 20, M4)
    f2_sweep(sb, [T1 + Vector((0.0, -bar, 0.0)), T1 + Vector((0.0, bar, 0.0))], [0.024]*2, ring=12, closed=False, caps=True)
    ns = 8; z_a = zp + 0.045; z_b = L - 0.085
    ga_rev(tb, M4, lambda i, k: (z_a + (z_b - z_a)*i/float(ns), 0.046), ns, 20, mat_of=lambda i, k: i % 2)
    c_lathe(rb, [(-0.050, 0.0), (-0.046, 0.030), (-0.025, 0.052), (0.010, 0.058), (0.035, 0.050), (0.045, 0.030), (0.047, 0.0)], 20, M4)
    Pp = M4 @ Vector((0.0, 0.0, zp))
    for s in (1, -1):
        c_prism(rb, c_poly('rrect', w=0.17, h=0.10, r=0.045), 0.034, Vector((Pp.x - 0.115, s*0.185, lift - 0.036)), Vector((1, 0, 0)),
                Vector((0, 1, 0)), Vector((0, 0, 1)), bevel=0.006)
        f2_sweep(rb, [T1 + Vector((0.0, s*y, 0.0)) for y in (0.13, 0.15, bar - 0.02, bar)], [0.030, 0.046, 0.046, 0.034], ring=14, closed=False,
                 caps=True)
    ms = c_glossy(pfx + ' ' + name + ' steel', steel, rough=0.22, metal=0.9, coat=0.3)
    mr = c_glossy(pfx + ' ' + name + ' red', red, rough=0.30, coat=0.6)
    for b_, tag, mats in ((sb, ' steel', [ms]), (rb, ' red', [mr]),
                          (tb, ' shaft', [c_glossy(pfx + ' ' + name + ' shaft %d' % k, c, rough=0.30, coat=0.6) for k, c in enumerate(shaft)])):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, mats, root, coll)


ARM_POGO_L = [(0.02, 0.40, 1.22), (0.32, 0.54, 1.10), (0.62, 0.31, 1.10)]

CAST['Pogo'] = ga_cast('Pogo', 266, arm_l=ARM_POGO_L, arm_r=w_mirror(ARM_POGO_L), crown=False, backwool=False,
                       body=dict(lift=0.34),
                       skin=dict(BROWN_SKIN, muzzle='#EBCDAA', blush='#FF5A4A', blush_k=0.0),
                       face=dict(m_dir=(1.0, 0.0, -0.52), m_w=0.28, m_h=0.28, teeth_n=2, teeth_u=0.34, tooth_h=0.075, tongue='in'),
                       ear=dict(pos=(-0.08, 0.40, 0.50), dir=(-0.10, 0.80, 0.68), L=0.66, W=0.20),
                       eyes=dict(closed=('L', 'R'), rim='#1E100C'),
                       keep=ga_closed_keep(0.0, 1.40),
                       acc=[('ga_head_curls', dict(name='Mop', n=460, r=(0.090, 0.135), seed=266, pal=GA_RED, keep=ga_mop_keep(**POGO_BAND))),
                            ('acc_curl_plume', dict(name='Tuft', r=0.115, seed=267, palette=GA_RED, plumes=[
                                ((0.16, 0.0, 0.99), [(0.03, 0.0, 0.16), (0.10, 0.02, 0.32)], 1.70),
                                ((-0.14, 0.30, 0.94), [(-0.02, 0.08, 0.14), (0.0, 0.18, 0.26)], 1.45),
                                ((-0.14, -0.30, 0.94), [(-0.02, -0.08, 0.14), (0.0, -0.18, 0.26)], 1.45),
                                ((-0.45, 0.0, 0.90), [(-0.06, 0.0, 0.14), (-0.14, 0.0, 0.24)], 1.50),
                                ((-0.15, 0.80, -0.10), [(-0.04, 0.08, -0.14), (-0.02, 0.10, -0.30)], 1.25),
                                ((-0.15, -0.80, -0.10), [(-0.04, -0.08, -0.14), (-0.02, -0.10, -0.30)], 1.25)])),
                            ('acc_sweatband', dict(**POGO_BAND)),
                            ('acc_muzzle_patch', dict()),
                            ('acc_cheek_marks', dict(color='#FF5A4A', n=2, gy=0.29, gz=-0.05)),
                            ('acc_track_trousers', dict()),
                            ('acc_bomber', dict(color='#FFC81E', rib='#14A89E', line='#FFFFFF', hem_z=0.60, open_bot=0.03, open_top=0.06,
                                                panel=(1.00, 1.27, 1.05, '#14A89E'), stripes=('#14A89E', '#FFFFFF'), blouse=0.016)),
                            ('acc_chest_bolt', dict()),
                            ('acc_pogo_stick', dict()),
                            ('lf_rich_wool', dict(sheen=0.20, tint='#FF7A6A', spec='#FF6A5A', skip=()))])
CAST['Pogo']['wool'] = GA_RED


# ---- Tempo

GA_LILAC = ['#C39AF2', '#D0AEF8', '#B688EA', '#DCC0FA']
GA_HOTPINK = ['#FF5FB4', '#FF78C2', '#F548A4', '#FF90CE']


def acc_squeeze_eyes(ctx, color='#2A1712', gx=0.185, gz=0.150, w=0.150, h=0.085, r=0.021, name='Eyes shut'):
    """Tempo: eyes squeezed shut in delight: each a chevron, its point toward the nose."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for s in (1, -1):
        apex = (s*(gx - w*0.5), gz)
        for end in ((s*(gx + w*0.5), gz + h), (s*(gx + w*0.5), gz - h)):
            pts = [ga_face_pt(ctx, apex[0] + (end[0] - apex[0])*q/7.0, apex[1] + (end[1] - apex[1])*q/7.0, 0.012)[0] for q in range(8)]
            f2_sweep(bm, pts, [r*(1.0 - 0.45*(q/7.0)**1.5) for q in range(8)], ring=8, closed=False, caps=True)
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=r*1.02, matrix=Matrix.Translation(ga_face_pt(ctx, apex[0], apex[1], 0.012)[0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, color, rough=0.3, coat=0.4)], H, coll)


def acc_dj_deck(ctx, at=(0.74, 0.0, 0.90), tilt=0.70, W=0.47, D=0.30, T=0.07, teal='#1FC8BE', vinyl='#1C1A22', label='#FF4FB8',
                pads=('#FF4FB8', '#FFD23F', '#3FD8FF', '#C86AFF'), steel='#D5DCE6', strap='#2A2630', name='Deck'):
    """Tempo: a DJ deck worn on a strap like a tray and tipped up to show its top: a record under
    one hoof, four pads along the front edge and a knob at each end."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Lz = Vector((0.0, 0.0, BP['lift']))
    C = Vector(at) + Lz
    Wn = Vector((math.sin(tilt), 0.0, math.cos(tilt))); U = Vector((0.0, 1.0, 0.0)); V = Wn.cross(U).normalized()
    top = C + Wn*(T*0.5)
    db = bmesh.new()
    c_prism(db, c_poly('rrect', w=W, h=D, r=0.075), T, C, U, V, Wn, bevel=0.014)
    rb = bmesh.new()
    prof = [(0.0, 0.0), (0.0, 0.19), (0.014, 0.19), (0.015, 0.080), (0.018, 0.080), (0.018, 0.012), (0.045, 0.012), (0.047, 0.0)]
    ga_rev(rb, c_frame_m4(top + U*(-0.10) + V*0.07, Wn, U), lambda i, k: prof[i], len(prof) - 1, 36, mat_of=lambda i, k: (0, 0, 0, 1, 1, 2, 2)[i])
    pb = bmesh.new()
    for k, uu in enumerate((-0.225, -0.075, 0.075, 0.225)):
        ga_prism_m(pb, c_poly('rrect', w=0.060, h=0.036, r=0.014), 0.022, top + U*uu + V*(-0.215) + Wn*0.008, U, V, Wn, mi=k, bevel=0.004)
    kb = bmesh.new()
    for uu in (-0.385, 0.385):
        c_lathe(kb, [(0.0, 0.0), (0.0, 0.040), (0.036, 0.036), (0.042, 0.026), (0.043, 0.0)], 16, c_frame_m4(top + U*uu + V*(-0.20), Wn, U))
    sb = bmesh.new()
    for s in (1, -1):
        keys = [top + U*(s*0.40) + V*(D - 0.03) - Wn*0.03, Vector((0.36, s*0.36, 1.30)) + Lz, Vector((0.04, s*0.30, 1.445)) + Lz,
                Vector((-0.30, s*0.20, 1.36)) + Lz, Vector((-0.42, 0.0, 1.30)) + Lz]
        path = catmull_open(keys, 6)
        ga_band(sb, path, [0.055]*len(path), 0.012, Vector((0.25, 1.0, 0.0)))
    for b_, tag, mats in ((db, '', [c_glossy(pfx + ' ' + name, teal, rough=0.28, coat=0.6)]),
                          (rb, ' record', [c_glossy(pfx + ' Vinyl', vinyl, rough=0.16, coat=1.0), c_glossy(pfx + ' Vinyl label', label, rough=0.35, coat=0.4),
                                           c_glossy(pfx + ' ' + name + ' steel', steel, rough=0.22, metal=0.9, coat=0.3)]),
                          (pb, ' pads', [c_glossy(pfx + ' ' + name + ' pad %d' % k, c, rough=0.3, coat=0.6, emit=c, es=0.5) for k, c in enumerate(pads)]),
                          (kb, ' knobs', [c_glossy(pfx + ' ' + name + ' steel', steel, rough=0.22, metal=0.9, coat=0.3)]),
                          (sb, ' strap', [f2_mat(pfx + ' ' + name + ' strap', strap, rough=0.7, sheen=0.4)])):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, mats, root, coll)


ARM_TEMPO_L = [(0.02, 0.40, 1.24), (0.22, 0.76, 1.34), (0.26, 0.70, 1.66)]
ARM_DECK_R = [(0.02, -0.40, 1.22), (0.34, -0.56, 1.10), (0.70, -0.14, 1.07)]

CAST['Tempo'] = ga_cast('Tempo', 267, arm_l=ARM_TEMPO_L, arm_r=ARM_DECK_R, eyes=False,
                        skin=dict(blush='#F2707E', blush_k=0.0),
                        face=dict(m_dir=(1.0, 0.0, -0.50), m_w=0.20, m_h=0.13, teeth_n=6, tongue='out', tongue_side=-0.06, tongue_out_len=0.13,
                                  tongue_out_w=0.090, tongue_out_t=0.024),
                        coat=dict(hem_z=0.78, top_z=1.40, open_bot=0.30, open_top=0.40, margin=0.10),
                        acc=[('acc_squeeze_eyes', dict()),
                             ('acc_brows', dict(color='#8A5AD0', gz=0.320, tilt=0.30, L=0.17, r=0.030)),
                             ('acc_cheek_marks', dict(color='#F2484E', n=2, gy=0.30, gz=-0.03)),
                             ('acc_headset', dict(cup='#FF8A2A', ring='#1FC8BE', band='#FF8A2A', R=0.15, fins=False)),
                             ('acc_curl_plume', dict(name='Hair', r=0.105, seed=271, palette=GA_LILAC, plumes=[
                                 ((0.30, 0.25, 0.92), [(0.08, -0.12, 0.14), (0.12, -0.34, 0.20), (0.10, -0.56, 0.12), (0.06, -0.70, -0.08),
                                                       (0.04, -0.72, -0.30)], 1.70),
                                 ((-0.30, 0.20, 0.92), [(-0.04, -0.14, 0.18), (-0.08, -0.38, 0.24), (-0.12, -0.60, 0.14), (-0.14, -0.74, -0.06)], 1.60),
                                 ((0.10, 0.50, 0.85), [(0.04, 0.04, 0.12), (0.08, 0.0, 0.22)], 1.10)])),
                             ('acc_curl_plume', dict(name='Hair streak', r=0.100, seed=272, palette=GA_HOTPINK, plumes=[
                                 ((0.46, 0.12, 0.84), [(0.10, -0.10, 0.08), (0.16, -0.28, 0.06), (0.14, -0.46, -0.06), (0.10, -0.54, -0.24)], 1.25),
                                 ((0.05, -0.10, 1.0), [(0.02, -0.06, 0.16), (0.06, -0.18, 0.28), (0.04, -0.34, 0.30)], 1.20)])),
                             ('acc_bomber', dict(color='#7A3AD6', rib='#4E2496', line='#FFFFFF', pocket='#E9DDFF')),
                             ('acc_dj_deck', dict()),
                             ('acc_notes', dict(notes=((0.30, 0.78, 2.16, 0.17, 0, True, 0.20), (0.30, -0.98, 1.50, 0.15, 1, True, -0.10))))])
CAST['Tempo']['wool'] = GA_LILAC


# ---- Riff

GA_PUNK = ['#E8107A', '#F02A8C', '#D0086C', '#F84A9C']


def acc_ear_rings(ctx, rings=(('R', (0.52, 0.70)), ('L', (0.66,))), color='#D8DCE4', r=0.046, t=0.012, drop=0.075, name='Ear rings'):
    """Riff: silver rings through the lower edge of the ears: for each ear, how far along it each
    ring hangs."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    E = C['head']['ear']
    bm = bmesh.new()
    for side, at in rings:
        s = 1 if side == 'L' else -1
        d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
        loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
        ax = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
        for a in at:
            p = loc + ax*(E['L']*a) + Vector((0.0, 0.0, -drop))
            add_torus(bm, c_frame_m4(p + Vector((0.0, 0.0, -r*0.7)), Vector((1, 0, 0))), r, t, 24, 8)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Ear ring', color, rough=0.15, metal=1.0, coat=0.4)], H, coll)


def acc_punk_vest(ctx, color='#2E2A34', edge='#4A4654', stud='#D8DCE4', hem_z=0.80, top_z=1.38, pad=0.125, open_bot=0.42, open_top=0.50,
                  name='Vest'):
    """Riff: a black leather waistcoat worn open over the fleece: rolled edges, round studs down
    both fronts and over the shoulders, and a studded pocket flap on each side. Use it with
    coat=dict(...) in the recipe."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    oh = c_coat_open(hem_z, top_z, open_bot, open_top)
    ml = c_add_bump(c_glossy(pfx + ' ' + name, color, rough=0.36, coat=0.5), scale=120.0, strength=0.12, dist=0.0015)
    o, radii, spt = ga_shell(ctx, name, [ml], hem_z, top_z, pad=pad, flare=0.02, rows=24, cols=96, open_fn=oh)
    eb = bmesh.new(); sb = bmesh.new()
    a0 = oh(hem_z); a1 = oh(top_z)

    def out(P, k=0.0):
        return Vector((P.x - C0.x, P.y - C0.y, k*(P.z - lift - C0.z))).normalized()
    for s in (1, -1):
        f2_sweep(eb, [spt(hem_z + (top_z - hem_z)*k/20.0, s*oh(hem_z + (top_z - hem_z)*k/20.0), 0.010, lift) for k in range(21)], [0.017]*21,
                 ring=8, closed=False, caps=True)
        for k in range(5):
            z = hem_z + 0.07 + (top_z - hem_z - 0.16)*k/4.0
            P = spt(z, s*(oh(z) + 0.11), 0.014, lift)
            ga_dome(sb, P, out(P), 0.024, flat=0.75, seg=8, rows=4)
        for k in range(4):
            P = spt(top_z - 0.065, s*(a1 + 0.22 + 0.24*k), 0.014, lift)
            ga_dome(sb, P, out(P, 0.6), 0.024, flat=0.75, seg=8, rows=4)
        zp = hem_z + 0.20
        P = spt(zp, s*(oh(zp) + 0.42), 0.016, lift)
        Wn = out(P); U, V = c_basis(Wn)
        c_prism(eb, c_poly('rrect', w=0.085, h=0.045, r=0.02), 0.018, P, U, V, Wn, bevel=0.004)
        ga_dome(sb, P - V*0.012 + Wn*0.012, Wn, 0.020, flat=0.75, seg=8, rows=4)
    f2_sweep(eb, [spt(hem_z + 0.008, a0 + (TAU - 2*a0)*k/72.0, 0.008, lift) for k in range(73)], [0.017]*73, ring=8, closed=False, caps=True)
    f2_sweep(eb, [spt(top_z + 0.004, a1 + (TAU - 2*a1)*k/60.0, 0.010, lift) for k in range(61)], [0.020]*61, ring=8, closed=False, caps=True)
    for b_, tag, m in ((eb, ' edge', c_glossy(pfx + ' ' + name + ' edge', edge, rough=0.40, coat=0.4)),
                       (sb, ' studs', c_glossy(pfx + ' ' + name + ' stud', stud, rough=0.18, metal=1.0, coat=0.4))):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)


def ga_vee_outline(J=(0.10, 0.0), half=27.0, L=0.62, w0=0.105, w1=0.075, nose=0.21, n=10):
    """The outline of a flying-V guitar's body in its own plane (u along the neck, v across): two
    arms from the neck end, round at their tips. Returns the outline, and each arm's (start,
    direction) for what sits along it."""
    a = math.radians(half)

    def wd(t):
        return w0 + (w1 - w0)*t/L
    tc = 0.2
    for _ in range(12):
        tc = math.cos(a)*wd(tc)/math.sin(a)

    def arm(sg):
        ax, ay = -math.cos(a), sg*math.sin(a)
        px, py = math.sin(a), sg*math.cos(a)
        outer = [(J[0] + ax*t + px*wd(t), J[1] + ay*t + py*wd(t)) for t in [0.06 + (L - 0.06)*q/n for q in range(n + 1)]]
        tip = [(J[0] + ax*L + w1*(px*math.cos(th) + ax*math.sin(th)), J[1] + ay*L + w1*(py*math.cos(th) + ay*math.sin(th)))
               for th in [math.pi*q/8.0 for q in range(1, 8)]]
        inner = [(J[0] + ax*t - px*wd(t), J[1] + ay*t - py*wd(t)) for t in [L - (L - tc)*q/n for q in range(n)]]
        return outer + tip + inner
    up = arm(1); dn = arm(-1)
    crotch = (J[0] - math.cos(a)*tc - math.sin(a)*wd(tc), 0.0)
    poly = [(nose, 0.0), (nose - 0.012, 0.06)] + up + [crotch] + list(reversed(dn)) + [(nose - 0.012, -0.06)]
    return poly, {1: (J, (-math.cos(a), math.sin(a))), -1: (J, (-math.cos(a), -math.sin(a)))}


def acc_vee_guitar(ctx, at=(0.60, -0.14, 0.84), neck=(0.0, 0.88, 0.47), face=(1.0, 0.0, 0.12), s=1.24, color='#A8F020', dark='#1E1C24',
                   steel='#D8DCE4', name='Guitar'):
    """Riff: a lime flying-V guitar slung across the body: the V's two broad arms round at their
    tips, a dark fretboard with frets, two pickups, a bridge, three knobs, the strings, and a
    headstock with six pegs. `s` scales it about `at`, the middle of the body, where the strumming
    hoof lies; the other hoof holds the neck."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    Cg = Vector(at) + Vector((0.0, 0.0, BP['lift']))
    D = Vector(neck).normalized()
    Vv = Vector(face).normalized().cross(D).normalized(); Wn = D.cross(Vv).normalized()

    def at_(u, v, w=0.0):
        return Cg + (D*u + Vv*v + Wn*w)*s

    def sp(poly):
        return [(p[0]*s, p[1]*s) for p in poly]
    poly, arms = ga_vee_outline(J=(0.12, 0.0), half=30.0, L=0.60, w0=0.150, w1=0.108, nose=0.27)
    gb = bmesh.new(); kb = bmesh.new(); sb = bmesh.new(); tb = bmesh.new()
    c_prism(gb, sp(poly), 0.075*s, Cg, D, Vv, Wn, bevel=0.010*s)
    c_prism(gb, sp(c_poly('rrect', w=0.39, h=0.040, r=0.02)), 0.050*s, at_(0.57, 0.0, 0.005), D, Vv, Wn, bevel=0.006*s)
    c_prism(gb, sp([(0.93, 0.044), (1.02, 0.090), (1.17, 0.034), (1.19, 0.0), (1.17, -0.034), (1.02, -0.090), (0.93, -0.044)]), 0.040*s, Cg,
            D, Vv, Wn, bevel=0.008*s)
    c_prism(kb, sp(c_poly('rrect', w=0.385, h=0.033, r=0.012)), 0.016*s, at_(0.575, 0.0, 0.032), D, Vv, Wn, bevel=0.003*s)
    for u in (0.135, 0.005):
        c_prism(kb, sp(c_poly('rrect', w=0.026, h=0.070, r=0.010)), 0.016*s, at_(u, 0.0, 0.0455), D, Vv, Wn, bevel=0.003*s)
    for k in range(7):
        c_prism(sb, sp([(-0.004, -0.033), (0.004, -0.033), (0.004, 0.033), (-0.004, 0.033)]), 0.004*s, at_(0.25 + 0.095*k, 0.0, 0.042), D, Vv, Wn)
    c_prism(sb, sp(c_poly('rrect', w=0.018, h=0.062, r=0.006)), 0.014*s, at_(-0.085, 0.0, 0.0445), D, Vv, Wn, bevel=0.003*s)
    (J, (ax, ay)) = arms[-1]
    for t in (0.22, 0.35, 0.48):
        ga_dome(sb, at_(J[0] + ax*t, J[1] + ay*t, 0.040), Wn, 0.030*s, flat=0.8, seg=10, rows=5)
    for k, (u, v) in enumerate(((1.00, 0.070), (1.06, 0.060), (1.12, 0.046), (1.00, -0.070), (1.06, -0.060), (1.12, -0.046))):
        ga_dome(sb, at_(u, v, 0.022), Wn, 0.018*s, flat=0.9, seg=8, rows=4)
    c_prism(tb, sp([(-0.085, -0.022), (0.95, -0.018), (0.95, 0.018), (-0.085, 0.022)]), 0.003*s, at_(0.0, 0.0, 0.0545), D, Vv, Wn)
    for b_, tag, m in ((gb, '', c_glossy(pfx + ' ' + name, color, rough=0.16, coat=1.0)),
                       (kb, ' dark', c_glossy(pfx + ' ' + name + ' dark', dark, rough=0.40, coat=0.3)),
                       (sb, ' steel', c_glossy(pfx + ' ' + name + ' steel', steel, rough=0.20, metal=0.9, coat=0.3)),
                       (tb, ' strings', f2_mat(pfx + ' ' + name + ' strings', '#E8ECF2', rough=0.35))):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m], root, coll)


ARM_NECK_L = [(0.02, 0.40, 1.24), (0.34, 0.60, 1.10), (0.66, 0.40, 1.13)]
ARM_STRUM_R = [(0.02, -0.40, 1.22), (0.34, -0.56, 0.98), (0.70, -0.14, 0.89)]

CAST['Riff'] = ga_cast('Riff', 268, arm_l=ARM_NECK_L, arm_r=ARM_STRUM_R,
                       skin=dict(BROWN_SKIN),
                       face=dict(m_dir=(1.0, 0.0, -0.56), m_w=0.29, m_h=0.30, teeth_n=6, tongue='in'),
                       ear=dict(pos=(0.04, 0.44, -0.20), dir=(0.10, 1.0, -0.42), L=0.56),
                       eyes=dict(closed=('L', 'R'), rim='#1E100C'),
                       coat=dict(hem_z=0.80, top_z=1.38, open_bot=0.42, open_top=0.50, margin=0.10),
                       acc=[('acc_curl_plume', dict(name='Mohawk', r=0.130, seed=281, palette=GA_PUNK, taper=0.50, plumes=[
                                ((0.62, 0.0, 0.74), [(0.10, 0.0, 0.16), (0.18, 0.0, 0.38)], 1.20),
                                ((0.42, 0.0, 0.90), [(0.06, 0.0, 0.24), (0.11, 0.0, 0.54)], 1.42),
                                ((0.18, 0.0, 0.99), [(0.02, 0.0, 0.28), (0.03, 0.0, 0.66)], 1.58),
                                ((-0.08, 0.0, 1.0), [(-0.02, 0.0, 0.30), (-0.06, 0.0, 0.70)], 1.62),
                                ((-0.34, 0.0, 0.94), [(-0.06, 0.0, 0.28), (-0.17, 0.0, 0.64)], 1.56),
                                ((-0.58, 0.0, 0.81), [(-0.10, 0.0, 0.22), (-0.27, 0.0, 0.52)], 1.42),
                                ((-0.80, 0.0, 0.60), [(-0.12, 0.0, 0.14), (-0.32, 0.0, 0.36)], 1.24),
                                ((-0.94, 0.0, 0.34), [(-0.12, 0.0, 0.05), (-0.30, 0.0, 0.16)], 1.05)])),
                            ('acc_ram_horns', dict(base_dir=(-0.05, 0.72, 0.62), r0=0.165, R0=0.082, R1=0.030, ridges=12, color='#B9BAC6',
                                                   dark='#8C8D9C', metal=0.25, rough=0.38, turns=1.20)),
                            ('acc_ear_rings', dict()),
                            ('acc_brows', dict(color='#3A2218', gz=0.335, tilt=-0.12, L=0.15, r=0.030)),
                            ('acc_cheek_marks', dict(color='#FF5A6E', n=3, gy=0.30, gz=-0.04, gap=0.034)),
                            ('acc_punk_vest', dict(color='#2E2A34', edge='#4A4654')),
                            ('ga_leg_wool', dict()),
                            ('acc_vee_guitar', dict()),
                            ('lf_rich_wool', dict(name='Punk wool', sheen=0.20, tint='#FF7AC0', spec='#FF60B0', only=(' Mohawk',)))])


# ---- Aria

GA_GOLDCREAM = ['#F6DC96', '#FBE8B0', '#F0D07E', '#FDF0C8']
GA_BLONDE = ['#F2B21E', '#F6C234', '#E8A410', '#F9CE4E']


def acc_soul_eyes(ctx, lid='#9862E0', lash='#1E100C', gx=0.185, gz=0.150, R=0.135, name='Soul'):
    """Aria: eyes closed in song. Each is a lilac lid, domed a little like the eye under it, and
    along its lower edge a dark lash line that ends in two lashes at the outer corner."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    lb = bmesh.new(); kb = bmesh.new()
    n = 12; m = 4
    for s in (1, -1):
        rows = []; line = []
        for k in range(n + 1):
            t = -1.0 + 2.0*k/n
            y = s*gx + t*R*0.98
            w = 1.0 - t*t
            z0 = gz - R*0.40*w - 0.004                 # the lash line, bowed down
            z1 = gz + R*0.62*w**0.8 + 0.004            # the top of the lid
            row = []
            for q in range(m + 1):
                v = q/float(m)
                row.append(lb.verts.new(ga_face_pt(ctx, y, z0 + (z1 - z0)*v, 0.010 + 0.020*w*math.sin(math.pi*(0.30 + 0.70*v)))[0]))
            rows.append(row)
            line.append(ga_face_pt(ctx, y, z0, 0.016 + 0.016*w)[0])
        for a, b in zip(rows[:-1], rows[1:]):
            for q in range(m):
                f = lb.faces.new((a[q], b[q], b[q + 1], a[q + 1]))
                f.normal_update()
                if f.normal.x < 0:
                    f.normal_flip()
        f2_sweep(kb, line, [0.019*(0.55 + 0.45*math.sin(math.pi*k/n)) for k in range(n + 1)], ring=6, closed=False, caps=True)
        end = line[-1] if s > 0 else line[0]
        for (dy, dz) in ((0.060, -0.030), (0.062, 0.014)):
            tip = ga_face_pt(ctx, end.y + s*dy, end.z + dz, 0.016)[0]
            seg = [end.lerp(tip, i/4.0) for i in range(5)]
            f2_sweep(kb, seg, [0.013*(1.0 - 0.7*i/4.0) for i in range(5)], ring=6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(kb, faces=kb.faces[:])
    f2_obj(pfx + ' ' + name + ' lids', lb, [f2_mat(pfx + ' ' + name + ' lid', lid, rough=0.42)], H, coll)
    f2_obj(pfx + ' ' + name + ' lashes', kb, [f2_mat(pfx + ' Lash', lash, rough=0.4)], H, coll)


def acc_orchid(ctx, at=(0.40, -0.64, 0.52), face=(0.80, -0.50, 0.33), size=0.25, petal='#7A08B0', sepal='#520A80', lip='#E0328E',
               heart='#FFD23F', turn=0.0, name='Orchid'):
    """Aria: a purple orchid in her hair (at a point in the head's own space, facing `face`):
    three slim sepals, two broad petals over them, a magenta lip pointing down and a gold heart."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P = Vector(at); Nn = Vector(face).normalized()
    U, V = c_basis(Nn)
    pb = bmesh.new(); lb = bmesh.new(); hb = bmesh.new()

    def lobe(bm_, ang, L, h, t, tip=0.0, mi=0, z=0.0):
        A = (U*math.cos(ang) + V*math.sin(ang) + Nn*tip).normalized()
        B = Nn.cross(A).normalized()
        T = A.cross(B).normalized()
        n0 = len(bm_.faces)
        w_lobe(bm_, P + Nn*z, A, B, T, L*size, h*size, t*size, seg=10, rings=5)
        bm_.faces.ensure_lookup_table()
        for f in bm_.faces[n0:]:
            f.material_index = mi
    for ang in (math.pi/2, math.pi/2 + TAU/3, math.pi/2 - TAU/3):
        lobe(pb, ang + turn, 1.0, 0.30, 0.07, tip=0.10, mi=1)
    for ang in (math.radians(160), math.radians(20)):
        lobe(pb, ang + turn, 0.95, 0.54, 0.08, tip=0.24, mi=0, z=0.016)
    lobe(lb, -math.pi/2 + turn, 0.62, 0.42, 0.15, tip=0.55, z=0.028)
    bmesh.ops.create_uvsphere(hb, u_segments=8, v_segments=6, radius=size*0.14, matrix=Matrix.Translation(P + Nn*(0.045 + size*0.10)))
    for b_ in (pb, lb, hb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, pb, [c_glossy(pfx + ' ' + name + ' petal', petal, rough=0.60, coat=0.0, emit=petal, es=0.25),
                                  c_glossy(pfx + ' ' + name + ' sepal', sepal, rough=0.60, coat=0.0, emit=sepal, es=0.25)], H, coll)
    f2_obj(pfx + ' ' + name + ' lip', lb, [c_glossy(pfx + ' ' + name + ' lip', lip, rough=0.50, coat=0.0, emit=lip, es=0.20)], H, coll)
    f2_obj(pfx + ' ' + name + ' heart', hb, [c_glossy(pfx + ' ' + name + ' heart', heart, rough=0.35, coat=0.3)], H, coll)


def acc_pearl_drops(ctx, R=0.060, at=0.62, drop=0.06, link=0.050, pearl='#FFF8F0', glow='#FFE9D6', gold='#F2C640', name='Pearl drops'):
    """Aria: a pearl hanging from each ear on a short gold link."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    E = C['head']['ear']
    pb = bmesh.new(); gb = bmesh.new()
    for s in (1, -1):
        d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
        loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
        ax = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
        p = loc + ax*(E['L']*at) + Vector((0.03, 0.0, -drop))
        bmesh.ops.create_uvsphere(gb, u_segments=10, v_segments=6, radius=0.024, matrix=Matrix.Translation(p))
        f2_sweep(gb, [p, p + Vector((0.0, 0.0, -link))], [0.009, 0.009], ring=6, closed=False, caps=True)
        bmesh.ops.create_uvsphere(pb, u_segments=14, v_segments=10, radius=R, matrix=Matrix.Translation(p + Vector((0.0, 0.0, -link - R*0.9))))
    for b_ in (pb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, pb, [c_glossy(pfx + ' Pearl', pearl, rough=0.16, coat=1.0, emit=glow, es=0.12)], H, coll)
    f2_obj(pfx + ' ' + name + ' links', gb, [c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.25, metal=0.9, coat=0.3)], H, coll)


def ga_sequin_mat(name, hexc, scale=64.0, tilt=0.50, rough=0.22, metal=0.30, coat=0.35):
    """Sequined cloth: a glossy colour whose surface is broken into small discs, each facing a
    little its own way, so that they catch the light one by one. The colour itself is plain, and
    so is the game model's, which is baked from it."""
    m = c_glossy(name, hexc, rough=rough, metal=metal, coat=coat)
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    if b.inputs['Normal'].is_linked:
        return m
    N = nt.nodes.new; L = nt.links.new
    tc = N('ShaderNodeTexCoord'); vo = N('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = scale
    geo = N('ShaderNodeNewGeometry')
    sub = N('ShaderNodeVectorMath'); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = (0.5, 0.5, 0.5)
    mul = N('ShaderNodeVectorMath'); mul.operation = 'SCALE'; mul.inputs['Scale'].default_value = tilt
    add = N('ShaderNodeVectorMath'); add.operation = 'ADD'
    nrm = N('ShaderNodeVectorMath'); nrm.operation = 'NORMALIZE'
    L(tc.outputs['Object'], vo.inputs['Vector']); L(vo.outputs['Color'], sub.inputs[0]); L(sub.outputs['Vector'], mul.inputs[0])
    L(geo.outputs['Normal'], add.inputs[0]); L(mul.outputs['Vector'], add.inputs[1]); L(add.outputs['Vector'], nrm.inputs[0])
    L(nrm.outputs['Vector'], b.inputs['Normal'])
    return m


def acc_sequin_gown(ctx, color='#8A0F7C', edge='#A8209A', top_z=1.26, waist_z=0.90, hem_z=0.13, rise=0.20, rise_ph=0.55, pad=0.115, flare=0.10,
                    bell=0.34, waves=10, name='Gown'):
    """Aria: a long sequined gown, close to the body down to the knee and belling out below it
    into a wide hem of deep folds, which lifts at one side of the front over a stepping hoof."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']

    def hem(ph):
        return hem_z + rise*max(0.0, math.cos(ph - rise_ph))**6

    def folds(z, ph):
        if z >= waist_z:
            return 0.0
        t = (waist_z - z)/(waist_z - hem_z)
        return bell*max(0.0, (t - 0.40)/0.60)**1.7 + (0.010 + 0.062*t**2.2)*math.sin(waves*ph + 0.7 + 2.2*t)
    o, spt, hemrow = ga_gown(ctx, name, [ga_sequin_mat(pfx + ' ' + name, color)], hem, top_z, pad=pad, flare=flare, rows=40, cols=120, ridge=folds)
    tb = bmesh.new()
    f2_sweep(tb, [p + Vector((0.0, 0.0, 0.004)) for p in hemrow], [0.017]*len(hemrow), ring=6, closed=True, caps=False)
    f2_sweep(tb, [spt(top_z + 0.004, TAU*k/72.0, 0.012, lift) for k in range(72)], [0.015]*72, ring=6, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' ' + name + ' edge', tb, [c_glossy(pfx + ' ' + name + ' edge', edge, rough=0.26, metal=0.30, coat=0.5)], root, coll)


def acc_pearl_strands(ctx, color='#FFF8F0', glow='#FFE9D6', strands=((1.36, 1.150, 0.044, 1.6), (1.33, 1.045, 0.040, 1.5)), pad=0.150, ico=0,
                      name='Pearls'):
    """Aria: strands of pearls round the neck, each hanging lower in front (each: its height at
    the sides, its height in front, the pearl's size, how far round to each side it runs).
    ico is for the game model, where slimming would leave pebbles: each pearl is then a ball of
    few faces (an icosphere of that many subdivisions), and the part is kept whole."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    radii, spt = c_coat_shape(BP, 0.60, 1.40, pad, 0.0, 2.4, 0.80)
    bm = bmesh.new()
    for (zs, zf, rp, amax) in strands:
        line = []
        for k in range(97):
            a = -amax + 2.0*amax*k/96.0
            w = 0.5 + 0.5*math.cos(math.pi*a/amax)
            line.append(spt(zs - (zs - zf)*w**1.3, a, 0.0, lift))
        for p in ga_resample(line, rp*2.04):
            if ico:
                bmesh.ops.create_icosphere(bm, subdivisions=ico, radius=rp, matrix=Matrix.Translation(p))
            else:
                bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=rp, matrix=Matrix.Translation(p))
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' Pearl', color, rough=0.16, coat=1.0, emit=glow, es=0.12)], root, coll)


def acc_stand_mic(ctx, hand='L', head_at=(0.80, 0.42, 1.46), face=(0.75, -0.66, 0.0), size=(0.075, 0.106, 0.146), steel='#D9DEE6', dark='#2A2C36',
                  pole_r=0.018, foot_R=0.24, grip=0.11, name='Mic'):
    """Aria: a broadcast microphone of the old kind on its stand, held by the pole: a rounded
    steel head banded with dark slots (bands of faces), a bar down its front and its back, and a
    yoke with a knob at each side. The head, the yoke and the pole down to just below her hoof go
    to the game; the rest of the pole and the ribbed foot are for the stills (part 'Mic stand')."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    Hm = Vector(head_at) + Vector((0.0, 0.0, BP['lift']))
    A = (Hm - hc).normalized()
    Fm = Vector(face); Fm = (Fm - A*Fm.dot(A)).normalized()
    Wm = A.cross(Fm).normalized()
    a, b_, h = size
    M4 = Matrix((Fm, Wm, A)).transposed().to_4x4(); M4.translation = Hm
    nr = 14; seg = 20

    def fn(i, k):
        u = -1.0 + 2.0*i/nr
        s = (1.0 - abs(u)**3.2)**(1.0/3.2) if abs(u) < 1.0 else 0.0
        th = TAU*k/seg
        c, sn = abs(math.cos(th)), abs(math.sin(th))
        return h*u, s*((c/a)**3.0 + (sn/b_)**3.0)**(-1.0/3.0)

    def mat_of(i, k):
        if i < 2 or i >= nr - 2 or abs(math.cos(TAU*(k + 0.5)/seg)) > 0.94:
            return 0
        return 1 if i % 2 == 0 else 0
    ms = c_glossy(pfx + ' ' + name, steel, rough=0.20, metal=0.9, coat=0.3)
    mdk = c_glossy(pfx + ' ' + name + ' slots', dark, rough=0.35, metal=0.5, coat=0.2)
    hb = bmesh.new()
    ga_rev(hb, M4, fn, nr, seg, mat_of)
    yb = bmesh.new()
    keys = [Hm + Wm*(b_ + 0.024), Hm + Wm*(b_ + 0.026) - A*(h*0.55), Hm + Wm*(b_*0.72) - A*(h + 0.034), Hm - A*(h + 0.052),
            Hm - Wm*(b_*0.72) - A*(h + 0.034), Hm - Wm*(b_ + 0.026) - A*(h*0.55), Hm - Wm*(b_ + 0.024)]
    path = catmull_open(keys, 3)
    f2_sweep(yb, path, [0.013]*len(path), ring=6, closed=False, caps=True)
    for sg in (1, -1):
        bmesh.ops.create_uvsphere(yb, u_segments=10, v_segments=6, radius=0.027, matrix=Matrix.Translation(Hm + Wm*(sg*(b_ + 0.028))))
    Pb = Hm - A*(h + 0.052)
    cut = hc - A*grip
    Lp = (Pb - cut).dot(A)
    c_lathe(yb, [(0.006, 0.0), (0.006, 0.022), (-0.030, 0.027), (-0.040, 0.037), (-0.076, 0.037), (-0.086, 0.025), (-0.110, pole_r),
                 (-Lp, pole_r), (-Lp, 0.0)], 10, c_frame_m4(Pb, A))
    sb = bmesh.new()
    F = hc - A*(hc.z/A.z)
    f2_sweep(sb, [F + Vector((0.0, 0.0, 0.080)), cut], [pole_r, pole_r], ring=10, closed=False, caps=True)
    prof = [(0.092, 0.0), (0.092, 0.11), (0.076, 0.20), (0.052, 0.50), (0.028, 0.83), (0.014, 0.98), (0.0, 1.0), (0.0, 0.0)]

    def foot(i, k):
        z, r = prof[i]
        return z, foot_R*r*(1.0 + 0.045*min(1.0, r*1.6)*math.cos(12.0*TAU*k/48.0))
    ga_rev(sb, Matrix.Translation(F), foot, len(prof) - 1, 48)
    for b2 in (hb, yb, sb):
        bmesh.ops.recalc_face_normals(b2, faces=b2.faces[:])
    f2_obj(pfx + ' ' + name + ' head', hb, [ms, mdk], root, coll)
    f2_obj(pfx + ' ' + name, yb, [ms], root, coll)
    f2_obj(pfx + ' ' + name + ' stand', sb, [ms], root, coll)


ARM_MIC_L = [(0.02, 0.40, 1.24), (0.36, 0.64, 1.08), (0.83, 0.52, 0.98)]
ARM_SING_R = [(0.02, -0.40, 1.22), (0.26, -0.70, 1.02), (0.50, -0.90, 1.16)]

CAST['Aria'] = ga_cast('Aria', 269, arm_l=ARM_MIC_L, arm_r=ARM_SING_R, eyes=False, crown_pal=GA_BLONDE,
                       skin=dict(BROWN_SKIN, base='#8A4A2A', muzzle='#9A5834', limb='#8A4A2A', blush='#F2707E', blush_k=0.7),
                       face=dict(m_dir=(1.0, 0.0, -0.50), m_w=0.25, m_h=0.30, teeth_n=6, tongue='in'),
                       ear=dict(pos=(0.0, 0.44, -0.10), dir=(0.04, 1.0, -0.22), L=0.60),
                       keep=ga_closed_keep(0.0, 1.26),
                       acc=[('ga_ear_skin', dict(color='#F6E6CC')),
                            ('acc_soul_eyes', dict()),
                            ('acc_curl_plume', dict(name='Hair', r=0.115, seed=291, palette=GA_BLONDE, taper=0.42, plumes=[
                                ((0.42, 0.26, 0.87), [(0.11, -0.13, 0.12), (0.17, -0.37, 0.09), (0.13, -0.66, -0.05), (0.11, -0.69, -0.29),
                                                      (0.11, -0.63, -0.49), (0.15, -0.55, -0.61)], 1.50),
                                ((0.10, 0.20, 0.97), [(-0.16, 0.10, 0.10), (-0.36, 0.16, 0.02), (-0.50, 0.14, -0.16)], 1.35),
                                ((0.30, -0.05, 0.95), [(0.08, -0.12, 0.16), (0.02, -0.30, 0.20), (-0.10, -0.42, 0.12)], 1.30)])),
                            ('acc_orchid', dict(petal='#7A08B0', sepal='#520A80')),
                            ('acc_pearl_drops', dict()),
                            ('acc_sequin_gown', dict(color='#8A0F7C', edge='#A8209A')),
                            ('acc_pearl_strands', dict()),
                            ('acc_sash', dict(color='#A36AE8', z=0.86, w=0.17, knot=-0.95, knot_r=0.078, bow=0.14, tails=[
                                (((0.06, -0.04, -0.16), (0.10, -0.10, -0.36), (0.12, -0.06, -0.56)), 0.15, 0.6),
                                (((0.05, 0.06, -0.14), (0.08, 0.10, -0.30), (0.09, 0.12, -0.44)), 0.13, -0.5)])),
                            ('ga_wool_cuffs', dict(wrists=True, ankles=True, ankle_z=0.20)),
                            ('acc_stand_mic', dict()),
                            ('acc_notes', dict(cols=('#FFD23F', '#F2B81E'), es=0.5, notes=(
                                (0.25, 0.74, 2.36, 0.17, 0, True, 0.15), (0.45, 0.96, 1.02, 0.14, 0, False, 0.20),
                                (0.40, -0.98, 0.70, 0.15, 0, True, -0.10)))),
                            ('lf_rich_wool', dict(name='Blonde wool', sheen=0.20, tint='#FFD060', spec='#FFC840', only=(' Hair', ' Head wool')))])
CAST['Aria']['wool'] = GA_GOLDCREAM


# ---- Tambor

TAMBOR_HAT = (-0.30, -0.10, 1.0)
GA_RAINBOW = ('#D01020', '#F06A00', '#F2B800', '#18A034', '#1560D8', '#7028D0')


def acc_shako(ctx, tilt=TAMBOR_HAT, c0=0.66, off=0.030, h=0.36, flare=1.10, peak=0.30, teal='#067A78', gold='#F2C640', black='#1E1C24',
              plume=GA_RAINBOW, feathers=((0.10, 1.85, 0.84, 0.112), (0.32, 1.75, 0.72, 0.102), (0.54, 1.60, 0.61, 0.092), (0.76, 1.40, 0.51, 0.082),
                                          (-0.36, 0.55, 0.40, 0.072), (-0.74, 0.32, 0.31, 0.062)), name='Shako'):
    """Tambor: a bandsman's shako: a teal drum of a hat, a little wider at its flat top, banded in
    gold; a black peak; a gold cord swagged across the front between two buttons, a gold rosette
    above it, and behind the rosette a plume of fat feathers in the rainbow's colours, a material
    each, fanning out to one side (each: the angle it starts at, how far it curls over, its
    length, its width)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    f = Vector((1, 0, 0)); f = (f - n*f.dot(n)).normalized(); l = n.cross(f).normalized()
    nth = 64
    ths = [TAU*k/nth for k in range(nth)]
    rim = ga_head_ring(ctx, n, c0, off, ths)
    cen = sum(rim, Vector())/nth
    z0 = max((p - cen).dot(n) for p in rim) + 0.03
    Rb = sum(((p - cen) - n*(p - cen).dot(n)).length for p in rim)/nth

    def rad(t):
        return 1.03 + (flare - 1.03)*t

    def at(th, t, ex=0.0):
        return cen + n*(z0 + h*t) + (f*math.cos(th) + l*math.sin(th))*(Rb*rad(t) + ex)
    rings = [[p - n*0.03 for p in rim]]
    rings.append([rim[k].lerp(at(ths[k], 0.0), 0.6) for k in range(nth)])
    for i in range(7):
        rings.append([at(th, i/6.0) for th in ths])
    rings.append([cen + n*(z0 + h + 0.012) + (f*math.cos(th) + l*math.sin(th))*Rb*flare*0.90 for th in ths])
    bm = bmesh.new(); c_grid(bm, rings, cen + n*(z0 + h + 0.018))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' ' + name, teal, rough=0.42, coat=0.2)], H, coll)
    gb = bmesh.new()
    for (t, w) in ((0.075, 0.062), (0.925, 0.056)):
        ring = [at(th, t, 0.006) for th in ths]
        ga_band(gb, ring + [ring[0]], [w]*(nth + 1), 0.014, n)
    # the cord and its two buttons, and the rosette
    cord = [at(a, 0.46 - 0.26*(1.0 - a*a), 0.024) for a in [(-1.0 + 2.0*k/20.0) for k in range(21)]]
    f2_sweep(gb, cord, [0.021*(1.20 if k % 2 else 0.80) for k in range(21)], ring=8, closed=False, caps=True)
    for a in (-1.0, 1.0):
        ga_dome(gb, at(a, 0.46, 0.014), f*math.cos(a) + l*math.sin(a), 0.040, seg=10, rows=5)
    Pr = at(0.0, 0.68, 0.014)
    ga_prism_m(gb, [(x*0.088, y*0.088) for x, y in ga_rosette(n=10, R=1.0, deep=0.16, m=4)], 0.022, Pr, l, n, f, mi=0, bevel=0.006)
    ga_dome(gb, Pr + f*0.012, f, 0.040, seg=10, rows=5)
    bmesh.ops.recalc_face_normals(gb, faces=gb.faces[:])
    f2_obj(pfx + ' ' + name + ' gold', gb, [c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.25, metal=0.9, coat=0.3)], H, coll)
    # the peak
    pb = bmesh.new(); rows = []
    for i in range(5):
        v = i/4.0
        row = []
        for j in range(17):
            u = -1.0 + 2.0*j/16
            base = ga_head_ring(ctx, n, c0, off + 0.010, [u*0.92])[0]
            outw = base - cen; outw = outw - n*outw.dot(n); outw.normalize()
            row.append(base + outw*(peak*(1.0 - 0.60*abs(u)**2.6)*v) - n*(0.030*v + 0.050*v*v))
        rows.append(row)
    w_grid(pb, rows)
    bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
    op = f2_obj(pfx + ' ' + name + ' peak', pb, [c_glossy(pfx + ' ' + name + ' peak', black, rough=0.12, coat=1.0)], H, coll)
    sp = op.modifiers.new('solid', 'SOLIDIFY'); sp.thickness = 0.026
    # the plume: each feather a fat, flattened arc that rises from behind the rosette and curls over
    fb = bmesh.new()
    S = (-l - f*0.30).normalized(); Bn = n.cross(S).normalized()
    base = cen + n*(z0 + h - 0.03) + f*(Rb*flare*0.55)
    m = 10
    for j, (a0, curl, L, w0) in enumerate(feathers):
        p = base + Bn*((j - 2.5)*0.012) + S*(0.012*j if a0 >= 0 else -0.03)
        rows_ = []
        for k in range(m + 1):
            t = k/float(m)
            a = a0 + curl*t**1.15
            Tg = n*math.cos(a) + S*math.sin(a)
            E = -n*math.sin(a) + S*math.cos(a)
            wd = w0*math.sin(math.pi*t**0.75)**0.8 + 0.012
            rows_.append([fb.verts.new(p + E*(math.cos(TAU*q/8.0)*wd) + Bn*(math.sin(TAU*q/8.0)*wd*0.50)) for q in range(8)])
            if k == 0:
                c0v = fb.verts.new(p - Tg*0.006)
            if k == m:
                c1v = fb.verts.new(p + Tg*0.008)
            p = p + Tg*(L/m)
        n0 = len(fb.faces)
        for ra, rb_ in zip(rows_[:-1], rows_[1:]):
            for q in range(8):
                fb.faces.new((ra[q], ra[(q + 1) % 8], rb_[(q + 1) % 8], rb_[q]))
        for q in range(8):
            fb.faces.new((c0v, rows_[0][(q + 1) % 8], rows_[0][q]))
            fb.faces.new((c1v, rows_[-1][q], rows_[-1][(q + 1) % 8]))
        fb.faces.ensure_lookup_table()
        for fc in fb.faces[n0:]:
            fc.material_index = j
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' Plume', fb, [c_glossy(pfx + ' Plume %d' % k, c, rough=0.45, coat=0.0, emit=c, es=0.22) for k, c in enumerate(plume)], H, coll)


def acc_parade_jacket(ctx, red='#B8101A', gold='#F2C640', blue='#1848D0', white='#FBF7EE', hem_z=0.70, top_z=1.40, pad=0.125, flare=0.07,
                      col_ph=0.13, rows_z=(0.88, 1.01, 1.14, 1.27), strap=(0.40, 0.30), name='Jacket'):
    """Tambor: a bandsman's red tunic: a gold edge to its hem, a gold line down the front and a
    stand collar; two columns of gold buttons joined across by blue cords; deep cuffs edged in
    gold with a button each; a gold epaulette on each shoulder, with a fringe; and the drum's two
    white straps, each with a gold buckle."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mr = c_add_bump(f2_mat(pfx + ' ' + name, red, rough=0.55), scale=200.0, strength=0.06, dist=0.001)
    mg = c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.25, metal=0.9, coat=0.3)
    mb = c_glossy(pfx + ' ' + name + ' cord', blue, rough=0.35, coat=0.3)
    mw = f2_mat(pfx + ' ' + name + ' strap', white, rough=0.55, sheen=0.4)
    o, radii, spt = ga_shell(ctx, name, [mr], hem_z, top_z, pad=pad, flare=flare, rows=28, cols=108)
    ends = ga_sleeves(ctx, name + ' sleeves', [mr], r=0.150, taper=0.06, cut=1, ring=24)
    gb = bmesh.new(); cb = bmesh.new(); kb = bmesh.new(); sb = bmesh.new(); fb = bmesh.new()

    def out_at(P):
        return Vector((P.x - C0.x, P.y - C0.y, 0.30*(P.z - lift - C0.z))).normalized()
    f2_sweep(gb, [spt(hem_z + 0.006, TAU*k/72, 0.006, lift) for k in range(72)], [0.020]*72, ring=6, closed=True, caps=False)
    zs = [hem_z + 0.01 + (top_z - hem_z - 0.02)*k/16.0 for k in range(17)]
    f2_sweep(gb, [spt(z, 0.0, 0.010, lift) for z in zs], [0.014]*17, ring=6, closed=False, caps=True)
    f2_sweep(cb, [spt(top_z + 0.020, TAU*k/60, 0.012, lift) for k in range(60)], [0.040]*60, ring=10, closed=True, caps=False)
    f2_sweep(gb, [spt(top_z + 0.050, TAU*k/60, 0.026, lift) for k in range(60)], [0.012]*60, ring=6, closed=True, caps=False)
    for z in rows_z:
        for s in (1, -1):
            P = spt(z, s*col_ph, 0.012, lift)
            ga_dome(gb, P, out_at(P), 0.036, seg=10, rows=5)
        pts = [spt(z - 0.024*math.sin(math.pi*k/12.0), col_ph*(1.0 - 2.0*k/12.0), 0.024, lift) for k in range(13)]
        f2_sweep(kb, pts, [0.016*(1.22 if k % 2 else 0.80) for k in range(13)], ring=6, closed=False, caps=True)
    # the cuffs
    for side in ('L', 'R'):
        end, dv, rr = ends[side]
        f2_sweep(cb, [end - dv*0.150, end - dv*0.140, end - dv*0.06, end, end + dv*0.008], [rr*1.02, rr*1.17, rr*1.20, rr*1.20, rr*1.05],
                 ring=24, closed=False, caps=True)
        e1 = Vector((0, 0, 1)) - dv*dv.z
        e1 = e1.normalized() if e1.length > 1e-3 else dv.orthogonal().normalized()
        e2 = dv.cross(e1)
        for d_ in (0.140, 0.004):
            f2_sweep(gb, [end - dv*d_ + (e1*math.cos(TAU*k/28) + e2*math.sin(TAU*k/28))*rr*1.21 for k in range(28)], [0.013]*28, ring=6,
                     closed=True, caps=False)
        ga_dome(gb, end - dv*0.072 + e1*rr*1.22, e1, 0.028, seg=10, rows=5)
    # the epaulettes: a padded board over each shoulder, a fringe of short strands round its outer edge
    for s in (1, -1):
        S0 = ctx['body']['arm_paths']['L' if s > 0 else 'R'][0]
        O = Vector((0.0, s, -0.30)).normalized(); Fw = Vector((1.0, 0.0, 0.0)); Nb = Vector((0.0, s*0.30, 1.0)).normalized()
        Ce = S0 + Vector((0.0, s*0.075, 0.172))
        r = bmesh.ops.create_uvsphere(gb, u_segments=14, v_segments=7, radius=1.0)
        for v in r['verts']:
            q = v.co.copy(); v.co = Ce + O*(q.x*0.175) + Fw*(q.y*0.130) + Nb*(q.z*0.034)
        for k in range(13):
            a = -1.80 + 3.60*k/12.0
            rimd = (O*math.cos(a)*0.175 + Fw*math.sin(a)*0.130)
            Pr = Ce + rimd*0.93 - Nb*0.012
            D = (rimd.normalized()*0.28 + Vector((0.0, 0.0, -1.0))).normalized()
            f2_sweep(fb, [Pr, Pr + D*0.062, Pr + D*0.118], [0.0155, 0.0155, 0.0140], ring=5, closed=False, caps=True)
    # the drum's straps, and their buckles
    zs2 = [0.94 + (1.385 - 0.94)*k/14.0 for k in range(15)]
    for s in (1, -1):
        pts = [spt(z, s*(strap[1] + (strap[0] - strap[1])*(z - 0.94)/(1.385 - 0.94)), 0.016, lift) for z in zs2]
        ga_band(sb, pts, [0.072]*15, 0.014, Vector((0.0, 1.0, 0.0)))
        P = spt(1.115, s*(strap[1] + (strap[0] - strap[1])*(1.115 - 0.94)/(1.385 - 0.94)), 0.024, lift)
        Wn = out_at(P); U, V = c_basis(Wn)
        ga_prism_m(gb, c_poly('rrect', w=0.052, h=0.036, r=0.012), 0.016, P, U, V, Wn, mi=0, bevel=0.004)
        ga_prism_m(sb, c_poly('rrect', w=0.030, h=0.016, r=0.006), 0.010, P + Wn*0.008, U, V, Wn, mi=0)
    for b_, tag, m_ in ((gb, ' gold', mg), (cb, ' cuffs', mr), (kb, ' cords', mb), (sb, ' straps', mw), (fb, ' fringe', mg)):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' ' + name + tag, b_, [m_], root, coll)


def acc_snare_drum(ctx, at=(0.83, 0.0, 0.93), axis=(0.30, 0.0, 1.0), R=0.27, h=0.24, red='#B8101A', gold='#F2C640', skin='#FFF6E2', lugs=8,
                   wood='#E8C48A', sticks=(('L', (0.02, 0.11), None), ('R', None, (0.30, -0.22, 0.93))), name='Snare'):
    """Tambor: a marching snare drum hung in front of him: a red shell between two gold hoops
    with ball lugs, cream heads (the shell and the heads are one part in two materials), a gold
    rope swagged from lug to lug; and his two sticks, one down on the head (where: across and
    toward the pilot from the head's middle), one raised (the way it points)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    A = Vector(axis).normalized()
    C = Vector(at) + Vector((0.0, 0.0, BP['lift']))
    M4 = c_frame_m4(C, A, Vector((1, 0, 0)))
    X3 = M4.to_3x3()
    prof = [(-h*0.5, 0.0), (-h*0.5, R*0.965), (-h*0.5 + 0.014, R), (h*0.5 - 0.014, R), (h*0.5, R*0.965), (h*0.5, 0.0)]
    sb = bmesh.new(); gb = bmesh.new(); wb = bmesh.new()
    ga_rev(sb, M4, lambda i, k: prof[i], len(prof) - 1, 32, lambda i, k: 1 if i in (0, 4) else 0)
    for sg in (1, -1):
        add_torus(gb, M4 @ Matrix.Translation(Vector((0.0, 0.0, sg*(h*0.5 - 0.004)))), R + 0.008, 0.023, 32, 8)
        for k in range(lugs):
            a = TAU*(k + 0.5)/lugs
            bmesh.ops.create_icosphere(gb, subdivisions=1, radius=0.027,
                                       matrix=Matrix.Translation(M4 @ Vector(((R + 0.030)*math.cos(a), (R + 0.030)*math.sin(a), sg*(h*0.5 - 0.004)))))
    for k in range(lugs):
        pts = []
        for q in range(9):
            u = q/8.0
            a = TAU*(k + 0.5 + u)/lugs
            z = h*0.5 - 0.020 - (h*0.52)*math.sin(math.pi*u)**0.85
            pts.append(M4 @ Vector(((R + 0.014)*math.cos(a), (R + 0.014)*math.sin(a), z)))
        f2_sweep(gb, pts, [0.012]*9, ring=5, closed=False, caps=True)
    top = C + A*(h*0.5)
    for (side, on, up) in sticks:
        hc, hd, Y, Z = ga_hand(ctx, side)
        if on is not None:
            tip = top + X3 @ Vector((-on[1], on[0], 0.0)) + A*0.030
            D = (tip - hc).normalized(); L = (tip - hc).length
        else:
            D = Vector(up).normalized(); L = 0.36; tip = hc + D*L
        f2_sweep(wb, [hc - D*0.11, hc, hc + D*(L - 0.05), tip], [0.019, 0.018, 0.015, 0.012], ring=6, closed=False, caps=True)
        bmesh.ops.create_uvsphere(wb, u_segments=10, v_segments=6, radius=0.030, matrix=Matrix.Translation(tip))
    for b_ in (sb, gb, wb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, sb, [c_glossy(pfx + ' ' + name, red, rough=0.24, coat=0.3), f2_mat(pfx + ' ' + name + ' head', skin, rough=0.50, sheen=0.3)],
           root, coll)
    f2_obj(pfx + ' ' + name + ' gold', gb, [c_glossy(pfx + ' ' + name + ' gold', gold, rough=0.25, metal=0.9, coat=0.3)], root, coll)
    f2_obj(pfx + ' Sticks', wb, [f2_mat(pfx + ' Sticks', wood, rough=0.45, coat=0.2)], root, coll)


ARM_DRUM_L = [(0.02, 0.40, 1.24), (0.30, 0.62, 1.12), (0.62, 0.40, 1.16)]
ARM_DRUM_R = [(0.02, -0.40, 1.22), (0.28, -0.68, 1.10), (0.52, -0.66, 1.30)]

CAST['Tambor'] = ga_cast('Tambor', 270, iris='#5A3216', arm_l=ARM_DRUM_L, arm_r=ARM_DRUM_R, crown=False, backwool=False,
                         skin=dict(BROWN_SKIN, base='#7A4226', muzzle='#8A4E30', limb='#7A4226'),
                         face=dict(m_dir=(1.0, 0.0, -0.54), m_w=0.27, m_h=0.27, teeth_n=6, tongue='in'),
                         ear=dict(pos=(-0.02, 0.44, 0.02), dir=(0.02, 1.0, -0.12), L=0.64, W=0.19),
                         eyes=dict(R=0.140, iris_ang=0.86, pupil_ang=0.52),
                         keep=ga_closed_keep(0.70, 1.40),
                         acc=[('ga_ear_skin', dict(color='#F6E6CC')),
                              ('ga_head_curls', dict(name='Hair', n=320, r=(0.065, 0.092), seed=270, pal=GA_CREAM,
                                                     keep=ga_hat_band(TAMBOR_HAT, -0.32, 0.63, front=0.45))),
                              ('acc_star_freckles', dict(color='#FFD23F', es=0.5, at=((0.285, -0.030, 0.042, 0.2), (0.345, 0.035, 0.030, 0.9),
                                                                                      (0.235, 0.050, 0.026, 0.5), (0.320, -0.095, 0.024, 1.4)))),
                              ('acc_shako', dict(teal='#067A78')),
                              ('acc_parade_jacket', dict(red='#B8101A', blue='#1848D0')),
                              ('acc_snare_drum', dict(red='#B8101A')),
                              ('ga_leg_wool', dict()),
                              ('acc_confetti', dict(n=22, cols=('#FF4FB8', '#FFD23F', '#3FA8FF', '#8A5CF0', '#3FD08A'), seed=8909, zr=(0.5, 2.6),
                                                    R=(0.95, 1.45)))])
CAST['Tambor']['wool'] = GA_CREAM


# ---- what the game model leaves out, and what its bake keeps crisp
GAME_DROP.update({'Sorbet': (' Tail ',), 'Mac': (' Macaron', ' Crumbs'), 'Truffle': (' Choc ',), 'Boba': (' Tea splash',), 'Pogo': (' Stick ',), 'Tempo': (' Notes',),
                  'Aria': (' Notes', ' Mic stand'), 'Tambor': (' Confetti',)})
GA_PZ.update({'Mac': 1.80, 'Pogo': 1.66, 'Riff': 1.73, 'Aria': 1.36, 'Tambor': 1.72})
GA_ZC.update({'Mac': 1.62})
# Whole parts kept as built, by their exact name: they are light as built, and their stripes,
# strips and small shapes would not survive the slimming.
GLB_KEEP_PART.update({'Taffy': ('Swirls', 'Bonbons', 'Peppermints', 'Taffy'),
                      'Sorbet': ('Cone ribs', 'Sprinkles', 'Cherry', 'Cherry stem', 'Sundae cherry', 'Sundae cherry stem'),
                      'Mac': (), 'Truffle': ('Whisk wires', 'Coat buttons'), 'Boba': ('Cup swirls', 'Straw'),
                      'Pogo': ('Headband', 'Muzzle patch'),
                      'Aria': ('Orchid', 'Orchid lip', 'Orchid heart', 'Mic head', 'Soul lids', 'Soul lashes', 'Pearls'),
                      'Tambor': ('Plume', 'Snare', 'Jacket fringe')})
GLB_SPLIT.update({'Taffy': (' Horns',), 'Sorbet': (' Bow tie', ' Sundae'), 'Mac': (' Scarf',), 'Truffle': (' Horns',),
                  'Pogo': (' Jacket', ' Trousers'), 'Riff': (' Horns',)})
# Settings of an accessory that only the game model takes (pilot -> accessory -> arguments), for
# what the slimmed model cannot hold as the stills have it.
GA_GAME_ACC = {'Taffy': {'acc_sweets': dict(fine=(6, 18, 18))},
               'Truffle': {'acc_chef_coat': dict(button_seg=(8, 4))},
               'Pogo': {'acc_muzzle_patch': dict(shell=True)},
               'Aria': {'acc_pearl_strands': dict(ico=1)}}

if not getattr(ga_game_build, '_acc', False):
    _ga_game_build_cols = ga_game_build


def ga_game_build(names, on=True):
    """Build pilots in their game colours (gallery_b6.py), with their game-only settings."""
    out = {}
    for N in names:
        over = GA_GAME_ACC.get(N) if on else None
        still = CAST[N]
        try:
            if over:
                C = dict(still)
                C['acc'] = [(f, dict(kw, **over.get(f, {}))) for f, kw in still['acc']]
                CAST[N] = C
            out.update(_ga_game_build_cols([N], on))
        finally:
            CAST[N] = still
    return out


ga_game_build._acc = True

# The phone copy of a game model keeps glossy parts whole, so a pilot with many of them comes
# out over the phone budget of 14,000 triangles. Such a pilot's game model is slimmed a little
# further than the rest (pilot -> its triangles).
GA_EXPORT_TRIS = {'Taffy': 15300}

if not getattr(ga_export, '_tris', False):
    _ga_export_cols = ga_export


def ga_export(names, target_tris=16000, restore=True):
    """The game models (gallery_b6.py), each within its own count of triangles, and with a pilot
    that has game-only settings but no game colours built in them all the same."""
    out = {}
    for N in names:
        tt = min(target_tris, GA_EXPORT_TRIS.get(N, target_tris))
        if GA_GAME_ACC.get(N) and not GA_GAME_COL.get(N):
            try:
                ga_game_build([N])
                out.update(_ga_export_still([N], tt))
            finally:
                if restore:
                    ga_game_build([N], on=False)
        else:
            out.update(_ga_export_cols([N], tt, restore))
    return out


ga_export._tris = True
ga_export._game_col = True

# Game colours (the table and its reason are in gallery_b6.py): the brown faces and the deep
# garments come out near black in the game's light, so the export builds them lighter.
GA_GAME_COL.update({
    'Truffle': {'#7A4A2A': '#925C38', '#8A5632': '#A46A40', '#6C4024': '#825030', '#96623A': '#B2784A',   # fleece and curls
                '#5E3016': '#7A4424'},                                                                   # the chocolate
    'Boba': {'#A868E0': '#BE8EF0', '#7A4A2E': '#9A6444'},                                                # the tea, ears
    'Pogo': {'#6A3A22': '#966040'},                                                                      # face and limbs
    'Tempo': {'#7A3AD6': '#9458E6', '#4E2496': '#6A3CB4'},                                               # jacket and its ribs
    'Riff': {'#6A3A22': '#966040', '#7C4A30': '#A87050',                                                 # face and limbs
             '#2E2A34': '#48434F', '#4A4654': '#646072'},                                                # vest
    'Aria': {'#8A4A2A': '#B4704A', '#9A5834': '#C48258',                                                 # face and limbs
             '#8A0F7C': '#B4309F', '#A8209A': '#CC4CBC', '#7A08B0': '#9A2AD0', '#520A80': '#7422A8'},    # gown, orchid
    'Tambor': {'#7A4226': '#A66844', '#8A4E30': '#B67852',                                               # face and limbs
               '#B8101A': '#D8232F', '#067A78': '#14A09A', '#1848D0': '#2E62E6'},                        # tunic and drum, shako, cords
})
GLB_TIDY = set(GLB_TIDY) | set(GAL_BATCH[7])
