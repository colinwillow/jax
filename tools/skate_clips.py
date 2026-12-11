#!/usr/bin/env python3
"""Pack ROLLER GIRL's skate clips (github.com/colinwillow/rollergirl r159: models/alien_rollerskate_blue.glb, the hero since r21 -- 48 clips, Mixamo + a tail that is ignored) into the dance-clip JSON format
(07_player danceSrc / retargetClips): the rig's REST + int16 bone turns per frame + the hips path. Every hero retargets them at load (05y SKATE CLIPS).

  python3 -I tools/skate_clips.py <alien_rollerskate_blue.glb> models/characters/skate_clips.json

The GLB's meshes are draco-compressed but its animations are plain accessors, so this reads the JSON + BIN chunks directly (no three, no draco).
Rig: an identity 'root' (scale 1: retargetClips only reads rest ROTATIONS and the hips' rest offset RATIO), then every mixamorig_ bone. Clips start at 1/24 s in his export (one held frame): shifted to 0."""
import base64, json, struct, sys, math

KEEP = None   # every clip but the exporter's one-frame residue (CINEMA_4D_Main); a list narrows it
SKIP = {'CINEMA_4D_Main'}

def load(path):
    f = open(path, 'rb').read()
    off, J, B = 12, None, None
    while off < len(f):
        n, t = struct.unpack('<II', f[off:off + 8]); d = f[off + 8:off + 8 + n]
        if t == 0x4E4F534A: J = json.loads(d)
        elif t == 0x004E4942: B = d
        off += 8 + n
    return J, B

def acc(J, B, i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    w = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; assert a['componentType'] == 5126
    st = bv.get('byteStride', 4 * w); out = []
    for k in range(a['count']): out.append(struct.unpack_from('<%df' % w, B, o + k * st))
    return out

def sample(times, vals, t, quat):
    if t <= times[0]: return vals[0]
    if t >= times[-1]: return vals[-1]
    lo, hi = 0, len(times) - 1
    while hi - lo > 1:
        m = (lo + hi) // 2
        if times[m] <= t: lo = m
        else: hi = m
    u = (t - times[lo]) / max(1e-9, times[hi] - times[lo]); a, b = vals[lo], vals[hi]
    if quat and sum(x * y for x, y in zip(a, b)) < 0: b = [-x for x in b]
    v = [x + (y - x) * u for x, y in zip(a, b)]
    if quat: L = math.sqrt(sum(x * x for x in v)) or 1; v = [x / L for x in v]
    return v

UPLEG = {}
def qrot(q, v):
    x, y, z, w = q; vx, vy, vz = v
    tx, ty, tz = 2 * (y * vz - z * vy), 2 * (z * vx - x * vz), 2 * (x * vy - y * vx)
    return (vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx))
def faces_away(arr):   # the body's facing at key 0, from the hip line (RightUpLeg - LeftUpLeg) turned by the Hips' first key: cos(yaw) <= 0 = authored facing away
    q = [x / 32767 for x in arr[:4]]; L, R = UPLEG['L'], UPLEG['R']; lat = qrot(q, (R[0] - L[0], R[1] - L[1], R[2] - L[2]))
    return math.cos(math.atan2(lat[2], -lat[0])) <= 0
def turn_y180(arr):   # every Hips key premultiplied by a half turn about Y (the root's frame is the model's: identity)
    out = []
    for i in range(0, len(arr), 4):
        x, y, z, w = arr[i:i + 4]; out += [-z, w, x, -y]   # (0,1,0,0) * (x,y,z,w)
    return out

def main(src, dst):
    J, B = load(src); N = J['nodes']
    par = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
    arm = next(i for i, n in enumerate(N) if n.get('name') == 'Armature')
    bones = []
    def walk(i):
        for c in N[i].get('children', []):
            if N[c].get('name', '').startswith('mixamorig'): bones.append(c)
            walk(c)
    walk(arm)
    idx = {b: k + 1 for k, b in enumerate(bones)}
    for b in bones:
        nm = N[b]['name']
        if nm.endswith('LeftUpLeg'): UPLEG['L'] = N[b].get('translation', [0, 0, 0])
        if nm.endswith('RightUpLeg'): UPLEG['R'] = N[b].get('translation', [0, 0, 0])
    rig = [['root', -1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]]   # identity: the bones are Y-up in the Armature's space (hips at y 54 cm, as the dance rig's 51.6); his +90 deg X on the Armature is the exporter's, and a turned root would conjugate every retargeted turn
    for b in bones:
        n = N[b]; t = n.get('translation', [0, 0, 0]); r = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); p = par.get(b)
        rig.append([n['name'], idx.get(p, 0)] + [round(x, 5) for x in t] + [round(x, 6) for x in r] + [round(x, 5) for x in s])
    clips = {}
    for A in J['animations']:
        if A['name'] in SKIP or (KEEP and A['name'] not in KEEP): continue
        ch = {}
        for c in A['channels']:
            nd, path = c['target']['node'], c['target']['path']
            if nd not in idx or path not in ('rotation', 'translation'): continue
            s = A['samplers'][c['sampler']]; ch[(nd, path)] = ([x[0] for x in acc(J, B, s['input'])], acc(J, B, s['output']))
        t0 = min(v[0][0] for v in ch.values()); t1 = max(v[0][-1] for v in ch.values()); fps = 24
        n = max(2, int(round((t1 - t0) * fps)) + 1)
        q, qc = {}, {}
        for b in bones:
            if (b, 'rotation') not in ch: continue
            ts, vs = ch[(b, 'rotation')]; arr = []
            for k in range(n): arr += [max(-32767, min(32767, int(round(x * 32767)))) for x in sample(ts, vs, t0 + k / fps, True)]
            if A['name'].endswith('_backward') and N[b]['name'].endswith('Hips') and faces_away(arr):   # his faceForward (r24): the backward clips face her NOSE
                arr = turn_y180(arr)
            if all(abs(arr[i] - arr[i % 4]) <= 3 for i in range(len(arr))): qc[N[b]['name']] = arr[:4]; continue   # a bone that never moves in this clip: one key
            q[N[b]['name']] = base64.b64encode(struct.pack('<%dh' % len(arr), *arr)).decode()
        hips = next(b for b in bones if N[b]['name'].endswith('Hips')); hp = None
        if (hips, 'translation') in ch:
            ts, vs = ch[(hips, 'translation')]; arr = []
            rx, _, rz = N[hips].get('translation', [0, 0, 0])
            for k in range(n): x, y, z = sample(ts, vs, t0 + k / fps, False); arr += [x - rx, y, z - rz]   # (Colin on 1602: "rotating around a root that is BEHIND her") his
            # hips sit 11.7 cm FORWARD of his rig root in every clip (rollergirl centres them in code, RIG.centre); here the rest x / z offset is taken out of the
            # track, so she turns about her own hips: the stride's sway + the vertical bob stay, the constant offset goes. (The rest keeps the offset: the retarget's
            # hips scale reads its LENGTH, and the y is the height that matters)
            hp = base64.b64encode(struct.pack('<%df' % len(arr), *arr)).decode()
        clips[A['name']] = {'fps': fps, 'n': n, 'dur': round((n - 1) / fps, 4), 'q': q, 'qc': qc, 'hp': hp}
        print(A['name'], n, 'frames', len(q), 'moving', len(qc), 'still')
    json.dump({'v': 2, 'src': src.split('/')[-1], 'rig': rig, 'clips': clips}, open(dst, 'w'), separators=(',', ':'))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
