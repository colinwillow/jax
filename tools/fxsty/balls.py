# THE BLAST BALLS' SKIN (src/12zzzj_ballfx.js, docs/FX_STYLES.md 8): two painted 4 x 4 sheets (images/reference/fx_stylized/balls_a/b.webp: black, magenta, lime, white) -> images/fxsty/balls.webp, 1024 x 512, 8 cells of 256, one a style.
# R = value (0 ink, .6 the colour, 1 white), G = first / second colour, B = the burnt twin's grey, A = the burnt twin's glowing edge.   python3 tools/fxsty/balls.py && node tools/fxpack.mjs balls
import os, numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'images')
S = {k: Image.open(f'{R}/reference/fx_stylized/balls_{k}.webp').convert('RGB') for k in 'ab'}
PICK = 'babbabaa'   # spray ink paper glitch ember chrome junk saw: the better of the two
def cell(im, i):
    s = im.width / 4; x, y = (i % 4) * s, (i // 4) * s; t = s * .025
    return np.asarray(im.crop((x + t, y + t, x + s - t, y + s - t)).resize((256, 256), Image.LANCZOS)).astype(float) / 255
out = np.zeros((512, 1024, 4))
for i, k in enumerate(PICK):
    a, b = cell(S[k], i), cell(S[k], i + 8); mx, mn = a.max(2), a.min(2)
    v = .6 * mx + .4 * mn; g = np.clip((a[..., 1] - a[..., 0]) * 1.6 + .5, 0, 1) * (mx > .12)
    grey = np.clip(b.min(2) * 3.2, 0, 1); e = np.clip((b.max(2) - b.min(2)) * 1.25, 0, 1)
    y, x = (i // 4) * 256, (i % 4) * 256; out[y:y + 256, x:x + 256] = np.dstack([v, g, grey, e])
Image.fromarray((out * 255 + .5).astype('uint8'), 'RGBA').save(f'{R}/fxsty/balls.webp', lossless=True, exact=True)
