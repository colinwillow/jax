# THE RING, its paint: python3 -B tools/vehicles/paint_ring.py -> textures/vehicles/herocar_ring.webp, then tools/herocar_crate.py ring, tools/vehicles/ink.py ring. Who uses which cell: src/12zzr_ring.js
SHEET = 'bikes.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im); C.update(fur=(800,704,224,224), turbo=(544,864,256,160), xbrass=(544,864,128,80), xrope=(672,864,128,80))
PINK, HOT, WINE, BRASS, CRUST, BONE, SLATE, TEAL = '#e0407f', '#7a3a6c', '#5a2748', '#a8743a', '#8a4c2c', '#e6d6bc', '#3a3044', '#5f9a96'
def panel(w, h, base, seed, amt=1., flakes=.9): return blotch(rusty(w, h, base, amt), CRUST, flakes, 20, seed)
def plate(w, h, base, seed, amt=1., flakes=.9, inset=5, r=3.2, more=None):   # one armour plate: an ink edge, a light bevel on two sides, rivets in the corners, a few deep scratches
    k = 4; a = panel(w, h, base, seed, amt, flakes).resize((w * k, h * k)); d = ImageDraw.Draw(a); q = np.random.default_rng(seed); b = tuple(int(min(255, int(base[i:i + 2], 16) * 1.12 + 26)) for i in (1, 3, 5)); dk = tuple(int(int(base[i:i + 2], 16) * .5) for i in (1, 3, 5))
    d.line([(4 * k, (h - 5) * k), (4 * k, 4 * k), ((w - 4) * k, 4 * k)], fill=b, width=int(2.6 * k)); d.line([(5 * k, (h - 4) * k), ((w - 4) * k, (h - 4) * k), ((w - 4) * k, 5 * k)], fill=dk, width=int(3 * k)); d.rectangle([0, 0, w * k - 1, h * k - 1], outline=INK, width=int(2.4 * k))
    for _ in range(4):
        x, y, l, t = q.random() * w, q.random() * h, q.uniform(.1, .3) * w, q.uniform(-.5, .5); d.line([(x * k, y * k), ((x + l) * k, (y + l * t) * k)], fill=dk, width=int(1.3 * k)); d.line([(x * k, (y + 1.4) * k), ((x + l) * k, (y + l * t + 1.4) * k)], fill=b, width=int(.8 * k))
    if more: more(d, k)
    rivets(d, [(x, y) for x in (4 + inset + r, w - 4 - inset - r) for y in (4 + inset + r, h - 4 - inset - r)], k, r); return a.resize((w, h), Image.LANCZOS)
paste(im, 'tusk', plate(128, 96, BONE, 1311, 1.05, .955)); paste(im, 'cover', plate(128, 128, PINK, 1320, 1.0, .93, 6, 4)); paste(im, 'belt', rusty(128, 96, '#3c3440', .7, 6))
# the vents: a dark frame, five slots
def vent(d, k, i):
    d.rectangle([0, 0, 9999, 9999], fill='#2a2430'); d.rectangle([3 * k, 3 * k, 188 * k, 156 * k], outline='#5c4f62', width=3 * k); d.rectangle([0, 0, 192 * k - 1, 160 * k - 1], outline=INK, width=3 * k)
    for j in range(5): y = 24 + j * 24; d.rounded_rectangle([26 * k, y * k, 166 * k, (y + 15) * k], 5 * k, fill='#0d0a12'); d.line([(30 * k, (y + 16) * k), (164 * k, (y + 16) * k)], fill='#75657a', width=2 * k); d.line([(30 * k, (y - 1) * k), (164 * k, (y - 1) * k)], fill='#443a4a', width=2 * k)
    rivets(d, [(x, y) for x in (13, 179) for y in (13, 147)], k, 4)
v = scale2(vent, 192, 160); w_ = np.asarray(v).astype(float); g = np.asarray(rusty(192, 160, '#8a7a88', .9, 8).convert('L')).astype(float); paste(im, 'rad', Image.fromarray(np.clip(w_ * (g / np.median(g))[..., None], 0, 255).astype(np.uint8)))
# big fields of three colours with thick ink between them
def dazzle(w, h, seed, cuts, cols=(BONE, PINK, SLATE), ink=17):
    k = 4; fs = [panel(w, h, c, seed + n, 1.05, .9).resize((w * k, h * k)) for n, c in enumerate(cols)]; out = fs[0].copy()
    for n, poly in cuts:
        m = Image.new('L', out.size); q = [(x * w * k, y * h * k) for x, y in poly]; ImageDraw.Draw(m).polygon(q, fill=255); out.paste(Image.new('RGB', out.size, INK), (0, 0), m.filter(ImageFilter.MaxFilter(ink))); out.paste(fs[n], (0, 0), m)
    return out.resize((w, h), Image.LANCZOS)
# the armour plates of two colours (12zzr_ring takes halves of this one, shifted)
paste(im, 'plain', dazzle(256, 160, 1417, [(1, [(-.1, .45), (.2, .45), (.2, .72), (.42, .72), (.42, 1.1), (-.1, 1.1)]), (1, [(.55, -.1), (.8, -.1), (.8, .3), (1.1, .3), (1.1, .62), (.62, .62), (.62, .3), (.55, .3)]), (2, [(.84, .74), (1.1, .74), (1.1, 1.1), (.76, 1.1)])]))
# the yoke's big plates: bone, a pink slash, a dark nose, one odd eye
def side(): 
    a = dazzle(448, 224, 1501, [(1, [(.02, -.1), (.26, -.1), (.1, 1.1), (-.1, 1.1), (-.1, .3)]), (2, [(.8, -.1), (1.1, -.1), (1.1, 1.1), (.68, 1.1)]), (1, [(.74, -.1), (.8, -.1), (.68, 1.1), (.62, 1.1)])]); return a
L_ = side(); R_ = L_.transpose(Image.FLIP_LEFT_RIGHT);
def eye(a, x, y, flip):   # the dizzy skull, looking ahead on both sides
    return put(a, carved('icons', 3, 2, 122, 140, flip=flip), x, y, .5)
L_ = eye(L_, 172, 42, True); R_ = eye(R_, 448 - 172 - 122, 42, False)
for a in (L_, R_): d = ImageDraw.Draw(a); rivets(d, [(150, y) for y in (24, 200)] + [(320, y) for y in (24, 200)], 1, 3)
paste(im, 'doorL', L_); paste(im, 'doorR', R_)
paste(im, 'bonnet', dazzle(288, 224, 1533, [(1, [(-.1, .1), (.22, .1), (.4, 1.1), (-.1, 1.1)]), (1, [(.66, -.1), (.86, -.1), (.98, .4), (.78, .4)]), (2, [(.86, .55), (1.1, .4), (1.1, 1.1), (.8, 1.1)])], (BONE, TEAL, SLATE)))
paste(im, 'char', rusty(224, 160, '#3d3140', .8, 9)); paste(im, 'tube', rusty(128, 96, '#5b4a68', .9, 6)); paste(im, 'rust', rusty(128, 96, '#7a5138', 1.0, 6))
# brass sleeves, wrapped
def wrap(d, k, i):
    d.rectangle([0, 0, 999, 999], fill=BRASS)
    for x in range(-10, 140, 13): d.line([(x * k, 0), ((x + 7) * k, 80 * k)], fill='#5e3a20', width=2 * k); d.line([((x + 3) * k, 0), ((x + 10) * k, 80 * k)], fill='#cf9a58', width=2 * k)
w_ = np.asarray(scale2(wrap, 128, 80)).astype(float); g = np.asarray(rusty(128, 80, '#8a7a88', .75, 8)).astype(float) / 130; paste(im, 'xbrass', Image.fromarray(np.clip(w_ * g, 0, 255).astype(np.uint8)))
def quilt(d, k, i):
    d.rectangle([0, 0, 999, 999], fill='#6b2f55')
    for a in range(-128, 256, 32): [d.line([(a * k, 0), ((a + 128) * k, 128 * k)], fill=c, width=w * k) for c, w in (('#8c4871', 9), ('#35162c', 4))]; d.line([((a + 128) * k, 0), (a * k, 128 * k)], fill='#35162c', width=4 * k)
    for y in range(0, 129, 16): [d.ellipse([(x - 3) * k, (y - 3) * k, (x + 3) * k, (y + 3) * k], fill='#c99a5a') for x in range((y // 16 % 2) * 16, 129, 32)]
paste(im, 'seat', scale2(quilt, 128, 128))
paste(im, 'xlamp', scale2(lambda d, k, i: (d.rectangle([0, 0, 999, 999], fill='#17111b'), [d.ellipse([(64 - r) * k, (64 - r) * k, (64 + r) * k, (64 + r) * k], fill=f) for r, f in ((63, INK), (59, '#d8a860'), (52, '#f2d49a'), (43, '#ffe9bc'), (28, '#fff6dc'))], [d.line([((64 + x) * k, 12 * k), ((64 + x) * k, 116 * k)], fill='#d9b478', width=2 * k) for x in (-34, -12, 12, 34)], d.arc([20 * k, 20 * k, 108 * k, 108 * k], 200, 255, fill='#ffffff', width=6 * k)), 128, 128))
paste(im, 'wheel', wheelart('#b9803a', '#7d5228', '#e0b068', '#d9628a'))
# warm chrome
W_ = Image.new('RGB', (128, 96)); d = ImageDraw.Draw(W_)
for y in range(96): t = y / 95; c = (236, 226, 214) if t < .16 else (204, 190, 182) if t < .42 else (92, 74, 92) if t < .62 else (150, 134, 140) if t < .86 else (212, 170, 140); d.line([(0, y), (128, y)], fill=c)
paste(im, 'white', Image.blend(W_, rusty(128, 96, '#b8a8a4', .7, 12), .28))
save(im, 'ring')
