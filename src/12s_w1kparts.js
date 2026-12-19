// ---------------------------------------------------------------- WORLD 1, PIECE 1 (the puzzle core tower): THE PARTS (docs/WORLD1_KIT.md, level 1 of his Lego
// hierarchy). Every part is a PURE BUILDER into two accumulators -- STONE (the painted master: purple stone, dark metal, hazard, grate, one atlas) and GLOW
// (the self-lit master: neon bands, glyph screens, cyan strips, lenses, seams) -- in its own frame (origin = its base / socket, +Z = its face), on the kit grid
// (2 m major / 0.5 m minor), with a lod param (0 full: chamfered edges, worn corners, small detail; 1 far: plain boxes, the small detail dropped).
// TWO MASTER MATERIALS for the whole tower (+ the beam's own): one program each, warmed at build (warmObj), never in play. The glow's state is 4 floats
// (uA cube side / uB sphere side / uO open / uT time) read by plain compares -- no uniform array is indexed (the iPhone rule).
// The parts sheet: ?sb=w1core&sheet -- every part on a shelf, full row + far-LOD row, day / night, draws / tris each (W1KP.items).
const W1KP = { sheet: /[?&]sb=w1core\b/.test(location.search) && /[?&]sheet\b/.test(location.search), items: [], built: false, st: 'dead', err: null };
const W1KTL = { stone: 0, ashlar: 1, metal: 2, hazard: 3, grate: 4, plate: 5, trim: 6, dark: 7 };   /* atlas tiles (4 x 4 of 256 px; one tile = 4 m) */
// ---- THE PAINTED ATLAS (canvas, made once). Hand-painted: soft brush daubs, top-lit block edges, AO under each course, chips, cracks, grime runs
let W1KATLc = null; const W1KATL = () => W1KATLc || (W1KATLc = (() => {   /* lazy: painted on the first build, never at boot */ const N = 1024, T = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); let sd = 23; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const daub = (ox, oy, n, col, a0, a1, r0, r1) => { for (let i = 0; i < n; i++) { x.globalAlpha = a0 + rn() * (a1 - a0); x.fillStyle = col(); x.beginPath(); x.ellipse(ox + rn() * T, oy + rn() * T, r0 + rn() * (r1 - r0), (r0 + rn() * (r1 - r0)) * .55, rn() * 3.14, 0, 6.29); x.fill(); } x.globalAlpha = 1; };
  const crack = (ox, oy, n) => { for (let c = 0; c < n; c++) { let px = ox + 10 + rn() * (T - 20), py = oy + 10 + rn() * (T - 20), an = rn() * 6.3; const P = [[px, py]];
      for (let k = 0; k < 5 + rn() * 6; k++) { an += (rn() - .5) * 1.5; px = Math.max(ox + 3, Math.min(ox + T - 3, px + Math.cos(an) * (6 + rn() * 10))); py = Math.max(oy + 3, Math.min(oy + T - 3, py + Math.sin(an) * (6 + rn() * 10))); P.push([px, py]); }
      for (const [cl, o, w] of [['rgba(235,220,255,.28)', 1, 1], ['rgba(22,14,36,.8)', 0, 1.5]]) { x.strokeStyle = cl; x.lineWidth = w; x.beginPath(); P.forEach((q, i) => i ? x.lineTo(q[0] + o, q[1] + o) : x.moveTo(q[0] + o, q[1] + o)); x.stroke(); } } };
  const blocks = (ox, oy, rows, cmin, cmax, base) => { const rh = T / rows; for (let r = 0; r < rows; r++) { let cx = -(r % 2) * (cmin * .5); while (cx < T) { const w = cmin + rn() * (cmax - cmin), v = rn() * 24 - 12, bx = ox + Math.max(0, cx) + 2, bw = Math.min(T - Math.max(0, cx), w) - 4, by = oy + r * rh + 2, bh = rh - 4;
        if (bw > 3) { x.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0})`; x.fillRect(bx, by, bw, bh);
          x.fillStyle = 'rgba(255,236,255,.16)'; x.fillRect(bx, by, bw, 3); x.fillStyle = 'rgba(16,8,30,.3)'; x.fillRect(bx, by + bh - 4, bw, 4); x.fillStyle = 'rgba(16,8,30,.14)'; x.fillRect(bx + bw - 3, by, 3, bh);   /* top-lit bevel, AO */
          if (rn() < .35) { x.fillStyle = 'rgba(200,185,225,.5)'; x.beginPath(); const k = rn() < .5, qx = k ? bx : bx + bw, qy = rn() < .5 ? by : by + bh, s = 5 + rn() * 9; x.moveTo(qx, qy); x.lineTo(qx + (k ? s : -s), qy); x.lineTo(qx, qy + (qy === by ? s : -s)); x.fill(); } }   /* a chipped corner */
        cx += w; } } };
  const tile = (i, fn) => { const ox = (i % 4) * T, oy = (i / 4 | 0) * T; x.save(); x.beginPath(); x.rect(ox, oy, T, T); x.clip(); fn(ox, oy); x.restore(); };
  tile(0, (ox, oy) => { x.fillStyle = '#3b3150'; x.fillRect(ox, oy, T, T); blocks(ox, oy, 8, 44, 92, [96, 82, 124]); daub(ox, oy, 120, () => rn() < .5 ? '#7b6a9c' : '#4a3d62', .05, .14, 6, 22); crack(ox, oy, 4);
    for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(20,12,34,.13)'; x.fillRect(ox + rn() * T, oy + (rn() * 8 | 0) * 32, 2 + rn() * 5, 30 + rn() * 60); } });   /* coursed stone + grime runs */
  tile(1, (ox, oy) => { x.fillStyle = '#352c48'; x.fillRect(ox, oy, T, T); blocks(ox, oy, 4, 90, 150, [104, 90, 132]); daub(ox, oy, 90, () => rn() < .5 ? '#8a79aa' : '#43375a', .05, .12, 10, 30); crack(ox, oy, 5); });   /* big ashlar */
  tile(2, (ox, oy) => { x.fillStyle = '#2a2633'; x.fillRect(ox, oy, T, T); daub(ox, oy, 80, () => rn() < .5 ? '#3c3748' : '#1d1a24', .1, .25, 8, 30);
    x.strokeStyle = 'rgba(10,8,14,.85)'; x.lineWidth = 2; for (const p of [64, 128, 192]) { x.beginPath(); x.moveTo(ox, oy + p); x.lineTo(ox + T, oy + p); x.stroke(); } x.beginPath(); x.moveTo(ox + 128, oy); x.lineTo(ox + 128, oy + T); x.stroke();
    x.strokeStyle = 'rgba(160,150,190,.22)'; x.lineWidth = 1; for (const p of [65, 129, 193]) { x.beginPath(); x.moveTo(ox, oy + p); x.lineTo(ox + T, oy + p); x.stroke(); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) for (const [a, b] of [[8, 8], [120, 8], [8, 56], [120, 56]]) { x.fillStyle = 'rgba(140,130,165,.6)'; x.beginPath(); x.arc(ox + c * 128 + a, oy + r * 64 + b, 2.5, 0, 6.3); x.fill(); }
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(190,180,215,.12)'; x.beginPath(); const sx = ox + rn() * T, sy = oy + rn() * T; x.moveTo(sx, sy); x.lineTo(sx + rn() * 30 - 15, sy + rn() * 8 - 4); x.stroke(); } });   /* dark metal plate, rivets, scratches */
  tile(3, (ox, oy) => { x.fillStyle = '#211c28'; x.fillRect(ox, oy, T, T); x.fillStyle = '#d9a63a'; for (let k = -4; k < 8; k++) { x.beginPath(); x.moveTo(ox + k * 48, oy + T); x.lineTo(ox + k * 48 + 24, oy + T); x.lineTo(ox + k * 48 + 24 + T, oy); x.lineTo(ox + k * 48 + T, oy); x.fill(); }
    daub(ox, oy, 70, () => rn() < .6 ? '#1a1520' : '#5a4a38', .12, .3, 4, 16); });   /* hazard chevrons, worn (his gold) */
  tile(4, (ox, oy) => { x.fillStyle = '#16131c'; x.fillRect(ox, oy, T, T); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = '#3a3446'; x.fillRect(ox + i * 16 + 2, oy + j * 16 + 2, 12, 12); x.fillStyle = 'rgba(200,190,225,.15)'; x.fillRect(ox + i * 16 + 2, oy + j * 16 + 2, 12, 2); }
    daub(ox, oy, 60, () => '#0c0a10', .15, .35, 6, 24); });   /* grate */
  tile(5, (ox, oy) => { x.fillStyle = '#4a3f60'; x.fillRect(ox, oy, T, T); daub(ox, oy, 100, () => rn() < .5 ? '#5d5078' : '#3a3050', .08, .2, 8, 26); x.strokeStyle = 'rgba(20,12,32,.7)'; x.lineWidth = 3; x.strokeRect(ox + 12, oy + 12, T - 24, T - 24); x.strokeStyle = 'rgba(230,215,255,.2)'; x.lineWidth = 1; x.strokeRect(ox + 15, oy + 15, T - 30, T - 30); crack(ox, oy, 2); });   /* carved panel plate */
  tile(6, (ox, oy) => { x.fillStyle = '#5c5070'; x.fillRect(ox, oy, T, T); for (let r = 0; r < 16; r++) { x.fillStyle = r % 2 ? 'rgba(30,20,45,.25)' : 'rgba(230,215,255,.08)'; x.fillRect(ox, oy + r * 16, T, 8); } daub(ox, oy, 50, () => '#2a2238', .08, .2, 6, 20); });   /* ribbed trim */
  tile(7, (ox, oy) => { x.fillStyle = '#1b1722'; x.fillRect(ox, oy, T, T); daub(ox, oy, 90, () => rn() < .5 ? '#27222f' : '#120f17', .1, .3, 6, 26); });   /* deep shadow / recess */
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t; })());
// ---- THE GLYPH ATLAS (the screens): 4 x 4 machine glyphs, white on black, soft-edged
let W1KGLYc = null; const W1KGLY = () => W1KGLYc || (W1KGLYc = (() => { const N = 512, C = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
  const G = [c => { c.rotate(Math.PI / 4); c.strokeRect(-30, -30, 60, 60); c.strokeRect(-16, -16, 32, 32); }, c => { c.strokeRect(-34, -34, 68, 68); c.fillRect(-10, -10, 20, 20); c.beginPath(); c.moveTo(-34, 0); c.lineTo(-18, 0); c.moveTo(34, 0); c.lineTo(18, 0); c.stroke(); },
    c => { c.beginPath(); c.moveTo(0, -36); c.lineTo(31, -18); c.lineTo(31, 18); c.lineTo(0, 36); c.lineTo(-31, 18); c.lineTo(-31, -18); c.closePath(); c.moveTo(0, 0); c.lineTo(0, 36); c.moveTo(0, 0); c.lineTo(31, -18); c.moveTo(0, 0); c.lineTo(-31, -18); c.stroke(); },
    c => { c.beginPath(); c.arc(0, 0, 34, 0, 6.29); c.moveTo(20, 0); c.arc(0, 0, 20, 0, 6.29); c.moveTo(-40, 0); c.lineTo(40, 0); c.moveTo(0, -40); c.lineTo(0, 40); c.stroke(); },
    c => { for (const y of [-24, 0, 24]) { c.beginPath(); c.moveTo(-30, y + 10); c.lineTo(0, y - 10); c.lineTo(30, y + 10); c.stroke(); } }, c => { for (let i = 0; i < 6; i++) c.fillRect(-36 + i * 12, 30 - [40, 62, 28, 70, 48, 20][i], 8, [40, 62, 28, 70, 48, 20][i]); },
    c => { for (const r of [12, 24, 36]) { c.beginPath(); c.arc(0, 0, r, .3, 5.9); c.stroke(); } }, c => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { c.beginPath(); c.arc(i * 15, j * 15, (i + j) % 2 ? 2.5 : 4.5, 0, 6.29); c.fill(); } },
    c => { c.beginPath(); c.moveTo(-36, 10); for (let i = 0; i <= 12; i++) c.lineTo(-36 + i * 6, 10 - Math.sin(i * .9) * 22); c.stroke(); c.strokeRect(-38, -34, 76, 68); }, c => { c.beginPath(); c.moveTo(0, -36); c.lineTo(36, 30); c.lineTo(-36, 30); c.closePath(); c.stroke(); c.fillRect(-3, -8, 6, 22); c.fillRect(-3, 18, 6, 6); },
    c => { c.strokeRect(-36, -36, 72, 72); c.beginPath(); c.moveTo(-36, -36); c.lineTo(36, 36); c.moveTo(36, -36); c.lineTo(-36, 36); c.stroke(); c.strokeRect(-12, -12, 24, 24); }, c => { c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); c.lineTo(Math.cos(a) * 36, Math.sin(a) * 36); } c.stroke(); c.beginPath(); c.arc(0, 0, 8, 0, 6.29); c.stroke(); },
    c => { c.font = 'bold 54px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('01', 0, 0); }, c => { c.beginPath(); c.moveTo(-36, 0); c.lineTo(-12, -24); c.lineTo(-12, 24); c.closePath(); c.moveTo(36, 0); c.lineTo(12, -24); c.lineTo(12, 24); c.closePath(); c.stroke(); },
    c => { for (let i = 0; i < 4; i++) { c.strokeRect(-36 + i * 4, -36 + i * 9, 72 - i * 8, 10); } c.fillRect(-36, 10, 72, 4); c.fillRect(-36, 22, 48, 4); }, c => { c.beginPath(); c.arc(0, 0, 32, 0, 6.29); c.stroke(); c.beginPath(); c.arc(0, 0, 32, -1.2, .9); c.lineWidth = 12; c.stroke(); }];
  G.forEach((g, i) => { x.save(); x.translate((i % 4) * C + C / 2, (i / 4 | 0) * C + C / 2); x.lineWidth = 7; x.shadowColor = '#fff'; x.shadowBlur = 10; x.globalAlpha = .55; g(x); x.restore(); x.save(); x.translate((i % 4) * C + C / 2, (i / 4 | 0) * C + C / 2); x.lineWidth = 4; g(x); x.restore(); });
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t; })());
// ---- THE ACCUMULATOR: one per master. A transform stack (parts place / turn sub-parts); every vertex goes through it
function w1kAcc(glow) { const P = [], N = [], U = [], E = [], I = []; let n = 0; const M = [new THREE.Matrix4()], nm = new THREE.Matrix3(), v = new THREE.Vector3(), w = new THREE.Vector3();
  const A = { glow, tris: () => I.length / 3, push(m) { M.push(M[M.length - 1].clone().multiply(m)); return A; }, pop() { M.pop(); return A; },
    at(x, y, z, ry = 0) { return A.push(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); },
    // a polygon (convex, 3-8 points, CCW seen from outside): flat normal; e = [tile or kind, side, h, seed] per vertex
    poly(pts, uvs, e) { const m = M[M.length - 1]; nm.getNormalMatrix(m); const a = pts[0], b = pts[1], c = pts[2]; w.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(v.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize().applyMatrix3(nm).normalize();
      for (let i = 0; i < pts.length; i++) { v.set(...pts[i]).applyMatrix4(m); P.push(v.x, v.y, v.z); N.push(w.x, w.y, w.z); U.push(uvs[i][0], uvs[i][1]); E.push(...(typeof e === 'function' ? e(v) : e)); }
      for (let i = 1; i < pts.length - 1; i++) I.push(n, n + i, n + i + 1); n += pts.length; },
    done() { if (!n) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 4)); g.setIndex(n > 65000 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; } };
  return A; }
// THE CHAMFERED BOX (the kit's brick): 6 faces inset by c, 12 edge bevels, 8 corner facets (44 tris; lod 1 / c 0: a plain box, 12). jit: worn corners (each corner
// pulled in by up to jit m, seeded). UVs in metres on each face's plane (the stone shader tiles them inside the atlas tile); e = [tile, 0, 0, seed]
function w1kBox(A, x0, y0, z0, x1, y1, z1, o = {}) { const c0 = o.lod ? 0 : (o.c ?? .12), tl = o.tile ?? 0, sd = o.seed ?? 0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2;
  const c = Math.min(c0, hx * .45, hy * .45, hz * .45), jt = o.lod ? 0 : (o.jit || 0); let s = sd * 9.13 + 1.7; const rj = () => { s = (s * 16807 + 11) % 2147483647; return (s % 1000) / 1000; };
  const J = {}; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) J[a + ',' + b + ',' + d] = jt ? rj() * jt : 0;
  const pt = (sx, sy, sz, ax) => { const j = J[sx + ',' + sy + ',' + sz], k = c + j; return [cx + sx * (hx - (ax === 0 ? 0 : k)), cy + sy * (hy - (ax === 1 ? 0 : k)) - (sy > 0 && ax !== 1 ? j * .5 : 0), cz + sz * (hz - (ax === 2 ? 0 : k))]; };
  const uvOf = (p, ax) => ax === 0 ? [p[2], p[1]] : ax === 1 ? [p[0], p[2]] : [p[0], p[1]], e = [tl, o.side ?? 0, o.h ?? 0, sd];
  const face = (pts, ax) => A.poly(pts, pts.map(p => uvOf(p, ax)), e);
  const plain = !c && !jt;
  // main faces
  for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const other = [0, 1, 2].filter(k => k !== ax), q = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const S = [0, 0, 0]; S[ax] = sg; S[other[0]] = a; S[other[1]] = b; q.push(pt(S[0], S[1], S[2], ax)); } w1kOrient(q, [cx, cy, cz]); face(q, ax); }
  if (plain) return;
  // edge bevels: for each pair of axes (a, b) and signs, the quad between face a and face b along the third axis
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) { const t = 3 - a - b; for (const sa of [-1, 1]) for (const sb of [-1, 1]) { const q = []; for (const st of [-1, 1]) { const S = [0, 0, 0]; S[a] = sa; S[b] = sb; S[t] = st; q.push(pt(S[0], S[1], S[2], a), pt(S[0], S[1], S[2], b)); }
      const qq = [q[0], q[1], q[3], q[2]]; w1kOrient(qq, [cx, cy, cz]); face(qq, a === 1 || b === 1 ? (a === 1 ? 0 : 1) : 2); } }
  // corner facets
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const q = [pt(sx, sy, sz, 0), pt(sx, sy, sz, 1), pt(sx, sy, sz, 2)]; w1kOrient(q, [cx, cy, cz]); face(q, 1); } }
function w1kOrient(q, c) { const a = q[0], b = q[1], d = q[2], nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  let mx = 0, my = 0, mz = 0; for (const p of q) { mx += p[0]; my += p[1]; mz += p[2]; } mx = mx / q.length - c[0]; my = my / q.length - c[1]; mz = mz / q.length - c[2]; if (nx * mx + ny * my + nz * mz < 0) q.reverse(); return q; }
// a GLOW quad (self-lit; faces +Z of the current frame): kind 0 band / 1 screen (uv = 0..1 across) / 2 cyan strip / 3 rim / 4 lens / 5 seam / 6 cyan door panel; side 0 A, 1 B, 2 open, 3 always
function w1kGlowQuad(G, x, y, z, w, h, kind, side, hh, seed = 0) { const p = [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]]; G.poly(p, [[0, 0], [1, 0], [1, 1], [0, 1]], v => [kind, side, hh ?? v.y, seed]); }
// a GLOW bar (a neon tube: 4 long faces, lit from all round), along X, centred
function w1kGlowBar(G, x, y, z, len, t, kind, side, seed = 0, hh) { const a = x - len / 2, b = x + len / 2, r = t / 2, e = v => [kind, side, hh ?? v.y, seed];
  G.poly([[a, y - r, z + r], [b, y - r, z + r], [b, y + r, z + r], [a, y + r, z + r]], [[0, 0], [1, 0], [1, 1], [0, 1]], e); G.poly([[a, y + r, z + r], [b, y + r, z + r], [b, y + r, z - r], [a, y + r, z - r]], [[0, 0], [1, 0], [1, 1], [0, 1]], e);
  G.poly([[b, y - r, z - r], [a, y - r, z - r], [a, y + r, z - r], [b, y + r, z - r]], [[0, 0], [1, 0], [1, 1], [0, 1]], e); G.poly([[a, y - r, z - r], [b, y - r, z - r], [b, y - r, z + r], [a, y - r, z + r]], [[0, 0], [1, 0], [1, 1], [0, 1]], e); }
// ---------------------------------------------------------------- THE PARTS (S = stone accumulator, G = glow; each in its own frame, +Z = out of its face)
const W1KPARTS = {
  // 1 WALL PANEL: a tier's skin module (w x h, ~1 m deep): a recessed field of coursed stone inside a raised carved frame, a sill, worn corners
  panel(S, G, o = {}) { const w = o.w ?? 4, h = o.h ?? 5, d = o.d ?? 1, L = o.lod | 0, sd = o.seed ?? 1;
    w1kBox(S, -w / 2, 0, -d, w / 2, h, -.25, { tile: W1KTL.stone, c: .08, lod: L, seed: sd });   /* the field (set back) */
    if (L) return; const f = .45; for (const [x0, x1, y0, y1] of [[-w / 2, -w / 2 + f, 0, h], [w / 2 - f, w / 2, 0, h], [-w / 2 + f, w / 2 - f, h - f, h], [-w / 2 + f, w / 2 - f, 0, f + .1]]) w1kBox(S, x0, y0, -.3, x1, y1, 0, { tile: W1KTL.plate, c: .1, jit: .1, lod: L, seed: sd + x0 * 3 + y0 });
    w1kBox(S, -w / 2 + f - .1, f + .1, -.32, w / 2 - f + .1, f + .32, .18, { tile: W1KTL.ashlar, c: .07, lod: L, seed: sd + 7 }); },   /* the sill ledge (catches light) */
  // 2 CORNER BUTTRESS: a chamfered pillar (s x s, h tall) on a stepped foot, a stepped cap, a CYAN inset strip on its two outer faces
  buttress(S, G, o = {}) { const s = o.s ?? 2.4, h = o.h ?? 10, L = o.lod | 0, sd = o.seed ?? 2, r = s / 2;
    w1kBox(S, -r - .3, 0, -r - .3, r + .3, .8, r + .3, { tile: W1KTL.ashlar, c: .15, jit: .12, lod: L, seed: sd }); w1kBox(S, -r, .8, -r, r, h - 1, r, { tile: W1KTL.stone, c: .18, jit: .08, lod: L, seed: sd + 1 });
    w1kBox(S, -r - .2, h - 1, -r - .2, r + .2, h - .5, r + .2, { tile: W1KTL.trim, c: .1, lod: L, seed: sd + 2 }); w1kBox(S, -r - .4, h - .5, -r - .4, r + .4, h, r + .4, { tile: W1KTL.ashlar, c: .15, jit: .1, lod: L, seed: sd + 3 });
    for (const ry of [0, Math.PI / 2]) { G.at(0, 0, 0, ry); if (!L) { S.at(0, 0, 0, ry); w1kBox(S, -.25, 1.4, r - .12, .25, h - 1.6, r + .02, { tile: W1KTL.dark, c: 0, lod: 1 }); S.pop(); } w1kGlowQuad(G, 0, h / 2 - .1, r + .03, .22, h - 3.4, 2, 3); G.pop(); } },
  // 3 NEON BAND: a dark metal channel (len) holding a PINK tube; the tube pulses up the tower when its side is powered
  band(S, G, o = {}) { const len = o.len ?? 8, L = o.lod | 0, side = o.side ?? 0;
    w1kBox(S, -len / 2, -.35, -.2, len / 2, .35, .1, { tile: W1KTL.metal, c: .06, lod: L }); if (!L) { w1kBox(S, -len / 2, .25, .1, len / 2, .35, .4, { tile: W1KTL.metal, c: .03, lod: L }); w1kBox(S, -len / 2, -.35, .1, len / 2, -.25, .4, { tile: W1KTL.metal, c: .03, lod: L }); }
    w1kGlowBar(G, 0, 0, .24, len - .1, .26, 0, side, o.seed ?? 0, o.hh); },
  // 4 GLYPH SCREEN: a chunky metal bezel round a recessed screen (an animated machine glyph); round: an octagonal bezel (his top-tier screens); 4 status ticks
  screen(S, G, o = {}) { const w = o.w ?? 3, L = o.lod | 0, b = .35, side = o.side ?? 0, sd = o.seed ?? 3, r = w / 2;
    w1kBox(S, -r, -r, -.7, r, r, -.32, { tile: W1KTL.dark, c: 0, lod: 1 });   /* the recess back (the glyph face sits just in front of it) */
    if (o.round && !L) { for (let k = 0; k < 8; k++) { S.at(0, 0, 0); S.push(new THREE.Matrix4().makeRotationZ(k * Math.PI / 4 + Math.PI / 8)); const e = r * Math.tan(Math.PI / 8) * 1.08; w1kBox(S, -e, r - b, -.35, e, r + .05, .15, { tile: W1KTL.metal, c: .06, lod: L, seed: sd + k }); S.pop(); S.pop(); } }
    else for (const [x0, x1, y0, y1] of [[-r, r, r - b, r], [-r, r, -r, -r + b], [-r, -r + b, -r + b, r - b], [r - b, r, -r + b, r - b]]) w1kBox(S, x0, y0, -.35, x1, y1, .15, { tile: W1KTL.metal, c: .08, jit: .05, lod: L, seed: sd + x0 + y0 });
    w1kGlowQuad(G, 0, 0, -.28, w - 2 * b + .04, w - 2 * b + .04, 1, side, o.hh, sd); if (!L) for (let k = 0; k < 4; k++) w1kGlowQuad(G, -r + b + .25 + k * .3, -r + b / 2, .16, .16, .08, 2, 3, o.hh, sd); },
  // 5 ARMOUR SHUTTER (one leaf: a riveted plate on a rail lip; two of them cover a screen and SLIDE APART when its side is powered -- the moving part)
  shutter(S, G, o = {}) { const w = o.w ?? 1.6, h = o.h ?? 3.2, L = o.lod | 0; w1kBox(S, -w / 2, -h / 2, 0, w / 2, h / 2, .22, { tile: W1KTL.plate, c: .06, jit: .04, lod: L, seed: o.seed ?? 5 });
    if (!L) for (const y of [-h / 2 + .4, 0, h / 2 - .4]) w1kBox(S, -w / 2 + .1, y - .06, .22, w / 2 - .1, y + .06, .3, { tile: W1KTL.trim, c: .02, lod: L }); },
  // 6 LEDGE LIP: the cantilevered walkable rim round a tier (len x dp), its front edge a pink band, carved CORBELS under it every 2 m (the finished underside)
  lip(S, G, o = {}) { const len = o.len ?? 8, dp = o.dp ?? 1.6, L = o.lod | 0, sd = o.seed ?? 6;
    w1kBox(S, -len / 2, -.6, 0, len / 2, 0, dp, { tile: W1KTL.ashlar, c: .1, jit: .1, lod: L, seed: sd });
    if (!L) for (let x = -len / 2 + 1; x <= len / 2 - .9; x += 2) { w1kBox(S, x - .3, -1.1, 0, x + .3, -.6, dp * .7, { tile: W1KTL.stone, c: .08, lod: L, seed: sd + x }); w1kBox(S, x - .22, -1.6, 0, x + .22, -1.1, dp * .4, { tile: W1KTL.stone, c: .06, lod: L, seed: sd + x + 1 }); }
    G.at(0, -.3, dp + .02, 0); w1kGlowQuad(G, 0, 0, 0, len - .3, .16, 0, o.side ?? 0, o.hh, sd); G.pop(); },
  // 7 PLINTH STEPS: the stepped base course (w wide, n steps of .5 m up / 1 m deep), worn stone
  steps(S, G, o = {}) { const w = o.w ?? 8, n = o.n ?? 3, L = o.lod | 0; for (let k = 0; k < n; k++) w1kBox(S, -w / 2 + k * .2, k * .5, 0, w / 2 - k * .2, (k + 1) * .5, (n - k), { tile: k % 2 ? W1KTL.ashlar : W1KTL.stone, c: .08, jit: .14, lod: L, seed: 40 + k }); },
  // 8 BLAST DOOR LEAF (w x h x t): a heavy plate, three raised ribs, a hazard edge, two lock BOLTS that retract first, a seam light on the meeting edge (+X side)
  doorLeaf(S, G, o = {}) { const w = o.w ?? 6, h = o.h ?? 8.5, t = o.t ?? 1, L = o.lod | 0;
    w1kBox(S, -w / 2, 0, -t / 2, w / 2, h, t / 2, { tile: W1KTL.metal, c: .1, lod: L, seed: 80 }); if (!L) { for (const y of [h * .22, h * .5, h * .78]) w1kBox(S, -w / 2 + .4, y - .3, t / 2, w / 2 - .5, y + .3, t / 2 + .2, { tile: W1KTL.plate, c: .08, jit: .04, lod: L, seed: 81 + y });
      w1kBox(S, w / 2 - .5, .2, t / 2 - .02, w / 2 - .05, h - .2, t / 2 + .12, { tile: W1KTL.hazard, c: .03, lod: L }); }
    G.at(w / 2 + .02, 0, 0, Math.PI / 2); w1kGlowQuad(G, 0, h / 2, 0, .3, h - .4, 5, 2, h); G.pop(); },
  bolt(S, G, o = {}) { const L = o.lod | 0; w1kBox(S, -.9, -.25, -.25, .9, .25, .25, { tile: W1KTL.trim, c: .08, lod: L }); if (!L) w1kBox(S, .9, -.32, -.32, 1.1, .32, .32, { tile: W1KTL.metal, c: .05, lod: L }); },
  // the DOOR FRAME (round a w x h opening): hazard jamb faces, a carved lintel, chunky hinge blocks
  doorFrame(S, G, o = {}) { const w = o.w ?? 12, h = o.h ?? 8.5, L = o.lod | 0, f = 1;
    for (const sx of [-1, 1]) { w1kBox(S, sx * (w / 2) - (sx < 0 ? f : 0), 0, -.4, sx * (w / 2) + (sx > 0 ? f : 0), h, .5, { tile: W1KTL.ashlar, c: .12, jit: .12, lod: L, seed: 90 + sx });
      if (!L) { w1kBox(S, sx * (w / 2 + .05) - (sx < 0 ? .3 : 0), .3, .5, sx * (w / 2 + .05) + (sx > 0 ? .3 : 0), h - .3, .62, { tile: W1KTL.hazard, c: .02, lod: L }); for (const y of [1.5, h - 2]) w1kBox(S, sx * (w / 2 + f) - (sx < 0 ? .5 : 0), y, -.2, sx * (w / 2 + f) + (sx > 0 ? .5 : 0), y + 1, .7, { tile: W1KTL.metal, c: .08, lod: L }); } }
    w1kBox(S, -w / 2 - f - .3, h, -.5, w / 2 + f + .3, h + 1.4, .7, { tile: W1KTL.plate, c: .15, jit: .12, lod: L, seed: 95 }); G.at(0, h + .7, .72, 0); w1kGlowQuad(G, 0, 0, 0, w - 1, .2, 5, 2, h); G.pop(); },
  // 9 THE SPIRE (his cyan spire): a crown head with 4 glyph windows, stacked collars, a tapering mast in 3 stages with cyan strips and fins, a sharp tip (no ball)
  spire(S, G, o = {}) { const L = o.lod | 0, h = o.h ?? 16;
    w1kBox(S, -3, 0, -3, 3, 3.2, 3, { tile: W1KTL.ashlar, c: .2, jit: .15, lod: L, seed: 100 }); for (let k = 0; k < 4; k++) { G.at(0, 0, 0, k * Math.PI / 2); w1kGlowQuad(G, 0, 1.7, 3.02, 2.6, 1.6, 1, 3, 60, 100 + k); G.pop(); if (!L) { S.at(0, 0, 0, k * Math.PI / 2); w1kBox(S, -1.5, .7, 2.9, 1.5, .9, 3.25, { tile: W1KTL.metal, c: .04, lod: L }); w1kBox(S, -1.5, 2.5, 2.9, 1.5, 2.7, 3.25, { tile: W1KTL.metal, c: .04, lod: L }); S.pop(); } }
    w1kBox(S, -3.4, 3.2, -3.4, 3.4, 3.8, 3.4, { tile: W1KTL.trim, c: .12, lod: L });
    const st = [[2.2, 3.8, 4.4], [1.4, 8.2, 4], [.8, 12.2, h - 12.2 - 1.4]]; for (const [r, y, hh] of st) { w1kBox(S, -r, y, -r, r, y + hh, r, { tile: W1KTL.metal, c: .1, lod: L, seed: 110 + r }); w1kBox(S, -r - .35, y + hh - .4, -r - .35, r + .35, y + hh, r + .35, { tile: W1KTL.trim, c: .08, lod: L });
      for (let k = 0; k < 4; k++) { G.at(0, 0, 0, k * Math.PI / 2 + Math.PI / 4); w1kGlowQuad(G, 0, y + hh / 2, r * 1.42 - .1, .18, hh - .8, 2, 3, y); G.pop(); G.at(0, 0, 0, k * Math.PI / 2); w1kGlowQuad(G, 0, y + hh / 2, r + .02, .14, hh - .9, 2, 3, y); G.pop(); }
      if (!L && r > 1) for (let k = 0; k < 4; k++) { S.at(0, 0, 0, k * Math.PI / 2); w1kBox(S, -.12, y + .3, r, .12, y + hh - .6, r + .9, { tile: W1KTL.metal, c: .04, lod: L }); S.pop(); } }
    const ty = h - 1.4; S.poly([[0, h + 1.6, 0], [-.55, ty, .55], [.55, ty, .55]], [[0, 0], [1, 0], [.5, 1]], [W1KTL.metal, 0, 0, 0]); S.poly([[0, h + 1.6, 0], [.55, ty, .55], [.55, ty, -.55]], [[0, 0], [1, 0], [.5, 1]], [W1KTL.metal, 0, 0, 0]);
    S.poly([[0, h + 1.6, 0], [.55, ty, -.55], [-.55, ty, -.55]], [[0, 0], [1, 0], [.5, 1]], [W1KTL.metal, 0, 0, 0]); S.poly([[0, h + 1.6, 0], [-.55, ty, -.55], [-.55, ty, .55]], [[0, 0], [1, 0], [.5, 1]], [W1KTL.metal, 0, 0, 0]);
    for (let k = 0; k < 4; k++) { G.at(0, 0, 0, k * Math.PI / 2 + Math.PI / 4); G.poly([[-.06, ty, .78], [.06, ty, .78], [0, h + 1.5, .03]], [[0, 0], [1, 0], [.5, 1]], v => [2, 3, 60, 0]); G.pop(); } },   /* the tip's cyan edges */
  // 10 BEAM EMITTER: a gimbal collar on a post, 4 claw prongs round a recessed octagonal LENS (dark until its beam is on); faces +Z (toward its node)
  emitter(S, G, o = {}) { const L = o.lod | 0, side = o.side ?? 0;
    w1kBox(S, -.9, -2.2, -.9, .9, -1.1, .9, { tile: W1KTL.metal, c: .1, lod: L }); w1kBox(S, -1.3, -1.1, -1.3, 1.3, 1.1, 1.3, { tile: W1KTL.plate, c: .2, jit: .06, lod: L, seed: 120 });
    w1kBox(S, -.9, -.9, 1.25, .9, .9, 1.45, { tile: W1KTL.dark, c: 0, lod: 1 });
    for (let k = 0; k < 4; k++) { S.at(0, 0, 0); S.push(new THREE.Matrix4().makeRotationZ(k * Math.PI / 2 + Math.PI / 4)); S.push(new THREE.Matrix4().makeRotationX(-.35).setPosition(0, 1.05, 1.1)); w1kBox(S, -.18, -.18, 0, .18, .18, 1.6, { tile: W1KTL.trim, c: .06, lod: L }); S.pop(); S.pop(); S.pop(); }
    for (let k = 0; k < 8; k++) { const a0 = k * Math.PI / 4 + .07, a1 = (k + 1) * Math.PI / 4 - .07, ro = .84, ri = .52, pz = 1.47;   /* the LENS: a SEGMENTED RING of 8 lit facets round a dark iris (no disc) */
      G.poly([[ri * Math.cos(a0), ri * Math.sin(a0), pz], [ro * Math.cos(a0), ro * Math.sin(a0), pz], [ro * Math.cos(a1), ro * Math.sin(a1), pz], [ri * Math.cos(a1), ri * Math.sin(a1), pz]], [[.5 + ri * .6 * Math.cos(a0), .5 + ri * .6 * Math.sin(a0)], [.5 + .5 * Math.cos(a0), .5 + .5 * Math.sin(a0)], [.5 + .5 * Math.cos(a1), .5 + .5 * Math.sin(a1)], [.5 + ri * .6 * Math.cos(a1), .5 + ri * .6 * Math.sin(a1)]], v => [4, side, 60, k]); }
    if (!L) for (let k = 0; k < 6; k++) { S.at(0, 0, 0); S.push(new THREE.Matrix4().makeRotationZ(k * Math.PI / 3 + .3).setPosition(0, 0, 1.46)); w1kBox(S, -.07, 0, -.04, .07, .5, .03, { tile: W1KTL.metal, c: 0, lod: 1 }); S.pop(); S.pop(); }   /* the iris blades over the dark core */ },
  // 11 LAUNCHER SOCKET: the collar piece 4's launcher seats into (s m square): 8 bolted blocks round a recess, a cyan ring strip
  socket(S, G, o = {}) { const s = o.s ?? 4, L = o.lod | 0, r = s / 2; w1kBox(S, -r + .3, -.05, -r + .3, r - .3, .02, r - .3, { tile: W1KTL.grate, c: 0, lod: 1 });
    for (let k = 0; k < 4; k++) { S.at(0, 0, 0, k * Math.PI / 2); w1kBox(S, -r, 0, r - .4, r - .4, .35, r + .2, { tile: W1KTL.metal, c: .08, lod: L, seed: 130 + k }); if (!L) for (const x of [-r + .5, r - .9]) w1kBox(S, x - .15, .35, r - .25, x + .15, .45, r + .05, { tile: W1KTL.trim, c: .03, lod: L }); S.pop();
      G.at(0, 0, 0, k * Math.PI / 2); G.push(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); w1kGlowQuad(G, 0, -(r - .55), .04, s - 1.2, .12, 3, 3, 60); G.pop(); G.pop(); } },
  // 13 NEON GUARD RAIL (his pink rails round the ledges): a stone kerb, dark metal posts every 2 m, a PINK neon top rail + a thinner mid rail (len along X)
  rail(S, G, o = {}) { const len = o.len ?? 8, L = o.lod | 0, h = 1.1, side = o.side ?? 0; w1kBox(S, -len / 2, 0, -.2, len / 2, .25, .2, { tile: W1KTL.ashlar, c: .06, jit: .05, lod: L, seed: 150 });
    for (let x = -len / 2 + .1; x <= len / 2 - .05; x += Math.min(2, len - .2)) w1kBox(S, x - .08, .25, -.08, x + .08, h, .08, { tile: W1KTL.metal, c: L ? 0 : .02, lod: L });
    w1kGlowBar(G, 0, h, 0, len, .14, 0, side, 150, o.hh); if (!L) w1kGlowBar(G, 0, .65, 0, len, .06, 0, side, 151, o.hh); },
  // 14 DOOR NICHE (his small lit doorways round the base): a stepped stone surround, a recessed CYAN panel that scans, a hazard sill
  niche(S, G, o = {}) { const w = o.w ?? 2, h = o.h ?? 3, L = o.lod | 0; w1kBox(S, -w / 2 - .5, 0, -.6, w / 2 + .5, h + .6, .1, { tile: W1KTL.ashlar, c: .12, jit: .1, lod: L, seed: 160 });
    w1kBox(S, -w / 2, .2, -.4, w / 2, h, .12, { tile: W1KTL.dark, c: 0, lod: 1 }); if (!L) { w1kBox(S, -w / 2 - .15, h, -.2, w / 2 + .15, h + .25, .3, { tile: W1KTL.trim, c: .05, lod: L }); w1kBox(S, -w / 2, 0, .1, w / 2, .2, .5, { tile: W1KTL.hazard, c: .03, lod: L }); }
    w1kGlowQuad(G, 0, h / 2 + .1, .14, w - .3, h - .4, 6, 3, h, 160); },
  // 12 HIVE ROOM parts (the inside, finished): a floor GRATE tile (4 x 4), a wall RIB (h tall) with a cyan cable strip, a ceiling cable TRAY with lamp strips
  grate(S, G, o = {}) { w1kBox(S, -2, 0, -2, 2, .15, 2, { tile: W1KTL.grate, c: .03, lod: o.lod | 0 }); if (!o.lod) w1kBox(S, -2, 0, -2.05, 2, .2, -1.9, { tile: W1KTL.metal, c: .02, lod: 0 }); },
  rib(S, G, o = {}) { const h = o.h ?? 8.5, L = o.lod | 0; w1kBox(S, -.5, 0, 0, .5, h, 1.1, { tile: W1KTL.stone, c: .12, jit: .1, lod: L, seed: 140 }); w1kBox(S, -.7, h - 1.2, 0, .7, h, 1.6, { tile: W1KTL.ashlar, c: .1, lod: L, seed: 141 });
    w1kGlowQuad(G, 0, h / 2 - .5, 1.12, .16, h - 2.4, 2, 3, h / 2); },
  tray(S, G, o = {}) { const len = o.len ?? 8, L = o.lod | 0; w1kBox(S, -len / 2, -.5, -.6, len / 2, 0, .6, { tile: W1KTL.metal, c: .05, lod: L }); if (!L) for (let x = -len / 2 + 1; x < len / 2; x += 2) w1kBox(S, x - .08, 0, -.1, x + .08, 1, .1, { tile: W1KTL.trim, c: 0, lod: 1 });
    G.at(0, -.52, 0, 0); G.push(new THREE.Matrix4().makeRotationX(Math.PI / 2)); w1kGlowQuad(G, 0, 0, 0, len - .4, .3, 3, 3, 8); G.pop(); G.pop(); },
};
// ---- THE TWO MASTERS (per tower instance a clone: one program each, its own 4 state floats)
function w1kStoneMat() { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: W1KATL(), roughness: .8, metalness: .12, emissive: 0x150c22, emissiveIntensity: 1 }); m.userData.noAccent = 1;   /* a faint violet self-light: the stone never goes pitch black at night */
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec4 aE; varying vec4 vKE; varying vec2 vKU;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vKE = aE; vKU = uv;');
    sh.fragmentShader = 'varying vec4 vKE; varying vec2 vKU;\n' + sh.fragmentShader.replace('#include <map_fragment>', `{ vec2 m = vKU / 4.; float tl = floor(vKE.x + .5); vec2 o = vec2(mod(tl, 4.), floor(tl / 4.)) * .25;
        vec2 q = o + (.004 + fract(m + vKE.w * vec2(.37, .61)) * .242); vec4 tc = textureGrad(map, vec2(q.x, 1. - q.y), dFdx(m) * .242, dFdy(m) * .242); diffuseColor *= tc; }`); };   /* the atlas TILED inside its tile (metre UVs, seeded offset) */
  m.customProgramCacheKey = () => 'w1kStone'; return m; }
function w1kGlowMat() { const U = { uA: { value: 0 }, uB: { value: 0 }, uO: { value: 0 }, uT: { value: 0 }, uTop: { value: 60 }, uGly: { value: W1KGLY() } }, m = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, side: THREE.DoubleSide });
  m.userData.U = U; m.userData.noAccent = 1;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec4 aE; varying vec4 vKE; varying vec2 vKU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKE = aE; vKU = uv;');
    sh.fragmentShader = 'uniform float uA, uB, uO, uT, uTop; uniform sampler2D uGly; varying vec4 vKE; varying vec2 vKU;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float kd = vKE.x, sd = vKE.y, hh = vKE.z, sdv = vKE.w;
        float pw = sd < .5 ? uA : sd < 1.5 ? uB : sd < 2.5 ? uO : max(uA, uB);                          /* this element's power (plain compares) */
        float lit = smoothstep(0., .1, pw * 1.15 - (1. - clamp(hh / uTop, 0., 1.)));                         /* the light runs DOWN from the top as it powers */
        float fl = .6 + .4 * sin(uT * 7.1 + sdv * 3.7 + hh) * sin(uT * 2.3 + hh * .4);                      /* a dead element's sputter */
        vec3 PK = vec3(2.7, .42, 1.6), WH = vec3(2.9, 2.3, 2.8), CY = vec3(.3, 1.9, 2.6), DC = vec3(.04, .22, .3), DP = vec3(.16, .03, .1);
        vec3 c = vec3(0.);
        if (kd < .5) { float wave = .55 + .45 * sin(uT * 3.2 - hh * .35 + sdv); c = mix(DP * fl, mix(PK, WH, .18 * wave) * (.75 + .35 * wave), lit); }   /* BAND: pink, a pulse climbing the tower */
        else if (kd < 1.5) { float cl = mod(floor(sdv * 5.3 + uT * (.45 + .1 * fract(sdv * .7)) + sdv), 16.), sw = fract(sdv * 5.3 + uT * (.45 + .1 * fract(sdv * .7)) + sdv);
          vec2 g = (vec2(mod(cl, 4.), 3. - floor(cl / 4.)) + clamp(vKU, .04, .96)) * .25; float gl = texture2D(uGly, g).r, scan = .85 + .15 * sin(vKU.y * 90. - uT * 6.), blink = sw > .94 ? .3 : 1.;
          vec3 bg = mix(vec3(.01, .04, .06), vec3(.18, .03, .12), lit), fg = mix(CY * .55 * fl, mix(PK, WH, .35), lit);
          c = (bg + fg * gl * blink) * scan + fg * .06 * (1. - length(vKU - .5)); }                         /* SCREEN: an animated glyph, swaps with a blink */
        else if (kd < 2.5) { c = CY * (.75 + .25 * sin(uT * 1.3 + hh * .2 + sdv)) * mix(.7, 1.15, max(uA, uB)); }   /* CYAN STRIP: the machine's own trim, breathing */
        else if (kd < 3.5) { c = mix(DC * fl * 1.5, PK * .8, max(uA, uB) * .5 + uO * .5); }                         /* RIM */
        else if (kd < 4.5) { float r = length(vKU - .5); c = mix(vec3(.02, .02, .03), mix(WH, PK, smoothstep(.1, .5, r)) * (1.1 + .3 * sin(uT * 9.)), pw); }   /* LENS */
        else if (kd < 5.5) { float run = fract(hh * .05 - uT * .6); c = mix(DC * fl, mix(PK, WH, .3 + .3 * sin(uT * 8.)), uO) + PK * uO * smoothstep(.0, .08, run) * (1. - smoothstep(.08, .3, run)) * .5; }   /* SEAM */
        else { float sc = fract(vKU.y * 1.5 - uT * .35 + sdv); c = CY * (.22 + .5 * vKU.y * vKU.y) * (.85 + .15 * sin(vKU.y * 70. + uT * 3.)) + CY * .5 * smoothstep(.93, 1., sc); }   /* PANEL: a lit doorway, a scan rising */
        diffuseColor.rgb = c; }`); };
  m.customProgramCacheKey = () => 'w1kGlow'; return m; }
// build a part into its own two meshes (the sheet; the tower merges many parts per master instead)
function w1kPartMesh(name, o, mats) { const S = w1kAcc(false), G = w1kAcc(true); W1KPARTS[name](S, G, o); const g1 = S.done(), g2 = G.done(), out = new THREE.Group(); out.name = 'w1kpart:' + name; let tris = 0, draws = 0;
  if (g1) { const m = new THREE.Mesh(g1, mats.stone); m.castShadow = m.receiveShadow = true; out.add(m); tris += g1.index.count / 3; draws++; } if (g2) { const m = new THREE.Mesh(g2, mats.glow); out.add(m); tris += g2.index.count / 3; draws++; }
  out.userData.cost = { draws, tris: Math.round(tris) }; return out; }
// ---------------------------------------------------------------- THE PARTS SHEET (?sb=w1core&sheet): every part on a shelf; the far-LOD copy behind it
const W1KSHEET = [   // [name, opts, the shelf slot width (m), the camera size]
  ['panel', { w: 4, h: 5 }, 6, 5], ['buttress', { h: 10 }, 5, 10], ['band', { len: 8 }, 10, 5], ['screen', { w: 3 }, 5, 3.5], ['screen', { w: 3, round: 1, side: 1 }, 5, 3.5], ['shutter', {}, 4, 3.5],
  ['lip', { len: 8 }, 10, 5], ['steps', { w: 8 }, 10, 6], ['doorLeaf', {}, 8, 8.5], ['bolt', {}, 4, 2.5], ['doorFrame', {}, 16, 10], ['spire', {}, 9, 18], ['emitter', {}, 5, 4], ['socket', {}, 6, 4],
  ['rail', { len: 8 }, 10, 3], ['niche', {}, 5, 4], ['grate', {}, 6, 4], ['rib', {}, 4, 8.5], ['tray', { len: 8 }, 10, 4]];
function w1kSheetBuild() { W1KP.built = true; const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 200, c = new THREE.Vector3(P.pos.x, Y, P.pos.z), mats = { stone: w1kStoneMat(), glow: w1kGlowMat() }; W1KP.mats = mats; W1KP.Y = Y; W1KP.c = c;
  const tot = W1KSHEET.reduce((a, r) => a + r[2], 0), Wd = tot + 10; const dm = new THREE.MeshStandardMaterial({ color: 0x6e6680, roughness: .8, metalness: .2 }); dm.userData.noAccent = 1;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(Wd, 2, 70), dm); deck.position.set(c.x, Y - 1, c.z); deck.receiveShadow = true; scene.add(deck); STATIC.push({ min: new THREE.Vector3(c.x - Wd / 2, Y - 2, c.z - 35), max: new THREE.Vector3(c.x + Wd / 2, Y, c.z + 35), m: deck, surf: 'metal' });
  let x = c.x - tot / 2; for (const [name, o, slot, sz] of W1KSHEET) { const cx = x + slot / 2; x += slot;
    const raise = ['band', 'screen', 'shutter', 'bolt', 'emitter', 'tray'].includes(name) ? 2.5 : name === 'lip' ? 2 : 0;   /* wall-mounted parts float at eye height on the shelf (their backs show too) */
    const full = w1kPartMesh(name, Object.assign({}, o, { lod: 0 }), mats), far = w1kPartMesh(name, Object.assign({}, o, { lod: 1 }), mats);
    full.position.set(cx, Y + raise, c.z); far.position.set(cx, Y + raise, c.z - 16);   /* the far LOD BEHIND each part (its face looks +Z, toward her) */ scene.add(full, far);
    W1KP.items.push({ name: name + (o.round ? ' (round)' : ''), at: [cx, Y + raise, c.z], sz, full: full.userData.cost, far: far.userData.cost, g: full, gf: far }); }
  try { warmObj(W1KP.items[0].g); } catch (e) {}
  P.pos.set(c.x, Y + .2, c.z + 18); P.vel.set(0, 0, 0); P.yaw = camYaw = Math.PI; P.safe = P.pos.clone(); P.grounded = true; W1KP.home = P.pos.clone(); }
function w1kSheetTick(dt) { const U = W1KP.mats.glow.userData.U, st = W1KP.st, e = (k, on) => on ? Math.min(1, k + dt / 2) : Math.max(0, k - dt / .5);
  U.uA.value = e(U.uA.value, st !== 'dead'); U.uB.value = e(U.uB.value, st === 'full' || st === 'open'); U.uO.value = e(U.uO.value, st === 'open'); U.uT.value = clock;
  const P = player; if (P.pos.y < W1KP.Y - 30) { P.pos.copy(W1KP.home); P.vel.set(0, 0, 0); } if (P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 2.5); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1KP.sheet && !W1KP.built && model && !selecting) w1kSheetBuild(); if (W1KP.built && !selecting) { w1kSheetTick(dt); if (scene.fog) { scene.fog.near = Math.max(scene.fog.near, 160); scene.fog.far = Math.max(scene.fog.far, 700); } } }
  catch (e) { if (!W1KP.err) { W1KP.err = String(e && e.message || e); console.warn('w1kparts', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1kparts = { W1KP, W1KPARTS, W1KSHEET, mesh: w1kPartMesh, state: s => { W1KP.st = s; } };
  if (!W1KP.sheet || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'W1 CORE PARTS: POWER ' + W1KP.st.toUpperCase() + ' (tap: dead -> half -> full -> open)'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const o = ['dead', 'half', 'full', 'open']; W1KP.st = o[(o.indexOf(W1KP.st) + 1) % 4]; l(); }); perfRow('DEBUG', b); }, 0);
