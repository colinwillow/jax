// ---------------------------------------------------------------- RAIL GRINDING (docs/GRINDS.md). Step 1 (build 955): the ride -- lock-on, keep speed + catch
// boost + slope, jump tap off, launch off the end; Jet Set Radio rules (no balance, no fail state). THE RAIL GENERATOR (build 968, his: "the grind rail would be
// able to work with the buildings that are already there... some sort of height map built from the blocks... if we add it to the procedural generation it'll
// just fit right in"): 955's cleared yard + hand-placed rails are GONE. Every generated chunk (02 genChunk -> grEmit) reads its own blocks and grows rails from them:
//   * ROOF / LEDGE EDGES: a top cell with a >= 1.5 m drop outward (open air up to 2 m over it), a flat >= 1.5 m deck inward and 2 m headroom = an edge cell. Runs
//     of them (same height, same facing) become rails lying on the rim; runs that share a corner cell JOIN round it (a rounded bend), and a whole roof outline
//     closes into a LOOP rail (no end: she can circle a roof). Step-down ledges of the megastructures are the same test (a 2.5 m drop to the next level).
//   * WALL TOPS / DECK RAILS: a one-block-wide ridge (lower on both sides, headroom over it): the sky-bridges' neon rails, ruin and tower wall tops.
//   * CABLES between towers: two roof corners 8-30 m apart (<= 6 m apart in height) over a real gap (>= 4 m drop under the span), a sagging span whose line
//     and her body room over it are clear of every block.
//   * Respecting what is there: rails only where her body has room (the headroom tests above), an end that runs into a taller wall is trimmed 1 m short;
//     every other end is on a roof (a landing) or over a drop (a launch). Runs under 3 m are dropped.
// The density (GRIND RAIL DENSITY, a seeded keep-chance per rail + cables per chunk) and the CITY switch (GRIND RAILS IN CITY, OFF by default) are perf
// switches. ?sb=grind = the ordinary generated city with the generator forced ON at full density; she is set down on a roof beside the nearest long rail.
// Rails live with their chunk (GRIND.byChunk: one merged tube mesh per chunk, gone when it unloads); the catch only looks at the 3 x 3 chunks round her.
// Rails are TAGGED PIECES: { grind: 1, pts (25 cm), len, loop } -- the ride code below reads nothing else, so the sandbox and the city are one data path.
// Next (after his feedback): burst-through blocks + rails falling with their supports; then sparks / sound / camera.
const GRKEYS = ['snap', 'up', 'boost', 'slope', 'minV', 'maxV', 'launch', 'pull', 'cd', 'dens'];
const GRIND = { sb: /[?&]sb=grind\b/.test(location.search), city: false, byChunk: new Map(), q: [],
  snap: 1.6, up: .7, boost: 2, slope: 1, minV: 7, maxV: 26, launch: 2.5, pull: 16, cd: .35, dens: .5, rr: .06, cdT: 0, lastR: null, placed: false };
try { const o = JSON.parse(localStorage.getItem('jax.grind') || 'null'); if (o) { for (const k of GRKEYS) if (typeof o[k] === 'number') GRIND[k] = o[k]; GRIND.city = o.city === true; } } catch (e) {}
function grSave() { const o = { city: GRIND.city }; for (const k of GRKEYS) o[k] = GRIND[k]; try { localStorage.setItem('jax.grind', JSON.stringify(o)); } catch (e) {} }
function grOn() { return GRIND.sb || GRIND.city; }
function grDens() { return GRIND.sb ? 1 : GRIND.dens; }
const _grA = new THREE.Vector3(), _grT = new THREE.Vector3(), _grN = { s: 0, d: 0, y: 0 };
const GRMAT = { rail: null };
function grHash(a, b, c) { let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const grSolid = (i, j, k) => cells.has(key(i, j, k));
function grEmpty(i, k, j0, j1) { for (let j = j0; j <= j1; j++) if (cells.has(key(i, j, k))) return false; return true; }
// ---- THE GENERATOR (pure: blocks in, rail polylines out)
// an EDGE cell: top cell h at (i, k), facing (dx, dz): a drop outward (>= 3 cells, open up to 4 over), a flat deck inward (2 more cells at h), 2 m headroom
function grEdge(i, k, h, dx, dz) {
  if (!grEmpty(i + dx, k + dz, Math.max(0, h - 2), h + 4)) return false;
  for (let m = 0; m <= 2; m++) { const a = i - dx * m, b = k - dz * m; if (!grSolid(a, h, b) || !grEmpty(a, b, h + 1, h + 4)) return false; }
  return true; }
// a RIDGE cell: a one-wide top (a wall top / a deck's rail), both sides lower at h, headroom over it; (ax, az) = the run's axis
function grRidge(i, k, h, ax, az) { const px = az, pz = ax;
  if (!grEmpty(i, k, h + 1, h + 4)) return false;
  return grEmpty(i + px, k + pz, h, h + 4) && grEmpty(i - px, k - pz, h, h + 4); }
// the column tops of the cells this chunk made (its own keys)
const grCK = (i, k) => (i + 32768) * 65536 + (k + 32768);   /* a column's numeric key */
function grTops(ch) { const ks = ch.keys; let i0 = 1e9, i1 = -1e9, k0 = 1e9, k1 = -1e9;   /* two arithmetic passes over a typed grid (no per-block map traffic) */
  for (const K of ks) { const k = K % 65536, i = Math.floor(K / 268435456); if (i < i0) i0 = i; if (i > i1) i1 = i; if (k < k0) k0 = k; if (k > k1) k1 = k; }
  const W = k1 - k0 + 1, top = new Int16Array((i1 - i0 + 1) * W).fill(-1);
  for (const K of ks) { const k = K % 65536, r = Math.floor(K / 65536), j = r % 4096, i = Math.floor(r / 4096), n = (i - i0) * W + (k - k0); if (j > top[n]) top[n] = j; }
  const T = new Map(); for (let n = 0; n < top.length; n++) { const j = top[n]; if (j < 0) continue; const i = i0 + Math.floor(n / W), k = k0 + n % W;
    if (cells.has(((i * 4096 + j) * 65536) + k)) T.set(i * 65536 + k, j); }   /* the top block still there */
  return T; }
// runs: consecutive qualifying cells along an axis, same height, same kind / facing
function grRuns(T) { const runs = [];
  const kinds = [{ t: 'e', dx: 0, dz: -1, ax: 1, az: 0 }, { t: 'e', dx: 0, dz: 1, ax: 1, az: 0 }, { t: 'e', dx: -1, dz: 0, ax: 0, az: 1 }, { t: 'e', dx: 1, dz: 0, ax: 0, az: 1 },
    { t: 'r', ax: 1, az: 0 }, { t: 'r', ax: 0, az: 1 }];
  for (const K of kinds) { const hit = new Map();
    for (const [c, h] of T) { const i = Math.floor(c / 65536) - 32768, k = c % 65536 - 32768; if (K.t === 'e' ? grEdge(i, k, h, K.dx, K.dz) : grRidge(i, k, h, K.ax, K.az)) hit.set(c, h); }
    for (const [c, h] of hit) { const i = Math.floor(c / 65536) - 32768, k = c % 65536 - 32768; if (hit.get(grCK(i - K.ax, k - K.az)) === h) continue;   /* not a run's first cell */
      const cs = [[i, k]]; let a = i + K.ax, b = k + K.az; while (hit.get(grCK(a, b)) === h) { cs.push([a, b]); a += K.ax; b += K.az; }
      runs.push({ t: K.t, h, cs, dx: K.dx || 0, dz: K.dz || 0, ax: K.ax, az: K.az }); } }
  return runs; }
// edge runs that share a corner cell join (an outline); a closed outline = a loop
function grChains(runs) { const ch = runs.filter(r => r.t === 'e').map(r => ({ h: r.h, cs: r.cs.slice(), ins: r.cs.map(() => [-r.dx, -r.dz]), loop: false })), out = runs.filter(r => r.t === 'r').map(r => ({ h: r.h, cs: r.cs, ins: null, loop: false, ridge: true }));
  const ek = (c, h) => c[0] + ',' + c[1] + ',' + h;
  for (let guard = 0; guard < 3000; guard++) { const M = new Map(); let done = true;
    for (const C of ch) { if (C.loop) continue; for (const e of [0, 1]) { const k = ek(e ? C.cs[C.cs.length - 1] : C.cs[0], C.h); (M.get(k) || M.set(k, []).get(k)).push([C, e]); } }
    for (const L of M.values()) { if (L.length !== 2) continue; const [[A, ea], [B, eb]] = L;
      if (A === B) { if (A.cs.length > 4) { A.cs.pop(); A.ins.pop(); A.loop = true; done = false; break; } continue; }
      const a = ea ? A.cs : A.cs.slice().reverse(), b = eb ? B.cs.slice().reverse() : B.cs;   /* a ends at the shared cell, b starts at it */
      const ai = ea ? A.ins : A.ins.slice().reverse(), bi = eb ? B.ins.slice().reverse() : B.ins;   /* each cell's inward (roof-side) direction */
      A.cs = a.concat(b.slice(1)); A.ins = ai.concat(bi.slice(1)); ch.splice(ch.indexOf(B), 1); done = false; break; }
    if (done) break; }
  return ch.concat(out); }
// a chain of cells -> a dense polyline (world), corners rounded, ends trimmed off taller walls
function grPoly(C) { const y = (C.h + 1) * CELL + (C.ridge ? .06 : .1), P = C.cs.map(([i, k]) => [(i + .5) * CELL, (k + .5) * CELL]);
  const key0 = [P[0]]; for (let n = 1; n < P.length - 1; n++) { const a = P[n - 1], b = P[n], c = P[n + 1]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) !== 0) key0.push(b); } key0.push(P[P.length - 1]);
  if (C.loop) key0.pop();   /* a loop: its corners only (the first cell is a corner of the outline) */
  const wall = (c, d) => { const i = c[0] + d[0], k = c[1] + d[1]; return !grEmpty(i, k, C.h + 1, C.h + 3); };
  if (!C.loop && C.cs.length > 1) { const n = C.cs.length, s0 = C.cs[0], s1 = C.cs[1], e0 = C.cs[n - 1], e1 = C.cs[n - 2];   /* an end into a taller wall: 1 m short */
    if (wall(s0, [s0[0] - s1[0], s0[1] - s1[1]])) C.trim0 = 1; if (wall(e0, [e0[0] - e1[0], e0[1] - e1[1]])) C.trim1 = 1; }
  const out = [], rc = .6, N = key0.length, legs = C.loop ? N : N - 1;
  const at = n => key0[(n + N) % N];
  for (let n = 0; n < legs; n++) { const a = at(n), b = at(n + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    const r0 = (C.loop || n > 0) ? Math.min(rc, L / 2) : 0, r1 = (C.loop || n < legs - 1) ? Math.min(rc, L / 2) : 0;
    for (let d = r0; d <= L - r1 + 1e-6; d += .5) out.push([a[0] + ux * d, a[1] + uz * d]);
    if (r1 > 0) { const c = at(n + 2), L2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1e-6, vx = (c[0] - b[0]) / L2, vz = (c[1] - b[1]) / L2, q = Math.min(r1, L2 / 2);
      const p0 = [b[0] - ux * r1, b[1] - uz * r1], p2 = [b[0] + vx * q, b[1] + vz * q];
      for (let t = .25; t < 1; t += .25) out.push([(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * b[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * b[1] + t * t * p2[1]]); } }
  if (!C.loop) { out[0] = P[0].slice(); out[out.length - 1] = P[P.length - 1].slice(); }   /* open ends reach the end cells' centres */
  let pts = out.map(([x, z]) => [x, y, z]);
  const cut = (arr, m) => { let s = 0; while (arr.length > 2 && s < m) { s += Math.hypot(arr[1][0] - arr[0][0], arr[1][2] - arr[0][2]); arr.shift(); } return arr; };
  if (C.trim0) pts = cut(pts, 1); if (C.trim1) pts = cut(pts.reverse(), 1).reverse();
  return pts; }
// CABLES: roof corners of different outlines, a sagging span over a real gap, clear of every block (line + her body room over it)
function grCables(chains, R, max) { const an = [];
  for (const C of chains) { if (C.ridge || C.h * CELL < 5) continue; const y = (C.h + 1) * CELL + .1;
    for (let n = 0; n < C.cs.length; n++) { const p = C.cs[n], q = C.cs[(n + 1) % C.cs.length], o = C.cs[(n - 1 + C.cs.length) % C.cs.length];
      const end = !C.loop && (n === 0 || n === C.cs.length - 1), turn = (p[0] - o[0]) * (q[1] - p[1]) - (p[1] - o[1]) * (q[0] - p[0]) !== 0;
      if (end || (turn && n > 0 && n < C.cs.length - 1) || (turn && C.loop)) an.push({ C, x: (p[0] + .5) * CELL, z: (p[1] + .5) * CELL, y }); } }
  const out = [], used = new Set();
  for (let a = 0; a < an.length && out.length < max; a++) for (let b = a + 1; b < an.length && out.length < max; b++) { const A = an[a], B = an[b];
    if (A.C === B.C || used.has(A) || used.has(B)) continue; const d = Math.hypot(B.x - A.x, B.z - A.z); if (d < 8 || d > 30 || Math.abs(B.y - A.y) > 6) continue;
    if (R() > .5) continue;   /* seeded: not every pair */
    const sag = .035 * d, n = Math.ceil(d / .5), line = []; let gap = false, ok = true;
    for (let s = 0; s <= n && ok; s++) { const t = s / n, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t, y = A.y + (B.y - A.y) * t - sag * 4 * t * (1 - t); line.push([x, y, z]);
      if (t * d < 1 || (1 - t) * d < 1) continue; const i = Math.floor(x / CELL), k = Math.floor(z / CELL), j = Math.floor(y / CELL);
      if (!grEmpty(i, k, j - 1, j + 4)) ok = false; else if (!gap && grEmpty(i, k, Math.max(0, j - 8), j - 1)) gap = true; }
    if (ok && gap) { out.push(line); used.add(A); used.add(B); } }
  return out; }
// ---- the rail piece (the one shape every rail has, hand-made or generated)
function grRail(pts, loop) { const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), curve = new THREE.CatmullRomCurve3(v, !!loop, 'centripetal');
  const len = curve.getLength(), n = Math.max(2, Math.ceil(len / .25)), sp = curve.getSpacedPoints(n);
  const R = { grind: 1, pts: sp, len, n, seg: len / n, loop: !!loop, curve, live: true, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
  for (const p of sp) { R.x0 = Math.min(R.x0, p.x); R.x1 = Math.max(R.x1, p.x); R.z0 = Math.min(R.z0, p.z); R.z1 = Math.max(R.z1, p.z); }
  return R; }
// (02 genChunk, after the chunk's blocks are placed) the chunk's rails
function grEmit(ch) { if (!grOn() || !ch || ch.skip || ch.grDone || !ch.keys || !ch.keys.length) return; ch.grDone = true; GRIND.q.push(ch); }   /* queued: one chunk a frame (grTick) */
function grBuildCh(ch) { if (!grOn() || chunks.get(ch.cx + ',' + ch.cz) !== ch) return;
  const t0 = performance.now(), dens = grDens(), R = rng(ch.cx * 31 + 7, ch.cz * 17 - 3), chains = grChains(grRuns(grTops(ch))), rails = [];
  let idx = 0; for (const C of chains) { idx++; if (grHash(ch.cx, ch.cz, idx) > dens) continue; const pts = grPoly(C); if (pts.length < 2) continue;
    let L = 0; for (let n = 1; n < pts.length; n++) L += Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1], pts[n][2] - pts[n - 1][2]); if (L < 3) continue;
    const r = grRail(pts, C.loop && pts.length > 3); r.kind = C.ridge ? 'ridge' : C.loop ? 'loop' : 'edge'; r.h = C.h;
    if (C.ins && !C.ridge) { const q = C.cs.length >> 1, mid = C.cs[q], d = C.ins[q]; r.roof = { x: (mid[0] + .5) * CELL + d[0] * 1.5, y: (C.h + 1) * CELL, z: (mid[1] + .5) * CELL + d[1] * 1.5 }; }
    rails.push(r); }
  for (const line of grCables(chains, R, Math.round(3 * dens))) { const r = grRail(line, false); r.kind = 'cable'; rails.push(r); }
  if (!rails.length) return;
  if (!GRMAT.rail) GRMAT.rail = new THREE.MeshStandardMaterial({ color: 0xd8f4ff, metalness: .8, roughness: .25, emissive: 0x18c8ff, emissiveIntensity: .55 });
  const gs = rails.map(r => { const g = new THREE.TubeGeometry(r.curve, Math.max(2, Math.ceil(r.len / .5)), GRIND.rr, 6, r.loop); g.translate(0, -GRIND.rr, 0); return g; });   /* the points are the TOP (her feet) */
  const m = new THREE.Mesh(mergeGeometries(gs), GRMAT.rail); for (const g of gs) g.dispose(); m.castShadow = true; m.userData.grind = 1; m.visible = false; scene.add(m);
  for (const r of rails) { r.ch = ch; delete r.curve; }
  GRIND.byChunk.set(ch.cx + ',' + ch.cz, { ch, rails, mesh: m });
  ch.grMs = performance.now() - t0; }
function grUnload(ch) { const k = ch.cx + ',' + ch.cz, E = GRIND.byChunk.get(k); ch.grDone = false; const qi = GRIND.q.indexOf(ch); if (qi >= 0) GRIND.q.splice(qi, 1); if (!E) return;
  scene.remove(E.mesh); E.mesh.geometry.dispose(); for (const r of E.rails) r.live = false; GRIND.byChunk.delete(k); }
function grRebuild() { for (const E of [...GRIND.byChunk.values()]) grUnload(E.ch); if (grOn()) for (const ch of chunks.values()) grEmit(ch); }
// a chunk queued before this part ran (02's try / catch: a TDZ read at load)
if (window.__grq) { const q = window.__grq; window.__grq = null; for (const ch of q) if (chunks.get(ch.cx + ',' + ch.cz) === ch) grEmit(ch); }
// ---- THE RIDE (build 955, unchanged but for loops + the chunk lookup)
// the point + unit tangent (toward +s) at arc length s
function grAt(R, s, p, t) { if (R.loop) s = ((s % R.len) + R.len) % R.len; const k = Math.max(0, Math.min(R.n - 1e-6, s / R.seg)), i = Math.floor(k), f = k - i, a = R.pts[i], b = R.pts[i + 1];
  p.lerpVectors(a, b, f); if (t) t.subVectors(b, a).normalize(); return p; }
// nearest point SIDEWAYS (x / z): its arc length, distance and rail-top height
function grNear(R, x, z, o) { let best = 1e9; const P = R.pts;
  for (let i = 0; i < R.n; i++) { const a = P[i], b = P[i + 1], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1e-9;
    const f = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / l2)), px = a.x + ex * f - x, pz = a.z + ez * f - z, d = px * px + pz * pz;
    if (d < best) { best = d; o.s = (i + f) * R.seg; o.y = a.y + (b.y - a.y) * f; } }
  o.d = Math.sqrt(best); return o; }
function grNearby(x, z, fn) { const cs = CH.size, cx = Math.round(x / cs), cz = Math.round(z / cs);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const E = GRIND.byChunk.get((cx + a) + ',' + (cz + b)); if (E && E.mesh.visible) for (const r of E.rails) fn(r); } }
function grCatch(P, dt) { const G = GRIND; if (P.grounded || P.kd || P.wr || P.slam || P.vel.y > 2) return false;
  const nx = P.pos.x + P.vel.x * dt, nz = P.pos.z + P.vel.z * dt, sn = G.snap; let pick = null, ps = 0, pd = 1e9;
  grNearby(nx, nz, R => { if (!R.live || (R === G.lastR && G.cdT > 0)) return; if (nx < R.x0 - sn || nx > R.x1 + sn || nz < R.z0 - sn || nz > R.z1 + sn) return;
    grNear(R, nx, nz, _grN); if (_grN.d > sn || _grN.d >= pd) return;
    const dyNow = P.pos.y - _grN.y, dyNext = dyNow + P.vel.y * dt; if (dyNow < -.5 || dyNext > G.up) return;   /* coming DOWN onto it (or a touch under its top) */
    pick = R; ps = _grN.s; pd = _grN.d; });
  if (!pick) return false;
  grAt(pick, ps, _grA, _grT); const along = P.vel.dot(_grT), hs = Math.hypot(P.vel.x, P.vel.z);
  let dir = along >= 0 ? 1 : -1; if (Math.abs(along) < .5) dir = Math.sin(P.yaw) * _grT.x + Math.cos(P.yaw) * _grT.z >= 0 ? 1 : -1;
  const v = Math.min(G.maxV, Math.max(G.minV, Math.abs(along), .85 * hs) + G.boost);
  P.grind = { R: pick, s: ps, dir, v, ox: P.pos.x - _grA.x, oy: P.pos.y - _grA.y, oz: P.pos.z - _grA.z, vy: 0 };
  P.aflip = null; P.flipT = 9; P.jumpT = 9; P.evadeT = 0; P.lastVy = 0; P.dropPeak = 0;   /* no hard landing / fall roll off the catch */
  return true; }
// the generated rails show (and catch) once their chunk has finished building itself in (02 appearing)
function grShow() { for (const E of GRIND.byChunk.values()) if (!E.mesh.visible && !appearing.includes(E.ch)) E.mesh.visible = true; }
// ?sb=grind: set her down on a roof beside the nearest long rail, facing along it
function grPlace(P) { const G = GRIND; let best = null, bs = -1e9;
  for (const E of G.byChunk.values()) { if (!E.mesh.visible) continue; for (const r of E.rails) { if (!r.roof || r.len < 8) continue; const d = Math.hypot(r.roof.x - P.pos.x, r.roof.z - P.pos.z), sc = Math.min(r.len, 40) - d * .5; if (sc > bs) { bs = sc; best = r; } } }
  if (!best) return; G.placed = true; grAt(best, best.loop ? 0 : best.len / 2, _grA, _grT);
  grNear(best, best.roof.x, best.roof.z, _grN); grAt(best, _grN.s, _grA, _grT);
  P.pos.set(best.roof.x, best.roof.y, best.roof.z); P.vel.set(0, 0, 0); P.grind = null; camYaw = P.yaw = Math.atan2(_grT.x, _grT.z); }
// (10 update, before her moves) true = she is on a rail this frame: it set her position, velocity, facing; the axis moves are skipped
function grTick(P, dt) { const G = GRIND; if (selecting) return false;
  if (!grOn()) { if (P.grind) P.grind = null; return false; }
  if (G.q.length) grBuildCh(G.q.shift());   /* the generator: one queued chunk a frame */
  grShow(); if (G.sb && !G.placed && (G.placeT = (G.placeT || 0) + dt) > 1) grPlace(P);
  G.cdT = Math.max(0, G.cdT - dt);
  let g = P.grind;
  if (g && (!g.R.live || P.kd || P.wr || (typeof BIKE !== 'undefined' && BIKE.ride))) { P.grind = g = null; }
  if (g && P.vel.y > g.vy + 4) {   /* the JUMP TAP (10's ground jump just set her vy): off with the rail's speed */
    const R = g.R; grAt(R, g.s, _grA, _grT); P.vel.x = _grT.x * g.dir * g.v; P.vel.z = _grT.z * g.dir * g.v; P.vel.y += Math.max(0, g.vy);
    P.grind = null; G.lastR = R; G.cdT = G.cd; return false; }
  if (!g) { if (!grCatch(P, dt)) return false; g = P.grind; }
  const R = g.R; grAt(R, g.s, _grA, _grT);
  g.v = Math.min(G.maxV, Math.max(G.minV, g.v - GRAV * _grT.y * g.dir * G.slope * dt));   /* the SLOPE: downhill speeds her, uphill slows her (never under minV: no stalls) */
  g.s += g.dir * g.v * dt;
  if (R.loop) g.s = ((g.s % R.len) + R.len) % R.len;
  else if (g.s <= 0 || g.s >= R.len) {   /* off the END: a LAUNCH along the rail */
    const s = g.s <= 0 ? 0 : R.len; grAt(R, s, _grA, _grT);
    P.pos.set(_grA.x + g.ox, _grA.y + g.oy, _grA.z + g.oz); P.vel.copy(_grT).multiplyScalar(g.dir * g.v); P.vel.y += G.launch;
    P.grind = null; G.lastR = R; G.cdT = G.cd; P.grounded = false; return false; }
  grAt(R, g.s, _grA, _grT); const e = Math.exp(-G.pull * dt); g.ox *= e; g.oy *= e; g.oz *= e;   /* the lock-on PULL: her offset eases onto the rail */
  P.pos.set(_grA.x + g.ox, _grA.y + g.oy, _grA.z + g.oz);
  P.vel.copy(_grT).multiplyScalar(g.dir * g.v); g.vy = P.vel.y;
  P.yaw = Math.atan2(_grT.x * g.dir, _grT.z * g.dir); P.grounded = true; P.slideT = 0; P.rollT = 0; P.dropPeak = 0;
  return true; }
setTimeout(() => {
  { const b = document.createElement('button'), l = () => b.textContent = 'GRIND RAILS IN CITY: ' + (GRIND.sb ? 'ON (?sb=grind forces it)' : GRIND.city ? 'ON' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GRIND.city = !GRIND.city; grSave(); grRebuild(); l(); }); perfRow('PLAYER & MOVES', b); }
  let rb = 0; const reb = () => { clearTimeout(rb); rb = setTimeout(grRebuild, 400); };
  perfStep('GRIND RAIL DENSITY', () => GRIND.dens, x => { GRIND.dens = x; grSave(); reb(); }, .1, 0, 1, x => GRIND.sb ? '1 (sb)' : Math.round(x * 100) + '%');
  const st = (l, k, step, lo, hi, f) => perfStep(l, () => GRIND[k], x => { GRIND[k] = x; grSave(); }, step, lo, hi, f);
  const ms = x => x.toFixed(1) + ' m/s', m = x => x.toFixed(2) + ' m';
  st('GRIND SNAP RADIUS', 'snap', .1, .3, 4, m); st('GRIND SNAP HEIGHT', 'up', .1, .1, 2.5, m); st('GRIND CATCH BOOST', 'boost', .5, 0, 10, ms);
  st('GRIND SLOPE EFFECT', 'slope', .1, 0, 3, x => 'x' + x.toFixed(1)); st('GRIND MIN SPEED', 'minV', .5, 1, 20, ms); st('GRIND MAX SPEED', 'maxV', 1, 8, 50, ms);
  st('GRIND END LAUNCH UP', 'launch', .5, 0, 12, ms); st('GRIND PULL-IN', 'pull', 1, 2, 60, x => x.toFixed(0) + '/s'); st('GRIND RE-CATCH DELAY', 'cd', .05, 0, 1.5, x => x.toFixed(2) + ' s'); }, 0);
