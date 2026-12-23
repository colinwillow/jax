#!/usr/bin/env python3
"""Levels and reels of the SOUND SHOP. After `node tools/soundshop_bench.mjs <dir>`:
  python3 tools/soundshop_reel.py <dir>                 the table (dB, K-weighted: a flat speaker / through a phone's)
  python3 tools/soundshop_reel.py <dir> reel <numbers dir>   + audio_feedback/soundshop_pistols.mp3 and soundshop_engines.mp3 (numbers dir: 1.mp3 .. 6.mp3, a voice saying the number)"""
import os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx_soundshop import FS, load, loud
D = sys.argv[1]; PH = [('idle', .15, .8), ('pull', .9, 3), ('cruise', 3.5, 4.2), ('let go', 4.25, 5.4)]
def bands(x): X = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / FS); return ' '.join('%4.0f%%' % (100 * X[(f >= a) & (f < b)].sum() / X.sum()) for a, b in [(0, 120), (120, 300), (300, 1000), (1000, 2000), (2000, 5000)])
for n in sorted(os.listdir(D)):
    if not n.endswith('.wav'): continue
    x = load(os.path.join(D, n)); s = n[:-4]
    if s[:3] == 'eng': print('%-20s all %.1f / %.1f |' % (s, loud(x[:int(5.4 * FS)], 0), loud(x[:int(5.4 * FS)], 1)), '  '.join('%s %.1f/%.1f' % (k, loud(x[int(a * FS):int(b * FS)], 0), loud(x[int(a * FS):int(b * FS)], 1)) for k, a, b in PH), '| pk %.2f |' % np.abs(x).max(), bands(x))
    else: print('%-20s one %.1f / %.1f  fast %.1f / %.1f | pk %.2f |' % (s, loud(x[:int(.4 * FS)], 0), loud(x[:int(.4 * FS)], 1), loud(x[int(.8 * FS):int(2.6 * FS)], 0), loud(x[int(.8 * FS):int(2.6 * FS)], 1), np.abs(x).max()), bands(x))
if len(sys.argv) > 3:
    N = {i: load(os.path.join(sys.argv[3], '%d.mp3' % i)) for i in range(1, 7)}; gap = lambda s: np.zeros(int(s * FS)); ref = None
    for out, files, tail in [('pistols', ['ps_' + k for k in 'classic thup pop snap punch knock'.split()], 2.9), ('engines', ['eng_%s_rambler' % k for k in 'classic burble hum kart turbo squid'.split()], 5.6)]:
        S = [load(os.path.join(D, f + '.wav'))[:int(tail * FS)] for f in files]; l0 = np.mean([loud(S[0], 0), loud(S[0], 1)]); y = []
        for i, x in enumerate(S): v = N[i + 1]; v = v * 10 ** ((l0 - np.mean([loud(v, 0), loud(v, 1)])) / 20); y += [gap(.4), v, gap(.35), x, gap(.5)]
        y = np.concatenate(y); y = y * min(1, .97 / np.abs(y).max()) if out == 'pistols' else y * .97 / np.abs(y).max(); p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio_feedback', 'soundshop_%s.mp3' % out)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(FS), '-ac', '1', '-i', '-', '-b:a', '160k', p], input=y.astype(np.float32).tobytes(), check=True); print(p, '%.1f s' % (len(y) / FS), os.path.getsize(p) // 1024, 'KB')
