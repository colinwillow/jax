# tools/menuicons.py -- the menus' icons, cut from the CARVED sheets Colin picked (docs/PAINTED_STYLE.md): python3 tools/menuicons.py -> images/ui/menu/kit/icons.webp (4 x 6 cells of 112) in the order of KEYS
import sys; sys.argv = ['x']; import importlib.util, numpy as np
from PIL import Image
src = open('tools/outfits/decals_carved.py').read().split('\nS = ')[0]; exec(src)
KEYS = {'play': ('tags', 4), 'globe': ('icons', 7), 'skull': ('icons', 0), 'user': ('icons', 10), 'gear': ('tags', 15), 'lock': ('icons', 5), 'link': ('critters', 3), 'door': ('tags', 7), 'plus': ('icons', 12), 'team': ('icons', 6), 'flask': ('icons', 1), 'shirt': ('critters', 10), 'out': ('tags', 6), 'bolt': ('icons', 13), 'map': ('tags', 12), 'up': ('tags', 5), 'again': ('tags', 2), 'pad': ('critters', 9), 'snd': ('icons', 9), 'hub': ('tags', 8), 'title': ('critters', 13), 'menu': ('tags', 11), 'hero': ('critters', 0), 'list': ('critters', 6)}
S = {k: shapes(k) for k in {p[0] for p in KEYS.values()}}; out = Image.new('RGBA', (448, 672))
for i, (k, c) in enumerate(KEYS.values()):
    im, own = S[k]; px = np.asarray(im).copy(); px[own != c] = 0; p = Image.fromarray(px); p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()); s = 106 / max(p.size)
    p = p.convert('RGBa').resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS).convert('RGBA'); out.paste(p, (i % 4 * 112 + (112 - p.width) // 2, i // 4 * 112 + (112 - p.height) // 2))
out.save('images/ui/menu/kit/icons.webp', quality=80, method=6); print(' '.join(KEYS))
