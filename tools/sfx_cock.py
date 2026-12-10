#!/usr/bin/env python3
# CHARGE CLICK (build 1481, Colin, the 4th ask: "still so subtle ... nothing like a revolver clicking into place like in the movies" -- the slow-motion
# close-up: the HAMMER pulled back, the CYLINDER rotating on its ratchet, and the heavy, crisp 'ka-CHUNK' as it locks). audio/fc_cock.mp3 (+ .jxa, kept
# FULL quality: 16-bit 44.1 kHz, tools/jxa_pack.py HIFI), played once at the slam charge's FULL. Synthesised (no sample in the repo is a real revolver):
#   0 ms     'ka': the hammer starting back -- a light steel click
#   40-110   the CYLINDER RATCHET: 3 fast metallic ticks, each brighter / higher than the last (4.2 -> 5.0 -> 6.0 kHz)
#   165 ms   'CHUNK': the hammer COCKS -- a 1 ms broadband transient, a low-Q 2.4 kHz crack, steel partials (1.5-7 kHz, 25-90 ms), a mid-low BODY
#            (420 + 250 Hz, ~45 ms) and a SUB THUMP (a 115 -> 52 Hz sine glide, 90 ms) for the weight
#   tail     a faint steel RING (3.1 / 4.65 kHz, ~0.25 s) and a short small-room reverb (Schroeder: 4 combs + 2 allpasses, ~0.2 s)
# Length .48 s; soft-clipped (tanh) so it is DENSE, peak -0.3 dBFS. Usage: python3 -I tools/sfx_cock.py audio [wav-out]
import sys, os, subprocess
import numpy as np
FS = 44100; T = .48; n = int(FS * T); t = np.arange(n) / FS; rng = np.random.default_rng(1481)
sig = np.zeros(n)


def reson(x, f, q):   # 2-pole resonator (bandpass), unit-peak normalised
    w = 2 * np.pi * f / FS; r = np.exp(-w / (2 * q)); a1, a2 = -2 * r * np.cos(w), r * r; y = np.zeros(len(x)); y1 = y2 = 0.0
    for k in range(len(x)): v = x[k] - a1 * y1 - a2 * y2; y[k] = v; y2 = y1; y1 = v
    return y / (np.max(np.abs(y)) + 1e-9)


def burst(at, dur, f, q, amp):
    i0 = int(at * FS); m = n - i0; x = rng.standard_normal(m) * np.exp(-np.arange(m) / FS / dur); sig[i0:] += amp * reson(x, f, q)


def partials(at, parts, amp):
    i0 = int(at * FS); tt = t[:n - i0]
    for f, a, d in parts: sig[i0:] += amp * a * np.sin(2 * np.pi * f * tt + rng.uniform(0, 6.28)) * np.exp(-tt / d)


def click(at, amp):   # a 1 ms broadband transient
    i0 = int(at * FS); m = int(.001 * FS); sig[i0:i0 + m] += amp * rng.standard_normal(m) * np.linspace(1, 0, m) ** 2


# 'ka' -- the hammer starts back
click(0, .35); burst(0, .004, 3600, 3, .35); partials(0, ((2900, 1, .012), (4400, .6, .009)), .18)
# the cylinder ratchet: three ticks, rising
for i, (at, f) in enumerate(((.040, 4200), (.075, 5000), (.108, 6000))):
    click(at, .25 + .05 * i); burst(at, .0035, f, 5, .42 + .06 * i); partials(at, ((f * .74, 1, .010), (f * 1.31, .6, .007)), .2 + .03 * i)
# 'CHUNK' -- the hammer cocks
C = .165
click(C, 1.0); burst(C, .004, 2400, 1.1, 1.0); burst(C, .008, 5600, 4, .45)
partials(C, ((1500, 1, .090), (2650, .85, .060), (4100, .6, .040), (5900, .45, .030), (7200, .3, .025)), .5)
partials(C, ((420, 1, .045), (250, .8, .040)), .55)   # the mid-low body (the frame)
tt = t[:n - int(C * FS)]; f = 52 + (115 - 52) * np.exp(-tt / .025); ph = 2 * np.pi * np.cumsum(f) / FS
sig[int(C * FS):] += .75 * np.sin(ph) * np.exp(-tt / .09) * np.minimum(1, tt / .002)   # the sub thump
partials(C + .004, ((3100, 1, .25), (4650, .55, .18)), .07)   # the ring tail
# a small hard room (Schroeder), wet ~22 %
def comb(x, d, g):
    y = x.copy()
    for k in range(d, len(x)): y[k] += g * y[k - d]
    return y
def allp(x, d, g):
    y = np.zeros(len(x))
    for k in range(len(x)): y[k] = -g * x[k] + (x[k - d] if k >= d else 0) + g * (y[k - d] if k >= d else 0)
    return y
dry = sig.copy(); w = sum(comb(dry, int(FS * ms / 1000), .62) for ms in (11.3, 13.7, 16.1, 18.9)) / 4
w = allp(allp(w, int(FS * .005), .6), int(FS * .0017), .6); w[:int(.004 * FS)] = 0
sig = dry + .22 * w / (np.max(np.abs(w)) + 1e-9) * np.max(np.abs(dry))
f = int(.05 * FS); sig[-f:] *= np.linspace(1, 0, f)
sig = np.tanh(1.8 * sig / np.max(np.abs(sig))) ; sig = sig / np.max(np.abs(sig)) * .965
pcm = (sig * 32767).astype('<i2').tobytes()
out = os.path.join(sys.argv[1], 'fc_cock.mp3')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-ar', '44100', '-ac', '1', '-b:a', '192k', out], input=pcm, check=True)
if len(sys.argv) > 2: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', sys.argv[2]], input=pcm, check=True)
print('ok', os.path.getsize(out))
