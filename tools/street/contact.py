# The one picture of a report: python3 tools/street/contact.py out.webp width row1a,row1b row2a,row2b ... (every row scaled to one height; a file may end in :x0,y0,x1,y1 cut in 0..1, joined by ;  e.g. a.png:0;.2;1;.8)
import sys; from PIL import Image
out, W, rows = sys.argv[1], int(sys.argv[2]), sys.argv[3:]; R = []
for r in rows:
    I = []
    for f in r.split(','):
        f, _, c = f.partition(':'); i = Image.open(f).convert('RGB')
        if c: a = [float(v) for v in c.split(';')]; i = i.crop((int(a[0] * i.width), int(a[1] * i.height), int(a[2] * i.width), int(a[3] * i.height)))
        I.append(i)
    h = W / sum(i.width / i.height for i in I); x = 0; S = Image.new('RGB', (W, int(h)))
    for i in I: w = i.width / i.height * h; S.paste(i.resize((int(w) + 1, int(h)), Image.LANCZOS), (int(x), 0)); x += w
    R.append(S)
S = Image.new('RGB', (W, sum(r.height for r in R))); y = 0
for r in R: S.paste(r, (0, y)); y += r.height
S.save(out, quality=80); print(out, S.size)
