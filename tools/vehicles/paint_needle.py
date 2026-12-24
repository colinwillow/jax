# SEVEN'S NEEDLE, its paint: python3 tools/vehicles/paint_needle.py -> textures/vehicles/herocar_needle.webp, then tools/herocar_crate.py needle, tools/paintshop/make.py car:needle. Cells: HCA in src/12zzm_herocar.js; who uses which: src/12zzm_hs_needle.js
SHEET = 'needle_van_flat.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im); C.update(cloth=(800,704,224,224), turbo=(544,864,256,160), cover=(768,224,128,128))
HOT, LIL, DEEP, MUS, CRUST = '#e0458e', '#b493cc', '#a82c6e', '#e2a62c', '#8c4a34'
def pl(w, h, c, seed, fl=.95): return blotch(rusty(w, h, c, .8, 11), CRUST, fl, 15, seed)
# A SIDE, the nose left: hot pink, one lilac plate in the middle (they had no more pink), mustard at the point, a 7 in a ring by the cockpit
def side(seed, flip):
    a = pl(448, 224, HOT, seed); a.paste(pl(120, 150, LIL, seed + 1), (178, 74)); a.paste(pl(96, 70, DEEP, seed + 2), (352, 154)); d = ImageDraw.Draw(a)
    n = noise(64, 224, 8, seed + 3)[:, :]; m = pl(64, 224, MUS, seed + 4); g = np.linspace(1.1, 0, 64)[None, :]; a.paste(m, (0, 0), Image.fromarray((((g + (n - n.mean()) * .8) > .45) * 255).astype(np.uint8)))
    for x0, y0, x1, y1 in ((178, 74, 298, 224), (352, 154, 447, 223)): d.rectangle([x0, y0, x1, y1], outline=INK, width=2); rivets(d, [(x, y) for x in range(x0 + 9, x1, 26) for y in (y0 + 9, min(y1, 224) - 10)], 1, 2)
    for x in (124, 256, 330): d.line([(x, 0), (x, 224)], fill=INK, width=2)
    d.line([(0, 6), (448, 6)], fill='#ffa0c4', width=3); d.line([(0, 216), (448, 216)], fill='#7a1f52', width=6)
    for i in range(26): x, y, q = rng.uniform(60, 440), rng.uniform(16, 210), rng.uniform(8, 40); d.line([(x, y), (x + q, y + rng.uniform(-3, 3))], fill='#ff9cc6', width=1)
    # the 7: the plate's cell is drawn .60 m high x 3.6 m long over 224 x 448, so it is stretched 2.9 times in y here
    q = Image.new('RGBA', (400, 400), (0, 0, 0, 0)); e = ImageDraw.Draw(q); P = [(40, 60), (352, 36), (366, 124), (214, 372), (112, 352), (232, 138), (52, 152)]; e.polygon(P, fill=INK); e.line(P + P[:2], fill=INK, width=44, joint='curve'); e.polygon([(52, 74), (340, 52), (350, 118), (298, 204), (222, 158), (252, 122), (64, 138)], fill=MUS); e.polygon([(222, 158), (298, 204), (206, 356), (130, 340)], fill='#f0e2d6'); e.line([(222, 158), (298, 204)], fill=INK, width=12)
    q = q.resize((60, 172), Image.LANCZOS)
    if flip: a = a.transpose(Image.FLIP_LEFT_RIGHT); a.paste(q, (448 - 278 - 30 + 2, 30), q)
    else: a.paste(q, (278 - 30, 30), q)
    return a
paste(im, 'doorL', side(1201, False)); paste(im, 'doorR', side(1231, True))
# THE TOP: the cell's top = the point. A lilac stripe down the middle, mustard rags of paint at the front, a joint half way
W, H = 288, 224; T = pl(W, H, HOT, 1261); s = pl(84, H, LIL, 1262); T.paste(s, (102, 0)); d = ImageDraw.Draw(T); [d.line([(x, 0), (x, H)], fill=INK, width=3) for x in (101, 187)]
n = noise(W, H, 9, 1263); g = np.linspace(1.05, -1.2, H)[:, None]; T.paste(pl(W, H, MUS, 1264), (0, 0), Image.fromarray((((g + (n - n.mean()) * .9) > .55) * 255).astype(np.uint8)))
d = ImageDraw.Draw(T); d.line([(0, 109), (W, 109)], fill=INK, width=3); d.line([(0, 113), (W, 113)], fill='#ffa0c4', width=2); rivets(d, [(x, y) for y in (100, 122, 212) for x in range(16, 288, 32)], 1, 2.2)
for i in range(5): y = 134 + i * 14; d.polygon([(118, y), (144, y + 9), (170, y), (170, y + 6), (144, y + 15), (118, y + 6)], fill='#e9d9ea' if i % 2 else HOT)
paste(im, 'bonnet', T)
paste(im, 'turbo', pl(256, 160, MUS, 1270, .86)); paste(im, 'cover', pl(128, 128, HOT, 1280)); 
r = pl(320, 96, HOT, 1290); r.paste(pl(110, 96, LIL, 1291), (0, 0)); d = ImageDraw.Draw(r); d.line([(110, 0), (110, 96)], fill=INK, width=3); d.line([(0, 90), (320, 90)], fill='#ffa0c4', width=3); paste(im, 'rear', r)
# the parachute bags: olive canvas, folds, one seam
a = rusty(224, 224, '#8d7a46', .35, 5); d = ImageDraw.Draw(a)
for i in range(22): x, y = rng.uniform(0, 224), rng.uniform(0, 224); d.line([(x, y), (x + rng.uniform(-22, 22), y + rng.uniform(14, 46))], fill=('#6a5a32', '#b09c62')[i % 2], width=int(rng.integers(2, 5)))
for y in (52, 164): d.line([(0, y), (224, y)], fill='#4e4226', width=4); [d.line([(x, y - 6), (x + 7, y - 6)], fill='#c8b67c', width=2) for x in range(3, 224, 14)]
paste(im, 'cloth', a)
paste(im, 'tube', rusty(128, 96, '#5a4d78', .85, 5)); paste(im, 'rust', rusty(128, 96, '#86604c', 1.1, 6)); paste(im, 'char', rusty(224, 160, '#4c3c58', .9, 9)); paste(im, 'belt', rusty(128, 96, '#4a3230', .4, 4))
def lea(w, h, n, c, dk, lt): a = rusty(w, h, c, .3, 3); d = ImageDraw.Draw(a); [d.line([(0, int(h * i / n)), (w, int(h * i / n))], fill=dk, width=4) for i in range(1, n)]; [d.line([(0, int(h * i / n) + 4), (w, int(h * i / n) + 4)], fill=lt, width=1) for i in range(1, n)]; return a
paste(im, 'seat', lea(128, 128, 5, '#6e4636', '#33201c', '#a47252'))
def gl(d, k, i): [d.line([(0, y * k), (224 * k, y * k)], fill=tuple(int(a + (b - a) * y / 160) for a, b in zip((126, 132, 190), (62, 48, 92))), width=k) for y in range(161)]; [d.polygon([(x * k, 160 * k), ((x + w) * k, 160 * k), ((x + w + 70) * k, 0), ((x + 70) * k, 0)], fill=c) for x, w, c in ((30, 34, '#c4c0ea'), (78, 9, '#c4c0ea'))]
paste(im, 'tank', scale2(gl, 224, 160))
# slicks: grooves only, a grey bloom
a = rusty(128, 96, '#4a4450', .2, 3); d = ImageDraw.Draw(a); [d.line([(x, 0), (x, 96)], fill='#2a2630', width=3) for x in (22, 64, 106)]; [d.line([(x, y), (x + 5, y + 9)], fill='#6c6470', width=1) for x, y in zip(rng.uniform(0, 122, 40), rng.uniform(0, 86, 40))]; paste(im, 'tread', a)
# the rim: ten dark gaps = spokes, so the little front wheel reads as a wire wheel
def wh(d, k, i):
    c = 128 * k; R0 = c * .98; ring = lambda r, f: d.ellipse([c - r * R0, c - r * R0, c + r * R0, c + r * R0], fill=f); d.rectangle([0, 0, 9999, 9999], fill='#38323e'); ring(1, '#38323e'); ring(.9, '#4c4452'); ring(.84, '#38323e'); ring(.73, INK); ring(.7, '#a9a0b4'); ring(.6, INK); ring(.57, '#241c28')
    for j in range(10): a = j / 10 * 6.283; d.line([(c, c), (c + math.cos(a) * R0 * .62, c + math.sin(a) * R0 * .62)], fill=INK, width=13 * k); d.line([(c, c), (c + math.cos(a) * R0 * .6, c + math.sin(a) * R0 * .6)], fill='#c2b8cc', width=7 * k)
    ring(.24, INK); ring(.2, HOT); ring(.09, INK)
paste(im, 'wheel', scale2(wh, 256, 256)); save(im, 'needle')
