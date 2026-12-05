# weld (0.0001, UVs kept per loop, sharp edges from split normals), scale to 1.8 m, ground, centre on legs, 4-view render
import bpy, sys, math
from mathutils import Matrix, Vector
A = sys.argv[sys.argv.index('--') + 1:]
src, out, rot = A[0], A[1], float(A[2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o = [o for o in bpy.data.objects if o.type == 'MESH'][0]
o.data.transform(o.matrix_world); o.matrix_world = Matrix(); o.parent = None
for x in [x for x in bpy.data.objects if x != o]: bpy.data.objects.remove(x)
o.data.transform(Matrix.Rotation(math.radians(rot), 4, 'Z'))
bpy.context.view_layer.objects.active = o; o.select_set(True)
n0 = len(o.data.vertices)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.0001, use_sharp_edge_from_normals=True)
bpy.ops.object.mode_set(mode='OBJECT')
print('PREP welded', n0, '->', len(o.data.vertices), 'faces', len(o.data.polygons))
import bmesh
bm = bmesh.new(); bm.from_mesh(o.data)
nonman = sum(1 for e in bm.edges if not e.is_manifold); loose = len([1 for e in bm.edges if e.is_boundary])
# islands
bm.verts.ensure_lookup_table(); seen = set(); isl = []
for v in bm.verts:
  if v.index in seen: continue
  st = [v]; seen.add(v.index); c = 0
  while st:
    x = st.pop(); c += 1
    for e in x.link_edges:
      y = e.other_vert(x)
      if y.index not in seen: seen.add(y.index); st.append(y)
  isl.append(c)
isl.sort(reverse=True); print('PREP islands', len(isl), isl[:12], 'boundary edges', loose, 'nonmanifold', nonman); bm.free()
vs = [v.co for v in o.data.vertices]; z0 = min(v.z for v in vs); h = max(v.z for v in vs) - z0
s = 1.8 / h; o.data.transform(Matrix.Translation((0, 0, -z0))); o.data.transform(Matrix.Scale(s, 4))
vs = [v.co for v in o.data.vertices]; low = [v for v in vs if v.z < .15 * 1.8]
cx = (min(v.x for v in low) + max(v.x for v in low)) / 2; cy = (min(v.y for v in low) + max(v.y for v in low)) / 2
o.data.transform(Matrix.Translation((-cx, -cy, 0))); o.data.update()
print('PREP scale', round(s, 4), 'centre', round(cx, 4), round(cy, 4), 'dims', tuple(round(x, 3) for x in o.dimensions))
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_image_format='JPEG', export_jpeg_quality=95)
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = 640
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'
for tag, loc, rz, sc_, zc in (('front', (0, -10, .9), 0, 2.0, .9), ('side', (10, 0, .9), math.pi / 2, 2.0, .9), ('back', (0, 10, .9), math.pi, 2.0, .9), ('head', (0, -10, 1.55), 0, .6, 1.55), ('headside', (10, 0, 1.55), math.pi/2, .6, 1.55), ('headback', (0, 10, 1.55), math.pi, .6, 1.55)):
  cam.data.ortho_scale = sc_; cam.location = loc; cam.rotation_euler = (math.pi / 2, 0, rz)
  sc.render.filepath = out.replace('.glb', '_' + tag + '.png'); bpy.ops.render.render(write_still=True)
