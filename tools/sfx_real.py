#!/usr/bin/env python3
# REAL-SAMPLE SWAPS (build 1808+, Colin: "a lot of these sound effects are just weird tones" -- the synth cues replaced by real CC0 recordings, one group a
# build, each behind a NEW / OLD perf switch). Every source is CC0 from OpenGameArt and is credited in audio/CREDITS.txt. This script turns the downloads
# into light mono game files: trim (leading silence), cut to a length with a fade, high-pass, and LEVEL-MATCH to the file it replaces (RMS), mp3 + jxa.
# Usage: python3 -I tools/sfx_real.py <group> <downloads dir> audio
#   group pickup  : pu_bell_1..3 <- "Bell dings/chimes" bell_ding1..3.wav (https://opengameart.org/content/bell-dingschimes), level of pu_chime_1
#   group skate   : LOOPS (seamless, PAD s of wrap-around padding on each side so the game loops loopStart=PAD .. PAD+len, codec delay can't click):
#                   sk_roll   <- "30 CC0 SFX loops" loops/rolling.ogg (https://opengameart.org/content/30-cc0-sfx-loops), the wheels' roll
#                   sk_rumble <- "Bowling ball rolling" qubodup (https://opengameart.org/content/bowling-ball-rolling), 0.8..3.3 s, the floor's rumble
#                   sk_scrape <- "Scrapes" scrape-1 + scrape-2 middles (https://opengameart.org/content/scrapes), the T-stop drag, lowpassed (rubbery)
#   group ball    : bl_touch_1..3 <- "Ping pong sounds" pingpongboard / pingpongbat (https://opengameart.org/content/ping-pong-sounds) at .42-.55x speed: a big
#                   hollow ball's 'pock'; bl_kick_1..3 <- qubodup "Punch" 02/03/04 (https://opengameart.org/content/punch) + a .34x ping-pong layer (the ball's
#                   hollow ring under the boot); bl_smash_1..2 <- "37 hits/punches" hit20 / hit34 (https://opengameart.org/content/37-hitspunches) + punch + ring
#   group pad     : pad_latch_1..2 <- "100 CC0 metal and wood SFX" (https://opengameart.org/content/100-cc0-metal-and-wood-sfx) metal_slam_01 at .6x +
#                   metal_close_01 at .55x + door_open_01 at .6x (a heavy plate dropping onto its latch); pad_rel <- metal_open_01 at .7x (the latch lets go)
#   group mech    : THE MECHANICAL KIT (Colin: "warehouse lifts, heavy machinery, electric motors, conveyor belts"), all CC0 OpenGameArt:
#                   "Motor sound effect" motor_looping (EZduzziteh), "Generator loop" loop_generator_1 (YCbCr), "Defect motor loop" fan_interval (qubodup),
#                   "Machine shutting down" MachinePowerOff (Cough-E), "Mechanical sounds" clank1 / lightclunk1-2 / squeakyclick1-2 / mechanical2 / rattle1
#                   (BMacZero), "10 clicks and switches" (StarNinjas). Built: mech_lift_up / _down (motor whine ramped + hum + the end clunk), mech_conv_loop
#                   (seamless, PAD-padded), mech_conv_start / _stop, mech_lever, mech_servo_1..3.
#   group gawker  : gwk_moan_1..4 -- SYNTHESISED (no source files; pass any dir): the GAWKER's hit moan, a slow nasal dopey "mmmuuhhh": a glottal pulse train
#                   sagging in pitch (with a lazy wobble) through vowel formants that open from a closed nasal 'mm' to an 'uh', + a wet gurgle; 0.65-1.15 s each
#   group drive   : drv_eng_idle / drv_eng_rev (LOOPS, PAD-padded) <- "Racing car engine sound loops" loop_0 / loop_4 by domasx2 (CC0,
#                   https://opengameart.org/content/racing-car-engine-sound-loops); drv_eng_start / drv_eng_off <- "Car sound effects pack (low quality)"
#                   car_engine_start_up / car_engine_turning_off by GGBotNet (CC0, https://opengameart.org/content/car-sound-effects-pack-low-quality)
#   group rain    : THE RAIN (Colin: "like ASMR, rain therapy"), all CC0 OpenGameArt: rn_bed <- "Amb rain loop 1" (Kresiek The Furry), rn_bed2 <- "Amb rain
#                   loop 2" (Kresiek The Furry), rn_gutter <- "Rain gutter loop" (Ogrebane), rn_thunder <- "Rain long thunder" (WuxiaScrub), rn_drop / rn_tick <- single
#                   drops cut from "Water drops" (CeoxBlackj), rn_plop <- "40 CC0 water splash / slime SFX" splashes (rubberduck); BUILT from those: rn_plink (a
#                   drop + the ring of a real metal tap, "100 CC0 metal and wood SFX": an awning / dumpster), rn_pat (a drop's dull front: cloth / a bag), rn_roof (a dense roof-patter loop), rn_drum (a car body drumming loop)
#   group doors   : behind the LOCKED DOORS (12xi), all CC0 OpenGameArt: dr_dog <- "Dog barking mono" (Brandon Morris / HaelDB, offered as CC0 or OGA-BY; used as CC0); dr_tv = a laughing
#                   studio audience built from "Group giggling" (AuraVoice / Nocturnal_Vanguard), "Do you remember laughter?" (archpablo), "Applause in a large hall or church"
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


def lp(x, fc):   # a one-pole low-pass
    y = np.zeros_like(x); a = 1 - np.exp(-2 * np.pi * fc / FS); q = 0.0
    for i, v in enumerate(x): q += a * (v - q); y[i] = q
    return y


def loopify(x, xf):   # the tail crossfaded (equal-power) over the head: a seamless loop of len(x) - xf
    n = int(xf * FS); t = np.linspace(0, 1, n); y = x[:-n].copy(); y[:n] = y[:n] * np.sin(t * np.pi / 2) + x[-n:] * np.cos(t * np.pi / 2); return y


PAD = .1


def padloop(y):   # wrap-around padding: the game plays loopStart = PAD .. PAD + len(y)
    p = int(PAD * FS); return np.concatenate([y[-p:], y, y[:p]])


def save(x, name, ref, target=None):
    x = x * ((target if target else rms(load(os.path.join(OUT, ref + '.mp3')))) / rms(x)); pk = np.abs(x).max()
    if pk > .97: x *= .97 / pk
    pcm = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, name + '.mp3')], input=pcm, check=True)
    print('ok', name, round(len(x) / FS, 2), 's')


if GROUP == 'pickup':
    for i in (1, 2, 3): save(shape(load(os.path.join(SRC, f'bell_ding{i}.wav')), 1.1, .5, hp=180), f'pu_bell_{i}', 'pu_chime_1')

if GROUP == 'skate':
    L = os.path.join(SRC, 'loops', 'rolling.ogg'); r = load(L); r = r - r.mean()
    save(padloop(r), 'sk_roll', None, target=.12); print('  sk_roll loop', round(len(r) / FS, 4))
    b = load(os.path.join(SRC, 'bowl', 'qubodup-bowling-roll', 'qubodup-bowling_roll-nofadeout.ogg'), .8, 2.8); b = loopify(lp(b - b.mean(), 1400), .3)
    save(padloop(b), 'sk_rumble', None, target=.12); print('  sk_rumble loop', round(len(b) / FS, 4))
    a = load(os.path.join(SRC, 'scr', 'scrape-1.wav'), .25, .75); c = load(os.path.join(SRC, 'scr', 'scrape-2.wav'), .3, .8); n = int(.15 * FS); t = np.linspace(0, 1, n)
    j = np.concatenate([a[:-n], a[-n:] * np.cos(t * np.pi / 2) + c[:n] * np.sin(t * np.pi / 2), c[n:]]); j = loopify(lp(j - j.mean(), 2600), .15)
    save(padloop(j), 'sk_scrape', None, target=.12); print('  sk_scrape loop', round(len(j) / FS, 4))

def rate(x, r):   # resample (play at r x speed: pitch + length, like the game's playbackRate)
    n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)


def at(x, n):   # pad / cut to n samples
    return np.concatenate([x, np.zeros(max(0, n - len(x)))])[:n]


def onset(x):   # from just before the hit
    a = np.abs(x); i = int(np.argmax(a > a.max() * .2)); return x[max(0, i - int(.003 * FS)):]


if GROUP == 'ball':
    P = lambda *a: os.path.join(SRC, *a)
    bd, bt = onset(load(P('pp', 'pingpongboard.ogg'))), onset(load(P('pp', 'pingpongbat.ogg')))
    for i, (src, r) in enumerate([(bd, .45), (bt, .5), (bd, .55)], 1): save(shape(rate(src, r), .4, .15, hp=60), f'bl_touch_{i}', None, target=.1)
    for i, (pn, r) in enumerate([('02', .34), ('03', .37), ('04', .31)], 1):
        a = onset(load(P('x', 'qubodu', 'qubodupPunch', f'qubodupPunch{pn}.flac'))); b = rate(bd, r); n = int(.5 * FS); a = at(a, n) / np.abs(a).max(); b = at(b, n) / np.abs(b).max()
        save(shape(a * .8 + b * .55, .5, .2, hp=40), f'bl_kick_{i}', None, target=.14)
    for i, (h, pn) in enumerate([('20', '02'), ('34', '04')], 1):
        a = onset(load(P('x', 'indepe', 'hits', f'hit{h}.mp3.flac'))); c = onset(load(P('x', 'qubodu', 'qubodupPunch', f'qubodupPunch{pn}.flac'))); b = rate(bd, .28); n = int(.7 * FS)
        save(shape(at(a, n) / np.abs(a).max() + at(c, n) / np.abs(c).max() * .5 + at(b, n) / np.abs(b).max() * .45, .7, .3, hp=35), f'bl_smash_{i}', None, target=.17)

if GROUP == 'pad':
    P = lambda n: os.path.join(SRC, n + '.ogg'); nz = lambda x: x / max(1e-9, np.abs(x).max())
    sl, cl, dr = onset(load(P('metal_slam_01'))), onset(load(P('metal_close_01'))), onset(load(P('door_open_01')))
    for i, (r1, r2, r3) in enumerate([(.6, .55, .6), (.56, .6, .55)], 1):
        n = int(.9 * FS); a = at(nz(rate(sl, r1)), n); b = at(nz(rate(cl, r2)), n); c = at(nz(rate(dr, r3)), n)
        save(shape(a + .55 * np.roll(b, int(.012 * FS)) + .7 * c, .9, .4, hp=35), f'pad_latch_{i}', None, target=.16)
    save(shape(rate(onset(load(P('metal_open_01'))), .7), .6, .3, hp=60), 'pad_rel', None, target=.09)

def vrate(x, r, phase=0.0):   # play a LOOP at a per-sample rate array r (wraps): a motor spinning up / down
    pos = (np.cumsum(r) + phase * len(x)) % len(x); i0 = pos.astype(int); f = pos - i0; return x[i0] * (1 - f) + x[(i0 + 1) % len(x)] * f


def env(n, a, rel, total=None):   # attack a s, release rel s at the end
    e = np.ones(n); na = max(1, int(a * FS)); nr = max(1, int(rel * FS)); e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e


def put(y, x, t, g=1.0):
    i = int(t * FS); x = x[:max(0, len(y) - i)]; y[i:i + len(x)] += x * g; return y


if GROUP == 'mech':
    M = lambda *a: os.path.join(SRC, *a); nz = lambda x: x / max(1e-9, np.abs(x).max())
    motor = nz(load(M('motor-sound-effect', 'motor_looping.mp3'))); gen = nz(load(M('generator-loop', 'loop_generator_1.mp3'))); fan = nz(load(M('defect-motor-loop', 'fan_interval.wav')))
    clank = nz(onset(load(M('mechanical-sounds', 'clank1.wav')))); lc1 = nz(onset(load(M('mechanical-sounds', 'lightclunk1.wav')))); lc2 = nz(onset(load(M('mechanical-sounds', 'lightclunk2.wav'))))
    sq1 = nz(onset(load(M('mechanical-sounds', 'squeakyclick1.wav')))); sq2 = nz(onset(load(M('mechanical-sounds', 'squeakyclick2.wav')))); mech2 = nz(onset(load(M('mechanical-sounds', 'mechanical2.wav'))))
    rat = nz(onset(load(M('mechanical-sounds', 'rattle1.wav')))); off = nz(load(M('machine-shutting-down', 'MachinePowerOff.ogg')))
    CK = lambda k: nz(onset(load(M('10-clicks-and-switches', 'x', '10 Clicks and Switches', f'click.{k}.ogg'))))
    def lift(up):
        T = 2.8; n = int(T * FS); t = np.arange(n) / FS; stop = 2.25
        r = np.interp(t, [0, .35, stop, T], [.55, .8, 1.15, 1.15] if up else [1.1, 1.0, .72, .72]); g = np.interp(t, [0, .3, stop - .15, stop + .05, T], [0, 1, 1, 0, 0])
        y = vrate(motor, r) * g * .55 + vrate(gen, r * .9, .3) * g * .7 + vrate(fan, r * .7, .1) * g * .18
        put(y, rate(clank, .8 if up else .65), stop - .01, .9); put(y, rate(lc2, .6), stop, .8)
        if not up: put(y, rate(lc1, .5), stop + .03, .7)
        return shape(y, T, .25, hp=30)
    save(lift(True), 'mech_lift_up', None, target=.13); save(lift(False), 'mech_lift_down', None, target=.13)
    L = 2.0; n = int((L + .25) * FS); t = np.arange(n) / FS
    y = vrate(gen, np.full(n, 1.0)) * .8 + vrate(motor, np.full(n, .85)) * .35
    for k in range(9): put(y, rate(rat, 1.25 + .1 * (k % 3)), k * .25, .16)
    cl = loopify(y, .25); save(padloop(cl), 'mech_conv_loop', None, target=.11); print('  conv loop', round(len(cl) / FS, 3))
    T = 1.7; n = int(T * FS); t = np.arange(n) / FS; r = np.interp(t, [0, .15, 1.4, T], [.25, .3, 1.0, 1.0]); g = np.interp(t, [0, .1, 1.0, T], [0, .4, 1, 1])
    y = (vrate(gen, r) * .8 + vrate(motor, r * .85) * .35) * g; put(y, CK(1), 0, .7); put(y, rate(clank, .8), .01, .8)
    for k, tt in enumerate([.5, .8, 1.02, 1.2, 1.35, 1.5, 1.62]): put(y, rate(rat, 1.25), tt, .12)
    save(shape(y, T, .12, hp=30), 'mech_conv_start', None, target=.12)
    T = 2.2; n = int(T * FS); t = np.arange(n) / FS; r = np.interp(t, [0, 1.6, T], [1.0, .3, .25]); g = np.interp(t, [0, .05, 1.5, 1.9], [0, 1, .5, 0])
    y = (vrate(gen, r) * .8 + vrate(motor, r * .85) * .35) * g + at(off, n) * 3.0; put(y, rate(lc2, .65), 1.75, .8); put(y, CK(4), 1.74, .5)
    save(shape(y, T, .2, hp=30), 'mech_conv_stop', None, target=.11)
    n = int(.8 * FS); y = np.zeros(n); put(y, CK(3), 0, .8); put(y, rate(clank, .75), .03, 1); put(y, rate(lc2, .55), .04, .9)
    save(shape(y, .8, .3, hp=30), 'mech_lever', None, target=.13)
    for i, (r0, r1, end, T) in enumerate([(.9, 1.2, sq1, .62), (1.2, .9, mech2, .7), (1.0, 1.35, sq2, .55)], 1):
        n = int(T * FS); t = np.arange(n) / FS; r = np.interp(t, [0, T], [r0, r1]); g = np.interp(t, [0, .05, T - .12, T - .08], [0, 1, 1, 0])
        y = vrate(fan, r * 1.1, .2 * i) * g * .7 + vrate(motor, r * 1.3, .1 * i) * g * .4; put(y, end, T - .12, .7)
        save(shape(y, T, .06, hp=60), f'mech_servo_{i}', None, target=.1)

def biq_bp(x, f, q):   # a 2-pole resonator (band-pass), RBJ
    w = 2 * np.pi * f / FS; al = np.sin(w) / (2 * q); b0, b1, b2 = al, 0, -al; a0, a1, a2 = 1 + al, -2 * np.cos(w), 1 - al
    y = np.zeros_like(x); x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x): o = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2, x1, y2, y1 = x1, v, y1, o; y[i] = o
    return y


def formant_tv(x, F, q):   # a TIME-VARYING formant: F is a per-sample frequency array (processed in 10 ms blocks)
    y = np.zeros_like(x); B = int(.01 * FS); st = [0.0, 0.0, 0.0, 0.0]
    for s0 in range(0, len(x), B):
        f = F[s0]; w = 2 * np.pi * f / FS; al = np.sin(w) / (2 * q); b0, b2 = al, -al; a0, a1, a2 = 1 + al, -2 * np.cos(w), 1 - al; x1, x2, y1, y2 = st
        for i in range(s0, min(len(x), s0 + B)): v = x[i]; o = (b0 * v + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2, x1, y2, y1 = x1, v, y1, o; y[i] = o
        st = [x1, x2, y1, y2]
    return y


if GROUP == 'gawker':
    rng = np.random.default_rng(7)
    for i, (T, f0a, f0b, wob, open_t, wet) in enumerate([(.95, 118, 82, 4.5, .28, .5), (.7, 132, 98, 6, .18, .35), (1.15, 104, 70, 3.5, .38, .65), (.8, 125, 76, 5.2, .22, .45)], 1):
        n = int(T * FS); t = np.arange(n) / FS; u = t / T
        f0 = (f0a + (f0b - f0a) * u ** 1.3) * (1 + .035 * np.sin(2 * np.pi * wob * t) + .01 * rng.standard_normal(n).cumsum() / np.sqrt(n))
        ph = np.cumsum(f0 / FS); src = (ph % 1.0); src = (src - .5) * 2; src = lp(src, 1800) + .02 * rng.standard_normal(n)   # a soft buzzy glottal source
        op = np.clip((t - .06) / open_t, 0, 1); op = op * op * (3 - 2 * op)   # 0 = a closed nasal 'mm', 1 = an open 'uh'
        F1 = 280 + 330 * op - 60 * np.clip((u - .7) / .3, 0, 1); F2 = 900 + 250 * op; F3 = 2350 + 0 * op
        v = formant_tv(src, F1, 5) * 1.0 + formant_tv(src, F2, 7) * .45 + formant_tv(src, F3, 9) * .12
        nas = biq_bp(src, 250, 3) * (1 - op * .7) * 1.2   # the nasal murmur (strong while closed)
        y = v + nas
        g = rng.standard_normal(n); bub = np.zeros(n)
        for k in range(int(6 * wet * T * 4)):   # wet: a few tiny low gurgle pops
            c = int(rng.uniform(.15, .95) * n); L = int(.018 * FS); e = np.exp(-np.arange(L) / (.004 * FS)); bub[c:c + L] += e[:max(0, min(L, n - c))] * rng.uniform(.3, 1)
        y += biq_bp(g * bub, 420 + 200 * rng.random(), 6) * wet * 2.2
        env = np.minimum(1, t / .09) * np.clip((T - t) / (.35 * T), 0, 1) ** 1.6 * (1 + .12 * np.sin(2 * np.pi * 2.2 * t))
        save(shape(y * env, T, .05, hp=55), f'gwk_moan_{i}', None, target=.07)

if GROUP == 'drive':
    R = lambda n: os.path.join(SRC, 'race', n); Cc = lambda n: os.path.join(SRC, 'car', n)
    for nm, f in (('drv_eng_idle', 'loop_0.wav'), ('drv_eng_rev', 'loop_4_0.wav')):
        x = load(R(f)); x = x - x.mean(); x2 = np.concatenate([x, x]); xf = int(.04 * FS); L = loopify(x2[:len(x) + xf], .04)   # a tiny equal-power seam over its own wrap
        save(padloop(L), nm, None, target=.12); print('  loop', nm, round(len(L) / FS, 4))
    save(shape(load(Cc('car_engine_start_up_0.ogg')), 1.9, .35, hp=30), 'drv_eng_start', None, target=.12)
    save(shape(load(Cc('car_engine_turning_off_0.ogg')), 1.9, .5, hp=30), 'drv_eng_off', None, target=.08)

if GROUP == 'drive2':   # (Dec 22, Colin on his iPhone: "it doesn't make any noise like it's actually going") the 2540 loops held 94-97 % of their energy under 80 Hz: a phone speaker plays none of it
    # SRC holds the downloads: loop_0.wav, loop_4_0.wav ("Racing car engine sound loops", domasx2), some/ = "Some sounds" (Ziph) motorseamless*.wav + fire_seamless.wav, rocket_engine.001.wav
    # ("Rocket Engine", theMinesAreShakin), explosion_dull.flac ("Dull explosion", qubodup), flame_0.ogg ("Catching fire", themightyglider). All CC0, OpenGameArt.
    R = lambda n: os.path.join(SRC, n); N = lambda x: x / rms(x)
    h1 = lambda x, fc: x - lp(x, fc)
    hpf = lambda x, fc: h1(h1(x, fc), fc)   # 12 dB / octave: no headroom spent on what a phone cannot play
    def drive(x, g, bias=.25): y = np.tanh(N(x) * g + bias); return N(y - y.mean())   # an asymmetric soft clip: the sub's energy becomes its harmonics (octaves + fifths up to ~2 kHz)
    def tile(x, secs, k):   # k whole copies of a loop in exactly secs (a hair of resampling), so the result still loops
        n = int(secs * FS); src = np.concatenate([np.tile(x - x.mean(), k), x[:1] - x.mean()]); return np.interp(np.arange(n) * (len(src) - 1) / n, np.arange(len(src)), src)
    def fit(x, secs): n = int(secs * FS); src = np.concatenate([x, x[:1]]); return np.interp(np.arange(n) * (len(src) - 1) / n, np.arange(len(src)), src)
    S = 4.0; mot = lambda i: N(fit(load(R(f'some/motorseamless{i:02d}.wav')), S))
    wrap = lambda f, x: f(np.concatenate([x, x, x]))[len(x):2 * len(x)]   # a filter run round the loop (no edge)
    a = tile(load(R('loop_0.wav')), S, 5); b = tile(load(R('loop_4_0.wav')), S, 7)
    idle = N(wrap(lambda x: hpf(lp(drive(x, 3.4), 1900), 105), a)) + .55 * wrap(lambda x: hpf(x, 90), mot(13)) + .2 * wrap(lambda x: hpf(x, 600), mot(1))
    rev = N(wrap(lambda x: hpf(lp(drive(x, 4.2, .35), 2600), 110), b)) + .4 * wrap(lambda x: hpf(x, 120), mot(12)) + .3 * wrap(lambda x: hpf(x, 700), mot(3))
    save(padloop(idle), 'drv2_idle', None, target=.13); save(padloop(rev), 'drv2_rev', None, target=.13)
    rk = load(R('rocket_engine.001.wav')); rk = rk[int(.5 * FS):int(5.4 * FS)]; fi = load(R('some/fire_seamless.wav'))[:len(rk)]
    jet = N(hpf(lp(drive(rk, 5, .4), 1500), 130)) + .75 * N(hpf(lp(drive(fi, 5, .3), 1900), 190)) + .45 * N(hpf(lp(drive(rk, 12, .2), 2400), 420))
    save(padloop(loopify(jet, .5)), 'drv2_jet', None, target=.14)
    ex = load(R('explosion_dull.flac')); t = np.arange(int(1.15 * FS)) / FS; slow = np.interp(np.arange(0, len(ex) - 1, .55), np.arange(len(ex)), ex); th = np.zeros(len(t)); th[:min(len(th), len(slow))] = N(slow)[:len(th)]
    th = drive(lp(th, 900), 2.2, .1) * np.minimum(1, np.exp(-(t - .12) * 9)); fl = load(R('flame_0.ogg')); f2 = np.zeros(len(t)); q = int(.03 * FS); f2[q:q + len(fl)] = N(fl)[:len(t) - q]
    j2 = N(jet)[:len(t)] * np.minimum(1, (t / .16) ** 1.5) * np.exp(-np.maximum(0, t - .22) * 4.2); x = 1.5 * hpf(th, 45) + .8 * drive(f2, 2, .1) * np.exp(-t * 5) + 1.0 * j2
    save(shape(x, 1.15, .5, hp=40), 'drv2_ignite', None, target=.2)

def scatter(L, events, rng, dens, seg):   # a seamless loop of length L s: one-shots dropped at random (wrapping round the end)
    n = int(L * FS); y = np.zeros(n)
    for k in range(int(dens * L)):
        e = events[rng.integers(len(events))] * rng.uniform(.25, 1); i = rng.integers(n); m = len(e); j = np.arange(m); y[(i + j) % n] += e
    return y


if GROUP == 'rain':
    rng = np.random.default_rng(11); RN = lambda *a: os.path.join(SRC, *a); n1 = lambda x: x / max(1e-9, np.abs(x).max())
    lp2 = lambda x, fc: lp(lp(x, fc), fc); crest = lambda x: np.abs(x).max() / np.sqrt((x ** 2).mean())
    def calm(x, L):   # the steadiest L-second window: no loud drip that would give the loop away each time round
        n = int(L * FS); return min((x[k:k + n] for k in range(0, len(x) - n, FS // 2)), key=crest)
    for nm, f, L, xf, fc in (('rn_bed', 'amb_rain_loop_1.ogg', 9.0, 1.2, 3000), ('rn_bed2', 'amb_rain2.ogg', 7.3, 1.2, 3600), ('rn_gutter', 'rain-gutter-loop_0.mp3', 5.7, .8, 4200)):
        x = load(RN(f), 1, 58); y = calm(lp2(x - x.mean(), fc), L + xf); y = loopify(y, xf); g = np.abs(y).max() / (5.0 * np.sqrt((y ** 2).mean()))
        if g > 1: k = 5.0 * np.sqrt((y ** 2).mean()) * .8; y = k * np.tanh(y / k)   # the last peaks leaned on
        save(padloop(y), nm, None, target=.09); print('  loop', nm, round(len(y) / FS, 3), 'crest %.1f' % crest(y))
    th = lp2(load(RN('rain-thunder.ogg'), 21, 8), 700); save(shape(th, 8, 4, hp=45), 'rn_thunder', None, target=.08)
    w = load(RN('water%20drops.mp3'), 0, 170); a = np.abs(w); ev = np.convolve(a, np.ones(64) / 64, 'same'); thr = np.percentile(ev, 99.2); hits = []; last = -1e9
    for i in np.nonzero((ev[1:] > thr) & (ev[:-1] <= thr))[0]:
        if i - last > .3 * FS: hits.append(i)
        last = i
    drops = []
    for i in hits:
        g = w[max(0, i - int(.004 * FS)): i + int(.24 * FS)]
        if len(g) < int(.2 * FS): continue
        head, tail = np.sqrt((g[:int(.05 * FS)] ** 2).mean()), np.sqrt((g[-int(.05 * FS):] ** 2).mean())
        if tail > head * .22: continue   # only a clean single drop that dies away
        Sx = np.abs(np.fft.rfft(g)) ** 2; f = np.fft.rfftfreq(len(g), 1 / FS); drops.append((float((Sx * f).sum() / Sx.sum()), g))
    drops.sort(key=lambda t: t[0]); m = len(drops); print('  clean drops', m, [int(d[0]) for d in drops[::max(1, m // 8)]])
    pick = lambda a, b, k: [drops[min(m - 1, int(j))][1] for j in np.linspace(a * m, b * m - 1, k)]
    soft = [d for d in drops if 700 < d[0] < 5000]; bright = [d for d in drops if 4000 < d[0] < 8000]; of = lambda L, k: [L[int(j)][1] for j in np.linspace(0, len(L) - 1, k)]
    D = [shape(lp2(x, 4200), .24, .12, hp=250) for x in of(soft, 5)]; T = [shape(lp2(x, 5000), .12, .06, hp=1500) for x in of(bright, 4)]   # no crackle: the top rolled off
    A = [shape(lp2(x, 1500), .1, .07, hp=220) for x in pick(.1, .6, 4)]   # a drop into cloth / a bag: only its dull front
    P = [shape(lp2(load(RN('sp', f'splash_{k:02d}.ogg')), 3600), .3, .2, hp=180) for k in (2, 6, 11, 14)]
    MT = [load(RN('mw', f)) for f in ('metal_hit_01.ogg', 'metal_hit_04.ogg', 'metal_hit_05.ogg', 'metal_sheet_02.ogg')]
    K = []
    for i, x in enumerate(MT):   # a plink: a real drop + the thin ring of a real metal tap
        y = shape(rate(lp2(onset(x), 4000), (1.45, 1.3, 1.6, 1.25)[i]), .34, .28, hp=700); n = int(.34 * FS); K.append(n1(at(D[i % len(D)], n)) * .55 + n1(at(y, n)) * .5)
    for nm, L, tg, T0 in (('drop', D, .06, .24), ('tick', T, .035, .12), ('pat', A, .05, .1), ('plop', P, .05, .3), ('plink', K, .045, .34)):
        for i, x in enumerate(L, 1): save(x, f'rn_{nm}_{i}', None, target=tg)
    sc = lambda L, E, dens: scatter(L, [n1(x) for x in E], rng, dens, 0)
    save(padloop(lp2(sc(6.1, A + D, 42) + .35 * sc(6.1, A, 60), 3000)), 'rn_roof', None, target=.07)
    save(padloop(lp2(sc(5.3, A + A + K, 38), 3200)), 'rn_drum', None, target=.07); print('  loops rn_roof 6.1, rn_drum 5.3')


if GROUP == 'doors':
    DR = lambda *a: os.path.join(SRC, *a); hp = lambda x, fc: x - lp(x, fc)
    d = rate(load(DR('dog_mono.wav')), .9); y = np.zeros(int(3.0 * FS)); n = min(len(d), len(y)); y[:n] += d[:n]; e = rate(d[:int(.55 * FS)], 1.04); k = int(2.32 * FS); m = min(len(e), len(y) - k); y[k:k + m] += .8 * e[:m]
    save(shape(y, 2.95, .25, hp=90), 'dr_dog', None, target=.16)
    g = load(DR('giggle.ogg')); l = load(DR('laugh2.ogg')); a = load(DR('clap.ogg'), 5, 5); L = int(3.6 * FS); y = np.zeros(L); rng = np.random.default_rng(4); nz = lambda x: x / rms(x)
    for r, st, t0, v in ((.74, .0, .0, 1), (.82, .9, .05, 1), (.9, 1.7, .12, .8), (.68, 2.2, .02, 1), (1.0, .4, .2, .55), (.78, 2.9, .3, .9)):   # one small group, six times over: men + women, never in step
        x = nz(rate(g[int(st * FS):], r)); i = int(t0 * FS); m = min(len(x), L - i); y[i:i + m] += v * x[:m]
    for (s0, s1), t0, r, v in (((.7, 1.9), .25, .85, .8), ((2.4, 4.0), .5, .8, .8), ((23.6, 25.6), .1, .82, 1.0), ((7.2, 8.6), 1.1, .9, .6)):   # a few voices that stand out
        x = nz(rate(l[int(s0 * FS):int(s1 * FS)], r)); i = int(t0 * FS); m = min(len(x), L - i); y[i:i + m] += v * x[:m]
    t = np.arange(L) / FS; y *= np.minimum(1, t / .22) * np.where(t < 1.5, 1, np.exp(-(t - 1.5) * 1.1)); c = nz(a)[:L] * np.clip((t - 1.1) / .9, 0, 1) * np.where(t < 2.6, 1, np.exp(-(t - 2.6) * 1.5)); y = y + 1.5 * c
    y = np.tanh(hp(lp(lp(y, 3400), 3800), 260) * .35)   # a television's small speaker
    save(shape(y, 3.55, .7), 'dr_tv', None, target=.15)


if GROUP == 'tram':   # (the city street's tram, 12zh_tramsnd) sources in one folder; all CC0, see audio/CREDITS.txt
    TR = lambda f: load(os.path.join(SRC, f)); n1 = lambda x: x / (np.abs(x).max() + 1e-9); hp1 = lambda x, fc: x - lp(x, fc); cut = lambda x, a, b: x[int(a * FS):int(b * FS)].copy()
    # a wheel over a joint: a heavy low knock (Kenney's plate, slowed) + a slammed door's body + the short ring of the rail
    for i, (k, r0, r1, rg, r2) in enumerate((('impactMetal_003.ogg', .8, .72, 'clank1.wav', .8), ('impactMetal_004.ogg', .72, .66, 'metal_hit_03.ogg', .72), ('impactMetal_001.ogg', .95, .78, 'clank1.wav', .68)), 1):
        N = int(.42 * FS); a = at(n1(rate(onset(TR(k)), r0)), N); b = at(n1(rate(onset(TR('metal_slam_01.ogg')), r1)), N); c = at(n1(hp1(rate(onset(TR(rg)), r2), 300)), N)
        t = np.arange(N) / FS; save(shape(np.tanh(1.5 * (.75 * a * np.exp(-t * 7) + .8 * b * np.exp(-t * 9) + .33 * lp(c, 4200) * np.exp(-t * 14))), .42, .25, hp=55), f'tram_clack_{i}', None, target=.17)
    # two notes, falling (a real bell, bell_ding3, the second a major third lower; the mallet's knock held down so it rings), under 1 s
    b = TR('bell_ding3.wav'); N = int(.95 * FS); y = np.zeros(N)
    for r, t0, v in ((2.5, 0, .85), (2.0, .3, 1.0)):
        x = rate(onset(b), r); q = np.arange(len(x)) / FS; x = n1(np.tanh(n1(x) * 3) * np.minimum(1, q / .006 + .15)); k = int(t0 * FS); m = min(len(x), N - k); y[k:k + m] += v * x[:m] * np.exp(-q[:m] * (4.5 if t0 == 0 else 2.2))
    save(shape(lp(hp1(y, 350), 6500), .95, .3), 'tram_chime', None, target=.13)
    # doors: the latch, the slide, the stop (an elevator door's own start, middle and end, the long slide cut out)
    d = TR('elevator_door.wav'); N = int(.86 * FS); y = np.zeros(N)
    for a0, a1, t0, v, fi, fo in ((.10, .36, 0, .8, .004, .12), (2.0, 2.62, .12, .62, .1, .12), (3.20, 3.52, .64, 1.25, .01, .15)):
        x = cut(d, a0, a1); n = len(x); q = np.arange(n) / FS; x *= np.minimum(1, q / fi) * np.minimum(1, (n / FS - q) / fo); k = int(t0 * FS); m = min(n, N - k); y[k:k + m] += v * x[:m]
    save(shape(hp1(y, 90), .86, .12), 'tram_door', None, target=.14)
    # the motor: a hard disk's own electric motor (its whine at 1415 + 2836 Hz) at three speeds, on a generator's hum; phone speakers play the whine + the harmonics, not the sub
    nz = lambda x: x / rms(x); L = int(3.9 * FS); T = lambda x: np.resize(loopify(x, .25), L); e = TR('edev.flac'); g = TR('generator.mp3')
    y = .9 * nz(hp1(hp1(T(rate(e, .72)), 500), 500)) + .7 * nz(hp1(T(rate(e, .5)), 200)) + .75 * nz(hp1(T(rate(g, 2.6)), 160)) + .3 * nz(hp1(hp1(T(rate(e, .36)), 300), 300)); y = np.tanh(y * .55)
    k = int(.4 * FS); v = np.sqrt(np.convolve(np.pad(y ** 2, k // 2, mode='wrap'), np.ones(k) / k, 'same')[k // 2:k // 2 + L]); y = y / v   # level: no throb on each repeat
    save(padloop(loopify(lp(lp(hp1(y, 90), 4500), 6000), .5)), 'tram_hum', None, target=.12)
    # easing to a stop: real metal scrapes slowed to a low, soft squeal that sinks as it slows, over the shoes' rub; no shriek (the top rolled off)
    N = int(3.1 * FS); t = np.arange(N) / FS; y = np.zeros(N); rub = np.zeros(N)
    for f, r, t0, w in (('scrape-7.ogg', .5, 0, .7), ('scrape-4.ogg', .47, .55, .9), ('scrape-8.ogg', .44, 1.05, 1.0), ('scrape-5.ogg', .38, 1.5, .85)):
        x = rate(TR(f), r); x = x[int(.12 * len(x)):int(.8 * len(x))]; q = np.sqrt(np.convolve(x ** 2, np.ones(2205) / 2205, 'same')) + .02 * np.abs(x).max(); x = nz(x / q); m = min(len(x), N - int(t0 * FS)); h = np.sin(np.pi * np.clip(np.arange(len(x)) / len(x), 0, 1)) ** .6; k = int(t0 * FS)
        y[k:k + m] += w * (x * h)[:m]
    for f, r, t0 in (('scrape-5.ogg', .22, 0), ('scrape-8.ogg', .2, .9)):
        x = rate(TR(f), r); x = nz(lp(x, 500)); m = min(len(x), N - int(t0 * FS)); k = int(t0 * FS); rub[k:k + m] += x[:m]
    sq = sum(v * nz(biq_bp(y, f, 5)) for f, v in ((720, 1.0), (1040, .55), (1580, .22)))
    y = (.8 * nz(sq) + .25 * nz(lp(lp(y, 1800), 1800)) + .4 * nz(lp(rub, 700))) * np.minimum(1, t / .5) * np.where(t < 1.9, 1, np.clip((3.05 - t) / 1.15, 0, 1) ** 1.3)
    save(shape(lp(np.tanh(y * .5), 3200), 3.05, .3, hp=120), 'tram_brake', None, target=.12)


if GROUP == 'melee':   # her kicks / punches by what they hit + the slam landing (06 sfxMelHit / sfxSlamLand); all CC0, see audio/CREDITS.txt
    ML = lambda f: load(os.path.join(SRC, f)); n1 = lambda x: x / (np.abs(x).max() + 1e-9); hp1 = lambda x, fc: x - lp(x, fc)
    def hit(f):   # from the blow itself (these recordings start with the arm's whoosh)
        x = ML(f); i = int(np.argmax(np.abs(x) > .6 * np.abs(x).max())); y = x[max(0, i - int(.006 * FS)):].copy(); y[:int(.002 * FS)] *= np.linspace(0, 1, int(.002 * FS)); return y
    def mix(parts, T, drive=2.8):   # (sample, rate, gain, start s, decay 1/s, lowpass, highpass)
        N = int(T * FS); y = np.zeros(N)
        for x, r, g, t0, dec, lo, hi in parts:
            x = rate(x, r); x = lp(lp(x, lo), lo) if lo else x; x = hp1(x, hi) if hi else x; x = n1(x); k = int(t0 * FS); m = min(len(x), N - k); y[k:k + m] += g * x[:m] * np.exp(-np.arange(m) / FS * dec)
        return np.tanh(y * drive)
    P = lambda i: hit(f'qubodupPunch0{i}.flac'); H = lambda n: hit(f'hit{n:02d}.flac'); O = lambda f: onset(ML(f))
    for i, (h, p, c, cr) in enumerate(((23, 4, 'bfh1_breaking_02.ogg', .7), (36, 5, 'bfh1_wood_breaking_04.ogg', .62), (31, 1, 'bfh1_breaking_03.ogg', .66), (7, 4, 'bfh1_breaking_02.ogg', .58)), 1):
        save(shape(mix([(H(h), .92, .8, 0, 9, 5200, 0), (P(p), .85, .75, 0, 7, 4500, 0), (O(c), cr, .3, .012, 16, 3600, 250)], .42), .42, .2, hp=50), f'mk_body_{i}', None, target=.3)
    for i, (h, p, a, c, cr) in enumerate(((36, 4, '003', 'metal_slam_01.ogg', .85), (23, 5, '000', 'metal_sheet_04.ogg', .7), (31, 1, '004', 'metal_slam_01.ogg', .72), (7, 2, '003', 'metal_sheet_01.ogg', .62)), 1):
        save(shape(mix([(H(h), .85, .7, 0, 10, 4500, 0), (P(p), .8, .6, 0, 8, 4000, 0), (O(f'impactMetal_{a}.ogg'), (1.25, 1.1, 1.4, .95)[i - 1], .55, 0, 6, 0, 0), (O(c), cr, .5, .006, 12, 4200, 150), (O('bfh1_metal_falling_03.ogg'), .5, .2, .02, 18, 3800, 300)], .5), .5, .25, hp=50), f'mk_metal_{i}', None, target=.3)
    for i, (h, p, c, cr) in enumerate(((23, 5, 'bfh1_rock_breaking_01.ogg', .75), (36, 4, 'bfh1_rock_falling_01.ogg', .6), (31, 2, 'stones_01.ogg', .55), (7, 1, 'bfh1_rock_breaking_03.ogg', .5)), 1):
        save(shape(mix([(H(h), .85, .7, 0, 9, 4500, 0), (P(p), .8, .7, 0, 8, 4000, 0), (ML('break_stone.wav')[:int(.35 * FS)], .95, .5, 0, 9, 4200, 90), (O(c), cr, .4, .01, 7, 4500, 250)], .52), .52, .25, hp=50), f'mk_stone_{i}', None, target=.3)
    for i, (h, b, r) in enumerate(((21, 7, .8), (33, 24, .74), (35, 20, .7)), 1):   # the finisher's weight, under the hit
        save(shape(mix([(H(h), r, .9, 0, 6, 2600, 0), (H(b), r * .9, .5, .015, 7, 1800, 0), (P(4), .6, .5, 0, 8, 3000, 0)], .6, 3.0), .6, .35, hp=40), f'mk_fin_{i}', None, target=.3)
    for i, (h, b, r) in enumerate(((21, 24, .62), (24, 33, .58), (35, 20, .6), (33, 21, .55)), 1):   # the slam: one deep thump (harmonics a phone can play, not only sub)
        save(shape(mix([(H(h), r, .95, 0, 4.5, 2200, 0), (H(b), r * .85, .5, .02, 5, 1500, 0), (hit('crush.wav'), .8, .5, 0, 6, 1800, 0), (P(1 + i % 4), .5, .5, 0, 7, 2600, 0)], .85, 3.2), .85, .5, hp=38), f'slm_thump_{i}', None, target=.32)
    bs = ML('break_stone.wav')
    for i, (a, r, c, cr, c2) in enumerate(((0, .8, 'bfh1_rock_breaking_01.ogg', .6, 'stones_03.ogg'), (.12, .7, 'bfh1_rock_falling_01.ogg', .5, 'stones_01.ogg'), (.3, .85, 'bfh1_rock_breaking_03.ogg', .42, 'stones_02.ogg'), (.05, .62, 'bfh1_breaking_03.ogg', .5, 'stones_03.ogg')), 1):   # concrete cracking
        save(shape(mix([(bs[int(a * FS):int((a + .9) * FS)], r, .8, 0, 4, 4200, 80), (O(c), cr, .6, .004, 5, 5000, 180), (O(c2), .6, .3, .06, 5, 4200, 250)], .8), .8, .4, hp=70), f'slm_crack_{i}', None, target=.26)
    rng = np.random.default_rng(8); bits = [O(f'bfh1_rock_falling_0{k}.ogg') for k in (2, 4, 5, 6, 8, 9)] + [O(f'stones_0{k}.ogg')[:int(.3 * FS)] for k in (1, 3, 4)]
    for i in (1, 2, 3):   # debris settling: chunks coming down, fewer + softer
        ev = []; t = .02
        while t < 1.05: ev.append((bits[rng.integers(len(bits))], rng.uniform(.45, .8), .75 * np.exp(-t * 1.9) * rng.uniform(.5, 1), t, 9, 3800, 220)); t += rng.uniform(.03, .08) * (1 + 2.2 * t)
        save(shape(mix(ev, 1.3, 1.2), 1.3, .4, hp=90), f'slm_debris_{i}', None, target=.09)
    for i, (a, ra, b, rb) in enumerate((('splash_02.ogg', .6, 'splash_10.ogg', .5), ('splash_11.ogg', .62, 'splash_04.ogg', .7), ('splash_08.ogg', .55, 'splash_10.ogg', .42)), 1):   # into water: a slap + a big slosh, the thump under it
        save(shape(mix([(O(b), rb, .8, 0, 5, 3500, 0), (O(a), ra, .8, .01, 2.6, 6500, 0), (O('splash_13.ogg'), .6, .4, .12, 3, 5000, 0), (H(21), .6, .4, 0, 7, 900, 0)], 1.1), 1.1, .5, hp=60), f'slm_splash_{i}', None, target=.2)


if GROUP == 'water':   # the new water (12zk_water): a car wading, a big splash, her feet, a small splash; all CC0, see audio/CREDITS.txt
    WT = lambda f: load(os.path.join(SRC, f)); n1 = lambda x: x / (np.abs(x).max() + 1e-9); hp1 = lambda x, fc: x - lp(x, fc); nz = lambda x: x / rms(x)
    def body(f, a=0.0):   # from the splash itself
        x = WT(f)[int(a * FS):]; i = int(np.argmax(np.abs(x) > .35 * np.abs(x).max())); return x[max(0, i - int(.01 * FS)):]
    def mixw(parts, T, drive):
        N = int(T * FS); y = np.zeros(N)
        for x, r, g, t0, dec, lo, hi in parts:
            x = rate(x, r); x = lp(x, lo) if lo else x; x = hp1(x, hi) if hi else x; x = n1(x); k = int(t0 * FS); m = min(len(x), N - k); q = np.arange(m) / FS; y[k:k + m] += g * x[:m] * np.exp(-q * dec) * np.minimum(1, q / .004)
        return np.tanh(y * drive)
    # the loop: river waves (steady water moving) + slapping pushes scattered evenly, levelled, so it neither throbs nor clicks at any pitch
    L = int(3.9 * FS); v = WT('vistula.wav'); w = FS // 2; e = np.array([np.sqrt((v[i:i + L] ** 2).mean()) / (np.abs(v[i:i + L]).max() + 1e-9) for i in range(0, len(v) - L, w)]); a, b = np.argsort(e)[::-1][[0, 3]] * w   # its steadiest stretches
    rng = np.random.default_rng(12); s = np.zeros(int(3.4 * FS)); sl = [n1(rate(body(f), r))[:int(.6 * FS)] for f, r in (('splash_02.ogg', .55), ('splash_10.ogg', .5), ('splash_11.ogg', .6), ('bucket1.wav', .6), ('splash_08.ogg', .5))]
    for k in range(24):
        x = sl[k % 5] * np.linspace(1, 0, len(sl[k % 5])) * rng.uniform(.6, 1); i = int((k + rng.uniform(0, .8)) / 24 * len(s)); s[(i + np.arange(len(x))) % len(s)] += x
    bed = loopify(.8 * nz(v[a:a + L]) + .5 * nz(rate(v[b:b + int(L * .7) + 40], .7)[:L]), .5)[:len(s)]; y = nz(bed) + .75 * nz(s); k = int(.5 * FS)
    g = np.sqrt(np.convolve(np.pad(y ** 2, k // 2, mode='wrap'), np.ones(k) / k, 'same')[k // 2:k // 2 + len(y)]); y = np.tanh(y / g * .5)
    save(padloop(lp(lp(hp1(y, 110), 5200), 7000)), 'water_wade', None, target=.13)
    for i, (r, m, c, cr) in enumerate(((.82, .7, 'splash_04.ogg', .7), (.7, .85, 'splash_11.ogg', .55), (.95, .6, 'splash_08.ogg', .5)), 1):   # a car hitting water: the slap, the wall of water, what falls back
        save(shape(mixw([(body('cannon_miss.ogg'), r, .9, 0, 1.6, 6500, 0), (WT('hit21.flac')[int(.2 * FS):], .6, .45, 0, 7, 900, 0), (body('milk.mp3'), m, .55, .03, 2.5, 5000, 0), (body(c), cr, .6, .1, 2.2, 6000, 0), (body('bucket1.wav'), .7, .4, .42, 3, 5000, 200)], 1.25, 1.6), 1.25, .55, hp=60), f'water_big_{i}', None, target=.2)
    for i, (a, ar, b, br, t1) in enumerate((('bucket1.wav', .72, 'splash_10.ogg', .55, .1), ('splash_02.ogg', .6, 'bucket2.wav', .7, .13), ('splash_14.ogg', .5, 'splash_09.ogg', .5, .08)), 1):   # a leg going in, the water closing after it
        save(shape(mixw([(body(a), ar, .8, 0, 7, 3800, 120), (body(b), br, .6, t1, 6, 3000, 100)], .42, 1.2), .42, .22, hp=90), f'water_step_{i}', None, target=.12)
    for i, (a, ar, b, br) in enumerate((('splash_10.ogg', .7, 'splash_02.ogg', .8), ('bucket2.wav', .85, 'splash_09.ogg', .7), ('splash_08.ogg', .75, 'splash_10.ogg', .6)), 1):   # any small splash
        save(shape(mixw([(body(a), ar, .8, 0, 4.5, 6000, 0), (body(b), br, .6, .02, 5, 5000, 0), (body(('milk.mp3', 'cannon_miss.ogg', 'splash_11.ogg')[i - 1]), (1.0, 1.25, .8)[i - 1], .5, .015, 4.5, 5500, 150)], .65, 1.8), .65, .35, hp=90), f'splash_{i}', None, target=.15)


if GROUP == 'gaps':   # four sounds the code asked for and nobody had made (chime, spark, plastic; 'servo' reuses mech_servo): quiet ones; all CC0, see audio/CREDITS.txt
    GP = lambda f: load(os.path.join(SRC, f)); n1 = lambda x: x / (np.abs(x).max() + 1e-9); hp1 = lambda x, fc: x - lp(x, fc)
    b = rate(onset(GP('bell_ding3.wav')), 1.68); q = np.arange(len(b)) / FS; y = n1(np.tanh(n1(b) * 2.5) * np.minimum(1, q / .008 + .1)); save(shape(lp(hp1(y, 250), 5500), 1.05, .6), 'chime_1', None, target=.09)   # one bell (the callers climb it by pitch)
    sp, cs, sn = GP('spark.wav'), GP('continuousspark.wav'), GP('snaploop.wav')
    for i, (r, c0, s0) in enumerate(((.8, 0, 2.7), (.7, .04, 1.2), (.9, .02, 3.6)), 1):   # a dry electric spit: a small Tesla generator's sparks, no tone in it
        N = int(.32 * FS); y = np.zeros(N)
        for x, t0, g in ((onset(rate(sp, r)), 0, .9), (rate(cs[int(c0 * FS):], r), .05, .5), (sn[int(s0 * FS):int((s0 + .16) * FS)], .1, .45)): x = n1(x); k = int(t0 * FS); m = min(len(x), N - k); y[k:k + m] += g * x[:m] * np.exp(-np.arange(m) / FS * 9)
        save(shape(lp(y, 6500), .32, .15, hp=500), f'spark_{i}', None, target=.07)
    for i, (f, r, f2) in enumerate((('08', .8, '11'), ('10', .72, '07'), ('09', .7, '08')), 1):   # a hollow plastic knock + its rattle
        x = GP(f'Plastic_{f}.wav'); k = int(np.argmax(np.abs(x))); x = rate(x[max(0, k - 200):], r); z = GP(f'Plastic_{f2}.wav'); k = int(np.argmax(np.abs(z))); z = rate(z[max(0, k - 200):], r * .85); N = int(.34 * FS); y = at(n1(x), N) * .9; m = N - int(.03 * FS); y[-m:] += .5 * at(n1(z), m)
        save(shape(np.tanh(lp(y, 4500) * 1.6), .34, .2, hp=110), f'imp_plastic_{i}', None, target=.12)


if GROUP == 'carwater':   # a CAR in water, take 2 (Colin on water_big + water_wade: "it sounded like an explosion"): bright + wet, nothing under ~200 Hz, soft attacks. Three versions to pick from; "40 CC0 water / splash / slime SFX" (CC0) only
    WT = lambda f: load(os.path.join(SRC, f)); nz = lambda x: x / rms(x); n1 = lambda x: x / (np.abs(x).max() + 1e-9); rng = np.random.default_rng(5)
    def band(x, lo, hi, w=.25):   # a clean band (soft edges, no phase smear): what a car in water has, and none of the boom
        X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / FS) + 1e-6; X *= 1 / (1 + (lo / f) ** 8) * 1 / (1 + (f / hi) ** 4); return np.fft.irfft(X, len(x))
    SP = lambda n: WT(f'splash_{n:02d}.ogg')
    def grains(files, T, n, g=.13, r=(.85, 1.2)):   # moving water out of real splashes: hundreds of short overlapping pieces, wrapped, so it is seamless and never the same twice
        N = int(T * FS); y = np.zeros(N); X = [nz(band(SP(k), 220, 15000)) for k in files]
        for j in range(n):
            x = X[rng.integers(len(X))]; a = int(g * FS * rng.uniform(.7, 1.6)); e = np.convolve(x ** 2, np.ones(441) / 441, 'same'); good = np.nonzero(e[:max(1, len(x) - a)] > .15 * e.max())[0]
            if not len(good): continue
            i = int(good[rng.integers(len(good))]); s = rate(x[i:i + a], rng.uniform(*r)); s = nz(s) * np.hanning(len(s)); k = int((j + rng.random()) / n * N); y[(k + np.arange(len(s))) % N] += s * rng.uniform(.6, 1.2)
        return y
    def level(y, k=.35):   # even it out over k s (wraps)
        k = int(k * FS); return y / np.sqrt(np.convolve(np.pad(y ** 2, k // 2, mode='wrap'), np.ones(k) / k, 'same')[k // 2:k // 2 + len(y)])
    def lp_loop(f, T): x = band(WT(f), 200, 14000); L = int((T + .4) * FS); return loopify(np.resize(loopify(x, .3), L), .4)[:int(T * FS)]
    def laps(files, T, n, r):   # single wet slaps + gulps along the slow loop
        N = int(T * FS); y = np.zeros(N)
        for j in range(n): x = n1(band(SP(files[j % len(files)]), 260, 9000)); x = rate(x, rng.uniform(*r))[:int(.4 * FS)]; x = x * np.linspace(1, 0, len(x)); x[:int(.012 * FS)] *= np.linspace(0, 1, int(.012 * FS)); k = int((j + rng.uniform(0, .7)) / n * N); y[(k + np.arange(len(x))) % N] += x * rng.uniform(.5, 1)
        return y
    T = 3.7; lap0 = lp_loop('loop_water_01.ogg', T); lap3 = lp_loop('loop_water_03.ogg', T); bub = lp_loop('loop_bubbles_1.ogg', T); rain = lp_loop('loop_rain.ogg', T)
    V = {'a': dict(run=.9 * nz(grains((5, 1, 12, 14), T, 420)) + .45 * nz(lap3) + .35 * nz(laps((2, 11, 8), T, 22, (.9, 1.3))), lap=.8 * nz(lap3) + .5 * nz(laps((2, 11, 8), T, 11, (.8, 1.1))) + .2 * nz(bub), hi=11000),     # spray + slaps
         'b': dict(run=.7 * nz(grains((2, 11, 13, 8), T, 360, .16)) + .6 * nz(lap0) + .4 * nz(laps((2, 11, 10), T, 26, (.9, 1.3))) + .15 * nz(bub), lap=.8 * nz(lap0) + .45 * nz(bub) + .5 * nz(laps((10, 2, 11), T, 10, (.8, 1.1))), hi=8000),   # wetter, more gurgle
         'c': dict(run=1.0 * nz(grains((5, 7, 6, 15, 12), T, 700, .09, (.95, 1.3))) + .3 * nz(rain), lap=.7 * nz(grains((5, 12, 14), T, 200, .15, (.8, 1.0))) + .4 * nz(lap3), hi=14000)}   # almost only tyre hiss
    for v, D in V.items():
        for nm, tg in (('run', .13), ('lap', .10)): save(padloop(np.tanh(level(band(D[nm], 210, D['hi'])) * .6)), f'wcar_{v}_{nm}', None, target=tg)
    def entry(v, i):   # the tyres meet it: a quick wet slap that swells in, a sheet of spray going up, then the water falling back
        N = int(1.7 * FS); t = np.arange(N) / FS; slapf, dropf = ((2, 11, 8), (12, 14, 3)) if v != 'c' else ((12, 15, 14), (14, 3, 15)); up, dn, sl = {'a': (.05, 3.4, .75), 'b': (.06, 3.0, .95), 'c': (.10, 3.6, .25)}[v]
        sheet = nz(grains({'a': (5, 1, 12, 7), 'b': (2, 11, 13, 5), 'c': (5, 7, 6, 1)}[v], 1.7, 260, .11, (.9, 1.25))) * np.minimum(1, t / up) ** 1.5 * np.exp(-np.maximum(0, t - up) * dn)
        x = n1(band(SP(slapf[(i - 1) % 3]), 240, 9000)); x = rate(x, (1.0, .92, 1.1)[i - 1])[:int(.5 * FS)]; a = int(.018 * FS); x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2; y = 1.0 * sheet; y[:len(x)] += sl * 3.2 * x * np.exp(-np.arange(len(x)) / FS * 5)
        for j in range(15):   # what falls back: single drops + small slaps, thinning
            q = .3 + 1.1 * (j / 15) ** 1.2 + rng.uniform(0, .06); d = n1(band(SP(dropf[j % 3]), 400, 10000))[:int(.16 * FS)] * np.linspace(1, 0, int(.16 * FS)); d[:200] *= np.linspace(0, 1, 200); k = int(q * FS); m = min(len(d), N - k); y[k:k + m] += .8 * np.exp(-q * 1.5) * rng.uniform(.5, 1) * d[:m]
        y = band(y, 210, V[v]['hi']); f = int(.4 * FS); y[-f:] *= np.linspace(1, 0, f); return np.tanh(y / (np.abs(y).max() + 1e-9) * 1.6)
    for v in V:
        for i in (1, 2, 3): save(entry(v, i), f'wcar_{v}_in_{i}', None, target=.13)
    # d = Colin's pick, blended: version 2 ("the most balanced"), its slow loop as it is, version 1's fast spray mixed into the fast one; its entry with hardly any single drops ("nothing that drips")
    save(padloop(np.tanh(level(band(.8 * nz(V['b']['run']) + .5 * nz(V['a']['run']), 210, 9500)) * .6)), 'wcar_d_run', None, target=.13)
    for i in (1, 2, 3):
        rng = np.random.default_rng(40 + i); N = int(1.7 * FS); t = np.arange(N) / FS; sheet = nz(grains((2, 11, 13, 5, 12), 1.7, 300, .12, (.9, 1.2))) * np.minimum(1, t / .06) ** 1.5 * np.exp(-np.maximum(0, t - .06) * 2.7); x = n1(band(SP((2, 11, 8)[i - 1]), 240, 9000)); x = rate(x, (1.0, .92, 1.1)[i - 1])[:int(.5 * FS)]; a = int(.018 * FS); x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
        y = sheet.copy(); y[:len(x)] += 2.7 * x * np.exp(-np.arange(len(x)) / FS * 5); y = band(y, 210, 8500); f = int(.4 * FS); y[-f:] *= np.linspace(1, 0, f); save(np.tanh(y / (np.abs(y).max() + 1e-9) * 1.6), f'wcar_d_in_{i}', None, target=.13)
