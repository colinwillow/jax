#!/usr/bin/env python3
"""THE PAINT SHOP'S PICTURES (docs/PAINT_SHOP.md):  python3 tools/paintshop/make.py [paints] [stickers] [cars]
  paints    images/reference/clothes/fabric/*  -> textures/paints/<id>.webp        512 px, made to tile
  stickers  images/reference/clothes/stickers/* -> textures/stickers/<sheet>.webp   4 x 4, each drawing trimmed + centred in its cell
  cars      textures/vehicles/herocar_<car>.webp -> textures/vehicles/herocar_<car>_ink.webp: what lies ON TOP of a new paint job, in the same cells as the car's own picture:
            ink lines, rust, chips, scratches, handles, lamps, grilles, the light on a tube (transparent = paint shows)"""
import sys, glob, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) + '/'; C = R + 'images/reference/clothes/'; what = sys.argv[1:] or ['paints', 'stickers', 'cars']
INK = (16, 10, 22)

def seamless(im, w=40):
    """an edge that does not meet its other side: the last w pixels fade into what comes before the first ones"""
    a = np.asarray(im).astype(float)
    for ax in (0, 1):
        a = np.moveaxis(a, ax, 0); n = len(a); jump = np.abs(a[0] - a[-1]).mean(); usual = np.abs(a[1:] - a[:-1]).mean()
        if jump > usual * 2.2:   # cut w off the end and blend it over the start
            k = np.linspace(0, 1, w).reshape(-1, 1, 1); b = a[:n - w].copy(); b[:w] = a[n - w:] * (1 - k) + a[:w] * k; a = b
        a = np.moveaxis(a, 0, ax)
    return Image.fromarray(a.clip(0, 255).astype('uint8'))

if 'paints' in what:
    os.makedirs(R + 'textures/paints', exist_ok=True)
    for f in sorted(glob.glob(C + 'fabric/*.webp')):
        im = seamless(Image.open(f).convert('RGB')).resize((512, 512), Image.LANCZOS); o = R + 'textures/paints/' + os.path.basename(f); im.save(o, quality=78, method=6); print(os.path.basename(f), os.path.getsize(o) // 1024, 'KB')

if 'stickers' in what:
    import sys; sys.path.append(os.path.dirname(os.path.abspath(__file__))); from bleed import bleed
    os.makedirs(R + 'textures/stickers', exist_ok=True)
    for f in sorted(glob.glob(C + 'stickers/*.webp')):
        im = Image.open(f).convert('RGBA'); n = im.width // 4; q = 256 if 'big' in f else 208; o = Image.new('RGBA', (q * 4, q * 4))
        # a drawing may hang over its square (a drip): every shape goes whole to the square its middle is in
        A = np.asarray(im); lb, m = ndimage.label(A[..., 3] > 24, np.ones((3, 3))); cen = ndimage.center_of_mass(lb > 0, lb, range(1, m + 1)); ar = np.bincount(lb.ravel()); lb = np.where((ar < n * n * .002)[lb] & ((np.arange(im.height)[:, None] % n < n * .1) | (np.arange(im.height)[:, None] % n > n * .9)), 0, lb)   # (a loose drop at the border belongs to nobody)
        at = np.array([-1] + [min(3, int(y // n)) * 4 + min(3, int(x // n)) for y, x in cen]); at = at[ndimage.maximum_filter(lb, 5)]
        own = lambda i: Image.fromarray(np.where((at == i)[..., None], A, 0).astype('uint8'), 'RGBA')
        for i in range(16):
            c = own(i); b = c.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); c = c.crop(b); k = (q - 8) / max(c.size); c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)
            o.paste(c, (i % 4 * q + (q - c.width) // 2, i // 4 * q + (q - c.height) // 2))
        p = R + 'textures/stickers/' + os.path.basename(f); bleed(o).save(p, quality=82, alpha_quality=90, method=6, exact=True); print(os.path.basename(f), o.size, os.path.getsize(p) // 1024, 'KB')

# ---- the cars' ink. A layer = float RGBA 0..1, plain (not premultiplied)
HCA = dict(doorL=(0, 0, 448, 224), doorR=(448, 0, 448, 224), seat=(896, 0, 128, 128), bonnet=(0, 224, 288, 224), front=(288, 224, 480, 160), shield=(768, 224, 256, 208), wheel=(0, 448, 256, 256), plain=(256, 448, 256, 160), skid=(512, 448, 256, 160),
           tube=(384, 608, 128, 96), white=(512, 608, 128, 96), belt=(896, 608, 128, 96), tusk=(768, 608, 128, 96), char=(576, 704, 224, 160), fur=(800, 704, 224, 224), rear=(0, 864, 320, 96))
def cell(A, n): x, y, w, h = HCA[n]; return A[y:y + h, x:x + w, :3]
def over(a, b):
    """b laid on a"""
    A, B = a[..., 3:], b[..., 3:]; o = B + A * (1 - B); return np.concatenate([(b[..., :3] * B + a[..., :3] * A * (1 - B)) / np.maximum(o, 1e-4), o], -1)
lum = lambda a: a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
def light(c, ref=None, k=1., hi=.55):
    """only the light and the dark of a cell: darker than its own colour = black, lighter = white"""
    l = lum(c); r = ref if ref else np.percentile(l, 62); d = np.clip(1 - l / r, 0, 1) * k; u = np.clip((l - r) / max(.08, 1 - r), 0, 1) * hi; o = np.zeros(l.shape + (4,)); o[..., :3] = np.where((d > u)[..., None], np.array(INK) / 255, np.array([1, .98, .96])); o[..., 3] = np.clip(np.maximum(d, u), 0, .97); return o
def key(c, base, a=.07, b=.2, mask=None):
    """what is not the cell's own colour stays: rust, ink, lamps"""
    base = np.array(base) / 255; l = np.clip(lum(c) / lum(base), .2, 1.4)[..., None]; d = np.sqrt(((c - base * l) ** 2).sum(-1)) + np.maximum(0, .5 - l[..., 0]) * .5; al = np.clip((d - a) / (b - a), 0, 1); o = np.concatenate([c, al[..., None]], -1)
    if mask is not None: o[..., 3] *= mask
    return over(light(c, lum(base), .8, .3) * np.array([1, 1, 1, .8]) if mask is None else np.zeros(c.shape[:2] + (4,)), o)
def rects(h, w, L):
    m = Image.new('L', (w, h)); d = ImageDraw.Draw(m)
    for r in L: d.rounded_rectangle(r, 6, fill=255)
    return np.asarray(m) / 255.
P = {k: np.asarray(Image.open(R + f'textures/vehicles/herocar_{k}.webp').convert('RGB')) / 255. for k in ['cyan', 'kuro', 'mammoth', 'plain'] + [w[4:] for w in what if w.startswith('car:')]}   # car:stretch = only that car
def wear(w, h, seed, amt=1., mid=.7):
    """rust patches + chips + hairline scratches, painted: lifted off the plain car's white plates, several turned pieces of them laid over each other. Whole patches at the edges, only small chips in the middle, so a print stays readable"""
    S = [cell(P['plain'], 'bonnet')[4:-4, 4:-4], cell(P['plain'], 'skid')[4:-4, 4:-4]]; rng = np.random.default_rng(seed); b = np.array([232, 225, 212]) / 255; col = np.zeros((h, w, 3)); al = np.zeros((h, w))
    for x0 in range(-60, w, 170):
        for y0 in range(-50, h, 130):
            s = S[rng.integers(2)]; s = np.rot90(s, rng.integers(4)); s = s[:, ::-1] if rng.integers(2) else s; x1 = x0 + rng.integers(-20, 20); y1 = y0 + rng.integers(-20, 20); X0, Y0 = max(0, x1), max(0, y1); q = s[Y0 - y1:, X0 - x1:][:max(0, h - Y0), :max(0, w - X0)]
            if not q.size: continue
            d = np.sqrt(((q - b) ** 2).sum(-1)); a = np.clip((d - .24) / .22, 0, 1); hh, ww = a.shape; sy, sx = s.shape[:2]; yy, xx = np.mgrid[Y0 - y1:Y0 - y1 + hh, X0 - x1:X0 - x1 + ww]; a = a * np.clip(np.minimum(np.minimum(xx, sx - 1 - xx), np.minimum(yy, sy - 1 - yy)) / 6., 0, 1); t = al[Y0:Y0 + hh, X0:X0 + ww]; m = a > t; col[Y0:Y0 + hh, X0:X0 + ww][m] = q[m]; t[m] = a[m]
    I = Image.fromarray((al * 255).astype('uint8')); big = np.asarray(I.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1))) / 255.; small = al * (1 - big)
    yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)); wob = np.asarray(Image.fromarray((rng.random((h // 16 + 2, w // 16 + 2)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)) / 255.; edge = np.clip((8 + 22 * wob - e) / 5., 0, 1)
    cl = np.asarray(Image.fromarray((rng.random((h // 44 + 2, w // 44 + 2)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)) / 255.; small = small * np.clip((cl - .4) * 6, 0, 1)   # in clumps, not evenly like freckles
    a = np.maximum(small * mid, al * edge) * amt; return np.concatenate([col * np.array([1.02, .86, .8]), a[..., None]], -1)
def shade(w, h, top=.16, low=.2):
    """a painted sheen: a lighter upper band with a slanted edge, a darker foot"""
    q = 3; im = Image.new('RGBA', (w * q, h * q)); d = ImageDraw.Draw(im); H = h * q; W = w * q
    d.polygon([(0, 0), (W, 0), (W, H * .10), (0, H * .2)], fill=(255, 250, 245, int(255 * top))); d.polygon([(W * .62, H * .2), (W * .72, H * .2), (W * .58, H * .62), (W * .48, H * .62)], fill=(255, 250, 245, int(120 * top))); d.polygon([(W * .75, H * .2), (W * .775, H * .2), (W * .64, H * .6), (W * .615, H * .6)], fill=(255, 250, 245, int(120 * top)))
    d.polygon([(0, H), (W, H), (W, H * .84), (0, H * .78)], fill=INK + (int(255 * low),)); return np.asarray(im.filter(ImageFilter.GaussianBlur(2)).resize((w, h), Image.LANCZOS)) / 255.
def lines(w, h, f):
    q = 4; im = Image.new('RGBA', (w * q, h * q), INK + (0,)); d = ImageDraw.Draw(im); f(d, q); return np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.
K = INK + (255,)
def bolts(d, q, pts, r=3.2):
    for x, y in pts: d.ellipse([(x - r) * q, (y - r) * q, (x + r) * q, (y + r) * q], fill=K); d.ellipse([(x - r * .55) * q, (y - r * .7) * q, (x + r * .35) * q, (y + r * .2) * q], fill=(214, 204, 222, 255))
def door(k, side):
    w, h = 448, 224; o = over(shade(w, h, .13, .18), wear(w, h, 1 + side * 4, .95))
    def f(d, q): d.rounded_rectangle([5 * q, 5 * q, (w - 5) * q, (h - 5) * q], 12 * q, outline=K, width=int(3.6 * q)); d.line([9 * q, 52 * q, (w - 9) * q, 50 * q], fill=INK + (190,), width=int(2 * q)); d.line([9 * q, 54.4 * q, (w - 9) * q, 52.4 * q], fill=(255, 250, 245, 90), width=int(1.4 * q)); bolts(d, q, [(16, 16), (w - 16, 16), (16, h - 16), (w - 16, h - 16)], 4)
    o = over(o, lines(w, h, f)); c = cell(P['plain'], 'doorL')[8:62, 18:164]; m = rects(54, 146, [(2, 1, 143, 52)]); x = w - 164 if side == 0 else 18; H = np.zeros((h, w, 4)); H[8:62, x:x + 146, :3] = c if side else c[:, ::-1]; H[8:62, x:x + 146, 3] = m; return over(o, H)
def car(k):
    A = P[k]; O = np.zeros((1024, 1024, 4)); put = lambda n, L: O.__setitem__((slice(HCA[n][1], HCA[n][1] + HCA[n][3]), slice(HCA[n][0], HCA[n][0] + HCA[n][2])), L)
    put('doorL', door(k, 0)); put('doorR', door(k, 1))
    w, h = 288, 224; o = over(shade(w, h, .12, .12), wear(w, h, 2, .95))
    def f(d, q):
        d.rectangle([2 * q, 2 * q, (w - 2) * q, (h - 2) * q], outline=INK + (230,), width=int(3 * q))
        for x in (92, 196): d.line([x * q, 6 * q, (x + (6 if x < 100 else -6)) * q, (h - 6) * q], fill=INK + (170,), width=int(2.2 * q)); d.line([(x + 2.4) * q, 6 * q, (x + 2.4 + (6 if x < 100 else -6)) * q, (h - 6) * q], fill=(255, 250, 245, 80), width=int(1.3 * q))
        for s in (0, 1):
            for i in range(4): x = 22 if s == 0 else w - 52; y = 26 + i * 9; d.rounded_rectangle([x * q, y * q, (x + 30) * q, (y + 4.5) * q], 2 * q, fill=K)
        bolts(d, q, [(12, 12), (w - 12, 12), (12, h - 12), (w - 12, h - 12)], 4)
    put('bonnet', over(o, lines(w, h, f)))
    c = cell(A, 'front'); w, h = 480, 160; o = over(shade(w, h, .1, .2), wear(w, h, 3, .8)); edge = lines(w, h, lambda d, q: d.rectangle([2 * q, 2 * q, (w - 2) * q, (h - 2) * q], outline=INK + (230,), width=int(3 * q)))
    if k not in ('cyan', 'kuro', 'mammoth'): o = over(over(o, light(c, np.percentile(lum(c), 55), .5, .2)), edge)
    else: o = over(over(o, edge), np.concatenate([c, rects(h, w, {'cyan': [(15, 26, 465, 133)], 'kuro': [(5, 30, 117, 123), (122, 40, 358, 123), (362, 30, 475, 123), (9, 136, 40, 152), (442, 136, 472, 152)], 'mammoth': [(12, 16, 470, 121), (14, 126, 72, 153), (410, 126, 466, 153)]}[k])[..., None]], -1))
    put('front', o)
    for n, sd, bt in (('plain', 5, 0), ('skid', 6, 1), ('char', 7, 0)):
        w, h = HCA[n][2:]; o = over(shade(w, h, .13, .16), wear(w, h, sd, .95)); put(n, over(o, lines(w, h, lambda d, q: (d.rectangle([1.5 * q, 1.5 * q, (w - 1.5) * q, (h - 1.5) * q], outline=INK + (215,), width=int(2.6 * q)), bolts(d, q, [(18 + i * (w - 36) / 5, 14) for i in range(6)], 3.4) if bt else bolts(d, q, [(12, 12), (w - 12, 12), (12, h - 12), (w - 12, h - 12)], 3)))))
    w, h = 320, 96; o = over(shade(w, h, .1, .2), wear(w, h, 0, .8)); o = over(o, lines(w, h, lambda d, q: d.rectangle([2 * q, 2 * q, (w - 2) * q, (h - 2) * q], outline=INK + (230,), width=int(3 * q))))
    if k in ('cyan', 'kuro'): o = over(o, np.concatenate([cell(A, 'rear'), rects(h, w, [(12, 23, 78, 74), (243, 23, 310, 74)] if k == 'cyan' else [(12, 17, 98, 76), (221, 17, 306, 76)])[..., None]], -1))
    if k == 'kuro': o = over(o, lines(w, h, lambda d, q: [d.line([113 * q, y * q, 208 * q, y * q], fill=K, width=3 * q) for y in range(26, 72, 9)]))
    put('rear', o)
    if k == 'mammoth':   # the round shield: bolts on its rim
        w, h = 256, 208; put('shield', over(over(shade(w, h, .1, .12), wear(w, h, 4, .95)), lines(w, h, lambda d, q: bolts(d, q, [(128 + np.cos(a) * 112, 104 + np.sin(a) * 90) for a in np.arange(12) / 12 * 6.283], 5))))
    else:   # the crate's four walls: bolts + two dark chevrons
        w, h = 256, 208; put('shield', over(over(shade(w, h, .1, .12), wear(w, h, 4, .95)), lines(w, h, lambda d, q: ([d.polygon([(a * q, (b + o) * q) for a, b in ((74, 60), (128, 88), (182, 60), (182, 84), (128, 112), (74, 84))], fill=INK + (150,)) for o in (0, 40)], bolts(d, q, [(18, 18), (w - 18, 18), (18, h - 18), (w - 18, h - 18)], 4)))))
    for n in ('tube', 'tusk', 'fur', 'white', 'belt'): c = cell(A, n); put(n, light(c, None, .9, .5))
    c = cell(A, 'seat'); put('seat', light(c, np.percentile(lum(c), 70), .92, .35))
    # the wheel: the tyre stays as it is, only the rim takes paint
    c = cell(A, 'wheel'); yy, xx = np.mgrid[0:256, 0:256] - 128 + .5; r = np.hypot(xx, yy); ro = {'cyan': 80, 'kuro': 89}.get(k, 78); tyre = np.clip((r - ro) / 2, 0, 1); L = light(c, {'cyan': .42, 'kuro': .4}.get(k, .62), .95, .5); keep = np.concatenate([c, tyre[..., None]], -1); put('wheel', over(L * np.array([1, 1, 1, 1]), keep))
    im = Image.fromarray((O.clip(0, 1) * 255).round().astype('uint8'), 'RGBA'); f = R + f'textures/vehicles/herocar_{k}_ink.webp'; im.save(f, quality=84, alpha_quality=88, method=6); print(k, os.path.getsize(f) // 1024, 'KB'); return im
if 'cars' in what or any(w.startswith('car:') for w in what):
    for k in P:
        if 'cars' in what or 'car:' + k in what: car(k)
if 'thumbs' in what:   # the menu's little pictures: 24 prints 6 x 4, 96 stickers 16 x 6 (a row = a sheet), in the order of PAINTS / STICKERS in src/12zzr_paints.js
    import re; J = open(R + 'src/12zzr_paints.js', encoding='utf8').read(); keys = lambda n: re.findall(r"(\w+): '", re.search(r'const ' + n + r' = \{(.*?)\};', J, re.S).group(1)); q = 112; T = Image.new('RGB', (q * 6, q * 4))
    for i, k in enumerate(keys('PAINTS')): im = Image.open(R + f'textures/paints/{k}.webp').convert('RGB'); s = 330; T.paste(im.crop((60, 60, 60 + s, 60 + s)).resize((q, q), Image.LANCZOS), (i % 6 * q, i // 6 * q))
    T.save(R + 'textures/paints/thumbs.webp', quality=76, method=6); q = 88; T = Image.new('RGBA', (q * 16, q * len(keys('STICKERS'))), (0, 0, 0, 0))
    for r, k in enumerate(keys('STICKERS')):
        im = Image.open(R + f'textures/stickers/{k}.webp').convert('RGBA'); c = im.width // 4
        for n in range(16): T.paste(im.crop((n % 4 * c, n // 4 * c, n % 4 * c + c, n // 4 * c + c)).resize((q - 4, q - 4), Image.LANCZOS), (n * q + 2, r * q + 2))
    T.save(R + 'textures/stickers/thumbs.webp', quality=76, alpha_quality=70, method=6)
    for f in ('paints', 'stickers'): print(f, os.path.getsize(R + f'textures/{f}/thumbs.webp') // 1024, 'KB')
