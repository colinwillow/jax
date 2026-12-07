# Re-cut a hand-made 4x4 FX sheet whose frames sit on UNEVEN gaps (not exact quarters) into a clean 1024 sheet: each frame cut at the
# empty bands between frames (found in the alpha), scaled by ONE shared factor, bottom-centre aligned in its own 256 cell with a pad,
# so no frame touches a cell border (no bleed under bilinear / mips) and the ground flash stays put frame to frame.
#   python3 tools/fx/regrid_sheet.py src.png out.webp
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; N, CELL, PAD = 4, 256, 10
im = Image.open(src).convert('RGBA'); A = np.array(im); a = A[..., 3]; H, W = a.shape
def cuts(occ, n):  # centres of the widest empty bands between frames
  bands, s = [], None
  for i, x in enumerate(occ):
    if x == 0 and s is None: s = i
    if x != 0 and s is not None: bands.append((s, i - 1)); s = None
  inner = [b for b in bands if b[0] > 0 and b[1] < len(occ) - 1]
  out = []
  for k in range(1, n):  # the band nearest each nominal quarter line
    t = k * len(occ) / n; b = min(inner, key=lambda b: abs((b[0] + b[1]) / 2 - t)); out.append((b[0] + b[1]) // 2)
  return [0] + out + [len(occ)]
rc, cc = cuts((a > 8).sum(1), N), cuts((a > 8).sum(0), N)
boxes = [(cc[c], rc[r], cc[c + 1], rc[r + 1]) for r in range(N) for c in range(N)]
s = (CELL - 2 * PAD) / max(max(b[2] - b[0], b[3] - b[1]) for b in boxes)
sheet = Image.new('RGBA', (CELL * N, CELL * N), (0, 0, 0, 0))
for i, (x0, y0, x1, y1) in enumerate(boxes):
  fr = im.crop((x0, y0, x1, y1)); w, h = round((x1 - x0) * s), round((y1 - y0) * s); fr = fr.resize((w, h), Image.LANCZOS)
  r, c = divmod(i, N); sheet.alpha_composite(fr, (c * CELL + (CELL - w) // 2, r * CELL + CELL - PAD - h))
S = np.array(sheet); S[S[..., 3] < 6] = 0; sheet = Image.fromarray(S)
sheet.save(out, 'WEBP', quality=92, method=6); print('rows', rc, 'cols', cc, 'scale', round(s, 3), '->', out)
