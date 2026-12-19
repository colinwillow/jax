// ---------------------------------------------------------------- WORLD 1, PIECE 2: THE GRAVITY CUBE world + its power node (docs/WORLD1_BEATS.md, PIECE SPECS 2).
// A 48 m rounded cube (r 2.5) floating in a sector, with its OWN GRAVITY: one GF.orb body (00b gravOrbit, the orbit sandbox's rules -- capture when it pulls
// 1.25x the world, ~7 m off its skin; her frame turns onto it at 5 rad/s, momentum / heading / camera carried; TOUCH within 1.2 m always captures). She walks
// all 6 faces. The POWER NODE sits on the face hidden from the tower (-x in the sector frame): touch it or shoot it -> nodeLit 'cube' (secBeat). A SOCKET on
// the top face for piece 4's launcher (inst.socket). Dressed as a little world: voxel buildings (stepped tiers, painted facades, self-lit windows), pink neon
// trim + panel lines, two pink orbit rings.
// REUSABLE: w1CubeBuild(table, { origin, rotY, sec }) -- everything is relative to the sector origin + rotation; ids namespaced by sec. GF.orb bodies are
// axis-aligned rounded boxes, so the cube's CENTRE follows the full rotY but its faces / props snap to the nearest quarter turn (keep sector rotY at 90 deg steps).
// SANDBOX ?sb=w1cube: a stand-in slab (480 m sector frame, only the part under the cube) + a stand-in 60 m tower with a stand-in pad (pieces 1 / 4 own the real
// ones) that flies her to the near face. Perf panel MISC: the W1 CUBE rows. Budget (spec): <= 15 draws, <= 30k tris.
const W1C = { sb: /[?&]sb=w1cube\b/.test(location.search), built: false, err: 0, insts: [], rot: 0, origin: [0, 520, -300], night: false, dress: true, rings: true,
  stand: [], fl: null, log: [], fallT: null };
// THE PLACEMENT TABLE (the sector's frame: origin = slab top centre, +Y up, +X east, +Z north). Faces: '+x' faces the tower (near), '-x' is hidden from it.
// bld rows: [face, u, v, w, d, tiers: [[h, inset], ...]] -- u / v on the face's tangent axes (FACEB), w / d its footprint, each tier h tall, inset from the last.
const W1CUBE = { id: 'cube', c: [-80, 119, 40], h: 24, r: 2.5,
  node: { face: '-x', u: 0, v: 0 },
  socket: { face: '+y', u: 0, v: 0 },
  rings: [{ R: 47, tube: .32, tilt: [.42, .18], spin: .05 }, { R: 52, tube: .22, tilt: [-.3, .55], spin: -.035 }],
  bld: [
    // +y TOP: the launcher's plaza in the middle, a ring of low blocks round it
    ['+y', -13, -12, 8, 7, [[5, 0], [3, 1.2]]], ['+y', 13, -13, 7, 8, [[8, 0], [4, 1.5]]], ['+y', -14, 12, 7, 9, [[4, 0]]], ['+y', 12, 14, 9, 6, [[6, 0], [3, 1.4], [2, 1]]],
    ['+y', 0, -16, 5, 4, [[3, 0]]],
    // +x NEAR (her landing face): low + open, a lane down the middle
    ['+x', -12, -12, 7, 7, [[4, 0]]], ['+x', 12, -13, 8, 6, [[6, 0], [3, 1.2]]], ['+x', -14, 11, 6, 8, [[9, 0], [4, 1.3]]], ['+x', 14, 13, 6, 6, [[5, 0]]],
    // +z: a taller block street
    ['+z', -11, -10, 8, 8, [[12, 0], [6, 1.5], [3, 1.2]]], ['+z', 7, -12, 6, 7, [[7, 0]]], ['+z', -12, 10, 7, 7, [[6, 0], [4, 1.2]]], ['+z', 10, 9, 9, 9, [[10, 0], [5, 2]]], ['+z', -1, 1, 4, 4, [[3, 0]]],
    // -z
    ['-z', -10, -11, 9, 7, [[8, 0], [4, 1.6]]], ['-z', 12, -10, 7, 9, [[5, 0]]], ['-z', -13, 12, 6, 6, [[11, 0], [5, 1.2]]], ['-z', 9, 11, 8, 7, [[7, 0], [3, 1.5], [2, .8]]],
    // -y BOTTOM (hangs over the slab): a few deep blocks, a hanging city
    ['-y', -10, -10, 8, 8, [[9, 0], [5, 1.5]]], ['-y', 11, -9, 7, 7, [[6, 0]]], ['-y', -9, 11, 7, 9, [[5, 0], [3, 1]]], ['-y', 12, 12, 8, 7, [[12, 0], [6, 1.5], [3, 1]]],
    // -x HIDDEN (the node's face): two flanking towers frame the node plaza
    ['-x', -13, -11, 7, 8, [[10, 0], [5, 1.4]]], ['-x', 13, -12, 7, 7, [[7, 0], [3, 1.2]]], ['-x', -12, 13, 8, 6, [[6, 0]]], ['-x', 12, 12, 7, 8, [[13, 0], [6, 1.5], [3, 1]]],
  ],
  // pink panel lines on every face: a border square at 'inset' from the flat edge + the circuit runs [face, u0, v0, u1, v1]
  lines: { inset: 1.2, runs: [['-x', -18, 0, -3.5, 0], ['-x', 3.5, 0, 18, 0], ['-x', 0, -18, 0, -3.5], ['-x', 0, 3.5, 0, 18], ['+y', -18, 0, -4.5, 0], ['+y', 4.5, 0, 18, 0],
    ['+x', 0, -18, 0, 18], ['+z', -18, -4, 18, -4], ['-z', -4, -18, -4, 18], ['-y', -18, 2, 18, 2]] } };
// face bases: n (out), t1 (u), t2 (v), in the cube's own (quarter-snapped) frame
const W1CFACE = { '+x': [[1, 0, 0], [0, 0, 1], [0, 1, 0]], '-x': [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], '+y': [[0, 1, 0], [1, 0, 0], [0, 0, 1]], '-y': [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  '+z': [[0, 0, 1], [1, 0, 0], [0, 1, 0]], '-z': [[0, 0, -1], [1, 0, 0], [0, 1, 0]] };
const W1CV = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function w1cRng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---- HAND-PAINTED TEXTURES (canvas, seeded so every load paints the same): carved purple stone slabs for the cube's skin + roofs; facades with windows
function w1cPaintStone() { const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), R = w1cRng(7), S = N / 4;
  g.fillStyle = '#1a1226'; g.fillRect(0, 0, N, N);
  const wrap = fn => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } };
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = c * S + (r % 2 ? S / 2 : 0), y = r * S, t = R(), l = 22 + t * 14, hue = 268 + R() * 18;
    wrap(() => { const gr = g.createLinearGradient(x, y, x + S, y + S); gr.addColorStop(0, `hsl(${hue},28%,${l + 7}%)`); gr.addColorStop(1, `hsl(${hue - 6},30%,${l - 5}%)`);
      g.fillStyle = gr; g.fillRect(x + 3, y + 3, S - 6, S - 6);
      g.fillStyle = `hsla(${hue},30%,${l + 22}%,.55)`; g.fillRect(x + 3, y + 3, S - 6, 3); g.fillRect(x + 3, y + 3, 3, S - 6);   // the lit bevel (top-left)
      g.fillStyle = 'rgba(8,4,14,.6)'; g.fillRect(x + 3, y + S - 6, S - 6, 3); g.fillRect(x + S - 6, y + 3, 3, S - 6);          // the shadow bevel
      for (let k = 0; k < 3; k++) if (R() < .5) { const cx = x + 3 + (R() < .5 ? 0 : S - 6), cy = y + 3 + (R() < .5 ? 0 : S - 6), q = 6 + R() * 14;   // chipped corners
        g.fillStyle = 'rgba(12,6,20,.85)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx > x + S / 2 ? -q : q), cy); g.lineTo(cx, cy + (cy > y + S / 2 ? -q : q) * (.6 + R() * .6)); g.fill(); }
      if (R() < .6) { g.strokeStyle = 'rgba(10,5,18,.7)'; g.lineWidth = 1.4; g.beginPath(); let px = x + 10 + R() * (S - 20), py = y + 6; g.moveTo(px, py);   // a crack
        for (let k = 0; k < 7; k++) { px += (R() - .5) * 16; py += 4 + R() * 12; g.lineTo(px, Math.min(py, y + S - 6)); } g.stroke(); }
      for (let k = 0; k < 140; k++) { g.fillStyle = R() < .5 ? `rgba(255,220,255,${R() * .06})` : `rgba(0,0,0,${R() * .14})`; g.fillRect(x + R() * S, y + R() * S, 1 + R() * 3, 1 + R() * 3); } });   // grain
  }
  for (let k = 0; k < 10; k++) { const x = R() * N, y = R() * N, rr = 20 + R() * 60, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(10,6,16,.35)'); gr.addColorStop(1, 'rgba(10,6,16,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }   // grime
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// a facade tile (8 m x 8 m: 2 storeys of 3 windows) + its self-lit windows (the emissive map: some pink, some pale violet, some dark)
function w1cPaintFacade() { const N = 512, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = b.width = b.height = N;
  const g = a.getContext('2d'), e = b.getContext('2d'), R = w1cRng(21);
  g.fillStyle = '#4a3868'; g.fillRect(0, 0, N, N); e.fillStyle = '#000'; e.fillRect(0, 0, N, N);
  for (let k = 0; k < 900; k++) { g.fillStyle = R() < .5 ? `rgba(200,170,255,${R() * .07})` : `rgba(0,0,0,${R() * .16})`; g.fillRect(R() * N, R() * N, 2 + R() * 5, 1 + R() * 3); }
  for (let r = 0; r < 8; r++) { g.fillStyle = 'rgba(10,6,18,.35)'; g.fillRect(0, r * 64 + 62, N, 2); }                     // block courses (the voxel look)
  for (let c = 0; c < 8; c++) { g.fillStyle = 'rgba(10,6,18,.22)'; g.fillRect(c * 64 + (c % 2) * 3, 0, 2, N); }
  for (let s = 0; s < 2; s++) { g.fillStyle = 'rgba(70,50,96,.9)'; g.fillRect(0, s * 256 + 236, N, 14); g.fillStyle = 'rgba(160,130,200,.35)'; g.fillRect(0, s * 256 + 236, N, 3);   // a ledge per storey
    for (let w = 0; w < 3; w++) { const x = 40 + w * 160, y = s * 256 + 60, W = 104, H = 140, lit = R(), col = lit < .38 ? [255, 90, 200] : lit < .7 ? [205, 175, 255] : null;
      g.fillStyle = '#120c1c'; g.fillRect(x - 8, y - 8, W + 16, H + 16); g.fillStyle = '#4a3a66'; g.fillRect(x - 8, y - 8, W + 16, 5);    // frame
      const gl = g.createLinearGradient(x, y, x + W, y + H); gl.addColorStop(0, col ? `rgb(${col[0] * .5},${col[1] * .45},${col[2] * .55})` : '#1d1a30'); gl.addColorStop(1, '#0c0a16'); g.fillStyle = gl; g.fillRect(x, y, W, H);
      g.fillStyle = '#120c1c'; g.fillRect(x + W / 2 - 3, y, 6, H); g.fillRect(x, y + H * .45, W, 5);                                     // mullions
      if (col) { const ge = e.createLinearGradient(x, y, x, y + H); ge.addColorStop(0, `rgb(${col[0]},${col[1]},${col[2]})`); ge.addColorStop(1, `rgb(${col[0] * .55 | 0},${col[1] * .5 | 0},${col[2] * .6 | 0})`);
        e.fillStyle = ge; e.fillRect(x, y, W, H); e.fillStyle = '#000'; e.fillRect(x + W / 2 - 3, y, 6, H); e.fillRect(x, y + H * .45, W, 5);
        if (R() < .5) { e.fillStyle = 'rgba(0,0,0,.7)'; e.fillRect(x + R() * W * .5, y + H * .5, W * .4, H * .5); } } } }   // a blind half down
  const mk = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return { map: mk(a), em: mk(b) }; }

// ---- GEOMETRY: a non-indexed builder (position / normal / uv), merged per material
function w1cG() { return { p: [], n: [], u: [] }; }
function w1cQuad(G, a, b, c, d, n, ua, ub, uc, ud) { for (const [P, U] of [[a, ua], [b, ub], [c, uc], [a, ua], [c, uc], [d, ud]]) { G.p.push(P.x, P.y, P.z); G.n.push(n.x, n.y, n.z); G.u.push(U[0], U[1]); } }
function w1cGeo(G) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); return g; }
// an axis-aligned box (lo, hi) whose 'up' is axis ua (sign us): the side faces get facade UVs (u along the face, v up from 'base'), the cap gets roof UVs.
// side faces go into Gs, caps into Gc (two materials). tile = metres per texture repeat.
function w1cBox(Gs, Gc, lo, hi, ua, us, base, tile) { const ax = ['x', 'y', 'z'];
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const n = new THREE.Vector3(); n[ax[k]] = s; const o = [0, 1, 2].filter(i => i !== k), A = ax[o[0]], B = ax[o[1]], f = s > 0 ? hi[ax[k]] : lo[ax[k]];
    const P = (a, b) => { const v = new THREE.Vector3(); v[ax[k]] = f; v[A] = a; v[B] = b; return v; };
    let c0 = P(lo[A], lo[B]), c1 = P(hi[A], lo[B]), c2 = P(hi[A], hi[B]), c3 = P(lo[A], hi[B]);
    if (new THREE.Vector3().subVectors(c1, c0).cross(new THREE.Vector3().subVectors(c2, c0)).dot(n) < 0) [c1, c3] = [c3, c1];   // CCW seen from outside
    const uvOf = v => { if (k === ua) return [v[A] / tile, v[B] / tile]; const hz = ax[[0, 1, 2].find(i => i !== k && i !== ua)]; return [(v[hz] * (s > 0 ? 1 : -1) * (k === 0 ? -1 : 1)) / tile, (us * v[ax[ua]] - base) / tile]; };
    w1cQuad(k === ua ? Gc : Gs, c0, c1, c2, c3, n, uvOf(c0), uvOf(c1), uvOf(c2), uvOf(c3)); } }
// the rounded cube's skin: per face a grid on vals x vals, pushed out onto the rounded box (the same shape orbDist measures); 7 x 7 quads a face, ~590 tris
function w1cRoundCube(h, r, tile) { const hi = h - r, K = 3, vals = []; for (let i = K; i >= 1; i--) vals.push(-hi - r * Math.sin(Math.PI / 2 * i / K)); vals.push(-hi, hi); for (let i = 1; i <= K; i++) vals.push(hi + r * Math.sin(Math.PI / 2 * i / K));
  const G = w1cG(), q = new THREE.Vector3(), d = new THREE.Vector3();
  const proj = v => { q.set(Math.max(-hi, Math.min(hi, v.x)), Math.max(-hi, Math.min(hi, v.y)), Math.max(-hi, Math.min(hi, v.z))); d.subVectors(v, q); const L = d.length(); const n = L > 1e-6 ? d.clone().divideScalar(L) : new THREE.Vector3(0, 1, 0); return [q.clone().addScaledVector(n, r), n]; };
  for (const f of Object.values(W1CFACE)) { const N = W1CV(f[0]), T1 = W1CV(f[1]), T2 = W1CV(f[2]), flip = N.clone().cross(T1).dot(T2) < 0;
    const pt = (a, b) => { const v = N.clone().multiplyScalar(h).addScaledVector(T1, a).addScaledVector(T2, b); const [p, n] = proj(v); return { p, n, uv: [a / tile, b / tile] }; };
    for (let i = 0; i < vals.length - 1; i++) for (let j = 0; j < vals.length - 1; j++) { let A = pt(vals[i], vals[j]), B = pt(vals[i + 1], vals[j]), C = pt(vals[i + 1], vals[j + 1]), D = pt(vals[i], vals[j + 1]); if (!flip) [B, D] = [D, B];
      for (const V of [A, B, C, A, C, D]) { G.p.push(V.p.x, V.p.y, V.p.z); G.n.push(V.n.x, V.n.y, V.n.z); G.u.push(V.uv[0], V.uv[1]); } } }
  return w1cGeo(G); }
// a thin strip ON a face from (u0, v0) to (u1, v1), width w, lifted lift m (the panel lines / neon on the ground)
function w1cFaceStrip(G, F, h, u0, v0, u1, v1, w, lift) { const N = W1CV(F[0]), T1 = W1CV(F[1]), T2 = W1CV(F[2]);
  const at = (u, v) => N.clone().multiplyScalar(h + lift).addScaledVector(T1, u).addScaledVector(T2, v), du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv) || 1, pu = -dv / L * w / 2, pv = du / L * w / 2;
  let a = at(u0 + pu, v0 + pv), b = at(u0 - pu, v0 - pv), c = at(u1 - pu, v1 - pv), d = at(u1 + pu, v1 + pv); if (new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).dot(N) < 0) [b, d] = [d, b];
  w1cQuad(G, a, b, c, d, N, [0, 0], [1, 0], [1, 1], [0, 1]); }
// an axis-aligned box from a face point: footprint (u, v, w, d), from height y0 to y1 off the face -> { lo, hi } in the cube frame
function w1cFaceBox(F, h, u, v, w, d, y0, y1) { const N = W1CV(F[0]), T1 = W1CV(F[1]), T2 = W1CV(F[2]), lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate();
  for (const a of [-w / 2, w / 2]) for (const b of [-d / 2, d / 2]) for (const y of [y0, y1]) { const p = N.clone().multiplyScalar(h + y).addScaledVector(T1, u + a).addScaledVector(T2, v + b); lo.min(p); hi.max(p); }
  return { lo, hi }; }
const w1cAx = F => F[0][0] ? 0 : F[0][1] ? 1 : 2, w1cSg = F => F[0][0] + F[0][1] + F[0][2];

// ---- THE SHARED GRAVITY: one GF.orb for every World 1 body (the cube here, the sphere piece too). The spec's numbers (O.R 10, O.B 5, hyst 1.25, turn 5);
// the WORLD pulls in full everywhere (ceil far above), so a body captures her only near its skin (~7 m) and lets go ~8.6 m out.
function w1OrbAdd(B, slabY, home) { if (!GF.orb) { GF.orb = { bodies: [], ws: [], own: 'world', y0: slabY, ceil: 4000, band: 12, R: 10, B: 5, gC: 2, hyst: 1.25, touch: 1.2, drift: .12, turn: 5, turnAcc: 18, wOwn: 1, ww: 1, wc: 0, log: [], home: home.clone() };
    GF.g = 1; GF.rc.lift = 0; GF.cube.c.copy(B.c); GF.cube.h = B.h; GF.cube.r = B.r; GF.hs = B.h; }
  GF.orb.bodies.push(B); return GF.orb.bodies.length - 1; }
function w1OrbDrop(B) { const O = GF.orb; if (!O) return; const i = O.bodies.indexOf(B); if (i < 0) return; if (O.own === i) orbFlat(true); else if (typeof O.own === 'number' && O.own > i) O.own--; O.bodies.splice(i, 1); }

// ---- THE BUILDER
function w1CubeBuild(T, opt) { const O = opt.origin.clone(), rotY = opt.rotY || 0, q = ((Math.round(rotY / (Math.PI / 2)) % 4) + 4) % 4, sec = opt.sec || 's01', id = sec + ':' + T.id;
  const c = W1CV(T.c).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(O), h = T.h, r = T.r;
  const I = { id, sec, T, c, h, r, q, statics: [], meshes: [], lit: false, litT: 0, g: new THREE.Group(), draws: 0, tris: 0 };
  I.g.position.copy(c); I.g.rotation.y = q * Math.PI / 2; I.g.updateMatrixWorld(true); scene.add(I.g);
  const toW = v => v.clone().applyQuaternion(I.g.quaternion).add(c), toWDir = v => { const w = v.clone().applyQuaternion(I.g.quaternion); w.x = Math.round(w.x); w.y = Math.round(w.y); w.z = Math.round(w.z); return w; };
  const stat = (lo, hi, extra) => { const a = toW(lo), b = toW(hi), B = Object.assign({ min: a.clone().min(b), max: a.clone().max(b), m: null }, extra || {}); STATIC.push(B); I.statics.push(B); return B; };
  const tex = W1C.tex || (W1C.tex = { stone: w1cPaintStone(), fac: w1cPaintFacade() });
  const M = W1C.mats || (W1C.mats = {
    skin: new THREE.MeshStandardMaterial({ map: tex.stone, roughness: .82, metalness: .08, color: 0x9c80c4, emissive: 0x1a0c2c, emissiveIntensity: 1 }),
    fac: new THREE.MeshStandardMaterial({ map: tex.fac.map, emissiveMap: tex.fac.em, emissive: 0xffffff, emissiveIntensity: .9, roughness: .7, metalness: .1 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x2c2638, roughness: .4, metalness: .75 }),
    neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .5, 1.8), toneMapped: false }),
    ring: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .45, 1.6), toneMapped: false }) });
  const add = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; (parent || I.g).add(m); I.meshes.push(m); return m; };
  // the skin + its body (bullets / rockets / enemies stop on its box; she skips it while it owns her: cz)
  I.skin = add(w1cRoundCube(h, r, 8), M.skin);
  I.body = { c: c.clone(), h, r, mesh: I.skin, w1: id };
  stat(new THREE.Vector3(-h, -h, -h), new THREE.Vector3(h, h, h), { cz: 1, w1: id });
  // the buildings: stepped tiers, each a STATIC box (she wall-runs / stands on them in her turned frame: on a face her frame is axis-aligned)
  const Gs = w1cG(), Gc = w1cG(), Gn = w1cG(), Gm = w1cG();
  for (const [fk, u, v, w, d, tiers] of T.bld) { const F = W1CFACE[fk], ua = w1cAx(F), us = w1cSg(F); let y = 0, W = w, D = d;
    for (const [th, inset] of tiers) { W -= inset * 2; D -= inset * 2; const { lo, hi } = w1cFaceBox(F, h, u, v, W, D, y - (y === 0 ? .3 : 0), y + th);
      w1cBox(Gs, Gc, lo, hi, ua, us, h, 8); stat(lo, hi, { surf: 'concrete' });
      const tp = y + th + .02, e = .18;   // pink neon round the tier's top edge
      w1cFaceStrip(Gn, F, h, u - W / 2, v - D / 2 + e, u + W / 2, v - D / 2 + e, .26, tp); w1cFaceStrip(Gn, F, h, u - W / 2, v + D / 2 - e, u + W / 2, v + D / 2 - e, .26, tp);
      w1cFaceStrip(Gn, F, h, u - W / 2 + e, v - D / 2, u - W / 2 + e, v + D / 2, .26, tp); w1cFaceStrip(Gn, F, h, u + W / 2 - e, v - D / 2, u + W / 2 - e, v + D / 2, .26, tp);
      y += th; } }
  // panel lines on every face (the concept's pink circuit border) + the circuit runs
  const L = T.lines, hi0 = h - r - L.inset;
  for (const F of Object.values(W1CFACE)) { w1cFaceStrip(Gn, F, h, -hi0, -hi0, hi0, -hi0, .3, .03); w1cFaceStrip(Gn, F, h, -hi0, hi0, hi0, hi0, .3, .03); w1cFaceStrip(Gn, F, h, -hi0, -hi0, -hi0, hi0, .3, .03); w1cFaceStrip(Gn, F, h, hi0, -hi0, hi0, hi0, .3, .03); }
  for (const [fk, u0, v0, u1, v1] of L.runs) w1cFaceStrip(Gn, W1CFACE[fk], h, u0, v0, u1, v1, .22, .03);
  // the SOCKET (piece 4's launcher stands here): a hex plate + a neon hex ring
  { const S = T.socket, F = W1CFACE[S.face], N = W1CV(F[0]), p = N.clone().multiplyScalar(h).addScaledVector(W1CV(F[1]), S.u).addScaledVector(W1CV(F[2]), S.v), qn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), N);
    const plate = new THREE.CylinderGeometry(3.2, 3.5, .35, 6).toNonIndexed(); plate.applyQuaternion(qn); plate.translate(...p.clone().addScaledVector(N, .17).toArray()); I.geoM = [plate];
    for (let k = 0; k < 6; k++) { const a0 = k * Math.PI / 3, a1 = a0 + Math.PI / 3, R0 = 2.7; const U = a => S.u + Math.cos(a) * R0, V = a => S.v + Math.sin(a) * R0; w1cFaceStrip(Gn, F, h, U(a0), V(a0), U(a1), V(a1), .22, .37); }
    I.socket = { pos: toW(p.clone().addScaledVector(N, .35)), up: toWDir(N), face: S.face }; }
  // the POWER NODE: a bevelled plinth, four pylons, a crystal core (dark until lit: then pink, turning, its pylon strips pink)
  { const S = T.node, F = W1CFACE[S.face], N = W1CV(F[0]), T1 = W1CV(F[1]), T2 = W1CV(F[2]), p = N.clone().multiplyScalar(h).addScaledVector(T1, S.u).addScaledVector(T2, S.v), qn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), N);
    const put = (geo, off) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.applyQuaternion(qn); geo.translate(...p.clone().add(off).toArray()); return geo; };
    I.geoM.push(put(new THREE.CylinderGeometry(1.7, 2.1, .9, 8), N.clone().multiplyScalar(.45)), put(new THREE.CylinderGeometry(1.2, 1.5, .4, 8), N.clone().multiplyScalar(1.1)));
    const Gp = w1cG(); I.nodeStrip = [];
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const { lo, hi } = w1cFaceBox(F, h, S.u + a * 1.9, S.v + b * 1.9, .45, .45, 0, 2.8); w1cBox(Gm, Gm, lo, hi, w1cAx(F), w1cSg(F), h, 4); stat(lo, hi, { surf: 'metal' });
      w1cFaceStrip(Gp, F, h, S.u + a * 1.9 - .24, S.v + b * 1.9, S.u + a * 1.9 + .24, S.v + b * 1.9, .14, 2.82); }
    { const { lo, hi } = w1cFaceBox(F, h, S.u, S.v, 3.6, 3.6, 0, 1.3); stat(lo, hi, { surf: 'metal' }); }
    // its ground ring: an octagon of strips round the plinth (lights with it)
    for (let k = 0; k < 8; k++) { const a0 = k * Math.PI / 4, a1 = a0 + Math.PI / 4, R0 = 3.1; w1cFaceStrip(Gp, F, h, S.u + Math.cos(a0) * R0, S.v + Math.sin(a0) * R0, S.u + Math.cos(a1) * R0, S.v + Math.sin(a1) * R0, .2, .04); }
    I.nodeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.16, .12, .24), toneMapped: false }); add(w1cGeo(Gp), I.nodeM);
    I.coreM = new THREE.MeshStandardMaterial({ color: 0x2a2236, roughness: .25, metalness: .6, emissive: new THREE.Color(1, .2, .7), emissiveIntensity: 0, flatShading: true });
    const cg = new THREE.OctahedronGeometry(.75, 0); cg.scale(1, 1.9, 1); I.core = add(cg, I.coreM); I.core.position.copy(p).addScaledVector(N, 3.0); I.core.quaternion.copy(qn); I.coreN = N.clone();
    I.nodePos = toW(p.clone().addScaledVector(N, 3.0)); I.nodeUp = toWDir(N); }
  I.metal = add(mergeGeometries([...I.geoM.map(g => { g.deleteAttribute('uv'); return g; }), (() => { const g = w1cGeo(Gm); g.deleteAttribute('uv'); return g; })()]), M.metal);
  const bg = w1cGeo(Gs), cgeo = w1cGeo(Gc); I.fac = add(bg, M.fac); I.roof = add(cgeo, M.skin);
  I.neon = add(w1cGeo(Gn), M.neon); I.neon.castShadow = false;
  // the orbit rings (pink bands round the cube, slowly turning; no collision)
  I.ringG = T.rings.map(R => { const m = add(new THREE.TorusGeometry(R.R, R.tube, 5, 120), M.ring); m.castShadow = false; m.rotation.set(Math.PI / 2 + R.tilt[0], 0, R.tilt[1]); m.userData.spin = R.spin; return m; });
  // its gravity body
  I.bi = w1OrbAdd(I.body, O.y, opt.home || O);
  // budget: draws = meshes, tris = their triangles
  I.draws = I.meshes.length; I.tris = I.meshes.reduce((s, m) => s + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0) | 0;
  I.goal = () => I.lit ? null : I.nodePos.toArray();
  if (typeof secSpotSet === 'function') secSpotSet(sec, T.id, () => I.nodePos.toArray());   /* the node's spot: the pad's cable + the HUD's go-here */
  W1C.insts.push(I); return I; }
function w1CubeDispose(I) { scene.remove(I.g); for (const m of I.meshes) m.geometry.dispose(); for (const B of I.statics) { const k = STATIC.indexOf(B); if (k >= 0) STATIC.splice(k, 1); }
  w1OrbDrop(I.body); const k = W1C.insts.indexOf(I); if (k >= 0) W1C.insts.splice(k, 1); }
// THE EVENT: the one call (secBeat) if the layout's power loop is loaded, else the plain window event the spec names
function w1CubeLight(I, how) { if (I.lit) return; I.lit = true; I.litT = 0; I.litHow = how;
  I.nodeM.color.setRGB(2.8, .55, 1.9); I.coreM.color.setHex(0xffd0f0);
  try { sfxSet('powerup', .8, .85, .95); sfxSet('powerup', .5, .55, .6); } catch (e) {}
  try { for (let k = 0; k < 26; k++) puff(I.nodePos.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 7)), rand(.25, .5), .06, .02, 0xffffff, 0xff4fc0, true, 1, 1.5); } catch (e) {}
  try { shk('big', .25); } catch (e) {}
  /* the layout's API (12s): BOTH, once each -- sec:nodeLit for the core's beam, secBeat for the exit pad's segment; without the layout part loaded, the same event by hand */
  if (typeof secEmit === 'function') secEmit(I.sec, 'nodeLit', { id: I.T.id }); else window.dispatchEvent(new CustomEvent('sec:nodeLit', { detail: { sec: I.sec, id: I.T.id } }));
  if (typeof secBeat === 'function') secBeat(I.sec, I.T.id);
  W1C.log.push('nodeLit ' + I.T.id + ' (' + how + ') sec ' + I.sec); }
function w1CubeShot(p) { for (const I of W1C.insts) if (!I.lit && p.distanceTo(I.nodePos) < 1.7) { w1CubeLight(I, 'shot'); return true; } return false; }
function w1CubeTick(I, dt) { const P = player, t = clock;
  for (const m of I.ringG) m.rotation.z += m.userData.spin * dt * (W1C.rings ? 1 : 0);
  // self-lit at night: the windows + the node read in the dark
  const nf = typeof TIME !== 'undefined' ? TIME.f || 0 : 0; W1C.mats.fac.emissiveIntensity = .55 + 1.1 * nf;
  I.core.rotateOnWorldAxis(I.nodeUp, dt * (I.lit ? 2.4 : .25)); I.core.position.copy(I.nodePos).sub(I.c).applyQuaternion(I.g.quaternion.clone().invert()).addScaledVector(I.coreN, Math.sin(t * 1.6) * .12 * (I.lit ? 1 : .3));
  if (I.lit) { I.litT += dt; I.coreM.emissiveIntensity = Math.min(2.2, I.litT * 3) * (.85 + .15 * Math.sin(t * 5)); }
  else if (P.pos.distanceTo(I.nodePos) < 3.4) w1CubeLight(I, 'touch'); }   /* TOUCH: she walks into it (her body ~3 m from the floating core) */
bulletHit = (f => function (p) { if (W1C.insts.length && w1CubeShot(p)) return 'block_metal'; return f.apply(this, arguments); })(bulletHit);
setTimeout(() => aimRegister(2, 'w1cubenode', add => { for (const I of W1C.insts) if (!I.lit) add(() => I.nodePos.clone(), 1, null); }), 0);

// ---------------------------------------------------------------- THE SANDBOX ?sb=w1cube
function w1cSbStand() { const O = W1CV(W1C.origin), rotY = W1C.rot, R = v => v.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(O);
  for (const o of W1C.stand) { scene.remove(o.m); const k = STATIC.indexOf(o.b); if (k >= 0) STATIC.splice(k, 1); } W1C.stand = [];
  const mat = W1C.standM || (W1C.standM = new THREE.MeshStandardMaterial({ color: 0x3a3446, roughness: .9 })), padM = W1C.padM || (W1C.padM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.2, 2.6), toneMapped: false }));
  const box = (lo, hi, m = mat) => { const a = R(W1CV(lo)), b = R(W1CV(hi)), mn = a.clone().min(b), mx = a.clone().max(b), s = mx.clone().sub(mn), g = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), m); g.position.copy(mn).add(mx).multiplyScalar(.5); g.receiveShadow = true; scene.add(g);
    const B = { min: mn, max: mx, m: null }; STATIC.push(B); W1C.stand.push({ m: g, b: B }); return g; };
  box([-170, -12, -60], [40, 0, 140]);   // STAND-IN slab (only the part of the 480 m slab under the cube + the tower)
  box([-7, 0, -7], [7, 60, 7]);          // STAND-IN core tower top (piece 1): 14 x 14, 60 m
  const pad = new THREE.Mesh(new THREE.TorusGeometry(1.3, .1, 6, 6), padM); pad.rotation.x = Math.PI / 2; pad.position.copy(R(new THREE.Vector3(-4, 60.08, 0))); scene.add(pad); W1C.stand.push({ m: pad, b: null }); W1C.padP = R(new THREE.Vector3(-4, 60, 0)); }
function w1cSbBuild() { W1C.built = true; ENEMY.on = false; try { enemyHide(); } catch (e) {} TIME.mode = W1C.night ? 'NIGHT' : 'DAY';
  const O = W1CV(W1C.origin); w1cSbStand(); W1C.home = W1CV([4, 60.05, 0]).applyAxisAngle(new THREE.Vector3(0, 1, 0), W1C.rot).add(O);
  W1C.inst = w1CubeBuild(W1CUBE, { origin: O, rotY: W1C.rot, sec: 'sb', home: W1C.home }); w1cSbHome();
  if (/[?&]w1c=parts\b/.test(location.search)) w1cSbParts(true); if (/[?&]w1c=sub\b/.test(location.search)) w1cSbSub(true); }
// the SUB-ASSEMBLY SHEET (05zp): a whole face laid flat on the stand-in slab (walkable), its halo set, the 4 quadrant variants; sector frame (-130, 0, 100)
function w1cSbSub(on) { if (!on) { w1ckSubDrop(); return; } const at = W1CV([-130, 0, 100]).applyAxisAngle(new THREE.Vector3(0, 1, 0), W1C.rot).add(W1CV(W1C.origin)); w1ckSubSheet(at, W1C.rot); }
// the PARTS SHEET (05zp): the cube kit's parts on a shelf on the stand-in slab, sector frame (-165, 0, 115)
function w1cSbParts(on) { if (!on) { w1ckSheetDrop(); return; } const O = W1CV(W1C.origin), at = W1CV([-165, 0, 115]).applyAxisAngle(new THREE.Vector3(0, 1, 0), W1C.rot).add(O); w1ckSheet(at, W1C.rot); }
function w1cSbHome() { const P = player, H = W1C.home; if (GF.kind !== 'flat') orbFlat(true); P.pos.copy(H); P.vel.set(0, 0, 0); P.safe = H.clone(); P.grounded = true; W1C.fl = null;
  const c = W1C.inst.c; camYaw = P.yaw = Math.atan2(c.x - H.x, c.z - H.z); camLook.copy(P.pos); camPos.copy(P.pos).add(new THREE.Vector3(-Math.sin(P.yaw) * 6, 3, -Math.cos(P.yaw) * 6)); }
function w1cSbRebuild() { if (W1C.inst) w1CubeDispose(W1C.inst); W1C.inst = null; GF.orb = null; GF.kind = 'flat'; w1cSbBuild(); }
// the STAND-IN launcher (piece 4 owns the real one): a scripted arc from the pad to 5 m off the cube's NEAR face; it lets go the moment the cube takes her
function w1cSbFly(dt) { const P = player, I = W1C.inst; if (!I) return;
  if (!W1C.fl && GF.kind === 'flat' && P.grounded && W1C.padP && P.pos.distanceTo(W1C.padP) < 1.6) { const n = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), I.q * Math.PI / 2).round();
    const E = I.c.clone().addScaledVector(n, I.h + 5).add(new THREE.Vector3(0, 3, 0)), S = P.pos.clone().add(new THREE.Vector3(0, 1, 0)), K = S.clone().lerp(E, .5).add(new THREE.Vector3(0, 30, 0));
    W1C.fl = { S, K, E, t: 0, T: 3.4 }; P.grounded = false; P.jumps = 1; P.air = .1; try { sfxLaunch(); } catch (e) {} W1C.log.push('launch'); }
  const F = W1C.fl; if (!F) return; if (GF.orb.own !== 'world') { W1C.log.push('captured at t ' + F.t.toFixed(2) + ' skin ' + orbDist(I.body, P.pos).toFixed(1) + ' m'); W1C.fl = null; return; }
  F.t += dt; const u = Math.min(1, F.t / F.T), B = s => { const a = 1 - s; return F.S.clone().multiplyScalar(a * a).addScaledVector(F.K, 2 * a * s).addScaledVector(F.E, s * s); };
  if (u < 1) { const nx = B(Math.min(1, (F.t + dt) / F.T)); P.vel.copy(nx.sub(P.pos)).divideScalar(Math.max(dt, 1e-3)); }
  else { const tg = F.E.clone().sub(F.K).multiplyScalar(2 / F.T); P.vel.copy(tg); W1C.fl = null; } }
function w1cSbTick(dt) { const P = player, I = W1C.inst; if (!I) return;
  scene.fog.near = Math.max(scene.fog.near, 260); scene.fog.far = Math.max(scene.fog.far, 640);   /* the cube reads from the slab (World 1's own fog is the layout's) */
  if (P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 2.5);
  w1cSbFly(dt);
  // the fall test: once the world owns her again, record the fall from the cube to the slab (vy at touchdown, hp before / after)
  if (GF.orb.own !== 'world') W1C.owned = true; else if (W1C.owned && !P.grounded && !W1C.fallT) { W1C.owned = false; W1C.fallT = { y0: P.pos.y, hp: P.hp, vmin: 0 }; }   /* an ESCAPE: the world took her back mid-air */
  else if (P.grounded) W1C.owned = false;
  if (W1C.fallT) { W1C.fallT.vmin = Math.min(W1C.fallT.vmin, P.vel.y); if (P.grounded) { const f = W1C.fallT; W1C.lastFall = { drop: +(f.y0 - P.pos.y).toFixed(1), vLand: +f.vmin.toFixed(1), hp0: f.hp, hp1: P.hp }; W1C.log.push('fall ' + JSON.stringify(W1C.lastFall)); W1C.fallT = null; } }
  if (P.pos.y < W1C.origin[1] - 40) w1cSbHome(); }
function w1cTick(dt) { for (const I of W1C.insts) w1CubeTick(I, dt); if (W1C.sb) w1cSbTick(dt); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1C.sb && !W1C.built && model && !selecting) w1cSbBuild(); if (!selecting && W1C.insts.length) w1cTick(dt); } catch (e) { if (!W1C.err++) console.warn('w1cube', e); } return r; })(update);
// the PERF panel rows (MISC): W1 CUBE
setTimeout(() => { if (!W1C.sb || typeof perfRow !== 'function') return; const B = (lbl, fn) => { const b = document.createElement('button'), l = () => b.textContent = 'W1 CUBE: ' + lbl(); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('MISC', b); return b; };
  B(() => 'TIME ' + (W1C.night ? 'NIGHT' : 'DAY'), () => { W1C.night = !W1C.night; TIME.mode = W1C.night ? 'NIGHT' : 'DAY'; });
  B(() => 'BACK TO THE PAD', () => w1cSbHome());
  B(() => 'GO TO THE NODE FACE', () => { const I = W1C.inst, P = player; if (GF.kind !== 'flat') orbFlat(true); P.pos.copy(I.nodePos).addScaledVector(I.nodeUp, 4); P.vel.set(0, 0, 0); P.grounded = false; });
  B(() => 'NODE ' + (W1C.inst && W1C.inst.lit ? 'LIT (tap: reset)' : 'DARK'), () => { const I = W1C.inst; if (!I) return; I.lit = false; I.nodeM.color.setRGB(.16, .12, .24); I.coreM.color.setHex(0x2a2236); I.coreM.emissiveIntensity = 0; });
  B(() => 'DRESSING ' + (W1C.dress ? 'ON' : 'OFF'), () => { W1C.dress = !W1C.dress; const I = W1C.inst; if (I) for (const m of [I.fac, I.roof, I.neon, ...I.ringG]) m.visible = W1C.dress; });
  B(() => 'RINGS TURN ' + (W1C.rings ? 'ON' : 'OFF'), () => { W1C.rings = !W1C.rings; });
  B(() => 'PARTS SHEET ' + (W1CK.sheet ? 'ON' : 'OFF'), () => { w1cSbParts(!W1CK.sheet); });
  B(() => 'SUB-ASSEMBLIES ' + (W1CKSUB.sheet ? 'ON' : 'OFF'), () => { w1cSbSub(!W1CKSUB.sheet); });
  B(() => 'WALK THE FACE', () => { if (!W1CKSUB.sheet) w1cSbSub(true); const P = player, O = W1CKSUB.sheet.root.position; if (GF.kind !== 'flat') orbFlat(true); P.pos.set(O.x, O.y + 3, O.z - 12); P.vel.set(0, 0, 0); P.grounded = false; });
  B(() => 'SECTOR TURN ' + Math.round(W1C.rot * 180 / Math.PI) + ' deg', () => { W1C.rot = (W1C.rot + Math.PI / 2) % (Math.PI * 2); w1cSbRebuild(); });
  const st = document.createElement('div'); st.style.cssText = 'font:11px monospace;color:#cfe;padding:4px;white-space:pre-wrap'; perfRow('MISC', st);
  setInterval(() => { const I = W1C.inst; if (!I || !GF.orb) return; st.textContent = `W1 CUBE: owner ${GF.orb.own} | skin ${orbDist(I.body, player.pos).toFixed(1)} m | node ${I.lit ? 'LIT' : 'dark'} | piece ${I.draws} draws ${I.tris} tris\n` + W1C.log.slice(-4).join('\n'); }, 500); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.w1c = { W1C, W1CUBE, build: w1CubeBuild, dispose: w1CubeDispose, light: w1CubeLight, home: () => w1cSbHome(), rebuild: () => w1cSbRebuild() }; }, 0);
