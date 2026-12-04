# CYANIDE ROBE (his cyanide_skin_02: "her second skin", the robe): an ARP humanoid (Mixamo-named by pipeline/arp2mix.py) ->
#   weapon bones in both hands (as tools/arp_prep.py), scale to HEIGHT,
#   CLOTH CHAINS read by src/07_player.js clothBuild / clothTick (as his cyanide_base.glb): every chain root is `cloth_base_<tag>`, its bones
#   `cloth_<k>_<tag>`, one bone per level, parented under Hips (or Spine2 / Head for tassels hanging off the chest / ears -- clothBuild keeps a
#   spine / neck / head parent), + invisible `collider_L` / `collider_R` capsules on the UpLegs.
#   ROBE: 7 columns round the skirt (front L/R, side L/R, back L/R, back centre) at fixed heights belt -> hem; each skirt vertex is blended
#   between its two nearest columns by angle and between bones by height, and faded into the body's own weights under the belt (no tear).
#   + the long front SASH and the front PENDANT (their own islands) get their own chains.
#   DANGLES: every small loose island (tassels, knots, earrings) is clustered; a cluster hanging off the robe copies the robe's weights at
#   its top (it rides the hem), a cluster hanging free off the belt / chest / ears gets its own short chain.
#   bl/bin/python cyanrobe_prep.py -- in.glb out.glb [height=1.75]
import bpy, sys, math, bmesh
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
H = float(A[2]) if len(A) > 2 else 1.75
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A[0])
for o in [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.vertices) < 100]: bpy.data.objects.remove(o)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; me_o = [o for o in bpy.data.objects if o.type == 'MESH'][0]
# --- scale to HEIGHT (armature + mesh, transforms applied) ---
zs = [(me_o.matrix_world @ v.co).z for v in me_o.data.vertices]; k = H / (max(zs) - min(zs))
arm.scale = [s * k for s in arm.scale]; arm.location = arm.location * k
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
print('PREP scale x%.4f' % k)
# --- weld (Merge by Distance .0001, as tools/rig/weld.py) so islands are real and seams cannot split ---
bm = bmesh.new(); bm.from_mesh(me_o.data); n0 = len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0001); bm.to_mesh(me_o.data); bm.free(); me_o.data.update()
me = me_o.data; MW = me_o.matrix_world; P = [MW @ v.co for v in me.vertices]; NV = len(P)
print('PREP weld', n0, '->', NV)
U = [p / H for p in P]   # normalised (height 1), the units the regions below were measured in
# islands
adj = [[] for _ in range(NV)]
for e in me.edges: a, b = e.vertices; adj[a].append(b); adj[b].append(a)
isl = [-1] * NV; comps = []
for s in range(NV):
  if isl[s] >= 0: continue
  st = [s]; isl[s] = len(comps); c = []
  while st:
    x = st.pop(); c.append(x)
    for y in adj[x]:
      if isl[y] < 0: isl[y] = isl[s]; st.append(y)
  comps.append(c)
order = sorted(range(len(comps)), key=lambda i: -len(comps[i])); BODY = order[0]
bb = lambda c: ([min(U[i][j] for i in c) for j in range(3)], [max(U[i][j] for i in c) for j in range(3)])
# --- weapon bones (tools/arp_prep.py's convention: palm centre, pointing forward -Y, tips weapon_tip (left) / weapon_tip_2 (right)) ---
bpy.context.view_layer.objects.active = arm; arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; AI = arm.matrix_world.inverted()
for side, S, tip in (('l', 'Left', 'weapon_tip'), ('r', 'Right', 'weapon_tip_2')):
  hand = eb['mixamorig_%sHand' % S]; mid = eb.get('mixamorig_%sHandMiddle1' % S)
  palm = (hand.head + mid.head) / 2 if mid else hand.tail; L = (hand.tail - hand.head).length
  r = eb.new('weapon_root_' + ('left' if side == 'l' else 'right')); r.head = palm; r.tail = palm + Vector((0, -L, 0)); r.parent = hand; r.use_deform = False
  t = eb.new(tip); t.head = r.tail; t.tail = r.tail + Vector((0, -L, 0)); t.parent = r; t.use_deform = False
# --- the robe: skirt vertices of the body island below the belt ---
ZT, ZB = .535, .29      # chain top (just under the belt) and the lowest head (the hem's upper points); normalised
NB = 6                  # bones per robe chain: heads at NB levels ZT -> ZB, the last bone carries the hem points below ZB
# Tripo welded the robe to the LEGS island (one shell), so the robe there is told apart from the legs by distance to the leg's own bone axis:
# the thigh / shin sit within ~.035-.05 (normalised) of it, the robe at .06+ (measured per 2 cm band). SK[i] = how much of vertex i is robe.
def bseg(n): b = arm.data.bones[n]; return (arm.matrix_world @ b.head_local) / H, (arm.matrix_world @ b.tail_local) / H
def dseg(p, a, b): ab = b - a; t = max(0, min(1, (p - a).dot(ab) / ab.length_squared)); return (a + ab * t - p).length
LEGAX = {s: (bseg('mixamorig_%sUpLeg' % s), bseg('mixamorig_%sLeg' % s)) for s in ('Left', 'Right')}
def sstep(e0, e1, x): x = max(0, min(1, (x - e0) / (e1 - e0))); return x * x * (3 - 2 * x)
from mathutils.bvhtree import BVHTree
BVH = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(pl.vertices) for pl in me.polygons]); RAYD = []
SK = {}
for i in comps[BODY]:
  if U[i].z < .575 and abs(U[i].x) < .17: SK[i] = 1.
for i in comps[order[1]]:
  u = U[i]
  if not (.2 < u.z < .575) or abs(u.x) > .17: continue
  ax = LEGAX['Left' if u.x > 0 else 'Right']; d = min(dseg(u, *ax[0]), dseg(u, *ax[1])); rl = .047 + .015 * sstep(.45, .56, u.z)
  f = sstep(rl + .004, rl + .018, d)
  if abs(u.x) < .035 and u.y < .0: f *= sstep(.085, .1, d)   # the front-centre gap between the panels (her shorts) stays on the body
  if f > 0:
    # inward ray: a robe sheet sees the leg close behind it (or nothing); thigh skin sees the far side of its own leg (~.08+)
    n = (MW.to_3x3() @ me.vertices[i].normal).normalized(); hit = BVH.ray_cast(P[i] - n * .002 * H, -n, .2 * H)
    th = (hit[3] / H) if hit[0] is not None else None
    RAYD.append(th)
    if th is not None: f *= 1 - sstep(.06, .075, th)
  if f > 0: SK[i] = f
skirt = list(SK)
cy = sum(U[i].y for i in skirt if .45 < U[i].z < .5) / max(1, len([i for i in skirt if .45 < U[i].z < .5]))
ang = lambda u: math.degrees(math.atan2(u.x, -(u.y - cy)))    # 0 = front (-Y), + toward +X (her LEFT)
rad = lambda u: math.hypot(u.x, u.y - cy)
COLS = [('fl', 40), ('sl', 90), ('bl', 140), ('b', 180), ('br', -140), ('sr', -90), ('fr', -40)]
levels = [ZT + (ZB - ZT) * j / (NB - 1) for j in range(NB)]
def surf(a0, z0):   # median skirt radius near this angle + height (widening the window until something is found)
  for w in (15, 25, 40, 70):
    rs = sorted(rad(U[i]) for i in skirt if abs(((ang(U[i]) - a0 + 180) % 360) - 180) < w and abs(U[i].z - z0) < .025)
    if len(rs) >= 3: return rs[len(rs) // 2]
  return .1
chains = []   # (tag, parent, [world head points], [vertex -> param]) built below
def mk_chain(tag, parent, pts):
  # bones: cloth_base_<tag> head pts[0] -> pts[1], cloth_<k>_<tag> along; last bone continues one segment past the last point
  names = ['cloth_base_' + tag] + ['cloth_%d_%s' % (j, tag) for j in range(len(pts) - 1)]
  prev = eb[parent]
  for j, nm in enumerate(names):
    b = eb.new(nm); b.head = AI @ pts[j]; nxt = pts[j + 1] if j + 1 < len(pts) else pts[j] + (pts[j] - pts[j - 1]) * .7
    b.tail = AI @ nxt; b.parent = prev; b.use_connect = False; b.use_deform = True; prev = b
  chains.append((tag, parent, pts, names)); return names
for tag, a0 in COLS:
  pts = []
  for z in levels:
    r = surf(a0, z); a = math.radians(a0); pts.append(Vector((r * math.sin(a), cy - r * math.cos(a), z)) * H)
  mk_chain(tag, 'mixamorig_Hips', pts)
# the long front SASH and the PENDANT: their own islands (front, her left / centre)
def isl_where(f): return [c for c in range(len(comps)) if c != BODY and f(*bb(comps[c]), len(comps[c]))]
sash = isl_where(lambda mn, mx, n: n > 30 and mn[1] < -.03 and mn[0] > .02 and mx[2] - mn[2] > .2)
pend = isl_where(lambda mn, mx, n: abs((mn[0] + mx[0]) / 2) < .03 and mx[1] < -.04 and mn[2] > .39 and mx[2] < .6)
def line_chain(tag, parent, vids, nb):
  # a straight chain from the cluster's top centre to its lowest point
  zmax = max(U[i].z for i in vids); zmin = min(U[i].z for i in vids); top = [U[i] for i in vids if U[i].z > zmax - .15 * (zmax - zmin)]
  t0 = sum(top, Vector()) / len(top); t0.z = zmax; low = min((U[i] for i in vids), key=lambda u: u.z)
  pts = [t0.lerp(low, j / (nb - 1)) * H for j in range(nb)]
  return mk_chain(tag, parent, pts)
used = set(); special = {}
if sash: v = [i for c in sash for i in comps[c]]; line_chain('sash', 'mixamorig_Hips', v, 6); special['sash'] = v; used.update(sash)
if pend: v = [i for c in pend for i in comps[c]]; line_chain('pendant', 'mixamorig_Hips', v, 4); special['pendant'] = v; used.update(pend)
# dangles: small islands (not the body, not the leg island, not the big head pieces = hair / rings), clustered by distance
LEGS = order[1]
small = [c for c in range(len(comps)) if c not in (BODY, LEGS) and c not in used and not (bb(comps[c])[1][2] > .75 and len(comps[c]) > 40)]
small = [c for c in small if not (bb(comps[c])[0][2] > .93)]   # hair pins on the crown stay rigid
cl = []
for c in small:
  mn, mx = bb(comps[c]); ctr = Vector([(mn[j] + mx[j]) / 2 for j in range(3)])
  for g in cl:
    if any((ctr.xy - h.xy).length < .025 and min(abs(ctr.z - h.z), 1) < .09 for h in g['ctr']): g['c'].append(c); g['ctr'].append(ctr); break
  else: cl.append({'c': [c], 'ctr': [ctr]})
skirtK = KDTree(len(skirt))
for j, i in enumerate(skirt): skirtK.insert(U[i], j)
skirtK.balance()
follow = []   # clusters that ride the robe: (vertex ids)
nd = {'Hips': 0, 'Spine2': 0, 'Head': 0}
for g in cl:
  v = [i for c in g['c'] for i in comps[c]]; zmax = max(U[i].z for i in v); zmin = min(U[i].z for i in v); top = max(v, key=lambda i: U[i].z)
  near, _, d = skirtK.find(U[top])
  if zmax < .53 and d < .03: follow.append(v); continue          # hangs off the robe: rides it
  if zmax - zmin < .03: continue                                 # a knot / button: stays on the body's weights
  par = 'Head' if zmin > .85 else 'Spine2' if zmin > .62 else 'Hips'
  if par == 'Hips' and zmax < .53: follow.append(v); continue
  nd[par] += 1; tag = '%s%d' % ({'Hips': 'tassel', 'Spine2': 'chest', 'Head': 'ear'}[par], nd[par])
  line_chain(tag, 'mixamorig_' + par, v, 3 if zmax - zmin < .07 else 4); special[tag] = v
bpy.ops.object.mode_set(mode='OBJECT')
print('PREP chains', len(chains))
for t, p, pts, n in chains: print('PREP chain', t, 'under', p, 'bones', len(n), 'top', tuple(round(c, 3) for c in pts[0]), 'len %.3f' % (pts[-1] - pts[0]).length, 'verts', len(special.get(t, [])) or '(robe ring)')
# --- weights ---
VG = me_o.vertex_groups
def grp(n): return VG.get(n) or VG.new(name=n)
def orig(i): return {VG[g.group].name: g.weight for g in me.vertices[i].groups if g.weight > 0}
def setw(i, W):
  for g in list(me.vertices[i].groups): VG[g.group].remove([i])
  s = sum(W.values()) or 1
  for n, w in W.items():
    if w / s > 1e-4: grp(n).add([i], w / s, 'REPLACE')
def along(pts, names, u):   # weights over a chain's bones for a point: tent functions round each segment's middle
  best = None
  for j in range(len(pts) - 1):
    a, b = pts[j] / H, pts[j + 1] / H; ab = b - a; tr = (u - a).dot(ab) / ab.length_squared
    t = max(0, min(1, tr)) if j < len(pts) - 2 else max(0, tr); d = (a + ab * min(1, t) - u).length
    if best is None or d < best[0]: best = (d, j + t)
  s = best[1]; W = {}
  for j, n in enumerate(names):
    w = max(0., 1 - abs(s - (j + .5)))
    if j == len(names) - 1 and s > j: w = 1
    if w > 0: W[n] = w
  return W
CH = {t: (pts, n) for t, p, pts, n in chains}
def smooth(e0, e1, x): x = max(0, min(1, (x - e0) / (e1 - e0))); return x * x * (3 - 2 * x)
newW = {}
for i in skirt:
  u = U[i]; a = ang(u); cw = smooth(ZT, ZT - .075, u.z)       # 0 at the belt -> 1 a hand's width below it
  if cw <= 0: continue
  # the two nearest columns by angle
  ds = sorted(((abs(((a - a0 + 180) % 360) - 180), t) for t, a0 in COLS))[:2]; (d0, t0), (d1, t1) = ds; f0 = d1 / (d0 + d1) if d0 + d1 > 0 else 1
  W = {}
  for t, f in ((t0, f0), (t1, 1 - f0)):
    pts, names = CH[t]; s = (ZT - u.z) / (ZT - ZB) * (NB - 1)   # by height: every column shares the levels
    for j, n in enumerate(names):
      w = max(0., 1 - abs(s - (j + .5)))                      # bone j owns its segment (head j -> head j+1), blended at the joints
      if (j == 0 and s <= .5) or (j == len(names) - 1 and s >= j + .5): w = 1
      if w > 0: W[n] = W.get(n, 0) + w * f
  O = orig(i); s0 = sum(O.values()) or 1
  cw *= SK[i]
  newW[i] = {**{n: (1 - cw) * w / s0 for n, w in O.items()}, **{n: cw * w for n, w in W.items()}}
for tag, v in special.items():
  pts, names = CH[tag]
  for i in v: newW[i] = along(pts, names, U[i])
skS = set(skirt)
for i, W in newW.items(): setw(i, W)
# riders copy the robe's weights at their top
nf = 0
for v in follow:
  top = max(v, key=lambda i: U[i].z); _, j, _ = skirtK.find(U[top]); src = skirt[j]; W = orig(src)
  for i in v: setw(i, W); nf += 1
print('PREP robe verts', len([i for i in newW if i in skS]), 'own-chain dangles', len(special), 'rider verts', nf, 'rider clusters', len(follow))
# --- thigh colliders (invisible capsules on the UpLegs: collider_L / collider_R) ---
legv = comps[LEGS]
for S, nm in (('Left', 'collider_L'), ('Right', 'collider_R')):
  b = arm.data.bones['mixamorig_%sUpLeg' % S]; h = arm.matrix_world @ b.head_local; t = arm.matrix_world @ b.tail_local; ax = t - h
  ds = sorted(((P[i] - (h + ax * max(0, min(1, (P[i] - h).dot(ax) / ax.length_squared)))).length) for i in legv if 0.15 < (P[i] - h).dot(ax) / ax.length_squared < .85 and (P[i].x > 0) == (h.x > 0))
  r = ds[int(len(ds) * .6)] if ds else .07
  bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=ax.length * .9)
  c = bpy.context.active_object; c.name = nm; c.data.name = nm
  c.matrix_world = Matrix.Translation((h + t) / 2) @ ax.to_track_quat('Z', 'Y').to_matrix().to_4x4()
  bpy.context.view_layer.update(); mw = c.matrix_world.copy()
  c.parent = arm; c.parent_type = 'BONE'; c.parent_bone = b.name; bpy.context.view_layer.update(); c.matrix_world = mw
  print('PREP collider', nm, 'r %.3f' % r, 'len %.3f' % (ax.length * .9))
nb = len(arm.data.bones); print('PREP bones', nb)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=A[1], export_image_format='AUTO', export_animations=False)
