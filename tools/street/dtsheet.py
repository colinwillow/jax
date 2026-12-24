#!/usr/bin/env python3
# THE DOWNTOWN STREET SHEET (docs/DOWNTOWN.md): python3 tools/street/dtsheet.py   6 x 6 cells of 340 px cut from the two paintings in images/reference/bigpush/downtown/art/ -> images/street/downtown.{webp,ktx2}
# Rows 0 + 1, columns 0 to 3: the SAME four body colours (bone, teal, mustard, violet), so a thing changes colour by moving one cell to the right. The names of the cells are in src/street/dkit.js (ART).
import subprocess, os
from PIL import Image, ImageOps
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); D = 'images/reference/bigpush/downtown/art/'
A, B, SF = (Image.open(f).convert('RGB') for f in (D + 'panels_painted.webp', D + 'things_painted.webp', 'images/reference/style_guide/sheets/surfaces_painted.webp'))
C, N, T = 340, 6, 5
def cell(im, i): w = im.width / 4; x, y = i % 4 * w, i // 4 * w; return im.crop((round(x) + T, round(y) + T, round(x + w) - T, round(y + w) - T)).resize((C, C), Image.LANCZOS)
a, b, s = (lambda i: cell(A, i)), (lambda i: cell(B, i)), (lambda i: cell(SF, i))
L = [a(0), a(1), a(2), a(3), a(8), a(6),  a(4), a(5), ImageOps.mirror(a(2)), a(7), a(9), a(10),  a(11), a(12), a(13), a(14), a(15), b(0),  b(1), b(2), b(3), b(4), b(5), b(6),  b(7), b(8), b(9), b(10), b(11), b(12),  b(13), b(14), b(15), s(2), s(12), s(5)]
out = Image.new('RGB', (2048, 2048), (24, 20, 32))
for i, c in enumerate(L): out.paste(c, (i % N * C, i // N * C))
out.resize((1024, 1024), Image.LANCZOS).save('images/street/downtown.webp', quality=88, method=6); out.save('/tmp/dt2048.png')
ImageOps.flip(out).save('/tmp/dt2048f.png')   # compressed pictures are not turned over on the way in, so it is stored upside down
subprocess.run(['node', 'tools/decals/encode.mjs', '/tmp/dt2048f.png', 'images/street/downtown.ktx2'], check=True)
