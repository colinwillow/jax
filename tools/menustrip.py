#!/usr/bin/env python3
"""Packs the frames of tools/menustrip.mjs into the PLAY cards' film strips: python3 tools/menustrip.py rawdir  -> images/modes/strip/<id>.webp (14 frames of 320x180 side by side, docs/MENU_FLOW.md)"""
import sys, os, glob
from PIL import Image
raw = sys.argv[1]; os.makedirs('images/modes/strip', exist_ok=True); W, H, N = 320, 180, 14
for d in sorted(os.listdir(raw)):
    fs = sorted(glob.glob(os.path.join(raw, d, '*.png')))[:N]
    if len(fs) < N: print(d, 'only', len(fs), 'frames: skipped'); continue
    s = Image.new('RGB', (W * N, H))
    for i, f in enumerate(fs):
        im = Image.open(f).convert('RGB'); w, h = im.size; k = min(w / W, h / H); cw, ch = W * k, H * k
        s.paste(im.crop((round((w - cw) / 2), round((h - ch) / 2), round((w + cw) / 2), round((h + ch) / 2))).resize((W, H), Image.LANCZOS), (i * W, 0))
    o = f'images/modes/strip/{d}.webp'; s.save(o, quality=70, method=6); print(o, os.path.getsize(o))
