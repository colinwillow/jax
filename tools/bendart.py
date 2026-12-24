# tools/bendart.py -- wraps the select screen's lettering + hero arrows round the plinth's front (Colin: "a slight arc to it like everything else on the front").
# Sources: images/reference/select_title/flat/. A band on an upright cylinder seen from a little above: the middle nearest + lowest, the ends rise, narrow and shrink.
import numpy as np, math
from PIL import Image
S = 'images/reference/select_title/flat/'; O = 'images/ui/'
def samp(a, x, y):
    h, w, _ = a.shape; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    g = lambda X, Y: np.where(((X >= 0) & (X < w) & (Y >= 0) & (Y < h))[..., None], a[np.clip(Y, 0, h - 1), np.clip(X, 0, w - 1)], 0)
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
def bend(name, t0, t1, tilt, far, W):
    """t0..t1: the angle span (deg) the picture covers; tilt: how much the ends rise; far: how much smaller at 90 deg"""
    im = Image.open(S + name).convert('RGBA'); a = np.asarray(im).astype(float) / 255; a[..., :3] *= a[..., 3:]; h, w, _ = a.shape
    a0, a1 = math.radians(t0), math.radians(t1); R = w / (a1 - a0); xs0, xs1 = R * math.sin(a0), R * math.sin(a1)
    n = int(round(xs1 - xs0)); X = np.linspace(xs0, xs1, n); th = np.arcsin(np.clip(X / R, -1, 1)); rise = R * (1 - np.cos(th)) * tilt; sc = 1 - far * (1 - np.cos(th))
    top = rise.max() + 2; lo = rise.min(); H = int(math.ceil(h + top - lo + 2)); Y = np.arange(H)[:, None]
    mid = top - rise + h / 2; src_y = (Y - mid[None]) / sc[None] + h / 2; src_x = np.broadcast_to(((th - a0) * R)[None], (H, n))
    o = samp(a, src_x, src_y); al = o[..., 3:]; o[..., :3] = np.where(al > 0, o[..., :3] / np.maximum(al, 1e-5), 0)
    r = Image.fromarray((np.clip(o, 0, 1) * 255).astype('uint8')); r = r.resize((W, round(H * W / n)), Image.LANCZOS); r.save(O + name, quality=88, method=6); print(name, im.size, '->', r.size)
for n in ('neon', 'graffiti'): bend(f'select_title_{n}.webp', -42, 42, .3, .25, 1200)
# (Dec 24, Colin: "they're 2D images and the bevels look weird now, the perspective is wrong") the arrows are the flat drawings again: images/ui/arrow_* = flat/arrow_*
