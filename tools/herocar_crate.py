# THE CAR CRATE'S STICKERS: paints the lid + the side cell into the free corner of every hero car atlas (800,928, 224x96) and of its ink layer: python3 tools/herocar_crate.py
# Run it again after an atlas was rebuilt (tools/herocar_atlas.py, tools/herocar_sheet.py). The cells: src/12zzm_herocar.js HCA crateL / crateS.
import os, sys
from PIL import Image, ImageDraw, ImageFilter
D = 'textures/vehicles/herocar_'; K = 4; N = 96 * K; INK = (11, 9, 16, 255); PINK = (255, 58, 168, 255); CREAM = (242, 234, 216, 255); YEL = (240, 176, 32, 255); CYAN = (90, 238, 255, 255)
BASE = dict(cyan=(520, 456, 200, 140), kuro=(576, 740, 200, 110), mammoth=(300, 480, 130, 90), plain=(524, 470, 170, 110), stretch=(20, 20, 200, 120), van=(330, 40, 100, 60), flat=(80, 6, 60, 36), needle=(30, 250, 60, 36), scooter=(20, 20, 60, 36), chopper=(20, 20, 60, 36), fatwheels=(20, 20, 60, 36))   # a clean piece of that car's own paint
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
def art(lid):
    im = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(im); c = int(N * .3)
    m = Image.new('L', (N, N)); md = ImageDraw.Draw(m)
    for a, b, e in (((0, 0), (c, 0), (0, c)), ((N, 0), (N - c, 0), (N, c)), ((0, N), (c, N), (0, N - c)), ((N, N), (N - c, N), (N, N - c))): md.polygon([a, b, e], fill=255)
    h = Image.new('RGBA', (N, N), YEL); hd = ImageDraw.Draw(h); s = N // 11
    for i in range(-14, 30, 2): hd.polygon([(i * s, 0), ((i + 1) * s, 0), ((i + 1) * s + N, N), (i * s + N, N)], fill=INK)
    im.paste(h, (0, 0), m)
    for a, b in (((c, 0), (0, c)), ((N - c, 0), (N, c)), ((c, N), (0, N - c)), ((N - c, N), (N, N - c))): d.line([a, b], fill=INK, width=2 * K)
    d.rectangle([0, 0, N - 1, N - 1], outline=INK, width=int(2.5 * K)); w = int(N * .74); im.alpha_composite(car(w), ((N - w) // 2, (N - w) // 2 + (0 if lid else int(N * .05)))); return im
A = [art(True), art(False)]
for k in (sys.argv[1:] or BASE):   # names = only those cars
    for ink in ('', '_ink'):
        if not os.path.exists(D + k + ink + '.webp'): continue
        f = D + k + ink + '.webp'; im = Image.open(f); mode = im.mode; im = im.convert('RGBA')
        if not ink: x, y, w, h = BASE[k]; paint = im.crop((x, y, x + w, y + h)).resize((N, N), Image.LANCZOS)
        for i, a in enumerate(A):
            t = Image.new('RGBA', (N, N)) if ink else paint.copy(); t.alpha_composite(a); im.paste(t.resize((96, 96), Image.LANCZOS), (800 + i * 96, 928))
        im = im.convert(mode); im.save(f, quality=92, method=6, exact=True) if ink else im.save(f, quality=92, method=6); print(f, im.mode, os.path.getsize(f) // 1024, 'KB')
