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
def noise(n, seed, rough=(8, 20, 60)):   # soft blots, 0..1
    r = np.random.default_rng(seed); o = 0
    for i, q in enumerate(rough): o = o + np.asarray(Image.fromarray((r.random((q, q)) * 255).astype('uint8')).resize((n, n), Image.BICUBIC)).astype(float) / 255 * (.55, .3, .15)[i]
    o = (o - o.min()) / np.ptp(o); return o
def teal(im):
    a = np.asarray(im).astype(float) / 255; mx, mn = a.max(2), a.min(2); s = (mx - mn) / np.maximum(mx, 1e-3); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = np.clip((r - g) * 2.6 - .28, 0, 1) * np.clip((b - g) * 5 - .25, 0, 1); k = k[..., None]   # how pink it is; rust has no blue in it
    v = mx; w = np.clip(1 - s, 0, 1); T = np.stack([v * (.10 + .75 * w), v * (.60 + .30 * w), v * (.62 + .30 * w)], 2) * .93
    # an old machine: sun-bleached blots, chips down to the bone primer with a dark lower lip, rust that starts in the chips and runs down
    n = 1024; N1, N2, N3 = noise(n, 7), noise(n, 11, (14, 44, 150)), noise(n, 5, (26, 90, 300)); T = T * (.80 + .34 * N1)[..., None]; bl = np.clip((N1 - .62) * 3, 0, .34)[..., None]; T = T * (1 - bl) + np.array([.52, .66, .63]) * bl
    chip = np.clip((N2 * .55 + N3 * .45 - .60) * 22, 0, 1); lip = np.clip(np.roll(chip, -3, 0) - chip, 0, 1); run = chip * (N1 < .5); q = run.copy()
    for i in range(1, 34): q = np.maximum(q, np.roll(run, i, 0) * (1 - i / 34) * (.35 + .65 * (N3 > .5)))
    q = np.asarray(Image.fromarray((np.clip(q, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255
    T = T * (1 - .8 * q[..., None]) + np.array([.60, .27, .09]) * .8 * q[..., None]; T = T * (1 - chip[..., None]) + (np.array([.80, .73, .68]) * (.8 + .3 * N3)[..., None]) * chip[..., None]; T = T * (1 - .75 * lip[..., None])
    return Image.fromarray((np.clip(a * (1 - k) + T * k, 0, 1) * 255).astype('uint8'))
SW = [('ink', '#100716', None), ('dark', '#2b2336', None), ('edge', '#7d7190', None), ('steel', '#a79db6', None), ('main', '#1f858c', '#e01f7d'), ('rim', '#74bdbd', '#ff8cc0'), ('bone', '#e8dcd2', None), ('glass', '#0a0711', None), ('red', '#a3161c', None), ('redlit', '#ff3a22', None), ('cy0', '#0e8fb0', None), ('cy1', '#37dff2', None), ('cy2', '#d8fdff', None), ('off', '#17303a', None), ('haz', '#d9a32a', None)]
for name, im in [('ours', A.copy()), ('foe', teal(A))]:
    d = ImageDraw.Draw(im)
    for i, (n, f, o) in enumerate(SW): d.rectangle((i * 64, 960, i * 64 + 63, 1023), fill=(o or f) if name == 'ours' else f)
    im.save(f'images/cams/cams_{name}.webp', quality=88, method=6)
print({n: [i * 64 + 6, 966, 52, 52] for i, (n, _, _) in enumerate(SW)})
# THE LIGHT: left half = how strong it falls (no picture of a floor in it: the ground's own paint is what shows), top right = dust streaks, bottom right = a speck.
# strongest near the middle, a lamp's soft rings, breaking up in dry strokes towards the edge; the edge = the eight corners + a thin line that is broken
y, x = np.mgrid[0:256, 0:256] / 255 * 2 - 1; e = np.maximum(np.maximum(abs(x), abs(y)), (abs(x) + abs(y)) / 1.62); r = np.hypot(x, y); n1 = noise(256, 3, (7, 18, 40)); n2 = np.asarray(Image.fromarray((np.random.default_rng(9).random((60, 9)) * 255).astype('uint8')).resize((256, 256), Image.BICUBIC).rotate(24, Image.BICUBIC, fillcolor=128)).astype(float) / 255
fall = np.clip(1.04 - .95 * r ** 1.25, 0, 1) * .9 + .06; hold = 1 - np.clip((e - .52) / .44, 0, 1); brk = np.clip((hold * 1.5 + n1 * .55 + n2 * .5 - .72) * 3.2, 0, 1); body = fall * brk * (1 + .02 * np.sin(r * 34) * (1 - r)) * np.clip((1 - e) / .05, 0, 1)
a = np.degrees(np.arctan2(y, x)) % 90; tick = np.minimum(abs(a - 31.8), abs(a - 58.2)) < 5.5; dash = (n1 > .56) * .42   # the frame's corners lie at 31.8 and 58.2 degrees
rim = np.clip(1 - abs(e - .955) / .017, 0, 1) * np.maximum(tick * .95, dash)
L = np.clip(np.maximum(body, rim), 0, 1) * (e < .99)
rng = np.random.default_rng(4); n = rng.random((1, 128)); k = np.array(Image.fromarray((n * 255).astype('uint8')).resize((256, 128), Image.BICUBIC)).astype(float) / 255; c2 = np.asarray(Image.fromarray((rng.random((10, 26)) * 255).astype('uint8')).resize((256, 128), Image.BICUBIC)).astype(float) / 255
D = np.clip(k * .7 + c2 * .75 - .35, 0, 1); yy, xx = np.mgrid[0:128, 0:256]; xx = (xx / 255 * 2 - 1); yy = yy / 127 * 2 - 1; P = np.clip(1.15 - (abs(xx) ** 1.3 + abs(yy) ** 1.3) * 1.25, 0, 1)
O = np.zeros((256, 512)); O[:, :256] = L; O[:128, 256:] = D; O[128:, 256:] = P
Image.fromarray((O * 255).astype('uint8')).convert('RGB').save('images/cams/light.webp', quality=86, method=6)
