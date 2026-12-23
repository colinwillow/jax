#!/usr/bin/env python3
"""THE OLD STOCK PICTURES OUT, COLIN'S CARVED ONES IN (docs/PAINTED_STYLE.md): python3 tools/decals/replace.py
Repaints single cells of the sheets that were there before. Always starts from the *_old.webp next to each (= what STREET ART: OLD shows), so it can run again. Same cells, same sizes: no code changes, no memory.
  images/street/sheet1 + sheet2 (street things)   images/mart/mart_atlas (HOPS, CRUMBS)   textures/graffiti_atlas (car paint, one channel)   images/street/carved_small (the pictures code-drawn boards ask for: src/03e_carved.js)"""
import json, os, shutil
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); os.chdir(R)
def alone(c):   # the picture without what leans in from the next cell: a small piece that touches the cell's edge
    a = np.array(c); L, n = ndimage.label(a[..., 3] > 40); H, W = L.shape; sz = np.bincount(L.ravel())
    for i, b in enumerate(ndimage.find_objects(L), 1):
        if sz[i] < sz[1:].max() * .12 and (b[0].start < 3 or b[1].start < 3 or b[0].stop > H - 3 or b[1].stop > W - 3): a[..., 3][ndimage.binary_dilation(L == i, iterations=3)] = 0
    c = Image.fromarray(a); return c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
CFG = json.load(open('tools/decals/sheets.json')); PIC = {}
for s in CFG['sheets']:
    im = Image.open(s['file']).convert('RGBA'); nx, ny = s['grid']; w, h = im.width // nx, im.height // ny
    for i, d in enumerate(s['ids']):
        if d: c = im.crop((i % nx * w, i // nx * h, i % nx * w + w, i // nx * h + h)); PIC[d.split(':')[0]] = alone(c)
def fit(n, w, h, r=0):
    p = PIC[n].rotate(r, expand=True, resample=Image.BICUBIC) if r else PIC[n]; k = min(w / p.width, h / p.height); return p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS)
def put(A, n, x0, y0, x1, y1, r=0): p = fit(n, x1 - x0, y1 - y0, r); A.alpha_composite(p, (round((x0 + x1 - p.width) / 2), round((y0 + y1 - p.height) / 2)))
def old(f):
    o = f[:-5] + '_old.webp'
    if not os.path.exists(o): shutil.copy(f, o)
    return Image.open(o)
# street things: each cell keeps its box, so nothing on the things moves. A list = a little heap of them
CELLS = {'sheet1': {'skull': 'skull', 'face': 'dizzy', 'bowl': 'noodles', 'burger': 'burger', 'coffee': 'can', 'eye': 'lasheye', 'paper': ['patchcat', 'zee', 'bones', 'moon'], 'tag': 'zag'},
         'sheet2': {'mouth': 'grin', 'nope': 'wave', 'robot': 'flowerskull', 'grump': 'block', 'puffer': 'fishbone'}}
for s, m in CELLS.items():
    f = f'images/street/{s}.webp'; A = old(f).convert('RGBA'); J = json.load(open(f'images/street/{s}.json'))
    for k, n in m.items():
        b = [round(v * A.width) for v in J[k]]; A.paste((0, 0, 0, 0), (b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3)); w, h = b[2] - b[0], b[3] - b[1]
        if isinstance(n, str): put(A, n, *b)
        else:
            for i, q in enumerate(n): x, y = b[0] + (i % 2) * w * .44, b[1] + (i // 2) * h * .44; put(A, q, round(x), round(y), round(x + w * .56), round(y + h * .56), [8, -10, -12, 6][i])
    if s == 'sheet1': J2 = J['fries']; x0, y0, x1, y1 = [v * 1024 for v in J2]; cx, cy = (x0 + x1) / 2, y0 + (y1 - y0) * .72; ImageDraw.Draw(A).ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=(232, 220, 196, 255)); put(A, 'grin', round(cx - 36), round(cy - 32), round(cx + 36), round(cy + 32))
    if s == 'sheet2': x0, y0, x1, y1 = [v * 1024 for v in J['mail']]; cx, cy = (x0 + x1) / 2, y0 + (y1 - y0) * .60; put(A, 'skull', round(cx - 23), round(cy - 25), round(cx + 23), round(cy + 25))
    A.save(f, quality=90, method=6)
# the mart: frogs on HOPS, the toaster on CRUMBS
A = old('images/mart/mart_atlas.webp').convert('RGBA'); d = ImageDraw.Draw(A)
for i, bg, n in ((6, (240, 60, 150), 'frog'), (7, (104, 60, 190), 'toaster')): x = i * 128; d.rectangle([x + 22, 864 + 56, x + 101, 864 + 138], fill=bg); put(A, n, x + 18, 864 + 58, x + 106, 864 + 138)
A.convert('RGB').save('images/mart/mart_atlas.webp', quality=90, method=6)
# car paint: white paint on black, one channel. The ink lines stay open; splat, dry brush, drips and stencil dust stay
A = old('textures/graffiti_atlas.webp').convert('L')
for i, n in {0: 'zag', 1: 'zee', 2: 'wave', 3: 'twosnake', 4: 'hornskull', 5: 'patchcat', 6: 'gloop', 7: 'target', 8: 'crow', 9: 'sun', 10: 'arrow', 11: 'lasheye'}.items():
    p = fit(n, 440, 440); L = p.convert('RGB').convert('HSV').getchannel('V').point(lambda v: max(0, min(255, int((v - 70) * 2.6)))); c = Image.new('L', (512, 512), 0); c.paste(L, ((512 - p.width) // 2, (512 - p.height) // 2), p.getchannel('A')); A.paste(c, (i % 4 * 512, i // 4 * 512))
A.convert('RGB').save('textures/graffiti_atlas.webp', quality=82, method=6)
# for boards + stickers drawn in code: 8 x 3 cells of 128
S = 'patchcat shoe dizzy bulb hornskull tooth lasheye moon gloop zag zee crow toaster burger fishbone bones twosnake arrow grin eyehand can noodles wave wisp'.split(); A = Image.new('RGBA', (1024, 384), (0, 0, 0, 0))
for i, n in enumerate(S): x, y = i % 8 * 128, i // 8 * 128; put(A, n, x + 3, y + 3, x + 125, y + 125)
A.save('images/street/carved_small.webp', quality=88, method=6); open('images/street/carved_small.json', 'w').write(json.dumps(S))
for f in ('images/street/sheet1.webp', 'images/street/sheet2.webp', 'images/mart/mart_atlas.webp', 'textures/graffiti_atlas.webp', 'images/street/carved_small.webp'): print(f, os.path.getsize(f) // 1024, 'kB')
