#!/usr/bin/env python3
# BRUTE VOICE SET (build 870): the NEW HERO's deep, throaty, big-man grunts (bv_*).
# Source: the CC0 "RPG Male Adventurer" voice pack (the same performer as xv_*; audio/CREDITS.txt).
# It is NOT pitched down. A plain resample drops the formants and the pitch together and gives a slowed-tape sound.
# Each grunt goes through the WORLD vocoder (pyworld), which splits it into three parts:
#   f0 (the pitch), the spectral envelope (the formants = the vocal tract) and the aperiodicity (breath / noise).
# Each part is changed on its own:
#   * pitch    x PF (about -6..-8 semitones), with a slow random wobble (jitter) so it sounds like a strained throat, not a held synth note
#   * formants warped DOWN by FW (the envelope is read at f*FW): a longer vocal tract / bigger chest. This is the change that turns
#     "a man pitched down" into "a bigger man".
#   * gravel   the aperiodicity is raised in the 600 Hz-5 kHz band (rasp), and a copy resynthesised an octave below (f0/2) is mixed under it
#     (a vocal-fry / growl subharmonic)
#   * weight   a slight time stretch on the big shouts and the K.O.
# Post chain (ffmpeg): highpass 55 Hz, a low-shelf chest boost, soft saturation, a compressor, a peak trim, mp3.
# Usage: PYLIB=<dir with pyworld> python3 -I tools/sfx_voice_brute.py <dir holding "RPG Male Adventurer"> audio
import sys, os, subprocess, json, wave
if os.environ.get('PYLIB'): sys.path.append(os.environ['PYLIB'])  # (python -I ignores PYTHONPATH)
import numpy as np
import pyworld as pw

SRC, OUT = sys.argv[1], sys.argv[2]
MA = os.path.join(SRC, 'RPG Male Adventurer')
FS = 44100
rng = np.random.default_rng(870)

def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(MA, name), '-ac', '1', '-ar', str(FS), '-f', 'f64le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float64).copy()

def smooth_noise(n, k):
    v = rng.standard_normal(max(2, n // k + 2))
    return np.interp(np.arange(n) / k, np.arange(len(v)), v)

def brute(x, PF=.66, T=None, FW=1.22, rasp=.55, sub=.32, stretch=1.0, jit=.025, trim=None):
    if trim: x = x[:int(trim * FS)]
    f0, t = pw.harvest(x, FS, f0_floor=60, f0_ceil=700, frame_period=5.0)
    sp = pw.cheaptrick(x, f0, t, FS)
    ap = pw.d4c(x, f0, t, FS)
    nb = sp.shape[1]; fr = np.arange(nb) * (FS / 2) / (nb - 1)
    # formant warp: the new envelope at f is the old envelope at f*FW (everything moves down by 1/FW)
    src = np.minimum(fr * FW, FS / 2)
    sp2 = np.array([np.interp(src, fr, row) for row in sp])
    # rasp: more aperiodic energy in the upper-mid band (ap is 0 = periodic .. 1 = noise)
    band = np.clip((fr - 600) / 600, 0, 1) * np.clip((5000 - fr) / 1500, 0, 1)
    ap2 = np.clip(ap + rasp * band[None, :] * (1 - ap), 0, .999)
    # pitch: down to the target median T (Hz) when given (shouted takes sit at 250-400 Hz; a big man's shout is ~90-140), else by PF; a slow wobble
    v = f0[f0 > 0]
    if T and len(v): PF = float(np.clip(T / np.median(v), .4, .8))
    w = 1 + jit * smooth_noise(len(f0), 6)
    f02 = np.where(f0 > 0, f0 * PF * w, 0)
    if stretch != 1.0:
        n2 = int(len(f0) * stretch); q = np.linspace(0, len(f0) - 1, n2)
        idx = np.arange(len(f0))
        f02 = np.interp(q, idx, f02); f02[np.interp(q, idx, (f0 > 0).astype(float)) < .5] = 0
        sp2 = np.array([np.interp(q, idx, sp2[:, k]) for k in range(nb)]).T.copy()
        ap2 = np.array([np.interp(q, idx, ap2[:, k]) for k in range(nb)]).T.copy()
    y = pw.synthesize(np.ascontiguousarray(f02), np.ascontiguousarray(sp2), np.ascontiguousarray(ap2), FS, 5.0)
    if sub > 0:  # growl: an octave-down copy under it (only where voiced)
        y2 = pw.synthesize(np.ascontiguousarray(f02 * .5), np.ascontiguousarray(sp2), np.ascontiguousarray(np.clip(ap2 * 1.2, 0, .999)), FS, 5.0)
        n = min(len(y), len(y2)); y = y[:n] + sub * y2[:n]
    return y, f0, f02

def stats(y, f0=None):
    # spectral centroid + the main low formant region (the 200-1200 Hz peak of the long-term spectrum)
    Y = np.abs(np.fft.rfft(y * np.hanning(len(y)))) ** 2; f = np.fft.rfftfreq(len(y), 1 / FS)
    m = (f > 80) & (f < 8000); cen = float((Y[m] * f[m]).sum() / Y[m].sum())
    sm = np.convolve(Y, np.ones(201) / 201, 'same'); b = (f > 200) & (f < 1200); F1 = float(f[b][np.argmax(sm[b])])
    return cen, F1

def write(name, y, vol=1.0, tail=None):
    y = y / (np.max(np.abs(y)) + 1e-9) * .9
    if tail:
        n = int(tail * FS); y = y[:n]; fl = min(len(y), int(.06 * FS)); y[-fl:] *= np.linspace(1, 0, fl)
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    af = ('highpass=f=55,lowshelf=f=140:g=4,equalizer=f=2600:t=q:w=1.2:g=2,'
          'asoftclip=type=tanh:threshold=0.8,acompressor=threshold=0.18:ratio=3:attack=4:release=90:makeup=1.6,'
          f'volume={vol},alimiter=limit=0.89:level=false,silenceremove=start_periods=1:start_threshold=0.004')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-af', af,
                    '-ar', '44100', '-ac', '1', '-b:a', '96k', os.path.join(OUT, name + '.mp3')], input=pcm, check=True)

# slot -> list of (source file, params, tail seconds). Several variants per action; the same take is reused only with clearly different settings.
SLOTS = {
  'bv_kiai':   [('attack%d.wav' % n, dict(T=p, FW=fw), .62) for n, p, fw in ((0, 120, 1.22), (1, 110, 1.25), (2, 125, 1.2), (3, 130, 1.24), (4, 118, 1.22), (6, 112, 1.26), (7, 100, 1.21), (8, 115, 1.23))],
  'bv_big':    [('attackbig%d.wav' % n, dict(T=95, FW=1.26, rasp=.65, sub=.42, stretch=1.08), 1.0) for n in range(6)],
  'bv_light':  [(f, dict(T=p, FW=1.22, rasp=.45, sub=.25), .45) for f, p in (('attack5.wav', 110), ('jump0.wav', 115), ('jump1.wav', 105), ('attack6.wav', 120))],
  'bv_jump':   [(f, dict(T=p, FW=fw, rasp=.4, sub=.22), .4) for f, p, fw in (('jump0.wav', 110, 1.22), ('jump1.wav', 100, 1.24), ('jump0.wav', 125, 1.27), ('jump1.wav', 118, 1.2))],
  'bv_djump':  [(f, dict(T=p, FW=1.22, rasp=.5, sub=.28), .5) for f, p in (('attack3.wav', 135), ('attack5.wav', 128), ('attack0.wav', 140))],
  'bv_land':   [(f, dict(T=p, FW=1.28, rasp=.55, sub=.4, trim=.32), .3) for f, p in (('hurt3.wav', 90), ('hurt6.wav', 95), ('hurt1.wav', 85), ('hurt5.wav', 92))],
  'bv_hurtl':  [('hurt%d.wav' % n, dict(T=130, FW=1.23, rasp=.5), .55) for n in (3, 4, 5, 6, 7, 8)],
  'bv_hurth':  [('hurt%d.wav' % n, dict(T=120, FW=1.25, rasp=.65, sub=.4, stretch=1.05), .8) for n in (0, 1, 2)],
  'bv_down':   [(f, dict(T=105, FW=1.26, rasp=.6, sub=.45, stretch=1.1), 2.0) for f in ('death0.wav', 'death1.wav')],
  'bv_pickup': [(f, dict(T=82, FW=1.24, rasp=.35, sub=.2), .7) for f in ('yes0.wav', 'yes1.wav')],
  'bv_taunt':  [(f, dict(T=80, FW=1.25, rasp=.5, sub=.32, stretch=1.04), 1.6) for f in ('victory0.wav', 'victory1.wav', 'greet0.wav')],
}

report = {}
for slot, items in SLOTS.items():
    for i, (f, prm, tail) in enumerate(items):
        x = load(f); prm = dict(prm)
        y, f0, f02 = brute(x, **prm)
        name = '%s%d' % (slot.replace('bv_', 'bv_') + '_', i + 1)
        write(name, y, tail=tail)
        c0, F10 = stats(x); c1, F11 = stats(y)
        v0 = f0[f0 > 0]; v1 = f02[f02 > 0]
        report[name] = dict(src=f, f0_in=round(float(np.median(v0)) if len(v0) else 0), f0_out=round(float(np.median(v1)) if len(v1) else 0),
                            centroid_in=round(c0), centroid_out=round(c1), F1_in=round(F10), F1_out=round(F11))
print(json.dumps(report, indent=0))
