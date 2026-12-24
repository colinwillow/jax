import numpy as np
from PIL import Image, ImageFilter
def bleed(im):   # the edge colour runs outwards under the clear pixels: no halo
    a = np.asarray(im).astype(float); k = (a[..., 3:] > 90).astype(float); o = a[..., :3] * k; f = k.copy(); src = o.copy(); w = k.copy()
    for r in (2, 4, 8, 16, 32):
        bl = lambda q: np.asarray(Image.fromarray(q.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)
        c = np.stack([bl(src[..., i]) for i in range(3)], -1); m = bl(w[..., 0] * 255)[..., None] / 255; n = (f == 0) & (m > .02); o = np.where(n, c / np.maximum(m, .02), o); f = np.where(n, 1, f)
    a[..., :3] = o.clip(0, 255); return Image.fromarray(a.round().astype('uint8'), 'RGBA')
