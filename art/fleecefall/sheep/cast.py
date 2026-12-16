
import bpy, bmesh, math, random, os, time
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

CAST_SCN = 'Fleecefall • Cast'
CAST_COLL = 'FFH Cast scene'

CAST_FACE = dict(
    nu=144, nv=104,
    m_dir=(1.0, 0.0, -0.60), m_axis_blend=0.4,
    m_w=0.21, m_tc=0.06, m_dip=0.03, m_h=0.17, m_exp=0.6, m_tilt=0.0,
    m_depth=0.20, m_back=0.30,
    cheek_amp=0.03, cheek_sig=0.11, cheek_up=0.07, cheek_out=0.02, blush_sig=0.08,
    lip_top=0.012, lip_bot=0.017, lip_corner=0.008, lip_in=0.40, lip_sink=0.30,
    teeth_n=0, teeth_u=0.6, tooth_h=0.07, tooth_t=0.032, tooth_hide=0.022, tooth_back=0.010, tooth_wk=0.48,
    tooth_e=(0.85, 0.5, 0.6), tooth_c=1.06, tooth_fall=0.12,
    fangs=False, fang_u=0.8, fang_len=0.10, fang_r=0.026,
    gum_r=0.024, gum_back=0.06,
    tongue='in', tongue_sz=(0.15, 0.11, 0.05), tongue_up=0.0, tongue_gap=0.012,
    tongue_out_len=0.20, tongue_out_w=0.070, tongue_out_t=0.022, tongue_side=0.0,
    nose_dir=(1.0, 0.0, -0.10), nose_h=(0.045, 0.085, 0.055), nose_emb=0.45, nose_notch=0.0,
    nose_taper=0.42, nostril_k=0.7, nostril_s=0.016,
    ph_w=0.006, ph_depth=6.0, ph_dark=0.4,
)

def f2_ttop(P, u):
    return P['m_tc'] - P['m_dip']*(1-u*u) + P.get('m_tilt', 0.0)*u

def c_scene():
    sc = bpy.data.scenes.get(CAST_SCN)
    if sc is None:
        sc = bpy.data.scenes.new(CAST_SCN)
    coll = bpy.data.collections.get(CAST_COLL)
    if coll is None:
        coll = bpy.data.collections.new(CAST_COLL)
    if CAST_COLL not in sc.collection.children:
        sc.collection.children.link(coll)
    g = bpy.data.scenes['Fleecefall • GodSheep']
    sc.render.engine = 'CYCLES'
    sc.render.resolution_x = 1920; sc.render.resolution_y = 1080
    sc.view_settings.view_transform = g.view_settings.view_transform
    sc.view_settings.look = g.view_settings.look
    sc.view_settings.exposure = g.view_settings.exposure
    sc.view_settings.gamma = g.view_settings.gamma
    return sc, coll

def c_render(sc, fname, pct=50, samples=64, cam=None, res=None):
    prefs = bpy.context.preferences.addons['cycles'].preferences
    old_dev = prefs.compute_device_type
    t0 = time.time()
    r = sc.render
    old_res = (r.resolution_x, r.resolution_y)
    try:
        prefs.compute_device_type = 'OPTIX'
        try:
            prefs.get_devices()
        except Exception:
            pass
        sc.render.engine = 'CYCLES'
        sc.cycles.device = 'GPU'
        sc.cycles.samples = samples
        sc.cycles.use_adaptive_sampling = True
        sc.cycles.adaptive_threshold = 0.025
        sc.cycles.use_denoising = True
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
        try:
            sc.cycles.denoising_use_gpu = True
        except Exception:
            pass
        sc.cycles.max_bounces = 8; sc.cycles.diffuse_bounces = 3
        sc.cycles.glossy_bounces = 4; sc.cycles.transparent_max_bounces = 16
        if res:
            r.resolution_x, r.resolution_y = res
        r.resolution_percentage = pct
        if cam:
            sc.camera = bpy.data.objects[cam]
        r.image_settings.file_format = 'PNG'
        r.filepath = os.path.join(globals()['OUT'], fname)
        bpy.ops.render.render(write_still=True, scene=sc.name)
    finally:
        prefs.compute_device_type = old_dev
        if res:
            r.resolution_x, r.resolution_y = old_res
    return {'path': r.filepath, 'secs': round(time.time()-t0, 1)}

def c_clear(pfx):
    coll = bpy.data.collections.get(CAST_COLL)
    if not coll:
        return
    for o in list(coll.objects):
        if o.name == pfx or o.name.startswith(pfx + ' '):
            d = o.data
            bpy.data.objects.remove(o, do_unlink=True)
            if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh):
                bpy.data.meshes.remove(d)

def c_empty(name, coll, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    o = bpy.data.objects.get(name)
    if o is None:
        o = bpy.data.objects.new(name, None)
        coll.objects.link(o)
    o.parent = parent
    o.matrix_parent_inverse = Matrix.Identity(4)
    o.location = loc
    o.rotation_mode = 'XYZ'
    o.rotation_euler = rot
    o.scale = (scale, scale, scale) if isinstance(scale, (int, float)) else scale
    o.empty_display_size = 0.25
    return o

def c_fib(n):
    out = []
    ga = math.pi*(3 - math.sqrt(5))
    for k in range(n):
        z = 1 - 2*(k + 0.5)/n
        r = math.sqrt(max(0.0, 1 - z*z))
        out.append(Vector((r*math.cos(ga*k), r*math.sin(ga*k), z)))
    return out

def c_wool_mat(name='FFH C Wool'):
    m = bpy.data.materials.get(name)
    if m is not None:
        return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); b = N('ShaderNodeBsdfPrincipled'); L(b.outputs[0], out.inputs[0])
    at = N('ShaderNodeAttribute'); at.attribute_name = 'wc'; at.attribute_type = 'GEOMETRY'
    ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = 0.10
    mr = N('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.2; mr.inputs['From Max'].default_value = 1.0
    mr.inputs['To Min'].default_value = 0.58; mr.inputs['To Max'].default_value = 1.0
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    f2_sock(mx.inputs, 'Factor', 'VALUE').default_value = 1.0
    L(at.outputs['Color'], f2_sock(mx.inputs, 'A', 'RGBA'))
    L(ao.outputs['AO'], mr.inputs['Value'])
    L(mr.outputs['Result'], f2_sock(mx.inputs, 'B', 'RGBA'))
    L(f2_sock(mx.outputs, 'Result', 'RGBA'), b.inputs['Base Color'])
    tc = N('ShaderNodeTexCoord'); nz = N('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 38.0; nz.inputs['Detail'].default_value = 6.0
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = 0.015
    L(tc.outputs['Object'], nz.inputs['Vector']); L(nz.outputs['Fac'], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.85
    b.inputs['Sheen Weight'].default_value = 0.8
    b.inputs['Sheen Roughness'].default_value = 0.5
    b.inputs['Subsurface Weight'].default_value = 0.12
    b.inputs['Subsurface Radius'].default_value = (1.0, 0.85, 0.7)
    b.inputs['Subsurface Scale'].default_value = 0.05
    b.inputs['Specular IOR Level'].default_value = 0.3
    return m

def c_skin_mat(name, base, muzzle, sd=(0.88, 0.0, -0.47), blush='#F39AA2', blush_k=0.6, rough=0.5, sheen=0.4, sss=0.15, ph_col=None):
    col4 = globals()['col4']
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); b = N('ShaderNodeBsdfPrincipled'); L(b.outputs[0], out.inputs[0])
    tc = N('ShaderNodeTexCoord')
    vn = N('ShaderNodeVectorMath'); vn.operation = 'NORMALIZE'
    vd = N('ShaderNodeVectorMath'); vd.operation = 'DOT_PRODUCT'; vd.inputs[1].default_value = Vector(sd).normalized()
    rp = N('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].position = 0.55; rp.color_ramp.elements[0].color = col4(base)
    rp.color_ramp.elements[1].position = 0.97; rp.color_ramp.elements[1].color = col4(muzzle)
    L(tc.outputs['Object'], vn.inputs[0]); L(vn.outputs['Vector'], vd.inputs[0]); L(vd.outputs['Value'], rp.inputs['Fac'])
    at = N('ShaderNodeAttribute'); at.attribute_name = 'fx'; at.attribute_type = 'GEOMETRY'
    sp = N('ShaderNodeSeparateColor'); L(at.outputs['Color'], sp.inputs['Color'])
    mk = N('ShaderNodeMath'); mk.operation = 'MULTIPLY'; mk.inputs[1].default_value = blush_k; L(sp.outputs['Red'], mk.inputs[0])
    mb = N('ShaderNodeMix'); mb.data_type = 'RGBA'; mb.blend_type = 'MIX'
    L(mk.outputs[0], f2_sock(mb.inputs, 'Factor', 'VALUE')); L(rp.outputs['Color'], f2_sock(mb.inputs, 'A', 'RGBA'))
    f2_sock(mb.inputs, 'B', 'RGBA').default_value = col4(blush)
    ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = 0.05
    ar = N('ShaderNodeMapRange')
    ar.inputs['From Min'].default_value = 0.25; ar.inputs['From Max'].default_value = 1.0
    ar.inputs['To Min'].default_value = 0.62; ar.inputs['To Max'].default_value = 1.0
    L(ao.outputs['AO'], ar.inputs['Value'])
    ma = N('ShaderNodeMix'); ma.data_type = 'RGBA'; ma.blend_type = 'MULTIPLY'
    f2_sock(ma.inputs, 'Factor', 'VALUE').default_value = 1.0
    L(f2_sock(mb.outputs, 'Result', 'RGBA'), f2_sock(ma.inputs, 'A', 'RGBA')); L(ar.outputs['Result'], f2_sock(ma.inputs, 'B', 'RGBA'))
    sx = N('ShaderNodeSeparateXYZ'); sx.name = 'ph sep'; L(tc.outputs['Object'], sx.inputs['Vector'])
    ab = N('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L(sx.outputs['Y'], ab.inputs[0])
    my = N('ShaderNodeMapRange'); my.name = 'ph y'; my.clamp = True; L(ab.outputs[0], my.inputs['Value'])
    mz1 = N('ShaderNodeMapRange'); mz1.name = 'ph z1'; mz1.clamp = True; L(sx.outputs['Z'], mz1.inputs['Value'])
    mz2 = N('ShaderNodeMapRange'); mz2.name = 'ph z2'; mz2.clamp = True; L(sx.outputs['Z'], mz2.inputs['Value'])
    mxx = N('ShaderNodeMapRange'); mxx.name = 'ph x'; mxx.clamp = True; L(sx.outputs['X'], mxx.inputs['Value'])
    m1 = N('ShaderNodeMath'); m1.operation = 'MULTIPLY'; L(my.outputs['Result'], m1.inputs[0]); L(mz1.outputs['Result'], m1.inputs[1])
    m2 = N('ShaderNodeMath'); m2.operation = 'MULTIPLY'; L(m1.outputs[0], m2.inputs[0]); L(mz2.outputs['Result'], m2.inputs[1])
    m3 = N('ShaderNodeMath'); m3.name = 'ph mask'; m3.operation = 'MULTIPLY'; L(m2.outputs[0], m3.inputs[0]); L(mxx.outputs['Result'], m3.inputs[1])
    m4 = N('ShaderNodeMath'); m4.name = 'ph dark'; m4.operation = 'MULTIPLY'; L(m3.outputs[0], m4.inputs[0]); m4.inputs[1].default_value = 0.0
    mp = N('ShaderNodeMix'); mp.name = 'ph col'; mp.data_type = 'RGBA'; mp.blend_type = 'MULTIPLY'
    L(m4.outputs[0], f2_sock(mp.inputs, 'Factor', 'VALUE')); L(f2_sock(ma.outputs, 'Result', 'RGBA'), f2_sock(mp.inputs, 'A', 'RGBA'))
    f2_sock(mp.inputs, 'B', 'RGBA').default_value = col4(ph_col or muzzle)
    L(f2_sock(mp.outputs, 'Result', 'RGBA'), b.inputs['Base Color'])
    nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 150.0; nz.inputs['Detail'].default_value = 4.0
    L(tc.outputs['Object'], nz.inputs['Vector'])
    hk = N('ShaderNodeMath'); hk.name = 'ph depth'; hk.operation = 'MULTIPLY_ADD'
    L(m3.outputs[0], hk.inputs[0]); hk.inputs[1].default_value = 0.0; L(nz.outputs['Fac'], hk.inputs[2])
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.10; bp.inputs['Distance'].default_value = 0.002
    L(hk.outputs[0], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Sheen Roughness'].default_value = 0.45
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = (0.7, 0.35, 0.25)
    b.inputs['Subsurface Scale'].default_value = 0.03
    m.diffuse_color = col4(base)
    return m

def c_set_philtrum(m, z_l, z_n, P, on=True):
    n = m.node_tree.nodes
    my = n['ph y']; my.inputs['From Min'].default_value = 0.0; my.inputs['From Max'].default_value = P['ph_w']
    my.inputs['To Min'].default_value = 1.0; my.inputs['To Max'].default_value = 0.0
    a = n['ph z1']; a.inputs['From Min'].default_value = z_l; a.inputs['From Max'].default_value = z_l + 0.015
    a.inputs['To Min'].default_value = 0.0; a.inputs['To Max'].default_value = 1.0
    b = n['ph z2']; b.inputs['From Min'].default_value = z_n - 0.015; b.inputs['From Max'].default_value = z_n
    b.inputs['To Min'].default_value = 1.0; b.inputs['To Max'].default_value = 0.0
    c = n['ph x']; c.inputs['From Min'].default_value = 0.30; c.inputs['From Max'].default_value = 0.40
    c.inputs['To Min'].default_value = 0.0; c.inputs['To Max'].default_value = 1.0
    n['ph dark'].inputs[1].default_value = P['ph_dark'] if on else 0.0
    n['ph depth'].inputs[1].default_value = -P['ph_depth'] if on else 0.0

def c_head_R(HP, nu, nv):
    rx, ry, rz = HP.get('head_r', (0.5, 0.47, 0.5))
    sd = Vector(HP.get('snout_dir', (1, 0, -0.45))).normalized()
    amp = HP.get('snout_amt', 0.22); sw = HP.get('snout_w', 0.55); sp = HP.get('snout_p', 2.4)
    R = []
    for j in range(nv+1):
        th = math.pi*j/nv
        row = []
        for i in range(nu):
            d = f2_dir(th, 2*math.pi*i/nu)
            r = 1.0/math.sqrt((d.x/rx)**2 + (d.y/ry)**2 + (d.z/rz)**2)
            ang = math.acos(max(-1.0, min(1.0, d.dot(sd))))
            r += amp*math.exp(-0.5*(ang/sw)**sp)
            row.append(r)
        R.append(row)
    return R

def c_wool_bm(specs, palette, seed, lump=0.12, freq=1.6):
    bm = bmesh.new()
    lay = bm.verts.layers.float_color.new('wc')
    rnd = random.Random(seed)
    ap = globals()['add_puff']; col4 = globals()['col4']
    for k, sp in enumerate(specs):
        c, r, sub = sp[0], sp[1], sp[2]
        sq = sp[3] if len(sp) > 3 and sp[3] is not None else (1.0, 1.0, 1.0)
        M3 = sp[4] if len(sp) > 4 else None
        n0 = len(bm.verts)
        ap(bm, Vector(c), r, sub=sub, lump=lump, freq=freq, seed=(seed*7919 + k) % 100000, sq=sq, M3=M3)
        bm.verts.ensure_lookup_table()
        hexc = palette(k, c, rnd) if callable(palette) else palette[rnd.randrange(len(palette))]
        col = col4(hexc)
        for i in range(n0, len(bm.verts)):
            bm.verts[i][lay] = col
    return bm

def c_teeth(bm, bvh, F, P):
    Mc, a, yv, zv = F
    us = [-P['teeth_u'] + 2*P['teeth_u']*k/159 for k in range(160)]
    tops = [f2_proj(bvh, F, P, u, 'top')[0] for u in us]
    arc = [0.0]
    for k in range(1, 160):
        arc.append(arc[-1] + (tops[k]-tops[k-1]).length)
    Ltot = arc[-1]
    def u_at(s):
        for k in range(1, 160):
            if arc[k] >= s:
                f = (s-arc[k-1])/max(1e-9, arc[k]-arc[k-1])
                return us[k-1] + (us[k]-us[k-1])*f
        return us[-1]
    nT = P['teeth_n']; wT = Ltot/nT
    rnd = random.Random(11)
    for i in range(nT):
        u = u_at((i+0.5)*wT)
        p, n = f2_proj(bvh, F, P, u, 'top')
        down = (-zv) - n*((-zv).dot(n)); down.normalize()
        side = down.cross(n).normalized()
        kk = abs(i-(nT-1)/2.0)/max(0.5, (nT-1)/2.0)
        th = P['tooth_h']*(P['tooth_c'] - P['tooth_fall']*kk**1.5)*(1 + rnd.uniform(-0.01, 0.01))
        rl = P['lip_corner'] + (P['lip_top']-P['lip_corner'])*math.sqrt(max(0.0, 1-u*u))
        root = p + down*(rl*P['lip_in']) - n*(P['tooth_back'] + P['tooth_t']*0.5)
        C = root + down*(th*0.5 - P['tooth_hide'])
        X = n; Y = side; Z = X.cross(Y).normalized()
        if Z.dot(-down) < 0: Z = -Z
        f2_superell(bm, C, X, Y, Z, (P['tooth_t']*0.5, wT*P['tooth_wk'], th*0.5), e=P['tooth_e'])

def c_fangs(bm, bvh, F, P):
    Mc, a, yv, zv = F
    for sgn in (-1, 1):
        u = sgn*P['fang_u']
        p, n = f2_proj(bvh, F, P, u, 'top')
        down = (-zv) - n*((-zv).dot(n)); down.normalize()
        rl = P['lip_corner'] + (P['lip_top']-P['lip_corner'])*math.sqrt(max(0.0, 1-u*u))
        root = p + down*(rl*P['lip_in']) - n*(P['tooth_back'] + P['fang_r'])
        path = []; rad = []
        for k in range(12):
            t = k/11.0
            path.append(root + down*(-0.03 + (P['fang_len']+0.03)*t) - n*(0.02*t*t) - yv*(sgn*0.012*t))
            rad.append(P['fang_r']*(1-t)**0.9 + 0.002)
        f2_sweep(bm, path, rad, ring=14, closed=False, caps=True)

def c_gum(bm, bvh, F, P):
    Mc, a, yv, zv = F
    gp = []; gr = []
    for k in range(40):
        u = -0.95 + 1.9*k/39
        p, n = f2_proj(bvh, F, P, u, 'top')
        down = (-zv) - n*((-zv).dot(n)); down.normalize()
        gp.append(p - n*P['gum_back'] + down*0.004)
        gr.append(P['gum_r']*(0.65 + 0.35*math.sqrt(max(0.0, 1-u*u))))
    f2_sweep(bm, gp, gr, ring=12, closed=False, caps=True)

def c_tongue_in(bm, bvh, F, P):
    Mc, a, yv, zv = F
    pb, nb = f2_proj(bvh, F, P, 0.0, 'bot')
    dep_b = (pb - Mc).dot(a)
    Tw, Tl, Th = P['tongue_sz']
    TC = Mc + zv*(f2_tbot(P, 0.0) + Th*0.95 + P['tongue_up']) + a*(dep_b - P['tongue_gap'] - Tl)
    r = bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=22, radius=1.0)
    for v in r['verts']:
        x, y, z = v.co
        if z < 0: z *= 0.55
        z -= 0.30*math.exp(-(x/0.16)**2)*max(0.0, z)**0.8
        z += 0.20*max(0.0, y)**2
        x *= 1.0 + 0.10*y
        v.co = TC + yv*(x*Tw) + a*(y*Tl) + zv*(z*Th)

def c_sweep_flat(bm, pts, widths, thicks, side, outv, ring=20, groove=0.3):
    n = len(pts)
    T = [(pts[min(n-1, i+1)] - pts[max(0, i-1)]).normalized() for i in range(n)]
    rings = []
    for i in range(n):
        Wd = side - T[i]*side.dot(T[i]); Wd.normalize()
        Hd = T[i].cross(Wd).normalized()
        if Hd.dot(outv) < 0: Hd = -Hd
        rv = []
        for k in range(ring):
            th = 2*math.pi*k/ring
            c, s = math.cos(th), math.sin(th)
            hh = s*thicks[i]
            if s > 0:
                hh -= groove*thicks[i]*math.exp(-(c/0.30)**2)*s
            rv.append(bm.verts.new(pts[i] + Wd*(c*widths[i]) + Hd*hh))
        rings.append(rv)
    for i in range(n-1):
        A, B = rings[i], rings[i+1]
        for k in range(ring):
            bm.faces.new((A[k], A[(k+1) % ring], B[(k+1) % ring], B[k]))
    c0 = bm.verts.new(pts[0]); c1 = bm.verts.new(pts[-1] + T[-1]*0.002)
    for k in range(ring):
        bm.faces.new((c0, rings[0][(k+1) % ring], rings[0][k]))
        bm.faces.new((c1, rings[-1][k], rings[-1][(k+1) % ring]))

def c_tongue_out(bm, bvh, F, P):
    Mc, a, yv, zv = F
    side = P['tongue_side']
    pb2, nb2 = f2_proj(bvh, F, P, side, 'bot')
    Lt = P['tongue_out_len']
    c0 = Mc + zv*(f2_tbot(P, 0.0)*0.6) - a*0.10 + yv*(side*P['m_w']*0.3)
    c1 = pb2 + nb2*0.018 + zv*0.03
    c2 = pb2 + nb2*0.05 - zv*(Lt*0.35)
    c3 = pb2 + nb2*0.055 - zv*(Lt*0.78) + yv*(side*0.03)
    path = globals()['catmull_open']([c0, c1, c2, c3], 12)
    path = f2_resample(path, 40, closed=False)
    ws = []; ts = []
    for k in range(40):
        t = k/39.0
        tip = math.sqrt(max(0.0, 1 - ((t-0.80)/0.20)**2)) if t > 0.80 else 1.0
        ws.append(max(0.004, P['tongue_out_w']*(0.85 + 0.30*t)*tip))
        ts.append(max(0.003, P['tongue_out_t']*(1 - 0.25*t)*tip))
    outv = (nb2 + zv*0.3).normalized()
    c_sweep_flat(bm, path, ws, ts, yv.copy(), outv, ring=22, groove=0.35)

def c_nose(bm, bvh, P):
    nd = Vector(P['nose_dir']).normalized()
    loc, nrm, idx, dist = bvh.ray_cast(nd*3.0, -nd, 6.0)
    nn = nrm.normalized()
    if nn.dot(nd) < 0: nn = -nn
    X = (nn*0.6 + nd*0.4).normalized()
    Y = Vector((0, 1, 0)); Y = (Y - X*Y.dot(X)).normalized()
    Z = X.cross(Y).normalized()
    hx, hy, hz = P['nose_h']
    NC = loc + X*(hx*P['nose_emb'])
    r = bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=1.0)
    for v in r['verts']:
        x, y, z = v.co
        taper = P['nose_taper'] + (1-P['nose_taper'])*min(1.0, max(0.0, (z+1.0)/1.6))**0.8
        y *= taper
        z -= P['nose_notch']*math.exp(-(y/0.22)**2)*max(0.0, z)**2
        if x > 0:
            for sy in (-1, 1):
                d2 = ((y - sy*0.38)/1.25)**2 + (z + 0.36)**2
                x -= P['nostril_k']*math.exp(-d2/P['nostril_s'])*x
        v.co = NC + X*(x*hx) + Y*(y*hy) + Z*(z*hz)
    return NC, X, Y, Z

def c_face(H, coll, R, P, pfx, M):
    info = {}
    nu, nv = P['nu'], P['nv']
    bm0 = f2_head_bm(R, nu, nv)
    bvh0 = BVHTree.FromBMesh(bm0)
    F0 = f2_frame(bvh0, P)
    Mc0, a0, yv0, zv0 = F0
    if P['cheek_amp'] > 0:
        bumps = []
        for sgn in (-1, 1):
            pc, nc = f2_proj(bvh0, F0, P, sgn*1.0, 'top')
            c = (pc + zv0*P['cheek_up'] + yv0*(sgn*P['cheek_out'])).normalized()
            bumps.append((c, P['cheek_amp'], P['cheek_sig']))
        f2_bumps(bm0, bumps)
    bvh = BVHTree.FromBMesh(bm0)
    F = f2_frame(bvh, P)
    Mc, a, yv, zv = F
    cheek_pts = []
    for sgn in (-1, 1):
        pc, nc = f2_proj(bvh, F, P, sgn*1.0, 'top')
        cheek_pts.append(pc + zv*P['cheek_up']*0.9 + yv*(sgn*P['cheek_out']) + nc*0.01)
    head = f2_obj(pfx + ' Head', bm0, [M['face'], M['mouth']], H, coll)
    outline = f2_outline(P)
    cbm, tcen = f2_cutter_bm(bvh, F, P, outline)
    cut = f2_obj(pfx + ' MouthCutter', cbm, [M['mouth']], H, coll, smooth=False)
    cut.hide_render = True
    mod = head.modifiers.new('mouth', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'; mod.object = cut; mod.material_mode = 'TRANSFER'
    globals()['apply_mods'](head)
    f2_kill(pfx + ' MouthCutter')
    me = head.data
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    try:
        me.set_sharp_from_angle(angle=math.radians(50))
    except Exception:
        pass
    ca = me.color_attributes.new('fx', 'FLOAT_COLOR', 'POINT')
    cols = []; bs = P['blush_sig']
    for v in me.vertices:
        w = 0.0
        for cp in cheek_pts:
            w += math.exp(-(v.co - cp).length_squared/(2*bs*bs))
        cols += [min(1.0, w), 0.0, 0.0, 1.0]
    ca.data.foreach_set('color', cols)
    mi_face, mi_mouth = 0, 1
    for i, m in enumerate(me.materials):
        if m == M['face']: mi_face = i
        if m == M['mouth']: mi_mouth = i
    loop, lens = f2_lip_loop(me, mi_face, mi_mouth)
    info['lip_loops'] = lens
    lp = f2_smooth_closed(f2_resample(loop, 140), 2, 0.5)
    cen = sum(lp, Vector())/len(lp)
    W = P['m_w']; radii = []; centers = []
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
        rr = P['lip_top'] if t > tmid else P['lip_bot']
        radii.append(P['lip_corner'] + (rr - P['lip_corner'])*math.sqrt(max(0.0, 1-u*u)))
        centers.append((p, n, h))
    nR = len(radii)
    radii = [sum(radii[(i+k) % nR] for k in range(-3, 4))/7.0 for i in range(nR)]
    tube = [p + h*(r*P['lip_in']) - n*(r*P['lip_sink']) for (p, n, h), r in zip(centers, radii)]
    lbm = bmesh.new(); f2_sweep(lbm, tube, radii, ring=16, closed=True)
    bmesh.ops.recalc_face_normals(lbm, faces=lbm.faces[:])
    f2_obj(pfx + ' Lip', lbm, [M['lip']], H, coll)
    if P['teeth_n'] > 0:
        tb = bmesh.new(); c_teeth(tb, bvh, F, P); bmesh.ops.recalc_face_normals(tb, faces=tb.faces[:])
        f2_obj(pfx + ' Teeth', tb, [M['teeth']], H, coll)
        gb = bmesh.new(); c_gum(gb, bvh, F, P); bmesh.ops.recalc_face_normals(gb, faces=gb.faces[:])
        f2_obj(pfx + ' Gum', gb, [M['gum']], H, coll)
    if P['fangs']:
        fb = bmesh.new(); c_fangs(fb, bvh, F, P); bmesh.ops.recalc_face_normals(fb, faces=fb.faces[:])
        f2_obj(pfx + ' Fangs', fb, [M['teeth']], H, coll)
    if P['tongue'] in ('in', 'out'):
        tg = bmesh.new()
        if P['tongue'] == 'in':
            c_tongue_in(tg, bvh, F, P)
        else:
            c_tongue_out(tg, bvh, F, P)
        bmesh.ops.recalc_face_normals(tg, faces=tg.faces[:])
        f2_obj(pfx + ' Tongue', tg, [M['tongue']], H, coll)
    nb = bmesh.new()
    NC, X, Y, Z = c_nose(nb, bvh, P)
    bmesh.ops.recalc_face_normals(nb, faces=nb.faces[:])
    f2_obj(pfx + ' Nose', nb, [M['nose']], H, coll)
    ptop = f2_proj(bvh, F, P, 0.0, 'top')[0]
    c_set_philtrum(M['face'], ptop.z + 0.010, (NC - Z*P['nose_h'][2]*0.75).z, P, on=P.get('philtrum', True))
    info.update(bvh=bvh, F=F, nose=NC, top_lip=ptop)
    return info

def c_ear(root_pt, axis, inner_dir, L, W, T, cup):
    bm = bmesh.new()
    r = bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=1.0)
    X = axis.normalized()
    Zi = (inner_dir - X*inner_dir.dot(X)).normalized()
    Y = Zi.cross(X).normalized()
    inner = {}
    for v in r['verts']:
        x, y, z = v.co
        s = (x + 1.0)/2.0
        prof = math.sin(math.pi*min(1.0, 0.12 + 0.88*s))**0.7
        yy = y*W*prof
        zz = z*T*(1.0 - 0.45*s)
        if z > 0:
            zz -= cup*T*1.7*(1 - y*y)*math.sin(math.pi*s)
        inner[v.index] = (z > 0.25 and abs(y) < 0.82 and 0.10 < s < 0.96)
        v.co = root_pt + X*(s*L) + Y*yy + Zi*zz
    for f in bm.faces:
        f.material_index = 1 if all(inner.get(v.index, False) for v in f.verts) else 0
    return bm

def c_hand_frame(path):
    d = (path[-1] - path[-3]).normalized()
    return path[-1].copy(), d

# ---- part 2

CAST_BODY = dict(
    torso_c=(0.0, 0.0, 0.98), torso_r=(0.44, 0.50, 0.47), torso_n=64, puff_r=(0.15, 0.20),
    neck_c=(0.06, 0.0, 1.36), ruff_R=0.30, ruff_n=11, ruff_r=0.12,
    leg_y=0.17, hip_z=0.62, hoof_h=0.13, leg_r=0.068, foot_dx=0.02, hoof_e=(0.6, 0.6, 0.5),
    hoof=(0.12, 0.10), thigh_r=0.11,
    arm_l=[(0.02, 0.40, 1.22), (0.08, 0.66, 0.98), (0.14, 0.64, 0.74)],
    arm_r=[(0.02, -0.40, 1.22), (0.08, -0.66, 0.98), (0.14, -0.64, 0.74)],
    arm_r0=0.12, arm_r1=0.085, hand=(0.085, 0.075, 0.07),
    tail=(-0.50, 0.0, 0.95), lift=0.0,
)

def c_char_mats(N, C):
    pfx = 'FFH C ' + N
    S = C['skin']
    M = {}
    M['face'] = c_skin_mat(pfx + ' Skin', S['base'], S['muzzle'], S.get('sd', (0.88, 0.0, -0.47)), S.get('blush', '#F39AA2'),
                           S.get('blush_k', 0.6), S.get('rough', 0.5), S.get('sheen', 0.4), S.get('sss', 0.15), S.get('ph_col'))
    M['limb'] = f2_mat(pfx + ' Limb', S.get('limb', S['base']), rough=S.get('rough', 0.5), sss=0.1, sss_r=(0.7, 0.35, 0.25), sss_s=0.03, sheen=0.4)
    M['mouth'] = bpy.data.materials['FFH GS Mouth']
    M['teeth'] = bpy.data.materials['FFH GS Teeth']
    M['gum'] = bpy.data.materials['FFH GS Gum']
    M['tongue'] = bpy.data.materials['FFH GS Tongue']
    M['lip'] = f2_mat(pfx + ' Lip', S.get('lip', '#D98E88'), rough=0.42, sss=0.2, sss_r=(1.0, 0.35, 0.25), sss_s=0.02, sheen=0.25, coat=0.15)
    M['nose'] = f2_mat(pfx + ' Nose', S.get('nose', '#3A1E16'), rough=0.3, coat=0.55, coat_r=0.06, spec=0.55)
    M['earin'] = f2_mat(pfx + ' EarIn', S.get('earin', '#F4A3B5'), rough=0.5, sss=0.3, sss_r=(1.0, 0.3, 0.3), sss_s=0.02, sheen=0.3)
    M['hoof'] = f2_mat(pfx + ' Hoof', S.get('hoof', '#2B211C'), rough=0.35, coat=0.4, coat_r=0.1)
    M['wool'] = c_wool_mat()
    return M

def c_limb_specs(pts, r0, r1, step=0.065):
    path = globals()['catmull_open']([Vector(p) for p in pts], 10)
    L = sum((path[i+1]-path[i]).length for i in range(len(path)-1))
    n = max(3, int(L/step) + 1)
    path = f2_resample(path, n, closed=False)
    specs = []
    for i, p in enumerate(path):
        t = i/(n-1)
        specs.append((p, r0 + (r1-r0)*t, 2))
    return specs, path

def c_body(pfx, root, coll, BP, M, pal, seed):
    rnd = random.Random(seed)
    lift = Vector((0, 0, BP['lift']))
    C0 = Vector(BP['torso_c']) + lift; Rr = Vector(BP['torso_r'])
    specs = []
    for d in c_fib(BP['torso_n']):
        p = C0 + Vector((d.x*Rr.x, d.y*Rr.y, d.z*Rr.z))*0.9
        specs.append((p, rnd.uniform(*BP['puff_r']), BP.get('sub', 3)))
    specs.append((C0, 1.0, 3, (Rr.x*0.93, Rr.y*0.93, Rr.z*0.93)))
    for d in c_fib(BP.get('curl_n', 0)):
        if rnd.random() < 0.35: continue
        p = C0 + Vector((d.x*Rr.x, d.y*Rr.y, d.z*Rr.z))*rnd.uniform(1.02, 1.12)
        specs.append((p, rnd.uniform(*BP.get('curl_r', (0.06, 0.09))), 2))
    nc = Vector(BP['neck_c']) + lift
    for k in range(BP['ruff_n']):
        ang = 2*math.pi*k/BP['ruff_n']
        specs.append((nc + Vector((math.cos(ang)*BP['ruff_R'], math.sin(ang)*BP['ruff_R'], 0.0)), BP['ruff_r']*rnd.uniform(0.9, 1.1), 2))
    tc = Vector(BP['tail']) + lift
    for k in range(4):
        specs.append((tc + Vector((rnd.uniform(-0.05, 0.02), rnd.uniform(-0.06, 0.06), rnd.uniform(-0.05, 0.06))), rnd.uniform(0.08, 0.11), 2))
    for s in (-1, 1):
        for k in range(4):
            z = BP['hip_z'] - 0.02 - 0.07*k
            specs.append((Vector((0.02, s*BP['leg_y']*1.08, z)) + lift, BP['thigh_r']*(1 - 0.1*k), 2))
    wool = f2_obj(pfx + ' Wool', c_wool_bm(specs, pal, seed, lump=BP.get('lump', 0.14), freq=BP.get('freq', 1.8)), [M['wool']], root, coll)
    out = {'wool': wool}
    hands = {}
    for side, key in ((1, 'arm_l'), (-1, 'arm_r')):
        pts = [Vector(p) + lift for p in BP[key]]
        sp, path = c_limb_specs(pts, BP['arm_r0'], BP['arm_r1'])
        out.setdefault('arm_paths', {})['L' if side > 0 else 'R'] = path
        if BP.get('arm_mode', 'wool') == 'wool':
            f2_obj(pfx + (' Arm L' if side > 0 else ' Arm R'), c_wool_bm(sp, pal, seed + side*3, lump=BP.get('lump', 0.14), freq=BP.get('freq', 1.8)), [M['wool']], root, coll)
        elif BP.get('arm_mode') == 'skin':
            ab = bmesh.new(); f2_sweep(ab, path, [BP.get('arm_skin_r', 0.075)]*len(path), ring=16, closed=False, caps=True)
            bmesh.ops.recalc_face_normals(ab, faces=ab.faces[:])
            f2_obj(pfx + (' Arm L' if side > 0 else ' Arm R'), ab, [M['limb']], root, coll)
        hp, hd = c_hand_frame(path)
        up = Vector((0, 0, 1)) if abs(hd.z) < 0.9 else Vector((1, 0, 0))
        Y = up.cross(hd).normalized(); Z = hd.cross(Y).normalized()
        hc = hp + hd*0.035
        hb = bmesh.new()
        c_hoof(hb, hc, hd, Y, Z, BP['hand'], e=(0.7, 0.75, 0.75), gap=0.010)
        f2_obj(pfx + (' Hand L' if side > 0 else ' Hand R'), hb, [M['hoof']], root, coll)
        hands['L' if side > 0 else 'R'] = (hc, hd, Y, Z)
    out['hands'] = hands
    lb = bmesh.new(); hb2 = bmesh.new()
    for s in (-1, 1):
        hip = Vector((0.0, s*BP['leg_y'], BP['hip_z'])) + lift
        foot = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, BP['hoof_h'] + 0.02)) + lift
        path = [hip.lerp(foot, k/7.0) for k in range(8)]
        f2_sweep(lb, path, [BP['leg_r']]*8, ring=14, closed=False, caps=True)
        hc = Vector((BP['foot_dx'] + 0.025, s*BP['leg_y']*1.04, BP['hoof_h']*0.5)) + lift
        c_hoof(hb2, hc, Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), (BP['hoof'][0], BP['hoof'][1], BP['hoof_h']*0.5), e=BP['hoof_e'], gap=0.014)
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    f2_obj(pfx + ' Legs', lb, [M['limb']], root, coll)
    f2_obj(pfx + ' Hooves', hb2, [M['hoof']], root, coll)
    return out

def c_crown_specs(bvh, HP, seed):
    rnd = random.Random(seed)
    specs = []
    for d in c_fib(HP.get('crown_n', 150)):
        if d.z < HP.get('crown_zmin', 0.1): continue
        if d.x > HP.get('crown_fx', 0.30) and d.z < HP.get('crown_fz', 0.55): continue
        loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
        if loc is None: continue
        r = rnd.uniform(*HP.get('crown_r', (0.10, 0.14)))
        specs.append((loc + nrm*(r*0.25), r, 2))
    for fdir, fr in HP.get('forelock', []):
        d = Vector(fdir).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
        if loc is not None:
            specs.append((loc + nrm*fr*0.3, fr, 3))
    return specs

def c_build_char(N, C):
    sc, coll = c_scene()
    pfx = 'FFH C ' + N
    c_clear(pfx)
    seed = C.get('seed', 1)
    root = c_empty(pfx + ' root', coll, None, C.get('pos', (0, 0, 0)), (0, 0, C.get('yaw', 0.0)), C.get('scale', 1.0))
    M = c_char_mats(N, C)
    BP = dict(CAST_BODY, **C.get('body', {}))
    body = c_body(pfx, root, coll, BP, M, C['wool'], seed)
    HP = C['head']
    hpos = Vector(HP.get('pos', (0.10, 0.0, 1.70))) + Vector((0, 0, BP['lift']))
    H = c_empty(pfx + ' head', coll, root, hpos, HP.get('rot', (0, 0, 0)), HP.get('k', 1.0))
    P = dict(CAST_FACE, **HP.get('face', {}))
    R = c_head_R(HP, P['nu'], P['nv'])
    info = c_face(H, coll, R, P, pfx, M)
    bvh = info['bvh']
    E = HP.get('ear')
    if E:
        for s in (-1, 1):
            d = Vector((E['pos'][0], s*E['pos'][1], E['pos'][2])).normalized()
            loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
            rp = loc - nrm*0.03
            ax = Vector((E['dir'][0], s*E['dir'][1], E['dir'][2]))
            inn = Vector(E.get('inner', (1.0, 0.0, 0.4)))
            eb = c_ear(rp, ax, inn, E['L'], E['W'], E['T'], E.get('cup', 0.5))
            bmesh.ops.recalc_face_normals(eb, faces=eb.faces[:])
            f2_obj(pfx + (' Ear L' if s > 0 else ' Ear R'), eb, [M['face'], M['earin']], H, coll)
    if HP.get('crown', True):
        specs = c_crown_specs(bvh, HP, seed + 5)
        if specs:
            f2_obj(pfx + ' Head wool', c_wool_bm(specs, HP.get('crown_pal', C['wool']), seed + 5), [M['wool']], H, coll)
    ctx = dict(N=N, pfx=pfx, root=root, H=H, coll=coll, M=M, info=info, bvh=bvh, body=body, C=C, BP=BP, P=P, sc=sc)
    for fn, kw in C.get('acc', []):
        globals()[fn](ctx, **kw)
    return ctx

def c_test_stage():
    sc, coll = c_scene()
    col4 = globals()['col4']
    w = bpy.data.worlds.get('FFH Cast World') or bpy.data.worlds.new('FFH Cast World')
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background')
    if bg:
        bg.inputs['Color'].default_value = col4('#B9A6E8'); bg.inputs['Strength'].default_value = 0.35
    sc.world = w
    cam = bpy.data.objects.get('FFH Cam Cast Test')
    if cam is None:
        cam = bpy.data.objects.new('FFH Cam Cast Test', bpy.data.cameras.new('FFH Cam Cast Test')); coll.objects.link(cam)
    cam.location = (6.2, -1.2, 1.75)
    tgt = Vector((0.0, 0.0, 1.22))
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (tgt - cam.location).to_track_quat('-Z', 'Y')
    cam.data.lens = 55
    def light(name, loc, power, hexc, size):
        o = bpy.data.objects.get(name)
        if o is None:
            o = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA')); coll.objects.link(o)
        o.location = loc
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat('-Z', 'Y')
        o.data.energy = power; o.data.color = col4(hexc)[:3]; o.data.size = size
        return o
    light('FFH Cast Key', (4.5, -4.0, 5.0), 1400, '#FFE2C4', 3.0)
    light('FFH Cast Fill', (4.0, 4.5, 2.0), 380, '#CFE0FF', 3.0)
    light('FFH Cast Rim P', (-3.5, -3.0, 3.2), 900, '#FF8FD0', 2.0)
    light('FFH Cast Rim C', (-3.5, 3.0, 3.2), 900, '#8FE3FF', 2.0)
    fl = bpy.data.objects.get('FFH Cast Floor')
    if fl is None:
        bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=96, radius=30.0)
        me = bpy.data.meshes.new('FFH Cast Floor'); bm.to_mesh(me); bm.free()
        fl = bpy.data.objects.new('FFH Cast Floor', me); coll.objects.link(fl)
        me.materials.append(f2_mat('FFH Cast Floor', '#F3D7F0', rough=0.6))
    sc.camera = cam
    return sc

# ---- patch: scene switch

_c_build_char_inner = c_build_char
def c_build_char(N, C):
    sc, coll = c_scene()
    win = bpy.context.window
    old = win.scene if win else None
    if win:
        win.scene = sc
    try:
        return _c_build_char_inner(N, C)
    finally:
        pass

# ---- part 4 accessories A

def c_chaikin(pts, it=2):
    for _ in range(it):
        out = []; n = len(pts)
        for i in range(n):
            p, q = pts[i], pts[(i+1) % n]
            out.append(p.lerp(q, 0.25)); out.append(p.lerp(q, 0.75))
        pts = out
    return pts

def c_poly(shape, **k):
    if shape == 'star':
        n = k.get('n', 5); r2 = k.get('r2', 0.50); rot = k.get('rot', math.pi/2)
        pts = [Vector(((1.0 if j % 2 == 0 else r2)*math.cos(rot + math.pi*j/n), (1.0 if j % 2 == 0 else r2)*math.sin(rot + math.pi*j/n), 0)) for j in range(2*n)]
        pts = c_chaikin(pts, k.get('round', 1))
        return [(p.x, p.y) for p in pts]
    if shape == 'heart':
        out = []
        for j in range(72):
            t = 2*math.pi*j/72
            x = 16*math.sin(t)**3
            y = 13*math.cos(t) - 5*math.cos(2*t) - 2*math.cos(3*t) - math.cos(4*t)
            out.append((x/17.0, (y + 2.5)/16.0))
        return out
    if shape == 'round':
        rx = k.get('rx', 1.0); ry = k.get('ry', 1.0)
        return [(rx*math.cos(2*math.pi*j/56), ry*math.sin(2*math.pi*j/56)) for j in range(56)]
    if shape == 'rrect':
        w = k.get('w', 1.0); h = k.get('h', 0.75); r = k.get('r', 0.35); nc = 8
        out = []
        for cx, cy, a0 in ((w-r, h-r, 0), (-(w-r), h-r, 90), (-(w-r), -(h-r), 180), (w-r, -(h-r), 270)):
            for j in range(nc+1):
                a = math.radians(a0 + 90*j/nc)
                out.append((cx + r*math.cos(a), cy + r*math.sin(a)))
        return out
    raise ValueError(shape)

def c_prism(bm, poly, depth, C, U, V, Wn, bevel=0.0, seg=2):
    vf = [bm.verts.new(C + U*u + V*v + Wn*(depth*0.5)) for (u, v) in poly]
    vb = [bm.verts.new(C + U*u + V*v - Wn*(depth*0.5)) for (u, v) in poly]
    n = len(poly)
    f1 = bm.faces.new(vf); f2 = bm.faces.new(list(reversed(vb)))
    sides = [bm.faces.new((vf[i], vb[i], vb[(i+1) % n], vf[(i+1) % n])) for i in range(n)]
    bmesh.ops.recalc_face_normals(bm, faces=[f1, f2] + sides)
    if bevel > 0:
        edges = list(set(e for f in (f1, f2) for e in f.edges))
        try:
            bmesh.ops.bevel(bm, geom=edges, offset=bevel, offset_type='OFFSET', segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
        except Exception:
            pass

def c_sharp(o, deg=35):
    try:
        o.data.set_sharp_from_angle(angle=math.radians(deg))
    except Exception:
        pass

def c_basis(Wn, up=Vector((0, 0, 1))):
    U = up.cross(Wn).normalized()
    V = Wn.cross(U).normalized()
    return U, V

def c_glossy(name, hexc, rough=0.08, metal=0.0, coat=1.0, emit=None, es=0.0, spec=0.6):
    m = f2_mat(name, hexc, rough=rough, coat=coat, coat_r=0.03, spec=spec)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = globals()['col4'](emit)
        b.inputs['Emission Strength'].default_value = es
    return m

def c_face_x(bvh, y, z, default=0.45):
    loc, nrm, idx, dist = bvh.ray_cast(Vector((3.0, y, z)), Vector((-1.0, 0.0, 0.0)), 6.0)
    return (loc.x if loc is not None else default)

def acc_shades(ctx, shape='star', gx=0.17, gz=0.10, size=0.14, wrap=0.35, gap=0.05, depth=0.035, frame='#FF3FA4', lens='#29C5F6',
               lens_metal=0.0, lens_emit=None, lens_es=0.0, inset=0.76, temple=True, poly_kw=None, bridge_up=0.0, temple_z=None, lens_rough=0.05):
    H, coll, bvh, pfx = ctx['H'], ctx['coll'], ctx['bvh'], ctx['pfx']
    poly = c_poly(shape, **(poly_kw or {}))
    mf = c_glossy(pfx + ' Shade frame', frame, rough=0.22, coat=0.6)
    ml = c_glossy(pfx + ' Shade lens', lens, rough=lens_rough, metal=lens_metal, coat=1.0, emit=lens_emit, es=lens_es)
    fb = bmesh.new(); lb = bmesh.new()
    inner = {}; outer = {}
    us = [u for u, v in poly]
    for s in (-1, 1):
        y = s*gx
        x0 = c_face_x(bvh, y, gz)
        Wn = Vector((math.cos(s*wrap), math.sin(s*wrap), 0.0))
        U, V = c_basis(Wn)
        C = Vector((x0 + gap, y, gz))
        pts = [(u*size, v*size) for (u, v) in poly]
        c_prism(fb, pts, depth, C, U, V, Wn, bevel=depth*0.28)
        pin = [(u*size*inset, v*size*inset) for (u, v) in poly]
        c_prism(lb, pin, depth*0.4, C + Wn*(depth*0.40), U, V, Wn, bevel=depth*0.12)
        umax, umin = max(us)*size, min(us)*size
        outer[s] = C + U*((umax if s > 0 else umin)*0.96)
        inner[s] = C + U*((umin if s > 0 else umax)*0.96)
    mid = (inner[1] + inner[-1])*0.5 + Vector((0.01, 0, bridge_up))
    f2_sweep(fb, [inner[-1], inner[-1].lerp(mid, 0.6), mid, inner[1].lerp(mid, 0.6), inner[1]], [depth*0.32]*5, ring=12, closed=False, caps=True)
    if temple:
        tz = gz if temple_z is None else temple_z
        for s in (-1, 1):
            pts = [outer[s]]
            x_start = outer[s].x
            for k in range(1, 7):
                x = x_start - (x_start + 0.10)*k/6.0
                loc, nrm, idx, dist = bvh.ray_cast(Vector((x, s*3.0, tz)), Vector((0, -s, 0)), 6.0)
                if loc is not None:
                    pts.append(loc + nrm*0.028)
            if len(pts) > 2:
                pts = globals()['catmull_open'](pts, 6)
                f2_sweep(fb, pts, [depth*0.26]*len(pts), ring=10, closed=False, caps=True)
    o1 = f2_obj(pfx + ' Shades', fb, [mf], H, coll); c_sharp(o1)
    o2 = f2_obj(pfx + ' Lenses', lb, [ml], H, coll); c_sharp(o2)
    return o1

def c_mat_spiral(name, colors, zscale=6.0, turns=1.0, rough=0.35, coat=0.5, polar=False):
    col4 = globals()['col4']
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); b = N('ShaderNodeBsdfPrincipled'); L(b.outputs[0], out.inputs[0])
    tc = N('ShaderNodeTexCoord'); sx = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sx.inputs['Vector'])
    at = N('ShaderNodeMath'); at.operation = 'ARCTAN2'; L(sx.outputs['Y'], at.inputs[0]); L(sx.outputs['X'], at.inputs[1])
    ang = N('ShaderNodeMath'); ang.operation = 'MULTIPLY'; ang.inputs[1].default_value = turns/(2*math.pi); L(at.outputs[0], ang.inputs[0])
    if polar:
        ln = N('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L(tc.outputs['Object'], ln.inputs[0])
        zs = N('ShaderNodeMath'); zs.operation = 'MULTIPLY'; zs.inputs[1].default_value = zscale; L(ln.outputs['Value'], zs.inputs[0])
    else:
        zs = N('ShaderNodeMath'); zs.operation = 'MULTIPLY'; zs.inputs[1].default_value = zscale; L(sx.outputs['Z'], zs.inputs[0])
    ad = N('ShaderNodeMath'); ad.operation = 'ADD'; L(ang.outputs[0], ad.inputs[0]); L(zs.outputs[0], ad.inputs[1])
    fr = N('ShaderNodeMath'); fr.operation = 'FRACT'; L(ad.outputs[0], fr.inputs[0])
    rp = N('ShaderNodeValToRGB'); rp.color_ramp.interpolation = 'CONSTANT'
    els = rp.color_ramp.elements
    while len(els) < len(colors):
        els.new(0.5)
    for j, c in enumerate(colors):
        els[j].position = j/len(colors); els[j].color = col4(c)
    L(fr.outputs[0], rp.inputs['Fac']); L(rp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.08
    return m

def c_lathe(bm, prof, seg, M4):
    rings = []
    for (z, r) in prof:
        if r < 1e-5:
            rings.append([bm.verts.new(M4 @ Vector((0, 0, z)))])
        else:
            rings.append([bm.verts.new(M4 @ Vector((r*math.cos(2*math.pi*k/seg), r*math.sin(2*math.pi*k/seg), z))) for k in range(seg)])
    for a, b in zip(rings[:-1], rings[1:]):
        if len(a) == 1 and len(b) > 1:
            for k in range(seg):
                bm.faces.new((a[0], b[(k+1) % seg], b[k]))
        elif len(b) == 1 and len(a) > 1:
            for k in range(seg):
                bm.faces.new((a[k], a[(k+1) % seg], b[0]))
        elif len(a) > 1 and len(b) > 1:
            for k in range(seg):
                bm.faces.new((a[k], a[(k+1) % seg], b[(k+1) % seg], b[k]))

def c_frame_m4(C, Zax, Xhint=Vector((1, 0, 0))):
    Z = Zax.normalized()
    X = (Xhint - Z*Xhint.dot(Z))
    if X.length < 1e-4:
        X = Vector((0, 1, 0)) - Z*Z.y
    X.normalize(); Y = Z.cross(X)
    M = Matrix((X, Y, Z)).transposed().to_4x4()
    M.translation = C
    return M

def acc_party_hat(ctx, h=0.62, rb=0.20, pos_dir=(0.12, -0.30, 1.0), lean=0.35, colors=None, pom='#5CE1E6', band='#FFD23F'):
    H, coll, bvh, pfx = ctx['H'], ctx['coll'], ctx['bvh'], ctx['pfx']
    colors = colors or ['#FF4D6D', '#FF9F1C', '#FFE14D', '#3DDC84', '#36B5FF', '#9B5DE5']
    d = Vector(pos_dir).normalized()
    loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
    axis = (nrm*(1-lean) + d*lean).normalized()
    base = loc + nrm*0.06
    bm = bmesh.new()
    prof = [(0.0, 0.0), (0.0, rb)] + [(h*k/24.0, rb*(1 - k/24.0)**1.08) for k in range(1, 24)] + [(h, 0.0)]
    c_lathe(bm, prof, 48, Matrix.Identity(4))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m = c_mat_spiral(pfx + ' Hat', colors, zscale=4.0/h, turns=1.0)
    o = f2_obj(pfx + ' Hat', bm, [m], H, coll)
    o.location = base
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(axis)
    tb = bmesh.new()
    globals()['add_torus'](tb, c_frame_m4(base + axis*0.012, axis), rb*0.98, 0.026, 48, 12)
    f2_obj(pfx + ' Hat band', tb, [c_glossy(pfx + ' Hat band', band, rough=0.25, coat=0.6)], H, coll)
    pb = c_wool_bm([(base + axis*(h + 0.03), 0.085, 3)], [pom], 77, lump=0.22, freq=2.4)
    f2_obj(pfx + ' Hat pom', pb, [ctx['M']['wool']], H, coll)

def acc_eyes(ctx, gx=0.16, gz=0.12, R=0.11, out=0.55, irisL='#2BB8FF', irisR='#FF2E9E', lookL=(1.0, 0.35, 0.25), lookR=(1.0, -0.40, -0.20),
             iris_ang=0.62, pupil_ang=0.30, rim='#E8455E', rim_r=0.022, sclera='#FFF8F4'):
    H, coll, bvh, pfx = ctx['H'], ctx['coll'], ctx['bvh'], ctx['pfx']
    col4 = globals()['col4']
    mw = c_glossy(pfx + ' Sclera', sclera, rough=0.12, coat=0.8)
    mp = c_glossy(pfx + ' Pupil', '#0B0B10', rough=0.05, coat=1.0)
    mc = c_glossy(pfx + ' Catch', '#FFFFFF', rough=0.1, coat=0.0, emit='#FFFFFF', es=6.0)
    mr = f2_mat(pfx + ' EyeRim', rim, rough=0.4, sss=0.2)
    for s, ic, look in ((1, irisL, lookL), (-1, irisR, lookR)):
        tag = 'L' if s > 0 else 'R'
        y = s*gx
        loc, nrm, idx, dist = bvh.ray_cast(Vector((3.0, y, gz)), Vector((-1, 0, 0)), 6.0)
        nrm = nrm.normalized()
        C = loc + nrm*(R*out)
        mi = c_glossy(pfx + ' Iris ' + tag, ic, rough=0.08, coat=1.0, emit=ic, es=0.6)
        eb = bmesh.new(); bmesh.ops.create_uvsphere(eb, u_segments=40, v_segments=24, radius=R, matrix=Matrix.Translation(C))
        f2_obj(pfx + ' Eye ' + tag, eb, [mw], H, coll)
        g = Vector(look).normalized()
        for nm, rad, angc, mat in (('Iris', 1.010, iris_ang, mi), ('Pupil', 1.020, pupil_ang, mp)):
            cb = bmesh.new()
            r = bmesh.ops.create_uvsphere(cb, u_segments=48, v_segments=32, radius=R*rad, matrix=Matrix.Translation(C))
            kill = [v for v in cb.verts if (v.co - C).normalized().dot(g) < math.cos(angc)]
            bmesh.ops.delete(cb, geom=kill, context='VERTS')
            f2_obj(pfx + ' ' + nm + ' ' + tag, cb, [mat], H, coll)
        cpos = C + (g + Vector((0.0, 0.25, 0.55))).normalized()*R*1.03
        kb = bmesh.new(); bmesh.ops.create_uvsphere(kb, u_segments=16, v_segments=10, radius=R*0.12, matrix=Matrix.Translation(cpos))
        f2_obj(pfx + ' Catch ' + tag, kb, [mc], H, coll)
        rb = bmesh.new()
        globals()['add_torus'](rb, c_frame_m4(C - nrm*(R*0.38), nrm), R*0.93, rim_r, 48, 12)
        f2_obj(pfx + ' Lid ' + tag, rb, [mr], H, coll)

def acc_sprinkles(ctx, n=70, colors=('#FF5FA2', '#3FC5FF', '#FFE14D', '#7CF2B8', '#B48CFF', '#FF9A3C'), L=0.045, r=0.012, seed=9, include_head=True):
    pfx, coll = ctx['pfx'], ctx['coll']
    col4 = globals()['col4']
    rnd = random.Random(seed)
    m = bpy.data.materials.get('FFH C Sprinkle')
    if m is None:
        m = bpy.data.materials.new('FFH C Sprinkle'); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0], o.inputs[0])
        at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'sc'
        nt.links.new(at.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = 0.3; b.inputs['Coat Weight'].default_value = 0.7; b.inputs['Coat Roughness'].default_value = 0.05
    targets = [ctx['body']['wool']]
    hw = bpy.data.objects.get(pfx + ' Head wool')
    if include_head and hw is not None:
        targets.append(hw)
    for tgt in targets:
        me = tgt.data
        bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        cen = sum((v.co for v in me.vertices), Vector())/len(me.vertices)
        bm = bmesh.new(); lay = bm.verts.layers.float_color.new('sc')
        cnt = n if tgt == targets[0] else n//3
        for d in c_fib(cnt*2):
            if rnd.random() < 0.5: continue
            o = cen + d*3.0
            loc, nrm, idx, dist = bvh.ray_cast(o, -d, 6.0)
            if loc is None: continue
            nrm = nrm.normalized()
            tdir = nrm.orthogonal().normalized()
            a = rnd.uniform(0, math.pi)
            tdir = (tdir*math.cos(a) + nrm.cross(tdir)*math.sin(a)).normalized()
            n0 = len(bm.verts)
            f2_superell(bm, loc + nrm*0.012, tdir, nrm.cross(tdir).normalized(), nrm, (L, r, r), e=(0.9, 1.0, 1.0), seg=12, rings=8)
            bm.verts.ensure_lookup_table()
            c = col4(colors[rnd.randrange(len(colors))])
            for i in range(n0, len(bm.verts)):
                bm.verts[i][lay] = c
        f2_obj(pfx + ' Sprinkles ' + tgt.name.split(' ')[-1], bm, [m], tgt.parent, coll)

def acc_goggles(ctx, gx=0.17, gz=0.10, R=0.10, r=0.026, gap=0.05, wrap=0.35, rim='#9AA2AC', lens='#121418', strap='#6B4A2E', strap_z=None):
    H, coll, bvh, pfx = ctx['H'], ctx['coll'], ctx['bvh'], ctx['pfx']
    mrim = c_glossy(pfx + ' Goggle rim', rim, rough=0.22, metal=1.0, coat=0.2)
    mlen = c_glossy(pfx + ' Goggle lens', lens, rough=0.04, coat=1.0)
    mst = f2_mat(pfx + ' Strap', strap, rough=0.55, sheen=0.2)
    rb = bmesh.new(); lb = bmesh.new(); sb = bmesh.new()
    ends = {}
    for s in (-1, 1):
        y = s*gx
        x0 = c_face_x(bvh, y, gz)
        Wn = Vector((math.cos(s*wrap), math.sin(s*wrap), 0.0))
        C = Vector((x0 + gap, y, gz))
        M4 = c_frame_m4(C, Wn, Vector((0, 0, 1)))
        globals()['add_torus'](rb, M4, R, r, 48, 14)
        cup = c_frame_m4(C - Wn*0.03, Wn, Vector((0, 0, 1)))
        c_lathe(rb, [(-0.01, R*1.02), (0.035, R*1.05), (0.045, R*0.9)], 40, c_frame_m4(C - Wn*0.05, Wn, Vector((0, 0, 1))))
        prof = [(0.0, R*0.98)] + [(0.035*math.sin(math.pi/2*k/8.0), R*0.98*math.cos(math.pi/2*k/8.0)) for k in range(1, 9)]
        c_lathe(lb, prof, 40, c_frame_m4(C - Wn*0.008, Wn, Vector((0, 0, 1))))
        U, V = c_basis(Wn)
        ends[s] = C + (U if s > 0 else -U)*(R + r*0.6)
    mid1 = ends[1] if False else None
    inner_l = Vector((c_face_x(bvh, gx - R, gz) + gap*0.8, gx - R - r*0.3, gz))
    inner_r = Vector((c_face_x(bvh, -gx + R, gz) + gap*0.8, -gx + R + r*0.3, gz))
    f2_sweep(rb, [inner_r, (inner_r + inner_l)*0.5 + Vector((0.015, 0, 0.01)), inner_l], [r*0.7]*3, ring=10, closed=False, caps=True)
    sz = gz if strap_z is None else strap_z
    pts = []
    for k in range(25):
        ang = math.radians(60 + 240*k/24.0)
        d = Vector((math.cos(ang), math.sin(ang), 0.0))
        loc, nrm, idx, dist = bvh.ray_cast(Vector((0, 0, sz)) + d*3.0, -d, 6.0)
        if loc is not None:
            pts.append(loc + nrm*0.02)
    if len(pts) > 3:
        f2_sweep(sb, pts, [0.022]*len(pts), ring=10, closed=False, caps=True)
    o1 = f2_obj(pfx + ' Goggles', rb, [mrim], H, coll)
    f2_obj(pfx + ' Goggle lenses', lb, [mlen], H, coll)
    if len(sb.verts):
        f2_obj(pfx + ' Strap', sb, [mst], H, coll)
    else:
        sb.free()

# ---- part 5: hooves + better wool
def c_hoof(bm, C, X, Y, Z, h, e=(0.6, 0.6, 0.5), gap=0.012):
    hy = h[1]*0.5
    for s in (-1, 1):
        Ct = C + Y*(s*(hy + gap*0.5))
        f2_superell(bm, Ct, X, Y, Z, (h[0], hy, h[2]), e=e, seg=20, rings=12)

def c_wool_mat(name='FFH C Wool', rebuild=False):
    col4 = globals()['col4']
    m = bpy.data.materials.get(name)
    if m is not None and not rebuild:
        return m
    m = m or bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); b = N('ShaderNodeBsdfPrincipled'); L(b.outputs[0], out.inputs[0])
    at = N('ShaderNodeAttribute'); at.attribute_name = 'wc'; at.attribute_type = 'GEOMETRY'
    ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = 0.10
    mr = N('ShaderNodeMapRange'); mr.clamp = True
    mr.inputs['From Min'].default_value = 0.15; mr.inputs['From Max'].default_value = 1.0
    rp = N('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].position = 0.0; rp.color_ramp.elements[0].color = col4('#7A6052')
    rp.color_ramp.elements[1].position = 1.0; rp.color_ramp.elements[1].color = (1, 1, 1, 1)
    e = rp.color_ramp.elements.new(0.55); e.color = col4('#DCCFC6')
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    f2_sock(mx.inputs, 'Factor', 'VALUE').default_value = 1.0
    L(ao.outputs['AO'], mr.inputs['Value']); L(mr.outputs['Result'], rp.inputs['Fac'])
    L(at.outputs['Color'], f2_sock(mx.inputs, 'A', 'RGBA')); L(rp.outputs['Color'], f2_sock(mx.inputs, 'B', 'RGBA'))
    L(f2_sock(mx.outputs, 'Result', 'RGBA'), b.inputs['Base Color'])
    tc = N('ShaderNodeTexCoord')
    vo = N('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 26.0
    nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 48.0; nz.inputs['Detail'].default_value = 6.0
    L(tc.outputs['Object'], vo.inputs['Vector']); L(tc.outputs['Object'], nz.inputs['Vector'])
    ad = N('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'
    L(vo.outputs['Distance'], ad.inputs[0]); ad.inputs[1].default_value = 0.8; L(nz.outputs['Fac'], ad.inputs[2])
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.40; bp.inputs['Distance'].default_value = 0.02
    L(ad.outputs[0], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.85
    b.inputs['Sheen Weight'].default_value = 0.75
    b.inputs['Sheen Roughness'].default_value = 0.5
    b.inputs['Subsurface Weight'].default_value = 0.2
    b.inputs['Subsurface Radius'].default_value = (1.0, 0.85, 0.7)
    b.inputs['Subsurface Scale'].default_value = 0.05
    b.inputs['Specular IOR Level'].default_value = 0.4
    return m

# ---- part 6: trampoline, drool
def acc_trampoline(ctx, R=1.05, z=0.42, pad='#FF4FA3', net='#2CC9C0', matc='#1B1C2B', star='#FF5FB0', ring='#F2C14E', legs='#D9A93A', n_legs=6):
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    mpad = f2_mat(pfx + ' Tramp pad', pad, rough=0.4, sheen=0.3, coat=0.3)
    mnet = f2_mat(pfx + ' Tramp net', net, rough=0.5)
    mmat = f2_mat(pfx + ' Tramp mat', matc, rough=0.7)
    mstar = c_glossy(pfx + ' Tramp star', star, rough=0.3, coat=0.3, emit=star, es=0.6)
    mgold = c_glossy(pfx + ' Tramp gold', legs, rough=0.25, metal=1.0, coat=0.3)
    ab = globals()['add_torus']
    pb = bmesh.new(); ab(pb, Matrix.Translation((0, 0, z)), R, 0.075, 96, 16)
    f2_obj(pfx + ' Tramp pad', pb, [mpad], root, coll)
    nb = bmesh.new(); ab(nb, Matrix.Translation((0, 0, z - 0.01)), R*0.915, 0.03, 96, 10)
    f2_obj(pfx + ' Tramp net', nb, [mnet], root, coll)
    mb = bmesh.new(); bmesh.ops.create_cone(mb, cap_ends=True, cap_tris=False, segments=96, radius1=R*0.90, radius2=R*0.90, depth=0.02, matrix=Matrix.Translation((0, 0, z - 0.015)))
    f2_obj(pfx + ' Tramp mat', mb, [mmat], root, coll)
    sb = bmesh.new()
    U, V = Vector((1, 0, 0)), Vector((0, 1, 0))
    c_prism(sb, [(u*R*0.52, v*R*0.52) for (u, v) in c_poly('star', r2=0.42, round=0)], 0.006, Vector((0, 0, z - 0.002)), U, V, Vector((0, 0, 1)))
    ab(sb, Matrix.Translation((0, 0, z - 0.003)), R*0.62, 0.012, 96, 8)
    f2_obj(pfx + ' Tramp star', sb, [mstar], root, coll)
    gb = bmesh.new()
    for k in range(n_legs):
        a = 2*math.pi*(k + 0.5)/n_legs
        top = Vector((R*math.cos(a), R*math.sin(a), z - 0.05)); bot = Vector((R*1.03*math.cos(a), R*1.03*math.sin(a), 0.0))
        f2_sweep(gb, [top.lerp(bot, j/5.0) for j in range(6)], [0.03]*6, ring=12, closed=False, caps=True)
    for k in range(40):
        a = 2*math.pi*k/40
        p0 = Vector((R*0.90*math.cos(a), R*0.90*math.sin(a), z - 0.012)); p1 = Vector((R*0.995*math.cos(a), R*0.995*math.sin(a), z - 0.02))
        f2_sweep(gb, [p0, p0.lerp(p1, 0.5), p1], [0.008]*3, ring=6, closed=False, caps=True)
    f2_obj(pfx + ' Tramp frame', gb, [mgold], root, coll)

def acc_drool(ctx, length=0.22, r=0.006, drop=0.02):
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    tg = bpy.data.objects.get(pfx + ' Tongue')
    if tg is None:
        return
    down = (H.matrix_world.to_3x3().inverted() @ Vector((0, 0, -1))).normalized()
    vs = [v.co for v in tg.data.vertices]
    tip = min(vs, key=lambda p: p.dot(-down))
    tip = max(vs, key=lambda p: p.dot(down))
    pts = [tip + down*(length*k/7.0) + Vector((0.012*math.sin(k*0.9), 0, 0)) for k in range(8)]
    m = c_glossy(pfx + ' Drool', '#FF8FB8', rough=0.05, coat=1.0)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Transmission Weight'].default_value = 0.55
    bm = bmesh.new()
    f2_sweep(bm, pts, [r*(1.2 - 0.4*k/7.0) for k in range(8)], ring=8, closed=False, caps=True)
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=drop, matrix=Matrix.Translation(pts[-1] + down*drop*0.6))
    f2_obj(pfx + ' Drool', bm, [m], H, coll)

# ---- part 7: smooth eye caps, candy gems
def c_sphere_cap(bm, C, R, g, ang, rings=8, seg=48):
    g = g.normalized(); U = g.orthogonal().normalized(); V = g.cross(U)
    top = bm.verts.new(C + g*R); prev = [top]
    for i in range(1, rings+1):
        th = ang*i/rings
        ring = [bm.verts.new(C + (g*math.cos(th) + (U*math.cos(2*math.pi*k/seg) + V*math.sin(2*math.pi*k/seg))*math.sin(th))*R) for k in range(seg)]
        for k in range(seg):
            if len(prev) == 1:
                bm.faces.new((prev[0], ring[k], ring[(k+1) % seg]))
            else:
                bm.faces.new((prev[k], ring[k], ring[(k+1) % seg], prev[(k+1) % seg]))
        prev = ring

def c_darken(hexc, k):
    h = hexc.lstrip('#'); r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return '#%02X%02X%02X' % (int(r*k), int(g*k), int(b*k))

def acc_eyes(ctx, gx=0.16, gz=0.12, R=0.11, out=0.55, irisL='#2BB8FF', irisR='#FF2E9E', lookL=(1.0, 0.35, 0.25), lookR=(1.0, -0.40, -0.20),
             iris_ang=0.62, pupil_ang=0.30, rim='#E8455E', rim_r=0.022, sclera='#FFF8F4'):
    H, coll, bvh, pfx = ctx['H'], ctx['coll'], ctx['bvh'], ctx['pfx']
    mw = c_glossy(pfx + ' Sclera', sclera, rough=0.12, coat=0.8)
    b = next(n for n in mw.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Subsurface Weight'].default_value = 0.15; b.inputs['Subsurface Radius'].default_value = (1.0, 0.3, 0.3); b.inputs['Subsurface Scale'].default_value = 0.02
    mp = c_glossy(pfx + ' Pupil', '#0B0B10', rough=0.05, coat=1.0)
    mc = c_glossy(pfx + ' Catch', '#FFFFFF', rough=0.1, coat=0.0, emit='#FFFFFF', es=6.0)
    mr = f2_mat(pfx + ' EyeRim', rim, rough=0.4, sss=0.2)
    for s, ic, look in ((1, irisL, lookL), (-1, irisR, lookR)):
        tag = 'L' if s > 0 else 'R'
        loc, nrm, idx, dist = bvh.ray_cast(Vector((3.0, s*gx, gz)), Vector((-1, 0, 0)), 6.0)
        nrm = nrm.normalized()
        C = loc + nrm*(R*out)
        mi = c_glossy(pfx + ' Iris ' + tag, ic, rough=0.08, coat=1.0, emit=ic, es=0.5)
        ml = c_glossy(pfx + ' Limbal ' + tag, c_darken(ic, 0.45), rough=0.1, coat=1.0)
        eb = bmesh.new(); bmesh.ops.create_uvsphere(eb, u_segments=48, v_segments=28, radius=R, matrix=Matrix.Translation(C))
        f2_obj(pfx + ' Eye ' + tag, eb, [mw], H, coll)
        g = Vector(look).normalized()
        for nm, rad, angc, mat in (('Limbal', 1.006, iris_ang, ml), ('Iris', 1.010, iris_ang*0.88, mi), ('Pupil', 1.016, pupil_ang, mp)):
            cb = bmesh.new(); c_sphere_cap(cb, C, R*rad, g, angc, rings=8, seg=56)
            bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:])
            f2_obj(pfx + ' ' + nm + ' ' + tag, cb, [mat], H, coll)
        cpos = C + (g + Vector((0.0, 0.25, 0.55))).normalized()*R*1.03
        kb = bmesh.new(); bmesh.ops.create_uvsphere(kb, u_segments=16, v_segments=10, radius=R*0.12, matrix=Matrix.Translation(cpos))
        f2_obj(pfx + ' Catch ' + tag, kb, [mc], H, coll)
        rb = bmesh.new()
        globals()['add_torus'](rb, c_frame_m4(C - nrm*(R*0.38), nrm), R*0.93, rim_r, 48, 12)
        f2_obj(pfx + ' Lid ' + tag, rb, [mr], H, coll)

def acc_sprinkles(ctx, n=50, colors=('#3FA9FF', '#2EE6D6', '#FF4FA3', '#7CF26B', '#B58CFF', '#FFD23F'), size=0.04, seed=9, include_head=True, front_bias=0.45, L=None, r=None):
    pfx, coll = ctx['pfx'], ctx['coll']
    col4 = globals()['col4']
    rnd = random.Random(seed)
    m = bpy.data.materials.get('FFH C Gem')
    if m is None:
        m = bpy.data.materials.new('FFH C Gem'); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0], o.inputs[0])
        at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'sc'
        nt.links.new(at.outputs['Color'], b.inputs['Base Color']); nt.links.new(at.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = 0.35
        b.inputs['Roughness'].default_value = 0.12; b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = 0.03
        b.inputs['Subsurface Weight'].default_value = 0.3; b.inputs['Subsurface Scale'].default_value = 0.01
    shapes = ['drop', 'tri', 'star', 'bead']
    tri = [(math.cos(math.pi/2 + 2*math.pi*k/3), math.sin(math.pi/2 + 2*math.pi*k/3)) for k in range(3)]
    star = c_poly('star', r2=0.5, round=0)
    targets = [ctx['body']['wool']]
    hw = bpy.data.objects.get(pfx + ' Head wool')
    if include_head and hw is not None:
        targets.append(hw)
    for ti, tgt in enumerate(targets):
        me = tgt.data
        bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        cen = sum((v.co for v in me.vertices), Vector())/len(me.vertices)
        bm = bmesh.new(); lay = bm.verts.layers.float_color.new('sc')
        cnt = n if ti == 0 else max(4, n//5)
        placed = 0; tries = 0
        while placed < cnt and tries < cnt*20:
            tries += 1
            d = Vector((rnd.gauss(front_bias, 0.6), rnd.gauss(0, 0.7), rnd.gauss(0.1, 0.6))).normalized()
            loc, nrm, idx, dist = bvh.ray_cast(cen + d*3.0, -d, 6.0)
            if loc is None: continue
            nrm = nrm.normalized()
            t1 = nrm.orthogonal().normalized(); a = rnd.uniform(0, 2*math.pi)
            U = (t1*math.cos(a) + nrm.cross(t1)*math.sin(a)).normalized(); V = nrm.cross(U).normalized()
            sz = size*rnd.uniform(0.75, 1.25)
            n0 = len(bm.verts)
            shp = shapes[rnd.randrange(len(shapes))]
            C = loc + nrm*(sz*0.35)
            if shp == 'tri':
                c_prism(bm, [(u*sz, v*sz) for u, v in tri], sz*0.55, C, U, V, nrm)
            elif shp == 'star':
                c_prism(bm, [(u*sz*1.1, v*sz*1.1) for u, v in star], sz*0.45, C, U, V, nrm)
            elif shp == 'drop':
                r = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=1.0)
                for v in r['verts']:
                    x, y, z = v.co
                    k = 1.0 - 0.75*max(0.0, x)
                    v.co = C + U*(x*sz*1.3) + V*(y*sz*0.7*k) + nrm*(z*sz*0.45*k)
            else:
                bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=sz*0.55, matrix=Matrix.Translation(C))
            bm.verts.ensure_lookup_table()
            c = col4(colors[rnd.randrange(len(colors))])
            for i in range(n0, len(bm.verts)):
                bm.verts[i][lay] = c
            placed += 1
        o = f2_obj(pfx + ' Gems ' + str(ti), bm, [m], tgt.parent, coll)
        c_sharp(o, 30)

# ---- part 8: accessories B (cap, jetpack, helmet, cape, boots, coat, skateboard, lollipop, chain, bolt, god)
def c_ring_pts(bvh, n, c, off, nphi=64, center=Vector((0, 0, 0))):
    n = n.normalized(); e1 = n.orthogonal().normalized(); e2 = n.cross(e1)
    s = math.sqrt(max(0.0, 1 - c*c)); out = []
    for k in range(nphi):
        ph = 2*math.pi*k/nphi
        d = (n*c + (e1*math.cos(ph) + e2*math.sin(ph))*s).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(center + d*3.0, -d, 6.0)
        out.append((loc + nrm.normalized()*off) if loc is not None else center + d*0.5)
    return out

def c_grid(bm, rings, cap_pt=None, closed=True):
    vr = [[bm.verts.new(p) for p in ring] for ring in rings]
    n = len(rings[0]); m = n if closed else n-1
    for a, b in zip(vr[:-1], vr[1:]):
        for k in range(m):
            bm.faces.new((a[k], a[(k+1) % n], b[(k+1) % n], b[k]))
    if cap_pt is not None:
        c = bm.verts.new(cap_pt)
        for k in range(m):
            bm.faces.new((vr[-1][k], vr[-1][(k+1) % n], c))
    return vr

def acc_cap(ctx, color='#3F9E4D', band='#E8913A', badge='#F4E9CF', tilt=(-0.30, 0.0, 1.0), c0=0.42, off=0.05, band_r=0.034):
    H, coll, bvh, pfx = ctx['H'], ctx['coll'], ctx['bvh'], ctx['pfx']
    n = Vector(tilt).normalized()
    cs = [c0 + (0.985 - c0)*(1 - (1 - k/14.0)**1.6) for k in range(15)]
    rings = [c_ring_pts(bvh, n, c, off) for c in cs]
    top = rings[-1]; cap_pt = sum(top, Vector())/len(top) + n*0.01
    bm = bmesh.new(); c_grid(bm, rings, cap_pt)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mcap = f2_mat(pfx + ' Cap', color, rough=0.45, sheen=0.3, coat=0.25, coat_r=0.2)
    f2_obj(pfx + ' Cap', bm, [mcap], H, coll)
    bb = bmesh.new()
    rim = c_ring_pts(bvh, n, c0, off*0.8)
    f2_sweep(bb, rim, [band_r]*len(rim), ring=12, closed=True)
    bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
    f2_obj(pfx + ' Cap band', bb, [f2_mat(pfx + ' Cap band', band, rough=0.5, sheen=0.2)], H, coll)
    d = (Vector((1.0, 0.0, 0.0))*0.62 + n*0.78).normalized()
    loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
    if loc is not None:
        nrm = nrm.normalized(); C = loc + nrm*(off + 0.012)
        dbm = bmesh.new()
        c_lathe(dbm, [(-0.012, 0.0), (-0.012, 0.075), (0.008, 0.075), (0.012, 0.06), (0.012, 0.0)], 40, c_frame_m4(C, nrm, Vector((0, 0, 1))))
        c_lathe(dbm, [(0.012, 0.0), (0.012, 0.042), (0.02, 0.038), (0.02, 0.0)], 32, c_frame_m4(C, nrm, Vector((0, 0, 1))))
        bmesh.ops.recalc_face_normals(dbm, faces=dbm.faces[:])
        o = f2_obj(pfx + ' Cap badge', dbm, [c_glossy(pfx + ' Cap badge', badge, rough=0.3, coat=0.5)], H, coll); c_sharp(o)

def acc_jetpack(ctx, color='#E9B949', x=-0.62, y=0.20, z=1.02, h=0.62, r=0.13):
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    lift = ctx['BP']['lift']
    m = c_glossy(pfx + ' Jetpack', color, rough=0.25, metal=0.7, coat=0.6)
    md = c_glossy(pfx + ' Nozzle', '#2B2B30', rough=0.3, metal=0.8, coat=0.3)
    bm = bmesh.new(); bn = bmesh.new()
    for s in (-1, 1):
        base = Vector((x, s*y, z - h*0.5 + lift))
        prof = [(0.0, 0.0)] + [(r*(1 - math.cos(math.pi/2*k/6.0)), r*math.sin(math.pi/2*k/6.0)) for k in range(1, 7)]
        prof += [(h - r*(1 - math.cos(math.pi/2*k/6.0)), r*math.sin(math.pi/2*k/6.0)) for k in range(6, 0, -1)] + [(h, 0.0)]
        c_lathe(bm, prof, 36, Matrix.Translation(base))
        c_lathe(bn, [(0.0, 0.05), (-0.09, 0.08), (-0.09, 0.0)], 24, Matrix.Translation(base + Vector((0, 0, 0.01))))
        globals()['add_torus'](bm, Matrix.Translation(base + Vector((0, 0, h*0.72))), r*1.02, 0.014, 36, 8)
    for zz in (0.25, 0.75):
        p0 = Vector((x, -y, z - h*0.5 + h*zz + lift)); p1 = Vector((x, y, z - h*0.5 + h*zz + lift))
        f2_sweep(bm, [p0.lerp(p1, k/4.0) for k in range(5)], [0.03]*5, ring=10, closed=False, caps=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.recalc_face_normals(bn, faces=bn.faces[:])
    f2_obj(pfx + ' Jetpack', bm, [m], root, coll)
    f2_obj(pfx + ' Nozzles', bn, [md], root, coll)

def acc_helmet(ctx, RH=0.68, front=(1.0, 0.0, 0.05), cf=0.50, zb=-0.52, center=(0.02, 0.0, 0.0), shell='#CBD1D9', rim='#D9A441', visor='#182036', visor_cut=-0.02, rivets=14):
    H, coll, pfx = ctx['H'], ctx['coll'], ctx['pfx']
    C = Vector(center); nf = Vector(front).normalized()
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=48, radius=RH, matrix=Matrix.Translation(C))
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=C + nf*(RH*cf), plane_no=nf, clear_outer=True)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=C + Vector((0, 0, zb)), plane_no=Vector((0, 0, 1)), clear_inner=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ms = c_glossy(pfx + ' Helmet', shell, rough=0.22, metal=0.85, coat=0.4)
    o = f2_obj(pfx + ' Helmet', bm, [ms], H, coll)
    mod = o.modifiers.new('solid', 'SOLIDIFY'); mod.thickness = 0.03; mod.offset = 1.0
    mr = c_glossy(pfx + ' Helmet rim', rim, rough=0.25, metal=1.0, coat=0.3)
    rb = bmesh.new()
    pr = RH*math.sqrt(1 - cf*cf)
    globals()['add_torus'](rb, c_frame_m4(C + nf*(RH*cf), nf, Vector((0, 0, 1))), pr, 0.045, 72, 16)
    zr = math.sqrt(max(0.0, RH*RH - zb*zb))
    globals()['add_torus'](rb, Matrix.Translation(C + Vector((0, 0, zb))), zr, 0.05, 72, 14)
    e1 = nf.orthogonal().normalized(); e2 = nf.cross(e1)
    for k in range(rivets):
        a = 2*math.pi*k/rivets
        p = C + nf*(RH*cf + 0.03) + (e1*math.cos(a) + e2*math.sin(a))*pr
        bmesh.ops.create_uvsphere(rb, u_segments=10, v_segments=6, radius=0.018, matrix=Matrix.Translation(p))
    tip = C + Vector((0, 0, RH))
    f2_sweep(rb, [tip + Vector((0, 0, 0.25*k/4.0)) for k in range(5)], [0.012]*5, ring=8, closed=False, caps=True)
    f2_obj(pfx + ' Helmet rim', rb, [mr], H, coll)
    kb = bmesh.new(); bmesh.ops.create_uvsphere(kb, u_segments=16, v_segments=10, radius=0.045, matrix=Matrix.Translation(tip + Vector((0, 0, 0.27))))
    f2_obj(pfx + ' Antenna ball', kb, [c_glossy(pfx + ' Antenna ball', '#FF4D6D', rough=0.2, emit='#FF4D6D', es=2.0)], H, coll)
    vb = bmesh.new()
    c_sphere_cap(vb, C, RH*0.985, nf, math.acos(cf), rings=14, seg=64)
    bmesh.ops.bisect_plane(vb, geom=vb.verts[:] + vb.edges[:] + vb.faces[:], plane_co=Vector((0, 0, visor_cut)), plane_no=Vector((0, 0, 1)), clear_inner=True)
    bmesh.ops.recalc_face_normals(vb, faces=vb.faces[:])
    mv = c_glossy(pfx + ' Visor', visor, rough=0.03, metal=0.35, coat=1.0)
    f2_obj(pfx + ' Visor', vb, [mv], H, coll)

def acc_cape(ctx, color='#E3384A', top_z=1.40, bot_z=0.36, amax0=1.05, amax1=1.45, pad=0.24, flare=0.16, folds=7, fold_a=0.035):
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r'])
    rows = 26; cols = 40
    rings = []
    for i in range(rows+1):
        v = i/rows
        z = top_z + (bot_z - top_z)*v
        tz = (z - C0.z)/Rr.z
        s = math.sqrt(max(0.35, 1 - min(1.0, tz*tz)))
        rx = (Rr.x*0.9 + pad)*s + flare*v; ry = (Rr.y*0.9 + pad)*s + flare*v
        am = amax0 + (amax1 - amax0)*v
        row = []
        for j in range(cols+1):
            u = -1 + 2*j/cols
            a = math.pi + u*am
            rr = 1.0 + fold_a*math.sin(folds*math.pi*u)*v/0.9
            row.append(Vector((C0.x + rx*rr*math.cos(a), C0.y + ry*rr*math.sin(a), z + lift)))
        rings.append(row)
    bm = bmesh.new(); c_grid(bm, rings, closed=False)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m = f2_mat(pfx + ' Cape', color, rough=0.55, sheen=0.6, sss=0.05)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Sheen Tint'].default_value = (1.0, 0.8, 0.8, 1.0)
    o = f2_obj(pfx + ' Cape', bm, [m], root, coll)
    mod = o.modifiers.new('solid', 'SOLIDIFY'); mod.thickness = 0.025
    cb = bmesh.new()
    for s in (-1, 1):
        p = Vector((C0.x + 0.05, s*0.30, top_z + lift - 0.02))
        bmesh.ops.create_uvsphere(cb, u_segments=16, v_segments=10, radius=0.05, matrix=Matrix.Translation(p))
    f2_obj(pfx + ' Cape clasp', cb, [c_glossy(pfx + ' Clasp', '#F2C14E', rough=0.2, metal=1.0)], root, coll)

def acc_boots(ctx, cuff='#C8955E', sole='#3A2A20'):
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']
    bm = bmesh.new(); sb = bmesh.new()
    for s in (-1, 1):
        x = BP['foot_dx'] + 0.025; y = s*BP['leg_y']*1.04
        globals()['add_torus'](bm, Matrix.Translation((x - 0.01, y, BP['hoof_h'] + 0.02 + lift)), 0.105, 0.04, 36, 12)
        bmesh.ops.create_cone(sb, cap_ends=True, segments=32, radius1=BP['hoof'][0]*1.05, radius2=BP['hoof'][0]*1.05, depth=0.03,
                              matrix=Matrix.Translation((x + 0.01, y, 0.015 + lift)) @ Matrix.Diagonal((1.0, BP['hoof'][1]/BP['hoof'][0], 1.0, 1.0)))
    f2_obj(pfx + ' Boot cuffs', bm, [f2_mat(pfx + ' Boot cuff', cuff, rough=0.6, sheen=0.5)], root, coll)
    f2_obj(pfx + ' Boot soles', sb, [f2_mat(pfx + ' Boot sole', sole, rough=0.7)], root, coll)

def acc_coat(ctx, color='#3B3A40', fleece='#F3E6D2', hem_z=0.48, top_z=1.42, open_bot=0.75, open_top=0.22, pad=0.20, flare=0.08, collar_r=0.115, sleeve_r=0.125):
    root, coll, pfx, BP, M = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M']
    lift = BP['lift']; C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r'])
    rows = 24; cols = 56
    rings = []; meta = []
    for i in range(rows+1):
        z = hem_z + (top_z - hem_z)*i/rows
        tz = (z - C0.z)/Rr.z
        s = math.sqrt(max(0.30, 1 - min(1.0, tz*tz)))
        f = flare*max(0.0, (C0.z - z)/(C0.z - hem_z))
        rx = (Rr.x*0.9 + pad)*s + f; ry = (Rr.y*0.9 + pad)*s + f
        oh = open_bot + (open_top - open_bot)*(i/rows)**0.8
        row = []
        for j in range(cols+1):
            ph = oh + (2*math.pi - 2*oh)*j/cols
            row.append(Vector((C0.x + rx*math.cos(ph), C0.y + ry*math.sin(ph), z + lift)))
        rings.append(row); meta.append((z, rx, ry, oh))
    bm = bmesh.new(); c_grid(bm, rings, closed=False)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mc = f2_mat(pfx + ' Coat', color, rough=0.5, sheen=0.25, coat=0.15, coat_r=0.3)
    o = f2_obj(pfx + ' Coat', bm, [mc], root, coll)
    mod = o.modifiers.new('solid', 'SOLIDIFY'); mod.thickness = 0.035
    rnd = random.Random(5)
    specs = []
    for i in range(0, rows+1):
        for j in (0, cols):
            p = rings[i][j]
            specs.append((p + Vector((0.02, 0, 0)), rnd.uniform(0.055, 0.07), 2))
    for j in range(0, cols+1, 2):
        specs.append((rings[0][j] + Vector((0, 0, -0.01)), rnd.uniform(0.05, 0.065), 2))
    z, rx, ry, oh = meta[-1]
    for k in range(18):
        a = 2*math.pi*k/18
        base = Vector((C0.x + rx*0.95*math.cos(a), C0.y + ry*0.95*math.sin(a), z + lift + 0.02))
        specs.append((base, collar_r*rnd.uniform(0.9, 1.1), 2))
        specs.append((base + Vector((math.cos(a)*0.08, math.sin(a)*0.08, -0.07)), collar_r*0.9, 2))
    sleeves = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body'].get('arm_paths', {}).get(side)
        if not path: continue
        p2 = path[:-1]
        f2_sweep(sleeves, p2, [sleeve_r*(1.0 - 0.15*k/max(1, len(p2)-1)) for k in range(len(p2))], ring=18, closed=False, caps=True)
        end = p2[-1]; d = (p2[-1] - p2[-2]).normalized()
        e1 = d.orthogonal().normalized(); e2 = d.cross(e1)
        for k in range(10):
            a = 2*math.pi*k/10
            specs.append((end + (e1*math.cos(a) + e2*math.sin(a))*sleeve_r*0.85, 0.045, 2))
    bmesh.ops.recalc_face_normals(sleeves, faces=sleeves.faces[:])
    f2_obj(pfx + ' Sleeves', sleeves, [mc], root, coll)
    f2_obj(pfx + ' Fleece', c_wool_bm(specs, [fleece, c_darken(fleece, 0.96)], 21, lump=0.2, freq=2.2), [M['wool']], root, coll)

def acc_skateboard(ctx, deck='#2F5D3A', under='#F2C94C', wheel='#F4E6C6', L=0.52, Wd=0.16, z=0.12, kick=0.12):
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    a = L - Wd
    poly = []
    for k in range(21): poly.append((Wd, -a + 2*a*k/20))
    for k in range(1, 12): t = math.pi*k/12; poly.append((Wd*math.cos(t), a + Wd*math.sin(t)))
    for k in range(21): poly.append((-Wd, a - 2*a*k/20))
    for k in range(1, 12): t = math.pi*k/12; poly.append((-Wd*math.cos(t), -a - Wd*math.sin(t)))
    bm = bmesh.new()
    c_prism(bm, poly, 0.035, Vector((0, 0, z)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for v in bm.verts:
        ay = abs(v.co.y)
        if ay > a*0.62:
            v.co.z += kick*((ay - a*0.62)/(L - a*0.62))**1.6
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        f.material_index = 0 if f.normal.z > 0.6 else 1
    md = f2_mat(pfx + ' Deck grip', deck, rough=0.85)
    mu = c_glossy(pfx + ' Deck', under, rough=0.3, coat=0.6)
    o = f2_obj(pfx + ' Skateboard', bm, [md, mu], root, coll); c_sharp(o, 40)
    wb = bmesh.new(); tb = bmesh.new()
    for sy in (-1, 1):
        yy = sy*a*0.78
        bmesh.ops.create_cube(tb, size=1.0, matrix=Matrix.Translation((0, yy, z - 0.045)) @ Matrix.Diagonal((0.16, 0.06, 0.05, 1.0)))
        f2_sweep(tb, [Vector((-0.15, yy, z - 0.07)), Vector((0, yy, z - 0.07)), Vector((0.15, yy, z - 0.07))], [0.012]*3, ring=8, closed=False, caps=True)
        for sx in (-1, 1):
            bmesh.ops.create_cone(wb, cap_ends=True, segments=24, radius1=0.05, radius2=0.05, depth=0.045,
                                  matrix=Matrix.Translation((sx*0.14, yy, z - 0.07)) @ Matrix.Rotation(math.pi/2, 4, 'Y'))
    f2_obj(pfx + ' Trucks', tb, [c_glossy(pfx + ' Truck', '#A7ADB5', rough=0.3, metal=1.0)], root, coll)
    f2_obj(pfx + ' Wheels', wb, [c_glossy(pfx + ' Wheel', wheel, rough=0.4, coat=0.3)], root, coll)

def acc_lollipop(ctx, hand='L', stick=0.70, R=0.24, th=0.07, colors=None, tilt=0.15):
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ctx['body']['hands'][hand]
    up = Vector((0.15*tilt, 0, 1)).normalized()
    p0 = hc - up*0.08; p1 = hc + up*stick
    sb = bmesh.new(); f2_sweep(sb, [p0.lerp(p1, k/6.0) for k in range(7)], [0.02]*7, ring=12, closed=False, caps=True)
    f2_obj(pfx + ' Lolly stick', sb, [f2_mat(pfx + ' Lolly stick', '#FFFFFF', rough=0.4)], root, coll)
    colors = colors or ['#FF4D6D', '#FFFFFF', '#FF9F1C', '#FFFFFF', '#FFE14D', '#FFFFFF', '#3DDC84', '#FFFFFF', '#36B5FF', '#FFFFFF', '#9B5DE5', '#FFFFFF']
    m = c_mat_spiral(pfx + ' Lolly', colors, zscale=9.0, turns=2.0, rough=0.2, coat=1.0, polar=True)
    db = bmesh.new()
    prof = [(-th*0.5, 0.0)] + [(-th*0.5*math.cos(math.pi/2*k/4.0), R - th*0.5 + th*0.5*math.sin(math.pi/2*k/4.0)) for k in range(5)]
    prof += [(th*0.5*math.sin(math.pi/2*k/4.0), R - th*0.5*(1 - math.cos(math.pi/2*k/4.0))) for k in range(1, 5)] + [(th*0.5, 0.0)]
    prof = [(zz, max(0.0, rr)) for zz, rr in prof]
    c_lathe(db, prof, 64, Matrix.Identity(4))
    bmesh.ops.recalc_face_normals(db, faces=db.faces[:])
    o = f2_obj(pfx + ' Lolly', db, [m], root, coll)
    o.location = p1 + up*(R*0.95)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector((1, 0, 0.0)))

def acc_chain(ctx, c=(0.12, 0.0, 1.28), rad=(0.40, 0.50), drop=0.26, n=44, R=0.040, r=0.012, sx=1.45):
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    lift = ctx['BP']['lift']
    w = ctx['body']['wool']; me = w.data
    bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    cen = Vector(ctx['BP']['torso_c']) + Vector((0, 0, lift))
    pts = []
    for k in range(n):
        ph = 2*math.pi*k/n
        p = Vector((c[0] + rad[0]*math.cos(ph), c[1] + rad[1]*math.sin(ph), c[2] + lift - drop*max(0.0, math.cos(ph))**2))
        d = (p - cen); d.z *= 0.3; d.normalize()
        loc, nrm, idx, dist = bvh.ray_cast(p + d*1.0, -d, 2.0)
        pts.append((loc + nrm.normalized()*0.03) if loc is not None else p)
    pts = f2_smooth_closed(pts, 2, 0.5)
    bm = bmesh.new()
    for k in range(n):
        p = pts[k]; T = (pts[(k+1) % n] - pts[k-1]).normalized()
        nn = (p - cen).normalized()
        Z = nn if k % 2 == 0 else T.cross(nn).normalized()
        X = T
        Y = Z.cross(X).normalized(); Z = X.cross(Y).normalized()
        M4 = Matrix((X, Y, Z)).transposed().to_4x4(); M4.translation = p
        globals()['add_torus'](bm, M4, R, r, 20, 8, sx)
    mg = bpy.data.materials.get('FFH GS Gold') or c_glossy(pfx + ' Gold', '#F2B53C', rough=0.2, metal=1.0)
    f2_obj(pfx + ' Chain', bm, [mg], root, coll)

def acc_bolt(ctx, hand='R', scale=0.38, depth=0.07, up=0.42, roll=-0.25):
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ctx['body']['hands'][hand]
    poly = globals()['BOLT2D']
    C = hc + Vector((0.04, 0, up))
    Wn = Vector((1, 0, 0))
    U = Vector((0, math.cos(roll), math.sin(roll))); V = Wn.cross(U).normalized()
    bm = bmesh.new()
    c_prism(bm, [(u*scale, v*scale) for u, v in poly], depth, C, U, V, Wn, bevel=0.012)
    mb = bpy.data.materials.get('FFH GS Bolt') or c_glossy(pfx + ' Bolt', '#4FC3FF', emit='#4FC3FF', es=2.2)
    o = f2_obj(pfx + ' Bolt', bm, [mb], root, coll); c_sharp(o)
    cb = bmesh.new()
    cx = sum(u for u, v in poly)/len(poly); cy = sum(v for u, v in poly)/len(poly)
    c_prism(cb, [((u - cx)*scale*0.45 + cx*scale, (v - cy)*scale*0.45 + cy*scale) for u, v in poly], depth*0.5, C + Wn*(depth*0.4), U, V, Wn)
    f2_obj(pfx + ' Bolt core', cb, [c_glossy(pfx + ' Bolt core', '#FFFFFF', emit='#FFFFFF', es=4.0)], root, coll)

def c_build_god(C):
    sc, coll = c_scene()
    win = bpy.context.window
    if win: win.scene = sc
    N = 'God'; pfx = 'FFH C ' + N
    c_clear(pfx)
    seed = C.get('seed', 1)
    root = c_empty(pfx + ' root', coll, None, C.get('pos', (0, 0, 0)), (0, 0, C.get('yaw', 0.0)), C.get('scale', 1.0))
    M = c_char_mats(N, C)
    BP = dict(CAST_BODY, **C.get('body', {}))
    body = c_body(pfx, root, coll, BP, M, C['wool'], seed)
    HP = C['head']
    hpos = Vector(HP.get('pos', (0.10, 0.0, 1.70))) + Vector((0, 0, BP['lift']))
    H = c_empty(pfx + ' head', coll, root, hpos, HP.get('rot', (0, 0, 0)), HP.get('k', 1.0))
    src = bpy.data.objects['FFH GS head']
    for o in list(src.children):
        if o.type != 'MESH' or o.hide_render:
            continue
        n = o.copy()
        n.name = pfx + ' ' + o.name.replace('FFH GS ', '')
        coll.objects.link(n)
        n.parent = H; n.matrix_parent_inverse = Matrix.Identity(4)
        n.matrix_basis = o.matrix_basis.copy()
    ctx = dict(N=N, pfx=pfx, root=root, H=H, coll=coll, M=M, info={}, bvh=None, body=body, C=C, BP=BP, sc=sc)
    for fn, kw in C.get('acc', []):
        globals()[fn](ctx, **kw)
    return ctx

# ---- part 9: coat v2 (boxier jacket, fluffier lining, visible sleeves)
def acc_coat(ctx, color='#3B3A40', fleece='#F3E6D2', hem_z=0.50, top_z=1.40, open_bot=0.62, open_top=0.30, pad=0.13, flare=0.05,
             collar_r=0.12, sleeve_r=0.13, se=2.8, shoulder=0.78, lining_r=(0.075, 0.09)):
    root, coll, pfx, BP, M = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M']
    lift = BP['lift']; C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r'])
    rows = 26; cols = 60
    z_sh = hem_z + (top_z - hem_z)*shoulder
    rings = []; meta = []
    for i in range(rows+1):
        z = hem_z + (top_z - hem_z)*i/rows
        tz = (z - C0.z)/Rr.z
        s = max(0.72, math.sqrt(max(0.0, 1 - min(1.0, tz*tz))))
        if z > z_sh:
            q = (z - z_sh)/(top_z - z_sh)
            s *= 1.0 - 0.42*q*q
        f = flare*max(0.0, (C0.z - z)/(C0.z - hem_z))
        rx = (Rr.x*0.9 + pad)*s + f; ry = (Rr.y*0.9 + pad)*s + f
        oh = open_bot + (open_top - open_bot)*(i/rows)**0.8
        row = []
        for j in range(cols+1):
            ph = oh + (2*math.pi - 2*oh)*j/cols
            c, sn = math.cos(ph), math.sin(ph)
            k = (abs(c)**se + abs(sn)**se)**(-1.0/se)
            row.append(Vector((C0.x + rx*c*k*0.92, C0.y + ry*sn*k*0.92, z + lift)))
        rings.append(row); meta.append((z, rx, ry, oh))
    bm = bmesh.new(); c_grid(bm, rings, closed=False)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mc = f2_mat(pfx + ' Coat', color, rough=0.68, sheen=0.35, coat=0.0)
    o = f2_obj(pfx + ' Coat', bm, [mc], root, coll)
    mod = o.modifiers.new('solid', 'SOLIDIFY'); mod.thickness = 0.035
    rnd = random.Random(5)
    specs = []
    cen = Vector((C0.x, C0.y, 0))
    for i in range(0, rows+1):
        for j in (0, cols):
            p = rings[i][j]
            inward = (Vector((cen.x, cen.y, p.z)) - p); inward.z = 0; inward.normalize()
            specs.append((p + Vector((0.03, 0, 0)), rnd.uniform(*lining_r), 2))
            specs.append((p + inward*0.07 + Vector((0.02, 0, 0)), rnd.uniform(*lining_r)*0.9, 2))
    for j in range(0, cols+1, 2):
        specs.append((rings[0][j] + Vector((0, 0, -0.01)), rnd.uniform(0.055, 0.07), 2))
    z, rx, ry, oh = meta[-1]
    for k in range(20):
        a = 2*math.pi*k/20
        base = Vector((C0.x + rx*0.98*math.cos(a), C0.y + ry*0.98*math.sin(a), z + lift + 0.03))
        specs.append((base, collar_r*rnd.uniform(0.9, 1.1), 2))
        specs.append((base + Vector((math.cos(a)*0.10, math.sin(a)*0.10, -0.08)), collar_r*0.95, 2))
    sleeves = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body'].get('arm_paths', {}).get(side)
        if not path: continue
        p2 = path[:-1]
        f2_sweep(sleeves, p2, [sleeve_r*(1.0 - 0.12*k/max(1, len(p2)-1)) for k in range(len(p2))], ring=20, closed=False, caps=True)
        end = p2[-1]; d = (p2[-1] - p2[-2]).normalized()
        e1 = d.orthogonal().normalized(); e2 = d.cross(e1)
        for k in range(11):
            a = 2*math.pi*k/11
            specs.append((end + (e1*math.cos(a) + e2*math.sin(a))*sleeve_r*0.9, 0.05, 2))
    bmesh.ops.recalc_face_normals(sleeves, faces=sleeves.faces[:])
    f2_obj(pfx + ' Sleeves', sleeves, [mc], root, coll)
    f2_obj(pfx + ' Fleece', c_wool_bm(specs, [fleece, c_darken(fleece, 0.96)], 21, lump=0.2, freq=2.2), [M['wool']], root, coll)

# ==== ffh_cast_part10.py
# ---- part 10: body keep-filter + coat v3 (covered wool removed, sherpa lining, pockets, buttons)
def c_coat_open(hem_z, top_z, open_bot, open_top):
    def oh(z):
        t = min(1.0, max(0.0, (z - hem_z)/(top_z - hem_z)))
        return open_bot + (open_top - open_bot)*t**0.8
    return oh

def c_coat_keep(BP, hem_z=0.50, top_z=1.40, open_bot=0.55, open_top=0.30, margin=0.16, **_):
    C0 = Vector(BP['torso_c']); lift = BP.get('lift', 0.0)
    oh = c_coat_open(hem_z, top_z, open_bot, open_top)
    def keep(p):
        z = p.z - lift
        if z < hem_z - 0.03 or z > top_z + 0.06:
            return True
        ph = math.atan2(p.y - C0.y, p.x - C0.x)
        return abs(ph) < oh(z) - margin
    return keep

def c_coat_shape(BP, hem_z, top_z, pad, flare, se, shoulder):
    C0 = Vector(BP['torso_c']); Rr = Vector(BP['torso_r'])
    bx, by = Rr.x*0.93, Rr.y*0.93
    z_sh = hem_z + (top_z - hem_z)*shoulder
    def radii(z):
        tz = (z - C0.z)/Rr.z
        s = max(0.72, math.sqrt(max(0.0, 1 - min(1.0, tz*tz))))
        if z > z_sh:
            q = (z - z_sh)/(top_z - z_sh)
            s *= 1.0 - 0.42*q*q
        f = flare*max(0.0, (C0.z - z)/(C0.z - hem_z))
        return (bx + pad)*s + f, (by + pad)*s + f
    def pt(z, ph, extra=0.0, lift=0.0):
        rx, ry = radii(z)
        c, sn = math.cos(ph), math.sin(ph)
        k = (abs(c)**se + abs(sn)**se)**(-1.0/se)
        return Vector((C0.x + (rx + extra)*c*k, C0.y + (ry + extra)*sn*k, z + lift))
    return radii, pt

def c_add_bump(m, scale=80.0, strength=0.2, dist=0.003, detail=4.0):
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    if b.inputs['Normal'].is_linked:
        return m
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def c_body(pfx, root, coll, BP, M, pal, seed):
    rnd = random.Random(seed)
    lift = Vector((0, 0, BP['lift']))
    C0 = Vector(BP['torso_c']) + lift; Rr = Vector(BP['torso_r'])
    cov = BP.get('coat')
    keep = c_coat_keep(BP, **cov) if cov else BP.get('keep', (lambda p: True))
    specs = []
    for d in c_fib(BP['torso_n']):
        p = C0 + Vector((d.x*Rr.x, d.y*Rr.y, d.z*Rr.z))*0.9
        r = rnd.uniform(*BP['puff_r'])
        if keep(p):
            specs.append((p, r, BP.get('sub', 3)))
    specs.append((C0, 1.0, 3, (Rr.x*0.93, Rr.y*0.93, Rr.z*0.93)))
    if cov:
        cv = dict(hem_z=0.50, top_z=1.40, open_bot=0.55, open_top=0.30); cv.update(cov)
        ohf = c_coat_open(cv['hem_z'], cv['top_z'], cv['open_bot'], cv['open_top'])
        r2 = random.Random(seed + 99)
        for d in c_fib(BP.get('chest_n', 520)):
            p = C0 + Vector((d.x*Rr.x, d.y*Rr.y, d.z*Rr.z))*0.97
            z = p.z - lift.z
            if z < cv['hem_z'] - 0.02 or z > cv['top_z'] + 0.02:
                continue
            if abs(math.atan2(p.y - C0.y, p.x - C0.x)) < ohf(z) + 0.03:
                specs.append((p, r2.uniform(*BP.get('chest_r', (0.065, 0.095))), 2))
    for d in c_fib(BP.get('curl_n', 0)):
        if rnd.random() < 0.35: continue
        p = C0 + Vector((d.x*Rr.x, d.y*Rr.y, d.z*Rr.z))*rnd.uniform(1.02, 1.12)
        r = rnd.uniform(*BP.get('curl_r', (0.06, 0.09)))
        if keep(p):
            specs.append((p, r, 2))
    nc = Vector(BP['neck_c']) + lift
    for k in range(BP['ruff_n']):
        ang = 2*math.pi*k/BP['ruff_n']
        p = nc + Vector((math.cos(ang)*BP['ruff_R'], math.sin(ang)*BP['ruff_R'], 0.0))
        r = BP['ruff_r']*rnd.uniform(0.9, 1.1)
        if keep(p):
            specs.append((p, r, 2))
    tc = Vector(BP['tail']) + lift
    for k in range(4):
        p = tc + Vector((rnd.uniform(-0.05, 0.02), rnd.uniform(-0.06, 0.06), rnd.uniform(-0.05, 0.06)))
        r = rnd.uniform(0.08, 0.11)
        if keep(p):
            specs.append((p, r, 2))
    for s in (-1, 1):
        for k in range(4):
            z = BP['hip_z'] - 0.02 - 0.07*k
            specs.append((Vector((0.02, s*BP['leg_y']*1.08, z)) + lift, BP['thigh_r']*(1 - 0.1*k), 2))
    wool = f2_obj(pfx + ' Wool', c_wool_bm(specs, pal, seed, lump=BP.get('lump', 0.14), freq=BP.get('freq', 1.8)), [M['wool']], root, coll)
    out = {'wool': wool}
    hands = {}
    for side, key in ((1, 'arm_l'), (-1, 'arm_r')):
        pts = [Vector(p) + lift for p in BP[key]]
        sp, path = c_limb_specs(pts, BP['arm_r0'], BP['arm_r1'])
        out.setdefault('arm_paths', {})['L' if side > 0 else 'R'] = path
        if BP.get('arm_mode', 'wool') == 'wool':
            f2_obj(pfx + (' Arm L' if side > 0 else ' Arm R'), c_wool_bm(sp, pal, seed + side*3, lump=BP.get('lump', 0.14), freq=BP.get('freq', 1.8)), [M['wool']], root, coll)
        elif BP.get('arm_mode') == 'skin':
            ab = bmesh.new(); f2_sweep(ab, path, [BP.get('arm_skin_r', 0.075)]*len(path), ring=16, closed=False, caps=True)
            bmesh.ops.recalc_face_normals(ab, faces=ab.faces[:])
            f2_obj(pfx + (' Arm L' if side > 0 else ' Arm R'), ab, [M['limb']], root, coll)
        hp, hd = c_hand_frame(path)
        up = Vector((0, 0, 1)) if abs(hd.z) < 0.9 else Vector((1, 0, 0))
        Y = up.cross(hd).normalized(); Z = hd.cross(Y).normalized()
        hc = hp + hd*0.035
        hb = bmesh.new()
        c_hoof(hb, hc, hd, Y, Z, BP['hand'], e=(0.7, 0.75, 0.75), gap=0.010)
        f2_obj(pfx + (' Hand L' if side > 0 else ' Hand R'), hb, [M['hoof']], root, coll)
        hands['L' if side > 0 else 'R'] = (hc, hd, Y, Z)
    out['hands'] = hands
    lb = bmesh.new(); hb2 = bmesh.new()
    for s in (-1, 1):
        hip = Vector((0.0, s*BP['leg_y'], BP['hip_z'])) + lift
        foot = Vector((BP['foot_dx'], s*BP['leg_y']*1.04, BP['hoof_h'] + 0.02)) + lift
        path = [hip.lerp(foot, k/7.0) for k in range(8)]
        f2_sweep(lb, path, [BP['leg_r']]*8, ring=14, closed=False, caps=True)
        hc = Vector((BP['foot_dx'] + 0.025, s*BP['leg_y']*1.04, BP['hoof_h']*0.5)) + lift
        c_hoof(hb2, hc, Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), (BP['hoof'][0], BP['hoof'][1], BP['hoof_h']*0.5), e=BP['hoof_e'], gap=0.014)
    bmesh.ops.recalc_face_normals(lb, faces=lb.faces[:])
    f2_obj(pfx + ' Legs', lb, [M['limb']], root, coll)
    f2_obj(pfx + ' Hooves', hb2, [M['hoof']], root, coll)
    return out

def c_wool_tube(bm, pts, radii, hexc, ring=14, closed=False):
    lay = bm.verts.layers.float_color.get('wc') or bm.verts.layers.float_color.new('wc')
    n0 = len(bm.verts)
    f2_sweep(bm, pts, radii, ring=ring, closed=closed, caps=not closed)
    bm.verts.ensure_lookup_table()
    col = globals()['col4'](hexc)
    for i in range(n0, len(bm.verts)):
        bm.verts[i][lay] = col

def acc_coat(ctx, color='#5C5A63', fleece='#F3E6D2', pad=0.10, flare=0.06, se=2.6, shoulder=0.78, thick=0.03,
             sleeve_r=0.13, collar_r=0.085, band_r=0.045, nub=(0.036, 0.046), lapel_w=0.13,
             pockets=True, pocket_z=0.30, pocket_ph=0.55, buttons=3, button='#2B211C', hide_hands=True, seed=5):
    root, coll, pfx, BP, M = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP'], ctx['M']
    cv = dict(hem_z=0.50, top_z=1.40, open_bot=0.55, open_top=0.30, margin=0.16); cv.update(BP.get('coat', {}))
    hem_z, top_z = cv['hem_z'], cv['top_z']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    radii, spt = c_coat_shape(BP, hem_z, top_z, pad, flare, se, shoulder)
    oh = c_coat_open(hem_z, top_z, cv['open_bot'], cv['open_top'])
    rows, cols = 32, 80
    rings = []
    for i in range(rows+1):
        z = hem_z + (top_z - hem_z)*i/rows
        a = oh(z)
        rings.append([spt(z, a + (2*math.pi - 2*a)*j/cols, 0.0, lift) for j in range(cols+1)])
    bm = bmesh.new(); c_grid(bm, rings, closed=False)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    f = bm.faces[len(bm.faces)//2]; cc = f.calc_center_median()
    if f.normal.dot(Vector((cc.x - C0.x, cc.y - C0.y, 0.0))) < 0:
        for f in bm.faces:
            f.normal_flip()
    mc = c_add_bump(f2_mat(pfx + ' Coat', color, rough=0.8, sheen=0.9, coat=0.0), scale=140.0, strength=0.25, dist=0.002)
    md = f2_mat(pfx + ' Coat dark', c_darken(color, 0.78), rough=0.8, sheen=0.8)
    o = f2_obj(pfx + ' Coat', bm, [mc], root, coll)
    mod = o.modifiers.new('solid', 'SOLIDIFY'); mod.thickness = thick; mod.offset = -1.0
    rnd = random.Random(seed)
    specs = []
    def rn():
        return rnd.uniform(*nub)
    def rmean(z):
        rx, ry = radii(z); return 0.5*(rx + ry)
    tubes = []
    # lapels: base band + rows of nubs on the panel next to each front edge
    NZ = 44
    for s in (1, -1):
        edge = [spt(hem_z + (top_z - hem_z)*t/NZ, s*oh(hem_z + (top_z - hem_z)*t/NZ), 0.012, lift) for t in range(NZ+1)]
        tubes.append((edge, [band_r]*len(edge), False))
        L = sum((edge[q+1] - edge[q]).length for q in range(len(edge)-1))
        n = int(L/0.034) + 1
        for row, d in enumerate((-0.012, 0.030, 0.070, 0.105, lapel_w)):
            for q in range(n + 1):
                t = min(1.0, (q + 0.5*(row % 2))/n)
                z = hem_z + (top_z - hem_z)*t
                w = d*(1.0 - 0.35*t)
                ph = s*(oh(z) + w/max(0.12, rmean(z)))
                r = rn()*(1.0 - 0.12*row/4.0)
                specs.append((spt(z, ph, r*0.35, lift), r, 2))
    # collar: closed plush roll around the neck
    zc = top_z - 0.01
    ring_c = [spt(zc, 2*math.pi*k/48, 0.02, lift) for k in range(48)]
    tubes.append((ring_c, [collar_r]*48, True))
    for k in range(40):
        a = 2*math.pi*(k + 0.5)/40
        p0 = spt(zc, a, 0.02, lift)
        rad = Vector((p0.x - C0.x, p0.y - C0.y, 0.0)).normalized()
        for th in (-0.9, -0.3, 0.3, 0.9, 1.5):
            q = (rad*math.cos(th) + Vector((0, 0, 1))*math.sin(th))
            specs.append((p0 + q*collar_r*0.95, rn()*1.08, 2))
    # hem band
    hem = rings[0]
    tubes.append(([p + Vector((0, 0, 0.004)) for p in hem], [band_r*0.9]*len(hem), False))
    Lh = sum((hem[q+1] - hem[q]).length for q in range(len(hem)-1))
    nh = int(Lh/0.036) + 1
    for row, (dz, ex) in enumerate(((0.0, 0.018), (0.038, 0.012))):
        for q in range(nh + 1):
            t = min(1.0, (q + 0.5*row)/nh)
            z = hem_z + dz
            a = oh(z); ph = a + (2*math.pi - 2*a)*t
            r = rn()
            specs.append((spt(z, ph, r*0.3 + ex, lift), r, 2))
    # sleeves + cuffs
    sleeves = bmesh.new()
    for side in ('L', 'R'):
        path = ctx['body'].get('arm_paths', {}).get(side)
        if not path: continue
        p2 = path[:-1]
        f2_sweep(sleeves, p2, [sleeve_r*(1.0 - 0.10*k/max(1, len(p2)-1)) for k in range(len(p2))], ring=24, closed=False, caps=True)
        end = p2[-1]; dvec = (p2[-1] - p2[-2]).normalized()
        e1 = dvec.orthogonal().normalized(); e2 = dvec.cross(e1)
        rc = sleeve_r*0.92
        cuff = [end - dvec*0.02 + (e1*math.cos(2*math.pi*k/24) + e2*math.sin(2*math.pi*k/24))*rc for k in range(24)]
        tubes.append((cuff, [0.035]*24, True))
        for row, back in enumerate((0.0, 0.045)):
            for k in range(16):
                a = 2*math.pi*(k + 0.5*row)/16
                pp = end - dvec*(0.02 + back) + (e1*math.cos(a) + e2*math.sin(a))*(rc + 0.02)
                specs.append((pp, rn()*0.95, 2))
        if hide_hands:
            hn = pfx + (' Hand L' if side == 'L' else ' Hand R')
            ho = bpy.data.objects.get(hn)
            if ho is not None:
                d = ho.data; bpy.data.objects.remove(ho, do_unlink=True)
                if d is not None and d.users == 0: bpy.data.meshes.remove(d)
    bmesh.ops.recalc_face_normals(sleeves, faces=sleeves.faces[:])
    f2_obj(pfx + ' Sleeves', sleeves, [mc], root, coll)
    # fleece object: nubs + base tubes
    fb = c_wool_bm(specs, [fleece, c_darken(fleece, 0.95), c_darken(fleece, 0.91), fleece], seed + 21, lump=0.16, freq=2.6)
    for pts, rr, closed in tubes:
        c_wool_tube(fb, pts, rr, c_darken(fleece, 0.96), ring=14, closed=closed)
    f2_obj(pfx + ' Fleece', fb, [M['wool']], root, coll)
    # pockets (slanted welt flaps) and buttons
    det = bmesh.new()
    if pockets:
        zp = hem_z + (top_z - hem_z)*pocket_z
        for s in (1, -1):
            ph = s*(oh(zp) + pocket_ph)
            C = spt(zp, ph, 0.012, lift)
            Wn = Vector((C.x - C0.x, C.y - C0.y, 0.0)).normalized()
            U, V = c_basis(Wn)
            sl = -s*0.25
            U2 = U*math.cos(sl) + V*math.sin(sl); V2 = V*math.cos(sl) - U*math.sin(sl)
            c_prism(det, c_poly('rrect', w=0.095, h=0.022, r=0.018), 0.022, C, U2, V2, Wn, bevel=0.006)
    bb = bmesh.new()
    if buttons:
        s = -1
        for q in range(buttons):
            z = hem_z + (top_z - hem_z)*(0.42 + 0.17*q)
            ph = s*(oh(z) + (lapel_w + 0.07)/rmean(z))
            C = spt(z, ph, 0.012, lift)
            Wn = Vector((C.x - C0.x, C.y - C0.y, 0.0)).normalized()
            c_lathe(bb, [(-0.006, 0.0), (-0.006, 0.026), (0.004, 0.026), (0.009, 0.019), (0.009, 0.0)], 36, c_frame_m4(C, Wn, Vector((0, 0, 1))))
    if len(det.verts):
        bmesh.ops.recalc_face_normals(det, faces=det.faces[:])
        ob = f2_obj(pfx + ' Coat detail', det, [md], root, coll); c_sharp(ob)
    else:
        det.free()
    if len(bb.verts):
        bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
        ob = f2_obj(pfx + ' Buttons', bb, [c_glossy(pfx + ' Button', button, rough=0.3, coat=0.6)], root, coll); c_sharp(ob)
    else:
        bb.free()
# ==== loader
def ffh_load(fname, textblock):
    import bpy, os
    p = os.path.join(globals().get('OUT') or os.path.join(os.path.expanduser('~'), 'Documents', 'RocketSheep Fleecefall', 'sheep'), 'scripts', fname)
    src = open(p, encoding="utf-8").read()
    exec(src, globals())
    t = bpy.data.texts[textblock]
    cur = t.as_string()
    mk = "# ==== " + fname + "\n"
    block = mk + src.rstrip() + "\n"
    i = cur.find(mk)
    if i >= 0:
        j = cur.find("\n# ==== ", i + len(mk))
        cur = cur[:i] + block + (cur[j+1:] if j >= 0 else "")
    else:
        cur = cur.rstrip() + "\n\n" + block
    t.from_string(cur)
    return len(src)

# ==== ffh_cast_part11.py
# ---- part 11: helmet v2 (wool cloud around a porthole visor, taller antenna)
def acc_helmet(ctx, RH=0.68, front=(1.0, 0.0, 0.05), cf=0.50, zb=-0.52, center=(0.02, 0.0, 0.0), shell='#CBD1D9', rim='#D9A441',
               visor='#182036', visor_cut=-0.02, rivets=14, antenna=0.34, ball='#FF4D6D', wool=None):
    H, coll, pfx, M = ctx['H'], ctx['coll'], ctx['pfx'], ctx['M']
    C = Vector(center); nf = Vector(front).normalized()
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=48, radius=RH, matrix=Matrix.Translation(C))
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=C + nf*(RH*cf), plane_no=nf, clear_outer=True)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=C + Vector((0, 0, zb)), plane_no=Vector((0, 0, 1)), clear_inner=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ms = c_glossy(pfx + ' Helmet', shell, rough=0.22, metal=0.85, coat=0.4)
    o = f2_obj(pfx + ' Helmet', bm, [ms], H, coll)
    mod = o.modifiers.new('solid', 'SOLIDIFY'); mod.thickness = 0.03; mod.offset = 1.0
    mr = c_glossy(pfx + ' Helmet rim', rim, rough=0.25, metal=1.0, coat=0.3)
    rb = bmesh.new()
    pr = RH*math.sqrt(1 - cf*cf)
    globals()['add_torus'](rb, c_frame_m4(C + nf*(RH*cf), nf, Vector((0, 0, 1))), pr, 0.05, 72, 16)
    zr = math.sqrt(max(0.0, RH*RH - zb*zb))
    globals()['add_torus'](rb, Matrix.Translation(C + Vector((0, 0, zb))), zr, 0.05, 72, 14)
    e1 = nf.orthogonal().normalized(); e2 = nf.cross(e1)
    for k in range(rivets):
        a = 2*math.pi*k/rivets
        p = C + nf*(RH*cf + 0.035) + (e1*math.cos(a) + e2*math.sin(a))*pr
        bmesh.ops.create_uvsphere(rb, u_segments=12, v_segments=8, radius=0.019, matrix=Matrix.Translation(p))
    tip = C + Vector((0, 0, RH))
    f2_sweep(rb, [tip + Vector((0, 0, antenna*k/5.0)) for k in range(6)], [0.013]*6, ring=8, closed=False, caps=True)
    globals()['add_torus'](rb, Matrix.Translation(tip + Vector((0, 0, 0.02))), 0.04, 0.014, 24, 8)
    f2_obj(pfx + ' Helmet rim', rb, [mr], H, coll)
    kb = bmesh.new(); bmesh.ops.create_uvsphere(kb, u_segments=20, v_segments=12, radius=0.05, matrix=Matrix.Translation(tip + Vector((0, 0, antenna + 0.03))))
    f2_obj(pfx + ' Antenna ball', kb, [c_glossy(pfx + ' Antenna ball', ball, rough=0.2, emit=ball, es=3.0)], H, coll)
    vb = bmesh.new()
    c_sphere_cap(vb, C, RH*0.985, nf, math.acos(cf), rings=14, seg=64)
    bmesh.ops.bisect_plane(vb, geom=vb.verts[:] + vb.edges[:] + vb.faces[:], plane_co=C + Vector((0, 0, visor_cut)), plane_no=Vector((0, 0, 1)), clear_inner=True)
    bmesh.ops.recalc_face_normals(vb, faces=vb.faces[:])
    mv = c_glossy(pfx + ' Visor', visor, rough=0.03, metal=0.35, coat=1.0)
    f2_obj(pfx + ' Visor', vb, [mv], H, coll)
    if wool:
        rnd = random.Random(wool.get('seed', 7))
        amin = math.acos(cf) + wool.get('band', 0.20)
        specs = []
        for d in c_fib(wool.get('n', 170)):
            if math.acos(max(-1.0, min(1.0, d.dot(nf)))) < amin: continue
            if d.z*RH < zb + wool.get('zpad', 0.10): continue
            r = rnd.uniform(*wool.get('r', (0.11, 0.16)))
            specs.append((C + d*(RH + r*wool.get('emb', 0.25)), r, 2))
        pal = wool.get('pal') or ctx['C']['wool']
        f2_obj(pfx + ' Helmet wool', c_wool_bm(specs, pal, wool.get('seed', 7), lump=0.14, freq=1.8), [M['wool']], H, coll)

# ==== ffh_cast_part11b.py

def c_solo(N):
    coll = bpy.data.collections.get(CAST_COLL)
    pre = 'FFH C ' + N + ' '
    for o in coll.objects:
        if o.name.startswith('FFH C '):
            h = not (o.name.startswith(pre) or o.name == 'FFH C ' + N)
            o.hide_render = h; o.hide_viewport = h

def c_test(N, fname, cam='FFH Cam Cast Test', pct=50, samples=64, res=(1080, 1350), build=True):
    import time
    t0 = time.time()
    if build:
        if N == 'God':
            c_build_god(CAST[N])
        else:
            c_build_char(N, CAST[N])
    c_solo(N)
    sc = bpy.data.scenes[CAST_SCN]
    r = c_render(sc, fname, pct=pct, samples=samples, cam=cam, res=res)
    r['total'] = round(time.time() - t0, 1)
    return r

# ==== ffh_cast_part12.py
# ---- part 12: crown exclusion under caps, tool belt with pouches and wrench
def c_crown_specs(bvh, HP, seed):
    rnd = random.Random(seed)
    ex = HP.get('crown_excl')
    if ex:
        exn = Vector(ex[0]).normalized(); exc = ex[1] - (ex[2] if len(ex) > 2 else 0.08)
    specs = []
    for d in c_fib(HP.get('crown_n', 150)):
        if d.z < HP.get('crown_zmin', 0.1): continue
        if d.x > HP.get('crown_fx', 0.30) and d.z < HP.get('crown_fz', 0.55): continue
        loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
        if loc is None: continue
        r = rnd.uniform(*HP.get('crown_r', (0.10, 0.14)))
        if ex and d.dot(exn) > exc: continue
        specs.append((loc + nrm*(r*0.25), r, 2))
    for fdir, fr in HP.get('forelock', []):
        d = Vector(fdir).normalized()
        loc, nrm, idx, dist = bvh.ray_cast(d*3.0, -d, 6.0)
        if loc is not None:
            specs.append((loc + nrm*fr*0.3, fr, 3))
    return specs

def c_wrench2d():
    cx, R = 0.36, 0.15
    pts = [(-0.45, 0.05)]
    for k in range(13):
        a = math.radians(160 - 122*k/12)
        pts.append((cx + R*math.cos(a), R*math.sin(a)))
    pts += [(cx + 0.03, 0.055), (cx - 0.04, 0.055), (cx - 0.04, -0.055), (cx + 0.03, -0.055)]
    for k in range(13):
        a = math.radians(-38 - 122*k/12)
        pts.append((cx + R*math.cos(a), R*math.sin(a)))
    pts.append((-0.45, -0.05))
    for k in range(1, 8):
        a = -math.pi/2 - math.pi*k/8
        pts.append((-0.45 + 0.05*math.cos(a), 0.05*math.sin(a)))
    return pts

def acc_belt(ctx, z=0.80, w=0.075, t=0.024, color='#6B4A2E', buckle='#D9A441', pouch='#8A6440', wrench='#A7ADB5',
             n=120, pouch_ph=(0.95, -0.95), wrench_ph=-0.42, wrench_L=0.30, smooth=6, out=0.004):
    root, coll, pfx, BP = ctx['root'], ctx['coll'], ctx['pfx'], ctx['BP']
    lift = BP['lift']; C0 = Vector(BP['torso_c'])
    me = ctx['body']['wool'].data
    bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    zz = z + lift
    rr = []
    for k in range(n):
        a = 2*math.pi*k/n
        d = Vector((math.cos(a), math.sin(a), 0.0))
        o = Vector((C0.x, C0.y, zz)) + d*2.5
        loc, nrm, idx, dist = bvh.ray_cast(o, -d, 3.0)
        rr.append((loc - Vector((C0.x, C0.y, zz))).length if loc is not None else 0.45)
    dl = [max(rr[(k + q) % n] for q in range(-smooth, smooth + 1)) for k in range(n)]
    sm = []
    for k in range(n):
        vals = [dl[(k + q) % n] for q in range(-smooth, smooth + 1)]
        sm.append(sum(vals)/len(vals))
    rr = [s + out for s in sm]
    def P(k, rad, dz):
        a = 2*math.pi*k/n
        return Vector((C0.x + rad*math.cos(a), C0.y + rad*math.sin(a), zz + dz))
    bm = bmesh.new()
    sec = [(0.0, -w*0.5), (0.0, w*0.5), (-t, w*0.5), (-t, -w*0.5)]
    V = [[bm.verts.new(P(k, rr[k] + dr, dz)) for (dr, dz) in sec] for k in range(n)]
    for k in range(n):
        A, B = V[k], V[(k + 1) % n]
        for s in range(4):
            bm.faces.new((A[s], A[(s + 1) % 4], B[(s + 1) % 4], B[s]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mb = f2_mat(pfx + ' Belt', color, rough=0.55, sheen=0.2, coat=0.2)
    o = f2_obj(pfx + ' Belt', bm, [mb], root, coll); c_sharp(o, 50)
    def frame(a_rad, dz=0.0, extra=0.0):
        k = (a_rad % (2*math.pi))/(2*math.pi)*n
        k0 = int(k) % n; f = k - int(k)
        rad = rr[k0]*(1 - f) + rr[(k0 + 1) % n]*f + extra
        C = Vector((C0.x + rad*math.cos(a_rad), C0.y + rad*math.sin(a_rad), zz + dz))
        Wn = Vector((math.cos(a_rad), math.sin(a_rad), 0.0))
        U, Vv = c_basis(Wn)
        return C, U, Vv, Wn
    gb = bmesh.new()
    C, U, Vv, Wn = frame(0.0, 0.0, 0.012)
    c_prism(gb, c_poly('rrect', w=0.065, h=0.052, r=0.018), 0.018, C, U, Vv, Wn, bevel=0.004)
    f2_obj(pfx + ' Buckle', gb, [c_glossy(pfx + ' Buckle', buckle, rough=0.22, metal=1.0, coat=0.3)], root, coll)
    pb = bmesh.new(); fb = bmesh.new()
    for a in pouch_ph:
        C, U, Vv, Wn = frame(a, -0.01, 0.03)
        c_prism(pb, c_poly('rrect', w=0.062, h=0.07, r=0.025), 0.06, C, U, Vv, Wn, bevel=0.008)
        c_prism(fb, c_poly('rrect', w=0.066, h=0.028, r=0.012), 0.016, C + Vv*0.05 + Wn*0.032, U, Vv, Wn, bevel=0.004)
    f2_obj(pfx + ' Pouches', pb, [f2_mat(pfx + ' Pouch', pouch, rough=0.6, sheen=0.3)], root, coll)
    f2_obj(pfx + ' Pouch flaps', fb, [mb], root, coll)
    if wrench:
        C, U, Vv, Wn = frame(wrench_ph, -w*0.5 - wrench_L*0.45, 0.03)
        wb = bmesh.new()
        poly = [(u*wrench_L, v*wrench_L) for u, v in c_wrench2d()]
        Ud = Vector((0, 0, -1)); Vd = Wn.cross(Ud).normalized()
        c_prism(wb, poly, 0.02, C, Ud, Vd, Wn)
        o = f2_obj(pfx + ' Wrench', wb, [c_glossy(pfx + ' Wrench', wrench, rough=0.25, metal=1.0, coat=0.2)], root, coll); c_sharp(o, 40)

# ==== ffh_cast_part13.py
# ---- part 13: two-tone lenses
def acc_shades2(ctx, lens2=None, **kw):
    o = acc_shades(ctx, **kw)
    if lens2:
        pfx = ctx['pfx']
        lo = bpy.data.objects.get(pfx + ' Lenses')
        if lo is not None:
            m2 = c_glossy(pfx + ' Shade lens 2', lens2, rough=kw.get('lens_rough', 0.05), metal=kw.get('lens_metal', 0.0), coat=1.0,
                          emit=(lens2 if kw.get('lens_es', 0.0) > 0 else None), es=kw.get('lens_es', 0.0))
            lo.data.materials.append(m2)
            for p in lo.data.polygons:
                if p.center.y < 0:
                    p.material_index = 1
    return o

# ==== ffh_cast_part14.py
# ---- part 14: lineup stage (pedestals, cyclorama sky, popcorn clouds, stars, planets, rocket), portraits
LINEUP = [('Crazy', -4.95), ('Astro', -3.35), ('Engineer', -2.08), ('God', -0.70), ('Party', 0.66), ('Cool', 1.95), ('Sunny', 3.22), ('Candy', 4.48)]
STAGE = dict(cam=(16.0, 0.0, 2.05), tgt=(0.0, 0.0, 1.42), lens=47.0, arc=0.075, ped_h=0.16, ped_r=0.62)
PED_COL = dict(Party='#FFB3D9', Cool='#B8C4FF', Astro='#FFD6A5', Engineer='#B9F3C9', Sunny='#FFF1A8', Candy='#FFC2E2', God='#F2C14E')
TEST_OBJS = ['FFH Cast Floor', 'FFH Cast Key', 'FFH Cast Fill', 'FFH Cast Rim P', 'FFH Cast Rim C']

def c_lineup_pos(N, y):
    S = STAGE
    x = -S['arc']*y*y
    ped = 0.0 if N == 'Crazy' else S['ped_h']*(1.6 if N == 'God' else 1.0)
    cam = Vector(S['cam'])
    yaw = math.atan2(cam.y - y, cam.x - x) - 0.10*math.copysign(1.0, y)*min(1.0, abs(y)/5.0)
    return (x, y, ped), yaw

def c_lineup_build(names=None):
    out = {}
    for N, y in LINEUP:
        if names and N not in names: continue
        pos, yaw = c_lineup_pos(N, y)
        C = CAST[N]; C['pos'] = pos; C['yaw'] = yaw
        if N == 'God':
            c_build_god(C)
        else:
            c_build_char(N, C)
        out[N] = (pos, round(yaw, 3))
    return out

def c_mat_grad(name, stops, axis='Z', lo=0.0, hi=1.0, emit=0.0, rough=0.6, mode='LINEAR'):
    col4 = globals()['col4']
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial')
    tc = N('ShaderNodeTexCoord')
    if mode == 'RADIAL':
        vl = N('ShaderNodeVectorMath'); vl.operation = 'LENGTH'; L(tc.outputs['Object'], vl.inputs[0]); src = vl.outputs['Value']
    else:
        sx = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sx.inputs[0]); src = sx.outputs[axis]
    mr = N('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = lo; mr.inputs['From Max'].default_value = hi; L(src, mr.inputs['Value'])
    rp = N('ShaderNodeValToRGB'); cr = rp.color_ramp
    cr.elements[0].position = stops[0][0]; cr.elements[0].color = col4(stops[0][1])
    cr.elements[1].position = stops[-1][0]; cr.elements[1].color = col4(stops[-1][1])
    for p, c in stops[1:-1]:
        e = cr.elements.new(p); e.color = col4(c)
    L(mr.outputs['Result'], rp.inputs['Fac'])
    if emit > 0:
        em = N('ShaderNodeEmission'); em.inputs['Strength'].default_value = emit
        L(rp.outputs['Color'], em.inputs['Color']); L(em.outputs[0], out.inputs[0])
    else:
        b = N('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = rough
        L(rp.outputs['Color'], b.inputs['Base Color']); L(b.outputs[0], out.inputs[0])
    return m

def c_sky_mat(name='FFH Stage Sky'):
    col4 = globals()['col4']
    m = c_mat_grad(name, [(0.0, '#FFC4E6'), (0.14, '#EFA6DC'), (0.34, '#9C86DE'), (0.62, '#4A3E98'), (1.0, '#1E1C4A')], axis='Z', lo=0.0, hi=11.0, emit=0.9)
    nt = m.node_tree; N = nt.nodes.new; L = nt.links.new
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    em = next(n for n in nt.nodes if n.type == 'EMISSION')
    tc = next(n for n in nt.nodes if n.type == 'TEX_COORD')
    vo = N('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 1.6; vo.inputs['Randomness'].default_value = 1.0
    L(tc.outputs['Object'], vo.inputs['Vector'])
    st = N('ShaderNodeMapRange'); st.inputs['From Min'].default_value = 0.0; st.inputs['From Max'].default_value = 0.045
    st.inputs['To Min'].default_value = 1.0; st.inputs['To Max'].default_value = 0.0; st.clamp = True
    L(vo.outputs['Distance'], st.inputs['Value'])
    sx = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sx.inputs[0])
    hz = N('ShaderNodeMapRange'); hz.inputs['From Min'].default_value = 2.5; hz.inputs['From Max'].default_value = 6.0; hz.clamp = True
    L(sx.outputs['Z'], hz.inputs['Value'])
    mm = N('ShaderNodeMath'); mm.operation = 'MULTIPLY'; L(st.outputs['Result'], mm.inputs[0]); L(hz.outputs['Result'], mm.inputs[1])
    m2 = N('ShaderNodeMath'); m2.operation = 'MULTIPLY'; L(mm.outputs[0], m2.inputs[0]); m2.inputs[1].default_value = 6.0
    es = N('ShaderNodeEmission'); es.inputs['Color'].default_value = col4('#FFF6D8'); L(m2.outputs[0], es.inputs['Strength'])
    ad = N('ShaderNodeAddShader'); L(em.outputs[0], ad.inputs[0]); L(es.outputs[0], ad.inputs[1])
    L(ad.outputs[0], out.inputs[0])
    return m

def c_stage_obj(name, bm, mats, coll, smooth=True):
    old = bpy.data.objects.get(name)
    if old is not None:
        d = old.data; bpy.data.objects.remove(old, do_unlink=True)
        if d is not None and d.users == 0: bpy.data.meshes.remove(d)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); coll.objects.link(o)
    return o

def c_rocket_bm(scale=1.0):
    bm = bmesh.new(); fins = bmesh.new(); win = bmesh.new(); flame = bmesh.new()
    prof = [(0.0, 0.0), (0.0, 0.30), (0.25, 0.36), (0.9, 0.40), (1.5, 0.38), (1.95, 0.30), (2.3, 0.18), (2.5, 0.07), (2.58, 0.0)]
    prof = [(z*scale, r*scale) for z, r in prof]
    c_lathe(bm, prof, 48, Matrix.Identity(4))
    for k in range(3):
        a = 2*math.pi*k/3
        U = Vector((math.cos(a), math.sin(a), 0.0)); Wn = Vector((-math.sin(a), math.cos(a), 0.0))
        poly = [(0.30, 0.0), (0.85, 0.0), (0.62, 0.55), (0.05, 0.62), (0.05, 0.20)]
        pts = [(u*scale, v*scale) for v, u in poly]
        c_prism(fins, [(p[0], p[1]) for p in pts], 0.07*scale, Vector((0, 0, 0)), U, Vector((0, 0, 1)), Wn, bevel=0.02*scale)
    C = Vector((0.40*scale, 0.0, 1.45*scale))
    globals()['add_torus'](win, c_frame_m4(C, Vector((1, 0, 0)), Vector((0, 0, 1))), 0.16*scale, 0.045*scale, 40, 12)
    c_lathe(flame, [(0.0, 0.0), (0.0, 0.27*scale), (-0.35*scale, 0.25*scale), (-0.9*scale, 0.17*scale), (-1.5*scale, 0.08*scale), (-2.1*scale, 0.0)], 32, Matrix.Identity(4))
    return bm, fins, win, flame, C

def c_stage_lineup():
    sc, coll = c_scene()
    col4 = globals()['col4']
    for n in TEST_OBJS:
        o = bpy.data.objects.get(n)
        if o: o.hide_render = True; o.hide_viewport = True
    rnd = random.Random(2026)
    cam_p = Vector(STAGE['cam'])
    # floor
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=128, radius=40.0)
    mf = c_mat_grad('FFH Stage Floor', [(0.0, '#FFF1F8'), (0.25, '#F7D4EE'), (0.6, '#D9C6F2'), (1.0, '#B9A6E8')], mode='RADIAL', lo=0.0, hi=14.0, rough=0.55)
    c_stage_obj('FFH Stage Floor', bm, [mf], coll, smooth=False)
    # cyclorama
    bm = bmesh.new(); Rb = 24.0; span = math.radians(80); nseg = 64
    rows = []
    for i in range(nseg + 1):
        a = math.pi - span/2 + span*i/nseg
        rows.append(a)
    zs = [-1.0, 0.0, 2.0, 5.0, 9.0, 14.0, 18.0]
    V = [[bm.verts.new((cam_p.x + Rb*math.cos(a), Rb*math.sin(a), z)) for z in zs] for a in rows]
    for i in range(nseg):
        for j in range(len(zs) - 1):
            bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
    ob = c_stage_obj('FFH Stage Sky', bm, [c_sky_mat()], coll)
    ob.visible_shadow = False
    # pedestals
    pb = {}
    for N, y in LINEUP:
        if N == 'Crazy': continue
        pos, yaw = c_lineup_pos(N, y)
        h = pos[2]; R = STAGE['ped_r']*(1.12 if N == 'God' else 1.0)
        b = bmesh.new()
        c_lathe(b, [(0.0, 0.0), (0.0, R), (h - 0.035, R), (h - 0.01, R - 0.02), (h, R - 0.05), (h, 0.0)], 72, Matrix.Translation((pos[0], pos[1], 0.0)))
        mp = c_glossy('FFH Stage Ped ' + N, PED_COL.get(N, '#FFFFFF'), rough=0.28 if N != 'God' else 0.2, metal=0.0 if N != 'God' else 1.0, coat=0.6)
        c_stage_obj('FFH Stage Ped ' + N, b, [mp], coll)
        rb = bmesh.new()
        globals()['add_torus'](rb, Matrix.Translation((pos[0], pos[1], h - 0.03)), R + 0.005, 0.022, 72, 10)
        c_stage_obj('FFH Stage Ped ring ' + N, rb, [c_glossy('FFH Stage Ring', '#FFFFFF', rough=0.15, coat=0.8) if N != 'God' else c_glossy('FFH Stage Ring God', '#FFF3D0', rough=0.1, metal=1.0)], coll)
    # popcorn cloud banks along the horizon
    specs = []
    pal = ['#FFB8E1', '#D9C4FF', '#B8DCFF', '#FFD6EE', '#C9B8FF', '#A9E4FF', '#FFFFFF']
    for k in range(34):
        a = math.pi - math.radians(44) + math.radians(88)*(k + rnd.uniform(-0.3, 0.3))/33
        rr = Rb - rnd.uniform(0.6, 2.2)
        c = Vector((cam_p.x + rr*math.cos(a), rr*math.sin(a), 0.0))
        size = rnd.uniform(0.5, 1.0)
        for q in range(rnd.randint(7, 12)):
            off = Vector((rnd.uniform(-1.2, 1.2), rnd.uniform(-1.6, 1.6), 0.0))*size
            r = rnd.uniform(0.45, 0.95)*size
            z = max(r*0.30, rnd.uniform(0.1, 0.9)*size)
            specs.append((c + off + Vector((0, 0, z)), r, 2))
    for cc in ((-5.6, -8.4, 3.4), (-5.4, 8.4, 3.2), (-6.0, 3.0, 5.9), (-6.0, -6.0, 6.1)):
        c = Vector(cc)
        size = rnd.uniform(0.45, 0.7)
        for q in range(rnd.randint(5, 8)):
            off = Vector((rnd.uniform(-0.6, 0.6), rnd.uniform(-1.2, 1.2), rnd.uniform(-0.25, 0.35)))*size
            specs.append((c + off, rnd.uniform(0.35, 0.7)*size, 2))
    c_stage_obj('FFH Stage Clouds', c_wool_bm(specs, pal, 77, lump=0.10, freq=1.2), [c_wool_mat()], coll)
    # floating stars
    sb = bmesh.new()
    star = c_poly('star', n=5, r2=0.48, round=1)
    smats = [c_glossy('FFH Stage Star ' + str(i), h, rough=0.2, metal=0.3, coat=0.8, emit=h, es=0.6) for i, h in enumerate(['#FFD23F', '#FF7AC6', '#6FE3FF', '#B58CFF'])]
    for k in range(34):
        C = Vector((rnd.uniform(-7.0, -3.0), rnd.uniform(-8.0, 8.0), rnd.uniform(2.9, 5.6)))
        s = rnd.uniform(0.18, 0.42)
        if (Vector((C.y, C.z)) - Vector((-2.8, 4.9))).length < 1.9 or (Vector((C.y, C.z)) - Vector((6.6, 5.1))).length < 1.8 or (Vector((C.y, C.z)) - Vector((-7.6, 5.5))).length < 1.0:
            continue
        Wn = (cam_p - C).normalized()
        Wn = (Wn + Vector((rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), rnd.uniform(-0.2, 0.2)))).normalized()
        U, Vv = c_basis(Wn)
        t = rnd.uniform(-0.6, 0.6)
        U2 = U*math.cos(t) + Vv*math.sin(t); V2 = Vv*math.cos(t) - U*math.sin(t)
        n0 = len(sb.faces)
        c_prism(sb, [(u*s, v*s) for u, v in star], 0.10*s, C, U2, V2, Wn, bevel=0.03*s)
        mi = k % 4
        sb.faces.ensure_lookup_table()
        for f in sb.faces[n0:]: f.material_index = mi
    c_stage_obj('FFH Stage Stars', sb, smats, coll)
    # planets
    pl = bmesh.new(); prg = bmesh.new()
    for (C, R, tilt) in ((Vector((-5.4, 6.6, 5.1)), 0.95, 0.35), (Vector((-5.6, -7.6, 5.5)), 0.5, -0.25)):
        bmesh.ops.create_uvsphere(pl, u_segments=48, v_segments=28, radius=R, matrix=Matrix.Translation(C))
        globals()['add_torus'](prg, Matrix.Translation(C) @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Diagonal((1.0, 1.0, 0.12, 1.0)), R*1.55, R*0.10, 64, 10)
    mpl = c_mat_grad('FFH Stage Planet', [(0.0, '#FF9ED2'), (0.5, '#FFC7A1'), (1.0, '#FFE9B0')], axis='Z', lo=4.1, hi=6.1, rough=0.5)
    c_stage_obj('FFH Stage Planets', pl, [mpl], coll)
    c_stage_obj('FFH Stage Planet rings', prg, [c_glossy('FFH Stage Planet ring', '#BFF3FF', rough=0.3, coat=0.5, emit='#BFF3FF', es=0.3)], coll)
    # rocket (RocketSheep!) flying across the upper sky
    bm, fins, win, flame, wc = c_rocket_bm(1.0)
    R4 = Matrix.Translation((-5.6, -3.9, 4.25)) @ Matrix.Rotation(math.radians(-58), 4, 'X') @ Matrix.Rotation(math.radians(8), 4, 'Y') @ Matrix.Diagonal((0.8, 0.8, 0.8, 1.0))
    for b in (bm, fins, win, flame):
        bmesh.ops.transform(b, matrix=R4, verts=b.verts[:])
        bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
    mrk = c_mat_spiral('FFH Stage Rocket', ['#FFFFFF', '#FFFFFF', '#FF4D6D', '#FFFFFF'], zscale=1.2, turns=0.0, rough=0.25, coat=0.8)
    o = c_stage_obj('FFH Stage Rocket', bm, [c_glossy('FFH Stage Rocket body', '#F7F3FF', rough=0.2, coat=1.0)], coll)
    o2 = c_stage_obj('FFH Stage Rocket fins', fins, [c_glossy('FFH Stage Rocket fin', '#FF4D6D', rough=0.2, coat=1.0)], coll); c_sharp(o2)
    c_stage_obj('FFH Stage Rocket window', win, [c_glossy('FFH Stage Rocket rim', '#F2C14E', rough=0.2, metal=1.0)], coll)
    fl = c_mat_grad('FFH Stage Flame', [(0.0, '#FFFBE0'), (0.28, '#FFD54A'), (0.62, '#FF8A3D'), (1.0, '#FF3D6E')], mode='RADIAL', lo=0.0, hi=1.7, emit=8.0)
    base = R4 @ Vector((0.0, 0.0, 0.0))
    for v in flame.verts:
        v.co -= base
    of = c_stage_obj('FFH Stage Rocket flame', flame, [fl], coll); of.visible_shadow = False
    of.location = base
    tail = (R4.to_3x3() @ Vector((0.0, 0.0, -1.0))).normalized()
    tr = []
    for q in range(7):
        c = base + tail*(1.9 + 0.55*q) + Vector((0.0, rnd.uniform(-0.1, 0.1), rnd.uniform(-0.1, 0.1)))
        tr.append((c, 0.30 + 0.07*q, 2))
    c_stage_obj('FFH Stage Rocket trail', c_wool_bm(tr, ['#FFFFFF', '#FFE6F4', '#F2EAFF'], 91, lump=0.12, freq=1.4), [c_wool_mat()], coll)
    # candy props: gumdrops in front, big lollipops between the cloud banks
    gb = bmesh.new()
    gcols = ['#FF5FA2', '#FFD23F', '#3FD3FF', '#7CF26B', '#B58CFF', '#FF9A3C']
    gm = [c_glossy('FFH Stage Gum ' + str(i), h, rough=0.35, coat=0.9) for i, h in enumerate(gcols)]
    spots = [(3.2, -6.4), (2.6, -5.6), (3.6, -4.2), (4.2, 5.2), (3.0, 6.0), (3.8, 6.9), (5.0, -2.2), (5.2, 3.0), (2.4, 4.6), (2.2, -7.2)]
    for k, (gx, gy) in enumerate(spots):
        R = rnd.uniform(0.16, 0.26); h = R*rnd.uniform(1.0, 1.3)
        prof = [(0.0, 0.0), (0.0, R)] + [(h*0.55 + h*0.45*math.sin(math.pi/2*q/6.0), R*math.cos(math.pi/2*q/6.0)) for q in range(7)]
        n0 = len(gb.faces)
        c_lathe(gb, prof, 40, Matrix.Translation((gx, gy, 0.0)))
        gb.faces.ensure_lookup_table()
        for f in gb.faces[n0:]: f.material_index = k % len(gm)
    bmesh.ops.recalc_face_normals(gb, faces=gb.faces[:])
    c_stage_obj('FFH Stage Gumdrops', gb, gm, coll)
    lp_s = bmesh.new(); lps = []
    for k, (lx, ly, hgt, R) in enumerate(((-4.6, -6.6, 2.1, 0.55), (-4.2, 7.4, 1.8, 0.48), (-5.0, 2.4, 2.4, 0.5))):
        f2_sweep(lp_s, [Vector((lx, ly, hgt*q/6.0)) for q in range(7)], [0.035]*7, ring=12, closed=False, caps=True)
        lps.append((Vector((lx, ly, hgt + R*0.95)), R))
    c_stage_obj('FFH Stage Lolly sticks', lp_s, [f2_mat('FFH Stage Lolly stick', '#FFFFFF', rough=0.4)], coll)
    for k, (C, R) in enumerate(lps):
        db = bmesh.new(); th = R*0.28
        prof = [(-th*0.5, 0.0)] + [(-th*0.5*math.cos(math.pi/2*q/4.0), R - th*0.5 + th*0.5*math.sin(math.pi/2*q/4.0)) for q in range(5)]
        prof += [(th*0.5*math.sin(math.pi/2*q/4.0), R - th*0.5*(1 - math.cos(math.pi/2*q/4.0))) for q in range(1, 5)] + [(th*0.5, 0.0)]
        c_lathe(db, [(zz, max(0.0, rr)) for zz, rr in prof], 64, Matrix.Identity(4))
        bmesh.ops.recalc_face_normals(db, faces=db.faces[:])
        cols = [['#FF3B6B', '#FFFFFF', '#FF9F1C', '#FFFFFF'], ['#36B5FF', '#FFFFFF', '#9B5DE5', '#FFFFFF'], ['#3DDC84', '#FFE14D', '#FF5FA2', '#36B5FF']][k]
        mlp = c_mat_spiral('FFH Stage Lolly ' + str(k), cols, zscale=7.0, turns=2.0, rough=0.2, coat=1.0, polar=True)
        o = c_stage_obj('FFH Stage Lolly ' + str(k), db, [mlp], coll)
        o.location = C
        aim = (cam_p - C); aim.z = 0.0
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(aim.normalized())
    # lights
    def light(name, loc, power, hexc, size, tgt=(0.0, 0.0, 1.2)):
        o = bpy.data.objects.get(name)
        if o is None:
            o = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA')); coll.objects.link(o)
        o.location = loc
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y')
        o.data.energy = power; o.data.color = col4(hexc)[:3]; o.data.size = size
        o.hide_render = False; o.hide_viewport = False
        return o
    light('FFH Stage Key', (10.0, -8.5, 9.0), 6500, '#FFE6CC', 7.0)
    light('FFH Stage Fill', (11.0, 9.0, 3.5), 1300, '#D6E4FF', 7.0)
    light('FFH Stage Rim P', (-5.0, -7.5, 5.5), 3200, '#FF8FD0', 4.0)
    light('FFH Stage Rim C', (-5.0, 7.5, 5.5), 3200, '#8FE3FF', 4.0)
    light('FFH Stage Top', (2.0, 0.0, 9.0), 700, '#FFF4E8', 10.0, tgt=(0.0, 0.0, 0.0))
    cam = bpy.data.objects.get('FFH Cam Lineup')
    if cam is None:
        cam = bpy.data.objects.new('FFH Cam Lineup', bpy.data.cameras.new('FFH Cam Lineup')); coll.objects.link(cam)
    cam.location = STAGE['cam']
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (Vector(STAGE['tgt']) - Vector(STAGE['cam'])).to_track_quat('-Z', 'Y')
    cam.data.lens = STAGE['lens']; cam.data.clip_end = 200.0
    cam.data.dof.use_dof = False
    cam.data.shift_y = 0.05
    # compositor glare (copy of the GodSheep one, pointed at this scene)
    g = bpy.data.node_groups.get('FFH Comp G')
    if g is not None and hasattr(sc, 'compositing_node_group'):
        cg = bpy.data.node_groups.get('FFH Comp Cast') or g.copy()
        cg.name = 'FFH Comp Cast'
        for n in cg.nodes:
            if n.bl_idname == 'CompositorNodeRLayers':
                n.scene = sc
        sc.compositing_node_group = cg
        try:
            sc.use_nodes = True
        except Exception:
            pass
    sc.render.use_compositing = True
    return sc

def c_stage_test_mode(on=True):
    for n in TEST_OBJS:
        o = bpy.data.objects.get(n)
        if o: o.hide_render = not on; o.hide_viewport = not on
    for o in bpy.data.collections[CAST_COLL].objects:
        if o.name.startswith('FFH Stage '):
            o.hide_render = on; o.hide_viewport = on

def c_show_all_cast():
    for o in bpy.data.collections[CAST_COLL].objects:
        if o.name.startswith('FFH C '):
            o.hide_render = False; o.hide_viewport = False

def c_portrait_cam(N, dist=6.2, lens=70.0, zc=None, fstop=2.8, side=0.0):
    sc, coll = c_scene()
    root = bpy.data.objects['FFH C ' + N + ' root']
    yaw = root.rotation_euler.z
    P = root.location.copy()
    hz = {'Crazy': 1.95, 'God': 1.75, 'Astro': 1.55, 'Candy': 1.55}.get(N, 1.45) if zc is None else zc
    tgt = P + Vector((0.0, 0.0, hz))
    d = Vector((math.cos(yaw + side), math.sin(yaw + side), 0.0))
    loc = tgt + d*dist + Vector((0.0, 0.0, 0.35))
    name = 'FFH Cam P ' + N
    cam = bpy.data.objects.get(name)
    if cam is None:
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name)); coll.objects.link(cam)
    cam.location = loc
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (tgt - loc).to_track_quat('-Z', 'Y')
    cam.data.lens = lens; cam.data.clip_end = 200.0
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (tgt - loc).length; cam.data.dof.aperture_fstop = fstop
    return cam
# ==== ffh_cast_part15.py
# ---- part 15: solo portraits on the lineup stage
def c_portrait_solo(N):
    for o in bpy.data.collections[CAST_COLL].objects:
        nm = o.name
        if nm.startswith('FFH C '):
            h = not (nm.startswith('FFH C ' + N + ' ') or nm == 'FFH C ' + N)
            o.hide_render = h; o.hide_viewport = h
        elif nm.startswith('FFH Stage Ped '):
            h = not (nm == 'FFH Stage Ped ' + N or nm == 'FFH Stage Ped ring ' + N)
            o.hide_render = h; o.hide_viewport = h

def c_stage_show_all():
    for o in bpy.data.collections[CAST_COLL].objects:
        if o.name.startswith('FFH C ') or o.name.startswith('FFH Stage '):
            o.hide_render = False; o.hide_viewport = False

def c_portraits(names, ver='v1', samples=128, lens=72.0, dist=6.0, fstop=2.0):
    sc = bpy.data.scenes[CAST_SCN]
    out = {}
    try:
        for N in names:
            c_portrait_solo(N)
            cam = c_portrait_cam(N, dist=dist, lens=lens, fstop=fstop)
            out[N] = c_render(sc, 'fleecefall-portrait-%s-%s.png' % (N.lower(), ver), pct=100, samples=samples, cam=cam.name, res=(1080, 1350))['secs']
    finally:
        c_stage_show_all()
        sc.camera = bpy.data.objects['FFH Cam Lineup']
    return out

# ==== ffh_cast_part16.py
# ---- part 16: game-ready GLB export (baked vertex colours, material classes, decimation, Y-up facing +Z)
GLB_DIR = os.path.join(globals().get('OUT', ''), 'glb')
GLB_KEEP = (' Lolly', ' Party Hat')

def g_class_mat(src):
    col4 = globals()['col4']
    b = None
    if src is not None and src.use_nodes:
        b = next((n for n in src.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    metal = rough = es = 0.0; ec = (1, 1, 1, 1); rough = 0.6
    if b is not None:
        metal = b.inputs['Metallic'].default_value
        rough = b.inputs['Roughness'].default_value
        es = b.inputs['Emission Strength'].default_value
        ec = tuple(b.inputs['Emission Color'].default_value)
    if src is not None and any(n.type == 'EMISSION' for n in src.node_tree.nodes) if (src is not None and src.use_nodes) else False:
        e = next(n for n in src.node_tree.nodes if n.type == 'EMISSION')
        es = max(es, e.inputs['Strength'].default_value)
    if es >= 0.3:
        key = 'FFH GLB emit ' + (src.name if src else 'x')
    elif metal >= 0.5:
        key = 'FFH GLB metal'
    elif rough < 0.25:
        key = 'FFH GLB gloss'
    elif rough < 0.5:
        key = 'FFH GLB satin'
    else:
        key = 'FFH GLB matte'
    m = bpy.data.materials.get(key)
    if m is None:
        m = bpy.data.materials.new(key); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
        out = N('ShaderNodeOutputMaterial'); pb = N('ShaderNodeBsdfPrincipled'); L(pb.outputs[0], out.inputs[0])
        ca = N('ShaderNodeVertexColor'); ca.layer_name = 'Col'; L(ca.outputs['Color'], pb.inputs['Base Color'])
        pb.inputs['Roughness'].default_value = {'FFH GLB metal': 0.25, 'FFH GLB gloss': 0.18, 'FFH GLB satin': 0.42, 'FFH GLB matte': 0.68}.get(key, 0.3)
        pb.inputs['Metallic'].default_value = 1.0 if key == 'FFH GLB metal' else 0.0
        if key.startswith('FFH GLB emit'):
            pb.inputs['Emission Color'].default_value = ec
            pb.inputs['Emission Strength'].default_value = min(1.0, es)
            pb.inputs['Roughness'].default_value = 0.2
    return m

def g_dup_char(N, dg, tmp_coll, yaw=-math.pi/2):
    root = bpy.data.objects['FFH C ' + N + ' root']
    H = bpy.data.objects['FFH C ' + N + ' head']
    R = Matrix.Rotation(yaw, 4, 'Z') @ root.matrix_world.inverted()
    parts = {'Head': [], 'Body': [], 'HeadKeep': [], 'BodyKeep': []}
    for o in bpy.data.collections[CAST_COLL].objects:
        if not o.name.startswith('FFH C ' + N + ' ') or o.type != 'MESH':
            continue
        oe = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(oe, preserve_all_data_layers=True, depsgraph=dg)
        me.name = 'FFH GLB ' + o.name[6:]
        no = bpy.data.objects.new(me.name, me); tmp_coll.objects.link(no)
        no.matrix_world = R @ o.matrix_world
        p = o.parent
        is_head = False
        while p is not None:
            if p == H:
                is_head = True; break
            p = p.parent
        keep = any(k in o.name for k in GLB_KEEP) and not o.name.endswith(' stick')
        parts[('Head' if is_head else 'Body') + ('Keep' if keep else '')].append(no)
    head_pivot = R @ H.matrix_world.translation
    return parts, head_pivot

def g_bake_colors(objs, samples=16):
    for o in objs:
        me = o.data
        a = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        me.color_attributes.active_color = a
        try:
            me.color_attributes.render_color_index = list(me.color_attributes).index(a)
        except Exception:
            pass
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, target='VERTEX_COLORS', use_clear=True)

def g_mat_override(objs):
    saved = []
    mats = {m for o in objs for m in o.data.materials if m is not None and m.use_nodes}
    for m in mats:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                for k in ('Metallic', 'Subsurface Weight', 'Transmission Weight'):
                    sk = n.inputs.get(k)
                    if sk is not None and not sk.is_linked and sk.default_value != 0.0:
                        saved.append((m.name, n.name, k, sk.default_value)); sk.default_value = 0.0
    return saved

def g_mat_restore(saved):
    for mn, nn, k, v in saved:
        bpy.data.materials[mn].node_tree.nodes[nn].inputs[k].default_value = v

def g_tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)

def g_export_char(N, target_tris=45000, samples=16):
    import json
    win = bpy.context.window
    src_scene = bpy.data.scenes[CAST_SCN]
    win.scene = src_scene
    dg = bpy.context.evaluated_depsgraph_get()
    tmp = bpy.data.scenes.get('FFH GLB Bake') or bpy.data.scenes.new('FFH GLB Bake')
    tmp.render.engine = 'CYCLES'; tmp.cycles.device = 'GPU'; tmp.cycles.samples = samples
    tc = bpy.data.collections.get('FFH GLB work') or bpy.data.collections.new('FFH GLB work')
    if tc.name not in tmp.collection.children:
        tmp.collection.children.link(tc)
    for o in list(tc.objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh): bpy.data.meshes.remove(d)
    parts, pivot = g_dup_char(N, dg, tc)
    win.scene = tmp
    prefs = bpy.context.preferences.addons['cycles'].preferences
    old_dev = prefs.compute_device_type
    info = {'name': N}
    try:
        prefs.compute_device_type = 'OPTIX'
        allo = parts['Head'] + parts['Body'] + parts['HeadKeep'] + parts['BodyKeep']
        t0 = time.time()
        saved = g_mat_override(allo)
        try:
            g_bake_colors(allo, samples)
        finally:
            g_mat_restore(saved)
        info['overrides'] = len(saved)
        info['bake_s'] = round(time.time() - t0, 1)
        for o in allo:
            for i, m in enumerate(o.data.materials):
                o.data.materials[i] = g_class_mat(m)
            ca = o.data.color_attributes
            for a in [a.name for a in ca if a.name != 'Col']:
                ca.remove(ca[a])
            at = o.data.attributes
            for a in [a.name for a in at if a.name in ('wc', 'fx', 'sc')]:
                at.remove(at[a])
        joined = {}
        for part, lst in parts.items():
            if not lst or part.endswith('Keep'): continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in lst: o.select_set(True)
            bpy.context.view_layer.objects.active = lst[0]
            if len(lst) > 1:
                bpy.ops.object.join()
            j = bpy.context.view_layer.objects.active
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            j.name = N + '_' + part; j.data.name = N + '_' + part
            joined[part] = j
        tot = sum(g_tris(o) for o in joined.values())
        keep_t = sum(g_tris(o) for k in ('HeadKeep', 'BodyKeep') for o in parts[k])
        info['tris_src'] = tot + keep_t
        ratio = min(1.0, max(1000.0, target_tris - keep_t)/float(tot))
        for j in joined.values():
            if ratio < 0.999:
                md = j.modifiers.new('dec', 'DECIMATE'); md.ratio = ratio; md.use_collapse_triangulate = True
                bpy.ops.object.select_all(action='DESELECT'); j.select_set(True); bpy.context.view_layer.objects.active = j
                bpy.ops.object.modifier_apply(modifier='dec')
            for p in j.data.polygons: p.use_smooth = True
        for part in ('Head', 'Body'):
            ks = parts[part + 'Keep']
            if not ks: continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in ks: o.select_set(True)
            if part in joined:
                joined[part].select_set(True); bpy.context.view_layer.objects.active = joined[part]
            else:
                bpy.context.view_layer.objects.active = ks[0]
            bpy.ops.object.join()
            j = bpy.context.view_layer.objects.active
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            j.name = N + '_' + part; j.data.name = N + '_' + part
            for p in j.data.polygons: p.use_smooth = True
            joined[part] = j
        info['tris'] = sum(g_tris(o) for o in joined.values())
        rootE = bpy.data.objects.new(N, None); tc.objects.link(rootE)
        if 'Head' in joined:
            h = joined['Head']
            h.data.transform(Matrix.Translation(-pivot)); h.location = pivot
        for j in joined.values():
            j.parent = rootE
        os.makedirs(GLB_DIR, exist_ok=True)
        fp = os.path.join(GLB_DIR, 'fleecefall-%s.glb' % N.lower())
        bpy.ops.object.select_all(action='DESELECT')
        rootE.select_set(True)
        for j in joined.values(): j.select_set(True)
        bpy.context.view_layer.objects.active = rootE
        kw = dict(filepath=fp, export_format='GLB', use_selection=True, use_active_scene=True, export_apply=True, export_yup=True,
                  export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False,
                  export_animations=False)
        try:
            bpy.ops.export_scene.gltf(export_vertex_color='MATERIAL', **kw)
        except TypeError:
            bpy.ops.export_scene.gltf(**kw)
        info['file'] = os.path.basename(fp); info['kb'] = round(os.path.getsize(fp)/1024.0)
        info['head_pivot'] = [round(v, 3) for v in pivot]
        info['materials'] = sorted(set(m.name for j in joined.values() for m in j.data.materials if m))
    finally:
        prefs.compute_device_type = old_dev
        win.scene = src_scene
    return info

def g_cleanup():
    tc = bpy.data.collections.get('FFH GLB work')
    if tc:
        for o in list(tc.objects):
            d = o.data; bpy.data.objects.remove(o, do_unlink=True)
            if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh): bpy.data.meshes.remove(d)
    tmp = bpy.data.scenes.get('FFH GLB Bake')
    if tmp:
        bpy.data.scenes.remove(tmp)
    if tc and tc.users == 0:
        bpy.data.collections.remove(tc)

# ==== ffh_cast_part17.py
# ---- part 17: lollipop v2 (dense polar disc so the swirl survives vertex-colour baking)
def acc_lollipop(ctx, hand='L', stick=0.70, R=0.24, th=0.07, colors=None, tilt=0.15, rings=26, seg=128):
    root, coll, pfx = ctx['root'], ctx['coll'], ctx['pfx']
    hc, hd, Y, Z = ctx['body']['hands'][hand]
    up = Vector((0.15*tilt, 0, 1)).normalized()
    p0 = hc - up*0.08; p1 = hc + up*stick
    sb = bmesh.new(); f2_sweep(sb, [p0.lerp(p1, k/6.0) for k in range(7)], [0.02]*7, ring=12, closed=False, caps=True)
    f2_obj(pfx + ' Lolly stick', sb, [f2_mat(pfx + ' Lolly stick', '#FFFFFF', rough=0.4)], root, coll)
    colors = colors or ['#FF4D6D', '#FFFFFF', '#FF9F1C', '#FFFFFF', '#FFE14D', '#FFFFFF', '#3DDC84', '#FFFFFF', '#36B5FF', '#FFFFFF', '#9B5DE5', '#FFFFFF']
    m = c_mat_spiral(pfx + ' Lolly', colors, zscale=9.0, turns=2.0, rough=0.2, coat=1.0, polar=True)
    db = bmesh.new()
    rr0 = R - th*0.5
    prof = [(-th*0.5, rr0*k/rings) for k in range(rings + 1)]
    prof += [(-th*0.5*math.cos(math.pi/2*k/4.0), rr0 + th*0.5*math.sin(math.pi/2*k/4.0)) for k in range(1, 5)]
    prof += [(th*0.5*math.sin(math.pi/2*k/4.0), R - th*0.5*(1 - math.cos(math.pi/2*k/4.0))) for k in range(1, 5)]
    prof += [(th*0.5, rr0*k/rings) for k in range(rings, -1, -1)]
    prof = [(zz, max(0.0, rr)) for zz, rr in prof]
    c_lathe(db, prof, seg, Matrix.Identity(4))
    bmesh.remove_doubles(db, verts=db.verts[:], dist=1e-6) if hasattr(bmesh, 'remove_doubles') else bmesh.ops.remove_doubles(db, verts=db.verts[:], dist=1e-6)
    bmesh.ops.recalc_face_normals(db, faces=db.faces[:])
    o = f2_obj(pfx + ' Lolly', db, [m], root, coll)
    o.location = p1 + up*(R*0.95)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector((1, 0, 0.0)))

# ==== ffh_cast_part18.py
# ---- part 18: game versions of the pilots: lighter, on their own feet, same node layout as the hero GLBs
GAME_DROP = {'Crazy': (' Tramp ',), 'Sunny': (' Skateboard', ' Trucks', ' Wheels')}

def g_dup_game(N, dg, tmp_coll, drop=(), yaw=-math.pi/2):
    root = bpy.data.objects['FFH C ' + N + ' root']
    H = bpy.data.objects['FFH C ' + N + ' head']
    R = Matrix.Rotation(yaw, 4, 'Z') @ root.matrix_world.inverted()
    parts = {'Head': [], 'Body': [], 'HeadKeep': [], 'BodyKeep': []}
    for o in bpy.data.collections[CAST_COLL].objects:
        if not o.name.startswith('FFH C ' + N + ' ') or o.type != 'MESH':
            continue
        if any(d in o.name + ' ' for d in drop):
            continue
        oe = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(oe, preserve_all_data_layers=True, depsgraph=dg)
        me.name = 'FFH GLB ' + o.name[6:]
        no = bpy.data.objects.new(me.name, me); tmp_coll.objects.link(no)
        no.matrix_world = R @ o.matrix_world
        p = o.parent; is_head = False
        while p is not None:
            if p == H:
                is_head = True; break
            p = p.parent
        keep = any(k in o.name for k in GLB_KEEP) and not o.name.endswith(' stick')
        parts[('Head' if is_head else 'Body') + ('Keep' if keep else '')].append(no)
    head_pivot = R @ H.matrix_world.translation
    return parts, head_pivot

def g_export_game(N, target_tris=16000, samples=16, drop=None, ground=True, suffix='-game'):
    win = bpy.context.window
    src_scene = bpy.data.scenes[CAST_SCN]
    win.scene = src_scene
    dg = bpy.context.evaluated_depsgraph_get()
    drop = GAME_DROP.get(N, ()) if drop is None else drop
    tmp = bpy.data.scenes.get('FFH GLB Bake') or bpy.data.scenes.new('FFH GLB Bake')
    tmp.render.engine = 'CYCLES'; tmp.cycles.device = 'GPU'; tmp.cycles.samples = samples
    tc = bpy.data.collections.get('FFH GLB work') or bpy.data.collections.new('FFH GLB work')
    if tc.name not in tmp.collection.children:
        tmp.collection.children.link(tc)
    for o in list(tc.objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is not None and getattr(d, 'users', 1) == 0 and isinstance(d, bpy.types.Mesh): bpy.data.meshes.remove(d)
    parts, pivot = g_dup_game(N, dg, tc, drop)
    pivot = pivot.copy()
    win.scene = tmp
    prefs = bpy.context.preferences.addons['cycles'].preferences
    old_dev = prefs.compute_device_type
    info = {'name': N, 'dropped': list(drop)}
    try:
        prefs.compute_device_type = 'OPTIX'
        allo = parts['Head'] + parts['Body'] + parts['HeadKeep'] + parts['BodyKeep']
        t0 = time.time()
        saved = g_mat_override(allo)
        try:
            g_bake_colors(allo, samples)
        finally:
            g_mat_restore(saved)
        info['bake_s'] = round(time.time() - t0, 1)
        for o in allo:
            for i, m in enumerate(o.data.materials):
                o.data.materials[i] = g_class_mat(m)
            ca = o.data.color_attributes
            for a in [a.name for a in ca if a.name != 'Col']:
                ca.remove(ca[a])
            at = o.data.attributes
            for a in [a.name for a in at if a.name in ('wc', 'fx', 'sc')]:
                at.remove(at[a])
        # Stand the pilot on its own feet once props under it are gone.
        zmin = min((o.matrix_world @ v.co).z for o in allo for v in o.data.vertices)
        info['lift'] = round(zmin, 3)
        if ground and abs(zmin) > 1e-4:
            for o in allo:
                o.matrix_world = Matrix.Translation((0, 0, -zmin)) @ o.matrix_world
            pivot.z -= zmin
        joined = {}
        for part, lst in parts.items():
            if not lst or part.endswith('Keep'): continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in lst: o.select_set(True)
            bpy.context.view_layer.objects.active = lst[0]
            if len(lst) > 1:
                bpy.ops.object.join()
            j = bpy.context.view_layer.objects.active
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            j.name = N + '_' + part; j.data.name = N + '_' + part
            joined[part] = j
        tot = sum(g_tris(o) for o in joined.values())
        keep_t = sum(g_tris(o) for k in ('HeadKeep', 'BodyKeep') for o in parts[k])
        info['tris_src'] = tot + keep_t
        ratio = min(1.0, max(1000.0, target_tris - keep_t) / float(tot))
        for j in joined.values():
            if ratio < 0.999:
                md = j.modifiers.new('dec', 'DECIMATE'); md.ratio = ratio; md.use_collapse_triangulate = True
                bpy.ops.object.select_all(action='DESELECT'); j.select_set(True); bpy.context.view_layer.objects.active = j
                bpy.ops.object.modifier_apply(modifier='dec')
            for p in j.data.polygons: p.use_smooth = True
        for part in ('Head', 'Body'):
            ks = parts[part + 'Keep']
            if not ks: continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in ks: o.select_set(True)
            if part in joined:
                joined[part].select_set(True); bpy.context.view_layer.objects.active = joined[part]
            else:
                bpy.context.view_layer.objects.active = ks[0]
            bpy.ops.object.join()
            j = bpy.context.view_layer.objects.active
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            j.name = N + '_' + part; j.data.name = N + '_' + part
            for p in j.data.polygons: p.use_smooth = True
            joined[part] = j
        info['tris'] = sum(g_tris(o) for o in joined.values())
        lo = [min((v.co[i] for o in joined.values() for v in o.data.vertices)) for i in range(3)]
        hi = [max((v.co[i] for o in joined.values() for v in o.data.vertices)) for i in range(3)]
        info['size'] = [round(hi[i] - lo[i], 3) for i in range(3)]
        info['zmin'] = round(lo[2], 4)
        rootE = bpy.data.objects.new(N, None); tc.objects.link(rootE)
        if 'Head' in joined:
            h = joined['Head']
            h.data.transform(Matrix.Translation(-pivot)); h.location = pivot
        for j in joined.values():
            j.parent = rootE
        os.makedirs(GLB_DIR, exist_ok=True)
        fp = os.path.join(GLB_DIR, 'fleecefall-%s%s.glb' % (N.lower(), suffix))
        bpy.ops.object.select_all(action='DESELECT')
        rootE.select_set(True)
        for j in joined.values(): j.select_set(True)
        bpy.context.view_layer.objects.active = rootE
        kw = dict(filepath=fp, export_format='GLB', use_selection=True, use_active_scene=True, export_apply=True, export_yup=True,
                  export_texcoords=False, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False,
                  export_animations=False)
        try:
            bpy.ops.export_scene.gltf(export_vertex_color='MATERIAL', **kw)
        except TypeError:
            bpy.ops.export_scene.gltf(**kw)
        info['file'] = os.path.basename(fp); info['kb'] = round(os.path.getsize(fp) / 1024.0)
        info['head_pivot'] = [round(v, 3) for v in pivot]
    finally:
        prefs.compute_device_type = old_dev
        win.scene = src_scene
    return info
