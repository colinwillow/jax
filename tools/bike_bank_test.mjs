// The bike BANKS INTO its turn -- proven with a dot product, not a rotation sign.
//   node tools/bike_bank_test.mjs
// Evaluates the <pure> block of src/05m_bike.js on its own (the stick -> steer -> yaw rate -> bank -> the root's orientation), drives the stick LEFT and
// RIGHT from several headings and checks the bike's world UP against its world LEFT: up . left > 0 = the left side is down. Also: a ramp's slope lifts the nose.
import * as THREE from '../vendor/three.module.min.js';
import { readFileSync } from 'fs';
const src = readFileSync(new URL('../src/05m_bike.js', import.meta.url), 'utf8');
const pure = src.slice(src.indexOf('// <pure>'), src.indexOf('// </pure>'));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const M = new Function('THREE', 'clamp', 'damp', pure + '\nconst BK = Object.assign({}, BKD);\nreturn { bkInput, bkDrive, bkBankTarget, bkOrient, BK };')(THREE, clamp, damp);
let fails = 0; const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };
const run = (yaw0, mx) => { const B = { ride: true, air: false, drift: false, yaw: yaw0, camYaw: yaw0, speed: 16, yawRate: 0, bank: 0, pitch: 0, boostT: 0, v: new THREE.Vector3(Math.sin(yaw0) * 16, 0, Math.cos(yaw0) * 16) };
  for (let i = 0; i < 30; i++) { const c = M.bkInput(B, mx, .6, true); M.bkDrive(B, c, 1 / 30); B.camYaw = B.yaw; B.bank = damp(B.bank, M.bkBankTarget(B), 7, 1 / 30); }
  const o = new THREE.Object3D(); M.bkOrient(B, o); o.updateMatrixWorld(true);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion).setY(0).normalize();
  const left = new THREE.Vector3(0, 1, 0).cross(fwd).normalize();   // world up x forward = the rider's LEFT (three.js is right-handed)
  return { B, dot: up.dot(left), turnedLeft: M.BK && (Math.atan2(Math.sin(B.yaw - yaw0), Math.cos(B.yaw - yaw0)) > 0) }; };
for (const y0 of [0, 1.1, -2.4, Math.PI]) {
  const L = run(y0, -1), R = run(y0, 1);
  ok(L.turnedLeft && L.dot > .1, `heading ${y0.toFixed(2)}: stick LEFT  -> turns left (${L.turnedLeft}), up.left = ${L.dot.toFixed(3)} (> 0: left side down)`);
  ok(!R.turnedLeft && R.dot < -.1, `heading ${y0.toFixed(2)}: stick RIGHT -> turns right (${!R.turnedLeft}), up.left = ${R.dot.toFixed(3)} (< 0: right side down)`);
}
{ const B = { yaw: .7, pitch: -Math.atan2(1.7, 6), bank: 0 }, o = new THREE.Object3D(); M.bkOrient(B, o); const f = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion);
  ok(f.y > .2, `on the ramp (front ground higher) the nose points UP: forward.y = ${f.y.toFixed(3)}`); }
{ const B = { yaw: 0, pitch: 0, bank: .16 }, o = new THREE.Object3D(); M.bkOrient(B, o); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion);
  ok(up.x > 0, `parked on the kickstand it leans LEFT (+x at heading 0): up.x = ${up.x.toFixed(3)}`); }
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
