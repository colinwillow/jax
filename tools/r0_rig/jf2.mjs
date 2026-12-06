import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(process.argv[2]); const r = doc.getRoot(), sk = r.listSkins()[0], J = sk.listJoints(), IB = sk.getInverseBindMatrices(), prim = r.listMeshes()[0].listPrimitives()[0];
const P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), n = P.getCount();
const idx = nm => J.findIndex(j => j.getName() === 'mixamorig_' + nm), bp = i => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(IB.getElement(i, [])).invert());
const head = bp(idx('Head')).y;
for (const pr of process.argv.slice(3)) { const [a, b] = pr.split('>'); const ia = idx(a), ib = idx(b); const c = new THREE.Vector3(); let k = 0;
  for (let v = 0; v < n; v++) { const j = JA.getElement(v, []), w = WA.getElement(v, []); let wa = 0, wb = 0; for (let q = 0; q < 4; q++) { if (j[q] === ia) wa += w[q]; if (j[q] === ib) wb += w[q]; } if (wa > .25 && wb > .25 && wa + wb > .8) { c.add(new THREE.Vector3(...P.getElement(v, []))); k++; } }
  const jp = bp(ib); if (!k) { console.log(pr, 'no blend'); continue; } c.multiplyScalar(1 / k); console.log(pr.padEnd(34), String(k).padStart(4), 'joint', jp.toArray().map(v => (v / head).toFixed(3)).join(','), 'blend', c.toArray().map(v => (v / head).toFixed(3)).join(','), 'miss', (jp.distanceTo(c) / head * 100).toFixed(1) + '%'); }
