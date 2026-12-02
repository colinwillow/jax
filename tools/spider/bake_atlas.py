# THE SPIDER WALKER, step 1 (Blender): his Tripo / C4D walker_raw.glb -> body + ONE leg chain, welded, all on ONE 1K atlas.
#   bl/bin/python tools/spider/bake_atlas.py -- models/enemies/walker_raw.glb work/spider/parts.glb work/spider/atlas.png [size=1024]
# * WELD first (his rule for Tripo meshes): every part merged by distance (1e-4 m), counts logged before / after
# * keep: body (+ the Sphere he added under it to close holes, joined into it) and ONE leg chain (base -> mid -> claw): all six are identical
# * ATLAS: a new UV map on the four meshes (smart project, then packed TOGETHER across objects), Cycles bakes each part's own colour
#   (his 2 PNG textures + the sphere's flat material) into one image; the parts then wear ONE material with that image
# * the parts keep their pivots (his joints) and parenting; the rig itself is assembled in tools/spider/build.mjs (Y-up, glTF-native)
import bpy, bmesh, sys, os
A = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT, PNG = A[0], A[1], A[2]; SIZE = int(A[3]) if len(A) > 3 else 1024
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
objs = {o.name: o for o in bpy.data.objects}
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
print('SP parts in', len(meshes), sorted(set(o.name.split('.')[0] for o in meshes)))
# ---- keep the body, the sphere, and the FIRST leg chain (base -> mid -> claw); drop the other five
body = next(o for o in meshes if o.name.startswith('body')); sph = next(o for o in meshes if o.name.startswith('Sphere'))
bases = sorted([o for o in meshes if o.name.startswith('base')], key=lambda o: o.name)
base = bases[0]; mid = next(c for c in base.children if c.name.startswith('mid')); claw = next(c for c in mid.children if c.name.startswith('claw'))
keep = {body, sph, base, mid, claw}
for o in list(bpy.data.objects):
  if o.type == 'MESH' and o not in keep: bpy.data.objects.remove(o, do_unlink=True)
# ---- WELD (merge by distance), per part
def weld(o):
  bm = bmesh.new(); bm.from_mesh(o.data); n0 = len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); n1 = len(bm.verts)
  bm.to_mesh(o.data); bm.free(); o.data.update(); return n0, n1
for o in (body, sph, base, mid, claw): print('SP weld %-8s verts %d -> %d, tris %d' % (o.name.split('.')[0], *weld(o), sum(len(p.vertices) - 2 for p in o.data.polygons)))
# ---- the sphere joins the body (its own colour comes along through the bake: it keeps its material until then)
bpy.ops.object.select_all(action='DESELECT'); sph.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
parts = [body, base, mid, claw]
# ---- the ATLAS UVs: a new map, smart-projected and packed TOGETHER (one layout for all four)
for o in parts:
  for uv in o.data.uv_layers: uv.active_render = True; break   # his maps stay the ones the materials read
  o.data.uv_layers.new(name='atlas'); o.data.uv_layers.active = o.data.uv_layers['atlas']
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004, area_weight=0.0, scale_to_bounds=False)
bpy.ops.uv.pack_islands(rotate=True, margin=.006)
bpy.ops.object.mode_set(mode='OBJECT')
# ---- BAKE each part's own colour into the atlas (Cycles, diffuse colour only)
img = bpy.data.images.new('walker_atlas', SIZE, SIZE, alpha=False); img.generated_color = (0, 0, 0, 1)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4
sc.render.bake.use_pass_direct = False; sc.render.bake.use_pass_indirect = False; sc.render.bake.use_pass_color = True; sc.render.bake.margin = 6
for o in parts:
  for slot in o.material_slots:
    m = slot.material; m.use_nodes = True; nt = m.node_tree
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; n.name = 'BAKE'
    for x in nt.nodes: x.select = False
    n.select = True; nt.nodes.active = n
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.bake(type='DIFFUSE', use_clear=True, margin=6)
img.filepath_raw = os.path.abspath(PNG); img.file_format = 'PNG'; img.save()
print('SP baked atlas', SIZE, '->', PNG)
# ---- ONE material on every part: the atlas, on the atlas UVs (his maps removed)
mat = bpy.data.materials.new('walker'); mat.use_nodes = True; nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; nt.links.new(tx.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = .55; bsdf.inputs['Metallic'].default_value = .15
for o in parts:
  for uv in [u for u in o.data.uv_layers if u.name != 'atlas']: o.data.uv_layers.remove(uv)
  o.data.materials.clear(); o.data.materials.append(mat)
for o in parts: print('SP part %-6s tris %d, verts %d' % (o.name.split('.')[0], sum(len(p.vertices) - 2 for p in o.data.polygons), len(o.data.vertices)))
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects: o.select_set(o in parts or (o.type == 'EMPTY'))
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_image_format='WEBP', export_image_quality=88, export_animations=False)
print('SP wrote', OUT)
