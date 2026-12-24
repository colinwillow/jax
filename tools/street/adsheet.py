#!/usr/bin/env python3
# THE BOARDS' ADS (docs/DOWNTOWN.md): python3 tools/street/adsheet.py   the painted city ads (images/ads/city) + four stills of Colin's square ones -> images/street/boardads.{webp,ktx2}, 1536 x 1024. The places are AD in src/street/boards.js.
import subprocess, os
from PIL import Image, ImageOps
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
out = Image.new('RGB', (1536, 1024), (20, 16, 28))
def P(n, x, y, w, h): out.paste(Image.open(next(p for p in (f'images/reference/ads_city/{n}.webp', f'images/ads/city/{n}.webp') if os.path.exists(p))).convert('RGB').resize((w, h), Image.LANCZOS), (x, y))
P('outside', 0, 0, 1024, 416); P('park', 1040, 0, 480, 576); P('round', 1064, 584, 440, 440); P('nosoap', 0, 424, 448, 224); P('sleepharder', 456, 424, 448, 224); P('taken', 0, 656, 448, 224); P('testdrive', 456, 656, 448, 280)
q = Image.open('images/ads/ads_square.webp').convert('RGB'); c = q.width // 4
for k, i in enumerate([3, 5, 9, 13]): out.paste(q.crop((i % 4 * c, i // 4 * c, i % 4 * c + c, i // 4 * c + c)).resize((136, 136), Image.LANCZOS), (912, 424 + k * 144))
out.resize((768, 512), Image.LANCZOS).save('images/street/boardads.webp', quality=86, method=6); ImageOps.flip(out).save('/tmp/bads.png')
subprocess.run(['node', 'tools/decals/encode.mjs', '/tmp/bads.png', 'images/street/boardads.ktx2'], check=True)
