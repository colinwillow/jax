// RELIC: ARP's finger AI put Thumb1 at the BACK of the wrist (pinky side) while his thumb (flesh, Thumb2, Thumb3) is in front: the thumb chain ran
// back-to-front under the palm. Thumb1 goes to the thumb's base: halfway from the wrist (Hand) to Thumb2. Its children keep their world rest; the inverse
// bind of Thumb1 is rewritten for its new rest, so the rest pose is unchanged and its verts now turn about the real thumb base.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(process.argv[2]), root = doc.getRoot(), skin = root.listSkins()[0], J = skin.listJoints(), IB = skin.getInverseBindMatrices();
const N = n => root.listNodes().find(x => x.getName() === n), WM = n => new THREE.Matrix4().fromArray(n.getWorldMatrix());
for (const S of ['Left', 'Right']) { const h = N(`mixamorig_${S}Hand`), t1 = N(`mixamorig_${S}HandThumb1`), t2 = N(`mixamorig_${S}HandThumb2`);
  const ph = new THREE.Vector3().setFromMatrixPosition(WM(h)), p2 = new THREE.Vector3().setFromMatrixPosition(WM(t2)), p1o = new THREE.Vector3().setFromMatrixPosition(WM(t1)), p1 = ph.clone().lerp(p2, .5);
  const kids = t1.listChildren().map(c => [c, WM(c)]);
  const W1 = WM(t1); W1.setPosition(p1); const L1 = WM(h).invert().multiply(W1); const t = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); L1.decompose(t, q, s); t1.setTranslation(t.toArray());
  for (const [c, Wc] of kids) { const Lc = W1.clone().invert().multiply(Wc); Lc.decompose(t, q, s); c.setTranslation(t.toArray()); c.setRotation(q.toArray()); }
  const k = J.indexOf(t1), arr = IB.getArray().slice(); arr.set(W1.clone().invert().toArray(), k * 16); IB.setArray(arr);
  console.log(S, 'Thumb1', p1o.toArray().map(x => +x.toFixed(3)), '->', p1.toArray().map(x => +x.toFixed(3))); }
await io.write(process.argv[3], doc);
