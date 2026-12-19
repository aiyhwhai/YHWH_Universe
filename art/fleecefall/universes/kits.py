# Style kits: the same primitive calls, made three different ways.
#
# A builder asks a kit for a sphere, a tube or a box with a colour and a
# material class ("wool", "skin", "metal", "glass", "glow", "ink" ...). The kit
# decides how that becomes geometry and a material in its universe:
#
#   CartoonSheep  rounded and inflated, saturated colour, flat materials
#   Hand of YHWH  clean shapes drawn to a point, flat cel colour, brush strokes of ink
#   The Real Sheep  fine geometry, natural colour, physically based materials
import math, random
from mathutils import Vector, noise
from common import *


class Kit:
    key = "base"
    prefix = "FF"

    def __init__(self, seed=1):
        self.rnd = random.Random(seed)
        self.n = 0
        # Colours a character keeps exactly as given (a dyed fleece, a black
        # cape), whatever the universe does to the rest of its palette.
        self.keep = set()
        # A character's palette: The Real Sheep mutes its land more than the
        # pilots who stand on it (see RealKit.col).
        self.rich = False
        # Level of detail: below 1, every round shape is made of fewer
        # segments. The roster's pilots wear many pieces; built at full detail
        # they come out at up to twice the triangle budget and the export then
        # thins face, eyes and clothes alike by half. Built leaner, nothing has
        # to be thinned.
        self.detail = 1.0

    # colour of a role in this universe
    def col(self, h, cls="base"):
        return h

    def material(self, h, cls="base"):
        h = self.col(h, cls)
        return mat(f"{self.prefix} {cls} {h}", h, kind=cls)

    def _name(self, n):
        self.n += 1
        return f"{n}.{self.n:03d}"

    def finish(self, o, cls="base", amt=1.0):
        return o

    def _n(self, count, least):
        """A segment count at this kit's level of detail."""
        return count if self.detail >= 1 else max(least, round(count * self.detail))

    def lean(self, seg, ring):
        """Segment counts for a small part (a cheek, a pupil), used only when
        building lean: at full detail the part keeps the kit's own counts."""
        return dict(seg=seg, ring=ring) if self.detail < 1 else {}

    def sphere(self, n, h, loc, r=1.0, scale=(1, 1, 1), rot=(0, 0, 0), cls="base", seg=28, ring=16):
        return self.finish(sphere(self._name(n), self.material(h, cls), loc, r, scale, rot, self._n(seg, 8), self._n(ring, 6)), cls)

    def cyl(self, n, h, loc, r, depth, r2=None, rot=(0, 0, 0), cls="base", seg=24, scale=(1, 1, 1)):
        return self.finish(cyl(self._name(n), self.material(h, cls), loc, r, depth, r2, self._n(seg, 8), rot, scale), cls)

    def box(self, n, h, loc, size, rot=(0, 0, 0), cls="base", bevel=None):
        b = self.bevel(size) if bevel is None else bevel
        return self.finish(box(self._name(n), self.material(h, cls), loc, size, rot, b, 3 if b else 1), cls)

    def torus(self, n, h, loc, R, r, rot=(0, 0, 0), cls="base", arc=math.tau, seg=36, ring=12, scale=(1, 1, 1)):
        return self.finish(torus(self._name(n), self.material(h, cls), loc, R, r, self._n(seg, 10), self._n(ring, 6), rot, arc, scale), cls)

    def tube(self, n, h, pts, radius, cls="base", sides=10, res=8):
        return self.finish(tube(self._name(n), self.material(h, cls), pts, radius, res=self._n(res, 2), sides=self._n(sides, 5)), cls)

    def band(self, n, h, path, radius, cls="base", sides=10):
        """A tube straight through the points of a path that is already
        smooth (one band of a striped horn): no further rounding."""
        return self.finish(tube(self._name(n), self.material(h, cls), path, radius, res=1, sides=self._n(sides, 5)), cls)

    def sheet(self, n, h, fn, nu=16, nv=12, thick=0.012, cls="fabric"):
        return self.finish(sheet(self._name(n), self.material(h, cls), fn, nu, nv, thick), cls, 0.4)

    def bevel(self, size):
        return min(size) * 0.12

    # an ink stroke (only Hand of YHWH draws these; other kits skip them)
    def stroke(self, n, pts, width=0.02, on=None, h="#2a2546", res=None):
        return None


class CartoonKit(Kit):
    key = "cartoonsheep"
    prefix = "CS"

    def col(self, h, cls="base"):
        if cls in ("ink", "glass", "eye", "shine"):
            return h
        hh, s, v = hsv(h)
        # Cartoon colour: richer saturation, never muddy.
        s = min(1.0, s * 1.25 + (0.05 if s > 0.08 else 0))
        v = min(1.0, v * 1.06 + 0.04)
        return from_hsv(hh, s, v)

    def material(self, h, cls="base"):
        h = self.col(h, cls)
        if cls == "glass":
            return mat(f"CS glass {h}", h, rough=0.05, alpha=0.28, kind="glass")
        if cls == "mist":
            return mat(f"CS mist {h}", h, rough=0.9, alpha=0.55, kind="glass")
        if cls in ("glow", "shine"):
            return mat(f"CS {cls} {h}", h, rough=0.3, emit=h, emit_s=2.0 if cls == "glow" else 1.0, kind=cls)
        if cls == "metal":
            return mat(f"CS metal {h}", h, rough=0.3, metal=0.0, kind="metal")
        return mat(f"CS {cls} {h}", h, rough=0.55, kind=cls)

    def bevel(self, size):
        # Everything is inflated: heavy round bevels.
        return min(size) * 0.3

    def finish(self, o, cls="base", amt=1.0):
        return o


class HandKit(Kit):
    key = "hand-of-yhwh"
    prefix = "HY"
    INK = "#0f0d18"
    lift = None

    def col(self, h, cls="base"):
        if cls == "ink":
            return self.INK
        if cls == "shine":
            return "#ffffff"
        if cls in ("glass", "bubble", "mist", "eye", "glow"):
            return h
        # Cel paint: one flat colour to a shape, clean and strong. A pale
        # colour stays pale (white wool is white: the shade drawn on it does
        # the rest), a dark one keeps its hue and never greys.
        hh, s, v = hsv(h)
        if self.lift:
            # Colours given as pigments (the set pieces'): up to paint first.
            s, v = min(1.0, s * self.lift[0]), min(1.0, v * self.lift[1])
        s = min(1.0, s * 1.14 + (0.03 if s > 0.1 else 0))
        v = min(1.0, v * 1.03 + 0.02)
        return from_hsv(hh, s, v)

    def material(self, h, cls="base"):
        h = self.col(h, cls)
        if cls == "ink":
            return mat("HY ink", self.INK, rough=1.0, kind="ink")
        if cls == "glass":
            return mat(f"HY glass {h}", h, rough=0.2, alpha=0.4, kind="glass")
        if cls == "bubble":
            # A bubble round the whole head: clear enough to see the face through.
            return mat(f"HY bubble {h}", h, rough=0.2, alpha=0.16, kind="glass")
        if cls == "mist":
            return mat(f"HY mist {h}", h, rough=1.0, alpha=0.5, kind="glass")
        if cls == "glow":
            return mat(f"HY glow {h}", h, rough=1.0, emit=h, emit_s=1.2, kind="glow")
        return mat(f"HY {cls} {h}", h, rough=0.8, kind=cls)

    def bevel(self, size):
        return min(size) * 0.1

    def stroke(self, n, pts, width=0.02, on=None, h=None, res=None):
        """A brush stroke of ink lying on a surface (on = object to hug): it
        swells in the middle and runs out to a point at each end."""
        nf = None
        if on is not None:
            def nf(p, on=on):
                ok, loc, nrm, _ = on.closest_point_on_mesh(world_matrix(on).inverted() @ p)
                return (world_matrix(on).to_3x3() @ nrm).normalized() if ok else Vector((0, 0, 1))
        wfn = (lambda t, w=width: w * (0.2 + 0.8 * math.sin(math.pi * min(1, max(0, t))) ** 0.6))
        o = ribbon(self._name(n), self.material(self.INK, "ink") if h is None else self.material(h, "paint"), pts, width=wfn, normal_fn=nf, res=res or self._n(6, 3))
        return o

    def second(self, h, k=0.14):
        """A second tone of a colour, for the locks of a fleece or the spikes
        of a head of hair. The game inks a line where two flat colours meet:
        this one is far enough from the first for the pen to part them, and
        near enough to be the same wool. A light colour goes a little darker
        and cooler, a dark one lighter."""
        c = [math.sqrt(x) for x in srgb(h)]
        if sum(c) / 3 > 0.5:
            c = [max(0.0, x - k * w) for x, w in zip(c, (1.15, 1.05, 0.78))]
        else:
            c = [min(1.0, x + k * w) for x, w in zip(c, (1.0, 1.0, 1.1))]
        return to_hex([12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055 for x in (v * v for v in c)])

    def lock(self, n, h, root, tip, r, bend=None, cls="wool", sides=6, res=3):
        """A pointed lock of wool or hair from root to tip: full a little way
        up from the root and drawn out to a point. bend moves its middle."""
        root, tip = Vector(root), Vector(tip)
        mid = (root + tip) / 2 + (Vector(bend) if bend is not None else Vector((0, 0, 0)))
        rad = lambda t, r=r: r * min(1.0, 0.62 + 1.5 * t) * (1 - t) ** 0.85 + 0.0015
        return tube(self._name(n), self.material(h, cls), [root, mid, tip], rad, res=self._n(res, 2), sides=self._n(sides, 5))

    def burst(self, n, h, loc, r, scale=(1, 1, 1), cls="wool", fine=False, turn=0.0):
        """A tuft of wool as it is drawn: a ball that breaks into points all
        round, each swept a little the same way."""
        o = ico(self._name(n), self.material(h, cls), (0, 0, 0), 1.0, 3 if fine else 2)
        me = o.data
        q = Matrix.Rotation(turn, 3, "Z") @ Matrix.Rotation(0.55, 3, "X")
        sx, sy, sz = scale if hasattr(scale, "__len__") else (scale, scale, scale)
        # The twelve corners of the solid are the points; what lies between
        # them (a finer ball has more) falls back toward the ball.
        deg = [0] * len(me.vertices)
        for e in me.edges:
            for i in e.vertices:
                deg[i] += 1
        tips = [v.co.normalized() for v in me.vertices if deg[v.index] == 5]
        for v in me.vertices:
            d = v.co.normalized()
            near = max(d.dot(t) for t in tips)
            k = max(0.0, (near - 0.86) / 0.14) ** 1.3
            # Swept: a point leans round the ball's own axis as it rises.
            lean = Vector((0, 0, 1)).cross(d) * 0.34 * k
            w = q @ (d * (0.74 + 0.62 * k) + lean)
            v.co = Vector((w.x * sx, w.y * sy, w.z * sz)) * r
        me.update()
        o.location = Vector(loc)
        return o


class RealKit(Kit):
    key = "real-sheep"
    prefix = "RS"

    def col(self, h, cls="base"):
        if cls in ("glass", "shine", "glow", "eye") or h.lower() in self.keep:
            return h
        hh, s, v = hsv(h)
        # Natural colour: pull saturation down, a little warmth. A character
        # (rich) keeps more of its look's colours than the land it stands on:
        # a red jacket must still read as red, and dyed curls as dyed.
        if self.rich:
            s = s * (0.88 if cls != "wool" else 0.74)
        else:
            s = s * (0.72 if cls != "wool" else 0.55)
        v = v * 0.93
        return mix(from_hsv(hh, s, v), "#c9b79c", 0.06)

    def material(self, h, cls="base"):
        h = self.col(h, cls)
        presets = {
            "wool": dict(rough=0.95, sheen=1.0),
            "skin": dict(rough=0.55, sss=0.15),
            "nose": dict(rough=0.25, sss=0.1),
            "horn": dict(rough=0.42, coat=0.2),
            "hoof": dict(rough=0.35, coat=0.3),
            "metal": dict(rough=0.28, metal=1.0),
            "gold": dict(rough=0.22, metal=1.0),
            "chrome": dict(rough=0.08, metal=1.0),
            "glass": dict(rough=0.03, alpha=0.22, transmission=0.0),
            "eye": dict(rough=0.05, coat=1.0),
            "plastic": dict(rough=0.35, coat=0.3),
            "fabric": dict(rough=0.9, sheen=0.5),
            "leather": dict(rough=0.55, coat=0.1),
            "wood": dict(rough=0.75),
            "stone": dict(rough=0.85),
            "paint": dict(rough=0.4, coat=0.4),
            "rubber": dict(rough=0.8),
            "ice": dict(rough=0.08, alpha=0.6),
            "mist": dict(rough=1.0, alpha=0.45),
            "crystal": dict(rough=0.06, alpha=0.75, coat=1.0),
        }
        if cls in ("glow", "shine"):
            return mat(f"RS {cls} {h}", h, rough=0.4, emit=h, emit_s=4.0 if cls == "glow" else 1.0, kind=cls)
        p = presets.get(cls, dict(rough=0.6))
        if cls in ("wool", "fabric") and h.lower() in self.keep:
            # A dyed fleece or a true black: the fuzz takes the fibre's own
            # colour, as it does in the game, or it would wash out to pastel.
            p = dict(p, sheen=0.2 * p.get("sheen", 0), sheen_tint=h)
        elif self.rich and cls in ("wool", "fabric") and hsv(h)[1] > 0.22:
            # A character's coloured cloth and dyed curls: a thinner fuzz,
            # tinted with the fibre, so red stays red in the sun.
            p = dict(p, sheen=0.4 * p.get("sheen", 0), sheen_tint=mix(h, "#ffffff", 0.35))
        return mat(f"RS {cls} {h}", h, kind=cls, **p)

    def bevel(self, size):
        return min(size) * 0.04
