#!/usr/bin/env python3
# tools/sfx_synthguns.py OUT_DIR -- the SYNTH gun set (build 827, his: "flip a switch and make all of the gun noises sound kind of like Geometry Wars
# weapons... cool sci-fi SYNTHWAVE CYBER weapons"). Every sound is SYNTHESISED OFFLINE here (numpy: oscillators, FM, filtered noise, a sub, a little
# bitcrush + a short echo) and rendered to mp3 -- no runtime synthesis. Arcade-shooter grammar: a bright pitch-dropping 'pew' core, a noise transient
# for the click, a sub 'thoom' for weight on the big guns. Each file is levelled to the loudness (RMS of its loud part) of the CLASSIC set it stands
# in for, so GN.vol keeps the same balance. Variations differ in pitch / FM / timbre so rapid fire never machine-guns one sample.
import subprocess, sys, os, numpy as np
OUT = sys.argv[1]; SR = 44100; rng = np.random.default_rng(827)
def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a, d, curve=4.0):  # attack a s, then an exponential-ish decay to 0 over the rest
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)); dec = np.clip((t - a) / max(d, 1e-4), 0, 1); return (e * (1 - dec) ** curve).astype(np.float32)
def sweep(f0, f1, d, k=6.0):  # exponential pitch drop f0 -> f1, curvature k
    t = t_(d); u = 1 - np.exp(-k * t / d); return f0 * (f1 / f0) ** (u / (1 - np.exp(-k)))
def osc(freq, kind='saw'):
    ph = np.cumsum(freq) / SR; x = ph % 1.0
    if kind == 'sin': return np.sin(2 * np.pi * ph)
    if kind == 'sq': return np.where(x < .5, 1.0, -1.0)
    if kind == 'tri': return 4 * np.abs(x - .5) - 1
    return 2 * x - 1
def fm(freq, ratio, idx_env):  # 2-op FM: a sine carrier modulated at ratio x carrier
    phm = np.cumsum(freq * ratio) / SR; mod = np.sin(2 * np.pi * phm) * idx_env; ph = np.cumsum(freq) / SR; return np.sin(2 * np.pi * ph + mod)
def noise(n): return rng.uniform(-1, 1, n).astype(np.float32)
def lp(x, fc):  # one-pole lowpass (fc can be an array)
    fc = np.broadcast_to(np.asarray(fc, float), x.shape); a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a[i]) * x[i] + a[i] * s; y[i] = s
    return y
def hp(x, fc): return x - lp(x, fc)
def crush(x, bits=7, keep=.35): q = 2 ** bits; return x * (1 - keep) + np.round(x * q) / q * keep
def echo(x, d=.09, g=.28, n=3):
    y = np.concatenate([x, np.zeros(int(d * n * SR))]); o = y.copy()
    for k in range(1, n + 1): s = int(d * k * SR); o[s:] += y[:len(y) - s] * g ** k
    return o
def fit(*parts):
    L = max(len(p) for p in parts); out = np.zeros(L, np.float32)
    for p in parts: out[:len(p)] += p
    return out
def classic_rms(name):  # the loud part's RMS of the classic file this stands in for
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(OUT, name + '.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    return rms_loud(x)
def rms_loud(x): hop = 441; e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)]); on = e[e > e.max() * .1]; return float(np.sqrt(np.mean(on ** 2)))
def save(x, name, ref):
    x = x / (np.abs(x).max() + 1e-9); g = classic_rms(ref) / (rms_loud(x) + 1e-9); x = np.tanh(x * g / .95) * .95
    n = int(.004 * SR); x[:n] *= np.linspace(0, 1, n); m = int(.02 * SR); x[-m:] *= np.linspace(1, 0, m)
    tmp = os.path.join(OUT, name + '.f32'); x.astype(np.float32).tofile(tmp)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-b:a', '96k', os.path.join(OUT, name + '.mp3')]); os.remove(tmp); print(name, round(len(x) / SR, 2))
def pew(f0, f1, d, kind='saw', fmr=0, fmi=0, click=.5, sub=0, subf=110, bright=9000, crunch=.25):
    n = int(d * SR); f = sweep(f0, f1, d); e = env(n, .002, d, 3.0)
    core = (fm(f, fmr, fmi * env(n, .001, d * .5, 2)) if fmr else osc(f, kind)) * e
    core = core + .35 * osc(f * 2.005, 'sq') * env(n, .001, d * .4, 4)   # an octave sparkle
    cl = hp(noise(int(.03 * SR)), 2500) * env(int(.03 * SR), .0005, .03, 3) * click
    sb = osc(sweep(subf * 1.6, subf * .55, d * 1.4, 4), 'sin') * env(int(d * 1.4 * SR), .002, d * 1.4, 2.2) * sub if sub else np.zeros(1)
    x = fit(lp(core, sweep(bright, bright * .25, d, 3)), cl, sb); return crush(x, 7, crunch)
# ---- per weapon ----
for i, (f0, f1, k) in enumerate([(1500, 240, 'saw'), (1350, 220, 'sq'), (1650, 260, 'saw'), (1420, 200, 'tri')], 1):
    save(echo(pew(f0, f1, .11, k, click=.6, sub=.35, subf=140), .07, .22, 2), f'gs_pistol_{i}', 'pistol_shot_1')
for i, (f0, f1) in enumerate([(2100, 520), (2300, 600), (1950, 480), (2200, 560)], 1):
    save(pew(f0, f1, .06, 'sq', click=.5, crunch=.35), f'gs_uzi_{i}', 'auto_shot_1')
for i, (f0, f1, r) in enumerate([(1100, 160, 1.5), (1250, 180, 2.0), (1000, 150, 1.0), (1180, 170, 2.5)], 1):
    save(pew(f0, f1, .13, fmr=r, fmi=4, click=.7, sub=.45, subf=120, bright=7000), f'gs_auto_{i}', 'auto_shot_1')
for i, (f0, r) in enumerate([(2400, 1.5), (2100, 2.0), (2700, 1.0)], 1):   # RIFLE: the big release 'pew-THOOM'
    z = pew(f0, 120, .32, fmr=r, fmi=6, click=1.0, sub=1.0, subf=95, bright=10000, crunch=.2)
    boom = lp(noise(int(.45 * SR)), sweep(3000, 200, .45, 4)) * env(int(.45 * SR), .002, .45, 2.5) * .6
    save(echo(fit(z, boom), .11, .3, 3), f'gs_rifle_{i}', 'rifle_shot_1')
for i in range(1, 4):   # SHOTGUN: a chunky burst -- 5 detuned zaps at once + a noise blast + sub
    zs = [pew(rng.uniform(900, 1500), rng.uniform(140, 260), rng.uniform(.12, .2), rng.choice(['saw', 'sq']), click=.3, crunch=.3) for _ in range(5)]
    bl = lp(noise(int(.3 * SR)), sweep(5000, 300, .3, 4)) * env(int(.3 * SR), .001, .3, 2.5)
    sb = osc(sweep(150, 45, .4, 4), 'sin') * env(int(.4 * SR), .002, .4, 2) * 1.2
    save(echo(fit(*[z * .5 for z in zs], bl, sb), .08, .25, 2), f'gs_shotgun_{i}', 'rifle_shot_1')
for i, (a, b) in enumerate([(180, 900), (160, 780)], 1):   # ROCKET LAUNCH: an ignition thump + a rising synth whoosh
    n = int(1.0 * SR); wh = lp(hp(noise(n), 300), sweep(800, 6000, 1.0, 2)) * env(n, .05, 1.0, 1.5)
    rs = osc(sweep(a, b, .8, 2), 'saw') * env(int(.8 * SR), .01, .8, 2) * .35; th = osc(sweep(160, 50, .3, 4), 'sin') * env(int(.3 * SR), .002, .3, 2)
    save(fit(wh, lp(rs, 2500), th), f'gs_rocket_{i}', 'launch_1')
for i, (b0, gap) in enumerate([(1760, .07), (1980, .06)], 1):   # SEEKERS: a short whoosh + three lock beeps rising
    n = int(.4 * SR); wh = lp(hp(noise(n), 500), sweep(1200, 7000, .4, 2)) * env(n, .02, .4, 2) * .7
    bp = [np.concatenate([np.zeros(int((.05 + k * gap) * SR)), osc(np.full(int(.045 * SR), b0 * 2 ** (k * 4 / 12)), 'sq') * env(int(.045 * SR), .002, .045, 1.5) * .35]) for k in range(3)]
    save(fit(wh, *bp), f'gs_seek_{i}', 'launch_1')
for i, (f0, d) in enumerate([(70, 1.3), (60, 1.5), (80, 1.2)], 1):   # EXPLOSION: a noise blast sweeping down + a crunchy sub + a bitcrushed crackle tail
    n = int(d * SR); bl = lp(noise(n), sweep(6000, 120, d, 5)) * env(n, .003, d, 2.2)
    sb = osc(sweep(f0 * 2, f0 * .45, d, 4), 'sin') * env(n, .003, d, 1.8) * 1.4
    ck = crush(hp(noise(n), 1500) * (rng.random(n) < .03) * env(n, .05, d, 1.5), 4, 1.0) * .4
    save(echo(fit(bl, sb, ck), .13, .25, 3), f'gs_boom_{i}', 'xboom_1')
for i, (a, b) in enumerate([(500, 1400), (560, 1600)], 1):   # GRENADE THROW: a rising square chirp + a soft whoosh
    c = osc(sweep(a, b, .14, -3), 'sq') * env(int(.14 * SR), .003, .14, 2) * .4; w = lp(hp(noise(int(.18 * SR)), 600), 4000) * env(int(.18 * SR), .02, .18, 2) * .5
    save(fit(lp(c, 5000), w), f'gs_throw_{i}', 'throw_1')
# ---- MG / MINIGUN: a synth 'brrrt' -- the same machinery as tools/sfx_mg.py (seamless circular loop + 0.1 s wrap pad; start = a rising whine + kick; tail)
P, N = .04, 35; L = int(P * N * SR); loop = np.zeros(L, np.float32)
for k in range(N):
    z = pew(rng.uniform(900, 1100), rng.uniform(180, 230), .07, 'saw', click=.4, sub=.3, subf=110, crunch=.3) * rng.uniform(.8, 1.0)
    at = int((k + rng.uniform(-.06, .06)) * P * SR) % L; idx = (np.arange(len(z)) + at) % L; np.add.at(loop, idx, z)
def save_raw(x, name, ref, pad=0):
    x = x / (np.abs(x).max() + 1e-9); g = classic_rms(ref) / (rms_loud(x) + 1e-9); x = (np.tanh(x * g / .95) * .95).astype(np.float32)
    if pad: p = int(pad * SR); x = np.concatenate([x[-p:], x, x[:p]])
    tmp = os.path.join(OUT, name + '.f32'); x.tofile(tmp); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-b:a', '80k', os.path.join(OUT, name + '.mp3')]); os.remove(tmp); print(name, round(len(x) / SR, 2))
save_raw(loop, 'mg_s_loop', 'mg_f_loop', pad=.1)
wl = .35; st = fit(osc(sweep(150, 900, wl, -2), 'saw') * env(int(wl * SR), .02, wl, .6) * .25, np.concatenate([np.zeros(int(wl * SR)), pew(1100, 200, .09, 'saw', click=.8, sub=.6, subf=110) * 1.4]),
                np.concatenate([np.zeros(int((wl + P) * SR)), pew(1000, 210, .07, 'saw', click=.4, sub=.3)]), np.concatenate([np.zeros(int((wl + 2 * P) * SR)), pew(1050, 190, .07, 'saw', click=.4, sub=.3)]))
save_raw(lp(st, 9000), 'mg_s_start', 'mg_f_loop')
tl = fit(echo(pew(1000, 150, .2, 'saw', click=.6, sub=.6, subf=100), .1, .35, 4), osc(sweep(900, 120, .9, 3), 'saw') * env(int(.9 * SR), .01, .9, 1.5) * .2)
save_raw(lp(tl, 7000), 'mg_s_tail', 'mg_f_loop')
print('MG lead', round(wl + 3 * P, 4), 'len', round(P * N, 4))
