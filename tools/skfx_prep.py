# SKATE FX SHEETS (build 1676; the jet = his 4x4 C sheet, nozzle masked): Colin's originals (images/reference/skate_fx/, black = additive) -> runtime atlases in images/fx/ (images/reference is not shipped).
#   python3 tools/skfx_prep.py
# Per cell: crop INSIDE the grey grid lines (an inset), then an EDGE FADE (his worry: "no clipped flame ever shows a straight edge"): the brightness goes to 0 over the
# last 12% to each cell border (smoothstep, x and y multiplied; additive art, so fading the RGB IS the alpha). Cells resampled into power-of-two atlases (<= 1024).
import numpy as np, os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SHEETS = [  # name, cols, rows, out, slot w, slot h
  ('streaks_8x4', 8, 4, 'skate_streaks', 128, 128),
  ('jet_boost_4x4_c', 4, 4, 'skate_jet', 256, 256),   # (his 4x4 C: not cut off; 1 ignition, 2-4 grow, 5-12 loop, 13-16 sputter) -- the dark NOZZLE at each frame's left masked out (NOZ)
  ('carve_sparks_4x4', 4, 4, 'skate_sparks', 256, 256)]
NOZ = {'jet_boost_4x4_c': (.075, .10)}   # black up to a, a soft ramp to b (u across the cell): the drawn nozzle gone, the flame's root kept
def fade(w, h, k=.12, left=True):
  def ss(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
  u = (np.arange(w) + .5) / w; v = (np.arange(h) + .5) / h
  fx = ss(np.minimum(u if left else np.ones_like(u), 1 - u) / k); fy = ss(np.minimum(v, 1 - v) / k)
  return np.outer(fy, fx)[..., None]
for name, C, Rr, out, sw, sh in SHEETS:
  im = np.asarray(Image.open(os.path.join(R, 'images/reference/skate_fx', name + '.webp')).convert('RGB'), dtype=np.float32)
  H, W = im.shape[:2]; cw, ch = W / C, H / Rr; ins = max(3, int(round(min(cw, ch) * .02)))
  atlas = np.zeros((sh * Rr, sw * C, 3), np.float32)
  for r in range(Rr):
    for c in range(C):
      x0, y0 = int(round(c * cw)) + ins, int(round(r * ch)) + ins; x1, y1 = int(round((c + 1) * cw)) - ins, int(round((r + 1) * ch)) - ins
      cell = Image.fromarray(np.clip(im[y0:y1, x0:x1], 0, 255).astype(np.uint8)).resize((sw, sh), Image.LANCZOS)
      nz = NOZ.get(name); a = np.asarray(cell, dtype=np.float32) * fade(sw, sh, left=not nz)
      if nz: u = (np.arange(sw) + .5) / sw; m = np.clip((u - nz[0]) / (nz[1] - nz[0]), 0, 1); a = a * (m * m * (3 - 2 * m))[None, :, None]
      atlas[r * sh:(r + 1) * sh, c * sw:(c + 1) * sw] = a
  o = os.path.join(R, 'images/fx', out + '.webp'); Image.fromarray(np.clip(atlas, 0, 255).astype(np.uint8)).save(o, quality=90, method=6)
  print(out, atlas.shape[1], 'x', atlas.shape[0], 'cell aspect h/w', round(ch / cw, 3), os.path.getsize(o), 'bytes')
