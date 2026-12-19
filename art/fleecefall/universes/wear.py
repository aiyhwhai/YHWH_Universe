# What the roster's pilots wear: one builder per piece parts.py can read from
# a look, placed from the body builder's anchors with the universe's own kit.
#
# Three bodies wear the same pieces: CartoonSheep's chibi and Hand of YHWH's
# anime sheep walk on four legs, The Real Sheep stands upright with arms. So a piece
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
        d.wob = None                 # how the last cloth sewn wobbles (Hand of YHWH)
        d.tip = None                 # the wet end of a giant brush, for the stroke it has just made
        d.mouth_open = False         # whether a piece has opened the mouth (a laugh, a tongue out)
        d.mouth_wide = 1.0           # how wide it was opened, against a laugh
        d.ruff = []                  # the balls of a ruff the look names (not the upright body's own woolly collar)
        d.hard = False               # whether the body is a hard shell in place of the fleece (a robot's)
        d.shell = None               # upright: that shell's half-widths (across, front to back) at a height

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
        """A ball of wool: a puff for the chibi, a burst of pointed locks for
        the anime sheep, a lump of locks for the real sheep."""
        # A small puff (a fringe under a hat) needs fewer faces than a beard's;
        # so does one of many (lean).
        small = r < 0.34 * d.hatf["rx"]
        if d.style == "hand":
            # Drawn wool breaks into points.
            return d.S.burst(name, colour, loc, r, scale, fine=not small and not lean, turn=d.rnd.random() * math.tau)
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

    def sparkle(d, name, colour, c, r, axis=None, cls="glow", across=0.62, turn=0.0):
        """A four-pointed star facing along axis, its upright ray the longer:
        a glint of light."""
        a = (axis or V(0, -1, 0)).normalized()
        e1 = a.cross(V(0, 0, 1))
        e1 = e1.normalized() if e1.length > 1e-4 else V(1, 0, 0)
        e2 = e1.cross(a)
        if turn:
            e1, e2 = e1 * math.cos(turn) + e2 * math.sin(turn), e2 * math.cos(turn) - e1 * math.sin(turn)
        bm = bmesh.new()
        c = Vector(c)
        front, back = bm.verts.new(c + a * r * 0.16), bm.verts.new(c - a * r * 0.16)
        rim = []
        for i in range(8):
            ang = math.pi / 2 + i * math.tau / 8
            rr = r * (0.2 if i % 2 else (1.0 if i % 4 == 0 else across))
            rim.append(bm.verts.new(c + (e1 * math.cos(ang) + e2 * math.sin(ang)) * rr))
        for i in range(8):
            bm.faces.new((front, rim[i], rim[(i + 1) % 8]))
            bm.faces.new((back, rim[(i + 1) % 8], rim[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return [d.S.finish(mesh_obj(d.S._name(name), bm, d.S.material(colour, cls), smooth=False), cls)]

    def _flat(d, name, colour, cls, rings, c, axis, turn, thick):
        """A flat shape facing along axis, cut from rings of (x, y) points
        that share their first and last point (a crescent) or close on
        themselves (a flower's outline round its middle)."""
        a = axis.normalized()
        e1 = a.cross(V(0, 0, 1))
        e1 = e1.normalized() if e1.length > 1e-4 else V(1, 0, 0)
        e2 = e1.cross(a)
        if turn:
            e1, e2 = e1 * math.cos(turn) + e2 * math.sin(turn), e2 * math.cos(turn) - e1 * math.sin(turn)
        bm = bmesh.new()
        c = Vector(c)
        outer, inner = ([bm.verts.new(c + e1 * x + e2 * y) for x, y in ring] for ring in rings)
        n = len(outer)
        for i in range(n - 1):
            vs = [outer[i], outer[i + 1], inner[i + 1], inner[i]]
            vs = [v for k, v in enumerate(vs) if v not in vs[:k]]
            if len(vs) >= 3:
                try:
                    bm.faces.new(vs)
                except ValueError:
                    pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        o = mesh_obj(d.S._name(name), bm, d.S.material(colour, cls), smooth=False)
        mod(o, "SOLIDIFY", thickness=thick, offset=0.0)
        apply(o)
        return d.S.finish(o, cls, 0.5)

    def crescent(d, name, colour, c, r, axis, turn=0.0, cls="glow"):
        """A crescent moon lying flat, facing along axis."""
        n, th, k = 9, 0.9, 0.4
        r2 = math.hypot(math.cos(th) - k, math.sin(th))
        th2 = math.atan2(math.sin(th), math.cos(th) - k)
        outer = [(r * math.cos(t), r * math.sin(t)) for t in (th + (math.tau - 2 * th) * i / (n - 1) for i in range(n))]
        inner = [(r * (k + r2 * math.cos(t)), r * r2 * math.sin(t)) for t in (th2 + (math.tau - 2 * th2) * i / (n - 1) for i in range(n))]
        inner[0], inner[-1] = outer[0], outer[-1]
        return d._flat(name, colour, cls, (outer, inner), c, axis, turn, r * 0.16)

    def rosette(d, name, colour, c, r, axis, petals=5, cls="paint"):
        """A flat flower of round petals, facing along axis."""
        n = petals * 4
        outer = []
        for i in range(n + 1):
            k = i % 4
            rr = r * (0.52 if k == 0 else (0.93 if k in (1, 3) else 1.0))
            t = math.pi / 2 + i * math.tau / n
            outer.append((rr * math.cos(t), rr * math.sin(t)))
        inner = [(0.0, 0.0)] * (n + 1)
        return d._flat(name, colour, cls, (outer, inner), c, axis, 0.0, r * 0.14)

    def heart(d, name, colour, c, r, axis, cls="paint", turn=0.0, thick=0.16):
        """A flat heart r to each side of c, facing along axis."""
        n = 24
        outer = []
        for i in range(n + 1):
            t = i * math.tau / n
            outer.append((r * math.sin(t) ** 3, r * ((13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16 + 0.15)))
        inner = [(0.0, 0.0)] * (n + 1)
        return d._flat(name, colour, cls, (outer, inner), c, axis, turn, r * thick)

    def bolt(d, name, colour, c, h, axis, cls="paint"):
        """A bolt of lightning h tall, cut flat and lying on a surface whose
        way out is axis: down to the left, a step back, down to its point."""
        a = axis.normalized()
        z = V(0, 0, 1) - a * a.z
        z = z.normalized() if z.length > 1e-4 else V(0, 1, 0)
        x = a.cross(z) * -1
        bm = bmesh.new()
        c = Vector(c)
        bm.faces.new([bm.verts.new(c + x * (px * h) + z * (pz * h)) for px, pz in ((0.16, 0.5), (-0.24, -0.06), (-0.03, -0.06), (-0.17, -0.5), (0.25, 0.08), (0.04, 0.08), (0.3, 0.5))])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        o = mesh_obj(d.S._name(name), bm, d.S.material(colour, cls), smooth=False)
        mod(o, "SOLIDIFY", thickness=h * 0.07, offset=0.0)
        apply(o)
        return d.S.finish(o, cls, 0.5)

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

    def face_at(d, x, z):
        """The face's front surface at (x, z), and its normal there."""
        p, n = hit_any(d.faces, (x, d.H.y - 3, z), (0, 1, 0), 6)
        if p is None:
            return V(x, d.A["fy"], z), V(0, -1, 0)
        return p, n

    def lie(d, n, turn=0.0):
        """How a flat thing lies on a surface whose normal is n: its thin
        side (local y) into the surface, its length (local z) up it, turned
        by `turn` on the surface."""
        z = V(0, 0, 1) - n * n.z
        z = z.normalized() if z.length > 1e-4 else V(0, 1, 0)
        x = n.cross(z) * -1
        return (Matrix((x, -n, z)).transposed() @ Matrix.Rotation(turn, 3, "Y")).to_euler()

    def face_patch(d, name, colour, axis, au, av=None, cls="skin"):
        """A marking on the face: the face's own shape a hair larger, cut to
        the part within au (sideways) and av (up and down) of axis; with no
        av, to a round patch of half-angle au."""
        c, r, rot = d.A["face"]
        k = {"cartoon": 1.018, "hand": 1.02, "real": 1.03}[d.style]
        if d.style == "hand":
            # Hand of YHWH's face narrows to the chin, so its markings are that
            # very shape: a true ellipsoid would stand off it there.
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

    def limbs(d, colour, arms="long", legs=None, cuff=None, cls="fabric", bands=None):
        """Sleeves and trouser legs for a garment. Upright: arms 'long',
        'short' or None, legs 'long', 'short' or None. On four legs the front
        pair wear the sleeves and the back pair the trousers. `bands`: colours
        of the stripes round each sleeve, above its cuff."""
        cuff = cuff or shade(colour, 1, 0.82)

        def stripe(path, r, w):
            # A band of each colour round a sleeve, from the cuff up.
            run = [0.0]
            for a, b in zip(path, path[1:]):
                run.append(run[-1] + (b - a).length)
            for k, col in enumerate(bands or ()):
                x = run[-1] - w * (2.4 + 2.6 * k)
                for i in range(len(path) - 1):
                    if run[i + 1] >= x >= run[i]:
                        dv = (path[i + 1] - path[i]).normalized()
                        at = path[i] + dv * (x - run[i])
                        d.body.append(d.S.tube("sleeveband", col, [at - dv * w, at + dv * w], r, cls=cls, sides=10, res=1))
                        break
        if d.up:
            for (sho, elb, wri), (c0, _) in zip(d.A["arms"], d.A["torso"][4:6]):
                s = 1 if sho.x > 0 else -1
                pts = [c0 + V(-s * 0.02, 0, 0.03), V(s * 0.3, 0.02, 1.41), V(s * 0.325, 0.025, 1.28), V(s * 0.335, 0.02, 1.2)]
                rad = [0.128, 0.122, 0.115, 0.108]
                if arms == "long":
                    pts += [elb, wri + (elb - wri) * 0.2]
                    rad += [0.082, 0.07]
                if arms:
                    d.sleeve("sleeve", colour, pts, lambda t, rad=rad: rad[min(len(rad) - 1, int(t * (len(rad) - 1) + 0.5))], cls=cls)
                    d.body.append(d.S.torus("cuff", cuff, pts[-1], rad[-1] * 0.98, 0.014, rot=(pts[-1] - pts[-2]).to_track_quat("Z", "Y").to_euler(), cls=cls, seg=14, ring=5))
                    stripe(pts[-2:], rad[-2] + 0.004, 0.016)
            for (kn, an), (c0, r0) in zip(d.A["shins"], d.A["thighs"]):
                if not legs:
                    break
                pts = [c0 + V(0, 0, 0.16), c0, kn + V(0, 0.005, 0.03)]
                rad = [0.15, 0.142, 0.105]
                if legs == "long":
                    pts += [kn + (an - kn) * 0.55, an + V(0, 0, 0.06)]
                    rad += [0.082, 0.072]
                d.sleeve("trouser", colour, pts, lambda t, rad=rad: rad[min(len(rad) - 1, int(t * (len(rad) - 1) + 0.5))], cls=cls, sides=11)
                d.body.append(d.S.torus("cuff", cuff, pts[-1], rad[-1] * 0.98, 0.014, cls=cls, seg=14, ring=5))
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
            d.sleeve("legsleeve", colour, path, rr, cls=cls, sides=10)
            d.body.append(d.S.torus("cuff", cuff, path[-1], rr * 1.0, 0.016 * d.f, rot=(path[-1] - path[-2]).to_track_quat("Z", "Y").to_euler(), cls=cls, seg=14, ring=5))
            if front:
                stripe(path, rr + 0.006, 0.022 * d.f)

    def sew(d, name, fn, nu, nv, colour_at, cls="fabric", to=None):
        objs = cloth(d.S, name, fn, nu, nv, colour_at, d.thick, cls)
        (to if to is not None else d.body).extend(objs)
        d.over.extend(objs)
        d.wob = None                 # no universe wobbles its cloth now; what is sewn onto a cloth would wobble with it
        return objs

    def stamp(d, objs, spots):
        """Where a pattern goes on cloth: each spot is (side, a, b), a ray
        from the front ('f', at x and z), from behind ('b'), from the +x or
        the -x side ('r', 'l', at y and z) or from above ('t', at x and y).
        Gives the point and the way out of the cloth for each ray that lands."""
        rays = {"f": lambda a, b: (V(a, -6, b), V(0, 1, 0)), "b": lambda a, b: (V(a, 6, b), V(0, -1, 0)), "r": lambda a, b: (V(6, a, b), V(-1, 0, 0)),
                "l": lambda a, b: (V(-6, a, b), V(1, 0, 0)), "t": lambda a, b: (V(a, b, 6), V(0, 0, -1))}
        out = []
        for side, a, b in spots:
            o, dv = rays[side](a, b)
            p, n = hit_any(objs, o, dv, 12)
            if p is not None:
                out.append((p, n if n.dot(dv) < 0 else -n))
        return out

    def trim(d, name, colour, pts, r, cls="fabric", flat=None, wob=None):
        """Trimming sewn onto cloth along pts: a cord, or with `flat` (the way
        out of the cloth at each point) a tape of width r lying on it. It
        wobbles with the cloth (wob), not on its own."""
        if flat:
            ps = [Vector(p) for p in pts]
            near = lambda p: flat[min(range(len(ps)), key=lambda k: (ps[k] - p).length_squared)]
            o = ribbon(d.S._name(name), d.S.material(colour, cls), ps, width=r, normal_fn=near, res=1)
        else:
            o = tube(d.S._name(name), d.S.material(colour, cls), pts, r, res=1, sides=5)
        if wob:
            jitter(o, *wob)
        d.body.append(o)
        return o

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
    postal = q["piece"] == "cap" and "postal" in q["clause"].split()
    if q["piece"] == "cap":
        d.head.append(d.dome("cap", c))
        if postal:
            # A postal cap: a wide flat top standing over its band.
            d.head.append(d.S.sphere("captop", c, d.hp(0, 0.04, 0.84), 1, (h["rx"] * 1.26, h["ry"] * 1.26, h["h"] * 0.34), d.hrot(-0.12), cls="fabric", seg=24, ring=10))
            m = re.search(r"([a-z]+) band\b", q["ctx"])
            bc = COLOURS.get(m.group(1)) if m else None
            d.head.append(d.S.torus("capband", bc or dark, d.hp(0, 0, 0.16), h["rx"] * 1.0, 0.085 * h["rx"], rot=d.hrot(), scale=(1, h["ry"] / h["rx"], 1.0),
                                    cls="leather" if m and m.group(1) == "leather" else "fabric", seg=26, ring=6))
        else:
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
        wc = d.col(q["mods"]["wings"] if isinstance(q["mods"]["wings"], str) else None, "#ffc83a")
        if postal:
            # Its badge: a gold button between two small wings, on the front
            # of the cap over the brim.
            fwd, across, rise = d.R @ V(0, -1, 0), d.R @ V(1, 0, 0), d.up_axis()
            bp = d.hp(0, -0.9, 0.48)
            d.head.append(d.S.cyl("capbadge", wc, bp, 0.13 * h["rx"], 0.06 * h["rx"], rot=d.hrot(math.pi / 2), cls="gold", seg=12))
            for s in (-1, 1):
                for i, (dz, L) in enumerate(((0.2, 0.44), (0.07, 0.5), (-0.07, 0.4))):
                    root = bp + across * s * 0.09 * h["rx"] + fwd * 0.012 * h["rx"]
                    tip = root + across * s * L * h["rx"] + rise * dz * h["rx"] - fwd * 0.3 * L * h["rx"]
                    d.head.append(d.leaf("capwing", wc if i != 1 else shade(wc, 1, 0.9), root, tip, 0.16 * h["rx"], cls="gold", flat=fwd, seg=8, ring=6))
        else:
            _hat_wings(d, wc, 0.3)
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
    k = {"cartoon": 1.1, "hand": 1.12, "real": 1.15}[d.style]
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
        tall = "tall" in ctx.split()
        hb = 1.0 if tall else 0.6
        d.head.append(d.S.cyl("chefband", c, at(0, 0, hb / 2), rx * 0.66, hb * rx, rot=rot, cls="fabric", seg=26))
        d.head.append(d.ball("chefpuff", c, at(0, 0, hb + 0.25), 1, (rx * 0.9, rx * 0.9, rx * 0.5), rot, cls="fabric", fine=True))
        if tall:
            # A tall toque: its crown billows out in pleats over the band.
            for i in range(6):
                a = i / 6 * math.tau + 0.3
                d.head.append(d.bit("chefpleat", c, at(math.cos(a) * 0.62, math.sin(a) * 0.62, hb + 0.2), 1, (rx * 0.42, rx * 0.42, rx * 0.4), rot, cls="fabric"))
    elif kind == "cone" and "bent" in ctx and "waffle" not in ctx:
        _wizard_hat(d, q, at, rot, oval)
    elif kind == "cone":
        waffle = "waffle" in ctx
        icing = waffle and "icing" in ctx
        c = d.col(q["colour"], "#d9a05a" if waffle else None)
        hh, br = (1.7, 0.72) if waffle else (2.5, 1.12)
        cat, crot = at, rot
        if icing:
            # Dropped on a scoop of icing, and tipped a little to one side. Where
            # the curls are wider than the scoop and would swallow it (The Real
            # Sheep's cap of wool), it is set down on the middle of them instead.
            curls = [o for o in d.faces if o.name.split(".")[0] in ("tuft", "hair", "forelock")]
            turn8 = [i / 8 * math.tau for i in range(8)]
            ring = lambda r: [(pt - base).dot(up) / rx for pt in (hit_any(curls, at(math.cos(a) * r, math.sin(a) * r, 3.0), -up, 6 * rx)[0] for a in turn8) if pt is not None]
            rim = ring(0.8) if curls else []
            sunk = len(rim) >= 6 and min(rim) > -0.1
            if sunk:
                lo, hi = bounds(curls)
                off = (lo + hi) / 2 - base
                base = base + off - up * off.dot(up)
                rim = ring(0.8) or rim
                base = base + up * rx * max(0.0, sum(rim) / len(rim) + 0.1)
            T = d.R @ Matrix.Rotation(0.24, 3, "Y")
            cat, crot = (lambda a, b, t: base + T @ V(a * rx, b * rx, (t + 0.1) * rx)), T.to_euler()
        d.head.append(d.S.cyl("cone", c, cat(0, 0, hh / 2), rx * br, hh * rx, 0.02 * rx, rot=crot, scale=(1, 1, 1) if waffle else oval, cls="fabric", seg=26))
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
        elif icing:
            # The waffle's grid: two lines winding up the cone, one each way.
            for turn in (1, -1):
                pts = [cat(math.cos(turn * t * 5.2) * br * (1 - t / hh), math.sin(turn * t * 5.2) * br * (1 - t / hh), t) for t in (0.08 + 1.5 * i / 17 for i in range(18))]
                d.head.append(d.S.band("waffle", shade(c, 1, 0.74), pts, 0.03 * rx, cls="fabric", sides=4))
            # The icing: a dollop on the curls that runs down them in drips.
            ic = "#fff8f0"
            dome = d.S.sphere("icing", ic, at(0, 0, 0.02), 1, (rx * 0.86, rx * 0.86, rx * 0.42), rot, cls="paint", seg=20, ring=10)
            d.head.append(cut(dome, at(0, 0, -0.1), up))
            def laid(pt, a):
                # Over curls that are wider than the scoop a drip runs down the
                # outside of them, not through them.
                out = d.R @ V(math.cos(a), math.sin(a), 0)
                hit = hit_any(curls, pt + out * 0.6 * rx, -out, 0.6 * rx)[0]
                return pt if hit is None else hit + out * 0.03 * rx
            for a, L in ((0.3, 0.42), (1.25, 0.2), (2.1, 0.5), (3.0, 0.26), (3.9, 0.44), (4.75, 0.22), (5.6, 0.36)):
                top, end = at(math.cos(a) * 0.7, math.sin(a) * 0.7, 0.0), at(math.cos(a) * 0.9, math.sin(a) * 0.9, -0.12 - L)
                path = [top] + [laid(top.lerp(end, t), a) for t in (0.3, 0.55, 0.8, 1.0)] if sunk else [top, (top + end) / 2 + up * 0.04 * rx, end]
                d.head.append(d.S.tube("drip", ic, path, lambda t: (0.1 + 0.04 * t) * rx, cls="paint", sides=6, res=3))
                # Each ends in a bead, as icing does.
                d.head.append(d.S.sphere("drip", ic, path[-1], 0.155 * rx, cls="paint", seg=8, ring=5))
            if "sprinkles" in q["mods"]:
                for k in range(9):
                    a, el = k * 2.4 + 0.4, 0.3 + 0.28 * (k % 3)
                    dv = V(math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))
                    p = at(dv.x * 0.86, dv.y * 0.86, 0.02 + dv.z * 0.42)
                    n = (d.R @ V(dv.x / 0.86, dv.y / 0.86, dv.z / 0.42)).normalized()
                    lie = n.cross(V(math.sin(k * 1.9), math.cos(k * 1.9), 0.3))
                    d.head.append(d.S.cyl("sprinkle", RAINBOW[k % 6], p + n * 0.012 * rx, 0.028 * rx, 0.13 * rx, rot=lie.to_track_quat("Z", "Y").to_euler(), cls="plastic", seg=6))
        else:
            for t in (0.3, 0.6, 0.9, 1.2):
                d.head.append(d.S.torus("waffle", shade(c, 1, 0.78), at(0, 0, t), rx * 0.72 * (1 - t / hh) * 1.01, 0.025 * rx, rot=rot, cls="fabric", seg=20, ring=5))
    elif kind == "widehat":
        # A ranger's hat: a crown over the skull, a wide flat brim at the brow.
        c = d.col(q["colour"], "#8a6a3a")
        d.head.append(d.dome("hatcrown", c, 1.0, 1.0, 1.14))
        d.head.append(d.S.cyl("hatbrim", c, d.hp(0, 0, 0.03), rx * 1.62, 0.06 * rx, rot=rot, scale=oval, cls="fabric", seg=30))
        d.head.append(d.S.torus("hatband", shade(c, 1, 0.6), d.hp(0, 0, 0.14), rx * 0.97, 0.075 * rx, rot=rot, scale=(1, oval[1], 0.9), cls="fabric", seg=26, ring=6))
        if "buckle" in q["mods"]:
            # A buckle on the band, at the front.
            bk = d.hp(0, -0.97, 0.14) + d.R @ V(0, -0.085 * rx, 0)
            d.head.append(d.S.box("buckle", "#ffc83a", bk, (0.3 * rx, 0.05 * rx, 0.24 * rx), rot, cls="gold"))
            d.head.append(d.S.box("buckleeye", shade(c, 1, 0.45), bk + d.R @ V(0, -0.012 * rx, 0), (0.15 * rx, 0.05 * rx, 0.11 * rx), rot, cls="fabric", bevel=0))
        if "sprig" in ctx or "feather" in ctx:
            d.head.append(d.leaf("sprig", "#5fae3a", d.hp(0.9, 0.1, 0.2), d.hp(1.2, 0.35, 1.5), 0.34 * rx))
        d.fringe()
    elif kind == "tricorn":
        c = d.col(q["colour"], "#2e2730")
        d.head.append(d.dome("hatcrown", c, 1.0, 1.0, 1.1))
        # Three brims turned up into a triangle, one corner pointing forward:
        # a flap along each side.
        bound = re.search(r"bound in ([a-z]+)", ctx)
        bound = bound and COLOURS.get(bound.group(1))
        for a in (math.pi / 2, -math.pi / 6, math.pi * 7 / 6):
            Rf = d.R @ Matrix.Rotation(a + math.pi / 2, 3, "Z")
            cen = d.hp(math.cos(a) * 0.95, math.sin(a) * 0.95, 0.3)
            d.head.append(d.ball("hatflap", c, cen, 1, (rx * 1.5, rx * 0.17, rx * 0.4), Rf.to_euler(), cls="fabric"))
            if bound:
                # Its edge bound in braid.
                edge = [cen + Rf @ V(rx * 1.5 * math.cos(t), 0, rx * 0.4 * math.sin(t)) for t in (math.pi * (0.08 + 0.84 * i / 8) for i in range(9))]
                d.head.append(d.S.band("hatbinding", bound, edge, 0.05 * rx, cls="gold" if bound == "#ffc83a" else "fabric", sides=5))
        m = re.search(r"(\w+) plume", ctx)
        d.head.append(d.leaf("plume", d.col(COLOURS.get(m.group(1)) if m else None, "#e5302a"), d.hp(0.7, 0.3, 0.5), d.hp(1.15, 0.8, 2.0), 0.45 * rx, cls="fabric"))
        d.fringe()
    elif kind == "shako":
        c = d.col(q["colour"], "#25222b")
        d.head.append(d.S.cyl("shako", c, at(0, 0, 0.55), rx * 0.6, 1.1 * rx, rx * 0.66, rot=rot, cls="fabric", seg=26))
        d.head.append(d.S.cyl("shakoband", "#ffc83a", at(0, 0, 0.14), rx * 0.62, 0.14 * rx, rot=rot, cls="gold", seg=26))
        d.head.append(d.S.cyl("peak", "#25222b", at(0, -0.62, 0.06), rx * 0.48, 0.05 * rx, rot=d.hrot(-0.2), scale=(1, 0.7, 1), cls="plastic", seg=18))
        m = re.search(r"([a-z]+) plume", d.look)
        pc = COLOURS.get(m.group(1)) if m else None
        if pc == "rainbow":
            # A fan of feathers, one of each colour, leaning back from the crown.
            root = at(0, -0.25, 1.0)
            for i in range(6):
                a = math.radians(-56 + 112 * i / 5)
                tip = at(math.sin(a) * 1.05, 0.2 + 0.12 * abs(i - 2.5), 1.1 + 1.1 * math.cos(a * 0.85))
                d.head.append(d.leaf("plume", RAINBOW[i], root, tip, 0.36 * rx, cls="fabric", flat=d.R @ V(0, -1, 0.3), seg=8, ring=6))
            d.head.append(d.bit("plumeroot", "#ffc83a", root + up * 0.05 * rx, 0.14 * rx, cls="gold"))
        else:
            d.head.append(d.fleece("plume", d.col(pc, "#f6f4f0"), at(0, -0.3, 1.4), 0.28 * rx, (1, 1, 1.5)))
        if "gold cord" in d.look:
            # A cord looped across the front, and a badge over the peak.
            pts = [at(math.sin(a) * 0.67, -math.cos(a) * 0.67, 0.98 - 0.5 * math.cos(a) ** 2) for a in (-1.3, -0.85, -0.42, 0.0, 0.42, 0.85, 1.3)]
            d.head.append(d.S.tube("shakocord", "#ffc83a", pts, 0.032 * rx, cls="gold", sides=5, res=2))
            d.head += d.star("shakobadge", "#ffd23f", at(0, -0.68, 0.72), 0.17 * rx, cls="gold", axis=d.R @ V(0, -1, 0))
    d.hat, d.hat_top = kind, 0.4


def _wizard_hat(d, q, at, rot, oval):
    """A wizard's hat gone soft with age: a wide brim, a tall crown that
    bends over to one side, moons on it, a gem on its band, tassels from
    its tip."""
    rx = d.hatf["rx"]
    c = d.col(q["colour"])
    d.head.append(d.S.cyl("conebrim", shade(c, 1, 0.85), at(0, 0, 0.04), rx * 1.8, 0.07 * rx, rot=rot, scale=oval, cls="fabric", seg=28))
    path = [at(0, 0, 0.0), at(0, 0.02, 0.72), at(-0.1, 0.1, 1.42), at(-0.48, 0.2, 1.92), at(-0.98, 0.26, 1.92), at(-1.28, 0.26, 1.62)]
    cone = d.S.tube("cone", c, path, lambda t: rx * (1.0 * (1 - t) ** 1.15 + 0.04), cls="fabric", sides=12, res=4)
    d.head.append(cone)
    band = "#b5651d"
    d.head.append(d.S.torus("hatband", band, at(0, 0, 0.17), rx * 0.99, 0.075 * rx, rot=rot, scale=(1, 1, 0.9), cls="leather", seg=26, ring=6))
    if re.search(r"\bgem\b", d.look):
        gp = at(0, -1.06, 0.17)
        d.head.append(d.S.cyl("gemset", "#ffc83a", gp, 0.15 * rx, 0.05 * rx, rot=d.hrot(math.pi / 2), cls="gold", seg=10))
        d.head.append(d.bit("gem", "#30d0c8", gp + d.R @ V(0, -0.025 * rx, 0), 0.105 * rx, (1, 0.6, 1), cls="crystal"))
    # Moons where the crown shows them (stars, when the look names no moons).
    moons = "moons" in q["mods"]
    back, side = d.R @ V(0, 1, 0), d.R @ V(1, 0, 0)
    for i, (o, dv) in enumerate(((at(0.22, -5, 0.62), back), (at(-0.3, -5, 1.2), back), (at(5, 0.1, 0.95), -side), (at(-5, -0.1, 0.55), side), (at(0.1, 5, 1.0), -back))):
        hit, n = hit_any([cone], o, dv, 12)
        if hit is None:
            continue
        n = n if n.dot(dv) < 0 else -n
        if moons and i != 3:
            d.head.append(d.crescent("hatmoon", "#ffd23f", hit + n * 0.022 * rx, 0.2 * rx, n, turn=0.6 + 0.9 * i, cls="gold"))
        else:
            d.head += d.star("hatstar", "#ffe07a", hit + n * 0.04 * rx, 0.13 * rx, cls="gold", axis=n)
    if "tassel" in d.look:
        tip = path[-1]
        for k, (dx, L) in enumerate(((0.0, 0.42), (0.1, 0.27))):
            end = tip + d.R @ V(dx * rx, 0, -L * rx)
            d.head.append(d.S.tube("tasselcord", "#ffc83a", [tip, (tip + end) / 2 + d.R @ V(dx * 0.6 * rx, 0, 0), end], 0.016 * rx, cls="gold", sides=5, res=2))
            d.head.append(d.S.cyl("tassel", "#ffc83a", end + d.R @ V(0, 0, -0.1 * rx), 0.06 * rx, 0.2 * rx, 0.025 * rx, rot=rot, cls="gold", seg=8))
    d.fringe()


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
    halo = q["mods"].get("halo")
    for i in range(6):
        a = i / 6 * math.tau + math.pi / 2
        p = at(math.cos(a) * k, math.sin(a) * k * (h["ry"] / rx if wide else 1), 0.44)
        d.head.append(d.S.cyl("crownpt", c, p, 0.1 * rx, 0.3 * rx, 0.008, rot=d.hrot(), cls="gold", seg=8))
        if star and not halo:
            d.head.append(d.bit("crownstar", "#fff1a8", p + up * 0.17 * rx, 0.055 * rx, cls="glow"))
    if halo:
        # A star shining in a ring, standing over the middle of the crown.
        hc = halo if isinstance(halo, str) else c
        R = 0.4 * rx
        lift = max(0.66 * rx, (d.cr - base).dot(up) + 0.12 * rx)       # clear of the curls inside the crown
        cen = base + up * (lift + R)
        d.head.append(d.S.cyl("crownstem", c, base + up * (0.3 * rx + lift) / 2, 0.05 * rx, lift - 0.26 * rx, rot=d.hrot(), cls=cls, seg=8))
        d.head.append(d.S.torus("crownhalo", hc, cen, R, 0.045 * rx, rot=d.hrot(math.pi / 2), cls="gold" if hc == "#ffc83a" else "glow", seg=24, ring=6))
        if star:
            d.head += d.sparkle("crownstar", "#fff6c8", cen, R * 0.88, d.R @ V(0, -1, 0))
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
        m = re.search(r"([a-z]+) rings", q["ctx"])
        if m and m.group(1) in COLOURS:
            # A ring of another colour on each cup's face.
            d.head.append(d.S.torus("phonering", COLOURS[m.group(1)], p + V(s * (0.055 * d.u + 0.012), 0, 0), 0.095 * d.u + 0.012, 0.024 * d.u + 0.003, rot=(0, math.pi / 2, 0), cls="plastic", seg=16, ring=5))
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
    n = 1 if re.search(r"\bantenna\b", q["ctx"]) else 2
    spring = "spring" in q["clause"].split()
    ball = re.search(r"([a-z]+) ball\b", q["ctx"])
    ball = ball and COLOURS.get(ball.group(1))
    for s in ((-1, 1) if n == 2 else (1,)):
        a0 = d.cr + V(s * 0.14 * u if n == 2 else 0.0, 0.0, -0.08 * u)
        if spring:
            # A coil of wire standing straight up, narrowing to its ball.
            tip = a0 + V(0.02, -0.03, 0.46) * u
            coil = []
            for i in range(41):
                t = i / 40
                rr = 0.058 * u * (1 - 0.3 * t)
                coil.append(a0 + (tip - a0) * t + V(math.cos(t * 5 * math.tau) * rr, math.sin(t * 5 * math.tau) * rr, 0))
            d.head.append(d.S.band("antenna", "#c9ced8", coil, 0.013 * u + 0.002, cls="metal", sides=5))
            d.head.append(d.bit("antball", ball or c, tip + V(0, 0, 0.05 * u), 0.085 * u, cls="glow"))
            continue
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
    if "leaf sprout" in q["clause"]:
        # One seedling on the crown: a short stem and its first two leaves.
        c = d.col(q["colour"], "#7ac943")
        g = u * (1.5 if d.up else 1.0)
        b = d.cr + V(0, 0, -0.08) * u
        top = b + V(0.02, 0, 0.3) * g
        d.head.append(d.S.tube("sprout", shade(c, 1, 0.78), [b, (b + top) / 2 + V(0.025, 0, 0) * g, top], 0.03 * g, cls="plastic", sides=6, res=3))
        for sx, L, rise in ((-1, 0.26, 0.13), (1, 0.36, 0.26)):
            d.head.append(d.leaf("sproutleaf", c if sx > 0 else shade(c, 1, 1.1), top - V(0, 0, 0.02) * g, top + V(sx * L * 0.75, -0.02, rise) * g, 0.2 * g, flat=V(0, -1, 0.25), seg=10, ring=6))
        return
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
    where it sits: straight ahead on most heads, and tilted with the face
    on a head that leans."""
    S = d.S
    eyes = d.A.get("glasses", d.A["eyes"])
    er = d.A.get("ger", d.er)
    if where == "eyes":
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


    def frame_of(n):
        """Rotation whose local y is the lens's facing and local z its up."""
        z = V(0, 0, 1) - n * n.z
        z = z.normalized() if z.length > 1e-4 else V(0, 1, 0)
        x = n.cross(z) * -1
        return Matrix((x, -n, z)).transposed()
    sides = None
    if single:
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
            d.head.append(S.sphere("lens", lens, c, 1, (w, 0.02 * d.u + 0.004, hgt), M.to_euler(), cls=lens_cls, seg=20, ring=10))
            d.head.append(S.torus("rim", frame, c, 1, 0.13 if big <= 1 else 0.17, rot=(M @ Matrix.Rotation(math.pi / 2, 3, "X")).to_euler(), scale=(w, hgt, w), cls="metal", seg=22, ring=6))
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
    ang = math.atan2(d.er * {"cartoon": 1.45, "hand": 1.5, "real": 1.9}[d.style], max(0.05, (e - c).length))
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
    av = math.atan2(d.er * {"cartoon": 1.32, "hand": 1.36, "real": 1.9}[d.style], max(0.05, (l - c).length))
    d.head.append(d.face_patch("eyemask", col, ax, math.radians(82), av))


@piece("ninjamask")
def _ninjamask(d, q):
    top = d.part("top")
    c = d.col(q["colour"] or (top and top["colour"]), "#1d2a6b")
    n, m = d.A["nose"], d.A["mouth"]
    mid = (n + m) / 2
    k = {"cartoon": (0.0, 0.14, -0.01, 0.275, 0.2, 0.21), "hand": (0.0, 0.1, -0.035, 0.228, 0.18, 0.15), "real": (0.0, 0.075, 0.0, 0.11, 0.115, 0.09)}[d.style]
    d.head.append(d.ball("ninjamask", c, mid + V(k[0], k[1], k[2]), 1, (k[3], k[4], k[5]), cls="fabric", fine=True))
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


@piece("cheekmarks")
def _cheekmarks(d, q):
    """Marks painted on the cheeks: two red strokes under the outer corner of
    each eye (clear of a mask over the muzzle), or one stroke of ink on one
    cheek."""
    ink = "ink" in q["clause"]
    c = d.col(q["colour"], "#1d1a22" if ink else "#e5302a")
    er = d.er
    for e in d.A["eyes"]:
        s = 1 if e.x > 0 else -1
        if ink and s < 0:
            continue
        for k in ((0,) if ink else (0, 1)):
            x, z = e.x + s * er * (1.22 - 0.1 * k), e.z - er * ((1.05 if ink else 0.72) + 0.42 * k)
            p, n = d.face_at(x, z)
            size = (er * 1.15, 0.01 * d.u + 0.004, er * 0.3) if ink else (er * (0.8 - 0.14 * k), 0.01 * d.u + 0.004, er * 0.22)
            d.head.append(d.S.box("cheekmark", c, p + n * 0.002, size, d.lie(n, s * (0.95 if ink else 0.32)), cls="ink" if ink and d.style == "hand" else "skin", bevel=0))


@piece("lashes")
def _lashes(d, q):
    """Long lashes: three at the outer corner of each open eye."""
    er = d.er
    dark = "#1a1020"
    for e in d.A["eyes"]:
        s = 1 if e.x > 0 else -1
        if s in d.C.get("shut", ()):
            continue
        for i, th in enumerate((0.42, 0.82, 1.2)):
            cs, sn = math.cos(th), math.sin(th)
            if d.style in ("cartoon", "hand"):
                a = V(e.x + s * er * 0.9 * cs, e.y + er * (0.1 + 0.25 * cs), e.z + er * 1.1 * sn)
                b = a + V(s * cs, 0.12, sn * 0.9) * er * 0.5
                c = b + V(s * (cs + 0.5), 0.3, sn * 0.5) * er * 0.24
                d.head.append(d.S.band("lash", dark, [a, b, c], lambda t: er * (0.085 - 0.05 * t), cls="ink", sides=5))
            else:
                a = e + V(s * er * 0.82 * cs, -er * 0.5 + er * 0.35 * cs, er * 0.86 * sn)
                b = a + V(s * cs, -0.5, sn * 0.9).normalized() * er * 0.52
                d.head.append(d.S.band("lash", "#1c1612", [a, (a + b) / 2 + V(0, 0, er * 0.05), b], lambda t: er * (0.085 - 0.05 * t), cls="wool", sides=5))


@piece("brows")
def _brows(d, q):
    """Woolly brows: a bushy bar of fleece over each eye, heavier at the
    outer end. The beard's colour when the look gives them none."""
    beard = d.part("beard")
    # Bold brows are dark: the fleece's own colour, deepened.
    bold = "bold" in q["clause"].split()
    c = d.col(q["colour"] or (beard and beard["colour"]), shade(d.C.get("tuft") or d.wool, 1, 0.5) if bold else "#f6f4f0")
    er = d.er
    lift = 1.36
    if d.hat in ("cone", "widehat", "cap", "beanie", "bucket", "tricorn"):
        # Under a brim they sit lower, on the eyes' upper rims.
        rim = d.hp(0, -1.0, 0.0).z
        lift = min(lift, (rim - 0.3 * er - max(e.z for e in d.A["eyes"])) / er)
    # Spectacles on: the brows bush out over their upper rims.
    specs = d.has("shades")
    gy = d.A.get("gy", d.A["fy"] - 0.03 * d.k)
    for e in d.A["eyes"]:
        s = 1 if e.x > 0 else -1
        for dx, dz, r, sc in ((-0.3, 0.05, 0.34, (1.35, 0.8, 0.8)), (0.42, 0.0, 0.4, (1.5, 0.85, 0.85))):
            x, z = e.x + s * er * dx, e.z + er * (lift + dz)
            y = d.front(x, z) if d.style != "cartoon" else min(d.front(x, z), e.y + er * 0.5)
            if specs:
                y, z = min(y, gy - er * 0.05), max(z, e.z + er * 1.02)
            o = d.bit("brow", c, V(x, y - er * 0.1, z), er * r * (1.12 if bold else 1.0), sc, (0, -s * 0.3, s * 0.2), cls="wool")
            d.head.append(o)


@piece("pearl")
def _pearl(d, q):
    """A pearl on the brow, between the eyes and a little above them."""
    l, r = d.A["eyes"]
    p, n = d.face_at(0.0, (l.z + r.z) / 2 + d.er * 0.5)
    d.head.append(d.bit("pearl", d.col(q["colour"], "#f2ece2"), p + n * d.er * 0.08, d.er * 0.24, cls="paint"))


@piece("earleaf")
def _earleaf(d, q):
    """A leaf tucked behind one ear."""
    u = d.u
    c = d.col(q["colour"], "#5fae3a")
    e = d.A["ears"][1]
    b = e + V(-0.12, 0.06, 0.06) * u
    tip = b + V(0.2, 0.1, 0.42) * u
    d.head.append(d.leaf("earleaf", c, b, tip, 0.24 * u, flat=V(0.2, -1, 0.1), seg=10, ring=6))
    d.head.append(d.S.tube("earleafrib", shade(c, 1, 0.72), [b - (tip - b) * 0.12 + V(0, -0.02, 0) * u, (b + tip) / 2 + V(0, -0.035, 0) * u, tip + V(0, -0.01, 0) * u], 0.014 * u + 0.002, cls="plastic", sides=5, res=2))


@piece("buns")
def _buns(d, q):
    """Two big buns of curls, one at each side on top of the head; tied
    with a camellia each when the look says so."""
    u = d.u
    c = d.C.get("tuft") or d.wool
    flower = "camellia" in d.look
    for s in (-1, 1):
        cen = d.hp(s * 0.95, 0.12, 1.12)
        d.head.append(d.fleece("bun", c, cen, 0.27 * u, (1, 1, 0.92)))
        if flower:
            ax = (d.R @ V(s * 0.3, -0.9, -0.15)).normalized()
            at = cen + ax * 0.25 * u + d.R @ V(-s * 0.06 * u, 0, -0.1 * u)
            d.head.append(d.rosette("camellia", d.acc, at, 0.15 * u, ax, cls="fabric"))
            d.head.append(d.S.cyl("camelliaheart", "#ffd23f", at + ax * 0.03 * u, 0.045 * u, 0.03 * u, rot=ax.to_track_quat("Z", "Y").to_euler(), cls="fabric", seg=8))
            for k in (-1, 1):
                lf = at + d.R @ V(k * 0.1 * u, 0.01 * u, -0.06 * u)
                d.head.append(d.blade("camellialeaf", "#3f9a4a", lf, lf + d.R @ V(k * 0.17 * u, 0, -0.1 * u), 0.1 * u, flat=ax, thick=0.12))


@piece("beard")
def _beard(d, q):
    c = d.col(q["colour"], "#f6f4f0")
    u = d.u
    m = d.A["mouth"]
    hit, _ = hit_any(d.faces, m + V(0, 0.16 * u, -1.0), (0, 0, 1), 3)
    chin = hit if hit else m + V(0, 0.14 * u, -0.2 * u)
    long_ = "long" in q["ctx"] or "braided" in q["ctx"]
    braid = "braid" in q["mods"]
    # A beard in a plait is combed down: under an open mouth it hangs lower,
    # and the laugh shows over it. (The Real Sheep's jaw drops into where the
    # beard would start: there it hangs from under the jaw.)
    low = (0.2 if d.style == "real" else 0.075) if braid and d.mouth_open else 0.0
    # A full beard: under the chin and up along the jaw.
    for x, y, z, r in ((0, 0.0, -0.1, 0.2), (-0.2, 0.06, 0.0, 0.16), (0.2, 0.06, 0.0, 0.16), (-0.33, 0.14, 0.14, 0.13), (0.33, 0.14, 0.14, 0.13), (0, -0.02, -0.3, 0.15)):
        d.head.append(d.fleece("beard", c, chin + V(x, y - 0.06, z - (low if x == 0 else low * 0.5)) * u, r * u))
    if long_:
        # The chibi's head is most of its height: a plait as long as the
        # others' would reach the ground.
        kz = 0.74 if d.style == "cartoon" else 1.0
        if braid:
            # The plait: lumps set left and right in turn, a bead round it
            # where the look names beads, a tuft at its end.
            bc = q["mods"].get("beads")
            bc = bc if isinstance(bc, str) else "#e5302a"
            at = lambda x, i, z: chin + V(x, -0.1 - 0.012 * i, (z - low) * kz) * u
            for i in range(5):
                d.head.append(d.fleece("beard", c, at(0.035 if i % 2 else -0.035, i, -0.42 - 0.115 * i), (0.105 - 0.012 * i) * u, lean=True))
                if "beads" in q["mods"] and i in (1, 3):
                    d.head.append(d.S.torus("beardbead", bc, at(0, i, -0.48 - 0.115 * i), 0.07 * u * (1 - 0.08 * i), 0.034 * u, cls="paint", seg=12, ring=6))
            if "beads" in q["mods"]:
                d.head.append(d.S.torus("beardbead", bc, at(0, 5, -0.955), 0.042 * u, 0.03 * u, cls="paint", seg=12, ring=6))
            d.head.append(d.fleece("beard", c, at(0, 5, -1.04), 0.062 * u, (0.85, 0.85, 1.4), lean=True))
            return
        for i, r in enumerate((0.13, 0.11, 0.085)):
            d.head.append(d.fleece("beard", c, chin + V(0, -0.1 - 0.02 * i, (-0.44 - 0.125 * i) * kz) * u, r * u))


@piece("moustache")
def _moustache(d, q):
    c = d.col(q["colour"], "#5a3a22")
    u = d.u
    n, m = d.A["nose"], d.A["mouth"]
    z = m.z + (n.z - m.z) * 0.45
    handle = "handlebar" in q["ctx"] or "curled" in q["clause"]
    for s in (-1, 1):
        pts = []
        for dx, dz in ((0.01, 0.0), (0.1, -0.035), (0.21, -0.03), (0.3, 0.03), (0.33, 0.11)) if handle else ((0.01, 0.0), (0.1, -0.02), (0.2, -0.05), (0.27, -0.1)):
            x, zz = s * dx * u, z + dz * u
            pts.append(V(x, d.front(x, zz) - 0.03 * u, zz))
        d.head.append(d.S.tube("moustache", c, pts, lambda t: (0.045 * (1 - t) ** 0.7 + 0.008) * u, cls="wool", sides=7, res=4))


@piece("freckles")
def _freckles(d, q):
    gold = q["colour"] in ("#ffc83a", "#ffd23f")
    stars = "star" in q["clause"].split()
    c = d.col(q["colour"], shade(d.face, 1.1, 0.72))
    if stars and not q["colour"] and sum(int(d.face[i:i + 2], 16) for i in (1, 3, 5)) < 270:
        # Stars on a face as dark as the night sky: they shine.
        c, gold = "#fff1c8", True
    for e in d.A["eyes"]:
        s = 1 if e.x > 0 else -1
        for j in range(3):
            x = e.x + s * d.er * (0.25 + 0.45 * j)
            z = e.z - d.er * (1.25 + 0.2 * (j % 2))
            if stars:
                # Freckles that are little stars, lying on the cheek.
                p, n = d.face_at(x, z - d.er * 0.08)
                d.head += d.star("freckle", c, p + n * d.er * 0.045, d.er * (0.24 if j != 1 else 0.19), cls="glow" if gold else "skin", axis=n)
                continue
            y = d.front(x, z)
            d.head.append(d.bit("freckle", c, V(x, y, z), d.er * (0.14 if gold else 0.1), cls="glow" if gold else "skin"))


@piece("earrings")
def _earrings(d, q):
    e = d.A["ears"][1]
    u = d.u
    c = d.col(q["colour"], "#ffc83a")
    words = q["clause"].split()
    g = u * (1.35 if d.up else 1.0)
    if "cherry" in words:
        # A cherry hung from one ear by its stalk.
        top = e + V(-0.03, -0.03, -0.05) * u
        low = top + V(0.015, -0.01, -0.17) * g
        d.head.append(d.S.tube("cherrystalk", "#5a7a2a", [top, (top + low) / 2 + V(0.02, 0, 0) * g, low], 0.011 * g, cls="plastic", sides=5, res=2))
        d.head.append(d.ball("cherry", c, low + V(0, 0, -0.045) * g, 0.062 * g, cls="paint"))
        return
    if "pearl" in words:
        # A pearl drop under each ear.
        for ear in d.A["ears"]:
            sx = 1 if ear.x > 0 else -1
            top = ear + V(-sx * 0.04, -0.03, -0.05) * u
            d.head.append(d.S.tube("earwire", "#ffc83a", [top, top + V(0, 0, -0.07) * g], 0.008 * g, cls="gold", sides=4, res=1))
            d.head.append(d.bit("pearldrop", c, top + V(0, 0, -0.115) * g, 0.052 * g, cls="paint"))
        return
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
    words = set(re.findall(r"[a-z]+", q["clause"]))
    # "Its long end flying behind like a cape": said of the scarf after its clause.
    flying = "long end flying" in d.look
    long_ = bool({"long", "streaming"} & words) or flying
    fringed = "fringed" in words
    bib = bool(re.search(r"\bbib\b", q["ctx"]))
    # Over a chef's whites a neckerchief is tied the chef's way: knotted at the
    # throat, its two short ends apart, clear of the buttons.
    top = d.part("top")
    knotted = "neckerchief" in q["clause"] and bool(top) and "whites" in top["clause"]
    if d.up:
        d.body.append(d.S.torus("scarf", c, cen, R, 0.045, rot=(0.12, 0, 0), cls="fabric", seg=24, ring=8))
        if not long_ and not knotted and not bib:
            d.body.append(d.S.box("scarftail", c, cen + V(0.07, -0.13, -0.17), (0.075, 0.03, 0.3), rot=(0.12, 0, 0.1), cls="fabric"))
    else:
        d.body.append(d.S.torus("scarf", c, cen, R, 0.07 * d.k + 0.02, rot=(0.25, 0, 0), cls="fabric", seg=26, ring=8))
        if not long_ and not knotted and not bib:
            d.body.append(d.S.box("scarftail", c, d.nk + V(0.14, -0.3 * d.k - 0.1, -0.3), (0.14 * d.k + 0.03, 0.04, 0.42 * d.k), rot=(0.15, 0, 0.12), cls="fabric"))
    if bib:
        _bib(d, c)
    if knotted:
        g = d.f / 1.3 if not d.up else 0.42
        tilt = Matrix.Rotation(0.12 if d.up else 0.25, 3, "X")
        fat = 0.045 if d.up else 0.07 * d.k + 0.02
        knot = cen + tilt @ V(0.0, -(R + fat * 0.6), 0.0)
        d.body.append(d.bit("scarfknot", shade(c, 1, 0.86), knot, fat * 1.05, (1.15, 0.9, 0.9), cls="fabric"))
        for sx in (-1, 1):
            tip = knot + V(sx * 0.17, -0.03, -0.2) * g
            d.body.append(d.leaf("scarfend", c, knot, tip, 0.15 * g, cls="fabric", flat=V(0, -1, 0.25), seg=8, ring=6))
    if long_:
        # A long scarf: its end streams out behind one shoulder, clear of the pack.
        if d.up:
            a0 = cen + V(0.1, 0.09, 0.0)
            path = [a0, a0 + V(0.13, 0.14, 0.03), a0 + V(0.23, 0.33, -0.03), a0 + V(0.29, 0.55, 0.05), a0 + V(0.31, 0.78, 0.0)]
            w, th = 0.1, 0.012
        else:
            a0 = cen + V(R * 0.78, R * 0.45, 0.0)
            path = [a0, a0 + V(0.2, 0.2, 0.07) * d.f, a0 + V(0.36, 0.48, 0.0) * d.f, a0 + V(0.45, 0.8, 0.1) * d.f, a0 + V(0.5, 1.1, 0.03) * d.f]
            w, th = 0.2 * d.k + 0.06, 0.02
        path = catmull(path, 4)
        m = len(path) - 1
        # Cut to a point; a fringed end is cut square, and an end that flies
        # like a cape is twice the width and opens out before its point.
        cape = flying and "like a cape" in d.look
        if cape:
            w *= 2.0
        taper = (lambda v: 1 - 0.2 * v ** 3) if fringed else ((lambda v: (0.55 + 0.45 * min(1.0, v / 0.3)) * (1 - 0.6 * v ** 4)) if cape else (lambda v: 1 - 0.55 * v ** 3))

        def tail(u, v):
            x = min(m - 1e-6, max(0.0, v * m))
            i = int(x)
            p = path[i] + (path[i + 1] - path[i]) * (x - i)
            # A ribbon standing on its edge, rippling as it goes.
            return p + V(0.25 * math.sin(v * 7), 0.0, 1.0) * ((u - 0.5) * w * taper(v)) + V(1, 0, 0) * (0.03 * math.sin(v * 9 + u * 2) * w / 0.1)
        d.body.append(d.S.sheet("scarftail", c, tail, 4 if cape else 2, 12, th, cls="fabric"))
        # The knot it streams from.
        d.body.append(d.bit("scarfknot", shade(c, 1, 0.86), a0, (0.06 if d.up else 0.1 * d.k + 0.03), cls="fabric"))
        g = 0.5 if d.up else d.f / 1.3
        if fringed:
            run = (path[-1] - path[-2]).normalized()
            for i in range(5):
                b = tail((i + 0.5) / 5, 1.0)
                d.body.append(d.blade("scarffringe", c, b - run * 0.01 * g, b + run * 0.13 * g + V(0, 0, -0.03 * g), 0.045 * g, cls="fabric", flat=V(1, 0, 0)))
        if "tassels" in q["ctx"]:
            # Two tassels on cords, from a second knot where the scarf comes
            # over the shoulder in front: they lie on the chest.
            under = [d.A["body"]] + d.over
            fat = 0.045 if d.up else 0.07 * d.k + 0.02
            k0 = cen + Matrix.Rotation(0.12 if d.up else 0.25, 3, "X") @ V(R * 0.62, -R * 0.78, 0.0) + V(0.0, -fat * 0.75, -fat * 0.2)
            d.body.append(d.bit("scarfknot", shade(c, 1, 0.86), k0, fat * 0.9, cls="fabric"))
            for dx, L in ((0.075, 0.26), (-0.045, 0.36)):
                x, z = k0.x + dx * g, k0.z - L * g
                ys = [h.y for h in (hit_any(under, V(x, -6, zz), (0, 1, 0), 12)[0] for zz in (z, z - 0.12 * g)) if h is not None]
                end = V(x, min(ys + [k0.y + 0.03 * g]) - 0.06 * g, z)
                d.body.append(d.S.tube("tasselcord", c, [k0, V((k0.x + x) / 2, min(k0.y, end.y) - 0.02 * g, (k0.z + z) / 2), end], 0.014 * g, cls="fabric", sides=5, res=2))
                d.body.append(d.bit("tasselhead", shade(c, 1, 0.86), end, 0.04 * g, cls="fabric"))
                d.body.append(d.S.cyl("tassel", c, end + V(0, 0, -0.085 * g), 0.05 * g, 0.15 * g, 0.022 * g, cls="fabric", seg=8))


def _bib(d, c):
    """A bandana worn as a bib: a triangle of patchwork on the chest, its
    point down. Gingham in the bandana's colour, a flower patch or two, a
    white star in the middle."""
    nu, nv = 8, 7
    if d.up:
        W, z0, z1, off = 0.13, 1.57, 1.3, 0.008 + d.thick * 0.5
    elif d.style == "hand":
        # (The anime sheep's chest is narrow and its scarf thick: a longer bib shows under it.)
        W, z0, z1, off = 0.6 * d.bs.x, d.nk.z - 0.22 * d.bs.z, d.nk.z - 1.14 * d.bs.z, 0.016 + d.thick * 0.5
    else:
        W, z0, z1, off = 0.52 * d.bs.x, d.nk.z - 0.22 * d.bs.z, d.nk.z - 0.98 * d.bs.z, 0.016 + d.thick * 0.5
    under = [d.A["body"]] + d.over
    xz = lambda i, j: ((i / nu - 0.5) * 2 * W * (1 - 0.82 * j / nv), z0 + (z1 - z0) * j / nv)
    Y = [[None] * (nu + 1) for _ in range(nv + 1)]
    for j in range(nv + 1):
        for i in range(nu + 1):
            x, z = xz(i, j)
            p, _ = hit_any(under, V(x, -6, z), (0, 1, 0), 12)
            Y[j][i] = None if p is None else p.y
    # The cloth hangs smooth over the fleece's bumps: never behind one.
    S_ = [[None] * (nu + 1) for _ in range(nv + 1)]
    for j in range(nv + 1):
        for i in range(nu + 1):
            near = [Y[b][a] for a, b in ((i, j), (i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a <= nu and 0 <= b <= nv and Y[b][a] is not None]
            S_[j][i] = None if Y[j][i] is None else min(Y[j][i], sum(near) / len(near))

    def fn(u, v):
        i, j = round(u * nu), round(v * nv)
        if S_[j][i] is None:
            return None
        x, z = xz(i, j)
        return V(x, S_[j][i] - off, z)
    pale, mid = "#f6f4f0", mix(c, "#ffffff", 0.55)

    # Hand of YHWH inks a line wherever two colours meet: its gingham is
    # two tones in broad checks, or the pen would black the cloth out.
    drawn = d.style == "hand"

    def colour_at(i, j):
        if i in (0, nu - 1) or j == 0:
            return c                                  # its hem
        if drawn:
            return pale if ((i - 1) // 2 + (j - 1) // 2) % 2 else mid
        return c if (i % 2 and j % 2) else (pale if not (i % 2 or j % 2) else mid)
    objs = d.sew("bib", fn, nu, nv, colour_at)
    if not objs:
        return
    zm = lambda v: z0 + (z1 - z0) * v
    for (p, n), kind in zip(d.stamp(objs, [("f", 0.0, zm(0.42)), ("f", -W * 0.42, zm(0.2)), ("f", W * 0.4, zm(0.17))]), ("star", "#ff8fb8", "#ffd23f")):
        if kind == "star":
            d.body += d.star("bibstar", "#f6f4f0", p + n * 0.014 * W / 0.35, 0.3 * W, cls="paint", axis=n)
        else:
            d.body.append(d.rosette("bibflower", kind, p + n * (d.thick * 0.5 + 0.004), 0.13 * W, n))
            d.body.append(d.bit("bibflowerc", "#f6f4f0", p + n * (d.thick * 0.5 + 0.006), 0.045 * W, cls="paint"))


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
    ruff = d.ruff
    if ruff:
        # A ruff would cover a tie at the throat: it is worn on the ruff's front,
        # at the height where the ruff comes furthest forward.
        lo, hi = bounds(ruff)
        front = [hit_any(ruff, V(x, lo.y - 1, lo.z + (hi.z - lo.z) * t), (0, 1, 0), 3)[0] for t in (0.15, 0.25, 0.35, 0.45, 0.55) for x in (-sz * 0.85, sz * 0.85)]
        front = [pt for pt in front if pt is not None]
        if front:
            f = min(front, key=lambda pt: pt.y)
            at = V(0, f.y - sz * 0.25, f.z)
    striped = "striped" in q["ctx"].split()
    for s in (-1, 1):
        d.body.append(d.ball("bowtie", c, at + V(s * sz * 0.85, 0, 0), 1, (sz, sz * 0.4, sz * 0.62), (0, s * 0.3, 0), cls="fabric"))
        if striped:
            # Stripes: slices of a paler cloth through each loop.
            Ry = Matrix.Rotation(s * 0.3, 3, "Y")
            for dd in (-0.38, 0.3):
                k = math.sqrt(1 - dd * dd) * 1.05
                d.body.append(d.bit("bowstripe", q["second"] or mix(c, "#ffffff", 0.8), at + V(s * sz * 0.85, 0, 0) + Ry @ V(dd * sz, 0, 0), 1, (sz * 0.12, sz * 0.4 * k, sz * 0.62 * k), (0, s * 0.3, 0), cls="fabric"))
    d.body.append(d.bit("bowknot", shade(c, 1, 0.8), at + V(0, -sz * 0.15, 0), sz * 0.36, cls="fabric"))
    if "starry" in q["ctx"].split():
        # Stars in its cloth: points of light on each loop.
        for s in (-1, 1):
            for dx, dz in ((0.6, 0.22), (1.1, -0.2), (1.25, 0.25)):
                x = s * dx * sz
                k = math.sqrt(max(0.05, 1 - ((dx - 0.85) / 1.0) ** 2 - (dz / 0.62) ** 2))
                d.body.append(d.bit("bowstar", "#ffe07a", at + V(x, -sz * 0.4 * k - 0.004, dz * sz), sz * 0.075, cls="glow"))


@piece("chain")
def _chain(d, q):
    from sheep import chain
    pearl = "pearl" in q["ctx"] or "bead" in q["ctx"]
    beads = "bead" in q["ctx"]
    gold = "#f2ece2" if "pearl" in q["ctx"] else (d.col(q["colour"], "#b8763a") if beads else d.col(q["colour"], "#ffcf3a"))
    if not pearl:
        chain(d.S, d.A, d.P, gold=gold, coin=False)
        return
    R, cen = _neck_ring(d)
    if beads and "big" in q["clause"]:
        # Prayer beads: big ones, hanging to the chest and lying on what is worn.
        R *= 1.34
        n, r = 13, (0.035 * d.f + 0.004) * 1.5
        worn = [d.A["body"]] + d.over
        if not d.up:
            # On four legs the loop hangs down the chest, as it is seen from
            # the front: from under the chin to the middle of the chest.
            zt, zb, W = d.nk.z - 0.04, d.B.z - 0.3 * d.bs.z, 0.6 * d.bs.x
            zc, b = (zt + zb) / 2, (zt - zb) / 2
            n = max(10, round(math.tau * math.sqrt((W * W + b * b) / 2) / (r * 2.06)))
            for i in range(n):
                a = (i + 0.5) / n * math.tau
                X, Z = W * math.sin(a), zc - b * math.cos(a)
                if Z > zt - 0.22 * b and abs(X) < 0.6 * W:
                    continue                    # behind the chin
                for p, nr in d.stamp(worn, [("f", X, Z)]):
                    d.body.append(d.bit("pearl", gold, p + nr * r * 0.55, r, cls="paint"))
            return
        for i in range(n):
            a = (i + 0.25) / n * math.tau
            p = cen + V(math.cos(a) * R, math.sin(a) * R * 0.9 - 0.04 * d.f, -0.06 * d.f - 0.3 * d.f * max(0, -math.sin(a)) ** 1.5)
            ax = V(0, cen.y + 0.04 * d.f, p.z)
            dv = (p - ax).normalized()
            hit, _ = hit_any(worn, ax + dv * 3, -dv, 6)
            if hit is not None and (hit - ax).length + r * 0.55 > (p - ax).length:
                p = hit + dv * r * 0.55
            d.body.append(d.bit("pearl", gold, p, r, cls="paint"))
        return
    if "strands" in q["clause"].split():
        return _strands(d, gold)
    R *= 1.15
    n = 12
    for i in range(n):
        a = i / n * math.tau
        p = cen + V(math.cos(a) * R, math.sin(a) * R * 0.9 - 0.04 * d.f, -0.06 * d.f - 0.16 * d.f * max(0, -math.sin(a)))
        d.body.append(d.bit("pearl", gold, p, 0.035 * d.f + 0.004, cls="paint"))


def _strands(d, colour):
    """Two strands of pearls, one inside the other, lying on what is worn."""
    worn = [d.A["body"]] + d.over
    R, cen = _neck_ring(d)
    if not d.up:
        # On four legs the loops hang down the chest, as they are seen from
        # the front: from under the chin to the middle of the chest.
        zt = d.nk.z - 0.04
        for zb, W, r in ((d.B.z + 0.12 * d.bs.z, 0.42 * d.bs.x, 0.036 * d.f + 0.004), (d.B.z - 0.24 * d.bs.z, 0.6 * d.bs.x, 0.04 * d.f + 0.004)):
            zc, b = (zt + zb) / 2, (zt - zb) / 2
            n = max(10, round(math.tau * math.sqrt((W * W + b * b) / 2) / (r * 2.1)))
            for i in range(n):
                a = (i + 0.5) / n * math.tau
                X, Z = W * math.sin(a), zc - b * math.cos(a)
                if Z > zt - 0.3 * b and abs(X) < 0.75 * W:
                    continue                    # behind the chin
                for p, nr in d.stamp(worn, [("f", X, Z)]):
                    d.body.append(d.bit("pearl", colour, p + nr * r * 0.6, r, cls="paint"))
        return
    for k, (grow, drop, r) in enumerate(((1.12, 0.17, 0.024), (1.42, 0.3, 0.027))):
        Rk = R * grow
        n = max(12, round(math.tau * Rk / (r * 2.05)))
        for i in range(n):
            a = (i + 0.25) / n * math.tau
            p = cen + V(math.cos(a) * Rk, math.sin(a) * Rk * 0.9 - 0.03, -0.045 - drop * max(0, -math.sin(a)) ** 1.5)
            ax = V(0, cen.y + 0.03, p.z)
            dv = (p - ax).normalized()
            hit, _ = hit_any(worn, ax + dv * 3, -dv, 6)
            if hit is not None and (hit - ax).length + r * 0.6 > (p - ax).length:
                p = hit + dv * r * 0.6
            d.body.append(d.bit("pearl", colour, p, r, cls="paint"))


@piece("collar")
def _collar(d, q):
    c = d.col(q["colour"])
    R, cen = _neck_ring(d)
    cls = "crystal" if "crystal" in q["ctx"] else ("fabric" if "woven" in q["clause"].split() else "leather")
    if d.up:
        d.body.append(d.S.torus("collar", c, V(0, 0.0, 1.635), 0.168, 0.024, rot=(0.12, 0, 0), scale=(1, 1, 1.5), cls=cls, seg=26, ring=6))
        ring, T, fat, size = (V(0, 0.0, 1.635), 0.168), Matrix.Rotation(0.12, 3, "X"), 0.024, 0.036
    else:
        d.body.append(d.S.torus("collar", c, cen + V(0, 0, -0.02 * d.f), R, 0.04 * d.f, rot=(0.25, 0, 0), cls=cls, seg=26, ring=6))
        ring, T, fat, size = (cen + V(0, 0, -0.02 * d.f), R), Matrix.Rotation(0.25, 3, "X"), 0.04 * d.f, 0.05 * d.f
    m = re.search(r"([a-z]+) diamonds\b", q["ctx"])
    if m and COLOURS.get(m.group(1)):
        # Diamonds woven into it, round the front and the sides.
        for k in range(-4, 5):
            a = -math.pi / 2 + k * 0.36
            out, along, rise = T @ V(math.cos(a), math.sin(a), 0), T @ V(-math.sin(a), math.cos(a), 0), T @ V(0, 0, 1)
            M = Matrix(((along + rise).normalized(), out, (along - rise).normalized())).transposed()
            d.body.append(d.S.box("collardiamond", COLOURS[m.group(1)], ring[0] + out * (ring[1] + fat * 0.9), (size, fat * 0.5, size), M.to_euler(), cls=cls, bevel=0))


@piece("ruff")
def _ruff(d, q):
    c = d.col(q["colour"], "#fff1dd")
    R, cen = _neck_ring(d)
    R *= 1.12
    n = 10
    tilt = 0.25 if not d.up else 0.12
    fat = 0.39
    if "shoulders" in q["ctx"]:
        # A scoop of wool over the shoulders: wider, and lower on them.
        R, fat = R * (1.34 if d.up else 1.14), 0.46
        cen = cen + (V(0, 0.01, -0.075) if d.up else V(0, 0.03 * d.f, -0.03 * d.f))
    T = Matrix.Rotation(tilt, 3, "X")
    for i in range(n):
        a = i / n * math.tau
        d.ruff.append(d.fleece("ruff", c, cen + T @ V(math.cos(a) * R, math.sin(a) * R, -0.02 * d.f), R * fat, (1, 1, 0.8), lean=True))
    d.body += d.ruff


@piece("bell")
def _bell(d, q):
    p, n = d.chest_point(-0.12 if not d.up else -0.1)
    d.body.append(d.ball("bell", d.col(q["colour"], "#ffc83a"), p + n * 0.05 * d.f + V(0, 0, -0.02), 0.06 * d.f + 0.012, cls="gold"))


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
    # Silver armour is plate, not cloth.
    plate = "armour" in words and _near(c, "#c9ced8", 0.12)
    # A robot's body is not cloth: a hard shell in place of the fleece.
    if "robot" in words:
        ringed = re.search(r"([a-z]+) ring\b", ctx)
        return _egg(d, c, (COLOURS.get(ringed.group(1)) if ringed else None) or "#ffd23f")
    cls = "metal" if plate else "fabric"
    if plate:
        c = shade(c, 1.2, 0.86)
    # "Edged in silver": piping, cuffs and collar in that colour.
    edged = re.search(r"edged in ([a-z]+)", ctx)
    edge = COLOURS.get(edged.group(1)) if edged else None
    # Ribbing (a bomber jacket's): collar, cuffs and waistband in that colour.
    ribbed = re.search(r"([a-z]+) ribbing", ctx)
    rib = COLOURS.get(ribbed.group(1)) if ribbed else None
    band = "marching" in words        # a marching band's jacket: gold buttons in two rows, no zip
    # A jacket the look gives buttons wears them in two rows too.
    jb = "jacket" in words and "buttons" in ctx and "knotted buttons" not in ctx
    # "Over a navy-striped shirt": the coat is open down the front, and the stripes are the shirt's.
    shirt = re.search(r"over an? ([a-z]+)-striped shirt", ctx)
    shirt = shirt and COLOURS.get(shirt.group(1))
    piped = re.search(r"([a-z]+) piping", ctx)
    pipe = COLOURS.get(piped.group(1)) if piped else None
    tmax = 2.3 if not short else 2.05
    if d.up:
        fn, nu, nv = d.garment(hem=0.5 if skirt else (0.9 if legs else (1.02 if short else 0.97)), grow=0.06 if skirt else 0.0, skirt=skirt)
    else:
        fn, nu, nv = d.garment(y1=0.8 if has(LONG) else (0.2 if short else 0.45), tmax=tmax, grow=0.1 * d.w if skirt else 0.0)
    nf = d.nf
    stripes = ("striped" in ctx or "pinstripe" in ctx) and not shirt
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
        elif plate:
            # Plate armour: the breastplate is all of the first colour.
            at = lambda i, j: second if (j >= d.nf and (i < nu * 0.2 or i >= nu * 0.8)) else c
        else:
            at = lambda i, j: second if (i < nu * 0.2 or i >= nu * 0.8) else c
    else:
        at = lambda i, j: c
    # A chest panel of another colour, cut into the cloth: round on the front
    # of the chest on four legs, a square on it upright.
    panel = re.search(r"([a-z]+) chest panel", ctx)
    pc = COLOURS.get(panel.group(1)) if panel else None
    if pc:
        plain = at
        if d.up:
            zrow = [fn(0.5, (j + 0.5) / nv).z for j in range(nv)]
            at = lambda i, j: pc if (abs(i + 0.5 - nu / 2) < 2.2 and 1.2 < zrow[j] < 1.5) else plain(i, j)
        else:
            at = lambda i, j: pc if j < 3 else plain(i, j)
    # Overalls that button to their straps: a bib on the chest and the seat of
    # the trousers, and between them the fleece shows over the shoulders.
    bib = "overalls" in words and "buttons" in ctx
    if bib:
        whole = at
        if d.up:
            zbib = [fn(0.5, (j + 0.5) / nv).z for j in range(nv)]
            at = lambda i, j: whole(i, j) if (zbib[j] < 1.2 or (zbib[j] < 1.47 and abs(i + 0.5 - nu / 2) < 3.2)) else None
        else:
            at = lambda i, j: None if (3 <= j < d.nf + 4 and abs(i + 0.5 - nu / 2) < 4.5) else whole(i, j)
    sewn = d.sew("garment", fn, nu, nv, at, cls)
    wob = d.wob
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
        # "Striped sleeves": a band of white and one of the panel's colour above each cuff.
        bands = ("#f6f4f0", pc or sc) if "striped sleeves" in d.look else None
        d.limbs(limb_c, arms=None if has(BARE) else ("short" if has(HALF) else "long"), legs=("long" if legs else None), cuff=edge or rib or pipe, cls=cls, bands=bands)
    # A collar where the cloth meets the neck.
    R, cen = _neck_ring(d)
    gold = "gold" in ctx and any(w in ctx for w in ("laurel", "trim", "buttons", "epaulettes"))
    trim = "#ffc83a" if gold else (edge or rib or shade(c, 1, 0.82))
    if not d.has("cape") and not bib:
        # (Under a cape the cape's own band is the neckline; a bib has none.)
        d.body.append(d.S.torus("garmentcollar", trim, cen + V(0, 0.01, -0.03 * d.f), R * 1.04, 0.045 * d.f if not d.up else 0.022, rot=(0.25 if not d.up else 0.12, 0, 0), cls=cls, seg=24, ring=6))
    out = lambda p: (p - (V(0, p.y, d.B.z) if not d.up else V(0, 0.02, p.z))).normalized()
    front = (lambda v: fn(0.5, 0.1 + 0.5 * v)) if d.up else (lambda v: fn(0.5, 0.02 + 0.2 * v))
    # Where the chest's dome meets the barrel on four legs, and the way out of
    # the cloth at a point on it.
    Y0 = d.B.y - 0.5 * d.bs.y

    def off(p):
        n = V(p.x, p.y - 0.02, 0) if d.up else (p - V(0, Y0, d.B.z) if p.y < Y0 else V(p.x, 0, p.z - d.B.z))
        return n.normalized() if n.length > 1e-6 else V(0, -1, 0)

    def v_at(z):
        """How far down an upright garment the height z is."""
        lo, hi = 0.0, 1.0
        for _ in range(18):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if fn(0.5, mid).z > z else (lo, mid)
        return (lo + hi) / 2
    bx, by, bz, B = d.bs.x, d.bs.y, d.bs.z, d.B
    mods = q["mods"]
    if "knotted buttons" in ctx:
        # Frog fastenings down the front: a knot of gold cord on a loop.
        g = d.f if not d.up else 0.5
        for p, n in d.stamp(sewn, [("f", 0.0, z) for z in ((1.46, 1.32, 1.18) if d.up else (B.z + 0.36 * bz, B.z + 0.1 * bz, B.z - 0.18 * bz))]):
            x = n.cross(V(0, 0, 1))
            x = x.normalized() if x.length > 1e-4 else V(1, 0, 0)
            d.body.append(d.S.band("frogloop", "#ffc83a", [p - x * 0.075 * g + n * 0.004, p + n * 0.012 * g, p + x * 0.075 * g + n * 0.004], 0.011 * g, cls="gold", sides=5))
            d.body.append(d.bit("frogknot", "#ffc83a", p + n * 0.016 * g, 0.027 * g, cls="gold"))
    elif shirt:
        _shirt_front(d, sewn, c, shirt, "#ffc83a" if gold else shade(c, 1, 0.6), gold)
    elif has(BUTTONS) or band or jb:
        # Buttons: gold, or the colour the look gives them, or the cloth's own, darker.
        named = re.search(r"([a-z]+) buttons", ctx)
        named = COLOURS.get(named.group(1)) if named and named.group(1) != "gold" else None
        bc = "#ffc83a" if gold else (named or shade(c, 1, 0.6))
        if "double-breasted" in clause or band or jb:
            # Two rows of them down the chest.
            rows = (1.45, 1.33, 1.21) if d.up else (B.z + 0.3 * bz, B.z + 0.04 * bz, B.z - 0.22 * bz)
            dx = 0.052 if d.up else 0.14 * bx
            for p, n in d.stamp(sewn, [("f", sx * dx, z) for z in rows for sx in (-1, 1)]):
                d.body.append(d.bit("button", bc, p + n * d.thick * 0.7, 0.036 * d.f if not d.up else 0.017, cls="gold" if gold else "plastic"))
        else:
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
    bolt = re.search(r"([a-z]+) bolt\b", d.look)
    if bolt and bolt.group(1) in COLOURS and "bolt" not in ctx:
        # A bolt of lightning on the chest.
        p, n = d.chest_point(0.1 if not d.up else 0.08)
        sz = 0.34 * d.f if not d.up else 0.16
        d.body.append(d.bolt("bolt", COLOURS[bolt.group(1)], p + n * (0.035 * sz + d.thick * 0.6), sz, n))
    if re.search(r"\bpaint\b", ctx):
        for i in range(6):
            p = fn(d.rnd.uniform(0.15, 0.85), d.rnd.uniform(0.2, 0.9))
            n = out(p)
            r = 0.06 * d.f if not d.up else 0.035
            d.body.append(d.ball("splash", RAINBOW[i % 6], p + n * d.thick * 0.5, 1, (r, r, 0.012), n.to_track_quat("Z", "Y").to_euler(), cls="paint"))
    if "overalls" in words:
        # Straps over the shoulders.
        sr = 0.028 * d.f if not d.up else 0.016

        def laid(p):
            """A point of the cloth's cut, brought down onto the fleece: where
            a bib leaves the shoulders bare its straps lie on the wool."""
            o = out(p)
            ok, at_, _ = surface_point(d.A["body"], p + o * 0.3, -o, 0.9)
            return (at_ if ok else p) + o * sr * 0.55
        for s in (-1, 1):
            if d.up and bib:
                # From the bib's corner, over the shoulder, down to the waist behind.
                top_ = hit_any([d.A["body"]], (s * 0.2, 0.03, 3), (0, 0, -1), 6)[0]
                pts = [fn(0.5 + s * 0.115, v_at(1.44)) + out(fn(0.5 + s * 0.115, v_at(1.44))) * 0.012]
                pts += [laid(fn(0.5 + s * 0.1, v_at(1.54)))] + ([top_ + V(0, 0, sr * 0.55)] if top_ is not None else [])
                pts += [laid(fn(0.5 + s * 0.42, v_at(1.45))), laid(fn(0.5 + s * 0.45, v_at(1.3))), fn(0.5 + s * 0.46, v_at(1.19)) + out(fn(0.5 + s * 0.46, v_at(1.19))) * 0.012]
            elif d.up:
                pts = [fn(0.5 + s * 0.07, 0.3), fn(0.5 + s * 0.09, 0.0) + V(0, 0, 0.02), fn(1.0 if s > 0 else 0.0, 0.25)]
                pts = [p + out(p) * 0.012 for p in pts]
            elif bib:
                pts = [fn(0.5 + s * 0.12, 2.5 / nv) + out(fn(0.5 + s * 0.12, 2.5 / nv)) * d.thick]
                pts += [laid(fn(0.5 + s * 0.11, v)) for v in ((d.nf - 1) / nv, (d.nf + 1) / nv, (d.nf + 3) / nv)]
                pts += [fn(0.5 + s * 0.1, (d.nf + 4.6) / nv) + out(fn(0.5 + s * 0.1, (d.nf + 4.6) / nv)) * d.thick]
            else:
                pts = [fn(0.5 + s * 0.12, 0.2), fn(0.5 + s * 0.1, 0.45), fn(0.5 + s * 0.1, 0.7)]
                pts = [p + out(p) * d.thick for p in pts]
            d.body.append(d.S.tube("strap", shade(c, 1, 0.75), pts, sr, cls="fabric", sides=6, res=3))
            if "peppermint" in ctx:
                # A peppermint for a button, where each strap meets the bib.
                r = 0.055 * d.f if not d.up else 0.026
                n = off(pts[0])
                rot = n.to_track_quat("Z", "Y").to_euler()
                at_ = pts[0] + n * (d.thick + r * 0.2)
                d.body.append(d.bit("peppermint", "#fffdf2", at_, 1, (r, r, r * 0.42), rot, cls="paint"))
                d.body.append(d.S.torus("peppermintring", "#e5302a", at_ + n * r * 0.16, r * 0.6, r * 0.17, rot=rot, cls="paint", seg=10, ring=4))
                d.body.append(d.bit("peppermintheart", "#e5302a", at_ + n * r * 0.36, r * 0.2, cls="paint"))
    if "laurel" in ctx:
        p, n = d.chest_point(0.05)
        g = d.f if not d.up else 0.5
        for s in (-1, 1):
            for i in range(3):
                b = p + n * 0.02 + V(s * (0.05 + 0.05 * i), 0, -0.02 + 0.05 * i) * g
                d.body.append(d.leaf("laurel", "#ffc83a", b, b + V(s * 0.07, 0, 0.07) * g, 0.05 * g, cls="gold", flat=n))
    if "studded" in words:
        # Studs: small chrome points round the collar, down the front and along the back.
        g = d.f if not d.up else 0.5
        if d.up:
            spots = [("f", sx * x, z) for x, z in ((0.075, 1.53), (0.115, 1.44), (0.13, 1.32), (0.125, 1.2), (0.11, 1.08)) for sx in (-1, 1)]
            spots += [("b", sx * x, z) for x, z in ((0.1, 1.46), (0.12, 1.12)) for sx in (-1, 1)]
        else:
            spots = [("f", sx * x * bx, B.z + z * bz) for x, z in ((0.26, 0.62), (0.46, 0.3), (0.56, -0.05), (0.5, -0.4)) for sx in (-1, 1)]
            spots += [("t", sx * 0.3 * bx, B.y + y * by) for y in (-0.3, 0.0) for sx in (-1, 1)] + [(sd, B.y - 0.1 * by, B.z + 0.2 * bz) for sd in ("r", "l")]
        for p, n in d.stamp(sewn, spots):
            d.body.append(d.S.cyl("stud", "#c9ced8", p + n * 0.02 * g, 0.03 * g, 0.045 * g, 0.004 * g, rot=n.to_track_quat("Z", "Y").to_euler(), cls="chrome", seg=6))
    if "sequinned" in words or "sequined" in words:
        # Sequins: small pale glints all over the cloth, each a four-pointed twinkle.
        sq = mix(c, "#ffffff", 0.62)
        g = d.f if not d.up else 0.5
        ru = d.rnd.uniform
        if d.up:
            spots = [("f", ru(-0.2, 0.2), ru(0.6, 1.5)) for _ in range(12)] + [("b", ru(-0.2, 0.2), ru(0.6, 1.4)) for _ in range(6)] + [(sd, ru(-0.1, 0.12), ru(0.6, 1.1)) for sd in ("r", "l") for _ in range(3)]
        else:
            spots = [("f", ru(-0.75, 0.75) * bx, B.z + ru(-0.7, 0.6) * bz) for _ in range(9)] + [(sd, B.y + ru(-0.4, 0.7) * by, B.z + ru(-0.5, 0.6) * bz) for sd in ("r", "l") for _ in range(5)]
            spots += [("t", ru(-0.5, 0.5) * bx, B.y + ru(-0.2, 0.7) * by) for _ in range(6)]
        for i, (p, n) in enumerate(d.stamp(sewn, spots)):
            t1 = n.cross(V(0.3, 0.2, 1))
            t1 = t1.normalized() if t1.length > 1e-4 else V(1, 0, 0)
            t2 = n.cross(t1)
            sz = (0.04 if i % 3 else 0.055) * g
            o = p + n * (0.004 + d.thick * 0.5)
            d.body.append(d.blade("sequin", sq, o - t1 * sz, o + t1 * sz, sz * 0.62, cls="shine", flat=n, thick=0.12))
            d.body.append(d.blade("sequin", sq, o - t2 * sz * 0.7, o + t2 * sz * 0.7, sz * 0.5, cls="shine", flat=n, thick=0.12))
    if band:
        if "epaulettes" in ctx:
            # Epaulettes: a fringed gold pad on each shoulder.
            g = d.f / 1.3 if not d.up else 0.5
            for sx in (-1, 1):
                hit = d.stamp(d.over, [("t", sx * 0.265, 0.02)] if d.up else [("t", sx * 0.52 * bx, B.y - 0.18 * by)])
                if not hit:
                    continue
                p, n = hit[0]
                d.body.append(d.ball("epaulette", "#ffc83a", p + n * 0.012 * g, 1, (0.17 * g, 0.14 * g, 0.04 * g), n.to_track_quat("Z", "Y").to_euler(), cls="gold"))
                d.body.append(d.bit("epaulettebutton", "#fff1a8", p + n * 0.05 * g - V(sx * 0.07, 0, 0) * g, 0.028 * g, cls="gold"))
                # The fringe: a close row of short cords hanging from its outer edge.
                for k in range(9):
                    a = math.radians(-76 + 19 * k)
                    q_ = p + V(sx * 0.165 * math.cos(a), 0.135 * math.sin(a), -0.012) * g
                    d.body.append(d.S.cyl("epaulettefringe", "#f2b21f", q_ + V(sx * 0.012 * math.cos(a), 0.01 * math.sin(a), -0.05) * g, 0.017 * g, 0.1 * g, 0.012 * g, cls="gold", seg=5))
        if "straps" in ctx:
            # Straps crossed on the chest, a badge where they meet.
            m2 = re.search(r"([a-z]+) straps", ctx)
            wc = COLOURS.get(m2.group(1), "#f6f4f0") if m2 else "#f6f4f0"
            if d.up:
                a0, a1, w = (0.17, 1.57), (-0.17, 1.04), 0.038
            else:
                a0, a1, w = (0.46 * bx, B.z + 0.64 * bz), (-0.44 * bx, B.z - 0.58 * bz), 0.085 * d.f
            for sx in (-1, 1):
                hits = d.stamp(sewn, [("f", sx * (a0[0] + (a1[0] - a0[0]) * i / 10), a0[1] + (a1[1] - a0[1]) * i / 10) for i in range(11)])
                if len(hits) >= 4:
                    d.trim("crossstrap", wc, [p + n * 0.006 for p, n in hits], w, flat=[n for p, n in hits])
            mid = d.stamp(sewn, [("f", 0.0, (a0[1] + a1[1]) / 2)])
            if mid:
                d.body += d.star("strapbadge", "#ffd23f", mid[0][0] + mid[0][1] * (0.012 + w * 0.2), w * 0.85, cls="gold", axis=mid[0][1])
    lift = d.thick * 0.5 + 0.004
    if rib:
        # The waistband: ribbing round the hem.
        r = 0.036 * d.f if not d.up else 0.017
        d.trim("ribbing", rib, [p + off(p) * (d.thick * 0.5 + r * 0.3) for p in (fn(i / 24, 0.985) for i in range(25))], r, wob=wob)
    if edge:
        # Piping along the crossed front of a gi and round its hem.
        if d.up:
            lines = [[(0.088, 1.572), (0.05, 1.46), (-0.02, 1.3), (-0.085, 1.16), (-0.13, 1.05)], [(-0.088, 1.572), (-0.046, 1.47), (-0.002, 1.385)]]
        else:
            lines = [[(0.3 * bx, B.z + 0.62 * bz), (0.16 * bx, B.z + 0.3 * bz), (-0.04 * bx, B.z - 0.05 * bz), (-0.26 * bx, B.z - 0.4 * bz), (-0.42 * bx, B.z - 0.62 * bz)],
                     [(-0.3 * bx, B.z + 0.62 * bz), (-0.14 * bx, B.z + 0.34 * bz), (0.03 * bx, B.z + 0.1 * bz)]]
        r = 0.016 * d.f if not d.up else 0.008
        for line in lines:
            pts = [p + n * r * 0.5 for p, n in d.stamp(sewn, [("f", x, z) for x, z in line])]
            if len(pts) >= 2:
                d.trim("piping", edge, catmull(pts, 3), r)
        hem = [fn(i / 24, 0.985) for i in range(25)]
        d.trim("piping", edge, [p + off(p) * (d.thick * 0.5 + r * 0.4) for p in hem], r, wob=wob)
    if pipe:
        # Piping: a line of it down the front, between the buttons, and round the hem.
        r = 0.014 * d.f if not d.up else 0.007
        zs = (1.55, 1.42, 1.3, 1.18, 1.06, 0.99) if d.up else [B.z + bz * t for t in (0.66, 0.4, 0.14, -0.12, -0.38, -0.62)]
        line = [p + n * r * 0.5 for p, n in d.stamp(sewn, [("f", 0.0, z) for z in zs])]
        if len(line) >= 2:
            d.trim("piping", pipe, catmull(line, 2), r)
        hem = [fn(i / 24, 0.985) for i in range(25)]
        d.trim("piping", pipe, [p + off(p) * (d.thick * 0.5 + r * 0.4) for p in hem], r, wob=wob)
    if "tiles" in mods:
        # Tile flowers painted on the cloth, where they show.
        tc = mods["tiles"] if isinstance(mods["tiles"], str) else "#2f6bff"
        if d.up:
            spots, r = [("f", -0.1, 1.36), ("f", 0.11, 1.22), ("f", -0.13, 0.84), ("f", 0.1, 0.7), ("f", -0.03, 0.58), ("b", -0.1, 0.72), ("r", 0.02, 0.62), ("l", 0.04, 0.68)], 0.052
        else:
            spots, r = [("f", -0.42 * bx, B.z - 0.05 * bz), ("f", 0.4 * bx, B.z - 0.45 * bz), ("r", B.y + 0.45 * by, B.z + 0.25 * bz), ("r", B.y - 0.3 * by, B.z - 0.2 * bz),
                        ("l", B.y - 0.22 * by, B.z + 0.3 * bz), ("l", B.y + 0.62 * by, B.z - 0.12 * bz), ("t", 0.25 * bx, B.y + 0.36 * by), ("t", -0.3 * bx, B.y - 0.05 * by)], 0.1 * d.f
        for i, (p, n) in enumerate(d.stamp(sewn, spots)):
            _tile_flower(d, d.body, p, n, r * (1.0 if i % 2 == 0 else 0.84), tc)
    if "wave" in mods:
        # A wave at the hem: one line rolling along it (on four legs along
        # the hem behind and forward along each side's edge).
        wc = mods["wave"] if isinstance(mods["wave"], str) else "#2f6bff"
        g = d.f if not d.up else 0.5
        if d.up:
            lines = [[fn(i / 48, 0.925 + 0.035 * math.sin(i / 48 * 10 * math.tau)) for i in range(49)]]
        else:
            lines = [[fn(i / 44, 0.925 + 0.04 * math.sin(i / 44 * 9 * math.tau)) for i in range(3, 42)]]
            for u0, sg in ((0.055, 1), (0.945, -1)):
                lines.append([fn(u0 + sg * 0.022 * math.sin(j / 20 * 4 * math.tau), (nf + 0.5 + (nv * 0.9 - nf - 0.5) * j / 20) / nv) for j in range(21)])
        for pts in lines:
            ns = [off(p) for p in pts]
            d.trim("hemwave", wc, [p + n * (d.thick * 0.5 + 0.004) for p, n in zip(pts, ns)], 0.036 * g, flat=ns)
    if "flowers" in mods:
        # Peonies worked into the cloth, where they show.
        fc = mods["flowers"] if isinstance(mods["flowers"], str) else "#ffc83a"
        fcls = "gold" if _near(fc, "#ffc83a", 0.1) else "paint"
        if d.up:
            spots, r = [("f", -0.1, 1.36), ("f", 0.11, 1.22), ("f", -0.13, 0.84), ("f", 0.1, 0.7), ("f", -0.03, 0.58), ("b", -0.1, 0.72), ("r", 0.02, 0.62), ("l", 0.04, 0.68)], 0.05
        else:
            spots, r = [("f", -0.42 * bx, B.z - 0.05 * bz), ("f", 0.4 * bx, B.z - 0.45 * bz), ("r", B.y + 0.45 * by, B.z + 0.25 * bz), ("r", B.y - 0.3 * by, B.z - 0.2 * bz),
                        ("l", B.y - 0.22 * by, B.z + 0.3 * bz), ("l", B.y + 0.62 * by, B.z - 0.12 * bz), ("t", 0.25 * bx, B.y + 0.36 * by)], 0.1 * d.f
        for i, (p, n) in enumerate(d.stamp(sewn, spots)):
            rr = r * (1.0 if i % 2 == 0 else 0.84)
            d.body.append(d.rosette("peony", fc, p + n * (rr * 0.07 + 0.003), rr, n, cls=fcls))
            d.body.append(d.S.cyl("peonyheart", mix(fc, "#ffffff", 0.5), p + n * (rr * 0.17 + 0.004), rr * 0.3, rr * 0.1, rot=n.to_track_quat("Z", "Y").to_euler(), cls=fcls, seg=8))
    if "waves" in mods:
        # Waves: lines that roll round the cloth, low on it.
        wc = mods["waves"] if isinstance(mods["waves"], str) else "#f6f4f0"
        g = d.f if not d.up else 0.5
        if d.up:
            spots = [("f", -0.1, 0.86), ("f", 0.12, 0.7), ("f", -0.03, 0.57), ("f", 0.1, 1.3), ("b", 0.08, 0.7), ("r", 0.02, 0.62), ("l", 0.02, 0.68)]
        else:
            spots = [("f", -0.36 * bx, B.z - 0.1 * bz), ("f", 0.34 * bx, B.z - 0.5 * bz), ("r", B.y + 0.42 * by, B.z + 0.2 * bz), ("r", B.y - 0.25 * by, B.z - 0.25 * bz),
                     ("l", B.y - 0.15 * by, B.z + 0.22 * bz), ("l", B.y + 0.56 * by, B.z - 0.2 * bz), ("t", 0.2 * bx, B.y + 0.34 * by)]
        L, amp = 0.36 * g, 0.042 * g
        for side, a, b in spots:
            # Two rolling lines to a mark, the lower one shorter.
            for k, (drop, part, w, turns, m) in enumerate(((0.0, 1.0, 0.04, 1.5, 12), (0.1, 0.6, 0.03, 1.0, 8))):
                hits = d.stamp(sewn, [(side, a + (i / m - 0.5) * L * part + k * 0.1 * L, b - drop * g + amp * (1 - 0.25 * k) * math.sin(i / m * turns * math.tau)) for i in range(m + 1)])
                if len(hits) >= 6:
                    d.trim("wave", wc, [p + n * 0.004 for p, n in hits], w * g, flat=[n for p, n in hits])
    if "moons" in mods:
        # Moons and a star or two, worked in gold.
        mc = mods["moons"] if isinstance(mods["moons"], str) else "#ffd23f"
        mc = "#ffd23f" if _near(mc, c, 0.4) else mc
        if d.up:
            spots, r = [("f", -0.1, 1.34), ("f", 0.1, 0.86), ("f", 0.1, 1.2), ("f", -0.08, 0.66), ("b", 0.1, 0.72), ("r", 0.03, 0.6)], 0.042
        else:
            spots, r = [("f", -0.4 * bx, B.z - 0.08 * bz), ("f", 0.36 * bx, B.z - 0.45 * bz), ("f", 0.42 * bx, B.z + 0.12 * bz), ("r", B.y + 0.42 * by, B.z + 0.22 * bz),
                        ("l", B.y - 0.12 * by, B.z + 0.3 * bz), ("l", B.y + 0.6 * by, B.z - 0.1 * bz), ("t", -0.22 * bx, B.y + 0.3 * by)], 0.085 * d.f
        for i, (p, n) in enumerate(d.stamp(sewn, spots)):
            if i % 3 == 2:
                d.body += d.star("robestar", mc, p + n * r * 0.16, r * 0.6, cls="gold", axis=n)
            else:
                d.body.append(d.crescent("robemoon", mc, p + n * (r * 0.08 + 0.003), r, n, turn=0.5 + 1.1 * i, cls="gold"))
    if "fleurs" in mods:
        # Fleurs-de-lis: a large one on the breast, smaller ones at the sides.
        fc = second if (second and plate) else "#ffc83a"
        spots = [("f", 0.0, 1.33)] if d.up else [("f", 0.0, B.z - 0.22 * bz), ("f", 0.52 * bx, B.z - 0.02 * bz), ("f", -0.52 * bx, B.z - 0.02 * bz)]
        for i, (p, n) in enumerate(d.stamp(sewn, spots)):
            _fleur(d, p, n, (0.085 if d.up else 0.26 * d.f) if i == 0 else 0.15 * d.f, fc, fine=i == 0)
    if "drape" in mods:
        _drape(d, fn, nv, tmax, mods["drape"] if isinstance(mods["drape"], str) else shade(c, 1, 0.75), off, v_at, wob)


def _tile_flower(d, to, p, n, r, colour, heart="#ffd23f"):
    """A flower as it is painted on a tile: four round petals, a leaf between
    each pair, a dot in the middle. Lies at p on a surface whose way out is n."""
    to.append(d.rosette("tileflower", colour, p + n * (r * 0.07 + 0.003), r, n, petals=4))
    z = V(0, 0, 1) - n * n.z
    z = z.normalized() if z.length > 1e-4 else V(0, 1, 0)
    x = n.cross(z)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        dv = x * math.cos(a) + z * math.sin(a)
        to.append(d.blade("tileleaf", mix(colour, "#ffffff", 0.45), p + n * (r * 0.05 + 0.003) + dv * r * 0.3, p + n * (r * 0.05 + 0.003) + dv * r * 1.0, r * 0.26, cls="paint", flat=n, thick=0.12))
    to.append(d.S.cyl("tileheart", heart, p + n * (r * 0.16 + 0.004), r * 0.24, r * 0.1, rot=n.to_track_quat("Z", "Y").to_euler(), cls="paint", seg=8))


def _shirt_front(d, sewn, c, stripe, bc, gold):
    """A coat worn open over a striped shirt: the shirt shows down the front,
    in stripes across it, between the coat's edges and their buttons."""
    B, bx, bz = d.B, d.bs.x, d.bs.z
    if d.up:
        W, z0, z1, g = 0.07, 1.545, 0.985, 0.5
    else:
        W, z0, z1, g = 0.3 * bx, B.z + 0.66 * bz, B.z - 0.74 * bz, d.f
    nu, nv, th = 6, 12, 0.008 * g
    grid = {}

    def fn(u, v):
        i, j = round(u * nu), round(v * nv)
        if (i, j) not in grid:
            hit = d.stamp(sewn, [("f", (i / nu - 0.5) * 2 * W, z0 + (z1 - z0) * j / nv)])
            grid[(i, j)] = hit[0][0] + hit[0][1] * (0.004 + th / 2) if hit else None
        return grid[(i, j)]
    objs = cloth(d.S, "shirtfront", fn, nu, nv, lambda i, j: stripe if j % 2 == 0 else "#f6f4f0", th)
    d.body.extend(objs)
    d.over.extend(objs)
    # The coat's edges either side of it, and a row of buttons on each.
    r = 0.013 * g
    for sx in (-1, 1):
        edge = [p + n * (r * 0.6 + th) for p, n in d.stamp(sewn, [("f", sx * (W + r * 0.4), z0 + (z1 - z0) * j / 8) for j in range(9)])]
        if len(edge) >= 2:
            d.trim("coatedge", shade(c, 1, 0.74), edge, r)
        for p, n in d.stamp(sewn, [("f", sx * (W + 0.085 * g if not d.up else W + 0.04), z0 + (z1 - z0) * t) for t in (0.3, 0.52, 0.74)]):
            d.body.append(d.bit("button", bc, p + n * d.thick * 0.7, 0.034 * d.f if not d.up else 0.016, cls="gold" if gold else "plastic"))


def _bellows(d, name, pts, r0, r1, colour, folds=None, cls="rubber", squeeze=0.74):
    """A bellows along pts, r0 thick at its start and r1 at its end: a tube
    pleated into rings."""
    run = [0.0]
    for a, b in zip(pts, pts[1:]):
        run.append(run[-1] + (b - a).length)
    L = run[-1]
    folds = folds or max(3, round(L / ((r0 + r1) * 0.42)))
    path, rad = [], []
    for k in range(2 * folds + 1):
        x = L * k / (2 * folds)
        i = min(len(pts) - 2, max(j for j in range(len(run)) if run[j] <= x + 1e-9))
        t = (x - run[i]) / max(1e-9, run[i + 1] - run[i])
        path.append(pts[i] + (pts[i + 1] - pts[i]) * t)
        rad.append((r0 + (r1 - r0) * k / (2 * folds)) * (1.0 if k % 2 == 0 else squeeze))
    o = d.S.band(name, colour, path, lambda t: rad[min(len(rad) - 1, int(t * (len(rad) - 1) + 0.5))], cls=cls, sides=8)
    d.body.append(o)
    d.over.append(o)
    return o


def _egg(d, c, ringc):
    """A robot's body: in place of the fleece one smooth shell the shape of an
    egg, a ring of colour round it, a collar of that colour where the head
    turns on it, and bellows for limbs."""
    S, A = d.S, d.A
    old = A["body"]
    paint = S.material(c, "paint")
    if d.up:
        cen, r = V(0, 0.02, 1.15), V(0.37, 0.31, 0.45)
        fat = lambda t: 1 - 0.16 * t                 # the fat end down
        egg = freeze(sphere(S._name("shell"), paint, cen, 1, tuple(r), seg=32, ring=18))
        for v in egg.data.vertices:
            k = fat((v.co.z - cen.z) / r.z)
            v.co.x, v.co.y = cen.x + (v.co.x - cen.x) * k, cen.y + (v.co.y - cen.y) * k
        egg.data.update()

        def half(z):
            t = max(-1.0, min(1.0, (z - cen.z) / r.z))
            k = math.sqrt(max(0.0, 1 - t * t)) * fat(t)
            return r.x * k, r.y * k
        d.shell = half
        # The woolly collar and tail go with the fleece; so do the arms and
        # hands the body was built with (a robot's are bellows and tools).
        gone = ("ruff", "elbowtuft", "tail", "forearm", "palm", "finger", "nail", "thumb")
    elif d.style == "hand":
        # Hand of YHWH's fleece is an egg already: its own shape, a hair larger.
        egg = shell(old, S._name("shell"), paint, d.B, 1.04)
        gone = ("curl", "cuff")
    else:
        cen, r = d.B + V(0, 0.02, 0.09), V(d.bs.x * 1.07, d.bs.y * 1.1, d.bs.z * 0.95)
        egg = freeze(sphere(S._name("shell"), paint, cen, 1, tuple(r), seg=32, ring=18))
        gone = ()
    for o in [o for o in d.body if o is not None and (o is old or o.name.split(".")[0] in gone)]:
        d.body.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)
    d.body.append(egg)
    A["body"] = egg
    d.hard = True
    if d.up:
        z = 1.25
        rx, ry = d.shell(z)
        d.body.append(S.torus("shellring", ringc, V(0, 0.02, z), rx + 0.004, 0.017, scale=(1, ry / rx, 1), cls="paint", seg=40, ring=6))
        d.body.append(S.torus("shellcollar", ringc, V(0, 0.0, 1.6), 0.108, 0.024, rot=(0.12, 0, 0), cls="paint", seg=22, ring=6))
    else:
        g = d.f / 1.3
        o_ = V(0, d.B.y - d.bs.y * 0.22, d.B.z)
        loop = []
        for i in range(36):
            dv = V(math.sin(i / 36 * math.tau), 0, math.cos(i / 36 * math.tau))
            hit, _ = hit_any([egg], o_ + dv * 3, -dv, 6)
            if hit is not None:
                loop.append(hit + dv * 0.008 * g)
        if len(loop) >= 12:
            d.body.append(S.band("shellring", ringc, loop + loop[:1], 0.032 * g, cls="paint", sides=6))
        R, nc = _neck_ring(d)
        d.body.append(S.torus("shellcollar", ringc, nc + V(0, 0.01, -0.03 * d.f), R * 1.04, 0.045 * d.f, rot=(0.25, 0, 0), cls="paint", seg=24, ring=6))
    _robot_limbs(d, ringc)


def _robot_limbs(d, cuff, colour="#9a98a0"):
    """A robot's arms and legs: grey bellows, a ring of colour where each ends."""
    S = d.S
    if d.up:
        arms = []
        for sho, elb, wri in d.A["arms"]:
            s = 1 if sho.x > 0 else -1
            # Out of the shell's side on a ball joint and down, held clear of it.
            a, b, w = V(s * 0.335, 0.03, 1.38), V(s * 0.5, 0.0, 1.14), V(s * 0.54, -0.1, 0.9)
            arms.append((a, b, w))
            d.body.append(S.sphere("joint", colour, a, 0.1, cls="paint", seg=14, ring=8))
            _bellows(d, "bellows", [a, b, w + (b - w) * 0.1], 0.1, 0.078, colour)
            d.body.append(S.torus("bellowscuff", cuff, w + (b - w) * 0.08, 0.068, 0.02, rot=(w - b).to_track_quat("Z", "Y").to_euler(), cls="paint", seg=14, ring=5))
        d.A["arms"] = arms
        for (kn, an), (c0, r0) in zip(d.A["shins"], d.A["thighs"]):
            _bellows(d, "bellows", [c0 + V(0, 0, 0.1), kn + V(0, 0.005, 0.0), an + V(0, 0, 0.08)], 0.1, 0.09, colour, squeeze=0.8)
            d.body.append(S.torus("bellowscuff", cuff, an + V(0, 0, 0.07), 0.08, 0.022, cls="paint", seg=14, ring=5))
        return
    for leg in d.A.get("legs4", []):
        pts, r = leg["pts"], leg["r"]
        if len(pts) == 2:
            path, r0, r1 = [pts[0], pts[0] + (pts[1] - pts[0]) * 0.74], r * 1.5, r * 1.4
        else:
            path, r0, r1 = [pts[0], pts[1], pts[1] + (pts[2] - pts[1]) * 0.62], r * 1.8, r * 1.3
        _bellows(d, "bellows", path, r0, r1, colour)
        d.body.append(S.torus("bellowscuff", cuff, path[-1], r1 * 0.95, 0.02 * d.f, rot=(path[-1] - path[-2]).to_track_quat("Z", "Y").to_euler(), cls="paint", seg=14, ring=5))


def _fleur(d, p, n, s, colour, fine=True):
    """A fleur-de-lis s tall, lying on a surface at p (n the way out of it)."""
    z = V(0, 0, 1) - n * n.z
    z = z.normalized() if z.length > 1e-4 else V(0, 1, 0)
    x = n.cross(z) * -1
    o = p + n * (0.014 * s + 0.002)
    at = lambda a, b: o + x * (a * s) + z * (b * s)
    petal = (lambda a, b, w: d.leaf("fleur", colour, a, b, w, cls="paint", flat=n, seg=8, ring=6)) if fine else (lambda a, b, w: d.blade("fleur", colour, a, b, w, cls="paint", flat=n, thick=0.1))
    d.body.append(petal(at(0, -0.12), at(0, 0.5), 0.26 * s))                      # the middle petal
    for sd in (-1, 1):
        d.body.append(petal(at(sd * 0.05, -0.1), at(sd * 0.37, 0.3), 0.2 * s))    # one curling out to each side
    d.body.append(petal(at(0, -0.5), at(0, -0.08), 0.18 * s))                     # the foot
    d.body.append(d.S.box("fleurband", "#ffc83a", at(0, -0.1) + n * 0.012 * s, (0.42 * s, 0.04 * s, 0.085 * s), d.lie(n), cls="gold", bevel=0))


def _drape(d, fn, nv, tmax, colour, off, v_at, wob):
    """A length of cloth worn over one shoulder, lying on the robe: down
    across the chest one way and round the back the other."""
    lift = d.thick * 1.2
    put = lambda u, v: (lambda p: p + off(p) * lift)(fn(min(1.0, max(0.0, u)), min(0.995, max(0.004, v))))
    if d.up:
        vh = v_at(1.0)
        strips = [lambda a, b: put((0.69 - 0.41 * b) % 1.0, 0.04 + (vh - 0.04) * b + (a - 0.5) * 0.12 * (0.5 + 0.5 * b)),
                  lambda a, b: put((0.71 + 0.57 * b) % 1.0, 0.04 + (vh - 0.04) * b + (a - 0.5) * 0.12 * (0.5 + 0.5 * b))]
        knot, kr = put(0.7, 0.04), 0.045
    else:
        nf = d.nf
        tm = lambda k: math.pi if k <= 1 else math.pi + (tmax - math.pi) * min(1.0, (k - 1) / nf)

        def tm_at(v):
            jf = min(nv - 1e-6, max(0.0, v * nv))
            return tm(int(jf)) + (tm(int(jf) + 1) - tm(int(jf))) * (jf - int(jf))
        # Across the chest the cloth runs straight as it is seen from the
        # front: there the garment's rows are rings round the chest's middle.
        v0 = (nf + 0.4) / nv
        th0 = 0.22 * 2 * tm_at(v0)
        S_, E_ = V(v0 * math.sin(th0), v0 * math.cos(th0), 0), V(0.3 * math.sin(-2.1), 0.3 * math.cos(-2.1), 0)
        side = V(-(E_ - S_).y, (E_ - S_).x, 0).normalized()

        def chest(a, b):
            c = S_ + (E_ - S_) * b + side * ((a - 0.5) * 0.105)
            v = c.length
            return put(0.5 + math.atan2(c.x, c.y) / (2 * tm_at(v)), v)
        strips = [chest, lambda a, b: put(0.72 - 0.6 * b, v0 + 0.6 * b + (a - 0.5) * 0.15)]
        knot, kr = put(0.72, v0), 0.085 * d.f
    for strip in strips:
        objs = cloth(d.S, "drape", strip, 3, 12, lambda i, j: colour, d.thick, "fabric", wob)
        d.body.extend(objs)
        d.over.extend(objs)
    # Where it is gathered on the shoulder.
    d.body.append(d.ball("drapefold", shade(colour, 1, 0.9), knot, kr, (1, 1, 0.7), cls="fabric"))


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
    limbs = _lower_limbs(d, "all" if not d.up or (kind == "wraps" and "forearm" in q["ctx"]) else "leg")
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


@piece("bracers")
def _bracers(d, q):
    """A cuff of metal on each forearm (each front leg), over the sleeve: a
    star on it when the look says so."""
    c = d.col(q["colour"], "#c9ced8")
    for top, bot, r in _lower_limbs(d, "arm"):
        a, b = top + (bot - top) * (0.3 if d.up else 0.12), top + (bot - top) * (0.86 if d.up else 0.72)
        R = (0.094 if d.up else r * 1.22 + 0.03 * d.f)
        d.body.append(d.S.tube("bracer", c, [a, (a + b) / 2, b], lambda t, R=R: R * (1.0 + 0.13 * max(0.0, abs(2 * t - 1) * 2 - 1)), cls="metal", sides=10, res=2))
        if "stars" in q["mods"]:
            mid = (a + b) / 2
            d.body += d.star("bracerstar", "#fff1a8", mid + V(0, -R * 1.02, 0), R * 0.62, axis=V(0, -1, 0))


@piece("compass")
def _compass(d, q):
    """A compass hung at the chest: a gold case, a pale face, a needle."""
    c = d.col(q["colour"], "#ffc83a")
    p, n = d.chest_point(0.16 if not d.up else 0.14)
    g = d.f if not d.up else 0.5
    R = 0.1 * g
    rot = n.to_track_quat("Z", "Y").to_euler()
    at = p + n * 0.03 * g
    d.body.append(d.S.cyl("compass", c, at, R, 0.045 * g, rot=rot, cls="gold", seg=14))
    d.body.append(d.S.cyl("compassface", "#fff6dc", at + n * 0.024 * g, R * 0.8, 0.008 * g, rot=rot, cls="paint", seg=14))
    z = V(0, 0, 1) - n * n.z
    z = z.normalized() if z.length > 1e-4 else V(0, 1, 0)
    x = n.cross(z) * -1
    aim = (z * 0.8 + x * 0.6).normalized()
    hub = at + n * 0.034 * g
    d.body.append(d.blade("needle", "#e5302a", hub, hub + aim * R * 0.68, R * 0.3, cls="paint", flat=n, thick=0.2))
    d.body.append(d.blade("needle", "#3a3340", hub, hub - aim * R * 0.68, R * 0.3, cls="paint", flat=n, thick=0.2))
    # The ring it hangs by, and its cord up to the neck.
    top = at + z * R * 1.12
    d.body.append(d.bit("compassring", c, top, R * 0.2, cls="gold"))
    Rn, cen = _neck_ring(d)
    d.body.append(d.S.tube("compasscord", "#8a6a3a", [top, top + (cen + V(0, -Rn, 0) - top) * 0.5 + n * 0.02 * g, cen + V(0, -Rn * 0.95, -0.02 * g)], 0.011 * g, cls="leather", sides=5, res=2))


@piece("map")
def _map(d, q):
    """A treasure map, held open at the side: a curling sheet of parchment,
    a dotted trail across it to a red cross."""
    g = d.f / 1.3 if not d.up else 0.55
    c = d.col(q["colour"], "#f2e2b8")
    cen = d.side + (V(0.3, -0.16, 0.34) * g if not d.up else V(0.03, -0.1, 0.13))
    W, Hh = 0.46 * g, 0.38 * g
    T = Euler((-0.25, 0, -0.32)).to_matrix()

    def fn(u, v):
        x, z = (u - 0.5) * W, (0.5 - v) * Hh
        # Curling forward at both ends, as a rolled sheet does.
        return cen + T @ V(x, -0.16 * W * (2 * u - 1) ** 2 - 0.05 * Hh * math.sin(v * 3.0), z)
    d.body.append(d.S.sheet("map", c, fn, 6, 3, 0.008 * g, cls="fabric"))
    on = lambda u, v: fn(u, v) + T @ V(0, -0.01 * g, 0)
    ink = "#7a5a3a"
    for u0, v0 in ((0.2, 0.72), (0.31, 0.6), (0.42, 0.62), (0.52, 0.5), (0.6, 0.38)):
        d.body.append(d.S.box("maptrail", ink, on(u0, v0), (0.03 * g, 0.006 * g, 0.014 * g), T.to_euler(), cls="paint", bevel=0))
    for turn in (0.78, -0.78):
        d.body.append(d.S.box("mapcross", "#e5302a", on(0.74, 0.3), (0.085 * g, 0.007 * g, 0.02 * g), (T @ Matrix.Rotation(turn, 3, "Y")).to_euler(), cls="paint", bevel=0))
    d.body.append(d.blade("mapmark", "#5fae3a", on(0.24, 0.3), on(0.24, 0.12), 0.07 * g, cls="paint", flat=T @ V(0, -1, 0), thick=0.08))


@piece("mist")
def _mist(d, q):
    """Mist lying round the feet: low, pale, a few soft banks of it."""
    c = d.col(q["colour"], "#e4e9f2")
    if d.up:
        spots = [(0.3, -0.2, 0.15), (-0.34, -0.12, 0.13), (0.32, 0.22, 0.14), (-0.26, 0.26, 0.15), (0.02, -0.36, 0.12)]
        g = 1.0
    else:
        x, y = d.bs.x, d.bs.y
        g = d.f / 1.3
        spots = [(0.95 * x, d.B.y - 0.55 * y, 0.27), (-1.0 * x, d.B.y - 0.3 * y, 0.24), (0.9 * x, d.B.y + 0.5 * y, 0.26), (-0.85 * x, d.B.y + 0.62 * y, 0.28), (0.1 * x, d.B.y - 1.0 * y, 0.22)]
    for px, py, r in spots:
        r *= g
        d.body.append(d.S.sphere("mist", c, V(px, py, r * 0.42), r, (1.25, 1.0, 0.5), cls="mist", seg=12, ring=7))


def _line(d, objs, colour, cls="fabric"):
    """Line a cloth: its faces that look in at the body take the lining's colour."""
    lining = d.S.material(colour, cls)
    for o in objs:
        me = o.data
        me.materials.append(lining)
        k = len(me.materials) - 1
        mw = world_matrix(o)
        rot = mw.to_3x3()
        for poly in me.polygons:
            cen = mw @ poly.center
            to = (V(0, 0.02, cen.z) if d.up else V(0, cen.y, d.B.z)) - cen
            if to.length > 1e-6 and (rot @ poly.normal).dot(to.normalized()) > 0.3:
                poly.material_index = k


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
    # A shawl or a capelet: over the shoulders and no further, round to the
    # front of them, lying on the arms and on what is worn.
    short = any(w in ("shawl", "capelet") for w in q["clause"].split())
    if d.up:
        ax = V(0, 0.02, 0)
        z_top, z_hem, pmax = (1.6, 1.17, math.radians(118)) if short else (1.6, 0.5, math.radians(78))
        nu, nv = 18, 12
        worn = [o for o in d.body if o is not None and o is not wool and o.type == "MESH" and tris(o) >= 40] if short else []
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
                if worn:
                    hp, _ = hit_any(worn, ax + V(0, 0, z) + dv * 3, -dv, 6)
                    if hp is not None:
                        on = max(on, (hp - ax - V(0, 0, z)).length + d.thick * 0.5 + 0.01)
                a, b = (0.3 + 0.07 * v, 0.22 + 0.06 * v) if short else (0.33 + 0.18 * v, 0.25 + 0.16 * v)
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
        tmax = 1.72 if short else 1.45
        y0, y1 = B.y - bs.y * 0.42, B.y + bs.y * (0.26 if short else 1.0)
        nu, nv = 16, 12
        off = 0.035 + 0.012 * d.k
        # A cape goes over the clothes: where a garment lies on the back the
        # cape is cut to the garment, not to the fleece under it.
        under = [o for o in d.over if o is not None and o.type == "MESH" and o.name.split(".")[0] in ("garment", "pants", "skirt")]
        clear = d.thick * 0.5 + 0.006 - off
        R, last = [], None
        for j in range(nv + 1):
            y = y0 + (y1 - y0) * j / nv
            row = []
            for i in range(nu + 1):
                th = (i / nu - 0.5) * 2 * tmax
                dv = V(math.sin(th), 0, math.cos(th))
                ok, p, _ = surface_point(wool, V(0, y, B.z) + dv * 3, -dv, 6)
                r = (p - V(0, y, B.z)).length if ok else 0.0
                if under:
                    hp, _ = hit_any(under, V(0, y, B.z) + dv * 3, -dv, 6)
                    if hp is not None:
                        r = max(r, (hp - V(0, y, B.z)).length + clear)
                row.append(r)
            if last:
                row = [max(r, l * 0.93) for r, l in zip(row, last)]
            R.append(row)
            last = row
        R = _spread(R)

        def fn(u, v):
            e = 0.0 if short else max(0.0, (v - 0.6) / 0.4)   # 0..1 along the free hem
            # The hem is rounded (narrower at the very end) and ripples.
            th = (u - 0.5) * 2 * tmax * (1 - 0.42 * e ** 2.2)
            y = y0 + (y1 - y0) * v
            fall = bs.z * 0.42 * e ** 2
            r = (_grid(R, u, v) + off) * (1 + (0.02 + 0.05 * e) * math.sin(th * 7 + 0.6) * abs(th) / tmax) + 0.05 * bs.x * e
            return V(math.sin(th) * r, y + 0.1 * bs.y * e, B.z + math.cos(th) * r - fall)
    # Lace: its hem is cut in scallops.
    lace = "lace" in q["clause"].split()
    objs = d.sew("cape", fn, nu, nv, (lambda i, j: None if (j == nv - 1 and i % 2 == 0) else c) if lace else (lambda i, j: c))
    g = d.f / 1.3 if not d.up else 0.5
    way = lambda p: (p - (V(0, p.y, d.B.z) if not d.up else V(0, 0.02, p.z))).normalized()
    m = re.search(r"lined in ([a-z]+)", ctx)
    if m and COLOURS.get(m.group(1)):
        _line(d, objs, COLOURS[m.group(1)])
    m = re.search(r"([a-z]+) flowers\b", ctx)
    if m and COLOURS.get(m.group(1)):
        # Flowers worked on it.
        fc = COLOURS[m.group(1)]
        fcls = "gold" if _near(fc, "#ffc83a", 0.1) else "paint"
        for k, (u0, v0) in enumerate(((0.16, 0.42), (0.5, 0.3), (0.84, 0.42), (0.32, 0.74), (0.68, 0.74), (0.5, 0.86))):
            p = fn(u0, v0)
            n = way(p)
            r = (0.075 if k % 2 == 0 else 0.062) * g
            d.body.append(d.rosette("capeflower", fc, p + n * (d.thick * 0.5 + r * 0.07 + 0.003), r, n, cls=fcls))
            d.body.append(d.bit("capeflowerc", mix(fc, "#ffffff", 0.55), p + n * (d.thick * 0.5 + r * 0.1 + 0.003), r * 0.26, cls=fcls))
    m = re.search(r"edged in ([a-z]+)", ctx)
    if m and COLOURS.get(m.group(1)):
        # An edge of braid: round the hem and up both sides.
        ec = COLOURS[m.group(1)]
        r = 0.016 * g
        edge = [fn(0.0, v) for v in (0.08, 0.3, 0.52, 0.76, 1.0)] + [fn(i / 16, 1.0) for i in range(1, 16)] + [fn(1.0, v) for v in (1.0, 0.76, 0.52, 0.3, 0.08)]
        d.body.append(d.S.band("capeedge", ec, [p + way(p) * (d.thick * 0.3) for p in edge], r, cls="gold" if _near(ec, "#ffc83a", 0.1) else "fabric", sides=5))
    if "constellations" in ctx:
        # Constellations: stars joined by fine lines.
        gc = "#ffd23f"
        lift = lambda u0, v0: fn(u0, v0) + way(fn(u0, v0)) * (d.thick * 0.5 + 0.006 * g)
        for group in (((0.14, 0.34), (0.24, 0.56), (0.15, 0.78), (0.31, 0.86)), ((0.44, 0.24), (0.56, 0.44), (0.46, 0.64), (0.6, 0.8)), ((0.86, 0.3), (0.76, 0.5), (0.87, 0.7), (0.74, 0.88))):
            line = []
            for (ua, va), (ub, vb) in zip(group, group[1:]):
                line += [lift(ua + (ub - ua) * t, va + (vb - va) * t) for t in (0.0, 0.34, 0.67)]
            line.append(lift(*group[-1]))
            d.body.append(d.S.band("capeline", gc, line, 0.0055 * g, cls="gold", sides=4))
            for k, (u0, v0) in enumerate(group):
                p = fn(u0, v0)
                d.body += d.star("capestar", gc, p + way(p) * (d.thick * 0.5 + 0.012 * g), (0.04 if k % 2 == 0 else 0.03) * g, cls="gold", axis=way(p))
    if "fringe" in ctx:
        # A fringe: threads hanging from the hem (and, on four legs, down
        # the edges at the sides).
        L = (0.17 if "long fringe" in ctx else 0.1) * g
        runs = [[(i / 18, 1.0, i / 18, 0.86) for i in range(19)]]
        if not d.up:
            runs += [[(u0, v0, u1, v0) for v0 in (0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.94)] for u0, u1 in ((0.0, 0.1), (1.0, 0.9))]
        for run in runs:
            for u0, v0, u1, v1 in run:
                p = fn(u0, v0)
                dv = p - fn(u1, v1)
                if dv.length < 1e-6:
                    continue
                dv = (dv.normalized() + V(0, 0, -0.5 if d.up else -0.25)).normalized()
                d.body.append(d.blade("capefringe", c, p - dv * 0.01 * g, p + dv * L + way(p) * 0.012 * g, 0.03 * g, cls="fabric", flat=way(p), thick=0.14))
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
    elif clasp and clasp.group(1) == "leaf":
        # A leaf of gold where the cape closes.
        p, n = d.chest_point(-0.14)
        g = d.f if not d.up else 0.5
        at = p + n * 0.03 * g
        d.body.append(d.leaf("clasp", "#ffc83a", at + V(-0.075, 0, -0.01) * g, at + V(0.085, 0, 0.035) * g, 0.085 * g, cls="gold", flat=n, seg=8, ring=6))
        d.body.append(d.bit("claspstud", "#ffe07a", at + V(-0.08, 0, -0.012) * g + n * 0.004, 0.02 * g, cls="gold"))


@piece("sash")
def _sash(d, q):
    rope = "rope" in re.findall(r"[a-z]+", q["clause"])
    c = d.col(q["colour"], "#d9c08a" if rope else None)
    kelp = "kelp" in q["ctx"]
    if rope:
        _rope(d, c)
        return
    tools = "tool" in q["clause"].split()
    cls = "leather" if tools else "fabric"
    if d.up:
        Rb, sy, hx, hy = 0.27, 0.78, 0.29, 0.225
        if d.shell:
            # Round a robot's shell: the shell's own size at the waist.
            rx, ry = d.shell(1.02)
            Rb, sy = rx + 0.012, (ry + 0.012) / (rx + 0.012)
            hx, hy = Rb + 0.02, Rb * sy + 0.0144
        d.body.append(d.S.torus("sash", c, V(0, 0.02, 1.02), Rb, 0.03, scale=(1, sy, 1.5), cls=cls, seg=30, ring=6))
        pts = [V(math.cos(a) * hx, 0.02 + math.sin(a) * hy, 1.0) for a in (-1.2, -1.9, 0.6, 2.6)]
        hip = lambda a: (V(math.cos(a) * hx, 0.02 + math.sin(a) * hy, 1.02), V(math.cos(a) / hx, math.sin(a) / hy, 0).normalized())
        g, spots = 0.5, dict(bow=hip(-0.62), buckle=hip(-math.pi / 2), pouch=hip(-0.5), pouch2=hip(math.pi + 0.5))
    else:
        # Round the middle, over whatever is worn; behind a shawl, where one
        # lies on the shoulders.
        wool = [d.A["body"]] + d.over
        cq = d.part("cape")
        y = d.B.y + d.bs.y * (0.46 if cq and any(w in ("shawl", "capelet") for w in cq["clause"].split()) else 0.12)
        ring = []
        for i in range(21):
            th = (i / 20 - 0.5) * 2 * 2.5
            dv = V(math.sin(th), 0, math.cos(th))
            hit, _ = hit_any(wool, V(0, y, d.B.z) + dv * 3, -dv, 6)
            ring.append(V(0, y, d.B.z) + dv * (((hit - V(0, y, d.B.z)).length if hit else d.bs.x) + 0.015))
        d.body.append(d.S.tube("sash", c, ring, 0.055 * d.f, cls=cls, sides=6, res=2))
        pts = [ring[4], ring[9], ring[13], ring[17]]
        hip = lambda i: (ring[i], (ring[i] - V(0, y, d.B.z)).normalized())
        g, spots = d.f, dict(bow=hip(14), buckle=hip(13), pouch=hip(16), pouch2=hip(4))
    if q["mods"].get("bow"):
        _sash_bow(d, c, spots["bow"][0], spots["bow"][1], g)
    if tools:
        _tool_belt(d, c, spots, g)
    if kelp:
        for p in pts:
            d.body.append(d.leaf("kelp", shade(c, 1, 1.15), p, p + V(d.rnd.uniform(-0.04, 0.04), d.rnd.uniform(-0.03, 0.03), -0.16) * d.f, 0.06 * d.f))


def _lay(out):
    """The frame of a thing lying on a surface whose way out is `out`: the way
    across it, the way up it, and the turn that sets a box's sides to them
    (its thin side out)."""
    out = out.normalized()
    rise = V(0, 0, 1) - out * out.z
    rise = rise.normalized() if rise.length > 1e-4 else V(0, 1, 0)
    side = out.cross(rise)
    return side, rise, Matrix((side, out, rise)).transposed()


def _sash_bow(d, c, p, out, g):
    """A sash tied in a bow at the hip: two loops, the knot between them, two
    ends hanging."""
    side, rise, M = _lay(out)
    for s in (-1, 1):
        d.body.append(d.ball("sashbow", c, p + out * 0.035 * g + side * s * 0.1 * g + rise * 0.02 * g, 1, (0.105 * g, 0.045 * g, 0.07 * g), (M @ Matrix.Rotation(-s * 0.35, 3, "Y")).to_euler(), cls="fabric"))
        d.body.append(d.leaf("sashend", c, p + out * 0.03 * g, p + out * 0.03 * g + side * s * 0.08 * g - rise * 0.26 * g, 0.085 * g, cls="fabric", flat=out, seg=8, ring=6))
    d.body.append(d.bit("sashknot", shade(c, 1, 0.85), p + out * 0.05 * g, 0.045 * g, cls="fabric"))


def _tool_belt(d, c, spots, g):
    """What makes a belt a tool belt: a buckle, a pouch at each hip, a spanner
    and a screwdriver standing in one of them."""
    S = d.S
    dark = shade(c, 1, 0.78)
    p, out = spots["buckle"]
    side, rise, M = _lay(out)
    S_ = lambda *a, **k: d.body.append(S.box(*a, **k))
    S_("buckle", "#ffc83a", p + out * 0.02 * g, (0.085 * g, 0.03 * g, 0.1 * g), M.to_euler(), cls="gold", bevel=0.006 * g)
    S_("buckleeye", dark, p + out * 0.036 * g, (0.045 * g, 0.012 * g, 0.055 * g), M.to_euler(), cls="leather", bevel=0)
    for k, key in enumerate(("pouch", "pouch2")):
        p, out = spots[key]
        side, rise, M = _lay(out)
        at = p + out * 0.045 * g - rise * 0.055 * g
        S_("pouch", dark, at, (0.115 * g, 0.07 * g, 0.13 * g), M.to_euler(), cls="leather", bevel=0.012 * g)
        S_("pouchflap", c, at + out * 0.02 * g + rise * 0.04 * g, (0.122 * g, 0.045 * g, 0.055 * g), M.to_euler(), cls="leather", bevel=0.008 * g)
        d.body.append(d.bit("pouchstud", "#ffc83a", at + out * 0.046 * g + rise * 0.022 * g, 0.012 * g, cls="gold"))
        if k == 0:
            stand = at - out * 0.008 * g
            d.body.append(S.cyl("tool", "#c9ced8", stand + rise * 0.1 * g + side * 0.028 * g, 0.011 * g, 0.12 * g, rot=M.to_euler(), cls="chrome", seg=6))
            d.body.append(S.torus("toolhead", "#c9ced8", stand + rise * 0.178 * g + side * 0.028 * g, 0.02 * g, 0.008 * g, rot=(M @ Matrix.Rotation(-math.pi / 2, 3, "X") @ Matrix.Rotation(-0.97, 3, "Z")).to_euler(), cls="chrome", arc=5.08, seg=10, ring=4))
            d.body.append(S.cyl("toolgrip", "#e5302a", stand + rise * 0.105 * g - side * 0.026 * g, 0.018 * g, 0.09 * g, rot=M.to_euler(), cls="plastic", seg=8))


def _rope(d, c):
    """A rope for a belt: two turns round the middle, knotted at one side,
    its ends hanging in tassels."""
    dark = shade(c, 1, 0.84)
    if d.up:
        for z, col in ((1.032, c), (1.0, dark)):
            d.body.append(d.S.torus("rope", col, V(0, 0.02, z), 0.266, 0.018, scale=(1, 0.78, 1), cls="fabric", seg=30, ring=6))
        knot = V(0.1, 0.02 - 0.266 * 0.78 * 0.93 - 0.012, 1.016)
        ends = ((V(0.035, -0.012, -0.19), 0.02), (V(0.085, -0.004, -0.15), 0.02))
        kr, tr = 0.036, 0.012
    else:
        wool = [d.A["body"]] + d.over
        y = d.B.y + d.bs.y * 0.12
        ring = []
        for i in range(21):
            th = (i / 20 - 0.5) * 2 * 2.5
            dv = V(math.sin(th), 0, math.cos(th))
            hit, _ = hit_any(wool, V(0, y, d.B.z) + dv * 3, -dv, 6)
            ring.append(V(0, y, d.B.z) + dv * (((hit - V(0, y, d.B.z)).length if hit else d.bs.x) + 0.015))
        for dy, col in ((-0.034 * d.f, c), (0.034 * d.f, dark)):
            d.body.append(d.S.band("rope", col, [p + V(0, dy, 0) for p in ring], 0.034 * d.f, cls="fabric", sides=6))
        k = ring[15]
        out = (k - V(0, y, d.B.z)).normalized()
        knot = k + out * 0.03 * d.f
        ends = ((V(0.03, -0.05, -0.3) * d.f, 0.036 * d.f), (V(0.045, 0.06, -0.24) * d.f, 0.036 * d.f))
        kr, tr = 0.07 * d.f, 0.022 * d.f
    d.body.append(d.ball("ropeknot", c, knot, kr, (1, 0.85, 0.8), cls="fabric"))
    for dv, r in ends:
        tip = knot + dv
        d.body.append(d.S.tube("ropeend", c, [knot, knot + dv * 0.5 + V(0, -kr * 0.4, 0), tip], tr, cls="fabric", sides=5, res=3))
        d.body.append(d.S.cyl("ropetassel", dark, tip + V(0, 0, -r * 1.1), r * 1.25, r * 2.6, r * 0.6, cls="fabric", seg=8))


@piece("satchel")
def _satchel(d, q):
    c = d.col(q["colour"], "#8a5a34")
    if d.up:
        sp = V(-0.3, 0.04, 0.98)
        d.body.append(d.S.box("satchel", c, sp, (0.07, 0.2, 0.17), cls="leather"))
        d.body.append(d.S.tube("strap", "#5a3a22", [sp + V(0.02, 0, 0.08), V(-0.2, -0.16, 1.3), V(0.12, -0.14, 1.55), V(0.2, 0.08, 1.56), V(-0.05, 0.2, 1.3), sp + V(0.02, 0.06, 0.08)], 0.014, cls="leather", sides=5, res=3))
        top, g = sp + V(-0.004, 0, 0.085), 1.0
    elif "mailbag" in q["clause"].split():
        # A postie's bag hangs on the side the letters are handed out from,
        # outside whatever is worn.
        sp = d.B + V(d.bs.x * 1.0, d.bs.y * 0.16, -d.bs.z * 0.1)
        hit, _ = hit_any([d.A["body"]] + d.over, V(6, sp.y, sp.z), (-1, 0, 0), 12)
        if hit is not None:
            sp.x = hit.x + 0.035
        d.body.append(d.S.box("satchel", c, sp, (0.1, 0.3 * d.w, 0.24 * d.w), cls="leather"))
        d.body.append(d.S.box("satchelflap", shade(c, 1, 0.84), sp + V(0.045, 0, 0.055 * d.w), (0.03, 0.31 * d.w, 0.13 * d.w), cls="leather"))
        d.body.append(d.bit("satchelclasp", "#ffc83a", sp + V(0.064, 0, 0.0), 0.022 * d.w, cls="gold"))
        under, o_, strap = [d.A["body"]] + d.over, V(0, sp.y, d.B.z), []
        for i in range(13):
            th = 1.6 - 3.0 * i / 12                    # up from the bag, over the back, down the far side
            dv = V(math.sin(th), 0, math.cos(th))
            hit, _ = hit_any(under, o_ + dv * 3, -dv, 6)
            if hit is not None:
                strap.append(hit + dv * 0.018)
        if len(strap) >= 4:
            d.body.append(d.S.tube("strap", "#5a3a22", strap, 0.024, cls="leather", sides=5, res=2))
        top, g = sp + V(0.01, 0, 0.12 * d.w), 1.55 * d.w
    else:
        sp = d.B + V(-d.bs.x * 1.0, -d.bs.y * 0.1, -d.bs.z * 0.15)
        d.body.append(d.S.box("satchel", c, sp, (0.1, 0.3 * d.w, 0.24 * d.w), cls="leather"))
        d.body.append(d.S.torus("strap", "#5a3a22", d.B + V(0, -d.bs.y * 0.1, d.bs.z * 0.05), d.bs.x * 1.02, 0.025, rot=(0.0, 0.9, 0), scale=(1, d.bs.y / d.bs.x * 0.5, 1.1), cls="leather", seg=30, ring=5))
        top, g = sp + V(-0.01, 0, 0.12 * d.w), 1.55 * d.w
    if "letters" in q["ctx"].split():
        # Letters standing in it: envelopes, a stamp in the corner of each.
        for k, (dy, lean, h) in enumerate(((-0.055, -0.22, 0.07), (0.0, 0.06, 0.1), (0.055, 0.26, 0.06))):
            p = top + V((k - 1) * 0.013 * g, dy * g, h * g * 0.5)
            d.body.append(d.S.box("letter", "#fffdf2", p, (0.012 * g, 0.105 * g, (h + 0.08) * g), rot=(lean, 0, 0), cls="paint", bevel=0))
            d.body.append(d.S.box("stamp", "#e5302a", p + Matrix.Rotation(lean, 3, "X") @ V((0.007 if top.x > 0 else -0.007) * g, 0.03 * g, (h + 0.08) * g * 0.3), (0.004 * g, 0.03 * g, 0.036 * g), rot=(lean, 0, 0), cls="paint", bevel=0))
    if "scroll" in q["ctx"]:
        # Scrolls standing in it, their ends showing over the flap.
        for dy, lean, h in ((-0.055, -0.25, 0.1), (0.0, 0.08, 0.13), (0.055, 0.3, 0.09)):
            p = top + V(0, dy * g, h * g * 0.5 - 0.02 * g)
            d.body.append(d.S.cyl("scrollend", "#f2e6c8", p, 0.022 * g, (h + 0.08) * g, rot=(lean, 0, 0), cls="fabric", seg=10))
            d.body.append(d.S.torus("scrolltie", "#c4561f", p + V(0, -lean * 0.02 * g, 0.01 * g), 0.023 * g, 0.006 * g, rot=(lean, 0, 0), cls="fabric", seg=10, ring=4))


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
        if a and not b and "dark" in q["clause"].split():
            c = shade(c, 1, 0.62)                 # "dark brown patches": the colour named, darker
        small = "tapioca" in ctx
        if small and "pearls" in ctx:
            return _pearls(d, c)
        # The real fleece is lumpy: a patch lies thicker on it, or the locks
        # would cover it.
        lift, deep = (0.004, 0.02 * f) if d.style != "real" else (0.008, 0.022)
        want = (12 if small else 9) + (4 if d.up else 0)
        cover = [o for o in d.over if o is not None and o.type == "MESH" and tris(o) >= 60]
        pts = d.on_wool(want, -0.2)
        if cover:
            # Clothes are on: the patches go where the fleece still shows,
            # and into the curls on top.
            pts = [(pt, n) for pt, n in pts + d.on_wool(want * 2, -0.75) if hit_any(cover, pt + n * 0.003, n, 0.25)[0] is None][:want]
            if not small and not d.has("mane"):
                _curl_spots(d, c)
        for pt, n in pts:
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


def _pearls(d, c):
    """Tapioca pearls dotted through the curls: round ones, on top of the head
    and on what of the fleece shows (above the cup, for a pilot standing in one)."""
    g = d.u * (1.5 if d.up else 1.0)
    r = 0.05 * g
    pearl = lambda to, at: to.append(d.S.sphere("pearl", c, at, r, cls="plastic", seg=8, ring=5))
    curls = [o for o in d.faces if o.name.split(".")[0] in ("tuft", "hair", "forelock")]
    if curls:
        # All over the curls on top, from every side: never two together.
        lo, hi = bounds(curls)
        mid, seen = (lo + hi) / 2, []
        for k in range(40):
            a, el = 0.4 + k * 2.39996, -0.2 + 1.3 * ((k * 0.618034) % 1.0)
            dv = V(math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))
            hit, n = hit_any(curls, mid + dv * 3, -dv, 6)
            if hit is None or any((hit - q_).length < r * 2.7 for q_ in seen):
                continue
            seen.append(hit)
            pearl(d.head, hit + n * r * 0.3)
            if len(seen) >= 11:
                break
    rim = _cup_shape(d)[2] if d.has("cup") else -1.0
    cover = [o for o in d.over if o is not None and o.type == "MESH" and tris(o) >= 60]
    n = 0
    for pt, nr in d.on_wool(40, 0.25 if rim > 0 and not d.up else -0.2):
        if pt.z < rim + 0.05 or (cover and hit_any(cover, pt + nr * 0.003, nr, 0.25)[0] is not None):
            continue
        pearl(d.body, pt + nr * r * 0.3)
        n += 1
        if n >= 9:
            break


def _curl_spots(d, c):
    """Patches of another colour in the curls on top of the head."""
    if d.C.get("tuft") is False:
        return
    rx = d.hatf["rx"]
    for a, el, r in ((0.7, 0.55, 0.3), (2.7, 0.4, 0.27), (4.5, 0.62, 0.25)):
        dv = d.R @ V(math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))
        hit, n = hit_any(d.faces, d.cr - d.up_axis() * 0.3 * rx + dv * 2, -dv, 4)
        if hit is not None:
            d.head.append(d.ball("spot", c, hit + n * 0.004, 1, (r * rx, r * rx * 0.85, 0.06 * rx), n.to_track_quat("Z", "Y").to_euler(), cls="wool"))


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
    if autumn and "mist" in ctx:
        # A few leaves turning in the air round the pilot.
        g = d.f / 1.3 if not d.up else 0.5
        z0 = d.B.z if not d.up else 1.1
        x0 = d.bs.x + 0.18 * g if not d.up else 0.5
        for i, (sx, y, z, tx, tz) in enumerate(((1, -0.42, 0.52, 0.5, 0.7), (-1, -0.3, 0.3, -0.75, 0.35), (1, 0.3, 0.12, 0.8, -0.3), (-1, 0.42, 0.6, -0.4, 0.8))):
            b = V(sx * x0, d.B.y + y * d.bs.y * (2.0 if not d.up else 1.4), z0 + z * g)
            d.body.append(d.leaf("leaf", cols[i % len(cols)], b, b + V(tx, 0.08, tz).normalized() * 0.2 * g, 0.12 * g, flat=V(0.2 * sx, -1, 0.25), seg=8, ring=6))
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
    d.body += cloth(d.S, "shell", fan, 22, 5, lambda i, j: tints[(i // 2) % len(tints)], 0.03 * d.f, "paint")
    d.body.append(d.ball("shellhinge", shade(c, 1, 0.92), base, 0.11 * (d.f if not d.up else 0.75), cls="paint"))


# ---------------------------------------------------------------------------
# Ridden and held
# ---------------------------------------------------------------------------
def _lathe(d, name, colour, cen, profile, cls="paint", sides=24, to=None):
    """A turned shape standing on cen: a ring of radius r at each height z of
    profile, flat across its first ring and its last."""
    n = len(profile)
    o = d.S.band(name, colour, [cen + V(0, 0, z) for z, r in profile], lambda t: profile[min(n - 1, int(t * (n - 1) + 0.5))][1], cls=cls, sides=sides)
    (d.body if to is None else to).append(o)
    return o


@piece("board")
def _board(d, q):
    c = d.col(q["colour"])
    stripe = d.col(q["second"], "#ffffff")
    L = 1.7 * (d.k + 0.4)
    if "macaron" in q["ctx"]:
        # A giant macaron, ridden like a board: two shells and the cream
        # between them. Each shell is turned: upright at its side, flat on the
        # ground or rounded over the top, ruffled at its foot, next to the cream.
        cream = "#fff1dd"
        if d.up:
            cen, r, H = V(0, 0.02, 0), 0.36, 0.2
        else:
            # As wide as the four hooves need, as thick as the legs allow.
            feet = [leg["pts"][-1] for leg in d.A.get("legs4", [])]
            cen = V(0, sum(p.y for p in feet) / len(feet) if feet else d.B.y, 0)
            r = max([math.hypot(p.x, p.y - cen.y) for p in feet] + [0.3, d.bs.x * 0.92]) + 0.14 * d.f
            H = min(0.3, d.B.z - d.bs.z)
        low = ((0.0, 0.8), (0.03, 0.91), (0.08, 0.975), (0.18, 1.0), (0.33, 0.99))
        top = ((0.67, 0.99), (0.8, 1.0), (0.89, 0.965), (0.95, 0.88), (0.985, 0.7), (1.0, 0.42))
        for prof in (low, top):
            _lathe(d, "macaron", c, cen, [(z * H, k * r) for z, k in prof], sides=26)
        _lathe(d, "macaroncream", cream, cen, [(0.31 * H, 0.93 * r), (0.4 * H, 0.975 * r), (0.6 * H, 0.975 * r), (0.69 * H, 0.93 * r)], sides=24)
        for z in (0.345, 0.655):
            # The foot: the frill round each shell's edge.
            pts = [cen + V(math.cos(i / 36 * math.tau), math.sin(i / 36 * math.tau), 0) * (r * (0.992 + 0.012 * math.sin(i * math.tau / 3))) + V(0, 0, z * H) for i in range(37)]
            d.body.append(d.S.band("macaronfoot", mix(c, "#ffffff", 0.25), pts, 0.036 * H, cls="paint", sides=4))
        if "small ones flying" in q["ctx"]:
            # Two small ones in the air beside the head.
            g = d.u * (1.7 if d.up else 1.0)
            for i, (a, b, t, col) in enumerate(((1.95, 0.5, 0.95, c), (-1.8, 0.9, 0.3, "#ffb0d0"))):
                p = d.hp(a, b, t)
                ax = V(0.3 * (1 if i else -1), -0.4, 0.87).normalized()
                rot = ax.to_track_quat("Z", "Y").to_euler()
                rr = 0.135 * g
                for k in (-1, 1):
                    d.head.append(d.bit("minimacaron", col, p + ax * (k * rr * 0.27), 1, (rr, rr, rr * 0.36), rot, cls="paint"))
                d.head.append(d.S.cyl("minicream", cream, p, rr * 0.9, rr * 0.24, rot=rot, cls="paint", seg=12))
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


def _giant_brush(d, q):
    """A calligraphy brush taller than its owner, stood at the side: a
    lacquered handle with gold fittings, a head of pale bristles wet with ink."""
    g = d.f / 1.3 if not d.up else 0.5
    c = d.col(q["colour"], "#c4242a")
    if d.up:
        foot, top = V(d.side.x + 0.015, d.side.y - 0.01, 0.1), V(d.side.x + 0.03, d.side.y + 0.02, 1.84)
    else:
        foot = V(d.side.x + 0.2 * g, d.side.y - 0.05 * g, 0.1 * g)
        top = foot + V(0.07, 0.03, 1.3) * g
    ax = (top - foot).normalized()
    rot = ax.to_track_quat("Z", "Y").to_euler()
    d.body.append(d.S.cyl("brush", c, (foot + top) / 2, 0.036 * g, (top - foot).length, rot=rot, cls="paint", seg=10))
    for p, r, h in ((foot, 0.044, 0.07), (top - ax * 0.05 * g, 0.052, 0.12), (foot + (top - foot) * 0.62, 0.042, 0.035)):
        d.body.append(d.S.cyl("brushring", "#ffc83a", p, r * g, h * g, rot=rot, cls="gold", seg=10))
    head = top + ax * 0.2 * g
    d.body.append(d.ball("bristles", "#f2e6c8", head, 1, (0.115 * g, 0.115 * g, 0.24 * g), rot, cls="wool"))
    ink = "ink" if d.style == "hand" else "paint"
    d.body.append(d.S.cyl("brushtip", "#1d1a22", top + ax * 0.4 * g, 0.088 * g, 0.26 * g, 0.004, rot=rot, cls=ink, seg=10))
    d.tip = top + ax * 0.5 * g


@piece("inkstroke")
def _inkstroke(d, q):
    """One sweep of the brush, left hanging in the air: from the brush's tip
    (or the shoulder) up over the head and down the other side, thick in the
    middle and thin where the brush left the paper."""
    hs = d.hs
    c = d.col(q["colour"], "#1d1a22")
    a = d.tip or (d.side + V(0.1, 0, 0.6))
    top = V(0, d.H.y + 0.3 * hs.y, d.cr.z + 1.25 * hs.z)
    far = V(-max(abs(a.x), 2.2 * hs.x), d.H.y + 0.45 * hs.y, d.H.z - 0.2 * hs.z)
    path = catmull([a, a + (top - a) * 0.5 + V(0.35 * hs.x, 0, 0.5 * hs.z), top, top + (far - top) * 0.55 + V(-0.3 * hs.x, 0, 0.45 * hs.z), far, far + V(0.25 * hs.x, 0.02, -0.75 * hs.z)], 3)
    m = len(path) - 1
    w = 0.52 * hs.z

    def fn(u, v):
        x = min(m - 1e-6, max(0.0, v * m))
        i = int(x)
        p = path[i] + (path[i + 1] - path[i]) * (x - i)
        tg = (path[min(m, i + 1)] - path[max(0, i - 1)]).normalized()
        out = V(tg.z, 0, -tg.x)                  # across the stroke, in the plane it is painted in
        return p + out * ((u - 0.5) * w * (0.12 + 0.88 * math.sin(math.pi * min(1.0, v * 1.04)) ** 0.7) * (1 - 0.5 * v))
    d.body.append(d.S.sheet("inkstroke", c, fn, 2, m, 0.03 * hs.z, cls="ink" if d.style == "hand" else "paint"))


@piece("stick")
def _stick(d, q):
    if "brush" in q["ctx"] and "giant" in q["ctx"]:
        return _giant_brush(d, q)
    if "whisk" in q["ctx"] and "ribbon" in q["ctx"]:
        return _whisk(d, q)
    c = d.col(q["colour"], "#8a5a34")
    L = 0.95 if not d.up else 1.05
    d.body.append(d.S.cyl("stick", c, d.side + V(0, 0, L * 0.32), 0.022, L, rot=(0.2 if not d.up else 0.1, 0, 0), cls="wood", seg=10))
    if "brush" in q["ctx"]:
        d.body.append(d.ball("brushtip", "#25222b", d.side + V(0, -0.1, L * 0.82), 1, (0.05, 0.05, 0.11), cls="wool"))
    if "whisk" in q["ctx"]:
        d.body.append(d.ball("whisk", "#c9ced8", d.side + V(0, -0.1, L * 0.82), 1, (0.055, 0.055, 0.12), cls="chrome"))
    if "wand" in q["ctx"] or "staff" in q["ctx"]:
        d.body.append(d.bit("wandtip", "#ffe07a", d.side + V(0, -0.1, L * 0.84), 0.05, cls="glow"))


def _whisk(d, q):
    """A balloon whisk held up, and what it has been beating: a ribbon of it
    trailing from the wires."""
    g = d.f / 1.3 if not d.up else 0.55
    c = d.col(q["colour"], "#5a3420")
    base = d.side + (V(0.04, -0.02, 0.05) if not d.up else V(0.035, -0.03, 0.02))
    ax = V(0.14, -0.2, 0.97).normalized()
    top = base + ax * 0.42 * g
    rot = ax.to_track_quat("Z", "Y").to_euler()
    d.body.append(d.S.cyl("whiskhandle", "#8a5a34", (base + top) / 2, 0.027 * g, 0.42 * g, 0.021 * g, rot=rot, cls="wood", seg=8))
    d.body.append(d.S.cyl("whiskcollar", "#c9ced8", top, 0.027 * g, 0.05 * g, rot=rot, cls="chrome", seg=8))
    e1 = ax.cross(V(0, 1, 0)).normalized()
    e2 = ax.cross(e1)
    cen = top + ax * 0.175 * g
    for k in range(4):
        pk = e1 * math.cos(k * math.pi / 4) + e2 * math.sin(k * math.pi / 4)
        M = Matrix((ax, pk, ax.cross(pk))).transposed()
        d.body.append(d.S.torus("whiskwire", "#c9ced8", cen, 0.1 * g, 0.0075 * g, rot=M.to_euler(), scale=(1.75, 1, 1), cls="chrome", seg=14, ring=4))
    # What the wires hold, and the ribbon that trails from it: up, round and back.
    d.body.append(d.bit("chocblob", c, cen + ax * 0.03 * g, 1, (0.062 * g, 0.062 * g, 0.1 * g), rot, cls="paint"))
    tip = cen + ax * 0.16 * g
    path = [cen + ax * 0.06 * g, tip, tip + V(0.07, 0.02, 0.1) * g, tip + V(-0.05, 0.1, 0.2) * g, tip + V(0.08, 0.2, 0.3) * g, tip + V(-0.02, 0.33, 0.27) * g, tip + V(0.08, 0.46, 0.36) * g]
    d.body.append(d.S.tube("chocribbon", c, path, lambda t: (0.036 * (1 - t) ** 0.6 + 0.009) * g, cls="paint", sides=7, res=4))
    for dx, dy, dz, r in ((0.16, 0.1, 0.18, 0.026), (-0.1, 0.3, 0.42, 0.02), (0.17, 0.4, 0.2, 0.016)):
        d.body.append(d.bit("chocdrop", c, tip + V(dx, dy, dz) * g, r * g, (1, 1, 1.25), cls="paint"))


def _flying_v(d, c):
    """A flying V: two wings swept back from where the neck joins, a dark
    neck, the head in the body's colour. Stood at the side on four legs, its
    face to the front; slung across the front upright."""
    if d.up:
        g = 0.62
        J = V(-0.03, -0.262, 1.06)
        a, n = V(0.74, -0.04, 0.67).normalized(), V(0.0, -1.0, 0.12)
    else:
        g = d.f / 1.3
        J = d.side + V(0.32, 0.0, 0.2) * g
        a, n = V(0.26, 0.0, 0.966).normalized(), V(0.12, -1.0, 0.0)
    n = (n - a * n.dot(a)).normalized()
    b = n.cross(a)                    # across the guitar's face
    F = Matrix((b, n, a)).transposed()
    turn = lambda ang: (F @ Matrix.Rotation(ang, 3, "Y")).to_euler()
    way = lambda ang: F @ Matrix.Rotation(ang, 3, "Y") @ V(0, 0, 1)
    dark, steel = "#2a2420", "#c9ced8"
    for sg in (-1, 1):
        ang = math.pi + sg * 0.5
        d.body.append(d.S.box("guitar", c, J + way(ang) * 0.21 * g, (0.13 * g, 0.046 * g, 0.5 * g), turn(ang), cls="paint", bevel=0.018 * g))
    d.body.append(d.S.box("guitar", c, J - a * 0.02 * g, (0.2 * g, 0.05 * g, 0.2 * g), turn(0.0), cls="paint", bevel=0.02 * g))
    d.body.append(d.S.box("guitarneck", dark, J + a * 0.33 * g, (0.05 * g, 0.03 * g, 0.56 * g), turn(0.0), cls="wood", bevel=0.006 * g))
    d.body.append(d.S.box("guitarhead", c, J + a * 0.66 * g + b * 0.012 * g, (0.085 * g, 0.03 * g, 0.15 * g), turn(0.22), cls="paint", bevel=0.01 * g))
    for k in (0.0, 0.085):
        d.body.append(d.S.box("pickup", dark, J - a * (0.005 + k) * g + n * 0.028 * g, (0.11 * g, 0.014 * g, 0.036 * g), turn(0.0), cls="plastic", bevel=0.004 * g))
    d.body.append(d.S.box("bridge", steel, J - a * 0.13 * g + n * 0.028 * g, (0.1 * g, 0.014 * g, 0.022 * g), turn(0.0), cls="chrome", bevel=0.003 * g))
    d.body.append(d.S.tube("strings", "#f6f4f0", [J - a * 0.13 * g + n * 0.034 * g, J + a * 0.62 * g + n * 0.022 * g], 0.0075 * g, cls="metal", sides=4, res=1))
    for k in range(3):
        d.body.append(d.bit("tuner", steel, J + a * (0.62 + 0.04 * k) * g - b * 0.05 * g, 0.014 * g, cls="chrome"))
    if d.up:
        # Its strap: from the neck's joint over the far shoulder, round the back to the lower wing.
        end = J + way(math.pi - 0.5) * 0.4 * g
        path = [J + a * 0.04 * g, V(0.17, -0.2, 1.36), V(0.2, -0.03, 1.565), V(0.1, 0.19, 1.42), V(-0.16, 0.2, 1.12), V(-0.27, 0.02, 0.98), end]
        d.body.append(d.S.tube("guitarstrap", "#25222b", path, 0.011, cls="leather", sides=5, res=4))


@piece("guitar", "lyre")
def _strings(d, q):
    kind = q["piece"]
    c = d.col(q["colour"], "#c98a4a")
    if kind == "guitar" and "flying" in q["ctx"]:
        return _flying_v(d, c)
    if kind == "guitar" and "portuguese" in q["ctx"].split():
        return _fado_guitar(d, c)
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
    if "stand" in q["ctx"].split():
        # On its stand: the foot on the ground before the mouth and a step to
        # one side, the capsule at the lips, tipped toward them.
        m = d.A["mouth"]
        g = d.f / 1.3 if not d.up else 0.44
        top = V((0.3 if not d.up else 0.37) * g, m.y - 0.2 * g, m.z - 0.07 * g)
        foot = V(top.x + 0.05 * g, top.y - 0.03 * g, 0.0)
        ax = V(0.0, 0.3, 0.954)
        rot = ax.to_track_quat("Z", "Y").to_euler()
        d.body.append(d.S.cyl("micbase", "#25222b", foot + V(0, 0, 0.022 * g), 0.17 * g, 0.044 * g, 0.12 * g, cls="metal", seg=16))
        d.body.append(d.S.tube("micpole", "#c9ced8", [foot + V(0, 0, 0.04 * g), top - ax * 0.17 * g], 0.018 * g, cls="chrome", sides=6, res=1))
        d.body.append(d.S.cyl("micjoint", "#25222b", top - ax * 0.15 * g, 0.03 * g, 0.07 * g, rot=rot, cls="metal", seg=8))
        d.body.append(d.ball("michead", "#c9ced8", top, 1, (0.085 * g, 0.085 * g, 0.115 * g), rot, cls="chrome"))
        for dz in (-0.036, 0.0, 0.036):
            d.body.append(d.S.torus("micband", "#25222b", top + ax * dz * g, 0.086 * g * math.sqrt(1 - (dz / 0.115) ** 2), 0.009 * g, rot=rot, cls="metal", seg=14, ring=4))
        return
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
    elif "each hoof" in q["ctx"]:
        # One floating over each front hoof (each hand, upright).
        col = d.col(q["colour"], "#ffeaa0")
        if d.up:
            spots = [h + V((1 if h.x > 0 else -1) * 0.045, -0.1, 0.21) for h in d.A["hands"]]
        else:
            spots = [V(sx * (d.bs.x + 0.25 * d.f), d.B.y - d.bs.y * 0.5, d.B.z - d.bs.z * 0.2) for sx in (-1, 1)]
        for p in spots:
            d.body.append(d.ball("orb", col, p, 0.082 * (d.k + 0.3), cls="glow", fine=True))
            d.body.append(d.S.torus("orbring", "#fff6d8", p, 0.118 * (d.k + 0.3), 0.007 * (d.k + 0.3), rot=(1.2, 0.3, 0), cls="glow", seg=18, ring=4))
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
    if "ropes" in q["ctx"].split():
        # Rope laced up and down the shell, from rim to rim.
        pts = [s + V(math.cos(i * math.pi / 8) * 0.176 * g, math.sin(i * math.pi / 8) * 0.176 * g, (0.082 if i % 2 else -0.082) * g) for i in range(17)]
        d.body.append(d.S.band("drumrope", "#ffc83a", pts, 0.009 * g, cls="gold", sides=4))
    if "drumstick" in d.look:
        # Two sticks crossed over the skin, their beads on it.
        for sx in (-1, 1):
            a, b = s + V(-sx * 0.06, -0.03 * sx, 0.13) * g, s + V(sx * 0.2, -0.03 * sx, 0.47) * g
            d.body.append(d.S.tube("drumstick", "#e8c9a0", [a, b], lambda t: (0.012 + 0.008 * t) * g, cls="wood", sides=6, res=1))
            d.body.append(d.bit("drumbead", "#e8c9a0", a, 0.026 * g, cls="wood"))


@piece("spyglass")
def _spyglass(d, q):
    """A brass telescope in three draws, pointing ahead."""
    c = d.col(q["colour"], "#c8963a")
    if "tripod" in q["ctx"].split():
        return _telescope(d, c)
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
        # (Hand of YHWH's hair stands up off the crown: the leaf clears its points.)
        z = d.cr.z + (0.34 + (0.36 if d.style == "hand" and d.C.get("tuft", d.wool) else 0.0)) * d.u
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
    if "dew" in q["mods"]:
        # Beads of dew along the leaf.
        for u0, v0, r in ((0.3, 0.2, 1.0), (0.68, 0.3, 0.8), (0.42, 0.45, 1.15), (0.72, 0.58, 0.9), (0.28, 0.68, 0.85), (0.55, 0.82, 1.0), (0.5, 0.12, 0.7)):
            rr = 0.034 * r * (d.f if not d.up else 0.6)
            d.body.append(d.bit("dew", "#f2fbff", fn(u0, v0) + up * rr * 0.7, rr, cls="paint"))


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
    if d.hat in ("widehat", "tricorn", "tophat", "bucket", "cap"):
        # In the hat's band at one side, sweeping out and back over the brim:
        # a pale feather barred at the tip, unless the look names its colour.
        pale = not q["colour"]
        base, tip = d.hp(-0.9, -0.3, 0.2), d.hp(-2.0, 0.62, 1.12)
        flat = (d.R @ V(-0.25, -0.9, 0.45)).normalized()
        d.head.append(d.leaf("feather", "#fff1dd" if pale else c, base, tip, 0.52 * rx, cls="fabric", flat=flat, seg=10, ring=6))
        d.head.append(d.leaf("feathertip", c if pale else shade(c, 1, 0.75), base + (tip - base) * 0.64 + flat * 0.012 * rx, tip + (tip - base) * 0.03 + flat * 0.012 * rx, 0.4 * rx, cls="fabric", flat=flat, seg=8, ring=6))
        d.head.append(d.S.tube("quill", "#f2e2c0", [base - (tip - base) * 0.12, base + (tip - base) * 0.9 + flat * 0.03 * rx], 0.022 * rx, cls="fabric", sides=4, res=1))
        return
    # Leaning well back: under a leaf glider there is little room above.
    base = d.hp(0.45, 0.3, 0.65)
    tip = base + d.R @ V(0.5 * rx, 1.15 * rx, 0.42 * rx)
    d.head.append(d.leaf("feather", c, base, tip, 0.4 * rx, cls="fabric", flat=V(1, 0, 0), seg=8, ring=6))
    d.head.append(d.S.tube("quill", "#fff1dd", [base - (tip - base) * 0.15, tip], 0.018 * rx, cls="fabric", sides=4, res=1))


@piece("sprigs")
def _sprigs(d, q):
    """Two leafy sprigs standing up from the hat (or the curls), one at each
    side: a forked twig, a leaf at each tip and one on the stem."""
    rx = d.hatf["rx"]
    c = d.col(q["colour"], "#5fae3a")
    wood = "#8a5a34"
    for s in (-1, 1):
        b = d.hp(s * 0.62, 0.42, 0.55)
        top = b + d.R @ V(s * 0.5 * rx, 0.1 * rx, 1.3 * rx)
        fork = b + (top - b) * 0.52
        twig = fork + d.R @ V(-s * 0.2 * rx, 0.0, 0.62 * rx)
        d.head.append(d.S.tube("sprig", wood, [b, fork + d.R @ V(s * 0.04 * rx, 0, 0), top], lambda t: (0.05 - 0.028 * t) * rx, cls="wood", sides=5, res=2))
        d.head.append(d.S.tube("sprig", wood, [fork, twig], lambda t: (0.032 - 0.014 * t) * rx, cls="wood", sides=5, res=1))
        for p, dv, w in ((top, V(s * 0.3, 0, 0.5), 0.3), (twig, V(-s * 0.26, 0, 0.42), 0.26), (b + (top - b) * 0.3, V(s * 0.46, 0, 0.16), 0.24)):
            d.head.append(d.leaf("sprigleaf", c if w > 0.25 else shade(c, 1, 1.12), p, p + d.R @ (dv * rx), w * rx, cls="plastic", flat=d.R @ V(0, -1, 0.2), seg=8, ring=6))


@piece("butterfly")
def _butterfly(d, q):
    """A glowing butterfly, fluttering by the head."""
    c = d.col(q["colour"], "#9ff5cf" if "moth" in q["ctx"] else "#ffe07a")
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
    elif "book" in q["ctx"] and "open" in q["ctx"]:
        # Open in the hoof: the covers in a shallow V, a block of pages on each.
        g = d.f / 1.3 if not d.up else 0.62
        cen = s + (V(0.1, -0.14, 0.36) if not d.up else V(0.0, -0.13, 0.2))
        cover = d.col(q["colour"], "#7a3fd0")
        for sd in (-1, 1):
            rot = (0.55, 0, -sd * 0.34)
            Rm = Euler(rot).to_matrix()
            d.body.append(d.S.box("book", cover, cen + Rm @ V(sd * 0.112 * g, 0, 0), (0.22 * g, 0.03 * g, 0.3 * g), rot, cls="leather"))
            d.body.append(d.S.box("pages", "#f6ecd0", cen + Rm @ V(sd * 0.108 * g, -0.022 * g, 0), (0.195 * g, 0.024 * g, 0.265 * g), rot, cls="fabric"))
            for k in range(3):
                d.body.append(d.S.box("line", "#8a7a9a", cen + Rm @ V(sd * 0.108 * g, -0.036 * g, (0.07 - 0.07 * k) * g), (0.13 * g, 0.004 * g, 0.012 * g), rot, cls="paint", bevel=0))
        d.body.append(d.S.box("ribbon", "#e5302a", cen + Euler((0.55, 0, 0)).to_matrix() @ V(0, -0.03 * g, -0.17 * g), (0.022 * g, 0.006 * g, 0.1 * g), (0.55, 0, 0), cls="fabric", bevel=0))
    elif "book" in q["ctx"]:
        d.body.append(d.S.box("book", d.col(q["colour"], "#7a3fd0"), s + V(0.02, -0.06, 0.24), (0.07, 0.24, 0.3), cls="leather"))
        d.body.append(d.S.box("pages", "#f2e6c8", s + V(0.02, -0.065, 0.24), (0.05, 0.22, 0.27), cls="fabric"))
    else:
        d.body.append(d.S.cyl("scroll", "#f2e6c8", s + V(0, -0.05, 0.2), 0.04, 0.24, rot=(0, math.pi / 2, 0), cls="fabric", seg=12))


def _cup_shape(d):
    """The cup a pilot stands in: its middle on the ground, where its wall
    begins and ends (z0, z1), its radius there (r0, r1), how much narrower it
    is from front to back (ky), and the size of its trimmings (g)."""
    B, bs = d.B, d.bs
    if d.up:
        return V(0, 0.02, 0), 0.5, 0.99, 0.25, 0.325, 0.9, 0.46
    # On four legs the cup stands on the ground and the pilot in it, legs and all.
    return V(B.x, B.y + 0.02 * bs.y, 0), 0.02, B.z + 0.1 * bs.z, bs.x * 0.98, bs.x * 1.26, bs.y * 1.3 / (bs.x * 1.26), d.f / 1.3


@piece("cup")
def _cup(d, q):
    """Standing in a cup of bubble tea: the cup round the lower body, wider at
    its rim, cream swirled on its wall, pearls afloat in the tea, a fat straw
    standing in it."""
    B, bs = d.B, d.bs
    c = d.col(q["colour"], "#c8a8f0")
    m = re.search(r"([a-z]+) straw", d.look)
    straw = COLOURS.get(m.group(1), "#ff6fae") if m else "#ff6fae"
    cen, z0, z1, r0, r1, ky, g = _cup_shape(d)
    if d.up:
        sb, sa, sl = V(0.2, 0.17, 0.93), V(0.3, 0.16, 0.94), 0.82
    else:
        sb, sa, sl = V(bs.x * 0.62, B.y + bs.y * 0.78, z1 - 0.12 * bs.z), V(0.24, 0.22, 0.95), bs.z * 2.2
    rad = lambda z: r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    d.body.append(d.S.cyl("cup", c, V(cen.x, cen.y, (z0 + z1) / 2), r0, z1 - z0, r1, cls="paint", seg=28, scale=(1, ky, 1)))
    d.body.append(d.S.cyl("tea", mix(c, "#ffffff", 0.32), V(cen.x, cen.y, z1 + 0.004 * g), r1 * 0.97, 0.012 * g, cls="paint", seg=28, scale=(1, ky, 1)))
    d.body.append(d.S.torus("cuprim", mix(c, "#ffffff", 0.7), V(cen.x, cen.y, z1), r1, 0.034 * g, scale=(1, ky, 1), cls="paint", seg=28, ring=6))
    pearls = d.part("spots")
    if pearls and "tapioca" in pearls["ctx"]:
        # Tapioca pearls afloat, where the tea shows between the fleece and the rim.
        pc = d.col(pearls["colour"], "#3a2a22")
        worn = [d.A["body"]] + d.over
        pr = 0.034 * g * (1.4 if d.up else 1.0)
        for i in range(11):
            th = 0.35 + i * math.tau / 11
            un = V(math.cos(th), math.sin(th) * ky, 0)       # the rim's oval, for a radius of 1
            ray = un.normalized()
            edge = hit_any(worn, V(cen.x, cen.y, z1 + 0.02 * g) + ray * 3, -ray, 6)[0]
            inner = math.hypot(edge.x - cen.x, (edge.y - cen.y) / ky) if edge is not None else 0.0
            room = r1 * 0.93 - inner
            if room > pr * 2.2:
                at = V(cen.x, cen.y, z1 + 0.012 * g) + un * (inner + room * (0.45 + 0.25 * (i % 2)))
                d.body.append(d.bit("teapearl", pc, at, pr, (1, 1, 0.8), cls="plastic"))
    if "cream" in q["ctx"]:
        # Cream swirled down the inside of the cup: two waves round its wall.
        tr = 0.036 * g
        for k in range(2):
            zm, amp = z0 + (z1 - z0) * (0.34 + 0.34 * k), (z1 - z0) * (0.1 if d.up else 0.075)
            pts = []
            for i in range(37):
                th = i / 36 * math.tau
                z = zm + amp * math.sin(4 * th + k * 1.3)
                pts.append(V(cen.x + math.cos(th) * (rad(z) + tr * 0.35), cen.y + math.sin(th) * (rad(z) + tr * 0.35) * ky, z))
            d.body.append(d.S.band("cupswirl", "#fff6ea", pts, tr, cls="paint", sides=5))
    # The straw: fat, standing in the tea behind one shoulder, a pearl on its way up it.
    sa = sa.normalized()
    rot = sa.to_track_quat("Z", "Y").to_euler()
    d.body.append(d.S.cyl("straw", straw, sb + sa * sl / 2, 0.058 * g, sl, rot=rot, cls="plastic", seg=10))
    for t in (0.55, 0.78):
        d.body.append(d.S.torus("strawstripe", mix(straw, "#ffffff", 0.6), sb + sa * sl * t, 0.06 * g, 0.012 * g, rot=rot, cls="plastic", seg=10, ring=4))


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
    if d.style == "hand" and (kind == "mohawk" or (kind == "mane" and "curls" not in q["clause"].split()) or (kind == "tuft" and "cord" not in q["mods"] and {"quiff", "topknot"} & set(q["clause"].split()))):
        # Hand of YHWH wears these as its hair: the head was built with them (sheep.hand_sheep).
        return
    if kind == "mane":
        _mane(d, q, c)
    elif kind == "tuft" and "cord" in q["mods"]:
        _corded_topknot(d, q, c)
    elif kind in ("mohawk", "mane"):
        for i in range(5):
            p = d.hp(0, -0.55 + 0.4 * i, 0.72 - 0.06 * abs(i - 1.5)) + d.up_axis() * (0.06 * u)
            d.head.append(d.fleece("mane", c, p, (0.17 if kind == "mohawk" else 0.15) * u, (0.7, 1, 1.25) if kind == "mohawk" else (1, 1, 1)))
        if kind == "mohawk" and "tall" in q["clause"].split():
            # A tall one: more curls stacked on that row, narrowing to the top.
            for row, t, r in (((-0.42, -0.06, 0.3, 0.66), 1.28, 0.165), ((-0.3, 0.1, 0.5), 1.84, 0.15), ((-0.12, 0.3), 2.34, 0.125)):
                for b in row:
                    d.head.append(d.fleece("mane", c, d.hp(0, b, t) + d.up_axis() * (0.06 * u), r * u, (0.72, 1, 1.2), lean=True))
    elif "quiff" in q["clause"]:
        # A quiff: one curl swept up and forward over the brow.
        for b, t, r in ((-0.72, 0.86, 0.16), (-0.9, 1.02, 0.13), (-1.02, 1.2, 0.1)):
            d.head.append(d.fleece("quiff", c, d.hp(0.05, b, t), r * u))
    else:
        d.head.append(d.fleece("topknot", c, d.cr + V(0, 0.02, 0.1) * u, 0.2 * u))


def _mane(d, q, c):
    """A mane: a crest of curls from the brow over the top of the head and
    down the back of it. "Swept": a lock rising from the brow and curling
    back. "A mane of curls": a lion's, all round the face."""
    u = d.u
    words = re.findall(r"[a-z]+", q["clause"])
    lion, swept = "curls" in words, "swept" in words
    for b, t, r in ((-0.5, 0.95, 0.17), (0.0, 1.15, 0.2), (0.5, 0.95, 0.19), (0.95, 0.5, 0.18), (1.15, -0.1, 0.17), (1.1, -0.75, 0.15))[(1 if swept else 0):(0 if lion else 6)]:
        d.head.append(d.fleece("mane", c, d.hp(0, b, t), r * u, lean=True))
    if swept:
        lock = [d.hp(0, -0.66, 0.9), d.hp(0, -0.7, 1.5), d.hp(0, -0.42, 2.1), d.hp(0, 0.2, 2.42), d.hp(0, 0.8, 2.25), d.hp(0, 0.98, 1.82), d.hp(0, 0.62, 1.62)]
        d.head.append(d.S.tube("manelock", c, lock, lambda t: (0.15 * (1 - t) ** 0.75 + 0.032) * u, cls="wool", sides=9, res=4))
    if lion:
        # Round the face, behind the horns and the ears: from one side of
        # the jaw over the top to the other.
        H, hs = d.H, d.hs
        n = 9
        for i in range(n):
            a = math.radians(-138 + 276 * i / (n - 1))
            p = H + V(math.sin(a) * hs.x * 1.0, 0.5 * hs.y, math.cos(a) * hs.z * 1.0)
            d.head.append(d.fleece("mane", c, p, (0.2 - 0.03 * abs(math.sin(a))) * u, lean=True))
        d.head.append(d.fleece("mane", c, H + V(0, 0.42 * hs.y, hs.z * 1.42), 0.17 * u, lean=True))


def _corded_topknot(d, q, c):
    """A tall topknot in three tiers, a cord wound round it, the cord's ends
    hanging in tassels at each side of the head."""
    u = d.u
    cord = d.col(q["mods"]["cord"] if isinstance(q["mods"]["cord"], str) else None, "#e5302a")
    b = d.cr + V(0, 0.02, 0.0) * u
    for dz, r in ((0.1, 0.2), (0.35, 0.15), (0.55, 0.1)):
        d.head.append(d.fleece("topknot", c, b + V(0, 0, dz) * u, r * u, lean=True))
    d.head.append(d.S.torus("cord", cord, b + V(0, 0, 0.24) * u, 0.125 * u, 0.026 * u, cls="fabric", seg=14, ring=5))
    for s in (-1, 1):
        lie = 0.016 * u + 0.004
        path = [b + V(s * 0.12, 0, 0.24) * u, d.on_head(b + V(s * 0.27, -0.04, 0.02) * u, lie), d.on_head(b + V(s * 0.42, -0.1, -0.2) * u, lie), b + V(s * 0.47, -0.14, -0.36) * u, b + V(s * 0.47, -0.14, -0.5) * u]
        d.head.append(d.S.tube("cordend", cord, path, 0.014 * u + 0.002, cls="fabric", sides=5, res=2))
        d.head.append(d.bit("cordbead", "#ffc83a", path[-1] + V(0, 0, -0.02) * u, 0.034 * u, cls="gold"))
        d.head.append(d.S.cyl("cordtassel", cord, path[-1] + V(0, 0, -0.11) * u, 0.045 * u, 0.15 * u, 0.02 * u, cls="fabric", seg=8))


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
    if "carnation" in q["clause"].split():
        # A carnation: ruffled petals in three rings, close as a pompom.
        for ring, (n_, rr, lift) in enumerate(((9, 0.2, 0.0), (7, 0.15, 0.04), (5, 0.09, 0.075))):
            for i in range(n_):
                a = i / n_ * math.tau + ring * 0.4
                dv = e1 * math.cos(a) + e2 * math.sin(a)
                d.head.append(d.blade("petal", c if (i + ring) % 2 else shade(c, 1, 0.86), cen + out * lift * u, cen + dv * rr * u + out * (lift + 0.04) * u, 0.13 * u * (1 - 0.2 * ring), cls="fabric", flat=out, thick=0.3))
        d.head.append(d.bit("flowerc", shade(c, 1, 0.8), cen + out * 0.085 * u, 0.045 * u, cls="fabric"))
        return
    for i in range(5):
        a = i / 5 * math.tau
        dv = e1 * math.cos(a) + e2 * math.sin(a)
        d.head.append(d.leaf("petal", c, cen, cen + dv * 0.15 * u + out * 0.02 * u, 0.12 * u, cls="fabric", flat=out))
    d.head.append(d.bit("flowerc", "#ffd23f", cen + out * 0.035 * u, 0.05 * u, cls="fabric"))


# ---------------------------------------------------------------------------
# The mouth, open
# ---------------------------------------------------------------------------
# An open mouth on each body: its half-width, how far its corners rise, how
# far it drops and where its lip runs against the mouth anchor, in head sizes.
MOUTH = {"cartoon": (0.118, 0.032, 0.085, -0.004), "hand": (0.125, 0.048, 0.083, -0.014), "real": (0.132, 0.029, 0.045, 0.0)}


def _open_mouth(d, deep=1.0, wide=1.0):
    """Open the mouth: the closed smile the head was built with goes, and in
    its place a lip with the dark of the mouth under it. Gives the mouth's
    half-width, the heights of its lip and of its lower edge at s (-1 to 1
    across), and on(s, t, lift): the point of the face at s, t of the way down
    from the lip, with the way out of the face there. `wide` under 1 is a
    small round mouth (an "o"), its corners below the middle of its lip."""
    if d.style == "real":
        return _open_jaw(d, deep)
    u = d.u
    w, rise, drop, zoff = (v * u for v in MOUTH[d.style])
    if not d.mouth_open:
        d.mouth_wide = wide
    drop *= d.mouth_open or deep
    if d.mouth_wide < 1.0:
        w, rise = w * d.mouth_wide, -0.36 * drop
    m = d.A["mouth"]
    top = lambda s: m.z + zoff + rise * s * s
    low = lambda s: top(s) - drop * (0.06 + 0.94 * max(0.0, 1 - s * s) ** 0.6)

    def on(s, t, lift=1.0):
        p, n = hit_any(d.faces, (s * w, d.H.y - 3, top(s) + (low(s) - top(s)) * t), (0, 1, 0), 6)
        return (None, None) if p is None else (p + n * (lift * (0.006 * u + 0.001)), n)
    if d.mouth_open:
        return w, top, low, on
    d.mouth_open = deep
    for o in [o for o in d.head if o is not None and o.name.split(".")[0] == "mouth"]:
        d.head.remove(o)
        if o in d.faces:
            d.faces.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)
    d.head.extend(cloth(d.S, "mouthcave", lambda a, b: on(2 * a - 1, b)[0], 10, 4, lambda i, j: "#5a1228", 0.006 * u, "skin"))
    pts = [p for p in (on(sx, 0.0, 1.5)[0] for sx in (-1.05, -0.62, -0.2, 0.2, 0.62, 1.05)) if p is not None]
    if d.mouth_wide < 1.0:
        # A round mouth: the line goes all the way round it.
        ring = [on(sx, -0.05, 1.5)[0] for sx in (-1.04, -0.7, -0.35, 0.0, 0.35, 0.7, 1.04)] + [on(sx, 1.05, 1.5)[0] for sx in (0.7, 0.35, 0.0, -0.35, -0.7)]
        pts = [p for p in ring + ring[:1] if p is not None]
    if len(pts) >= 3:
        if d.style == "hand":
            d.head.append(d.S.tube("mouth", d.S.INK, pts, (lambda t: 0.011 * u) if d.mouth_wide < 1.0 else (lambda t: (0.006 + 0.012 * math.sin(math.pi * t) ** 0.7) * u), cls="ink", sides=5, res=3))
        else:
            d.head.append(d.S.tube("mouth", "#1a1020", pts, 0.014 * u * (0.85 if d.mouth_wide < 1.0 else 1.0), cls="ink", sides=8))
    return w, top, low, on


def _open_jaw(d, deep):
    """The Real Sheep's mouth is under its muzzle, where a mouth drawn open on
    the face would not show. Its jaw drops instead: the lip stays where the
    smile was, the lower jaw swings down from under the muzzle, and the dark
    of the mouth shows between them. Gives what _open_mouth gives; on() lands
    on the dark of the mouth, and d.jaw is the middle of the lower lip."""
    u = d.u
    m = d.A["mouth"]
    w = 0.125 * u
    first = not d.mouth_open
    if first:
        d.mouth_open = deep
    drop = 0.15 * u * d.mouth_open
    top = lambda s: m.z - 0.02 * u + 0.02 * u * s * s
    low = lambda s: top(s) - (drop - 0.02 * u) * (0.25 + 0.75 * max(0.0, 1 - s * s) ** 0.5)
    F, back = V(0, m.y + 0.012 * u, m.z - drop - 0.012 * u), V(0, m.y + 0.2 * u, m.z - 0.05 * u)
    if first:
        skin = d.C.get("muzzle") or d.face
        d.cave = d.S.sphere("mouthcave", "#5a1228", V(0, m.y + 0.105 * u, m.z - drop * 0.5), 1, (w, 0.1 * u, drop * 0.62), cls="skin", seg=16, ring=10)
        e = (F - back).normalized()
        X = V(1, 0, 0)
        rot = Matrix((X, e, X.cross(e))).transposed().to_euler()
        d.head.append(d.cave)
        d.head.append(d.S.sphere("jaw", skin, (F + back) / 2, 1, (w * 1.1, (F - back).length / 2 + 0.01 * u, 0.052 * u), rot, cls="skin", seg=18, ring=10))
        d.head.append(d.S.tube("lip", shade(skin, 1.1, 0.62), [F + V(sx * w * 0.9, 0.06 * u * sx * sx, 0.034 * u + 0.014 * u * sx * sx) for sx in (-1, -0.5, 0, 0.5, 1)], 0.011 * u, cls="skin", sides=6, res=3))
        d.jaw = F + V(0, 0, 0.034 * u)

    def on(s, t, lift=1.0):
        p, n = hit_any([d.cave], (s * w, d.H.y - 3, top(s) + (low(s) - top(s)) * t), (0, 1, 0), 6)
        return (None, None) if p is None else (p + n * (lift * (0.006 * u + 0.001)), n)
    return w, top, low, on


@piece("laugh")
def _laugh(d, q):
    """A laughing mouth: wide open, the tongue in it, the upper teeth showing."""
    u = d.u
    w, top, low, on = _open_mouth(d)
    if not d.has("teeth"):
        gold = "tooth" in q["clause"].split() and "gold" in q["clause"].split()
        d.head.extend(cloth(d.S, "teeth", lambda a, b: on(0.74 * (2 * a - 1), 0.03 + 0.25 * b, 1.9)[0], 6, 1, lambda i, j: "#ffc83a" if gold and i == 3 else "#fffdf2", 0.005 * u, "paint"))
        if gold:
            # The gold tooth is what the look names: one upper tooth, broader
            # and longer than the row it stands in, so it shows in a portrait.
            s0 = 0.2
            pt, nt = on(s0, 0.03, 2.6)
            if pt is not None:
                h = max((top(s0) - low(s0)) * 0.56, 0.04 * u)
                down = V(0, 0, -1) + nt * nt.z
                down = down.normalized() if down.length > 1e-4 else V(0, 0, -1)
                d.head.append(d.S.box("goldtooth", "#ffc83a", pt + down * h * 0.42, (0.052 * u, 0.02 * u, h), d.lie(nt), cls="gold", bevel=0.009 * u))
    p, n = on(0.0, 0.7, 1.7)
    if p is not None:
        d.head.append(d.bit("tongue", "#ff8fa8", p, 1, (w * 0.5, 0.012 * u + 0.002, (top(0) - low(0)) * 0.3), d.lie(n), cls="skin"))


@piece("gasp")
def _gasp(d, q):
    """A mouth open in wonder: small and round, the tongue low in it."""
    u = d.u
    w, top, low, on = _open_mouth(d, 0.9 if d.style != "real" else 0.55, 0.52)
    p, n = on(0.0, 0.8, 1.6)
    if p is not None and d.style != "real":
        d.head.append(d.bit("tongue", "#ff8fa8", p, 1, (w * 0.55, 0.01 * u + 0.002, (top(0) - low(0)) * 0.2), d.lie(n), cls="skin"))


@piece("teeth")
def _teeth(d, q):
    """Two front teeth, showing under the lip."""
    u = d.u
    if d.style == "real":
        # Under the muzzle they would not show: the jaw opens a little for them.
        w, top, low, on = _open_mouth(d, 0.6)
        for sx in (-1, 1):
            p, n = on(sx * 0.2, 0.0, 1.0)
            if p is not None:
                d.head.append(d.S.box("tooth", "#fffdf2", p + V(0, -0.004 * u, -0.022 * u), (0.04 * u, 0.016 * u, 0.05 * u), cls="paint", bevel=0.006 * u))
        return
    z = d.A["mouth"].z + MOUTH[d.style][3] * u - 0.028 * u
    for sx in (-1, 1):
        p, n = hit_any(d.faces, (sx * 0.024 * u, d.H.y - 3, z), (0, 1, 0), 6)
        if p is not None:
            d.head.append(d.S.box("tooth", "#fffdf2", p + n * (0.014 * u + 0.002), (0.043 * u, 0.018 * u, 0.052 * u), d.lie(n), cls="paint", bevel=0.007 * u))


@piece("tongue")
def _tongue(d, q):
    """The tongue out: the mouth a little open, the tongue over its lower lip."""
    u = d.u
    w, top, low, on = _open_mouth(d, 0.5)
    p, n = on(0.0, 1.0, 2.2)
    if d.style == "real":
        # Over the lower lip, in front of the jaw.
        p = d.jaw + V(0, 0.004 * u, 0.012 * u)
    if p is None:
        return
    L = (0.062 if d.style != "real" else 0.045) * u
    d.head.append(d.bit("tongue", "#ff7f9f", p + V(0, -0.012 * u, -L * 0.3), 1, (0.05 * u, 0.017 * u, L), (-0.3, 0, 0), cls="skin"))


# ---------------------------------------------------------------------------
# Curls worn a particular way
# ---------------------------------------------------------------------------
@piece("forelock")
def _forelock(d, q):
    """A long forelock: out from under the hat's front (or off the brow), up
    and over to one side."""
    u = d.u
    c = d.col(q["colour"], d.C.get("tuft") or d.wool)
    if d.style == "hand":
        # Drawn: three locks, the middle one longest.
        for i, (a0, a1, b1, t1, r) in enumerate(((0.0, 0.6, -1.7, 1.4, 0.125), (-0.24, 0.0, -1.95, 0.9, 0.1), (0.26, 1.0, -1.4, 0.85, 0.09))):
            d.head.append(d.S.lock("forelock", c if i != 1 else d.S.second(c), d.hp(a0, -0.9, 0.1), d.hp(a1, b1, t1), r, bend=d.up_axis() * 0.06))
        return
    # (Low enough, and far enough to one side, for the hat behind it to show.)
    for a, b, t, r in ((0.0, -0.98, 0.12, 0.135), (0.1, -1.17, 0.52, 0.135), (0.3, -1.22, 0.9, 0.118), (0.56, -1.14, 1.16, 0.1), (0.82, -0.98, 1.27, 0.082), (1.0, -0.82, 1.2, 0.064)):
        d.head.append(d.fleece("forelock", c, d.hp(a, b, t), r * u, lean=True))


@piece("sidelock")
def _sidelock(d, q):
    """A lock of curls falling down one side of the face."""
    u = d.u
    H, hs = d.H, d.hs
    c = d.col(q["colour"], d.C.get("tuft") or d.wool)
    at = lambda x, y, z: H + V(x * hs.x, y * hs.y, z * hs.z)
    if d.style == "hand":
        for i, (r0, t0, rr) in enumerate((((-0.9, -0.35, 0.62), (-1.22, -0.72, -1.05), 0.1), ((-0.78, -0.62, 0.7), (-1.0, -1.0, -0.42), 0.08))):
            d.head.append(d.S.lock("sidelock", c if i == 0 else d.S.second(c), at(*r0), at(*t0), rr, bend=V(-0.07, -0.02, 0.0)))
        return
    for x, y, z, r in ((-1.0, -0.5, 0.6, 0.15), (-1.1, -0.56, 0.18, 0.135), (-1.13, -0.6, -0.22, 0.12), (-1.09, -0.63, -0.58, 0.105), (-1.0, -0.63, -0.9, 0.09), (-0.9, -0.62, -1.16, 0.07)):
        d.head.append(d.fleece("sidelock", c, at(x, y, z), r * u, lean=True))


@piece("mop")
def _mop(d, q):
    """A curly mop: a heap of curls over the top of the head and down past
    the ears. (Hand of YHWH's own hair is the top of it; it gets the sides.)"""
    u = d.u
    c = d.col(q["colour"], d.C.get("tuft") or d.wool)
    out = 1.18 if d.style == "hand" else 1.0
    spots = [(sx * a * out, b, t, r) for a, b, t, r in ((1.08, -0.1, -0.5, 0.18), (1.1, -0.12, -1.05, 0.16), (1.0, -0.15, -1.55, 0.13)) for sx in (-1, 1)]
    if d.style != "hand":
        spots += [(0.0, -0.4, 1.2, 0.2), (0.52, -0.15, 1.05, 0.19), (-0.52, -0.15, 1.05, 0.19), (0.0, 0.4, 1.1, 0.2), (0.0, 0.92, 0.55, 0.19)]
        if "tuft on top" in q["ctx"]:
            spots += [(0.0, -0.1, 1.72, 0.14), (0.05, -0.12, 2.1, 0.09)]
    for a, b, t, r in spots:
        d.head.append(d.fleece("mop", c, d.hp(a, b, t), r * u, lean=True))


@piece("sweep")
def _sweep(d, q):
    """Curls swept over to one side: a heap of them leaning that way, one curl
    in the streak's colour. (Hand of YHWH leans its own hair: sheep.hand_sheep.)"""
    if d.style == "hand":
        return
    u = d.u
    c = d.col(q["colour"], d.C.get("tuft") or d.wool)
    streak = d.C.get("tuft2") or shade(c, 1, 0.85)
    for i, (a, b, t, r) in enumerate(((0.1, 0.3, 1.12, 0.2), (0.5, 0.22, 1.42, 0.19), (0.92, 0.15, 1.58, 0.17), (1.28, 0.1, 1.54, 0.14), (1.54, 0.05, 1.36, 0.11), (0.34, -0.6, 1.18, 0.15), (0.74, -0.5, 1.42, 0.13), (-0.3, -0.5, 1.0, 0.13))):
        d.head.append(d.fleece("sweep", streak if i == 6 else c, d.hp(a, b, t), r * u, lean=True))


# ---------------------------------------------------------------------------
# Sweets
# ---------------------------------------------------------------------------
@piece("lollies")
def _lollies(d, q):
    """Two swirl lollipops stuck in the curls on top, one each side: a disc on
    its stick, the swirl proud of both its faces, so that it shows from behind
    too."""
    g = d.u * (1.25 if d.up else 1.0)
    for sx, col, swirl, r, rise in ((-1, "#ff7fb6", "#fff6f0", 0.2, 0.07), (1, "#ffd23f", "#ff8a1f", 0.23, 0.1)):
        base = d.hp(sx * 0.42, -0.2, 0.78)
        cen = base + d.R @ V(sx * 0.17, -0.04, rise + r) * g
        n = (d.R @ V(sx * 0.3, -1.0, 0.16)).normalized()
        e1 = n.cross(V(0, 0, 1)).normalized()
        e2 = e1.cross(n)
        d.head.append(d.S.tube("lollystick", "#fff6f0", [base - (cen - base).normalized() * 0.1 * g, cen], 0.022 * g, cls="plastic", sides=5, res=1))
        d.head.append(d.S.cyl("lolly", col, cen, r * g, 0.044 * g, rot=n.to_track_quat("Z", "Y").to_euler(), cls="paint", seg=20))
        pts = [cen + (e1 * math.cos(a) + e2 * math.sin(a)) * (r * g * (0.06 + 0.8 * i / 19)) for i, a in ((i, sx * i / 19 * 2.3 * math.tau) for i in range(20))]
        d.head.append(d.S.band("lollyswirl", swirl, pts, 0.032 * g, cls="paint", sides=6))


@piece("sweets")
def _sweets(d, q):
    """Wrapped sweets tucked in the curls: two over the brow, two behind."""
    g = d.u * (1.4 if d.up else 1.0)
    for i, (a, b, t, col) in enumerate(((-0.58, -0.82, 0.58, "#ff6fae"), (0.58, -0.82, 0.58, "#8fe0c0"), (-0.5, 0.85, 0.5, "#ffd23f"), (0.5, 0.85, 0.5, "#ff6fae"))):
        p = d.on_head(d.hp(a, b, t), 0.045 * g)
        out = (p - d.H).normalized()
        ax = out.cross(V(0, 0, 1))
        ax = ax.normalized() if ax.length > 1e-4 else V(1, 0, 0)
        ax = Matrix.Rotation(0.5 if i % 2 else -0.5, 3, out) @ ax
        d.head.append(d.bit("sweet", col, p, 1, (0.05 * g, 0.05 * g, 0.075 * g), ax.to_track_quat("Z", "Y").to_euler(), cls="paint"))
        for sg in (-1, 1):
            e = ax * sg
            d.head.append(d.S.cyl("sweetend", "#fff6f0", p + e * 0.105 * g, 0.012 * g, 0.07 * g, 0.045 * g, rot=e.to_track_quat("Z", "Y").to_euler(), cls="paint", seg=8))


def _striped_ribbon(d, name, pts, w, cols, thick, across, twist=0.0, cls="paint", res=5):
    """A ribbon through pts, striped along its length in cols, standing on
    `across` and turned over by up to `twist` toward each end."""
    path = catmull([Vector(p) for p in pts], res)
    m = len(path) - 1

    def fn(u, v):
        x = min(m - 1e-6, max(0.0, v * m))
        i = int(x)
        p = path[i] + (path[i + 1] - path[i]) * (x - i)
        tg = (path[min(m, i + 1)] - path[max(0, i - 1)]).normalized()
        ac = across - tg * across.dot(tg)
        ac = ac.normalized() if ac.length > 1e-4 else tg.cross(V(1, 0, 0)).normalized()
        if twist:
            ac = Matrix.Rotation(twist * math.cos(math.pi * v) ** 3, 3, tg) @ ac
        return p + ac * ((u - 0.5) * w)
    # Its stripes are narrow: thinning the pilot would run them together, so
    # the ribbon is kept whole and the rest of the body gives the triangles.
    return [keep_whole(o) for o in cloth(d.S, name, fn, len(cols), m, lambda i, j: cols[i], thick, cls)]


@piece("taffy")
def _taffy(d, q):
    """A ribbon of striped taffy, pulled out long: sagging between the hands
    (upright), or round the front of the chest with its ends streaming back."""
    cols = ["#ff8fc0", "#fff6f0", "#ffe07a", "#9fe8c8", "#ff8fc0"]
    if d.up:
        l, r = d.A["hands"]
        a, b = l + V(0.0, -0.045, -0.05), r + V(0.0, -0.045, -0.05)
        pts = [a + V(-0.12, 0.05, -0.2), a + V(-0.07, 0.0, -0.08), a, a + V(0.12, -0.1, -0.09), V(0, a.y - 0.19, a.z - 0.16), b + V(-0.12, -0.1, -0.09), b, b + V(0.07, 0.0, -0.08), b + V(0.12, 0.05, -0.2)]
        d.body.extend(_striped_ribbon(d, "taffy", pts, 0.09, cols, 0.012, V(0, 0, 1), twist=1.1))
        return
    worn = [d.A["body"]] + d.over
    B, bs, g = d.B, d.bs, d.f / 1.3
    pts = []
    for i in range(9):
        ph = math.radians(-104 + 208 * i / 8)
        dv = V(math.sin(ph), -math.cos(ph), 0)
        o = V(0, B.y - 0.12 * bs.y, B.z + bs.z * (-0.3 + 0.34 * (ph / 1.8) ** 2))
        hit, _ = hit_any(worn, o + dv * 3, -dv, 6)
        pts.append((hit if hit is not None else o + dv * bs.x) + dv * (0.035 * g + 0.012))
    left = [pts[0] + V(-0.24, 0.7, 0.1) * g, pts[0] + V(-0.2, 0.46, -0.02) * g, pts[0] + V(-0.1, 0.22, 0.07) * g]
    right = [pts[-1] + V(0.1, 0.22, 0.07) * g, pts[-1] + V(0.2, 0.46, -0.02) * g, pts[-1] + V(0.24, 0.7, 0.1) * g]
    d.body.extend(_striped_ribbon(d, "taffy", left + pts + right, 0.2 * g, cols, 0.02 * g, V(0, 0, 1), twist=0.9))


@piece("sundae")
def _sundae(d, q):
    """A sundae in a tall glass: three scoops, cream, a cherry on top, wafers."""
    g = d.f / 1.3 if not d.up else 0.5
    s = d.side + (V(0.1, -0.02, -0.12) * g if not d.up else V(0.012, -0.07, 0.04))
    at = lambda x, y, z: s + V(x, y, z) * g
    glass = "#ff9fc0"
    d.body.append(d.S.cyl("sundaefoot", glass, at(0, 0, 0.012), 0.085 * g, 0.024 * g, 0.07 * g, cls="paint", seg=14))
    d.body.append(d.S.cyl("sundaestem", glass, at(0, 0, 0.08), 0.022 * g, 0.12 * g, cls="paint", seg=8))
    d.body.append(d.S.cyl("sundaeglass", glass, at(0, 0, 0.25), 0.05 * g, 0.22 * g, 0.135 * g, cls="paint", seg=16))
    for z in (0.21, 0.3):
        d.body.append(d.S.torus("sundaering", "#fff6f0", at(0, 0, z), (0.05 + 0.085 * (z - 0.14) / 0.22) * g, 0.012 * g, cls="paint", seg=16, ring=4))
    for i, col in enumerate(("#ffe680", "#ff8fb0", "#b9dd9c")):
        a = 0.5 + i * math.tau / 3
        d.body.append(d.bit("scoop", col, at(math.cos(a) * 0.062, math.sin(a) * 0.062, 0.4), 0.082 * g, cls="paint"))
    d.body.append(d.bit("sundaecream", "#fffaf0", at(0, 0, 0.485), 0.062 * g, (1, 1, 0.85), cls="paint"))
    d.body.append(d.bit("cherry", d.col(q["colour"], "#d8203a"), at(0.005, -0.005, 0.565), 0.04 * g, cls="paint"))
    d.body.append(d.S.tube("cherrystalk", "#5a7a2a", [at(0.005, -0.005, 0.6), at(0.03, 0, 0.66), at(0.07, 0, 0.69)], 0.007 * g, cls="plastic", sides=4, res=2))
    if "wafer" in q["ctx"]:
        for sx in (-1, 1):
            ax = V(sx * 0.5, 0.25, 0.83).normalized()
            d.body.append(d.S.cyl("wafer", "#e8b46a", at(sx * 0.1, 0.05, 0.5), 0.02 * g, 0.26 * g, rot=ax.to_track_quat("Z", "Y").to_euler(), cls="paint", seg=8))


@piece("bowl")
def _bowl(d, q):
    """A bowl of something molten, carried at the other side from the hand
    that holds the whisk."""
    c = d.col(q["colour"], "#c8763a")
    m = re.search(r"molten ([a-z]+)", q["ctx"])
    fill = COLOURS.get(m.group(1), "#5a3420") if m else "#5a3420"
    if d.up:
        cen, r = d.A["hands"][0] + V(-0.03, -0.115, 0.0), 0.088
    else:
        g = d.f / 1.3
        # Clear of the body and of what it wears: the bowl is 0.2 across.
        out = hit_any([d.A["body"]] + d.over, V(-6, d.side.y - 0.02 * g, d.side.z + 0.02 * g), (1, 0, 0), 12)[0]
        x = min(-d.side.x - 0.12 * g, (out.x if out is not None else -d.side.x) - 0.24 * g)
        cen, r = V(x, d.side.y - 0.02 * g, d.side.z + 0.02 * g), 0.19 * g
    d.body.append(cut(d.S.sphere("bowl", c, cen, 1, (r, r, r * 0.84), cls="metal", seg=20, ring=12), cen, (0, 0, -1)))
    d.body.append(d.S.torus("bowlrim", shade(c, 0.9, 1.12), cen, r, r * 0.07, cls="metal", seg=20, ring=5))
    # What is in it stands a little proud of the rim, as something thick does.
    d.body.append(cut(d.S.sphere("molten", fill, cen + V(0, 0, -r * 0.02), 1, (r * 0.95, r * 0.95, r * 0.14), cls="paint", seg=18, ring=8), cen + V(0, 0, -r * 0.02), (0, 0, 1)))
    d.body.append(d.bit("moltenpeak", mix(fill, "#ffffff", 0.16), cen + V(r * 0.12, 0, r * 0.1), 1, (r * 0.36, r * 0.36, r * 0.13), cls="paint"))
    # A drip of it over the rim.
    d.body.append(d.S.tube("moltendrip", fill, [cen + V(r * 0.5, -r * 0.75, 0.01), cen + V(r * 0.57, -r * 0.86, 0.012), cen + V(r * 0.55, -r * 0.84, -r * 0.3)], lambda t: r * (0.085 + 0.03 * t), cls="paint", sides=6, res=3))


@piece("pogo")
def _pogo(d, q):
    """A pogo stick: a pole on a sprung foot, pegs to stand on, a handlebar.
    Stood at the side on four legs; held before the pilot upright."""
    pole = d.col(q["colour"], d.acc)
    if d.up:
        g, x, y, bar = 0.5, 0.0, -0.132, 0.76
        halfbar = 0.4
    else:
        g = d.f / 1.3
        x, y, bar = d.side.x + 0.2 * g, d.side.y, 1.28 * g
        halfbar = 0.21 * g
    at = lambda z: V(x, y, z)
    zs = 0.44 * g                       # where the pole ends and the spring begins
    d.body.append(d.bit("pogotip", "#25222b", at(0.045 * g), 0.052 * g, (1, 1, 0.85), cls="rubber"))
    d.body.append(d.S.cyl("pogorod", "#c9ced8", at(0.25 * g), 0.018 * g, 0.42 * g, cls="chrome", seg=8))
    n = 40
    pts = [at(0.09 * g + (zs - 0.11 * g) * i / (n - 1)) + V(math.cos(i / (n - 1) * 5 * math.tau), math.sin(i / (n - 1) * 5 * math.tau), 0) * (0.05 * g) for i in range(n)]
    d.body.append(d.S.band("pogospring", "#ffd23f", pts, 0.014 * g, cls="paint", sides=5))
    d.body.append(d.S.cyl("pogopole", pole, at((zs + bar) / 2 + 0.02 * g), 0.034 * g, bar - zs + 0.08 * g, cls="paint", seg=10))
    d.body.append(d.S.cyl("pogopeg", "#25222b", at(zs + 0.03 * g), 0.027 * g, 0.36 * g, rot=(0, math.pi / 2, 0), cls="rubber", seg=8))
    d.body.append(d.S.cyl("pogobar", "#c9ced8", at(bar), 0.02 * g, halfbar * 2, rot=(0, math.pi / 2, 0), cls="chrome", seg=8))
    for sx in (-1, 1):
        d.body.append(d.S.cyl("pogogrip", "#e5302a", at(bar) + V(sx * (halfbar - 0.05 * g), 0, 0), 0.032 * g, 0.13 * g, rot=(0, math.pi / 2, 0), cls="rubber", seg=8))
    d.body.append(d.bit("pogocap", pole, at(bar + 0.06 * g), 0.04 * g, cls="paint"))


@piece("deck")
def _deck(d, q):
    """A DJ deck: a slab with a record on its platter, four lit pads, knobs.
    At the side on four legs, tipped up to show its face; upright it hangs
    before the hips on a strap round the neck."""
    c = d.col(q["colour"], "#1fb0a0")
    if d.up:
        g = 0.72
        cen, n, a = V(0, -0.315, 1.0), V(0, -0.55, 0.84).normalized(), V(1, 0, 0)
    else:
        g = d.f / 1.3
        cen, n = d.side + V(0.26, -0.05, 0.16) * g, V(0.45, -0.35, 0.82).normalized()
        a = V(0, 1, 0)
        a = (a - n * a.dot(n)).normalized()
    b = n.cross(a)
    rot = Matrix((a, b, n)).transposed().to_euler()
    W, D, T = 0.58 * g, 0.36 * g, 0.07 * g
    at = lambda x, y, z=0.0: cen + a * (x * g) + b * (y * g) + n * (T / 2 + z * g)
    d.body.append(d.S.box("deck", c, cen, (W, D, T), rot, cls="paint", bevel=0.012 * g))
    d.body.append(d.S.box("deckface", shade(c, 1, 0.55), at(0, 0, 0.002), (W * 0.94, D * 0.9, 0.006 * g), rot, cls="paint", bevel=0))
    d.body.append(d.S.cyl("platter", "#1d1a22", at(-0.13, 0.0, 0.016), 0.135 * g, 0.022 * g, rot=rot, cls="paint", seg=20))
    d.body.append(d.S.torus("groove", "#4a4658", at(-0.13, 0.0, 0.028), 0.095 * g, 0.005 * g, rot=rot, cls="paint", seg=16, ring=4))
    d.body.append(d.S.cyl("recordlabel", "#ff3fa0", at(-0.13, 0.0, 0.03), 0.052 * g, 0.008 * g, rot=rot, cls="paint", seg=12))
    d.body.append(d.bit("spindle", "#c9ced8", at(-0.13, 0.0, 0.036), 0.012 * g, cls="chrome"))
    for i, col in enumerate(("#ff3fa0", "#ffe04d", "#3fd7ff", "#7dff6a")):
        d.body.append(d.S.box("pad", col, at(0.125 + 0.095 * (i % 2), 0.03 - 0.095 * (i // 2), 0.012), (0.075 * g, 0.075 * g, 0.02 * g), rot, cls="glow", bevel=0.006 * g))
    for i in range(3):
        d.body.append(d.S.cyl("knob", "#f6f4f0", at(0.09 + 0.075 * i, 0.13, 0.016), 0.02 * g, 0.03 * g, rot=rot, cls="plastic", seg=8))
    if d.up:
        for sx in (-1, 1):
            p0 = cen + a * (sx * W * 0.42) + b * (D * 0.45)
            d.body.append(d.S.tube("deckstrap", "#25222b", [p0, V(sx * 0.17, -0.215, 1.3), V(sx * 0.12, -0.165, 1.5), V(sx * 0.085, -0.03, 1.63)], 0.009, cls="fabric", sides=5, res=3))


def _notes(d, q):
    """Music in the air: quavers and beamed pairs, drifting up beside the head.
    (Adrift: a portrait is framed on the face, not on them.)"""
    u = d.u * (1.45 if d.up else 1.0)
    wide = 1.45 if d.up else 1.0
    cols = [q["colour"]] if q["colour"] else ["#ff3fa0", "#3fd7ff", "#ffe04d", "#7dff6a"]
    put = lambda o: d.head.append(afloat(o))
    for i, (a, b, t, pair) in enumerate(((1.95, -0.2, 0.9, False), (-1.9, 0.1, 0.2, True), (2.3, 0.5, -0.4, True), (-2.15, -0.3, 1.5, False))):
        p = d.hp(a * wide, b, t)
        col = d.col(cols[i % len(cols)])
        lean = 0.25 if i % 2 else -0.2
        T = Matrix.Rotation(lean, 3, "Y")
        for h in ([V(0, 0, 0), V(0.2, 0, 0.05)] if pair else [V(0, 0, 0)]):
            put(d.bit("note", col, p + T @ (h * u), 1, (0.075 * u, 0.03 * u, 0.055 * u), (0, lean - 0.45, 0), cls="glow"))
            put(d.S.tube("notestem", col, [p + T @ ((h + V(0.06, 0, 0.02)) * u), p + T @ ((h + V(0.06, 0, 0.3)) * u)], 0.012 * u, cls="glow", sides=4, res=1))
        if pair:
            put(d.S.tube("notebeam", col, [p + T @ (V(0.06, 0, 0.3) * u), p + T @ (V(0.26, 0, 0.35) * u)], 0.02 * u, cls="glow", sides=4, res=1))
        else:
            put(d.blade("noteflag", col, p + T @ (V(0.06, 0, 0.3) * u), p + T @ (V(0.17, 0, 0.14) * u), 0.07 * u, cls="glow", flat=V(0, -1, 0), thick=0.15))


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
        g = u
        if d.up:
            # Upright the head is small: the petals are larger against it and
            # fall wide of it, past the shoulders.
            g = u * 1.8
            spots = []
            for i in range(7):
                a = i * 0.9 + rnd.uniform(-0.3, 0.3)
                r = rnd.uniform(1.7, 2.6) * rx
                spots.append(d.cr + V(math.cos(a) * r, math.sin(a) * r * 0.55 - 0.1 * rx, rnd.uniform(-2.3, 1.1) * rx))
        for i, p in enumerate(spots):
            d.head.append(d.S.sphere("petal", c if i % 2 else shade(c, 1, 1.12), p, 1, (0.06 * g, 0.012, 0.04 * g), (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3)), cls="fabric", seg=8, ring=6))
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
        # Water, or what the look says is splashing ("splashes of tea").
        tea = "tea" in ctx.split()
        cup = d.part("cup")
        c = d.col(q["colour"], (cup and cup["colour"] or "#c8a8f0") if tea else "#5aa8f0")
        cls_ = "paint" if tea else "glass"
        g = u * (1.5 if d.up and tea else 1.0)
        to = d.head
        if tea and cup:
            # Tea splashing out of the cup the pilot stands in: thrown up from
            # its rim, on the side the straw is not.
            cen, z0, z1, r0, r1, ky, cg = _cup_shape(d)
            to, spots, g = d.body, [], cg * 1.15
            for th, out, up in ((-2.45, 1.12, 0.55), (-1.1, 1.14, 0.5), (-0.7, 1.22, 0.95), (-0.2, 1.16, 0.62), (3.45, 1.16, 0.85)):
                spots.append(V(cen.x + math.cos(th) * r1 * out, cen.y + math.sin(th) * r1 * ky * out, z1 + up * 0.36 * cg))
        for p in spots[:5]:
            to.append(d.bit("drop", c, p, 0.05 * g, (1, 1, 1.25), cls=cls_))
            to.append(d.S.cyl("droptip", c, p + V(0, 0, 0.075 * g), 0.036 * g, 0.07 * g, 0.003, cls=cls_, seg=8))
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
        if "notes" in q["clause"].split():
            return _notes(d, q)
        if "strewn" in ctx.split():
            return _strewn(d, d.col(q["colour"], "#fff1a8"))
        fire = "fiery" in ctx or "fire" in ctx
        sand = "sand" in ctx
        c = d.col(q["colour"], "#ff8a2a" if fire else "#fff1a8")
        if "swirl" in ctx and "hoof" in ctx:
            return _hoof_swirl(d, c)
        if "swirl" in ctx and "galaxy" in ctx:
            return _galaxy(d, q)
        if "swirl" in ctx:
            # A swirl in the air beside the pilot.
            g = d.f / 1.3 if not d.up else 0.62
            cen = d.cr + (V(0.0, 0.3 * rx, 2.2 * rx) if "overhead" in ctx else V(-1.9 * rx, 0.6 * rx, 0.1 * rx))
            pts = [cen + V(math.cos(i * 0.95) * (0.03 + 0.021 * i), 0.012 * i, math.sin(i * 0.95) * (0.03 + 0.021 * i)) * g for i in range(14)]
            d.body.append(d.S.tube("swirl", c, pts, lambda t: (0.008 + 0.022 * math.sin(math.pi * min(1.0, t * 1.15))) * g, cls="glow" if not sand else "paint", sides=5, res=3))
            return
        for p in spots[:6]:
            d.head.append(d.bit("spark", c, p, 0.045 * u, cls="glow"))


def _hoof_swirl(d, c):
    """A coil of light winding up round one front hoof (one hand, upright)."""
    if d.up:
        h = d.A["hands"][1]
        base, H_, r0, r1, g = V(h.x, h.y, h.z - 0.14), 0.3, 0.085, 0.14, 0.5
    else:
        leg = d.A["legs4"][0]
        foot = leg["pts"][-1]
        g = d.f / 1.3
        base, H_, r0, r1 = V(foot.x, foot.y, 0.04 * g), 0.38 * g, leg["r"] * 1.9 + 0.03 * g, leg["r"] * 2.4 + 0.05 * g
    n = 26
    pts = [base + V(math.cos(i / (n - 1) * 2.4 * math.tau + 0.6) * (r0 + (r1 - r0) * i / (n - 1)), math.sin(i / (n - 1) * 2.4 * math.tau + 0.6) * (r0 + (r1 - r0) * i / (n - 1)), H_ * i / (n - 1)) for i in range(n)]
    d.body.append(d.S.band("swirl", c, pts, lambda t: (0.01 + 0.024 * math.sin(math.pi * min(1.0, t * 1.08))) * g, cls="glow", sides=5))
    for a, t in ((0.5, 0.35), (2.6, 0.7), (4.4, 1.05)):
        d.body += d.star("swirlstar", mix(c, "#ffffff", 0.5), base + V(math.cos(a) * r1 * 1.25, math.sin(a) * r1 * 1.25, H_ * t), 0.045 * g)


def _galaxy(d, q):
    """A galaxy turning over the head: two arms of light wound round a
    bright heart, on a disc tipped toward whoever is looking."""
    rx = d.hatf["rx"]
    cen = d.cr + V(0, 0.1 * rx, 1.7 * rx)
    R = 1.32 * rx
    tilt = math.radians(55)
    n = V(0, -math.sin(tilt), math.cos(tilt))
    e1, e2 = V(1, 0, 0), V(0, math.cos(tilt), math.sin(tilt))
    on = lambda r, a: cen + (e1 * math.cos(a) + e2 * math.sin(a)) * r
    for k, col in enumerate((d.col(q["colour"], "#9fc8ff"), "#b79aff")):
        pts = [on(R * (0.16 + 0.84 * i / 17), k * math.pi + 0.4 + i / 17 * 1.3 * math.tau) for i in range(18)]
        d.body.append(d.S.band("galaxyarm", col, pts, lambda t: (0.028 + 0.075 * math.sin(math.pi * min(1.0, t * 1.1)) ** 0.8) * rx, cls="glow", sides=5))
    d.body.append(d.bit("galaxyheart", "#fff6d8", cen, 0.2 * rx, (1, 1, 0.55), (tilt, 0, 0), cls="glow"))
    d.body += d.star("galaxystar", "#ffffff", cen + n * 0.1 * rx, 0.36 * rx, axis=n)
    for r, a in ((0.55, 2.3), (0.78, 4.6), (0.92, 0.2), (0.62, 5.6), (0.98, 3.3)):
        d.body += d.star("galaxystar", "#fff1a8", on(R * r, a) + n * 0.03 * rx, 0.09 * rx, axis=n)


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
    if not cover or d.hard:
        return
    wool = d.A["body"]
    freeze(wool)
    bm = bmesh.new()
    bm.from_mesh(wool.data)
    bm.normal_update()
    hid = []
    for v in bm.verts:
        hit, _ = hit_any(cover, v.co + v.normal * 0.003, v.normal, 0.12)
        if hit is None and d.up:
            # The real fleece is lumpier than the cloth cut over it (over the
            # shoulders most of all): a lock that comes through the cloth by
            # less than a finger's width goes with the fleece under it, or it
            # would show as a fleck of wool on the jacket.
            hit, _ = hit_any(cover, v.co + v.normal * 0.004, -v.normal, 0.05)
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

    def covered(c):
        n = (c - axis(c)).normalized()
        return hit_any(cover, c + n * 0.5, -n, 0.495)[0] is not None
    keep = []
    for o in d.body:
        if o is not None and o is not wool and o not in cover and o.name.split(".")[0] == "curl":
            if "ff_on" in o:
                # A lock that stands off the fleece: it goes if cloth covers
                # the fleece anywhere along where it lies (its point would
                # come through the cloth; its own middle is outside it).
                q = list(o["ff_on"])
                at = [V(*q[i:i + 3]) for i in range(0, len(q), 3)]
            else:
                mw = world_matrix(o)
                at = [sum((mw @ v.co for v in o.data.vertices), Vector()) / max(1, len(o.data.vertices))]
            if any(covered(c) for c in at):
                bpy.data.objects.remove(o, do_unlink=True)
                continue
        keep.append(o)
    d.body[:] = keep


# ---------------------------------------------------------------------------
# A robot's face and hands
# ---------------------------------------------------------------------------
# What a face is drawn with: all of it goes when the face is a screen.
FACE_PARTS = ("eyewhite", "iris", "irisdark", "irislight", "pupil", "shine", "glint", "lash", "lid", "eyelid", "eyeline", "brow", "cheek", "nose", "nostril",
              "mouth", "lip", "philtrum", "muzzle", "earin")


@piece("screen")
def _screen(d, q):
    """A robot's face: a dark screen where the face was, eyes and a smile lit
    on it in pixels, the fleece drawn round it like a hood, a bezel where
    they meet."""
    S, A, u = d.S, d.A, d.u
    head = A["headobj"]
    c = d.col(q["colour"], "#25222b")
    fc, fr, _ = A["face"]
    H, hs = d.H, d.hs
    gone = [o for o in d.head if o is not None and o is not head and o.name.split(".")[0] in FACE_PARTS]
    for o in d.head:
        # Hand of YHWH's locks over the brow would hang across the screen.
        if o is not None and o is not head and o.name.split(".")[0] == "hair" and o not in gone and d.style == "hand":
            mw = world_matrix(o)
            mid = sum((mw @ v.co for v in o.data.vertices), Vector()) / max(1, len(o.data.vertices))
            if mid.y < H.y - 0.55 * hs.y and mid.z < H.z + 0.85 * hs.z:
                gone.append(o)
    for o in gone:
        d.head.remove(o)
        if o in d.faces:
            d.faces.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)
    y0 = fc.y - 0.52 * fr.y                       # the hood comes this far forward
    if d.style == "real":
        # The real head has a snout: a screen is flat. Everything before the
        # brow is pressed back into one face, a little rounded.
        yc = fc.y - 0.64 * fr.y
        freeze(head)
        for v in head.data.vertices:
            if v.co.y < yc:
                rho = min(1.0, (v.co.x / (fr.x * 0.85)) ** 2 + ((v.co.z - fc.z + 0.02) / (fr.z * 0.95)) ** 2)
                v.co.y = yc - 0.03 * fr.y * (1 - rho)
        head.data.update()
        y0 = yc + 0.16 * fr.y
    set_mat(head, S.material(c, "paint"))
    for o in d.head:
        if o is not None and o.name.split(".")[0] == "ear" and d.style != "hand":
            set_mat(o, S.material(d.C.get("ears") or d.acc, "paint"))
    # The hood: the fleece round the back of the head and up to the screen.
    wool = d.C.get("tuft") or d.wool
    if d.style == "hand":
        hood = shell(head, S._name("hood"), S.material(wool, "wool"), fc, 1.1)
    elif d.style == "real":
        hood = freeze(sphere(S._name("hood"), None, fc, 1, tuple(fr * 1.1), seg=32, ring=18))
        remesh(hood, 0.012, 2)
        off = d.rnd.random() * 40
        displace_noise(hood, fn=lambda co, n: 0.016 * (0.5 - noise.voronoi(co * 18 + V(off, 0, 0), distance_metric="DISTANCE")[0][0]))
        set_mat(hood, S.material(wool, "wool"))
        decimate(hood, 1500)
    else:
        hood = S.sphere("hood", wool, fc, 1, tuple(fr * 1.09), cls="wool", seg=24, ring=14)
    cut(hood, V(0, y0, 0), V(0, 1, 0))
    d.head.append(hood)
    # Where hood and screen meet: found by rays in the plane of the cut.
    edge, gap = [], []
    for i in range(28):
        t = i / 28 * math.tau
        dv = V(math.cos(t), 0, math.sin(t))
        o_ = V(fc.x, y0 + 0.006 * u, fc.z)
        ph, _ = hit_any([hood], o_ + dv * 2, -dv, 4)
        pf, _ = hit_any([head], o_ + dv * 2, -dv, 4)
        if ph is None or pf is None:
            continue
        edge.append(V((ph.x + pf.x) / 2, y0 - 0.012 * u, (ph.z + pf.z) / 2))
        gap.append((ph - pf).length / 2)
    if len(edge) >= 8:
        rb = max(0.03 * u, sum(gap) / len(gap) + 0.014 * u)
        d.head.append(S.band("bezel", "#ffc83a", edge + edge[:1], rb, cls="gold", sides=6))
        # Curls round the screen.
        n = 9 if d.style == "hand" else 12
        for k in range(n):
            p = edge[int((k + 0.5) / n * len(edge)) % len(edge)]
            dv = V(p.x - fc.x, 0, p.z - fc.z).normalized()
            d.head.append(d.fleece("hoodcurl", wool, p + dv * (rb * 0.7 + 0.03 * u) + V(0, 0.1 * u, 0), 0.105 * u, lean=True))
    # Its eyes and its smile, in pixels: each a small lit square lying on the screen.
    m = re.search(r"([a-z]+) pixel", q["ctx"])
    lit = COLOURS.get(m.group(1)) if m else None
    lit = mix(lit or "#3fae5a", "#c8ffd8", 0.35)
    px = 0.045 * u

    def pixel(x, z):
        p, n = hit_any([head], (x, fc.y - 3, z), (0, 1, 0), 6)
        if p is not None:
            d.head.append(S.box("pixel", lit, p + n * (px * 0.12 + 0.002), (px * 0.86, px * 0.26, px * 0.86), d.lie(n), cls="glow", bevel=0))
    for e in A["eyes"]:
        # An arch: three across the top, one down each side below.
        for col, row in ((-1, 1), (0, 1), (1, 1), (-2, 0), (2, 0), (-2, -1), (2, -1)):
            pixel(e.x + col * px, e.z + row * px)
    zs = A["mouth"].z + {"cartoon": 0.1, "hand": 0.075, "real": 0.11}[d.style] * u
    for row, wide in enumerate((7, 5, 3)):
        for k in range(wide):
            pixel((k - (wide - 1) / 2) * px, zs - row * px)


def _robot_arm(d, s):
    """Where a robot's hand goes on the side s: its wrist, the way it points
    and its size. Upright the hand the body was built with comes off; on four
    legs a small bellows arm is grown from the shoulder, forward past the face."""
    if d.up:
        sho, elb, wri = next(a for a in d.A["arms"] if (a[0].x > 0) == (s > 0))
        for o in [o for o in d.body if o is not None and o.name.split(".")[0] in ("palm", "finger", "nail", "thumb")]:
            lo, hi = bounds([o])
            if ((lo.x + hi.x) / 2 > 0) == (s > 0):
                d.body.remove(o)
                bpy.data.objects.remove(o, do_unlink=True)
        return wri, (wri - elb).normalized(), 0.72
    g = d.f / 1.3
    dv = V(s * 0.55, -0.7, 0.35).normalized()
    hit, _ = hit_any([d.A["body"]], d.B + dv * 3, -dv, 6)
    root = hit if hit is not None else d.B + V(s * d.bs.x * 0.6, -d.bs.y * 0.6, d.bs.z * 0.5)
    d.body.append(d.S.sphere("joint", "#9a98a0", root, 0.095 * g, cls="paint", seg=14, ring=8))
    mid = root + V(s * 0.1, -0.24, 0.06) * g
    end = mid + V(s * 0.03, -0.3, -0.12) * g
    _bellows(d, "bellows", [root, mid, end], 0.085 * g, 0.068 * g, "#9a98a0")
    return end, (end - mid).normalized(), g


def _wrist(d, W, ax, g):
    rot = ax.to_track_quat("Z", "Y").to_euler()
    d.body.append(d.S.cyl("wrist", "#6a6e78", W + ax * 0.03 * g, 0.055 * g, 0.07 * g, rot=rot, cls="metal", seg=10))
    d.body.append(d.S.cyl("wristring", "#ffd23f", W + ax * 0.072 * g, 0.045 * g, 0.022 * g, rot=rot, cls="paint", seg=10))
    return rot


@piece("gripper")
def _gripper(d, q):
    """A robot's hand: two fingers of steel that close on what it holds."""
    W, ax, g = _robot_arm(d, 1)
    _wrist(d, W, ax, g)
    e = ax.cross(V(0, 1, 0) if d.up else V(0, 0, 1)).normalized()
    base = W + ax * 0.085 * g
    for sd in (-1, 1):
        pts = [base + e * sd * 0.02 * g, base + e * sd * 0.075 * g + ax * 0.05 * g, base + e * sd * 0.07 * g + ax * 0.11 * g, base + e * sd * 0.028 * g + ax * 0.155 * g]
        d.body.append(d.S.tube("gripper", "#c9ced8", pts, 0.017 * g, cls="chrome", sides=6, res=3))
        d.body.append(d.bit("grippertip", "#e5302a", pts[-1], 0.021 * g, cls="plastic"))


@piece("magnet")
def _magnet(d, q):
    """A robot's other hand: a horseshoe magnet, and the nut it is pulling in."""
    S = d.S
    W, ax, g = _robot_arm(d, -1)
    rot = _wrist(d, W, ax, g)
    e = ax.cross(V(0, 1, 0) if d.up else V(0.35, 0, 1)).normalized()
    red, R, r, L = "#e5302a", 0.055 * g, 0.022 * g, 0.075 * g
    c0 = W + ax * (0.085 * g + R)
    M = Matrix((e, -ax, e.cross(-ax))).transposed()
    d.body.append(S.torus("magnet", red, c0, R, r, rot=M.to_euler(), cls="paint", arc=math.pi, seg=12, ring=8))
    for sd in (-1, 1):
        leg = c0 + e * sd * R
        d.body.append(S.cyl("magnet", red, leg + ax * L / 2, r, L, rot=rot, cls="paint", seg=8))
        d.body.append(S.cyl("magnetpole", "#f6f4f0", leg + ax * (L + 0.014 * g), r * 1.02, 0.028 * g, rot=rot, cls="paint", seg=8))
    # The nut, just out of its reach and on its way in.
    d.body.append(torus(S._name("nut"), S.material("#c9ced8", "chrome"), c0 + ax * (L + 0.105 * g), 0.032 * g, 0.014 * g, 6, 4, M.to_euler()))


@piece("thrusters")
def _thrusters(d, q):
    """Thrusters for hooves: a flared nozzle over each, flame licking out
    from under it across the ground."""
    S = d.S
    m = re.search(r"([a-z]+) flames", q["ctx"])
    fc = (COLOURS.get(m.group(1)) if m else None) or "#3fa8ff"
    hot = mix(fc, "#ffffff", 0.6)
    if d.up:
        feet = [(V(an.x, an.y - 0.03, 0.0), 0.092, 0.07, 0.135) for kn, an in d.A["shins"]]
    else:
        feet = [(V(leg["pts"][-1].x, leg["pts"][-1].y - 0.016, 0.0), leg["r"] * 1.68, leg["r"] * 1.25, leg["r"] * 1.95) for leg in d.A.get("legs4", [])]
    for foot, r0, r1, h in feet:
        d.body.append(S.cyl("thruster", "#6a6e78", foot + V(0, 0, h / 2 + 0.002), r0, h, r1, cls="metal", seg=14))
        d.body.append(S.torus("thrusterring", "#ffd23f", foot + V(0, 0, h * 0.95), r1 * 1.02, r1 * 0.15, cls="paint", seg=14, ring=5))
        for i in range(6):
            a = i / 6 * math.tau + 0.4
            dv = V(math.cos(a), math.sin(a), 0)
            base = foot + dv * r0 * 0.85 + V(0, 0, 0.12 * r0)
            tip = foot + dv * r0 * (1.9 + 0.4 * (i % 2)) + V(0, 0, (0.4 + 0.5 * (i % 2)) * r0)
            d.body.append(d.blade("flame", fc if i % 2 else hot, base, tip, r0 * 0.62, cls="glow", flat=V(0, 0, 1), thick=0.22))


# ---------------------------------------------------------------------------
# Held, and set down beside
# ---------------------------------------------------------------------------
@piece("letter")
def _letter(d, q):
    """A love letter held out: an envelope, its flap sealed with a heart."""
    if d.up:
        g, at = 0.5, d.side + V(0.05, -0.08, 0.1)
    else:
        g = d.f / 1.3
        at = d.side + V(0.3, -0.14, 0.42) * g
    T = Euler((-0.22, 0.0, 0.32)).to_matrix()
    W, Hh = 0.3 * g, 0.2 * g
    d.body.append(d.S.box("letter", "#fffdf2", at, (W, 0.014 * g, Hh), T.to_euler(), cls="paint", bevel=0))
    face = lambda x, z, lift=0.0085: at + T @ V(x * W, -lift * g, z * Hh)
    d.body.append(d.S.band("letterflap", "#cdbb96", [face(-0.49, 0.48), face(0.0, -0.06), face(0.49, 0.48)], 0.005 * g, cls="paint", sides=4))
    d.body.append(d.heart("letterseal", "#e5302a", face(0.0, -0.06, 0.013), 0.042 * g, T @ V(0, -1, 0)))


@piece("paperplane")
def _paperplane(d, q):
    """A paper plane: a folded dart, gliding beside the head."""
    rx = d.hatf["rx"]
    g = rx / 0.345 * (1.5 if d.up else 1.0)
    c = d.cr + (V(-2.3 * rx, 0.0, 0.25 * rx) if d.up else V(-2.0 * rx, 0.15 * rx, 0.35 * rx))
    fwd = V(0.25, -0.9, 0.3).normalized()
    side = fwd.cross(V(0, 0, 1)).normalized()
    rise = side.cross(fwd)
    L, Wd = 0.44 * g, 0.17 * g
    nose, tail = c + fwd * L * 0.5, c - fwd * L * 0.5
    bm = bmesh.new()
    new = lambda p: bm.verts.new(p)
    bm.faces.new((new(nose), new(tail + side * Wd + rise * 0.045 * g), new(tail + rise * 0.015 * g)))
    bm.faces.new((new(nose), new(tail + rise * 0.015 * g), new(tail - side * Wd + rise * 0.045 * g)))
    bm.faces.new((new(nose), new(tail + rise * 0.015 * g), new(tail - rise * 0.09 * g)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = mesh_obj(d.S._name("paperplane"), bm, d.S.material("#fdfbf4", "paint"), smooth=False)
    mod(o, "SOLIDIFY", thickness=0.008 * g, offset=0.0)
    apply(o)
    d.head.append(afloat(d.S.finish(o, "paint", 0.5)))


@piece("chest")
def _chest(d, q):
    """A treasure chest on the ground, its lid thrown back: gold heaped to the
    brim, coins on the heap, gems among them."""
    S = d.S
    if d.up:
        g, C0 = 0.62, V(0.6, -0.16, 0.0)
    else:
        g = d.f / 1.3
        C0 = V(d.bs.x + 0.34 * g, d.B.y - 0.78 * d.bs.y, 0.0)
    wood, dark, gold = "#8a5a34", "#5a3a22", "#ffc83a"
    yaw = Matrix.Rotation(-0.35, 3, "Z")              # turned a little toward whoever is looking
    at = lambda x, y, z: C0 + yaw @ (V(x, y, z) * g)
    rot = lambda M=None: (yaw @ M).to_euler() if M is not None else yaw.to_euler()
    W, D, Hh = 0.42, 0.28, 0.2
    d.body.append(S.box("chest", wood, at(0, 0, Hh / 2), (W * g, D * g, Hh * g), rot(), cls="wood", bevel=0.012 * g))
    for sx in (-1, 1):
        d.body.append(S.box("chestband", gold, at(sx * 0.13, 0, Hh / 2), (0.04 * g, (D + 0.012) * g, (Hh + 0.008) * g), rot(), cls="gold", bevel=0))
    d.body.append(S.box("chestlock", gold, at(0, -D / 2 - 0.008, Hh * 0.72), (0.07 * g, 0.02 * g, 0.08 * g), rot(), cls="gold", bevel=0.005 * g))
    # The lid: half a barrel, swung back on its hinges.
    swing = Matrix.Rotation(math.radians(-104), 3, "X")
    lid = V(0, D / 2, Hh) + swing @ V(0, -D / 2, 0)
    lay = swing @ Matrix.Rotation(math.pi / 2, 3, "Y")
    for name, col, cls_, depth, r, xs in (("chestlid", wood, "wood", W, D / 2, (0.0,)), ("chestband", gold, "gold", 0.04, D / 2 + 0.006, (-0.13, 0.13))):
        for x in xs:
            o = S.cyl(name, col, at(x, lid.y, lid.z), r * g, depth * g, rot=rot(lay), cls=cls_, seg=14)
            cut(o, at(x, lid.y, lid.z), yaw @ swing @ V(0, 0, 1))
            d.body.append(o)
    d.body.append(S.box("chestlidin", dark, at(0, lid.y, lid.z), ((W - 0.02) * g, (D - 0.02) * g, 0.012 * g), rot(swing), cls="wood", bevel=0))
    heap = lambda x, y: Hh + 0.07 * math.sqrt(max(0.0, 1 - (x / 0.18) ** 2 - (y / 0.11) ** 2))
    d.body.append(d.ball("treasure", gold, at(0, 0, Hh - 0.005), 1, ((W / 2 - 0.03) * g, (D / 2 - 0.03) * g, 0.075 * g), rot(), cls="gold"))
    for k in range(7):
        a = k * 0.9 + 0.3
        x, y = math.cos(a) * 0.12 * (0.4 + 0.06 * ((k * 37) % 10)), math.sin(a) * 0.07
        tip = Euler((d.rnd.uniform(-0.5, 0.5), d.rnd.uniform(-0.5, 0.5), 0)).to_matrix()
        d.body.append(S.cyl("coin", "#ffd23f", at(x, y, heap(x, y) + 0.004), 0.034 * g, 0.012 * g, rot=rot(tip), cls="gold", seg=10))
    for (x, y), col in (((-0.1, -0.03), "#e5302a"), ((0.06, 0.03), "#30d0c8"), ((0.13, -0.05), "#9a5cff")):
        d.body.append(d.blade("gem", col, at(x, y, heap(x, y) - 0.01), at(x, y, heap(x, y) + 0.075), 0.06 * g, cls="crystal", thick=0.5))


def _fado_guitar(d, c):
    """A Portuguese guitar: a round, pear-shaped body, a short neck, and the
    fan of pegs that crowns its head. Slung across the front upright; on four
    legs stood on the ground at the side, leaning on the fleece, its face to
    the front."""
    S = d.S
    if d.up:
        g = 0.62
        J = V(-0.03, -0.275, 1.08)
        a, n = V(0.74, -0.04, 0.67).normalized(), V(0.0, -1.0, 0.12)
    else:
        k = d.f / 1.3
        g = 1.25 * k
        J = V(d.side.x + 0.36 * k, d.side.y - 0.12 * k, 0.39 * g)
        a, n = V(-0.2, 0.05, 0.98).normalized(), V(0.3, -1.0, 0.0)
    n = (n - a * n.dot(a)).normalized()
    b = n.cross(a)
    rot = Matrix((b, n, a)).transposed().to_euler()            # across its face, out of it, along the neck
    flat = Matrix((b, -a, n)).transposed().to_euler()          # a disc lying on its face
    pale, dark = mix(c, "#fff1dd", 0.6), "#3a2416"
    Cb, Cu = J - a * 0.21 * g, J - a * 0.07 * g
    d.body.append(d.ball("guitar", c, Cb, 1, (0.17 * g, 0.038 * g, 0.17 * g), rot, cls="wood"))
    d.body.append(d.ball("guitar", c, Cu, 1, (0.1 * g, 0.036 * g, 0.14 * g), rot, cls="wood"))
    d.body.append(S.cyl("guitartop", pale, Cb + n * 0.032 * g, 0.156 * g, 0.014 * g, rot=flat, cls="wood", seg=20))
    d.body.append(S.cyl("guitartop", pale, Cu + n * 0.032 * g, 0.09 * g, 0.014 * g, rot=flat, cls="wood", seg=14, scale=(1, 1.4, 1)))
    d.body.append(S.cyl("soundhole", "#241812", Cb + a * 0.045 * g + n * 0.0405 * g, 0.042 * g, 0.004 * g, rot=flat, cls="wood", seg=12))
    d.body.append(S.torus("soundring", "#f2e6c8", Cb + a * 0.045 * g + n * 0.04 * g, 0.048 * g, 0.006 * g, rot=flat, cls="paint", seg=14, ring=4))
    d.body.append(S.box("bridge", dark, Cb - a * 0.085 * g + n * 0.042 * g, (0.075 * g, 0.012 * g, 0.016 * g), rot, cls="wood", bevel=0))
    d.body.append(S.box("guitarneck", dark, J + a * 0.13 * g + n * 0.022 * g, (0.042 * g, 0.026 * g, 0.34 * g), rot, cls="wood", bevel=0.005 * g))
    # The head: a fan, wider to its top, a peg for each string round its edge.
    d.body.append(S.cyl("guitarhead", c, J + a * 0.36 * g + n * 0.014 * g, 0.03 * g, 0.13 * g, 0.09 * g, rot=rot, cls="wood", seg=12, scale=(1, 0.28, 1)))
    for k in range(6):
        x = (k - 2.5) * 0.03
        d.body.append(d.bit("peg", "#ffc83a", J + a * (0.435 - 0.9 * x * x) * g + b * x * g + n * 0.018 * g, 0.012 * g, cls="gold"))
    d.body.append(d.bit("guitarscroll", c, J + a * 0.445 * g + n * 0.03 * g, 0.02 * g, cls="wood"))
    for k in (-1, 0, 1):
        d.body.append(S.tube("strings", "#f6f4f0", [Cb - a * 0.085 * g + b * k * 0.014 * g + n * 0.05 * g, J + a * 0.3 * g + b * k * 0.009 * g + n * 0.04 * g], 0.0042 * g, cls="metal", sides=4, res=1))
    if d.up:
        # Its strap: from the neck's joint over the far shoulder, round the back to the foot of the body.
        path = [J + a * 0.04 * g, V(0.17, -0.2, 1.36), V(0.2, -0.03, 1.565), V(0.1, 0.19, 1.42), V(-0.16, 0.2, 1.12), V(-0.27, 0.02, 0.98), Cb - a * 0.16 * g]
        d.body.append(S.tube("guitarstrap", "#25222b", path, 0.011, cls="leather", sides=5, res=4))


def _telescope(d, c):
    """A telescope on its tripod, set up beside the pilot and trained on the sky."""
    S = d.S
    if d.up:
        g, apex = 0.8, V(0.63, -0.14, 1.5)
    else:
        g = d.f / 1.3
        apex = V(d.bs.x + 0.46 * g, d.B.y - 0.62 * d.bs.y, 1.16 * g)
    feet = []
    for k in range(3):
        ang = 0.5 + k * math.tau / 3
        foot = V(apex.x + math.cos(ang) * 0.27 * g, apex.y + math.sin(ang) * 0.27 * g, 0.0)
        feet.append(foot)
        d.body.append(S.tube("tripod", "#8a5a34", [apex - V(0, 0, 0.03 * g), foot], lambda t: (0.02 - 0.006 * t) * g, cls="wood", sides=5, res=1))
        d.body.append(S.cyl("tripodfoot", c, foot + V(0, 0, 0.012 * g), 0.02 * g, 0.024 * g, cls="gold", seg=8))
    # The legs braced to each other, half way down.
    mids = [apex + (f - apex) * 0.52 for f in feet]
    d.body.append(S.band("tripodbrace", c, mids + mids[:1], 0.007 * g, cls="gold", sides=4))
    d.body.append(d.bit("tripodhead", c, apex, 0.045 * g, cls="gold"))
    d.body.append(S.cyl("telescopemount", c, apex + V(0, 0, 0.035 * g), 0.018 * g, 0.07 * g, cls="gold", seg=8))
    aim = V(0.25, -0.5, 0.83).normalized()
    pivot = apex + V(0, 0, 0.07 * g)
    lo, hi = pivot - aim * 0.34 * g, pivot + aim * 0.56 * g
    d.body.append(S.tube("spyglass", c, [lo, hi], lambda t: (0.03 if t < 0.3 else 0.041 if t < 0.62 else 0.054) * g, cls="gold", sides=10, res=6))
    rot = aim.to_track_quat("Z", "Y").to_euler()
    for t, r in ((0.3, 0.046), (0.62, 0.059), (0.985, 0.062)):
        d.body.append(S.torus("telescopering", shade(c, 1, 0.8), lo + (hi - lo) * t, r * g, 0.009 * g, rot=rot, cls="gold", seg=12, ring=4))
    d.body.append(d.bit("spylens", "#cfeaff", hi - aim * 0.005 * g, 1, (0.05 * g, 0.05 * g, 0.012 * g), rot, cls="glass"))
    d.body.append(S.cyl("eyepiece", "#2a2420", lo - aim * 0.02 * g, 0.022 * g, 0.05 * g, rot=rot, cls="plastic", seg=8))


# ---------------------------------------------------------------------------
# A natural fleece, and what grows at the hooves
# ---------------------------------------------------------------------------
@piece("shag")
def _shag(d, q):
    """A fleece that hangs in long shaggy locks: down the sides, off the
    chest and off the rump (upright: in rings down the body)."""
    S, wool = d.S, d.A["body"]
    c = d.wool
    c2 = S.second(c) if d.style == "hand" else shade(c, 1, 0.9)
    B, bs = d.B, d.bs
    count = [0]

    def lock(root, n, L, r):
        if L < 2.2 * r:
            return
        count[0] += 1
        colour = c2 if count[0] % 2 else c
        tip = root + n * (0.06 * L) + V(0, 0, -L)
        if d.style == "hand":
            o = S.lock("shag", colour, root - n * 0.02 + V(0, 0, 0.3 * r), tip, r, bend=n * 0.2 * L, cls="wool")
        elif d.style == "cartoon":
            o = S.sphere("shag", colour, (root + tip) / 2 + n * 0.25 * r, 1, (r, r, L * 0.56), cls="wool", seg=9, ring=6)
        else:
            o = S.tube("shag", colour, [root - n * 0.015, root + n * 0.02 + V(0, 0, -L * 0.5), tip], lambda t: r * (1 - 0.8 * t ** 1.4) + 0.003, cls="wool", sides=6, res=3)
        d.body.append(o)
    if d.up:
        for row, (z, n_) in enumerate(((1.45, 9), (1.27, 10), (1.09, 10), (0.93, 10))):
            for i in range(n_):
                ph = (i + 0.5 * (row % 2)) / n_ * math.tau
                dv = V(math.sin(ph), -math.cos(ph), 0)
                if abs(dv.x) > 0.8 and z > 1.15:
                    continue                        # the arms hang here
                ok, p, _ = surface_point(wool, V(0, 0.02, z) + dv * 3, -dv, 6)
                if ok:
                    lock(p, dv, 0.2, 0.034)
        return
    g = d.f / 1.3
    r = (0.085 if d.style == "hand" else 0.07) * g
    if d.style == "cartoon":
        # The chibi's coat: fat locks in three rows down each side, each row
        # lying over the next like thatch and the last hanging free below
        # the belly; a row off the chest, and one off the rump.
        c2 = shade(c, 1, 0.9)
        fat = 0.1 * g

        def on(th, t, s, lift=0.0):
            dv = V(s * math.sin(th), 0, math.cos(th))
            o_ = V(0, B.y + bs.y * t, B.z)
            ok, p, _ = surface_point(wool, o_ + dv * 3, -dv, 6)
            return (p + dv * lift) if ok else None

        def drop(pts, k):
            """One lock through pts: thin where it is rooted, fattest low
            down, its end rounded."""
            if any(p is None for p in pts):
                return
            rad = lambda t: fat * (0.42 + 0.58 * math.sin(math.pi / 2 * min(1.0, t / 0.68))) * (1.0 if t < 0.68 else math.sqrt(max(0.03, 1 - ((t - 0.68) / 0.32) ** 2)))
            d.body.append(S.tube("shag", c2 if k % 2 else c, pts, rad, cls="wool", sides=6, res=2))
        k = 0
        for row, (a0, a1) in enumerate(((0.5, 1.02), (0.96, 1.5), (1.4, None))):
            for i in range(6):
                t = -0.6 + 1.45 * (i + 0.5 * (row % 2)) / 6
                if t > 0.9:
                    continue
                for s in (-1, 1):
                    k += 1
                    if a1 is None:
                        mid = on(1.7, t, s, fat * 0.45)
                        drop([on(a0, t, s, -0.02), mid, mid + V(s * 0.02, 0, -0.27) * g if mid is not None else None], k)
                    else:
                        drop([on(a0, t, s, -0.02), on((a0 + a1) / 2, t, s, fat * 0.5), on(a1, t, s, fat * 0.72)], k)
        for x in (-0.5, -0.17, 0.17, 0.5):
            hit, _ = hit_any([wool], V(x * bs.x, -6, B.z - 0.08 * bs.z), (0, 1, 0), 12)
            if hit is not None:
                k += 1
                drop([hit + V(0, 0.02, 0.02), hit + V(0, -fat * 0.5, -0.14 * g), hit + V(0, -fat * 0.3, -0.34 * g)], k)
        for x in (-0.4, 0.0, 0.4):
            hit, _ = hit_any([wool], V(x * bs.x, 6, B.z + 0.02 * bs.z), (0, -1, 0), 12)
            if hit is not None:
                k += 1
                drop([hit + V(0, -0.02, 0.02), hit + V(0, fat * 0.5, -0.15 * g), hit + V(0, fat * 0.3, -0.36 * g)], k)
        return
    for row, (th, Lk) in enumerate(((1.1, 0.44), (1.72, 0.38))):
        for t in (-0.62, -0.32, -0.02, 0.28, 0.58, 0.84):
            for s in (-1, 1):
                dv = V(s * math.sin(th), 0, math.cos(th))
                o_ = V(0, B.y + bs.y * (t + 0.13 * row), B.z)
                ok, p, _ = surface_point(wool, o_ + dv * 3, -dv, 6)
                if ok:
                    lock(p, V(s, 0, 0), min(Lk * g, p.z - 0.18 * g), r)
    for x in (-0.5, -0.17, 0.17, 0.5):
        hit, _ = hit_any([wool], V(x * bs.x, -6, B.z - 0.12 * bs.z), (0, 1, 0), 12)
        if hit is not None:
            lock(hit, V(0, -1, 0), min(0.4 * g, hit.z - 0.18 * g), r)
    for x in (-0.4, 0.0, 0.4):
        hit, _ = hit_any([wool], V(x * bs.x, 6, B.z - 0.02 * bs.z), (0, -1, 0), 12)
        if hit is not None:
            lock(hit, V(0, 1, 0), min(0.42 * g, hit.z - 0.18 * g), r)


def _heather_sprig(d, to, base, tip, g):
    """A sprig of heather: a thin stem, small bells of two pinks up it."""
    ax = tip - base
    L = ax.length
    ax = ax.normalized()
    side = ax.cross(V(0, -1, 0))
    side = side.normalized() if side.length > 1e-4 else V(1, 0, 0)
    fwd = side.cross(ax)
    to.append(d.S.tube("heatherstem", "#6a7a3a", [base, tip], 0.007 * g, cls="plastic", sides=5, res=1))
    for i in range(7):
        p = base + ax * L * (0.3 + 0.11 * i)
        way = (side * (0.8 if i % 2 else -0.8) + fwd * (0.5 if i % 3 else -0.4) + ax * 0.6).normalized()
        to.append(d.blade("heatherbell", "#b8508a" if i % 2 else "#d77ab8", p, p + way * 0.05 * g, 0.034 * g, cls="paint", thick=0.4))


@piece("heather")
def _heather(d, q):
    """A sprig of heather tucked in at the collar, and (where the look has
    them) tufts of it growing at the hooves."""
    g = d.f / 1.3 if not d.up else 0.5
    p, n = d.chest_point(-0.12 if not d.up else -0.1)
    base = p + n * 0.03 * g + V(0.08, 0, -0.03) * g
    _heather_sprig(d, d.body, base, base + (V(0.1, 0, 0.22) + n * 0.05) * g, g)
    _heather_sprig(d, d.body, base, base + (V(0.18, 0, 0.13) + n * 0.04) * g, g * 0.85)
    if "tufts of heather" not in d.look:
        return
    if d.up:
        feet = [(V(an.x, an.y - 0.03, 0.0), 0.085) for kn, an in d.A["shins"]]
    else:
        feet = [(V(leg["pts"][-1].x, leg["pts"][-1].y, 0.0), leg["r"] * 1.6) for leg in d.A.get("legs4", [])]
    for j, (foot, r) in enumerate(feet):
        out = V(1 if foot.x > 0 else -1, 0, 0)
        for k in range(3):
            a = (k - 1) * 0.95
            dv = out * math.cos(a) + V(0, -1, 0) * math.sin(a)
            base = foot + dv * r
            _heather_sprig(d, d.body, base, base + dv * 0.08 * g + V(0, 0, (0.21 + 0.05 * (k % 2)) * g), g)


@piece("crocuses")
def _crocuses(d, q):
    """Crocuses in the grass under the pilot: a cup of petals on a short
    stem, a blade of leaf each side."""
    S = d.S
    if d.up:
        g, spots = 0.5, ((0.27, -0.2), (-0.24, -0.24), (0.04, -0.33), (-0.3, 0.06), (0.33, 0.08), (0.0, 0.27))
    else:
        g = d.f / 1.3
        bx, by, B = d.bs.x, d.bs.y, d.B
        spots = ((0.62 * bx, B.y - 1.05 * by), (-0.5 * bx, B.y - 1.12 * by), (0.08 * bx, B.y - 1.3 * by), (1.05 * bx, B.y - 0.35 * by), (-1.0 * bx, B.y - 0.3 * by),
                 (0.95 * bx, B.y + 0.45 * by), (-0.2 * bx, B.y + 1.05 * by))
    cols = ("#8a5cd8", "#f6f4f0", "#ffd23f")
    for k, (x, y) in enumerate(spots):
        h = (0.1 + 0.03 * (k % 3)) * g
        c0 = V(x, y, 0.0)
        top = c0 + V(0.012 * ((k % 3) - 1) * g, 0, h)
        d.body.append(S.tube("crocusstem", "#5fae3a", [c0, top], 0.009 * g, cls="plastic", sides=5, res=1))
        col = cols[k % 3]
        for i in range(5):
            a = i / 5 * math.tau + k
            dv = V(math.cos(a), math.sin(a), 0)
            d.body.append(d.blade("crocus", col if i % 2 == 0 else shade(col, 1, 0.9), top + dv * 0.008 * g, top + dv * 0.045 * g + V(0, 0, 0.1 * g), 0.058 * g, cls="paint", flat=dv, thick=0.3))
        d.body.append(d.bit("crocusheart", "#ff8a1f", top + V(0, 0, 0.035 * g), 0.014 * g, cls="paint"))
        for sd in (-1, 1):
            dv = V(math.cos(k * 1.7 + sd), math.sin(k * 1.7 + sd), 0)
            d.body.append(d.blade("crocusleaf", "#3f8a4a", c0 + dv * 0.01 * g, c0 + dv * 0.07 * g + V(0, 0, h * 1.15), 0.022 * g, cls="plastic", flat=dv, thick=0.25))


# ---------------------------------------------------------------------------
# Stars and galaxies in the wool
# ---------------------------------------------------------------------------
@piece("browstar")
def _browstar(d, q):
    """A star on the brow: a glint of four rays, the upright one the longer."""
    b = d.A["brow"]
    hit, n = hit_any([o for o in d.head if o is not None and o.type == "MESH"], (0.0, d.H.y - 3, b.z), (0, 1, 0), 6)
    if hit is None:
        hit, n = d.face_at(0.0, b.z)
    n = n if n.y < 0 else -n
    d.head += d.sparkle("browstar", d.col(q["colour"], "#fff6c8"), hit + n * 0.014 * d.u, 0.085 * d.u, n)


@piece("breastplate")
def _breastplate(d, q):
    """A breastplate in the shape of a heart, a gem set in the middle of it."""
    c = d.col(q["colour"], "#ffc83a")
    if d.up:
        (p, n), r = d.chest_point(0.1), 0.085
    else:
        (p, n), r = d.chest_point(0.2), 0.17 * d.f
    cls = "gold" if _near(c, "#ffc83a", 0.1) else "metal"
    d.body.append(d.heart("breastplaterim", shade(c, 1, 0.8), p + n * r * 0.08, r * 1.12, n, cls=cls, thick=0.1))
    d.body.append(d.heart("breastplate", c, p + n * r * 0.15, r, n, cls=cls, thick=0.24))
    m = re.search(r"([a-z]+) gem\b", q["ctx"])
    gem = COLOURS.get(m.group(1)) if m else None
    if gem:
        d.body.append(d.bit("gem", gem, p + n * r * 0.3 + V(0, 0, 0.1 * r), r * 0.2, (1, 0.6, 1.15), cls="crystal"))


CURLS = ("tuft", "curl", "forelock", "hair")     # the curls on top of a head, by the names their builders give them


def _on_curls(d, spots):
    """Points on the curls on top of the head, seen from in front and above:
    each spot is a place on the hat frame (across, front to back)."""
    tops = [o for o in d.head if o is not None and o.type == "MESH" and o.name.split(".")[0] in CURLS]
    way = V(0, 0.6, -0.8)
    out = []
    for a, b in spots if tops else ():
        hit, n = hit_any(tops, d.hp(a, b, 0.0) - way * 4, way, 8)
        if hit is not None:
            out.append((hit, n if n.dot(way) < 0 else -n))
    return out


def _bare_wool(d, want):
    """Points on the fleece where no cloth lies over it, with the way out."""
    cover = [o for o in d.over if o is not None and o.type == "MESH" and tris(o) >= 60]
    pts = d.on_wool(want * 2, -0.2)
    if cover:
        pts = [(pt, n) for pt, n in pts + d.on_wool(want * 4, -0.75) if hit_any(cover, pt + n * 0.003, n, 0.25)[0] is None]
    return pts[:want]


def _strewn(d, c):
    """Stars strewn through the curls: a few on the curls on top, the rest on
    the fleece where it shows."""
    f = d.f if not d.up else 0.55
    for hit, n in _on_curls(d, ((-0.85, -0.1), (0.8, -0.3), (0.25, -0.9), (-0.5, 0.7), (0.62, 0.62))):
        d.head += d.star("woolstar", c, hit + n * 0.014 * d.u, 0.075 * d.u, axis=n)
    for pt, n in _bare_wool(d, 7):
        d.body += d.star("woolstar", c, pt + n * 0.012, 0.07 * f, axis=n)


@piece("tileflowers")
def _tileflowers(d, q):
    """Tile flowers painted on the curls: on the curls on top, and on the
    fleece where it shows."""
    c = d.col(q["colour"], "#2f6bff")
    f = d.f if not d.up else 0.55
    for hit, n in _on_curls(d, ((-0.62, -0.2), (0.0, -0.55), (0.62, -0.25), (-0.3, 0.45), (0.4, 0.4))):
        _tile_flower(d, d.head, hit, n, 0.2 * d.hatf["rx"], c)
    for pt, n in _bare_wool(d, 4):
        _tile_flower(d, d.body, pt, n, 0.075 * f, c)


def _dyed(d, cols):
    """The real fleece dyed lock by lock: each clump of it takes one of the
    colours by its height, the first at the shoulders and the last at the
    hips, so the colours run into one another along the clumps' own edges."""
    S, wool = d.S, d.A["body"]
    freeze(wool)
    me = wool.data
    first = len(me.materials)
    for col in cols:
        me.materials.append(S.material(col, "wool"))
    off = V(d.rnd.random() * 40, d.rnd.random() * 40, 0)
    n = len(cols)

    def band(co):
        # The clump a point lies in (the nearest point of a cellular
        # pattern), and where down the body that clump is.
        cell = noise.voronoi(co * 8.5 + off, distance_metric="DISTANCE", exponent=2.5)[1][0]
        z = (cell.z - off.z) / 8.5
        t = (1.5 - z) / 0.84 + 0.2 * math.sin(cell.x * 12.9898 + cell.y * 78.233)
        return max(0, min(n - 1, int(t * n)))
    for poly in me.polygons:
        poly.material_index = first + band(poly.center)
    me.update()
    # What grows beside the fleece takes its neighbours' colour.
    for o in d.body:
        if o is not None and o is not wool and o.name.split(".")[0] in ("ruff", "elbowtuft", "tail"):
            lo, hi = bounds([o])
            set_mat(o, S.material(cols[band((lo + hi) / 2)], "wool"))


def _curls(d):
    """A fleece whose curls run through a list of colours: from the front of
    the body to the back on four legs, from the shoulders down upright; and
    in clusters down each side of the head."""
    cols = d.C["curls"]
    f = d.f if not d.up else 0.55
    if d.style == "real":
        _dyed(d, cols)
    for pt, nr in d.on_wool((18 if d.style != "hand" else 12) if d.style != "real" else 0, -0.3):
        t = (1.5 - pt.z) / 0.7 if d.up else (pt.y - (d.B.y - d.bs.y)) / (2 * d.bs.y)
        col = cols[max(0, min(len(cols) - 1, int(t * len(cols))))]
        d.body.append(d.fleece("curl", col, pt + nr * 0.01, d.rnd.uniform(0.1, 0.14) * f, (1, 1, 0.8), lean=True))
    if d.style == "hand":
        return
    u = d.u
    for e in d.A["ears"]:
        s = 1 if e.x > 0 else -1
        for k, (dx, dy, dz) in enumerate(((0.03, 0.1, -0.13), (-0.04, 0.02, -0.29), (0.0, 0.2, -0.3))):
            d.head.append(d.fleece("curl", cols[-1 - (k + (s > 0)) % 3], e + V(s * dx, dy, dz) * u, 0.105 * u, lean=True))


# The triangles a pilot may have in each universe (run.py's budgets), and how
# far its fleece may be thinned to stay inside them.
BUDGET = {"cartoon": 16000, "hand": 16000, "real": 24000}
FLOOR = {"cartoon": 4200, "hand": 500, "real": 7600}


def dress(S, A, C, P, style):
    d = Dresser(S, A, C, P, style)
    # Hats first (goggles pushed up need to know what they sit on), clothes
    # before what is worn over them.
    order = {"pants": 1, "top": 1, "skirt": 1, "apron": 2, "cape": 2, "sash": 3, "satchel": 3}
    hats = [q for q in d.parts if q["piece"] in HATS or q["piece"] in ("visor", "headband", "weldmask")]
    rest = [q for q in d.parts if q not in hats]
    rest.sort(key=lambda q: order.get(q["piece"], 5 if q["piece"] not in ("pendant", "bowtie", "bell", "starfish", "spanner", "chain", "compass", "breastplate", "heather") else 6))
    if C.get("wool2"):
        _wool2(d)
    if C.get("curls"):
        _curls(d)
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
    if spare > 0 and tris(fleece) > FLOOR[style] and not d.hard:
        t0 = tris(fleece)
        decimate(fleece, max(FLOOR[style], t0 - spare))
        shaved = t0 - tris(fleece)
    if TRIS:
        print("[tris]", C["id"], style, " ".join(log), "hidden", count() + shaved - n0, "shaved", -shaved, flush=True)
    A["over"] = A.get("over", []) + d.over
    return [q["piece"] for q in d.parts]
