# tools/w1ksheet.py -- `python3 tools/w1ksheet.py <shotdir> <out.webp> <shot json line file> [ref crop png]`: the core tower's PARTS SHEET as one labelled picture.
# Row 0: his reference crop | the shelf by day | the shelf by night. Then one cell per part: day | night side by side, labelled with its draws / tris
# (full detail + the far LOD) from tools/w1kpartsshot.mjs's JSON. Labels are drawn on the contact sheet only (nothing in the game).
import sys, json, glob, os
from PIL import Image, ImageDraw, ImageFont
d, out, js = sys.argv[1], sys.argv[2], sys.argv[3]; ref = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] != '-' else None; pre = sys.argv[5] if len(sys.argv) > 5 else 'w1kpart'
R = None
for line in open(js):
    line = line.strip()
    if line.startswith('{"items"'): R = json.loads(line)
cost = {i['name']: i for i in R['items']}
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except Exception: F = ImageFont.load_default()
CW, CH = 360, 270
def cell(p): return Image.open(p).convert('RGB').resize((CW, CH))
parts = sorted({os.path.basename(f).rsplit('_', 1)[0] for f in glob.glob(os.path.join(d, pre + '_*_day.png'))})
cols = 2; rows = (len(parts) + cols - 1) // cols; seq = sorted(glob.glob(os.path.join(d, pre + '_door_seq*.png')))
W = CW * 2 * cols + 10 * (cols - 1); top = CH + 30; H = top + rows * (CH + 28) + ((CH // 2 + 34) if seq else 0)
S = Image.new('RGB', (W, H), (14, 10, 20)); D = ImageDraw.Draw(S)
x = 0
if ref:
    r = Image.open(ref).convert('RGB'); r = r.resize((int(r.width * CH / r.height), CH)); S.paste(r, (0, 0)); D.text((6, CH + 6), 'REFERENCE', fill=(255, 150, 220), font=F); x = r.width + 10
for tag in ('day', 'night'):
    f = os.path.join(d, pre + 's_shelf_' + tag + '.png')
    if os.path.exists(f): S.paste(cell(f), (x, 0)); D.text((x + 6, CH + 6), 'THE SHELF, ' + tag.upper() + ((' (dead)' if tag == 'day' else ' (powered)') if pre == 'w1kpart' else (' (dead)' if tag == 'day' else ' (open)')), fill=(255, 150, 220), font=F); x += CW + 10
for k, pn in enumerate(parts):
    cx = (k % cols) * (CW * 2 + 10); cy = top + (k // cols) * (CH + 28)
    for j, tag in enumerate(('day', 'night')):
        f = os.path.join(d, pn + '_' + tag + '.png')
        if os.path.exists(f): S.paste(cell(f), (cx + j * CW, cy))
    nm = pn.split('_', 2)[2]; key = next((n for n in cost if n.replace(' ', '').replace('(', '').replace(')', '') == nm), nm); c = cost.get(key)
    lab = f'{int(pn.split("_")[1]) + 1}. {key.upper()}' + (f'   full {c["full"]["draws"]} draws / {c["full"]["tris"]} tris   far LOD {c["far"]["tris"]} tris' if c else '')
    D.text((cx + 6, cy + CH + 5), lab, fill=(150, 240, 255), font=F)
if seq:
    y = top + rows * (CH + 28); w = W // len(seq)
    for i, f in enumerate(seq):
        im = Image.open(f).convert('RGB'); im = im.resize((w, int(w * im.height / im.width))).crop((0, int(w * im.height / im.width) // 4, w, int(w * im.height / im.width) // 4 + CH // 2)); S.paste(im, (i * w, y))
    D.text((6, y + CH // 2 + 6), 'THE DOOR OPENING (night): shut -> bolts retract -> leaves part (3 s) -> open', fill=(255, 150, 220), font=F)
S.save(out, quality=82); print(out, S.size)
