# ONE CONTACT SHEET: python3 tools/vehicles/sheet.py out.jpg <width> row1a,row1b row2a,... : each argument is one row of pictures (commas between), all rows as wide as <width>; "path@x0:y0:x1:y1" crops by fractions
import sys
from PIL import Image
out, W = sys.argv[1], int(sys.argv[2]); rows = []
for r in sys.argv[3:]:
    L = []
    for f in r.split(','):
        p, _, c = f.partition('@'); i = Image.open(p).convert('RGB')
        if c: a = [float(x) for x in c.split(':')]; i = i.crop((int(a[0] * i.width), int(a[1] * i.height), int(a[2] * i.width), int(a[3] * i.height)))
        L.append(i)
    h = W / sum(i.width / i.height for i in L); o = Image.new('RGB', (W, int(h))); x = 0
    for i in L: w = h * i.width / i.height; o.paste(i.resize((round(w) + 1, int(h)), Image.LANCZOS), (round(x), 0)); x += w
    rows.append(o)
s = Image.new('RGB', (W, sum(o.height for o in rows))); y = 0
for o in rows: s.paste(o, (0, y)); y += o.height
s.save(out, quality=82, optimize=True); print(s.size)
