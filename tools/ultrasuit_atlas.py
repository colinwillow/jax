#!/usr/bin/env python3
"""CYAN'S ULTRA SUIT: its one 1024 atlas, drawn here (docs/ULTRA_SUIT.md). The cells = USA in src/12zzs_ultrasuit.js, in 512ths.
   python3 tools/ultrasuit_atlas.py"""
import math, random
from PIL import Image, ImageDraw
S = 4; W = 512 * S; random.seed(7)
PK, PD, PL, P2 = (240, 40, 132), (172, 20, 98), (255, 112, 180), (150, 26, 104); DK, DD, DL = (50, 46, 60), (24, 22, 32), (90, 84, 108); CY, CL = (52, 232, 255), (206, 252, 255); MG, ML = (255, 60, 214), (255, 196, 246); INK = (14, 12, 20)
im = Image.new('RGB', (W, W), DK); d = ImageDraw.Draw(im)
class Cell:
    def __init__(s, c, a): s.x, s.y, s.w, s.h = [v * S for v in c]; d.rectangle([s.x, s.y, s.x + s.w - 1, s.y + s.h - 1], fill=a)
    def P(s, u, v): return (s.x + u * s.w, s.y + v * s.h)
    def poly(s, pts, f, ink=2.2): q = [s.P(*p) for p in pts]; d.polygon(q, fill=f); ink and d.line(q + [q[0], q[1]], fill=INK, width=int(ink * S), joint='curve'); return s
    def line(s, pts, w=2.2, f=INK): d.line([s.P(*p) for p in pts], fill=f, width=int(w * S), joint='curve'); return s
    def dot(s, u, v, r, f): x, y = s.P(u, v); r *= S; d.ellipse([x - r, y - r, x + r, y + r], fill=f); return s
    def rivet(s, *L):
        for u, v in L: s.dot(u, v, 3, INK).dot(u, v, 1.7, DL)
        return s
    def bar(s, a, b, c, e, f=CY): x, y = s.P(a, b); X, Y = s.P(c, e); o = 3 * S; d.rounded_rectangle([x - o, y - o, X + o, Y + o], 5 * S, fill=INK); d.rounded_rectangle([x, y, X, Y], 3 * S, fill=f); return s
    def shade(s, f, v=.76): s.poly([(0, v), (.28, v + .07), (.72, v + .07), (1, v), (1, 1), (0, 1)], f, 0); return s
    def light(s, f): s.poly([(.07, .06), (.55, .06), (.47, .1), (.07, .1)], f, 0); return s
    def wear(s, n, f):                                   # scratches + chips, most of them on the rim
        for _ in range(n):
            u, v = random.random(), random.random()
            if random.random() < .6: u = random.choice((random.uniform(.02, .1), random.uniform(.9, .98)))
            k = random.uniform(.015, .06); a = random.uniform(-.9, .3); s.line([(u, v), (u + k * math.cos(a), v + k * math.sin(a))], random.uniform(.6, 1.6), f)
        return s
    def edge(s): d.rectangle([s.x, s.y, s.x + s.w - 1, s.y + s.h - 1], outline=INK, width=int(2.4 * S)); return s
R4 = ((.09, .16), (.91, .16), (.09, .92), (.91, .92))
# pink: a dark inset below, a deep pink corner, a cut line
Cell((0, 0, 160, 160), PK).shade(PD).light(PL).poly([(0, .3), (.2, .3), (.3, .42), (.3, .7), (.2, .8), (0, .8)], P2).poly([(1, .3), (.8, .3), (.7, .42), (.7, .7), (.8, .8), (1, .8)], P2).poly([(.36, .82), (.42, .7), (.58, .7), (.64, .82), (.64, 1), (.36, 1)], DK).line([(.3, .42), (.42, .34), (.58, .34), (.7, .42)]).rivet(*R4).wear(26, PL).wear(12, INK).edge()
# plain: solid, one clean break
Cell((160, 0, 160, 160), PK).shade(PD).light(PL).line([(0, .36), (.3, .36), (.38, .46), (1, .46)]).poly([(.72, .46), (1, .46), (1, .7), (.82, .7)], P2).rivet(*R4).wear(20, PL).wear(9, INK).edge()
# dark: segments
c = Cell((320, 0, 160, 160), DK).shade(DD)
for v in (.24, .5, .74): c.line([(0, v), (.34, v), (.42, v + .07), (.58, v + .07), (.66, v), (1, v)], 3).line([(.02, v + .03), (.33, v + .03)], 1.3, DL)
c.line([(.5, 0), (.5, 1)], 2).wear(16, DL).edge()
# lit: pink round a dark well with a light strip
Cell((0, 160, 160, 160), PK).shade(PD).light(PL).poly([(.3, .1), (.7, .1), (.78, .2), (.72, .84), (.6, .94), (.4, .94), (.28, .84), (.22, .2)], DK).bar(.44, .22, .56, .78).line([(0, .5), (.24, .5)]).line([(1, .5), (.76, .5)]).rivet(*R4).wear(20, PL).wear(8, INK).edge()
# strip: dark with a long light
Cell((160, 160, 160, 160), DK).shade(DD).poly([(0, 0), (.26, 0), (.34, .1), (.34, .9), (.26, 1), (0, 1)], (38, 35, 48)).poly([(1, 0), (.74, 0), (.66, .1), (.66, .9), (.74, 1), (1, 1)], (38, 35, 48)).bar(.455, .1, .545, .88).wear(14, DL).edge()
# under: the ribbed layer between the plates
c = Cell((320, 160, 160, 160), DD)
for i in range(7): v = i / 7; c.poly([(0, v + .015), (1, v + .015), (1, v + .11), (0, v + .11)], DK, 0).line([(0, v + .025), (1, v + .025)], 1, DL).line([(0, v + .125), (1, v + .125)], 2)
c.line([(.33, 0), (.33, 1)], 2).line([(.67, 0), (.67, 1)], 2)
def disc(c, rings, spokes=0, col=(22, 168, 204)):
    x, y, w, h = [v * S for v in c]; d.rectangle([x, y, x + w - 1, y + h - 1], fill=DD)
    for r, f in rings: d.ellipse([x + w * (.5 - r), y + h * (.5 - r), x + w * (.5 + r), y + h * (.5 + r)], fill=f)
    for k in range(spokes):                              # bent blades, so that a turn can be seen
        a = k * math.tau / spokes; P = lambda r, o: (x + w * (.5 + math.cos(a + o) * r), y + h * (.5 + math.sin(a + o) * r)); d.polygon([P(.13, 0), P(.24, .1), P(.36, .34), P(.36, .62), P(.24, .4), P(.13, .3)], fill=col)
disc((0, 320, 128, 128), ((.5, INK), (.46, CY), (.4, (120, 244, 255)), (.15, INK), (.115, CL)), 7)
disc((256, 320, 96, 96), ((.5, PD), (.48, PK), (.4, INK), (.36, MG), (.24, ML), (.12, (255, 255, 255))))                      # a pink lamp (A's)
disc((352, 320, 96, 96), ((.5, DD), (.46, DK), (.38, INK), (.33, CY), (.2, CL)))                                              # a teal one
c = Cell((128, 320, 128, 64), PK); c.poly([(0, .66), (1, .66), (1, 1), (0, 1)], PD, 0).poly([(0, .12), (1, .12), (1, .24), (0, .24)], PL, 0)
for i, f in enumerate((PK, PD, DK, DD, CY, CL, INK)): d.rectangle([(128 + i * 18) * S, 392 * S, (128 + i * 18 + 17) * S, 440 * S], fill=f)
im.resize((1024, 1024), Image.LANCZOS).save('textures/characters/ultrasuit_cyan.webp', quality=90)
