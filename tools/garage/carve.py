# tools/garage/carve.py -- the carved street art (docs/PAINTED_STYLE.md) in the garage + the sticker shelf: python3 tools/garage/carve.py
#   textures/stickers/carved.webp   16 of the 47 carved pictures, new ids carved.0 .. carved.15
#   textures/garage/atlas.webp      its two poster tiles; textures/garage/big.webp: the shutter's mural; textures/garage/fxthumbs.webp: the eight effect styles
# The room's own paintings stay in images/reference/bigpush/garage/ (atlas_old, big_old): the tiles are laid over those, so it can run again and again.
import os
import numpy as np
from scipy import ndimage
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..') + '/'; SH = R + 'images/reference/style_guide/sheets/carved_%s.webp'; REF = R + 'images/reference/bigpush/garage/'
sheets = {k: Image.open(SH % n).convert('RGBA') for k, n in (('i', 'icons'), ('c', 'critters'), ('t', 'tags'))}
def cell(q):   # 'c0' = critters, first picture, trimmed to its paint
    s, n = sheets[q[0]], int(q[1:]); w = s.width // 4; c = s.crop((n % 4 * w, n // 4 * w, n % 4 * w + w, n // 4 * w + w)); m = Image.new('L', c.size, 0); m.paste(255, (9, 9, w - 9, w - 9)); al = np.asarray(Image.composite(c.getchannel('A'), Image.new('L', c.size, 0), m)).copy(); lb, k = ndimage.label(al > 24, np.ones((3, 3))); ar = np.bincount(lb.ravel()); bx = ndimage.find_objects(lb)
    for j in range(k):   # a neighbour's drip or fleck at the border goes
        y, x = bx[j]
        if ar[j + 1] < w * w * .006 and (min(y.start, x.start) < 16 or max(y.stop, x.stop) > w - 16): al[ndimage.binary_dilation(lb == j + 1, iterations=3)] = 0
    c.putalpha(Image.fromarray(al)); return c.crop(c.getchannel('A').point(lambda a: 255 * (a > 24)).getbbox())
def bleed(im):   # the edge colour runs outwards under the clear pixels: no halo
    a = np.asarray(im).astype(float); k = (a[..., 3:] > 90).astype(float); o = a[..., :3] * k; f = k.copy(); src = o.copy(); w = k.copy()
    for r in (2, 4, 8, 16, 32):
        bl = lambda q: np.asarray(Image.fromarray(q.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)
        c = np.stack([bl(src[..., i]) for i in range(3)], -1); m = bl(w[..., 0] * 255)[..., None] / 255; n = (f == 0) & (m > .02); o = np.where(n, c / np.maximum(m, .02), o); f = np.where(n, 1, f)
    a[..., :3] = o.clip(0, 255); return Image.fromarray(a.round().astype('uint8'), 'RGBA')
def fit(q, s): c = cell(q); k = s / max(c.size); return c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)
def put(base, q, x, y, s, turn=0, wear=None, k=1.0):   # middle at x, y. wear = the wall's light, 0..1: the paint takes its ribs and chips
    c = fit(q, s).rotate(turn, Image.BICUBIC, expand=True); x0, y0 = round(x - c.width / 2), round(y - c.height / 2); L = Image.new('RGBA', base.size, (0, 0, 0, 0)); L.paste(c, (x0, y0)); l = np.asarray(L).astype(float) / 255; b = np.asarray(base).astype(float) / 255; a = l[..., 3:] * k; col = l[..., :3]
    if wear is not None: col = col * (.42 + 1.05 * wear[..., None]).clip(0, 1.12); a = a * (1 - .0 * wear[..., None])
    return Image.fromarray(((b * (1 - a) + col.clip(0, 1) * a) * 255).round().astype('uint8'), 'RGB')
# the sticker shelf
PICK = ['i0', 'c0', 'i3', 'c1', 'c6', 'i5', 'c4', 'i10', 'c5', 'i6', 'c2', 'i12', 'c10', 'i14', 'c13', 't8']; S = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
for n, q in enumerate(PICK): c = fit(q, 232); S.paste(c, (n % 4 * 256 + 128 - c.width // 2, n // 4 * 256 + 128 - c.height // 2))
bleed(S).save(R + 'textures/stickers/carved.webp', quality=82, alpha_quality=88, method=6, exact=True)
# the poster tiles: carved tags over the purple bricks, a black board of small ones
for n in ('atlas', 'big'):
    if not os.path.exists(REF + n + '_old.webp'): Image.open(R + f'textures/garage/{n}.webp').convert('RGB').save(REF + n + '_old.webp', quality=88, method=6)
A = Image.open(REF + 'atlas_old.webp').convert('RGB'); br = A.crop((256, 512, 512, 768)).resize((512, 512), Image.LANCZOS); w = np.asarray(br.convert('L')).astype(float) / 255; w = (w / np.percentile(w, 80)).clip(0, 1)
for q, x, y, s, r in (('t1', 160, 130, 270, 6), ('t12', 405, 130, 180, -8), ('t2', 130, 372, 236, 0), ('c9', 330, 340, 190, 10), ('t14', 440, 420, 150, 0), ('i13', 300, 465, 96, -14)): br = put(br, q, x, y, s, r, w)
A.paste(br.resize((256, 256), Image.LANCZOS), (0, 768)); d = A.crop((256, 256, 512, 512)).resize((512, 512), Image.LANCZOS)
for q, x, y, s, r in (('i1', 72, 76, 118, 5), ('c8', 198, 74, 120, -6), ('i4', 330, 78, 124, 8), ('t11', 446, 76, 108, 0), ('t15', 74, 204, 112, 12), ('c12', 200, 206, 122, 6), ('i11', 326, 200, 112, -8), ('c14', 448, 206, 118, 0), ('i9', 76, 332, 120, -6), ('c7', 202, 334, 116, 4), ('t13', 328, 328, 112, 16), ('i15', 446, 334, 116, -5), ('c3', 78, 454, 104, 0), ('i8', 200, 456, 104, 8), ('c11', 324, 452, 108, -10), ('t5', 446, 456, 100, 0)): d = put(d, q, x, y, s, r)
A.paste(d.resize((256, 256), Image.LANCZOS), (256, 768)); A.save(R + 'textures/garage/atlas.webp', quality=86, method=6)
# the shutter: bare ribs (their light, taken from the old one) + the mural
B = Image.open(REF + 'big_old.webp').convert('RGB'); W = B.width; H = W // 2; old = np.asarray(B.crop((0, H, W, W)).convert('L')).astype(float) / 255; row = np.median(old, 1); row = row / np.convolve(np.pad(row, 12, 'edge'), np.ones(25) / 25, 'valid'); g = np.random.default_rng(3); n = lambda s: np.asarray(Image.fromarray((g.random((max(2, H // s), max(2, W // s))) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)).astype(float) / 255
rib = (row[:, None] * .62).clip(.12, 1); grain = .8 + .4 * (n(3) * .4 + n(12) * .35 + n(40) * .25); y = np.linspace(0, 1, H)[:, None, None]; base = np.array([.25, .16, .40]) * (1 - y) + np.array([.12, .30, .38]) * y; M = Image.fromarray(((base * rib[..., None] * 1.5 * grain[..., None]).clip(0, 1) * 255).astype('uint8'), 'RGB'); k = W / 1024
for q, x, y, s, r in (('t10', 872, 170, 330, 0), ('t0', 150, 130, 270, 4), ('c0', 500, 262, 440, 0), ('i3', 208, 352, 270, 6), ('c6', 790, 390, 220, -4), ('i7', 950, 400, 170, 8), ('t11', 330, 90, 120, -10), ('t14', 690, 96, 130, 0), ('i11', 60, 420, 120, -8)): M = put(M, q, x * k, y * k, s * k, r, (rib * 1.35 * (.78 + .44 * n(6))).clip(0, 1))
m = np.asarray(M).astype(float); chip = (n(5) * .5 + n(14) * .5 > .735) | (n(9) * .7 + .3 * np.linspace(0, 1, H)[:, None] > .86); m[chip] = m[chip] * .28 + np.array([34, 28, 40]) * .5; B.paste(Image.fromarray(m.clip(0, 255).astype('uint8')), (0, H)); B.save(R + 'textures/garage/big.webp', quality=86, method=6)
# the effect styles' little pictures: 4 x 2, their second dash frame and the best swipe, in the colours of a hero who wears them
FX = [('spray', '39f07a', 'ff3fb4'), ('ink', 'ff2038', 'fff0f4'), ('paper', 'ffc93a', 'ff5a3c'), ('glitch', 'b46bff', '7dffcf'), ('ember', 'ff7a1e', 'ffd45a'), ('chrome', 'c9d6ff', 'ff8ad8'), ('junk', 'ff6fc0', 'ffe08a'), ('saw', 'ff4b2e', 'ffe600')]; T = Image.new('RGB', (4 * 160, 2 * 80), (29, 18, 48)); hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255
for i, (s, a, b) in enumerate(FX):
    q = np.asarray(Image.open(R + f'images/fxsty/{s}.webp').convert('RGBA').crop((512, 0, 768, 128)).resize((160, 80), Image.LANCZOS)).astype(float) / 255; v, m, al = q[..., :1], q[..., 1:2], q[..., 3:]; c = hx(a) * (1 - m) + hx(b) * m; ink = np.array([.03, .015, .05]); o = np.where(v < .6, ink + (c - ink) * (v / .6), c + (1 - c) * ((v - .6) / .4)); bg = np.array([.17, .11, .28]); T.paste(Image.fromarray(((bg * (1 - al) + o * al).clip(0, 1) * 255).astype('uint8')), (i % 4 * 160, i // 4 * 80))
T.save(R + 'textures/garage/fxthumbs.webp', quality=80, method=6)
# ---- no crowns, no robot portraits, no filler words (docs/PAINTED_STYLE.md): those cells of the older sheets become carved pictures, same ids. After `make.py stickers` run this again, then `make.py thumbs`
SWAP = {'skulls': {2: 'i2', 3: 'i1', 12: 'c3'}, 'street': {3: 'c11', 15: 'c9'}, 'food': {1: 'c12', 6: 'c8', 9: 'c14', 11: 'c7', 15: 'i4'}, 'big': {3: 'i7', 7: 'i11', 12: 'c15', 13: 'i13'},
        'ads': dict(enumerate(['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 'i8', 't10', 't11', 't12', 't13', 't14', 't15', 'i15']))}
for s, D in SWAP.items():
    P = R + f'textures/stickers/{s}.webp'; O = REF + f'stickers_{s}_old.webp'
    if not os.path.exists(O): Image.open(P).save(O, quality=88, method=6)
    im = Image.open(O).convert('RGBA'); q = im.width // 4
    for n, k in D.items(): x, y = n % 4 * q, n // 4 * q; im.paste((0, 0, 0, 0), (x, y, x + q, y + q)); c = fit(k, q - 10); im.paste(c, (x + (q - c.width) // 2, y + (q - c.height) // 2))
    bleed(im).save(P, quality=82, alpha_quality=90, method=6, exact=True); print(s, os.path.getsize(P) // 1024, 'KB')
# prints 16-35 of the clothes: 16 single ones, then four long bands of 1024 x 256
Q = Image.new('RGBA', (2048, 1024), (0, 0, 0, 0)); one = ['i5', 'i4', 'i1', 'i13', 'i2', 'i6', 'i7', 'i15', 'i14', 'c1', 'c2', 'c8', 'c9', 'c11', 'c12', 'c13']; mid = lambda c, x, y: Q.alpha_composite(c, (max(0, round(x - c.width / 2)), max(0, round(y - c.height / 2))))
for n, k in enumerate(one): mid(fit(k, 238), n % 8 * 256 + 128, n // 8 * 256 + 128)
for b, (row, turn) in enumerate(((['t10'] * 4, 0), (['t13', 'i8', 't13', 'i8'], 0), (['t2', 't8', 't11', 't14'], 0), (['t3'] * 4, -90))):
    x0, y0, w = b % 2 * 1024, 512 + b // 2 * 256, 1024 / len(row)
    for i, k in enumerate(row): mid(fit(k, 234).rotate(turn, Image.BICUBIC, expand=True), x0 + w * (i + .5), y0 + 128)
bleed(Q).save(R + 'textures/outfits/prints.webp', quality=78, alpha_quality=88, method=6, exact=True); print('prints', os.path.getsize(R + 'textures/outfits/prints.webp') // 1024, 'KB')
