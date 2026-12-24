# THE BATTERING GUN, its paint: python3 -B tools/vehicles/paint_battergun.py -> textures/vehicles/herocar_battergun.webp, then tools/herocar_crate.py battergun, tools/vehicles/ink.py battergun. Who uses which cell: src/12zzr_battergun.js
SHEET = 'bikes.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im); C.update(fur=(800,704,224,224), turbo=(544,864,256,160), xbrass=(544,864,128,80), xrope=(672,864,128,80))
PINK, HOT, WINE, BRASS, CRUST, BONE, SLATE, TEAL = '#e0407f', '#7a3a6c', '#5a2748', '#80603e', '#8a4c2c', '#e6d6bc', '#463a58', '#5f9a96'; FIRE = '#e8792c'
def panel(w, h, base, seed, amt=1., flakes=.9): return blotch(rusty(w, h, base, amt), CRUST, flakes, 20, seed)
def plate(w, h, base, seed, amt=1., flakes=.9, inset=5, r=3.2, more=None):   # one armour plate: an ink edge, a light bevel on two sides, rivets in the corners, a few deep scratches
    k = 4; a = panel(w, h, base, seed, amt, flakes).resize((w * k, h * k)); d = ImageDraw.Draw(a); q = np.random.default_rng(seed); b = tuple(int(min(255, int(base[i:i + 2], 16) * 1.12 + 26)) for i in (1, 3, 5)); dk = tuple(int(int(base[i:i + 2], 16) * .5) for i in (1, 3, 5))
    d.line([(4 * k, (h - 5) * k), (4 * k, 4 * k), ((w - 4) * k, 4 * k)], fill=b, width=int(2.6 * k)); d.line([(5 * k, (h - 4) * k), ((w - 4) * k, (h - 4) * k), ((w - 4) * k, 5 * k)], fill=dk, width=int(3 * k)); d.rectangle([0, 0, w * k - 1, h * k - 1], outline=INK, width=int(2.4 * k))
    for _ in range(4):
        x, y, l, t = q.random() * w, q.random() * h, q.uniform(.1, .3) * w, q.uniform(-.5, .5); d.line([(x * k, y * k), ((x + l) * k, (y + l * t) * k)], fill=dk, width=int(1.3 * k)); d.line([(x * k, (y + 1.4) * k), ((x + l) * k, (y + l * t + 1.4) * k)], fill=b, width=int(.8 * k))
    if more: more(d, k)
    rivets(d, [(x, y) for x in (4 + inset + r, w - 4 - inset - r) for y in (4 + inset + r, h - 4 - inset - r)], k, r); return a.resize((w, h), Image.LANCZOS)
paste(im, 'tusk', plate(128, 96, BONE, 1311, 1.05, .94)); paste(im, 'cover', plate(128, 128, FIRE, 1320, 1.0, .93, 6, 4)); paste(im, 'belt', rusty(128, 96, '#3c3440', .7, 6))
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
# the shields: bone above, one slash of orange, dark at the foot (the picture's left = her left shield's front)
def riv(a, P, r=4): k = 4; q = a.resize((a.width * k, a.height * k)); rivets(ImageDraw.Draw(q), P, k, r); return q.resize(a.size, Image.LANCZOS)
paste(im, 'plain', dazzle(256, 160, 2417, [(1, [(-.1, .62), (.5, .34), (1.1, .5), (1.1, .8), (.5, .62), (-.1, .95)]), (2, [(-.1, .95), (.5, .62), (1.1, .8), (1.1, 1.1), (-.1, 1.1)])]))
# the bonnet's sides: bone to the front, an orange field, dark by her knees; the sulking block, who does not move for anybody
def side(): return dazzle(448, 224, 2501, [(1, [(.5, -.1), (.72, -.1), (.8, .56), (.6, .56)]), (2, [(.72, -.1), (1.1, -.1), (1.1, 1.1), (.72, 1.1), (.8, .5)]), (2, [(-.1, .7), (.14, .6), (.2, 1.1), (-.1, 1.1)])])
L_ = side(); R_ = L_.transpose(Image.FLIP_LEFT_RIGHT)
L_ = put(L_, carved('icons', 2, 2, 132, 142), 96, 44, .5); R_ = put(R_, carved('icons', 2, 2, 132, 142), 448 - 96 - 132, 44, .5)
B_ = [(16, 18), (16, 100), (96, 206), (210, 206), (224, 18), (300, 206), (432, 18), (432, 206)]; paste(im, 'doorL', riv(L_, B_)); paste(im, 'doorR', riv(R_, [(448 - x, y) for x, y in B_]))
paste(im, 'bonnet', riv(dazzle(288, 224, 2533, [(2, [(-.1, -.1), (.3, -.1), (.42, .55), (.3, 1.1), (-.1, 1.1)]), (2, [(.78, -.1), (1.1, -.1), (1.1, 1.1), (.62, 1.1), (.7, .5)]), (1, [(.42, .62), (.66, .7), (.6, 1.1), (.34, 1.1)])]), [(12, 12), (276, 12), (12, 212), (276, 212), (144, 12)]))
# shells: yellow and black rings round each, a worn light down one side
def shells(d, k, i):
    d.rectangle([0, 0, 9999, 9999], fill='#e6a81e')
    for y in range(-6, 230, 37): d.rectangle([0, y * k, 9999, (y + 14) * k], fill='#1c1622'); d.line([(0, (y + 15) * k), (9999, (y + 15) * k)], fill='#ffd95e', width=3 * k); d.line([(0, (y + 34) * k), (9999, (y + 34) * k)], fill='#9a5e14', width=4 * k)
w_ = np.asarray(scale2(shells, 224, 224).transpose(Image.ROTATE_90)).astype(float); g = np.asarray(rusty(224, 224, '#8a7a88', .85, 8)).astype(float) / 130; paste(im, 'fur', Image.fromarray(np.clip(w_ * g, 0, 255).astype(np.uint8)))
# the radios: a dark box, a grid, two dials
def radio(d, k, i):
    d.rectangle([0, 0, 9999, 9999], fill='#4c4458'); d.rectangle([4 * k, 4 * k, 219 * k, 155 * k], outline='#776a82', width=3 * k); [d.rounded_rectangle([20 * k, (28 + j * 18) * k, 120 * k, (38 + j * 18) * k], 4 * k, fill='#17111d') for j in range(6)]
    for y in (48, 112): d.ellipse([146 * k, (y - 24) * k, 194 * k, (y + 24) * k], fill=INK); d.ellipse([152 * k, (y - 18) * k, 188 * k, (y + 18) * k], fill=FIRE if y < 60 else '#b8a890'); d.line([(170 * k, y * k), (180 * k, (y - 14) * k)], fill=INK, width=4 * k)
w_ = np.asarray(scale2(radio, 224, 160)).astype(float); g = np.asarray(rusty(224, 160, '#8a7a88', .85, 8)).astype(float) / 130; paste(im, 'tank', Image.fromarray(np.clip(w_ * g, 0, 255).astype(np.uint8)))
paste(im, 'char', rusty(224, 160, '#443754', .85, 9)); paste(im, 'tube', rusty(128, 96, '#4e4560', .8, 7)); paste(im, 'rust', rusty(128, 96, '#6a5046', 1.0, 6))
# brass sleeves, wrapped
def wrap(d, k, i):
    d.rectangle([0, 0, 999, 999], fill=BRASS)
    for x in range(-10, 140, 13): d.line([(x * k, 0), ((x + 7) * k, 80 * k)], fill='#432c1e', width=2 * k); d.line([((x + 3) * k, 0), ((x + 10) * k, 80 * k)], fill='#a98458', width=2 * k)
w_ = np.asarray(scale2(wrap, 128, 80)).astype(float); g = np.asarray(rusty(128, 80, '#8a7a88', .75, 8)).astype(float) / 130; paste(im, 'xbrass', Image.fromarray(np.clip(w_ * g, 0, 255).astype(np.uint8)))
def quilt(d, k, i):
    d.rectangle([0, 0, 999, 999], fill='#4a3d5e')
    for a in range(-128, 256, 32): [d.line([(a * k, 0), ((a + 128) * k, 128 * k)], fill=c, width=w * k) for c, w in (('#66567e', 9), ('#231a30', 4))]; d.line([((a + 128) * k, 0), (a * k, 128 * k)], fill='#231a30', width=4 * k)
    for y in range(0, 129, 16): [d.ellipse([(x - 3) * k, (y - 3) * k, (x + 3) * k, (y + 3) * k], fill='#c99a5a') for x in range((y // 16 % 2) * 16, 129, 32)]
paste(im, 'seat', scale2(quilt, 128, 128))
paste(im, 'xlamp', scale2(lambda d, k, i: (d.rectangle([0, 0, 999, 999], fill='#17111b'), [d.ellipse([(64 - r) * k, (64 - r) * k, (64 + r) * k, (64 + r) * k], fill=f) for r, f in ((63, INK), (59, '#d8a860'), (52, '#f2d49a'), (43, '#ffe9bc'), (28, '#fff6dc'))], [d.line([((64 + x) * k, 12 * k), ((64 + x) * k, 116 * k)], fill='#d9b478', width=2 * k) for x in (-34, -12, 12, 34)], d.arc([20 * k, 20 * k, 108 * k, 108 * k], 200, 255, fill='#ffffff', width=6 * k)), 128, 128))
paste(im, 'wheel', wheelart('#8a6a4c', '#4a3830', '#c89a6a', '#e8792c'))
# warm chrome
W_ = Image.new('RGB', (128, 96)); d = ImageDraw.Draw(W_)
for y in range(96): t = y / 95; c = (236, 226, 214) if t < .16 else (204, 190, 182) if t < .42 else (92, 74, 92) if t < .62 else (150, 134, 140) if t < .86 else (212, 170, 140); d.line([(0, y), (128, y)], fill=c)
paste(im, 'white', Image.blend(W_, rusty(128, 96, '#b8a8a4', .7, 12), .28))
save(im, 'battergun')
