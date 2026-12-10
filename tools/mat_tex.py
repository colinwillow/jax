# MATERIAL TEXTURES (build 1549, the texture pass; Colin: "a metal pole has a metal texture"): bakes tileable 512 px colour maps, procedural,
# in the game's palette (dark, a violet cast, cyber; worn, not photo-noisy). python3 tools/mat_tex.py  ->  textures/mat_metal.webp
#   METAL: dark violet-grey painted steel -- soft mottling, faint vertical streaks (rain / brushing), fine scratches, a few paint chips showing
#          lighter bare metal with a dark rim. Everything is periodic (FFT-filtered noise, scratches drawn with wrap), so it tiles in both axes.
import numpy as np
from PIL import Image, ImageDraw
N = 512
rng = np.random.default_rng(1549)

def fnoise(scale, aniso=(1.0, 1.0)):
    """periodic band-limited noise in 0..1: white noise low-passed in frequency space (tiles by construction)"""
    w = rng.standard_normal((N, N))
    fy = np.fft.fftfreq(N)[:, None] * aniso[1]; fx = np.fft.fftfreq(N)[None, :] * aniso[0]
    f = np.sqrt(fx * fx + fy * fy)
    F = np.fft.fft2(w) * np.exp(-(f * scale) ** 2)
    n = np.real(np.fft.ifft2(F)); n -= n.min(); n /= max(n.max(), 1e-9); return n

def wrap_lines(segs, width=1):
    """draw line segments on a 3x canvas and fold it back: seamless"""
    im = Image.new('L', (N * 3, N * 3), 0); d = ImageDraw.Draw(im)
    for (x0, y0, x1, y1, v) in segs:
        for ox in (0, N, 2 * N):
            for oy in (0, N, 2 * N): d.line((x0 + ox, y0 + oy, x1 + ox, y1 + oy), fill=int(v), width=width)
    a = np.asarray(im, dtype=np.float32) / 255
    return np.maximum.reduce([a[y:y + N, x:x + N] for y in (0, N, 2 * N) for x in (0, N, 2 * N)])

def metal():
    base = np.array([98, 94, 114], np.float32) / 255          # violet-grey painted steel (1539: was 62,58,76 -- read black in game)
    bare = np.array([160, 158, 172], np.float32) / 255        # bare steel under chipped paint
    mott = fnoise(40)                                         # big soft tone patches
    fine = fnoise(160)                                        # small grain
    streak = fnoise(40, aniso=(0.22, 1.0))                    # long vertical streaks (fine across x, smooth along y)
    tone = 0.82 + 0.22 * (mott - 0.5) + 0.10 * (fine - 0.5) + 0.16 * (streak - 0.5)
    col = base[None, None, :] * tone[..., None]
    # grime toward a violet-black in the dark patches
    grime = np.clip((0.45 - mott) * 2.2, 0, 1)[..., None] * 0.25
    col = col * (1 - grime) + np.array([24, 20, 32], np.float32)[None, None, :] / 255 * grime
    # scratches: fine, mostly steep, a few long ones
    segs = []
    for _ in range(140):
        x, y = rng.uniform(0, N, 2); L = rng.uniform(6, 40) * (3 if rng.random() < .1 else 1); a = rng.normal(np.pi / 2, .5)
        segs.append((x, y, x + np.cos(a) * L, y + np.sin(a) * L, rng.uniform(70, 170)))
    sc = wrap_lines(segs)
    col = col + sc[..., None] * (bare - col) * 0.45
    # paint chips: thresholded noise blobs -> bare metal, with a darker rim
    ch = fnoise(18)
    chip = np.clip((ch - 0.83) * 20, 0, 1)
    rim = np.clip((ch - 0.79) * 20, 0, 1) - chip
    col = col * (1 - 0.45 * rim[..., None])
    col = col * (1 - chip[..., None]) + (bare * (0.85 + 0.3 * (fine[..., None] - 0.5))) * chip[..., None]
    return np.clip(col * 255, 0, 255).astype(np.uint8)

if __name__ == '__main__':
    import os
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'textures', 'mat_metal.webp')
    Image.fromarray(metal(), 'RGB').save(out, quality=88, method=6)
    print(out, os.path.getsize(out), 'bytes')
