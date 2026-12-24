# THE RAT, its paint: python3 -B tools/vehicles/paint_rat.py -> textures/vehicles/herocar_rat.webp, then tools/herocar_crate.py rat, tools/vehicles/ink.py rat. Who uses which cell: src/12zzr_rat.js
SHEET = 'bikes.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im); C.update(fur=(800,704,224,224), turbo=(544,864,256,160), xbrass=(544,864,128,80), xrope=(672,864,128,80))
PINK, HOT, WINE, BRASS, CRUST, BONE, SLATE, TEAL = '#e0407f', '#7a3a6c', '#5a2748', '#80603e', '#8a4c2c', '#e6d6bc', '#463a58', '#5f9a96'; FIRE = '#e8792c'; GREEN, OLIVE, WOOD, OLD = '#9acb2c', '#66763a', '#a06a3c', '#7c4632'
C.update(arch=(512,448,256,160), fin=(768,608,128,96))
def panel(w, h, base, seed, amt=1., flakes=.9): return blotch(rusty(w, h, base, amt), CRUST, flakes, 20, seed)
def plate(w, h, base, seed, amt=1., flakes=.9, inset=5, r=3.2, more=None):   # one armour plate: an ink edge, a light bevel on two sides, rivets in the corners, a few deep scratches
    k = 4; a = panel(w, h, base, seed, amt, flakes).resize((w * k, h * k)); d = ImageDraw.Draw(a); q = np.random.default_rng(seed); b = tuple(int(min(255, int(base[i:i + 2], 16) * 1.12 + 26)) for i in (1, 3, 5)); dk = tuple(int(int(base[i:i + 2], 16) * .5) for i in (1, 3, 5))
    d.line([(4 * k, (h - 5) * k), (4 * k, 4 * k), ((w - 4) * k, 4 * k)], fill=b, width=int(2.6 * k)); d.line([(5 * k, (h - 4) * k), ((w - 4) * k, (h - 4) * k), ((w - 4) * k, 5 * k)], fill=dk, width=int(3 * k)); d.rectangle([0, 0, w * k - 1, h * k - 1], outline=INK, width=int(2.4 * k))
    for _ in range(4):
        x, y, l, t = q.random() * w, q.random() * h, q.uniform(.1, .3) * w, q.uniform(-.5, .5); d.line([(x * k, y * k), ((x + l) * k, (y + l * t) * k)], fill=dk, width=int(1.3 * k)); d.line([(x * k, (y + 1.4) * k), ((x + l) * k, (y + l * t + 1.4) * k)], fill=b, width=int(.8 * k))
    if more: more(d, k)
    rivets(d, [(x, y) for x in (4 + inset + r, w - 4 - inset - r) for y in (4 + inset + r, h - 4 - inset - r)], k, r); return a.resize((w, h), Image.LANCZOS)
paste(im, 'tusk', plate(128, 96, BONE, 1311, 1.05, .94)); paste(im, 'cover', plate(128, 128, OLIVE, 1320, 1.0, .93, 6, 4)); paste(im, 'belt', rusty(128, 96, '#3c3440', .7, 6))
# the vents: a dark frame, five slots
def vent(d, k, i):
    d.rectangle([0, 0, 9999, 9999], fill='#2a2430'); d.rectangle([3 * k, 3 * k, 188 * k, 156 * k], outline='#5c4f62', width=3 * k); d.rectangle([0, 0, 192 * k - 1, 160 * k - 1], outline=INK, width=3 * k)
    for j in range(5): y = 24 + j * 24; d.rounded_rectangle([26 * k, y * k, 166 * k, (y + 15) * k], 5 * k, fill='#0d0a12'); d.line([(30 * k, (y + 16) * k), (164 * k, (y + 16) * k)], fill='#75657a', width=2 * k); d.line([(30 * k, (y - 1) * k), (164 * k, (y - 1) * k)], fill='#443a4a', width=2 * k)
    rivets(d, [(x, y) for x in (13, 179) for y in (13, 147)], k, 4)
v = scale2(vent, 192, 160); w_ = np.asarray(v).astype(float); g = np.asarray(rusty(192, 160, '#8a7a88', .9, 8).convert('L')).astype(float); paste(im, 'rad', Image.fromarray(np.clip(w_ * (g / np.median(g))[..., None], 0, 255).astype(np.uint8)))
# big fields of three colours with thick ink between them
def dazzle(w, h, seed, cuts, cols=(BONE, FIRE, SLATE), ink=17):
    k = 4; fs = [panel(w, h, c, seed + n, 1.05, .9).resize((w * k, h * k)) for n, c in enumerate(cols)]; out = fs[0].copy()
    for n, poly in cuts:
        m = Image.new('L', out.size); q = [(x * w * k, y * h * k) for x, y in poly]; ImageDraw.Draw(m).polygon(q, fill=255); out.paste(Image.new('RGB', out.size, INK), (0, 0), m.filter(ImageFilter.MaxFilter(ink))); out.paste(fs[n], (0, 0), m)
    return out.resize((w, h), Image.LANCZOS)
def riv(a, P, r=4): k = 4; q = a.resize((a.width * k, a.height * k)); rivets(ImageDraw.Draw(q), P, k, r); return q.resize(a.size, Image.LANCZOS)
# the side plate: what was left of three others
paste(im, 'plain', dazzle(256, 160, 3417, [(1, [(-.1, -.1), (.34, -.1), (.46, .5), (.3, 1.1), (-.1, 1.1)]), (2, [(.7, -.1), (1.1, -.1), (1.1, .7), (.82, .52)])], cols=(BONE, PINK, HOT)))
# the plough: a ship's side once. Rust all over, a rest of paint, the shine where it scrapes; weld seams
def ploughside(f):
    k = 3; a = blotch(rusty(448, 224, '#96583a', 1.15, 16), '#4c2a24', 1., 30, 3501); b = blotch(rusty(448, 224, '#6f5a78', 1., 10), CRUST, 1., 26, 3502); m = Image.new('L', (448, 224)); ImageDraw.Draw(m).polygon([(0, 0), (190, 0), (150, 70), (176, 120), (96, 224), (0, 224)], fill=255); a.paste(Image.new('RGB', a.size, INK), (0, 0), m.filter(ImageFilter.MaxFilter(5))); a.paste(b, (0, 0), m)
    a = a.resize((448 * k, 224 * k)); d = ImageDraw.Draw(a)
    for y, c in ((206, '#c98a5c'), (214, '#e2b68c')): d.line([(0, y * k), (448 * k, y * k)], fill=c, width=6 * k)
    for x0, y0, x1, y1 in ((300, 0, 262, 224), (30, 150, 262, 120)):
        n = 26
        for i in range(n): x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n; d.ellipse([(x - 5) * k, (y - 4) * k, (x + 5) * k, (y + 4) * k], fill=INK); d.ellipse([(x - 3.4) * k, (y - 3) * k, (x + 3) * k, (y + 2) * k], fill='#b88466')
    a = a.resize((448, 224), Image.LANCZOS); return a.transpose(Image.FLIP_LEFT_RIGHT) if f else a
paste(im, 'doorL', riv(ploughside(True), [(18, 20), (18, 196), (430, 20), (430, 196), (224, 24)])); paste(im, 'doorR', riv(ploughside(False), [(18, 20), (18, 196), (430, 20), (430, 196), (224, 24)]))
# the tank: green, worn through; the grinning slime
w_ = dazzle(288, 224, 3533, [(1, [(-.1, .8), (.4, .72), (1.1, .84), (1.1, 1.1), (-.1, 1.1)])], cols=(GREEN, OLD, SLATE)); paste(im, 'bonnet', w_)
# the boxes: planks, nails, a stencil
def boxes(d, k, i):
    d.rectangle([0, 0, 9999, 9999], fill=WOOD); rn = np.random.default_rng(3601)
    for j, c in enumerate(('#a8703e', '#96602f', '#b27a48', '#9a6638')): y = j * 56; d.rectangle([0, y * k, 224 * k, (y + 56) * k], fill=c); [d.line([(x * k, (y + yy) * k), ((x + l) * k, (y + yy + 2) * k)], fill='#6e4524', width=int(1.6 * k)) for x, yy, l in zip(rn.uniform(-20, 200, 9), rn.uniform(8, 50, 9), rn.uniform(30, 110, 9))]; d.line([(0, y * k), (224 * k, y * k)], fill=INK, width=5 * k); d.line([(0, (y + 4) * k), (224 * k, (y + 4) * k)], fill='#d49c64', width=2 * k)
    for x in (0, 200): d.rectangle([x * k, 0, (x + 24) * k, 224 * k], fill='#875428', outline=INK, width=3 * k); [d.ellipse([(x + 8) * k, (y - 4) * k, (x + 16) * k, (y + 4) * k], fill=INK) for y in (28, 84, 140, 196)]
w_ = np.asarray(scale2(boxes, 224, 224)).astype(float); g = np.asarray(rusty(224, 224, '#8a7a88', .7, 6)).astype(float) / 130; w_ = Image.fromarray(np.clip(w_ * g, 0, 255).astype(np.uint8)); paste(im, 'fur', put(w_, carved('icons', 0, 0, 104, 104), 60, 60, .5))
# the bags: green cloth, a flap, two straps with buckles
def bag(d, k, i):
    d.rectangle([0, 0, 9999, 9999], fill=OLIVE); d.rectangle([0, 0, 224 * k, 70 * k], fill='#75864a'); d.line([(0, 70 * k), (224 * k, 70 * k)], fill=INK, width=5 * k)
    for y in (62, 150): [d.line([(x * k, y * k), ((x + 7) * k, y * k)], fill='#c2c684', width=2 * k) for x in range(4, 224, 13)]
    for x in (52, 152): d.rectangle([x * k, 0, (x + 20) * k, 160 * k], fill='#7a4a30', outline=INK, width=3 * k); d.rectangle([(x - 4) * k, 80 * k, (x + 24) * k, 102 * k], fill='#c99a5a', outline=INK, width=3 * k); d.rectangle([(x + 5) * k, 86 * k, (x + 15) * k, 96 * k], fill='#3a2430')
w_ = np.asarray(scale2(bag, 224, 160)).astype(float); g = np.asarray(rusty(224, 160, '#8a7a88', .6, 10)).astype(float) / 130; paste(im, 'tank', Image.fromarray(np.clip(w_ * g, 0, 255).astype(np.uint8)))
# the bed roll: pink cloth in folds, its end a spiral; the rope
def roll(d, k, i):
    d.rectangle([0, 0, 9999, 9999], fill='#c03a72')
    for x in range(0, 256, 32): d.rectangle([x * k, 0, (x + 14) * k, 160 * k], fill='#a22d62'); d.line([((x + 15) * k, 0), ((x + 15) * k, 160 * k)], fill='#e06a98', width=3 * k); d.line([(x * k, 0), (x * k, 160 * k)], fill='#5a1c42', width=3 * k)
paste(im, 'arch', scale2(roll, 256, 160))
def spiral(d, k, i): d.rectangle([0, 0, 9999, 9999], fill='#c03a72'); P = [((64 + math.cos(a * .2) * (3 + a * .62)) * k, (48 + math.sin(a * .2) * (3 + a * .47)) * k) for a in range(0, 100)]; d.line(P, fill='#4a1838', width=6 * k, joint='curve'); d.line([(x + 4 * k, y + 3 * k) for x, y in P], fill='#e88ab0', width=2 * k)
paste(im, 'fin', scale2(spiral, 128, 96))
def rope(d, k, i): d.rectangle([0, 0, 999, 999], fill='#b89058'); [d.line([(x * k, 0), ((x + 40) * k, 80 * k)], fill=c, width=w * k) for x in range(-48, 140, 14) for c, w in (('#5c3a20', 4), )]
paste(im, 'xrope', scale2(rope, 128, 80))
paste(im, 'char', rusty(224, 160, '#5a4a4c', 1., 9)); paste(im, 'tube', rusty(128, 96, '#7a3438', 1.0, 9)); paste(im, 'rust', rusty(128, 96, '#8e5436', 1.1, 6))
# brass sleeves, wrapped
def wrap(d, k, i):
    d.rectangle([0, 0, 999, 999], fill=BRASS)
    for x in range(-10, 140, 13): d.line([(x * k, 0), ((x + 7) * k, 80 * k)], fill='#432c1e', width=2 * k); d.line([((x + 3) * k, 0), ((x + 10) * k, 80 * k)], fill='#a98458', width=2 * k)
w_ = np.asarray(scale2(wrap, 128, 80)).astype(float); g = np.asarray(rusty(128, 80, '#8a7a88', .75, 8)).astype(float) / 130; paste(im, 'xbrass', Image.fromarray(np.clip(w_ * g, 0, 255).astype(np.uint8)))
def quilt(d, k, i):
    d.rectangle([0, 0, 999, 999], fill='#5a3040')
    for a in range(-128, 256, 32): [d.line([(a * k, 0), ((a + 128) * k, 128 * k)], fill=c, width=w * k) for c, w in (('#744252', 9), ('#2a1620', 4))]; d.line([((a + 128) * k, 0), (a * k, 128 * k)], fill='#2a1620', width=4 * k)
    for y in range(0, 129, 16): [d.ellipse([(x - 3) * k, (y - 3) * k, (x + 3) * k, (y + 3) * k], fill='#c99a5a') for x in range((y // 16 % 2) * 16, 129, 32)]
paste(im, 'seat', scale2(quilt, 128, 128))
paste(im, 'xlamp', scale2(lambda d, k, i: (d.rectangle([0, 0, 999, 999], fill='#17111b'), [d.ellipse([(64 - r) * k, (64 - r) * k, (64 + r) * k, (64 + r) * k], fill=f) for r, f in ((63, INK), (59, '#d8a860'), (52, '#f2d49a'), (43, '#ffe9bc'), (28, '#fff6dc'))], [d.line([((64 + x) * k, 12 * k), ((64 + x) * k, 116 * k)], fill='#d9b478', width=2 * k) for x in (-34, -12, 12, 34)], d.arc([20 * k, 20 * k, 108 * k, 108 * k], 200, 255, fill='#ffffff', width=6 * k)), 128, 128))
paste(im, 'wheel', wheelart('#9a6a3c', '#5a3828', '#d8a468', '#c03a72'))
# warm chrome
W_ = Image.new('RGB', (128, 96)); d = ImageDraw.Draw(W_)
for y in range(96): t = y / 95; c = (236, 226, 214) if t < .16 else (204, 190, 182) if t < .42 else (92, 74, 92) if t < .62 else (150, 134, 140) if t < .86 else (212, 170, 140); d.line([(0, y), (128, y)], fill=c)
paste(im, 'white', Image.blend(W_, rusty(128, 96, '#b8a8a4', .7, 12), .28))
save(im, 'rat')
