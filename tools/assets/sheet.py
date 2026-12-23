# contact sheet: python3 tools/assets/sheet.py out.webp cols cellw img img ...   (cells keep their shape)
import sys; from PIL import Image
out, n, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L = [Image.open(f).convert('RGB') for f in sys.argv[4:]]; L = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in L]
R = [L[i:i + n] for i in range(0, len(L), n)]; H = [max(i.height for i in r) for r in R]; S = Image.new('RGB', (w * n, sum(H)), '#111'); y = 0
for r, h in zip(R, H):
    for k, i in enumerate(r): S.paste(i, (k * w, y))
    y += h
S.save(out, quality=86); print(S.size)
