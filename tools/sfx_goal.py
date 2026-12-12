#!/usr/bin/env python3
# GOAL BOOM (build 1805, Colin: "a fun explosion like Rocket League: a really distinct BUILD-UP and then a BOOM -- a big satisfying explosion. Ours is just
# weird.") audio/goal_boom.mp3 (+ .jxa, 16-bit: tools/jxa_pack.py HIFI), played by 05yg gsSting at the goal. REAL RECORDINGS, all CC0 (audio/CREDITS.txt):
#   - "Dull explosion" (explosion_dull.flac), CC0 -- https://opengameart.org/content/dull-explosion
#   - Kenney "Sci-Fi Sounds" (lowFrequency_explosion_000, explosionCrunch_004 / _002), CC0 -- https://opengameart.org/content/sci-fi-sounds
# Shape (44.1 kHz mono, ~2.9 s):
#   0 - .5 s    the BUILD: the explosion itself REVERSED (sub + crunch), swelling in on an exponential curve -- the classic arcade goal riser
#   .5 s        the BOOM: the low-frequency explosion (the sub) + the crunch (the crack) + the dull explosion (the punch), a second crunch 70 ms later
#               and lower (the debris / crackle tail), all through a short big-room reverb (Schroeder, wet ~20 %: a stadium, no crowd)
#   peak -0.5 dBFS after a gentle tanh, so it is LOUD next to the game.
# Usage: python3 -I tools/sfx_goal.py <dir with explosion_dull.flac + kenney/Audio/*.ogg> audio [wav-out]
import sys, os, subprocess
import numpy as np
FS = 44100
SRC, OUT = sys.argv[1], sys.argv[2]


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-ac', '1', '-ar', str(FS), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64); return x / (np.max(np.abs(x)) + 1e-9)


sub = load(os.path.join(SRC, 'kenney/Audio/lowFrequency_explosion_000.ogg'))
cr = load(os.path.join(SRC, 'kenney/Audio/explosionCrunch_004.ogg'))
cr2 = load(os.path.join(SRC, 'kenney/Audio/explosionCrunch_002.ogg'))
dull = load(os.path.join(SRC, 'explosion_dull.flac'))
B = int(.5 * FS); n = B + int(2.45 * FS); out = np.zeros(n)
def add(x, at, g):
    i = int(at * FS); m = min(len(x), n - i); out[i:i + m] += g * x[:m]
# the BUILD: the boom reversed, swelling (exponential), ending exactly at the hit
rv = (sub[:int(1.2 * FS)] * .9 + cr[:int(1.2 * FS)] * .6)[::-1]; rv = rv[-B:]; env = np.exp(np.linspace(-3.2, 0, B)); out[:B] += .95 * rv * env
# the BOOM
add(sub, .5, 1.0); add(cr, .5, .75); add(dull, .5, .9); add(cr2, .57, .35)
# a stadium: short Schroeder reverb
def comb(x, d, g):
    y = x.copy()
    for k in range(d, len(x)): y[k] += g * y[k - d]
    return y
def allp(x, d, g):
    y = np.zeros(len(x))
    for k in range(len(x)): y[k] = -g * x[k] + (x[k - d] if k >= d else 0) + g * (y[k - d] if k >= d else 0)
    return y
wet = sum(comb(out, int(FS * ms / 1000), .78) for ms in (29.7, 37.1, 41.1, 43.7)) / 4
wet = allp(allp(wet, int(FS * .005), .7), int(FS * .0017), .7)
mix = out + .2 * wet / (np.max(np.abs(wet)) + 1e-9) * np.max(np.abs(out))
f = int(.25 * FS); mix[-f:] *= np.linspace(1, 0, f)
mix = np.tanh(1.4 * mix / np.max(np.abs(mix))); mix = mix / np.max(np.abs(mix)) * .94
pcm = (mix * 32767).astype('<i2').tobytes()
o = os.path.join(OUT, 'goal_boom.mp3')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-b:a', '160k', o], input=pcm, check=True)
if len(sys.argv) > 3: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', sys.argv[3]], input=pcm, check=True)
print('ok', os.path.getsize(o))
