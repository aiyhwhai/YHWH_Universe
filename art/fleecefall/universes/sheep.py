# The pilots in three universes.
#
# Each universe has its own body and head builder (proportions, wool, eyes,
# horns, legs). They report anchors (where the eyes, crown, ears, horns, neck
# and back are), and the signature pieces in acc() are placed from those
# anchors with the universe's own kit, so a party hat is a toy cone in
# CartoonSheep, a wobbly paper cone in Hand of YHWH and a foil card cone in
# The Real Sheep.
import math, os, random, zlib
from mathutils import Vector, Matrix, Euler, noise
from common import *
from kits import CartoonKit, HandKit, RealKit
from cast import CAST, BY_ID


def V(*a):
    return Vector(a)


def seed_of(text, k=1):
    """A seed for a pilot's own randomness (fleece bumps, curls, crooked legs)
    that is the same on every run, so a model and its portrait, built in two
    Blender runs, are the same sheep. Python salts hash() per process."""
    return (zlib.crc32(text.encode()) * k) & 0xffff


def mirror_pts(pts):
    return [Vector((-p[0], p[1], p[2])) for p in pts]


def horn_tube(S, name, colour, pts, radius, cls="horn", sides=12, res=8, stripe=None, bands=8):
    """A horn along pts. With a stripe colour it is built in bands of the two
    colours (a shell's rings, cooling lava), each band a short tube."""
    if not stripe:
        return [S.tube(name, colour, pts, radius, cls=cls, sides=sides, res=res)]
    lean = S.detail < 1
    path = catmull([Vector(p) for p in pts], 2 if lean else 5)
    n = len(path) - 1
    rad = radius if callable(radius) else (lambda t: radius)
    out = []
    for b in range(bands):
        i0, i1 = round(b * n / bands), round((b + 1) * n / bands)
        if i1 - i0 < 1:
            continue
        t0, t1 = i0 / n, i1 / n
        out.append(S.band(name, stripe if b % 2 else colour, path[i0:i1 + 1], lambda t, t0=t0, t1=t1: rad(t0 + (t1 - t0) * t), cls=cls, sides=sides))
    return out


def grow_horns(S, C, A, P, ram, u, cls="horn", sides=12, res=8):
    """The pilot's horns, as its look names them: a ram's curl (ram(side, size)
    gives the universe's own path and radius), big, small and swept, nubs, a
    flat shell spiral, a bull's sweep, or a Jacob sheep's four. None when the look names none.
    u is the head's size against CartoonSheep's."""
    kind = C.get("horns", True)
    if not kind or C["look"] in ("flare", "storm", "coral", "bat", "astro"):
        return
    kind = "ram" if kind is True else kind
    horn, stripe, tip = C["horn"], C.get("hornstripe"), C.get("horntip")
    for s in (-1, 1):
        b = A["hornb"][0 if s < 0 else 1]
        ear = A["ears"][0 if s < 0 else 1]
        q = lambda x, y, z: b + V(s * x, y, z) * u
        jobs = []
        if kind in ("ram", "big"):
            jobs.append(ram(s, 1.3 if kind == "big" else 1.0))
        elif kind == "small":
            jobs.append(([q(0, 0, -0.03), q(0.1, 0.05, 0.15), q(0.22, 0.16, 0.21), q(0.3, 0.27, 0.19)], lambda t: (0.075 * (1 - t) + 0.014) * u))
        elif kind == "nub":
            jobs.append(([q(0, 0, -0.04), q(0.02, 0, 0.07), q(0.05, 0.01, 0.16)], lambda t: (0.066 * (1 - t) + 0.012) * u))
        elif kind == "spiral":
            c = ear + V(s * 0.06, 0.1, 0.17) * u
            pts = [q(0, 0, -0.03)]
            for i in range(15):
                t = i / 14
                ang = math.radians(118) + t * 2.2 * math.tau
                r = 0.25 * (1 - 0.86 * t) * u
                pts.append(c + V(s * (0.07 * t - 0.03) * u, -math.cos(ang) * r, math.sin(ang) * r))
            jobs.append((pts, lambda t: (0.088 * (1 - t) ** 0.8 + 0.02) * u))
        elif kind == "bull":
            # Out to the side, then up to a point.
            jobs.append(([q(0, 0, -0.03), q(0.15, 0.0, 0.03), q(0.29, -0.01, 0.13), q(0.36, -0.03, 0.31), q(0.32, -0.05, 0.47)], lambda t: (0.075 * (1 - t) ** 0.85 + 0.012) * u))
        elif kind == "four":
            jobs.append(([q(0, 0, -0.03), q(0.05, 0.0, 0.2), q(0.13, 0.03, 0.37)], lambda t: (0.06 * (1 - t) + 0.012) * u))
            jobs.append(([q(0.12, 0.03, -0.08), q(0.28, 0.04, -0.03), q(0.36, 0.05, -0.17), q(0.3, 0.0, -0.3)], lambda t: (0.055 * (1 - t) + 0.012) * u))
        for pts, rad in jobs:
            # A spiral is drawn through many points already: fewer rings between them.
            objs = horn_tube(S, "horn", horn, pts, rad, cls=cls, sides=sides, res=min(res, 4) if kind == "spiral" and S.detail < 1 else res, stripe=stripe)
            P["head"] += objs
            A.setdefault("horns", []).extend(objs)
            if tip:
                P["head"].append(S.sphere("horntip", tip, Vector(pts[-1]), rad(1.0) * 1.7, cls="glow", seg=12, ring=8))


# ---------------------------------------------------------------------------
# CartoonSheep: chibi proportions, cloud-lobe wool, giant glossy eyes.
# ---------------------------------------------------------------------------
def cartoon_sheep(C, S):
    P = {"head": [], "body": []}
    wool, face, horn = C["wool"], C["face"], C["horn"]
    rnd = random.Random(seed_of(C["id"]))
    legs = C.get("legs", face)
    B = V(0, 0.05, 0.84)
    # Body: a cloud of overlapping lobes, fused and softened.
    parts = [sphere("lobe", None, B, 0.6, (1.0, 1.12, 0.78))]
    for i in range(10):
        a = i / 10 * math.tau
        r = 0.34 + 0.04 * (i % 2)
        parts.append(sphere("lobe", None, B + V(math.cos(a) * 0.46, math.sin(a) * 0.55, -0.06 + 0.1 * (i % 2)), r))
    for p, r in ((V(0, -0.1, 1.2), 0.36), (V(0, 0.32, 1.12), 0.33), (V(0.3, 0.05, 1.1), 0.3), (V(-0.3, 0.05, 1.1), 0.3), (V(0, -0.52, 0.86), 0.36), (V(0, 0.74, 1.0), 0.17)):
        parts.append(sphere("lobe", None, p, r))
    body = join(parts, "wool")
    remesh(body, 0.022, 6)
    set_mat(body, S.material(wool, "wool"))
    decimate(body, 5200)
    P["body"].append(body)
    # Stubby legs and round hooves.
    legs4 = []
    for x, y in ((0.26, -0.3), (-0.26, -0.3), (0.26, 0.34), (-0.26, 0.34)):
        legs4.append(dict(pts=[V(x, y, 0.5), V(x, y, 0.12)], r=0.105))
        P["body"].append(S.cyl("leg", legs, (x, y, 0.3), 0.105, 0.36, 0.095, seg=16))
        P["body"].append(S.sphere("hoof", shade(legs, 1, 0.7), (x, y - 0.02, 0.09), 0.13, (1, 1.1, 0.75), cls="hoof", seg=18, ring=10))
    # Head: big, round, dark face; white eyes do the talking.
    H = V(0, -0.6, 1.47)
    head = S.sphere("face", face, H, 1, (0.41, 0.37, 0.38), cls="skin")
    muz = S.sphere("muzzle", C.get("muzzle") or shade(face, 0.8, 1.45), (0, -0.86, 1.34), 1, (0.24, 0.16, 0.17), cls="skin")
    nose = S.sphere("nose", "#ff8fb1", (0, -1.0, 1.395), 1, (0.075, 0.04, 0.05), cls="nose", **S.lean(18, 12))
    P["head"] += [head, muz, nose]
    smile = [V(-0.095, -0.99, 1.285), V(-0.045, -1.012, 1.255), V(0, -1.016, 1.262), V(0.045, -1.012, 1.255), V(0.095, -0.99, 1.285)]
    if C.get("mean"):
        # A villain's smirk: flat, with one corner hitched up.
        smile = [V(-0.1, -0.985, 1.262), V(-0.045, -1.01, 1.262), V(0, -1.016, 1.258), V(0.05, -1.01, 1.268), V(0.105, -0.985, 1.305)]
    P["head"].append(S.tube("mouth", "#1a1020", smile, 0.014, cls="ink", sides=8))
    for s in (-1, 1):
        P["head"].append(S.sphere("cheek", "#ff7fae", (s * 0.255, -0.87, 1.37), 0.07, (1, 0.35, 0.62), cls="skin", **S.lean(16, 10)))
    eyes = []
    for s in (-1, 1):
        ex = s * 0.155
        eyes.append(V(ex, -0.93, 1.55))
        if s in C.get("shut", ()):
            # A shut eye: a lid the colour of the face and a happy arc of lash.
            P["head"].append(S.sphere("lid", shade(face, 1, 1.12), (ex, -0.89, 1.555), 1, (0.135, 0.075, 0.165), cls="skin"))
            arc = [V(ex - 0.115, -0.925, 1.565), V(ex - 0.06, -0.958, 1.515), V(ex, -0.968, 1.5), V(ex + 0.06, -0.958, 1.515), V(ex + 0.115, -0.925, 1.565)]
            P["head"].append(S.tube("lash", "#1a1020", arc, 0.017, cls="ink", sides=8))
            continue
        P["head"].append(S.sphere("eyewhite", C.get("sclera", "#ffffff"), (ex, -0.89, 1.555), 1, (0.135, 0.075, 0.165), cls="eye"))
        P["head"].append(S.sphere("iris", C["iris"] if C["look"] != "crazy" else ("#43a8ff" if s < 0 else "#ff63b4"), (ex + s * 0.008, -0.945, 1.535), 1, (0.088, 0.03, 0.108), cls="eye", **S.lean(22, 14)))
        P["head"].append(S.sphere("pupil", "#120a1e", (ex + s * 0.01, -0.968, 1.53), 1, (0.02, 0.02, 0.088) if C.get("slit") else (0.052, 0.02, 0.068), cls="eye", **S.lean(20, 12)))
        mean = C.get("mean")
        P["head"].append(S.sphere("shine", "#ffffff", (ex + 0.032, -0.985, 1.585) if not mean else (ex + 0.03, -0.986, 1.548), 0.031 if not mean else 0.026, cls="shine", seg=12, ring=8))
        P["head"].append(S.sphere("shine", "#ffffff", (ex - 0.03, -0.982, 1.488), 0.015, cls="shine", seg=10, ring=6))
        lash = [V(ex - s * 0.12, -0.92, 1.6), V(ex - s * 0.05, -0.955, 1.705), V(ex + s * 0.06, -0.95, 1.705), V(ex + s * 0.135, -0.915, 1.64), V(ex + s * 0.17, -0.89, 1.665)]
        if not mean:
            P["head"].append(S.tube("lash", "#1a1020", lash, lambda t: 0.02 * (1 - 0.5 * t), cls="ink", sides=8))
        else:
            # A heavy lid: a shell over the eye, cut on a slant so it sits low
            # toward the nose, with a thick black brow along the cut.
            lc, lr, z0, slope = V(ex, -0.89, 1.555), V(0.149, 0.104, 0.18), 1.63, 0.42
            lid = S.sphere("lid", shade(face, 1, 1.2), lc, 1, lr, cls="skin")
            P["head"].append(cut(lid, (ex, 0, z0), (-s * slope, 0, 1)))
            brow = []
            for dx in (0.13, 0.05, -0.045, -0.122):
                x, z = ex + s * dx, z0 + slope * dx + 0.01
                front = lambda c, r: c.y - r.y * math.sqrt(max(0.04, 1 - ((x - c.x) / r.x) ** 2 - ((z - c.z) / r.z) ** 2))
                brow.append(V(x, min(front(lc, lr), front(H, V(0.41, 0.37, 0.38))) - 0.012, z))
            P["head"].append(S.tube("brow", "#15111a", brow, lambda t: 0.02 + 0.013 * t, cls="ink", sides=10))
    # Wool tuft on the head: the pilot's own curls, or the colour its look
    # names for the top ("dark curls on top"); none under a hat that covers it.
    if C.get("tuft", wool):
        tuft = join([sphere("t", None, p, r) for p, r in ((V(0, -0.6, 1.82), 0.19), (V(0.15, -0.58, 1.78), 0.14), (V(-0.15, -0.58, 1.78), 0.14), (V(0, -0.76, 1.76), 0.13), (V(0, -0.44, 1.8), 0.15))], "tuft")
        remesh(tuft, 0.018, 4)
        set_mat(tuft, S.material(C.get("tuft", wool), "wool"))
        decimate(tuft, int(1400 * min(1.0, S.detail + 0.1)))
        P["head"].append(tuft)
        if C.get("tuft2"):
            for p, r in ((V(0.08, -0.7, 1.86), 0.085), (V(-0.1, -0.56, 1.93), 0.09), (V(0.16, -0.5, 1.86), 0.08), (V(-0.17, -0.68, 1.8), 0.07)):
                P["head"].append(S.sphere("curl", C["tuft2"], p, r, cls="wool", seg=16, ring=10))
    for s in (-1, 1):
        P["head"].append(S.sphere("ear", face, (s * 0.45, -0.55, 1.5), 1, (0.21, 0.07, 0.1), (0, s * 0.45, s * 0.25), cls="skin", **S.lean(22, 12)))
        P["head"].append(S.sphere("earin", "#ff9fc0", (s * 0.46, -0.6, 1.495), 1, (0.13, 0.025, 0.055), (0, s * 0.45, s * 0.25), cls="skin", **S.lean(16, 10)))
    A = dict(H=H, hs=V(0.41, 0.37, 0.38), eyes=eyes, er=0.15, fy=-0.97, nose=V(0, -1.0, 1.395), mouth=V(0, -1.01, 1.26), crown=V(0, -0.6, 1.98), brow=V(0, -0.92, 1.7),
             ears=[V(-0.47, -0.55, 1.5), V(0.47, -0.55, 1.5)], hornb=[V(-0.26, -0.5, 1.72), V(0.26, -0.5, 1.72)], neck=V(0, -0.42, 1.22), B=B, bs=V(0.7, 0.8, 0.55),
             back=V(0, 0.55, 1.05), top=V(0, 0.05, 1.42), tail=V(0, 0.8, 1.0), body=body, headobj=head, scale=1.0, face=(H, V(0.41, 0.37, 0.38), (0, 0, 0)),
             # Where a hat sits: the rim's centre and half-widths, the dome's height, the rim's tilt (wear.py).
             hat=dict(c=V(0, -0.59, 1.72), rx=0.345, ry=0.315, h=0.235, tilt=0.0),
             # The legs, front pair first: what a trouser leg or a sleeve goes round.
             legs4=legs4)

    def ram(s, k):
        b = V(0.26, -0.5, 1.7)
        pts = [b + (V(*q) - b) * k for q in ((0.26, -0.5, 1.7), (0.4, -0.44, 1.87), (0.58, -0.32, 1.84), (0.66, -0.28, 1.64), (0.56, -0.38, 1.47), (0.46, -0.48, 1.53))]
        return (pts if s > 0 else mirror_pts(pts)), (lambda t: (0.105 * (1 - t) + 0.032 * t) * (1 + (k - 1) * 0.8))
    grow_horns(S, C, A, P, ram, 1.0, cls="horn" if C["look"] != "god" else "gold", sides=14)
    return P, A


# ---------------------------------------------------------------------------
# Hand of YHWH: an egg on stick legs, scribbled curls, dot eyes and brows.
# ---------------------------------------------------------------------------
def hand_sheep(C, S):
    P = {"head": [], "body": []}
    wool, face, horn = C["wool"], C["face"], C["horn"]
    rnd = random.Random(seed_of(C["id"], 7))
    B = V(0, 0.04, 1.06)
    body = sphere("wool", S.material(wool, "wool"), B, 1, (0.56, 0.7, 0.5), (0.12, 0, 0.04), seg=40, ring=24)
    freeze(body)
    # Bumpy fleece: rounded cells, like a child's cloud drawing.
    off = rnd.random() * 50

    def bump(co, n):
        c = co * 6.0 + V(off, 0, 0)
        return 0.05 * (abs(noise.noise(c)) * 1.6 - 0.25) + 0.015 * noise.noise(co * 14)
    subsurf(body, 1)
    displace_noise(body, fn=bump)
    jitter(body, 0.03, 1.5, off)
    decimate(body, 4200)
    P["body"].append(body)
    # Scribble curls drawn onto the wool.
    for i in range(48):
        u = rnd.uniform(-0.6, 0.95)
        a = rnd.uniform(0, math.tau)
        d = V(math.cos(a) * math.sqrt(1 - u * u) * 0.56, math.sin(a) * math.sqrt(1 - u * u) * 0.7, u * 0.5)
        if d.z < -0.25:
            continue
        ok, p, n = surface_point(body, B + d * 2.2, -d, 5)
        if not ok:
            continue
        t1 = n.cross(V(0, 0, 1) if abs(n.z) < 0.9 else V(1, 0, 0)).normalized()
        t2 = n.cross(t1)
        r = rnd.uniform(0.045, 0.08)
        pts = []
        turns = rnd.uniform(1.3, 1.9)
        for k in range(14):
            tt = k / 13
            ang = tt * turns * math.tau + rnd.random() * 0.2
            rr = r * (0.25 + 0.75 * tt)
            pts.append(p + n * 0.012 + (t1 * math.cos(ang) + t2 * math.sin(ang)) * rr)
        st = S.stroke("curl", pts, 0.012, on=body, res=2 if S.detail < 1 else None)
        if st:
            P["body"].append(st)
    # Long thin legs, a little bent, with blot hooves.
    legs4 = []
    for x, y in ((0.24, -0.34), (-0.22, -0.3), (0.21, 0.38), (-0.24, 0.36)):
        k = rnd.uniform(-0.04, 0.04)
        pts = [V(x, y, 0.75), V(x + k, y + 0.03, 0.42), V(x - k * 0.5, y, 0.1)]
        legs4.append(dict(pts=pts, r=0.042))
        P["body"].append(S.tube("leg", C.get("legs", face), pts, lambda t: 0.042 - 0.01 * t, cls="skin", sides=8))
        P["body"].append(S.sphere("hoof", shade(C.get("legs", face), 1, 0.6), (x - k * 0.5, y - 0.03, 0.055), 0.07, (1, 1.3, 0.7), cls="hoof", seg=12, ring=8))
    # Head: a long bean leaning forward.
    H = V(0, -0.72, 1.52)
    # A lighter face than the legs, so the ink features read on it.
    face_l = mix(face, "#e9dcc4", C.get("facelight", 0.42))
    head = S.sphere("face", face_l, H, 1, (0.23, 0.3, 0.22), (-0.45, 0, 0), cls="skin")
    P["head"].append(head)
    if C.get("muzzle"):
        # A muzzle of another colour: the tip of the same bean, wobble and
        # all, a hair proud of the face, so the ink of nose and mouth still
        # lies on top. (A true ellipsoid would sink into the wobbled face.)
        muz = shell(head, "muzzle", S.material(C["muzzle"], "skin"), H, 1.02)
        cut(muz, (0, -0.86, 1.42), (0, -1, -0.62))
        P["head"].append(muz)
    eyes = []
    for s in (-1, 1):
        ex = s * 0.1
        eyes.append(V(ex, -0.88, 1.63))
        # The eye lies on the face where a line from the front meets it (the
        # bean leans back, so a fixed depth would bury the eye in the head).
        ok, q, n = surface_point(head, (ex, -3, 1.632), (0, 1, 0), 6)
        if ok:
            eyes[-1] = q.copy()
        if ok and s in C.get("shut", ()):
            # A shut eye: one happy arc of ink.
            P["head"].append(S.stroke("shut", [q + V(-0.05, 0.004, 0.016) + n * 0.012, q + V(0, 0, -0.014) + n * 0.014, q + V(0.05, 0.004, 0.016) + n * 0.012], 0.022, on=head))
            continue
        if ok:
            # A lens lying on the face with the pupil painted on it: white for
            # most, coloured and glowing a little for lit eyes.
            rot = n.to_track_quat("-Y", "Z").to_euler()
            dot = sphere("eyedot", S.material(C["sclera"], "glow") if C.get("sclera") else S.material("#fffaf0", "shine"), q - n * 0.004, 1, (0.066, 0.02, 0.074), rot, seg=20, ring=12)
            pup = sphere("pupil", S.material(S.INK, "ink"), q + n * 0.011 + V(s * 0.008, 0, -0.004), 1, (0.013, 0.01, 0.052) if C.get("slit") else (0.03, 0.01, 0.03), rot, seg=14, ring=8)
            P["head"] += [dot, pup]
            if C.get("mean"):
                # A scowl, drawn the way a child draws one: the top of the
                # eye cut off on a slant, low toward the nose, and a heavy
                # brow inked along the cut.
                t = V(s * 0.9, 0, 0.44)
                t = (t - n * t.dot(n)).normalized()
                up = n.cross(t)
                up = up if up.z > 0 else -up
                p0 = q + up * 0.02
                for o in (dot, pup):
                    cut(o, p0, -up)
                lift = (0.009, 0.022, 0.022, 0.009)
                P["head"].append(S.stroke("brow", [p0 + t * u + n * lift[i] + up * 0.008 for i, u in enumerate((-0.092, -0.03, 0.035, 0.1))], 0.042, on=head))
        else:
            P["head"].append(sphere("eyedot", S.material("#fffaf0", "shine"), (ex, -0.875, 1.64), 1, (0.062, 0.035, 0.07), seg=20, ring=12))
            P["head"].append(sphere("pupil", S.material(S.INK, "ink"), (ex + s * 0.012, -0.905, 1.632), 1, (0.03, 0.03, 0.03), seg=14, ring=8))
        # A brow, raised and a bit uneven: the character is in the brows.
        bh = 1.72 + (0.02 if s > 0 else 0)
        if not C.get("mean"):
            P["head"].append(S.stroke("brow", [V(ex - s * 0.05, -0.87, bh - 0.01), V(ex, -0.885, bh + 0.02), V(ex + s * 0.055, -0.875, bh + 0.005)], 0.016, on=head))
    P["head"].append(sphere("nose", S.material(S.INK, "ink"), (0, -1.0, 1.45), 1, (0.035, 0.02, 0.022), seg=14, ring=8))
    smile = [V(-0.05, -0.99, 1.38), V(0, -1.0, 1.36), V(0.04, -0.99, 1.385)]
    if C.get("mean"):
        smile = [V(-0.055, -0.99, 1.362), V(0, -1.0, 1.366), V(0.05, -0.99, 1.395)]
    # The smile lies on the face too.
    for q in smile:
        ok, hit, _ = surface_point(head, (q.x, -3, q.z), (0, 1, 0), 6)
        if ok:
            q.y = hit.y - 0.012
    P["head"].append(S.stroke("mouth", smile, 0.012, on=head))
    # Wool tuft, scribbled: the pilot's own, or the colour its look names for
    # the top; none under a hat that covers it.
    if C.get("tuft", wool):
        tuft = sphere("tuft", S.material(C.get("tuft", wool), "wool"), (0.02, -0.66, 1.76), 1, (0.17, 0.17, 0.1), **(dict(seg=22, ring=12) if S.detail < 1 else {}))
        freeze(tuft)
        displace_noise(tuft, fn=lambda co, n: 0.03 * abs(noise.noise(co * 9)))
        P["head"].append(tuft)
        for i in range(5):
            a = i * 1.3
            c = V(0.02 + math.cos(a) * 0.07, -0.66 + math.sin(a) * 0.06, 1.82)
            P["head"].append(S.stroke("tuftcurl", [c + V(math.cos(t) * 0.035 * (0.3 + t / 6), math.sin(t) * 0.035 * (0.3 + t / 6), 0.01) for t in [k * 0.55 for k in range(12)]], 0.01, on=tuft))
        if C.get("tuft2"):
            for q, r in ((V(0.09, -0.72, 1.8), 0.055), (V(-0.06, -0.62, 1.85), 0.06), (V(0.1, -0.58, 1.82), 0.05)):
                P["head"].append(S.sphere("curl", C["tuft2"], q, r, cls="wool", seg=14, ring=8))
    # Floppy leaf ears, one up and one down.
    for s in (-1, 1):
        droop = 0.6 if s > 0 else 0.1
        P["head"].append(S.sphere("ear", face_l, (s * 0.24, -0.6, 1.66), 1, (0.17, 0.05, 0.07), (0, s * droop, s * 0.3), cls="skin", **S.lean(20, 11)))
    A = dict(H=H, hs=V(0.23, 0.3, 0.22), eyes=eyes, er=0.06, fy=min(e.y for e in eyes) - 0.012, nose=V(0, -1.0, 1.45), mouth=V(0, smile[1].y, 1.37), crown=V(0, -0.66, 1.84), brow=V(0, -0.88, 1.74),
             ears=[V(-0.26, -0.6, 1.66), V(0.26, -0.6, 1.66)], hornb=[V(-0.13, -0.58, 1.72), V(0.13, -0.58, 1.72)], neck=V(0, -0.5, 1.3), B=B, bs=V(0.6, 0.74, 0.54),
             back=V(0, 0.5, 1.3), top=V(0, 0.0, 1.56), tail=V(0, 0.74, 1.18), body=body, headobj=head, scale=0.7, face=(H, V(0.23, 0.3, 0.22), (-0.45, 0, 0)),
             # The bean leans back and its eyes sit high: a hat goes on the back of the head, tipped up at the front.
             hat=dict(c=V(0, -0.68, 1.67), rx=0.19, ry=0.19, h=0.15, tilt=-0.37), legs4=legs4)

    def ram(s, k):
        b = A["hornb"][0 if s < 0 else 1]
        pts = [b, b + V(s * 0.08, 0.02, 0.07) * k, b + V(s * 0.16, 0.08, 0.03) * k, b + V(s * 0.17, 0.05, -0.06) * k, b + V(s * 0.12, 0.0, -0.04) * k]
        return pts, (lambda t: (0.04 * (1 - t) + 0.014 * t) * (1 + (k - 1) * 0.8))
    grow_horns(S, C, A, P, ram, 0.56, sides=8)
    return P, A


# ---------------------------------------------------------------------------
# The Real Sheep: upright, half human and half sheep. Human proportions and
# posture (about six heads tall), a fleece that grows like a thick jumper over
# chest, shoulders, hips and thighs, bare sheep-skin forearms and shins, hands
# with three fingers and a thumb ending in hoof-horn nails, cloven hooves for
# feet. The head keeps the sheep's muzzle, ears and horns, but the eyes look
# forward under brows, with round irises and whites, and the mouth has lips.
# ---------------------------------------------------------------------------
def real_sheep(C, S):
    P = {"head": [], "body": []}
    wool, face, horn = C["wool"], C["face"], C["horn"]
    rnd = random.Random(seed_of(C["id"], 13))
    off = rnd.random() * 40

    def locks(co, n, amp=0.045, freq=13.0):
        # Fleece locks: rounded clumps from a cellular pattern, fine crimp.
        v = noise.voronoi(co * freq + V(off, off * 0.5, 0), distance_metric="DISTANCE", exponent=2.5)[0]
        return amp * (0.55 - v[0]) + noise.noise(co * 46.0) * 0.003 + 0.012 * noise.noise(co * 3)

    skin = C.get("legs", face)
    # Fleece: chest, belly, hips, shoulders, upper arms and thighs in one coat.
    sh = 0.25
    # The torso's shapes are kept (A["torso"]): clothes are cut to them.
    torso = [(V(0, 0.0, 1.36), V(0.27, 0.19, 0.26)),    # chest
             (V(0, 0.01, 1.13), V(0.24, 0.18, 0.2)),    # belly
             (V(0, 0.03, 0.95), V(0.23, 0.17, 0.14)),   # hips
             (V(0, 0.04, 1.5), V(0.2, 0.15, 0.12))]     # upper back
    torso += [(V(s * sh, 0.02, 1.48), V(0.12, 0.12, 0.11)) for s in (-1, 1)]    # shoulders
    thighs = [(V(s * 0.12, 0.02, 0.78), V(0.115, 0.115, 0.2)) for s in (-1, 1)]
    parts_ = [sphere("c", None, c, 1, tuple(r)) for c, r in torso + thighs]
    parts_ += [sphere("c", None, (s * 0.31, 0.02, 1.33), 1, (0.085, 0.085, 0.13)) for s in (-1, 1)]   # sleeves
    body = join(parts_, "fleece")
    remesh(body, 0.018, 4)
    displace_noise(body, fn=locks)
    mod(body, "SMOOTH", factor=0.4, iterations=1)
    apply(body)
    set_mat(body, S.material(wool, "wool"))
    decimate(body, 11000)
    P["body"].append(body)
    # Woolly ruff at the neck, like a jumper's collar.
    ruff = S.torus("ruff", wool, (0, 0.0, 1.645), 0.1, 0.07, rot=(0.12, 0, 0), cls="wool", seg=32, ring=12)
    displace_noise(ruff, fn=lambda co, n: locks(co, n, 0.018, 26.0))
    P["body"].append(ruff)
    # Arms: bare forearms from the sleeve, hands with three fingers and a thumb.
    hands, arms, shins = [], [], []
    for s in (-1, 1):
        sho, elb, wri = V(s * 0.32, 0.03, 1.32), V(s * 0.37, 0.0, 1.08), V(s * 0.39, -0.06, 0.86)
        arms.append((sho, elb, wri))
        P["body"].append(S.tube("forearm", skin, [sho, elb, wri], lambda t: 0.062 - 0.016 * t + 0.008 * math.exp(-((t - 0.3) / 0.15) ** 2), cls="skin", sides=12))
        P["body"].append(S.sphere("elbowtuft", wool, sho + V(0, 0, -0.02), 1, (0.07, 0.07, 0.05), cls="wool", seg=14, ring=8))
        palm = wri + V(s * 0.005, -0.01, -0.06)
        P["body"].append(S.sphere("palm", skin, palm, 1, (0.03, 0.05, 0.06), (0.15, 0, 0), cls="skin", seg=16, ring=10))
        for i, dy in enumerate((-0.03, 0.0, 0.03)):
            b = palm + V(s * 0.004, dy, -0.05)
            tip = b + V(s * 0.006, dy * 0.3 - 0.012, -0.075)
            P["body"].append(S.tube("finger", skin, [b, (b + tip) / 2 + V(0, -0.01, 0), tip], 0.014, cls="skin", sides=8, res=3))
            P["body"].append(S.sphere("nail", "#2a2420", tip + V(0, -0.004, -0.008), 1, (0.014, 0.015, 0.02), cls="hoof", seg=10, ring=6))
        tb = palm + V(-s * 0.01, -0.045, -0.01)
        tt = tb + V(-s * 0.012, -0.035, -0.045)
        P["body"].append(S.tube("thumb", skin, [tb, tt], 0.014, cls="skin", sides=8, res=2))
        P["body"].append(S.sphere("nail", "#2a2420", tt + V(0, -0.006, -0.006), 1, (0.013, 0.014, 0.017), cls="hoof", seg=10, ring=6))
        hands.append(palm)
    # Legs: bare shins below the fleece, cloven hooves for feet.
    for s in (-1, 1):
        kn, an = V(s * 0.125, 0.0, 0.56), V(s * 0.13, 0.03, 0.12)
        shins.append((kn, an))
        P["body"].append(S.tube("shin", skin, [kn + V(0, 0, 0.06), kn, an], lambda t: 0.068 - 0.026 * t + 0.014 * math.exp(-((t - 0.3) / 0.14) ** 2), cls="skin", sides=12))
        for t in (-1, 1):
            P["body"].append(S.cyl("hoof", "#2a2420", an + V(t * 0.026, -0.03, -0.075), 0.033, 0.1, 0.026, rot=(0.15, 0, 0), scale=(0.9, 1.55, 1), cls="hoof", seg=12))
    if C.get("tailpuff", True):
        P["body"].append(S.sphere("tail", wool, (0, 0.2, 0.92), 1, (0.06, 0.06, 0.08), cls="wool", seg=14, ring=8))
    # Neck.
    P["body"].append(S.tube("neck", skin, [V(0, 0.01, 1.55), V(0, -0.0, 1.66), V(0, -0.02, 1.76)], 0.088, cls="skin", sides=14))
    # Head: skull, shorter muzzle, soft nose; cheeks for a face that can smile.
    H = V(0, -0.03, 1.9)
    skull = [sphere("s", None, H, 1, (0.15, 0.16, 0.17)), sphere("s", None, (0, -0.15, 1.85), 1, (0.105, 0.12, 0.1)), sphere("s", None, (0, -0.245, 1.815), 1, (0.08, 0.06, 0.07)),
             sphere("s", None, (0.07, -0.11, 1.84), 1, (0.06, 0.06, 0.06)), sphere("s", None, (-0.07, -0.11, 1.84), 1, (0.06, 0.06, 0.06))]
    head = join(skull, "head")
    remesh(head, 0.008, 6)
    displace_noise(head, fn=lambda co, n: 0.0025 * noise.noise(co * 70))
    set_mat(head, S.material(face, "skin"))
    decimate(head, 4200)
    P["head"].append(head)
    if C.get("muzzle"):
        # A muzzle of another colour: the snout's own skin again, a hair
        # proud of it, from where the snout leaves the skull. (Smooth shapes
        # laid over the lumpy head let it show through in specks.)
        muz = shell(head, "muzzle", S.material(C["muzzle"], "skin"), (0, -0.16, 1.85), 1.035)
        cut(muz, (0, -0.128, 1.86), (0, -0.92, -0.39), cap=False)
        P["head"].append(muz)
    nose = V(0, -0.302, 1.83)
    for s in (-1, 1):
        P["head"].append(S.sphere("nostril", shade(face, 1, 0.4), nose + V(s * 0.026, 0.004, -0.004), 1, (0.014, 0.008, 0.01), (0, 0, s * 0.5), cls="nose", seg=10, ring=6))
    # Lips: a soft smile.
    mouth = V(0, -0.3, 1.765)
    lip = [V(-0.05, 0.03, 0.012), V(-0.025, 0.004, 0.0), V(0, 0, 0), V(0.025, 0.004, 0.0), V(0.05, 0.03, 0.012)]
    if C.get("mean"):
        # A sneer: one corner pulled down, the other hitched up.
        lip = [V(-0.052, 0.03, -0.006), V(-0.025, 0.004, 0.001), V(0, 0, 0), V(0.025, 0.004, 0.004), V(0.052, 0.03, 0.022)]
    P["head"].append(S.tube("lip", shade(face, 1.1, 0.62), [mouth + q for q in lip], 0.007, cls="skin", sides=8))
    P["head"].append(S.tube("philtrum", shade(face, 1, 0.6), [nose + V(0, 0.01, -0.03), mouth + V(0, 0.004, 0.012)], 0.004, cls="skin", sides=6, res=2))
    iris = C.get("iris") or "#8a5a1e"
    eyes = []
    for s in (-1, 1):
        e = V(s * 0.07, -0.168, 1.935)
        eyes.append(e)
        look_dir = V(s * 0.25, -1, 0).normalized()
        if s in C.get("shut", ()):
            # A shut eye: the lid drawn down, a line of lashes along its edge.
            P["head"].append(S.sphere("lid", face, e + V(0, 0.002, 0.002), 1, (0.041, 0.04, 0.036), cls="skin", seg=16, ring=10))
            P["head"].append(S.tube("lash", "#1c1612", [e + V(-s * 0.034, -0.022, -0.004), e + V(0, -0.04, -0.016), e + V(s * 0.036, -0.02, -0.002)], 0.0045, cls="wool", sides=6, res=4))
            P["head"].append(S.tube("brow", shade(wool, 1, 0.8), [e + V(-s * 0.035, -0.012, 0.042), e + V(0, -0.02, 0.05), e + V(s * 0.04, -0.005, 0.04)], 0.011, cls="wool", sides=8, res=3))
            continue
        P["head"].append(S.sphere("eyewhite", C.get("sclera", "#f4f0e8"), e, 0.036, cls="eye", seg=20, ring=12))
        q = look_dir.to_track_quat("Z", "Y").to_euler()
        P["head"].append(S.cyl("iris", iris, e + look_dir * 0.03, 0.019, 0.012, rot=q, cls="glow" if C.get("eyeglow") else "eye", seg=20))
        # A round pupil, or the upright slit of a villain.
        P["head"].append(S.cyl("pupil", "#0a0806", e + look_dir * 0.0365, 0.009, 0.004, rot=q, cls="eye", seg=14, scale=(0.42, 1.75, 1) if C.get("slit") else (1, 1, 1)))
        P["head"].append(S.sphere("glint", "#ffffff", e + look_dir * 0.035 + V(-0.008, 0, 0.01), 0.0045, cls="shine", seg=8, ring=6))
        # Upper lid and brow: the lid hides the top of the eye, the brow arches.
        if C.get("mean"):
            # A heavy lid, lower toward the nose.
            P["head"].append(S.sphere("lid", face, e + V(-s * 0.008, 0.004, 0.025), 1, (0.047, 0.041, 0.027), (0.45, -s * 0.55, 0), cls="skin", seg=16, ring=10))
        else:
            P["head"].append(S.sphere("lid", face, e + V(0, 0.006, 0.02), 1, (0.04, 0.038, 0.022), (0.45, 0, 0), cls="skin", seg=16, ring=10))
        if not C.get("mean"):
            P["head"].append(S.tube("brow", shade(wool, 1, 0.8), [e + V(-s * 0.035, -0.012, 0.042), e + V(0, -0.02, 0.054), e + V(s * 0.04, -0.005, 0.046)], 0.011, cls="wool", sides=8, res=3))
    # Forelock: a fringe of fleece over the brow, and the ears.
    # The pilot's own fleece, or the colour its look names for the top; none
    # under a hat that covers it.
    if C.get("tuft", wool):
        fl = join([sphere("f", None, (0, -0.04, 2.05), 1, (0.14, 0.13, 0.07)), sphere("f", None, (0, -0.11, 2.03), 1, (0.1, 0.07, 0.05))], "forelock")
        remesh(fl, 0.01, 2)
        displace_noise(fl, fn=lambda co, n: 0.016 * (0.5 - noise.voronoi(co * 18 + V(off, 0, 0), distance_metric="DISTANCE")[0][0]))
        set_mat(fl, S.material(C.get("tuft", wool), "wool"))
        decimate(fl, 900)
        P["head"].append(fl)
        if C.get("tuft2"):
            for q, r in ((V(0.05, -0.1, 2.075), 0.036), (V(-0.06, -0.02, 2.105), 0.04), (V(0.08, 0.02, 2.08), 0.034), (V(-0.07, -0.12, 2.05), 0.03)):
                lock = S.sphere("curl", C["tuft2"], q, r, cls="wool", seg=14, ring=8)
                displace_noise(lock, fn=lambda co, n: 0.006 * (0.5 - noise.voronoi(co * 30 + V(off, 0, 0), distance_metric="DISTANCE")[0][0]))
                P["head"].append(lock)
    for s in (-1, 1):
        P["head"].append(S.sphere("ear", face, (s * 0.19, -0.0, 1.93), 1, (0.1, 0.035, 0.03), (0.15, 0, s * -0.3), cls="skin", seg=18, ring=10))
        P["head"].append(S.sphere("earin", "#c98a86", (s * 0.2, -0.012, 1.932), 1, (0.075, 0.015, 0.016), (0.15, 0, s * -0.3), cls="skin", seg=14, ring=8))
    A = dict(H=H, hs=V(0.15, 0.2, 0.17), eyes=eyes, er=0.036, fy=-0.205, nose=nose, mouth=mouth, crown=V(0, -0.03, 2.08), brow=V(0, -0.16, 1.99),
             ears=[V(-0.21, 0, 1.93), V(0.21, 0, 1.93)], hornb=[V(-0.1, 0.0, 2.03), V(0.1, 0.0, 2.03)], neck=V(0, -0.01, 1.62), B=V(0, 0.01, 1.2), bs=V(0.27, 0.19, 0.38),
             back=V(0, 0.2, 1.38), top=V(0, 0.02, 1.62), tail=V(0, 0.2, 0.92), body=body, headobj=head, scale=0.42,
             glasses=[V(-0.07, -0.215, 1.94), V(0.07, -0.215, 1.94)], gy=-0.22, ger=0.045, hand=hands[1] + V(0, -0.03, -0.12), hands=hands, upright=True, seatz=1.36,
             face=(H, V(0.15, 0.16, 0.17), (0, 0, 0)), torso=torso, thighs=thighs, arms=arms, shins=shins)

    def ram(s, k):
        b = A["hornb"][0 if s < 0 else 1]
        # A ram's spiral: out, back, down and forward around the ear.
        pts = []
        for i in range(16):
            t = i / 15
            ang = t * 1.55 * math.tau
            r = 0.15 * k * (1 - 0.5 * t)
            pts.append(b + V(s * (0.03 + 0.17 * k * t), r * math.sin(ang) + 0.04 * t, r * (1 - math.cos(ang)) * -0.85 + 0.04))
        return pts, (lambda t: (0.05 * (1 - t) + 0.011) * (1 + (k - 1) * 0.8))
    grow_horns(S, C, A, P, ram, 0.4, cls="horn" if C["look"] != "god" else "gold", sides=16, res=6 if S.detail >= 1 else 3)
    for o in A.get("horns", []):
        # Growth rings.
        freeze(o)
        displace_noise(o, fn=lambda co, n: 0.003 * math.sin((co.x * 7 + co.y * 120 + co.z * 120)))
    # A head a little larger than life reads at game distance: grow it from
    # the neck, anchors with it.
    hk, N = 1.14, A["neck"]
    M = Matrix.Translation(N) @ Matrix.Scale(hk, 4) @ Matrix.Translation(-N)
    for o in P["head"]:
        freeze(o).data.transform(M)
    g = lambda p: N + (p - N) * hk
    for key in ("H", "nose", "mouth", "crown", "brow"):
        A[key] = g(A[key])
    for key in ("eyes", "ears", "hornb", "glasses"):
        A[key] = [g(p) for p in A[key]]
    A["face"] = (A["H"], A["face"][1] * hk, A["face"][2])
    A["hat"] = dict(c=g(V(0, -0.02, 2.002)), rx=0.15, ry=0.16, h=0.125, tilt=-0.08)
    A["hs"] = A["hs"] * hk
    A["er"], A["ger"] = A["er"] * hk, A["ger"] * hk
    A["fy"], A["gy"] = N.y + (A["fy"] - N.y) * hk, N.y + (A["gy"] - N.y) * hk
    return P, A


# ---------------------------------------------------------------------------
# Signature pieces, placed from anchors with the universe's own kit.
# ---------------------------------------------------------------------------
def on_body(A, rnd, n, zmin=0.0):
    """n points on the wool, above zmin (relative), with normals."""
    out = []
    B, bs, body = A["B"], A["bs"], A["body"]
    tries = 0
    while len(out) < n and tries < n * 20:
        tries += 1
        u = rnd.uniform(zmin, 0.95)
        a = rnd.uniform(0, math.tau)
        d = V(math.cos(a) * math.sqrt(1 - u * u), math.sin(a) * math.sqrt(1 - u * u), u)
        if d.y < -0.6:
            continue
        ok, p, nrm = surface_point(body, B + V(d.x * bs.x, d.y * bs.y, d.z * bs.z) * 2.5, -d, 6)
        if ok:
            out.append((p, nrm))
    return out


def glasses(S, A, P, frame, lens, shape="round", cls_frame="plastic"):
    k = A["scale"]
    y = A.get("gy", A["fy"] - 0.03 * k)
    eyes = A.get("glasses", A["eyes"])
    er = A.get("ger", A["er"])
    for e in eyes:
        c = V(e.x, y, e.z)
        if shape == "star":
            pts = []
            for i in range(11):
                a = math.pi / 2 + i * math.tau / 10
                r = (0.13 if i % 2 == 0 else 0.06) * k / 0.9
                pts.append(c + V(math.cos(a) * r, 0, math.sin(a) * r))
            P["head"].append(S.tube("starframe", frame, pts, 0.016 * k / 0.9 + 0.004, cls=cls_frame, sides=8, res=2))
            P["head"].append(S.sphere("lens", lens, c + V(0, 0.01, 0), 1, (0.09 * k / 0.9, 0.012, 0.09 * k / 0.9), cls="glass"))
        else:
            w = er * (1.25 if shape == "round" else 1.4)
            h = er * (0.95 if shape == "round" else 0.75)
            P["head"].append(S.sphere("lens", lens, c, 1, (w, 0.02, h), cls="plastic" if lens in ("#111111", "#14121c") else "glass"))
            P["head"].append(S.torus("rim", frame, c, 1, 0.12, rot=(math.pi / 2, 0, 0), scale=(w, h, w), cls=cls_frame))
    l, r = eyes
    P["head"].append(S.tube("bridge", frame, [V(l.x + er * 1.1, y, l.z + 0.02), V(0, y - 0.01, l.z + 0.04), V(r.x - er * 1.1, y, r.z + 0.02)], 0.014 * k + 0.004, cls=cls_frame, sides=8))
    for e in eyes:
        s = 1 if e.x > 0 else -1
        P["head"].append(S.tube("arm", frame, [V(e.x + s * er * 1.2, y, e.z + 0.02), V(e.x + s * er * 1.45, y + 0.15 * k / 0.7, e.z + 0.03), V(A["ears"][1 if s > 0 else 0].x * 0.85, A["ears"][0].y, e.z + 0.02)], 0.01 * k + 0.004, cls=cls_frame, sides=6))


def chain(S, A, P, gold="#ffcf3a", coin=True):
    k = A["scale"]
    nk = A["neck"]
    links = 18
    R = 0.34 * k / 0.9 + 0.08
    for i in range(links):
        a = i / links * math.tau
        p = nk + V(math.cos(a) * R, math.sin(a) * R * 0.9 - 0.06, -0.1 - 0.12 * max(0, -math.sin(a)))
        P["body"].append(S.torus("link", gold, p, 0.035 * k + 0.01, 0.012, rot=(0, math.pi / 2, a), cls="gold", seg=12, ring=6))
    if coin:
        c = nk + V(0, -R * 0.95 - 0.02, -0.28)
        P["body"].append(S.cyl("coin", gold, c, 0.09 * k + 0.02, 0.025, rot=(math.pi / 2, 0, 0), cls="gold", seg=24))
        star = []
        for i in range(11):
            a = math.pi / 2 + i * math.tau / 10
            rr = (0.06 if i % 2 == 0 else 0.025) * (k + 0.2)
            star.append(c + V(math.cos(a) * rr, -0.018, math.sin(a) * rr))
        P["body"].append(S.tube("coinstar", shade(gold, 1, 1.1), star, 0.008, cls="gold", sides=6, res=2))


def acc(S, A, C, P, style):
    look = C["look"]
    if look == "roster":
        import parts
        parts.build(S, A, C, P, style)
        return
    if look == "devil":
        devil(S, A, C, P, style)
        return
    rnd = random.Random(len(C["id"]) * 31)
    k = A["scale"]
    cr, br = A["crown"], A["brow"]
    if look == "god":
        glasses(S, A, P, "#ffcf3a", "#111111", "rect", "gold")
        P["head"].append(S.torus("halo", "#ffe07a", cr + V(0, 0.06, 0.1 * k + 0.05), 0.2 * k + 0.06, 0.028 * k + 0.008, rot=(-0.25, 0, 0), cls="glow"))
        chain(S, A, P)
    elif look == "party":
        tip = cr + V(0.06, 0.02, 0.5 * k + 0.1)
        base = cr + V(0, 0, -0.02)
        hat = S.cyl("hat", "#ff5fa2", (base + tip) / 2, 0.19 * k + 0.04, (tip - base).length, 0.01, rot=(0, 0.14, 0), cls="fabric", seg=24)
        P["head"].append(hat)
        for t, c in ((0.3, "#ffe04d"), (0.62, "#5fd0ff")):
            p = base + (tip - base) * t
            P["head"].append(S.torus("band", c, p, (0.19 * k + 0.04) * (1 - t) + 0.01, 0.018, rot=(0, 0.14, 0), cls="fabric"))
        P["head"].append(S.sphere("pompom", "#ffe04d", tip + V(0.01, 0, 0.03), 0.07 * k + 0.02, cls="wool"))
        for p, n in on_body(A, rnd, 16, 0.1):
            c = rnd.choice(["#ff5fa2", "#ffe04d", "#5fd0ff", "#7cf09a", "#b48cff"])
            P["body"].append(S.cyl("confetti", c, p + n * 0.01, 0.03, 0.012, rot=n.to_track_quat("Z", "Y").to_euler(), cls="plastic", seg=8))
    elif look == "crazy":
        for e in A["eyes"]:
            s = 1 if e.x > 0 else -1
            pts = [V(e.x + math.cos(t) * 0.004 * t, A["fy"] - 0.01, e.z + math.sin(t) * 0.004 * t) * 1 for t in [i * 0.6 for i in range(16)]]
            P["head"].append(S.tube("swirl", "#ffffff", pts, 0.006, cls="shine", sides=6, res=2))
        tongue = S.sphere("tongue", "#ff6f9a", A["mouth"] + V(0.03, -0.02, -0.04), 1, (0.06 * k + 0.01, 0.06 * k, 0.03), (0.4, 0, 0.3), cls="skin")
        P["head"].append(tongue)
        for i in range(7):
            a = -1.1 + i * 0.37
            b = cr + V(math.sin(a) * 0.12, rnd.uniform(-0.05, 0.05), -0.04)
            tip = b + V(math.sin(a) * 0.25, rnd.uniform(-0.06, 0.06), 0.18 + 0.06 * math.cos(a)) * (k + 0.2)
            P["head"].append(S.cyl("spike", shade(C["wool"], 3.0, 0.9, 0.1), (b + tip) / 2, 0.06 * k + 0.02, (tip - b).length, 0.005, rot=(tip - b).to_track_quat("Z", "Y").to_euler(), cls="wool", seg=10))
    elif look == "cool":
        glasses(S, A, P, "#1d1d28", "#4fb4ff", "rect")
        nk = A["neck"]
        P["body"].append(S.torus("scarf", "#c0392b", nk + V(0, 0, -0.06), 0.3 * k + 0.08, 0.07 * k + 0.02, rot=(0.25, 0, 0), cls="fabric", seg=28))
        P["body"].append(S.box("scarftail", "#c0392b", nk + V(0.14, -0.3 * k - 0.1, -0.3), (0.14 * k + 0.03, 0.04, 0.42 * k), rot=(0.15, 0, 0.12), cls="fabric"))
        P["body"].append(S.torus("collar", "#a0673e", nk + V(0, 0.1, -0.22), 0.42 * k + 0.12, 0.08 * k + 0.02, rot=(0.6, 0, 0), cls="leather", seg=28, arc=math.pi * 1.4))
    elif look == "astro":
        H = A["H"]
        rad = max(A["hs"]) * 1.45 + 0.06
        P["head"].append(S.sphere("helmet", "#cfeaff", H + V(0, -0.02, 0.04), rad, cls="bubble" if style == "hand" else "glass", seg=40, ring=24))
        P["head"].append(S.torus("helmetring", "#eef1f8", H + V(0, 0.04, -rad * 0.62), rad * 0.8, 0.05 * k + 0.012, rot=(0.25, 0, 0), cls="metal"))
        P["head"].append(S.cyl("antenna", "#eef1f8", H + V(0.12, 0.05, rad + 0.06), 0.012, 0.16))
        P["head"].append(S.sphere("antball", "#ff4f5e", H + V(0.12, 0.05, rad + 0.15), 0.035, cls="glow"))
        P["body"].append(S.box("patch", "#4f6bff", A["B"] + V(A["bs"].x * 0.92, -0.2, 0.1), (0.03, 0.16, 0.12), cls="fabric"))
    elif look == "engineer":
        H = A["H"]
        P["head"].append(S.sphere("cap", "#5b8f3a", H + V(0, 0.02, A["hs"].z * 0.35), 1, (A["hs"].x * 1.06, A["hs"].y * 1.0, A["hs"].z * 0.78), cls="leather"))
        for e in A["eyes"]:
            g = V(e.x, A["fy"] + 0.02, br.z + 0.05 * k)
            P["head"].append(S.cyl("goggle", "#7a6a55", g, A["er"] * 0.9 + 0.01, 0.06, rot=(math.pi / 2, 0, 0), cls="metal", seg=20))
            P["head"].append(S.cyl("goggleglass", "#ffb64a", g + V(0, -0.035, 0), A["er"] * 0.72 + 0.008, 0.012, rot=(math.pi / 2, 0, 0), cls="glass", seg=20))
        P["head"].append(S.torus("strap", "#3a2a1a", H + V(0, 0.0, br.z - H.z + 0.04), A["hs"].x * 1.08, 0.022, rot=(0.15, 0, 0), cls="leather", seg=30))
        P["body"].append(S.torus("belt", "#6b4a2b", A["B"] + V(0, 0, -A["bs"].z * 0.25), A["bs"].x * 0.98, 0.05, scale=(1, A["bs"].y / A["bs"].x * 0.95, 1), cls="leather", seg=36))
        w = A["B"] + V(A["bs"].x * 0.98, -0.15, -A["bs"].z * 0.3)
        P["body"].append(S.box("wrench", "#c9cdd6", w, (0.03, 0.06, 0.3), rot=(0.3, 0, 0), cls="metal"))
        P["body"].append(S.torus("wrenchhead", "#c9cdd6", w + V(0, -0.04, 0.17), 0.05, 0.018, rot=(0, math.pi / 2, 0), arc=math.pi * 1.5, cls="metal"))
    elif look == "sunny":
        glasses(S, A, P, "#ffcf2e", "#ff7a1a", "star")
        e = A["ears"][1]
        for i in range(6):
            a = i / 6 * math.tau
            P["head"].append(S.sphere("petal", "#ffffff", e + V(0.02, 0.06, 0.12) + V(0, math.cos(a) * 0.05, math.sin(a) * 0.05), 1, (0.015, 0.04, 0.025), (a, 0, 0), cls="fabric", seg=10, ring=6))
        P["head"].append(S.sphere("flowerc", "#ffcf2e", e + V(0.03, 0.06, 0.12), 0.025, cls="fabric"))
    elif look == "club":
        H = A["H"]
        R = A["hs"].x * 1.18
        P["head"].append(S.torus("band", "#6b4cff", H + V(0, 0.02, 0.02), R, 0.035 * k + 0.012, rot=(0, math.pi / 2, 0), arc=math.pi, scale=(1, 1, 1.05 * (A["hs"].z / A["hs"].x)), cls="plastic"))
        for s in (-1, 1):
            P["head"].append(S.cyl("cup", "#6b4cff", H + V(s * R, 0.02, 0), 0.13 * k + 0.03, 0.09, rot=(0, math.pi / 2, 0), cls="plastic", seg=24))
            P["head"].append(S.cyl("cuplight", "#3ef0c8", H + V(s * (R + 0.047), 0.02, 0), 0.08 * k + 0.02, 0.01, rot=(0, math.pi / 2, 0), cls="glow", seg=20))
        chain(S, A, P)
    elif look == "bonbon":
        c = A["crown"] + V(0.1, 0.02, -0.02)
        for s in (-1, 1):
            P["head"].append(S.sphere("bowloop", "#ff4f9a", c + V(s * 0.1 * (k + 0.3), 0, 0.02), 1, (0.1 * (k + 0.3), 0.04, 0.07 * (k + 0.3)), (0, s * 0.3, 0), cls="fabric"))
        P["head"].append(S.sphere("bowknot", "#ff7ab8", c + V(0, -0.01, 0.02), 0.035 * (k + 0.3) + 0.01, cls="fabric"))
        for p, n in on_body(A, rnd, 18, -0.2):
            P["body"].append(S.cyl("dot", "#ffffff", p + n * 0.008, 0.075, 0.016, rot=n.to_track_quat("Z", "Y").to_euler(), cls="wool", seg=12))
    elif look == "sleet":
        c = A["crown"]
        for i in range(7):
            a = -1.3 + i * 0.43
            b = c + V(math.sin(a) * 0.16 * (k + 0.3), math.cos(a) * 0.04, -0.03)
            h = (0.22 if i == 3 else 0.14 - abs(i - 3) * 0.015) * (k + 0.3)
            P["head"].append(S.cyl("icicle", "#bff4ff", b + V(0, 0, h / 2), 0.035 * (k + 0.3), h, 0.004, rot=(0, math.sin(a) * 0.3, 0), cls="ice", seg=6))
    elif look == "berry":
        c = A["crown"]
        P["head"].append(S.tube("stem", "#4c9a3a", [c, c + V(0.02, 0, 0.08), c + V(-0.01, 0.02, 0.16)], 0.014, cls="plastic", sides=8))
        for s in (-1, 1):
            P["head"].append(S.sphere("leaf", "#6fc24a", c + V(s * 0.07, 0.02, 0.17), 1, (0.08, 0.02, 0.035), (0, s * -0.4, 0), cls="plastic"))
        for p, n in on_body(A, rnd, 3, 0.3):
            for j in range(3):
                P["body"].append(S.sphere("berry", "#e8334f", p + n * 0.03 + V(rnd.uniform(-0.04, 0.04), rnd.uniform(-0.04, 0.04), rnd.uniform(-0.02, 0.03)), 0.04, cls="plastic", seg=14, ring=8))
    elif look == "quartz":
        spots = [(A["crown"] + V(0.12, 0, -0.06), V(0.4, 0, 1))] + [(p, n) for p, n in on_body(A, rnd, 3, 0.35)]
        for p, n in spots:
            for j in range(3):
                d = (n + V(rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), rnd.uniform(0, 0.3))).normalized()
                h = rnd.uniform(0.14, 0.26) * (k + 0.3)
                q = d.to_track_quat("Z", "Y").to_euler()
                P["head" if j == 0 and p is spots[0][0] else "body"].append(S.cyl("prism", "#b884ff", p + d * h * 0.4, 0.04 * (k + 0.4), h * 0.8, rot=q, cls="crystal", seg=6))
                P["head" if j == 0 and p is spots[0][0] else "body"].append(S.cyl("tip", "#d9b8ff", p + d * (h * 0.8 + 0.035), 0.04 * (k + 0.4), 0.07, 0.003, rot=q, cls="crystal", seg=6))
    elif look == "kip":
        b = A["back"]
        fin = [b + V(0, -0.25, 0.02), b + V(0, -0.05, 0.3), b + V(0, 0.15, 0.36), b + V(0, 0.2, 0.05)]
        P["body"].append(S.tube("fin", "#3fd6c4", fin, lambda t: 0.06 * math.sin(math.pi * t) + 0.01, cls="plastic", sides=6))
        for e in A["ears"]:
            s = 1 if e.x > 0 else -1
            P["head"].append(S.sphere("earfin", "#5be8d6", e + V(s * 0.05, 0.03, 0.03), 1, (0.12 * (k + 0.3), 0.015, 0.08 * (k + 0.3)), (0.5, 0, s * 0.4), cls="plastic"))
    elif look == "flare":
        for hb in A["hornb"]:
            s = 1 if hb.x > 0 else -1
            for i, (c, sc) in enumerate((("#ff5a1a", 1.0), ("#ffb02e", 0.7), ("#fff1a0", 0.4))):
                h = 0.34 * sc * (k + 0.3)
                P["head"].append(S.cyl("flame", c, hb + V(s * 0.05, 0.02 - 0.01 * i, h / 2), 0.08 * sc * (k + 0.3), h, 0.004, rot=(0.25, s * 0.35, 0), cls="glow", seg=12))
    elif look == "buzz":
        B, bs = A["B"], A["bs"]
        for i, dy in enumerate((-0.25, 0.08, 0.38)):
            P["body"].append(S.torus("stripe", "#2a2416", B + V(0, dy * bs.y / 0.8, 0.02), bs.x * (0.96 - abs(dy) * 0.3), 0.035, rot=(math.pi / 2, 0, 0), scale=(1, 1, bs.z / bs.x * 1.02), cls="wool", seg=36))
        for s in (-1, 1):
            P["body"].append(S.sphere("wing", "#eaf6ff", A["back"] + V(s * 0.28, -0.05, 0.25), 1, (0.32 * (k + 0.3), 0.15, 0.015), (0.3, s * -0.5, s * 0.5), cls="glass"))
            a0 = A["crown"] + V(s * 0.06, 0, -0.03)
            P["head"].append(S.tube("antenna", "#2a2416", [a0, a0 + V(s * 0.05, -0.04, 0.12), a0 + V(s * 0.1, -0.1, 0.18)], 0.01, cls="ink" if style == "hand" else "plastic", sides=6))
            P["head"].append(S.sphere("antball", "#2a2416", a0 + V(s * 0.1, -0.1, 0.19), 0.03, cls="plastic"))
    elif look == "bat":
        for e in A["ears"]:
            s = 1 if e.x > 0 else -1
            base = e + V(-s * 0.08, 0.02, 0.06)
            P["head"].append(S.cyl("batear", C["face"], base + V(s * 0.03, 0, 0.13 * (k + 0.3)), 0.11 * (k + 0.3), 0.3 * (k + 0.3), 0.005, rot=(0.1, s * 0.35, 0), scale=(1, 0.35, 1), cls="skin", seg=12))
            P["body"].append(S.sphere("batwing", "#3a2c63", A["back"] + V(s * 0.38, 0.0, 0.18), 1, (0.38 * (k + 0.3), 0.18, 0.012), (0.25, s * -0.6, s * 0.4), cls="leather"))
            P["head"].append(S.cyl("fang", "#ffffff", A["mouth"] + V(s * 0.03, -0.005, -0.02), 0.012, 0.04, 0.001, rot=(math.pi, 0, 0), cls="shine", seg=8))
    elif look == "lune":
        c = A["crown"] + V(0, -0.12 * (k + 0.3), 0.12)
        P["head"].append(S.torus("crescent", "#fff1a8", c, 0.11 * (k + 0.4), 0.035 * (k + 0.4), rot=(math.pi / 2 - 0.3, 0, 0.6), arc=math.pi * 1.2, cls="glow"))
        for i in range(3):
            p = A["crown"] + V(-0.3 + i * 0.3, 0.1, 0.25 + 0.06 * (i % 2))
            P["head"].append(S.sphere("star", "#fff6c9", p, 0.025, cls="glow", seg=8, ring=6))
    elif look == "storm":
        for hb in A["hornb"]:
            s = 1 if hb.x > 0 else -1
            z = [hb, hb + V(s * 0.1, 0, 0.12), hb + V(s * 0.04, 0, 0.17), hb + V(s * 0.16, 0, 0.32)]
            z = [p if i == 0 else hb + (p - hb) * (k + 0.3) for i, p in enumerate(z)]
            P["head"].append(S.tube("bolt", "#ee5627", z, lambda t: 0.04 * (1 - t) + 0.01, cls="glow", sides=8, res=1))
    elif look == "coral":
        for hb in A["hornb"]:
            s = 1 if hb.x > 0 else -1
            main = [hb, hb + V(s * 0.06, 0.02, 0.14), hb + V(s * 0.1, 0.06, 0.28)]
            main = [hb + (p - hb) * (k + 0.3) for p in main]
            P["head"].append(S.tube("coral", "#f84d85", main, lambda t: 0.03 * (1 - 0.6 * t), cls="plastic", sides=8))
            for t, d in ((0.45, V(s * 0.1, -0.03, 0.06)), (0.75, V(-s * 0.05, 0.03, 0.08))):
                p0 = main[0] + (main[-1] - main[0]) * t
                P["head"].append(S.tube("coralb", "#ff7aa2", [p0, p0 + d * (k + 0.3)], 0.016, cls="plastic", sides=8))
        e = A["ears"][0]
        for i in range(5):
            a = -0.8 + i * 0.4
            P["head"].append(S.box("shell", "#ffe0d0", e + V(-0.02, 0.01, 0.05) + V(math.sin(a) * 0.04, 0, math.cos(a) * 0.04), (0.02, 0.01, 0.08), rot=(0, a, 0), cls="plastic"))
    elif look == "nova":
        B = A["B"]
        P["body"].append(S.torus("orbit", "#42f9fc", B + V(0, 0, 0.1), max(A["bs"].x, A["bs"].y) * 1.25, 0.018, rot=(0.35, 0.2, 0), cls="glow", seg=64, ring=8))
        for a, c, r in ((0.6, "#ffb45a", 0.07), (3.6, "#ff6fd8", 0.05)):
            R = max(A["bs"].x, A["bs"].y) * 1.25
            p = V(math.cos(a) * R, math.sin(a) * R, 0)
            p = Euler((0.35, 0.2, 0)).to_matrix() @ p
            P["body"].append(S.sphere("planet", c, B + V(0, 0, 0.1) + p, r, cls="plastic"))
        for i in range(4):
            P["head"].append(S.sphere("spark", "#ffffff", A["crown"] + V(rnd.uniform(-0.3, 0.3), rnd.uniform(-0.1, 0.2), rnd.uniform(0.05, 0.3)), 0.018, cls="glow", seg=8, ring=6))


# ---------------------------------------------------------------------------
# Sheep Devil, the wool baron of Brimstone Mill and the villain of Lowfold's
# story (fleecefall/src/lowfold-story.js). A comic baron, nothing frightening:
# tall black horns hooked in at the tip, mean brows over yellow slit eyes, a
# black goatee, a black cape with a high gold-piped collar, a gold chain with
# a bobbin of his own red wool for a medallion, and a whip tail that ends in
# an arrowhead. The four-legged universes drape the cape over his back; The
# Real Sheep, upright, hangs it from his shoulders.
# ---------------------------------------------------------------------------
def _spread(R, passes=2):
    """Let cloth span the hollows of what it lies on: each sample takes the
    largest of its neighbours, then the grid is blurred."""
    nv, nu = len(R), len(R[0])
    at = lambda j, i: R[min(nv - 1, max(0, j))][min(nu - 1, max(0, i))]
    R = [[max(at(j + dj, i + di) for dj in (-1, 0, 1) for di in (-1, 0, 1)) for i in range(nu)] for j in range(nv)]
    for _ in range(passes):
        at = lambda j, i, R=R: R[min(nv - 1, max(0, j))][min(nu - 1, max(0, i))]
        R = [[sum(at(j + dj, i + di) for dj in (-1, 0, 1) for di in (-1, 0, 1)) / 9 for i in range(nu)] for j in range(nv)]
    return R


def _grid(R, u, v):
    """R sampled at (u, v) in 0..1, bilinear."""
    nv, nu = len(R) - 1, len(R[0]) - 1
    x, y = min(nu - 1e-6, max(0.0, u * nu)), min(nv - 1e-6, max(0.0, v * nv))
    i, j = int(x), int(y)
    a, b = x - i, y - j
    return (R[j][i] * (1 - a) + R[j][i + 1] * a) * (1 - b) + (R[j + 1][i] * (1 - a) + R[j + 1][i + 1] * a) * b


def devil(S, A, C, P, style):
    k = A["scale"]
    f = k + 0.3
    up = A.get("upright", False)
    black, brim, gold = "#15111a", "#b3261e", "#ffcf3d"
    head, body = P["head"], P["body"]
    H, hs, nk, B, bs, wool = A["H"], A["hs"], A["neck"], A["B"], A["bs"], A["body"]
    er = A["er"]
    faces = [o for o in head if o is not None]

    # Horns: up and out, then hooked in at the tip.
    for s in (-1, 1):
        b = A["hornb"][0 if s < 0 else 1]
        path = [V(0, 0, -0.04), V(s * 0.06, 0.0, 0.1), V(s * 0.15, 0.01, 0.22), V(s * 0.2, 0.02, 0.36), V(s * 0.17, 0.025, 0.47), V(s * 0.085, 0.03, 0.52)]
        horn = S.tube("horn", black, [b + q * f for q in path], lambda t: (0.076 * (1 - t) ** 0.8 + 0.007) * f, cls="horn", sides=14, res=6)
        if style == "real":
            # Growth rings.
            displace_noise(horn, fn=lambda co, n: 0.0022 * math.sin(co.z * 170))
        head.append(horn)

    # Mean brows: from high at the temple down to the bridge of the nose,
    # across the top of each eye.
    # (CartoonSheep and Hand of YHWH draw theirs with the eyes, in the
    # builders; The Real Sheep grows them here, of black wool.)
    shape, wide = ((1.25, 1.1), (0.15, 0.86), (-0.95, 0.4)), 0.0145
    for e in A["eyes"] if style == "real" else ():
        s = 1 if e.x > 0 else -1
        pts = []
        for dx, dz in shape:
            x, z = e.x + s * dx * er, e.z + dz * er
            hit, _ = hit_any(faces, (x, H.y - 3, z), (0, 1, 0), 6)
            pts.append(V(x, (hit.y if hit else A["fy"]) - wide * 0.35, z))
        head.append(S.tube("brow", black, pts, lambda t: wide * (0.62 + 0.38 * t), cls="wool", sides=8, res=4))

    # The goatee: a black tuft under the chin, combed to a point that curls
    # forward.
    hit, _ = hit_any(faces, A["mouth"] + V(0, 0.065 * f, -1.0), (0, 0, 1), 3)
    chin = hit if hit else A["mouth"] + V(0, 0.065 * f, -0.07 * f)
    g = 0.21 * f
    path = [chin + V(0, 0.01 * f, 0.03 * f), chin + V(0, 0.02 * g, -0.3 * g), chin + V(0, 0.0, -0.64 * g), chin + V(0, -0.2 * g, -0.95 * g), chin + V(0, -0.46 * g, -1.06 * g)]
    beard = S.tube("goatee", black, path, lambda t: (0.003 + 0.05 * (1 - t) ** 0.75 * (0.72 + 0.28 * min(1.0, t / 0.22))) * f, cls="wool", sides=12, res=6)
    if style == "real":
        freeze(beard)
        displace_noise(beard, fn=lambda co, n: 0.0045 * noise.noise(co * 60) + 0.002 * math.sin(co.x * 260))
    head.append(beard)

    over = []
    if up:
        # ---- upright: the cape hangs from the shoulders to the calves --------
        ax = V(0, 0.02, 0)
        z_top, z_hem, pmax = 1.6, 0.4, math.radians(80)
        nu, nv = 26, 20
        R = []
        for j in range(nv + 1):
            v = j / nv
            z = z_top + (z_hem - z_top) * v
            row = []
            for i in range(nu + 1):
                ph = (i / nu - 0.5) * 2 * pmax
                d = V(math.sin(ph), math.cos(ph), 0)
                ok, q, _ = surface_point(wool, ax + V(0, 0, z) + d * 3, -d, 6)
                on = ((q - ax - V(0, 0, z)).length + 0.03) if ok else 0.0
                # Where it hangs free: an ellipse that widens toward the hem.
                a, b = 0.33 + 0.2 * v, 0.25 + 0.18 * v
                free = a * b / math.sqrt((b * math.sin(ph)) ** 2 + (a * math.cos(ph)) ** 2)
                row.append(max(on, free))
            R.append(row)
        R = _spread(R)

        def cape(u, v):
            ph = (u - 0.5) * 2 * pmax
            if v < 0.04:
                # The yoke: gathered in under the collar.
                return ax + V(math.sin(ph) * 0.165, math.cos(ph) * 0.165, z_top + 0.045)
            vv = (v - 0.04) / 0.96
            r = _grid(R, u, vv) * (1 + 0.05 * vv * math.sin(ph * 9 + 1.3))
            return ax + V(math.sin(ph) * r, math.cos(ph) * r, z_top + (z_hem - z_top) * vv + 0.012 * math.sin(ph * 9 + 1.3) * vv)
        sheet_ = S.sheet("cape", black, cape, nu * 2, nv * 2, 0.014)
        body.append(sheet_)
        over.append(sheet_)
        # The high collar: tall behind the head, lower at the sides (under the
        # ears), flaring out as it rises.
        cmax, r0, tall = math.radians(98), 0.186, (H.z + hs.z * 0.3) - z_top

        def collar(u, v):
            ph = (u - 0.5) * 2 * cmax
            h = tall * (0.6 + 0.4 * math.cos(ph * 0.92)) * v
            r = r0 + 0.34 * h
            return V(nk.x, nk.y + 0.03, z_top - 0.02) + V(math.sin(ph) * r, math.cos(ph) * r, h)
        body.append(S.sheet("collar", black, collar, 28, 8, 0.012))
        body.append(S.tube("piping", gold, [collar(i / 28, 1.0) + V(0, 0, 0.004) for i in range(29)], 0.008, cls="gold", sides=8, res=2))
        tail = [V(0, 0.2, 0.94), V(0, 0.3, 0.62), V(0.12, 0.47, 0.4), V(0.31, 0.5, 0.4), V(0.44, 0.44, 0.58), V(0.47, 0.37, 0.8)]
    else:
        # ---- four legs: the cape lies over the back and hangs off the rump ---
        tmax = 1.5
        y0, y1 = B.y - bs.y * 0.42, B.y + bs.y * 1.02
        nu, nv = 22, 16
        R, last = [], None
        for j in range(nv + 1):
            y = y0 + (y1 - y0) * j / nv
            row = []
            for i in range(nu + 1):
                th = (i / nu - 0.5) * 2 * tmax
                d = V(math.sin(th), 0, math.cos(th))
                ok, q, _ = surface_point(wool, V(0, y, B.z) + d * 3, -d, 6)
                row.append((q - V(0, y, B.z)).length if ok else 0.0)
            # Past the rump the cloth keeps most of its width and falls.
            if last:
                row = [max(r, l * 0.93) for r, l in zip(row, last)]
            R.append(row)
            last = row
        R = _spread(R)
        off = 0.03 + 0.012 * k

        def cape(u, v):
            th = (u - 0.5) * 2 * tmax
            y = y0 + (y1 - y0) * v
            fall = bs.z * 0.55 * max(0.0, (v - 0.72) / 0.28) ** 2
            r = (_grid(R, u, v) + off) * (1 + 0.035 * math.sin(th * 7) * abs(th) / tmax)
            return V(math.sin(th) * r, y + 0.05 * bs.y * max(0.0, (v - 0.72) / 0.28), B.z + math.cos(th) * r - fall)
        sheet_ = S.sheet("cape", black, cape, nu * 2, nv * 2, 0.018 * f)
        body.append(sheet_)
        over.append(sheet_)
        # The high collar: a fan standing behind the head.
        amax, r0, tall = math.radians(116), max(hs.x, hs.z) * 0.8, 0.2 * f
        yb = H.y + hs.y * 0.55

        def collar(u, v):
            a = (u - 0.5) * 2 * amax
            r = r0 + tall * v * (0.6 + 0.4 * math.cos(a / amax * math.pi / 2))
            return V(math.sin(a) * r, yb + 0.16 * f * v + 0.04 * f * (1 - math.cos(a)), H.z - hs.z * 0.1 + math.cos(a) * r)
        body.append(S.sheet("collar", black, collar, 28, 6, 0.016 * f))
        body.append(S.tube("piping", gold, [collar(i / 28, 1.0) for i in range(29)], 0.011 * f, cls="gold", sides=8, res=2))
        t = A["tail"]
        tail = [t + V(0, 0.02, -0.05), t + V(0, 0.26, -0.12) * f, t + V(0.06, 0.46, 0.05) * f, t + V(0.12, 0.52, 0.32) * f, t + V(0.1, 0.42, 0.56) * f]
    A["over"] = over

    # The whip tail and its arrowhead: a part of its own, pivoted where it
    # leaves the body, so the game can swish it.
    whip = S.tube("tail", C["face"], tail, lambda u: (0.03 - 0.012 * u) * (f if not up else 0.8), cls="skin", sides=10)
    aim = (tail[-1] - tail[-2]).normalized()
    tip = 0.19 * f if not up else 0.15
    arrow = S.cyl("arrow", brim, tail[-1] + aim * tip * 0.42, tip * 0.48, tip, 0.003, rot=aim.to_track_quat("Z", "Y").to_euler(), scale=(1, 0.42, 1), cls="plastic", seg=16)
    P.setdefault("parts", {})["Tail"] = dict(objs=[whip, arrow], pivot=tail[0].copy())

    # The gold chain, with a bobbin of his own red wool for a medallion.
    chain(S, A, P, gold=gold, coin=False)
    m = 0.085 * k + 0.02
    c = nk + V(0, -(0.34 * k / 0.9 + 0.08) * 0.95 - 0.02, -0.28)
    hit, _ = hit_any([wool], (0, c.y - 3, c.z), (0, 1, 0), 6)
    if hit:
        # Hung just proud of the fleece, not sunk in it.
        c.y = min(c.y, hit.y - m * 0.8)
    for s in (-1, 1):
        body.append(S.cyl("bobbin", gold, c + V(s * m * 0.72, 0, 0), m * 0.92, m * 0.24, rot=(0, math.pi / 2, 0), cls="gold", seg=24))
    body.append(S.cyl("bobbinwool", C["wool"], c, m * 0.62, m * 1.3, rot=(0, math.pi / 2, 0), cls="wool", seg=20))


BUILDERS = {"cartoon": (cartoon_sheep, CartoonKit), "hand": (hand_sheep, HandKit), "real": (real_sheep, RealKit)}


def build(style, sid):
    """Build one pilot; returns (root, body_obj, head_obj, pack seat). A part
    the game moves on its own (P["parts"], a tail to swish) becomes one more
    node under the root, <Node>_<Part>, pivoted where it joins the body."""
    C = BY_ID[sid]
    fn, Kit = BUILDERS[style]
    S = Kit(seed=len(sid) * 17 + 3)
    S.keep = {c.lower() for c in C.get("keep", ())}
    S.rich = True
    S.detail = C.get("detail", 1.0)
    P, A = fn(C, S)
    acc(S, A, C, P, style)
    # The pack seat, from the wool alone (accessories don't count): the back's
    # surface at seat height, from behind, sunk a little into the wool.
    z = A.get("seatz") or {"cartoon": 1.02, "hand": 1.2, "real": 1.18}[style]
    hit, _ = hit_any([A["body"]] + A.get("over", []), (0, 6, z), (0, -1, 0), 12)
    y = hit.y if hit else A["B"].y + A["bs"].y * 0.8
    A["seat"] = [0.0, round(z, 3), round(-(y - {"cartoon": 0.12, "hand": 0.08, "real": 0.1}[style]), 3)]
    N = C["node"]
    if os.environ.get("FF_TRIS"):
        # What each kind of piece costs, before they are joined.
        for part in ("head", "body"):
            by = {}
            for o in P[part]:
                if o is not None:
                    k = o.name.split(".")[0]
                    by[k] = by.get(k, 0) + tris(o)
            print("[parts]", sid, style, part, sum(by.values()), " ".join(f"{k}:{v}" for k, v in sorted(by.items(), key=lambda kv: -kv[1])), flush=True)
    body = join([o for o in P["body"] if o], N + "_Body")
    head = join([o for o in P["head"] if o], N + "_Head")
    root = empty(N)
    body.parent = root
    # The head node sits at the neck pivot so the game can nod it.
    piv = A["neck"]
    head.data.transform(Matrix.Translation(-piv))
    head.location = piv
    head.parent = root
    for name, part in P.get("parts", {}).items():
        o = join([q for q in part["objs"] if q], N + "_" + name)
        o.data.transform(Matrix.Translation(-part["pivot"]))
        o.location = part["pivot"]
        o.parent = root
    return root, body, head, A["seat"]


def pack_seat(body):
    """Where the pack's face meets the back: the deepest back point between
    z 0.85 and 1.45 (|x| < 0.3), moved 0.16 forward (README convention).
    Returned in GLB axes (x, y up, z forward)."""
    best = None
    mw = world_matrix(body)
    for v in body.data.vertices:
        p = mw @ v.co
        if 0.85 <= p.z <= 1.45 and abs(p.x) < 0.3:
            if best is None or p.y > best.y:
                best = p
    if best is None:
        return [0, 1.18, -0.5]
    # Blender (x, y, z) -> glTF (x, z, -y)
    return [0.0, round(best.z, 3), round(-(best.y - 0.16), 3)]
