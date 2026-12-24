#!/usr/bin/env python3
# THE BOARDS' ADS (docs/DOWNTOWN.md): python3 tools/street/adsheet.py   the painted city ads (images/ads/city) + four stills of Colin's square ones -> images/street/boardads.{webp,ktx2}, 1536 x 1024. The places are AD in src/street/boards.js.
import subprocess, os
from PIL import Image, ImageOps
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
out = Image.new('RGB', (1536, 1024), (20, 16, 28)); P = lambda n, x, y: out.paste(Image.open(f'images/ads/city/{n}.webp').convert('RGB'), (x, y))
P('outside', 0, 0); P('park', 1040, 0); P('nosoap', 0, 424); P('swim', 1016, 584)
q = Image.open('images/ads/ads_square.webp').convert('RGB'); c = q.width // 4
for k, i in enumerate([3, 5, 9, 13]): out.paste(q.crop((i % 4 * c, i // 4 * c, i % 4 * c + c, i // 4 * c + c)).resize((204, 204), Image.LANCZOS), (k * 208, 816))
out.resize((768, 512), Image.LANCZOS).save('images/street/boardads.webp', quality=86, method=6); ImageOps.flip(out).save('/tmp/bads.png')
subprocess.run(['node', 'tools/decals/encode.mjs', '/tmp/bads.png', 'images/street/boardads.ktx2'], check=True)
