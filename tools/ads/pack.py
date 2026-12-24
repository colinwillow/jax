#!/usr/bin/env python3
"""python3 tools/ads/pack.py : every painted master (images/reference/ads_city/<name>.webp) of ads.json -> images/ads/city/<name>.webp at the size it has in the game, and the table CTAD.at in src/12zzzz_cityads.js
(which cell of which place it covers). An ad without a master is left out: the old board stays. "crop": [x, y, w, h] in parts of the master trims it."""
import json, os, re
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); D = R + '/images/reference/ads_city/'; O = R + '/images/ads/city/'; os.makedirs(O, exist_ok=True); at = {}; kb = 0
for n, a in json.load(open(D + 'ads.json')).items():
    if not os.path.exists(D + n + '.webp'): continue
    m = Image.open(D + n + '.webp').convert('RGB'); x, y, w, h = a.get('crop', [0, 0, 1, 1]); m = m.crop([round(v) for v in (x * m.width, y * m.height, (x + w) * m.width, (y + h) * m.height)]); W, H = a['px']
    k = W / H; w, h = min(m.width, m.height * k), min(m.height, m.width / k); l, t = (m.width - w) / 2, (m.height - h) / 2; m.crop((round(l), round(t), round(l + w), round(t + h))).resize((W, H), Image.LANCZOS).save(O + n + '.webp', quality=88, method=6); kb += os.path.getsize(O + n + '.webp') / 1024
    for c in a.get('at', []): at[c] = [n, W, H]
f = R + '/src/12zzzz_cityads.js'; s = open(f).read(); s, k = re.subn(r'/\*AT\*/.*?/\*TA\*/', lambda m: '/*AT*/' + json.dumps(at, separators=(',', ':')) + '/*TA*/', s, flags=re.S); assert k == 1; open(f, 'w').write(s); print(len(at), 'boards', round(kb), 'KB')
