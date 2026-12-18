# python3 tools/addweapjoints.py <in.glb> <out.glb> <joints.json>
# Adds his weapon joints to a Mixamo-rigged GLB that has none: weapon_root_right (+ weapon_tip_2) under mixamorig_RightHand and weapon_root_left
# (+ weapon_tip) under mixamorig_LeftHand, the names the other heroes carry. They are skin JOINTS (three loads them as bones) weighted to NOTHING: no
# vertex references them, the mesh / texture / Draco data is untouched. Each joint's inverse bind matrix is its own rest (so armour or a gun bound to it
# later binds cleanly). joints.json: { "weapon_root_right": { "t": [..], "r": [x, y, z, w], "tip": [..] }, "weapon_root_left": {...} } in the hand's local
# frame (the game's load reads its own values from the hand -- 07 weaponJoints / wjStd re-seat a joint that sits on the hand, so these are the same ones).
import json, struct, sys
import numpy as np

def q2m(q):
  x, y, z, w = q
  return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                   [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                   [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

def local(n):
  if 'matrix' in n: return np.array(n['matrix'], dtype=float).reshape(4, 4).T
  M = np.eye(4); s = n.get('scale', [1, 1, 1])
  M[:3, :3] = q2m(n.get('rotation', [0, 0, 0, 1])) @ np.diag(s); M[:3, 3] = n.get('translation', [0, 0, 0]); return M

src, dst, jf = sys.argv[1:4]
d = open(src, 'rb').read()
L = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + L])
o = 20 + L; BL = struct.unpack('<I', d[o:o + 4])[0]; BIN = bytearray(d[o + 8:o + 8 + BL])
N = J['nodes']; par = {}
for i, n in enumerate(N):
  for c in n.get('children', []): par[c] = i
def world(i):
  M = local(N[i])
  while i in par: i = par[i]; M = local(N[i]) @ M
  return M
names = {n.get('name'): i for i, n in enumerate(N)}
if 'weapon_root_right' in names: sys.exit('already has weapon joints')
spec = json.load(open(jf))
sk = J['skins'][0]; meshNode = next(i for i, n in enumerate(N) if n.get('skin') == 0); MW = world(meshNode)
acc = J['accessors'][sk['inverseBindMatrices']]; bv = J['bufferViews'][acc['bufferView']]
assert bv['byteOffset'] + bv['byteLength'] == len(BIN) and acc.get('byteOffset', 0) == 0 and acc['count'] == len(sk['joints']), 'IBM view must close the buffer'
add = []
for root, tip, hand in (('weapon_root_right', 'weapon_tip_2', 'mixamorig_RightHand'), ('weapon_root_left', 'weapon_tip', 'mixamorig_LeftHand')):
  S = spec[root]; h = names[hand]
  ri = len(N); N.append({'name': root, 'translation': S['t'], 'rotation': S['r'], 'children': [ri + 1]})
  N.append({'name': tip, 'translation': S['tip']}); par[ri] = h; par[ri + 1] = ri
  N[h].setdefault('children', []).append(ri); add += [ri, ri + 1]
for i in add:
  sk['joints'].append(i); IBM = np.linalg.inv(world(i)) @ MW
  BIN += struct.pack('<16f', *IBM.T.flatten())
acc['count'] = len(sk['joints']); bv['byteLength'] += 64 * len(add)
while len(BIN) % 4: BIN.append(0)
J['buffers'][0]['byteLength'] = len(BIN)
js = json.dumps(J, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(BIN)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(BIN), 0x004E4942) + bytes(BIN)
open(dst, 'wb').write(out); print('joints', len(sk['joints']), 'bytes', len(out))
