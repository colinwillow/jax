// tools/hair/kuro_rig.mjs in.glb out.glb hair.json -- KURO's hair chains, weapon joints + the backing patch, from her untouched file (models/characters/kuro.glb).
//   hair.json (kept beside this file: kuro.hair.json): per vertex 0 body, 1 the back sheet, 2 / 3 the left / right front lock (flood over the welded mesh from a seed on each, stopped at concave creases).
//   - 5 back strands hair_B_0..4 (+x to -x) and 2 locks lock_L / lock_R under the Head: every hair vertex below ROOT is on two joints down its strand x (back) two
//     neighbouring strands; above ROOT the hair keeps its own Head weights. The lining under the sheet was welded to the shirt's back: those vertices are split.
//   - the file has NO surface behind the hair (the shirt's upper back + the back of the neck are missing): a small patch (tee + skin texels) closes it, so a swing never shows a hole.
//   - weapon_root_* / weapon_tip* : CYAN MINIMAL's hold (same hand frames), scaled by the hand's length; weighted to nothing (as addweapjoints.py; the game re-seats them).
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { draco } from '@gltf-transform/functions'; import draco3d from 'draco3dgltf'; import fs from 'fs';
import * as THREE from '../../vendor/three.module.min.js';
const [inp, out, hf] = process.argv.slice(2), V = (...a) => new THREE.Vector3(...a), ROOT = .905, NJ = 7;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(inp), root = doc.getRoot(), skin = root.listSkins()[0], IB = skin.getInverseBindMatrices(), prim = root.listMeshes()[0].listPrimitives()[0], cat = JSON.parse(fs.readFileSync(hf, 'utf8'));
const A = Object.fromEntries(prim.listSemantics().map(s => { const a = prim.getAttribute(s); return [s, { a, k: a.getElementSize(), d: Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, [])) }]; }));
let I = [...prim.getIndices().getArray()]; const P = A.POSITION.d, Jn = A.JOINTS_0.d, Wt = A.WEIGHTS_0.d, n0 = P.length, joints = skin.listJoints().slice(), ibm = joints.map((_, i) => IB.getElement(i, []));
const node = s => root.listNodes().find(x => x.getName() === s);
// faces of the hair: all three corners hair, and not a shirt face that only touches the seam (its normal looks out of the back below the seam)
const hairV = cat.map((c, i) => c), isHair = t => { const v = [I[t], I[t + 1], I[t + 2]]; return v.every(i => hairV[i]) ? hairV[v.find(i => hairV[i] !== 0)] : 0; };
const faceHair = []; for (let t = 0; t < I.length; t += 3) faceHair.push(isHair(t));
// split every vertex a hair face shares with a body face below ROOT
const used = new Uint8Array(n0); faceHair.forEach((h, f) => { for (let q = 0; q < 3; q++) used[I[f * 3 + q]] |= h ? 1 : 2; });
const dup = new Map(); let hv = new Map();
faceHair.forEach((h, f) => { if (!h) return; for (let q = 0; q < 3; q++) { const i = I[f * 3 + q]; if (P[i][1] >= ROOT) continue; let j = i; if (used[i] === 3) { if (!dup.has(i)) { for (const s in A) A[s].d.push([...A[s].d[i]]); dup.set(i, P.length - 1); } j = dup.get(i); I[f * 3 + q] = j; } hv.set(j, h); } });
function addNode(parent, name, W) { const pw = new THREE.Matrix4().fromArray(parent.getWorldMatrix()), L = pw.invert().multiply(W), t = V(), r = new THREE.Quaternion(), s = V(); L.decompose(t, r, s); const x = doc.createNode(name).setTranslation(t.toArray()).setRotation(r.toArray()); parent.addChild(x); joints.push(x); ibm.push(new THREE.Matrix4().fromArray(x.getWorldMatrix()).invert().toArray()); return joints.length - 1; }
const chain = (name, pts) => { let par = node('mixamorig_Head'); return pts.map((p, j) => { const d = (j < pts.length - 1 ? pts[j + 1].clone().sub(p) : p.clone().sub(pts[j - 1])).normalize(); const k = addNode(par, name + '_' + j, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(.01, .01, .01))); par = joints[k]; return k; }); };
const pts = l => [...hv].filter(e => e[1] === l).map(e => V(...P[e[0]])), top = ROOT, BK = pts(1), botB = .655;
// the back sheet: 5 strands at fractions of the sheet's half width at each height, on the outer shell's surface pulled in 1 cm
const half = y => { const L = BK.filter(p => Math.abs(p.y - y) < .025); return Math.max(...L.map(p => Math.abs(p.x))); }, zAt = (x, y) => { const L = BK.filter(p => Math.abs(p.y - y) < .03).sort((a, b) => Math.hypot(a.x - x, (a.y - y) * .6) - Math.hypot(b.x - x, (b.y - y) * .6)).slice(0, 10); return Math.min(...L.map(p => p.z)); };
const FR = [.8, .4, 0, -.4, -.8], hy = Array.from({ length: NJ }, (_, j) => top - (top - botB) * j / (NJ - 1)), HW = hy.map(half);
const CB = FR.map((fr, k) => { const p = hy.map((y, j) => V(fr * HW[j], y, zAt(fr * HW[j], y) + .008)); for (let r = 0; r < 2; r++) for (let j = 1; j < NJ - 1; j++) p[j].z = (p[j - 1].z + 2 * p[j].z + p[j + 1].z) / 4; return chain('hair_B_' + k, p); });
const CL = {}; for (const [l, nm] of [[2, 'lock_L'], [3, 'lock_R']]) { const L = pts(l), b = .69; CL[l] = chain(nm, Array.from({ length: NJ }, (_, j) => { const y = top - (top - b) * j / (NJ - 1), q = L.filter(p => Math.abs(p.y - y) < .022), m = q.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / q.length); m.y = y; return m; })); }
for (const [i, l] of hv) { const [x, y] = P[i], bot = l === 1 ? botB : .69, u = Math.max(0, Math.min(1, (top - y) / (top - bot))) * (NJ - 1), b = Math.min(NJ - 2, Math.floor(u)), f = u - b;
  if (l !== 1) { Jn[i] = [CL[l][b], CL[l][b + 1], 0, 0]; Wt[i] = [1 - f, f, 0, 0]; continue; }
  const hw = HW[b] + (HW[b + 1] - HW[b]) * f, s = Math.max(0, Math.min(3.9999, (.8 - x / hw) / .4)), c = Math.floor(s); let g = s - c; g = g * g * (3 - 2 * g); Jn[i] = [CB[c][b], CB[c][b + 1], CB[c + 1][b], CB[c + 1][b + 1]]; Wt[i] = [(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g]; }
// the backing patch: rows [y, half width, z centre, z edge, skin?]
const col = [node('mixamorig_Neck')], ROWS = [[.728, .070, -.056, -.043, 0], [.752, .068, -.0605, -.047, 0], [.775, .062, -.056, -.043, 0], [.798, .052, -.047, -.031, 0], [.815, .036, -.040, -.022, 0], [.815, .031, -.036, -.016, 1], [.845, .023, -.035, -.019, 1], [.875, .023, -.033, -.014, 1], [.905, .025, -.032, -.010, 1]], NC = 7;
const tex = (sel) => { let best = null, ba = 0; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]]; if (v.some(i => i >= n0 || cat[i])) continue; const c = V(); v.forEach(i => c.add(V(...P[i]))); c.multiplyScalar(1 / 3); if (!sel(c)) continue; const u = v.map(i => A.TEXCOORD_0.d[i]), ar = Math.abs((u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1])); if (ar > ba) { ba = ar; best = [0, 1].map(k => (u[0][k] + u[1][k] + u[2][k]) / 3); } } return best; };
const uvT = tex(c => c.y > .68 && c.y < .74 && c.z < -.04 && Math.abs(c.x) < .05), uvS = tex(c => c.y > .82 && c.y < .87 && c.z < .02 && Math.abs(c.x) < .03); console.log('tee uv', uvT, 'skin uv', uvS);
const body = []; for (let i = 0; i < n0; i++) if (!cat[i] && P[i][1] > .68 && P[i][1] < .92 && Math.abs(P[i][0]) < .1) body.push(i);
const base = P.length; ROWS.forEach(([y, w, zc, ze, sk]) => { for (let c = 0; c < NC; c++) { const a = c / (NC - 1) * 2 - 1, p = [a * w, y, zc + (ze - zc) * a * a], nr = V(a * .7, 0, -1).normalize();
  const near = body.map(i => [Math.hypot(P[i][0] - p[0], P[i][1] - p[1], P[i][2] - p[2]), i]).sort((u, v) => u[0] - v[0]).slice(0, 4), acc = new Map(); for (const [d, i] of near) for (let k = 0; k < 4; k++) if (Wt[i][k] > 0) acc.set(Jn[i][k], (acc.get(Jn[i][k]) || 0) + Wt[i][k] / (d + .004));
  const e = [...acc].sort((u, v) => v[1] - u[1]).slice(0, 4), S = e.reduce((s, x) => s + x[1], 0); while (e.length < 4) e.push([0, 0]);
  for (const s in A) A[s].d.push(s === 'POSITION' ? p : s === 'NORMAL' ? nr.toArray() : s.startsWith('TEXCOORD') ? [...(sk ? uvS : uvT)] : s === 'JOINTS_0' ? e.map(x => x[0]) : s === 'WEIGHTS_0' ? e.map(x => x[1] / S) : s === 'TANGENT' ? [1, 0, 0, 1] : A[s].d[0].map(() => 1)); } });
for (let r = 0; r < ROWS.length - 1; r++) for (let c = 0; c < NC - 1; c++) { const a = base + r * NC + c, b = a + 1, d = a + NC, e = d + 1; I.push(a, d, b, b, d, e); }
// the weapon joints (CYAN MINIMAL's, hand 6.06 -> hers 7.24 long)
const WS = 7.236 / 6.058, WJ = [['weapon_root_right', 'weapon_tip_2', 'mixamorig_RightHand', [.9836, -.7494, 4.1012], [.3472, .3197, -.4768, .7416]], ['weapon_root_left', 'weapon_tip', 'mixamorig_LeftHand', [-.9836, -.7494, 4.1013], [-.4768, .7416, .3472, .3197]]];
for (const [r, tp, h, t, q] of WJ) { const a = doc.createNode(r).setTranslation(t.map(x => x * WS)).setRotation(new THREE.Quaternion(...q).normalize().toArray()), b = doc.createNode(tp).setTranslation([0, -4.651, 0]); node(h).addChild(a); a.addChild(b); for (const x of [a, b]) { joints.push(x); ibm.push(new THREE.Matrix4().fromArray(x.getWorldMatrix()).invert().toArray()); } }
for (const j of skin.listJoints()) skin.removeJoint(j); for (const j of joints) skin.addJoint(j); IB.setArray(new Float32Array(ibm.flat())).setType('MAT4');
for (const s in A) { const { a, k, d } = A[s], f = new (s === 'JOINTS_0' ? Uint16Array : Float32Array)(d.length * k); d.forEach((x, i) => f.set(x, i * k)); a.setNormalized(false).setArray(f); }
prim.getIndices().setArray(new Uint16Array(I)); console.log('verts', n0, '->', P.length, 'split', dup.size, 'hair verts', hv.size, 'tris', I.length / 3, 'joints', joints.length);
await doc.transform(draco({ method: 'edgebreaker', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14 })); await io.write(out, doc); console.log(out, fs.statSync(out).size);
