
# Jet build: weld, decimate, one shared UV atlas, raycast-bake the textured Tripo jet onto the segmented one, rig per docs/JET_MODEL_SPEC.md, export.
import bpy, bmesh, sys, math, json, colorsys
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

W = sys.argv[sys.argv.index('--') + 1]
REPO = '/home/user/jax/models/vehicles/'
SCALE = 7.0          # 1 Tripo unit -> 7 m (span/length 7 m; leaves ~0.9 m headroom over the seat)
RES = 2048
CAGE, RAY = 0.015, 0.035
DEC = 0.56           # decimate ratio for parts >= 120 tris
FAR_TRIS = 2000
can = json.load(open(W + '/canopy.json'))
log = {}

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def objs(): return list(sc.objects)
def sel(lst, active=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in lst: o.select_set(True)
    bpy.context.view_layer.objects.active = active or lst[0]
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)

# ---------- import
bpy.ops.import_scene.gltf(filepath=REPO + 'jet_unsegmented.glb')
src = [o for o in objs() if o.type == 'MESH'][0]; src.name = 'SRC'
before = set(objs())
bpy.ops.import_scene.gltf(filepath=REPO + 'jet_segmented.glb')
new = [o for o in objs() if o not in before]
parts = {}
for o in new:
    if o.type == 'MESH':
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        parts[o.name.replace('tripo_part_', '')] = o
for o in new:
    if o.type != 'MESH': bpy.data.objects.remove(o)
log['src_tris'] = tris(src); log['seg_tris_in'] = sum(tris(o) for o in parts.values())

# ---------- weld + decimate per part
welded = 0
for k, o in parts.items():
    sel([o]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bm = bmesh.new(); bm.from_mesh(o.data)
    n0 = len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001); welded += n0 - len(bm.verts)
    bm.to_mesh(o.data); bm.free()
    if tris(o) >= 120:
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = DEC; m.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier='dec')
log['weld_removed_verts'] = welded
log['seg_tris_decimated'] = sum(tris(o) for o in parts.values())

# ---------- per-part tag material, join into one mesh for UV + bake
img = bpy.data.images.new('jet_basecolor', RES, RES, alpha=False)
img.generated_color = (0, 1, 0, 1)        # pure green = "ray missed" marker for the diagnostic pass
for k, o in parts.items():
    m = bpy.data.materials.new('P_' + k); m.use_nodes = True
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
    o.data.materials.clear(); o.data.materials.append(m)
T = parts['0']; sel(list(parts.values()), T); bpy.ops.object.join(); T.name = 'T'

sel([T]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.001, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=0.002, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
log['uv_islands_note'] = 'smart project 66deg, packed margin 0.002 (~4px gaps), 24px dilation'

# ---------- bake
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16; sc.cycles.use_denoising = False
bk = sc.render.bake
bk.use_selected_to_active = True; bk.cage_extrusion = CAGE; bk.max_ray_distance = RAY
bk.use_pass_direct = False; bk.use_pass_indirect = False; bk.use_pass_color = True
sel([src, T], T)
GREEN = np.tile(np.array([0, 1, 0, 1], np.float32), RES * RES)
passes = []
for i, (cg, ry) in enumerate([(CAGE, RAY), (0.04, 0.10)]):
    img.pixels = GREEN
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, cage_extrusion=cg, max_ray_distance=ry, margin=0, use_clear=False, target='IMAGE_TEXTURES')
    img.filepath_raw = W + '/bake_pass%d.png' % i; img.file_format = 'PNG'; img.save()
    passes.append(np.array(img.pixels[:], np.float32).reshape(RES, RES, 4))
def valid(a): return ~((a[..., 1] > 0.995) & (a[..., 0] < 0.005) & (a[..., 2] < 0.005))
A, Bp = passes; vA, vB = valid(A), valid(Bp)
C = np.where(vA[..., None], A, Bp); V = vA | vB
# dilate: fill every invalid pixel (in-island misses + the gutter) from its valid neighbours, 24 rings
for it in range(24):
    acc = np.zeros_like(C); cnt = np.zeros((RES, RES), np.float32)
    for dy_ in (-1, 0, 1):
        for dx_ in (-1, 0, 1):
            if dy_ == 0 and dx_ == 0: continue
            vv = np.roll(np.roll(V, dy_, 0), dx_, 1); cc = np.roll(np.roll(C, dy_, 0), dx_, 1)
            acc += cc * vv[..., None]; cnt += vv
    fill = (~V) & (cnt > 0)
    C[fill] = acc[fill] / cnt[fill][:, None]; V = V | fill
C[~V] = C[V].mean(0); C[..., 3] = 1
img.pixels = C.ravel()
img.filepath_raw = W + '/jet_basecolor.png'; img.save()
# UV triangles for the miss check (done outside in numpy/PIL)
uvl = T.data.uv_layers.active.data
uvtris = []
for p in T.data.polygons:
    uv = [tuple(uvl[li].uv) for li in p.loop_indices]
    uvtris.append({'m': T.data.materials[p.material_index].name, 'uv': uv})
json.dump(uvtris, open(W + '/uvtris.json', 'w'))

# ---------- split back into parts
sel([T]); bpy.ops.mesh.separate(type='MATERIAL')
P = {}
for o in [o for o in objs() if o.type == 'MESH' and o is not src]:
    P[o.data.materials[0].name[2:]] = o
NAMES = {'1': 'Canopy', '23': 'Canopy', '6': 'ThrusterL', '5': 'ThrusterR', '12': 'RudderL', '11': 'RudderR'}
groups = {}
for k, o in P.items(): groups.setdefault(NAMES.get(k, 'Body'), []).append(o)
G = {}
for name, lst in groups.items():
    base = P['0'] if name == 'Body' else (P['1'] if name == 'Canopy' else lst[0])
    sel(lst, base)
    if len(lst) > 1: bpy.ops.object.join()
    base.name = name; base.data.name = name; G[name] = base
bpy.data.objects.remove(src)

# ---------- canopy: Tripo left it floating 0.17 above the cockpit; seat it closed (rigid fit found by tools: canopy.json)
a, dy, dz = can['angle'], can['dy'], can['dz']; c0 = Vector(can['c0'])
M = Matrix.Translation(Vector((0, dy, dz))) @ Matrix.Translation(c0) @ Matrix.Rotation(a, 4, 'X') @ Matrix.Translation(-c0)
G['Canopy'].data.transform(M)

# ---------- origin = centre of mass (volume centroid of the closed meshes, x snapped to the symmetry plane), height = wing height
def vol_centroid(objs_):
    V = 0; C = Vector()
    for o in objs_:
        me = o.data; me.calc_loop_triangles()
        for t in me.loop_triangles:
            a_, b_, c_ = (me.vertices[i].co for i in t.vertices)
            v = a_.dot(b_.cross(c_)) / 6; V += v; C += v * (a_ + b_ + c_) / 4
    return C / V, V
com, vol = vol_centroid(G.values())
log['com_raw'] = tuple(com)
# wing height from the original wing bbox (parts 7/8: z 0.147..0.300)
O = Vector((0.0, com.y, 0.2235))
log['origin_src_units'] = tuple(O)
S = Matrix.Scale(SCALE, 4) @ Matrix.Translation(-O)
for o in G.values(): o.data.transform(S)
def X(p): return S @ Vector(p)

# ---------- shading
for o in G.values():
    o.data.use_auto_smooth = True; o.data.auto_smooth_angle = math.radians(35)
    for p in o.data.polygons: p.use_smooth = True

# ---------- materials
bc = img
import numpy as _np
px = _np.array(bc.pixels[:]).reshape(RES, RES, 4)[:, :, :3]       # linear? image pixels are stored as the image's colourspace values (sRGB bytes -> 0..1)
mx = px.max(2); mn = px.min(2); sat = _np.where(mx > 1e-4, (mx - mn) / _np.maximum(mx, 1e-4), 0)
r, g, b = px[..., 0], px[..., 1], px[..., 2]
cyan = (g > 0.55) & (b > 0.55) & (r < 0.6 * _np.maximum(g, b)) & (sat > 0.35)
pink = (r > 0.75) & (b > 0.45) & (g < 0.55 * r) & (sat > 0.4)
hot = (mx > 0.93) & (sat < 0.25)
mask = (cyan | pink | hot).astype(_np.float32)
# soften: 3x3 box blur so strips are anti-aliased
k = mask.copy()
for dy_ in (-1, 0, 1):
    for dx_ in (-1, 0, 1):
        if dy_ or dx_: k += _np.roll(_np.roll(mask, dy_, 0), dx_, 1)
mask = _np.clip(k / 9 * 1.3, 0, 1)
em = bpy.data.images.new('jet_emissive', RES, RES, alpha=False)
ep = _np.ones((RES, RES, 4), _np.float32); ep[..., :3] = px * mask[..., None]
em.pixels = ep.ravel(); em.filepath_raw = W + '/jet_emissive.png'; em.file_format = 'PNG'; em.save()
log['glow_texel_fraction'] = float(mask.mean())

def mat(name, emissive_img=None, emit_base=False, rough=0.9, alpha=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bc
    nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value = 0.0; bsdf.inputs['Roughness'].default_value = rough
    if emissive_img is not None:
        e = nt.nodes.new('ShaderNodeTexImage'); e.image = emissive_img
        nt.links.new(e.outputs['Color'], bsdf.inputs['Emission Color']); bsdf.inputs['Emission Strength'].default_value = 1.0
    if emit_base:
        nt.links.new(t.outputs['Color'], bsdf.inputs['Emission Color']); bsdf.inputs['Emission Strength'].default_value = 1.0
    if alpha is not None:
        bsdf.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'; m.show_transparent_back = False
    return m
M_JET = mat('jet', emissive_img=em)
M_GLOW = mat('glow', emit_base=True, rough=0.5)
M_GLASS = mat('glass', rough=0.08, alpha=0.55)

# glow faces: faces whose texels are mostly glow
def sample_mask(uv):
    x = min(RES - 1, max(0, int(uv[0] * RES))); y = min(RES - 1, max(0, int(uv[1] * RES)))
    return mask[y, x]
glowfaces = 0
for name, o in G.items():
    me = o.data; me.materials.clear(); me.materials.append(M_JET); me.materials.append(M_GLOW)
    if name == 'Canopy': me.materials.append(M_GLASS)
    uvl = me.uv_layers.active.data
    for p in me.polygons:
        uvs = [Vector(uvl[li].uv) for li in p.loop_indices]
        c = sum(uvs, Vector((0, 0))) / len(uvs)
        pts = [c] + [c.lerp(u, 0.7) for u in uvs] + [c.lerp(u, 0.35) for u in uvs]
        f = sum(sample_mask(q) for q in pts) / len(pts)
        p.material_index = 1 if f > 0.75 else 0
        glowfaces += p.material_index == 1
log['glow_faces'] = glowfaces
# canopy: the original canopy shell (part 1) -> glass, the solid block behind it (part 23) stays 'jet'
# part 23 was joined into Canopy; identify its faces by the tagged material name we stored before join? -> re-identify by position: block sits at the canopy's rear top
cv = [v.co for v in G['Canopy'].data.vertices]
# use loose parts: the largest loose part is the shell
bm = bmesh.new(); bm.from_mesh(G['Canopy'].data); bm.faces.ensure_lookup_table()
seen = set(); islands = []
for f in bm.faces:
    if f.index in seen: continue
    stack = [f]; isl = []; seen.add(f.index)
    while stack:
        ff = stack.pop(); isl.append(ff.index)
        for e in ff.edges:
            for g2 in e.link_faces:
                if g2.index not in seen: seen.add(g2.index); stack.append(g2)
    islands.append(isl)
islands.sort(key=len, reverse=True)
log['canopy_islands'] = [len(i) for i in islands]
shell = set(islands[0])
for p in G['Canopy'].data.polygons:
    if p.index in shell and p.material_index == 0: p.material_index = 2
bm.free()
# drop unused glow slots so they don't become empty primitives
for o in G.values():
    used = {p.material_index for p in o.data.polygons}
    for i in reversed(range(len(o.data.materials))):
        if i not in used:
            for p in o.data.polygons:
                if p.material_index > i: p.material_index -= 1
            o.data.materials.pop(index=i)

# ---------- pivots
def set_pivot(o, p, R3=None):
    R = (R3.to_4x4() if R3 is not None else Matrix.Identity(4))
    Mw = Matrix.Translation(p) @ R
    o.data.transform(Mw.inverted()); o.matrix_world = Mw
def co(o): return np.array([tuple(o.matrix_world @ v.co) for v in o.data.vertices])
# canopy: hinge along its rear-bottom edge, axis = X
cv = co(G['Canopy']); rear = cv[cv[:, 1] > cv[:, 1].max() - 0.15]
set_pivot(G['Canopy'], Vector((0.0, cv[:, 1].max(), rear[:, 2].min())))
# thrusters (engine pods): swivel about X through the pod centre
for n in ('ThrusterL', 'ThrusterR'):
    v = co(G[n]); set_pivot(G[n], Vector(((v.min(0) + v.max(0)) / 2).tolist()))
# rudders (all-moving fins): hinge = fin's long axis (PCA), pivot at its root; local X along the hinge, pointing up
for n in ('RudderL', 'RudderR'):
    v = co(G[n]); c = v.mean(0); u, s, vt = np.linalg.svd(v - c); ax = vt[0]
    if ax[2] < 0: ax = -ax
    t = (v - c) @ ax; root = c + ax * t.min()
    xa = Vector(ax.tolist()).normalized(); za = Vector((0, 0, 1)); ya = za.cross(xa).normalized(); za = xa.cross(ya).normalized()
    R3 = Matrix((xa, ya, za)).transposed()
    set_pivot(G[n], Vector(root.tolist()), R3)

# ---------- empties (positions from the parts; Blender coords: nose -Y, +X = jet's left, Z up)
def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None); e.empty_display_type = 'PLAIN_AXES'; e.empty_display_size = 0.3
    sc.collection.objects.link(e)
    if parent is not None:
        e.parent = parent; e.location = parent.matrix_world.inverted() @ Vector(loc)
    else: e.location = Vector(loc)
    return e
E = {}
# wing tips / guns / exhausts from the original (pre-transform) part meshes are gone (joined); recompute from final meshes by region
B = co(G['Body'])
def region(arr, cond): return arr[cond(arr)]
for side, sgn in (('L', 1), ('R', -1)):
    # wingtip: outermost body verts on that side
    xs = B[:, 0] * sgn; tip = B[xs > xs.max() - 0.08]
    E['WingTip' + side] = empty('WingTip' + side, tip.mean(0).tolist())
    E['Nav' + side] = empty('Nav' + side, tip.mean(0).tolist())
    # gun muzzle: front-most verts of the gun pod on that side (|x| in 0.16..0.24 src units)
    gx = B[(B[:, 0] * sgn > 0.15 * SCALE) & (B[:, 0] * sgn < 0.245 * SCALE) & (B[:, 2] < (0.15 - O.z) * SCALE)]
    mz = gx[gx[:, 1] < gx[:, 1].min() + 0.06]
    E['Gun' + side] = empty('Gun' + side, [mz[:, 0].mean(), mz[:, 1].min(), mz[:, 2].mean()])
    # exhaust: rear outlet of the engine pod, child of the thruster so it vectors with it
    th = G['Thruster' + side]; tv = co(th); rr = tv[tv[:, 1] > tv[:, 1].max() - 0.06]
    E['Exhaust' + side] = empty('Exhaust' + side, [rr[:, 0].mean(), tv[:, 1].max(), rr[:, 2].mean()], th)
# seat + eye: raycast the cockpit floor down the centreline
bb = BVHTree.FromObject(G['Body'], bpy.context.evaluated_depsgraph_get())
prof = []
for ys in np.linspace(-0.32, 0.05, 38):
    y = (ys - O.y) * SCALE; h = bb.ray_cast(Vector((0, y, 10)), Vector((0, 0, -1)))
    prof.append((round(ys, 3), round(h[0].z, 3) if h[0] else None))
log['cockpit_profile_srcY_finalZ'] = prof
seat_y = (-0.12 - O.y) * SCALE
h = bb.ray_cast(Vector((0, seat_y, 10)), Vector((0, 0, -1)))
seat = Vector((0, seat_y, h[0].z + 0.05))
E['Seat'] = empty('Seat', seat)
E['Eye'] = empty('Eye', seat + Vector((0, -0.1, 0.72)))
top = B[np.abs(B[:, 0]) < 0.3]; t = top[top[:, 2].argmax()]
E['Beacon'] = empty('Beacon', t.tolist())

# ---------- far version: everything in one mesh, one material, ~1k quads.
# Drop loose greebles under 0.35 m (cockpit sticks, barrels), then decimate each piece with a floor so thin parts don't shred.
dup = []
budget = {'Body': 1500, 'Canopy': 120, 'ThrusterL': 120, 'ThrusterR': 120, 'RudderL': 40, 'RudderR': 40}
dropped = 0
for n, o in G.items():
    d = o.copy(); d.data = o.data.copy(); sc.collection.objects.link(d); d.parent = None; d.matrix_world = o.matrix_world.copy()
    sel([d]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bm = bmesh.new(); bm.from_mesh(d.data); bm.faces.ensure_lookup_table(); seen = set(); kill = []
    for f in bm.faces:
        if f.index in seen: continue
        st = [f]; isl = []; seen.add(f.index)
        while st:
            ff = st.pop(); isl.append(ff)
            for e in ff.edges:
                for g2 in e.link_faces:
                    if g2.index not in seen: seen.add(g2.index); st.append(g2)
        vs = np.array([tuple(v.co) for ff in isl for v in ff.verts])
        if np.linalg.norm(vs.max(0) - vs.min(0)) < 0.35: kill += isl
    dropped += len(kill)
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(d.data); bm.free()
    t = tris(d)
    if t > budget[n]:
        m = d.modifiers.new('dec', 'DECIMATE'); m.ratio = budget[n] / t; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='dec')
    dup.append(d)
log['far_dropped_greeble_faces'] = dropped
sel(dup, dup[0]); bpy.ops.object.join()
far = dup[0]; far.name = 'Body_far'; far.data.name = 'Body_far'
far.data.materials.clear(); far.data.materials.append(M_JET)
for p in far.data.polygons: p.material_index = 0

# ---------- hierarchy
root = bpy.data.objects.new('Jet', None); sc.collection.objects.link(root)
for o in list(G.values()) + [far] + [e for e in E.values() if e.parent is None]:
    mw = o.matrix_world.copy(); o.parent = root; o.matrix_world = mw

# open angle hint for code: canopy opens about local +X (nose-up). Custom props -> glTF extras
G['Canopy']['hinge'] = 'rear edge; rotate about local X (negative = nose of canopy lifts)'
root['spec'] = 'docs/JET_MODEL_SPEC.md; scale 7 m span; baked from jet_unsegmented.glb'

# ---------- stats
log['parts'] = {n: {'tris': tris(o), 'mats': [m.name for m in o.data.materials], 'pivot': [round(x, 3) for x in o.matrix_world.translation]} for n, o in G.items()}
log['far_tris'] = tris(far)
log['total_tris'] = sum(tris(o) for o in G.values())
log['empties'] = {n: [round(x, 3) for x in e.matrix_world.translation] for n, e in E.items()}
allv = np.vstack([co(o) for o in G.values()])
log['bbox_m'] = [allv.min(0).round(3).tolist(), allv.max(0).round(3).tolist()]
log['volume_src_units'] = vol
json.dump(log, open(W + '/build_log.json', 'w'), indent=1, default=str)
bpy.ops.wm.save_as_mainfile(filepath=W + '/jet_build.blend')

# ---------- export
sel([root] + list(root.children_recursive))
bpy.ops.export_scene.gltf(filepath=W + '/jet.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
                          export_image_format='JPEG', export_jpeg_quality=90, export_extras=True, export_materials='EXPORT',
                          export_texcoords=True, export_normals=True, export_tangents=False, export_cameras=False, export_lights=False)
print('BUILD DONE')
