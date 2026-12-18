# FRACTURE SANDBOX houses, pre-fractured OFFLINE (Colin, Dec 17: "houses that look like normal houses and blow apart into huge numbers of varied pieces,
# still running on a phone"). Run headless under the Blender pipeline's Python (bpy 5.3, blender-addons/pipeline/setup.sh):
#     /home/user/arp/bl/bin/python tools/fracture/houses.py            (writes work/fracture/house_*.glb + models/fracture/house_*.json)
#     bash tools/fracture/build.sh                                     (the above + Draco via gltf-transform -> models/fracture/house_*.glb)
# WHAT IT MAKES, per house:
#   - the house as normal meshes: convex PARTS (wall pieces between the openings, gables, roof slabs, floors, trim, frames, sills, glass, door, shutters,
#     posts, chimney, foundation, steps), each face with its own surface (outside siding / brick, inside paint, the cut core: plaster / brick / wood / glass)
#   - LEVEL 1 (big chunks): every part cut into Voronoi cells (seeds by area; wood stretched along its grain so it splinters)
#   - LEVEL 2 (small chunks): every big chunk cut AGAIN into its own Voronoi cells
#   - the cut faces get the part's CORE surface (broken plaster, broken brick, raw wood, concrete, glass)
#   - a SUPPORT GRAPH over the big chunks: who touches whom (same-part cell faces + part-to-part contact), who stands on the ground, which parts are
#     WEAK (glass, trim, shutters: they are held, they never hold anything up)
# THE CELL CUT is a convex clipper (each part is convex, so each Voronoi cell is the part clipped by the bisector half-spaces of its nearer seeds -- the
# same algorithm as Blender's Cell Fracture add-on, which is not in the bpy module build). mathutils from Blender does the vector maths.
# OUTPUT (one glb, three meshes, ONE primitive each; every face a fan of its own corners, flat normals):
#   intact  -- the unbroken house, house space
#   big     -- the level-1 chunks, each vertex RELATIVE to its chunk's centre; _CHUNK = the chunk id
#   small   -- the level-2 chunks, the same; ordered by parent big chunk (and the big chunks by a Morton code of their centre, so a blast's chunks lie
#              in one short index range: the runtime draws only that range of the small mesh)
#   attributes: POSITION, TEXCOORD_0 (no normals: flat-shaded at runtime) (metres / the surface's tile size), COLOR_0 (tint, baked ground darkening), _TILE (the atlas layer), _CHUNK
#   the json: per big chunk: centre, box, volume, part, neighbours, anchored, its small range; per small: centre, half size, volume; per part: kind,
#   weak, collision boxes for her (stepped for the roofs).
import json, math, os, random, struct, sys
try:
    import bpy  # noqa: F401  (the pipeline's headless Blender: proves we run where the brief says)
    from mathutils import Vector
except Exception:  # plain python fallback (same maths)
    Vector = None
if Vector is None:
    class Vector(tuple):
        def __new__(c, v): return tuple.__new__(c, (float(v[0]), float(v[1]), float(v[2])))
        def __add__(a, b): return Vector((a[0] + b[0], a[1] + b[1], a[2] + b[2]))
        def __sub__(a, b): return Vector((a[0] - b[0], a[1] - b[1], a[2] - b[2]))
        def __mul__(a, s): return Vector((a[0] * s, a[1] * s, a[2] * s))
        __rmul__ = __mul__
        def __truediv__(a, s): return Vector((a[0] / s, a[1] / s, a[2] / s))
        def __neg__(a): return Vector((-a[0], -a[1], -a[2]))
        def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
        def cross(a, b): return Vector((a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]))
        @property
        def length(a): return math.sqrt(a.dot(a))
        def normalized(a): l = a.length or 1.0; return a / l
        @property
        def x(a): return a[0]
        @property
        def y(a): return a[1]
        @property
        def z(a): return a[2]
V = lambda x, y, z: Vector((x, y, z))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.path.join(ROOT, 'work', 'fracture'); OUT = os.path.join(ROOT, 'models', 'fracture')
EPS = 1e-6

# ---------------------------------------------------------------- surfaces: atlas layer + tile size (m per repeat). The runtime draws the layers (12n).
# (pass 2, the CITY set) 0 = facade PANELS, 1 = ribbed METAL roof / awning, 6 = painted METAL, 8 = roll SHUTTER slats, 12 = a LIT WINDOW (emissive),
# 13 = NEON tube (emissive, the vertex colour), 14 = AC / VENT grille, 15 = a SIGN face (emissive glyph blocks)
T = dict(SIDING=0, SHINGLE=1, BRICK=2, PAINT=3, PLASTER=4, WOOD=5, TRIM=6, GLASS=7, DOOR=8, CONCRETE=9, BRICKCUT=10, FLOOR=11, GLOWWIN=12, NEON=13, VENT=14, SIGN=15, CLAP=16, SHING=17, PDOOR=18, PTRIM=19)  # 16-19: the 2128 house surfaces
TILE_M = {16: 2.0, 17: 2.0, 18: 1.0, 19: 1.0, 0: 3.0, 1: 2.0, 2: 1.6, 3: 2.0, 4: 1.2, 5: 1.4, 6: 1.5, 7: 1.0, 8: 1.2, 9: 1.8, 10: 1.0, 11: 1.6, 12: 1.0, 13: 1.0, 14: 1.0, 15: 1.0}
FIT = {T['GLASS'], T['GLOWWIN'], T['VENT'], T['SIGN'], T['PDOOR']}
# (pass 4) the helpers' tiles by style: the CITY set (metal trim, ribbed roofs, roll-shutter slats) or a HOUSE (painted trim, shingles, panelled shutters),
# + for a house a share of its windows LIT (warm) so it reads at night
CITYTT = dict(trim=T['TRIM'], roof=T['SHINGLE'], shut=T['DOOR'], glowp=0.0); HOUSETT = dict(trim=T['PTRIM'], roof=T['SHING'], shut=T['PDOOR'], glowp=.42)
TT = dict(CITYTT); GLOWRNG = random.Random(3)
def style(tt, seed=3):
    TT.clear(); TT.update(tt); GLOWRNG.seed(seed)  # these map 0..1 across the part's own face

def hexc(h): h = h.lstrip('#'); return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255)

# ---------------------------------------------------------------- convex polytopes: a list of faces [verts (CCW from outside), role]
def poly_centroid(P):
    pts = [v for f in P for v in f[0]]; s = V(0, 0, 0)
    for p in pts: s = s + p
    return s / max(1, len(pts))

def face_normal(vs):
    n = V(0, 0, 0)
    for i in range(len(vs)):  # Newell
        a, b = vs[i], vs[(i + 1) % len(vs)]
        n = n + V((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y))
    return n

def orient(P):
    c = poly_centroid(P); out = []
    for vs, role in P:
        n = face_normal(vs); fc = V(0, 0, 0)
        for v in vs: fc = fc + v
        fc = fc / len(vs)
        if n.dot(fc - c) < 0: vs = list(reversed(vs))
        out.append([vs, role])
    return out

def box(x0, y0, z0, x1, y1, z1):
    a = [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)]
    F = [([0, 3, 7, 4], '-x'), ([1, 5, 6, 2], '+x'), ([0, 4, 5, 1], '-y'), ([3, 2, 6, 7], '+y'), ([0, 1, 2, 3], '-z'), ([4, 7, 6, 5], '+z')]
    return orient([[[a[i] for i in f], r] for f, r in F])

def prism(base, ext, top_role='b', base_role='a', side_role='s'):
    """base: planar convex polygon (list of Vectors); ext: extrusion vector"""
    top = [p + ext for p in base]; n = len(base)
    F = [[list(base), base_role], [list(top), top_role]]
    for i in range(n): F.append([[base[i], base[(i + 1) % n], top[(i + 1) % n], top[i]], side_role])
    return orient(F)

def volume(P):
    c = poly_centroid(P); vol = 0.0
    for vs, _ in P:
        for i in range(1, len(vs) - 1):
            vol += (vs[0] - c).dot((vs[i] - c).cross(vs[i + 1] - c)) / 6.0
    return abs(vol)

def bounds(P):
    pts = [v for f in P for v in f[0]]
    return V(min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)), V(max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))

def clip(P, n, d, cut_role):
    """keep n.x <= d; returns the clipped polytope (or None) and the new cap face"""
    out, cap = [], []
    for vs, role in P:
        res = []; m = len(vs)
        for i in range(m):
            a, b = vs[i], vs[(i + 1) % m]; da, db = n.dot(a) - d, n.dot(b) - d
            if da <= EPS: res.append(a)
            if (da < -EPS and db > EPS) or (da > EPS and db < -EPS):
                t = da / (da - db); q = a + (b - a) * t; res.append(q); cap.append(q)
            elif abs(da) <= EPS: cap.append(a)
        # drop near-duplicate verts
        r2 = []
        for p in res:
            if not r2 or (p - r2[-1]).length > 1e-5: r2.append(p)
        if len(r2) > 1 and (r2[0] - r2[-1]).length <= 1e-5: r2.pop()
        if len(r2) >= 3 and face_normal(r2).length > 1e-9: out.append([r2, role])
    if not out: return None
    # the cap: the points on the plane, sorted round their centre
    pts = []
    for p in cap:
        if all((p - q).length > 1e-5 for q in pts): pts.append(p)
    if len(pts) >= 3:
        c = V(0, 0, 0)
        for p in pts: c = c + p
        c = c / len(pts); u = (pts[0] - c).normalized(); w = n.cross(u)
        pts.sort(key=lambda p: math.atan2((p - c).dot(w), (p - c).dot(u)))
        if face_normal(pts).dot(n) < 0: pts.reverse()
        if face_normal(pts).length > 1e-9: out.append([pts, cut_role])
    if len(out) < 4: return None
    return out

def cells(P, seeds, metric, cut_role):
    """Voronoi cells of the seeds inside convex P (metric: per-axis stretch; the bisector of an anisotropic metric is still a plane)"""
    M = metric; res = []
    for i, s in enumerate(seeds):
        C = P; order = sorted(range(len(seeds)), key=lambda j: ((seeds[j] - s).x * M[0]) ** 2 + ((seeds[j] - s).y * M[1]) ** 2 + ((seeds[j] - s).z * M[2]) ** 2)
        for j in order:
            if j == i: continue
            t = seeds[j]; dv = t - s
            # plane: |M(x-s)|^2 <= |M(x-t)|^2  ->  2 (M^2 (t-s)) . x <= |Mt|^2 - |Ms|^2
            n = V(dv.x * M[0] ** 2, dv.y * M[1] ** 2, dv.z * M[2] ** 2) * 2.0
            d = (t.x ** 2 - s.x ** 2) * M[0] ** 2 + (t.y ** 2 - s.y ** 2) * M[1] ** 2 + (t.z ** 2 - s.z ** 2) * M[2] ** 2
            ln = n.length
            if ln < 1e-12: continue
            n2, d2 = n / ln, d / ln
            # early out: the plane is past every vertex of the cell
            if all(n2.dot(v) - d2 <= 1e-7 for f in C for v in f[0]):
                # all of this cell lies on the keep side; farther seeds (in metric order) may still cut, but once the half-distance in metric
                # space passes the cell's radius in metric space nothing farther can
                rad = max(math.sqrt(((v - s).x * M[0]) ** 2 + ((v - s).y * M[1]) ** 2 + ((v - s).z * M[2]) ** 2) for f in C for v in f[0])
                if math.sqrt((dv.x * M[0]) ** 2 + (dv.y * M[1]) ** 2 + (dv.z * M[2]) ** 2) / 2 > rad: break
                continue
            C = clip(C, n2, d2, cut_role)
            if C is None: break
        if C is not None and volume(C) > 1e-6: res.append((i, C))
    return res

def seeds_in(P, n, rng, cluster=0.0):
    lo, hi = bounds(P); out = []; tries = 0
    planes = []
    for vs, _ in P:
        nn = face_normal(vs).normalized(); planes.append((nn, nn.dot(vs[0])))
    hubs = [V(rng.uniform(lo.x, hi.x), rng.uniform(lo.y, hi.y), rng.uniform(lo.z, hi.z)) for _ in range(2)]
    while len(out) < n and tries < n * 400:
        tries += 1
        if cluster > 0 and rng.random() < cluster:  # some seeds clustered: varied sizes (a few big slabs + a spray of small)
            h = hubs[rng.randrange(len(hubs))]; sz = hi - lo
            p = h + V(rng.gauss(0, sz.x * .12), rng.gauss(0, sz.y * .12), rng.gauss(0, sz.z * .12))
        else:
            p = V(rng.uniform(lo.x, hi.x), rng.uniform(lo.y, hi.y), rng.uniform(lo.z, hi.z))
        if all(nn.dot(p) - d < -1e-4 for nn, d in planes): out.append(p)
    return out

# ---------------------------------------------------------------- the house builder
class House:
    def __init__(s, name, seed):
        s.name = name; s.parts = []; s.rng = random.Random(seed)
    dens = 1.0   # (mixed styles) a section's chunk-size multiplier: the tower's upper shell breaks into bigger pieces
    anchor = False  # (mixed styles) every part added while set holds the object up (a floating platform's core, a carrier's engines)
    def part(s, P, kind, mats, core, weak=False, grain=None, area_per=0.9, small_v=0.016, col=None, cluster=0.25, nbig=None, anchor=None):
        """mats: role -> (tile, colour); core: (tile, colour) for the cut faces"""
        s.parts.append(dict(P=P, kind=kind, mats=mats, core=core, weak=weak, grain=grain, area_per=area_per * s.dens, small_v=small_v * s.dens, col=col, cluster=cluster, nbig=nbig, anchor=s.anchor if anchor is None else anchor))

def wall_pieces(a0, a1, y0, y1, holes):
    """a 1-D wall from a0..a1 (along its own axis), y0..y1, with rectangular holes [(h0, h1, hy0, hy1)] -> solid rectangles"""
    xs = sorted(set([a0, a1] + [h[0] for h in holes] + [h[1] for h in holes]))
    out = []
    for i in range(len(xs) - 1):
        u0, u1 = xs[i], xs[i + 1]
        if u1 - u0 < 1e-4: continue
        gaps = sorted([(h[2], h[3]) for h in holes if h[0] <= u0 + 1e-6 and h[1] >= u1 - 1e-6])
        y = y0
        for g0, g1 in gaps:
            if g0 > y + 1e-4: out.append((u0, u1, y, g0))
            y = max(y, g1)
        if y1 > y + 1e-4: out.append((u0, u1, y, y1))
    # merge vertical neighbours of the same height band into wide pieces (fewer slivers)
    out.sort(key=lambda r: (r[2], r[3], r[0]))
    merged = []
    for r in out:
        if merged and abs(merged[-1][2] - r[2]) < 1e-6 and abs(merged[-1][3] - r[3]) < 1e-6 and abs(merged[-1][1] - r[0]) < 1e-6:
            m = merged[-1]; merged[-1] = (m[0], r[1], m[2], m[3])
        else: merged.append(r)
    return merged

def add_wall(H, axis, plane, t, outer_sign, a0, a1, y0, y1, holes, ext, inn, core, kind='wall'):
    """axis 'x': the wall runs along x, its outer face at z = plane (+outer_sign); 'z': runs along z, outer face at x = plane"""
    for (u0, u1, v0, v1) in wall_pieces(a0, a1, y0, y1, holes):
        if axis == 'x':
            z0, z1 = (plane - t, plane) if outer_sign > 0 else (plane, plane + t)
            P = box(u0, v0, z0, u1, v1, z1); ro, ri = ('+z', '-z') if outer_sign > 0 else ('-z', '+z')
        else:
            x0, x1 = (plane - t, plane) if outer_sign > 0 else (plane, plane + t)
            P = box(x0, v0, u0, x1, v1, u1); ro, ri = ('+x', '-x') if outer_sign > 0 else ('-x', '+x')
        H.part(P, kind, {ro: ext, ri: inn}, core, area_per=0.85, small_v=0.014,
               col=[(bounds(P)[0][:], bounds(P)[1][:])])

def add_window(H, axis, plane, t, s, u0, u1, v0, v1, C, mull=True, shutters=None, sill=True, lintel=None, glow=None, roll=None):
    """frame + glass (+ mullions, sill, shutters, lintel) in the hole u0..u1, v0..v1 of a wall (axis / plane / t / outer sign s as add_wall)"""
    fw, fd = .07, t + .04
    def B(a0, a1, y0, y1, d0, d1):  # d measured outward from the wall's inner face
        if axis == 'x':
            zi = plane - t if s > 0 else plane + t
            za, zb = (zi + d0, zi + d1) if s > 0 else (zi - d1, zi - d0)
            return box(a0, y0, za, a1, y1, zb)
        xi = plane - t if s > 0 else plane + t
        xa, xb = (xi + d0, xi + d1) if s > 0 else (xi - d1, xi - d0)
        return box(xa, y0, a0, xb, y1, a1)
    trim = (TT['trim'], C['trim']); wood = (T['WOOD'], C['wood'])
    if glow is None and TT['glowp'] and GLOWRNG.random() < TT['glowp']: glow = hexc(GLOWRNG.choice(['ffd27a', 'ffc266', 'ffe0a0', 'ffb36b']))   # a lit room
    for P in (B(u0, u1, v0, v0 + fw, -.02, fd - .02), B(u0, u1, v1 - fw, v1, -.02, fd - .02), B(u0, u0 + fw, v0 + fw, v1 - fw, -.02, fd - .02), B(u1 - fw, u1, v0 + fw, v1 - fw, -.02, fd - .02)):
        H.part(P, 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.25, small_v=.004)
    gd = t * .55
    gl = (T['GLOWWIN'], glow) if glow else (T['GLASS'], C['glass'])
    H.part(B(u0 + fw, u1 - fw, v0 + fw, v1 - fw, gd, gd + .025), 'glass', {r: gl for r in ('+x', '-x', '+z', '-z')}, (T['GLASS'], C['glasscut']),
           weak=True, area_per=.22, small_v=.0006, cluster=.5)
    if mull:
        cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
        H.part(B(cu - .025, cu + .025, v0 + fw, v1 - fw, gd + .025, gd + .06), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.003)
        H.part(B(u0 + fw, cu - .025, cv - .025, cv + .025, gd + .025, gd + .06), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.003)
        H.part(B(cu + .025, u1 - fw, cv - .025, cv + .025, gd + .025, gd + .06), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.003)
    if sill:
        H.part(B(u0 - .08, u1 + .08, v0 - .06, v0, -.02, t + .12), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.004)
    if lintel:
        H.part(B(u0 - .1, u1 + .1, v1, v1 + .22, t - .02, t + .04), 'trim', {r: lintel for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, area_per=.25, small_v=.006)
    if roll:  # a ROLL SHUTTER part-way down over the opening (its box + the housing on top)
        k = roll
        H.part(B(u0 - .02, u1 + .02, v1 - (v1 - v0) * k, v1, t + .01, t + .05), 'shutter', {r: (T['DOOR'], C['shutter']) for r in ('+x', '-x', '+z', '-z')} | {r: (T['TRIM'], C['shutter']) for r in ('+y', '-y')},
               (T['TRIM'], C['metalcut']), weak=True, grain='x', area_per=.4, small_v=.004)
        H.part(B(u0 - .06, u1 + .06, v1, v1 + .2, t, t + .2), 'trim', {r: (T['TRIM'], C['metal']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['TRIM'], C['metalcut']), weak=True, grain='x', area_per=.5, small_v=.004)
    if shutters:
        w = (u1 - u0) * .42
        for a0, a1 in ((u0 - w - .04, u0 - .04), (u1 + .04, u1 + w + .04)):
            H.part(B(a0, a1, v0, v1, t, t + .04), 'shutter', {r: (TT['shut'], shutters) for r in ('+x', '-x', '+z', '-z')} | {r: (T['WOOD'], shutters) for r in ('+y', '-y')},
                   wood, weak=True, grain='y', area_per=.35, small_v=.003)

def add_roof_slab(H, pts, thick, C, oh_dir=None):
    """pts: the roof's TOP polygon (convex, planar); the slab hangs thick below it"""
    n = face_normal(pts).normalized()
    if n.y < 0: n = -n
    P = prism(pts, n * -thick, top_role='b', base_role='a')
    # roles: the original polygon (a) is the top, outward = +n
    mats = {'a': (TT['roof'], C['roof']), 'b': (T['WOOD'], C['soffit']), 's': (TT['trim'], C['fascia'])}
    lo, hi = bounds(P)
    # her collision: a few stacked boxes under the slope (a box per 0.6 m of rise)
    col = []; ys = [p.y for p in pts]; y0, y1 = min(ys), max(ys); steps = max(1, int((y1 - y0) / .6))
    for k in range(steps):
        yk0 = y0 + (y1 - y0) * k / steps; yk1 = y0 + (y1 - y0) * (k + 1) / steps
        # the slab's horizontal extent above yk0: the polygon's points at heights >= yk0, projected
        sub = [p for p in pts if p.y >= yk0 - 1e-6]
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            if (a.y - yk0) * (b.y - yk0) < 0: t = (yk0 - a.y) / (b.y - a.y); sub.append(a + (b - a) * t)
        if len(sub) < 2: continue
        col.append(((min(p.x for p in sub), yk0 - thick, min(p.z for p in sub)), (max(p.x for p in sub), yk1, max(p.z for p in sub))))
    H.part(P, 'roof', mats, (T['WOOD'], C['wood']), grain='slope', area_per=1.1, small_v=.012, col=col)

def add_gable(H, x, t, outer_sign, zl, zr, y0, apex_z, apex_y, C, ext):
    """a triangular gable wall at x (outer face) from z = zl..zr at y0 up to the apex"""
    xi = x - t if outer_sign > 0 else x + t
    base = [V(xi, y0, zl), V(xi, y0, zr), V(xi, apex_y, apex_z)]
    P = prism(base, V(x - xi, 0, 0), top_role='o', base_role='i')
    H.part(P, 'wall', {'o': ext, 'i': (T['PAINT'], C['paint'])}, (T['PLASTER'], C['plaster']), area_per=.85, small_v=.014,
           col=[((min(xi, x), y0, zl), (max(xi, x), y0 + (apex_y - y0) * .5, zr))])

def finish(H):
    return H

# ---------------------------------------------------------------- HOUSE A: the two-storey colonial (clapboard, gable roof, porch, chimney, shutters)
def house_a():
    style(HOUSETT, 49); H = House('house_a', 11)
    C = dict(siding=hexc('a9c4d6'), trim=hexc('f2efe6'), paint=hexc('e8dcc8'), plaster=hexc('c8bca8'), wood=hexc('b48a5e'), roof=hexc('4d4f57'), soffit=hexc('e9e4d8'),
             fascia=hexc('f2efe6'), glass=hexc('2a3a48'), glasscut=hexc('8fb4c4'), door=hexc('8c2a24'), shutter=hexc('2f4a3a'), brick=hexc('9a4a36'), brickcut=hexc('c0644a'),
             conc=hexc('a6a39c'), stonecut=hexc('c9c5bc'), floor=hexc('9c6f45'))
    W, D, t, fb = 8.4, 6.6, .24, .45  # width (x), depth (z), wall, foundation height
    st = 2.8; top = fb + 2 * st; pitch = math.radians(36); oh = .4
    ext = (T['CLAP'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster'])
    conc = (T['CONCRETE'], C['conc'])
    # foundation (concrete) + ground floor + upper floor
    H.part(box(-W / 2 - .06, 0, -D / 2 - .06, W / 2 + .06, fb, D / 2 + .06), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=1.6, small_v=.03,
           col=[((-W / 2 - .06, 0, -D / 2 - .06), (W / 2 + .06, fb, D / 2 + .06))])
    H.part(box(-W / 2 + t, fb + st - .22, -D / 2 + t, W / 2 - t, fb + st, D / 2 - t), 'floor', {'+y': (T['FLOOR'], C['floor']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']),
           grain='x', area_per=1.5, small_v=.02, col=[((-W / 2 + t, fb + st - .22, -D / 2 + t), (W / 2 - t, fb + st, D / 2 - t))])
    # front (z+): door centre, a window each side; upper: 3 windows
    wy0, wy1 = fb + .85, fb + 2.25; uy0, uy1 = fb + st + .75, fb + st + 2.15
    fh = [(-.5, .5, fb, fb + 2.15), (-3.0, -1.9, wy0, wy1), (1.9, 3.0, wy0, wy1), (-3.0, -1.9, uy0, uy1), (-.55, .55, uy0, uy1), (1.9, 3.0, uy0, uy1)]
    bh = [(-3.0, -1.9, wy0, wy1), (1.9, 3.0, wy0, wy1), (-.5, .5, wy0 + .3, wy1), (-3.0, -1.9, uy0, uy1), (1.9, 3.0, uy0, uy1)]
    sh = [(-1.6, -.6, wy0, wy1), (.9, 1.9, wy0, wy1), (-.5, .5, uy0, uy1)]
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top, fh, ext, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top, bh, ext, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top, [h for h in sh if h[0] > 0], ext, inn, core)
    for h in fh[1:]: add_window(H, 'x', D / 2, t, +1, *h, C, shutters=C['shutter'])
    for h in bh: add_window(H, 'x', -D / 2, t, -1, *h, C, mull=h[1] - h[0] > .9)
    for h in sh: add_window(H, 'z', W / 2, t, +1, *h, C)
    for h in [h for h in sh if h[0] > 0]: add_window(H, 'z', -W / 2, t, -1, *h, C)
    # the door: slab + frame + transom trim
    d0, d1, dy0, dy1 = fh[0]
    H.part(box(d0 + .06, dy0, D / 2 - t * .6, d1 - .06, dy1 - .06, D / 2 - t * .6 + .06), 'door', {'+z': (T['PDOOR'], C['door']), '-z': (T['PDOOR'], C['door'])}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.5, small_v=.004)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .06, dy1, D / 2 + .05), box(d1 - .06, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 - .08, dy1 - .06, D / 2 - t - .02, d1 + .08, dy1 + .12, D / 2 + .06)):
        H.part(P, 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='long', area_per=.3, small_v=.004)
    # corner boards + the frieze board under the eaves
    for x in (-W / 2, W / 2):
        for z in (-D / 2, D / 2):
            sx, sz = (1 if x > 0 else -1), (1 if z > 0 else -1)
            H.part(box(min(x, x + sx * .05), fb, min(z - sz * .16, z + sz * .05), max(x, x + sx * .05), top, max(z - sz * .16, z + sz * .05)), 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.6, small_v=.004)
    for z, s in ((D / 2, 1), (-D / 2, -1)):
        H.part(box(-W / 2 - .05, top - .28, min(z, z + s * .04), W / 2 + .05, top, max(z, z + s * .04)), 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='x', area_per=.6, small_v=.004)
    # gables (x ends) + roof (ridge along x)
    rise = (D / 2) * math.tan(pitch); ry = top + rise
    for x, s in ((W / 2, 1), (-W / 2, -1)):
        add_gable(H, x, t, s, -D / 2, D / 2, top, 0, ry, C, ext)
    e = oh; ey = top - e * math.tan(pitch); xo = W / 2 + .35
    for s in (1, -1):
        add_roof_slab(H, [V(-xo, ey, s * (D / 2 + e)), V(xo, ey, s * (D / 2 + e)), V(xo, ry + .1, s * -.0), V(-xo, ry + .1, s * -.0)], .17, C)
    H.part(box(-xo - .02, ry - .02, -.14, xo + .02, ry + .2, .14), 'trim', {r: (T['SHING'], C['roof']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='x', area_per=.8, small_v=.006)
    # chimney (brick, outside the -x gable, through the overhang) + cap
    cx0, cx1 = -W / 2 - .62, -W / 2 - .02
    H.part(box(cx0, 0, -.5, cx1, ry + 1.0, .5), 'chimney', {r: (T['BRICK'], C['brick']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['BRICKCUT'], C['brickcut']), area_per=.7, small_v=.012,
           col=[((cx0, 0, -.5), (cx1, ry + 1.0, .5))])
    H.part(box(cx0 - .06, ry + 1.0, -.56, cx1 + .06, ry + 1.14, .56), 'trim', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, area_per=.5, small_v=.004)
    # porch: deck, 2 posts, beam, a shed roof
    pz = D / 2 + 1.55
    H.part(box(-1.5, fb - .2, D / 2 + .06, 1.5, fb - .02, pz + .1), 'floor', {'+y': (T['FLOOR'], C['floor'])}, (T['WOOD'], C['wood']), grain='x', area_per=1.0, small_v=.01, col=[((-1.5, 0, D / 2), (1.5, fb - .02, pz + .1))])
    for x in (-1.3, 1.3):
        H.part(box(x - .08, fb - .02, pz - .16, x + .08, fb + 2.55, pz), 'post', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), grain='y', area_per=.35, small_v=.003)
    H.part(box(-1.55, fb + 2.55, pz - .2, 1.55, fb + 2.75, pz + .04), 'post', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), grain='x', area_per=.5, small_v=.004)
    add_roof_slab(H, [V(-1.75, fb + 2.75, pz + .3), V(1.75, fb + 2.75, pz + .3), V(1.75, fb + 3.35, D / 2 + .02), V(-1.75, fb + 3.35, D / 2 + .02)], .12, C)
    for k in range(3):  # steps
        H.part(box(-.9, 0, pz + .1 + k * .32, .9, (fb - .02) * (3 - k) / 3, pz + .42 + k * .32), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=.6, small_v=.01,
               col=[((-.9, 0, pz + .1 + k * .32), (.9, (fb - .02) * (3 - k) / 3, pz + .42 + k * .32))])
    add_neon(H, box(-.25, fb + 2.42, D / 2 + .02, .25, fb + 2.5, D / 2 + .1), hexc('ffcf6a'))   # the porch light over the door
    return H

# ---------------------------------------------------------------- HOUSE B: the bungalow (one storey, hip roof, a long porch, picture window)
def house_b():
    style(HOUSETT, 49); H = House('house_b', 23)
    C = dict(siding=hexc('a7b58f'), trim=hexc('efe9dc'), paint=hexc('efe2c9'), plaster=hexc('c9bda9'), wood=hexc('b98d60'), roof=hexc('5b4436'), soffit=hexc('ece6d8'),
             fascia=hexc('efe9dc'), glass=hexc('283846'), glasscut=hexc('94b8c8'), door=hexc('2c4f6e'), shutter=hexc('6a3e2a'), brick=hexc('8e4636'), brickcut=hexc('bf6650'),
             conc=hexc('a3a097'), stonecut=hexc('c8c3b8'), floor=hexc('a07448'))
    W, D, t, fb = 9.6, 7.2, .24, .5
    top = fb + 3.0; ext = (T['CLAP'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster']); conc = (T['CONCRETE'], C['conc'])
    H.part(box(-W / 2 - .06, 0, -D / 2 - .06, W / 2 + .06, fb, D / 2 + .06), 'found', {r: (T['BRICK'], C['brick']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['BRICKCUT'], C['brickcut']), area_per=1.4, small_v=.03,
           col=[((-W / 2 - .06, 0, -D / 2 - .06), (W / 2 + .06, fb, D / 2 + .06))])
    wy0, wy1 = fb + .8, fb + 2.3
    fh = [(1.2, 2.1, fb, fb + 2.2), (-3.8, -1.0, wy0 - .1, wy1), (2.9, 3.9, wy0, wy1)]
    bh = [(-3.6, -2.6, wy0, wy1), (-.6, .4, wy0 + .4, wy1), (2.2, 3.4, wy0, wy1)]
    sh = [(-2.2, -1.2, wy0, wy1), (1.0, 2.0, wy0, wy1)]
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top, fh, ext, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top, bh, ext, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_window(H, 'x', D / 2, t, +1, *fh[1], C, mull=True)  # the picture window
    add_window(H, 'x', D / 2, t, +1, *fh[2], C, shutters=C['shutter'])
    for h in bh: add_window(H, 'x', -D / 2, t, -1, *h, C)
    for h in sh: add_window(H, 'z', W / 2, t, +1, *h, C); add_window(H, 'z', -W / 2, t, -1, *h, C)
    d0, d1, dy0, dy1 = fh[0]
    H.part(box(d0 + .06, dy0, D / 2 - t * .6, d1 - .06, dy1 - .06, D / 2 - t * .6 + .06), 'door', {'+z': (T['PDOOR'], C['door']), '-z': (T['PDOOR'], C['door'])}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.5, small_v=.004)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .06, dy1, D / 2 + .05), box(d1 - .06, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 - .08, dy1 - .06, D / 2 - t - .02, d1 + .08, dy1 + .1, D / 2 + .06)):
        H.part(P, 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='long', area_per=.3, small_v=.004)
    for x in (-W / 2, W / 2):
        for z in (-D / 2, D / 2):
            sx, sz = (1 if x > 0 else -1), (1 if z > 0 else -1)
            H.part(box(min(x, x + sx * .05), fb, min(z - sz * .16, z + sz * .05), max(x, x + sx * .05), top, max(z - sz * .16, z + sz * .05)), 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.6, small_v=.004)
    # a ceiling / attic floor so the hip roof has something under it
    H.part(box(-W / 2 + t, top - .16, -D / 2 + t, W / 2 - t, top, D / 2 - t), 'floor', {'+y': (T['WOOD'], C['wood']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']), grain='x', area_per=1.6, small_v=.02,
           col=[((-W / 2 + t, top - .16, -D / 2 + t), (W / 2 - t, top, D / 2 - t))])
    # the hip roof: 4 slabs
    pitch = math.radians(30); oh = .5; ex, ez = W / 2 + oh, D / 2 + oh; ey = top - oh * math.tan(pitch); rise = ez * math.tan(pitch); ry = ey + rise; rx = ex - ez
    add_roof_slab(H, [V(-ex, ey, ez), V(ex, ey, ez), V(rx, ry, 0), V(-rx, ry, 0)], .16, C)
    add_roof_slab(H, [V(ex, ey, -ez), V(-ex, ey, -ez), V(-rx, ry, 0), V(rx, ry, 0)], .16, C)
    add_roof_slab(H, [V(ex, ey, ez), V(ex, ey, -ez), V(rx, ry, 0)], .16, C)
    add_roof_slab(H, [V(-ex, ey, -ez), V(-ex, ey, ez), V(-rx, ry, 0)], .16, C)
    H.part(box(-rx - .05, ry - .04, -.12, rx + .05, ry + .14, .12), 'trim', {r: (T['SHING'], C['roof']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='x', area_per=.8, small_v=.006)
    # chimney through the roof (brick) + cap
    H.part(box(-2.3, top - .16, -1.4, -1.6, ry + 1.0, -.7), 'chimney', {r: (T['BRICK'], C['brick']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['BRICKCUT'], C['brickcut']), area_per=.6, small_v=.012,
           col=[((-2.3, top - .16, -1.4), (-1.6, ry + 1.0, -.7))])
    H.part(box(-2.36, ry + 1.0, -1.46, -1.54, ry + 1.12, -.64), 'trim', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, area_per=.5, small_v=.004)
    # the long porch: deck, 4 posts, beam, shed roof
    pz = D / 2 + 1.9
    H.part(box(-W / 2 + .3, fb - .2, D / 2 + .06, W / 2 - .3, fb - .02, pz + .12), 'floor', {'+y': (T['FLOOR'], C['floor'])}, (T['WOOD'], C['wood']), grain='x', area_per=1.2, small_v=.012, col=[((-W / 2 + .3, 0, D / 2), (W / 2 - .3, fb - .02, pz + .12))])
    for x in (-W / 2 + .5, -1.4, 1.4, W / 2 - .5):
        H.part(box(x - .1, fb - .02, pz - .2, x + .1, top - .1, pz), 'post', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), grain='y', area_per=.35, small_v=.004)
    H.part(box(-W / 2 + .3, top - .1, pz - .24, W / 2 - .3, top + .1, pz + .04), 'post', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), grain='x', area_per=.6, small_v=.005)
    add_roof_slab(H, [V(-W / 2 + .1, top + .1, pz + .35), V(W / 2 - .1, top + .1, pz + .35), V(W / 2 - .1, ey - .05, D / 2 + .3), V(-W / 2 + .1, ey - .05, D / 2 + .3)], .12, C)
    for k in range(3):
        H.part(box(d0 - .3, 0, pz + .12 + k * .32, d1 + .3, (fb - .02) * (3 - k) / 3, pz + .44 + k * .32), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=.6, small_v=.01,
               col=[((d0 - .3, 0, pz + .12 + k * .32), (d1 + .3, (fb - .02) * (3 - k) / 3, pz + .44 + k * .32))])
    add_neon(H, box(-W / 2 + .3, top + .1, pz + .05, W / 2 - .3, top + .16, pz + .1), hexc('ff5fc8'))   # a pink neon strip along the porch beam
    return H

# ---------------------------------------------------------------- HOUSE C: the brick townhouse (3 storeys, flat roof, parapet + cornice, a stoop)
def house_c():
    style(HOUSETT, 49); H = House('house_c', 37)
    C = dict(siding=hexc('a5503c'), trim=hexc('ece6da'), paint=hexc('e4d6bd'), plaster=hexc('c6baa6'), wood=hexc('ab8058'), roof=hexc('3c3d42'), soffit=hexc('e8e2d6'),
             fascia=hexc('ece6da'), glass=hexc('26343f'), glasscut=hexc('90b0c0'), door=hexc('1f3a2c'), shutter=hexc('1f3a2c'), brick=hexc('a5503c'), brickcut=hexc('c8705a'),
             conc=hexc('b9b4aa'), stonecut=hexc('d3cec4'), floor=hexc('94693f'))
    W, D, t, fb = 6.2, 8.0, .3, .6
    st = 3.0; top = fb + 3 * st; brick = (T['BRICK'], C['brick']); inn = (T['PAINT'], C['paint']); core = (T['BRICKCUT'], C['brickcut']); conc = (T['CONCRETE'], C['conc'])
    H.part(box(-W / 2 - .05, 0, -D / 2 - .05, W / 2 + .05, fb, D / 2 + .05), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=1.5, small_v=.03,
           col=[((-W / 2 - .05, 0, -D / 2 - .05), (W / 2 + .05, fb, D / 2 + .05))])
    for k in (1, 2):
        y = fb + k * st
        H.part(box(-W / 2 + t, y - .24, -D / 2 + t, W / 2 - t, y, D / 2 - t), 'floor', {'+y': (T['FLOOR'], C['floor']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']), grain='z', area_per=1.5, small_v=.02,
               col=[((-W / 2 + t, y - .24, -D / 2 + t), (W / 2 - t, y, D / 2 - t))])
    holes_f, holes_b, holes_s = [(.9, 1.95, fb, fb + 2.5)], [], []
    for k in range(3):
        y0 = fb + k * st + .9; y1 = y0 + 1.75
        if k == 0: holes_f += [(-2.3, -1.2, y0, y1), (-.6, .5, y0, y1)]
        else: holes_f += [(-2.3, -1.2, y0, y1), (-.55, .55, y0, y1), (1.2, 2.3, y0, y1)]
        holes_b += [(-2.0, -.9, y0, y1), (.9, 2.0, y0, y1)]
        holes_s += [(-1.0, .2, y0, y1)] if k else []
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top + .9, holes_f, brick, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top + .9, holes_b, brick, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top + .9, holes_s, brick, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top + .9, [], brick, inn, core)
    lint = (T['CONCRETE'], C['conc'])
    for h in holes_f[1:]: add_window(H, 'x', D / 2, t, +1, *h, C, mull=True, lintel=lint)
    for h in holes_b: add_window(H, 'x', -D / 2, t, -1, *h, C, lintel=lint)
    for h in holes_s: add_window(H, 'z', W / 2, t, +1, *h, C, lintel=lint)
    d0, d1, dy0, dy1 = holes_f[0]
    H.part(box(d0 + .07, dy0, D / 2 - t * .6, d1 - .07, dy1 - .5, D / 2 - t * .6 + .06), 'door', {'+z': (T['PDOOR'], C['door']), '-z': (T['PDOOR'], C['door'])}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.5, small_v=.004)
    H.part(box(d0 + .07, dy1 - .44, D / 2 - t * .55, d1 - .07, dy1 - .07, D / 2 - t * .55 + .025), 'glass', {r: (T['GLASS'], C['glass']) for r in ('+z', '-z')}, (T['GLASS'], C['glasscut']), weak=True, area_per=.2, small_v=.0006)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .07, dy1, D / 2 + .05), box(d1 - .07, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 + .07, dy1 - .5, D / 2 - t - .02, d1 - .07, dy1 - .44, D / 2 + .02), box(d0 - .14, dy1, D / 2 - .02, d1 + .14, dy1 + .26, D / 2 + .1)):
        H.part(P, 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='long', area_per=.3, small_v=.004)
    # the flat roof (inside the parapet) + the cornice band + the parapet cap
    H.part(box(-W / 2 + t, top - .26, -D / 2 + t, W / 2 - t, top, D / 2 - t), 'roof', {'+y': (T['CONCRETE'], C['roof']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']), grain='z', area_per=1.6, small_v=.02,
           col=[((-W / 2 + t, top - .26, -D / 2 + t), (W / 2 - t, top, D / 2 - t))])
    for z, s in ((D / 2, 1), (-D / 2, -1)):
        H.part(box(-W / 2 - .12, top - .35, min(z, z + s * .22), W / 2 + .12, top - .05, max(z, z + s * .22)), 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='x', area_per=.6, small_v=.006)
        H.part(box(-W / 2 - .04, top + .9, min(z - s * t, z + s * .05), W / 2 + .04, top + 1.02, max(z - s * t, z + s * .05)), 'trim', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, grain='x', area_per=.6, small_v=.006)
    for x, s in ((W / 2, 1), (-W / 2, -1)):
        H.part(box(min(x - s * t, x + s * .05), top + .9, -D / 2 + t, max(x - s * t, x + s * .05), top + 1.02, D / 2 - t), 'trim', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, grain='z', area_per=.6, small_v=.006)
    # the stoop: 4 concrete steps + a landing
    for k in range(4):
        H.part(box(d0 - .35, 0, D / 2 + .05 + k * .3, d1 + .35, fb * (4 - k) / 4, D / 2 + .35 + k * .3), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=.6, small_v=.01,
               col=[((d0 - .35, 0, D / 2 + .05 + k * .3), (d1 + .35, fb * (4 - k) / 4, D / 2 + .35 + k * .3))])
    # a chimney stack on the side wall's top
    H.part(box(-W / 2 + .05, top - .26, -1.6, -W / 2 + .85, top + 2.0, -.6), 'chimney', {r: brick for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, core, area_per=.6, small_v=.012,
           col=[((-W / 2 + .05, top - .26, -1.6), (-W / 2 + .85, top + 2.0, -.6))])
    add_sign(H, box(d1 + .2, dy1 - .7, D / 2, d1 + .9, dy1 - .2, D / 2 + .06), ['+z'], hexc('35f0ff'), hexc('2a2c33'))   # a little neon sign by the door
    add_neon(H, box(d0 - .15, dy1 + .27, D / 2 + .1, d1 + .15, dy1 + .32, D / 2 + .14), hexc('ffcf6a'))
    return H


# ================================================================ THE CITY SET (pass 2, his: "they don't fit our vibe"): buildings from our cyberpunk city -- dark facade panels
# in the blocks' palette, painted metal, metal ROLL SHUTTERS, AC units, pipes, LIT windows, NEON trim + signs, rooftop tanks / vents / antennas.
NEONC = dict(pink=hexc('ff2fd0'), cyan=hexc('35f0ff'), amber=hexc('ffae2a'), violet=hexc('9d5cff'))
def city_pal(facade, glow):
    return dict(siding=hexc(facade), trim=hexc('b4bac8'), paint=hexc('d8cfc2'), plaster=hexc('bdb3a3'), wood=hexc('9a7552'), roof=hexc('2b2d35'), soffit=hexc('3a3d48'),
                fascia=hexc('7d8394'), glass=hexc('1b2430'), glasscut=hexc('7fa6b8'), door=hexc('8f949e'), shutter=hexc('9da2ab'), brick=hexc('5a3a3c'), brickcut=hexc('a8584a'),
                conc=hexc('5c5f69'), stonecut=hexc('a7a39b'), floor=hexc('7d5d40'), metal=hexc('8a90a2'), metalcut=hexc('b8bcc4'), glow=hexc(glow), dark=hexc('23252d'))
MET = lambda C: {r: (T['TRIM'], C['metal']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}
def wall_fixture(axis, plane, t, s):
    """a box builder ON a wall's outer face: (a0, a1) along the wall, (y0, y1), (d0, d1) outward from the outer face"""
    def B(a0, a1, y0, y1, d0, d1):
        if axis == 'x':
            return box(a0, y0, plane + d0, a1, y1, plane + d1) if s > 0 else box(a0, y0, plane - d1, a1, y1, plane - d0)
        return box(plane + d0, y0, a0, plane + d1, y1, a1) if s > 0 else box(plane - d1, y0, a0, plane - d0, y1, a1)
    return B
def add_ac(H, B, u, y, C, w=.75, h=.55, d=.5):
    """an AC unit hung on a wall: the box (grille face out), two brackets under it"""
    H.part(B(u - w / 2, u + w / 2, y, y + h, 0, d), 'ac', {r: (T['TRIM'], C['metalcut']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')} | ({'+z': (T['VENT'], C['metalcut'])} if True else {}),
           (T['TRIM'], C['metal']), weak=True, area_per=.4, small_v=.006)
    for a in (u - w / 2 + .08, u + w / 2 - .1):
        H.part(B(a, a + .03, y - .2, y, 0, d * .8), 'ac', MET(C), (T['TRIM'], C['metal']), weak=True, area_per=.2, small_v=.002)
def add_pipe(H, B, u, y0, y1, C, r=.07, off=.06):
    H.part(B(u - r, u + r, y0, y1, off, off + 2 * r), 'pipe', MET(C), (T['TRIM'], C['metalcut']), weak=True, grain='y', area_per=.35, small_v=.002)
    for y in [y0 + (y1 - y0) * k / 4 for k in (1, 2, 3)]:
        H.part(B(u - r - .03, u + r + .03, y, y + .06, 0, off + 2 * r + .02), 'pipe', MET(C), (T['TRIM'], C['metalcut']), weak=True, area_per=.2, small_v=.002)
def add_neon(H, P, col):
    H.part(P, 'neon', {r: (T['NEON'], col) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['GLASS'], hexc('d8e8ff')), weak=True, grain='long', area_per=.35, small_v=.0015)
def add_sign(H, P, face_roles, col, frame_col):
    """a lit sign box: its face(s) the SIGN tile in the colour, the rest metal"""
    m = {r: (T['TRIM'], frame_col) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}
    for r in face_roles: m[r] = (T['SIGN'], col)
    H.part(P, 'sign', m, (T['TRIM'], frame_col), weak=True, area_per=.45, small_v=.004)
def add_parapet(H, W, D, top, t, h, C, neon=None):
    """a flat roof's parapet: four walls up from the roof line + a metal cap (+ a neon strip on the front's cap)"""
    ext = (T['SIDING'], C['siding']); inn = (T['CONCRETE'], C['conc']); core = (T['PLASTER'], C['plaster'])
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, top, top + h, [], ext, inn, core, kind='wall')
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, top, top + h, [], ext, inn, core, kind='wall')
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, top, top + h, [], ext, inn, core, kind='wall')
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, top, top + h, [], ext, inn, core, kind='wall')
    for (x0, z0, x1, z1) in ((-W / 2 - .04, D / 2 - t - .02, W / 2 + .04, D / 2 + .04), (-W / 2 - .04, -D / 2 - .04, W / 2 + .04, -D / 2 + t + .02), (W / 2 - t - .02, -D / 2 + t, W / 2 + .04, D / 2 - t), (-W / 2 - .04, -D / 2 + t, -W / 2 + t + .02, D / 2 - t)):
        H.part(box(x0, top + h, z0, x1, top + h + .08, z1), 'trim', MET(C), (T['CONCRETE'], C['stonecut']), weak=True, grain='long', area_per=.6, small_v=.006)
    if neon:
        add_neon(H, box(-W / 2, top + h - .12, D / 2 + .02, W / 2, top + h - .06, D / 2 + .07), neon)
def add_floor_slab(H, W, D, t, y, C, th=.22, top=None):
    H.part(box(-W / 2 + t, y - th, -D / 2 + t, W / 2 - t, y, D / 2 - t), 'floor', {'+y': top or (T['FLOOR'], C['floor']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']), grain='x', area_per=1.5, small_v=.02,
           col=[((-W / 2 + t, y - th, -D / 2 + t), (W / 2 - t, y, D / 2 - t))])
def add_found(H, W, D, fb, C):
    conc = (T['CONCRETE'], C['conc'])
    H.part(box(-W / 2 - .05, 0, -D / 2 - .05, W / 2 + .05, fb, D / 2 + .05), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=1.6, small_v=.03,
           col=[((-W / 2 - .05, 0, -D / 2 - .05), (W / 2 + .05, fb, D / 2 + .05))])
def add_rooftop(H, C, items):
    for kind, (x0, y0, z0, x1, y1, z1) in items:
        if kind == 'tank':
            H.part(box(x0, y0, z0, x1, y1, z1), 'chimney', MET(C) | {'+y': (T['SHINGLE'], C['metal'])}, (T['TRIM'], C['metalcut']), area_per=.6, small_v=.01, col=[((x0, y0, z0), (x1, y1, z1))])
        elif kind == 'vent':
            H.part(box(x0, y0, z0, x1, y1, z1), 'ac', MET(C) | {'+z': (T['VENT'], C['metalcut']), '-z': (T['VENT'], C['metalcut'])}, (T['TRIM'], C['metal']), weak=True, area_per=.4, small_v=.006)
        elif kind == 'antenna':
            H.part(box(x0, y0, z0, x1, y1, z1), 'pipe', MET(C), (T['TRIM'], C['metalcut']), weak=True, grain='y', area_per=.3, small_v=.002)

# ---- A: THE SHOP-HOUSE (two storeys: a lit shop front under a roll shutter, a neon sign box, glowing flats upstairs, AC units, a pipe, a rooftop tank)
def bld_shop():
    style(CITYTT); H = House('bld_shop', 11); C = city_pal('5f9a8c', 'a8f2ff')
    W, D, t, fb, st = 8.2, 6.6, .26, .25, 3.1; top = fb + 2 * st
    ext = (T['SIDING'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster'])
    add_found(H, W, D, fb, C); add_floor_slab(H, W, D, t, fb + st, C)
    shop = (-3.4, 1.4, fb + .15, fb + 2.55); door = (1.9, 3.0, fb, fb + 2.3); uy0, uy1 = fb + st + .8, fb + st + 2.2
    fh = [shop, door, (-3.2, -1.9, uy0, uy1), (-.65, .65, uy0, uy1), (1.9, 3.2, uy0, uy1)]
    bh = [(-2.8, -1.6, uy0, uy1), (1.4, 2.6, uy0, uy1), (-.6, .6, fb + 1.0, fb + 2.2)]
    sh = [(-1.6, -.5, uy0, uy1), (.6, 1.7, fb + .9, fb + 2.1)]
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top, fh, ext, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top, bh, ext, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top, sh[:1], ext, inn, core)
    add_window(H, 'x', D / 2, t, +1, *shop, C, mull=True, sill=False, glow=hexc('6aeaff'), roll=.32)   # the shop window, lit, its shutter a third down
    for h, g in zip(fh[2:], ('ffb85a', '4fe3ff', 'ff6fd8')): add_window(H, 'x', D / 2, t, +1, *h, C, mull=True, glow=hexc(g))
    for h, g in zip(bh, ('4fe3ff', None, 'ffb85a')): add_window(H, 'x', -D / 2, t, -1, *h, C, glow=hexc(g) if g else None)
    for h, g in zip(sh, ('ff6fd8', '4fe3ff')): add_window(H, 'z', W / 2, t, +1, *h, C, glow=hexc(g)); 
    add_window(H, 'z', -W / 2, t, -1, *sh[0], C, glow=hexc('ffb85a'))
    d0, d1, dy0, dy1 = door   # a metal door under its own roll shutter housing
    H.part(box(d0 + .05, dy0, D / 2 - t * .6, d1 - .05, dy1 - .05, D / 2 - t * .6 + .06), 'door', {'+z': (T['DOOR'], C['door']), '-z': (T['DOOR'], C['door'])}, (T['TRIM'], C['metalcut']), weak=True, grain='x', area_per=.5, small_v=.004)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .06, dy1, D / 2 + .05), box(d1 - .06, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 - .08, dy1 - .06, D / 2 - t - .02, d1 + .08, dy1 + .14, D / 2 + .08)):
        H.part(P, 'trim', MET(C), (T['TRIM'], C['metalcut']), weak=True, grain='long', area_per=.3, small_v=.004)
    F = wall_fixture('x', D / 2, t, +1)
    add_sign(H, F(-3.6, 1.6, fb + 2.75, fb + 3.0 + .05, 0, .22), ['+z'], NEONC['pink'], C['dark'])   # the shop's sign box over the window
    add_neon(H, F(-3.6, 1.6, fb + 2.68, fb + 2.74, .02, .08), NEONC['cyan'])
    add_ac(H, F, -2.55, uy0 - .75, C); add_ac(H, F, 2.55, uy0 - .75, C)
    add_pipe(H, F, W / 2 - .22, fb, top + .6, C)
    S = wall_fixture('z', W / 2, t, +1); add_ac(H, S, -1.05, uy0 - .7, C); add_pipe(H, S, 2.4, fb, top + .6, C)
    # a vertical blade sign on the front corner
    add_sign(H, box(W / 2 + .05, fb + st, D / 2 - .1, W / 2 + .2, top + .4, D / 2 + .75), ['+x', '-x'], NEONC['amber'], C['dark'])
    add_neon(H, box(W / 2 + .2, fb + st, D / 2 - .1, W / 2 + .25, top + .4, D / 2 - .04), NEONC['pink'])
    add_floor_slab(H, W, D, t, top, C, th=.24, top=(T['CONCRETE'], C['roof']))
    add_parapet(H, W, D, top, t, .7, C, neon=NEONC['cyan'])
    add_rooftop(H, C, [('tank', (-2.8, top, -2.2, -1.4, top + 1.6, -.8)), ('vent', (1.0, top, -1.8, 2.2, top + .7, -1.0)), ('antenna', (2.8, top, 1.6, 2.86, top + 3.0, 1.66))])
    return H

# ---- B: THE SMALL TOWER (four storeys: window bands lit at random, a tall vertical sign, balconies' rails, stacked AC units, a rooftop vent + mast)
def bld_tower():
    style(CITYTT); H = House('bld_tower', 23); C = city_pal('8a7fb0', '4fe3ff'); rng = random.Random(5)
    W, D, t, fb, st = 6.0, 6.0, .26, .25, 3.0; n = 4; top = fb + n * st
    ext = (T['SIDING'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster'])
    add_found(H, W, D, fb, C)
    for k in range(1, n): add_floor_slab(H, W, D, t, fb + k * st, C)
    fh, bh, sh, wh = [(-.55, .55, fb, fb + 2.3), (-2.4, -1.2, fb + .9, fb + 2.3), (1.2, 2.4, fb + .9, fb + 2.3)], [], [], []
    for k in range(1, n):
        y0 = fb + k * st + .75; y1 = y0 + 1.45
        fh += [(-2.4, -.2, y0, y1), (.4, 2.4, y0, y1)]; bh += [(-1.8, -.6, y0, y1), (.6, 1.8, y0, y1)]; sh += [(-1.4, 1.4, y0, y1)]; wh += [(-.6, .6, y0, y1)]
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top, fh, ext, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top, bh, ext, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top, wh, ext, inn, core)
    glows = ['4fe3ff', 'ffb85a', 'ff6fd8', 'a782ff', None]
    pick = lambda: (hexc(g) if (g := rng.choice(glows)) else None)
    add_window(H, 'x', D / 2, t, +1, *fh[1], C, glow=hexc('ff6fd8'), roll=.25); add_window(H, 'x', D / 2, t, +1, *fh[2], C, glow=hexc('4fe3ff'), roll=.55)
    for h in fh[3:]: add_window(H, 'x', D / 2, t, +1, *h, C, mull=True, glow=pick())
    for h in bh: add_window(H, 'x', -D / 2, t, -1, *h, C, glow=pick())
    for h in sh: add_window(H, 'z', W / 2, t, +1, *h, C, mull=True, glow=pick())
    for h in wh: add_window(H, 'z', -W / 2, t, -1, *h, C, glow=pick())
    d0, d1, dy0, dy1 = fh[0]
    H.part(box(d0 + .05, dy0, D / 2 - t * .6, d1 - .05, dy1 - .05, D / 2 - t * .6 + .06), 'door', {'+z': (T['DOOR'], C['door']), '-z': (T['DOOR'], C['door'])}, (T['TRIM'], C['metalcut']), weak=True, grain='x', area_per=.5, small_v=.004)
    F = wall_fixture('x', D / 2, t, +1)
    for k in range(1, n):   # a balcony rail per floor: a slab + a metal rail + a neon edge on the top one
        y = fb + k * st
        H.part(F(-2.6, 2.6, y - .12, y + .02, 0, .9), 'post', MET(C) | {'+y': (T['CONCRETE'], C['conc'])}, (T['CONCRETE'], C['stonecut']), area_per=.7, small_v=.008)
        H.part(F(-2.6, 2.6, y + .95, y + 1.0, .82, .88), 'trim', MET(C), (T['TRIM'], C['metalcut']), weak=True, grain='x', area_per=.4, small_v=.002)
        for a in (-2.55, -1.3, 0, 1.3, 2.5): H.part(F(a, a + .05, y + .02, y + .95, .82, .87), 'trim', MET(C), (T['TRIM'], C['metalcut']), weak=True, grain='y', area_per=.2, small_v=.002)
        if k == n - 1: add_neon(H, F(-2.6, 2.6, y - .12, y - .07, .9, .95), NEONC['violet'])
    S = wall_fixture('z', W / 2, t, +1)
    for k in range(1, n): add_ac(H, S, 2.2, fb + k * st + .3, C, w=.65, h=.5, d=.45)
    add_pipe(H, S, -2.5, fb, top + .5, C)
    B2 = wall_fixture('x', -D / 2, t, -1); add_pipe(H, B2, 2.6, fb, top + .5, C); add_ac(H, B2, 0, fb + 2 * st + .3, C)
    # the tall vertical sign off the front-left corner + its neon edges
    add_sign(H, box(-W / 2 - .95, fb + st * 1.2, D / 2 - .45, -W / 2 - .15, top + 1.2, D / 2 - .3), ['+z', '-z'], NEONC['cyan'], C['dark'])
    for (x0, x1) in ((-W / 2 - 1.0, -W / 2 - .95), (-W / 2 - .15, -W / 2 - .1)): add_neon(H, box(x0, fb + st * 1.2, D / 2 - .45, x1, top + 1.2, D / 2 - .3), NEONC['pink'])
    H.part(box(-W / 2 - .15, fb + st * 2, D / 2 - .42, -W / 2, fb + st * 2 + .12, D / 2 - .33), 'pipe', MET(C), (T['TRIM'], C['metalcut']), weak=True, area_per=.2, small_v=.002)
    add_floor_slab(H, W, D, t, top, C, th=.24, top=(T['CONCRETE'], C['roof']))
    add_parapet(H, W, D, top, t, .6, C, neon=NEONC['pink'])
    add_rooftop(H, C, [('vent', (-1.8, top, -1.6, -.4, top + .9, -.6)), ('antenna', (1.6, top, 1.2, 1.68, top + 4.0, 1.28)), ('tank', (.6, top, -2.0, 2.0, top + 1.3, -.8))])
    return H

# ---- C: THE NOODLE BAR (a wide one-storey corner shop + a loft: a big lit window, a metal awning with a neon edge, a roof sign, AC units on the roof)
def bld_bar():
    style(CITYTT); H = House('bld_bar', 37); C = city_pal('b07a58', 'ffb85a')
    W, D, t, fb, st = 9.4, 6.4, .26, .2, 3.4; top = fb + st + 2.2
    ext = (T['SIDING'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster'])
    add_found(H, W, D, fb, C); add_floor_slab(H, W, D, t, fb + st, C)
    shop = (-4.2, .6, fb + .2, fb + 2.7); door = (1.2, 2.3, fb, fb + 2.35); side = (2.9, 4.1, fb + .9, fb + 2.4); loft = [(-3.6, -1.0, fb + st + .5, fb + st + 1.6), (.4, 3.0, fb + st + .5, fb + st + 1.6)]
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top, [shop, door, side] + loft, ext, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top, [(-1.0, 1.0, fb + 1.0, fb + 2.2)], ext, inn, core)
    sh = [(-1.9, 1.9, fb + .3, fb + 2.6)]
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top, [], ext, inn, core)
    add_window(H, 'x', D / 2, t, +1, *shop, C, mull=True, sill=False, glow=hexc('ffb85a'))
    add_window(H, 'x', D / 2, t, +1, *side, C, glow=hexc('ff6fd8'), roll=.45)
    for h, g in zip(loft, ('4fe3ff', 'a782ff')): add_window(H, 'x', D / 2, t, +1, *h, C, glow=hexc(g))
    add_window(H, 'x', -D / 2, t, -1, -1.0, 1.0, fb + 1.0, fb + 2.2, C, glow=None)
    add_window(H, 'z', W / 2, t, +1, *sh[0], C, mull=True, sill=False, glow=hexc('ffb85a'), roll=.2)   # the corner's side window
    d0, d1, dy0, dy1 = door
    H.part(box(d0 + .05, dy0, D / 2 - t * .6, d1 - .05, dy1 - .05, D / 2 - t * .6 + .06), 'door', {'+z': (T['GLOWWIN'], hexc('ffb85a')), '-z': (T['GLOWWIN'], hexc('ffb85a'))}, (T['GLASS'], C['glasscut']), weak=True, area_per=.4, small_v=.002)
    F = wall_fixture('x', D / 2, t, +1)
    # the awning: a sloped ribbed-metal slab over the whole front + its neon edge + two struts
    ay = fb + 2.95
    add_roof_slab(H, [V(-W / 2 - .1, ay, D / 2 + 1.5), V(W / 2 + .1, ay, D / 2 + 1.5), V(W / 2 + .1, ay + .55, D / 2 + .02), V(-W / 2 - .1, ay + .55, D / 2 + .02)], .08, C | {'roof': hexc('8a3a5a'), 'soffit': hexc('2a2c33'), 'fascia': hexc('2a2c33')})
    add_neon(H, box(-W / 2 - .1, ay - .07, D / 2 + 1.46, W / 2 + .1, ay - .01, D / 2 + 1.52), NEONC['cyan'])
    for x in (-W / 2 + .4, W / 2 - .4): H.part(F(x - .03, x + .03, ay - .6, ay + .5, 0, 1.45), 'trim', MET(C), (T['TRIM'], C['metalcut']), weak=True, grain='z', area_per=.2, small_v=.002)
    add_sign(H, box(-3.4, top + .2, D / 2 - .3, 2.6, top + 1.3, D / 2 - .14), ['+z'], NEONC['pink'], C['dark'])   # the roof sign
    for (x0, x1) in ((-3.4, -3.3), (2.5, 2.6)): H.part(box(x0, top, D / 2 - .28, x1, top + .2, D / 2 - .16), 'trim', MET(C), (T['TRIM'], C['metalcut']), weak=True, area_per=.2, small_v=.002)
    add_neon(H, box(-3.45, top + 1.3, D / 2 - .3, 2.65, top + 1.36, D / 2 - .12), NEONC['amber'])
    add_pipe(H, F, -W / 2 + .2, fb, top + .4, C); S = wall_fixture('z', -W / 2, t, -1); add_pipe(H, S, 1.5, fb, top + .4, C); add_ac(H, S, -1.2, fb + 2.2, C)
    add_floor_slab(H, W, D, t, top, C, th=.24, top=(T['CONCRETE'], C['roof']))
    add_parapet(H, W, D, top, t, .45, C)
    add_rooftop(H, C, [('vent', (-3.8, top, -2.4, -2.6, top + .75, -1.6)), ('vent', (-2.2, top, -2.4, -1.0, top + .75, -1.6)), ('tank', (2.4, top, -2.4, 3.8, top + 1.2, -1.2))])
    return H

# ================================================================ THE MIXED STYLES TEST (Colin, Dec 18): a TALL TOWER (50 m: 3 real floors, then a hollow shell), a FLOATING
# PLATFORM and a CARRIER, pre-fractured like the city set. Anchors: ground for the tower; the platform's CORE and the carrier's ENGINES hold them up.
def oct_prism(cx, cz, r, y0, y1, n=8, rot=0.0):
    base = [V(cx + r * math.cos(rot + k * 2 * math.pi / n), y0, cz + r * math.sin(rot + k * 2 * math.pi / n)) for k in range(n)]
    return prism(base, V(0, y1 - y0, 0))
def bld_spire():
    style(CITYTT); H = House('bld_spire', 41); C = city_pal('6f86a8', '4fe3ff'); rng = random.Random(9)
    W, D, t, fb, st = 8.0, 8.0, .3, .3, 3.2; nIn = 3; yIn = fb + nIn * st; top = 50.0
    ext = (T['SIDING'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster'])
    add_found(H, W, D, fb, C)
    # the three real floors: windows, a lobby door, floors, one inner wall with a doorway per floor
    fh, sh = [(-.6, .6, fb, fb + 2.4)], []
    for k in range(nIn):
        y0 = fb + k * st + .8; y1 = y0 + 1.6
        if k: fh += [(-3.2, -1.4, y0, y1), (1.4, 3.2, y0, y1)]
        else: fh += [(-3.2, -1.4, y0, y1), (1.4, 3.2, y0, y1)]
        sh += [(-2.6, -.8, y0, y1), (.8, 2.6, y0, y1)]
    for (ax, pl, sg, holes) in (('x', D / 2, 1, fh), ('x', -D / 2, -1, sh), ('z', W / 2, 1, sh), ('z', -W / 2, -1, sh)):
        a0, a1 = (-W / 2, W / 2) if ax == 'x' else (-D / 2 + t, D / 2 - t)
        add_wall(H, ax, pl, t, sg, a0, a1, fb, yIn, holes, ext, inn, core)
        for h in holes[1:] if holes is fh else holes: add_window(H, ax, pl, t, sg, *h, C, mull=True, glow=hexc(rng.choice(['4fe3ff', 'ffb85a', 'ff6fd8', 'a782ff'])))
    d0, d1, dy0, dy1 = fh[0]
    H.part(box(d0 + .05, dy0, D / 2 - t * .6, d1 - .05, dy1 - .05, D / 2 - t * .6 + .06), 'door', {'+z': (T['GLOWWIN'], hexc('6aeaff')), '-z': (T['GLOWWIN'], hexc('6aeaff'))}, (T['GLASS'], C['glasscut']), weak=True, area_per=.4, small_v=.002)
    for k in range(1, nIn + 1): add_floor_slab(H, W, D, t, fb + k * st, C)
    for k in range(nIn):
        y0 = fb + k * st + (0 if k == 0 else .0); add_wall(H, 'z', .12, .24, 1, -D / 2 + t, D / 2 - t, y0 + (.0 if k == 0 else 0), fb + (k + 1) * st - .22, [(-.6, .6, y0, y0 + 2.2)], inn, inn, core, kind='wall')
    F = wall_fixture('x', D / 2, t, +1)
    add_sign(H, F(-3.4, 3.4, fb + 2.6, fb + 3.05, 0, .22), ['+z'], NEONC['cyan'], C['dark'])
    # the SHELL: one wall slab per face per 3-storey band (bigger chunks: dens 2.6), lit window panels on it, metal bands, corner neon, a floor every band
    H.dens = 4.2; band = 3 * st; y = yIn
    while y < top - .1:
        y1 = min(top, y + band)
        for (ax, pl, sg) in (('x', D / 2, 1), ('x', -D / 2, -1), ('z', W / 2, 1), ('z', -W / 2, -1)):
            a0, a1 = (-W / 2, W / 2) if ax == 'x' else (-D / 2 + t, D / 2 - t)
            add_wall(H, ax, pl, t, sg, a0, a1, y, y1, [], ext, inn, core)
            Bf = wall_fixture(ax, pl, t, sg)
            for k in range(3):
                fy = y + k * st + .7
                if fy + 1.5 > y1: break
                for u in (-2.6, 0.0, 2.6):
                    g = rng.random()
                    col = hexc(rng.choice(['4fe3ff', 'ffb85a', 'ff6fd8', 'a782ff', '9fb3ff'])) if g < .62 else C['glass']
                    H.part(Bf(u - .8, u + .8, fy, fy + 1.5, 0, .04), 'glass', {r: ((T['GLOWWIN'], col) if g < .62 else (T['GLASS'], col)) for r in ('+x', '-x', '+z', '-z')} | {r: (T['TRIM'], C['metal']) for r in ('+y', '-y')}, (T['GLASS'], C['glasscut']), weak=True, nbig=1, small_v=.004)
            H.part(Bf(-W / 2 - .02, W / 2 + .02, y1 - .14, y1, 0, .08), 'trim', MET(C), (T['TRIM'], C['metalcut']), weak=True, grain='long', area_per=1.0, small_v=.01)
        add_floor_slab(H, W, D, t, y1, C, th=.2)
        for (cx, cz) in ((W / 2, D / 2), (-W / 2, D / 2)):
            add_neon(H, box(cx - .06, y, cz, cx + .06 if cx > 0 else cx + .0, y1, cz + .06), NEONC['pink'] if cx > 0 else NEONC['cyan'])
        y = y1
    H.dens = 1.0
    add_parapet(H, W, D, top, t, .8, C, neon=NEONC['violet'])
    add_rooftop(H, C, [('antenna', (-.1, top, -.1, .1, top + 9, .1)), ('vent', (-3.0, top, -3.0, -1.4, top + 1.0, -1.8)), ('tank', (1.2, top, -3.2, 3.2, top + 1.8, -1.6))])
    add_sign(H, box(-3.6, top + .8, D / 2 - .4, 3.6, top + 3.2, D / 2 - .22), ['+z'], NEONC['pink'], C['dark'])   # (sits ON the parapet: a sign in the air fell at the first hit)
    return H
def plat_float():
    """a FLOATING PLATFORM: a metal deck with a neon edge + rails, four thruster pods under it, a glowing core that holds it up"""
    style(CITYTT); H = House('plat_float', 43); H.lift = 11.0; C = city_pal('5b6480', '4fe3ff'); W = 8.0; y0 = 1.2
    deck = (T['TRIM'], C['metal']); grate = (T['VENT'], C['metalcut'])
    H.part(box(-W / 2, y0, -W / 2, W / 2, y0 + .35, W / 2), 'floor', {'+y': (T['SHINGLE'], C['metal']), '-y': deck, '+x': deck, '-x': deck, '+z': deck, '-z': deck}, (T['TRIM'], C['metalcut']), area_per=1.6, small_v=.02,
           col=[((-W / 2, y0, -W / 2), (W / 2, y0 + .35, W / 2))])
    for (x0, z0, x1, z1) in ((-W / 2, W / 2 - .06, W / 2, W / 2), (-W / 2, -W / 2, W / 2, -W / 2 + .06), (W / 2 - .06, -W / 2, W / 2, W / 2), (-W / 2, -W / 2, -W / 2 + .06, W / 2)):
        add_neon(H, box(x0, y0 + .12, z0, x1, y0 + .22, z1), NEONC['cyan'])
        H.part(box(x0, y0 + 1.0, z0, x1, y0 + 1.06, z1), 'trim', MET(C), (T['TRIM'], C['metalcut']), weak=True, grain='long', area_per=.5, small_v=.003)
    for k in range(9):
        for (x, z) in ((-W / 2 + .03 + k * (W - .06) / 8, W / 2 - .03), (-W / 2 + .03 + k * (W - .06) / 8, -W / 2 + .03)):
            H.part(box(x - .03, y0 + .35, z - .03, x + .03, y0 + 1.0, z + .03), 'trim', MET(C), (T['TRIM'], C['metalcut']), weak=True, area_per=.3, small_v=.002)
    H.anchor = True
    H.part(oct_prism(0, 0, 1.2, 0, y0, 8, .39), 'chimney', {r: (T['TRIM'], C['dark']) for r in ('a', 'b', 's')}, (T['TRIM'], C['metalcut']), area_per=.8, small_v=.012)   # the CORE
    add_neon(H, oct_prism(0, 0, .7, -.12, 0, 8, .39), NEONC['cyan'])
    H.anchor = False
    for (x, z) in ((2.6, 2.6), (-2.6, 2.6), (2.6, -2.6), (-2.6, -2.6)):
        H.part(oct_prism(x, z, .55, y0 - .9, y0, 8, .39), 'ac', {r: (T['TRIM'], C['metal']) for r in ('a', 'b', 's')}, (T['TRIM'], C['metalcut']), area_per=.5, small_v=.006)
        add_neon(H, oct_prism(x, z, .4, y0 - 1.0, y0 - .9, 8, .39), NEONC['pink'])
    H.part(box(-2.2, y0 + .35, -2.2, 2.2, y0 + .38, 2.2), 'trim', {'+y': grate}, (T['TRIM'], C['metalcut']), weak=True, area_per=1.2, small_v=.005)
    return H
def carrier():
    """a CARRIER: a long armoured hull (a hexagonal prism, a wedge nose), a bridge tower, two engine nacelles (they hold it up), containers on deck"""
    style(CITYTT); H = House('carrier', 47); H.lift = 22.0; H.rot90 = True; C = city_pal('a4aec8', 'ffb85a'); C['plaster'] = hexc('d2d6de'); C['metal'] = hexc('b0b6c6'); L = 20.0; hw = 2.6; y0 = 1.5; hh = 1.6   # (2206) a BRIGHTER hull: light steel, not a night silhouette
    hull = (T['SIDING'], C['siding']); met = (T['TRIM'], C['metal'])
    sec = [V(-hw, y0 + hh * .5, 0), V(-hw * .7, y0, 0), V(hw * .7, y0, 0), V(hw, y0 + hh * .5, 0), V(hw * .85, y0 + hh, 0), V(-hw * .85, y0 + hh, 0)]
    nseg = 4
    for k in range(nseg):
        z0 = -L / 2 + 3 + k * (L - 3) / nseg
        P = prism([p + V(0, 0, z0) for p in sec], V(0, 0, (L - 3) / nseg))
        H.part(P, 'wall', {'a': hull, 'b': hull, 's': hull}, (T['PLASTER'], C['plaster']), area_per=1.4, small_v=.03)
    # the nose: a box clipped into a wedge
    N = box(-hw, y0, -L / 2, hw, y0 + hh, -L / 2 + 3)
    N = clip(N, V(0, -1, -.9).normalized(), V(0, -1, -.9).normalized().dot(V(0, y0 + hh * .2, -L / 2 + 3)), 's'); N = clip(N, V(-1, 0, -.7).normalized(), V(-1, 0, -.7).normalized().dot(V(-hw * .9, 0, -L / 2 + 3)), 's'); N = clip(N, V(1, 0, -.7).normalized(), V(1, 0, -.7).normalized().dot(V(hw * .9, 0, -L / 2 + 3)), 's')
    H.part(N, 'wall', {r: hull for r in ('+x', '-x', '+y', '-y', '+z', '-z', 's')}, (T['PLASTER'], C['plaster']), area_per=1.2, small_v=.03)
    # the bridge tower + its lit windows
    H.part(box(-1.4, y0 + hh, L / 2 - 5.5, 1.4, y0 + hh + 2.4, L / 2 - 2.0), 'wall', {r: hull for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['PLASTER'], C['plaster']), area_per=1.0, small_v=.02)
    H.part(box(-1.2, y0 + hh + 1.2, L / 2 - 5.56, 1.2, y0 + hh + 1.9, L / 2 - 5.5), 'glass', {r: (T['GLOWWIN'], hexc('ffb85a')) for r in ('+z', '-z')}, (T['GLASS'], C['glasscut']), weak=True, nbig=2, small_v=.003)
    add_neon(H, box(-1.45, y0 + hh + 2.4, L / 2 - 5.55, 1.45, y0 + hh + 2.48, L / 2 - 1.95), NEONC['amber'])
    # containers on the deck
    for k, col in enumerate(('c0473b', '3b7dc0', 'c09a3b', '5aa36a')):
        z = -L / 2 + 4 + k * 2.7
        H.part(box(-1.9, y0 + hh, z, 1.9, y0 + hh + 1.25, z + 2.4), 'found', {r: (T['DOOR'], hexc(col)) for r in ('+x', '-x', '+z', '-z')} | {'+y': (T['SHINGLE'], hexc(col)), '-y': met}, (T['TRIM'], C['metalcut']), area_per=1.2, small_v=.02)
    # two engine nacelles (the anchors) on short wings + their glowing exhausts
    for sx in (-1, 1):
        H.part(box(sx * hw - (.0 if sx > 0 else 1.6), y0 + .5, -2, sx * hw + (1.6 if sx > 0 else 0), y0 + .8, 2), 'roof', {r: met for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['TRIM'], C['metalcut']), area_per=.8, small_v=.008)
        H.anchor = True
        P = prism([V(sx * (hw + 2.3) + .8 * math.cos(k * math.pi / 4 + .39), y0 + .65 + .8 * math.sin(k * math.pi / 4 + .39), -3.0) for k in range(8)], V(0, 0, 6.0))
        H.part(P, 'chimney', {'a': met, 'b': met, 's': (T['SIDING'], C['dark'])}, (T['TRIM'], C['metalcut']), area_per=.9, small_v=.015)
        H.anchor = False
        add_neon(H, prism([V(sx * (hw + 2.3) + .6 * math.cos(k * math.pi / 4 + .39), y0 + .65 + .6 * math.sin(k * math.pi / 4 + .39), 3.0) for k in range(8)], V(0, 0, .12)), NEONC['cyan'])
    add_neon(H, box(-hw * .85, y0 + hh - .05, -L / 2 + 3, -hw * .85 + .06, y0 + hh + .02, L / 2), NEONC['pink']); add_neon(H, box(hw * .85 - .06, y0 + hh - .05, -L / 2 + 3, hw * .85, y0 + hh + .02, L / 2), NEONC['pink'])
    # (2206) lit PORTHOLE rows down both flanks (warm, a few dark) + a cyan BELLY strip, so it reads from the street at night
    yp = y0 + hh * .66; xp = hw * (1 - (yp - y0 - hh * .5) / (hh * .5) * .15)
    for sx in (-1, 1):
        for k in range(13):
            z = -L / 2 + 3.6 + k * 1.3
            if k in (4, 9): continue
            x0, x1 = (xp - .03, xp + .04) if sx > 0 else (-xp - .04, -xp + .03)
            add_neon(H, box(x0, yp - .11, z, x1, yp + .11, z + .42), NEONC['amber'] if (k + (sx > 0)) % 5 else NEONC['cyan'])
    add_neon(H, box(-.09, y0 - .05, -L / 2 + 3.2, .09, y0 + .01, L / 2 - .4), NEONC['cyan'])
    return H

# ================================================================ BLOCK + FRACTURE (pass 3, his: "a FOUNDATION of blocks, buildings on top, FLOORS divided by block slabs"): the
# 2128 colonial's shape and surfaces (clapboard, shingles, a panelled door, painted trim; lightly grimed), its two storeys FRACTURED, standing on a BLOCK
# foundation (1 m) and split by a BLOCK floor slab (1 m) -- the blocks are the game's own 0.5 m cells, listed in the json (H.blocks) and laid by the runtime;
# heights on the 0.5 m grid. A fractured chunk resting on a block top is held while blocks are under it (bb); the slab's cells over the walls are held by them.
def house_mix():
    style(HOUSETT, 11); H = House('house_mix', 13); C = dict(siding=hexc('9fb3c2'), trim=hexc('e6e2d8'), paint=hexc('e3d7c3'), plaster=hexc('cdbfa9'), wood=hexc('a9825a'), roof=hexc('4a4b52'), soffit=hexc('e2ddd0'),
        fascia=hexc('e6e2d8'), glass=hexc('283846'), glasscut=hexc('8fb4c4'), door=hexc('8a2b25'), shutter=hexc('2f4a3a'), brick=hexc('8e4636'), brickcut=hexc('bf6650'), conc=hexc('a3a097'), stonecut=hexc('c8c3b8'),
        floor=hexc('9c6f45'), metal=hexc('8a90a2'), metalcut=hexc('b8bcc4'))
    W, D, t, fb, st, slab = 8.5, 6.5, .25, 1.0, 3.0, 1.0
    y1a, y1b = fb, fb + st; y2a = y1b + slab; y2b = y2a + st; top = y2b
    ext = (T['CLAP'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster']); trim = (T['PTRIM'], C['trim']); wood = (T['WOOD'], C['wood'])
    H.blocks = [(-W / 2 - .25, 0, -D / 2 - .25, W / 2 + .25, fb, D / 2 + 1.75, 'stone'), (-W / 2, y1b, -D / 2, W / 2, y2a, D / 2, 'pj6')]   # the foundation (+ the porch's), the slab
    H.btops = [fb, y2a]
    for (ya, yb) in ((y1a, y1b), (y2a, y2b)):
        wy0, wy1 = ya + .85, ya + 2.2
        if ya == y1a: fh = [(-.5, .5, ya, ya + 2.2), (-3.1, -2.0, wy0, wy1), (2.0, 3.1, wy0, wy1)]
        else: fh = [(-3.1, -2.0, wy0, wy1), (-.55, .55, wy0, wy1), (2.0, 3.1, wy0, wy1)]
        bh = [(-3.1, -2.0, wy0, wy1), (2.0, 3.1, wy0, wy1), (-.5, .5, wy0 + .3, wy1)]
        sh = [(-1.6, -.6, wy0, wy1), (.9, 1.9, wy0, wy1)]
        add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, ya, yb, fh, ext, inn, core)
        add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, ya, yb, bh, ext, inn, core)
        add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, ya, yb, sh, ext, inn, core)
        add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, ya, yb, sh[1:], ext, inn, core)
        for h in (fh[1:] if ya == y1a else fh): add_window(H, 'x', D / 2, t, +1, *h, C, shutters=C['shutter'])
        for h in bh: add_window(H, 'x', -D / 2, t, -1, *h, C, mull=h[1] - h[0] > .9)
        for h in sh: add_window(H, 'z', W / 2, t, +1, *h, C)
        for h in sh[1:]: add_window(H, 'z', -W / 2, t, -1, *h, C)
        for x in (-W / 2, W / 2):
            for z in (-D / 2, D / 2):
                sx, sz = (1 if x > 0 else -1), (1 if z > 0 else -1)
                H.part(box(min(x, x + sx * .05), ya, min(z - sz * .16, z + sz * .05), max(x, x + sx * .05), yb, max(z - sz * .16, z + sz * .05)), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='y', area_per=.6, small_v=.004)
        for z, sgn in ((D / 2, 1), (-D / 2, -1)):
            H.part(box(-W / 2 - .05, yb - .26, min(z, z + sgn * .04), W / 2 + .05, yb, max(z, z + sgn * .04)), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='x', area_per=.6, small_v=.004)
    d0, d1, dy0, dy1 = -.5, .5, y1a, y1a + 2.2
    H.part(box(d0 + .06, dy0, D / 2 - t * .6, d1 - .06, dy1 - .06, D / 2 - t * .6 + .06), 'door', {'+z': (T['PDOOR'], C['door']), '-z': (T['PDOOR'], C['door'])}, wood, weak=True, grain='y', area_per=.5, small_v=.004)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .06, dy1, D / 2 + .05), box(d1 - .06, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 - .08, dy1 - .06, D / 2 - t - .02, d1 + .08, dy1 + .12, D / 2 + .06)):
        H.part(P, 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.004)
    # the gable roof (as 2128), on the top storey
    pitch = math.radians(36); oh = .4; rise = (D / 2) * math.tan(pitch); ry = top + rise; C2 = C | {'roof': hexc('4a4b52')}
    for x, sg in ((W / 2, 1), (-W / 2, -1)): add_gable(H, x, t, sg, -D / 2, D / 2, top, 0, ry, C2, ext)
    ey = top - oh * math.tan(pitch); xo = W / 2 + .35
    for sg in (1, -1):
        add_roof_slab(H, [V(-xo, ey, sg * (D / 2 + oh)), V(xo, ey, sg * (D / 2 + oh)), V(xo, ry + .1, 0), V(-xo, ry + .1, 0)], .17, C2)
    for part in H.parts[-2:]: part['mats']['a'] = (T['SHING'], C['roof'])   # shingles, not the city's ribbed metal
    H.part(box(-xo - .02, ry - .02, -.14, xo + .02, ry + .2, .14), 'trim', {r: (T['SHING'], C['roof']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='x', area_per=.8, small_v=.006)
    # the brick chimney, on the foundation's west edge, up past the roof
    H.part(box(-W / 2 - .6, fb, -.5, -W / 2 - .02, ry + 1.0, .5), 'chimney', {r: (T['BRICK'], C['brick']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['BRICKCUT'], C['brickcut']), area_per=.7, small_v=.012,
           col=[((-W / 2 - .6, fb, -.5), (-W / 2 - .02, ry + 1.0, .5))])
    # the porch: two posts on the foundation, a beam, a shed roof; concrete steps up to the door
    pz = D / 2 + 1.5
    for x in (-1.3, 1.3): H.part(box(x - .08, fb, pz - .16, x + .08, fb + 2.55, pz), 'post', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, grain='y', area_per=.35, small_v=.003)
    H.part(box(-1.55, fb + 2.55, pz - .2, 1.55, fb + 2.75, pz + .04), 'post', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, grain='x', area_per=.5, small_v=.004)
    add_roof_slab(H, [V(-1.75, fb + 2.75, pz + .3), V(1.75, fb + 2.75, pz + .3), V(1.75, fb + 2.98, D / 2 + .02), V(-1.75, fb + 2.98, D / 2 + .02)], .12, C2); H.parts[-1]['mats']['a'] = (T['SHING'], C['roof'])
    for k in range(3):
        H.part(box(-.9, 0, D / 2 + 1.75 + k * .32, .9, fb * (3 - k) / 3, D / 2 + 2.07 + k * .32), 'found', {r: (T['CONCRETE'], C['conc']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=.6, small_v=.01,
               col=[((-.9, 0, D / 2 + 1.75 + k * .32), (.9, fb * (3 - k) / 3, D / 2 + 2.07 + k * .32))])
    return H

# ---------------------------------------------------------------- fracture one house
GRAIN = {'x': (0.35, 1, 1), 'y': (1, 0.35, 1), 'z': (1, 1, 0.35)}

def metric_for(part, P):
    g = part['grain']
    if g is None: return (1, 1, 1)
    if g in GRAIN: return GRAIN[g]
    lo, hi = bounds(P); sz = hi - lo
    if g == 'long':
        ax = max(range(3), key=lambda i: sz[i]); m = [1, 1, 1]; m[ax] = .35; return tuple(m)
    if g == 'slope':  # roof boards run down the slope: stretch along the slab's longest horizontal-ish extent
        ax = 0 if sz.x > sz.z else 2; m = [1, 1, 1]; m[2 - ax if ax == 0 else 0] = .55; return tuple(m)
    return (1, 1, 1)

def major_area(P):
    lo, hi = bounds(P); s = sorted([hi.x - lo.x, hi.y - lo.y, hi.z - lo.z]); return s[1] * s[2], s[0]

# the piece budget, per kind (x the part's own numbers): small_v = target small-chunk volume, area = target big-chunk face area
KSV = dict(wall=2.0, roof=2.0, glass=2.2, trim=2.0, found=2.4, floor=2.0, chimney=2.0, shutter=1.6, post=1.5, door=1.6, ac=1.6, pipe=1.6, neon=2.0, sign=1.6)
KA = dict(trim=1.6, glass=1.4, found=1.3, wall=1.15, roof=1.1)
def fracture(H):
    rng = H.rng; bigs = []; smalls = []
    for pi, part in enumerate(H.parts):
        P = part['P']; A, thin = major_area(P)
        n = part['nbig'] or max(1, int(round(A / (part['area_per'] * KA.get(part['kind'], 1)) * rng.uniform(.85, 1.15))))
        M = metric_for(part, P)
        seeds = seeds_in(P, n, rng, part['cluster'] * .5) if n > 1 else []
        cl = cells(P, seeds, M, 'cut') if len(seeds) > 1 else [(0, P)]
        for _, Cb in cl:
            vb = volume(Cb)
            ns = max(2, min(18, int(round(vb / (part['small_v'] * KSV.get(part['kind'], 1)) * rng.uniform(.8, 1.25)))))
            ss = seeds_in(Cb, ns, rng, part['cluster'])
            sc = cells(Cb, ss, M, 'cut') if len(ss) > 1 else [(0, Cb)]
            b = dict(P=Cb, part=pi, vol=vb, smalls=[c for _, c in sc])
            bigs.append(b)
    print(H.name, 'parts', len(H.parts), 'big', len(bigs), 'small', sum(len(b['smalls']) for b in bigs))
    return bigs

def centroid_vol(P):
    c = poly_centroid(P); tot = 0.0; acc = V(0, 0, 0)
    for vs, _ in P:
        for i in range(1, len(vs) - 1):
            v = (vs[0] - c).dot((vs[i] - c).cross(vs[i + 1] - c)) / 6.0; g = (c + vs[0] + vs[i] + vs[i + 1]) / 4.0
            tot += v; acc = acc + g * v
    return (acc / tot) if abs(tot) > 1e-12 else c

def morton(p, lo, hi):
    def spread(v):
        v = int(max(0, min(1023, v))); r = 0
        for i in range(10): r |= ((v >> i) & 1) << (3 * i)
        return r
    q = [(p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 1023 for i in range(3)]
    return spread(q[0]) | (spread(q[1]) << 1) | (spread(q[2]) << 2)

def neighbours(bigs, parts):
    """two big chunks touch: a face of one lies on a face of the other (coplanar, opposite normals, overlapping) -- within a part (the Voronoi
    faces) and between parts (a wall piece on the foundation, a window frame in its hole, the roof on the wall tops)"""
    F = []
    for bi, b in enumerate(bigs):
        lo, hi = bounds(b['P']); b['lo'], b['hi'] = lo, hi
        for vs, _ in b['P']:
            n = face_normal(vs).normalized(); F.append((bi, n, n.dot(vs[0]), vs))
    # a coarse grid over the box of every chunk to find candidates
    cand = set(); cell = .6; grid = {}
    for bi, b in enumerate(bigs):
        lo, hi = b['lo'], b['hi']
        for gx in range(int(math.floor((lo.x - .03) / cell)), int(math.floor((hi.x + .03) / cell)) + 1):
            for gy in range(int(math.floor((lo.y - .03) / cell)), int(math.floor((hi.y + .03) / cell)) + 1):
                for gz in range(int(math.floor((lo.z - .03) / cell)), int(math.floor((hi.z + .03) / cell)) + 1):
                    grid.setdefault((gx, gy, gz), []).append(bi)
    for L in grid.values():
        for i in range(len(L)):
            for j in range(i + 1, len(L)):
                a, b = L[i], L[j]
                if a == b: continue
                A, B = bigs[a], bigs[b]
                if A['lo'].x > B['hi'].x + .03 or B['lo'].x > A['hi'].x + .03 or A['lo'].y > B['hi'].y + .03 or B['lo'].y > A['hi'].y + .03 or A['lo'].z > B['hi'].z + .03 or B['lo'].z > A['hi'].z + .03: continue
                cand.add((min(a, b), max(a, b)))
    nb = [set() for _ in bigs]
    for a, b in cand:
        # contact: a vertex of one within 2 cm of the other's convex volume (all face planes), both ways -- a cheap "they touch" test
        def inside(p, P, tol):
            for vs, _ in P:
                n = face_normal(vs).normalized()
                if n.dot(p) - n.dot(vs[0]) > tol: return False
            return True
        A, B = bigs[a]['P'], bigs[b]['P']
        hits = sum(1 for f in A for p in f[0] if inside(p, B, .02)) + sum(1 for f in B for p in f[0] if inside(p, A, .02))
        if hits >= 3: nb[a].add(b); nb[b].add(a)
    return nb

def uv_of(p, n, tile, fit=None):
    m = TILE_M.get(tile, 1.5)
    if abs(n.y) > .95: u, v = V(1, 0, 0), V(0, 0, 1)
    else:
        u = V(0, 1, 0).cross(n).normalized(); v = n.cross(u).normalized()
    if fit:
        (u0, u1, v0, v1) = fit
        return ((p.dot(u) - u0) / max(1e-6, u1 - u0), (p.dot(v) - v0) / max(1e-6, v1 - v0))
    return (p.dot(u) / m, p.dot(v) / m)

class Mesh:
    def __init__(s): s.pos, s.nrm, s.uv, s.col, s.tile, s.chunk, s.idx = [], [], [], [], [], [], []
    def face(s, vs, n, tile, colr, chunk, origin, fit, jitter=1.0):
        b = len(s.pos) // 3
        for p in vs:
            uu = uv_of(p, n, tile, fit)
            q = p - origin; s.pos += [q.x, q.y, q.z]; s.nrm += [n.x, n.y, n.z]; s.uv += [uu[0], uu[1]]
            # baked grounding: the outside darkens a little toward the ground (AO-ish), every chunk a hair different
            g = .78 + .22 * min(1.0, max(0.0, p.y / 1.4)); k = g * jitter
            s.col += [max(0, min(255, int(c * k * 255 + .5))) for c in colr] + [255]
            s.tile.append(float(tile)); s.chunk.append(float(chunk))
        for i in range(1, len(vs) - 1): s.idx += [b, b + i, b + i + 1]

def surface(part, role):
    if role == 'cut': return part['core']
    return part['mats'].get(role, part['core'])

def fit_rect(part, P, n):
    """for FIT tiles: the part's face extent in that face's own (u, v)"""
    if abs(n.y) > .95: u, v = V(1, 0, 0), V(0, 0, 1)
    else: u = V(0, 1, 0).cross(n).normalized(); v = n.cross(u).normalized()
    pts = [p for f in P for p in f[0]]
    us = [p.dot(u) for p in pts]; vs = [p.dot(v) for p in pts]
    return (min(us), max(us), min(vs), max(vs))

def emit(M, P, part, chunk, origin, rng, orig=None):
    """orig: the part's original polytope (FIT tiles measure across IT, so a broken door's pieces still show their bit of the panels)"""
    jit = rng.uniform(.93, 1.05)
    for vs, role in P:
        n = face_normal(vs).normalized(); tile, colr = surface(part, role)
        fit = fit_rect(part, orig or P, n) if tile in FIT and role != 'cut' else None
        j = jit * (rng.uniform(.9, 1.04) if role == 'cut' else 1.0)
        M.face(vs, n, tile, colr, chunk, origin, fit, j)

def place(H):
    """(mixed styles) H.lift (m up) + H.rot90 (a quarter turn about Y): baked into every part (its faces keep their surfaces) and its collision boxes"""
    lift, rot = getattr(H, 'lift', 0.0), getattr(H, 'rot90', False)
    if not lift and not rot: return
    tf = (lambda p: V(p.z, p.y + lift, -p.x)) if rot else (lambda p: V(p.x, p.y + lift, p.z))
    for part in H.parts:
        part['P'] = [[[tf(v) for v in vs], role] for vs, role in part['P']]
        if part['col']:
            nc = []
            for a, b in part['col']:
                pts = [tf(V(x, y, z)) for x in (a[0], b[0]) for y in (a[1], b[1]) for z in (a[2], b[2])]
                nc.append(((min(q.x for q in pts), min(q.y for q in pts), min(q.z for q in pts)), (max(q.x for q in pts), max(q.y for q in pts), max(q.z for q in pts))))
            part['col'] = nc
def build(Hf):
    H = Hf(); place(H); bigs = fracture(H); rng = random.Random(7)
    # order the big chunks by a Morton code of their centre (a blast's chunks then sit in one short index range)
    for b in bigs: b['c'] = centroid_vol(b['P'])
    lo = V(min(b['c'].x for b in bigs), min(b['c'].y for b in bigs), min(b['c'].z for b in bigs)); hi = V(max(b['c'].x for b in bigs), max(b['c'].y for b in bigs), max(b['c'].z for b in bigs))
    bigs.sort(key=lambda b: morton(b['c'], lo, hi))
    nb = neighbours(bigs, H.parts)
    intact, big, small = Mesh(), Mesh(), Mesh()
    O = V(0, 0, 0)
    for part in H.parts: emit(intact, part['P'], part, 0, O, rng)
    meta_b, meta_s, sidx = [], [], 0
    for bi, b in enumerate(bigs):
        part = H.parts[b['part']]; c = b['c'] = V(round(b['c'].x, 4), round(b['c'].y, 4), round(b['c'].z, 4))
        emit(big, b['P'], part, bi, c, rng, part['P'])
        i0 = sidx; t0 = len(small.idx)
        for sP in b['smalls']:
            sc = centroid_vol(sP); sc = V(round(sc.x, 3), round(sc.y, 3), round(sc.z, 3)); emit(small, sP, part, sidx, sc, rng, part['P'])  # the json centre exactly
            slo, shi = bounds(sP)
            meta_s.append(dict(c=[round(sc.x, 3), round(sc.y, 3), round(sc.z, 3)], h=[round((shi.x - slo.x) / 2, 3), round((shi.y - slo.y) / 2, 3), round((shi.z - slo.z) / 2, 3)], b=bi))
            sidx += 1
        lo_, hi_ = b['lo'], b['hi']
        meta_b.append(dict(c=[round(c.x, 4), round(c.y, 4), round(c.z, 4)], lo=[round(lo_.x - c.x, 3), round(lo_.y - c.y, 3), round(lo_.z - c.z, 3)], hi=[round(hi_.x - c.x, 3), round(hi_.y - c.y, 3), round(hi_.z - c.z, 3)],
                           v=round(b['vol'], 5), p=b['part'], n=sorted(nb[bi]), a=1 if (lo_.y < .03 or H.parts[b['part']].get('anchor')) else 0, bb=1 if any(abs(lo_.y - y) < .04 for y in getattr(H, 'btops', [])) else 0, s0=i0, sn=sidx - i0, i0=t0, i1=len(small.idx)))
    parts = []
    for part in H.parts:
        lo_, hi_ = bounds(part['P'])
        parts.append(dict(k=part['kind'], w=1 if part['weak'] else 0, col=[[list(map(lambda q: round(q, 3), a)), list(map(lambda q: round(q, 3), b))] for a, b in (part['col'] or [])],
                          lo=[round(lo_.x, 3), round(lo_.y, 3), round(lo_.z, 3)], hi=[round(hi_.x, 3), round(hi_.y, 3), round(hi_.z, 3)]))
    allp = [p for part in H.parts for f in part['P'] for p in f[0]]
    meta = dict(name=H.name, lo=[round(min(p.x for p in allp), 3), round(min(p.y for p in allp), 3), round(min(p.z for p in allp), 3)],
                hi=[round(max(p.x for p in allp), 3), round(max(p.y for p in allp), 3), round(max(p.z for p in allp), 3)],
                parts=parts, blocks=[[round(v, 3) for v in b[:6]] + [b[6]] for b in getattr(H, 'blocks', [])], big=meta_b, small=meta_s, tris=dict(intact=len(intact.idx) // 3, big=len(big.idx) // 3, small=len(small.idx) // 3),
                verts=dict(intact=len(intact.pos) // 3, big=len(big.pos) // 3, small=len(small.pos) // 3))
    return H, intact, big, small, meta

# ---------------------------------------------------------------- a plain glb writer (three meshes, one primitive each, every attribute exactly as wanted)
def write_glb(path, meshes):
    bins = bytearray(); views, accs, gmeshes, nodes = [], [], [], []
    def add(data, fmt, comp, typ, count, target=None, norm=False, mm=None):
        while len(bins) % 4: bins.append(0)
        off = len(bins); bins.extend(struct.pack('<%d%s' % (len(data), fmt), *data))
        v = dict(buffer=0, byteOffset=off, byteLength=len(bins) - off)
        if target: v['target'] = target
        views.append(v); a = dict(bufferView=len(views) - 1, componentType=comp, count=count, type=typ)
        if norm: a['normalized'] = True
        if mm: a['min'], a['max'] = mm
        accs.append(a); return len(accs) - 1
    for name, M in meshes:
        n = len(M.pos) // 3
        xs, ys, zs = M.pos[0::3], M.pos[1::3], M.pos[2::3]
        attrs = dict(POSITION=add(M.pos, 'f', 5126, 'VEC3', n, 34962, mm=([min(xs), min(ys), min(zs)], [max(xs), max(ys), max(zs)])),
                     TEXCOORD_0=add(M.uv, 'f', 5126, 'VEC2', n, 34962),  # no NORMAL: every face is flat, the runtime shades flat (flatShading = screen-space derivatives) -- 12 bytes a vertex saved
                     COLOR_0=add(M.col, 'B', 5121, 'VEC4', n, 34962, norm=True), _TILE=add(M.tile, 'f', 5126, 'SCALAR', n, 34962), _CHUNK=add(M.chunk, 'f', 5126, 'SCALAR', n, 34962))
        ind = add(M.idx, 'I', 5125, 'SCALAR', len(M.idx), 34963)
        gmeshes.append(dict(name=name, primitives=[dict(attributes=attrs, indices=ind, mode=4)])); nodes.append(dict(name=name, mesh=len(gmeshes) - 1))
    while len(bins) % 4: bins.append(0)
    J = dict(asset=dict(version='2.0', generator='jax tools/fracture/houses.py'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=gmeshes,
             accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(bins))])
    js = json.dumps(J, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bins)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(bins), 0x004E4942)); f.write(bins)

if __name__ == '__main__':
    os.makedirs(WORK, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    want = [a for a in sys.argv[1:] if not a.startswith('-')]
    for Hf in (house_a, house_b, house_c, bld_shop, bld_tower, bld_bar, bld_spire, plat_float, carrier, house_mix):
        if want and Hf.__name__ not in want: continue
        H, intact, big, small, meta = build(Hf)
        write_glb(os.path.join(WORK, H.name + '.glb'), [('intact', intact), ('big', big), ('small', small)])
        with open(os.path.join(OUT, H.name + '.json'), 'w') as f: json.dump(meta, f, separators=(',', ':'))
        print(H.name, 'tris', meta['tris'], 'verts', meta['verts'])
