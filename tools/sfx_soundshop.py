#!/usr/bin/env python3
"""THE SOUND SHOP's sounds (12zwb_soundshop; Colin: "a more stylized gunshot, one that's a little easier on the ears ... having options might be nice").
  python3 tools/sfx_soundshop.py pistol <dir of the source takes>   -> audio/opt/ps_<k>_<1..4>.jxa
  python3 tools/sfx_soundshop.py knock <the same dir>               -> audio/knock_soft_<1..3> (.jxa + .mp3: a set of the game's own)
  python3 tools/sfx_soundshop.py engine                             -> audio/opt/eng_<k>_<lo|hi>.jxa (made here from nothing: a pulse per cylinder, no source files)
PISTOL sources: ElevenLabs sound effects made for this game (audio/CREDITS.txt): thup2, pop1, pop2, snap1, snap2, punch1, punch2, knock2 (.mp3 takes, several hits each).
What he rejected before, so not here: the 'pew' synths (gs_*), the sci-fi types (gn_*), two .22 recordings. These are real soft things being hit: a tube, a cork, a taped drum, a bag, a log.
Rules: under .25 s, the body at 120-250 Hz + warm overtones to ~900 Hz (a phone's speaker has nothing under ~300), under 3 % of the energy at 2-5 kHz, no ring, no falling tone.
Levels: matched to pistol_shot_* at the same volume in a fast run, K-weighted, half on a flat speaker and half through a phone's (PHONE below), then a little under it (12zwb SSH.psVol).
Only the CHOSEN option is ever fetched, so these are .jxa only (no .mp3 twin), 8-bit mu-law."""
import glob, os, struct, subprocess, sys
import numpy as np
from scipy import signal
FS = 44100; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'); OUT = os.path.join(ROOT, 'opt'); RATE = 22050


def load(p, fs=FS): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-ac', '1', '-ar', str(fs), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=FS, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=FS, output='sos'), x)
def kw(x, fs=FS):   # ITU-R BS.1770 K weighting
    b, a = pk_shelf(fs); x = signal.lfilter(b, a, x); return signal.sosfilt(signal.butter(2, 38, 'high', fs=fs, output='sos'), x)
def pk_shelf(fs):
    f0, G, Q = 1681.97, 3.99984, .70718; K = np.tan(np.pi * f0 / fs); Vh = 10 ** (G / 20); Vb = Vh ** .49967; a0 = 1 + K / Q + K * K
    return [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
def PHONE(x, fs=FS): return signal.sosfilt(signal.butter(2, [320, 9000], 'band', fs=fs, output='sos'), x)   # a phone's speaker, roughly
def loud(x, phone, fs=FS): y = kw(PHONE(x, fs) if phone else x, fs); return 10 * np.log10(np.mean(y ** 2) + 1e-12)
def run(shots, gap=.15, n=12, rng=None):
    y = np.zeros(int(FS * (gap * n + .5)))
    for i in range(n): s = shots[i % len(shots)]; o = int(i * gap * FS); s = s[:len(y) - o]; y[o:o + len(s)] += s
    return y[:int(FS * gap * n)]


def jxa(path, x, fs):   # JXA2 (tools/jxa_pack.py): 8-bit mu-law, one a sample
    y = np.clip(signal.resample_poly(x, RATE, fs) if fs != RATE else x, -1, 1); mu = np.sign(y) * np.log1p(255 * np.abs(y)) / np.log(256)
    os.makedirs(OUT, exist_ok=True); open(path, 'wb').write(b'JXA2' + struct.pack('<II', RATE, len(y)) + bytes(4) + np.round(mu * 127).astype(np.int8).tobytes())


def pistol(src):
    T = {k: load(os.path.join(src, k + '.mp3')) for k in ['thup2', 'pop1', 'pop2', 'snap1', 'snap2', 'punch1', 'punch2', 'knock2']}
    def cut(k, at, rate=1.0, dur=.3, bend=0.0, bt=.05):   # one hit, played at `rate`, the pitch rising by `bend` over bt s
        n = int(dur * FS); r = rate * (1 + bend * (1 - np.exp(-np.arange(n) / FS / bt))); p = at * FS + np.cumsum(r); x = T[k]; y = np.interp(p, np.arange(len(x)), x, right=0); return y / (np.abs(y).max() + 1e-9)
    rng = np.random.default_rng(7)
    def air(f0, f1, d, seed): r = np.random.default_rng(seed); n = int(.3 * FS); t = np.arange(n) / FS; y = signal.sosfilt(signal.butter(2, [f0, f1], 'band', fs=FS, output='sos'), r.standard_normal(n)); return y / np.abs(y).max() * (1 - np.exp(-t / .002)) * np.exp(-t / d)
    def pk(x, f, g, q=.8): A = 10 ** (g / 40); w = 2 * np.pi * f / FS; al = np.sin(w) / 2 / q; c = -2 * np.cos(w); return signal.lfilter([1 + al * A, c, 1 - al * A], [1 + al / A, c, 1 - al / A], x)
    def fin(x, drive, top, d, end, low=95, mid=(520, 9), lim=1.6, hold=.03):   # warm (soft clip = overtones), lifted where a phone can play it, dense, dark, short
        t = np.arange(len(x)) / FS; x = hp(x, low); x = x / np.abs(x).max(); x = np.tanh(x * drive + .25) - np.tanh(.25); x = pk(hp(x, low), *mid); x /= np.abs(x).max(); x = lp(np.tanh(x * lim), top, 4)
        x = x * np.where(t < hold, 1, np.exp(-(t - hold) / d)); n = int(end * FS); x = x[:n].copy(); f = int(.03 * FS); x[-f:] *= np.linspace(1, 0, f) ** 2; a = int(.0008 * FS); x[:a] *= np.linspace(0, 1, a); return x / np.abs(x).max()
    K = {
        'thup': [fin(cut('thup2', a, r) + .30 * air(260, 900, .035, 11 + i) , 2.6, 1300, .07, .21, mid=(330, 10), lim=1.8, hold=.045) for i, (a, r) in enumerate([(.075, 1.8), (1.735, 1.72), (.075, 1.92), (1.735, 1.84)])],
        'pop': [fin(cut('pop2', 0, r, bend=.32) + .30 * lp(cut('pop1', a, .5), 1300), 3.2, 1900, .04, .15, mid=(640, 20), lim=2.4, hold=.04) for r, a in [(1.0, .025), (1.09, .455), (.94, .895), (1.04, 1.185)]],
        'snap': [fin(m * cut('snap1', .018, r) + (1 - m) * cut('snap2', .018, r2), 1.8, 2300, .05, .18, 110, mid=(700, 9), lim=1.7) for m, r, r2 in [(.6, 1.0, 1.0), (.45, 1.06, .95), (.7, .95, 1.05), (.55, 1.03, 1.1)]],
        'punch': [fin(.8 * cut('punch2', a, r) + .55 * cut('punch1', b, r2), 2.8, 1500, .08, .24, 85, mid=(520, 11), lim=1.9, hold=.04) for a, r, b, r2 in [(.137, 1.12, .645, .9), (1.287, 1.16, 1.697, .95), (.137, 1.22, 2.237, .85), (1.287, 1.05, .645, 1.0)]],
        'knock': [knock(cut, fin, a, r, b, j) for a, r, b, j in [(.405, .52, .72, 0), (.21, .54, .405, .008), (.72, .57, .21, -.006), (.01, .5, .72, .004)]],
    }
    C = [load(p) for p in sorted(glob.glob(os.path.join(ROOT, 'pistol_shot_*.mp3')))]; L = lambda S: (loud(run(S), 0), loud(run(S), 1)); c = L(C)
    print('classic  run flat %.1f phone %.1f' % c)
    c = (c[0] + 20 * np.log10(.55), c[1] + 20 * np.log10(.55)); print('  in play (volume .55): flat %.1f phone %.1f' % c)
    for k, S in K.items():   # peak .98 in the file; VOL = what the game plays it at
        l = L([s * .98 for s in S]); g = 10 ** (((c[0] - l[0]) * .5 + (c[1] - l[1]) * .5 - 1.5) / 20); VOL = min(g, 1.0); print('  %s: vol %.2f' % (k, VOL) + (' (wanted %.2f)' % g if g > 1 else '')); S = [s * .98 for s in S]; pk = .98; l = [q + 20 * np.log10(VOL) for q in L(S)]
        X = np.abs(np.fft.rfft(S[0], 1 << 15)) ** 2; f = np.fft.rfftfreq(1 << 15, 1 / FS); b = lambda a, z: 100 * X[(f >= a) & (f < z)].sum() / X.sum()
        print('%-8s run flat %.1f phone %.1f | peak %.2f | %.0f ms | <120 %.0f%% 120-250 %.0f%% 250-900 %.0f%% 900-2k %.1f%% 2-5k %.2f%%' % (k, *l, pk, len(S[0]) / FS * 1000, b(0, 120), b(120, 250), b(250, 900), b(900, 2000), b(2000, 5000)))
        for i, s in enumerate(S): jxa(os.path.join(OUT, 'ps_%s_%d.jxa' % (k, i + 1)), np.clip(s / max(1, pk / .98), -1, 1), FS)


def knock(cut, fin, a, r, b, j):   # the log + a dull wooden 'tk' behind it (never metal)
    x = fin(cut('knock2', a, r) + .5 * cut('thup2', .075, 1.3), 3.4, 1700, .06, .2, mid=(620, 15), lim=2.2, hold=.04); t = fin(cut('knock2', b, 1.25), 1, 1100, .012, .06, 200); o = int((.082 + j) * FS); x[o:o + len(t)] += .13 * t; return x



# ---- ENGINES: every loop is built on a circle (pulses added with wrap-around, every filter done on the whole circle at once), so there is no seam to hear. Each firing differs a little,
# the two loops of an engine have different lengths, and the game wanders their speed: nothing repeats on the ear. The lo loop is the engine at `f` firings / s, the hi loop at its own `f`;
# the game crossfades them at the same firing rate (12zwb SSH.eng: keep the two f in step with the table there).
def circ(x, H): n = len(x); return np.fft.irfft(np.fft.rfft(x) * H(np.fft.rfftfreq(n, 1 / FS)), n)
def reso(f, peaks, top, low=55, sl=4, tilt=None): g = np.zeros_like(f) + .12; [g.__iadd__(a / (1 + ((f - c) / (w / 2)) ** 2)) for c, w, a in peaks]; g = g * np.minimum(3.2, (f + 20) / 210) ** tilt if tilt else g; return g / np.sqrt(1 + (f / top) ** (2 * sl)) / np.sqrt(1 + (low / np.maximum(f, 1e-6)) ** 6)
def smooth(rng, n, k): w = np.convolve(np.tile(rng.standard_normal(n), 3), np.hanning(k + 2)[1:-1], 'same')[n:2 * n]; return w / (w.std() + 1e-9)
def firing(f, sec, pat, seed, jit=.03, var=.12, width=.32, noise=.3, off=None):   # pat = loudness per cylinder; off = its place in the cycle (0..1, uneven = a lumpy idle)
    rng = np.random.default_rng(seed); c = len(pat); cyc = round(sec * f / c); N = cyc * c; n = int(round(N / f * FS)); y = np.zeros(n); per = n / N; A = 1 + var * smooth(rng, N, 3); J = jit * smooth(rng, N, 5)
    for k in range(N):
        i = k % c; at = (k // c + (off[i] if off is not None else i / c)) * c * per + J[k] * per; m = int(per * 2.2); t = np.arange(m) / per; u = t / width
        p = u * np.exp(1 - u) * (1 + 0 * t) - .35 * np.maximum(0, (t - .45)) * np.exp(-(t - .45) * 5) * 3; p = p + noise * rng.standard_normal(m) * np.exp(-u * 1.1) * np.minimum(1, u * 3)
        q = (int(at) + np.arange(m)) % n; np.add.at(y, q, p * pat[i] * A[k])
    return y - y.mean()
def norm(x, drive=0): x = x / (np.sqrt(np.mean(x ** 2)) * 3.2); x = np.tanh(x * drive) / np.tanh(drive) if drive else x; x = x - x.mean(); return x
def partials(f, sec, L, seed, vib=.0):   # soft sines; each breathes on its own; whole turns only = no seam
    rng = np.random.default_rng(seed); n = int(round(round(sec * f) / f * FS)); T = n / FS; t = np.arange(n) / FS; y = np.zeros(n)
    for r, a in L:
        for d in (-1, 0, 1): k = round(f * r * T) + d * (1 + int(r * 1.2)); ph = rng.uniform(0, 6.28); y += a * (1 if d == 0 else .45) * np.sin(2 * np.pi * k / T * t + ph) * (1 + .18 * np.sin(2 * np.pi * rng.integers(1, 5) / T * t + rng.uniform(0, 6.28)))
    return y
def bubbles(rate, sec, seed, f0, f1):   # the squid: round little bubbles, each a soft note that rises and stops
    rng = np.random.default_rng(seed); N = int(rate * sec); n = int(sec * FS); y = np.zeros(n)
    for k in range(N):
        at = int((k + .28 * rng.uniform(-1, 1)) / N * n); f = np.exp(rng.uniform(np.log(f0), np.log(f1))); d = min(.16, 1.25 / rate) * (f0 / f) ** .3 * rng.uniform(.8, 1.25); m = int(d * 1.6 * FS); t = np.arange(m) / FS; fr = f * (1 + .85 * (t / d) ** 1.6)
        q = np.sin(2 * np.pi * np.cumsum(fr) / FS) * np.sin(np.pi * np.minimum(1, t / (d * 1.6))) ** 1.3 * np.exp(-t / d * .8); np.add.at(y, (at + np.arange(m)) % n, q * rng.uniform(.55, 1) * (f0 / f) ** .35)
    return y


def engine():
    V8 = [1, .62, .9, .42, .78, 1, .5, .7]; OFF = [0, .118, .25, .392, .5, .612, .75, .884]
    E = {
        'burble': [(40, norm(circ(firing(40, 6.4, V8, 1, .035, .16, .42, .3, OFF), lambda f: reso(f, [(105, 70, 1), (230, 120, .8), (430, 220, .5), (760, 300, .2)], 1000, tilt=1.5)), 1.6)),
                   (104, norm(circ(firing(104, 5.3, V8, 2, .02, .1, .36, .25, OFF), lambda f: reso(f, [(120, 90, .8), (260, 150, .9), (470, 260, .7), (820, 380, .3)], 1300, tilt=1.5)), 1.6))],
        'hum': [(110, norm(partials(110, 6.1, [(1, .7), (1.5, .3), (2, .8), (3, .5), (4, .32), (5, .14), (6, .08)], 3) + .10 * circ(np.random.default_rng(4).standard_normal(int(round(round(6.1 * 110) / 110 * FS))), lambda f: reso(f, [(420, 300, 1)], 700)) * 6)),
                (220, norm(partials(220, 5.2, [(.5, .3), (1, 1), (1.5, .32), (2, .62), (3, .26), (4, .08)], 5) + .10 * circ(np.random.default_rng(6).standard_normal(int(round(round(5.2 * 220) / 220 * FS))), lambda f: reso(f, [(640, 420, 1)], 1000)) * 7))],
        'kart': [(38, norm(circ(firing(38, 5.7, [1, .86], 7, .05, .2, .2, .35), lambda f: reso(f, [(190, 90, .8), (390, 160, 1), (690, 240, .55), (1150, 380, .2)], 1350, 90, tilt=1.15)), 1.8)),
                 (112, norm(circ(firing(112, 4.7, [1, .9], 8, .025, .12, .22, .3), lambda f: reso(f, [(230, 130, .8), (450, 220, 1), (780, 300, .5), (1200, 400, .15)], 1450, 100, tilt=1.2)), 1.8))],
        'turbo': [(50, norm(circ(firing(50, 6.2, [1, .93, .97, .9, .98, .94], 9, .012, .06, .5, .16), lambda f: reso(f, [(100, 70, 1), (205, 110, .9), (330, 160, .6), (560, 240, .3)], 760, tilt=1.7)), 2)),
                  (128, norm(circ(firing(128, 5.1, [1, .94, .97, .9, .98, .95], 10, .01, .05, .42, .16), lambda f: reso(f, [(130, 100, .9), (260, 140, 1), (400, 220, .7), (680, 300, .3)], 980, tilt=1.7)), 2))],
        'squid': [(7, norm(circ(bubbles(7, 7.0, 11, 170, 330), lambda f: reso(f, [(260, 420, 1)], 1000, 90)), 1.2)),
                  (19, norm(circ(bubbles(19, 5.6, 12, 210, 520), lambda f: reso(f, [(360, 560, 1)], 1200, 110)), 1.4))],
    }
    for k, P in E.items():
        for nm, (f, x) in zip(('lo', 'hi'), P):
            m = int(round(len(x) * RATE / FS)); x = np.fft.irfft(np.fft.rfft(x)[:m // 2 + 1], m) * m / len(x)   # to the file's rate, still on the circle
            l = (loud(x, 0, RATE) + loud(x, 1, RATE)) / 2; x = x * 10 ** ((-20 - l) / 20); q = np.abs(x).max(); s = min(1, .97 / q); jxa(os.path.join(OUT, 'eng_%s_%s.jxa' % (k, nm)), x * s, RATE)
            X = np.abs(np.fft.rfft(x)) ** 2; ff = np.fft.rfftfreq(m, 1 / RATE); b = lambda a, z: 100 * X[(ff >= a) & (ff < z)].sum() / X.sum()
            print('%-7s %s f %3d  %.2f s  scale %.2f peak %.2f | <120 %.0f%% 120-300 %.0f%% 300-1k %.0f%% 1-4k %.1f%% | seam %.3f of %.3f' % (k, nm, f, m / RATE, s, q * s, b(0, 120), b(120, 300), b(300, 1000), b(1000, 4000), abs(x[0] - x[-1]), np.abs(np.diff(x)).max()))


def softknock(src):   # audio/knock_soft_1..3: what 'imp_knock' plays now (the old stone_knock_a / b were 6 kHz ticks: 75-91 % of their energy over 5 kHz)
    x = load(os.path.join(src, 'knock2.mp3'))
    for i, (at, r) in enumerate([(.405, .82), (.21, .76), (.72, .88)]):
        n = int(.16 * FS); y = np.interp(at * FS + np.arange(n) * r, np.arange(len(x)), x); t = np.arange(n) / FS; y = lp(hp(y, 120), 1100, 3); y *= np.where(t < .02, 1, np.exp(-(t - .02) / .035)); y[:40] *= np.linspace(0, 1, 40); y[-900:] *= np.linspace(1, 0, 900); y *= .8 / np.abs(y).max()
        p = os.path.join(ROOT, 'knock_soft_%d' % (i + 1)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(FS), '-ac', '1', '-i', '-', '-b:a', '96k', p + '.mp3'], input=y.astype(np.float32).tobytes(), check=True); jxa(p + '.jxa', y, FS)


if __name__ == '__main__':
    {'pistol': lambda: pistol(sys.argv[2]), 'knock': lambda: softknock(sys.argv[2]), 'engine': engine}[sys.argv[1]]()
