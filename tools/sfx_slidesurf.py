#!/usr/bin/env python3
# tools/sfx_slidesurf.py SRC_ROOT OUT_DIR -- the SLIDE SURFACE beds (build 811, his: "Let's do it!" to the slides-by-surface item): a seamless 2 s loop per
# surface, laid UNDER the plasma grind while she slides. Each is GRANULAR: ~0.3 s windowed grains cut at random points of real CC0 recordings, overlap-added
# CIRCULARLY (seamless by construction, no repeating 'tick'), then filtered per surface. Sources (all CC0):
#   dl3/scrape-1..6.ogg   "Scrapes" (a block scraped on cinder block) https://opengameart.org/content/scrapes   -> asphalt (darker + grit), concrete, wood (down + muffled)
#   dl11/x_ps .../Marker #15-#24  "31 pings and metal filing sounds" https://opengameart.org/content/31-pings-and-metal-filing-sounds -> metal (screech / ring), glass (up + thin)
#   dl11/x_ms/Cloth_01-07 "202 more sound effects" https://opengameart.org/content/202-more-sound-effects + dl10 tinyworlds leaves -> grass (swish)
#   dl10/sand_footsteps_0.mp3 (peludo) -> dirt / grit;  dl10/splash1_0 / splash2_0 (peludo) -> water (spray)
import subprocess, sys, os, glob, numpy as np
ROOT, OUT = sys.argv[1], sys.argv[2]; SR = 44100; L = 2.0; rng = np.random.default_rng(811)
J = lambda *p: os.path.join(ROOT, *p)
def load(f, af='anull', ss=0, t=0):
    a = ['ffmpeg', '-v', 'error'] + (['-ss', str(ss)] if ss else []) + (['-t', str(t)] if t else []) + ['-i', f, '-af', 'aformat=channel_layouts=mono,' + af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(a, capture_output=True).stdout, np.float32).copy(); return x
def active(x, thr=.08):  # keep only the loud part (where it actually scrapes)
    hop = 441; e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)]); on = np.where(e > e.max() * thr)[0]
    return x[on[0] * hop:(on[-1] + 1) * hop] if len(on) else x
def bed(srcs, gl=.3, dens=12, rate=(.95, 1.05)):
    n = int(L * SR); acc = np.zeros(n, np.float32); g = int(gl * SR); w = np.hanning(g).astype(np.float32)
    srcs = [s / (np.sqrt(np.mean(s ** 2)) + 1e-9) for s in srcs if len(s) > g * 2]
    hot = []   # grain starts only where the source is LOUD (>= 45 % of its peak RMS): a steady bed, no gaps
    for s in srcs:
        hop = 441; e = np.array([np.sqrt(np.mean(s[i:i + g] ** 2)) for i in range(0, len(s) - g * 2, hop)]); ok = np.where(e >= e.max() * .45)[0] * hop; hot.append(ok if len(ok) else np.array([0]))
    for i in range(int(L * dens)):
        k = rng.integers(len(srcs)); s = srcs[k]; r = rng.uniform(*rate); seg_n = int(g * r) + 2; st = int(min(hot[k][rng.integers(len(hot[k]))], len(s) - seg_n - 1))
        seg = np.interp(np.linspace(0, seg_n - 1, g), np.arange(seg_n), s[st:st + seg_n]).astype(np.float32) * w * rng.uniform(.7, 1.0)
        at = int((i + rng.uniform(-.4, .4)) / dens * SR) % n; idx = (np.arange(g) + at) % n; np.add.at(acc, idx, seg)
    return acc
def fx(y, af):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-f', 'f32le', '-'], input=y.astype(np.float32).tobytes(), capture_output=True).stdout
    z = np.frombuffer(p, np.float32).copy(); return z[:len(y)] if len(z) >= len(y) else np.pad(z, (0, len(y) - len(z)))
def enc(y, out, pad=.1):  # MG-style: the loop + its own wrap on both sides, played [pad, pad + L] in the game (mp3 delay cannot click)
    y = y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * 10 ** (-18 / 20); y = (np.tanh(y / .89) * .89).astype(np.float32); p = int(pad * SR)
    z = np.concatenate([y[-p:], y, y[:p]]); tmp = out + '.f32'; z.tofile(tmp)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-b:a', '64k', out]); os.remove(tmp)
SCR = [active(load(J('dl3', f'scrape-{i}.ogg'))) for i in range(1, 7)]
PS = sorted(glob.glob(J('dl11', 'x_ps', '**', '*.wav'), recursive=True)); FIL = [active(load(f)) for f in PS if any(f.endswith(f'#{k}.wav') for k in range(15, 25))]
CL = [active(load(f)) for f in sorted(glob.glob(J('dl11', 'x_ms', 'Cloth', '*.wav')))] + [active(load(J('dl10', 'x_ds', f'leaves0{i}.ogg'))) for i in (1, 2)]
SAND = [load(J('dl10', 'sand_footsteps_0.mp3'))]; SPL = [load(J('dl10', f'splash{i}_0.wav'), 'anull', .6, 1.9) for i in (1, 2)]
B = {
  'asphalt': fx(bed(SCR, .28, 14, (.85, .95)) + .5 * bed(SAND, .2, 14, (1.1, 1.3)), 'lowpass=f=4500,highpass=f=150'),
  'concrete': fx(bed(SCR, .3, 12), 'highpass=f=180'),
  'metal': fx(bed(FIL, .35, 14, (.95, 1.08)), 'highpass=f=600'),
  'wood': fx(bed(SCR, .3, 11, (.65, .75)), 'lowpass=f=1600,highpass=f=90'),
  'grass': fx(bed(CL, .3, 12, (.9, 1.1)), 'highpass=f=400,lowpass=f=7000'),
  'dirt': fx(bed(SAND, .25, 18, (.85, 1.0)), 'lowpass=f=5000,highpass=f=120'),
  'glass': fx(bed(FIL, .3, 14, (1.3, 1.45)), 'highpass=f=1500'),
  'water': fx(bed(SPL, .28, 18, (.95, 1.15)), 'highpass=f=300'),
}
for k, y in B.items(): o = os.path.join(OUT, f'sl_{k}.mp3'); enc(y, o); print(o, os.path.getsize(o))
