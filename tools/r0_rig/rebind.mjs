// re-seat joints onto the mesh's own bend points (the centre of the parent/child weight-blend ring), keeping every rotation + weight; recompute locals + IBMs.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const [inp, out, ...pairs] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(inp); const r = doc.getRoot(), sk = r.listSkins()[0], J = sk.listJoints(), IB = sk.getInverseBindMatrices(), prim = r.listMeshes()[0].listPrimitives()[0];
const P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), n = P.getCount();
const idx = nm => J.findIndex(j => j.getName() === 'mixamorig_' + nm);
const W = J.map(j => new THREE.Matrix4().fromArray(j.getWorldMatrix()));   // bind == rest (checked): joint world = inverse IBM
const blend = (a, b) => { const ia = idx(a), ib = idx(b), c = new THREE.Vector3(); let k = 0; for (let v = 0; v < n; v++) { const j = JA.getElement(v, []), w = WA.getElement(v, []); let wa = 0, wb = 0; for (let q = 0; q < 4; q++) { if (j[q] === ia) wa += w[q]; if (j[q] === ib) wb += w[q]; } if (wa > .25 && wb > .25 && wa + wb > .8) { c.add(new THREE.Vector3(...P.getElement(v, []))); k++; } } return k ? c.multiplyScalar(1 / k) : null; };
// the mesh's vertex space -> joint world: S = W_j * IBM_j = identity (glTF), so a mesh point IS a joint-world point
for (const pr of pairs) { const [a, b] = pr.split('>'); for (const s of ['Left', 'Right']) { const A = a.replace('*', s), B = b.replace('*', s), c = blend(A, B), i = idx(B); if (!c) { console.log('no blend', A, B); continue; }
  const old = new THREE.Vector3().setFromMatrixPosition(W[i]); W[i].setPosition(c); console.log(B.padEnd(16), 'moved', (old.distanceTo(c) * 100).toFixed(1), 'file cm'); } }
// locals from the new worlds (parents first: J is in hierarchy order? do it by node parent)
for (let i = 0; i < J.length; i++) { const nd = J[i], p = nd.getParentNode(), pW = p ? (J.includes(p) ? W[J.indexOf(p)] : new THREE.Matrix4().fromArray(p.getWorldMatrix())) : new THREE.Matrix4();
  const L = pW.clone().invert().multiply(W[i]), t = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); L.decompose(t, q, sc); nd.setTranslation(t.toArray()); nd.setRotation(q.toArray()); nd.setScale(sc.toArray().map(v => +v.toFixed(6))); }
const arr = new Float32Array(J.length * 16); J.forEach((j, i) => arr.set(new THREE.Matrix4().fromArray(j.getWorldMatrix()).invert().toArray(), i * 16));
sk.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(arr).setBuffer(r.listBuffers()[0]));
await io.write(out, doc); console.log('wrote', out);
