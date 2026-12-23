# tools/outfits/decals_carved.py -- the first 16 prints (textures/outfits/decals.webp, 4 x 4 cells of 256) cut from the CARVED sheets Colin picked (docs/PAINTED_STYLE.md): python3 tools/outfits/decals_carved.py
# Same ids and cells as the drawn set of decals.mjs, so every saved outfit and prize keeps its number and only the picture changes. A piece may poke out of its cell on the sheet: whole shapes are taken, not squares.
import numpy as np
from PIL import Image, ImageFilter
R = 'images/reference/style_guide/sheets/carved_%s.webp'
PICK = [('icons', 8), ('icons', 9), ('critters', 0), ('icons', 0), ('critters', 6), ('critters', 5), ('critters', 7), ('critters', 4), ('critters', 3), ('icons', 10), ('icons', 11), ('critters', 10), ('icons', 3), ('tags', 0), ('icons', 12), ('critters', 14)]
def shapes(name):
    im = Image.open(R % name).convert('RGBA'); a = np.asarray(im.getchannel('A')); q = 4; h, w = a.shape[0] // q, a.shape[1] // q
    m = a[:h * q, :w * q].reshape(h, q, w, q).max((1, 3)) > 60; lab = np.zeros((h, w), int); cell = {}; n = 0
    for y in range(h):
        for x in range(w):
            if m[y, x] and not lab[y, x]:
                n += 1; st = [(y, x)]; lab[y, x] = n; P = []
                while st:
                    u, v = st.pop(); P.append((u, v))
                    for i, j in ((u + 1, v), (u - 1, v), (u, v + 1), (u, v - 1)):
                        if 0 <= i < h and 0 <= j < w and m[i, j] and not lab[i, j]: lab[i, j] = n; st.append((i, j))
                P = np.array(P); c = P.mean(0) / [h / 4, w / 4]; cell[n] = int(c[0]) * 4 + int(c[1]) if len(P) > 6 else -1
    own = np.vectorize(lambda k: cell.get(k, -1))(lab); return im, np.kron(own, np.ones((q, q), int))
S = {k: shapes(k) for k in {p[0] for p in PICK}}; out = Image.new('RGBA', (1024, 1024))
for i, (k, c) in enumerate(PICK):
    im, own = S[k]; px = np.asarray(im).copy(); px[own != c] = 0; p = Image.fromarray(px); p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()); s = 238 / max(p.size)
    p = p.convert('RGBa').resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS).convert('RGBA'); out.paste(p, (i % 4 * 256 + (256 - p.width) // 2, i // 4 * 256 + (256 - p.height) // 2))
# the see-through part takes the colour of the nearest ink, so no halo shows when it is made smaller
rgb, a = out.convert('RGB'), out.getchannel('A'); base = Image.composite(rgb, Image.new('RGB', out.size, (24, 14, 20)), a.point(lambda v: 255 if v > 128 else 0)); f = Image.merge('RGBA', (*base.split(), a)); f.save('textures/outfits/decals.webp', quality=74, method=6, exact=True); print(f.size)
