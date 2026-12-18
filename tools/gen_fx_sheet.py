# Generate a VFX sprite atlas with gpt-image-2 from a prompt json (tools/*_sheet_prompt.json): python3 tools/gen_fx_sheet.py tools/flame_stream_sheet_prompt.json [rawout.png]
# (api.openai.com is a connected service: the proxy adds the key; the dummy bearer is replaced). "alpha": "luma" = an opaque-on-black sheet gets its alpha
# from its brightness (un-premultiplied colour), for the additive FLAME points; "keep" = the model's own transparency. Writes the json's "out" (1024 PNG).
import json, sys, base64, urllib.request, io
from PIL import Image
J = json.load(open(sys.argv[1])); body = {k: J[k] for k in ('model', 'size', 'quality', 'n', 'background', 'prompt')}
req = urllib.request.Request('https://api.openai.com/v1/images/generations', data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'Authorization': 'Bearer sk-proxy'})
r = json.load(urllib.request.urlopen(req, timeout=600)); raw = base64.b64decode(r['data'][0]['b64_json'])
if len(sys.argv) > 2: open(sys.argv[2], 'wb').write(raw)
im = Image.open(io.BytesIO(raw)).convert('RGBA')
if J.get('alpha') == 'luma':
    px = im.load(); W, H = im.size
    for y in range(H):
        for x in range(W):
            r_, g, b, a = px[x, y]; m = max(r_, g, b); al = min(255, int(255 * min(1, (m / 255) ** 1.1 * 1.15)))
            if m < 10: px[x, y] = (0, 0, 0, 0); continue
            k = 255 / m; px[x, y] = (min(255, int(r_ * k)), min(255, int(g * k)), min(255, int(b * k)), al)
im.save(J['out']); print('saved', J['out'], im.size)
