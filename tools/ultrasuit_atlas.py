#!/usr/bin/env python3
"""CYAN'S ULTRA SUIT: its one 1024 atlas, drawn here (docs/ULTRA_SUIT.md). The cells = USA in src/12zzs_ultrasuit.js, in 512ths. The pink plates are CLEAN (sheet B): a light rim, a deeper
   underside, one or two cut lines, teal rivets, small chips on the edges. The metal, the hose and the bone-white come from the super cannon's painted tiles.
   python3 tools/ultrasuit_atlas.py"""
import math, random
from PIL import Image, ImageDraw
S = 4; W = 512 * S; random.seed(7)
PK, PD, PL, P2 = (236, 58, 160), (150, 22, 104), (255, 150, 208), (204, 38, 136); DK, DD, DL = (52, 48, 64), (30, 27, 40), (98, 92, 120); CY, CL = (52, 232, 255), (206, 252, 255); MG, ML = (255, 60, 214), (255, 196, 246); INK = (14, 12, 20); RV = (70, 150, 190); BN = (226, 214, 190)
im = Image.new('RGB', (W, W), DK); d = ImageDraw.Draw(im); gun = Image.open('textures/super_cannon.webp').convert('RGB')
def mix(a, b, k): return tuple(int(p + (q - p) * k) for p, q in zip(a, b))
class Cell:
    def __init__(s, c, a, b=None):                       # a at the top, b at the bottom: a soft fall
        s.x, s.y, s.w, s.h = [v * S for v in c]; b = b or a
        for i in range(s.h): d.line([(s.x, s.y + i), (s.x + s.w - 1, s.y + i)], fill=mix(a, b, max(0, i / s.h - .35) / .65))
    def P(s, u, v): return (s.x + u * s.w, s.y + v * s.h)
    def poly(s, pts, f, ink=1.6):
        q = [s.P(*p) for p in pts]; d.polygon(q, fill=f)
        if ink: d.line(q + [q[0], q[1]], fill=INK, width=int(ink * S), joint='curve')
        return s
    def line(s, pts, w=1.6, f=INK): d.line([s.P(*p) for p in pts], fill=f, width=int(w * S), joint='curve'); return s
    def cut(s, pts): s.line([(u, v + .014) for u, v in pts], 1.4, PL); return s.line(pts, 1.6)       # a cut line with its lit lower lip
    def dot(s, u, v, r, f): x, y = s.P(u, v); r *= S; d.ellipse([x - r, y - r, x + r, y + r], fill=f); return s
    def rivet(s, *L):
        for u, v in L: s.dot(u, v, 3, INK).dot(u, v, 2, RV).dot(u - .004, v - .005, .8, CL)
        return s
    def bar(s, a, b, c, e, f=CY, o=2.6): x, y = s.P(a, b); X, Y = s.P(c, e); o *= S; d.rounded_rectangle([x - o, y - o, X + o, Y + o], 4 * S, fill=INK); d.rounded_rectangle([x, y, X, Y], 2.4 * S, fill=f); return s
    def rim(s, hi, lo, k=.05):                           # the chamfer: the outer 5 % of every cell lies on a plate's bevel
        A, B, C, D = (0, 0), (1, 0), (1, 1), (0, 1); a, b, c, e = (k, k), (1 - k, k), (1 - k, 1 - k), (k, 1 - k)
        s.poly([A, B, b, a], hi, 0).poly([A, a, e, D], mix(hi, lo, .35), 0).poly([B, C, c, b], mix(hi, lo, .35), 0).poly([D, e, c, C], lo, 0); return s
    def wear(s, n, f, m=DK):                             # edge wear: short light scratches, a few chips to the metal, on the rim only
        for _ in range(n):
            e = random.random(); t = random.uniform(.06, .94); r = random.uniform(.02, .07); u, v = ((t, r) if e < .5 else (r, t) if e < .7 else (1 - r, t) if e < .9 else (t, 1 - r)); k = random.uniform(.01, .035)
            s.line([(u, v), (u + (k if e < .5 or e > .9 else .004), v + (.004 if e < .5 or e > .9 else k))], random.uniform(.7, 1.5), f if random.random() < .72 else m)
        return s
def tile(n, c, a=(0, 0, 1, 1), tint=None):               # one painted tile of the super cannon's atlas
    x, y, w, h = [v * S for v in c]; u, v = n % 4 * 256, n // 4 * 256; t = gun.crop((int(u + 10 + a[0] * 236), int(v + 10 + a[1] * 236), int(u + 10 + a[2] * 236), int(v + 10 + a[3] * 236))).resize((w, h), Image.LANCZOS)
    if tint: t = Image.blend(t, Image.new('RGB', (w, h), tint[0]), tint[1])
    im.paste(t, (x, y))
def pink(c, wear=16): return Cell(c, PK, P2).rim(PL, PD).wear(wear, (255, 176, 214))
# pink: 0 clean, 1 one line across with a notch, 2 a seam down the middle
pink((0, 0, 128, 128)).rivet((.12, .14), (.88, .14))
pink((128, 0, 128, 128)).cut([(.05, .62), (.3, .62), (.38, .7), (.62, .7), (.7, .62), (.95, .62)]).rivet((.13, .16), (.87, .16), (.13, .86), (.87, .86))
pink((256, 0, 128, 128)).cut([(.5, .05), (.5, .95)]).rivet((.1, .18), (.9, .18), (.36, .86), (.64, .86))
# knee: a dark hatch above, a deep pink lower half, a light
pink((384, 0, 128, 128), 10).poly([(.36, .08), (.64, .08), (.68, .2), (.6, .34), (.4, .34), (.32, .2)], DK).poly([(.3, .5), (.7, .5), (.8, .62), (.72, .96), (.28, .96), (.2, .62)], PD, 0).cut([(.05, .56), (.2, .56), (.3, .46), (.7, .46), (.8, .56), (.95, .56)]).bar(.455, .64, .545, .86).rivet((.12, .5), (.88, .5))
# dark: a plate of the undersuit's metal; under: the undersuit itself, smooth, a few long seams
Cell((0, 128, 128, 128), DK, DD).rim(DL, INK, .04).line([(.04, .55), (.35, .55), (.43, .63), (.57, .63), (.65, .55), (.96, .55)]).line([(.08, .12), (.42, .12)], 1.4, DL).rivet((.12, .86), (.88, .86)).wear(10, DL, INK)
c = Cell((128, 128, 128, 128), (46, 42, 56), (38, 34, 48))
for u in (.125, .375, .625, .875): c.line([(u, 0), (u, 1)], 1.3).line([(u + .02, 0), (u + .02, 1)], 1, (74, 69, 92))
c.line([(0, .34), (1, .34)], 1).line([(0, .7), (1, .7)], 1)
# strip: dark, one long light from end to end; fore: the same between two raised lips
Cell((256, 128, 128, 128), DK, DD).rim(DL, INK, .04).poly([(.3, .04), (.7, .04), (.66, .96), (.34, .96)], DD, 1.2).bar(.4, .07, .6, .93)
Cell((384, 128, 128, 128), DK, DD).rim(DL, INK, .04).poly([(.05, .05), (.22, .05), (.3, .2), (.3, .8), (.22, .95), (.05, .95)], (40, 36, 50)).poly([(.95, .05), (.78, .05), (.7, .2), (.7, .8), (.78, .95), (.95, .95)], (40, 36, 50)).bar(.42, .1, .58, .8).rivet((.5, .9))
def disc(c, rings, spokes=0, col=(22, 168, 204)):
    x, y, w, h = [v * S for v in c]; d.rectangle([x, y, x + w - 1, y + h - 1], fill=DD)
    for r, f in rings: d.ellipse([x + w * (.5 - r), y + h * (.5 - r), x + w * (.5 + r), y + h * (.5 + r)], fill=f)
    for k in range(spokes):                              # bent blades, so that a turn can be seen
        a = k * math.tau / spokes; P = lambda r, o: (x + w * (.5 + math.cos(a + o) * r), y + h * (.5 + math.sin(a + o) * r)); d.polygon([P(.13, 0), P(.24, .1), P(.36, .34), P(.36, .62), P(.24, .4), P(.13, .3)], fill=col)
disc((0, 256, 128, 128), ((.5, INK), (.46, CY), (.4, (120, 244, 255)), (.15, INK), (.115, CL)), 7)
tile(1, (128, 256, 64, 64), tint=(BN, .25)); tile(12, (192, 256, 64, 64)); tile(8, (256, 256, 64, 64)); tile(3, (320, 256, 64, 64))
disc((384, 256, 64, 64), ((.5, PD), (.48, PK), (.4, INK), (.36, MG), (.24, ML), (.12, (255, 255, 255)))); disc((448, 256, 64, 64), ((.5, DD), (.46, DK), (.38, INK), (.33, CY), (.2, CL)))
# abs: her middle, scales of dark plate, the light from above
c = Cell((256, 320, 128, 128), DD)
for j in range(4):
    for i in range(-1, 4): u, v = i / 3 + (j % 2) / 6, j / 4; c.poly([(u + .02, v + .02), (u + .31, v + .02), (u + .33, v + .15), (u + .2, v + .235), (u + .13, v + .235), (u, v + .15)], mix(DK, DD, j * .12)).line([(u + .05, v + .04), (u + .28, v + .04)], 1.2, DL)
c = Cell((128, 320, 128, 64), PK); c.poly([(0, .66), (1, .66), (1, 1), (0, 1)], PD, 0).poly([(0, .12), (1, .12), (1, .24), (0, .24)], PL, 0)
# hip: the big round shield's lamp (sheet A): a pink face, a white-hot ring cut in eight, a dim magenta heart
x, y = 384 * S, 320 * S; q = 128 * S; disc((384, 320, 128, 128), ((.5, INK), (.48, (120, 16, 84)), (.45, MG), (.43, ML), (.385, MG), (.36, INK), (.345, P2), (.24, PD), (.2, INK), (.18, MG), (.13, ML), (.07, (255, 255, 255))))
for k in range(8): a = k * math.tau / 8 + .39; d.line([(x + q * (.5 + math.cos(a) * r), y + q * (.5 + math.sin(a) * r)) for r in (.35, .47)], fill=INK, width=5 * S)
# sole: tread blocks along a thick dark edge
c = Cell((0, 384, 128, 64), DK, DD); c.poly([(0, 0), (1, 0), (1, .16), (0, .16)], DL, 0).line([(0, .18), (1, .18)], 1.6)
for i in range(7): u = i / 7 + .02; c.poly([(u, 1), (u + .015, .5), (u + .045, .5), (u + .06, 1)], INK, 0).line([(u + .062, .3), (u + .062, 1)], .9, DL)
for i, f in enumerate((PK, PD, DK, DD, CY, CL, INK, BN, PL, (120, 114, 136))): d.rectangle([(128 + i * 12) * S, 392 * S, (128 + i * 12 + 11) * S, 440 * S], fill=f)
# the second layer: a deeper pink plate, a dark plate with a pink lip, the same with a cyan hairline
def small(c, a, b, hi, lo): return Cell(c, a, b).rim(hi, lo, .07)
small((0, 448, 64, 64), P2, (160, 26, 110), PK, (112, 14, 80)).wear(9, (255, 150, 200)).line([(.12, .72), (.4, .72), (.48, .8), (.88, .8)], 1.2)
small((64, 448, 64, 64), DK, DD, PK, PD).line([(.12, .3), (.88, .3)], 1.2).line([(.12, .33), (.88, .33)], .8, DL).wear(6, PL)
small((128, 448, 128, 64), DK, DD, DL, INK).line([(.1, .24), (.9, .24)], 1.2).line([(.1, .82), (.9, .82)], 1.2).line([(.5, .24), (.5, .82)], 1.2).bar(.12, .5, .4, .56, CY, 1.2).bar(.6, .5, .88, .56, CY, 1.2)
im.resize((1024, 1024), Image.LANCZOS).save('textures/characters/ultrasuit_cyan.webp', quality=90)
