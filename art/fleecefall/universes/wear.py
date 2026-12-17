# What the roster's pilots wear: one builder per piece parts.py can read from
# a look, placed from the body builder's anchors with the universe's own kit.
#
# Three bodies wear the same pieces: CartoonSheep's chibi and Hand of YHWH's
# sketch walk on four legs, The Real Sheep stands upright with arms. So a piece
# never uses fixed coordinates: hats go on the hat frame (A["hat"]: where the
# rim sits on that head and how it tilts), clothes are cut to the fleece they
# cover (rays find its surface), and a held prop goes to the hand or, with no
# hand, to the shoulder.
import math, os, random, re
from mathutils import Vector, Matrix, Euler, noise
from common import *
from parts import COLOURS, RAINBOW, HATS

V = lambda *a: Vector(a)
PIECE = {}
TRIS = bool(os.environ.get("FF_TRIS"))      # print what each piece costs


def piece(*names):
    def deco(fn):
        for n in names:
            PIECE[n] = fn
        return fn
    return deco


def cloth(S, name, fn, nu, nv, colour_at, thick, cls="fabric", wobble=None):
    """Cloth through fn(u, v) (u and v from 0 to 1), nu by nv quads, each quad
    in colour_at(i, j): stripes and checks are cut into the cloth, not laid on
    it. One mesh, a material for each colour, so the cloth has one thickness
    and one edge however many colours it is cut from. A quad with no colour
    (None), or with a corner where fn gives None, is left out."""
    grid = [[fn(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)]
    grid = [[None if p is None else Vector(p) for p in row] for row in grid]
    bm = bmesh.new()
    vs, colours = {}, []

    def vert(i, j):
        if (i, j) not in vs:
            vs[(i, j)] = bm.verts.new(grid[j][i])
        return vs[(i, j)]
    for j in range(nv):
        for i in range(nu):
            col = colour_at(i, j)
            corners = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))
            if col is None or any(grid[b][a] is None for a, b in corners):
                continue
            try:
                f = bm.faces.new([vert(a, b) for a, b in corners])
            except ValueError:
                continue
            if col not in colours:
                colours.append(col)
            f.material_index = colours.index(col)
    if not colours:
        bm.free()
        return []
    o = mesh_obj(S._name(name), bm, None, True)
    for col in colours:
        o.data.materials.append(S.material(col, cls))
    if thick:
        mod(o, "SOLIDIFY", thickness=thick, offset=0.0)
        apply(o)
    if wobble:
        # Hand of YHWH: the whole cloth wobbles as one.
        jitter(o, amount=wobble[0], scale=wobble[1], seed=wobble[2])
    return [o]


class Dresser:
    def __init__(d, S, A, C, P, style):
        d.S, d.A, d.C, d.P, d.style = S, A, C, P, style
        d.p = C["roster"]
        d.rnd = random.Random(sum(map(ord, d.p["id"])))
        d.k = A["scale"]
        d.f = d.k + 0.3
        d.H, d.hs, d.cr, d.nk, d.B, d.bs, d.er = A["H"], A["hs"], A["crown"], A["neck"], A["B"], A["bs"], A["er"]
        d.u = d.hs.x / 0.41          # the head's size against CartoonSheep's
        d.w = d.bs.x / 0.7           # the body's width against CartoonSheep's
        d.up = A.get("upright", False)
        d.head, d.body = P["head"], P["body"]
        d.acc, d.wool, d.face = d.p["horn"], C["wool"], C["face"]
        d.look = d.p["look"].lower()
        d.parts = C.get("parts", [])
        d.faces = [o for o in d.head if o is not None]   # the bare head, for rays
        d.side = A.get("hand") or d.B + V(d.bs.x * 1.02, -d.bs.y * 0.38, -d.bs.z * 0.1)
        d.hatf = A["hat"]
        d.R = Matrix.Rotation(d.hatf["tilt"], 3, "X")
        d.hat = None                 # the hat on the head, once it is on
        d.hat_top = None             # how high it reaches, for goggles pushed up on it
        d.over = []                  # cloth the pack must clear
        d.thick = {"cartoon": 0.03, "hand": 0.02, "real": 0.012}[style]
        d.nf = 0                     # rows in the chest dome of the last four-legged garment cut

    # ---- colours ------------------------------------------------------------
    def col(d, c, default=None, i=0):
        c = c or default or d.acc
        return RAINBOW[i % len(RAINBOW)] if c == "rainbow" else c

    def has(d, *names):
        return any(q["piece"] in names for q in d.parts)

    def part(d, name):
        return next((q for q in d.parts if q["piece"] == name), None)

    # ---- small shapes ---------------------------------------------------------
    def ball(d, name, colour, loc, r, scale=(1, 1, 1), rot=(0, 0, 0), cls="plastic", fine=False):
        return d.S.sphere(name, colour, loc, r, scale, rot, cls=cls, seg=22 if fine else 16, ring=14 if fine else 10)

    def bit(d, name, colour, loc, r, scale=(1, 1, 1), rot=(0, 0, 0), cls="plastic"):
        return d.S.sphere(name, colour, loc, r, scale, rot, cls=cls, seg=11, ring=8)

    def fleece(d, name, colour, loc, r, scale=(1, 1, 1), lean=False):
        """A ball of wool: a puff for the chibi, a wobbly one for the sketch,
        a lump of locks for the real sheep."""
        # A small puff (a fringe under a hat) needs fewer faces than a beard's;
        # so does one of many (lean).
        small = r < 0.34 * d.hatf["rx"]
        o = d.S.sphere(name, colour, loc, r, scale, cls="wool", seg=14 if small else (16 if lean else 18), ring=9 if small else (10 if lean else 12))
        if d.style == "real":
            freeze(o)
            off = d.rnd.random() * 40
            displace_noise(o, fn=lambda co, n: 0.13 * r * (0.5 - noise.voronoi(co * (2.4 / r) + V(off, 0, 0), distance_metric="DISTANCE")[0][0]))
        return o

    def star(d, name, colour, c, r, cls="glow", axis=None):
        """A five-pointed star facing along axis (default: the camera side,
        -y): one faceted piece, like a cut gem."""
        a = (axis or V(0, -1, 0)).normalized()
        e1 = a.cross(V(0, 0, 1))
        e1 = e1.normalized() if e1.length > 1e-4 else V(1, 0, 0)
        e2 = e1.cross(a)
        bm = bmesh.new()
        c = Vector(c)
        front, back = bm.verts.new(c + a * r * 0.3), bm.verts.new(c - a * r * 0.3)
        rim = []
        for i in range(10):
            ang = math.pi / 2 + i * math.tau / 10
            rr = r * (1.0 if i % 2 == 0 else 0.46)
            rim.append(bm.verts.new(c + (e1 * math.cos(ang) + e2 * math.sin(ang)) * rr))
        for i in range(10):
            bm.faces.new((front, rim[i], rim[(i + 1) % 10]))
            bm.faces.new((back, rim[(i + 1) % 10], rim[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return [d.S.finish(mesh_obj(d.S._name(name), bm, d.S.material(colour, cls), smooth=False), cls)]

    def blade(d, name, colour, base, tip, width, cls="plastic", flat=None, thick=0.18):
        """A leaf cut from eight flat faces (a scale, a feather's barb): for
        where there are many."""
        ax = (tip - base)
        n = flat or V(0, -1, 0)
        n = (n - ax.normalized() * n.dot(ax.normalized()))
        n = n.normalized() if n.length > 1e-4 else ax.normalized().cross(V(1, 0, 0)).normalized()
        side = ax.normalized().cross(n)
        mid = base + ax * 0.42
        bm = bmesh.new()
        vb, vt = bm.verts.new(base), bm.verts.new(tip)
        ring = [bm.verts.new(mid + side * width / 2), bm.verts.new(mid + n * width * thick), bm.verts.new(mid - side * width / 2), bm.verts.new(mid - n * width * thick)]
        for i in range(4):
            bm.faces.new((vb, ring[(i + 1) % 4], ring[i]))
            bm.faces.new((vt, ring[i], ring[(i + 1) % 4]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return d.S.finish(mesh_obj(d.S._name(name), bm, d.S.material(colour, cls), smooth=False), cls)

    def leaf(d, name, colour, base, tip, width, cls="plastic", flat=None, seg=12, ring=8):
        """A leaf from base to tip: a flattened ball, lying in the plane with
        normal flat (default: facing forward)."""
        ax = (tip - base)
        L = ax.length
        ax = ax.normalized()
        n = flat or V(0, -1, 0)
        n = (n - ax * n.dot(ax))
        n = n.normalized() if n.length > 1e-4 else ax.cross(V(1, 0, 0)).normalized()
        side = ax.cross(n)
        M = Matrix((side, n, ax)).transposed()
        return d.S.sphere(name, colour, (base + tip) / 2, 1, (width / 2, max(0.008, width * 0.12), L / 2), M.to_euler(), cls=cls, seg=seg, ring=ring)

    # ---- the head ---------------------------------------------------------------
    def hp(d, a, b, t):
        """A point on the hat frame: a across (1 = the rim's half-width), b
        front (-1) to back (1), t up (1 = the dome's height)."""
        h = d.hatf
        return h["c"] + d.R @ V(a * h["rx"], b * h["ry"], t * h["h"])

    def hrot(d, x=0.0, y=0.0, z=0.0):
        return (d.hatf["tilt"] + x, y, z)

    def up_axis(d):
        return d.R @ V(0, 0, 1)

    def dome(d, name, colour, sx=1.0, sy=1.0, sz=1.0, cls="fabric", at=0.0, lift=0.0):
        """The upper half of an egg on the hat frame: a cap's crown. `at` moves
        the cut down (below the rim) or up; `lift` raises the whole dome."""
        h = d.hatf
        c = d.hp(0, 0, lift)
        o = d.S.sphere(name, colour, c, 1, (h["rx"] * sx, h["ry"] * sy, h["h"] * sz), d.hrot(), cls=cls, seg=28, ring=16)
        return cut(o, d.hp(0, 0, lift + at), d.up_axis())

    def fringe(d, colour=None, n=7, lo=-0.1):
        """Curls showing under a hat's rim, round the sides and back."""
        c = colour or d.C.get("tuft") or d.wool
        h = d.hatf
        for i in range(n):
            a = math.radians(70 + 220 * i / (n - 1))          # from one temple round the back to the other
            p = d.hp(math.sin(a) * 1.0, -math.cos(a) * 1.0, lo)
            d.head.append(d.fleece("fringe", c, p, 0.3 * h["rx"]))

    def on_head(d, p, lift=0.01):
        """p brought in onto the bare head, along the line to its middle."""
        dv = (p - d.H)
        if dv.length < 1e-6:
            return p
        dv = dv.normalized()
        q, n = hit_any(d.faces, d.H + dv * 2.5, -dv, 5)
        return p if q is None else q + dv * lift

    def front(d, x, z):
        """The face's front surface at (x, z): its y."""
        p, n = hit_any(d.faces, (x, d.H.y - 3, z), (0, 1, 0), 6)
        return p.y if p else d.A["fy"]

    def face_patch(d, name, colour, axis, au, av=None, cls="skin"):
        """A marking on the face: the face's own shape a hair larger, cut to
        the part within au (sideways) and av (up and down) of axis; with no
        av, to a round patch of half-angle au."""
        c, r, rot = d.A["face"]
        k = {"cartoon": 1.018, "hand": 1.03, "real": 1.03}[d.style]
        if d.style == "hand":
            # The sketch's face is wobbled by hand, so its markings are that
            # very shape: a true ellipsoid would sink into it in places.
            o = shell(d.A["headobj"], d.S._name(name), d.S.material(colour, cls), c, k)
        else:
            o = sphere(d.S._name(name), d.S.material(colour, cls), c, 1, tuple(r * k), rot, seg=26, ring=16)
        a = axis.normalized()
        s = a.cross(V(0, 0, 1)).normalized()
        t = s.cross(a)
        if av is None:
            planes = [a * math.sin(au) + (s * math.cos(i * math.tau / 10) + t * math.sin(i * math.tau / 10)) * math.cos(au) for i in range(10)]
        else:
            planes = (a * math.sin(au) + s * math.cos(au), a * math.sin(au) - s * math.cos(au), a * math.sin(av) + t * math.cos(av), a * math.sin(av) - t * math.cos(av))
        for n in planes:
            cut(o, c, n)
        return o

    # ---- the body ---------------------------------------------------------------
    def reach(d, a, dv, ells):
        """How far a union of ellipsoids reaches from a along the unit dv."""
        best = 0.0
        for c, r in ells:
            p = V((a.x - c.x) / r.x, (a.y - c.y) / r.y, (a.z - c.z) / r.z)
            q = V(dv.x / r.x, dv.y / r.y, dv.z / r.z)
            A_, B_, C_ = q.dot(q), 2 * p.dot(q), p.dot(p) - 1
            disc = B_ * B_ - 4 * A_ * C_
            if disc >= 0:
                best = max(best, (-B_ + math.sqrt(disc)) / (2 * A_))
        return best

    def garment(d, y0=-0.5, y1=0.42, tmax=2.25, hem=0.98, top=1.6, off=None, grow=0.0, skirt=False, dome=True, seat=False):
        """Cloth cut to the fleece. Returns fn(u, v), nu, nv.

        On four legs it closes round the chest and lies over the back and down
        the sides (tmax, from the spine) as far as y1 along the body. Upright
        it wraps the torso from the collar down to `hem`: cut to the torso's
        own shapes, so it passes inside the arms (a sleeve goes round each),
        and below the hips a skirt hangs free."""
        from sheep import _spread, _grid
        wool, B, bs = d.A["body"], d.B, d.bs
        if d.up:
            off = 0.022 if off is None else off
            ax = V(0, 0.02, 0)
            ells = d.A["torso"] + (d.A["thighs"] if skirt or seat else [])
            # Close rows over the shoulders, where the cloth turns from the
            # collar out to the arms, then even ones down to the hem.
            zs = [top, top - 0.02, top - 0.045, top - 0.075, top - 0.11] if dome else [top]
            n = max(3, round((zs[-1] - hem) / 0.06))
            zs += [zs[-1] + (hem - zs[-1]) * (j + 1) / n for j in range(n)]
            nu, nv = 24, len(zs) - 1
            R = []
            for z in zs:
                row = []
                a = ax + V(0, 0, z)
                for i in range(nu + 1):
                    ph = (i / nu - 0.5) * math.tau        # 0 at the front; the seam is at the back
                    dv = V(math.sin(ph), -math.cos(ph), 0)
                    an = d.reach(a, dv, ells)
                    ok, q, _ = surface_point(wool, a, dv, 3)
                    r = max(an, min((q - a).length, an + 0.05)) if ok else an
                    r = max(r, 0.128)                   # never tighter than the neck
                    if skirt and z < min(1.02, top):
                        v = (min(1.02, top) - z) / 0.4
                        ea, eb = 0.25 + (0.1 + grow) * v, 0.19 + (0.1 + grow) * v
                        r = max(r, ea * eb / math.sqrt((eb * math.sin(ph)) ** 2 + (ea * math.cos(ph)) ** 2))
                    row.append(r)
                R.append(row)
            # Smooth round each ring, not from ring to ring: the shoulders keep their slope.
            R = [[(row[(i - 1) % nu] + 2 * row[i % nu] + row[(i + 1) % nu]) / 4 for i in range(nu + 1)] for row in R]

            def fn(u, v):
                ph = (u - 0.5) * math.tau
                jf = min(nv - 1e-6, max(0.0, v * nv))
                j = int(jf)
                z = zs[j] + (zs[j + 1] - zs[j]) * (jf - j)
                r = _grid(R, u, v) + off
                if skirt:
                    r *= 1 + 0.03 * max(0.0, (1.0 - z) / 0.4) * math.sin(ph * 8)
                return ax + V(math.sin(ph) * r, -math.cos(ph) * r, z)
            return fn, nu, nv
        off = (0.028 + 0.014 * d.k) if off is None else off
        Y0, Y1 = B.y + bs.y * y0, B.y + bs.y * y1
        chest = math.pi / 2 - 0.03
        nu, nf, nb = 22, (5 if dome else 0), (10 if dome else 5)
        nv = nf + nb
        d.nf = nf
        # Closed round the front of the chest, open under the belly.
        tm = (lambda j: math.pi if j <= 1 else (math.pi + (tmax - math.pi) * min(1.0, (j - 1) / nf))) if dome else (lambda j: tmax)
        R = []
        for j in range(nv + 1):
            row = []
            for i in range(nu + 1):
                th = (i / nu - 0.5) * 2 * tm(j)
                if j < nf:
                    ph = (1 - j / nf) * chest
                    o, dv = V(0, Y0, B.z), V(math.sin(th) * math.cos(ph), -math.sin(ph), math.cos(th) * math.cos(ph))
                else:
                    o, dv = V(0, Y0 + (Y1 - Y0) * (j - nf) / nb, B.z), V(math.sin(th), 0, math.cos(th))
                ok, q, _ = surface_point(wool, o + dv * 3, -dv, 6)
                row.append((q - o).length if ok else 0.0)
            R.append(row)
        R = _spread(R, 1)

        def fn(u, v):
            jf = min(nv - 1e-6, max(0.0, v * nv))
            j = int(jf)
            t = tm(j) + (tm(j + 1) - tm(j)) * (jf - j)
            th = (u - 0.5) * 2 * t
            r = _grid(R, u, v) + off + grow * max(0.0, (jf - nf) / nb) ** 2
            if jf < nf:
                ph = (1 - jf / nf) * chest
                return V(0, Y0, B.z) + V(math.sin(th) * math.cos(ph), -math.sin(ph), math.cos(th) * math.cos(ph)) * r
            return V(math.sin(th) * r, Y0 + (Y1 - Y0) * (jf - nf) / nb, B.z + math.cos(th) * r)
        return fn, nu, nv

    def sleeve(d, name, colour, pts, radius, cls="fabric", sides=10):
        """A sleeve or a trouser leg: a tube of cloth round a limb."""
        o = d.S.tube(name, colour, pts, radius, cls=cls, sides=sides, res=4)
        d.body.append(o)
        d.over.append(o)
        return o

    def limbs(d, colour, arms="long", legs=None, cuff=None):
        """Sleeves and trouser legs for a garment. Upright: arms 'long',
        'short' or None, legs 'long', 'short' or None. On four legs the front
        pair wear the sleeves and the back pair the trousers."""
        cuff = cuff or shade(colour, 1, 0.82)
        if d.up:
            for (sho, elb, wri), (c0, _) in zip(d.A["arms"], d.A["torso"][4:6]):
                s = 1 if sho.x > 0 else -1
                pts = [c0 + V(-s * 0.02, 0, 0.03), V(s * 0.3, 0.02, 1.41), V(s * 0.325, 0.025, 1.28), V(s * 0.335, 0.02, 1.2)]
                rad = [0.128, 0.122, 0.115, 0.108]
                if arms == "long":
                    pts += [elb, wri + (elb - wri) * 0.2]
                    rad += [0.082, 0.07]
                if arms:
                    d.sleeve("sleeve", colour, pts, lambda t, rad=rad: rad[min(len(rad) - 1, int(t * (len(rad) - 1) + 0.5))])
                    d.body.append(d.S.torus("cuff", cuff, pts[-1], rad[-1] * 0.98, 0.014, rot=(pts[-1] - pts[-2]).to_track_quat("Z", "Y").to_euler(), cls="fabric", seg=14, ring=5))
            for (kn, an), (c0, r0) in zip(d.A["shins"], d.A["thighs"]):
                if not legs:
                    break
                pts = [c0 + V(0, 0, 0.16), c0, kn + V(0, 0.005, 0.03)]
                rad = [0.15, 0.142, 0.105]
                if legs == "long":
                    pts += [kn + (an - kn) * 0.55, an + V(0, 0, 0.06)]
                    rad += [0.082, 0.072]
                d.sleeve("trouser", colour, pts, lambda t, rad=rad: rad[min(len(rad) - 1, int(t * (len(rad) - 1) + 0.5))], sides=11)
                d.body.append(d.S.torus("cuff", cuff, pts[-1], rad[-1] * 0.98, 0.014, cls="fabric", seg=14, ring=5))
            return
        L = d.A.get("legs4", [])
        for i, leg in enumerate(L):
            front = i < 2
            want = arms if front else legs
            if not want:
                continue
            pts, r = leg["pts"], leg["r"]
            top, bot = pts[0], pts[-1]
            t1 = 0.62 if want == "long" else 0.4
            if len(pts) == 2:
                path = [top, top + (bot - top) * t1]
            else:
                # A bent stick leg: follow it.
                path = [pts[0], pts[0] + (pts[1] - pts[0]) * min(1.0, t1 * 2)] + ([pts[1] + (pts[2] - pts[1]) * (t1 * 2 - 1)] if t1 > 0.5 else [])
            rr = r * 1.22 + 0.012
            d.sleeve("legsleeve", colour, path, rr, sides=10)
            d.body.append(d.S.torus("cuff", cuff, path[-1], rr * 1.0, 0.016 * d.f, rot=(path[-1] - path[-2]).to_track_quat("Z", "Y").to_euler(), cls="fabric", seg=14, ring=5))

    def sew(d, name, fn, nu, nv, colour_at, cls="fabric", to=None):
        wob = (0.006, 2.0, d.rnd.random() * 50) if d.style == "hand" else None
        objs = cloth(d.S, name, fn, nu, nv, colour_at, d.thick, cls, wob)
        (to if to is not None else d.body).extend(objs)
        d.over.extend(objs)
        return objs

    def on_wool(d, n, zmin=0.0, back=False, front=False):
        """n points on the fleece with their normals."""
        from sheep import on_body
        out = []
        for pt, nr in on_body(d.A, d.rnd, n * 3, zmin):
            rel = pt.y - d.B.y
            if (back and rel < 0) or (front and rel > 0):
                continue
            out.append((pt, nr))
            if len(out) >= n:
                break
        return out

    def chest_point(d, drop=0.0):
        """A point on the front of the chest, under the chin, and its normal."""
        if d.up:
            o = V(0, -3, 1.44 - drop)
        else:
            o = V(0, -3, d.nk.z - d.bs.z * (0.42 + drop))
        p, n = hit_any([d.A["body"]] + d.over, o, (0, 1, 0), 8)
        if p is None:
            p, n = d.nk + V(0, -0.3 * d.k - 0.1, -0.25), V(0, -1, 0)
        return p, n


# ---------------------------------------------------------------------------
# On the head
# ---------------------------------------------------------------------------
@piece("cap", "visor")
def _cap(d, q):
    c = d.col(q["colour"])
    h = d.hatf
    dark = shade(c, 1, 0.82)
    back = "backwards" in q["ctx"]
    if q["piece"] == "cap":
        d.head.append(d.dome("cap", c))
        d.head.append(d.bit("capbutton", dark, d.hp(0, 0, 1.0), 0.09 * h["rx"], cls="fabric"))
        d.fringe()
        d.hat_top = 0.55
    else:
        d.head.append(d.S.torus("visorband", c, d.hp(0, 0, 0.04), h["rx"] * 1.01, 0.1 * h["rx"], rot=d.hrot(), scale=(1, h["ry"] / h["rx"], 0.8), cls="fabric", seg=28, ring=8))
        d.hat_top = 0.3
    # The brim: a tongue of cloth that points forward and dips a little (or
    # points back, on a cap worn backwards).
    s = 1 if back else -1
    brim_c = d.col(q["colour"], i=1) if q["colour"] == "rainbow" else dark
    d.head.append(d.S.cyl("brim", brim_c, d.hp(0, s * 1.18, 0.02), h["rx"] * 0.72, 0.035 * d.u + 0.008, rot=d.hrot(s * 0.16), scale=(1, 0.78, 1), cls="fabric", seg=22))
    if "wings" in q["mods"]:
        _hat_wings(d, d.col(q["mods"]["wings"] if isinstance(q["mods"]["wings"], str) else None, "#ffc83a"), 0.3)
    d.hat = q["piece"]


def _hat_wings(d, c, t, out=0.98, size=1.0):
    """A pair of small wings on the sides of a hat: four feathers each, swept
    up and back."""
    h = d.hatf
    for s in (-1, 1):
        root = d.hp(s * out, 0.15, t)
        for i, (dy, dz, L) in enumerate(((0.75, 0.95, 1.0), (1.0, 0.62, 0.95), (1.1, 0.3, 0.82), (1.1, 0.02, 0.66))):
            tip = root + d.R @ (V(s * 0.3 * h["rx"], dy * h["ry"], dz * h["h"] * 1.5) * (L * size))
            d.head.append(d.leaf("hatwing", c if i % 2 == 0 else shade(c, 1, 0.9), root, tip, 0.34 * h["rx"] * size * (1 - 0.1 * i), cls="gold", flat=V(s, 0.25, 0)))
        d.head.append(d.bit("wingroot", c, root, 0.1 * h["rx"] * size, cls="gold"))


@piece("beanie", "bucket", "flightcap")
def _soft_hat(d, q):
    c = d.col(q["colour"], "#8a5a34" if q["piece"] == "flightcap" else None)
    h = d.hatf
    kind = q["piece"]
    if kind == "beanie":
        d.head.append(d.dome("beanie", c, 1.02, 1.02, 1.18))
        d.head.append(d.S.torus("cuff", shade(c, 1, 0.84), d.hp(0, 0, 0.06), h["rx"] * 1.0, 0.16 * h["rx"], rot=d.hrot(), scale=(1, h["ry"] / h["rx"], 0.9), cls="fabric", seg=28, ring=8))
        pc = c
        m = re.search(r"(\w+) pompom", q["ctx"])
        if m and m.group(1) in COLOURS:
            pc = d.col(COLOURS[m.group(1)])
        d.head.append(d.fleece("pompom", pc, d.hp(0, 0.05, 1.28), 0.27 * h["rx"]))
        if "trapper" in q["ctx"]:
            for e in d.A["ears"]:
                s = 1 if e.x > 0 else -1
                d.head.append(d.ball("flap", c, e + V(-s * 0.1, 0.02, -0.16) * d.u, 1, (0.14 * d.u, 0.2 * d.u, 0.3 * d.u), cls="fabric"))
    elif kind == "bucket":
        d.head.append(d.dome("bucket", c, 0.96, 0.96, 0.95))
        d.head.append(d.S.cyl("brim", shade(c, 1, 0.9), d.hp(0, 0, 0.0), h["rx"] * 1.5, 0.3 * h["h"], h["rx"] * 0.95, rot=d.hrot(), scale=(1, h["ry"] / h["rx"], 1), cls="fabric", seg=28))
    else:
        # A leather flying cap: close to the skull, flaps over the ears.
        d.head.append(d.dome("flightcap", c, 1.0, 1.02, 1.02, cls="leather"))
        for e in d.A["ears"]:
            s = 1 if e.x > 0 else -1
            d.head.append(d.ball("flap", c, e + V(-s * 0.12, 0.03, -0.14) * d.u, 1, (0.13 * d.u, 0.2 * d.u, 0.3 * d.u), cls="leather"))
        d.head.append(d.S.torus("capseam", shade(c, 1, 0.75), d.hp(0, 0, 0.05), h["rx"] * 1.0, 0.07 * h["rx"], rot=d.hrot(), scale=(1, h["ry"] / h["rx"], 0.8), cls="leather", seg=28, ring=6))
    d.fringe()
    d.hat, d.hat_top = kind, 0.5


@piece("helmet")
def _helmet(d, q):
    """A racing helmet: the skull's own shape a size larger, open at the face
    from the brow down to the nape, a stripe over the top."""
    c = d.col(q["colour"])
    fc, fr, frot = d.A["face"]
    h = d.hatf
    k = {"cartoon": 1.1, "hand": 1.17, "real": 1.15}[d.style]
    up = d.up_axis()
    cen = fc + up * 0.03 * d.u
    brow = d.hp(0, -1.0, 0.12)
    n = (d.R @ V(0, 0.5, 0.87)).normalized()

    def shell(name, colour, grow, cls="paint"):
        o = d.S.sphere(name, colour, cen, 1, tuple(fr * (k + grow)), frot, cls=cls, seg=30, ring=18)
        return cut(o, brow, n)
    d.head.append(shell("helmet", c, 0.0))
    vc = d.col(q["mods"].get("visor") if isinstance(q["mods"].get("visor"), str) else None, "#ff8a1f")
    light = c.lower() in ("#f6f4f0", "#ffffff", "#fff1dd", "#f2f2f2")
    stripe = d.col(q["second"], (vc if "visor" in q["mods"] else "#e5302a") if light else "#ffffff")
    w = 0.2 * h["rx"]
    o = shell("helmetstripe", stripe, 0.014)
    cut(o, V(w, 0, 0), V(-1, 0, 0))
    d.head.append(cut(o, V(-w, 0, 0), V(1, 0, 0)))
    # A rim round the opening.
    rim = shell("helmetrim", shade(c, 1, 0.8) if not light else "#d8d4cc", 0.02)
    d.head.append(cut(rim, brow + n * 0.035 * d.u, -n))
    if "visor" in q["mods"]:
        # The visor, pushed up: a band of tinted glass across the brow.
        v = shell("helmetvisor", vc, 0.045, "paint")
        cut(v, brow + n * (0.035 * d.u), n)
        cut(v, brow + n * (0.115 * d.u), -n)
        d.head.append(cut(v, cen + d.R @ V(0, -0.6 * h["ry"], 0), d.R @ V(0, -1, 0)))
    if "wings" in q["mods"]:
        _hat_wings(d, d.col(q["mods"]["wings"] if isinstance(q["mods"]["wings"], str) else None, "#ffc83a"), 0.1, out=fr.x * k / h["rx"], size=1.15)
    d.hat, d.hat_top = "helmet", 0.75


@piece("bubble")
def _bubble(d, q):
    rad = max(d.hs) * 1.45 + 0.06
    d.head.append(d.S.sphere("bubble", "#cfeaff", d.H + V(0, -0.02, 0.04), rad, cls="bubble" if d.style == "hand" else "glass", seg=40, ring=24))
    d.head.append(d.S.torus("bubblering", "#eef1f8", d.H + V(0, 0.04, -rad * 0.62), rad * 0.8, 0.05 * d.k + 0.012, rot=(0.25, 0, 0), cls="metal"))
    d.hat = "bubble"


@piece("tophat", "chef", "cone", "widehat", "tricorn", "shako")
def _tall_hat(d, q):
    kind = q["piece"]
    h = d.hatf
    rx = h["rx"]
    up = d.up_axis()
    # These sit on top of the curls: their base is just under the crown.
    ctx = q["ctx"]
    base = d.hp(0.0, 0.05, 0.0)
    # A hat with a wide brim is worn like a cap, down on the skull (the curls
    # are tucked in: see parts.COVER); the others perch on top of the curls.
    low = kind in ("widehat", "tricorn") or (kind == "cone" and "waffle" not in ctx)
    if not low:
        base = base + up * max(0.0, (d.cr - base).dot(up) - 0.3 * h["h"])
    at = lambda a, b, t: base + d.R @ V(a * rx, b * rx, t * rx)
    rot = d.hrot()
    oval = (1, h["ry"] / h["rx"], 1)
    if kind == "tophat":
        c = d.col(q["colour"])
        band = d.col(q["second"], "#ffffff" if c in ("#25222b", "#2e2730") else "#25222b")
        hh = 0.95
        d.head.append(d.S.cyl("hatbrim", c, at(0.12, 0, 0.05), rx * 0.8, 0.07 * rx, rot=rot, cls="fabric", seg=26))
        d.head.append(d.S.cyl("hat", c, at(0.12, 0, 0.05 + hh / 2), rx * 0.5, hh * rx, rot=rot, cls="fabric", seg=26))
        d.head.append(d.S.cyl("hatband", band, at(0.12, 0, 0.2), rx * 0.515, 0.16 * rx, rot=rot, cls="fabric", seg=26))
        if "striped" in ctx and q["second"]:
            d.head.append(d.S.cyl("hatband", band, at(0.12, 0, 0.62), rx * 0.515, 0.16 * rx, rot=rot, cls="fabric", seg=26))
    elif kind == "chef":
        c = d.col(q["colour"], "#f6f4f0")
        d.head.append(d.S.cyl("chefband", c, at(0, 0, 0.3), rx * 0.66, 0.6 * rx, rot=rot, cls="fabric", seg=26))
        d.head.append(d.ball("chefpuff", c, at(0, 0, 0.85), 1, (rx * 0.9, rx * 0.9, rx * 0.5), rot, cls="fabric", fine=True))
    elif kind == "cone":
        waffle = "waffle" in ctx
        c = d.col(q["colour"], "#d9a05a" if waffle else None)
        hh, br = (1.7, 0.72) if waffle else (2.5, 1.12)
        d.head.append(d.S.cyl("cone", c, at(0, 0, hh / 2), rx * br, hh * rx, 0.02 * rx, rot=rot, scale=(1, 1, 1) if waffle else oval, cls="fabric", seg=26))
        if not waffle:
            d.head.append(d.S.cyl("conebrim", shade(c, 1, 0.85), at(0, 0, 0.04), rx * 1.8, 0.07 * rx, rot=rot, scale=oval, cls="fabric", seg=28))
            for i in range(5):
                a = i * 2.4 + 0.5
                t = 0.4 + 0.33 * i
                r = br * (1 - t / hh) * 1.02
                d.head.append(d.bit("hatstar", "#ffe07a", at(math.cos(a) * r, math.sin(a) * r * oval[1], t), 0.08 * rx, cls="glow"))
            if "gem" in ctx:
                d.head.append(d.bit("gem", "#30d0c8", at(0, -br * 0.93 * oval[1], 0.2), 0.12 * rx, cls="crystal"))
            d.fringe()
        else:
            for t in (0.3, 0.6, 0.9, 1.2):
                d.head.append(d.S.torus("waffle", shade(c, 1, 0.78), at(0, 0, t), rx * 0.72 * (1 - t / hh) * 1.01, 0.025 * rx, rot=rot, cls="fabric", seg=20, ring=5))
    elif kind == "widehat":
        # A ranger's hat: a crown over the skull, a wide flat brim at the brow.
        c = d.col(q["colour"], "#8a6a3a")
        d.head.append(d.dome("hatcrown", c, 1.0, 1.0, 1.14))
        d.head.append(d.S.cyl("hatbrim", c, d.hp(0, 0, 0.03), rx * 1.62, 0.06 * rx, rot=rot, scale=oval, cls="fabric", seg=30))
        d.head.append(d.S.torus("hatband", shade(c, 1, 0.6), d.hp(0, 0, 0.14), rx * 0.97, 0.075 * rx, rot=rot, scale=(1, oval[1], 0.9), cls="fabric", seg=26, ring=6))
        if "sprig" in ctx or "feather" in ctx:
            d.head.append(d.leaf("sprig", "#5fae3a", d.hp(0.9, 0.1, 0.2), d.hp(1.2, 0.35, 1.5), 0.34 * rx))
        d.fringe()
    elif kind == "tricorn":
        c = d.col(q["colour"], "#2e2730")
        d.head.append(d.dome("hatcrown", c, 1.0, 1.0, 1.1))
        # Three brims turned up into a triangle, one corner pointing forward:
        # a flap along each side.
        for a in (math.pi / 2, -math.pi / 6, math.pi * 7 / 6):
            flap_rot = (d.R @ Matrix.Rotation(a + math.pi / 2, 3, "Z")).to_euler()
            d.head.append(d.ball("hatflap", c, d.hp(math.cos(a) * 0.95, math.sin(a) * 0.95, 0.3), 1, (rx * 1.5, rx * 0.17, rx * 0.4), flap_rot, cls="fabric"))
        m = re.search(r"(\w+) plume", ctx)
        d.head.append(d.leaf("plume", d.col(COLOURS.get(m.group(1)) if m else None, "#e5302a"), d.hp(0.7, 0.3, 0.5), d.hp(1.15, 0.8, 2.0), 0.45 * rx, cls="fabric"))
        d.fringe()
    elif kind == "shako":
        c = d.col(q["colour"], "#25222b")
        d.head.append(d.S.cyl("shako", c, at(0, 0, 0.55), rx * 0.6, 1.1 * rx, rx * 0.66, rot=rot, cls="fabric", seg=26))
        d.head.append(d.S.cyl("shakoband", "#ffc83a", at(0, 0, 0.14), rx * 0.62, 0.14 * rx, rot=rot, cls="gold", seg=26))
        d.head.append(d.S.cyl("peak", "#25222b", at(0, -0.62, 0.06), rx * 0.48, 0.05 * rx, rot=d.hrot(-0.2), scale=(1, 0.7, 1), cls="plastic", seg=18))
        d.head.append(d.fleece("plume", "#f6f4f0", at(0, -0.3, 1.4), 0.28 * rx, (1, 1, 1.5)))
    d.hat, d.hat_top = kind, 0.4


@piece("crown")
def _crown(d, q):
    c = d.col(q["colour"], "#ffc83a")
    h = d.hatf
    rx = h["rx"]
    up = d.up_axis()
    base = d.hp(0, 0.03, 0.0)
    # Perched in the curls; on The Real Sheep, whose forelock is as wide as
    # the head, a circlet round it.
    wide = d.style == "real"
    k = 1.15 if wide else 0.56
    if wide:
        base = d.hp(0, 0.0, 0.3)
    else:
        base = base + up * max(0.0, (d.cr - base).dot(up) - 0.42 * h["h"])
    at = lambda a, b, t: base + d.R @ V(a * rx, b * rx, t * rx)
    cls = "gold" if c in ("#ffc83a",) else "metal"
    d.head.append(d.S.cyl("crown", c, at(0, 0, 0.16), rx * k, 0.32 * rx, rot=d.hrot(), scale=(1, h["ry"] / rx if wide else 1, 1), cls=cls, seg=24))
    star = "star" in q["ctx"]
    for i in range(6):
        a = i / 6 * math.tau + math.pi / 2
        p = at(math.cos(a) * k, math.sin(a) * k * (h["ry"] / rx if wide else 1), 0.44)
        d.head.append(d.S.cyl("crownpt", c, p, 0.1 * rx, 0.3 * rx, 0.008, rot=d.hrot(), cls="gold", seg=8))
        if star:
            d.head.append(d.bit("crownstar", "#fff1a8", p + up * 0.17 * rx, 0.055 * rx, cls="glow"))
    gem = re.search(r"(\w+) gem", q["ctx"])
    d.head.append(d.bit("gem", COLOURS.get(gem.group(1), "#30d0c8") if gem else "#e5302a", at(0, -(k + 0.01) * (h["ry"] / rx if wide else 1), 0.18), 0.12 * rx, cls="crystal"))
    d.hat = "crown"


@piece("hood")
def _hood(d, q):
    c = d.col(q["colour"])
    o = d.S.sphere("hood", c, d.H + V(0, 0.12 * d.hs.y, 0.02 * d.hs.z), 1, (d.hs.x * 1.22, d.hs.y * 1.2, d.hs.z * 1.2), cls="fabric", seg=30, ring=18)
    # Open at the front: the face looks out of it.
    d.head.append(cut(o, d.H + V(0, -d.hs.y * 0.62, 0), V(0, 1, 0.12)))
    d.hat, d.hat_top = "hood", 0.6


@piece("toadstool")
def _toadstool(d, q):
    """A toadstool cap worn as a hat: down to the brow, the curls showing
    under its rim all the way round."""
    c = d.col(q["colour"], "#e5302a")
    h = d.hatf
    rx = h["rx"]
    up = d.up_axis()
    base = d.hp(0, 0.08, 0.22)
    R, Hh = rx * 1.72, rx * 1.2
    cap = d.S.sphere("toadstool", c, base, 1, (R, R, Hh), d.hrot(), cls="paint", seg=32, ring=18)
    d.head.append(cut(cap, base + up * 0.02 * rx, up))
    d.head.append(d.S.cyl("gills", "#fff1dd", base + up * 0.012 * rx, R * 0.97, 0.03 * rx, rot=d.hrot(), cls="fabric", seg=30))
    sc = d.col(q["mods"].get("spots") if isinstance(q["mods"].get("spots"), str) else None, "#f6f4f0")
    for a, b, r in ((-1.57, 0.42, 0.2), (-0.5, 0.66, 0.17), (-2.6, 0.62, 0.18), (0.9, 0.62, 0.17), (2.2, 0.55, 0.19), (3.6, 0.3, 0.15), (1.6, 0.2, 0.13), (-1.2, 0.12, 0.12)):
        dv = V(math.cos(a) * math.sin(b * 1.5), math.sin(a) * math.sin(b * 1.5), math.cos(b * 1.5))
        p = base + d.R @ V(dv.x * R, dv.y * R, dv.z * Hh)
        n = (d.R @ V(dv.x / R, dv.y / R, dv.z / Hh)).normalized()
        d.head.append(d.ball("toadspot", sc, p, 1, (r * rx, r * rx, 0.045 * rx), n.to_track_quat("Z", "Y").to_euler(), cls="paint"))
    # The curls under it: a ring round the head, thinner over the brow.
    col = d.C.get("tuft") or d.wool
    n = 10
    for i in range(n):
        a = i / n * math.tau
        front = math.cos(a - math.pi) > 0.5         # the three over the brow
        p = d.hp(math.sin(a) * 0.98, math.cos(a) * 0.98, 0.1 if front else -0.05)
        d.head.append(d.fleece("fringe", col, p, (0.22 if front else 0.3) * rx))
    d.hat, d.hat_top = "toadstool", 0.3


@piece("lilypad")
def _lilypad(d, q):
    c = d.col(q["colour"], "#7fc97a")
    h = d.hatf
    rx = h["rx"]
    up = d.up_axis()
    base = d.hp(0, 0.0, 0.0)
    base = base + up * max(0.0, (d.cr - base).dot(up) - 0.3 * h["h"])
    R = rx * 1.62
    T = Matrix.Rotation(d.hatf["tilt"] - 0.12, 3, "X") @ Matrix.Rotation(0.16, 3, "Y")

    def pad(u, v):
        a = (0.045 + 0.91 * u) * math.tau + math.pi / 2 + 0.5     # the notch points back and to one side
        r = R * v
        return base + T @ V(math.cos(a) * r, math.sin(a) * r, 0.1 * rx * (v ** 2) * (1 + 0.5 * math.cos(a * 5)) - 0.02 * rx)
    d.head.append(d.S.sheet("lilypad", c, pad, 26, 4, 0.05 * rx, cls="plastic"))
    # A few veins and a small bud.
    for i in range(5):
        a = (0.12 + 0.19 * i) * math.tau + math.pi / 2 + 0.5
        d.head.append(d.S.tube("vein", shade(c, 1, 0.75), [base + T @ V(math.cos(a) * R * t, math.sin(a) * R * t, 0.1 * rx * t * t + 0.012 * rx) for t in (0.1, 0.5, 0.92)], 0.018 * rx, cls="plastic", sides=5, res=2))
    d.head.append(d.bit("lilybud", "#ffb0d0", base + T @ V(0.5 * R, 0.15 * R, 0.14 * rx), 0.16 * rx, (1, 1, 1.3), cls="fabric"))
    d.hat, d.hat_top = "lilypad", 0.3


@piece("eggshell")
def _eggshell(d, q):
    c = d.col(q["colour"], "#fbf6ea")
    h = d.hatf
    rx = h["rx"]
    up = d.up_axis()
    base = d.hp(0, 0.02, 0.0)
    base = base + up * max(0.0, (d.cr - base).dot(up) - 0.5 * h["h"])
    R = rx * 0.78

    def shell(u, v):
        a = u * math.tau
        tri = abs(((u * 7) % 1.0) - 0.5) * 2                # the broken edge: seven teeth
        ph = v * (1.25 + 0.42 * tri)
        return base + d.R @ V(math.sin(ph) * math.cos(a) * R, math.sin(ph) * math.sin(a) * R, (math.cos(ph) * 1.1 + 0.42) * R)
    d.head.append(d.S.sheet("eggshell", c, shell, 28, 5, 0.06 * rx, cls="paint"))
    for a, b in ((0.5, 0.5), (2.0, 0.8), (3.4, 0.4), (4.6, 0.9), (5.6, 0.6)):
        p = base + d.R @ V(math.sin(b) * math.cos(a) * R * 1.03, math.sin(b) * math.sin(a) * R * 1.03, (math.cos(b) * 1.1 + 0.42) * R * 1.02)
        d.head.append(d.bit("speckle", "#c9b79c", p, 0.045 * rx, cls="paint"))
    d.hat, d.hat_top = "eggshell", 0.3


@piece("thundercloud")
def _thundercloud(d, q):
    c = d.col(q["colour"], "#4a4658")
    c = "#4a4658" if c in ("#2e2730", "#25222b") else c
    rx = d.hatf["rx"]
    up = d.up_axis()
    base = d.cr + up * 0.5 * rx + V(0, 0.04, 0)
    for x, y, z, r in ((0, 0, 0.1, 0.62), (-0.7, 0.05, 0.0, 0.48), (0.72, 0.0, 0.02, 0.5), (-0.32, -0.3, 0.3, 0.44), (0.36, 0.25, 0.32, 0.46), (0.0, 0.42, -0.02, 0.4), (-1.15, 0.0, -0.08, 0.3), (1.2, 0.05, -0.06, 0.3)):
        d.head.append(d.fleece("cloud", c, base + V(x, y, z) * rx, r * rx, (1, 1, 0.82)))
    # A small bolt under one side.
    b0 = base + V(0.62, -0.25, -0.36) * rx
    bolt = [b0, b0 + V(-0.14, 0, -0.26) * rx, b0 + V(0.04, 0, -0.3) * rx, b0 + V(-0.12, 0, -0.62) * rx]
    d.head.append(d.S.tube("bolt", "#ffe04d", bolt, lambda t: (0.07 - 0.05 * t) * rx, cls="glow", sides=5, res=1))
    d.hat = "thundercloud"


@piece("headband")
def _headband(d, q):
    c = d.col(q["colour"])
    h = d.hatf
    d.head.append(d.S.torus("headband", c, d.hp(0, 0, 0.0), h["rx"] * 1.0, 0.13 * h["rx"], rot=d.hrot(), scale=(1, h["ry"] / h["rx"], 0.9), cls="fabric", seg=28, ring=8))
    if q["second"]:
        d.head.append(d.S.torus("headbandstripe", d.col(q["second"]), d.hp(0, 0, 0.0), h["rx"] * 1.035, 0.07 * h["rx"], rot=d.hrot(), scale=(1, h["ry"] / h["rx"], 0.7), cls="fabric", seg=28, ring=6))
    d.hat_top = 0.25


@piece("headphones")
def _headphones(d, q):
    c = d.col(q["colour"])
    l, r = d.A["ears"]
    top = d.cr + V(0, 0.02, 0.03 * d.u)
    out = 0.08 * d.u
    pl, pr = V(l.x - out, l.y, l.z - 0.02 * d.u), V(r.x + out, r.y, r.z - 0.02 * d.u)
    mid = lambda p: V(p.x * 0.86, p.y, top.z - (top.z - p.z) * 0.28)
    d.head.append(d.S.tube("phoneband", c, [pl, mid(pl), top, mid(pr), pr], 0.035 * d.u + 0.008, cls="plastic", sides=8, res=5))
    for p, s in ((pl, -1), (pr, 1)):
        d.head.append(d.S.cyl("cup", shade(c, 1, 0.8), p, 0.15 * d.u + 0.02, 0.11 * d.u + 0.02, rot=(0, math.pi / 2, 0), cls="plastic", seg=20))
        if "fins" in q["mods"]:
            fc = d.col(q["mods"]["fins"] if isinstance(q["mods"]["fins"], str) else None)
            d.head.append(d.leaf("phonefin", fc, p + V(s * 0.03, 0.02, 0.05) * d.u, p + V(s * 0.1, 0.22, 0.34) * d.u, 0.16 * d.u, flat=V(s, 0, 0)))


@piece("halo")
def _halo(d, q):
    if "waist" in q["ctx"]:
        # A hoop of light round the middle.
        if d.up:
            d.body.append(d.S.torus("halo", "#ffe07a", V(0, 0.02, 1.02), 0.43, 0.022, rot=(0.12, 0.1, 0), cls="glow", seg=40, ring=8))
        else:
            d.body.append(d.S.torus("halo", "#ffe07a", d.B + V(0, d.bs.y * 0.05, 0), d.bs.x * 1.28, 0.035 * d.f, rot=(math.pi / 2 - 0.18, 0, 0), scale=(1, 1, 1), cls="glow", seg=40, ring=8))
        return
    d.head.append(d.S.torus("halo", "#ffe07a", d.cr + V(0, 0.06, 0.1 * d.k + 0.05), 0.2 * d.k + 0.06, 0.028 * d.k + 0.008, rot=(-0.25, 0, 0), cls="glow"))


@piece("antennae")
def _antennae(d, q):
    feather = "feather" in q["clause"]
    star = "star" in q["clause"]
    c = d.col(q["colour"], "#ffe07a" if star else ("#f2f0e0" if feather else None))
    u = d.u
    n = 1 if re.search(r"\ban antenna\b", q["ctx"]) else 2
    for s in ((-1, 1) if n == 2 else (1,)):
        a0 = d.cr + V(s * 0.14 * u if n == 2 else 0.0, 0.0, -0.08 * u)
        path = [a0, a0 + V(s * 0.1, -0.06, 0.28) * u, a0 + V(s * 0.24, -0.16, 0.5) * u]
        d.head.append(d.S.tube("antenna", "#2a2416", path, 0.022 * u + 0.003, cls="ink" if d.style == "hand" else "plastic", sides=6, res=4))
        tip = path[-1]
        if feather:
            # A moth's feathery antenna: barbs along the stalk.
            for i in range(5):
                t = 0.25 + 0.17 * i
                p = a0 + (tip - a0) * t + V(0, 0, 0.03 * u * math.sin(t * 3))
                for sd in (-1, 1):
                    d.head.append(d.blade("barb", c, p, p + V(sd * 0.13 * (1.1 - t), -0.02, 0.07) * u, 0.05 * u, cls="fabric"))
        elif star:
            d.head += d.star("antstar", c, tip + V(0, 0, 0.03 * u), 0.1 * u)
        else:
            d.head.append(d.bit("antball", c, tip + V(0, 0, 0.02 * u), 0.085 * u, cls="glow"))


@piece("antlers")
def _antlers(d, q):
    u = d.u
    c = d.col(q["colour"], "#8a5a34")
    leaves = ["#d8742a", "#e5a02a"]
    for i, hb in enumerate(d.A["hornb"]):
        s = 1 if hb.x > 0 else -1
        m = [hb + V(0, 0, -0.05) * u, hb + V(s * 0.14, 0.02, 0.3) * u, hb + V(s * 0.3, 0.06, 0.58) * u]
        d.head.append(d.S.tube("antler", c, m, lambda t: (0.05 - 0.025 * t) * u, cls="wood", sides=7, res=4))
        for t0, (dx, dz) in ((0.45, (-0.16, 0.2)), (0.75, (0.2, 0.14))):
            p = m[0] + (m[2] - m[0]) * t0
            d.head.append(d.S.tube("antlerb", c, [p, p + V(s * dx, 0.02, dz) * u], lambda t: (0.03 - 0.015 * t) * u, cls="wood", sides=6, res=2))
        d.head.append(d.leaf("antlerleaf", leaves[i % 2], m[2], m[2] + V(s * 0.12, -0.04, 0.2) * u, 0.13 * u))


@piece("crest")
def _crest(d, q):
    c = d.col(q["colour"], "#3f9a3a")
    u = d.u
    for i, (b, L) in enumerate(((-0.45, 0.85), (-0.05, 1.1), (0.35, 0.9))):
        base = d.hp(0, b, 0.75)
        d.head.append(d.leaf("crest", c if i != 1 else shade(c, 1, 1.15), base, base + d.R @ V(0, 0.1 * u, 0.36 * L * u), 0.2 * u, flat=V(1, 0, 0)))


@piece("sprouts")
def _sprouts(d, q):
    c = d.col(q["colour"], "#5fae3a")
    u = d.u
    for dx, dy, L, lean in ((-0.07, 0.0, 0.42, -0.5), (0.02, 0.02, 0.56, 0.1), (0.09, -0.01, 0.4, 0.6)):
        b = d.cr + V(dx, dy, -0.08) * u
        pts = [b, b + V(lean * 0.08, 0, L * 0.5) * u, b + V(lean * 0.26, -0.02, L) * u]
        d.head.append(d.S.tube("sprout", c, pts, lambda t: (0.045 * math.sin(math.pi * (0.15 + 0.8 * t)) + 0.012) * u, cls="plastic", sides=6, res=4))
        d.head.append(d.leaf("sproutleaf", shade(c, 1, 1.12), pts[1], pts[1] + V(-lean * 0.2 - 0.06, -0.03, 0.14) * u, 0.1 * u))


# ---------------------------------------------------------------------------
# On the face
# ---------------------------------------------------------------------------
def _lenses(d, frame, lens, where, shape="round", lens_cls="glass", single=False, strap=None, big=1.0):
    """Glasses or goggles. where: 'eyes', or 'up' for pushed up on the brow
    (or on the hat, when one is on). Each lens faces the way the face does
    where it sits: straight ahead on most heads, up and forward on the
    sketch's leaning bean."""
    S = d.S
    eyes = d.A.get("glasses", d.A["eyes"])
    er = d.A.get("ger", d.er)
    if where == "eyes":
        if d.style == "hand":
            cs = []
            for e in eyes:
                hit, n = hit_any(d.faces, V(e.x, e.y - 1, e.z), (0, 1, 0), 3)
                n = n if hit else V(0, -1, 0)
                cs.append(((hit if hit else e) + n * 0.03, n))
            er = er * 1.3          # the drawn eye is larger than its anchor
        else:
            y = d.A.get("gy", d.A["fy"] - 0.03 * d.k)
            cs = [(V(e.x, y, e.z), V(0, -1, 0)) for e in eyes]
    else:
        # On the brow, lying back along the forehead or the hat.
        t = d.hat_top if d.hat_top is not None else 0.25
        a = 0.6 - d.hatf["tilt"]
        n = V(0, -math.cos(a), math.sin(a))
        cs = []
        for e in eyes:
            p = d.hp(e.x / d.hatf["rx"] * 0.8, -1.0, t)
            hit, _ = hit_any([o for o in d.head if o is not None], p - n * -1.5, -n, 4)
            cs.append(((hit + n * 0.02 * d.u) if hit else p, n))
    w = er * (1.2 if shape == "round" else 1.4) * big
    hgt = er * (1.0 if shape == "round" else 0.75) * big
    if where != "eyes":
        w, hgt = w * 0.85, hgt * 0.85

    # Hand of YHWH draws a clear lens over the eyes as its rim alone: its
    # glass is paint, and the eyes would be lost under it.
    clear = d.style == "hand" and where == "eyes" and lens_cls == "glass"

    def frame_of(n):
        """Rotation whose local y is the lens's facing and local z its up."""
        z = V(0, 0, 1) - n * n.z
        z = z.normalized() if z.length > 1e-4 else V(0, 1, 0)
        x = n.cross(z) * -1
        return Matrix((x, -n, z)).transposed()
    sides = None
    if single and clear:
        # The sketch's safety goggles: one loop of the lens's colour drawn
        # round both eyes and lying on the face, the way a child draws them.
        c = (cs[0][0] + cs[1][0]) / 2
        n = (cs[0][1] + cs[1][1]).normalized()
        M = frame_of(n)
        X, Z = M.col[0], M.col[2]
        a, b = abs(cs[1][0].x - cs[0][0].x) / 2 + er * 1.1, er * 1.16
        face = [d.A["headobj"]]
        pts, back = [], 0.0
        for i in range(24):
            t = math.tau * i / 24
            cx, sz = math.cos(t), math.sin(t)
            # A rounded box more than an oval.
            p = c + X * (a * math.copysign(abs(cx) ** 0.62, cx)) + Z * (b * math.copysign(abs(sz) ** 0.62, sz))
            hit = None
            for shrink in (1.0, 0.94, 0.88, 0.8, 0.7):
                q = c + (p - c) * shrink
                hit, _ = hit_any(face, q + n * 0.4, -n, 1.0)
                if hit is not None:
                    # Where the face has turned away, the loop goes round it
                    # at the depth of the last of the face.
                    back = (hit - q).dot(n) - (1 - shrink) * 0.25
                    break
            pts.append(p + n * (back + 0.016))
        rim = tube(S._name("rim"), S.material(lens, "plastic"), pts, 0.017, res=2, sides=8, closed=True)
        d.head.append(S.finish(rim, "plastic", 0.5))
        sides = {1: pts[0], -1: pts[12]}
    elif single:
        # One wide lens across both eyes: safety goggles.
        c = (cs[0][0] + cs[1][0]) / 2
        n = (cs[0][1] + cs[1][1]).normalized()
        M = frame_of(n)
        half = abs(cs[1][0].x - cs[0][0].x) / 2 + w * 0.95
        d.head.append(S.sphere("lens", lens, c, 1, (half, 0.03 * d.u + 0.004, hgt * 1.05), M.to_euler(), cls=lens_cls, seg=24, ring=12))
        d.head.append(S.torus("rim", frame, c, 1, 0.09, rot=(M @ Matrix.Rotation(math.pi / 2, 3, "X")).to_euler(), scale=(half, hgt * 1.05, half), cls="plastic", seg=30, ring=6))
    else:
        for c, n in cs:
            M = frame_of(n)
            if shape == "star":
                d.head += d.star("starlens", lens, c, w * 1.25, cls="plastic", axis=n)
                continue
            if not clear:
                d.head.append(S.sphere("lens", lens, c, 1, (w, 0.02 * d.u + 0.004, hgt), M.to_euler(), cls=lens_cls, seg=20, ring=10))
            d.head.append(S.torus("rim", frame, c, 1, (0.13 if big <= 1 else 0.17) * (1.5 if clear else 1), rot=(M @ Matrix.Rotation(math.pi / 2, 3, "X")).to_euler(), scale=(w, hgt, w), cls="metal", seg=22, ring=6))
        (l, ln), (r, rn) = cs
        mid = (l + r) / 2 + (ln + rn).normalized() * 0.012 * d.u
        d.head.append(S.tube("bridge", frame, [l + V(w * 0.9, 0, hgt * 0.15), mid + V(0, 0, hgt * 0.3), r + V(-w * 0.9, 0, hgt * 0.15)], 0.03 * d.u + 0.003, cls="metal", sides=6, res=3))
    cs = [c for c, n in cs]
    # Arms to the ears, or a strap round the head.
    if strap:
        if where == "eyes":
            for c in cs:
                s = 1 if c.x > 0 else -1
                ear = d.A["ears"][1 if s > 0 else 0]
                a0 = sides[s] if sides else V(c.x + s * w, c.y, c.z)
                d.head.append(S.tube("strap", strap, [a0, V(ear.x * 0.98, (a0.y + ear.y) / 2, a0.z + 0.02 * d.u), V(ear.x * 0.7, ear.y + d.hs.y * 0.5, a0.z + 0.03 * d.u)], 0.03 * d.u + 0.003, cls="fabric", sides=6, res=3))
        else:
            h = d.hatf
            tt = (cs[0] - h["c"]).dot(d.up_axis()) / h["h"]
            k = math.sqrt(max(0.05, 1 - min(0.9, max(0.0, tt)) ** 2)) if d.hat in ("cap", "beanie", "flightcap", "bucket") else 1.0
            d.head.append(S.torus("strap", strap, d.hp(0, 0, min(tt, 0.6)), h["rx"] * (1.0 * k + 0.03), 0.055 * h["rx"], rot=d.hrot(), scale=(1, h["ry"] / h["rx"], 0.8), cls="fabric", seg=26, ring=6))
    else:
        for c in cs:
            s = 1 if c.x > 0 else -1
            ear = d.A["ears"][1 if s > 0 else 0]
            d.head.append(S.tube("arm", frame, [V(c.x + s * w, c.y, c.z + 0.01 * d.u), V(c.x + s * w * 1.25, c.y + 0.15 * d.k / 0.7, c.z + 0.02 * d.u), V(ear.x * 0.85, ear.y, c.z + 0.02 * d.u)], 0.022 * d.u + 0.003, cls="metal", sides=5, res=3))


@piece("goggles")
def _goggles(d, q):
    ctx = q["ctx"]
    up = "pushed up" in ctx or (d.hat in ("flightcap", "cap", "helmet", "beanie") and "over" not in ctx)
    mirror = "mirror" in ctx
    safety = "safety" in ctx or "see-through" in ctx
    c = d.col(q["colour"], "#c8963a")
    if safety:
        _lenses(d, shade(c, 1, 0.8), c, "eyes", single=True, strap=shade(c, 1, 0.7))
    elif mirror:
        _lenses(d, "#c9ced8", "#9fd8ff", "up" if up else "eyes", lens_cls="chrome", strap="#3a3340", big=1.15)
    elif "flight" in ctx and not q["colour"]:
        _lenses(d, "#d8dde6", "#7fe0e8", "up" if up else "eyes", strap="#3a3340", big=1.15)
    else:
        brass = c in ("#ffc83a", "#ffb64a", "#c8963a")
        _lenses(d, c if brass else "#5a4a3a", "#bfe6ff" if brass else c, "up" if up else "eyes", strap="#5a3a22", big=1.15)


@piece("shades")
def _shades(d, q):
    ctx = q["ctx"]
    heart, star, specs = "heart" in ctx, "star" in ctx, ("spectacles" in ctx or "round" in ctx)
    c = q["colour"]
    if specs:
        _lenses(d, d.col(c, "#c0803a"), "#e8f4ff", "eyes")
    elif heart:
        _lenses(d, d.col(c, "#ff5c9a"), "#ff5c9a", "eyes", lens_cls="plastic")
    elif star:
        _lenses(d, d.col(c, "#ffc83a"), d.col(c, "#ffc83a"), "eyes", shape="star")
    else:
        frame = d.col(c, "#1d1d28")
        _lenses(d, frame if frame != "#25222b" else "#1d1d28", "#14121c", "eyes", shape="rect", lens_cls="plastic")


@piece("monocle")
def _monocle(d, q):
    e = d.A.get("glasses", d.A["eyes"])[1]
    er = d.A.get("ger", d.er)
    y = d.A.get("gy", d.A["fy"] - 0.03 * d.k)
    d.head.append(d.S.torus("monocle", "#ffc83a", V(e.x, y, e.z), er * 1.15, 0.03 * d.u + 0.003, rot=(math.pi / 2, 0, 0), cls="gold", seg=22, ring=6))
    d.head.append(d.S.sphere("monolens", "#e8f4ff", V(e.x, y, e.z), 1, (er * 1.1, 0.01, er * 1.1), cls="glass", seg=16, ring=8))
    d.head.append(d.S.tube("monochain", "#ffc83a", [V(e.x + er, y, e.z - er), V(e.x + er * 1.6, y + 0.05, e.z - er * 3.5), d.nk + V(0.2, -0.1, -0.1) * d.k], 0.012 * d.u + 0.002, cls="gold", sides=5, res=4))


@piece("eyepatch")
def _eyepatch(d, q):
    e = d.A["eyes"][0]
    c = "#1d1a22"
    y = d.front(e.x, e.z) - 0.02 * d.u - (0.045 if d.style == "cartoon" else 0.0)
    d.head.append(d.ball("eyepatch", c, V(e.x, y, e.z), 1, (d.er * 1.25, 0.03 * d.u + 0.006, d.er * 1.2), cls="leather"))
    h = d.hatf
    d.head.append(d.S.torus("patchstrap", c, d.hp(0, 0.0, -0.1), h["rx"] * 1.02, 0.045 * h["rx"], rot=(d.hatf["tilt"], 0.42, 0), scale=(1, h["ry"] / h["rx"], 1), cls="leather", seg=26, ring=5))


@piece("facepatch")
def _facepatch(d, q):
    # A patch of another colour round one eye.
    e = d.A["eyes"][1]
    c, r, rot = d.A["face"]
    ax = (V(e.x * 1.25, e.y, e.z) - c)
    ang = math.atan2(d.er * {"cartoon": 1.45, "hand": 2.1, "real": 1.9}[d.style], max(0.05, (e - c).length))
    d.head.append(d.face_patch("facepatch", d.col(q["colour"], "#fff1dd"), ax, ang))


@piece("blaze")
def _blaze(d, q):
    # A stripe of white down the middle of the face.
    l, r = d.A["eyes"]
    c, rad, rot = d.A["face"]
    ax = ((l + r) / 2 + V(0, 0, 0.1 * d.u) - c)
    d.head.append(d.face_patch("blaze", d.col(q["colour"], "#f6f4f0"), ax, math.radians(11 if d.style == "cartoon" else 14), math.radians(62)))


@piece("eyemask")
def _eyemask(d, q):
    # A band of colour across the eyes, on the face itself.
    col = d.col(q["colour"], "#2e2730")
    if col.lower() == d.face.lower():
        return
    l, r = d.A["eyes"]
    c, rad, rot = d.A["face"]
    mid = (l + r) / 2
    ax = (mid - c)
    av = math.atan2(d.er * {"cartoon": 1.32, "hand": 1.7, "real": 1.9}[d.style], max(0.05, (l - c).length))
    d.head.append(d.face_patch("eyemask", col, ax, math.radians(82), av))


@piece("ninjamask")
def _ninjamask(d, q):
    top = d.part("top")
    c = d.col(q["colour"] or (top and top["colour"]), "#1d2a6b")
    n, m = d.A["nose"], d.A["mouth"]
    mid = (n + m) / 2
    k = {"cartoon": (0.0, 0.14, -0.01, 0.275, 0.2, 0.21), "hand": (0.0, 0.085, 0.045, 0.2, 0.15, 0.15), "real": (0.0, 0.075, 0.0, 0.11, 0.115, 0.09)}[d.style]
    d.head.append(d.ball("ninjamask", c, mid + V(k[0], k[1], k[2]), 1, (k[3], k[4], k[5]), (-0.45, 0, 0) if d.style == "hand" else (0, 0, 0), cls="fabric", fine=True))
    # The band it hangs from, round the back of the head.
    h = d.hatf
    for e in d.A["ears"]:
        s = 1 if e.x > 0 else -1
        a, b = mid + V(s * k[3] * 0.9, k[1], k[2]), V(e.x * 0.6, e.y + d.hs.y * 0.6, e.z)
        pts = [a] + [d.on_head(a + (b - a) * t, 0.012 * d.u + 0.004) for t in (0.3, 0.6, 0.85)] + [d.on_head(b, 0.012 * d.u + 0.004)]
        d.head.append(d.S.tube("maskband", c, pts, 0.03 * d.u + 0.004, cls="fabric", sides=6, res=3))


@piece("weldmask")
def _weldmask(d, q):
    c = d.col(q["colour"], "#2f6bff")
    h = d.hatf
    rx = h["rx"]
    # Pushed up: a curved plate lying back on the brow, its dark window on top.
    cen = d.hp(0, -0.72, 0.62)
    rot = d.hrot(-0.95)
    Rm = Euler(rot).to_matrix()
    d.head.append(d.S.box("weldmask", c, cen, (rx * 1.25, rx * 0.12, rx * 0.95), rot, cls="paint", bevel=rx * 0.05))
    d.head.append(d.S.box("weldglass", "#1a2030", cen + Rm @ V(0, -rx * 0.07, rx * 0.1), (rx * 0.75, rx * 0.04, rx * 0.3), rot, cls="glass", bevel=rx * 0.012))
    d.head.append(d.S.torus("weldband", shade(c, 1, 0.6), d.hp(0, 0, 0.05), rx * 1.01, 0.07 * rx, rot=d.hrot(), scale=(1, h["ry"] / rx, 0.8), cls="plastic", seg=26, ring=6))
    d.hat_top = 0.3


@piece("fangs")
def _fangs(d, q):
    m = d.A["mouth"]
    u = d.u
    for s in (-1, 1):
        x = s * 0.07 * u
        y = d.front(x, m.z + 0.01 * u) - 0.012 * u
        d.head.append(d.S.cyl("fang", "#fffdf2", V(x, y, m.z - 0.035 * u), 0.03 * u, 0.1 * u, 0.002, rot=(math.pi, 0, 0), cls="plastic", seg=8))


@piece("beard")
def _beard(d, q):
    c = d.col(q["colour"], "#f6f4f0")
    u = d.u
    m = d.A["mouth"]
    hit, _ = hit_any(d.faces, m + V(0, 0.16 * u, -1.0), (0, 0, 1), 3)
    chin = hit if hit else m + V(0, 0.14 * u, -0.2 * u)
    long_ = "long" in q["ctx"] or "braided" in q["ctx"]
    # A full beard: under the chin and up along the jaw.
    for x, y, z, r in ((0, 0.0, -0.1, 0.2), (-0.2, 0.06, 0.0, 0.16), (0.2, 0.06, 0.0, 0.16), (-0.33, 0.14, 0.14, 0.13), (0.33, 0.14, 0.14, 0.13), (0, -0.02, -0.3, 0.15)):
        d.head.append(d.fleece("beard", c, chin + V(x, y - 0.06, z) * u, r * u))
    if long_:
        # The chibi's head is most of its height: a plait as long as the
        # others' would reach the ground.
        kz = 0.74 if d.style == "cartoon" else 1.0
        for i, r in enumerate((0.13, 0.11, 0.085)):
            d.head.append(d.fleece("beard", c, chin + V(0, -0.1 - 0.02 * i, (-0.44 - 0.125 * i) * kz) * u, r * u))


@piece("moustache")
def _moustache(d, q):
    c = d.col(q["colour"], "#5a3a22")
    u = d.u
    n, m = d.A["nose"], d.A["mouth"]
    z = m.z + (n.z - m.z) * 0.45
    handle = "handlebar" in q["ctx"]
    for s in (-1, 1):
        pts = []
        for dx, dz in ((0.01, 0.0), (0.1, -0.035), (0.21, -0.03), (0.3, 0.03), (0.33, 0.11)) if handle else ((0.01, 0.0), (0.1, -0.02), (0.2, -0.05), (0.27, -0.1)):
            x, zz = s * dx * u, z + dz * u
            pts.append(V(x, d.front(x, zz) - 0.03 * u, zz))
        d.head.append(d.S.tube("moustache", c, pts, lambda t: (0.045 * (1 - t) ** 0.7 + 0.008) * u, cls="wool", sides=7, res=4))


@piece("freckles")
def _freckles(d, q):
    gold = q["colour"] in ("#ffc83a", "#ffd23f")
    c = d.col(q["colour"], shade(d.face, 1.1, 0.72))
    for e in d.A["eyes"]:
        s = 1 if e.x > 0 else -1
        for j in range(3):
            x = e.x + s * d.er * (0.25 + 0.45 * j)
            z = e.z - d.er * (1.25 + 0.2 * (j % 2))
            y = d.front(x, z)
            d.head.append(d.bit("freckle", c, V(x, y, z), d.er * (0.14 if gold else 0.1), cls="glow" if gold else "skin"))


@piece("earrings")
def _earrings(d, q):
    e = d.A["ears"][1]
    u = d.u
    c = d.col(q["colour"], "#ffc83a")
    for i in range(3):
        p = e + V(0.02 - 0.07 * i, -0.02, -0.07 - 0.015 * i) * u
        d.head.append(d.S.torus("hoop", c, p, 0.045 * u, 0.012 * u, rot=(0, math.pi / 2, 0.3), cls="gold", seg=12, ring=5))


# ---------------------------------------------------------------------------
# Round the neck
# ---------------------------------------------------------------------------
def _near(a, b, tol=0.3):
    """Whether two colours are close enough to merge when one lies on the other."""
    if not (isinstance(a, str) and isinstance(b, str) and a.startswith("#") and b.startswith("#")):
        return False
    va, vb = ([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for h in (a, b))
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(va, vb))) < tol


def _neck_ring(d):
    """Radius of a ring round the neck, and its centre."""
    if d.up:
        return 0.135, V(0, 0.0, 1.66)
    return 0.3 * d.k + 0.08, d.nk + V(0, 0, -0.06)


@piece("scarf")
def _scarf(d, q):
    c = d.col(q["colour"])
    R, cen = _neck_ring(d)
    if d.up:
        d.body.append(d.S.torus("scarf", c, cen, R, 0.045, rot=(0.12, 0, 0), cls="fabric", seg=24, ring=8))
        d.body.append(d.S.box("scarftail", c, cen + V(0.07, -0.13, -0.17), (0.075, 0.03, 0.3), rot=(0.12, 0, 0.1), cls="fabric"))
    else:
        d.body.append(d.S.torus("scarf", c, cen, R, 0.07 * d.k + 0.02, rot=(0.25, 0, 0), cls="fabric", seg=26, ring=8))
        d.body.append(d.S.box("scarftail", c, d.nk + V(0.14, -0.3 * d.k - 0.1, -0.3), (0.14 * d.k + 0.03, 0.04, 0.42 * d.k), rot=(0.15, 0, 0.12), cls="fabric"))


@piece("bowtie")
def _bowtie(d, q):
    c = d.col(q["colour"])
    top = d.part("top")
    if not q["colour"] and top:
        # No colour named: one that stands out from the cloth it sits on.
        tc = d.col(top["colour"])
        if _near(c, tc):
            c = "#25222b" if not _near(tc, "#25222b", 0.4) else "#f6f4f0"
    p, n = d.chest_point(-0.1 if not d.up else -0.12)
    at = p + n * 0.03 * d.f
    sz = 0.1 * d.f if not d.up else 0.05
    for s in (-1, 1):
        d.body.append(d.ball("bowtie", c, at + V(s * sz * 0.85, 0, 0), 1, (sz, sz * 0.4, sz * 0.62), (0, s * 0.3, 0), cls="fabric"))
    d.body.append(d.bit("bowknot", shade(c, 1, 0.8), at + V(0, -sz * 0.15, 0), sz * 0.36, cls="fabric"))


@piece("chain")
def _chain(d, q):
    from sheep import chain
    pearl = "pearl" in q["ctx"] or "bead" in q["ctx"]
    gold = "#f2ece2" if "pearl" in q["ctx"] else ("#b8763a" if "bead" in q["ctx"] else d.col(q["colour"], "#ffcf3a"))
    if not pearl:
        chain(d.S, d.A, d.P, gold=gold, coin=False)
        return
    R, cen = _neck_ring(d)
    R *= 1.15
    n = 12
    for i in range(n):
        a = i / n * math.tau
        p = cen + V(math.cos(a) * R, math.sin(a) * R * 0.9 - 0.04 * d.f, -0.06 * d.f - 0.16 * d.f * max(0, -math.sin(a)))
        d.body.append(d.bit("pearl", gold, p, 0.035 * d.f + 0.004, cls="paint"))


@piece("collar")
def _collar(d, q):
    c = d.col(q["colour"])
    R, cen = _neck_ring(d)
    cls = "crystal" if "crystal" in q["ctx"] else "leather"
    if d.up:
        d.body.append(d.S.torus("collar", c, V(0, 0.0, 1.635), 0.168, 0.024, rot=(0.12, 0, 0), scale=(1, 1, 1.5), cls=cls, seg=26, ring=6))
    else:
        d.body.append(d.S.torus("collar", c, cen + V(0, 0, -0.02 * d.f), R, 0.04 * d.f, rot=(0.25, 0, 0), cls=cls, seg=26, ring=6))


@piece("ruff")
def _ruff(d, q):
    c = d.col(q["colour"], "#fff1dd")
    R, cen = _neck_ring(d)
    R *= 1.12
    n = 10
    tilt = 0.25 if not d.up else 0.12
    T = Matrix.Rotation(tilt, 3, "X")
    for i in range(n):
        a = i / n * math.tau
        d.body.append(d.fleece("ruff", c, cen + T @ V(math.cos(a) * R, math.sin(a) * R, -0.02 * d.f), R * 0.39, (1, 1, 0.8), lean=True))


@piece("bell")
def _bell(d, q):
    p, n = d.chest_point(-0.12 if not d.up else -0.1)
    d.body.append(d.ball("bell", "#ffc83a", p + n * 0.05 * d.f + V(0, 0, -0.02), 0.06 * d.f + 0.012, cls="gold"))


@piece("pendant")
def _pendant(d, q):
    c = d.col(q["colour"], "#ffd23f")
    p, n = d.chest_point(0.0)
    at = p + n * 0.05 * d.f
    d.body += d.star("pendant", c, at, 0.11 * d.f, cls="crystal" if "gem" in q["ctx"] else "glow", axis=n)
    if not d.has("chain", "ruff", "collar", "scarf"):
        R, cen = _neck_ring(d)
        d.body.append(d.S.torus("cord", "#8a6a3a", cen + V(0, -0.02, -0.04 * d.f), R * 1.02, 0.012 * d.f, rot=(0.5 if not d.up else 0.4, 0, 0), cls="leather", seg=22, ring=5))


# ---------------------------------------------------------------------------
# Clothes
# ---------------------------------------------------------------------------
# What a garment's name says about its cut.
LEGS = ("jumpsuit", "overalls", "wingsuit", "tracksuit", "suit", "gi", "trousers", "armour")   # covers the legs
SKIRT = ("dress", "gown", "robe", "robes", "kimono", "skirt")                                  # hangs free below the hips
LONG = LEGS + SKIRT + ("coat", "tailcoat")                                                     # reaches the hips or lower
SHORT = ("vest", "waistcoat", "polo", "shirt", "jersey", "tee")                                # stops at the waist
BARE = ("vest", "waistcoat", "overalls")                                                       # no sleeves
HALF = ("polo", "shirt", "jersey", "tee", "dress", "whites")                                   # short sleeves
BUTTONS = ("suit", "coat", "waistcoat", "tailcoat", "whites", "polo", "shirt")


@piece("top")
def _top(d, q):
    """A garment cut to the fleece: a jacket, a jumpsuit, a dress."""
    ctx, clause = q["ctx"], q["clause"]
    words = re.findall(r"[a-z]+", clause)
    has = lambda names: any(w in words for w in names)
    hatq = next((x for x in d.parts if x["piece"] in HATS and x["colour"]), None)
    # Robes with no colour named go with the hat (a wizard's purple).
    c = d.col(q["colour"], "#f6f4f0" if "whites" in words else (hatq["colour"] if hatq and has(("robes", "robe")) else None))
    second = q["second"] and d.col(q["second"])
    legs, skirt, short = has(LEGS), has(SKIRT), has(SHORT)
    if d.up:
        fn, nu, nv = d.garment(hem=0.5 if skirt else (0.9 if legs else (1.02 if short else 0.97)), grow=0.06 if skirt else 0.0, skirt=skirt)
    else:
        fn, nu, nv = d.garment(y1=0.8 if has(LONG) else (0.2 if short else 0.45), tmax=2.3 if not short else 2.05, grow=0.1 * d.w if skirt else 0.0)
    stripes = "striped" in ctx or "pinstripe" in ctx
    checks = "checkered" in clause or "tile" in clause
    sc = second or ("#ffffff" if c.lower() not in ("#f6f4f0", "#fff1dd", "#ffffff") else "#25222b")
    if checks:
        # Tiles round the body. On four legs the cloth's rows close to a point
        # on the chest, where tiles would turn to wedges: those rows are left
        # out here and the chest is sewn on its own grid (_chest_globe).
        yoke = 0 if d.up else d.nf
        at = lambda i, j: None if j < yoke else (c if ((i // 2) + ((j - yoke) // 2)) % 2 == 0 else sc)
    elif stripes and "pinstripe" not in ctx:
        at = lambda i, j: sc if (j // 2) % 2 == 1 else c
    elif second:
        # Two colours with no pattern named: panels down the sides.
        if d.up:
            at = lambda i, j: second if abs(abs(i + 0.5 - nu / 2) - nu / 4) < nu * 0.085 else c
        else:
            at = lambda i, j: second if (i < nu * 0.2 or i >= nu * 0.8) else c
    else:
        at = lambda i, j: c
    d.sew("garment", fn, nu, nv, at)
    if checks and not d.up:
        _chest_globe(d, fn, nu, nv, c, sc)
    if "pinstripe" in ctx:
        # Pinstripes: thin lines down the cloth.
        lift = lambda p: p + (p - (V(0, p.y, d.B.z) if not d.up else V(0, 0.02, p.z))).normalized() * d.thick * 0.55
        for i in range(1, 12):
            u0 = i / 12
            if abs(u0 - 0.5) < 0.03:
                continue
            d.body.append(d.S.tube("pinstripe", sc, [lift(fn(u0, v)) for v in ((0.12, 0.35, 0.6, 0.85, 0.99) if d.up else (0.3, 0.5, 0.7, 0.9, 0.99))], 0.006 * d.f if not d.up else 0.0035, cls="fabric", sides=4, res=2))
    limb_c = c if not (second and not stripes and not checks) else second
    if "overalls" in words and ("tee" in ctx or "shirt" in ctx):
        # Overalls over a tee: the tee's short sleeves show.
        d.limbs("#f6f4f0", arms="short", legs=None)
        d.limbs(limb_c, arms=None, legs="long")
    else:
        d.limbs(limb_c, arms=None if has(BARE) else ("short" if has(HALF) else "long"), legs=("long" if legs else None))
    # A collar where the cloth meets the neck.
    R, cen = _neck_ring(d)
    gold = "gold" in ctx and any(w in ctx for w in ("laurel", "trim", "buttons"))
    trim = "#ffc83a" if gold else shade(c, 1, 0.82)
    d.body.append(d.S.torus("garmentcollar", trim, cen + V(0, 0.01, -0.03 * d.f), R * 1.04, 0.045 * d.f if not d.up else 0.022, rot=(0.25 if not d.up else 0.12, 0, 0), cls="fabric", seg=24, ring=6))
    out = lambda p: (p - (V(0, p.y, d.B.z) if not d.up else V(0, 0.02, p.z))).normalized()
    front = (lambda v: fn(0.5, 0.1 + 0.5 * v)) if d.up else (lambda v: fn(0.5, 0.02 + 0.2 * v))
    if has(BUTTONS):
        bc = "#ffc83a" if gold else shade(c, 1, 0.6)
        for v in (0.15, 0.5, 0.85):
            p = front(v)
            n = out(p) if d.up else V(0, -1, 0)
            d.body.append(d.bit("button", bc, p + n * d.thick * 0.7, 0.03 * d.f if not d.up else 0.016, cls="gold" if gold else "plastic"))
    elif has(("jumpsuit", "tracksuit", "wingsuit", "jacket", "hoodie")):
        # A zip down the front.
        pts = [front(v) for v in (0.0, 0.33, 0.66, 1.0)]
        pts = [p + (out(p) if d.up else V(0, -1, 0)) * d.thick * 0.6 for p in pts]
        d.body.append(d.S.tube("zip", shade(c, 1, 0.6), pts, 0.012 * d.f if not d.up else 0.006, cls="metal", sides=5, res=2))
    if "hoodie" in words and d.hat != "hood":
        _hood_down(d, c)
    if "glowing seams" in ctx or "bolt" in ctx:
        gc = "#ffe8ff" if "glowing" in ctx else (second or "#fff1a8")
        for u0 in (0.3, 0.7):
            d.body.append(d.S.tube("seam", gc, [fn(u0, v) + out(fn(u0, v)) * (d.thick * 0.7) for v in (0.15, 0.4, 0.65, 0.92)], 0.012 * d.f if not d.up else 0.007, cls="glow", sides=5, res=3))
    if "paint" in ctx:
        for i in range(6):
            p = fn(d.rnd.uniform(0.15, 0.85), d.rnd.uniform(0.2, 0.9))
            n = out(p)
            r = 0.06 * d.f if not d.up else 0.035
            d.body.append(d.ball("splash", RAINBOW[i % 6], p + n * d.thick * 0.5, 1, (r, r, 0.012), n.to_track_quat("Z", "Y").to_euler(), cls="paint"))
    if "overalls" in words:
        # Straps over the shoulders.
        for s in (-1, 1):
            if d.up:
                pts = [fn(0.5 + s * 0.07, 0.3), fn(0.5 + s * 0.09, 0.0) + V(0, 0, 0.02), fn(1.0 if s > 0 else 0.0, 0.25)]
                pts = [p + out(p) * 0.012 for p in pts]
            else:
                pts = [fn(0.5 + s * 0.12, 0.2), fn(0.5 + s * 0.1, 0.45), fn(0.5 + s * 0.1, 0.7)]
                pts = [p + out(p) * d.thick for p in pts]
            d.body.append(d.S.tube("strap", shade(c, 1, 0.75), pts, 0.028 * d.f if not d.up else 0.016, cls="fabric", sides=6, res=3))
    if "laurel" in ctx:
        p, n = d.chest_point(0.05)
        g = d.f if not d.up else 0.5
        for s in (-1, 1):
            for i in range(3):
                b = p + n * 0.02 + V(s * (0.05 + 0.05 * i), 0, -0.02 + 0.05 * i) * g
                d.body.append(d.leaf("laurel", "#ffc83a", b, b + V(s * 0.07, 0, 0.07) * g, 0.05 * g, cls="gold", flat=n))


def _chest_globe(d, fn, nu, nv, c, sc):
    """The chest of a tiled garment on four legs: the garment's own surface,
    sewn on a grid like a globe's, whose poles are under the chin and between
    the front legs. Round the front of the chest its tiles are square."""
    O = V(0, d.B.y - 0.5 * d.bs.y, d.B.z)
    form = sheet(d.S._name("form"), None, fn, nu, nv, 0.0)     # the garment's surface, to find the chest on
    th1, ph0, ph1 = math.pi / 2, math.radians(-48), math.radians(84)

    def chest(u, v):
        th, ph = (u - 0.5) * 2 * th1, ph0 + (ph1 - ph0) * v
        dv = V(math.sin(th) * math.cos(ph), -math.cos(th) * math.cos(ph), math.sin(ph))
        ok, p, _ = surface_point(form, O + dv * 3, -dv, 3)
        return p if ok else None
    d.sew("garment", chest, 16, 12, lambda i, j: c if ((i // 2) + (j // 2)) % 2 == 0 else sc)
    bpy.data.objects.remove(form, do_unlink=True)


@piece("skirt")
def _skirt(d, q):
    """A short skirt: upright it flares from the waist; on four legs it is a
    frill round the hindquarters."""
    c = d.col(q["colour"])
    if d.up:
        fn, nu, nv = d.garment(top=1.04, hem=0.74, grow=0.1, skirt=True, dome=False)
    else:
        fn, nu, nv = d.garment(y0=0.3, y1=0.86, tmax=2.2, grow=0.16 * d.w, dome=False)
    pleat = "pleat" in q["ctx"]
    d.sew("skirt", fn, nu, nv, (lambda i, j: c if i % 2 == 0 else shade(c, 1, 0.84)) if pleat else (lambda i, j: c))
    if d.up:
        d.body.append(d.S.torus("waistband", shade(c, 1, 0.8), V(0, 0.02, 1.04), 0.27, 0.018, scale=(1, 0.76, 1), cls="fabric", seg=24, ring=5))


@piece("pants")
def _pants(d, q):
    """Shorts or trousers: a seat round the hips and a leg down each hind leg."""
    top = d.part("top")
    if top and any(w in re.findall(r"[a-z]+", top["clause"]) for w in LEGS + SKIRT):
        return                      # a suit has its own legs; a dress hides them
    words = re.findall(r"[a-z]+", q["clause"])
    short = "shorts" in words
    c = d.col(q["colour"], "#f6f4f0")
    second = q["second"] and d.col(q["second"])
    # Tucked in: where a top hangs over them they lie just under its cloth.
    tuck = 0.009 if top else 0.0
    if d.up:
        fn, nu, nv = d.garment(top=1.03, hem=0.86, dome=False, seat=True, off=0.022 - tuck)
    else:
        fn, nu, nv = d.garment(y0=0.3, y1=0.9, tmax=2.4, dome=False, off=0.028 + 0.014 * d.k - tuck)
    d.sew("pants", fn, nu, nv, (lambda i, j: second if (i // 3) % 2 else c) if second else (lambda i, j: c))
    d.limbs(c, arms=None, legs="short" if short else "long", cuff=second)
    if d.up:
        d.body.append(d.S.torus("waistband", shade(c, 1, 0.8), V(0, 0.02, 1.03), 0.262, 0.016, scale=(1, 0.76, 1), cls="fabric", seg=24, ring=5))


def _lower_limbs(d, which):
    """The lower part of each limb as (top, bottom, radius): 'arm' is the
    arms or the front pair, 'leg' the legs or the back pair."""
    out = []
    if d.up:
        if which in ("arm", "all"):
            out += [(elb, wri, 0.05) for _, elb, wri in d.A["arms"]]
        if which in ("leg", "all"):
            out += [(kn, an, 0.052) for kn, an in d.A["shins"]]
        return out
    for i, leg in enumerate(d.A.get("legs4", [])):
        if which == "all" or (which == "arm") == (i < 2):
            pts = leg["pts"]
            out.append(((pts[0] + pts[1]) / 2 if len(pts) == 2 else pts[1], pts[-1], leg["r"]))
    return out


@piece("socks", "legwarmers", "kneepads", "wristbands", "skates", "wraps")
def _on_legs(d, q):
    """Small things worn on the limbs."""
    kind = q["piece"]
    c = d.col(q["colour"], "#f6f4f0" if kind in ("socks", "skates", "wristbands") else ("#e8dcc0" if kind == "wraps" else None))
    stripe = q["second"] or ("#f6f4f0" if not _near(c, "#f6f4f0") else d.acc)
    g = 1.0 if d.up else d.f
    if kind == "kneepads":
        for top, bot, r in _lower_limbs(d, "leg" if d.up else "arm"):
            k = top + V(0, -r * 1.05, 0.0)
            d.body.append(d.ball("kneepad", c, k, 1, (r * 1.25, r * 0.6, r * 1.5), cls="plastic"))
        return
    if kind == "wristbands":
        for top, bot, r in _lower_limbs(d, "arm"):
            a = top + (bot - top) * (0.86 if d.up else 0.5)
            b = top + (bot - top) * (0.98 if d.up else 0.68)
            d.body.append(d.S.tube("wristband", c, [a, b], r * 1.2 + 0.006 * g, cls="fabric", sides=10, res=2))
        return
    limbs = _lower_limbs(d, "all" if not d.up else "leg")
    for top, bot, r in limbs:
        if kind == "skates":
            # A white boot over the hoof, on a blade.
            foot = bot + (V(0, -0.03, -0.07) if d.up else V(0, -0.02, -bot.z * 0.3))
            fr = (0.066 if d.up else r * 1.4)
            d.body.append(d.ball("boot", c, foot, 1, (fr, fr * 1.5, fr * 0.95), cls="leather"))
            d.body.append(d.S.tube("bootleg", c, [bot + (top - bot) * 0.3, bot], r * 1.22 + 0.006, cls="leather", sides=10, res=2))
            d.body.append(d.S.box("blade", "#dfe6f0", V(foot.x, foot.y - fr * 0.1, foot.z - fr * 0.95), (fr * 0.22, fr * 3.4, fr * 0.3), cls="chrome"))
            continue
        fat = 0.022 * g if kind == "legwarmers" else 0.004
        t0 = {"socks": 0.35, "wraps": 0.5}.get(kind, 0.1)
        n = 4
        for i in range(n):
            a = top + (bot - top) * (t0 + (0.96 - t0) * i / n)
            b = top + (bot - top) * (t0 + (0.96 - t0) * (i + 1) / n)
            col = c if (i % 2 == 0 or "striped" not in q["ctx"]) else stripe
            d.body.append(d.S.tube("sock" if kind == "socks" else "legwarmer", col, [a, b], r * 1.16 + fat + 0.004 * g, cls="fabric", sides=10, res=2))


def _hood_down(d, c):
    """A hood lying on the back of the neck."""
    if d.up:
        at, sc = V(0, 0.14, 1.6), (0.15, 0.095, 0.1)
    else:
        p, _ = hit_any([d.A["body"]] + d.over, V(0, d.H.y + d.hs.y * 1.35, 4), (0, 0, -1), 8)
        if p is None:
            return
        at, sc = p + V(0, 0.03, 0.02), (0.3 * d.w, 0.2 * d.w, 0.12 * d.w)
    d.body.append(d.S.sphere("hooddown", c, at, 1, sc, cls="fabric", seg=18, ring=10))
    d.body.append(d.S.torus("hoodrim", shade(c, 1, 0.8), at + V(0, -sc[1] * 0.25, sc[2] * 0.35), sc[0] * 0.62, sc[2] * 0.3, rot=(-0.5, 0, 0), scale=(1, 0.7, 1), cls="fabric", seg=18, ring=6))


@piece("apron")
def _apron(d, q):
    c = d.col(q["colour"], "#8a5a34")
    from sheep import _spread, _grid
    wool = d.A["body"]
    off = 0.05 + 0.02 * d.k
    if d.up:
        z0, z1, pm = 1.42, 0.86, 0.95

        def fn(u, v):
            ph = math.pi + (u - 0.5) * 2 * pm
            z = z0 + (z1 - z0) * v
            dv = V(math.sin(ph), math.cos(ph), 0)
            hit, _ = hit_any([wool] + d.over, V(0, 0.02, z) + dv * 3, -dv, 6)
            r = ((hit - V(0, 0.02, z)).length if hit else 0.22) + 0.018
            return V(0, 0.02, z) + dv * r
        d.body += cloth(d.S, "apron", fn, 8, 6, lambda i, j: c, d.thick, "leather")
        d.body.append(d.S.box("pocket", shade(c, 1, 0.8), fn(0.5, 0.62) + V(0, -0.012, 0), (0.16, 0.02, 0.1), cls="leather"))
    else:
        # On four legs it hangs under the chest, between the front legs.
        o = V(0, d.B.y - d.bs.y * 0.5, d.B.z)

        def fn(u, v):
            th = math.pi + (u - 0.5) * 2 * 0.75
            ph = 1.2 - 1.5 * v
            dv = V(math.sin(th) * math.cos(ph), -math.sin(ph), math.cos(th) * math.cos(ph))
            hit, _ = hit_any([wool] + d.over, o + dv * 3, -dv, 6)
            r = ((hit - o).length if hit else d.bs.z) + 0.02
            return o + dv * r
        d.body += cloth(d.S, "apron", fn, 8, 7, lambda i, j: c, d.thick, "leather")
        d.body.append(d.S.box("pocket", shade(c, 1, 0.8), fn(0.5, 0.5) + V(0, -0.02, -0.02), (0.22 * d.w, 0.03, 0.12 * d.w), rot=(0.5, 0, 0), cls="leather"))


@piece("cape")
def _cape(d, q):
    """A cape cut to the back: from the shoulders, over the fleece, to a hem
    that hangs free."""
    from sheep import _spread, _grid
    ctx = q["ctx"]
    c = d.col(q["colour"])
    wool = d.A["body"]
    if d.up:
        ax = V(0, 0.02, 0)
        z_top, z_hem, pmax = 1.6, 0.5, math.radians(78)
        nu, nv = 18, 12
        R = []
        for j in range(nv + 1):
            v = j / nv
            z = z_top + (z_hem - z_top) * v
            row = []
            for i in range(nu + 1):
                ph = (i / nu - 0.5) * 2 * pmax
                dv = V(math.sin(ph), math.cos(ph), 0)
                ok, p, _ = surface_point(wool, ax + V(0, 0, z) + dv * 3, -dv, 6)
                on = ((p - ax - V(0, 0, z)).length + 0.03) if ok else 0.0
                a, b = 0.33 + 0.18 * v, 0.25 + 0.16 * v
                row.append(max(on, a * b / math.sqrt((b * math.sin(ph)) ** 2 + (a * math.cos(ph)) ** 2)))
            R.append(row)
        R = _spread(R)

        def fn(u, v):
            ph = (u - 0.5) * 2 * pmax
            if v < 0.05:
                return ax + V(math.sin(ph) * 0.165, math.cos(ph) * 0.165, z_top + 0.04)
            vv = (v - 0.05) / 0.95
            r = _grid(R, u, vv) * (1 + 0.05 * vv * math.sin(ph * 9 + 1.3))
            return ax + V(math.sin(ph) * r, math.cos(ph) * r, z_top + (z_hem - z_top) * vv)
    else:
        B, bs = d.B, d.bs
        tmax = 1.45
        y0, y1 = B.y - bs.y * 0.42, B.y + bs.y * 1.0
        nu, nv = 16, 12
        R, last = [], None
        for j in range(nv + 1):
            y = y0 + (y1 - y0) * j / nv
            row = []
            for i in range(nu + 1):
                th = (i / nu - 0.5) * 2 * tmax
                dv = V(math.sin(th), 0, math.cos(th))
                ok, p, _ = surface_point(wool, V(0, y, B.z) + dv * 3, -dv, 6)
                row.append((p - V(0, y, B.z)).length if ok else 0.0)
            if last:
                row = [max(r, l * 0.93) for r, l in zip(row, last)]
            R.append(row)
            last = row
        R = _spread(R)
        off = 0.035 + 0.012 * d.k

        def fn(u, v):
            e = max(0.0, (v - 0.6) / 0.4)                 # 0..1 along the free hem
            # The hem is rounded (narrower at the very end) and ripples.
            th = (u - 0.5) * 2 * tmax * (1 - 0.42 * e ** 2.2)
            y = y0 + (y1 - y0) * v
            fall = bs.z * 0.42 * e ** 2
            r = (_grid(R, u, v) + off) * (1 + (0.02 + 0.05 * e) * math.sin(th * 7 + 0.6) * abs(th) / tmax) + 0.05 * bs.x * e
            return V(math.sin(th) * r, y + 0.1 * bs.y * e, B.z + math.cos(th) * r - fall)
    objs = d.sew("cape", fn, nu, nv, lambda i, j: c)
    stars = "stars" in q["mods"] or "star" in ctx
    if stars or re.search(r"(gold|silver|white) (trim|patterns)", ctx):
        for i in range(7):
            u0, v0 = d.rnd.uniform(0.15, 0.85), d.rnd.uniform(0.18, 0.92)
            p = fn(u0, v0)
            n = (p - (V(0, p.y, d.B.z) if not d.up else V(0, 0.02, p.z))).normalized()
            d.body.append(d.bit("capestar", "#ffd23f", p + n * (d.thick * 0.6), 0.03 * d.f, cls="glow"))
    R_, cen = _neck_ring(d)
    clasp = re.search(r"(\w+) clasp", d.look)
    d.body.append(d.S.torus("capeclasp", shade(c, 1, 0.85), cen + V(0, 0.01, -0.03 * d.f), R_ * 1.06, 0.035 * d.f, rot=(0.25 if not d.up else 0.12, 0, 0), cls="fabric", seg=24, ring=6))
    if clasp and clasp.group(1) in COLOURS:
        p, n = d.chest_point(-0.14)
        d.body.append(d.bit("clasp", COLOURS[clasp.group(1)], p + n * 0.04 * d.f, 0.045 * d.f, cls="crystal"))


@piece("sash")
def _sash(d, q):
    c = d.col(q["colour"])
    kelp = "kelp" in q["ctx"]
    if d.up:
        d.body.append(d.S.torus("sash", c, V(0, 0.02, 1.02), 0.27, 0.03, scale=(1, 0.78, 1.5), cls="fabric", seg=30, ring=6))
        pts = [V(math.cos(a) * 0.29, 0.02 + math.sin(a) * 0.225, 1.0) for a in (-1.2, -1.9, 0.6, 2.6)]
    else:
        # Round the middle, over whatever is worn.
        wool = [d.A["body"]] + d.over
        y = d.B.y + d.bs.y * 0.12
        ring = []
        for i in range(21):
            th = (i / 20 - 0.5) * 2 * 2.5
            dv = V(math.sin(th), 0, math.cos(th))
            hit, _ = hit_any(wool, V(0, y, d.B.z) + dv * 3, -dv, 6)
            ring.append(V(0, y, d.B.z) + dv * (((hit - V(0, y, d.B.z)).length if hit else d.bs.x) + 0.015))
        d.body.append(d.S.tube("sash", c, ring, 0.055 * d.f, cls="fabric", sides=6, res=2))
        pts = [ring[4], ring[9], ring[13], ring[17]]
    if kelp:
        for p in pts:
            d.body.append(d.leaf("kelp", shade(c, 1, 1.15), p, p + V(d.rnd.uniform(-0.04, 0.04), d.rnd.uniform(-0.03, 0.03), -0.16) * d.f, 0.06 * d.f))


@piece("satchel")
def _satchel(d, q):
    c = d.col(q["colour"], "#8a5a34")
    if d.up:
        sp = V(-0.3, 0.04, 0.98)
        d.body.append(d.S.box("satchel", c, sp, (0.07, 0.2, 0.17), cls="leather"))
        d.body.append(d.S.tube("strap", "#5a3a22", [sp + V(0.02, 0, 0.08), V(-0.2, -0.16, 1.3), V(0.12, -0.14, 1.55), V(0.2, 0.08, 1.56), V(-0.05, 0.2, 1.3), sp + V(0.02, 0.06, 0.08)], 0.014, cls="leather", sides=5, res=3))
    else:
        sp = d.B + V(-d.bs.x * 1.0, -d.bs.y * 0.1, -d.bs.z * 0.15)
        d.body.append(d.S.box("satchel", c, sp, (0.1, 0.3 * d.w, 0.24 * d.w), cls="leather"))
        d.body.append(d.S.torus("strap", "#5a3a22", d.B + V(0, -d.bs.y * 0.1, d.bs.z * 0.05), d.bs.x * 1.02, 0.025, rot=(0.0, 0.9, 0), scale=(1, d.bs.y / d.bs.x * 0.5, 1.1), cls="leather", seg=30, ring=5))


# ---------------------------------------------------------------------------
# Wings, tails and what grows on the fleece
# ---------------------------------------------------------------------------
def _wing_roots(d):
    if d.up:
        return [V(-0.1, 0.2, 1.44), V(0.1, 0.2, 1.44)], 0.62
    b = d.A["back"]
    return [b + V(-0.16 * d.w, -0.25 * d.bs.y, 0.2 * d.bs.z), b + V(0.16 * d.w, -0.25 * d.bs.y, 0.2 * d.bs.z)], 1.0 * d.f / 1.3


@piece("wings")
def _wings(d, q):
    ctx = q["ctx"]
    roots, sz = _wing_roots(d)
    moth = "moth" in ctx
    dragon = "dragon" in d.look or "bat" in ctx
    glassy = any(w in ctx for w in ("firefly", "fairy", "glider", "dragonfly"))
    ice = "ice" in ctx or "crystal" in ctx
    c = d.col(q["colour"], "#eaf6ff" if (glassy or ice) else ("#cff2b0" if moth else "#f6f4f0"))
    for root in roots:
        s = 1 if root.x > 0 else -1
        e_out, e_up, e_back = V(s, 0, 0), V(0, 0, 1), V(0, 1, 0)
        P_ = lambda a, b, c_=0.0: root + (e_out * a + e_up * b + e_back * c_) * sz
        if moth:
            # A luna moth: a broad upper wing, a lower one drawn out to a long tail.
            d.body.append(d.leaf("wing", c, P_(0.02, 0.0, 0.05), P_(0.95, 0.62, 0.3), 0.62 * sz, cls="fabric", flat=V(0, 1, 0)))
            d.body.append(d.leaf("wing", c, P_(0.02, -0.02, 0.05), P_(0.62, -0.42, 0.3), 0.46 * sz, cls="fabric", flat=V(0, 1, 0)))
            d.body.append(d.S.tube("wingtail", c, [P_(0.5, -0.4, 0.3), P_(0.7, -0.85, 0.38), P_(0.6, -1.25, 0.42)], lambda t: (0.07 * (1 - t) + 0.018) * sz, cls="fabric", sides=6, res=4))
            d.body.append(d.S.tube("wingedge", "#8a3a5a", [P_(0.02, 0.05, 0.04), P_(0.5, 0.5, 0.16), P_(0.95, 0.7, 0.3)], 0.022 * sz, cls="fabric", sides=5, res=3))
            for a, b in ((0.55, 0.36), (0.42, -0.26)):
                d.body.append(d.ball("wingeye", "#ffd23f", P_(a, b, 0.19 if b > 0 else 0.2) + V(0, -0.02 * sz, 0), 1, (0.07 * sz, 0.02 * sz, 0.07 * sz), cls="fabric"))
        elif dragon:
            # A small bat wing: three fingers and the skin between them.
            lead, trail = (e_out * 0.8 + e_up * 0.6 + e_back * 0.25).normalized(), (e_out * 0.25 - e_up * 0.95 + e_back * 0.2).normalized()
            L = 0.95 * sz

            def skin(u, v, root=root, lead=lead, trail=trail):
                a = u * 1.45
                r = L * (1 - 0.22 * u) * (0.8 + 0.2 * abs(math.cos(u * math.pi * 3)))
                return root + (lead * math.cos(a) + trail * math.sin(a)) * r * v
            d.body.append(d.S.sheet("wingskin", c, skin, 12, 3, 0.02 * sz, cls="fabric"))
            for u0 in (0.0, 0.34, 0.67, 1.0):
                a = u0 * 1.45
                tip = root + (lead * math.cos(a) + trail * math.sin(a)) * L * (1 - 0.22 * u0)
                d.body.append(d.S.tube("wingbone", shade(c, 1, 0.72), [root, (root + tip) / 2 + e_back * 0.02, tip], lambda t: (0.035 * (1 - t) + 0.01) * sz, cls="plastic", sides=5, res=3))
        elif glassy:
            for (a, b, w_) in ((0.95, 0.5, 0.3), (0.85, 0.05, 0.24)):
                d.body.append(d.leaf("wing", c, P_(0.0, 0.0, 0.02), P_(a, b, 0.35), w_ * sz, cls="glass", flat=V(0, 1, 0.3)))
                d.body.append(d.S.tube("wingvein", "#ffffff", [P_(0.0, 0.0, 0.02), P_(a * 0.55, b * 0.6, 0.2), P_(a, b, 0.35)], 0.008 * sz, cls="glass", sides=4, res=2))
        else:
            # Feathered: three rows, longest at the top.
            cls = "crystal" if ice else "fabric"
            for i, (a, b, w_) in enumerate(((0.95, 0.72, 0.3), (0.9, 0.38, 0.27), (0.75, 0.08, 0.24), (0.5, -0.12, 0.2))):
                d.body.append(d.leaf("wing", c if i % 2 == 0 else shade(c, 1, 0.92), P_(0.0, 0.0, 0.0), P_(a, b, 0.3), w_ * sz, cls=cls, flat=V(0, 1, 0)))


@piece("tail")
def _tail(d, q):
    ctx = q["ctx"]
    f = d.f if not d.up else 0.75
    t = d.A["tail"]
    lantern, drop, curled = "lantern" in ctx, "raindrop" in ctx, ("curled" in ctx or "long" in ctx)
    objs = []
    if drop:
        # A raindrop for a tail: round below, a point above, in stripes.
        c = d.col(q["colour"], "#5aa8f0")
        c2 = shade(c, 0.6, 1.25)
        cen = t + V(0, 0.2, 0.02) * f
        for i in range(5):
            z0 = -0.16 + 0.08 * i
            r = 0.17 * math.sqrt(max(0.05, 1 - ((z0 + 0.04) / 0.2) ** 2))
            objs.append(d.S.cyl("droptail", c if i % 2 == 0 else c2, cen + V(0, 0, z0 + 0.04) * f, r * f, 0.082 * f, (0.17 * math.sqrt(max(0.02, 1 - ((z0 + 0.12) / 0.2) ** 2))) * f, cls="paint", seg=16))
        objs.append(d.S.cyl("droptip", c, cen + V(0, 0, 0.36) * f, 0.085 * f, 0.2 * f, 0.004, cls="paint", seg=16))
        objs.append(d.ball("dropbase", c2, cen + V(0, 0, -0.14) * f, 0.105 * f, (1, 1, 0.6), cls="paint"))
        pivot = t.copy()
    elif lantern:
        # A firefly's tail: a short stalk and a bulb of light.
        c = d.col(q["colour"], "#fff2a0")
        path = [t + V(0, 0.0, 0), t + V(0, 0.2, 0.06) * f, t + V(0, 0.36, 0.2) * f]
        objs.append(d.S.tube("tail", shade(d.face, 1, 1.0), path, 0.05 * f, cls="skin", sides=7, res=3))
        objs.append(d.ball("lantern", c, path[-1] + V(0, 0.1, 0.08) * f, 0.19 * f, (1, 1.15, 1), cls="glow", fine=True))
        pivot = path[0].copy()
    elif curled:
        # A dragon's tail: long, curled at the end, a gold tip.
        c = d.col(q["colour"], d.wool)
        tip = "#ffc83a" if "gold" in ctx else shade(c, 1, 0.8)
        if d.up:
            path = [t + V(0, 0.0, 0.02), t + V(0, 0.16, -0.2), t + V(0.1, 0.36, -0.36), t + V(0.3, 0.42, -0.3), t + V(0.4, 0.34, -0.12), t + V(0.34, 0.24, -0.02)]
            rad = lambda v: 0.06 * (1 - v) ** 0.8 + 0.012
        else:
            path = [t + V(0, 0.0, -0.04), t + V(0, 0.28, -0.12) * f, t + V(0.08, 0.5, 0.02) * f, t + V(0.2, 0.56, 0.26) * f, t + V(0.18, 0.44, 0.42) * f, t + V(0.08, 0.36, 0.36) * f]
            rad = lambda v: (0.1 * (1 - v) ** 0.8 + 0.015) * f
        objs.append(d.S.tube("tail", c, path, rad, cls="wool", sides=9, res=5))
        aim = (path[-1] - path[-2]).normalized()
        L = (0.15 * f) if not d.up else 0.1
        objs.append(d.S.cyl("tailtip", tip, path[-1] + aim * L * 0.4, L * 0.45, L, 0.004, rot=aim.to_track_quat("Z", "Y").to_euler(), scale=(1, 0.5, 1), cls="gold" if "gold" in ctx else "plastic", seg=12))
        pivot = path[0].copy()
    else:
        c = d.col(q["colour"], d.wool)
        path = [t, t + V(0, 0.2, 0.05) * (f / 1.3), t + V(0.05, 0.35, 0.18) * (f / 1.3)]
        d.body.append(d.S.tube("tail", c, path, lambda v: (0.07 * (1 - 0.6 * v) + 0.01) * (f / 1.3), cls="wool", sides=8))
        return
    # A tail of its own swishes in the game: its own node, pivoted at the root.
    d.P.setdefault("parts", {})["Tail"] = dict(objs=objs, pivot=pivot)


@piece("fins")
def _fins(d, q):
    c = d.col(q["colour"])
    b = d.A["back"]
    if d.up:
        fin = [V(0, 0.2, 1.5), V(0, 0.34, 1.42), V(0, 0.36, 1.25), V(0, 0.22, 1.12)]
        d.body.append(d.S.tube("fin", c, fin, lambda t: 0.035 * math.sin(math.pi * t) + 0.008, cls="plastic", sides=6))
    else:
        fin = [b + V(0, -0.25, 0.02), b + V(0, -0.05, 0.3), b + V(0, 0.15, 0.36), b + V(0, 0.2, 0.05)]
        d.body.append(d.S.tube("fin", c, fin, lambda t: 0.06 * math.sin(math.pi * t) + 0.01, cls="plastic", sides=6))


@piece("spots", "sprinkles", "starspots", "mushrooms", "scales", "circuits")
def _on_fleece(d, q):
    kind = q["piece"]
    ctx = q["ctx"]
    f = d.f if not d.up else 0.55
    if kind == "sprinkles" and (d.has("top") or "candies" in ctx):
        # Sweets caught in the curls on top (the fleece is under the clothes).
        rx = d.hatf["rx"]
        for k in range(9):
            a, el = k * 2.4, 0.25 + 0.3 * (k % 3)
            dv = d.R @ V(math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))
            hit, n = hit_any(d.faces, d.cr - d.up_axis() * 0.3 * rx + dv * 2, -dv, 4)
            if hit is not None:
                d.head.append(d.S.cyl("sweet", RAINBOW[k % 6], hit + n * 0.012 * d.u, 0.062 * d.u, 0.03 * d.u, rot=n.to_track_quat("Z", "Y").to_euler(), cls="plastic", seg=10))
                d.head.append(d.bit("sweetdot", "#ffffff", hit + n * 0.03 * d.u, 0.022 * d.u, cls="plastic"))
    elif kind == "sprinkles":
        for pt, n in d.on_wool(16, -0.2):
            d.body.append(d.S.cyl("sprinkle", RAINBOW[d.rnd.randrange(6)], pt + n * 0.008, 0.022 * f, 0.014, rot=n.to_track_quat("Z", "Y").to_euler(), scale=(1, 2.4, 1), cls="plastic", seg=8))
    elif kind == "spots":
        a, b = q["colour"], q["second"]
        far = lambda h: sum(abs(int(h[i:i + 2], 16) - int(d.wool[i:i + 2], 16)) for i in (1, 3, 5))
        c = a if not b else (a if far(a) >= far(b) else b)
        c = d.col(c, "#3a2a22" if "tapioca" in ctx else shade(d.wool, 1, 0.72))
        small = "tapioca" in ctx
        # The real fleece is lumpy: a patch lies thicker on it, or the locks
        # would cover it.
        lift, deep = (0.004, 0.02 * f) if d.style != "real" else (0.008, 0.022)
        for pt, n in d.on_wool((12 if small else 9) + (4 if d.up else 0), -0.2):
            r = (0.045 if small else d.rnd.uniform(0.09, 0.15)) * (f if not d.up else 0.72)
            d.body.append(d.ball("spot", c, pt + n * lift, 1, (r, r * d.rnd.uniform(0.75, 1.0), deep), n.to_track_quat("Z", "Y").to_euler(), cls="wool"))
    elif kind == "starspots":
        c = d.col(q["colour"], "#ffd23f")
        for i, (pt, n) in enumerate(d.on_wool(8, -0.1)):
            if i % 3 == 2:
                # A crescent: a disc with a bite of the fleece's colour out of it.
                rot = n.to_track_quat("Z", "Y").to_euler()
                d.body.append(d.ball("moon", c, pt + n * 0.006, 1, (0.075 * f, 0.075 * f, 0.016 * f), rot, cls="glow"))
                d.body.append(d.ball("moonbite", d.wool, pt + n * 0.012 + V(0.03, 0, 0.02) * f, 1, (0.06 * f, 0.06 * f, 0.018 * f), rot, cls="wool"))
            else:
                d.body += d.star("woolstar", c, pt + n * 0.01, 0.075 * f, axis=n)
    elif kind == "mushrooms":
        c = d.col(q["colour"], "#e5302a")
        for pt, n in d.on_wool(5, 0.25):
            up = (n + V(0, 0, 1.2)).normalized()
            rot = up.to_track_quat("Z", "Y").to_euler()
            d.body.append(d.S.cyl("stalk", "#fff1dd", pt + up * 0.045 * f, 0.026 * f, 0.11 * f, rot=rot, cls="fabric", seg=8))
            cap = d.ball("mushcap", c, pt + up * 0.1 * f, 1, (0.075 * f, 0.075 * f, 0.055 * f), rot, cls="paint")
            d.body.append(cap)
            d.body.append(d.bit("mushspot", "#f6f4f0", pt + up * 0.15 * f, 0.02 * f, cls="paint"))
    elif kind == "scales":
        # A pinecone's back: rows of overlapping scales over the rump.
        c = d.col(q["colour"], "#7a4a2a")
        wool = d.A["body"]
        if d.up:
            rows = [(z, ph) for z in (1.5, 1.4, 1.3, 1.2, 1.1, 1.0) for ph in (-0.9, -0.45, 0.0, 0.45, 0.9)]
            for i, (z, ph) in enumerate(rows):
                ph += 0.22 * ((i // 5) % 2)
                dv = V(math.sin(ph), math.cos(ph), 0)
                ok, p, n = surface_point(wool, V(0, 0.02, z) + dv * 3, -dv, 6)
                if ok:
                    d.body.append(d.blade("scale", c if i % 2 else shade(c, 1, 0.85), p + n * 0.012, p + n * 0.03 + V(0, 0, -0.1), 0.11, cls="wood", flat=n, thick=0.22))
        else:
            for j in range(6):
                y = d.B.y + d.bs.y * (-0.15 + 0.22 * j)
                for i in range(7):
                    th = (i - 3) * 0.36 + 0.18 * (j % 2)
                    dv = V(math.sin(th), 0, math.cos(th))
                    ok, p, n = surface_point(wool, V(0, y, d.B.z) + dv * 3, -dv, 6)
                    if ok:
                        d.body.append(d.blade("scale", c if (i + j) % 2 else shade(c, 1, 0.85), p + n * 0.02 * f, p + n * 0.05 * f + V(0, 0.2, 0) * f, 0.2 * f, cls="wood", flat=n, thick=0.22))
    elif kind == "circuits":
        # Lit traces running over the fleece.
        c = "#9fe8ff"
        wool = d.A["body"]
        for pt, n in d.on_wool(7, -0.1):
            t1 = n.cross(V(0, 0, 1))
            t1 = t1.normalized() if t1.length > 1e-3 else V(1, 0, 0)
            t2 = n.cross(t1)
            path = [pt + n * 0.012, pt + n * 0.012 + t1 * 0.12 * f, pt + n * 0.012 + t1 * 0.12 * f + t2 * 0.1 * f]
            d.body.append(d.S.tube("trace", c, path, 0.012 * f, cls="glow", sides=4, res=1))
            d.body.append(d.bit("node", c, path[-1], 0.028 * f, cls="glow"))


@piece("leaves")
def _leaves(d, q):
    ctx = q["ctx"]
    f = d.f if not d.up else 0.6
    autumn = "autumn" in ctx
    cols = ["#d8742a", "#e5a02a", "#c4561f"] if autumn else [d.col(q["colour"], "#5fae3a")]
    if "fern" in ctx:
        # A fern frond, carried like a feather behind one ear.
        e = d.A["ears"][0]
        b = e + V(-0.02, 0.05, 0.0) * d.u
        tip = b + V(-0.22, 0.12, 0.62) * d.u
        d.head.append(d.S.tube("fernstem", "#3f7a2a", [b, (b + tip) / 2 + V(-0.03, 0, 0) * d.u, tip], 0.014 * d.u, cls="plastic", sides=5, res=3))
        for i in range(5):
            t = 0.2 + 0.17 * i
            p = b + (tip - b) * t
            for sd in (-1, 1):
                d.head.append(d.leaf("frond", cols[0], p, p + V(sd * 0.16 * (1.15 - t), 0.0, 0.07) * d.u, 0.07 * d.u, flat=V(0, -1, 0)))
        return
    for i, (pt, n) in enumerate(d.on_wool(6, 0.2)):
        if autumn:
            # Blown leaves: off the fleece, in the air round it.
            pt = pt + n * d.rnd.uniform(0.06, 0.22) * f
        d.body.append(d.ball("leaf", cols[i % len(cols)], pt + n * 0.02, 1, (0.09 * f, 0.045 * f, 0.014 * f), n.to_track_quat("Z", "Y").to_euler(), cls="plastic"))


@piece("whirlwind")
def _whirlwind(d, q):
    # A funnel of wind round the legs.
    c = d.col(q["colour"], "#e8e8f0")
    if d.up:
        z0, z1, r0, r1, cen = 0.08, 0.72, 0.1, 0.34, V(0, 0.03, 0)
    else:
        z0, z1, r0, r1, cen = 0.05, d.B.z - d.bs.z * 0.55, 0.12, d.bs.x * 0.85, V(0, d.B.y, 0)
    for band in range(3):
        pts = []
        for i in range(17):
            t = i / 16
            a = t * math.tau * 1.15 + band * math.tau / 3
            z = z0 + (z1 - z0) * ((band + t) / 3)
            r = r0 + (r1 - r0) * ((band + t) / 3) ** 0.8
            pts.append(cen + V(math.cos(a) * r, math.sin(a) * r * 0.9, z))
        d.body.append(d.S.tube("whirl", c, pts, lambda t: (0.02 + 0.045 * math.sin(math.pi * t)) * (d.f if not d.up else 0.6), cls="fabric", sides=6, res=2))


@piece("shell")
def _shell(d, q):
    # An open shell standing behind the pilot like a fan. Behind an upright
    # pilot it is a little taller than wide: a pilot much wider than its
    # shoulders sits too small in the city's cars (see SEAT_WIDE in run.py).
    c = d.col(q["colour"], "#efe2f6")
    if d.up:
        base, R, lean, wide = V(0, 0.3, 0.92), 0.78, 0.2, 0.9
    else:
        base, R, lean, wide = d.A["back"] + V(0, d.bs.y * 0.42, -d.bs.z * 0.35), 0.95 * d.f, 0.3, 1.0
    amax = math.radians(82)

    def fan(u, v):
        a = (u - 0.5) * 2 * amax
        r = R * v * (1 + 0.05 * math.cos(a * 11))
        return base + V(math.sin(a) * r * wide, lean * r * math.cos(a) + 0.1 * R * (1 - math.cos(a * 0.8)) * -1, math.cos(a) * r)
    tints = ["#f6d8e8", "#e2dcf8", "#d8eef6", "#f6ecd8"]
    d.body += cloth(d.S, "shell", fan, 22, 5, lambda i, j: tints[(i // 2) % len(tints)], 0.03 * d.f, "paint", (0.006, 2.0, 7.0) if d.style == "hand" else None)
    d.body.append(d.ball("shellhinge", shade(c, 1, 0.92), base, 0.11 * (d.f if not d.up else 0.75), cls="paint"))


# ---------------------------------------------------------------------------
# Ridden and held
# ---------------------------------------------------------------------------
@piece("board")
def _board(d, q):
    c = d.col(q["colour"])
    stripe = d.col(q["second"], "#ffffff")
    L = 1.7 * (d.k + 0.4)
    if "macaron" in q["ctx"]:
        # Two shells and the cream between them, ridden like a board.
        r = 0.5 if d.up else L * 0.4
        for z, rr, col in ((0.05, r, c), (0.12, r * 0.92, "#fff1dd"), (0.19, r, c)):
            d.body.append(d.S.cyl("macaron", col, V(0, 0.02, z - 0.03), rr, 0.075, cls="paint", seg=26))
        return
    if d.up:
        d.body.append(d.S.box("board", c, V(0, 0, 0.035), (0.34, 1.15, 0.045), cls="paint", bevel=0.02))
        d.body.append(d.S.box("boardstripe", stripe, V(0, 0, 0.06), (0.06, 1.0, 0.01), cls="paint"))
    else:
        d.body.append(d.S.box("board", c, V(0, 0, 0.06), (0.5, L, 0.05), cls="paint", bevel=0.03))
        d.body.append(d.S.box("boardstripe", stripe, V(0, 0, 0.09), (0.08, L * 0.88, 0.01), cls="paint"))


@piece("racket")
def _racket(d, q):
    c = d.col(q["colour"])
    s = d.side
    g = 0.85 if d.up else 1.0
    d.body.append(d.S.cyl("grip", "#25222b", s + V(0, 0, 0.12 * g), 0.022 * g, 0.34 * g, cls="rubber", seg=10))
    d.body.append(d.S.torus("racket", c, s + V(0, 0, 0.47 * g), 0.15 * g, 0.02 * g, rot=(0, math.pi / 2, 0), scale=(1, 1, 1.3), cls="paint", seg=24, ring=6))
    d.body.append(d.S.cyl("strings", "#f6f4f0", s + V(0, 0, 0.47 * g), 0.14 * g, 0.006, rot=(0, math.pi / 2, 0), scale=(1.3, 1, 1), cls="glass", seg=20))


@piece("stick")
def _stick(d, q):
    c = d.col(q["colour"], "#8a5a34")
    L = 0.95 if not d.up else 1.05
    d.body.append(d.S.cyl("stick", c, d.side + V(0, 0, L * 0.32), 0.022, L, rot=(0.2 if not d.up else 0.1, 0, 0), cls="wood", seg=10))
    if "brush" in q["ctx"]:
        d.body.append(d.ball("brushtip", "#25222b", d.side + V(0, -0.1, L * 0.82), 1, (0.05, 0.05, 0.11), cls="wool"))
    if "whisk" in q["ctx"]:
        d.body.append(d.ball("whisk", "#c9ced8", d.side + V(0, -0.1, L * 0.82), 1, (0.055, 0.055, 0.12), cls="chrome"))
    if "wand" in q["ctx"] or "staff" in q["ctx"]:
        d.body.append(d.bit("wandtip", "#ffe07a", d.side + V(0, -0.1, L * 0.84), 0.05, cls="glow"))


@piece("guitar", "lyre")
def _strings(d, q):
    kind = q["piece"]
    c = d.col(q["colour"], "#c98a4a")
    s = d.side + V(0.03, -0.05, 0.1)
    if kind == "lyre":
        d.body.append(d.S.torus("lyre", c, s + V(0, 0, 0.3), 0.13, 0.022, rot=(0, math.pi / 2, 0), arc=math.pi, scale=(1, 1, 1.3), cls="gold", seg=18, ring=6))
        d.body.append(d.S.box("lyrebar", c, s + V(0, 0, 0.3), (0.03, 0.3, 0.03), cls="gold"))
        for i in (-1, 0, 1):
            d.body.append(d.S.cyl("string", "#fff6d8", s + V(0, i * 0.06, 0.22), 0.004, 0.17, cls="metal", seg=5))
    else:
        d.body.append(d.ball("guitar", c, s + V(0, 0, 0.12), 1, (0.05, 0.19, 0.22), cls="wood"))
        d.body.append(d.S.box("guitarneck", "#3a2a1a", s + V(0, 0, 0.48), (0.03, 0.05, 0.42), cls="wood"))


@piece("mic")
def _mic(d, q):
    # A vintage microphone: a chrome capsule banded in black, on its stand.
    g = d.f if not d.up else 0.7
    s = d.side + (V(0.05, -0.08, 0.0) if not d.up else V(0, 0, 0))
    d.body.append(d.S.cyl("mic", "#25222b", s + V(0, 0, 0.26 * g), 0.018 * g, 0.4 * g, cls="metal", seg=8))
    d.body.append(d.ball("michead", "#c9ced8", s + V(0, 0, 0.53 * g), 1, (0.075 * g, 0.075 * g, 0.1 * g), cls="chrome"))
    for dz in (-0.03, 0.03):
        d.body.append(d.S.torus("micband", "#25222b", s + V(0, 0, (0.53 + dz) * g), 0.074 * g, 0.008 * g, cls="metal", seg=14, ring=4))


@piece("flag")
def _flag(d, q):
    c = d.col(q["colour"], "#f6f4f0")
    s = d.side
    d.body.append(d.S.cyl("pole", "#c9ced8", s + V(0, 0, 0.45), 0.012, 0.95, cls="metal", seg=8))
    if "checkered" in q["ctx"]:
        fn = lambda u, v: s + V(0, 0.02 + 0.3 * u, 0.9 - 0.2 * v + 0.015 * math.sin(u * 6))
        d.body += cloth(d.S, "flag", fn, 6, 4, lambda i, j: "#25222b" if (i + j) % 2 else "#f6f4f0", 0.012, "fabric")
    else:
        d.body.append(d.S.box("flag", c, s + V(0, 0.16, 0.8), (0.012, 0.28, 0.18), cls="fabric"))


@piece("orb", "coin", "star", "carried")
def _held(d, q):
    kind = q["piece"]
    s = d.side + V(0.02, -0.1, 0.25)
    if kind == "coin":
        d.body.append(d.S.cyl("coin", "#ffc83a", s, 0.1, 0.025, rot=(0, math.pi / 2, 0), cls="gold", seg=20))
    elif kind == "star":
        d.body += d.star("heldstar", d.col(q["colour"], "#ffe07a"), s + V(0.02, -0.02, 0.05), 0.16 * (d.f if not d.up else 0.8))
    elif kind == "carried":
        # A helmet under one arm.
        d.body.append(d.ball("carried", d.col(q["colour"]), s + V(0.02, 0, -0.02), 0.15 * (d.f if not d.up else 0.75), (1, 1.05, 0.9), cls="paint", fine=True))
    else:
        d.body.append(d.ball("orb", d.col(q["colour"], "#ff8a2a" if "fire" in q["ctx"] else "#ffd23f"), s, 0.1 * (d.k + 0.3), cls="glow", fine=True))


@piece("shield")
def _shield(d, q):
    """A round shield carried at the side, its face outward."""
    c = d.col(q["colour"], "#c9ced8")
    g = d.f if not d.up else 0.7
    s = d.side + (V(0.07, 0.0, 0.22) if not d.up else V(0.05, 0.02, 0.12))
    rot, out = (0, math.pi / 2, 0), V(1, 0, 0)
    d.body.append(d.S.cyl("shield", c, s, 0.27 * g, 0.04 * g, rot=rot, cls="metal", seg=24))
    d.body.append(d.S.torus("shieldrim", shade(c, 1, 0.7), s, 0.27 * g, 0.022 * g, rot=rot, cls="metal", seg=24, ring=5))
    if "lily" in q["mods"]:
        lc = q["mods"]["lily"] if isinstance(q["mods"]["lily"], str) else "#f6f4f0"
        for i in range(5):
            a = i / 5 * math.tau
            dv = V(0, math.cos(a), math.sin(a))
            d.body.append(d.leaf("lily", lc, s + out * 0.028 * g, s + out * 0.028 * g + dv * 0.15 * g, 0.1 * g, cls="fabric", flat=out))
        d.body.append(d.bit("lilyc", "#ffd23f", s + out * 0.045 * g, 0.035 * g, cls="fabric"))
    else:
        d.body.append(d.bit("boss", shade(c, 1, 0.8), s + out * 0.03 * g, 0.06 * g, cls="metal"))


@piece("drum")
def _drum(d, q):
    c = d.col(q["colour"], "#e5302a")
    g = d.f if not d.up else 0.7
    s = d.side + (V(0.12, 0.0, 0.2) if not d.up else V(0.03, -0.1, 0.1))
    d.body.append(d.S.cyl("drum", c, s, 0.17 * g, 0.2 * g, cls="paint", seg=20))
    for dz in (-0.1, 0.1):
        d.body.append(d.S.torus("drumrim", "#ffc83a", s + V(0, 0, dz * g), 0.17 * g, 0.018 * g, cls="gold", seg=20, ring=5))
    d.body.append(d.S.cyl("drumskin", "#f6f4f0", s + V(0, 0, 0.102 * g), 0.16 * g, 0.006, cls="fabric", seg=20))


@piece("spyglass")
def _spyglass(d, q):
    """A brass telescope in three draws, pointing ahead."""
    c = d.col(q["colour"], "#c8963a")
    g = d.f if not d.up else 0.7
    s = d.side + (V(0.06, -0.1, 0.32) if not d.up else V(0.03, -0.1, 0.1))
    end = s + V(0, -0.5, 0.14) * g
    d.body.append(d.S.tube("spyglass", c, [s, end], lambda t: (0.05 if t < 0.4 else 0.04 if t < 0.72 else 0.03) * g, cls="gold", sides=10, res=6))
    d.body.append(d.bit("spylens", "#cfeaff", end, 0.027 * g, cls="glass"))


@piece("fan")
def _fan(d, q):
    """A folding fan, open, carried at the side."""
    c = d.col(q["colour"], "#e5302a")
    g = d.f if not d.up else 0.7
    # Against a dress of its own colour the folds alternate with gold, or the
    # fan would vanish into it.
    top = d.part("top")
    alt = "#ffd98a" if top and _near(c, d.col(top["colour"]), 0.45) else shade(c, 1, 0.82)
    n = 7
    for sx in ((1, -1) if "fans" in q["ctx"] else (1,)):
        s = d.side + (V(0.1, -0.05, 0.2) if not d.up else V(0.04, -0.06, 0.08))
        s = V(s.x * sx, s.y, s.z)
        for i in range(n):
            a = math.radians(-62 + 124 * i / (n - 1))
            tip = s + V(0.0, math.sin(a) * 0.4, math.cos(a) * 0.4) * g
            d.body.append(d.blade("fan", c if i % 2 == 0 else alt, s, tip, 0.15 * g, cls="fabric", flat=V(1, 0, 0), thick=0.05))
        d.body.append(d.bit("fanpin", "#ffc83a", s, 0.03 * g, cls="gold"))


@piece("leafglider")
def _leafglider(d, q):
    """A big leaf overhead, to glide under: its stem comes down to the pilot."""
    c = d.col(q["colour"], "#5fae3a")
    if d.up:
        base, tip, W = V(0.0, 0.72, d.cr.z - 0.06), V(0.0, -0.22, d.cr.z + 0.3), 0.85
        hold = d.side + V(0, 0, 0.1)
    else:
        z = d.cr.z + 0.34 * d.u
        base, tip, W = V(0, d.B.y + d.bs.y * 1.05, z - 0.5 * d.f), V(0, d.H.y - d.hs.y * 0.9, z), 1.25 * d.w
        hold = d.A.get("top", d.B + V(0, 0, d.bs.z))
    ax = tip - base
    side = V(1, 0, 0)
    up = ax.normalized().cross(side) * -1
    if up.z < 0:
        up = -up

    def fn(u, v):
        w = W / 2 * math.sin(math.pi * min(1.0, max(0.0, v)) ** 0.8) ** 0.75
        x = (u - 0.5) * 2
        return base + ax * v + side * x * w - up * (0.16 * W * x * x) + up * 0.06 * W * math.sin(math.pi * v)
    d.body.append(d.S.sheet("bigleaf", c, fn, 8, 12, 0.012 if d.up else 0.02, cls="fabric"))
    d.body.append(d.S.tube("leafrib", shade(c, 1, 0.75), [fn(0.5, 0.02) + up * 0.01, fn(0.5, 0.5) + up * 0.012, fn(0.5, 0.97) + up * 0.008], 0.012 * (d.f if not d.up else 0.7), cls="fabric", sides=5, res=3))
    d.body.append(d.S.tube("leafstem", shade(c, 1, 0.7), [hold, (hold + base) / 2 + V(0, 0.08, 0), base], 0.016 * (d.f if not d.up else 0.7), cls="fabric", sides=6, res=4))


@piece("gum")
def _gum(d, q):
    # A bubblegum bubble, blown to one side of the smile. On the long upright
    # muzzle it is blown bigger and straight ahead: a small one hanging under
    # the lip reads as a tongue.
    r = (0.13 if not d.up else 0.24) * d.u
    at = d.A["mouth"] + (V(0.09 * d.u, -r * 0.9, -0.02 * d.u) if not d.up else V(0.02 * d.u, -r * 1.0, 0.06 * d.u))
    d.head.append(d.ball("gum", d.col(q["colour"], "#ff8fc0"), at, r, cls="crystal" if d.up else "glass", fine=True))


@piece("pin")
def _pin(d, q):
    # A snowflake pin in the curls.
    rx = d.hatf["rx"]
    d.head += d.star("pin", d.col(q["colour"], "#eaf6ff"), d.hp(0.75, -0.55, 0.75) + d.R @ V(0.06 * rx, -0.1 * rx, 0), 0.26 * rx, cls="paint")


@piece("lotusseat")
def _lotusseat(d, q):
    """A lotus to float on: a pad under the hooves and two rings of petals
    opening round it."""
    c = d.col(q["colour"], "#ff9ec4")
    r = 0.4 if d.up else 0.6 * d.w + 0.12
    o = V(0, 0.02 if d.up else d.B.y, 0.0)
    d.body.append(d.S.cyl("lotuspad", "#5fae3a", o + V(0, 0, 0.015), r * 0.8, 0.03, cls="fabric", seg=18))
    for n, rr, reach, rise, col in ((8, 0.72, 0.62, 0.3, c), (5, 0.5, 0.5, 0.52, mix(c, "#ffffff", 0.3))):
        for i in range(n):
            a = (i + (0.5 if n == 5 else 0.0)) / n * math.tau
            dv = V(math.cos(a), math.sin(a), 0)
            base = o + dv * r * rr + V(0, 0, 0.03)
            tip = base + dv * r * reach + V(0, 0, r * rise)
            d.body.append(d.leaf("lotuspetal", col, base, tip, r * 0.5, cls="fabric", flat=V(0, 0, 1), seg=8, ring=6))


@piece("feather")
def _feather(d, q):
    """A feather stuck in the curls, leaning back."""
    c = d.col(q["colour"], "#b5651d")
    if _near(c, "#f6f4f0", 0.35):
        c = "#b5651d"                 # in a white mane a white feather is lost
    rx = d.hatf["rx"]
    # Leaning well back: under a leaf glider there is little room above.
    base = d.hp(0.45, 0.3, 0.65)
    tip = base + d.R @ V(0.5 * rx, 1.15 * rx, 0.42 * rx)
    d.head.append(d.leaf("feather", c, base, tip, 0.4 * rx, cls="fabric", flat=V(1, 0, 0), seg=8, ring=6))
    d.head.append(d.S.tube("quill", "#fff1dd", [base - (tip - base) * 0.15, tip], 0.018 * rx, cls="fabric", sides=4, res=1))


@piece("butterfly")
def _butterfly(d, q):
    """A glowing butterfly, fluttering by the head."""
    c = d.col(q["colour"], "#ffe07a")
    rx = d.hatf["rx"]
    at = d.hp(1.75, -0.7, 0.55)
    s = 0.42 * rx
    for sx in (-1, 1):
        d.head.append(d.leaf("butterfly", c, at, at + V(sx * s, 0, s * 0.85), s * 0.7, cls="glow", flat=V(0, -1, 0), seg=8, ring=6))
        d.head.append(d.leaf("butterfly", c, at, at + V(sx * s * 0.75, 0, -s * 0.6), s * 0.5, cls="glow", flat=V(0, -1, 0), seg=8, ring=6))
    d.head.append(d.S.tube("butterflybody", "#3a2a4a", [at + V(0, -0.01, -0.3 * s), at + V(0, -0.01, 0.4 * s)], 0.05 * s, cls="plastic", sides=5, res=1))


@piece("lolly")
def _lolly(d, q):
    s = d.side
    d.body.append(d.S.cyl("lollystick", "#f6f4f0", s + V(0, 0, 0.25), 0.012, 0.5, cls="plastic", seg=8))
    d.body.append(d.S.cyl("lolly", "#ff5c9a", s + V(0, -0.02, 0.55), 0.12, 0.03, rot=(math.pi / 2, 0, 0), cls="plastic", seg=20))
    d.body.append(d.S.torus("lollyswirl", "#ffe04d", s + V(0, -0.04, 0.55), 0.07, 0.015, rot=(math.pi / 2, 0, 0), cls="plastic", seg=16, ring=5))


@piece("scroll")
def _scroll(d, q):
    s = d.side
    if "tablet" in q["ctx"]:
        d.body.append(d.S.box("tablet", "#25222b", s + V(0.02, -0.06, 0.26), (0.03, 0.2, 0.28), cls="plastic"))
        d.body.append(d.S.box("screen", "#3fd77a", s + V(0.04, -0.06, 0.26), (0.006, 0.16, 0.22), cls="glow"))
    elif "book" in q["ctx"]:
        d.body.append(d.S.box("book", d.col(q["colour"], "#7a3fd0"), s + V(0.02, -0.06, 0.24), (0.07, 0.24, 0.3), cls="leather"))
        d.body.append(d.S.box("pages", "#f2e6c8", s + V(0.02, -0.065, 0.24), (0.05, 0.22, 0.27), cls="fabric"))
    else:
        d.body.append(d.S.cyl("scroll", "#f2e6c8", s + V(0, -0.05, 0.2), 0.04, 0.24, rot=(0, math.pi / 2, 0), cls="fabric", seg=12))


@piece("cup")
def _cup(d, q):
    B, bs = d.B, d.bs
    if d.up:
        d.body.append(d.S.cyl("cup", "#c8a8f0", V(0, 0.02, 0.62), 0.5, 1.2, 0.42, cls="glass", seg=28))
        d.body.append(d.S.cyl("straw", "#ff6fae", V(0.3, 0.1, 1.2), 0.03, 1.5, rot=(0.12, 0.1, 0), cls="plastic", seg=8))
    else:
        d.body.append(d.S.cyl("cup", "#c8a8f0", B + V(0, 0, -bs.z * 0.35), bs.x * 1.12, bs.z * 1.3, bs.x * 1.0, cls="glass", seg=28))
        d.body.append(d.S.cyl("straw", "#ff6fae", B + V(bs.x * 0.5, 0.1, bs.z * 0.9), 0.04, bs.z * 1.6, rot=(0.25, 0.2, 0), cls="plastic", seg=8))


@piece("trophy")
def _trophy(d, q):
    high = "high" in q["ctx"]
    tp = d.side + V(0, -0.05, 0.55 + (0.25 if high else 0.0))
    g = 1.0 if not d.up else 0.8
    d.body.append(d.S.cyl("trophycup", "#ffc83a", tp, 0.06 * g, 0.16 * g, 0.12 * g, cls="gold", seg=18))
    d.body.append(d.S.cyl("trophystem", "#ffc83a", tp + V(0, 0, -0.14) * g, 0.022 * g, 0.12 * g, cls="gold", seg=8))
    d.body.append(d.S.cyl("trophybase", "#ffc83a", tp + V(0, 0, -0.21) * g, 0.07 * g, 0.04 * g, cls="gold", seg=14))
    for s in (-1, 1):
        d.body.append(d.S.torus("trophyear", "#ffc83a", tp + V(s * 0.11, 0, 0.01) * g, 0.045 * g, 0.012 * g, rot=(math.pi / 2, 0, 0), cls="gold", seg=12, ring=5))
    if high and d.up:
        return
    if high:
        d.body.append(d.S.cyl("trophyarm", "#c9ced8", d.side + V(0, -0.05, 0.3), 0.012, 0.6, cls="metal", seg=6))


@piece("umbrella")
def _umbrella(d, q):
    c = d.col(q["colour"], "#ffd23f")
    s = d.side
    if d.up:
        # Held over one shoulder: the canopy behind and above the head.
        top = V(s.x - 0.05, 0.3, 2.5)
        g = 0.72
    else:
        g = 1.0
        top = s + V(0, 0, 1.12)
    ax = (top - s).normalized()
    rot = ax.to_track_quat("Z", "Y").to_euler()
    d.body.append(d.S.cyl("umbrellastick", "#5a3a22", (s + top) / 2, 0.015, (top - s).length, rot=rot, cls="wood", seg=8))
    can = d.S.sphere("umbrella", c, top - ax * 0.12 * g, 1, (0.55 * g, 0.55 * g, 0.26 * g), rot, cls="fabric", seg=24, ring=12)
    d.body.append(cut(can, top - ax * 0.1 * g, ax))
    d.body.append(d.bit("umbrellatip", shade(c, 1, 0.8), top + ax * 0.15 * g, 0.03 * g, cls="fabric"))


@piece("starfish")
def _starfish(d, q):
    # Hugged to the chest: a smiling star.
    c = d.col(q["colour"], "#ff8a6b")
    p, n = d.chest_point(0.1)
    r = 0.2 * (d.f if not d.up else 0.7)
    at = p + n * r * 0.28
    d.body += d.star("starfish", c, at, r, cls="plastic", axis=n)
    for s in (-1, 1):
        d.body.append(d.bit("stareye", "#25222b", at + n * r * 0.42 + V(s * r * 0.16, 0, r * 0.08), r * 0.07, cls="ink"))
    d.body.append(d.S.tube("starsmile", "#25222b", [at + n * r * 0.42 + V(-r * 0.14, 0, -r * 0.1), at + n * r * 0.44 + V(0, 0, -r * 0.17), at + n * r * 0.42 + V(r * 0.14, 0, -r * 0.1)], r * 0.03, cls="ink", sides=5, res=3))


@piece("wheel")
def _wheel(d, q):
    c = d.col(q["colour"], "#d8dde6")
    g = (d.f / 1.3) if not d.up else 0.72
    if d.up:
        cen = d.side + V(0.06, 0.02, 0.02)
    else:
        cen = V(d.side.x + 0.2 * g, d.side.y, 0.3 * g)
    d.body.append(d.S.torus("tyre", "#25222b", cen, 0.24 * g, 0.075 * g, rot=(0, math.pi / 2, 0), cls="rubber", seg=24, ring=8))
    d.body.append(d.S.cyl("rim", c, cen, 0.19 * g, 0.07 * g, rot=(0, math.pi / 2, 0), cls="chrome", seg=20))
    d.body.append(d.bit("hub", shade(c, 1, 0.8), cen + V(0.04 * g, 0, 0), 0.05 * g, cls="chrome"))
    for i in range(5):
        a = i * math.tau / 5
        d.body.append(d.bit("nut", "#9a98a0", cen + V(0.045 * g, math.cos(a) * 0.1 * g, math.sin(a) * 0.1 * g), 0.018 * g, cls="metal"))


@piece("spanner")
def _spanner(d, q):
    # In the chest pocket (upright) or tucked into the clothes at the shoulder.
    g = (d.f / 1.3) if not d.up else 0.62
    if d.up:
        b = V(0.1, -0.2, 1.32)
    else:
        b = d.B + V(d.bs.x * 0.55, -d.bs.y * 0.62, d.bs.z * 0.55)
    hit, n = hit_any([d.A["body"]] + d.over, b + V(0, -2, 0) if d.up else b + V(2, 0, 1), V(0, 1, 0) if d.up else V(-2, 0, -1), 6)
    b = (hit + n * 0.02) if hit else b
    d.body.append(d.S.cyl("spanner", "#c9ced8", b + V(0, 0, 0.1 * g), 0.016 * g, 0.26 * g, cls="chrome", seg=8))
    d.body.append(d.S.torus("spannerhead", "#c9ced8", b + V(0, 0, 0.25 * g), 0.04 * g, 0.016 * g, rot=(math.pi / 2, 0, 0), arc=math.pi * 1.5, cls="chrome", seg=12, ring=5))
    d.body.append(d.S.box("rag", "#e5302a", b + V(-0.07 * g, -0.01, 0.06 * g), (0.07 * g, 0.02, 0.11 * g), rot=(0, 0.2, 0), cls="fabric"))


@piece("toolbox")
def _toolbox(d, q):
    c = d.col(q["colour"], "#e5302a")
    g = (d.f / 1.3) if not d.up else 0.7
    if d.up:
        cen = V(0.5, -0.1, 0.13)
    else:
        cen = V(d.bs.x * 1.25 + 0.1, -0.3 * d.bs.y, 0.15 * g)
    d.body.append(d.S.box("toolbox", c, cen, (0.3 * g, 0.44 * g, 0.26 * g), cls="paint"))
    d.body.append(d.S.torus("boxhandle", "#25222b", cen + V(0, 0, 0.13 * g), 0.07 * g, 0.014 * g, rot=(0, math.pi / 2, 0), arc=math.pi, cls="plastic", seg=12, ring=5))
    if "turbine" in q["ctx"] or "engine" in q["ctx"]:
        # The turbine it carries: a short barrel, a fan in its mouth.
        t = cen + V(0, 0, 0.27 * g)
        d.body.append(d.S.cyl("turbine", "#c9ced8", t, 0.11 * g, 0.36 * g, 0.085 * g, rot=(math.pi / 2, 0, 0), cls="chrome", seg=18))
        d.body.append(d.S.cyl("turbinefan", "#5a6072", t + V(0, -0.185 * g, 0), 0.09 * g, 0.01, rot=(math.pi / 2, 0, 0), cls="metal", seg=14))
        d.body.append(d.bit("turbinecone", "#ffb020", t + V(0, -0.2 * g, 0), 0.035 * g, cls="paint"))


@piece("wrap")
def _wrap(d, q):
    # A roll of holographic wrap, a sheet of it pulled off.
    g = (d.f / 1.3) if not d.up else 0.72
    s = d.side + V(0.03, -0.02, 0.3 if not d.up else 0.1)
    d.body.append(d.S.cyl("wraproll", "#d8dde6", s, 0.06 * g, 0.42 * g, rot=(math.pi / 2, 0, 0), cls="chrome", seg=14))
    tints = ["#ff9fd0", "#bfa8ff", "#9fe0ff", "#b8ffd8", "#fff0a0"]
    fn = lambda u, v: s + V(0.02 * g + 0.34 * g * v, (u - 0.5) * 0.4 * g, 0.06 * g + 0.2 * g * v - 0.12 * g * v * v + 0.02 * g * math.sin(u * 5 + v * 4))
    d.body += cloth(d.S, "wrap", fn, 5, 5, lambda i, j: tints[(i + j) % len(tints)], 0.008, "paint")


# ---------------------------------------------------------------------------
# Hair
# ---------------------------------------------------------------------------
@piece("tuft", "mohawk", "mane", "braid")
def _hair(d, q):
    kind = q["piece"]
    u = d.u
    c = d.col(q["colour"], d.C.get("tuft") or d.wool)
    if kind == "braid":
        # A long plait from behind one ear, over the shoulder and down the front.
        e = d.A["ears"][1]
        b0 = e + V(-0.05, 0.1, -0.03) * u
        if d.up:
            path = [b0, V(0.17, 0.03, 1.61), V(0.165, -0.12, 1.52), V(0.14, -0.2, 1.36)]
        else:
            end = d.B + V(d.bs.x * 0.86, -d.bs.y * 0.5, d.bs.z * 0.25)
            path = [b0, b0 + (end - b0) * 0.45 + V(0.05 * u, 0.04 * u, 0.02 * u), end]
        path = catmull(path, 8)
        r0 = 0.1 * u
        i, t, last = 0, 0.0, None
        run = [0.0]
        for a, b in zip(path, path[1:]):
            run.append(run[-1] + (b - a).length)
        at = lambda x: next((path[k] + (path[k + 1] - path[k]) * ((x - run[k]) / max(1e-6, run[k + 1] - run[k])) for k in range(len(path) - 1) if run[k + 1] >= x), path[-1])
        x = 0.0
        while x < run[-1] and i < 14:
            r = r0 * (1 - 0.35 * x / run[-1])
            last = at(x)
            d.body.append(d.fleece("braid", c, last, r, (1, 1, 0.85)))
            x += r * 1.15
            i += 1
        m = re.search(r"(\w+) ribbon", d.look)
        d.body.append(d.bit("braidtie", COLOURS.get(m.group(1), "#ff8a1f") if m else shade(c, 1, 0.7), at(run[-1] * 0.86), r0 * 0.74, cls="fabric"))
        return
    if d.hat in ("cap", "beanie", "bucket", "flightcap", "helmet", "hood", "widehat", "cone", "tricorn"):
        return
    if kind in ("mohawk", "mane"):
        for i in range(5):
            p = d.hp(0, -0.55 + 0.4 * i, 0.72 - 0.06 * abs(i - 1.5)) + d.up_axis() * (0.06 * u)
            d.head.append(d.fleece("mane", c, p, (0.17 if kind == "mohawk" else 0.15) * u, (0.7, 1, 1.25) if kind == "mohawk" else (1, 1, 1)))
    elif "quiff" in q["clause"]:
        # A quiff: one curl swept up and forward over the brow.
        for b, t, r in ((-0.72, 0.86, 0.16), (-0.9, 1.02, 0.13), (-1.02, 1.2, 0.1)):
            d.head.append(d.fleece("quiff", c, d.hp(0.05, b, t), r * u))
    else:
        d.head.append(d.fleece("topknot", c, d.cr + V(0, 0.02, 0.1) * u, 0.2 * u))


@piece("flower", "bow")
def _ear_piece(d, q):
    u = d.u
    if q["piece"] == "bow":
        c = d.col(q["colour"])
        cen = d.A["ears"][1] + V(-0.08, 0.0, 0.2) * u
        for s in (-1, 1):
            d.head.append(d.ball("bowloop", c, cen + V(s * 0.13, 0, 0.02) * u, 1, (0.14 * u, 0.06 * u, 0.1 * u), (0, s * 0.3, 0), cls="fabric"))
        d.head.append(d.bit("bowknot", shade(c, 1, 0.85), cen + V(0, -0.02 * u, 0), 0.055 * u, cls="fabric"))
        return
    blossom = "blossom" in q["ctx"]
    c = d.col("#ffb0d0" if blossom else q["colour"], "#ff6fae")
    e = d.A["ears"][1]
    cen = e + V(-0.1, -0.08, 0.14) * u
    out = (cen - d.H)
    out = V(out.x, out.y * 0.6 - 0.25 * u, out.z).normalized()
    e1 = out.cross(V(0, 0, 1)).normalized()
    e2 = e1.cross(out)
    for i in range(5):
        a = i / 5 * math.tau
        dv = e1 * math.cos(a) + e2 * math.sin(a)
        d.head.append(d.leaf("petal", c, cen, cen + dv * 0.15 * u + out * 0.02 * u, 0.12 * u, cls="fabric", flat=out))
    d.head.append(d.bit("flowerc", "#ffd23f", cen + out * 0.035 * u, 0.05 * u, cls="fabric"))


# ---------------------------------------------------------------------------
# In the air around
# ---------------------------------------------------------------------------
@piece("sparks", "bubbles", "confetti", "pixels", "drops", "lights", "planets")
def _air(d, q):
    kind = q["piece"]
    ctx = q["ctx"]
    u = d.u
    rx = d.hatf["rx"]
    rnd = d.rnd
    # Small things floating round the head (a few: they are part of the model).
    spots = [d.cr + V(rnd.uniform(-1.5, 1.5) * rx, rnd.uniform(-0.3, 0.9) * rx, rnd.uniform(0.15, 1.1) * rx) for _ in range(7)]
    if kind == "bubbles":
        for i, p in enumerate(spots[:5]):
            d.head.append(d.ball("bubble", "#cfeaff", p, (0.07 + 0.05 * (i % 3)) * u, cls="glass"))
    elif kind == "confetti" and "petal" in ctx:
        c = d.col(q["colour"], "#ff9fc0")
        for i, p in enumerate(spots):
            d.head.append(d.S.sphere("petal", c if i % 2 else shade(c, 1, 1.12), p, 1, (0.06 * u, 0.012, 0.04 * u), (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3)), cls="fabric", seg=8, ring=6))
    elif kind == "confetti":
        for i, p in enumerate(spots):
            d.head.append(d.S.box("confetti", RAINBOW[i % 6], p, (0.07 * u, 0.012, 0.045 * u), rot=(rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3)), cls="paint", bevel=0))
    elif kind == "pixels":
        # A trail of pixels behind: cubes, smaller as they fall back.
        b = d.A["back"] + (V(0, 0.2, 0.2) if not d.up else V(0, 0.12, 0.1))
        for i in range(6):
            sz = (0.1 - 0.012 * i) * (d.f if not d.up else 0.6)
            p = b + V(rnd.uniform(-0.25, 0.25), 0.16 * i + 0.1, rnd.uniform(-0.05, 0.3)) * (d.f if not d.up else 0.6)
            d.body.append(d.S.box("pixel", "#9fe8ff" if i % 2 else "#3fa8ff", p, (sz, sz, sz), cls="glow", bevel=0))
    elif kind == "drops":
        c = d.col(q["colour"], "#5aa8f0")
        for p in spots[:5]:
            d.head.append(d.bit("drop", c, p, 0.05 * u, (1, 1, 1.25), cls="glass"))
            d.head.append(d.S.cyl("droptip", c, p + V(0, 0, 0.075 * u), 0.036 * u, 0.07 * u, 0.003, cls="glass", seg=8))
    elif kind == "planets":
        # Three small worlds in orbit round the head, one of them ringed.
        for i, (col, r) in enumerate((("#ff9a4a", 0.085), ("#6ab8ff", 0.065), ("#e88ad8", 0.05))):
            a = 0.6 + i * 2.2
            p = d.cr + V(math.cos(a) * 1.75 * rx, math.sin(a) * 0.9 * rx + 0.2 * rx, (0.15 + 0.4 * i) * rx)
            d.head.append(d.ball("planet", col, p, r * u, cls="paint"))
            if i == 0:
                d.head.append(d.S.torus("planetring", "#ffe0a0", p, r * u * 1.6, r * u * 0.12, rot=(1.2, 0.3, 0), scale=(1, 1, 0.3), cls="paint", seg=16, ring=4))
    elif kind == "lights":
        b = d.A["tail"] + (V(0, 0.3, 0.1) * d.f if not d.up else V(0, 0.2, 0.1))
        for i in range(5):
            p = b + V(rnd.uniform(-0.3, 0.3), 0.14 * i + 0.15, rnd.uniform(-0.1, 0.35)) * (d.f if not d.up else 0.6)
            d.body.append(d.bit("light", "#fff2a0", p, (0.045 - 0.005 * i) * (d.f if not d.up else 0.7), cls="glow"))
    else:
        fire = "fiery" in ctx or "fire" in ctx
        sand = "sand" in ctx
        c = d.col(q["colour"], "#ff8a2a" if fire else "#fff1a8")
        if "swirl" in ctx:
            # A swirl in the air beside the pilot.
            g = d.f / 1.3 if not d.up else 0.62
            cen = d.cr + (V(0.0, 0.3 * rx, 2.2 * rx) if "overhead" in ctx else V(-1.9 * rx, 0.6 * rx, 0.1 * rx))
            pts = [cen + V(math.cos(i * 0.95) * (0.03 + 0.021 * i), 0.012 * i, math.sin(i * 0.95) * (0.03 + 0.021 * i)) * g for i in range(14)]
            d.body.append(d.S.tube("swirl", c, pts, lambda t: (0.008 + 0.022 * math.sin(math.pi * min(1.0, t * 1.15))) * g, cls="glow" if not sand else "paint", sides=5, res=3))
            return
        for p in spots[:6]:
            d.head.append(d.bit("spark", c, p, 0.045 * u, cls="glow"))


def _wool2(d):
    """Two-tone fleece: curls of the second colour through the first."""
    c = d.C["wool2"]
    f = d.f if not d.up else 0.55
    for pt, n in d.on_wool(9, -0.15):
        d.body.append(d.fleece("curl", c, pt + n * 0.01, d.rnd.uniform(0.1, 0.14) * f, (1, 1, 0.8)))


def _strip_hidden(d):
    """Take away what the clothes cover: fleece nobody will see, and the curls
    drawn on it. Fleece within two rings of a hem stays, so no hole can show
    at a cuff or under a hanging edge."""
    cover = [o for o in d.over if o is not None and o.type == "MESH" and tris(o) >= 60]
    if not cover:
        return
    wool = d.A["body"]
    freeze(wool)
    bm = bmesh.new()
    bm.from_mesh(wool.data)
    bm.normal_update()
    hid = []
    for v in bm.verts:
        hit, _ = hit_any(cover, v.co + v.normal * 0.003, v.normal, 0.12)
        hid.append(hit is not None)
    for _ in range(2):
        nxt = list(hid)
        for v in bm.verts:
            if hid[v.index] and not all(hid[e.other_vert(v).index] for e in v.link_edges):
                nxt[v.index] = False
        hid = nxt
    faces = [f for f in bm.faces if all(hid[v.index] for v in f.verts)]
    if faces:
        bmesh.ops.delete(bm, geom=faces, context="FACES")
        bm.to_mesh(wool.data)
        wool.data.update()
    bm.free()
    axis = (lambda c: V(0, 0.02, c.z)) if d.up else (lambda c: V(0, c.y, d.B.z))
    keep = []
    for o in d.body:
        if o is not None and o is not wool and o not in cover and o.name.split(".")[0] == "curl":
            mw = world_matrix(o)
            c = sum((mw @ v.co for v in o.data.vertices), Vector()) / max(1, len(o.data.vertices))
            n = (c - axis(c)).normalized()
            hit, _ = hit_any(cover, c + n * 0.5, -n, 0.495)
            if hit is not None:
                bpy.data.objects.remove(o, do_unlink=True)
                continue
        keep.append(o)
    d.body[:] = keep


# The triangles a pilot may have in each universe (run.py's budgets), and how
# far its fleece may be thinned to stay inside them.
BUDGET = {"cartoon": 16000, "hand": 16000, "real": 24000}
FLOOR = {"cartoon": 4200, "hand": 3400, "real": 7600}


def dress(S, A, C, P, style):
    d = Dresser(S, A, C, P, style)
    # Hats first (goggles pushed up need to know what they sit on), clothes
    # before what is worn over them.
    order = {"pants": 1, "top": 1, "skirt": 1, "apron": 2, "cape": 2, "sash": 3, "satchel": 3}
    hats = [q for q in d.parts if q["piece"] in HATS or q["piece"] in ("visor", "headband", "weldmask")]
    rest = [q for q in d.parts if q not in hats]
    rest.sort(key=lambda q: order.get(q["piece"], 5 if q["piece"] not in ("pendant", "bowtie", "bell", "starfish", "spanner", "chain") else 6))
    if C.get("wool2"):
        _wool2(d)
    count = lambda: sum(tris(o) for o in P["head"] + P["body"] + [o for part in P.get("parts", {}).values() for o in part["objs"]] if o is not None)
    log = []
    for q in hats + rest:
        fn = PIECE.get(q["piece"])
        if fn:
            n0 = count() if TRIS else 0
            fn(d, q)
            if TRIS:
                log.append(f"{q['piece']} {count() - n0}")
    n0 = count() if TRIS else 0
    _strip_hidden(d)
    # Over the universe's budget (run.py thins body and head alike past it):
    # take what can be spared from the fleece first, so the face keeps its shape.
    spare = count() - BUDGET[style]
    fleece = A["body"]
    shaved = 0
    if spare > 0 and tris(fleece) > FLOOR[style]:
        t0 = tris(fleece)
        decimate(fleece, max(FLOOR[style], t0 - spare))
        shaved = t0 - tris(fleece)
    if TRIS:
        print("[tris]", C["id"], style, " ".join(log), "hidden", count() + shaved - n0, "shaved", -shaved, flush=True)
    A["over"] = A.get("over", []) + d.over
    return [q["piece"] for q in d.parts]
