// tools/cloak_check.mjs (from blender-addons pipeline/chaincheck.mjs): linear-blend-skin a rigged GLB at rest and with every NEW chain joint (cloak_ / strap_)
// bent 45 deg; and against the ORIGINAL file: every vertex's rest position, and every vertex NOT reweighted keeps exactly its old joints + weights.
//   node cloak_check.mjs original.glb chained.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf';
import * as THREE from '../../vendor/three.module.min.js';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const [origF, newF] = process.argv.slice(2), isNew = n => /^(cloak|strap)_/.test(n);
async function load(f) { const doc = await io.read(f), root = doc.getRoot(), skin = root.listSkins()[0], J = skin.listJoints(), IB = skin.getInverseBindMatrices(), prim = root.listMeshes()[0].listPrimitives()[0];
  const ibm = J.map((_, i) => new THREE.Matrix4().fromArray(IB.getElement(i, [])));
  const worlds = bend => { const W = new Map(); const walk = (n, pw) => { const l = new THREE.Matrix4().compose(new THREE.Vector3(...n.getTranslation()), new THREE.Quaternion(...n.getRotation()), new THREE.Vector3(...n.getScale()));
      if (bend && isNew(n.getName())) l.multiply(new THREE.Matrix4().makeRotationX(bend)); const w = pw.clone().multiply(l); W.set(n, w); for (const c of n.listChildren()) walk(c, w); };
    for (const n of root.listScenes()[0].listChildren()) walk(n, new THREE.Matrix4()); return J.map(j => W.get(j)); };
  const P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), v = [];
  for (let i = 0; i < P.getCount(); i++) v.push({ p: new THREE.Vector3(...P.getElement(i, [])), j: JA.getElement(i, []), w: WA.getElement(i, []) });
  return { J, ibm, worlds, v }; }
const A = await load(origF), B = await load(newF);
const sk = (M, X, x) => { const o = new THREE.Vector3(); for (let k = 0; k < 4; k++) if (x.w[k] > 0) o.addScaledVector(x.p.clone().applyMatrix4(M[x.j[k]].clone().multiply(X.ibm[x.j[k]])), x.w[k]); return o; };
// match vertices across the two files by position (Draco may reorder them)
const key = p => p.toArray().map(c => Math.round(c * 1e4)).join(','), mapA = new Map(); A.v.forEach((x, i) => { const k = key(x.p); if (!mapA.has(k)) mapA.set(k, []); mapA.get(k).push(i); });
const RA = A.worlds(0), RB = B.worlds(0), BB = B.worlds(Math.PI / 4);
let restErr = 0, onNew = 0, movedBody = 0, maxBody = 0, changedBody = 0, unmatched = 0, moved = 0, maxMove = 0;
const nameW = (X, x) => { const m = new Map(); for (let k = 0; k < 4; k++) if (x.w[k] > 1e-4) { const n = X.J[x.j[k]].getName(); m.set(n, (m.get(n) || 0) + x.w[k]); } return m; };
B.v.forEach(x => { const r = sk(RB, B, x), b = sk(BB, B, x); restErr = Math.max(restErr, r.distanceTo(x.p)); const d = b.distanceTo(r); const nw = nameW(B, x), isN = [...nw.keys()].some(isNew); if (isN) onNew++;
  if (d > 1e-5) { moved++; maxMove = Math.max(maxMove, d); }
  const cand = mapA.get(key(x.p)); if (!cand) { unmatched++; return; }
  if (!isN) { if (d > 1e-5) { movedBody++; maxBody = Math.max(maxBody, d); }   // a vertex on no new bone must not move when they bend
    const same = cand.some(ia => { const ow = nameW(A, A.v[ia]); if (ow.size !== nw.size) return false; for (const [n, w] of ow) if (Math.abs((nw.get(n) || 0) - w) > 2e-3) return false; return true; }); if (!same) changedBody++; } });
console.log('verts', B.v.length, '| joints', A.J.length, '->', B.J.length, '| rest pose error', restErr.toExponential(1), 'm (mesh units)');
console.log('weighted to a new chain bone:', onNew, '| moved when every chain bone bends 45 deg:', moved, '(max ' + maxMove.toFixed(3) + ')');
console.log('NOT on a chain bone but moved:', movedBody, '(max ' + maxBody.toExponential(1) + ') | not on a chain bone but weights changed vs the original:', changedBody, '| unmatched by position:', unmatched);
