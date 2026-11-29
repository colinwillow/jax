import bpy, sys, math
for f in sys.argv[sys.argv.index('--')+1:]:
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
  arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; act=bpy.data.actions[0]; arm.animation_data.action=act
  sc=bpy.context.scene; sc.frame_set(int(act.frame_range[0])); P=arm.pose.bones; M=arm.matrix_world
  h=M@P['mixamorig_Hips'].head; hd=M@P['mixamorig_Head'].head; d=hd-h
  sc.frame_set(int(act.frame_range[1])); h2=M@P['mixamorig_Hips'].head
  print('HEAD', f.split('/')[-1][:-4], 'head-from-hips fwd(-Y) %.2f left(+X) %.2f up %.2f' % (-d.y, d.x, d.z), '| hips end-start fwd %.2f' % (-(h2.y-h.y)))
