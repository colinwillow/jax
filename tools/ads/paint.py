#!/usr/bin/env python3
"""PAINT CITY ADS (docs/ADS.md): python3 tools/ads/paint.py <name> [name ...]   (AGAIN="what to fix" adds a note; N=2 paints two of each to choose from)
Reads images/reference/ads_city/ads.json: per ad its picture (what), the words, colours, size in the game, which characters. REAL PICTURES always go along: the render style (the girl in the shop),
a sheet of Colin's own ads (humour, layout), our slackjaws, our robots, a hero when named. Out: images/reference/ads_city/<name>.webp (the master). Cost of every picture: cost.csv beside it."""
import sys, os, json, base64, subprocess, tempfile, concurrent.futures as cf, io
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); D = R + '/images/reference/ads_city/'; ADS = json.load(open(D + 'ads.json')); I = R + '/images/reference/'
REF = {'style': (I + 'style_goth_girl/goth_girl_store_colin.webp', 'the RENDER STYLE: inked anime, confident black linework with thick and thin, hard-edged cel shadows, a crisp rim light, painted detail. Copy how it is DRAWN; do not draw this girl or this shop'),
 'layouts': (D + 'layouts.webp', "SIX FINISHED ADS from the same city, for humour, size of the figure and lettering. Never repeat their people's pose, products, words or colours"),
 'jaw': (I + 'gawkers/gawker_drool_colin.webp', 'a SLACKJAW, the people of this city: huge soft round body, small dumb face, mouth hanging open, a string of drool, goggles pushed up on a cap, curly dark hair, headset, dirty white vest, belly out, plasters, gadget belt, cargo shorts, big chunky trainers'),
 'jaws': (D + 'slackjaws.webp', 'the same people as they look in the game: men and women'), 'robots': (D + 'robots.webp', 'OUR ROBOTS (pink armour, black joints, yellow slit or one big yellow eye): walker with gun arms, crouching mine dog, flying one-eyed scout, walking shield box'),
 'fuse': (I + 'hero_cards/fuse.webp', 'FUSE, a hero: a cube TV-like robot head with one round orange eye, hoodie, bomber vest')}
def paint(name, k=0):
    a = ADS[name]; w, h = a['px']; s = (1536 * 1000 / max(w, h)) / 1000; W, H = [max(1, round(v * s / 16)) * 16 for v in (w, h)]; refs = ['style', 'layouts'] + a.get('who', ['jaw', 'jaws']); T = tempfile.mkdtemp(); F = []; say = []
    for i, r in enumerate(refs):
        Image.open(REF[r][0]).convert('RGB').save(f'{T}/{i}.png'); F += ['-F', f'image[]=@{T}/{i}.png;type=image/png']; say.append(f'Picture {i + 1}: {REF[r][1]}.')
    words = ' / '.join(f'"{t}"' for t in a['words'])
    P = f"""Paint ONE finished advertising picture for a dumb, funny, over-fed cyberpunk city, seen perfectly flat and front-on, filling the whole image edge to edge ({W} x {H}). It is the printed picture itself: no wall, no frame, no street, no mock-up around it.
{' '.join(say)}
THE PICTURE: {a['what']}
COLOURS: {a['colours']}. Few colours, strong contrast, big flat dark or bright areas, so it reads from 40 metres away on a phone.
THE WORDS, spelled exactly, each once, and NO other letters, numbers, logos or signatures anywhere: {words}. The first line is by far the biggest; huge, heavy, condensed, slightly slanted poster lettering drawn by the same artist, thick and clean, never covered by the figure, well inside the edges.
One clear joke, one big figure that ACTS, cropped boldly. The people are dressed. Slightly worn print: faint paper grain, a few scuffs. No smileys, stars, hearts, crowns, stickers, no small icons as filler, no real brands. {os.environ.get('AGAIN', '')}"""
    subprocess.run(['curl', '-s', '--max-time', '280', 'https://api.openai.com/v1/images/edits', '-H', 'Authorization: Bearer sk-dummy', '--form-string', 'model=gpt-image-2.6-flare', '--form-string', f'size={W}x{H}', '--form-string', 'quality=high', '--form-string', 'prompt=' + P, *F, '-o', T + '/r.json'])
    d = json.load(open(T + '/r.json'))
    if 'data' not in d: return name + ' FAILED ' + json.dumps(d)[:400]
    out = D + name + (f'_{k}' if k else '') + '.webp'; Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(out, quality=92)
    u = d.get('usage', {}); q = u.get('input_tokens_details', {}); o = u.get('output_tokens', 0); open(D + 'cost.csv', 'a').write(f"{name},{W}x{H},{q.get('text_tokens', 0)},{q.get('image_tokens', 0)},{o}\n"); return f'{name} {W}x{H} tokens in text {q.get("text_tokens")} image {q.get("image_tokens")} out {o}'
with cf.ThreadPoolExecutor(4) as X:
    for r in X.map(lambda j: paint(*j), [(n, k) for n in sys.argv[1:] for k in range(int(os.environ.get('N', 1)))]): print(r, flush=True)
