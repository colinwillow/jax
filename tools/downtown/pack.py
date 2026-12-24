#!/usr/bin/env python3
# DOWNTOWN'S MURAL SHEET: python3 tools/downtown/pack.py   (cd tools && npm i first). Masters: images/reference/bigpush/downtown/murals/<name>.webp > images/downtown/murals.ktx2 (2048, mips, ~5.6 MB on the card) + murals.webp (1024, the fallback)
# CELLS: name: [x, y, w, h] in the 2048 sheet; the same numbers stand in src/12zzzz_downtown.js (DTN.cell). An empty cell stays dark violet.
import os, subprocess, sys
from PIL import Image, ImageOps
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); os.chdir(R)
CELLS = {'slurp': [0, 0, 1536, 1024], 'cat': [0, 1024, 683, 1024], 'skull': [683, 1024, 683, 455], 'eye': [683, 1479, 683, 455], 'noodle': [1366, 1024, 682, 1024], 'fist': [1536, 0, 512, 1024]}
SQUEEZE = {'fist'}  # the whole picture in a narrower cell; the wall stretches it back
S = Image.new('RGB', (2048, 2048), (38, 24, 52)); D = 'images/reference/bigpush/downtown/murals/'
for n, (x, y, w, h) in CELLS.items():
    I = Image.open(D + n + '.webp').convert('RGB'); S.paste(I.resize((w, h), Image.LANCZOS) if n in SQUEEZE else ImageOps.fit(I, (w, h), Image.LANCZOS), (x, y))
tmp = sys.argv[1] if len(sys.argv) > 1 else '/tmp/murals_2048.png'; S.save(tmp); S.resize((1024, 1024), Image.LANCZOS).save('images/downtown/murals.webp', quality=86, method=6)
subprocess.run(['node', 'tools/decals/encode.mjs', tmp, 'images/downtown/murals.ktx2'], check=True)
