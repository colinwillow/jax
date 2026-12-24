# THE CAMERAS' ATLAS: python3 tools/cams/atlas.py <painted sheet 4x4, pink> : packs images/cams/cams_ours.webp (pink, as painted) and cams_foe.webp (the same paint in worn teal), 1024, + the light's cookie. docs/SECURITY_CAMS.md
import sys, colorsys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = Image.open(sys.argv[1]).convert('RGB'); c = S.width // 4; t = int(c * .012); N = 240
A = Image.new('RGB', (1024, 1024), (16, 7, 22))
for j in range(4):
    for i in range(4):
        q = S.crop((i * c + t, j * c + t, (i + 1) * c - t, (j + 1) * c - t))
        if (i, j) == (0, 3): q = q.crop((0, int(q.height * .17), q.width, int(q.height * .77)))   # the pipe: only the pipe
        A.paste(q.resize((N, N), Image.LANCZOS), (i * N, j * N))
def lift(q, k, p): a = np.asarray(q).astype(float) / 255; m = np.median(a, (0, 1)); a = np.where(a > m, m + (a - m) * p, a); return Image.fromarray((np.clip(a * k, 0, 1) * 255).astype('uint8'))
for i, k, p in [(1, 1.25, .5), (2, 1.35, .4)]: A.paste(lift(A.crop((i * N, 3 * N, (i + 1) * N, 4 * N)), k, p), (i * N, 3 * N))   # wall + floor: the bright scratches quiet, so that a light shows on them
def teal(im):
    a = np.asarray(im).astype(float) / 255; mx, mn = a.max(2), a.min(2); s = (mx - mn) / np.maximum(mx, 1e-3); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = np.clip((r - g) * 2.6 - .28, 0, 1) * np.clip((b - g) * 5 - .25, 0, 1); k = k[..., None]   # how pink it is; rust has no blue in it
    v = mx; w = np.clip(1 - s, 0, 1); T = np.stack([v * (.10 + .75 * w), v * (.72 + .22 * w), v * (.80 + .16 * w)], 2) * .93
    return Image.fromarray((np.clip(a * (1 - k) + T * k, 0, 1) * 255).astype('uint8'))
SW = [('ink', '#100716', None), ('dark', '#2b2336', None), ('edge', '#7d7190', None), ('steel', '#a79db6', None), ('main', '#1d9fb3', '#e01f7d'), ('rim', '#7fd6df', '#ff8cc0'), ('bone', '#e8dcd2', None), ('glass', '#0a0711', None), ('red', '#a3161c', None), ('redlit', '#ff3a22', None), ('cy0', '#0e8fb0', None), ('cy1', '#37dff2', None), ('cy2', '#d8fdff', None), ('off', '#17303a', None), ('haz', '#d9a32a', None)]
for name, im in [('ours', A.copy()), ('foe', teal(A))]:
    d = ImageDraw.Draw(im)
    for i, (n, f, o) in enumerate(SW): d.rectangle((i * 64, 960, i * 64 + 63, 1023), fill=(o or f) if name == 'ours' else f)
    im.save(f'images/cams/cams_{name}.webp', quality=88, method=6)
print({n: [i * 64 + 6, 966, 52, 52] for i, (n, _, _) in enumerate(SW)})
# THE LIGHT: left half = what falls on the ground (a viewfinder's frame, dry brush, scratches from the painted concrete), top right = dust streaks, bottom right = a speck
g = np.asarray(S.crop((2 * c + 20, 3 * c + 20, 3 * c - 20, 4 * c - 20)).convert('L').resize((256, 256), Image.LANCZOS)).astype(float); g = (g - g.min()) / (np.ptp(g)); b = np.asarray(S.crop((c + 20, 3 * c + 20, 2 * c - 20, 4 * c - 20)).convert('L').resize((256, 256), Image.LANCZOS)).astype(float); b = (b - b.min()) / np.ptp(b)
y, x = np.mgrid[0:256, 0:256] / 255 * 2 - 1; e = np.maximum(np.maximum(abs(x), abs(y)), (abs(x) + abs(y)) / 1.62)   # a cut-corner frame
body = .66 + .22 * (1 - e) + .16 * (g - .4) + .3 * (b - .4); rim = np.clip(1 - abs(e - .955) / .035, 0, 1) * (.55 + .6 * g); inner = np.clip(1 - abs(e - .86) / .010, 0, 1) * (np.minimum(abs(x), abs(y)) > .45) * .5
cross = (np.clip(1 - abs(x) / .012, 0, 1) * (abs(y) < .1) + np.clip(1 - abs(y) / .012, 0, 1) * (abs(x) < .1)) * .4
L = np.clip(body + rim + inner + cross, 0, 1) * (e < .995)
rng = np.random.default_rng(4); n = rng.random((1, 128)); k = np.array(Image.fromarray((n * 255).astype('uint8')).resize((256, 128), Image.BICUBIC)).astype(float) / 255; c2 = np.asarray(Image.fromarray((rng.random((10, 26)) * 255).astype('uint8')).resize((256, 128), Image.BICUBIC)).astype(float) / 255
D = np.clip(k * .7 + c2 * .75 - .35, 0, 1); yy, xx = np.mgrid[0:128, 0:256]; xx = (xx / 255 * 2 - 1); yy = yy / 127 * 2 - 1; P = np.clip(1.15 - (abs(xx) ** 1.3 + abs(yy) ** 1.3) * 1.25, 0, 1)
O = np.zeros((256, 512)); O[:, :256] = L; O[:128, 256:] = D; O[128:, 256:] = P
Image.fromarray((O * 255).astype('uint8')).convert('RGB').save('images/cams/light.webp', quality=86, method=6)
