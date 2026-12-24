# LONGWAVE ON PAPER, OUR VERSION (docs/LONGWAVE.md): node tools/battle/lwplan.mjs /tmp/lw.json && python3 -I tools/battle/layouts/longwave.py outdir /tmp/lw.json
# The pens of draw.py; the roads (straights + true arcs), the heights and the water come from the game's own table (src/12zzzzz_lwplan.js), nothing is drawn by hand twice.
import sys, os, json
D0 = json.load(open(sys.argv[2])); here = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(here, 'draw.py')).read().split('# ---------------- 1')[0])
sides = ['PINK', 'ORANGE', 'GREEN', 'VIOLET']
m = Map('LONGWAVE', 'LARGE  ·  4 players  ·  cars  ·  the big one', 680, 680)
H = np.array(D0['H']); m.g = np.asarray(Image.fromarray(H.astype('f4')).resize((m.W, m.H), Image.BICUBIC)).astype(float); W = np.array(D0['water'], 'f4'); m.wet = np.asarray(Image.fromarray(W).resize((m.W, m.H), Image.BICUBIC)) > .5; m.base()
def raw(P, col, w, dash=None): m.line(P, col, w, dash)
def rounded(q, side, h=58):
    r = 18; P = []
    for sx, sz, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        for k in range(13): a = math.radians(a0 + k * 7.5); P.append((q['x'] + sx * (h - r) + r * math.cos(a), q['z'] + sz * (h - r) + r * math.sin(a)))
    P.append(P[0]); c = tuple(int(SIDE[side][i:i+2], 16) for i in (1, 3, 5)); m.im.paste(Image.new('RGB', (m.W, m.H), c), (0, 0), Image.fromarray((m.mask(P) * 80).astype('u1'))); m.d = ImageDraw.Draw(m.im); raw(P, '#140d20', 4); raw(P, SIDE[side], 2.2)
for q, s in zip(D0['homes'], sides): rounded(q, s)
def parts(p):     # cut into bridge / ground / gap runs
    o = []; cur = [p[0]]
    for a, b in zip(p, p[1:]):
        cur.append(b)
        if b[3] != a[3]: o.append((a[3], cur if a[3] != 'g' else cur)); cur = [b]
    o.append((p[-1][3], cur)); return o
def road(p, w, dirt=False, loop=False, low=False):
    for f, q in parts(p):
        if f == 'g': continue
        P = [(a[0], a[1]) for a in q]
        if f == 'b': m.shadow(lambda D: D.line([m.T(a) for a in P], fill=255, width=int((w + 3) * m.z)), 5, 2, .6)
        if dirt: raw(P, '#5d4a3c', w + 1.4); raw(P, '#b08b63', w - .6); continue
        raw(P, '#120b1d', w + 4.4); raw(P, '#ffd23d' if f == 'b' else '#e9e4f2', w + 2.4); 
        if loop and f != 'b': raw(P, '#d8385f', w + 2.4, (5, 5))
        c = np.array([a[2] for a in q]); 
        for a, b in zip(q, q[1:]):
            t = min(1, max(0, (a[2] - 2) / 16)); lo, hi = np.array([58, 50, 84]), np.array([216, 96, 92]); col = tuple(int(v) for v in lo + (hi - lo) * t); m.line([(a[0], a[1]), (b[0], b[1])], col, w)
        if loop: raw(P, '#f4eefc', .9, (6, 7))
R = {r['n']: r for r in D0['roads']}
for n in ('lane', 'shore', 'spokeA', 'spokeB', 'spokeC', 'spokeD', 'ring', 'jumpN', 'jumpE', 'jumpS', 'jumpW', 'gateA', 'gateB', 'gateC', 'gateD', 'frontB', 'frontD', 'downA', 'downC'):
    r = R[n]; road(r['p'], r['w'] * 2, r['dirt'])
L = R['loop']['p']; road(L, 24, loop=True)
X = [a for a in L if a[2] > 10 and a[1] > 60 and a[1] < 110 and -275 < a[0] < -225]; road(X, 24, loop=True)
# the mountain: tunnel roofs over the cut, the pass, the summit track
for z in (60, -60): m.box((-137, z), 34, 26, 0, '#8b7a9c', 5)
road(R['pass']['p'], 10); road(R['summit']['p'], 8, True)
for a, b in (((-56, -140), (52, -140)), ((52, -146), (-56, -146)), ((140, -56), (140, 52)), ((146, 52), (146, -56)), ((56, 140), (-52, 140)), ((-52, 146), (56, 146)), ((-140, 50), (-140, -46)), ((-146, -46), (-146, 50))): m.jump(a, b)
for x, z in ((0, -143), (143, 0), (0, 143), (-143, 0)): m.box((x, z), 12, 12, 45, '#c6ff2e', 1)
# the middle: the switch under the landmark
m.box((0, 0), 30, 30, 45, '#4b3f63', 8); m.pad((0, 0), 11, '#c6ff2e', 'S')
for q, s in zip(D0['homes'], sides):
    m.home((q['x'], q['z']), s, 30)
    for sx, sz in ((1, 1), (-1, 1), (1, -1), (-1, -1)): m.pad((q['x'] + sx * 38, q['z'] + sz * 38), 7, SIDE[s], 'T')
# walls to drive through
def breakw(c, a=0): m.box(c, 18, 5, a, '#ff5a3c', 3)
breakw((-128, 0)); breakw((-199, -170)); breakw((170, -262), 90); breakw((262, 170)); breakw((-170, 262), 90)
for c in ((0, -205), (0, 205), (205, 0), (-193, 0)): m.pad(c, 8, '#ffffff', '+')
m.tag((-52, -262), 'OPEN FIELD\nNORTH', '#ffd23d', .62); m.tag((62, 268), 'OPEN FIELD\nSOUTH', '#ffd23d', .62); m.tag((214, 44), 'THE LAKE', '#36f4ff', .62); m.tag((-193, -14), 'MOUNTAIN 50 m', '#ffffff', .62)
for q, s, dz in zip(D0['homes'], sides, (-44, -44, 48, 48)): m.tag((q['x'], q['z'] + dz), q['n'], SIDE[s], .62)
for i, c in enumerate(((-300, -60), (0, -118), (0, -178), (-212, -120), (-128, 30), (0, 32), (300, 180))): m.num(c, i + 1)
km = R['loop']['len'] / 1000
m.out('longwave_plan', ['THE LOOP: a closed race road of %.1f km, 24 m wide, up to 17 m high (red = high, violet = low, yellow edge = a bridge). It goes round the mountain and crosses over itself once.' % km,
 'THE FOUR JUMPS: the short, open roads between neighbours. 88 m of nothing, a launch pad at each end.',
 'OPEN FIELDS, north and south: 250 x 150 m each without a road. Hills to hide behind, humps to jump off.',
 'THE PASS: over the mountain from HIGHROCK to THE BANK, and a track up to the top.',
 'THE CUT: a slot through the mountain. The jump goes through the air, a lane runs along the floor with a WALL TO DRIVE THROUGH (red blocks: every home has one too).',
 'THE SWITCH in the middle: for 20 seconds decks rise in all four gaps. Then robots, feet and slow cars can cross too.',
 'THE LAKE: hover cars go straight over it, to the back of HARBOUR, the front of THE SINK, and round the ring.  Homes: 116 m each. T = room for a tower, + = a pad to hold.'], 100)
