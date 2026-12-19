"""Faces that share a plane.

Two faces that lie in one plane, face the same way and overlap are drawn as either one. In a
still that shows as patches which differ from machine to machine (Cycles on a processor shaded
one face by the other where a beam crossed a stem of the same thickness; on a graphics card it
did not), or as one colour breaking up over another. In the game it is z-fighting: the engine
flickers between the two faces as the camera moves.

    python3 art/fleecefall/sheep/coplanar.py assets/fleecefall/sheep/*.glb
    python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch 8 --names Saffron --coplanar

The first reads game models (it needs numpy and nothing else) and lists, for each, how much area
overlaps in one colour and in two. Two colours are what a player can see; one colour drawn twice
is only wasted. --gap-mm=0.1 is how far apart two planes may be and still count as one, and
--colour-step=0.06 how far apart two colours must be to count as two. The second builds pilots
without Blender's window and lists every overlap between the parts of a pilot as they are
rendered, by part and material, with the place of the largest in the pilot's own space (+x front,
+y the pilot's left, +z up, in metres).

Faces that meet back to back (a box standing on a box) are not listed: they face opposite ways and
neither can be seen. A listed overlap that no camera can reach (the back of a star that lies
against its plate) does no harm either; read the list with the picture beside it.

The cure is a real step, not a tiny one: a millimetre or more between the two faces, or one part
ending inside the other. See "Faces in one plane" in this folder's README.
"""
import json
import struct
import sys

import numpy as np


def _clip_area(A, B):
    """Area of the overlap of two triangles in the plane (Sutherland-Hodgman)."""
    def ccw(P):
        s = (P[1][0] - P[0][0])*(P[2][1] - P[0][1]) - (P[1][1] - P[0][1])*(P[2][0] - P[0][0])
        return P if s > 0 else [P[0], P[2], P[1]]
    out = ccw([tuple(p) for p in A]); C = ccw([tuple(p) for p in B])
    for i in range(3):
        a = C[i]; b = C[(i + 1) % 3]
        inp = out; out = []
        if not inp:
            break
        side = [(b[0] - a[0])*(p[1] - a[1]) - (b[1] - a[1])*(p[0] - a[0]) for p in inp]
        for k in range(len(inp)):
            p = inp[k]; q = inp[(k + 1) % len(inp)]; sp = side[k]; sq = side[(k + 1) % len(inp)]
            if sp >= 0:
                out.append(p)
            if (sp > 0 and sq < 0) or (sp < 0 and sq > 0):
                t = sp/(sp - sq); out.append((p[0] + (q[0] - p[0])*t, p[1] + (q[1] - p[1])*t))
    if len(out) < 3:
        return 0.0
    s = 0.0
    for k in range(len(out)):
        p = out[k]; q = out[(k + 1) % len(out)]
        s += p[0]*q[1] - q[0]*p[1]
    return abs(s)*0.5


def find_overlaps(T, tn=2e-3, td=2e-5, depth=1e-4, amin=2e-7, max_pairs=4000000):
    """Pairs of triangles (n, 3, 3) that lie in one plane, face the same way and overlap.

    Two triangles lie in one plane when their normals differ by no more than tn in any component
    and every corner of each is within td (metres) of the other's plane. They overlap when they
    reach more than depth (metres) into each other and share more than amin (square metres).
    Returns a list of (index a, index b, shared area, middle of a, the most a corner of one is off
    the other's plane) and a dict of counts.

    How pairs are found: the triangles are sorted into boxes of normals four tolerances wide, and
    one within a tolerance of a box's wall goes into the box next door as well, so two triangles
    whose normals agree always meet in a box. Inside a box they are swept in order of height along
    the box's own direction, and only those whose heights and outlines overlap are compared."""
    T = np.asarray(T, np.float64)
    nr = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); ar2 = np.sqrt((nr*nr).sum(1))
    ok = ar2 > 2e-9
    src = np.nonzero(ok)[0]
    T = T[ok]; nr = nr[ok]/ar2[ok, None]
    stats = {'triangles': int(len(T)), 'candidates': 0, 'capped': False}
    found = {}
    if len(T) < 2:
        return [], stats
    box = 4.0*tn
    q = nr/box
    key = np.round(q); fr = q - key; key = key.astype(np.int64); own = np.arange(len(T))
    for c in range(3):
        f = fr[own, c]
        sh = np.where(f > 0.25, 1, np.where(f < -0.25, -1, 0))
        m = sh != 0
        if m.any():
            k2 = key[m]; k2[:, c] += sh[m]
            key = np.concatenate([key, k2]); own = np.concatenate([own, own[m]])
    # every box has its own direction and a frame across it
    nb = key*box; nb /= np.linalg.norm(nb, axis=1)[:, None]
    u = np.cross(nb, np.eye(3)[np.argmin(np.abs(nb), axis=1)]); u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(nb, u)
    Tt = T[own]
    h = (Tt*nb[:, None, :]).sum(2); pu = (Tt*u[:, None, :]).sum(2); pv = (Tt*v[:, None, :]).sum(2)
    del Tt
    hmin = h.min(1)
    order = np.lexsort((hmin, key[:, 2], key[:, 1], key[:, 0]))
    key = key[order]; own = own[order]; hmin = hmin[order]; hmax = h.max(1)[order]
    umin = pu.min(1)[order]; umax = pu.max(1)[order]; vmin = pv.min(1)[order]; vmax = pv.max(1)[order]
    bid = np.concatenate([[0], np.cumsum(np.any(key[1:] != key[:-1], axis=1))])
    E = len(own)

    def settle(a, b):
        """The exact tests for a set of pairs, each pair in the frame of its own plane."""
        code = np.unique(np.minimum(a, b)*len(T) + np.maximum(a, b)); a = code // len(T); b = code % len(T)
        na = nr[a]; nc = nr[b]; A3 = T[a]; B3 = T[b]
        gap = np.maximum(np.abs(((B3 - A3[:, :1])*na[:, None, :]).sum(2)).max(1), np.abs(((A3 - B3[:, :1])*nc[:, None, :]).sum(2)).max(1))
        m = (np.abs(na - nc).max(1) <= tn) & (gap <= td)
        if not m.any():
            return
        a = a[m]; b = b[m]; na = na[m]; A3 = A3[m]; B3 = B3[m]; gap = gap[m]
        fu = np.cross(na, np.eye(3)[np.argmin(np.abs(na), axis=1)]); fu /= np.linalg.norm(fu, axis=1)[:, None]; fv = np.cross(na, fu)
        A = np.stack([(A3*fu[:, None, :]).sum(2), (A3*fv[:, None, :]).sum(2)], axis=2)
        B = np.stack([(B3*fu[:, None, :]).sum(2), (B3*fv[:, None, :]).sum(2)], axis=2)
        dep = np.full(len(a), np.inf)
        for X in (A, B):
            for k in range(3):
                ed = X[:, (k + 1) % 3] - X[:, k]
                nx = np.stack([-ed[:, 1], ed[:, 0]], axis=1); ln = np.linalg.norm(nx, axis=1); ln[ln == 0] = 1.0; nx /= ln[:, None]
                pa = (A*nx[:, None, :]).sum(2); pb = (B*nx[:, None, :]).sum(2)
                dep = np.minimum(dep, np.minimum(pa.max(1), pb.max(1)) - np.maximum(pa.min(1), pb.min(1)))
        for i in np.nonzero(dep > depth)[0]:
            k = (int(a[i]), int(b[i]))
            if k not in found:
                ar = _clip_area(A[i], B[i])
                if ar > amin:
                    found[k] = (float(ar), tuple(float(x) for x in A3[i].mean(0)), float(gap[i]))

    act = np.arange(E - 1); step = 0; CA = []; CB = []; held = 0
    while len(act):
        step += 1
        j = act + step
        m = j < E
        act = act[m]; j = j[m]
        m = (bid[j] == bid[act]) & (hmin[j] <= hmax[act] + td)
        act = act[m]; j = j[m]
        m = ((np.minimum(umax[act], umax[j]) - np.maximum(umin[act], umin[j]) > depth)
             & (np.minimum(vmax[act], vmax[j]) - np.maximum(vmin[act], vmin[j]) > depth))
        if m.any():
            CA.append(own[act[m]]); CB.append(own[j[m]]); held += int(m.sum()); stats['candidates'] += int(m.sum())
        if held > 200000:
            settle(np.concatenate(CA), np.concatenate(CB)); CA = []; CB = []; held = 0
        if stats['candidates'] > max_pairs:
            stats['capped'] = True
            break
    if CA:
        settle(np.concatenate(CA), np.concatenate(CB))
    return [(int(src[a]), int(src[b]), ar, pos, gap) for (a, b), (ar, pos, gap) in sorted(found.items())], stats


# ---- game models

_CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
_NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
_CMAX = {5120: 127.0, 5121: 255.0, 5122: 32767.0, 5123: 65535.0}


def glb_triangles(path):
    """The triangles of a GLB where the game draws them, the colour of each (its vertex colours
    times its material's own) and the node and material each belongs to."""
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8

    def arr(ai):
        a = j['accessors'][ai]; bv = j['bufferViews'][a['bufferView']]
        dt = np.dtype(_CT[a['componentType']]); nc = _NC[a['type']]; es = dt.itemsize*nc
        off = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = bv.get('byteStride') or es
        idx = off + stride*np.arange(a['count'])[:, None] + np.arange(es)[None, :]
        v = np.frombuffer(b, dtype=np.uint8)[idx].copy().view(dt).reshape(a['count'], nc).astype(np.float64)
        return v/_CMAX[a['componentType']] if a.get('normalized') else v

    def local(nd):
        if 'matrix' in nd:
            return np.array(nd['matrix'], float).reshape(4, 4).T
        M = np.diag(list(nd.get('scale', (1.0, 1.0, 1.0))) + [1.0])
        if 'rotation' in nd:
            x, y, z, w = nd['rotation']
            M = np.array([[1 - 2*(y*y + z*z), 2*(x*y - z*w), 2*(x*z + y*w), 0], [2*(x*y + z*w), 1 - 2*(x*x + z*z), 2*(y*z - x*w), 0],
                          [2*(x*z - y*w), 2*(y*z + x*w), 1 - 2*(x*x + y*y), 0], [0, 0, 0, 1]]) @ M
        if 'translation' in nd:
            Tm = np.eye(4); Tm[:3, 3] = nd['translation']; M = Tm @ M
        return M
    Ts = []; Cs = []; Ls = []; names = []

    def walk(ni, M):
        nd = j['nodes'][ni]; M = M @ local(nd)
        if 'mesh' in nd:
            for pr in j['meshes'][nd['mesh']]['primitives']:
                P = arr(pr['attributes']['POSITION']); P = P @ M[:3, :3].T + M[:3, 3]
                I = arr(pr['indices']).reshape(-1, 3).astype(np.int64)
                mat = j['materials'][pr['material']] if 'material' in pr else {}
                f = np.array(mat.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1]))[:3]
                C = arr(pr['attributes']['COLOR_0'])[:, :3]*f if 'COLOR_0' in pr['attributes'] else np.tile(f, (len(P), 1))
                names.append('%s/%s' % (nd.get('name', '?'), mat.get('name', '-')))
                Ts.append(P[I]); Cs.append(C[I].mean(1)); Ls.append(np.full(len(I), len(names) - 1))
        for c in nd.get('children', []):
            walk(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']:
        walk(r, np.eye(4))
    return np.concatenate(Ts), np.concatenate(Cs), np.concatenate(Ls), names


def glb_report(paths, colour_step=0.06, td=1e-4, show=6, out=sys.stdout):
    """Print each game model's overlaps; returns the two-colour area of each, in square centimetres.
    The game's depth buffer tells two faces apart less finely than a render does (about a quarter
    of a millimetre at 20 metres, with 24 bits and the game's near plane), so planes are compared
    more loosely here than in Blender."""
    res = {}
    for p in paths:
        T, C, L, names = glb_triangles(p)
        hits, st = find_overlaps(T, tn=5e-3, td=td, depth=3e-4, amin=4e-7)
        rows = {}; same = two = 0.0
        for (ia, ib, ar, pos, gap) in hits:
            dc = float(np.abs(C[ia] - C[ib]).max())
            if dc < colour_step:
                same += ar
                continue
            two += ar
            e = rows.setdefault(tuple(sorted((names[L[ia]], names[L[ib]]))), [0.0, 0, pos, 0.0, dc, gap])
            e[0] += ar; e[1] += 1; e[5] = max(e[5], gap)
            if ar > e[3]:
                e[2:5] = [pos, ar, dc]
        res[p] = two*1e4
        print('%-36s %6d triangles   two colours %8.2f cm2   one colour %8.2f cm2%s'
              % ('/'.join(p.replace('\\', '/').split('/')[-2:]), len(T), two*1e4, same*1e4, '   (stopped early: too many)' if st['capped'] else ''), file=out)
        for k, v in sorted(rows.items(), key=lambda kv: -kv[1][0])[:show]:
            print('      %8.2f cm2 %4d pairs   %s  x  %s   at (%.3f, %.3f, %.3f), colours %.2f apart, planes within %.3f mm'
                  % (v[0]*1e4, v[1], k[0], k[1], v[2][0], v[2][1], v[2][2], v[4], v[5]*1e3), file=out)
    return res


# ---- built pilots, in Blender

def pilot_triangles(ns, N):
    """The triangles of a built pilot as rendered (modifiers applied), where the stage has them,
    the label (part | material) of each, the labels, and the matrix that takes a place on the
    stage into the pilot's own space. ns is the namespace the cast's scripts were loaded into."""
    import bpy
    coll = bpy.data.collections[ns['CAST_COLL']]
    ns['c_portrait_solo'](N)                # a hidden part is not evaluated: show the pilot first
    try:
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get(); dg.update()
        Ts = []; Ls = []; labels = []
        for o in coll.objects:
            if o.type != 'MESH' or not (o.name == 'FFH C ' + N or o.name.startswith('FFH C ' + N + ' ')):
                continue
            oe = o.evaluated_get(dg); me = oe.to_mesh()
            try:
                me.calc_loop_triangles()
                nv = len(me.vertices); nt = len(me.loop_triangles)
                if not nt:
                    continue
                co = np.empty(nv*3, np.float32); me.vertices.foreach_get('co', co)
                M = np.array(oe.matrix_world, dtype=np.float64)
                co = co.reshape(nv, 3).astype(np.float64) @ M[:3, :3].T + M[:3, 3]
                ti = np.empty(nt*3, np.int32); me.loop_triangles.foreach_get('vertices', ti)
                mi = np.empty(nt, np.int32); me.loop_triangles.foreach_get('material_index', mi)
                mats = [m.name if m else '-' for m in me.materials] or ['-']
                base = len(labels); part = o.name[len('FFH C ' + N):].strip() or '(root)'
                labels.extend('%s | %s' % (part, m) for m in mats)
                Ts.append(co[ti.reshape(nt, 3)]); Ls.append(base + np.clip(mi, 0, len(mats) - 1))
            finally:
                oe.to_mesh_clear()
        rt = bpy.data.objects.get('FFH C ' + N + ' root')
        Ri = np.array(rt.matrix_world.inverted(), dtype=np.float64) if rt else np.eye(4)
        return np.concatenate(Ts), np.concatenate(Ls), labels, Ri
    finally:
        ns['c_stage_show_all'](); ns['ga_park']()


def pilot_report(ns, names, show=12, out=sys.stdout):
    """Print the overlaps between the parts of built pilots; returns the shared area of each, in
    square centimetres. A place is given in the pilot's own space."""
    res = {}
    for N in names:
        T, L, labels, Ri = pilot_triangles(ns, N)
        hits, st = find_overlaps(T)
        rows = {}
        for (ia, ib, ar, pos, gap) in hits:
            e = rows.setdefault(tuple(sorted((labels[L[ia]], labels[L[ib]]))), [0.0, 0, pos, 0.0])
            e[0] += ar; e[1] += 1
            if ar > e[3]:
                e[2:4] = [pos, ar]
        res[N] = sum(v[0] for v in rows.values())*1e4
        print('%-10s %7d triangles   %d overlap%s%s' % (N, len(T), len(hits), '' if len(hits) == 1 else 's', '   (stopped early: too many)' if st['capped'] else ''), file=out)
        for k, v in sorted(rows.items(), key=lambda kv: -kv[1][0])[:show]:
            p = Ri[:3, :3] @ np.array(v[2]) + Ri[:3, 3]
            print('      %8.3f cm2 %4d pairs   %s  x  %s   at (%.2f, %.2f, %.2f)' % (v[0]*1e4, v[1], k[0], k[1], p[0], p[1], p[2]), file=out)
    return res


if __name__ == '__main__':
    files = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not files:
        sys.exit(__doc__)
    step = 0.06; gap = 1e-4
    for a in sys.argv[1:]:
        if a.startswith('--colour-step='):
            step = float(a.split('=', 1)[1])
        if a.startswith('--gap-mm='):
            gap = float(a.split('=', 1)[1])*1e-3
    r = glb_report(files, colour_step=step, td=gap)
    print('%d model%s, %d with two colours in one plane (over 0.5 cm2), %.2f cm2 in all'
          % (len(r), '' if len(r) == 1 else 's', sum(1 for v in r.values() if v > 0.5), sum(r.values())))
