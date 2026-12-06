
import bpy, sys, math, json
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
W = sys.argv[sys.argv.index('--') + 1]
log = json.load(open(W + '/build_log.json'))
O = Vector(log['origin_src_units']); S = 7.0
RES = 900

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = False
    sc.render.resolution_x = RES; sc.render.resolution_y = RES; sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.57, 0.62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.5
    sun.rotation_euler = (math.radians(40), math.radians(15), math.radians(-35)); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'
    return sc, cam

def aim(cam, c, d, ortho):
    d = Vector(d).normalized(); cam.location = c + d * 5; cam.data.ortho_scale = ortho
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()

VIEWS = {'front34': (-1.0, -1.25, 0.75), 'top': (0, 0.0001, 1)}   # Blender coords: nose is -Y
C = Vector((0, 0, 0.25))

def import_jet():
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=W + '/jet.glb')
    new = [o for o in bpy.context.scene.objects if o not in before]
    root = [o for o in new if o.name == 'Jet'][0]
    return root, new

def render(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

# ---- side by side
sc, cam = reset()
bpy.ops.import_scene.gltf(filepath='/home/user/jax/models/vehicles/jet_unsegmented.glb')
for v, d in VIEWS.items(): aim(cam, C, d, 1.15); render(W + '/r_src_%s.png' % v)
sc, cam = reset()
root, new = import_jet()
root.matrix_world = Matrix.Translation(O) @ Matrix.Scale(1 / S, 4)
far = bpy.data.objects['Body_far']; far.hide_render = True
for v, d in VIEWS.items(): aim(cam, C, d, 1.15); render(W + '/r_jet_%s.png' % v)
# far version alone
far.hide_render = False
for o in new:
    if o.type == 'MESH' and o is not far: o.hide_render = True
for v, d in VIEWS.items(): aim(cam, C, d, 1.15); render(W + '/r_far_%s.png' % v)

# ---- exploded
sc, cam = reset(); sc.render.resolution_x = 1400; sc.render.resolution_y = 1000
root, new = import_jet()
bpy.data.objects['Body_far'].hide_render = True
off = {'Canopy': (0, -0.6, 2.2), 'ThrusterL': (1.8, 0.4, -1.6), 'ThrusterR': (-1.8, 0.4, -1.6), 'RudderL': (1.2, 1.6, 1.8), 'RudderR': (-1.2, 1.6, 1.8)}
for n, d in off.items(): bpy.data.objects[n].location += Vector(d)
bpy.context.view_layer.update()
# little markers on the empties
labels = {}
mk = bpy.data.materials.new('mk'); mk.use_nodes = True; b = mk.node_tree.nodes['Principled BSDF']
b.inputs['Emission Color'].default_value = (1, 0.85, 0.1, 1); b.inputs['Emission Strength'].default_value = 3
for o in new:
    if o.type == 'EMPTY' and o.name != 'Jet':
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=o.matrix_world.translation); s = bpy.context.active_object; s.data.materials.append(mk)
aim(cam, Vector((0, 0.2, 0.3)), (-0.9, -1.0, 1.1), 11.5)
render(W + '/r_exploded.png')
for o in new:
    if o.name == 'Jet' or o.name == 'Body_far': continue
    if o.type == 'MESH' and o.parent is not None and o.parent.type == 'MESH': continue
    if o.type == 'MESH':
        ws = [o.matrix_world @ v.co for v in o.data.vertices]; p = sum(ws, Vector()) / len(ws)
    else: p = o.matrix_world.translation
    q = world_to_camera_view(sc, cam, p)
    labels[o.name] = [q.x * 1400, (1 - q.y) * 1000, o.type]
json.dump(labels, open(W + '/r_exploded.json', 'w'))
print('RENDER DONE')
