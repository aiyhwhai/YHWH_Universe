# ---- part 26: the gallery pilots, numbers 21 to 100 of Fred's hundred-character
# gallery. The starters' builder and rig in the gallery's own look: light faces,
# big dark glossy eyes with two catchlights, long pink-lined ears, open smiles and
# one outfit each. Wool, face and accent colours come from fleecefall/src/models.js
# (sheepLooks), so the 3D pilots match the game's data; the two golds run a
# little deeper so they keep their colour under the stage's bright key. Built ten
# at a time; the Blender name of each is in GAL, with the game id it exports as.
from mathutils import Quaternion

GAL = {}       # Blender name -> pilot id in the game
GAL_COL = {}   # Blender name -> (wool, face, accent)
GAL_BATCH = {}  # batch number -> Blender names, in gallery order


def ga_add(batch, rows):
    for N, pid, wool, face, acc in rows:
        GAL[N] = pid; GAL_COL[N] = (wool, face, acc)
        GAL_BATCH.setdefault(batch, [])
        if N not in GAL_BATCH[batch]:
            GAL_BATCH[batch].append(N)


ga_add(1, [('Rocket', 'rocket', '#FFF4DE', '#F7D9BC', '#E8333C'),
           ('Aureus', 'aureus', '#E8AE2A', '#F3D6B0', '#B8732E'),
           ('Candy', 'candy', '#FFF1DD', '#F7D9BC', '#FF5C9A'),
           ('Goldgod', 'goldgod', '#FFB41C', '#F6D2A8', '#FFB020'),
           ('Frost', 'frost', '#FFF4DE', '#F7D9BC', '#2F6BFF'),
           ('Bubble', 'bubble', '#FFF1DD', '#F7D9BC', '#9EE6B8'),
           ('Pepper', 'pepper', '#2B2230', '#3A2A33', '#E5202E'),
           ('Cotton', 'cotton', '#FFF4E6', '#F7D9BC', '#B6F03C'),
           ('Streak', 'streak', '#26246A', '#F3D2C4', '#FF4FB8'),
           ('Mochi', 'mochi', '#FFB8CF', '#F7D9BC', '#E0408C')])

TAU = 2*math.pi


def ga_pal(wo, dark=False):
    """Four wool tones around one colour: the curls' own light and shade."""
    if dark:
        return [wo, w_mix(wo, '#FFFFFF', 0.14), w_mix(wo, '#FFFFFF', 0.07), w_mix(wo, '#000000', 0.10)]
    return [wo, w_mix(wo, '#FFFFFF', 0.30), w_mix(wo, '#FFFFFF', 0.14), w_mix(wo, '#C9A88A', 0.10)]


def ga_cast(N, seed, iris='#3B2216', arm_l=None, arm_r=None, head=None, face=None, ear=None, skin=None, body=None,
            eyes=None, acc=(), crown_pal=None, dark_wool=False, coat=None, crown=True, backwool=True, keep=None):
    """A gallery pilot: the Wild Flock's builder with a light face, dark glossy eyes,
    long drooping ears and an open smile. `coat` hides the body wool under a garment
    (see c_coat_keep); `crown_pal` colours the wool on the head (hair)."""
    wo, fa, ac = GAL_COL[N]
    arm_l = arm_l or ARM_DOWN
    C = dict(seed=seed, pos=(0, 0, 0), yaw=0.0, gallery=True,
             wool=ga_pal(wo, dark_wool),
             skin=dict(base=fa, muzzle=w_mix(fa, '#FFFFFF', 0.30), nose=w_mix(fa, '#3A1A12', 0.78), lip=w_mix(fa, '#C2454F', 0.45),
                       earin='#F29AA6', hoof='#5A3423', limb=fa, blush='#F2707E', blush_k=0.85, rough=0.46, sheen=0.4, sss=0.15),
             body=dict(torso_n=110, puff_r=(0.12, 0.17), curl_n=170, curl_r=(0.055, 0.085),
                       arm_l=arm_l, arm_r=arm_r or w_mirror(arm_l)),
             head=dict(pos=(0.12, 0.0, 1.74), rot=(0.0, -0.04, 0.0), k=1.06,
                       head_r=(0.46, 0.43, 0.48), snout_dir=(1.0, 0.0, -0.30), snout_amt=0.26, snout_w=0.52, snout_p=2.3,
                       face=dict(m_dir=(1.0, 0.0, -0.62), m_w=0.23, m_h=0.20, m_tc=0.07, m_dip=0.04, m_depth=0.20,
                                 teeth_n=6, teeth_u=0.62, tooth_h=0.058, tongue='in', tongue_sz=(0.15, 0.11, 0.05),
                                 nose_dir=(1.0, 0.0, -0.08), nose_h=(0.032, 0.066, 0.040), nose_taper=0.5, nostril_k=0.6,
                                 philtrum=False, cheek_amp=0.035, blush_sig=0.10),
                       ear=dict(pos=(-0.02, 0.44, 0.0), dir=(0.02, 1.0, -0.26), inner=(1.0, 0.0, 0.45), L=0.60, W=0.18, T=0.045, cup=0.58),
                       crown_n=240, crown_zmin=0.10, crown_fx=0.24, crown_fz=0.60, crown_r=(0.085, 0.12),
                       forelock=[((0.55, 0.0, 0.83), 0.12)]),
             acc=[])
    if crown_pal: C['head']['crown_pal'] = crown_pal
    if head: C['head'].update(head)
    if face: C['head']['face'].update(face)
    if ear: C['head']['ear'].update(ear)
    if skin: C['skin'].update(skin)
    if body: C['body'].update(body)
    if coat: C['body']['coat'] = coat
    if keep: C['body']['keep'] = keep(dict(CAST_BODY, **C['body']))
    if not crown: C['head']['crown'] = False
    pre = []
    if eyes is not False:
        ev = dict(iris=iris)
        if eyes: ev.update(eyes)
        pre.append(('ga_eyes', ev))
    if backwool:
        pre.append(('ga_backwool', dict(zmin=-0.45, seed=seed + 7)))
    C['acc'] = pre + list(acc)
    return C


# ---- the face: eyes (open, closed or winking) and brows

def ga_eye_frame(ctx, s, gx, gz, R, out):
    loc, nrm, idx, dist = ctx['bvh'].ray_cast(Vector((3.0, s*gx, gz)), Vector((-1, 0, 0)), 6.0)
    nrm = nrm.normalized()
    return loc, nrm, loc + nrm*(R*out)


def ga_eyes(ctx, iris='#3B2216', gx=0.185, gz=0.15, R=0.135, out=0.22, look=(1.0, -0.05, 0.05), lid=0.0, lid_tilt=0.0,
            iris_ang=0.82, pupil_ang=0.50, rim='#2A1712', closed=(), lash=True, glow=0.35):
    """Gallery eyes: a big dark iris with a wide pupil, a large and a small catchlight
    and a dark lash line. Sides named in `closed` ('L', 'R') are happy closed arcs."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    mw = c_glossy(pfx + ' Sclera', '#FFF9F5', rough=0.12, coat=0.8)
    b = next(n for n in mw.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Subsurface Weight'].default_value = 0.15; b.inputs['Subsurface Radius'].default_value = (1.0, 0.3, 0.3)
    b.inputs['Subsurface Scale'].default_value = 0.02
    mp = c_glossy(pfx + ' Pupil', '#0B0809', rough=0.05, coat=1.0)
    mc = c_glossy(pfx + ' Catch', '#FFFFFF', rough=0.1, coat=0.0, emit='#FFFFFF', es=6.0)
    mi = c_glossy(pfx + ' Iris', iris, rough=0.08, coat=1.0, emit=iris, es=glow)
    ml = c_glossy(pfx + ' Limbal', c_darken(iris, 0.45), rough=0.1, coat=1.0)
    mr = f2_mat(pfx + ' Lash', rim, rough=0.4)
    lx, ly, lz = look
    for s in (1, -1):
        tag = 'L' if s > 0 else 'R'
        loc, nrm, C = ga_eye_frame(ctx, s, gx, gz, R, out)
        if tag in closed:
            ga_closed_eye(ctx, s, gx, gz, R, mr)
            continue
        eb = bmesh.new(); bmesh.ops.create_uvsphere(eb, u_segments=48, v_segments=28, radius=R, matrix=Matrix.Translation(C))
        f2_obj(pfx + ' Eye ' + tag, eb, [mw], H, coll)
        g = Vector((lx, s*ly, lz)).normalized()
        for nm, rad, angc, mat in (('Limbal', 1.006, iris_ang, ml), ('Iris', 1.010, iris_ang*0.88, mi), ('Pupil', 1.016, pupil_ang, mp)):
            cb = bmesh.new(); c_sphere_cap(cb, C, R*rad, g, angc, rings=8, seg=56)
            bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
            f2_obj(pfx + ' ' + nm + ' ' + tag, cb, [mat], H, coll)
        kb = bmesh.new()
        for off, rr in (((0.0, 0.30, 0.50), 0.16), ((0.0, -0.36, -0.30), 0.075)):
            cp = C + (g + Vector(off)).normalized()*R*1.03
            bmesh.ops.create_uvsphere(kb, u_segments=16, v_segments=10, radius=R*rr, matrix=Matrix.Translation(cp))
        f2_obj(pfx + ' Catch ' + tag, kb, [mc], H, coll)
        rb = bmesh.new()
        dep = R*max(0.12, out*0.92); rr_ = math.sqrt(max(0.0, R*R - dep*dep))
        add_torus(rb, c_frame_m4(C - nrm*dep, nrm), rr_*0.995, 0.013, 48, 12)
        if lash:
            # two little lashes flicking out at the outer corner
            Up = Vector((0, 0, 1)); Out = Vector((0, s, 0))
            for k, (a, Lk) in enumerate(((0.35, 0.07), (0.05, 0.06))):
                p0 = C - nrm*dep + (Out*math.cos(a) + Up*math.sin(a))*rr_*0.995
                d = (Out*0.75 + Up*(0.55 + 0.3*k) - nrm*0.1).normalized()
                pts = [p0 + d*(Lk*t/4.0) + Up*(0.012*(t/4.0)**2) for t in range(5)]
                f2_sweep(rb, pts, [0.014*(1 - 0.7*t/4.0) for t in range(5)], ring=8, closed=False, caps=True)
        if lid > 0.0:
            ml2 = ctx['M']['face']
            Lb = bmesh.new()
            gg = (Quaternion(nrm, s*lid_tilt) @ Vector((0, 0, 1))).normalized()
            ang = math.acos(max(-1.0, min(1.0, 1.0 - 2.0*lid)))
            c_sphere_cap(Lb, C, R*1.045, gg, ang, rings=10, seg=48)
            bmesh.ops.recalc_face_normals(Lb, faces=Lb.faces[:])
            for f in Lb.faces:
                if f.normal.dot(f.calc_center_median() - C) < 0:
                    f.normal_flip()
            f2_obj(pfx + ' Eyelid ' + tag, Lb, [ml2], H, coll)
        f2_obj(pfx + ' Lid ' + tag, rb, [mr], H, coll)


def ga_face_pt(ctx, y, z, off=0.0):
    """A point on the face seen from the front, pushed `off` out along the normal."""
    loc, nrm, idx, dist = ctx['bvh'].ray_cast(Vector((3.0, y, z)), Vector((-1, 0, 0)), 6.0)
    if loc is None:
        return Vector((0.45, y, z)), Vector((1, 0, 0))
    nrm = nrm.normalized()
    return loc + nrm*off, nrm


def ga_closed_eye(ctx, s, gx, gz, R, mat):
    """A happy closed eye: a thick arc bowed upwards with two lashes at the outer end."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    tag = 'L' if s > 0 else 'R'
    bm = bmesh.new()
    pts = []
    for k in range(13):
        t = -1.0 + 2.0*k/12
        y = s*gx + t*R*0.95
        z = gz - R*0.10 + R*0.50*(1.0 - t*t)
        pts.append(ga_face_pt(ctx, y, z, 0.012)[0])
    f2_sweep(bm, pts, [0.020*(0.65 + 0.35*math.sin(math.pi*k/12)) for k in range(13)], ring=10, closed=False, caps=True)
    end = pts[-1] if s > 0 else pts[0]
    p, nrm = ga_face_pt(ctx, end.y, end.z, 0.012)
    for k, (dy, dz) in enumerate(((0.06, 0.035), (0.055, -0.01))):
        q = ga_face_pt(ctx, end.y + s*dy, end.z + dz, 0.014)[0]
        seg = [end.lerp(q, t/4.0) for t in range(5)]
        f2_sweep(bm, seg, [0.013*(1 - 0.7*t/4.0) for t in range(5)], ring=8, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Closed eye ' + tag, bm, [mat], H, coll)


def acc_brows(ctx, color='#FFFFFF', gx=0.19, gz=0.33, L=0.20, tilt=0.30, r=0.034, wool=False, seed=3, puff=1.0, off=None):
    """Eyebrows over the gallery eyes. tilt > 0 slants them down to the middle (cross);
    wool=True makes bushy curls (Aureus) instead of a smooth tapered stroke."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    bm = bmesh.new(); specs = []
    rnd = random.Random(seed)
    for s in (1, -1):
        pts = []
        for k in range(9):
            t = -1.0 + 2.0*k/8
            y = s*(gx + t*L*0.5)
            z = gz + t*tilt*L*0.5 + 0.02*(1 - t*t)
            pts.append(ga_face_pt(ctx, y, z, r*0.55 if off is None else off)[0])
        if wool:
            for k, p in enumerate(pts):
                rr = r*puff*(1.25 - 0.45*abs(k - 4)/4.0)*rnd.uniform(0.85, 1.15)
                specs.append((p + Vector((0.0, 0.0, rnd.uniform(-0.01, 0.02))), rr, 2))
            # a few longer tufts flicking out over the temples
            for j in range(3):
                q = pts[-1 if s > 0 else 0] + Vector((-0.02*j, s*(0.04 + 0.035*j), 0.03 - 0.03*j))
                specs.append((q, r*puff*(0.95 - 0.18*j), 2))
        else:
            f2_sweep(bm, pts, [r*(0.55 + 0.45*math.sin(math.pi*(k/8.0)**0.8)) for k in range(9)], ring=12, closed=False, caps=True)
    if wool:
        bm.free()
        f2_obj(pfx + ' Brows', c_wool_bm(specs, [color, w_mix(color, '#E8DCCB', 0.4), color], seed, lump=0.18, freq=2.2), [ctx['M']['wool']], H, coll)
    else:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        f2_obj(pfx + ' Brows', bm, [f2_mat(pfx + ' Brow', color, rough=0.5, sheen=0.3)], H, coll)


# ---- shared pieces

def ga_mat(N, nm, hexc, **kw):
    return f2_mat('FFH C ' + N + ' ' + nm, hexc, **kw)


def ga_glass(name, tint='#EAF6FF', alpha=0.26, ior=1.08, film=0.0):
    """Clear glass for renders; the game export reads `ffh_glass` and gives it a
    see-through class material (FFH GLB glass) with this alpha."""
    m = c_glossy(name, tint, rough=0.02, coat=0.0)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Transmission Weight'].default_value = 1.0
    b.inputs['IOR'].default_value = ior
    if film > 0.0 and b.inputs.get('Thin Film Thickness') is not None:
        b.inputs['Thin Film Thickness'].default_value = film
        b.inputs['Thin Film IOR'].default_value = 1.33
    m['ffh_glass'] = alpha
    return m


def ga_tube(bm, pts, radii, ring=16, closed=False, caps=True, mat_of=None):
    """f2_sweep with a material index per segment: mat_of(i) for segment i."""
    faces = f2_sweep(bm, pts, radii, ring=ring, closed=closed, caps=caps)
    if mat_of is not None:
        segs = len(pts) if closed else len(pts) - 1
        for i in range(segs):
            mi = mat_of(i)
            for k in range(ring):
                faces[i*ring + k].material_index = mi
    return faces


def ga_outward(bm, C0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    if not len(bm.faces):
        return
    f = bm.faces[len(bm.faces)//2]; cc = f.calc_center_median()
    if f.normal.dot(Vector((cc.x - C0.x, cc.y - C0.y, 0.0))) < 0:
        for f in bm.faces:
            f.normal_flip()


def ga_hand(ctx, side):
    return ctx['body']['hands'][side]


def ga_head_pt(ctx, d, off=0.0):
    """A point on the head along a head-local direction, pushed `off` out."""
    P, Nn = w_surface(ctx, d)
    return P + Nn*off, Nn


def ga_body_shape(ctx, pad=0.12, flare=0.04, se=2.4, shoulder=0.80, hem_z=0.50, top_z=1.40):
    BP = ctx['BP']
    return c_coat_shape(BP, hem_z, top_z, pad, flare, se, shoulder)


def ga_shell(ctx, name, mats, hem_z, top_z, pad=0.11, flare=0.05, se=2.4, shoulder=0.80, rows=30, cols=96, thick=0.03,
             open_fn=None, ridge=None, mat_fn=None):
    """A garment around the torso from hem_z to top_z: closed, or open at the front where
    open_fn(z) gives the half-angle of the opening. ridge(z, ph) adds to the radius
    (quilting, ribs); mat_fn(i, j, z, ph) picks a material per face."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, hem_z, top_z, pad, flare, se, shoulder)
    rings = []; zs = []; phs = []
    for i in range(rows + 1):
        z = hem_z + (top_z - hem_z)*i/rows
        a = open_fn(z) if open_fn else 0.0
        row = []; prow = []
        n = cols if not open_fn else cols + 1
        for j in range(n):
            ph = (a + (TAU - 2*a)*j/cols) if open_fn else TAU*j/cols
            ex = ridge(z, ph) if ridge else 0.0
            row.append(spt(z, ph, ex, lift)); prow.append(ph)
        rings.append(row); zs.append(z); phs.append(prow)
    bm = bmesh.new(); c_grid(bm, rings, closed=not open_fn)
    if mat_fn is not None:
        bm.faces.ensure_lookup_table()
        m = cols if not open_fn else cols
        for i in range(rows):
            for j in range(m):
                f = bm.faces[i*m + j]
                f.material_index = mat_fn(i, j, 0.5*(zs[i] + zs[i + 1]), 0.5*(phs[i][j] + phs[i][(j + 1) % len(phs[i])]))
    ga_outward(bm, C0)
    o = f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    if thick:
        sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = thick; sm.offset = -1.0
    return o, radii, spt


def ga_resample(pts, step):
    """Points along a polyline at even arc-length spacing (about `step`), both ends kept."""
    L = [0.0]
    for i in range(1, len(pts)):
        L.append(L[-1] + (pts[i] - pts[i - 1]).length)
    n = max(1, int(round(L[-1]/step)))
    out = []; k = 0
    for j in range(n + 1):
        s = L[-1]*j/n
        while k < len(pts) - 2 and L[k + 1] < s:
            k += 1
        seg = max(1e-9, L[k + 1] - L[k])
        out.append(pts[k].lerp(pts[k + 1], min(1.0, max(0.0, (s - L[k])/seg))))
    return out


def ga_sleeves(ctx, name, mats, r=0.13, taper=0.12, cut=1, ring=24, ridge=None, mat_of=None, cuff=None, step=None):
    """Sleeves over both arm paths (up to `cut` points before the hand); cuff=(radius, mat index) adds a roll.
    step resamples each path evenly, so mat_of(i) can lay even stripes down the arm."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    bm = bmesh.new(); ends = {}
    for side in ('L', 'R'):
        path = ctx['body'].get('arm_paths', {}).get(side)
        if not path: continue
        p2 = path[:-cut] if cut else path
        if step:
            p2 = ga_resample(p2, step)
        n = len(p2)
        rr = [r*(1.0 - taper*k/max(1, n - 1))*(1.0 + (ridge(k/max(1, n - 1)) if ridge else 0.0)) for k in range(n)]
        ga_tube(bm, p2, rr, ring=ring, closed=False, caps=True, mat_of=mat_of)
        end = p2[-1]; dv = (p2[-1] - p2[-2]).normalized()
        ends[side] = (end, dv, rr[-1])
        if cuff:
            e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
            pts = [end - dv*0.02 + (e1*math.cos(TAU*k/24) + e2*math.sin(TAU*k/24))*rr[-1]*0.95 for k in range(24)]
            fs = f2_sweep(bm, pts, [cuff[0]]*24, ring=10, closed=True, caps=False)
            for f in fs: f.material_index = cuff[1]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' ' + name, bm, mats, root, coll)
    return ends


def ga_leg_tubes(ctx, name, mats, r0=0.11, r1=0.095, z0=0.16, z1=None, ring=24, mat_of=None, n=12, bulge=None):
    """Tubes round both legs (trousers, leg warmers, suit legs), from z0 up to z1 (the hip by default)."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    z1 = BP['hip_z'] + 0.04 if z1 is None else z1
    bm = bmesh.new()
    for s in (-1, 1):
        hip = Vector((0.0, s*BP['leg_y'], BP['hip_z'])) + lift
        foot = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, BP['hoof_h'] + 0.02)) + lift
        def at(z):
            t = (z - foot.z)/max(1e-4, hip.z - foot.z)
            return foot.lerp(hip, max(-0.3, min(1.3, t)))
        pts = [at(z0 + (z1 - z0)*k/n) for k in range(n + 1)]
        rr = [(r0 + (r1 - r0)*k/n)*(1.0 + (bulge(k/n) if bulge else 0.0)) for k in range(n + 1)]
        ga_tube(bm, pts, rr, ring=ring, closed=False, caps=True, mat_of=mat_of)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return f2_obj(pfx + ' ' + name, bm, mats, root, coll)


def ga_stripes(name, colors, n=8, horizontal=False, period=0.1, rough=0.5, coat=0.2, sheen=0.3):
    """A two-or-more-colour stripe material in object space: vertical stripes go round
    the body axis (n repeats), horizontal ones repeat every `period` up the z axis."""
    if horizontal:
        m = c_mat_spiral(name, colors, zscale=1.0/period, turns=0.0, rough=rough, coat=coat)
    else:
        m = c_mat_spiral(name, colors, zscale=0.0, turns=float(n), rough=rough, coat=coat)
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Sheen Weight'].default_value = sheen
    m.diffuse_color = globals()['col4'](colors[0])
    return m


def ga_hide(ctx, *names):
    """Remove parts of the base sheep that an outfit replaces (hands in gloves, and so on)."""
    for nm in names:
        f2_kill(ctx['pfx'] + ' ' + nm)


def ga_bow(bm, C, A, B, T, size, rise=0.35, tails=True):
    """A ribbon bow (two loops, a knot and two tails) at C: A along the loops, B up, T out."""
    L, h, t = size*1.15, size*0.62, size*0.34
    for sg in (1, -1):
        A1 = (A*sg*math.cos(rise) + B*math.sin(rise)).normalized()
        B1 = T.cross(A1).normalized()
        if B1.dot(B) < 0: B1 = -B1
        w_lobe(bm, C, A1, B1, T, L, h, t)
    r = bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=1.0)
    for v in r['verts']:
        q = v.co.copy()
        v.co = C + A*(q.x*size*0.22) + B*(q.y*size*0.27) + T*(q.z*size*0.24)
    if tails:
        for sg in (1, -1):
            pts = [C - B*(size*0.12) + T*(size*0.05), C + A*(sg*size*0.18) - B*(size*0.55) + T*(size*0.09),
                   C + A*(sg*size*0.34) - B*(size*0.95) + T*(size*0.06)]
            path = catmull_open(pts, 6)
            w_ribbon(bm, path, [size*(0.20 + 0.10*i/(len(path) - 1)) for i in range(len(path))], size*0.05, A)


def ga_star_prisms(bm, pts_nrms, size, rnd, depth=0.4):
    star = c_poly('star', r2=0.45, round=1)
    for p, nrm in pts_nrms:
        nrm = nrm.normalized(); t1 = nrm.orthogonal().normalized(); a = rnd.uniform(0, TAU)
        U = (t1*math.cos(a) + nrm.cross(t1)*math.sin(a)).normalized(); V = nrm.cross(U).normalized()
        sz = size*rnd.uniform(0.75, 1.25)
        c_prism(bm, [(u*sz, v*sz) for u, v in star], sz*depth, p + nrm*(sz*depth*0.5), U, V, nrm)


# The game export sees `ffh_glass` materials as see-through glass.
_g_class_mat_base = globals().get('_g_class_mat_base') or g_class_mat


def g_class_mat(src):
    if src is not None and src.get('ffh_glass'):
        key = 'FFH GLB glass'
        m = bpy.data.materials.get(key)
        if m is None:
            m = bpy.data.materials.new(key); m.use_nodes = True
            nt = m.node_tree; nt.nodes.clear(); Nn = nt.nodes.new; L = nt.links.new
            out = Nn('ShaderNodeOutputMaterial'); pb = Nn('ShaderNodeBsdfPrincipled'); L(pb.outputs[0], out.inputs[0])
            ca = Nn('ShaderNodeVertexColor'); ca.layer_name = 'Col'; L(ca.outputs['Color'], pb.inputs['Base Color'])
        pb = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        pb.inputs['Roughness'].default_value = 0.06
        pb.inputs['Alpha'].default_value = float(src['ffh_glass'])
        # one-sided: from outside the game draws the near shell and the far one, never four layers
        m.use_backface_culling = True
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
        try:
            m.blend_method = 'BLEND'
        except Exception:
            pass
        return m
    return _g_class_mat_base(src)


# ---- head wear and faces

def acc_bubble_helmet(ctx, R=0.74, center=(0.03, 0.0, 0.06), zb=-0.50, tint='#EEF8FF', metal='#D2D9E2', trim='#E8333C',
                      ring_r=0.055, rivets=18, ports=True):
    """RocketSheep: a clear glass bubble over the whole head, a silver neck ring with
    rivets and a red band, and silver ports where the ears come through the glass."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    Cc = Vector(center)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=48, radius=R, matrix=Matrix.Translation(Cc))
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector((0, 0, zb)), plane_no=Vector((0, 0, 1)), clear_inner=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' Bubble glass', bm, [ga_glass(pfx + ' Glass', tint, alpha=0.12)], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.012; sm.offset = 1.0
    rb = bmesh.new(); tb = bmesh.new()
    zr = math.sqrt(max(0.0, R*R - (zb - Cc.z)**2))
    M0 = Matrix.Translation(Vector((Cc.x, Cc.y, zb)))
    add_torus(rb, M0, zr + 0.01, ring_r, 72, 16)
    add_torus(rb, Matrix.Translation(Vector((Cc.x, Cc.y, zb - 0.11))), zr + 0.03, ring_r*0.9, 72, 14)
    c_lathe(tb, [(zb - 0.10, zr + 0.045), (zb - 0.02, zr + 0.045)], 72, Matrix.Translation(Vector((Cc.x, Cc.y, 0.0))))
    for k in range(rivets):
        a = TAU*k/rivets
        p = Vector((Cc.x + (zr + 0.06)*math.cos(a), Cc.y + (zr + 0.06)*math.sin(a), zb - 0.055))
        bmesh.ops.create_uvsphere(rb, u_segments=10, v_segments=6, radius=0.017, matrix=Matrix.Translation(p))
    if ports:
        E = C['head'].get('ear')
        for s in (-1, 1):
            d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
            loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
            ax = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
            # where the ear's axis leaves the glass
            p = loc
            for _ in range(60):
                if (p - Cc).length >= R: break
                p = p + ax*0.01
            add_torus(rb, c_frame_m4(p, ax, Vector((1, 0, 0))), 0.115, 0.032, 40, 12)
            add_torus(tb, c_frame_m4(p - ax*0.025, ax, Vector((1, 0, 0))), 0.112, 0.018, 40, 10)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:]); bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    ob = f2_obj(pfx + ' Helmet ring', rb, [c_glossy(pfx + ' Helmet metal', metal, rough=0.22, metal=0.9, coat=0.4)], H, coll); c_sharp(ob, 50)
    f2_obj(pfx + ' Helmet band', tb, [c_glossy(pfx + ' Helmet band', trim, rough=0.3, coat=0.6)], H, coll)


def acc_ram_horns(ctx, base_dir=(-0.05, 0.62, 0.78), out=(0.0, 0.24, 0.06), r0=0.27, decay=0.085, turns=1.30, drift=0.040,
                  R0=0.13, R1=0.032, ridges=19, color='#D9A441', dark='#7A4A22', metal=0.6, rough=0.28, axis=(0.80, 0.55, 0.0),
                  glow=None, glow_es=0.0, name='Horns'):
    """Big curled ram horns: each grows up and out of the crown, sweeps back, curls down
    behind the ear and forward round the cheek. Ridged, in two tones; with `glow` the
    grooves shine (Cinder Regent's lava rock). Each horn's path is kept in
    ctx['horn_paths'] for things that hang from it."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    bm = bmesh.new()
    X = Vector((1, 0, 0))
    for s in (1, -1):
        B, Nn = w_surface(ctx, (base_dir[0], s*base_dir[1], base_dir[2]))
        A = Vector((axis[0], s*axis[1], axis[2])).normalized()
        U = (Vector((0, 0, 1)) - A*A.z).normalized()
        V0 = Vector((0.0, -s, 0.0))
        V = (V0 - A*A.dot(V0) - U*U.dot(V0)).normalized()
        P0 = B + Vector((out[0], s*out[1], out[2]))
        Cs = P0 - U*r0
        phm = TAU*turns
        n = 90
        pts = [B - Nn*0.06, B + (P0 - B)*0.45 + Nn*0.02]
        for i in range(n + 1):
            ph = phm*i/n
            r = r0*math.exp(-decay*ph)
            pts.append(Cs + (U*math.cos(ph) - V*math.sin(ph))*r + A*(drift*ph))
        path = catmull_open(pts[:3], 4)[:-1] + pts[2:]
        m = len(path)
        Ltot = sum((path[i + 1] - path[i]).length for i in range(m - 1))
        rad = []; acc = 0.0; seg_t = []
        for i in range(m):
            if i: acc += (path[i] - path[i - 1]).length
            t = acc/Ltot
            seg_t.append(t)
            base = R0 + (R1 - R0)*t**0.9
            rid = 1.0 + 0.07*math.cos(TAU*ridges*t)
            tip = math.sqrt(max(0.0, 1.0 - max(0.0, (t - 0.985)/0.015)**2)) if t > 0.985 else 1.0
            rad.append(max(0.004, base*rid*tip))
        ga_tube(bm, path, rad, ring=20, closed=False, caps=True,
                mat_of=lambda i: 1 if math.cos(TAU*ridges*seg_t[min(i, m - 1)]) < -0.35 else 0)
        ctx.setdefault('horn_paths', {})[s] = (path, rad)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mh = c_glossy(pfx + ' Horn', color, rough=rough, metal=metal, coat=0.5)
    md = c_glossy(pfx + ' Horn ridge', dark, rough=rough + 0.1, metal=metal*0.5, coat=0.4, emit=glow, es=glow_es)
    f2_obj(pfx + ' ' + name, bm, [mh, md], H, coll)


def acc_beard(ctx, color='#FFFBF2', shade='#EADFCC', L=0.95, W=0.36, x0=0.40, z0=-0.20, mustache=True, seed=7, n=150):
    """A long wizard beard of soft curls from the jaw down the chest, narrowing to a
    wavy point, and a sweeping moustache under the nose."""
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
    # the jaw line: curls joining the beard to the cheeks
    for k in range(18):
        a = -1.25 + 2.5*k/17
        p, nrm = ga_head_pt(ctx, (0.55*math.cos(a), math.sin(a), -0.55), 0.03)
        specs.append((p, rnd.uniform(0.07, 0.095), 2))
    if mustache:
        for s in (1, -1):
            for k in range(7):
                t = k/6.0
                p, nrm = ga_face_pt(ctx, s*(0.05 + 0.28*t), -0.12 - 0.20*t*t, 0.03)
                specs.append((p + Vector((0.02*(1 - t), 0, 0)), 0.055 - 0.022*t, 2))
    pal = lambda k, c, r: w_mix(color, shade, r.random()*0.6)
    f2_obj(pfx + ' Beard', c_wool_bm(specs, pal, seed, lump=0.18, freq=2.4), [M['wool']], H, coll)


def acc_crown_rays(ctx, n=5, color='#FFC83A', core='#FFE98A', base=(0.0, 0.0, 0.62), L=0.42, W=0.075, spread=1.05, es=1.2):
    """A sunburst of rounded golden rays standing over the head (Aureus' crown of light)."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, base, 0.10)
    bm = bmesh.new()
    for k in range(n):
        u = -1.0 + 2.0*k/max(1, n - 1)
        a = u*spread*0.5
        D = Vector((0.0, math.sin(a), math.cos(a))).normalized()
        Lk = L*(1.0 - 0.38*abs(u)**1.4)
        pts = [P + D*(0.04 + Lk*t/10.0) for t in range(11)]
        rr = [W*(1.0 - (t/10.0))**0.85*(0.6 + 0.4*math.sin(math.pi*min(1.0, 0.25 + t/10.0))) + 0.012 for t in range(11)]
        f2_sweep(bm, pts, rr, ring=12, closed=False, caps=True)
    # a small diamond star at the top of the middle ray
    top = P + Vector((0, 0, L + 0.12))
    c_prism(bm, [(u*0.07, v*0.07) for u, v in c_poly('star', n=4, r2=0.38, round=1)], 0.03, top, Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0)), bevel=0.008)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Crown rays', bm, [c_glossy(pfx + ' Ray', color, rough=0.2, metal=0.5, coat=0.6, emit=core, es=es)], H, coll)


def acc_top_hat(ctx, d=(-0.05, -0.30, 1.0), tilt=0.30, h=0.30, r=0.17, brim=0.27, colors=('#FF6FA8', '#FFF3F7'), n=7,
                band='#E8333C', candy=('#FF4F8B', '#FFFFFF'), bow='#FFD23F', lift=0.10):
    """Candy: a little striped top hat tipped over one ear, with a red band, a wrapped
    sweet and a yellow bow."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, d, lift)
    up = (Vector(d).normalized()*0.4 + Vector((0, 0, 1))*0.6).normalized()
    M4 = c_frame_m4(P, up, Vector((1, 0, 0)))
    hb = bmesh.new()
    prof = [(0.0, 0.0), (0.0, r*0.98), (h*0.5, r*0.94), (h, r*1.04), (h + 0.012, r*0.98), (h + 0.02, r*0.8), (h + 0.022, 0.0)]
    c_lathe(hb, prof, 64, M4)
    bmesh.ops.recalc_face_normals(hb, faces=hb.faces[:])
    mh = ga_stripes(pfx + ' Hat stripes', list(colors), n=n, rough=0.35, coat=0.5)
    oh = f2_obj(pfx + ' Top hat', hb, [mh], H, coll)
    bb = bmesh.new()
    c_lathe(bb, [(-0.012, 0.0), (-0.012, brim - 0.02), (-0.004, brim), (0.008, brim - 0.006), (0.014, brim - 0.03), (0.012, 0.0)], 64, M4)
    c_lathe(bb, [(0.02, r*1.0), (0.085, r*0.97)], 64, M4)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' Hat brim', bb, [c_glossy(pfx + ' Hat brim', colors[0], rough=0.35, coat=0.5)], H, coll)
    kb = bmesh.new()
    add_torus(kb, M4 @ Matrix.Translation((0, 0, 0.05)), r*0.99, 0.035, 64, 10)
    bmesh.ops.recalc_face_normals(kb, faces=kb.faces[:])
    f2_obj(pfx + ' Hat band', kb, [c_glossy(pfx + ' Hat band', band, rough=0.4, coat=0.4)], H, coll)
    # the wrapped sweet and the bow on the band, facing forward and out
    side = Vector((0.55, -0.85, 0.0)).normalized()
    Pc = M4 @ Vector((0, 0, 0.05)) + (M4.to_3x3() @ Vector((side.x, side.y, 0))).normalized()*(r + 0.03)
    Ax = (M4.to_3x3() @ Vector((0, 0, 1))).normalized()
    Tx = (Pc - (M4 @ Vector((0, 0, 0.05)))).normalized()
    Sx = Ax.cross(Tx).normalized()
    cb = bmesh.new(); wb = bmesh.new()
    bmesh.ops.create_uvsphere(cb, u_segments=24, v_segments=14, radius=0.055, matrix=Matrix.Translation(Pc + Tx*0.03))
    for sg in (1, -1):
        c_lathe(wb, [(0.0, 0.02), (0.035, 0.012), (0.075, 0.045), (0.08, 0.0)], 18, c_frame_m4(Pc + Tx*0.03 + Sx*sg*0.04, Sx*sg))
    mcand = c_mat_spiral(pfx + ' Sweet', list(candy), zscale=0.0, turns=3.0, rough=0.2, coat=1.0)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:]); bmesh.ops.recalc_face_normals(wb, faces=wb.faces[:])
    f2_obj(pfx + ' Hat sweet', cb, [mcand], H, coll)
    f2_obj(pfx + ' Hat sweet wrap', wb, [c_glossy(pfx + ' Sweet wrap', candy[0], rough=0.25, coat=0.8)], H, coll)
    bwb = bmesh.new()
    ga_bow(bwb, Pc - Sx*0.12 + Tx*0.02, Sx, Ax, Tx, 0.09, tails=True)
    bmesh.ops.recalc_face_normals(bwb, faces=bwb.faces[:])
    f2_obj(pfx + ' Hat bow', bwb, [c_glossy(pfx + ' Hat bow', bow, rough=0.3, coat=0.6)], H, coll)


def acc_beanie(ctx, color='#2F5BD8', cuff=None, pom='#FF7A1A', tilt=(-0.18, 0.0, 1.0), c0=0.30, off=0.07, h=0.16, ribs=26, pom_r=0.15):
    """Frost: a ribbed knit beanie with a folded cuff and a big orange pompom."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    n = Vector(tilt).normalized()
    cuff = cuff or c_darken(color, 0.86)
    cs = [c0 + (0.985 - c0)*(1 - (1 - k/16.0)**1.5) for k in range(17)]
    rings = []
    for i, c in enumerate(cs):
        ring = c_ring_pts(bvh, n, c, off + h*(i/16.0)**2*0.6, nphi=96)
        ring = [p + (p - n*p.dot(n)).normalized()*0.012*math.cos(ribs*TAU*k/96) for k, p in enumerate(ring)]
        rings.append(ring)
    top = rings[-1]; cap_pt = sum(top, Vector())/len(top) + n*(0.02 + h*0.3)
    bm = bmesh.new(); c_grid(bm, rings, cap_pt)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mk = c_add_bump(f2_mat(pfx + ' Beanie', color, rough=0.75, sheen=0.8), scale=220.0, strength=0.25, dist=0.002)
    f2_obj(pfx + ' Beanie', bm, [mk], H, coll)
    # the folded cuff: a fat ribbed roll round the rim
    cb = bmesh.new()
    rim = c_ring_pts(bvh, n, c0 + 0.02, off + 0.035, nphi=96)
    rim = [p + (p - n*p.dot(n)).normalized()*0.014*math.cos(ribs*TAU*k/96) for k, p in enumerate(rim)]
    f2_sweep(cb, rim, [0.07]*len(rim), ring=14, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    f2_obj(pfx + ' Beanie cuff', cb, [c_add_bump(f2_mat(pfx + ' Beanie cuff', cuff, rough=0.78, sheen=0.8), scale=220.0, strength=0.25, dist=0.002)], H, coll)
    # pompom: a ball of yarn curls
    pc = cap_pt + n*(pom_r*0.75)
    rnd = random.Random(17)
    specs = [(pc, pom_r*0.82, 3)]
    for d in c_fib(46):
        specs.append((pc + d*pom_r*0.72, rnd.uniform(0.045, 0.065), 2))
    f2_obj(pfx + ' Pompom', c_wool_bm(specs, [pom, w_mix(pom, '#FFFFFF', 0.2), w_mix(pom, '#C0400A', 0.2)], 17, lump=0.2, freq=2.6), [ctx['M']['wool']], H, coll)


def acc_pixel_shades(ctx, p=0.050, gz=0.30, gap=0.075, depth=0.04, color='#0D0D12', glare='#FFFFFF', temple=True):
    """Golden GodSheep: blocky pixel sunglasses, the eight-bit kind, with two white
    glare pixels in each lens. Each pixel follows the face's curve."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    rows = [list(range(-8, 9)), [c for c in range(-7, 8) if c != 0], [c for c in range(-7, 8) if c != 0],
            [c for c in range(-6, 7) if c not in (-1, 0, 1)]]
    white = {(1, -6), (2, -5), (1, 2), (2, 3)}
    bk = bmesh.new(); wb = bmesh.new()
    for ri, cols in enumerate(rows):
        z = gz - ri*p
        for cidx in cols:
            y = cidx*p
            x = c_face_x(bvh, y*0.92, z) + gap
            ang = math.atan2(y, 0.45)*0.85
            Wn = Vector((math.cos(ang), math.sin(ang), 0.0))
            U, V = c_basis(Wn)
            tgt = wb if (ri, cidx) in white else bk
            c_prism(tgt, [(-p*0.5, -p*0.5), (p*0.5, -p*0.5), (p*0.5, p*0.5), (-p*0.5, p*0.5)], depth, Vector((x, y, z)), U, V, Wn)
    if temple:
        for s in (1, -1):
            y0 = s*8*p
            x0 = c_face_x(bvh, y0*0.92, gz) + gap
            pts = [Vector((x0 - 0.30*t/5.0, y0 + s*0.03*t/5.0, gz)) for t in range(6)]
            for q in pts:
                loc, nrm, idx, dist = bvh.ray_cast(Vector((q.x, s*3.0, q.z)), Vector((0, -s, 0)), 6.0)
                if loc is not None:
                    q.y = loc.y + s*0.035
            for i in range(len(pts) - 1):
                a, b = pts[i], pts[i + 1]
                Wn = Vector((0, s, 0)); U = (b - a).normalized(); V = Wn.cross(U).normalized()
                c_prism(bk, [(0.0, -p*0.35), ((b - a).length + 0.01, -p*0.35), ((b - a).length + 0.01, p*0.35), (0.0, p*0.35)], 0.025, a, U, V, Wn)
    for b_ in (bk, wb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o1 = f2_obj(pfx + ' Pixel shades', bk, [c_glossy(pfx + ' Pixel black', color, rough=0.12, coat=1.0)], H, coll); c_sharp(o1, 30)
    o2 = f2_obj(pfx + ' Pixel glare', wb, [c_glossy(pfx + ' Pixel white', glare, rough=0.2, coat=0.5, emit=glare, es=0.6)], H, coll); c_sharp(o2, 30)


def acc_visor(ctx, gz=0.17, h=0.17, a0=1.35, R=None, colors=('#FFE14D', '#FF9F1C', '#FF3F8E', '#B04BFF', '#3F7BFF', '#2EE6D6'),
              frame='#C9D2E0', gap=0.06, es=0.5):
    """Nova: a wraparound visor in a rainbow sweep with a chrome frame."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    cols, rows = 72, 8
    grid = []
    for i in range(rows + 1):
        v = i/rows
        z = gz - h*0.5 + h*v
        row = []
        for j in range(cols + 1):
            a = -a0 + 2*a0*j/cols
            d = Vector((math.cos(a), math.sin(a), 0.0))
            loc, nrm, idx, dist = bvh.ray_cast(Vector((0.0, 0.0, z)) + d*3.0, -d, 6.0)
            base = loc if loc is not None else Vector((0, 0, z)) + d*0.45
            bulge = 0.012*math.sin(math.pi*v)
            row.append(base + d*(gap + bulge) + Vector((0, 0, 0.0)))
        grid.append(row)
    bm = bmesh.new(); vv = w_grid(bm, grid)
    bm.faces.ensure_lookup_table()
    ncol = len(colors)
    for i in range(rows):
        for j in range(cols):
            t = (j + 0.5)/cols*0.85 + (i + 0.5)/rows*0.15
            bm.faces[i*cols + j].material_index = min(ncol - 1, int(t*ncol))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mats = [c_glossy(pfx + ' Visor %d' % k, c, rough=0.05, metal=0.3, coat=1.0, emit=c, es=es) for k, c in enumerate(colors)]
    o = f2_obj(pfx + ' Visor', bm, mats, H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.025; sm.offset = -1.0
    fb = bmesh.new()
    for row in (grid[0], grid[-1]):
        f2_sweep(fb, [p + (p - Vector((0, 0, p.z))).normalized()*0.002 for p in row], [0.016]*len(row), ring=10, closed=False, caps=True)
    for j in (0, cols):
        f2_sweep(fb, [grid[i][j] for i in range(rows + 1)], [0.02]*(rows + 1), ring=10, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    f2_obj(pfx + ' Visor frame', fb, [c_glossy(pfx + ' Visor frame', frame, rough=0.15, metal=1.0, coat=0.5)], H, coll)


def acc_locks(ctx, locks, color='#26246A', hi=None, r=0.075, wool=False, seed=11, name='Hair'):
    """Swept hair: each lock is (root direction on the head, list of offsets in head
    units along which it flows, thickness scale). Smooth glossy strands, or a chain of
    curls with wool=True (Golden GodSheep's flame of curls)."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    bm = bmesh.new(); specs = []
    rnd = random.Random(seed)
    for d, offs, k in locks:
        P, Nn = ga_head_pt(ctx, d, -0.02)
        pts = [P] + [P + Vector(o) for o in offs]
        path = catmull_open(pts, 8)
        n = len(path)
        if wool:
            for i in range(0, n, 2):
                t = i/(n - 1)
                specs.append((path[i], r*k*(1.0 - 0.75*t**1.2)*rnd.uniform(0.9, 1.1), 2))
        else:
            rr = [r*k*(0.75 + 0.25*math.sin(math.pi*min(1.0, 0.2 + i/(n - 1))))*(1.0 - (i/(n - 1))**1.4) + 0.006 for i in range(n)]
            f2_sweep(bm, path, rr, ring=14, closed=False, caps=True)
    if wool:
        bm.free()
        hi = hi or w_mix(color, '#FFFFFF', 0.35)
        f2_obj(pfx + ' ' + name, c_wool_bm(specs, [color, hi, w_mix(color, '#FFFFFF', 0.15), w_mix(color, '#B06A00', 0.15)], seed, lump=0.2, freq=2.2), [M['wool']], H, coll)
    else:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        mh = c_glossy(pfx + ' ' + name, color, rough=0.32, coat=0.6)
        c_add_bump(mh, scale=60.0, strength=0.15, dist=0.002)
        f2_obj(pfx + ' ' + name, bm, [mh], H, coll)


def acc_curl_plume(ctx, plumes, palette, r=0.10, seed=31, name='Curls', step=0.95, sat=5, sat_k=0.58, taper=0.70):
    """Hair made of wool curls: each plume is (root direction on the head, offsets in head
    units along which it rises, thickness). Curls sit along the path and shrink to the tip,
    with smaller curls round each one so the plume reads curly, never smooth like a horn."""
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    rnd = random.Random(seed)
    specs = []
    for d, offs, k in plumes:
        P, Nn = ga_head_pt(ctx, d, -0.03)
        pts = [P] + [P + Vector(o) for o in offs]
        path = catmull_open(pts, 10)
        L = [0.0]
        for i in range(1, len(path)):
            L.append(L[-1] + (path[i] - path[i - 1]).length)
        tot = max(1e-6, L[-1])
        sdist = 0.0; i = 1
        while sdist <= tot and i < len(path):
            while i < len(path) - 1 and L[i] < sdist:
                i += 1
            f = min(1.0, max(0.0, (sdist - L[i - 1])/max(1e-9, L[i] - L[i - 1])))
            p = path[i - 1].lerp(path[i], f)
            tan = (path[i] - path[i - 1]).normalized()
            t = sdist/tot
            rr = r*k*(1.0 - taper*t**1.1)
            specs.append((p, rr*rnd.uniform(0.92, 1.08), 2))
            perp = tan.orthogonal().normalized()
            for j in range(sat):
                q = Quaternion(tan, TAU*(j + rnd.uniform(-0.3, 0.3))/sat) @ perp
                q = (q + tan*rnd.uniform(-0.45, 0.45)).normalized()
                specs.append((p + q*rr*rnd.uniform(0.62, 0.82), rr*sat_k*rnd.uniform(0.8, 1.12), 2))
            sdist += max(0.02, rr*step*rnd.uniform(0.85, 1.15))
    f2_obj(pfx + ' ' + name, c_wool_bm(specs, palette, seed, lump=0.22, freq=2.2), [M['wool']], H, coll)


def acc_bob_hair(ctx, color='#A8EBC8', top=0.98, bang_z=0.27, jaw_z=-0.16, off=0.06, flare=0.07, cols=96, rows=20, front=0.95):
    """Cotton: a glossy bob with a straight fringe over the eyes, cut level at the jaw
    and flaring a little at the ends."""
    H, coll, pfx, bvh = ctx['H'], ctx['coll'], ctx['pfx'], ctx['bvh']
    grid = []
    for j in range(cols + 1):
        ph = -math.pi + TAU*j/cols
        fa = abs(ph)
        w = max(0.0, min(1.0, (fa - front*0.55)/(front*0.6)))
        zb = bang_z + (jaw_z - bang_z)*(w*w*(3 - 2*w))
        col = []
        for i in range(rows + 1):
            v = i/rows
            el = math.asin(top) + (math.asin(max(-0.95, min(0.95, zb/0.48))) - math.asin(top))*v
            d = Vector((math.cos(el)*math.cos(ph), math.cos(el)*math.sin(ph), math.sin(el)))
            loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
            base = loc if loc is not None else d*0.46
            col.append(base + d*(off + flare*v**3))
        grid.append(col)
    rows_g = [[grid[j][i] for j in range(cols + 1)] for i in range(rows + 1)]
    bm = bmesh.new(); w_grid(bm, rows_g)
    cap = bm.verts.new(Vector((0.0, 0.0, 0.0)) + Vector((0, 0, 1))*(rows_g[0][0].length + 0.01))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    f = bm.faces[len(bm.faces)//2]
    if f.normal.dot(f.calc_center_median()) < 0:
        for f in bm.faces: f.normal_flip()
    bm.verts.remove(cap)
    mh = c_glossy(pfx + ' Bob', color, rough=0.3, coat=0.7)
    c_add_bump(mh, scale=45.0, strength=0.12, dist=0.002)
    o = f2_obj(pfx + ' Bob hair', bm, [mh], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.05; sm.offset = -1.0
    # a tuft on the crown so the top is not a dome
    tb = bmesh.new()
    P, Nn = ga_head_pt(ctx, (-0.1, 0.0, 1.0), off + 0.02)
    for k, (dy, L) in enumerate(((0.0, 0.16), (0.06, 0.12), (-0.06, 0.12))):
        pts = [P + Vector((0.0, dy, 0.0)), P + Vector((-0.05, dy*1.6, L*0.7)), P + Vector((-0.14, dy*2.2, L))]
        path = catmull_open(pts, 6)
        f2_sweep(tb, path, [0.045*(1 - i/(len(path) - 1))**0.8 + 0.006 for i in range(len(path))], ring=12, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
    f2_obj(pfx + ' Bob tuft', tb, [mh], H, coll)


def acc_headset(ctx, cup='#F4F6F2', ring='#B6F03C', fin='#B6F03C', band='#E8ECEF', R=0.13, fins=True):
    """Cotton: white ear cups with lime rings over the ear roots, a band over the
    crown and a lime fin standing up from each cup."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    E = C['head']['ear']
    cb = bmesh.new(); rb = bmesh.new(); fb = bmesh.new(); bb = bmesh.new()
    cups = {}
    for s in (1, -1):
        d = Vector((E['pos'][0] - 0.05, s*E['pos'][1], E['pos'][2] + 0.12)).normalized()
        P, Nn = ga_head_pt(ctx, d, 0.04)
        Nn = (Nn + Vector((0, s*0.6, 0))).normalized()
        M4 = c_frame_m4(P, Nn, Vector((0, 0, 1)))
        c_lathe(cb, [(-0.02, 0.0), (-0.02, R), (0.03, R*1.02), (0.07, R*0.92), (0.09, R*0.6), (0.095, 0.0)], 48, M4)
        add_torus(rb, M4 @ Matrix.Translation((0, 0, 0.075)), R*0.72, 0.026, 48, 12)
        c_lathe(rb, [(0.07, 0.0), (0.07, R*0.5), (0.10, R*0.45), (0.105, 0.0)], 40, M4)
        cups[s] = (P, Nn, M4)
        if fins:
            base = P + Nn*0.06
            Dn = Vector((-0.35, s*0.25, 1.0)).normalized()
            Sd = Nn
            poly = [(0.0, -0.05), (0.06, -0.06), (0.30, -0.015), (0.34, 0.01), (0.30, 0.035), (0.0, 0.06)]
            poly = [(u, v) for u, v in poly]
            c_prism(fb, poly, 0.03, base, Dn, Dn.cross(Sd).normalized(), Sd, bevel=0.008)
    # the band over the crown from cup to cup
    pts = []
    for k in range(25):
        t = k/24
        a = -math.pi*0.5 + math.pi*t
        d = Vector((-0.10, math.sin(a), math.cos(a)*1.0)).normalized()
        P, Nn = ga_head_pt(ctx, d, 0.13)
        pts.append(P)
    f2_sweep(bb, pts, [0.03]*len(pts), ring=12, closed=False, caps=True)
    for b_ in (cb, rb, fb, bb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Headset cups', cb, [c_glossy(pfx + ' Headset', cup, rough=0.25, coat=0.6)], H, coll)
    f2_obj(pfx + ' Headset rings', rb, [c_glossy(pfx + ' Headset ring', ring, rough=0.3, coat=0.5, emit=ring, es=0.4)], H, coll)
    if fins:
        o = f2_obj(pfx + ' Headset fins', fb, [c_glossy(pfx + ' Headset fin', fin, rough=0.3, coat=0.5)], H, coll); c_sharp(o, 40)
    f2_obj(pfx + ' Headset band', bb, [c_glossy(pfx + ' Headset band', band, rough=0.3, coat=0.5)], H, coll)


def ga_helmet_shell(bm_shell, bm_stripe, Cc, R, front, cut_front, cut_z, stripe_w=0.16, seg=72, rings=40):
    """A rounded helmet shell (sphere cut open at the face and the neck) and a centre
    stripe running front to back over the top."""
    tmp = bmesh.new()
    bmesh.ops.create_uvsphere(tmp, u_segments=seg, v_segments=rings, radius=R, matrix=Matrix.Translation(Cc))
    nf = Vector(front).normalized()
    bmesh.ops.bisect_plane(tmp, geom=tmp.verts[:] + tmp.edges[:] + tmp.faces[:], plane_co=Cc + nf*(R*cut_front), plane_no=nf, clear_outer=True)
    bmesh.ops.bisect_plane(tmp, geom=tmp.verts[:] + tmp.edges[:] + tmp.faces[:], plane_co=Cc + Vector((0, 0, cut_z)), plane_no=Vector((0, 0, 1)), clear_inner=True)
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces[:])
    tmp.faces.ensure_lookup_table()
    for f in tmp.faces:
        c = f.calc_center_median()
        f.material_index = 1 if abs(c.y - Cc.y) < stripe_w*0.5 and c.z > Cc.z - R*0.2 else 0
    me = bpy.data.meshes.new('tmp_shell'); tmp.to_mesh(me); tmp.free()
    bm_shell.from_mesh(me); bpy.data.meshes.remove(me)


def acc_race_helmet(ctx, shell='#FFF1DE', stripe='#E0408C', strap='#7A4A2A', rivet='#C9C2B8', R=0.52, center=(-0.04, 0.0, 0.04),
                    rim_front=0.36, rim_back=-0.04, peak=True, rivets=14, stripe_w=0.20):
    """Mochi: an open-face racing helmet worn like a cap: the rim runs above the brows at
    the front and low at the back, a pink stripe goes front to back, rivets round the rim,
    a short peak and chin straps."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    Cc = Vector(center)
    slope = (rim_front - rim_back)/(2.0*R)
    n = Vector((-slope, 0.0, 1.0)).normalized()
    P0 = Vector((Cc.x, 0.0, rim_back + slope*R))
    tmp = bmesh.new()
    bmesh.ops.create_uvsphere(tmp, u_segments=72, v_segments=40, radius=R, matrix=Matrix.Translation(Cc))
    bmesh.ops.bisect_plane(tmp, geom=tmp.verts[:] + tmp.edges[:] + tmp.faces[:], plane_co=P0, plane_no=n, clear_inner=True)
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces[:])
    for f in tmp.faces:
        c = f.calc_center_median()
        f.material_index = 1 if abs(c.y - Cc.y) < stripe_w*0.5 else 0
    ms = c_glossy(pfx + ' Helmet shell', shell, rough=0.18, coat=0.8)
    mst = c_glossy(pfx + ' Helmet stripe', stripe, rough=0.2, coat=0.8)
    o = f2_obj(pfx + ' Race helmet', tmp, [ms, mst], H, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.04; sm.offset = 1.0
    # the rim is the circle where the plane cuts the sphere
    dist = (P0 - Cc).dot(n)
    Cr = Cc + n*dist
    rr = math.sqrt(max(1e-6, R*R - dist*dist))
    e1 = (Vector((1, 0, 0)) - n*n.x).normalized(); e2 = n.cross(e1).normalized()

    def rim_pt(th, extra=0.0):
        return Cr + (e1*math.cos(th) + e2*math.sin(th))*(rr + extra)
    rb = bmesh.new()
    add_torus(rb, c_frame_m4(Cr + n*0.004, n), rr + 0.022, 0.03, 72, 10)
    for k in range(rivets):
        th = TAU*(k + 0.5)/rivets
        if math.cos(th) > 0.80: continue
        q = rim_pt(th) + n*0.07
        q = Cc + (q - Cc).normalized()*(R + 0.038)
        bmesh.ops.create_uvsphere(rb, u_segments=10, v_segments=6, radius=0.024, matrix=Matrix.Translation(q))
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    f2_obj(pfx + ' Helmet rim', rb, [c_glossy(pfx + ' Helmet rivet', rivet, rough=0.25, metal=0.8, coat=0.3)], H, coll)
    if peak:
        pb = bmesh.new(); rows = []
        for i in range(5):
            v = i/4.0
            row = []
            for j in range(17):
                th = (-1 + 2*j/16)*0.80
                base = rim_pt(th, 0.02)
                outw = (base - Cr); outw.z = 0.0; outw.normalize()
                row.append(base + outw*(0.19*v) + Vector((0, 0, -0.035*v - 0.03*v*v)))
            rows.append(row)
        w_grid(pb, rows)
        bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
        op = f2_obj(pfx + ' Helmet peak', pb, [ms], H, coll)
        sp = op.modifiers.new('solid', 'SOLIDIFY'); sp.thickness = 0.026
    sb = bmesh.new()
    for sgn in (1, -1):
        top = rim_pt(sgn*math.pi*0.5, 0.01)
        pts = [top, top + Vector((0.05, -sgn*0.02, -0.20)), Vector((0.28, sgn*0.20, -0.44)), Vector((0.34, 0.0, -0.50))]
        path = catmull_open(pts, 6)
        w_ribbon(sb, path, [0.05]*len(path), 0.015, Vector((0.3, 0, 1.0)))
    bmesh.ops.create_cube(sb, size=1.0, matrix=Matrix.Translation(Vector((0.34, 0.0, -0.50))) @ Matrix.Diagonal((0.03, 0.07, 0.05, 1.0)))
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Chin strap', sb, [f2_mat(pfx + ' Chin strap', strap, rough=0.6)], H, coll)


def acc_bubblegum(ctx, color='#FF6FB8', R=0.12, at=(0.0, -0.06, -0.20)):
    """Mochi: a big pink bubblegum bubble blown from the mouth."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_face_pt(ctx, at[1], at[2], 0.0)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=R, matrix=Matrix.Translation(P + Nn*(R*0.9)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m = c_glossy(pfx + ' Gum', color, rough=0.12, coat=1.0)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Subsurface Weight'].default_value = 0.4; b.inputs['Subsurface Radius'].default_value = (1.0, 0.4, 0.6)
    b.inputs['Subsurface Scale'].default_value = 0.05
    f2_obj(pfx + ' Bubblegum', bm, [m], H, coll)


def acc_flower(ctx, d=(-0.05, 0.62, 0.72), color='#FFB3CF', center='#FF5C9A', size=0.11, lift=0.10, petals=5):
    """A cherry blossom tucked into the wool."""
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    P, Nn = ga_head_pt(ctx, d, lift)
    U, V = c_basis(Nn)
    bm = bmesh.new(); cb = bmesh.new()
    for k in range(petals):
        a = TAU*k/petals
        A = U*math.cos(a) + V*math.sin(a)
        B = Nn.cross(A).normalized()
        pts = []
        for j in range(25):
            t = TAU*j/24
            r = size*(0.55 + 0.45*abs(math.sin(t*0.5)))
            u = 0.5*(1 - math.cos(t))
            w = 0.42*math.sin(t)*(1 - 0.35*u)
            notch = 0.18*size*max(0.0, 1 - abs(w)/0.06)*(u > 0.92)
            pts.append((u*size - notch, w*size))
        c_prism(bm, pts, 0.018, P + A*0.015 + Nn*0.01, A, B, Nn, bevel=0.005)
    bmesh.ops.create_uvsphere(cb, u_segments=16, v_segments=10, radius=size*0.22, matrix=Matrix.Translation(P + Nn*0.03))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    f2_obj(pfx + ' Flower', bm, [c_glossy(pfx + ' Petal', color, rough=0.35, coat=0.3)], H, coll)
    f2_obj(pfx + ' Flower heart', cb, [c_glossy(pfx + ' Flower heart', center, rough=0.4, coat=0.3)], H, coll)


def acc_earring(ctx, side='R', color='#F2B53C', size=0.05):
    """Pepper: a small gold tag hanging from one ear."""
    H, coll, pfx, C = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C']
    E = C['head']['ear']; s = 1 if side == 'L' else -1
    d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
    loc, nrm, idx, dist = ctx['bvh'].ray_cast(d*3.0, -d, 6.0)
    ax = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2])).normalized()
    p = loc + ax*(E['L']*0.42) + Vector((0, 0, -0.06))
    bm = bmesh.new()
    add_torus(bm, c_frame_m4(p, Vector((1, 0, 0))), 0.022, 0.006, 24, 8)
    c_prism(bm, c_poly('rrect', w=size*0.5, h=size*0.62, r=0.01), 0.012, p + Vector((0, 0, -0.05)), Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0)), bevel=0.003)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' Earring', bm, [c_gold()], H, coll); c_sharp(o, 40)


def ga_backwool(ctx, **kw):
    """acc_backwool in the head wool's own colour (hair that differs from the body)."""
    C = ctx['C']; pal = C['head'].get('crown_pal')
    old = C['wool']
    if pal: C['wool'] = pal
    try:
        acc_backwool(ctx, **kw)
    finally:
        C['wool'] = old


def ga_side_puffs(ctx, pal=None, n=26, at=((-0.10, 0.50, -0.02), (-0.10, -0.50, -0.02)), R=0.20, seed=29):
    """Big wool puffs round the head below a helmet (Mochi's bunches), one per direction."""
    H, coll, pfx, C, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['C'], ctx['M']
    rnd = random.Random(seed); specs = []
    for d in at:
        P, Nn = ga_head_pt(ctx, d, 0.05)
        c = P + Nn*(R*0.55)
        specs.append((c, R*0.75, 3))
        for d in c_fib(n):
            specs.append((c + d*R*0.62, rnd.uniform(0.06, 0.09), 2))
    f2_obj(pfx + ' Side puffs', c_wool_bm(specs, pal or C['wool'], seed, lump=0.16, freq=2.0), [M['wool']], H, coll)


# ---- straps, garments and props

def ga_strap(bm, pts, nrms, width, thick):
    """A flat strap lying on a surface: pts along it, nrms the surface normals there."""
    n = len(pts); rows = []
    for i in range(n):
        Tg = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        Nr = (nrms[i] - Tg*nrms[i].dot(Tg)).normalized()
        S = Tg.cross(Nr).normalized()
        p = pts[i]
        rows.append([bm.verts.new(p + S*width*0.5 + Nr*thick), bm.verts.new(p - S*width*0.5 + Nr*thick),
                     bm.verts.new(p - S*width*0.5), bm.verts.new(p + S*width*0.5)])
    for i in range(n - 1):
        a, b = rows[i], rows[i + 1]
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(list(reversed(rows[0]))); bm.faces.new(rows[-1])


def ga_surface_path(ctx, zph, pad=0.17, n=8, hem_z=0.50, top_z=1.40, se=2.4, shoulder=0.80):
    """Points and outward normals on the body's garment surface through (z, angle) keys."""
    BP = ctx['BP']; lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, hem_z, top_z, pad, 0.0, se, shoulder)
    keys = [Vector((z, ph, 0.0)) for z, ph in zph]
    dense = catmull_open(keys, n)
    pts, nrms = [], []
    for q in dense:
        z, ph = q.x, q.y
        p = spt(min(top_z, max(hem_z, z)), ph, 0.0, lift)
        if z > top_z:
            p = p + Vector((0, 0, z - top_z))
        pts.append(p)
        e = 0.01
        pa = spt(min(top_z, max(hem_z, z)), ph + e, 0.0, lift); pb = spt(min(top_z, max(hem_z, z + e)), ph, 0.0, lift)
        nr = (pa - p).cross(pb - p)
        if nr.dot(Vector((p.x - C0.x, p.y - C0.y, 0.0))) < 0: nr = -nr
        if nr.length < 1e-9: nr = Vector((p.x - C0.x, p.y - C0.y, 0.2))
        nrms.append(nr.normalized())
    return pts, nrms


def acc_harness(ctx, strap='#B9C2CC', buckle='#D2D9E2', glass='#5CE1E6', rim='#E8333C', pad=0.17, w=0.075, belt_z=0.86, porthole=True):
    """RocketSheep: pilot's straps over both shoulders to the rocket pack on the back,
    a waist strap, and a round porthole buckle on the chest like the rocket's window."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    bm = bmesh.new(); hb = bmesh.new(); gb = bmesh.new()
    zc = 1.04
    for s in (1, -1):
        keys = [(zc, s*0.16), (1.22, s*0.38), (1.39, s*0.72), (1.38, s*1.6), (1.24, s*2.55), (belt_z + 0.04, s*2.85)]
        pts, nrms = ga_surface_path(ctx, keys, pad=pad)
        ga_strap(bm, pts, nrms, w, 0.022)
    ring = [(belt_z, -math.pi + TAU*k/48) for k in range(49)]
    pts, nrms = ga_surface_path(ctx, ring, pad=pad, n=2)
    ga_strap(bm, pts, nrms, w*1.1, 0.022)
    if porthole:
        pts, nrms = ga_surface_path(ctx, [(zc, -0.01), (zc, 0.0), (zc, 0.01)], pad=pad + 0.02, n=2)
        P = pts[len(pts)//2]; Nn = nrms[len(nrms)//2]
        M4 = c_frame_m4(P, Nn, Vector((0, 0, 1)))
        add_torus(hb, M4, 0.105, 0.032, 48, 12)
        for k in range(8):
            a = TAU*(k + 0.5)/8
            bmesh.ops.create_uvsphere(hb, u_segments=10, v_segments=6, radius=0.014, matrix=M4 @ Matrix.Translation((0.105*math.cos(a), 0.105*math.sin(a), 0.03)))
        c_lathe(gb, [(-0.01, 0.0), (-0.01, 0.085), (0.02, 0.07), (0.028, 0.0)], 40, M4)
        add_torus(bm, M4 @ Matrix.Translation((0, 0, -0.012)), 0.145, 0.018, 48, 8)
    for b_ in (bm, hb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Harness', bm, [f2_mat(pfx + ' Harness', strap, rough=0.45, sheen=0.3)], root, coll)
    if porthole:
        ob = f2_obj(pfx + ' Porthole', hb, [c_glossy(pfx + ' Porthole', buckle, rough=0.2, metal=0.9, coat=0.4)], root, coll); c_sharp(ob, 50)
        f2_obj(pfx + ' Porthole glass', gb, [c_glossy(pfx + ' Porthole glass', glass, rough=0.04, coat=1.0, emit=glass, es=0.6)], root, coll)
    else:
        hb.free(); gb.free()


def acc_toy_rocket(ctx, hand='R', L=0.50, R=0.085, body='#F6F3EE', red='#E8333C', glass='#5CE1E6', tilt=0.35):
    """RocketSheep: a little red and white rocket held up high, with a porthole and a flame."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    up = (Vector((0, 0, 1)) + hd*tilt).normalized()
    side = hd.cross(up).normalized() if abs(hd.dot(up)) < 0.95 else Vector((0, 1, 0))
    base = hc + up*0.02 + hd*0.04 - up*L*0.30
    M4 = c_frame_m4(base, up, Vector((1, 0, 0)))
    bb = bmesh.new(); nb = bmesh.new(); fb = bmesh.new(); gb = bmesh.new(); kb = bmesh.new(); fl = [bmesh.new(), bmesh.new()]
    prof = [(0.0, 0.0), (0.0, R*0.70), (L*0.06, R*0.92), (L*0.20, R), (L*0.55, R*0.98), (L*0.66, R*0.90)]
    c_lathe(bb, prof + [(L*0.66, 0.0)], 40, M4)
    nose = [(L*0.64, 0.0), (L*0.64, R*0.92)] + [(L*0.66 + L*0.34*math.sin(math.pi/2*k/8.0), R*0.92*math.cos(math.pi/2*k/8.0)**0.9) for k in range(1, 9)]
    nose[-1] = (L, 0.0)
    c_lathe(nb, nose, 40, M4)
    c_lathe(nb, [(-0.05, 0.0), (-0.05, R*0.55), (0.0, R*0.72), (0.012, 0.0)], 32, M4)
    for k in range(3):
        a = TAU*k/3 + 0.3
        D = (M4.to_3x3() @ Vector((math.cos(a), math.sin(a), 0.0))).normalized()
        poly = [(0.0, 0.0), (0.0, L*0.30), (R*0.6, L*0.26), (R*1.25, L*0.02), (R*1.30, -L*0.06), (R*1.05, -L*0.08), (R*0.3, -0.02)]
        c_prism(fb, poly, 0.022, base + D*(R*0.85) + up*0.02, D, up, D.cross(up).normalized(), bevel=0.006)
    wpos = base + up*(L*0.42) + (M4.to_3x3() @ Vector((1, 0, 0))).normalized()*(R*0.98)
    wn = (M4.to_3x3() @ Vector((1, 0, 0))).normalized()
    c_lathe(gb, [(-0.006, 0.0), (-0.006, R*0.42), (0.008, R*0.36), (0.012, 0.0)], 32, c_frame_m4(wpos, wn))
    add_torus(kb, c_frame_m4(wpos, wn), R*0.45, 0.012, 32, 8)
    for k, (c, Lf, Rf) in enumerate((('#FF7A1C', 0.28, 0.07), ('#FFE45A', 0.16, 0.045))):
        w_flame(fl[k], base - up*0.04, -up, side, Lf, Rf, wav=0.12)
    for b_ in (bb, nb, fb, gb, kb) + tuple(fl):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Toy rocket', bb, [c_glossy(pfx + ' Toy rocket', body, rough=0.2, coat=0.8)], root, coll)
    o = f2_obj(pfx + ' Toy rocket red', nb, [c_glossy(pfx + ' Toy rocket red', red, rough=0.22, coat=0.8)], root, coll)
    o2 = f2_obj(pfx + ' Toy rocket fins', fb, [c_glossy(pfx + ' Toy rocket red', red, rough=0.22, coat=0.8)], root, coll); c_sharp(o2, 40)
    f2_obj(pfx + ' Toy rocket window', gb, [c_glossy(pfx + ' Porthole glass', glass, rough=0.04, coat=1.0, emit=glass, es=0.6)], root, coll)
    f2_obj(pfx + ' Toy rocket rim', kb, [c_glossy(pfx + ' Porthole', '#D2D9E2', rough=0.2, metal=0.9, coat=0.4)], root, coll)
    for k, c in enumerate(('#FF7A1C', '#FFE45A')):
        f2_obj(pfx + ' Toy flame %d' % k, fl[k], [c_glossy(pfx + ' Toy flame %d' % k, c, rough=0.35, emit=c, es=2.6)], root, coll)


def acc_robe_cape(ctx, outer='#1E2A78', lining='#9E1F3D', trim='#F2C14E', top_z=1.42, bot_z=0.30, amax0=1.30, amax1=1.55, pad=0.20,
                  flare=0.26, folds=7, fold_a=0.045, stars=26, collar=0.26, gem='#D0103A', seed=13):
    """Aureus: a royal cape, navy outside and crimson inside, with gold trim, gold stars,
    a tall collar and a gold brooch with a red stone at the throat."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r'])
    rows, cols = 30, 48
    grid = []
    for i in range(rows + 1):
        v = i/rows
        z = top_z + (bot_z - top_z)*v
        tz = (z - C0.z)/Rr.z
        sh = math.sqrt(max(0.40, 1 - min(1.0, tz*tz)))
        rx = (Rr.x*0.9 + pad)*sh + flare*v; ry = (Rr.y*0.9 + pad)*sh + flare*v
        am = amax0 + (amax1 - amax0)*v
        row = []
        for j in range(cols + 1):
            u = -1 + 2*j/cols
            a = math.pi + u*am
            rr = 1.0 + fold_a*math.sin(folds*math.pi*u)*v/0.9
            row.append(Vector((C0.x + rx*rr*math.cos(a), C0.y + ry*rr*math.sin(a), z + lift)))
        grid.append(row)
    bm = bmesh.new(); w_grid(bm, grid)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    f = bm.faces[len(bm.faces)//2]; cc = f.calc_center_median()
    if f.normal.dot(Vector((cc.x - C0.x, cc.y - C0.y, 0.0))) < 0:
        for f in bm.faces: f.normal_flip()
    mo = f2_mat(pfx + ' Cape', outer, rough=0.5, sheen=0.7)
    ml = f2_mat(pfx + ' Cape lining', lining, rough=0.45, sheen=0.8)
    mg = c_glossy(pfx + ' Cape gold', trim, rough=0.22, metal=0.85, coat=0.4)
    o = f2_obj(pfx + ' Cape', bm, [mo, ml, mg], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.03; sm.offset = 1.0
    sm.material_offset = 1; sm.material_offset_rim = 2
    tb = bmesh.new()
    for edge in ([grid[i][0] for i in range(rows + 1)], [grid[i][cols] for i in range(rows + 1)], grid[rows]):
        f2_sweep(tb, edge, [0.026]*len(edge), ring=10, closed=False, caps=True)
    # the standing collar behind the neck
    crow = []
    for i in range(7):
        v = i/6
        row = []
        for j in range(25):
            u = -1 + 2*j/24
            a = math.pi + u*1.45
            r0 = 0.40 + 0.20*v
            row.append(Vector((C0.x - 0.02 + r0*math.cos(a), C0.y + (r0 + 0.04)*math.sin(a), top_z + lift - 0.04 + collar*v)))
        crow.append(row)
    cb = bmesh.new(); w_grid(cb, crow)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    oc = f2_obj(pfx + ' Cape collar', cb, [mo, ml, mg], root, coll)
    sc_ = oc.modifiers.new('solid', 'SOLIDIFY'); sc_.thickness = 0.03; sc_.material_offset = 1; sc_.material_offset_rim = 2
    f2_sweep(tb, crow[-1], [0.024]*len(crow[-1]), ring=10, closed=False, caps=True)
    # gold stars on the outside
    rnd = random.Random(seed)
    sp = []
    for k in range(stars):
        i = rnd.randint(4, rows - 2); j = rnd.randint(3, cols - 3)
        p = grid[i][j]; q1 = grid[i][j + 1]; q2 = grid[i + 1][j]
        nr = (q1 - p).cross(q2 - p)
        if nr.dot(Vector((p.x - C0.x, p.y - C0.y, 0.0))) < 0: nr = -nr
        sp.append((p + nr.normalized()*0.032, nr))
    ga_star_prisms(tb, sp, 0.045, rnd, depth=0.25)
    # the brooch
    pb = bmesh.new()
    P = Vector((C0.x + 0.47, 0.0, top_z + lift - 0.06))
    Nn = Vector((1.0, 0.0, 0.15)).normalized()
    c_lathe(tb, [(-0.01, 0.0), (-0.01, 0.085), (0.02, 0.08), (0.03, 0.06), (0.03, 0.0)], 40, c_frame_m4(P, Nn))
    bmesh.ops.create_uvsphere(pb, u_segments=24, v_segments=14, radius=0.05, matrix=Matrix.Translation(P + Nn*0.04))
    for b_ in (tb, pb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Cape trim', tb, [mg], root, coll)
    f2_obj(pfx + ' Brooch gem', pb, [c_glossy(pfx + ' Gem', gem, rough=0.05, coat=1.0, emit=gem, es=0.4)], root, coll)


def acc_sun_orb(ctx, R=0.17, fwd=0.12, core='#FFE27A', fire='#FF9A1F', rays=12, es=4.0):
    """Aureus: a small sun held in both hands, glowing gold with a ring of rounded rays."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hl = ga_hand(ctx, 'L')[0]; hr = ga_hand(ctx, 'R')[0]
    P = (hl + hr)*0.5 + Vector((fwd, 0.0, 0.03))
    cb = bmesh.new(); rb = bmesh.new()
    bmesh.ops.create_uvsphere(cb, u_segments=40, v_segments=24, radius=R, matrix=Matrix.Translation(P))
    for k in range(rays):
        a = TAU*k/rays
        D = Vector((0.15, math.cos(a), math.sin(a))).normalized()
        Lk = R*(0.55 if k % 2 else 0.85)
        pts = [P + D*(R*0.9 + Lk*t/6.0) for t in range(7)]
        f2_sweep(rb, pts, [R*0.16*(1 - t/6.0)**0.8 + 0.008 for t in range(7)], ring=10, closed=False, caps=True)
    add_torus(rb, c_frame_m4(P, Vector((1.0, 0.2, 0.5)).normalized()), R*1.12, R*0.06, 48, 10)
    for b_ in (cb, rb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Sun orb', cb, [c_glossy(pfx + ' Sun core', core, rough=0.2, emit=core, es=es)], root, coll)
    f2_obj(pfx + ' Sun rays', rb, [c_glossy(pfx + ' Sun fire', fire, rough=0.3, emit=fire, es=es*0.7)], root, coll)
    lo = bpy.data.objects.get(pfx + ' Sun light')
    if lo is None:
        lo = bpy.data.objects.new(pfx + ' Sun light', bpy.data.lights.new(pfx + ' Sun light', 'POINT')); coll.objects.link(lo)
    lo.parent = root; lo.matrix_parent_inverse = Matrix.Identity(4); lo.location = P + Vector((0.12, 0, 0))
    lo.data.energy = 60.0; lo.data.color = globals()['col4'](fire)[:3]; lo.data.shadow_soft_size = 0.15


def acc_vest(ctx, c1='#E8333C', c2='#FFF4EA', trim='#FFD23F', n=13, hem_z=0.60, top_z=1.36, v_top=0.46, v_z=1.02, pad=0.11,
             buttons=3, pockets=True):
    """Candy: a red and white striped waistcoat with a V neck, yellow piping, three
    yellow buttons and pocket welts."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def openf(z):
        if z <= v_z: return 0.0
        t = (z - v_z)/(top_z - v_z)
        return v_top*t**0.85
    ms = ga_stripes(pfx + ' Vest', [c1, c2], n=n, rough=0.45, coat=0.25, sheen=0.4)
    o, radii, spt = ga_shell(ctx, 'Vest', [ms], hem_z, top_z, pad=pad, flare=0.05, se=2.4, shoulder=0.80, rows=34, cols=120,
                             open_fn=lambda z: max(0.004, openf(z)))
    mt = c_glossy(pfx + ' Vest trim', trim, rough=0.3, coat=0.5)
    tb = bmesh.new()
    NZ = 30
    for s in (1, -1):
        edge = [spt(v_z + (top_z - v_z)*k/NZ, s*max(0.004, openf(v_z + (top_z - v_z)*k/NZ)), 0.012, lift) for k in range(NZ + 1)]
        f2_sweep(tb, edge, [0.022]*len(edge), ring=10, closed=False, caps=True)
    hem = [spt(hem_z + 0.01, TAU*k/96, 0.012, lift) for k in range(96)]
    f2_sweep(tb, hem, [0.022]*96, ring=10, closed=True, caps=False)
    zt = top_z - 0.005
    neck = [spt(zt, v_top + (TAU - 2*v_top)*k/60, 0.010, lift) for k in range(61)]
    f2_sweep(tb, neck, [0.022]*len(neck), ring=10, closed=False, caps=True)
    bb = bmesh.new()
    for q in range(buttons):
        z = v_z - 0.05 - 0.13*q
        C = spt(z, 0.0, 0.014, lift)
        Wn = Vector((C.x - C0.x, C.y - C0.y, 0.0)).normalized()
        c_lathe(bb, [(-0.006, 0.0), (-0.006, 0.034), (0.006, 0.034), (0.013, 0.024), (0.014, 0.0)], 32, c_frame_m4(C, Wn, Vector((0, 0, 1))))
    if pockets:
        for s in (1, -1):
            zp = hem_z + 0.16
            C = spt(zp, s*0.62, 0.012, lift)
            Wn = Vector((C.x - C0.x, C.y - C0.y, 0.0)).normalized()
            U, V = c_basis(Wn)
            c_prism(tb, c_poly('rrect', w=0.10, h=0.024, r=0.018), 0.02, C, U, V, Wn, bevel=0.005)
    for b_ in (tb, bb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Vest trim', tb, [mt], root, coll)
    ob = f2_obj(pfx + ' Buttons', bb, [mt], root, coll); c_sharp(ob, 40)


def acc_bow_tie(ctx, colors=('#FF5C9A', '#FFF3F7'), z=1.34, size=0.12, period=0.045, fwd=0.04):
    """Candy: a big pink and white striped bow tie under the chin."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, 0.60, 1.40, 0.13, 0.0, 2.4, 0.80)
    P = spt(z, 0.0, fwd, lift)
    bm = bmesh.new()
    ga_bow(bm, P, Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0.15)).normalized(), size, rise=0.12, tails=False)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Bow tie', bm, [ga_stripes(pfx + ' Bow tie', list(colors), horizontal=True, period=period, rough=0.3, coat=0.6)], root, coll)


def acc_popsicle(ctx, hand='R', ice='#FF9AC8', drip='#FFC4DF', stick='#E9C28A', berry='#E8333C', leaf='#3FAE4A', tilt=0.25):
    """Candy: a pink ice lolly with a strawberry on top and drips down the side."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    up = (Vector((0, 0, 1)) + hd*tilt).normalized()
    Xf = Vector((1, 0, 0)); Xf = (Xf - up*Xf.dot(up)).normalized(); Yf = up.cross(Xf)
    sb = bmesh.new(); ib = bmesh.new(); db = bmesh.new(); bbm = bmesh.new(); lb = bmesh.new()
    s0 = hc - up*0.06
    c_lathe(sb, [(0.0, 0.0), (0.0, 0.022), (0.24, 0.022), (0.25, 0.0)], 16, c_frame_m4(s0, up, Xf))
    Cb = s0 + up*0.36
    f2_superell(ib, Cb, Xf, Yf, up, (0.055, 0.12, 0.17), e=(0.55, 0.35, 0.35), seg=32, rings=20)
    rnd = random.Random(5)
    for k, (yy, L) in enumerate(((-0.06, 0.07), (0.02, 0.11), (0.08, 0.06))):
        p0 = Cb + Yf*yy - up*0.13 + Xf*0.045
        pts = [p0 - up*(L*t/5.0) for t in range(6)]
        f2_sweep(db, pts, [0.022*(1 - 0.4*t/5.0) for t in range(6)], ring=12, closed=False, caps=True)
        bmesh.ops.create_uvsphere(db, u_segments=12, v_segments=8, radius=0.026, matrix=Matrix.Translation(pts[-1]))
    Ct = Cb + up*0.19
    f2_superell(bbm, Ct + up*0.03, Xf, Yf, up, (0.06, 0.06, 0.075), e=(0.8, 0.8, 0.8), seg=24, rings=16)
    for k in range(6):
        a = TAU*k/6
        D = (Xf*math.cos(a) + Yf*math.sin(a))
        c_prism(lb, [(0.0, -0.018), (0.06, 0.0), (0.0, 0.018)], 0.008, Ct + up*0.085 + D*0.02, D, Xf.cross(D) if abs(Xf.dot(D)) < 0.99 else Yf, up)
    for b_ in (sb, ib, db, bbm, lb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Popsicle stick', sb, [f2_mat(pfx + ' Popsicle stick', stick, rough=0.7)], root, coll)
    f2_obj(pfx + ' Popsicle', ib, [c_glossy(pfx + ' Popsicle', ice, rough=0.25, coat=0.8)], root, coll)
    f2_obj(pfx + ' Popsicle drips', db, [c_glossy(pfx + ' Popsicle drip', drip, rough=0.2, coat=0.9)], root, coll)
    f2_obj(pfx + ' Strawberry', bbm, [c_glossy(pfx + ' Strawberry', berry, rough=0.25, coat=0.8)], root, coll)
    f2_obj(pfx + ' Strawberry leaf', lb, [f2_mat(pfx + ' Strawberry leaf', leaf, rough=0.5)], root, coll)


def acc_swirl_pop(ctx, hand='L', colors=('#FF3B6B', '#FF9F1C', '#FFE14D', '#3DDC84', '#36B5FF', '#9B5DE5'), stick=0.62, R=0.20, H=0.42,
                  turns=3.3, r=0.072, bow='#FFD23F', tilt=0.15):
    """Candy: a rainbow soft-serve swirl on a striped candy stick, with a yellow bow."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    up = (Vector((0, 0, 1)) + hd*tilt).normalized()
    Xf = (Vector((1, 0, 0)) - up*up.x).normalized(); Yf = up.cross(Xf)
    p0 = hc - up*0.10; p1 = hc + up*stick
    sb = bmesh.new()
    f2_sweep(sb, [p0.lerp(p1, k/8.0) for k in range(9)], [0.024]*9, ring=14, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    ms = c_mat_spiral(pfx + ' Pop stick', ['#FF6FA8', '#FFFFFF'], zscale=14.0, turns=1.0, rough=0.3, coat=0.6)
    f2_obj(pfx + ' Swirl stick', sb, [ms], root, coll)
    cb = bmesh.new()
    n = 160
    pts, rr = [], []
    for i in range(n + 1):
        t = i/n
        a = TAU*turns*t
        rad = R*(1.0 - t)**0.75 + 0.01
        pts.append(p1 + up*(0.06 + H*t) + (Xf*math.cos(a) + Yf*math.sin(a))*rad)
        rr.append(r*(1.0 - 0.55*t) + 0.012)
    nc = len(colors)
    ga_tube(cb, pts, rr, ring=16, closed=False, caps=True, mat_of=lambda i: min(nc - 1, int(nc*i/n)))
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
    mats = [c_glossy(pfx + ' Swirl %d' % k, c, rough=0.25, coat=0.8) for k, c in enumerate(colors)]
    f2_obj(pfx + ' Swirl', cb, mats, root, coll)
    bw = bmesh.new()
    ga_bow(bw, p1 - up*0.02 + Xf*0.03, Yf, up, Xf, 0.09, tails=True)
    bmesh.ops.recalc_face_normals(bw, faces=bw.faces[:])
    f2_obj(pfx + ' Swirl bow', bw, [c_glossy(pfx + ' Swirl bow', bow, rough=0.3, coat=0.6)], root, coll)


def acc_flame_aura(ctx, cols=('#FF3A12', '#FF9A1F', '#FFE45A'), n=15, R0=0.78, H=(0.55, 1.9), seed=23, back=True, es=3.0):
    """Golden GodSheep: a blaze of flame tongues rising round the feet and behind the back."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    rnd = random.Random(seed)
    fb = [bmesh.new() for _ in cols]
    for k in range(n):
        a = math.pi + (k/(n - 1) - 0.5)*TAU*0.82 if back else TAU*k/n
        rr = R0*rnd.uniform(0.9, 1.1)
        base = Vector((rr*math.cos(a)*0.85, rr*math.sin(a), 0.02))
        behind = max(0.0, -math.cos(a))
        L = H[0] + (H[1] - H[0])*behind**1.5*rnd.uniform(0.75, 1.1)
        D = Vector((0.18*math.cos(a), 0.18*math.sin(a), 1.0)).normalized()
        side = Vector((-math.sin(a), math.cos(a), 0.0))
        for j, (fl, fr) in enumerate(((1.0, 1.0), (0.78, 0.62), (0.5, 0.36))):
            w_flame(fb[j], base + D*0.02*j, D, side, L*fl, 0.17*fr*(0.75 + 0.5*behind), wav=0.16, ph=a*3.0 + j*0.5)
    for k, c in enumerate(cols):
        bmesh.ops.recalc_face_normals(fb[k], faces=fb[k].faces[:])
        f2_obj(pfx + ' Aura %d' % k, fb[k], [c_glossy(pfx + ' Aura %d' % k, c, rough=0.55, coat=0.0, emit=c, es=es*(0.8 + 0.25*k))], root, coll)


def acc_puffer(ctx, color='#2F5BD8', strap='#FF8A1F', buckle='#C9D2DC', wool=None, hem_z=0.56, top_z=1.40, pad=0.13, period=0.115, amp=0.022,
               sleeve_r=0.14, harness=True, seed=19):
    """Frost: a quilted snow jacket with puffy sleeves, a wool collar and cuffs, and an
    orange harness with silver buckles."""
    root, coll, pfx, BP, M, C = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M'], ctx['C']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mj = c_add_bump(f2_mat(pfx + ' Jacket', color, rough=0.42, sheen=0.5, coat=0.35, coat_r=0.25), scale=120.0, strength=0.08, dist=0.002)
    ridge = lambda z, ph: amp*(0.5 + 0.5*math.cos(TAU*(z - hem_z)/period))**0.6
    o, radii, spt = ga_shell(ctx, 'Jacket', [mj], hem_z, top_z, pad=pad, flare=0.04, se=2.4, shoulder=0.80, rows=48, cols=96, ridge=ridge)
    ends = ga_sleeves(ctx, 'Sleeves', [mj], r=sleeve_r, taper=0.10, cut=1, ring=24, ridge=lambda t: 0.10*(0.5 + 0.5*math.cos(TAU*t*4.5))**0.6)
    ga_hide(ctx, 'Hand L', 'Hand R')
    # mittens where the hands were
    hb = bmesh.new()
    for side in ('L', 'R'):
        hc, hd, Y, Z = ga_hand(ctx, side)
        f2_superell(hb, hc + hd*0.02, hd, Y, Z, (0.10, 0.085, 0.08), e=(0.8, 0.8, 0.8), seg=24, rings=16)
    bmesh.ops.recalc_face_normals(hb, faces=hb.faces[:])
    f2_obj(pfx + ' Mittens', hb, [f2_mat(pfx + ' Mitten', '#5A3423', rough=0.6, sheen=0.4)], root, coll)
    # wool collar and cuffs
    rnd = random.Random(seed); specs = []
    zc = top_z + 0.01
    for k in range(34):
        a = TAU*(k + 0.5)/34
        p0 = spt(zc, a, 0.02, lift)
        rad = Vector((p0.x - C0.x, p0.y - C0.y, 0.0)).normalized()
        for th in (-0.6, 0.2, 1.0):
            q = rad*math.cos(th) + Vector((0, 0, 1))*math.sin(th)
            specs.append((p0 + q*0.07, rnd.uniform(0.055, 0.08), 2))
    for side, (end, dv, rr) in ends.items():
        e1 = dv.orthogonal().normalized(); e2 = dv.cross(e1)
        for k in range(12):
            a = TAU*k/12
            specs.append((end + (e1*math.cos(a) + e2*math.sin(a))*(rr*0.95), rnd.uniform(0.045, 0.06), 2))
    f2_obj(pfx + ' Collar wool', c_wool_bm(specs, wool or C['wool'], seed, lump=0.18, freq=2.2), [M['wool']], root, coll)
    if harness:
        sb = bmesh.new(); bk = bmesh.new()
        for s in (1, -1):
            keys = [(hem_z + 0.10, s*0.42), (0.95, s*0.40), (1.25, s*0.48), (1.40, s*0.80), (1.36, s*1.7), (1.10, s*2.6), (hem_z + 0.10, s*2.75)]
            pts, nrms = ga_surface_path(ctx, keys, pad=pad + amp + 0.015, hem_z=hem_z, top_z=top_z)
            ga_strap(sb, pts, nrms, 0.07, 0.02)
        for zz in (1.10, hem_z + 0.10):
            ring = [(zz, -math.pi + TAU*k/48) for k in range(49)]
            pts, nrms = ga_surface_path(ctx, ring, pad=pad + amp + 0.012, n=2, hem_z=hem_z, top_z=top_z)
            ga_strap(sb, pts, nrms, 0.07, 0.02)
            for s in (1, -1):
                P = spt(zz, s*0.41, amp + 0.04, lift)
                Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized()
                U, V = c_basis(Wn)
                c_prism(bk, c_poly('rrect', w=0.06, h=0.05, r=0.012), 0.022, P, U, V, Wn, bevel=0.005)
        for b_ in (sb, bk):
            bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
        f2_obj(pfx + ' Harness', sb, [f2_mat(pfx + ' Harness', strap, rough=0.45, sheen=0.3)], root, coll)
        ob = f2_obj(pfx + ' Buckles', bk, [c_glossy(pfx + ' Buckle', buckle, rough=0.2, metal=0.9, coat=0.3)], root, coll); c_sharp(ob, 40)


def acc_snow_pants(ctx, color='#2F5BD8', boot='#5A3423', strap='#FF8A1F', r0=0.115, r1=0.13):
    """Frost: puffy snow trousers and boots with orange binding straps."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    mj = bpy.data.materials.get(pfx + ' Jacket') or f2_mat(pfx + ' Jacket', color, rough=0.42, sheen=0.5)
    ga_leg_tubes(ctx, 'Snow pants', [mj], r0=r0, r1=r1, z0=0.22, z1=BP['hip_z'] + 0.08, bulge=lambda t: 0.06*(0.5 + 0.5*math.cos(TAU*t*3.0)))
    lift = BP['lift']
    bb = bmesh.new(); sb = bmesh.new()
    for s in (-1, 1):
        x = BP['foot_dx'] + 0.03; y = s*BP['leg_y']*1.04
        c_lathe(bb, [(0.0, 0.0), (0.0, 0.15), (0.05, 0.16), (0.20, 0.13), (0.26, 0.12), (0.27, 0.0)], 32,
                Matrix.Translation((x, y, lift)) @ Matrix.Diagonal((1.15, 0.92, 1.0, 1.0)))
        add_torus(sb, Matrix.Translation((x, y, 0.16 + lift)), 0.142, 0.022, 32, 8, sx=1.15)
        add_torus(sb, Matrix.Translation((x, y, 0.08 + lift)), 0.157, 0.02, 32, 8, sx=1.15)
    for b_ in (bb, sb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Boots', bb, [f2_mat(pfx + ' Boot', boot, rough=0.55, sheen=0.3)], root, coll)
    f2_obj(pfx + ' Boot straps', sb, [f2_mat(pfx + ' Harness', strap, rough=0.45, sheen=0.3)], root, coll)
    ga_hide(ctx, 'Hooves')


def acc_snowboard(ctx, L=1.42, W=0.36, z=-0.005, base='#2F5BD8', swoosh='#FF8A1F', peak='#F4FBFF', under='#E8EEF6', kick=0.12):
    """Frost: a blue snowboard with an orange swoosh and white peaks, under both feet."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    a = L*0.5 - W*0.5
    NY, NX = 72, 14
    top = []
    for i in range(NY + 1):
        y = -L*0.5 + L*i/NY
        ay = abs(y)
        hw = W*0.5 if ay <= a else W*0.5*math.sqrt(max(0.0, 1.0 - ((ay - a)/(W*0.5))**2))
        hw = max(hw, 0.004)
        zz = z + (kick*((ay - a*0.70)/(L*0.5 - a*0.70))**1.8 if ay > a*0.70 else 0.0)
        top.append([Vector((-hw + 2*hw*j/NX, y, zz + lift)) for j in range(NX + 1)])
    bm = bmesh.new(); vv = w_grid(bm, top)
    bm.faces.ensure_lookup_table()
    for i in range(NY):
        for j in range(NX):
            f = bm.faces[i*NX + j]
            c = f.calc_center_median(); y = c.y; x = c.x
            mi = 0
            if abs(x - 0.07*math.sin(y*4.2) - 0.02) < 0.035: mi = 1
            zig = -W*0.5 + 0.03 + 0.10*abs(((y*5.0) % 2.0) - 1.0)
            if x < zig and abs(y) < a*0.95: mi = 2
            f.material_index = mi
    ext = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z -= 0.035
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        if f.normal.z < -0.5: f.material_index = 3
    mats = [c_glossy(pfx + ' Board', base, rough=0.18, coat=0.8), c_glossy(pfx + ' Board swoosh', swoosh, rough=0.2, coat=0.8),
            c_glossy(pfx + ' Board peak', peak, rough=0.2, coat=0.8), c_glossy(pfx + ' Board base', under, rough=0.3, coat=0.4)]
    o = f2_obj(pfx + ' Snowboard', bm, mats, root, coll); c_sharp(o, 40)
    bb = bmesh.new()
    for s in (-1, 1):
        y = s*BP['leg_y']*1.04; x = BP['foot_dx'] + 0.03
        c_prism(bb, c_poly('rrect', w=0.20, h=0.16, r=0.06), 0.04, Vector((x, y, z + 0.035 + lift)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), bevel=0.01)
        pts = [Vector((x - 0.16, y, z + 0.05 + lift)), Vector((x - 0.17, y, z + 0.20 + lift)), Vector((x - 0.10, y, z + 0.27 + lift))]
        f2_sweep(bb, catmull_open(pts, 4), [0.025]*9, ring=10, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' Board bindings', bb, [c_glossy(pfx + ' Binding', '#2A2630', rough=0.35, coat=0.4)], root, coll)


def acc_scarf(ctx, color='#D81E2C', z=1.40, R=0.45, r=0.095, knot=0.55, seed=3):
    """Bubble: a red neckerchief tied at one side, its two ends flying out."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; nc = Vector(BP['neck_c']) + Vector((0, 0, lift))
    bm = bmesh.new()
    n = 64
    pts = [nc + Vector((R*math.cos(TAU*k/n)*1.02, R*math.sin(TAU*k/n), (z - nc.z + lift) + 0.03*math.sin(2*TAU*k/n + 0.4))) for k in range(n)]
    f2_sweep(bm, pts, [r*(1.0 + 0.10*math.sin(5*TAU*k/n)) for k in range(n)], ring=16, closed=True, caps=False)
    Kp = nc + Vector((R*math.cos(knot)*1.08, R*math.sin(knot)*1.08, z - nc.z + lift))
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r*1.35, matrix=Matrix.Translation(Kp))
    out = Vector((math.cos(knot), math.sin(knot), 0.0))
    side = Vector((-math.sin(knot), math.cos(knot), 0.0))
    for k, (d, drop, L) in enumerate(((side*0.9 + out*0.4, -0.35, 0.42), (out*0.9 - side*0.3, -0.55, 0.36))):
        d = Vector(d).normalized()
        keys = [Kp, Kp + d*L*0.35 + Vector((0, 0, drop*0.30)), Kp + d*L*0.75 + Vector((0, 0, drop*0.65)) + side*0.04*math.sin(k + 1),
                Kp + d*L + Vector((0, 0, drop))]
        path = catmull_open(keys, 6)
        m = len(path)
        w_ribbon(bm, path, [0.10 + 0.16*(i/(m - 1)) for i in range(m)], 0.022, Vector((0, 0, 1)).cross(d).normalized() if k == 0 else Vector((0, 0, 1)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    f2_obj(pfx + ' Scarf', bm, [f2_mat(pfx + ' Scarf', color, rough=0.55, sheen=0.2)], root, coll)


def acc_leg_warmers(ctx, colors=('#E8333C', '#FFF4EA'), period=0.075, r0=0.112, r1=0.104, z0=0.13, z1=0.50):
    """Bubble: red and white striped leg warmers, bunched a little."""
    pfx = ctx['pfx']
    m = ga_stripes(pfx + ' Leg warmers', list(colors), horizontal=True, period=period, rough=0.75, coat=0.0, sheen=0.8)
    ga_leg_tubes(ctx, 'Leg warmers', [m], r0=r0, r1=r1, z0=z0, z1=z1, n=16, bulge=lambda t: 0.07*math.sin(math.pi*t*5.0)**2)


def acc_big_bubble(ctx, R=1.22, center=(0.06, 0.0, 1.18), tint='#FBF4FF', small=((0.55, 0.95, 2.15, 0.16), (0.80, -1.05, 0.55, 0.12), (0.4, 1.15, 0.38, 0.08))):
    """Bubble: a big soap bubble round the whole pilot, shimmering, and three little ones."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = Vector((0, 0, BP['lift']))
    mg = ga_glass(pfx + ' Soap', tint, alpha=0.18, ior=1.02, film=520.0)
    b_ = next(n for n in mg.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b_.inputs['Roughness'].default_value = 0.07; b_.inputs['Specular IOR Level'].default_value = 0.30
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=64, radius=R, matrix=Matrix.Translation(Vector(center) + lift))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = f2_obj(pfx + ' Bubble big', bm, [mg], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.004
    sb = bmesh.new()
    for x, y, z, r in small:
        bmesh.ops.create_uvsphere(sb, u_segments=40, v_segments=24, radius=r, matrix=Matrix.Translation(Vector((x, y, z)) + lift))
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    o2 = f2_obj(pfx + ' Bubbles small', sb, [mg], root, coll)
    sm2 = o2.modifiers.new('solid', 'SOLIDIFY'); sm2.thickness = 0.003


def acc_race_jacket(ctx, color='#D8232F', stripe='#F4F1EC', dark='#1C1A20', zip_c='#C9D2DC', hem_z=0.60, top_z=1.40, pad=0.12,
                    v_top=0.32, v_z=1.18, sleeve_r=0.14, checker=True):
    """Pepper: a red racing jacket, open at the neck, white stripes down the chest and the
    sleeves, black ribbed cuffs and collar, a silver zip and chequered patches."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])

    def openf(z):
        if z <= v_z: return 0.004
        t = (z - v_z)/(top_z - v_z)
        return max(0.004, v_top*t**0.9)
    mr = f2_mat(pfx + ' Jacket', color, rough=0.38, sheen=0.4, coat=0.3, coat_r=0.2)
    mw = f2_mat(pfx + ' Jacket stripe', stripe, rough=0.4, sheen=0.3, coat=0.3)
    md = f2_mat(pfx + ' Jacket black', dark, rough=0.6, sheen=0.4)
    mat_fn = lambda i, j, z, ph: 1 if 0.36 < abs(((ph + math.pi) % TAU) - math.pi) < 0.46 or 0.52 < abs(((ph + math.pi) % TAU) - math.pi) < 0.58 else 0
    o, radii, spt = ga_shell(ctx, 'Jacket', [mr, mw], hem_z, top_z, pad=pad, flare=0.04, se=2.4, shoulder=0.80, rows=36, cols=120,
                             open_fn=openf, mat_fn=mat_fn)
    ends = ga_sleeves(ctx, 'Sleeves', [mr, md], r=sleeve_r, taper=0.10, cut=1, ring=24, cuff=(0.035, 1))
    sb = bmesh.new(); rb = bmesh.new(); zb = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body']['arm_paths'][side][:-1]
        m = len(path)
        for off in (-0.045, 0.045):
            pts = []
            for k in range(m):
                t = k/max(1, m - 1)
                dv = (path[min(m - 1, k + 1)] - path[max(0, k - 1)]).normalized()
                outv = Vector((0, 1 if side == 'L' else -1, 0.6)).normalized()
                outv = (outv - dv*outv.dot(dv)).normalized()
                e2 = dv.cross(outv).normalized()
                rr = sleeve_r*(1.0 - 0.10*t)
                pts.append(path[k] + outv*(rr + 0.004) + e2*off)
            f2_sweep(sb, pts[:-1], [0.014]*(m - 1), ring=8, closed=False, caps=True)
    # ribbed hem and collar
    hem = [spt(hem_z + 0.015, TAU*k/96, 0.008, lift) for k in range(96)]
    f2_sweep(rb, hem, [0.03]*96, ring=10, closed=True, caps=False)
    neck = [spt(top_z + 0.02, openf(top_z) + (TAU - 2*openf(top_z))*k/60, 0.02, lift) for k in range(61)]
    f2_sweep(rb, neck, [0.045]*61, ring=12, closed=False, caps=True)
    # the zip, from the V down to the hem, with a pull
    zp = [spt(z, 0.0, 0.012, lift) for z in [hem_z + (v_z - hem_z)*k/20 for k in range(21)]]
    f2_sweep(zb, zp, [0.012]*21, ring=8, closed=False, caps=True)
    P = spt(v_z - 0.02, 0.0, 0.025, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
    c_prism(zb, c_poly('rrect', w=0.022, h=0.05, r=0.01), 0.012, P - V*0.04, U, V, Wn, bevel=0.003)
    for b_ in (sb, rb, zb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Sleeve stripes', sb, [mw], root, coll)
    f2_obj(pfx + ' Jacket rib', rb, [md], root, coll)
    ob = f2_obj(pfx + ' Zip', zb, [c_glossy(pfx + ' Zip', zip_c, rough=0.2, metal=0.9, coat=0.3)], root, coll); c_sharp(ob, 40)
    if checker:
        cb = bmesh.new()
        for (zc, phc, nr, nc) in ((hem_z + 0.12, -0.62, 3, 4), (1.22, 0.78, 2, 4)):
            for a in range(nr):
                for b in range(nc):
                    z = zc + 0.05*a; ph = phc + 0.055*b
                    Pq = spt(z, ph, 0.012, lift)
                    Wq = Vector((Pq.x - C0.x, Pq.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wq)
                    c_prism(cb, [(-0.025, -0.025), (0.025, -0.025), (0.025, 0.025), (-0.025, 0.025)], 0.008, Pq, U, V, Wq)
        bm2 = bmesh.new(); bm2_w = bmesh.new()
        # split the squares into black and white by their order
        cb.faces.ensure_lookup_table()
        me = bpy.data.meshes.new('tmpchk'); cb.to_mesh(me); cb.free()
        vb = bmesh.new(); vb.from_mesh(me); bpy.data.meshes.remove(me)
        vb.faces.ensure_lookup_table()
        for f in vb.faces:
            q = f.index//6
            r_, c_ = divmod(q % 12, 4) if q < 12 else divmod(q - 12, 4)
            f.material_index = (r_ + c_) % 2
        bmesh.ops.recalc_face_normals(vb, faces=vb.faces[:])
        oc = f2_obj(pfx + ' Checker', vb, [f2_mat(pfx + ' Check black', '#141218', rough=0.5), f2_mat(pfx + ' Check white', '#F4F1EC', rough=0.5)], root, coll)
        c_sharp(oc, 30)
        bm2.free(); bm2_w.free()


def acc_race_pants(ctx, color='#1C1A20', stripe=('#D8232F', '#F4F1EC'), r0=0.11, r1=0.13):
    """Pepper: black racing trousers with a red and white stripe down each side."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    md = f2_mat(pfx + ' Pants', color, rough=0.55, sheen=0.4)
    ga_leg_tubes(ctx, 'Pants', [md], r0=r0, r1=r1, z0=0.20, z1=BP['hip_z'] + 0.10)
    lift = Vector((0, 0, BP['lift']))
    sb = [bmesh.new(), bmesh.new()]
    for s in (-1, 1):
        hip = Vector((0.0, s*BP['leg_y'], BP['hip_z'] + 0.10)) + lift
        foot = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, 0.20)) + lift
        for k, dx in enumerate((-0.03, 0.03)):
            pts = []
            for t in range(13):
                p = foot.lerp(hip, t/12.0)
                rr = r0 + (r1 - r0)*t/12.0
                pts.append(p + Vector((dx, s*(rr + 0.004), 0.0)))
            f2_sweep(sb[k], pts, [0.016]*13, ring=8, closed=False, caps=True)
    for k in range(2):
        bmesh.ops.recalc_face_normals(sb[k], faces=sb[k].faces[:])
        f2_obj(pfx + ' Pants stripe %d' % k, sb[k], [f2_mat(pfx + ' Pants stripe %d' % k, stripe[k], rough=0.45)], root, coll)


def acc_helmet_held(ctx, hand='L', shell='#D8232F', visor='#1A1C26', band='#F4F1EC', R=0.25, at=(0.10, 0.10, -0.12)):
    """Pepper: a full-face racing helmet tucked under one arm: red, a dark visor, a white
    band and a chequered strip."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    s = 1 if hand == 'L' else -1
    Cc = hc + Vector((at[0], s*at[1], at[2]))
    fwd = Vector((1.0, s*0.35, 0.1)).normalized()
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=R, matrix=Matrix.Translation(Cc))
    for v in bm.verts:
        d = v.co - Cc
        if d.z < -R*0.55:
            v.co.z = Cc.z - R*0.55 - (abs(d.z) - R*0.55)*0.3
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        d = (f.calc_center_median() - Cc).normalized()
        if d.dot(fwd) > 0.55 and -0.35 < d.z < 0.35:
            f.material_index = 1
        elif abs(d.z - 0.05) < 0.08:
            f.material_index = 2
        elif d.z < -0.30 and d.dot(fwd) > 0.0:
            f.material_index = 3 + (int((math.atan2(d.y, d.x) + math.pi)*14/math.pi) + int((d.z + 1)*12)) % 2
        else:
            f.material_index = 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mats = [c_glossy(pfx + ' Helmet held', shell, rough=0.15, coat=1.0), c_glossy(pfx + ' Helmet visor', visor, rough=0.04, metal=0.4, coat=1.0),
            c_glossy(pfx + ' Helmet band', band, rough=0.2, coat=0.8), f2_mat(pfx + ' Check black', '#141218', rough=0.5),
            f2_mat(pfx + ' Check white', '#F4F1EC', rough=0.5)]
    f2_obj(pfx + ' Helmet held', bm, mats, root, coll)


def acc_flight_suit(ctx, base='#F4F6F2', panel='#8FE3C4', accent='#B6F03C', strap='#4A4E58', hem_z=0.55, top_z=1.40, pad=0.12, sleeve_r=0.13):
    """Cotton: a white flight suit with mint side panels and a lime chevron, lime cuffs,
    suit legs, and a grey harness."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    mb = f2_mat(pfx + ' Suit', base, rough=0.35, sheen=0.3, coat=0.3)
    mp = f2_mat(pfx + ' Suit panel', panel, rough=0.35, sheen=0.3, coat=0.3)
    ma = c_glossy(pfx + ' Suit accent', accent, rough=0.3, coat=0.4, emit=accent, es=0.25)

    def mat_fn(i, j, z, ph):
        a = abs(((ph + math.pi) % TAU) - math.pi)
        zc = 0.92 + 0.30*min(a, 0.8)
        if a < 0.75 and 0.0 < (z - zc) < 0.07: return 2
        if 0.95 < a < 1.65: return 1
        return 0
    ga_shell(ctx, 'Suit', [mb, mp, ma], hem_z, top_z, pad=pad, flare=0.03, se=2.4, shoulder=0.80, rows=40, cols=120, mat_fn=mat_fn)
    ga_sleeves(ctx, 'Sleeves', [mb, ma], r=sleeve_r, taper=0.12, cut=1, ring=24, cuff=(0.03, 1))
    ga_leg_tubes(ctx, 'Suit legs', [mb, ma], r0=0.10, r1=0.12, z0=0.16, z1=BP['hip_z'] + 0.08, mat_of=lambda i: 1 if i < 2 else 0)
    sb = bmesh.new()
    for s in (1, -1):
        keys = [(hem_z + 0.12, s*0.30), (0.98, s*0.34), (1.26, s*0.44), (1.41, s*0.80), (1.37, s*1.7), (1.10, s*2.6), (hem_z + 0.12, s*2.8)]
        pts, nrms = ga_surface_path(ctx, keys, pad=pad + 0.02, hem_z=hem_z, top_z=top_z)
        ga_strap(sb, pts, nrms, 0.06, 0.018)
    ring = [(hem_z + 0.12, -math.pi + TAU*k/48) for k in range(49)]
    pts, nrms = ga_surface_path(ctx, ring, pad=pad + 0.018, n=2, hem_z=hem_z, top_z=top_z)
    ga_strap(sb, pts, nrms, 0.065, 0.018)
    bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
    f2_obj(pfx + ' Harness', sb, [f2_mat(pfx + ' Harness', strap, rough=0.5, sheen=0.2)], root, coll)
    rb = bmesh.new()
    zc = top_z + 0.015
    radii, spt = c_coat_shape(BP, hem_z, top_z, pad, 0.03, 2.4, 0.80)
    neck = [spt(zc, TAU*k/72, 0.01, lift) for k in range(72)]
    f2_sweep(rb, neck, [0.035]*72, ring=10, closed=True, caps=False)
    bmesh.ops.recalc_face_normals(rb, faces=rb.faces[:])
    f2_obj(pfx + ' Suit collar', rb, [mp], root, coll)


def acc_glider_wings(ctx, color='#F4F6F2', edge='#B6F03C', jet='#D9DEE3', glow='#7CF2C8', span=1.22, z=1.22, sweep=0.22, dihedral=0.16, pitch=0.42):
    """Cotton: two delta glider wings from the shoulder blades, lime leading edges and a
    jet pod under each with a glowing nozzle."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    wb = bmesh.new(); eb = bmesh.new(); jb = bmesh.new(); gb = bmesh.new()
    for s in (1, -1):
        root_p = Vector((-0.30, s*0.38, z + lift))
        tip = root_p + Vector((-sweep, s*span, span*dihedral))
        lead0 = root_p + Vector((0.14, 0.0, 0.0)); trail0 = root_p + Vector((-0.42, 0.0, -0.04))
        lead1 = tip + Vector((0.05, 0.0, 0.0)); trail1 = tip + Vector((-0.10, 0.0, 0.0))
        poly3 = [lead0, lead0.lerp(lead1, 0.5) + Vector((0.02, 0, 0.01)), lead1, trail1, trail0.lerp(trail1, 0.45) + Vector((0.05, 0, 0)), trail0]
        Wn = Vector((0, 0, 1)); U = Vector((1, 0, 0)); V = Vector((0, 1, 0))
        pts2 = [((p - root_p).dot(U), (p - root_p).dot(V)) for p in poly3]
        U = Vector((math.cos(pitch), 0.0, -math.sin(pitch))); Wn = U.cross(V).normalized()

        def pw(q, root_p=root_p, U=U, Wn=Wn):
            # a point given in the flat wing frame, in the pitched one
            d = q - root_p
            return root_p + U*d.x + Vector((0, 1, 0))*d.y + Wn*d.z
        pts2 = [(v[0], v[1]) for v in c_chaikin([Vector((x, y, 0)) for x, y in pts2], 2)]
        c_prism(wb, pts2, 0.035, root_p, U, V, Wn, bevel=0.012)
        for v in wb.verts:
            if v.co.y*s > 0.38:
                v.co.z += dihedral*(abs(v.co.y) - 0.38)
        le = []
        for t in range(11):
            q = lead0.lerp(lead1, t/10.0); q.z = root_p.z
            le.append(pw(q) + Vector((0.0, 0.0, dihedral*max(0.0, abs(q.y) - 0.38))))
        f2_sweep(eb, le, [0.024*(1 - 0.4*t/10.0) for t in range(11)], ring=10, closed=False, caps=True)
        jc = pw(root_p + Vector((-0.12, s*span*0.48, -0.09))) + Vector((0.0, 0.0, dihedral*span*0.45))
        c_lathe(jb, [(-0.20, 0.0), (-0.20, 0.035), (-0.16, 0.06), (0.10, 0.065), (0.16, 0.05), (0.20, 0.0)], 28, c_frame_m4(jc, Vector((1, 0, 0))))
        c_lathe(gb, [(-0.215, 0.0), (-0.215, 0.042), (-0.19, 0.045), (-0.19, 0.0)], 24, c_frame_m4(jc, Vector((1, 0, 0))))
        add_torus(eb, c_frame_m4(jc + Vector((0.06, 0, 0)), Vector((1, 0, 0))), 0.066, 0.01, 28, 8)
    for b_ in (wb, eb, jb, gb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    o = f2_obj(pfx + ' Wings', wb, [c_glossy(pfx + ' Wing', color, rough=0.25, coat=0.6)], root, coll); c_sharp(o, 40)
    f2_obj(pfx + ' Wing edges', eb, [c_glossy(pfx + ' Wing edge', edge, rough=0.3, coat=0.5, emit=edge, es=0.3)], root, coll)
    f2_obj(pfx + ' Wing jets', jb, [c_glossy(pfx + ' Wing jet', jet, rough=0.2, metal=0.7, coat=0.4)], root, coll)
    f2_obj(pfx + ' Wing glow', gb, [c_glossy(pfx + ' Wing glow', glow, rough=0.3, emit=glow, es=3.0)], root, coll)


def acc_chrome_suit(ctx, base='#1E1B2E', chrome='#D5DCE8', neon='#FF4FB8', hem_z=0.55, top_z=1.40, pad=0.11, sleeve_r=0.13):
    """Nova: a black speed suit with chrome shoulder plates, forearm and shin guards and
    magenta neon lines."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mb = f2_mat(pfx + ' Suit', base, rough=0.35, sheen=0.4, coat=0.5, coat_r=0.15)
    mc = c_glossy(pfx + ' Chrome', chrome, rough=0.12, metal=1.0, coat=0.4)
    mn = c_glossy(pfx + ' Neon', neon, rough=0.3, emit=neon, es=3.0)
    o, radii, spt = ga_shell(ctx, 'Suit', [mb], hem_z, top_z, pad=pad, flare=0.03, se=2.4, shoulder=0.80, rows=36, cols=96)
    ga_sleeves(ctx, 'Sleeves', [mb], r=sleeve_r, taper=0.12, cut=1, ring=24)
    ga_leg_tubes(ctx, 'Suit legs', [mb], r0=0.10, r1=0.12, z0=0.16, z1=BP['hip_z'] + 0.08)
    cb = bmesh.new(); nb = bmesh.new()
    for s in (1, -1):
        sp = Vector((0.0, s*0.42, 1.30 + lift))
        f2_superell(cb, sp, Vector((1, 0, 0)), Vector((0, s, 0)), Vector((0, 0, 1)), (0.20, 0.17, 0.12), e=(0.6, 0.6, 0.6), seg=28, rings=16)
        path = ctx['body']['arm_paths']['L' if s > 0 else 'R'][:-1]
        m = len(path); k0 = int(m*0.55)
        f2_sweep(cb, path[k0:], [sleeve_r*1.12]*(m - k0), ring=20, closed=False, caps=True)
        hip = Vector((0.0, s*BP['leg_y'], BP['hip_z'])) + Vector((0, 0, lift))
        foot = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, 0.18 + lift))
        f2_sweep(cb, [foot.lerp(hip, t/6.0*0.45) for t in range(7)], [0.13]*7, ring=20, closed=False, caps=True)
        # neon: a line down the sleeve
        line = [path[k] + Vector((0, s*0.02, sleeve_r + 0.006)) for k in range(0, m - 1)]
        f2_sweep(nb, line, [0.012]*len(line), ring=8, closed=False, caps=True)
    vline = [spt(z, s_*(0.10 + 0.40*(z - 0.80)/0.55), 0.008, lift) for s_ in (1,) for z in [0.80 + 0.55*k/16 for k in range(17)]]
    f2_sweep(nb, vline, [0.013]*len(vline), ring=8, closed=False, caps=True)
    vline2 = [spt(z, -(0.10 + 0.40*(z - 0.80)/0.55), 0.008, lift) for z in [0.80 + 0.55*k/16 for k in range(17)]]
    f2_sweep(nb, vline2, [0.013]*len(vline2), ring=8, closed=False, caps=True)
    belt = [spt(0.80, TAU*k/96, 0.008, lift) for k in range(96)]
    f2_sweep(nb, belt, [0.012]*96, ring=8, closed=True, caps=False)
    for b_ in (cb, nb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Chrome plates', cb, [mc], root, coll)
    f2_obj(pfx + ' Neon lines', nb, [mn], root, coll)


def ga_overall_keep(BP, z0=0.50, z1=0.96, bib=(0.96, 1.30, 0.62), margin=0.10):
    """Body-wool filter for overalls: no wool under the trousers part, nor under the bib."""
    C0 = Vector(BP['torso_c']); lift = BP.get('lift', 0.0)
    def keep(p):
        z = p.z - lift
        if z0 - 0.03 <= z <= z1 + 0.02:
            return False
        if bib[0] <= z <= bib[1] + 0.05:
            ph = abs(math.atan2(p.y - C0.y, p.x - C0.x))
            return ph > bib[2] + margin
        return True
    return keep


def acc_overalls(ctx, cream='#FFF1DE', pink='#E0408C', belt='#5A3423', metal='#F2C14E', z0=0.50, z1=0.96, bib=(0.96, 1.30, 0.62), pad=0.11):
    """Mochi: cream racing overalls with pink stripes, a bib with a pocket, suspenders with
    gold buckles and a brown belt."""
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    mcr = f2_mat(pfx + ' Overalls', cream, rough=0.5, sheen=0.5, coat=0.15)
    mpk = f2_mat(pfx + ' Overalls pink', pink, rough=0.45, sheen=0.5, coat=0.15)
    mat_fn = lambda i, j, z, ph: 1 if 1.15 < abs(((ph + math.pi) % TAU) - math.pi) < 1.40 else 0
    o, radii, spt = ga_shell(ctx, 'Overalls', [mcr, mpk], z0, z1, pad=pad, flare=0.04, se=2.4, shoulder=0.95, rows=20, cols=96, mat_fn=mat_fn)
    # the bib: a front panel up to the chest
    rows, cols = 14, 24
    grid = []
    radii2, spt2 = c_coat_shape(BP, 0.50, 1.40, pad, 0.0, 2.4, 0.80)
    for i in range(rows + 1):
        z = bib[0] - 0.02 + (bib[1] - bib[0] + 0.02)*i/rows
        half = bib[2]*(1.0 - 0.18*i/rows)
        grid.append([spt2(z, -half + 2*half*j/cols, 0.0, lift) for j in range(cols + 1)])
    bb = bmesh.new(); w_grid(bb, grid); ga_outward(bb, C0)
    ob = f2_obj(pfx + ' Bib', bb, [mcr], root, coll)
    sb_ = ob.modifiers.new('solid', 'SOLIDIFY'); sb_.thickness = 0.025; sb_.offset = -1.0
    # pocket on the bib
    pb = bmesh.new()
    Pp = spt2(bib[0] + 0.16, 0.0, 0.012, lift)
    Wn = Vector((Pp.x - C0.x, Pp.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
    c_prism(pb, c_poly('rrect', w=0.13, h=0.09, r=0.025), 0.018, Pp, U, V, Wn, bevel=0.005)
    bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
    f2_obj(pfx + ' Bib pocket', pb, [mpk], root, coll)
    # trouser legs, cream with a pink stripe down the outside
    ga_leg_tubes(ctx, 'Overall legs', [mcr, mpk], r0=0.12, r1=0.135, z0=0.18, z1=BP['hip_z'] + 0.08)
    lb = bmesh.new()
    for s in (-1, 1):
        hip = Vector((0.0, s*BP['leg_y'], BP['hip_z'] + 0.08 + lift)); foot = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, 0.18 + lift))
        pts = [foot.lerp(hip, t/10.0) + Vector((0.0, s*(0.12 + 0.015*t/10.0 + 0.004), 0.0)) for t in range(11)]
        w_ribbon(lb, pts, [0.06]*11, 0.012, Vector((1, 0, 0)))
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    f2_obj(pfx + ' Leg stripes', lb, [mpk], root, coll)
    # belt, suspenders and buckles
    sb = bmesh.new(); kb = bmesh.new()
    ring = [(z1 - 0.02, -math.pi + TAU*k/48) for k in range(49)]
    pts, nrms = ga_surface_path(ctx, ring, pad=pad + 0.012, n=2, hem_z=0.50, top_z=1.40)
    ga_strap(sb, pts, nrms, 0.07, 0.02)
    for s in (1, -1):
        keys = [(bib[1] - 0.02, s*(bib[2]*0.78)), (1.40, s*0.80), (1.37, s*1.7), (1.10, s*2.55), (z1, s*2.75)]
        pts, nrms = ga_surface_path(ctx, keys, pad=pad + 0.03, hem_z=0.50, top_z=1.40)
        ga_strap(sb, pts, nrms, 0.06, 0.018)
        P = spt2(bib[1] - 0.04, s*bib[2]*0.78, 0.03, lift)
        Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
        c_prism(kb, c_poly('rrect', w=0.05, h=0.04, r=0.012), 0.02, P, U, V, Wn, bevel=0.005)
    P = spt2(z1 - 0.02, 0.0, 0.035, lift)
    Wn = Vector((P.x - C0.x, P.y - C0.y, 0.0)).normalized(); U, V = c_basis(Wn)
    c_prism(kb, c_poly('rrect', w=0.075, h=0.05, r=0.012), 0.02, P, U, V, Wn, bevel=0.005)
    for b_ in (sb, kb):
        bmesh.ops.recalc_face_normals(b_, faces=b_.faces[:])
    f2_obj(pfx + ' Belt', sb, [f2_mat(pfx + ' Belt', belt, rough=0.5, sheen=0.3)], root, coll)
    oc = f2_obj(pfx + ' Buckles', kb, [c_glossy(pfx + ' Buckle', metal, rough=0.2, metal=0.9, coat=0.3)], root, coll); c_sharp(oc, 40)


def acc_flag(ctx, hand='R', pole=0.95, W=0.48, Hh=0.34, nx=8, ny=6, ball='#F2C14E', pole_c='#3A2A2E', tilt=0.12):
    """Mochi: a chequered flag waved from a raised hand."""
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ga_hand(ctx, hand)
    up = (Vector((0, 0, 1)) + hd*tilt).normalized()
    p0 = hc - up*0.18; p1 = hc + up*pole
    pb = bmesh.new()
    f2_sweep(pb, [p0.lerp(p1, k/8.0) for k in range(9)], [0.018]*9, ring=12, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(pb, faces=pb.faces[:])
    f2_obj(pfx + ' Flag pole', pb, [c_glossy(pfx + ' Flag pole', pole_c, rough=0.3, coat=0.4)], root, coll)
    kb = bmesh.new()
    bmesh.ops.create_uvsphere(kb, u_segments=16, v_segments=10, radius=0.04, matrix=Matrix.Translation(p1 + up*0.03))
    bmesh.ops.recalc_face_normals(kb, faces=kb.faces[:])
    f2_obj(pfx + ' Flag ball', kb, [c_glossy(pfx + ' Flag ball', ball, rough=0.2, metal=0.9)], root, coll)
    side = Vector((-0.25, -1.0 if hand == 'R' else 1.0, 0.0)).normalized()
    out = side.cross(up).normalized()
    fb = bmesh.new()
    sub = 3
    grid = []
    for i in range(ny*sub + 1):
        v = i/(ny*sub)
        row = []
        for j in range(nx*sub + 1):
            u = j/(nx*sub)
            wave = 0.06*math.sin(u*math.pi*2.2 + v*0.8)*u
            row.append(p1 - up*(0.02 + Hh*v) + side*(0.02 + W*u) + out*wave - up*0.03*u*u)
        grid.append(row)
    w_grid(fb, grid)
    fb.faces.ensure_lookup_table()
    for i in range(ny*sub):
        for j in range(nx*sub):
            fb.faces[i*nx*sub + j].material_index = ((i//sub) + (j//sub)) % 2
    bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
    o = f2_obj(pfx + ' Flag cloth', fb, [f2_mat(pfx + ' Check black', '#141218', rough=0.6, sheen=0.5), f2_mat(pfx + ' Check white', '#F4F1EC', rough=0.6, sheen=0.5)], root, coll)
    sm = o.modifiers.new('solid', 'SOLIDIFY'); sm.thickness = 0.008


def ga_vkeep(hem_z=0.60, top_z=1.40, v_z=1.10, v_top=0.40, margin=0.10):
    """Body-wool filter for a closed garment with a V neck: wool shows only in the V."""
    def make(BP):
        C0 = Vector(BP['torso_c']); lift = BP.get('lift', 0.0)
        def keep(p):
            z = p.z - lift
            if z < hem_z - 0.03 or z > top_z + 0.06:
                return True
            if z <= v_z:
                return False
            ph = abs(math.atan2(p.y - C0.y, p.x - C0.x))
            return ph < v_top*((z - v_z)/(top_z - v_z))**0.85 - margin
        return keep
    return make


def ga_closed_keep(hem_z=0.55, top_z=1.40):
    """Body-wool filter for a closed suit from hem_z to the neck."""
    return ga_vkeep(hem_z, top_z, v_z=top_z + 1.0, v_top=0.0, margin=0.0)


def ga_overalls_keep(**kw):
    return lambda BP: ga_overall_keep(BP, **kw)


# ---- batch 1: numbers 21 to 30

ARM_HOLD_L = [(0.02, 0.40, 1.22), (0.22, 0.48, 1.00), (0.42, 0.24, 0.92)]
ARM_SIDE_L = [(0.02, 0.40, 1.22), (0.04, 0.68, 0.98), (0.10, 0.64, 0.76)]
ARM_POKE_R = [(0.02, -0.40, 1.24), (0.30, -0.56, 1.30), (0.62, -0.50, 1.40)]
ARM_BACK_L = [(0.02, 0.40, 1.22), (-0.16, 0.64, 1.04), (-0.32, 0.64, 0.86)]
ARM_LIFT_L = [(0.02, 0.40, 1.22), (0.12, 0.72, 1.32), (0.20, 0.82, 1.52)]
ARM_ROCKET_R = [(0.02, -0.40, 1.24), (0.10, -0.80, 1.18), (0.24, -1.04, 1.30)]

CAST['Rocket'] = ga_cast('Rocket', 201, arm_l=ARM_OUT, arm_r=ARM_ROCKET_R,
                         ear=dict(pos=(-0.02, 0.44, 0.02), dir=(0.02, 1.0, -0.18), L=0.46, W=0.17),
                         face=dict(m_w=0.24, m_h=0.22, tongue='in'),
                         acc=[('acc_bubble_helmet', dict()), ('acc_harness', dict()), ('acc_toy_rocket', dict(hand='R', L=0.62, R=0.10))])

ARM_ORB_L = [(0.02, 0.40, 1.22), (0.30, 0.54, 1.02), (0.62, 0.24, 0.90)]
CAST['Aureus'] = ga_cast('Aureus', 202, iris='#FFC83A', arm_l=ARM_ORB_L,
                         body=dict(torso_r=(0.50, 0.56, 0.50), torso_n=120, curl_n=200),
                         face=dict(m_dir=(1.0, 0.0, -0.70), m_w=0.15, m_h=0.04, m_tc=0.05, m_dip=0.06, m_depth=0.05, m_back=0.5,
                                   lip_top=0.010, lip_bot=0.012, lip_corner=0.007, teeth_n=0, tongue=None),
                         ear=dict(pos=(0.04, 0.42, -0.26), dir=(0.18, 1.0, -0.16), L=0.50, W=0.17),
                         eyes=dict(lid=0.46, lid_tilt=0.34, glow=2.0),
                         acc=[('acc_brows', dict(color='#FFFBF2', gz=0.31, tilt=0.42, r=0.05, wool=True, puff=1.4)),
                              ('acc_beard', dict(L=0.62)),
                              ('acc_ram_horns', dict(color='#D6A23A', dark='#5A3418')),
                              ('acc_crown_rays', dict(L=0.56, W=0.10, base=(0.0, 0.0, 0.70))),
                              ('acc_robe_cape', dict(flare=0.36)),
                              ('acc_sun_orb', dict(fwd=0.04, R=0.19))])

CAST['Candy'] = ga_cast('Candy', 203, arm_l=ARM_LIFT_L, arm_r=[(0.02, -0.40, 1.22), (0.12, -0.72, 1.30), (0.22, -0.84, 1.50)],
                        face=dict(tongue='out', tongue_side=0.12, tongue_out_len=0.22, tongue_out_w=0.08, tongue_out_t=0.022),
                        eyes=False, keep=ga_vkeep(0.60, 1.36, 1.02, 0.46),
                        acc=[('acc_shades2', dict(shape='heart', gx=0.18, gz=0.14, size=0.175, wrap=0.42, gap=0.055, frame='#FF3F8E',
                                                  lens='#FF7FC0', lens2='#FF7FC0', inset=0.74)),
                             ('acc_top_hat', dict()),
                             ('acc_sprinkles', dict(n=46, colors=('#FF5FA2', '#3FC5FF', '#FFE14D', '#7CF2B8', '#B48CFF', '#FF9A3C'), size=0.036, seed=13)),
                             ('acc_vest', dict()), ('acc_bow_tie', dict()),
                             ('acc_popsicle', dict(hand='R')), ('acc_swirl_pop', dict(hand='L'))])

CAST['Goldgod'] = ga_cast('Goldgod', 204, arm_l=ARM_FIST, eyes=False,
                          face=dict(m_w=0.27, m_h=0.26, teeth_n=7, tongue='in', m_tc=0.08),
                          ear=dict(pos=(0.06, 0.44, -0.16), dir=(0.18, 1.0, -0.10), L=0.52, W=0.17),
                          body=dict(torso_r=(0.48, 0.54, 0.49), curl_n=230),
                          acc=[('acc_pixel_shades', dict()),
                               ('acc_ram_horns', dict(color='#FFC84A', dark='#C88A1A', metal=0.85, rough=0.22)),
                               ('acc_curl_plume', dict(name='Flame hair', r=0.11, seed=41,
                                   palette=['#FFB41C', '#FFC845', '#F29A0E', '#FFD86A', '#E88A0A'], plumes=[
                                   ((0.20, 0.0, 1.0), [(0.04, 0.0, 0.22), (-0.04, 0.0, 0.46), (-0.16, 0.0, 0.62), (-0.30, 0.0, 0.64)], 1.6),
                                   ((0.30, 0.18, 0.92), [(0.04, 0.04, 0.16), (-0.02, 0.10, 0.32), (-0.12, 0.14, 0.42)], 1.25),
                                   ((0.30, -0.18, 0.92), [(0.04, -0.04, 0.16), (-0.02, -0.10, 0.32), (-0.12, -0.14, 0.42)], 1.25),
                                   ((0.05, 0.34, 0.94), [(0.0, 0.10, 0.20), (-0.08, 0.20, 0.38), (-0.18, 0.24, 0.46)], 1.2),
                                   ((0.05, -0.34, 0.94), [(0.0, -0.10, 0.20), (-0.08, -0.20, 0.38), (-0.18, -0.24, 0.46)], 1.2),
                                   ((-0.40, 0.0, 0.90), [(-0.12, 0.0, 0.18), (-0.28, 0.0, 0.32), (-0.40, 0.0, 0.36)], 1.25),
                                   ((-0.30, 0.30, 0.85), [(-0.10, 0.10, 0.16), (-0.22, 0.22, 0.26)], 1.0),
                                   ((-0.30, -0.30, 0.85), [(-0.10, -0.10, 0.16), (-0.22, -0.22, 0.26)], 1.0)])),
                               ('acc_flame_aura', dict(cols=('#FF5200', '#FF9500', '#FFD21A'), es=0.9))])

CAST['Frost'] = ga_cast('Frost', 205, arm_l=ARM_OUT, arm_r=w_mirror(ARM_OUT), eyes=False,
                        face=dict(m_w=0.22, m_h=0.12, teeth_n=6, tongue=None, m_tc=0.05),
                        body=dict(lift=0.06), keep=ga_closed_keep(0.56, 1.40),
                        acc=[('acc_beanie', dict(c0=0.50)),
                             ('acc_goggles', dict(gx=0.18, gz=0.13, R=0.125, r=0.03, gap=0.055, wrap=0.42, rim='#C9D2DC', lens='#2F7BFF',
                                                  strap='#FF8A1F', strap_z=0.14)),
                             ('acc_puffer', dict()), ('acc_snow_pants', dict()), ('acc_snowboard', dict())])

CAST['Bubble'] = ga_cast('Bubble', 206, arm_l=ARM_WAVE, arm_r=w_mirror(ARM_WAVE),
                         crown_pal=ga_pal('#A8EBC8'),
                         face=dict(m_w=0.25, m_h=0.24, teeth_n=6, tongue='in'),
                         eyes=dict(closed=('L', 'R')),
                         acc=[('acc_scarf', dict()), ('acc_leg_warmers', dict()), ('acc_big_bubble', dict())])

CAST['Pepper'] = ga_cast('Pepper', 207, iris='#E09A22', arm_l=ARM_SIDE_L, arm_r=w_mirror(ARM_OUT), dark_wool=True,
                         skin=dict(muzzle='#4E3A44', nose='#1E1418', lip='#7A3A44', earin='#E8879A', hoof='#2A1C1A', limb='#3A2A33', blush='#D8232F', blush_k=0.45),
                         face=dict(m_w=0.26, m_h=0.18, teeth_n=7, tongue='in', m_tilt=0.03),
                         eyes=dict(lid=0.34, lid_tilt=0.30, rim='#140C10'),
                         keep=ga_vkeep(0.60, 1.40, 1.18, 0.32),
                         acc=[('acc_curl_plume', dict(name='Hair', r=0.115, seed=57,
                                  palette=['#F6F1EA', '#FFFFFF', '#E6E0D8', '#FBF8F3'], plumes=[
                                  ((0.45, 0.10, 0.90), [(0.10, -0.04, 0.12), (0.08, -0.16, 0.22), (-0.04, -0.30, 0.24), (-0.18, -0.40, 0.14)], 1.55),
                                  ((0.32, 0.26, 0.95), [(0.06, -0.06, 0.14), (0.00, -0.18, 0.24), (-0.14, -0.28, 0.24)], 1.2),
                                  ((0.10, -0.30, 0.95), [(0.02, -0.10, 0.10), (-0.10, -0.22, 0.10), (-0.22, -0.30, 0.02)], 1.05)])),
                              ('acc_brows', dict(color='#D8232F', gz=0.30, tilt=0.46, L=0.27, r=0.05, off=0.085)),
                              ('acc_race_jacket', dict()), ('acc_race_pants', dict()), ('acc_helmet_held', dict(hand='L')),
                              ('acc_earring', dict(side='R'))])

CAST['Cotton'] = ga_cast('Cotton', 208, iris='#8A5426', arm_l=ARM_OUT, arm_r=w_mirror(ARM_OUT), crown=False, backwool=False,
                         face=dict(m_w=0.23, m_h=0.20, tongue='in'),
                         keep=ga_closed_keep(0.55, 1.40),
                         acc=[('acc_bob_hair', dict()), ('acc_headset', dict()), ('acc_flight_suit', dict()), ('acc_glider_wings', dict())])

CAST['Streak'] = ga_cast('Streak', 209, arm_l=ARM_BACK_L, arm_r=ARM_POKE_R, dark_wool=True, eyes=False,
                         face=dict(m_w=0.20, m_h=0.10, teeth_n=6, tongue=None, m_tilt=0.035),
                         keep=ga_closed_keep(0.55, 1.40),
                         acc=[('acc_locks', dict(color='#2C2C86', r=0.11, name='Hair', locks=[
                                  ((0.42, 0.0, 0.90), [(0.0, 0.0, 0.20), (-0.25, 0.0, 0.40), (-0.55, 0.0, 0.44), (-0.80, 0.0, 0.32)], 1.2),
                                  ((0.30, 0.26, 0.90), [(-0.05, 0.08, 0.18), (-0.30, 0.16, 0.30), (-0.62, 0.22, 0.24)], 1.0),
                                  ((0.30, -0.26, 0.90), [(-0.05, -0.08, 0.18), (-0.30, -0.16, 0.30), (-0.62, -0.22, 0.24)], 1.0),
                                  ((0.10, 0.38, 0.85), [(-0.10, 0.10, 0.12), (-0.40, 0.20, 0.18), (-0.64, 0.28, 0.08)], 0.8),
                                  ((0.10, -0.38, 0.85), [(-0.10, -0.10, 0.12), (-0.40, -0.20, 0.18), (-0.64, -0.28, 0.08)], 0.8)])),
                              ('acc_visor', dict(gz=0.13, h=0.22, gap=0.075)), ('acc_chrome_suit', dict())])

CAST['Mochi'] = ga_cast('Mochi', 210, arm_l=ARM_OUT, arm_r=w_mirror(ARM_UP), crown=False, backwool=False,
                        face=dict(m_dir=(1.0, 0.0, -0.66), m_w=0.12, m_h=0.05, m_tc=0.05, m_dip=0.03, m_depth=0.06, m_back=0.5,
                                  teeth_n=0, tongue=None),
                        eyes=dict(closed=('L',)),
                        keep=ga_overalls_keep(),
                        acc=[('ga_side_puffs', dict(at=((-0.10, 0.55, -0.05), (-0.10, -0.55, -0.05), (-0.60, 0.0, -0.10)), R=0.21)),
                             ('acc_race_helmet', dict()), ('acc_bubblegum', dict()),
                             ('acc_flower', dict(d=(-0.12, 0.82, 0.10), lift=0.30)),
                             ('acc_overalls', dict()), ('acc_flag', dict(hand='R'))])

GAME_DROP.update({'Goldgod': (' Aura ',), 'Frost': (' Snowboard', ' Board bindings'), 'Bubble': (' Bubble big', ' Bubbles small')})
GLB_KEEP = tuple(sorted(set(GLB_KEEP + (' Checker', ' Pixel shades', ' Pixel glare', ' Flag cloth'))))

# Parts cut apart where two materials meet before the game export slims the model
# (pilot -> name fragments). The decimator keeps an open border's line, so stripes and
# rings made of faces in two materials stay crisp instead of melting into blotches; it
# still thins the border itself, so the budget holds (same triangle count).
GLB_SPLIT = {}


def ga_split_borders(me):
    """Cut a mesh apart along every edge where two materials meet; returns the edge count."""
    bm = bmesh.new(); bm.from_mesh(me)
    es = [e for e in bm.edges if len(e.link_faces) == 2 and e.link_faces[0].material_index != e.link_faces[1].material_index]
    if es:
        bmesh.ops.split_edges(bm, edges=es)
        bm.to_mesh(me)
    bm.free()
    return len(es)


_g_dup_game_base = globals().get('_g_dup_game_base') or g_dup_game


def g_dup_game(N, dg, tmp_coll, drop=(), yaw=-math.pi/2):
    """The export's copy of a pilot (base g_dup_game), with the GLB_SPLIT parts cut at their material borders."""
    parts, pivot = _g_dup_game_base(N, dg, tmp_coll, drop, yaw)
    frags = GLB_SPLIT.get(N, ())
    for lst in parts.values():
        for o in lst:
            if frags and any(f in o.name + ' ' for f in frags):
                ga_split_borders(o.data)
    return parts, pivot


# ---- staging, shots and export

GAL_SPOT = (-0.6, 9.2, 0.16)


def ga_build(names=None, batch=1):
    out = {}
    for N in GAL_BATCH[batch]:
        if names and N not in names: continue
        t0 = time.time()
        C = CAST[N]; C['pos'] = GAL_SPOT; C['yaw'] = 0.0
        c_build_char(N, C)
        c_stage_ped(N, GAL_SPOT, w_mix(GAL_COL[N][0], '#FFFFFF', 0.35))
        out[N] = round(time.time() - t0, 1)
    ga_park()
    return out


def ga_is(o):
    nm = o.name
    for N in GAL:
        if nm == 'FFH C ' + N or nm.startswith('FFH C ' + N + ' ') or nm in ('FFH Stage Ped ' + N, 'FFH Stage Ped ring ' + N):
            return True
    return False


def ga_park():
    """Hide every gallery pilot so the starters' and the flock's lineups stay as they were."""
    for o in bpy.data.collections[CAST_COLL].objects:
        if ga_is(o):
            o.hide_render = True; o.hide_viewport = True


# The stage lights aim at the middle of the lineup, so a gallery pilot steps there for its pictures.
GA_SHOT_SPOT = (-0.6, 0.0)


def ga_offset(N, dx, dy):
    root = bpy.data.objects['FFH C ' + N + ' root']
    root.location.x += dx; root.location.y += dy
    for nm in ('FFH Stage Ped ' + N, 'FFH Stage Ped ring ' + N):
        o = bpy.data.objects.get(nm)
        if o is not None:
            o.location.x += dx; o.location.y += dy


def ga_to_spot(N):
    root = bpy.data.objects['FFH C ' + N + ' root']
    d = (GA_SHOT_SPOT[0] - root.location.x, GA_SHOT_SPOT[1] - root.location.y)
    ga_offset(N, *d)
    return d


def ga_shot(N, fname, side=0.0, zc=1.55, dist=6.4, lens=60.0, pct=40, samples=32, fstop=4.0):
    sc = bpy.data.scenes[CAST_SCN]
    d = (0.0, 0.0)
    try:
        c_portrait_solo(N)
        d = ga_to_spot(N)
        cam = c_portrait_cam(N, dist=dist, lens=lens, zc=zc, fstop=fstop, side=side)
        return c_render(sc, fname, pct=pct, samples=samples, cam=cam.name, res=(1080, 1350))
    finally:
        ga_offset(N, -d[0], -d[1])
        c_stage_show_all(); ga_park()
        sc.camera = bpy.data.objects['FFH Cam Lineup']


def ga_shots(names, tag='t', sides=(0.0, 0.62), pct=40, samples=24):
    out = {}
    for N in names:
        for k, sd in enumerate(sides):
            out['%s %d' % (N, k)] = ga_shot(N, 'ga-%s-%s-%d.png' % (tag, GAL[N], k), side=sd, pct=pct, samples=samples, zc=GA_ZC.get(N, 1.45), dist=7.2, lens=55.0)['secs']
    return out


GA_ZC = {}
GA_PZ = {}


def ga_portraits(names, ver='v1', samples=128, pct=100):
    sc = bpy.data.scenes[CAST_SCN]
    out = {}
    for N in names:
        d = (0.0, 0.0)
        try:
            c_portrait_solo(N)
            d = ga_to_spot(N)
            cam = c_portrait_cam(N, dist=6.0, lens=72.0, fstop=2.0, zc=GA_PZ.get(N, 1.62))
            out[N] = c_render(sc, 'fleecefall-portrait-%s-%s.png' % (GAL[N], ver), pct=pct, samples=samples, cam=cam.name, res=(1080, 1350))['secs']
        finally:
            ga_offset(N, -d[0], -d[1])
            c_stage_show_all(); ga_park()
            sc.camera = bpy.data.objects['FFH Cam Lineup']
    return out


def ga_export(names, target_tris=16000):
    out = {}
    for N in names:
        c_portrait_solo(N)
        try:
            info = g_export_game(N, target_tris=target_tris)
        finally:
            c_stage_show_all(); ga_park()
        src = os.path.join(GLB_DIR, info['file'])
        dst = os.path.join(GLB_DIR, 'fleecefall-%s-game.glb' % GAL[N])
        if os.path.abspath(src) != os.path.abspath(dst):
            if os.path.exists(dst): os.remove(dst)
            os.replace(src, dst)
        info['file'] = os.path.basename(dst)
        out[N] = info
    return out
