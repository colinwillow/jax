# An ARP humanoid export -> what pipeline/bake.py expects: finger bones carry ARP's c_ prefix (thumb1.r -> c_thumb1.r),
# the dummy Icosphere goes, and the whole character is scaled to HEIGHT metres (armature + mesh, transforms applied).
#   bl/bin/python arp_prep.py in.glb out.glb [height=1.75]
import bpy, sys, re
from mathutils import Matrix
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
H = float(A[2]) if len(A) > 2 else 1.75
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A[0])
for o in [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.vertices) < 100]: bpy.data.objects.remove(o)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
n = 0
for b in arm.data.bones:
  if re.match(r'^(thumb|index|middle|ring|pinky)\d\.[lr]$', b.name): b.name = 'c_' + b.name; n += 1
# WEAPON BONES in both hands (his rule: every rig gets them so a held weapon sits in the fist, never at a world guess):
# weapon_root_<side> at the palm centre (hand head <-> middle-finger base), pointing FORWARD through the fist (character -Y, the way a
# handle runs when the palm is down in the T-pose), with a tip bone further along (weapon_tip on the left, weapon_tip_2 on the right,
# as in his other games). Parented to the hand bones, weighted to nothing.
from mathutils import Vector
bpy.context.view_layer.objects.active = arm; arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones
for side, tip in (('l', 'weapon_tip'), ('r', 'weapon_tip_2')):
  hand = eb.get('hand.' + side); mid = eb.get('c_middle1.' + side) or eb.get('middle1.' + side)
  if not hand: print('PREP no hand.' + side); continue
  palm = (hand.head + mid.head) / 2 if mid else hand.tail
  L = (hand.tail - hand.head).length
  r = eb.new('weapon_root_' + ('left' if side == 'l' else 'right')); r.head = palm; r.tail = palm + Vector((0, -L, 0)); r.parent = hand; r.use_deform = False
  t = eb.new(tip); t.head = r.tail; t.tail = r.tail + Vector((0, -L, 0)); t.parent = r; t.use_deform = False
  print('PREP weapon bones', r.name, tip, 'at', tuple(round(c, 3) for c in arm.matrix_world @ palm))
bpy.ops.object.mode_set(mode='OBJECT')
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
zs = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
k = H / (max(zs) - min(zs))
arm.scale = [s * k for s in arm.scale]; arm.location = arm.location * k
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
print('PREP fingers renamed', n, 'scale x%.3f' % k, 'to', H, 'm')
bpy.ops.export_scene.gltf(filepath=A[1], export_image_format='AUTO', export_animations=False)
