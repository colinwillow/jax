# THE CHOPPER, its paint: python3 -B tools/vehicles/paint_chopper.py -> textures/vehicles/herocar_chopper.webp, then tools/herocar_crate.py chopper, tools/vehicles/ink.py. Who uses which cell: src/12zzr_chopper.js
SHEET = 'bikes.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im); C.update(fur=(800,704,224,224), turbo=(544,864,256,160), brass=(544,864,128,80), rope=(672,864,128,80))
PINK, HOT, WINE, BRASS, CRUST = '#9ad02a', '#7a3a6c', '#5a2748', '#b9803a', '#8a4c2c'
def panel(w, h, base, seed, amt=1., flakes=.9): return blotch(rusty(w, h, base, amt), CRUST, flakes, 20, seed)
def side(flip): a = panel(448, 224, PINK, 911, .95, .9); d = ImageDraw.Draw(a); seams(d, [[(150, 0), (140, 224)]], w=2); rivets(d, [(160, y) for y in range(40, 220, 40)], 1, 2.4); return a
paste(im, 'doorL', side(False)); paste(im, 'doorR', side(True).transpose(Image.FLIP_LEFT_RIGHT)); paste(im, 'arch', panel(256, 160, PINK, 922, .95, .9)); paste(im, 'plain', panel(256, 160, PINK, 923))
B = panel(288, 224, PINK, 933, .95, .9); d = ImageDraw.Draw(B); seams(d, [[(144, 0), (144, 224)]], w=2); rivets(d, [(x, y) for x in (24, 264) for y in range(30, 210, 36)], 1, 2.4); paste(im, 'bonnet', B)
H = panel(224, 224, WINE, 944, 1., .9); k = 4; q = H.resize((896, 896)); d = ImageDraw.Draw(q)   # the heart's face: broken in two, cut with a knife
Z = [(112, 50), (124, 78), (104, 98), (126, 124), (107, 146), (117, 172)]; W_ = [3, 8, 8, 8, 6, 1]
def crack(o, f): d.polygon([((x - w - o) * k, y * k) for (x, y), w in zip(Z, W_)] + [((x + w + o) * k, y * k) for (x, y), w in list(zip(Z, W_))[::-1]], fill=f)
crack(3.5, INK); crack(0, '#f1dfcf'); [d.polygon([((x + W_[i]) * k, y * k), ((x + W_[i] - 4) * k, (y + 3) * k), ((Z[i + 1][0] + W_[i + 1] - 4) * k, Z[i + 1][1] * k), ((Z[i + 1][0] + W_[i + 1]) * k, Z[i + 1][1] * k)], fill='#e78aa6') for i, (x, y) in list(enumerate(Z))[:-1]]
paste(im, 'fur', q.resize((224, 224), Image.LANCZOS))
paste(im, 'tusk', panel(128, 96, HOT, 955, 1., .9)); paste(im, 'cover', panel(128, 128, PINK, 966)); paste(im, 'tube', rusty(128, 96, '#7c3f63', .95, 5)); paste(im, 'rust', rusty(128, 96, '#6c4a40', 1.05, 6)); paste(im, 'char', rusty(224, 160, '#43303f', .8, 9)); paste(im, 'belt', rusty(128, 96, '#5a3040', .4, 4))
paste(im, 'brass', rusty(128, 80, BRASS, .8, 8))
R_ = Image.new('RGB', (128, 80), '#c8a36a'); d = ImageDraw.Draw(R_); [d.line([(x, 80), (x + 34, 0)], fill=c, width=w) for x in range(-40, 130, 16) for c, w in (('#6a4a30', 6), ('#e6cc94', 2))]; paste(im, 'rope', R_)
def quilt(d, k, i):
    d.rectangle([0, 0, 999, 999], fill='#6b2f55')
    for a in range(-128, 256, 32): [d.line([(a * k, 0), ((a + 128) * k, 128 * k)], fill=c, width=w * k) for c, w in (('#8c4871', 9), ('#35162c', 4))]; [d.line([((a + 128) * k, 0), (a * k, 128 * k)], fill=c, width=w * k) for c, w in (('#35162c', 4),)]
    for y in range(0, 129, 16): [d.ellipse([(x - 3) * k, (y - 3) * k, (x + 3) * k, (y + 3) * k], fill='#c99a5a') for x in range((y // 16 % 2) * 16, 129, 32)]
paste(im, 'seat', scale2(quilt, 128, 128))
paste(im, 'tank', scale2(lambda d, k, i: ([d.line([(0, y * k), (224 * k, y * k)], fill=tuple(int(a + (b - a) * y / 160) for a, b in zip((186, 170, 190), (70, 58, 82))), width=k) for y in range(161)], d.polygon([(60 * k, 160 * k), (100 * k, 160 * k), (170 * k, 0), (130 * k, 0)], fill='#e6dce4')), 224, 160))
paste(im, 'xlamp', scale2(lambda d, k, i: (d.rectangle([0, 0, 999, 999], fill='#17111b'), [d.ellipse([(64 - r) * k, (64 - r) * k, (64 + r) * k, (64 + r) * k], fill=f) for r, f in ((63, INK), (59, '#c26a1a'), (53, '#f0941e'), (43, '#ffb43a'), (30, '#ffd270'), (16, '#fff0c0'))], [d.line([((64 + x) * k, 12 * k), ((64 + x) * k, 116 * k)], fill='#d9831e', width=2 * k) for x in (-36, -18, 18, 36)], d.arc([20 * k, 20 * k, 108 * k, 108 * k], 200, 255, fill='#fff6dc', width=6 * k)), 128, 128))
paste(im, 'wheel', wheelart('#b9803a', '#7d5228', '#e0b068', '#d9628a')); paste(im, 'numpl', scale2(lambda d, k, i: (d.rectangle([0, 0, 9999, 9999], fill='#e2d6cc'), d.rectangle([2 * k, 2 * k, 109 * k, 53 * k], outline=INK, width=3 * k), d.polygon([(56 * k, 46 * k), (36 * k, 22 * k), (44 * k, 10 * k), (56 * k, 18 * k), (68 * k, 10 * k), (76 * k, 22 * k)], fill='#8e2450')), 112, 56))
# the back of her backrest (its height runs along the picture)
k = 4; B_ = panel(320, 96, HOT, 941, .7, .7).resize((320 * k, 96 * k)); d = ImageDraw.Draw(B_); bolt = [(300, 40), (176, 62), (190, 40), (34, 60), (150, 26), (138, 48)]; q = [(x * k, y * k) for x, y in bolt]; d.line(q + q[:2], fill=INK, width=15 * k, joint='curve'); d.polygon(q, fill='#a6ea2c'); d.line(q[:3], fill='#e6ffb0', width=2 * k); d.rectangle((3 * k, 3 * k, 317 * k, 93 * k), outline=INK, width=3 * k); paste(im, 'rear', B_.resize((320, 96), Image.LANCZOS))
paste(im, 'tusk', panel(128, 96, '#d9ccc0', 955, 1., .8))   # bone covers
# warm chrome: a bright band, a dark one, browned towards one end
W_ = Image.new('RGB', (128, 96)); d = ImageDraw.Draw(W_)
for y in range(96):
    t = y / 95; c = (236, 226, 214) if t < .16 else (204, 190, 182) if t < .42 else (92, 74, 92) if t < .62 else (150, 134, 140) if t < .86 else (212, 170, 140); d.line([(0, y), (128, y)], fill=c)
W2 = rusty(128, 96, '#b8a8a4', .7, 12); paste(im, 'white', Image.blend(W_, W2, .28))
# the tank: every one of its facets carries one lick of pink, so together they are a ring of flames from the nose back
T_ = panel(288, 224, PINK, 933, .8, .7); k = 4; q = T_.resize((288 * k, 224 * k)); P2 = panel(288, 224, '#e0468c', 977, .8, .7).resize((288 * k, 224 * k)); m = Image.new('L', q.size); d = ImageDraw.Draw(m); d.polygon([(0, 0), (70 * k, 0), (96 * k, 60 * k), (176 * k, 112 * k), (96 * k, 164 * k), (70 * k, 224 * k), (0, 224 * k)], fill=255)
e = m.filter(ImageFilter.MaxFilter(25)); q.paste(Image.new('RGB', q.size, INK), (0, 0), e); q.paste(P2, (0, 0), m); paste(im, 'bonnet', q.resize((288, 224), Image.LANCZOS))
save(im, 'chopper')
