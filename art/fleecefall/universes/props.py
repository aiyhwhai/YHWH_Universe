# Everything but the pilots, in three universes: the twin-rocket pack, the
# rocket, the launch pad, the home stations, the island ground cover, the 34
# set pieces, the six district landmarks and WallSheep's four venues.
#
# Each model keeps the game's contract (size, footprint, which way it faces,
# named moving parts; see docs/fleecefall/universes.md) and is built with the
# universe's own kit, with universe-specific construction where it matters:
# the rocket, pad, pack and stations are designed three times over.
import math, random, os, json, time, traceback
from mathutils import Vector, Matrix, Euler, noise
from common import *
from kits import CartoonKit, HandKit, RealKit

KITS = {"cartoon": CartoonKit, "hand": HandKit, "real": RealKit}
STYLE_DIR = {"cartoon": "cartoonsheep", "hand": "hand-of-yhwh", "real": "real-sheep"}


def V(*a):
    return Vector(a)


def lathe(name, m, prof, seg=32, jit=0.0, seed=0):
    """Revolve a profile [(r, z), ...] around z."""
    bm = bmesh.new()
    rings = []
    for i, (r, z) in enumerate(prof):
        ring = []
        for j in range(seg):
            a = math.tau * j / seg
            rr = r * (1 + (noise.noise(V(math.cos(a) * 2, math.sin(a) * 2, z * 1.5 + seed)) * jit if jit else 0))
            ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for j in range(seg):
            a, b = rings[i], rings[i + 1]
            bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))
    for ring, top in ((rings[0], False), (rings[-1], True)):
        if ring[0].co.xy.length > 1e-4:
            c = bm.verts.new((0, 0, ring[0].co.z))
            for j in range(seg):
                f = (c, ring[j], ring[(j + 1) % seg]) if top else (c, ring[(j + 1) % seg], ring[j])
                try:
                    bm.faces.new(f)
                except ValueError:
                    pass
    o = mesh_obj(name, bm, m)
    auto_smooth(o, 50)
    return o


def plate(name, m, pts2d, depth, loc=(0, 0, 0), rot=(0, 0, 0)):
    """An extruded flat shape from 2D points (x, z) in the XZ plane, depth along y."""
    bm = bmesh.new()
    front = [bm.verts.new((x, -depth / 2, z)) for x, z in pts2d]
    back = [bm.verts.new((x, depth / 2, z)) for x, z in pts2d]
    bm.faces.new(front[::-1])
    bm.faces.new(back)
    n = len(pts2d)
    for i in range(n):
        bm.faces.new((front[i], front[(i + 1) % n], back[(i + 1) % n], back[i]))
    o = mesh_obj(name, bm, m, smooth=False)
    return place(o, loc, rot)


class P:
    """A model under construction: plain parts, plus named nodes the game drives."""

    def __init__(self, S, st, name):
        self.S, self.st, self.name = S, st, name
        self.parts = []
        self.nodes = {}
        self.meta = {}

    def add(self, *objs):
        for o in objs:
            if o:
                self.parts.append(o)
        return objs[0] if objs else None

    def node(self, name, *objs):
        self.nodes.setdefault(name, []).extend(o for o in objs if o)
        return objs[0] if objs else None

    # Pass-throughs to the kit that add the result.
    def ball(self, *a, **k):
        return self.add(self.S.sphere("p", *a, **k))

    def cyl(self, *a, **k):
        return self.add(self.S.cyl("p", *a, **k))

    def box(self, *a, **k):
        return self.add(self.S.box("p", *a, **k))

    def torus(self, *a, **k):
        return self.add(self.S.torus("p", *a, **k))

    def tube(self, *a, **k):
        return self.add(self.S.tube("p", *a, **k))

    def stroke(self, *a, **k):
        return self.add(self.S.stroke("ink", *a, **k))


def finalize(p, budget=12000, origin_nodes=None):
    """Join plain parts into <Name>_Body, keep named nodes, parent all under a
    root empty named <Name>. Returns the root."""
    root = empty(p.name)
    body = join(p.parts, p.name + "_Body")
    out = []
    if body:
        decimate(body, budget)
        body.parent = root
        out.append(body)
    for nm, objs in p.nodes.items():
        o = join(objs, nm)
        if not o:
            continue
        # Nodes pivot where the game expects: around their own centre, unless
        # the builder said otherwise (a flame hangs from its nozzle).
        piv = (origin_nodes or {}).get(nm)
        if piv is None:
            lo, hi = bounds([o])
            piv = (lo + hi) / 2
        piv = Vector(piv)
        o.data.transform(Matrix.Translation(-piv))
        o.location = piv
        o.parent = root
        out.append(o)
    return root, out


# ---------------------------------------------------------------------------
# The twin-rocket pack (ff.pack), in pilot units. Origin: the middle of the
# face that rests on the wool; the pack extends behind (+Y in Blender).
# ---------------------------------------------------------------------------
def build_pack(S, st):
    p = P(S, st, "Pack")
    if st == "cartoon":
        p.box("#6a55ff", (0, 0.09, 0.0), (0.56, 0.16, 0.5), cls="plastic")
        for s in (-1, 1):
            p.add(lathe("tank", S.material("#f2f4ff", "metal"), [(0.0, -0.36), (0.13, -0.33), (0.15, -0.2), (0.15, 0.2), (0.13, 0.3), (0.0, 0.36)], 24))
            p.parts[-1].location = (s * 0.27, 0.2, 0.02)
            p.cyl("#ff4f6a", (s * 0.27, 0.2, 0.46), 0.15, 0.22, 0.01, cls="plastic")
            p.cyl("#3a2f7a", (s * 0.27, 0.2, -0.4), 0.11, 0.1, 0.14, cls="metal")
            for z in (-0.12, 0.1):
                p.torus("#ffd23f", (s * 0.27, 0.2, z), 0.152, 0.02, cls="plastic")
        p.ball("#ffd23f", (0, -0.02, 0.06), 0.07, (1, 0.5, 1), cls="plastic")
        nozzles = [[-0.27, -0.45, -0.2], [0.27, -0.45, -0.2]]
    elif st == "hand":
        p.box("#a07a52", (0, 0.08, 0), (0.5, 0.14, 0.46), cls="wood")
        for s in (-1, 1):
            o = p.cyl("#c9c3b4", (s * 0.25, 0.2, 0.0), 0.13, 0.6, 0.12, cls="metal", seg=14)
            p.cyl("#b5653a", (s * 0.25, 0.2, 0.36), 0.13, 0.16, 0.02, cls="paint", seg=12)
            p.cyl("#3c3b52", (s * 0.25, 0.2, -0.36), 0.09, 0.1, 0.12, cls="metal", seg=12)
            for z in (-0.16, 0.06, 0.2):
                p.stroke([V(s * 0.25 + math.cos(a) * 0.135, 0.2 + math.sin(a) * 0.135, z) for a in [i * 0.35 - 2.6 for i in range(10)]], 0.012)
        for s in (-1, 1):
            p.stroke([V(s * 0.12, -0.01, 0.24), V(s * 0.13, -0.02, 0.0), V(s * 0.12, -0.01, -0.22)], 0.02)
        nozzles = [[-0.25, -0.44, -0.2], [0.25, -0.44, -0.2]]
    else:
        p.box("#2e3238", (0, 0.07, 0.0), (0.54, 0.12, 0.5), cls="plastic")
        for s in (-1, 1):
            p.add(lathe("tank", S.material("#c9ccd2", "metal"), [(0.0, -0.3), (0.1, -0.29), (0.13, -0.24), (0.13, 0.22), (0.11, 0.28), (0.06, 0.31), (0.0, 0.315)], 32))
            p.parts[-1].location = (s * 0.26, 0.2, 0.02)
            p.add(lathe("bell", S.material("#3a3632", "metal"), [(0.05, -0.28), (0.06, -0.33), (0.1, -0.42), (0.11, -0.43)], 24))
            p.parts[-1].location = (s * 0.26, 0.2, 0.0)
            for z in (-0.18, 0.18):
                p.torus("#7d8188", (s * 0.26, 0.2, z), 0.132, 0.008, cls="metal")
            p.cyl("#c0392b", (s * 0.26, 0.2, 0.3), 0.02, 0.06, cls="paint", seg=12)
        for s in (-1, 1):
            p.box("#1d1f22", (s * 0.15, -0.02, 0.0), (0.05, 0.03, 0.62), cls="fabric")
        p.cyl("#e9ecef", (0, -0.03, 0.12), 0.05, 0.02, rot=(math.pi / 2, 0, 0), cls="glass", seg=20)
        nozzles = [[-0.26, -0.43, -0.2], [0.26, -0.43, -0.2]]
    p.meta["nozzles"] = nozzles
    return p


# ---------------------------------------------------------------------------
# The rocket (ff.rocket): 5.4 tall, fins out to about 1.05. Hull material is
# "FFH GLB paint" (white; the game tints it). Flame node: Rocket_Flame.
# ---------------------------------------------------------------------------
def paint_mat(S, st):
    rough = {"cartoon": 0.45, "hand": 0.95, "real": 0.32}[st]
    m = mat("FFH GLB paint", "#ffffff", rough=rough, metal=0.0 if st != "real" else 0.2, kind="paint")
    return m


def build_rocket(S, st):
    p = P(S, st, "Rocket")
    paint = paint_mat(S, st)
    if st == "cartoon":
        hull = lathe("hull", paint, [(0.0, 0.55), (0.72, 0.6), (0.98, 1.0), (1.05, 1.8), (1.02, 3.0), (0.9, 3.6), (0.0, 3.62)], 40)
        p.add(hull)
        p.add(lathe("nose", S.material("#ff3d5e", "plastic"), [(0.92, 3.55), (0.9, 3.9), (0.72, 4.5), (0.42, 4.95), (0.12, 5.2), (0.0, 5.24)], 40))
        p.ball("#ffd23f", (0, 0, 5.3), 0.16, cls="glow")
        for z, c in ((1.15, "#6a55ff"), (3.4, "#6a55ff")):
            p.torus(c, (0, 0, z), 1.0 if z < 2 else 0.95, 0.1, cls="plastic", seg=48)
            for i in range(12):
                a = i / 12 * math.tau
                p.ball("#ffd23f", (math.cos(a) * (1.08 if z < 2 else 1.03), math.sin(a) * (1.08 if z < 2 else 1.03), z), 0.045, cls="plastic", seg=10, ring=6)
        p.cyl("#bdeaff", (0, -0.98, 2.55), 0.42, 0.14, rot=(math.pi / 2, 0, 0), cls="glass", seg=32)
        p.torus("#f4f6ff", (0, -1.0, 2.55), 0.44, 0.08, rot=(math.pi / 2, 0, 0), cls="metal")
        p.ball("#ffffff", (0.1, -1.06, 2.65), 0.07, (1, 0.4, 1), cls="shine")
        for i in range(3):
            a = i / 3 * math.tau + math.pi / 2
            fin = plate("fin", S.material("#ff3d5e", "plastic"), [(0.0, 0.0), (0.75, -0.35), (0.85, 0.2), (0.25, 1.4), (0.0, 1.6)], 0.2)
            mod(fin, "BEVEL", width=0.07, segments=3, limit_method="NONE")
            apply(fin)
            auto_smooth(fin, 40)
            fin.location = (math.cos(a) * 0.9, math.sin(a) * 0.9, 0.45)
            fin.rotation_euler = (0, 0, a)
            p.add(fin)
        p.add(lathe("bell", S.material("#5b5890", "metal"), [(0.42, 0.6), (0.48, 0.45), (0.62, 0.12), (0.66, 0.05)], 32))
        fl = [lathe("flame", S.material("#ff9a1a", "glow"), [(0.55, 0.05), (0.62, -0.25), (0.48, -0.8), (0.22, -1.4), (0.0, -1.75)], 16),
              lathe("flamecore", S.material("#fff1a0", "glow"), [(0.32, 0.04), (0.34, -0.2), (0.2, -0.6), (0.0, -0.95)], 12)]
    elif st == "hand":
        hull = lathe("hull", paint, [(0.0, 0.55), (0.7, 0.6), (0.92, 1.0), (0.96, 2.0), (0.9, 3.1), (0.82, 3.6), (0.0, 3.62)], 28)
        p.add(hull)
        nose = lathe("nose", S.material("#a63d40", "paint"), [(0.84, 3.55), (0.8, 3.9), (0.55, 4.55), (0.2, 5.1), (0.0, 5.3)], 28)
        p.add(nose)
        p.ball("#e2c25e", (0.06, 0.12, 5.34), 0.12, cls="glow")
        # Patches riveted on, and the rivets drawn in ink.
        for i, (a, z, w, h) in enumerate(((0.6, 1.6, 0.5, 0.45), (2.4, 2.4, 0.4, 0.5), (4.2, 1.3, 0.55, 0.35), (5.5, 2.9, 0.35, 0.3))):
            c = V(math.cos(a) * 0.95, math.sin(a) * 0.95, z)
            pl = p.box("#d9cba8", c, (w, 0.03, h), rot=(0, 0, a + math.pi / 2), cls="metal")
            for k in range(6):
                t = k / 5
                q = c + V(-math.sin(a), math.cos(a), 0) * (t - 0.5) * w * 0.9 + V(0, 0, h * 0.42) + V(math.cos(a), math.sin(a), 0) * 0.025
                p.add(sphere("rivet", S.material(S.INK, "ink"), q, 0.016, seg=6, ring=4))
        p.cyl("#8fb8c4", (0, -0.93, 2.5), 0.36, 0.1, rot=(math.pi / 2, 0, 0), cls="glass", seg=16)
        p.torus("#7a5a45", (0, -0.95, 2.5), 0.38, 0.06, rot=(math.pi / 2, 0, 0), cls="wood", seg=18)
        p.stroke([V(math.cos(a) * 0.99, math.sin(a) * 0.99, 1.15 + 0.03 * math.sin(a * 3)) for a in [i * 0.25 for i in range(26)]], 0.03)
        for i in range(3):
            a = i / 3 * math.tau + math.pi / 2 + 0.08
            fin = plate("fin", S.material("#a63d40", "paint"), [(0.0, 0.0), (0.7, -0.4), (0.78, 0.25), (0.22, 1.35), (0.0, 1.5)], 0.08)
            fin.location = (math.cos(a) * 0.86, math.sin(a) * 0.86, 0.45)
            fin.rotation_euler = (0, 0.04, a)
            p.add(fin)
        p.add(lathe("bell", S.material("#3c3b52", "metal"), [(0.38, 0.6), (0.44, 0.45), (0.56, 0.12), (0.6, 0.05)], 20))
        # A paper-cut flame: three crossed flame cards.
        fl = []
        for i in range(3):
            pts = [(-0.5, 0.0), (-0.42, -0.5), (-0.25, -0.75), (-0.32, -1.1), (-0.08, -0.9), (0.0, -1.7), (0.1, -0.95), (0.3, -1.2), (0.22, -0.7), (0.45, -0.45), (0.5, 0.0)]
            card = plate("flame", S.material("#cf7c4a", "glow"), pts, 0.02, loc=(0, 0, 0.05), rot=(0, 0, i * math.pi / 3))
            fl.append(card)
            inner = plate("flamein", S.material("#e2c25e", "glow"), [(x * 0.55, z * 0.6) for x, z in pts], 0.03, loc=(0, 0, 0.03), rot=(0, 0, i * math.pi / 3))
            fl.append(inner)
    else:
        hull = lathe("hull", paint, [(0.0, 0.55), (0.62, 0.56), (0.9, 0.72), (0.92, 1.0), (0.92, 3.45), (0.0, 3.46)], 64)
        p.add(hull)
        # Ogive nose and the heat-tile band, panel lines, rivets, scorch.
        prof = [(0.92 * math.cos(t * math.pi / 2) ** 0.8, 3.45 + 1.75 * math.sin(t * math.pi / 2)) for t in [i / 12 for i in range(13)]]
        p.add(lathe("nose", S.material("#b8bcc4", "metal"), prof, 64))
        p.ball("#ff2a2a", (0, 0, 5.24), 0.05, cls="glow", seg=12, ring=8)
        for z in (1.05, 1.85, 2.65, 3.42):
            p.torus("#5a5e66", (0, 0, z), 0.925, 0.008, cls="metal", seg=64, ring=6)
        for i in range(24):
            a = i / 24 * math.tau
            p.box("#55595f", (math.cos(a) * 0.924, math.sin(a) * 0.924, 2.2), (0.004, 0.006, 2.4), rot=(0, 0, a), cls="metal")
        for row in range(4):
            for i in range(36):
                a = (i + 0.5 * (row % 2)) / 36 * math.tau
                p.box("#22201e", (math.cos(a) * 0.93, math.sin(a) * 0.93, 0.62 + row * 0.12), (0.15, 0.02, 0.11), rot=(0, 0, a + math.pi / 2), cls="stone")
        p.cyl("#9fc6d8", (0, -0.9, 2.45), 0.3, 0.06, rot=(math.pi / 2, 0, 0), cls="glass", seg=40)
        p.torus("#d9dde3", (0, -0.925, 2.45), 0.32, 0.035, rot=(math.pi / 2, 0, 0), cls="chrome", seg=40)
        for i in range(12):
            a = i / 12 * math.tau
            p.ball("#a7abb2", (math.cos(a) * 0.37, -0.93, 2.45 + math.sin(a) * 0.37), 0.012, cls="metal", seg=8, ring=6)
        p.box("#7a2018", (0.35, -0.9, 1.6), (0.16, 0.02, 0.5), rot=(0, 0, 0.36), cls="paint")
        for i in range(3):
            a = i / 3 * math.tau + math.pi / 2
            fin = plate("fin", S.material("#c7cbd1", "metal"), [(0.0, 0.0), (0.68, -0.3), (0.72, 0.05), (0.2, 1.3), (0.0, 1.45)], 0.06)
            mod(fin, "BEVEL", width=0.012, segments=2, limit_method="NONE")
            apply(fin)
            fin.location = (math.cos(a) * 0.88, math.sin(a) * 0.88, 0.5)
            fin.rotation_euler = (0, 0, a)
            p.add(fin)
            p.cyl("#2b2d31", (math.cos(a) * 1.5, math.sin(a) * 1.5, 0.12), 0.08, 0.22, cls="metal", seg=16)
        p.add(lathe("bell", S.material("#3a3532", "metal"), [(0.32, 0.6), (0.36, 0.5), (0.5, 0.2), (0.58, 0.02), (0.56, 0.0)], 48))
        p.add(lathe("bellin", S.material("#8a4a20", "metal"), [(0.3, 0.55), (0.52, 0.04)], 48))
        fl = [lathe("flame", S.material("#ffb46a", "glow"), [(0.5, 0.02), (0.55, -0.4), (0.42, -1.2), (0.2, -2.2), (0.0, -2.8)], 32),
              lathe("flamecore", S.material("#fff6e0", "glow"), [(0.3, 0.02), (0.28, -0.3), (0.14, -0.9), (0.0, -1.3)], 24)]
    p.node("Rocket_Flame", *fl)
    return p, {"Rocket_Flame": (0, 0, 0.05)}


# ---------------------------------------------------------------------------
# The launch pad (ff.station.pad): radius 2.6, deck top 0.28, twelve lights
# named Pad_Light_0..11 on a ring of radius 2.4, gantry clear of the fins.
# ---------------------------------------------------------------------------
def build_pad(S, st):
    p = P(S, st, "Pad")
    lights = []
    gx, gy = 2.2, 1.2  # gantry foot, behind the rocket (game: x 2.2, z -1.2)
    if st == "cartoon":
        p.cyl("#5a46d8", (0, 0, 0.13), 2.6, 0.26, cls="plastic", seg=64)
        p.torus("#ffd23f", (0, 0, 0.26), 2.25, 0.07, cls="plastic", seg=64)
        p.cyl("#3a2f8a", (0, 0, 0.27), 1.95, 0.03, cls="plastic", seg=64)
        for i in range(8):
            a = i / 8 * math.tau
            p.box("#ffd23f", (math.cos(a) * 1.4, math.sin(a) * 1.4, 0.285), (0.5, 0.18, 0.02), rot=(0, 0, a), cls="plastic", bevel=0.02)
        for i in range(12):
            a = i / 12 * math.tau
            lights.append(S.sphere("l", "#7ef9ff", (math.cos(a) * 2.4, math.sin(a) * 2.4, 0.3), 0.12, cls="glow", seg=14, ring=8))
        for k in range(8):
            p.box("#ff4f6a" if k % 2 else "#ffffff", (gx, gy, 0.3 + k * 0.52 + 0.26), (0.32, 0.32, 0.52), cls="plastic")
        p.box("#ffd23f", (gx - 0.55, gy, 3.6), (1.1, 0.2, 0.2), cls="plastic")
        p.ball("#ff4f6a", (gx, gy, 4.55), 0.2, cls="glow")
    elif st == "hand":
        # A round deck of planks on stilts, lanterns round the rim.
        for i in range(11):
            x = -2.3 + i * 0.46
            w = 2 * math.sqrt(max(0.05, 2.55 ** 2 - x ** 2))
            p.box("#a07a52", (x, 0, 0.24), (0.42, w, 0.08), rot=(0, 0, 0.01 * (i % 3 - 1)), cls="wood")
            p.stroke([V(x - 0.2, -w / 2 * 0.95, 0.285), V(x - 0.2, w / 2 * 0.95, 0.285)], 0.015)
        for i in range(8):
            a = i / 8 * math.tau
            p.cyl("#7a5a45", (math.cos(a) * 2.1, math.sin(a) * 2.1, 0.1), 0.09, 0.22, cls="wood", seg=8)
        p.torus("#7a5a45", (0, 0, 0.21), 2.55, 0.05, cls="wood", seg=40)
        for i in range(12):
            a = i / 12 * math.tau
            c = V(math.cos(a) * 2.4, math.sin(a) * 2.4, 0.36)
            lights.append(S.sphere("l", "#e2c25e", c, 1, (0.1, 0.1, 0.13), cls="glow", seg=10, ring=8))
        for s in (-0.25, 0.25):
            p.box("#7a5a45", (gx + s, gy, 2.3), (0.1, 0.1, 4.4), rot=(0.02 * s, 0.03, 0), cls="wood")
        for k in range(9):
            p.box("#a07a52", (gx, gy, 0.5 + k * 0.45), (0.6, 0.06, 0.06), rot=(0, 0.05 * ((k % 3) - 1), 0), cls="wood")
        p.box("#a07a52", (gx - 0.6, gy, 3.7), (1.2, 0.08, 0.1), rot=(0, 0.06, 0), cls="wood")
        p.tube("#c9a25b", [V(gx - 1.15, gy, 3.7), V(gx - 1.18, gy, 3.3), V(gx - 1.1, gy, 3.0)], 0.015, cls="fabric", sides=5)
        p.ball("#a63d40", (gx, gy, 4.6), 0.16, cls="glow")
    else:
        p.cyl("#8d8a84", (0, 0, 0.13), 2.6, 0.26, cls="stone", seg=72)
        p.cyl("#6f6c67", (0, 0, 0.265), 2.0, 0.03, cls="stone", seg=72)
        for i in range(40):
            a = i / 40 * math.tau
            p.box("#e8b21c" if i % 2 else "#1d1d1f", (math.cos(a) * 2.25, math.sin(a) * 2.25, 0.27), (0.36, 0.2, 0.02), rot=(0, 0, a + math.pi / 2), cls="paint")
        for i in range(-6, 7):
            p.box("#3b3a38", (i * 0.12, 0, 0.275), (0.03, 1.6, 0.03), cls="metal")
        p.cyl("#2a2826", (0, 0, 0.27), 0.85, 0.012, cls="stone", seg=48)
        for i in range(12):
            a = i / 12 * math.tau
            p.cyl("#3d3f44", (math.cos(a) * 2.4, math.sin(a) * 2.4, 0.275), 0.09, 0.03, cls="metal", seg=16)
            lights.append(S.cyl("l", "#bff8ff", (math.cos(a) * 2.4, math.sin(a) * 2.4, 0.295), 0.065, 0.02, cls="glow", seg=14))
        # A lattice gantry: four legs, rings and cross braces.
        for sx in (-0.22, 0.22):
            for sy in (-0.22, 0.22):
                p.box("#b0352b", (gx + sx, gy + sy, 2.4), (0.06, 0.06, 4.6), cls="paint")
        for k in range(10):
            z = 0.4 + k * 0.45
            for (ax, ay, bx, by) in ((-0.22, -0.22, 0.22, -0.22), (0.22, -0.22, 0.22, 0.22), (0.22, 0.22, -0.22, 0.22), (-0.22, 0.22, -0.22, -0.22)):
                a, b = V(gx + ax, gy + ay, z), V(gx + bx, gy + by, z + 0.45)
                p.tube("#b0352b", [a, b], 0.015, cls="paint", sides=6, res=1)
        p.box("#b0352b", (gx - 0.6, gy, 3.7), (1.2, 0.12, 0.12), cls="paint")
        p.box("#2a2c30", (gx - 0.25, gy - 0.35, 4.55), (0.35, 0.2, 0.25), rot=(0.4, 0, 0.5), cls="metal")
        p.cyl("#fff6dc", (gx - 0.25, gy - 0.46, 4.5), 0.1, 0.02, rot=(1.2, 0, 0.5), cls="glow", seg=16)
        p.ball("#ff2a2a", (gx, gy, 4.75), 0.07, cls="glow", seg=12, ring=8)
    for i, l in enumerate(lights):
        p.node("Pad_Light_%d" % i, l)
    return p, {}


# ---------------------------------------------------------------------------
# Home stations. Front (the door, the boards, the mirror) faces -Y in Blender,
# which is the island centre once the game turns the station.
# ---------------------------------------------------------------------------
def build_garage(S, st):
    p = P(S, st, "Garage")
    door = []
    if st == "cartoon":
        p.box("#f3eaff", (0, 0.1, 1.25), (4.0, 3.2, 2.5), cls="plastic")
        vault = cyl("vault", S.material("#ff5a5a", "plastic"), (0, 0.1, 2.5), 2.15, 3.5, rot=(math.pi / 2, 0, 0), seg=40, scale=(1, 0.62, 1))
        p.add(vault)
        for y in (-1.5, -0.5, 0.5, 1.5):
            p.add(torus("rib", S.material("#ffd23f", "plastic"), (0, y + 0.1, 2.5), 2.17, 0.06, rot=(math.pi / 2, 0, 0), arc=math.pi, scale=(1, 0.62, 1)))
        door.append(S.box("d", "#6a55ff", (0, -1.52, 1.05), (2.8, 0.12, 2.1), cls="plastic"))
        for i in range(5):
            door.append(S.box("d", "#5141d8", (0, -1.6, 0.3 + i * 0.4), (2.8, 0.06, 0.06), cls="plastic", bevel=0.02))
        p.box("#ffd23f", (0, -1.56, 2.4), (1.7, 0.12, 0.36), cls="plastic")
        for s in (-1, 1):
            p.cyl("#bdeaff", (s * 1.7, -0.6, 1.6), 0.3, 0.1, rot=(0, math.pi / 2, 0), cls="glass")
            p.torus("#ffffff", (s * 1.72, -0.6, 1.6), 0.32, 0.06, rot=(0, math.pi / 2, 0), cls="plastic")
        for i in range(3):
            p.torus("#3a2f6a", (1.6 + 0.05 * i, -1.6, 0.14 + i * 0.24), 0.22, 0.1, cls="rubber")
    elif st == "hand":
        p.box("#e8d9b5", (0, 0.1, 1.2), (3.9, 3.1, 2.4), rot=(0, 0.01, 0.01), cls="wood")
        roof = cyl("vault", S.material("#a63d40", "paint"), (0, 0.1, 2.4), 2.1, 3.5, rot=(math.pi / 2, 0, 0.02), seg=16, scale=(1, 0.66, 1))
        p.add(roof)
        for i in range(9):
            a = math.pi * i / 8
            p.stroke([V(math.cos(a) * 2.12, -1.6, 2.4 + math.sin(a) * 1.4), V(math.cos(a) * 2.12, 1.8, 2.4 + math.sin(a) * 1.4)], 0.02)
        for i in range(7):
            door.append(S.box("d", "#7a5a45", (-1.2 + i * 0.4, -1.5, 1.05), (0.36, 0.08, 2.1), rot=(0, 0.02 * (i % 2), 0), cls="wood"))
        p.box("#c9a25b", (0, -1.55, 2.38), (1.6, 0.06, 0.32), rot=(0, 0.05, 0), cls="paint")
        p.stroke([V(-0.6, -1.6, 2.38), V(-0.1, -1.61, 2.4), V(0.55, -1.6, 2.37)], 0.03)
        for s in (-1, 1):
            p.cyl("#8fb8c4", (s * 1.96, -0.5, 1.5), 0.28, 0.06, rot=(0, math.pi / 2, 0), cls="glass", seg=12)
        p.box("#5a6aa8", (1.4, -1.9, 0.3), (0.4, 0.3, 0.6), rot=(0, 0, 0.2), cls="paint")
    else:
        p.box("#4c4f55", (0, 0.1, 0.1), (4.2, 3.4, 0.2), cls="stone")
        p.box("#8a8d92", (0, 0.1, 1.25), (4.0, 3.2, 2.1), cls="metal")
        # A corrugated steel barrel roof.
        for i in range(48):
            a = math.pi * i / 47
            p.box("#a3a7ad" if i % 2 else "#8e9297", (math.cos(a) * 2.06, 0.1, 2.3 + math.sin(a) * 1.25), (0.13, 3.5, 0.03), rot=(0, -a + math.pi / 2, 0), cls="metal")
        door.append(S.box("d", "#5a6470", (0, -1.52, 1.05), (2.8, 0.06, 2.1), cls="metal"))
        for i in range(20):
            door.append(S.box("d", "#4a535e", (0, -1.56, 0.08 + i * 0.105), (2.8, 0.02, 0.02), cls="metal"))
        for i in range(10):
            p.box("#e8b21c" if i % 2 else "#1d1d1f", (-1.35 + i * 0.3, -1.6, 0.05), (0.3, 0.06, 0.06), cls="paint")
        p.box("#2a2c30", (0, -1.56, 2.4), (1.6, 0.05, 0.3), cls="metal")
        for s in (-1, 1):
            p.box("#9fc6d8", (s * 2.01, -0.4, 1.6), (0.02, 0.8, 0.5), cls="glass")
            p.box("#2a2c30", (s * 2.02, -0.4, 1.6), (0.03, 0.86, 0.56), cls="metal")
            p.cyl("#2a2c30", (s * 1.6, -1.62, 2.7), 0.12, 0.08, rot=(1.2, 0, 0), cls="metal", seg=16)
        for i in range(3):
            p.torus("#1a1a1a", (1.65 + 0.03 * i, -1.7, 0.16 + i * 0.25), 0.25, 0.11, cls="rubber", seg=32, ring=12)
    p.node("Garage_Door", *door)
    return p, {}


def build_shelf(S, st):
    p = P(S, st, "Shelf")
    wood = {"cartoon": "#e39a5a", "hand": "#a07a52", "real": "#7a4a2a"}[st]
    dark = {"cartoon": "#a8603a", "hand": "#7a5a45", "real": "#4d2e1a"}[st]
    for s in (-1, 1):
        p.box(dark, (s * 2.1, 0, 1.7), (0.2, 0.72, 3.4), cls="wood")
    p.box(dark, (0, 0.32, 1.7), (4.2, 0.08, 3.4), cls="wood")
    for i in range(6):
        top = 0.15 + i * 0.66
        p.box(wood, (0, 0, top - 0.05), (4.1, 0.72, 0.1), cls="wood", bevel=0.02 if st != "cartoon" else 0.04)
        if st == "cartoon":
            p.box("#ffd23f", (0, -0.36, top - 0.05), (4.1, 0.04, 0.06), cls="plastic", bevel=0.015)
        elif st == "hand":
            p.stroke([V(-2.0, -0.37, top - 0.08), V(0, -0.375, top - 0.07), V(2.0, -0.37, top - 0.09)], 0.018)
        else:
            p.box("#c9a24a", (0, -0.362, top - 0.05), (4.1, 0.01, 0.03), cls="gold")
    crest = {"cartoon": "#ffd23f", "hand": "#e2c25e", "real": "#c9a24a"}[st]
    p.box(crest, (0, 0.05, 3.72), (1.8, 0.15, 0.42), cls="plastic" if st != "real" else "gold")
    star = [(math.cos(math.pi / 2 + i * math.tau / 10) * (0.18 if i % 2 == 0 else 0.08), math.sin(math.pi / 2 + i * math.tau / 10) * (0.18 if i % 2 == 0 else 0.08)) for i in range(10)]
    p.add(plate("star", S.material("#ffffff" if st != "hand" else "#f4efe1", "shine" if st == "cartoon" else "plastic"), [(x, z + 3.72) for x, z in star], 0.04, loc=(0, -0.06, 0)))
    return p, {}


def build_wardrobe(S, st):
    p = P(S, st, "Wardrobe")
    body = {"cartoon": "#c79bff", "hand": "#8e6c9e", "real": "#e9e4da"}[st]
    p.box(body, (0, 0, 1.55), (1.8, 0.9, 2.9), cls="wood" if st != "cartoon" else "plastic")
    if st == "cartoon":
        p.cyl("#9b6fe0", (0, 0, 3.15), 1.0, 0.4, 0.8, cls="plastic", seg=4, rot=(0, 0, math.pi / 4), scale=(1.1, 0.55, 1))
        p.ball("#ffd23f", (0, 0, 3.5), 0.14, cls="plastic")
    elif st == "hand":
        p.box("#7a5a45", (0, 0, 3.1), (2.0, 1.0, 0.2), rot=(0, 0.03, 0), cls="wood")
        p.stroke([V(-0.45, -0.46, 0.4), V(-0.46, -0.47, 2.8)], 0.02)
        p.stroke([V(0.45, -0.46, 0.4), V(0.44, -0.47, 2.8)], 0.02)
    else:
        p.box("#d8d1c3", (0, 0, 3.08), (1.95, 1.0, 0.16), cls="wood")
        p.box("#d8d1c3", (0, 0, 0.1), (1.95, 1.0, 0.2), cls="wood")
        for x in (-0.82, 0.82):
            for y in (-0.38, 0.38):
                p.cyl("#b08d57", (x, y, 0.02), 0.06, 0.05, cls="gold", seg=12)
    mirror = p.ball("#d6f1ff", (0, -0.46, 1.75), 1, (0.5, 0.03, 0.85), cls="glass" if st == "hand" else "chrome")
    p.torus({"cartoon": "#ffd23f", "hand": "#c9a25b", "real": "#b08d57"}[st], (0, -0.47, 1.75), 1, 0.08, rot=(math.pi / 2, 0, 0), scale=(0.54, 0.89, 0.54), cls="gold")
    for s in (-1, 1):
        p.ball({"cartoon": "#ffd23f", "hand": "#3c3b52", "real": "#b08d57"}[st], (s * 0.75, -0.47, 1.5), 0.06, cls="gold")
    p.box({"cartoon": "#9b6fe0", "hand": "#7a5a45", "real": "#cfc7b6"}[st], (0, -0.4, 0.45), (1.6, 0.12, 0.5), cls="wood")
    # A pilot's helmet on top and a striped scarf down one side.
    p.ball({"cartoon": "#ffffff", "hand": "#f1e3c2", "real": "#e9ecef"}[st], (0.45, 0, 3.45), 0.28, (1, 1, 0.85), cls="plastic")
    p.ball({"cartoon": "#5fd0ff", "hand": "#4f8fb5", "real": "#2a3a48"}[st], (0.45, -0.18, 3.45), 1, (0.2, 0.12, 0.13), cls="glass" if st == "real" else "plastic")
    for i in range(5):
        p.box(["#ff5fa2", "#ffe04d"][i % 2] if st != "real" else ["#7a2018", "#d9c7a0"][i % 2], (-0.92, -0.2, 2.4 - i * 0.22), (0.06, 0.24, 0.22), cls="fabric")
    return p, {}


def build_bench(S, st):
    p = P(S, st, "Bench")
    top = {"cartoon": "#e39a5a", "hand": "#a07a52", "real": "#b08560"}[st]
    leg = {"cartoon": "#a8603a", "hand": "#7a5a45", "real": "#5a3d28"}[st]
    p.box(top, (0, 0, 0.9), (2.2, 1.1, 0.16), cls="wood")
    for x, y in ((-0.95, -0.4), (0.95, -0.4), (-0.95, 0.4), (0.95, 0.4)):
        p.box(leg, (x, y, 0.42), (0.14, 0.14, 0.84), cls="wood")
    p.box(leg, (0, 0, 0.25), (2.0, 0.9, 0.06), cls="wood")
    bp = {"cartoon": "#3f7bff", "hand": "#5a6aa8", "real": "#24508a"}[st]
    p.box(bp, (-0.3, -0.05, 0.99), (0.9, 0.65, 0.02), rot=(0, 0, 0.2), cls="fabric")
    if st == "hand":
        p.stroke([V(-0.6, -0.2, 1.0), V(-0.3, 0.1, 1.0), V(0.0, -0.1, 1.0)], 0.012, h="#f4efe1")
    else:
        p.box("#ffffff", (-0.3, -0.05, 1.005), (0.6, 0.015, 0.005), rot=(0, 0, 0.2), cls="shine" if st == "cartoon" else "plastic")
    p.cyl(leg, (0.55, 0.1, 1.05), 0.04, 0.7, rot=(0, math.pi / 2, 0), cls="wood", seg=12)
    p.box({"cartoon": "#c9cdf0", "hand": "#9b9a96", "real": "#6e7176"}[st], (0.95, 0.1, 1.05), (0.18, 0.22, 0.22), cls="metal")
    crane = {"cartoon": "#ffd23f", "hand": "#c9a25b", "real": "#e8b21c"}[st]
    p.box(crane, (-1.0, 0.45, 1.85), (0.12, 0.12, 1.9), cls="paint")
    p.box(crane, (-0.5, 0.45, 2.78), (1.1, 0.12, 0.12), cls="paint")
    p.tube("#3a3a3a", [V(0.0, 0.45, 2.75), V(0.0, 0.45, 2.3)], 0.012, cls="metal", sides=5, res=1)
    p.torus("#8a8d92", (0.0, 0.45, 2.22), 0.06, 0.015, rot=(math.pi / 2, 0, 0), arc=math.pi * 1.5, cls="metal")
    # A model island on a stand.
    p.cyl({"cartoon": "#7fe08a", "hand": "#a8b97c", "real": "#5f7a3a"}[st], (0.4, -0.25, 1.12), 0.22, 0.08, cls="plastic", seg=20)
    p.cyl({"cartoon": "#8a6ad8", "hand": "#8e6c9e", "real": "#6b6258"}[st], (0.4, -0.25, 1.02), 0.2, 0.14, 0.04, cls="stone", seg=20)
    return p, {}


# ---------------------------------------------------------------------------
# The island ground cover kit (ff.island.kit): Kit_Root with ten children at
# the origin. Grass and stones are white so each island tints them.
# ---------------------------------------------------------------------------
def build_kit(S, st):
    rnd = random.Random(7)
    pieces = {}
    white = {"cartoon": "#ffffff", "hand": "#ffffff", "real": "#ffffff"}[st]

    def blades(n, H, spread, bend):
        objs = []
        for i in range(n):
            a = rnd.uniform(0, math.tau)
            r = rnd.uniform(0, spread)
            b = V(math.cos(a) * r, math.sin(a) * r, 0)
            h = H * rnd.uniform(0.6, 1.0)
            lean = V(math.cos(a), math.sin(a), 0) * bend * h
            if st == "cartoon":
                objs.append(cyl("g", mat("CS grass", white, rough=0.6, kind="grass"), b + V(0, 0, h / 2), 0.05, h, 0.0, seg=5, rot=(lean.y * -0.8, lean.x * 0.8, 0)))
            elif st == "hand":
                pts = [b, b + lean * 0.4 + V(0, 0, h * 0.5), b + lean + V(0, 0, h)]
                objs.append(ribbon("g", mat("HY grass", white, rough=1.0, kind="grass"), pts, lambda t: 0.05 * (1 - t) + 0.005, normal_fn=lambda q, a=a: V(-math.sin(a), math.cos(a), 0)))
            else:
                pts = [b, b + lean * 0.3 + V(0, 0, h * 0.5), b + lean + V(0, 0, h)]
                objs.append(ribbon("g", mat("RS grass", white, rough=0.7, kind="grass", sss=0.1), pts, lambda t: 0.022 * (1 - t) + 0.002, normal_fn=lambda q, a=a: V(-math.sin(a), math.cos(a), 0)))
        return objs

    n = {"cartoon": 7, "hand": 9, "real": 34}[st]
    pieces["Clump_0"] = blades(n, 0.32, 0.12, 0.3)
    pieces["Clump_1"] = blades(n, 0.22, 0.16, 0.5)
    pieces["Clump_2"] = blades(int(n * 1.3), 0.5, 0.1, 0.25)

    def flower(petal, centre, rings=1, size=0.06, stem_h=0.16, n_pet=6):
        objs = []
        objs.append(S.tube("stem", "#4f9a46" if st != "hand" else "#6f9a6b", [V(0, 0, 0), V(0.01, 0, stem_h * 0.5), V(0, 0.01, stem_h)], 0.008 if st == "real" else 0.014, cls="plastic", sides=5))
        for i in range(n_pet):
            a = i / n_pet * math.tau
            objs.append(S.sphere("petal", petal, (math.cos(a) * size, math.sin(a) * size, stem_h), 1, (size * 0.9, size * 0.38, size * 0.12), (0, 0, a), cls="plastic", seg=10, ring=6))
        objs.append(S.sphere("centre", centre, (0, 0, stem_h + 0.01), size * 0.5, cls="plastic", seg=10, ring=6))
        return objs
    pieces["Daisy"] = flower("#ffffff", "#ffd23f")
    pieces["Blossom"] = flower("#ff9ccf" if st != "real" else "#e7a3c0", "#fff4c2", n_pet=5, size=0.07, stem_h=0.2)
    mb = flower("#bfe8ff" if st != "hand" else "#8fb8c4", "#ffffff", n_pet=5, size=0.05, stem_h=0.24)
    for o in mb[1:]:
        o.data.materials[0] = S.material("#bfe8ff", "glow") if st != "real" else S.material("#cfe9ff", "glow")
    pieces["Moonbell"] = mb
    sh = [S.cyl("stalk", "#fff2e0", (0, 0, 0.06), 0.035, 0.12, 0.03, cls="plastic", seg=10),
          S.sphere("cap", {"cartoon": "#ff4f5e", "hand": "#a63d40", "real": "#b5432a"}[st], (0, 0, 0.12), 1, (0.09, 0.09, 0.055), cls="plastic", seg=16, ring=8)]
    for i in range(4):
        a = i * 1.7
        sh.append(S.sphere("spot", "#ffffff", (math.cos(a) * 0.05, math.sin(a) * 0.05, 0.155), 0.014, cls="plastic", seg=8, ring=4))
    pieces["Shroom"] = sh
    for i, sq in enumerate(((1.0, 0.8, 0.55), (1.3, 0.9, 0.45), (0.8, 0.8, 0.8))):
        if st == "cartoon":
            o = sphere("stone", mat("CS stone", white, rough=0.7, kind="stone"), (0, 0, 0.06), 0.14, sq, seg=20, ring=12)
        elif st == "hand":
            o = ico("stone", mat("HY stone", white, rough=1.0, kind="stone"), (0, 0, 0.05), 0.14, 1, sq)
            freeze(o)
        else:
            o = ico("stone", mat("RS stone", white, rough=0.9, kind="stone"), (0, 0, 0.05), 0.14, 3, sq)
            freeze(o)
            displace_noise(o, fn=lambda co, n, i=i: 0.03 * noise.noise(co * 9 + V(i, 0, 0)) + 0.012 * noise.noise(co * 30))
        pieces["Stone_%d" % i] = [o]
    root = empty("Kit_Root")
    for nm, objs in pieces.items():
        o = join(objs, "Kit_" + nm)
        if st == "real":
            decimate(o, 900)
        o.parent = root
    return root


# ---------------------------------------------------------------------------
# Set pieces, landmarks and venues: one blueprint each (the game's footprint
# and named parts), built with the universe's kit and palette.
# ---------------------------------------------------------------------------
def build_piece(S, st, pid):
    p = P(S, st, "Piece_" + pid.replace("-", "_"))
    R = random.Random(len(pid) * 11)
    C = lambda a, b, c: {"cartoon": a, "hand": b, "real": c}[st]
    fol = C("#4fd16a", "#6f9a6b", "#4c6b2e")
    trunk = C("#b06a3a", "#7a5a45", "#5a3d28")
    stone = C("#b9a8e8", "#9b9a96", "#8a857c")
    cream = C("#fff2e0", "#f1e3c2", "#e6dccb")
    ink = "#2a2546"

    def bush(c, x, y, z, r):
        if st == "real":
            o = ico("leaf", S.material(c, "fabric"), (x, y, z), r, 3)
            freeze(o)
            displace_noise(o, fn=lambda co, n: r * 0.18 * (noise.noise(co * 7) + 0.5 * noise.noise(co * 19)))
            return p.add(o)
        return p.ball(c, (x, y, z), r, cls="plastic")
    if pid == "puff-bush":
        for x, y, z, s in ((0, 0, 0.45, 0.5), (0.35, 0.1, 0.35, 0.36), (-0.3, -0.1, 0.32, 0.34), (0.05, -0.05, 0.7, 0.32)):
            bush(C("#5fd07a", "#8fb06b", "#5a7a34"), x, y, z, s)
    elif pid == "candy-tree":
        p.cyl(cream, (0, 0, 0.9), 0.12, 1.8, 0.1)
        for i in range(5):
            p.torus(C("#ff6fa8", "#d98c8c", "#c46a7a"), (0, 0, 0.3 + i * 0.32), 0.13, 0.04)
        bush(C("#ff9fd0", "#e3b6c7", "#d7a0b4"), 0, 0, 2.1, 0.72)
        bush(C("#ffd1ea", "#f4efe1", "#efd4de"), 0.35, 0.2, 2.35, 0.35)
    elif pid == "pine":
        p.cyl(trunk, (0, 0, 0.4), 0.14, 0.8, cls="wood")
        for z, r, h in ((1.3, 0.85, 1.2), (2.0, 0.65, 1.0), (2.6, 0.42, 0.8)):
            p.cyl(C("#33b77a", "#6f9a6b", "#2f4f2a"), (0, 0, z), r, h, 0.02, seg=C(10, 9, 16), cls="fabric")
        p.ball(C("#ffe14d", "#e2c25e", "#ffe7a0"), (0, 0, 3.08), 0.12, cls="glow")
    elif pid == "flower-bed":
        p.cyl(trunk, (0, 0, 0.12), 0.85, 0.24, cls="wood", seg=20)
        p.cyl(C("#6b4430", "#7a5a45", "#3b2a1e"), (0, 0, 0.25), 0.78, 0.04, cls="stone", seg=20)
        cols = C(["#ff6fa8", "#ffd23f", "#7ac8ff", "#ffffff", "#c58aff"], ["#d98c8c", "#e2c25e", "#8fb8c4", "#f4efe1", "#8e6c9e"], ["#c23b5a", "#e8c23a", "#5a7ec4", "#f1efe8", "#8a5aa8"])
        for i in range(11):
            a, d = i * 2.4, 0.18 + (i % 3) * 0.2
            p.cyl(fol, (math.cos(a) * d, math.sin(a) * d, 0.4), 0.02, 0.3, seg=6)
            p.ball(cols[i % 5], (math.cos(a) * d, math.sin(a) * d, 0.58), 1, (0.1, 0.1, 0.07), cls="fabric")
    elif pid == "mushroom":
        p.cyl(cream, (0, 0, 0.4), 0.16, 0.8, 0.13)
        p.ball(C("#7f6bff", "#5a6aa8", "#6a4a8a"), (0, 0, 0.85), 1, (0.6, 0.6, 0.35), cls="glow" if st == "cartoon" else "plastic")
        for x, y in ((0.3, 0.2), (-0.25, 0.3), (0, -0.35)):
            p.ball("#e6f0ff", (x, y, 1.05), 1, (0.08, 0.08, 0.04))
    elif pid == "boulder":
        for (x, y, z, r, sc) in ((0, 0, 0.45, 0.9, (1, 0.9, 0.72)), (0.35, 0.1, 0.8, 0.35, (1, 1, 0.85))):
            o = ico("rock", S.material(stone, "stone"), (x, y, z), r, 1 if st != "real" else 3, sc)
            freeze(o)
            if st == "real":
                displace_noise(o, fn=lambda co, n: 0.08 * noise.noise(co * 3) + 0.02 * noise.noise(co * 12))
            elif st == "cartoon":
                subsurf(o, 1)
            p.add(o)
    elif pid == "crystal":
        for i, (x, y, z, s, h) in enumerate(((0, 0, 0.8, 0.3, 1.6), (0.35, 0.1, 0.5, 0.2, 1.0), (-0.3, 0.2, 0.45, 0.18, 0.9), (0.05, -0.35, 0.4, 0.16, 0.8))):
            c = C("#7ef9ff", "#8fb8c4", "#a9e6ff")
            p.cyl(c, (x, y, z - h * 0.15), s, h * 0.7, cls="crystal" if st == "real" else "glow", seg=6, rot=(0, (i - 1.5) * 0.18, 0))
            p.cyl(c, (x + math.sin((i - 1.5) * 0.18) * h * 0.4, y, z + h * 0.32), s, h * 0.3, 0.01, cls="crystal" if st == "real" else "glow", seg=6, rot=(0, (i - 1.5) * 0.18, 0))
    elif pid == "lamp":
        p.cyl(C("#3d3570", "#3c3b52", "#2a2c30"), (0, 0, 1.2), 0.07, 2.4, cls="metal")
        p.cyl(C("#3d3570", "#3c3b52", "#2a2c30"), (0, 0, 0.08), 0.25, 0.16, cls="metal")
        p.ball(C("#fff1a8", "#f1e3c2", "#fff4d6"), (0, 0, 2.5), 0.22, cls="glow")
        p.cyl(C("#3d3570", "#3c3b52", "#2a2c30"), (0, 0, 2.78), 0.3, 0.2, 0.02, cls="metal")
    elif pid == "bench":
        p.box(C("#e39a5a", "#a07a52", "#8a5a36"), (0, 0, 0.5), (1.6, 0.5, 0.1), cls="wood")
        p.box(C("#e39a5a", "#a07a52", "#8a5a36"), (0, 0.22, 0.85), (1.6, 0.08, 0.4), cls="wood")
        for x in (-0.65, 0.65):
            p.box(C("#3d3570", "#3c3b52", "#2a2c30"), (x, 0, 0.25), (0.1, 0.45, 0.5), cls="metal")
    elif pid == "fence":
        for z in (0.55, 0.3):
            p.box(cream, (0, 0, z), (2.0, 0.08, 0.1), cls="wood")
        for i in range(5):
            p.box(cream, (-0.9 + i * 0.45, 0, 0.4), (0.14, 0.1, 0.8), rot=(0, 0.05 * (i % 2 - 0.5) if st == "hand" else 0, 0), cls="wood")
            p.cyl(cream, (-0.9 + i * 0.45, 0, 0.88), 0.1, 0.16, 0.01, seg=4, cls="wood")
    elif pid == "flag":
        p.cyl(C("#e9eef8", "#9b9a96", "#c9ccd2"), (0, 0, 1.6), 0.05, 3.2, cls="metal")
        p.ball(C("#ffd23f", "#e2c25e", "#c9a24a"), (0, 0, 3.25), 0.09, cls="gold")
        cl = S.box("cloth", C("#ff5a6a", "#a63d40", "#9a2a2a"), (0.45, 0, 2.8), (0.9, 0.03, 0.55), cls="fabric")
        if st != "cartoon":
            freeze(cl)
            displace_noise(cl, fn=lambda co, n: 0.0)
            for v in cl.data.vertices:
                v.co.y += 0.06 * math.sin(v.co.x * 6)
        p.node("cloth", cl)
    elif pid == "lantern-line":
        for x in (-1.4, 1.4):
            p.cyl(trunk, (x, 0, 1.1), 0.07, 2.2, cls="wood")
        cols = C(["#ff8fd0", "#ffd23f", "#7ef9ff", "#b48cff", "#7cf09a"], ["#d98c8c", "#e2c25e", "#8fb8c4", "#8e6c9e", "#9fc2a0"], ["#ffb36a", "#ffd88a", "#ffc47a", "#ffb36a", "#ffd88a"])
        pts = [V(-1.4 + i * 0.35, 0, 2.05 - math.sin(i / 8 * math.pi) * 0.35) for i in range(9)]
        p.tube(ink if st == "hand" else "#3a3a3a", pts, 0.012, cls="ink" if st == "hand" else "metal", sides=5)
        for i in range(5):
            x = -1.0 + i * 0.5
            z = 2.05 - math.sin((x + 1.4) / 2.8 * math.pi) * 0.35
            p.ball(cols[i], (x, 0, z - 0.17), 1, (0.13, 0.13, 0.17), cls="glow")
    elif pid == "wool-bale":
        p.cyl(C("#fff6e6", "#f4efe1", "#efe6d2"), (0, 0, 0.45), 0.5, 1.2, rot=(0, math.pi / 2, 0), cls="wool", seg=24)
        for x in (-0.3, 0.3):
            p.torus(trunk, (x, 0, 0.45), 0.51, 0.04, rot=(0, math.pi / 2, 0), cls="fabric")
    elif pid == "trampoline":
        p.cyl(C("#3d3570", "#3c3b52", "#2a2c30"), (0, 0, 0.35), 1.15, 0.12, cls="metal", seg=32)
        p.cyl(C("#ff6fa8", "#d98c8c", "#1d1d1f"), (0, 0, 0.42), 1.0, 0.04, cls="fabric", seg=32)
        for i in range(6):
            a = i / 6 * math.tau
            p.cyl(C("#3d3570", "#3c3b52", "#2a2c30"), (math.cos(a) * 1.05, math.sin(a) * 1.05, 0.17), 0.05, 0.34, cls="metal")
    elif pid == "fountain":
        p.cyl(C("#d9d2ef", "#e8d9b5", "#bdb6aa"), (0, 0, 0.3), 1.35, 0.6, cls="stone", seg=32)
        p.cyl(C("#59c7ff", "#8fb8c4", "#5a8aa0"), (0, 0, 0.58), 1.2, 0.06, cls="glass", seg=32)
        p.cyl(C("#d9d2ef", "#e8d9b5", "#bdb6aa"), (0, 0, 1.0), 0.2, 1.2, cls="stone")
        p.cyl(C("#d9d2ef", "#e8d9b5", "#bdb6aa"), (0, 0, 1.6), 0.6, 0.14, cls="stone", seg=24)
        p.node("jet", S.sphere("jet", C("#bdf0ff", "#8fb8c4", "#d8f2ff"), (0, 0, 2.0), 1, (0.2, 0.2, 0.5), cls="glass"))
    elif pid == "telescope":
        for i in range(3):
            a = i / 3 * math.tau
            p.tube(trunk, [V(0, 0, 1.25), V(math.cos(a) * 0.45, math.sin(a) * 0.45, 0.0)], 0.04, cls="wood", sides=8, res=1)
        p.cyl(C("#5a4bd6", "#5a6aa8", "#3a3f48"), (0, -0.1, 1.35), 0.14, 1.4, 0.1, rot=(0.9, 0, 0), cls="metal")
        p.ball(C("#ffd23f", "#c9a25b", "#b08d57"), (0, 0, 1.25), 0.12, cls="gold")
    elif pid == "hammock":
        for x in (-1.2, 1.2):
            p.cyl(trunk, (x, 0, 0.9), 0.1, 1.8, cls="wood")
            bush(fol, x, 0, 2.0, 0.45)
        net = S.sphere("net", C("#ffb3d1", "#e3b6c7", "#d9c7a0"), (0, 0, 0.75), 1, (1.1, 0.4, 0.22), cls="fabric")
        p.node("net", net)
    elif pid == "cottage":
        p.box(cream, (0, 0, 1.0), (2.6, 2.2, 2.0), cls="wood" if st != "real" else "stone")
        roof = cyl("roof", S.material(C("#ff6a5a", "#a63d40", "#7a3a2a"), "wood"), (0, 0, 2.6), 2.1, 1.4, 0.02, seg=4, rot=(0, 0, math.pi / 4))
        p.add(roof)
        p.box(trunk, (0, -1.11, 0.65), (0.7, 0.06, 1.3), cls="wood")
        for x in (-0.85, 0.85):
            p.box(C("#7fe3ff", "#e2c25e", "#ffd9a0"), (x, -1.11, 1.2), (0.5, 0.05, 0.5), cls="glow")
        p.box(C("#c9b7a6", "#9b9a96", "#7a6e62"), (0.7, 0.4, 3.0), (0.35, 0.35, 0.9), cls="stone")
    elif pid == "windmill":
        p.cyl(cream, (0, 0, 1.6), 0.9, 3.2, 0.6, seg=12, cls="wood" if st != "real" else "stone")
        p.cyl(C("#5a4bd6", "#5a6aa8", "#3a3f48"), (0, 0, 3.6), 0.75, 0.9, 0.02, seg=12, cls="wood")
        blades = []
        for i in range(4):
            a = i * math.pi / 2
            blades.append(S.box("blade", C("#ffd23f", "#e8d9b5", "#d9cdb2"), (math.sin(a) * 1.0, -0.75, 3.0 + math.cos(a) * 1.0), (0.36, 0.05, 2.0), rot=(0, a, 0), cls="fabric"))
        blades.append(S.sphere("hub", C("#ff6a5a", "#a63d40", "#5a3d28"), (0, -0.8, 3.0), 0.18, cls="wood"))
        p.node("spin", *blades)
    elif pid == "tower":
        for x, y in ((-0.9, -0.9), (0.9, -0.9), (-0.9, 0.9), (0.9, 0.9)):
            p.box(trunk, (x, y, 2.0), (0.2, 0.2, 4.0), cls="wood")
        p.box(C("#e8d0b0", "#e8d9b5", "#9a7a56"), (0, 0, 4.1), (2.2, 2.2, 0.2), cls="wood")
        p.cyl(C("#5a4bd6", "#5a6aa8", "#3a3f48"), (0, 0, 5.1), 1.6, 1.2, 0.02, seg=4, rot=(0, 0, math.pi / 4), cls="wood")
        for i in range(6):
            p.box(trunk, (0, -1.05, 0.4 + i * 0.6), (0.8, 0.12, 0.08), cls="wood")
    elif pid == "arch":
        cols = C(["#ff5a6a", "#ffa63d", "#ffe14d", "#5fd89a", "#59c7ff", "#9b7bff"], ["#a63d40", "#cf7c4a", "#e2c25e", "#6f9a6b", "#4f8fb5", "#8e6c9e"], ["#c0392b", "#d9822b", "#e8c23a", "#4f8a3a", "#3a78b5", "#6a4a9a"])
        for i, c in enumerate(cols):
            p.torus(c, (0, 0, 0), 2.0 - i * 0.16, 0.08, rot=(math.pi / 2, 0, 0), arc=math.pi, cls="plastic", seg=40)
        for x in (-2.1, 2.1):
            p.ball("#ffffff", (x, 0, 0.2), 1, (0.45, 0.45, 0.35), cls="wool")
    elif pid == "loom-beacon":
        p.cyl(C("#3d3570", "#3c3b52", "#2a2c30"), (0, 0, 0.3), 1.4, 0.6, seg=8, cls="stone")
        p.cyl(C("#e9e2ff", "#f1e3c2", "#dcd6cc"), (0, 0, 2.3), 0.35, 3.6, 0.21, seg=8, cls="stone")
        p.node("orb", S.sphere("orb", C("#fff4d6", "#e2c25e", "#fff1c8"), (0, 0, 4.6), 0.6, cls="glow"))
        p.node("spin", S.torus("ring", C("#ff8fd0", "#d98c8c", "#ffb36a"), (0, 0, 4.6), 0.95, 0.04, cls="glow"))
    elif pid == "golden-ram":
        p.cyl(C("#efe6c9", "#e8d9b5", "#e9e4da"), (0, 0, 0.6), 1.3, 1.2, 1.17, seg=8, cls="stone")
        return None  # the plinth only: the game seats the GodSheep cast on it, so the placeholder stays
    elif pid == "observatory":
        p.cyl(C("#e8e2f8", "#e8d9b5", "#d6d1c6"), (0, 0, 1.4), 2.4, 2.8, seg=32, cls="stone")
        p.ball(C("#9b7bff", "#5a6aa8", "#9aa0a8"), (0, 0, 2.8), 1, (2.3, 2.3, 2.0), cls="metal")
        p.box(C("#3d3570", "#3c3b52", "#2a2c30"), (0, -1.2, 3.6), (0.8, 1.5, 2.0), cls="metal")
        p.cyl(C("#ffd23f", "#c9a25b", "#b08d57"), (0, -1.2, 4.2), 0.3, 2.4, 0.24, rot=(0.7, 0, 0), cls="gold")
        p.box(trunk, (0, -2.41, 0.9), (1.0, 0.06, 1.8), cls="wood")
    elif pid == "checker-arch":
        for x in (-2.0, 2.0):
            p.cyl(C("#e9eef8", "#9b9a96", "#c9ccd2"), (x, 0, 1.5), 0.14, 3.0, cls="metal")
        for row, z in enumerate((3.0, 3.5)):
            for i in range(10):
                p.box("#111111" if (i + row) % 2 else "#ffffff", (-1.8 + i * 0.4, 0, z), (0.4, 0.06, 0.5), cls="fabric", bevel=0.005)
    elif pid == "tennis-net":
        p.box(C("#59b36a", "#a8b97c", "#4a7a3a"), (0, 0, 0.03), (4.4, 2.6, 0.06), cls="fabric", bevel=0.01)
        p.box("#ffffff", (0, 0, 0.07), (0.05, 2.4, 0.02), cls="fabric", bevel=0.002)
        p.box("#f0f0f0", (0, 0, 0.5), (0.04, 2.4, 0.9), cls="glass", bevel=0.002)
        p.ball(C("#e6ff4d", "#e2c25e", "#d8e84a"), (1.2, -0.6, 0.14), 0.12, cls="fabric")
    elif pid == "ring-gate":
        p.node("spin", S.torus("ring", C("#9b7bff", "#8e6c9e", "#9aa0a8"), (0, 0, 1.6), 1.3, 0.14, rot=(math.pi / 2, 0, 0), cls="glow" if st != "real" else "chrome"))
        p.cyl(C("#3d3570", "#3c3b52", "#2a2c30"), (0, 0, 0.15), 0.6, 0.3, cls="stone")
    elif pid == "lantern-tree":
        p.cyl(trunk, (0, 0, 1.0), 0.2, 2.0, 0.14, cls="wood")
        bush(fol, 0, 0, 2.4, 0.95)
        for i in range(5):
            a = i * 1.26
            p.ball(C("#ffd38a", "#e2c25e", "#ffcf8a"), (math.cos(a) * 0.9, math.sin(a) * 0.9, 1.7), 1, (0.12, 0.12, 0.16), cls="glow")
    elif pid == "moon-lamp":
        p.cyl(C("#2c3d55", "#3c3b52", "#2a2c30"), (0, 0, 0.8), 0.08, 1.6, cls="metal")
        p.ball(C("#e8fff8", "#9fc2a0", "#e8fff8"), (0, 0, 1.9), 0.45, cls="glow")
    elif pid == "volcano-fountain":
        o = cyl("cone", S.material(C("#4a2a3a", "#7a5a45", "#2e2422"), "stone"), (0, 0, 0.9), 1.5, 1.8, 0.35, seg=C(10, 9, 24))
        if st == "real":
            freeze(o)
            subsurf(o, 1)
            displace_noise(o, fn=lambda co, n: 0.06 * noise.noise(co * 4))
        p.add(o)
        p.ball(C("#ff6a3d", "#cf7c4a", "#ff7a2a"), (0, 0, 1.85), 1, (0.45, 0.45, 0.3), cls="glow")
    elif pid == "cloud-podium":
        p.box("#ffffff" if st != "real" else "#e9e4da", (0, 0, 0.5), (1.2, 1.2, 1.0), cls="stone")
        p.box(C("#d9e1f2", "#c9c3b4", "#bcc3cc"), (-1.2, 0, 0.35), (1.2, 1.2, 0.7), cls="stone")
        p.box(C("#d38a4a", "#b5653a", "#a86a3a"), (1.2, 0, 0.25), (1.2, 1.2, 0.5), cls="stone")
        p.ball(C("#ffcc33", "#e2c25e", "#d4a93a"), (0, 0, 1.3), 0.3, cls="gold")
    elif pid == "comet-statue":
        p.cyl(C("#3d3570", "#3c3b52", "#2a2c30"), (0, 0, 0.3), 0.9, 0.6, cls="stone")
        p.ball(C("#7ef9ff", "#8fb8c4", "#bfefff"), (0, 0, 2.0), 0.5, cls="glow")
        p.cyl(C("#b48cff", "#8e6c9e", "#c9b8ff"), (-0.9, 0, 2.3), 0.45, 1.8, 0.02, rot=(0, -math.pi / 2.4, 0), cls="glass")
    elif pid == "lyra-lamp":
        p.cyl(trunk, (0, 0, 1.4), 0.12, 2.8, cls="wood")
        p.box(C("#ffd38a", "#e2c25e", "#ffcf8a"), (0, 0, 3.0), (0.8, 0.8, 1.0), cls="glow")
        p.cyl(trunk, (0, 0, 3.7), 0.6, 0.4, 0.02, seg=4, rot=(0, 0, math.pi / 4), cls="wood")
    elif pid == "pool-trophy":
        p.cyl(C("#2c3d55", "#3c3b52", "#1d2a3a"), (0, 0, 0.3), 0.7, 0.6, cls="stone")
        p.cyl(C("#ffcc33", "#c9a25b", "#d4a93a"), (0, 0, 1.8), 0.06, 2.8, 0.03, rot=(0, 0.25, 0), cls="gold")
        p.ball("#ffffff", (0.3, -0.2, 0.75), 0.16, cls="plastic")
    else:
        return None
    return p


def build_landmark(S, st, did):
    p = P(S, st, "Landmark_" + did)
    C = lambda a, b, c: {"cartoon": a, "hand": b, "real": c}[st]
    if did == "speed":
        o = cyl("volcano", S.material(C("#4a2a3a", "#7a5a45", "#2e2422"), "stone"), (0, 0, 3.2), 4.5, 6.4, 1.0, seg=C(12, 11, 48))
        if st == "real":
            freeze(o)
            subsurf(o, 1)
            displace_noise(o, fn=lambda co, n: 0.25 * noise.noise(co * 0.8) + 0.08 * noise.noise(co * 3))
        p.add(o)
        p.ball(C("#ff6a3d", "#cf7c4a", "#ff7a2a"), (0, 0, 6.2), 1, (1.3, 1.3, 0.4), cls="glow")
        p.torus(C("#2a2440", "#3c3b52", "#26262a"), (0, 0, 0.05), 9.5, 0.5, scale=(1, 1, 0.08), cls="stone", seg=72, ring=8)
        for i in range(24):
            a = i / 24 * math.tau
            p.box(C("#ffd23f", "#e2c25e", "#f1efe8"), (math.cos(a) * 9.5, math.sin(a) * 9.5, 0.1), (0.6, 0.12, 0.04), rot=(0, 0, a + math.pi / 2), cls="paint", bevel=0.01)
        for i in range(8):
            a = i / 8 * math.tau + 0.2
            p.cyl(C("#ff7a2a", "#cf7c4a", "#ff6a1a"), (math.cos(a) * 10.8, math.sin(a) * 10.8, 0.3), 0.2, 0.6, 0.02, cls="plastic")
    elif did == "sport":
        for i in range(3):
            p.torus("#ffffff" if i % 2 else C("#d9e7ff", "#e8d9b5", "#e6e8ec"), (0, 0, 0.6 + i * 0.9), 6 + i, 0.5, rot=(0, 0, math.pi * 0.9), arc=math.pi * 1.2, cls="stone", seg=56)
        p.box(C("#59b36a", "#a8b97c", "#4a7a3a"), (0, 0, 0.05), (6, 3.4, 0.1), cls="fabric", bevel=0.01)
        p.box("#ffffff", (0, 0, 0.12), (0.06, 3.4, 0.02), cls="fabric", bevel=0.002)
        p.box("#f0f0f0", (0, 0, 0.55), (0.05, 3.3, 0.9), cls="glass", bevel=0.002)
        for x, y in ((-6, 5), (6, 5)):
            p.ball("#ffffff", (x, y, 2.5), 1, (1.8, 1.4, 1.0), cls="wool")
    elif did == "sky":
        for i in range(5):
            p.node("spin", S.torus("ring", C("#7ef9ff", "#8fb8c4", "#bfefff") if i % 2 else C("#b48cff", "#8e6c9e", "#c9b8ff"), (math.cos(i * 1.3) * 6, -math.sin(i * 1.3) * 6, 3 + i * 1.1), 1.3, 0.1, rot=(math.pi / 2, 0, i), cls="glow"))
        for i in range(7):
            o = ico("rock", S.material(C("#8a7ab8", "#9b9a96", "#6f6a64"), "stone"), (math.cos(i * 0.9) * 9, -math.sin(i * 0.9) * 9, 5 + (i % 3) * 2), 0.6 + (i % 3) * 0.3, 1 if st != "real" else 3)
            if st == "real":
                freeze(o)
                displace_noise(o, fn=lambda co, n: 0.12 * noise.noise(co * 2))
            p.add(o)
    elif did == "story":
        p.cyl(C("#e6dcc8", "#e8d9b5", "#cfc6b4"), (0, 0, 4), 1.6, 8, 1.28, seg=10, cls="stone")
        p.cyl(C("#5a4bd6", "#5a6aa8", "#3a3f48"), (0, 0, 8.9), 1.8, 2.2, 0.02, seg=10, cls="wood")
        p.box(C("#ffd38a", "#e2c25e", "#ffcf8a"), (0, -1.25, 6.6), (0.6, 0.1, 0.9), cls="glow")
        for i in range(6):
            a = i / 6 * math.tau + 0.3
            x, y = math.cos(a) * 8, -math.sin(a) * 8
            p.cyl(C("#6a4a3a", "#7a5a45", "#5a3d28"), (x, y, 1.0), 0.2, 2.0, 0.14, cls="wood")
            p.ball(C("#4fb37a", "#6f9a6b", "#3f5a2a"), (x, y, 2.4), 1, (1.0, 1.0, 0.75), cls="fabric")
            p.ball(C("#ffd38a", "#e2c25e", "#ffcf8a"), (x + 0.7, y, 1.7), 1, (0.13, 0.13, 0.17), cls="glow")
    elif did == "moonpool":
        shell = sphere("shell", S.material(C("#cfd8e6", "#e8d9b5", "#b9bcc2"), "stone"), (0, 4, 3.5), 6, (6 / 6, 3.2 / 6, 4.5 / 6), seg=28, ring=16)
        bm_cut = shell.data
        p.add(shell)
        p.box(C("#1f7a6a", "#6f9a6b", "#1a5a3a"), (0, 0, 0.75), (3.6, 1.9, 0.18), cls="fabric")
        p.box(C("#5a3b2b", "#7a5a45", "#4d2e1a"), (0, 0, 0.45), (3.9, 2.2, 0.5), cls="wood")
        for x, y in ((-1.7, -0.8), (1.7, -0.8), (-1.7, 0.8), (1.7, 0.8)):
            p.cyl(C("#5a3b2b", "#7a5a45", "#4d2e1a"), (x, y, 0.2), 0.12, 0.4, cls="wood")
        for i, c in enumerate(("#ff3b3b", "#ffd23f", "#3ef0c8", "#ffffff")):
            p.ball(c, (-0.8 + i * 0.5, -0.2 + (i % 2) * 0.4, 0.92), 0.09, cls="plastic")
    elif did == "wallsheep":
        p.box(C("#3a3f6e", "#3c3b52", "#3a3c42"), (0, 0, 0.2), (9.4, 5.4, 0.4), cls="stone")
        p.box(C("#4a5288", "#5a6aa8", "#55585e"), (0, -0.2, 0.55), (8.6, 5.0, 0.3), cls="stone")
        p.box(C("#e9ecff", "#f1e3c2", "#e3ded2"), (0, 0.6, 2.6), (7.6, 3.2, 3.8), cls="stone")
        for i in range(6):
            p.cyl(C("#f6f4ff", "#f4efe1", "#ece7dc"), (-3.5 + i * 1.4, -1.6, 2.65), 0.26, 3.9, 0.22, seg=14, cls="stone")
        p.box(C("#d8dcff", "#e8d9b5", "#d6d0c2"), (0, -0.2, 4.75), (8.4, 4.6, 0.45), cls="stone")
        p.box(C("#7b99ec", "#5a6aa8", "#c9a24a"), (0, -1.6, 5.05), (8.0, 0.1, 0.22), cls="glow" if st != "real" else "gold")
        roof = cyl("roof", S.material(C("#c9cff8", "#a63d40", "#8f9196"), "stone"), (0, -0.2, 5.85), 1, 1.5, 0.02, seg=4, rot=(0, 0, math.pi / 4), scale=(6.2, 3.4, 1))
        p.add(roof)
        p.box(C("#2a2f5a", "#3c3b52", "#2a2420"), (0, -0.95, 1.75), (1.6, 0.1, 2.2), cls="wood")
        p.ball(C("#ffd23f", "#e2c25e", "#d4a93a"), (0, -0.2, 6.9), 0.45, cls="gold")
    return p


VENUES = {"jupiter": "#68feda", "pump": "#aeff82", "meteora": "#f8b2fd", "pancake": "#ffcc82"}


def build_venue(S, st, vid):
    p = P(S, st, "Venue_" + vid)
    c = VENUES[vid]
    C = lambda a, b, cc: {"cartoon": a, "hand": b, "real": cc}[st]
    p.box(C("#2d2850", "#3c3b52", "#3a3c42"), (0, 0, 0.15), (3.2, 3.2, 0.3), cls="stone")
    p.box(C("#e4e8ff", "#f1e3c2", "#d9d6cf"), (0, 0, 2.0), (2.4, 2.4, 3.4), cls="stone")
    p.box(c, (0, 0, 3.85), (2.7, 2.7, 0.32), cls="glow" if st != "real" else "paint")
    for x in (-0.6, 0.6):
        p.box(C("#9fd8ff", "#8fb8c4", "#9fc6d8"), (x, -1.21, 2.6), (0.5, 0.04, 0.7), cls="glass")
    p.box(C("#3a2f6a", "#3c3b52", "#2a2c30"), (0, -1.21, 1.05), (0.9, 0.05, 1.5), cls="wood")
    p.cyl(C("#2d2850", "#3c3b52", "#3a3c42"), (0, 0, 4.3), 0.12, 0.7, cls="metal")
    top = []
    if vid == "jupiter":
        top.append(S.sphere("t", c, (0, 0, 5.4), 1.25, cls="glow" if st != "real" else "paint"))
        top.append(S.torus("t", "#e9fffb", (0, 0, 5.4), 1.9, 0.06, rot=(1.2, 0, 0), cls="glow"))
    elif vid == "pump":
        top.append(S.cyl("t", c, (0, 0, 5.3), 0.6, 1.4, cls="glow" if st != "real" else "plastic"))
        top.append(S.sphere("t", "#ffffff", (0, 0, 6.3), 0.32, cls="glow"))
    elif vid == "meteora":
        for i in range(3):
            top.append(S.cyl("t", c, (-0.7 + i * 0.7, 0, 5.1 + (i % 2) * 0.4), 0.35, 1.1 + (i % 2) * 0.5, 0.02, seg=6, cls="glow" if st != "real" else "crystal"))
        top.append(S.sphere("t", "#ffffff", (0, 0, 6.4), 0.22, cls="glow"))
    else:
        for i in range(3):
            top.append(S.cyl("t", "#ffe9b0" if i == 2 else c, (0, 0, 4.7 + i * 0.32), 1.05 - i * 0.08, 0.26, seg=24, cls="plastic"))
        top.append(S.sphere("t", "#7a4a1a", (0, 0, 5.75), 1, (0.3, 0.3, 0.16), cls="plastic"))
    p.node("Venue_Top", *top)
    return p


PIECES = ["puff-bush", "candy-tree", "pine", "flower-bed", "mushroom", "boulder", "crystal", "lamp", "bench", "fence", "flag", "lantern-line", "wool-bale",
          "trampoline", "fountain", "telescope", "hammock", "cottage", "windmill", "tower", "arch", "loom-beacon", "golden-ram", "observatory", "checker-arch",
          "tennis-net", "ring-gate", "lantern-tree", "moon-lamp", "volcano-fountain", "cloud-podium", "comet-statue", "lyra-lamp", "pool-trophy"]
LANDMARKS = ["speed", "sport", "sky", "story", "moonpool", "wallsheep"]


# ---------------------------------------------------------------------------
# Jobs
# ---------------------------------------------------------------------------
def out(st, *p):
    d = os.path.join(ROOT, STYLE_DIR[st], *p)
    os.makedirs(os.path.dirname(d), exist_ok=True)
    return d


def preview(st, objs, path, dist=None):
    import run
    lo, hi = bounds([o for o in objs if o.type == "MESH"] or objs)
    c = (lo + hi) / 2
    size = max((hi - lo).length, 0.5)
    # FF_PREVIEW=<pixels>,<samples>: smaller, quicker check renders (as for pilots).
    px, smp = (int(v) for v in os.environ.get("FF_PREVIEW", "900,48").split(","))
    run.preview_stage(st, target=tuple(c), dist=dist or size * 1.6, w=px, h=px, samples=smp)
    run.shoot(st, path)


def export_one(st, key, fn, budget=12000, do_preview=False):
    reset()
    S = KITS[st](seed=len(key) * 7 + 1)
    if st == "hand":
        # Hand of YHWH's colours in this file were picked as pigments, for
        # paper. Its kit brings them up to cel paint: fuller and a little lighter.
        S.lift = (1.4, 1.1)
    res = fn(S, st)
    meta = {}
    if res is None:
        return None
    if isinstance(res, tuple):
        p, piv = res
    else:
        p, piv = res, {}
    if hasattr(p, "parts"):
        root, objs = finalize(p, budget, piv)
        meta.update(p.meta)
    else:
        root = p
        objs = list(root.children)
    meshes = [o for o in objs if o.type == "MESH"]
    if st == "real" and meshes:
        bake_ao(meshes, samples=24, strength=0.9, floor=0.45)
    path = out(st, "glb", key + ".glb")
    size = export_glb(path, [root], colors=(st == "real"))
    meta.update(tris=sum(tris(o) for o in meshes), bytes=size)
    if do_preview:
        preview(st, meshes, out(st, "preview", "prop-" + key + ".png"))
    return meta


def main(a):
    job, st = a[0], a[1]
    names = a[2].split(",") if len(a) > 2 else ["all"]
    do_preview = len(a) > 3 and a[3] == "preview"
    jobs = {
        "pack": (build_pack, 3000),
        "rocket": (build_rocket, 16000),
        "pad": (build_pad, 14000),
        "garage": (build_garage, 12000),
        "shelf": (build_shelf, 5000),
        "wardrobe": (build_wardrobe, 7000),
        "bench": (build_bench, 7000),
        "kit": (build_kit, 6000),
    }
    for pid in PIECES:
        jobs["piece-" + pid] = ((lambda S, st, pid=pid: build_piece(S, st, pid)), 6000)
    for did in LANDMARKS:
        jobs["landmark-" + did] = ((lambda S, st, did=did: build_landmark(S, st, did)), 16000)
    for vid in VENUES:
        jobs["venue-" + vid] = ((lambda S, st, vid=vid: build_venue(S, st, vid)), 8000)
    keys = list(jobs) if names == ["all"] else [k for k in jobs if any(k == n or (n.endswith("*") and k.startswith(n[:-1])) for n in names)]
    mp = out(st, "glb", "props.json")
    meta = json.load(open(mp)) if os.path.exists(mp) else {}
    for k in keys:
        t0 = time.time()
        try:
            fn, budget = jobs[k]
            m = export_one(st, k, fn, budget, do_preview)
            if m is None:
                meta.pop(k, None)
                log(k, "skipped (placeholder kept)")
            else:
                meta[k] = m
                log(k, m, round(time.time() - t0, 1), "s")
        except Exception:
            traceback.print_exc()
            meta[k] = dict(error=traceback.format_exc()[-900:])
        save_json(mp, meta)
