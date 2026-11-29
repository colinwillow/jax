# delete loose parts by index (as listed by parts.py, largest first); render back + side views
import bpy, bmesh, sys, math
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
src,out,ids=A[0],A[1],[int(x) for x in A[2].split(',')]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
o=[o for o in bpy.data.objects if o.type=='MESH'][0]
bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.verts.ensure_lookup_table(); seen=set(); parts=[]
for v in bm.verts:
  if v.index in seen: continue
  st=[v]; seen.add(v.index); comp=[]
  while st:
    a=st.pop(); comp.append(a)
    for e in a.link_edges:
      b=e.other_vert(a)
      if b.index not in seen: seen.add(b.index); st.append(b)
  parts.append(comp)
parts.sort(key=len, reverse=True)
kill=[v for i in ids for v in parts[i]]
bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(o.data); bm.free()
print('CUT', len(kill), 'verts')
o.select_set(True); bpy.context.view_layer.objects.active=o
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_image_format='JPEG', export_jpeg_quality=92)
sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.render.resolution_x=sc.render.resolution_y=420
sc.display.shading.light='STUDIO'; sc.display.shading.color_type='TEXTURE'
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=2.0
for nm,loc,rot in (('back',(0,10,.9),(math.pi/2,0,math.pi)),('side',(10,0,.9),(math.pi/2,0,math.pi/2))):
  cam.location=loc; cam.rotation_euler=rot; sc.render.filepath=out.replace('.glb','_%s.png'%nm); bpy.ops.render.render(write_still=True)
