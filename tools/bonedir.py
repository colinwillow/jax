import bpy, sys
for f in sys.argv[sys.argv.index('--')+1:]:
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
  arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
  for n in ('root.x','spine_01.x','spine_03.x','neck.x','head.x','thigh_stretch.l','shoulder.l','arm_stretch.l'):
    b=arm.data.bones.get(n)
    if b: d=(arm.matrix_world.to_3x3()@(b.tail_local-b.head_local)).normalized(); print('DIR', f[:10], n, [round(x,2) for x in d])
