#!/usr/bin/env python3
# One contact sheet for a super: tools/supers_sheet.py <shots dir> <design picture> <out.webp> <row1 shots> <row2 shots> ... (each row = comma list of names, or the word PICTURE)
import sys, os
from PIL import Image
d, pic, out, rows = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
W, G = 1800, 6
def load(n):
    i = Image.open(pic if n == 'PICTURE' else f'{d}/{n}.png').convert('RGB')
    if n != 'PICTURE':  # the tube's black rim goes
        w, h = i.size; i = i.crop((int(w * .02), int(h * .02), int(w * .98), int(h * .97)))
    return i
bands = []
for r in rows:
    L = [load(n) for n in r.split(',') if n == 'PICTURE' or os.path.exists(f'{d}/{n}.png')]
    h = (W - G * (len(L) - 1)) / sum(i.width / i.height for i in L); h = int(min(h, 620)); x = 0; b = Image.new('RGB', (W, h), (12, 6, 18))
    for i in L: i = i.resize((int(i.width * h / i.height), h)); b.paste(i, (x, 0)); x += i.width + G
    bands.append(b)
S = Image.new('RGB', (W, sum(b.height for b in bands) + G * (len(bands) - 1)), (12, 6, 18)); y = 0
for b in bands: S.paste(b, (0, y)); y += b.height + G
S.save(out, quality=82, method=6)
