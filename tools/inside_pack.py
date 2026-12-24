# THE PAINTED SHEETS OF THE BUILDINGS (docs/INSIDE.md): python3 tools/inside_pack.py [arcade ...]   -> textures/inside/<id>.webp, 2048 x 1024, 8 x 4 cells.
# A building's art is a list of (master, columns of the master, cell, part of the cell x0 y0 x1 y1). Swap a picture = change its line here, run, done: no code of the building changes.
import sys, os, numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); M = R + '/images/reference/style_guide/sheets/'; B = R + '/images/reference/bigpush/inside/'
CL, CI, NO, A2, LA, TU, AP, MU, ST = B + 'club_sheet.webp', B + 'cinema_sheet.webp', B + 'noodles_sheet.webp', B + 'arcade_sheet.webp', B + 'laundry_sheet.webp', B + 'tubes_sheet.webp', M + 'arcade_painted.webp', M + 'murals_our_world.webp', M + 'street_our_world.webp'
CC, CK, CT, SF = M + 'carved_critters.webp', M + 'carved_icons.webp', M + 'carved_tags.webp', M + 'surfaces_painted.webp'   # Colin's street art: carved, no people, no robots
# ('on', sheet, columns, cell, colour of the board, size): a carved picture on a painted board (where the old picture filled its cell). ('in', the cell it lies in, sheet, columns, cell, x, y, size[, a board (x0, y0, x1, y1) painted over first])
SHEETS = { 'kilo': (lambda K, C: [(K, 4, 0, 'big'), None, (K, 4, 2, 'big'), None, (K, 4, 1, 'big'), None, (K, 4, 3, 0, 0, .56, .56), (K, 4, 7),
  None, None, None, None, None, None, (K, 4, 11), (K, 4, 12),
  (K, 4, 6, 'big'), None, (K, 4, 4, 'big'), None, (K, 4, 8), (K, 4, 9), (K, 4, 10), (K, 4, 13),
  None, None, None, None, (K, 4, 5), ('in', (K, 4, 14), CC, 4, 8, .25, .81, .34), (K, 4, 15), (C, 4, 6)])(B + 'kilo_sheet.webp', B + 'chop_sheet.webp'),
  'arcade': [
  ('on', CC, 4, 0, (60, 104, 112)), ('on', CK, 4, 4, (92, 52, 104)), ('on', CC, 4, 14, (110, 44, 84)), ('on', CK, 4, 5, (54, 48, 96)), (AP, 4, 4, .12, .12, .88, .84), (AP, 4, 5, .12, .12, .88, .84), 'sprites', (AP, 4, 7, .12, .12, .88, .84),
  *[(A2, 4, i) for i in range(4, 8)], (AP, 4, 8), (AP, 4, 9), (ST, 4, 11), (AP, 4, 12, .02, .14, .98, .74),
  *[(A2, 4, i) for i in range(8, 12)], (AP, 4, 13, .10, .05, .90, .97), (CC, 4, 1), (CK, 4, 9), (CK, 4, 3),
  *[(A2, 4, i) for i in range(12, 15)], ('on', CC, 4, 13, (52, 50, 104)), (ST, 4, 9), (ST, 4, 10), (ST, 4, 14), (CC, 4, 7)],
 'laundry': [(LA, 4, 0), (LA, 4, 1), ('in', (LA, 4, 2), CK, 4, 11, .5, .5, .62), *[(LA, 4, i) for i in range(3, 11)], ('in', (LA, 4, 11), CK, 4, 0, .5, .70, .56, (.07, .47, .93, .94)), ('on', CC, 4, 10, (92, 52, 104)), ('on', CC, 4, 8, (50, 100, 104)), ('on', CK, 4, 15, (112, 46, 84)), (LA, 4, 15),
  (ST, 4, 8), (ST, 4, 14), (CC, 4, 11), (CC, 4, 12), (MU, 3, 6), (ST, 4, 12), (LA, 4, 1, 'big'), None, (ST, 4, 9), (CT, 4, 10), (CK, 4, 8), None, (B + 'laundry_pile.webp', 0, 0, 'wide')],
 'chop': [(B + 'chop_car.webp', 0, 0, 'wide'), None, *[(B + 'chop_sheet.webp', 4, i) for i in range(2, 16)], (ST, 4, 11), (ST, 4, 1), (ST, 4, 14), (MU, 3, 5), (ST, 4, 8), (ST, 4, 13), (MU, 3, 6), (ST, 4, 5)],
 'cinema': [*[(CI, 4, i) if i != 8 else (NO, 4, 6) for i in range(16)], (CI, 4, 9, .07, .12, .93, .55, 'wide'), None, (CI, 4, 4, .06, .22, .96, .67, 'wide'), None, (CI, 4, 6, .02, .10, .98, .58, 'wide'), None, (MU, 3, 8, .02, .24, .98, .72, 'wide'), None,
  (ST, 4, 8), (ST, 4, 14), (ST, 4, 5), (MU, 3, 5), (NO, 4, 2), (CI, 4, 11, .05, .52, .92, .92)],
 'noodles': [(NO, 4, 1), (NO, 4, 3), (NO, 4, 11), (NO, 4, 2), (NO, 4, 0, .27, .34, .80, .80), (NO, 4, 10), (NO, 4, 7), (NO, 4, 5), (NO, 4, 6), (NO, 4, 9), (NO, 4, 4), (B + 'chop_sheet.webp', 4, 15), (M + 'surfaces_painted.webp', 4, 12), (NO, 4, 12), (ST, 4, 8), (ST, 4, 14),
  (ST, 4, 5), (ST, 4, 2), (B + 'diner_sheet.webp', 4, 11), (NO, 4, 9), (B + 'clinic_sheet.webp', 4, 7), (NO, 4, 14), (NO, 4, 15), (NO, 4, 8)],
 'club': [(CL, 4, 15), (CL, 4, 11), (CL, 4, 3), (CL, 4, 1), (CL, 4, 10), (CL, 4, 9), (MU, 3, 5), (CL, 4, 6),
  (A2, 4, 14), (A2, 4, 13), (A2, 4, 12), (TU, 4, 15), (B + 'chop_sheet.webp', 4, 15), (CL, 4, 5), (CL, 4, 7), (CL, 4, 4),
  (B + 'club_tile.webp', 1, 0), (AP, 4, 8), (AP, 4, 15), (B + 'chop_sheet.webp', 4, 9), (ST, 4, 8), (ST, 4, 14), (M + 'surfaces_painted.webp', 4, 11)],
 'hub2': [(MU, 3, 8, 'big'), None, (ST, 4, 12, 'big'), None, (M + 'carved_critters.webp', 4, 0, 'big'), None, (MU, 3, 3, 'big'), None, *[None] * 8,
  *[(R + '/images/modes/' + m + '.webp', 1, 0, .22, 0, .78, .5625) for m in ('story', 'alley', 'arena', 'roads', 'cube', 'territory')], (B + 'chop_sheet.webp', 4, 10), (ST, 4, 14),
  (B + 'chop_sheet.webp', 4, 11), (B + 'chop_sheet.webp', 4, 7), (ST, 4, 13), (ST, 4, 8), (ST, 4, 11), (ST, 4, 15), (B + 'chop_sheet.webp', 4, 12), (B + 'chop_sheet.webp', 4, 6)],
 'clinic': [*[(B + 'clinic_sheet.webp', 4, i) if i != 10 else (B + 'clinic_floor.webp', 1, 0) for i in range(16)], (ST, 4, 12), (ST, 4, 13), (ST, 4, 8)],
 'diner': [*[(B + 'diner_sheet.webp', 4, i) for i in range(4)], (B + 'diner_city.webp', 0, 0, 'wide'), None, *[(B + 'diner_sheet.webp', 4, i) for i in range(6, 16)], (ST, 4, 11), (ST, 4, 14), (ST, 4, 12), (MU, 3, 6), (ST, 4, 8), (ST, 4, 5)],
 'tubes': [*[(TU, 4, i) for i in range(16)], (ST, 4, 8), (ST, 4, 14), (ST, 4, 11), (MU, 3, 5), (MU, 3, 6), (ST, 4, 12), (ST, 4, 1), (ST, 4, 13), (ST, 4, 6), (ST, 4, 5)] }
def cut(f, n, i, x0=0, y0=0, x1=1, y1=1):
    im = Image.open(f); im = im.convert('RGBA'); c = im.width / n; x, y = i % n * c, i // n * c; t = .018
    if (x0, y0, x1, y1) == (0, 0, 1, 1): x0 = y0 = t; x1 = y1 = 1 - t
    return im.crop([round(v) for v in (x + x0 * c, y + y0 * c, x + x1 * c, y + y1 * c)])
def bleed(q):   # the colour of the paint runs out under the clear part: no halo
    a = np.asarray(q).astype(float); al = a[..., 3:] / 255; al = np.where(al > .12, al, 0); w = al.copy(); c = a[..., :3] * w
    for r in (2, 4, 8, 16, 40):
        bw = np.asarray(Image.fromarray((np.clip(w[..., 0], 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))) / 255.; bc = np.dstack([np.asarray(Image.fromarray(np.clip(c[..., k], 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))) for k in range(3)]).astype(float)
        m = (w[..., 0] < .02) & (bw > .02); c[m] = bc[m] / bw[m][:, None]; w[m] = 1
    d = np.where(al > .5, a[..., :3], np.where(w > .01, c / np.maximum(w, .01), 0)); return Image.fromarray(np.dstack([np.clip(d, 0, 255), al * 255]).astype('uint8'), 'RGBA')
def board(col, seed):   # painted plaster in one colour, darker at the rim
    g = np.asarray(cut(SF, 4, seed % 4).convert('L').resize((256, 256), Image.LANCZOS)).astype(float); g = (g - g.mean()) / (g.std() + 1); y, x = np.mgrid[0:256, 0:256] / 255. - .5; k = np.clip(.62 + g * .13 - (np.maximum(abs(x), abs(y)) * 2) ** 6 * .35, .1, 1.1)
    return Image.fromarray(np.dstack([np.clip(k * c, 0, 255) for c in col] + [np.full((256, 256), 255.)]).astype('uint8'), 'RGBA')
def put(a, q, x, y, s): q = q.resize((round(256 * s),) * 2, Image.LANCZOS); a.alpha_composite(q, (round(x * 256 - q.width / 2), round(y * 256 - q.height / 2))); return a
for n in sys.argv[1:] or SHEETS:
    out = Image.new('RGBA', (2048, 1024))
    for i, s in enumerate(SHEETS[n]):
        if s is None: continue
        if s[-1] == 'wide' and s[1]: out.paste(cut(*s[:-1]).resize((512, 256), Image.LANCZOS), (i % 8 * 256, i // 8 * 256)); continue   # the same, a part of a sheet
        if s[-1] == 'wide': im = Image.open(s[0]).convert('RGBA'); h = im.width // 2; t = (im.height - h) // 2; out.paste(im.crop((0, t, im.width, t + h)).resize((512, 256), Image.LANCZOS), (i % 8 * 256, i // 8 * 256)); continue   # two cells side by side
        if s[-1] == 'big': out.paste(cut(*s[:3]).resize((512, 512), Image.LANCZOS), (i % 8 * 256, i // 8 * 256)); continue   # two cells wide and high: what stands large
        if s == 'sprites':   # the working machine's own pictures, cut from the painted screen: a heart, a bomb, a ship, its glass
            im = Image.open(AP).convert('RGBA'); q = Image.new('RGBA', (256, 256))
            for k, b in enumerate([(912, 452, 1008, 548), (822, 490, 888, 590), (916, 626, 1002, 704), (800, 604, 900, 680)]): q.paste(im.crop(b).resize((128, 128), Image.LANCZOS), (k % 2 * 128, k // 2 * 128))
        elif s[0] == 'on': q = put(board(s[4], i), cut(*s[1:4]), .5, .5, s[5] if len(s) > 5 else .94)
        elif s[0] == 'in':
            q = cut(*s[1]).resize((256, 256), Image.LANCZOS)
            if len(s) > 8: b = [round(v * 256) for v in s[8]]; q.paste(board((226, 158, 52), 1).crop((40, 40, 40 + b[2] - b[0], 40 + b[3] - b[1])), b[:2])
            q = put(q, cut(*s[2:5]), *s[5:8])
        else: q = cut(*s).resize((256, 256), Image.LANCZOS); q = bleed(q) if np.asarray(q)[..., 3].min() < 200 else q
        out.paste(q, (i % 8 * 256, i // 8 * 256))
    if n == 'arcade': out.crop((1536, 0, 1792, 256)).save(f'{R}/textures/inside/arcade_spr.webp', quality=90, exact=True)   # the live game cuts its things from this one
    f = f'{R}/textures/inside/{n}.webp'; out.save(f, quality=86, exact=True); print(f, os.path.getsize(f) // 1024, 'KB')
