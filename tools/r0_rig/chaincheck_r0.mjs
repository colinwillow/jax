// chaincheck.mjs (zap m1057): linear-blend-skin a GLB at rest and with every hair_/cape_ joint bent 45 deg; per material: rest error, verts on chain bones, verts moved.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf';
import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(process.argv[2]), root = doc.getRoot(), skin = root.listSkins()[0], J = skin.listJoints(), IB = skin.getInverseBindMatrices();
const ibm = J.map((_, i) => new THREE.Matrix4().fromArray(IB.getElement(i, [])));
const isNew = j => /^(hair|cape|flap)_/.test(j.getName());
function worlds(bend) {     // world matrices with every new joint bent `bend` rad about its local X
  const W = new Map(); const walk = (n, pw) => { const l = new THREE.Matrix4().compose(new THREE.Vector3(...n.getTranslation()), new THREE.Quaternion(...n.getRotation()), new THREE.Vector3(...n.getScale()));
    if (bend && isNew(n)) l.multiply(new THREE.Matrix4().makeRotationX(bend)); const w = pw.clone().multiply(l); W.set(n, w); for (const c of n.listChildren()) walk(c, w); };
  for (const n of root.listScenes()[0].listChildren()) walk(n, new THREE.Matrix4()); return J.map(j => W.get(j));
}
const rest = worlds(0), bent = worlds(Math.PI / 4);
for (const prim of root.listMeshes()[0].listPrimitives()) {
  const mat = prim.getMaterial().getName(), P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0');
  let restErr = 0, moved = 0, maxMove = 0, onNew = 0;
  for (let i = 0; i < P.getCount(); i++) { const p = new THREE.Vector3(...P.getElement(i, [])), j = JA.getElement(i, []), w = WA.getElement(i, []);
    const sk = (Wm) => { const o = new THREE.Vector3(); for (let k = 0; k < 4; k++) if (w[k] > 0) o.addScaledVector(p.clone().applyMatrix4(Wm[j[k]].clone().multiply(ibm[j[k]])), w[k]); return o; };
    const r = sk(rest), b = sk(bent); restErr = Math.max(restErr, r.distanceTo(p)); const d = b.distanceTo(r); if (d > 1e-5) moved++; maxMove = Math.max(maxMove, d);
    if ([0, 1, 2, 3].some(k => w[k] > 0 && isNew(J[j[k]]))) onNew++; }
  console.log(mat.padEnd(12), 'verts', P.getCount(), '| rest pose error', restErr.toExponential(1), 'm | weighted to a new bone', onNew, '| moved when every new bone bends 45 deg:', moved, '(max ' + maxMove.toFixed(3) + ' m)');
}
{ const prim = root.listMeshes()[0].listPrimitives().find(p => /cape/.test(p.getMaterial().getName())); if (prim) { const P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0');
  let worst = 0, wi = 0; for (let i = 0; i < P.getCount(); i++) { const p = new THREE.Vector3(...P.getElement(i, [])), j = JA.getElement(i, []), w = WA.getElement(i, []); const o = new THREE.Vector3(); for (let k = 0; k < 4; k++) if (w[k] > 0) o.addScaledVector(p.clone().applyMatrix4(rest[j[k]].clone().multiply(ibm[j[k]])), w[k]); const e = o.distanceTo(p); if (e > worst) { worst = e; wi = i; } }
  const j = JA.getElement(wi, []), w = WA.getElement(wi, []); console.log('worst cape vert', wi, P.getElement(wi, []).map(x => x.toFixed(3)), 'err', worst.toFixed(3), j.map((x, k) => J[x].getName() + ':' + w[k].toFixed(2)).join(' '));
  for (let k = 0; k < 4; k++) { const m = rest[j[k]].clone().multiply(ibm[j[k]]); console.log('  ', J[j[k]].getName(), 'W*IBM translation', new THREE.Vector3().setFromMatrixPosition(m).toArray().map(x => x.toFixed(3))); } } }
