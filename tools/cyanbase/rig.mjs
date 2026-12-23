// tools/cyanbase/rig.mjs in.glb out.glb -- CYAN / BASE from Colin's untouched models/cyan_bare.glb (cd tools; node cyanbase/rig.mjs ../models/cyan_bare.glb ../models/characters/cyan_base_game.glb)
//   - weapon_root_* / weapon_tip*: CYAN 03's hold in the hand's frame (the same rig), joints weighted to nothing; the game re-seats them.
//   - SOCKETS for the ultra suit (plain nodes, no weights), each under ONE bone, axes = the model's (+Z front, +Y up): socket_back, _ear_L/R, _shoulder_L/R, _forearm_L/R, _thigh_L/R, _shin_L/R.
//   - the paint: a plain dark sleeveless bodysuit (collar to mid-thigh) over the thin painted coverings, drawn from each texel's place on the BODY, so its edges are straight whatever the UVs do.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { draco } from '@gltf-transform/functions'; import draco3d from 'draco3dgltf'; import sharp from 'sharp';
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
const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), U = prim.getAttribute('TEXCOORD_0'), W = prim.getAttribute('WEIGHTS_0'), Jn = prim.getAttribute('JOINTS_0'), I = prim.getIndices().getArray(), n = P.getCount(), nm = J0.map(j => j.getName().replace('mixamorig_', ''));
const sock = (name, bone, p) => { const b = node('mixamorig_' + bone), L = M(b).invert().multiply(new THREE.Matrix4().setPosition(p)), t = V(), q = new THREE.Quaternion(), s = V(); L.decompose(t, q, s); b.addChild(doc.createNode(name).setTranslation(t.toArray()).setRotation(q.toArray()).setScale(s.toArray())); };
let zb = 0; for (let i = 0; i < n; i++) { const [x, y, z] = P.getElement(i, []); if (Math.abs(x) < .02 && Math.abs(y - .775) < .02) zb = Math.min(zb, z); }
sock('socket_back', 'Spine2', V(0, .775, zb));
for (const [S, L] of [['Left', 'L'], ['Right', 'R']]) { const s = S === 'Left' ? 1 : -1, at = (a, b, k) => pos(node('mixamorig_' + S + a)).lerp(pos(node('mixamorig_' + S + b)), k);
  sock('socket_ear_' + L, 'Head', V(.0865 * s, .898, .0005)); sock('socket_shoulder_' + L, S + 'Arm', at('Arm', 'ForeArm', 0)); sock('socket_forearm_' + L, S + 'ForeArm', at('ForeArm', 'Hand', .5));
  sock('socket_thigh_' + L, S + 'UpLeg', at('UpLeg', 'Leg', .5)); sock('socket_shin_' + L, S + 'Leg', at('Leg', 'Foot', .5)); }
// ---- the chest under the suit: two hard mesh corners softened (3 smoothing passes, faded at the edge of the area), so the cloth reads as cloth
{ const k = i => P.getElement(i, []).map(x => x.toFixed(5)).join(), g = new Map(), kk = []; for (let i = 0; i < n; i++) { kk[i] = k(i); if (!g.has(kk[i])) g.set(kk[i], { v: [], n: new Set(), p: P.getElement(i, []) }); g.get(kk[i]).v.push(i); }
  for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = kk[I[t + q]], b = kk[I[t + (q + 1) % 3]]; g.get(a).n.add(b); g.get(b).n.add(a); }
  for (let r = 0; r < 3; r++) { const nw = new Map(); for (const [a, o] of g) { const [x, y, z] = o.p, w = z > .04 && y > .70 && y < .79 ? .55 * Math.max(0, 1 - Math.hypot((Math.abs(x) - .038) / .03, (y - .748) / .03, (z - .075) / .04)) * 1.6 : 0; if (w <= 0) continue; const m = [0, 0, 0]; for (const b of o.n) g.get(b).p.forEach((q, i) => m[i] += q / o.n.size); nw.set(a, o.p.map((q, i) => q + (m[i] - q) * Math.min(.55, w))); } for (const [a, p] of nw) g.get(a).p = p; if (!r) console.log('chest vertices softened', nw.size); }
  for (const o of g.values()) for (const i of o.v) P.setElement(i, o.p); }
// ---- the bodysuit
const tex = root.listTextures()[0], im = sharp(Buffer.from(tex.getImage())), { data: px, info } = await im.removeAlpha().raw().toBuffer({ resolveWithObject: true }), TS = info.width, src = Buffer.from(px), done = new Uint8Array(TS * TS);
const idx = re => nm.map((x, i) => re.test(x) ? i : -1).filter(i => i >= 0), sum = (i, set) => { const w = W.getElement(i, []), j = Jn.getElement(i, []); return w.reduce((a, b, k) => a + (set.includes(j[k]) ? b : 0), 0); };
const armJ = idx(/Arm$|Hand/), arm = Array.from({ length: n }, (_, i) => sum(i, armJ));
// the head's own shells (hair, ear pieces) are never painted: only the body's welded piece
const key = new Map(), id = [], pa = [], find = x => pa[x] === x ? x : pa[x] = find(pa[x]); for (let i = 0; i < n; i++) { const k = P.getElement(i, []).map(x => x.toFixed(5)).join(); if (!key.has(k)) { key.set(k, pa.length); pa.push(pa.length); } id[i] = key.get(k); }
for (let t = 0; t < I.length; t += 3) { pa[find(id[I[t]])] = find(id[I[t + 1]]); pa[find(id[I[t + 1]])] = find(id[I[t + 2]]); } const low = Array.from({ length: n }, (_, i) => i).reduce((a, i) => P.getElement(i, [])[1] < P.getElement(a, [])[1] ? i : a, 0), body = i => find(id[i]) === find(id[low]);
// the atlas packs its pieces edge to edge: the body's pieces are pulled in 2.5 px at their UV borders, so the suit has a gutter and no skin bleeds along a seam (nor in the smaller mips)
{ const ed = new Map(); for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = I[t + q], b = I[t + (q + 1) % 3], k = a < b ? a + '_' + b : b + '_' + a; ed.set(k, (ed.get(k) || []).concat(I[t + (q + 2) % 3])); }
  const mv = new Map(); for (const [k, o] of ed) if (o.length === 1) { const [a, b] = k.split('_').map(Number), A = U.getElement(a, []), B = U.getElement(b, []), C = U.getElement(o[0], []); let nx = -(B[1] - A[1]), ny = B[0] - A[0]; const l = Math.hypot(nx, ny) || 1, s = nx * (C[0] - A[0]) + ny * (C[1] - A[1]) < 0 ? -1 : 1; for (const v of [a, b]) { const m = mv.get(v) || [0, 0]; m[0] += nx / l * s; m[1] += ny / l * s; mv.set(v, m); } }
  for (const [v, m] of mv) { if (!body(v) || P.getElement(v, [])[1] > .835) continue; const l = Math.hypot(...m); if (l < .3) continue; const e = U.getElement(v, []); U.setElement(v, [e[0] + m[0] / l * 2.5 / TS, e[1] + m[1] / l * 2.5 / TS]); } }
const gd = new Float32Array(TS * TS).fill(1e9);
const sst = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, line = (d, w) => 1 - sst(w * .6, w * 1.3, Math.abs(d)), E = .0007, HEM = .455, COL = .827;
function paint(o, p, nr, a) { const [x, y, z] = p, ax = Math.abs(x), hem = y - (HEM + (ax - .075) * .25), col = COL - y + z * .15, armE = (.42 - a) * .06, d = Math.min(hem, col, armE); if (d < -E) return;   // d: how far inside the suit's edge
  const k = sst(-E, E, d), li = .82 + .22 * Math.max(0, nr[1] * .5 + nr[2] * .45) + .1 * nr[1]; let c = [60, 57, 73].map(v => v * li);
  const mix = (t, q) => { c = c.map((v, i) => v + (t[i] - v) * q); };
  if (hem < .016 || col < .011 || armE < .006) mix([27, 25, 34], .85);                                             // the bound edges: darker
  const seam = Math.max(line(ax - (.034 + .010 * Math.sin((y - .655) * 22)), .0011) * (y > .60 && y < .80 ? 1 : 0), line(y - .655 - ax * .1, .0011) * (ax < .09 && a < .1 ? 1 : 0)); mix([20, 18, 26], seam * .85);
  mix([214, 46, 128], line(hem - .0165, .0011) * .9);                                                              // one thin pink line round each leg
  for (let i = 0; i < 3; i++) px[o + i] = Math.round(src[o + i] + (c[i] - src[o + i]) * k); }
for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]]; if (!body(v[0])) continue; const uv = v.map(i => U.getElement(i, []).map(q => q * TS)), pp = v.map(i => P.getElement(i, [])), nn = v.map(i => N.getElement(i, [])), [A, B, C] = uv;
  const D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(D) < 1e-9) continue; const xs = uv.map(q => q[0]), ys = uv.map(q => q[1]), PADP = 8;
  for (let y = Math.max(0, Math.floor(Math.min(...ys)) - PADP); y <= Math.min(TS - 1, Math.max(...ys) + PADP); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs)) - PADP); x <= Math.min(TS - 1, Math.max(...xs) + PADP); x++) {
    const X = x + .5, Y = y + .5, b = ((X - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Y - A[1])) / D, c = ((B[0] - A[0]) * (Y - A[1]) - (X - A[0]) * (B[1] - A[1])) / D, a = 1 - b - c, inside = a >= -1e-4 && b >= -1e-4 && c >= -1e-4, q = y * TS + x;
    if (!inside) { const cl = [Math.max(0, a), Math.max(0, b), Math.max(0, c)], s = cl[0] + cl[1] + cl[2], ex = [0, 1].map(m => (cl[0] * A[m] + cl[1] * B[m] + cl[2] * C[m]) / s), dd = Math.hypot(ex[0] - X, ex[1] - Y); if (dd > PADP || done[q] === 2 || dd >= gd[q]) continue; gd[q] = dd; done[q] = 1; for (let m = 0; m < 3; m++) px[q * 3 + m] = src[q * 3 + m]; const w = cl.map(r => r / s); put(q, w); continue; }   // the gutter: only where nothing else painted
    if (done[q] === 2) continue; if (done[q] === 1) for (let m = 0; m < 3; m++) px[q * 3 + m] = src[q * 3 + m]; done[q] = 2; put(q, [a, b, c]); }
  function put(q, w) { const f = A => [0, 1, 2].map(m => w[0] * A[0][m] + w[1] * A[1][m] + w[2] * A[2][m]); paint(q * 3, f(pp), f(nn), w[0] * arm[v[0]] + w[1] * arm[v[1]] + w[2] * arm[v[2]]); } }
tex.setImage(await sharp(px, { raw: { width: TS, height: TS, channels: 3 } }).webp({ quality: 88 }).toBuffer()).setMimeType('image/webp').setName('cyan_base');
await doc.transform(draco({ method: 'edgebreaker', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeGeneric: 12 }));
await io.write(out, doc); console.log('joints', skin.listJoints().length, 'verts', n, 'tris', I.length / 3, 'back z', zb.toFixed(4));
