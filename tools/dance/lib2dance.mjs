// tools/dance/lib2dance.mjs -- a Mixamo clip from Colin's retarget-anims library (library/clips/<Stem>.glb: animation-only, Y Bot rig, mixamorig_* names, cm)
// -> the game's compact dance format (models/characters/dance_<key>.json, the same as dance_01.json: the source rig's REST [name, parent, t, q, s] + int16
// bone turns at 30 fps + the hips path as float32). The game retargets it onto every hero at load (07 danceSrc / danceAttach: retargetClips from that rest).
//   cd tools && node dance/lib2dance.mjs <library clips dir> <Stem> <key> [from s] [to s]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from '../../vendor/three.module.min.js'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const [dir, stem, key, from = '0', to = ''] = process.argv.slice(2); if (!dir || !stem || !key) { console.log('usage: lib2dance.mjs <clips dir> <Stem> <key> [from] [to]'); process.exit(1); }
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(path.join(dir, stem + '.glb')), R = doc.getRoot(), nodes = R.listNodes();
const par = new Map(); for (const n of nodes) for (const c of n.listChildren()) par.set(c, n);
const order = []; const walk = n => { order.push(n); for (const c of n.listChildren()) walk(c); }; for (const n of nodes) if (!par.has(n)) walk(n);
const idx = new Map(order.map((n, i) => [n, i])), r6 = x => +x.toFixed(6);
const rig = order.map(n => [n.getName(), par.has(n) ? idx.get(par.get(n)) : -1, ...n.getTranslation().map(r6), ...n.getRotation().map(r6), ...n.getScale().map(r6)]);
const A = R.listAnimations()[0], ch = A.listChannels(); let dur = 0; for (const c of ch) { const t = c.getSampler().getInput().getArray(); dur = Math.max(dur, t[t.length - 1]); }
const t0 = +from, t1 = to ? Math.min(+to, dur) : dur, fps = 30, n = Math.max(2, Math.round((t1 - t0) * fps) + 1);
const sample = (c, time, size) => { const t = c.getSampler().getInput().getArray(), v = c.getSampler().getOutput().getArray(); let i = 0; while (i < t.length - 2 && t[i + 1] < time) i++; const a = t[i], b = t[Math.min(i + 1, t.length - 1)], f = b > a ? Math.min(1, Math.max(0, (time - a) / (b - a))) : 0;
  if (size === 4) { const q = new THREE.Quaternion().fromArray(v, i * 4), q2 = new THREE.Quaternion().fromArray(v, Math.min(i + 1, t.length - 1) * 4); return q.slerp(q2, f).toArray(); }
  const j = Math.min(i + 1, t.length - 1); return [0, 1, 2].map(k => v[i * 3 + k] + (v[j * 3 + k] - v[i * 3 + k]) * f); };
const b64 = buf => Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength).toString('base64');
const q = {}; let hp = null;
for (const c of ch) { const name = c.getTargetNode().getName(), p = c.getTargetPath();
  if (p === 'rotation') { const a = new Int16Array(n * 4); let prev = null; for (let i = 0; i < n; i++) { let v = sample(c, t0 + i / fps, 4); if (prev && v[0] * prev[0] + v[1] * prev[1] + v[2] * prev[2] + v[3] * prev[3] < 0) v = v.map(x => -x); prev = v; for (let k = 0; k < 4; k++) a[i * 4 + k] = Math.round(v[k] * 32767); } q[name] = b64(a); }
  else if (p === 'translation' && /Hips$/.test(name)) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(sample(c, t0 + i / fps, 3), i * 3); hp = b64(a); } }
const out = { v: 1, name: key, src: stem, fps, n, dur: +((n - 1) / fps).toFixed(4), rig, q, hp };
const file = path.join(ROOT, 'models/characters/dance_' + key + '.json'); fs.writeFileSync(file, JSON.stringify(out)); console.log('wrote', file, 'frames', n, 'dur', out.dur, 'bones', Object.keys(q).length, 'size', fs.statSync(file).size);
