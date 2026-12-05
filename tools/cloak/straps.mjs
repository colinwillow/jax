// usage: node straps.mjs in.glb [body .095] [near .09]  (after layer.mjs + cloakscan.mjs, in the same folder)
// strap / buckle verts that RIDE the cloak: not cloak, within `near` (9 cm used) of the cloak sheet, below the chest, and well off the torso + leg bones (arms ignored:
// in T-pose the hands hang next to the cloak's flanks; in game the arms hang inside it). Writes ride.json (vert list) + cat2.json (paint).
import fs from 'fs'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(process.argv[2]), root = doc.getRoot(), J = root.listSkins()[0].listJoints(), prim = root.listMeshes()[0].listPrimitives()[0], P = prim.getAttribute('POSITION');
const L = JSON.parse(fs.readFileSync('layer.json')), cloak = JSON.parse(fs.readFileSync('cloak.json')), n = L.outer.length, V = i => P.getElement(i, []);
const C = { near: +(process.argv[4] || .06), yMax: .74, body: +(process.argv[3] || .075) };
const wt = nm => { const m = J.find(x => x.getName() === 'mixamorig_' + nm).getWorldMatrix(); return [m[12], m[13], m[14]]; };
const SEG = [['Hips', 'Spine'], ['Spine', 'Spine1'], ['Spine1', 'Spine2'], ['Hips', 'LeftUpLeg'], ['Hips', 'RightUpLeg'], ['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['LeftLeg', 'LeftFoot'], ['RightLeg', 'RightFoot']].map(([a, b]) => [wt(a), wt(b)]);
const segD = p => { let bd = 1e9; for (const [a, b] of SEG) { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], u = Math.max(0, Math.min(1, (ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
  bd = Math.min(bd, Math.hypot(ap[0] - ab[0] * u, ap[1] - ab[1] * u, ap[2] - ab[2] * u)); } return bd; };
const JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), armW = i => { const j = JA.getElement(i, []), w = WA.getElement(i, []); let b = 0; for (let k = 1; k < 4; k++) if (w[k] > w[b]) b = k; return /(Arm|Shoulder|Neck|Head)$/.test(J[j[b]].getName()); };
const HJ = J.filter(j => /(Hand|Thumb\d|Index\d|Middle\d|Ring\d|Pinky\d)$/.test(j.getName())).map(j => { const m = j.getWorldMatrix(); return [m[12], m[13], m[14]]; }), nearHand = p => HJ.some(h => Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]) < .035);
const zc = wt('Spine1')[2], ang = p => Math.abs(Math.atan2(p[0], -(p[2] - zc)) * 57.3);
const isC = new Uint8Array(n); for (const i of cloak) isC[i] = 1; const CP = cloak.map(V);
const ride = [], cat = new Array(n).fill(0); for (const i of cloak) cat[i] = 1;
for (let i = 0; i < n; i++) { if (isC[i] || armW(i)) continue; const p = V(i); if (p[1] > C.yMax || nearHand(p) || ang(p) > 120) continue; let bd = 1e9; for (const q of CP) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < bd) bd = d; }
  if (Math.sqrt(bd) < C.near && segD(p) > (p[1] < .5 ? .075 : C.body)) { ride.push(i); cat[i] = 4; } }
console.log('ride verts', ride.length);

fs.writeFileSync('ride.json', JSON.stringify(ride)); fs.writeFileSync('cat2.json', JSON.stringify(cat));
