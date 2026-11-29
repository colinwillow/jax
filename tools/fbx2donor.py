# Mixamo FBX (animation only, on his own character's skeleton) -> an animation GLB the bake reads as a donor (armature + one action).
#   bl/bin/python fbx2donor.py in.fbx out.glb
import bpy, sys
A = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=A[0])
for o in bpy.data.objects: o.select_set(o.type == 'ARMATURE')
bpy.ops.export_scene.gltf(filepath=A[1], use_selection=True, export_animations=True, export_skins=True)
