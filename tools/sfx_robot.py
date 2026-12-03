#!/usr/bin/env python3
# tools/sfx_robot.py SRC_ROOT OUT_DIR -- builds the ROBOT SOUND candidate sets (build 800, his: "right now it's like those things you blow through as a
# kid and they spin and go BRRR / vrrrr; that's what I DON'T want. I want more ROBOTIC sounds: beep beep boo-boo, but stylish, cool ones").
# Every set covers the same EVENTS: idle (quiet chatter), alert (spotted you), windup (attack wind-up), hurt, death, step (a footstep servo).
# All RECORDED CC0 units, re-sequenced into phrases (pentatonic intervals, so the chatter is musical, never a buzz):
#   UI Soundpack by m1chiboi (bleeps)  https://opengameart.org/content/ui-soundpack-by-m1chiboi-bleeps-and-clicks        -> dl9/x_UI_Soundpack...
#   50 CC0 retro synth SFX (rubberduck) https://opengameart.org/content/50-cc0-retro-synth-sfx                            -> dl9/x_50-CC0-retro-synth-SFX
#   Kenney Digital SFX + Sci-Fi Sounds  https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc , .../sci-fi-sounds -> dl6
#   50 Free SciFi SFX (blacklodgegames, a_robo_*) https://opengameart.org/content/50-free-scifi-soundfx-192khz-64-bit-24576kbps-wav -> dl7
#   Droid speech, 37 phrases (eugeneloza) https://opengameart.org/content/droid-speech-37-phrases-fire-madness          -> dl9/droid/x
#   Machine shutting down (cough-e)     https://opengameart.org/content/machine-shutting-down                             -> dl9/MachinePowerOff.ogg
#   Click Clips (CC0, earlier build)    -> dl2/x_Click_Clips
import subprocess, sys, os, glob, numpy as np
ROOT, OUT = sys.argv[1], sys.argv[2]; SR = 44100; rng = np.random.default_rng(800)
J = lambda *p: os.path.join(ROOT, *p)
UI = sorted(glob.glob(J('dl9', 'x_UI_Soundpack*', 'ui bleep [0-9]*.wav')))
RS = J('dl9', 'x_50-CC0-retro-synth-SFX') + '/'; KD = J('dl6', 'Digital_SFX_Set') + '/'; KS = J('dl6', 'sci-fi_sounds', 'Audio') + '/'
BL = glob.glob(J('dl7', 'x_50-Free*', '*', 'blg_a_robo_*.wav')); BL = {os.path.basename(f)[11:13]: f for f in BL}
DR = J('dl9', 'droid', 'x') + '/'; PO = J('dl9', 'MachinePowerOff.ogg'); CK = J('dl2', 'x_Click_Clips') + '/'
def load(f, af='anull', ss=0, t=0):
    a = ['ffmpeg', '-v', 'error'] + (['-ss', str(ss)] if ss else []) + (['-t', str(t)] if t else []) + ['-i', f, '-af', 'aformat=channel_layouts=mono,' + af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(a, capture_output=True).stdout, np.float32).copy()
    nz = np.where(np.abs(x) > np.abs(x).max() * .02)[0] if len(x) else []
    if len(nz): x = x[max(0, nz[0] - 40):nz[-1] + 1]   # trim silence both ends
    return x / (np.abs(x).max() + 1e-9)
def fade(y, a=.003, b=.02):
    y = y.copy(); na, nb = min(len(y) // 2, int(a * SR)), min(len(y) // 2, int(b * SR)); y[:na] *= np.linspace(0, 1, na); y[len(y) - nb:] *= np.linspace(1, 0, nb); return y
def cut(y, d): return fade(y[:int(d * SR)])
def rs(y, r):  # pitch by r (and shorter by r) -- a tape-speed shift
    n = max(2, int(len(y) / r)); return np.interp(np.linspace(0, len(y) - 1, n), np.arange(len(y)), y).astype(np.float32)
def fx(y, af):  # run a numpy buffer through an ffmpeg filter
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-f', 'f32le', '-'], input=y.astype(np.float32).tobytes(), capture_output=True).stdout
    return np.frombuffer(p, np.float32).copy()
PENT = [0, 2, 4, 7, 9, 12, 14, 16]
def st(n): return 2 ** (n / 12)
def seq(parts):  # parts: [(buffer, t_s, gain)] -> mix
    L = max(int(t * SR) + len(b) for b, t, g in parts); m = np.zeros(L + int(.02 * SR), np.float32)
    for b, t, g in parts: i = int(t * SR); m[i:i + len(b)] += b * g
    return m
def phrase(units, notes, gap, dur, base=0, gain=1.0, acc=1.0):
    out, t = [], 0.0
    for k, n in enumerate(notes):
        u = units[rng.integers(len(units))]; d = dur[k] if isinstance(dur, (list, tuple)) else dur
        out.append((cut(rs(u, st(base + n)), d), t, gain)); t += (gap[k] if isinstance(gap, (list, tuple)) else gap) * (acc ** k)
    return out
LEVEL = {'idle': -21, 'alert': -16, 'windup': -17, 'hurt': -16, 'death': -17, 'step': -21}
def enc(y, out, ev):
    y = fade(y, .002, .03); g = 10 ** (LEVEL[ev] / 20) / (np.sqrt(np.mean(y[np.abs(y) > 1e-4] ** 2)) + 1e-9) if np.any(np.abs(y) > 1e-4) else 1
    y = np.tanh(y * g / .89) * .89; tmp = out + '.f32'; y.astype(np.float32).tofile(tmp)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-b:a', '64k', out]); os.remove(tmp)
def pick(a): return a[rng.integers(len(a))]
def pent(k, lo=0, hi=7): return [PENT[rng.integers(lo, hi)] for _ in range(k)]
# ---- shared units ----
BLEEP = [load(f, 'highpass=f=200') for f in UI[:12]] + [load(RS + f'synth_beep_0{i}.ogg') for i in (1, 2, 3)]
CLICK = [load(CK + f'click{i}.wav', 'highpass=f=300') for i in (3, 7, 12, 15)]
def servo(r0, r1, d, src='computerNoise_001.ogg', ss=2.0, lp=3500):   # a SERVO zip: a slice of Kenney's computer noise swept in pitch
    x = load(KS + src, f'lowpass=f={lp},highpass=f=180', ss, d * 2 + .2); n = int(d * SR); t = np.cumsum(np.linspace(r0, r1, n)); t = t[t < len(x) - 1]
    return fade(np.interp(t, np.arange(len(x)), x).astype(np.float32), .004, .03)
POWEROFF = load(PO)
SETS = {}
# 1) CHIRPY -- crisp recorded bleeps in pentatonic phrases: 'beep beep boo-boo'; a servo-zip step; a sad descending boop + power-down death
SETS['chirpy'] = {
  'idle': [seq(phrase(BLEEP, pent(rng.integers(2, 5)), rng.uniform(.075, .11), .085, base=rng.integers(-3, 3))) for _ in range(5)],
  'alert': [seq(phrase(BLEEP, [0, 4, 7, 12], .055, .06, base=b) + [(cut(load(KD + 'highUp.mp3'), .3), .2, .5)]) for b in (0, 2, -2)],
  'windup': [seq(phrase(BLEEP, [0, 2, 4, 7, 9, 12, 14], .1, .06, base=b, acc=.82) + [(load(KD + 'phaserUp1.mp3'), .15, .45)]) for b in (-2, 0, 3)],
  'hurt': [seq(phrase(BLEEP, [7 + b, b], [.09, 0], [.08, .16], base=-1) + [(cut(load(KD + 'zap1.mp3'), .12), 0, .35)]) for b in (0, 2, -3)],
  'death': [seq(phrase(BLEEP, [12, 9, 7, 4, 0], [.13, .16, .2, .26, 0], [.1, .1, .12, .14, .3], base=b) + [(POWEROFF, .7, .6)]) for b in (0, -3)],
  'step': [seq([(servo(1.1, .8, .09), 0, .8), (pick(CLICK), .05, .5)]) for _ in range(4)],
}
# 2) GLITCH -- data warbles (Kenney computer noise) STUTTERED (a slice repeated 2-5x), bitcrushed bleeps, zaps: a corrupted little machine
def stutter(x, sl, k, r=1.0):
    s = cut(rs(x, r), sl); return seq([(s, i * sl * .92, 1 - .08 * i) for i in range(k)])
CN = [load(KS + f'computerNoise_00{i}.ogg', 'highpass=f=250', 1.0 + i * .7, 1.2) for i in range(4)]
CRUSH = 'acrusher=bits=6:mode=log:aa=1:mix=.7,lowpass=f=6000'
SETS['glitch'] = {
  'idle': [fx(seq([(stutter(pick(CN)[int(rng.uniform(0, .6) * SR):], rng.uniform(.03, .05), rng.integers(2, 5), rng.uniform(.9, 1.4)), 0, 1)] + phrase(BLEEP, pent(2), .07, .06, base=rng.integers(-2, 4), gain=.6)), CRUSH) for _ in range(5)],
  'alert': [fx(seq([(stutter(pick(BLEEP), .035, 5, st(b + 7)), 0, 1), (cut(load(KD + 'zapTwoTone.mp3'), .3), .17, .6)]), CRUSH) for b in (0, 3, -2)],
  'windup': [fx(seq([(stutter(pick(CN), .04, 3, 1.0 + .15 * i), i * .13, .9) for i in range(5)] + [(load(KD + 'phaserUp3.mp3'), .2, .5)]), CRUSH) for _ in range(3)],
  'hurt': [fx(seq([(stutter(pick(BLEEP), .03, 4, st(5 + b)), 0, 1), (cut(load(KD + 'zap2.mp3'), .15), .1, .5)]), CRUSH) for b in (0, -3, 2)],
  'death': [fx(seq([(stutter(pick(CN), .05, 6, .8), 0, .8), (cut(load(RS + 'retro_die_01.ogg'), .45), .25, .8), (POWEROFF, .55, .6)]), CRUSH) for _ in range(2)],
  'step': [fx(seq([(servo(1.3, 1.0, .07, 'computerNoise_002.ogg', 2.5), 0, .8), (pick(CLICK), .04, .6)]), CRUSH) for _ in range(4)],
}
# 3) DEEP SERVO -- big-machine voice: the bleeps an octave+ down and warm, the a_robo mechanical voices pitched down, heavy servo whines + clunks
LOWB = [fx(rs(b, .5), 'lowpass=f=1800') for b in BLEEP[:8]]; ROBO = [load(BL[k], 'highpass=f=80') for k in ('01', '02', '03', '04', '05', '06', '07')]
SETS['deep'] = {
  'idle': [seq(phrase(LOWB, pent(rng.integers(2, 4), 0, 5), rng.uniform(.13, .18), .14, base=rng.integers(-2, 2), gain=.9)) for _ in range(3)] + [fx(rs(pick(ROBO), .82), 'lowpass=f=2500') for _ in range(2)],
  'alert': [seq([(fx(rs(ROBO[i], .9), 'lowpass=f=3000'), 0, .9)] + phrase(LOWB, [0, 7, 12], .08, .1, base=0, gain=.8)) for i in (0, 3, 5)],
  'windup': [seq([(servo(.6, 1.6, .55, 'computerNoise_000.ogg', 1.6, 2200), 0, 1)] + phrase(LOWB, [0, 5, 9, 12], .12, .1, base=-2, gain=.7)) for _ in range(3)],
  'hurt': [seq([(fx(rs(ROBO[i], .75), 'lowpass=f=2200'), 0, 1)] + phrase(LOWB, [5, 0], [.12, 0], [.1, .2], base=-2, gain=.7)) for i in (1, 4, 6)],
  'death': [seq([(fx(rs(ROBO[2], .6), 'lowpass=f=1500'), 0, 1), (POWEROFF, .3, .9)] + phrase(LOWB, [7, 4, 0], [.25, .3, 0], [.12, .14, .3], base=-5, gain=.6)) for _ in range(2)],
  'step': [seq([(servo(.9, .55, .14, 'computerNoise_000.ogg', 2.0, 1500), 0, .9), (fx(pick(CLICK), 'lowpass=f=1200'), .08, .9)]) for _ in range(4)],
}
# 4) DROID -- voice-like droid chatter (eugeneloza's droid speech) trimmed + pitched UP (a small chatty droid), bleeps on top for alerts
DRP = [load(DR + f) for f in sorted(os.listdir(DR)) if f.endswith('.wav')]
def drp(d, r): return cut(rs(pick(DRP), r), d)
SETS['droid'] = {
  'idle': [drp(rng.uniform(.45, .8), rng.uniform(1.35, 1.7)) for _ in range(6)],
  'alert': [seq([(drp(.35, 1.8), 0, 1)] + phrase(BLEEP, [0, 7, 12], .05, .06, base=b, gain=.6)) for b in (0, 3, -2)],
  'windup': [seq([(drp(.6, 1.2 + .1 * i), 0, 1), (load(KD + 'phaserUp2.mp3'), .3, .45)]) for i in range(3)],
  'hurt': [seq([(drp(.25, 1.25), 0, 1), (cut(load(KD + 'zap1.mp3'), .1), 0, .35)]) for _ in range(4)],
  'death': [seq([(rs(cut(pick(DRP), .9), .7), 0, 1), (POWEROFF, .5, .7)]) for _ in range(2)],
  'step': SETS['chirpy']['step'],
}
# 5) CUTE BLOOP -- Kenney's designed digital blips (pep sounds, two / three-tone calls, phasers): round, friendly, toy-like
PEP = [load(KD + f'pepSound{i}.mp3') for i in range(1, 6)]
SETS['bloop'] = {
  'idle': [seq([(cut(rs(pick(PEP), st(rng.integers(0, 5))), .3), 0, 1)] + ([(cut(rs(pick(PEP), st(rng.integers(3, 9))), .25), .16, .8)] if rng.random() < .6 else [])) for _ in range(5)],
  'alert': [cut(load(KD + f), .6) for f in ('threeTone1.mp3', 'threeTone2.mp3', 'twoTone1.mp3')],
  'windup': [seq([(load(KD + f'phaserUp{i}.mp3'), 0, 1), (cut(rs(pick(PEP), 1.3), .2), .35, .7)]) for i in (4, 5, 6)],
  'hurt': [cut(rs(load(KD + f), r), .45) for f, r in (('twoTone2.mp3', .85), ('highDown.mp3', 1.0), ('phaserDown1.mp3', 1.0))],
  'death': [seq([(load(KD + 'lowThreeTone.mp3'), 0, 1), (load(KD + 'lowDown.mp3'), .8, .9)]), seq([(load(KD + 'phaserDown3.mp3'), 0, 1), (POWEROFF, .35, .6)])],
  'step': [seq([(servo(1.0, 1.25, .07, 'computerNoise_003.ogg', 1.0), 0, .7), (pick(CLICK), .03, .5)]) for _ in range(4)],
}
n = 0
for s, E in SETS.items():
    if sys.argv[3:] and s not in sys.argv[3:]: continue
    for ev, vs in E.items():
        for i, y in enumerate(vs, 1): o = os.path.join(OUT, f'rb_{s}_{ev}_{i}.mp3'); enc(y, o, ev); n += 1
    print(s, {ev: len(v) for ev, v in E.items()})
print(n, 'files')
