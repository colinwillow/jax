// tools/cloak/panel_rig.mjs (HAVOC's loincloth; from tails_rig.mjs, RODEO's hip sash): panels that are PART of the body mesh -- CUT=y (env) splits the mesh
// below that height (triangles touching a vertex at / above it are ignored), so a panel hanging from the belt is its own island; its top BLEND (env, a fraction
// of its height) keeps a share of its original weights fading into the chain, so the seam at the belt never opens.
// tails_rig.mjs (RODEO's hip sash): ADD a dynamic joint chain to each separate cloth ISLAND of a Mixamo-rigged GLB (a tail / panel hanging off the
// body as its own mesh island) and reweight ONLY that island's vertices down its chain; every other vertex keeps its exact weights. Draco out.
//   node tails_rig.mjs in.glb out.glb parentBone name:islandIdx[,name:islandIdx...] [joints]
// islandIdx = the island's rank by triangle count (position-welded connected components, as the islands scan prints them). Each chain: <name>_0 .. <name>_<n-1>
// under parentBone, through the island's centroids at even heights from its top (97th pct) to its hem (3rd pct). A vertex's weight: the two joints around its
// height, linear (the root joint carries the knot -- the game turns it only part way, chainTune.rootTurn).
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { draco } from '@gltf-transform/functions'; import draco3d from 'draco3dgltf';
import * as THREE from '../../vendor/three.module.min.js';
const [inp, out, parentName, spec, nj = '5'] = process.argv.slice(2), NJ = +nj;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(inp), root = doc.getRoot(), skin = root.listSkins()[0], IBMacc = skin.getInverseBindMatrices(), prim = root.listMeshes()[0].listPrimitives()[0];
const P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), I = prim.getIndices().getArray(), n = P.getCount();
// the islands (position-welded)
const par = new Int32Array(n), rep = new Map(); for (let i = 0; i < n; i++) { const k = P.getElement(i, []).map(x => Math.round(x * 1e4)).join(','); if (!rep.has(k)) rep.set(k, i); par[i] = rep.get(k); }
const CUT = process.env.CUT ? +process.env.CUT : Infinity, BLEND = +(process.env.BLEND || 0), Y = i => P.getElement(i, [])[1], low = t => Y(I[t]) < CUT && Y(I[t + 1]) < CUT && Y(I[t + 2]) < CUT;
const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }; for (let t = 0; t < I.length; t += 3) { if (!low(t)) continue; const a = f(I[t]), b = f(I[t + 1]), c = f(I[t + 2]); par[a] = c; par[b] = c; }
const isl = new Map(); for (let t = 0; t < I.length; t += 3) { if (!low(t)) continue; const r = f(I[t]); isl.set(r, (isl.get(r) || 0) + 1); } const order = [...isl.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
// skin attributes as plain arrays (the decoded ones may be normalized ints): widen to uint16 / float32
const jarr = new Uint16Array(n * 4), warr = new Float32Array(n * 4); for (let i = 0; i < n; i++) { jarr.set(JA.getElement(i, []), i * 4); warr.set(WA.getElement(i, []), i * 4); }
const joints = skin.listJoints().slice(), ibm = joints.map((_, i) => IBMacc.getElement(i, [])), parentNode = root.listNodes().find(x => x.getName() === parentName);
if (!parentNode) throw new Error('no parent ' + parentName);
function addChain(name, pts) { const made = []; let parent = parentNode, parentW = new THREE.Matrix4().fromArray(parentNode.getWorldMatrix()); const sc = new THREE.Vector3(); parentW.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
  for (let j = 0; j < pts.length; j++) { const d = (j < pts.length - 1 ? pts[j + 1].clone().sub(pts[j]) : pts[j].clone().sub(pts[j - 1])).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    const W = new THREE.Matrix4().compose(pts[j], q, sc), L = parentW.clone().invert().multiply(W), t = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(); L.decompose(t, r, s);
    const node = doc.createNode(name + '_' + j).setTranslation(t.toArray()).setRotation(r.toArray()).setScale([1, 1, 1]); parent.addChild(node); joints.push(node); ibm.push(W.clone().invert().toArray()); made.push(joints.length - 1); parent = node; parentW = W; }
  return made; }
const MW = new THREE.Matrix4();   /* the vertices are already in the skeleton's bind space (the inverse binds map them straight to each bone; the mesh node's own matrix is not part of it) */
if (spec === 'list') { order.slice(0, 16).forEach((r, k) => { const vs = []; for (let i = 0; i < n; i++) if (f(i) === r && Y(i) < CUT) vs.push(i); const p = vs.map(i => P.getElement(i, [])), mn = [0, 1, 2].map(a => Math.min(...p.map(q => q[a])).toFixed(2)), mx = [0, 1, 2].map(a => Math.max(...p.map(q => q[a])).toFixed(2)); console.log(k, 'tris', isl.get(r), 'verts', vs.length, 'min', mn.join(','), 'max', mx.join(',')); }); process.exit(0); }
for (const part of spec.split(',')) { const [name, ix] = part.split(':'), r = order[+ix]; const vs = []; for (let i = 0; i < n; i++) if (f(i) === r && Y(i) < CUT) vs.push(i);
  const wp = vs.map(i => new THREE.Vector3(...P.getElement(i, [])).applyMatrix4(MW)), ys = wp.map(p => p.y).sort((a, b) => a - b), top = ys[Math.floor(ys.length * .97)], bot = ys[Math.floor(ys.length * .03)], pts = [];
  for (let j = 0; j < NJ; j++) { const y = top - (top - bot) * j / (NJ - 1), h = (top - bot) / (NJ - 1) * .6, nb = wp.filter(p => Math.abs(p.y - y) < h); const m = nb.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, nb.length)); m.y = y; pts.push(m); }
  const jj = addChain(name, pts), segs = NJ - 1;
  vs.forEach((i, k) => { const t = Math.max(0, Math.min(1, (top - wp[k].y) / (top - bot))), x = t * segs, b = Math.min(segs - 1, Math.floor(x)), fr = x - b, a = BLEND > 0 ? Math.min(1, t / BLEND) : 1;
    if (a >= 1) { jarr.set([jj[b], jj[b + 1], 0, 0], i * 4); warr.set([1 - fr, fr, 0, 0], i * 4); return; }
    const o = [0, 1, 2, 3].map(q => [jarr[i * 4 + q], warr[i * 4 + q]]).sort((u, v) => v[1] - u[1]), os = o[0][1] + o[1][1] || 1;   /* the top band: its own two strongest weights fading out, the chain fading in */
    jarr.set([o[0][0], o[1][0], jj[b], jj[b + 1]], i * 4); warr.set([o[0][1] / os * (1 - a), o[1][1] / os * (1 - a), (1 - fr) * a, fr * a], i * 4); });
  console.log(name, 'island', ix, 'verts', vs.length, 'y', top.toFixed(3), '->', bot.toFixed(3), 'joints', NJ); }
// write back: the joint list + inverse binds + the widened skin attributes
for (const j of skin.listJoints()) skin.removeJoint(j); for (const j of joints) skin.addJoint(j);
IBMacc.setArray(new Float32Array(ibm.flat())).setType('MAT4');
JA.setArray(jarr).setType('VEC4').setNormalized(false); WA.setArray(warr).setType('VEC4').setNormalized(false);
await doc.transform(draco({ method: 'edgebreaker' })); await io.write(out, doc); console.log('wrote', out, 'joints', joints.length);
