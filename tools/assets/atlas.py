# The ASSET WORKS' painted sheet: images/reference/bigpush/assets/paint_tiles.webp (4 x 4 tiles) + mixed paint, dials, hubs, lamps -> textures/assets/works.webp (1024). python3 tools/assets/atlas.py
# The cells here = ASA in src/13a_assetkit.js (x, y, w, h, y down).
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(7); T = Image.open('images/reference/bigpush/assets/paint_tiles.webp').convert('RGB')
def tile(i, trim=5): x, y = i % 4 * 256, i // 4 * 256; return T.crop((x + trim, y + trim, x + 256 - trim, y + 256 - trim)).resize((256, 256), Image.LANCZOS)
N = dict(pink=0, green=1, teal=2, cream=3, dark=4, rust=5, haz=6, mach=7, tread=8, rubber=9, crown=10, stick=11, wood=12, conc=13, vent=14, steel=15); t = {k: tile(i) for k, i in N.items()}
def gain(im, k, add=0): return Image.fromarray(np.clip(np.asarray(im).astype(float) * k + add, 0, 255).astype(np.uint8))
t['dark'] = gain(t['dark'], 1.12, 4); t['mach'] = gain(t['mach'], 1.25, 8); t['tread'] = gain(t['tread'], 1.15, 6); t['rubber'] = gain(t['rubber'], 1.5, 10).rotate(90)
def noise(sd, f=4, oct=4, n=256):
    r = np.random.default_rng(sd); o = np.zeros((n, n)); a = 1
    for k in range(oct): g = r.random((f + 1, f + 1)); o += np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)).astype(float) / 255 * a; a *= .55; f *= 2
    return (o - o.min()) / (o.max() - o.min())
def splash(base, top, sd, th, f=4):   # top paint over base in ragged islands: a dark rim, a pale lip under it
    m = noise(sd, f) > th; M = Image.fromarray((m * 255).astype(np.uint8)); big = M.filter(ImageFilter.MaxFilter(5)); lip = Image.fromarray(np.roll(np.asarray(big), 2, 0))
    o = Image.composite(gain(base, 1.25, 26), base, lip); o = Image.composite(Image.new('RGB', M.size, '#241628'), o, big); return Image.composite(top, o, M)
def rim(im, w=5):   # an inked edge + a worn pale line inside it
    d = ImageDraw.Draw(im); n = im.size[0] - 1
    for i in range(w): d.rectangle((i, i, n - i, n - i), outline='#1a0f20')
    d.rectangle((w + 1, w + 1, n - w - 1, n - w - 1), outline='#b9a3b4'); return im
def chips(im, sd, th=.80): return splash(im, t['dark'], sd, th, 7)   # paint knocked off, dark metal
t['mixP'] = rim(chips(splash(t['pink'], t['green'], 3, .74, 2), 11)); t['mixG'] = rim(chips(splash(t['green'], t['pink'], 33, .76, 2), 17))
t['mixT'] = rim(chips(splash(t['teal'], t['pink'], 41, .76, 2), 27)); t['mixD'] = rim(splash(splash(t['dark'], t['pink'], 21, .70, 2), t['teal'], 9, .80, 3))
for k in ('pink', 'green', 'teal', 'cream', 'dark', 'crown', 'steel', 'haz'): t[k] = rim(t[k].copy())
SS = 4
def disc(fn, n=128, bg='#352c42'): im = Image.new('RGB', (n * SS, n * SS), bg); fn(ImageDraw.Draw(im), n * SS); return im.resize((n, n), Image.LANCZOS)
def ring(d, n, r, c, cx=.5, cy=.5): d.ellipse(((cx - r) * n, (cy - r) * n, (cx + r) * n, (cy + r) * n), fill=c)
def bolts(d, n, r, k, s=.035):
    for i in range(k): a = i * 2 * math.pi / k; x, y = .5 + math.cos(a) * r, .5 + math.sin(a) * r; ring(d, n, s, '#140b1a', x, y); ring(d, n, s * .55, '#a79db6', x - s * .15, y - s * .2)
def hub(d, n):
    for r, c in ((.5, '#140b1a'), (.47, '#6d6480'), (.41, '#140b1a'), (.385, '#4c4460'), (.2, '#140b1a'), (.175, '#8f86a2'), (.09, '#241a2c')): ring(d, n, r, c)
    bolts(d, n, .29, 8)
def hubP(d, n):
    for r, c in ((.5, '#1a0f20'), (.47, '#ff2f86'), (.38, '#1a0f20'), (.36, '#8bd02a'), (.22, '#1a0f20'), (.195, '#ff2f86'), (.09, '#241a2c')): ring(d, n, r, c)
    bolts(d, n, .29, 8, .03)
def dial(d, n):
    ring(d, n, .5, '#1a0f20'); ring(d, n, .46, '#8f86a2'); ring(d, n, .42, '#1a0f20'); ring(d, n, .4, '#efe6d2')
    for a, b, c in ((150, 215, '#7fce2a'), (215, 285, '#f0b024'), (285, 390, '#ef3b52')): d.pieslice((.14 * n, .14 * n, .86 * n, .86 * n), a, b, fill=c)
    ring(d, n, .24, '#efe6d2')
    for i in range(9): a = math.radians(150 + i * 30); d.line([(.5 + math.cos(a) * r) * n for r in (.3,)] + [(.5 + math.sin(a) * .3) * n, (.5 + math.cos(a) * .39) * n, (.5 + math.sin(a) * .39) * n], fill='#1a0f20', width=int(.018 * n))
def cone(d, n):
    for r, c in ((.5, '#140b1a'), (.475, '#7b7190'), (.42, '#140b1a'), (.40, '#2f2739'), (.34, '#392f45'), (.28, '#2f2739'), (.2, '#140b1a'), (.18, '#6d6480'), (.1, '#9d93b0')): ring(d, n, r, c)
    bolts(d, n, .447, 10, .022)
def screen(d, n):
    d.rectangle((0, 0, n, n), fill='#140b1a'); d.rectangle((.05 * n, .05 * n, .95 * n, .95 * n), fill='#0b2a33')
    for i in range(9): x = .12 + i * .09; h = [.2, .45, .3, .6, .75, .5, .35, .62, .25][i]; d.rectangle((x * n, (.86 - h) * n, (x + .06) * n, .86 * n), fill=['#19e6ff', '#19e6ff', '#ff3a9c'][i % 3])
R = {'hub': disc(hub), 'hubP': disc(hubP), 'dial': disc(dial), 'cone': disc(cone), 'screen': disc(screen)}
def tint(im, c, k=1.5): g = np.asarray(im.convert('L')).astype(float)[..., None] / 255; return Image.fromarray(np.clip(g * np.array(c) * k * 2.2, 0, 255).astype(np.uint8))
R['hoseG'] = tint(t['rubber'], (150, 225, 40)); R['hoseP'] = tint(t['rubber'], (255, 50, 140)); R['hoseD'] = tint(t['rubber'], (110, 96, 128))
def leaf(edge, body, vein, n=256):   # one broad leaf, its foot at the bottom, a bright edge; the ground outside is the edge colour, darker (the card is cut to the leaf's shape in the mesh)
    im = Image.new('RGB', (n * 2, n * 2), body); d = ImageDraw.Draw(im); m = n * 2
    for i in range(26): y = m - i * m / 24; d.line((m / 2, y, 0, y - m * .32), fill=vein, width=5); d.line((m / 2, y, m, y - m * .32), fill=vein, width=5)
    d.line((m / 2, 0, m / 2, m), fill=vein, width=12); d.rectangle((0, 0, m * .07, m), fill=edge); d.rectangle((m * .93, 0, m, m), fill=edge); d.rectangle((0, 0, m, m * .02), fill=edge); return im.resize((n, n), Image.LANCZOS)
R['leafC'] = leaf('#22f0ff', '#3a2b4e', '#241a34'); R['leafP'] = leaf('#ff7ab8', '#e0246f', '#8c1348'); R['leafG'] = leaf('#a4e23a', '#3f6b2a', '#24441c')
A = Image.new('RGB', (1024, 1024), '#1b1222'); CELL = {}
def put(k, im, x, y, w, h=None): h = h or w; CELL[k] = (x, y, w, h); A.paste(im.resize((w, h), Image.LANCZOS), (x, y))
for i, k in enumerate(('pink', 'green', 'teal', 'mixP', 'mixD')): put(k, t[k], i * 204, 0, 204)
for i, k in enumerate(('dark', 'mixG', 'mixT', 'crown', 'stick')): put(k, t[k], i * 204, 204, 204)
for i, k in enumerate(('steel', 'rust', 'cream', 'haz', 'tread', 'mach')): put(k, t[k], i * 170, 408, 170)
for i, k in enumerate(('vent', 'wood', 'conc')): put(k, t[k], i * 170, 578, 170)
for i, k in enumerate(('hub', 'hubP', 'dial', 'cone')): put(k, R[k], 510 + i * 128, 578, 128)
for i, k in enumerate(('hoseD', 'hoseG', 'hoseP')): put(k, R[k], 510 + i * 128, 708, 126, 60)
put('screen', R['screen'], 894, 708, 128, 128)
for i, k in enumerate(('leafC', 'leafP', 'leafG')): put(k, R[k], i * 128, 752, 128, 256)
SW = dict(ink='#100716', black='#241a2e', edge='#746886', steelS='#b8afc6', pinkS='#ff2f86', greenS='#93d62c', tealS='#1fa596', creamS='#efe6d2', yellow='#f2a81e', skin='#e9cdbd', brown='#6b4a3c', card='#b98a55',
  cyanL='#2cf3ff', pinkL='#ff3ab0', whiteL='#fff2d8', redL='#ff2c2c', cyanO='#123c46', pinkO='#4a1236', whiteO='#4d4438', redO='#471016', amber='#ffb52c', greenL='#7dff4a', bun='#d98a35', moss='#5d7a2c')
for i, (k, c) in enumerate(SW.items()): x, y = 392 + i % 10 * 48, 776 + i // 10 * 48; A.paste(c, (x, y, x + 46, y + 46)); CELL[k] = (x + 6, y + 6, 34, 34)
A.save('textures/assets/works.webp', quality=90, method=6)
import json; js = 'const ASA = ' + json.dumps(CELL, separators=(',', ':')) .replace('"', '') + ';'; open('/tmp/asa.js', 'w').write(js); print(js); import os; print(os.path.getsize('textures/assets/works.webp') // 1024, 'KB')
