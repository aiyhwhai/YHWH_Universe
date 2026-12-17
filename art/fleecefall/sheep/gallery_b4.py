# ---- part 29: gallery batch 4, numbers 51 to 60: the racing and workshop flock (the garage, the
# paint shop, the drift track, the rally stage, the podium, the jet lanes and the test bench). Load
# after gallery.py, gallery_b2.py and gallery_b3.py: it builds on their helpers. Wool, face and
# accent colours follow sheepLooks in fleecefall/src/models.js through ga_add, like the batches
# before. Three rows follow the reference art where it shows more than the game's three colours
# can say: Vinyl's face is lilac pink like her fleece, Vesper's fleece is brown under her crimson
# hair (her face is peach), and Rivet's face is a warm rust tan. Vinyl's lilac, Wooldart's gold and
# Manta's magenta are a step deeper than the game's, so they hold their colour in the stage's pale
# light. The pilots' vehicles in the art (the drift car, the rally truck, the jet dart, the turbine
# on its toolbox) are not built: Drift holds her steering wheel and Rivet her wrench.

ga_add(4, [('Axle', 'axle', '#B8B2AA', '#F3D2B8', '#A0602E'),
           ('Vinyl', 'vinyl', '#CF98EE', '#E8AADF', '#FF4FB8'),
           ('Drift', 'drift', '#4A2A7A', '#F3D2C4', '#E8E0F0'),
           ('Piston', 'piston', '#FFF4E6', '#F7D9BC', '#7A4A2A'),
           ('Vesper', 'vesper', '#6B4A3A', '#F2C9A4', '#F2C640'),
           ('Wooldart', 'wooldart', '#F7BC1E', '#3A2A2E', '#F2F2F2'),
           ('Manta', 'manta', '#D62E90', '#2E2230', '#222028'),
           ('Halo', 'halo', '#FFF4DE', '#F7D9BC', '#F2C640'),
           ('Rivet', 'rivet', '#B85A30', '#EBA272', '#C8C0B0'),
           ('Tachyon', 'tachyon', '#3FA8FF', '#1E2A6A', '#C8D8F0')])


# ---- shared helpers: rings on the head, rolled sleeves, lathes in several materials, wheels, hulls

def ga_head_ring(ctx, n, c, off, ths, center=Vector((0, 0, 0))):
    """Points on the head at the polar cosine c round the axis n, at the angles ths (0 at the
    front, pi/2 toward the pilot's left), pushed `off` out along the surface normal."""
    n = Vector(n).normalized()
    f = Vector((1, 0, 0)); f = (f - n*f.dot(n)).normalized(); l = n.cross(f).normalized()
    s = math.sqrt(max(0.0, 1.0 - c*c)); out = []
    for th in ths:
        d = (n*c + (f*math.cos(th) + l*math.sin(th))*s).normalized()
        loc, nrm, idx, dist = ctx['bvh'].ray_cast(center + d*3.0, -d, 6.0)
        out.append((loc + nrm.normalized()*off) if loc is not None else center + d*0.5)
    return out


def ga_wrap(a):
    """An angle folded into -pi .. pi."""
    return math.atan2(math.sin(a), math.cos(a))


def ga_lathe_m(bm, prof, seg, M4, mi=0):
    """c_lathe, with one material index for the faces it adds."""
    n0 = len(bm.faces)
    c_lathe(bm, prof, seg, M4)
    bm.faces.ensure_lookup_table()
    for k in range(n0, len(bm.faces)):
        bm.faces[k].material_index = mi


def ga_prism_m(bm, poly, depth, C, U, V, Wn, mi=0, bevel=0.0):
    """c_prism, with one material index for the faces it adds."""
    n0 = len(bm.faces)
    c_prism(bm, poly, depth, C, U, V, Wn, bevel=bevel)
    bm.faces.ensure_lookup_table()
    for k in range(n0, len(bm.faces)):
        bm.faces[k].material_index = mi


def ga_roll_sleeves(ctx, name, mat, frac=0.55, r=0.145, grow=0.10, roll=(0.044, 0.038), roll_mat=None):
    """Sleeves that stop `frac` of the way down the arm in a fat rolled cuff (two rolls)."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    sb = bmesh.new(); rb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        cut = max(3, int(len(path)*frac))
        p2 = path[:cut]
        rr = [r*(1.0 + grow*k/max(1, cut - 1)) for k in range(cut)]
        ga_tube(sb, p2, rr, ring=24, closed=False, caps=True)
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        for back, rad in ((0.0, roll[0]), (0.05, roll[1])):
            pts = [end - dv*back + (e1*math.cos(TAU*k/32) + e2*math.sin(TAU*k/32))*rr[-1]*1.02 for k in range(32)]
            f2_sweep(rb, pts, [rad]*32, ring=12, closed=True, caps=False)
    for b_ in (sb, rb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' ' + name, sb, [mat], root, coll)
    f2_obj(pfx + ' ' + name + ' rolls', rb, [roll_mat or mat], root, coll)


def ga_blob_poly(sz, seed=0.0, n=18, a=0.22, b=0.14, sx=1.0, sy=1.0):
    """A wobbly round outline (a patch, a smudge), star-shaped round its middle."""
    return [(sx*sz*(1.0 + a*math.sin(2*t + seed) + b*math.sin(3*t + 2.3*seed))*math.cos(t),
             sy*sz*(1.0 + a*math.sin(2*t + seed) + b*math.sin(3*t + 2.3*seed))*math.sin(t)) for t in [TAU*k/n for k in range(n)]]


def ga_splat_poly(sz, seed=0.0, lobes=7, n=42):
    """A paint splat: a blob with uneven round lobes."""
    out = []
    for k in range(n):
        t = TAU*k/n
        lob = 0.5 + 0.5*math.cos(lobes*t + seed)
        r = sz*(0.52 + 0.48*lob**1.6*(0.65 + 0.35*math.sin(2.0*t + 1.7*seed)))
        out.append((r*math.cos(t), r*math.sin(t)))
    return out


def ga_face_decal(ctx, bm, poly, y0, z0, off=0.004, rings=2):
    """A flat outline laid on the face at (y0, z0), seen from the front (one-sided). Returns its faces."""
    def place(u, v):
        return ga_face_pt(ctx, y0 + u, z0 + v, 0.0)[0] + Vector((off, 0.0, 0.0))
    return ga_decal(bm, poly, place, rings=rings, out=Vector((1, 0, 0)))


def ga_wheel(tb, rb, kb, C, ax, Rw, w, spokes=5, knobs=0, lip=0.60):
    """One road wheel at C, its axle along ax (pointing out of the car): a fat tyre (tb), a dished
    rim (rb) and spokes with a hub (kb). knobs adds tread blocks for mud."""
    Wn = Vector(ax).normalized()
    M4 = c_frame_m4(C, Wn, Vector((0, 0, 1)))
    R3 = M4.to_3x3()
    h = w*0.5; Ri = Rw*lip
    c_lathe(tb, [(-h, Ri), (-h, Rw - 0.05), (-h + 0.04, Rw - 0.008), (-h*0.4, Rw), (h*0.4, Rw), (h - 0.04, Rw - 0.008), (h, Rw - 0.05), (h, Ri)], 48, M4)
    c_lathe(rb, [(h - 0.008, Ri + 0.006), (h + 0.006, Ri - 0.012), (h - 0.03, Ri - 0.045), (h - 0.075, Ri*0.34), (h - 0.07, 0.0)], 40, M4)
    c_lathe(rb, [(-h + 0.01, Ri + 0.006), (-h + 0.02, 0.0)], 24, M4)
    for k in range(spokes):
        a = TAU*k/spokes + 0.3
        U = R3 @ Vector((math.cos(a), math.sin(a), 0.0)); V = R3 @ Vector((-math.sin(a), math.cos(a), 0.0))
        c_prism(kb, [(Ri*0.20, -0.034), (Ri - 0.03, -0.022), (Ri - 0.03, 0.022), (Ri*0.20, 0.034)], 0.03, C + Wn*(h - 0.04), U, V, Wn, bevel=0.007)
    c_lathe(kb, [(h - 0.06, 0.0), (h - 0.06, Ri*0.30), (h - 0.02, Ri*0.26), (h - 0.006, Ri*0.13), (h - 0.004, 0.0)], 24, M4)
    for k in range(5):
        a = TAU*k/5
        q = C + Wn*(h - 0.012) + (R3 @ Vector((math.cos(a), math.sin(a), 0.0)))*(Ri*0.19)
        bmesh.ops.create_uvsphere(kb, u_segments=8, v_segments=5, radius=0.014, matrix=Matrix.Translation(q))
    for k in range(knobs):
        a = TAU*k/knobs
        rad = R3 @ Vector((math.cos(a), math.sin(a), 0.0))
        for sx in ((-1, 1) if k % 2 == 0 else (0,)):
            c = C + rad*(Rw + 0.012) + Wn*(sx*h*0.55)
            bmesh.ops.create_cube(tb, size=1.0, matrix=Matrix.Translation(c) @ c_frame_m4(Vector(), rad, Wn).to_3x3().to_4x4() @ Matrix.Diagonal((w*0.26, 0.055, 0.04, 1.0)))


def ga_stations(keys, n=5):
    """Hull cross-sections (x, half width, z bottom, z top, squareness) made smooth between the given ones."""
    a = catmull_open([Vector((k[0], k[1], k[2])) for k in keys], n)
    b = catmull_open([Vector((k[3], k[4], 0.0)) for k in keys], n)
    return [(p.x, max(0.01, p.y), p.z, q.x, min(1.0, max(0.2, q.y))) for p, q in zip(a, b)]


def ga_loft(bm, O, X, Y, Z, st, nr=40, mat_fn=None):
    """A smooth hull through cross-sections along X (see ga_stations); mat_fn(i, a) picks a material
    for the faces of span i at the angle a round the section (0 the pilot's left, pi/2 the top)."""
    vr = []
    for (x, hw, z0, z1, e) in st:
        zc = 0.5*(z0 + z1); hh = 0.5*(z1 - z0); ring = []
        for k in range(nr):
            a = TAU*k/nr; ca, sa = math.cos(a), math.sin(a)
            ring.append(bm.verts.new(O + X*x + Y*(hw*math.copysign(abs(ca)**e, ca)) + Z*(zc + hh*math.copysign(abs(sa)**e, sa))))
        vr.append(ring)
    for i in range(len(vr) - 1):
        for k in range(nr):
            f = bm.faces.new((vr[i][k], vr[i][(k + 1) % nr], vr[i + 1][(k + 1) % nr], vr[i + 1][k]))
            if mat_fn is not None:
                f.material_index = mat_fn(i, TAU*(k + 0.5)/nr)
    for ring in (vr[0], vr[-1]):
        c = bm.verts.new(sum((v.co for v in ring), Vector())/nr)
        for k in range(nr):
            bm.faces.new((ring[k], ring[(k + 1) % nr], c))
    return vr


def ga_puffs(ctx, name, pts, pal, seed=3):
    """Loose wool puffs (smoke, dust, mud) from (point, radius) pairs, in the wool material."""
    f2_obj(ctx['pfx'] + ' ' + name, c_wool_bm([(Vector(p), r, 2) for p, r in pts], list(pal), seed, lump=0.2, freq=1.8),
           [ctx['M']['wool']], ctx['root'], ctx['coll'])


# ---- Axle

def acc_back_cap(ctx, color='#D8232F', dark='#A8141E', snap='#F4F1EC', tilt=(-0.10, 0.0, 1.0), c0=0.56, off=0.045, puff=0.065, brim=0.27,
            back=True, arch=0.40, arch_h=0.40, tuft=None, seed=83):
    """Axle: a baseball cap worn backwards: six panels and a button on top, the peak over the nape,
    and the snap strap's arch open over the brow with a tuft of wool showing through."""
    H, coll, pfx, C, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C'], ctx['M']
    n = Vector(tilt).normalized()
    nc, nr = 96, 14
    ths = [TAU*k/nc for k in range(nc)]
    th_a = 0.0 if back else math.pi      # where the arch is
    th_b = math.pi if back else 0.0      # where the peak is
    rings = []
    for i in range(nr + 1):
        t = i/nr
        c = c0 + (0.985 - c0)*(1.0 - (1.0 - t)**1.5)
        rings.append(ga_head_ring(ctx, n, c, off + puff*t**0.7, ths))
    top = sum(rings[-1], Vector())/nc + n*0.012
    bm = bmesh.new()
    vr = [[bm.verts.new(p) for p in ring] for ring in rings]
    vt = bm.verts.new(top)
    for i in range(nr):
        t = (i + 0.5)/nr
        for k in range(nc):
            a = abs(ga_wrap(TAU*(k + 0.5)/nc - th_a))
            if t < arch_h and a < arch*math.sqrt(max(0.0, 1.0 - (t/arch_h)**2)):
                continue
            bm.faces.new((vr[i][k], vr[i][(k + 1) % nc], vr[i + 1][(k + 1) % nc], vr[i + 1][k]))
    for k in range(nc):
        bm.faces.new((vr[-1][k], vr[-1][(k + 1) % nc], vt))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mc = f2_mat(pfx + ' Cap', color, rough=0.62, sheen=0.5)
    md = f2_mat(pfx + ' Cap seam', dark, rough=0.62, sheen=0.5)
    o = f2_obj(pfx + ' Cap', bm, [mc], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.022; sm.offset = 1.0
    sb = bmesh.new()
    for k in range(6):
        j = int(round(nc*(k + 0.5)/6)) % nc
        if abs(ga_wrap(TAU*j/nc - th_a)) < arch + 0.05:
            pts = [rings[i][j] + n*0.0 for i in range(int(nr*arch_h) + 1, nr + 1)] + [top]
        else:
            pts = [rings[i][j] for i in range(nr + 1)] + [top]
        pts = [p + (p - n*p.dot(n)).normalized()*0.026 if (p - n*p.dot(n)).length > 1e-4 else p + n*0.026 for p in pts]
        f2_sweep(sb, pts, [0.012]*len(pts), ring=6, closed=False, caps=True)
    r = bmesh.ops.create_uvsphere(sb, u_segments=16, v_segments=10, radius=0.04)
    R3 = c_frame_m4(Vector(), n).to_3x3()
    for v in r['verts']:
        q = v.co.copy(); v.co = top + n*0.026 + R3 @ Vector((q.x, q.y, q.z*0.5))
    rim = ga_head_ring(ctx, n, c0, off + 0.02, ths)
    f2_sweep(sb, rim, [0.013]*nc, ring=8, closed=True, caps=False)
    # the arch's edge
    edge = []
    for k in range(25):
        u = -1.0 + 2.0*k/24
        tt = arch_h*math.sqrt(max(0.0, 1.0 - u*u))
        c = c0 + (0.985 - c0)*(1.0 - (1.0 - tt)**1.5)
        edge.append(ga_head_ring(ctx, n, c, off + puff*tt**0.7 + 0.02, [th_a + u*arch])[0])
    f2_sweep(sb, edge, [0.012]*25, ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Cap seams', sb, [md], H, coll)
    # the snap strap across the arch, with its snaps
    tb = bmesh.new(); kb = bmesh.new()
    st = ga_head_ring(ctx, n, c0 + 0.03, off + 0.012, [th_a + (-1.0 + 2.0*k/16)*arch for k in range(17)])
    w_ribbon(tb, st, [0.05]*17, 0.012, n)
    for k in (3, 6, 10, 13):
        bmesh.ops.create_uvsphere(kb, u_segments=8, v_segments=5, radius=0.012, matrix=Matrix.Translation(st[k] + (st[k] - n*st[k].dot(n)).normalized()*0.012))
    # the peak
    pb = bmesh.new(); rows = []
    for i in range(6):
        v = i/5.0
        row = []
        for j in range(21):
            u = -1.0 + 2.0*j/20
            base = ga_head_ring(ctx, n, c0, off + 0.012, [th_b + u*0.86])[0]
            outw = base - n*base.dot(n); outw.normalize()
            reach = brim*(1.0 - 0.55*abs(u)**3.0)
            row.append(base + outw*(reach*v) - n*(0.035*v + 0.05*v*v))
        rows.append(row)
    w_grid(pb, rows)
    for b_ in (tb, kb, pb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Cap strap', tb, [md], H, coll)
    f2_obj(pfx + ' Cap snaps', kb, [f2_mat(pfx + ' Cap snap', snap, rough=0.4, coat=0.3)], H, coll)
    op = f2_obj(pfx + ' Cap peak', pb, [mc], H, coll)
    sp = op.modifiers.new('solid', 'SOLIDIFY'); sp.thickness = 0.026
    # the tuft through the arch
    rnd = random.Random(seed); specs = []
    for k in range(9):
        u = rnd.uniform(-0.75, 0.75); tt = rnd.uniform(0.05, 0.78)*arch_h*math.sqrt(max(0.0, 1.0 - u*u))
        c = c0 + (0.985 - c0)*(1.0 - (1.0 - tt)**1.5)
        p = ga_head_ring(ctx, n, c, 0.03, [th_a + u*arch])[0]
        specs.append((p, rnd.uniform(0.055, 0.075), 2))
    f2_obj(pfx + ' Cap tuft', c_wool_bm(specs, tuft or C['wool'], seed, lump=0.2, freq=2.2), [M['wool']], H, coll)


def acc_bush_beard(ctx, color='#C9C4BC', shade='#8F8A82', L=0.26, W=0.34, x0=0.50, z0=-0.45, n=80, jaw=10, seed=7, name='Beard'):
    """Axle: a full bushy beard: thick curls along the jaw from under each ear, and a wide rounded
    mass under the chin, never over the smile."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    rnd = random.Random(seed)
    specs = []
    for k in range(n):
        t = rnd.random()**0.8
        w = W*(1.0 - 0.72*t**1.5) + 0.03
        y = rnd.uniform(-1.0, 1.0)*w
        x = x0 - 0.05*t - 0.24*(y/(W + 0.03))**2 + rnd.uniform(-0.03, 0.03)
        specs.append((Vector((x, y, z0 - L*t)), (0.068 + 0.034*(1.0 - t))*rnd.uniform(0.85, 1.2), 2))
    for s in (1, -1):
        for el0, el1, rr in ((-0.44, -0.10, 0.088), (-0.74, -0.40, 0.096)):
            for k in range(jaw):
                f = k/(jaw - 1.0); a = 0.72 + 0.80*f
                p, nrm = ga_head_pt(ctx, (0.80*math.cos(a), s*math.sin(a), el0 + (el1 - el0)*f), 0.02)
                specs.append((p, rr*rnd.uniform(0.85, 1.15), 2))
    pal = lambda k, c, r: w_mix(color, shade, r.random()*0.6)
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal, seed, lump=0.18, freq=2.4), [M['wool']], H, coll)


def acc_handlebar(ctx, color='#6B3F22', gz=-0.115, L=0.29, r=0.047, curl=0.07, name='Moustache'):
    """Axle: a waxed handlebar moustache: two smooth sweeps from under the nose out along the lip,
    each ending in a curl turned up."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for s in (1, -1):
        keys = []
        for k in range(6):
            t = k/5.0
            keys.append(ga_face_pt(ctx, s*(0.012 + L*t), gz - 0.040*math.sin(math.pi*t*0.85), r*0.70)[0])
        tip = keys[-1]
        for k in range(1, 8):
            a = -math.pi*0.5 + (math.pi*1.45)*k/7.0
            rho = curl*(1.0 - 0.55*k/7.0)
            keys.append(tip + Vector((0.012*k/7.0, s*math.cos(a)*rho, curl + math.sin(a)*rho)))
        path = catmull_open(keys, 6)
        m = len(path)
        rad = [max(0.010, r*(0.62 + 0.38*math.sin(math.pi*min(1.0, 0.25 + 2.2*i/(m - 1))))*(1.0 - 0.80*(i/(m - 1.0))**0.9)) for i in range(m)]
        f2_sweep(bm, path, rad, ring=14, closed=False, caps=True)
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=rad[-1]*1.05, matrix=Matrix.Translation(path[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mh = c_glossy(pfx + ' ' + name, color, rough=0.34, coat=0.5)
    c_add_bump(mh, scale=70.0, strength=0.12, dist=0.002)
    f2_obj(pfx + ' ' + name, bm, [mh], H, coll)


def acc_smudges(ctx, marks=((0.285, -0.045, 0.040, 0.5), (0.335, -0.115, 0.026, 2.1), (-0.30, 0.02, 0.022, 4.0)), color='#4A423C', name='Smudges'):
    """Grease smudges on the cheeks: each is (y, z, size, seed)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for (y0, z0, sz, sd) in marks:
        ga_face_decal(ctx, bm, ga_xf2(ga_blob_poly(sz, sd, sx=1.5, sy=0.6), 1.0, 0.5*math.sin(sd)), y0, z0)
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Smudge', color, rough=0.7)], H, coll)


def acc_jumpsuit(ctx, color='#6E7A32', tee='#2A2428', rag='#D8232F', steel='#C9D2DC', hem_z=0.70, top_z=1.40, pad=0.12, v_z=1.00, v_top=0.34,
                 leg_z=0.20):
    """Axle: an olive mechanic's jumpsuit, open at the chest over a dark tee: lapels, sleeves rolled
    above the elbow, a chest pocket with a rag, a spanner and a screwdriver, a cloth belt knotted at
    the front, cargo pockets and rolled ankles."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    dark = w_mix(color, '#000000', 0.22); light = w_mix(color, '#FFFFFF', 0.10)
    mo = c_add_bump(f2_mat(pfx + ' Jumpsuit', color, rough=0.72, sheen=0.5), scale=180.0, strength=0.1, dist=0.001)
    mt = f2_mat(pfx + ' Tee', tee, rough=0.75, sheen=0.4)
    md = f2_mat(pfx + ' Jumpsuit dark', dark, rough=0.72, sheen=0.5)
    ml = f2_mat(pfx + ' Jumpsuit lapel', light, rough=0.72, sheen=0.5)

    def edge(z):
        return v_top*max(0.0, (z - v_z)/(top_z - v_z))**0.9

    def mat_fn(i, j, z, ph):
        return 1 if z > v_z and abs(ga_wrap(ph)) < edge(z) else 0
    acc_shorts(ctx, color=color, name='Jumpsuit legs', z0=leg_z, r0=0.145, r1=0.16, top=hem_z - BP['hip_z'] + 0.02, hem=dark, waist=dark, rough=0.72)
    o, radii, spt = ga_shell(ctx, 'Jumpsuit', [mo, mt], hem_z, top_z, pad=pad, flare=0.02, rows=42, cols=144, mat_fn=mat_fn)
    ga_roll_sleeves(ctx, 'Jumpsuit sleeves', mo, frac=0.50, r=0.148, roll_mat=md)
    # lapels along the open collar
    lb = bmesh.new()
    for s in (1, -1):
        rows = []
        for i in range(13):
            z = top_z + 0.02 - (top_z + 0.02 - (v_z + 0.04))*i/12.0
            zz = min(top_z, z)
            w = 0.25*max(0.0, (zz - v_z)/(top_z - v_z))**0.7 + 0.035
            rows.append([spt(zz, s*(edge(zz) + w*j/4.0), 0.022 + 0.014*math.sin(math.pi*j/4.0), lift) + Vector((0, 0, z - zz)) for j in range(5)])
        w_grid(lb, rows)
    ga_outward(lb, C0)
    ol = f2_obj(pfx + ' Jumpsuit lapels', lb, [ml], root, coll); w_solid(ol, 0.014)
    # chest pocket and what is in it
    pb = bmesh.new(); tb = bmesh.new()
    P = spt(1.10, 0.62, 0.014, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
    c_prism(pb, c_poly('rrect', w=0.082, h=0.066, r=0.02), 0.022, P, U, V, Wn, bevel=0.006)
    c_prism(pb, c_poly('rrect', w=0.088, h=0.022, r=0.01), 0.028, P + V*0.062, U, V, Wn, bevel=0.005)
    ga_prism_m(tb, ga_round_poly([(-0.030, 0.0), (0.030, 0.0), (0.034, -0.07), (0.016, -0.115), (-0.004, -0.085), (-0.026, -0.12), (-0.036, -0.06)], 1), 0.014,
               P + U*(-0.040) + V*0.075 + Wn*0.022, U, V, Wn, 0)
    ga_prism_m(tb, [(-0.011, 0.0), (0.011, 0.0), (0.011, 0.085), (-0.011, 0.085)], 0.010, P + U*0.012 + V*0.05 + Wn*0.016, U, V, Wn, 1)
    ga_prism_m(tb, ga_round_poly([(-0.011, 0.0), (-0.034, 0.030), (-0.026, 0.066), (-0.012, 0.066), (-0.012, 0.036), (0.012, 0.036), (0.012, 0.066), (0.026, 0.066),
                                  (0.034, 0.030), (0.011, 0.0)], 1), 0.010, P + U*0.012 + V*0.128 + Wn*0.016, U, V, Wn, 1)
    ga_lathe_m(tb, [(0.0, 0.0), (0.0, 0.016), (0.07, 0.019), (0.085, 0.012), (0.09, 0.0)], 14, c_frame_m4(P + U*0.052 + V*0.05 + Wn*0.02, V, Wn), 2)
    # the cloth belt and its knot
    kb = bmesh.new()
    f2_sweep(kb, [spt(hem_z + 0.03, TAU*k/96, 0.012, lift) for k in range(96)], [0.036]*96, ring=10, closed=True, caps=False)
    Pk = spt(hem_z + 0.03, 0.0, 0.06, lift)
    ga_bow(kb, Pk, Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0)), 0.115, rise=0.20, tails=True)
    # cargo pockets
    cb = bmesh.new()
    for s in (-1, 1):
        Pl, A = ga_leg_pt(BP, s, 0.44)
        out = Vector((0.0, float(s), 0.0)); out = (out - A*out.dot(A)).normalized()
        Ul = A.cross(out).normalized()
        c_prism(cb, c_poly('rrect', w=0.08, h=0.08, r=0.022), 0.035, Pl + out*0.168, Ul, A, out, bevel=0.008)
        c_prism(cb, c_poly('rrect', w=0.085, h=0.026, r=0.012), 0.04, Pl + out*0.176 + A*0.072, Ul, A, out, bevel=0.006)
        ga_leg_ring(cb, BP, s, leg_z + 0.055, 0.152, 0.026)
    for b_ in (pb, tb, kb, cb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Jumpsuit pocket', pb, [md], root, coll)
    f2_obj(pfx + ' Pocket tools', tb, [f2_mat(pfx + ' Rag', rag, rough=0.75, sheen=0.5), c_glossy(pfx + ' Tool steel', steel, rough=0.22, metal=0.9, coat=0.3),
                                       c_glossy(pfx + ' Tool handle', '#F2861E', rough=0.3, coat=0.5)], root, coll)
    f2_obj(pfx + ' Jumpsuit belt', kb, [md], root, coll)
    f2_obj(pfx + ' Jumpsuit cargo', cb, [md], root, coll)


def acc_big_wheel(ctx, at=(0.14, 1.00), Rw=0.44, w=0.30, rim='#D5DCE8', spoke='#F2861E', tyre='#2A2628'):
    """Axle: the chrome wheel he leans on, standing on its tread beside him: orange spokes, a
    polished lip and a fat tyre. For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    tb = bmesh.new(); rb = bmesh.new(); kb = bmesh.new()
    C = Vector((at[0], at[1], Rw + BP['lift']))
    ga_wheel(tb, rb, kb, C, Vector((1, 0, 0)), Rw, w, spokes=8, lip=0.66)
    add_torus(rb, c_frame_m4(C + Vector((w*0.5 - 0.004, 0, 0)), Vector((1, 0, 0))), Rw*0.66 + 0.004, 0.016, 64, 8)
    for b_ in (tb, rb, kb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Wheel tyre', tb, [f2_mat(pfx + ' Wheel tyre', tyre, rough=0.8, sheen=0.2)], root, coll)
    f2_obj(pfx + ' Wheel rim', rb, [c_glossy(pfx + ' Wheel rim', rim, rough=0.12, metal=1.0, coat=0.5)], root, coll)
    o = f2_obj(pfx + ' Wheel spokes', kb, [c_glossy(pfx + ' Wheel spoke', spoke, rough=0.2, metal=0.6, coat=0.6)], root, coll); c_sharp(o, 40)


# ---- Vinyl

def acc_safety_goggles(ctx, frame='#FF4FB8', tint='#FF9AD6', alpha=0.19, gz=0.155, hw=0.40, hh=0.090, gap=0.075, strap='#FF4FB8'):
    """Vinyl: pink safety goggles over the eyes: one wide clear pink lens (the game's see-through
    glass, just under the fifth of full opacity the style guide allows) in a thick pink frame,
    with a strap round the head."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    ys = [-hw - 0.06 + (2*hw + 0.12)*k/40 for k in range(41)]
    xs = [ga_face_pt(ctx, y, gz, 0.0)[0].x for y in ys]
    for _ in range(4):      # bridge the nose and the eye sockets: never dip below the neighbours' mean
        xs = [xs[0]] + [max(xs[k], (xs[k - 1] + xs[k] + xs[k + 1])/3.0) for k in range(1, 40)] + [xs[-1]]

    def xof(y):
        f = min(39.999, max(0.0, (y - ys[0])/(ys[-1] - ys[0])*40.0))
        k = int(f); t = f - k
        return xs[k]*(1.0 - t) + xs[k + 1]*t

    def place(u, v, extra=0.0):
        return Vector((xof(u) + gap + extra, u, gz + v))
    poly = []
    for k in range(64):
        t = TAU*k/64; c, s = math.cos(t), math.sin(t)
        u = hw*math.copysign(abs(c)**0.35, c)
        v = hh*math.copysign(abs(s)**0.55, s)
        if s < 0:
            v += 0.040*math.exp(-(u/0.075)**2)       # the notch over the nose
        poly.append((u, v))
    lb = bmesh.new(); ga_decal(lb, poly, place, rings=3)
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    ol = f2_obj(pfx + ' Goggle glass', lb, [ga_glass(pfx + ' Goggle glass', tint, alpha=alpha)], H, coll)
    w_solid(ol, 0.010)
    fb = bmesh.new()
    f2_sweep(fb, [place(u, v, 0.004) for u, v in poly], [0.021]*len(poly), ring=10, closed=True, caps=False)
    for s in (1, -1):       # side shields where the strap starts
        p = place(s*hw, 0.0, -0.01)
        f2_superell(fb, p + Vector((-0.035, s*0.012, 0.0)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), (0.055, 0.022, hh*0.80),
                    e=(0.6, 0.6, 0.6), seg=16, rings=10)
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' Goggle frame', fb, [c_glossy(pfx + ' Goggle frame', frame, rough=0.25, coat=0.7)], H, coll)
    end = place(hw, 0.0, -0.04)
    a1 = math.atan2(end.y, end.x) + 0.10
    c = gz/max(0.2, end.length)
    pts = ga_head_ring(ctx, (0, 0, 1), c, 0.022, [a1 + (TAU - 2*a1)*k/48 for k in range(49)])
    sb = bmesh.new(); w_ribbon(sb, pts, [0.055]*len(pts), 0.012, Vector((0, 0, 1)))
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Goggle strap', sb, [f2_mat(pfx + ' Goggle strap', strap, rough=0.55, sheen=0.4)], H, coll)


def acc_hoops(ctx, side='R', at=(0.46, 0.60, 0.74), color='#D8DCE4', r=0.036, t=0.010, drop=0.075):
    """Small silver hoops in a row along the lower edge of one ear (Vinyl has three)."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    E = C['head']['ear']; s = 1 if side == 'L' else -1
    d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
    loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
    ax = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
    bm = bmesh.new()
    for a in at:
        p = loc + ax*(E['L']*a) + Vector((0.0, 0.0, -drop))
        add_torus(bm, c_frame_m4(p + Vector((0.0, 0.0, -r*0.7)), Vector((1, 0, 0))), r, t, 28, 8)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Hoops', bm, [c_glossy(pfx + ' Hoop', color, rough=0.15, metal=1.0, coat=0.4)], H, coll)


def acc_check_tee(ctx, white='#FBFAF6', black='#1C1A20', pink='#FF4FB8', hem_z=0.93, top_z=1.40, pad=0.09, sleeve=0.42, sleeve_r=0.148,
                  band=(1.20, 0.05), stripe=(1.32, 1.35)):
    """Vinyl: a white tee with a chequered band and a pink stripe round the chest, and chequered
    cuffs on its short sleeves. It stops behind the dungarees' belt and sits 2 cm inside them, so
    the slimmed game model never shows white through the teal."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    mw = f2_mat(pfx + ' Tee', white, rough=0.7, sheen=0.5)
    mk = f2_mat(pfx + ' Tee check', black, rough=0.7, sheen=0.4)
    mp = f2_mat(pfx + ' Tee stripe', pink, rough=0.6, sheen=0.5)

    def mat_fn(i, j, z, ph):
        if band[0] <= z < band[0] + 2*band[1]:
            return 1 if (int((z - band[0])/band[1]) + j//2) % 2 == 0 else 0
        if stripe[0] <= z < stripe[1]:
            return 2
        return 0
    rows = int(round((top_z - hem_z)/0.01))
    o, radii, spt = ga_shell(ctx, 'Check tee', [mw, mk, mp], hem_z, top_z, pad=pad, flare=0.02, rows=rows, cols=144, mat_fn=mat_fn)
    sb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side]
        cut = max(4, int(len(path)*sleeve))
        p2 = ga_resample(path[:cut], 0.036)
        n = len(p2)
        rr = [sleeve_r*(1.0 + 0.08*k/max(1, n - 1)) for k in range(n)]
        fs = f2_sweep(sb, p2, rr, ring=24, closed=False, caps=True)
        for i in range(max(0, n - 3), n - 1):       # the last two rings of faces: the chequered cuff
            for k in range(24):
                fs[i*24 + k].material_index = 1 if (i + k//3) % 2 == 0 else 0
    nb = bmesh.new()
    f2_sweep(nb, [spt(top_z - 0.012, TAU*k/96, 0.012, lift) for k in range(96)], [0.024]*96, ring=10, closed=True, caps=False)
    for b_ in (sb, nb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Check tee sleeves', sb, [mw, mk], root, coll)
    f2_obj(pfx + ' Check tee collar', nb, [mw], root, coll)


def acc_dungaree_trim(ctx, dark='#1E9C92', z0=0.50, z1=0.96, pad=0.11, cuff_z=0.19, pocket_ph=-0.92, wood='#E8C08A', steel='#C9D2DC',
                      paints=('#FFD23F', '#FF4FB8', '#8A4FD8', '#3FD7F2'),
                      leg_marks=((1, 0.42, 0.20, 0.090, 0, 1.0), (1, 0.30, -0.45, 0.054, 1, 2.2), (-1, 0.38, 0.05, 0.078, 2, 3.1),
                                 (-1, 0.48, -0.55, 0.050, 3, 0.4), (1, 0.53, 0.75, 0.044, 3, 5.0), (-1, 0.27, 0.55, 0.044, 0, 4.2)),
                      seat_marks=((0.74, 0.30, 0.090, 0, 2.6), (0.66, -0.42, 0.062, 1, 0.9), (0.85, -0.12, 0.046, 2, 4.4), (0.70, 0.62, 0.050, 3, 1.7))):
    """Vinyl: what the paint shop adds to her dungarees: rolled ankle cuffs, a hip pocket with three
    brushes, and splats of wrap paint (leg_marks: side, height, angle, size, colour, seed)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, z0, z1, pad, 0.04, 2.4, 0.95)
    cb = bmesh.new()
    for s in (-1, 1):
        ga_leg_ring(cb, BP, s, cuff_z + 0.012, 0.127, 0.034)
        ga_leg_ring(cb, BP, s, cuff_z + 0.066, 0.127, 0.026)
    P = spt(0.72, pocket_ph, 0.018, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
    c_prism(cb, c_poly('rrect', w=0.088, h=0.078, r=0.022), 0.034, P, U, V, Wn, bevel=0.007)
    bb = bmesh.new()
    for k, (du, Lh) in enumerate(((-0.048, 0.17), (0.0, 0.215), (0.048, 0.185))):
        base = P + U*du + V*0.035 + Wn*0.012
        D = (V + U*(0.22*du/0.048) + Wn*0.12).normalized()
        M4 = c_frame_m4(base, D, Wn)
        ga_lathe_m(bb, [(0.0, 0.0), (0.0, 0.011), (Lh*0.55, 0.010), (Lh*0.55, 0.0)], 12, M4, 0)
        ga_lathe_m(bb, [(Lh*0.55, 0.0), (Lh*0.55, 0.015), (Lh*0.70, 0.015), (Lh*0.70, 0.0)], 12, M4, 1)
        ga_lathe_m(bb, [(Lh*0.70, 0.0), (Lh*0.70, 0.016), (Lh*0.86, 0.021), (Lh*0.97, 0.010), (Lh, 0.0)], 12, M4, 2 + k)
    for b_ in (cb, bb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Dungaree trim', cb, [f2_mat(pfx + ' Dungaree trim', dark, rough=0.5, sheen=0.5)], root, coll)
    f2_obj(pfx + ' Brushes', bb, [f2_mat(pfx + ' Brush wood', wood, rough=0.5), c_glossy(pfx + ' Brush steel', steel, rough=0.22, metal=0.9, coat=0.3)]
           + [f2_mat(pfx + ' Brush paint %d' % k, paints[k], rough=0.45, coat=0.3) for k in range(3)], root, coll)
    sp = bmesh.new()
    for (s, zc, th0, sz, ci, sd) in leg_marks:
        R = 0.12 + 0.015*(zc - 0.18)/0.52
        Pa = ga_leg_pt(BP, s, zc)[0]
        fs = ga_decal(sp, ga_splat_poly(sz, sd), ga_leg_place(BP, s, zc, th0, R, off=0.008), rings=2, out=lambda p, Pa=Pa: Vector((p.x - Pa.x, p.y - Pa.y, 0.0)))
        for f in fs:
            f.material_index = ci
    for (zc, ph0, sz, ci, sd) in seat_marks:
        fs = ga_decal(sp, ga_splat_poly(sz, sd), ga_shell_place(spt, lift, zc, ph0, 0.55, off=0.010), rings=2,
                      out=lambda p: Vector((p.x - C0.x, p.y - C0.y, 0.0)))
        for f in fs:
            f.material_index = ci
    f2_obj(pfx + ' Paint splats', sp, [f2_mat(pfx + ' Splat %d' % k, paints[k], rough=0.4, coat=0.4) for k in range(len(paints))], root, coll)


GA_FLAME = [(0.0, -0.50), (0.30, -0.42), (0.46, -0.16), (0.40, 0.10), (0.50, 0.42), (0.27, 0.27), (0.20, 0.64), (0.03, 0.36), (-0.10, 0.82),
            (-0.24, 0.40), (-0.42, 0.52), (-0.38, 0.14), (-0.50, -0.10), (-0.34, -0.38)]


def acc_holo_wrap(ctx, top='L', bot='R', width=0.46, roll_r=0.058, sheet='#DDE4EE', core='#9AA2AC',
                  cols=('#8A4FD8', '#3F8CFF', '#3FE6D2', '#FFE14D', '#FF5FB8'), size=0.38):
    """Vinyl: a sheet of holographic wrap held up by one corner, its lower end still on the roll in
    her other hand: chrome film with a flame printed in bands of shifting colour."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hcT, hdT, YT, ZT = ga_hand(ctx, top); hcB, hdB, YB, ZB = ga_hand(ctx, bot)
    sgn = 1.0 if top == 'L' else -1.0
    A0 = hcT + hdT*0.05; A1 = hcB + hdB*0.07
    out = Vector((0.12, sgn, 0.0)).normalized()
    B0 = A0 + out*(width*0.90) + Vector((0.05, 0.0, 0.10)); B1 = A1 + out*width + Vector((0.02, 0.0, -0.14))
    Nn = (B0 - A0).cross(A1 - A0).normalized()
    if Nn.x < 0: Nn = -Nn

    def P(s, t, up=0.0):
        a = A0.lerp(A1, s); b = B0.lerp(B1, s)
        return a.lerp(b, t) + Nn*(0.05*math.sin(math.pi*s)*math.sin(math.pi*t) + 0.018*math.sin(3.0*math.pi*s)*(t - 0.5) + up)
    sb = bmesh.new(); w_grid(sb, [[P(i/24.0, j/16.0) for j in range(17)] for i in range(25)])
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    o = f2_obj(pfx + ' Holo sheet', sb, [c_glossy(pfx + ' Holo sheet', sheet, rough=0.14, metal=1.0, coat=0.5)], root, coll); w_solid(o, 0.008)
    Hs = (A1 - A0).length; Ws = width
    poly = ga_xf2(ga_round_poly(GA_FLAME, 2), size, 0.25)
    fb = bmesh.new()
    fs = ga_decal(fb, poly, lambda u, v: P(0.52 - v/Hs, 0.50 + u/Ws, 0.007), rings=len(cols), out=Nn)
    n = len(poly)
    for k, f in enumerate(fs):
        f.material_index = min(len(cols) - 1, k//n)
    f2_obj(pfx + ' Holo wrap', fb, [c_glossy(pfx + ' Holo %d' % k, cols[k], rough=0.28, metal=0.0, coat=0.7, emit=cols[k], es=0.28) for k in range(len(cols))], root, coll)
    rb = bmesh.new()
    sd = (A1 - A0).normalized(); e = (B1 - A1).normalized(); Lr = (B1 - A1).length + 0.14
    M4 = c_frame_m4(A1 + sd*(roll_r*0.85) - e*0.07, e, Nn)
    ga_lathe_m(rb, [(0.0, roll_r*0.45), (0.0, roll_r), (Lr, roll_r), (Lr, roll_r*0.45)], 28, M4, 0)
    ga_lathe_m(rb, [(-0.012, 0.0), (-0.012, roll_r*0.48), (Lr + 0.012, roll_r*0.48), (Lr + 0.012, 0.0)], 20, M4, 1)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    f2_obj(pfx + ' Holo roll', rb, [c_glossy(pfx + ' Holo roll', sheet, rough=0.16, metal=1.0, coat=0.5), f2_mat(pfx + ' Holo core', core, rough=0.6)], root, coll)


def acc_paint_drops(ctx, drops=((0.30, -0.95, 2.28, 0.075, '#FFD23F', 0.5), (0.36, 1.18, 2.30, 0.06, '#FF4FB8', -0.6), (0.20, -1.10, 1.30, 0.07, '#3FD7F2', 0.9),
                                (0.50, 1.25, 0.72, 0.075, '#FFD23F', -0.8), (0.42, -0.98, 0.62, 0.05, '#8A4FD8', 0.4), (0.30, 1.30, 2.02, 0.04, '#8A4FD8', -0.3))):
    """Vinyl: drops of wrap paint flying round her (x, y, z, size, colour, lean). For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    by = {}
    for (x, y, z, R, col, lean) in drops:
        bm = by.setdefault(col, bmesh.new())
        D = Vector((0.0, math.sin(lean), math.cos(lean)))
        prof = [(-R, 0.0)] + [(-R*math.cos(math.pi*k/12.0), R*math.sin(math.pi*k/12.0)) for k in range(1, 8)] + [(R*0.9, R*0.62), (R*1.6, R*0.26), (R*2.0, R*0.07), (R*2.06, 0.0)]
        c_lathe(bm, prof, 24, c_frame_m4(Vector((x, y, z + BP['lift'])), D))
    for k, (col, bm) in enumerate(by.items()):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        f2_obj(pfx + ' Paint drops %d' % k, bm, [c_glossy(pfx + ' Paint drop %d' % k, col, rough=0.12, coat=0.9)], root, coll)


# ---- Drift

def acc_nub_horns(ctx, base_dir=(0.10, 0.48, 0.82), L=0.26, R0=0.075, lean=(0.05, 0.50, 0.86), hook=0.08, color='#F2DDB8', tip=None, metal=0.0,
                  rough=0.35, tip_emit=None, es=0.0, ridges=4, tip_from=0.66, name='Horns'):
    """Short horns: each a stubby cone that rises from the brow, leans out and hooks in a little at
    its rounded tip (Drift's cream ones, Manta's silver ones, Tachyon's chrome ones with glowing tips)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for s in (1, -1):
        B, Nn = w_surface(ctx, (base_dir[0], s*base_dir[1], base_dir[2]))
        D = Vector((lean[0], s*lean[1], lean[2])).normalized()
        inw = Vector((0.0, -s, 0.3)).normalized()
        keys = [B - Nn*0.05, B + D*(L*0.35), B + D*(L*0.72) + inw*(hook*0.35), B + D*L + inw*hook]
        path = catmull_open(keys, 8); m = len(path)
        rad = [max(0.016, R0*(1.0 - 0.80*(i/(m - 1.0))**0.9)*(1.0 + 0.05*math.cos(TAU*ridges*i/(m - 1.0)))) for i in range(m)]
        ga_tube(bm, path, rad, ring=16, closed=False, caps=True, mat_of=lambda i, m=m: 1 if i > tip_from*(m - 1) else 0)
        r = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=rad[-1]*1.06, matrix=Matrix.Translation(path[-1]))
        ga_faces_of(r['verts'], 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mh = c_glossy(pfx + ' Horn', color, rough=rough, metal=metal, coat=0.5)
    mt = c_glossy(pfx + ' Horn tip', tip or w_mix(color, '#000000', 0.18), rough=rough, metal=metal, coat=0.5, emit=tip_emit, es=es)
    f2_obj(pfx + ' ' + name, bm, [mh, mt], H, coll)


def acc_drift_suit(ctx, color='#5A2A9A', dark='#2E1650', white='#F4F1EC', black='#1C1A20', steel='#D5DCE8', hem_z=0.56, top_z=1.40, pad=0.12,
                   sleeve_r=0.142, yoke_z=1.28, cell=0.06):
    """Drift: a purple race suit: dark side panels, a chequered yoke over the shoulders, a
    chequered band round each upper arm, dark cuffs and collar, and two harness straps with buckles."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mo = f2_mat(pfx + ' Suit', color, rough=0.42, sheen=0.4, coat=0.25, coat_r=0.2)
    mw = f2_mat(pfx + ' Suit check white', white, rough=0.5, sheen=0.3)
    mk = f2_mat(pfx + ' Suit check black', black, rough=0.5, sheen=0.3)
    md = f2_mat(pfx + ' Suit dark', dark, rough=0.5, sheen=0.4)

    def mat_fn(i, j, z, ph):
        a = abs(ga_wrap(ph))
        if z >= yoke_z and 0.30 < a < 2.55:
            return 1 if (int((z - yoke_z)/cell) + j//3) % 2 == 0 else 2
        if z < yoke_z and 1.15 < a < 1.75:
            return 3
        return 0
    rows = int(round((top_z - hem_z)/0.015))
    o, radii, spt = ga_shell(ctx, 'Suit', [mo, mw, mk, md], hem_z, top_z, pad=pad, flare=0.03, rows=rows, cols=144, mat_fn=mat_fn)
    sb = bmesh.new(); cb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side][:-1]
        p2 = ga_resample(path, 0.04)
        n = len(p2)
        rr = [sleeve_r*(1.0 - 0.10*k/max(1, n - 1)) for k in range(n)]
        fs = f2_sweep(sb, p2, rr, ring=24, closed=False, caps=True)
        for i in range(n - 1):
            if 3 <= i <= 4:
                for k in range(24):
                    fs[i*24 + k].material_index = 1 if (i + k//3) % 2 == 0 else 2
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        f2_sweep(cb, [end - dv*0.02 + (e1*math.cos(TAU*k/24) + e2*math.sin(TAU*k/24))*rr[-1]*0.95 for k in range(24)], [0.034]*24, ring=10, closed=True, caps=False)
    f2_sweep(cb, [spt(top_z - 0.005, TAU*k/96, 0.016, lift) for k in range(96)], [0.040]*96, ring=10, closed=True, caps=False)
    f2_sweep(cb, [spt(hem_z + 0.015, TAU*k/96, 0.008, lift) for k in range(96)], [0.028]*96, ring=10, closed=True, caps=False)
    hb = bmesh.new(); kb = bmesh.new()
    for s in (1, -1):
        pts, nrms = ga_surface_path(ctx, [(1.36, s*0.34), (1.16, s*0.25), (0.92, s*0.20), (0.66, s*0.17)], pad=pad + 0.012, hem_z=hem_z, top_z=top_z)
        ga_strap(hb, pts, nrms, 0.05, 0.016)
        P = spt(1.12, s*0.245, 0.034, lift)
        Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
        c_prism(kb, c_poly('rrect', w=0.036, h=0.03, r=0.009), 0.018, P, U, V, Wn, bevel=0.004)
    for b_ in (sb, cb, hb, kb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Suit sleeves', sb, [mo, mw, mk], root, coll)
    f2_obj(pfx + ' Suit trim', cb, [md], root, coll)
    f2_obj(pfx + ' Suit straps', hb, [f2_mat(pfx + ' Suit strap', black, rough=0.6)], root, coll)
    ok = f2_obj(pfx + ' Suit buckles', kb, [c_glossy(pfx + ' Suit buckle', steel, rough=0.2, metal=0.9, coat=0.3)], root, coll); c_sharp(ok, 40)


def acc_leg_checks(ctx, white='#F4F1EC', black='#1C1A20', z=(0.26, 0.62), cell=0.045, r=(0.125, 0.15), zr=(0.20, 0.68), wide=2, off=0.008):
    """Drift: a chequered stripe down the outside of each trouser leg, laid on the cloth."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    nz = int(round((z[1] - z[0])/cell))
    for s in (-1, 1):
        grid = []
        for i in range(nz + 1):
            zz = z[0] + (z[1] - z[0])*i/nz
            R = r[0] + (r[1] - r[0])*(zz - zr[0])/(zr[1] - zr[0])
            P, A, e1, e2 = ga_leg_frame(BP, s, zz)
            row = []
            for j in range(wide + 1):
                ph = s*math.pi*0.5 + (j - wide*0.5)*cell/R
                row.append(bm.verts.new(P + (e1*math.cos(ph) + e2*math.sin(ph))*(R + off)))
            grid.append(row)
        for i in range(nz):
            for j in range(wide):
                f = bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
                f.normal_update()
                if f.normal.y*s < 0:
                    f.normal_flip()
                f.material_index = (i + j) % 2
    f2_obj(pfx + ' Leg checks', bm, [f2_mat(pfx + ' Leg check white', white, rough=0.5), f2_mat(pfx + ' Leg check black', black, rough=0.5)], root, coll)


def acc_steering_wheel(ctx, grip='#2A2630', spoke='#C9D2DC', mark='#FF4FB8', r=0.030, face=(1.0, 0.0, 0.50)):
    """Drift: a racing wheel held in both hands at nine and three: a fat rim with a pink mark at
    twelve, three drilled spokes and a round hub."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hl = ga_hand(ctx, 'L'); hr = ga_hand(ctx, 'R')
    pl = hl[0] + hl[1]*0.02; pr = hr[0] + hr[1]*0.02
    C = (pl + pr)*0.5; R = max(0.16, (pl - pr).length*0.5)
    X = (pl - pr).normalized()
    Wn = Vector(face); Wn = (Wn - X*Wn.dot(X)).normalized()
    Up = Wn.cross(X).normalized()
    if Up.z < 0: Up = -Up
    M4 = Matrix((X, Up, Wn)).transposed().to_4x4(); M4.translation = C
    gb = bmesh.new(); sb = bmesh.new(); mb = bmesh.new()
    add_torus(gb, M4, R, r, 56, 14)
    for a in (0.0, math.pi, -math.pi*0.5):
        U = X*math.cos(a) + Up*math.sin(a); V = Wn.cross(U).normalized()
        c_prism(sb, ga_round_poly([(0.035, -0.030), (R - r*0.6, -0.020), (R - r*0.6, 0.020), (0.035, 0.030)], 1), 0.014, C - Wn*0.012, U, V, Wn, bevel=0.004)
    c_lathe(sb, [(-0.030, 0.0), (-0.030, 0.062), (-0.006, 0.070), (0.004, 0.058), (0.010, 0.0)], 28, M4)
    c_lathe(mb, [(0.008, 0.0), (0.008, 0.030), (0.016, 0.024), (0.018, 0.0)], 20, M4)
    f2_sweep(mb, [C + (X*math.sin(t) + Up*math.cos(t))*R for t in [-0.16 + 0.32*k/8 for k in range(9)]], [r*1.07]*9, ring=14, closed=False, caps=True)
    for b_ in (gb, sb, mb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Wheel grip', gb, [f2_mat(pfx + ' Wheel grip', grip, rough=0.6, sheen=0.3)], root, coll)
    o = f2_obj(pfx + ' Wheel hub', sb, [c_glossy(pfx + ' Wheel hub', spoke, rough=0.2, metal=0.9, coat=0.3)], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' Wheel mark', mb, [c_glossy(pfx + ' Wheel mark', mark, rough=0.3, coat=0.6)], root, coll)


# ---- Piston

def ga_cow_wool(k, c, rnd):
    """Piston's fleece: cream curls with brown patches (a palette by position)."""
    v = math.sin(c.x*3.3 + 0.7)*math.sin(c.y*3.1 + 1.9) + 0.7*math.sin(c.z*2.9 + 0.5)
    pal = ('#7A4A2A', '#8A5632', '#6A3E22') if v > 0.62 else ('#FFF4E6', '#FFFFFF', '#F6E8D2')
    return pal[rnd.randrange(3)]


def acc_face_spots(ctx, spots=((-0.235, -0.115, 0.070, 1.3), (0.300, 0.060, 0.050, 3.6), (0.120, 0.400, 0.045, 5.2)), color='#7A4A2A'):
    """Piston: brown patches on the face, each (y, z, size, seed)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    for (y0, z0, sz, sd) in spots:
        ga_face_decal(ctx, bm, ga_blob_poly(sz, sd, n=22, a=0.26, b=0.16), y0, z0, off=0.004, rings=3)
    f2_obj(pfx + ' Face spots', bm, [f2_mat(pfx + ' Face spot', color, rough=0.55, sheen=0.3)], H, coll)


def acc_aviator_cap(ctx, leather='#EBD2A0', trim='#7A4A2A', red='#D8232F', white='#FBFAF6', brass='#D9A441', seam='#B08A54',
                    tilt=(-0.50, 0.0, 1.0), c0=0.42, c_side=0.10, off=0.05, lats=(-0.084, -0.042, 0.0, 0.042, 0.084), seams=(1.02, 2.10)):
    """Piston: a cream leather flying cap that hugs the head, set back off the brow and coming
    down over the ears and the nape (c0 and c_side are the rim's cosines from the cap's axis at
    the front and round the sides): red and white racing stripes front to back over the top,
    stitched panel welts down each side, a brown rim, round brown ear cups with a brass stud and
    a buckled chin strap. Leaves ctx['cap'] (axis, rim cosine, offset) for goggles worn on it."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(tilt).normalized()
    nc, nr = 72, 14
    ths = [TAU*k/nc for k in range(nc)]

    def cz(th, t):
        a = abs(ga_wrap(th)); x = min(1.0, max(0.0, (a - 0.80)/0.60))
        c = c0 + (c_side - c0)*x*x*(3.0 - 2.0*x)
        return c + (0.985 - c)*(1.0 - (1.0 - t)**1.5)

    def hp(th, t, o):
        return ga_head_ring(ctx, n, cz(th, t), o, [th])[0]
    rings = [[hp(th, i/nr, off) for th in ths] for i in range(nr + 1)]
    top = sum(rings[-1], Vector())/nc + n*0.008
    bm = bmesh.new(); c_grid(bm, rings, top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ml = c_add_bump(f2_mat(pfx + ' Aviator cap', leather, rough=0.5, sheen=0.4, coat=0.2, coat_r=0.3), scale=120.0, strength=0.12, dist=0.002)
    o = f2_obj(pfx + ' Aviator cap', bm, [ml], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.02; sm.offset = 1.0
    # the stripes: five ribbons side by side over the top
    sb = [bmesh.new(), bmesh.new()]
    cl = [hp(0.0, i/nr, off + 0.024) for i in range(1, nr + 1)] + [top + n*0.022] + [hp(math.pi, i/nr, off + 0.024) for i in range(nr, 0, -1)]
    path = catmull_open(cl, 3)
    lm = max(abs(v) for v in lats)
    for k, lat in enumerate(lats):
        w_ribbon(sb[k % 2], [p + Vector((0.0, lat, -0.018*(lat/lm)**2)) for p in path], [0.040]*len(path), 0.010, Vector((0, 1, 0)))
    tb = bmesh.new(); kb = bmesh.new(); mb = bmesh.new()
    for s in (1, -1):       # the panel welts
        for a in seams:
            pts = catmull_open([hp(s*a, i/nr, off + 0.022) for i in range(nr - 1)], 3)
            f2_sweep(mb, pts, [0.0085]*len(pts), ring=8, closed=False, caps=True)
    f2_sweep(tb, [hp(th, 0.0, off + 0.012) for th in ths], [0.022]*nc, ring=10, closed=True, caps=False)
    for s in (1, -1):
        P, Nn = ga_head_pt(ctx, (-0.06, s*1.0, 0.16), off + 0.01)
        e1 = (Vector((1, 0, 0)) - Nn*Nn.x).normalized(); e2 = Nn.cross(e1).normalized()
        f2_superell(tb, P + Nn*0.02, e1, e2, Nn, (0.125, 0.135, 0.055), e=(0.9, 0.9, 0.6), seg=28, rings=14)
        bmesh.ops.create_uvsphere(kb, u_segments=12, v_segments=8, radius=0.022, matrix=Matrix.Translation(P + Nn*0.075))
        pts = [P + Nn*0.03 + Vector((0.0, 0.0, -0.10)), P + Vector((0.06, -s*0.02, -0.26)), Vector((0.28, s*0.20, -0.44)), Vector((0.34, 0.0, -0.50))]
        pth = catmull_open(pts, 6)
        w_ribbon(tb, pth, [0.05]*len(pth), 0.015, Vector((0.3, 0, 1.0)))
    c_prism(kb, c_poly('rrect', w=0.034, h=0.040, r=0.01), 0.022, Vector((0.345, 0.0, -0.50)), Vector((0, 1, 0)), Vector((0.3, 0, 1)).normalized(),
            Vector((1, 0, -0.3)).normalized(), bevel=0.005)
    for b_ in sb + [tb, kb, mb]:
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Cap welts', mb, [f2_mat(pfx + ' Cap welt', seam, rough=0.55, sheen=0.3)], H, coll)
    f2_obj(pfx + ' Cap stripes red', sb[0], [f2_mat(pfx + ' Cap stripe red', red, rough=0.45, sheen=0.3)], H, coll)
    f2_obj(pfx + ' Cap stripes white', sb[1], [f2_mat(pfx + ' Cap stripe white', white, rough=0.45, sheen=0.3)], H, coll)
    f2_obj(pfx + ' Cap trim', tb, [c_add_bump(f2_mat(pfx + ' Cap trim', trim, rough=0.5, sheen=0.3, coat=0.2), scale=120.0, strength=0.12, dist=0.002)], H, coll)
    f2_obj(pfx + ' Cap brass', kb, [c_glossy(pfx + ' Cap brass', brass, rough=0.22, metal=0.9, coat=0.3)], H, coll)
    ctx['cap'] = (n, c0, off)


def acc_aviator_goggles(ctx, brass='#C9963A', lens='#FFB81A', pad='#5A3423', strap='#7A4A2A', cg=0.55, az=0.40, R=0.122, r=0.027, lift=0.118,
                        face=0.50):
    """Piston: brass flying goggles pushed up onto the cap: two round amber lenses (opaque, like
    every lens here) in fat brass rims on leather pads, a bridge and a strap round the cap. They
    sit in the cap's own frame (cg is the cosine from its axis), rest on their lower rims and
    face forward by `face`."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    n = Vector(ctx['cap'][0]) if ctx.get('cap') else Vector((0.0, 0.0, 1.0))
    f = Vector((1, 0, 0)); f = (f - n*f.dot(n)).normalized(); l = n.cross(f).normalized()
    sg = math.sqrt(max(0.0, 1.0 - cg*cg))
    rb = bmesh.new(); lb = bmesh.new(); pb = bmesh.new(); sb = bmesh.new()
    cen = {}
    for s in (1, -1):
        d = (n*cg + (f*math.cos(az) + l*(s*math.sin(az)))*sg).normalized()
        P, Nn = ga_head_pt(ctx, d, lift)
        fw = Vector((1.0, s*0.22, 0.10)).normalized()
        Wn = (Nn*(1.0 - face) + fw*face).normalized()
        M4 = c_frame_m4(P, Wn, Vector((0, 0, 1)))
        add_torus(rb, M4, R, r, 40, 12)
        c_lathe(rb, [(-0.045, R*0.96), (-0.005, R*1.02)], 40, M4)
        add_torus(pb, M4 @ Matrix.Translation((0, 0, -0.045)), R*0.98, r*1.15, 40, 10)
        c_lathe(lb, [(0.0, R*0.99)] + [(0.034*math.sin(math.pi/2*k/8.0), R*0.99*math.cos(math.pi/2*k/8.0)) for k in range(1, 9)], 40, M4 @ Matrix.Translation((0, 0, -0.006)))
        cen[s] = (P, Wn)
    mid = (cen[1][0] + cen[-1][0])*0.5 + (cen[1][1] + cen[-1][1]).normalized()*0.02
    f2_sweep(rb, [cen[-1][0].lerp(mid, 0.72), mid, cen[1][0].lerp(mid, 0.72)], [r*0.75]*3, ring=10, closed=False, caps=True)
    a1 = az + 0.42
    pts = ga_head_ring(ctx, n, cg*0.94, 0.078, [a1 + (TAU - 2*a1)*k/40 for k in range(41)])
    w_ribbon(sb, pts, [0.05]*len(pts), 0.012, n)
    for b_ in (rb, lb, pb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Goggles', rb, [c_glossy(pfx + ' Goggle brass', brass, rough=0.25, metal=0.9, coat=0.3)], H, coll)
    f2_obj(pfx + ' Goggle lenses', lb, [c_glossy(pfx + ' Goggle lens', lens, rough=0.10, metal=0.0, coat=1.0, emit=lens, es=0.55)], H, coll)
    f2_obj(pfx + ' Goggle pads', pb, [f2_mat(pfx + ' Goggle pad', pad, rough=0.6, sheen=0.3)], H, coll)
    f2_obj(pfx + ' Goggle strap', sb, [f2_mat(pfx + ' Goggle strap', strap, rough=0.6, sheen=0.3)], H, coll)


def acc_ear_spots(ctx, spots=((0.36, 0.22, 0.078, 1.1), (0.70, -0.18, 0.060, 2.7), (0.14, -0.40, 0.045, 4.0)), color='#7A4A2A', name='Ear spots'):
    """Piston: brown patches on the back of both ears, each (how far along the ear 0 .. 1, how far
    across -1 .. 1, size, seed), laid on the ear's own surface."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    E = C['head']['ear']
    bm = bmesh.new()
    for s, side in ((1, 'L'), (-1, 'R')):
        o = bpy.data.objects.get(pfx + ' Ear ' + side)
        if o is None:
            continue
        bv = ga_mesh_bvh(o)
        d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
        loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
        rp = loc - nrm*0.03
        X = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
        inn = Vector(E.get('inner', (1.0, 0.0, 0.4)))
        Zi = (inn - X*inn.dot(X)).normalized(); Y = Zi.cross(X).normalized()
        for (t0, y0, sz, sd) in spots:
            def place(u, v, t0=t0, y0=y0):
                q = rp + X*(t0*E['L'] + u) + Y*(s*y0*E['W'] + v)
                hit = bv.ray_cast(q - Zi*0.5, Zi, 1.0)
                if hit[0] is None:
                    return q - Zi*(E['T']*0.6)
                return hit[0] - Zi*0.004
            ga_decal(bm, ga_blob_poly(sz, sd + s, n=20, a=0.24, b=0.14), place, rings=3, out=-Zi)
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' Ear spot', color, rough=0.55, sheen=0.3)], H, coll)


# ---- Vesper

def ga_wool_cuffs(ctx, name='Wool cuffs', wrists=True, ankles=True, pal=None, r=0.052, ankle_z=0.235, ankle_R=0.105, wrist_R=0.085, seed=5):
    """Fluffy cuffs of the pilot's own wool at the wrists and ankles of a suit."""
    root, coll, pfx, BP, M, C = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M'], ctx['C']
    rnd = random.Random(seed); specs = []
    if ankles:
        for s in (-1, 1):
            P, A, e1, e2 = ga_leg_frame(BP, s, ankle_z)
            for k in range(9):
                a = TAU*(k + 0.5*rnd.random())/9
                specs.append((P + (e1*math.cos(a) + e2*math.sin(a))*ankle_R + A*rnd.uniform(-0.015, 0.015), r*rnd.uniform(0.9, 1.15), 2))
    if wrists:
        for side in ('L', 'R'):
            path = ctx['body']['arm_paths'][side]
            p = path[-2]; dv = (path[-1] - path[-3]).normalized()
            e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
            for k in range(8):
                a = TAU*(k + 0.5*rnd.random())/8
                specs.append((p + (e1*math.cos(a) + e2*math.sin(a))*wrist_R, r*rnd.uniform(0.85, 1.1), 2))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal or C['wool'], seed, lump=0.2, freq=2.0), [M['wool']], root, coll)


def acc_plait(ctx, root=(-0.50, -0.50, -0.10), keys=((-0.30, -0.60, -0.28), (-0.16, -0.82, -0.60), (-0.08, -0.90, -0.90), (-0.02, -0.88, -1.16)),
              color='#C20E2C', R=0.145, band='#F2C640', tail=0.28):
    """Vesper: a long, thick three-strand plait from behind one ear, swinging out past the elbow
    (keys are points in the head's own space), a gold band near its end and loose curls below it."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, root, -0.02)
    path = catmull_open([P] + [Vector(o) for o in keys], 14)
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
        side = Tg.cross(Vector((1, 0, 0)))
        if side.length < 1e-3: side = Tg.orthogonal()
        side.normalize()
        sc = 1.0 - 0.30*(s/tot)
        sg = 1 if k % 2 == 0 else -1
        A = (Tg*math.cos(0.62) + side*(sg*math.sin(0.62))).normalized()
        Bv = A.cross(side).normalized()
        f2_superell(bm, p + side*(sg*R*0.30*sc), A, side, Bv, (R*0.95*sc, R*0.55*sc, R*0.62*sc), e=(0.9, 0.9, 0.9), seg=20, rings=12)
        s += R*0.95*sc; k += 1
    tip = path[-1]; Tl = (path[-1] - path[-3]).normalized()
    # the loose end: three locks curling out below the band
    for (dy, dx, tw) in ((0.0, 0.0, 0.0), (0.07, 0.04, 1.2), (-0.06, 0.05, 2.4)):
        keys = [tip, tip + Tl*(tail*0.4) + Vector((dx*0.5, dy*0.6, 0.0)), tip + Tl*(tail*0.8) + Vector((dx, dy, 0.0)),
                tip + Tl*tail + Vector((dx + 0.05*math.cos(tw), dy + 0.06*math.sin(tw), 0.04))]
        pth = catmull_open(keys, 6); m = len(pth)
        f2_sweep(bm, pth, [R*0.42*(1.0 - 0.75*(j/(m - 1.0))**1.3) + 0.008 for j in range(m)], ring=12, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mh = c_glossy(pfx + ' Plait', color, rough=0.32, coat=0.6)
    c_add_bump(mh, scale=60.0, strength=0.15, dist=0.002)
    f2_obj(pfx + ' Plait', bm, [mh], H, coll)
    rb = bmesh.new()
    add_torus(rb, c_frame_m4(tip - Tl*0.03, Tl), R*0.52, 0.026, 28, 10)
    add_torus(rb, c_frame_m4(tip + Tl*0.02, Tl), R*0.48, 0.020, 28, 10)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    f2_obj(pfx + ' Plait band', rb, [c_glossy(pfx + ' Plait band', band, rough=0.2, metal=0.95, coat=0.4)], H, coll)


def ga_laurel_leaf(bm, P, D, S, Nn, L, W, T=0.012, it=2):
    """A laurel leaf with a round tip, lying along D on a surface whose normal is Nn: a little prism."""
    D = D.normalized(); S = (S - D*S.dot(D)).normalized()
    poly = ga_round_poly([(0.0, -W*0.20), (L*0.30, -W*0.50), (L*0.68, -W*0.44), (L*0.96, -W*0.14), (L*0.96, W*0.14), (L*0.68, W*0.44),
                          (L*0.30, W*0.50), (0.0, W*0.20)], it)
    c_prism(bm, poly, T, P + Nn*(T*0.5), D, S, Nn)


def acc_laurel_suit(ctx, color='#1C1A20', panel='#C2186A', gold='#F2C640', hem_z=0.56, top_z=1.30, pad=0.115, sleeve_r=0.135, belt_z=0.90,
                    pan=(0.52, 0.92), leaf_side=-1):
    """Vesper: the winner's black race suit: a magenta panel down each side of the front piped in
    gold, a black belt with a gold buckle, long sleeves, and a gold laurel branch printed down one
    thigh."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mo = f2_mat(pfx + ' Suit', color, rough=0.45, sheen=0.4, coat=0.25, coat_r=0.2)
    mp = f2_mat(pfx + ' Suit panel', panel, rough=0.42, sheen=0.4, coat=0.25, coat_r=0.2)
    mg = c_glossy(pfx + ' Suit gold', gold, rough=0.22, metal=0.95, coat=0.4)

    def mat_fn(i, j, z, ph):
        return 1 if pan[0] < abs(ga_wrap(ph)) < pan[1] else 0
    o, radii, spt = ga_shell(ctx, 'Suit', [mo, mp], hem_z, top_z, pad=pad, flare=0.03, rows=36, cols=144, mat_fn=mat_fn)
    ga_sleeves(ctx, 'Suit sleeves', [mo], r=sleeve_r, taper=0.12, cut=2, ring=24)
    spt2 = acc_shorts(ctx, color=color, name='Suit legs', z0=0.24, r0=0.125, r1=0.15, top=0.08, rough=0.45, sheen=0.4)
    gb = bmesh.new(); kb = bmesh.new()
    for s in (1, -1):
        for a in pan:
            pts = [spt(hem_z + (top_z - hem_z)*k/30.0, s*a, 0.010, lift) for k in range(31)]
            f2_sweep(gb, pts, [0.011]*31, ring=8, closed=False, caps=True)
    f2_sweep(gb, [spt(top_z - 0.008, TAU*k/96, 0.012, lift) for k in range(96)], [0.016]*96, ring=8, closed=True, caps=False)
    pts, nrms = ga_surface_path(ctx, [(belt_z, -math.pi + TAU*k/48) for k in range(49)], pad=pad + 0.012, n=2, hem_z=hem_z, top_z=top_z)
    ga_strap(kb, pts, nrms, 0.062, 0.018)
    P = spt(belt_z, 0.0, 0.038, lift)
    Wn = Vector((1, 0, 0)); U, V = c_basis(Wn)
    for (w, h, d) in ((0.058, 0.046, 0.016),):
        c_prism(gb, c_poly('rrect', w=w, h=h, r=0.012), d, P, U, V, Wn, bevel=0.004)
    c_prism(kb, c_poly('rrect', w=0.036, h=0.026, r=0.008), 0.022, P, U, V, Wn, bevel=0.003)
    # the laurel down one thigh, and the side stripe it grows along
    lb = bmesh.new()
    s = leaf_side
    zs = [0.30 + 0.34*k/8.0 for k in range(9)]

    def lp(z, th, off=0.008):
        Pq, A, e1, e2 = ga_leg_frame(BP, s, z)
        R = 0.125 + 0.025*(z - 0.24)/0.44 + off
        return Pq + (e1*math.cos(th) + e2*math.sin(th))*R, (e1*math.cos(th) + e2*math.sin(th)), A, (-e1*math.sin(th) + e2*math.cos(th))
    th0 = s*0.95
    f2_sweep(lb, [lp(z, th0, 0.006)[0] for z in zs], [0.007]*len(zs), ring=6, closed=False, caps=True)
    for k, z in enumerate(zs[:-1]):
        Pq, Nq, A, Tq = lp(z + 0.012, th0, 0.004)
        for sg in (1, -1):
            ga_laurel_leaf(lb, Pq + Tq*(sg*0.006), A*0.75 + Tq*(sg*0.66), Tq, Nq, 0.062 - 0.002*k, 0.030, it=1)
    Pq, Nq, A, Tq = lp(zs[-1], th0, 0.004)
    ga_laurel_leaf(lb, Pq, A, Tq, Nq, 0.06, 0.03, it=1)
    for b_ in (gb, kb, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Suit piping', gb, [mg], root, coll)
    f2_obj(pfx + ' Suit belt', kb, [f2_mat(pfx + ' Suit belt', '#0E0C10', rough=0.5, sheen=0.3)], root, coll)
    f2_obj(pfx + ' Laurel print', lb, [mg], root, coll)


def acc_laurel_collar(ctx, gold='#F2C640', pad=0.20, keys=((1.13, 0.07), (1.17, 0.42), (1.25, 0.86), (1.33, 1.30), (1.38, 1.75)), n=9, L=0.125, W=0.058):
    """Vesper: the winner's wreath worn as a collar: two gold laurel branches that meet on the chest
    and climb back over the shoulders, their leaves in pairs."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    for s in (1, -1):
        pts, nrms = ga_surface_path(ctx, [(z, s*ph) for z, ph in keys], pad=pad, n=10)
        f2_sweep(bm, pts, [0.012]*len(pts), ring=8, closed=False, caps=True)
        m = len(pts)
        for k in range(n):
            i = min(m - 2, int(1 + (m - 3)*k/(n - 1.0)))
            Tg = (pts[i + 1] - pts[i - 1]).normalized(); Nq = nrms[i]
            Sd = Nq.cross(Tg).normalized()
            for sg in (1, -1):
                D = (Tg*0.62 + Sd*(sg*0.70) + Nq*0.22).normalized()
                ga_laurel_leaf(bm, pts[i] + Nq*0.012 + Sd*(sg*0.008), D, Tg, (Nq*0.9 + Sd*(sg*0.3)).normalized(), L*(1.0 - 0.25*k/(n - 1.0)), W, T=0.016)
    P0 = ga_surface_path(ctx, [(keys[0][0] - 0.01, -0.01), (keys[0][0] - 0.01, 0.0), (keys[0][0] - 0.01, 0.01)], pad=pad + 0.01, n=2)[0][1]
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.03, matrix=Matrix.Translation(P0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Laurel collar', bm, [c_glossy(pfx + ' Laurel gold', gold, rough=0.2, metal=0.95, coat=0.4)], root, coll)


def acc_trophy(ctx, hand='L', gold='#F2C640', Hh=0.44, R=0.17, lean=(0.10, 0.0, 1.0)):
    """Vesper: the cup, held up from underneath: a wide gold bowl on a stem and a stepped foot,
    with two looping handles."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    s = 1.0 if hand == 'L' else -1.0
    A = Vector((lean[0], s*lean[1], lean[2])).normalized()
    B = hc + hd*0.05 + A*0.05
    M4 = c_frame_m4(B, A, Vector((1, 0, 0)))
    bm = bmesh.new()
    prof = [(0.0, 0.0), (0.0, R*0.62), (Hh*0.04, R*0.64), (Hh*0.07, R*0.50), (Hh*0.10, R*0.46), (Hh*0.13, R*0.30), (Hh*0.17, R*0.16), (Hh*0.30, R*0.13),
            (Hh*0.36, R*0.22), (Hh*0.40, R*0.20), (Hh*0.46, R*0.52), (Hh*0.60, R*0.82), (Hh*0.80, R*0.97), (Hh*0.98, R*1.03), (Hh, R*1.00),
            (Hh*0.985, R*0.93), (Hh*0.82, R*0.88), (Hh*0.62, R*0.70), (Hh*0.52, R*0.30), (Hh*0.50, 0.0)]
    c_lathe(bm, prof, 40, M4)
    X = (M4.to_3x3() @ Vector((0, 1, 0))).normalized()
    for sg in (1, -1):
        keys = [B + A*(Hh*0.93) + X*(sg*R*0.98), B + A*(Hh*0.99) + X*(sg*R*1.42), B + A*(Hh*0.80) + X*(sg*R*1.66), B + A*(Hh*0.60) + X*(sg*R*1.36),
                B + A*(Hh*0.60) + X*(sg*R*0.78)]
        pth = catmull_open(keys, 8)
        f2_sweep(bm, pth, [0.020]*len(pth), ring=10, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Trophy', bm, [c_glossy(pfx + ' Trophy gold', gold, rough=0.16, metal=1.0, coat=0.5)], root, coll)


def acc_confetti(ctx, n=18, cols=('#F2C640', '#FFE08A', '#E8A820'), seed=59, zr=(0.5, 2.5), R=(0.85, 1.35)):
    """Vesper: gold confetti tumbling round her. For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    rnd = random.Random(seed)
    bms = [bmesh.new() for _ in cols]
    for k in range(n):
        a = rnd.uniform(-2.4, 2.4); rr = rnd.uniform(*R)
        p = Vector((0.25 + rr*math.cos(a)*0.55, rr*math.sin(a), rnd.uniform(*zr) + BP['lift']))
        Wn = Vector((rnd.uniform(0.3, 1.0), rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6))).normalized()
        U = Wn.orthogonal().normalized(); V = Wn.cross(U)
        t = rnd.uniform(0, TAU); U, V = U*math.cos(t) + V*math.sin(t), V*math.cos(t) - U*math.sin(t)
        c_prism(bms[k % len(cols)], [(-0.045, -0.022), (0.045, -0.022), (0.045, 0.022), (-0.045, 0.022)], 0.006, p, U, V, Wn)
    for k, b_ in enumerate(bms):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        o = f2_obj(pfx + ' Confetti %d' % k, b_, [c_glossy(pfx + ' Confetti %d' % k, cols[k], rough=0.2, metal=0.9, coat=0.4)], root, coll); c_sharp(o, 30)


# ---- Wooldart

def acc_helmet_wings(ctx, gold='#FFC61A', shell='#F6F3EE', dark='#2A2630', visor='#FF7A1A', R=0.53, center=(-0.04, 0.0, 0.05), pod_z=-0.02,
                     feathers=((-0.16, 0.50, 0.86, 0.58), (-0.46, 0.56, 0.70, 0.49), (-0.74, 0.54, 0.44, 0.38)), fw=0.098, turn=0.80,
                     visor_el=(0.69, 1.17)):
    """Wooldart: what makes the white helmet a dart pilot's: a round pod over each ear with three
    gold wing feathers sweeping up and back from it, and an orange visor pushed up over the brow."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    Cc = Vector(center); Ro = R + 0.04
    pb = bmesh.new(); db = bmesh.new(); gb = bmesh.new()
    for s in (1, -1):
        ax = Vector((0.0, s, 0.0))
        Pc = Cc + Vector((0.0, s*(Ro - 0.02), pod_z))
        M4 = c_frame_m4(Pc, ax, Vector((1, 0, 0)))
        c_lathe(pb, [(-0.03, 0.0), (-0.03, 0.150), (0.030, 0.150), (0.052, 0.120), (0.052, 0.085)], 36, M4)
        c_lathe(db, [(0.050, 0.086), (0.040, 0.060), (0.046, 0.0)], 28, M4)
        add_torus(gb, M4 @ Matrix.Translation((0, 0, 0.050)), 0.100, 0.016, 36, 8)
        for k, (dx, dy, dz, L) in enumerate(feathers):
            D = Vector((dx, s*dy, dz)).normalized()
            Wn = ax*math.cos(turn) + Vector((1.0, 0.0, 0.0))*math.sin(turn)      # turned part-way to the front, so it shows face on
            Wn = (Wn - D*Wn.dot(D)).normalized()
            S = Wn.cross(D).normalized()
            if S.x > 0: S = -S
            poly = ga_round_poly([(0.0, -fw*0.60), (L*0.55, -fw*0.95), (L*0.92, -fw*0.70), (L, -fw*0.10), (L*0.98, fw*0.45), (L*0.80, fw*0.85),
                                  (L*0.40, fw), (0.0, fw*0.60)], 2)
            c_prism(gb, poly, 0.032, Pc + ax*(0.046 + 0.014*k) + Vector((0.012*k, 0.0, 0.0)) + D*0.07, D, S, Wn, bevel=0.008)
    # the raised visor: a band of the helmet's own sphere, a little proud of it, from pod to pod
    vb = bmesh.new(); rows = []
    for i in range(9):
        el = visor_el[0] + (visor_el[1] - visor_el[0])*i/8.0
        row = []
        for j in range(33):
            th = -1.22 + 2.44*j/32.0
            d = Vector((math.cos(el)*math.cos(th), math.sin(th), math.sin(el)*math.cos(th))).normalized()
            row.append(Cc + d*(Ro + 0.035 + 0.012*math.cos(th)))
        rows.append(row)
    w_grid(vb, rows)
    eb = bmesh.new()
    edge = rows[0] + [r[-1] for r in rows[1:]] + list(reversed(rows[-1]))[1:] + [r[0] for r in reversed(rows[1:-1])]
    f2_sweep(eb, edge, [0.014]*len(edge), ring=8, closed=True, caps=False)
    for b_ in (pb, db, gb, vb, eb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Helmet pods', pb, [c_glossy(pfx + ' Helmet pod', shell, rough=0.18, coat=0.8)], H, coll)
    f2_obj(pfx + ' Helmet pod cores', db, [c_glossy(pfx + ' Helmet pod core', dark, rough=0.3, coat=0.5)], H, coll)
    o = f2_obj(pfx + ' Helmet wings', gb, [c_glossy(pfx + ' Helmet wing', gold, rough=0.2, metal=0.85, coat=0.5)], H, coll); c_sharp(o, 40)
    ov = f2_obj(pfx + ' Helmet visor', vb, [c_glossy(pfx + ' Helmet visor', visor, rough=0.06, metal=0.25, coat=1.0, emit=visor, es=0.15)], H, coll)
    w_solid(ov, 0.016)
    f2_obj(pfx + ' Helmet visor edge', eb, [c_glossy(pfx + ' Helmet visor edge', shell, rough=0.2, coat=0.7)], H, coll)


# ---- shared by the last four: cheek marks, wool on the legs, a point along a line

def acc_cheek_marks(ctx, color='#FF4FA8', n=2, gy=0.275, gz=-0.04, L=0.060, w=0.018, slant=1.0, gap=0.040, emit=0.0, name='Cheek marks'):
    """Short slanted bars on each cheek, where the blush would be (Manta's two pink ones, Halo's
    three, Tachyon's two that glow)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    bar = c_poly('rrect', w=L*0.5, h=w*0.5, r=w*0.45)
    for s in (1, -1):
        for k in range(n):
            ga_face_decal(ctx, bm, ga_xf2(bar, 1.0, s*slant), s*(gy + gap*(k - (n - 1)*0.5)), gz, off=0.006, rings=1)
    if emit:
        m = c_glossy(pfx + ' Cheek mark', color, rough=0.4, coat=0.2, emit=color, es=emit)
    else:
        m = f2_mat(pfx + ' Cheek mark', color, rough=0.5)
    f2_obj(pfx + ' ' + name, bm, [m], H, coll)


def ga_leg_wool(ctx, name='Leg wool', z0=0.27, z1=0.58, r=0.066, R=0.082, per=5, pal=None, seed=9):
    """Wool down both legs: rings of curls from the ankle up to the hip."""
    root, coll, pfx, BP, M, C = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M'], ctx['C']
    rnd = random.Random(seed); specs = []
    nz = max(2, int(round((z1 - z0)/(r*1.25))))
    for s in (-1, 1):
        for i in range(nz + 1):
            P, A, e1, e2 = ga_leg_frame(BP, s, z0 + (z1 - z0)*i/nz)
            for k in range(per):
                a = TAU*(k + 0.5*(i % 2) + 0.3*rnd.random())/per
                specs.append((P + (e1*math.cos(a) + e2*math.sin(a))*R, r*rnd.uniform(0.9, 1.15), 2))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, pal or C['wool'], seed, lump=0.2, freq=2.0), [M['wool']], root, coll)


def ga_along(pts, t):
    """The point a fraction t (0 to 1) of the way along a line of points."""
    L = [0.0]
    for i in range(1, len(pts)):
        L.append(L[-1] + (pts[i] - pts[i - 1]).length)
    s = L[-1]*min(1.0, max(0.0, t))
    for i in range(1, len(pts)):
        if L[i] >= s:
            return pts[i - 1].lerp(pts[i], (s - L[i - 1])/max(1e-9, L[i] - L[i - 1]))
    return pts[-1].copy()


def ga_step(x):
    """A smooth step from 0 (x <= 0) to 1 (x >= 1)."""
    x = min(1.0, max(0.0, x))
    return x*x*(3.0 - 2.0*x)


def ga_muzzle_ramp(ctx, lo=0.80, hi=0.88):
    """Narrow the pale muzzle to a crisp patch round the nose and mouth, so the rest of the face
    keeps the base colour like a mask (Manta). lo and hi are cosines from the snout's direction:
    the base colour holds up to lo and the muzzle colour starts at hi."""
    m = ctx['M']['face']
    for nd in m.node_tree.nodes:
        if nd.type == 'VALTORGB' and len(nd.color_ramp.elements) == 2 and abs(nd.color_ramp.elements[1].position - 0.97) < 0.2:
            nd.color_ramp.elements[0].position = lo
            nd.color_ramp.elements[1].position = hi
            nd.color_ramp.interpolation = 'EASE'
            break


# ---- Manta

def acc_brow_goggles(ctx, frame='#C9D2DC', bands=('#8A4FD8', '#5A7BFF', '#3FD7F2', '#8FF0FF', '#FF7FD0'), glow='#3FD7F2', strap='#3A3640',
                     el=0.80, a0=0.95, hgt=0.105, gap=0.150, jut=0.03, pod=0.066):
    """Manta: flight goggles pushed up onto the brow: one wide lens in bands of shifting colour
    (opaque, like every lens here) in a thick silver frame with a notch over the nose, a round pod
    with a cyan light at each temple, and the strap running back from the pods."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    Rh = 0.47

    def at(az, e, extra=0.0):
        d = Vector((math.cos(e)*math.cos(az), math.cos(e)*math.sin(az), math.sin(e)))
        loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
        if loc is None:
            loc = d*Rh
        return loc + d*(gap + extra), d
    nc, nr = 48, 6
    rows = []
    for i in range(nr + 1):
        row = []
        for j in range(nc + 1):
            t = -1.0 + 2.0*j/nc
            hh = hgt*max(0.30, math.sqrt(max(0.0, 1.0 - abs(t)**4)))*(0.82 + 0.18*abs(t))
            vb = -hh + 0.036*math.exp(-(t/0.11)**2)
            v = vb + (hh - vb)*i/nr
            row.append(at(t*a0, el + v/Rh, jut*(1.0 - i/nr) + 0.010*math.sin(math.pi*i/nr))[0])
        rows.append(row)
    lb = bmesh.new(); w_grid(lb, rows)
    lb.faces.ensure_lookup_table()
    nb = len(bands)
    for i in range(nr):
        for j in range(nc):
            lb.faces[i*nc + j].material_index = min(nb - 1, int(((j + 0.5)/nc*0.85 + (i + 0.5)/nr*0.15)*nb))
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    ol = f2_obj(pfx + ' Brow goggles', lb, [c_glossy(pfx + ' Brow lens %d' % k, c, rough=0.12, metal=0.0, coat=1.0, emit=c, es=0.28)
                                           for k, c in enumerate(bands)], H, coll)
    sm = ol.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.022; sm.offset = -1.0
    fb = bmesh.new()
    loop = rows[0] + [rows[i][nc] for i in range(1, nr)] + list(reversed(rows[nr])) + [rows[i][0] for i in range(nr - 1, 0, -1)]
    f2_sweep(fb, loop, [0.021]*len(loop), ring=8, closed=True, caps=False)
    pc, dc = at(0.0, el + hgt/Rh, 0.012)
    Uc = Vector((0, 1, 0)); Vc = dc.cross(Uc).normalized()
    c_prism(fb, ga_round_poly([(-0.055, -0.022), (0.055, -0.022), (0.075, 0.0), (0.055, 0.022), (-0.055, 0.022), (-0.075, 0.0)], 1), 0.030, pc, Uc, Vc, dc,
            bevel=0.005)
    pb = bmesh.new(); gb = bmesh.new(); sb = bmesh.new()
    for s in (1, -1):
        az = s*(a0 + 0.10)
        pp, dd = at(az, el, 0.03)
        ax = (dd*0.5 + Vector((math.cos(az), math.sin(az), 0.0))*0.5).normalized()
        M4 = c_frame_m4(pp, ax, Vector((0, 0, 1)))
        c_lathe(pb, [(-0.035, 0.0), (-0.035, pod), (0.020, pod), (0.034, pod*0.80), (0.034, pod*0.52)], 24, M4)
        c_lathe(gb, [(0.030, pod*0.54), (0.036, pod*0.36), (0.040, 0.0)], 20, M4)
        pts = [at(s*(a0 + 0.14 + 0.95*k/10.0), el - 0.10*k/10.0, 0.012)[0] for k in range(11)]
        w_ribbon(sb, pts, [0.055]*11, 0.012, Vector((0, 0, 1)))
    for b_ in (fb, pb, gb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    mf = c_glossy(pfx + ' Brow goggle frame', frame, rough=0.2, metal=0.9, coat=0.4)
    f2_obj(pfx + ' Brow goggle frame', fb, [mf], H, coll)
    f2_obj(pfx + ' Brow goggle pods', pb, [mf], H, coll)
    f2_obj(pfx + ' Brow goggle lights', gb, [c_glossy(pfx + ' Brow goggle light', glow, rough=0.2, emit=glow, es=2.5)], H, coll)
    f2_obj(pfx + ' Brow goggle strap', sb, [f2_mat(pfx + ' Brow goggle strap', strap, rough=0.6, sheen=0.3)], H, coll)


def acc_wing_harness(ctx, strap='#2A2630', plate='#D5DCE8', dark='#2A2630', glow='#3FD7F2', pad=0.145, w=0.075, belt_z=0.84, zc=1.04):
    """Manta: the wingsuit's harness: dark straps over both shoulders, down to the hips and round
    the waist, silver buckles, and a five-sided silver chest plate with a cyan arrow pointing down."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    sb = bmesh.new(); kb = bmesh.new(); db = bmesh.new(); gb = bmesh.new()

    def spot(z, ph, extra=0.02):
        pts, nrms = ga_surface_path(ctx, [(z, ph - 0.01), (z, ph), (z, ph + 0.01)], pad=pad + extra, n=2)
        return pts[len(pts)//2], nrms[len(nrms)//2]
    for s in (1, -1):
        pts, nrms = ga_surface_path(ctx, [(zc, s*0.12), (1.22, s*0.36), (1.39, s*0.72), (1.38, s*1.6), (1.24, s*2.55), (belt_z + 0.04, s*2.85)], pad=pad)
        ga_strap(sb, pts, nrms, w, 0.022)
        pts, nrms = ga_surface_path(ctx, [(zc - 0.03, s*0.10), (0.95, s*0.40), (belt_z, s*0.78)], pad=pad)
        ga_strap(sb, pts, nrms, w*0.85, 0.022)
        for (z, ph) in ((1.215, s*0.35), (belt_z, s*0.50)):
            P, Nn = spot(z, ph, 0.03)
            U, V = c_basis(Nn)
            c_prism(kb, c_poly('rrect', w=0.050, h=0.036, r=0.010), 0.020, P, U, V, Nn, bevel=0.004)
            c_prism(db, c_poly('rrect', w=0.028, h=0.016, r=0.006), 0.026, P, U, V, Nn)
    pts, nrms = ga_surface_path(ctx, [(belt_z, -math.pi + TAU*k/48) for k in range(49)], pad=pad, n=2)
    ga_strap(sb, pts, nrms, w*1.1, 0.022)
    P, Nn = spot(zc, 0.0, 0.03)
    U, V = c_basis(Nn)
    c_prism(kb, ga_round_poly([(-0.085, 0.062), (0.085, 0.062), (0.110, -0.012), (0.0, -0.100), (-0.110, -0.012)], 1), 0.034, P, U, V, Nn, bevel=0.006)
    c_prism(db, ga_round_poly([(-0.058, 0.040), (0.058, 0.040), (0.074, -0.010), (0.0, -0.068), (-0.074, -0.010)], 1), 0.042, P, U, V, Nn)
    c_prism(gb, ga_round_poly([(-0.034, 0.022), (0.034, 0.022), (0.0, -0.040)], 1), 0.050, P, U, V, Nn)
    for b_ in (sb, kb, db, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Harness', sb, [f2_mat(pfx + ' Harness', strap, rough=0.5, sheen=0.3)], root, coll)
    o = f2_obj(pfx + ' Harness plates', kb, [c_glossy(pfx + ' Harness plate', plate, rough=0.2, metal=0.9, coat=0.4)], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' Harness insets', db, [f2_mat(pfx + ' Harness inset', dark, rough=0.45)], root, coll)
    f2_obj(pfx + ' Harness light', gb, [c_glossy(pfx + ' Harness light', glow, rough=0.2, emit=glow, es=2.5)], root, coll)


def acc_wingsuit(ctx, dark='#2A2630', pale='#F6E4F0', edge='#E83FA8', glow='#3FD7F2', back=0.03, sag=0.22, thick=0.016, tail=True):
    """Manta: the wing membranes: one each side from the arm down to the ankle, dark by the body
    with three cyan vents, pale toward the tip and edged in magenta, its free edge in two scallops;
    and a small tail membrane between the legs."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    wb = bmesh.new(); vb = bmesh.new()
    nt, nb = 22, 18
    for s, side in ((1, 'L'), (-1, 'R')):
        arm = [p + Vector((-back, 0.0, -0.045)) for p in ctx['body']['arm_paths'][side]]
        ank = ga_leg_pt(BP, s, 0.25)[0] + Vector((-back, s*0.085, 0.0))
        inner = catmull_open([arm[0] + Vector((0.0, 0.0, -0.05)), Vector((-back, s*0.49, 0.98)) + lift, Vector((-back, s*0.34, 0.63)) + lift, ank], 8)

        def P(t, b, arm=arm, inner=inner):
            tm = 1.0 - sag*(0.75*abs(math.sin(TAU*b))**0.9 + 0.25*math.sin(math.pi*b))
            tt = min(1.0, max(0.0, t*tm))
            p = ga_along(arm, tt).lerp(ga_along(inner, tt), min(1.0, max(0.0, b)))
            p.x -= 0.07*math.sin(math.pi*min(1.0, max(0.0, b)))*math.sin(math.pi*tt)
            return p
        n0 = len(wb.faces)
        w_grid(wb, [[P(j/nt, i/nb) for j in range(nt + 1)] for i in range(nb + 1)])
        wb.faces.ensure_lookup_table()
        for i in range(nb):
            for j in range(nt):
                t = (j + 0.5)/nt
                wb.faces[n0 + i*nt + j].material_index = 2 if t > 0.93 else (1 if t > 0.81 else 0)
        for (t, b) in ((0.68, 0.14), (0.72, 0.26), (0.68, 0.38)):
            c = P(t, b); U = (P(t + 0.06, b) - P(t - 0.06, b)).normalized()
            Wn = U.cross(P(t, b + 0.05) - P(t, b - 0.05)).normalized(); V = Wn.cross(U).normalized()
            c_prism(vb, c_poly('rrect', w=0.075, h=0.013, r=0.011), thick + 0.016, c, U, V, Wn)
    if tail:
        nj, ni = 10, 8
        grid = []
        for i in range(ni + 1):
            row = []
            for j in range(nj + 1):
                u = -1.0 + 2.0*j/nj
                z = 0.60 + (0.34 - 0.12*(1.0 - abs(u))**1.2 - 0.60)*i/ni
                yl = abs(ga_leg_pt(BP, 1, z)[0].y) - 0.03
                row.append(Vector((-back - 0.035*math.sin(math.pi*i/ni), u*yl, z)) + lift)
            grid.append(row)
        n0 = len(wb.faces)
        w_grid(wb, grid)
        wb.faces.ensure_lookup_table()
        for j in range(nj):
            wb.faces[n0 + (ni - 1)*nj + j].material_index = 2
        c_prism(vb, c_poly('rrect', w=0.011, h=0.075, r=0.010), thick + 0.016, Vector((-back - 0.03, 0.0, 0.44)) + lift, Vector((0, 1, 0)), Vector((0, 0, 1)),
                Vector((1, 0, 0)))
    for b_ in (wb, vb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    md = f2_mat(pfx + ' Wing dark', dark, rough=0.5, sheen=0.4)
    mp = f2_mat(pfx + ' Wing pale', pale, rough=0.45, sheen=0.5)
    me = f2_mat(pfx + ' Wing edge', edge, rough=0.4, sheen=0.5, coat=0.3)
    o = f2_obj(pfx + ' Wing membrane', wb, [md, mp, me], root, coll); w_solid(o, thick)
    f2_obj(pfx + ' Wing vents', vb, [c_glossy(pfx + ' Wing vent', glow, rough=0.3, emit=glow, es=2.5)], root, coll)


# ---- Halo

def acc_eye_visor(ctx, gold='#F2C640', rim='#FFE27A', white='#FFEFB4', gz=0.15, up=0.185, dn=0.150, a0=1.12, gap=0.028, dip=0.030, thick=0.024,
                  es=0.25, blade=(0.385, 0.030)):
    """Halo: a gold visor band across the eyes from temple to temple, opaque like every lens here:
    the eyes show through it (their lids take the visor's gold and their whites its tint), its
    lower edge dips to a point over the nose, and from each temple a round-tipped blade sweeps up
    and out like a wing."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    nc, nr = 72, 10

    def on_head(az, z, out):
        d = Vector((math.cos(az), math.sin(az), 0.0))
        loc, nrm, idx, dist = bvh.ray_cast(Vector((0.0, 0.0, z)) + d*3.0, -d, 6.0)
        base = loc if loc is not None else Vector((0.0, 0.0, z)) + d*0.44
        return base + d*out
    rows = []
    for i in range(nr + 1):
        row = []
        for j in range(nc + 1):
            az = -a0 + 2.0*a0*j/nc
            k = ga_step((abs(az) - 0.82)/(a0 - 0.82))       # 0 across the face, 1 at the temples
            zt = gz + up - 0.035*k
            zb = gz - dn - dip*math.exp(-(az/0.15)**2)
            zb += (zt - 0.10 - zb)*ga_step((abs(az) - 0.88)/(a0 - 0.88))
            row.append(on_head(az, zb + (zt - zb)*i/nr, gap + 0.035*k + 0.006*math.sin(math.pi*i/nr)))
        rows.append(row)
    bm = bmesh.new(); w_grid(bm, rows)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mg = c_glossy(pfx + ' Visor', gold, rough=0.14, metal=0.6, coat=1.0, emit=gold, es=es)
    o = f2_obj(pfx + ' Visor', bm, [mg], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = thick; sm.offset = -1.0
    fb = bmesh.new()
    loop = rows[0] + [rows[i][nc] for i in range(1, nr)] + list(reversed(rows[nr])) + [rows[i][0] for i in range(nr - 1, 0, -1)]
    f2_sweep(fb, loop, [0.011]*len(loop), ring=8, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' Visor rim', fb, [c_glossy(pfx + ' Visor rim', rim, rough=0.15, metal=0.9, coat=0.6)], H, coll)
    wb = bmesh.new()
    L = blade[0]; q = L/0.385
    poly = ga_round_poly([(-0.05*q, -0.062*q), (0.12*q, -0.052*q), (0.25*q, -0.010*q), (0.345*q, 0.056*q), (0.392*q, 0.118*q), (0.376*q, 0.146*q),
                          (0.31*q, 0.110*q), (0.21*q, 0.084*q), (0.10*q, 0.064*q), (-0.05*q, 0.062*q)], 2)
    for s in (1, -1):
        P0 = on_head(s*(a0 - 0.10), gz + up - 0.085, gap + 0.030)
        U = Vector((-0.22, s*0.80, 0.56)).normalized()
        Wn = Vector((1.0, s*0.25, 0.10)); Wn = (Wn - U*Wn.dot(U)).normalized()
        Up = Vector((0.0, 0.0, 1.0)); V = (Up - U*Up.dot(U) - Wn*Up.dot(Wn)).normalized()
        c_prism(wb, poly, blade[1], P0, U, V, Wn, bevel=0.008)
    bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:])
    f2_obj(pfx + ' Visor wings', wb, [mg], H, coll)
    for tag in ('L', 'R'):      # the lids are part of the visor
        ob = bpy.data.objects.get(pfx + ' Eyelid ' + tag)
        if ob is not None and ob.data.materials:
            ob.data.materials[0] = mg
    ms = bpy.data.materials.get(pfx + ' Sclera')
    if ms is not None:
        b = next(n for n in ms.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value = globals()['col4'](white)


def acc_armor_suit(ctx, shell='#F4F1F6', trim='#7F8BB2', plate='#D6CEF2', glow='#7FE0FF', hem_z=0.98, top_z=1.40, pad=0.115):
    """Halo: pearl-white hover armour: a chest shell with a raised breastplate and a small light,
    round shoulder guards, ribbed sleeves and ribbed legs. The fleece stays free round the waist."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    ms = c_glossy(pfx + ' Armor', shell, rough=0.22, metal=0.15, coat=0.8)
    mt = c_glossy(pfx + ' Armor trim', trim, rough=0.35, metal=0.30, coat=0.5)
    mb = c_glossy(pfx + ' Breastplate', plate, rough=0.20, metal=0.25, coat=0.9)
    o, radii, spt = ga_shell(ctx, 'Armor', [ms], hem_z, top_z, pad=pad, flare=0.0, rows=24, cols=96)
    tb = bmesh.new()
    f2_sweep(tb, [spt(hem_z + 0.012, TAU*k/96, 0.010, lift) for k in range(96)], [0.030]*96, ring=10, closed=True, caps=False)
    f2_sweep(tb, [spt(top_z - 0.010, TAU*k/96, 0.012, lift) for k in range(96)], [0.028]*96, ring=10, closed=True, caps=False)
    # the breastplate: a shield laid on the chest, with a rim, a centre ridge and a light
    poly = ga_round_poly([(-0.170, 0.130), (0.170, 0.130), (0.195, 0.020), (0.115, -0.105), (0.0, -0.175), (-0.115, -0.105), (-0.195, 0.020)], 2)
    place = ga_shell_place(spt, lift, 1.20, 0.0, 0.55, off=0.016)
    pb = bmesh.new(); ga_decal(pb, poly, place, rings=4, out=Vector((1, 0, 0)))
    op = f2_obj(pfx + ' Breastplate', pb, [mb], root, coll); w_solid(op, 0.030)
    edge = ga_shell_place(spt, lift, 1.20, 0.0, 0.55, off=0.030)
    f2_sweep(tb, [edge(u, v) for u, v in poly], [0.016]*len(poly), ring=8, closed=True, caps=False)
    f2_sweep(tb, [edge(0.0, 0.125 - 0.290*k/12.0) + Vector((0.004, 0.0, 0.0)) for k in range(13)], [0.013]*13, ring=8, closed=False, caps=True)
    for zz, a_in in ((1.075, 0.42), (1.035, 0.30)):      # plate seams round the sides and back, under the shield
        for s in (1, -1):
            f2_sweep(tb, [spt(zz, s*(a_in + (math.pi - a_in)*k/40.0), 0.004, lift) for k in range(41)], [0.012]*41, ring=6, closed=False, caps=True)
    gb = bmesh.new()
    Pg = edge(0.0, 0.050) + Vector((0.006, 0.0, 0.0))
    c_prism(gb, ga_round_poly([(0.0, 0.034), (0.026, 0.0), (0.0, -0.034), (-0.026, 0.0)], 1), 0.020, Pg, Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0)))
    sb = bmesh.new()
    for s in (1, -1):
        f2_superell(sb, Vector((0.0, s*0.43, 1.31 + lift)), Vector((1, 0, 0)), Vector((0, s, 0)), Vector((0, 0, 1)), (0.19, 0.17, 0.12), e=(0.6, 0.6, 0.6),
                    seg=28, rings=16)
        f2_sweep(tb, [Vector((0.186*math.cos(TAU*k/40), s*0.43 + 0.166*math.sin(TAU*k/40), 1.262 + lift)) for k in range(40)], [0.013]*40, ring=6,
                 closed=True, caps=False)
    for b_ in (tb, gb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Armor trim', tb, [mt], root, coll)
    f2_obj(pfx + ' Armor light', gb, [c_glossy(pfx + ' Armor light', glow, rough=0.2, emit=glow, es=2.5)], root, coll)
    f2_obj(pfx + ' Armor shoulders', sb, [ms], root, coll)
    ga_sleeves(ctx, 'Armor sleeves', [ms, mt], r=0.125, taper=0.10, cut=1, ring=24, step=0.018,
               ridge=lambda t: 0.09*abs(math.sin(math.pi*5.0*t))**0.7, cuff=(0.028, 1))
    ga_leg_tubes(ctx, 'Armor legs', [ms, mt], r0=0.105, r1=0.125, z0=0.17 + lift, z1=BP['hip_z'] + 0.02 + lift, n=36,
                 bulge=lambda t: 0.10*abs(math.sin(math.pi*4.0*t))**0.7, mat_of=lambda i: 1 if i < 2 else 0)


def acc_halo_ring(ctx, R=0.78, z=0.90, tilt=(0.20, 0.10), band='#E6ECF6', dark='#8A93A6', glow='#5FD8FF', pods=5, w=0.085, t=0.022, es=3.0):
    """Halo: the hover ring: a wide flat chrome hoop floating round the waist, tipped up on the
    pilot's left and down at the front, lit along its inner edge, with thruster pods that each
    carry a cyan light and a short jet underneath."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    C = Vector((0.0, 0.0, z + BP['lift']))
    R3 = Matrix.Rotation(tilt[0], 3, 'X') @ Matrix.Rotation(tilt[1], 3, 'Y')
    ax = (R3 @ Vector((0, 0, 1))).normalized()
    M4 = R3.to_4x4(); M4.translation = C
    rb = bmesh.new(); pb = bmesh.new(); gb = bmesh.new()
    c_lathe(rb, [(0.0, R - w), (t, R - w + 0.022), (t, R + w - 0.022), (0.0, R + w), (-t, R + w - 0.022), (-t, R - w + 0.022), (0.0, R - w)], 72, M4)
    add_torus(gb, M4, R - w - 0.002, 0.009, 72, 6)
    for k in range(pods):
        a = TAU*k/pods
        rad = (R3 @ Vector((math.cos(a), math.sin(a), 0.0))).normalized()
        tg = (R3 @ Vector((-math.sin(a), math.cos(a), 0.0))).normalized()
        Pk = C + rad*R
        f2_superell(pb, Pk, tg, rad, ax, (0.115, 0.105, 0.042), e=(0.5, 0.5, 0.6), seg=20, rings=12)
        c_prism(gb, c_poly('rrect', w=0.055, h=0.014, r=0.012), 0.016, Pk + rad*0.104, tg, ax, rad)
        c_lathe(gb, [(0.0, 0.0), (0.0, 0.036), (0.05, 0.044), (0.12, 0.028), (0.17, 0.012), (0.185, 0.0)], 16, c_frame_m4(Pk - ax*0.034, -ax, tg))
    for b_ in (rb, pb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Hover ring', rb, [c_glossy(pfx + ' Hover ring', band, rough=0.10, metal=1.0, coat=0.5)], root, coll)
    f2_obj(pfx + ' Hover pods', pb, [c_glossy(pfx + ' Hover pod', dark, rough=0.22, metal=0.9, coat=0.4)], root, coll)
    f2_obj(pfx + ' Hover lights', gb, [c_glossy(pfx + ' Hover light', glow, rough=0.3, emit=glow, es=es)], root, coll)


# ---- Rivet

def acc_weld_mask(ctx, shell='#3F5AA8', rim='#2E4488', lens=('#5A3FD8', '#3F8CFF', '#3FE6D2'), bolt='#E2B43C', scratch='#93A8E2', R=0.66,
                  center=(-0.02, 0.0, 0.04), el=(0.66, 1.62), th=0.74, win_el=(0.78, 1.06), win_th=0.44, thick=0.030):
    """Rivet: a welder's mask flipped up on top of the head: a curved blue shield with a dark
    window of shifting colour near its front edge, a gold bolt at each hinge, and a few scratches."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    Cc = Vector(center)

    def at(e, a, extra=0.0):
        d = Vector((math.cos(e)*math.cos(a), math.sin(a), math.sin(e)*math.cos(a))).normalized()
        return Cc + d*(R + 0.014*math.cos(a) + extra), d
    nr, nc = 24, 36
    rows = [[at(el[0] + (el[1] - el[0])*i/nr, -th + 2.0*th*j/nc)[0] for j in range(nc + 1)] for i in range(nr + 1)]
    bm = bmesh.new(); w_grid(bm, rows)
    bm.faces.ensure_lookup_table()
    nl = len(lens)
    for i in range(nr):
        e = el[0] + (el[1] - el[0])*(i + 0.5)/nr
        for j in range(nc):
            a = -th + 2.0*th*(j + 0.5)/nc
            if win_el[0] < e < win_el[1] and abs(a) < win_th:
                bm.faces[i*nc + j].material_index = 1 + min(nl - 1, int((a + win_th)/(2.0*win_th)*nl))
    for f in bm.faces:      # the outside faces away from the head
        f.normal_update()
        if f.normal.dot(f.calc_center_median() - Cc) < 0:
            f.normal_flip()
    ms = f2_mat(pfx + ' Weld mask', shell, rough=0.42, coat=0.3, coat_r=0.3)
    o = f2_obj(pfx + ' Weld mask', bm, [ms] + [c_glossy(pfx + ' Weld lens %d' % k, c, rough=0.06, metal=0.3, coat=1.0, emit=c, es=0.25)
                                               for k, c in enumerate(lens)], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = thick; sm.offset = -1.0
    fb = bmesh.new(); kb = bmesh.new()
    loop = rows[0] + [rows[i][nc] for i in range(1, nr)] + list(reversed(rows[nr])) + [rows[i][0] for i in range(nr - 1, 0, -1)]
    f2_sweep(fb, loop, [0.018]*len(loop), ring=8, closed=True, caps=False)
    win = ([at(win_el[0], -win_th + 2.0*win_th*k/12.0, 0.010)[0] for k in range(12)] + [at(win_el[0] + (win_el[1] - win_el[0])*k/6.0, win_th, 0.010)[0] for k in range(6)]
           + [at(win_el[1], win_th - 2.0*win_th*k/12.0, 0.010)[0] for k in range(12)] + [at(win_el[1] - (win_el[1] - win_el[0])*k/6.0, -win_th, 0.010)[0] for k in range(6)])
    f2_sweep(fb, win, [0.015]*len(win), ring=8, closed=True, caps=False)
    for s in (1, -1):
        P, d = at(el[0] + 0.30, s*(th - 0.10), 0.004)
        c_lathe(kb, [(0.0, 0.050), (0.018, 0.050), (0.030, 0.038), (0.036, 0.018), (0.038, 0.0)], 20, c_frame_m4(P, d, Vector((0, 0, 1))))
    # scratches: thin pale strokes lying on the shield, one-sided
    cb = bmesh.new()
    for (e0, a0, e1, a1) in ((1.16, -0.50, 1.30, -0.30), (1.22, 0.18, 1.40, 0.36), (1.12, 0.48, 1.20, 0.60), (1.36, -0.16, 1.48, -0.02), (0.72, 0.52, 0.84, 0.60)):
        ln = math.hypot(e1 - e0, a1 - a0); ne, na = -(a1 - a0)/ln*0.007, (e1 - e0)/ln*0.007
        strip = []
        for k in range(5):
            f = k/4.0; wk = math.sin(math.pi*(0.15 + 0.70*f))
            e = e0 + (e1 - e0)*f; a = a0 + (a1 - a0)*f
            strip.append((cb.verts.new(at(e + ne*wk, a + na*wk, 0.004)[0]), cb.verts.new(at(e - ne*wk, a - na*wk, 0.004)[0])))
        for k in range(4):
            f = cb.faces.new((strip[k][0], strip[k + 1][0], strip[k + 1][1], strip[k][1]))
            f.normal_update()
            if f.normal.dot(f.calc_center_median() - Cc) < 0:
                f.normal_flip()
    for b_ in (fb, kb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Weld mask rim', fb, [f2_mat(pfx + ' Weld mask rim', rim, rough=0.42, coat=0.3, coat_r=0.3)], H, coll)
    f2_obj(pfx + ' Weld mask bolts', kb, [c_glossy(pfx + ' Weld mask bolt', bolt, rough=0.22, metal=0.9, coat=0.3)], H, coll)
    f2_obj(pfx + ' Mask scratches', cb, [f2_mat(pfx + ' Mask scratch', scratch, rough=0.6)], H, coll)


def acc_leg_rolls(ctx, color='#5A64C8', z=0.20, R=0.137, r=(0.034, 0.027), name='Leg rolls'):
    """Trouser legs rolled up at the ankle: two fat rolls round each leg."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    for s in (-1, 1):
        ga_leg_ring(bm, BP, s, z + 0.012, R, r[0])
        ga_leg_ring(bm, BP, s, z + 0.066, R, r[1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, [f2_mat(pfx + ' ' + name, color, rough=0.6, sheen=0.5)], root, coll)


def acc_tool_apron(ctx, leather='#C96F1E', dark='#8E4A16', stitch='#FFE4AC', steel='#C9D2DC', red='#D8232F', gold='#E2B43C', pad=0.14, bib=(1.00, 1.30, 0.44),
                   skirt=(0.62, 1.00, 0.92), pocket_z=0.78):
    """Rivet: a leather work apron over the shirt: a bib held by straps over the shoulders with a
    gold rivet at each corner, a skirt tied round the waist, pale stitching along the edges, and a
    pocket with a spanner, a screwdriver and a punch."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, 0.50, 1.40, pad, 0.03, 2.4, 0.80)

    def half(z):
        if z < skirt[1]:
            return skirt[2]*(1.0 - 0.30*max(0.0, 1.0 - (z - skirt[0])/0.07)**2)
        return 0.60 + (bib[2] - 0.60)*(z - bib[0])/(bib[1] - bib[0])
    ml = c_add_bump(f2_mat(pfx + ' Apron', leather, rough=0.55, sheen=0.3, coat=0.15, coat_r=0.4), scale=90.0, strength=0.15, dist=0.002)
    md = f2_mat(pfx + ' Apron dark', dark, rough=0.55, sheen=0.3)
    rows_n, cols = 34, 28
    grid = []
    for i in range(rows_n + 1):
        z = skirt[0] + (bib[1] - skirt[0])*i/rows_n
        grid.append([spt(z, -half(z) + 2.0*half(z)*j/cols, 0.0, lift) for j in range(cols + 1)])
    ab = bmesh.new(); w_grid(ab, grid); ga_outward(ab, C0)
    oa = f2_obj(pfx + ' Apron', ab, [ml], root, coll)
    sm = oa.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.024; sm.offset = -1.0
    # stitching: dashes of pale thread along the edges
    tb = bmesh.new()
    runs = []
    for s in (1, -1):
        runs.append([spt(z, s*(half(z) - 0.055), 0.007, lift) for z in [skirt[0] + 0.045 + (skirt[1] - skirt[0] - 0.075)*k/18.0 for k in range(19)]])
        runs.append([spt(z, s*(half(z) - 0.055), 0.007, lift) for z in [bib[0] + 0.03 + (bib[1] - bib[0] - 0.06)*k/14.0 for k in range(15)]])
    a_s = skirt[2]
    runs.append([spt(skirt[0] + 0.035, -(a_s*0.74) + 2.0*a_s*0.74*k/40.0, 0.007, lift) for k in range(41)])
    runs.append([spt(bib[1] - 0.030, -(bib[2] - 0.055) + 2.0*(bib[2] - 0.055)*k/18.0, 0.007, lift) for k in range(19)])
    for pts in runs:
        ga_tube(tb, pts, [0.0065]*len(pts), ring=6, closed=False, caps=True, mat_of=lambda i: i % 2)
    # straps over the shoulders, the waist tie, the rivets
    sb = bmesh.new(); kb = bmesh.new()
    for s in (1, -1):
        pts, nrms = ga_surface_path(ctx, [(bib[1] - 0.02, s*bib[2]*0.80), (1.40, s*0.80), (1.37, s*1.7), (1.10, s*2.55), (skirt[1], s*2.75)], pad=pad + 0.02)
        ga_strap(sb, pts, nrms, 0.055, 0.018)
        P = spt(bib[1] - 0.045, s*bib[2]*0.80, 0.030, lift)
        bmesh.ops.create_uvsphere(kb, u_segments=14, v_segments=8, radius=0.022, matrix=Matrix.Translation(P))
        P = spt(skirt[1] - 0.03, s*(a_s - 0.06), 0.012, lift)
        bmesh.ops.create_uvsphere(kb, u_segments=14, v_segments=8, radius=0.020, matrix=Matrix.Translation(P))
    pts, nrms = ga_surface_path(ctx, [(skirt[1] - 0.02, a_s - 0.04 + (TAU - 2.0*a_s + 0.08)*k/32.0) for k in range(33)], pad=pad + 0.004, n=2)
    ga_strap(sb, pts, nrms, 0.05, 0.016)
    # the pocket and its tools
    pb = bmesh.new(); ob = bmesh.new()
    P = spt(pocket_z, 0.0, 0.024, lift)
    Wn = Vector((1, 0, 0)); U, V = c_basis(Wn)
    c_prism(pb, c_poly('rrect', w=0.125, h=0.072, r=0.020), 0.044, P, U, V, Wn, bevel=0.007)
    c_prism(pb, c_poly('rrect', w=0.130, h=0.018, r=0.009), 0.052, P + V*0.066, U, V, Wn, bevel=0.005)
    for (du, rot, kind) in ((-0.065, 0.16, 'spanner'), (0.005, -0.06, 'driver'), (0.066, -0.20, 'punch')):
        U2 = (U*math.cos(rot) + V*math.sin(rot)).normalized(); V2 = (V*math.cos(rot) - U*math.sin(rot)).normalized()
        base = P + U*du + V*0.050 + Wn*0.018
        if kind == 'spanner':
            ga_prism_m(ob, [(-0.011, 0.0), (0.011, 0.0), (0.011, 0.085), (-0.011, 0.085)], 0.011, base, U2, V2, Wn, 0)
            ga_prism_m(ob, ga_round_poly([(-0.011, 0.0), (-0.034, 0.030), (-0.026, 0.066), (-0.012, 0.066), (-0.012, 0.036), (0.012, 0.036), (0.012, 0.066),
                                          (0.026, 0.066), (0.034, 0.030), (0.011, 0.0)], 1), 0.011, base + V2*0.080, U2, V2, Wn, 0)
        elif kind == 'driver':
            ga_lathe_m(ob, [(0.0, 0.0), (0.0, 0.016), (0.075, 0.020), (0.092, 0.013), (0.098, 0.0)], 14, c_frame_m4(base, V2, Wn), 1)
        else:
            ga_lathe_m(ob, [(0.0, 0.0), (0.0, 0.012), (0.070, 0.012), (0.082, 0.008), (0.088, 0.0)], 12, c_frame_m4(base, V2, Wn), 0)
    for b_ in (tb, sb, kb, pb, ob):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Apron stitch', tb, [f2_mat(pfx + ' Apron stitch', stitch, rough=0.6), ml], root, coll)
    f2_obj(pfx + ' Apron straps', sb, [md], root, coll)
    f2_obj(pfx + ' Apron rivets', kb, [c_glossy(pfx + ' Apron rivet', gold, rough=0.22, metal=0.9, coat=0.3)], root, coll)
    f2_obj(pfx + ' Apron pocket', pb, [md], root, coll)
    oo = f2_obj(pfx + ' Apron tools', ob, [c_glossy(pfx + ' Tool steel', steel, rough=0.22, metal=0.9, coat=0.3),
                                         c_glossy(pfx + ' Tool handle', red, rough=0.3, coat=0.5)], root, coll); c_sharp(oo, 40)


def acc_wrench(ctx, hand='R', L=0.56, steel='#C9D2DC', axis=(0.22, 0.0, 1.0), across=(0.0, 1.0, 0.0)):
    """Rivet: a big combination spanner held in one hand: an open jaw at the top, a ring at the
    bottom."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    V = Vector(axis).normalized()
    U = Vector(across); U = (U - V*U.dot(V)).normalized()
    Wn = U.cross(V).normalized()
    base = hc + hd*0.03 - V*(L*0.30)
    bm = bmesh.new()
    c_prism(bm, [(-0.022, 0.0), (0.022, 0.0), (0.018, L*0.66), (-0.018, L*0.66)], 0.016, base, U, V, Wn, bevel=0.005)
    c_prism(bm, ga_round_poly([(-0.020, 0.0), (-0.066, 0.052), (-0.052, 0.125), (-0.026, 0.125), (-0.026, 0.066), (0.026, 0.066), (0.026, 0.125), (0.052, 0.125),
                               (0.066, 0.052), (0.020, 0.0)], 1), 0.020, base + V*(L*0.64), U, V, Wn, bevel=0.005)
    add_torus(bm, c_frame_m4(base - V*0.036, Wn, V), 0.040, 0.016, 28, 10)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' Wrench', bm, [c_glossy(pfx + ' Wrench', steel, rough=0.2, metal=0.95, coat=0.4)], root, coll); c_sharp(o, 40)


# ---- Tachyon

def acc_robo_limbs(ctx, armor='#2F4FD8', joint='#8A8E9A', glow='#B8F03C', es=1.8):
    """Tachyon: robot limbs: six-sided blue plates over the upper and lower arm and leg, round
    grey joints at the elbows, wrists and knees, and a lime light strip down each plate."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    ab = bmesh.new(); jb = bmesh.new(); gb = bmesh.new()

    def plate(pts, r0, r1, out):
        """A faceted plate along pts, and its light strip on the side `out` points to."""
        m = len(pts)
        q = [pts[0], pts[max(1, m//3)], pts[min(m - 2, 2*m//3)], pts[-1]]
        f2_sweep(ab, q, [r0*0.80, r0, r1, r1*0.80], ring=6, closed=False, caps=True)
        line = []
        for k in range(1, m - 1):
            Tg = (pts[k + 1] - pts[k - 1]).normalized()
            o = (out - Tg*out.dot(Tg)).normalized()
            line.append(pts[k] + o*((r0 + (r1 - r0)*k/(m - 1.0))*0.93))
        f2_sweep(gb, line, [0.015]*len(line), ring=6, closed=False, caps=True)
    for s, side in ((1, 'L'), (-1, 'R')):
        path = ga_resample(ctx['body']['arm_paths'][side], 0.03)
        n = len(path)
        plate(path[int(0.12*(n - 1)):int(0.46*(n - 1)) + 1], 0.118, 0.106, Vector((0.35, s*0.30, 0.88)))
        plate(path[int(0.56*(n - 1)):int(0.90*(n - 1)) + 1], 0.108, 0.094, Vector((0.35, s*0.30, 0.88)))
        bmesh.ops.create_uvsphere(jb, u_segments=16, v_segments=10, radius=0.088, matrix=Matrix.Translation(path[int(0.51*(n - 1))]))
        bmesh.ops.create_uvsphere(jb, u_segments=14, v_segments=8, radius=0.074, matrix=Matrix.Translation(path[int(0.95*(n - 1))]))
        for (z0, z1, r0, r1) in ((0.44, 0.63, 0.104, 0.118), (0.20, 0.37, 0.090, 0.100)):
            plate([ga_leg_pt(BP, s, z0 + (z1 - z0)*k/6.0)[0] for k in range(7)], r0, r1, Vector((1.0, 0.0, 0.0)))
        bmesh.ops.create_uvsphere(jb, u_segments=16, v_segments=10, radius=0.082, matrix=Matrix.Translation(ga_leg_pt(BP, s, 0.405)[0]))
        ga_leg_ring(jb, BP, s, 0.175, 0.080, 0.022)
    for b_ in (ab, jb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' Limb plates', ab, [c_glossy(pfx + ' Limb plate', armor, rough=0.3, metal=0.55, coat=0.6)], root, coll); c_sharp(o, 20)
    f2_obj(pfx + ' Limb joints', jb, [c_glossy(pfx + ' Limb joint', joint, rough=0.3, metal=0.9, coat=0.3)], root, coll)
    f2_obj(pfx + ' Limb lights', gb, [c_glossy(pfx + ' Limb light', glow, rough=0.3, emit=glow, es=es)], root, coll)


def ga_mesh_bvh(o):
    """A ray tree over an object's mesh, in its own space."""
    me = o.data
    return BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])


def ga_trace(bm, nb, keys, dist, point, scale=(1.0, 1.0), r=0.007, node=0.018, step=0.05):
    """One circuit trace: straight runs between the keys (pairs of angles or heights; scale turns
    each into a length), kept on the wool: dist(a, b) is how far out the wool is there (or None),
    point(a, b, d) the point at that distance. Runs bridge the dips between curls. A node goes at
    every key."""
    samples = []; marks = []
    for (a0, b0), (a1, b1) in zip(keys[:-1], keys[1:]):
        n = max(1, int(round(math.hypot((a1 - a0)*scale[0], (b1 - b0)*scale[1])/step)))
        marks.append(len(samples))
        for k in range(n):
            samples.append((a0 + (a1 - a0)*k/n, b0 + (b1 - b0)*k/n))
    marks.append(len(samples)); samples.append(keys[-1])
    rad = [dist(a, b) for a, b in samples]
    known = [x for x in rad if x is not None]
    if len(known) < max(2, len(rad)//2):
        return False
    last = known[0]
    for k in range(len(rad)):
        if rad[k] is None:
            rad[k] = last
        last = rad[k]
    for _ in range(4):
        rad = [rad[0]] + [max(rad[k], (rad[k - 1] + rad[k] + rad[k + 1])/3.0) for k in range(1, len(rad) - 1)] + [rad[-1]]
    pts = [point(a, b, d) for (a, b), d in zip(samples, rad)]
    f2_sweep(bm, pts, [r]*len(pts), ring=4, closed=False, caps=True)
    for k in marks:
        bmesh.ops.create_uvsphere(nb, u_segments=6, v_segments=3, radius=node*1.08, matrix=Matrix.Translation(pts[k]))
    return True


def acc_circuits(ctx, color='#C8F6FF', es=2.4, off=0.012,
                 body=(((0.30, 1.18), (0.30, 1.02), (0.62, 1.02), (0.62, 0.84)),
                       ((-0.25, 1.12), (-0.25, 0.92), (-0.55, 0.92), (-0.55, 0.74), (-0.30, 0.74)),
                       ((0.05, 0.86), (0.05, 0.70), (0.34, 0.70)),
                       ((1.20, 1.22), (1.20, 1.00), (1.55, 1.00), (1.55, 0.80)),
                       ((-1.10, 1.20), (-1.10, 1.04), (-1.45, 1.04), (-1.45, 0.82), (-1.15, 0.82)),
                       ((2.30, 1.24), (2.30, 1.04), (2.70, 1.04), (2.70, 0.84)),
                       ((-2.40, 1.20), (-2.40, 0.98), (-2.80, 0.98), (-2.80, 0.78)),
                       ((3.05, 1.10), (3.05, 0.88), (3.40, 0.88))),
                 head=(((0.90, 0.55), (0.90, 0.85), (1.50, 0.85), (1.50, 1.10)),
                       ((-0.80, 0.60), (-0.80, 0.95), (-1.50, 0.95), (-1.50, 0.65)),
                       ((0.30, 1.05), (0.30, 1.25), (-0.50, 1.25)),
                       ((2.40, 0.45), (2.40, 0.80), (3.00, 0.80), (3.00, 1.10)),
                       ((-2.30, 0.50), (-2.30, 0.90), (-2.90, 0.90)))):
    """Tachyon: circuit traces on the fleece: fine lines of light that run over the curls in
    straight runs and square turns, with a bright node at each end and each turn. The body's are
    given as (angle round the body, height), the head's as (angle round the head, elevation)."""
    root, H, coll, pfx, BP = ctx['root'], ctx['H'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    m = c_glossy(pfx + ' Circuit', color, rough=0.3, emit=color, es=es)
    bvh = ga_mesh_bvh(ctx['body']['wool'])

    def bdist(ph, z):
        d = Vector((math.cos(ph), math.sin(ph), 0.0))
        loc, nrm, idx, dist = bvh.ray_cast(Vector((C0.x, C0.y, z + lift)) + d*3.0, -d, 6.0)
        return None if loc is None else 3.0 - dist

    def bpoint(ph, z, d):
        return Vector((C0.x, C0.y, z + lift)) + Vector((math.cos(ph), math.sin(ph), 0.0))*(d + off)
    lb = bmesh.new(); nb = bmesh.new()
    for keys in body:
        ga_trace(lb, nb, keys, bdist, bpoint, (0.58, 1.0))
    for b_ in (lb, nb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Circuits', lb, [m], root, coll)
    f2_obj(pfx + ' Circuits nodes', nb, [m], root, coll)
    hw = bpy.data.objects.get(pfx + ' Head wool')
    if hw is None or not head:
        return
    hbvh = ga_mesh_bvh(hw)

    def hdir(az, e):
        return Vector((math.cos(e)*math.cos(az), math.cos(e)*math.sin(az), math.sin(e)))

    def hdist(az, e):
        d = hdir(az, e)
        loc, nrm, idx, dist = hbvh.ray_cast(d*3.0, -d, 6.0)
        return None if loc is None else 3.0 - dist

    def hpoint(az, e, d):
        return hdir(az, e)*(d + off)
    lb = bmesh.new(); nb = bmesh.new()
    for keys in head:
        ga_trace(lb, nb, keys, hdist, hpoint, (0.42, 0.52))
    for b_ in (lb, nb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Circuits head', lb, [m], H, coll)
    f2_obj(pfx + ' Circuits head nodes', nb, [m], H, coll)


def acc_glass_wool(ctx, rough=0.24, coat=0.7, emit='#1F7FE8', es=0.25):
    """Tachyon: fleece like blown glass: this pilot's own copy of the wool material, smoother,
    clear-coated and faintly lit from inside. In the game it is the class 'gloss fleece'
    (`ffh_class`, read by this file's g_class_mat): as shiny as gloss, and wool by its name, so
    the fleece dye colours it and the phone copy thins it like any other fleece.
    Call it last, so that it reaches every wool part."""
    pfx, M = ctx['pfx'], ctx['M']
    base = M['wool']
    nm = pfx + ' Glass wool'
    m = bpy.data.materials.get(nm)
    if m is None:
        m = base.copy(); m.name = nm
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.06
    b.inputs['Sheen Weight'].default_value = 0.2
    b.inputs['Emission Color'].default_value = globals()['col4'](emit)
    b.inputs['Emission Strength'].default_value = es
    m['ffh_class'] = 'gloss fleece'
    for o in ctx['coll'].objects:
        if o.type == 'MESH' and o.name.startswith(pfx + ' '):
            for k, sl in enumerate(o.data.materials):
                if sl == base:
                    o.data.materials[k] = m


def acc_pixel_trail(ctx, color='#5FD0FF', es=2.5, at=((-0.62, 0.55, 2.42, 0.11, 0.2), (-0.80, 0.80, 2.60, 0.075, -0.3), (-0.95, 1.02, 2.72, 0.05, 0.5),
                                                     (-0.70, -0.72, 2.30, 0.06, -0.2), (-0.90, -0.94, 2.14, 0.04, 0.4))):
    """Tachyon: squares of light breaking away behind the head (x, y, z, size, turn). For stills only."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    bm = bmesh.new()
    for (x, y, z, sz, rot) in at:
        U = Vector((0.0, math.cos(rot), math.sin(rot))); V = Vector((0.0, -math.sin(rot), math.cos(rot)))
        c_prism(bm, c_poly('rrect', w=sz, h=sz, r=sz*0.14), sz*0.30, Vector((x, y, z + BP['lift'])), U, V, Vector((1, 0, 0)), bevel=sz*0.05)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' Pixels', bm, [c_glossy(pfx + ' Pixel', color, rough=0.2, emit=color, es=es)], root, coll); c_sharp(o, 40)


# ---- batch 4: numbers 51 to 60

ARM_WHEEL_L = [(0.02, 0.40, 1.22), (0.06, 0.76, 1.12), (0.14, 0.94, 0.96)]
ARM_BANNER_L = [(0.02, 0.40, 1.24), (0.14, 0.74, 1.34), (0.30, 0.84, 1.56)]
ARM_ROLL_R = [(0.02, -0.40, 1.22), (0.34, -0.30, 1.04), (0.52, 0.18, 0.96)]
ARM_DRIVE_L = [(0.02, 0.40, 1.22), (0.38, 0.52, 1.08), (0.70, 0.25, 1.06)]
ARM_TROPHY_L = [(0.02, 0.40, 1.24), (0.20, 0.74, 1.40), (0.30, 0.80, 1.80)]
ARM_WING_L = [(0.02, 0.40, 1.24), (0.05, 0.76, 1.24), (0.10, 1.02, 1.28)]
ARM_WRENCH_R = [(0.02, -0.40, 1.24), (0.22, -0.64, 1.14), (0.40, -0.62, 1.36)]

CAST['Axle'] = ga_cast('Axle', 231, iris='#4A2A16', arm_l=ARM_WHEEL_L, arm_r=w_mirror(ARM_HIP_L), crown=False, backwool=False,
                       face=dict(m_w=0.27, m_h=0.20, teeth_n=8, tongue=None, m_tilt=0.035),
                       eyes=dict(lid=0.18, lid_tilt=0.34),
                       ear=dict(pos=(0.02, 0.44, -0.20), dir=(0.12, 1.0, -0.50), L=0.50),
                       keep=ga_closed_keep(0.50, 1.40),
                       acc=[('ga_under_hat', dict(tilt=(-0.10, 0.0, 1.0), c_hi=0.54, c_lo=-0.32, front=0.26, seed=241)),
                            ('acc_ram_horns', dict(base_dir=(-0.06, 0.82, 0.46), r0=0.30, R0=0.15, ridges=22, color='#A0602E', dark='#6E3F1C', metal=0.25,
                                                   rough=0.4)),
                            ('acc_back_cap', dict()),
                            ('acc_brows', dict(color='#3A2A22', gz=0.305, tilt=0.45, L=0.20, r=0.036, off=0.05)),
                            ('acc_bush_beard', dict(L=0.15, W=0.30, n=64)), ('acc_handlebar', dict(L=0.21, r=0.058, curl=0.055)),
                            ('acc_smudges', dict()),
                            ('acc_jumpsuit', dict()), ('acc_big_wheel', dict())])

CAST['Vinyl'] = ga_cast('Vinyl', 232, arm_l=ARM_BANNER_L, arm_r=ARM_ROLL_R,
                        skin=dict(blush='#FF6FB0', blush_k=0.9),
                        face=dict(m_w=0.27, m_h=0.26, teeth_n=6, tongue='in'),
                        eyes=dict(closed=('L', 'R')),
                        crown_pal=['#CF98EE', '#DDB0F5', '#C286E6', '#E6B8F0'],
                        keep=ga_closed_keep(0.50, 1.40),
                        acc=[('acc_curl_plume', dict(name='Curls', r=0.115, seed=281, palette=['#CF98EE', '#DDB0F5', '#C286E6', '#E6B8F0'],
                                 plumes=ga_mirror_plumes([
                                 ((0.35, 0.0, 0.92), [(0.06, 0.0, 0.16), (-0.02, 0.0, 0.30), (-0.18, 0.0, 0.34)], 1.45),
                                 ((0.20, 0.32, 0.90), [(0.02, 0.10, 0.14), (-0.08, 0.20, 0.20), (-0.20, 0.26, 0.14)], 1.2),
                                 ((-0.20, 0.50, 0.65), [(-0.08, 0.14, 0.0), (-0.14, 0.22, -0.16)], 1.1)]))),
                             ('acc_curl_plume', dict(name='Mint curls', r=0.115, seed=283, palette=['#4FE0C0', '#7FEED6', '#38D0AE'], plumes=[
                                 ((0.45, 0.24, 0.80), [(0.10, 0.04, 0.10), (0.14, 0.12, 0.04), (0.10, 0.20, -0.10), (0.02, 0.24, -0.22)], 1.35),
                                 ((0.05, -0.40, 0.90), [(0.0, -0.10, 0.16), (-0.10, -0.22, 0.20), (-0.22, -0.26, 0.12)], 1.2)])),
                             ('acc_safety_goggles', dict()), ('acc_hoops', dict(side='R')),
                             ('acc_check_tee', dict()),
                             ('acc_overalls', dict(cream='#2EC4B6', pink='#24A89C', belt='#1E8F85', metal='#D5DCE8', bib=(0.96, 1.18, 0.56))),
                             ('acc_dungaree_trim', dict()), ('acc_holo_wrap', dict()), ('acc_paint_drops', dict())])

CAST['Drift'] = ga_cast('Drift', 233, iris='#22C8D8', arm_l=ARM_DRIVE_L, arm_r=w_mirror(ARM_DRIVE_L), dark_wool=True,
                        face=dict(m_w=0.26, m_h=0.24, teeth_n=6, tongue='in', m_tilt=0.03),
                        eyes=dict(lid=0.24, lid_tilt=0.36, rim='#1A1024', glow=0.9),
                        keep=ga_closed_keep(0.50, 1.40),
                        crown_pal=['#3E1E70', '#4E2E88', '#32165E', '#5C3C9A'],
                        acc=[('acc_nub_horns', dict(base_dir=(0.05, 0.50, 0.80), L=0.34, R0=0.088, lean=(0.04, 0.62, 0.78), color='#F2DDB8',
                                                    tip='#D8B88A')),
                             ('acc_curl_plume', dict(name='Mane', r=0.115, seed=251, palette=['#3E1E70', '#4E2E88', '#32165E', '#5C3C9A'],
                                 plumes=ga_mirror_plumes([
                                 ((0.30, 0.0, 0.95), [(0.02, 0.0, 0.16), (-0.10, 0.0, 0.26), (-0.26, 0.0, 0.26)], 1.4),
                                 ((0.10, 0.36, 0.90), [(0.0, 0.12, 0.12), (-0.10, 0.22, 0.14), (-0.22, 0.26, 0.04)], 1.25),
                                 ((0.16, 0.62, 0.52), [(0.02, 0.12, -0.02), (0.04, 0.20, -0.18), (0.06, 0.20, -0.36)], 1.15),
                                 ((-0.20, 0.55, 0.50), [(-0.06, 0.14, -0.10), (-0.10, 0.20, -0.30), (-0.06, 0.20, -0.50), (0.0, 0.16, -0.68)], 1.25),
                                 ((-0.50, 0.20, 0.70), [(-0.14, 0.06, -0.04), (-0.22, 0.08, -0.26), (-0.22, 0.08, -0.48)], 1.3)]))),
                             ('acc_curl_plume', dict(name='Streak', r=0.10, seed=257, palette=['#F4F0FA', '#FFFFFF', '#E8E0F0'], plumes=[
                                 ((0.52, 0.04, 0.80), [(0.10, 0.0, 0.08), (0.08, -0.04, 0.20), (-0.04, -0.08, 0.28), (-0.20, -0.10, 0.26),
                                                       (-0.32, -0.08, 0.16)], 1.45),
                                 ((0.44, -0.24, 0.70), [(0.07, -0.08, -0.03), (0.08, -0.14, -0.16), (0.04, -0.17, -0.30)], 1.0)])),
                             ('acc_drift_suit', dict()),
                             ('acc_zip', dict(hem_z=0.56, top_z=1.38, pad=0.12, color='#D5DCE8')),
                             ('acc_shorts', dict(color='#5A2A9A', name='Race pants', z0=0.20, r0=0.125, r1=0.15, top=0.10, hem='#2E1650', waist='#2E1650')),
                             ('acc_leg_checks', dict()), ('acc_steering_wheel', dict(face=(1.0, 0.0, -0.30)))])

CAST['Piston'] = ga_cast('Piston', 234, iris='#1E6A64', arm_l=ARM_HIP_L, arm_r=w_mirror(ARM_FIST), crown=False, backwool=False,
                         face=dict(m_w=0.26, m_h=0.22, teeth_n=6, tongue='in', m_tilt=0.03),
                         eyes=dict(lid=0.18, lid_tilt=0.34),
                         acc=[('ga_under_hat', dict(tilt=(-0.50, 0.0, 1.0), c_hi=0.12, c_lo=-0.50, front=0.20, seed=263)),
                              ('acc_curl_plume', dict(name='Fringe', r=0.086, seed=269, palette=['#F2C64A', '#FFDC78', '#E6B030'], plumes=[
                                  ((0.66, -0.06, 0.75), [(0.07, 0.05, -0.01), (0.10, 0.14, -0.03), (0.08, 0.24, -0.02), (0.02, 0.32, 0.02)], 1.2),
                                  ((0.64, 0.14, 0.76), [(0.06, 0.07, 0.01), (0.05, 0.16, 0.03)], 1.0),
                                  ((0.62, -0.26, 0.74), [(0.06, -0.05, -0.02), (0.05, -0.12, -0.06)], 0.95)])),
                              ('acc_aviator_cap', dict()), ('acc_aviator_goggles', dict()), ('acc_face_spots', dict()),
                              ('acc_ear_spots', dict()),
                              ('acc_brows', dict(color='#4A2E1C', gz=0.305, tilt=0.48, L=0.21, r=0.038, off=0.05)),
                              ('acc_cheek_marks', dict(color='#E8402F', n=2, gy=0.30, gz=-0.03, L=0.062, w=0.020)),
                              ('acc_long_scarf', dict(color='#D8232F', L=0.80, flow=(-1.0, 0.45, 0.20), r=0.085))])
CAST['Piston']['wool'] = ga_cow_wool

CAST['Vesper'] = ga_cast('Vesper', 235, iris='#E0A020', arm_l=ARM_TROPHY_L, arm_r=w_mirror(ARM_FIST),
                         face=dict(m_w=0.24, m_h=0.18, teeth_n=6, tongue='in', m_tilt=0.03),
                         eyes=dict(lid=0.30, lid_tilt=0.20, rim='#2A1410', glow=0.7),
                         crown_pal=['#C20E2C', '#D4243C', '#A80A24', '#E03C4E'],
                         keep=ga_closed_keep(0.42, 1.26),
                         acc=[('acc_curl_plume', dict(name='Wave', r=0.115, seed=291, palette=['#C20E2C', '#D4243C', '#A80A24', '#E03C4E'], plumes=[
                                  ((0.40, 0.14, 0.90), [(0.10, -0.04, 0.08), (0.12, -0.16, 0.06), (0.06, -0.28, -0.02), (-0.02, -0.36, -0.14)], 1.35),
                                  ((0.10, 0.40, 0.90), [(0.0, 0.12, 0.10), (-0.08, 0.24, 0.08), (-0.16, 0.30, -0.06)], 1.3),
                                  ((-0.30, 0.0, 0.95), [(-0.10, 0.0, 0.10), (-0.24, 0.0, 0.06), (-0.34, 0.0, -0.10)], 1.4),
                                  ((0.0, -0.45, 0.88), [(-0.02, -0.12, 0.06), (-0.10, -0.22, 0.0), (-0.14, -0.26, -0.16)], 1.25)])),
                              ('acc_curl_plume', dict(name='Cheek wool', r=0.085, seed=293, palette=['#6B4A3A', '#7C5A48', '#5C3E30'],
                                  plumes=ga_mirror_plumes([((0.22, 0.62, -0.32), [(0.03, 0.05, -0.08), (0.08, 0.04, -0.17)], 1.0)]))),
                              ('acc_locks', dict(color='#C20E2C', r=0.10, name='Hair', locks=[
                                  ((0.45, 0.10, 0.88), [(0.10, -0.06, 0.06), (0.14, -0.20, 0.00), (0.10, -0.34, -0.12)], 1.3),
                                  ((0.35, -0.20, 0.92), [(0.06, -0.10, 0.04), (0.04, -0.24, -0.08)], 1.0),
                                  ((0.05, 0.50, 0.80), [(-0.04, 0.14, -0.06), (-0.06, 0.22, -0.30), (-0.02, 0.24, -0.56), (0.04, 0.20, -0.80)], 1.2),
                                  ((-0.30, 0.40, 0.80), [(-0.12, 0.10, -0.08), (-0.20, 0.14, -0.36), (-0.20, 0.14, -0.66)], 1.2),
                                  ((-0.50, 0.0, 0.80), [(-0.16, 0.0, -0.06), (-0.26, 0.0, -0.34), (-0.28, 0.0, -0.66)], 1.3),
                                  ((-0.30, -0.40, 0.80), [(-0.12, -0.10, -0.08), (-0.20, -0.14, -0.36), (-0.20, -0.14, -0.66)], 1.2)])),
                              ('acc_plait', dict()),
                              ('acc_laurel_suit', dict()), ('ga_wool_cuffs', dict()),
                              ('acc_laurel_collar', dict()), ('acc_trophy', dict(hand='L')), ('acc_confetti', dict())])

CAST['Wooldart'] = ga_cast('Wooldart', 236, iris='#2A1810', arm_l=ARM_BACK_L, arm_r=ARM_POKE_R, crown=False, backwool=False, dark_wool=True,
                           skin=dict(DARK_SKIN),
                           face=dict(m_w=0.25, m_h=0.20, teeth_n=6, tongue='in', m_tilt=0.03),
                           eyes=dict(lid=0.24, lid_tilt=0.42, rim='#140C0E', glow=0.4),
                           acc=[('ga_under_hat', dict(tilt=(0.0, 0.0, 1.0), c_hi=0.10, c_lo=-0.50, front=0.22, seed=271)),
                                ('acc_curl_plume', dict(name='Fringe', r=0.078, seed=277, palette=['#F7BC1E', '#FFCC44', '#E8A810'], plumes=[
                                    ((0.74, 0.0, 0.62), [(0.07, 0.0, -0.03)], 1.0),
                                    ((0.66, 0.24, 0.66), [(0.06, 0.05, -0.01), (0.04, 0.12, -0.02)], 1.0),
                                    ((0.66, -0.24, 0.66), [(0.06, -0.05, -0.01), (0.04, -0.12, -0.02)], 1.0)])),
                                ('acc_race_helmet', dict(shell='#F6F3EE', stripe='#FFD23F', peak=False, R=0.53, center=(-0.04, 0.0, 0.05), rim_front=0.44,
                                                         rim_back=-0.06, rivets=12, stripe_w=0.14)),
                                ('acc_helmet_wings', dict()),
                                ('acc_brows', dict(color='#F4E2B0', gz=0.300, tilt=0.50, L=0.22, r=0.042, off=0.095))])

CAST['Manta'] = ga_cast('Manta', 237, iris='#2FD0E8', arm_l=ARM_WING_L, arm_r=w_mirror(ARM_WING_L), dark_wool=True,
                        skin=dict(muzzle='#F6F0F4', nose='#F06AA8', lip='#C8507A', earin='#F08A9E', hoof='#3A3238', blush='#FF4FA8', blush_k=0.0),
                        ear=dict(dir=(0.0, 1.0, -0.12), L=0.56),
                        face=dict(m_w=0.25, m_h=0.22, teeth_n=6, tongue='in', m_tilt=0.03),
                        eyes=dict(lid=0.22, lid_tilt=0.30, rim='#120A14', glow=0.9),
                        acc=[('ga_muzzle_ramp', dict()),
                             ('acc_nub_horns', dict(base_dir=(-0.04, 0.62, 0.74), L=0.42, R0=0.095, lean=(0.0, 0.85, 0.52), hook=0.22, color='#C9D2DC',
                                                    metal=0.9, rough=0.22, ridges=3)),
                             ('acc_brow_goggles', dict()), ('acc_cheek_marks', dict(color='#FF4FA8', n=2, L=0.066, w=0.022)),
                             ('acc_wing_harness', dict()), ('ga_leg_wool', dict()), ('acc_wingsuit', dict())])

CAST['Halo'] = ga_cast('Halo', 238, iris='#B8651E', arm_l=ARM_GRACE_L, arm_r=ARM_GRACE_R,
                       skin=dict(blush_k=0.0),
                       ear=dict(dir=(0.0, 1.0, -0.10), L=0.58, W=0.19),
                       face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.12, m_h=0.045, m_tc=0.05, m_dip=-0.028, m_depth=0.06, m_back=0.5, teeth_n=0, tongue=None),
                       eyes=dict(lid=0.30, lid_tilt=0.36, rim='#3A2010', glow=0.6, lash=False),
                       keep=ga_closed_keep(0.98, 1.40),
                       acc=[('acc_eye_visor', dict()), ('acc_cheek_marks', dict(color='#F2906A', n=3, gy=0.290, gz=-0.060)),
                            ('acc_curl_plume', dict(name='Topknot', r=0.12, seed=297, palette=ga_pal('#FFF4DE'), plumes=[
                                ((0.22, 0.0, 0.97), [(0.03, 0.0, 0.13), (0.0, 0.0, 0.25)], 1.45),
                                ((0.0, 0.26, 0.95), [(0.0, 0.07, 0.11), (-0.04, 0.10, 0.20)], 1.25),
                                ((0.0, -0.26, 0.95), [(0.0, -0.07, 0.11), (-0.04, -0.10, 0.20)], 1.25),
                                ((-0.24, 0.0, 0.95), [(-0.08, 0.0, 0.11), (-0.12, 0.0, 0.20)], 1.3)])),
                            ('acc_armor_suit', dict()), ('acc_halo_ring', dict())])

CAST['Rivet'] = ga_cast('Rivet', 239, arm_l=ARM_HIP_L, arm_r=ARM_WRENCH_R, dark_wool=True,
                        skin=dict(hoof='#3A2018', blush='#E86A50', blush_k=0.6),
                        face=dict(m_w=0.29, m_h=0.20, teeth_n=8, tooth_h=0.066, tongue='in'),
                        eyes=dict(closed=('L', 'R')),
                        crown_pal=['#2E2226', '#3A2A30', '#241A1E', '#40303A'],
                        keep=ga_closed_keep(0.50, 1.40),
                        acc=[('acc_ram_horns', dict(base_dir=(-0.10, 0.86, 0.30), r0=0.22, R0=0.115, turns=1.15, ridges=16, color='#F2DDB8', dark='#D8B88A',
                                                    metal=0.0, rough=0.5)),
                             ('ga_side_puffs', dict(n=16, at=((0.12, 0.62, -0.42), (0.12, -0.62, -0.42)), R=0.14, seed=299)),
                             ('acc_weld_mask', dict()), ('acc_freckles', dict(color='#B8552A', gz=-0.07)),
                             ('acc_shirt', dict(color='#2A3270')),
                             ('acc_shorts', dict(color='#2A3270', name='Trousers', z0=0.21, r0=0.135, r1=0.15, top=0.12)),
                             ('acc_leg_rolls', dict()), ('acc_tool_apron', dict()), ('acc_wrench', dict(hand='R'))])

CAST['Tachyon'] = ga_cast('Tachyon', 240, iris='#B8F03C', arm_l=ARM_GUARD_L, arm_r=w_mirror(ARM_BACK_L),
                          skin=dict(muzzle='#2A3A8A', nose='#E6E0FF', lip='#3A4AA8', earin='#C9A8F0', hoof='#8A8E9A', limb='#2438A8', blush_k=0.0),
                          ear=dict(dir=(0.0, 1.0, -0.06), L=0.68, W=0.17),
                          body=dict(arm_mode='skin', arm_skin_r=0.07, thigh_r=0.05),
                          face=dict(m_w=0.25, m_h=0.24, teeth_n=6, tongue='in'),
                          eyes=dict(rim='#0E1440', glow=1.6, lash=False),
                          acc=[('acc_nub_horns', dict(base_dir=(0.20, 0.32, 0.90), L=0.31, R0=0.072, lean=(0.26, 0.30, 0.92), hook=0.07, color='#4A4E5C',
                                                      metal=0.85, rough=0.28, tip='#B8F03C', tip_emit='#B8F03C', es=2.0, tip_from=0.58, ridges=0)),
                               ('acc_cheek_marks', dict(color='#B8F03C', n=2, emit=1.6)),
                               ('acc_robo_limbs', dict()), ('acc_circuits', dict()), ('acc_pixel_trail', dict()),
                               ('acc_glass_wool', dict())])
CAST['Tachyon']['wool'] = ['#1E8BFF', '#46A8FF', '#32A0FF', '#126FE0']
CAST['Tachyon']['head']['crown_pal'] = ['#1E8BFF', '#46A8FF', '#32A0FF', '#126FE0']

# A pilot's own material can name its game class outright with `ffh_class`. The class is a copy of
# the one its roughness would give, under the new name and with its own roughness: Tachyon's glass
# fleece is 'gloss fleece', a little glassier than gloss. The game's fleece dye and the phone
# copies (art/fleecefall/phone.mjs) go by the word fleece. A named class must differ from its base
# in some value: the web step (quantize.mjs) merges materials that are equal, whatever their names.
GLB_CLASS_ROUGH = {'gloss fleece': 0.12}

if not getattr(g_class_mat, 'ffh_named', False):
    _g_class_mat_plain = g_class_mat


def g_class_mat(src):
    cls = src.get('ffh_class') if src is not None else None
    base = _g_class_mat_plain(src)
    if not cls:
        return base
    key = 'FFH GLB ' + cls
    m = bpy.data.materials.get(key)
    if m is None:
        m = base.copy(); m.name = key
    pb = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    pb.inputs['Roughness'].default_value = GLB_CLASS_ROUGH[cls]
    return m


g_class_mat.ffh_named = True

# Stills-only set pieces stay out of the game model.
GAME_DROP.update({'Axle': (' Wheel',), 'Vinyl': (' Paint drops',), 'Vesper': (' Confetti',), 'Tachyon': (' Pixels',)})
# Garments whose stripes, checks and panels are faces in several materials: cut apart at the
# borders before the export slims them, so the lines stay crisp.
GLB_SPLIT.update({'Vinyl': (' Check tee',), 'Drift': (' Suit',), 'Vesper': (' Suit',), 'Manta': (' Wing membrane',)})
GLB_KEEP = tuple(sorted(set(GLB_KEEP + (' Smudges', ' Face spots', ' Ear spots', ' Paint splats', ' Holo wrap', ' Leg checks', ' Laurel print',
                                        ' Cheek marks', ' Mask scratches', ' Circuits', ' Apron stitch', ' Check tee sleeves'))))
