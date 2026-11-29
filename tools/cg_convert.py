# The cyber girl's Auto-Rig Pro .blend (Blender 5.0) -> a clean game skeleton GLB, done in bpy 5.x because Blender 4.0 (ARP's exporter)
# cannot read a 5.0 file:
#  1. TWIST weights folded into their main bones (what ARP's own game export does with twist off)
#  2. RIBBON chains added: the front and back tabards get 3 bones each (ribbon_f_0..2 / ribbon_b_0..2), their cloth re-weighted down the chain
#     (verts picked by position + "mostly on the hips/spine", so the thighs are never taken), for a spring sim in the game
#  3. the 68 deform bones re-parented into a plain body hierarchy; every control bone, constraint and the ARP widgets dropped
#  4. GLB out (deform skeleton + skinned mesh); then tools/arp_prep.py names the fingers, scales to 1.75 m and adds the weapon bones
#   bl/bin/python cg_convert.py in.blend out.glb
import bpy, sys, bmesh
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.open_mainfile(filepath=A[0])
rig = bpy.data.objects['rig']; me = bpy.data.objects['cyber_girl']
for o in list(bpy.data.objects):
  if o not in (rig, me): bpy.data.objects.remove(o)
VG = me.vertex_groups
def g(n): return VG.get(n) or VG.new(name=n)
mw = me.matrix_world
# 1. twist -> main
TW = {}
for s in 'lr': TW.update({f'thigh_twist.{s}': f'thigh_stretch.{s}', f'leg_twist.{s}': f'leg_stretch.{s}', f'forearm_twist.{s}': f'forearm_stretch.{s}', f'c_arm_twist_offset.{s}': f'arm_stretch.{s}'})
idx = {v.index: v for v in VG}
for v in me.data.vertices:
  for ge in list(v.groups):
    n = idx[ge.group].name
    if n in TW and ge.weight > 0: g(TW[n]).add([v.index], ge.weight, 'ADD')
for n in TW:
  if VG.get(n): VG.remove(VG[n])
# 2. the ribbons: (name, side y test, z top, z bottom)
RIB = [('ribbon_f', lambda y: y < -0.075, .545, .335, 0), ('ribbon_b', lambda y: y > 0.05, .565, .33, .6)]   # front: ahead of the body (its cloth was partly on the thighs); back: mostly on the hips
idx = {v.index: v.name for v in VG}
HIP = ('root.x', 'spine_01.x', 'spine_02.x')
picked = {}
for v in me.data.vertices:
  p = mw @ v.co
  if abs(p.x) > .034: continue
  ws = {idx[ge.group]: ge.weight for ge in v.groups}
  tot = sum(ws.values()) or 1; hip = sum(w for n, w in ws.items() if n in HIP) / tot
  for nm, side, zt, zb, hmin in RIB:
    if side(p.y) and zb - .01 <= p.z <= zt and hip >= hmin: picked.setdefault(nm, []).append((v.index, p.z, zt, zb))
for nm, lst in picked.items():
  print('RIB', nm, len(lst), 'verts')
  for vi, z, zt, zb in lst:
    u = max(0, min(1, (zt - z) / (zt - zb)))            # 0 at the belt, 1 at the hem
    keep = max(0, 1 - u * 4)                             # the top quarter stays with the hips
    v = me.data.vertices[vi]
    for ge in v.groups: ge.weight *= keep
    f = u * 3; k = min(2, int(f)); t = f - k            # spread over the 3 bones
    g(f'{nm}_{k}').add([vi], (1 - keep) * (1 - t if k < 2 else 1), 'ADD')
    if k < 2: g(f'{nm}_{k + 1}').add([vi], (1 - keep) * t, 'ADD')
# 3. the skeleton
bpy.context.view_layer.objects.active = rig; rig.select_set(True)
for pb in rig.pose.bones:
  for c in list(pb.constraints): pb.constraints.remove(c)
if rig.animation_data: rig.animation_data_clear()
bpy.ops.object.mode_set(mode='EDIT'); eb = rig.data.edit_bones
P = {'spine_01.x': 'root.x', 'spine_02.x': 'spine_01.x', 'spine_03.x': 'spine_02.x', 'neck.x': 'spine_03.x', 'head.x': 'neck.x'}
for s in 'lr':
  P.update({f'thigh_stretch.{s}': 'root.x', f'leg_stretch.{s}': f'thigh_stretch.{s}', f'foot.{s}': f'leg_stretch.{s}', f'toes_01.{s}': f'foot.{s}',
    f'shoulder.{s}': 'spine_03.x', f'arm_stretch.{s}': f'shoulder.{s}', f'forearm_stretch.{s}': f'arm_stretch.{s}', f'hand.{s}': f'forearm_stretch.{s}',
    f'thumb1.{s}': f'hand.{s}', f'c_thumb2.{s}': f'thumb1.{s}', f'c_thumb3.{s}': f'c_thumb2.{s}'})
  for f in ('pinky', 'ring', 'middle', 'index'):
    P.update({f'c_{f}1_base.{s}': f'hand.{s}', f'{f}1.{s}': f'c_{f}1_base.{s}', f'c_{f}2.{s}': f'{f}1.{s}', f'c_{f}3.{s}': f'c_{f}2.{s}'})
inv = rig.matrix_world.inverted()
for nm, lst in picked.items():
  zt, zb = lst[0][2], lst[0][3]; ys = [mw @ me.data.vertices[vi].co for vi, *_ in lst]; y = sum(q.y for q in ys) / len(ys)
  for k in range(3):
    b = eb.new(f'{nm}_{k}'); b.head = inv @ Vector((0, y, zt - (zt - zb) * k / 3)); b.tail = inv @ Vector((0, y, zt - (zt - zb) * (k + 1) / 3)); b.use_deform = True
    P[b.name] = 'root.x' if k == 0 else f'{nm}_{k - 1}'
for n, par in P.items():
  if n in eb and par in eb: eb[n].use_connect = False; eb[n].parent = eb[par]
keep = set(P) | {'root.x'}
for b in list(eb):
  if b.name not in keep: eb.remove(b)
eb['root.x'].parent = None
# ARP's raw root.x points DOWN (its game export turns it up like Mixamo's Hips); the bake lines rest directions up with the donor's, so a
# down-pointing hip bone flipped her pelvis and folded her over. Point it up (same length, roll kept).
r = eb['root.x']; L = (r.tail - r.head).length; up = (inv.to_3x3() @ Vector((0, 0, 1))).normalized(); rl = r.roll; r.tail = r.head + up * L; r.roll = rl
bpy.ops.object.mode_set(mode='OBJECT')
print('BONES', len(rig.data.bones), 'GROUPS', len(VG))
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); me.select_set(True)
bpy.ops.export_scene.gltf(filepath=A[1], use_selection=True, export_animations=False, export_image_format='AUTO')
