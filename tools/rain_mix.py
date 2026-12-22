#!/usr/bin/env python3
# A 30 s stereo listen of THE RAIN (src/12zo_rain.js), mixed offline from the game's own files, levels + rules: the alley (a drain on the left, a dumpster on the right, a ledge dripping)
# -> under an awning -> the mart (far off, on the roof + the glass) -> its doors open -> the street. No music, no guns: only the rain. Usage: python3 -I tools/rain_mix.py audio out.mp3
import sys, subprocess
import numpy as np
FS = 44100; A, OUT = sys.argv[1], sys.argv[2]; N = 30 * FS; t = np.arange(N) / FS; rng = np.random.default_rng(5)
ld = lambda n: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f'{A}/rn_{n}.mp3', '-ac', '1', '-ar', str(FS), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def loop(n, rs):
    b = ld(n); p = int(.1 * FS); L = b[p:len(b) - p]; y = np.zeros(N)
    for r in rs: q = (np.arange(N) * r + rng.integers(len(L))) % len(L); i = q.astype(int); f = q - i; y += L[i] * (1 - f) + L[(i + 1) % len(L)] * f
    return y
def key(*k):   # (time, value) pairs, eased
    x = np.interp(t, [a for a, _ in k], [b for _, b in k]); w = int(.35 * FS); return np.convolve(np.pad(x, w, 'edge'), np.ones(w) / w, 'same')[w:-w]
def tvlp(x, fc):   # a two-pole lowpass whose corner moves
    y = np.zeros_like(x); a = b = 0.0; k = 1 - np.exp(-2 * np.pi * fc / FS)
    for i in range(len(x)): a += k[i] * (x[i] - a); b += k[i] * (a - b); y[i] = b
    return y
# 0-8 alley | 8-12 awning | 12-20 mart | 20-22 doors | 22-30 street
s1, s2 = .72 + .3 * np.sin(t * .3) + .16 * np.sin(t * .7 + 1.7), .72 + .3 * np.sin(t * .24 + 2.4) + .16 * np.sin(t * .6 + .6); gust = 1 + .6 * np.where((t > 24) & (t < 28.5), np.sin(np.pi * (t - 24) / 4.5) ** 2, 0)
ga, gb = key((0, .4), (8, .4), (8.4, .3), (12, .3), (12.4, .2), (20, .2), (21.5, .3), (22, .4), (30, .4)), key((0, .34), (8, .34), (8.4, .1), (12, .1), (12.4, .05), (20, .05), (21.5, .25), (22, .34), (30, .34))
bed = tvlp((loop('bed', (1, .87)) * ga * s1 + loop('bed2', (.97, .83)) * gb * s2) * gust, key((0, 2600), (8, 2600), (8.4, 800), (12, 800), (12.4, 480), (20, 480), (21.8, 2300), (30, 2600)))
roof = loop('roof', (1, .89)) * key((0, 0), (8, 0), (8.4, .5), (12, .5), (12.4, .3), (20.5, .3), (21.5, 0), (30, 0)) * (.8 + .2 * s2); gut = loop('gutter', (1,)) * key((0, .1), (3.5, .42), (8, .14), (11.8, .1), (12.2, 0), (30, 0))
Y = np.stack([bed + roof + gut * 1.2, bed + roof + gut * .55])
F = {k: [ld(f'{k}_{i}') for i in range(1, n + 1)] for k, n in (('drop', 5), ('tick', 4), ('pat', 4), ('plop', 4), ('plink', 4))}
def one(k, at, pan, d, v, r=None):
    x = F[k][rng.integers(len(F[k]))]; r = r or rng.uniform(.86, 1.16); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x) * v / (1 + d * d / 14) * (.45 + .55 * rng.random() if at else 1); i = int(at * FS); x = x[:N - i]; a = (pan + 1) * np.pi / 4
    Y[0, i:i + len(x)] += x * np.cos(a) * 1.2; Y[1, i:i + len(x)] += x * np.sin(a) * 1.2
def stream(a, b, rate, fn):
    q = a
    while True:
        q += -np.log(1 - rng.random()) / rate
        if q > b: return
        fn(q)
def open_(dump):
    def f(q):
        u = rng.random()
        if u < .3: one('plink', q, dump, rng.uniform(2, 3.5), .64)
        elif u < .5: one('pat', q, -.5 * dump, rng.uniform(1.5, 3), .8)
        else: one(['plop', 'drop', 'pat', 'plop'][rng.integers(4)], q, rng.uniform(-.85, .85), rng.uniform(1, 6.5), .8)
    return f
stream(0, 8, 4.5, open_(.7)); stream(8, 12, 3, lambda q: one('plink' if rng.random() < .45 else 'pat', q, rng.uniform(-.6, .6), rng.uniform(1.5, 3), 1.05)); stream(12.3, 21.5, .9, lambda q: one('tick' if rng.random() < .5 else 'pat', q, rng.uniform(.1, .7), 4, .55)); stream(21.5, 29.4, 4.5, open_(-.6))
for a, b, ev, pn, d, r in ((.8, 11.8, 2.3, .45, 2.2, .92), (1.6, 8, 3.1, -.6, 3, 1.02), (22.4, 29.5, 1.9, -.35, 2.5, .88)):   # the ledges: each its own slow beat
    q = a
    while q < b: one('plop' if d < 3 else 'drop', q, pn, d, 1.1, r * rng.uniform(.98, 1.02)); q += ev * rng.uniform(.9, 1.15)
th = ld('thunder'); i = int(23.5 * FS); m = min(len(th), N - i); Y[:, i:i + m] += th[:m] * .3
Y *= np.minimum(1, t / .8) * np.minimum(1, (30 - t) / 1.2); print('game rms %.4f' % np.sqrt((Y ** 2).mean())); pk = np.abs(Y).max(); Y *= .7 / pk; print('raised x%.1f for listening' % (.7 / pk))
S = np.abs(np.fft.rfft(Y.mean(0))) ** 2; f = np.fft.rfftfreq(N, 1 / FS); print('phone band (> 400 Hz): hiss over 5 kHz %.1f%%' % (100 * S[f > 5000].sum() / S[f > 400].sum()))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(FS), '-ac', '2', '-i', '-', '-b:a', '160k', OUT], input=Y.T.astype('<f4').tobytes(), check=True)
