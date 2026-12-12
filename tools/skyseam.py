#!/usr/bin/env python3
"""Bake a wrap-seamless, pole-softened copy of an equirect sky pano.
usage: python3 tools/skyseam.py images/sky_day.webp images/sky_day_seam.webp [edge=0.03] [pole=0.03]
The left/right wrap: within `edge` of the wrap each side cross-fades with the other side's mirrored columns (50/50 at the wrap, so it is continuous, no smear).
The poles: the top / bottom `pole` fraction of rows ramp to that band's average colour (no streaks where the sphere pinches). The input is never modified."""
import sys
import numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; edge = float(sys.argv[3]) if len(sys.argv) > 3 else .03; pole = float(sys.argv[4]) if len(sys.argv) > 4 else .03
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); h, w, _ = a.shape
b = max(2, int(w * edge)); o = a.copy()
for k in range(b):   # k = columns from the wrap; each side mixes with the OTHER side's mirrored column, 50/50 at the wrap -> continuous, no smear
    t = k / b; t = t * t * (3 - 2 * t); m = .5 + .5 * t
    o[:, k, :] = a[:, k, :] * m + a[:, w - 1 - k, :] * (1 - m)
    o[:, w - 1 - k, :] = a[:, w - 1 - k, :] * m + a[:, k, :] * (1 - m)
a = o
p = max(2, int(h * pole)); top = a[:p].reshape(-1, 3).mean(0); bot = a[h - p:].reshape(-1, 3).mean(0)
for j in range(p):
    t = j / p; t = t * t * (3 - 2 * t)
    a[j] = top * (1 - t) + a[j] * t
    a[h - 1 - j] = bot * (1 - t) + a[h - 1 - j] * t
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(dst, quality=92, method=6)
print('baked', dst, w, h, 'edge px', b, 'pole rows', p)
