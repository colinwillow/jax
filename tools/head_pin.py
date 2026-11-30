# (build 150) the SUIT's head tubes: ARP spread their weights over neck / shoulders / spine, so they stretched when she turned. Every vertex
# above the bottom of the head bone (less `drop`) rides the HEAD alone, blended over `blend` m below that line.
#   bl/bin/python head_pin.py -- in.glb out.glb
import bpy, sys
A = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A[0])
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; me = max([o for o in bpy.data.objects if o.type == 'MESH'], key=lambda o: len(o.data.vertices))  # (not the importer's bone-shape Icosphere)
hz = (arm.matrix_world @ arm.data.bones['mixamorig_Head'].head_local).z; drop, blend = .015, .04
line = hz - drop; mw = me.matrix_world; VG = me.vertex_groups; head = VG.get('mixamorig_Head') or VG.new(name='mixamorig_Head'); n = 0
for v in me.data.vertices:
  z = (mw @ v.co).z; k = max(0, min(1, (z - (line - blend)) / blend))
  if k <= 0: continue
  for ge in v.groups: ge.weight *= (1 - k)
  head.add([v.index], k, 'ADD'); n += 1
print('HEADPIN head z %.3f, %d verts pinned' % (hz, n))
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=A[1], export_animations=False, export_image_format='AUTO')
