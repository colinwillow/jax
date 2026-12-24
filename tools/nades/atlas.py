# THE GRENADES' ONE SHEET (docs/GRENADES.md): python3 -I tools/nades/atlas.py <painted 4x4 sheet.png> images/nades/nades.webp
# 512 x 512: the 16 painted cells at 108 px, a column of eyes at the right, a row of plain colours at the bottom. Cell names: NDA in src/16x_nades.js
import sys, math
from PIL import Image, ImageDraw, ImageFilter
src = Image.open(sys.argv[1]).convert('RGB'); W = src.width // 4; out = Image.new('RGB', (512, 512), '#160c1c')
for i in range(16):
    x, y = i % 4 * W, i // 4 * W; g = int(W * .02); out.paste(src.crop((x + g, y + g, x + W - g, y + W - g)).resize((108, 108), Image.LANCZOS), (i % 4 * 108, i // 4 * 108))
def eye(col, hot, pupil):   # wide on its plate (.92 x .76): drawn that much narrower
    S = 4; n = 72 * S; im = Image.new('RGB', (n, n), '#1a1022'); d = ImageDraw.Draw(im); c = n / 2
    def el(rx, ry, f, ox=0, oy=0): d.ellipse((c + ox - rx * n, c + oy - ry * n, c + ox + rx * n, c + oy + ry * n), fill=f)
    d.rectangle((0, 0, n, n * .05), fill='#6a6078'); d.rectangle((0, n * .95, n, n), fill='#0c0610')
    el(.40, .47, '#5a5068'); el(.375, .445, '#0c0610'); el(.33, .395, col)
    for k in range(18):     # the painter's strokes round the iris
        a = k / 18 * math.tau; r0, r1 = .22, .33
        d.line((c + math.cos(a) * r0 * n * .83, c + math.sin(a) * r0 * n, c + math.cos(a + .1) * r1 * n * .83, c + math.sin(a + .1) * r1 * n), fill=tuple(int(v * .62) for v in Image.new('RGB', (1, 1), col).getpixel((0, 0))), width=5)
    el(.21, .25, hot)
    if pupil == 'slit': d.polygon([(c, c - .27 * n), (c + .075 * n, c), (c, c + .27 * n), (c - .075 * n, c)], fill='#0c0610')
    elif pupil == 'dot': el(.1, .12, '#0c0610')
    else:
        for r in (.8, -.8): d.line((c - math.cos(r) * .15 * n, c - math.sin(r) * .19 * n, c + math.cos(r) * .15 * n, c + math.sin(r) * .19 * n), fill='#0c0610', width=int(n * .07))
    el(.05, .06, '#ffffff', -.12 * n, -.16 * n); return im.resize((72, 72), Image.LANCZOS)
for i, a in enumerate([('#22f26a', '#b8ffd0', 'slit'), ('#ffc81e', '#fff0a0', 'slit'), ('#ff2418', '#ffb0a0', 'x'), ('#2cf0ff', '#d8fdff', 'slit'), ('#a04bff', '#e6ccff', 'dot'), ('#ff7a14', '#ffe08a', 'dot')]): out.paste(eye(*a), (436, i * 72 + 2))
d = ImageDraw.Draw(out)
for i, c in enumerate(['#120a18', '#2b2336', '#8f84a0', '#c9c2d4', '#e8147f', '#ff8ac4', '#efe6d6', '#a8ea1e', '#f2ae18', '#7a4bd0', '#ff2418', '#ff7a14', '#fff4e6']): d.rectangle((i * 38, 440, i * 38 + 35, 440 + 32), fill=c)
out.save(sys.argv[2], quality=92, method=6); print('sheet', out.size)
