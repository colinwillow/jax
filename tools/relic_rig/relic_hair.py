# RELIC's dreadlocks -> their own material 'relic_hair' (one connected piece per dread), weighted 100% to the Head, so
#   to_tpose.py leaves them alone and chains.mjs makes one spring chain per dread.
#   blender -b --factory-startup --python relic_hair.py -- mix.glb out.glb
# Dreads are fused to the scalp in Tripo's mesh: the scalp cap (an ellipsoid round the head) is cut away, leaving each dread
# as its own connected piece; dreads are told from the back-pack cables by colour (pale / pink, value > .45) and by touching
# the scalp. The beard (front, middle, below the brow) is never hair.
import bpy, bmesh, sys, numpy as np
A = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A[0])
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
bm = bmesh.new(); bm.from_mesh(me.data); n0 = len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me.data); bm.free(); me.data.update()
Mw = me.matrix_world; V = np.array([tuple(Mw @ v.co) for v in me.data.vertices]); n = len(V)
hb = arm.data.bones['mixamorig_Head']; hh = arm.matrix_world @ hb.head_local
print('HAIR welded', n0, '->', n, 'head bone at', tuple(round(x, 3) for x in hh))
img = [nd for nd in me.data.materials[0].node_tree.nodes if nd.type == 'TEX_IMAGE'][0].image
W, H = img.size; px = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)
uv = me.data.uv_layers.active.data; col = np.zeros((n, 3)); cnt = np.zeros(n)
for poly in me.data.polygons:
  for li in poly.loop_indices:
    vi = me.data.loops[li].vertex_index; u, v = uv[li].uv; col[vi] += px[min(H-1, max(0, int(v % 1 * H))), min(W-1, max(0, int(u % 1 * W))), :3]; cnt[vi] += 1
col /= np.maximum(cnt, 1)[:, None]; val = col.max(1)
# the scalp cap, measured on the welded 1.8 m model
c = np.array([0., .02, 1.62]); ex, ey, ez = .12, .15, .2   # (the mesh's own space: in.glb, 1.8 m, soles at 0)
e = np.sqrt(((V[:, 0] - c[0]) / ex) ** 2 + ((V[:, 1] - c[1]) / ey) ** 2 + ((V[:, 2] - c[2]) / ez) ** 2)
beard = (np.abs(V[:, 0] - c[0]) < .095) & (V[:, 1] < -.03) & (V[:, 2] < c[2])
cand = (V[:, 2] > 1.0) & (e > 1) & ~beard
nb = [[] for _ in range(n)]
for ed in me.data.edges: a, b = ed.vertices; nb[a].append(b); nb[b].append(a)
lab = -np.ones(n, int); comps = []
for s in range(n):
  if not cand[s] or lab[s] >= 0: continue
  st = [s]; lab[s] = len(comps); cc = []
  while st:
    x = st.pop(); cc.append(x)
    for y in nb[x]:
      if cand[y] and lab[y] < 0: lab[y] = len(comps); st.append(y)
  comps.append(cc)
hair = np.zeros(n, bool); k = 0
for cc in comps:
  scalp = sum(1 for x in cc for y in nb[x] if not cand[y] and e[y] <= 1 and not beard[y]); mv = float(np.median(val[cc]))
  if len(cc) >= 25 and scalp >= 5 and mv > .45:
    hair[cc] = True; P = V[cc]; print('HAIR dread', k, len(cc), 'verts, z', round(P[:, 2].min(), 2), '->', round(P[:, 2].max(), 2)); k += 1
print('HAIR', k, 'dreads,', int(hair.sum()), 'verts')
# weights: hair -> Head only
head = me.vertex_groups.get('mixamorig_Head')
for i in np.where(hair)[0]:
  v = me.data.vertices[int(i)]
  for g in list(v.groups): me.vertex_groups[g.group].remove([int(i)])
  head.add([int(i)], 1.0, 'REPLACE')
# THE BACK-PACK PIECES (cables, antenna): separate pieces behind him, hanging down his sides near the arms in the A-pose. The voxel bind gave some of them arm
# weight (the T bake stretched one from his back to his elbow), and on the Spine they would read as TORSO skin to the game's arm-clearance (armAuto) and hair
# colliders (a cable 36 cm out at his side made his hanging arms read 'inside the torso'). Every loose piece (not the body, not a dread) that sits behind him
# above the belt rides its own bone, relic_pack, under Spine2 -- rigid with the spine, weighted 100%.
own = -np.ones(n, int); isl = []
for s0 in range(n):
  if own[s0] >= 0: continue
  st = [s0]; own[s0] = len(isl); cc = []
  while st:
    x = st.pop(); cc.append(x)
    for y in nb[x]:
      if own[y] < 0: own[y] = len(isl); st.append(y)
  isl.append(cc)
big = max(range(len(isl)), key=lambda k: len(isl[k]))
bpy.context.view_layer.objects.active = arm; arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones
sp = eb['mixamorig_Spine2']; pk = eb.new('relic_pack'); pk.head = sp.head.copy(); pk.tail = sp.head + (sp.tail - sp.head).normalized() * .1; pk.parent = sp; pk.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT'); pg = me.vertex_groups.new(name='relic_pack'); npk = 0
for k, cc in enumerate(isl):
  if k == big or hair[cc].any(): continue
  P = V[cc]; c0 = P.mean(0); top = P[P[:, 2].argmax()]
  if not (c0[1] > .05 and top[2] > 1.05): continue
  for i in cc:
    v = me.data.vertices[int(i)]
    for g in list(v.groups): me.vertex_groups[g.group].remove([int(i)])
    pg.add([int(i)], 1.0, 'REPLACE')
  npk += 1; print('HAIR pack piece', len(cc), 'verts, centre', tuple(round(x, 2) for x in c0), 'top z', round(top[2], 2))
print('HAIR', npk, 'back-pack pieces -> relic_pack')
# material
m0 = me.data.materials[0]; mh = m0.copy(); mh.name = 'relic_hair'; me.data.materials.append(mh); hi = len(me.data.materials) - 1
nf = 0
for p in me.data.polygons:
  if all(hair[v] for v in p.vertices): p.material_index = hi; nf += 1
print('HAIR faces', nf)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=A[1], export_image_format='JPEG', export_jpeg_quality=95, export_animations=False)
