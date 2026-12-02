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
