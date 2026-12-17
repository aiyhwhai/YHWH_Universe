"""Install the Blender stills: wardrobe portraits (160 px WebP) and the
universe switcher cards (640x360 WebP), plus The RocketSheep's card built
from its own portraits.

    python3 art/fleecefall/universes/stills.py <exports> [cartoonsheep,hand-of-yhwh,real-sheep] [portrait,...]

With a third argument only those portraits are converted (a new pilot's, say)
and the cards are left alone.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageEnhance

here = os.path.dirname(os.path.abspath(__file__))
repo = os.path.normpath(os.path.join(here, "../../.."))
exports = sys.argv[1]
ids = sys.argv[2].split(",") if len(sys.argv) > 2 else ["cartoonsheep", "hand-of-yhwh", "real-sheep"]
only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None
cards = os.path.join(repo, "assets/fleecefall/universes/cards")
os.makedirs(cards, exist_ok=True)

for uid in ids:
    src = os.path.join(exports, uid, "portraits")
    dst = os.path.join(repo, "assets/fleecefall/universes", uid, "sheep")
    os.makedirs(dst, exist_ok=True)
    n = 0
    for f in sorted(os.listdir(src)) if os.path.isdir(src) else []:
        if f.endswith(".png") and (only is None or f[:-4] in only):
            im = Image.open(os.path.join(src, f)).convert("RGB")
            if uid == "real-sheep":
                # A photographer's grade: set the black and white points on
                # luminance only (no colour casts), a little more colour (the
                # bright studio sky flattens it).
                im = ImageEnhance.Color(ImageOps.autocontrast(im, cutoff=(1, 0.5), preserve_tone=True)).enhance(1.15)
            im = im.resize((160, 160), Image.LANCZOS)
            im.save(os.path.join(dst, f[:-4] + ".webp"), quality=86, method=6)
            n += 1
    card = os.path.join(exports, uid, "cards", "card.png")
    if only is None and os.path.exists(card):
        im = Image.open(card).convert("RGB")
        if uid == "real-sheep":
            im = ImageEnhance.Color(ImageOps.autocontrast(im, cutoff=(2, 0.5))).enhance(1.3)
        im = im.resize((640, 360), Image.LANCZOS)
        im.save(os.path.join(cards, uid + ".webp"), quality=84, method=6)
    print(uid, n, "portraits", "cards kept" if only else "card" if os.path.exists(card) else "no card")
if only:
    sys.exit(0)

# The RocketSheep: its own three portraits on its night-to-pink sky.
orig = os.path.join(repo, "assets/fleecefall/sheep")
W, H = 640, 360
bg = Image.new("RGB", (W, H))
d = ImageDraw.Draw(bg)
top, mid, bot = (11, 6, 48), (59, 29, 122), (255, 154, 216)
for y in range(H):
    t = y / (H - 1)
    a, b, k = (top, mid, t / 0.6) if t < 0.6 else (mid, bot, (t - 0.6) / 0.4)
    d.line([(0, y), (W, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3)))
for i, (name, x, s) in enumerate((("party", 120, 190), ("crazy", 520, 190), ("god", 320, 250))):
    p = Image.open(os.path.join(orig, name + ".webp")).convert("RGB").resize((s, s), Image.LANCZOS)
    m = Image.new("L", (s, s), 0)
    ImageDraw.Draw(m).ellipse((4, 4, s - 4, s - 4), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(3))
    ring = Image.new("L", (s + 16, s + 16), 0)
    ImageDraw.Draw(ring).ellipse((0, 0, s + 15, s + 15), fill=255)
    bg.paste(Image.new("RGB", ring.size, (255, 204, 51)), (x - s // 2 - 8, H // 2 - s // 2 - 8 + (10 if s < 200 else 0)), ring)
    bg.paste(p, (x - s // 2, H // 2 - s // 2 + (10 if s < 200 else 0)), m)
bg.save(os.path.join(cards, "rocketsheep.webp"), quality=84, method=6)
print("rocketsheep card")
