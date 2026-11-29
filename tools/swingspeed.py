import bpy, sys
for f in sys.argv[sys.argv.index('--')+1:]:
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
  arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; act=bpy.data.actions[0]; arm.animation_data.action=act
  sc=bpy.context.scene; f0,f1=(int(x) for x in act.frame_range); prev=None; out=[]
  for fr in range(f0,f1+1):
    sc.frame_set(fr); p=arm.matrix_world@arm.pose.bones['mixamorig_RightHand'].head
    if prev: out.append(((p-prev).length*sc.render.fps, fr))
    prev=p.copy()
  m=max(out); print('SPEED',f.split('/')[-1],'fps',sc.render.fps,'frames',f0,f1,'peak',round(m[0],2),'at frame',m[1],'t=%.2f'%((m[1]-f0)/sc.render.fps))
  print('  ', ' '.join('%d:%.1f'%(fr,v) for v,fr in out[::2]))
