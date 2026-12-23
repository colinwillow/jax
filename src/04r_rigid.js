// ---------------------------------------------------------------- RIGID BATCH: one draw for a thing made of many moving parts
// A walker is 19 meshes (a body, six legs of three), a hive beacon about 60 (rings, arms, petals, clamps): each part was its own draw, on screen AND in
// the shadow pass. A hive fight stood at 350 draws. Here the parts of one object that share a material become ONE SkinnedMesh whose bones ARE those parts:
// they stay where they are in the tree, everything that turns, hides or repaints them works as before, and the picture is the same.
//  * a part is in the batch while it is shown and wears the batch's material; a part that is repainted (a flash, a wreck) draws itself meanwhile
//  * the parts stay visible on no render layer (the hub merge's convention, 05d): a death that throws the parts finds them as they were
//  * the bone texture is only sent when something moved, and its memory goes when the object leaves the scene
//  * THE MARK: the weights are 1, -1, 1 of the same bone (= the same pose). skinWeight.y < 0 tells the shader passes that read a vertex before its bone
//    (the accent marks 03c, the warp 03b, the bevel in look.js) to use the part's own place: the hive's painted marks moved without it
// Perf PERFORMANCE: RIGID BATCH ON / OFF (jax.rigid), live.
const RIG = { on: (() => { try { return localStorage.getItem('jax.rigid') !== '0'; } catch (e) { return true; } })(), list: [], geo: new Map(), saved: 0, parts: 0, own: 0, sent: 0, err: 0 };
const _rjM = new THREE.Matrix4(), _rjV = new THREE.Vector3(), _rjS = new THREE.Vector3(), _rjQ = new THREE.Quaternion(), _rjB = new THREE.Sphere();
const rgUse = m => m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && !m.isBatchedMesh && !m.morphTargetInfluences && m.material && !Array.isArray(m.material) && !m.material.transparent && !m.material.isShaderMaterial
  && m.geometry && m.geometry.attributes.position && !m.geometry.attributes.position.isInterleavedBufferAttribute && m.geometry.drawRange.count === Infinity && !m.renderOrder && m.layers.mask === 1 && !m.customDepthMaterial && !m.userData.noRigid && !m.userData.rg
  && m.onBeforeRender === THREE.Object3D.prototype.onBeforeRender;
/* the parts' geometry in one: each part's own shape with its own SCALE baked in (the bone then only turns and moves, so the normals stay right), its bone's number, a mirrored part's triangles turned over.
   key: every object with this key has the same parts (walkers): one geometry for all of them; without it the geometry is this object's own and goes with it */
function rgGeo(L, sc, flip, key) { const K = key ? key + L.map((m, i) => m.name + ',' + sc[i].toArray().map(v => v.toFixed(4)).join() + (flip[i] ? 'f' : '')).join('|') : null; let g = K && RIG.geo.get(K); if (g) return g;
  const AN = Object.keys(L[0].geometry.attributes); let n = 0, ni = 0; for (const m of L) { const c = m.geometry.attributes.position.count; n += c; ni += m.geometry.index ? m.geometry.index.count : c; }
  g = new THREE.BufferGeometry(); const out = {}; for (const k of AN) { const s = L[0].geometry.attributes[k].itemSize; out[k] = new Float32Array(n * s); g.setAttribute(k, new THREE.BufferAttribute(out[k], s)); }
  const si = new Uint8Array(n * 4), sw = new Int8Array(n * 4), ix = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, q = 0;
  L.forEach((m, b) => { const A = m.geometry.attributes, c = A.position.count, S = sc[b], I = m.geometry.index;
    for (const k of AN) { const a = A[k], s = a.itemSize, D = out[k]; for (let i = 0; i < c; i++) for (let j = 0; j < s; j++) D[(o + i) * s + j] = a.getComponent(i, j); }
    const P = out.position, N = out.normal; for (let i = o; i < o + c; i++) { P[i * 3] *= S.x; P[i * 3 + 1] *= S.y; P[i * 3 + 2] *= S.z; if (N) { const x = N[i * 3] / S.x, y = N[i * 3 + 1] / S.y, z = N[i * 3 + 2] / S.z, l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; } si[i * 4] = si[i * 4 + 1] = si[i * 4 + 2] = b; sw[i * 4] = sw[i * 4 + 2] = 127; sw[i * 4 + 1] = -127; }
    const t = I ? I.count : c, at = i => o + (I ? I.getX(i) : i); for (let i = 0; i < t; i += 3) { ix[q] = at(i); ix[q + 1] = at(i + (flip[b] ? 2 : 1)); ix[q + 2] = at(i + (flip[b] ? 1 : 2)); q += 3; } o += c; });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  if (K) RIG.geo.set(K, g); else g.userData.own = 1; return g; }
/* root: the object; parts: its meshes (default: every one under it that can go in). One batch per material + shadow setting + attribute set with 2 or more parts */
function rigidBatch(root, parts, key) { if (typeof THREE.SkinnedMesh !== 'function') return []; const L = parts ? parts.filter(rgUse) : (() => { const a = []; root.traverse(o => { if (rgUse(o)) a.push(o); }); return a; })(), by = new Map(), made = []; root.updateWorldMatrix(true, true);
  for (const m of L) { const k = m.material.uuid + (m.castShadow ? 's' : '') + (m.receiveShadow ? 'r' : '') + (m.frustumCulled ? '' : 'n') + Object.entries(m.geometry.attributes).map(([n, a]) => n + a.itemSize).sort().join(); let G = by.get(k); if (!G) by.set(k, G = []); G.push(m); }
  for (const G of by.values()) for (let a = 0; a < G.length; a += 250) { const P = G.slice(a, a + 250); if (P.length < 2) continue; try { made.push(rgMake(root, P, key)); } catch (e) { if (RIG.err++ < 3) console.warn('rigid batch', e); } }
  if (made.length) { root.userData.rg = (root.userData.rg || []).concat(made); for (const B of made) RIG.list.push(B); } return made; }
function rgMake(root, P, key) { const sc = [], flip = [], up = new THREE.Matrix4().copy(root.matrixWorld).invert(), R = new THREE.Sphere(), rs = root.matrixWorld.getMaxScaleOnAxis() || 1; R.makeEmpty();
  for (const m of P) { m.matrixWorld.decompose(_rjV, _rjQ, _rjS); const f = m.matrixWorld.determinant() < 0; for (const k of 'xyz') if (Math.abs(_rjS[k]) < 1e-5) _rjS[k] = 1e-5; sc.push(_rjS.clone().divideScalar(rs)); flip.push(f !== (root.matrixWorld.determinant() < 0));
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); R.union(_rjB.copy(m.geometry.boundingSphere).applyMatrix4(_rjM.multiplyMatrices(up, m.matrixWorld))); }
  const M = new THREE.SkinnedMesh(rgGeo(P, sc, flip, key), P[0].material), inv = sc.map(s => new THREE.Matrix4().makeScale(1 / s.x, 1 / s.y, 1 / s.z)), sk = new THREE.Skeleton(P, inv);
  M.name = 'rigid batch'; M.castShadow = P[0].castShadow; M.receiveShadow = P[0].receiveShadow; M.frustumCulled = P[0].frustumCulled; M.userData.noRigid = 1; M.userData._by = root.userData._by || ''; M.raycast = () => {};
  M.bind(sk, new THREE.Matrix4()); M.boundingSphere = R; R.radius *= 1.5; /* the parts swing: room for it */
  const B = { M, P, sk, inv, root, on: P.map(() => 0), dead: false, first: true }; sk.update = () => rgBones(B); for (const m of P) m.userData.rg = 1;
  root.add(M); root.children.pop(); root.children.unshift(M); return B; }
/* called by the renderer for a batch it draws: the parts' places, sent only when one moved */
function rgBones(B) { const D = B.sk.boneMatrices, P = B.P; let ch = B.first; if (B.dead) { B.dead = false; RIG.list.push(B); ch = true; } B.first = false;
  for (let i = 0; i < P.length; i++) { const o = i * 16; if (!B.on[i]) { if (D[o + 15] !== 0) { for (let j = 0; j < 16; j++) D[o + j] = 0; ch = true; } continue; }
    const e = _rjM.multiplyMatrices(P[i].matrixWorld, B.inv[i]).elements; for (let j = 0; j < 16; j++) { const v = Math.fround(e[j]); if (D[o + j] !== v) { D[o + j] = v; ch = true; } } }
  if (ch && B.sk.boneTexture) { B.sk.boneTexture.needsUpdate = true; RIG.sent++; } }
/* once a frame before the picture (10 lookRender): who is in, who draws itself */
function rigTick() { RIG.own = RIG.parts = RIG.saved = 0; for (let n = RIG.list.length - 1; n >= 0; n--) { const B = RIG.list[n], P = B.P, M = B.M; let r = B.root; while (r.parent) r = r.parent;
    if (r !== scene || M.parent !== B.root) { B.dead = true; RIG.list.splice(n, 1); if (B.sk.boneTexture) { B.sk.boneTexture.dispose(); B.sk.boneTexture = null; } for (const m of P) if (!m.layers.mask) m.layers.mask = 1; if (M.geometry.userData.own) M.geometry.dispose(); continue; }
    let mat = null, k = 0; if (RIG.on) for (let i = 0; i < P.length; i++) { const m = P[i]; let v = m.visible; for (let q = m.parent; v && q && q !== B.root; q = q.parent) v = q.visible; if (v && q0(m, B.root)) { if (!mat && !m.material.transparent) mat = m.material; v = m.material === mat; } else v = false; B.on[i] = v ? 1 : 0; if (v) k++; }
    if (k < 2) { k = 0; B.on.fill(0); } for (let i = 0; i < P.length; i++) { const y = P[i].layers; if (B.on[i]) { if (y.mask) y.mask = 0; } else if (!y.mask) y.mask = 1; } M.visible = k > 0; if (mat && M.material !== mat) M.material = mat; if (k) { RIG.saved += k - 1; RIG.parts += k; } RIG.own += P.length - k; } }
const q0 = (m, root) => { for (let q = m; q; q = q.parent) if (q === root) return true; return false; };   /* (a part taken off its object draws itself) */
/* (debug) JAX.rigid.check(): every part's points + normals through the batch against the part's own matrix: { batches, parts, pts, worst (m), nworst } */
function rigCheck() { const r = { batches: 0, parts: 0, pts: 0, worst: 0, nworst: 0, own: RIG.own, saved: RIG.saved }, v = new THREE.Vector3(), w = new THREE.Vector3(), M3 = new THREE.Matrix3(), up = new THREE.Matrix4(); scene.updateMatrixWorld(true); rigTick();
  for (const B of RIG.list) { rgBones(B); r.batches++; const G = B.M.geometry.attributes; let o = 0; B.P.forEach((m, b) => { const A = m.geometry.attributes, c = A.position.count; if (B.on[b]) { r.parts++; up.fromArray(B.sk.boneMatrices, b * 16); M3.getNormalMatrix(m.matrixWorld); for (let i = 0; i < c; i += Math.max(1, c >> 4)) { r.pts++; v.fromBufferAttribute(A.position, i).applyMatrix4(m.matrixWorld); w.fromBufferAttribute(G.position, o + i).applyMatrix4(up); r.worst = Math.max(r.worst, v.distanceTo(w));
      if (A.normal) { v.fromBufferAttribute(A.normal, i).applyMatrix3(M3).normalize(); w.fromBufferAttribute(G.normal, o + i).transformDirection(up); r.nworst = Math.max(r.nworst, v.distanceTo(w)); } } } o += c; }); } return r; }
setTimeout(() => { if (window.JAX) window.JAX.rigid = { R: RIG, batch: rigidBatch, tick: rigTick, check: rigCheck }; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RIGID BATCH ' + (RIG.on ? 'ON (walkers + hives in one draw a material; ' + RIG.list.length + ' batches save ' + RIG.saved + ' draws)' : 'OFF (every part its own draw)'); l(); setInterval(() => { if (b.isConnected && b.offsetParent) l(); }, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIG.on = !RIG.on; try { localStorage.setItem('jax.rigid', RIG.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
