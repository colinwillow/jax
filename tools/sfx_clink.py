#!/usr/bin/env python3
# FULL-CHARGE CLINK (build 1059): audio/fc_clink.mp3. Played once, the instant a held charge is full: the rising rocket / uppercut and the slingshot bomb pull.
# Colin: "something that feels nice on the brain". Synthesised, not sampled. A small struck bell ("ting"), built from:
#   * inharmonic partials of a short steel bar (1, 2.76, 5.40, 8.93 x 2350 Hz), each with its own fast decay; the highs die first, so it reads glassy then warm
#   * a 2 ms bright click on the attack (the strike)
#   * a +0.6% pitch settle over the first 40 ms (the "ping" lift)
#   * a light 12 ms comb echo (a little sheen)
# Length .32 s. Usage: python3 -I tools/sfx_clink.py audio
import sys, os, subprocess
import numpy as np
FS = 44100; T = .32; t = np.arange(int(FS * T)) / FS
f0 = 2350.0
bend = 1 + .006 * (1 - np.exp(-t / .04))
sig = np.zeros_like(t)
for r, a, d in ((1.0, 1.0, .20), (2.76, .45, .10), (5.40, .22, .055), (8.93, .10, .03)):
    ph = 2 * np.pi * np.cumsum(f0 * r * bend) / FS
    sig += a * np.sin(ph) * np.exp(-t / d)
rng = np.random.default_rng(1059)
click = rng.standard_normal(len(t)) * np.exp(-t / .0015) * .35
click = np.diff(np.concatenate([[0], click]))          # highpass-ish: a bright tick, no thump
sig += click
d = int(.012 * FS); sig[d:] += .18 * sig[:-d]           # sheen
sig *= np.minimum(1, t / .0008)                          # no click-pop at sample 0
f = int(.03 * FS); sig[-f:] *= np.linspace(1, 0, f)
sig = sig / np.max(np.abs(sig)) * .89
pcm = (sig * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-af', 'highpass=f=400',
                '-ar', '44100', '-ac', '1', '-b:a', '96k', os.path.join(sys.argv[1], 'fc_clink.mp3')], input=pcm, check=True)
