#!/usr/bin/env python3
# tools/sfx_chime.py OUT_DIR -- (build 834) the RATTLE FIX sounds, synthesised offline (no samples):
#   pu_chime_1..3: the POWER-UP (was k_powerup: 18 clicks at ~72 ms = the 'dice / snake rattle'): a clean soft synth chime -- a quick rising
#                  3-note arpeggio (sine + a soft FM bell partial) over a short shimmer, ~0.7 s, levelled to k_powerup's loudness.
#   deb_tok_1..3:  ROBOT PLATING landing (was the stone-knock set, unthrottled = a clatter): a soft muted 'tok' (a low sine drop + a felt click).
import subprocess, sys, os, numpy as np
OUT = sys.argv[1]; SR = 44100; rng = np.random.default_rng(832)
def env(n, a, d, c=3.0): t = np.arange(n) / SR; return (np.minimum(1, t / a) * np.clip(1 - (t - a) / d, 0, 1) ** c).astype(np.float32)
def tone(f, d, amp=1.0, fm=0.0, a=.004, c=3.0):
    n = int(d * SR); t = np.arange(n) / SR; m = np.sin(2 * np.pi * f * 2.0 * t) * fm * env(n, .001, d * .5, 2); return np.sin(2 * np.pi * f * t + m) * env(n, a, d, c) * amp
def place(buf, x, at): i = int(at * SR); buf[i:i + len(x)] += x[:max(0, len(buf) - i)]
def rms_loud(x): hop = 441; e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)]); on = e[e > e.max() * .1]; return float(np.sqrt(np.mean(on ** 2)))
def ref(name): return rms_loud(np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(OUT, name + '.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32))
def save(x, name, r):
    x = x / (np.abs(x).max() + 1e-9); x = np.tanh(x * r / (rms_loud(x) + 1e-9) / .95) * .95; n = int(.003 * SR); x[:n] *= np.linspace(0, 1, n)
    tmp = os.path.join(OUT, name + '.f32'); x.astype(np.float32).tofile(tmp); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-b:a', '96k', os.path.join(OUT, name + '.mp3')]); os.remove(tmp); print(name)
R1 = ref('k_powerup')
for i, (root, steps) in enumerate([(880, (0, 4, 7, 12)), (988, (0, 5, 9, 12)), (784, (0, 7, 12, 16))], 1):
    b = np.zeros(int(.8 * SR), np.float32)
    for k, s in enumerate(steps): f = root * 2 ** (s / 12); place(b, tone(f, .45 - .05 * k, 1 - .12 * k, fm=.8), .055 * k); place(b, tone(f * 2, .25, .25), .055 * k)
    sh = np.random.default_rng(i).uniform(-1, 1, len(b)).astype(np.float32); sh = np.convolve(sh, np.ones(8) / 8, 'same') - np.convolve(sh, np.ones(40) / 40, 'same'); b += sh * env(len(b), .08, .7, 2) * .05
    save(b, f'pu_chime_{i}', R1)
R2 = ref('stone_knock_a') * .8
for i, f in enumerate((180, 210, 160), 1):
    n = int(.16 * SR); t = np.arange(n) / SR; drop = np.sin(2 * np.pi * np.cumsum(f * (1 - .45 * t / .16)) / SR) * env(n, .002, .16, 3)
    cl = np.random.default_rng(10 + i).uniform(-1, 1, int(.012 * SR)).astype(np.float32); cl = np.convolve(cl, np.ones(6) / 6, 'same') * env(len(cl), .0005, .012, 2) * .5
    x = drop.astype(np.float32); x[:len(cl)] += cl; save(x, f'deb_tok_{i}', R2)
