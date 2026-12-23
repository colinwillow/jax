#!/usr/bin/env python3
"""Packs the UI kit's one sheet (images/ui/kit/sheet.webp) and writes its cut list into src/08m_uikit.js (the UKBOX line).
   python3 tools/uikit_pack.py    reads images/reference/bigpush/menus/{parts,letters,frame}.webp (docs/UI_KIT.md)"""
import json
from PIL import Image, ImageChops
R = 'images/reference/bigpush/menus/'
def load(n):
    i = Image.open(R + n + '.webp').convert('RGBA'); a = i.getchannel('A').point(lambda v: 0 if v < 70 else 255 if v > 225 else v); i.putalpha(a); return i
P, L, F = load('parts'), load('letters'), load('frame').resize((512, 512), Image.LANCZOS)
def cell(src, cols, rows, k):
    w, h = src.width / cols, src.height / rows; c, r = k % cols, k // cols
    q = src.crop((round(c * w), round(r * h), round((c + 1) * w), round((r + 1) * h))); m = q.getchannel('A').point(lambda v: 255 if v > 90 else 0)
    return q, m.getbbox()
def keep_big(im, least=40, edge=False):
    """drops specks (loose dots of ink) so a part's box is the part itself"""
    from collections import deque
    a = im.getchannel('A').load(); W, H = im.size; seen = bytearray(W * H); px = im.load(); n = 0
    for y in range(H):
        for x in range(W):
            if a[x, y] > 60 and not seen[y * W + x]:
                q = deque([(x, y)]); seen[y * W + x] = 1; g = []
                while q:
                    cx, cy = q.popleft(); g.append((cx, cy))
                    for nx, ny in ((cx+1,cy),(cx-1,cy),(cx,cy+1),(cx,cy-1)):
                        if 0 <= nx < W and 0 <= ny < H and not seen[ny*W+nx] and a[nx, ny] > 60: seen[ny*W+nx] = 1; q.append((nx, ny))
                if len(g) < least or (edge and len(g) < 7000 and any(y2 < 1 or y2 >= H - 1 for _, y2 in g)):   # specks, and the neighbour's edge
                    for x2, y2 in g: px[x2, y2] = (0, 0, 0, 0)
    return im
def part(k, least=60):
    q, _ = cell(P, 4, 3, k); q = keep_big(q, least, True); return q.crop(q.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox())
def nine(im, s, W, H):
    l, t, r, b = s; w, h = im.size; o = Image.new('RGBA', (W, H))
    xs, ys = [(0, l), (l, w - r), (w - r, w)], [(0, t), (t, h - b), (h - b, h)]; xd, yd = [(0, l), (l, W - r), (W - r, W)], [(0, t), (t, H - b), (H - b, H)]
    for a, c in zip(xs, xd):
        for e, f in zip(ys, yd): o.paste(im.crop((a[0], e[0], a[1], e[1])).resize((c[1] - c[0], f[1] - f[0]), Image.LANCZOS), (c[0], f[0]))
    return o
out = {}
head, plate, green, tag, mapf, tapeC, tapeP, drip, torn, dots, splat, close = (part(k, 12 if k in (9, 10) else 60) for k in range(12))
mapf = keep_big(P.crop((0, 300, 384, 640)), 7000); mapf = mapf.crop(mapf.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox())   # it reaches over its cell's top edge
out.update(head=head, plate=plate, green=green, tag=tag, map=mapf, tapeC=tapeC, tapeP=tapeP, drip=drip, close=close)
# the middle card: the plate opened to a square, a bent corner at the lower right (the poster's own, flipped, its paper inked dark), halftone in the lower left
S = 360; clean = plate.copy(); __import__('PIL.ImageDraw', fromlist=['x']).Draw(clean).polygon([(20, 26), (32, 17), (232, 17), (296, 68), (296, 108), (20, 108)], fill=(15, 9, 29, 255))
card = nine(clean, (50, 66, 100, 40), S, S); px = card.load()
f = torn.crop((torn.width - 124, 0, torn.width, 118)).transpose(Image.FLIP_TOP_BOTTOM); fp = f.load(); fw, fh = f.size
for y in range(fh):
    for x in range(fw):
        r, g, b, a = fp[x, y]
        if a > 90 and r > g * 1.35 and b > g * 1.2: k = .2; fp[x, y] = (round(18 * (.7 + g / 220)), round(10 * (.7 + g / 220)), round(34 * (.7 + g / 220)), a)
# only the fold's own triangle replaces the plate's corner
ox, oy = S - fw - 2, S - fh - 2
for y in range(fh):
    for x in range(fw):
        d = (x / fw) + (y / fh)                      # past the diagonal of the bend: the poster decides, transparent or fold
        if d > .92:
            r, g, b, a = fp[x, y]; px[ox + x, oy + y] = (r, g, b, a) if a > 90 else (0, 0, 0, 0)
for y in range(S):
    for x in range(S): px[x, y] = (0, 0, 0, 0) if (x > ox + 12 and y > S - 4) or (y > oy and x > S - 3) else px[x, y]
d = dots.resize((150, 150), Image.LANCZOS); da = d.getchannel('A').point(lambda v: int(v * .34)); d.putalpha(da); lay = Image.new('RGBA', (S, S)); lay.paste(d, (-34, S - 122)); lay.putalpha(ImageChops.multiply(lay.getchannel('A'), card.getchannel('A')))
inn = Image.new('L', (S, S)); inn.paste(255, (20, 20, S - 20, S - 22)); lay.putalpha(ImageChops.multiply(lay.getchannel('A'), inn)); card.alpha_composite(lay)
out['card'] = card
# the big frame: the painted metal bezel, its middle filled
big = Image.new('RGBA', F.size); ImgD = __import__('PIL.ImageDraw', fromlist=['x']).Draw(big); ImgD.polygon([(60, 22), (452, 22), (490, 60), (490, 452), (452, 490), (60, 490), (22, 452), (22, 60)], fill=(13, 7, 26, 247)); big.alpha_composite(F); out['frame'] = big.resize((384, 384), Image.LANCZOS)
names = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!+-/'
for i, ch in enumerate(names):
    q, b = cell(L, 8, 5, i); q = keep_big(q, 200); b = q.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox(); q = q.crop(b); out['_' + ch] = q.resize((round(q.width * .75), round(q.height * .75)), Image.LANCZOS)
e = out['_!']; out['_.'] = e.crop((0, round(e.height * .68), round(e.width * .62), e.height)); out['_.'] = out['_.'].crop(out['_.'].getbbox())
# shelves, tallest first
W = 1024; x = y = sh = 0; box = {}; order = sorted(out, key=lambda k: -out[k].height)
for k in order:
    im = out[k]
    if x + im.width + 2 > W: x = 0; y += sh + 2; sh = 0
    box[k] = [x, y, im.width, im.height]; x += im.width + 2; sh = max(sh, im.height)
sheet = Image.new('RGBA', (W, y + sh))
for k, (x, y, w, h) in box.items(): sheet.paste(out[k], (x, y))
import os; os.makedirs('images/ui/kit', exist_ok=True); sheet.save('images/ui/kit/sheet.webp', quality=86, method=6, alpha_quality=90)
print(sheet.size, os.path.getsize('images/ui/kit/sheet.webp'))
import re; M = 'src/08m_uikit.js'; t = open(M).read(); open(M, 'w').write(re.sub(r'const UKBOX = .*', lambda m: 'const UKBOX = ' + json.dumps(box, separators=(',', ':')) + ';', t, count=1))
