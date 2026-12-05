#!/usr/bin/env python3
# CUTE VOICE SET (PINK, build 914): a smaller, lighter, more anime girl voice (qv_*).
# Source: Cici Fyre's CC0 "RPG Voice Starter Pack", TYPE 1 (cutesy) + TYPE 2 (medium) takes (audio/CREDITS.txt).
# The pack has no "cute anime" performer, so every take is re-voiced with the WORLD vocoder (pyworld), the same way as the BRUTE set but upward.
# WORLD splits a take into pitch, formants and breath, and each is moved on its own:
#   * pitch    UP to a target median T (about 470-560 Hz), with a little lift at the end of each effort ("hup!")
#   * formants UP by only ~6-9% (the envelope is read at f*FW, with FW < 1): a smaller throat. A plain speed-up moves formants by the same
#              ~30-40% as the pitch, and that is the chipmunk sound. Here the formants move about a quarter as far as the pitch.
#   * breath   aperiodicity eased a little in the 1-5 kHz band: sweeter, less rasp; a touch of air on top is kept so it doesn't go synthetic
#   * size     efforts slightly shortened (a smaller voice speaks quicker)
# GIGGLE (taunt / pickup): there's no giggle in the pack, so it's built. A short voiced vowel from a "healed" take is tiled into 4-5 quick pulses
# ("hehehe"), with breathy gaps and a falling pitch step per pulse. Each pulse keeps the real voice's envelope.
# Usage: PYLIB=<dir with pyworld> python3 -I tools/sfx_voice_cute.py <dir holding "RPG Voice Starter Pack"> audio
import sys, os, subprocess, json
if os.environ.get('PYLIB'): sys.path.append(os.environ['PYLIB'])  # (python -I ignores PYTHONPATH)
import numpy as np
import pyworld as pw

SRC, OUT = sys.argv[1], sys.argv[2]
RV = os.path.join(SRC, 'RPG Voice Starter Pack')
FS = 44100; FP = 5.0
rng = np.random.default_rng(912)

def load(t, name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(RV, 'Type %d' % t, name), '-ac', '1', '-ar', str(FS), '-f', 'f64le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float64).copy()

def analyse(x):
    f0, t = pw.harvest(x, FS, f0_floor=120, f0_ceil=1100, frame_period=FP)
    return f0, pw.cheaptrick(x, f0, t, FS), pw.d4c(x, f0, t, FS)

def warp(sp, ap, FW, sweet):
    nb = sp.shape[1]; fr = np.arange(nb) * (FS / 2) / (nb - 1)
    src = np.minimum(fr * FW, FS / 2)
    sp2 = np.array([np.interp(src, fr, row) for row in sp])
    ap2 = np.array([np.interp(src, fr, row) for row in ap])
    band = np.clip((fr - 1000) / 800, 0, 1) * np.clip((5500 - fr) / 1500, 0, 1)
    ap2 = np.clip(ap2 * (1 - sweet * band[None, :]), 0, .999)
    return sp2, ap2

def retime(arrs, f0, k):
    n = len(f0); n2 = max(2, int(n * k)); q = np.linspace(0, n - 1, n2); idx = np.arange(n)
    v = np.interp(q, idx, (f0 > 0).astype(float)) >= .5
    f = np.interp(q, idx, f0); f[~v] = 0
    return [np.array([np.interp(q, idx, a[:, j]) for j in range(a.shape[1])]).T.copy() for a in arrs], f

def synth(f0, sp, ap):
    return pw.synthesize(np.ascontiguousarray(f0), np.ascontiguousarray(sp), np.ascontiguousarray(ap), FS, FP)

def cute(x, T=500, FW=.93, sweet=.35, speed=.92, lift=.08, trim=None, contour=None):
    if trim: x = x[:int(trim * FS)]
    f0, sp, ap = analyse(x)
    v = f0[f0 > 0]; PF = float(np.clip(T / np.median(v), 1.08, 1.95))  # (always at least +1.3 st: never just a Type 1 take as-is = PEACHES) if len(v) else 1.3
    sp2, ap2 = warp(sp, ap, FW, sweet)
    (sp2, ap2), f0 = retime([sp2, ap2], f0, speed)
    n = len(f0); ph = np.linspace(0, 1, n)
    shape = 1 + lift * np.clip((ph - .55) / .45, 0, 1)            # a little upward flick at the end ("hup!")
    if contour is not None: shape = shape * np.interp(ph, np.linspace(0, 1, len(contour)), contour)
    w = 1 + .012 * np.interp(np.arange(n) / 8, np.arange(n // 8 + 2), rng.standard_normal(n // 8 + 2))
    f02 = np.where(f0 > 0, f0 * PF * shape * w, 0)
    return synth(f02, sp2, ap2), f0, f02

def giggle(x, pulses=5, T=560, step=.94, FW=.92, pulse=.075, gap=.05):
    f0, sp, ap = analyse(x)
    vi = np.where(f0 > 0)[0]
    if len(vi) < 10: raise SystemExit('no voiced frames for the giggle')
    # the steadiest voiced stretch: the middle of the longest voiced run
    runs = np.split(vi, np.where(np.diff(vi) > 1)[0] + 1); r = max(runs, key=len); mid = r[len(r) // 2]
    L = int(pulse * 1000 / FP); a = max(r[0], mid - L // 2); seg = slice(a, a + L)
    sp2, ap2 = warp(sp, ap, FW, .3)
    med = float(np.median(f0[seg][f0[seg] > 0]))
    G = int(gap * 1000 / FP); F, S, A = [], [], []
    breath_sp = sp2[seg].mean(0) * .02; breath_ap = np.full(sp.shape[1], .999)
    for i in range(pulses):
        k = T * (step ** i) / med
        env = np.sin(np.linspace(0, np.pi, L)) ** .6
        F.append(np.where(f0[seg] > 0, f0[seg], med) * k * (1 + .05 * np.linspace(1, -1, L)))
        S.append(sp2[seg] * (env[:, None] ** 2 * (1 - .1 * i) + 1e-6)); A.append(ap2[seg])
        g = G + int(rng.integers(-2, 3))
        F.append(np.zeros(g)); S.append(np.tile(breath_sp, (g, 1))); A.append(np.tile(breath_ap, (g, 1)))
    return synth(np.concatenate(F), np.vstack(S), np.vstack(A))

def write(name, y, tail=None):
    y = y / (np.max(np.abs(y)) + 1e-9) * .9
    if tail:
        n = int(tail * FS); y = y[:n]; fl = min(len(y), int(.04 * FS)); y[-fl:] *= np.linspace(1, 0, fl)
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    af = ('highpass=f=160,equalizer=f=320:t=q:w=1:g=-2,highshelf=f=6500:g=1.5,'
          'acompressor=threshold=0.2:ratio=2.5:attack=3:release=80:makeup=1.5,alimiter=limit=0.89:level=false,'
          'silenceremove=start_periods=1:start_threshold=0.004')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-af', af,
                    '-ar', '44100', '-ac', '1', '-b:a', '96k', os.path.join(OUT, name + '.mp3')], input=pcm, check=True)

def stats(y):
    Y = np.abs(np.fft.rfft(y * np.hanning(len(y)))) ** 2; f = np.fft.rfftfreq(len(y), 1 / FS); m = (f > 120) & (f < 9000)
    return float((Y[m] * f[m]).sum() / Y[m].sum())

# (type, file, params, tail). T = target median pitch.
# Mostly TYPE 2 (the medium performer: only CYANIDE's kiai uses it, untouched) lifted ~+6..+10 st; a few TYPE 1 takes (PEACHES' own) lifted a little more.
AT = [(2, 'attack%d.wav' % n) for n in (1, 2, 3)] + [(1, 'attack1.wav'), (2, 'attack1.wav'), (2, 'attack3.wav')]
JU = [(2, 'jump%d.wav' % n) for n in (1, 2, 3)] + [(1, 'jump2.wav'), (1, 'jump3.wav'), (2, 'jump1.wav')]
DM = [(2, 'damaged%d.wav' % n) for n in (1, 2, 3)] + [(2, 'damaged3.wav'), (2, 'damaged1.wav'), (2, 'damaged2.wav')]
HL = [(1, 'healed%d.wav' % n) for n in (1, 2, 3)] + [(2, 'healed%d.wav' % n) for n in (1, 2, 3)]
SLOTS = {
  'qv_kiai':  [(t, f, dict(T=500 + 15 * i, FW=.93 - .004 * i), .5) for i, (t, f) in enumerate(AT)],
  'qv_big':   [(t, f, dict(T=540, FW=.92, speed=1.05, lift=.14), .75) for t, f in AT[:4]],
  'qv_light': [(t, f, dict(T=510, FW=.93, speed=.88), .38) for t, f in JU[:4]],
  'qv_jump':  [(t, f, dict(T=520 + 10 * i, FW=.93, speed=.85, lift=.12), .35) for i, (t, f) in enumerate(JU)],
  'qv_djump': [(t, f, dict(T=580, FW=.92, speed=.82, lift=.16), .35) for t, f in (JU[1], JU[4], AT[0])],
  'qv_land':  [(t, f, dict(T=470, FW=.94, speed=.8, lift=0, trim=.22), .2) for t, f in (JU[0], (1, 'jump3.wav'), JU[3])],
  'qv_hurtl': [(t, f, dict(T=600 + 25 * (i % 3), FW=.92 - .01 * (i // 3), speed=.85, lift=.1, trim=.4), .32) for i, (t, f) in enumerate(DM)],            # "eep!"
  'qv_hurth': [(t, f, dict(T=530 + 20 * i, FW=.93, speed=.95, lift=0, contour=[1.05, 1.0, .88]), .6) for i, (t, f) in enumerate(DM[:4])],
  'qv_down':  [(t, f, dict(T=500, FW=.93, speed=1.15, lift=0, contour=[1.1, 1.0, .8, .66]), 1.4) for t, f in (DM[1], DM[0])],
  'qv_pickup': [(t, f, dict(T=560, FW=.92, speed=.85, lift=.15), .55) for t, f in HL[:3]],              # a bright "yay~"
}

report = {}
for slot, items in SLOTS.items():
    for i, (t, f, prm, tail) in enumerate(items):
        x = load(t, f); y, f0, f02 = cute(x, **prm); name = '%s_%d' % (slot, i + 1); write(name, y, tail)
        v0, v1 = f0[f0 > 0], f02[f02 > 0]
        report[name] = dict(src='T%d/%s' % (t, f), f0_in=round(float(np.median(v0))) if len(v0) else 0, f0_out=round(float(np.median(v1))) if len(v1) else 0,
                            cen_in=round(stats(x)), cen_out=round(stats(y)))
# taunt = giggles from three different healed takes (+ one bright "yay" for variety); pickup gets one giggle too
for i, (t, f, n, T) in enumerate(((1, 'healed1.wav', 5, 580), (2, 'healed2.wav', 4, 560), (1, 'healed3.wav', 5, 600))):
    y = giggle(load(t, f), pulses=n, T=T); write('qv_taunt_%d' % (i + 1), y, 1.0); report['qv_taunt_%d' % (i + 1)] = dict(src='giggle T%d/%s' % (t, f))
x = load(2, 'healed3.wav'); y, _, _ = cute(x, T=560, FW=.92, speed=.9, lift=.18); write('qv_taunt_4', y, .7); report['qv_taunt_4'] = dict(src='T2/healed3.wav (yay)')
y = giggle(load(2, 'healed1.wav'), pulses=3, T=590, pulse=.065, gap=.045); write('qv_pickup_4', y, .5); report['qv_pickup_4'] = dict(src='giggle T2/healed1.wav')
print(json.dumps(report, indent=0))
