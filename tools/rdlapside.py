# his LAP STUDY 02 plan next to our top-down: python3 tools/rdlapside.py <framesdir> -> side_top.jpg; + a contact sheet of the sections (sections.jpg)
import sys, os, glob
from PIL import Image, ImageDraw
d = sys.argv[1]; R = os.path.join(os.path.dirname(__file__), '..', 'images', 'reference', 'roads', 'lap_study_02_colin.webp')
plan = Image.open(R).convert('RGB'); ours = Image.open(os.path.join(d, 'top.png')).convert('RGB'); H = 620
p2 = plan.resize((int(plan.width * H / plan.height), H)); o2 = ours.resize((int(ours.width * H / ours.height), H))
out = Image.new('RGB', (p2.width + o2.width, H)); out.paste(p2, (0, 0)); out.paste(o2, (p2.width, 0)); out.save(os.path.join(d, 'side_top.jpg'), quality=84)
names = ['01 PIT STRAIGHT', '02 BRIDGE', '03 SWITCHBACKS', '04 TIRE-LINED MUD', '05 UPPER DECK', '06 UNDERPASS', '07 LOWER DIRT BEND', '08 LAGOON JUMPS', '09 DRIFT RING', '10 RAIL RETURN']
fs = sorted(glob.glob(os.path.join(d, 'sec*.png'))) + [os.path.join(d, 'chase_pit.png')]; tw, th = 640, 296; cols = 3; rows = (len(fs) + cols - 1) // cols
sheet = Image.new('RGB', (tw * cols, th * rows), (20, 20, 24)); dr = ImageDraw.Draw(sheet)
for k, f in enumerate(fs):
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGB').resize((tw, th)); x, y = (k % cols) * tw, (k // cols) * th; sheet.paste(im, (x, y)); b = os.path.basename(f)[:-4]
    lab = names[int(b[3:5]) - 1] if b.startswith('sec') else 'CHASE CAM: PIT STRAIGHT'; dr.rectangle([x, y, x + 8 * len(lab) + 10, y + 18], fill=(0, 0, 0)); dr.text((x + 5, y + 3), lab, fill=(255, 255, 255))
sheet.save(os.path.join(d, 'sections.jpg'), quality=82); print('ok')
