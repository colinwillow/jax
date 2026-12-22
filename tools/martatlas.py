# THE MART's own small sheet -> images/mart/mart_atlas.webp (1024 x 1024): Colin's MORE ad, the shop's sign (his MORE wordmark + MART), decals. python3 tools/martatlas.py
from PIL import Image, ImageDraw, ImageFont, ImageFilter
A = Image.new('RGB', (1024, 1024), (8, 5, 14)); M = Image.open('images/reference/ads/more_full.webp').convert('RGB')
A.paste(M.resize((1024, 512), Image.LANCZOS), (0, 0))
F = lambda n: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-BlackItalic.otf', n)
def text(s, n, fill, stroke=0, sk=(0, 0, 0)):
    f = F(n); b = ImageDraw.Draw(A).textbbox((0, 0), s, font=f, stroke_width=stroke); i = Image.new('RGBA', (b[2] - b[0] + 8, b[3] - b[1] + 8), (0, 0, 0, 0)); ImageDraw.Draw(i).text((4 - b[0], 4 - b[1]), s, font=f, fill=fill, stroke_width=stroke, stroke_fill=sk); return i
# THE SIGN 1024 x 192 at (0, 512): pink letters on near-black, a rough second colour
s = Image.new('RGB', (1024, 192), (20, 6, 24)); d = ImageDraw.Draw(s)
for x in range(-200, 1024, 64): d.polygon([(x, 192), (x + 30, 192), (x + 78, 150), (x + 48, 150)], fill=(255, 40, 140))
d.rectangle([0, 0, 1023, 191], outline=(255, 60, 160), width=7)
def fit(im, w, h): return im.resize((w, h), Image.LANCZOS)
g = Image.new('RGB', s.size); 
for im, x, w in [(text('MORE', 170, (255, 70, 165)), 30, 440), (text('MART', 170, (170, 255, 190)), 500, 440)]: g.paste(fit(im, w, 128), (x, 18), fit(im, w, 128))
g2 = g.filter(ImageFilter.GaussianBlur(12)); s = Image.composite(Image.blend(s, g2, .5), s, Image.new('L', s.size, 255))
for im, x, w in [(text('MORE', 170, (255, 214, 236), 6, (255, 40, 140)), 30, 440), (text('MART', 170, (236, 255, 226), 6, (60, 210, 90)), 500, 440)]: g3 = fit(im, w, 128); s.paste(g3, (x, 18), g3)
A.paste(s, (0, 512))
# DECALS, 256 x 160 each, at y 704: OPEN 25 HRS, NO THINKING, PULL (HARDER), and a torn price
def card(x, y, w, h, bg, lines, fg, rim=None):
    c = Image.new('RGB', (w, h), bg); q = ImageDraw.Draw(c); 
    if rim: q.rectangle([3, 3, w - 4, h - 4], outline=rim, width=6)
    n = len(lines); ph = (h - 28) // n
    for i, l in enumerate(lines): im = text(l, 90, fg[i % len(fg)]); k = min((w - 34) / im.width, (ph - 6) / im.height); im = fit(im, int(im.width * k), int(im.height * k)); c.paste(im, ((w - im.width) // 2, 14 + i * ph + (ph - im.height) // 2), im)
    A.paste(c, (x, y))
card(0, 704, 256, 160, (10, 14, 20), ['OPEN', '25 HOURS'], [(255, 70, 165), (120, 255, 220)], (255, 70, 165))
card(256, 704, 256, 160, (246, 214, 40), ['NO THINKING', 'IN THE AISLES'], [(20, 14, 20)], (20, 14, 20))
card(512, 704, 256, 160, (14, 12, 22), ['WE SEE', 'YOU SAVE'], [(140, 255, 150), (255, 240, 220)], (140, 255, 150))
card(768, 704, 256, 160, (235, 40, 130), ['EAT NOW', 'PAY FOREVER'], [(255, 240, 225), (255, 230, 60)], (20, 8, 20))
# PRODUCTS, 8 cells of 128 x 160 at y 864: his own packs, cut out of the ads and stood upright; the bunny crisps + CRUMBS are drawn here
P = Image.open('images/ads/ads_atlas.webp').convert('RGB')
def pack(src, quad, n, w=128, h=160, r=16):   # quad: UL, LL, LR, UR in src
    K = 3; im = src.transform((w * K, h * K), Image.QUAD, [v for q in quad for v in q], Image.BICUBIC).resize((w, h), Image.LANCZOS); m = Image.new('L', (w * K, h * K), 0); ImageDraw.Draw(m).rounded_rectangle([5, 5, w * K - 6, h * K - 6], r * K // 2, fill=255); m = m.resize((w, h), Image.LANCZOS)
    c = Image.new('RGB', (w, h), (6, 5, 10)); c.paste(im, (0, 0), m); ImageDraw.Draw(c).rounded_rectangle([1, 1, w - 2, h - 2], r // 2, outline=(6, 5, 10), width=3); A.paste(c, (n * 128, 864))
O = lambda x, y, q: [(x + a, y + b) for a, b in q]
pack(P, O(512, 768, [(50, 24), (4, 236), (146, 242), (190, 42)]), 0); pack(P, O(512, 768, [(212, 26), (172, 236), (304, 242), (348, 46)]), 1); pack(P, O(512, 768, [(366, 40), (330, 238), (470, 246), (504, 60)]), 2)
pack(P, O(512, 1024, [(212, 2), (104, 226), (292, 262), (384, 66)]), 3); pack(P, O(0, 512, [(342, 74), (284, 220), (408, 250), (458, 92)]), 4); pack(M, [(700, 520), (890, 846), (1066, 806), (906, 432)], 5)
def bag(n, bg, dk, name, face):
    K = 4; c = Image.new('RGB', (128 * K, 160 * K), (6, 5, 10)); q = ImageDraw.Draw(c); q.polygon([(24, 24), (488, 14), (500, 616), (14, 626)], fill=bg); q.polygon([(24, 24), (488, 14), (490, 74), (22, 82)], fill=dk); q.polygon([(16, 566), (500, 556), (500, 616), (14, 626)], fill=dk)
    for x in range(30, 500, 26): q.line([(x, 20), (x, 74)], fill=(6, 5, 10), width=3); q.line([(x, 566), (x, 618)], fill=(6, 5, 10), width=3)
    q.polygon([(400, 90), (470, 86), (430, 540), (370, 546)], fill=tuple(min(255, v + 34) for v in bg)); face(q); im = text(name, 120, (255, 246, 226), 12, (10, 6, 14)); w = min(430, im.width); im = im.resize((w, int(im.height * w / im.width))).rotate(6, expand=True, resample=Image.BICUBIC); c.paste(im, ((512 - im.width) // 2, 96), im); A.paste(c.resize((128, 160), Image.LANCZOS), (n * 128, 864))
IN = (14, 8, 18)
def bunny(q):
    for x, t in ((170, -1), (300, 1)): q.ellipse([x, 220, x + 62, 400], fill=(255, 226, 236), outline=IN, width=9); q.ellipse([x + 18, 250, x + 44, 370], fill=(255, 120, 180))
    q.ellipse([130, 330, 400, 548], fill=(255, 226, 236), outline=IN, width=10); q.ellipse([290, 410, 326, 450], fill=IN); q.line([(186, 412), (228, 452)], fill=IN, width=12); q.line([(228, 412), (186, 452)], fill=IN, width=12); q.ellipse([250, 458, 280, 480], fill=(255, 90, 160)); q.arc([225, 470, 305, 520], 10, 170, fill=IN, width=8)
def smile(q): q.ellipse([120, 280, 400, 550], fill=(255, 222, 40), outline=IN, width=12); q.ellipse([192, 350, 226, 412], fill=IN); q.ellipse([290, 344, 324, 406], fill=IN); q.arc([180, 380, 340, 505], 15, 165, fill=IN, width=14); q.polygon([(300, 480), (322, 474), (318, 560), (306, 560)], fill=IN)
bag(6, (240, 60, 150), (255, 190, 50), 'HOPS', bunny); bag(7, (104, 60, 190), (60, 210, 180), 'CRUMBS', smile)
A.save('images/mart/mart_atlas.webp', quality=90); A.save('/tmp/claude-0/s/559710873256/scratchpad/ma.png')
