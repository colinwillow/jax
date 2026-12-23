#!/usr/bin/env python3
# THE DECAL SHEET: python3 tools/decals/pack.py   reads tools/decals/sheets.json, writes images/decals/decals.webp (1024, the fallback), decals.json (where each picture sits) and, through encode.mjs, decals.ktx2 (2048 with mips).
# Each picture is cut to its own outline, scaled to fill its cell with a clear rim, and its edge colour is spread outwards under the transparent part: no halo when it gets small.
import json, os, subprocess, sys
import numpy as np
from scipy import ndimage
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(R)
CFG = json.load(open('tools/decals/sheets.json')); N = sum(len([i for i in s['ids'] if i]) for s in CFG['sheets'])
S = 2048; G = 8 if N <= 64 else 11; C = S // G // 4 * 4; RIM = 10
assert N <= G * G, f'{N} pictures: too many for one sheet'
def alone(a):   # what leans in from the next cell goes: small pieces that touch the cell's edge
    L, k = ndimage.label(a[..., 3] > .1); sz = np.bincount(L.ravel()); H, W = L.shape
    for i, b in enumerate(ndimage.find_objects(L), 1):
        if sz[i] < sz[1:].max() * .12 and (b[0].start < 3 or b[1].start < 3 or b[0].stop > H - 3 or b[1].stop > W - 3): a[..., 3][ndimage.binary_dilation(L == i, iterations=3)] = 0
out = np.zeros((S, S, 4), np.float32); ids = {}; n = 0
def bleed(a):   # colour of the solid part spreads outwards, level by level
    rgb = a[..., :3] * (a[..., 3:] > .5); w = (a[..., 3:] > .5).astype(np.float32); lv = [(rgb, w)]
    while min(lv[-1][0].shape[:2]) > 1:
        c, k = lv[-1]; h, v = c.shape[0] // 2 * 2, c.shape[1] // 2 * 2; f = lambda q: (q[:h:2, :v:2] + q[1:h:2, :v:2] + q[:h:2, 1:v:2] + q[1:h:2, 1:v:2]); lv.append((f(c), f(k)))
    c, k = lv[-1]; cur = c / np.maximum(k, 1e-6)
    for c, k in reversed(lv[:-1]):
        up = np.repeat(np.repeat(cur, 2, 0), 2, 1); up = np.pad(up, ((0, max(0, c.shape[0] - up.shape[0])), (0, max(0, c.shape[1] - up.shape[1])), (0, 0)), 'edge')[:c.shape[0], :c.shape[1]]
        m = np.minimum(k, 1); cur = c / np.maximum(k, 1e-6) * m + up * (1 - m)
    return np.concatenate([cur * (1 - (a[..., 3:] > .5)) + a[..., :3] * (a[..., 3:] > .5), a[..., 3:]], -1)
for sh in CFG['sheets']:
    im = Image.open(sh['file']).convert('RGBA'); gc, gr = sh['grid']; w, h = im.width / gc, im.height / gr
    for i, name in enumerate(sh['ids']):
        if not name: continue
        name, _, ks = name.partition(':'); ks = ks.split(',') if ks else [sh['kind']]
        assert name not in ids, 'twice: ' + name
        c, r = i % gc, i // gc; cell = im.crop((round(c * w) + 2, round(r * h) + 2, round((c + 1) * w) - 2, round((r + 1) * h) - 2)); a = np.asarray(cell, np.float32) / 255; a = a.copy()
        a[..., 3] = np.clip((a[..., 3] - .04) / .9, 0, 1); alone(a); al = a[..., 3] > .1; ys, xs = np.where(al.any(1))[0], np.where(al.any(0))[0]; a = a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
        k = (C - 2 * RIM) / max(a.shape[:2]); W, H = max(4, round(a.shape[1] * k)), max(4, round(a.shape[0] * k))
        p = a.copy(); p[..., :3] *= p[..., 3:]; q = np.stack([np.asarray(Image.fromarray(p[..., j]).resize((W, H), Image.LANCZOS)) for j in range(4)], -1); q[..., 3] = np.clip(q[..., 3], 0, 1); q[..., :3] = np.clip(q[..., :3] / np.maximum(q[..., 3:], .004), 0, 1)
        t = np.zeros((C, C, 4), np.float32); x0, y0 = (C - W) // 2, (C - H) // 2; t[y0:y0 + H, x0:x0 + W] = q; X, Y = n % G * C, n // G * C; out[Y:Y + C, X:X + C] = bleed(t)
        ids[name] = {'k': ks, 'b': [round(v / S, 5) for v in (X + x0 - 2, Y + y0 - 2, X + x0 + W + 2, Y + y0 + H + 2)], 'a': round((W + 4) / (H + 4), 3), **({'p': 1} if sh.get('paper') else {})}; n += 1
os.makedirs('images/decals', exist_ok=True); im = Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)); tmp = sys.argv[1] if len(sys.argv) > 1 else '/tmp/decals_2048.png'; im.save(tmp)
small = np.stack([np.asarray(Image.fromarray(out[..., j]).resize((1024, 1024), Image.BOX)) for j in range(4)], -1); Image.fromarray((np.clip(small, 0, 1) * 255 + .5).astype(np.uint8)).save('images/decals/decals.webp', quality=88, exact=True, method=6)
json.dump({'n': n, 'ids': ids, 'old': CFG.get('old', {})}, open('images/decals/decals.json', 'w'), separators=(',', ':'))
print(n, 'pictures'); subprocess.run(['node', 'tools/decals/encode.mjs', tmp, 'images/decals/decals.ktx2'], check=True)
