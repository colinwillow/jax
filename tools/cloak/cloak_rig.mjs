// tools/cloak_rig.mjs (PINK SKIN 02): ADD dynamic joint chains + weights for a hero's cloak and its straps to a Mixamo-rigged GLB.
// Adapted from blender-addons pipeline/chains.mjs (cape rows), for a model where cloak, straps and body are ONE welded mesh with one material.
// Inputs (made by the classification steps, see the build note): cloak.json (cloak vertex ids: the biggest OUTER-layer sheet, hood excluded),
// ride.json (strap / buckle / D-ring vertex ids that sit on the cloak). Only those vertices are reweighted; every other vertex keeps its exact weights.
//   node cloak_rig.mjs in.glb out.glb cloak.json ride.json      (run where node_modules has @gltf-transform/{core,extensions} + draco3dgltf; three from ../vendor)
// Chains: CL.n cloak chains round the body (cloak_<k>_<j>, roots on Spine2, k = 0 her right front .. 4 back centre .. 8 her left front; denser at the back, where her legs kick), CL.joints joints each, from just under the
// hood to the hem; the two front BUCKLE TAILS hanging off the cloak's front edges get their own chains (strap_L_<j> / strap_R_<j>), parented to the nearest
// cloak bone. The game swings every chain (07 clothBuild / clothTick, def.sashChains) and keeps it out of her body (bodyCaps).
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import fs from 'fs';
import * as THREE from '../../vendor/three.module.min.js';
const [inp, out, cloakF, rideF] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(inp), root = doc.getRoot(), skin = root.listSkins()[0], IBMacc = skin.getInverseBindMatrices(), prim = root.listMeshes()[0].listPrimitives()[0];
const CL = { n: 9, ang: [-120, -85, -55, -28, 0, 28, 55, 85, 120], band: 18, joints: 6, topPct: .96, botPct: .05, rootBlend: .22, rootMax: .8, smooth: 4, smoothA: .5, strapJoints: 3, strapBlend: .2 };
const byName = n => root.listNodes().find(x => x.getName() === n), V = a => new THREE.Vector3(...a), report = [];
const cloak = JSON.parse(fs.readFileSync(cloakF)), ride = JSON.parse(fs.readFileSync(rideF));
let joints = skin.listJoints().slice(), ibm = joints.map((_, i) => IBMacc.getElement(i, []));
function addChain(name, parentNode, pts) {     // pts: world rest positions (the last = the tip); returns joint indices
  const made = []; let parent = parentNode, parentW = new THREE.Matrix4().fromArray(parentNode.getWorldMatrix()); const sc = new THREE.Vector3(); parentW.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
  for (let j = 0; j < pts.length; j++) { const d = (j < pts.length - 1 ? pts[j + 1].clone().sub(pts[j]) : pts[j].clone().sub(pts[j - 1])).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    const W = new THREE.Matrix4().compose(pts[j], q, sc), L = parentW.clone().invert().multiply(W), t = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(); L.decompose(t, r, s);
    const node = doc.createNode(name + '_' + j).setTranslation(t.toArray()).setRotation(r.toArray()).setScale([1, 1, 1]); parent.addChild(node);
    joints.push(node); ibm.push(W.clone().invert().toArray()); made.push(joints.length - 1); parent = node; parentW = W; }
  return made; }
// own uint16 / float copies of the skin attributes
for (const nm of ['JOINTS_0', 'WEIGHTS_0']) { const a = prim.getAttribute(nm), arr = nm === 'JOINTS_0' ? new Uint16Array(a.getCount() * 4) : new Float32Array(a.getCount() * 4); for (let i = 0; i < a.getCount(); i++) arr.set(a.getElement(i, []), i * 4); prim.setAttribute(nm, doc.createAccessor().setType('VEC4').setArray(arr).setBuffer(root.listBuffers()[0])); }
const P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), pos = i => V(P.getElement(i, []));
const J0 = skin.listJoints(), jn = n => J0.findIndex(j => j.getName() === 'mixamorig_' + n), spine2 = byName('mixamorig_Spine2'), spine2J = jn('Spine2');
const DROP = /(Arm|ForeArm|Hand|Thumb\d|Index\d|Middle\d|Ring\d|Pinky\d)$/;   // the auto-rig hung the cloak's flanks on her HAND / finger bones
function setW(i, list) { const acc = new Map(); for (const [j, w] of list) if (w > 0) acc.set(j, (acc.get(j) || 0) + w); const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, b) => a + b[1], 0) || 1;
  const jj = [0, 0, 0, 0], ww = [0, 0, 0, 0]; top.forEach(([j, w], k) => { jj[k] = j; ww[k] = w / s; }); JA.setElement(i, jj); WA.setElement(i, ww); }
const KEEP = /(Spine1|Spine2|Neck|Shoulder)$/;   // a cloak hangs from the upper back + shoulders: its root blends into those only (the auto-rig had its top on Hips too)
const bodyW = (i, hood) => { const j = JA.getElement(i, []), w = WA.getElement(i, []), l = []; for (let k = 0; k < 4; k++) if (w[k] > 0 && (KEEP.test(J0[j[k]].getName()) || (hood && /(Neck|Head)$/.test(J0[j[k]].getName())))) l.push([j[k], w[k]]); return l.length ? l : [[spine2J, 1]]; };
// ---- the cloak chains
const zc = byName('mixamorig_Spine1').getWorldTranslation()[2], ang = p => Math.atan2(p.x, -(p.z - zc)) * 57.2958;
const CP = cloak.map(i => [i, pos(i)]), chains = [];
CL.ang.forEach((a0, k) => { const band = CP.filter(([, p]) => Math.abs(ang(p) - a0) < CL.band).map(([, p]) => p), ys = band.map(p => p.y).sort((a, b) => a - b);
  const top = ys[Math.floor(ys.length * CL.topPct)], bot = ys[Math.floor(ys.length * CL.botPct)], pts = [];
  for (let j = 0; j < CL.joints; j++) { const y = top - (top - bot) * j / (CL.joints - 1), h = (top - bot) / (CL.joints - 1) * .6, nb = band.filter(p => Math.abs(p.y - y) < h);
    const m = nb.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, nb.length)); m.y = y; pts.push(m); }
  chains.push({ a0, top, bot, jj: addChain('cloak_' + k, spine2, pts) }); report.push(`cloak_${k}: ${a0} deg, ${band.length} verts, y ${top.toFixed(3)} -> ${bot.toFixed(3)}, ${CL.joints - 1} bones`); });
const segs = CL.joints - 1, newW = new Map();
const sm = (e0, e1, x) => { const u = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); };
for (const [i, p] of CP) { const a = ang(p); let ka = 0; while (ka < CL.n - 1 && a > CL.ang[ka + 1]) ka++; const kb = Math.min(CL.n - 1, ka + 1), ax0 = kb === ka || a <= CL.ang[0] ? 0 : a >= CL.ang[CL.n - 1] ? 1 : (a - CL.ang[ka]) / (CL.ang[kb] - CL.ang[ka]);
  const ax = ax0 * ax0 * (3 - 2 * ax0);   // (960 feedback) across the bands: a SMOOTH blend between the two neighbouring chains (no kink on a chain's line)
  const list = []; let tAvg = 0;
  for (const [kk, wk] of [[ka, 1 - ax], [kb, ax]]) { if (wk <= 0) continue; const ch = chains[kk], t = Math.max(0, Math.min(1, (ch.top - p.y) / (ch.top - ch.bot))); tAvg += t * wk;
    const x = t * segs, b = Math.min(segs - 1, Math.floor(x)), f = x - b; list.push([ch.jj[b], wk * (1 - f)]); list.push([ch.jj[b + 1], wk * f]); }   // the tip joint carries the hem
  // (960 feedback) NO body share: exactly two chains x two joints = 4 influences, so nothing is cut (the cut made the steps he saw). The top edge sits on each
  // chain's ROOT joint, which the game turns only part of the way (def.chainTune.rootTurn): it moves a little, and the swing grows down the cloak.
  if (p.y > Math.max(chains[ka].top, chains[kb].top) + .004) { newW.set(i, new Map(bodyW(i, true))); continue; } // above the chains' roots: the hood's back / collar keeps its own weights (rigid on the head)
  newW.set(i, new Map(list.reduce((m, [j, w]) => m.set(j, (m.get(j) || 0) + w), new Map()))); }
// ---- at most 4 influences (glTF): the smallest dropped, the rest renormalised; the mass dropped is reported (a big one = a visible step)
let dropMax = 0, dropN = 0; for (const [i, m] of newW) { const all = [...m].filter(e => e[1] > 1e-4).sort((a, b) => b[1] - a[1]), s = all.reduce((x, e) => x + e[1], 0), kept = all.slice(0, 4), d = 1 - kept.reduce((x, e) => x + e[1], 0) / (s || 1); if (d > .02) dropN++; dropMax = Math.max(dropMax, d); setW(i, kept); }
report.push(`4-influence cut: ${dropN} cloak verts lost > 2 % of their weight (max ${(dropMax * 100).toFixed(1)} %)`);
// ---- straps / buckles / D-rings ON the cloak: the weights of their nearest cloak vertex (they ride it, cannot separate and clip through it)
const nearC = p => { let b = -1, bd = 1e9; for (const [i, q] of CP) { const d = q.distanceToSquared(p); if (d < bd) { bd = d; b = i; } } return b; };
const rideP = ride.map(i => [i, pos(i)]); for (const [i, p] of rideP) setW(i, newW.get(nearC(p)));
// ---- the two front BUCKLE TAILS hanging free off the cloak's front edges: their own short chains, parented to the nearest cloak bone at their top
for (const [side, sg] of [['L', 1], ['R', -1]]) { const tail = rideP.filter(([, p]) => Math.sign(p.x) === sg && Math.abs(ang(p)) > 95 && p.y < .47); if (tail.length < 12) { report.push('strap_' + side + ': none found'); continue; }
  const ys = tail.map(([, p]) => p.y).sort((a, b) => a - b), top = ys[ys.length - 1], bot = ys[0], pts = [];
  for (let j = 0; j < CL.strapJoints; j++) { const y = top - (top - bot) * j / (CL.strapJoints - 1), nb = tail.filter(([, p]) => Math.abs(p.y - y) < (top - bot) / (CL.strapJoints - 1) * .7).map(([, p]) => p); const m = nb.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, nb.length)); m.y = y; pts.push(m); }
  const pw = JA.getElement(nearC(pts[0]), []), pwW = WA.getElement(nearC(pts[0]), []); let pb = 0; for (let k = 1; k < 4; k++) if (pwW[k] > pwW[pb]) pb = k; const parentNode = joints[pw[pb]];
  const jj = addChain('strap_' + side, parentNode, pts), sseg = CL.strapJoints - 1;
  for (const [i, p] of tail) { const t = Math.max(0, Math.min(1, (top - p.y) / (top - bot))), x = t * sseg, b = Math.min(sseg - 1, Math.floor(x)), f = x - b, list = [[jj[b], 1 - f], [jj[b + 1], f]], h = Math.max(0, 1 - t / CL.strapBlend);
    for (const e of list) e[1] *= 1 - h; const cur = []; { const j = JA.getElement(i, []), w = WA.getElement(i, []); for (let k = 0; k < 4; k++) if (w[k] > 0) cur.push([j[k], w[k] * h]); } setW(i, list.concat(cur)); }
  report.push(`strap_${side}: ${tail.length} verts, y ${top.toFixed(3)} -> ${bot.toFixed(3)}, under ${parentNode.getName()}`); }
report.push(`reweighted: cloak ${cloak.length}, riding straps / buckles ${ride.length}; every other vertex unchanged`);
// ---- the skin: new joints + inverse binds
const buf = root.listBuffers()[0], ibmArr = new Float32Array(ibm.length * 16); ibm.forEach((m, i) => ibmArr.set(m, i * 16));
for (const j of skin.listJoints()) skin.removeJoint(j); for (const j of joints) skin.addJoint(j);
skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ibmArr).setBuffer(buf));
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, encodeSpeed: 5, decodeSpeed: 5 });
await io.write(out, doc);
console.log(report.join('\n')); console.log('joints now', joints.length);
