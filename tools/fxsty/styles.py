# tools/fxsty/styles.py -- the eight drawings (docs/FX_STYLES.md). A style = dash / swipe / blast / hit / flame / puff / chip, each fn(c: Cel, f: frame).
from pen import *
pi = np.pi; ER = [0, 0, 0, .34, .56, .72]   # how much of a drawing has broken away, by frame
SPAN = [(.6, 1), (.24, 1), (0, 1), (0, .97), (0, .8), (0, .58)]   # which part of a dash is there: it shoots out to the head, then the head goes first and the tail stays where she was
ARC = [(0, .34), (0, .76), (0, 1), (.05, 1), (.16, 1), (.3, 1)]
HK = [1, .62, .9, .5, 1, .7, .85, .55, .95, .7, 1, .6]   # a hit's rays: long and short
RAD = [.42, .78, .94, .98, 1, 1]
def lop(an): an = np.asarray(an); return .6 + .09 * np.sin(2 * an + 1) + .09 * np.sin(3 * an + 2.2) - .06 * np.sin(an) + .03 * np.sin(7 * an)   # a blast is lopsided: long tongues up, short ones down, never the same reach all round (no rings). At most .83
def taper(S, a, b, p=.55): u = np.clip((S - a) / max(1e-3, b - a), 0, 1); return np.where((S >= a) & (S <= b), (4 * u * (1 - u)) ** p, 0)
def comet(S, a, b, p=1.0): u = np.clip((S - a) / max(1e-3, b - a), 0, 1); return np.where((S >= a) & (S <= b), u ** p * np.sqrt(np.clip((1 - u) * 7, 0, 1)), 0)   # thin tail -> fat head
def wave(x0, x1, y, amp, k, ph, n=40): x = np.linspace(x0, x1, n); return np.c_[x, y + amp * np.sin(np.linspace(0, k, n) + ph)]
SW = dict(cx=80, cy=96, rx=142, ry=63, a0=-pi * .62, a1=pi * .56)
def swarc(k=1.0, dx=0, a0=None, a1=None): return arc(SW['cx'] + dx, SW['cy'], SW['rx'] * k, SW['ry'] * k, SW['a0'] if a0 is None else a0, SW['a1'] if a1 is None else a1)
def drip(c, x, y, L, w):  # one paint run: a neck and a bulb
    return (np.abs(c.x - x) < w * (.75 + .25 * np.cos((c.y - y) / max(L, 1) * pi))) & (c.y > y) & (c.y < y + L) | c.disc(x, y + L, w * 1.55, w * 1.9)
def drops(c, n, box, r, seed, e=0, near=None):  # loose drops in a box; e = how many are gone; near (x, y, r): only inside that circle
    R = np.random.RandomState(seed); m = np.zeros((c.H, c.W), bool)
    for i in range(n):
        x, y, q, k = R.uniform(box[0], box[2]), R.uniform(box[1], box[3]), r * R.uniform(.35, 1) ** 1.3, R.rand()
        if k >= e and (near is None or np.hypot(x - near[0], y - near[1]) < near[2]): m |= c.disc(x, y, q)
    return m
def win(f): a, b = SPAN[f]; return 256 * a, 256 * b   # the part of a dash cell its loose bits may lie in

# ---------------------------------------------------------------- SPRAY: fat tag strokes, a second outline outside the first, runs, overspray
def sp_fill(c, m, S=None, R=16, w=3.2, rim=3):
    if not m.any(): return
    c.ink(m, w, rim, .6, 1.0); l = c.shade(m, R); y = c.noise(1.5, 5); g = c.noise(30, 6)
    c.paint(m, .6, 0.0); d = c.depth(m); up = -c.ny * .5 + (g - .5) * .5
    c.paint(m & (up + (y - .5) * .55 > .22), .6, 1.0); c.paint(m & (l < -.42), .3, 0.0)   # the fade from can to can is dots, not a blur
    c.paint(m & (l > .5) & (d > 2.6) & (d < 2.6 + R * .3) & (g > .42), 1.0)
def spray_dash(c, f):
    a, b = SPAN[f]; e = ER[f]; N = c.noise(26, 1, 16); m = np.zeros((c.H, c.W), bool); R = np.random.RandomState(3)
    for i, (y, w, k, s0) in enumerate([(40, 8, .8, .34), (84, 10, .92, .16), (60, 17, 1, 0)]):
        S, D = c.stroke(wave(10, 238 - 12 * i % 24, y, 5, 5, i * 2)); W = w * comet(S, max(a, s0), b * k, .45); t = np.abs(D) < W * (.86 + .28 * n1(S, i + 4, 9))
        if f < 4: hx = 10 + (228 - 12 * i % 24) * b * k; t |= c.poly([(hx - 14, y - w * 1.75), (hx + 12, y + 1), (hx - 14, y + w * 1.75), (hx - 5, y)])
        m |= t & (N > e)
    for x, L, w in [(70, 14, 2.4), (118, 24, 3), (160, 16, 2.6), (196, 28, 3)]:
        if (x / 256 > a) & (x / 256 < b) and 0 < f < 4: m |= drip(c, x, 74, 8 + L * min(1, .25 + f * .22), w * (1 - .1 * f))
    sp_fill(c, m, R=13); o = drops(c, 40, (win(f)[0], 14, win(f)[1], 112), 3.2, 8, .25 + .1 * f) & ~c.grow(m, 8); c.paint(o, .6, 1.0)
def spray_swipe(c, f):
    a, b = ARC[f]; N = c.noise(30, 1); m = np.zeros((c.H, c.W), bool)
    for k, w, s0 in [(.72, 8, .12), (1, 21, 0)]:
        S, D = c.stroke(swarc(k)); W = w * taper(S, max(a, s0), b, .6); m |= (np.abs(D) < W * (.88 + .24 * n1(S, 5, 8))) & (N > ER[f])
    if f in (1, 2, 3): p = swarc(1)[int(47 * min(1, b * .97))]; m |= c.poly([(p[0] + 17, p[1] - 20), (p[0] - 26, p[1] + (4 if f > 1 else 24)), (p[0] + 14, p[1] + 20), (p[0] + 6, p[1])])
    for x, y, L in [(214, 120, 26), (196, 138, 34), (166, 154, 22)]:
        if f > 1: m |= drip(c, x, y, L * min(1, .3 + .25 * f) * (1 if f < 5 else .8), 3)
    sp_fill(c, m, R=15); P = swarc(1)[int(24 * (ARC[f][0] + ARC[f][1]))]; o = drops(c, 46, (60, 6, 250, 186), 3.4, 9, .2 + .1 * f, (P[0], P[1], [44, 80, 110, 120, 110, 80][f])) & ~c.grow(m, 8); c.paint(o, .6, 1.0)
def spray_blast(c, f, sz=192):
    r = RAD[f] * sz * .46; cx, cy = sz / 2, sz * .6; N = c.noise(sz * .17, 1); R = np.random.RandomState(4); m = c.disc(cx, cy, r * .5, r * .42) if f < 3 else np.zeros((c.H, c.W), bool)
    for i in range(9):
        an = -pi / 2 + (i - 4) * .37 + R.uniform(-.1, .1); L = r * R.uniform(.78, 1.05) * (1 if i % 2 == 0 else .74); q = (cx + np.cos(an) * L, cy + np.sin(an) * L * .92); st = r * (0 if f < 3 else [.25, .45, .62][f - 3])
        L *= lop(an) * 1.25; q = (cx + np.cos(an) * L, cy + np.sin(an) * L * .92); st = min(st, L * .8)
        S, D = c.stroke([(cx + np.cos(an) * st, cy + np.sin(an) * st), (cx + np.cos(an + .1) * L * .6, cy + np.sin(an + .1) * L * .6), q], 60); m |= np.abs(D) < sz * .062 * np.where(S < 1, .55 + .45 * np.sin(np.clip(S, 0, 1) * pi * .9), 0)
        m |= c.disc(*q, sz * .05 * (1.15 - .1 * f))
    m &= N > ER[f] * .8
    for x, L in [(.32, .16), (.46, .26), (.6, .2), (.72, .12)]:
        if f > 0: m |= drip(c, x * sz, cy + r * .2, L * sz * min(1, .3 + .2 * f), sz * .014) & (N > ER[f] * .5)
    sp_fill(c, m, R=sz * .08, w=sz / 60, rim=sz / 66); o = drops(c, 60, (4, 4, sz - 4, sz * .8), sz * .02, 9, .15 + .12 * f, (cx, cy, r * 1.05)) & ~c.grow(m, sz / 24); c.paint(o, .6, 1.0)
def spray_hit(c, f):
    r = [30, 50, 56, 60][f]; m = c.poly(jag(64, 64, r * .42, r, 7, 5)) if f < 3 else np.zeros((c.H, c.W), bool)
    if f == 2: m &= ~c.disc(60, 66, 20)
    if f > 1: m |= drops(c, 16, (10, 10, 118, 118), 8, 6, .3 * (f - 1))
    sp_fill(c, m, R=10, w=2.6, rim=2.4)
def tongues(ph, n, L, spread, w):  # a jet: narrow at the mouth, swelling, then split into flicking tips of different length. -> [(path, half width at S)]
    o = []
    for i in range(n):
        u = np.linspace(0, 1, 40); k = (i - (n - 1) / 2) / max(1, (n - 1) / 2); l = L * (1 - .34 * abs(k)) * (.88 + .12 * np.sin(ph + i * 2.1)); o.append((np.c_[48 + k * spread * np.sin(u * pi * .62) ** 1.3 + 6 * u * np.sin(u * 7 - ph + i * 1.7), 3 + l * u], w * (1 - .3 * abs(k))))
    return o
def jetw(S, w): return w * np.where((S > 0) & (S < 1), (.42 + .9 * np.sin(np.clip(S * 1.05 + .06, 0, 1) * pi) ** 1.2) * np.clip((1 - S) * 2.2, 0, 1) ** .8, 0)
def spray_flame(c, f):
    ph = f * pi / 2; m = np.zeros((c.H, c.W), bool)
    for pts, w in tongues(ph, 3, 166, 30, 11): S, D = c.stroke(pts); m |= np.abs(D) < jetw(S, w)
    x, y = 48 + 6 * np.sin(7 - ph + 1.7), 160 + 8 * np.sin(ph + 2.1); m |= c.poly([(x - 14, y - 14), (x + 14, y - 14), (x, y + 14)])
    for i in range(2): z = (f / 4 + i / 2) % 1; m |= c.disc(48 + (20 if i else -24), 96 + 70 * z, 5.5 - 2 * z, 7 - 2 * z)
    sp_fill(c, m, R=10, w=2.6, rim=2.4)
CLOUD = [(-52, 16, 25), (-30, -10, 29), (2, -24, 33), (34, -8, 29), (56, 18, 22), (-22, 22, 30), (16, 20, 34), (44, 30, 19), (-46, 34, 17)]   # a wide low cloud: x, y, r
def cloud(c, f, s=1): w = c.w / 192; g, q = [(.74, .86), (1, 1), (1.16 if c.w > 150 else 1.0, .6)][f]; return [(c.w / 2 + x * g * w, 98 + y * g, r * q * s * (w if f == 2 else 1)) for x, y, r in CLOUD]
def puffs(c, f):  # the drifting cloud: whole, swollen, torn
    m = np.zeros((c.H, c.W), bool)
    for x, y, r in cloud(c, f): m |= c.disc(x, y, r)
    return m & (c.noise(34, 3) > (.3 if f == 2 else 0))
def spray_puff(c, f):
    m = puffs(c, f)
    for x, L in [(.38, 24), (.55, 36), (.68, 18)]: m |= drip(c, x * c.w, 126, L * (.6 + .2 * f), 3)
    sp_fill(c, m, R=20); c.paint(drops(c, 30, (6, 20, c.w - 6, 170), 3.5, 5, .3) & ~c.grow(m, 9), .6, 1.0)
def spray_chip(c, i):
    R = np.random.RandomState(i); k = i % 4
    if k == 0: m = c.disc(32, 26, 11, 12) | drip(c, 32, 26, 20, 4)
    elif k == 1: m = drops(c, 5, (14, 14, 50, 50), 11, i)
    elif k == 2: m = c.poly([(10, 26), (34, 26), (34, 15), (54, 32), (34, 49), (34, 38), (10, 38)])
    else: S, D = c.stroke(wave(12, 52, 32, 8, 5, i)); m = np.abs(D) < 6.5 * np.where((S > 0) & (S < 1), 1, 0)
    sp_fill(c, m, R=7, w=2.4, rim=2.2)

# ---------------------------------------------------------------- INK: one loaded brush. A black mass with a paper-white edge, bristle cuts, splatter
def ik(c, m, S, D, W, f, seed=1):  # one brush stroke: D across, W its half width
    with np.errstate(all='ignore'): u = np.where(W > .1, D / np.maximum(W, .1), 9)
    br = n1((u + 1) * 5, seed + 30) * .8 + n1((u + 1) * 13, seed + 31) * .4; dry = np.clip(S * 1.1 - .1, 0, 1) * .35 + ER[f] * 1.05
    k = (np.abs(u) < 1) & (br > dry * .95) & (br > .16); m |= k; return k, u, br
def ik_fill(c, m, cuts=(), w=2.4):
    if not m.any(): return
    c.paint(c.grow(m, w), 1.0, 0.0); c.paint(m, 0.0, 0.0)
    for k, v, mm in cuts: c.paint(k & c.grow(m, -.6), v, mm)
def ik_strokes(c, L, f):
    m = np.zeros((c.H, c.W), bool); cuts = []
    for i, (pts, wf) in enumerate(L): S, D = c.stroke(pts); W = wf(S); k, u, br = ik(c, m, S, D, W, f, i * 3); cuts += [(k & (br > .86), .6, 0.0), (k & (u < -.35) & (u > -.62) & (n1(S, i + 9, 7) > .3), .6, 0.0), (k & (u < -.44) & (u > -.53) & (n1(S, i + 9, 7) > .42), 1.0, 0.0)]
    return m, cuts
def flecks(c, n, box, r, seed, e=0, near=None, out=None):  # flung ink: pointed drops along their flight (out = the point they fly from, else along x), never round beads
    R = np.random.RandomState(seed); m = np.zeros((c.H, c.W), bool)
    for i in range(n):
        x, y, q, k, t = R.uniform(box[0], box[2]), R.uniform(box[1], box[3]), r * R.uniform(.35, 1) ** 1.3, R.rand(), R.uniform(-.25, .25)
        if k < e or (near is not None and np.hypot(x - near[0], y - near[1]) > near[2]): continue
        a = t + (np.arctan2(y - out[1], x - out[0]) if out else 0); u, v = (c.x - x) * np.cos(a) + (c.y - y) * np.sin(a), -(c.x - x) * np.sin(a) + (c.y - y) * np.cos(a); L = q * R.uniform(2.2, 3.8)
        if not (abs(np.cos(a)) * L + q + 3 < x < c.w - 3 - q - abs(np.cos(a)) * L and abs(np.sin(a)) * L + q + 3 < y < c.h - 3 - q - abs(np.sin(a)) * L): continue   # whole, or not at all: nothing is cut by its cell's edge
        g = np.clip((u + L) / (2 * L), 0, 1); m |= (np.abs(u) < L) & (np.abs(v) < q * .95 * g ** .8 * np.sqrt(np.clip((1 - g) * 5, 0, 1)))
    return m
def ink_dash(c, f):
    a, b = SPAN[f]; m, cu = ik_strokes(c, [(wave(8, 246, 62, 4, 3.4, .4), lambda S: 25 * comet(S, a, b, .55)), (wave(26, 214, 94, 3, 3, 1), lambda S: 8 * comet(S, a + .1, b, .7)), (wave(40, 224, 33, 3, 3, 2), lambda S: 6 * comet(S, a + .05, b * .95, .8))], f)
    m |= flecks(c, 24, (max(8, 250 * b - 90), 14, 250 * b, 116), 5, 4, .35 + .08 * f); m |= flecks(c, 9, (win(f)[0], 20, win(f)[1], 112), 3, 5, .3); ik_fill(c, m, cu, 2.4 if f < 3 else 1.6)
def ink_swipe(c, f):
    a, b = ARC[f]; m, cu = ik_strokes(c, [(swarc(1), lambda S: 27 * np.where((S >= a) & (S <= b), np.clip((S - a) * 9, 0, 1) ** .5 * np.clip((b - S) * 1.7 + .12, 0, 1) ** .7, 0)), (swarc(.7, 4), lambda S: 7 * taper(S, a + .1, b * .9))], f)
    p = swarc(1.06)[int(47 * b)]; m |= flecks(c, 22, (p[0] - 50, p[1] - 34, p[0] + 26, p[1] + 34), 6, 4, .3 + .08 * f); ik_fill(c, m, cu, 2.8 if f < 3 else 1.7)
def ink_blast(c, f, sz=192):
    r = RAD[f] * sz * .5; cx, cy = sz / 2, sz * .58; R = np.random.RandomState(8); L = []
    for i in range(11):
        an = i / 11 * 2 * pi + R.uniform(-.2, .2); q = r * R.uniform(.62, 1) * (.75 if np.sin(an) > .3 else 1); st = r * [0, 0, .05, .3, .48, .62][f]; q *= lop(an) * 1.2; w = sz * R.uniform(.05, .085); st = min(st, q * .7); bend = R.uniform(-.3, .3)
        L.append(([(cx + np.cos(an) * st, cy + np.sin(an) * st * .9), (cx + np.cos(an + bend * .5) * q * .6, cy + np.sin(an + bend * .5) * q * .55), (cx + np.cos(an + bend) * q, cy + np.sin(an + bend) * q * .9)], lambda S, w=w: w * np.where((S > 0) & (S < 1), (1 - S) ** .6 * 1.15, 0)))
    m, cu = ik_strokes(c, L, max(0, f - 1)); m = m if f > 3 else m | (c.disc(cx, cy, r * .36, r * .32) & (c.noise(12, 7) > (0 if f < 3 else .55)))
    if f < 3: s = c.poly(jag(cx, cy, r * .1, r * [.5, .46, .34][f], 6, 3)); cu = cu + [(c.grow(s, 3), .6, 0.0), (s, 1.0, 0.0)]
    m |= flecks(c, 40, (12, 12, sz - 12, sz - 14), sz * .034, 5, .3 + .06 * f, (cx, cy, r * .98), (cx, cy)); ik_fill(c, m, cu, sz / (74 if f < 4 else 110))
def ink_hit(c, f):
    r = [28, 54, 60, 62][f]; R = np.random.RandomState(1); L = []
    for an, k in [(-.55, 1), (pi - .5, .8), (1.1, .5), (-1.9, .55)]: st = r * [0, 0, .25, .5][f]; L.append(([(64 + np.cos(an) * st, 64 + np.sin(an) * st), (64 + np.cos(an) * r * k, 64 + np.sin(an) * r * k)], lambda S, k=k: 11 * k * np.where((S > 0) & (S < 1), (1 - S) ** .5, 0)))
    m, cu = ik_strokes(c, L, [0, 0, 3, 4][f]); s = c.poly(jag(64, 64, 6, r * .5, 5, 2)) if f < 2 else np.zeros_like(m); m |= c.grow(s, 4) | flecks(c, 18, (18, 18, 110, 110), 5, 4, .3 + .1 * f, None, (64, 64)); ik_fill(c, m, cu + [(c.grow(s, 2.4), .6, 0.0), (s, 1.0, 0.0)], 2.2)
def ink_flame(c, f):
    ph = f * pi / 2; T = tongues(ph, 5, 172, 34, 8.5); m, cu = ik_strokes(c, [(p, lambda S, w=w: jetw(S, w)) for p, w in T], 0); S, D = c.stroke(T[2][0])
    cu += [(np.abs(D) < 5 * np.clip(.66 - S, 0, 1) ** .5, .6, 0.0), (np.abs(D) < 2.4 * np.clip(.46 - S, 0, 1) ** .5, 1.0, 0.0)]; m |= flecks(c, 9, (18, 90, 78, 184), 4, 20 + f, .2); ik_fill(c, m, cu, 2)
def ink_puff(c, f):
    m = puffs(c, f) & (c.noise(9, 4) > [.18, .24, .42][f]); g = c.noise(26, 8); ik_fill(c, m | flecks(c, 18, (8, 16, c.w - 8, 178), 5, 3, .2), [(np.abs(g - .5) < .035, .6, 0.0), (np.abs(g - .72) < .02, 1.0, 0.0)], 2.6)
def ink_chip(c, i):
    R = np.random.RandomState(i)
    if i % 3 == 0: m, cu = ik_strokes(c, [(wave(8, 54, 32, 5, 3, i), lambda S: 9 * comet(S, 0, 1, .7))], 0)
    elif i % 3 == 1: m = flecks(c, 3, (22, 20, 42, 44), 8, i + 2) | flecks(c, 1, (32, 30, 34, 34), 13, i + 40); cu = [(m & (c.y < 30 + 3 * np.sin(c.x * .4)) & (c.depth(m) > 2.4), .6, 0.0)]
    else: m = c.poly(jag(32, 32, 6, 25, 6, i, wob=.9)) | flecks(c, 3, (14, 14, 50, 50), 5, i, 0, None, (32, 32)); cu = [(c.poly(jag(31, 31, 2, 12, 5, i, wob=.8)), .6, 0.0)]
    ik_fill(c, m, cu, 1.7)

# ---------------------------------------------------------------- PAPER: torn strips with a white torn edge, printed dots, comic bursts stacked in layers
def dots(c, k, p=7, ang=.5):  # a halftone screen, k = how full
    u, v = (c.x * np.cos(ang) + c.y * np.sin(ang)) / p, (-c.x * np.sin(ang) + c.y * np.cos(ang)) / p; return (u - np.floor(u) - .5) ** 2 + (v - np.floor(v) - .5) ** 2 < np.clip(k, 0, 1.2) * .34
def scrap(c, m, kind, p=7, edge=4, sh=3, gx=None):
    if not m.any(): return
    t = c.noise(3.2, 9); t2 = c.noise(9, 10); d = c.depth(m); s = np.roll(np.roll(m, int(sh * SS), 0), int(sh * .5 * SS), 1); c.paint(c.grow(s, 1.2), 0.0, 0.0); c.ink(m, 1.8)
    c.paint(m, 1.0, 0.0); i = m & (d > edge * (.25 + t * .9 + t2 * .5)); g = (gx if gx is not None else (c.y / c.h))
    if kind == 0: c.paint(i, .6, 0.0); c.paint(i & dots(c, g * 1.1, p), .3, 0.0)
    elif kind == 1: c.paint(i, .6, 1.0); c.paint(i & dots(c, 1.15 - g * 1.2, p), .6, 0.0)
    elif kind == 2: c.paint(i & dots(c, g, p), .6, 0.0)
    else: c.paint(i, .08, 0.0); c.paint(i & dots(c, .5 * g, p), .6, 0.0)
def strip(x0, x1, y0, y1, w0, w1, seed, n=9, bend=0):  # a torn strip, few hard corners
    R = np.random.RandomState(seed); u = np.linspace(0, 1, n); x = x0 + (x1 - x0) * u; y = y0 + (y1 - y0) * u + bend * np.sin(u * pi); w = (w0 + (w1 - w0) * u) * R.uniform(.72, 1.15, n)
    return [(x[i], y[i] - w[i]) for i in range(n)] + [(x1 + w1 * .9, (y1 + R.uniform(-3, 3)))] + [(x[i] + R.uniform(-5, 5), y[i] + w[i] * R.uniform(.8, 1.1)) for i in range(n - 1, -1, -1)]
def paper_dash(c, f):
    a, b = SPAN[f]; X = lambda s: 12 + 222 * s; N = c.noise(40, 1, 60)
    for i, (y, w, s0, s1, k) in enumerate([(40, 11, .1, .9, 3), (86, 12, .2, .94, 1), (62, 16, 0, 1, 0)]):
        A, B = max(a, s0), min(b, s1)
        if B - A < .08: continue
        m = c.poly(strip(X(A), X(B) - 8, y + 4 * np.sin(i), y, w * .22, w, 5 + i))
        if f > 2:  # it comes apart into strips, each piece keeps its place and sinks a little
            for q in range(1, 6): m &= ~c.grow(c.poly([(X(q / 6) - 1, 0), (X(q / 6) + 7, 60), (X(q / 6) - 3, 128), (X(q / 6) - 5, 128), (X(q / 6) + 5, 60), (X(q / 6) - 3, 0)]), 1 + 4 * (f - 3))
            m &= N > (f - 3) * .26
        scrap(c, m, k, 6, 3.4, 2, gx=c.x / c.w)
def paper_swipe(c, f):
    a, b = ARC[f]; N = c.noise(44, 1)
    for i, (k, w, k2) in enumerate([(1.02, 25, 3), (.93, 20, 1), (.84, 15, 0)]):
        n = 11; an = np.linspace(SW['a0'] + (SW['a1'] - SW['a0']) * a, SW['a0'] + (SW['a1'] - SW['a0']) * b, n); R = np.random.RandomState(i + 2); wd = w * (4 * np.linspace(.03, .97, n) * (1 - np.linspace(.03, .97, n))) ** .6
        o = [(SW['cx'] + (SW['rx'] * k + wd[j] * R.uniform(.5, 1.25)) * np.cos(an[j]), SW['cy'] + (SW['ry'] * k + wd[j] * R.uniform(.5, 1.25)) * np.sin(an[j])) for j in range(n)]; q = [(SW['cx'] + (SW['rx'] * k - wd[j] * R.uniform(.6, 1.1)) * np.cos(an[j]), SW['cy'] + (SW['ry'] * k - wd[j] * R.uniform(.6, 1.1)) * np.sin(an[j])) for j in range(n - 1, -1, -1)]
        m = c.poly(o + q)
        if f > 2: S, D = c.stroke(swarc(k)); m &= (np.abs((S * 8 + .06 * D * .2) % 1 - .5) < .47 - .07 * (f - 2)) & (N > (f - 3) * .28)
        scrap(c, m, k2, 7, 4, 2.4, gx=np.clip(c.y / 192, 0, 1))
def paper_blast(c, f, sz=192):
    r = RAD[f] * sz * .49; cx, cy = sz / 2, sz * .56; N = c.noise(sz * .2, 1); an = np.arctan2(c.y - cy, c.x - cx)
    for i, (k, k2, n) in enumerate([(1, 3, 11), (.8, 1, 10), (.6, 0, 9), (.36, 9, 8)]):
        kk = k * (1 if f else .9); m = c.poly([(cx + (x - cx) * g, cy + (y - cy) * g) for x, y in jag(cx, cy, r * kk * .56, r * kk, n, 5 + i, .92) for g in [min(1.06, float(lop(np.arctan2(y - cy, x - cx))) * 1.22)]])
        if f > 2: h = [.0, .34, .5][f - 3]; m &= ~c.poly(jag(cx + sz * .05, cy + sz * .08, r * (.2 + h * .5), r * (.36 + h * .62), 7, 21, .92, wob=.6)); m &= (np.abs(((an + i * .2) * 11 / 2 / pi) % 1 - .5) < .47 - .05 * (f - 2)) & (N > (f - 3) * .2)
        if k2 == 9:
            if f < 3: c.ink(m, 1.6); c.paint(m, 1.0, 0.0)
        else: scrap(c, m, k2, sz / 26, sz / 46, sz / 70, gx=np.clip(np.hypot(c.x - cx, c.y - cy) / r / kk, 0, 1))
def paper_hit(c, f):
    r = [34, 54, 58, 60][f]
    for i, (k, k2) in enumerate([(1, 3), (.78, 1), (.5, 9)]):
        m = c.poly(jag(64, 64, r * k * .5, r * k, 8, 4 + i))
        if f > 1: m &= ~c.disc(64, 64, r * [.34, .62][f - 2]) & (c.noise(20, 1) > .2 * (f - 1))
        if k2 == 9:
            if f < 2: c.ink(m, 1.6); c.paint(m, 1.0, 0.0)
        else: scrap(c, m, k2, 6, 3, 2)
def paper_flame(c, f):
    ph = f * pi / 2
    for i, (w, L, k) in enumerate([(23, 178, 3), (17, 138, 1), (11, 96, 0), (5, 56, 9)]):
        R = np.random.RandomState(i + 40 + f * 7); n = 8; u = np.linspace(0, 1, n); sway = 6 * u * np.sin(u * 5 - ph + i); wd = w * (1 - u) ** .75 * np.where(np.arange(n) % 2, 1.25, .8); y = 5 + L * u
        m = c.poly([(48 + sway[j] - wd[j] * R.uniform(.85, 1.1), y[j]) for j in range(n)] + [(48 + sway[j] + wd[j] * R.uniform(.85, 1.1), y[j]) for j in range(n - 1, -1, -1)])
        if k == 9: c.ink(m, 1.4); c.paint(m, 1.0, 0.0)
        else: scrap(c, m, k, 6, 3, 1.5, gx=np.clip(1 - c.y / L, 0, 1))
def paper_puff(c, f):
    for i, (x, y, r) in enumerate(cloud(c, f, 1.12)):
        m = c.poly(jag(x, y, r * .82, r * 1.1, 7, i + 3, wob=.16)); scrap(c, m, [2, 0, 2, 1, 2, 0, 2, 1, 2][i], 8, 4, 3)
def paper_chip(c, i):
    R = np.random.RandomState(i + 50); n = R.randint(4, 7); a = np.sort(R.uniform(0, 2 * pi, n)) if i % 2 else np.arange(n) * 2 * pi / n; m = c.poly([(32 + np.cos(q) * R.uniform(13, 25), 32 + np.sin(q) * R.uniform(9, 20)) for q in a]); scrap(c, m, i % 4, 6, 3, 1.5)

# ---------------------------------------------------------------- GLITCH: a picture that breaks: square blocks on a grid, slices pushed sideways, bars
def gl(c, fld, seed, q=8, slip=0):  # fld: 0..1 how solid (a field over the cell) -> blocks
    gw, gh = c.w // q, c.h // q; F = cv2.resize(fld.astype(np.float32), (gw, gh), interpolation=cv2.INTER_AREA); R = np.random.RandomState(seed); r = R.rand(gh, gw); rr = np.random.RandomState(5).rand(gh, gw)
    on = F + (r - .5) * .34 > .5
    if slip:
        for y in range(gh):
            if R.rand() < .42: s = R.randint(-slip, slip + 1); on[y] = np.roll(on[y], s); F[y] = np.roll(F[y], s)
    run = np.random.RandomState(9).rand(gh, gw // 3 + 1).repeat(3, 1)[:, :gw]   # colours come in short bars, not confetti
    V = np.where(F > .93, 1.0, .6); M = np.where(run > .66, 1.0, 0.0); V = np.where((run < .14) & (F < .93), .3, V); V = np.where((rr > .95), 1.0, V)
    big = lambda a: cv2.resize(a.astype(np.float32), (c.W, c.H), interpolation=cv2.INTER_NEAREST); m = big(on) > .5
    if not m.any(): return
    k = np.ones((int(2 * 3 * SS) + 1,) * 2, np.uint8); c.paint(cv2.dilate(m.astype(np.uint8), k) > 0, 0.0, 0.0); c.paint(m, big(V), big(M)); c.paint(m & ((c.y % q) > q - 1.7) & (big(V) < .95), .3)   # square outline, a scan line in every row
def bars(c, L, v, m):
    for x, y, w, h in L: r = (c.x > x) & (c.x < x + w) & (c.y > y) & (c.y < y + h); c.paint((c.x > x - 2.5) & (c.x < x + w + 2.5) & (c.y > y - 2.5) & (c.y < y + h + 2.5), 0.0, 0.0); c.paint(r, v, m)
def rows(c, seed, n, box, q=8, e=0):
    R = np.random.RandomState(seed); return [(box[0] + q * R.randint(0, max(1, (box[2] - box[0]) // q)), box[1] + q * R.randint(0, max(1, (box[3] - box[1]) // q)), q * R.randint(2, 7), q / 2 if R.rand() < .6 else q) for _ in range(n) if R.rand() > e]
def fade(d, w): return np.clip(1.05 - np.abs(d) / np.maximum(w, .01) * .62, 0, 1)
def glitch_dash(c, f):
    a, b = SPAN[f]; F = np.zeros((c.H, c.W))
    for i, (y, w, s0, s1) in enumerate([(62, 24, 0, 1), (32, 9, .3, .85), (94, 10, .16, .92)]): S, D = c.stroke([(8, y), (244, y)]); F = np.maximum(F, fade(D, w * comet(S, max(a, s0), b * s1, .35)))
    bars(c, [r for r in rows(c, 3, 9, (8, 16, 210, 112), 8, .1 * f) if a * 256 - 20 < r[0] < b * 256 - 20], .6, 1.0); gl(c, F * (1 - ER[f] * .62), f + 1, 8, [0, 1, 2, 3, 5, 6][f])
def glitch_swipe(c, f):
    a, b = ARC[f]; S, D = c.stroke(swarc(.96)); F = fade(D, 28 * taper(S, a, b, .45)); S2, D2 = c.stroke(swarc(.62)); F = np.maximum(F, .9 * fade(D2, 9 * taper(S2, a + .15, b * .9)))
    bars(c, rows(c, 4, 11, (110, 16, 226, 176), 8, .12 * f + (.5 if f < 1 else 0)), .6, 1.0); gl(c, F * (1 - ER[f] * .6), f + 11, 8, [0, 1, 1, 3, 5, 7][f])
def glitch_blast(c, f, sz=192):
    q = 8; r = RAD[f] * sz * .46; cx, cy = sz / 2, sz * .56; X, Y = np.abs(c.x - cx), np.abs(c.y - cy); F = np.zeros((c.H, c.W)); R = np.random.RandomState(2)
    for i in range(12): an = i / 12 * 2 * pi; L = r * R.uniform(.75, 1) * float(lop(an)) * 1.2; S, D = c.stroke([(cx, cy), (cx + np.cos(an) * L, cy + np.sin(an) * L * .9)], 40); F = np.maximum(F, fade(D, sz * .085 * np.where((S > [0, 0, 0, .3, .5, .64][f]) & (S < 1), 1.1 - .7 * S, 0)))
    if f < 3: F = np.maximum(F, np.clip(1.5 - np.maximum(X, Y * 1.15) / (r * .42), 0, 1))
    bars(c, [q for q in rows(c, 6, 22, (8, 16, sz - 48, sz - 16), 8, .1 + .08 * f) if np.hypot(q[0] + q[2] / 2 - cx, q[1] - cy) < r], .6, 1.0); gl(c, F * (1 - ER[f] * .5), f + 21, q, [0, 1, 2, 3, 4, 6][f])
def glitch_hit(c, f):
    r = [30, 50, 56, 60][f]; X, Y = np.abs(c.x - 64), np.abs(c.y - 64); F = np.maximum(fade(Y, 9 * (X < r) * (X > r * [0, 0, .4, .65][f])), fade(X, 9 * (Y < r * .85) * (Y > r * [0, 0, .4, .65][f]))); F = np.maximum(F, np.clip(1.6 - np.maximum(X, Y) / (r * .4), 0, 1) * (f < 2)); bars(c, rows(c, 8 + f, 7, (8, 16, 92, 112), 8, .1), .6, 1.0); gl(c, F, 31 + f, 8, [0, 1, 3, 4][f])
def glitch_flame(c, f):
    S, D = c.stroke([(48, 4), (48, 178)]); L = [.86, 1, .8, .94][f]; gl(c, fade(D, 27 * np.where(S < L, np.clip(1.04 - S / L, 0, 1) ** .6, 0)), 41 + f, 8, 1); bars(c, rows(c, 50 + f, 5, (16, 80, 64, 180), 8), .6, 1.0)
def glitch_puff(c, f): m = puffs(c, f); gl(c, np.clip(c.depth(m) / 16 + .32, 0, .9) * m, 61 + f, 16 if f < 2 else 8, [1, 1, 3][f]); bars(c, rows(c, 60 + f, 6, (8, 24, c.w - 60, 168), 8), .6, 1.0)
def glitch_chip(c, i): R = np.random.RandomState(i + 3); q = [8, 12, 16][i % 3]; bars(c, [(16 + q * R.randint(0, 2), 16 + q * j, q * R.randint(1, 3), q - 3) for j in range(R.randint(1, 3))], [.6, 1.0, .6][i % 3], [0.0, 0.0, 1.0][i % 3])

# ---------------------------------------------------------------- EMBER: heavy smoke scrolls, fire inside them
def smoke(c, B, hot, w=2.6, fire=None):  # B: (x, y, r) back to front. Every ball is drawn whole, its underside lit by the fire, a curl line in it
    U = np.zeros((c.H, c.W), bool)
    for x, y, r in B: U |= c.disc(x, y, r)
    if fire is not None: U |= fire
    if not U.any(): return
    c.ink(U, w + .8, 1.4, .6, 0.0)
    if fire is not None and fire.any(): d = c.depth(fire); c.paint(fire, .6, 0.0); c.paint(fire & (d > 3), .6, 1.0); c.paint(fire & (d > 7), 1.0)
    for i, (x, y, r) in enumerate(B):
        m = c.disc(x, y, r); dx, dy = (c.x - x) / r, (c.y - y) / r; c.paint(c.disc(x, y, r + w * .8) & (dy < .1 + .5 * np.abs(dx) * (i % 2)), 0.0, 0.0); c.paint(m, .17 + .05 * (i % 3 == 0), 0.0);  # only the top of a ball has a line: the balls run together into one cloud
        lt = dx * hot[0] + dy * hot[1]
        c.paint(m & (lt + (c.noise(5, 3) - .5) * .25 > .5), .36, 0.0); c.paint(m & (lt > .76), .6, 0.0); c.paint(m & (lt > .9), .6, 1.0)
        a = np.arctan2(dy, dx) + i * 1.3; q = np.hypot(dx, dy); c.paint(m & (i % 3 == 0) & (np.abs(q - (.22 + .1 * ((a % (2 * pi))))) < .055) & ((a % (2 * pi)) < 4.4), 0.0, 0.0); c.paint(m & (q > .7) & (q < .82) & (dy < -.25) & (dx < .35), .36, 0.0)
def tongue(c, pts, w): S, D = c.stroke(pts, 60); return np.abs(D) < w * np.where((S > 0) & (S < 1), (1 - S) ** .8 * (1 + .2 * np.sin(S * 14)), 0)
def ember_dash(c, f):
    a, b = SPAN[f]; F = np.zeros((c.H, c.W), bool); R = np.random.RandomState(5); B = []
    if f < 5: S, D = c.stroke(wave(8, 246, 64, 5, 4, 0)); F |= np.abs(D) < 13 * comet(S, a, b, .6) * (1 + .5 * (n1(S, 3, 16) - .5)) * (1 if f < 3 else .6)
    for y, s0, l in [(42, .25, .5), (88, .34, .55), (30, .55, .3)]:
        s0 = max(s0, a)
        if f < 4 and b > s0 + .1: F |= tongue(c, [(min(b, .95) * 236, 62), ((s0 + .25) * 236, (62 + y) / 2), (s0 * 236, y)], 9)
    for i in range(15):
        u = i / 14
        if a - .02 <= u <= b - .06: g = [.4, .75, 1, 1.12, 1.05, .8][f] * (1 - .25 * u); y = 66 + 22 * np.sin(i * 2.2) - 3 * f; r = R.uniform(9, 17) * g; B.append((18 + 212 * u, y, r))
    B = [q for i, q in enumerate(B) if not (f == 4 and i % 4 == 0 or f == 5 and i % 2)]; smoke(c, B, (.55, .8), 2.2, F); em(c, 17, (win(f)[0], 10, win(f)[1], 112), 4, .2 + .1 * f)
def em(c, n, box, seed, e, r=3.4):  # flakes: small bright diamonds
    R = np.random.RandomState(seed); m = np.zeros((c.H, c.W), bool)
    for i in range(n): x, y, q, k = R.uniform(box[0], box[2]), R.uniform(box[1], box[3]), r * R.uniform(.5, 1), R.rand(); m |= (np.abs(c.x - x) / q + np.abs(c.y - y) / (q * 1.6) < 1) if k > e else False
    m &= c.A < .5; c.ink(m, 1.4); c.paint(m, .6, 1.0); c.paint(c.grow(m, -1), 1.0)
def ember_swipe(c, f):
    a, b = ARC[f]; S, D = c.stroke(swarc(1.0)); W = 21 * taper(S, a, b, .6); F = (D > -W * .9) & (D < W * (1 + .7 * n1(S, 2, 20))) & (W > 1) if f < 5 else np.zeros((c.H, c.W), bool); F = F & (c.noise(24, 1) > ER[f] * .9)
    P = swarc(.86); R = np.random.RandomState(4); B = []
    for i in range(15):
        u = .04 + .92 * i / 14
        if a <= u <= b: p = P[int(u * 47)]; B.append((p[0] + R.uniform(-5, 5) - 2.5 * f, p[1] + R.uniform(-4, 4), (7 + 12 * np.sin(u * pi)) * [.7, .85, 1, 1.1, 1, .8][f] * R.uniform(.8, 1.1)))
    B = [q for i, q in enumerate(B) if not (f == 4 and i % 4 == 1 or f == 5 and i % 2)]; smoke(c, B, (.9, .3), 2.4, F); em(c, 20, (110, 6, 252, 186), 6, .15 + .1 * f, 4)
def ember_blast(c, f, sz=192):
    r = RAD[f] * sz * .44; cx, cy = sz / 2, sz * .58; F = np.zeros((c.H, c.W), bool); R = np.random.RandomState(3); B = []
    if f < 4: F |= c.poly(jag(cx, cy, r * .55, r * [1.15, 1.1, 1.02, .9][f], 9, 5, .95))
    if f == 3: F &= c.noise(20, 1) > .4
    n = [3, 7, 11, 13, 12, 9][f]
    for i in range(n): an = i * 2.4 + 1; q = r * [.5, .62, .78, .84, .9, .94][f] * np.sqrt((i + .4) / n) * float(lop(an)) * 1.25; B.append((cx + np.cos(an) * q, cy + np.sin(an) * q * .86 - sz * .02 * f, sz * R.uniform(.075, .125) * [.8, 1, 1.12, 1.15, .95, .62][f]))
    B.sort(key=lambda b: b[1]); smoke(c, B, (0, .95), sz / 74, F); em(c, [8, 18, 26, 26, 24, 18][f], (cx - r, max(6, cy - r), cx + r, cy + r * .5), 7, .1 + .08 * f, sz / 46)
def ember_hit(c, f):
    r = [30, 52, 56, 58][f]; F = c.poly(jag(64, 64, r * .4, r, 8, 6)) if f < 3 else np.zeros((c.H, c.W), bool)
    if f == 2: F &= ~c.disc(64, 64, 24)
    B = [(64 + np.cos(i * 2.1) * r * .55, 64 + np.sin(i * 2.1) * r * .5, [0, 10, 13, 11][f] * (1 if i % 2 else .7)) for i in range(6)] if f else []; smoke(c, B, (.3, .85), 2, F); em(c, 14, (8, 8, 120, 120), f + 2, .2 + .1 * f)
def ember_flame(c, f):
    ph = f * pi / 2; y = np.linspace(3, 172 + 8 * np.sin(ph), 40); u = y / 176; S, D = c.stroke(np.c_[48 + 8 * u * np.sin(u * 5 - ph), y]); F = np.abs(D) < 17 * np.where((S > 0) & (S < 1), np.clip(1 - S, 0, 1) ** .75 * (1 + .25 * np.sin(S * 16 - ph * 2)), 0)
    for s in (-1, 1): F |= tongue(c, [(48 + s * 6, 20), (48 + s * (20 + 3 * np.sin(ph + s)), 62), (48 + s * (14 + 5 * np.cos(ph)), 112 + 10 * np.sin(ph + s * 2))], 8)
    B = [(48 + (15 + 6 * (i % 2)) * (1 if i % 2 else -1) * (.9 + .2 * np.sin(ph + i)), 62 + 21 * i + 5.2 * f, 5.5 + 1.5 * (i % 3)) for i in range(5)]; smoke(c, B, (0, -.9), 1.8, F); em(c, 7, (18, 60, 78, 186), 30 + f, .1, 3)
def ember_puff(c, f):
    w = c.w; B = cloud(c, f, .95); B.sort(key=lambda b: b[1]); smoke(c, B, (.2, .95), 2.8); em(c, 10, (10, 20, w - 10, 170), 3, .2, 4)
def ember_chip(c, i):
    if i % 3 == 2: smoke(c, [(26, 34, 11), (38, 30, 13)], (.3, .9), 2)
    else: a = i * .7; F = tongue(c, [(32 + 14 * np.cos(a), 44), (32, 32), (32 - 12 * np.cos(a), 12)], 9 + i % 4) if i % 3 == 0 else c.poly([(32, 14 + i % 5), (43, 32), (32, 52 - i % 5), (22, 33)]); c.ink(F, 2.2); c.paint(F, .6, 0.0); c.paint(c.grow(F, -2.4), .6, 1.0); c.paint(c.grow(F, -5), 1.0)

# ---------------------------------------------------------------- CHROME: poured metal: ribbons, necks and beads, a hard sky-and-ground reflection
def metal(c, m, R=16, w=2.6):
    if not m.any(): return
    c.ink(m, w); c.shade(m, R, soft=1.6); u = np.clip(.5 + .62 * c.ny + .14 * c.nx + .05 * np.sin(c.x * .09 + c.y * .05), 0, 1); d = c.depth(m)
    X = [0, .1, .2, .34, .42, .47, .5, .56, .6, .72, .84, .93, 1]; Y = [.62, .95, 1, .82, .95, .7, .03, .03, .3, .42, .62, .88, .55]; Mx = [1, .3, 0, 0, 0, 0, 0, 0, .0, .0, .4, 1, 1]
    c.paint(m, np.interp(u, X, Y), np.interp(u, X, Mx)); c.paint(m & (d < 1.1), .3, 0.0)
def meta(c, L, thr=1.0):  # balls that melt into each other
    F = np.zeros((c.H, c.W), np.float32)
    for x, y, r in L: F += (r * r / np.maximum((c.x - x) ** 2 + (c.y - y) ** 2, 1)) ** 1.5
    return F > thr
def chrome_dash(c, f):
    a, b = SPAN[f]; R = np.random.RandomState(2); L = []
    for y, w, s0, s1 in [(60, 13, 0, 1), (36, 5, .3, .86), (88, 6.5, .18, .93)]:
        for i in range(100):
            u = i / 99; A, Bb = max(a, s0), b * s1
            if A < u < Bb: k = (u - A) / (Bb - A); beads = .5 + .5 * np.sin(u * 30 + y); q = w * (.32 + .68 * k ** .6) * (1 - ER[f] * 1.12 * (1 - beads)); L.append((14 + 222 * u, y + 5 * np.sin(u * 6 + y), max(.1, q * .52)))
    metal(c, meta(c, L, 1.15), 11); metal(c, drops(c, 9, (10, 14, 244, 114), 5, 6, .3) & (c.A < .5), 5, 2)
def chrome_swipe(c, f):
    a, b = ARC[f]; L = []
    for k, w, o in [(1, 22, 0), (.7, 6, .12)]:
        P = swarc(k)
        for i in range(150):
            u = i / 149
            if a + o < u < b: z = (u - a) / (b - a + 1e-3); beads = .5 + .5 * np.sin(u * 27 + k * 9); q = w * (4 * z * (1 - z)) ** .6 * (1 - ER[f] * 1.15 * (1 - beads)); L.append((np.interp(u * 47, np.arange(48), P[:, 0]), np.interp(u * 47, np.arange(48), P[:, 1]), max(.1, q * .5)))
    metal(c, meta(c, L, 1.5), 17, 3); metal(c, drops(c, 10, (120, 8, 250, 186), 7, 7, .25) & (c.A < .5), 6, 2)
def chrome_blast(c, f, sz=192):
    r = RAD[f] * sz * .46; cx, cy = sz / 2, sz * .58; R = np.random.RandomState(6); L = [(cx, cy, r * [.62, .5, .4, .1, 0.01, 0.01][f])]
    for i in range(10):
        an = -pi / 2 + (i - 4.5) * .5 + R.uniform(-.1, .1); q = r * R.uniform(.8, 1.03) * float(lop(an)) * 1.2; hd = sz * R.uniform(.04, .07)
        for j in range(30): u = (j + 1) / 30; st = [0, 0, .1, .35, .55, .72][f] + (i % 3 - 1) * .12 * (f > 2); L += [(cx + np.cos(an) * q * u, cy + np.sin(an) * q * u * .92 + sz * .03 * u * u * f, (hd if j == 29 else sz * .023 * (1.3 - .8 * u)))] if u > st else []
    metal(c, meta(c, L, 1.25), sz * .085, sz / 66)
def chrome_hit(c, f):
    r = [26, 44, 48, 50][f]; L = [(64, 64, [18, 15, 4, .1][f])]
    for i in range(7): an = i * .9 + .3; L += [(64 + np.cos(an) * r * u * HK[i], 64 + np.sin(an) * r * u * HK[i], (7 * (1.2 - u) if u < 1 else 6) * (.65 + .5 * HK[i])) for u in np.linspace([.1, .1, .5, .9][f], 1, 6)]
    metal(c, meta(c, L, 1.3), 9, 2.2)
def chrome_flame(c, f):
    ph = f * pi / 2; L = [(48 + 7 * u * np.sin(u * 6 - ph), 8 + 150 * u, 17 * (1 - u) ** .5 * (.72 + .34 * np.sin(u * 13 - ph))) for u in np.linspace(0, 1, 34)]; L = [(x, y, max(.1, r * .72)) for x, y, r in L]
    for i in range(3): z = ((f / 4 + i / 3) % 1); L.append((48 + 13 * np.sin(i * 2.2 + 1), 100 + 78 * z, 6.5 * (1 - .5 * z)))
    metal(c, meta(c, L, 1.25), 12, 2.4)
def chrome_puff(c, f):
    metal(c, meta(c, [(x, y, r * (.5 if f < 2 else .62)) for x, y, r in cloud(c, f)], 1.6), 18, 2.8)
def chrome_chip(c, i): R = np.random.RandomState(i); k = i % 3; metal(c, c.disc(32, 32, 12 + i % 5, 11 + i % 4) if k == 0 else meta(c, [(14 + 30 * u, 32 + 3 * np.sin(u * 5 + i), 3 + 7 * u) for u in np.linspace(0, 1, 9)], 1.4) if k == 1 else meta(c, [(20, 36, 9), (34, 28, 6), (47, 34, 7)], 1.1), 11, 2.2)

# ---------------------------------------------------------------- JUNK: melted candy: slime with strings and holes, glaze, sprinkles, fizz
def goo(c, m, R=14, w=3, sprk=1, seed=1):
    if not m.any(): return
    c.ink(m, w); l = c.shade(m, R, -.4, -.9); d = c.depth(m); g = c.noise(24, 2); c.paint(m, .6, 0.0); c.paint(m & (l < -.38), .3, 0.0)
    gz = m & (-c.ny * .9 + (g - .5) * .7 > .12) & (d > 1.6); c.paint(c.grow(gz, 1.1) & m, 0.12, 0.0); c.paint(gz, .6, 1.0)
    q = np.random.RandomState(seed)
    for _ in range(int(c.w * c.h / 700 * sprk)):
        x, y, a = q.uniform(4, c.w - 4), q.uniform(4, c.h - 4), q.uniform(0, pi); dx, dy = np.cos(a) * 3.4, np.sin(a) * 3.4; im = np.zeros((c.H, c.W), np.uint8); p, r = (int((x - dx) * SS), int((y - dy) * SS)), (int((x + dx) * SS), int((y + dy) * SS)); cv2.line(im, p, r, 1, int(5.4 * SS)); o = im > 0
        if (o & ~(m & (d > 1))).any(): continue
        cv2.line(im, p, r, 2, int(3 * SS)); c.paint(o, 0.1, 0.0); k = q.randint(0, 3); c.paint(im == 2, [1.0, .6, .6][k], [0.0, 0.0, 1.0][k])
    c.paint(m & (l > .62) & (d > 2) & (d < R * .55), 1.0)
def fizz(c, n, box, r, seed, e):
    R = np.random.RandomState(seed)
    for i in range(n):
        x, y, q, k = R.uniform(box[0], box[2]), R.uniform(box[1], box[3]), r * R.uniform(.4, 1), R.rand()
        if k < e: continue
        m = c.disc(x, y, q) & (c.A < .5); c.ink(m, 1.6); c.paint(m, .6, 1.0); c.paint(m & c.disc(x, y, q * .66), .3, 1.0); c.paint(m & c.disc(x - q * .3, y - q * .35, q * .3), 1.0)
def junk_dash(c, f):
    a, b = SPAN[f]; L = []; m = np.zeros((c.H, c.W), bool)
    for i in range(46):
        u = i / 45
        if a < u < b: k = (u - a) / (b - a); L.append((14 + 224 * u, 52 + 3 * np.sin(u * 8), max(.1, 12 * (.35 + .65 * k ** .7) * (1 - ER[f] * .9 * (.5 + .5 * np.sin(u * 25))))))
    m = meta(c, L, 1.5)
    for x, dl, w in [(46, 20, 3), (84, 34, 4), (112, 22, 3), (146, 42, 4.6), (178, 26, 3.6), (208, 38, 4.4)]:
        if a * 236 + 10 < x < b * 226 + 6: m |= drip(c, x, 52, 10 + dl * min(1, .3 + .22 * f), w * (1 - .06 * f))
    m &= ~drops(c, 8, (40, 44, 220, 62), 4, 4, .3) | (f < 2); goo(c, m, 12); fizz(c, 14, (win(f)[0], 8, win(f)[1], 40), 6, 5, .15 + .1 * f)
def junk_swipe(c, f):
    a, b = ARC[f]; P = swarc(1); L = []
    for i in range(60):
        u = i / 59
        if a < u < b: z = (u - a) / (b - a + 1e-3); q = 24 * (4 * z * (1 - z)) ** .5 * (1 - ER[f] * .95 * (.5 + .5 * np.sin(u * 24))); L.append((np.interp(u * 47, np.arange(48), P[:, 0]), np.interp(u * 47, np.arange(48), P[:, 1]), max(.1, q * .5)))
    m = meta(c, L, 1.5)
    if f > 1:  # strings hang across the inside of the bow
        for i, (u, v, w) in enumerate([(.2, .5, 3), (.32, .66, 4), (.5, .84, 3)]): p, q = P[int(u * 47)], P[int(v * 47)]; z = np.linspace(0, 1, 24)[:, None]; S, D = c.stroke((1 - z) ** 2 * p + 2 * z * (1 - z) * np.array([(p[0] + q[0]) / 2 - 50, (p[1] + q[1]) / 2 + 16]) + z * z * q); m |= np.abs(D) < w * (.45 + 1.4 * (S - .5) ** 2 * 2) if f < 4 or i == 1 else False
        for x, y, dl in [(210, 130, 20), (186, 146, 30), (150, 162, 18)]: m |= drip(c, x, y, dl * min(1, .3 + .2 * f), 4) if f < 5 else c.disc(x, y + dl, 6, 8)
    goo(c, m, 16, 3.2, 1, 3); fizz(c, 14, (110, 8, 248, 180), 7, 8, .15 + .1 * f)
def junk_blast(c, f, sz=192):
    r = RAD[f] * sz * .46; cx, cy = sz / 2, sz * .62; R = np.random.RandomState(9); L = [(cx, cy, r * [.6, .52, .46, .2, .01, .01][f]), (cx, cy + r * .1, r * [.5, .5, .5, .3, .01, .01][f])]
    for i in range(9):
        an = -pi / 2 + (i - 4) * .42 + R.uniform(-.08, .08); q = r * R.uniform(.82, 1) * float(lop(an)) * 1.15; hd = sz * R.uniform(.055, .085); st = [0, 0, 0, .3, .5, .7][f] + (i % 3 - 1) * .14 * (f > 2)
        for j in range(10): u = (j + 1) / 10; L += [(cx + np.cos(an) * q * u, cy + np.sin(an) * q * u + sz * .035 * f * u * u * .7, hd * [1, 1, 1, .95, .85, .62][f] if j == 9 else sz * .036)] if u > st else []
    m = meta(c, L, 1.35)
    if f in (2, 3): m &= ~drops(c, 9, (sz * .25, sz * .3, sz * .75, sz * .7), sz * .05, 3, .25)
    for x, dl in [(.3, .13), (.44, .2), (.62, .16), (.76, .1)]: m |= drip(c, x * sz, cy + r * .3, dl * sz * min(1, .4 + .2 * f), sz * .02) if f < 4 else False
    goo(c, m, sz * .08, sz / 62, 1, 5); fizz(c, 18, (8, 6, sz - 8, sz * .7), sz * .036, 7, .1 + .1 * f)
def junk_hit(c, f):
    r = [26, 44, 47, 48][f]; L = [(64, 64, [18, 17, 8, .1][f])] + [(64 + np.cos(i * .9) * r * u * HK[i], 64 + np.sin(i * .9) * r * u * HK[i], (7.5 if u == 1 else 6) * (.7 + .4 * HK[i])) for i in range(7) for u in np.linspace([.2, .2, .6, 1][f], 1, 5)]; goo(c, meta(c, L, 1.5), 9, 2.4, .7); fizz(c, 7, (10, 10, 118, 118), 7, 3, .2)
def junk_flame(c, f):
    ph = f * pi / 2; L = [(48 + 6 * u * np.sin(u * 5 - ph), 8 + 146 * u, max(.1, 10.5 * (1 - u) ** .5 * (.85 + .25 * np.sin(u * 12 - ph)))) for u in np.linspace(0, 1, 34)]; m = meta(c, L, 1.4)
    for i, (x, dl) in enumerate([(32, 60), (62, 78), (42, 118)]): m |= drip(c, x, 14, dl + 12 * np.sin(ph + i * 2), 4.4)
    goo(c, m, 11, 2.6, .8, 4); [fizz(c, 1, (24 + 16 * i, 110 + 70 * ((f / 4 + i * .37) % 1), 26 + 16 * i, 112 + 70 * ((f / 4 + i * .37) % 1)), 6, i, 0) for i in range(4)]
def junk_puff(c, f):
    B = cloud(c, f, .9) + [(x * .5 + c.w * .25, y - 8, r * .5) for x, y, r in cloud(c, f)[:5]]
    for i, (x, y, r) in enumerate(B): m = c.disc(x, y, r); c.ink(m, 2.8); c.paint(m, .6, float(i % 3 == 0)); c.paint(m & ~c.disc(x - r * .16, y - r * .2, r * .86), .34, float(i % 3 == 0)); c.paint(c.disc(x - r * .38, y - r * .42, r * .2, r * .15) | c.disc(x - r * .1, y - r * .62, r * .08), 1.0)
def junk_chip(c, i):
    k = i % 4; R = np.random.RandomState(i)
    if k == 0: a = R.uniform(0, pi); S, D = c.stroke([(32 - 15 * np.cos(a), 32 - 15 * np.sin(a)), (32 + 15 * np.cos(a), 32 + 15 * np.sin(a))], 30); m = np.abs(D) < 6; c.ink(m, 2.4); c.paint(m, .6, float(i % 8 == 0)); c.paint(m & (D > 1) & (D < 3.4), 1.0)
    elif k == 1: fizz(c, 1, (32, 32, 33, 33), 17, i, 0)
    elif k == 2: goo(c, c.disc(32, 24, 11) | drip(c, 32, 24, 18, 4.5), 9, 2.4, .5)
    else: m = c.disc(32, 32, 17, 16) & ~c.disc(32, 32, 5.5); goo(c, m, 6, 2.6, 2.4, i)

# ---------------------------------------------------------------- SAW: teeth and needles: hard metal, long sparks
def ndl(c, L):  # needles (x0, y0, x1, y1, w): a long four-point spark, white in the middle
    U = np.zeros((c.H, c.W), bool); I = U.copy()
    for x0, y0, x1, y1, w in L: dx, dy = x1 - x0, y1 - y0; q = max(1e-3, np.hypot(dx, dy)); nx, ny = -dy / q * w, dx / q * w; mx, my = x0 + dx * .62, y0 + dy * .62; U |= c.poly([(x0, y0), (mx + nx, my + ny), (x1, y1), (mx - nx, my - ny)]); I |= c.poly([(x0 + dx * .3, y0 + dy * .3), (mx + nx * .5, my + ny * .5), (x0 + dx * .94, y0 + dy * .94), (mx - nx * .5, my - ny * .5)])
    return U, I
def spk(c, L, w=2): U, I = ndl(c, L); c.ink(U, w); c.paint(U, .6, 1.0); c.paint(I & U, 1.0)
def blade(c, m, w=2.8, R=9):  # a steel shape: a bright cut edge, a dark bevel, scratches
    if not m.any(): return
    c.ink(m, w); d = c.depth(m); c.paint(m, .6, 0.0); c.paint(m & (d < 2.4), 1.0, 0.0); c.paint(m & (d > R), .34, 0.0); s = c.noise(40, 5, 2.2); c.paint(m & (d > 3.4) & (s > .74), .3, 0.0); c.paint(m & (d > 3.4) & (s < .2), .85, 0.0)
def saw_dash(c, f):
    a, b = SPAN[f]; X = lambda s: 10 + 228 * s; R = np.random.RandomState(7); L = []
    for i in range(15):
        y = 18 + 92 * R.rand(); s0, l = R.uniform(0, .6), R.uniform(.25, .5); A, B = max(s0, a), min(s0 + l, b); L += [(X(A), 62 + (y - 62) * 1.05, X(B), 62 + (y - 62) * .72, R.uniform(1.6, 3.4) * (1 - .1 * f))] if B - A > .07 and R.rand() > .11 * f else []
    spk(c, L, 1.8); m = np.zeros((c.H, c.W), bool); n = 9
    for i in range(n):  # the teeth lean the way she goes
        u0, u1 = i / n, (i + 1) / n
        if u0 >= a - .02 and u1 <= b + .02 and not (f == 4 and i % 3 == 1 or f == 5 and i % 2): h = 7 + 21 * (i + 1) / n; k = -4 * (f > 3) * ((i % 2) * 2 - 1); g = 0 if f < 3 else 2.5 * (f - 2); m |= c.poly([(X(u0) + g, 69 + k), (X(u1) + 7 - g, 69 - h + k), (X(u1) - g, 69 + k), (X(u1) - g, 79 + k), (X(u0) + g, 77 + k)])
    blade(c, m, 2.4, 8)
def saw_swipe(c, f):
    a, b = ARC[f]; m = np.zeros((c.H, c.W), bool); n = 13; an = lambda u: SW['a0'] + (SW['a1'] - SW['a0']) * u; P = lambda u, k: (SW['cx'] - 6 + SW['rx'] * k * np.cos(an(u)), SW['cy'] + SW['ry'] * k * np.sin(an(u))); R = np.random.RandomState(5); L = []
    for i in range(16):
        u = R.uniform(.05, .95); l = R.uniform(.1, .24); k = R.uniform(.45, 1.14); L += [(*P(u, k), *P(min(1.04, u + l), k * 1.03), R.uniform(1.8, 3.6))] if a <= u <= b and R.rand() > .1 * f else []
    spk(c, L, 1.8)
    for i in range(n):
        u0, u1 = i / n, (i + 1) / n; q = np.sin((u0 + u1) / 2 * pi) ** .6
        if u0 >= a - .02 and u1 <= b + .03 and not (f == 4 and i % 3 == 1 or f == 5 and i % 2): g = 0 if f < 3 else .009 * (f - 2); ex = .02 * (f - 3) if f > 3 else 0; m |= c.poly([P(u0 + g, .86 - .2 * q + ex), P(u0 + g, .94 + ex), P(u1 + .035, .98 + .2 * q + ex), P(u1 - g, .92 + ex), P(u1 - g, .86 - .2 * q + ex)])
    blade(c, m, 2.8, 9)
def saw_blast(c, f, sz=192):
    r = RAD[f] * sz * .48; cx, cy = sz / 2, sz * .58; R = np.random.RandomState(4); L = []
    for i in range(26): an = R.uniform(0, 2 * pi); s0 = R.uniform(.1, .5) * [.2, .5, .9, 1.1, 1.3, 1.5][f]; q = r * R.uniform(.8, 1.05) * float(lop(an)) * 1.2; L += [(cx + np.cos(an) * r * min(.7 * q / r, s0), cy + np.sin(an) * r * min(.7 * q / r, s0) * .92, cx + np.cos(an) * q, cy + np.sin(an) * q * .92, sz * R.uniform(.01, .02))] if R.rand() > .09 * f else []
    spk(c, L, sz / 90); m = np.zeros((c.H, c.W), bool); n = 10
    for i in range(n):  # shards of a broken blade fly out, each keeps its own tooth
        if f > 2 and i in (3, 6, 8) or f == 4 and i % 4 == 0 or f == 5 and i % 2: continue
        an = i / n * 2 * pi + .15 + (.22 * np.sin(i * 2.4) if f > 2 else 0); h = r * [.0, .04, .1, .3, .44, .54][f] * float(lop(an)) * 1.3 * (1 + (.55 * np.sin(i * 1.9 + .6) if f > 2 else 0)); R0, R1 = r * .2 * (f > 2) * .3, r * [.62, .62, .6, .42, .34, .26][f] * (1 + (.4 * np.sin(i * 2.7) if f > 2 else 0)); w = .3 * (1 if f < 3 else .9); q = lambda t, e: (cx + np.cos(an) * h + np.cos(an + t) * e, cy + (np.sin(an) * h + np.sin(an + t) * e) * .92); m |= c.poly([q(-w, R0), q(-w, R1 * .74), q(w * 1.25, R1 * 1.12), q(w, R1 * .74), q(w, R0)])
    if f < 4: m &= ~c.disc(cx, cy, r * [.12, .14, .17, .1][f])
    blade(c, m, sz / 66, sz * .055)
    if f < 3: s = c.poly(jag(cx, cy, r * .07, r * [.55, .4, .26][f], 6, 4)); c.ink(s, 1.8); c.paint(c.grow(s, 1), .6, 1.0); c.paint(c.grow(s, -1.2), 1.0)
def saw_hit(c, f):
    r = [32, 58, 60, 62][f]; R = np.random.RandomState(2); L = []
    for i in range(11): an = i * .571 + R.uniform(-.15, .15); q = r * (1 if i % 2 else .6); s0 = [.05, .1, .45, .7][f]; L.append((64 + np.cos(an) * q * s0, 64 + np.sin(an) * q * s0, 64 + np.cos(an) * q, 64 + np.sin(an) * q, 4.4 - f * .7))
    spk(c, L, 2.2)
    if f < 2: s = c.poly(jag(64, 64, 9, r * .42, 7, 3)); c.ink(s, 2); c.paint(s, 1.0)
def saw_flame(c, f):
    R = np.random.RandomState(20 + f); m = np.zeros((c.H, c.W), bool); L = [(48 + R.uniform(-14, 14), 4 + R.uniform(0, 34), 48 + R.uniform(-30, 30), R.uniform(84, 184), R.uniform(2.2, 4.2)) for _ in range(13)] + [(48, 0, 48 + 5 * np.sin(f * pi / 2), 176 + 8 * np.cos(f * pi / 2), 7)]; spk(c, L, 1.8)
    for s in (-1, 1):
        for i in range(4): y = 10 + 23 * i + 5.7 * f; w = 15 * (1 - y / 130); m |= c.poly([(48 + s * w * .55, y), (48 + s * (w + 9 - i), y + 25), (48 + s * w * .45, y + 19)]) if w > 2 else False
    blade(c, m, 2, 6)
def saw_puff(c, f):  # sparks and filings in dark dust
    m = puffs(c, f) & (c.noise(8, 4) > [.1, .16, .3][f]); c.ink(m, 2.6); c.paint(m, .3, 0.0); l = c.shade(m, 20); c.paint(m & (l > .25), .46, 0.0); R = np.random.RandomState(3 + f); w = c.w; spk(c, [(w * R.uniform(.15, .6), R.uniform(40, 150), w * R.uniform(.5, .92), R.uniform(30, 160), 2.4) for _ in range(9)], 1.6)
    g = np.zeros((c.H, c.W), bool)
    for i in range(6): x, y, a, q = R.uniform(.2, .8) * w, R.uniform(50, 145), R.uniform(0, 6), R.uniform(9, 16); g |= c.poly([(x + np.cos(a + k) * q * e, y + np.sin(a + k) * q * e) for k, e in ((0, 1), (2.1, .7), (4, .8))])
    blade(c, g, 2, 5)
def saw_chip(c, i):
    R = np.random.RandomState(i + 9); k = i % 3
    if k == 0: spk(c, [(7, 32 + R.uniform(-3, 3), 57, 32, 4.5)], 2.2)
    elif k == 1: a = R.uniform(0, 6); blade(c, c.poly([(32 + np.cos(a + q) * 24 * e, 32 + np.sin(a + q) * 24 * e) for q, e in ((0, 1), (1.7, .55), (2.7, .85), (4.4, .5))]), 2.4, 7)
    else: S, D = c.stroke(arc(32, 34, 15, 13, 0, 4.4)); blade(c, np.abs(D) < 5.5 * taper(S, 0, 1, .4), 2.2, 9)

STYLES = {n: {k: globals()[n + '_' + k] for k in ('dash', 'swipe', 'blast', 'hit', 'flame', 'puff', 'chip')} for n in ('spray', 'ink', 'paper', 'glitch', 'ember', 'chrome', 'junk', 'saw')}
for n, p in dict(spray=('ff2aa8', 'b8ff20', '07040c'), ink=('ff2038', 'ffffff', '050308'), paper=('ff5a1a', 'ffd21e', '0a0608'), glitch=('ff2a6a', '8a4bff', '08040e'), ember=('ff4a12', 'ffc21e', '0a0506'), chrome=('b98a3a', 'ff7ad0', '0a070c'), junk=('ff6aa8', '8affb0', '14060e'), saw=('ff9a1a', 'fff06a', '0a0806')).items(): STYLES[n]['pal'] = p
