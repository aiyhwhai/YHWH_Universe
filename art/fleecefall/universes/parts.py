# The roster's pilots (21 to 101) are dressed from their written looks: the
# "traits to keep in every art style" in docs/fleecefall/pilots.json (copied
# here as pilots.json). This file reads a look; wear.py builds what it names
# with the universe's own kit, so the same Frost is a chibi in CartoonSheep, an
# anime hero in Hand of YHWH and a half-human ram in The Real Sheep, wearing
# the same things.
#
# A look is a list of clauses ("a red cap on backwards", "an olive mechanic's
# jumpsuit with a red rag"). Reading one gives two things:
#
#   traits  what the body builders need before they start: the horns the look
#           names (most pilots have none), the colour of the curls on top, a
#           muzzle of another colour, an eye that is shut
#   parts   the pieces to put on, in order, each with the colour named nearest
#           to it and the words around it ("pushed up", "on backwards")
#
# The first twenty pilots keep their hand-written pieces in sheep.acc().
import re, json, os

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
    "leather": "#8a5a34", "jade": "#3fd77a", "brass": "#c8963a", "opal": "#efe2f6", "holographic": "#cfe8ff", "kelp": "#3f8a4a",
    "lemon": "#ffe680", "strawberry": "#ff8fb0", "pistachio": "#b9dd9c", "copper": "#c8763a", "taro": "#c8a8f0",
    # Two-word colours, read as one (see COMPOUND).
    "mintgreen": "#9ee6c0", "mossgreen": "#86a83e", "midnightblue": "#232a6e", "sandgold": "#e8c07a", "foggrey": "#a8a0b8",
    "seablue": "#2f8fd0", "cloudwhite": "#f4f8ff", "hotpink": "#ff3fa0", "flamered": "#e8352a", "rustorange": "#d8642a",
    "stormgrey": "#6a6278", "icewhite": "#eaf6ff", "heatherred": "#b8405a", "goldenred": "#e8502a", "blackplum": "#3a1f45",
    "gingerbrown": "#b8703a", "palegreen": "#cff2b0", "brightgreen": "#5ab83a", "paleblue": "#bcd8ff",
    "winered": "#8e1f3a", "olivegreen": "#6a8a2a", "skyblue": "#7ec8ff",
}
RAINBOW = ["#ff4f5e", "#ffb02e", "#ffe04d", "#5fd07a", "#4fa8ff", "#9a6bff"]
COMPOUND = ["mint-green", "moss-green", "midnight-blue", "sand-gold", "fog-grey", "sea-blue", "cloud-white", "hot-pink", "flame-red",
            "rust-orange", "storm-grey", "ice-white", "heather-red", "golden-red", "black-plum", "ginger-brown", "pale green",
            "bright green", "pale blue", "wine-red", "olive-green", "sky-blue"]
# Phrases kept whole, so "and" inside them does not start a new clause.
WHOLE = {"moons and stars": "moonsandstars", "beard and fringe": "beardandfringe"}

# Keyword -> piece, in priority order within a clause. None: the words name
# nothing to wear (and stop a later keyword from matching inside them).
PIECES = [
    ("board shorts", "pants"), ("leg warmers", "legwarmers"), ("knee pads", "kneepads"), ("knee guards", "kneepads"), ("rocket pack", None),
    ("bubble tea", "cup"), ("tapioca pearls", "spots"), ("swirl candies", "sprinkles"), ("ribbon of striped taffy", "taffy"),
    ("swirl lollipops", "lollies"), ("wrapped sweets", "sweets"), ("leaf sprout", "sprouts"), ("front teeth", "teeth"), ("tongue out", "tongue"),
    ("dj deck", "deck"), ("pogo stick", "pogo"), ("side lock", "sidelock"), ("swept to one side", "sweep"), ("laughing", "laugh"),
    ("bubblegum bubble", "gum"), ("wrapped hooves", "wraps"), ("snowflake pin", "pin"), ("glowing orbs", "sparks"),
    ("swirling galaxy", "sparks"), ("big leaf", "leafglider"), ("round shield", "shield"), ("folding fans", "fan"),
    ("wrapped forearms", "wraps"), ("cheek marks", "cheekmarks"), ("ink mark", "cheekmarks"), ("stroke of ink", "inkstroke"),
    ("treasure map", "map"), ("leaf tucked", "earleaf"), ("fleurs de lis", "fleurs"),
    ("love letter", "letter"), ("gold tooth", "laugh"), ("mouth open", "gasp"), ("screen face", "screen"), ("treasure chest", "chest"),
    ("thruster hooves", "thrusters"), ("shaggy locks", "shag"), ("brow star", "browstar"), ("tile flowers", "tileflowers"),
    ("like a cape", None), ("paper plane", "paperplane"),
    # on the head
    ("toadstool", "toadstool"), ("lily pad", "lilypad"), ("eggshell", "eggshell"), ("thundercloud", "thundercloud"),
    ("bubble helmet", "bubble"), ("glass bubble", "bubble"), ("soap bubble", "bubble"), ("welding mask", "weldmask"),
    ("helmet", "helmet"), ("top hat", "tophat"), ("bucket hat", "bucket"), ("trapper", "beanie"), ("beanie", "beanie"),
    ("aviator cap", "flightcap"), ("flight cap", "flightcap"), ("chef s hat", "chef"), ("cone hat", "cone"), ("starry hat", "cone"),
    ("ranger hat", "widehat"), ("tricorn", "tricorn"), ("shako", "shako"),
    ("visor", "visor"), ("cap", "cap"), ("crown", "crown"), ("tiara", "crown"), ("hood", "hood"), ("headband", "headband"),
    ("headphones", "headphones"), ("headset", "headphones"), ("halo", "halo"), ("hat", "tophat"),
    ("antennae", "antennae"), ("antenna", "antennae"), ("antlers", "antlers"), ("leaf crest", "crest"), ("sprouts", "sprouts"),
    ("sprigs", "sprigs"), ("buckle", "buckle"),
    # on the face
    ("goggles", "goggles"), ("sunglasses", "shades"), ("shades", "shades"), ("spectacles", "shades"), ("glasses", "shades"),
    ("monocle", "monocle"), ("eye patch", "eyepatch"), ("patch", "facepatch"), ("blaze", "blaze"), ("mask", "mask"), ("fangs", "fangs"),
    ("beard", "beard"), ("beardandfringe", "beard"), ("moustache", "moustache"), ("freckles", "freckles"), ("hoops", "earrings"),
    ("ear rings", "earrings"), ("earrings", "earrings"), ("earring", "earrings"), ("brows", "brows"), ("lashes", "lashes"), ("eyelids", "eyelids"),
    ("pearl", "pearl"),
    # round the neck
    ("bow tie", "bowtie"), ("scarf", "scarf"), ("neckerchief", "scarf"), ("bandana", "scarf"), ("cravat", "bowtie"), ("tie", "bowtie"),
    ("necklace", "chain"), ("chain", "chain"), ("pearls", "chain"), ("beads", "chain"), ("ruff", "ruff"), ("ruffled collar", "ruff"),
    ("collar", "collar"), ("bell", "bell"), ("pendant", "pendant"), ("star gem", "pendant"),
    # on the body
    ("cape", "cape"), ("capelet", "cape"), ("cloak", "cape"), ("shawl", "cape"), ("breastplate", "breastplate"), ("wings", "wings"), ("satchel", "satchel"), ("backpack", "satchel"),
    ("mailbag", "satchel"), ("bag", "satchel"), ("sash", "sash"), ("belt", "sash"), ("rope", "sash"), ("apron", "apron"),
    ("bracers", "bracers"), ("compass", "compass"), ("drape", "drape"),
    ("jumpsuit", "top"), ("overalls", "top"), ("wingsuit", "top"), ("tracksuit", "top"), ("kimono", "top"), ("robes", "top"),
    ("jacket", "top"), ("hoodie", "top"), ("jersey", "top"), ("suit", "top"), ("coat", "top"), ("waistcoat", "top"), ("polo", "top"),
    ("vest", "top"), ("dress", "top"), ("gown", "top"), ("gi", "top"), ("robe", "top"), ("shirt", "top"), ("tailcoat", "top"),
    ("armour", "top"), ("whites", "top"), ("skirt", "skirt"), ("trousers", "pants"), ("pants", "pants"), ("shorts", "pants"),
    ("socks", "socks"), ("wristbands", "wristbands"), ("skates", "skates"),
    # ridden or held
    ("surfboard", "board"), ("snowboard", "board"), ("skateboard", "board"), ("board", "board"), ("hull", "board"),
    ("racket", "racket"), ("cue", "stick"), ("baton", "stick"), ("staff", "stick"), ("wand", "stick"), ("sword", "stick"),
    ("whisk", "stick"), ("spyglass", "spyglass"), ("telescope", "spyglass"), ("drum", "drum"), ("shield", "shield"), ("macaron", "board"),
    ("brush", "stick"), ("guitar", "guitar"), ("lyre", "lyre"), ("microphone", "mic"), ("flag", "flag"),
    ("lantern tail", "tail"), ("raindrop tail", "tail"), ("orb", "orb"), ("fireball", "orb"), ("lantern", "orb"), ("coin", "coin"),
    ("sundae", "sundae"), ("bowl", "bowl"), ("lollipop", "lolly"), ("lolly", "lolly"), ("spellbook", "scroll"), ("scroll", "scroll"), ("tablet", "scroll"), ("book", "scroll"),
    ("trophy", "trophy"), ("umbrella", "umbrella"), ("starfish", "starfish"), ("wheel", "wheel"), ("spanner", "spanner"),
    ("toolbox", "toolbox"), ("wrap", "wrap"), ("shell", "shell"), ("lotus", "lotusseat"), ("feather", "feather"),
    ("butterfly", "butterfly"), ("moth", "butterfly"), ("map", "map"), ("gripper", "gripper"), ("magnet", "magnet"),
    # hair and flowers
    ("topknot", "tuft"), ("quiff", "tuft"), ("bun", "tuft"), ("buns", "buns"), ("mohawk", "mohawk"), ("mane", "mane"), ("braid", "braid"),
    ("forelock", "forelock"), ("mop", "mop"),
    ("plait", "braid"), ("hibiscus", "flower"), ("blossom", "flower"), ("flower", "flower"), ("flowers", "flower"), ("rose", "flower"),
    ("lily", "flower"), ("orchid", "flower"), ("carnation", "flower"), ("bow", "bow"), ("ribbon", "bow"),
    # on the fleece, and in the air around
    ("moonsandstars", "starspots"), ("mushrooms", "mushrooms"), ("pinecone", "scales"), ("circuit", "circuits"),
    ("peonies", "flowers"), ("waves", "waves"), ("wave", "wave"), ("moons", "moons"), ("mist", "mist"), ("dew", "dew"), ("cord", "cord"),
    ("patches", "spots"), ("patched", "spots"), ("spotted", "spots"), ("spots", "spots"), ("sprinkles", "sprinkles"),
    ("confetti", "confetti"), ("petals", "confetti"), ("pixels", "pixels"), ("drops", "drops"), ("splashes", "drops"), ("lights", "lights"),
    ("swirl", "sparks"), ("bubbles", "bubbles"), ("aura", "sparks"), ("sparkles", "sparks"), ("stars", "sparks"), ("aurora", "sparks"),
    ("constellation", "sparks"), ("whirlwind", "whirlwind"), ("planets", "planets"), ("notes", "sparks"),
    ("leaves", "leaves"), ("fern", "leaves"), ("seaweed", "leaves"), ("heather", "heather"), ("crocuses", "crocuses"),
    ("tail", "tail"), ("tails", "tail"), ("fins", "fins"), ("thrusters", "fins"), ("star", "star"),
    # Named on their own, but part of the hat they follow: wear.py reads them from the look.
    ("gem", None), ("tassels", None), ("camellia", None),
]
# Hats: one to a head. The ones in COVER hide the curls on top.
HATS = {"toadstool", "lilypad", "eggshell", "thundercloud", "bubble", "helmet", "tophat", "bucket", "beanie", "flightcap", "chef",
        "cone", "widehat", "tricorn", "shako", "cap", "crown", "hood"}
COVER = {"helmet", "bucket", "beanie", "flightcap", "cap", "hood", "toadstool", "widehat", "cone", "tricorn"}
# What a detail named after "with" becomes when it belongs to the piece before
# it: (piece, detail) -> the name it is kept under on that piece.
ABSORB = {("helmet", "wings"): "wings", ("cap", "wings"): "wings", ("helmet", "visor"): "visor", ("toadstool", "spots"): "spots",
          ("wings", "tail"): "tails", ("monocle", "chain"): "chain", ("antlers", "leaves"): "leaves", ("cape", "starspots"): "stars",
          ("cape", "sparks"): "stars", ("eggshell", "tophat"): "hat", ("headphones", "fins"): "fins", ("cape", "bow"): "bow", ("shield", "flower"): "lily",
          ("top", "flowers"): "flowers", ("top", "waves"): "waves", ("top", "moons"): "moons", ("top", "fleurs"): "fleurs", ("top", "drape"): "drape",
          ("cone", "moons"): "moons", ("tophat", "moons"): "moons", ("widehat", "buckle"): "buckle", ("tuft", "cord"): "cord",
          ("bracers", "sparks"): "stars", ("leafglider", "dew"): "dew", ("cone", "sprinkles"): "sprinkles",
          ("beard", "braid"): "braid", ("beard", "chain"): "beads", ("sash", "bow"): "bow", ("top", "tileflowers"): "tiles",
          ("top", "wave"): "wave", ("crown", "halo"): "halo", ("crown", "pendant"): "star"}
# A pattern or a trimming: it exists only on the piece named before it.
MOTIFS = {"flowers", "waves", "wave", "moons", "fleurs", "drape", "buckle", "cord", "dew"}
# "A teal mask and long scarf" is a teal scarf too: something worn, named
# after "and" with no article of its own and only a word for how it is, takes
# the colour of the piece it is paired with.
PLAIN = {"long", "short", "big", "small", "little", "wide", "curled", "curly", "bushy", "woolly", "matching"}
WORN = {"scarf", "sash", "pants", "top", "cape", "skirt", "socks", "bowtie", "collar", "moustache", "beard", "brows", "bow"}
# Words that are a piece only as the last word of their clause ("a pearl on
# the brow"); before a noun they are a colour ("pearl curls").
NOUN_ONLY = {"pearl"}
# Words in COLOURS that say what a thing is made of or worked with: a colour
# named just before one is the thing's colour.
MADE_OF = {"leather", "starry"}
# The roster's `extra` (the classic game's one accessory) is put on only when
# the look names nothing that already does its job.
EXTRA = {"helmet": HATS, "cap": HATS | {"visor", "headband"}, "flightcap": HATS, "sunglasses": {"shades", "goggles", "visor", "monocle", "weldmask"},
         "shades": {"shades", "goggles", "visor", "monocle", "weldmask"}, "coat": {"top"}, "headphones": {"headphones"}}
SPLIT = (r" with | riding | holding | hugging | driving | under | over | in a | in an | in one | on a | on an | on the | for a | off its | from a "
         r"| where | behind | by one | round a | peeking out of | floating inside | floating on | surfing on | hung with | bouncing on "
         r"| peering through | gliding under | hatching from | blowing | among ")

# What the reader cannot get from the words alone, pilot by pilot: the
# gallery's models are the reference (docs/fleecefall/style/pilots-batch-*.jpg).
HINTS = {
    "manta": dict(traits=dict(horns="small")),      # silver horns: two short ones, swept up
    "tachyon": dict(traits=dict(horns="small", legs="#aab4cc")),  # robotic legs
    "bramble": dict(traits=dict(wool="#f6ecd8")),   # cream fleece; the brown is the pinecone back
    # Galaxy curls: teal and blue on top, violet, pink and orange through them.
    # (The dyes stay true in The Real Sheep, which would mute them to pastel: keep.)
    "astral": dict(traits=dict(tuft="#3f9fe8", tuft2="#ff8ad8", curls=("#1fb0a0", "#2f6bff", "#8a4fe0", "#ff6fae", "#ff8a1f"),
                               keep=("#1fb0a0", "#2f6bff", "#8a4fe0", "#ff6fae", "#ff8a1f", "#3f9fe8", "#ff8ad8", "#7a3fd0"))),
    "azulejo": dict(traits=dict(keep=("#25222b",))),    # black lace stays black in The Real Sheep
    "bram": dict(traits=dict(muzzle="#f6f4f0")),    # a Jacob's black-and-white face
    # Three scoops: lemon curls on the head, a strawberry scoop round the shoulders, a pistachio body.
    # The bow tie is cherry red with yellow stripes.
    "sorbet": dict(traits=dict(tuft="#ffe680", wool="#b9dd9c", browwool="#ffe680"), drop=("bowtie",),
                   add=[dict(piece="ruff", colour="#ff8fb0", clause="strawberry shoulders", ctx="strawberry shoulders"),
                        dict(piece="bowtie", colour="#e2283c", second="#ffd23f", clause="a striped bow tie", ctx="a striped bow tie")]),
    "ryoku": dict(traits=dict(horn="#8a5c3a", hornstripe="light")),  # short brown ridged horns (the jade is his swirl's)
    "zephyr": dict(add=[dict(piece="facepatch", colour="#7a4a2a")]),  # one of the brown patches is round an eye
    # A robot's body: a white shell with a yellow ring, its arms and legs in bellows.
    "orbit": dict(add=[dict(piece="top", colour="#f6f4f0", clause="robot armour", ctx="a white robot body armour with a yellow ring")]),
    # The flowers and the star are sewn on the bandana's bib (wear.py reads them there).
    "saffron": dict(drop=("flower", "pendant")),
}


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


def tidy(text):
    """A look in lower case with its two-word colours and whole phrases joined."""
    t = text.lower()
    for c in COMPOUND:
        t = t.replace(c, re.sub(r"[^a-z]", "", c))
    for k, v in WHOLE.items():
        t = t.replace(k, v)
    return t


def is_colour(w):
    return w in COLOURS


def colour_near(words, i, n=1):
    """The colour named nearest to words[i:i+n], looking back first, and the
    second colour of a pair ("red-and-white") when there is one."""
    order = list(range(i - 1, -1, -1)) + list(range(i + n, len(words)))
    for j in order:
        if is_colour(words[j]):
            if words[j] in MADE_OF and j >= 1 and is_colour(words[j - 1]) and words[j - 1] not in MADE_OF:
                j -= 1                  # "a green leather collar", "a purple starry cape": the colour is the first word
            a, b = COLOURS[words[j]], None
            if j >= 2 and words[j - 1] == "and" and is_colour(words[j - 2]):
                a, b = COLOURS[words[j - 2]], COLOURS[words[j]]
            elif j + 2 < len(words) and words[j + 1] == "and" and is_colour(words[j + 2]) and not (i <= j + 2 < i + n):
                b = COLOURS[words[j + 2]]
            return a, b
    return None, None


def subclauses(clause):
    """A clause cut at "with", "holding", "under" and the like, and at "and"
    unless it joins two colours ("a red and white hull")."""
    out = []
    for piece in re.split(SPLIT, " " + clause.strip() + " "):
        bits = piece.strip().split(" and ")
        cur = bits[0]
        for b in bits[1:]:
            last, first = (re.findall(r"[a-z]+", cur) or [""])[-1], (re.findall(r"[a-z]+", b) or [""])[0]
            if is_colour(last) and is_colour(first):
                cur += " and " + b
            else:
                out.append(cur)
                cur = b
        out.append(cur)
    return [s.strip() for s in out if s.strip()]


def find_piece(words):
    for kw, pc in PIECES:
        kws = kw.split()
        for i in range(len(words) - len(kws) + 1):
            if words[i:i + len(kws)] == kws and not (kw in NOUN_ONLY and i + len(kws) < len(words)):
                return pc, i, len(kws)
    return None, 0, 0


def read_look(text, extra=None):
    """The pieces a look names: a list of dicts (piece, colour, second, clause,
    ctx, mods), at most one of each piece (sparks can repeat)."""
    out, seen, hat = [], set(), None
    for ctx in re.split(r",|;|:", tidy(text)):
        main, last_colour = None, (None, None)
        for sub in subclauses(ctx):
            words = re.findall(r"[a-z]+", sub)
            piece, i, n = find_piece(words)
            if not piece:
                continue
            a, b = colour_near(words, i, n)
            if a is None and last_colour[0] and (len(words) == 1 or (piece in WORN and n == 1 and i == len(words) - 1 and all(w in PLAIN for w in words[:i]))):
                a, b = last_colour      # "a teal mask and long scarf": the scarf is teal too
            if piece == "tophat" and words[i] == "hat" and ("wizard" in text.lower() or "bent" in words or "pointed" in words):
                piece = "cone"          # a wizard's hat
            if piece == "mask":
                piece = "ninjamask" if "ninja" in text.lower() else ("eyemask" if "muzzle" in ctx else "ninjamask")
            if piece == "star":
                piece = "pendant" if (main and main["piece"] in ("ruff", "chain", "collar")) or "holding" not in ctx else "star"
            if piece in HATS and "under one arm" in ctx:
                piece = "carried"
            if main and (main["piece"], piece) in ABSORB:
                main["mods"][ABSORB[(main["piece"], piece)]] = a or True
                continue
            if piece in MOTIFS:
                continue
            if main and main["piece"] in HATS and piece in ("goggles",):
                pass  # goggles on a cap: kept, and worn up on it (wear.py looks at the hat)
            if piece in HATS:
                if hat:
                    continue
                hat = piece
            if piece in seen and piece not in ("sparks",):
                continue
            seen.add(piece)
            part = dict(piece=piece, colour=a, second=b, clause=sub, ctx=ctx.strip(), mods={})
            out.append(part)
            last_colour = (a, b)
            if main is None:
                main = part
    if extra:
        covered = EXTRA.get(extra, {extra})
        name = {"sunglasses": "shades", "coat": "top"}.get(extra, extra)
        if not (covered | {name}) & {p["piece"] for p in out}:
            out.append(dict(piece=name, colour=None, second=None, clause=extra, ctx=extra, mods={}))
    return out


def horn_colours(look, accent):
    """The colour a look gives its horns ("big bronze horns"), the roster's
    own horn colour when it names none; and the second colour of a pair
    ("pink-and-white candy-cane ram horns"), which is the stripe's."""
    m = re.search(r"((?:\w+[ -]){0,6})horns", look)
    if m:
        # Only the words that are the horns' own ("a golden ram with curled horns": the gold is the ram's).
        ws = re.findall(r"[a-z]+", re.split(r" with | and ", " " + m.group(1))[-1])
        for i in range(len(ws) - 1, -1, -1):
            if ws[i] in COLOURS and COLOURS[ws[i]] != "rainbow":
                if i >= 2 and ws[i - 1] == "and" and ws[i - 2] in COLOURS:
                    return COLOURS[ws[i - 2]], COLOURS[ws[i]]
                return COLOURS[ws[i]], None
    return accent, None


def horn_colour(look, accent):
    return horn_colours(look, accent)[0]


def traits(p, parts):
    """What the body builder needs to know before it starts."""
    look = tidy(p["look"])
    t = {}
    # Horns only where the look names them: most of the flock has none.
    m = re.search(r"((?:[a-z-]+ ){0,4})horns", look)
    if m:
        w = m.group(1)
        t["horns"] = ("four" if re.search(r"\bfour\b", w) else "spiral" if "spiral" in w else "bull" if re.search(r"\bbull\b", w)
                      else "big" if re.search(r"\b(big|huge)\b", w)
                      else "small" if re.search(r"\b(small|short|swept)\b", w) else "nub" if re.search(r"\b(little|tiny)\b", w) else "ram")
        t["horn"], pair = horn_colours(look, p["horn"])
        if re.search(r"striped|ridged|lava|cracked|candy-cane", w):
            from_lava = "lava" in w
            # A pair of colours is the stripes themselves: a candy cane's.
            t["hornstripe"] = "#ff6a2a" if from_lava else (pair or "light")
            if "candy-cane" in w:
                t["hornbands"] = 12
        if re.search(r"(lit|glowing) tips", look):
            t["horntip"] = "#ffe07a"
        m = re.search(r"horns ringed in ([a-z]+)", look)
        if m and m.group(1) in COLOURS:
            t["hornrings"] = COLOURS[m.group(1)]    # thin rings of it round each horn
    elif re.search(r"\bram\b", look):
        t["horns"], t["horn"] = "ram", p["horn"]
    else:
        t["horns"] = False
    # The curls on top, when the look gives them a colour of their own.
    m = re.search(r"(?:([a-z]+)-and-)?([a-z]+) (?:curly )?(?:curls on top|quiff|topknot)", look) or re.search(r"()([a-z]+) beardandfringe", look)
    if m and m.group(2) in COLOURS:
        t["tuft"] = COLOURS[m.group(2)]
        if m.group(1) in COLOURS:
            t["tuft"], t["tuft2"] = COLOURS[m.group(1)], COLOURS[m.group(2)]
    # A mane grows out of the curls on top: they are its colour.
    for pat in (r"([a-z]+) (?:swept )?mane\b", r"mane of ([a-z]+) curls"):
        m = re.search(pat, look)
        if m and m.group(1) in COLOURS:
            t["tuft"] = COLOURS[m.group(1)]
    m = re.search(r"([a-z]+) streak", look)
    if m and m.group(1) in COLOURS:
        t["tuft2"] = COLOURS[m.group(1)]
    # Two-tone fleece ("lilac-and-blue rain curls"): the second colour curls
    # through the first.
    m = re.match(r"(?:an? )?([a-z]+)-and-([a-z]+) (?:[a-z]+ )?(?:curls|wool|waves)", look)
    if m and m.group(1) in COLOURS and m.group(2) in COLOURS and "tuft2" not in t and not re.search(r"patched|spotted", look[:60]):
        t["tuft2"] = t["wool2"] = COLOURS[m.group(2)]
    m = re.search(r"([a-z]+) muzzle", look)
    if m and m.group(1) in COLOURS:
        t["muzzle"] = COLOURS[m.group(1)]
    if "white blaze" in look and "muzzle" not in t:
        t["muzzle"] = COLOURS["white"]
    if re.search(r"one eye shut|a wink", look):
        t["shut"] = (1,)
    elif re.search(r"eyes closed|closed eyes|eyes squeezed shut|eyes shut", look):
        t["shut"] = (-1, 1)
        if "squeezed" in look:
            t["squeeze"] = True     # screwed up tight: each eye a ">" pointing at the nose
        elif re.search(r"(happy|laughing) closed eyes", look):
            t["happy"] = True       # arched, as a laugh shuts them
    if re.search(r"sparkling [a-z ]*eyes", look):
        t["sparkle"] = True
    # Ears of another colour than the face ("a black face, black ears" names
    # the face's own: those stay as the body builder paints them), and ears
    # that stand up.
    m = re.search(r"([a-z]+) (?:metal )?ears", look)
    if m and m.group(1) in COLOURS and _apart(COLOURS[m.group(1)], t.get("face", p["face"])):
        t["ears"] = COLOURS[m.group(1)]
    m = re.search(r"([a-z]+)-tipped ears", look)
    if m and m.group(1) in COLOURS:
        t["eartips"] = COLOURS[m.group(1)]
    if "ears standing up" in look or "ears pricked up" in look:
        t["earsup"] = True
    # Eyelids painted a colour: the body builder lowers them over the eyes.
    lid = next((q for q in parts if q["piece"] == "eyelids"), None)
    if lid:
        t["lids"] = lid["colour"] or COLOURS["lilac"]
    elif "half-lidded" in look:
        t["lids"] = _lid(p["face"])     # the lids are the face's own skin, lowered
    # Curls combed over to one side (Hand of YHWH leans its fan of spikes).
    if "swept to one side" in look:
        t["sweep"] = True
    # A hat that covers the top of the head goes on in place of the curls.
    if any(q["piece"] in COVER and not (q["piece"] == "cone" and "waffle" in q["ctx"]) for q in parts):
        t["tuft"] = False
        t.pop("tuft2", None)
    t.update(HINTS.get(p["id"], {}).get("traits", {}))
    return t


def eye_colour(p):
    """The iris when the look names none: the pilot's accent colour, unless
    that is too dark or too pale to read as an eye, or a red, pink or orange
    (hot irises look unwell, most of all on The Real Sheep's faces); then its
    fleece's on the same terms, or a warm brown."""
    import colorsys
    for h in (p["horn"], p["wool"]):
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
        hue, s, v = colorsys.rgb_to_hsv(r, g, b)
        if 0.32 <= v and s >= 0.3 and 0.1 <= hue <= 0.88:
            return h
    return "#8a5a1e"


def cast_entries(existing_nodes):
    """Cast entries (cast.py's shape) for the roster's new pilots."""
    used = set(existing_nodes)
    out = []
    for p in pilots():
        look = p["look"].lower()
        iris = None
        # "Amber eyes", "big sparkling brown eyes": the colour nearest before the word.
        m = re.search(r"((?:[a-z]+[ -]){1,3})eyes", look)
        for w in reversed(re.findall(r"[a-z]+", re.split(r" with | and ", " " + m.group(1))[-1])) if m else ():
            if w in COLOURS and COLOURS[w] != "rainbow":
                iris = COLOURS[w]
                break
        parts = read_look(p["look"], p.get("extra"))
        hint = HINTS.get(p["id"], {})
        parts = [q for q in parts if q["piece"] not in hint.get("drop", ())] + [dict(dict(colour=None, second=None, clause="", ctx="", mods={}), **q) for q in hint.get("add", ())]
        t = traits(p, parts)
        c = dict(id=p["id"], node=node_name(p["name"], used), name=p["name"], wool=p["wool"], face=p["face"], horn=p["horn"], iris=iris or eye_colour(p),
                 look="roster", roster=p, parts=parts, detail=0.72)
        c.update(t)
        if c.get("hornstripe") == "light":
            c["hornstripe"] = None  # set in wear.py's terms below
            c["hornstripe"] = _lighter(c["horn"])
        out.append(c)
    return out


def _apart(a, b, by=48):
    """Whether two colours are far enough apart that a look would name both."""
    rgb = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]
    return max(abs(x - y) for x, y in zip(rgb(a), rgb(b))) > by


def _lid(h):
    """An eyelid's colour on a face of colour h: a little apart from it, so
    that a lowered lid shows."""
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    dark = (r + g + b) / 3 < 110
    f = (lambda v: round(v + (255 - v) * 0.17)) if dark else (lambda v: round(v * 0.86))
    return "#%02x%02x%02x" % (f(r), f(g), f(b))


def _lighter(h):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    dark = (r + g + b) / 3 < 150
    f = (lambda v: round(v + (255 - v) * 0.62)) if dark else (lambda v: round(v * 0.55))
    return "#%02x%02x%02x" % (f(r), f(g), f(b))


def build(S, A, C, P, style):
    import wear
    return wear.dress(S, A, C, P, style)
