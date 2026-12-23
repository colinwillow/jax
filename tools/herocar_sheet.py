# HERO CARS, the paint of KURO + CYAN: cut out of Colin's own turnaround sheets (images/reference/vehicles/hero_cars/), squared up, and finished with drawn pieces (wheels, lamps, plates, fenders, metal).
# python3 tools/herocar_sheet.py kuro|cyan -> textures/vehicles/herocar_<name>.webp. The metal cells come from the plain atlas (tools/herocar_atlas.py). Cells: HCA in src/12zzm_herocar.js.
import sys, math, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
R = 'images/reference/vehicles/hero_cars/'; OUT = 'textures/vehicles/herocar_%s.webp'
C = dict(doorL=(0,0,448,224), doorR=(448,0,448,224), seat=(896,0,128,128), tread=(896,128,128,96), bonnet=(0,224,288,224), front=(288,224,480,160), cover=(768,224,128,128), xlamp=(896,224,128,128), charm=(768,352,64,80), hub=(832,352,80,80), numpl=(912,352,112,56),
  wheel=(0,448,256,256), plain=(256,448,256,160), arch=(512,448,256,160), lug=(768,448,256,160), tube=(384,608,128,96), fin=(768,608,128,96), belt=(896,608,128,96), rad=(0,704,192,160), dash=(384,704,192,128), char=(576,704,224,160), cloth=(800,704,224,224), rear=(0,864,320,96), tank=(320,864,224,160), can=(544,864,256,160))
rng = np.random.default_rng(28)
def persp(src, q, w, h, k=2):   # the four corners q (tl, tr, br, bl) of the sheet -> a w x h picture
    W, H = w * k, h * k; d = [(0, 0), (W, 0), (W, H), (0, H)]; A = []; B = []
    for (x, y), (u, v) in zip(d, q): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    return src.transform((W, H), Image.PERSPECTIVE, np.linalg.solve(np.array(A, float), np.array(B, float)), Image.BICUBIC).filter(ImageFilter.UnsharpMask(2, 130, 3)).resize((w, h), Image.LANCZOS)
def rect(src, x0, y0, x1, y1, w, h): return persp(src, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], w, h)
def gain(im, k, a=0): return Image.fromarray(np.clip(np.asarray(im.convert('RGB')).astype(float) * k + a, 0, 255).astype(np.uint8))
def worn(w, h, base, rust, n=60, edge=True, scr=None, k=3):   # a flat painted plate: chips along its edges, a few scratches; hard shapes only
    im = Image.new('RGB', (w * k, h * k), base); d = ImageDraw.Draw(im); W, H = w * k, h * k
    def blob(x, y, r, c):
        m = int(rng.integers(5, 9)); d.polygon([(x + math.cos(i / m * 6.28) * r * rng.uniform(.4, 1.3), y + math.sin(i / m * 6.28) * r * rng.uniform(.4, 1.3)) for i in range(m)], fill=c)
    for _ in range(n):
        if edge: s = rng.integers(4); t = rng.random(); x, y = [(t * W, rng.random() ** 2 * H * .09), (t * W, H - rng.random() ** 2 * H * .12), (rng.random() ** 2 * W * .05, t * H), (W - rng.random() ** 2 * W * .05, t * H)][s]
        else: x, y = rng.random() * W, rng.random() * H
        r = rng.uniform(2, 9) * k / 2; c = rust[int(rng.integers(len(rust)))]; blob(x, y, r * 1.35, rust[0]); blob(x, y, r, c)
    for _ in range(n // 5): x, y, l, a = rng.random() * W, rng.random() * H, rng.uniform(10, 60) * k, rng.uniform(-.5, .5); d.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], fill=scr or rust[-1], width=k // 2 + 1)
    return im.resize((w, h), Image.LANCZOS)
def paste(im, cell, a, p=2):
    x, y, w, h = C[cell]; a = a.convert('RGB'); im.paste(a.resize((w, h), Image.LANCZOS), (x, y)); im.paste(a.resize((w - 2 * p, h - 2 * p), Image.LANCZOS), (x + p, y + p))
def wheel(rim, lip, lip2, spoke, spoke2, tyre='#2a2633', tyre2='#454052', nsp=6, ri=.70, holes=False, k=4):   # exactly from the side; ri = where the rim starts (hcWheelGeo's own number)
    N = 256 * k; im = Image.new('RGB', (N, N), tyre); d = ImageDraw.Draw(im); c = N / 2; R0 = c * .98
    def ring(r, f): d.ellipse([c - r * R0, c - r * R0, c + r * R0, c + r * R0], fill=f)
    ring(1, tyre)
    for i in range(24): a = i / 24 * 6.283; d.line([(c + math.cos(a) * R0 * .99, c + math.sin(a) * R0 * .99), (c + math.cos(a + .06) * R0 * .9, c + math.sin(a + .06) * R0 * .9)], fill='#0f0d15', width=5 * k)
    ring(.88, tyre2); ring(.865, tyre); ring(ri + .03, '#0b0910'); ring(ri, lip)
    for a0, a1, f in ((200, 300, lip2), (20, 70, lip2), (300, 318, '#ffffff'), (100, 150, rim)): d.pieslice([c - ri * R0, c - ri * R0, c + ri * R0, c + ri * R0], a0, a1, fill=f)
    ring(ri * .84, '#0b0910'); ring(ri * .81, rim)
    for i in range(nsp):
        a = i / nsp * 6.283 + .3; w = 6.283 / nsp
        if holes: x, y, r = c + math.cos(a) * R0 * ri * .56, c + math.sin(a) * R0 * ri * .56, R0 * ri * .13; d.ellipse([x - r, y - r, x + r, y + r], fill='#0b0910')
        else: d.polygon([(c + math.cos(a + e * w) * R0 * ri * r, c + math.sin(a + e * w) * R0 * ri * r) for e, r in ((-.3, .76), (-.12, .79), (.12, .79), (.3, .76), (.18, .36), (-.18, .36))], fill='#0b0910'); d.polygon([(c + math.cos(a + e * w) * R0 * ri * r, c + math.sin(a + e * w) * R0 * ri * r) for e, r in ((-.24, .74), (-.02, .76), (.0, .4), (-.13, .4))], fill=spoke2)
    ring(ri * .33, '#0b0910'); ring(ri * .3, spoke); ring(ri * .13, lip); ring(ri * .08, '#0b0910')
    for i in range(5): a = i / 5 * 6.283; x, y, r = c + math.cos(a) * R0 * ri * .215, c + math.sin(a) * R0 * ri * .215, R0 * ri * .035; d.ellipse([x - r, y - r, x + r, y + r], fill='#d8cfd8')
    return im.resize((256, 256), Image.LANCZOS)
def treadst(k=3):   # a road tyre: smooth black with arrow grooves
    im = Image.new('RGB', (128 * k, 96 * k), '#383344'); d = ImageDraw.Draw(im)
    for j in range(-1, 5):
        y = j * 24 * k
        for s in (-1, 1): d.line([(64 * k + s * 6 * k, y + 20 * k), (64 * k + s * 34 * k, y + 4 * k), (64 * k + s * 62 * k, y + 8 * k)], fill='#0d0b12', width=4 * k); d.line([(64 * k + s * 8 * k, y + 23 * k), (64 * k + s * 36 * k, y + 8 * k)], fill='#4a4458', width=k)
    d.line([(64 * k, 0), (64 * k, 96 * k)], fill='#0d0b12', width=3 * k); return im.resize((128, 96), Image.LANCZOS)
def text(w, h, s, fg, bg, size, sk=.2, k=4):
    f = next(p for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(p)); im = Image.new('RGB', (w * k, h * k), bg); d = ImageDraw.Draw(im); F = ImageFont.truetype(f, size * k); d.text((w * k / 2, h * k / 2), s, font=F, fill=fg, anchor='mm')
    return im.transform(im.size, Image.AFFINE, (1, sk, -sk * h * k / 2, 0, 1, 0), Image.BICUBIC, fillcolor=bg).resize((w, h), Image.LANCZOS)
def blossom(d, x, y, r, c='#ff3aa0', c2='#ffc2de'):
    for i in range(5):
        a = i / 5 * 6.283 + x; px, py = x + math.cos(a) * r * .55, y + math.sin(a) * r * .55; d.ellipse([px - r * .47, py - r * .47, px + r * .47, py + r * .47], fill='#17141c')
    for i in range(5):
        a = i / 5 * 6.283 + x; px, py = x + math.cos(a) * r * .55, y + math.sin(a) * r * .55; d.ellipse([px - r * .4, py - r * .4, px + r * .4, py + r * .4], fill=c)
    d.ellipse([x - r * .2, y - r * .2, x + r * .2, y + r * .2], fill=c2)
def kuro(im):
    S = Image.open(R + 'kuro_sheet_02.webp').convert('RGB'); BK, RU = '#443e50', ['#17141c', '#6b4330', '#9a6238', '#6a6078']; P, W8 = '#ff3aa0', '#dcd0d8'
    for c, k in (('rust', 1.25), ('tube', 1.15), ('eng', 1.35), ('check', 1.0), ('white', .66)):   # the metal, out of its green into his plum grey
        x, y, w, h = {'rust': (256,608,128,96), 'tube': (384,608,128,96), 'eng': (192,704,192,160), 'check': (640,608,128,96), 'white': (512,608,128,96)}[c]; a = np.asarray(im.crop((x, y, x + w, y + h))).astype(float); l = a.mean(-1, keepdims=True); warm = np.clip((a[..., :1] - a[..., 2:]) / 60, 0, 1)
        im.paste(Image.fromarray(np.clip((l * np.array([1.06, .95, 1.12]) * (1 - warm) + a * np.array([1.08, .92, .95]) * warm) * k + 6, 0, 255).astype(np.uint8)), (x, y))
    # the door: the hero view's own, squared up; the other side is its mirror with the 28 + the sign turned back
    D = gain(persp(S, [(828, 232), (1126, 249), (1104, 414), (838, 446)], 448, 224), 1.0, 5); N28 = D.crop((226, 42, 374, 170)).resize((188, 166), Image.LANCZOS); D.paste(N28, (214, 30)); d = ImageDraw.Draw(D)
    for x, y, q in ((196, 190, 24), (420, 40, 22), (432, 184, 26), (212, 26, 17), (24, 196, 24), (404, 208, 14), (60, 206, 14)): blossom(d, x, y, q)
    paste(im, 'doorL', D); M = D.transpose(Image.FLIP_LEFT_RIGHT)
    for x0, y0, x1, y1 in KEEP: M.paste(D.crop((x0, y0, x1, y1)), (448 - x1, y0))
    paste(im, 'doorR', M)
    B = worn(288, 224, BK, RU, 46); E = gain(persp(S, [(1299, 320), (1519, 291), (1513, 367), (1303, 382)], 288, 118), .8, 3); B.paste(E, (0, 74)); d = ImageDraw.Draw(B)
    B.paste(rect(S, 100, 800, 134, 838, 44, 46), (226, 14)); d.polygon([(8, 8), (62, 4), (40, 22), (10, 30)], fill=P); d.polygon([(120, 200), (178, 196), (168, 208), (130, 212)], fill=W8); paste(im, 'bonnet', B)
    F = worn(480, 160, BK, RU, 40); G = gain(rect(S, 212, 288, 424, 318, 236, 84), 1.2, 4); F.paste(G, (122, 40)); H = gain(persp(S, [(446, 275), (548, 267), (546, 345), (447, 344)], 112, 104), .95, 4); F.paste(H, (364, 30)); F.paste(H.transpose(Image.FLIP_LEFT_RIGHT), (4, 30)); d = ImageDraw.Draw(F)
    for x in (0, 1): d.rectangle([444 if x else 8, 138, 472 if x else 36, 152], fill='#ff9a2c', outline='#0b0910', width=3)
    d.rectangle([120, 136, 190, 146], fill=P); d.rectangle([300, 136, 330, 146], fill=P); paste(im, 'front', F)
    K = worn(320, 96, BK, RU, 34); L = gain(rect(S, 349, 660, 387, 686, 84, 58), 1.2, 6); K.paste(L, (12, 18)); K.paste(L.transpose(Image.FLIP_LEFT_RIGHT), (224, 18)); d = ImageDraw.Draw(K)
    for i in range(6): d.line([(112, 24 + i * 9), (208, 24 + i * 9)], fill='#0b0910', width=4)
    paste(im, 'rear', K)
    paste(im, 'seat', gain(persp(S, [(1418, 0), (1514, 2), (1508, 168), (1338, 168)], 128, 128), 1.2, 4)); paste(im, 'tread', treadst())
    paste(im, 'wheel', wheel('#a83472', '#c9b2c0', '#ff4aa6', '#3a3340', '#8a3a68')); paste(im, 'cover', gain(rect(S, 398, 625, 471, 698, 128, 128), 1.25, 6)); paste(im, 'xlamp', gain(persp(S, [(1376, 191), (1431, 188), (1433, 253), (1380, 256)], 128, 128), .72, 0))
    paste(im, 'charm', gain(rect(S, 1366, 484, 1414, 544, 64, 80), 1.15, 6)); paste(im, 'hub', gain(rect(S, 608, 884, 666, 938, 80, 80), 1.25, 6)); T = text(112, 56, 'KURO', '#17141c', W8, 30); ImageDraw.Draw(T).rectangle([1, 1, 110, 54], outline='#8a5a38', width=2); paste(im, 'numpl', T)
    A = worn(256, 160, BK, RU, 40); A.paste(gain(persp(S, [(1084, 246), (1164, 250), (1140, 346), (1080, 352)], 118, 124), 1.15, 4).crop((0, 0, 118, 66)), (128, 14)); A.paste(gain(rect(S, 1124, 246, 1154, 284, 36, 46), 1.15, 4), (30, 18)); d = ImageDraw.Draw(A); d.polygon([(0, 128), (70, 110), (122, 116), (60, 134), (0, 146)], fill=P); d.polygon([(10, 152), (90, 128), (112, 130), (40, 158)], fill=W8)
    for x, y, q in ((96, 40, 20), (28, 92, 15), (112, 84, 13), (238, 24, 15)): blossom(d, x, y, q)
    paste(im, 'plain', A)
    # the flared arch: worn black, its lip rusted, bolts, torn paper
    A = worn(256, 160, '#4b4457', ['#1d1924', '#8a5434', '#b8743e', '#766a86'], 90); d = ImageDraw.Draw(A)
    for x in range(12, 256, 33): d.ellipse([x, 12, x + 9, 21], fill='#0b0910'); d.ellipse([x + 2, 13, x + 7, 18], fill='#8c7f94')
    for q, c in (([(30, 40), (64, 34), (58, 50), (48, 47), (40, 62), (33, 54)], W8), ([(64, 44), (88, 38), (80, 60), (72, 55)], P), ([(150, 60), (232, 30), (228, 38), (158, 68)], W8), ([(168, 84), (214, 66), (210, 72), (172, 90)], W8), ([(100, 96), (138, 82), (134, 90), (104, 102)], P), ([(196, 100), (236, 88), (232, 104), (206, 112)], '#b8743e')): d.polygon(q, fill=c)
    d.rectangle([0, 137, 256, 142], fill='#0b0910')
    for x0, x1 in ((0, 58), (66, 120), (132, 206), (212, 256)): d.rectangle([x0, 143, x1, 160], fill=P)
    for x in (58, 120, 206): d.rectangle([x, 143, x + 9, 160], fill='#9a6238')
    paste(im, 'arch', A); paste(im, 'lug', gain(rect(S, 1126, 178, 1200, 236, 256, 160), 1.25, 6)); paste(im, 'fin', gain(persp(S, [(470, 450), (572, 426), (566, 492), (440, 494)], 128, 96), 1.25, 5))
    paste(im, 'rad', gain(rect(S, 194, 414, 392, 496, 192, 160), 1.15, 4)); paste(im, 'dash', gain(rect(S, 708, 858, 912, 920, 192, 128), 1.25, 5)); paste(im, 'tank', gain(rect(S, 1012, 884, 1238, 972, 224, 160), 1.3, 6)); paste(im, 'can', gain(persp(S, [(1030, 428), (1122, 414), (1136, 474), (1036, 494)], 256, 160), 1.1, 4)); paste(im, 'char', worn(224, 160, BK, RU, 50)); paste(im, 'belt', worn(128, 96, '#2c2836', RU, 16))
    return [('#0b0910', 0), (P, 1), ('#332e3d', 2), ('#d8a838', 3), ('#7a3a62', 4), (W8, 5), ('#ff9a2c', 6), ('#ffd8ec', 7), ('#ff2f78', 8), ('#6c6379', 9)]
def cyan(im):
    S = Image.open(R + 'cyan_sheet_colin.webp').convert('RGB'); G = Image.open(R + 'cyan_car_colin.webp').convert('RGB')
    WH, WR = '#cdc0d8', ['#4a3038', '#8a4a2c', '#b96f3e', '#f0e8f4']; TL, TR = '#2f9ba0', ['#17343c', '#8a4a2c', '#c07a44', '#6cc8c6']; VI, VR = '#4a3c66', ['#1b1626', '#7a452e', '#9a6238', '#74649a']; P = '#ff3aa0'
    boxes = {'rust': (256,608,128,96), 'tube': (384,608,128,96), 'white': (512,608,128,96), 'check': (640,608,128,96), 'eng': (192,704,192,160)}
    for c, k, t in (('rust', 1.1, (1, .86, 1.3)), ('tube', 1.35, (.98, .82, 1.42)), ('white', .62, (1, .95, 1.1)), ('check', .95, (1, .92, 1.2)), ('eng', 1.25, (1, .9, 1.2))):
        x, y, w, h = boxes[c]; a = np.asarray(im.crop((x, y, x + w, y + h))).astype(float); l = a.mean(-1, keepdims=True); warm = np.clip((a[..., :1] - a[..., 2:]) / 60, 0, 1); im.paste(Image.fromarray(np.clip((l * np.array(t) * (1 - warm) + a * warm) * k + 6, 0, 255).astype(np.uint8)), (x, y))
    # the doors: his 01 paper, teal tag + warning triangle on worn lilac white; the right door has the same things laid out the other way round, never mirrored
    poster = rect(G, 808, 466, 862, 557, 92, 124); poster = gain(poster, 1.1, 4); teal = gain(rect(S, 818, 250, 858, 291, 70, 56), 1.05, 4); tri = gain(persp(S, [(1429, 441), (1504, 426), (1479, 508), (1394, 503)], 84, 84), 1.05, 4)
    n01 = np.asarray(S.crop((1412, 918, 1522, 1000)).convert('L')).astype(int); n01 = Image.fromarray(((n01 < 110) * 255).astype(np.uint8)).resize((176, 131), Image.LANCZOS)
    def door(left):
        A = worn(448, 224, WH, WR, 90); d = ImageDraw.Draw(A); X = lambda x, w: x if left else 448 - x - w
        for x, y, w, h, c in ((372, 128, 52, 20, TL), (24, 150, 40, 16, TL), (300, 178, 54, 14, '#e8dcee')): d.polygon([(X(x, w), y + 5), (X(x, w) + w, y), (X(x, w) + w - 8, y + h), (X(x, w) + 7, y + h - 3)], fill=c)
        d.rounded_rectangle([5, 4, 442, 208], 14, outline='#1b1626', width=5); d.line([(8, 52), (440, 52)], fill='#8f82a6', width=3)
        A.paste(teal.resize((104, 58)), (X(84, 104), 8)); A.paste(Image.new('RGB', n01.size, '#ff2f8a'), (X(84, 176), 68), n01); d.rectangle([X(282, 100) - 5, 60, X(282, 100) + 105, 160], fill='#233246'); A.paste(tri.resize((92, 88)), (X(286, 92), 66)); d.rounded_rectangle([X(330, 78), 18, X(330, 78) + 78, 42], 8, fill='#1b1626'); d.rounded_rectangle([X(338, 62), 23, X(338, 62) + 62, 33], 5, fill='#8f82a6')
        for x, y, l in ((26, 84, 30), (220, 34, 34), (268, 26, 24), (40, 108, 20), (398, 88, 22), (270, 186, 22)): d.line([(X(x, l), y), (X(x, l) + l, y - 9)], fill=P, width=6)
        return A
    paste(im, 'doorL', door(True)); paste(im, 'doorR', door(False))
    # the horned skull, taken from the sheet's own mark as a stencil
    K = S.crop((126, 10, 226, 80)); a = np.asarray(K).astype(int); m = Image.fromarray((((a[..., 0] - a[..., 1]) > 70) * 255).astype(np.uint8)).resize((236, 165), Image.LANCZOS)
    B = worn(288, 224, TL, TR, 190); d = ImageDraw.Draw(B); d.line([(92, 0), (92, 224)], fill='#1f6e74', width=3); d.line([(196, 0), (196, 224)], fill='#1f6e74', width=3); B.paste(Image.new('RGB', (236, 165), '#e0408e'), (26, 54), m); paste(im, 'bonnet', B)
    F = worn(480, 160, WH, WR, 44); d = ImageDraw.Draw(F); d.rounded_rectangle([14, 26, 466, 134], 16, fill='#15111d', outline='#0b0910', width=5); d.rounded_rectangle([20, 32, 460, 128], 12, outline='#5a5070', width=3)
    for y in range(50, 120, 13): d.line([(170, y), (310, y)], fill='#4a4160', width=4)
    d.rounded_rectangle([231, 44, 249, 118], 6, fill='#8f82a6', outline='#0b0910', width=3); paste(im, 'front', F)
    E = worn(320, 96, WH, WR, 40); d = ImageDraw.Draw(E)
    for x in (10, 244): d.rounded_rectangle([x, 22, x + 66, 74], 8, fill='#0b0910'); d.rectangle([x + 6, 28, x + 60, 46], fill='#ff2f78'); d.rectangle([x + 6, 50, x + 60, 58], fill='#ff9a2c'); d.rectangle([x + 6, 61, x + 60, 69], fill='#f4e6ee'); d.line([(x + 10, 32), (x + 40, 32)], fill='#ffb4d4', width=3)
    paste(im, 'rear', E)
    paste(im, 'seat', gain(persp(S, [(1434, 281), (1512, 281), (1512, 392), (1402, 398)], 128, 128), 1.05, 4)); T = Image.open(OUT % 'plain').convert('RGB').crop((896, 128, 1024, 224)); a = np.asarray(T).astype(float); l = a.mean(-1, keepdims=True); paste(im, 'tread', Image.fromarray(np.clip(l * np.array([.95, .9, 1.08]) + 14, 0, 255).astype(np.uint8)))
    paste(im, 'wheel', wheel('#565064', '#7d778b', '#938c9f', '#3a3546', '#6f697d', nsp=8, ri=.62, holes=True)); paste(im, 'cover', gain(persp(S, [(1429, 441), (1504, 426), (1479, 508), (1394, 503)], 128, 128), 1.0, 2)); paste(im, 'xlamp', gain(rect(S, 541, 272, 588, 319, 128, 128), 1.0, 0))
    paste(im, 'charm', gain(rect(S, 1160, 876, 1216, 924, 64, 80), 1.05, 4)); paste(im, 'hub', gain(rect(S, 614, 886, 656, 928, 80, 80), 1.2, 4)); T = text(112, 56, 'CYAN', '#17141c', '#cfc3d6', 30); ImageDraw.Draw(T).rectangle([1, 1, 110, 54], outline='#8a5a38', width=2); paste(im, 'numpl', T)
    W = worn(256, 160, WH, WR, 84); d = ImageDraw.Draw(W)
    for q, c in (([(150, 14), (196, 8), (190, 34), (146, 38)], TL), ([(62, 20), (96, 12), (90, 20), (64, 30)], P), ([(100, 30), (132, 20), (128, 28), (104, 40)], P), ([(18, 52), (44, 46), (40, 66), (20, 70)], P), ([(214, 30), (240, 22), (236, 32), (216, 40)], P), ([(206, 70), (240, 64), (236, 84), (208, 88)], TL)): d.polygon(q, fill=c)
    paste(im, 'plain', W); A = worn(256, 160, TL, TR, 230); d = ImageDraw.Draw(A)
    for x in range(12, 256, 46): d.ellipse([x, 10, x + 11, 21], fill='#0b0910'); d.ellipse([x + 2, 11, x + 8, 17], fill='#7fd0ce')
    paste(im, 'arch', A); paste(im, 'lug', gain(rect(G, 974, 416, 1060, 480, 256, 160), 1.25, 6)); paste(im, 'tank', gain(rect(G, 934, 491, 1006, 572, 224, 160), 1.25, 6)); paste(im, 'fin', gain(rect(S, 1027, 884, 1088, 968, 128, 96), 1.05, 3)); paste(im, 'can', gain(rect(S, 1144, 869, 1232, 928, 256, 160), 1.0, 2))
    C = worn(224, 224, '#a81444', ['#7c0e34', '#90103c', '#c02a56'], 60); d = ImageDraw.Draw(C); GO, GD = '#e0a04c', '#b8742e'
    for y in (12, 206): d.line([(0, y), (224, y)], fill=GO, width=4); [d.polygon([(x, y - (15 if y > 99 else -15)), (x + 9, y), (x - 9, y)], fill=GD) for x in range(8, 224, 24)]
    for i in range(4):
        x, y = 34 + i * 56, 110 + (16 if i % 2 else -16)
        for r_, w in ((32, 3), (21, 2)): d.arc([x - r_, y - r_, x + r_, y + r_], 20 + i * 40, 320 + i * 40, fill=GO, width=w)
        d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=GD); d.line([(x - 20, y + 44), (x, y + 58), (x + 20, y + 44)], fill=GO, width=2); d.line([(x - 20, y - 44), (x, y - 58), (x + 20, y - 44)], fill=GO, width=2)
    d.rectangle([0, 0, 224, 3], fill='#7c1030'); paste(im, 'cloth', C); paste(im, 'rad', gain(persp(S, [(350, 367), (453, 364), (458, 435), (348, 435)], 192, 160), 1.1, 4)); paste(im, 'char', worn(224, 160, VI, VR, 40)); paste(im, 'belt', worn(128, 96, '#7a5036', ['#2c1a14', '#573422', '#a8744c'], 18))
    D = worn(192, 128, '#2c2638', VR, 12); D.paste(gain(rect(S, 690, 838, 764, 870, 72, 50), 1.1, 4), (6, 36)); D.paste(gain(rect(S, 700, 881, 764, 921, 72, 50), 1.1, 4), (84, 36)); d = ImageDraw.Draw(D)
    for y in (40, 66): d.ellipse([162, y, 184, y + 22], fill='#0b0910', outline=P, width=3); d.line([(173, y + 11), (180, y + 6)], fill='#ffd8ec', width=2)
    paste(im, 'dash', D)
    return [('#0b0910', 0), (P, 1), ('#2b2536', 2), ('#c9962e', 3), ('#5a4880', 4), ('#cdc0d8', 5), ('#ff9a2c', 6), ('#58f0cc', 7), ('#ff2f78', 8), ('#7c7490', 9)]
KEEP = [(214, 30, 402, 196), (0, 0, 46, 60)]
name = sys.argv[1]; im = Image.open(OUT % 'plain').convert('RGB'); SW = dict(kuro=kuro, cyan=cyan)[name](im)
for c, i in SW: im.paste(c, (288 + i * 48, 384, 336 + i * 48, 448))
im.save(OUT % name, quality=90, method=6); print(name, os.path.getsize(OUT % name) // 1024, 'KB')
