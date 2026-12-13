# Stitch six 120-deg cube faces (tools/capture_places.mjs) into a 2048 x 1024 equirect. The middle 90 deg of each face is used (the post vignette stays out).
# Convention: u = atan2(d.x, -d.z) / 2pi + .5 (image centre = -Z), v = asin(d.y) / pi + .5 (top = up).
import sys, numpy as np
from PIL import Image
tmp, pid, out = sys.argv[1:4]
F = {'px': ((1,0,0),(0,1,0)), 'nx': ((-1,0,0),(0,1,0)), 'py': ((0,1,0),(0,0,1)), 'ny': ((0,-1,0),(0,0,-1)), 'pz': ((0,0,1),(0,1,0)), 'nz': ((0,0,-1),(0,1,0))}
W, H = 2048, 1024; half = np.tan(np.radians(60))
lon = (np.arange(W) + .5) / W * 2 * np.pi - np.pi; lat = np.pi / 2 - (np.arange(H) + .5) / H * np.pi
LON, LAT = np.meshgrid(lon, lat); d = np.stack([np.cos(LAT) * np.sin(LON), np.sin(LAT), -np.cos(LAT) * np.cos(LON)], -1)
out_img = np.zeros((H, W, 3), np.float32); best = np.full((H, W), -1e9)
for n, (f, u) in F.items():
    im = np.asarray(Image.open(f'{tmp}/{pid}_{n}.png').convert('RGB')).astype(np.float32); h, w = im.shape[:2]
    f = np.array(f, float); u = np.array(u, float); r = np.cross(f, u); r /= np.linalg.norm(r); u = np.cross(r, f)
    df = d @ f; x = (d @ r) / np.maximum(df, 1e-6); y = (d @ u) / np.maximum(df, 1e-6)
    m = (df > best) & (df > 0); best = np.where(m, df, best)
    col = ((x / half + 1) / 2 * w - .5).clip(0, w - 1); row = ((1 - y / half) / 2 * h - .5).clip(0, h - 1)
    c0 = np.floor(col).astype(int); r0 = np.floor(row).astype(int); c1 = np.minimum(c0 + 1, w - 1); r1 = np.minimum(r0 + 1, h - 1); fc = (col - c0)[..., None]; fr = (row - r0)[..., None]
    s = (im[r0, c0] * (1 - fc) + im[r0, c1] * fc) * (1 - fr) + (im[r1, c0] * (1 - fc) + im[r1, c1] * fc) * fr
    out_img = np.where(m[..., None], s, out_img)
Image.fromarray(out_img.clip(0, 255).astype(np.uint8)).save(out, 'WEBP', quality=82, method=6); print('pano', out)
