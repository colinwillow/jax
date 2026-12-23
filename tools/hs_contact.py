# ONE CONTACT SHEET: python3 tools/hs_contact.py <name> <title> <picture> <x0,y0,x1,y1> <fold strip.jpg> <shot> <shot> ..  -> images/feedback/bigpush/herocars/<name>.webp ; "caption=path" gives a shot its words
import sys, os; from PIL import Image, ImageDraw, ImageFont
name, title, pic, box, strip, *sh = sys.argv[1:]; W = 2000; F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n); im = Image.new('RGB', (W, 3000), '#17141f'); d = ImageDraw.Draw(im); d.text((20, 14), title, font=F(34), fill='#ffd8ec'); y = 66
items = [('THE PICTURE', Image.open(pic).convert('RGB').crop(tuple(map(int, box.split(',')))))] + [((s.split('=', 1)[0], Image.open(s.split('=', 1)[1]).convert('RGB')) if '=' in s else ('', Image.open(s).convert('RGB'))) for s in sh]
x = 0; H = 0
for c, q in items:
    w = 660; h = q.height * w // q.width
    if h > 440: h = 440; w = q.width * h // q.height
    if x + w > W: x = 0; y += H + 8; H = 0
    im.paste(q.resize((w, h), Image.LANCZOS), (x, y)); d.text((x + 10, y + 8), c, font=F(20), fill='#ffffff', stroke_width=3, stroke_fill='#000'); x += w + 8; H = max(H, h)
y += H + 8; s = Image.open(strip).convert('RGB'); s = s.resize((W, s.height * W // s.width), Image.LANCZOS); im.paste(s, (0, y)); y += s.height; o = f'images/feedback/bigpush/herocars/{name}.webp'; os.makedirs(os.path.dirname(o), exist_ok=True); im.crop((0, 0, W, y)).save(o, quality=84); print(o, os.path.getsize(o) // 1024, 'KB')
