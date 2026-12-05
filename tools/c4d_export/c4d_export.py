# Blender headless: the guns + saber + CYANIDE's rig -> FBX for Cinema 4D, with the WEAPON ATTACH STANDARD joints (docs/WEAPON_JOINTS.md).
#   blender -b --python c4d_export.py -- <repo> <outdir>
import bpy, sys, os, math
from mathutils import Vector, Matrix
repo, out = sys.argv[-2], sys.argv[-1]
# the handle lines in the GLB's own space (Y up, metres) -- the same numbers as src/09_combat.js GUNPTS
GUNPTS = { 'pistol': ((.057, -.032, .0005), (.33, -.94, 0), (-1, 0, 0)), 'rifle': ((.029, -.025, -.006), (.47, -.88, 0), (-.983, -.183, 0)),
  'rifle_auto': ((.059, -.004, .222), (0, -.97, -.24), (0, .2, .98)), 'rpg': ((-.005, .015, .0005), (.57, -.82, 0), (-1, 0, 0)) }
TEX = os.path.join(out, 'weapons_01.png')
def g2b(v): return Vector((v[0], -v[2], v[1]))   # glTF (Y up) -> Blender (Z up), as the importer does
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.unit_settings.system = 'METRIC'; bpy.context.scene.unit_settings.scale_length = 1.0
def texmat():
  m = bpy.data.materials.new('weapons_01'); m.use_nodes = True; nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
  img = nt.nodes.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(TEX); nt.links.new(img.outputs['Color'], bsdf.inputs['Base Color'])
  bsdf.inputs['Roughness'].default_value = .55; bsdf.inputs['Metallic'].default_value = .25; return m
def export(path, objs=None):
  bpy.ops.export_scene.fbx(filepath=path, use_selection=False, apply_unit_scale=True, apply_scale_options='FBX_SCALE_UNITS', axis_forward='-Z', axis_up='Y',
    object_types={'ARMATURE', 'MESH', 'EMPTY'}, add_leaf_bones=False, primary_bone_axis='Y', secondary_bone_axis='X', path_mode='COPY', embed_textures=True, bake_anim=False, mesh_smooth_type='FACE')
def joints(name, h0, h1, parent=None):
  """an armature with the handle line: bone 'grip' from the handle root to the tip, 'grip_tip' a short bone starting at the tip"""
  arm = bpy.data.armatures.new(name + '_joints'); ob = bpy.data.objects.new(name + '_joints', arm); bpy.context.collection.objects.link(ob)
  bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT')
  a = arm.edit_bones.new('grip'); a.head = h0; a.tail = h1
  t = arm.edit_bones.new('grip_tip'); t.head = h1; t.tail = h1 + (h1 - h0).normalized() * .02; t.parent = a; t.use_connect = True
  bpy.ops.object.mode_set(mode='OBJECT'); return ob
res = []
for g, (h0, d, bar) in GUNPTS.items():
  reset(); bpy.ops.import_scene.gltf(filepath=os.path.join(repo, 'models/guns', g + '.glb')); m = texmat()
  for o in bpy.data.objects:
    if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(m)
  H0 = g2b(h0); D = g2b(d).normalized(); H1 = H0 + D * .06
  joints(g, H0, H1); p = os.path.join(out, g + '.fbx'); export(p); res.append((g, os.path.getsize(p)))
# the saber: as it is (its own weapon_root_left joint), textured as in its file
reset(); bpy.ops.import_scene.gltf(filepath=os.path.join(out, 'saber_raw.glb')); p = os.path.join(out, 'saber.fbx'); export(p); res.append(('saber', os.path.getsize(p)))
# CYANIDE's rig + weapon_root_right / weapon_tip on the standard, the pistol on them
reset(); bpy.ops.import_scene.fbx(filepath=os.path.join(repo, 'models/source/cybergirl_rig.fbx'))
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; MW = arm.matrix_world
def bone(n):
  for b in arm.data.bones:
    if b.name.replace(':', '_').endswith(n): return b
FR = {}
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); inv = MW.inverted(); eb = arm.data.edit_bones
for side, rn, tn in (('Right', 'weapon_root_right', 'weapon_tip_2'), ('Left', 'weapon_root_left', 'weapon_tip')):
  H, I, M, P = bone(side + 'Hand'), bone(side + 'HandIndex1'), bone(side + 'HandMiddle1'), bone(side + 'HandPinky1') or bone(side + 'HandRing1')
  h, i1, m1, k1 = [MW @ b.head_local for b in (H, I, M, P)]
  L = (m1 - h).length; x = (m1 - h).normalized(); n = x.cross(k1 - i1); n = -n if side == 'Left' else n; n = (n - x * n.dot(x)).normalized()   # (07 fistFrames)
  A = (k1 - x * (.3 * L)) - i1; A = (A - n * A.dot(n)).normalized(); F = (x - A * x.dot(A)).normalized(); root = h + x * (.5 * L) + n * (.5 * L); tip = root + A * .08
  FR[side] = (root, A, F, L)
  for nm in (rn, tn):
    if nm in eb: eb.remove(eb[nm])
  w = eb.new(rn); w.head = inv @ root; w.tail = inv @ tip; w.parent = eb[H.name]; w.align_roll(inv.to_3x3() @ (-F))   # the bone's Z (roll) = against the barrel
  t = eb.new(tn); t.head = inv @ tip; t.tail = inv @ (tip + A * .02); t.parent = w; t.use_connect = True
bpy.ops.object.mode_set(mode='OBJECT'); root, A, F, L = FR['Right']
# the pistol: its handle line onto root -> tip, its barrel (made perpendicular) along F
bpy.ops.import_scene.gltf(filepath=os.path.join(repo, 'models/guns/pistol.glb')); mat = texmat(); gh0, gd, gbar = GUNPTS['pistol']
G0 = g2b(gh0); Ga = g2b(gd).normalized(); Gb = g2b(gbar).normalized(); Gb = (Gb - Ga * Gb.dot(Ga)).normalized()
def basis(a, b): c = a.cross(b); return Matrix((a, b, c)).transposed()   # columns a, b, c
R = basis(A, F) @ basis(Ga, Gb).inverted(); S = MW.to_scale()[0]
TM = Matrix.Translation(root) @ R.to_4x4() @ Matrix.Translation(-G0)
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.parent is None or (o.type == 'MESH' and o.parent and o.parent.type != 'ARMATURE')]:
  if o.find_armature(): continue
  o.data.materials.clear(); o.data.materials.append(mat)
top = [o for o in bpy.data.objects if o.parent is None and o.type in ('EMPTY', 'MESH') and not o.find_armature() and o.name.lower().startswith('pistol')]
for o in top: o.matrix_world = TM @ o.matrix_world
for o in top:
  mw = o.matrix_world.copy(); o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = 'weapon_root_right'; o.matrix_world = mw
p = os.path.join(out, 'cybergirl_rig_weapon_standard.fbx'); export(p); res.append(('cybergirl_rig_weapon_standard', os.path.getsize(p)))
print('RESULT', res, 'hand L', round(L, 4), 'root', [round(v, 4) for v in root], 'top', [o.name for o in top])
