#!/usr/bin/env python3
# VO POLISH (Colin: the clips were "dry, no sound studio environment, no energy"): a light mastering chain for every voice file, offline, no new credits.
# Reads audio/vo/<id>.mp3 (the raw renders stay as they are) and writes audio/vop/<id>.mp3, which the game plays while perf AUDIO > VO POLISH is ON.
# Chain (no pitch change):
#   1. gentle compression    acompressor 2.5:1, 6 ms attack, 90 ms release: evens the line out, brings the small sounds up
#   2. presence lift         +3 dB bell at 4 kHz (Q ~1.2): the "in your ear" bite
#   3. de-ess                deesser, taming the sibilance the lift brings up
#   4. a short room / plate  four early taps at 19-71 ms, band-limited 300 Hz-7 kHz, mixed ~-15 dB under the dry: a produced space, not an echo
#   5. normalise             the gated-RMS target of the speaker (vo_voices.json lufs; heroes -17 dBFS, announcer -15), peak-limited at -1.5 dB
# The announcer (ann_*) already has its arena echo: it gets steps 1-3 + 5 only.
# Usage: python3 -I tools/vo_polish.py [--ids a,b,...]   (default: every audio/vo/*.mp3)
import sys, os, json, subprocess
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DST = os.path.join(ROOT, 'audio', 'vo'), os.path.join(ROOT, 'audio', 'vop'); os.makedirs(DST, exist_ok=True)
VOICES = json.load(open(os.path.join(ROOT, 'tools', 'vo_voices.json')))
FS = 44100
IDS = sys.argv[sys.argv.index('--ids') + 1].split(',') if '--ids' in sys.argv else sorted(f[:-4] for f in os.listdir(SRC) if f.endswith('.mp3'))
CORE = 'acompressor=threshold=0.125:ratio=2.5:attack=6:release=90:makeup=1.2,equalizer=f=4000:t=q:w=1.2:g=3,deesser=i=0.35:m=0.5:f=0.5'
ROOM = ('asplit[d][w];[w]aecho=0.8:0.9:19|33|52|71:0.30|0.22|0.15|0.10,highpass=f=300,lowpass=f=7000,volume=0.18[r];'
        '[d][r]amix=inputs=2:normalize=0')

def load(p, filt=None):
    cmd = ['ffmpeg', '-v', 'error', '-i', p] + (['-filter_complex', filt] if filt else []) + ['-ac', '1', '-ar', str(FS), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()

def polish(i):
    key = 'ann' if i.startswith('ann_') else i.split('_')[1]; V = VOICES.get(key, {})
    filt = CORE if key == 'ann' else CORE + ',' + ROOM
    y = load(os.path.join(SRC, i + '.mp3'), filt)
    if not len(y): return
    pad = np.zeros(int(.12 * FS), np.float32); y = np.concatenate([y, pad])           # let the room ring out
    w = 1024; n = max(1, len(y) // w); fr = np.sqrt((y[:n * w].reshape(n, w) ** 2).mean(1) + 1e-12)
    g = fr[fr > fr.max() * .1]; rms = float(np.sqrt((g ** 2).mean())) if len(g) else 1e-3
    y = y * (10 ** (V.get('lufs', -17) / 20) / rms)
    f = int(.06 * FS); y[-f:] *= np.linspace(1, 0, f)
    pcm = (np.clip(y, -4, 4) / 4 * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-af', 'volume=4,alimiter=limit=0.84:attack=2:release=40:level=false',
                    '-ar', '44100', '-ac', '1', '-b:a', '64k', os.path.join(DST, i + '.mp3')], input=pcm, check=True)

from concurrent.futures import ThreadPoolExecutor
list(ThreadPoolExecutor(6).map(polish, IDS))
print(f'polished {len(IDS)} -> audio/vop/', file=sys.stderr)
