# Entry point for background Blender:
#   blender -b --factory-startup -noaudio --python run.py -- <job> [args]
# Jobs:
#   sheep <style> <id,id,...|all> [preview]   build pilots, export GLBs (+ previews)
#   props <style> <name,...|all> [preview]    rocket, pack, pad, stations, kit, pieces ...
#   portraits <style> <id,...|all>            wardrobe portraits
#   card <style>                              the universe's switcher card
import os, sys, json, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

STYLE_DIR = {"cartoon": "cartoonsheep", "hand": "hand-of-yhwh", "real": "real-sheep"}


def out_dir(style, *p):
    d = os.path.join(ROOT, STYLE_DIR[style], *p)
    os.makedirs(d if not os.path.splitext(d)[1] else os.path.dirname(d), exist_ok=True)
    return d


def preview_stage(style, target=(0, -0.2, 1.0), dist=4.6, lens=50, w=900, h=900, samples=48):
    """A neutral studio for checking a model: different light per universe."""
    if style == "cartoon":
        world_color("#cfe6ff", "#ffe0f0", 1.0)
        light("Key", "SUN", (3, -4, 6), (0, 0, 0), 3.5, "#fff4e0", angle=2)
        light("Rim", "SUN", (-3, 5, 3), (0, 0, 1), 2.0, "#ffd0f0", angle=4)
        render_setup(w, h, samples, view="Standard")
    elif style == "hand":
        world_color("#f2e8d2", None, 1.2)
        light("Key", "SUN", (2, -3, 6), (0, 0, 0), 2.2, "#fff6e6", angle=8)
        render_setup(w, h, samples, view="Standard")
    else:
        sky_world(0.16, 18, 35)
        light("Key", "SUN", (4, -3, 3), (0, 0, 0), 3.2, "#fff1dc", angle=1.5)
        light("Fill", "AREA", (-3, -4, 2.5), (0, 0, 1), 140, "#cfe0ff", size=4)
        render_setup(w, h, samples, view="AgX", look="AgX - Punchy")
    g = ground_plane(mat("FF ground " + style, {"cartoon": "#bfe8a8", "hand": "#efe4cc", "real": "#6f7d52"}[style], rough=0.9), 30)
    t = Vector(target)
    cam = camera(t + Vector((dist * 0.62, -dist * 0.78, dist * 0.32)), t, lens)
    return cam


def pick(ids):
    """all = the first twenty, new = the roster's pilots, g:<group> = one
    roster group (sport, race, wild, hero, sweet, isle, orig, low), else ids."""
    from cast import CAST, NEW
    if ids == ["all"]:
        return [c["id"] for c in CAST]
    if ids == ["new"]:
        return [c["id"] for c in NEW]
    if len(ids) == 1 and ids[0].startswith("g:"):
        return [c["id"] for c in NEW if c["roster"]["group"] == ids[0][2:]]
    return ids


# What Blender may write for one pilot. The installer keeps about 79% of it
# (it packs the normals and the vertex colours), and the game's tests hold an
# installed pilot to 900 KB.
FILE_CAP = 1_150_000

# How wide one of The Real Sheep's pilots may stand. The city's cars seat an
# upright pilot at half the size of its file and shrink one wider than the
# seat; the game's tests refuse a pilot shrunk to under seven tenths, which
# is a file 1.428 wide.
SEAT_WIDE = 1.42


def width(objs):
    xs = [(world_matrix(o) @ v.co).x for o in objs for v in o.data.vertices]
    return round(max(xs) - min(xs), 3)


def job_sheep(style, ids, preview=False):
    import sheep as SH
    from cast import CAST, NEW
    ids = pick(ids)
    meta = {}
    mp = out_dir(style, "glb", "sheep.json")
    if os.path.exists(mp):
        meta = json.load(open(mp))
    budget = {"cartoon": 16000, "hand": 16000, "real": 24000}[style]
    # The astronaut's glass helmet costs bytes the triangle count doesn't show.
    budget_for = lambda sid: budget - 2000 if style == "real" and sid in ("astro", "rocket", "bubble") else budget
    for sid in ids:
        t0 = time.time()
        try:
            want = budget_for(sid)
            for attempt in range(5):
                reset()
                root, body, head, seat = SH.build(style, sid)
                # Parts with a node of their own (Sheep Devil's tail): small, so
                # they count toward the budget but are never thinned.
                extra = [o for o in root.children if o.type == "MESH" and o not in (body, head)]
                more = sum(tris(o) for o in extra)
                n0 = tris(body) + tris(head) + more
                if n0 > want:
                    r = (want - more) / (n0 - more)
                    decimate(body, int(tris(body) * r))
                    decimate(head, int(tris(head) * r))
                if style == "real":
                    bake_ao([body, head] + extra, samples=32, strength=0.8, floor=0.42)
                # sheep- keeps pilots apart from the props (the roster has a "rocket").
                p = os.path.join(out_dir(style, "glb"), "sheep-" + sid + ".glb")
                size = export_glb(p, [root], colors=(style == "real"))
                # The file has a budget too: a pilot made of many loose sheets
                # (wings, capes) has more corners than its triangles suggest,
                # so it is built again with fewer until the file fits.
                if size <= FILE_CAP:
                    break
                log(sid, "is", size, "bytes: building again with fewer triangles")
                want = int(min(want, n0) * min(0.95, FILE_CAP / size * 0.97))
            else:
                log(sid, "is still over", FILE_CAP, "bytes")
            from cast import BY_ID
            node = BY_ID[sid]["node"]
            meta[sid] = dict(node=node, tris=tris(body) + tris(head) + more, bytes=size, pack=seat, wide=width([body, head] + extra))
            if style == "real" and meta[sid]["wide"] > SEAT_WIDE:
                log(sid, "is", meta[sid]["wide"], "wide: over", SEAT_WIDE, "it rides too small in the city's cars")
            if extra:
                # rig part -> node, for the model map: {"tail": "SheepDevil_Tail"}.
                meta[sid]["parts"] = {o.name[len(node) + 1:].lower(): o.name for o in extra}
            log(sid, meta[sid], round(time.time() - t0, 1), "s")
            if preview:
                # The Real Sheep stand upright: frame the whole figure.
                # FF_PREVIEW=<pixels>,<samples> makes the check renders smaller
                # and quicker (they are for looking over a build, never installed).
                px, smp = (int(v) for v in os.environ.get("FF_PREVIEW", "900,48").split(","))
                preview_stage(style, w=px, h=px, samples=smp, **({"target": (0, -0.1, 1.1), "dist": 4.4} if style == "real" else {}))
                render(os.path.join(out_dir(style, "preview"), "sheep-" + sid + ".png"))
        except Exception:
            traceback.print_exc()
            meta[sid] = dict(error=traceback.format_exc()[-800:])
        save_json(mp, meta)


def freestyle(thick=1.6, color="#2a2546"):
    """Ink outlines for Hand of YHWH stills, like the game's ink pass."""
    sc = bpy.context.scene
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = "ABSOLUTE"
    sc.render.line_thickness = thick
    vl = sc.view_layers[0]
    vl.use_freestyle = True
    ls = vl.freestyle_settings.linesets[0] if vl.freestyle_settings.linesets else vl.freestyle_settings.linesets.new("Ink")
    ls.select_by_visibility = True
    ls.select_silhouette = ls.select_border = ls.select_crease = True
    ls.linestyle.color = srgb(color)
    ls.linestyle.thickness = thick
    try:
        m = ls.linestyle.geometry_modifiers.new("wobble", "PERLIN_NOISE_1D")
        m.amplitude = 1.2
        m.frequency = 12
    except Exception:
        pass


BACKDROP = {"cartoon": ("#8fc2ff", "#ffd6f0"), "hand": ("#f3ead6", "#f3ead6"), "real": (None, None)}


def portrait_stage(style, head_objs):
    """A head-and-shoulders portrait for the wardrobe, in the universe's light."""
    # Bounding boxes are stale after build() moved the head's mesh to its pivot.
    bpy.context.view_layer.update()
    for o in head_objs:
        o.data.update()
    pts = [world_matrix(o) @ v.co for o in head_objs for v in o.data.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    c = (lo + hi) / 2
    size = max(hi.x - lo.x, hi.z - lo.z, 0.5)
    d = size * 3.1
    if style == "real":
        # A low sky and a clear sun: with more sky the fill flattens every
        # colour to pastel (a red jacket came out pink).
        sky_world(0.16, 22, 35)
        light("Key", "SUN", (4, -3, 3), (0, 0, 0), 3.0, "#fff1dc", angle=2)
        light("Fill", "AREA", tuple(c + Vector((-2.5, -3, 1))), tuple(c), 60, "#cfe0ff", size=3)
        # 48 samples: the portrait is shown at a third of this size, and the
        # denoiser has cleaned what is left long before that.
        render_setup(480, 480, 48, view="AgX", look="AgX - Punchy")
        ground_plane(mat("FF portrait ground", "#6f7d52", rough=0.9), 40)
    else:
        top, bottom = BACKDROP[style]
        world_color(top, bottom, 1.0 if style == "cartoon" else 1.25)
        light("Key", "SUN", (3, -4, 6), (0, 0, 0), 3.2 if style == "cartoon" else 2.2, "#fff4e0", angle=2 if style == "cartoon" else 8)
        if style == "cartoon":
            light("Rim", "SUN", (-3, 5, 3), (0, 0, 1), 2.2, "#ffd0f0", angle=4)
        render_setup(480, 480, 48, view="Standard")
        if style == "hand":
            freestyle(2.2)
    cam = camera(c + Vector((d * 0.42, -d * 0.9, d * 0.12)), c + Vector((0, 0, -size * 0.06)), 85)
    if style == "real":
        cam.data.dof.use_dof = True
        cam.data.dof.focus_distance = (cam.location - c).length
        cam.data.dof.aperture_fstop = 2.8
    return cam


def job_portraits(style, ids):
    import sheep as SH
    from cast import ART
    ids = pick(ids)
    for sid in ids:
        reset()
        try:
            root, body, head, seat = SH.build(style, sid)
            portrait_stage(style, [head])
            render(os.path.join(out_dir(style, "portraits"), ART[sid] + ".png"))
            log("portrait", sid)
        except Exception:
            traceback.print_exc()


def job_card(style):
    """The universe's card on the switcher: three pilots on their own set."""
    import sheep as SH
    reset()
    objs = []
    # In a row across the camera's view, turned to face it, GodSheep a step forward.
    face = math.atan2(0.62, 0.78)
    for sid, x, fan, fwd in (("party", -1.75, 0.35, 0.0), ("god", 0.0, 0.0, 0.45), ("crazy", 1.75, -0.35, 0.0)):
        root, body, head, seat = SH.build(style, sid)
        root.location = (x * 0.78 + fwd * 0.62, x * 0.62 - fwd * 0.78, 0)
        root.rotation_euler = (0, 0, face + fan)
        objs += [body, head]
    # The Real Sheep stand upright, so their row is framed a little higher.
    preview_stage(style, target=(0, 0, 1.15 if style == "real" else 0.95), dist=8.2, lens=50, w=1280, h=720, samples=96)
    if style == "hand":
        freestyle(2.4)
    render(os.path.join(out_dir(style, "cards"), "card.png"))
    log("card", style)


if __name__ == "__main__":
    a = args()
    gpu()
    job = a[0]
    if job == "sheep":
        job_sheep(a[1], a[2].split(","), len(a) > 3 and a[3] == "preview")
    elif job == "portraits":
        job_portraits(a[1], a[2].split(",") if len(a) > 2 else ["all"])
    elif job == "card":
        job_card(a[1])
    else:
        import props
        props.main(a)
    log("done", job)
