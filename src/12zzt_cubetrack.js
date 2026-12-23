// ================================================================ THE CUBE TRACK, build 1: a DRIVING TEST (?sb=cubetrack). Colin: "essentially a hot wheels track around a cube ... a see-through kind of
// hologram cube, and if you fall off the track you get sucked in the BLACK HOLE that's in the middle of the cube, and then something picks you up and puts you back on the track."
//   HOW: THE WORLD TURNS UNDER A CAR THAT KEEPS THINKING UP IS UP. Four faces + the four round edges between them unroll into one flat strip without any stretching (a cylinder with a rounded square
//   section), so the car, the hero, jumps, boost, the e-brake, the air jets + getting out all run on a plain flat road, their own code untouched; only the DRAWING is the cube: one group, turned +
//   moved every frame so the piece of road under the car lies exactly on the flat strip (ctPlace). Nothing here runs without ?sb=cubetrack.
//   THE STRIP: world x = across it, world z - O.z = s, metres along it (it repeats every CT.P, never wraps: laps just go on), world y - O.y = height over the surface.
//   THE ROAD is a closed centre line in (x, s) (CTL), asked by ctAt; the floor is rdGroundAt's (03 groundUnder), the barriers rdBarAt's: the road kit's own bounce / launch.
//   THE CAMERA is the car's own, then tipped about the car by how far the road ahead has turned (ctCam): she looks over the edge before the car is on it. Steps: perf VEHICLES/ROADS.
//   THE FALL (ctFall*): off the road = pulled into the hole in the middle, dark, back at the last checkpoint, blinking. Debug: JAX.ct.
const CT = { on: /[?&]sb=cubetrack\b/.test(location.search), built: false, err: 0, H: 90, R: 30, hw: 10, O: new THREE.Vector3(0, 400, 0), g: null, s0: 0, off: 0, ref: null, F: 0, A: 0, L: 0, P: 0, n: 0, ds: 1.5, cam: 0, camV: 0,
  look: .55, ease: .3, tip: 1, view: .6, light: .4, pull: 1.25, fall: null, blink: 0, lap: 0, next: 1, last: 0, t: 0, best: 0, l: 0, hits: 0, falls: 0, wall: .85, open: [3.08, 3.72] };
const CTK = ['R', 'look', 'ease', 'tip', 'view', 'light', 'pull', 'H'];
if (CT.on) { VEH.on = true; try { const s = JSON.parse(localStorage.getItem('jax.cubetrack') || '{}'); for (const k of CTK) if (typeof s[k] === 'number') CT[k] = s[k]; } catch (e) {} }
function ctSave() { try { const o = {}; for (const k of CTK) o[k] = CT[k]; localStorage.setItem('jax.cubetrack', JSON.stringify(o)); } catch (e) {} }
const _cubA = new THREE.Vector3(), _cubB = new THREE.Vector3(), _cubC = new THREE.Vector3(), _cubQ = new THREE.Quaternion(), _cubQ2 = new THREE.Quaternion(), _cubM = new THREE.Matrix4(), _cubX = new THREE.Vector3(1, 0, 0), _cubS1 = new THREE.Vector3(1, 1, 1);
const ctMod = (a, m) => ((a % m) + m) % m, ctSm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// ---- THE STRIP <-> THE CUBE (cube space: its centre = 0; face 0 on top, s runs +z on it)
function ctSize() { CT.F = 2 * (CT.H - CT.R); CT.A = Math.PI / 2 * CT.R; CT.L = CT.F + CT.A; CT.P = 4 * CT.L; }
/* how far round the road has turned at s (radians, growing for ever) */
function ctAng(s) { const k = Math.floor(s / CT.L), t = s - k * CT.L; return k * Math.PI / 2 + (t <= CT.F ? 0 : (t - CT.F) / CT.R); }
function ctMap(x, s, y, out) { const k = Math.floor(s / CT.L), t = s - k * CT.L, h = CT.F / 2; let z, Y; if (t <= CT.F) { z = t - h; Y = CT.H + y; } else { const a = (t - CT.F) / CT.R; z = h + (CT.R + y) * Math.sin(a); Y = h + (CT.R + y) * Math.cos(a); }
  const q = ((k % 4) + 4) % 4, c = [1, 0, -1, 0][q], n = [0, 1, 0, -1][q]; return out.set(x, Y * c - z * n, z * c + Y * n); }
/* the group's place in the world with s0 under the car */
function ctPlace(s0, p, q) { q.setFromAxisAngle(_cubX, -ctAng(s0)); return p.copy(ctMap(0, s0, 0, _cubC)).applyQuaternion(q).multiplyScalar(-1).add(CT.O).add(_cubC.set(0, 0, s0)); }
/* where something parked at strip z (and not the thing the world is turned for) is DRAWN: bent onto the cube with the rest */
function ctBend(o, p) { const s = p.z - CT.O.z, a = ctAng(s) - ctAng(CT.s0); if (Math.abs(a) < 1e-4) return; ctMap(p.x - CT.O.x, s, p.y - CT.O.y, o.position).applyQuaternion(CT.g.quaternion).add(CT.g.position); o.quaternion.premultiply(_cubQ.setFromAxisAngle(_cubX, a)); }

// ---- THE ROAD: [face, how far along it (0-1 the flat part, 1-2 the round edge), x]. The straight, over; a sweep to the left side; a chicane; the next edge taken at a slant with no barriers after it; home
const CTL = [[0, .04, 0], [0, .35, 0], [0, .7, 0], [1, 0, 0], [1, .22, 5], [1, .5, 24], [1, .8, 35], [2, 0, 35], [2, .2, 30], [2, .5, 10], [2, .78, 20], [2, 1.1, 22], [2, 1.8, 6], [3, .25, -12], [3, .5, -18], [3, .75, -10], [3, 1, -2]];
function ctRoad() { ctSize(); const P = CTL.map(([k, f, x]) => [x, k * CT.L + (f <= 1 ? f * CT.F : CT.F + (f - 1) * CT.A)]), n = P.length, at = i => { const q = Math.floor(i / n), p = P[i - q * n]; return [p[0], p[1] + q * CT.P]; }, D = [];
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), m = Math.max(4, Math.ceil((c[1] - b[1]) / .5)), h = c[1] - b[1], m1 = (c[0] - a[0]) / (c[1] - a[1]) * h, m2 = (d[0] - b[0]) / (d[1] - b[1]) * h;   /* x as a smooth function of s (Hermite) */
    for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t; D.push([(2 * t3 - 3 * t2 + 1) * b[0] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[0] + (t3 - t2) * m2, b[1] + t * h]); } }
  let X = D.map(p => p[0]); const N = X.length; for (let r = 0; r < 14; r++) X = X.map((x, i) => (X[(i + N - 5) % N] + 2 * x + X[(i + 5) % N]) / 4); D.forEach((p, i) => p[0] = X[i]);   /* (rounded: no kinks in the bend) */
  D.push([D[0][0], D[0][1] + CT.P]); const C = [0]; for (let i = 1; i < D.length; i++) C.push(C[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]));
  const len = CT.len = C[C.length - 1], M = CT.n = Math.round(len / 1.5); CT.ds = len / M; CT.X = new Float32Array(M); CT.S = new Float32Array(M); CT.TX = new Float32Array(M); CT.TS = new Float32Array(M); CT.s1 = D[0][1];
  for (let i = 0, j = 0; i < M; i++) { const l = i * CT.ds; while (C[j + 1] < l) j++; const u = (l - C[j]) / (C[j + 1] - C[j]); CT.X[i] = D[j][0] + (D[j + 1][0] - D[j][0]) * u; CT.S[i] = D[j][1] + (D[j + 1][1] - D[j][1]) * u; }
  CT.minR = 1e9; for (let i = 0; i < M; i++) { const a = (i + M - 1) % M, b = (i + 1) % M, dx = CT.X[b] - CT.X[a], ds = ctMod(CT.S[b] - CT.S[a], CT.P), l = Math.hypot(dx, ds); CT.TX[i] = dx / l; CT.TS[i] = ds / l; }
  for (let i = 0; i < M; i++) { const b = (i + 4) % M, k = Math.abs(Math.atan2(CT.TX[b], CT.TS[b]) - Math.atan2(CT.TX[i], CT.TS[i])) / (4 * CT.ds); if (k > 1e-5) CT.minR = Math.min(CT.minR, 1 / k); }
  const B = Math.ceil(CT.P / 2); CT.bin = new Uint16Array(B + 1); for (let b = 0, i = 0; b <= B; b++) { const s = CT.s1 + b * 2; while (i < M - 1 && CT.S[i + 1] < s) i++; CT.bin[b] = i; }
  CT.cp = Array.from({ length: 8 }, (_, i) => { const s = (i >> 1) * CT.L + (i & 1 ? CT.F * .97 : CT.F * .35), a = ctAt(ctXAt(s), s, {}); return a.l; }); }
const ctXAt = s => { const a = CT.bin[Math.floor(ctMod(s - CT.s1, CT.P) / 2)]; return CT.X[a]; };
/* where is (x, s) against the road: l = metres along the centre line, u = across it (+ = her left), i = the sample, T = its direction */
const _cubH = {}; function ctAt(x, s, o = _cubH) { const m = ctMod(s - CT.s1, CT.P) + CT.s1; let i = CT.bin[Math.min(CT.bin.length - 1, Math.floor((m - CT.s1) / 2))], d = 0, dx = 0;
  for (let k = 0; k < 4; k++) { dx = x - CT.X[i]; let ds = m - CT.S[i]; if (ds > CT.P / 2) ds -= CT.P; else if (ds < -CT.P / 2) ds += CT.P; d = dx * CT.TX[i] + ds * CT.TS[i]; o.u = dx * CT.TS[i] - ds * CT.TX[i]; const st = Math.round(d / CT.ds); if (!st) break; i = (i + st + CT.n) % CT.n; }
  o.i = i; o.l = ctMod(i * CT.ds + d, CT.len); o.tx = CT.TX[i]; o.ts = CT.TS[i]; return o; }
const ctOpen = i => { const f = CT.S[i] / CT.L; return f > CT.open[0] && f < CT.open[1]; };   /* the stretch with no barriers */
/* a spot on the road: l metres along, u across -> the world's flat strip */
function ctSpot(l, u, out) { const i = Math.floor(ctMod(l, CT.len) / CT.ds) % CT.n, d = ctMod(l, CT.len) - i * CT.ds; out.set(CT.O.x + CT.X[i] + CT.TX[i] * d + CT.TS[i] * u, CT.O.y, CT.O.z + CT.S[i] + CT.TS[i] * d - CT.TX[i] * u); CT.yaw = Math.atan2(CT.TX[i], CT.TS[i]); return out; }
if (CT.on) {
  rdGroundAt = function (x, z, y) { if (!CT.built || y < CT.O.y - 1.4) return -1e9; return Math.abs(ctAt(x - CT.O.x, z - CT.O.z).u) < CT.hw + .7 ? CT.O.y : -1e9; };
  rdBarAt = function (x, z, y) { if (!CT.built) return null; const h = ctAt(x - CT.O.x, z - CT.O.z); if (ctOpen(h.i)) return null; const sd = h.u < 0 ? -1 : 1, a = Math.abs(h.u) - (CT.hw - .02); if (a > 4) return null; return { a, th: .62, nx: h.ts * sd, nz: -h.tx * sd, y: CT.O.y + CT.wall }; };
  vehRoadWall = function (V) { if (!CT.built || CT.fall) return false; vehFrame(V); const hit = rdCarBar(V, V.track + V.tyreW / 2, V.base + V.wR, V.pos.y - (V.rest + V.wR - V.mountY)); if (hit) CT.hits++; return hit; };
  vehPhys = (f => function (V, dt, I) { if (CT.fall && CT.fall.T === V) return; const g = V.g, t = ctMod(V.pos.z - CT.O.z, CT.L); if (t > CT.F) V.g = g * (1 - Math.min(.55, CT.light * V.speed * V.speed / (CT.R * g)));   /* over the edge the car goes LIGHT, the faster the lighter; the springs rise, it never leaves the road by itself */
    try { return f.apply(this, arguments); } finally { V.g = g; } })(vehPhys);
  for (const [n, w] of [['vehAir', f => { vehAir = f; }], ['vehFx', f => { vehFx = f; }]]) { const f = n === 'vehAir' ? vehAir : vehFx; w(function (V) { if (CT.fall && CT.fall.T === V) return; return f.apply(this, arguments); }); }
  vehOrient = (f => function (V) { const r = f.apply(this, arguments), L = CT.fall; if (!CT.built) return r; if (L && L.T === V) { V.root.quaternion.premultiply(L.q); V.root.scale.set(L.sx, L.sx, L.sz); } else if (V !== CT.ref) ctBend(V.root, V.pos); return r; })(vehOrient);
  /* the tyre marks are laid straight onto the cube (they turn away with it) */
  drvMark = (f => function () { const h = DRV.skHead; const r = f.apply(this, arguments); if (DRV.skHead !== h && DRV.skid && CT.g) { if (DRV.skid.parent !== CT.g) CT.g.add(DRV.skid); DRV.skid.getMatrixAt(h, _cubM); _cubM.premultiply(CT.gi); DRV.skid.setMatrixAt(h, _cubM); } return r; })(drvMark);
  sbIsoPlace = (f => function () { const r = f.apply(this, arguments); try { if (!CT.built) ctBuild(); } catch (e) { CT.err++; console.warn('cubetrack build', e); } return r; })(sbIsoPlace);
}

// ---- THE LOOK: the road = one mesh, one painted sheet (deck | under side | walls) + its lit twin
function ctSheet() { const W = 1024, Hh = 1024, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; return [c, c.getContext('2d')]; }, [ca, a] = mk(), [cb, b] = mk(); let sd = 5; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  b.fillStyle = '#1d1729'; b.fillRect(0, 0, 616, Hh); b.fillStyle = '#331a3c'; b.fillRect(616, 0, 224, Hh); b.fillStyle = '#4a3650'; b.fillRect(840, 0, 184, Hh);   /* (its own light: never black, at any hour) */
  /* the DECK 0..608: worn dark tarmac, two lighter wheel tracks, seams, side lines, a dashed middle, arrows the way it goes (up the sheet = forward) */
  a.fillStyle = '#7d7390'; a.fillRect(0, 0, 616, Hh); for (let i = 0; i < 5200; i++) { const v = rn(); a.fillStyle = v < .5 ? 'rgba(20,14,30,.16)' : 'rgba(190,170,210,.10)'; a.fillRect(rn() * 612, rn() * Hh, 1 + rn() * 5, 1 + rn() * 3); }
  for (const x of [170, 438]) { const g = a.createLinearGradient(x - 70, 0, x + 70, 0); g.addColorStop(0, 'rgba(24,16,36,0)'); g.addColorStop(.5, 'rgba(24,16,36,.34)'); g.addColorStop(1, 'rgba(24,16,36,0)'); a.fillStyle = g; a.fillRect(x - 70, 0, 140, Hh); }
  a.fillStyle = 'rgba(18,12,28,.75)'; for (const y of [0, 512]) a.fillRect(0, y, 612, 5); a.fillStyle = 'rgba(210,190,230,.22)'; for (const y of [6, 518]) a.fillRect(0, y, 612, 2);
  for (const x of [26, 572]) { a.fillStyle = '#ffd9ee'; a.fillRect(x, 0, 11, Hh); b.fillStyle = '#ff5cb4'; b.fillRect(x, 0, 11, Hh); }
  for (const x of [2, 594]) for (let k = 0; k < 16; k++) { a.fillStyle = k & 1 ? '#f4e8f2' : '#e0357f'; a.fillRect(x, k * 64, 16, 64); }   /* the kerb blocks */
  for (let k = 0; k < 4; k++) { a.fillStyle = '#e9def0'; a.fillRect(300, k * 256 + 40, 10, 130); b.fillStyle = '#6a5a74'; b.fillRect(300, k * 256 + 40, 10, 130); }
  for (const [g, c] of [[a, '#ff9ad0'], [b, '#c23a86']]) { g.strokeStyle = c; g.lineWidth = 13; g.lineJoin = 'miter'; for (const cy of [210, 262]) { g.beginPath(); g.moveTo(120, cy + 46); g.lineTo(170, cy); g.lineTo(220, cy + 46); g.stroke(); g.beginPath(); g.moveTo(388, cy + 558); g.lineTo(438, cy + 512); g.lineTo(488, cy + 558); g.stroke(); } }
  /* the UNDER SIDE 624..832: the track's belly, seen through the cube: plum plates, ribs, two long lit rails */
  a.fillStyle = '#8a4e92'; a.fillRect(616, 0, 224, Hh); for (let k = 0; k < 8; k++) { a.fillStyle = '#b465ae'; a.fillRect(624, k * 128 + 10, 208, 108); a.fillStyle = '#5c3268'; a.fillRect(616, k * 128 - 9, 224, 18); a.fillStyle = '#c878b4'; a.fillRect(616, k * 128 + 10, 224, 4); a.fillStyle = '#5a2e62'; a.fillRect(690, k * 128 + 40, 76, 48); }
  for (const x of [652, 796]) { a.fillStyle = '#ff9ad0'; a.fillRect(x, 0, 9, Hh); b.fillStyle = '#ff4fae'; b.fillRect(x, 0, 9, Hh); }
  /* the WALLS 848..1024: white + pink panels, a lit line on top */
  a.fillStyle = '#efe4ee'; a.fillRect(840, 0, 184, Hh); for (let k = 0; k < 8; k++) { a.fillStyle = k & 1 ? '#ec4a96' : '#f3e9f2'; a.fillRect(848, k * 128, 176, 128); a.fillStyle = 'rgba(60,30,70,.55)'; a.fillRect(848, k * 128, 176, 4); a.fillStyle = 'rgba(80,40,90,.25)'; a.fillRect(848, k * 128 + 4, 176, 10); }
  a.fillStyle = 'rgba(70,36,84,.35)'; a.fillRect(848, 0, 34, Hh); a.fillStyle = '#ffd0ea'; a.fillRect(1000, 0, 24, Hh); b.fillStyle = '#ff62b8'; b.fillRect(1000, 0, 24, Hh);
  const T = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }; return [T(ca), T(cb)]; }
function ctRoadMesh() { const pos = [], nor = [], uv = [], idx = [], hw = CT.hw, n = CT.n, rep = Math.max(1, Math.round(CT.len / 26)), V = [0, 0, 0]; void V;
  /* the section: loose strips [u0, y0, u1, y1, normal u, normal y, tex u0, tex u1], for a stretch with barriers and one without */
  const D = 1 / 1024, T = [[-hw, 0, hw, 0, 0, 1, 0, 608 * D]], e = hw + .6, w = CT.wall, wall = [], open = []; for (const s of [-1, 1]) { const q = (a, b, c, d, nu, ny, t0, t1, L) => L.push(s > 0 ? [a, b, c, d, nu, ny, t0, t1] : [-c, d, -a, b, -nu, ny, t1, t0]);
    q(hw, 0, hw, w, -1, 0, 852 * D, 1000 * D, wall); q(hw, w, e, w, 0, 1, 1002 * D, 1022 * D, wall); q(e, w, e, -.8, 1, 0, 1000 * D, 852 * D, wall);
    q(hw, 0, hw, .14, -1, 0, 1002 * D, 1010 * D, open); q(hw, .14, e, .14, 0, 1, 1002 * D, 1022 * D, open); q(e, .14, e, -.8, 1, 0, 1000 * D, 940 * D, open); }
  const under = [[e, -.8, -e, -.8, 0, -1, 626 * D, 830 * D]], p = new THREE.Vector3(), q = new THREE.Vector3();
  const run = (S, a, b) => { for (const [u0, y0, u1, y1, nu, ny, t0, t1] of S) { const o = pos.length / 3; for (let j = a; j <= b; j++) { const i = j % n, tx = CT.TX[i], ts = CT.TS[i], k = CT.S[i] + (j >= n ? CT.P : 0), v = j * CT.ds / CT.len * rep, ang = ctAng(k);
          for (const [u, y, t] of [[u0, y0, t0], [u1, y1, t1]]) { ctMap(CT.X[i] + ts * u, k - tx * u, y, p); pos.push(p.x, p.y, p.z); q.set(ts * nu, ny, -tx * nu).applyAxisAngle(_cubX, ang); nor.push(q.x, q.y, q.z); uv.push(t, v); } }
        for (let j = 0; j < b - a; j++) { const c = o + j * 2; idx.push(c, c + 2, c + 1, c + 1, c + 2, c + 3); } } };
  let a = 0; const st = ctOpen(0); void st; while (a < n) { let b = a; const op = ctOpen(a); while (b < n && ctOpen(b) === op) b++; run(op ? open : wall, a, b); a = b; } for (let k = 0; k < n; k += 60) { run(T, k, Math.min(n, k + 60)); run(under, k, Math.min(n, k + 60)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const [map, em] = CT.tex || (CT.tex = ctSheet()); CT.mat = CT.mat || new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 1, roughness: .62, metalness: .05, fog: false, side: THREE.DoubleSide }); CT.mat.name = 'cube track road';
  const m = new THREE.Mesh(g, CT.mat); m.name = 'cube track road'; m.receiveShadow = true; m.frustumCulled = false; return m; }
/* lines that keep about the same thickness on the screen: every line one stretched quad, all of them one draw. c = colour, k = strength */
function ctLines() { const P = [], Q = [], S = [], C = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(); const seg = (p, q, k, w) => { const o = P.length / 3; for (const [A, B, e, sd] of [[p, q, 0, -1], [p, q, 0, 1], [p, q, 1, -1], [p, q, 1, 1]]) { P.push(A.x, A.y, A.z); Q.push(B.x, B.y, B.z); S.push(e, sd * w); C.push(k); } I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); };
  const H = CT.H, y = -1.6, along = (x, k, w) => { for (let f = 0; f < 4; f++) { const s0 = f * CT.L; seg(ctMap(x, s0, y, a), ctMap(x, s0 + CT.F - .001, y, b), k, w); for (let j = 0; j < 6; j++) seg(ctMap(x, s0 + CT.F + CT.A * j / 6 + .001, y, a), ctMap(x, s0 + CT.F + CT.A * (j + 1) / 6 - .001, y, b), k, w); } };
  for (const x of [-H, H]) along(x, 1, 1.5); for (const x of [-H / 2, 0, H / 2]) along(x, .3, 1);
  for (let f = 0; f < 4; f++) for (const [t, k] of [[0, .75], [CT.F / 4, .22], [CT.F / 2, .3], [CT.F * .75, .22], [CT.F, .75], [CT.F + CT.A / 2, .3]]) seg(ctMap(-H, f * CT.L + t, y, a), ctMap(H, f * CT.L + t, y, b), k, k > .5 ? 1.3 : 1);
  for (const x of [-H, H]) for (const v of [-.5, 0, .5]) { seg(a.set(x, -H, v * H), b.set(x, H, v * H), .24, 1); seg(a.set(x, v * H, -H), b.set(x, v * H, H), .24, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uR: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uK: { value: .5 } },
    vertexShader: `attribute vec3 aB; attribute vec2 aS; attribute float aK; uniform vec2 uR; varying float vK, vE, vY, vD;
      void main() { vec4 a = modelViewMatrix * vec4(position, 1.), b = modelViewMatrix * vec4(aB, 1.); float n = -.3; if (a.z > n) a = mix(b, a, (n - b.z) / (a.z - b.z)); if (b.z > n) b = mix(a, b, (n - a.z) / (b.z - a.z));
        vec4 p = projectionMatrix * a, q = projectionMatrix * b, c = aS.x < .5 ? p : q; vec2 d = (q.xy / q.w - p.xy / p.w) * uR; d = length(d) > 1e-4 ? normalize(d) : vec2(1., 0.);
        float px = abs(aS.y) * max(1.6, 130. / c.w); c.xy += vec2(-d.y, d.x) * sign(aS.y) * px / uR * c.w; vK = aK; vE = sign(aS.y); vD = c.w; vY = aS.x * distance(position, aB); gl_Position = c; }`,
    fragmentShader: `uniform float uT, uK; varying float vK, vE, vY, vD; void main() { float e = 1. - abs(vE); e = smoothstep(0., .55, e); float run = .8 + .2 * sin(vY * .35 - uT * 3.);
        vec3 c = mix(vec3(.62, .42, 1.), vec3(1., .45, .78), smoothstep(.4, .9, vK)); gl_FragColor = vec4(c * e * run * vK * uK * smoothstep(1., 9., vD), 1.); }` }));
  m.name = 'cube track hologram'; m.frustumCulled = false; m.renderOrder = 3; return m; }
/* THE HOLE: a black body, its edge dragging thin bent arcs of light round it, and streaks that wind in from everywhere on their own tilted paths. Two draws */
function ctHole() { const G = new THREE.Group(); G.name = 'cube track hole'; const U = CT.hU = { uT: { value: 0 }, uP: { value: 0 }, uN: { value: 0 } };
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(14, 5), new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 vN, vV, vP; void main() { vP = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uT, uP; varying vec3 vN, vV, vP; void main() { float f = 1. - max(0., dot(normalize(vN), normalize(vV))), a = atan(vN.y, vN.x);
      float w = f + .05 * sin(a * 3. + uT * 1.7) + .03 * sin(a * 7. - uT * 2.6); float arc = smoothstep(.60, .66, w) * smoothstep(.76, .69, w) * (.35 + .65 * smoothstep(-.2, .8, sin(a * 2. - uT * 2.1))) + smoothstep(.83, .87, w) * smoothstep(.97, .90, w) * (.3 + .7 * smoothstep(-.1, .7, sin(a - uT * 3.1 + 1.)));
      vec3 c = mix(vec3(1., .32, .66), vec3(1., .84, .68), smoothstep(.7, .95, f)); gl_FragColor = vec4(vec3(.012, .004, .02) + c * arc * (1. + uP), 1.);
      #include <colorspace_fragment>
    }` })); core.name = 'cube track hole core'; G.add(core);
  const N = 190, M = 12, A = [], B = [], I = []; let sd = 77; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { const o = A.length / 4, s = [rn(), rn(), rn(), rn()]; for (let j = 0; j <= M; j++) for (const e of [-1, 1]) { A.push(...s); B.push(j / M, e); } for (let j = 0; j < M; j++) { const c = o + j * 2; I.push(c, c + 1, c + 2, c + 2, c + 1, c + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * (M + 1) * 6), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aT', new THREE.Float32BufferAttribute(B, 2)); g.setIndex(I);
  const st = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: `attribute vec4 aS; attribute vec2 aT; uniform float uT, uP; varying float vA, vE, vR;
      vec3 at(float k) { float r = mix(74. * (.5 + .5 * aS.y), 13., pow(k, .8)), a = aS.z * 6.2832 + 7.5 * pow(k, 1.6); float t = .5 + (aS.y - .5) * .8, n = 1.1 + (aS.w - .5) * .9; vec3 ax = normalize(vec3(sin(t) * cos(n), cos(t), sin(t) * sin(n))), x = normalize(cross(ax, vec3(.31, .2, .93))), y = cross(ax, x); return (x * cos(a) + y * sin(a)) * r; }
      void main() { float h = fract(aS.x + uT * (.07 + .06 * aS.w)), len = .10 + .07 * uP, k = clamp(h * (1. + len) - len * (1. - aT.x), 0., 1.); vec3 p = at(k), q = at(min(1., k + .012)); vec4 m = modelViewMatrix * vec4(p, 1.), d = modelViewMatrix * vec4(q, 1.);
        vec3 s = cross(normalize(d.xyz - m.xyz + 1e-5), normalize(m.xyz)); float w = (.12 + .34 * aS.w * aS.w) * mix(1.6, .6, k) * sin(aT.x * 2.6 + .25); m.xyz += normalize(s + 1e-5) * w * aT.y; vA = smoothstep(0., .12, h) * smoothstep(1., .93, h) * aT.x; vE = aT.y; vR = k; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uP, uN; varying float vA, vE, vR; void main() { float e = 1. - vE * vE; vec3 c = mix(vec3(.52, .22, .95), vec3(1., .38, .70), smoothstep(.1, .6, vR)); c = mix(c, vec3(1., .86, .72), smoothstep(.7, 1., vR)); gl_FragColor = vec4(c * vA * e * (.55 + .35 * uN + .7 * uP), 1.);
      #include <colorspace_fragment>
    }` })); st.name = 'cube track hole streaks'; st.frustumCulled = false; st.renderOrder = 2; G.add(st); return G; }
/* THE SKY, one dome that belongs to the cube: it turns with it, so going over an edge the whole sky swings round. Day / evening / night by the clock's own values */
function ctSky() { const m = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { uN: { value: 0 }, uE: { value: 0 }, uT: { value: 0 } },
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform float uN, uE, uT; varying vec3 vD; float h3(vec3 p) { p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
      float star(vec3 d, float s, float lo) { vec3 q = d * s, c = floor(q), f = fract(q) - .5; float h = h3(c); vec3 o = vec3(h3(c + 7.), h3(c + 13.), h3(c + 29.)) - .5; float r = length(f - o * .6); return step(lo, h) * smoothstep(.16, .02, r) * (.4 + .6 * h3(c + 3.)); }
      void main() { float nt = smoothstep(0., .72, uN); vec3 d = normalize(vD); float a = dot(d, normalize(vec3(.35, .62, .70))), b = dot(d, normalize(vec3(-.8, .25, .55)));
        float w = sin(d.x * 3.1 + sin(d.y * 2.7 + d.z * 1.9) * 1.6) * sin(d.z * 2.3 - d.y * 3.3 + 1.); float band = smoothstep(.42, .0, abs(b + w * .16));
        vec3 day = mix(vec3(.36, .47, .86), vec3(.86, .72, .93), smoothstep(-.9, .8, a)); day = mix(day, vec3(1., .80, .84), band * .55);
        vec3 eve = mix(vec3(.24, .16, .44), vec3(.98, .50, .46), smoothstep(-.7, .95, a)); eve = mix(eve, vec3(1., .66, .50), band * .4);
        vec3 ngt = mix(vec3(.020, .014, .055), vec3(.085, .045, .19), smoothstep(-.8, .9, a)); ngt += vec3(.26, .06, .24) * band * (.55 + .45 * w) + vec3(.05, .07, .22) * smoothstep(.2, 1., w);
        vec3 c = mix(mix(day, eve, uE), ngt, nt); float s = star(d, 46., .80) + .7 * star(d.yzx, 90., .86); c += s * vec3(1., .90, .98) * (.18 + (.95 * nt) + .3 * uE); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); m.name = 'cube track sky'; m.frustumCulled = false; m.renderOrder = -1.5; return m; }
/* the CHECKPOINTS: a thin frame over the road at each, the next one lit (one draw; the start one is wider) */
function ctGates() { const P = [], K = [], p = new THREE.Vector3(); const v = (l, u, y, dl, k) => { const i = Math.floor(ctMod(l, CT.len) / CT.ds) % CT.n; ctMap(CT.X[i] + CT.TS[i] * u + CT.TX[i] * dl, CT.S[i] - CT.TX[i] * u + CT.TS[i] * dl, y, p); P.push(p.x, p.y, p.z); K.push(k); };
  const box = (l, u0, u1, y0, y1, d, k) => { const c = [[u0, y0, -d], [u1, y0, -d], [u1, y1, -d], [u0, y1, -d], [u0, y0, d], [u1, y0, d], [u1, y1, d], [u0, y1, d]]; for (const f of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) for (const j of [0, 1, 2, 0, 2, 3]) v(l, c[f[j]][0], c[f[j]][1], c[f[j]][2], k); };
  CT.cp.forEach((l, k) => { const w = CT.hw + .3, h = k ? 10 : 12, t = k ? .16 : .4; box(l, -w - t, -w, 0, h, t, k); box(l, w, w + t, 0, h, t, k); box(l, -w, w, h - t * 2, h, t, k); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, uniforms: { uK: { value: 1 }, uT: { value: 0 } }, vertexShader: `attribute float aK; uniform float uK; varying float vL; void main() { vL = 1. - step(.5, abs(aK - uK)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uT; varying float vL; void main() { gl_FragColor = vec4(mix(vec3(.50, .36, .62), vec3(1., .42, .74) * (1.15 + .2 * sin(uT * 5.)), vL), 1.);
      #include <colorspace_fragment>
    }` })); m.name = 'cube track gates'; m.frustumCulled = false; return m; }

// ---- BUILD (under the loader's cover, so all of it is warm before she sees it)
function ctBuild() { const P = player; ctRoad(); ENEMY.on = false; try { enemyHide(); } catch (e) {} const G = CT.g = new THREE.Group(); G.name = 'cube track'; G.userData.noLook = true; CT.gi = new THREE.Matrix4();
  G.add(CT.sky = ctSky(), CT.road = ctRoadMesh(), CT.lines = ctLines(), CT.hole = ctHole(), CT.gates = ctGates()); scene.add(G); CT.built = true;
  ctSpot(CT.cp[0] - 14, 2.6, _cubA); P.pos.copy(_cubA); P.vel.set(0, 0, 0); P.yaw = CT.yaw; camYaw = CT.yaw; P.safe = P.pos.clone(); P.grounded = true; const V = vehSpawn('buggy', ctSpot(CT.cp[0] - 12, 0, new THREE.Vector3()), CT.yaw); CT.car = V;
  ctTurn(0); try { pickWarm(G); } catch (e) {} setTimeout(() => { try { lootToast('CUBE TRACK: DRIVE OVER THE EDGE', 0xff9ad0); } catch (e) {} }, 1500); }
function ctRebuild() { if (!CT.built) return; ctRoad(); for (const [k, f] of [['road', ctRoadMesh], ['lines', ctLines], ['gates', ctGates]]) { const o = CT[k], m = f(); CT.g.remove(o); o.geometry.dispose(); m.material = o.material; CT[k] = m; CT.g.add(m); } ctBack(CT.car, 0); }
const ctRider = () => VEH.list.find(V => V.ride && !V.board) || null;
/* TURN THE WORLD: the road under whoever leads (the car she drives, else she) lies on the flat strip */
function ctTurn(dt) { const V = ctRider(), P = player, z = (V ? V.pos.z : P.pos.z) - CT.O.z; if (CT.ref !== V) { CT.off = CT.s0 + CT.off - z; if (Math.abs(CT.off) > 12) CT.off = 0; CT.ref = V; } CT.off *= Math.exp(-6 * dt);
  CT.s0 = z + CT.off; ctPlace(CT.s0, CT.g.position, CT.g.quaternion); CT.g.updateMatrixWorld(true); CT.gi.copy(CT.g.matrixWorld).invert(); }
// ---- THE CAMERA: the car's own (behind + above it), then TIPPED about the car by the angle the road turns in the next CT.look seconds, eased (a critically damped spring: no snap at the start or the end of an edge)
function ctCam(V, cam, dt) { const s = V.pos.z - CT.O.z, vz = V.vel.z, want = clamp((ctAng(s + clamp(vz * CT.look, -26, 26)) - ctAng(s)) * CT.tip, -.62, .62), w = 2 / Math.max(.05, CT.ease); let x = CT.cam - want; const e = Math.exp(-w * dt), j = (CT.camV + w * x) * dt; CT.camV = (CT.camV - w * j) * e; CT.cam = want + (x + j) * e;
  if (Math.abs(CT.cam) < 1e-4) return; _cubQ.setFromAxisAngle(_cubX, CT.cam); cam.position.sub(V.pos).applyQuaternion(_cubQ).add(V.pos); cam.quaternion.premultiply(_cubQ.setFromAxisAngle(_cubX, CT.cam * CT.view)); cam.updateMatrixWorld(); }   /* (it RISES by the whole tip, but looks down by less: the road's far rim stays in the picture) */

// ---- THE FALL: off the road -> pulled into the hole -> dark -> back at the last checkpoint. One at a time: a car (with or without her) or she on foot
function ctFallStart(T) { const p = T ? T.pos : player.pos, v = T ? T.vel : player.vel; CT.falls++; CT.fall = { T, t: 0, p0: p.clone(), v0: v.clone().clampLength(0, 26), c: CT.g.position.clone(), q: new THREE.Quaternion(), ax: new THREE.Vector3(rand(-.5, .5), rand(-.4, .4), 1).normalize(), sp: new THREE.Vector3(.3, .2, 1).normalize(), sx: 1, sz: 1, cp: camera.position.clone(), cq: camera.quaternion.clone(), her: !T || T.ride };
  if (T) { T.boosting = false; if (T.flames) for (const f of T.flames) f.visible = false; } try { sfxSet('whoosh', .7, .45, .55); } catch (e) {} }
function ctFallTick(dt) { const L = CT.fall; if (!L) return; L.t += dt; const D = CT.pull, u = clamp(L.t / D, 0, 1), T = L.T, p = T ? T.pos : player.pos, k = 1 - Math.pow(u, 2.6), ease = L.t * (1 - u) * (1 - u);
  p.copy(L.p0).sub(L.c).addScaledVector(L.v0, ease).multiplyScalar(k).applyAxisAngle(L.sp, 2.4 * u * u * u).add(L.c); if (T) { T.vel.set(0, 0, 0); T.speed = 0; } else { player.vel.set(0, 0, 0); player.grounded = false; }
  L.q.setFromAxisAngle(L.ax, 5 * u * u + .8 * u); L.sx = 1 - .75 * u * u * u; L.sz = 1 + .6 * u * u * (1 - u) * 2 - .5 * u * u * u; CT.hU.uP.value = ctSm(u * 1.6);
  ctDark(clamp((L.t - D + .16) / .14, 0, 1)); if (L.t >= D + .14) { CT.fall = null; ctBack(T, CT.last, L.her); CT.unDark = .22; } }
function ctFallCam(cam, dt) { const L = CT.fall, p = L.T ? L.T.pos : player.pos, u = clamp(L.t / CT.pull, 0, 1); _cubA.copy(p).sub(L.c); const d = _cubA.length() || 1; _cubA.divideScalar(d); /* behind the car, on the far side of it from the hole, closing in */ _cubB.copy(p).addScaledVector(_cubA, 9).addScaledVector(_cubC.set(0, 0, 1).applyQuaternion(L.cq), 2.5);
  L.cp.lerp(_cubB, 1 - Math.exp(-(2.5 + 5 * u) * dt)); cam.position.copy(L.cp); _cubM.lookAt(cam.position, _cubA.copy(p).lerp(L.c, .25), _cubC.set(0, 1, 0).applyQuaternion(L.cq)); L.cq.slerp(_cubQ.setFromRotationMatrix(_cubM), 1 - Math.exp(-7 * dt)); cam.quaternion.copy(L.cq); cam.updateMatrixWorld(); }
/* the short dark: one plain black sheet over the picture */
function ctDark(a) { let d = CT.dk; if (!d) { if (a <= 0) return; d = CT.dk = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#05020a;pointer-events:none;z-index:3;opacity:0'; document.body.appendChild(d); } const o = a.toFixed(2); if (CT.dkO !== o) { CT.dkO = o; d.style.opacity = o; d.style.display = a > 0 ? 'block' : 'none'; } }
/* BACK ON THE ROAD at checkpoint k (her in it, or beside it) */
function ctBack(T, k, her = true) { const l = CT.cp[k] + 2, P = player, V = T || CT.car; if (V) { const r = V.ride; V.ride = false; vehPlace(V, ctSpot(l, 0, _cubA), CT.yaw); V.ride = r; V.root.scale.setScalar(1); V.speed = 0; V._stuck = 0; if (V._rf) V._rf = null; }
  if (her && !(V && V.ride)) { ctSpot(l, 3.4, P.pos); P.vel.set(0, 0, 0); P.yaw = camYaw = CT.yaw; P.grounded = true; P.safe = P.pos.clone(); } CT.cam = CT.camV = 0; CT.off = 0; CT.ref = undefined; CT.hU.uP.value = 0; CT.blink = 1; CT.l = ctMod(l, CT.len); ctTurn(1); if (V) vehOrient(V); try { sfxSet('land', .4, .9, 1); } catch (e) {} }
// ---- CHECKPOINTS in order: k counts only when it is the next one; the start line closes a lap only after all the others
function ctLap(V, dt) { const h = ctAt(V.pos.x - CT.O.x, V.pos.z - CT.O.z), l = h.l, d0 = CT.l; CT.l = l; CT.u = h.u; if (CT.run) CT.t += dt; const mv = ctMod(l - d0 + CT.len / 2, CT.len) - CT.len / 2; if (!(mv > 0) || mv > 12 || Math.abs(h.u) > CT.hw + 1.5 || V.pos.y < CT.O.y - 1) return;
  const g = CT.next, at = CT.cp[g]; if (ctMod(at - d0, CT.len) > mv || at === d0) { if (!CT.run && ctMod(CT.cp[0] - d0, CT.len) <= mv) { CT.run = true; CT.t = 0; } return; }
  CT.last = g; CT.next = (g + 1) % 8; try { sfxSet('ui', .5, 1.2, 1.3); } catch (e) {} if (g === 0) { CT.lap++; const t = CT.t; CT.t = 0; CT.best = CT.best ? Math.min(CT.best, t) : t; CT.lastT = t; if (dt > 0) try { lootToast('LAP ' + CT.lap + '   ' + t.toFixed(1) + ' s' + (t <= CT.best ? '   BEST' : ''), 0xff9ad0); } catch (e) {} } }
// ---- THE FRAME
function ctTick(dt) { const P = player, V = ctRider(); if (CT.fall) ctFallTick(dt); else { if (V) ctLap(V, dt); for (const q of VEH.list) if (q.root.visible && q.pos.y < CT.O.y - 2.2 && !CT.fall) ctFallStart(q); if (!CT.fall && !drvRiding()) { if (P.pos.y < CT.O.y - 2.2) ctFallStart(null); else rdWallPush(P.pos, P.vel, P.pos.y, .35, 'p'); } }
  if (CT.unDark > 0) { CT.unDark -= dt; ctDark(clamp(CT.unDark / .22, 0, 1)); } CT.blink = Math.max(0, CT.blink - dt); const t = CT.hU.uT.value += dt * (1 + 2.5 * CT.hU.uP.value), n = TIME.f || 0; CT.hU.uN.value = n;
  CT.sky.material.uniforms.uN.value = n; CT.sky.material.uniforms.uE.value = TIME.e || 0; CT.mat.emissiveIntensity = .55 + .9 * n; const U = CT.lines.material.uniforms; U.uT.value = t % 600; U.uK.value = .5 + .1 * n; CT.gates.material.uniforms.uK.value = CT.next; CT.gates.material.uniforms.uT.value = t % 600; }
/* only this place's own sky: the city's sky layers, mountains, ground + far things are off (looked for again now and then: some load late) */
CT.hide = new Set(); function ctHide() { if (!(CT.hT > 0)) { CT.hT = 45; for (const o of scene.children) { if (o === CT.g || o === GFROOT || o.isLight || CT.hide.has(o)) continue; const nm = o.name || ''; let far = o === ground || o === nightG || (typeof farG !== 'undefined' && o === farG) || (typeof mtnL !== 'undefined' && mtnL.includes(o)) || o === SKYLIFE.g || /^(hzn|sky|tripo|cloud|moon|sun)/i.test(nm); if (!far) o.traverse(q => { if (!far && (q.isMesh || q.isPoints) && q.renderOrder <= -2) far = true; }); if (far) CT.hide.add(o); } } CT.hT--; for (const o of CT.hide) o.visible = false; if (scene.background) scene.background = null; }
if (CT.on) {
  update = (up => function (dt) { const r = up.apply(this, arguments); try { if (CT.built && !selecting) ctTick(Math.min(dt, .05)); } catch (e) { if (CT.err++ < 3) console.warn('cubetrack', e); } return r; })(update);
  truckPost = (f => function (cam, P, dt) { try { if (CT.built && !CT.fall) ctTurn(Math.min(dt, .05)); } catch (e) { if (CT.err++ < 3) console.warn('cubetrack turn', e); } const r = f.apply(this, arguments);
    try { if (CT.built && !selecting && !(typeof DBG !== 'undefined' && DBG.camHook)) { if (CT.fall) { if (CT.fall.her) ctFallCam(cam, Math.min(dt, .05)); } else { const V = ctRider(); if (V) ctCam(V, cam, Math.min(dt, .05)); else CT.cam = CT.camV = 0; } } } catch (e) { if (CT.err++ < 3) console.warn('cubetrack cam', e); } return r; })(truckPost);
  lookRender = (lr => function (sc) { if (sc !== scene || !CT.built) return lr.apply(this, arguments); try { ctHide(); try { KL.afu.uAfMode.value = 0; } catch (e) {} renderer.getSize(CT.lines.material.uniforms.uR.value); } catch (e) { if (CT.err++ < 3) console.warn('cubetrack draw', e); }
    const V = CT.car, off = CT.blink > 0 && V && Math.floor(CT.blink * 12) % 2 === 1; if (off) V.root.visible = false; const her = off && root.visible && V.ride; if (her) root.visible = false; try { return lr.apply(this, arguments); } finally { if (off) V.root.visible = true; if (her) root.visible = true; } })(lookRender);
}
// ---- THE AUTOPILOT (the check): the stick toward a point ahead on the centre line, the throttle to a speed. Runs the car's own physics without drawing: did it keep to the road?
function ctAuto(speed = 25, laps = 3, id = 'buggy') { const V = VEH.byId[id], dt = 1 / 60, was = [CT.lap, CT.next, CT.run, CT.last, CT.hits], top = V.top; ctBack(V, 0); V.top = Math.max(top, speed + 3); CT.lap = 0; CT.next = 1; CT.l = ctMod(CT.cp[0] + 2, CT.len); CT.run = true; CT.hits = 0; let maxU = 0, off = 0, n = 0, vs = 0, minY = 1e9, maxY = -1e9; const o = {}, a = new THREE.Vector3();
  drvSim(id, 60 * 400, T => { ctAt(T.pos.x - CT.O.x, T.pos.z - CT.O.z, o); if (CT.lap >= laps || off) return null; const v = T.speed || 0, i = Math.floor(ctMod(o.l + 7 + v * .42, CT.len) / CT.ds) % CT.n; const tx = CT.X[i], ts = CT.S[i], s = T.pos.z - CT.O.z, ds = ctMod(ts - s + CT.P / 2, CT.P) - CT.P / 2, yw = Math.atan2(tx - (T.pos.x - CT.O.x), ds), d = Math.atan2(Math.sin(yw - T.yaw), Math.cos(yw - T.yaw));
    return [clamp(-d * 2.6, -1, 1) * .9, clamp((speed - v) * .5, -.3, 1), 0]; }, T => { ctLap(T, 0); n++; vs += T.speed; if (n > 90) { maxU = Math.max(maxU, Math.abs(CT.u)); minY = Math.min(minY, T.pos.y - CT.O.y); maxY = Math.max(maxY, T.pos.y - CT.O.y); } if (T.pos.y < CT.O.y - 1) off++; });
  V.top = top; const r = { speed, laps: CT.lap, off, wall: CT.hits, avg: +(vs / n).toFixed(1), secs: +(n / 60).toFixed(1), maxOffCentre: +maxU.toFixed(2), bodyY: [+minY.toFixed(2), +maxY.toFixed(2)] }; [CT.lap, CT.next, CT.run, CT.last, CT.hits] = was; ctBack(V, 0); CT.blink = 0; return r; }

setTimeout(() => { if (!CT.on) return; if (window.JAX) window.JAX.ct = { CT, at: ctAt, map: ctMap, ang: ctAng, spot: ctSpot, auto: ctAuto, back: ctBack, fall: () => ctFallStart(ctRider() || CT.car), tick: ctTick, veh: () => CT.car, on: () => { vehOn(CT.car, player); CT.car.board = null; }, dbg: m => { VEH.dbg = m; }, time: m => { TIME.mode = m; } }; if (typeof perfStep !== 'function') return; const S = 'VEHICLES/ROADS';
  const st = (n, k, d, lo, hi, f, re) => perfStep('CUBE TRACK ' + n, () => CT[k], v => { CT[k] = v; ctSave(); if (re) ctRebuild(); }, d, lo, hi, f, S);
  st('EDGE RADIUS (rebuilds)', 'R', 5, 15, 45, v => v + ' m', true); st('SIDE (half; rebuilds)', 'H', 5, 70, 130, v => v * 2 + ' m', true); st('CAMERA LOOK-AHEAD', 'look', .05, 0, 1.2, v => v.toFixed(2) + ' s'); st('CAMERA EASE (smaller = quicker)', 'ease', .05, .05, 1.2, v => v.toFixed(2) + ' s'); st('CAMERA TIP x', 'tip', .1, 0, 1.6, v => v.toFixed(1)); st('CAMERA LOOKS DOWN x (of the tip)', 'view', .05, 0, 1.2, v => v.toFixed(2)); st('LIGHTNESS OVER AN EDGE', 'light', .05, 0, 1, v => v.toFixed(2)); st('PULL INTO THE HOLE', 'pull', .05, .7, 2.2, v => v.toFixed(2) + ' s');
  { const b = document.createElement('button'); b.textContent = 'CUBE TRACK: CAR TO THE LAST CHECKPOINT'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ctBack(CT.car, CT.last); }); perfRow(S, b); }
  { const d = document.createElement('div'); d.style.cssText = 'font:11px ui-monospace,Menlo,monospace;color:#cfc6ff;padding:4px 2px'; perfRow(S, d); setInterval(() => { if (CT.built) d.textContent = `cube track ${Math.round(CT.len)} m, tightest bend ${Math.round(CT.minR)} m | lap ${CT.lap} ${CT.t.toFixed(1)} s, best ${CT.best ? CT.best.toFixed(1) : '-'} | next checkpoint ${CT.next + 1}/8 | falls ${CT.falls} | wall hits ${CT.hits}`; }, 1000); } }, 0);
