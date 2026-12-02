# (build 481) cut his HUD art (images/ui_src) into the shipped images/ui/*.webp: the three frames (POWER / VOLTS / HEALTH, trimmed, 720 px wide)
# and the fill chunk (trimmed with its glow, 110 px wide) + pre-tinted AMBER / RED copies (no CSS filters on the always-on HUD).
# Prints each frame's see-through WINDOW as fractions of the trimmed frame (04_enemies.js HUDWIN) -- re-run if he repaints them.
from PIL import Image
import numpy as np, json
im = Image.open('images/ui_src/hud_frames_power_volts_health.png')
# bbox of each frame + its window (sheet px), measured by scanning the alpha from the window's centre outward
spec = {'power': ((155, 14, 1622, 312), (736, 122, 1498, 216)), 'volts': ((156, 312, 1622, 607), (733, 418, 1497, 509)), 'health': ((155, 607, 1620, 887), (420, 706, 1499, 792))}
out = {}
for n, (bx, w) in spec.items():
    x0, y0, x1, y1 = bx[0] - 4, max(0, bx[1] - 4), bx[2] + 4, min(im.height, bx[3] + 4); c = im.crop((x0, y0, x1, y1)); W = 720; H = round(c.height * W / c.width)
    c.resize((W, H), Image.LANCZOS).save(f'images/ui/hud_{n}.webp', 'WEBP', quality=88, method=6)
    out[n] = [round((w[0] - x0) / (x1 - x0), 4), round((w[1] - y0) / (y1 - y0), 4), round((w[2] - x0) / (x1 - x0), 4), round((w[3] - y0) / (y1 - y0), 4)]
print('HUDWIN', json.dumps(out))
ch = Image.open('images/ui_src/hud_chunk_green.png').crop((45, 84, 1394, 996)); W = 110; ch = ch.resize((W, round(ch.height * W / ch.width)), Image.LANCZOS)
a = np.array(ch); hsv = np.array(Image.fromarray(a[:, :, :3]).convert('HSV')).astype(np.float32)
ch.save('images/ui/hud_chunk_green.webp', 'WEBP', quality=90, method=6)
for name, hue in [('amber', 38), ('red', 356)]:
    h = hsv.copy(); h[:, :, 0] = hue / 360 * 255; rgb = np.array(Image.fromarray(h.astype(np.uint8), 'HSV').convert('RGB'))
    Image.fromarray(np.dstack([rgb, a[:, :, 3]]), 'RGBA').save(f'images/ui/hud_chunk_{name}.webp', 'WEBP', quality=90, method=6)
print('chunk core (fraction of the image): [.293, .188, .801, .752]  (04_enemies.js HUDCH.core)')
# ---- (build 495) his TOP-LEFT STACK v2 (images/ui_src/hud_stack_topleft_v2.png): shipped as ONE image, so the three slanted right ends keep his one
# diagonal and the pipes tuck exactly as drawn; the windows (sheet px, measured from the alpha) -> fractions of the trimmed stack (04_enemies.js HUDWIN2)
st = Image.open('images/ui_src/hud_stack_topleft_v2.png'); bb = st.getbbox(); t = st.crop(bb); W = 900
t.resize((W, round(t.height * W / t.width)), Image.LANCZOS).save('images/ui/hud_stack.webp', 'WEBP', quality=88, method=6)
wins = {'health': (394, 179, 1608, 284), 'power': (616, 499, 1291, 568), 'volts': (479, 724, 923, 781)}
fw, fh = bb[2] - bb[0], bb[3] - bb[1]
print('stack', bb, 'aspect', fw, '/', fh, 'HUDWIN2', json.dumps({k: [round((v[0] - bb[0]) / fw, 4), round((v[1] - bb[1]) / fh, 4), round((v[2] - bb[0]) / fw, 4), round((v[3] - bb[1]) / fh, 4)] for k, v in wins.items()}))
# ---- (build 507) HUD TINTS: his stack recoloured offline (no CSS filters on the always-on HUD). Only the hot-pink FRAME metal moves (hue ~285-350 deg,
# a soft edge); the green / yellow windows and the cyan lights stay. Each tint: (target hue deg or None, saturation x, value x). 04_enemies.js HUDTINT picks.
TINTS = {'cyan': (188, .95, .95), 'violet': (268, .7, .85), 'steel': (None, .18, .8)}
src = Image.open('images/ui_src/hud_stack_topleft_v2.png'); bb = src.getbbox(); base = src.crop(bb); W = 900; base = base.resize((W, round(base.height * W / base.width)), Image.LANCZOS)
A = np.array(base); hsv = np.array(Image.fromarray(A[:, :, :3]).convert('HSV')).astype(np.float32); hdeg = hsv[:, :, 0] / 255 * 360
d = np.minimum(np.abs(hdeg - 318), 360 - np.abs(hdeg - 318)); m = np.clip((42 - d) / 12, 0, 1) * np.clip((hsv[:, :, 1] - 40) / 40, 0, 1)  # pink-ness mask
for name, (hue, sk, vk) in TINTS.items():
    h = hsv.copy()
    if hue is not None: h[:, :, 0] = h[:, :, 0] * (1 - m) + (hue / 360 * 255) * m
    h[:, :, 1] = h[:, :, 1] * (1 - m + m * sk); h[:, :, 2] = np.clip(h[:, :, 2] * (1 - m + m * vk), 0, 255)
    rgb = np.array(Image.fromarray(h.astype(np.uint8), 'HSV').convert('RGB'))
    Image.fromarray(np.dstack([rgb, A[:, :, 3]]), 'RGBA').save(f'images/ui/hud_stack_{name}.webp', 'WEBP', quality=88, method=6)
print('tints', list(TINTS))
# ---- (build 511) his v3 stack (images/ui_src/hud_stack_topleft_v3.webp: muted violet-steel, lime / pink / yellow windows): shipped as drawn, untinted.
# Windows + their slanted backings measured from its alpha -> 04_enemies.js HUDART.v3 (win = fractions, back = % polygons)
v3 = Image.open('images/ui_src/hud_stack_topleft_v3.webp').convert('RGBA'); b3 = v3.getbbox(); t3 = v3.crop(b3)
t3.resize((900, round(t3.height * 900 / t3.width)), Image.LANCZOS).save('images/ui/hud_stack_v3.webp', 'WEBP', quality=88, method=6)
print('v3', b3, 'win: health (346,176,1631,302) power (533,508,1300,583) volts (412,731,907,787) -- re-measure if repainted')
# ---- (build 578) his MAP FRAME (images/ui_src/map_frame_quarter.png): the frame trimmed -> images/ui/map_frame.webp (400 px wide), and its INNER opening
# flood-filled from the alpha (grown 3 px so the map slides under the frame's inner edge) -> images/ui/map_mask.webp (alpha mask); 11b clips the map to it
from collections import deque
fr = Image.open('images/ui_src/map_frame_quarter.png').convert('RGBA'); fb = fr.getbbox(); fc = fr.crop(fb); FW = 400; FH = round(fc.height * FW / fc.width)
fc = fc.resize((FW, FH), Image.LANCZOS); fc.save('images/ui/map_frame.webp', 'WEBP', quality=90, method=6)
fa = np.array(fc)[:, :, 3]; inside = np.zeros_like(fa, bool); q = deque([(FH // 2, FW // 2)]); inside[FH // 2, FW // 2] = True
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < FH and 0 <= nx < FW and not inside[ny, nx] and fa[ny, nx] < 60: inside[ny, nx] = True; q.append((ny, nx))
from PIL import ImageFilter
m = Image.fromarray((inside * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(.8))
Image.merge('RGBA', [m, m, m, m]).save('images/ui/map_mask.webp', 'WEBP', lossless=True)
ys, xs = np.nonzero(inside); print('map frame', FW, FH, 'aspect h/w', round(FH / FW, 4), 'inner centroid', round(xs.mean() / FW, 3), round(ys.mean() / FH, 3), 'inner bbox', xs.min(), ys.min(), xs.max(), ys.max())
