# tools/kit/w1_voxnet.py [outdir] -- WORLD 1, SECTOR 01 as a VOXEL-BEAM NETWORK. The ONE source of the layout: it writes the 3 sketches + voxnet.json AND the
# game's data part src/12s_w1voxdata.js (W1VOX), so the sketches, the gap checker and the game never disagree.
# Colin, Dec 20: his Blender sketches cube_tube_shape_{joined,split}_colin.webp ("the same dimensional block ... create paths that are fun, then
# systematically REMOVE paths so there's platforming ... ALL of these boxes have their own gravity") + voxnet_composition_colin.png ("more complexity"):
# MIXED SCALES (8 m structural beams; 4 m clusters that branch, stack, step, bunch; 2 m satellites floating loose), CLUSTERS that twist in 3-D, the VOXEL
# SPHERE in the middle as the hub (beams plug into it, a column drops below it), the big gravity CUBE with blocks stuck to its faces, a voxel DISC ring.
# DATA (sector frame, metres; y up from the sector's origin; +z north, +x east):
#   ARMS  = chains of 8 m cells (i, j, k) -> x = i * 8 ... that wind up / down / across. Each straight RUN of live cells is one BEAM = one gravity body.
#   REMOVED = the 8 m cells taken out to make the gaps (sized from docs/MOVE_TABLE.md by the checker).
#   PLAZAS = flat 8 m-cell decks (fight1's hub, the tower's plaza): solid, the flat world's gravity. DISC = the voxel ring (its deck is a body).
#   CLUSTERS = 4 m blocks (paths of 4 m cells); SATS = 2 m blocks. Solid, no gravity of their own (they take the gravity of whatever owns her).
#   PIECES = the four piece workers' builders, placed: start pad, sphere, cube (+ nubs), core tower, exit pad.
import sys, os, json, math
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 else 'images/world1/voxnet'; os.makedirs(OUT, exist_ok=True)
JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', '12s_w1voxdata.js')
B = 8      # the structural block: a 1-block gap = 8 m (a double jump, 10.0-10.6 m)
AX = {'+i': (1, 0, 0), '-i': (-1, 0, 0), '+j': (0, 1, 0), '-j': (0, -1, 0), '+k': (0, 0, 1), '-k': (0, 0, -1)}
ARMS = [   # id, start cell, [(dir, n)], what
  ('a1', (-1, -1, -23), [('+k', 11)], 'the START arm: off the start pad north to fight1\'s hub (a gap to double-jump)'),
  ('a2', (3, -1, -9), [('+i', 6), ('+j', 6), ('+i', 4)], 'the hub east, a COLUMN up (she walks up its west face), the high bar east to the tower'),
  ('a4', (10, 3, -9), [('+i', 3)], 'the under-bar one block below the high bar: the FACE SWITCH (the bar\'s underside <-> a4\'s top)'),
  ('a7', (-1, -1, -6), [('+k', 4)], 'the hub north into the sphere\'s column (a T into its side)'),
  ('a8', (9, 5, -8), [('+k', 4), ('-i', 6)], 'off the column top north, then west INTO the sphere: its end corner 1.9 m off the skin (the ball\'s pull takes her)'),
  ('col', (-1, -6, -1), [('+j', 8)], 'the column under the sphere: the disc ring at its foot, the sphere\'s pull at its top'),
  ('a5', (10, -1, -12), [('-i', 2), ('-j', 2), ('-i', 20), ('+k', 14), ('+j', 3), ('-i', 4)], 'the RETURN: the tower plaza west, down, UNDER a1, north, up, to the exit'),
]
REMOVED = [(-1, -1, -19), (6, -1, -9), (11, 5, -9), (5, -3, -12), (-7, -3, -12), (-12, -3, -4), (-12, -1, 2), (-14, 0, 2), (5, 5, -4)]
PLAZAS = {   # id: (cell min, cell max inclusive, mat, what)
  'HUB': ((-3, -1, -11), (2, -1, -7), 'plaza', 'fight1: a 48 x 40 m deck (the spiders, the drain)'),
  'TPLAZA': ((11, -1, -14), (19, -1, -5), 'plaza', 'the core tower\'s plaza (72 x 80 m); the hive in the tower\'s base'),
}
# the voxel DISC (Colin's bottom ring): a 48 m deck (one body) + a ring of 4 m blocks round it, at the column's foot
DISC = {'c': (-4, -48, -4), 'half': 24, 'ringR': 28, 'ringN': 20}
PIECES = {'start': {'at': (-4, 0, -200), 'bridge': (-186, -183)}, 'sphere': {'c': (-4, 72, -4), 'R': 40}, 'cube': {'c': (96, 104, 56), 'h': 24},
          'core': {'at': (124, 0, -72)}, 'exit': {'at': (-142, 8, 20)}}
NUBS = [(96, 104, 56 + 24 + 2, 4), (96 + 24 + 2, 96, 40, 4), (84, 104 - 24 - 2, 66, 4), (108, 116, 56 - 24 - 2, 4)]   # (centre, size): blocks stuck to the cube's faces
def path4(start, steps):
    p = list(start); out = [tuple(p)]
    for d, n in steps:
        for _ in range(n): p = [p[q] + AX[d][q] for q in range(3)]; out.append(tuple(p))
    return out
CLUSTERS = {   # id: 4 m cells (metres = q * 4) -- knots that twist in 3-D, bunches stepping off the beams
  'K1': path4((-7, -1, -19), [('-i', 3), ('+j', 1), ('-i', 1), ('+k', 3), ('+j', 1), ('+i', 2), ('+j', 1), ('+k', 2), ('-i', 4), ('+j', 1), ('-k', 3), ('-j', 1), ('-i', 2)]),
  'K2': path4((-38, 26, 30), [('+i', 4), ('+j', 2), ('+k', 3), ('-i', 2), ('+j', 1), ('+i', 5), ('-k', 2), ('-j', 3), ('+k', 4)]),   # the far knot (top-left): a far layer
  'K3': [(16, 2, -18), (16, 3, -18), (17, 2, -18), (19, 12, -18), (20, 12, -18), (20, 13, -18), (23, 12, -17)],   # bunches: on the column's foot, on the high bar
  'K4': path4((-30, -1, -2), [('+k', 3), ('+j', 1), ('+k', 2), ('-i', 2)]),   # steps off a5's north run
}
SATS = [(-50, 60, 20), (40, 96, -30), (30, 40, 30), (-46, 90, -40), (70, 120, 30), (124, 132, 70), (60, 80, 96), (-60, 30, -60)]   # 2 m blocks floating loose
CKPT = [('START', -4, 0, -200, 14), ('HUB', 0, 0, -68, 22), ('TPLAZA', 124, 0, -72, 38), ('DISC', -4, -48, -4, 20), ('EXIT', -142, 8, 20, 14)]
# ---- the cells
cells = {}
for aid, c, path, _ in ARMS:
    p = list(c); cells.setdefault(tuple(p), aid)
    for d, n in path:
        for _ in range(n): p = [p[q] + AX[d][q] for q in range(3)]; cells.setdefault(tuple(p), aid)
full = dict(cells); live = {c: v for c, v in cells.items() if c not in REMOVED}
# ---- the BEAMS: maximal straight runs of live cells inside one arm (a corner cell belongs to both runs)
beams = []
for aid, c, path, _ in ARMS:
    p = list(c); run = [tuple(p)] if tuple(p) in live else []
    for d, n in path:
        if len(run) > 1 and tuple(run[-1][q] - run[-2][q] for q in range(3)) != AX[d]: beams.append((aid, run)); run = [run[-1]]
        for _ in range(n):
            p = [p[q] + AX[d][q] for q in range(3)]; t = tuple(p)
            if t in live: run.append(t)
            elif run: beams.append((aid, run)); run = []
    if run: beams.append((aid, run))
def runBox(run):
    a = [min(c[q] for c in run) * B for q in range(3)]; b = [(max(c[q] for c in run) + 1) * B for q in range(3)]; return a, b
# ---- the GAPS: a removed stretch between live cells along an arm -> the move it needs
def need(gm, vertical):
    if vertical: return 'up the face: off the lower piece\'s end, a double jump captured by the upper one' if gm <= 8 else 'launcher'
    return 'double jump' if gm <= 9.6 else 'jetpack' if gm <= 45 else 'launcher'
gaps = []
for aid, c, path, _ in ARMS:
    seq = [(tuple(c), None)]; p = list(c)
    for d, n in path:
        for _ in range(n): p = [p[q] + AX[d][q] for q in range(3)]; seq.append((tuple(p), d))
    cur = []; seen = False
    for cell, d in seq:
        if cell in live:
            if cur and seen: gaps.append((aid, len(cur), len(cur) * B, d in ('+j', '-j'), need(len(cur) * B, d in ('+j', '-j')), cur[0]))
            cur = []; seen = True
        elif seen: cur.append(cell)
# the FACE SWITCH: a4 runs exactly one block under a2's high bar (8 m clear between a4's top and the bar's underside)
fs = [c for c in live if live[c] == 'a4' and (c[0], c[1] + 2, c[2]) in live and (c[0], c[1] + 1, c[2]) not in live]
# ---- the ROUTE (sector-frame points, metres) + the face she is on (her gravity): top / side / under
ROUTE = [((-4, 0, -200), 'top', 'the START pad'), ((-4, 0, -160), 'top', 'a1 north'), ((-4, 0, -144), 'top', 'DOUBLE JUMP the 8 m gap'),
  ((0, 0, -68), 'top', 'the HUB: fight1'), ((36, 0, -68), 'top', 'a2 east'), ((52, 0, -68), 'top', 'DOUBLE JUMP the 8 m gap'),
  ((71, 10, -68), 'side', 'into the column\'s west face: gravity turns 90 deg, she walks UP'), ((71, 44, -68), 'side', 'up the column'),
  ((76, 48, -68), 'top', 'over its top onto the high bar'), ((84, 48, -68), 'top', 'the bar east ... its gap (1 block)'), ((86, 40, -68), 'under', 'round its edge onto its UNDERSIDE'),
  ((86, 32, -68), 'top', 'drop onto a4\'s top: FACE SWITCH (a4 takes her)'), ((100, 32, -68), 'top', 'a4 east, under the bar\'s gap'),
  ((100, 40, -68), 'under', 'DOUBLE JUMP up: the bar\'s underside takes her'), ((108, 40, -68), 'under', 'round the bar\'s end ...'), ((110, 48, -68), 'top', '... on top, at the tower'),
  ((116, 50, -68), 'top', 'onto the tower\'s ledges: the climb (beat 3)'), ((124, 60, -72), 'top', 'the tower top: the launcher to the CUBE'),
  ((96, 130, 56), 'top', 'the CUBE (its own gravity; nubs to land on)'), ((-4, 112, -4), 'top', 'the cube\'s launcher INTO the SPHERE'),
  ((124, 60, -72), 'top', 'the sphere\'s launcher back to the tower roof'), ((124, 0, -72), 'top', 'down to the plaza: the HIVE in the tower base'),
  ((84, 0, -92), 'top', 'a5 west off the plaza'), ((66, -8, -92), 'side', 'down its step (a face)'), ((44, -16, -92), 'top', 'a5 west ... DOUBLE JUMP'),
  ((-4, -16, -92), 'top', 'UNDER a1 (the underpass)'), ((-52, -16, -92), 'top', 'DOUBLE JUMP'), ((-92, -16, -60), 'top', 'a5 north ... DOUBLE JUMP'),
  ((-92, -8, 20), 'side', 'up its column face; its gap: a double jump up'), ((-108, 8, 20), 'top', 'west: DOUBLE JUMP'), ((-142, 8, 20), 'top', 'the EXIT pad')]
# ---- every solid box (sector frame, metres): [x0, y0, z0, x1, y1, z1, mat, body index or -1]; the bodies first
boxes = []; bodies = []
for aid, run in beams:
    a, b = runBox(run); bodies.append({'arm': aid, 'min': a, 'max': b}); boxes.append(a + b + ['beam', len(bodies) - 1])
dc, dh = DISC['c'], DISC['half']; a = [dc[0] - dh, dc[1] - 4, dc[2] - dh]; b = [dc[0] + dh, dc[1], dc[2] + dh]
bodies.append({'arm': 'disc', 'min': a, 'max': b}); boxes.append(a + b + ['disc', len(bodies) - 1])
for nid, (lo, hi, mat, _) in PLAZAS.items(): boxes.append([lo[0] * B, lo[1] * B, lo[2] * B, (hi[0] + 1) * B, (hi[1] + 1) * B, (hi[2] + 1) * B, mat, -1])
for n in range(DISC['ringN']):
    t = n / DISC['ringN'] * math.tau; x = dc[0] + math.cos(t) * DISC['ringR']; z = dc[2] + math.sin(t) * DISC['ringR']; y = dc[1]; h = 2 if n % 2 else 4
    boxes.append([round(x - 2, 2), y - 4, round(z - 2, 2), round(x + 2, 2), y + h, round(z + 2, 2), 'blk4', -1])
for k, L in CLUSTERS.items():
    for q in L: boxes.append([q[0] * 4, q[1] * 4, q[2] * 4, q[0] * 4 + 4, q[1] * 4 + 4, q[2] * 4 + 4, 'farblk' if k == 'K2' else 'blk4', -1])
for s in SATS: boxes.append([s[0] - 1, s[1] - 1, s[2] - 1, s[0] + 1, s[1] + 1, s[2] + 1, 'blk2', -1])
for (x, y, z, s) in NUBS: boxes.append([x - s / 2, y - s / 2, z - s / 2, x + s / 2, y + s / 2, z + s / 2, 'nub', -1])
# ---- the GAME's data part
W1VOX = {'B': B, 'boxes': boxes, 'bodies': bodies, 'r': 1.5, 'R': 6, 'Bl': 3, 'pieces': PIECES, 'ckpt': CKPT, 'removed': REMOVED,
         'gaps': [[g[0], g[2], g[4]] for g in gaps], 'dieY': -120, 'fight1': [0, -68]}
with open(JS, 'w') as f:
    f.write('// GENERATED by tools/kit/w1_voxnet.py -- do not edit by hand (edit the python and re-run it). WORLD 1 SECTOR 01, the VOXEL-BEAM NETWORK\n')
    f.write('// (docs/WORLD1_VOXNET.md): every solid box [x0, y0, z0, x1, y1, z1, mat, body index or -1] in the sector frame (metres), the beam / disc gravity\n')
    f.write('// bodies (a rounded box each: r, its reach R / blend Bl), the pieces\' placements, the checkpoints. Read by 12s_world1 (W1.layout VOXNET).\n')
    f.write('const W1VOX = ' + json.dumps(W1VOX, separators=(',', ':')) + ';\n')
# ---- ISOMETRIC sketches (painter's order; mixed sizes)
VIEW = [1.0, 0.0, 0.0]
def iso(x, y, z):
    s, ox, oy = VIEW; return (ox + (x - z) * s * .866, oy - (x + z) * s * .5 - y * s)   # seen from the south-west (her start side), like his sketch
COL = {'beam': (196, 190, 222), 'disc': (150, 140, 190), 'plaza': (120, 114, 150), 'blk4': (225, 220, 240), 'blk2': (240, 238, 250), 'farblk': (90, 86, 120), 'nub': (255, 150, 220),
       'cube': (150, 150, 165), 'tower': (90, 210, 240), 'pad': (255, 110, 210)}
def shade(c, k): return tuple(min(255, int(v * k)) for v in c)
def solids(removed_on):
    L = []
    if removed_on:
        for bx in boxes: L.append((bx[:6], bx[6]))
    else:   # the FULL network: every arm cell as its own 8 m block (no removals)
        for c in full: L.append(([c[0] * B, c[1] * B, c[2] * B, c[0] * B + B, c[1] * B + B, c[2] * B + B], 'beam'))
        for bx in boxes:
            if bx[6] != 'beam': L.append((bx[:6], bx[6]))
    cc, h = PIECES['cube']['c'], PIECES['cube']['h']; L.append(([cc[0] - h, cc[1] - h, cc[2] - h, cc[0] + h, cc[1] + h, cc[2] + h], 'cube'))
    tx, _, tz = PIECES['core']['at']
    for n, hw in enumerate([15, 13.4, 11.8, 10.2, 8.6, 7.0]): L.append(([tx - hw, n * 10, tz - hw, tx + hw, n * 10 + 10, tz + hw], 'tower'))
    for k in ('start', 'exit'):
        x, y, z = PIECES[k]['at']; L.append(([x - 13, y - 2, z - 13, x + 13, y, z + 13], 'pad'))
    return L
def fit(L, top=90, bot=190):
    VIEW[:] = [1.0, 0.0, 0.0]; pts = []
    for bx, _ in L:
        for a in (0, 3):
            for b in (1, 4):
                for e in (2, 5): pts.append(iso(bx[a], bx[b], bx[e]))
    sc = PIECES['sphere']; pts += [iso(sc['c'][0], sc['c'][1] + sc['R'], sc['c'][2])]
    x0 = min(p[0] for p in pts); x1 = max(p[0] for p in pts); y0 = min(p[1] for p in pts); y1 = max(p[1] for p in pts)
    k = min((1300 - 80) / (x1 - x0), (1000 - top - bot) / (y1 - y0)); VIEW[:] = [k, 40 - x0 * k + (1220 - (x1 - x0) * k) / 2, top - y0 * k]
def box(d, bx, col):
    x0, y0, z0, x1, y1, z1 = bx; P = iso
    top = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)]; lf = [P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)]; rt = [P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0)]
    for poly, k in [(lf, .55), (rt, .75), (top, 1)]: d.polygon(poly, fill=shade(col, k), outline=(36, 30, 54))
def sphere(d):
    sc = PIECES['sphere']; cx, cy = iso(*sc['c']); r = sc['R'] * VIEW[0]
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(205, 200, 225), outline=(60, 50, 80), width=2)
    for f in (.75, .5, .25): d.ellipse([cx - r * f, cy - r * f, cx + r * f, cy + r * f], outline=(170, 165, 195))
def draw(name, removed_on=True, route=False):
    im = Image.new('RGB', (1300, 1000), (12, 10, 22)); d = ImageDraw.Draw(im); L = solids(removed_on); fit(L)
    for x in range(-200, 201, 40): d.line([iso(x, -60, -220), iso(x, -60, 140)], fill=(26, 24, 40))
    for z in range(-220, 141, 40): d.line([iso(-200, -60, z), iso(200, -60, z)], fill=(26, 24, 40))
    sc = PIECES['sphere']; sd = sc['c'][0] + sc['c'][2]
    L.sort(key=lambda t: (-((t[0][0] + t[0][3]) / 2 + (t[0][2] + t[0][5]) / 2), t[0][1]))
    drawn = False
    for bx, m in L:
        if not drawn and (bx[0] + bx[3]) / 2 + (bx[2] + bx[5]) / 2 < sd: sphere(d); drawn = True
        box(d, bx, COL[m])
    if not drawn: sphere(d)
    if removed_on and not route:
        for c in REMOVED:
            x, y, z = c[0] * B, c[1] * B, c[2] * B; d.polygon([iso(x, y + B, z), iso(x + B, y + B, z), iso(x + B, y + B, z + B), iso(x, y + B, z + B)], outline=(255, 80, 80))
            d.polygon([iso(x, y, z), iso(x, y + B, z), iso(x + B, y + B, z), iso(x + B, y, z)], outline=(255, 80, 80)); d.polygon([iso(x, y, z), iso(x, y + B, z), iso(x, y + B, z + B), iso(x, y, z + B)], outline=(255, 80, 80))
    lab = [('START', PIECES['start']['at']), ('EXIT', PIECES['exit']['at']), ('TOWER (core, hive)', (124, 64, -72)), ('CUBE', (96, 132, 56)), ('SPHERE (hub)', (-4, 116, -4)),
           ('HUB fight1', (0, 2, -68)), ('DISC ring', (-4, -44, -4)), ('far knot', (-136, 140, 130))]
    for t, p in lab: x, y = iso(*p); d.text((x - 20, y - 14), t, fill=(255, 255, 255))
    if route:
        FC = {'top': (255, 90, 200), 'side': (60, 230, 255), 'under': (255, 220, 60)}
        pts = [(iso(*p), f) for p, f, _ in ROUTE]
        for (a, _), (b, fb) in zip(pts, pts[1:]): d.line([a, b], fill=FC[fb], width=4)
        for i, (p, f) in enumerate(pts): d.ellipse([p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4], fill=FC[f]); d.text((p[0] + 6, p[1] - 4), str(i + 1), fill=FC[f])
        for i, (_, f, why) in enumerate(ROUTE): col = i // 11; row = i % 11; d.text((10 + col * 430, 816 + row * 16), '%d %-5s %s' % (i + 1, f, why[:60]), fill=FC[f])
        d.text((10, 60), 'ROUTE: pink = on a TOP face, cyan = on a SIDE face (gravity sideways), yellow = on an UNDERSIDE (upside down)', fill=(230, 220, 255))
    d.text((10, 10), name, fill=(230, 220, 255))
    d.text((10, 28), '8 m beams (%d, each its own gravity) + 4 m clusters + 2 m satellites; %d removed cells -> %d gaps; the SPHERE hub, the CUBE + nubs, the DISC ring, the TOWER, START / EXIT pads' % (len(beams), len(REMOVED), len(gaps)), fill=(170, 160, 210))
    return im
draw('WORLD 1 SECTOR 01 -- the FULL voxel-beam network (before the gaps)', removed_on=False).save(os.path.join(OUT, 'voxnet_full.png'))
draw('WORLD 1 SECTOR 01 -- the network with the GAPS removed (red outlines = removed 8 m cells)').save(os.path.join(OUT, 'voxnet_gaps.png'))
draw('WORLD 1 SECTOR 01 -- HER ROUTE through it, coloured by which face (gravity) she is on', route=True).save(os.path.join(OUT, 'voxnet_route.png'))
json.dump({'B': B, 'arms': ARMS, 'removed': REMOVED, 'beams': [(a, r[0], r[-1], len(r)) for a, r in beams], 'gaps': gaps, 'faceSwitch': len(fs), 'route': ROUTE, 'pieces': PIECES},
          open(os.path.join(OUT, 'voxnet.json'), 'w'), indent=1, default=list)
print('live', len(live), 'removed', len(REMOVED), 'beams', len(beams), 'bodies', len(bodies), 'boxes', len(boxes), 'face-switch spots', len(fs))
for g in gaps: print('  gap on %-4s %d block(s) = %2d m %-9s -> %s   at %s' % (g[0], g[1], g[2], 'vertical' if g[3] else '', g[4], g[5]))
