# Her rig for Cinema 4D (his: "an FBX ... minus the animations ... so I can see where your attach joints are"):
#   the prepped rig (work/cg2/rig.glb: mesh + Mixamo skeleton + weapon_root_left/right + weapon_tip/_2 + ribbon chains), NO actions,
#   textures as PNG embedded, Y up, cm in C4D.  /home/user/arp/bl/bin/python tools/export_rig_fbx.py -- in.glb out.fbx
import bpy, sys, os
a = sys.argv[sys.argv.index('--') + 1:]; src, out = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
for o in bpy.data.objects:
    if o.animation_data: o.animation_data.action = None; o.animation_data_clear()
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
for arm in [o for o in bpy.data.objects if o.type == 'ARMATURE']:
    for pb in arm.pose.bones: pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0); pb.rotation_euler = (0, 0, 0); pb.scale = (1, 1, 1)
tmp = os.path.join(os.path.dirname(os.path.abspath(out)), '_tex'); os.makedirs(tmp, exist_ok=True)
for im in bpy.data.images:
    if im.size[0] == 0: continue
    p = os.path.join(tmp, bpy.path.clean_name(im.name) + '.png'); im.filepath_raw = p; im.file_format = 'PNG'; im.save(); im.pack()
bpy.ops.export_scene.fbx(filepath=out, use_selection=False, object_types={'ARMATURE', 'MESH', 'EMPTY'}, add_leaf_bones=False, bake_anim=False,
    path_mode='COPY', embed_textures=True, axis_forward='-Z', axis_up='Y', apply_unit_scale=True, primary_bone_axis='Y', secondary_bone_axis='X')
for f in os.listdir(tmp): os.remove(os.path.join(tmp, f))
os.rmdir(tmp)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
print('[FBX]', out, 'bones', len(arm.data.bones), [b.name for b in arm.data.bones if 'weapon' in b.name])
