# THE CAR CRATE'S STICKERS: paints the lid + the side cell into the free corner of every hero car atlas (800,928, 224x96) and of its ink layer: python3 tools/herocar_crate.py
# Run it again after an atlas was rebuilt (tools/herocar_atlas.py, tools/herocar_sheet.py). The cells: src/12zzm_herocar.js HCA crateL / crateS.
import os, sys
from PIL import Image, ImageDraw, ImageFilter
D = 'textures/vehicles/herocar_'; K = 4; N = 96 * K; INK = (11, 9, 16, 255); PINK = (255, 58, 168, 255); CREAM = (242, 234, 216, 255); YEL = (240, 176, 32, 255); CYAN = (90, 238, 255, 255)
BASE = dict(cyan=(520, 456, 200, 140), kuro=(576, 740, 200, 110), mammoth=(300, 480, 130, 90), plain=(524, 470, 170, 110), stretch=(20, 20, 200, 120), van=(330, 40, 100, 60), flat=(80, 6, 60, 36), needle=(30, 250, 60, 36), scooter=(20, 20, 60, 36), chopper=(20, 20, 60, 36), fatwheels=(20, 20, 60, 36), ring=(776, 640, 100, 50), battergun=(776, 640, 100, 50), rat=(776, 232, 100, 100), stub=(776, 232, 100, 100))   # a clean piece of that car's own paint
def car(w):   # a chunky off-road car from the side, as a die-cut sticker
    im = Image.new('RGBA', (w, w)); d = ImageDraw.Draw(im); q = w / 100; P = lambda *a: [(x * q, y * q) for x, y in a]; L = lambda a, c, t: d.line(P(*a), fill=c, width=int(t * q), joint='curve')
    body = [(7, 60), (9, 47), (30, 42), (72, 42), (92, 48), (94, 61), (80, 66), (20, 66)]; cage = [(30, 43), (39, 23), (66, 23), (77, 43)]
    L(cage, INK, 9); L([(52, 23), (52, 43)], INK, 8); d.polygon(P(*body), fill=PINK, outline=INK, width=int(4.5 * q)); L(cage, CREAM, 3.6); L([(52, 23), (52, 41)], CREAM, 3)
    d.polygon(P((10, 55), (92, 55), (93, 60), (80, 64), (20, 64), (9, 60)), fill=(190, 30, 122, 255)); d.rectangle([v * q for v in (83, 48, 91, 53)], fill=CREAM); L([(34, 49), (66, 49)], INK, 2.4)
    for x in (25, 76):
        for r, c in ((17, INK), (9, CREAM), (4, INK)): d.ellipse([(x - r) * q, (67 - r) * q, (x + r) * q, (67 + r) * q], fill=c)
        for i in range(8):
            import math; a = i * math.pi / 4; d.ellipse([(x + 13 * math.cos(a) - 1.6) * q, (67 + 13 * math.sin(a) - 1.6) * q, (x + 13 * math.cos(a) + 1.6) * q, (67 + 13 * math.sin(a) + 1.6) * q], fill=(92, 86, 104, 255))
    a = im.split()[3]; out = Image.new('RGBA', (w, w))
    for r, c in ((9, INK), (6, CREAM)):
        m = a
        for _ in range(int(r * q / 4)): m = m.filter(ImageFilter.MaxFilter(9))
        out.paste(c, (0, 0), m)
    out.alpha_composite(im); return out
def bike(w, kind):   # the motorcycles' own sticker: the bike from the side, in the same cut
    import math
    im = Image.new('RGBA', (w, w)); d = ImageDraw.Draw(im); q = w / 100; P = lambda *a: [(x * q, y * q) for x, y in a]; GREY = (92, 86, 104, 255)
    def L(a, c, t): d.line(P(*a), fill=c, width=int(t * q), joint='curve'); [d.ellipse([(x - t / 2) * q, (y - t / 2) * q, (x + t / 2) * q, (y + t / 2) * q], fill=c) for x, y in (a[0], a[-1])]
    def B(a, c, t=3.4): L(a, INK, t + 5); L(a, c, t)
    def O(x, y, r, c): d.ellipse([(x - r) * q, (y - r) * q, (x + r) * q, (y + r) * q], fill=c)
    def poly(c, *a): d.polygon(P(*a), fill=c, outline=INK, width=int(3 * q))
    if kind == 'chopper':
        O(17, 65, 16, INK); O(17, 65, 9, CREAM); O(17, 65, 4, INK); O(85, 66, 14, INK); O(85, 66, 10.5, CREAM); O(85, 66, 3, INK); [L([(85, 66), (85 + 10 * math.cos(i * math.pi / 4), 66 + 10 * math.sin(i * math.pi / 4))], INK, 1.1) for i in range(8)]
        B([(85, 66), (59, 33)], CREAM); B([(59, 33), (53, 23), (45, 24)], CREAM); B([(17, 65), (34, 52), (52, 40), (58, 36)], PINK, 4); B([(33, 54), (37, 71), (55, 71), (59, 38)], PINK, 4); poly(GREY, (38, 52), (52, 46), (55, 66), (40, 68)); poly(PINK, (39, 42), (50, 32), (59, 35), (56, 44), (42, 48)); B([(35, 47), (29, 23)], CREAM); B([(42, 70), (20, 78), (5, 77)], CREAM, 4); poly(PINK, (3, 57), (8, 46), (20, 43), (31, 50), (28, 53), (18, 49), (9, 54))
    elif kind == 'ring':
        O(36, 47, 33, INK); [d.pieslice([(36 - 29.5) * q, (47 - 29.5) * q, (36 + 29.5) * q, (47 + 29.5) * q], i * 30, i * 30 + 26, fill=(PINK, CREAM, GREY)[i % 3]) for i in range(12)]; O(36, 47, 21, INK); O(36, 47, 18, CREAM); O(85, 68, 13, INK); O(85, 68, 8.5, CREAM); O(85, 68, 3, INK)
        B([(85, 68), (64, 47), (52, 45)], PINK, 5); B([(26, 58), (45, 58)], GREY, 5); B([(24, 56), (21, 44)], GREY, 4); B([(50, 46), (43, 39)], INK, .1); O(80, 38, 8, INK); O(80, 38, 4.6, YEL); poly(PINK, (36, 55), (44, 46), (52, 48), (50, 57))
    elif kind == 'battergun':
        [(O(x, 64, 16, INK), O(x, 64, 8, CREAM), O(x, 64, 3, INK)) for x in (17, 44)]; poly(GREY, (52, 46), (70, 46), (72, 72), (54, 72)); [B([(68, y), (96, y)], CREAM, 2.6) for y in (51, 57, 63)]; L([(95, 48), (95, 66)], INK, 5); L([(74, 47), (74, 67)], INK, 3)
        poly(PINK, (44, 40), (54, 25), (72, 27), (90, 38), (86, 46), (56, 48)); poly(PINK, (66, 66), (76, 66), (88, 84), (66, 84)); B([(18, 40), (42, 41)], GREY, 6); B([(52, 26), (45, 23)], CREAM, 3)
    elif kind == 'stub':
        [(O(x, 64, 21, INK), O(x, 64, 10, CREAM), O(x, 64, 3, INK)) for x in (23, 77)]; B([(23, 64), (48, 58)], GREY, 6); B([(63, 26), (77, 64)], CREAM, 5); poly(GREY, (38, 48), (60, 48), (56, 70), (42, 72)); poly(PINK, (34, 34), (44, 28), (60, 27), (64, 42), (58, 50), (36, 48)); poly(PINK, (8, 34), (32, 38), (32, 46), (14, 42)); B([(62, 26), (50, 21)], CREAM, 3); O(78, 28, 12, INK); O(78, 28, 8.5, YEL)
    elif kind == 'rat':
        [(O(x, 68, 15, INK), O(x, 68, 9, CREAM), O(x, 68, 3, INK)) for x in (20, 72)]; B([(20, 68), (42, 60)], GREY, 5); B([(56, 26), (72, 68)], CREAM, 4); poly(GREY, (36, 46), (56, 44), (56, 64), (38, 64)); poly(PINK, (36, 36), (56, 28), (60, 42), (38, 46)); B([(58, 24), (47, 22)], CREAM, 3); poly(CREAM, (14, 20), (32, 20), (32, 42), (14, 42)); poly(PINK, (4, 42), (30, 42), (28, 52), (6, 52))
        poly(PINK, (70, 62), (80, 54), (99, 84), (76, 84)); [poly(CREAM, (x, y), (x + 5, y - 13), (x + 7, y + 5)) for x, y in ((79, 57), (87, 69))]
    else:
        O(20, 61, 21, INK); O(20, 61, 11, CREAM); O(80, 61, 21, INK); O(80, 61, 11, CREAM); B([(24, 61), (50, 57), (74, 61)], GREY, 6); O(50, 56, 11, INK); O(50, 56, 7, GREY); O(50, 56, 3, INK)
        poly(PINK, (14, 32), (30, 30), (36, 36), (46, 37), (54, 26), (70, 29), (78, 35), (66, 42), (62, 54), (54, 44), (32, 44)); B([(70, 34), (95, 34)], CREAM, 4); B([(54, 28), (47, 27)], CREAM, 3)
    a = im.split()[3]; out = Image.new('RGBA', (w, w))
    for r, c in ((8, INK), (5, CREAM)):
        m = a
        for _ in range(int(r * q / 4)): m = m.filter(ImageFilter.MaxFilter(9))
        out.paste(c, (0, 0), m)
    out.alpha_composite(im); return out
def art(lid, who='car'):
    im = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(im); c = int(N * .3)
    m = Image.new('L', (N, N)); md = ImageDraw.Draw(m)
    for a, b, e in (((0, 0), (c, 0), (0, c)), ((N, 0), (N - c, 0), (N, c)), ((0, N), (c, N), (0, N - c)), ((N, N), (N - c, N), (N, N - c))): md.polygon([a, b, e], fill=255)
    h = Image.new('RGBA', (N, N), YEL); hd = ImageDraw.Draw(h); s = N // 11
    for i in range(-14, 30, 2): hd.polygon([(i * s, 0), ((i + 1) * s, 0), ((i + 1) * s + N, N), (i * s + N, N)], fill=INK)
    im.paste(h, (0, 0), m)
    for a, b in (((c, 0), (0, c)), ((N - c, 0), (N, c)), ((c, N), (0, N - c)), ((N - c, N), (N, N - c))): d.line([a, b], fill=INK, width=2 * K)
    d.rectangle([0, 0, N - 1, N - 1], outline=INK, width=int(2.5 * K)); w = int(N * .74); im.alpha_composite(car(w) if who == 'car' else bike(w, who), ((N - w) // 2, (N - w) // 2 + (0 if lid else int(N * .05)))); return im
ART = {w: [art(True, w), art(False, w)] for w in ('car', 'chopper', 'fatwheels', 'ring', 'battergun', 'rat', 'stub')}
for k in (sys.argv[1:] or BASE):   # names = only those cars
    A = ART.get(k, ART['car'])
    for ink in ('', '_ink'):
        if not os.path.exists(D + k + ink + '.webp'): continue
        f = D + k + ink + '.webp'; im = Image.open(f); mode = im.mode; im = im.convert('RGBA')
        if not ink: x, y, w, h = BASE[k]; paint = im.crop((x, y, x + w, y + h)).resize((N, N), Image.LANCZOS)
        for i, a in enumerate(A):
            t = Image.new('RGBA', (N, N)) if ink else paint.copy(); t.alpha_composite(a); im.paste(t.resize((96, 96), Image.LANCZOS), (800 + i * 96, 928))
        im = im.convert(mode); im.save(f, quality=92, method=6, exact=True) if ink else im.save(f, quality=92, method=6); print(f, im.mode, os.path.getsize(f) // 1024, 'KB')
