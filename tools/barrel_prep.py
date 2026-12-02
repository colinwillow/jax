# Prep Colin's destructible red barrel (Tripo, 30 parts) for the game:  python3 tools/barrel_prep.py [src.glb] [dst.glb]
#   * WELD each part (Tripo's verts are split per face corner: merged on position + uv + normal)
#   * RE-CENTRE each part on its own bounds; the part's node carries its REST OFFSET (translation) -- Tripo puts every pivot at the model origin
#   * the 2K jpeg base colour -> a 1K WEBP (EXT_texture_webp); one material
#   * parts sorted biggest first (the game drops the small ones first when the debris cap is near)
import json, struct, sys, io
import numpy as np
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else 'models/powerups/barrel_red.glb'
dst = sys.argv[2] if len(sys.argv) > 2 else 'models/props/barrel_red.glb'
b = open(src, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + L]); BIN = b[20 + L + 8:]
CT = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(BIN, CT[a['componentType']], a['count'] * NC[a['type']], o).reshape(a['count'], NC[a['type']]).copy()
parts = []
for node in J['nodes']:
    if 'mesh' not in node: continue
    assert not any(k in node for k in ('translation', 'rotation', 'scale', 'matrix')), node
    for pr in J['meshes'][node['mesh']]['primitives']:
        P, N, U, I = acc(pr['attributes']['POSITION']), acc(pr['attributes']['NORMAL']), acc(pr['attributes']['TEXCOORD_0']), acc(pr['indices']).ravel()
        key = np.concatenate([np.round(P / 1e-4), np.round(U / 1e-4), np.round(N / 2e-2)], 1).astype(np.int64)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
        P, N, U, I = P[first], N[first], U[first], inv[I].astype(np.uint16)
        I = I.reshape(-1, 3); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])].ravel()
        mn, mx = P.min(0), P.max(0); c = (mn + mx) / 2
        parts.append(dict(name=node['name'], P=(P - c).astype(np.float32), N=N.astype(np.float32), U=U.astype(np.float32), I=I, c=c, vol=float(np.prod(mx - mn))))
parts.sort(key=lambda p: -p['vol'])
allP = np.concatenate([p['P'] + p['c'] for p in parts]); mn, mx = allP.min(0), allP.max(0)
print('parts', len(parts), 'verts', sum(len(p['P']) for p in parts), 'tris', sum(len(p['I']) for p in parts) // 3, 'bounds', mn.round(3), mx.round(3))
# texture: 1K webp
img = J['images'][0]; v = J['bufferViews'][img['bufferView']]; im = Image.open(io.BytesIO(BIN[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')
im = im.resize((1024, 1024), Image.LANCZOS); wb = io.BytesIO(); im.save(wb, 'WEBP', quality=82, method=6); TEX = wb.getvalue()
# write
out = bytearray(); views = []; accs = []
def view(data, target=None):
    while len(out) % 4: out.append(0)
    o = len(out); out.extend(data); vv = {'buffer': 0, 'byteOffset': o, 'byteLength': len(data)}
    if target: vv['target'] = target
    views.append(vv); return len(views) - 1
def add(arr, typ, ct, target, mm=False):
    a = {'bufferView': view(arr.tobytes(), target), 'componentType': ct, 'count': len(arr), 'type': typ}
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
nodes, meshes = [], []
for i, p in enumerate(parts):
    pa = add(p['P'], 'VEC3', 5126, 34962, True); na = add(p['N'], 'VEC3', 5126, 34962); ua = add(p['U'], 'VEC2', 5126, 34962)
    ia = add(p['I'].astype(np.uint16), 'SCALAR', 5123, 34963)
    meshes.append({'name': p['name'], 'primitives': [{'attributes': {'POSITION': pa, 'NORMAL': na, 'TEXCOORD_0': ua}, 'indices': ia, 'material': 0}]})
    nodes.append({'name': 'piece_%02d' % i, 'mesh': i, 'translation': [float(x) for x in p['c']]})
iv = view(TEX)
G = {'asset': {'version': '2.0', 'generator': 'tools/barrel_prep.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes,
     'materials': [{'name': 'barrel_red', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .5}}],
     'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}], 'images': [{'bufferView': iv, 'mimeType': 'image/webp'}],
     'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'],
     'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
while len(out) % 4: out.append(0)
js = json.dumps(G, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
import os; os.makedirs(os.path.dirname(dst), exist_ok=True); open(dst, 'wb').write(glb)
print(dst, len(glb) // 1024, 'KB (texture', len(TEX) // 1024, 'KB)')
