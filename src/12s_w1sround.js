// ================================================================ WORLD 1, PIECE 3 -- THE ROUND BLOCK PLANET + its PUZZLES (Colin, Dec 20: "made of cubes but actually ROUND";
// his scale ref "a few hero-heights across"; "the basic visual identity is good, it just needs detail now" -> its first puzzle, SPINNING BANDS).
// THE PLANET (independent of the puzzle it carries): radius W1SR.R = 6 m (a lap 38 m: 5.8 s running), REAL BREAKABLE 1 m BLOCKS in LATITUDE ROWS --
//   3 layers (6 -> 3 m), each layer rows of blocks along its latitudes, every block tangent to the sphere and turned to its normal (a round silhouette, a
//   groove at each joint), two polar CAPS + the BANDS between them (W1SR.bands latitude ranges: a puzzle may turn them; NONE leaves them still).
//   Purple stone (two tones), a dark mantle, the innermost layer cyan GLASS round the CORE CHAMBER, the CORE (the machine heart) in it.
//   Drawn: every live block (930 = ~11k tris), one InstancedMesh pair (stone + lit) per band / cap = a few draws; a band's pair rides its group.
//   EVERYTHING BREAKS IT (bullets: the block they reach; blasts 02b voxBlast; melee 02b voxMelee = a blow in front of her feet; the slam's crater;
//   landing on it hard) -- except ARMOURED blocks (a puzzle's lock: the glass round the core until it is solved). Chips = the game's debris, falling to it.
//   WALKING (12s_w1svox's walk surface / walls read it): she runs on the round skin, drops into a hole, a turning band CARRIES her.
//   THE CORE: blown up = the beat -- a slam onto it, or three hits (melee / shots / blasts), crack it (its shell flies, the heart flares), then it powers on (pink-white, the rings race), secBeat.
// PUZZLES (W1SPZ: a registry; perf W1 SPHERE PUZZLE BANDS / NONE, reload): each is { build(P), tick(dt, P), hit(kind, p, R) -> true if it took the hit,
//   shaft(P) -> the shaft's direction, solved }. BANDS: the bands keep turning (alternate ways, their own speeds), each with a GAP through its outer two
//   layers and a SWITCH beside it; hit / shoot / slam a band's switch to lock it -- its gap within BANDS.snap of the TARGET meridian (marked by arrows on
//   both caps) clicks into line (its switch + seam pink), else it stops where it is (amber: hit it again to free it). All in line: a chime, the armoured
//   glass under the trench opens -- the shaft to the core. Movable: I.moveTo(p). Debug: JAX.w1sr.
const W1SR = { on: false, R: 6, s: 1, chamber: 3, rc: 1.4, smash: 16, reach: [10, 4], I: null, layers: [], blocks: null, n: 0, groups: [], bands: [[-56, -19], [-19, 19], [19, 56]], dirty: true, stat: {},
  puzzle: (() => { try { return localStorage.getItem('jax.w1spuz2') || 'COLOUR'; } catch (e) { return 'COLOUR'; } })(), core: null };
const W1SRP = { skin: [.78, .76, .84], gap: [1.7, 2.5, 2.7], shell: [.56, .36, .84], shell2: [.46, .3, .72], mantle: [.34, .22, .52], seam: [.4, 2.1, 2.6], glass: [.25, 1.25, 1.55], armour: [.5, 1.6, 2.2] };
const _w1r1 = new THREE.Vector3(), _w1r2 = new THREE.Vector3(), _w1r3 = new THREE.Vector3(), _w1rq = new THREE.Quaternion(), _w1rm = new THREE.Matrix4(), _w1rs = new THREE.Vector3();
// the planet's own axes: Y = the pole (the LANDING: she lands on the still north cap), X = the rule axis A; latitude / longitude of a unit direction (radians)
function w1srLL(d) { const P = W1SR; return [Math.asin(Math.max(-1, Math.min(1, d.dot(P.Y)))), Math.atan2(d.dot(P.Z), d.dot(P.X))]; }
// the group (band / cap) a latitude belongs to: 0 = the south cap, 1..n = the bands, n + 1 = the north cap
function w1srGroupOf(lat) { const B = W1SR.bands, deg = lat * 180 / Math.PI; if (deg < B[0][0]) return 0; for (let b = 0; b < B.length; b++) if (deg < B[b][1]) return b + 1; return B.length + 1; }
// the block of layer k at a (unit) direction, in its group's turned frame -> its index, or -1
function w1srCell(k, d) { const Ly = W1SR.layers[k]; if (!Ly) return -1; let [lat, lon] = w1srLL(d); const g = W1SR.groups[w1srGroupOf(lat)]; lon += g ? g.ang : 0;   /* a group turned by +ang about the pole carries longitude atan2(z, x) by -ang (the meshes' turn) */
  const row = Math.min(Ly.rows.length - 1, Math.max(0, Math.floor((lat + Math.PI / 2) / Math.PI * Ly.rows.length))), Rw = Ly.rows[row];
  let u = lon / (2 * Math.PI); u -= Math.floor(u); return Rw.o + Math.min(Rw.M - 1, Math.floor(u * Rw.M)); }
function w1srIdAt(x, y, z) { const I = W1SR.I; if (!I) return -1; _w1r1.set(x - I.c.x, y - I.c.y, z - I.c.z); const r = _w1r1.length(); if (r > W1SR.R || r < W1SR.chamber) return -1;
  const k = Math.floor((W1SR.R - r) / W1SR.s); if (k < 0 || k >= W1SR.layers.length) return -1; return w1srCell(k, _w1r1.divideScalar(r)); }
function w1srSolid(x, y, z) { const id = w1srIdAt(x, y, z); return id >= 0 && W1SR.blocks.alive[id] === 1; }
// the intact surface's radius along a direction (12s_w1svox w1svTop0: below it by > 1 m = in a hole)
function w1srTop0(d) { return W1SR.R; }   /* untouched, the planet is a whole ball: a puzzle's gap / trench is a hole too (its walls hold her in it) */
// a block's world centre (its group turned)
function w1srWorld(id, out) { const B = W1SR.blocks, g = W1SR.groups[B.grp[id]]; out.fromArray(B.c, id * 3); if (g && g.ang) out.applyAxisAngle(W1SR.Y, g.ang); return out.add(W1SR.I.c); }
// ---- BUILD the planet on instance I (centre I.c, pole I.A, x I.land)
function w1srBuild(I) { const R = W1SR.R, s = W1SR.s; I.R = R; W1SR.I = I; W1SR.on = true; W1SR.Y = I.land.clone(); W1SR.X = I.A.clone(); W1SR.Z = new THREE.Vector3().crossVectors(W1SR.X, W1SR.Y);   /* the POLE is the landing: she lands on the still north cap, the bands turn round below her; the return socket (165 deg round) is on the still south cap */
  W1SR.layers = []; let o = 0;
  for (let k = 0; R - k * s - s >= W1SR.chamber - 1e-6; k++) { const rm = R - k * s - s / 2, nr = Math.max(3, Math.round(Math.PI * rm / s)), rows = [];
    for (let i = 0; i < nr; i++) { const lat = -Math.PI / 2 + (i + .5) * Math.PI / nr, M = Math.max(3, Math.round(2 * Math.PI * rm * Math.cos(lat) / s)); rows.push({ lat, M, o }); o += M; }
    W1SR.layers.push({ k, ro: R - k * s, rm, rows, nr }); }
  const n = o, B = W1SR.blocks = { n, alive: new Uint8Array(n), style: new Uint8Array(n), armour: new Uint8Array(n), grp: new Uint8Array(n), c: new Float32Array(n * 3), q: new Float32Array(n * 4), sc: new Float32Array(n * 3), tint: new Float32Array(n), layer: new Uint8Array(n), lon: new Float32Array(n), row: new Uint16Array(n) };
  const RNG = w1spRng(13), last = W1SR.layers.length - 1, PZ = W1SPZ[W1SR.puzzle] || W1SPZ.NONE, nG = PZ.nGroups || W1SR.bands.length + 2;   /* a puzzle may group the blocks its own way (COLOUR: 8 sections) */
  W1SR.groups = []; for (let gi = 0; gi < nG; gi++) W1SR.groups.push({ i: gi, band: !PZ.nGroups && gi > 0 && gi < nG - 1, ang: 0, w: 0, locked: false, ids: [] });
  for (const Ly of W1SR.layers) for (let ri = 0; ri < Ly.rows.length; ri++) { const Rw = Ly.rows[ri], cl = Math.cos(Rw.lat), sl = Math.sin(Rw.lat);
    for (let m = 0; m < Rw.M; m++) { const id = Rw.o + m, lon = (m + .5) / Rw.M * 2 * Math.PI, d = new THREE.Vector3().addScaledVector(W1SR.X, cl * Math.cos(lon)).addScaledVector(W1SR.Z, cl * Math.sin(lon)).addScaledVector(W1SR.Y, sl);
      const p = d.clone().multiplyScalar(Ly.rm), east = new THREE.Vector3().addScaledVector(W1SR.X, -Math.sin(lon)).addScaledVector(W1SR.Z, Math.cos(lon)), zz = new THREE.Vector3().crossVectors(east, d);
      _w1rq.setFromRotationMatrix(_w1rm.makeBasis(east, d, zz));
      const w = 2 * Math.PI * Ly.rm * cl / Rw.M, h = Math.PI * Ly.rm / Ly.rows.length;
      B.c.set([p.x, p.y, p.z], id * 3); B.q.set([_w1rq.x, _w1rq.y, _w1rq.z, _w1rq.w], id * 4); B.sc.set([Math.max(.35, w * 1.02), s * .97, h * 1.02], id * 3); B.layer[id] = Ly.k; B.tint[id] = .88 + RNG() * .24; B.lon[id] = lon; B.row[id] = ri;
      B.style[id] = Ly.k === 0 ? (RNG() < .5 ? 1 : 2) : Ly.k === last ? 5 : 3; B.alive[id] = 1; B.grp[id] = PZ.groupOf ? PZ.groupOf(Rw.lat, lon) : w1srGroupOf(Rw.lat); W1SR.groups[B.grp[id]].ids.push(id); } }
  // the meshes: one group per band / cap at the centre, two InstancedMeshes in each (stone, lit)
  const root = new THREE.Group(); root.position.copy(I.c); scene.add(root); W1SR.g = root; const T = w1srTex(), box = new THREE.BoxGeometry(1, 1, 1);
  const mS = new THREE.MeshStandardMaterial({ map: T, roughness: .84, metalness: .05 }), mL = new THREE.MeshBasicMaterial({ map: T, toneMapped: false });
  for (const G of W1SR.groups) { G.g = new THREE.Group(); root.add(G.g); G.stone = new THREE.InstancedMesh(box, PZ.ownMats ? (G.mS = mS.clone()) : mS, Math.max(1, G.ids.length)); G.lit = new THREE.InstancedMesh(box, mL, Math.max(1, G.ids.length));
    for (const M of [G.stone, G.lit]) { M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; M.setColorAt(0, new THREE.Color(1, 1, 1)); G.g.add(M); } G.stone.castShadow = G.stone.receiveShadow = true; }
  // the puzzle it carries (BANDS / NONE): it may cut gaps, arm blocks, add switches + markers
  W1SR.pz = PZ; W1SR.pz.build(W1SR);
  // the TUNNEL (only with no puzzle: the bands make their own shaft): the world axis farthest from the landing / the socket
  if (!W1SR.pz.shaft) { const cand = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a)); let best = null, bs = 9;
    for (const a of cand) { const v = Math.max(a.dot(I.land), a.dot(I.sockN), Math.abs(a.dot(I.A)) * .9); if (v < bs) { bs = v; best = a; } } I.tunnel = best;
    for (let id = 0; id < n; id++) { _w1r2.fromArray(B.c, id * 3); const al = _w1r2.dot(best), off = _w1r2.clone().addScaledVector(best, -al).length(); if (al > 0 && off < .85) B.alive[id] = 0; } }
  else I.tunnel = W1SR.pz.shaft(W1SR);
  I.tunnelP = I.c.clone().addScaledVector(I.tunnel, R);
  W1SR.alive0 = B.alive.slice(); w1srUpload(); w1srCore(I);
  try { warmObj(root); warmObj(W1SR.core.g); } catch (e) {}
  I.moveTo = p => { I.c.copy(p); root.position.copy(p); W1SR.core.g.position.copy(p); I.crysP.copy(p); I.nodeP.copy(p); };
  I.crysP = I.c.clone(); I.nodeP = I.c.clone(); I.round = true;
  W1SV.I = I; W1SV.rc = W1SR.rc; W1SV.on = true; w1svHooks(); w1srHooks();
  I.stat.round = { blocks: n, layers: W1SR.layers.length, rows: W1SR.layers.map(L => L.rows.length), puzzle: W1SR.puzzle, draws: W1SR.groups.length * 2 }; return I; }
// rebuild every group's instance lists (the live blocks; armour lit; a band's seam row takes the colour its puzzle gives it)
function w1srUpload() { const B = W1SR.blocks, col = new THREE.Color(); let shown = 0;
  for (const G of W1SR.groups) { let a = 0, b = 0;
    for (const id of G.ids) { if (!B.alive[id]) continue; _w1rq.fromArray(B.q, id * 4); _w1rs.fromArray(B.sc, id * 3); _w1r2.fromArray(B.c, id * 3); _w1rm.compose(_w1r2, _w1rq, _w1rs);
      const st = B.style[id], t = B.tint[id], P = B.armour[id] ? W1SRP.armour : st === 1 ? W1SRP.shell : st === 2 ? W1SRP.shell2 : st === 3 ? W1SRP.mantle : st === 4 ? (G.seamCol || W1SRP.seam) : st === 6 ? (G.seamCol || W1SRP.gap) : st === 7 ? W1SRP.skin : W1SRP.glass; col.setRGB(P[0] * t, P[1] * t, P[2] * t);
      if ((st >= 4 && st !== 7) || B.armour[id]) { G.lit.setMatrixAt(b, _w1rm); G.lit.setColorAt(b, col); b++; } else { G.stone.setMatrixAt(a, _w1rm); G.stone.setColorAt(a, col); a++; } }
    for (const [M, k] of [[G.stone, a], [G.lit, b]]) { M.count = k; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; } shown += a + b; }
  W1SR.stat.shown = shown; W1SR.stat.tris = shown * 12; W1SR.dirty = false; }
// THE PAINTED BLOCK FACE: one carved stone block (lit top-left lip, shadowed bottom-right, mottling, a crack) -- white, the instance colour tints it
function w1srTex() { if (W1SR.tex) return W1SR.tex; const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), R = w1spRng(21);
  g.fillStyle = '#b8b4c0'; g.fillRect(0, 0, N, N);
  for (let k = 0; k < 160; k++) { const x = R() * N, y = R() * N, lt = (1 - x / N) * .5 + (1 - y / N) * .5; g.globalAlpha = .06 + R() * .12; g.fillStyle = R() < .5 ? '#ffffff' : '#281e3c'; if (R() < lt) g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(x, y, 4 + R() * 14, 2 + R() * 5, R() * 3, 0, 6.283); g.fill(); }
  g.globalAlpha = .85; g.fillStyle = '#f4f0ff'; g.fillRect(0, 0, N, 5); g.fillRect(0, 0, 5, N); g.fillStyle = '#4a4058'; g.fillRect(0, N - 6, N, 6); g.fillRect(N - 6, 0, 6, N);
  g.globalAlpha = .5; g.strokeStyle = '#5a5068'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(N * .62, 6); g.lineTo(N * .55, N * .3); g.lineTo(N * .66, N * .48); g.stroke(); g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return W1SR.tex = t; }
// THE CORE: the faceted heart in three turning ring cages, light running round them; she stands on the cages (W1SR.rc). Hit 3 times = it BLOWS (the beat)
function w1srCore(I) { const M = w1spMats(), cg = new THREE.Group(); cg.position.copy(I.c); scene.add(cg);
  const heart = new THREE.Mesh(w1spFin(new THREE.OctahedronGeometry(.5, 0).scale(1, 1.35, 1), [.4, 1.9, 2.4]), M.glow.clone()); cg.add(heart);
  const shell = new THREE.Mesh(w1spFin(new THREE.IcosahedronGeometry(.7, 0), [.5, .5, .58]), M.metal); cg.add(shell); const rings = [];
  for (let k = 0; k < 3; k++) { const rg = new THREE.Group(), R2 = W1SR.rc - .1 + k * .04, P = w1spNew();
    w1spAdd(P, 'metal', new THREE.TorusGeometry(R2, .1, 4, 24), W1SPC.metalD); for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283; w1spAdd(P, 'metal', w1spBox(.24, .24, .3, .04), W1SPC.metal, w1spM(Math.cos(a) * R2, Math.sin(a) * R2, 0, 0, 0, a)); }
    w1spAdd(P, 'seam', new THREE.TorusGeometry(R2 + .03, .05, 3, 48), W1SPC.cyan); const S = w1spMesh(P); rg.add(S.g); cg.add(rg); rg.rotation.set(k * 1.1, k * .7, k * .4);
    rings.push({ g: rg, ax: new THREE.Vector3(Math.sin(k * 2.1), Math.cos(k * 1.3), Math.sin(k * .7 + 1)).normalize(), w: .35 + k * .22 }); }
  W1SV.core = W1SR.core = { g: cg, heart, shell, rings, taken: false, hp: 3, crack: 0, boomT: -1 }; }
// a hit on the core (a bullet / melee / slam / blast reaching it): it cracks, at 0 it BLOWS -- the shell flies, the heart flares pink-white, the beat
function w1srCoreHit(p, dmg = 1) { const K = W1SR.core, I = W1SR.I; if (!K || K.hp <= 0 || !I || (K.cd || 0) > clock) return false; if (W1SR.pz && W1SR.pz.solved === false) return false;   /* sealed in its armour until the puzzle is solved */ if (p.distanceTo(I.c) > W1SR.rc + .6) return false; K.hp = Math.max(0, K.hp - dmg); K.crack = 1; K.cd = clock + .25;
  try { sfxSet(K.hp > 0 ? 'imp_rock' : 'boom', K.hp > 0 ? .7 : 1, .8, 1); shk('misc', K.hp > 0 ? .2 : .6); } catch (e) {}
  for (let q = 0; q < (K.hp > 0 ? 10 : 40); q++) try { spark(I.c.clone(), new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(3, 9)), rand(.25, .5), rand(.08, .16), 8, q % 2 ? [2.4, .6, 1.8] : [.5, 2.1, 2.6], { drag: 2 }); } catch (e) {}
  if (K.hp <= 0) { K.boomT = 0; K.shell.visible = false; for (let q = 0; q < 12; q++) { const d = spawnDebris(I.c.x, I.c.y, I.c.z, rand(-7, 7), rand(-7, 7), rand(-7, 7), 0x3a3448, rand(.25, .45), 4, 10, null); if (d) { d.vg = 1; d.w1r = 1; } }
    if (!I.lit) w1sLight(I); }
  return true; }
// ---- BREAKING. A block goes (not an armoured one): the instance lists rebuild next frame, chips fly (falling to THIS planet)
// a blow on a SOLID block (a turning band: Colin broke straight through them and never saw the puzzle): sparks + a flash + a clang, nothing breaks
function w1srClang(p) { if ((W1SR.clangT || 0) > clock) return; W1SR.clangT = clock + .09; W1SR.stat.clang = (W1SR.stat.clang || 0) + 1; const I = W1SR.I, n = _w1r3.subVectors(p, I.c).normalize().clone();
  for (let q = 0; q < 7; q++) try { spark(p.clone().addScaledVector(n, .1), n.clone().multiplyScalar(rand(2, 5)).add(new THREE.Vector3(rand(-3, 3), rand(-3, 3), rand(-3, 3))), rand(.15, .3), rand(.06, .12), 8, q % 2 ? [2.4, 2.3, 2.6] : [.5, 2.1, 2.6], { drag: 3 }); } catch (e) {}
  try { puff(p.clone().addScaledVector(n, .15), n.clone(), .12, .35, .7, 0xffffff, 0x9fe8ff, true, .9, 6); sfxSet('imp_metal', .55, .9, 1.05); } catch (e) {} }
function w1srSolidBlock(id) { const G = W1SR.groups[W1SR.blocks.grp[id]], Z = W1SR.pz; return !!(Z && (Z.solidAll && !Z.solved || G && G.band && Z.solidBands)); }
function w1srKill(id, push, force) { const B = W1SR.blocks; if (!B.alive[id] || (B.armour[id] && !force) || (!force && w1srSolidBlock(id))) return false; B.alive[id] = 0; W1SR.dirty = true; W1SR.stat.broken = (W1SR.stat.broken || 0) + 1;
  const I = W1SR.I, w = w1srWorld(id, new THREE.Vector3()), st = B.style[id], P = st === 1 || st === 7 ? W1SRP.shell : st === 2 ? W1SRP.shell2 : st === 3 ? W1SRP.mantle : st === 4 || st === 6 ? W1SRP.seam : W1SRP.glass, hex = new THREE.Color(Math.min(1, P[0] * .55), Math.min(1, P[1] * .55), Math.min(1, P[2] * .55)).getHex();
  _w1r3.subVectors(w, I.c).normalize(); if (push) _w1r3.lerp(push, .5); const nc = Math.random() < .4 ? 2 : 1;
  for (let q = 0; q < nc; q++) { const f = rand(3, 7), d = spawnDebris(w.x, w.y, w.z, _w1r3.x * f + rand(-2, 2), _w1r3.y * f + rand(-2, 2), _w1r3.z * f + rand(-2, 2), hex, rand(.25, .42), rand(2.5, 4.5), 10, null); if (d) { d.vg = 1; d.w1r = 1; } }
  return st; }
// a ragged ball of blocks round a world point (a blast, a melee blow, the slam's crater, a hard landing); the puzzle sees it first (a switch), the core too
function w1srCarve(p, R, push = null, cap = 60, kind = 'blast') { if (!W1SR.on || !W1SR.blocks) return 0; const I = W1SR.I, B = W1SR.blocks; if (p.distanceTo(I.c) > W1SR.R + R + 1) return 0; let n = 0;
  if (W1SR.pz.hit && W1SR.pz.hit(kind, p, R)) n++; if (p.distanceTo(I.c) < W1SR.rc + Math.min(R, 1.6)) w1srCoreHit(I.c.clone().addScaledVector(p.clone().sub(I.c).normalize(), W1SR.rc), kind === 'slam' ? 3 : 1);   /* a SLAM onto it blows it at once; blows / shots / blasts take three */
  let hard = 0; for (let id = 0; id < B.n; id++) { if (!B.alive[id]) continue; w1srWorld(id, _w1r2); const d = _w1r2.distanceTo(p); if (d > R - .15 + Math.random() * .45) continue; if (w1srKill(id, push)) n++; else if (w1srSolidBlock(id) || B.armour[id]) hard++; if (n >= cap) break; }
  if (hard && !n) w1srClang(p); return n; }
// a bullet: the puzzle's switch, the core, else the block it reaches (every block)
function w1srShot(p) { if (W1SR.pz.hit && W1SR.pz.hit('shot', p, .5)) return 'block_metal'; if (w1srCoreHit(p)) return 'block_glass';
  const id = w1srIdAt(p.x, p.y, p.z); if (id < 0 || !W1SR.blocks.alive[id]) return null; if (W1SR.blocks.armour[id] || w1srSolidBlock(id)) { w1srClang(p); return 'block_metal'; } const st = w1srKill(id, null);
  try { puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(0, 2), rand(-1, 1)), .35, .12, .45, 0xd8c8ff, 0x6a5a88, false, .6, 2); } catch (e) {} return st >= 4 ? 'block_glass' : 'block_rock'; }
// a chip falling to the planet: gravity to the centre, settles on the block tops (02b voxDeb, d.w1r)
function w1srDeb(d, dt) { const I = W1SR.I; if (!I) { d.vg = 0; return; } _w1r1.subVectors(d.p, I.c); const r = _w1r1.length() || 1; _w1r1.divideScalar(r); d.v.addScaledVector(_w1r1, -24 * dt); d.p.addScaledVector(d.v, dt);
  if (w1srSolid(d.p.x - _w1r1.x * d.size * .5, d.p.y - _w1r1.y * d.size * .5, d.p.z - _w1r1.z * d.size * .5) || r < W1SR.rc + d.size) { const vn = d.v.dot(_w1r1); d.p.addScaledVector(_w1r1, Math.max(0, -vn * dt));
    if (Math.abs(vn) < 2.2) { d.v.set(0, 0, 0); d.w.multiplyScalar(0); d.rest = true; } else { d.v.addScaledVector(_w1r1, -vn * 1.35); d.v.multiplyScalar(.55); d.w.multiplyScalar(.6); } }
  _w1rq.setFromEuler(new THREE.Euler(d.w.x * dt, d.w.y * dt, d.w.z * dt)); d.q.premultiply(_w1rq); }
// ---- THE HOOKS (installed once the planet is built): blasts, melee, the slam, a hard landing, the chips; a turning band carries her
function w1srHooks() { if (W1SR.hooked) return; W1SR.hooked = true;
  if (typeof voxBlast === 'function') voxBlast = (f => function (p, R = 2.3, power = 1) { try { w1srCarve(p, R * 1.05, null, 80, 'blast'); } catch (e) {} return f.apply(this, arguments); })(voxBlast);
  if (typeof voxMelee === 'function') voxMelee = (f => function (p, R, push, cap) { let n = 0; try { if (w1svOwner() && W1SR.meleeCd <= 0) {   /* a BLOW (pick / sword / fists): the blocks in front of her feet -- the hook is the signal, the spot is hers */
      const I = W1SR.I, P = player, W = GF.local ? gfW(P.pos.clone(), new THREE.Vector3()) : P.pos.clone(), up = W.clone().sub(I.c).normalize(), fw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); if (GF.local) fw.applyQuaternion(GF.Qd);
      fw.addScaledVector(up, -fw.dot(up)).normalize(); const at = W.clone().addScaledVector(fw, .95).addScaledVector(up, .6), top = w1svTop(at, .8);
      n = w1srCarve(I.c.clone().addScaledVector(at.sub(I.c).normalize(), top - .4), 1.05, fw, 6, 'melee'); if (n) { W1SR.meleeCd = .2; W1SR.meleeN = (W1SR.meleeN || 0) + n; } } } catch (e) {}
    const m = f.apply(this, arguments) || 0; return m + n; })(voxMelee);
  if (typeof slamImpact === 'function') slamImpact = (f => function (p, h = 1) { const pw = GF.local ? gfW(p.clone(), new THREE.Vector3()) : p.clone(); const r = f.apply(this, arguments);
    try { const k = Math.min(1, Math.max(0, (h - SLAM.lowH) / (SLAM.highH - SLAM.lowH))); w1srCarve(pw, SLAM.crater * (1 + k * .9) + .5, null, 90, 'slam'); } catch (e) {} return r; })(slamImpact);
  if (typeof voxDeb === 'function') voxDeb = (f => function (d, dt) { if (d.w1r) return w1srDeb(d, dt); return f.apply(this, arguments); })(voxDeb);
  GF.pre.push((dt, P) => { if (!W1SR.on || !w1svOwner()) { W1SR.vr = 0; W1SR.ownT = 0; return; } const I = W1SR.I; _w1r2.subVectors(P.pos, I.c); const r = _w1r2.length(); _w1r2.divideScalar(r || 1); const vr = P.vel.dot(_w1r2);
    if (P.grounded && !W1SR.wasG && W1SR.vr < -W1SR.smash) { w1srCarve(P.pos.clone().addScaledVector(_w1r2, -.4), 1.3, null, 40, 'slam'); try { shk('land', .5); sfxSet('crash', .6, .8, .95); } catch (e) {} W1SR.smashN = (W1SR.smashN || 0) + 1; }   /* SMASHED INTO IT */
    W1SR.ownT = (W1SR.ownT || 0) + dt; if (P.grounded && !W1SR.wasG && W1SR.vr < -4 && W1SR.ownT > 1.5 && W1SR.pz.land) W1SR.pz.land(P.pos.clone(), W1SR.vr);   /* LANDING on it counts (COLOUR: a section locks) */
    W1SR.wasG = P.grounded; W1SR.vr = vr;
    // A TURNING BAND CARRIES HER: standing on it (on its blocks, not down in the core), she turns with it about the pole
    if (P.grounded && r > W1SR.chamber) { const G = W1SR.groups[w1srGroupOf(w1srLL(_w1r2)[0])]; if (G && G.band && G.w) { const a = G.w * dt; _w1r3.subVectors(P.pos, I.c).applyAxisAngle(W1SR.Y, a); P.pos.copy(I.c).add(_w1r3); P.vel.applyAxisAngle(W1SR.Y, a); W1SR.carried = (W1SR.carried || 0) + Math.abs(a); } } }); }
function w1srTick(dt) { if (!W1SR.on) return; if (W1SR.pz.tick) W1SR.pz.tick(dt, W1SR); for (const G of W1SR.groups) if (G.band) { G.ang += G.w * dt; G.g.quaternion.setFromAxisAngle(W1SR.Y, G.ang); }
  if (W1SR.dirty) w1srUpload(); W1SR.meleeCd = Math.max(0, (W1SR.meleeCd || 0) - dt);
  const K = W1SR.core; if (K && K.boomT >= 0) { K.boomT += dt; const k = Math.min(1, K.boomT / .8); K.heart.scale.setScalar(1 + .6 * Math.sin(Math.min(1, K.boomT * 2) * Math.PI) + .15 * Math.sin(clock * 6)); K.heart.material.color.setRGB(1 + 1.4 * k, 1 - .3 * k, 1 + .4 * k); for (const r of K.rings) r.w = 2.5 + k * 3; } }
// ================================================================ PUZZLES (a registry: the planet carries one; swap it at load -- perf W1 SPHERE PUZZLE)
const W1SPZ = {
  NONE: { build(P) {}, tick() {}, hit() { return false; } },
  // SPINNING BANDS: the bands turn; each has a gap (its outer two layers) + a switch beside it; lock all three over the TARGET meridian -> the shaft opens
  // THE COLOUR LOCK (Colin, Dec 21: 'quick 1-2-3 puzzles, EASY to do -- the challenge is figuring out what's going on'): the planet in 8 big SECTIONS (north / south x
  // four quarters), each popped out a little, each cycling a soft colour about once a second. HIT one (slam / land on it / melee / shoot: anywhere on it) -> it LOCKS
  // its colour: it sinks in, glows steady, clicks. The first lock sets the TARGET (the equator ring takes its colour) and starts the clock (a soft tick, faster at
  // the end); a section hit on another colour: 'nope', it keeps cycling. All 8 on the target: a click + chimes, the sections part, an iris opens at the pole down
  // to the core (the core pay-off as before). Time up: every lock lets go, the ring goes blank.
  COLOUR: { nGroups: 8, ownMats: true, solidAll: true, solved: false, time: 30, period: 1, pop: 1.03,
    pal: [[1, .3, .66], [.18, .8, 1], [1, .6, .14], [.36, .95, .36]],
    groupOf(lat, lon) { const u = ((lon % 6.2832) + 6.2832) % 6.2832; return (lat >= 0 ? 0 : 4) + Math.min(3, Math.floor(u / (Math.PI / 2))); },
    build(P) { const Z = this, B = P.blocks; Z.P = P; Z.solved = false; Z.t = 0; Z.target = -1; Z.left = 0; Z.tickT = 0; Z.openT = -1; Z.nopeN = 0; Z.locks = 0;
      Z.secs = P.groups.map(G => ({ G, ph: (G.i * 1.37) % Z.pal.length, locked: false, col: -1, cd: 0, popK: Z.pop, nope: 0, mid: new THREE.Vector3() }));
      for (const S of Z.secs) { for (const id of S.G.ids) if (B.layer[id] === 0) S.mid.add(_w1r1.fromArray(B.c, id * 3)); S.mid.normalize(); }
      // the SKIN: every outer block white-ish (the section's colour is its material's), the blocks along the section borders darker -- the grooves
      for (let id = 0; id < B.n; id++) { if (B.layer[id] !== 0) continue; B.style[id] = 7; const Ly = P.layers[0], lat = Ly.rows[B.row[id]].lat, cl = Math.cos(lat), a = B.lon[id] % (Math.PI / 2);
        const dl = Math.min(a, Math.PI / 2 - a) * Ly.rm * cl, dz = Math.abs(lat) * Ly.rm; if ((cl > .3 && dl < B.sc[id * 3] * .55) || dz < B.sc[id * 3 + 2] * .55) B.tint[id] *= .32; }
      // THE TARGET RING round the equator (blank until the first lock, then the target colour; it pulses with the clock)
      const T = w1spNew(); w1spAdd(T, 'glow', new THREE.TorusGeometry(P.R + .12, .09, 4, 64).rotateX(Math.PI / 2), [1, 1, 1]); const RM = w1spMesh(T); const rm = RM.g.children.find(c => c.isMesh);
      Z.ringMat = rm.material.clone(); rm.material = Z.ringMat; RM.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), P.Y); P.g.add(RM.g); Z.ring = RM.g; Z.ringMat.color.setRGB(.35, .35, .4);
      for (const S of Z.secs) S.G.g.scale.setScalar(Z.pop); },
    shaft(P) { return P.Y.clone(); },   /* the iris opens at the north pole (the landing) */
    idx(S) { return Math.floor(this.t / this.period + S.ph) % this.pal.length; },
    tick(dt, P) { const Z = this; Z.t += dt; const C = new THREE.Color(), E = new THREE.Color();
      for (const S of Z.secs) { S.cd = Math.max(0, S.cd - dt); S.nope = Math.max(0, S.nope - dt * 3); const M = S.G.mS; if (!M) continue;
        let c; if (S.locked) c = Z.pal[S.col]; else { const x = Z.t / Z.period + S.ph, i = Math.floor(x) % Z.pal.length, f = x - Math.floor(x), j = (i + 1) % Z.pal.length, k = Math.max(0, (f - .82) / .18); c = Z.pal[i].map((v, q) => v + (Z.pal[j][q] - v) * k); }
        C.setRGB(c[0], c[1], c[2]); M.color.copy(C); E.copy(C).multiplyScalar(S.locked ? .62 + (Z.solved ? .35 * Math.sin(clock * 6 + S.G.i) : 0) : .12); if (S.nope > 0) E.lerp(new THREE.Color(.9, .1, .15), S.nope); M.emissive.copy(E);
        const want = S.locked ? 1 : Z.pop; S.popK += (want - S.popK) * (1 - Math.exp(-14 * dt)); let s = S.popK;
        if (Z.openT >= 0) { const k = Math.min(1, Z.openT / .5), back = Math.max(0, (Z.openT - 1.6) / 1.2), out = Math.sin(Math.min(1, k) * Math.PI / 2) * (1 - Math.min(1, back)); S.G.g.position.copy(S.mid).multiplyScalar(.55 * out); }   /* THE SPHERE OPENS: the sections part */
        S.G.g.scale.setScalar(s); }
      // the clock: a soft tick a second (twice a second in the last 5 s), the ring pulsing with it; time up -> every lock lets go
      if (Z.target >= 0 && !Z.solved) { Z.left -= dt; Z.tickT -= dt; if (Z.tickT <= 0) { Z.tickT = Z.left < 5 ? .5 : 1; Z.pulse = 1; try { sfxSet('hm_tick', Z.left < 5 ? .5 : .32, 1.1, 1.2); } catch (e) {} }
        if (Z.left <= 0) { for (const S of Z.secs) { S.locked = false; S.col = -1; } Z.target = -1; Z.locks = 0; Z.fails = (Z.fails || 0) + 1; try { sfxSet('beep', .5, .5, .52); sfxSet('mech', .35, .8, .85); } catch (e) {} } }
      Z.pulse = Math.max(0, (Z.pulse || 0) - dt * 4);
      if (Z.target >= 0) { const c = Z.pal[Z.target], k = (Z.solved ? 1.6 + .5 * Math.sin(clock * 5) : 1.15 + .6 * Z.pulse) * 1.6; Z.ringMat.color.setRGB(c[0] * k, c[1] * k, c[2] * k); } else Z.ringMat.color.setRGB(.35, .35, .4);
      if (Z.openT >= 0 && Z.openT < 2.8) { Z.openT += dt; const I = P.I; for (let q = 0; q < 2; q++) try { spark(I.c.clone().addScaledVector(P.Y, rand(1.5, 3)), P.Y.clone().multiplyScalar(rand(7, 14)).add(new THREE.Vector3(rand(-1.5, 1.5), rand(-1.5, 1.5), rand(-1.5, 1.5))), rand(.4, .8), rand(.1, .2), 8, Z.pal[Z.target], { drag: 1.2 }); } catch (e) {} } },
    // a hit anywhere on a section (shot / melee / slam / blast / landing): lock it on its colour, or 'nope'
    hit(kind, p, R) { const Z = this, P = Z.P; if (!P || Z.solved) return false; const d = p.clone().sub(P.I.c), r = d.length(); if (r > P.R + 1.8 || r < P.chamber) return false; d.divideScalar(r);
      const [lat, lon] = w1srLL(d), S = Z.secs[Z.groupOf(lat, lon)]; if (!S) return false; if (S.cd > 0 || S.locked) return true; S.cd = .35; const i = Z.idx(S);
      if (Z.target < 0) { Z.target = i; Z.left = Z.time; Z.tickT = 1; } else if (i !== Z.target) { S.nope = 1; Z.nopeN++; try { sfxSet('beep', .55, .42, .45); setTimeout(() => { try { sfxSet('beep', .5, .36, .38); } catch (e) {} }, 110); } catch (e) {} return true; }
      S.locked = true; S.col = i; Z.locks++; try { sfxSet('pad_latch', .7, 1, 1.1); shk('misc', .12); } catch (e) {}
      if (Z.secs.every(s => s.locked)) Z.solve(); return true; },
    land(p, vr) { this.hit('slam', p, 1); },
    solve() { const Z = this, P = Z.P; Z.solved = true; Z.openT = 0; W1SR.stat.solvedAt = +clock.toFixed(1);
      try { sfxSet('pad_latch', .9, .8, .85); shk('misc', .6); sfxSet('boom', .6, .8, .85); sfxSet('pu_chime', .9, 1, 1); setTimeout(() => { try { sfxSet('pu_chime', .9, 1.3, 1.3); } catch (e) {} }, 200); setTimeout(() => { try { sfxSet('pu_chime', .9, 1.6, 1.6); } catch (e) {} }, 400); } catch (e) {}
      // THE IRIS at the pole: the blocks round the pole axis go (every layer) -- a shaft straight down to the core
      const B = P.blocks; for (let id = 0; id < B.n; id++) { if (!B.alive[id]) continue; _w1r1.fromArray(B.c, id * 3); const al = _w1r1.dot(P.Y); if (al <= 0) continue; if (_w1r1.clone().addScaledVector(P.Y, -al).length() < 1.25) w1srKill(id, null, true); }
      P.dirty = true; },
    reset() { const Z = this; if (Z.solved) return; for (const S of Z.secs) { S.locked = false; S.col = -1; } Z.target = -1; Z.locks = 0; } },
  BANDS: { snap: 12 * Math.PI / 180, speeds: [.85, -.65, 1.05], gapW: 1.3, slotW: 1.7, target: Math.PI, solved: false, solidBands: true,
    // a direction on the planet ON THE TARGET MERIDIAN at latitude lat (world, from the centre)
    tdir(P, lat) { return P.X.clone().applyAxisAngle(P.Y, this.target).multiplyScalar(Math.cos(lat)).addScaledVector(P.Y, Math.sin(lat)); },
    // a merged glow strip of segments along the target meridian (lat a -> b, radius r): rails at +-w/2 (+ a dim fill, + chevrons at the band end) -> { mesh, mat, segs }
    strip(P, a, b, r, w, o = {}) { const Z = this, T = w1spNew(), n = Math.max(2, Math.round(Math.abs(b - a) / (2.2 * Math.PI / 180))), base = P.X.clone().applyAxisAngle(P.Y, Z.target);
      for (let k = 0; k < n; k++) { const lat = a + (b - a) * (k + .5) / n, d = Z.tdir(P, lat), nn = base.clone().multiplyScalar(-Math.sin(lat)).addScaledVector(P.Y, Math.cos(lat)), e = new THREE.Vector3().crossVectors(d, nn), L = Math.abs(b - a) / n * r * 1.04;
        const m = new THREE.Matrix4().makeBasis(e, d, nn).setPosition(d.clone().multiplyScalar(r));
        if (o.beam) w1spAdd(T, 'glow', w1spBox(w, .3, L, .05), [2.6, .7, 1.9], m);
        else { for (const sg of [-1, 1]) w1spAdd(T, 'glow', w1spBox(.26, .14, L * 1.02, .03).translate(sg * w / 2, 0, 0), [2.8, .6, 1.9], m); w1spAdd(T, 'glow', w1spBox(w - .3, .03, L * .9, .01), [.42, .08, .3], m); } }   /* two bright RAILS (a slot), a dim floor between */
      if (o.chev) { const lat = a + (b - a) * .02, d = Z.tdir(P, lat), nn = base.clone().multiplyScalar(-Math.sin(lat)).addScaledVector(P.Y, Math.cos(lat)), e = new THREE.Vector3().crossVectors(d, nn), dir = Math.sign(a - b);
        for (let c = 0; c < 2; c++) { const m = new THREE.Matrix4().makeBasis(e, d, nn).setPosition(d.clone().multiplyScalar(r + .03)); for (const sg of [-1, 1]) { const g = w1spBox(.75, .1, .18, .03).rotateY(sg * dir * .7).translate(sg * .26, .03, dir * (.5 + c * .55) * r / P.R); w1spAdd(T, 'glow', g, [2.8, .8, 2], m); } } }
      const S = w1spMesh(T), mesh = S.g.children.find(c => c.isMesh), mat = mesh.material.clone(); mesh.material = mat; P.g.add(S.g); return { g: S.g, mesh, mat, segs: n }; },
    build(P) { const Z = this, B = P.blocks, M = w1spMats(); Z.solved = false; Z.P = P; Z.sw = []; Z.flash = 0; Z.solvedT = -1; const last = P.layers.length - 1;
      // the innermost layer EVERYWHERE armoured (the caps too: no digging past the puzzle); the bands are solid (solidBands: sparks, nothing breaks)
      for (let id = 0; id < B.n; id++) if (B.layer[id] === last) B.armour[id] = 1;
      // the gaps: every band's outer two layers cut GAPW m wide at its own longitude 0; the blocks either side of the cut + the band's lower edge row LIT (its seam colour)
      for (const G of P.groups) { if (!G.band) continue; G.w = Z.speeds[(G.i - 1) % Z.speeds.length]; G.ang = (G.i * 2.1) % 6.283; G.locked = false; G.seamCol = null;
        for (const id of G.ids) { const Ly = P.layers[B.layer[id]], cl = Math.cos(Ly.rows[B.row[id]].lat), lon = B.lon[id], dl = Math.abs(Math.atan2(Math.sin(lon), Math.cos(lon))) * Ly.rm * cl;
          if (B.layer[id] < last && dl < Z.gapW * .55) B.alive[id] = 0;
          else if (B.layer[id] === 0 && (dl < Z.gapW * .55 + B.sc[id * 3] * 1.05 || B.row[id] === Ly.rows.findIndex(r => w1srGroupOf(r.lat) === G.i))) B.style[id] = dl < Z.gapW * .55 + B.sc[id * 3] * 1.05 ? 6 : 4; }   /* THE GAP GLOWS along its whole length (its own white-cyan, pink once in line) */
        // its SWITCH: a lit button on the band beside its gap (it rides the band): hit it -> lock / free; it PULSES as its gap comes round to the target
        const latM = ((P.bands[G.i - 1][0] + P.bands[G.i - 1][1]) / 2) * Math.PI / 180, lon = (Z.gapW * .55 + .9) / (P.R * Math.cos(latM)), d = new THREE.Vector3().addScaledVector(P.X, Math.cos(latM) * Math.cos(lon)).addScaledVector(P.Z, Math.cos(latM) * Math.sin(lon)).addScaledVector(P.Y, Math.sin(latM));
        const SW = w1spNew(); w1spAdd(SW, 'metal', w1spLathe([[.45, 0], [.45, .25], [.35, .35], [0, .35]], 8), W1SPC.metal); w1spAdd(SW, 'glow', w1spLathe([[.3, .36], [.3, .42], [0, .44]], 8), [1, 1, 1]);
        const mesh = w1spMesh(SW); mesh.g.position.copy(d).multiplyScalar(P.R); mesh.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); G.g.add(mesh.g);
        const glow = mesh.g.children.find(c => c.material === M.glow), mat = M.glow.clone(); if (glow) glow.material = mat; mat.color.setRGB(.5, 2.1, 2.6);
        // its BEAM: the gap's floor along the target line, filled in (north -> south) when it LOCKS in line -- the three beams + the cap slots = one line cap to cap
        const bl = P.bands[G.i - 1].map(v => v * Math.PI / 180), beam = Z.strip(P, bl[1], bl[0], P.R - 2 * P.s + .12, .7, { beam: true }); beam.g.visible = false;
        Z.sw.push({ G, d, mat, g: mesh.g, cd: 0, beam, beamT: -1, snapA: 0, snapT: -1, near: false }); }
      // THE TARGET SLOT on both still caps: two glowing pink rails the width of a gap, from the band edge up the cap, chevrons pointing into the bands -- where every gap must go
      const N = P.bands[P.bands.length - 1][1] * Math.PI / 180, S0 = P.bands[0][0] * Math.PI / 180;
      Z.slots = [Z.strip(P, N + .015, 86 * Math.PI / 180, P.R + .04, Z.slotW, {}), Z.strip(P, S0 - .015, -86 * Math.PI / 180, P.R + .04, Z.slotW, {})]; },
    shaft(P) { return P.X.clone().applyAxisAngle(P.Y, this.target); },   /* the aligned trench runs down the target meridian: the shaft is under it */
    da(G) { return Math.atan2(Math.sin(G.ang - this.target), Math.cos(G.ang - this.target)); },
    tick(dt, P) { const Z = this; let near = false; Z.flash = Math.max(0, Z.flash - dt * 2.2);
      for (const S of Z.sw) { S.cd = Math.max(0, S.cd - dt); const G = S.G, a = Z.da(G);
        if (!G.locked) { const k = Math.exp(-Math.pow(a / .45, 2)), inW = Math.abs(a) < Z.snap; if (inW && !S.near) Z.flash = Math.max(Z.flash, 1); S.near = inW; near = near || inW;   /* a gap PASSING the target: the slot flashes */
          S.mat.color.setRGB(.5 * (.5 + 2 * k), 2.1 * (.5 + 1.1 * k), 2.6 * (.5 + 1 * k)); S.g.scale.setScalar(1 + .3 * k + .06 * Math.sin(clock * 9) * k); }   /* the switch PULSES in time with its band */
        else S.g.scale.setScalar(1);
        if (S.snapT >= 0) { S.snapT += dt; const u = Math.min(1, S.snapT / .28), e = 1 - Math.pow(1 - u, 3); G.ang = Z.target + S.snapA * (1 - e); if (u >= 1) { S.snapT = -1; G.ang = Z.target; S.beamT = 0; S.beam.g.visible = true; try { sfxSet('imp_metal', .7, .7, .75); shk('misc', .15); } catch (e2) {} } }   /* the gap SNAPS into the slot */
        if (S.beamT >= 0 && S.beamT < 1) { S.beamT = Math.min(1, S.beamT + dt / .5); const geo = S.beam.mesh.geometry, per = geo.attributes.position.count / S.beam.segs; geo.setDrawRange(0, Math.ceil(S.beamT * S.beam.segs) * per); if (S.beamT >= 1) Z.check(); } }   /* the BEAM fills in, cap to cap */
      const f = Z.solvedT >= 0 ? 1.6 + .5 * Math.sin(clock * 5) : .75 + (near ? .8 : 0) + Z.flash * 1.4; for (const sl of Z.slots) sl.mat.color.setRGB(f, f, f);
      for (const S of Z.sw) if (S.beam.g.visible) { const b = Z.solvedT >= 0 ? 1.6 + .5 * Math.sin(clock * 5 + S.G.i) : 1; S.beam.mat.color.setRGB(b, b, b); }
      if (Z.solvedT >= 0 && Z.solvedT < 2.2) { Z.solvedT += dt; const I = P.I, ax = Z.shaft(P); for (let q = 0; q < 3; q++) try { spark(I.c.clone().addScaledVector(ax, rand(1.5, 3)), ax.clone().multiplyScalar(rand(8, 16)).add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1))), rand(.4, .8), rand(.1, .2), 8, q % 2 ? [2.6, .7, 1.9] : [2.4, 2.3, 2.6], { drag: 1.2 }); } catch (e) {} }   /* THE SHAFT OPENS: light fountains out of it */
      else if (Z.solvedT >= 2.2) Z.solvedT = 2.2; },
    // back to the start: every band free and turning (its switch cyan, its beam off) -- the sandbox / the frame tool; a solved puzzle stays solved
    reset() { const Z = this, P = Z.P; if (!P || Z.solved) return; for (const S of Z.sw) Z.free(S); P.dirty = true; },
    free(S) { const Z = this, G = S.G; G.locked = false; G.w = Z.speeds[(G.i - 1) % Z.speeds.length]; G.seamCol = null; S.mat.color.setRGB(.5, 2.1, 2.6); S.cd = 0; S.snapT = -1; S.beamT = -1; S.beam.g.visible = false; },
    // a hit (kind: shot / melee / slam / blast) near a switch: lock / free its band. Locking within SNAP of the target: the gap snaps into the slot + its beam fills
    hit(kind, p, R) { const Z = this, P = Z.P; if (!P) return false; for (const S of Z.sw) { if (S.cd > 0) continue; const w = S.d.clone().multiplyScalar(P.R + .2).applyAxisAngle(P.Y, S.G.ang).add(P.I.c);
        if (w.distanceTo(p) > (kind === 'shot' ? .8 : R + .9)) continue; S.cd = .5; const G = S.G;
        if (G.locked) { if (Z.solved) return true; Z.free(S); try { sfxSet('imp_metal', .5, 1.2, 1.3); } catch (e) {} }
        else { const a = Z.da(G), ok = Math.abs(a) < Z.snap; G.locked = true; G.w = 0; if (ok) { S.snapA = a; S.snapT = 0; }
          G.seamCol = ok ? [2.5, .55, 1.7] : [2.6, 1.6, .35]; S.mat.color.setRGB(...G.seamCol); try { sfxSet(ok ? 'chime' : 'imp_metal', ok ? .6 : .5, ok ? 1.3 : .8, ok ? 1.4 : .9); } catch (e) {} }
        P.dirty = true; return true; } return false; },
    check() { const Z = this, P = Z.P; if (Z.solved) return; if (!Z.sw.every(S => S.G.locked && Math.abs(Z.da(S.G)) < 1e-3 && S.beamT >= 1)) return;
      Z.solved = true; Z.solvedT = 0; Z.flash = 3; try { sfxSet('boom', .8, .7, .75); shk('misc', .7); sfxSet('chime', 1, 1, 1); setTimeout(() => { try { sfxSet('chime', .9, 1.5, 1.5); } catch (e) {} }, 220); setTimeout(() => { try { sfxSet('chime', .9, 2, 2); } catch (e) {} }, 440); } catch (e) {}
      for (const S of Z.sw) { S.G.seamCol = [2.7, .7, 1.9]; S.mat.color.setRGB(2.7, .7, 1.9); }
      // THE SHAFT: the armour drops everywhere (the core is open to her now), and the glass right under the aligned gaps breaks open
      const B = P.blocks; for (let id = 0; id < B.n; id++) { if (!B.armour[id]) continue; B.armour[id] = 0; if (!P.groups[B.grp[id]].band) continue; const lon = B.lon[id], Ly = P.layers[B.layer[id]], cl = Math.cos(Ly.rows[B.row[id]].lat);
        if (Math.abs(Math.atan2(Math.sin(lon), Math.cos(lon))) * Ly.rm * cl < Z.gapW * .55) w1srKill(id, null, true); }
      P.dirty = true; W1SR.stat.solvedAt = +clock.toFixed(1); } } };
setTimeout(() => { if (window.JAX) window.JAX.w1sr = { W1SR, W1SPZ, reset: () => W1SR.pz && W1SR.pz.reset && W1SR.pz.reset(), carve: w1srCarve, solid: w1srSolid, build: w1srBuild, core: w1srCoreHit }; }, 0);
