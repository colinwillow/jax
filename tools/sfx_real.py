#!/usr/bin/env python3
# REAL-SAMPLE SWAPS (build 1808+, Colin: "a lot of these sound effects are just weird tones" -- the synth cues replaced by real CC0 recordings, one group a
# build, each behind a NEW / OLD perf switch). Every source is CC0 from OpenGameArt and is credited in audio/CREDITS.txt. This script turns the downloads
# into light mono game files: trim (leading silence), cut to a length with a fade, high-pass, and LEVEL-MATCH to the file it replaces (RMS), mp3 + jxa.
# Usage: python3 -I tools/sfx_real.py <group> <downloads dir> audio
#   group pickup  : pu_bell_1..3 <- "Bell dings/chimes" bell_ding1..3.wav (https://opengameart.org/content/bell-dingschimes), level of pu_chime_1
import sys, os, subprocess
import numpy as np
FS = 44100
GROUP, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]


def load(p, ss=0.0, t=None):
    a = ['ffmpeg', '-v', 'quiet', '-ss', str(ss), '-i', p] + (['-t', str(t)] if t else []) + ['-ac', '1', '-ar', str(FS), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(a, capture_output=True, check=True).stdout, np.float32).astype(np.float64)


def rms(x):
    a = np.abs(x); thr = a.max() * 10 ** (-40 / 20); y = x[a > thr]; return float(np.sqrt(np.mean(y ** 2))) if len(y) else 1e-9


def trim(x, db=-50):
    a = np.abs(x); idx = np.nonzero(a > a.max() * 10 ** (db / 20))[0]
    return x[max(0, idx[0] - int(.002 * FS)):] if len(idx) else x


def shape(x, length, fade, hp=0):
    x = trim(x)[:int(length * FS)].copy(); f = min(len(x), int(fade * FS)); x[-f:] *= np.linspace(1, 0, f) ** 1.5
    x[:int(.002 * FS)] *= np.linspace(0, 1, int(.002 * FS))
    if hp:   # a one-pole high-pass (rumble out)
        y = np.zeros_like(x); a = np.exp(-2 * np.pi * hp / FS); p = 0.0; q = 0.0
        for i, v in enumerate(x): q = a * (q + v - p); p = v; y[i] = q
        x = y
    return x


def save(x, name, ref):
    x = x * (rms(load(os.path.join(OUT, ref + '.mp3'))) / rms(x)); pk = np.abs(x).max()
    if pk > .97: x *= .97 / pk
    pcm = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, name + '.mp3')], input=pcm, check=True)
    print('ok', name, round(len(x) / FS, 2), 's')


if GROUP == 'pickup':
    for i in (1, 2, 3): save(shape(load(os.path.join(SRC, f'bell_ding{i}.wav')), 1.1, .5, hp=180), f'pu_bell_{i}', 'pu_chime_1')
