# tools/kit/w1_prop.py [outdir] -- WORLD 1 SECTOR 01 as the PROPELLER LEVEL (Colin, Dec 20: propeller_blades_colin.jpg + propeller_generators_colin.jpg,
# ideas not targets). The ONE source of the layout: the plan sketch + prop.json, and (with --js) the game's data part src/12s_w1propdata.js.
# FOUR BLADES (double-sided slabs, each its own gravity pulling into it from BOTH faces) round the central HUB (the gravity cube, piece 2), each at its own 90 deg
# turn: PURPLE + YELLOW lie flat (their normal Y), GREEN stands as a wall facing Z, ORANGE as a wall facing X. Each blade's CHANNEL (8 m beams: the voxel-beam
# idea) runs from its inner edge into a hub face, meeting the face on its clear channel arm (u = 18 m off the centre device, v = 0: the cube worker's rule).
# Per blade: the enemies, a small puzzle, its GENERATOR (a beam into the hub). 4 / 4 -> the hub's top launcher -> the FINAL STAGE above (the core tower: its
# puzzle + the boss, the exit pad). The GREEN blade has a FLIP DOOR (breakable blocks through the slab: slam through, gravity flips, the other face).
# Sector frame, metres; y up; the hub's centre at HUB. Sizes from docs/MOVE_TABLE.md (see docs/WORLD1_PROPELLER.md).
import sys, os, json, math
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'images/world1/prop'; os.makedirs(OUT, exist_ok=True)
JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', '12s_w1propdata.js')
HUB = (0, 60, 0); HH = 24            # the gravity cube: 48 m, its faces at +-24
S, T, U, CH = 64, 6, 18, 8           # (the channel 8 m: blade, hub and blade read in one view) a blade 64 x 64 m (8 x 8 m cells: ~6 s across at a sprint -- Colin: variety + pace, no long spans), 6 m thick; its channel 18 m off the face centre, 16 m long
FY = HUB[1]   # the FLAT blades' top = the hub's centre line: on a hub face she walks the channel arm at v = 0 (head clear of the quadrant blocks either side; the route run: at v 3 her head met them)
BL = {   # id: colour, axis it runs out along, its normal, the box (min, max), what
  'purple': {'col': (170, 90, 230), 'n': 'y', 'min': (U - S / 2, FY - T, -HH - CH - S), 'max': (U + S / 2, FY, -HH - CH), 'out': '-z'},
  'green':  {'col': (80, 220, 110), 'n': 'z', 'min': (-HH - CH - S, HUB[1] - S / 2, -U - T / 2), 'max': (-HH - CH, HUB[1] + S / 2, -U + T / 2), 'out': '-x'},
  'orange': {'col': (250, 140, 50), 'n': 'x', 'min': (-U - T / 2, HUB[1] - S / 2, HH + CH), 'max': (-U + T / 2, HUB[1] + S / 2, HH + CH + S), 'out': '+z'},
  'yellow': {'col': (245, 215, 60), 'n': 'y', 'min': (HH + CH, FY - T, U - S / 2), 'max': (HH + CH + S, FY, U + S / 2), 'out': '+x'},
}
# the CHANNELS: blade inner edge -> hub face (8 m wide beams; the slab's thickness across), one removed 8 m cell where the channel is long enough (not here: 16 m)
CHAN = {'purple': ((U - 4, FY - T, -HH - CH), (U + 4, FY, -HH)), 'green': ((-HH - CH, HUB[1] - 4, -U - T / 2), (-HH, HUB[1] + 4, -U + T / 2)),
        'orange': ((-U - T / 2, HUB[1] - 4, HH), (-U + T / 2, HUB[1] + 4, HH + CH)), 'yellow': ((HH, FY - T, U - 4), (HH + CH, FY, U + 4))}
# each channel runs 2 m INTO its blade: two rounded edges meeting end to end made a V-groove she stuck in (the route run, purple's channel); overlapped, the top is one plane
_ov = {'purple': (2, -2), 'green': (0, -2), 'orange': (2, 2), 'yellow': (0, 2)}
for _k, (_ax, _d) in _ov.items():
    _a, _b = list(CHAN[_k][0]), list(CHAN[_k][1])
    if _d < 0: _a[_ax] += _d
    else: _b[_ax] += _d
    if _d < 0: _b[_ax] += 2   # ... and 2 m INTO THE HUB too: ending flush on the cube's skin, she could never step 'into' a channel off a hub face (her feet never got inside it)
    else: _a[_ax] -= 2
    CHAN[_k] = (tuple(_a), tuple(_b))
FINAL = {'min': (-32, 196, -92), 'max': (32, 200, -28)}         # the final stage: 64 m deck, 116 m over the hub's top and OFF its axis (the launch rises clear of it, then lands on its north edge)
PIECES = {'start': {'at': (U, FY, -HH - CH - S - 14), 'bridge': None}, 'cube': {'c': HUB}, 'sphere': {'c': (-44, 60, 72)},
          'core': {'at': (0, 200, -64)}, 'exit': {'at': (0, 200, -136), 'rotY': math.pi}}   # 30 m off the deck's south edge, turned so its 3 floating STEPS (piece 4: 9 m apart, a run double jump each) face the deck -- its other sides carry the stone rim
# per blade: its landmark (identity from the air), its generator (on which face), its fight, its puzzle -- local (a, b) on the face = metres from the blade centre
GEN = {'purple': {'face': '+y', 'at': (0, 30), 'landmark': 'a tall pink-lit tower (building kit) on the crossroads', 'fight': 'fight1: 6 spiders out of the drain (ENC)',
                  'puzzle': 'the generator sealed behind a BREAKABLE wall: fight1\'s crate gives the grenade -> blow the wall -> hit the switch'},
       'green':  {'face': '-z', 'at': (10, 0), 'landmark': 'the FLIP DOOR\'s ring frame (a big green arch round the patch)', 'fight': 'front: 3 flyers; the underside: 4 spiders in its rooms',
                  'puzzle': 'the generator\'s CELL is on the far face: SLAM through the flip door, the underside rooms (her up flips), take the cell switch, slam back'},
       'orange': {'face': '+x', 'at': (0, 10), 'landmark': 'the GEAR wall (stacked discs) + the SPHERE hanging off its back', 'fight': 'flyers round the gears',
                  'puzzle': 'a launcher on the back face -> the SPHERE (piece 3): its own beat -> the return launcher -> the orange generator'},
       'yellow': {'face': '+y', 'at': (10, 0), 'landmark': 'a stepped yellow ZIGGURAT (stacked blocks)', 'fight': 'two waves: spiders, then flyers + spiders',
                  'puzzle': 'THREE PLATES: two on the top, one on the UNDERSIDE (round the blade\'s edge: it is double-sided) -> all lit -> the generator'}}
FLIP = {'blade': 'green', 'at': (-88, 60, -U), 'size': 8}       # the flip door: an 8 x 8 m patch of breakable blocks through the green slab
ROUTE = [((U, 60, -118), 'START pad'), ((U, 60, -84), 'PURPLE: fight1, the grenade'), ((U, 60, -60), 'blow the seal, GEN 1'), ((U, 60, -32), 'the channel'),
         ((U, 60, -24), 'HUB -z face'), ((-24, 60, -U), 'round the hub to its -x face'), ((-60, 60, -21), 'GREEN front (sideways gravity)'),
         ((-88, 60, -21), 'SLAM: the flip door'), ((-94, 46, -15), 'the far-face rooms: the cell'), ((-70, 60, -21), 'slam back, GEN 2'),
         ((-24, 60, -U), 'HUB'), ((-U, 60, 24), 'round to its +z face'), ((-15, 60, 60), 'ORANGE front: the gears'), ((-21, 60, 92), 'its back: the launcher'),
         ((-36, 66, 64), 'the SPHERE'), ((-15, 60, 50), 'back, GEN 3'), ((-U, 60, 24), 'HUB'), ((24, 60, U), 'round to its +x face'),
         ((70, 60, 10), 'YELLOW: waves, plates'), ((90, 54, -6), 'the underside plate'), ((60, 60, U), 'GEN 4: 4/4'), ((0, 84, 0), 'HUB top: the launcher'),
         ((0, 200, -36), 'FINAL: the core\'s puzzle + the BOSS'), ((0, 200, -136), 'EXIT pad (over its 3 steps)')]
# ---- every solid box: [x0, y0, z0, x1, y1, z1, mat, body] (body: the gravity body's id or '')
boxes = []
for k, B in BL.items(): boxes.append(list(B['min']) + list(B['max']) + [k, k])
for k, (a, b) in CHAN.items(): boxes.append(list(a) + list(b) + ['chan', 'ch_' + k])
boxes.append(list(FINAL['min']) + list(FINAL['max']) + ['final', ''])
# ---- the BLOCKOUT extras (all axis-aligned boxes: every blade face is an axis face) -- landmarks, the purple seal, the green rooms, the flip door's frame
def bx(c, h, mat, body=''): return [c[0] - h[0], c[1] - h[1], c[2] - h[2], c[0] + h[0], c[1] + h[1], c[2] + h[2], mat, body]
TOP = FY; UND = FY - T; GZF, GZB = -U - T / 2, -U + T / 2; OXB, OXF = -U - T / 2, -U + T / 2   # green front / back face z; orange back / front face x
extra = [bx((40, TOP + 20, -92), (5, 20, 5), 'lm_purple'), bx((40, TOP + 41, -92), (2, 1, 2), 'trim')]                      # PURPLE: the tall tower (+ its pink cap)
for i, (w, h) in enumerate([(14, 3), (10, 3), (6, 3), (3, 2)]): extra.append(bx((88, TOP + 3 + i * 6, 20), (w, h, w), 'lm_yellow'))  # YELLOW: the ziggurat
for i, r in enumerate([14, 10, 7]): extra.append(bx((OXF + 1.5 + i * 2, 76 - i * 8, 82 + i * 5), (1.5 + i, r, r), 'lm_orange'))  # ORANGE: the gear discs (front face)
D = 16 - CH   # the blade features below are written for a 16 m channel; each blade's moved D m in toward the hub -- SH shifts them with it
SH = {'purple': (0, 0, D), 'green': (D, 0, 0), 'orange': (0, 0, -D), 'yellow': (-D, 0, 0)}
def sh(blade, p): o = SH[blade]; return [p[0] + o[0], p[1] + o[1], p[2] + o[2]] + list(p[3:])
def shb(blade, b): o = SH[blade]; return [b[0] + o[0], b[1] + o[1], b[2] + o[2], b[3] + o[0], b[4] + o[1], b[5] + o[2]] + list(b[6:])
fx, fy, fz = -88 + D, 60, -U
for (dx, dy, hx, hy) in [(-6.5, 9, 3.5, 1.5), (6.5, 9, 3.5, 1.5), (-6.5, -9, 3.5, 1.5), (6.5, -9, 3.5, 1.5), (9, -6, 1.5, 1.5), (9, 6, 1.5, 1.5), (-9, -6, 1.5, 1.5), (-9, 6, 1.5, 1.5)]:
    extra.append(bx((fx + dx, fy + dy, GZF - 1.5), (hx, hy, 1.5), 'lm_green'))   # GREEN: the door's ring frame -- CORNER pieces only: a 6 m gap mid each side (the route test: the closed ring walled the door in)
for (cx, cy) in [(-94, 38), (-94, 74), (-56, 78)]:      # GREEN far face: the underside ROOMS (U-shaped walls standing out of the back face)
    extra += [bx((cx, cy, GZB + 3), (8, .75, 3), 'room'), bx((cx - 8, cy + 5, GZB + 3), (.75, 5, 3), 'room'), bx((cx + 8, cy + 5, GZB + 3), (.75, 5, 3), 'room')]
SEAL = bx((U, TOP + 3.5, -60), (5, 3.5, 5), 'seal')        # PURPLE: the breakable seal over the generator (a grenade opens it)
GENS = [  # id, the switch point (on the face), the face's out-normal, what it needs
  {'id': 'purple', 'at': [U, TOP, -60], 'n': [0, 1, 0], 'need': ['beat:fight1', 'seal']},
  {'id': 'green', 'at': [-70, 60, GZF], 'n': [0, 0, -1], 'need': ['cell']},
  {'id': 'orange', 'at': [OXF, 60, 50], 'n': [1, 0, 0], 'need': ['beat:sphere']},
  {'id': 'yellow', 'at': [60, TOP, U], 'n': [0, 1, 0], 'need': ['beat:yellow', 'plates']}]
PLATES = [[60, TOP, -6, 0, 1, 0], [96, TOP, 44, 0, 1, 0], [90, UND, -6, 0, -1, 0]]   # yellow: two on the top, one on the UNDERSIDE
CELL = [-94, 44, GZB, 0, 0, 1]                                                          # green: the cell switch, in the far face's lower room
FLIPD = {'blade': 'green', 'c': [fx, fy, fz], 'n': 'z', 'half': 4, 'th': T / 2}
MB = {'lm_purple': 'purple', 'trim': 'purple', 'lm_yellow': 'yellow', 'lm_orange': 'orange', 'room': 'green', 'seal': 'purple'}
extra = [shb(MB[e[6]], e) if e[6] in MB else e for e in extra]; SEAL = shb('purple', SEAL)
for G in GENS: G['at'] = sh(G['id'], G['at'])
PLATES = [sh('yellow', q) for q in PLATES]; CELL = sh('green', CELL)
bodies = []; out = []
for k, B in BL.items():
    bodies.append({'arm': k, 'min': list(B['min']), 'max': list(B['max']), 'R': 10, 'B': 5}); bi = len(bodies) - 1
    if k == FLIPD['blade']:   # the green slab is drawn (and collides, for the flat world) as 4 boxes round the door's hole; its BODY stays one whole slab
        (x0, y0, z0), (x1, y1, z1) = B['min'], B['max']; h = FLIPD['half']; hx0, hx1, hy0, hy1 = fx - h, fx + h, fy - h, fy + h
        for q in [[x0, y0, z0, hx0, y1, z1], [hx1, y0, z0, x1, y1, z1], [hx0, y0, z0, hx1, hy0, z1], [hx0, hy1, z0, hx1, y1, z1]]: out.append(q + [k, bi])
    else: out.append(list(B['min']) + list(B['max']) + [k, bi])
for k, (a2, b2) in CHAN.items(): bodies.append({'arm': 'ch_' + k, 'min': list(a2), 'max': list(b2)}); out.append(list(a2) + list(b2) + ['chan', len(bodies) - 1])
out.append(list(FINAL['min']) + list(FINAL['max']) + ['final', -1])
for e in extra: out.append(e[:7] + [-1])
out.append(SEAL[:7] + [-1])
CK = [('START', PIECES['start']['at'][0], TOP, PIECES['start']['at'][2], 14), ('PURPLE', U, TOP, -72, 30), ('YELLOW', 72, TOP, U, 30), ('FINAL', 0, 200, -40, 30)]
ENC = [{'id': 'yellow', 'c': [70, U - 8], 'r': 14, 'trig': 14, 'beat': 'yellow', 'reward': {'crate': [0, -8], 'item': 'grenade'},
        'waves': [{'spawn': [{'kind': 'spider', 'n': 5}], 'next': 1, 'after': 25}, {'spawn': [{'kind': 'flyer', 'n': 2}, {'kind': 'spider', 'n': 3}]}]}]
CK = [CK[0]] + [(c[0],) + tuple(sh(c[0].lower(), c[1:4])) + (c[4],) if c[0].lower() in SH else c for c in CK[1:]]
for E in ENC: E['c'] = [E['c'][0] - D, E['c'][1]]
PIECES['sphere']['c'] = tuple(sh('orange', PIECES['sphere']['c']))
W1PROP = {'B': 8, 'boxes': out, 'bodies': bodies, 'r': 1.5, 'R': 6, 'Bl': 3, 'pieces': PIECES, 'ckpt': CK, 'dieY': -60, 'fight1': [U, -84 + D], 'fight1Y': TOP,
          'gens': GENS, 'plates': PLATES, 'cell': CELL, 'flip': FLIPD, 'seal': SEAL[:6], 'hub': HUB, 'hubLand': [0, 200.3, -44], 'enc': ENC,
          'orangeLaunch': {'at': sh('orange', [OXB, 60, 92]), 'up': [-1, 0, 0]}, 'sphereBack': sh('orange', [OXB - .3, 60, 64]),
          'segs': ['gen1', 'gen2', 'gen3', 'gen4', 'boss'], 'genSeg': {'purple': 'gen1', 'green': 'gen2', 'orange': 'gen3', 'yellow': 'gen4'}}
with open(JS, 'w') as f:
    f.write('// GENERATED by tools/kit/w1_prop.py -- do not edit by hand. WORLD 1 SECTOR 01, THE PROPELLER (docs/WORLD1_PROPELLER.md): every solid box\n')
    f.write('// [x0, y0, z0, x1, y1, z1, mat, gravity body index or -1] in the sector frame (metres), the blade / channel bodies (rounded boxes, both faces pull in), the\n')
    f.write('// pieces\' placements, the generators, the yellow plates, the green cell + flip door, the purple seal, the checkpoints. Read by 12s_world1 (W1.layout PROPELLER).\n')
    f.write('const W1PROP = ' + json.dumps(W1PROP, separators=(',', ':')) + ';\n')
print('W1PROP boxes', len(out), 'bodies', len(bodies))
# ---- the PLAN SKETCH (isometric from the south-west, like his concept)
VIEW = [1.0, 0.0, 0.0]
def iso(x, y, z):
    s, ox, oy = VIEW; return (ox + (x - z) * s * .866, oy - (x + z) * s * .5 - y * s)
def shade(c, k): return tuple(min(255, int(v * k)) for v in c)
def box(d, bx, col, ol=(30, 24, 44)):
    x0, y0, z0, x1, y1, z1 = bx; P = iso
    top = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)]; lf = [P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)]; rt = [P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0)]
    for poly, k in [(lf, .55), (rt, .75), (top, 1)]: d.polygon(poly, fill=shade(col, k), outline=ol)
def draw():
    im = Image.new('RGB', (1500, 1100), (12, 10, 22)); d = ImageDraw.Draw(im)
    L = [(tuple(B['min'] + B['max']), B['col']) for B in BL.values()] + [(a + b, (200, 190, 230)) for a, b in CHAN.values()]
    L.append(((HUB[0] - HH, HUB[1] - HH, HUB[2] - HH, HUB[0] + HH, HUB[1] + HH, HUB[2] + HH), (150, 150, 165)))
    L.append((FINAL['min'] + FINAL['max'], (120, 114, 150)))
    tx, ty, tz = PIECES['core']['at']
    for n, hw in enumerate([15, 13.4, 11.8, 10.2, 8.6, 7.0]): L.append(((tx - hw, ty + n * 10, tz - hw, tx + hw, ty + n * 10 + 10, tz + hw), (90, 210, 240)))
    for k in ('start', 'exit'): x, y, z = PIECES[k]['at']; L.append(((x - 13, y - 2, z - 13, x + 13, y, z + 13), (255, 110, 210)))
    VIEW[:] = [1, 0, 0]; pts = [iso(bx[a], bx[b], bx[e]) for bx, _ in L for a in (0, 3) for b in (1, 4) for e in (2, 5)]
    x0 = min(p[0] for p in pts); x1 = max(p[0] for p in pts); y0 = min(p[1] for p in pts); y1 = max(p[1] for p in pts)
    k = min((1500 - 360) / (x1 - x0), (1100 - 240) / (y1 - y0)); VIEW[:] = [k, 330 - x0 * k, 90 - y0 * k]
    for x in range(-200, 201, 40): d.line([iso(x, -20, -220), iso(x, -20, 200)], fill=(26, 24, 40))
    for z in range(-220, 201, 40): d.line([iso(-200, -20, z), iso(200, -20, z)], fill=(26, 24, 40))
    sc = PIECES['sphere']['c']; spd = sc[0] + sc[2]; drawn = False
    L.sort(key=lambda t: (-((t[0][0] + t[0][3]) / 2 + (t[0][2] + t[0][5]) / 2), t[0][1]))
    for bx, col in L:
        if not drawn and (bx[0] + bx[3]) / 2 + (bx[2] + bx[5]) / 2 < spd:
            cx, cy = iso(*sc); r = 6 * VIEW[0]; d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(235, 160, 90), outline=(90, 50, 20), width=2); drawn = True
        box(d, bx, col)
    # the flip door, the generators + their beams into the hub (dashed when off)
    fx, fy, fz = FLIP['at']; s = FLIP['size'] / 2
    d.polygon([iso(fx - s, fy - s, fz - T / 2), iso(fx + s, fy - s, fz - T / 2), iso(fx + s, fy + s, fz - T / 2), iso(fx - s, fy + s, fz - T / 2)], fill=(200, 255, 200), outline=(20, 80, 30))
    fxp = iso(fx, fy + s + 6, fz - T / 2); d.text((fxp[0] - 30, fxp[1] - 14), 'FLIP DOOR', fill=(220, 255, 220))
    gpos = {'purple': (U, 66, -76), 'green': (-70, 60, -U - T / 2 - 3), 'orange': (-U + T / 2 + 3, 60, 76), 'yellow': (76, 66, U)}
    for k, p in gpos.items():
        a = iso(*p); b = iso(*HUB); col = BL[k]['col']
        for t in range(0, 20, 2): d.line([(a[0] + (b[0] - a[0]) * t / 20, a[1] + (b[1] - a[1]) * t / 20), (a[0] + (b[0] - a[0]) * (t + 1) / 20, a[1] + (b[1] - a[1]) * (t + 1) / 20)], fill=col, width=3)
        d.rectangle([a[0] - 6, a[1] - 10, a[0] + 6, a[1] + 4], fill=col, outline=(255, 255, 255)); d.text((a[0] + 9, a[1] - 8), 'GEN', fill=(255, 255, 255))
    # the final launch
    a = iso(0, 84, 0); b = iso(0, 226, 0); c2 = iso(0, 200, -36); d.line([b, c2], fill=(255, 255, 255), width=2); d.line([a, b], fill=(255, 255, 255), width=2); d.text((b[0] + 8, (a[1] + b[1]) / 2), '4/4 -> the hub launcher', fill=(255, 255, 255))
    # route
    pts = [iso(*p) for p, _ in ROUTE]
    for i, (a, b) in enumerate(zip(pts, pts[1:])): d.line([a, b], fill=(255, 90, 200), width=3)
    for i, p in enumerate(pts): d.ellipse([p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4], fill=(255, 90, 200)); d.text((p[0] + 6, p[1] - 4), str(i + 1), fill=(255, 170, 230))
    for i, (_, why) in enumerate(ROUTE): d.text((10, 120 + i * 16), '%2d %s' % (i + 1, why), fill=(255, 170, 230))
    lab = {'purple': 'PURPLE (flat, the start)', 'green': 'GREEN (wall, faces Z)', 'orange': 'ORANGE (wall, faces X)', 'yellow': 'YELLOW (flat)'}
    for k, B in BL.items():
        c = [(B['min'][q] + B['max'][q]) / 2 for q in range(3)]; c[1] = B['max'][1] + 4; p = iso(*c); d.text((p[0] - 50, p[1] - 10), lab[k], fill=(255, 255, 255))
    for t, pp in [('HUB = the gravity CUBE', (HUB[0], HUB[1] + HH + 6, HUB[2])), ('SPHERE', (sc[0], sc[1] + 44, sc[2])), ('FINAL: core tower + boss', (0, 262, -64)), ('START', PIECES['start']['at']), ('EXIT', (0, 204, -136))]:
        p = iso(*pp); d.text((p[0] - 40, p[1] - 14), t, fill=(255, 255, 255))
    d.text((10, 10), 'WORLD 1 SECTOR 01 -- THE PROPELLER (plan sketch): 4 double-sided blades round the gravity-cube hub, each its own gravity (into the slab from both faces)', fill=(230, 220, 255))
    d.text((10, 28), 'blades 96 x 96 x 6 m; channels 16 m (8 m beams) onto the hub faces\' clear arms; each blade: fight -> puzzle -> GENERATOR beam into the hub; 4/4 -> launch to the FINAL STAGE (116 m up, off-axis)', fill=(170, 160, 210))
    d.text((10, 46), 'pink line = her route (numbers below left); dashed = a generator\'s beam into the hub (lit when that blade is done)', fill=(170, 160, 210))
    return im
draw().save(os.path.join(OUT, 'prop_plan.png'))
json.dump({'hub': HUB, 'blades': BL, 'chan': CHAN, 'final': FINAL, 'pieces': PIECES, 'gen': GEN, 'flip': FLIP, 'route': ROUTE, 'boxes': boxes}, open(os.path.join(OUT, 'prop.json'), 'w'), indent=1, default=list)
print('blades', len(BL), 'boxes', len(boxes))
