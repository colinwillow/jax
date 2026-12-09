#!/usr/bin/env python3
# FULL-CHARGE REVOLVER CLICK (Colin: "like in movies with a revolver when it clicks into place up close, the mechanical metallic clicking sound ... the gear has
# clicked into place before you explode"): audio/fc_revolver.mp3, played once at the slam / rising-rocket charge's FULL. Synthesised, not sampled:
#   * 0 ms   the CYLINDER ADVANCE: a short bright tick (a 5 ms noise burst, bandpassed ~5 kHz) + a few inharmonic steel partials dying in ~12 ms
#   * 58 ms  the LOCK: louder + fuller -- a 3 ms broadband transient, steel partials (2.2 / 3.7 / 6.1 / 9.4 kHz, 20-45 ms decays) and a short low 'thock'
#            (170 Hz, 18 ms) for the weight of the frame
#   * a tight 7 ms comb (a small hard room: 'up close'), dry overall. Length .22 s. Usage: python3 -I tools/sfx_revolver.py audio
import sys, os, subprocess
import numpy as np
FS = 44100; T = .22; n = int(FS * T); t = np.arange(n) / FS; rng = np.random.default_rng(1418)
sig = np.zeros(n)
def burst(at, dur, f, q, amp):   # bandpassed noise burst via a 2-pole resonator
    i0 = int(at * FS); m = n - i0; x = rng.standard_normal(m) * np.exp(-np.arange(m) / FS / dur)
    w = 2 * np.pi * f / FS; r = np.exp(-w / (2 * q)); a1, a2 = -2 * r * np.cos(w), r * r; y = np.zeros(m)
    for k in range(m): y[k] = x[k] - a1 * (y[k - 1] if k > 0 else 0) - a2 * (y[k - 2] if k > 1 else 0)
    sig[i0:] += amp * y / (np.max(np.abs(y)) + 1e-9)
def partials(at, parts, amp):
    i0 = int(at * FS); tt = t[:n - i0]
    for f, a, d in parts: sig[i0:] += amp * a * np.sin(2 * np.pi * f * tt + rng.uniform(0, 6.28)) * np.exp(-tt / d)
burst(0, .005, 5200, 4, .45); partials(0, ((3100, 1, .010), (5300, .7, .008), (7900, .4, .006)), .28)                       # the cylinder advance
L = .058; burst(L, .003, 3000, 1.2, 1.0); burst(L, .006, 6500, 5, .5)
partials(L, ((2200, 1, .045), (3700, .8, .032), (6100, .55, .022), (9400, .3, .014)), .55); partials(L, ((170, 1, .018),), .55)  # the LOCK
d = int(.007 * FS); sig[d:] += .14 * sig[:-d]                                                                                 # a small hard room
sig *= np.minimum(1, t / .0004); f = int(.02 * FS); sig[-f:] *= np.linspace(1, 0, f)
sig = sig / np.max(np.abs(sig)) * .93
pcm = (sig * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-af', 'highpass=f=120',
                '-ar', '44100', '-ac', '1', '-b:a', '128k', os.path.join(sys.argv[1], 'fc_revolver.mp3')], input=pcm, check=True)
print('ok', os.path.getsize(os.path.join(sys.argv[1], 'fc_revolver.mp3')))
