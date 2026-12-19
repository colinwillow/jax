#!/usr/bin/env python3
# tools/w1ck_sheet.py SHEET.json ROOT -- the cube kit's PARTS SHEET contact sheets (tools/w1ckshot.mjs): every part's close-up in a grid, labelled with its
# draws / tris, the reference crop (the cube from images/reference/world1/sector01_module_colin.jpg) in the first cell. Day + night.
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
J = json.load(open(sys.argv[1])); ROOT = sys.argv[2]
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22); F2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18)
except Exception: F = F2 = ImageFont.load_default()
CW, CH, COLS = 560, 330, 4
ref = Image.open(os.path.join(ROOT, 'images/reference/world1/sector01_module_colin.jpg')).crop((620, 60, 1010, 580))
for key, name in (('d', 'day'), ('n', 'night')):
    cells = [('REFERENCE (his concept)', '', ref)]
    for i, P in enumerate(J['parts']):
        f = J['shots'].get(str(i), {}).get(key)
        if f and os.path.exists(f): cells.append((P['label'], f"{P['draws']} draws  {P['tris']} tris", Image.open(f)))
    rows = (len(cells) + COLS - 1) // COLS; S = Image.new('RGB', (CW * COLS, CH * rows), (10, 8, 16)); D = ImageDraw.Draw(S)
    for k, (lab, st, im) in enumerate(cells):
        x, y = (k % COLS) * CW, (k // COLS) * CH; im = im.copy(); im.thumbnail((CW - 8, CH - 8)); S.paste(im, (x + (CW - im.width) // 2, y + (CH - im.height) // 2))
        D.rectangle((x + 4, y + 4, x + 4 + 12 * len(lab) + 16, y + 34), fill=(0, 0, 0)); D.text((x + 10, y + 8), lab, fill=(255, 180, 235), font=F)
        if st: D.rectangle((x + 4, y + CH - 32, x + 220, y + CH - 6), fill=(0, 0, 0)); D.text((x + 10, y + CH - 30), st, fill=(190, 240, 255), font=F2)
    out = os.path.join(ROOT, f"images/feedback/{J.get('prefix', 'w1ck_parts')}_{name}.jpg"); S.save(out, quality=84); print('sheet', out, S.size)
