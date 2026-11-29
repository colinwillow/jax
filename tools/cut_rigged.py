# Delete loose parts from an already-RIGGED GLB (weights and skeleton kept), by loose-part index (largest first, welded).
#   bl/bin/python cut_rigged.py rig.glb out.glb 1,3,5
import bpy, bmesh, sys
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
IDS = [int(x) for x in A[2].split(',')]  # loose parts, largest first, as tools/parts.py lists them (gillie: 1,3,5,7,162,163,164,165 = the back RPG)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A[0])
for x in [x for x in bpy.data.objects if x.type == 'MESH' and len(x.data.vertices) < 100]: bpy.data.objects.remove(x)  # ARP's dummy Icosphere
o = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
mw = o.matrix_world
bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.verts.ensure_lookup_table(); seen = set(); parts = []
for v in bm.verts:
  if v.index in seen: continue
  st = [v]; seen.add(v.index); comp = []
  while st:
    a = st.pop(); comp.append(a)
    for e in a.link_edges:
      b = e.other_vert(a)
      if b.index not in seen: seen.add(b.index); st.append(b)
  parts.append(comp)
parts.sort(key=len, reverse=True)
kill = []
for i, c in enumerate(parts):
  P = [mw @ v.co for v in c]
  bb = (min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P), min(p.z for p in P), max(p.z for p in P))
  if i in IDS:
    print('CUT part', i, len(c), 'x %.2f..%.2f y %.2f..%.2f z %.2f..%.2f' % bb); kill += c
bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(o.data); bm.free()
print('CUT', len(kill), 'verts')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=A[1], export_image_format='JPEG', export_jpeg_quality=92, export_animations=False)
