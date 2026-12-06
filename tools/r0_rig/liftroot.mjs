// lift the whole rig + mesh by dy (world units, file scale): the 'root' joint's translation moves (no clip animates it), the inverse binds stay -> the skin rides it
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const [inp, out, dyS] = process.argv.slice(2), dy = +dyS;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(inp), r = doc.getRoot(), root = r.listNodes().find(n => n.getName() === 'root'), par = root.getParentNode();
const PW = new THREE.Matrix4().fromArray(par.getWorldMatrix()), d = new THREE.Vector3(0, dy, 0).transformDirection(PW.clone().invert()).multiplyScalar(dy / new THREE.Vector3(0, 1, 0).transformDirection(PW.clone().invert()).applyMatrix4(new THREE.Matrix4().extractRotation(PW)).length());
// d in parent-local units: world dy / parent scale
const sc = new THREE.Vector3(); PW.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc); const loc = new THREE.Vector3(0, dy, 0).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(PW)).invert()).divideScalar(sc.x);
const t = new THREE.Vector3(...root.getTranslation()).add(loc); root.setTranslation(t.toArray());
console.log('root translation', t.toArray().map(v => +v.toFixed(4)), 'world y of root now', root.getWorldMatrix()[13].toFixed(4));
await io.write(out, doc);
