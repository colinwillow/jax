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
A.save('images/mart/mart_atlas.webp', quality=90); A.save('/tmp/claude-0/s/559710873256/scratchpad/ma.png')
