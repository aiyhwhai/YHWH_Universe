# Stills in ink and cel: Hand of YHWH's portraits and its card, drawn the way
# the game draws that universe (fleecefall/universes/hand-of-yhwh/look.js).
#
# Blender does not shade these pictures. It measures the scene four times, one
# sample to the pixel at three times the size: the flat colour of every
# surface, the sunlight that reaches it (with the shadows things cast on each
# other), which way it faces, and how far off it is. From those the picture is
# drawn here as the game's finish draws a frame: two flat tones with a hard
# edge that breaks into halftone dots, a third and deeper tone underneath
# things, a black line where depth steps and a finer one where two colours
# meet, heavier here and lighter there like a brush pen. What is painted flat
# in the game (eyes, glints, ink, glow) is painted flat here.
import math, os
import numpy as np
import bpy
from mathutils import Vector
from common import *

INK = "#0f0d18"
PAPER = "#fffdf6"
# What shade does to a colour, where it begins, the half width of the dotted
# band and where the deep tone begins: look.js's SHADE, DEEP and BAND.
SHADE = (0.4, 0.43, 0.74)
DEEP = (0.2, 0.21, 0.46)
BAND = (0.6, 0.13, 0.27)
# The game's lights in that universe: sun, sky, and what the ground gives back.
SUN, SKY, GROUND = 2.4, 1.5, 0.5
PAINTED = ("ink", "eye", "shine", "glow")
FAR = 1.0e4


def _rig(m):
    """Give a material the flat shaders the four measurements need; returns
    {pass: shader socket} and the material's output socket."""
    nt = m.node_tree
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
    if out is None:
        return None
    kind = m.get("ff_kind", "base")
    colour = srgb(m.get("ff_color", "#ffffff")) if m.get("ff_color") else tuple(m.diffuse_color[:3])
    alpha = m.diffuse_color[3]
    new = nt.nodes.new

    def emit(colour=(1, 1, 1), strength=1.0):
        e = new("ShaderNodeEmission")
        e.inputs["Color"].default_value = (*colour, 1)
        e.inputs["Strength"].default_value = strength
        return e

    def thin(shader, a):
        """shader seen through as much as the material is (glass, mist)."""
        if a >= 0.999:
            return shader.outputs[0]
        mx, tr = new("ShaderNodeMixShader"), new("ShaderNodeBsdfTransparent")
        mx.inputs[0].default_value = a
        nt.links.new(tr.outputs[0], mx.inputs[1])
        nt.links.new(shader.outputs[0], mx.inputs[2])
        return mx.outputs[0]
    # What glows here is a measurement, not a lamp: left among the lights, it
    # would take samples from the sun, and at one sample that is noise.
    m.cycles.emission_sampling = "NONE"
    passes = {}
    passes["colour"] = thin(emit(colour), alpha)
    if kind in PAINTED:
        passes["light"] = thin(emit(strength=8.0), alpha)
    else:
        d = new("ShaderNodeBsdfDiffuse")
        d.inputs["Color"].default_value = (1, 1, 1, 1)
        passes["light"] = thin(d, alpha)
    # Which way it faces. Glass does not say: what is behind it does.
    geo, vm, e = new("ShaderNodeNewGeometry"), new("ShaderNodeVectorMath"), emit()
    vm.operation = "MULTIPLY_ADD"
    vm.inputs[1].default_value = (0.5, 0.5, 0.5)
    vm.inputs[2].default_value = (0.5, 0.5, 0.5)
    nt.links.new(geo.outputs["Normal"], vm.inputs[0])
    nt.links.new(vm.outputs[0], e.inputs["Color"])
    passes["normal"] = thin(e, 0.0 if alpha < 0.999 else 1.0)
    # How far off it is. Glass has an outline of its own, so it counts.
    cam, e = new("ShaderNodeCameraData"), emit()
    nt.links.new(cam.outputs["View Z Depth"], e.inputs["Strength"])
    passes["depth"] = e.outputs[0]
    return passes, out.inputs["Surface"]


def _read(path):
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    a = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(a)
    bpy.data.images.remove(img)
    return a.reshape(h, w, 4)[::-1].astype(np.float64)


def measure(w, h, sun_dir, ss=3, tmp=None, shadows=None):
    """Render the scene's four measurements at ss times (w, h): colour (rgba,
    linear), light (the sun on it, 0..1; painted is True where the game paints
    flat), normal (xyz) and depth. shadows: the objects that cast them (all,
    when None); a drawing wants few, and none from small things."""
    sc = bpy.context.scene
    tmp = tmp or os.path.join(bpy.app.tempdir, "ff_cel")
    os.makedirs(tmp, exist_ok=True)
    render_setup(w * ss, h * ss, 1, view="Standard", film_transparent=True)
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.max_bounces = 0
    sc.cycles.transparent_max_bounces = 12
    sc.cycles.pixel_filter_type = "BOX"
    sc.render.use_freestyle = False
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "32"
    sc.render.image_settings.color_mode = "RGBA"
    # No light but the sun: the sky's share is worked out from the normals.
    wd = bpy.data.worlds.get("FF Cel") or bpy.data.worlds.new("FF Cel")
    wd.use_nodes = True
    wd.node_tree.nodes["Background"].inputs["Color"].default_value = (0, 0, 0, 1)
    # (Strength 0, and no light tree: a black sky that is still one of the
    # lights takes half the samples, and at one sample half the pixels.)
    wd.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0
    sc.world = wd
    sc.cycles.use_light_tree = False
    for o in list(bpy.data.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o, do_unlink=True)
    # A sun of strength pi lights a white surface that faces it to exactly 1.
    s = Vector(sun_dir).normalized()
    light("Sun", "SUN", tuple(s * 20), (0, 0, 0), math.pi, "#ffffff", angle=0)
    if shadows is not None:
        for o in bpy.data.objects:
            if o.type == "MESH":
                o.visible_shadow = o in shadows
    rigs = []
    for m in bpy.data.materials:
        if m.use_nodes and m.users:
            r = _rig(m)
            if r:
                rigs.append((m, r[0], r[1], r[1].links[0].from_socket if r[1].links else None))
    out = {}
    try:
        for name in ("colour", "light", "normal", "depth"):
            for m, passes, surface, _ in rigs:
                m.node_tree.links.new(passes[name], surface)
            p = os.path.join(tmp, name + ".exr")
            sc.render.filepath = p
            bpy.ops.render.render(write_still=True)
            out[name] = _read(p)
    finally:
        for m, passes, surface, was in rigs:
            if was is not None:
                m.node_tree.links.new(was, surface)
    cover = out["colour"][..., 3] > 0.004
    # Seen through glass against the empty backdrop, a measurement comes back
    # thinned by the glass: it is what it was before.
    la = out["light"][..., 3]
    lit = np.where(la > 0.004, out["light"][..., 0] / np.maximum(la, 0.004), 0)
    faces = out["normal"][..., 3:4] > 0.5
    normal = np.where(faces, out["normal"][..., :3] * 2 - 1, np.array([0.0, 0.0, 0.3]))
    return dict(colour=out["colour"], sun=np.clip(lit, 0, 1), painted=lit > 4.0, normal=normal, depth=np.where(out["depth"][..., 3] > 0.5, out["depth"][..., 0], FAR), cover=cover)


def sun_for(cam, left=0.42, up=0.5, toward=0.76):
    """Where the sun stands for a still: over the viewer's left shoulder, so
    the shade falls down and to the right, as a page is lit."""
    q = cam.rotation_euler.to_quaternion()
    return q @ Vector((-left, up, toward))


def _smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _shade(c, k):
    s = c * np.array(k)
    l = (s * np.array([0.299, 0.587, 0.114])).sum(-1, keepdims=True)
    return np.maximum(l + (s - l) * 1.18, 0)


def _at(a, dy, dx):
    """a moved by (dy, dx), its edge held."""
    h, w = a.shape[:2]
    ys = np.clip(np.arange(h) + dy, 0, h - 1)
    xs = np.clip(np.arange(w) + dx, 0, w - 1)
    return a[ys][:, xs]


def _sobel(a, r):
    """The size of a's gradient, by Sobel's weights, read r pixels out."""
    gx = gy = 0
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            if i == 0 and j == 0:
                continue
            t = _at(a, j * r, i * r)
            gx = gx + t * (i * (2.0 if j == 0 else 1.0))
            gy = gy + t * (j * (2.0 if i == 0 else 1.0))
    g = gx * gx + gy * gy
    return np.sqrt(g.sum(-1) if g.ndim == 3 else g)


def _most(a, r):
    out = a
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            out = np.maximum(out, _at(a, j * r, i * r))
    return out


def _step(d, r):
    """Is there a step in depth here, and not just a slope? (look.js's ffStep.)
    Flat ground running to the horizon changes depth fast from one pixel to
    the next, but evenly: what it gains on one side of a pixel it loses on the
    other. At the rim of a thing all the change is on one side."""
    out = 0
    for dy, dx in ((0, r), (r, 0)):
        a, b = _at(d, dy, dx), _at(d, -dy, -dx)
        out = np.maximum(out, np.abs(a + b - 2 * d) / np.maximum(np.abs(a - b), d * 0.0005))
    return _smooth(0.25, 0.6, out)


def noise2(h, w, scale, seed=1):
    """Smooth noise in 0..1, one lump about every `scale` pixels."""
    rs = np.random.RandomState(seed)
    gh, gw = int(h / scale) + 3, int(w / scale) + 3
    g = rs.rand(gh, gw)
    y, x = np.arange(h) / scale, np.arange(w) / scale
    yi, xi = y.astype(int), x.astype(int)
    fy, fx = y - yi, x - xi
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a = g[yi][:, xi] * (1 - fx) + g[yi][:, xi + 1] * fx
    b = g[yi + 1][:, xi] * (1 - fx) + g[yi + 1][:, xi + 1] * fx
    return a * (1 - fy)[:, None] + b * fy[:, None]


def draw(m, ss=3, thick=2.2, dot=5.5, seed=1):
    """The picture, from measure()'s arrays: premultiplied rgba, linear, still
    at ss times the size. thick and dot are in pixels of the finished still."""
    c = m["colour"][..., :3]
    a = m["colour"][..., 3:4]
    # Emission seen through glass comes back premultiplied: the flat colour is what it was before.
    flat = np.where(a > 0.004, c / np.maximum(a, 0.004), 0)
    h, w = flat.shape[:2]
    n = m["normal"]
    sky = GROUND + (1 - GROUND) * (0.5 + 0.5 * np.clip(n[..., 2], -1, 1))
    lit = (SUN * m["sun"] + SKY * sky) / math.pi
    lit = np.where(m["painted"], 2.0, np.clip(lit, 0, 2.0))
    # Tones.
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float64)
    tone = 1 - _smooth(BAND[0] - BAND[1], BAND[0] + BAND[1], lit)
    cell = dot * ss
    gx, gy = (0.7071 * xx - 0.7071 * yy) / cell, (0.7071 * xx + 0.7071 * yy) / cell
    r = np.hypot(gx - np.floor(gx) - 0.5, gy - np.floor(gy) - 0.5)
    rad, aa = 0.8 * np.sqrt(tone), 0.75 / cell
    dots = (1 - _smooth(rad - aa, rad + aa, r)) * (tone > 0.004)
    deep = 1 - _smooth(BAND[2] - 0.02, BAND[2] + 0.02, lit)
    col = flat + (_shade(flat, SHADE) - flat) * dots[..., None]
    col = col + (_shade(flat, DEEP) - col) * deep[..., None]
    l = (col * np.array([0.299, 0.587, 0.114])).sum(-1, keepdims=True)
    col = np.maximum(l + (col - l) * 1.1, 0)
    # Ink: heavier here and lighter there along a line, as the pen is pressed.
    # A line is read at a few widths, and each pixel takes its own from the
    # two nearest the pen's weight there.
    press = 0.6 + 0.85 * noise2(h, w, 30 * ss, seed)
    d = m["depth"]
    alpha1 = np.where(m["painted"], 1.0, 0.0)
    radii = sorted({max(1, int(round(thick * ss * k))) for k in (0.34, 0.6, 0.85, 1.1, 1.45)})
    # A thing far off is drawn with a finer nib than one close by. The nearer
    # side of a line says how far off the thing is: a figure's outline is as
    # heavy against the empty page as against its own arm.
    near = -_most(-d, radii[-1])
    nib = 1 - 0.5 * _smooth(5.0, 22.0, near)
    want = np.clip(thick * ss * press * nib, radii[0], radii[-1])
    sq = np.sqrt(np.clip(flat, 0, None)) * (a > 0.004)
    lines = []
    for rr in radii:
        # A step in depth takes ink, a slope none: otherwise ground seen at a
        # low angle is inked solid. (The game asks this only of what is far
        # off; a still is looked at longer, and asks it everywhere.)
        rim = _smooth(0.14, 0.3, _sobel(d, rr) / np.maximum(d, 0.001)) * _step(d, rr)
        fine = max(1, int(round(rr * 0.55)))
        seam = _sobel(sq, fine)
        painted = _smooth(0.985, 0.995, _most(alpha1, fine))
        land = _most(m["cover"].astype(float), fine) > 0
        lines.append(np.maximum(rim, _smooth(0.5, 0.95, seam) * 0.92 * land * (1 - painted)))
    line = lines[0]
    for i in range(1, len(radii)):
        t = np.clip((want - radii[i - 1]) / max(1e-6, radii[i] - radii[i - 1]), 0, 1)
        line = np.where(want > radii[i - 1], lines[i - 1] + (lines[i] - lines[i - 1]) * t, line)
    # A still is looked at longer than a frame: the line is inked hard, with
    # no grey in it (the picture is three times the size here, and shrinking
    # it smooths the edge).
    line = _smooth(0.42, 0.58, line)
    ink = np.array(srgb(INK))
    cover = np.clip(a[..., 0], 0, 1)
    alpha = np.maximum(cover, line)
    rgb = col * cover[..., None]
    rgb = rgb + (ink * alpha[..., None] - rgb) * line[..., None]
    return np.dstack([rgb, alpha])


def shrink(img, ss):
    h, w = img.shape[0] // ss, img.shape[1] // ss
    return img[:h * ss, :w * ss].reshape(h, ss, w, ss, -1).mean((1, 3))


def over(top, under):
    """Premultiplied rgba over rgb."""
    return top[..., :3] + under * (1 - top[..., 3:4])


def encode(rgb):
    rgb = np.clip(rgb, 0, 1)
    return np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)


def save_png(path, rgb, alpha=None):
    """rgb: linear, top row first. With alpha it is premultiplied."""
    h, w = rgb.shape[:2]
    if alpha is not None:
        rgb = np.where(alpha[..., None] > 1e-4, rgb / np.maximum(alpha[..., None], 1e-4), 0)
    px = np.dstack([encode(rgb), np.ones((h, w)) if alpha is None else np.clip(alpha, 0, 1)])[::-1]
    img = bpy.data.images.new("ff_still", w, h, alpha=True)
    img.alpha_mode = "STRAIGHT"
    img.pixels.foreach_set(px.astype(np.float32).ravel())
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)
    return path


# ---- backdrops ------------------------------------------------------------------
def burst(h, w, colour, centre=(0.5, 0.56), seed=1, rays=46):
    """A comic panel's backdrop: one flat colour, a burst of paler rays from
    behind the figure and halftone dots thickening toward the bottom corner."""
    base = np.array(srgb(colour))
    pale = base + (1 - base) * 0.42
    deep = _shade(base[None, None, :], (0.62, 0.64, 0.86))[0, 0]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float64)
    dx, dy = (xx + 0.5) / w - centre[0], (yy + 0.5) / h - centre[1]
    ang = np.arctan2(dy, dx)
    rs = np.random.RandomState(seed)
    edges = np.sort(rs.rand(rays) * math.tau - math.pi)
    width = 0.022 + 0.05 * rs.rand(rays)
    ray = np.zeros((h, w))
    aa = 1.5 / (np.hypot(dx * w, dy * h) + 1e-6)
    for e, wd in zip(edges, width):
        da = np.abs((ang - e + math.pi) % math.tau - math.pi)
        ray = np.maximum(ray, np.clip((wd / 2 - da) / aa + 0.5, 0, 1))
    img = base + (pale - base) * ray[..., None]
    # Dots: bigger toward the bottom right, none in the top left.
    cell = max(5.0, w / 60)
    gx, gy = (0.7071 * xx - 0.7071 * yy) / cell, (0.7071 * xx + 0.7071 * yy) / cell
    r = np.hypot(gx - np.floor(gx) - 0.5, gy - np.floor(gy) - 0.5)
    grow = np.clip(((xx / w) * 0.55 + (yy / h) * 1.0 - 0.72) / 0.6, 0, 1)
    rad = 0.62 * np.sqrt(grow)
    dots = np.clip((rad - r) * cell / 1.5 + 0.5, 0, 1) * (grow > 0.002)
    return img + (deep - img) * dots[..., None]
