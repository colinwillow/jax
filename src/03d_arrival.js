// ---------------------------------------------------------------- THE ARRIVAL PIECE (build 563, his: "this piece I made in ROBITS was part of a level -- a
// platform ring... an animated part of the level with a couple of joints, constantly moving. It's pretty big and it's a platform. We made it out of GRID
// SHEETS so it deformed. Have it FLOATING IN THE AIR above the area right when you come into the level, pushed back a little").
// models/environment/platform_02.glb (skinned, clip 'level_move', 6 joints) floats over the arrival, set back up the view from the spawn, as a landmark.
// The look is ROBITS' deform asset (tools/ref/robits_ring): a QUAD wireframe (each quad's diagonal dropped) over a dark translucent fill, cyan -> magenta
// with displacement. It is CPU-SKINNED every frame (2,840 verts: one pass drives the look, the ripple and the collider -- ROBITS kept animated assets
// unmerged for the same reason), then every vertex rides a spring along its normal: shots, blasts, slams, landings and melee (the 03b warp feeds: wsBlast /
// wsWake) kick it and ring across it. WALKABLE: a heightfield of its up-facing triangles (cell ARR.cell m, rebuilt ARR.hz times a second) answers the
// player's box tests (07 overlaps) and groundUnder (03); standing on it she rides the surface under her feet.
// ring_platform.glb (ROBITS' walkable annulus, no clip) is on the switch too: perf panel LOOK, ARRIVAL PIECE PLATFORM / RING / OFF (jax.arrival).
// 2 draws (fill + wire), no textures.
const ARR = { mode: 'PLATFORM', modes: ['PLATFORM', 'RING', 'OFF'], files: { PLATFORM: 'platform_02', RING: 'ring_platform' }, W: { PLATFORM: 30, RING: 26 },
  up: 5, back: 66, side: -5, cell: .75, hz: 15, K: 30, damp: 4, amp: .9, cur: null, loading: null, hf: null, ms: 0 };
try { const m = localStorage.getItem('jax.arrival'); if (ARR.modes.includes(m)) ARR.mode = m; } catch (e) {}
const _arV = new THREE.Vector3(), _arM = new THREE.Matrix4();
function arrSet(m) { if (!ARR.modes.includes(m)) return; ARR.mode = m; try { localStorage.setItem('jax.arrival', m); } catch (e) {} arrDrop(); if (arrSet.lbl) arrSet.lbl(); }
function arrDrop() { const A = ARR.cur; if (!A) return; scene.remove(A.fill, A.wire, A.holder); A.fill.geometry.dispose(); A.wire.geometry.dispose(); ARR.cur = null; ARR.hf = null; }
function arrLoad(mode) { if (ARR.loading === mode) return; ARR.loading = mode;
  gltfLoader.load('./models/environment/' + ARR.files[mode] + '.glb?v=' + BUILD, g => { ARR.loading = null; if (ARR.mode !== mode || ARR.cur) return; arrMake(g, mode); }, undefined, e => { ARR.loading = null; console.warn('arrival piece', e); }); }
function arrMake(g, mode) {
  let sm = null; g.scene.traverse(o => { if (!sm && o.isMesh) sm = o; }); if (!sm) return;
  const holder = new THREE.Group(); holder.add(g.scene); holder.visible = true; sm.visible = false; sm.frustumCulled = false; scene.add(holder);   /* the bones live here; the source mesh never draws */
  const geo = sm.geometry, BP = geo.attributes.position, n = BP.count, idx = geo.index ? geo.index.array : Array.from({ length: n }, (_, i) => i);
  const mixer = new THREE.AnimationMixer(g.scene), clip = g.animations.find(c => c.name === 'level_move') || null; if (clip) mixer.clipAction(clip).play();
  const A = { mode, holder, sm, mixer, n, idx, W: new Float32Array(n * 3), Wp: new Float32Array(n * 3), N: new Float32Array(n * 3), d: new Float32Array(n), vd: new Float32Array(n), shocks: [], hfT: 0, t: 0 };
  // size + place: skin once at rest, measure, scale to a landmark, float it over the arrival, set back up the view (she arrives facing +Z)
  g.scene.updateMatrixWorld(true); arrSkin(A); let x0 = 1e9, x1 = -1e9, y0 = 1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i++) { const x = A.W[i * 3], y = A.W[i * 3 + 1], z = A.W[i * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const s = ARR.W[mode] / Math.max(.01, x1 - x0, z1 - z0); g.scene.scale.multiplyScalar(s);
  holder.position.set(SLICE.spawn[0] + ARR.side - (x0 + x1) / 2 * s, ARR.up - y0 * s, SLICE.spawn[2] + ARR.back - (z0 + z1) / 2 * s);
  g.scene.updateMatrixWorld(true); holder.updateMatrixWorld(true); arrSkin(A); A.Wp.set(A.W);
  // the display: one position buffer (skinned + the ripple) shared by the fill and the quad wire
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), col = new THREE.BufferAttribute(new Float32Array(n * 3), 3); pos.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', pos); fg.setIndex(Array.from(idx));
  A.fill = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0x0b0920, transparent: true, opacity: .62, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3, fog: false }));   /* a landmark: it reads through the haze */
  // the QUAD wire: every edge but a quad's diagonal (an edge shared by two coplanar triangles that is the longest side of both)
  const tri = idx.length / 3, nrm = new Float32Array(tri * 3), E = new Map(), P3 = i => [A.W[i * 3], A.W[i * 3 + 1], A.W[i * 3 + 2]], L2 = (a, b) => { const p = P3(a), q = P3(b); return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; };
  for (let t = 0; t < tri; t++) { const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], p = P3(a), q = P3(b), r = P3(c), ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nrm[t * 3] = nx / l; nrm[t * 3 + 1] = ny / l; nrm[t * 3 + 2] = nz / l;
    const ls = [[a, b], [b, c], [c, a]].map(([u, v]) => L2(u, v)), mx = Math.max(...ls);
    [[a, b], [b, c], [c, a]].forEach(([u, v], k) => { const key = u < v ? u * 65536 + v : v * 65536 + u; const e = E.get(key) || { u, v, t: [], longest: [] }; e.t.push(t); e.longest.push(ls[k] >= mx - 1e-9); E.set(key, e); }); }
  const wi = []; for (const e of E.values()) { if (e.t.length === 2 && e.longest[0] && e.longest[1]) { const p = e.t[0] * 3, q = e.t[1] * 3; if (nrm[p] * nrm[q] + nrm[p + 1] * nrm[q + 1] + nrm[p + 2] * nrm[q + 2] > .995) continue; } wi.push(e.u, e.v); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', pos); wg.setAttribute('color', col); wg.setIndex(wi);
  A.wire = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: .95, fog: false }));
  for (const o of [A.fill, A.wire]) { o.frustumCulled = false; o.userData.noLook = true; scene.add(o); }
  A.pos = pos; A.col = col; ARR.cur = A; arrNormals(A); arrHF(A); }
// skin every vertex into the world (three's own skinning maths, on the CPU)
function arrSkin(A) { const sm = A.sm, P = sm.geometry.attributes.position, W = A.W, sk = sm.isSkinnedMesh;
  for (let i = 0; i < A.n; i++) { _arV.fromBufferAttribute(P, i); if (sk) sm.applyBoneTransform(i, _arV); _arV.applyMatrix4(sm.matrixWorld); W[i * 3] = _arV.x; W[i * 3 + 1] = _arV.y; W[i * 3 + 2] = _arV.z; } }
function arrNormals(A) { const N = A.N, W = A.W, I = A.idx; N.fill(0);
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], vx = W[c] - W[a], vy = W[c + 1] - W[a + 1], vz = W[c + 2] - W[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const o of [a, b, c]) { N[o] += nx; N[o + 1] += ny; N[o + 2] += nz; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } }
// the walkable HEIGHTFIELD: every up-facing triangle rasterised into cells (top = the highest surface in the cell)
function arrHF(A) { const W = A.W, I = A.idx, c = ARR.cell; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < A.n; i++) { x0 = Math.min(x0, W[i * 3]); x1 = Math.max(x1, W[i * 3]); z0 = Math.min(z0, W[i * 3 + 2]); z1 = Math.max(z1, W[i * 3 + 2]); }
  const nx = Math.ceil((x1 - x0) / c) + 1, nz = Math.ceil((z1 - z0) / c) + 1, top = new Float32Array(nx * nz).fill(-1e9);
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, cc = I[t + 2] * 3, ax = W[a], ay = W[a + 1], az = W[a + 2], bx = W[b], by = W[b + 1], bz = W[b + 2], cx = W[cc], cy = W[cc + 1], cz = W[cc + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, Nx = uy * vz - uz * vy, Ny = uz * vx - ux * vz, Nz = ux * vy - uy * vx, Nl = Math.hypot(Nx, Ny, Nz) || 1;
    if (Math.abs(Ny) / Nl < .55) continue; const den = ux * vz - uz * vx; if (Math.abs(den) < 1e-9) continue;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / c)), k0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / c)), k1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz, cz) - z0) / c));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const px = x0 + (i + .5) * c - ax, pz = z0 + (k + .5) * c - az, s = (px * vz - pz * vx) / den, r = (ux * pz - uz * px) / den;
      if (s < -.08 || r < -.08 || s + r > 1.08) continue; const y = ay + uy * s + vy * r, q = k * nx + i; if (y > top[q]) top[q] = y; } }
  ARR.hf = { x0, z0, nx, nz, top }; }
function arrTopAt(x, z) { const H = ARR.hf; if (!H) return -1e9; const i = Math.floor((x - H.x0) / ARR.cell), k = Math.floor((z - H.z0) / ARR.cell); if (i < 0 || k < 0 || i >= H.nx || k >= H.nz) return -1e9; return H.top[k * H.nx + i]; }
// the collision hooks (07 overlaps, 03 groundUnder): a cell's top is a slab .6 m thick
function arrOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { const H = ARR.hf; if (!H || GF.local) return; const c = ARR.cell;
  const i0 = Math.max(0, Math.floor((minx - H.x0) / c)), i1 = Math.min(H.nx - 1, Math.floor((maxx - H.x0) / c)), k0 = Math.max(0, Math.floor((minz - H.z0) / c)), k1 = Math.min(H.nz - 1, Math.floor((maxz - H.z0) / c));
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const t = H.top[k * H.nx + i]; if (t < -1e8 || maxy <= t - .6 || miny >= t) continue; out.push(H.x0 + i * c, t - .6, H.z0 + k * c, H.x0 + (i + 1) * c, t, H.z0 + (k + 1) * c); } }
function arrGround(x, z, y) { if (GF.local) return -1e9; const t = arrTopAt(x, z); return t <= y + .3 ? t : -1e9; }
// the warp's kicks (03b wsBlast / wsWake): a punch along the normals + a ring that runs across the piece; p world, power in the sheet's units
function arrKick(p, power, R, ring = true) { const A = ARR.cur; if (!A || !(power > 0)) return; const H = ARR.hf; if (H && (p.x < H.x0 - R || p.z < H.z0 - R || p.x > H.x0 + H.nx * ARR.cell + R || p.z > H.z0 + H.nz * ARR.cell + R)) return;
  const W = A.W, vk = power * .12, R2 = R * R; let hit = false;
  for (let i = 0; i < A.n; i++) { const dx = W[i * 3] - p.x, dy = W[i * 3 + 1] - p.y, dz = W[i * 3 + 2] - p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R2) continue; A.vd[i] -= vk * (1 - Math.sqrt(d2) / R); hit = true; }
  if (hit && ring) { A.shocks.push({ p: p.clone(), r: 0, str: power * .06, life: 1 }); if (A.shocks.length > 8) A.shocks.shift(); } }
function arrTick(dt) { const t0 = performance.now();
  if (ARR.mode === 'OFF' || selecting || (typeof CZ !== 'undefined' && CZ.on)) { if (ARR.cur) arrDrop(); return; }
  if (!ARR.cur || ARR.cur.mode !== ARR.mode) { if (ARR.cur) arrDrop(); arrLoad(ARR.mode); return; }
  const A = ARR.cur; A.t += dt; A.mixer.update(dt); A.sm.parent && A.holder.updateMatrixWorld(true);
  A.Wp.set(A.W); arrSkin(A);
  if ((A.hfT -= dt) <= 0) { A.hfT = 1 / ARR.hz; arrNormals(A); arrHF(A); }
  // the springs along the normals + the rings
  const W = A.W, N = A.N, d = A.d, vd = A.vd, dm = Math.exp(-ARR.damp * dt), K = ARR.K, amp = ARR.amp;
  for (let s = A.shocks.length - 1; s >= 0; s--) { const S = A.shocks[s]; S.r += 14 * dt; S.life -= dt * 1.1; if (S.life <= 0) { A.shocks.splice(s, 1); continue; }
    const band = 1.4, f0 = S.str * S.life * dt * 30, R2 = (S.r + band) ** 2, Ri = Math.max(0, S.r - band);
    for (let i = 0; i < A.n; i++) { const dx = W[i * 3] - S.p.x, dy = W[i * 3 + 1] - S.p.y, dz = W[i * 3 + 2] - S.p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R2) continue; const r = Math.sqrt(d2); if (r <= Ri) continue;
      vd[i] += Math.sin(i * 1.9 + S.r * 2) * (1 - Math.abs(r - S.r) / band) * f0; } }
  const P = A.pos.array, C = A.col.array;
  for (let i = 0; i < A.n; i++) { vd[i] = (vd[i] - d[i] * K * dt) * dm; d[i] = Math.max(-amp, Math.min(amp, d[i] + vd[i] * dt)); const o = i * 3, dd = d[i];
    P[o] = W[o] + N[o] * dd; P[o + 1] = W[o + 1] + N[o + 1] * dd; P[o + 2] = W[o + 2] + N[o + 2] * dd;
    const tt = Math.min(1, Math.abs(dd) / .35), u = tt * tt, rim = .55 + .45 * tt;   /* cyan at rest, magenta when displaced (HDR: it blooms) */
    C[o] = (.25 + (1.9 - .25) * u) * 1.6 * rim; C[o + 1] = (1.5 - 1.25 * u) * 1.6 * rim; C[o + 2] = (1.9 - .4 * u) * 1.6 * rim; }
  A.pos.needsUpdate = true; A.col.needsUpdate = true;
  // she RIDES it: grounded on its surface, carry her with the vertex under her feet
  const Pl = player; if (Pl.grounded && !GF.local) { const top = arrTopAt(Pl.pos.x, Pl.pos.z); if (top > -1e8 && Math.abs(Pl.pos.y - top) < .25) { let bi = -1, bd = 2.25;
      for (let i = 0; i < A.n; i++) { const dx = A.Wp[i * 3] - Pl.pos.x, dz = A.Wp[i * 3 + 2] - Pl.pos.z, dy = A.Wp[i * 3 + 1] - Pl.pos.y; if (Math.abs(dy) > .6) continue; const q = dx * dx + dz * dz; if (q < bd) { bd = q; bi = i; } }
      if (bi >= 0) { Pl.pos.x += W[bi * 3] - A.Wp[bi * 3]; Pl.pos.z += W[bi * 3 + 2] - A.Wp[bi * 3 + 2]; } Pl.pos.y = Math.max(Pl.pos.y, top); } }
  ARR.ms += (performance.now() - t0 - ARR.ms) * .05; }
setTimeout(() => { const b = document.createElement('button'); arrSet.lbl = () => b.textContent = 'ARRIVAL PIECE ' + ARR.mode; arrSet.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); arrSet(ARR.modes[(ARR.modes.indexOf(ARR.mode) + 1) % ARR.modes.length]); sfxSet('ui', .5, 1.1, 1.2); });
  if (typeof perfRow === 'function') perfRow('LOOK', b); else { const row = document.querySelector('#perf .prow'); if (row) row.appendChild(b); }
  if (window.JAX) window.JAX.arrival = { ARR, set: arrSet, kick: (x, y, z, pw, R) => arrKick(new THREE.Vector3(x, y, z), pw, R) }; }, 0);
