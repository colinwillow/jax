import bpy, sys, math
for f in sys.argv[sys.argv.index('--')+1:]:
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
  arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; act=bpy.data.actions[0]; arm.animation_data.action=act
  sc=bpy.context.scene; f0,f1=(int(x) for x in act.frame_range); P=arm.pose.bones; M=arm.matrix_world; out=[]
  for fr in range(f0,f1+1,max(1,(f1-f0)//6)):
    sc.frame_set(fr); h=M@P['mixamorig_Hips'].head; hd=M@P['mixamorig_Head'].head; ft=(M@P['mixamorig_LeftFoot'].head+M@P['mixamorig_RightFoot'].head)/2
    t=(hd-h).normalized(); l=(ft-h).normalized()
    l2=M@P['mixamorig_LeftArm'].head; r2=M@P['mixamorig_RightArm'].head; fc=(hd-h).cross(l2-r2).normalized()
    out.append('h%.2f tor(%+.1f,%+.1f) leg(%+.1f,%+.1f) face%+.1f' % (h.z, -t.y, t.z, -l.y, l.z, -fc.z))
  print('SC', f.split('/')[-1][:-4], f1-f0, ' | '.join(out))
