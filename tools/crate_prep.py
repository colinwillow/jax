#!/usr/bin/env python3
"""crate_prep.py: his loot crate (models/powerups/crate.glb, 2K webp) -> crate_1k.glb with the embedded texture re-encoded at 1024 px (webp q 82).
Usage: python3 tools/crate_prep.py [in.glb] [out.glb] [size]"""
import json, struct, io, sys
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else 'models/powerups/crate.glb'; dst = sys.argv[2] if len(sys.argv) > 2 else 'models/powerups/crate_1k.glb'; size = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
b = open(src, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); b0 = 20 + jl + 8; binlen = struct.unpack('<I', b[20 + jl:24 + jl])[0]; BIN = b[b0:b0 + binlen]
views = [BIN[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
for im in j['images']:
    i = im['bufferView']; pic = Image.open(io.BytesIO(views[i])).convert('RGB')
    if max(pic.size) > size: pic = pic.resize((size, size), Image.LANCZOS)
    o = io.BytesIO(); pic.save(o, 'WEBP', quality=82, method=6); views[i] = o.getvalue()
out = bytearray(); 
for k, v in enumerate(views):
    while len(out) % 4: out.append(0)
    j['bufferViews'][k]['byteOffset'] = len(out); j['bufferViews'][k]['byteLength'] = len(v); out += v
while len(out) % 4: out.append(0)
j['buffers'][0]['byteLength'] = len(out)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
glb = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)
open(dst, 'wb').write(glb); print(dst, len(glb), 'bytes', 'texture', size)
