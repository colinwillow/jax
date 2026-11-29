import bpy, sys
from mathutils import Matrix
A = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A[0])
o = [o for o in bpy.data.objects if o.type == 'MESH'][0]
o.data.transform(o.matrix_world); o.matrix_world = Matrix(); o.parent = None
s = 1.75 / o.dimensions.z; o.data.transform(Matrix.Scale(s, 4)); o.data.update()
print('PREP scale', s, tuple(round(x, 3) for x in o.dimensions))
for x in [x for x in bpy.data.objects if x != o]: bpy.data.objects.remove(x)
o.select_set(True); bpy.context.view_layer.objects.active = o
bpy.ops.export_scene.gltf(filepath=A[1], use_selection=True, export_image_format='JPEG', export_jpeg_quality=92)
