import bpy, sys, math
f=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; act=bpy.data.actions[0]; arm.animation_data.action=act
sc=bpy.context.scene; f0,f1=(int(x) for x in act.frame_range)
for fr in range(f0,f1+1):
  sc.frame_set(fr); h=arm.matrix_world@arm.pose.bones['mixamorig_Hips'].head
  hd=arm.matrix_world@arm.pose.bones['mixamorig_Head'].head
  ft=min((arm.matrix_world@arm.pose.bones[n].head).z for n in ('mixamorig_LeftToeBase','mixamorig_RightToeBase'))
  up=(hd-h).normalized(); pitch=math.degrees(math.atan2(up.y, up.z))
  print('F %2d t=%.2f hips %.2f feet %.2f tilt %4.0f'%(fr,(fr-f0)/sc.render.fps,h.z,ft,pitch))
