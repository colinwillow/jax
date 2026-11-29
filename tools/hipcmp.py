import bpy, sys
for f in sys.argv[sys.argv.index('--')+1:]:
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
  arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; P=arm.pose.bones; M=arm.matrix_world
  for an in ('legs_f','run_f','idle'):
    act=bpy.data.actions.get(an)
    if not act: continue
    arm.animation_data.action=act
    if hasattr(act,'slots') and act.slots: arm.animation_data.action_slot=act.slots[0]
    bpy.context.scene.frame_set(int(act.frame_range[0])+3)
    h=M@P['mixamorig_Hips'].head; s=M@P['mixamorig_Spine2'].head; hd=M@P['mixamorig_Head'].head
    print('CMP', f[:6], an, 'spine2-hips', [round(x,2) for x in (s-h).normalized()], 'head-hips', [round(x,2) for x in (hd-h).normalized()])
