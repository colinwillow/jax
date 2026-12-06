#!/usr/bin/env python3
# VO (build 1037+): generates every line in docs/VOICE_LINES.md with the ElevenLabs API, then processes each into audio/vo/<id>.mp3.
# Usage: python3 -I tools/vo_eleven.py <cache dir> [--only ann,cy,...] [--ids id1,id2] [--force] [--dry]
#   The key is injected by the network proxy (api.elevenlabs.io, header xi-api-key); the script sends a dummy.
#   Raw takes are cached in <cache dir>/<id>_t<n>.mp3, so a rerun never spends credits twice. --force regenerates (deletes the cache).
# Per line:
#   * Spoken lines: TTS with eleven_v3. The doc's delivery note (its first phrase) is sent as a leading audio tag ("[punchy] First blood!").
#     v3 reads a free-form tag as direction, not as words. [bracket] sounds in the text (e.g. [grunts]) are kept as tags.
#   * "SFX: ..." lines: /v1/sound-generation, with the doc's target length as duration_seconds (min .5).
#   * Takes: 1, plus a 2nd only when the trimmed take runs well past its target length (credits). The take nearer the target is kept.
# Post (ffmpeg + numpy): trim leading / trailing silence, then an optional pitch (vo_voices.json "pitch": NOT USED since Colin heard it as artificial), then fx:
#   arena  = compressor + a short slap echo (the announcer)
#   robot  = bit-crush + a light frequency-shift ring + a comb
#   insect = tremolo chitter + flanger + a pitched-down copy
# Then loudness: gated RMS to the speaker's target (heroes -17 dBFS RMS, announcer -15), a true-peak limit at -1.5 dB. Output: mono 44.1 kHz 64 kbps mp3.
import sys, os, re, json, time, subprocess, threading, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, 'docs', 'VOICE_LINES.md'); VOICES = json.load(open(os.path.join(ROOT, 'tools', 'vo_voices.json')))
OUT = os.path.join(ROOT, 'audio', 'vo'); os.makedirs(OUT, exist_ok=True)
args = sys.argv[1:]; CACHE = args[0]; os.makedirs(CACHE, exist_ok=True)
def opt(k):
    return args[args.index(k) + 1].split(',') if k in args else None
ONLY, IDS, FORCE, DRY = opt('--only'), opt('--ids'), '--force' in args, '--dry' in args
API = 'https://api.elevenlabs.io/v1'; FS = 44100

def parse():
    rows = []
    for ln in open(DOC, encoding='utf-8'):
        m = re.match(r'^\|\s*`((?:ann|vo)_[a-z0-9_]+)`\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$', ln)
        if not m: continue
        i, text, dl = m.groups(); key = 'ann' if i.startswith('ann_') else i.split('_')[1]
        t = re.search(r'~\s*([0-9.]+)\s*s', dl); tgt = float(t.group(1)) if t else 1.0
        rows.append(dict(id=i, key=key, text=text, delivery=dl, target=tgt))
    return rows

def post(url, body, out):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': 'dummy', 'Content-Type': 'application/json'})
    for a in range(5):
        try:
            with urllib.request.urlopen(req, timeout=90) as r: open(out, 'wb').write(r.read()); return True
        except urllib.error.HTTPError as e:
            msg = e.read()[:300]
            if e.code in (429, 500, 502, 503) or (e.code == 401 and a < 2): time.sleep(4 * (a + 1)); continue
            print('HTTP', e.code, msg, file=sys.stderr); return False
        except Exception as e:
            print('ERR', e, file=sys.stderr); time.sleep(3)
    return False

def tag_of(delivery):
    d = re.sub(r'~\s*[0-9.]+\s*s', '', delivery).strip(' ,')
    first = d.split(',')[0].strip()
    first = re.sub(r'^(jump|attack|double jump)\b,?\s*', '', first)
    return first[:40] if first and len(first) <= 40 else ''

VOCAL = {'groans deeply': 'Uuuurgh...', 'groan': 'Uhhh...', 'grunt': 'Hngh!', 'giggle': 'Hehehe!', 'laughs heartily': 'HA HA HA!', 'laughs loudly': 'HAHAHA!', 'laugh': 'Hahaha!',
         'chuckle': 'Heh heh.', 'whimper': 'Nnnn...', 'roar': 'RAAAAGH!', 'gasp': 'Ah--!', 'sigh': 'Hhhh...'}
# per line type (vo_voices.json "energy": true): combat lines get energy, calm lines stay cool
ENERGY = {'kill': ('confident, punchy', 0.0), 't2': ('confident, punchy', 0.0), 't3': ('confident, playful', 0.0), 'taunt': ('confident, playful', 0.0),
          'spawn': ('projected, energetic', 0.0), 'hurt': ('physical, strained', 0.0), 'effort': ('physical, breathy effort', 0.0), 'death': ('pained, physical', 0.0)}
def gen(r, n, out):
    V = VOICES[r['key']]; text = r['text']
    if text.startswith('SFX:'):
        prompt = text[4:].strip().strip('"“”')
        return post(f'{API}/sound-generation?output_format=mp3_44100_64', dict(text=prompt, duration_seconds=max(.5, min(3, r['target'] * 1.2)), prompt_influence=.6), out)
    if not re.sub(r'\[[^\]]*\]', '', text).strip():   # a tag-only line ("[groans]"): v3 needs words too -> a matching vocal sound after the tag
        t0 = text.lower(); snd = next((v for k, v in VOCAL.items() if k in t0), 'Hnn.'); text = text + ' ' + snd
    tg = tag_of(r['delivery']); txt = (f'[{V["tag"]}] ' if V.get('tag') else '') + (f'[{tg}] ' if tg else '') + text   # a voice-level tag (vo_voices.json 'tag') + the line's own
    vs = dict(stability=V.get('stability', .5), similarity_boost=.8)
    if V.get('energy'):   # (house standard) per LINE TYPE: a delivery tag + a lower stability on the energetic lines
        slot = re.sub(r'^vo_[a-z0-9]+_', '', r['id']).rsplit('_', 1)[0]
        st = ENERGY.get(slot)
        if 'deadpan' in r['delivery']: st = None   # (Colin: the blunt trash talk is flat, matter-of-fact, a little bored: no energy tag, steady stability)
        if st:
            tagE, stab = st
            if slot in ('spawn', 'effort') and text.rstrip().endswith('!'): tagE = 'shouting, ' + tagE
            txt = f'[{tagE}] ' + txt; vs['stability'] = stab
    if V.get('speed'): vs['speed'] = V['speed']   # a per-voice speed (e.g. MOUSSA's LaSean at 0.92)
    body = dict(text=txt, model_id='eleven_v3', voice_settings=vs)
    return post(f'{API}/text-to-speech/{V["voice_id"]}?output_format=mp3_44100_64', body, out)

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(FS), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def trim(x, thr_db=-42, pad=.03):
    if not len(x): return x
    w = 441; n = len(x) // w
    if n < 2: return x
    e = 20 * np.log10(np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)) + 1e-9); pk = e.max()
    on = np.where(e > max(thr_db, pk - 38))[0]
    if not len(on): return x
    a = max(0, on[0] * w - int(pad * FS)); b = min(len(x), (on[-1] + 1) * w + int(pad * 2 * FS))
    y = x[a:b].copy(); f = min(len(y) // 4, int(.012 * FS)); y[:f] *= np.linspace(0, 1, f); f2 = min(len(y) // 4, int(.03 * FS)); y[-f2:] *= np.linspace(1, 0, f2)
    return y

FX = {
  'arena':  'acompressor=threshold=0.15:ratio=4:attack=5:release=120:makeup=2,aecho=0.85:0.5:55|110:0.22|0.1,equalizer=f=120:t=q:w=1:g=3',
  'robot':  'acrusher=bits=10:mode=log:aa=1:samples=2,asplit[a][b];[b]afreqshift=shift=90,volume=0.55[c];[a][c]amix=inputs=2:normalize=0,aecho=0.6:0.5:6:0.35',
  'insect': 'asplit[a][b];[b]rubberband=pitch=0.7,volume=0.6[c];[a][c]amix=inputs=2:normalize=0,tremolo=f=32:d=0.65,flanger=delay=2:depth=3:speed=0.6',
}

def process(src, dst, V, r=None):
    x = trim(load(src)); tmp = dst + '.wav'
    # LENGTH CAP (Colin: "short, punchy"): cap = max(1.6 s, 2.1 x the doc's target). A spoken line over it is sped up (rubberband tempo, max 1.3x, pitch kept);
    # whatever is still over (a long laugh / groan / SFX tail) is cut with a fade.
    tgt = r['target'] if r else 1.0; cap = max(1.6, tgt * 2.1); d0 = len(x) / FS; tempo = min(1.3, d0 / cap) if d0 > cap else 1.0
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    chain = []
    if tempo > 1.01: chain.append(f'rubberband=tempo={tempo:.3f}')
    if V.get('pitch'): chain.append(f'rubberband=pitch={2 ** (V["pitch"] / 12):.4f}:formant=preserved')
    if V.get('fx'): chain.append(FX[V['fx']])
    chain.append('highpass=f=70')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-filter_complex', ','.join(chain), '-ac', '1', tmp], input=pcm, check=True)
    y = load(tmp); os.remove(tmp)
    lim = int((cap + (.25 if V.get('fx') == 'arena' else 0)) * FS)
    if len(y) > lim: f = int(.09 * FS); y = y[:lim].copy(); y[-f:] *= np.linspace(1, 0, f)
    w = 1024; n = max(1, len(y) // w); fr = np.sqrt((y[:n * w].reshape(n, w) ** 2).mean(1) + 1e-12)
    g = fr[fr > fr.max() * .1]; rms = float(np.sqrt((g ** 2).mean())) if len(g) else 1e-3
    target = 10 ** (V.get('lufs', -17) / 20); y = y * (target / rms)
    pcm = (np.clip(y, -4, 4) / 4 * 32767).astype('<i2').tobytes()   # headroom for the limiter
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', '-', '-af', 'volume=4,alimiter=limit=0.84:attack=2:release=40:level=false',
                    '-ar', '44100', '-ac', '1', '-b:a', '64k', dst], input=pcm, check=True)
    return len(x) / FS

lock = threading.Lock(); report = {}
def work(r):
    V = VOICES[r['key']]; dst = os.path.join(OUT, r['id'] + '.mp3'); takes = []
    for n in (1, 2):
        raw = os.path.join(CACHE, f'{r["id"]}_t{n}.mp3')
        if FORCE and os.path.exists(raw): os.remove(raw)
        if not os.path.exists(raw):
            if DRY: break
            if not gen(r, n, raw): break
        d = len(trim(load(raw))) / FS; takes.append((abs(d - r['target']), d, raw))
        long_ = d > max(r['target'] * 1.8, r['target'] + .6)
        if not long_: break
        if n == 1 and not os.path.exists(os.path.join(CACHE, f'{r["id"]}_t2.mp3')) and DRY: break
    if not takes:
        with lock: report[r['id']] = 'FAILED'
        return
    takes.sort(); _, d, raw = takes[0]
    out_d = process(raw, dst, V, r)
    with lock: report[r['id']] = dict(dur=round(out_d, 2), target=r['target'], takes=len(takes))

rows = [r for r in parse() if (not ONLY or r['key'] in ONLY) and (not IDS or r['id'] in IDS)]
print(f'{len(rows)} lines', file=sys.stderr)
with ThreadPoolExecutor(4) as ex: list(ex.map(work, rows))
json.dump(report, open(os.path.join(CACHE, 'report.json'), 'w'), indent=0)
ok = [k for k, v in report.items() if v != 'FAILED']
if ok: subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'tools', 'vo_polish.py'), '--ids', ','.join(ok)])   # + the mastered copies (audio/vop/)
bad = [k for k, v in report.items() if v == 'FAILED']
print(f'done {len(report) - len(bad)} / {len(rows)}; failed: {bad}', file=sys.stderr)
