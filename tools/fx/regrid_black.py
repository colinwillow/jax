# Re-cut a hand-made FX sheet drawn on BLACK (no alpha: drawn ADDITIVE in the game) whose frames sit on uneven gaps into a clean grid of 256 px cells:
# each frame cut at the darkest bands between frames (found in the LUMINANCE), scaled by ONE shared factor, aligned in its cell (centre, or bottom-centre
# for something that stands on the ground) with a pad, so no frame bleeds into a neighbour under bilinear / mips. The black stays black.
#   python3 tools/fx/regrid_black.py src.webp out.webp COLS ROWS [centre|bottom]     (the regrid_sheet.py cut, for sheets on black)
import sys, numpy as np
from PIL import Image
src, out, NC, NR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); ALIGN = sys.argv[5] if len(sys.argv) > 5 else 'centre'; CELL, PAD = 256, 8
im = Image.open(src).convert('RGB'); A = np.array(im).astype(np.float32); L = A.max(axis=2); H, W = L.shape
def cuts(prof, n):  # the darkest point near each nominal grid line (a +-12% window)
  out = [0]
  for k in range(1, n):
    t = k * len(prof) / n; w = int(len(prof) / n * .12); lo, hi = int(t - w), int(t + w); seg = prof[lo:hi]; out.append(lo + int(np.argmin(seg)))
  return out + [len(prof)]
occ = (L > 18)
rc, cc = cuts(occ.sum(1), NR), cuts(occ.sum(0), NC)
boxes = []
for r in range(NR):
  for c in range(NC):  # tighten each cell to its lit content
    sub = occ[rc[r]:rc[r + 1], cc[c]:cc[c + 1]]; ys, xs = np.nonzero(sub)
    if len(xs) == 0: boxes.append((cc[c], rc[r], cc[c] + 1, rc[r] + 1)); continue
    boxes.append((cc[c] + xs.min(), rc[r] + ys.min(), cc[c] + xs.max() + 1, rc[r] + ys.max() + 1))
s = (CELL - 2 * PAD) / max(max(b[2] - b[0], b[3] - b[1]) for b in boxes)
sheet = Image.new('RGB', (CELL * NC, CELL * NR), (0, 0, 0))
for i, (x0, y0, x1, y1) in enumerate(boxes):
  fr = im.crop((x0, y0, x1, y1)); w, h = max(1, round((x1 - x0) * s)), max(1, round((y1 - y0) * s)); fr = fr.resize((w, h), Image.LANCZOS)
  r, c = divmod(i, NC); x = c * CELL + (CELL - w) // 2; y = r * CELL + (CELL - PAD - h if ALIGN == 'bottom' else (CELL - h) // 2); sheet.paste(fr, (x, y))
sheet.save(out, 'WEBP', quality=90, method=6); print('rows', rc, 'cols', cc, 'scale', round(s, 3), '->', out, sheet.size)
