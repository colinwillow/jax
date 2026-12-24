# tools/hud_painted.py -- the health frame and the map frame in the kit's painted style (docs/UI_KIT.md): python3 tools/hud_painted.py -> images/ui/hud_*_p.webp, map_expand_btn_p.webp
# Same outline, same windows, same size as the gunmetal set (*_n.webp): only the paint. The metal's shading becomes three flat tones, the lights lose their glow, one end is pink, dots in the pink's shade.
import numpy as np
from PIL import Image, ImageFilter
INK, DEEP, MID, LILAC = [np.array(c, float) for c in ((16, 8, 32), (44, 30, 78), (122, 102, 196), (206, 194, 255))]
PINK, PINKD, CYAN, LIME, GOLD = [np.array(c, float) for c in ((255, 47, 208), (150, 18, 124), (25, 238, 248), (174, 240, 32), (255, 200, 40))]
# where the metal is pink, in parts of the picture: x0 y0 x1 y1
WHERE = {'hud_bars_slant': [(0, 0, .115, .36), (.44, .76, .70, 1)], 'hud_bars_square': [(0, 0, .13, .36), (.80, .72, 1, 1)], 'hud_bars_strip': [(0, 0, .10, 1), (.95, 0, 1, 1)], 'hud_top_closed': [(0, 0, .075, .42), (.93, 0, 1, 1)], 'hud_top_open': [(0, 0, .075, .34), (.93, .5, 1, 1)],
         'hud_wide_map': [(0, 0, .27, .30), (.34, .88, .66, 1), (.80, .66, 1, 1)], 'map_expand_btn': [(0, 0, .36, .36)]}
def paint(name):
    im = Image.open(f'images/ui/{name}_n.webp').convert('RGBA'); w, h = im.size; k = 2; a = np.asarray(im.resize((w * k, h * k), Image.LANCZOS).filter(ImageFilter.MedianFilter(5)), float)
    c, al = a[..., :3], a[..., 3]; mx, mn = c.max(2), c.min(2); sat = (mx - mn) / np.maximum(mx, 1); r, g, b = c[..., 0], c[..., 1], c[..., 2]; yy, xx = np.mgrid[0:h * k, 0:w * k]
    o = np.empty_like(c); o[:] = INK; o[mx > 52] = DEEP; o[mx > 84] = MID; o[mx > 138] = LILAC
    pk = np.zeros(mx.shape, bool)
    for x0, y0, x1, y1 in WHERE[name]: pk |= (xx > x0 * w * k) & (xx < x1 * w * k) & (yy > y0 * h * k) & (yy < y1 * h * k)
    if name == 'hud_wide_map': pk &= ~((xx > .105 * w * k) & (xx < .30 * w * k) & (yy > .085 * h * k) & (yy < .34 * h * k))   # the EXPAND badge stays as it is
    col = (sat > .42) & (mx > 105); near = np.asarray(Image.fromarray(((col & (b > r)) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(17))) > 0; pk &= ~(col | near); s = max(8, round(w * k / 130)); dots = ((xx % s - s / 2) ** 2 + (yy % s - s / 2) ** 2) < (s * .27) ** 2
    o[pk & (mx > 72)] = PINKD; o[pk & (mx > 72) & (mx <= 112) & dots] = PINK; o[pk & (mx > 112)] = PINK
    white = (sat < .16) & (mx > 226); o[white & ~pk] = (240, 236, 255)
    strong = col & (mx > 178); o[col] = INK; o[strong & (b > g * .8) & (b > r)] = CYAN; o[strong & (g > r) & (g > b * 1.5)] = LIME; o[strong & (r >= g) & (r > b * 1.5)] = GOLD
    hot = (mx > 215) & (sat <= .42) & (np.asarray(Image.fromarray(((strong & (b > r)) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0); o[hot] = (214, 255, 255)
    out = np.dstack([o, al]).clip(0, 255).astype('uint8'); p = Image.fromarray(out).convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'); p.save(f'images/ui/{name}_p.webp', quality=86, method=6); return p
if __name__ == '__main__':
    for n in WHERE: paint(n)
