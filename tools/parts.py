# list a mesh's loose parts, largest first, with bounds (feeds tools/cut.py)
import bpy, bmesh, sys
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[-1] if sys.argv[-1].endswith('.glb') else 'in.glb')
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
print('PARTS', len(parts))
for i,c in enumerate(parts[:60]):
  xs=[v.co.x for v in c]; ys=[v.co.y for v in c]; zs=[v.co.z for v in c]
  print(i,len(c),'x %.2f..%.2f y %.2f..%.2f z %.2f..%.2f'%(min(xs),max(xs),min(ys),max(ys),min(zs),max(zs)))
