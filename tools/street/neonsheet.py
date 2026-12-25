#!/usr/bin/env python3
# THE NEON SIGNS' METAL (docs/NEON_SIGNS.md): python3 tools/street/neonsheet.py [preview.png]   4 x 4 cells of 512 px, dark rusty iron with chipped leftovers of paint, made from paintings we have -> images/street/neonmetal.{webp,ktx2}
# What each cell is called: OWN in src/street/neon.js. Rims, bolts, ink lines and chips are drawn here; the scratches and stains are the painted ones.
import subprocess, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); C = 512; rng = np.random.default_rng(7)
def sheet(f):
    im = Image.open(f).convert('RGB'); w = im.width / 4
    return lambda i, m=8: im.crop((round(i % 4 * w) + m, round(i // 4 * w) + m, round(i % 4 * w + w) - m, round(i // 4 * w + w) - m)).resize((C, C), Image.LANCZOS)
SF, PN, TH = sheet('images/reference/style_guide/sheets/surfaces_painted.webp'), sheet('images/reference/bigpush/downtown/art/panels_painted.webp'), sheet('images/reference/bigpush/downtown/art/things_painted.webp')
ar = lambda im: np.asarray(im.convert('RGB'), np.float32) / 255
im_ = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
def noise(seed, big=48):
    r = np.random.default_rng(seed); o = np.zeros((C, C), np.float32)
    for s, k in ((big, .6), (big // 3, .28), (big // 9, .12)):
        n = max(2, C // s); g = r.random((n, n)).astype(np.float32); o += k * np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((C, C), Image.BICUBIC), np.float32) / 255
    o -= o.min(); return o / o.max()
def ramp(l, cols): x = np.linspace(0, 1, len(cols)); return np.stack([np.interp(l, x, [c[k] / 255 for c in cols]) for k in range(3)], -1)
def iron(seed, light=1.):
    """dark plum-brown iron: the painted rust's own stains, its orange kept only in spots"""
    a = ar(SF(6)); b = ar(SF(4)); r = seed % 4; a = np.rot90(a, r).copy(); l = a.mean(-1) * .75 + np.rot90(b, r).mean(-1) * .5
    l = np.clip((l - l.min()) / (np.percentile(l, 99) - l.min()), 0, 1); base = ramp(l, [(9, 6, 10), (42, 25, 31), (74, 46, 49), (112, 72, 66), (164, 116, 98)])
    m = np.clip((noise(seed + 90, 120) - .60) * 9, 0, 1)[..., None]; base = base * (1 - m) + (base * .55 + a * np.array([.42, .34, .30])) * m; return base * light
def chips(base, paint, seed, amount, big=70):
    """old paint left on it in patches: hard edges, an ink line, a worn bright rim"""
    p = ar(paint); n = noise(seed, big); t = np.quantile(n, 1 - amount); grey = (np.abs(p - p.mean(-1, keepdims=True)).max(-1) > .10); on = ((n > t) & grey).astype(np.uint8) * 255; M = Image.fromarray(on).filter(ImageFilter.MedianFilter(5))
    e = np.asarray(M.filter(ImageFilter.MaxFilter(5)), np.float32) / 255 - np.asarray(M, np.float32) / 255; rim = np.asarray(M, np.float32) / 255 - np.asarray(M.filter(ImageFilter.MinFilter(3)), np.float32) / 255
    m = (np.asarray(M, np.float32) / 255)[..., None]; dirt = .62 + .38 * noise(seed + 3, 60)[..., None]; o = base * (1 - m) + p * dirt * m * .88; o = o * (1 - .75 * e[..., None]); return o + rim[..., None] * p * .35
def rim(a, x0, y0, x1, y1, w=16, k=1.):
    """a bevelled edge round a plate: light from the upper left, ink outside and inside"""
    im = im_(a); L = Image.new('L', im.size, 128); d = ImageDraw.Draw(L)
    d.polygon([(x0, y0), (x1, y0), (x1 - w, y0 + w), (x0 + w, y0 + w)], fill=218); d.polygon([(x0, y0), (x0 + w, y0 + w), (x0 + w, y1 - w), (x0, y1)], fill=185); d.polygon([(x1, y0), (x1, y1), (x1 - w, y1 - w), (x1 - w, y0 + w)], fill=74); d.polygon([(x0, y1), (x1, y1), (x1 - w, y1 - w), (x0 + w, y1 - w)], fill=50)
    g = (np.asarray(L, np.float32) / 255 - .5)[..., None] * 2; a = np.where(g > 0, a * (1 + g * 1.1 * k) + g * .07 * k, a * (1 + g * .8 * k)); im = im_(a); d = ImageDraw.Draw(im); ink = (7, 4, 9)
    d.rectangle((x0, y0, x1, y1), outline=ink, width=max(3, w // 3)); d.rectangle((x0 + w, y0 + w, x1 - w, y1 - w), outline=(16, 9, 14), width=max(2, w // 5)); return ar(im)
def bolts(a, P, r=13, c=(122, 84, 78)):
    im = im_(a); d = ImageDraw.Draw(im)
    for x, y in P: d.ellipse((x - r - 4, y - r - 3, x + r + 4, y + r + 6), fill=(8, 5, 9)); d.ellipse((x - r, y - r, x + r, y + r), fill=c); d.ellipse((x - r * .75, y - r * .8, x + r * .35, y + r * .2), fill=tuple(min(255, int(v * 1.55)) for v in c)); d.line((x - r * .5, y + r * .5, x + r * .5, y - r * .4), fill=(20, 12, 16), width=3)
    return ar(im)
def lines(a, L, w=5, lite=True):
    im = im_(a); d = ImageDraw.Draw(im)
    for p in L:
        if lite: d.line([(x + w * .8, y + w * .8) for x, y in p], fill=(120, 80, 74), width=2)
        d.line(p, fill=(7, 4, 9), width=w)
    return ar(im)
def drips(a, seed, n=9):
    r = np.random.default_rng(seed); im = Image.new('L', (C, C), 0); d = ImageDraw.Draw(im)
    for _ in range(n): x, y, h = r.integers(20, C - 20), r.integers(0, 300), r.integers(60, 220); d.line((x, y, x, y + h), fill=int(r.integers(90, 190)), width=int(r.integers(3, 10)))
    return a * (1 - .55 * np.asarray(im.filter(ImageFilter.GaussianBlur(2.2)), np.float32)[..., None] / 255)
def grade(im, l=1., sat=.55, tint=(1.05, .86, .88)):
    a = ar(im); g = a.mean(-1, keepdims=True); return (g + (a - g) * sat) * np.array(tint) * l
K = [None] * 16; Z = 44; cor = [(Z, Z), (C - Z, Z), (Z, C - Z), (C - Z, C - Z)]
K[0] = bolts(rim(drips(iron(1), 1), 4, 4, C - 5, C - 5, 22), cor)
a = lines(drips(iron(2, .95), 5), [[(0, 170), (210, 150), (C, 205)], [(210, 150), (190, C)], [(190, 350), (C, 372)]], 7); K[1] = bolts(rim(a, 2, 2, C - 3, C - 3, 12), [(34, 34), (478, 40), (174, 186), (230, 330), (474, 238), (474, 340), (36, 474), (474, 474)], 11)
K[2] = bolts(rim(drips(chips(iron(3), SF(0), 11, .30) * .92, 2), 4, 4, C - 5, C - 5, 20), cor)
K[3] = bolts(rim(drips(chips(iron(4), SF(3), 23, .30) * np.array([.95, .82, .8]), 3), 4, 4, C - 5, C - 5, 20), cor)
# tiles behind the letters: dark slate, some a little lighter, ink joints
a = iron(5, .55) * np.array([.86, .84, 1.12]); H, W = 64, 128
for r in range(C // H):
    for c in range(-1, C // W + 1):
        x0 = c * W + (W // 2 if r % 2 else 0); x1 = x0 + W; X0, X1 = max(0, x0), min(C, x1)
        if X1 > X0: a[r * H:(r + 1) * H, X0:X1] *= .62 + .75 * rng.random()
        for (p, q, s, t, k) in ((r * H, r * H + 4, X0, X1, .18), (r * H + 4, r * H + 8, X0, X1, 1.75), (r * H, (r + 1) * H, x0, x0 + 4, .18)): a[max(0, p):q, max(0, s):max(0, min(C, t))] *= k
K[4] = a
# four beams, one over the other
a = np.zeros((C, C, 3), np.float32); B = [iron(6, 1.05), chips(iron(7), SF(0), 31, .40, 60) * .9, chips(iron(8), SF(3), 37, .40, 60) * np.array([.95, .80, .8]), grade(SF(5), .52, .6, (1.05, .84, .92)) * (.55 + .45 * noise(9, 60)[..., None])]
for i, b in enumerate(B):
    y = i * 128; s = np.asarray(im_(b).resize((C, 256), Image.LANCZOS).crop((0, 60, C, 188)), np.float32) / 255; t = np.zeros((C, C, 3), np.float32); t[y:y + 128] = s
    t = rim(t, 0, y + 2, C - 1, y + 125, 17); t = bolts(t, [(30, y + 40), (30, y + 92), (C - 30, y + 40), (C - 30, y + 92)], 7); a[y:y + 128] = t[y:y + 128]   # ONE long plate a strip (a joint painted in here makes little bricks of every frame)
K[5] = a
K[6] = grade(PN(11), .85, .40, (1.12, .84, .92))
# dark pipes side by side with collars (it also wraps round things)
a = iron(10, .9); x = np.arange(C) / C
for c, (p, q) in enumerate(((0, .30), (.30, .52), (.52, .86), (.86, 1.))): m = (x >= p) & (x < q); t = (x[m] - p) / (q - p); a[:, m] *= (.22 + 1.35 * np.sin(np.pi * np.clip(t * .94 + .03, 0, 1)) ** .8 * (1.15 - .75 * t))[None, :, None]
a = lines(a, [[(int(v * C), 0), (int(v * C), C)] for v in (.30, .52, .86)], 7, False)
for x0, x1, y0, h in ((0, 154, 90, 46), (0, 154, 380, 60), (154, 266, 230, 40), (266, 440, 40, 56), (266, 440, 310, 44), (440, 512, 170, 50)): a[y0:y0 + h, x0:x1] *= 1.5; a = rim(a, x0, y0, x1, y0 + h, 9)
K[7] = a
K[8] = bolts(rim(drips(grade(SF(5), .80, .9, (1.0, .87, .74)) * (.60 + .40 * noise(41, 90)[..., None]), 8, 12), 3, 3, C - 4, C - 4, 15, .8), cor, 12)
K[9] = bolts(rim(drips(chips(iron(12, .9), SF(0), 43, .80, 40) * np.array([.86, .80, .84]), 9), 3, 3, C - 4, C - 4, 16, .8), cor, 12)
K[10] = rim(drips(grade(SF(15), .74, .85, (1.04, .88, .84)) * (.6 + .4 * noise(47, 70)[..., None]), 4), 3, 3, C - 4, C - 4, 15)
# shingles
a = chips(iron(13, .95), SF(0), 53, .42, 80) * .88; H = 128
for r in range(4):
    a[r * H:(r + 1) * H] *= np.linspace(.62, 1.2, H)[:, None, None]
    for c in range(-1, 4): x0 = c * 170 + (85 if r % 2 else 0); a[r * H:(r + 1) * H] = rim(np.pad(a[r * H:(r + 1) * H], ((0, C - H), (0, 0), (0, 0))), x0, 0, x0 + 169, H - 2, 9)[:H]
K[12] = a
a = grade(SF(7), .55, .3, (1.1, .84, .9)) * (.7 + .5 * noise(61, 60)[..., None]); K[13] = a
a = iron(14, 1.)
for y in range(6): a[250 + y * 34:250 + y * 34 + 20, 90:420] *= .16; a[250 + y * 34 + 20:250 + y * 34 + 26, 90:420] *= 1.8
a = rim(a, 4, 4, C - 5, C - 5, 20); a = rim(a, 60, 60, 450, 470, 13); a[90:200, 100:250] = chips(iron(15), SF(3), 71, .5, 40)[90:200, 100:250] * .8; a = rim(a, 100, 90, 250, 200, 8); K[14] = bolts(a, cor + [(410, 130), (410, 190)], 12)
K[15] = drips(iron(17, .82) * np.array([.92, .90, 1.1]), 12, 14)
# the ventilator: from the downtown sheet's own painting
F = Image.open('images/street/downtown.webp').convert('RGB'); s = F.width / 2048 * 340; K[11] = grade(F.crop((round(2 * s) + 1, round(2 * s) + 1, round(3 * s) - 1, round(3 * s) - 1)).resize((C, C), Image.LANCZOS), .82, .45, (1.12, .86, .88))
out = Image.new('RGB', (C * 4, C * 4))
for i, a in enumerate(K): out.paste(im_(np.clip(a, 0, 1) ** 1.22 * {2: 1.3, 3: 1.4, 5: 1.15, 8: 1.75, 9: 1.3, 10: 1.2}.get(i, 1.06)), (i % 4 * C, i // 4 * C))
if len(sys.argv) > 1: out.resize((1400, 1400), Image.LANCZOS).save(sys.argv[1]); sys.exit()
S = out.resize((1024, 1024), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2)); S.save('images/street/neonmetal.webp', quality=88, method=6); ImageOps.flip(S).save('/tmp/nm.png')
subprocess.run(['node', os.environ.get('ENC', 'tools/decals/encode.mjs'), '/tmp/nm.png', 'images/street/neonmetal.ktx2'], check=True); os.remove('/tmp/nm.png')
