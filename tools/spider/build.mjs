// THE SPIDER WALKER, step 2: the rigid rig (no skin -- the parts are separate meshes on joint nodes), assembled glTF-native (Y-up).
//   node tools/spider/build.mjs <raw walker_raw.glb> <parts.glb from bake_atlas.py> <out.glb>
// spider_walker (root, on the ground)
//   body_root            the hover / bob / lean node (code moves it); lifted so the claw tips touch y = 0 at rest
//     body               mesh (+ his sphere)
//     socket6_0..5       his six leg sockets as modelled (empties: position on the body ring + yaw, the leg out along -X)
//     socket4_0..3       a 4-leg layout (front-left / front-right / back-left / back-right), same ring + height
//       legN_hip         the BALL joint (yaw about +Y, pitch about +Z) -- mesh: base; starts under socket6_N (code reparents to socket4_N)
//         legN_knee      HINGE about +Z -- mesh: mid
//           legN_claw    HINGE about +Z -- mesh: claw
//             legN_tip   the claw's point (the foot, for IK / the ground raycast)
// All six legs share ONE base / mid / claw mesh. Every leg extends along its hip's local -X, bends down (-Y); hinges turn about local +Z.
import { createRequire } from 'module'; import fs from 'fs';
const req = createRequire('/home/user/arp/gt/node_modules/');
const { NodeIO } = req('@gltf-transform/core'); const { ALL_EXTENSIONS } = req('@gltf-transform/extensions'); const { prune } = req('@gltf-transform/functions');
const THREE = await import('/home/user/jax/vendor/three.module.min.js');
const [rawF, partsF, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
// ---- his six sockets, from the RAW file: legs node * base TRS (world, Y-up)
const rb = fs.readFileSync(rawF), rL = rb.readUInt32LE(12), rj = JSON.parse(rb.slice(20, 20 + rL));
const M = n => new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation || [0, 0, 0])), new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(n.scale || [1, 1, 1])));
const legsN = rj.nodes.find(n => n.name === 'legs'), Ml = M(legsN);
const S6 = legsN.children.map(i => { const w = Ml.clone().multiply(M(rj.nodes[i])), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); w.decompose(p, q, s); return { p, q }; });
// ---- the parts (welded, atlased) from bake_atlas.py
const doc = await io.read(partsF), root = doc.getRoot(), scene = root.listScenes()[0];
const byMesh = name => root.listNodes().find(n => n.getMesh() && n.getName().startsWith(name));
const nBody = byMesh('body'), nBase = byMesh('base'), nMid = byMesh('mid'), nClaw = byMesh('claw');
const mBody = nBody.getMesh(), mBase = nBase.getMesh(), mMid = nMid.getMesh(), mClaw = nClaw.getMesh();
const midT = nMid.getTranslation(), midR = nMid.getRotation(), clawT = nClaw.getTranslation(), clawR = nClaw.getRotation();
// the claw's POINT: its vertex farthest from the claw pivot (in the claw's frame)
const pos = mClaw.listPrimitives()[0].getAttribute('POSITION'); let tip = [0, 0, 0], far = 0;
for (let i = 0; i < pos.getCount(); i++) { const v = pos.getElement(i, []); const d = Math.hypot(...v); if (d > far) { far = d; tip = v; } }
// the rest tip height in the world: base (socket) * mid * claw * tip  -> the lift that puts the feet on the ground
const legM = s => new THREE.Matrix4().compose(s.p, s.q, new THREE.Vector3(1, 1, 1)).multiply(M({ translation: midT, rotation: midR })).multiply(M({ translation: clawT, rotation: clawR }));
const tipsY = S6.map(s => new THREE.Vector3(...tip).applyMatrix4(legM(s)).y), lift = -Math.min(...tipsY);
// ---- the new hierarchy (the old nodes go)
for (const n of root.listNodes()) n.dispose();
for (const s of root.listScenes()) for (const c of s.listChildren()) s.removeChild(c);
const node = (name, t, r) => { const n = doc.createNode(name); if (t) n.setTranslation(t); if (r) n.setRotation(r); return n; };
const top = node('spider_walker'), bodyRoot = node('body_root', [0, lift, 0]); top.addChild(bodyRoot); scene.addChild(top);
const body = node('body'); body.setMesh(mBody); bodyRoot.addChild(body);
const s6 = S6.map((s, i) => { const n = node('socket6_' + i, s.p.toArray(), s.q.toArray()); bodyRoot.addChild(n); return n; });
// the 4-leg layout: ring radius + height of his sockets, at 50 / 130 deg either side of forward (+Z); each leg out along its -X
const ring = S6.reduce((a, s) => a + Math.hypot(s.p.x, s.p.z), 0) / 6, hY = S6.reduce((a, s) => a + s.p.y, 0) / 6;
const S4 = [50, -50, 130, -130].map(deg => { const a = deg * Math.PI / 180, out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
  const yaw = Math.atan2(out.z, -out.x);   // local -X onto `out`: rotate about +Y
  return { p: out.clone().multiplyScalar(ring).setY(hY), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw) }; });
S4.forEach((s, i) => bodyRoot.addChild(node('socket4_' + i, s.p.toArray(), s.q.toArray())));
for (let i = 0; i < 6; i++) {
  const hip = node(`leg${i}_hip`); hip.setMesh(mBase); s6[i].addChild(hip);
  const knee = node(`leg${i}_knee`, midT, midR); knee.setMesh(mMid); hip.addChild(knee);
  const claw = node(`leg${i}_claw`, clawT, clawR); claw.setMesh(mClaw); knee.addChild(claw);
  claw.addChild(node(`leg${i}_tip`, tip));
}
await doc.transform(prune({ keepLeaves: true }));
await io.write(out, doc);
let tris = 0; for (const m of [mBody]) for (const p of m.listPrimitives()) tris += p.getIndices().getCount() / 3;
const legTris = [mBase, mMid, mClaw].reduce((a, m) => a + m.listPrimitives()[0].getIndices().getCount() / 3, 0);
console.log('SPIDER', JSON.stringify({ lift: +lift.toFixed(3), tip: tip.map(x => +x.toFixed(3)), ring: +ring.toFixed(3), hipY: +(hY + lift).toFixed(3),
  sockets6deg: S6.map(s => Math.round(Math.atan2(s.p.x, s.p.z) * 180 / Math.PI)), tris: { body: tris, leg: legTris, total6: tris + 6 * legTris, total4: tris + 4 * legTris } }));
