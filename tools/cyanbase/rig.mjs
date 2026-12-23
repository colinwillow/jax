// tools/cyanbase/rig.mjs in.glb out.glb -- CYAN / BASE from Colin's untouched models/cyan_bare.glb (cd tools; node cyanbase/rig.mjs ../models/cyan_bare.glb ../models/characters/cyan_base_game.glb)
//   - weapon_root_* / weapon_tip*: CYAN 03's hold in the hand's frame (the same rig), joints weighted to nothing; the game re-seats them.
//   - SOCKETS for the ultra suit (plain nodes, no weights), each under ONE bone, axes = the model's (+Z front, +Y up): socket_back, _ear_L/R, _shoulder_L/R, _forearm_L/R, _thigh_L/R, _shin_L/R.
//   - the mesh, its UVs and his texture are NOT touched.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { draco } from '@gltf-transform/functions'; import draco3d from 'draco3dgltf';
import * as THREE from '../../vendor/three.module.min.js';
const [inp, out] = process.argv.slice(2), V = (...a) => new THREE.Vector3(...a), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(inp), root = doc.getRoot(), skin = root.listSkins()[0], prim = root.listMeshes()[0].listPrimitives()[0], ref = (await io.read('../models/characters/cyan_skin_03.glb')).getRoot();
const node = (n, r = root) => r.listNodes().find(x => x.getName() === n), M = n => new THREE.Matrix4().fromArray(n.getWorldMatrix()), pos = n => V().setFromMatrixPosition(M(n));
const J0 = skin.listJoints().slice(), ibms = J0.map((_, i) => skin.getInverseBindMatrices().getElement(i, []));
// ---- weapon joints
const meshW = M(root.listNodes().find(n => n.getSkin()));
for (const [r, t, h] of [['weapon_root_right', 'weapon_tip_2', 'mixamorig_RightHand'], ['weapon_root_left', 'weapon_tip', 'mixamorig_LeftHand']]) { let par = node(h);
  for (const n of [r, t]) { const s = node(n, ref), x = doc.createNode(n).setTranslation(s.getTranslation()).setRotation(s.getRotation()).setScale(s.getScale()); par.addChild(x); skin.addJoint(x); ibms.push(M(x).invert().multiply(meshW).toArray()); par = x; } }
skin.getInverseBindMatrices().setArray(new Float32Array(ibms.flat()));
// ---- sockets
const P = prim.getAttribute('POSITION'), I = prim.getIndices().getArray(), n = P.getCount();
const sock = (name, bone, p) => { const b = node('mixamorig_' + bone), L = M(b).invert().multiply(new THREE.Matrix4().setPosition(p)), t = V(), q = new THREE.Quaternion(), s = V(); L.decompose(t, q, s); b.addChild(doc.createNode(name).setTranslation(t.toArray()).setRotation(q.toArray()).setScale(s.toArray())); };
let zb = 0; for (let i = 0; i < n; i++) { const [x, y, z] = P.getElement(i, []); if (Math.abs(x) < .02 && Math.abs(y - .775) < .02) zb = Math.min(zb, z); }
sock('socket_back', 'Spine2', V(0, .775, zb));
for (const [S, L] of [['Left', 'L'], ['Right', 'R']]) { const s = S === 'Left' ? 1 : -1, at = (a, b, k) => pos(node('mixamorig_' + S + a)).lerp(pos(node('mixamorig_' + S + b)), k);
  sock('socket_ear_' + L, 'Head', V(.0865 * s, .898, .0005)); sock('socket_shoulder_' + L, S + 'Arm', at('Arm', 'ForeArm', 0)); sock('socket_forearm_' + L, S + 'ForeArm', at('ForeArm', 'Hand', .5));
  sock('socket_thigh_' + L, S + 'UpLeg', at('UpLeg', 'Leg', .5)); sock('socket_shin_' + L, S + 'Leg', at('Leg', 'Foot', .5)); }
await doc.transform(draco({ method: 'edgebreaker', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeGeneric: 12 }));
await io.write(out, doc); console.log('joints', skin.listJoints().length, 'verts', n, 'tris', I.length / 3, 'back z', zb.toFixed(4));
