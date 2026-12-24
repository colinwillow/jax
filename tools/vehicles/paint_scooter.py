# PEACHES' SCOOTER, its paint: python3 -B tools/vehicles/paint_scooter.py -> textures/vehicles/herocar_scooter.webp, then tools/herocar_crate.py scooter, tools/paintshop/make.py car:scooter. Who uses which cell: src/12zzm_hs_scooter.js
SHEET = 'scooter.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im); C.update(fur=(800,704,224,224), turbo=(544,864,256,160), brass=(544,864,128,80), rope=(672,864,128,80))
PINK, HOT, WINE, BRASS, CRUST = '#d9628a', '#ec7fa2', '#5a2748', '#b9803a', '#8a4c2c'
def panel(w, h, base, seed, amt=1., flakes=.9): return blotch(rusty(w, h, base, amt), CRUST, flakes, 20, seed)
def side(flip): a = panel(448, 224, PINK, 911, .95, .9); d = ImageDraw.Draw(a); seams(d, [[(150, 0), (140, 224)]], w=2); rivets(d, [(160, y) for y in range(40, 220, 40)], 1, 2.4); return a
paste(im, 'doorL', side(False)); paste(im, 'doorR', side(True).transpose(Image.FLIP_LEFT_RIGHT)); paste(im, 'arch', panel(256, 160, PINK, 922, .95, .9)); paste(im, 'plain', panel(256, 160, PINK, 923))
B = panel(288, 224, PINK, 933, .95, .9); d = ImageDraw.Draw(B); seams(d, [[(144, 0), (144, 224)]], w=2); rivets(d, [(x, y) for x in (24, 264) for y in range(30, 210, 36)], 1, 2.4); paste(im, 'bonnet', B)
H = panel(224, 224, WINE, 944, 1., .9); k = 4; q = H.resize((896, 896)); d = ImageDraw.Draw(q)   # the heart's face: broken in two, cut with a knife
Z = [(112, 50), (124, 78), (104, 98), (126, 124), (107, 146), (117, 172)]; W_ = [3, 8, 8, 8, 6, 1]
def crack(o, f): d.polygon([((x - w - o) * k, y * k) for (x, y), w in zip(Z, W_)] + [((x + w + o) * k, y * k) for (x, y), w in list(zip(Z, W_))[::-1]], fill=f)
crack(3.5, INK); crack(0, '#f1dfcf'); [d.polygon([((x + W_[i]) * k, y * k), ((x + W_[i] - 4) * k, (y + 3) * k), ((Z[i + 1][0] + W_[i + 1] - 4) * k, Z[i + 1][1] * k), ((Z[i + 1][0] + W_[i + 1]) * k, Z[i + 1][1] * k)], fill='#e78aa6') for i, (x, y) in list(enumerate(Z))[:-1]]
paste(im, 'fur', q.resize((224, 224), Image.LANCZOS))
paste(im, 'tusk', panel(128, 96, HOT, 955, 1., .9)); paste(im, 'cover', panel(128, 128, PINK, 966)); paste(im, 'tube', rusty(128, 96, '#6a5a66', .95, 5)); paste(im, 'rust', rusty(128, 96, '#6c4a40', 1.05, 6)); paste(im, 'char', rusty(224, 160, '#43303f', .8, 9)); paste(im, 'belt', rusty(128, 96, '#5a3040', .4, 4))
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
save(im, 'scooter')
