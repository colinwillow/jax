#!/usr/bin/env python3
# THE LESSON SHEET (docs/HOW_TO_PLAY.md): python3 -I tools/lessons/sheet.py [preview.jpg] -> images/ui/lessons/sheet.webp, 4 x 4 cells of 192 px.
# The paint is real: every fill is cut out of Colin's carved sheet (carved_icons.webp), only the outlines are laid here, in the same hand: angular, cut corners, thick uneven ink, one cut shadow.
import sys, os, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S, K = 192, 4                      # a cell, how much larger it is drawn
N = 256; F = S * K / N             # shapes are written on a 256 grid
C = Image.open(R + '/images/reference/style_guide/sheets/carved_icons.webp').convert('RGB')
def patch(x, y, w, h, gain=1.0, sat=1.0):   # a piece of painted surface (in the sheet's own 1536 px), mirrored until it fills a cell
    p = C.crop((x, y, x + w, y + h)).resize((int(w * 2.2), int(h * 2.2)), Image.LANCZOS); W = S * K; o = Image.new('RGB', (W, W)); a, b = p.size
    for j in range(W // b + 1):
        for i in range(W // a + 1):
            q = p; q = q.transpose(Image.FLIP_LEFT_RIGHT) if i % 2 else q; q = q.transpose(Image.FLIP_TOP_BOTTOM) if j % 2 else q; o.paste(q, (i * a, j * b))
    return ImageEnhance.Color(ImageEnhance.Brightness(o).enhance(gain)).enhance(sat)
PAINT = {}
def paint(k):
    if k not in PAINT:
        PAINT[k] = {'bone': lambda: patch(190, 52, 70, 50, 1.03), 'pink': lambda: patch(169, 1316, 70, 50, 1.14, 1.25), 'violet': lambda: patch(848, 844, 70, 50, .95, 1.15), 'dark': lambda: patch(848, 844, 70, 50, .34, 1.1),
                    'green': lambda: patch(165, 810, 54, 40, 1.05, 1.2), 'gold': lambda: patch(534, 1231, 70, 50, 1.05, 1.1), 'cyan': lambda: Image.merge('RGB', [ImageEnhance.Brightness(c).enhance(g) for c, g in zip(patch(190, 52, 70, 50).split(), (.26, .92, 1.02))])}[k]()
    return PAINT[k]
def mask(P): m = Image.new('L', (S * K, S * K)); ImageDraw.Draw(m).polygon([(x * F, y * F) for x, y in P], fill=255); return m
def ell(cx, cy, r, n=14, sq=1.0, jit=.03, seed=1): rd = random.Random(seed); return [(cx + math.cos(i / n * 6.2832 + .2) * r * (1 + rd.uniform(-jit, jit)), cy + math.sin(i / n * 6.2832 + .2) * r * sq * (1 + rd.uniform(-jit, jit))) for i in range(n)]
class Cell:
    def __init__(s, seed=1): s.im = Image.new('RGBA', (S * K, S * K)); s.r = random.Random(seed); s.d = 0
    def ink(s, P, w=7, close=True, col=(24, 14, 26, 255)):   # a brush line: thick and thin, dry at the ends
        d = ImageDraw.Draw(s.im); Q = P + [P[0]] if close else P; ph = s.r.uniform(0, 6)
        for (x0, y0), (x1, y1) in zip(Q, Q[1:]):
            n = max(2, int(math.hypot(x1 - x0, y1 - y0) * 1.4))
            for i in range(n + 1):
                t = i / n; ph += .05; r = w * (.80 + .30 * math.sin(ph) + .10 * math.sin(ph * 3.7)) / 2; x, y = (x0 + (x1 - x0) * t) * F, (y0 + (y1 - y0) * t) * F; r *= F; d.ellipse((x - r, y - r, x + r, y + r), fill=col)
    def fill(s, P, k, sh=None, shk=.62, tint=(.78, .62, .95)):   # paint inside P; sh = the shadow's outline, clipped to P
        m = mask(P); p = paint(k).copy()
        if sh: q = ImageChops.multiply(mask(sh), m); dk = Image.merge('RGB', [c.point(lambda v, g=g: int(v * shk * g)) for c, g in zip(p.split(), tint)]); p.paste(dk, (0, 0), q)
        s.im.paste(p.convert('RGBA'), (0, 0), m)
    def shape(s, P, k, sh=None, w=8, **o): s.ink(P, w * 1.9); s.fill(P, k, sh, **o)
    def scratch(s, P, n=16):
        d = ImageDraw.Draw(s.im); xs = [p[0] for p in P]; ys = [p[1] for p in P]; m = mask(P); L = Image.new('RGBA', s.im.size); q = ImageDraw.Draw(L)
        for _ in range(n):
            x, y = s.r.uniform(min(xs), max(xs)), s.r.uniform(min(ys), max(ys)); a = s.r.uniform(.9, 1.5); l = s.r.uniform(5, 17); q.line([(x * F, y * F), ((x + math.cos(a) * l) * F, (y + math.sin(a) * l) * F)], fill=(24, 14, 26, s.r.randint(60, 150)), width=int(1.2 * F))
        s.im.paste(L, (0, 0), ImageChops.multiply(L.split()[3], m))
    def hi(s, P, c=(255, 255, 255, 110)): L = Image.new('RGBA', s.im.size); ImageDraw.Draw(L).polygon([(x * F, y * F) for x, y in P], fill=c); s.im.alpha_composite(L)
def hand(press):
    c = Cell(3); t = 14 if press else 0; T = lambda P: [(x, y + t if y < 120 else y + t * .4 if y < 160 else y) for x, y in P]
    cuff = [(56, 206), (120, 214), (180, 200), (190, 246), (120, 252), (46, 246)]; c.shape(cuff, 'pink', [(120, 200), (200, 190), (200, 256), (96, 256)]); c.scratch(cuff, 10)
    fist = [(46, 150), (62, 126), (92, 118), (122, 124), (150, 122), (182, 134), (188, 168), (178, 208), (122, 218), (62, 210), (44, 184)]; c.shape(fist, 'bone', [(112, 160), (190, 146), (196, 220), (80, 224)])
    for P in ([(48, 168), (74, 160), (96, 166)], [(52, 190), (76, 184), (94, 188)]): c.ink(P, 5.5, False)
    th = T([(116, 60), (122, 32), (142, 16), (164, 18), (182, 36), (186, 66), (178, 98), (184, 126), (182, 160), (164, 186), (134, 186), (114, 168), (112, 132), (120, 100)]); c.shape(th, 'bone', T([(170, 10), (200, 30), (196, 190), (156, 194), (170, 150), (166, 104), (174, 62)]))
    nail = T([(126, 60), (130, 36), (146, 26), (160, 32), (164, 56), (156, 74), (136, 74)]); c.ink(nail, 8); c.fill(nail, 'pink', T([(148, 24), (170, 24), (170, 80), (146, 78), (154, 54)])); c.hi(T([(133, 40), (142, 32), (144, 48), (136, 56)]))
    c.ink(T([(126, 104), (144, 110), (162, 106)]), 5, False); c.ink(T([(130, 116), (146, 121)]), 4, False); c.scratch(th, 9); return c
def base():
    c = Cell(5); o = ell(128, 128, 104, 16, seed=4); c.shape(o, 'violet', [(128, 20), (250, 20), (250, 250), (60, 250), (150, 190)], 9); c.scratch(o, 22); i = ell(128, 130, 74, 14, seed=9); c.ink(i, 12); c.fill(i, 'dark', [(20, 20), (240, 20), (240, 96), (128, 86), (30, 130)], shk=.5); return c
def stick():
    c = Cell(6); o = ell(128, 128, 92, 12, seed=2, jit=.02); c.shape(o, 'pink', [(150, 20), (250, 20), (250, 250), (60, 250), (150, 200), (196, 128)], 10)
    for k in range(12): a = k / 12 * 6.2832 + .1; c.ink([(128 + math.cos(a) * 78, 128 + math.sin(a) * 78), (128 + math.cos(a) * 90, 128 + math.sin(a) * 90)], 5, False)
    i = ell(128, 128, 58, 12, seed=7, jit=.02); c.ink(i, 9); c.fill(i, 'pink', [(60, 60), (200, 60), (190, 104), (128, 92), (76, 140)], shk=.5); c.hi([(92, 154), (120, 176), (150, 170), (122, 166)]); c.scratch(o, 12); return c
def button(k):
    c = Cell(8); lo = ell(128, 142, 90, 14, seed=3, jit=.015); c.shape(lo, k, [(0, 0), (256, 0), (256, 256), (0, 256)], 10, shk=.45); o = ell(128, 120, 88, 14, seed=3, jit=.015); c.ink(o, 9); c.fill(o, k, [(170, 20), (240, 40), (230, 220), (90, 220), (170, 176)]); c.hi([(70, 96), (92, 62), (124, 48), (108, 66), (86, 98)]); c.scratch(o, 12); return c
def key(w):
    c = Cell(9); x0, x1, y0, y1 = (34, 222, 34, 214) if w else (34, 222, 34, 214)
    if w: x0, x1, y0, y1 = 6, 250, 84, 176
    lo = [(x0 + 8, y0), (x1 - 10, y0 + 2), (x1, y0 + 12), (x1 - 2, y1 - 8), (x1 - 12, y1), (x0 + 6, y1 - 2), (x0, y1 - 12), (x0 + 2, y0 + 10)]; c.shape(lo, 'bone', [(0, 0), (256, 0), (256, 256), (0, 256)], 9, shk=.5); a = 14 if w else 24
    o = [(x0 + a, y0 + 8), (x1 - a - 2, y0 + 7), (x1 - a + 6, y0 + 18), (x1 - a + 4, y1 - 40 + (12 if w else 0)), (x1 - a - 8, y1 - 32 + (12 if w else 0)), (x0 + a - 2, y1 - 34 + (12 if w else 0)), (x0 + a - 8, y1 - 46 + (12 if w else 0)), (x0 + a - 7, y0 + 20)]; c.ink(o, 7); c.fill(o, 'bone', [(150, 0), (256, 0), (256, 256), (110, 256)], shk=.84); c.scratch(o, 10); return c
def mouse():
    c = Cell(11); o = [(92, 20), (164, 18), (200, 52), (208, 120), (200, 190), (164, 238), (94, 238), (56, 192), (48, 120), (58, 52)]; c.shape(o, 'bone', [(150, 10), (230, 10), (230, 250), (90, 250), (160, 200)], 9); l = [(94, 24), (122, 24), (122, 108), (52, 114), (62, 56)]; c.ink(l, 6); c.fill(l, 'pink'); r = [(134, 24), (162, 22), (196, 56), (204, 112), (134, 108)]; c.ink(r, 6); c.fill(r, 'bone', [(150, 10), (230, 10), (230, 250), (170, 130)])
    w = [(118, 44), (138, 44), (142, 56), (140, 86), (134, 94), (120, 94), (114, 84), (114, 54)]; c.ink(w, 8); c.fill(w, 'violet'); c.scratch(o, 14); return c
def trigger():
    c = Cell(12); o = [(58, 40), (150, 22), (206, 46), (218, 108), (204, 176), (160, 224), (88, 230), (54, 196), (66, 142), (50, 90)]; c.shape(o, 'violet', [(150, 10), (240, 20), (240, 240), (70, 250), (150, 180)], 10); i = [(82, 62), (146, 48), (184, 66), (192, 110), (178, 152), (96, 160), (90, 120), (76, 88)]; c.ink(i, 7); c.fill(i, 'cyan', [(150, 30), (240, 30), (230, 190), (120, 170)]); c.scratch(o, 16); return c
def arrow():                                      # straight down, the same outline as the arrow in the world
    c = Cell(13); o = [(92, 22), (170, 30), (166, 116), (222, 110), (132, 238), (34, 122), (90, 118)]; c.shape(o, 'pink', [(140, 10), (240, 10), (240, 240), (132, 250), (128, 130)], 11); c.hi([(98, 30), (118, 32), (112, 116), (98, 118)]); c.scratch(o, 14); return c
def swoosh():                                     # one brush pull upward, dry at its foot
    c = Cell(14); o = [(98, 78), (60, 84), (130, 10), (200, 78), (164, 78), (160, 150), (150, 246), (140, 200), (130, 250), (120, 196), (108, 240), (102, 150)]; c.shape(o, 'pink', [(132, 0), (220, 20), (190, 260), (138, 260)], 7, shk=.75); c.scratch(o, 24); return c
def burst():
    c = Cell(15)
    for i in range(11): a = i / 11 * 6.2832 + .1; r0, r1, w = 70 + (i % 3) * 6, 104 + (i * 7 % 5) * 5, .10 + (i % 2) * .05; P = [(128 + math.cos(a - w * .5) * r0, 128 + math.sin(a - w * .5) * r0), (128 + math.cos(a - w) * r1, 128 + math.sin(a - w) * r1), (128 + math.cos(a + w) * r1 * 1.04, 128 + math.sin(a + w) * r1 * 1.04), (128 + math.cos(a + w * .5) * r0, 128 + math.sin(a + w * .5) * r0)]; c.shape(P, ['green', 'cyan', 'green', 'gold'][i % 4], None, 4)
    return c
def ff():
    c = Cell(16)
    for x in (30, 118): P = [(x, 52), (x + 18, 46), (x + 104, 126), (x + 20, 210), (x + 2, 202)]; c.shape(P, 'bone', [(x, 130), (x + 120, 120), (x + 120, 230), (x, 230)], 8)
    return c
CELLS = [hand(0), hand(1), base(), stick(), button('green'), button('cyan'), button('pink'), button('gold'), key(0), key(1), mouse(), trigger(), swoosh(), arrow(), burst(), ff()]
O = Image.new('RGBA', (S * 4, S * 4))
for i, c in enumerate(CELLS): O.paste(c.im.resize((S, S), Image.LANCZOS), (i % 4 * S, i // 4 * S))
os.makedirs(R + '/images/ui/lessons', exist_ok=True); O.save(R + '/images/ui/lessons/sheet.webp', quality=88, method=6); print(os.path.getsize(R + '/images/ui/lessons/sheet.webp') // 1024, 'KB')
if len(sys.argv) > 1: b = Image.new('RGBA', O.size, (70, 60, 96, 255)); b.alpha_composite(O); b.convert('RGB').save(sys.argv[1])
