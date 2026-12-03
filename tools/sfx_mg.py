#!/usr/bin/env python3
# tools/sfx_mg.py SRC_ROOT OUT_DIR -- builds the MACHINE-GUN preview candidates (build 760, his: "those crazy muzzle flashes and that very specific
# signature machine gun sound -- it's kind of almost SOFT... a big old rifle... that nice satisfying 'brrrrr'"). For each kind: a START (spin-up / first
# kick), a seamless FIRE LOOP and a TAIL (the last shot's real echo + a barrel wind-down), all from REAL full-auto recordings:
#   "The Free Firearm Sound Library" (CC0, https://opengameart.org/content/the-free-firearm-sound-library): PPSh, AK-47, Carl Gustav M45 bursts,
#   unzipped to SRC_ROOT/dl8/x/Prepared SFX Library/...; + Kenney Sci-Fi Sounds (CC0; engine whirs for spin-up / down, a laser body for the plasma one),
#   the Electricity packs (CC0; the plasma sizzle), "Dull explosion" (CC0; the sub thump), "Click Clips" (CC0; the chain-gun's mechanism).
# HOW: each burst is pitched / filtered (ffmpeg), its shots found by onset detection and sliced (onset -> next onset: the real shot + its body); the loop
# re-sequences N random slices at the kind's cyclic rate P with per-shot pitch / gain / timing jitter (so the loop never machine-guns one sample),
# overlap-added CIRCULARLY (the tails wrap to the start: seamless by construction). The files carry MG_PAD s of the loop's own wrap on both sides, so
# the game loops [MG_PAD, MG_PAD + N*P] and mp3 encoder delay cannot click. Levels: loop RMS -17 dBFS, soft-limited.
import subprocess, sys, os, json, numpy as np
ROOT, OUT = sys.argv[1], sys.argv[2]; SR = 44100; MG_PAD = .1
FL = os.path.join(ROOT, 'dl8/x/Prepared SFX Library') + '/'
KS = os.path.join(ROOT, 'dl6/sci-fi_sounds/Audio') + '/'
rng = np.random.default_rng(760)
def load(f, af='anull', ss=0, t=0):
    a = ['ffmpeg', '-v', 'error'] + (['-ss', str(ss)] if ss else []) + (['-t', str(t)] if t else []) + ['-i', f, '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(a, capture_output=True).stdout, np.float32).copy()
def pitched(r, flt): return f'aformat=channel_layouts=mono,aresample={SR},asetrate={int(SR * r)},aresample={SR}' + (',' + flt if flt else '')
def onsets(x, hop=88, thr_db=-30, mingap=.03):
    e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)]) + 1e-9; d = 20 * np.log10(e); pk = d.max(); out, last = [], -9
    for i in range(3, len(d)):
        if d[i] > pk + thr_db and d[i] - d[i - 3] > 9 and (i * hop / SR - last) > mingap: out.append(i * hop); last = i * hop / SR
    return out
def fade(y, a=.002, b=.012):
    y = y.copy(); na, nb = int(a * SR), int(b * SR); y[:na] *= np.linspace(0, 1, na); y[-nb:] *= np.linspace(1, 0, nb); return y
def slices(files, r, flt, maxlen):
    S, T = [], []
    for f in files:
        x = load(FL + f, pitched(r, flt)); o = onsets(x)
        for i, s in enumerate(o):
            s0 = max(0, s - int(.003 * SR)); nxt = o[i + 1] if i + 1 < len(o) else None
            if nxt is not None and (nxt - s) / SR < .25: S.append(fade(x[s0:s0 + min(nxt - s0, int(maxlen * SR))]))
            else: T.append(x[s0:s0 + int(2.2 * SR)])      # a burst's LAST shot: the shot + its real echo / room tail
    S = [s / (np.abs(s).max() + 1e-9) for s in S if len(s) > int(.02 * SR)]; T = [t / (np.abs(t[:int(.1 * SR)]).max() + 1e-9) for t in T]
    return S, T
def resamp(y, r):  # r > 1: higher + shorter
    n = max(2, int(len(y) / r)); return np.interp(np.linspace(0, len(y) - 1, n), np.arange(len(y)), y).astype(np.float32)
def db(v): return 10 ** (v / 20)
def lay(acc, y, at, circ):
    n = len(acc); at = int(at)
    if circ: idx = (np.arange(len(y)) + at) % n; np.add.at(acc, idx, y)
    else: e = min(n, at + len(y)); acc[at:e] += y[:e - at]
def shot(K, S, extra):
    y = resamp(S[rng.integers(len(S))], rng.uniform(1 - K['pj'], 1 + K['pj'])) * db(rng.uniform(-K['gj'], K['gj']))
    if K.get('dec'): y = y * np.exp(-np.arange(len(y)) / (K['dec'] * SR)).astype(np.float32)   # fast kinds: each shot decays fast, so the pulses stay distinct (a PURR, not a smear)
    out = [y]
    for (pool, g, r) in extra: out.append(resamp(pool[rng.integers(len(pool))], r * rng.uniform(.97, 1.03)) * db(g))
    L = max(len(z) for z in out); m = np.zeros(L, np.float32)
    for z in out: m[:len(z)] += z
    return m
def soft(y, lim=.89): return (np.tanh(y / lim) * lim).astype(np.float32)
def enc(y, out):
    tmp = out + '.f32'; y.astype(np.float32).tofile(tmp)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp, '-b:a', '80k', out]); os.remove(tmp)
def whir(f, ss, du, r0, r1, flt):  # a motor whir whose pitch sweeps r0 -> r1 (spin-up / wind-down)
    x = load(KS + f, flt, ss, du + 1); n = int(du * SR); t = np.cumsum(np.linspace(r0, r1, n)); t = t[t < len(x) - 1]
    y = np.interp(t, np.arange(len(x)), x).astype(np.float32); y /= np.abs(y).max() + 1e-9; return y
SUB = None
KINDS = {
  # (a) MINIGUN: the PPSh's shots pitched down a fifth-ish, lowpassed, at 50 shots/s -- they overlap into a soft rolling purr; a motor whir spins up first
  'mg_a': dict(src=['PPSh/P_34P.wav', 'PPSh/P_22P.wav', 'PPSh/P_16P.wav', 'PPSh/P_18P.wav'], r=.72, flt='lowpass=f=2800,highpass=f=60', P=.02, N=70, pj=.06, gj=2.5, tj=.04, maxlen=.07, dec=.016,
               sub=-9, whir=('engineCircular_000.ogg', .5, .45, .35, 1.6, 'lowpass=f=3000', -6), wind=('engineCircular_000.ogg', 1.5, .9, 1.6, .3, 'lowpass=f=2500', -8)),
  # (b) HEAVY LMG: AK-47 shots pitched down, ~600 rpm, a fat sub THUMP under each: chunky
  'mg_b': dict(src=['AK-47/C_27P.wav', 'AK-47/C_36P.wav', 'AK-47/C_34P.wav', 'AK-47/C_29P.wav'], r=.8, flt='lowpass=f=4200,highpass=f=50', P=.1, N=16, pj=.04, gj=2, tj=.04, maxlen=.2, sub=-3),
  # (c) PLASMA CHAINGUN: Carl Gustav shots, warm (lowpassed), ~700 rpm, each with a soft pitched-down laser body + a spark; a sizzle in the tail
  'mg_c': dict(src=['Carl Gustav M45/G_35P.wav', 'Carl Gustav M45/G_24P.wav', 'Carl Gustav M45/G_33P.wav', 'Carl Gustav M45/G_22P.wav'], r=.85, flt='lowpass=f=2600,highpass=f=60', P=.085, N=19, pj=.05, gj=2, tj=.03, maxlen=.16,
               sub=-8, plasma=True),
  # (d) CHAIN-GUN: AK shots, ~800 rpm, each with a mechanical CLACK; a heavy motor spins up first and winds down after
  'mg_d': dict(src=['AK-47/C_34P.wav', 'AK-47/C_27P.wav', 'AK-47/C_36P.wav'], r=.86, flt='lowpass=f=3800,highpass=f=60', P=.075, N=21, pj=.04, gj=2, tj=.03, maxlen=.16, sub=-6, clack=True,
               whir=('spaceEngineSmall_000.ogg', .2, .6, .3, 1.5, 'lowpass=f=2200', -4), wind=('spaceEngineSmall_000.ogg', 1.5, 1.1, 1.5, .25, 'lowpass=f=1800', -6)),
  # (e) MUFFLED DEEP BRRRT: PPSh shots pitched way down + heavily lowpassed at 60 shots/s (a distant gatling 'brrrt'), a long echoing tail
  'mg_e': dict(src=['PPSh/P_34P.wav', 'PPSh/P_22P.wav', 'PPSh/P_18P.wav'], r=.6, flt='lowpass=f=1300,highpass=f=45', P=.0167, N=84, pj=.05, gj=2, tj=.04, maxlen=.07, dec=.02, sub=-6, echo=True),
  # (f) PICK -- HEAVY ROTARY: AK shots pitched low at 30 shots/s with a sub under each: deep, soft-edged, still punchy -- the 'big old rifle' brrrr
  'mg_f': dict(src=['AK-47/C_27P.wav', 'AK-47/C_34P.wav', 'AK-47/C_36P.wav'], r=.7, flt='lowpass=f=2400,highpass=f=50', P=.033, N=42, pj=.05, gj=2, tj=.04, maxlen=.1, dec=.03, sub=-5,
               whir=('engineCircular_000.ogg', .5, .3, .4, 1.4, 'lowpass=f=2500', -9), wind=('engineCircular_000.ogg', 1.5, .7, 1.4, .3, 'lowpass=f=2000', -10)),
}
def build(name, K):
    global SUB
    S, T = slices(K['src'], K['r'], K['flt'], K['maxlen'])
    extra = []
    if SUB is None: SUB = [fade(load(os.path.join(ROOT, 'dl/explosion_dull.flac'), 'lowpass=f=170,lowpass=f=170', 0, .2), .002, .08)]; SUB = [s / (np.abs(s).max() + 1e-9) for s in SUB]
    if K.get('sub') is not None: extra.append((SUB, K['sub'], 1.0))
    if K.get('plasma'):
        PL = [fade(load(KS + f'laserLarge_00{i}.ogg', pitched(.6, 'lowpass=f=2500')), .002, .05)[:int(.12 * SR)] for i in (0, 2, 4)]; PL = [p / (np.abs(p).max() + 1e-9) for p in PL]
        SP = [fade(load(os.path.join(ROOT, 'dl3/spark.wav'), 'highpass=f=1500'), .002, .03)]; SP = [p / (np.abs(p).max() + 1e-9) for p in SP]
        extra += [(PL, -8, 1.0), (SP, -16, 1.0)]
    if K.get('clack'):
        CL = [fade(load(os.path.join(ROOT, f'dl2/x_Click_Clips/click{i}.wav'), 'highpass=f=400'), .001, .02)[:int(.06 * SR)] for i in (3, 7, 12)]; CL = [c / (np.abs(c).max() + 1e-9) for c in CL]
        extra.append((CL, -12, .8))
    P, N = K['P'], K['N']; L = int(round(P * N * SR)); acc = np.zeros(L, np.float32)
    for i in range(N): lay(acc, shot(K, S, extra), (i + rng.uniform(-K['tj'], K['tj'])) * P * SR, True)
    g = db(-17) / (np.sqrt(np.mean(acc ** 2)) + 1e-9); loop = soft(acc * g); pad = int(MG_PAD * SR)
    enc(np.concatenate([loop[-pad:], loop, loop[:pad]]), os.path.join(OUT, name + '_loop.mp3'))
    # START: (a motor spin-up) + 3 shots at the loop's rate, the first one a +3 dB kick; the game starts the loop at 'lead' s
    W = K.get('whir'); wl = 0; parts = []
    if W: wy = whir(*W[:6]) * db(W[6]); wl = len(wy) / SR; parts.append((wy * db(-17) / (np.sqrt(np.mean(wy ** 2)) + 1e-9) * .8, 0))
    lead = wl + 3 * P; st = np.zeros(int((lead + .3) * SR), np.float32)
    for y, at in parts: lay(st, y, at, False)
    for i in range(3): lay(st, shot(K, S, extra) * g * (db(3) if i == 0 else 1), (wl + i * P) * SR, False)
    enc(soft(fade(st, .001, .05)), os.path.join(OUT, name + '_start.mp3'))
    # TAIL: a final shot WITH its real echo (a burst's last round) + (a wind-down whir) (+ a long echo for the muffled one)
    t = T[rng.integers(len(T))] if T else S[0]; tl = int(1.6 * SR); tail = np.zeros(tl, np.float32); lay(tail, t[:tl] * g * 1.2, 0, False)
    for e in extra[:1]: lay(tail, e[0][0] * db(e[1]) * g, 0, False)
    Wd = K.get('wind')
    if Wd: wy = whir(*Wd[:6]) * db(Wd[6]); wy = fade(wy, .01, .3) * db(-17) / (np.sqrt(np.mean(wy ** 2)) + 1e-9) * .8; lay(tail, wy, 0, False)
    if K.get('echo'):
        for k, (dl, gg) in enumerate([(.11, -6), (.23, -10), (.37, -14), (.55, -19)]): lay(tail, resamp(t[:int(.6 * SR)], 1.0) * g * db(gg), dl * SR, False)
    enc(soft(fade(tail, .001, .4)), os.path.join(OUT, name + '_tail.mp3'))
    return dict(lead=round(lead, 4), len=round(P * N, 4), shots=len(S), tails=len(T))
meta = {}
for nm, K in KINDS.items():
    if sys.argv[3:] and nm not in sys.argv[3:]: continue
    meta[nm] = build(nm, K); print(nm, meta[nm])
print(json.dumps(meta))
