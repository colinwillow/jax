import bpy, sys
f=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; act=bpy.data.actions[0]; arm.animation_data.action=act
sc=bpy.context.scene; f0,f1=(int(x) for x in act.frame_range); prev=None
for fr in range(f0,f1+1):
  sc.frame_set(fr); h=arm.matrix_world@arm.pose.bones['mixamorig_RightHand'].head; hp=arm.matrix_world@arm.pose.bones['mixamorig_Hips'].head
  sp=(h-prev).length*sc.render.fps if prev else 0; prev=h.copy()
  print('F %2d t=%.2f hand fwd %.2f up %.2f speed %.1f'%(fr,(fr-f0)/sc.render.fps,-(h.y-hp.y),h.z,sp))
