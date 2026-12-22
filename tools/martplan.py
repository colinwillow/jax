# THE MART's top-down plan from its own boxes: python3 tools/martplan.py <plan.json from martshot.mjs> <out.webp>. Her way in is at the bottom, the street at the top (as she walks it)
import json, sys
from PIL import Image, ImageDraw, ImageFont
B = json.load(open(sys.argv[1])); S = 62; X0, X1, Z0, Z1 = -40.6, -17.4, 28.9, 38.9; W, H = int((Z1 - Z0) * S) + 520, int((X1 - X0) * S)
im = Image.new('RGB', (W, H), (18, 21, 30)); d = ImageDraw.Draw(im); px = lambda x, z: ((Z1 - z) * S, (x - X0) * S)   # her left (fridges, +z) is on the left
try: F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n); F(10)
except Exception: F = lambda n: ImageFont.load_default(n)
def rect(b, fill, o=None): a, c = px(b['lo'][0], b['hi'][2]), px(b['hi'][0], b['lo'][2]); d.rectangle([a[0], a[1], c[0], c[1]], fill=fill, outline=o)
for x in range(-39, -18):
    for k in range(int(8.1 / .6) + 1):
        for j in (0, .6):
            if x + j < -24.05: z = 29.8 + k * .6; rect({'lo': [x + j, 0, z], 'hi': [min(x + j + .6, -24), 0, min(z + .6, 37.9)]}, (52, 56, 66) if (int((x + j + 40) / .6 + .01) + k) % 2 else (38, 42, 51))
rect({'lo': [-24, 0, 33.3], 'hi': [-18, 0, 36.3]}, (44, 40, 52))
col = {3: (70, 215, 205), 4: (200, 70, 170), 5: (235, 245, 235), 6: (240, 90, 120), 7: (205, 130, 50), 8: (255, 165, 60)}
for b in sorted(B, key=lambda b: b['hi'][1]):
    if b['k'] in (1, 2) or b['lo'][1] > 3 or (b.get('nc') and b['hi'][1] > 3.3 and b['k'] == 0 and b['lo'][1] == 0): continue
    c = col.get(b['k']) or tuple(int(min(1, v * 1.5 + .12) * 255) for v in b['c']); rect(b, c, (10, 11, 16))
for b in B:
    if b.get('nc') and b['k'] == 0 and b['lo'][1] == 0 and b['hi'][1] >= 3: rect(b, (112, 118, 140))
for x, on in ((-35.8, 1), (-32, 1), (-28.2, 0)): a, c = px(x - .11, 36), px(x + .11, 33.6); d.rectangle([a[0], a[1], c[0], c[1]], outline=(180, 255, 235) if on else (110, 115, 120), width=2)
def arrow(x0, x1, z, c): a, e = px(x0, z), px(x1, z); d.line([a, e], fill=c, width=5); d.polygon([(e[0] - 13, e[1] + 22), (e[0] + 13, e[1] + 22), (e[0], e[1] - 4)], fill=c)
arrow(-20.5, -37.2, 35.1, (255, 90, 190)); R = int((Z1 - Z0) * S) + 12
def lab(x, t, s='', to=None, c=(230, 235, 245)):
    y = px(x, 0)[1]; d.text((R, y - 12), t, font=F(21), fill=c); d.text((R, y + 14), s, font=F(15), fill=(150, 158, 175))
    if to: q = px(*to); d.line([(R - 6, y), q], fill=(120, 130, 150), width=1); d.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill=c)
lab(-39.6, 'FRONT DOORS: glass, 2.4 x 2.5 m', 'shut for now; the street behind is painted light', (-39, 34.3), (240, 130, 215)); lab(-38, 'pink + teal screens over the glass', '', (-38.5, 32.3)); lab(-36.4, 'FRIDGE WALL (her left): 9 m, 6 doors', 'the main light of the room', (-35.4, 37.1), (110, 235, 225)); lab(-34.6, 'counter: food warmer, till, cashier', '1 m high: the camera sees over it', (-34, 32.7), (255, 190, 110)); lab(-32.8, 'goods wall + two screens', '', (-32.6, 30))
lab(-31, 'THE LANE: 4 m clear', 'from the way in straight to the doors', (-30.4, 34.4), (255, 120, 200)); lab(-28.9, 'tubes: two live, this one dead', '', (-28.2, 34)); lab(-27, 'low aisle (1.3 m): a second lane', '', (-26.6, 32), (255, 190, 110)); lab(-24.4, 'OPENING 2.2 x 3 m, plain, no door', 'wide + high so the camera follows her in', (-24.3, 34.4)); lab(-22.9, 'KEYPAD SPOT (blank plate)', 'tunnel end wall, beside the opening', (-23.95, 33.65), (255, 225, 120)); lab(-20.6, 'the tunnel from the alley door', '', (-20.4, 34))
d.line([px(-19, 38.6), px(-24, 38.6)], fill=(200, 205, 220), width=3); a = px(-21.5, 38.5); d.text((a[0] + 6, a[1] - 10), '5 m', font=F(18), fill=(200, 205, 220)); d.text((14, H - 34), 'THE MART, step 1: room 14.4 x 8.1 m, ceiling 3.6 m', font=F(20), fill=(230, 235, 245)); im.save(sys.argv[2], quality=88)
