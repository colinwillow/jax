#!/usr/bin/env python3
"""Our outline on the sheet's, front + side, same height: python3 tools/armour/overlay.py out.jpg <the four 700x1100 views of view.mjs, white>. Magenta = the sheet, cyan = ours, dark = both. Prints the widths of one leg by height"""
import sys; import numpy as np; from PIL import Image, ImageFilter
D = 'images/reference/characters/cyan_ultra_suit/'; V = Image.open(sys.argv[2]).convert('RGB'); H = 1040
def fig(im):
    a = np.asarray(im.convert('RGB')).astype(int); m = (a.min(2) < 225); ys = np.where(m.sum(1) > 3)[0]; xs = np.where(m.sum(0) > 3)[0]; im = Image.fromarray((m[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1] * 255).astype('uint8')); return im.resize((im.width * H // im.height, H), Image.LANCZOS)
def put(im, cx):
    o = Image.new('L', (900, H)); a = np.asarray(im) > 128; c = a[int(H * cx[0]):int(H * cx[1])]; xs = np.where(c.any(0))[0]; o.paste(im, (450 - (xs[0] + xs[-1]) // 2, 0)); return np.asarray(o) > 128
out = Image.new('RGB', (1800, H), 'white')
for i, (n, k, fl) in enumerate([('b_front', 0, 0), ('b_left', 2, 1)]):
    s = Image.open(D + n + '.webp').convert('RGB'); s = s.transpose(Image.FLIP_LEFT_RIGHT) if fl else s; cx = (.52, .56) if i == 0 else (.62, .8); a = put(fig(s), cx); b = put(fig(V.crop((k * 700, 0, k * 700 + 700, 1100))), cx)
    o = np.full((H, 900, 3), 255, 'uint8'); o[a & ~b] = (255, 120, 200); o[b & ~a] = (90, 215, 235); o[a & b] = (70, 66, 84); out.paste(Image.fromarray(o), (900 * i, 0))
    print(n, 'height %: sheet / ours, px of', H); w = lambda m, y: (lambda r: r.sum() / (2 if i == 0 else 1))(m[int(H * y)])
    print('  '.join(f'{int(y * 100)}: {w(a, y):.0f}/{w(b, y):.0f}' for y in np.arange(.4, 1, .04)))
out.save(sys.argv[1], quality=90)
