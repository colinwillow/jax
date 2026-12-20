# tools/kit/w1_voxnet.py [outdir] -- WORLD 1, SECTOR 01 as a VOXEL-BEAM NETWORK (Colin, Dec 20, his two Blender sketches cube_tube_shape_{joined,split}_colin.webp):
# "the same dimensional block, VOXEL ... create paths that are fun, then systematically REMOVE paths so there's platforming ... ALL of these boxes have their own gravity."
# DATA: one block size B; ARMS = chains of cells (i east, j up, k north) that wind in 3-D (up, down, across, over / under each other); NODES = the big pieces on
# the network (cell clusters); REMOVED = the cells taken out to make the gaps. Each straight RUN of cells is one BEAM with its own gravity (a rounded box: she
# runs along its top, sides and underside and round its edges). The CHECKER sizes every gap from the move table; the ROUTE says which face (= which gravity)
# she is on, step by step. SKETCHES: the full network, the network with the gaps removed, the route coloured by face. Sector frame: metres = cell * B.
import sys, os, json, math
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 else 'images/world1/voxnet'; os.makedirs(OUT, exist_ok=True)
B = 8   # metres a block: a 1-block gap = 8 m (a double jump, 10.0-10.6 m); her jump (2.2 m up) stays on her beam, a double (5.1 m) reaches the next arm 1 block over
AX = {'+i': (1, 0, 0), '-i': (-1, 0, 0), '+j': (0, 1, 0), '-j': (0, -1, 0), '+k': (0, 0, 1), '-k': (0, 0, -1)}
ARMS = [   # id, start cell, [(dir, n), ...], what it is
  ('a1', (0, 0, 0), [('+k', 10)], 'the START arm: the pad off its south end; a gap to double-jump; the hub on it'),
  ('a3', (0, 0, 11), [('+j', 4)], 'a column: she walks UP its south face (its gravity points into it)'),
  ('a4', (0, 4, 11), [('+i', 10)], 'the high crossbar, 40 m up'),
  ('a9', (1, 2, 11), [('+i', 7)], 'the lower bar one block under a4: the FACE-SWITCH (jump up off its top, land on a4\'s underside)'),
  ('a6', (11, 4, 11), [('-j', 4)], 'down a column (its north face)'),
  ('a7', (11, 0, 10), [('+i', 5)], 'the low east arm to the tower'),
  ('a5', (5, 1, 2), [('+k', 15)], 'the UNDERPASS: it crosses under a4 / a9 and on to the north'),
  ('a10', (5, 2, 17), [('+j', 3), ('-i', 7)], 'up and west to the exit'),
  ('a8', (19, 7, 13), [('+k', 6)], 'off the tower top, north: the cube / sphere launchers'),
]
NODES = {   # id: (cell min, cell max inclusive, what)
  'START': ((-1, 0, -3), (1, 0, -2), 'the start pad (piece 4) off a1\'s end'),
  'HUB':   ((-2, 0, 4), (2, 0, 7), 'fight1: a 5 x 4 block plaza on a1 (the spiders)'),
  'TOWER': ((16, 0, 8), (19, 7, 11), 'the PUZZLE CORE tower: a 4 x 8 x 4 block stack (32 x 64 x 32 m); the hive in its base, its top the launch deck'),
  'EXIT':  ((-4, 5, 16), (-2, 5, 18), 'the exit saucer (piece 4) on a10\'s end'),
}
FLOAT = {'CUBE': ((6, 10, 4), 'the gravity cube (48 m) floats here, above the network'), 'SPHERE': ((14, 14, 18), 'the gravity sphere (r 40) floats here')}
REMOVED = [(0, 0, 3), (3, 4, 11), (4, 4, 11), (6, 4, 11), (5, 1, 7), (13, 0, 10), (5, 3, 17), (19, 7, 16), (2, 5, 17)]
cells = {}
for aid, c, path, _ in ARMS:
    p = list(c); cells[tuple(p)] = aid
    for d, n in path:
        for _ in range(n): p = [p[q] + AX[d][q] for q in range(3)]; cells[tuple(p)] = aid
for nid, (a, b, _) in NODES.items():
    for i in range(a[0], b[0] + 1):
        for j in range(a[1], b[1] + 1):
            for k in range(a[2], b[2] + 1): cells[(i, j, k)] = nid
full = dict(cells); live = {c: v for c, v in cells.items() if c not in REMOVED}
# ---- the BEAMS: maximal straight runs of live cells inside one arm (each = one gravity body: a rounded box)
beams = []
for aid, c, path, _ in ARMS:
    p = list(c); run = [tuple(p)] if tuple(p) in live else []
    for d, n in path:
        if run and len(run) > 1 and (run[-1][0] - run[-2][0], run[-1][1] - run[-2][1], run[-1][2] - run[-2][2]) != AX[d]: beams.append((aid, run)); run = [run[-1]]
        for _ in range(n):
            p = [p[q] + AX[d][q] for q in range(3)]; t = tuple(p)
            if t in live: run.append(t)
            else:
                if run: beams.append((aid, run)); run = []
    if run: beams.append((aid, run))
# ---- the GAPS: along each arm, a removed stretch between live cells -> the move it needs (gap = n blocks)
def need(gm, vertical):
    if vertical: return 'along the face (a run across the gap on the column\'s face, then the other piece captures her)' if gm <= 8 else 'launcher'
    return 'double jump' if gm <= 9.6 else 'jetpack' if gm <= 45 else 'launcher'
gaps = []
for aid, c, path, _ in ARMS:
    seq = [tuple(c)]; p = list(c)
    for d, n in path:
        for _ in range(n): p = [p[q] + AX[d][q] for q in range(3)]; seq.append((tuple(p), d))
    seq = [(seq[0], None)] + seq[1:]; cur = []; prev_live = None
    for item in seq:
        cell, d = item if isinstance(item[0], tuple) else (item, None)
        if cell in live:
            if cur and prev_live is not None: gaps.append((aid, len(cur), len(cur) * B, d in ('+j', '-j'), need(len(cur) * B, d in ('+j', '-j'))))
            cur = []; prev_live = cell
        else: cur.append(cell)
# the FACE-SWITCH check: a9 runs exactly one block under a4 (8 m clear between a9's top and a4's underside)
fs = [(c, (c[0], c[1] + 2, c[2])) for c in live if live[c] == 'a9' and (c[0], c[1] + 2, c[2]) in live and (c[0], c[1] + 1, c[2]) not in live]
# ---- the ROUTE: (cell, face, how) -- face = which side is her floor (= the gravity she is in): top / side / under
ROUTE = [((0, 0, -2), 'top', 'the start pad'), ((0, 0, 2), 'top', 'run north'), ((0, 0, 4), 'top', 'DOUBLE JUMP the 8 m gap'), ((0, 0, 6), 'top', 'the HUB: fight1'),
  ((0, 0, 10), 'top', 'to a1\'s north end'), ((0, 1, 11), 'side', 'round the edge onto a3\'s south face: gravity turns 90 deg'), ((0, 4, 11), 'side', 'walk UP the column'),
  ((1, 4, 11), 'top', 'over its top onto a4'), ((2, 4, 11), 'top', 'a4 runs east ... the gap ahead (2 blocks)'), ((2, 4, 11), 'side', 'round a4\'s edge onto its south side'),
  ((2, 4, 11), 'under', 'and onto its underside: hanging upside down, a9 is 8 m "above"'), ((2, 2, 11), 'top', 'drop onto a9\'s top: FACE SWITCH (a9 captures her)'),
  ((5, 2, 11), 'top', 'run east on a9'), ((5, 2, 11), 'top', 'DOUBLE JUMP straight up: a4\'s underside captures her (FACE SWITCH back)'), ((5, 4, 11), 'under', 'under a4, past its 2nd gap'),
  ((7, 4, 11), 'under', 'round a4\'s end ...'), ((10, 4, 11), 'top', '... back on top; to the column a6'), ((11, 2, 11), 'side', 'down a6\'s north face'),
  ((11, 0, 10), 'top', 'onto a7'), ((12, 0, 10), 'top', 'DOUBLE JUMP the 8 m gap'), ((16, 0, 10), 'top', 'the TOWER base: the hive'),
  ((17, 4, 8), 'side', 'up the tower\'s south face (its own gravity)'), ((18, 8, 9), 'top', 'the tower top: launchers to the CUBE and the SPHERE'),
  ((19, 7, 14), 'top', 'a8 north'), ((19, 7, 17), 'top', 'DOUBLE JUMP the gap'), ((19, 7, 18), 'top', 'a8\'s end: a launcher west to a10'),
  ((5, 4, 17), 'side', 'land on a10\'s column: up its face (the gap in it: a run across the face)'), ((2, 5, 17), 'top', 'a10 west, a 1-block gap: double'),
  ((-3, 5, 17), 'top', 'the EXIT saucer')]
# ---- ISOMETRIC sketches
VIEW = [1.0, 0.0, 0.0]
def iso(x, y, z):
    s, ox, oy = VIEW; return (ox + (x - z) * s * .866, oy + (x + z) * s * .5 - y * s)
def fit(cells, top=90, bot=200):
    VIEW[:] = [1.0, 0.0, 0.0]; pts = [iso((c[0] + a) * B, (c[1] + b) * B, (c[2] + e) * B) for c in cells for a in (0, 1) for b in (0, 1) for e in (0, 1)]
    pts += [iso(c[0] * B, c[1] * B, c[2] * B) for c, _ in FLOAT.values()]
    x0 = min(p[0] for p in pts); x1 = max(p[0] for p in pts); y0 = min(p[1] for p in pts); y1 = max(p[1] for p in pts)
    k = min((1300 - 80) / (x1 - x0), (1000 - top - bot) / (y1 - y0)); VIEW[:] = [k, 40 - x0 * k + (1220 - (x1 - x0) * k) / 2, top - y0 * k]
FC = {'top': (215, 205, 235), 'left': (120, 110, 150), 'right': (160, 150, 190)}
TAG = {'START': (255, 110, 210), 'HUB': (255, 170, 90), 'TOWER': (90, 230, 255), 'EXIT': (255, 110, 210)}
def draw(cs, name, route=False, removed=None):
    im = Image.new('RGB', (1300, 1000), (12, 10, 22)); d = ImageDraw.Draw(im); fit(full)
    for x in range(-6, 24, 2):
        d.line([iso(x * B, 0, -6 * B), iso(x * B, 0, 24 * B)], fill=(26, 24, 40))
    for z in range(-6, 24, 2): d.line([iso(-6 * B, 0, z * B), iso(24 * B, 0, z * B)], fill=(26, 24, 40))
    order = sorted(cs.keys(), key=lambda c: (c[0] + c[2], c[1]))
    for c in order:
        x, y, z = c[0] * B, c[1] * B, c[2] * B; tag = cs[c]; tint = TAG.get(tag)
        def P(dx, dy, dz): return iso(x + dx * B, y + dy * B, z + dz * B)
        top = [P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)]; lf = [P(0, 0, 1), P(0, 1, 1), P(1, 1, 1), P(1, 0, 1)]; rt = [P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)]
        mix = lambda a: tuple(int(a[q] * .55 + tint[q] * .45) for q in range(3)) if tint else a
        for poly, k in [(lf, 'left'), (rt, 'right'), (top, 'top')]: d.polygon(poly, fill=mix(FC[k]), outline=(40, 34, 60))
    if removed:
        for c in removed:
            x, y, z = c[0] * B, c[1] * B, c[2] * B; pts = [iso(x + a * B, y + b * B, z + e * B) for a, b, e in [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)]]; d.polygon(pts, outline=(255, 90, 90))
    for nm, (c, txt) in FLOAT.items():
        cx, cy = iso(c[0] * B, c[1] * B, c[2] * B); r = 24 if nm == 'CUBE' else 34; d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 120, 230), width=2); d.text((cx + r + 4, cy - 6), nm, fill=(255, 160, 230))
    for nid, (a, b, txt) in NODES.items():
        cx, cy = iso((a[0] + b[0] + 1) / 2 * B, (b[1] + 1) * B + 4, (a[2] + b[2] + 1) / 2 * B); d.text((cx - 18, cy - 14), nid, fill=(255, 255, 255))
    if route:
        FCOL = {'top': (255, 90, 200), 'side': (60, 230, 255), 'under': (255, 220, 60)}
        pts = [(iso(c[0] * B + B / 2, c[1] * B + (B if f == 'top' else B / 2 if f == 'side' else 0), c[2] * B + B / 2), f) for c, f, _ in ROUTE]
        for (a, fa), (b, fb) in zip(pts, pts[1:]): d.line([a, b], fill=FCOL[fb], width=4)
        for i, ((p, f), (c, ff, why)) in enumerate(zip(pts, ROUTE)): d.ellipse([p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4], fill=FCOL[f]); d.text((p[0] + 6, p[1] - 4), str(i + 1), fill=FCOL[f])
        y = 830
        for i, (c, f, why) in enumerate(ROUTE):
            col = i // 10; row = i % 10; d.text((10 + col * 430, y + row * 16), '%d %-5s %s' % (i + 1, f, why[:62]), fill=FCOL[f])
        d.text((10, 60), 'ROUTE: pink = on a TOP face, cyan = on a SIDE face (gravity sideways), yellow = on an UNDERSIDE (upside down)', fill=(230, 220, 255))
    d.text((10, 10), name, fill=(230, 220, 255)); d.text((10, 28), 'blocks %d m. %d live cells, %d removed, %d beams (each its own gravity); nodes: START, HUB (fight1), TOWER, EXIT; the CUBE + SPHERE float above' % (B, len(live), len(REMOVED), len(beams)), fill=(170, 160, 210))
    return im
draw(full, 'WORLD 1 SECTOR 01 -- the FULL voxel-beam network (before the gaps)').save(os.path.join(OUT, 'voxnet_full.png'))
draw(live, 'WORLD 1 SECTOR 01 -- the network with the GAPS removed (red outlines = removed blocks)', removed=REMOVED).save(os.path.join(OUT, 'voxnet_gaps.png'))
draw(live, 'WORLD 1 SECTOR 01 -- HER ROUTE through it, coloured by which face (gravity) she is on', route=True).save(os.path.join(OUT, 'voxnet_route.png'))
json.dump({'B': B, 'arms': ARMS, 'nodes': NODES, 'removed': REMOVED, 'beams': [(a, r[0], r[-1], len(r)) for a, r in beams], 'gaps': gaps, 'faceSwitch': len(fs), 'route': ROUTE}, open(os.path.join(OUT, 'voxnet.json'), 'w'), indent=1, default=list)
print('live', len(live), 'removed', len(REMOVED), 'beams', len(beams), 'face-switch spots', len(fs))
for g in gaps: print('  gap on %-4s %d block(s) = %2d m %-9s -> %s' % (g[0], g[1], g[2], 'vertical' if g[3] else '', g[4]))
