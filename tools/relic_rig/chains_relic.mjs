// chains.mjs (zap m1057): spring chains for a Mixamo-rigged GLB -- one per hair strand (material /hair/), a row down the cape (material /cape/).
// Run from a folder whose node_modules has @gltf-transform/{core,extensions} and draco3dgltf (the scratch 'gt' env). Usage: node chains.mjs in.glb out.glb
// Verify with chaincheck.mjs: rest pose unchanged, and NO non-chain vertex moves when every chain bone bends 45 deg.
// add spring chains to a Mixamo-rigged GLB: one per hair strand (material /hair/), a row down the cape (material /cape/).
// Only the hair and cape vertices are reweighted; every other vertex keeps exactly the weights it came with.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf';
import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const [inp, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(inp), root = doc.getRoot(), skin = root.listSkins()[0], IBMacc = skin.getInverseBindMatrices();
const byName = n => root.listNodes().find(x => x.getName() === n);
const M4 = a => new THREE.Matrix4().fromArray(a), V = a => new THREE.Vector3(...a);
const C = { hairLong: .16, hairRootBlend: .15, capeChains: 3, capeJoints: 5, capeRootBlend: .14, headFade: .04 };
const report = [];
// ---- helpers
function components(prim) {
  const P = prim.getAttribute('POSITION'), n = P.getCount(), pos = [], key = new Map(), weld = new Int32Array(n);
  for (let i = 0; i < n; i++) { const v = P.getElement(i, []); pos.push(V(v)); const k = v.map(x => Math.round(x * 1e4)).join(','); if (!key.has(k)) key.set(k, i); weld[i] = key.get(k); }
  const par = Int32Array.from({ length: n }, (_, i) => i), f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  const idx = prim.getIndices().getArray(); for (let t = 0; t < idx.length; t += 3) { const a = f(weld[idx[t]]), b = f(weld[idx[t + 1]]), c = f(weld[idx[t + 2]]); par[a] = b; par[f(b)] = c; }
  const comp = new Map(); for (let i = 0; i < n; i++) { const r = f(weld[i]); if (!comp.has(r)) comp.set(r, []); comp.get(r).push(i); }
  return { pos, comps: [...comp.values()] };
}
let joints = skin.listJoints().slice(), ibm = []; for (let i = 0; i < joints.length; i++) ibm.push(IBMacc.getElement(i, []));
function addChain(name, parentNode, pts) {     // pts: world rest positions, the last is the tip (a leaf)
  const made = []; let parent = parentNode, parentW = M4(parentNode.getWorldMatrix());
  const sc = new THREE.Vector3(); new THREE.Matrix4().copy(parentW).decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);     // the armature's 0.01 rides down
  for (let j = 0; j < pts.length; j++) {
    const d = (j < pts.length - 1 ? pts[j + 1].clone().sub(pts[j]) : pts[j].clone().sub(pts[j - 1])).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    const W = new THREE.Matrix4().compose(pts[j], q, sc), L = new THREE.Matrix4().copy(parentW).invert().multiply(W);
    const t = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(); L.decompose(t, r, s);
    const node = doc.createNode(name + '_' + j).setTranslation(t.toArray()).setRotation(r.toArray()).setScale([1, 1, 1]); parent.addChild(node);
    joints.push(node); ibm.push(new THREE.Matrix4().copy(W).invert().toArray()); made.push(joints.length - 1);
    parent = node; parentW = W;
  }
  return made;     // joint indices
}
function setW(prim, i, list, keepOld) {     // list: [[joint, w]...] -> top 4, normalised
  const J = prim.getAttribute('JOINTS_0'), Wt = prim.getAttribute('WEIGHTS_0'); const acc = new Map();
  if (keepOld) { const j0 = J.getElement(i, []), w0 = Wt.getElement(i, []); for (let k = 0; k < 4; k++) if (w0[k] > 0) acc.set(j0[k], (acc.get(j0[k]) || 0) + w0[k] * keepOld); }
  for (const [j, w] of list) if (w > 0) acc.set(j, (acc.get(j) || 0) + w);
  const top = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, b) => a + b[1], 0) || 1;
  const jj = [0, 0, 0, 0], ww = [0, 0, 0, 0]; top.forEach(([j, w], k) => { jj[k] = j; ww[k] = w / sum; }); J.setElement(i, jj); Wt.setElement(i, ww);
}
const prims = root.listMeshes()[0].listPrimitives(), primOf = re => prims.find(p => re.test(p.getMaterial().getName()));
// ---- a vertex bound ONLY to a bone that never animates (ARP's `neutral_bone`) stays where it was while the body moves round it: the
// alien goblin's belt piece (59 verts) floated in front of him. It goes to the nearest BONE (segment parent joint -> child joint, owned
// by the parent) -- not the nearest vertex, which on him is his beard, so the buckle would have followed his head.
{ const SJ = skin.listJoints(), dead = new Set(SJ.map((j, i) => /neutral_bone/i.test(j.getName()) ? i : -1).filter(i => i >= 0));
  const segs = []; SJ.forEach((j, i) => { const pa = j.getParentNode && j.getParentNode(); const pi = pa ? SJ.indexOf(pa) : -1;
    if (pi >= 0 && !dead.has(pi) && /^mixamorig_/.test(pa.getName())) segs.push([pi, V(pa.getWorldTranslation()), V(j.getWorldTranslation())]); });
  const hipsJ = SJ.findIndex(j => j.getName() === 'mixamorig_Hips');
  const near = p => { let best = -1, bd = Infinity, bt = 0; for (const [pi, a, b] of segs) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1)));
    const d = a.clone().addScaledVector(ab, t).distanceToSquared(p); if (d < bd) { bd = d; best = pi; bt = t; } }
    // the top third of a thigh is the pelvis -- a belt piece there rides the HIPS, not one leg
    if (best >= 0 && /UpLeg$/.test(SJ[best].getName()) && bt < .33 && hipsJ >= 0) best = hipsJ; return best; };
  if (dead.size) for (const prim of prims) {
    for (const nm of ['JOINTS_0', 'WEIGHTS_0']) { const a = prim.getAttribute(nm), arr = nm === 'JOINTS_0' ? new Uint16Array(a.getCount() * 4) : new Float32Array(a.getCount() * 4);
      for (let i = 0; i < a.getCount(); i++) arr.set(a.getElement(i, []), i * 4); prim.setAttribute(nm, doc.createAccessor().setType('VEC4').setArray(arr).setBuffer(root.listBuffers()[0])); }
    const P = prim.getAttribute('POSITION'), J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0'), got = new Map();
    const isDead = i => { const j = J.getElement(i, []), w = W.getElement(i, []); let live = 0; for (let k = 0; k < 4; k++) if (w[k] > 0 && !dead.has(j[k])) live += w[k]; return live <= .001; };
    const put = (i, b) => { J.setElement(i, [b, 0, 0, 0]); W.setElement(i, [1, 0, 0, 0]); const nm = SJ[b].getName().replace('mixamorig_', ''); got.set(nm, (got.get(nm) || 0) + 1); };
    // a whole loose piece goes to ONE bone (the one nearest its centre), so it cannot tear; a stray vertex in a skinned piece goes on its own
    for (const c of components(prim).comps) { const d = c.filter(isDead); if (!d.length) continue;
      if (d.length === c.length) { const cen = c.reduce((a, i) => a.add(V(P.getElement(i, []))), new THREE.Vector3()).multiplyScalar(1 / c.length), b = near(cen); for (const i of c) put(i, b); }
      else for (const i of d) put(i, near(V(P.getElement(i, [])))); }
    if (got.size) report.push(prim.getMaterial().getName() + ': off neutral_bone onto the nearest bone -- ' + [...got].map(([k, v]) => k + ' ' + v).join(', '));
  }
}
// ---- HEAD WEIGHT BELOW THE NECK goes to the spine (zap m1059). The alien goblin's chin hangs over his chest, so the auto-rig's Head volume
// reached his belly (front of the belly 80-96% Head): it swelled when his head pitched forward in the run and sucked in when it tipped
// back in a jump. Below the Neck joint (faded over `headFade`), the Head share moves onto the spine, interpolated by height between the
// bones' mid-points (Hips, Spine, Spine1, Spine2). Rest pose is unchanged (any weights reproduce the bind pose).
{ const SJ = skin.listJoints(), jn = nm => SJ.findIndex(j => j.getName() === 'mixamorig_' + nm), head = jn('Head'), neck = SJ[jn('Neck')];
  const chain = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck'].map(jn);
  if (!process.env.KEEP_HEAD && head >= 0 && neck && chain.every(i => i >= 0)) {
    const ny = neck.getWorldTranslation()[1], ys = chain.map(i => SJ[i].getWorldTranslation()[1]), mids = [0, 1, 2, 3].map(k => (ys[k] + ys[k + 1]) / 2);
    const spineAt = y => { if (y <= mids[0]) return [[chain[0], 1]]; if (y >= mids[3]) return [[chain[3], 1]];
      let k = 0; while (y > mids[k + 1]) k++; const u = (y - mids[k]) / (mids[k + 1] - mids[k]); return [[chain[k], 1 - u], [chain[k + 1], u]]; };
    for (const prim of prims) { if (!/^(?!.*(hair|cape))/.test(prim.getMaterial().getName())) continue;
      const P = prim.getAttribute('POSITION'), J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0'); let moved = 0;
      for (let i = 0; i < P.getCount(); i++) { const y = P.getElement(i, [])[1], f = clamp01((ny - y) / C.headFade); if (f <= 0) continue;
        const j = J.getElement(i, []), w = W.getElement(i, []), k = j.findIndex((x, q) => x === head && w[q] > 0); if (k < 0) continue;
        const h = w[k] * f, list = []; for (let q = 0; q < 4; q++) if (w[q] > 0) list.push([j[q], q === k ? w[q] - h : w[q]]);
        for (const [b, u] of spineAt(y)) list.push([b, h * u]); setW(prim, i, list, 0); if (h > .05) moved++; }
      if (moved) report.push(prim.getMaterial().getName() + ': ' + moved + ' verts below the neck moved off Head onto the spine'); }
  }
}
// ---- HAIR
{ const prim = primOf(/hair/), head = byName('mixamorig_Head'), hc = V(head.getWorldTranslation()).add(new THREE.Vector3(0, .07, 0));
  const { pos, comps } = components(prim); let k = 0;
  // the JOINTS / WEIGHTS accessors may be shared or narrow -- make them float / uint16 copies of their own
  for (const nm of ['JOINTS_0', 'WEIGHTS_0']) { const a = prim.getAttribute(nm), arr = nm === 'JOINTS_0' ? new Uint16Array(a.getCount() * 4) : new Float32Array(a.getCount() * 4);
    for (let i = 0; i < a.getCount(); i++) arr.set(a.getElement(i, []), i * 4); prim.setAttribute(nm, doc.createAccessor().setType('VEC4').setArray(arr).setBuffer(root.listBuffers()[0])); }
  const headJ = joints.indexOf(head);
  for (const c of comps) {
    if (c.length < 12) continue;
    const cen = c.reduce((s, i) => s.add(pos[i]), new THREE.Vector3()).multiplyScalar(1 / c.length);
    let A = c[0]; for (const i of c) if (pos[i].distanceTo(cen) > pos[A].distanceTo(cen)) A = i; let Bv = c[0]; for (const i of c) if (pos[i].distanceTo(pos[A]) > pos[Bv].distanceTo(pos[A])) Bv = i;
    const rootV = pos[A].distanceTo(hc) < pos[Bv].distanceTo(hc) ? A : Bv, r0 = pos[rootV], L = Math.max(...c.map(i => pos[i].distanceTo(r0)));
    // the centre line: the mean of the strand's vertices in bands of distance from its root
    const NB = 8, bands = Array.from({ length: NB + 1 }, () => [new THREE.Vector3(), 0]);
    for (const i of c) { const b = Math.min(NB, Math.round(pos[i].distanceTo(r0) / L * NB)); bands[b][0].add(pos[i]); bands[b][1]++; }
    const line = bands.filter(b => b[1]).map(b => b[0].multiplyScalar(1 / b[1]));
    const at = f => { const x = f * (line.length - 1), i0 = Math.min(line.length - 2, Math.floor(x)); return line[i0].clone().lerp(line[i0 + 1], x - i0); };
    const segs = L >= C.hairLong ? 3 : 2, pts = []; for (let j = 0; j <= segs; j++) pts.push(at(j / segs));
    const jj = addChain('hair_' + k, head, pts);
    for (const i of c) { const t = Math.min(1, pos[i].distanceTo(r0) / L), x = t * segs, b = Math.min(segs - 1, Math.floor(x)), a = x - b;
      const list = [[jj[b], 1 - a]]; if (b + 1 < segs) list.push([jj[b + 1], a]); else list[0][1] = 1;
      const h = Math.max(0, 1 - t / C.hairRootBlend); for (const e of list) e[1] *= (1 - h); list.push([headJ, h]); setW(prim, i, list, 0); }
    report.push('hair_' + k + ': ' + c.length + ' verts, ' + L.toFixed(3) + ' m, ' + segs + ' bones'); k++;
  }
}
// ---- CAPE
{ const prim = primOf(/cape/), spine = byName('mixamorig_Spine2'); if (prim) {
  for (const nm of ['JOINTS_0', 'WEIGHTS_0']) { const a = prim.getAttribute(nm), arr = nm === 'JOINTS_0' ? new Uint16Array(a.getCount() * 4) : new Float32Array(a.getCount() * 4);
    for (let i = 0; i < a.getCount(); i++) arr.set(a.getElement(i, []), i * 4); prim.setAttribute(nm, doc.createAccessor().setType('VEC4').setArray(arr).setBuffer(root.listBuffers()[0])); }
  // only the LARGEST connected piece is cloth -- a stray island in the cape material (the goblin's 6-vert chip on his chest) keeps its own weights
  const { pos, comps } = components(prim), cloth = comps.reduce((a, b) => b.length > a.length ? b : a), n = pos.length, inCloth = new Uint8Array(n); for (const i of cloth) inCloth[i] = 1;
  for (const c of comps) if (c !== cloth) report.push('cape: left a ' + c.length + '-vert island on its own weights');
  const P0 = cloth.map(i => pos[i]);
  const xs = P0.map(p => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs), NC = C.capeChains, cx = Array.from({ length: NC }, (_, k) => x0 + (x1 - x0) * (k + .5) / NC), band = (x1 - x0) / NC * .75;
  const chains = [];
  for (let k = 0; k < NC; k++) {
    const col = P0.filter(p => Math.abs(p.x - cx[k]) < band); const top = Math.max(...col.map(p => p.y)), bot = Math.min(...col.map(p => p.y));
    const pts = []; for (let j = 0; j < C.capeJoints; j++) { const y = top - (top - bot) * j / (C.capeJoints - 1), near = col.filter(p => Math.abs(p.y - y) < (top - bot) / (C.capeJoints - 1) * .6);
      const m = near.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, near.length)); m.x = cx[k]; m.y = y; pts.push(m); }
    chains.push({ top, bot, jj: addChain('cape_' + k, spine, pts) }); report.push('cape_' + k + ': x ' + cx[k].toFixed(3) + ', ' + top.toFixed(3) + ' -> ' + bot.toFixed(3) + ' m, ' + (C.capeJoints - 1) + ' bones');
  }
  const segs = C.capeJoints - 1;
  for (let i = 0; i < n; i++) { if (!inCloth[i]) continue; const p = pos[i];
    // across: between the two nearest chains; down: along each chain's own length
    let ka = 0; while (ka < NC - 1 && p.x > cx[ka + 1]) ka++; const kb = Math.min(NC - 1, ka + 1), ax = kb === ka ? 0 : clamp01((p.x - cx[ka]) / (cx[kb] - cx[ka]));
    const list = []; let tAvg = 0;
    for (const [kk, wk] of [[ka, 1 - ax], [kb, ax]]) { if (wk <= 0) continue; const ch = chains[kk], t = clamp01((ch.top - p.y) / (ch.top - ch.bot)); tAvg += t * wk;
      const x = t * segs, b = Math.min(segs - 1, Math.floor(x)), a = x - b; if (b + 1 < segs) { list.push([ch.jj[b], wk * (1 - a)]); list.push([ch.jj[b + 1], wk * a]); } else list.push([ch.jj[b], wk]); }     // the last bone carries the hem
    const h = Math.max(0, 1 - tAvg / C.capeRootBlend); for (const e of list) e[1] *= (1 - h); setW(prim, i, list, h); }
} }
function clamp01(x) { return Math.max(0, Math.min(1, x)); }
// ---- hair and cape draw OPAQUE: BLEND (what an exporter writes for any texture with alpha) sorts against the background and loses
for (const m of root.listMaterials()) if (/hair|cape/.test(m.getName()) && m.getAlphaMode() === 'BLEND') { m.setAlphaMode('OPAQUE'); report.push(m.getName() + ': BLEND -> OPAQUE'); }
// ---- the skin: the new joints and their inverse binds
const buf = root.listBuffers()[0]; const ibmArr = new Float32Array(ibm.length * 16); ibm.forEach((m, i) => ibmArr.set(m, i * 16));
for (const j of skin.listJoints()) skin.removeJoint(j); for (const j of joints) skin.addJoint(j);
skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ibmArr).setBuffer(buf));
// write uncompressed (draco off for the rig file)
doc.getRoot().listExtensionsUsed().filter(e => e.extensionName === 'KHR_draco_mesh_compression').forEach(e => e.dispose());
await io.write(out, doc);
console.log(report.join('\n')); console.log('joints now', joints.length);
