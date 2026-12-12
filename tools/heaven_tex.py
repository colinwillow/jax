# THE CONSTRUCT's material detail (Colin, "white and gold ... a heaven machine", "painted" = textured): ONE tileable 512 px DETAIL map, read triplanar by
# 05za conMat, every channel a soft grey around .5 (a multiplier, not a colour):  R = matte CERAMIC (soft clouded mottle + faint pores),
# G = BRUSHED metal (long fine streaks along x: the gold trim), B = PANELLED metal grain (fine mottle + hairline scratches + a few rivet dots on a 128 px grid).
# python3 tools/heaven_tex.py -> textures/mat_heaven.webp
import numpy as np
from PIL import Image, ImageDraw
N = 512
rng = np.random.default_rng(1720)
def fnoise(scale, aniso=(1.0, 1.0)):
    w = rng.standard_normal((N, N)); fy = np.fft.fftfreq(N)[:, None] * aniso[1]; fx = np.fft.fftfreq(N)[None, :] * aniso[0]
    F = np.fft.fft2(w) * np.exp(-((np.sqrt(fx * fx + fy * fy)) * scale) ** 2); n = np.real(np.fft.ifft2(F)); n -= n.min(); n /= max(n.max(), 1e-9); return n
def wrap_lines(segs, width=1):
    im = Image.new('L', (N * 3, N * 3), 0); d = ImageDraw.Draw(im)
    for (x0, y0, x1, y1, v) in segs:
        for ox in (0, N, 2 * N):
            for oy in (0, N, 2 * N): d.line((x0 + ox, y0 + oy, x1 + ox, y1 + oy), fill=int(v), width=width)
    a = np.asarray(im, dtype=np.float32) / 255
    return np.maximum.reduce([a[y:y + N, x:x + N] for y in (0, N, 2 * N) for x in (0, N, 2 * N)])
# R: ceramic -- big soft clouds + a fine grain, low contrast
cer = .5 + (fnoise(60) - .5) * .5 + (fnoise(6) - .5) * .18 + (fnoise(1.2) - .5) * .08
# G: brushed -- streaks: noise stretched hard along x (aniso), + finer streaks, + a soft large variation
br = .5 + (fnoise(1.6, (40.0, 1.0)) - .5) * 1.1 + (fnoise(.8, (90.0, 1.0)) - .5) * .5 + (fnoise(80) - .5) * .22
# B: panelled metal -- mottle + hairline scratches + rivets on the 128 grid
sc = wrap_lines([(rng.uniform(0, N), rng.uniform(0, N), 0, 0, 0) and (lambda x, y, a, l: (x, y, x + np.cos(a) * l, y + np.sin(a) * l, rng.uniform(40, 110)))(rng.uniform(0, N), rng.uniform(0, N), rng.uniform(-.4, .4) + (np.pi / 2 if rng.random() < .3 else 0), rng.uniform(20, 120)) for _ in range(70)])
pm = .5 + (fnoise(30) - .5) * .35 + (fnoise(2) - .5) * .12 + sc * .25
yy, xx = np.mgrid[0:N, 0:N]
for cy in range(16, N, 128):
    for cx in range(16, N, 128):
        for (ox, oy) in ((0, 0), (96, 0), (0, 96), (96, 96)):
            d = np.sqrt(((xx - cx - ox + N // 2) % N - N // 2) ** 2 + ((yy - cy - oy + N // 2) % N - N // 2) ** 2)
            pm = pm - .16 * np.exp(-(d / 2.2) ** 2) + .1 * np.exp(-((d - 3.2) / 1.1) ** 2)
img = np.stack([np.clip(c, 0, 1) for c in (cer, br, pm)], -1)
Image.fromarray((img * 255).astype(np.uint8), 'RGB').save('textures/mat_heaven.webp', quality=88)
print('textures/mat_heaven.webp', img.mean(axis=(0, 1)), img.std(axis=(0, 1)))
