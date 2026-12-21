# paste Colin's racetrack sheet tiles next to our frames: python3 tools/rdside.py <framesdir> -> side_<frame>.jpg (his left, ours right)
import sys, os
from PIL import Image
d = sys.argv[1]; R = os.path.join(os.path.dirname(__file__), '..', 'images', 'reference', 'roads', 'racetrack_01')
def tile(sheet, row, col):   # his sheets: 4 x 3 tiles of 480 x ~220 on a 1920 x 810 sheet
    im = Image.open(os.path.join(R, 'sheet_%02d.jpg' % sheet)); y0 = [25, 296, 567][row]; return im.crop((col * 480, y0, col * 480 + 480, y0 + 218))
pairs = { 'hi_hairpin': (1, 2, 1), 'hi_sweeper': (5, 0, 2), 'hi_chicane': (1, 0, 0), 'hi_overpass': (4, 1, 2), 'start_vehicles': (5, 0, 3), 'chase_start': (6, 0, 0), 'hi_paint': (5, 0, 3) }
for name, (s, r, c) in pairs.items():
    f = os.path.join(d, name + '.png')
    if not os.path.exists(f): continue
    ours = Image.open(f).convert('RGB').resize((960, 440)); his = tile(s, r, c).resize((960, 440))
    out = Image.new('RGB', (1920, 440)); out.paste(his, (0, 0)); out.paste(ours, (960, 0)); out.save(os.path.join(d, 'side_' + name + '.jpg'), quality=84)
print('ok')
