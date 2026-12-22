#!/usr/bin/env python3
"""The gawkers' clips (src/12z_gawkers.js): Colin's Mixamo set, off cybergirl2.glb, as WORLD-space turns from the T-pose rest, 20 bones.
   Nothing here knows the gawker's body: the game re-poses the turns on any Mixamo-named skeleton at load (gwkBakeRig) into its animation texture.
   python3 tools/gwkbake.py -> models/anims/gawker_clips.json ; prints each clip's hip path."""
import json, struct, base64, sys, os
import numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SRC = os.path.join(R, 'models/characters/cybergirl2.glb'); OUT = os.path.join(R, 'models/anims/gawker_clips.json')
b = open(SRC, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); BIN = b[20 + n + 8:]
N = J['nodes']; par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
         'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']
idx = {x.get('name', '').replace('mixamorig_', ''): i for i, x in enumerate(N) if x.get('name', '').startswith('mixamorig_')}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = {5126: '<f4', 5122: '<i2', 5120: 'i1'}[a['componentType']]; sz = np.dtype(t).itemsize
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', sz * c)
    A = np.stack([np.frombuffer(BIN, t, c, o + k * st) for k in range(a['count'])]).astype(float)
    return A / {5126: 1, 5122: 32767, 5120: 127}[a['componentType']] if a.get('normalized') else A
def mul(a, b): ax, ay, az, aw = a; bx, by, bz, bw = b; return np.array([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz])
def inv(q): return q * [-1, -1, -1, 1]
def rot(q, v): return mul(mul(q, np.array([*v, 0.])), inv(q))[:3]
def samp(T, V, t, quat):
    if t <= T[0]: return V[0]
    if t >= T[-1]: return V[-1]
    k = np.searchsorted(T, t) - 1; u = (t - T[k]) / (T[k + 1] - T[k]); a, c = V[k], V[k + 1]
    if quat and np.dot(a, c) < 0: c = -c
    r = a + (c - a) * u; return r / np.linalg.norm(r) if quat else r
def world(over):
    memo = {}
    def go(i):
        if i in memo: return memo[i]
        x = N[i]; o = over.get(i, {}); q = np.array(o.get('rotation', x.get('rotation', [0, 0, 0, 1])), float); p = np.array(o.get('translation', x.get('translation', [0, 0, 0])), float)
        if i in par: pq, pp = go(par[i]); q, p = mul(pq, q), pp + rot(pq, p)
        memo[i] = (q, p); return memo[i]
    return [go(idx[b]) for b in BONES]
rest = world({}); CH = {a['name']: a for a in J['animations']}
def clip(name, fps, t0=0, t1=None):
    a = CH[name]; S = {}
    for c in a['channels']:
        if c['target']['path'] == 'scale': continue
        s = a['samplers'][c['sampler']]; S.setdefault(c['target']['node'], {})[c['target']['path']] = (acc(s['input'])[:, 0], acc(s['output']))
    D = max(t[-1] for d in S.values() for t, _ in d.values()); t1 = min(t1 or D, D); m = max(2, round((t1 - t0) * fps) + 1); Q = []; H = []
    for k in range(m):
        t = t0 + (t1 - t0) * k / (m - 1); W = world({i: {p: samp(T, V, t, p == 'rotation') for p, (T, V) in d.items()} for i, d in S.items()})
        Q.append([mul(w[0], inv(r[0])) for w, r in zip(W, rest)]); H.append(W[0][1] - rest[0][1])
    return np.array(Q), np.array(H), (m - 1) / (t1 - t0)
# name: source, bake fps, loops
SET = [('idle', 'calm', 10, 1), ('walk', 'walk', 24, 1), ('stepb', 'legs_b', 24, 1), ('stepl', 'legs_l', 24, 1), ('stepr', 'legs_r', 24, 1), ('hit1', 'hithead1', 24, 0), ('hit2', 'hithead2', 24, 0), ('fall', 'hitback', 24, 0), ('upback', 'up_back', 20, 0), ('upbelly', 'up_belly', 20, 0)]
C = {}; AQ = []; AH = []; at = 0
for nm, src, fps, loop in SET:
    q, h, f = clip(src, fps)
    if loop: h[:, 0] -= h[:, 0].mean(); h[:, 2] -= h[:, 2].mean(); q[-1] = q[0]; h[-1] = h[0]
    C[nm] = {'at': at, 'n': len(q), 'fps': round(float(f), 3), 'loop': loop}; at += len(q); AQ.append(q); AH.append(h)
    print(f'{nm:8s} rows {len(q):4d}  hips y {h[:,1].min():+.2f}..{h[:,1].max():+.2f}  x {h[0,0]:+.2f}->{h[-1,0]:+.2f}  z {h[0,2]:+.2f}->{h[-1,2]:+.2f}')
Q = np.concatenate(AQ); H = np.concatenate(AH); Q *= np.where(Q[..., 3:] < 0, -1, 1)
out = {'bones': BONES, 'rest': [[round(float(v), 4) for v in p] for _, p in rest], 'rows': at, 'clips': C,
       'q': base64.b64encode(np.round(Q * 32767).astype('<i2').tobytes()).decode(), 'h': base64.b64encode(np.round(H * 8000).clip(-32767, 32767).astype('<i2').tobytes()).decode()}
json.dump(out, open(OUT, 'w'), separators=(',', ':')); print('rows', at, os.path.getsize(OUT) // 1024, 'KB')
