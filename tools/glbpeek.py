import bpy, sys
f=sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
for o in bpy.data.objects:
  print('OBJ',o.name,o.type,[round(x,3) for x in o.dimensions], o.parent and o.parent.name, len(o.data.vertices) if o.type=='MESH' else '')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
print('BONES',len(arm.data.bones)); print(' '.join(b.name for b in arm.data.bones))
for n in ('root.x','thigh_stretch.l','foot.l','hand.l','head.x'):
  b=arm.data.bones.get(n)
  if b: print('HEAD',n,[round(x,3) for x in (arm.matrix_world@b.head_local)])
for m in bpy.data.images: print('IMG',m.name,m.size[:])
