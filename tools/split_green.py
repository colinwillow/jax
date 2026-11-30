import bpy
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/user/jax/models/powerups/powerup_green.glb')
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
for o in bpy.context.scene.objects: o.select_set(o==ob)
bpy.context.view_layer.objects.active=ob
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o.type!='MESH': bpy.data.objects.remove(o)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0001); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
parts=sorted([o for o in bpy.context.scene.objects if o.type=='MESH'], key=lambda o:-len(o.data.vertices))
for i,o in enumerate(parts):
    vs=[v.co.copy() for v in o.data.vertices]; mn=Vector([min(v[k] for v in vs) for k in range(3)]); mx=Vector([max(v[k] for v in vs) for k in range(3)]); c=(mn+mx)/2
    if i==0: o.name='body'; continue
    if abs(c.x)<.05: o.name='glass'; print('glass r',(mx.x-mn.x)/2,'z',mn.z,mx.z); continue
    o.name='tassel_'+('L' if c.x>0 else 'R'); piv=Vector((c.x,c.y,mx.z)); o.data.transform(Matrix.Translation(-piv)); o.location=piv
bpy.ops.export_scene.gltf(filepath='/home/user/jax/models/powerups/powerup_green_parts.glb', export_format='GLB', export_apply=True)
