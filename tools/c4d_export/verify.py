import bpy,sys,os
d=sys.argv[-1]
for f in sorted(os.listdir(d)):
  if not f.endswith('.fbx'): continue
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=os.path.join(d,f))
  arms=[o for o in bpy.data.objects if o.type=='ARMATURE']; ms=[o for o in bpy.data.objects if o.type=='MESH']
  info=[]
  for a in arms:
    for b in a.data.bones:
      if any(k in b.name for k in ('grip','weapon')): info.append((b.name,[round(x,3) for x in (a.matrix_world@b.head_local)]))
  dims=[round(max(o.dimensions),3) for o in ms][:3]
  imgs=[i.name for i in bpy.data.images]
  print('VER',f,'meshes',len(ms),'dims',dims,'joints',info[:4],'imgs',imgs[:2])
