# THE MART's top-down plan from its own boxes: python3 tools/martplan.py <plan.json from martshot.mjs> <out.webp>. The city at the top, her way in at the bottom
import json, sys
from PIL import Image, ImageDraw, ImageFont
B = json.load(open(sys.argv[1])); S = 58; X0, X1, Z0, Z1 = -44, -20.5, 29.4, 42.6; PW = int((Z1 - Z0) * S); W, H = PW + 560, int((X1 - X0) * S)
im = Image.new('RGB', (W, H), (18, 21, 30)); d = ImageDraw.Draw(im); px = lambda x, z: ((Z1 - z) * S, (x - X0) * S)
F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n)
def rect(x0, x1, z0, z1, fill, o=(8, 9, 14)): a, c = px(x0, z1), px(x1, z0); d.rectangle([min(a[0], c[0]), a[1], max(a[0], c[0]), c[1]], fill=fill, outline=o)
rect(-42.6, -24.6, 30.2, 41.8, (40, 44, 54)); rect(-24, X1, 33.3, 36.3, (40, 44, 54))
for b in sorted([b for b in B if (b.get('s') or b.get('cy')) and b['lo'][1] < 3 and b['hi'][1] < 6 and b['k'] != 1 and not b.get('lt')], key=lambda b: b['hi'][1]):
    c = tuple(min(255, int(60 + 330 * v)) for v in b['c']); lo, hi = b['lo'], b['hi']
    if b.get('cy'): a, e = px(lo[0], hi[2]), px(hi[0], lo[2]); d.ellipse([a[0], a[1], e[0], e[1]], fill=c, outline=(8, 9, 14))
    else: rect(lo[0], hi[0], lo[2], hi[2], (60, 210, 220) if b['k'] == 3 else (255, 160, 70) if b['k'] == 8 else (200, 150, 60) if b['k'] == 7 else c)
a, c = px(-36.6, 41.8), px(-24.6, 39.0); d.rectangle([a[0], a[1], c[0], c[1]], outline=(255, 210, 80), width=5)
for x, z in [(-27.6, 34), (-31.6, 33.2), (-31.6, 36.6), (-35.4, 37.2), (-40.2, 34.9)]: a, c = px(x - 1.2, z + .13), px(x + 1.2, z - .13); d.rectangle([a[0], a[1], c[0], c[1]], outline=(150, 255, 120), width=2)
a, c = px(-21.4, 35.1), px(-41.6, 35.1); d.line([a[0], a[1], c[0], c[1]], fill=(255, 90, 190), width=5); d.polygon([(c[0], c[1] - 24), (c[0] - 14, c[1]), (c[0] + 14, c[1])], fill=(255, 90, 190))
def lab(x, z, t, u, c):
    p = px(x, z); d.line([p[0], p[1], PW + 14, p[1]], fill=(120, 126, 140)); d.ellipse([p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5], fill=c); d.text((PW + 20, p[1] - 14), t, font=F(21), fill=c); d.text((PW + 20, p[1] + 10), u, font=F(15), fill=(165, 170, 182))
P, C_, Y, G = (255, 130, 210), (110, 235, 230), (255, 205, 90), (165, 255, 140)
lab(-42.6, 34.8, 'FRONT DOORS: slide open, 3.2 x 4.4 m', 'the real street behind them; boards over them', P); lab(-40.2, 34.9, 'the big tube over the doorway', '', G); lab(-41, 38.8, 'snack shelf, tight on the left', '', Y); lab(-38.9, 40.9, 'THE STAIRS', 'walk up, no jump needed', Y); lab(-36, 40.4, 'THE BALCONY (yellow line)', '12 m long, 3.6 m up; the claw machine is under it', Y)
lab(-34.6, 31.3, 'FRIDGE WALL: ten doors', 'cyan, pink and yellow', C_); lab(-32.6, 36.6, 'low shelves, two islands with a gap', '', Y); lab(-31.4, 38.5, 'hot food', '', Y); lab(-28.6, 38.3, 'COUNTER + clerk (a stand-in)', 'MORE hangs over it', P); lab(-24.3, 35.5, 'THE SECOND DOOR: just opens', 'can shut behind her for the swap', (235, 238, 245)); lab(-22, 35.8, 'the tunnel from the alley', '', (235, 238, 245))
d.line([24, H - 40, 24 + 5 * S, H - 40], fill=(220, 224, 235), width=3); d.text((24, H - 34), '5 m     room 18 x 11.6 m, 7 m high', font=F(20), fill=(220, 224, 235)); im.save(sys.argv[2], quality=88)
