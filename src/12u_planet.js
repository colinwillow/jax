// ================================================================ PLANET CITY, STAGE 1 -- THE TEST PLANET (?sb=planet; docs/PLANET_CITY.md, Colin's go Dec 20 2026)
// A cube-sphere ball (6 faces, the EQUI-ANGULAR map, one grid whose lines meet at every seam) radius PLN.R (perf MISC: PLANET RADIUS 150 / 250 / 400, reload),
// floating in empty space with REAL gravity to its centre: one body of the orbit gravity (00b GF.orb, a rounded box with r = h = R is a sphere) -- her frame
// turns with her, jump / slide / wall run / jetpack / grenades in local up, no seams in the gravity. Her floor is the ball itself (analytic).
//   * THE SKIN: per face an N x N grid of ~8 m cells (N - 1 a multiple of 4: a street every 4th row / column, so both face edges are streets and every seam is
//     a double-width BOULEVARD where the grid bends round the cube's edge); roads, pavements and lots painted from the cube kit's atlas (05zp), pink lane lines +
//     cyan kerb lines (2 meshes for the whole ball). The 8 cube corners: 3 boulevards meet.
//   * BUILDINGS: test towers stood RADIALLY on lots, made of 1 m BLOCKS in each building's own tangent frame (the game's cell / voxel grids are world-axis: on
//     a ball they only stand upright at the face centres). Drawn as instanced exposed FACES only (stone + lit window: 2 draws for every building); shots /
//     blasts / melee carve blocks out (the game's debris + sparks), the faces behind appear. Her colliders: column runs of blocks, handed over in HER frame
//     (00b GF.lcols); her frame's yaw is kept on the local street grid (gravTwist, invisible) so those boxes stay tight.
//   * FAR: past PLN.lod m from the centre the detail sleeps and a coarse ball + building boxes draw (2 draws). FLY OUT (perf) lifts her ~1.3 km to see it whole.
// Touches nothing outside ?sb=planet. Debug: JAX.planet.
const PLN = { on: /[?&]sb=planet\b/.test(location.search), R: (() => { try { const v = +localStorage.getItem('jax.planetR'); return [150, 250, 400].includes(v) ? v : 250; } catch (e) { return 250; } })(),
  c: new THREE.Vector3(+(new URLSearchParams(location.search).get('plx') || 9000), 2400, +(new URLSearchParams(location.search).get('plx') || 9000)),   /* far out from the city's own set pieces (the hub, the start) -- this sandbox draws to 6 km */ built: false, err: 0, lod: 900, bs: 1, blds: [], stat: {}, fly: null, night: false, log: [] };
PLN.N = Math.max(5, Math.round((Math.PI / 2 * PLN.R) / 8 / 4) * 4 + 1);   /* cells a face edge (~8 m each), N - 1 a multiple of 4 */
// face bases: n, t1 (u), t2 (v); t1 x t2 = n (a right-handed frame per face)
const PLNF = [['+x', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['-x', [-1, 0, 0], [0, 0, 1], [0, 1, 0]], ['+y', [0, 1, 0], [1, 0, 0], [0, 0, -1]], ['-y', [0, -1, 0], [1, 0, 0], [0, 0, 1]],
  ['+z', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['-z', [0, 0, -1], [-1, 0, 0], [0, 1, 0]]].map(([k, n, a, b]) => ({ k, n: new THREE.Vector3(...n), t1: new THREE.Vector3(...a), t2: new THREE.Vector3(...b) }));
const _plv = new THREE.Vector3(), _plv2 = new THREE.Vector3(), _plq = new THREE.Quaternion(), _plm = new THREE.Matrix4(), _plm2 = new THREE.Matrix4();
// the EQUI-ANGULAR cube-sphere: face F, (u, v) in [-1, 1] -> a unit direction
function plnDir(F, u, v, out = new THREE.Vector3()) { return out.copy(F.n).addScaledVector(F.t1, Math.tan(u * Math.PI / 4)).addScaledVector(F.t2, Math.tan(v * Math.PI / 4)).normalize(); }
const plnCellUV = i => -1 + 2 * i / PLN.N;   /* cell edge i (0..N) -> u */
const plnStreet = i => i % 4 === 0;          /* cell row / column i is a STREET (0, 4, ... N - 1: both edges) */
// ---- THE SKIN (per face: roads / pavements / lots, each cell one atlas tile) + the NEON (pink lane lines down the streets, cyan kerbs where a street meets a lot)
function plnSkin(F, lod) { const R = PLN.R, N = lod ? 8 : PLN.N, G = w1ckG(), RG = W1CK.reg, c = PLN.c;
  const P = (i, j) => plnDir(F, -1 + 2 * i / N, -1 + 2 * j / N).multiplyScalar(R).add(c);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const si = !lod && plnStreet(i), sj = !lod && plnStreet(j), reg = lod ? RG.top : si && sj ? RG.metal : si || sj ? RG.floor : RG.top;   /* (the kit's dark region reads as a hole on a street: streets are its floor plate, crossings metal) */
    const a = P(i, j), b = P(i + 1, j), cc = P(i + 1, j + 1), d = P(i, j + 1), n = a.clone().add(cc).multiplyScalar(.5).sub(c).normalize(); w1ckQuad(G, a, b, cc, d, n, reg); }
  return w1ckGeo(G); }
function plnNeon(F, Gp, Gc) { const N = PLN.N, R = PLN.R, c = PLN.c, lift = .07, at = (u, v, h = lift) => plnDir(F, u, v).multiplyScalar(R + h).add(c);
  const strip = (G, u0, v0, u1, v1, w) => { const a = at(u0, v0), b = at(u1, v1), n = a.clone().sub(c).normalize(), s = b.clone().sub(a).cross(n).normalize().multiplyScalar(w / 2);
    w1ckQuad(G, a.clone().add(s), a.clone().sub(s), b.clone().sub(s), b.clone().add(s), n, W1CK.reg.glow); };
  const du = 2 / N; for (let i = 0; i < N; i++) { if (!plnStreet(i)) continue; const uc = plnCellUV(i) + du / 2;   /* each street row: a pink lane line down its middle, cyan at its two kerbs */
    for (let j = 0; j < N; j++) { const v0 = plnCellUV(j), v1 = v0 + du; if (plnStreet(j)) continue;   /* (not across the crossings) */
      strip(Gp, uc, v0, uc, v1, .28); strip(Gp, v0, uc, v1, uc, .28); for (const e of [plnCellUV(i) + .004, plnCellUV(i + 1) - .004]) { if (i === 0 && e < uc || i === N - 1 && e > uc) continue; strip(Gc, e, v0, e, v1, .16); strip(Gc, v0, e, v1, e, .16); } } } }

/* the FAR neon: from 1 km out the street lines are sub-pixel -- every 3rd street again as a wide line (pink lanes one way, cyan the other), so the ball reads at night from space */
function plnNeonFar(F, Gp, Gc) { const N = PLN.N, R = PLN.R, c = PLN.c, at = (u, v) => plnDir(F, u, v).multiplyScalar(R + 1.2).add(c), du = 2 / N, seg = 8;
  const strip = (G, u0, v0, u1, v1, w) => { const a = at(u0, v0), b = at(u1, v1), n = a.clone().add(b).multiplyScalar(.5).sub(c).normalize(), s = b.clone().sub(a).cross(n).normalize().multiplyScalar(w / 2);
    w1ckQuad(G, a.clone().add(s), a.clone().sub(s), b.clone().sub(s), b.clone().add(s), n, W1CK.reg.glow); };
  for (let i = 0; i < N; i += 12) { const uc = plnCellUV(i) + du / 2; for (let k = 0; k < seg; k++) { const v0 = -1 + 2 * k / seg, v1 = -1 + 2 * (k + 1) / seg; strip(Gp, uc, v0, uc, v1, 3.2); strip(Gc, v0, uc, v1, uc, 3.2); } } }

// ---- BUILDINGS: blocks in the building's own frame (origin on the ball at its lot's centre, +Y radial, X / Z along the face grid)
// a building: { M (frame -> world), Mi, w, d, h, g: Uint8Array (0 empty, 1 stone, 2 window), boxes (column runs), faces }
const PLNB = { mats: null, geo: null, stone: null, win: null, quad: null, cap: 0 };
function plnBMats() { if (PLNB.mats) return PLNB.mats; const N = 128, mk = (paint, emis) => { const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); paint(g, N); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const stoneP = (g, N) => { const gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, 'hsl(268,30%,50%)'); gr.addColorStop(1, 'hsl(262,32%,34%)'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    let s = 5; const R = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; for (let k = 0; k < 400; k++) { g.fillStyle = R() < .5 ? `rgba(255,230,255,${R() * .08})` : `rgba(0,0,0,${R() * .14})`; g.fillRect(R() * N, R() * N, 1 + R() * 3, 1 + R() * 2); }
    for (const [x, y, w, h, c] of [[0, 0, N, 4, 'rgba(255,235,255,.16)'], [0, 0, 4, N, 'rgba(255,235,255,.12)'], [0, N - 5, N, 5, 'rgba(10,4,20,.3)'], [N - 5, 0, 5, N, 'rgba(10,4,20,.25)']]) { g.fillStyle = c; g.fillRect(x, y, w, h); } };
  const winP = (g, N) => { stoneP(g, N); g.fillStyle = '#0d0a18'; g.fillRect(18, 22, N - 36, N - 44); g.fillStyle = 'rgba(200,170,255,.18)'; g.fillRect(18, 22, N - 36, 8); };
  const winE = (g, N) => { g.fillStyle = '#000'; g.fillRect(0, 0, N, N); const gr = g.createLinearGradient(0, 22, 0, N - 22); gr.addColorStop(0, '#ff7ad0'); gr.addColorStop(1, '#8a2a9a'); g.fillStyle = gr; g.fillRect(22, 30, N - 44, N - 56); g.fillStyle = '#000'; g.fillRect(N / 2 - 2, 30, 4, N - 56); };
  const stone = new THREE.MeshStandardMaterial({ map: mk(stoneP), roughness: .82, metalness: .04 }), win = new THREE.MeshStandardMaterial({ map: mk(winP), emissiveMap: mk(winE), emissive: 0xffffff, emissiveIntensity: 1, roughness: .5, metalness: .1 });
  stone.name = 'planet block'; win.name = 'planet window'; return (PLNB.mats = { stone, win }); }
// a building at face F, lot cell (i, j) (its lower-left cell), w x d x h blocks; windows every other block on its walls, rows of 2
function plnBuilding(F, i, j, w, d, h, seed = 1) { const N = PLN.N, du = 2 / N, uc = plnCellUV(i) + 1.5 * du, vc = plnCellUV(j) + 1.5 * du, up = plnDir(F, uc, vc), c = PLN.c;
  const o = up.clone().multiplyScalar(PLN.R).add(c), ex = F.t1.clone().addScaledVector(up, -F.t1.dot(up)).normalize(), ez = new THREE.Vector3().crossVectors(ex, up).normalize();   /* X on the grid, Y radial, Z = X x Y */
  const M = new THREE.Matrix4().makeBasis(ex, up, ez).setPosition(o), B = { F, i, j, w, d, h, M, Mi: M.clone().invert(), up, o, g: new Uint8Array(w * d * h), seed };
  const H = (a, b, c2) => { const v = Math.sin(a * 127.1 + b * 311.7 + c2 * 74.7 + seed * 19.3) * 43758.5453; return v - Math.floor(v); };
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) { const edge = x === 0 || z === 0 || x === w - 1 || z === d - 1, setback = y > h * .6 && (x < 1 || z < 1 || x > w - 2 || z > d - 2);
    if (setback && y > h * .6) continue; const win = edge && y > 0 && y % 2 === 1 && (x + z) % 2 === 1 && !(x === 0 && z === 0) && H(x, y, z) > .25; B.g[(y * d + z) * w + x] = win ? 2 : 1; }
  PLN.blds.push(B); plnBRebuild(B); return B; }
const plnBAt = (B, x, y, z) => x < 0 || y < 0 || z < 0 || x >= B.w || y >= B.h || z >= B.d ? 0 : B.g[(y * B.d + z) * B.w + x];
// its exposed faces (a face toward an empty neighbour) + its colliders (column runs: per x / z, each run of solid blocks up the column = a box)
const PLND = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function plnBRebuild(B) { const s = PLN.bs, F = []; B.boxes = [];
  for (let x = 0; x < B.w; x++) for (let z = 0; z < B.d; z++) { let run = -1; for (let y = 0; y <= B.h; y++) { const v = y < B.h ? plnBAt(B, x, y, z) : 0;
      if (v && run < 0) run = y; if (!v && run >= 0) { B.boxes.push([(x - B.w / 2) * s, run * s, (z - B.d / 2) * s, (x + 1 - B.w / 2) * s, y * s, (z + 1 - B.d / 2) * s]); run = -1; }
      if (!v) continue; for (let f = 0; f < 6; f++) { const D = PLND[f]; if (plnBAt(B, x + D[0], y + D[1], z + D[2])) continue; if (f === 3 && y === 0) continue; F.push(x, y, z, f, v === 2 && f !== 2 && f !== 3 ? 1 : 0); } } }
  B.faces = F; B.colKey = null; PLN.dirty = true; }
// all buildings' faces into the two instanced meshes (stone, window): one quad per exposed face, in the building's frame
const PLNFQ = [[0, Math.PI / 2, 0], [0, -Math.PI / 2, 0], [-Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0], [0, 0, 0], [0, Math.PI, 0]].map(e => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)));
function plnBUpload() { const M = plnBMats(); let ns = 0, nw = 0; for (const B of PLN.blds) for (let k = 0; k < B.faces.length; k += 5) B.faces[k + 4] ? nw++ : ns++;
  const need = (m, n) => !m || m.instanceMatrix.count < n; if (need(PLNB.stone, ns) || need(PLNB.win, nw)) { for (const m of [PLNB.stone, PLNB.win]) if (m) { PLN.g.remove(m); m.dispose(); }
    const q = PLNB.quad || (PLNB.quad = new THREE.PlaneGeometry(PLN.bs, PLN.bs)); PLNB.stone = new THREE.InstancedMesh(q, M.stone, Math.ceil(ns * 1.3) + 64); PLNB.win = new THREE.InstancedMesh(q, M.win, Math.ceil(nw * 1.3) + 64);
    for (const m of [PLNB.stone, PLNB.win]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; PLN.g.add(m); } }
  let a = 0, b = 0; const s = PLN.bs, T = new THREE.Matrix4(), L = new THREE.Matrix4(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (const B of PLN.blds) for (let k = 0; k < B.faces.length; k += 5) { const x = B.faces[k], y = B.faces[k + 1], z = B.faces[k + 2], f = B.faces[k + 3], D = PLND[f];
    p.set((x + .5 - B.w / 2 + D[0] * .5) * s, (y + .5 + D[1] * .5) * s, (z + .5 - B.d / 2 + D[2] * .5) * s); L.compose(p, PLNFQ[f], one); T.multiplyMatrices(B.M, L);
    if (B.faces[k + 4]) PLNB.win.setMatrixAt(b++, T); else PLNB.stone.setMatrixAt(a++, T); }
  PLNB.stone.count = a; PLNB.win.count = b; PLNB.stone.instanceMatrix.needsUpdate = PLNB.win.instanceMatrix.needsUpdate = true; PLN.dirty = false; PLN.stat.faces = a + b; }
// CARVING: a world point (+ radius) -> the blocks of every building it reaches; chips = the game's debris
function plnCarve(p, r, kind) { let n = 0; for (const B of PLN.blds) { if (p.distanceTo(B.o) > Math.max(B.w, B.d, B.h) * PLN.bs + r + 2) continue; const l = p.clone().applyMatrix4(B.Mi), s = PLN.bs;
    const x0 = Math.floor((l.x - r) / s + B.w / 2), x1 = Math.floor((l.x + r) / s + B.w / 2), y0 = Math.floor((l.y - r) / s), y1 = Math.floor((l.y + r) / s), z0 = Math.floor((l.z - r) / s + B.d / 2), z1 = Math.floor((l.z + r) / s + B.d / 2);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { if (!plnBAt(B, x, y, z)) continue; const cx = (x + .5 - B.w / 2) * s, cy = (y + .5) * s, cz = (z + .5 - B.d / 2) * s;
      if (r > .3 && (cx - l.x) ** 2 + (cy - l.y) ** 2 + (cz - l.z) ** 2 > r * r) continue; B.g[(y * B.d + z) * B.w + x] = 0; n++;
      if (n < 18) try { const w = new THREE.Vector3(cx, cy, cz).applyMatrix4(B.M), v = w.clone().sub(p).normalize().multiplyScalar(rand(2, 6)).addScaledVector(B.up, rand(1, 4)); spawnDebris(w.x, w.y, w.z, v.x, v.y, v.z, 0x8a72b8, s * rand(.3, .6), rand(1.5, 3), 8, null); } catch (e) {} }
    if (n) plnBRebuild(B); }
  if (n) { plnBUpload(); PLN.stat.carved = (PLN.stat.carved || 0) + n; } return n; }
// HER COLLIDERS: every building box near her, its 8 corners into her frame (gfL), their AABB (tight while her yaw keeps the grid: plnYaw)
function plnLocalCols(a, b, c, d, e, f, out) { if (!PLN.built || !plnOwns()) return; const Q = GF.Qd, key = Q.x + ',' + Q.y + ',' + Q.z + ',' + Q.w + ',' + GF.hs;
  if (key !== PLN.colKey || PLN.colDirty) { PLN.colKey = key; PLN.colDirty = false; const Lst = PLN.colL = []; const her = gfW(_plv2.set((a + d) / 2, (b + e) / 2, (c + f) / 2), new THREE.Vector3());   /* (the query box is round her, in her frame) */
    for (const B of PLN.blds) { if (her.distanceTo(B.o) > 90) continue; for (const bx of B.boxes) { let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
        for (let i = 0; i < 8; i++) { _plv.set(i & 1 ? bx[3] : bx[0], i & 2 ? bx[4] : bx[1], i & 4 ? bx[5] : bx[2]).applyMatrix4(B.M); gfL(_plv, _plv);
          x0 = Math.min(x0, _plv.x); y0 = Math.min(y0, _plv.y); z0 = Math.min(z0, _plv.z); x1 = Math.max(x1, _plv.x); y1 = Math.max(y1, _plv.y); z1 = Math.max(z1, _plv.z); }
        Lst.push(x0, y0, z0, x1, y1, z1); } } }
  const L = PLN.colL || []; for (let o = 0; o < L.length; o += 6) if (d > L[o] && a < L[o + 3] && e > L[o + 1] && b < L[o + 4] && f > L[o + 2] && c < L[o + 5]) out.push(L[o], L[o + 1], L[o + 2], L[o + 3], L[o + 4], L[o + 5]); }
const plnOwns = () => !!(GF.orb && PLN.body && GF.orb.bodies[GF.orb.own] === PLN.body);
// HER YAW on the street grid: the face under her, its nearest grid axis projected on her ground; a twist nobody sees (00b gravTwist) when it drifts
function plnYaw(dt, P) { if (!PLN.built || !plnOwns()) return; if (P.wr || P.wrKick || P.wrVault || P.wrLip || P.mantle) return;
  const u = _plv.set(0, 1, 0).applyQuaternion(GF.Qd), F = plnFaceOf(u);   /* (her frame's up IS her radial direction: the face under her) */
  const z = new THREE.Vector3(0, 0, 1).applyQuaternion(GF.Qd); let best = null, bd = -2; for (const a of [F.t1, F.t2]) for (const s of [1, -1]) { const w = a.clone().multiplyScalar(s).addScaledVector(u, -a.dot(u) * s).normalize(), k = w.dot(z); if (k > bd) { bd = k; best = w; } }
  const ang = z.angleTo(best); if (ang < (P.grounded ? .035 : .26)) return; gravTwist(P, _plq.setFromUnitVectors(z, best)); PLN.colDirty = true; PLN.twists = (PLN.twists || 0) + 1; }
function plnFaceOf(d) { let best = PLNF[0], bd = -2; for (const F of PLNF) { const k = d.dot(F.n); if (k > bd) { bd = k; best = F; } } return best; }

// ---- BUILD
function plnBuild() { PLN.built = true; const P = player, M = w1ckMats(); ENEMY.on = false; try { enemyHide(); } catch (e) {} TIME.mode = PLN.night ? 'NIGHT' : 'DAY';
  const g = PLN.g = new THREE.Group(); g.name = 'planet'; scene.add(g); PLN.detail = new THREE.Group(); g.add(PLN.detail);
  // the skin (one mesh a face: frustum-culled) + the neon (the whole ball: 2 meshes)
  const Gp = w1ckG(), Gc = w1ckG(); PLN.faces = PLNF.map(F => { const m = new THREE.Mesh(plnSkin(F), M.master); m.receiveShadow = true; PLN.detail.add(m); plnNeon(F, Gp, Gc); return m; });
  PLN.pink = new THREE.Mesh(w1ckGeo(Gp), M.pink); PLN.cyan = new THREE.Mesh(w1ckGeo(Gc), M.cyan); PLN.detail.add(PLN.pink, PLN.cyan);
  // the test BUILDINGS: round the spawn (the +y face), along the +y / +x seam on both sides, and at the +x +y +z corner
  const N = PLN.N, L = N - 4;   /* the last lot on a face starts at N - 4 (cells N - 4 .. N - 2) */
  const T = [['+y', 1, 1, 9, 9, 20], ['+y', 5, 1, 8, 8, 14], ['+y', 1, 5, 7, 9, 26], ['+y', Math.round(N / 2 / 4) * 4 + 1, Math.round(N / 2 / 4) * 4 + 1, 10, 10, 18], ['+y', Math.round(N / 2 / 4) * 4 + 5, Math.round(N / 2 / 4) * 4 + 1, 8, 8, 12],
    ['+y', L + 1, Math.round(N / 2 / 4) * 4 + 1, 9, 9, 22], ['+y', L + 1, Math.round(N / 2 / 4) * 4 + 5, 8, 8, 14], ['+x', 1, Math.round(N / 2 / 4) * 4 + 1, 9, 9, 18], ['+x', 1, Math.round(N / 2 / 4) * 4 + 5, 8, 8, 24],
    ['+y', L + 1, L + 1, 8, 8, 16], ['+x', L + 1, L + 1, 8, 8, 20], ['+z', L + 1, L + 1, 8, 8, 12]];
  const fk = k => PLNF.find(F => F.k === k); T.forEach(([f, i, j, w, d, h], k) => { try { plnBuilding(fk(f), i, j, w, d, h, k + 1); } catch (e) { PLN.log.push('bld ' + e.message); } });
  plnBUpload();
  // the FAR version: a coarse ball + every building as one box (2 draws)
  { const Gb = w1ckG(); for (const B of PLN.blds) { const lo = new THREE.Vector3(-B.w / 2, 0, -B.d / 2), hi = new THREE.Vector3(B.w / 2, B.h, B.d / 2), G1 = w1ckG(); w1ckBox(G1, lo, hi, W1CK.reg.side); const gg = w1ckGeo(G1); gg.applyMatrix4(B.M); Gb.p.push(...gg.attributes.position.array); Gb.n.push(...gg.attributes.normal.array); Gb.u.push(...gg.attributes.uv.array); }
    /* its own plain copy of the kit paint: the kit master (patched for the city's look) drew the ball BLACK from ~1 km (headless) */
    const fm = PLN.farMat = new THREE.MeshStandardMaterial({ map: M.master.map, emissiveMap: M.master.emissiveMap, emissive: M.master.emissive.clone(), emissiveIntensity: 1, roughness: .8, metalness: .05, fog: false }); fm.name = 'planet far';
    PLN.far = new THREE.Group(); PLN.far.visible = true; g.add(PLN.far); PLN.far.add(new THREE.Mesh(w1ckMerge(PLNF.map(F => plnSkin(F, true))), fm), new THREE.Mesh(w1ckGeo(Gb), fm));
    { const Fp = w1ckG(), Fc = w1ckG(); PLNF.forEach(F => plnNeonFar(F, Fp, Fc)); const mp = M.pink.clone(), mc = M.cyan.clone(); mp.fog = mc.fog = false; mp.name = 'planet far pink'; mc.name = 'planet far cyan'; PLN.far.add(new THREE.Mesh(w1ckGeo(Fp), mp), new THREE.Mesh(w1ckGeo(Fc), mc)); }
    for (const m of PLN.far.children) m.frustumCulled = false; }   /* (2 draws, only from far; drawn once at build so it compiles then -- the first tick hides it) */
  // the GRAVITY: one body (the ball); the world never pulls (no ground out here)
  PLN.body = { c: PLN.c.clone(), h: PLN.R, r: PLN.R, R: 20000, B: 100, planet: true };
  GF.orb = { bodies: [PLN.body], ws: [], own: 'world', y0: 0, ceil: -1e6, band: 1, R: 10, B: 5, gC: 2, hyst: 1.25, touch: 1.2, drift: .12, turn: 5, turnAcc: 18, wOwn: 1, ww: 0, wc: 0, log: [], home: P.pos.clone() };
  GF.g = 1; GF.rc.lift = 0; GF.cube.c.copy(PLN.body.c); GF.cube.h = PLN.R; GF.cube.r = PLN.R; GF.hs = PLN.R;
  if (!PLN.hooked) { PLN.hooked = true; GF.pre.push(plnYaw); GF.lcols.push(plnLocalCols); }
  plnHome(); PLN.stat.blocks = PLN.blds.reduce((t, B) => t + B.g.reduce((s, v) => s + (v ? 1 : 0), 0), 0); }
// her spawn: on the +y face, in the street beside the first towers, 4 m up (the ball takes her)
function plnHome() { const P = player, F = PLNF.find(F => F.k === '+y'), du = 2 / PLN.N, d = plnDir(F, plnCellUV(4) + du / 2, plnCellUV(3) + du / 2); if (GF.kind !== 'flat') orbFlat(true); GF.orb.own = 'world';
  P.pos.copy(PLN.c).addScaledVector(d, PLN.R + 4); P.vel.set(0, 0, 0); P.grounded = false; P.safe = P.pos.clone(); PLN.fly = null; DBG.camHook = null; camLook.copy(P.pos); camPos.copy(P.pos).addScaledVector(d, 3).add(new THREE.Vector3(0, 0, 6)); }
// ---- FLY OUT: up her up to PLN.R + 1300 m (a steered rise, the round-world speed cap lifted), the camera on the whole ball; COME BACK drops her home
function plnFlyOut() { const P = player; if (PLN.fly) return; const up = P.pos.clone().sub(PLN.c).normalize(); PLN.fly = { t: 0, up, from: P.pos.clone(), to: PLN.c.clone().addScaledVector(up, PLN.R + 1300), vmax: GF.rc.vmax }; GF.rc.vmax = 1200; }
function plnComeBack() { const F = PLN.fly; if (!F) return; GF.rc.vmax = F.vmax; plnHome(); }
/* a fixed WORLD camera (the debug camera hook runs after her update, in the world; if ever called inside it, while the ball holds her the game later maps the camera out through its own slower frame (00b gravOut: W + Qc * (c - her local pos)), so it is set through the inverse of exactly that */
function plnCam(c, posW, atW, upW) { if (GF.kind === 'flat' || !GF.local) { c.position.copy(posW); c.up.copy(upW); c.lookAt(atW); return; }
  const P = player, W = gfW(P.pos, new THREE.Vector3()), qi = GF.Qc.clone().invert(), L = v => v.clone().sub(W).applyQuaternion(qi).add(P.pos);
  c.position.copy(L(posW)); c.up.copy(upW).applyQuaternion(qi); c.lookAt(L(atW)); GF.lookOk = false; GF.camK = 1; }
function plnFlyTick(dt) { const F = PLN.fly; if (!F) return; const P = player; F.t += dt; const k = Math.min(1, F.t / 5), e = k * k * (3 - 2 * k), want = F.from.clone().lerp(F.to, e);
  P.vel.copy(want).sub(P.pos).divideScalar(Math.max(dt, 1e-3)); P.grounded = false;
  const side = new THREE.Vector3(1, 0, 0).cross(F.up).normalize();
  /* the camera on the whole ball: set in HER frame while the ball holds her (the game maps her frame's camera back to the world after this, 00b gravOut) */
  DBG.camHook = c => plnCam(c, (GF.local ? gfW(P.pos.clone(), new THREE.Vector3()) : P.pos.clone()).addScaledVector(F.up, 60).addScaledVector(side, 90), PLN.c, F.up); }
// ---- TICK: the far LOD, the look, the fly
function plnTick(dt) { if (!PLN.built) return; const P = player, cd = camera.position.distanceTo(PLN.c), far = cd > PLN.lod;   /* (after her update: the camera is final and in the world here) */
  if (far !== PLN.isFar) { PLN.isFar = far; PLN.detail.visible = !far; for (const m of [PLNB.stone, PLNB.win]) if (m) m.visible = !far; PLN.far.visible = far; } if ((PLN.farWarm = (PLN.farWarm ?? 3) - 1) >= 0) PLN.far.visible = true;   /* (its first 3 frames drawn: the far paint compiles at load, not at FLY OUT) */
  if (camera.far < 6000) { camera.far = 6000; camera.updateProjectionMatrix(); }   /* (this sandbox only) the whole ball from ~1.3 km */
  if (PLN.dirty) plnBUpload(); w1ckMats().master.emissiveIntensity = .85 + 1.1 * (TIME.f || 0); if (PLN.farMat) PLN.farMat.emissiveIntensity = .5 + 1.4 * (TIME.f || 0);
  plnFlyTick(dt); if (P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 2.5);
  const alt = P.pos.distanceTo(PLN.c) - PLN.R; PLN.stat.alt = +alt.toFixed(1); PLN.stat.face = plnFaceOf(P.pos.clone().sub(PLN.c).normalize()).k; PLN.stat.own = GF.orb && GF.orb.own; }
function plnLook() { try { ground.visible = false; } catch (e) {} try { for (const S of WSH.list) S.group.visible = false; } catch (e) {} try { for (const gg of mtnL) gg.visible = false; } catch (e) {}
  if (!PLN.bg) PLN.bg = new THREE.Color(0x0a0716); scene.background = PLN.bg;
  if (!plnLook.hook) { plnLook.hook = true; const prev = scene.onBeforeRender; scene.onBeforeRender = function (...a) { const r = prev ? prev.apply(this, a) : undefined;
      if (PLN.on && scene.fog) { scene.fog.color.setHex(0x120c22); scene.fog.near = 900; scene.fog.far = 5200; } if (PLN.on) try { for (const id in HZN.g) HZN.g[id].visible = false; } catch (e) {}
      if (PLN.on) { if (scene.background) scene.background = PLN.bg; /* (null = the look's player hi-res pass drawing her layer alone: left null, or her box fills with the background) */ for (const o of scene.children) if (o !== PLN.g && o.visible && (o.renderOrder <= -2 || /^(hzn\.|tripo|skylife|sky)/i.test(o.name || ''))) { o.visible = false; (PLN.skyOff || (PLN.skyOff = new Set())).add(o); } }   /* SPACE: the city's sky sheets / clouds / backdrop follow her -- out here there is no sky, only the background (the stars stay) */
      return r; }; } }
// the city's chunks: none out here
if (PLN.on && typeof bkChunkSkip === 'function') bkChunkSkip = (f => function () { return true; })(bkChunkSkip);
// hits: shots / blasts / melee carve the buildings
if (PLN.on) { bulletHit = (f => function (p, dir) { try { if (PLN.built && plnCarve(dir ? p.clone().addScaledVector(dir, .05) : p, .1, 'shot')) return 'block_rock'; } catch (e) {} return f.apply(this, arguments); })(bulletHit);
  explode = (f => function (p, R = 2.3) { try { if (PLN.built && p) plnCarve(p, R, 'blast'); } catch (e) {} return f.apply(this, arguments); })(explode);
  melSweep = (f => function (m) { try { if (PLN.built) { const P = player, w = GF.local ? gfW(P.pos, new THREE.Vector3()) : P.pos.clone(), fw = gfW(_plv2.set(Math.sin(P.yaw), 1, Math.cos(P.yaw)).add(P.pos), new THREE.Vector3()); plnCarve(w.lerp(fw, .8), 1.1, 'melee'); } } catch (e) {} return f.apply(this, arguments); })(melSweep); }
// the block materials WARMED at load (instanced quads, cast + receive) so a carve compiles nothing in play
if (PLN.on) try { const M = plnBMats(), q = new THREE.PlaneGeometry(.01, .01), g = new THREE.Group(); for (const m of [M.stone, M.win]) { const I = new THREE.InstancedMesh(q, m, 1); I.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -4000, 0)); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; g.add(I); }
  scene.add(g); setTimeout(function drop() { if (typeof WARMUP !== 'undefined' && (WARMUP.hold || selecting)) { setTimeout(drop, 2000); return; } setTimeout(() => scene.remove(g), 4000); }, 6000); } catch (e) { PLN.err = String(e && e.message || e); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (PLN.on && !selecting) { plnLook(); if (!PLN.built && model) plnBuild(); plnTick(dt); } } catch (e) { if (!PLN.err++) console.warn('planet', e); } return r; })(update);
// the PERF rows (MISC): PLANET
setTimeout(() => { if (!PLN.on || typeof perfRow !== 'function') return; const B = (lbl, fn) => { const b = document.createElement('button'), l = () => b.textContent = 'PLANET: ' + lbl(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('MISC', b); };
  B(() => 'RADIUS ' + PLN.R + ' m (tap: next, reload)', () => { const v = PLN.R === 150 ? 250 : PLN.R === 250 ? 400 : 150; try { localStorage.setItem('jax.planetR', v); } catch (e) {} PLN.R = v; });
  B(() => PLN.fly ? 'COME BACK DOWN' : 'FLY OUT (see the whole ball)', () => PLN.fly ? plnComeBack() : plnFlyOut());
  B(() => 'TIME ' + (PLN.night ? 'NIGHT' : 'DAY'), () => { PLN.night = !PLN.night; TIME.mode = PLN.night ? 'NIGHT' : 'DAY'; });
  B(() => 'BACK TO THE SPAWN', () => plnHome());
  const st = document.createElement('div'); st.style.cssText = 'font:11px monospace;color:#cfe;padding:4px;white-space:pre-wrap'; perfRow('MISC', st);
  setInterval(() => { if (!PLN.built) return; const r = renderer.info.render; st.textContent = `PLANET R ${PLN.R} m, ${PLN.N} cells a face | face ${PLN.stat.face} | alt ${PLN.stat.alt} m | owner ${PLN.stat.own}\nframe ${r.calls} draws ${Math.round(r.triangles / 1000)}k tris | block faces ${PLN.stat.faces} | carved ${PLN.stat.carved || 0}`; }, 500); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.planet = { plnCam, PLN, PLNB, home: () => plnHome(), flyOut: () => plnFlyOut(), back: () => plnComeBack(), carve: (p, r) => plnCarve(p, r) }; }, 0);
