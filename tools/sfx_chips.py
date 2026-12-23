#!/usr/bin/env python3
# tools/sfx_chips.py SRC_DIR OUT_DIR [--clip FILE.wav] -- the TRACK CHIPS' sounds (src/12zzs_chips.js): recorded-style metal (ElevenLabs sound effects, SRC_DIR: hit2, hit3, coins,
# jack, super, super2 .mp3; prompts in audio/AUDIO.md) mixed with a tuned synth.
#   chip_hit_1..3  the WEIGHT under every chip: a token slapped on steel, with a low thump. Never pitched up, so a long run stays heavy
#   chip_note_1    the NOTE, C5: a soft bell with a 30 ms grace note under it (the arcade part). The game plays it at 2^(step / 12): one step of the scale per chip
#   chip_jack_1    the TENTH: a fast C arpeggio, a slot bell ringing on, coins, a boom.   chip_super_1  the SUPER BOOST: a slam, then a jet that holds 4.5 s
#   chip_spill_1   chips knocked off the car
#   bal_pop_1..2  a thick rubber balloon bursts (noise + a slap; sources pop2, squeak)   bal_squeak_1  rubbed rubber   bal_crate_1  the cage lands   bal_snap_1  the string snaps, air hisses
import subprocess, sys, os, numpy as np
A = [a for a in sys.argv[1:3]]; SRC, OUT = A[0], A[1]; SR = 44100; TAU = 2 * np.pi
def load(n): x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', n, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64); return x
def trim(x, db=-32): on = np.where(np.abs(x) > np.abs(x).max() * 10 ** (db / 20))[0]; return x[max(0, on[0] - 60):]
def filt(x, lo=None, hi=None):   # a gentle FFT band
    X = np.fft.rfft(x, len(x) + 4096); f = np.fft.rfftfreq(len(x) + 4096, 1 / SR)
    if lo: X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: X *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X)[:len(x)]
def rate(x, r): n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def fade(x, d, c=2): n = int(d * SR); x = x[:n].copy(); x *= np.linspace(1, 0, len(x)) ** (1 / c); return x
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def bell(f, d, dec=.16, fm=1.1):
    n = int(d * SR); t = np.arange(n) / SR; m = np.sin(TAU * f * 2 * t) * fm * np.exp(-t / .05)
    return (np.sin(TAU * f * t + m) + .32 * np.sin(TAU * f * 2.0 * t) * np.exp(-t / .07) + .13 * np.sin(TAU * f * 3.01 * t) * np.exp(-t / .03)) * env(n, .002, dec) * np.clip((1 - np.arange(n) / n) / .4, 0, 1)
def thump(f, d): n = int(d * SR); t = np.arange(n) / SR; return np.sin(TAU * np.cumsum(f * (.55 + .45 * np.exp(-t / .03))) / SR) * env(n, .001, d * .3)
def put(b, x, at, g=1): i = int(at * SR); x = x[:max(0, len(b) - i)]; b[i:i + len(x)] += x * g
def norm(x): return x / (np.abs(x).max() + 1e-9)
def save(x, name, peak=.9, drive=1.2):
    x = np.tanh(norm(x) * drive); x = norm(x) * peak; n = int(.02 * SR); x[-n:] *= np.linspace(1, 0, n); tmp = os.path.join(OUT, name + '.f32'); x.astype(np.float32).tofile(tmp)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-b:a', '112k', os.path.join(OUT, name + '.mp3')], check=True); os.remove(tmp); print(name, round(len(x) / SR, 2), 's')
S = {k: norm(trim(load(os.path.join(SRC, k + '.mp3')))) for k in ('hit2', 'hit3', 'coins', 'jack', 'super', 'super2')}
C5 = 523.25; note = lambda s: C5 * 2 ** (s / 12)
for i, (a, ra, b, rb, th) in enumerate([('hit2', 1, 'hit3', 1.12, 150), ('hit3', .92, 'hit2', 1.2, 138), ('hit2', .88, 'hit3', 1, 164)], 1):
    x = np.zeros(int(.3 * SR)); put(x, fade(filt(rate(S[a], ra), 160, 7000), .28), 0, .8); put(x, fade(filt(rate(S[b], rb), 900, 8000), .12), .004, .45); put(x, thump(th, .16), 0, .75); save(x, f'chip_hit_{i}')
x = np.zeros(int(.62 * SR)); put(x, bell(note(-5), .07, .03, .6), 0, .5); put(x, bell(C5, .58), .03, 1); save(filt(x, 200, 6500), 'chip_note_1', .8, 1)
x = np.zeros(int(1.9 * SR))
for i, s in enumerate((0, 4, 7, 12, 16)): put(x, bell(note(s), .6, .2), .045 * i, .6)
for i in range(13): put(x, bell(note(12 if i % 2 else 16), .3, .07, 1.6), .24 + i * .062, .34 * (1 - i / 18))   # the slot bell
for s in (0, 7, 12): put(x, bell(note(s), 1.4, .5, .5), .24, .3)
put(x, filt(S['jack'], 120, 8500), .02, .55); put(x, fade(filt(S['coins'], 500, 8000), 1.2), .3, .4); put(x, thump(92, .5), .0, .9); save(x, 'chip_jack_1', .92, 1.3)
x = np.zeros(int(4.7 * SR)); a = np.minimum(1, np.arange(len(x)) / SR / .02); put(x, filt(S['super'], 45, 6500), 0, .8); put(x, filt(rate(S['super2'], .82), 40, 3500), .0, .6); x *= np.interp(np.arange(len(x)) / SR, [0, .35, .9, 3.6, 4.7], [1, .85, .55, .5, 0]); put(x, thump(70, .6), 0, 1.1); save(x, 'chip_super_1', .92, 1.5)
x = np.zeros(int(1.0 * SR)); put(x, fade(filt(S['coins'], 250, 7500), 1.0), 0, .9); put(x, thump(110, .25), 0, .7); put(x, bell(note(3), .2, .06), .0, .3); put(x, bell(note(-2), .25, .08), .09, .3); save(x, 'chip_spill_1')
if os.path.exists(os.path.join(SRC, 'squeak.mp3')):
    S.update({k: norm(trim(load(os.path.join(SRC, k + '.mp3')))) for k in ('pop2', 'squeak', 'crate', 'twang')}); rg = np.random.default_rng(11)
    for i, f in enumerate((210, 175), 1):
        x = np.zeros(int(.6 * SR)); n = int(.3 * SR); w = rg.uniform(-1, 1, n); put(x, filt(w, 300, 9000) * env(n, .0004, .012), 0, 1.5); put(x, filt(w[::-1], 150, 2200) * env(n, .001, .05), .002, 1.1); put(x, thump(f, .3), 0, 1.1)
        for k in range(5): put(x, filt(rg.uniform(-1, 1, 1800), 500, 4000) * env(1800, .001, .008), .07 + k * .035 + .008 * k * k, .5 * .7 ** k)   # the shreds flap
        put(x, fade(filt(S['pop2'], 200, 8000), .5), .0, .5); put(x, fade(rate(S['squeak'], 1.7), .12), .05, .16); save(x, f'bal_pop_{i}', .92, 1.6)
    save(fade(filt(S['squeak'], 300, 5500), .9), 'bal_squeak_1', .7, 1); x = np.zeros(int(.75 * SR)); put(x, fade(filt(S['crate'], 120, 7500), .7), 0, .9); put(x, thump(120, .2), 0, .6); save(x, 'bal_crate_1'); save(fade(filt(S['twang'], 150, 7000), 1.3), 'bal_snap_1', .8, 1)
if '--clip' in sys.argv:   # a ten-chip run at 30 m/s as the game plays it (its gains, rates, pans)
    P = {k: load(os.path.join(OUT, k + '.mp3')) for k in ('chip_hit_1', 'chip_hit_2', 'chip_hit_3', 'chip_note_1', 'chip_jack_1')}; SC = (0, 2, 4, 5, 7, 9, 11, 12, 14); L = np.zeros((int(5.2 * SR), 2)); rg = np.random.default_rng(3); t = .25
    def play(n, g, r, at, pan): x = rate(P[n], r) * g; a = (pan + 1) * np.pi / 4; i = int(at * SR); m = min(len(x), len(L) - i); L[i:i + m, 0] += x[:m] * np.cos(a) * 1.41; L[i:i + m, 1] += x[:m] * np.sin(a) * 1.41
    for i in range(10):
        pan = .25 * np.sin(i * .7)
        play(f'chip_hit_{i % 3 + 1}', .5, rg.uniform(.95, 1.05), t, pan)
        if i < 9: play('chip_note_1', .36, 2 ** (SC[i] / 12) * rg.uniform(.997, 1.003), t, pan)
        else: play('chip_jack_1', .8, 1, t, 0)
        t += .165
    L = np.tanh(L * 1.1) * .9; f = sys.argv[sys.argv.index('--clip') + 1]; L.astype(np.float32).tofile(f + '.f32'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', f + '.f32', f], check=True); os.remove(f + '.f32'); print('clip', f)
