# Mixamo FBX downloads -> donor GLBs (armature + ONE action) the bake and the pose picker read, many in one Blender run:
#   bl/bin/python fbx2clip.py -- jobs.json        jobs: [{ "in": "x.fbx", "out": "x.glb", "from": 0.4, "to": 2.1 }]  (from / to: seconds, optional)
# A window cuts the action to [from, to] and moves it to start at frame 0 (30 fps), so a trimmed game clip keeps its own timing.
import bpy, sys, json, os
jobs = json.load(open(sys.argv[sys.argv.index('--') + 1]))
FPS = 30

def fcurves(act):  # bpy 5: an action's curves live in layers -> strips -> channelbags
    try: return list(act.fcurves)
    except AttributeError: pass
    out = []
    for L in act.layers:
        for s in L.strips:
            for cb in s.channelbags: out += list(cb.fcurves)
    return out

ok = 0
for j in jobs:
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = FPS
        bpy.ops.import_scene.fbx(filepath=j['in'])
        arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
        acts = list(bpy.data.actions)
        act = arm.animation_data.action if arm.animation_data and arm.animation_data.action else acts[0]
        for x in acts:
            if x is not act: bpy.data.actions.remove(x)
        f0, f1 = act.frame_range
        if j.get('from') is not None:
            a, b = f0 + j['from'] * FPS, f0 + j['to'] * FPS
            for fc in fcurves(act):
                v0, v1 = fc.evaluate(a), fc.evaluate(b)
                for k in [k for k in fc.keyframe_points if k.co.x < a - 1e-3 or k.co.x > b + 1e-3][::-1]: fc.keyframe_points.remove(k)
                # the window's ends exactly (a window rarely lands on a key)
                fc.keyframe_points.insert(a, v0, options={'FAST'}); fc.keyframe_points.insert(b, v1, options={'FAST'})
                for k in fc.keyframe_points: k.co.x -= a; k.handle_left.x -= a; k.handle_right.x -= a
                fc.update()
        for o in bpy.data.objects: o.select_set(o.type == 'ARMATURE')
        os.makedirs(os.path.dirname(j['out']) or '.', exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=j['out'], use_selection=True, export_animations=True, export_skins=True)
        ok += 1; print('CLIP', os.path.basename(j['out']), '%.2f s' % ((act.frame_range[1] - act.frame_range[0]) / FPS), flush=True)
    except Exception as e:
        print('CLIP FAILED', j['in'], e, flush=True)
print('CLIPS %d / %d' % (ok, len(jobs)))
