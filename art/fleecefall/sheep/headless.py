"""The cast's scripts without Blender's window, on a machine with no graphics card.

    python3 -m venv venv && . venv/bin/activate && pip install bpy==5.3.1
    python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch 7 --names Aria,Tambor --shots
    python3 art/fleecefall/sheep/headless.py --out /tmp/ff-out --batch 7 --portraits --export

The scripts in this folder were written against the artist's own Blender file, and three things
in that file are made by no script here. A fresh Blender has none of them, so this file makes
stand-ins before it loads the scripts:

- The scene `Fleecefall • GodSheep`, which the cast scene copies its colour settings from, and
  the compositor group `FFH Comp G`, its bloom. Both were set by hand in the artist's file, and
  the values here were read from that file on 19 December 2026: AgX with the Punchy look at an
  exposure of -0.15, and a bloom at threshold 0.9, strength 0.8 and size 0.7.
- The four materials every pilot's mouth shares (`FFH GS Mouth`, `Teeth`, `Gum`, `Tongue`), which
  the GodSheep's face build leaves behind. They are made here with that build's own calls.

A fourth thing has no stand-in: GodSheep's finished head, which he and BeetjiceeSheep wear. Those
two are built in the artist's file only.

And one step that file once ran is run here too: c_test_stage, the first test rig. The stage
build hides its lamps and its floor, but its world stays, a soft lilac light from all round, and
every picture from the artist's file has it. Without it a pilot comes out two to four levels in
255 darker, most of all in blue. With it, and the values above, the scene built here is the
artist's scene: on the artist's machine, in a new Blender session with only these scripts,
full-size portraits of Kiri, Sumi and Morel came out as the artist's own (96 pixels in 100 equal,
none more than two levels away), and rendered here at half size they agree with the artist's,
halved, to about one level (1.1 to 1.3 on average), with no offset either way. Until 19 December
2026 this file had neither: the look was fitted against test shots (exposure 0, bloom 0.8, 0.65
and 0.5), which made up for the missing light with a brighter picture.

Cycles renders on the processor here, and so does the compositor (its default device needs a
graphics card). The export's bake asks for OptiX and falls back to the processor by itself. On
four cores a test shot takes 20 to 30 seconds, a portrait 6 to 11 minutes and an export about
half a minute. A model exported twice holds the same triangles (only their order in the file
may differ), and six pilots of batch 6 exported here hold 99.2 to 100% of the triangles of the
artist's own exports (the README says where the rest come from). A pilot that has shipped keeps
his model.

Batches 7 and 8 (gallery_b7.py, gallery_b8.py) were built and exported this way. Their portraits
were first rendered this way too, with the fitted values, and then again on the artist's machine
in the scene described above: the wardrobe portraits and the batch pictures are cut from those.

--coplanar lists the faces of the built pilots that share a plane (see coplanar.py). --batch all
builds every pilot but those two, one at a time, and fails if one does not build: run it after
adding a script, because the scripts share one namespace and a new name can replace an old one.
"""
import argparse
import os
import sys
import time
import traceback

import bpy

FILES = ("base.py", "godsheep_face.py", "cast.py", "cast_pilots.py", "wild_flock.py", "gallery.py", "gallery_b2.py",
         "gallery_b3.py", "gallery_b4.py", "gallery_b5.py", "gallery_b6.py", "lowfold.py", "gallery_b7.py", "gallery_b8.py")
LOOK = dict(view_transform='AgX', look='AgX - Punchy', exposure=-0.15, gamma=1.0)
BLOOM = {'Type': 'Bloom', 'Quality': 'High', 'Threshold': 0.9, 'Strength': 0.8, 'Size': 0.7, 'Smoothness': 0.1, 'Saturation': 1.0}


def ff_stand_ins():
    """The GodSheep scene's colour settings and its bloom, as read from the artist's file (see above)."""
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
        ns['c_test_stage']()               # the world's light (the stage build hides this rig's lamps and floor, and keeps the light)
        sc = ns['c_stage_lineup']()
        sc.render.compositor_device = 'CPU'
    return ns, win


def ff_build_all(ns):
    """Build every pilot, one at a time: the starters' lineup, the Wild Flock and each gallery
    batch. The scripts share one namespace, so a name a later script defines replaces an earlier
    script's, and an earlier pilot whose builder was replaced no longer builds: this is the check.
    Returns the seconds each pilot took, the error of each that failed, and the pilots left out
    (GodSheep and BeetjiceeSheep wear GodSheep's finished head, which only the artist's file has)."""
    plan = [(N, lambda N=N: ns['c_lineup_build']([N])) for N, _ in ns['LINEUP']]
    plan += [(N, lambda N=N: ns['w_build']([N])) for N in ns['FLOCK']]
    plan += [(N, lambda N=N, b=b: ns['ga_build']([N], batch=b)) for b, names in ns['GAL_BATCH'].items() for N in names]
    has_head = bpy.data.objects.get('FFH GS head') is not None
    took = {}; failed = {}; left_out = []
    for N, build in plan:
        if not has_head and (N == 'God' or ns['CAST'][N].get('from_gs')):
            left_out.append(N)
            continue
        t0 = time.time()
        try:
            build()
            took[N] = round(time.time() - t0, 1); failed.pop(N, None)
        except Exception:
            failed[N] = traceback.format_exc()
    return took, failed, left_out


def main(argv):
    ap = argparse.ArgumentParser(description="Build, shoot and export gallery pilots without Blender's window.")
    ap.add_argument('--out', required=True, help='folder for renders; game models go to its glb folder')
    ap.add_argument('--batch', default='8', help='gallery batch: 1 to 8, or lowfold; or all, which builds every pilot '
                    '(the starters, the flock and every batch) to show that the scripts still build together')
    ap.add_argument('--names', default='', help='pilots of that batch, comma separated (default: the whole batch)')
    ap.add_argument('--shots', action='store_true', help='a front and a three-quarter test shot each')
    ap.add_argument('--portraits', action='store_true', help='the full portraits (slow on a processor)')
    ap.add_argument('--export', action='store_true', help='the game models')
    ap.add_argument('--coplanar', action='store_true', help='list the faces that share a plane (see coplanar.py)')
    a = ap.parse_args(argv)
    batch = int(a.batch) if a.batch.isdigit() else a.batch
    if batch == 'all' and (a.names or a.shots or a.portraits or a.export):
        ap.error('--batch all builds every pilot and no more (add --coplanar to list shared planes); shoot and export one batch at a time')
    t0 = time.time()
    ns, win = ff_load(a.out)
    failed = {}
    with bpy.context.temp_override(window=win):
        if batch == 'all':
            took, failed, left_out = ff_build_all(ns)
            print('built', took)
            if left_out:
                print("left out (they wear GodSheep's finished head, which only the artist's file has):", ', '.join(left_out))
            names = [N for N in ns['CAST'] if N in took]
        else:
            names = [n for n in a.names.split(',') if n] or list(ns['GAL_BATCH'][batch])
            print('built', ns['ga_build'](names, batch=batch))
        if a.coplanar:
            sys.dont_write_bytecode = True
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
            import coplanar
            coplanar.pilot_report(ns, names)
        if a.shots:
            print('shots', ns['ga_shots'](names, tag='h%s' % a.batch))
        if a.portraits:
            print('portraits', ns['ga_portraits'](names))
        if a.export:
            for N, info in ns['ga_export'](names).items():
                print('export', N, dict((k, info[k]) for k in ('file', 'tris', 'kb', 'zmin', 'game_colours_unused') if k in info))
    for N, err in failed.items():
        print('FAILED', N)
        print(err)
    print('done in %.0f s' % (time.time() - t0))
    if failed:
        sys.exit('%d of %d pilots did not build: %s' % (len(failed), len(ns['CAST']), ', '.join(failed)))


if __name__ == '__main__':
    main(sys.argv[1:])
