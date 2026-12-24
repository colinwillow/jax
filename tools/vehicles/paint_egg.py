# THE EGG FLYER's paint: python3 tools/vehicles/paint_egg.py -> textures/vehicles/herocar_egg.webp. Cells: HCA in src/12zzm_herocar.js + src/12zzr_hovercraft.js
SHEET = 'hover_and_egg.webp'; exec(open('tools/vehicles/paint_common.py', encoding='utf8').read()); basics(im)
paste(im, 'char', rusty(224, 160, '#6a4a6c', .8, 9))
LIME, BLK, OX, CRUST = '#c2d024', '#26232c', '#b04440', '#8a5a44'
def lime(w, h, seed, spots=(), amt=.55):   # lime, rust eating in from the edges in small flakes, black spots with a soft wobble, a dull light on each. spots: (x, y, rx, ry) in pixels
    a = blotch(rusty(w, h, LIME, amt), CRUST, .9, 22, seed); m = np.zeros((h, w), bool); Y, X = np.mgrid[0:h, 0:w]
    for i, (x, y, rx, ry) in enumerate(spots): t = np.arctan2((Y - y) / ry, (X - x) / rx); q = 1 + .1 * np.sin(t * 2 + i * 1.9) + .06 * np.sin(t * 3 + i); m |= np.hypot((X - x) / rx, (Y - y) / ry) < q
    k = noise(w, h, 7, seed + 9); a.paste(rusty(w, h, BLK, .5, 5), (0, 0), Image.fromarray((m & (k > .03)).astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(.7)) if 'ImageFilter' in globals() else Image.fromarray((m & (k > .03)).astype(np.uint8) * 255))
    return a
sz, sy = lambda z: (1.45 - z) / 2.9 * 448, lambda y: (1.35 - y) / 2.3 * 224
sp = lambda z, y, r: (sz(z), sy(y), r * 154, r * 97)
D = lime(448, 224, 711, [sp(.02, -.36, .25), sp(-.78, .82, .22), sp(-1.02, .08, .19), sp(.72, -.6, .19), sp(-.66, -.62, .2), sp(-.15, 1.02, .17)]); d = ImageDraw.Draw(D); rivets(d, [(x, sy(-.72)) for x in range(110, 330, 36)], 1, 2)
# rust runs down from the window + the wing's root
for z, y, n in ((.2, .1, 7), (-.42, .08, 8)):
    for i in range(n): x = sz(z) + rng.integers(-34, 34); y0 = sy(y) + rng.integers(-6, 4); d.line([(x, y0), (x + rng.integers(-2, 3), y0 + rng.integers(8, 30))], fill=(CRUST, '#6a3a30')[i % 2], width=int(rng.integers(2, 5)))
paste(im, 'doorL', D); paste(im, 'doorR', D.transpose(Image.FLIP_LEFT_RIGHT))
B = lime(288, 224, 722, [(144, 74, 38, 20), (58, 120, 32, 17), (232, 126, 34, 18), (146, 168, 36, 20), (40, 34, 24, 13), (250, 40, 24, 13)]); d = ImageDraw.Draw(B); seams(d, [[(144, 0), (144, 224)]], w=2); rivets(d, [(x, 8) for x in range(16, 288, 32)]); paste(im, 'bonnet', B)
F = lime(480, 160, 733, [(74, 104, 46, 40), (410, 112, 44, 40)], .7); d = ImageDraw.Draw(F); seams(d, [[(150, 0), (150, 160)], [(330, 0), (330, 160)]], w=2); rivets(d, [(x, 10) for x in range(18, 480, 40)]); paste(im, 'front', F)
paste(im, 'rear', lime(320, 96, 744, [(70, 34, 34, 15), (240, 30, 36, 16), (160, 68, 34, 13)], .9)); paste(im, 'plain', lime(256, 160, 755, [(60, 50, 26, 22), (176, 110, 30, 24), (220, 26, 18, 14)])); paste(im, 'arch', rusty(256, 160, LIME)); paste(im, 'lug', rusty(256, 160, '#4a4450'))
# the fans' housings: pink on top, lime under it, a torn edge between; the fins: lime with a spot, pink tips
def two(w, h, edge, seed, n=9): a = lime(w, h, seed); q = noise(w, h, n, seed + 3); Y, X = np.mgrid[0:h, 0:w]; m = edge(X / w, Y / h) + (q - .5) * .22 > 0; a.paste(blotch(rusty(w, h, PK, .6, 6), CRUST, .82, 9, seed + 5), (0, 0), Image.fromarray(m.astype(np.uint8) * 255)); return a
paste(im, 'fanr', two(128, 80, lambda x, y: .62 - y, 766)); f = two(224, 64, lambda x, y: x - .56, 777); d = ImageDraw.Draw(f); d.ellipse([34, 12, 84, 48], fill=BLK); d.ellipse([40, 16, 60, 24], fill='#3a3642'); paste(im, 'rudr', f)
def lea(w, h, n): a = rusty(w, h, OX, .35, 3); d = ImageDraw.Draw(a); [d.line([(0, int(h * i / n)), (w, int(h * i / n))], fill='#5a1e26', width=4) for i in range(1, n)]; [d.line([(0, int(h * i / n) + 4), (w, int(h * i / n) + 4)], fill='#b45a54', width=1) for i in range(1, n)]; d.rectangle([1, 1, w - 2, h - 2], outline='#5a1e26', width=3); return a
paste(im, 'belt', lea(128, 96, 3)); paste(im, 'seat', lea(128, 128, 6)); paste(im, 'rust', rusty(*C['rust'][2:], '#6e5450', 1.1, 6))
def gl(d, k, i): [d.line([(0, y * k), (112 * k, y * k)], fill=tuple(int(a + (b - a) * y / 112) for a, b in zip((120, 124, 146), (52, 50, 66))), width=k) for y in range(113)]; [d.polygon([((x) * k, 112 * k), ((x + w) * k, 112 * k), ((x + w + 40) * k, 0), ((x + 40) * k, 0)], fill=c) for x, w, c in ((14, 14, '#a9b2c6'), (36, 5, '#a9b2c6'))]
paste(im, 'glass', scale2(gl, 112, 112))
paste(im, 'xlamp', scale2(lambda d, k, i: (d.rectangle([0, 0, 999, 999], fill='#17111b'), [d.ellipse([(64 - r) * k, (64 - r) * k, (64 + r) * k, (64 + r) * k], fill=f) for r, f in ((62, INK), (58, '#c8761a'), (50, '#f4a42c'), (38, '#ffc84e'), (22, '#fff0b8'))], [d.line([(64 * k, 64 * k), ((64 + 58 * math.cos(a)) * k, (64 + 58 * math.sin(a)) * k)], fill='#c8761a', width=k) for a in (.3, 1.6, 2.7, 3.9, 5.2)]), 128, 128)); paste(im, 'numpl', text(112, 56, 'YOLK', '#5a2040', '#e2d6cc', 28)); save(im, 'egg')
