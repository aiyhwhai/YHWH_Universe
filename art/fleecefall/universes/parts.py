# The eighty new pilots (21 to 100) are dressed from their roster text: the
# "traits to keep in every art style" in /mnt/project-files/characters
# (pilots.json, copied here). Each clause of a pilot's look ("a blue knitted
# beanie with an orange pompom", "mirrored goggles", "a red tennis racket")
# names one signature piece and its colour; the piece is built with the
# universe's own kit, so the same Frost is a chibi in CartoonSheep, a sketch
# in Hand of YHWH and a real ram in The Real Sheep, wearing the same things.
#
# The first twenty pilots keep their hand-written pieces in sheep.acc().
import math, random, re, json, os
from mathutils import Vector, Euler
from common import *

V = lambda *a: Vector(a)
HERE = os.path.dirname(os.path.abspath(__file__))

COLOURS = {
    "red": "#e5302a", "crimson": "#c41e3a", "ruby": "#c0163a", "maroon": "#7a1f33", "rose": "#e8577d", "pink": "#ff6fae",
    "magenta": "#e0309a", "coral": "#ff7a6b", "peach": "#ffbf98", "orange": "#ff8a1f", "rust": "#c4561f", "amber": "#ffb020",
    "ginger": "#d8742a", "caramel": "#c98a4a", "yellow": "#ffd23f", "gold": "#ffc83a", "golden": "#ffc83a", "bronze": "#c0803a",
    "lime": "#a8e63a", "green": "#3fae5a", "olive": "#7d8a3a", "mint": "#9ee6c0", "teal": "#1fb0a0", "turquoise": "#30d0c8",
    "cyan": "#3fd7ff", "sky": "#7ec8ff", "blue": "#2f6bff", "navy": "#1d2a6b", "indigo": "#3b2f8a", "purple": "#7a3fd0",
    "violet": "#8a4fe0", "lilac": "#c8a8f0", "lavender": "#c9b8f0", "plum": "#5a2a5f", "brown": "#7a4a2a", "chocolate": "#5a3420",
    "auburn": "#9a3f22", "tan": "#d8b088", "cream": "#fff1dd", "white": "#f6f4f0", "pearl": "#f2ece2", "silver": "#c9ced8",
    "chrome": "#d8dde6", "grey": "#9a98a0", "gray": "#9a98a0", "black": "#25222b", "dark": "#2e2730", "ice": "#cfefff",
    "rainbow": "rainbow", "sand": "#e6cf9a", "cherry": "#d8203a", "starry": "#2a2a6a", "galaxy": "#2a1f5a",
}
RAINBOW = ["#ff4f5e", "#ffb02e", "#ffe04d", "#5fd07a", "#4fa8ff", "#9a6bff"]


def pilots():
    p = os.path.join(HERE, "pilots.json")
    return json.load(open(p))["pilots"] if os.path.exists(p) else []


def node_name(name, used):
    n = re.sub(r"[^A-Za-z0-9]", "", name.title()) or "Pilot"
    base, i = n, 2
    while n in used:
        n = base + str(i)
        i += 1
    used.add(n)
    return n


def cast_entries(existing_nodes):
    """Cast entries (cast.py's shape) for the roster's new pilots."""
    used = set(existing_nodes)
    out = []
    for p in pilots():
        look = p["look"].lower()
        iris = None
        m = re.search(r"(\w+)[ -]eyes", look)
        if m and m.group(1) in COLOURS and COLOURS[m.group(1)] != "rainbow":
            iris = COLOURS[m.group(1)]
        wool = p["wool"]
        out.append(dict(id=p["id"], node=node_name(p["name"], used), name=p["name"], wool=wool, face=p["face"],
                        horn=horn_colour(look, p["horn"]), iris=iris or p["horn"], look="roster", roster=p,
                        horns=not re.search(r"\blamb\b|no horns|hornless", look)))
    return out


def horn_colour(look, accent):
    m = re.search(r"((?:\w+[ -]){0,3})horns", look)
    if m:
        for w in reversed(re.findall(r"[a-z]+", m.group(1))):
            if w in COLOURS and COLOURS[w] != "rainbow":
                return COLOURS[w]
    return "#e9c79b"


# Keyword -> piece, in priority order within a clause.
PIECES = [
    ("bubble tea", "cup"), ("trophy", "trophy"), ("umbrella", "umbrella"), ("antlers", "antlers"), ("starfish", "starfish"),
    ("spectacles", "shades"), ("pogo stick", "stick"), ("brush", "stick"), ("spellbook", "scroll"), ("hull", "board"),
    ("car", "board"), ("thrusters", "fins"), ("confetti", "sprinkles"), ("pinecone", "spots"), ("circuit", "spots"),
    ("patches", "spots"), ("patched", "spots"), ("mushrooms", "spots"), ("leaves", "leaves"), ("fern", "leaves"),
    ("seaweed", "leaves"), ("kimono", "top"), ("tracksuit", "top"), ("wingsuit", "top"), ("robes", "top"), ("trousers", "top"),
    ("bubble helmet", "bubble"), ("glass bubble", "bubble"), ("soap bubble", "bubble"), ("helmet", "helmet"),
    ("top hat", "tophat"), ("bucket hat", "bucket"), ("trapper", "beanie"), ("beanie", "beanie"), ("flight cap", "flightcap"),
    ("visor", "visor"), ("cap", "cap"), ("crown", "crown"), ("tiara", "crown"), ("hood", "hood"), ("headband", "headband"),
    ("bandana", "headband"), ("headphones", "headphones"), ("headset", "headphones"), ("halo", "halo"), ("hat", "tophat"),
    ("antennae", "antennae"), ("antenna", "antennae"),
    ("goggles", "goggles"), ("sunglasses", "shades"), ("shades", "shades"), ("glasses", "shades"), ("monocle", "monocle"),
    ("mask", "mask"),
    ("bow tie", "bowtie"), ("scarf", "scarf"), ("neckerchief", "scarf"), ("cravat", "bowtie"), ("tie", "bowtie"),
    ("necklace", "chain"), ("chain", "chain"), ("pearls", "chain"), ("collar", "collar"), ("bell", "bell"),
    ("cape", "cape"), ("cloak", "cape"), ("wings", "wings"), ("satchel", "satchel"), ("backpack", "satchel"), ("bag", "satchel"),
    ("sash", "sash"), ("belt", "sash"),
    ("jacket", "top"), ("hoodie", "top"), ("jersey", "top"), ("suit", "top"), ("coat", "top"), ("waistcoat", "top"),
    ("polo", "top"), ("vest", "top"), ("dress", "top"), ("overalls", "top"), ("gi", "top"), ("robe", "top"), ("shirt", "top"),
    ("apron", "top"), ("tailcoat", "top"),
    ("surfboard", "board"), ("snowboard", "board"), ("skateboard", "board"), ("board", "board"),
    ("racket", "racket"), ("cue", "stick"), ("baton", "stick"), ("staff", "stick"), ("wand", "stick"), ("sword", "stick"),
    ("guitar", "guitar"), ("lyre", "lyre"), ("microphone", "mic"), ("flag", "flag"),
    ("orb", "orb"), ("fireball", "orb"), ("lantern", "orb"), ("coin", "coin"), ("lollipop", "lolly"), ("lolly", "lolly"),
    ("scroll", "scroll"), ("tablet", "scroll"), ("book", "scroll"),
    ("beard", "beard"), ("moustache", "moustache"), ("topknot", "tuft"), ("quiff", "tuft"), ("bun", "tuft"), ("mohawk", "mohawk"),
    ("mane", "mane"), ("braid", "braid"),
    ("hibiscus", "flower"), ("blossom", "flower"), ("flower", "flower"), ("rose", "flower"), ("lily", "flower"),
    ("bow", "bow"), ("ribbon", "bow"),
    ("swirl", "sparks"), ("bubbles", "sparks"), ("aura", "sparks"), ("sparkles", "sparks"), ("stars", "sparks"), ("aurora", "sparks"), ("constellation", "sparks"),
    ("sprinkles", "sprinkles"), ("spots", "spots"), ("freckles", "freckles"),
    ("tail", "tail"), ("fins", "fins"),
]


def read_look(text, accent):
    """[(piece, colour, clause)] from a roster look, at most one per clause."""
    out, seen = [], set()
    for clause in re.split(r",|;| with | and (?=a |an )| riding | holding | in one ", text.lower()):
        words = re.findall(r"[a-z]+", clause)
        piece = None
        for kw, pc in PIECES:
            kws = kw.split()
            if any(words[i:i + len(kws)] == kws for i in range(len(words))):
                piece = pc
                break
        if not piece or (piece in seen and piece not in ("sparks",)):
            continue
        seen.add(piece)
        col = None
        for w in words:
            if w in COLOURS:
                col = COLOURS[w]
                break
        out.append((piece, col or accent, clause.strip()))
    return out


def build(S, A, C, P, style):
    p = C["roster"]
    rnd = random.Random(sum(map(ord, p["id"])))
    k = A["scale"]
    H, hs, cr = A["H"], A["hs"], A["crown"]
    nk, B, bs = A["neck"], A["B"], A["bs"]
    acc = p["horn"]
    parts = read_look(p["look"], acc)
    if p.get("extra") and p["extra"] not in [q for q, _, _ in parts]:
        parts.append(({"sunglasses": "shades", "coat": "top"}.get(p["extra"], p["extra"]), acc, p["extra"]))
    head, body = P["head"], P["body"]
    top_z = H.z + hs.z  # top of the head
    hat_on = False
    side = A.get("hand") or A["B"] + V(bs.x * 0.95, -bs.y * 0.35, -bs.z * 0.15)  # where a held prop sits

    def col(c, i=0):
        return RAINBOW[i % len(RAINBOW)] if c == "rainbow" else c

    for piece, c, clause in parts:
        c0 = col(c)
        if piece == "bubble":
            rad = max(hs) * 1.45 + 0.06
            head.append(S.sphere("bubble", "#cfeaff", H + V(0, -0.02, 0.04), rad, cls="glass", seg=40, ring=24))
            head.append(S.torus("bubblering", "#eef1f8", H + V(0, 0.04, -rad * 0.62), rad * 0.8, 0.05 * k + 0.012, rot=(0.25, 0, 0), cls="metal"))
            hat_on = True
        elif piece == "helmet":
            head.append(S.sphere("helmet", c0, H + V(0, 0.04, hs.z * 0.25), 1, (hs.x * 1.12, hs.y * 1.08, hs.z * 0.95), cls="paint"))
            head.append(S.box("helmetstripe", "#ffffff" if c0 != "#f6f4f0" else "#e5302a", H + V(0, 0.04, hs.z * 1.1), (0.06, hs.y * 1.6, 0.05), cls="paint"))
            hat_on = True
        elif piece in ("cap", "flightcap", "beanie", "bucket", "visor"):
            dome = piece != "visor"
            if dome:
                head.append(S.sphere(piece, c0, H + V(0, 0.03, hs.z * 0.42), 1, (hs.x * 1.05, hs.y * 1.02, hs.z * 0.72), cls="fabric"))
            if piece in ("cap", "visor"):
                head.append(S.cyl("brim", col(c, 1) if c == "rainbow" else shade(c0, 1, 0.85), H + V(0, -hs.y * 0.95, hs.z * 0.45), hs.x * 0.75, 0.03, rot=(1.35, 0, 0), scale=(1, 0.7, 1), cls="fabric", seg=24))
                if piece == "visor":
                    head.append(S.torus("visorband", c0, H + V(0, 0, hs.z * 0.45), hs.x * 1.02, 0.035, scale=(1, hs.y / hs.x, 1), cls="fabric"))
            if piece == "bucket":
                head.append(S.cyl("brim", c0, H + V(0, 0.03, hs.z * 0.5), hs.x * 1.35, 0.03, scale=(1, hs.y / hs.x, 1), cls="fabric", seg=32))
            if piece == "flightcap" or "trapper" in clause:
                for e in A["ears"]:
                    s = 1 if e.x > 0 else -1
                    head.append(S.sphere("flap", c0, e + V(-s * 0.04, 0.02, -0.08), 1, (0.05, 0.12, 0.16), cls="fabric"))
            if "pompom" in clause or piece == "beanie":
                pc = c0
                m = re.search(r"(\w+) pompom", clause)
                if m and m.group(1) in COLOURS:
                    pc = col(COLOURS[m.group(1)])
                head.append(S.sphere("pompom", pc, H + V(0, 0.03, hs.z * 1.15), 0.08 * k + 0.03, cls="wool"))
            hat_on = True
        elif piece == "tophat":
            h = 0.32 * (k + 0.3)
            base = H + V(0.04, 0.02, hs.z * 0.85)
            head.append(S.cyl("hatbrim", c0, base, hs.x * 0.75, 0.025, cls="fabric", seg=28))
            head.append(S.cyl("hat", c0, base + V(0, 0, h / 2), hs.x * 0.48, h, cls="fabric", seg=28))
            head.append(S.cyl("hatband", "#ffffff" if c0 in ("#25222b", "#2e2730") else "#25222b", base + V(0, 0, 0.05), hs.x * 0.49, 0.05, cls="fabric", seg=28))
            hat_on = True
        elif piece == "crown":
            ring = H + V(0, 0.02, hs.z * 0.92)
            head.append(S.cyl("crown", c0, ring + V(0, 0, 0.06), hs.x * 0.55, 0.12, cls="gold" if c0 in ("#ffc83a",) else "metal", seg=24))
            for i in range(6):
                a = i / 6 * math.tau
                head.append(S.cyl("crownpt", c0, ring + V(math.cos(a) * hs.x * 0.55, math.sin(a) * hs.x * 0.55, 0.16), 0.035, 0.12, 0.004, cls="gold", seg=8))
            gem = re.search(r"(\w+) gem", clause)
            head.append(S.sphere("gem", COLOURS.get(gem.group(1), "#30d0c8") if gem else "#e5302a", ring + V(0, -hs.x * 0.56, 0.08), 0.045, cls="crystal"))
            hat_on = True
        elif piece == "hood":
            head.append(S.sphere("hood", c0, H + V(0, 0.1, 0.02), 1, (hs.x * 1.25, hs.y * 1.15, hs.z * 1.2), cls="fabric"))
            hat_on = True
        elif piece == "headband":
            head.append(S.torus("headband", c0, H + V(0, 0, hs.z * 0.5), hs.x * 1.02, 0.04 * k + 0.012, scale=(1, hs.y / hs.x, 1), cls="fabric"))
        elif piece == "headphones":
            R = hs.x * 1.15
            head.append(S.torus("phoneband", c0, H + V(0, 0.02, 0.02), R, 0.03 * k + 0.012, rot=(0, math.pi / 2, 0), arc=math.pi, scale=(1, 1, hs.z / hs.x * 1.05), cls="plastic"))
            for s in (-1, 1):
                head.append(S.cyl("cup", shade(c0, 1, 0.8), H + V(s * R, 0.02, 0), 0.12 * k + 0.03, 0.09, rot=(0, math.pi / 2, 0), cls="plastic", seg=24))
        elif piece == "halo":
            head.append(S.torus("halo", "#ffe07a", cr + V(0, 0.06, 0.1 * k + 0.05), 0.2 * k + 0.06, 0.028 * k + 0.008, rot=(-0.25, 0, 0), cls="glow"))
        elif piece == "antennae":
            for s in (-1, 1):
                a0 = cr + V(s * 0.06, 0, -0.03)
                head.append(S.tube("antenna", "#2a2416", [a0, a0 + V(s * 0.05, -0.04, 0.12), a0 + V(s * 0.1, -0.1, 0.18)], 0.01, cls="ink" if style == "hand" else "plastic", sides=6))
                head.append(S.sphere("antball", c0, a0 + V(s * 0.1, -0.1, 0.19), 0.035, cls="glow"))
        elif piece in ("goggles",):
            from sheep import glasses
            glasses(S, A, P, "#5a4a3a" if "mirror" not in clause else "#c9ced8", c0 if c0 != "#e9c79b" else "#ffb64a", "round", "metal")
        elif piece == "shades":
            from sheep import glasses
            heart = "heart" in clause
            star = "star" in clause
            specs = "spectacles" in clause or "round" in clause
            glasses(S, A, P, c0 if c0 not in ("#25222b",) and not specs else ("#c0803a" if specs else "#1d1d28"), "#14121c" if not (heart or specs) else ("#ff5c9a" if heart else "#e8f4ff"), "star" if star else ("round" if heart or specs else "rect"))
        elif piece == "monocle":
            e = A["eyes"][1]
            y = A.get("gy", A["fy"] - 0.03 * k)
            head.append(S.torus("monocle", "#ffc83a", V(e.x, y, e.z), A["er"] * 1.2, 0.012 * (k + 0.4), rot=(math.pi / 2, 0, 0), cls="gold"))
            head.append(S.tube("monochain", "#ffc83a", [V(e.x + A["er"], y, e.z - A["er"]), V(e.x + 0.1, y + 0.05, e.z - 0.3), nk + V(0.2, -0.1, -0.1)], 0.006, cls="gold", sides=6))
        elif piece == "mask":
            head.append(S.torus("mask", c0, H + V(0, 0, (A["eyes"][0].z - H.z)), hs.x * 1.03, 0.07 * k + 0.02, scale=(1, hs.y / hs.x, 0.8), cls="fabric"))
        elif piece == "scarf":
            head_s = S.torus("scarf", c0, nk + V(0, 0, -0.06), 0.3 * k + 0.08, 0.07 * k + 0.02, rot=(0.25, 0, 0), cls="fabric", seg=28)
            body.append(head_s)
            body.append(S.box("scarftail", c0, nk + V(0.14, -0.3 * k - 0.1, -0.3), (0.14 * k + 0.03, 0.04, 0.42 * k), rot=(0.15, 0, 0.12), cls="fabric"))
        elif piece == "bowtie":
            at = nk + V(0, -0.32 * k - 0.08, -0.1)
            for s in (-1, 1):
                body.append(S.sphere("bowtie", c0, at + V(s * 0.07, 0, 0), 1, (0.08, 0.03, 0.05), (0, s * 0.3, 0), cls="fabric"))
            body.append(S.sphere("bowknot", shade(c0, 1, 0.8), at, 0.03, cls="fabric"))
        elif piece == "chain":
            from sheep import chain
            chain(S, A, P, gold="#f2ece2" if "pearl" in clause else "#ffcf3a", coin=False)
        elif piece == "collar":
            body.append(S.torus("collar", c0, nk + V(0, 0, -0.08), 0.3 * k + 0.1, 0.045, rot=(0.25, 0, 0), cls="leather", seg=28))
        elif piece == "bell":
            body.append(S.sphere("bell", "#ffc83a", nk + V(0, -0.34 * k - 0.1, -0.2), 0.06 * k + 0.02, cls="gold"))
        elif piece == "cape":
            back = A["back"]
            body.append(S.sphere("cape", c0, back + V(0, 0.12, 0.02), 1, (bs.x * 1.08, 0.06, bs.z * 1.0), (0.35, 0, 0), cls="fabric"))
            trim = re.search(r"(gold|silver|white) (?:trim|patterns|stars)", clause)
            if trim or "star" in clause:
                for i in range(5):
                    body.append(S.sphere("capestar", "#ffd23f", back + V(rnd.uniform(-0.3, 0.3), 0.19, rnd.uniform(-0.3, 0.2)), 0.025, cls="glow", seg=8, ring=6))
            body.append(S.torus("capeclasp", c0, nk + V(0, 0, -0.08), 0.3 * k + 0.09, 0.03, rot=(0.25, 0, 0), cls="fabric", seg=28))
        elif piece == "wings":
            cls = "crystal" if ("ice" in clause or "crystal" in clause) else ("glass" if "glider" in clause or "fairy" in clause else "fabric")
            for s in (-1, 1):
                body.append(S.sphere("wing", c0 if c0 != "#e9c79b" else "#eaf6ff", A["back"] + V(s * 0.32, -0.02, 0.22), 1, (0.38 * (k + 0.3), 0.16, 0.014), (0.25, s * -0.55, s * 0.45), cls=cls))
        elif piece == "satchel":
            sp = B + V(-bs.x * 0.95, -bs.y * 0.1, -bs.z * 0.2)
            body.append(S.box("satchel", c0 if c0 != "#e9c79b" else "#8a5a34", sp, (0.06, 0.28, 0.22), cls="leather"))
            body.append(S.torus("strap", "#5a3a22", B + V(0, 0, bs.z * 0.05), bs.x * 1.0, 0.025, rot=(0.0, 0.9, 0), scale=(1, bs.y / bs.x, 1.1), cls="leather", seg=36))
        elif piece == "sash":
            body.append(S.torus("sash", c0, B + V(0, 0, -bs.z * 0.2), bs.x * 0.99, 0.055, scale=(1, bs.y / bs.x * 0.96, 1), cls="fabric", seg=36))
        elif piece == "top":
            # A garment: a thick band of cloth round the chest (a sweater, a
            # jacket, a gi), with stripes when the roster says so, and a collar.
            band = lambda n, cc, dz, R, r: S.torus(n, cc, B + V(0, -bs.y * 0.08, dz), R, r, scale=(1, bs.y / bs.x * 1.02, 1), cls="fabric", seg=40, ring=16)
            r_ = bs.z * 0.42
            R_ = bs.x * 1.05 - r_
            body.append(band("garment", c0, -bs.z * 0.05, R_, r_))
            if "striped" in clause or "checkered" in clause or "pinstripe" in clause:
                sc = "#ffffff" if c0 not in ("#f6f4f0", "#fff1dd") else "#25222b"
                m = re.search(r"(\w+)-and-(\w+)", clause)
                if m and m.group(2) in COLOURS and COLOURS[m.group(2)] != "rainbow":
                    sc = COLOURS[m.group(2)]
                for dz in (-0.22, 0.0, 0.22):
                    z_ = bs.z * dz
                    body.append(band("garmentstripe", sc, z_ - bs.z * 0.05, R_ + math.sqrt(max(0.0, r_ * r_ - z_ * z_)) + 0.004, 0.022))
            body.append(S.torus("garmentcollar", shade(c0, 1, 0.85), nk + V(0, 0.02, -0.12), 0.3 * k + 0.1, 0.05, rot=(0.25, 0, 0), cls="fabric", seg=28))
        elif piece == "board":
            body.append(S.box("board", c0, V(0, 0, 0.06), (0.5, 1.7 * (k + 0.4), 0.05), cls="paint", bevel=0.03))
            body.append(S.box("boardstripe", "#ffffff", V(0, 0, 0.09), (0.08, 1.5 * (k + 0.4), 0.01), cls="paint"))
        elif piece == "racket":
            body.append(S.cyl("grip", "#25222b", side + V(0, 0, 0.1), 0.025, 0.3, cls="rubber"))
            body.append(S.torus("racket", c0, side + V(0, 0, 0.42), 0.15, 0.02, rot=(0, math.pi / 2, 0), scale=(1, 1, 1.3), cls="paint"))
            body.append(S.cyl("strings", "#f6f4f0", side + V(0, 0, 0.42), 0.14, 0.006, rot=(0, math.pi / 2, 0), scale=(1.3, 1, 1), cls="glass"))
        elif piece == "stick":
            body.append(S.cyl("stick", c0 if c0 != "#e9c79b" else "#8a5a34", side + V(0, 0, 0.3), 0.022, 0.95, rot=(0.25, 0, 0), cls="wood"))
        elif piece in ("guitar", "lyre"):
            body.append(S.sphere(piece, c0, side + V(0, -0.05, 0.15), 1, (0.05, 0.2, 0.24), cls="wood"))
            body.append(S.box(piece + "neck", "#3a2a1a", side + V(0, -0.05, 0.5), (0.03, 0.05, 0.4), cls="wood"))
        elif piece == "mic":
            body.append(S.cyl("mic", "#25222b", side + V(0, 0, 0.3), 0.02, 0.25, cls="metal"))
            body.append(S.sphere("michead", "#c9ced8", side + V(0, 0, 0.45), 0.05, cls="metal"))
        elif piece == "flag":
            body.append(S.cyl("pole", "#c9ced8", side + V(0, 0, 0.45), 0.012, 0.9, cls="metal"))
            body.append(S.box("flag", c0, side + V(0, 0.15, 0.8), (0.01, 0.28, 0.18), cls="fabric"))
        elif piece in ("orb", "coin"):
            if piece == "coin":
                body.append(S.cyl("coin", "#ffc83a", side + V(0, -0.1, 0.25), 0.1, 0.025, rot=(0, math.pi / 2, 0), cls="gold"))
            else:
                body.append(S.sphere("orb", c0 if c0 != "#e9c79b" else "#ffd23f", side + V(0, -0.1, 0.25), 0.1 * (k + 0.3), cls="glow"))
        elif piece == "lolly":
            body.append(S.cyl("lollystick", "#f6f4f0", side + V(0, 0, 0.25), 0.012, 0.5, cls="plastic"))
            body.append(S.cyl("lolly", "#ff5c9a", side + V(0, -0.02, 0.55), 0.12, 0.03, rot=(math.pi / 2, 0, 0), cls="plastic"))
            body.append(S.torus("lollyswirl", "#ffe04d", side + V(0, -0.04, 0.55), 0.07, 0.015, rot=(math.pi / 2, 0, 0), cls="plastic"))
        elif piece == "scroll":
            body.append(S.cyl("scroll", "#f2e6c8", side + V(0, -0.05, 0.2), 0.04, 0.22, rot=(0, math.pi / 2, 0), cls="fabric"))
        elif piece == "cup":
            body.append(S.cyl("cup", "#c8a8f0", B + V(0, 0, -bs.z * 0.35), bs.x * 1.12, bs.z * 1.3, r2=bs.x * 1.0, cls="glass", seg=32))
            body.append(S.cyl("straw", "#ff6fae", B + V(bs.x * 0.5, 0.1, bs.z * 0.9), 0.04, bs.z * 1.6, rot=(0.25, 0.2, 0), cls="plastic"))
        elif piece == "trophy":
            tp = side + V(0, -0.05, 0.55)
            body.append(S.cyl("trophycup", "#ffc83a", tp, 0.12, 0.16, r2=0.06, cls="gold", seg=24))
            body.append(S.cyl("trophystem", "#ffc83a", tp + V(0, 0, -0.14), 0.025, 0.12, cls="gold"))
            body.append(S.cyl("trophybase", "#ffc83a", tp + V(0, 0, -0.21), 0.07, 0.04, cls="gold"))
        elif piece == "umbrella":
            body.append(S.cyl("umbrellastick", "#5a3a22", side + V(0, 0, 0.55), 0.015, 1.1, cls="wood"))
            body.append(S.sphere("umbrella", c0, side + V(0, 0, 1.05), 1, (0.5, 0.5, 0.2), cls="fabric"))
        elif piece == "antlers":
            for hb in A["hornb"]:
                sg = 1 if hb.x > 0 else -1
                m = [hb, hb + V(sg * 0.08, 0.02, 0.16), hb + V(sg * 0.14, 0.06, 0.3)]
                head.append(S.tube("antler", "#8a5a34", m, 0.022, cls="wood", sides=8))
                head.append(S.tube("antlerb", "#8a5a34", [m[1], m[1] + V(-sg * 0.04, 0.02, 0.1)], 0.015, cls="wood", sides=8))
                head.append(S.sphere("leaf", "#d8742a", m[2] + V(0, 0, 0.03), 1, (0.05, 0.02, 0.03), cls="plastic"))
        elif piece == "starfish":
            sp = B + V(0, -bs.y * 0.95, 0)
            for i in range(5):
                a = math.pi / 2 + i * math.tau / 5
                body.append(S.sphere("starfish", "#ff8a6b", sp + V(math.cos(a) * 0.09, -0.02, math.sin(a) * 0.09), 1, (0.05, 0.03, 0.05), cls="plastic"))
        elif piece == "leaves":
            lc = c0 if c0 != acc else "#5fae3a"
            for pt, n in __import__("sheep").on_body(A, rnd, 6, 0.2):
                body.append(S.sphere("leaf", lc, pt + n * 0.02, 1, (0.07, 0.03, 0.015), n.to_track_quat("Z", "Y").to_euler(), cls="plastic"))
        elif piece == "beard":
            head.append(S.sphere("beard", c0 if c0 != "#e9c79b" else "#f6f4f0", A["mouth"] + V(0, 0.04, -0.12 * (k + 0.3)), 1, (0.14 * (k + 0.3), 0.08, 0.16 * (k + 0.3)), cls="wool"))
        elif piece == "moustache":
            for s in (-1, 1):
                head.append(S.sphere("moustache", c0 if c0 != "#e9c79b" else "#5a3a22", A["mouth"] + V(s * 0.05, -0.01, 0.03), 1, (0.06, 0.02, 0.025), (0, s * 0.3, 0), cls="wool"))
        elif piece in ("tuft", "mohawk", "mane", "braid"):
            if hat_on and piece != "braid":
                continue
            wc = c0 if c0 != acc else C["wool"]
            if piece == "mohawk" or piece == "mane":
                for i in range(5):
                    head.append(S.sphere("mane", wc, cr + V(0, 0.08 * i, 0.06 - 0.01 * i), 0.07 * (k + 0.3), cls="wool"))
            elif piece == "braid":
                for i in range(5):
                    body.append(S.sphere("braid", wc, H + V(0, hs.y + 0.05 + 0.03 * i, -0.08 - 0.09 * i), 0.05, cls="wool"))
            else:
                head.append(S.sphere("topknot", wc, cr + V(0, 0, 0.1 * (k + 0.3)), 0.1 * (k + 0.3), cls="wool"))
        elif piece == "flower":
            e = A["ears"][1]
            pc = c0 if c0 != acc else "#ff6fae"
            for i in range(5):
                a = i / 5 * math.tau
                head.append(S.sphere("petal", pc, e + V(0.02, 0.06, 0.12) + V(0, math.cos(a) * 0.05, math.sin(a) * 0.05), 1, (0.015, 0.045, 0.03), (a, 0, 0), cls="fabric", seg=10, ring=6))
            head.append(S.sphere("flowerc", "#ffd23f", e + V(0.03, 0.06, 0.12), 0.025, cls="fabric"))
        elif piece == "bow":
            c = cr + V(0.1, 0.02, -0.02)
            for s in (-1, 1):
                head.append(S.sphere("bowloop", c0, c + V(s * 0.1 * (k + 0.3), 0, 0.02), 1, (0.1 * (k + 0.3), 0.04, 0.07 * (k + 0.3)), (0, s * 0.3, 0), cls="fabric"))
            head.append(S.sphere("bowknot", shade(c0, 1, 0.85), c, 0.035 * (k + 0.3) + 0.01, cls="fabric"))
        elif piece == "sparks":
            for i in range(6):
                head.append(S.sphere("spark", c0 if c0 != acc else "#fff1a8", cr + V(rnd.uniform(-0.4, 0.4), rnd.uniform(-0.1, 0.3), rnd.uniform(0.05, 0.35)), 0.022, cls="glow", seg=8, ring=6))
        elif piece in ("sprinkles", "spots"):
            for pt, n in __import__("sheep").on_body(A, rnd, 18 if piece == "sprinkles" else 10, -0.2):
                cc = RAINBOW[rnd.randrange(6)] if piece == "sprinkles" else (c0 if c0 != acc else shade(C["wool"], 1, 0.75))
                sz = (0.05, 0.015) if piece == "sprinkles" else (0.09, 0.014)
                body.append(S.cyl(piece, cc, pt + n * 0.008, sz[0] * (0.5 if piece == "sprinkles" else 1), sz[1], rot=n.to_track_quat("Z", "Y").to_euler(), scale=(1, 2.4, 1) if piece == "sprinkles" else (1, 1, 1), cls="plastic", seg=10))
        elif piece == "freckles":
            for e in A["eyes"]:
                s = 1 if e.x > 0 else -1
                for j in range(3):
                    head.append(S.sphere("freckle", shade(C["face"], 1, 0.7), V(e.x + s * 0.03 * j, A["fy"] + 0.02, e.z - A["er"] * 1.4 - 0.02 * (j % 2)), 0.012, cls="skin", seg=8, ring=6))
        elif piece == "tail":
            t = A["tail"]
            body.append(S.tube("tail", c0 if c0 != acc else C["wool"], [t, t + V(0, 0.2, 0.05), t + V(0.05, 0.35, 0.18)], lambda u: 0.07 * (1 - 0.6 * u) + 0.01, cls="wool", sides=8))
        elif piece == "fins":
            b = A["back"]
            fin = [b + V(0, -0.25, 0.02), b + V(0, -0.05, 0.3), b + V(0, 0.15, 0.36), b + V(0, 0.2, 0.05)]
            body.append(S.tube("fin", c0, fin, lambda t: 0.06 * math.sin(math.pi * t) + 0.01, cls="plastic", sides=6))
    return [q for q, _, _ in parts]
