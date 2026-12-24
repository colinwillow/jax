#!/usr/bin/env python3
"""The far pictures of the buildings you go into (docs/CITY_PLACES.md) -> textures/inside/cards.webp (512 x 512, a row per time of day: DAY, EVENING, NIGHT, DREAM).
Needs the live tool: node tools/placelive.mjs &   then: python3 tools/placecards.py [id ...]   (no id = all; the others keep their pictures).
Every building of CPL.table with 'inside' is opened at its place, its outside alone is drawn straight from the front and from the side, and goes to the cells its row's 'card' names."""
import base64, io, json, os, sys, urllib.request
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'textures', 'inside', 'cards.webp')
def go(js, time=None):
    r = urllib.request.urlopen(urllib.request.Request('http://localhost:9556', data=json.dumps({'js': js, **({'time': time} if time else {})}).encode()), timeout=170).read().decode()
    l = [x for x in r.split('\n') if x.startswith('js ')]
    if not l: raise SystemExit(r)
    return json.loads(l[0][3:])
ROWS = [r for r in json.loads(go("JSON.stringify(CPL.table.filter(P => P.inside).map(P => [P.id, P.card]))")) if len(sys.argv) < 2 or r[0] in sys.argv[1:]]
atlas = Image.open(OUT).convert('RGB') if os.path.exists(OUT) else Image.new('RGB', (512, 512))
SHOT = """(() => { const P = CPL.table.find(q => q.id === '%s'), R = window.__card, [W, D, H] = P.size, N = 3, S = [], c = new THREE.OrthographicCamera(-1, 1, 1, 0, .1, 60), hid = R.root.children.filter(m => m !== R.outer && !/door/.test(m.name)); hid.forEach(m => { m.__v = m.visible; m.visible = false; }); R.outer.visible = true;
  for (const [w, px, p, l] of [[W / 2 + .35, P.card[1], [0, 0, -8], [0, 0, 0]], [D / 2 + .35, P.card[3], [-W / 2 - 8, 0, D / 2], [0, 0, D / 2]]]) { c.left = -w; c.right = w; c.top = H; c.bottom = 0; c.position.copy(INS.kit.world(R, ...p)); c.lookAt(INS.kit.world(R, ...l)); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    const a = px * N, b = 128 * N, T = new THREE.WebGLRenderTarget(a, b, { type: THREE.FloatType }), F = new Float32Array(a * b * 4), o = renderer.getRenderTarget(); R.root.visible = true; R.root.updateMatrixWorld(true); renderer.setRenderTarget(T); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(R.root, c); renderer.readRenderTargetPixels(T, 0, 0, a, b, F); renderer.setRenderTarget(o); T.dispose();
    const U = new Uint8Array(px * 128 * 3); for (let y = 0; y < 128; y++) for (let x = 0; x < px; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) s += Math.min(2, Math.max(0, F[(((127 - y) * N + j) * a + x * N + i) * 4 + k] || 0)); U[(y * px + x) * 3 + k] = Math.round(Math.sqrt(s / N / N / 2) * 255); } let t = ''; for (let i = 0; i < U.length; i += 8192) t += String.fromCharCode(...U.subarray(i, i + 8192)); S.push(btoa(t)); }
  hid.forEach(m => m.visible = m.__v); return JSON.stringify(S); })()"""
for id, card in ROWS:
    go("(async () => { const P = CPL.table.find(q => q.id === '%s'), at = cplAt(P); INS.wire(); window.__card = await INS.open('%s', { x: at[0], y: at[1], z: at[2], q: P.q }); return 1; })()" % (id, id))
    for i, t in enumerate(['DAY', 'EVENING', 'NIGHT', 'DREAM']):
        go('1', t); go('new Promise(r => setTimeout(() => r(1), 2500))')
        # she stands far off: the doors are shut
        for (x, w), d in zip((card[:2], card[2:]), json.loads(go(SHOT % id))): atlas.paste(Image.frombytes('RGB', (w, 128), base64.b64decode(d)), (x, i * 128))
    go("cplInOut(window.__card), window.__card = null, 1")
atlas.save(OUT, quality=88, method=6); print('ok', os.path.getsize(OUT), ROWS)
