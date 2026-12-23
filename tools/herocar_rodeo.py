# RODEO'S TRUCK, its paint: cut out of its own design sheet (images/reference/bigpush/vehicles/rodeo_truck.webp) + drawn pieces. python3 tools/herocar_rodeo.py -> textures/vehicles/herocar_rodeo.webp + herocar_rodeo_ink.webp (what stays on top of a paint job)
# The cells: HCA in src/12zzm_herocar.js + the truck's own names in src/12zzr_rodeotruck.js. Helpers are the hatchbacks' (tools/herocar_sheet.py).
import re
exec(compile(open('tools/herocar_sheet.py', encoding='utf8').read().split('def kuro(im)')[0], 'herocar_sheet', 'exec'))
S = Image.open('images/reference/bigpush/vehicles/rodeo_truck.webp').convert('RGB'); rng = np.random.default_rng(11)
C.update(skid=(512,448,256,160), rust=(256,608,128,96), white=(512,608,128,96), check=(640,608,128,96), tusk=(768,608,128,96), eng=(192,704,192,160), cow=(800,704,224,112), cooler=(800,816,112,112), flap=(912,816,112,112), jerry=(320,864,112,160), hayend=(432,864,112,160), stack=(544,864,128,160), wood=(672,864,128,160), bump=(0,960,320,64), rope=(768,224,128,64), emblem=(768,288,128,64))
INK, PK, CR, PL, RU = '#0b0910', '#cb3f7e', '#eadccb', '#4a2f4c', ['#3a1c22', '#7c3a22', '#b25a2a', '#e88ab4']
im = Image.open(OUT % 'plain').convert('RGB')
for c, k, t in (('rust', 1.2, (1.12, .88, .9)), ('tube', 1.25, (1.05, .88, 1.12)), ('white', .5, (1.04, .95, 1.06)), ('check', .95, (1.05, .93, 1.05)), ('eng', 1.25, (1.05, .9, 1.05))):
    x, y, w, h = C[c]; a = np.asarray(im.crop((x, y, x + w, y + h))).astype(float); l = a.mean(-1, keepdims=True); warm = np.clip((a[..., :1] - a[..., 2:]) / 60, 0, 1); im.paste(Image.fromarray(np.clip((l * np.array(t) * (1 - warm) + a * np.array([1.05, .9, .85]) * warm) * k + 6, 0, 255).astype(np.uint8)), (x, y))
def noise(w, h, c, seed):
    r = np.random.default_rng(seed); return np.asarray(Image.fromarray((r.random((h // c + 3, w // c + 3)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(float) / 255
_sd = [100]
def rusty(w, h, base, amt=1., edge=22, k=2):   # the sheet's own way of rusting: soft blotches in the paint, brown eaten in from the edges with a dark rim, small pits in the middle
    W, H = w * k, h * k; _sd[0] += 7; q = _sd[0]; b = np.array([int(base[i:i + 2], 16) for i in (1, 3, 5)], float); n = noise(W, H, 60 * k // 2, q) * .6 + noise(W, H, 22 * k // 2, q + 1) * .4; a = b * (.9 + .24 * n[..., None]) + np.array([-14, -10, 14.]) * np.clip(n[..., None] * 3 - 1.9, 0, 1)
    yy, xx = np.mgrid[0:H, 0:W]; e = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)) / k; low = np.clip((yy / H - .62) / .38, 0, 1)
    g = noise(W, H, 14 * k // 2, q + 2) * .5 + noise(W, H, 6 * k // 2, q + 3) * .32 + noise(W, H, 3, q + 4) * .18; m = g + .34 * np.clip(1 - e / edge, 0, 1) + .07 * low - (1 - amt) * .1; f = np.clip((m - .77) / .03, 0, 1)[..., None]; rim = np.clip((m - .745) / .025, 0, 1)[..., None]
    c = np.array([92, 48, 34.]) + (np.array([178, 98, 48.]) - np.array([92, 48, 34.])) * np.clip(noise(W, H, 5 * k // 2, q + 5)[..., None] * 1.7 - .4, 0, 1); a = a * (1 - rim) + np.array([58, 24, 36.]) * rim; a = a * (1 - f) + c * f
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); r = np.random.default_rng(q)
    for _ in range(int(w * h / 1500)): x, y, l = r.random() * W, r.random() * H, r.uniform(8, 34) * k; d.line([(x, y), (x + l, y - l * r.uniform(-.25, .25))], fill=tuple(int(min(255, v * 1.22 + 16)) for v in b), width=k // 2)
    return im.resize((w, h), Image.LANCZOS)
def star(d, x, y, r, f, o=None, a0=-1.5708, w=0):
    P = [(x + math.cos(a0 + i * .62832) * r * (1 if i % 2 == 0 else .42), y + math.sin(a0 + i * .62832) * r * (1 if i % 2 == 0 else .42)) for i in range(10)]; d.polygon(P, fill=f, outline=o, width=w) if o else d.polygon(P, fill=f)
def scale2(f, w, h, k=4): i = Image.new('RGB', (w * k, h * k)); f(ImageDraw.Draw(i), k, i); return i.resize((w, h), Image.LANCZOS)
# the door, squared up; the same skull on both sides
D = gain(persp(S, [(838, 256), (1046, 250), (1043, 452), (840, 464)], 448, 224), 1.0, 2); paste(im, 'doorL', D); paste(im, 'doorR', D.transpose(Image.FLIP_LEFT_RIGHT))
# the skull as a stencil: cream on the pink door
q = np.asarray(persp(S, [(862, 268), (1022, 266), (1020, 442), (866, 450)], 320, 352)).astype(float); m = np.clip((q[..., 1] - q[..., 0] * .62 - 14) / 22, 0, 1); m[(np.arange(352) > 340)] = 0; SK = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)); SKC = Image.fromarray(np.clip(q * 1.02, 0, 255).astype(np.uint8))
# hood: worn pink, a cream centre stripe pair, the skull big (its nose to the grille)
B = rusty(288, 224, PK); d = ImageDraw.Draw(B)
for x in (16, 262): d.rectangle([x, 0, x + 9, 224], fill=CR)
B.paste(rusty(288, 224, CR).crop((0, 0, 9, 224)), (16, 0)); B.paste(rusty(288, 224, CR).crop((0, 0, 9, 224)), (262, 0)); s = SK.resize((190, 168)); B.paste(SKC.resize((190, 168)), (49, 8), s); paste(im, 'bonnet', B)
F = rusty(480, 160, PK); d = ImageDraw.Draw(F); d.polygon([(92, 8), (388, 8), (330, 150), (150, 150)], fill='#17111b', outline=INK, width=4)
for x in range(156, 326, 12): d.line([(x, 14), (x, 146)], fill='#2c2230', width=3)
paste(im, 'front', F)
# the body side: pink, a cream band, pink; the band straight off the sheet
b = persp(S, [(1056, 298), (1172, 288), (1172, 436), (1056, 450)], 128, 160); W = Image.new('RGB', (256, 160)); W.paste(b, (0, 0)); W.paste(b.transpose(Image.FLIP_LEFT_RIGHT), (128, 0)); w2 = rusty(256, 160, PK); W.paste(w2.crop((0, 0, 256, 34)), (0, 0)); W.paste(w2.crop((0, 104, 256, 160)), (0, 104)); d = ImageDraw.Draw(W); d.line([(0, 34), (256, 34)], fill='#5c2038', width=2); d.line([(0, 103), (256, 103)], fill='#5c2038', width=2); paste(im, 'plain', W)
# fenders: pink, a rusty lip (the bottom rows of the cell), bolts
A = rusty(256, 160, PK); d = ImageDraw.Draw(A); r_ = rusty(256, 160, '#7c4a34'); A.paste(r_.crop((0, 0, 256, 26)), (0, 134)); d.line([(0, 134), (256, 134)], fill='#2a1420', width=3)
for i in range(26): x = rng.integers(0, 250); h = int(rng.integers(5, 20)); d.polygon([(x, 134), (x + 4, 134 - h), (x + 10, 134 - h // 2), (x + 15, 134)], fill='#7c4a34')
for x in range(14, 256, 38): d.ellipse([x, 9, x + 9, 18], fill=INK); d.ellipse([x + 2, 10, x + 7, 15], fill='#f0a0c4')
paste(im, 'arch', A)
paste(im, 'lug', gain(persp(S, [(1030, 122), (1178, 112), (1182, 178), (1036, 184)], 256, 160), 1.08, 4)); paste(im, 'hayend', gain(persp(S, [(1198, 116), (1246, 116), (1246, 190), (1200, 192)], 112, 160), 1.08, 4))
paste(im, 'cow', gain(persp(S, [(828, 172), (984, 172), (978, 232), (836, 234)], 224, 112), 1.04, 2)); paste(im, 'seat', gain(persp(S, [(840, 172), (930, 172), (928, 232), (844, 234)], 128, 128), 1.04, 2))
CO = rusty(112, 112, '#2f9a98', .7, 9); d = ImageDraw.Draw(CO); d.rectangle([2, 2, 109, 109], outline='#143c44', width=3); d.rectangle([0, 34, 112, 39], fill='#143c44'); d.rectangle([0, 40, 112, 43], fill='#7fd6cc'); [(d.rounded_rectangle([x, 24, x + 18, 52], 3, fill='#c8bcc4', outline=INK, width=3), d.rectangle([x + 6, 34, x + 12, 46], fill='#5a4c58')) for x in (16, 78)]; d.rounded_rectangle([34, 60, 78, 96], 4, fill=CR, outline='#143c44', width=2); star(d, 56, 79, 15, PK); paste(im, 'cooler', CO); paste(im, 'belt', gain(rect(S, 312, 208, 428, 256, 128, 96), 1.05, 2))
def flap(d, k, i): d.rectangle([0, 0, 999, 999], fill='#26222c'); [d.line([(0, y * k), (999, y * k)], fill='#35303d', width=k) for y in range(8, 112, 9)]; star(d, 56 * k, 62 * k, 33 * k, CR); [d.ellipse([x * k, 5 * k, (x + 9) * k, 14 * k], fill='#8c8494') for x in (10, 34, 68, 92)]
paste(im, 'flap', scale2(flap, 112, 112))
J = rusty(112, 160, '#a8302e'); d = ImageDraw.Draw(J); d.rounded_rectangle([14, 22, 98, 146], 8, outline='#5c1a1e', width=5); d.line([(18, 28), (94, 140)], fill='#5c1a1e', width=5); d.line([(94, 28), (18, 140)], fill='#5c1a1e', width=5); d.rounded_rectangle([36, 66, 76, 98], 5, fill=CR); star(d, 56, 83, 13, PK); paste(im, 'jerry', J)
def stack(d, k, i): i.paste(rusty(128, 160, '#6a4438').resize((128 * k, 160 * k)), (0, 0)); [d.rounded_rectangle([(x + (6 if (y // 16) % 2 else 0)) * k, y * k, (x + 6 + (6 if (y // 16) % 2 else 0)) * k, (y + 9) * k], 3 * k, fill=INK) for y in range(6, 156, 16) for x in range(4, 124, 13)]
paste(im, 'stack', scale2(stack, 128, 160))
Wd = rusty(128, 160, '#8a5a3c'); d = ImageDraw.Draw(Wd)
for y in range(0, 160, 32):
    d.rectangle([0, y, 128, y + 2], fill='#241418')
    for j in range(9): yy = y + 5 + rng.integers(0, 25); x = rng.integers(0, 90); d.line([(x, yy), (x + rng.integers(14, 60), yy + rng.integers(-1, 2))], fill=('#5c3826', '#b07c50')[j % 2], width=1)
    for x in (8, 118): d.ellipse([x, y + 14, x + 5, y + 19], fill='#241418')
paste(im, 'wood', Wd)
paste(im, 'bump', rusty(320, 64, '#5f5663', 1.1, 14))
def rope(d, k, i): d.rectangle([0, 0, 999, 999], fill='#b08a52'); [(d.line([(x * k, 64 * k), ((x + 26) * k, 0)], fill='#5a3a24', width=3 * k), d.line([((x + 5) * k, 64 * k), ((x + 31) * k, 0)], fill='#dcb878', width=2 * k)) for x in range(-30, 130, 11)]
paste(im, 'rope', scale2(rope, 128, 64)); E = rusty(128, 64, PK); E.paste(SKC.resize((62, 60)), (33, 2), SK.resize((62, 60))); paste(im, 'emblem', E)
def lamp(d, k, i): d.rectangle([0, 0, 999, 999], fill='#17111b'); [d.ellipse([(64 - r) * k, (64 - r) * k, (64 + r) * k, (64 + r) * k], fill=f) for r, f in ((62, INK), (58, '#8a7a80'), (50, INK), (46, '#c87a18'), (39, '#f2a828'), (27, '#ffd060'))]; [d.line([(x * k, 22 * k), (x * k, 106 * k)], fill='#c87a18', width=2 * k) for x in range(34, 100, 10)]; d.line([(20 * k, 64 * k), (108 * k, 64 * k)], fill='#a8600c', width=2 * k); d.polygon([(38 * k, 40 * k), (56 * k, 26 * k), (62 * k, 32 * k), (42 * k, 50 * k)], fill='#fff2c8')
paste(im, 'xlamp', scale2(lamp, 128, 128))
# a horn along its length: leather end left, cream, the dark tip right
H = Image.new('RGB', (512, 384)); a = np.zeros((384, 512, 3)); u = np.linspace(0, 1, 512)[None, :, None] + .03 * np.sin(np.linspace(0, 19, 384))[:, None, None]; c0, c1, c2 = np.array([200, 158, 116.]), np.array([238, 224, 200.]), np.array([40, 26, 34.]); a[:] = c0 + (c1 - c0) * np.clip(u / .22, 0, 1); a[:] = a + (c2 - a) * np.clip((u - .6) / .2, 0, 1); H = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(H)
for i in range(120): x, y = rng.integers(0, 420), rng.integers(0, 384); l = rng.integers(16, 90); d.line([(x, y), (x + l, y + rng.integers(-3, 4))], fill=[(206, 178, 146), (250, 240, 222), (150, 108, 80)][i % 3] if x < 300 else (84, 60, 62), width=2)
paste(im, 'tusk', H.resize((128, 96), Image.LANCZOS))
T = rusty(320, 96, PK); T.paste(w2.resize((320, 96)).crop((0, 0, 320, 96)), (0, 0), Image.new('L', (320, 96), 90)); T.paste(rusty(320, 96, CR).crop((0, 30, 320, 66)), (0, 30)); d = ImageDraw.Draw(T); d.rectangle([3, 3, 316, 92], outline='#5c2038', width=3); T.paste(text(150, 34, 'RODEO', '#b02a68', CR, 30), (85, 31)); [star(d, x, 48, 14, PK) for x in (62, 258)]; paste(im, 'rear', T)
def whl(d, k, i):
    c = 128 * k; R0 = c * .98; ri = .62; ring = lambda r, f: d.ellipse([c - r * R0, c - r * R0, c + r * R0, c + r * R0], fill=f); d.rectangle([0, 0, 9999, 9999], fill='#2a2633'); ring(1, '#2a2633')
    for j in range(24): a = j / 24 * 6.283; d.line([(c + math.cos(a) * R0 * .99, c + math.sin(a) * R0 * .99), (c + math.cos(a + .06) * R0 * .86, c + math.sin(a + .06) * R0 * .86)], fill='#0f0d15', width=6 * k)
    ring(.82, '#423c4c'); ring(.8, '#2a2633'); ring(ri + .03, INK); ring(ri, '#e6d3b8'); d.pieslice([c - ri * R0, c - ri * R0, c + ri * R0, c + ri * R0], 20, 110, fill='#b89a80'); d.pieslice([c - ri * R0, c - ri * R0, c + ri * R0, c + ri * R0], 205, 290, fill='#f8ecd8')
    ring(ri * .82, '#6a4436'); ring(ri * .79, '#d8c2a6')
    for j in range(8): a = j / 8 * 6.283 + .2; x, y, r = c + math.cos(a) * R0 * ri * .64, c + math.sin(a) * R0 * ri * .64, R0 * ri * .085; d.ellipse([x - r, y - r, x + r, y + r], fill=INK)
    for j in range(46): a = rng.random() * 6.283; r = (.8 + rng.random() * .2) * ri * R0; x, y, q = c + math.cos(a) * r, c + math.sin(a) * r, rng.uniform(2, 6) * k; d.ellipse([x - q, y - q * .6, x + q, y + q * .6], fill=('#7c4a30', '#b8683a')[j % 2])
    ring(ri * .5, '#8a5a40'); ring(ri * .47, '#cdb498'); star(d, c, c, ri * .5 * R0, INK); star(d, c, c, ri * .41 * R0, PK); star(d, c - 2 * k, c - 3 * k, ri * .2 * R0, '#ff7ab4')
paste(im, 'wheel', scale2(whl, 256, 256)); a = np.asarray(im.crop((896, 128, 1024, 224))).astype(float).mean(-1, keepdims=True); paste(im, 'tread', Image.fromarray(np.clip(a * np.array([.98, .92, 1.0]) + 10, 0, 255).astype(np.uint8)))
R_ = np.asarray(im.crop((0, 704, 192, 864))).astype(float); paste(im, 'rad', Image.fromarray(np.clip(R_ * np.array([.8, .7, .78]), 0, 255).astype(np.uint8))); paste(im, 'char', rusty(224, 160, PL))
a = np.asarray(im.crop((384, 704, 576, 832))).astype(float); paste(im, 'dash', Image.fromarray(np.clip(a * np.array([1.15, .9, 1.05]) + 8, 0, 255).astype(np.uint8)))
D = im.crop((384, 704, 576, 832)); d = ImageDraw.Draw(D); d.rounded_rectangle([14, 40, 52, 122], 5, fill='#3a2a38'); star(d, 33, 62, 15, PK); star(d, 33, 98, 13, '#e8a030'); d.rounded_rectangle([144, 34, 184, 74], 5, fill='#3a2a38'); D.paste(SKC.resize((38, 36)), (145, 36), SK.resize((38, 36))); d.rounded_rectangle([146, 82, 184, 124], 5, fill='#3a2a38'); star(d, 165, 104, 15, CR); im.paste(D, (384, 704))
def hub(d, k, i): d.rectangle([0, 0, 999, 999], fill='#6a3a2a'); d.ellipse([4 * k, 4 * k, 76 * k, 76 * k], fill=CR); star(d, 40 * k, 43 * k, 34 * k, INK); star(d, 40 * k, 43 * k, 28 * k, PK)
paste(im, 'hub', scale2(hub, 80, 80)); ch = Image.new('RGB', (64, 80), '#17111b'); d = ImageDraw.Draw(ch); star(d, 32, 42, 31, '#8a5a20'); star(d, 32, 42, 26, '#f2b838'); star(d, 31, 40, 12, '#ffe08a'); paste(im, 'charm', ch); T = text(112, 56, 'YEEHAW', '#b02a68', CR, 22); ImageDraw.Draw(T).rectangle([1, 1, 110, 54], outline='#8a5a38', width=2); paste(im, 'numpl', T)
for c, i in [(INK, 0), ('#ff3aa0', 1), ('#2e2430', 2), ('#d8a030', 3), ('#7a3a62', 4), (CR, 5), ('#ff9a2c', 6), ('#ffd8a0', 7), ('#e02840', 8), ('#7a6e7c', 9)]: im.paste(c, (288 + i * 48, 384, 336 + i * 48, 448))
im.save(OUT % 'rodeo', quality=92, method=6); print(os.path.getsize(OUT % 'rodeo') // 1024, 'KB')
# the ink layer: the paint shop's own recipe (tools/paintshop/make.py car()), run for this car
src = open('tools/paintshop/make.py', encoding='utf8').read().split("if 'cars' in what:")[0].replace("('cyan', 'kuro', 'mammoth', 'plain')}", "('cyan', 'kuro', 'mammoth', 'plain', 'rodeo')}").replace("'mammoth': [(12, 16, 470, 121)", "'rodeo': [(88, 6, 392, 152)], 'mammoth': [(12, 16, 470, 121)").replace("k in ('cyan', 'kuro')", "k in ('cyan', 'kuro', 'rodeo')").replace("[(12, 23, 78, 74), (243, 23, 310, 74)] if k == 'cyan'", "[(80, 28, 240, 68)] if k == 'rodeo' else [(12, 23, 78, 74), (243, 23, 310, 74)] if k == 'cyan'")
argv = sys.argv; sys.argv = ['tools/paintshop/make.py', 'none']; G = {'__name__': 'ink', '__file__': os.path.abspath('tools/paintshop/make.py')}; exec(compile(src, 'make', 'exec'), G); sys.argv = argv; i2 = G['car']('rodeo')
f = OUT % 'rodeo_ink'; a = np.asarray(Image.open(f).convert('RGBA')).copy(); b = np.asarray(im.convert('RGBA'))
k_ = np.asarray(Image.open(OUT % 'cyan_ink').convert('RGBA')); a[928:1024, 800:992] = k_[928:1024, 800:992]
Image.fromarray(a).save(f, quality=84, alpha_quality=88, method=6); print('ink', os.path.getsize(f) // 1024, 'KB')
