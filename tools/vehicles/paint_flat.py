# ROACH'S FLAT ONE, its paint: python3 tools/vehicles/paint_flat.py -> textures/vehicles/herocar_flat.webp, then tools/herocar_crate.py flat, tools/paintshop/make.py car:flat. Cells: HCA in src/12zzm_herocar.js; who uses which: src/12zzm_hs_flat.js
SHEET = 'needle_van_flat.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im); C.update(fur=(800,704,224,224))
HOT, PLUM2, DEEP, BONE2, CRUST = '#e04a84', '#7c3a74', '#54305e', '#d9ccc0', '#8a5038'
def pl(w, h, c, seed, amt=.95, fl=.885): return blotch(rusty(w, h, c, amt, 12), CRUST, fl, 16, seed)
# THE BACK, seen from the side it lies on: the nose left, the spine at the top. Plates in three tones, a dark crack between them, a bright worn lip on each front edge
def back(seed):
    a = Image.new('RGB', (448, 224)); X = [0, 75, 143, 286, 354, 448]; T = [[PLUM2, HOT], [HOT, PLUM2], [PLUM2, DEEP], [HOT, PLUM2], [DEEP, HOT]]
    for i in range(5):
        for j in range(2):
            y0, y1 = ((0, 112), (112, 224))[j]; w = X[i + 1] - X[i]; b = pl(w, y1 - y0, T[i][j], seed + i * 7 + j * 3); d = ImageDraw.Draw(b)
            for n in range(5): x, y = rng.random() * w, rng.random() * 112; q = rng.uniform(10, 34); d.line([(x, y), (x + q, y + rng.uniform(-6, 6))], fill=('#f0a0b8' if T[i][j] == HOT else '#b06aa0'), width=1)
            a.paste(b, (X[i], y0))
    d = ImageDraw.Draw(a)
    for i in range(1, 5): d.line([(X[i], 0), (X[i], 224)], fill=INK, width=3); d.line([(X[i] + 4, 6), (X[i] + 4, 218)], fill='#f3a9bf', width=1)
    d.line([(p, 112 + 5 * math.sin(p * .05)) for p in range(0, 449, 8)], fill=INK, width=3); rivets(d, [(X[i] + 13, y) for i in range(1, 5) for y in (28, 74, 146, 196)], 1, 2.2)
    return a
A = back(911); paste(im, 'doorL', A); paste(im, 'doorR', back(955).transpose(Image.FLIP_LEFT_RIGHT))
# THE BELLY: bone, plate lines, black ends, his cockroach as a stencil. The cell is the whole belly from below: its top = the TAIL end (v = 1 - u: the nose is at the bottom)
W, H = 288, 224; B = pl(W, H, BONE2, 933, .7, .93); q = B.resize((W * 4, H * 4)); d = ImageDraw.Draw(q); E = lambda x, y, rx, ry, f: d.ellipse([(x - rx) * 4, (y - ry) * 4, (x + rx) * 4, (y + ry) * 4], fill=f)
# (1 m = 185 px across, 53 px along: everything is drawn 3.5 times as wide as it is long)
def roach(cx, cy, k):
    s = lambda x, y: ((cx + x * k * 3.46) * 4, (cy + y * k) * 4); ink = '#2a1c2c'
    for m in (1, -1):
        for (x0, y0), (x1, y1), (x2, y2) in (((.2, -.35), (.75, -.75), (.85, -1.25)), ((.25, .0), (.95, .1), (1.15, .6)), ((.2, .35), (.85, .75), (1.0, 1.5))): d.line([s(m * x0, y0), s(m * x1, y1), s(m * x2, y2)], fill=ink, width=14, joint='curve')
        d.line([s(m * .1, -.95), s(m * .4, -1.5), s(m * .95, -1.8)], fill=ink, width=8, joint='curve')
    E(cx, cy + .15 * k, .42 * k * 3.46, 1.0 * k, ink); E(cx, cy - .72 * k, .33 * k * 3.46, .32 * k, ink); d.line([s(0, -.4), s(0, 1.1)], fill=BONE2, width=8)
    for y in (0, .35, .7): d.line([s(-.34, y), s(.34, y)], fill=BONE2, width=5)
d.rectangle([0, 0, W * 4, 24 * 4], fill='#2e2432'); d.rectangle([0, 200 * 4, W * 4, H * 4], fill='#2e2432')
for x in range(-20, 300, 46): d.polygon([(x * 4, 200 * 4), ((x + 23) * 4, 200 * 4), ((x + 38) * 4, 186 * 4), ((x + 15) * 4, 186 * 4)], fill=HOT)
roach(144, 58, 15); roach(144, 168, 13)
B = q.resize((W, H), Image.LANCZOS); d = ImageDraw.Draw(B)
for u in (.167, .319, .638, .79): d.line([(0, H * (1 - u)), (W, H * (1 - u))], fill=INK, width=2)
rivets(d, [(x, H * (1 - u) + 5) for u in (.167, .319, .638, .79) for x in range(20, 288, 50)], 1, 1.8); paste(im, 'bonnet', B)
paste(im, 'cloth', (lambda a: (lambda d: [d.line([(x, 0), (x + rng.uniform(-14, 14), 224)], fill=c, width=int(rng.integers(2, 7))) for x in range(4, 224, 15) for c in [('#8a2a56', '#f07aa4', '#a83668')[int(rng.integers(3))]]] and a)(ImageDraw.Draw(a)))(rusty(224, 224, '#d8447c', .5, 4)))
paste(im, 'tusk', rusty(128, 96, '#8a4a6e', .95, 8)); paste(im, 'tube', rusty(128, 96, '#544a6c', .95, 5)); paste(im, 'rust', rusty(128, 96, '#7a5444', 1.1, 6)); paste(im, 'char', rusty(224, 160, '#43304a', .85, 9)); paste(im, 'cover', pl(128, 128, PLUM2, 977)); paste(im, 'belt', rusty(128, 96, '#5c4a30', .4, 4))
def lea(w, h, n, c, dk, lt): a = rusty(w, h, c, .3, 3); d = ImageDraw.Draw(a); [d.line([(0, int(h * i / n)), (w, int(h * i / n))], fill=dk, width=4) for i in range(1, n)]; [d.line([(0, int(h * i / n) + 4), (w, int(h * i / n) + 4)], fill=lt, width=1) for i in range(1, n)]; return a
paste(im, 'seat', lea(128, 128, 5, '#6a5636', '#33281c', '#9a8250'))
def gl(d, k, i): [d.line([(0, y * k), (224 * k, y * k)], fill=tuple(int(a + (b - a) * y / 160) for a, b in zip((120, 100, 140), (52, 36, 62))), width=k) for y in range(161)]; [d.polygon([(x * k, 160 * k), ((x + w) * k, 160 * k), ((x + w + 70) * k, 0), ((x + 70) * k, 0)], fill=c) for x, w, c in ((30, 34, '#b79ac0'), (78, 9, '#b79ac0'))]
paste(im, 'tank', scale2(gl, 224, 160))
paste(im, 'xlamp', scale2(lambda d, k, i: (d.rectangle([0, 0, 999, 999], fill='#17111b'), [d.ellipse([(64 - r) * k, (64 - r) * k, (64 + r) * k, (64 + r) * k], fill=f) for r, f in ((63, INK), (59, '#a82a5c'), (52, '#f0508c'), (40, '#ff7fb0'), (24, '#ffc4dc'), (12, '#fff0f6'))], d.arc([22 * k, 22 * k, 106 * k, 106 * k], 200, 250, fill='#ffe6f0', width=5 * k)), 128, 128))
paste(im, 'wheel', wheelart('#7a5038', '#5e3a2e', '#a87a58', HOT)); save(im, 'flat')
