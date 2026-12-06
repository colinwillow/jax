import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]); const r = doc.getRoot(), sk = r.listSkins()[0], J = sk.listJoints(), IB = sk.getInverseBindMatrices();
const mesh = r.listNodes().find(n => n.getMesh()), MW = new THREE.Matrix4().fromArray(mesh.getWorldMatrix());
// skinning at rest: v_world = sum w * (restWorld_j * IBM_j) * v_mesh ; vs unskinned v_world = MW * v_mesh. Displacement at the bone's own bind position:
const rows = []; for (let i = 0; i < J.length; i++) { const RW = new THREE.Matrix4().fromArray(J[i].getWorldMatrix()), IBM = new THREE.Matrix4().fromArray(IB.getElement(i, []));
  const S = RW.clone().multiply(IBM); // should equal MW
  const bindPosMesh = new THREE.Vector3().setFromMatrixPosition(IBM.clone().invert()); // bone head in mesh space at bind
  const a = bindPosMesh.clone().applyMatrix4(S), b = bindPosMesh.clone(); const sc = new THREE.Vector3(); S.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc); const sm = new THREE.Vector3(); sm.set(1,1,1);
  rows.push([J[i].getName().replace('mixamorig_', ''), +(a.distanceTo(b) * 100).toFixed(2), +(sc.x / sm.x).toFixed(3), +(sc.y / sm.y).toFixed(3), +(sc.z / sm.z).toFixed(3)]); }
const H = Math.max(...rows.map(r => 0)); rows.sort((x, y) => y[1] - x[1]); console.log('bone, displacement cm at rest (file units x100), scale ratio xyz'); console.log(rows.slice(0, 14).map(r => r.join(' ')).join('\n'));
