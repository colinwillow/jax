# The ASSET WORKS' sheet: packs PAINTED pictures into textures/assets/works.webp (1024). Nothing is drawn here. python3 tools/assets/atlas.py (then it writes the cell table into src/13a_assetkit.js)
#   images/reference/bigpush/assets/works_painted.webp (this kit's own cells) + style_guide/sheets/surfaces_painted.webp (the shared metals) + the carved emblems on a metal plate. docs/PAINTED_STYLE.md
import numpy as np, json, os, re
from PIL import Image, ImageFilter
SG = 'images/reference/style_guide/sheets/'; load = lambda p, m='RGB': Image.open(p).convert(m)
W, F = load('images/reference/bigpush/assets/works_painted.webp'), load(SG + 'surfaces_painted.webp')
def cell(im, i, t=.02, box=(0, 0, 1, 1)): n = im.size[0] / 4; x, y = i % 4 * n, i // 4 * n; a, b, c, d = box; k = n * (1 - 2 * t); return im.crop([round(v) for v in (x + n * t + a * k, y + n * t + b * k, x + n * t + c * k, y + n * t + d * k)])
def gain(im, k, add=0): return Image.fromarray(np.clip(np.asarray(im).astype(float) * k + add, 0, 255).astype(np.uint8))
def rim(im, n=256, w=4):   # the painting's own colour, darkened to ink at the edge, uneven: panels read as panels
    im = im.resize((n, n), Image.LANCZOS); a = np.asarray(im).astype(float); r = np.random.default_rng(5); y, x = np.mgrid[0:n, 0:n]; d = np.minimum(np.minimum(x, n - 1 - x), np.minimum(y, n - 1 - y)); g = np.asarray(Image.fromarray((r.random((24, 24)) * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)) / 255. * 3; k = np.clip((d - w - g + 2) / 2, .12, 1)[..., None]; return Image.fromarray((a * k).astype(np.uint8))
S = {k: cell(F, i) for i, k in enumerate(('pink', 'teal', 'green', 'mustard', 'dark', 'cream', 'rust', 'vent', 'brick', 'conc', 'wood', 'velvet', 'rubber', 'purple', 'tiles', 'haz'))}
P = {k: cell(W, i, .03) for i, k in enumerate(('leafC', 'leafP', 'leafG', 'reed', 'dial', 'hub', 'hubP', 'cone', 'screen', 'mach', 'tread', 'hose', 'steel', 'mixP', 'mixG', 'mixD'))}
dark = gain(S['dark'], 1.4, 12)
def one(base, paint, want, k):   # ONE of the painting's brush swipes laid over a plain plate, its dry-brush edge kept (three to a panel = candy stripes)
    n = 360; b, q = base.resize((n, n), Image.LANCZOS), paint.resize((n, n), Image.LANCZOS); a = np.asarray(q).astype(int); m = (a[..., 1] > a[..., 0]) if want == 'green' else (a[..., 0] > a[..., 1] + 40); y, x = np.mgrid[0:n, 0:n] / n; m &= (y + x * .55 > k[0]) & (y + x * .55 < k[1]); return Image.composite(q, b, Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)))
t = dict(pink=S['pink'], green=S['green'], teal=gain(S['teal'], 1.3, 6), cream=S['cream'], dark=dark, rust=S['rust'], haz=S['haz'], steel=gain(P['steel'], 1.12), mixP=one(S['pink'], P['mixP'], 'green', (.95, 1.6)), mixG=one(S['green'], P['mixG'], 'pink', (.86, 1.6)), mixT=one(gain(S['teal'], 1.3, 6), P['mixG'], 'pink', (.2, .8)), mixD=gain(P['mixD'], 1.3, 8), purple=gain(S['purple'], 1.15))
t = {k: rim(v) for k, v in t.items()}
def mark(sheet, i, ground, size=.86):   # a carved emblem painted on a plate
    im = load(SG + sheet + '.webp', 'RGBA'); e = cell(im, i, 0); b = e.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); e = e.crop(b); g = t[ground].copy().resize((256, 256)); k = 256 * size / max(e.size); e = e.resize((round(e.size[0] * k), round(e.size[1] * k)), Image.LANCZOS); g.paste(e, ((256 - e.size[0]) // 2, (256 - e.size[1]) // 2), e); return g
def tint(im, c): g = np.asarray(im.convert('L')).astype(float)[..., None] / 255; return Image.fromarray(np.clip(g * np.array(c) * 3.2 + np.array(c) * .12, 0, 255).astype(np.uint8))
A = Image.new('RGB', (1024, 1024), '#1b1222'); CELL = {}
def put(k, im, x, y, w, h=None): h = h or w; CELL[k] = (x, y, w, h); A.paste(im.resize((w, h), Image.LANCZOS), (x, y))
for i, k in enumerate(('pink', 'green', 'teal', 'mixP', 'mixD')): put(k, t[k], i * 204, 0, 204)
for i, k in enumerate(('dark', 'mixG', 'mixT')): put(k, t[k], i * 204, 204, 204)
put('skull', mark('carved_icons', 0, 'teal'), 612, 204, 204); put('grin', mark('carved_icons', 9, 'dark', .96), 816, 204, 204)
for i, k in enumerate(('steel', 'rust', 'cream', 'haz')): put(k, t[k], i * 170, 408, 170)
put('tread', gain(P['tread'], 1.35, 10), 680, 408, 170); put('mach', gain(P['mach'], 1.15, 6), 850, 408, 170)
put('vent', gain(S['vent'], 1.15), 0, 578, 170); put('wood', gain(S['wood'], 1.35, 10), 170, 578, 170); put('conc', gain(S['conc'], 1.2, 8), 340, 578, 170)
for i, k in enumerate(('hub', 'hubP', 'dial', 'cone')): put(k, gain(P[k], 1.12), 510 + i * 128, 578, 128)
for i, (k, c) in enumerate(dict(hoseD=(118, 104, 138), hoseG=(150, 225, 40), hoseP=(255, 50, 140)).items()): put(k, tint(P['hose'].rotate(90), c), 510 + i * 128, 708, 126, 60)
put('screen', gain(P['screen'].crop((round(P['screen'].size[0] * .1), round(P['screen'].size[1] * .13), round(P['screen'].size[0] * .9), round(P['screen'].size[1] * .86))), 1.3), 894, 708, 128)
def card(im, edge, mid, n=256):   # the mesh cuts the leaf's outline, so every row of the painted leaf is drawn out to the card's full width: its lit rim lies on the cut
    a = np.asarray(im.resize((n, n), Image.LANCZOS)).astype(float); bg = np.median(np.concatenate([a[:60, :20].reshape(-1, 3), a[:60, -20:].reshape(-1, 3)]), 0); m = np.abs(a - bg).sum(2) > 75; o = np.zeros((n, 128, 3)); L, R = np.zeros(n), np.zeros(n)
    for y in range(n): w = np.where(np.convolve(m[y], np.ones(5), 'same') >= 4)[0]; L[y], R[y] = (w[0], w[-1]) if len(w) > 8 else (n * .47, n * .53)
    yy = np.arange(n) / n; L = np.clip(np.polyval(np.polyfit(yy[6:], L[6:], 5), yy), 0, n * .49); R = np.clip(2 * mid * n - L, n * .51, n - 1)
    for y in range(n): x = np.linspace(L[y] + 1, R[y] - 1, 128); i = np.clip(x.astype(int), 0, n - 2); f = (x - i)[:, None]; o[y] = a[y, i] * (1 - f) + a[y, i + 1] * f
    o = o * 1.18 + 8; e = np.minimum(np.arange(128), 127 - np.arange(128)); r = np.random.default_rng(3); w = 4 + np.asarray(Image.fromarray((r.random((22, 1)) * 255).astype(np.uint8)).resize((1, n), Image.BICUBIC)).astype(float) / 255 * 7; u = np.clip((w - e[None, :]) / 3, 0, 1)[..., None] * .85; return Image.fromarray(np.clip(o * (1 - u) + np.array(edge) * u, 0, 255).astype(np.uint8))
for i, (k, c) in enumerate(dict(leafC=((60, 235, 250), .515), leafP=((255, 170, 205), .53), leafG=((205, 245, 110), .525)).items()): put(k, card(cell(W, i, .02), *c), i * 128, 752, 128, 256)
for i, (k, a) in enumerate(dict(eyes=('carved_icons', 6, 'purple'), frog=('carved_critters', 2, 'pink'), cat=('carved_critters', 0, 'green'), wave=('carved_tags', 10, 'pink'), bolt=('carved_icons', 13, 'dark')).items()): put(k, mark(*a, .92), 392 + i * 126, 897, 126)
SW = dict(ink='#100716', black='#241a2e', edge='#746886', steelS='#b8afc6', pinkS='#f0407f', greenS='#9cc83a', tealS='#2b8f8a', creamS='#efe6d2', yellow='#e0a92e', skin='#e9cdbd', brown='#6b4a3c', card='#b98a55',
  cyanL='#2cf3ff', pinkL='#ff3ab0', whiteL='#fff2d8', redL='#ff2c2c', cyanO='#123c46', pinkO='#4a1236', whiteO='#4d4438', redO='#471016', amber='#ffb52c', greenL='#7dff4a', bun='#d98a35', moss='#5d7a2c')
for i, (k, c) in enumerate(SW.items()): x, y = 392 + i % 10 * 40, 776 + i // 10 * 40; A.paste(c, (x, y, x + 38, y + 38)); CELL[k] = (x + 4, y + 4, 30, 30)
A.save('textures/assets/works.webp', quality=90, method=6); js = 'const ASA = ' + json.dumps(CELL, separators=(',', ':')).replace('"', '') + ';'
p = 'src/13a_assetkit.js'; s = open(p).read(); s = re.sub(r'const ASA = \{.*?\};', js, s, count=1); open(p, 'w').write(s); print(len(CELL), 'cells', os.path.getsize('textures/assets/works.webp') // 1024, 'KB')
