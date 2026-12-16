
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

F2 = dict(
    nu=176, nv=128,
    m_dir=(1.0, 0.0, -0.52), m_axis_blend=0.5,
    m_w=0.27, m_tc=0.075, m_dip=0.03, m_h=0.25, m_exp=0.6,
    m_depth=0.30, m_back=0.30,
    cheek_amp=0.035, cheek_sig=0.11, cheek_up=0.075, cheek_out=0.02,
    lip_top=0.015, lip_bot=0.024, lip_corner=0.010, lip_in=0.40, lip_sink=0.30,
    teeth_n=8, teeth_u=0.72, tooth_h=0.078, tooth_t=0.036, tooth_hide=0.026, tooth_back=0.020,
    fang_u=0.87, fang_len=0.12, fang_r=0.030,
    gum_r=0.030, gum_back=0.050,
    tongue=(0.20, 0.15, 0.062), tongue_up=0.0, tongue_gap=0.012,
    nose_dir=(1.0, 0.0, -0.10), nose_h=(0.050, 0.098, 0.062), nose_emb=0.45,
)

def f2_dir(th, ph):
    s = math.sin(th)
    return Vector((s*math.cos(ph), s*math.sin(ph), math.cos(th)))

def f2_sample(me, nu, nv, mouth_idx=1, iters=1500):
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    mats = [f.material_index for f in bm.faces]
    bvh = BVHTree.FromBMesh(bm); bm.free()
    R = [[None]*nu for _ in range(nv+1)]
    miss = []
    for j in range(nv+1):
        th = math.pi*j/nv
        for i in range(nu):
            d = f2_dir(th, 2*math.pi*i/nu)
            loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
            if loc is None or mats[idx] == mouth_idx:
                miss.append((j, i))
            else:
                R[j][i] = loc.length
    known = [v for row in R for v in row if v is not None]
    mean = sum(known)/len(known)
    for j, i in miss:
        R[j][i] = mean
    w = 1.85
    for it in range(iters):
        for j, i in miss:
            nb = [R[j][(i-1) % nu], R[j][(i+1) % nu]]
            if j > 0: nb.append(R[j-1][i])
            if j < nv: nb.append(R[j+1][i])
            R[j][i] += w*(sum(nb)/len(nb) - R[j][i])
    return R, len(miss)

def f2_head_bm(R, nu, nv):
    bm = bmesh.new()
    top = bm.verts.new(Vector((0, 0, sum(R[0])/nu)))
    rows = []
    for j in range(1, nv):
        th = math.pi*j/nv
        rows.append([bm.verts.new(f2_dir(th, 2*math.pi*i/nu)*R[j][i]) for i in range(nu)])
    bot = bm.verts.new(Vector((0, 0, -sum(R[nv])/nu)))
    for i in range(nu):
        i2 = (i+1) % nu
        bm.faces.new((top, rows[0][i], rows[0][i2]))
        for r in range(len(rows)-1):
            A, B = rows[r], rows[r+1]
            bm.faces.new((A[i], B[i], B[i2], A[i2]))
        bm.faces.new((bot, rows[-1][i2], rows[-1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm

def f2_bumps(bm, bumps):
    for v in bm.verts:
        r = v.co.length
        if r < 1e-6: continue
        d = v.co/r
        add = 0.0
        for c, A, s in bumps:
            ang = math.acos(max(-1.0, min(1.0, d.dot(c))))
            add += A*math.exp(-(ang*ang)/(2*s*s))
        v.co = d*(r+add)

def f2_frame(bvh, P):
    md = Vector(P['m_dir']).normalized()
    loc, nrm, idx, dist = bvh.ray_cast(md*3.0, -md, 6.0)
    n = nrm.normalized()
    if n.dot(md) < 0: n = -n
    a = (md*(1-P['m_axis_blend']) + n*P['m_axis_blend']).normalized()
    yv = Vector((0, 1, 0)); yv = (yv - a*yv.dot(a)).normalized()
    zv = a.cross(yv).normalized()
    return loc, a, yv, zv

def f2_ttop(P, u):
    return P['m_tc'] - P['m_dip']*(1-u*u)

def f2_tbot(P, u):
    return f2_ttop(P, u) - P['m_h']*max(0.0, 1-u*u)**P['m_exp']

def f2_outline(P, N=128):
    W = P['m_w']; half = N//2; pts = []
    for k in range(half):
        u = -math.cos(math.pi*k/half)
        pts.append((u*W, f2_ttop(P, u), 'top', u))
    for k in range(half):
        u = math.cos(math.pi*k/half)
        pts.append((u*W, f2_tbot(P, u), 'bot', u))
    return pts

def f2_proj(bvh, F, P, u, part):
    Mc, a, yv, zv = F
    t = f2_ttop(P, u) if part == 'top' else f2_tbot(P, u)
    o = Mc + yv*(u*P['m_w']) + zv*t + a*1.5
    loc, nrm, idx, dist = bvh.ray_cast(o, -a, 4.0)
    if loc is None:
        return Mc + yv*(u*P['m_w']) + zv*t, a.copy()
    n = nrm.normalized()
    if n.dot(a) < 0: n = -n
    return loc, n

def f2_cutter_bm(bvh, F, P, outline):
    Mc, a, yv, zv = F
    D = P['m_depth']; back = P['m_back']
    tcen = sum(p[1] for p in outline)/len(outline)
    S = []
    for (s, t, part, u) in outline:
        p, n = f2_proj(bvh, F, P, u, part)
        S.append(p)
    dep0 = [(p-Mc).dot(a) for p in S]
    bm = bmesh.new(); rings = []
    levels = [('out', 0.45)] + [('in', 0.012 + (D-0.012)*L/12.0) for L in range(13)]
    for kind, d in levels:
        ring = []
        for k, (s, t, part, u) in enumerate(outline):
            if kind == 'out':
                p = S[k] + a*d
            else:
                f = d/D
                sc = math.sqrt(max(0.0, 1-f*f))*(1-back) + back
                p = Mc + yv*(s*sc) + zv*(tcen + (t-tcen)*sc) + a*(dep0[k]-d)
            ring.append(bm.verts.new(p))
        rings.append(ring)
    n = len(outline)
    for r in range(len(rings)-1):
        A, B = rings[r], rings[r+1]
        for k in range(n):
            bm.faces.new((A[k], A[(k+1) % n], B[(k+1) % n], B[k]))
    bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return bm, tcen

def f2_lip_loop(me, face_idx=0, mouth_idx=1):
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    adj = {}
    for e in bm.edges:
        if len(e.link_faces) != 2: continue
        ms = {f.material_index for f in e.link_faces}
        if ms == {face_idx, mouth_idx}:
            a, b = e.verts[0].index, e.verts[1].index
            adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
    co = {i: bm.verts[i].co.copy() for i in adj}
    bm.free()
    loops = []; seen = set()
    for s in adj:
        if s in seen: continue
        loop = [s]; seen.add(s); prev, cur = None, s
        while True:
            nxt = [x for x in adj[cur] if x != prev and x not in seen]
            if not nxt: break
            prev, cur = cur, nxt[0]; loop.append(cur); seen.add(cur)
        loops.append(loop)
    loops.sort(key=len, reverse=True)
    return [co[i] for i in loops[0]], [len(l) for l in loops[:6]]

def f2_resample(pts, n, closed=True):
    m = len(pts); L = [0.0]
    segs = m if closed else m-1
    for k in range(segs):
        L.append(L[-1] + (pts[(k+1) % m]-pts[k]).length)
    total = L[-1]; out = []; seg = 0
    cnt = n if closed else n
    for q in range(cnt):
        target = total*q/(n if closed else (n-1))
        while seg < segs-1 and L[seg+1] < target: seg += 1
        f = (target-L[seg])/max(1e-9, L[seg+1]-L[seg])
        out.append(pts[seg].lerp(pts[(seg+1) % m], min(1.0, max(0.0, f))))
    return out

def f2_smooth_closed(pts, it=2, k=0.5):
    n = len(pts)
    for _ in range(it):
        pts = [pts[i]*(1-k) + (pts[i-1]+pts[(i+1) % n])*(k*0.5) for i in range(n)]
    return pts

def f2_sweep(bm, pts, radii, ring=16, closed=False, caps=True):
    n = len(pts)
    T = []
    for i in range(n):
        if closed:
            t = pts[(i+1) % n]-pts[i-1]
        else:
            t = pts[min(n-1, i+1)]-pts[max(0, i-1)]
        T.append(t.normalized())
    a = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((1, 0, 0))
    N = [(a - T[0]*a.dot(T[0])).normalized()]
    for i in range(1, n):
        v = N[-1] - T[i]*N[-1].dot(T[i])
        N.append(v.normalized())
    ang = 0.0
    if closed:
        v = N[-1] - T[0]*N[-1].dot(T[0]); v.normalize()
        ang = math.atan2(T[0].dot(v.cross(N[0])), v.dot(N[0]))
    rings = []
    for i in range(n):
        tw = ang*i/n if closed else 0.0
        Bi = T[i].cross(N[i])
        Nr = N[i]*math.cos(tw) + Bi*math.sin(tw)
        Br = T[i].cross(Nr)
        r = radii[i]
        rings.append([bm.verts.new(pts[i] + (Nr*math.cos(2*math.pi*k/ring) + Br*math.sin(2*math.pi*k/ring))*r) for k in range(ring)])
    segs = n if closed else n-1
    new_faces = []
    for i in range(segs):
        A, B = rings[i], rings[(i+1) % n]
        for k in range(ring):
            new_faces.append(bm.faces.new((A[k], A[(k+1) % ring], B[(k+1) % ring], B[k])))
    if not closed and caps:
        c0 = bm.verts.new(pts[0] - T[0]*radii[0]*0.4)
        c1 = bm.verts.new(pts[-1] + T[-1]*radii[-1]*0.4)
        for k in range(ring):
            new_faces.append(bm.faces.new((c0, rings[0][(k+1) % ring], rings[0][k])))
            new_faces.append(bm.faces.new((c1, rings[-1][k], rings[-1][(k+1) % ring])))
    return new_faces

def f2_superell(bm, C, X, Y, Z, h, e=(0.85, 0.45, 0.55), seg=24, rings=16):
    r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    for v in r['verts']:
        x, y, z = v.co
        x = math.copysign(abs(x)**e[0], x); y = math.copysign(abs(y)**e[1], y); z = math.copysign(abs(z)**e[2], z)
        v.co = C + X*(x*h[0]) + Y*(y*h[1]) + Z*(z*h[2])
    return r['verts']

def f2_mat(name, hexc, rough=0.5, sss=0.0, sss_r=(1.0, 0.4, 0.3), sss_s=0.02, coat=0.0, coat_r=0.1, sheen=0.0, spec=0.5):
    col4 = globals()['col4']
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b is None:
        nt.nodes.clear()
        b = nt.nodes.new('ShaderNodeBsdfPrincipled')
        o = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(b.outputs[0], o.inputs[0])
    if not b.inputs['Base Color'].is_linked:
        b.inputs['Base Color'].default_value = col4(hexc)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = sss_r
    b.inputs['Subsurface Scale'].default_value = sss_s
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = coat_r
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Specular IOR Level'].default_value = spec
    m.diffuse_color = col4(hexc)
    return m

def f2_sock(socks, name, typ):
    for s in socks:
        if s.name == name and s.type == typ:
            return s
    return None

def f2_mouth_mat():
    col4 = globals()['col4']
    m = f2_mat('FFH GS Mouth', '#5A0C1C', rough=0.5, sss=0.0)
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    if 'F2 AO' not in nt.nodes:
        ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.name = 'F2 AO'
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.name = 'F2 AOmap'
        rp = nt.nodes.new('ShaderNodeValToRGB'); rp.name = 'F2 AOramp'
        nt.links.new(ao.outputs['AO'], mr.inputs['Value'])
        nt.links.new(mr.outputs['Result'], rp.inputs['Fac'])
        nt.links.new(rp.outputs['Color'], b.inputs['Base Color'])
    ao = nt.nodes['F2 AO']; mr = nt.nodes['F2 AOmap']; rp = nt.nodes['F2 AOramp']
    ao.samples = 16; ao.inputs['Distance'].default_value = 0.16
    mr.inputs['From Min'].default_value = 0.10; mr.inputs['From Max'].default_value = 0.85
    rp.color_ramp.elements[0].color = col4('#1A0207'); rp.color_ramp.elements[1].color = col4('#A3283C')
    return m

def f2_face_mat():
    col4 = globals()['col4']
    m = bpy.data.materials['FFH GS Face']
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    if 'F2 blush' not in nt.nodes:
        src = nt.nodes['Color Ramp'].outputs['Color']
        attr = nt.nodes.new('ShaderNodeAttribute'); attr.name = 'F2 attr'; attr.attribute_name = 'fx'; attr.attribute_type = 'GEOMETRY'
        sep = nt.nodes.new('ShaderNodeSeparateColor'); sep.name = 'F2 sep'
        mul = nt.nodes.new('ShaderNodeMath'); mul.name = 'F2 blushk'; mul.operation = 'MULTIPLY'
        mix = nt.nodes.new('ShaderNodeMix'); mix.name = 'F2 blush'; mix.data_type = 'RGBA'; mix.blend_type = 'MIX'
        ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.name = 'F2 AO'
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.name = 'F2 AOmap'
        mix2 = nt.nodes.new('ShaderNodeMix'); mix2.name = 'F2 AOmul'; mix2.data_type = 'RGBA'; mix2.blend_type = 'MULTIPLY'
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.name = 'F2 fur'
        bp = nt.nodes.new('ShaderNodeBump'); bp.name = 'F2 bump'
        tc = nt.nodes['Texture Coordinate']
        nt.links.new(attr.outputs['Color'], sep.inputs['Color'])
        nt.links.new(sep.outputs['Red'], mul.inputs[0])
        nt.links.new(mul.outputs[0], f2_sock(mix.inputs, 'Factor', 'VALUE'))
        nt.links.new(src, f2_sock(mix.inputs, 'A', 'RGBA'))
        nt.links.new(ao.outputs['AO'], mr.inputs['Value'])
        nt.links.new(f2_sock(mix.outputs, 'Result', 'RGBA'), f2_sock(mix2.inputs, 'A', 'RGBA'))
        nt.links.new(mr.outputs['Result'], f2_sock(mix2.inputs, 'B', 'RGBA'))
        nt.links.new(f2_sock(mix2.outputs, 'Result', 'RGBA'), b.inputs['Base Color'])
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        nt.links.new(nz.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    n = nt.nodes
    n['F2 blushk'].inputs[1].default_value = 0.55
    f2_sock(n['F2 blush'].inputs, 'B', 'RGBA').default_value = col4('#F39AA2')
    f2_sock(n['F2 AOmul'].inputs, 'Factor', 'VALUE').default_value = 1.0
    n['F2 AO'].samples = 8; n['F2 AO'].inputs['Distance'].default_value = 0.06
    mr = n['F2 AOmap']
    mr.inputs['From Min'].default_value = 0.25; mr.inputs['From Max'].default_value = 1.0
    mr.inputs['To Min'].default_value = 0.62; mr.inputs['To Max'].default_value = 1.0
    n['F2 fur'].inputs['Scale'].default_value = 150.0
    n['F2 fur'].inputs['Detail'].default_value = 4.0
    n['F2 bump'].inputs['Strength'].default_value = 0.10
    n['F2 bump'].inputs['Distance'].default_value = 0.002
    b.inputs['Sheen Weight'].default_value = 0.45
    b.inputs['Sheen Roughness'].default_value = 0.45
    b.inputs['Subsurface Weight'].default_value = 0.18
    return m

def f2_obj(name, bm, mats, parent, coll, smooth=True):
    old = bpy.data.objects.get(name)
    if old:
        me_old = old.data
        bpy.data.objects.remove(old, do_unlink=True)
        if me_old is not None and me_old.users == 0:
            bpy.data.meshes.remove(me_old)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    for m in mats:
        me.materials.append(m)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    o = bpy.data.objects.new(name, me)
    coll.objects.link(o)
    o.parent = parent
    o.matrix_parent_inverse = Matrix.Identity(4)
    return o

def f2_kill(name):
    o = bpy.data.objects.get(name)
    if o:
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if me is not None and getattr(me, 'users', 1) == 0:
            bpy.data.meshes.remove(me)

def f2_get_R(P):
    key = (P['nu'], P['nv'])
    cache = globals().get('F2_R')
    if cache and cache[0] == key:
        return cache[1]
    src = bpy.data.meshes.get('FFH GS Head orig')
    if src is None:
        o = bpy.data.objects['FFH GS Head']
        src = o.data.copy(); src.name = 'FFH GS Head orig'; src.use_fake_user = True
    R, nmiss = f2_sample(src, P['nu'], P['nv'])
    globals()['F2_R'] = (key, R, nmiss)
    return R

def build_face2(P=None):
    P = dict(F2, **(P or {}))
    info = {}
    H = bpy.data.objects['FFH GS head']
    coll = bpy.data.collections['FFH GodSheep scene']
    R = f2_get_R(P)
    if isinstance(R, tuple): R = R
    nu, nv = P['nu'], P['nv']
    # 1. uncut head + frame from un-bumped surface
    bm0 = f2_head_bm(R, nu, nv)
    bvh0 = BVHTree.FromBMesh(bm0)
    F0 = f2_frame(bvh0, P)
    Mc0, a0, yv0, zv0 = F0
    # cheek bump centres: above/outside the mouth corners
    bumps = []
    for sgn in (-1, 1):
        pc, nc = f2_proj(bvh0, F0, P, sgn*1.0, 'top')
        c = (pc + zv0*P['cheek_up'] + yv0*(sgn*P['cheek_out'])).normalized()
        bumps.append((c, P['cheek_amp'], P['cheek_sig']))
    f2_bumps(bm0, bumps)
    bvh = BVHTree.FromBMesh(bm0)
    F = f2_frame(bvh, P)
    Mc, a, yv, zv = F
    info['Mc'] = [round(x, 3) for x in Mc]; info['a'] = [round(x, 3) for x in a]; info['zv'] = [round(x, 3) for x in zv]
    # blush weights per vertex (stored after boolean via nearest lookup)
    cheek_pts = []
    for sgn in (-1, 1):
        pc, nc = f2_proj(bvh, F, P, sgn*1.0, 'top')
        cheek_pts.append(pc + zv*P['cheek_up']*0.9 + yv*(sgn*P['cheek_out']) + nc*0.01)
    # 2. head object
    old_head = bpy.data.objects.get('FFH GS Head')
    if old_head is not None and bpy.data.meshes.get('FFH GS Head orig') is None:
        cp = old_head.data.copy(); cp.name = 'FFH GS Head orig'; cp.use_fake_user = True
    m_face = f2_face_mat()
    m_mouth = f2_mouth_mat()
    head = f2_obj('FFH GS Head', bm0, [m_face, m_mouth], H, coll)
    # 3. cutter + boolean
    outline = f2_outline(P)
    cbm, tcen = f2_cutter_bm(bvh, F, P, outline)
    cut = f2_obj('FFH GS MouthCutter', cbm, [m_mouth], H, coll, smooth=False)
    cut.hide_render = True; cut.display_type = 'WIRE'
    mod = head.modifiers.new('F2 mouth', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'; mod.object = cut
    mod.material_mode = 'TRANSFER'
    globals()['apply_mods'](head)
    f2_kill('FFH GS MouthCutter')
    me = head.data
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    try:
        me.set_sharp_from_angle(angle=math.radians(50))
    except Exception as ex:
        info['sharp_err'] = str(ex)
    info['head_mats'] = [m.name for m in me.materials]
    info['head_counts'] = [len(me.vertices), len(me.polygons)]
    # blush/muzzle attribute
    try:
        ca = me.color_attributes.get('fx') or me.color_attributes.new('fx', 'FLOAT_COLOR', 'POINT')
        cols = []
        for v in me.vertices:
            w = 0.0
            for cp in cheek_pts:
                d2 = (v.co - cp).length_squared
                w += math.exp(-d2/(2*P['blush_sig']**2))
            cols += [min(1.0, w), 0.0, 0.0, 1.0]
        ca.data.foreach_set('color', cols)
    except Exception as ex:
        info['attr_err'] = str(ex)
    # 4. lip loop
    mi_face = 0; mi_mouth = 1
    for i, m in enumerate(me.materials):
        if m == m_face: mi_face = i
        if m == m_mouth: mi_mouth = i
    loop, lens = f2_lip_loop(me, mi_face, mi_mouth)
    info['lip_loops'] = lens
    lp = f2_resample(loop, 160)
    lp = f2_smooth_closed(lp, 2, 0.5)
    cen = sum(lp, Vector())/len(lp)
    radii = []; centers = []
    W = P['m_w']
    for i, p in enumerate(lp):
        loc, nrm, idx, dist = bvh.find_nearest(p)
        n = nrm.normalized() if nrm is not None else a.copy()
        if n.dot(p) < 0: n = -n
        T = (lp[(i+1) % len(lp)] - lp[i-1]).normalized()
        h = n.cross(T)
        if h.dot(cen - p) < 0: h = -h
        h = (h - n*h.dot(n)).normalized()
        s = (p - Mc).dot(yv); t = (p - Mc).dot(zv)
        u = max(-1.0, min(1.0, s/W))
        tmid = 0.5*(f2_ttop(P, u) + f2_tbot(P, u))
        top = t > tmid
        rr = P['lip_top'] if top else P['lip_bot']
        r = P['lip_corner'] + (rr - P['lip_corner'])*math.sqrt(max(0.0, 1-u*u))
        radii.append(r); centers.append((p, n, h))
    nR = len(radii)
    radii = [sum(radii[(i+k) % nR] for k in range(-3, 4))/7.0 for i in range(nR)]
    tube_pts = [p + h*(r*P['lip_in']) - n*(r*P['lip_sink']) for (p, n, h), r in zip(centers, radii)]
    lbm = bmesh.new()
    f2_sweep(lbm, tube_pts, radii, ring=18, closed=True)
    bmesh.ops.recalc_face_normals(lbm, faces=lbm.faces[:])
    m_lip = f2_mat('FFH GS Lip', P['lip_col'], rough=0.42, sss=0.25, sss_r=(1.0, 0.35, 0.25), sss_s=0.02, sheen=0.25, coat=0.15)
    f2_obj('FFH GS Lip', lbm, [m_lip], H, coll)
    # 5. teeth along the top lip
    us = [-P['teeth_u'] + 2*P['teeth_u']*k/199 for k in range(200)]
    tops = [f2_proj(bvh, F, P, u, 'top')[0] for u in us]
    arc = [0.0]
    for k in range(1, 200):
        arc.append(arc[-1] + (tops[k]-tops[k-1]).length)
    Ltot = arc[-1]
    def u_at(sarc):
        for k in range(1, 200):
            if arc[k] >= sarc:
                f = (sarc-arc[k-1])/max(1e-9, arc[k]-arc[k-1])
                return us[k-1] + (us[k]-us[k-1])*f
        return us[-1]
    tbm = bmesh.new()
    rnd = random.Random(7)
    nT = P['teeth_n']; wT = Ltot/nT
    for i in range(nT):
        u = u_at((i+0.5)*wT)
        p, n = f2_proj(bvh, F, P, u, 'top')
        down = (-zv) - n*((-zv).dot(n)); down.normalize()
        side = down.cross(n).normalized()
        kk = abs(i-(nT-1)/2.0)/((nT-1)/2.0)
        fh = P['tooth_c'] - P['tooth_fall']*kk**1.5
        th = P['tooth_h']*fh*(1 + rnd.uniform(-0.012, 0.012))
        rl = P['lip_corner'] + (P['lip_top']-P['lip_corner'])*math.sqrt(max(0.0, 1-u*u))
        root = p + down*(rl*P['lip_in']) - n*(P['tooth_back'] + P['tooth_t']*0.5)
        C = root + down*(th*0.5 - P['tooth_hide'])
        ang = rnd.uniform(-0.015, 0.015)
        X = n; Y = side*math.cos(ang) + down*math.sin(ang); Z = X.cross(Y).normalized()
        if Z.dot(-down) < 0: Z = -Z
        f2_superell(tbm, C, X, Y, Z, (P['tooth_t']*0.5, wT*P['tooth_wk'], th*0.5), e=P['tooth_e'])
    bmesh.ops.recalc_face_normals(tbm, faces=tbm.faces[:])
    m_teeth = f2_mat('FFH GS Teeth', P['teeth_col'], rough=0.16, sss=0.12, sss_r=(1.0, 0.8, 0.6), sss_s=0.015, coat=0.6, coat_r=0.05, spec=0.6)
    f2_obj('FFH GS Teeth', tbm, [m_teeth], H, coll)
    # 6. fangs
    fbm = bmesh.new()
    for sgn in (-1, 1):
        u = sgn*P['fang_u']
        p, n = f2_proj(bvh, F, P, u, 'top')
        down = (-zv) - n*((-zv).dot(n)); down.normalize()
        rl = P['lip_corner'] + (P['lip_top']-P['lip_corner'])*math.sqrt(max(0.0, 1-u*u))
        root = p + down*(rl*P['lip_in']) - n*(P['tooth_back'] + P['fang_r'])
        inward = -yv*sgn
        path = []; rad = []
        for k in range(14):
            t = k/13.0
            q = root + down*(-0.035 + (P['fang_len']+0.035)*t) - n*(0.025*t*t) + inward*(0.014*t)
            path.append(q)
            rad.append(P['fang_r']*(1-t)**0.9 + 0.0025)
        f2_sweep(fbm, path, rad, ring=16, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(fbm, faces=fbm.faces[:])
    f2_obj('FFH GS Fangs', fbm, [m_teeth], H, coll)
    # 7. gum
    gbm = bmesh.new()
    gp = []; gr = []
    for k in range(48):
        u = -0.96 + 1.92*k/47
        p, n = f2_proj(bvh, F, P, u, 'top')
        down = (-zv) - n*((-zv).dot(n)); down.normalize()
        gp.append(p - n*P['gum_back'] + down*0.004)
        gr.append(P['gum_r']*(0.65 + 0.35*math.sqrt(max(0.0, 1-u*u))))
    f2_sweep(gbm, gp, gr, ring=14, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(gbm, faces=gbm.faces[:])
    m_gum = f2_mat('FFH GS Gum', '#D9506A', rough=0.35, sss=0.3, sss_r=(1.0, 0.3, 0.25), sss_s=0.02, coat=0.35, coat_r=0.12)
    f2_obj('FFH GS Gum', gbm, [m_gum], H, coll)
    # 8. tongue
    pb, nb = f2_proj(bvh, F, P, 0.0, 'bot')
    dep_b = (pb - Mc).dot(a)
    Tw, Tl, Th = P['tongue']
    tcen_v = f2_tbot(P, 0.0) + Th*0.95 + P['tongue_up']
    TC = Mc + zv*tcen_v + a*(dep_b - P['tongue_gap'] - Tl)
    tgbm = bmesh.new()
    r = bmesh.ops.create_uvsphere(tgbm, u_segments=40, v_segments=24, radius=1.0)
    for v in r['verts']:
        x, y, z = v.co
        if z < 0: z *= 0.55
        z -= 0.30*math.exp(-(x/0.16)**2)*max(0.0, z)**0.8
        z += 0.20*max(0.0, y)**2
        x *= 1.0 + 0.10*y
        v.co = TC + yv*(x*Tw) + a*(y*Tl) + zv*(z*Th)
    bmesh.ops.recalc_face_normals(tgbm, faces=tgbm.faces[:])
    m_tongue = f2_mat('FFH GS Tongue', P['tongue_col'], rough=0.30, sss=0.35, sss_r=(1.0, 0.3, 0.25), sss_s=0.03, coat=0.4, coat_r=0.15)
    f2_obj('FFH GS Tongue', tgbm, [m_tongue], H, coll)
    # 9. nose (heart)
    nd = Vector(P['nose_dir']).normalized()
    loc, nrm, idx, dist = bvh.ray_cast(nd*3.0, -nd, 6.0)
    nn = nrm.normalized()
    if nn.dot(nd) < 0: nn = -nn
    X = (nn*0.6 + nd*0.4).normalized()
    Y = Vector((0, 1, 0)); Y = (Y - X*Y.dot(X)).normalized()
    Z = X.cross(Y).normalized()
    hx, hy, hz = P['nose_h']
    NC = loc + X*(hx*P['nose_emb'])
    nbm = bmesh.new()
    r = bmesh.ops.create_uvsphere(nbm, u_segments=48, v_segments=32, radius=1.0)
    for v in r['verts']:
        x, y, z = v.co
        taper = 0.42 + 0.58*min(1.0, max(0.0, (z+1.0)/1.6))**0.8
        y *= taper
        z -= 0.22*math.exp(-(y/0.22)**2)*max(0.0, z)**2
        if x > 0:
            for sy in (-1, 1):
                d2 = ((y - sy*0.38)/1.25)**2 + (z + 0.36)**2
                x -= P['nostril_k']*math.exp(-d2/P['nostril_s'])*x
        v.co = NC + X*(x*hx) + Y*(y*hy) + Z*(z*hz)
    bmesh.ops.recalc_face_normals(nbm, faces=nbm.faces[:])
    m_nose = f2_mat('FFH GS Nose2', P['nose_col'], rough=0.30, sss=0.0, coat=0.75, coat_r=0.06, spec=0.55)
    f2_obj('FFH GS Nose', nbm, [m_nose], H, coll)
    info['nose_c'] = [round(x, 3) for x in NC]
    info['top_lip_c'] = [round(x, 3) for x in f2_proj(bvh, F, P, 0.0, 'top')[0]]
    info['bot_lip_c'] = [round(x, 3) for x in pb]
    info['corner'] = [round(x, 3) for x in f2_proj(bvh, F, P, 1.0, 'top')[0]]
    f2_philtrum(P, NC, Z, hz, f2_proj(bvh, F, P, 0.0, 'top')[0])
    return info

# ---- patch 1

def f2_signed_volume(bm):
    vol = 0.0
    for f in bm.faces:
        vs = [v.co for v in f.verts]
        for k in range(1, len(vs)-1):
            vol += vs[0].dot(vs[k].cross(vs[k+1]))/6.0
    return vol

def f2_fix_orient(bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if f2_signed_volume(bm) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])

def f2_cutter_bm(bvh, F, P, outline):
    Mc, a, yv, zv = F
    D = P['m_depth']; back = P['m_back']
    tcen = sum(p[1] for p in outline)/len(outline)
    S = []
    for (s, t, part, u) in outline:
        p, n = f2_proj(bvh, F, P, u, part)
        S.append(p)
    dep0 = [(p-Mc).dot(a) for p in S]
    dep_c = max(dep0)
    bm = bmesh.new(); rings = []
    NL = 14
    levels = [('out', 0.45)] + [('in', L/float(NL)) for L in range(NL+1)]
    for kind, f in levels:
        ring = []
        for k, (s, t, part, u) in enumerate(outline):
            if kind == 'out':
                p = Mc + yv*s + zv*t + a*(dep_c + 0.30)
            else:
                ff = 0.04 + 0.96*f
                sc = math.sqrt(max(0.0, 1-ff*ff))*(1-back) + back
                base = dep0[k] + (dep_c - dep0[k])*(ff*ff)
                p = Mc + yv*(s*sc) + zv*(tcen + (t-tcen)*sc) + a*(base - D*ff)
            ring.append(bm.verts.new(p))
        rings.append(ring)
    n = len(outline)
    for r in range(len(rings)-1):
        A, B = rings[r], rings[r+1]
        for k in range(n):
            bm.faces.new((A[k], A[(k+1) % n], B[(k+1) % n], B[k]))
    bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    f2_fix_orient(bm)
    return bm, tcen

# ---- patch 2

F2.update(dict(
    m_dir=(1.0, 0.0, -0.47), m_axis_blend=0.35,
    m_w=0.28, m_tc=0.08, m_dip=0.03, m_h=0.25,
    tooth_h=0.105, tooth_hide=0.030, tooth_back=0.010, tooth_t=0.040, tooth_wk=0.50, teeth_u=0.70,
    fang_u=0.86, fang_len=0.13, fang_r=0.033,
    cheek_amp=0.05, cheek_sig=0.12, cheek_up=0.09, cheek_out=0.03, blush_sig=0.09,
    lip_col='#D98E88', tongue_col='#E9536F', nose_col='#4A2418', teeth_col='#FFF6E8',
    nose_dir=(1.0, 0.0, -0.13), nose_h=(0.056, 0.112, 0.072),
    ph_w=0.0065, ph_depth=7.0, ph_dark=0.45, ph_col='#C27C76',
))

def f2_philtrum(P, NC, Z, hz, ptop):
    col4 = globals()['col4']
    m = bpy.data.materials['FFH GS Face']
    nt = m.node_tree; n = nt.nodes
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    z_n = (NC - Z*hz*0.75).z
    z_l = ptop.z + 0.010
    if 'F2 ph sep' not in n:
        tc = n['Texture Coordinate']
        sep = n.new('ShaderNodeSeparateXYZ'); sep.name = 'F2 ph sep'
        ab = n.new('ShaderNodeMath'); ab.name = 'F2 ph abs'; ab.operation = 'ABSOLUTE'
        my = n.new('ShaderNodeMapRange'); my.name = 'F2 ph y'
        mz1 = n.new('ShaderNodeMapRange'); mz1.name = 'F2 ph z1'
        mz2 = n.new('ShaderNodeMapRange'); mz2.name = 'F2 ph z2'
        mx = n.new('ShaderNodeMapRange'); mx.name = 'F2 ph x'
        m1 = n.new('ShaderNodeMath'); m1.name = 'F2 ph m1'; m1.operation = 'MULTIPLY'
        m2 = n.new('ShaderNodeMath'); m2.name = 'F2 ph m2'; m2.operation = 'MULTIPLY'
        m3 = n.new('ShaderNodeMath'); m3.name = 'F2 ph m3'; m3.operation = 'MULTIPLY'
        m4 = n.new('ShaderNodeMath'); m4.name = 'F2 ph m4'; m4.operation = 'MULTIPLY'
        hk = n.new('ShaderNodeMath'); hk.name = 'F2 ph hk'; hk.operation = 'MULTIPLY_ADD'
        cm = n.new('ShaderNodeMix'); cm.name = 'F2 ph col'; cm.data_type = 'RGBA'; cm.blend_type = 'MULTIPLY'
        L = nt.links.new
        L(tc.outputs['Object'], sep.inputs['Vector'])
        L(sep.outputs['Y'], ab.inputs[0]); L(ab.outputs[0], my.inputs['Value'])
        L(sep.outputs['Z'], mz1.inputs['Value']); L(sep.outputs['Z'], mz2.inputs['Value'])
        L(sep.outputs['X'], mx.inputs['Value'])
        L(my.outputs['Result'], m1.inputs[0]); L(mz1.outputs['Result'], m1.inputs[1])
        L(m1.outputs[0], m2.inputs[0]); L(mz2.outputs['Result'], m2.inputs[1])
        L(m2.outputs[0], m3.inputs[0]); L(mx.outputs['Result'], m3.inputs[1])
        L(m3.outputs[0], hk.inputs[0]); L(n['F2 fur'].outputs['Fac'], hk.inputs[2])
        L(hk.outputs[0], n['F2 bump'].inputs['Height'])
        L(m3.outputs[0], m4.inputs[0])
        L(m4.outputs[0], f2_sock(cm.inputs, 'Factor', 'VALUE'))
        L(f2_sock(n['F2 AOmul'].outputs, 'Result', 'RGBA'), f2_sock(cm.inputs, 'A', 'RGBA'))
        L(f2_sock(cm.outputs, 'Result', 'RGBA'), b.inputs['Base Color'])
    my = n['F2 ph y']; my.clamp = True
    my.inputs['From Min'].default_value = 0.0; my.inputs['From Max'].default_value = P['ph_w']
    my.inputs['To Min'].default_value = 1.0; my.inputs['To Max'].default_value = 0.0
    mz1 = n['F2 ph z1']; mz1.clamp = True
    mz1.inputs['From Min'].default_value = z_l; mz1.inputs['From Max'].default_value = z_l + 0.018
    mz1.inputs['To Min'].default_value = 0.0; mz1.inputs['To Max'].default_value = 1.0
    mz2 = n['F2 ph z2']; mz2.clamp = True
    mz2.inputs['From Min'].default_value = z_n - 0.018; mz2.inputs['From Max'].default_value = z_n
    mz2.inputs['To Min'].default_value = 1.0; mz2.inputs['To Max'].default_value = 0.0
    mx = n['F2 ph x']; mx.clamp = True
    mx.inputs['From Min'].default_value = 0.45; mx.inputs['From Max'].default_value = 0.52
    mx.inputs['To Min'].default_value = 0.0; mx.inputs['To Max'].default_value = 1.0
    n['F2 ph hk'].inputs[1].default_value = -P['ph_depth']
    n['F2 ph m4'].inputs[1].default_value = P['ph_dark']
    f2_sock(n['F2 ph col'].inputs, 'B', 'RGBA').default_value = col4(P['ph_col'])
    n['F2 blushk'].inputs[1].default_value = 0.8
    f2_sock(n['F2 blush'].inputs, 'B', 'RGBA').default_value = col4('#F28C96')
    return (round(z_l, 3), round(z_n, 3))

# ---- patch 3
F2.update(dict(teeth_u=0.64, tooth_h=0.092, tooth_wk=0.46, tooth_e=(0.85, 0.5, 0.6),
               fang_u=0.78, fang_len=0.15, fang_r=0.036, m_h=0.27, lip_bot=0.021))

# ---- patch 4
F2.update(dict(tooth_c=1.10, tooth_fall=0.16, tooth_wk=0.49, gum_back=0.07, gum_r=0.028))

# ---- patch 5
F2.update(dict(nostril_k=0.75, nostril_s=0.016))
