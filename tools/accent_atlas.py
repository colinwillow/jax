#!/usr/bin/env python3
"""ACCENT ATLAS (the painted accent layer): 16 stencils in a 4x4 grid, 256 px each, 1024 px, written to textures/accent_atlas.webp.
R = PAINT mask (soft painterly edge, chipped), G = GLOW mask. Cells 0..11 are paint (R), 12..15 glow (G).
  0-3  brush patches (her pale-pink armour patches: irregular, camo-like, chipped edges)
  4-5  drips (a patch with runs down)          6-7  brush daubs (long strokes with bristle streaks)
  8    chevrons      9  hazard stripes   10  panel number      11  scuffed ring of paint
  12   glow RING     13  glow STRIP      14  panel LIGHTS (dots)   15  glow CORNER bracket
Seeded, so the atlas is the same every run.   python3 tools/accent_atlas.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
rng = np.random.default_rng(7); S = 256
yy, xx = np.mgrid[0:S, 0:S] / S

def vnoise(f, seed):
    r = np.random.default_rng(seed); g = r.random((f + 2, f + 2))
    x, y = xx * f, yy * f; i, j = x.astype(int), y.astype(int); fx, fy = x - i, y - j
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b, c, d = g[j, i], g[j, i + 1], g[j + 1, i], g[j + 1, i + 1]
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy

def fbm(seed, f=4, o=4):
    t, w, n = 0, .5, 0
    for k in range(o): t += vnoise(f * 2 ** k, seed + k) * w; n += w; w *= .5
    return t / n

def soft(m, r=1.2): return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))) / 255.

def fade(m):  # keep every stencil off the cell border (so no bleed into the neighbour)
    e = np.minimum(np.minimum(xx, 1 - xx), np.minimum(yy, 1 - yy)); return m * np.clip(e / .06, 0, 1)

def patch(seed, n=5, warp=.12):
    r = np.random.default_rng(seed); f = np.full((S, S), -9.)
    wx, wy = (fbm(seed + 50, 3) - .5) * warp * 2, (fbm(seed + 60, 3) - .5) * warp * 2
    for _ in range(n):
        cx, cy, rx, ry, a = r.uniform(.32, .68), r.uniform(.32, .68), r.uniform(.1, .22), r.uniform(.07, .17), r.uniform(0, np.pi)
        X, Y = xx + wx - cx, yy + wy - cy; u, v = X * np.cos(a) + Y * np.sin(a), -X * np.sin(a) + Y * np.cos(a)
        f = np.maximum(f, 1 - (u / rx) ** 2 - (v / ry) ** 2)
    edge = fbm(seed + 9, 12, 3)
    m = (f + (edge - .5) * .55 > .08).astype(float)
    chips = fbm(seed + 20, 24, 2) > .74; m[chips & (f < .35)] = 0      # chipped paint at the rim
    m *= .82 + .18 * fbm(seed + 30, 8, 3)                              # brush value inside
    return soft(m, .9)

def drips(seed):
    m = patch(seed, 4); r = np.random.default_rng(seed + 1)
    for _ in range(4):
        x0, w = r.uniform(.35, .65), r.uniform(.012, .028); y0 = .5; y1 = r.uniform(.72, .9)
        run = (np.abs(xx - x0 - (yy - y0) * .02) < w * (1 - (yy - y0) / (y1 - y0) * .4)) & (yy > y0) & (yy < y1)
        bead = ((xx - x0) ** 2 + (yy - y1) ** 2) < (w * 1.5) ** 2
        m = np.maximum(m, soft((run | bead).astype(float), .7) * .9)
    return m

def daub(seed):
    r = np.random.default_rng(seed); a = r.uniform(-.5, .5); X, Y = xx - .5, yy - .5
    u, v = X * np.cos(a) + Y * np.sin(a), -X * np.sin(a) + Y * np.cos(a)
    body = (np.abs(v) < .16 * (1 - (u / .4) ** 2)) & (np.abs(u) < .4)
    bristle = vnoise(60, seed) * .5 + .5 * np.sin(v * 180 + vnoise(8, seed + 3) * 4) * .5 + .25
    m = body * (bristle > .3) * (.7 + .3 * fbm(seed + 4, 6))
    end = (np.abs(u) > .3) & (fbm(seed + 5, 20, 2) > .55); m[end] = 0
    return soft(m, .8)

def img_mask(draw_fn, blur=1.0, rough=True, seed=0):
    im = Image.new('L', (S, S), 0); draw_fn(ImageDraw.Draw(im)); m = np.asarray(im) / 255.
    if rough: m = m * (fbm(seed, 16, 2) > .32) * (.8 + .2 * fbm(seed + 1, 6))   # worn paint
    return soft(m, blur)

cells = [patch(1), patch(2, 6), patch(3, 4, .18), patch(4, 7),
         drips(5), drips(6), daub(7), daub(8),
         img_mask(lambda d: [d.line([(60 + i * 46, 170), (100 + i * 46, 86), (140 + i * 46, 170)], fill=255, width=20) for i in range(2)], seed=40),
         img_mask(lambda d: [d.polygon([(30 + i * 52, 200), (66 + i * 52, 200), (130 + i * 52, 56), (94 + i * 52, 56)], fill=255) for i in range(3)], seed=41),
         None,
         img_mask(lambda d: (d.ellipse((58, 58, 198, 198), outline=255, width=24)), seed=43)]
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 120)
except Exception: font = ImageFont.load_default()
cells[10] = img_mask(lambda d: d.text((40, 60), '07', fill=255, font=font), seed=42)
glow = [img_mask(lambda d: d.ellipse((70, 70, 186, 186), outline=255, width=14), blur=2.5, rough=False),
        img_mask(lambda d: d.rounded_rectangle((28, 112, 228, 144), 14, fill=255), blur=2.5, rough=False),
        img_mask(lambda d: [d.ellipse((50 + i * 58, 110, 86 + i * 58, 146), fill=255) for i in range(3)], blur=2.5, rough=False),
        img_mask(lambda d: (d.line([(60, 196), (60, 60), (196, 60)], fill=255, width=16)), blur=2.5, rough=False)]
A = np.zeros((1024, 1024, 3), np.uint8)
for k in range(16):
    cx, cy = (k % 4) * S, (k // 4) * S
    if k < 12: A[cy:cy + S, cx:cx + S, 0] = (fade(cells[k]) * 255).astype(np.uint8)
    else: A[cy:cy + S, cx:cx + S, 1] = (fade(glow[k - 12]) * 255).astype(np.uint8)
Image.fromarray(A).save('textures/accent_atlas.webp', lossless=True)
print('textures/accent_atlas.webp', A.shape)
