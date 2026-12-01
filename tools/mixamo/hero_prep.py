# A new hero GLB (decompressed: gltf-transform copy) -> the game rig the bake writes onto (after tools/cg2_prep.py, without the ribbons):
#   bl/bin/python hero_prep.py -- in.glb out.glb [head_height=1.517]
# * scaled so her HEAD BONE sits at head_height (the original CYANIDE's: 1.517 m -- the same character, so the same body in game units),
#   and the scale + ROTATION APPLIED: bones at scale 1, the hips' parent frame Y-up (like every game rig: stripRootXZ strips local X / Z), like every game rig (09_combat hangs the guns straight under weapon_root_right, no 1/scale)
# * weapon joints: his are kept (the orientation is fixed after the bake, tools/mixamo/weaponframe.mjs --write); a rig without them gets
#   cg2_prep's (palm, pointing forward through the fist)
# * dummy meshes (< 100 verts) dropped
import bpy, sys
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
HEAD = float(A[2]) if len(A) > 2 else 1.517
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A[0])
for o in [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.vertices) < 100]: bpy.data.objects.remove(o)
for o in [o for o in bpy.data.objects if o.type == 'EMPTY' and not o.children]: bpy.data.objects.remove(o)   # C4D's stray Null
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
bpy.context.view_layer.objects.active = arm; arm.select_set(True)
# BONE TAILS ALONG THE LIMBS (YELLOW, an A-pose bind turned into a T by to_tpose.py: her arm bones' tails still pointed along the OLD A-pose, 46 deg off
# the child joint; bake.py's rest alignment (BAKE_ALIGN) lines bones up by their TAILS, so every clip came out with her arms ~40 deg off). An arm / hand /
# finger bone whose tail is more than 20 deg off its chain child is re-aimed at it -- the rest only (Blender rewrites the bind; weights untouched)
def chain_child(eb, b):
  n = b.name.split('_')[-1]; side = 'Left' if n.startswith('Left') else 'Right' if n.startswith('Right') else ''
  nxt = {'Arm': 'ForeArm', 'ForeArm': 'Hand', 'Hand': 'HandMiddle1'}.get(n[len(side):])
  if not nxt and n[-1:].isdigit() and 'Hand' in n: nxt = n[len(side):-1] + str(int(n[-1]) + 1)
  return eb.get('mixamorig_' + side + nxt) if nxt else None
bpy.context.view_layer.objects.active = arm; arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; fixed = []
for b in eb:
  c = chain_child(eb, b)
  if not c or (c.head - b.head).length < 1e-6: continue
  d = (c.head - b.head).normalized(); t = (b.tail - b.head).normalized()
  if t.angle(d) > 0.349: fixed.append('%s %.0f' % (b.name.split('_')[-1], t.angle(d) * 57.3)); b.tail = b.head + d * (b.tail - b.head).length
bpy.ops.object.mode_set(mode='OBJECT')
print('PREP bone tails re-aimed at their child (deg off before): ' + (', '.join(fixed) if fixed else 'none needed'))
if 'weapon_root_right' not in arm.data.bones:
  bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; inv = arm.matrix_world.inverted()
  for side, S, tip in (('l', 'Left', 'weapon_tip'), ('r', 'Right', 'weapon_tip_2')):
    hand = eb[f'mixamorig_{S}Hand']; mid = eb.get(f'mixamorig_{S}HandMiddle1'); palm = (hand.head + mid.head) / 2 if mid else hand.tail
    L = (hand.tail - hand.head).length; fwd = inv.to_3x3() @ Vector((0, -1, 0)); fwd.normalize()
    r = eb.new('weapon_root_' + ('left' if side == 'l' else 'right')); r.head = palm; r.tail = palm + fwd * L; r.parent = hand; r.use_deform = False
    t = eb.new(tip); t.head = r.tail; t.tail = r.tail + fwd * L; t.parent = r; t.use_deform = False
  bpy.ops.object.mode_set(mode='OBJECT'); print('PREP added weapon bones')
head = (arm.matrix_world @ arm.data.bones['mixamorig_Head'].head_local).z
k = HEAD / head
for o in [o for o in bpy.data.objects if o.parent is None]: o.scale = [s * k for s in o.scale]; o.location = o.location * k
bpy.context.view_layer.update()
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)  # rotation TOO: his C4D armature node is turned 90 deg (Z-up inside); the game's
# stripRootXZ takes the hips' local X / Z as the ground plane, so on a Z-up armature it kept the FORWARD travel (his: the fall roll moved her) and flattened the hop
bpy.context.view_layer.update()
me = [o for o in bpy.data.objects if o.type == 'MESH']
zs = [(o.matrix_world @ v.co).z for o in me for v in o.data.vertices]
print('PREP armature rotation applied:', tuple(round(x, 3) for x in arm.matrix_world.to_euler()))
print('PREP head %.3f -> %.3f m (x%.2f), mesh %.3f..%.3f m, armature scale %s, bones %d' % (head, HEAD, k, min(zs), max(zs), tuple(round(s, 4) for s in arm.matrix_world.to_scale()), len(arm.data.bones)))
bpy.ops.export_scene.gltf(filepath=A[1], export_animations=False, export_image_format='AUTO')
