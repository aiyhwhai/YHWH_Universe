# Style kits: the same primitive calls, made three different ways.
#
# A builder asks a kit for a sphere, a tube or a box with a colour and a
# material class ("wool", "skin", "metal", "glass", "glow", "ink" ...). The kit
# decides how that becomes geometry and a material in its universe:
#
#   CartoonSheep  rounded and inflated, saturated colour, flat materials
#   Hand of YHWH  wobbly and lopsided, pigment colours, matte, ink strokes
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
    INK = "#2a2546"
    # The pigment box: every colour is pulled toward its nearest pigment, then
    # softened toward the paper, so the whole world shares one palette.
    PIGMENTS = ["#e8d9b5", "#c9a25b", "#b5653a", "#a63d40", "#d98c8c", "#e3b6c7", "#8e6c9e", "#5a6aa8", "#4f8fb5", "#8fb8c4",
                "#6f9a6b", "#a8b97c", "#e2c25e", "#f1e3c2", "#3c3b52", "#7a5a45", "#f4efe1", "#cf7c4a", "#9fc2a0"]

    def col(self, h, cls="base"):
        if cls in ("ink",):
            return self.INK
        if cls in ("shine",):
            return "#fffaf0"
        c = hex3(h)
        best = min(self.PIGMENTS, key=lambda p: sum((a - b) ** 2 for a, b in zip(hex3(p), c)))
        out = mix(h, best, 0.45)
        hh, s, v = hsv(out)
        out = from_hsv(hh, s * 0.82, min(0.97, v * 0.98 + 0.02))
        return mix(out, "#f4ecd8", 0.08)

    def material(self, h, cls="base"):
        h = self.col(h, cls)
        if cls == "ink":
            return mat("HY ink", self.INK, rough=1.0, kind="ink")
        if cls == "glass":
            return mat(f"HY glass {h}", h, rough=0.4, alpha=0.45, kind="glass")
        if cls == "bubble":
            # A bubble round the whole head: a wash thin enough to see the face through.
            return mat(f"HY bubble {h}", h, rough=0.4, alpha=0.16, kind="glass")
        if cls == "mist":
            return mat(f"HY mist {h}", h, rough=1.0, alpha=0.5, kind="glass")
        if cls in ("glow",):
            return mat(f"HY glow {h}", h, rough=1.0, emit=h, emit_s=1.2, kind="glow")
        return mat(f"HY {cls} {h}", h, rough=0.95, kind=cls)

    def bevel(self, size):
        return min(size) * 0.06

    def finish(self, o, cls="base", amt=1.0):
        if cls in ("ink", "shine"):
            return o
        # Hand-cut: subdivide lightly and wobble, so nothing is quite true.
        dims = max(o.dimensions) if o.dimensions.length > 0 else 1.0
        s = self.rnd.random() * 100
        if o.modifiers:
            apply(o)
        freeze(o)
        jitter(o, amount=0.018 * dims * amt, scale=2.2 / max(0.05, dims), seed=s)
        return o

    def stroke(self, n, pts, width=0.02, on=None, h=None, res=None):
        """A ribbon of ink lying on a surface (on = object to hug)."""
        nf = None
        if on is not None:
            def nf(p, on=on):
                ok, loc, nrm, _ = on.closest_point_on_mesh(world_matrix(on).inverted() @ p)
                return (world_matrix(on).to_3x3() @ nrm).normalized() if ok else Vector((0, 0, 1))
        wfn = (lambda t, w=width: w * (0.35 + 0.65 * math.sin(math.pi * min(1, max(0, t))) ** 0.6))
        o = ribbon(self._name(n), self.material(self.INK, "ink") if h is None else self.material(h, "paint"), pts, width=wfn, normal_fn=nf, res=res or self._n(6, 3))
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
