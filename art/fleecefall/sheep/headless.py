"""The cast's scripts without Blender's window, on a machine with no graphics card.

    python3 -m venv venv && . venv/bin/activate && pip install bpy==5.3.1
    python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch 7 --names Aria,Tambor --shots
    python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch 7 --portraits --export

The scripts in this folder were written against the artist's own Blender file, and three things
in that file are made by no script here. A fresh Blender has none of them, so this file makes
stand-ins before it loads the scripts:

- The scene `Fleecefall • GodSheep`, which the cast scene copies its colour settings from, and
  the compositor group `FFH Comp G`, its bloom. Both were set by hand in the artist's file. The
  values here were FITTED, not read from that file: four pilots' test shots rendered here were
  compared with the same shots from the artist's Blender until they agreed (a mean difference
  of about 1.5 levels in 255). They are AgX with the Punchy look, and a bloom at threshold 0.8,
  strength 0.65 and size 0.5. If you have the artist's file, read the true values from it.
- The four materials every pilot's mouth shares (`FFH GS Mouth`, `Teeth`, `Gum`, `Tongue`), which
  the GodSheep's face build leaves behind. They are made here with that build's own calls.

Cycles renders on the processor here, and so does the compositor (its default device needs a
graphics card). The export's bake asks for OptiX and falls back to the processor by itself. On
four cores a test shot takes 20 to 30 seconds, a portrait 6 to 11 minutes and an export about
half a minute. A game model exported here matched the artist's triangle for triangle, and a
model exported twice holds the same triangles (only their order in the file may differ).

Batches 7 and 8 (gallery_b7.py, gallery_b8.py) were built, rendered and exported this way.
"""
import argparse
import os
import sys
import time

import bpy

FILES = ("base.py", "godsheep_face.py", "cast.py", "cast_pilots.py", "wild_flock.py", "gallery.py", "gallery_b2.py",
         "gallery_b3.py", "gallery_b4.py", "gallery_b5.py", "gallery_b6.py", "lowfold.py", "gallery_b7.py", "gallery_b8.py")
LOOK = dict(view_transform='AgX', look='AgX - Punchy', exposure=0.0, gamma=1.0)
BLOOM = {'Type': 'Bloom', 'Quality': 'High', 'Threshold': 0.8, 'Strength': 0.65, 'Size': 0.5, 'Smoothness': 0.1, 'Saturation': 1.0}


def ff_stand_ins():
    """The GodSheep scene's colour settings and its bloom, as fitted (see above)."""
    g = bpy.data.scenes.get('Fleecefall • GodSheep') or bpy.data.scenes.new('Fleecefall • GodSheep')
    for k, v in LOOK.items():
        setattr(g.view_settings, k, v)
    cg = bpy.data.node_groups.get('FFH Comp G')
    if cg is None:
        cg = bpy.data.node_groups.new('FFH Comp G', 'CompositorNodeTree')
        cg.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        rl = cg.nodes.new('CompositorNodeRLayers'); rl.scene = g
        gl = cg.nodes.new('CompositorNodeGlare'); go = cg.nodes.new('NodeGroupOutput')
        for k, v in BLOOM.items():
            gl.inputs[k].default_value = v
        cg.links.new(rl.outputs['Image'], gl.inputs['Image']); cg.links.new(gl.outputs['Image'], go.inputs[0])
        cg.use_fake_user = True
    return g, cg


def ff_load(out, src=None, files=FILES):
    """Make the stand-ins, run the scripts in one namespace, make the shared mouth materials and
    build the stage. Returns the namespace and the window to run its functions in:

        ns, win = ff_load('/tmp/ff-out')
        with bpy.context.temp_override(window=win):
            ns['ga_build'](['Aria'], batch=7)
    """
    src = src or os.path.dirname(os.path.abspath(__file__))
    os.makedirs(out, exist_ok=True)
    ff_stand_ins()
    ns = {'__name__': 'ffh', 'OUT': out}
    for f in files:
        with open(os.path.join(src, f), encoding='utf-8') as fh:
            exec(compile(fh.read(), f, 'exec'), ns)
    win = bpy.context.window_manager.windows[0]
    with bpy.context.temp_override(window=win):
        f2_mat = ns['f2_mat']
        ns['f2_mouth_mat']()
        f2_mat('FFH GS Teeth', '#FFF6E8', rough=0.16, sss=0.12, sss_r=(1.0, 0.8, 0.6), sss_s=0.015, coat=0.6, coat_r=0.05, spec=0.6)
        f2_mat('FFH GS Gum', '#D9506A', rough=0.35, sss=0.3, sss_r=(1.0, 0.3, 0.25), sss_s=0.02, coat=0.35, coat_r=0.12)
        f2_mat('FFH GS Tongue', '#E9536F', rough=0.30, sss=0.35, sss_r=(1.0, 0.3, 0.25), sss_s=0.03, coat=0.4, coat_r=0.15)
        for n in ('FFH GS Mouth', 'FFH GS Teeth', 'FFH GS Gum', 'FFH GS Tongue'):
            bpy.data.materials[n].use_fake_user = True
        sc = ns['c_stage_lineup']()
        sc.render.compositor_device = 'CPU'
    return ns, win


def main(argv):
    ap = argparse.ArgumentParser(description="Build, shoot and export gallery pilots without Blender's window.")
    ap.add_argument('--out', required=True, help='folder for renders; game models go to its glb folder')
    ap.add_argument('--batch', default='8', help='gallery batch: 1 to 8, or lowfold')
    ap.add_argument('--names', default='', help='pilots of that batch, comma separated (default: the whole batch)')
    ap.add_argument('--shots', action='store_true', help='a front and a three-quarter test shot each')
    ap.add_argument('--portraits', action='store_true', help='the full portraits (slow on a processor)')
    ap.add_argument('--export', action='store_true', help='the game models')
    a = ap.parse_args(argv)
    t0 = time.time()
    ns, win = ff_load(a.out)
    batch = int(a.batch) if a.batch.isdigit() else a.batch
    names = [n for n in a.names.split(',') if n] or list(ns['GAL_BATCH'][batch])
    with bpy.context.temp_override(window=win):
        print('built', ns['ga_build'](names, batch=batch))
        if a.shots:
            print('shots', ns['ga_shots'](names, tag='h%s' % a.batch))
        if a.portraits:
            print('portraits', ns['ga_portraits'](names))
        if a.export:
            for N, info in ns['ga_export'](names).items():
                print('export', N, dict((k, info[k]) for k in ('file', 'tris', 'kb', 'zmin', 'game_colours_unused') if k in info))
    print('done in %.0f s' % (time.time() - t0))


if __name__ == '__main__':
    main(sys.argv[1:])
