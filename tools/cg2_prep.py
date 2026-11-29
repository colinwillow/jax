# His Mixamo-rigged cyber girl GLB (decompressed: gltf-transform copy) -> the game rig: the dummy Icosphere dropped, scaled to 1.75 m, WEAPON
# BONES in both hands (weapon_root_left/right + weapon_tip/_2 at the palm, pointing forward through the fist), and the RIBBON chains on the
# front and back tabards (ribbon_f_0..2 / ribbon_b_0..2, their cloth re-weighted down the chain; same picks as tools/cg_convert.py).
#   bl/bin/python cg2_prep.py in.glb out.glb
import bpy, sys
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A[0])
for o in [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.vertices) < 100]: bpy.data.objects.remove(o)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; me = [o for o in bpy.data.objects if o.type == 'MESH'][0]
mw = me.matrix_world; VG = me.vertex_groups
def g(n): return VG.get(n) or VG.new(name=n)
# the ribbons (picked in the model's own 1 m scale, before the scale-up)
RIB = [('ribbon_f', lambda y: y < -0.075, .545, .335, 0), ('ribbon_b', lambda y: y > 0.05, .565, .33, .6)]
HIP = ('mixamorig_Hips', 'mixamorig_Spine', 'mixamorig_Spine1')
idx = {v.index: v.name for v in VG}; picked = {}
for v in me.data.vertices:
  p = mw @ v.co
  if abs(p.x) > .034: continue
  ws = {idx[ge.group]: ge.weight for ge in v.groups}; tot = sum(ws.values()) or 1; hip = sum(w for n, w in ws.items() if n in HIP) / tot
  for nm, side, zt, zb, hmin in RIB:
    if side(p.y) and zb - .01 <= p.z <= zt and hip >= hmin: picked.setdefault(nm, []).append((v.index, p.z, zt, zb))
for nm, lst in picked.items():
  print('RIB', nm, len(lst), 'verts')
  for vi, z, zt, zb in lst:
    u = max(0, min(1, (zt - z) / (zt - zb))); keep = max(0, 1 - u * 4); v = me.data.vertices[vi]
    for ge in v.groups: ge.weight *= keep
    f = u * 3; k = min(2, int(f)); t = f - k
    g(f'{nm}_{k}').add([vi], (1 - keep) * (1 - t if k < 2 else 1), 'ADD')
    if k < 2: g(f'{nm}_{k + 1}').add([vi], (1 - keep) * t, 'ADD')
bpy.context.view_layer.objects.active = arm; arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; inv = arm.matrix_world.inverted()
for nm, lst in picked.items():
  zt, zb = lst[0][2], lst[0][3]; y = sum((mw @ me.data.vertices[vi].co).y for vi, *_ in lst) / len(lst)
  for k in range(3):
    b = eb.new(f'{nm}_{k}'); b.head = inv @ Vector((0, y, zt - (zt - zb) * k / 3)); b.tail = inv @ Vector((0, y, zt - (zt - zb) * (k + 1) / 3)); b.use_deform = True
    b.parent = eb['mixamorig_Hips'] if k == 0 else eb[f'{nm}_{k - 1}']
for side, S, tip in (('l', 'Left', 'weapon_tip'), ('r', 'Right', 'weapon_tip_2')):
  hand = eb[f'mixamorig_{S}Hand']; mid = eb.get(f'mixamorig_{S}HandMiddle1'); palm = (hand.head + mid.head) / 2 if mid else hand.tail
  L = (hand.tail - hand.head).length; fwd = inv.to_3x3() @ Vector((0, -1, 0)); fwd.normalize()
  r = eb.new('weapon_root_' + ('left' if side == 'l' else 'right')); r.head = palm; r.tail = palm + fwd * L; r.parent = hand; r.use_deform = False
  t = eb.new(tip); t.head = r.tail; t.tail = r.tail + fwd * L; t.parent = r; t.use_deform = False
bpy.ops.object.mode_set(mode='OBJECT')
# scale to 1.75 m
zs = [(mw @ v.co).z for v in me.data.vertices]; k = 1.75 / (max(zs) - min(zs))
arm.scale = [s * k for s in arm.scale]; arm.location = arm.location * k
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
print('PREP scale x%.3f, bones %d' % (k, len(arm.data.bones)))
bpy.ops.export_scene.gltf(filepath=A[1], export_animations=False, export_image_format='AUTO')
