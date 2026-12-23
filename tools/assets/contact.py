# A CONTACT SHEET: python3 tools/assets/contact.py out.webp design.webp x0,y0,x1,y1(0..1) row row ... : a row = files with commas (all one width)
import sys
from PIL import Image
out, d, c, rows = sys.argv[1], sys.argv[2], [float(q) for q in sys.argv[3].split(',')], sys.argv[4:]
W = 1500; R = []; m = Image.open(d).convert('RGB'); w, h = m.size; m = m.crop((int(c[0]*w), int(c[1]*h), int(c[2]*w), int(c[3]*h))); R.append(m.resize((W, int(m.height*W/m.width))))
for r in rows:
    F = [Image.open(f).convert('RGB') for f in r.split(',')]; k = W // len(F); H = min(int(k*f.height/f.width) for f in F); o = Image.new('RGB', (W, H), '#111')
    for i, f in enumerate(F): f = f.resize((k, int(k*f.height/f.width))); o.paste(f.crop((0, (f.height-H)//2, k, (f.height-H)//2+H)), (i*k, 0))
    R.append(o)
o = Image.new('RGB', (W, sum(r.height for r in R))); y = 0
for r in R: o.paste(r, (0, y)); y += r.height
o.save(out, quality=78); print(o.size)
