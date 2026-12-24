# THE RACE GARAGE'S PLAN, to scale, drawn with the same hinge sums as src/12zzzzz_rgkit.js:  python3 tools/racegarage/plan.py out.webp
import sys, math
from PIL import Image, ImageDraw, ImageFont
W, L, HW = 6.0, 10.6, 19.0           # a tile: across, long; half the hall's width
ZB, ZD = -19.0, 20.0                 # back wall, door (metres from the ring's middle, + = to the track)
K = 9; F = lambda s, b=1: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans' + ('-Bold' if b else '') + '.ttf', s)
COL = ['#35e0ff', '#ff4fa0', '#a6f03c', '#ffc72e']
def tiles(u):                        # u 0 ring .. 1 row -> per tile: inner corners, heading (0 = to the door)
    th = math.radians(90) * (1 - u); hz = W * math.sin(math.radians(45)) * (1 - u) + -4.6 * u; out = {}
    p = (0, hz)
    for i, s in ((1, -1), (0, -1)):  # to the left of the middle hinge
        a = th * (.5 if i == 1 else 1.5); q = (p[0] - W * math.cos(a), p[1] - W * math.sin(a)); out[i] = (q, p, -a); p = q
    p = (0, hz)
    for i in (2, 3):
        a = th * (.5 if i == 2 else 1.5); q = (p[0] + W * math.cos(a), p[1] - W * math.sin(a)); out[i] = (p, q, a); p = q
    return [out[i] for i in range(4)], th, hz
def top(d, ox, oy, u, cam=None, label='', out=0, door=0):
    P = lambda x, z: (ox + x * K, oy - z * K)
    d.rectangle([*P(-HW, ZD), *P(HW, ZB)], fill='#241a38', outline='#8f7fc2', width=2)
    d.rectangle([*P(-12, ZD + 7), *P(12, ZD)], fill='#3a3a46'); d.line([P(0, ZD), P(0, ZD + 7)], fill='#fff')
    for s in (-1, 1): d.line([P(s * 12, ZD), P(s * 12, ZD + 7)], fill='#ff5a5a', width=3)
    d.rectangle([*P(-5, ZB + 3), *P(5, ZB)], fill='#ff7a3c'); d.text(P(-3.6, ZB + 2.5), 'FURNACE', font=F(11), fill='#200')
    if door < 1: d.line([P(-12.5, ZD), P(12.5, ZD)], fill='#6fe84a', width=6)
    T, th, hz = tiles(u); hs = [(T[0][1], T[0][2]), (T[1][1], T[1][2]), (T[2][1], T[2][2])]
    if u < 1: hs.append((T[0][0] if u == 0 else None, None))
    for i, (h, a) in enumerate(hs):
        if h is None: continue
        if i == 3: a0, a1 = math.pi * .75, math.pi * 1.25
        else: a0, a1 = T[i][2], T[i + 1][2]
        pts = [h] + [(h[0] + L * math.sin(a0 + (a1 - a0) * k / 12), h[1] + L * math.cos(a0 + (a1 - a0) * k / 12)) for k in range(13)]
        d.polygon([P(*q) for q in pts], fill='#4a3a62', outline='#6d5a90')
        for k in range(4):
            b = a0 + (a1 - a0) * k / 4; d.line([P(*h), P(h[0] + L * math.sin(b), h[1] + L * math.cos(b))], fill='#8a76b4')
    for i, (a, b, y) in enumerate(T):
        s, c = math.sin(y), math.cos(y); q = lambda l, f: P((a[0] + b[0]) / 2 + c * l + s * f, (a[1] + b[1]) / 2 - s * l + c * f)
        d.polygon([q(-3, 0), q(3, 0), q(3, L), q(-3, L)], fill='#6a5a86', outline=COL[i]); o = out
        d.polygon([q(-1.45, 1.6 + o), q(1.45, 1.6 + o), q(1.2, 7 + o), q(-1.2, 7 + o)], fill=COL[i], outline='#111')
        if not out: x, y_ = q(0, 8.9); d.ellipse([x - 5, y_ - 5, x + 5, y_ + 5], fill='#fff', outline=COL[i], width=2)
        for e in (a, b): x, y_ = P(*e); d.ellipse([x - 3, y_ - 3, x + 3, y_ + 3], fill='#ff2fa0')
    if cam:
        d.line([P(*c) for c in cam], fill='#fff06a', width=3); x, y_ = P(*cam[-1]); d.ellipse([x - 6, y_ - 6, x + 6, y_ + 6], fill='#fff06a'); x, y_ = P(*cam[0]); d.ellipse([x - 4, y_ - 4, x + 4, y_ + 4], outline='#fff06a', width=2)
    d.text((ox - HW * K, oy - (ZD + 9.6) * K), label, font=F(15), fill='#fff')
im = Image.new('RGB', (1540, 1215), '#120c1e'); d = ImageDraw.Draw(im)
d.text((24, 14), 'THE RACE GARAGE: plan to scale (hall 38 x 39 m, door 25 m, tile 6 x 10.6 m)', font=F(24), fill='#fff')
a = -math.pi / 4; r = 3 + 8.9; me = (r * math.sin(a), r * math.cos(a)); ca = a - math.radians(34); c0 = (me[0] + 5.2 * math.sin(ca), me[1] + 5.2 * math.cos(ca))
path = [c0, (-15.2, 6), (-15, 0), (-12, -7), (-7, -11.5), (-3, -13.2)]
top(d, 200, 330, 0, [c0, c0], '1  THE RING: pick (as long as it takes)'); top(d, 580, 330, .5, path[:4], '2  IT OPENS at the back: 2.4 s'); top(d, 960, 330, 1, path, '3  THE ROW: get in, the door folds: 1.9 s'); top(d, 1340, 330, 1, [(-3, -13), (-3, 6)], '4  OUT, the hall folds behind: 3.6 s', 15, 1)
# along the road
y0 = 790; k2 = 11.6; X = lambda m: 60 + (m + 20) * k2
d.text((24, 575), 'ALONG THE ROAD (the garage stands ON the start straight: nothing is moved, nothing is swapped)', font=F(18), fill='#fff')
d.line([X(-20), y0, X(104), y0], fill='#8f7fc2', width=3); d.rectangle([X(-19), y0 - 12 * k2, X(20), y0], outline='#ff7ab8', width=3); d.rectangle([X(-19), y0 - 9 * k2, X(-15.6), y0], fill='#ff7a3c'); d.line([X(20), y0, X(20), y0 - 8.4 * k2], fill='#6fe84a', width=7)
for m, t in ((-19, 'back wall'), (0, "the ring's middle"), (20, 'the door'), (54, 'the grid'), (63, 'start line'), (87, 'jump 1')): d.line([X(m), y0, X(m), y0 + 14], fill='#fff'); d.text((X(m) - 18, y0 + 18), f'{t}\n{m} m', font=F(12), fill='#cbbdf0')
d.rectangle([X(-4.6), y0 - 5, X(6), y0], fill='#6a5a86'); d.rectangle([X(-3), y0 - 22, X(2.4), y0 - 5], fill=COL[0]); d.rectangle([X(51), y0 - 22, X(56.4), y0], fill=COL[0])
d.line([X(-9), y0 - 60, X(-13), y0 - 50, X(-13.2), y0 - 42, X(4), y0 - 40, X(43), y0 - 36], fill='#fff06a', width=3); d.text((X(24), y0 - 62), 'the camera (yellow): one move, never a cut; it is behind your car before the door is open', font=F(13, 0), fill='#fff06a')
# time: what loads when
d.text((24, 865), 'WHAT LOADS WHEN', font=F(18), fill='#fff'); t0 = 920; Y = lambda i: t0 + i * 34; T = lambda s: 250 + s * 44
rows = [('ring + your hero + your ride', 0, 4, '#35e0ff', 'before the first picture'), ('the three others (light)', 4, 7, '#ff4fa0', 'one after another, they walk on'), ("the track's road + ground", 4, 9, '#a6f03c', 'behind the closed door, a slice a frame, while you pick'), ("its shaders + pictures", 7, 11, '#a6f03c', 'still behind the door'), ('trees, boards, far things', 11, 18, '#ffc72e', 'come down in front of you: the show IS the loading'), ('garage, ring, showroom cars', 16, 20, '#ff7a3c', 'let go once they are out of the picture')]
for i, (n, a, b, c, w) in enumerate(rows): d.text((24, Y(i)), n, font=F(13), fill='#fff'); d.rectangle([T(a), Y(i), T(b), Y(i) + 20], fill=c); d.text((T(b) + 8, Y(i) + 2), w, font=F(13, 0), fill='#cbbdf0')
for s, n in ((4, 'PICK'), (11, 'LOCKED'), (13.4, 'ROW'), (15, 'OUT'), (18.6, '3 2 1'), (21.8, 'GO')): d.line([T(s), Y(0) - 12, T(s), Y(6)], fill='#8f7fc2'); d.text((T(s) + 3, Y(0) - 24), n, font=F(12), fill='#fff')
d.text((24, Y(6) + 14), 'Upright: the camera stands higher and 2 m further back, so your car, one neighbour and the door fit. For 8 players a second ring stands behind the first (a second row on the grid).', font=F(13, 0), fill='#cbbdf0'); d.text((24, Y(6) + 36), 'A tap at any moment jumps to the next stage. Nobody waits for a sequence.', font=F(13, 0), fill='#cbbdf0')
im.save(sys.argv[1])
