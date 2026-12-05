// usage: node grow.mjs in.glb [body .07]   (after layer.mjs, cloakscan.mjs, straps.mjs, in the same folder)
// GROW the cloak set over the welded mesh: the layer test misses the cloak's INNER lining and folded edges (no other surface between them and the bone);
// they kept the body's (or the hands') weights and did not follow the chains. A neighbour of a cloak vertex joins when it is clearly not body: off the torso +
// leg bones by `body`, not on an arm / near a hand, not in the hood, not already a riding strap. Repeats until nothing joins. Rewrites cloak.json; cat4.json = paint.
import fs from 'fs'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(process.argv[2]), root = doc.getRoot(), J = root.listSkins()[0].listJoints(), prim = root.listMeshes()[0].listPrimitives()[0], P = prim.getAttribute('POSITION');
const JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), L = JSON.parse(fs.readFileSync('layer.json')), n = L.outer.length, V = i => P.getElement(i, []), BODY = +(process.argv[3] || .07);
const cloak0 = JSON.parse(fs.readFileSync('cloak.json')), ride = new Set(JSON.parse(fs.readFileSync('ride.json')));
const wt = nm => { const m = J.find(x => x.getName() === 'mixamorig_' + nm).getWorldMatrix(); return [m[12], m[13], m[14]]; };
const segs = pairs => pairs.map(([a, b]) => [wt(a), wt(b)]), sd = (p, S) => { let bd = 1e9; for (const [a, b] of S) { const ab = b.map((x, k) => x - a[k]), ap = p.map((x, k) => x - a[k]), u = Math.max(0, Math.min(1, ab.reduce((s, x, k) => s + x * ap[k], 0) / ab.reduce((s, x) => s + x * x, 0))); bd = Math.min(bd, Math.hypot(...ap.map((x, k) => x - ab[k] * u))); } return bd; };
const BODYS = segs([['Hips', 'Spine'], ['Spine', 'Spine1'], ['Spine1', 'Spine2'], ['Hips', 'LeftUpLeg'], ['Hips', 'RightUpLeg'], ['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot']]);
const ARMS = segs([['LeftShoulder', 'LeftArm'], ['RightShoulder', 'RightArm'], ['LeftArm', 'LeftForeArm'], ['RightArm', 'RightForeArm'], ['LeftForeArm', 'LeftHand'], ['RightForeArm', 'RightHand'], ['LeftHand', 'LeftHandMiddle1'], ['RightHand', 'RightHandMiddle1']]);
const armW = i => { const j = JA.getElement(i, []), w = WA.getElement(i, []); let b = 0; for (let k = 1; k < 4; k++) if (w[k] > w[b]) b = k; return /(Arm|ForeArm|Shoulder|Neck|Head)$/.test(J[j[b]].getName()); };
const ok = i => { const p = V(i); return p[1] < .84 && !/^(Neck|Head)$/.test(L.seg[i]) && !ride.has(i) && !armW(i) && sd(p, BODYS) > BODY && sd(p, ARMS) > .045; };
const members = new Map(); for (let i = 0; i < n; i++) { const w = L.weld[i]; if (!members.has(w)) members.set(w, []); members.get(w).push(i); }
const idx = prim.getIndices().getArray(), nb = new Map(); const add = (a, b) => { a = L.weld[a]; b = L.weld[b]; if (a === b) return; if (!nb.has(a)) nb.set(a, new Set()); nb.get(a).add(b); };
for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { add(idx[t + k], idx[t + (k + 1) % 3]); add(idx[t + (k + 1) % 3], idx[t + k]); }
const inC = new Set(cloak0.map(i => L.weld[i])); let front = [...inC], added = 0, rounds = 0;
while (front.length && rounds < 60) { rounds++; const next = []; for (const w of front) for (const q of nb.get(w) || []) { if (inC.has(q) || !ok(q)) continue; inC.add(q); next.push(q); added += members.get(q).length; } front = next; }
const cloak = []; for (const [w, ms] of members) if (inC.has(w)) for (const i of ms) if (!ride.has(i)) cloak.push(i);
console.log('cloak', cloak0.length, '->', cloak.length, '(+' + added + ' grown in', rounds, 'rounds)');
const cat = new Array(n).fill(0); const c0 = new Set(cloak0); for (const i of cloak) cat[i] = c0.has(i) ? 1 : 2; for (const i of ride) cat[i] = 4;
fs.writeFileSync('cloak.json', JSON.stringify(cloak)); fs.writeFileSync('cat4.json', JSON.stringify(cat));
