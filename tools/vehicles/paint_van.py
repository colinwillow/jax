# FUSE'S VAN, its paint: python3 tools/vehicles/paint_van.py -> textures/vehicles/herocar_van.webp, then tools/herocar_crate.py van, tools/paintshop/make.py car:van. Cells: HCA in src/12zzm_herocar.js; who uses which: src/12zzm_hs_van.js
SHEET = 'needle_van_flat.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im); C.update(fur=(800,704,224,224), turbo=(544,864,256,160))
GREY, NAVY, OR, CRUST, STEEL = '#b9aca2', '#3f4a66', '#ee7424', '#8a4c2c', '#5c5560'
def runs(a, P, n=5, l=(10, 40), c=(CRUST, '#5e3226')):   # rust that runs down from bolts + seams
    d = ImageDraw.Draw(a)
    for x, y in P:
        for i in range(n): q = x + rng.integers(-9, 9); h = int(rng.integers(*l)); d.polygon([(q, y), (q + 3, y), (q + 2, y + h)], fill=c[i % 2])
    return a
def panel(w, h, base, seed, amt=1., flakes=.88): return blotch(rusty(w, h, base, amt), CRUST, flakes, 20, seed)
# the box's upper half: grey, a riveted patch, seams, a stencilled little fuse bomb that looks at you
def bomb(d, x, y, r, k, ink=INK, body='#2a2432', eye='#ff9a2c'):
    e = lambda a, b, q, f: d.ellipse([(a - q) * k, (b - q) * k, (a + q) * k, (b + q) * k], fill=f)
    d.line([((x + r * .5) * k, (y - r * .7) * k), ((x + r * .85) * k, (y - r * 1.25) * k), ((x + r * 1.35) * k, (y - r * 1.2) * k)], fill=ink, width=int(r * .3 * k)); d.line([((x + r * .5) * k, (y - r * .7) * k), ((x + r * .85) * k, (y - r * 1.25) * k), ((x + r * 1.35) * k, (y - r * 1.2) * k)], fill='#e2d6cc', width=int(r * .14 * k))
    for i in range(7): a = i / 7 * 6.283; d.line([((x + r * 1.42 + math.cos(a) * r * .16) * k, (y - r * 1.2 + math.sin(a) * r * .16) * k), ((x + r * 1.42 + math.cos(a) * r * .42) * k, (y - r * 1.2 + math.sin(a) * r * .42) * k)], fill='#ff9a2c', width=int(r * .12 * k))
    e(x, y, r * 1.08, ink); e(x, y, r * .98, body); d.arc([(x - r * .84) * k, (y - r * .84) * k, (x + r * .84) * k, (y + r * .84) * k], 190, 262, fill='#6a6078', width=int(r * .12 * k)); e(x, y - r * .06, r * .5, ink); e(x, y - r * .06, r * .43, eye); e(x, y - r * .06, r * .24, '#fff0b8'); e(x + r * .02, y - r * .06, r * .1, ink)
    d.arc([(x - r * .42) * k, (y + r * .5) * k, (x + r * .42) * k, (y + r * 1.0) * k], 200, 340, fill=eye, width=int(r * .12 * k))
def side(flip):
    a = panel(448, 224, GREY, 811, .9, .9); d = ImageDraw.Draw(a); seams(d, [[(112, 0), (112, 224)], [(336, 0), (336, 224)], [(0, 30), (448, 30)]], w=2); rivets(d, [(x, 10) for x in range(14, 448, 30)] + [(x, y) for x in (100, 236, 348, 212) for y in range(48, 220, 34)], 1, 2.2)
    d.rectangle([32, 62, 96, 128], fill=INK); a.paste(panel(60, 62, '#c9bdb0', 822), (34, 64)); d = ImageDraw.Draw(a); rivets(d, [(40, 70), (88, 70), (40, 120), (88, 120)], 1, 2.2)
    runs(a, [(60, 128), (112, 34), (236, 34), (336, 36), (420, 34), (180, 40)], 5, (14, 60))
    b = a.crop((246, 26, 396, 176)).resize((896, 600)); q = ImageDraw.Draw(b); bomb(q, 96, 78, 46, 4); b = b.resize((150, 150), Image.LANCZOS)   # (the panel is wider than its cell: .67)
    b = b.transpose(Image.FLIP_LEFT_RIGHT) if flip else b; a.paste(b, (246, 26)); return a
paste(im, 'doorL', side(False)); paste(im, 'doorR', side(True).transpose(Image.FLIP_LEFT_RIGHT))
P_ = panel(256, 160, NAVY, 833, 1., .87); d = ImageDraw.Draw(P_); seams(d, [[(128, 0), (128, 160)]], w=2); rivets(d, [(x, 9) for x in range(12, 256, 28)] + [(x, 150) for x in range(12, 256, 28)], 1, 2); paste(im, 'plain', runs(P_, [(40, 12), (128, 10), (200, 12), (90, 60)], 4, (10, 40)))
B = panel(288, 224, GREY, 844, 1.05, .86); d = ImageDraw.Draw(B); seams(d, [[(0, 74), (288, 74)], [(0, 150), (288, 150)]], w=2); rivets(d, [(x, y) for x in range(16, 288, 36) for y in (66, 158)], 1, 2); paste(im, 'bonnet', B)
F = panel(480, 160, NAVY, 855, 1.1, .85); d = ImageDraw.Draw(F); d.rectangle([0, 0, 480, 16], fill=INK); F.paste(panel(480, 15, GREY, 856), (0, 0)); d = ImageDraw.Draw(F); rivets(d, [(x, 28) for x in range(18, 480, 40)], 1, 2.4)
for i in range(4): d.rounded_rectangle([170, 92 + i * 12, 310, 99 + i * 12], 3, fill='#17131f')
paste(im, 'front', runs(F, [(60, 40), (420, 44), (240, 30)], 5, (12, 40)))
def ramp(d, k, i):
    [d.line([(0, y * k), (320 * k, y * k)], fill=INK, width=2 * k) for y in (12, 84)]
    for x in range(-40, 330, 36): d.polygon([(x * k, 96 * k), ((x + 18) * k, 96 * k), ((x + 26) * k, 86 * k), ((x + 8) * k, 86 * k)], fill=OR)
R = panel(320, 96, NAVY, 866, 1., .88); q = R.resize((1280, 384)); d = ImageDraw.Draw(q); ramp(d, 4, q); R = q.resize((320, 96), Image.LANCZOS)
# (the ramp is .9 as wide as it is high, its cell 3.3 times: what is painted on it is stretched to come out round)
q = R.crop((60, 13, 260, 83)).resize((990, 1280)); bomb(ImageDraw.Draw(q), 112, 186, 82, 4); R.paste(q.resize((200, 70), Image.LANCZOS), (60, 13)); d = ImageDraw.Draw(R); rivets(d, [(x, 6) for x in range(14, 320, 32)], 1, 1.8); paste(im, 'rear', R)
paste(im, 'tusk', runs(panel(128, 96, OR, 877, 1.1, .8), [(30, 0), (90, 0)], 4, (6, 26))); paste(im, 'cover', runs(panel(128, 128, GREY, 888, 1.05), [(30, 4), (90, 6)], 4)); paste(im, 'arch', rusty(256, 160, STEEL, .95, 12)); paste(im, 'tube', rusty(128, 96, '#4a4550', .95, 5)); paste(im, 'rust', rusty(128, 96, '#64483e', 1.05, 6)); paste(im, 'char', rusty(224, 160, '#3e3846', .8, 9)); paste(im, 'belt', rusty(128, 96, '#6a4632', .4, 4))
def planks(w, h, cols, st, vert=True, seed=5):
    a = Image.new('RGB', (w, h)); d = ImageDraw.Draw(a); r = np.random.default_rng(seed); x = 0; W = w if vert else h
    while x < W:
        s = int(r.integers(*st)); b = rusty(s if vert else w, h if vert else s, cols[int(r.integers(len(cols)))], .5, 3); a.paste(b, (x, 0) if vert else (0, x)); d.line([(x, 0), (x, h)] if vert else [(0, x), (w, x)], fill='#1d120f', width=3); x += s
    return a
paste(im, 'lug', planks(256, 160, ['#7d7a40', '#6c6a38', '#8a8448'], (30, 42), False)); paste(im, 'cloth', planks(224, 224, ['#7a5a44', '#6b4c3a', '#86644a'], (24, 34), True, 9)); paste(im, 'turbo', rusty(256, 160, '#a03a3e', .75, 6))
def lea(w, h, n, c, dk, lt): a = rusty(w, h, c, .3, 3); d = ImageDraw.Draw(a); [d.line([(0, int(h * i / n)), (w, int(h * i / n))], fill=dk, width=4) for i in range(1, n)]; [d.line([(0, int(h * i / n) + 4), (w, int(h * i / n) + 4)], fill=lt, width=1) for i in range(1, n)]; return a
paste(im, 'seat', lea(128, 128, 5, '#7a4a36', '#3e2420', '#a86e50'))
def gl(d, k, i): [d.line([(0, y * k), (224 * k, y * k)], fill=tuple(int(a + (b - a) * y / 160) for a, b in zip((128, 118, 128), (48, 42, 58))), width=k) for y in range(161)]; [d.polygon([(x * k, 160 * k), ((x + w) * k, 160 * k), ((x + w + 70) * k, 0), ((x + 70) * k, 0)], fill=c) for x, w, c in ((30, 34, '#a59aa6'), (78, 9, '#a59aa6'))]
paste(im, 'tank', scale2(gl, 224, 160))
paste(im, 'xlamp', scale2(lambda d, k, i: (d.rectangle([0, 0, 999, 999], fill='#17111b'), [d.ellipse([(64 - r) * k, (64 - r) * k, (64 + r) * k, (64 + r) * k], fill=f) for r, f in ((63, INK), (59, '#b8481a'), (53, '#ee6a1a'), (44, '#ff8c26'), (30, '#ffb347'), (17, '#ffe6a0'), (9, '#fff8e0'))], [d.line([((64 + 32 * math.cos(a)) * k, (64 + 32 * math.sin(a)) * k), ((64 + 58 * math.cos(a)) * k, (64 + 58 * math.sin(a)) * k)], fill='#c2561a', width=2 * k) for a in [i * .5236 for i in range(12)]], d.arc([22 * k, 22 * k, 106 * k, 106 * k], 200, 250, fill='#fff0d0', width=5 * k)), 128, 128))
paste(im, 'wheel', wheelart('#8a5a40', '#6a4030', '#b98a68', '#ee7424')); T = scale2(lambda d, k, i: (d.rectangle([0, 0, 9999, 9999], fill='#e2d6cc'), d.rectangle([2 * k, 2 * k, 109 * k, 53 * k], outline=INK, width=3 * k), bomb(d, 54, 31, 15, k)), 112, 56); paste(im, 'numpl', T)
if 'hub' in C: paste(im, 'hub', scale2(lambda d, k, i: (d.rectangle([0, 0, 9999, 9999], fill='#2a2432'), bomb(d, C['hub'][2] / 2, C['hub'][3] / 2 + 3, C['hub'][2] * .32, k)), *C['hub'][2:]))
save(im, 'van')
