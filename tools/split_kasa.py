import bpy, bmesh
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/user/jax/models/enemies/enemy_01.glb')
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
# un-parent / apply transforms so world = local
for o in bpy.context.scene.objects: o.select_set(o==ob)
bpy.context.view_layer.objects.active=ob
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0001)
bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
for o in list(bpy.context.scene.objects):
    if o.type!='MESH': bpy.data.objects.remove(o)
parts=sorted([o for o in bpy.context.scene.objects if o.type=='MESH'], key=lambda o:-len(o.data.vertices))
cnt={}
def nm(k):
    cnt[k]=cnt.get(k,0)+1; return '%s_%d'%(k,cnt[k])
for i,o in enumerate(parts):
    vs=[v.co.copy() for v in o.data.vertices]
    mn=Vector([min(v[k] for v in vs) for k in range(3)]); mx=Vector([max(v[k] for v in vs) for k in range(3)]); c=(mn+mx)/2; sz=mx-mn
    if i==0: kind='body'
    elif len(vs)<10: bpy.data.objects.remove(o); continue
    elif min(sz)<.005: kind='banner'
    elif c.z>.85 or c.z<.2: kind='flame'
    elif abs(c.x)>.22: kind='rock'
    else: kind='rib'
    o.name=nm(kind) if kind!='body' else 'body'
    # origin: cloth hangs from its TOP; rocks / flames spin about their centre; the body keeps the model origin
    if kind in ('rib','banner'): piv=Vector((c.x,c.y,mx.z))
    elif kind in ('rock','flame'): piv=c
    else: piv=None
    if piv is not None:
        o.data.transform(__import__('mathutils').Matrix.Translation(-piv)); o.location=piv
    print(o.name,len(vs),'c',tuple(round(v,2) for v in c))
bpy.ops.export_scene.gltf(filepath='/home/user/jax/models/enemies/enemy_01_parts.glb', export_format='GLB', export_apply=True, export_draco_mesh_compression_enable=False, export_image_format='AUTO')
