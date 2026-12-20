# tools/kit/w1_archi.py [outdir] -- WORLD 1, SECTOR 01 re-laid as an ARCHIPELAGO of floating platforms (Colin, b2327: "it's all platforms ... a 100-mile drop
# below you"). The PLAN as data: the platform table + the route links, a CHECKER that classifies every link against the measured moves (docs/MOVE_TABLE.md:
# run jump 5.7 m / 2.2 m up, double jump 10.0-10.6 m / 5.1 m up, wall run 9.6 m from a run, jetpack 59 m across / 46 m up), and the SKETCHES: a top-down
# plan + a side elevation along the route. Sector frame: x east, z north, y up (the start pad's top = 0).
import sys, os, math, json
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 else 'images/world1/archi'; os.makedirs(OUT, exist_ok=True)
# id, kind, centre x, z, width (x), depth (z), top y, note.  kinds: anchor (a piece / a beat), hub (big: a street block on top), island (medium), step (small),
# mover (slider / lift / rotator: 'move' = how), secret (below the route: a fall can land here), far (the composed far layers: not walkable)
P = [
  ('START', 'anchor', -114, -275, 30, 30, 0, 'start pad (piece 4) + its bridge with the 5 m gap: the drop-in lands here'),
  ('B1', 'step', -114, -256.25, 8, 7.5, 0, 'bridge span 1 (piece 4)'), ('B2', 'step', -114, -243.75, 8, 7.5, 0, 'bridge span 2 (piece 4): the 5 m gap between B1 and B2'),
  ('P1', 'hub', -114, -210, 36, 60, 0, 'the landing street: a floating street block (calm beat 1)'),
  ('S1', 'step', -114, -171.5, 8, 8, 0, 'stepping stone'),
  ('S2', 'step', -114, -159, 8, 8, 1.5, 'stepping stone, a step up'),
  ('S3', 'step', -114, -141, 10, 10, 1.5, 'the ledge under the hub\'s 9 m face'),
  ('P2', 'hub', -114, -101, 70, 70, 9, 'the CROSSROADS hub: fight1 (ENC), a street block + buildings on its rim'),
  ('M1', 'mover', -62.5, -101, 10, 10, 9, 'SIDE SLIDER: x -73 .. -52 every 7 s', ),
  ('I1', 'island', -30, -101, 24, 24, 3, 'island'),
  ('R1', 'mover', -30, -77, 4, 24, 3, 'ROTATOR: a 24 m bar turning about its centre (12 s a turn): it bridges when it lines up'),
  ('S4', 'step', -30, -55, 10, 10, 3, 'stepping stone'),
  ('P3', 'anchor', 0, 0, 80, 80, 0, 'the TOWER PLAZA: the core tower (60 m) + the hive in its base; launchers to the cube / sphere'),
  ('P4', 'island', 95, 0, 50, 50, 6, 'the east block (a jetpack pickup on P3 gets her here)'),
  ('L2', 'mover', 95, 30, 10, 10, 6, 'LIFT: y 6 .. 26 every 9 s'),
  ('P5', 'island', 95, 58, 30, 30, 26, 'high island: a view back over the sector; its LAUNCHER throws her to P6'),
  ('P6', 'hub', 95, 150, 60, 80, 20, 'a floating street block (buildings, props, a calm beat)'),
  ('M3', 'mover', 160, 200, 10, 10, 15, 'SIDE SLIDER: x 130 .. 190 every 12 s'),
  ('P7', 'island', 215, 225, 40, 30, 0, 'the approach: piece 4\'s floating steps (9 m apart) to the exit'),
  ('T1', 'step', 215, 247, 4, 2, 0, 'floating step (piece 4)'), ('T2', 'step', 215, 255, 4, 2, 0, 'floating step'), ('T3', 'step', 215, 263, 4, 2, 0, 'floating step'),
  ('EXIT', 'anchor', 215, 285, 30, 30, 0, 'exit saucer (piece 4): 5 power segments, the lift to Sector 02'),
  ('SEC1', 'secret', -66, -140, 16, 16, -30, 'SECRET under the hub\'s SE corner: a fall off P2 lands here (a crate); a lift back up to P2'),
  ('SEC2', 'secret', 60, 60, 14, 14, -45, 'SECRET under P3 / P4: a fall between them lands here; a launcher back up to P3'),
]
# the route: (from, to, intended move, the mover's pose used for the gap (its x / z / y at that end), why)
L = [
  ('START', 'B1', 'walk', None, ''), ('B1', 'B2', 'jump', None, 'the bridge\'s 5 m gap: a running jump 5.7 m (a standing one, 4.1 m, fails: it teaches run-at-it)'), ('B2', 'P1', 'walk', None, ''),
  ('P1', 'S1', 'jump', None, ''), ('S1', 'S2', 'jump', None, 'a 1.5 m step up'), ('S2', 'S3', 'double', None, ''),
  ('S3', 'P2', 'wallrun', None, 'the 9 m teaching face: a wall run from a run (9.6 m; roof reach 10 m)'),
  ('P2', 'M1', 'jump', {'x': -73}, 'onto the slider at its west end'), ('M1', 'I1', 'jump', {'x': -52}, 'off its east end, 6 m down'),
  ('I1', 'R1', 'walk', None, 'onto the rotator while it lines up'), ('R1', 'S4', 'jump', None, ''), ('S4', 'P3', 'double', None, '3 m down onto the plaza'),
  ('P3', 'P4', 'jet', None, 'a 30 m gap, 6 m up: the jetpack (59 m)'), ('P4', 'L2', 'walk', {'y': 6}, ''), ('L2', 'P5', 'double', {'y': 26}, 'off the lift at the top'),
  ('P5', 'P6', 'launcher', None, 'a launcher (piece 4) across 37 m, 6 m down'), ('P6', 'M3', 'jump', {'x': 130}, ''), ('M3', 'P7', 'jump', {'x': 190}, '15 m down'),
  ('P7', 'T1', 'double', None, 'piece 4\'s floating steps'), ('T1', 'T2', 'double', None, ''), ('T2', 'T3', 'double', None, ''), ('T3', 'EXIT', 'double', None, ''),
]
B = {p[0]: p for p in P}
def box(id, pose=None):
    _, k, x, z, w, d, y, _n = B[id]; pose = pose or {}; x = pose.get('x', x); z = pose.get('z', z); y = pose.get('y', y); return x - w / 2, z - d / 2, x + w / 2, z + d / 2, y
def gap(a, b):
    ax0, az0, ax1, az1, _ = a; bx0, bz0, bx1, bz1, _ = b
    gx = max(0, bx0 - ax1, ax0 - bx1); gz = max(0, bz0 - az1, az0 - bz1); return math.hypot(gx, gz)
MOVES = [('walk', .6, .6), ('jump', 5.0, 1.6), ('double', 9.6, 4.0), ('wallrun', 1.0, 9.5), ('jet', 45, 30)]   # (name, max gap m, max rise m) -- each with margin
def need(g, dy):
    for n, mg, mr in MOVES:
        extra = max(0, -dy) * .6   # dropping down buys distance (about .6 m per metre dropped, a conservative read of the jump arcs)
        if g <= mg + extra and dy <= mr: return n
    return 'launcher'
rows, bad = [], 0
for a, b, want, pose, why in L:
    pa = None; pb = None
    if pose: pa = pose if B[a][1] == 'mover' else None; pb = pose if B[b][1] == 'mover' else None
    A, Bx = box(a, pa), box(b, pb); g = gap(A, Bx); dy = Bx[4] - A[4]; n = need(g, dy)
    order = [m[0] for m in MOVES] + ['launcher']; ok = order.index(n) <= order.index(want) if want in order else True
    if not ok: bad += 1
    rows.append((a, b, round(g, 1), round(dy, 1), want, n, 'ok' if ok else 'TOO FAR'))
# ---- the TOP-DOWN plan
S, W = 2.0, 1200; img = Image.new('RGB', (W, W), (10, 8, 22)); d = ImageDraw.Draw(img)
T = lambda x, z: (W / 2 + x * S, W / 2 - z * S)
col = {'anchor': (255, 90, 200), 'hub': (150, 130, 210), 'island': (110, 100, 170), 'step': (90, 90, 140), 'mover': (60, 220, 255), 'secret': (80, 60, 90)}
for x in range(-300, 301, 50):
    d.line([T(x, -300), T(x, 300)], fill=(26, 22, 44)); d.line([T(-300, x), T(300, x)], fill=(26, 22, 44))
for a, b, want, pose, why in L:
    A, Bx = box(a), box(b); d.line([T((A[0] + A[2]) / 2, (A[1] + A[3]) / 2), T((Bx[0] + Bx[2]) / 2, (Bx[1] + Bx[3]) / 2)], fill=(255, 220, 120), width=2)
for id, k, x, z, w, dd, y, n in P:
    x0, y0 = T(x - w / 2, z + dd / 2); x1, y1 = T(x + w / 2, z - dd / 2); d.rectangle([x0, y0, x1, y1], outline=col[k], fill=tuple(c // 3 for c in col[k]), width=2)
    d.text((x0 + 3, y0 + 2), '%s y%g' % (id, y), fill=(240, 235, 255))
for id, (mx0, mx1, axis) in {'M1': (-73, -52, 'x'), 'M3': (130, 190, 'x')}.items():
    z = B[id][3]; d.line([T(mx0, z), T(mx1, z)], fill=(60, 220, 255), width=4)
for nm, c in [('cube', (-80, 40)), ('sphere', (40, 90))]:
    cx, cz = T(*c); d.ellipse([cx - 14, cz - 14, cx + 14, cz + 14], outline=(255, 120, 230), width=2); d.text((cx + 16, cz - 6), nm + (' (y 95-143)' if nm == 'cube' else ' (y 120-200)'), fill=(255, 160, 230))
d.text((10, 10), 'WORLD 1 SECTOR 01 -- ARCHIPELAGO (top-down, 2 px = 1 m, grid 50 m). Pink = anchors, lilac = street blocks / islands, cyan = movers, dark = secrets below.', fill=(220, 210, 255))
img.save(os.path.join(OUT, 'archi_topdown.png'))
# ---- the SIDE ELEVATION along the route (unrolled: distance along the route vs height), the far layers below + above
order = ['START', 'B1', 'B2', 'P1', 'S1', 'S2', 'S3', 'P2', 'M1', 'I1', 'R1', 'S4', 'P3', 'P4', 'L2', 'P5', 'P6', 'M3', 'P7', 'T1', 'T2', 'T3', 'EXIT']
EW, EH = 1600, 1000; el = Image.new('RGB', (EW, EH), (10, 8, 22)); e = ImageDraw.Draw(el); sx, sy, y0 = 1.6, 2.6, 620
Y = lambda y: y0 - y * sy
for yy, nm, c in [(-120, 'far islands below (silhouettes, lit windows)', (40, 34, 70)), (-220, 'the mist band', (60, 50, 90)), (-160 * 1.5, '', (0, 0, 0))]:
    pass
e.rectangle([0, Y(-55), EW, EH], fill=(18, 14, 34)); e.text((10, Y(-55) + 4), 'BELOW: far platforms 150-400 m down (fogged silhouettes, lit window strips), a MIST band, the cloud deck ~900 m down -- every edge reads as a long drop', fill=(170, 160, 210))
for i in range(14): e.rectangle([60 + i * 115, Y(-75 - (i * 37) % 60), 60 + i * 115 + 40 + (i * 13) % 50, Y(-75 - (i * 37) % 60) + 8], fill=(46, 38, 78))
e.text((10, Y(-140)), '(far layers drawn compressed: really 150-900 m down)', fill=(120, 110, 160))
for nm, yy, xx in [('SEC1 y-30 (under P2)', -30, 520), ('SEC2 y-45 (under P3/P4)', -45, 980)]: e.rectangle([xx, Y(yy), xx + 30, Y(yy) + 8], fill=(80, 60, 90)); e.text((xx + 34, Y(yy) - 2), nm, fill=(170, 150, 190))
e.rectangle([0, 0, EW, Y(205)], fill=(14, 10, 28)); e.text((10, 6), 'ABOVE: Sector 02 (220 m up, offset) + a few high far islands', fill=(170, 160, 210))
x = 30
for i, id in enumerate(order):
    _, k, cx, cz, w, dd, y, n = B[id]; L0 = max(w, dd) * sx * .7; e.rectangle([x, Y(y), x + L0, Y(y) + 10], fill=col[k]); e.text((x, Y(y) - 14), id, fill=(240, 235, 255))
    if i + 1 < len(order):
        r = next((r for r in rows if r[0] == id and r[1] == order[i + 1]), None)
        if r: e.text((x + L0 + 2, Y(y) + 14), '%s %gm' % (r[4], r[2]), fill=(255, 220, 120))
    x += L0 + 46
for nm, y, xx in [('tower top 60', 60, None), ('cube 95-143', 95, None), ('sphere 120-200', 120, None)]:
    e.line([(0, Y(y)), (EW, Y(y))], fill=(80, 40, 90)); e.text((EW - 160, Y(y) - 14), nm, fill=(200, 140, 220))
e.text((10, EH - 20), 'SIDE ELEVATION along the route (unrolled; heights to scale, 2.6 px = 1 m). Gold = the move each gap needs.', fill=(220, 210, 255))
el.save(os.path.join(OUT, 'archi_elevation.png'))
json.dump({'platforms': P, 'links': rows, 'bad': bad}, open(os.path.join(OUT, 'archi.json'), 'w'), indent=1)
print('links:'); [print('  %-5s -> %-5s gap %5.1f dy %5.1f  want %-8s needs %-8s %s' % r) for r in rows]; print('bad', bad)
