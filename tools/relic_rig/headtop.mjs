// add mixamorig_HeadTop_End (Mixamo's standard leaf, a skin joint weighted to nothing) at the top of the skull: straight up from the
// Head joint to the highest vertex weighted mostly to the Head that is NOT in the hair material (the scalp, not the dread crowns)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(process.argv[2]), root = doc.getRoot(), skin = root.listSkins()[0];
const J = skin.listJoints(), head = J.find(j => j.getName() === 'mixamorig_Head'), hi = J.indexOf(head);
let top = -1e9; for (const p of root.listMeshes()[0].listPrimitives()) { if (/hair/.test(p.getMaterial().getName())) continue;
  const P = p.getAttribute('POSITION'), JA = p.getAttribute('JOINTS_0'), WA = p.getAttribute('WEIGHTS_0');
  for (let i = 0; i < P.getCount(); i++) { const j = JA.getElement(i, []), w = WA.getElement(i, []); const k = w.indexOf(Math.max(...w)); if (j[k] === hi && w[k] > .5) top = Math.max(top, P.getElement(i, [])[1]); } }
const HW = new THREE.Matrix4().fromArray(head.getWorldMatrix()), hp = new THREE.Vector3().setFromMatrixPosition(HW);
const tw = new THREE.Matrix4().compose(new THREE.Vector3(hp.x, top, hp.z), new THREE.Quaternion().setFromRotationMatrix(HW), new THREE.Vector3().setFromMatrixScale(HW));
const L = HW.clone().invert().multiply(tw), t = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); L.decompose(t, q, s);
const n = doc.createNode('mixamorig_HeadTop_End').setTranslation(t.toArray()).setRotation([0, 0, 0, 1]); head.addChild(n);
const IB = skin.getInverseBindMatrices(), arr = Array.from(IB.getArray()); const nw = HW.clone().multiply(new THREE.Matrix4().makeTranslation(t.x, t.y, t.z));
arr.push(...nw.invert().toArray()); IB.setArray(new Float32Array(arr)); skin.addJoint(n);
console.log('HeadTop_End at y', top.toFixed(3), '(Head joint y', hp.y.toFixed(3) + ')');
await io.write(process.argv[3], doc);
