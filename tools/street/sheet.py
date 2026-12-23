# The street assets' textures: wear.webp (tiling data: R splashes, G rust + chips, B drips + scratches) and sheet<N>.webp + its table (a decal's box found from its alpha).
#   python3 tools/street/sheet.py wear | python3 tools/street/sheet.py sheet1 <src.png> name1 name2 ... (row by row, 4 x 4)
import sys, json, numpy as np
from PIL import Image, ImageFilter
out = 'images/street/'
def fbm(n, f0, octs, seed, sx=1, sy=1):
    r = np.random.default_rng(seed); a = np.zeros((n, n)); amp = 1; tot = 0
    for o in range(octs):
        fx, fy = max(1, int(f0 * sx * 2 ** o)), max(1, int(f0 * sy * 2 ** o)); g = r.random((fy, fx)); y, x = np.mgrid[0:n, 0:n] / n; X, Y = x * fx, y * fy
        i, j = X.astype(int), Y.astype(int); u, v = X - i, Y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); q = lambda jj, ii: g[jj % fy, ii % fx]
        a += amp * ((q(j, i) * (1 - u) + q(j, i + 1) * u) * (1 - v) + (q(j + 1, i) * (1 - u) + q(j + 1, i + 1) * u) * v); tot += amp; amp *= .55
    return a / tot
def eq(a): r = np.argsort(np.argsort(a.ravel())).reshape(a.shape); return r / a.size   # flat histogram: a threshold t covers exactly 1 - t of the area
if sys.argv[1] == 'wear':
    n = 512; base = fbm(n, 5, 5, 3); w = fbm(n, 6, 3, 9); y, x = np.mgrid[0:n, 0:n]
    k = 46; base = base[(y + ((w - .5) * k * 2).astype(int)) % n, (x + ((fbm(n, 6, 3, 12) - .5) * k * 2).astype(int)) % n]
    r = np.random.default_rng(5); s = np.zeros((n, n))                                    # flecks round the splashes
    for i in range(620):
        cx, cy, R = r.integers(n), r.integers(n), r.random() ** 3 * 7 + 1.2; dx = np.minimum(abs(x - cx), n - abs(x - cx)); dy = np.minimum(abs(y - cy), n - abs(y - cy)); s = np.maximum(s, np.clip(R - np.hypot(dx, dy) + .5, 0, 1))
    R = np.clip(eq(base) * .86 + s * .3 * (eq(base) > .35), 0, 1)
    G = eq(fbm(n, 9, 6, 21) * .7 + fbm(n, 40, 3, 22) * .3)
    d = eq(fbm(n, 34, 2, 31, 1, .09) + .25 * fbm(n, 8, 3, 33)); sc = np.zeros((n, n))      # drips run down; scratches any way
    for i in range(150):
        cx, cy, a, L = r.random() * n, r.random() * n, r.normal(.35, .5), r.random() * 70 + 12
        for t in np.arange(0, L, .5): sc[int(cy + np.sin(a) * t) % n, int(cx + np.cos(a) * t) % n] = 1
    B = np.where(sc > 0, 1, d * .8)
    Image.fromarray((np.stack([R, G, B], -1) * 255).astype('uint8')).save(out + 'wear.webp', quality=90); print('wear ok'); sys.exit()
name, src, names = sys.argv[1], sys.argv[2], sys.argv[3:]
im = Image.open(src).convert('RGBA'); a = np.array(im); A = a[..., 3]; n = im.size[0]; c = n // 4; T = {}
from scipy import ndimage
lab, k = ndimage.label(ndimage.binary_dilation(A > 40, iterations=2)); ob = ndimage.find_objects(lab); cells = {}
for i, o in enumerate(ob):                                                                  # every blob belongs to the cell its middle is in
    if (lab[o] == i + 1).sum() < 60 and False: continue
    cy, cx = (o[0].start + o[0].stop) / 2, (o[1].start + o[1].stop) / 2; q = (min(3, int(cy // c)), min(3, int(cx // c))); m = (lab == i + 1) & (A > 40); ys, xs = np.where(m)
    if not len(ys): continue
    b = cells.get(q); e = [xs.min(), ys.min(), xs.max() + 1, ys.max() + 1]; cells[q] = e if not b else [min(b[0], e[0]), min(b[1], e[1]), max(b[2], e[2]), max(b[3], e[3])]
for i, nm in enumerate(names):
    b = cells[(i // 4, i % 4)]; T[nm] = [round(v / n, 4) for v in b]
rgb = a.copy(); idx = ndimage.distance_transform_edt(A < 128, return_distances=False, return_indices=True); rgb[..., :3] = a[idx[0], idx[1], :3]     # colour bled out under the clear part: no dark or white fringe in the mips
rgb[..., 3] = A; Image.fromarray(rgb).save(out + name + '.webp', quality=88, exact=True, method=6); json.dump(T, open(out + name + '.json', 'w')); print(json.dumps(T))
