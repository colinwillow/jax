#!/usr/bin/env python3
"""The gawkers' clips (src/12z_gawkers.js): Colin's Mixamo set, off cybergirl2.glb, as WORLD-space turns from the T-pose rest, 20 bones.
   Nothing here knows the gawker's body: the game re-poses the turns on any Mixamo-named skeleton at load (gwkBakeRig) into its animation texture.
   + his six KNOCK clips (flying back / forward, the two falls, the two get-ups) off a second GLB: korajin models/characters/forged/samurai_game.glb.
   python3 tools/gwkbake.py <that file> -> models/anims/gawker_clips.json ; prints each clip's hip path."""
import json, struct, base64, sys, os
import numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SRC = os.path.join(R, 'models/characters/cybergirl2.glb'); OUT = os.path.join(R, 'models/anims/gawker_clips.json')
KNK = sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'work/knock_set.glb')
BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
         'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']
NEXT = {7: 8, 8: 9, 11: 12, 12: 13, 14: 15, 15: 16, 17: 18, 18: 19}
def mul(a, b): ax, ay, az, aw = a; bx, by, bz, bw = b; return np.array([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz])
def inv(q): return q * [-1, -1, -1, 1]
def rot(q, v): return mul(mul(q, np.array([*v, 0.])), inv(q))[:3]
def swing(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); q = np.array([*np.cross(a, b), 1 + np.dot(a, b)]); return q / np.linalg.norm(q)
def samp(T, V, t, quat):
    if t <= T[0]: return V[0]
    if t >= T[-1]: return V[-1]
    k = np.searchsorted(T, t) - 1; u = (t - T[k]) / (T[k + 1] - T[k]); a, c = V[k], V[k + 1]
    if quat and np.dot(a, c) < 0: c = -c
    r = a + (c - a) * u; return r / np.linalg.norm(r) if quat else r
class Src:
    """one GLB with Mixamo names; base = the skeleton every turn is measured from (its rest limbs are swung onto the base's)"""
    def __init__(s, path, base=None):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.J = json.loads(b[20:20 + n]); s.BIN = b[20 + n + 8:]; s.N = s.J['nodes']; s.par = {c: i for i, x in enumerate(s.N) for c in x.get('children', [])}
        s.idx = {x['name'].replace('mixamorig_', ''): i for i, x in enumerate(s.N) if x.get('name', '').startswith('mixamorig_')}; s.CH = {a['name']: a for a in s.J['animations']}; s.rest = s.world({}); s.A = [np.array([0, 0, 0, 1.])] * 20; s.k = 1.
        if base:
            p, q = [w[1] for w in base.rest], [w[1] for w in s.rest]
            for i, n in NEXT.items(): s.A[i] = swing(p[n] - p[i], q[n] - q[i])
            s.A[9], s.A[13] = s.A[8], s.A[12]; s.k = (p[14][1] - p[16][1]) / (q[14][1] - q[16][1])
    def acc(s, i):
        a = s.J['accessors'][i]; v = s.J['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = {5126: '<f4', 5122: '<i2', 5120: 'i1'}[a['componentType']]; sz = np.dtype(t).itemsize
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', sz * c); A = np.stack([np.frombuffer(s.BIN, t, c, o + k * st) for k in range(a['count'])]).astype(float)
        return A / {5126: 1, 5122: 32767, 5120: 127}[a['componentType']] if a.get('normalized') else A
    def world(s, over):
        memo = {}
        def go(i):
            if i in memo: return memo[i]
            x = s.N[i]; o = over.get(i, {}); q = np.array(o.get('rotation', x.get('rotation', [0, 0, 0, 1])), float); p = np.array(o.get('translation', x.get('translation', [0, 0, 0])), float)
            if i in s.par: pq, pp = go(s.par[i]); q, p = mul(pq, q), pp + rot(pq, p)
            memo[i] = (q, p); return memo[i]
        return [go(s.idx[b]) for b in BONES]
    def clip(s, name, fps, t0=0, t1=None):
        a = s.CH[name]; S = {}
        for c in a['channels']:
            if c['target']['path'] == 'scale': continue
            m = a['samplers'][c['sampler']]; S.setdefault(c['target']['node'], {})[c['target']['path']] = (s.acc(m['input'])[:, 0], s.acc(m['output']))
        D = max(t[-1] for d in S.values() for t, _ in d.values()); t1 = min(t1 or D, D); m = max(2, round((t1 - t0) * fps) + 1); Q = []; H = []
        for k in range(m):
            t = t0 + (t1 - t0) * k / (m - 1); W = s.world({i: {p: samp(T, V, t, p == 'rotation') for p, (T, V) in d.items()} for i, d in S.items()})
            Q.append([mul(mul(w[0], inv(r[0])), A) for w, r, A in zip(W, s.rest, s.A)]); H.append((W[0][1] - s.rest[0][1]) * s.k)
        return np.array(Q), np.array(H), (m - 1) / (t1 - t0)
base = Src(SRC); knk = Src(KNK, base); rest = base.rest
# name: source, bake fps, loops
SET = [('idle', 'calm', 10, 1), ('walk', 'walk', 24, 1), ('stepb', 'legs_b', 24, 1), ('stepl', 'legs_l', 24, 1), ('stepr', 'legs_r', 24, 1), ('hit1', 'hithead1', 24, 0), ('hit2', 'hithead2', 24, 0), ('sit', 'up_back', 20, 0),
       ('flyb', '*flying_backwards', 12, 2), ('flyf', '*flying_forwards', 12, 2), ('fallb', '*fall_to_back', 24, 0), ('fallf', '*fall_to_face_down', 24, 0), ('upb', '*get_up_from_back', 18, 0), ('upf', '*get_up_from_face', 18, 0)]
C = {}; AQ = []; AH = []; at = 0
for nm, src, fps, loop in SET:
    q, h, f = (knk.clip(src[1:], fps) if src[0] == '*' else base.clip(src, fps))
    if loop == 1: h[:, 0] -= h[:, 0].mean(); h[:, 2] -= h[:, 2].mean(); q[-1] = q[0]; h[-1] = h[0]
    C[nm] = {'at': at, 'n': len(q), 'fps': round(float(f), 3), 'loop': loop}; at += len(q); AQ.append(q); AH.append(h)
    up = [round(float(1 - 2 * (v[3][0] ** 2 + v[3][2] ** 2)), 2) for v in q]; fz = [round(float(2 * (v[3][1] * v[3][2] - v[3][3] * v[3][0])), 2) for v in q]
    if at > 180: print('   head up', up[::4], '\n   chest up', fz[::4], '\n   hips y', [round(float(v), 2) for v in h[::4, 1]])
    print(f'{nm:8s} rows {len(q):4d}  hips y {h[:,1].min():+.2f}..{h[:,1].max():+.2f}  x {h[0,0]:+.2f}->{h[-1,0]:+.2f}  z {h[0,2]:+.2f}->{h[-1,2]:+.2f}')
Q = np.concatenate(AQ); H = np.concatenate(AH); Q *= np.where(Q[..., 3:] < 0, -1, 1)
out = {'bones': BONES, 'rest': [[round(float(v), 4) for v in p] for _, p in rest], 'rows': at, 'clips': C,
       'q': base64.b64encode(np.round(Q * 32767).astype('<i2').tobytes()).decode(), 'h': base64.b64encode(np.round(H * 8000).clip(-32767, 32767).astype('<i2').tobytes()).decode()}
json.dump(out, open(OUT, 'w'), separators=(',', ':')); print('rows', at, os.path.getsize(OUT) // 1024, 'KB')
