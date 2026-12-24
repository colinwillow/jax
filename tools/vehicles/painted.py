# The painted metal under every vehicle's colours (docs/PAINTED_STYLE.md): the brush strokes, the rain streaks + the chips at the edges come out of images/reference/style_guide/sheets/surfaces_painted.webp, turned to the car's own colour.
# exec'd by tools/vehicles/paint_common.py and tools/herocar_rodeo.py: it replaces their rusty() (same arguments) and gives carved() = one picture of the carved street art sheets.
from PIL import ImageFilter
_ST = 'images/reference/style_guide/sheets/'; _SP = np.asarray(Image.open(_ST + 'surfaces_painted.webp').convert('RGB')).astype(float)
def _tile(c, r, m=7): return _SP[r * 384 + m:r * 384 + 384 - m, c * 384 + m:c * 384 + 384 - m]
def _soft(m, q=1.): return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(q))).astype(float) / 255
def _peel(c, r):   # a tile -> how light its paint is (1 = middling), where the paint is gone, how light the metal is there
    a = _tile(c, r); mx, mn = a.max(-1), a.min(-1); s = (mx - mn) / (mx + 1); g = _soft((s < .42) * 1., .8); l = a @ np.array([.3, .59, .11]); p = np.clip(l / np.median(l[g < .1]), .45, 1.45); return p, g, np.clip(l / 128, .3, 1.7)
_PEEL = [_peel(0, 0), _peel(2, 0), _peel(3, 0)]
def _fit(a, w, h, flip): i = Image.fromarray((np.clip(a / 2, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS); return np.asarray(i.transpose(Image.FLIP_LEFT_RIGHT) if flip else i).astype(float) / 127.5
def rusty(w, h, base, amt=1., edge=22, k=2):
    _sd[0] += 7; q = _sd[0] // 7; W, H = w * k, h * k; p, g, l = (_fit(x, W, H, q % 2) for x in _PEEL[q % 3]); b = np.array([int(base[i:i + 2], 16) for i in (1, 3, 5)], float); dark = b.mean() < 95
    yy, xx = np.mgrid[0:H, 0:W]; e = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)) / k; n = noise(W, H, max(8, 26 * k), _sd[0]); keep = np.clip((amt * .95 + np.clip(1 - e / (edge * 1.6), 0, 1) * .35 - n * .75 - .12) / .1, 0, 1); g = np.clip(g, 0, 1) * keep
    v = 1 + (p - 1) * (1.5 if dark else 1.05); a = b * v[..., None] + np.array([12, 2, -8.]) * np.clip(v - 1, 0, .3)[..., None] * 3 + np.array([-8, -6, 12.]) * np.clip(1 - v, 0, .4)[..., None] * 2
    r = np.clip(noise(W, H, 9 * k, _sd[0] + 3) * 2.4 - .9, 0, 1)[..., None]; metal = (np.array([112, 102, 122.]) * (1 - r) + np.array([158, 84, 48.]) * r) * (.45 + .55 * l[..., None]) * (.7 if dark else 1); rim = np.clip(_soft(g, 1.4 * k) * 2.2, 0, 1)[..., None] * (1 - g[..., None])
    a = a * (1 - rim * .5) + np.array([52, 26, 40.]) * rim * .5; a = a * (1 - g[..., None]) + metal * g[..., None]; return Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
_OR = _tile(2, 1); _om = _soft(((_OR[..., 0] - _OR[..., 2]) < 88) * 1., 1.2)
def blotch(a, base, n, r, seed):   # another colour where the top coat is gone: in from one low corner, one ragged shape, not a sprinkle. n: high = little of it
    w, h = a.size; m = _fit(_om, w, h, seed % 2); yy, xx = np.mgrid[0:h, 0:w]; far = np.hypot((xx if not seed % 2 else w - xx) / w, (h - yy) / h * .8); m = np.clip(m, 0, 1) * np.clip((2.62 - n * 2.56 - far + (noise(w, h, 24, seed) - .5) * .4) / .06, 0, 1); f = lambda z: Image.fromarray((np.clip(z, 0, 1) * 255).astype(np.uint8))
    a = a.copy(); a.paste(Image.new('RGB', (w, h), '#3a1c22'), (0, 0), f(_soft(m, 1.6) * 1.8)); a.paste(rusty(w, h, base, .4), (0, 0), f(m)); return a
def carved(sheet, c, r, w, h, flip=False, turn=0, ink=None):   # one of the 4 x 4 carved pictures, cut to its own edge, w x h; ink = one colour, as a stencil
    i = Image.open(_ST + 'carved_%s.webp' % sheet).convert('RGBA').crop((c * 384 + 6, r * 384 + 6, c * 384 + 378, r * 384 + 378)); al = i.split()[3]; i = i.crop(al.point(lambda v: 255 if v > 90 else 0).getbbox()); a = np.asarray(i).astype(float); q = a[..., 3:] / 255; a = np.dstack([a[..., :3] * q + np.array([11, 9, 16.]) * (1 - q), a[..., 3]]); i = Image.fromarray(a.astype(np.uint8), 'RGBA')
    if flip: i = i.transpose(Image.FLIP_LEFT_RIGHT)
    if turn: i = i.rotate(turn, expand=True, resample=Image.BICUBIC)
    return i.resize((w, h), Image.LANCZOS)
def put(im, art, x, y, worn=0): # paint it on; worn: 0..1 = how much of the metal's own light and dark goes over it
    b = im.crop((x, y, x + art.width, y + art.height)).convert('RGB'); l = np.asarray(b.convert('L')).astype(float); l = np.clip(l / max(1, np.median(l)), .6, 1.3)[..., None]; a = np.asarray(art).astype(float); a[..., :3] = np.clip(a[..., :3] * (1 + (l - 1) * worn), 0, 255); art = Image.fromarray(a.astype(np.uint8), 'RGBA'); im.paste(art, (x, y), art); return im
