// LAYER TEST: which vertices lie OUTSIDE another surface (cloak / straps / pads) vs on the body's own skin.
// For each vertex: the nearest body bone segment; a ray from the vertex to it; if it crosses another triangle first -> outer.
// Then connected components of the outer set (welded adjacency) with their extent. Writes layer.json { outer: [...], comp: [...] }.
// node layer.mjs in.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import fs from 'fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(process.argv[2]), root = doc.getRoot(), skin = root.listSkins()[0], J = skin.listJoints(), prim = root.listMeshes()[0].listPrimitives()[0];
const P = prim.getAttribute('POSITION'), n = P.getCount(), idx = prim.getIndices().getArray(), T = idx.length / 3;
const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set(P.getElement(i, []), i * 3);
const wt = nm => { const j = J.find(x => x.getName() === 'mixamorig_' + nm); const m = j.getWorldMatrix(); return [m[12], m[13], m[14]]; };
const SEG = [['Hips', 'Spine'], ['Spine', 'Spine1'], ['Spine1', 'Spine2'], ['Spine2', 'Neck'], ['Neck', 'Head'], ['Head', 'HeadTop_End'], ['Spine2', 'LeftShoulder'], ['Spine2', 'RightShoulder'], ['LeftShoulder', 'LeftArm'], ['RightShoulder', 'RightArm'],
  ['LeftArm', 'LeftForeArm'], ['RightArm', 'RightForeArm'], ['LeftForeArm', 'LeftHand'], ['RightForeArm', 'RightHand'], ['Hips', 'LeftUpLeg'], ['Hips', 'RightUpLeg'], ['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot'], ['LeftFoot', 'LeftToeBase'], ['RightFoot', 'RightToeBase']].map(([a, b]) => [wt(a), wt(b), a]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nearSeg = p => { let best = null, bd = 1e9, bn = ''; for (const [a, b, nm] of SEG) { const ab = sub(b, a), u = Math.max(0, Math.min(1, dot(sub(p, a), ab) / Math.max(1e-12, dot(ab, ab)))), c = [a[0] + ab[0] * u, a[1] + ab[1] * u, a[2] + ab[2] * u], d = Math.hypot(...sub(p, c)); if (d < bd) { bd = d; best = c; bn = nm; } } return [best, bd, bn]; };
// a uniform grid over triangles for the ray test
const G = 48, mn = [-.4, -.01, -.25], sz = [.8, 1.02, .5], cell = p => p.map((x, k) => Math.max(0, Math.min(G - 1, Math.floor((x - mn[k]) / sz[k] * G))));
const grid = new Map(); for (let t = 0; t < T; t++) { const vs = [0, 1, 2].map(k => Array.from(pos.subarray(idx[t * 3 + k] * 3, idx[t * 3 + k] * 3 + 3))); const lo = [0, 1, 2].map(k => Math.min(...vs.map(v => v[k]))), hi = [0, 1, 2].map(k => Math.max(...vs.map(v => v[k])));
  const c0 = cell(lo), c1 = cell(hi); for (let x = c0[0]; x <= c1[0]; x++) for (let y = c0[1]; y <= c1[1]; y++) for (let z = c0[2]; z <= c1[2]; z++) { const k = (x * G + y) * G + z; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); } }
const V = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
function hit(o, d, len, skipV) { // any triangle crossed along o + d t, t in (eps, len)? (3D DDA over the grid, coarse: sample cells along the segment)
  const seen = new Set(), steps = Math.max(2, Math.ceil(len / (sz[1] / G) * 2)); let cnt = 0;
  for (let s = 0; s <= steps; s++) { const p = [o[0] + d[0] * len * s / steps, o[1] + d[1] * len * s / steps, o[2] + d[2] * len * s / steps], c = cell(p), L = grid.get((c[0] * G + c[1]) * G + c[2]); if (!L) continue;
    for (const t of L) { if (seen.has(t)) continue; seen.add(t); const a = idx[t * 3], b = idx[t * 3 + 1], c2 = idx[t * 3 + 2]; if (skipV.has(a) || skipV.has(b) || skipV.has(c2)) continue;
      const v0 = V(a), e1 = sub(V(b), v0), e2 = sub(V(c2), v0), pv = cross(d, e2), det = dot(e1, pv); if (Math.abs(det) < 1e-12) continue; const inv = 1 / det, tv = sub(o, v0), u = dot(tv, pv) * inv; if (u < 0 || u > 1) continue;
      const qv = cross(tv, e1), v = dot(d, qv) * inv; if (v < 0 || u + v > 1) continue; const tt = dot(e2, qv) * inv; if (tt > .003 && tt < len - .002) cnt++; } }
  return cnt; }
// welded adjacency (for skipping a vertex's own neighbours + the components)
const key = new Map(), weld = new Int32Array(n); for (let i = 0; i < n; i++) { const k = V(i).map(x => Math.round(x * 1e5)).join(','); if (!key.has(k)) key.set(k, i); weld[i] = key.get(k); }
const nb = new Map(); const addN = (a, b) => { a = weld[a]; b = weld[b]; if (!nb.has(a)) nb.set(a, new Set()); nb.get(a).add(b); };
for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { addN(idx[t * 3 + k], idx[t * 3 + (k + 1) % 3]); addN(idx[t * 3 + (k + 1) % 3], idx[t * 3 + k]); }
const members = new Map(); for (let i = 0; i < n; i++) { const w = weld[i]; if (!members.has(w)) members.set(w, []); members.get(w).push(i); }
const outer = new Uint8Array(n), dist = new Float32Array(n), segN = [];
const t0 = Date.now();
for (const [w, ms] of members) { const p = V(w), [c, d, nm] = nearSeg(p); const dir = sub(c, p).map(x => x / (d || 1)); const skip = new Set(ms); for (const q of nb.get(w) || []) for (const m of members.get(q)) skip.add(m);
  const h = d > .004 ? hit(p, dir, d, skip) : 0; for (const m of ms) { outer[m] = h > 0 ? 1 : 0; dist[m] = d; segN[m] = nm; } }
console.log('ray test', (Date.now() - t0) + ' ms; outer verts', outer.reduce((a, b) => a + b, 0), '/', n);
// components of the outer set
const comp = new Int32Array(n).fill(-1), comps = []; for (const [w] of members) { if (!outer[w] || comp[w] >= 0) continue; const st = [w], c = []; comp[w] = comps.length; while (st.length) { const x = st.pop(); c.push(x); for (const y of nb.get(x) || []) if (outer[y] && comp[y] < 0) { comp[y] = comps.length; st.push(y); } } comps.push(c); }
comps.sort((a, b) => b.length - a.length);
for (const c of comps.slice(0, 25)) { const ys = c.map(i => pos[i * 3 + 1]), xs = c.map(i => pos[i * 3]), zs = c.map(i => pos[i * 3 + 2]); console.log(String(c.length).padStart(5), 'y', Math.min(...ys).toFixed(2), Math.max(...ys).toFixed(2), 'x', Math.min(...xs).toFixed(2), Math.max(...xs).toFixed(2), 'z', Math.min(...zs).toFixed(2), Math.max(...zs).toFixed(2)); }
fs.writeFileSync('layer.json', JSON.stringify({ outer: Array.from(outer), weld: Array.from(weld), dist: Array.from(dist), seg: segN, comps: comps.map(c => c) }));
