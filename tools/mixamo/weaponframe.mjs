// node tools/mixamo/weaponframe.mjs ref.glb new.glb [hand=Right]
// Measures each file's weapon_root_<side> in the bind pose relative to an ANATOMICAL hand frame (x: wrist -> middle knuckle, y: palm normal,
// z: across the knuckles, index -> pinky), so rig axis conventions drop out. Prints the correction that puts NEW's joint where REF's is
// (the guns are authored in the reference joint's frame): wFix = { q: rotation of the joint in its hand's local frame, p: position in the
// hand's local frame, scaled by hand size } -- the same form as the game's rec.wFix (held every frame after the mixer).
import fs from 'fs';
import * as THREE from '../../vendor/three.module.min.js';
function nodes(file) {
  const b = fs.readFileSync(file), L = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + L).toString());
  const objs = j.nodes.map(n => { const o = new THREE.Object3D(); o.name = n.name || '';
    if (n.matrix) new THREE.Matrix4().fromArray(n.matrix).decompose(o.position, o.quaternion, o.scale);
    if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o; });
  j.nodes.forEach((n, i) => (n.children || []).forEach(c => objs[i].add(objs[c])));
  const root = new THREE.Object3D(); for (const i of j.scenes[j.scene || 0].nodes) root.add(objs[i]); root.updateMatrixWorld(true);
  const by = n => objs.find(o => o.name === n || o.name.endsWith(':' + n) || o.name.endsWith('_' + n) && o.name.startsWith('mixamorig') || o.name.endsWith(n) && n.startsWith('weapon'));
  return { by, objs };
}
const WRITE = process.argv.indexOf('--write'), OUT = WRITE > 0 ? process.argv[WRITE + 1] : null;
// --keep: REF is the SAME character's source file, whose weapon joints HE placed (his: "I lined them up perfectly") -- carry HIS joints over
// unchanged relative to the hand: mapped through the hand's anatomical frame (so a bone-axis change in the prep cannot turn them) and
// scaled by her height ratio. (Without --keep, REF is the original CYANIDE and the joints are DERIVED from its hold: only for a model
// that has no weapon joints of its own.)
const KEEP = process.argv.includes('--keep');
let side = process.argv[4] && !process.argv[4].startsWith('--') ? process.argv[4] : 'Right';
function measure(file) {
  const { by } = nodes(file), P = o => o.getWorldPosition(new THREE.Vector3()), Q = o => o.getWorldQuaternion(new THREE.Quaternion());
  const hand = by(side + 'Hand'), mid = by(side + 'HandMiddle1'), idx = by(side + 'HandIndex1'), pin = by(side + 'HandPinky1') || by(side + 'HandRing1'), w = by('weapon_root_' + side.toLowerCase());
  if (!hand || !mid || !idx || !pin || !w) throw new Error(file + ': missing ' + [!hand && 'hand', !mid && 'middle1', !idx && 'index1', !pin && 'pinky1', !w && 'weapon_root'].filter(Boolean));
  const x = P(mid).sub(P(hand)), len = x.length(); x.normalize();
  const z = P(pin).sub(P(idx)); z.addScaledVector(x, -z.dot(x)).normalize(); const y = new THREE.Vector3().crossVectors(z, x);
  const A = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); // anatomical frame, world
  const Hq = Q(hand), Wq = Q(w), Ai = A.clone().invert();
  const head = by('Head'), tall = P(head).y - Math.min(P(by('LeftFoot')).y, P(by('RightFoot')).y) + .08 * P(head).y; // ~ body height
  return { file, len, hand, w, mid, tall, Ai, A,
    pK: P(w).sub(P(mid)).applyQuaternion(Ai).divideScalar(tall),               // joint position from the middle knuckle, anatomical frame, in body heights
    qA: Ai.clone().multiply(Wq),                                                // joint rotation in the anatomical frame
    pA: P(w).sub(P(hand)).applyQuaternion(Ai).divideScalar(len),                // joint position, anatomical frame, in hand lengths
    AinH: Hq.clone().invert().multiply(A),                                      // the anatomical frame seen from the hand bone's own axes
    barrel: new THREE.Vector3(-1, 0, 0).applyQuaternion(Wq).applyQuaternion(Ai), grip: new THREE.Vector3(0, 1, 0).applyQuaternion(Wq).applyQuaternion(Ai),
    worldScale: hand.getWorldScale(new THREE.Vector3()).x };
}
const FIX = {};
for (side of OUT ? ['Right', 'Left'] : [side]) {
const R = measure(process.argv[2]), N = measure(process.argv[3]);
const f = v => '(' + v.toArray().map(a => a.toFixed(3)).join(', ') + ')', deg = q => (2 * Math.acos(Math.min(1, Math.abs(q.w))) * 57.2958).toFixed(1);
for (const m of [R, N]) console.log(m.file.split('/').pop().padEnd(28), 'hand', (m.len * 100).toFixed(1) + ' cm', ' barrel(-X)', f(m.barrel), ' joint +Y', f(m.grip), ' pos', f(m.pA), 'hand-lengths');
const off = N.qA.clone().invert().multiply(R.qA);
console.log('heights', R.tall.toFixed(3), N.tall.toFixed(3), ' knuckle-anchored joint pos (cm at REF height):', f(R.pK.clone().multiplyScalar(R.tall * 100)), f(N.pK.clone().multiplyScalar(R.tall * 100)));
console.log('NEW joint vs REF, in the hand: off by', deg(off), 'deg; position off by', (N.pK.distanceTo(R.pK) * R.tall * 100).toFixed(1), 'cm at REF height');
// the fix in the NEW hand bone's local frame: rotation AinH * qA_ref; position AinH * pA_ref * len (hand bone local units = world / worldScale)
const q = N.AinH.clone().multiply(R.qA);
// position: REF's knuckle-anchored offset, scaled to NEW's height, back into NEW's hand-local frame
const hw = N.hand.getWorldPosition(new THREE.Vector3()), want = R.pK.clone().multiplyScalar(N.tall).applyQuaternion(N.A).add(N.mid.getWorldPosition(new THREE.Vector3()));
const p = N.hand.worldToLocal(want.clone());
console.log('rotation-only fix (keep his joint position): q as below, p: [' + N.w.position.toArray().map(a => +a.toFixed(4)).join(', ') + ']');
// as an offset ON the file's joint (what to multiply its local rotation by): fileLocal^-1 * q
const fileLocal = N.w.quaternion.clone(), corr = fileLocal.clone().invert().multiply(q);
console.log('wFix (hand-local, like rec.wFix):  q: [' + q.toArray().map(a => +a.toFixed(5)).join(', ') + ']  p: [' + p.toArray().map(a => +a.toFixed(4)).join(', ') + ']');
console.log('= the file joint turned by', deg(corr), 'deg; corr (post-multiply on its local rotation): [' + corr.toArray().map(a => +a.toFixed(5)).join(', ') + ']');
if (KEEP) { // his local joint, through the hand's anatomical frame: M = (N's anatomy in its hand) * (R's anatomy in its hand)^-1
  const M = N.AinH.clone().multiply(R.AinH.clone().invert()), kq = M.clone().multiply(R.w.quaternion), kp = R.w.position.clone().applyQuaternion(M).multiplyScalar(R.worldScale * N.tall / R.tall / N.worldScale);
  console.log('KEEP his joint: hand axes differ by', deg(M), 'deg between the files; q [' + kq.toArray().map(a => +a.toFixed(5)).join(', ') + '] p [' + kp.toArray().map(a => +a.toFixed(5)).join(', ') + ']');
  FIX[side] = { q: kq.toArray(), p: kp.toArray() };
} else FIX[side] = { q: q.toArray(), p: p.toArray() };
}
// --write: the fix goes INTO the file -- each weapon joint's rest set to it, and every animation channel on the weapon joints dropped
// (the bake keys every bone, so the clips would put the old orientation back each frame)
if (OUT) {
  const { createRequire } = await import('module'); const req = createRequire('/home/user/arp/gt/node_modules/');
  const { NodeIO } = req('@gltf-transform/core'); const { ALL_EXTENSIONS } = req('@gltf-transform/extensions'); const { prune } = req('@gltf-transform/functions');
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(process.argv[3]); let dropped = 0;
  for (const n of doc.getRoot().listNodes()) { const m = n.getName().match(/weapon_root_(right|left)$/); if (!m) continue; const f = FIX[m[1] === 'right' ? 'Right' : 'Left'];
    n.setRotation(f.q).setTranslation(f.p); console.log('set', n.getName(), 'q', f.q.map(x => +x.toFixed(5)), 'p', f.p.map(x => +x.toFixed(4))); }
  for (const an of doc.getRoot().listAnimations()) for (const ch of an.listChannels()) if (/weapon_(root|tip)/.test(ch.getTargetNode().getName())) { ch.dispose(); dropped++; }
  await doc.transform(prune({ keepLeaves: true })); await io.write(OUT, doc); console.log('wrote', OUT, '(dropped', dropped, 'weapon-joint channels)');
}
