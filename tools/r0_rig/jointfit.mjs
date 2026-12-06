import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(process.argv[2]); const r = doc.getRoot(), sk = r.listSkins()[0], J = sk.listJoints(), IB = sk.getInverseBindMatrices(), prim = r.listMeshes()[0].listPrimitives()[0];
const P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), n = P.getCount();
const idx = nm => J.findIndex(j => j.getName() === 'mixamorig_' + nm), bp = i => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(IB.getElement(i, [])).invert());
const head = bp(idx('Head')).y;
for (const [a, b] of [['Spine2', 'LeftShoulder'], ['LeftShoulder', 'LeftArm'], ['LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftHand'], ['Hips', 'LeftUpLeg'], ['LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftFoot']]) {
  const ia = idx(a), ib = idx(b); const c = new THREE.Vector3(); let k = 0;
  for (let v = 0; v < n; v++) { const j = JA.getElement(v, []), w = WA.getElement(v, []); let wa = 0, wb = 0; for (let q = 0; q < 4; q++) { if (j[q] === ia) wa += w[q]; if (j[q] === ib) wb += w[q]; } if (wa > .25 && wb > .25 && wa + wb > .8) { c.add(new THREE.Vector3(...P.getElement(v, []))); k++; } }
  if (!k) { console.log(a, '->', b, 'no blend verts'); continue; } c.multiplyScalar(1 / k); const jp = bp(ib);
  console.log((a + '->' + b).padEnd(24), 'blend verts', String(k).padStart(4), ' joint', jp.toArray().map(v => (v / head).toFixed(3)).join(','), ' blend centre', c.toArray().map(v => (v / head).toFixed(3)).join(','), ' miss', (jp.distanceTo(c) / head * 100).toFixed(1) + '% of head h'); }
