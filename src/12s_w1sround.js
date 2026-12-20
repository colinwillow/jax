// ================================================================ WORLD 1, PIECE 3 -- THE ROUND BLOCK PLANET (Colin on 2350: "the cubes are huge ... the planet should be quite a bit
// smaller ... made of cubes but actually ROUND ... I can't melee or smash into it ... too big, boring").
// A LITTLE PLANET, radius W1SR.R = 6 m (a lap 38 m: 5.5 s running, 3.7 s sprinting -- MOVE_TABLE), made of REAL BREAKABLE 1 m BLOCKS laid as a CUBED SPHERE:
//   * LAYERS of blocks, each a cubed-sphere grid (equi-angular, the cube turned to the piece: X = the landing, Y = the rule axis A) at its own radius, its
//     cells ~1 m: every block sits TANGENT to the sphere, oriented to its normal, in curved rows like tiles on a globe -- the silhouette is round, and the
//     tangent boxes leave a thin groove at the top of every joint (the grout). 3 layers from the 6 m skin down to a hollow CORE CHAMBER (3 m): a slam or two digs to the core.
//   * the OUTER two layers: purple STONE (the shell); three SEAMS (great circles) cut the top layer away and light the block under it cyan; then the dark
//     purple MANTLE; the innermost layer is cyan GLASS round the chamber; the CORE in it (the voxel ball's machine heart, scaled down).
//   * DRAWN: only EXPOSED blocks (an open face toward air: the skin, a crater's walls), as TWO InstancedMeshes (stone: Standard, a painted block face +
//     a colour per block; lit: Basic, the seams + the lining) = 2 draws, ~12 tris a block.
//   * EVERYTHING BREAKS IT, as it breaks the buildings: every bullet takes the block it reaches (09 bulletHit, through 12s_w1sphere w1sShot), every blast a
//     ragged ball (03 explode -> 02b voxBlast), melee -- the pick, the sword, the fists (09 -> 02b voxMelee), the air slam / ground pound's crater
//     (09 slamImpact), and landing on it hard (> W1SR.smash m/s). The chips are the game's debris, falling to THIS planet (02b voxDeb, d.w1r).
//   * WALKING: the voxel ball's walk surface and walls (12s_w1svox w1svFloor / w1svResolve) read this planet through W1SR.on (w1svSol / w1svTop0): her
//     floor = the outer radius of the topmost block under her (so on the intact skin she runs on a ROUND 12 m sphere), she drops into a hole and stands on
//     what is left, its walls are exact in her frame, the shaft drops her onto the core (the beat).
// Movable: the blocks live in a group at the planet's centre (instance matrices relative to it); I.moveTo(p) moves the whole planet. Debug: JAX.w1sr.
const W1SR = { on: false, R: 6, s: 1, chamber: 3, rc: 2.3, smash: 16, reach: [10, 4],   /* (his scale ref, Dec 20: 'a few hero-heights across') R 6: a lap 38 m = 5.5 s running, 3.7 s sprinting; the core 3 blocks down (one or two slams); the pull reach scaled with it */ I: null, L: [], blocks: null, n: 0, dirty: false, broken: [], regrowT: 0, stat: {} };
const W1SRP = { shell: [.56, .36, .84], shell2: [.46, .3, .72], mantle: [.34, .22, .52],   /* a deeper purple by day */ seam: [.4, 2.1, 2.6], glass: [.25, 1.25, 1.55] };
// the cube's six faces in its own axes [normal, e (i grows), u (j grows)]: the same convention as the tile grid (12s_w1ssub W1SSF)
const W1SRF = [['X', 'Z', 'Y'], ['-X', '-Z', 'Y'], ['Y', 'X', '-Z'], ['-Y', 'X', 'Z'], ['Z', '-X', 'Y'], ['-Z', 'X', 'Y']];
function w1srAx(F, k) { const s = k[0] === '-' ? -1 : 1; return F[k.replace('-', '')].clone().multiplyScalar(s); }
const _w1r1 = new THREE.Vector3(), _w1r2 = new THREE.Vector3(), _w1r3 = new THREE.Vector3(), _w1rq = new THREE.Quaternion(), _w1rm = new THREE.Matrix4(), _w1rs = new THREE.Vector3();
// the cell of layer k holding a (unit) direction d -> its index in W1SR.blocks, or -1
function w1srCell(k, d) { const Ly = W1SR.L[k]; if (!Ly) return -1; let f = 0, best = -9; for (let q = 0; q < 6; q++) { const v = d.dot(W1SR.F[q].n); if (v > best) { best = v; f = q; } }
  const F = W1SR.F[f], N = Ly.N, a = Math.atan(d.dot(F.e) / best) / (Math.PI / 4), b = Math.atan(d.dot(F.u) / best) / (Math.PI / 4);
  const i = Math.min(N - 1, Math.max(0, Math.floor((a + 1) / 2 * N))), j = Math.min(N - 1, Math.max(0, Math.floor((b + 1) / 2 * N))); return Ly.o + (f * N + j) * N + i; }
// is there a block at a world point (the walk surface, the walls, the debris, the bullets)
function w1srIdAt(x, y, z) { const I = W1SR.I; if (!I) return -1; _w1r1.set(x - I.c.x, y - I.c.y, z - I.c.z); const r = _w1r1.length(); if (r > W1SR.R || r < W1SR.chamber) return -1;
  const k = Math.floor((W1SR.R - r) / W1SR.s); if (k < 0 || k >= W1SR.L.length) return -1; return w1srCell(k, _w1r1.divideScalar(r)); }
function w1srSolid(x, y, z) { const id = w1srIdAt(x, y, z); return id >= 0 && W1SR.blocks.alive[id] === 1; }
// ---- BUILD the planet on instance I (its centre I.c, its axes from the piece: X = land, Y = A)
function w1srBuild(I) { const R = W1SR.R, s = W1SR.s; I.R = R; W1SR.I = I; W1SR.on = true;
  const X = I.land.clone(), Y = I.A.clone(), Z = new THREE.Vector3().crossVectors(X, Y), FA = { X, Y, Z }; W1SR.F = W1SRF.map(([n, e, u]) => ({ n: w1srAx(FA, n), e: w1srAx(FA, e), u: w1srAx(FA, u) }));
  // the layers: outer radius R - k s, its grid N a face edge (cells ~s at its mid radius)
  W1SR.L = []; let o = 0; for (let k = 0; R - k * s - s >= W1SR.chamber - 1e-6; k++) { const rm = R - k * s - s / 2, N = Math.max(2, Math.round(Math.PI / 2 * rm / s)); W1SR.L.push({ k, ro: R - k * s, rm, N, o }); o += 6 * N * N; }
  const n = o, B = W1SR.blocks = { n, alive: new Uint8Array(n), style: new Uint8Array(n), vis: new Uint8Array(n), c: new Float32Array(n * 3), q: new Float32Array(n * 4), sc: new Float32Array(n * 3), tint: new Float32Array(n), layer: new Uint8Array(n) };
  const seams = [I.A.clone().applyAxisAngle(I.land, .6), I.land.clone().applyAxisAngle(I.A, Math.PI / 2).applyAxisAngle(I.land, -.9), I.A.clone().applyAxisAngle(I.B, 1.1)].map(v => v.normalize());
  // the TUNNEL to the core: along the world axis farthest from the landing / the socket (a shaft through every layer)
  const cand = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a)); let best = null, bs = 9;
  for (const a of cand) { const v = Math.max(a.dot(I.land), a.dot(I.sockN), Math.abs(a.dot(I.A)) * .9); if (v < bs) { bs = v; best = a; } } I.tunnel = best; I.tunnelP = I.c.clone().addScaledVector(best, R);
  const RNG = w1spRng(13), last = W1SR.L.length - 1;
  for (const Ly of W1SR.L) { const N = Ly.N; for (let f = 0; f < 6; f++) { const F = W1SR.F[f]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const id = Ly.o + (f * N + j) * N + i;
      const dir = (x, y) => _w1r2.copy(F.n).addScaledVector(F.e, Math.tan((x / N * 2 - 1) * Math.PI / 4)).addScaledVector(F.u, Math.tan((y / N * 2 - 1) * Math.PI / 4)).normalize();
      const d = dir(i + .5, j + .5).clone(), p = d.clone().multiplyScalar(Ly.rm);
      // the block's frame: up = the normal, z along the face's u (a meridian on the side faces), its width = the cell's own (edge midpoints)
      const we = dir(i + 1, j + .5).clone().multiplyScalar(Ly.rm).distanceTo(dir(i, j + .5).clone().multiplyScalar(Ly.rm)), wu = dir(i + .5, j + 1).clone().multiplyScalar(Ly.rm).distanceTo(dir(i + .5, j).clone().multiplyScalar(Ly.rm));
      const zz = F.u.clone().addScaledVector(d, -F.u.dot(d)).normalize(), xx = new THREE.Vector3().crossVectors(d, zz); _w1rq.setFromRotationMatrix(_w1rm.makeBasis(xx, d, zz));
      B.c.set([p.x, p.y, p.z], id * 3); B.q.set([_w1rq.x, _w1rq.y, _w1rq.z, _w1rq.w], id * 4); B.sc.set([we * 1.01, s * .97, wu * 1.01], id * 3); B.layer[id] = Ly.k; B.tint[id] = .88 + RNG() * .24;
      let st = Ly.k <= 1 ? (RNG() < .5 ? 1 : 2) : Ly.k === last ? 5 : 3, alive = 1;   /* 1/2 shell (two tones), 3 mantle, 4 seam, 5 glass */
      if (Ly.k <= 1 && seams.some(a => Math.abs(d.dot(a)) * Ly.ro < .55)) { if (Ly.k === 0) alive = 0; else st = 4; }   /* a SEAM: the top block cut away, the one under it lit */
      { const al = p.dot(best), off = p.clone().addScaledVector(best, -al).length(); if (al > 0 && off < .85) alive = 0; }   /* the shaft */
      B.alive[id] = alive; B.style[id] = st; } } }
  W1SR.alive0 = B.alive.slice();
  // the spatial hash (2 m buckets of block centres): a break re-checks only its neighbours
  W1SR.hash = new Map(); for (let id = 0; id < n; id++) { const k = w1srHK(B.c[id * 3], B.c[id * 3 + 1], B.c[id * 3 + 2]); let L = W1SR.hash.get(k); if (!L) W1SR.hash.set(k, L = []); L.push(id); }
  for (let id = 0; id < n; id++) B.vis[id] = B.alive[id] && w1srExposed(id) ? 1 : 0;
  // the meshes: a group at the centre (movable), two InstancedMeshes sized to every block that could ever show of their kind
  const g = new THREE.Group(); g.position.copy(I.c); scene.add(g); W1SR.g = g; const T = w1srTex();
  let nS = 0, nL = 0; for (let id = 0; id < n; id++) { if (B.style[id] >= 4) nL++; else nS++; }
  const box = new THREE.BoxGeometry(1, 1, 1); W1SR.stoneM = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ map: T, roughness: .84, metalness: .05 }), nS); W1SR.litM = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ map: T, toneMapped: false }), nL);
  for (const M of [W1SR.stoneM, W1SR.litM]) { M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; g.add(M); M.setColorAt(0, new THREE.Color(1, 1, 1)); } W1SR.stoneM.castShadow = true; W1SR.stoneM.receiveShadow = true;
  w1srUpload(); w1srCore(I);
  try { warmObj(g); warmObj(W1SR.core.g); } catch (e) {}
  I.moveTo = p => { I.c.copy(p); g.position.copy(p); W1SR.core.g.position.copy(p); I.crysP.copy(p); I.nodeP.copy(p); };
  I.crysP = I.c.clone(); I.nodeP = I.c.clone(); I.round = true;
  W1SV.I = I; W1SV.rc = W1SR.rc; W1SV.on = true; w1svHooks(); w1srHooks();
  I.stat.round = { blocks: n, layers: W1SR.L.length, N: W1SR.L.map(L => L.N), shown: W1SR.stat.shown }; return I; }
const w1srHK = (x, y, z) => Math.floor(x / 2) + ',' + Math.floor(y / 2) + ',' + Math.floor(z / 2);
// exposed = a face toward air: no block just outside it, inside it, or at its four sides (each tested by a point a little past that face)
function w1srExposed(id) { const B = W1SR.blocks, I = W1SR.I, cx = B.c[id * 3], cy = B.c[id * 3 + 1], cz = B.c[id * 3 + 2]; _w1rq.fromArray(B.q, id * 4);
  const hx = B.sc[id * 3] / 2 + .25, hy = W1SR.s / 2 + .25, hz = B.sc[id * 3 + 2] / 2 + .25;
  for (const [x, y, z] of [[0, hy, 0], [0, -hy, 0], [hx, 0, 0], [-hx, 0, 0], [0, 0, hz], [0, 0, -hz]]) { _w1r3.set(x, y, z).applyQuaternion(_w1rq); const px = I.c.x + cx + _w1r3.x, py = I.c.y + cy + _w1r3.y, pz = I.c.z + cz + _w1r3.z;
    const o = w1srIdAt(px, py, pz); if (o < 0 || !B.alive[o]) return true; } return false; }
// rebuild the instance lists (only the exposed, alive blocks) -- once a frame at most, when something broke
function w1srUpload() { const B = W1SR.blocks; let a = 0, b = 0; const col = new THREE.Color();
  for (let id = 0; id < B.n; id++) { if (!B.vis[id] || !B.alive[id]) continue; _w1rq.fromArray(B.q, id * 4); _w1rs.fromArray(B.sc, id * 3); _w1r2.fromArray(B.c, id * 3); _w1rm.compose(_w1r2, _w1rq, _w1rs);
    const st = B.style[id], t = B.tint[id], P = st === 1 ? W1SRP.shell : st === 2 ? W1SRP.shell2 : st === 3 ? W1SRP.mantle : st === 4 ? W1SRP.seam : W1SRP.glass; col.setRGB(P[0] * t, P[1] * t, P[2] * t);
    if (st >= 4) { W1SR.litM.setMatrixAt(b, _w1rm); W1SR.litM.setColorAt(b, col); b++; } else { W1SR.stoneM.setMatrixAt(a, _w1rm); W1SR.stoneM.setColorAt(a, col); a++; } }
  for (const [M, k] of [[W1SR.stoneM, a], [W1SR.litM, b]]) { M.count = k; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; }
  W1SR.stat.shown = a + b; W1SR.stat.tris = (a + b) * 12; W1SR.dirty = false; }
// THE PAINTED BLOCK FACE: one carved stone block (lit top-left lip, shadowed bottom-right, mottling, a chip or two) -- white, the instance colour tints it
function w1srTex() { if (W1SR.tex) return W1SR.tex; const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), R = w1spRng(21);
  g.fillStyle = '#b8b4c0'; g.fillRect(0, 0, N, N);
  for (let k = 0; k < 160; k++) { const x = R() * N, y = R() * N, lt = (1 - x / N) * .5 + (1 - y / N) * .5; g.globalAlpha = .06 + R() * .12; g.fillStyle = R() < .5 ? `rgba(255,255,255,1)` : `rgba(40,30,60,1)`; if (R() < lt) g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(x, y, 4 + R() * 14, 2 + R() * 5, R() * 3, 0, 6.283); g.fill(); }
  g.globalAlpha = .85; g.fillStyle = '#f4f0ff'; g.fillRect(0, 0, N, 5); g.fillRect(0, 0, 5, N); g.fillStyle = '#4a4058'; g.fillRect(0, N - 6, N, 6); g.fillRect(N - 6, 0, 6, N);
  g.globalAlpha = .5; g.strokeStyle = '#5a5068'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(N * .62, 6); g.lineTo(N * .55, N * .3); g.lineTo(N * .66, N * .48); g.stroke(); g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return W1SR.tex = t; }
// THE CORE (scaled to the little planet): the faceted heart in three turning ring cages, light running round them; she stands on the cages (W1SR.rc)
function w1srCore(I) { const M = w1spMats(), cg = new THREE.Group(); cg.position.copy(I.c); scene.add(cg);
  const heart = new THREE.Mesh(w1spFin(new THREE.OctahedronGeometry(.85, 0).scale(1, 1.35, 1), [.4, 1.9, 2.4]), M.glow); cg.add(heart);
  const shell = new THREE.Mesh(w1spFin(new THREE.IcosahedronGeometry(1.15, 0), [.5, .5, .58]), M.metal); cg.add(shell); const rings = [];
  for (let k = 0; k < 3; k++) { const rg = new THREE.Group(), R2 = W1SR.rc - .1 + k * .04, P = w1spNew();
    w1spAdd(P, 'metal', new THREE.TorusGeometry(R2, .14, 4, 24), W1SPC.metalD); for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283; w1spAdd(P, 'metal', w1spBox(.32, .32, .38, .05), W1SPC.metal, w1spM(Math.cos(a) * R2, Math.sin(a) * R2, 0, 0, 0, a)); }
    w1spAdd(P, 'seam', new THREE.TorusGeometry(R2 + .03, .05, 3, 48), W1SPC.cyan); const S = w1spMesh(P); rg.add(S.g); cg.add(rg); rg.rotation.set(k * 1.1, k * .7, k * .4);
    rings.push({ g: rg, ax: new THREE.Vector3(Math.sin(k * 2.1), Math.cos(k * 1.3), Math.sin(k * .7 + 1)).normalize(), w: .35 + k * .22 }); }
  W1SV.core = W1SR.core = { g: cg, heart, shell, rings, taken: false }; }
// ---- BREAKING. A block goes: its neighbours are re-checked for exposure, the instance lists rebuild next frame, chips fly (falling to THIS planet)
function w1srKill(id, push) { const B = W1SR.blocks; if (!B.alive[id]) return false; B.alive[id] = 0; B.vis[id] = 0; W1SR.dirty = true; W1SR.broken.push([id, clock]); W1SR.stat.broken = (W1SR.stat.broken || 0) + 1;
  const I = W1SR.I, cx = B.c[id * 3], cy = B.c[id * 3 + 1], cz = B.c[id * 3 + 2];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const L = W1SR.hash.get(w1srHK(cx + dx * 2, cy + dy * 2, cz + dz * 2)); if (!L) continue;
    for (const o of L) if (B.alive[o] && !B.vis[o]) { const ddx = B.c[o * 3] - cx, ddy = B.c[o * 3 + 1] - cy, ddz = B.c[o * 3 + 2] - cz; if (ddx * ddx + ddy * ddy + ddz * ddz < 4.2) B.vis[o] = w1srExposed(o) ? 1 : 0; } }
  const wx = I.c.x + cx, wy = I.c.y + cy, wz = I.c.z + cz, st = B.style[id], P = st === 1 ? W1SRP.shell : st === 2 ? W1SRP.shell2 : st === 3 ? W1SRP.mantle : st === 4 ? W1SRP.seam : W1SRP.glass, hex = new THREE.Color(Math.min(1, P[0] * .55), Math.min(1, P[1] * .55), Math.min(1, P[2] * .55)).getHex();
  _w1r3.set(cx, cy, cz).normalize(); if (push) _w1r3.lerp(push, .5); const nc = Math.random() < .4 ? 2 : 1;
  for (let q = 0; q < nc; q++) { const f = rand(3, 7), d = spawnDebris(wx, wy, wz, _w1r3.x * f + rand(-2, 2), _w1r3.y * f + rand(-2, 2), _w1r3.z * f + rand(-2, 2), hex, rand(.3, .5), rand(2.5, 4.5), 10, null); if (d) { d.vg = 1; d.w1r = 1; } }
  return st; }
// a ragged ball of blocks round a world point (a blast, a melee blow, the slam's crater, a hard landing)
function w1srCarve(p, R, push = null, cap = 60) { if (!W1SR.on || !W1SR.blocks) return 0; const I = W1SR.I, B = W1SR.blocks; if (p.distanceTo(I.c) > W1SR.R + R + 1) return 0; let n = 0;
  const lx = p.x - I.c.x, ly = p.y - I.c.y, lz = p.z - I.c.z, rb = Math.ceil(R / 2) + 1;
  for (let dx = -rb; dx <= rb; dx++) for (let dy = -rb; dy <= rb; dy++) for (let dz = -rb; dz <= rb; dz++) { const L = W1SR.hash.get(w1srHK(lx + dx * 2, ly + dy * 2, lz + dz * 2)); if (!L) continue;
    for (const id of L) { if (!B.alive[id]) continue; const d = Math.hypot(B.c[id * 3] - lx, B.c[id * 3 + 1] - ly, B.c[id * 3 + 2] - lz); if (d > R - .15 + Math.random() * .45) continue; if (w1srKill(id, push)) n++; if (n >= cap) return n; } }
  return n; }
// a bullet: the block it reaches (every block); the core lights from a shot too (12s_w1sphere w1sShot)
function w1srShot(p) { const id = w1srIdAt(p.x, p.y, p.z); if (id < 0 || !W1SR.blocks.alive[id]) return null; const st = w1srKill(id, null); try { puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(0, 2), rand(-1, 1)), .35, .12, .45, 0xd8c8ff, 0x6a5a88, false, .6, 2); } catch (e) {} return st >= 4 ? 'block_glass' : 'block_rock'; }
// a chip falling to the planet: gravity to the centre, settles on the block tops (02b voxDeb, d.w1r)
function w1srDeb(d, dt) { const I = W1SR.I; if (!I) { d.vg = 0; return; } _w1r1.subVectors(d.p, I.c); const r = _w1r1.length() || 1; _w1r1.divideScalar(r); d.v.addScaledVector(_w1r1, -24 * dt); d.p.addScaledVector(d.v, dt);
  if (w1srSolid(d.p.x - _w1r1.x * d.size * .5, d.p.y - _w1r1.y * d.size * .5, d.p.z - _w1r1.z * d.size * .5) || r < W1SR.rc + d.size) { const vn = d.v.dot(_w1r1); d.p.addScaledVector(_w1r1, Math.max(0, -vn * dt));
    if (Math.abs(vn) < 2.2) { d.v.set(0, 0, 0); d.w.multiplyScalar(0); d.rest = true; } else { d.v.addScaledVector(_w1r1, -vn * 1.35); d.v.multiplyScalar(.55); d.w.multiplyScalar(.6); } }
  _w1rq.setFromEuler(new THREE.Euler(d.w.x * dt, d.w.y * dt, d.w.z * dt)); d.q.premultiply(_w1rq); }
// ---- THE HOOKS (installed once the planet is built): blasts, melee, the slam, a hard landing, the chips; the slow regrow (perf W1 SPHERE REGROW)
function w1srHooks() { if (W1SR.hooked) return; W1SR.hooked = true;
  if (typeof voxBlast === 'function') voxBlast = (f => function (p, R = 2.3, power = 1) { try { w1srCarve(p, R * 1.05, null, 80); } catch (e) {} return f.apply(this, arguments); })(voxBlast);
  if (typeof voxMelee === 'function') voxMelee = (f => function (p, R, push, cap) { let n = 0; try { if (w1svOwner() && W1SR.meleeCd <= 0) {   /* a BLOW (pick / sword / fists) on the planet: the blocks in front of her feet -- the hook is the signal, the spot is hers (the blade points come in mixed frames) */
      const I = W1SR.I, P = player, W = GF.local ? gfW(P.pos.clone(), new THREE.Vector3()) : P.pos.clone(), up = W.clone().sub(I.c).normalize(), fw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); if (GF.local) fw.applyQuaternion(GF.Qd);
      fw.addScaledVector(up, -fw.dot(up)).normalize(); const at = W.clone().addScaledVector(fw, .95).addScaledVector(up, .6), top = w1svTop(at, .8);
      n = w1srCarve(I.c.clone().addScaledVector(at.sub(I.c).normalize(), top - .4), 1.05, fw, 6); if (n) { W1SR.meleeCd = .2; W1SR.meleeN = (W1SR.meleeN || 0) + n; } } } catch (e) {}
    const m = f.apply(this, arguments) || 0; return m + n; })(voxMelee);
  if (typeof slamImpact === 'function') slamImpact = (f => function (p, h = 1) { const pw = GF.local ? gfW(p.clone(), new THREE.Vector3()) : p.clone(); const r = f.apply(this, arguments);
    try { const k = Math.min(1, Math.max(0, (h - SLAM.lowH) / (SLAM.highH - SLAM.lowH))); w1srCarve(pw, SLAM.crater * (1 + k * .9) + .5, null, 90); } catch (e) {} return r; })(slamImpact);
  if (typeof voxDeb === 'function') voxDeb = (f => function (d, dt) { if (d.w1r) return w1srDeb(d, dt); return f.apply(this, arguments); })(voxDeb);
  GF.pre.push((dt, P) => { if (!W1SR.on || !w1svOwner()) { W1SR.vr = 0; return; } const I = W1SR.I; _w1r2.subVectors(P.pos, I.c).normalize(); const vr = P.vel.dot(_w1r2);
    if (P.grounded && !W1SR.wasG && W1SR.vr < -W1SR.smash) { w1srCarve(P.pos.clone().addScaledVector(_w1r2, -.4), 1.3, null, 40); try { shk('land', .5); sfxSet('crash', .6, .8, .95); } catch (e) {} W1SR.smashN = (W1SR.smashN || 0) + 1; }   /* SMASHED INTO IT */
    W1SR.wasG = P.grounded; W1SR.vr = vr; }); }   /* (her radial speed last tick: the landing test reads it) */
function w1srTick(dt) { if (!W1SR.on) return; if (W1SR.dirty) w1srUpload(); W1SR.meleeCd = Math.max(0, (W1SR.meleeCd || 0) - dt);   /* (a sweep calls the melee hook many times a frame: one bite per blow) */
  if (W1SV.regrow !== 'OFF' && W1SR.broken.length) { W1SR.regrowT += dt; const [id, t] = W1SR.broken[0]; if (clock - t > 60 && W1SR.regrowT > .4) { W1SR.regrowT = 0; W1SR.broken.shift(); const P = player, B = W1SR.blocks;
      if (Math.hypot(B.c[id * 3] + W1SR.I.c.x - P.pos.x, B.c[id * 3 + 1] + W1SR.I.c.y - P.pos.y, B.c[id * 3 + 2] + W1SR.I.c.z - P.pos.z) > 2) { B.alive[id] = 1; B.vis[id] = w1srExposed(id) ? 1 : 0; W1SR.dirty = true; } else W1SR.broken.push([id, clock]); } } }
setTimeout(() => { if (window.JAX) window.JAX.w1sr = { W1SR, carve: w1srCarve, solid: w1srSolid, build: w1srBuild }; }, 0);
