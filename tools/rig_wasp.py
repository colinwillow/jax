import bpy, bmesh
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/user/jax/models/enemies/enemy_wasp.glb')
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
for o in bpy.context.scene.objects: o.select_set(o==ob)
bpy.context.view_layer.objects.active=ob
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o.type!='MESH': bpy.data.objects.remove(o)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0001); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
parts=sorted([o for o in bpy.context.scene.objects if o.type=='MESH'], key=lambda o:-len(o.data.vertices))
def info(o):
    vs=[v.co.copy() for v in o.data.vertices]; mn=Vector([min(v[k] for v in vs) for k in range(3)]); mx=Vector([max(v[k] for v in vs) for k in range(3)]); return vs,mn,mx,(mn+mx)/2
body=parts[0]; body.name='body'
# tiny spurs join their nearest blade
blades=[]; rest=[]
for o in parts[1:]:
    vs,mn,mx,c=info(o)
    if len(vs)<25: rest.append(o); continue
    blades.append(o)
for t in rest:
    tc=info(t)[3]; near=min(blades,key=lambda o:(info(o)[3]-tc).length)
    bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); near.select_set(True); bpy.context.view_layer.objects.active=near; bpy.ops.object.join()
for o in [p for p in bpy.context.scene.objects if p.type=='MESH' and p!=body]:
    vs,mn,mx,c=info(o); sz=mx-mn; side='L' if c.x>0 else 'R'
    if sz.z<.16 and sz.y>.5: kind='wing_lo'
    elif c.z>.8 and sz.x>.3: kind='wing_up'
    elif c.z>.8: kind='ant'
    elif abs(c.x)>.22: kind='claw'
    else: kind='blade'
    o.name=kind+'_'+side
    if kind.startswith('wing'): piv=min(vs,key=lambda v:abs(v.x))          # the root nearest the body
    elif kind=='ant': piv=min(vs,key=lambda v:v.z)                          # its base
    else: piv=max(vs,key=lambda v:v.z)                                      # blades hang from their top
    o.data.transform(Matrix.Translation(-piv)); o.location=piv
    print(o.name,len(vs),'piv',tuple(round(x,3) for x in piv))
# armature: root (thorax) -> head, abdomen
arm=bpy.data.armatures.new('wasp_rig'); ao=bpy.data.objects.new('wasp_rig',arm); bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
def bone(n,h,t,par=None):
    b=arm.edit_bones.new(n); b.head=h; b.tail=t
    if par: b.parent=arm.edit_bones[par]
bone('thorax',(0,.05,.62),(0,-.12,.62)); bone('head',(0,-.14,.66),(0,-.36,.68),'thorax'); bone('abdomen',(0,.02,.56),(0,.32,.28),'thorax')
bpy.ops.object.mode_set(mode='OBJECT')
def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
vg={n:body.vertex_groups.new(name=n) for n in ('thorax','head','abdomen')}
for v in body.data.vertices:
    y,z=v.co.y,v.co.z
    h=(1-ss(-.18,-.12,y))*ss(.5,.56,z); a=ss(-.005,.05,y); t=max(0,1-h-a)
    for n,w in (('thorax',t),('head',h),('abdomen',a)):
        if w>0: vg[n].add([v.index],w,'REPLACE')
md=body.modifiers.new('arm','ARMATURE'); md.object=ao; body.parent=ao
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/user/jax/models/enemies/enemy_wasp_rig.glb', export_format='GLB', export_skins=True, export_apply=False, export_draco_mesh_compression_enable=False, export_animations=False)
