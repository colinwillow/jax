# tools/kit/w1st_sheet.py <framesdir> <outdir>: the street-kit PARTS SHEET contact sheets (day / night, each part labelled with its draws / tris) and the
# REFERENCE strip (crops of Colin's sector01_module_colin.jpg: the street + crosswalk + neon lines, the slab edge + underside, the pad's thrusters).
import sys, json, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
R = json.load(open(os.path.join(src, 'w1stshot.json'))); S = R['sheet']
for mode in ['day', 'night']:
    W, H, cols = 300, 300, 5; rows = (len(S) + cols - 1) // cols
    sh = Image.new('RGB', (W * cols, (H + 24) * rows), (12, 8, 20)); d = ImageDraw.Draw(sh)
    for i, e in enumerate(S):
        im = Image.open(os.path.join(src, 'part_%s_%s.png' % (e['id'], mode))).convert('RGB').resize((W, H))
        x, y = (i % cols) * W, (i // cols) * (H + 24); sh.paste(im, (x, y)); d.text((x + 6, y + H + 5), '%s   %d draws  %d tris%s' % (e['id'], e['draws'], e['tris'], ('  [' + ','.join(e['anim']) + ']') if e['anim'] else ''), fill=(225, 215, 255))
    sh.save(os.path.join(out, 'sheet_%s.jpg' % mode), quality=85)
subs = R.get('subs') or []
for mode in ['day', 'night']:
    if not subs: break
    W, H = 420, 420; sh = Image.new('RGB', (W * len(subs), H + 24), (12, 8, 20)); d = ImageDraw.Draw(sh)
    for i, e in enumerate(subs):
        f = os.path.join(src, 'sub_%s_%s.png' % (e['id'], mode))
        if os.path.exists(f): sh.paste(Image.open(f).convert('RGB').resize((W, H)), (i * W, 0))
        d.text((i * W + 6, H + 5), '%s   %d parts  %d draws  %d tris' % (e['id'], e['parts'], e['draws'], e['tris']), fill=(225, 215, 255))
    sh.save(os.path.join(out, 'subs_%s.jpg' % mode), quality=85)
ref = Image.open(os.path.join(os.path.dirname(__file__), '../../images/reference/world1/sector01_module_colin.jpg')).convert('RGB')
crops = [(980, 760, 1460, 1060), (300, 860, 1000, 1330), (360, 1080, 800, 1440)]
strip = Image.new('RGB', (sum(int((c[2] - c[0]) * 360 / (c[3] - c[1])) for c in crops) + 10 * len(crops), 360), (12, 8, 20)); x = 0
for c in crops: im = ref.crop(c); w = int(im.width * 360 / im.height); strip.paste(im.resize((w, 360)), (x, 0)); x += w + 10
strip.save(os.path.join(out, 'reference_street_edge_thrusters.jpg'), quality=85); print('sheets ok')
