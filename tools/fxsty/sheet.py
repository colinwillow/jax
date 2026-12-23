# tools/fxsty/sheet.py -- draws the effect styles' sheets (docs/FX_STYLES.md): python3 tools/fxsty/sheet.py [style ...] -> images/fxsty/<style>.webp (lossless masks) + a look picture in $LOOK
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__)); from pen import *; from styles import STYLES
ROOT = os.path.join(os.path.dirname(__file__), '../..'); OUT = os.path.join(ROOT, 'images/fxsty')
# the atlas, the same for every style (12zzz_fxstyle.js FXA is this table): kind -> cells (x, y, w, h)
AT = {'dash': [(256 * (i % 4), 128 * (i // 4), 256, 128) for i in range(6)], 'hit': [(512 + 128 * i, 128, 128, 128) for i in range(4)],
      'swipe': [(256 * (i % 4), 256 + 192 * (i // 4), 256, 192) for i in range(6)], 'puff': [(512, 448, 192, 192), (704, 448, 192, 192), (896, 448, 128, 192)],
      'blast': [(192 * i, 640, 192, 192) for i in range(5)] + [(0, 832, 192, 192)], 'flame': [(192 + 96 * i, 832, 96, 192) for i in range(4)],
      'chip': [(960, 640 + 64 * i, 64, 64) for i in range(3)] + [(576 + 64 * (i % 7), 832 + 64 * (i // 7), 64, 64) for i in range(21)]}
def draw(name):
    S = np.zeros((1024, 1024, 3), np.float32)
    for kind, cells in AT.items():
        for f, (x, y, w, h) in enumerate(cells): c = Cel(w, h, 11 + 7 * list(AT).index(kind)); STYLES[name][kind](c, f); S[y:y + h, x:x + w] = c.out()
    return S
def col(S, A, B, I, bg):  # what the shader does (03e FXS_FS)
    A, B, I = [np.array(c, np.float32) for c in (A, B, I)]; v, m, a = S[..., 0:1], S[..., 1:2], S[..., 2:3]; base = A + (B - A) * m; dk = base * .38
    c = np.where(v < .3, I + (dk - I) * (v / .3), np.where(v < .6, dk + (base - dk) * ((v - .3) / .3), base + (1 - base) * ((v - .6) / .4))); return bg * (1 - a) + c * a
def one(n):
    from PIL import Image; look = os.environ.get('LOOK'); S = draw(n); im = (np.dstack([S[..., 0], S[..., 1], np.zeros_like(S[..., 0]), S[..., 2]]) * 255 + .5).astype(np.uint8); f = os.path.join(OUT, n + '.webp'); Image.fromarray(im, 'RGBA').save(f, lossless=True, exact=True, method=6)
    if look:
        hx = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)); P = STYLES[n]['pal']; bg = np.ones((1024, 1024, 3), np.float32) * np.array([.17, .14, .22]); Image.fromarray((np.clip(col(S, *map(hx, P), bg), 0, 1) * 255).astype(np.uint8)).save(os.path.join(look, 'look_' + n + '.png'))
    return n, os.path.getsize(f) // 1024
if __name__ == '__main__':
    from multiprocessing import Pool; cv2.setNumThreads(1); os.makedirs(OUT, exist_ok=True)
    with Pool(4) as P:
        for n, k in P.imap_unordered(one, sys.argv[1:] or list(STYLES)): print(n, k, 'KB', flush=True)
