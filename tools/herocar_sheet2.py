# THE STRANGE HERO CARS' PAINT (docs/HERO_CARS_B.md): python3 tools/herocar_sheet2.py stretch|bug|kilo|.. -> textures/vehicles/herocar_<name>.webp, then tools/herocar_crate.py, then tools/paintshop/make.py cars.
# The painter's helpers are those of tools/herocar_sheet.py; the drawings: images/reference/bigpush/herocars/lineup*.webp. Cells: HCA in src/12zzm_herocar.js (the same squares, each car paints its own things into them).
import sys, os; H = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'herocar_sheet.py')).read().split('\nKEEP = ')[0]; exec(H)
C.update(tusk=(768,608,128,96), check=(640,608,128,96), rust=(256,608,128,96), white=(512,608,128,96), skid=(512,448,256,160), jerry=(320,864,224,160), turbo=(544,864,256,160), eng=(192,704,192,160), arch2=(512,584,256,24))
REF = 'images/reference/bigpush/herocars/%s.webp'
def ref(n): return Image.open(REF % n).convert('RGB')
def tint(im, cells, t, k=1.0, a=6):   # the plain metal cells in this car's own tone; what is warm (rust) stays warm
    for c in cells:
        x, y, w, h = C[c]; p = np.asarray(im.crop((x, y, x + w, y + h))).astype(float); l = p.mean(-1, keepdims=True); warm = np.clip((p[..., :1] - p[..., 2:]) / 60, 0, 1); im.paste(Image.fromarray(np.clip((l * np.array(t) * (1 - warm) + p * warm) * k + a, 0, 255).astype(np.uint8)), (x, y))
def shade(a, top=1.12, bot=.82):   # hand-painted light: a little brighter at the top of a plate
    p = np.asarray(a).astype(float); p *= np.linspace(top, bot, p.shape[0])[:, None, None]; return Image.fromarray(np.clip(p, 0, 255).astype(np.uint8))
def streaks(a, c, n=8, w=3):   # rust runs down from the top edge / from bolts
    d = ImageDraw.Draw(a, 'RGBA')
    for _ in range(n): x = rng.random() * a.width; y = rng.random() * a.height * .5; l = rng.uniform(.12, .5) * a.height; d.polygon([(x - w, y), (x + w, y), (x + w * .3, y + l), (x - w * .2, y + l * .9)], fill=c)
    return a
def plate(w, h, base, rust, n=60, scr=None, run=None, light=None):   # worn paint + light + runs + broad brush marks
    a = worn(w, h, base, rust, n, scr=scr); d = ImageDraw.Draw(a, 'RGBA'); l = light or '#ffffff'; lr = tuple(int(l[i:i + 2], 16) for i in (1, 3, 5))
    for _ in range(7): x, y = rng.random() * w, rng.random() * h; q = rng.uniform(.15, .5) * w; d.polygon([(x, y), (x + q, y - 4), (x + q * .9, y + rng.uniform(5, 16)), (x + 6, y + rng.uniform(5, 14))], fill=lr + (16,))
    if run: streaks(a, run, max(3, w // 40))
    return shade(a)
def rivets(a, c='#0b0910', c2='#a99bb0', m=10, st=44):
    d = ImageDraw.Draw(a); W, H = a.size
    for x in range(m, W, st):
        for y in (m, H - m): d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=c); d.ellipse([x - 2, y - 3, x + 2, y + 1], fill=c2)
    return a
def glass(w, h, base='#241f34', hi='#5b5278', hi2='#8f86b0'):   # a dark pane with two bars of light
    a = Image.new('RGB', (w, h), base); d = ImageDraw.Draw(a); d.polygon([(w * .1, h), (w * .42, 0), (w * .62, 0), (w * .3, h)], fill=hi); d.polygon([(w * .36, h), (w * .68, 0), (w * .73, 0), (w * .41, h)], fill=hi2); d.polygon([(0, h), (w, h), (w, h * .86), (0, h * .92)], fill='#17131f'); return a
def swatch(im, L):
    for i, c in enumerate(L): im.paste(c, (288 + i * 48, 384, 336 + i * 48, 448))
def tyre(im, src, q, cell='wheel'):   # a wheel out of the drawing (its box q), squared up, on a black corner
    paste(im, cell, gain(rect(src, *q, 256, 256), 1.12, 4))
def stretch(im):
    S = ref('lineup2'); PL, PR = '#4d3350', ['#1d1420', '#8f4522', '#c2652c', '#7c5a80']; OR, OK = '#c9582a', ['#2a1512', '#6b2f1c', '#8f4522', '#e88a4c']; GO, GR = '#cf9434', ['#2c1a10', '#7a4a1c', '#a86a24', '#ffd884']
    tint(im, ('rust', 'eng'), (1.1, .95, 1.05), 1.15); tint(im, ('check',), (1.05, .95, 1.1), 1.0); tint(im, ('white',), (1, .97, 1.02), .8)
    run = (194, 98, 40, 120); D = plate(448, 224, PL, PR, 74, scr='#8a6a8e', run=run, light='#d8b0e0'); d = ImageDraw.Draw(D); d.polygon([(0, 150), (448, 150), (448, 224), (0, 224)], fill=OR); L2 = plate(448, 74, OR, OK, 60, run=(60, 24, 14, 110), light='#ffe0b0'); D.paste(L2, (0, 150)); d.line([(0, 150), (448, 150)], fill='#120b10', width=4)
    def handle(d, x): d.rounded_rectangle([x, 74, x + 64, 90], 7, fill='#120b10'); d.rounded_rectangle([x + 4, 77, x + 60, 85], 4, fill='#e2b050'); d.line([(x + 8, 79), (x + 50, 79)], fill='#fff0b8', width=2)
    E = D.copy(); d = ImageDraw.Draw(D); handle(d, 330); Dt = D.copy(); d = ImageDraw.Draw(E); handle(d, 54)
    patch = gain(rect(S, 424, 120, 474, 148, 104, 58), 1.1, 6); D.paste(patch, (60, 26)); E.paste(patch, (280, 26)); paste(im, 'doorL', D); paste(im, 'doorR', E)
    B = plate(288, 224, PL, PR, 60, scr='#8a6a8e', run=None, light='#e0b8e8'); d = ImageDraw.Draw(B)
    for x in (22, 262): d.line([(x, 6), (x, 218)], fill='#c98f34', width=4)
    d.polygon([(40, 20), (96, 12), (88, 40), (46, 46)], fill=OR); d.polygon([(196, 186), (250, 176), (244, 206), (202, 210)], fill=OR); paste(im, 'bonnet', B)
    A = plate(256, 160, PL, PR, 60, scr='#8a6a8e', run=run, light='#d8b0e0'); L2 = plate(256, 46, OR, OK, 34, run=(60, 24, 14, 110), light='#ffe0b0'); A.paste(L2, (0, 114)); d = ImageDraw.Draw(A); d.line([(0, 114), (256, 114)], fill='#120b10', width=3); paste(im, 'plain', A)
    paste(im, 'skid', plate(256, 160, OR, OK, 90, scr='#ffb070', run=(58, 24, 14, 120), light='#ffe0b0')); paste(im, 'front', plate(480, 160, PL, PR, 60)); paste(im, 'tusk', plate(128, 96, GO, GR, 22, scr='#ffe9a8', run=(110, 60, 20, 110), light='#fff4c0'))
    paste(im, 'tube', shade(plate(128, 96, OR, OK, 24, light='#ffe0b0'), 1.3, .7)); paste(im, 'char', plate(224, 160, '#3c3442', ['#17141c', '#6b4330', '#9a6238', '#6a6078'], 50)); paste(im, 'tank', glass(224, 160)); paste(im, 'belt', plate(128, 96, '#6d3a22', ['#2a1512', '#4a2416', '#a8683c'], 14))
    # wood of the tub: staves
    W = Image.new('RGB', (224, 224), '#8a5230'); d = ImageDraw.Draw(W); x = 0
    while x < 224:
        w = int(rng.integers(20, 31)); c = ['#96592f', '#84502e', '#a4683a', '#784626'][int(rng.integers(4))]; d.rectangle([x, 0, x + w, 224], fill=c); d.line([(x, 0), (x, 224)], fill='#2a160e', width=3); d.line([(x + 5, 0), (x + 4, 224)], fill='#c58a54', width=1)
        for _ in range(4): y = rng.random() * 224; d.line([(x + w * .5, y), (x + w * .56, y + rng.uniform(16, 60))], fill='#5a3018', width=1)
        x += w
    paste(im, 'cloth', shade(W, 1.15, .8)); paste(im, 'seat', gain(im.crop((896, 0, 1024, 128)), 1.0)); tyre(im, S, (246, 195, 334, 284)); paste(im, 'tread', treadst())
    R = plate(320, 96, PL, PR, 40, run=run); d = ImageDraw.Draw(R); d.rectangle([0, 66, 320, 96], fill=OR); d.line([(0, 66), (320, 66)], fill='#120b10', width=3); d.rectangle([0, 30, 320, 38], fill='#cf9434'); paste(im, 'rear', R)
    X = Image.new('RGB', (128, 128), '#e8dcc0'); d = ImageDraw.Draw(X); d.rectangle([0, 0, 127, 127], outline='#120b10', width=9); d.polygon([(14, 100), (70, 14), (96, 14), (40, 112)], fill='#ffffff'); d.line([(64, 8), (64, 120)], fill='#b9a888', width=3); d.line([(8, 64), (120, 64)], fill='#b9a888', width=3); paste(im, 'xlamp', X)
    paste(im, 'cover', shade(rivets(plate(128, 128, PL, PR, 30, light='#e0b8e8')))); T = text(112, 56, 'LONG', '#17141c', '#d9a040', 30); ImageDraw.Draw(T).rectangle([1, 1, 110, 54], outline='#2c1a10', width=3); paste(im, 'numpl', T); paste(im, 'hub', gain(rect(S, 268, 217, 312, 262, 80, 80), 1.2, 4))
    dd = im.crop((384, 704, 576, 832)); paste(im, 'dash', gain(dd, 1.1, 4))
    return ['#0b0910', '#ff3aa0', '#2b2430', '#d89a34', '#6a4470', '#e8dcc6', '#ff9a2c', '#fff0c8', '#d02a30', '#7d7484']
CARS = dict(stretch=stretch)
if __name__ == '__main__':
    name = sys.argv[1]; im = Image.open(OUT % 'plain').convert('RGB'); swatch(im, CARS[name](im)); im.save(OUT % name, quality=90, method=6); print(name, os.path.getsize(OUT % name) // 1024, 'KB')
