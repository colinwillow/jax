#!/usr/bin/env python3
"""CYAN'S ULTRA SUIT: its one 512 atlas, drawn here (docs/ULTRA_SUIT.md). The cells = USA in src/12zzs_ultrasuit.js.
   python3 tools/ultrasuit_atlas.py"""
from PIL import Image, ImageDraw, ImageFilter
S = 2; W = 512 * S
PK, PD, PL = (255, 46, 140), (184, 24, 104), (255, 116, 184); DK, DD, DL = (52, 48, 62), (24, 22, 32), (86, 80, 104); CY, CL = (52, 232, 255), (206, 252, 255); INK = (14, 12, 20)
im = Image.new('RGB', (W, W), DK); d = ImageDraw.Draw(im)
def box(c, f): x, y, w, h = [v * S for v in c]; d.rectangle([x, y, x + w - 1, y + h - 1], fill=f); return x, y, w, h
def panel(c, a, dark, light, seam=True, glow=None):
    x, y, w, h = box(c, a); X = lambda u: x + u * w; Y = lambda v: y + v * h
    d.polygon([(X(0), Y(.72)), (X(.3), Y(.8)), (X(.7), Y(.8)), (X(1), Y(.72)), (X(1), Y(1)), (X(0), Y(1))], fill=dark)       # the cel shade
    d.polygon([(X(.08), Y(.07)), (X(.6), Y(.07)), (X(.5), Y(.13)), (X(.08), Y(.13))], fill=light)                             # the light on it
    if seam:
        for L in ([(0, .4), (.24, .4), (.32, .5), (.68, .5), (.76, .4), (1, .4)], [(.32, .5), (.32, .8)], [(.68, .5), (.68, .8)]): d.line([(X(u), Y(v)) for u, v in L], fill=INK, width=3 * S, joint='curve')
        for u, v in ((.1, .22), (.9, .22), (.1, .9), (.9, .9)): r = 3.2 * S; d.ellipse([X(u) - r, Y(v) - r, X(u) + r, Y(v) + r], fill=INK); r *= .55; d.ellipse([X(u) - r, Y(v) - r, X(u) + r, Y(v) + r], fill=light)
    if glow: d.rounded_rectangle([X(glow[0]) - 4 * S, Y(glow[1]) - 4 * S, X(glow[2]) + 4 * S, Y(glow[3]) + 4 * S], 7 * S, fill=INK); d.rounded_rectangle([X(glow[0]), Y(glow[1]), X(glow[2]), Y(glow[3])], 4 * S, fill=CY)
panel((0, 0, 160, 160), PK, PD, PL); panel((160, 0, 160, 160), PK, PD, PL, False); panel((320, 0, 160, 160), DK, DD, DL)
panel((0, 160, 160, 160), PK, PD, PL, False, (.42, .2, .58, .74)); panel((160, 160, 160, 160), DK, DD, DL, False, (.44, .1, .56, .9)); panel((320, 160, 160, 160), DK, DD, DL, False)
x, y, w, h = box((0, 320, 128, 128), DD)                                                                                     # the lens
for r, f in ((.5, PD), (.47, PK), (.39, INK), (.35, (22, 168, 204)), (.3, CY), (.13, INK), (.1, CL)): d.ellipse([x + w * (.5 - r), y + h * (.5 - r), x + w * (.5 + r), y + h * (.5 + r)], fill=f)
import math
for k in range(8): a = k * math.pi / 4 + .39; d.line([(x + w * (.5 + math.cos(a) * .14), y + h * (.5 + math.sin(a) * .14)), (x + w * (.5 + math.cos(a) * .3), y + h * (.5 + math.sin(a) * .3))], fill=(22, 168, 204), width=4 * S)
x, y, w, h = box((128, 320, 128, 64), PK); d.rectangle([x, y + h * .66, x + w, y + h], fill=PD); d.rectangle([x, y + h * .12, x + w, y + h * .24], fill=PL)     # a tube's rib
for i, f in enumerate((PK, PD, DK, DD, CY, CL, INK)): box((128 + i * 40, 392, 36, 48), f)
im.resize((512, 512), Image.LANCZOS).save('textures/characters/ultrasuit_cyan.webp', quality=92)
