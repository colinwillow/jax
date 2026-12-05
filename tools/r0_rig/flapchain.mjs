// R0-H4: a spring chain down his skull FRONT FLAP (the loose piece hanging from the belt): flap_0..3 under mixamorig_Hips, through the centroids of
// the flap's own vertices in height bands; its vertices weighted along the chain, the top FADE of its length kept on its own weights (the belt).
// Every other vertex keeps exactly its weights. Run from a folder whose node_modules has @gltf-transform/{core,extensions} + draco3dgltf:
//   node flapchain.mjs in.glb out.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf';
import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const [inp, out] = process.argv.slice(2), FADE = .15, NJ = 4;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(inp), root = doc.getRoot(), skin = root.listSkins()[0], IB = skin.getInverseBindMatrices(), prim = root.listMeshes()[0].listPrimitives()[0];
const joints = skin.listJoints().slice(), ibm = joints.map((_, i) => IB.getElement(i, []));
const P = prim.getAttribute('POSITION'), n = P.getCount(), pos = Array.from({ length: n }, (_, i) => new THREE.Vector3(...P.getElement(i, [])));
// connected pieces, welded by position
const key = new Map(), weld = new Int32Array(n); for (let i = 0; i < n; i++) { const k = pos[i].toArray().map(x => Math.round(x * 1e5)).join(','); if (!key.has(k)) key.set(k, i); weld[i] = key.get(k); }
const par = Int32Array.from({ length: n }, (_, i) => i), f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }, idx = prim.getIndices().getArray();
for (let t = 0; t < idx.length; t += 3) { const a = f(weld[idx[t]]), b = f(weld[idx[t + 1]]), c = f(weld[idx[t + 2]]); par[a] = b; par[f(b)] = c; }
const comp = new Map(); for (let i = 0; i < n; i++) { const r = f(weld[i]); if (!comp.has(r)) comp.set(r, []); comp.get(r).push(i); }
// the flap: a small piece on the centre line, in front, hanging below the belt (measured on his mesh: x 0, front, 0.27 -> 0.53 of his height)
const H = Math.max(...pos.map(p => p.y)), cand = [...comp.values()].filter(c => c.length < 400).map(c => { const m = c.reduce((s, i) => s.add(pos[i]), new THREE.Vector3()).multiplyScalar(1 / c.length), ys = c.map(i => pos[i].y); return { c, m, top: Math.max(...ys), bot: Math.min(...ys) }; })
  .filter(o => Math.abs(o.m.x) < .03 * H && o.m.z > .06 * H && (o.top - o.bot) > .15 * H && o.m.y < .55 * H).sort((a, b) => (b.top - b.bot) - (a.top - a.bot));
if (!cand.length) throw new Error('no flap piece found'); const F = cand[0]; console.log('FLAP piece', F.c.length, 'verts, y', F.bot.toFixed(3), '->', F.top.toFixed(3), 'centre', F.m.toArray().map(x => +x.toFixed(3)));
// chain points: band centroids top -> bottom
const pts = []; for (let j = 0; j < NJ; j++) { const y = F.top - (F.top - F.bot) * j / (NJ - 1), w = (F.top - F.bot) / (NJ - 1) * .6, near = F.c.filter(i => Math.abs(pos[i].y - y) < w);
  const m = near.reduce((s, i) => s.add(pos[i]), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, near.length)); m.y = y; pts.push(m); }
const hips = root.listNodes().find(x => x.getName() === 'mixamorig_Hips'); let parent = hips, parentW = new THREE.Matrix4().fromArray(hips.getWorldMatrix()); const sc = new THREE.Vector3(); parentW.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
const jj = []; for (let j = 0; j < NJ; j++) { const d = (j < NJ - 1 ? pts[j + 1].clone().sub(pts[j]) : pts[j].clone().sub(pts[j - 1])).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const W = new THREE.Matrix4().compose(pts[j], q, sc), L = parentW.clone().invert().multiply(W), t = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(); L.decompose(t, r, s);
  const node = doc.createNode('flap_' + j).setTranslation(t.toArray()).setRotation(r.toArray()).setScale([1, 1, 1]); parent.addChild(node); joints.push(node); ibm.push(W.clone().invert().toArray()); jj.push(joints.length - 1); parent = node; parentW = W; }
// weights (own float / uint16 copies of the accessors first)
for (const nm of ['JOINTS_0', 'WEIGHTS_0']) { const a = prim.getAttribute(nm), arr = nm === 'JOINTS_0' ? new Uint16Array(n * 4) : new Float32Array(n * 4); for (let i = 0; i < n; i++) arr.set(a.getElement(i, []), i * 4); prim.setAttribute(nm, doc.createAccessor().setType('VEC4').setArray(arr).setBuffer(root.listBuffers()[0])); }
const JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), segs = NJ - 1; let nw = 0;
for (const i of F.c) { const t = Math.min(1, Math.max(0, (F.top - pos[i].y) / (F.top - F.bot))), x = t * segs, b = Math.min(segs - 1, Math.floor(x)), a = x - b, h = Math.max(0, 1 - t / FADE);
  const acc = new Map(), j0 = JA.getElement(i, []), w0 = WA.getElement(i, []); for (let k = 0; k < 4; k++) if (w0[k] > 0) acc.set(j0[k], (acc.get(j0[k]) || 0) + w0[k] * h);
  const add = (j, w) => { if (w > 0) acc.set(j, (acc.get(j) || 0) + w); }; add(jj[b], (1 - h) * (b + 1 < segs ? 1 - a : 1)); if (b + 1 < segs) add(jj[b + 1], (1 - h) * a);
  const top = [...acc].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((s, e) => s + e[1], 0) || 1, J4 = [0, 0, 0, 0], W4 = [0, 0, 0, 0]; top.forEach(([j, w], k) => { J4[k] = j; W4[k] = w / sum; }); JA.setElement(i, J4); WA.setElement(i, W4); nw++; }
const arr = new Float32Array(ibm.length * 16); ibm.forEach((m, i) => arr.set(m, i * 16)); for (const j of skin.listJoints()) skin.removeJoint(j); for (const j of joints) skin.addJoint(j);
skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(arr).setBuffer(root.listBuffers()[0]));
doc.getRoot().listExtensionsUsed().filter(e => e.extensionName === 'KHR_draco_mesh_compression').forEach(e => e.dispose());
await io.write(out, doc); console.log('FLAP chain', NJ, 'joints (flap_0..' + (NJ - 1) + ') under Hips;', nw, 'verts reweighted; joints now', joints.length);
