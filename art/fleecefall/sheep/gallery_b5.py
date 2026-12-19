# ---- part 30: gallery batch 5, numbers 61 to 70: the ten new Wild Flock sheep (the two new
# trails, Fernlight Hollow and Tidewind Cove). Load after gallery.py and gallery_b2.py to
# gallery_b4.py: it builds on their helpers. Each wears a star somewhere, the flock's mark.
# Wool, face and accent colours follow sheepLooks in fleecefall/src/models.js through ga_add,
# like the batches before. Four rows follow the reference art where it shows more than the
# game's three colours can say: Bramble's fleece is cream (the brown is his pinecone), Nori's
# face is a navy mask round a white muzzle, Cumulus' face is a warmer storm grey and Dune's a
# deeper sand.

ga_add(5, [('Sporeling', 'sporeling', '#9CC84A', '#F7D9BC', '#E8383C'),
           ('Puddle', 'puddle', '#B8A8F0', '#F7D9BC', '#FFD23F'),
           ('Bramble', 'bramble', '#F2DFC0', '#6B4A36', '#C89A5A'),
           ('Gloam', 'gloam', '#2A2E6A', '#F7D9BC', '#CFF2B0'),
           ('Dune', 'dune', '#E8C07A', '#DB9C5E', '#A0603A'),
           ('Nori', 'nori', '#F4F8FF', '#1E2660', '#3FA84A'),
           ('Opaline', 'opaline', '#F6D8E8', '#F7D9BC', '#F2E6F8'),
           ('Cumulus', 'cumulus', '#A8A0B8', '#5E4C60', '#E8E8F0'),
           ('Crackle', 'crackle', '#5AB83A', '#F7D9BC', '#FF8A2A'),
           ('Flicker', 'flicker', '#FFE04A', '#2E2A3A', '#FFF2A0')])


# ---- shared helpers: surfaces of revolution with ripples, puffy stars, points on the fleece,
# drops, lobed leaves, colours carried by the mesh

def ga_rev(bm, M4, fn, nr, seg, mat_of=None):
    """A surface turned round the z axis of M4, free to ripple: fn(i, k) gives (z, r) for ring i
    (0 to nr) at segment k. A ring whose radius is 0 all round becomes one point. mat_of(i, k)
    is the material index of the face after ring i at segment k. Returns the rings."""
    rings = []
    for i in range(nr + 1):
        zr = [fn(i, k) for k in range(seg)]
        if max(r for z, r in zr) < 1e-6:
            rings.append([bm.verts.new(M4 @ Vector((0.0, 0.0, zr[0][0])))])
        else:
            rings.append([bm.verts.new(M4 @ Vector((r*math.cos(TAU*k/seg), r*math.sin(TAU*k/seg), z))) for k, (z, r) in enumerate(zr)])
    for i, (a, b) in enumerate(zip(rings[:-1], rings[1:])):
        for k in range(seg):
            k2 = (k + 1) % seg
            mi = mat_of(i, k) if mat_of else 0
            if len(a) == 1 and len(b) > 1:
                f = bm.faces.new((a[0], b[k2], b[k]))
            elif len(b) == 1 and len(a) > 1:
                f = bm.faces.new((a[k], a[k2], b[0]))
            elif len(a) > 1 and len(b) > 1:
                f = bm.faces.new((a[k], a[k2], b[k2], b[k]))
            else:
                continue
            f.material_index = mi
    return rings


def ga_star_solid(bm, C, Wn, R, depth, up=Vector((0, 0, 1)), n=5, r2=0.5, mi=0, turn=0.0):
    """A puffy star facing Wn at C: R to its points, `depth` thick, its edges rounded. One point
    looks up (toward `up`), turned by `turn`."""
    Wn = Vector(Wn).normalized()
    if abs(Wn.dot(up)) > 0.95:
        up = Vector((1, 0, 0))
    U, V = c_basis(Wn, up)
    poly = [(x*R, y*R) for x, y in c_poly('star', n=n, r2=r2, round=1, rot=math.pi/2 + turn)]
    ga_prism_m(bm, poly, depth, Vector(C), U, V, Wn, mi=mi, bevel=min(depth*0.40, R*0.09))


def ga_fleece_pt(ctx, z, ph=0.0, off=0.0):
    """A point on the body's fleece at height z above the ground, seen from the direction ph
    round the body (0 the front, pi/2 the pilot's left), pushed `off` out. Returns it with the
    outward direction."""
    BP = ctx['BP']; lift = BP['lift']
    if ctx.get('fleece_bvh') is None:
        ctx['fleece_bvh'] = ga_mesh_bvh(ctx['body']['wool'])
    C0 = Vector(BP['torso_c'])
    d = Vector((math.cos(ph), math.sin(ph), 0.0))
    o = Vector((C0.x, C0.y, z + lift))
    loc, nrm, idx, dist = ctx['fleece_bvh'].ray_cast(o + d*3.0, -d, 6.0)
    if loc is None:
        loc = o + d*0.40
    return loc + d*off, d


def acc_star_badge(ctx, z=1.10, ph=0.0, R=0.085, color='#FFD23F', es=0.6, n=5, r2=0.5, off=0.012, name='Star', tilt=0.25):
    """The Wild Flock's mark: a puffy star on the chest, resting on the fleece (five points, or
    four for a gem), glowing a little."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    P, d = ga_fleece_pt(ctx, z, ph, off)
    Wn = (d + Vector((0, 0, tilt))).normalized()
    bm = bmesh.new(); ga_star_solid(bm, P, Wn, R, R*0.46, n=n, r2=r2)
    f2_obj(pfx + ' ' + name, bm, [c_glossy(pfx + ' ' + name, color, rough=0.22, coat=0.7, emit=color, es=es)], root, coll)


def ga_drop(bm, C, up, flat_n, size, flat=1.0, mi=0, seg=16):
    """A teardrop at C, its point toward `up`, `size` long; flat < 1 squashes it along flat_n (a
    tear lying on a cheek)."""
    up = Vector(up).normalized()
    M4 = c_frame_m4(Vector(C), up, Vector(flat_n))
    if flat != 1.0:
        M4 = M4 @ Matrix.Diagonal((flat, 1.0, 1.0, 1.0))
    prof = [(-0.36, 0.0), (-0.34, 0.12), (-0.26, 0.24), (-0.12, 0.31), (0.04, 0.29), (0.20, 0.21), (0.36, 0.11), (0.50, 0.035), (0.56, 0.0)]
    ga_lathe_m(bm, [(z*size, r*size) for z, r in prof], seg, M4, mi=mi)


def ga_lobed_leaf(lobes=5, deep=0.42, n=6, stem=0.16):
    """An autumn leaf (maple, oak) about one unit tall, its stem end at (0, 0): `lobes` round
    lobes fanned over the top, the notches between them `deep` of the way in."""
    pts = []
    span = math.radians(215.0)
    for j in range(lobes):
        a = math.pi/2 + span*(j/(lobes - 1.0) - 0.5)
        ln = 1.0 - 0.30*abs(j/(lobes - 1.0) - 0.5)*2.0
        hw = span/(lobes - 1.0)*0.5
        for q in range(n):
            f = q/(n - 1.0)
            aa = a + hw*(f - 0.5)*1.25
            rr = ln*(deep + (1.0 - deep)*math.sin(math.pi*f)**0.8)
            pts.append((rr*math.cos(aa)*0.62, 0.42 + rr*math.sin(aa)*0.58))
    pts.reverse()
    out = [(0.035, -stem), (0.035, 0.10)] + pts + [(-0.035, 0.10), (-0.035, -stem)]
    return [(x, y + stem) for x, y in out]


def ga_vcol_mat(name, rough=0.5, sheen=0.3, coat=0.0):
    """A material that takes its colour from the mesh's own 'wc' colours, as the wool does: for
    parts shaded along their length (a pinecone's scales, a twister's bands)."""
    m = f2_mat(name, '#FFFFFF', rough=rough, sheen=sheen, coat=coat)
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    at = next((n for n in nt.nodes if n.type == 'ATTRIBUTE'), None) or nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'wc'; at.attribute_type = 'GEOMETRY'
    if not b.inputs['Base Color'].is_linked:
        nt.links.new(at.outputs['Color'], b.inputs['Base Color'])
    return m


def ga_wc(bm):
    """The colour layer a ga_vcol_mat reads."""
    return bm.verts.layers.float_color.get('wc') or bm.verts.layers.float_color.new('wc')


def ga_head_puffs(ctx, name, pts, pal, seed=3, sub=2, lump=0.2):
    """Wool puffs on the head, from (point in the head's own space, radius) pairs."""
    f2_obj(ctx['pfx'] + ' ' + name, c_wool_bm([(Vector(p), r, sub) for p, r in pts], pal if callable(pal) else list(pal), seed, lump=lump, freq=1.8),
           [ctx['M']['wool']], ctx['H'], ctx['coll'])


def acc_glow_wool(ctx, emit='#FFD21E', es=0.28):
    """Fleece that gives off a little light of its own (Flicker): this pilot's own copy of the
    wool material, lit from inside. The glow stays under the strength the game export reads as
    a light, so in the game it is plain fleece. Call it last, so that it reaches every wool part."""
    pfx, M = ctx['pfx'], ctx['M']
    base = M['wool']
    nm = pfx + ' Glow wool'
    m = bpy.data.materials.get(nm)
    if m is None:
        m = base.copy(); m.name = nm
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Emission Color'].default_value = globals()['col4'](emit)
    b.inputs['Emission Strength'].default_value = min(es, 0.29)
    for o in ctx['coll'].objects:
        if o.type == 'MESH' and o.name.startswith(pfx + ' '):
            for k, sl in enumerate(o.data.materials):
                if sl == base:
                    o.data.materials[k] = m


def ga_ear_skin(ctx, color, rough=0.5):
    """Ears in their own colour, where the face is a mask and the ears are not part of it."""
    pfx = ctx['pfx']
    m = f2_mat(pfx + ' Ear skin', color, rough=rough, sss=0.1, sss_r=(0.7, 0.35, 0.25), sss_s=0.03, sheen=0.4)
    for tag in ('L', 'R'):
        o = bpy.data.objects.get(pfx + ' Ear ' + tag)
        if o is not None and len(o.data.materials):
            o.data.materials[0] = m


def ga_flat_poly(bm, poly, C, U, V, mi=0):
    """A flat face from a 2D outline (it may be hollowed, like a wing's edge) in the frame C, U, V."""
    f = bm.faces.new([bm.verts.new(C + U*u + V*v) for u, v in poly])
    f.material_index = mi
    return f



def ga_head_curls(ctx, name, keep, n=300, r=(0.07, 0.10), seed=47, pal=None, off=0.02):
    """Wool curls on the head wherever keep(d) is true for the direction d from the head's middle:
    for pilots whose hat stands in for part of the crown wool."""
    H, coll, pfx, C, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C'], ctx['M']
    rnd = random.Random(seed); specs = []
    for d in c_fib(n):
        if not keep(d):
            continue
        P, Nn = w_surface(ctx, d)
        if P is None:
            continue
        specs.append((P + Nn*off, rnd.uniform(*r), 2))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal or C['wool'], seed, lump=0.2, freq=2.0), [M['wool']], H, coll)


def ga_hat_band(tilt, c_lo, c_hi, front=0.30, fringe=None):
    """A keep for ga_head_curls: the band of the head between two cosines from a hat's axis, the
    face left clear (d.x <= front), with a fringe over the forehead above the cosine `fringe`."""
    n = Vector(tilt).normalized()

    def keep(d):
        c = d.dot(n)
        if not (c_lo < c < c_hi):
            return False
        return d.x <= front or (fringe is not None and c > fringe)
    return keep


def ga_frond(rb, lb, path, n=17, L=0.25, r0=0.017, ref=Vector((0, 0, 1)), lean=0.55, lift=0.18, W=0.17, t0=0.06, t1=0.96, curl=0.25, droop=0.22):
    """A frond or a feather along a path: a tapering rib (into rb) with leaflets down both sides
    (into lb), longest in the middle. `ref` is the way the leaflets' flat sides face."""
    m = len(path)
    f2_sweep(rb, path, [r0*(1.0 - 0.75*i/(m - 1.0)) for i in range(m)], ring=8, closed=False, caps=True)
    for j in range(n):
        t = t0 + (t1 - t0)*j/(n - 1.0)
        i = min(m - 2, int(t*(m - 1)))
        p = path[i].lerp(path[i + 1], t*(m - 1) - i)
        Tg = (path[i + 1] - path[i]).normalized()
        S = Tg.cross(ref)
        if S.length < 1e-4:
            continue
        S.normalize()
        ln = L*(0.25 + 0.75*math.sin(math.pi*t**0.85)**0.7)
        for s in (1, -1):
            D = (S*s + Tg*lean + ref*lift).normalized()
            w_leaf(lb, p, D, D.cross(ref).normalized(), ln, ln*W, curl=curl, droop=droop, ns=6, nt=2)


def ga_croissant(bm, C, Wn, R, r, turn=0.0, span=3.7, up=Vector((0, 0, 1)), n=12, mi=0):
    """A crescent moon as a little croissant: a tube bent round an arc of `span` radians, thickest
    in the middle and rounding off toward its two ends. It faces Wn; `turn` spins it."""
    Wn = Vector(Wn).normalized()
    if abs(Wn.dot(up)) > 0.95:
        up = Vector((1, 0, 0))
    U, V = c_basis(Wn, up)
    pts = []; rad = []
    for i in range(n + 1):
        a = turn - span*0.5 + span*i/n
        pts.append(Vector(C) + (U*math.cos(a) + V*math.sin(a))*R)
        rad.append(r*(0.24 + 0.76*math.sin(math.pi*i/n)**0.8))
    n0 = len(bm.faces)
    f2_sweep(bm, pts, rad, ring=8, closed=False, caps=True)
    bm.faces.ensure_lookup_table()
    for k in range(n0, len(bm.faces)):
        bm.faces[k].material_index = mi


def ga_kelp(bm, path, width, face=Vector((1, 0, 0)), wave=0.030, freq=3.0, phase=0.0, closed=False, ends=(0.35, 0.25)):
    """A blade of kelp along a path: a strip with a midrib whose two edges ruffle out of step.
    `face` is the way its flat side looks (one direction, or one for each point of the path).
    Open blades start at ends[0] of their width and round off to ends[1] at the tip."""
    n = len(path); rows = []
    for i, p in enumerate(path):
        t = i/float(n if closed else n - 1)
        a, b = (path[(i + 1) % n], path[i - 1]) if closed else (path[min(n - 1, i + 1)], path[max(0, i - 1)])
        Tg = (a - b).normalized()
        F = Vector(face[i]) if isinstance(face, (list, tuple)) else Vector(face)
        S = F.cross(Tg)
        if S.length < 1e-5:
            S = Tg.orthogonal()
        S.normalize(); Nr = Tg.cross(S).normalized()
        if Nr.dot(F) < 0:
            Nr = -Nr
        if closed:
            w = width; k = 1.0
        else:
            w = width*(ends[0] + (1.0 - ends[0])*math.sin(0.5*math.pi*min(1.0, t/0.40))) if t < 0.40 else \
                width*(1.0 - (1.0 - ends[1])*((t - 0.40)/0.60)**2.2)
            k = 0.25 + 0.75*t
        ru = wave*k*math.sin(TAU*freq*t + phase); rv = wave*k*math.sin(TAU*freq*t + phase + 2.2)
        rows.append([p + S*w + Nr*ru, p + Nr*(0.18*wave), p - S*w + Nr*rv])
    if closed:
        rows.append(rows[0])
    w_grid(bm, rows)


def ga_oak_leaf(lobes=4, deep=0.30, n=64, stem=0.14):
    """An oak leaf about one unit long, its stem end at (0, 0): a long blade with round lobes
    down both sides."""
    half = []
    for i in range(n + 1):
        y = i/float(n)
        w = 0.30*math.sin(math.pi*y**0.85)**0.6*(1.0 - deep*0.5*(1.0 + math.cos(TAU*lobes*y + 0.6)))
        half.append((max(0.0, w), y))
    right = [(x, y) for x, y in half if x > 1e-4]
    out = [(0.03, -stem), (0.03, 0.0)] + right + [(0.0, 1.0)] + [(-x, y) for x, y in reversed(right)] + [(-0.03, 0.0), (-0.03, -stem)]
    return [(x, y + stem) for x, y in out]

# ---- Sporeling

def acc_toadstool(ctx, cap='#D01A22', spot='#FFF6EC', gill='#F7DCCB', rim='#FFE9DC', tilt=(-0.42, 0.06, 1.0), R=0.92, h=0.60, sink=0.26,
                  lip=0.05, gills=40, r_in=0.26, z_in=0.17,
                  spots=((0.20, 0.5, 0.15), (0.62, -0.50, 0.135), (0.66, 0.75, 0.12), (0.66, 2.3, 0.13), (0.72, -2.0, 0.12),
                         (0.60, 3.3, 0.11), (1.00, 0.12, 0.125), (1.04, 1.45, 0.10), (1.02, -1.10, 0.115), (1.08, 2.9, 0.10),
                         (1.04, -2.6, 0.09), (1.12, 0.80, 0.075), (1.16, -0.42, 0.07), (1.10, 2.15, 0.07), (1.22, 0.42, 0.05),
                         (1.20, -0.80, 0.055), (1.24, 1.15, 0.045), (1.22, -1.55, 0.05))):
    """Sporeling: a big toadstool cap worn like a hat: a red dome with white spots (each: angle down
    from the top, angle round, size), a pale rolled rim, and gills underneath running in to the
    crown. `sink` is how far below the top of the head its rim lies."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    top = ga_head_pt(ctx, n)[0]
    O = top - n*sink
    M4 = c_frame_m4(O, n, Vector((1, 0, 0)))
    nd, nl, ng = 16, 6, 8
    seg = gills*2

    def dome(a):
        return h*math.cos(a)**0.75, R*math.sin(a)**0.85

    def fn(i, k):
        if i <= nd:                                  # the dome, from the top down to the rim
            return dome(0.5*math.pi*i/nd)
        if i <= nd + nl:                             # the rolled rim
            b = math.pi*(i - nd)/nl
            return -lip + lip*math.cos(b), R + 0.6*lip*math.sin(b)
        t = (i - nd - nl)/float(ng)                  # the gills, in to the crown
        if t >= 1.0:
            return z_in, 0.0
        z = -2.0*lip + (z_in + 2.0*lip)*t**0.8
        z -= 0.020*math.sin(math.pi*t)**0.5*(1.0 if k % 2 else -1.0)
        return z, R + (r_in - R)*t

    bm = bmesh.new()
    ga_rev(bm, M4, fn, nd + nl + ng, seg, mat_of=lambda i, k: 0 if i < nd else (1 if i < nd + nl else 2))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mc = f2_mat(pfx + ' Cap', cap, rough=0.42, coat=0.25, coat_r=0.2, sheen=0.1)
    mr = f2_mat(pfx + ' Cap rim', rim, rough=0.5, sheen=0.3)
    mg = f2_mat(pfx + ' Cap gills', gill, rough=0.6, sheen=0.3, sss=0.1)
    f2_obj(pfx + ' Cap', bm, [mc, mr, mg], H, coll)

    # the spots: flat patches lying on the dome
    tab = [0.0]; na = 60
    for j in range(1, na + 1):
        z0, r0 = dome(0.5*math.pi*(j - 1)/na); z1, r1 = dome(0.5*math.pi*j/na)
        tab.append(tab[-1] + math.hypot(z1 - z0, r1 - r0))

    def a_of(s):
        s = min(tab[-1], max(0.0, s))
        for j in range(1, na + 1):
            if tab[j] >= s:
                return 0.5*math.pi*(j - 1 + (s - tab[j - 1])/max(1e-9, tab[j] - tab[j - 1]))/na
        return 0.5*math.pi

    def s_of(a):
        f = min(na - 1e-6, max(0.0, a/(0.5*math.pi)*na)); j = int(f)
        return tab[j] + (tab[j + 1] - tab[j])*(f - j)

    def on_dome(a, ph, off=0.007):
        a = min(0.5*math.pi - 0.02, max(0.0, a))
        z, r = dome(a)
        z2, r2 = dome(min(0.5*math.pi, a + 0.02))
        tz, tr = z2 - z, r2 - r; ln = math.hypot(tz, tr) or 1.0
        nz, nr_ = tr/ln, -tz/ln                      # the outward normal of the profile
        return M4 @ Vector(((r + nr_*off)*math.cos(ph), (r + nr_*off)*math.sin(ph), z + nz*off))

    sb = bmesh.new()
    Cc = M4 @ Vector((0.0, 0.0, -0.4))
    for q, (a0, ph0, sz) in enumerate(spots):
        poly = ga_blob_poly(sz, 1.7*q + 0.4, n=18, a=0.10, b=0.07)
        if a0 < 0.30:                                # near the top: lay it down from above
            z0, r0 = dome(a0); cx, cy = r0*math.cos(ph0), r0*math.sin(ph0)

            def place(u, v, cx=cx, cy=cy):
                x, y = cx + u, cy + v
                rho = min(R*0.98, math.hypot(x, y))
                return on_dome(math.asin(min(1.0, (rho/R)**(1.0/0.85))), math.atan2(y, x))
        else:
            s0 = s_of(a0); r0 = max(0.12, dome(a0)[1])

            def place(u, v, s0=s0, r0=r0, ph0=ph0):
                return on_dome(a_of(s0 - v), ph0 + u/r0)
        ga_decal(sb, poly, place, rings=2, out=lambda p: p - Cc)
    f2_obj(pfx + ' Cap spots', sb, [f2_mat(pfx + ' Cap spot', spot, rough=0.5, sheen=0.2)], H, coll)


def acc_mushrooms(ctx, at=((1.02, -0.88, 0.120, 0), (0.80, 0.82, 0.100, 1), (1.10, 2.05, 0.110, 0), (1.14, -2.10, 0.100, 1), (0.82, -1.70, 0.090, 0),
                           (0.74, 1.62, 0.085, 1), (1.30, 1.75, 0.080, 0)),
                  caps=('#F28A2E', '#F7E3C6'), stem='#FFF3E0', up=0.75):
    """Sporeling: little mushrooms growing out of the fleece, each (height, angle round the body,
    size, which cap colour): a stout pale stem and a round cap."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for (z, ph, sz, ci) in at:
        P, d = ga_fleece_pt(ctx, z, ph, -0.04)
        A = (d*0.80 + Vector((0, 0, up))).normalized()
        M4 = c_frame_m4(P, A, d)
        ga_lathe_m(bm, [(zz*sz, rr*sz) for zz, rr in ((0.0, 0.0), (0.0, 0.36), (0.5, 0.29), (1.25, 0.27))], 14, M4, mi=0)
        ga_lathe_m(bm, [(zz*sz, rr*sz) for zz, rr in ((1.12, 0.0), (1.12, 0.86), (1.17, 1.0), (1.30, 1.0), (1.52, 0.86), (1.74, 0.58), (1.88, 0.28),
                                                      (1.93, 0.0))], 18, M4, mi=1 + ci)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Mushrooms', bm, [f2_mat(pfx + ' Mushroom stem', stem, rough=0.6, sheen=0.3),
                                    f2_mat(pfx + ' Mushroom cap', caps[0], rough=0.36, coat=0.4, coat_r=0.15),
                                    f2_mat(pfx + ' Mushroom cap pale', caps[1], rough=0.45, coat=0.2, coat_r=0.2)], root, coll)


def acc_fern(ctx, keys=((0.62, -0.92, 0.03), (0.86, -0.45, 0.19), (0.94, 0.08, 0.27), (0.84, 0.58, 0.20), (0.62, 0.96, 0.06)), leaf='#4FB02C',
             rib='#3A8A22', n=17, L=0.25):
    """Sporeling: a fern frond arching over the ground in front of the hooves. For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    rb = bmesh.new(); lb = bmesh.new()
    ga_frond(rb, lb, catmull_open([Vector(k) + lift for k in keys], 12), n=n, L=L)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    o = f2_obj(pfx + ' Fern', lb, [f2_mat(pfx + ' Fern', leaf, rough=0.5, sheen=0.4)], root, coll); w_solid(o, 0.010)
    f2_obj(pfx + ' Fern rib', rb, [f2_mat(pfx + ' Fern rib', rib, rough=0.5, sheen=0.3)], root, coll)


# ---- Puddle

def ga_rain_wool(k, c, rnd):
    """Puddle's fleece: lilac curls with patches of rain blue (a palette by position)."""
    v = math.sin(c.x*4.1 + 0.3)*math.sin(c.y*3.7 + 1.1) + 0.8*math.sin(c.z*4.3 + 2.0)
    pal = ('#74B4F2', '#8CC6F8', '#62A4EA') if v > 0.30 else ('#AC98F0', '#BEAEF6', '#9C86E6')
    return pal[rnd.randrange(3)]


def acc_lily_hat(ctx, color='#35C27C', under='#2A9A62', vein='#7FE0A8', drop='#8FD8FF', tilt=(-0.17, -0.20, 1.0), apex=0.63, R=0.66, D=0.36,
                 notch=2.5, nr=14, seg=64,
                 drops=((0.34, 0.35, 0.050), (0.62, 1.25, 0.042), (0.56, -0.75, 0.046), (0.80, 0.10, 0.036), (0.82, -1.70, 0.034), (0.40, 2.6, 0.036),
                        (0.86, 0.85, 0.030))):
    """Puddle: a lily pad for a hat, worn like a rice hat: a round leaf, high in the middle and
    sloping down to a waving edge, a notch cut in to the middle at the angle `notch`, pale veins
    running out from the middle and beads of rain on it (each: distance out from the middle,
    angle round, size). `apex` is its middle's height above the middle of the head."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    f = Vector((1, 0, 0)); f = (f - n*f.dot(n)).normalized(); l = n.cross(f).normalized()

    def pt(t, ph):
        """t from 0 at the middle to 1 at the edge."""
        rho = R*t*(1.0 + 0.055*math.cos(5.0*ph + 1.0)*t*t)
        hh = apex - D*t**1.3 + 0.030*math.sin(4.0*ph + 0.5)*t*t
        return n*hh + (f*math.cos(ph) + l*math.sin(ph))*rho

    bm = bmesh.new()
    c0 = bm.verts.new(pt(0.0, 0.0))
    rows = []
    for i in range(1, nr + 1):
        t = i/float(nr)
        dl = 0.02 + 0.26*t**1.5
        rows.append([bm.verts.new(pt(t, notch + dl + (TAU - 2.0*dl)*k/seg)) for k in range(seg + 1)])
    for k in range(seg):
        bm.faces.new((c0, rows[0][k], rows[0][k + 1]))
    for a_, b_ in zip(rows[:-1], rows[1:]):
        for k in range(seg):
            bm.faces.new((a_[k], a_[k + 1], b_[k + 1], b_[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.dot(n) < 0:
        for fc in bm.faces:
            fc.normal_flip()
    o = f2_obj(pfx + ' Lily pad', bm, [f2_mat(pfx + ' Lily pad', color, rough=0.36, coat=0.4, coat_r=0.15, sheen=0.3),
                                       f2_mat(pfx + ' Lily pad under', under, rough=0.5, sheen=0.3)], H, coll)
    md = w_solid(o, 0.024).modifiers['solid']; md.material_offset = 1; md.material_offset_rim = 0

    def nrm_at(t, ph):
        p = pt(t, ph); p2 = pt(t + 0.02, ph); p3 = pt(t, ph + 0.03)
        nn = (p2 - p).cross(p3 - p).normalized()
        return p, (nn if nn.dot(n) > 0 else -nn)

    # the veins: slim ribs lying on the leaf, from the middle out to the edge
    vb = bmesh.new()
    for j in range(9):
        ph = notch + 0.42 + (TAU - 0.84)*j/8.0
        pts = []
        for q in range(10):
            p, nn = nrm_at(0.06 + 0.88*q/9.0, ph)
            pts.append(p + nn*0.004)
        f2_sweep(vb, pts, [0.011*(1.0 - 0.65*q/9.0) for q in range(10)], ring=6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(vb, faces=vb.faces[:])
    f2_obj(pfx + ' Lily veins', vb, [f2_mat(pfx + ' Lily vein', vein, rough=0.4, sheen=0.3)], H, coll)
    db = bmesh.new()
    for (t, ph, r) in drops:
        p, nn = nrm_at(t, notch + ph)
        M = c_frame_m4(p + nn*(r*0.45), nn) @ Matrix.Diagonal((1.0, 1.0, 0.62, 1.0))
        bmesh.ops.create_uvsphere(db, u_segments=14, v_segments=8, radius=r, matrix=M)
    f2_obj(pfx + ' Rain beads', db, [c_glossy(pfx + ' Rain bead', drop, rough=0.06, coat=1.0, emit=drop, es=0.2)], H, coll)


def acc_umbrella(ctx, hand='L', canopy='#FFD93F', under='#FFC436', metal='#E2C46A', handle='#F08A2A', axis=(-0.22, 0.46, 0.86), Ls=1.22,
                 Rc=0.58, hc=0.26, ribs=8, grip=0.22):
    """Puddle: a yellow umbrella held in one hoof and leaning out over that shoulder: a canopy of
    eight panels that sag between the ribs, a ball on every rib's tip, a slim shaft and a hooked
    handle below the hoof."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hp, hd, Y, Z = ga_hand(ctx, hand)
    sg = 1.0 if hand == 'L' else -1.0
    A = Vector((axis[0], sg*axis[1], axis[2])).normalized()
    apex = hp + A*Ls
    M4 = c_frame_m4(apex - A*hc, A, Vector((1, 0, 0)))
    cb = bmesh.new(); nr = 12; seg = ribs*8

    def fn(i, k):
        t = i/float(nr)
        g = abs(math.cos(ribs*0.5*TAU*k/seg))**0.7
        return (hc*math.cos(0.5*math.pi*t)**0.9 - 0.030*t*t*(1.0 - g),
                Rc*math.sin(0.5*math.pi*t)**0.92*(1.0 - 0.085*t*t*(1.0 - g)))
    rings = ga_rev(cb, M4, fn, nr, seg)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    cb.faces.ensure_lookup_table()
    if cb.faces[0].normal.dot(A) < 0:
        for fc in cb.faces:
            fc.normal_flip()
    rim = [v.co.copy() for v in rings[-1]]
    o = f2_obj(pfx + ' Umbrella', cb, [f2_mat(pfx + ' Umbrella', canopy, rough=0.42, sheen=0.4),
                                      f2_mat(pfx + ' Umbrella under', under, rough=0.5, sheen=0.3)], root, coll)
    md = w_solid(o, 0.014).modifiers['solid']; md.material_offset = 1; md.material_offset_rim = 0
    fb = bmesh.new()
    f2_sweep(fb, [hp - A*0.05, hp + A*(Ls*0.5), apex - A*0.01], [0.013]*3, ring=10, closed=False, caps=True)
    ga_lathe_m(fb, [(-0.01, 0.0), (-0.01, 0.030), (0.03, 0.022), (0.075, 0.012), (0.095, 0.0)], 12, c_frame_m4(apex, A), mi=0)
    for j in range(ribs):
        bmesh.ops.create_uvsphere(fb, u_segments=10, v_segments=6, radius=0.024, matrix=Matrix.Translation(rim[j*8]))
    for fc in fb.faces:
        fc.material_index = 0
    # the handle: straight down from the hoof, then round in a hook
    side = (Vector((1.0, 0.0, 0.0)) - A*A.x).normalized()
    hk = 0.058
    hpts = [hp - A*0.03, hp - A*grip]
    Cc = hp - A*grip + side*hk
    for j in range(1, 9):
        b = math.pi*j/8.0
        hpts.append(Cc - side*(hk*math.cos(b)) - A*(hk*math.sin(b)))
    hpts.append(hpts[-1] + A*0.05)
    n0 = len(fb.faces)
    f2_sweep(fb, hpts, [0.024]*len(hpts), ring=12, closed=False, caps=True)
    fb.faces.ensure_lookup_table()
    for q in range(n0, len(fb.faces)):
        fb.faces[q].material_index = 1
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' Umbrella frame', fb, [c_glossy(pfx + ' Umbrella metal', metal, rough=0.3, metal=0.7, coat=0.4),
                                         c_glossy(pfx + ' Umbrella handle', handle, rough=0.3, coat=0.6)], root, coll)


def acc_tears(ctx, color='#8FD8FF', gx=0.185, gz=0.15, R=0.135, size=0.105):
    """Puddle: a fat tear welling under each eye and a smaller one rolling down the cheek."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for s in (1, -1):
        for (dy, dz, k) in ((0.045, -R*0.98, 1.0), (0.085, -R - 0.155, 0.66)):
            P, Nn = ga_face_pt(ctx, s*(gx + dy), gz + dz, 0.0)
            up = (Vector((0.0, -s*0.12, 1.0)) - Nn*Nn.z).normalized()
            ga_drop(bm, P + Nn*(size*k*0.10), up, Nn, size*k, flat=0.60, seg=14)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Tears', bm, [c_glossy(pfx + ' Tear', color, rough=0.05, coat=1.0, emit=color, es=0.2)], H, coll)


def acc_drop_tail(ctx, colors=('#6FD0FF', '#2E8BE8'), size=0.72, at=(-0.50, 0.0, 0.76), axis=(0.34, 0.0, 1.0)):
    """Puddle: a big striped raindrop for a tail, hanging by its point under the tail's curls."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    up = Vector(axis).normalized()
    C = Vector(at) + Vector((0, 0, BP['lift'])) - up*(0.56*size)
    M4 = c_frame_m4(C, up, Vector((1, 0, 0)))
    prof = [(-0.36, 0.0), (-0.34, 0.12), (-0.26, 0.24), (-0.12, 0.31), (0.04, 0.29), (0.20, 0.21), (0.36, 0.11), (0.50, 0.035), (0.56, 0.0)]
    nr = 24; seg = 24

    def fn(i, k):
        f = i/float(nr)*(len(prof) - 1); j = min(len(prof) - 2, int(f)); u = f - j
        z = prof[j][0] + (prof[j + 1][0] - prof[j][0])*u
        r = prof[j][1] + (prof[j + 1][1] - prof[j][1])*u
        if 0 < i < nr:                               # round the profile's corners off
            r = max(r, 0.31*math.sqrt(max(0.0, 1.0 - ((z + 0.05)/0.31)**2))) if z < -0.05 else r
        return z*size, r*size
    bm = bmesh.new()
    ga_rev(bm, M4, fn, nr, seg, mat_of=lambda i, k: 1 if ((k + i) % 8) < 3 else 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Drop tail', bm, [c_glossy(pfx + ' Drop', colors[0], rough=0.07, coat=1.0, emit=colors[0], es=0.15),
                                    c_glossy(pfx + ' Drop stripe', colors[1], rough=0.07, coat=1.0, emit=colors[1], es=0.15)], root, coll)


def acc_raindrops(ctx, at=((0.55, 0.98, 1.55, 0.20), (0.25, -1.08, 2.05, 0.24), (0.62, -0.86, 0.62, 0.17), (0.20, 1.22, 0.62, 0.21),
                           (0.80, 0.30, 0.22, 0.12), (-0.2, -1.20, 1.15, 0.15)), color='#5FC8FF'):
    """Puddle: raindrops falling round her (x, y, z, size). For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    for (x, y, z, sz) in at:
        ga_drop(bm, Vector((x, y, z + BP['lift'])), Vector((0.06, 0.0, 1.0)), Vector((1, 0, 0)), sz, seg=16)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Raindrops', bm, [c_glossy(pfx + ' Raindrop', color, rough=0.05, coat=1.0, emit=color, es=0.25)], root, coll)


# ---- Bramble

def ga_pinecone_keep(pole=(0.62, 0.0, 0.50), cut=0.30):
    """Body-wool filter for Bramble: curls only on the chest and belly, where no scales lie."""
    def make(BP):
        C0 = Vector(BP['torso_c']) + Vector((0, 0, BP['lift'])); Rr = Vector(BP['torso_r']); p0 = Vector(pole).normalized()

        def keep(p):
            d = Vector(((p.x - C0.x)/Rr.x, (p.y - C0.y)/Rr.y, (p.z - C0.z)/Rr.z))
            if d.length < 1e-6:
                return True
            return d.normalized().dot(p0) > cut - 0.16 or (p.z - BP['lift'] > 1.30 and p.x > C0.x - 0.05) or p.z - BP['lift'] < 0.62
        return keep
    return make


def acc_pinecone(ctx, base='#5E3A20', tip='#C08A4E', n=170, pole=(0.62, 0.0, 0.50), cut=0.30, pad=0.05, W=0.125, L=0.23, T=0.045,
                 lift_tip=0.085, z_hi=0.84, z_lo=-0.80):
    """Bramble: a pinecone for a back: thick round scales overlapping like shingles over the back,
    the sides and the rump, pointing away from the chest, dark at the root and pale at the lip.
    They are set out the way a real cone's are, on a spiral."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    C0 = Vector(BP['torso_c']) + Vector((0, 0, BP['lift'])); Rr = Vector(BP['torso_r'])
    p0 = Vector(pole).normalized()
    bm = bmesh.new(); lay = ga_wc(bm)
    cb, ct = Vector(col4(base)[:3]), Vector(col4(tip)[:3])
    for d in c_fib(n):
        c = d.dot(p0)
        if c > cut or d.z > z_hi or d.z < z_lo:
            continue
        P = C0 + Vector((d.x*(Rr.x + pad), d.y*(Rr.y + pad), d.z*(Rr.z + pad)))
        Nn = Vector((d.x/(Rr.x + pad), d.y/(Rr.y + pad), d.z/(Rr.z + pad))).normalized()
        Tn = -p0 + Nn*Nn.dot(p0)
        if Tn.length < 1e-4:
            continue
        Tn.normalize(); S = Nn.cross(Tn).normalized()
        sc = 0.86 + 0.30*(cut - c)/(cut + 1.0)
        r = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0)
        for v in r['verts']:
            x, y, z = v.co.x, v.co.z, v.co.y            # y runs from the root (-1) to the lip (+1)
            f = 0.5*(y + 1.0)
            wd = W*sc*(1.0 - 0.30*max(0.0, y)**2)*(0.55 + 0.45*math.sin(math.pi*min(1.0, f*1.15))**0.5)
            v.co = P + S*(x*wd) + Tn*((y*0.5 + 0.20)*L*sc) + Nn*(z*T*sc + lift_tip*sc*f**1.6 - 0.02)
            k = ga_step((f - 0.35)/0.6)
            cc = cb.lerp(ct, k)
            v[lay] = (cc.x, cc.y, cc.z, 1.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Pinecone', bm, [ga_vcol_mat(pfx + ' Pinecone', rough=0.55, sheen=0.25, coat=0.15)], root, coll)


def acc_twig_antlers(ctx, color='#7A4A2A', leaves=('#F28A1E', '#E0452A'), base_dir=(-0.02, 0.30, 0.95), L=0.50, leaf=0.40):
    """Bramble: little antlers like twigs: a stem with two short tines, round-tipped, and an autumn
    leaf caught on each (orange on his left, red on his right)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new(); lb = bmesh.new()
    polys = {1: [(x*leaf, y*leaf) for x, y in ga_lobed_leaf()], -1: [(x*leaf*1.15, y*leaf*1.15) for x, y in ga_oak_leaf()]}
    for s in (1, -1):
        B, Nn = w_surface(ctx, (base_dir[0], s*base_dir[1], base_dir[2]))
        up = Vector((-0.05, s*0.30, 1.0)).normalized()
        main = catmull_open([B - Nn*0.06, B + up*(L*0.42), B + up*(L*0.78) + Vector((0.0, s*0.07, 0.0)),
                             B + up*L + Vector((-0.02, s*0.16, 0.0))], 8)
        m = len(main)
        f2_sweep(bm, main, [0.046 - 0.022*i/(m - 1.0) for i in range(m)], ring=12, closed=False, caps=True)
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.026, matrix=Matrix.Translation(main[-1]))
        tips = []
        for (t, dv, ln) in ((0.46, (0.10, s*0.72, 0.55), 0.21), (0.74, (-0.08, -s*0.42, 0.80), 0.15)):
            p = ga_along(main, t); D = Vector(dv).normalized()
            pts = catmull_open([p, p + D*(ln*0.5) + Vector((0, 0, 0.012)), p + D*ln + Vector((0, 0, 0.035))], 6)
            f2_sweep(bm, pts, [0.030 - 0.012*i/(len(pts) - 1.0) for i in range(len(pts))], ring=10, closed=False, caps=True)
            bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.020, matrix=Matrix.Translation(pts[-1]))
            tips.append(pts[-1])
        Wn = Vector((1.0, s*0.12, 0.18)).normalized()
        V = (Vector((0.0, s*0.74, 0.62)) - Wn*Wn.dot(Vector((0.0, s*0.74, 0.62)))).normalized()
        U = V.cross(Wn).normalized()
        ga_prism_m(lb, polys[s], 0.016, tips[0] - V*0.015, U, V, Wn, mi=0 if s > 0 else 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Antlers', bm, [f2_mat(pfx + ' Antler', color, rough=0.55, sheen=0.3)], H, coll)
    f2_obj(pfx + ' Antler leaves', lb, [f2_mat(pfx + ' Leaf orange', leaves[0], rough=0.5, sheen=0.4),
                                        f2_mat(pfx + ' Leaf red', leaves[1], rough=0.5, sheen=0.4)], H, coll)


def acc_eye_patch(ctx, side='L', color='#FFF8EE', gx=0.185, gz=0.15, R=0.135, r=0.056, a0=-0.95, a1=1.25, n=5):
    """Bramble: a fluffy white patch round the outer side of one eye."""
    s = 1 if side == 'L' else -1
    pts = []
    for k in range(n):
        a = a0 + (a1 - a0)*k/(n - 1.0)
        rr = R + r*0.62
        pts.append((ga_face_pt(ctx, s*(gx + rr*math.cos(a)), gz + rr*math.sin(a), r*0.30)[0], r*(0.92 + 0.16*math.sin(2.3*k))))
    ga_head_puffs(ctx, 'Eye patch', pts, [color, w_mix(color, '#E8DCCB', 0.25), color], seed=5)


def acc_star_pendant(ctx, cord='#B9722E', star='#F5A52A', drop=0.30, R=0.46, size=0.12, es=0.5):
    """Bramble: a star on a cord round the neck, lying on the chest."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    nc = Vector(BP['neck_c']) + Vector((0, 0, BP['lift']))
    z_star = nc.z - BP['lift'] - 0.02 - drop - size*0.9
    P, d = ga_fleece_pt(ctx, z_star, 0.0, 0.03)
    pts = []
    for k in range(48):
        a = TAU*k/48; fr = (1.0 + math.cos(a))*0.5
        p = nc + Vector((math.cos(a)*R, math.sin(a)*R*1.06, -0.02 - drop*fr**2.2))
        pts.append(p.lerp(Vector((max(p.x, P.x + 0.005), p.y, p.z)), fr**3))
    cb = bmesh.new(); f2_sweep(cb, pts, [0.015]*48, ring=8, closed=True)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    f2_obj(pfx + ' Cord', cb, [f2_mat(pfx + ' Cord', cord, rough=0.6, sheen=0.3)], root, coll)
    sb = bmesh.new(); ga_star_solid(sb, P, (d + Vector((0, 0, 0.2))).normalized(), size, size*0.46)
    f2_obj(pfx + ' Star', sb, [c_glossy(pfx + ' Star', star, rough=0.22, coat=0.7, emit=star, es=es)], root, coll)


def acc_acorns(ctx, at=((0.74, 0.62, 0.35, 0.9), (0.60, -0.84, -0.5, -0.4), (0.98, -0.12, 1.3, 0.2)), nut='#C0752A', cap='#6E4426', size=0.23):
    """Bramble: acorns lying on the ground round him (x, y, which way each leans, how far). For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    for (x, y, az, lean) in at:
        A = Vector((math.cos(az)*math.sin(1.05 + 0.2*lean), math.sin(az)*math.sin(1.05 + 0.2*lean), math.cos(1.05 + 0.2*lean))).normalized()
        C = Vector((x, y, BP['lift'] + size*0.34)) - A*(size*0.45)
        M4 = c_frame_m4(C, A, Vector((0, 0, 1)))
        ga_lathe_m(bm, [(z*size, r*size) for z, r in ((0.0, 0.0), (0.015, 0.07), (0.07, 0.19), (0.22, 0.30), (0.42, 0.355), (0.62, 0.35))], 18, M4, mi=0)
        ga_lathe_m(bm, [(z*size, r*size) for z, r in ((0.56, 0.0), (0.56, 0.40), (0.64, 0.425), (0.78, 0.38), (0.90, 0.25), (0.97, 0.09), (0.99, 0.0))],
                   18, M4, mi=1)
        ga_lathe_m(bm, [(z*size, r*size) for z, r in ((0.95, 0.0), (0.95, 0.045), (1.10, 0.035), (1.13, 0.0))], 8, M4, mi=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Acorns', bm, [c_glossy(pfx + ' Acorn', nut, rough=0.28, coat=0.5), f2_mat(pfx + ' Acorn cap', cap, rough=0.65, sheen=0.2)],
           root, coll)

# ---- Gloam

def acc_feather_antennae(ctx, color='#DDF5CF', rib='#BFE8B0', base_dir=(0.10, 0.22, 0.95), L=1.0, n=13, barb=0.15, es=0.25):
    """Gloam: a moth's antennae: two feathers rising from the crown and curling out at the tips."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    rb = bmesh.new(); lb = bmesh.new()
    for s in (1, -1):
        B, Nn = w_surface(ctx, (base_dir[0], s*base_dir[1], base_dir[2]))
        keys = [B - Nn*0.05] + [B + Vector((x, s*y, z))*L for x, y, z in ((0.0, 0.03, 0.22), (0.0, 0.12, 0.44), (0.01, 0.27, 0.58),
                                                                              (0.02, 0.42, 0.57), (0.03, 0.50, 0.47))]
        ga_frond(rb, lb, catmull_open(keys, 10), n=n, L=barb, r0=0.017, ref=Vector((1, 0, 0)), lean=0.80, lift=0.06, W=0.20, t0=0.20, t1=0.97,
                 curl=0.15, droop=0.10)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    o = f2_obj(pfx + ' Antennae', lb, [c_glossy(pfx + ' Antenna', color, rough=0.5, coat=0.0, emit=color, es=es)], H, coll); w_solid(o, 0.008)
    f2_obj(pfx + ' Antenna ribs', rb, [f2_mat(pfx + ' Antenna rib', rib, rough=0.5, sheen=0.3)], H, coll)


def acc_moon_spots(ctx, color='#FFE45A', es=1.6,
                   body=((1.24, 0.42, 0.065, 0.5), (1.02, -0.35, 0.057, 2.2), (0.80, 0.30, 0.062, 4.0), (0.74, -0.62, 0.055, 1.2),
                         (1.16, 2.05, 0.062, 0.3), (0.88, 1.75, 0.057, 3.1), (1.10, -2.00, 0.062, 5.0), (0.80, -1.60, 0.055, 2.6),
                         (0.66, 2.50, 0.057, 1.7), (1.30, -0.62, -0.030, 0), (1.12, 0.05, -0.025, 0), (0.92, 0.72, -0.027, 0),
                         (0.90, -0.05, -0.022, 0), (0.66, -0.15, -0.027, 0), (0.70, 0.95, -0.025, 0), (1.00, -1.02, -0.025, 0),
                         (0.62, -1.15, -0.022, 0), (1.28, 1.62, -0.027, 0), (0.98, 2.35, -0.025, 0), (0.72, 1.45, -0.022, 0),
                         (1.24, -1.68, -0.027, 0), (0.92, -2.45, -0.025, 0), (0.60, -2.15, -0.022, 0), (0.62, 0.42, -0.020, 0)),
                   head=(((0.30, 0.42, 0.86), 0.062, 0.8), ((0.05, -0.50, 0.86), 0.071, 3.6), ((-0.40, 0.25, 0.88), 0.062, 2.0),
                         ((-0.55, -0.45, 0.62), 0.071, 5.2), ((0.44, -0.10, 0.90), -0.034, 0), ((0.10, 0.10, 1.0), -0.031, 0),
                         ((-0.10, 0.70, 0.70), -0.034, 0), ((-0.20, -0.75, 0.62), -0.031, 0), ((-0.70, 0.10, 0.70), -0.034, 0),
                         ((0.28, -0.60, 0.74), -0.027, 0), ((-0.45, 0.70, 0.40), -0.031, 0))):
    """Gloam: moons and stars shining in the midnight wool: crescents (each: height, angle round
    the body, size, turn) and round dots (a size below zero), and the same on the head by
    direction."""
    root, H, coll, pfx, BP = ctx['root'], ctx['H'], ctx['coll'], ctx['pfx'], ctx['BP']
    C0 = Vector(BP['torso_c']) + Vector((0, 0, BP['lift']))
    m = c_glossy(pfx + ' Moon spot', color, rough=0.25, coat=0.5, emit=color, es=es)

    def put(bm, P, Wn, sz, turn):
        if sz > 0:
            ga_croissant(bm, P + Wn*(sz*0.20), Wn, sz, sz*0.42, turn=turn)
        else:
            M4 = c_frame_m4(P + Wn*(-sz*0.25), Wn) @ Matrix.Diagonal((1.0, 1.0, 0.55, 1.0))
            bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=-sz, matrix=M4)

    bm = bmesh.new()
    for (z, ph, sz, turn) in body:
        P, d = ga_fleece_pt(ctx, z, ph, 0.0)
        Wn = (P - C0); Wn.z *= 0.6; Wn = (Wn.normalized() + d).normalized()
        put(bm, P, Wn, sz, turn)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Moon spots', bm, [m], root, coll)
    hw = bpy.data.objects.get(pfx + ' Head wool')
    hbvh = ga_mesh_bvh(hw) if hw is not None else ctx['bvh']
    hb = bmesh.new()
    for (dv, sz, turn) in head:
        d = Vector(dv).normalized()
        loc, nrm, idx, dist = hbvh.ray_cast(d*3.0, -d, 6.0)
        if loc is None:
            loc = w_surface(ctx, d)[0]
        put(hb, loc, d, sz, turn)
    bmesh.ops.recalc_face_normals(hb, faces=hb.faces[:])
    f2_obj(pfx + ' Moon spots head', hb, [m], H, coll)


GA_LUNA_FORE = ((-0.34, 0.30), (-0.14, 0.72), (0.14, 0.88), (0.48, 0.99), (0.78, 1.10), (1.02, 0.95), (1.22, 0.68), (1.38, 0.36))
GA_LUNA_HIND = ((-1.56, 0.24), (-1.40, 0.42), (-1.16, 0.62), (-0.90, 0.74), (-0.60, 0.76), (-0.34, 0.64), (-0.14, 0.34))


def acc_luna_wings(ctx, color='#CFF2B0', edge='#E8B84A', lead='#C98A8E', eye='#F2D43A', pupil='#2E3A34', vein='#A6DC8C', es=0.30,
                   at=(-0.30, 0.25, 1.38), sweep=0.34, size=1.22, thick=0.014, curl=0.06):
    """Gloam: a luna moth's wings from the shoulder blades: a broad forewing with a rosy leading
    edge, a round hindwing trailing a long curling tail, gold round every edge, an eye spot on
    each, and veins fanning out from the root. They glow a little."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    wb = bmesh.new(); vb = bmesh.new(); eb = bmesh.new(); tb = bmesh.new()
    nf = 7
    for s in (1, -1):
        A = Vector((at[0], s*at[1], at[2])) + lift
        U = Vector((-math.sin(sweep), s*math.cos(sweep), 0.0)); V = Vector((0, 0, 1)); Wn = Vector((math.cos(sweep), s*math.sin(sweep), 0.0))

        def pt(th, rr, U=U, V=V, Wn=Wn, A=A):
            """A point of the wing's surface at the angle th and the distance rr from its root."""
            return A + (U*math.cos(th) + V*math.sin(th))*(rr*size) + Wn*(curl*(rr*rr) - 0.02)

        for wi, keys in enumerate((GA_LUNA_FORE, GA_LUNA_HIND)):
            prof = [(q.x, q.y) for q in catmull_open([Vector((a, r, 0.0)) for a, r in keys], 7)]
            m = len(prof)
            rows = [[pt(th, r*fr) for th, r in prof] for fr in [0.935*f/(nf - 1.0) for f in range(1, nf)] + [1.0]]
            c0 = wb.verts.new(pt(0.0, 0.0))
            vv = [[wb.verts.new(q) for q in row] for row in rows]
            for j in range(m - 1):
                wb.faces.new((c0, vv[0][j], vv[0][j + 1]))
            for f in range(nf - 1):
                for j in range(m - 1):
                    fc = wb.faces.new((vv[f][j], vv[f][j + 1], vv[f + 1][j + 1], vv[f + 1][j]))
                    if f == nf - 2:
                        fc.material_index = 1
                    elif wi == 0 and j >= m - 5 and f >= 1:
                        fc.material_index = 2
            # veins
            for th in ((-0.05, 0.28, 0.60, 0.90, 1.16) if wi == 0 else (-0.48, -0.78, -1.08, -1.34)):
                k = min(range(m), key=lambda q: abs(prof[q][0] - th))
                rr = prof[k][1]*0.86
                pts = [pt(th, rr*q/9.0) for q in range(10)]
                f2_sweep(vb, pts, [0.0105 - 0.005*q/9.0 for q in range(10)], ring=6, closed=False, caps=True)
        # the eye spots: a gold ring round a dark middle, showing on both sides
        Ue, Ve = U, V
        for (th, rr, sz) in ((0.62, 0.64, 0.090), (-0.80, 0.50, 0.078)):
            Ce = pt(th, rr)
            ga_prism_m(eb, [(x*sz, y*sz) for x, y in c_poly('round')], thick + 0.012, Ce, Ue, Ve, Wn, mi=0, bevel=0.004)
            ga_prism_m(eb, [(x*sz*0.56, y*sz*0.56) for x, y in c_poly('round')], thick + 0.020, Ce - (Ue*math.cos(th) + Ve*math.sin(th))*(sz*0.18),
                       Ue, Ve, Wn, mi=1, bevel=0.004)
        # the tail: a ribbon from the hindwing's edge, curling out at its end
        T0 = pt(-1.02, 0.66)
        dz = min(1.0, (T0.z - lift.z - 0.09)/(0.68*size))       # the tail stops short of the ground
        tk = [T0, T0 + (U*0.05 - V*0.20*dz)*size, T0 + (U*(-0.02) - V*0.42*dz)*size, T0 + (U*0.06 - V*0.60*dz)*size,
              T0 + (U*0.20 - V*0.68*dz)*size, T0 + (U*0.30 - V*0.60*dz)*size]
        tp = catmull_open(tk, 8)
        mt = len(tp)
        w_ribbon(tb, tp, [0.15*(1.0 - 0.72*(i/(mt - 1.0))**0.7) + (0.035*math.sin(math.pi*max(0.0, (i/(mt - 1.0) - 0.78)/0.22)) if i/(mt - 1.0) > 0.78 else 0.0)
                          for i in range(mt)], thick, U)
    bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:]); bmesh.ops.recalc_face_normals(vb, faces=vb.faces[:])
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    mm = c_glossy(pfx + ' Wing', color, rough=0.45, coat=0.2, emit=color, es=es)
    me = f2_mat(pfx + ' Wing edge', edge, rough=0.45, sheen=0.3)
    ml = f2_mat(pfx + ' Wing lead', lead, rough=0.5, sheen=0.3)
    o = f2_obj(pfx + ' Wings', wb, [mm, me, ml], root, coll); w_solid(o, thick, offset=0.0)
    f2_obj(pfx + ' Wing tails', tb, [mm], root, coll)
    f2_obj(pfx + ' Wing veins', vb, [f2_mat(pfx + ' Wing vein', vein, rough=0.5, sheen=0.2)], root, coll)
    f2_obj(pfx + ' Wing eyes', eb, [c_glossy(pfx + ' Wing eye', eye, rough=0.3, coat=0.4, emit=eye, es=0.5),
                                    f2_mat(pfx + ' Wing pupil', pupil, rough=0.4)], root, coll)


def acc_ruff(ctx, pal=('#F7EEDD', '#FFF8EC', '#EFE2CC'), z=1.32, R=0.37, n=14, r=0.092, a_max=1.9, seed=7, name='Ruff'):
    """A ruff of pale wool round the front of the neck, two rows deep."""
    BP = ctx['BP']
    nc = Vector(BP['neck_c']) + Vector((0, 0, BP['lift']))
    rnd = random.Random(seed); pts = []
    for row, (dz, dR, k) in enumerate(((0.0, 0.0, 1.0), (-0.10, 0.045, 0.92))):
        for i in range(n):
            a = -a_max + 2.0*a_max*(i + 0.5*row)/(n - 1.0)
            if abs(a) > a_max + 0.05:
                continue
            a += rnd.uniform(-0.05, 0.05)
            pts.append((Vector((nc.x + math.cos(a)*(R + dR + rnd.uniform(-0.02, 0.02)), nc.y + math.sin(a)*(R + dR)*1.08,
                                z + BP['lift'] + dz + rnd.uniform(-0.025, 0.025))), r*k*rnd.uniform(0.72, 1.22)))
    ga_puffs(ctx, name, pts, pal, seed)


def acc_held_star(ctx, color='#FFE27A', es=3.0, R=0.15, fwd=0.03, up=0.03, tilt=0.15):
    """Gloam: a glowing star held between both hooves."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    C = (ga_hand(ctx, 'L')[0] + ga_hand(ctx, 'R')[0])*0.5 + Vector((fwd, 0.0, up))
    bm = bmesh.new(); ga_star_solid(bm, C, Vector((1.0, 0.0, tilt)), R, R*0.50)
    f2_obj(pfx + ' Held star', bm, [c_glossy(pfx + ' Held star', color, rough=0.2, coat=0.6, emit=color, es=es)], root, coll)


# ---- Dune

def acc_shell_horns(ctx, center=(-0.05, 0.52, 0.47), axis=(0.86, 0.40, 0.30), c0=0.235, q=0.37, turns=2.35, mouth=2.3, wind=-1.0, bulge=0.05,
                    ribs=13, color='#8E4E2C', dark='#5E2F1B', rough=0.5, coat=0.3, emit=None, es=0.0, cols=None):
    """Dune: horns coiled flat like ammonite shells, one each side of the crown: the thick end
    comes out of the wool by the head, sweeps up over the top and winds in to the middle, each
    turn lying against the last, ribbed all the way. With `cols` each rib takes the next of
    those colours (Opaline's mother-of-pearl), the grooves between them `dark`."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    k = -math.log((1.0 - q)/(1.0 + q))/TAU*0.94          # each turn just overlaps the one outside it
    bm = bmesh.new()
    for s in (1, -1):
        A = Vector((axis[0], s*axis[1], axis[2])).normalized()
        U = (Vector((0, 0, 1)) - A*A.z).normalized()
        V = A.cross(U).normalized()*s
        Cs = Vector((center[0], s*center[1], center[2]))
        phm = TAU*turns; n = int(44*turns); pre = 6
        path = []; rad = []; phs = []
        for i in range(-pre, n + 1):
            ph = phm*i/n
            c = c0*math.exp(-k*ph)
            a = mouth + wind*ph
            sink = 0.0 if i >= 0 else 0.10*(i/float(pre))**2
            path.append(Cs + (U*math.cos(a) + V*math.sin(a))*c + A*(bulge*(1.0 - c/c0) - sink))
            t = max(0.0, i/float(n))
            tip = math.sqrt(max(0.0, 1.0 - max(0.0, (t - 0.975)/0.025)**2)) if t > 0.975 else 1.0
            rad.append(max(0.004, q*c*(1.0 + 0.055*math.cos(ribs*ph))*tip))
            phs.append(ph)
        nc = len(cols) if cols else 1

        def mat_of(i, phs=phs, nc=nc):
            x = ribs*phs[min(i, len(phs) - 1)]
            return nc if math.cos(x) < -0.45 else int(math.floor((x + math.pi)/TAU)) % nc
        ga_tube(bm, path, rad, ring=18, closed=False, caps=True, mat_of=mat_of)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    tops = [c_glossy(pfx + ' Shell %d' % j, c, rough=rough, coat=coat, emit=emit and c, es=es) for j, c in enumerate(cols)] if cols else \
           [c_glossy(pfx + ' Shell', color, rough=rough, coat=coat, emit=emit, es=es)]
    f2_obj(pfx + ' Horns', bm, tops + [c_glossy(pfx + ' Shell rib', dark, rough=rough + 0.1, coat=coat*0.7, emit=emit, es=es)], H, coll)


def acc_pebbles(ctx, at=((0.80, 0.55, 0.07, 0.062), (0.98, -0.28, 0.24, 0.075), (0.42, -0.95, 0.06, 0.055), (0.60, 0.94, 0.30, 0.046),
                         (-0.25, 1.02, 0.07, 0.060), (0.86, -0.72, 0.12, 0.042)), color='#B4552E', seed=7):
    """Dune: pebbles kicked up out of the sand (x, y, z, size). For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    rnd = random.Random(seed); bm = bmesh.new()
    for (x, y, z, sz) in at:
        X = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.4, 0.4))).normalized()
        Y = X.orthogonal().normalized(); Z = X.cross(Y)
        f2_superell(bm, Vector((x, y, z + BP['lift'])), X, Y, Z, (sz, sz*0.78, sz*0.62), e=(0.75, 0.75, 0.65), seg=14, rings=8)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Pebbles', bm, [f2_mat(pfx + ' Pebble', color, rough=0.6, sheen=0.2)], root, coll)


# ---- Nori

def acc_blaze(ctx, color='#FDFBFF', w=0.050, z0=0.02, z1=0.42):
    """Nori: the white of the muzzle running up between the eyes to the brow."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    hh = (z1 - z0)*0.5
    poly = c_poly('rrect', w=w, h=hh, r=w*0.95)
    bm = bmesh.new()
    ga_face_decal(ctx, bm, [(x*(1.0 + 0.35*max(0.0, -y/hh)), y) for x, y in poly], 0.0, z0 + hh, off=0.004, rings=3)
    f2_obj(pfx + ' Blaze', bm, [f2_mat(pfx + ' Blaze', color, rough=0.46, sheen=0.4)], H, coll)


def acc_star_freckles(ctx, color='#FFD23F', es=0.6, at=((0.285, -0.030, 0.028, 0.2), (0.345, 0.035, 0.020, 0.9), (0.235, 0.050, 0.017, 0.5),
                                                          (0.320, -0.095, 0.016, 1.4))):
    """Nori: a few gold stars on each cheek, like freckles (y, z, size, turn)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for s in (1, -1):
        for (y, z, sz, rot) in at:
            ga_face_decal(ctx, bm, [(x*sz, yy*sz) for x, yy in c_poly('star', n=5, r2=0.48, round=1, rot=math.pi/2 + s*rot)], s*y, z, off=0.006, rings=1)
    f2_obj(pfx + ' Star freckles', bm, [c_glossy(pfx + ' Star freckle', color, rough=0.35, coat=0.3, emit=color, es=es)], H, coll)


def acc_kelp_sprouts(ctx, color='#7DBA2E', stem='#4E8A22', at=(0.0, 0.30, 0.95), size=0.85):
    """Nori: two sprouts of kelp growing from the crown, three ruffled blades each."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    kb = bmesh.new(); sb = bmesh.new()
    for s in (1, -1):
        B, Nn = w_surface(ctx, (at[0], s*at[1], at[2]))
        top = B + Vector((0.0, s*0.02, 0.17))*size
        f2_sweep(sb, [B - Nn*0.05, B.lerp(top, 0.5) + Vector((0.0, s*0.004, 0.0)), top], [0.030, 0.026, 0.022], ring=10, closed=False, caps=True)
        for (keys, w, ph) in ((((0.0, 0.10, 0.17), (0.0, 0.28, 0.25), (0.02, 0.44, 0.17), (0.03, 0.52, 0.04)), 0.070, 0.4),
                              (((0.0, -0.03, 0.20), (0.0, -0.10, 0.36), (0.02, -0.22, 0.46), (0.03, -0.34, 0.44)), 0.062, 1.9),
                              (((0.05, 0.05, 0.14), (0.12, 0.13, 0.23), (0.20, 0.21, 0.22)), 0.048, 3.1)):
            path = catmull_open([top - Vector((0, 0, 0.02))] + [top + Vector((x, s*y, z))*size for x, y, z in keys], 9)
            ga_kelp(kb, path, w*size, face=Vector((1.0, 0.0, 0.15)), wave=0.024, freq=2.6, phase=ph)
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    o = f2_obj(pfx + ' Kelp sprouts', kb, [c_glossy(pfx + ' Kelp', color, rough=0.35, coat=0.5)], H, coll); w_solid(o, 0.014)
    f2_obj(pfx + ' Kelp stems', sb, [f2_mat(pfx + ' Kelp stem', stem, rough=0.45, sheen=0.3)], H, coll)


def acc_kelp_garland(ctx, color='#5E9E26', light='#7DBA2E', z=0.86, sway=0.07, w=0.062, off=0.030,
                     tails=((0.55, 0.34, 0.6), (-0.80, 0.28, 2.0), (1.95, 0.30, 3.3), (-2.05, 0.26, 4.4), (-0.10, 0.20, 5.2))):
    """Nori: a garland of kelp round the waist, higher on one hip than the other, with loose blades
    hanging from it (each: angle round the body, length, ruffle phase)."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    n = 56; path = []; face = []
    for i in range(n):
        ph = TAU*i/n
        P, d = ga_fleece_pt(ctx, z + sway*math.sin(ph - 0.5), ph, off)
        path.append(P); face.append(d)
    # even out the bumps of the curls underneath
    for _ in range(2):
        path = [(path[i - 1] + path[i]*2.0 + path[(i + 1) % n])*0.25 for i in range(n)]
    gb = bmesh.new(); tb = bmesh.new()
    ga_kelp(gb, path, w, face=face, wave=0.022, freq=9.0, closed=True)
    for (ph, L, phs) in tails:
        i = int(round(ph/TAU*n)) % n
        P = path[i]; d = face[i]; tg = (path[(i + 1) % n] - path[i - 1]).normalized()
        keys = [P + Vector((0, 0, 0.02)), P + d*0.045 - Vector((0, 0, L*0.35)), P + d*0.030 + tg*0.035 - Vector((0, 0, L*0.70)),
                P + d*0.075 - tg*0.01 - Vector((0, 0, L))]
        ga_kelp(tb, catmull_open(keys, 8), w*0.80, face=d, wave=0.024, freq=2.2, phase=phs)
    o = f2_obj(pfx + ' Kelp garland', gb, [c_glossy(pfx + ' Kelp dark', color, rough=0.35, coat=0.5)], root, coll); w_solid(o, 0.014)
    o2 = f2_obj(pfx + ' Kelp tails', tb, [c_glossy(pfx + ' Kelp', light, rough=0.35, coat=0.5)], root, coll); w_solid(o2, 0.014)


def acc_starfish(ctx, color='#FF8A2A', bump='#FFC078', dark='#5A2A14', cheek='#FF5A6A', R=0.215, fwd=0.035, up=0.0, tilt=0.22, turn=0.18):
    """Nori: a smiling starfish hugged to the chest: five plump arms, a row of pale bumps down
    each, two happy closed eyes, a smile and rosy cheeks."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    C = (ga_hand(ctx, 'L')[0] + ga_hand(ctx, 'R')[0])*0.5 + Vector((fwd, 0.0, up))
    Wn = Vector((1.0, 0.0, tilt)).normalized()
    U, V = c_basis(Wn)
    depth = R*0.44
    bm = bmesh.new(); ga_star_solid(bm, C, Wn, R, depth, n=5, r2=0.50, turn=turn)
    f2_obj(pfx + ' Starfish', bm, [c_glossy(pfx + ' Starfish', color, rough=0.4, coat=0.3)], root, coll)
    F = C + Wn*(depth*0.5)
    db = bmesh.new()
    for j in range(5):
        a = math.pi/2 + turn + TAU*j/5
        for q, rr in enumerate((0.50, 0.66, 0.80)):
            M4 = c_frame_m4(F + (U*math.cos(a) + V*math.sin(a))*(R*rr) - Wn*0.004, Wn) @ Matrix.Diagonal((1.0, 1.0, 0.5, 1.0))
            bmesh.ops.create_uvsphere(db, u_segments=8, v_segments=5, radius=R*(0.058 - 0.010*q), matrix=M4)
    f2_obj(pfx + ' Starfish bumps', db, [f2_mat(pfx + ' Starfish bump', bump, rough=0.5)], root, coll)
    fb = bmesh.new()
    for sx in (1, -1):                                # the eyes: two happy arcs
        Ce = F + U*(sx*R*0.20) + V*(R*0.06) + Wn*0.002
        pts = [Ce + (U*math.cos(a) + V*math.sin(a))*(R*0.085) for a in [math.pi*(0.12 + 0.76*q/8.0) for q in range(9)]]
        f2_sweep(fb, pts, [R*0.026*(0.55 + 0.45*math.sin(math.pi*q/8.0)) for q in range(9)], ring=6, closed=False, caps=True)
    Cm = F - V*(R*0.06) + Wn*0.002                    # the smile
    pts = [Cm + (U*math.cos(a) + V*math.sin(a))*(R*0.13) for a in [math.pi*(1.20 + 0.60*q/10.0) for q in range(11)]]
    f2_sweep(fb, pts, [R*0.024*(0.55 + 0.45*math.sin(math.pi*q/10.0)) for q in range(11)], ring=6, closed=False, caps=True)
    n0 = len(fb.faces)
    for sx in (1, -1):                                # the cheeks
        M4 = c_frame_m4(F + U*(sx*R*0.34) - V*(R*0.07), Wn) @ Matrix.Diagonal((1.0, 1.0, 0.25, 1.0))
        bmesh.ops.create_uvsphere(fb, u_segments=10, v_segments=6, radius=R*0.075, matrix=M4)
    fb.faces.ensure_lookup_table()
    for q in range(n0, len(fb.faces)):
        fb.faces[q].material_index = 1
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' Starfish face', fb, [f2_mat(pfx + ' Starfish eye', dark, rough=0.4), f2_mat(pfx + ' Starfish cheek', cheek, rough=0.5)], root, coll)


def acc_bubbles(ctx, at=((0.30, 1.00, 2.30, 0.150), (0.50, 0.72, 2.02, 0.075), (0.30, -1.12, 1.25, 0.090), (0.60, -0.92, 0.52, 0.060),
                         (0.10, 1.20, 0.80, 0.050)), tint='#DDF4FF'):
    """Nori: bubbles drifting up round her (x, y, z, size). For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    mg = ga_glass(pfx + ' Bubble', tint, alpha=0.18, ior=1.03, film=480.0)
    b_ = next(n for n in mg.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b_.inputs['Roughness'].default_value = 0.06; b_.inputs['Specular IOR Level'].default_value = 0.30
    bm = bmesh.new()
    for (x, y, z, r) in at:
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=r, matrix=Matrix.Translation(Vector((x, y, z + BP['lift']))))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' Bubbles', bm, [mg], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.003
# ---- Opaline

GA_PEARL = ('#FFEBCB', '#FFC0DC', '#D8BCFF', '#B6EED8', '#BAD6FF', '#FFDCA6')


def ga_pearl_wool(k, c, rnd):
    """Opaline's fleece: mother-of-pearl, the pastel shifting from curl to curl with where it lies."""
    v = math.sin(c.x*3.1 + 0.4) + math.sin(c.y*2.7 + 1.3) + math.sin(c.z*3.5 + 2.2) + rnd.uniform(-0.35, 0.35)
    return GA_PEARL[int((v + 3.4)/6.8*len(GA_PEARL)*1.999) % len(GA_PEARL)]


def acc_lashes(ctx, color='#3A1E4A', gx=0.185, gz=0.15, R=0.135, out=0.22, n=3, L=0.085, r=0.016, a0=0.30, a1=1.05):
    """Opaline: long lashes sweeping up from the outer corner of each eye."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    Up = Vector((0, 0, 1))
    for s in (1, -1):
        loc, nrm, C = ga_eye_frame(ctx, s, gx, gz, R, out)
        dep = R*max(0.12, out*0.92); rr = math.sqrt(max(0.0, R*R - dep*dep))
        Out = Vector((0, s, 0))
        for k in range(n):
            a = a0 + (a1 - a0)*k/max(1, n - 1)
            p0 = C - nrm*dep + (Out*math.cos(a) + Up*math.sin(a))*rr*0.995
            d = (Out*math.cos(a + 0.15) + Up*math.sin(a + 0.15) + nrm*0.10).normalized()
            Lk = L*(1.0 - 0.12*abs(k - (n - 1)*0.5))
            pts = [p0 + d*(Lk*t/5.0) + Up*(0.020*(t/5.0)**2) for t in range(6)]
            f2_sweep(bm, pts, [r*(1.0 - 0.72*t/5.0) for t in range(6)], ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Lashes', bm, [f2_mat(pfx + ' Lash long', color, rough=0.4)], H, coll)


def acc_eye_sparkles(ctx, color='#FFFFFF', gx=0.185, gz=0.15, R=0.135, out=0.22, look=(1.0, -0.05, 0.05), at=(0.0, -0.30, 0.40), size=0.036, es=6.0):
    """Opaline: a four-pointed sparkle in each eye, beside the catchlights."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for s in (1, -1):
        loc, nrm, C = ga_eye_frame(ctx, s, gx, gz, R, out)
        g = Vector((look[0], s*look[1], look[2])).normalized()
        Wn = (g + Vector(at)).normalized()
        ga_star_solid(bm, C + Wn*(R*1.022), Wn, size, 0.008, n=4, r2=0.32)
    f2_obj(pfx + ' Eye sparkles', bm, [c_glossy(pfx + ' Sparkle', color, rough=0.1, coat=0.0, emit=color, es=es)], H, coll)


def ga_collar_z(BP, r, top=1.44, drop=0.32, r0=0.30, r1=0.56):
    """The height at which Opaline's collar lies at the distance r from the neck."""
    return top - drop*max(0.0, (r - r0)/(r1 - r0))**1.4 + BP['lift']


def acc_ruffle_collar(ctx, color='#FFF3DC', under='#F2DDB8', r0=0.30, r1=0.56, ruffles=13, amp=0.045, nr=8):
    """Opaline: a ruffled collar lying over the shoulders: a ring of cloth whose outer edge
    waves up and down in deep ruffles."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    nc = Vector(BP['neck_c'])
    M4 = Matrix.Translation(Vector((nc.x, nc.y, 0.0)))
    seg = ruffles*8

    def fn(i, k):
        t = i/float(nr)
        r = r0 + (r1 - r0)*t
        return ga_collar_z(BP, r, r0=r0, r1=r1) + amp*t**1.3*math.sin(ruffles*TAU*k/seg), r*(1.0 + 0.03*t*math.cos(ruffles*TAU*k/seg))
    bm = bmesh.new()
    ga_rev(bm, M4, fn, nr, seg)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.z < 0:
        for fc in bm.faces:
            fc.normal_flip()
    o = f2_obj(pfx + ' Collar', bm, [f2_mat(pfx + ' Collar', color, rough=0.5, sheen=0.5), f2_mat(pfx + ' Collar under', under, rough=0.55, sheen=0.4)],
               root, coll)
    md = w_solid(o, 0.016).modifiers['solid']; md.material_offset = 1; md.material_offset_rim = 0


def acc_pearls(ctx, color='#FFF8F0', glow='#FFE4F2', strands=((0.405, 0.036, 2.25), (0.50, 0.032, 2.05)), star='#FF3F98', star_R=0.125, es=0.6):
    """Opaline: two strands of pearls lying on the collar (each: distance from the neck, pearl
    size, how far round to each side they run), and a pink star brooch where they meet in front."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    nc = Vector(BP['neck_c'])
    bm = bmesh.new()
    for (Rs, rp, amax) in strands:
        n = max(3, int(2.0*amax*Rs/(2.0*rp*1.03)))
        for i in range(n + 1):
            a = -amax + 2.0*amax*i/n
            p = Vector((nc.x + Rs*math.cos(a), nc.y + Rs*1.04*math.sin(a), ga_collar_z(BP, Rs) + rp*0.80))
            bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=rp, matrix=Matrix.Translation(p))
    f2_obj(pfx + ' Pearls', bm, [c_glossy(pfx + ' Pearl', color, rough=0.16, coat=1.0, emit=glow, es=0.12)], root, coll)
    Rb = strands[-1][0] + 0.055
    C = Vector((nc.x + Rb, 0.0, ga_collar_z(BP, Rb) + 0.035))
    sb = bmesh.new(); ga_star_solid(sb, C, Vector((1.0, 0.0, 0.55)), star_R, star_R*0.46)
    f2_obj(pfx + ' Star', sb, [c_glossy(pfx + ' Star', star, rough=0.22, coat=0.8, emit=star, es=es)], root, coll)


def ga_fan_shell(bm, O, U, V, Wn, R, spread=1.25, ribs=9, dish=0.16, nr=10, edge=0.045, power=2.0):
    """A scallop shell's half as a ribbed fan: its hinge at O, opening along V (U across), dished
    toward Wn. Each rib takes the next material index."""
    na = ribs*6
    rows = []
    for i in range(nr + 1):
        t = i/float(nr)
        row = []
        for j in range(na + 1):
            f = j/float(na)
            th = -spread + 2.0*spread*f
            rib = 0.5 - 0.5*math.cos(TAU*ribs*f)             # 0 in a groove, 1 on a rib's crown
            r = R*t*(1.0 - edge*(1.0 - rib)*t)
            row.append(O + (U*math.sin(th) + V*math.cos(th))*r + Wn*(dish*R*t**power + 0.035*R*t*rib))
        rows.append(row)
    vv = [[bm.verts.new(p) for p in r] for r in rows]
    for i in range(nr):
        for j in range(na):
            fc = bm.faces.new((vv[i][j], vv[i][j + 1], vv[i + 1][j + 1], vv[i + 1][j]))
            fc.material_index = (j*ribs//na) % 4


def acc_opal_shell(ctx, cols=('#FFB4DA', '#D2B4FF', '#B0E2FF', '#FFE2A8'), R=1.60, Rb=1.50, dish=0.19, es=0.25):
    """Opaline: the scallop shell she rides in: one half standing open behind her like a fan and
    one lying under her hooves, opal in four pale colours rib by rib. It rests on the ground, and
    she stands in it (her recipe lifts her by the bowl's depth). For stills only."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    mats = [c_glossy(pfx + ' Opal %d' % k, c, rough=0.2, coat=0.9, emit=c, es=es) for k, c in enumerate(cols)]
    bb = bmesh.new()
    ga_fan_shell(bb, Vector((-0.58, 0.0, 0.10)), Vector((0, 1, 0)), Vector((-0.30, 0.0, 0.954)), Vector((0.954, 0.0, 0.30)), R)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    o = f2_obj(pfx + ' Shell back', bb, mats, root, coll); w_solid(o, 0.035)
    lb = bmesh.new()
    ga_fan_shell(lb, Vector((-0.62, 0.0, 0.06)), Vector((0, 1, 0)), Vector((0.985, 0.0, -0.05)), Vector((0.05, 0.0, 0.985)), Rb, dish=dish, nr=16, power=3.5)
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    o2 = f2_obj(pfx + ' Shell bowl', lb, mats, root, coll); w_solid(o2, 0.035)


# ---- Cumulus

def ga_waist_keep(z=0.80):
    """Body-wool filter for Cumulus: curls only above the waist, where his twister begins."""
    def make(BP):
        return lambda p: p.z - BP['lift'] > z
    return make


GA_STORM = ['#5A4E72', '#6A5E84', '#4C4264', '#766A92']


def acc_storm_cloud(ctx, pal=None, seed=41,
                    puffs=((-0.08, 0.00, 0.92, 0.46), (-0.05, 0.50, 0.80, 0.40), (-0.05, -0.50, 0.80, 0.40), (-0.50, 0.05, 0.86, 0.42),
                           (0.30, 0.00, 0.86, 0.24), (0.28, 0.30, 0.79, 0.22), (0.28, -0.30, 0.79, 0.22), (0.16, 0.62, 0.70, 0.20),
                           (0.16, -0.62, 0.70, 0.20), (-0.02, 0.22, 1.12, 0.30), (-0.20, -0.20, 1.14, 0.28), (-0.40, 0.30, 1.06, 0.28),
                           (-0.10, 0.74, 0.98, 0.28), (-0.12, -0.72, 0.94, 0.26), (-0.74, 0.40, 0.80, 0.30), (-0.78, -0.30, 0.74, 0.28),
                           (-0.66, 0.05, 1.02, 0.26), (-0.46, -0.72, 0.62, 0.26), (-0.50, 0.74, 0.64, 0.26)),
                    trail=((-0.30, 0.98, 0.74, 0.32), (-0.15, -0.95, 0.66, 0.28), (-0.50, 1.20, 0.82, 0.24), (-0.76, 1.04, 0.92, 0.22),
                           (-0.30, 1.30, 0.62, 0.18), (-0.24, -1.20, 0.56, 0.20))):
    """Cumulus: the storm cloud he carries for a crown: a few great dark masses heaped over the
    head with smaller ones billowing out of them (x, y, z in the head's own space, size). The
    cloud trails off wide to both sides in the stills; that part is its own object, left out of
    the game model, where a cloud twice the pilot's width would be in the way."""
    ga_head_puffs(ctx, 'Storm cloud', [((x, y, z), r) for x, y, z, r in puffs], pal or GA_STORM, seed=seed, sub=3, lump=0.13)
    ga_head_puffs(ctx, 'Storm trail', [((x, y, z), r) for x, y, z, r in trail], pal or GA_STORM, seed=seed + 1, sub=3, lump=0.13)


def acc_brow_flower(ctx, color='#FFFFFF', d=(0.80, 0.0, 0.60), R=0.075, r=0.056, off=0.125):
    """Cumulus: a white tuft on the brow, five round petals like a star, standing out of the fringe."""
    P, Nn = ga_head_pt(ctx, d, off)
    U, V = c_basis(Nn)
    pts = [(P + Nn*0.02, r*0.85)]
    for k in range(5):
        a = math.pi/2 + TAU*k/5
        pts.append((P + (U*math.cos(a) + V*math.sin(a))*R, r))
    ga_head_puffs(ctx, 'Brow flower', pts, [color], seed=9, lump=0.08)


def acc_twister(ctx, cols=('#FFFFFF', '#A9B6E2'), rim=('#B8B0C8', '#C8C0D6', '#A8A0B8'), z_top=0.88, z_bot=0.03, r_top=0.60, r_bot=0.035, turns=4.25,
                flare=1.25, wob=0.10, bend=(0.16, -0.10), streak='#FFFFFF', hooves=((0.33, 0.20, 0.52), (0.24, -0.20, 0.36))):
    """Cumulus: a twister where his legs would be: a funnel of wind narrowing to a point on the
    ground, its rings stacked off-centre so it winds as it falls, in two pale bands, with a
    fluffy rim where it meets the fleece, two hooves peeking out of it and loose streaks of wind
    circling it."""
    root, coll, pfx, BP, M = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M']
    lift = Vector((0, 0, BP['lift']))
    C0 = Vector(BP['torso_c'])
    ga_hide(ctx, 'Legs', 'Hooves')
    nr, seg = 44, 40

    def axis(t):
        return Vector((C0.x + bend[0]*t*t, C0.y + bend[1]*math.sin(math.pi*t)*t, z_top + (z_bot - z_top)*t)) + lift

    def rad(t):
        return r_bot + (r_top - r_bot)*(1.0 - t)**flare

    bm = bmesh.new()
    rings = []
    for i in range(nr + 1):
        t = i/float(nr)
        c = axis(t); R = rad(t)
        row = []
        for k in range(seg):
            ph = TAU*k/seg
            w = 1.0 + wob*math.cos(ph - TAU*turns*t)
            row.append(bm.verts.new(c + Vector((math.cos(ph), math.sin(ph), 0.0))*(R*w)))
        rings.append(row)
    for i in range(nr):
        t = (i + 0.5)/nr
        for k in range(seg):
            fc = bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
            fc.material_index = 1 if ((turns*t - (k + 0.5)/seg) % 1.0) < 0.42 else 0
    tip = bm.verts.new(axis(1.0) - Vector((0, 0, 0.015)))
    for k in range(seg):
        bm.faces.new((rings[nr][k], rings[nr][(k + 1) % seg], tip))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Twister', bm, [c_glossy(pfx + ' Twister', cols[0], rough=0.35, coat=0.4, emit=cols[0], es=0.22),
                                  c_glossy(pfx + ' Twister band', cols[1], rough=0.35, coat=0.4)], root, coll)
    # the fluffy rim
    rnd = random.Random(13); pts = []
    for k in range(15):
        a = TAU*(k + 0.3*rnd.random())/15
        pts.append((axis(0.0) + Vector((math.cos(a), math.sin(a), 0.0))*(r_top*0.97) + Vector((0, 0, rnd.uniform(-0.02, 0.04))), rnd.uniform(0.085, 0.125)))
    ga_puffs(ctx, 'Twister rim', pts, rim, seed=13)
    # two hooves peeking out
    hb = bmesh.new(); lb = bmesh.new()
    for (x, y, z) in hooves:
        C = Vector((x, y, z)) + lift
        X = Vector((0.80, 0.25*(1 if y > 0 else -1), -0.55)).normalized()
        Y = Vector((0, 0, 1)).cross(X).normalized(); Z = X.cross(Y).normalized()
        c_hoof(hb, C, X, Y, Z, (BP['hoof'][0], BP['hoof'][1], BP['hoof_h']*0.5), e=BP['hoof_e'], gap=0.014)
        f2_sweep(lb, [C - X*0.22, C - X*0.10, C - X*0.02], [BP['leg_r']]*3, ring=12, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    f2_obj(pfx + ' Twister hooves', hb, [M['hoof']], root, coll)
    f2_obj(pfx + ' Twister legs', lb, [M['limb']], root, coll)
    # streaks of wind circling the funnel
    sb = bmesh.new()
    for (ta, tb, ph0, out) in ((0.10, 0.46, 0.6, 0.10), (0.42, 0.80, 3.4, 0.09), (0.02, 0.24, 4.3, 0.13)):
        pts = []; n = 36
        for q in range(n + 1):
            u = q/float(n); t = ta + (tb - ta)*u
            ph = ph0 + TAU*1.15*u
            pts.append(axis(t) + Vector((math.cos(ph), math.sin(ph), 0.0))*(rad(t)*(1.0 + wob) + out))
        w_ribbon(sb, pts, [0.012 + 0.055*math.sin(math.pi*q/float(n))**0.8 for q in range(n + 1)], 0.012, Vector((0, 0, 1)))
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Twister streaks', sb, [c_glossy(pfx + ' Wind', streak, rough=0.3, coat=0.3, emit=streak, es=0.3)], root, coll)


def ga_wind_track(M0, th1=0.9, bend=0.30, ds=0.01, n=320):
    """The line a gust follows over the ground: straight out from M0, swinging round by th1 within
    `bend`. Returns a function: distance along it -> (the point, the level direction across it)."""
    pts = []; p = Vector((M0.x, M0.y, 0.0))
    for i in range(n + 1):
        f = min(1.0, i*ds/bend); th = th1*f*f*(3.0 - 2.0*f)
        pts.append((p.copy(), Vector((-math.sin(th), math.cos(th), 0.0))))
        p = p + Vector((math.cos(th), math.sin(th), 0.0))*ds
    return lambda s: pts[max(0, min(n, int(round(s/ds))))]


def ga_swoosh(bm, track, z0, s0, v0, ang, L, curl_r, curl_dir, w_max, thick=0.018, layer=0.0, turns=1.2, mi=0):
    """A stream of wind drawn flat in the upright sheet over a ga_wind_track: it leaves (s0 along,
    v0 up) at the angle `ang`, widens to w_max, runs L and rolls up into a curl (up for curl_dir
    1, down for -1) that thins to nothing. `layer` sets it off the sheet, so streams overlap."""
    cl = []; wd = []
    n1 = 18
    wc = min(w_max, 0.55*curl_r)
    for q in range(n1 + 1):
        f = q/float(n1)
        cl.append((s0 + L*f*math.cos(ang), v0 + L*f*math.sin(ang)))
        wd.append(0.014 + (w_max - 0.014)*math.sin(math.pi*min(1.0, f/0.62)*0.5)**1.2 if f < 0.62 else w_max + (wc - w_max)*((f - 0.62)/0.38)**1.5)
    es, ev = cl[-1]
    nx, nv = -math.sin(ang)*curl_dir, math.cos(ang)*curl_dir
    cs, cv = es + nx*curl_r, ev + nv*curl_r
    a0 = math.atan2(ev - cv, es - cs)
    n2 = int(30*turns)
    for q in range(1, n2 + 1):
        f = q/float(n2)
        a = a0 + curl_dir*TAU*turns*f
        rr = curl_r*(1.0 - 0.72*f)
        cl.append((cs + rr*math.cos(a), cv + rr*math.sin(a)))
        wd.append(max(0.006, wc*(1.0 - 0.90*f)))
    N = len(cl)
    Z = Vector((0, 0, 1))

    def p3(s, v, off):
        P, Nh = track(s)
        return P + Z*(z0 + v) + Nh*(layer + off)
    rows = []
    for i in range(N):
        a, b = cl[max(0, i - 1)], cl[min(N - 1, i + 1)]
        tx, tv = b[0] - a[0], b[1] - a[1]
        tl = math.hypot(tx, tv) or 1.0
        nx2, nv2 = -tv/tl, tx/tl
        h = wd[i]*0.5
        L2 = (cl[i][0] + nx2*h, cl[i][1] + nv2*h); R2 = (cl[i][0] - nx2*h, cl[i][1] - nv2*h)
        rows.append([bm.verts.new(p3(L2[0], L2[1], thick*0.5)), bm.verts.new(p3(R2[0], R2[1], thick*0.5)),
                     bm.verts.new(p3(R2[0], R2[1], -thick*0.5)), bm.verts.new(p3(L2[0], L2[1], -thick*0.5))])
    for i in range(N - 1):
        a, b = rows[i], rows[i + 1]
        for k in range(4):
            f = bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k])); f.material_index = mi
    f = bm.faces.new(list(reversed(rows[0]))); f.material_index = mi
    f = bm.faces.new(rows[-1]); f.material_index = mi


def acc_gust(ctx, cols=('#FFFFFF', '#CFE6FF'), es=0.35, mouth=(0.56, 0.0, -0.26), th1=0.9,
             streams=((0.04, 0.00, 0.02, 0.95, 0.19, -1, 0.17, 0.0, 0), (0.04, 0.015, 0.10, 0.70, 0.10, 1, 0.10, 0.035, 1),
                      (0.04, -0.01, -0.26, 0.70, 0.15, -1, 0.13, -0.035, 1), (0.12, -0.03, -0.10, 1.25, 0.09, -1, 0.06, 0.07, 0))):
    """Cumulus: the gust he blows: streams of wind leaving his mouth, swinging round to one side
    and rolling up into curls at their ends (each: where it starts along and up, its angle,
    length, the curl's size and which way it rolls, its width, its layer and colour). For
    stills only."""
    root, H, coll, pfx = ctx['root'], ctx['H'], ctx['coll'], ctx['pfx']
    M0 = H.matrix_local @ Vector(mouth)
    track = ga_wind_track(M0, th1=th1)
    bm = bmesh.new()
    for (s0, v0, ang, L, cr, cd, wm, layer, mi) in streams:
        ga_swoosh(bm, track, M0.z, s0, v0, ang, L, cr, cd, wm, layer=layer, mi=mi)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Gust', bm, [c_glossy(pfx + ' Gust %d' % k, c, rough=0.3, coat=0.3, emit=c, es=es) for k, c in enumerate(cols)], root, coll)


def acc_blown_leaves(ctx, at=((0.85, 1.25, 0.70, 0.36, 0, 0.4), (1.10, -0.70, 0.62, 0.32, 1, 2.0), (0.55, -1.05, 1.50, 0.30, 2, 3.6),
                              (0.70, 1.00, 0.28, 0.28, 1, 5.0), (1.30, 0.15, 0.24, 0.26, 0, 1.2)),
                     cols=('#D8281E', '#F2781E', '#F2B81E')):
    """Cumulus: autumn leaves caught in the wind (x, y, z, size, colour, spin). For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    for (x, y, z, sz, ci, sp) in at:
        Wn = Vector((1.0, 0.35*math.sin(sp), 0.30*math.cos(1.7*sp))).normalized()
        U, V = c_basis(Wn)
        U2 = U*math.cos(sp) + V*math.sin(sp); V2 = Wn.cross(U2).normalized()
        ga_prism_m(bm, [(px*sz, py*sz) for px, py in ga_lobed_leaf(deep=0.58)], 0.014, Vector((x, y, z + BP['lift'])), U2, V2, Wn, mi=ci)
    f2_obj(pfx + ' Leaves', bm, [f2_mat(pfx + ' Leaf %d' % k, c, rough=0.5, sheen=0.4) for k, c in enumerate(cols)], root, coll)
# ---- Crackle

def ga_zigzag(x):
    """A zig-zag between -1 and 1 with its corners rounded off (a cracked shell's edge)."""
    v = math.asin(math.sin(x))*(2.0/math.pi)
    return v*(1.25 - 0.25*v*v)


def acc_leaf_crest(ctx, color='#1E7A2E', dirs=((-0.36, 0.0, 0.93, 0.36), (-0.32, 0.40, 0.86, 0.33), (-0.32, -0.40, 0.86, 0.33), (-0.24, 0.72, 0.64, 0.28),
                                               (-0.24, -0.72, 0.64, 0.28), (-0.62, 0.22, 0.75, 0.30), (-0.62, -0.22, 0.75, 0.30)), W=0.40):
    """Crackle: a crest of dark leaves standing up behind the curls (direction on the head, length)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    lb = bmesh.new()
    X = Vector((1, 0, 0))
    for (x, y, z, L) in dirs:
        B, Nn = w_surface(ctx, (x, y, z))
        D = (Nn*0.85 + Vector((-0.10, 0.0, 0.50))).normalized()
        S = D.cross(X)
        if S.length < 1e-4:
            S = Vector((0, 1, 0))
        S.normalize()
        w_leaf(lb, B - Nn*0.04, D, S, L + 0.10, L*W, curl=0.22, droop=0.10, ns=8, nt=4)
    o = f2_obj(pfx + ' Leaf crest', lb, [c_glossy(pfx + ' Crest leaf', color, rough=0.4, coat=0.3)], H, coll); w_solid(o, 0.018)


def acc_shell_hat(ctx, color='#F6EAD8', inner='#F2D2C4', speck='#D8905A', tilt=(-0.12, -0.44, 0.89), R=0.40, cap=1.02, teeth=7, jag=0.15, reach=0.70,
                  specks=((0.25, 0.6, 0.030), (0.55, 2.0, 0.036), (0.62, -0.4, 0.028), (0.40, -1.9, 0.034), (0.80, 1.0, 0.026), (0.78, 3.4, 0.030),
                          (0.15, 3.6, 0.024), (0.74, -2.8, 0.026), (0.50, 4.4, 0.022))):
    """Crackle: a piece of his own eggshell still worn like a cap: a round of shell with a cracked
    edge, speckled outside (each speck: angle down from the top, angle round, size), sitting on
    the curls over one ear."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    O = n*(reach - R)                                  # the middle of the shell's own sphere
    M4 = c_frame_m4(O, n, Vector((1, 0, 0)))
    nr, seg = 10, teeth*12

    def fn(i, k):
        a = (cap + jag*ga_zigzag(teeth*TAU*k/seg))*i/float(nr)
        return R*math.cos(a), R*math.sin(a)
    bm = bmesh.new()
    ga_rev(bm, M4, fn, nr, seg)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.dot(n) < 0:
        for fc in bm.faces:
            fc.normal_flip()
    o = f2_obj(pfx + ' Shell hat', bm, [f2_mat(pfx + ' Eggshell', color, rough=0.45, sheen=0.2), f2_mat(pfx + ' Eggshell inside', inner, rough=0.55)], H, coll)
    md = w_solid(o, 0.024, offset=-1.0).modifiers['solid']; md.material_offset = 1; md.material_offset_rim = 0
    sb = bmesh.new()
    for (a, ph, sz) in specks:
        p = M4 @ Vector((R*math.sin(a)*math.cos(ph), R*math.sin(a)*math.sin(ph), R*math.cos(a)))
        nn = (p - O).normalized()
        bmesh.ops.create_uvsphere(sb, u_segments=10, v_segments=6, radius=sz, matrix=c_frame_m4(p + nn*0.001, nn) @ Matrix.Diagonal((1.0, 1.0, 0.22, 1.0)))
    f2_obj(pfx + ' Shell specks', sb, [f2_mat(pfx + ' Eggshell speck', speck, rough=0.5)], H, coll)


def acc_dragon_wings(ctx, membrane='#FF7A1E', bone='#2E8A2E', size=0.84, scallop=0.24, at=(-0.30, 0.28, 1.36)):
    """Crackle: a hatchling's wings from the shoulder blades: small, three bones each with a
    scalloped web between, round at every tip."""
    coll, pfx, root, BP = ctx['coll'], ctx['pfx'], ctx['root'], ctx['BP']
    lv = Vector((0, 0, BP['lift']))
    mb, bb = bmesh.new(), bmesh.new()
    for s in (1, -1):
        A = Vector((at[0], s*at[1], at[2])) + lv
        tips = [A + Vector(v)*size for v in ((-0.20, s*0.42, 0.60), (-0.30, s*0.90, 0.26), (-0.22, s*0.92, -0.20), (-0.10, s*0.52, -0.40))]
        m = 8; k = 6
        rows = []
        for sec in range(len(tips) - 1):
            a, b = tips[sec], tips[sec + 1]
            for j in range(m + (1 if sec == len(tips) - 2 else 0)):
                f = j/float(m)
                e = a.lerp(b, f)
                e = A + (e - A)*(1.0 - scallop*math.sin(math.pi*f))
                rows.append([A.lerp(e, q/float(k)) for q in range(k + 1)])
        w_grid(mb, rows)
        for tp in tips[:3]:
            f2_sweep(bb, [A.lerp(tp, q/6.0) for q in range(7)], [0.026 - 0.012*q/6.0 for q in range(7)], ring=10, closed=False, caps=True)
            bmesh.ops.create_uvsphere(bb, u_segments=10, v_segments=6, radius=0.020, matrix=Matrix.Translation(tp))
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    o = f2_obj(pfx + ' Wings', mb, [c_glossy(pfx + ' Membrane', membrane, rough=0.4, coat=0.3)], root, coll); w_solid(o, 0.014)
    f2_obj(pfx + ' Wing bones', bb, [f2_mat(pfx + ' Wing bone', bone, rough=0.4, sheen=0.3)], root, coll)


def acc_curl_tail(ctx, keys=((-0.44, 0.0, 0.74), (-0.72, 0.20, 0.52), (-0.70, 0.58, 0.36), (-0.42, 0.86, 0.36), (-0.16, 0.90, 0.56), (-0.16, 0.78, 0.80)),
                  r0=0.135, r1=0.070, tip='#F2C83A', pal=None, seed=19):
    """Crackle: a long tail of curls winding out to one side and up, with a little golden cone,
    round at its point, on the end."""
    root, coll, pfx, BP, C = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['C']
    lift = Vector((0, 0, BP['lift']))
    path = catmull_open([Vector(k) + lift for k in keys], 12)
    rnd = random.Random(seed); pts = []
    s = 0.0; tot = sum((path[i + 1] - path[i]).length for i in range(len(path) - 1))
    while s <= tot:
        t = s/tot
        rr = r0 + (r1 - r0)*t
        p = ga_along(path, t)
        pts.append((p, rr*rnd.uniform(0.94, 1.06)))
        for j in range(3):
            q = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()
            pts.append((p + q*rr*0.72, rr*0.55*rnd.uniform(0.85, 1.1)))
        s += rr*0.95
    ga_puffs(ctx, 'Tail', pts, pal or C['wool'], seed=seed)
    D = (path[-1] - path[-3]).normalized()
    bm = bmesh.new()
    ga_lathe_m(bm, [(-0.03, 0.0), (-0.03, 0.058), (0.02, 0.060), (0.09, 0.040), (0.15, 0.020), (0.185, 0.008), (0.192, 0.0)], 14, c_frame_m4(path[-1], D))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Tail tip', bm, [c_glossy(pfx + ' Tail tip', tip, rough=0.25, metal=0.6, coat=0.5)], root, coll)


def acc_egg(ctx, color='#F6EAD8', inner='#F2D2C4', speck='#D8905A', Rr=0.66, Rz=0.72, rim=1.42, teeth=9, jag=0.16, seed=23,
            notch=(2.95, 0.36, 0.66), bits=((0.95, 0.80, 1.30, 0.6), (1.05, -0.55, 0.95, 2.4), (0.55, -1.05, 1.75, 4.0))):
    """Crackle: the egg he is still sitting in: its lower half, cracked round the top and
    speckled, with a few bits of shell flying. The shell is broken away lower where his tail
    hangs out (notch: the angle round, how wide, how deep). For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    C0 = Vector(BP['torso_c'])
    M4 = Matrix.Translation(Vector((C0.x, C0.y, Rz + BP['lift'])))
    nr, seg = 16, teeth*10

    def fn(i, k):
        ph = TAU*k/seg
        dph = (ph - notch[0] + math.pi) % TAU - math.pi
        edge = rim + jag*ga_zigzag(teeth*ph) + notch[2]*math.exp(-(dph/notch[1])**2)
        a = math.pi - (math.pi - edge)*i/float(nr)
        return Rz*math.cos(a), Rr*math.sin(a)
    bm = bmesh.new()
    ga_rev(bm, M4, fn, nr, seg)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.z > 0:
        for fc in bm.faces:
            fc.normal_flip()
    mats = [f2_mat(pfx + ' Eggshell', color, rough=0.45, sheen=0.2), f2_mat(pfx + ' Eggshell inside', inner, rough=0.55)]
    o = f2_obj(pfx + ' Egg', bm, mats, root, coll)
    md = w_solid(o, 0.028, offset=-1.0).modifiers['solid']; md.material_offset = 1; md.material_offset_rim = 0
    rnd = random.Random(seed); sb = bmesh.new()
    for q in range(16):
        a = rnd.uniform(1.75, 2.85); ph = TAU*(q + rnd.random()*0.6)/16.0
        nn = Vector((math.sin(a)*math.cos(ph)/Rr, math.sin(a)*math.sin(ph)/Rr, math.cos(a)/Rz)).normalized()
        p = M4 @ Vector((Rr*math.sin(a)*math.cos(ph), Rr*math.sin(a)*math.sin(ph), Rz*math.cos(a)))
        bmesh.ops.create_uvsphere(sb, u_segments=10, v_segments=6, radius=rnd.uniform(0.024, 0.044),
                                  matrix=c_frame_m4(p + nn*0.001, nn) @ Matrix.Diagonal((1.0, 1.0, 0.2, 1.0)))
    f2_obj(pfx + ' Egg specks', sb, [f2_mat(pfx + ' Eggshell speck', speck, rough=0.5)], root, coll)
    bb = bmesh.new()
    for (x, y, z, sp) in bits:
        nn = Vector((math.cos(sp), math.sin(sp), 0.6)).normalized()
        Mb = c_frame_m4(Vector((x, y, z + BP['lift'])) - nn*0.30, nn, Vector((0, 0, 1)))
        ga_rev(bb, Mb, lambda i, k: (0.30*math.cos((0.30 + 0.10*ga_zigzag(3*TAU*k/18.0))*i/4.0), 0.30*math.sin((0.30 + 0.10*ga_zigzag(3*TAU*k/18.0))*i/4.0)), 4, 18)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    o2 = f2_obj(pfx + ' Shell bits', bb, mats, root, coll)
    md2 = w_solid(o2, 0.022).modifiers['solid']; md2.material_offset = 1; md2.material_offset_rim = 0


# ---- Flicker

GA_FLY_WING = ((-0.34, 0.16), (-0.26, 0.60), (-0.14, 0.90), (0.0, 1.0), (0.13, 0.92), (0.24, 0.62), (0.33, 0.18))


def acc_firefly_wings(ctx, cols=('#BCA6F2', '#A9CCFF', '#B4F0D0'), edge='#F2D66A', vein='#F4E08A', es=0.35, at=(-0.30, 0.24, 1.38), sweep=0.28,
                      wings=((0.74, 1.36), (0.18, 1.02)), thick=0.010, curl=0.05):
    """Flicker: a firefly's two pairs of wings from the shoulder blades (each: its angle above
    level, its length): long leaf shapes, lilac at the root through blue to mint at the tip,
    edged in pale gold, with veins running out and a few across. They glow a little."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    wb = bmesh.new(); vb = bmesh.new()
    nf = 7
    prof = [(q.x, q.y) for q in catmull_open([Vector((a, r, 0.0)) for a, r in GA_FLY_WING], 6)]
    m = len(prof)
    for s in (1, -1):
        A = Vector((at[0], s*at[1], at[2])) + lift
        U = Vector((-math.sin(sweep), s*math.cos(sweep), 0.0)); V = Vector((0, 0, 1)); Wn = Vector((math.cos(sweep), s*math.sin(sweep), 0.0))
        for (ang, L) in wings:

            def pt(th, rr, ang=ang, L=L, A=A, U=U, V=V, Wn=Wn):
                return A + (U*math.cos(th + ang) + V*math.sin(th + ang))*(rr*L) + Wn*(curl*rr*rr - 0.02)

            fr = [0.94*f/(nf - 1.0) for f in range(1, nf)] + [1.0]
            c0 = wb.verts.new(pt(0.0, 0.0))
            vv = [[wb.verts.new(pt(th, r*f)) for th, r in prof] for f in fr]
            for j in range(m - 1):
                wb.faces.new((c0, vv[0][j], vv[0][j + 1]))
            for f in range(nf - 1):
                for j in range(m - 1):
                    fc = wb.faces.new((vv[f][j], vv[f][j + 1], vv[f + 1][j + 1], vv[f + 1][j]))
                    fc.material_index = 3 if f == nf - 2 else (0 if f < 2 else (1 if f < 4 else 2))

            def r_at(th):
                k = min(range(m), key=lambda q: abs(prof[q][0] - th))
                return prof[k][1]

            longs = (-0.20, -0.07, 0.06, 0.19)
            for th in longs:
                pts = [pt(th, r_at(th)*0.90*q/9.0) for q in range(10)]
                f2_sweep(vb, pts, [0.0085 - 0.004*q/9.0 for q in range(10)], ring=6, closed=False, caps=True)
            for j, (ta, tb) in enumerate(zip(longs[:-1], longs[1:])):
                for rr in ((0.40, 0.66), (0.52, 0.80), (0.46, 0.72))[j]:
                    f2_sweep(vb, [pt(ta, rr), pt((ta + tb)*0.5, rr + 0.02), pt(tb, rr + 0.03)], [0.006]*3, ring=6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:]); bmesh.ops.recalc_face_normals(vb, faces=vb.faces[:])
    mats = [c_glossy(pfx + ' Wing %d' % k, c, rough=0.25, coat=0.8, emit=c, es=es) for k, c in enumerate(cols)] + \
           [f2_mat(pfx + ' Wing edge', edge, rough=0.4, sheen=0.3)]
    o = f2_obj(pfx + ' Wings', wb, mats, root, coll); w_solid(o, thick, offset=0.0)
    f2_obj(pfx + ' Wing veins', vb, [c_glossy(pfx + ' Wing vein', vein, rough=0.4, coat=0.2, emit=vein, es=0.2)], root, coll)


def acc_star_antennae(ctx, stalk='#1E1A28', star='#FFD21E', es=1.8, base_dir=(0.16, 0.20, 0.95), size=1.0, R=0.11):
    """Flicker: two slim antennae, each with a glowing star on its tip."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    tb = bmesh.new(); sb = bmesh.new()
    for s in (1, -1):
        B, Nn = w_surface(ctx, (base_dir[0], s*base_dir[1], base_dir[2]))
        keys = [B - Nn*0.05] + [B + Vector((x, s*y, z))*size for x, y, z in ((0.01, 0.05, 0.22), (0.07, 0.15, 0.40), (0.17, 0.24, 0.50))]
        path = catmull_open(keys, 8); m = len(path)
        f2_sweep(tb, path, [0.022 - 0.007*i/(m - 1.0) for i in range(m)], ring=10, closed=False, caps=True)
        D = (path[-1] - path[-2]).normalized()
        ga_star_solid(sb, path[-1] + D*(R*0.55), Vector((1.0, s*0.15, 0.10)), R, R*0.48, turn=s*0.2)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' Antennae', tb, [c_glossy(pfx + ' Antenna', stalk, rough=0.35, coat=0.4)], H, coll)
    f2_obj(pfx + ' Antenna stars', sb, [c_glossy(pfx + ' Antenna star', star, rough=0.2, coat=0.6, emit=star, es=es)], H, coll)


def acc_lantern(ctx, color='#FFC81E', core='#FFF7B8', es=1.8, R=0.20, at=(-0.52, 0.0, 0.52), band='#2E2A3A'):
    """Flicker: the firefly's lantern: a glowing globe under his tail, with a dark collar where it
    joins the fleece."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    C = Vector(at) + Vector((0, 0, BP['lift']))
    A = Vector((-0.80, 0.0, -0.60)).normalized()           # the way the lantern points: back and down
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=R, matrix=c_frame_m4(C + A*(R*0.35), A) @ Matrix.Diagonal((1.0, 1.0, 1.12, 1.0)))
    f2_obj(pfx + ' Lantern', bm, [c_glossy(pfx + ' Lantern', color, rough=0.2, coat=0.8, emit=color, es=es)], root, coll)
    cb = bmesh.new()
    add_torus(cb, c_frame_m4(C - A*(R*0.30), A), R*0.80, R*0.20, 28, 10)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    f2_obj(pfx + ' Lantern collar', cb, [f2_mat(pfx + ' Lantern collar', band, rough=0.5, sheen=0.3)], root, coll)


def acc_spark(ctx, hand='L', color='#FFD21E', es=2.2, R=0.050, out=0.12, rays=6):
    """Flicker: a spark of light at the tip of the hoof he points with: a bright bead and short
    rays round it."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hp, hd, Y, Z = ga_hand(ctx, hand)
    C = hp + hd*out
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=R, matrix=Matrix.Translation(C))
    for k in range(rays):
        a = TAU*k/rays + 0.3
        d = (Y*math.cos(a) + Z*math.sin(a)).normalized()
        f2_sweep(bm, [C + d*(R*1.5), C + d*(R*2.0), C + d*(R*2.6)], [R*0.20, R*0.24, R*0.14], ring=6, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Spark', bm, [c_glossy(pfx + ' Spark', color, rough=0.2, coat=0.3, emit=color, es=es)], root, coll)
    ctx['spark_at'] = C


def acc_light_trail(ctx, color='#FFD21E', es=2.0, n=15):
    """Flicker: the trail his spark leaves: beads of light looping down and round in front of
    him, smaller the older they are. For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    P0 = ctx.get('spark_at') or (ga_hand(ctx, 'L')[0] + Vector((0.12, 0, 0)))
    keys = [P0, P0 + Vector((0.10, 0.10, -0.25)), P0 + Vector((0.14, -0.10, -0.60)), P0 + Vector((0.05, -0.55, -0.92)),
            P0 + Vector((-0.10, -1.05, -1.02)), P0 + Vector((-0.30, -1.45, -0.86)), P0 + Vector((-0.50, -1.62, -0.52))]
    path = catmull_open(keys, 10)
    bm = bmesh.new()
    for q in range(1, n + 1):
        t = q/float(n + 0.5)
        p = ga_along(path, t)
        p.z = max(p.z, 0.06 + BP['lift'])
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.050*(1.0 - 0.62*t) + (0.014 if q % 4 == 0 else 0.0), matrix=Matrix.Translation(p))
    f2_obj(pfx + ' Trail', bm, [c_glossy(pfx + ' Trail', color, rough=0.2, coat=0.3, emit=color, es=es)], root, coll)
# ---- the recipes

ARM_CHEER_L = [(0.02, 0.40, 1.24), (0.08, 0.76, 1.22), (0.18, 0.98, 1.32)]
ARM_BROLLY_L = [(0.02, 0.40, 1.22), (0.20, 0.66, 1.06), (0.38, 0.52, 1.14)]

CAST['Sporeling'] = ga_cast('Sporeling', 241, iris='#6E9A22', arm_l=ARM_CHEER_L, arm_r=w_mirror(ARM_CHEER_L), crown=False, backwool=False,
                            skin=dict(blush='#F28A5A', blush_k=0.9),
                            ear=dict(dir=(0.02, 1.0, -0.16), L=0.66, W=0.20),
                            face=dict(m_w=0.27, m_h=0.27, teeth_n=0, tongue='in', tongue_sz=(0.17, 0.13, 0.05)),
                            eyes=dict(glow=0.6),
                            acc=[('ga_head_curls', dict(name='Hair', n=320, seed=311,
                                                        keep=ga_hat_band((-0.42, 0.06, 1.0), -0.30, 0.80, front=0.30, fringe=0.44))),
                                 ('acc_toadstool', dict()), ('acc_freckles', dict(color='#E8743A', n=5, gz=-0.035)),
                                 ('acc_mushrooms', dict()), ('acc_star_badge', dict(z=1.08, ph=0.28, R=0.10)), ('acc_fern', dict())])
CAST['Sporeling']['wool'] = ['#8DBE3C', '#A6D45A', '#7FB030', '#9CC84A']

CAST['Puddle'] = ga_cast('Puddle', 242, iris='#3D8FE0', arm_l=ARM_BROLLY_L, arm_r=w_mirror(ARM_GUARD_L), crown=False, backwool=False,
                         skin=dict(muzzle='#BDEFD2', nose='#3E8E7E', lip='#7A3A4A', blush='#F28AA0', blush_k=0.9),
                         ear=dict(dir=(0.02, 1.0, -0.30), L=0.60),
                         face=dict(m_w=0.11, m_h=0.18, m_tc=0.03, m_dip=0.0, m_depth=0.16, teeth_n=0, tongue=None),
                         eyes=dict(rim='#2A2260', glow=0.9),
                         acc=[('ga_head_curls', dict(name='Hair', n=320, seed=313,
                                                     keep=ga_hat_band((-0.17, -0.20, 1.0), -0.30, 0.90, front=0.30, fringe=0.50))),
                              ('ga_muzzle_ramp', dict(lo=0.74, hi=0.86)), ('acc_lily_hat', dict()),
                              ('acc_brows', dict(color='#4E3E9A', gz=0.310, tilt=-0.55, L=0.15, r=0.024, off=0.07)),
                              ('acc_tears', dict()), ('acc_umbrella', dict(hand='L')),
                              ('acc_star_badge', dict(z=1.00, ph=-0.12, R=0.10)), ('acc_drop_tail', dict()), ('acc_raindrops', dict())])
CAST['Puddle']['wool'] = ga_rain_wool

CAST['Bramble'] = ga_cast('Bramble', 243, iris='#2A1810', arm_l=ARM_FIST, arm_r=w_mirror(ARM_HIP_L),
                          skin=dict(muzzle='#9A6E52', nose='#2E1A12', lip='#8A3A34', hoof='#4A2A1A', limb='#F2DFC0', blush='#E0452A', blush_k=0.9),
                          face=dict(m_w=0.27, m_h=0.25, teeth_n=2, teeth_u=0.24, tooth_h=0.085, tongue='in'),
                          eyes=dict(lid=0.16, lid_tilt=0.40, rim='#1E120C'),
                          keep=ga_pinecone_keep(),
                          acc=[('ga_ear_skin', dict(color='#F2DFC0')), ('acc_twig_antlers', dict()),
                               ('acc_brows', dict(color='#2E1C14', gz=0.31, tilt=0.50, L=0.20, r=0.036, off=0.05)),
                               ('acc_eye_patch', dict(side='L')), ('acc_pinecone', dict()), ('ga_leg_wool', dict()),
                               ('acc_star_pendant', dict()), ('acc_acorns', dict())])

ARM_CUP_L = [(0.02, 0.40, 1.22), (0.30, 0.52, 1.02), (0.50, 0.15, 1.06)]
ARM_HUG_L = [(0.02, 0.40, 1.22), (0.30, 0.54, 1.02), (0.50, 0.24, 1.02)]
GA_GLOAM_CREAM = ['#F7EEDD', '#FFF8EC', '#EFE2CC']

CAST['Gloam'] = ga_cast('Gloam', 244, iris='#FFD21E', arm_l=ARM_CUP_L, arm_r=w_mirror(ARM_CUP_L), dark_wool=True,
                        skin=dict(limb='#F4E6D2', hoof='#5A3A2E', blush='#F2707E', blush_k=0.8),
                        ear=dict(dir=(0.02, 1.0, -0.22), L=0.62),
                        face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.13, m_h=0.085, m_tc=0.05, m_dip=-0.02, m_depth=0.10, teeth_n=0, tongue=None),
                        eyes=dict(rim='#1A1630', glow=1.4, R=0.148, gx=0.19),
                        acc=[('ga_ear_skin', dict(color='#5A5E9E')), ('acc_feather_antennae', dict()), ('acc_ruff', dict()),
                             ('ga_leg_wool', dict(name='Leg tufts', z0=0.42, z1=0.60, pal=GA_GLOAM_CREAM, seed=17)),
                             ('acc_luna_wings', dict()), ('acc_moon_spots', dict()), ('acc_held_star', dict())])

GA_SAND = ['#E8B860', '#F2CC80', '#DCA850', '#EEC470']
CAST['Dune'] = ga_cast('Dune', 245, iris='#36A65B', arm_l=ARM_FIST, arm_r=w_mirror(ARM_BACK_L),
                       skin=dict(limb='#F6E6C4', blush='#F2703A', blush_k=0.35),
                       ear=dict(dir=(0.02, 1.0, -0.20), L=0.66, W=0.20),
                       head=dict(crown_r=(0.095, 0.135)),
                       body=dict(puff_r=(0.14, 0.19), curl_r=(0.065, 0.10)),
                       face=dict(m_w=0.26, m_h=0.25, teeth_n=6, tongue='in'),
                       eyes=dict(glow=0.8, R=0.142),
                       acc=[('acc_shell_horns', dict()),
                            ('acc_curl_plume', dict(name='Swirls', r=0.12, seed=331, palette=GA_SAND, plumes=[
                                ((0.50, 0.04, 0.86), [(0.10, -0.04, 0.10), (0.10, -0.14, 0.20), (0.02, -0.20, 0.28), (-0.10, -0.16, 0.30)], 1.45),
                                ((0.30, 0.22, 0.92), [(0.04, 0.06, 0.14), (-0.04, 0.12, 0.24), (-0.16, 0.10, 0.26)], 1.25),
                                ((-0.10, -0.10, 1.0), [(-0.04, -0.04, 0.14), (-0.12, 0.02, 0.24), (-0.22, 0.08, 0.22)], 1.3),
                                ((-0.50, 0.0, 0.85), [(-0.12, 0.0, 0.08), (-0.22, 0.04, 0.02), (-0.26, 0.06, -0.12)], 1.3)])),
                            ('acc_cheek_marks', dict(color='#F2703A', n=2, gy=0.295, gz=-0.045, L=0.064, w=0.021)),
                            ('acc_star_badge', dict(z=1.06, ph=0.0, R=0.125, color='#2EC4B6', n=4, r2=0.40, name='Gem', es=0.8)),
                            ('acc_sea_spray', dict(cols=('#E8B85A', '#F2D08A', '#FFE9B8'), R=0.80, seed=71)), ('acc_pebbles', dict())])

CAST['Dune']['wool'] = GA_SAND
CAST['Dune']['head']['crown_pal'] = GA_SAND

CAST['Nori'] = ga_cast('Nori', 246, iris='#22B8B0', arm_l=ARM_HUG_L, arm_r=w_mirror(ARM_HUG_L),
                       skin=dict(muzzle='#FDFBFF', nose='#3A3050', lip='#C8506A', hoof='#2A2E4A', limb='#F4F6FC', blush_k=0.0),
                       face=dict(m_w=0.20, m_h=0.20, teeth_n=0, tongue='in'),
                       eyes=dict(rim='#10143A', glow=0.9),
                       acc=[('ga_muzzle_ramp', dict(lo=0.82, hi=0.90)), ('ga_ear_skin', dict(color='#F8FAFF')), ('acc_blaze', dict()),
                            ('acc_star_freckles', dict()), ('acc_kelp_sprouts', dict()), ('acc_kelp_garland', dict()),
                            ('acc_starfish', dict()), ('acc_bubbles', dict())])
CAST['Nori']['wool'] = ['#F4F8FF', '#FFFFFF', '#E6EEFA', '#DDE8F8']

ARM_CLASP_L = [(0.02, 0.40, 1.22), (0.26, 0.56, 1.00), (0.44, 0.14, 0.90)]

CAST['Opaline'] = ga_cast('Opaline', 247, iris='#8A3FD8', arm_l=ARM_CLASP_L, arm_r=w_mirror(ARM_CLASP_L),
                          skin=dict(limb='#FBEBD2', blush='#FF8AA8', blush_k=0.45),
                          ear=dict(dir=(0.02, 1.0, -0.20), L=0.64, W=0.20),
                          body=dict(lift=0.07),
                          face=dict(m_w=0.20, m_h=0.21, teeth_n=0, tongue='in', tongue_sz=(0.15, 0.115, 0.05)),
                          eyes=dict(rim='#3A1E4A', glow=1.2, R=0.142, lash=False),
                          acc=[('acc_shell_horns', dict(cols=GA_PEARL, dark='#E9C6E6', rough=0.22, coat=0.9, emit='#FFD8F0', es=0.18)),
                               ('acc_curl_plume', dict(name='Swirl', r=0.13, seed=347, palette=ga_pearl_wool, plumes=[
                                   ((0.46, 0.0, 0.89), [(0.10, 0.03, 0.12), (0.10, 0.13, 0.24), (0.0, 0.20, 0.32), (-0.12, 0.16, 0.33)], 1.5),
                                   ((0.16, -0.26, 0.95), [(0.04, -0.05, 0.14), (-0.04, -0.12, 0.24), (-0.16, -0.10, 0.26)], 1.25)])),
                               ('acc_lashes', dict(R=0.142)), ('acc_eye_sparkles', dict(R=0.142)),
                               ('acc_cheek_marks', dict(color='#FF7A9A', n=2, gy=0.295, gz=-0.045, L=0.060, w=0.020)),
                               ('acc_ruffle_collar', dict()), ('acc_pearls', dict()), ('acc_opal_shell', dict()),
                               ('acc_glass_wool', dict(rough=0.26, coat=0.8, emit='#FFD8F0', es=0.12))])
CAST['Opaline']['wool'] = ga_pearl_wool
CAST['Opaline']['head']['crown_pal'] = ga_pearl_wool

ARM_RIM_L = [(0.02, 0.40, 1.22), (0.26, 0.60, 1.06), (0.46, 0.44, 0.96)]
GA_FOG = ['#DCD2E8', '#E8E0F0', '#CFC4DE']

CAST['Cumulus'] = ga_cast('Cumulus', 248, iris='#12A8CC', arm_l=ARM_RIM_L, arm_r=w_mirror(ARM_RIM_L), crown=False, backwool=False,
                          skin=dict(muzzle='#6A566C', nose='#2A2030', lip='#3E2836', limb='#EFE6F2', hoof='#4A3428', earin='#F2A0B0',
                                    blush='#E8404A', blush_k=1.0),
                          ear=dict(dir=(0.02, 1.0, -0.16), L=0.62, W=0.20),
                          face=dict(m_w=0.075, m_h=0.085, m_tc=0.02, m_dip=0.0, m_depth=0.10, teeth_n=0, tongue=None, cheek_amp=0.11, cheek_sig=0.14),
                          eyes=dict(closed=('R',), rim='#241A2A', glow=0.9),
                          keep=ga_waist_keep(),
                          acc=[('ga_ear_skin', dict(color='#EFE6F2')),
                               ('ga_head_curls', dict(name='Face wool', n=300, seed=349, r=(0.075, 0.105), pal=GA_FOG,
                                                      keep=ga_hat_band((0.0, 0.0, 1.0), -0.55, 1.01, front=0.30, fringe=0.52))),
                               ('acc_storm_cloud', dict()), ('acc_brow_flower', dict()),
                               ('acc_twister', dict()), ('acc_gust', dict()), ('acc_blown_leaves', dict())])
CAST['Cumulus']['wool'] = ['#A8A0B8', '#B8B0C8', '#9A92AC', '#C2BAD0']

ARM_EGG_L = [(0.02, 0.40, 1.22), (0.30, 0.54, 1.00), (0.52, 0.32, 0.82)]
GA_HATCH = ['#5AC02E', '#74D23E', '#48AC26', '#66C836']

CAST['Crackle'] = ga_cast('Crackle', 249, iris='#FFB81E', arm_l=ARM_EGG_L, arm_r=w_mirror(ARM_EGG_L),
                          skin=dict(blush='#F2703A', blush_k=0.3),
                          ear=dict(dir=(0.02, 1.0, -0.14), L=0.66, W=0.20),
                          face=dict(m_w=0.25, m_h=0.25, teeth_n=0, fangs=True, fang_u=0.60, fang_len=0.085, fang_r=0.026, tongue='in',
                                    tongue_sz=(0.17, 0.13, 0.05)),
                          eyes=dict(glow=1.2, R=0.142),
                          acc=[('acc_leaf_crest', dict()),
                               ('acc_nub_horns', dict(base_dir=(0.18, 0.36, 0.86), L=0.36, R0=0.090, lean=(0.06, 0.46, 0.88), hook=0.20, color='#8FE0A4',
                                                      rough=0.4, ridges=4)),
                               ('acc_shell_hat', dict()),
                               ('acc_cheek_marks', dict(color='#F2703A', n=2, gy=0.295, gz=-0.045, L=0.064, w=0.021)),
                               ('acc_dragon_wings', dict()), ('acc_curl_tail', dict()), ('ga_wool_cuffs', dict(wrists=False)),
                               ('acc_star_badge', dict(z=1.12, ph=0.0, R=0.085)), ('acc_egg', dict())])
CAST['Crackle']['wool'] = GA_HATCH
CAST['Crackle']['head']['crown_pal'] = GA_HATCH

GA_GLOW = ['#FFD21A', '#FFE23A', '#FFC400', '#FFDA2E']

CAST['Flicker'] = ga_cast('Flicker', 250, iris='#A6E22E', arm_l=w_mirror(ARM_POKE_R), arm_r=w_mirror(ARM_BACK_L),
                          skin=dict(muzzle='#34304A', nose='#FFE04A', lip='#FF7A9A', earin='#3A3558', hoof='#1E1A28', limb='#2E2A3A',
                                    blush='#FF6A9A', blush_k=0.0),
                          ear=dict(dir=(0.0, 1.0, -0.30), L=0.62, W=0.19),
                          body=dict(arm_mode='skin', arm_skin_r=0.072),
                          face=dict(m_w=0.19, m_h=0.18, teeth_n=0, fangs=True, fang_u=0.60, fang_len=0.075, fang_r=0.024, tongue='in'),
                          eyes=dict(rim='#14101E', glow=1.5, lash=False),
                          acc=[('acc_curl_plume', dict(name='Swirl', r=0.12, seed=353, palette=GA_GLOW, plumes=[
                                   ((0.50, 0.0, 0.86), [(0.10, 0.04, 0.10), (0.10, 0.14, 0.20), (0.02, 0.20, 0.28), (-0.10, 0.16, 0.30)], 1.4)])),
                               ('acc_star_antennae', dict()),
                               ('acc_cheek_marks', dict(color='#FF6A9A', n=2, gy=0.295, gz=-0.045, L=0.060, w=0.020)),
                               ('acc_firefly_wings', dict()), ('acc_lantern', dict()), ('acc_spark', dict(hand='L')), ('acc_light_trail', dict()),
                               ('acc_glow_wool', dict())])
CAST['Flicker']['wool'] = GA_GLOW
CAST['Flicker']['head']['crown_pal'] = GA_GLOW

# Stills-only set pieces stay out of the game model.
GAME_DROP.update({'Sporeling': (' Fern',), 'Puddle': (' Raindrops',), 'Bramble': (' Acorns',), 'Dune': (' Spray ', ' Pebbles'),
                  'Nori': (' Bubbles',), 'Opaline': (' Shell ',), 'Cumulus': (' Gust', ' Leaves', ' Storm trail'), 'Crackle': (' Egg', ' Shell bits'),
                  'Flicker': (' Trail',)})
GLB_KEEP = tuple(sorted(set(GLB_KEEP + (' Cap spots', ' Blaze', ' Star freckles', ' Eye sparkles'))))
# Parts whose stripes and bands are faces in several materials: cut apart at the borders before
# the export slims them, so the lines stay crisp.
GLB_SPLIT.update({'Dune': (' Horns',), 'Opaline': (' Horns',), 'Cumulus': (' Twister',), 'Flicker': (' Wings',), 'Gloam': (' Wings',),
                  'Puddle': (' Drop tail',)})

# Tall crowns: the portrait and the review shots look a little higher.
GA_PZ.update({'Cumulus': 1.74})
GA_ZC.update({'Cumulus': 1.55})
