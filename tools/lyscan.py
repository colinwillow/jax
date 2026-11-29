import bpy, sys, math
for f in sys.argv[sys.argv.index('--')+1:]:
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
  arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; act=bpy.data.actions[0]; arm.animation_data.action=act
  sc=bpy.context.scene; f0,f1=(int(x) for x in act.frame_range); out=[]
  for fr in range(f0,f1+1,6):
    sc.frame_set(fr); P=arm.pose.bones; M=arm.matrix_world
    h=M@P['mixamorig_Hips'].head; hd=M@P['mixamorig_Head'].head
    # chest facing: (left shoulder - right shoulder) x up  -> face normal z component tells face up (+) / down (-)
    l=M@P['mixamorig_LeftArm'].head; r=M@P['mixamorig_RightArm'].head; sp=M@P['mixamorig_Spine2'].head
    v=(l-r).normalized(); u=(hd-h).normalized(); face=u.cross(v)  # roughly the front direction
    out.append('%.1f:h%.2f f%+.1f' % ((fr-f0)/sc.render.fps, h.z, -face.z))
  print('LY', f.split('/')[-1][:-4], ' '.join(out))
