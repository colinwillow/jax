// ================================================================ WORLD 1, PIECE 3 -- THE VOXEL SPHERE (Colin, Dec 20: "it looks more like a Minecraft VOXEL version ... this whole
// game needs to be more or less made of BREAKABLE stuff, so if it's made of actual voxels then it can be breakable. Maybe you can dig into the centre of it.
// Maybe there's a core you need to get out.")
// THE BALL IS THE GAME'S OWN VOXEL GRID (02b VOX: one byte a voxel, chunked greedy meshing, the PJ block paint, collision read from the grid, bullets /
// blasts / melee carve it, the chips fly as the game's debris, the cutaway opens when blocks stand between the camera and her). Built here as a BALL:
//   * 2 m voxels (W1SV.vs), every voxel whose centre is within R is solid: a stepped silhouette. Interior voxels cost a byte and nothing to draw.
//   * LAYERS by depth: the SHELL (PJ 0 bolted stone) with SEAMS (PJ 1, the cyan light strip) set one block DOWN in channels along three great circles,
//     the MANTLE (PJ 5 dark heavy stone), a GLASS lining (PJ 4) round the CORE CHAMBER (a hollow W1SV.chamber m round the centre), and the CORE in it.
//   * 8 chunks (2 a side): ~1-2 draws a chunk in view; a carve rebuilds one 22^3 chunk (budgeted, 02b voxTick).
//   * THE CORE: the construct's machine heart at the centre (no glow ball: a faceted heart inside three turning ring cages, light running round them).
//     She stands ON it (a tiny planet: its cage is her floor); touching it = the sphere's beat (it replaces the surface node's role).
// WALKING -- one SMOOTH walk surface, never snagging on block steps: her floor (01b ugFloor, in her frame) = the radial top of the voxels under her,
// averaged over five rays round her feet, so she runs OVER the stepped shell like a slope; where cells are blown out the rays go deeper: she drops into
// the hole and the floor follows what is left, down to the core. The block WALLS (02b voxOverlaps) are only solid to her below the intact surface
// (in a hole / the tunnel); on the shell they are off (the reason for the smooth floor). Gravity still points to the centre: in a tunnel she walks its sides.
// Perf DEBUG: W1 SPHERE LOOK (VOXEL / BLOCKOUT, reload), REGROW (OFF / SLOW), PUT HER IN THE TUNNEL / ON THE CORE, BLAST THE SHELL. Debug: JAX.w1sv.
const W1SV = { look: (() => { try { return localStorage.getItem('jax.w1slook2') || 'ROUND'; } catch (e) { return 'ROUND'; } })(),   /* ROUND (12s_w1sround, the default) / VOXEL / BLOCKOUT */ vs: 2, chamber: 7, rc: 2.8, shell: 4, I: null, walls: false, core: null,
  regrow: (() => { try { return localStorage.getItem('jax.w1sregrow') || 'OFF'; } catch (e) { return 'OFF'; } })(), stat: null };
const W1SVS = { shell: 0, seam: 4, mantle: 5, glass: 4 };   /* PJ block styles (01 PJCODE): 0 bolted stone, 5 dark heavy stone, 4 cyan glass (the seams + the core lining) */
// THE PALETTE (World 1's purple family): the PJ styles paint grey; each style's voxel material is the ball's own (VOX.mats), so a material COLOUR (a uniform:
// no new program) tints it -- the shell purple stone, the mantle a deep purple, the glass (seams, the lining) lit cyan from inside (its emissive)
const W1SVP = { shell: [.8, .58, 1.12], mantle: [.55, .38, .8], glassE: [0x2fd8ff, .55] };
// ---- BUILD the ball into the game's VOX grid (a singleton: the sphere owns it while it is built)
function w1svBuild(I) { const vs = W1SV.vs, R = I.R, H = Math.ceil((R + vs) / vs) * vs, n = Math.round(2 * H / vs), CS = Math.ceil(n / 2), nc = Math.ceil(n / CS), c = I.c.clone();
  if (VOX) for (const C of VOX.chunks) if (C.mesh) { scene.remove(C.mesh); C.mesh.geometry.dispose(); }
  const V = VOX = { on: true, vs, H, n, CS, nc, c, org: new THREE.Vector3(c.x - H, c.y - H, c.z - H), g: new Uint8Array(n * n * n), chunks: [], dirty: [], dset: new Set(),
    budget: 1, blastK: 1, grav: 1, cutR: 4.5, holes: new Map(), rain: [], racc: 0, reg: { on: W1SV.regrow !== 'OFF', delay: 60, rate: 6, fall: .55, height: 6 }, rbN: 0, rbMs: 0, rbTot: 0, solid: 0, mats: [],
    U: { uCZ: { value: new THREE.Vector4(c.x, c.y, c.z, H) }, uVS: { value: vs }, uCut: { value: new THREE.Vector4() }, uCamP: { value: new THREE.Vector3() }, uCutUp: { value: new THREE.Vector3(0, 1, 0) } }, w1s: I };
  if (typeof VW !== 'undefined') VW.mode = 0;   /* the jelly warp is for the cube planet's six faces: off on the ball (this session only, not saved) */
  // the seams: three great circles (normals), chosen off the route's pole so they cross it; the TUNNEL: a shaft along the world axis farthest from the landing / node / socket
  const ax = [I.A.clone().applyAxisAngle(I.land, .6), I.land.clone().applyAxisAngle(I.A, Math.PI / 2).applyAxisAngle(I.land, -.9), I.A.clone().applyAxisAngle(I.B, 1.1)].map(v => v.normalize());
  const cand = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a)); let best = null, bs = 9;
  for (const a of cand) { const s = Math.max(a.dot(I.land), a.dot(I.nodeN), a.dot(I.sockN), Math.abs(a.dot(I.A)) * .9); if (s < bs) { bs = s; best = a; } } I.tunnel = best; I.tunnelP = c.clone().addScaledVector(best, R);
  const m2 = (n - 1) / 2, p = new THREE.Vector3(); let solid = 0;
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { p.set((i - m2) * vs, (j - m2) * vs, (k - m2) * vs); const r = p.length(); let st = 0;
    if (r <= R && r >= W1SV.chamber) { const dep = R - r, d = p.clone().divideScalar(r || 1);
      if (dep < W1SV.shell) { st = W1SVS.shell + 1; if (dep >= vs * .5 && dep < vs * 1.5 && ax.some(a => Math.abs(d.dot(a)) * r < vs * .55)) st = W1SVS.seam + 1; else if (dep < vs * .5 && ax.some(a => Math.abs(d.dot(a)) * r < vs * .55)) st = 0; }   /* a seam: one block down, its top block cut = the channel */
      else st = r < W1SV.chamber + vs * 1.2 ? W1SVS.glass + 1 : W1SVS.mantle + 1;
      if (st) { const along = p.dot(best), off = p.clone().addScaledVector(best, -along).length(); if (along > 0 && off < vs * 1.05) st = 0; } }   /* THE TUNNEL to the core: a 2-block shaft */
    V.g[i + n * (j + n * k)] = st; if (st) solid++; }
  V.solid = solid; V.g0 = V.g.slice();   /* the untouched ball: the intact surface she is 'below' in a hole */
  for (let ck = 0; ck < nc; ck++) for (let cj = 0; cj < nc; cj++) for (let ci = 0; ci < nc; ci++) V.chunks.push({ ci, cj, ck, mesh: null, quads: 0, groups: 0 });
  const t0 = performance.now(); for (const C of V.chunks) voxMesh(C); V.buildMs = performance.now() - t0;
  { const m0 = voxMat(W1SVS.shell), m5 = voxMat(W1SVS.mantle), m4 = voxMat(W1SVS.glass); m0.color.setRGB(...W1SVP.shell); m5.color.setRGB(...W1SVP.mantle); m4.emissive.set(W1SVP.glassE[0]); m4.emissiveIntensity = W1SVP.glassE[1]; }
  // THE CORE: the machine heart (faceted crystal, three ring cages turning on different axes, light pulses round them) -- the parts kit's materials
  const M = w1spMats(), cg = new THREE.Group(); cg.position.copy(c); scene.add(cg); const heart = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0).scale(1, 1.35, 1), M.glow); heart.geometry = w1spFin(heart.geometry, [.4, 1.9, 2.4]); cg.add(heart);
  const shell = new THREE.Mesh(w1spFin(new THREE.IcosahedronGeometry(2.05, 0), [.5, .5, .58]), M.metal); shell.scale.setScalar(1); cg.add(shell); shell.visible = true; const rings = [];
  for (let k = 0; k < 3; k++) { const rg = new THREE.Group(), R2 = W1SV.rc - .1 + k * .05, P = w1spNew();
    w1spAdd(P, 'metal', new THREE.TorusGeometry(R2, .22, 4, 24), W1SPC.metalD); for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283; w1spAdd(P, 'metal', w1spBox(.5, .5, .6, .08), W1SPC.metal, w1spM(Math.cos(a) * R2, Math.sin(a) * R2, 0, 0, 0, a)); }
    w1spAdd(P, 'seam', new THREE.TorusGeometry(R2 + .05, .07, 3, 48), W1SPC.cyan);
    const S = w1spMesh(P); rg.add(S.g); cg.add(rg); rg.rotation.set(k * 1.1, k * .7, k * .4); rings.push({ g: rg, ax: new THREE.Vector3(Math.sin(k * 2.1), Math.cos(k * 1.3), Math.sin(k * .7 + 1)).normalize(), w: .35 + k * .22 }); }
  W1SV.core = { g: cg, heart, shell: shell, rings, taken: false };
  try { warmObj(cg); for (const C of V.chunks) if (C.mesh) warmObj(C.mesh); } catch (e) {}
  I.vox = V; I.crysP = c.clone(); W1SV.I = I; W1SV.on = true; w1svHooks();
  I.stat.vox = { voxels: solid, chunks: V.chunks.filter(C => C.mesh).length, buildMs: +V.buildMs.toFixed(0) }; return V; }
// ---- THE WALK SURFACE: the radial top of the voxels under a world point (or the core's cage), refined to 2 cm
const _sv1 = new THREE.Vector3(), _sv2 = new THREE.Vector3(), _sv3 = new THREE.Vector3(), _sv4 = new THREE.Vector3();
// one solid test for both planets: the round block planet (12s_w1sround) when it is on, else the voxel grid
function w1svSol(x, y, z) { return typeof W1SR !== 'undefined' && W1SR.on ? w1srSolid(x, y, z) : !!voxAt(x, y, z); }
function w1svTop(W, up = .6) { const I = W1SV.I, c = I.c, d = _sv1.subVectors(W, c), r0 = d.length(); if (r0 < 1e-3) return W1SV.rc; const u = d.divideScalar(r0), st = .25, rc = W1SV.rc;
  let r = r0 + up;   /* up: how far above the point the ray starts (how much it may climb in one call) */ for (; r > rc; r -= st) { _sv2.copy(c).addScaledVector(u, r); if (w1svSol(_sv2.x, _sv2.y, _sv2.z)) break; } if (r <= rc) return rc;
  let lo = r, hi = r + st; for (let q = 0; q < 4; q++) { const mid = (lo + hi) / 2; _sv2.copy(c).addScaledVector(u, mid); if (w1svSol(_sv2.x, _sv2.y, _sv2.z)) lo = mid; else hi = mid; } return hi; }
// the INTACT surface's radius along a direction (the untouched grid g0): a hole is anywhere she stands more than 1 m under it
function w1svTop0(d) { const V = VOX, I = W1SV.I, c = I.c; if (typeof W1SR !== 'undefined' && W1SR.on) { for (const L of W1SR.L) { const id = w1srCell(L.k, d); if (id >= 0 && W1SR.alive0[id]) return L.ro; } return W1SR.rc; }   /* the round planet: its untouched blocks */
  if (!V || !V.g0) return I.R; for (let r = I.R + V.vs * 1.5; r > W1SV.rc; r -= .25) { _sv2.copy(c).addScaledVector(d, r); voxIdx(_sv2.x, _sv2.y, _sv2.z, _vi);
    const i = _vi[0], j = _vi[1], k = _vi[2], n = V.n; if (i >= 0 && j >= 0 && k >= 0 && i < n && j < n && k < n && V.g0[i + n * (j + n * k)]) return r + .25; } return I.R; }
function w1svOwner() { if (!W1SV.on || !W1SV.I) return null; const I = typeof w1sOwner === 'function' ? w1sOwner() : null; return I === W1SV.I ? I : null; }
// her floor, in HER frame (a local point): five radial tops round her feet, averaged -> local y (= radius - R)
function w1svFloor(x, z, y) { if (!GF.local) return null; const I = w1svOwner(); if (!I) return null;
  const L = _sv3.set(x, y, z), W = gfW(L, _sv4), T = []; if (W1SV.walls) { const r0 = W.distanceTo(I.c); _sv2.copy(W).sub(I.c).multiplyScalar((r0 + .2) / r0).add(I.c); if (w1svSol(_sv2.x, _sv2.y, _sv2.z)) return (W1SV.rockT || 0) > .5 ? w1svTop(W, 60) - I.R : Math.min(y, r0 - I.R); W1SV.rockT = 0; return w1svTop(W, .2) - I.R; }   /* her centre just in rock (a move's clip): hold her height, the side correction (w1svResolve) pushes her out next tick; stuck .5 s -> up to the top of her column */   /* in a hole: her own column, the ray from just over her feet (the voxel faces lean in her frame: a ray from higher would catch the wall) */ T.push(w1svTop(W));   /* in a hole: her own column only (the averaged rays would lift her up its walls) */
  for (const [dx, dz] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) { const Wk = gfW(_sv3.set(x + dx, y, z + dz), new THREE.Vector3()); T.push(w1svTop(Wk)); }
  const avg = T.reduce((a, b) => a + b, 0) / T.length, top = Math.max(T[0] - .45, Math.min(avg, T[0] + .6)); return top - I.R; }
// the hooks: the floor (01b ugFloor, ahead of every other world's floor while the ball owns her), no hard 'voxel planet' floor plane (02b voxDeep: that one is
// the cube's), the block walls only below the intact surface (02b voxOverlaps), the walls flag set at the top of her gravity tick (00b GF.pre)
function w1svHooks() { if (W1SV.hooked) return; W1SV.hooked = true;
  if (typeof ugFloor === 'function') ugFloor = (f => function (x, z, y) { const r = w1svFloor(x, z, y); return r !== null ? r : f.apply(this, arguments); })(ugFloor);
  if (typeof voxDeep === 'function') voxDeep = (f => function () { if (W1SV.on && VOX && VOX.w1s) return false; return f.apply(this, arguments); })(voxDeep);
  if (typeof voxOverlaps === 'function') voxOverlaps = (f => function () { if (W1SV.on && VOX && VOX.w1s) return; return f.apply(this, arguments); })(voxOverlaps);   /* her walls on the ball are w1svWalls (in her frame); raw world-axis voxel boxes inflate in a tilted frame */

  GF.pre.push((dt, P) => { const I = W1SV.I; if (!I || !W1SV.on) return; const r = P.pos.distanceTo(I.c); _sv3.copy(P.pos).sub(I.c).divideScalar(r || 1); W1SV.walls = r > W1SV.rc + .4 && r < w1svTop0(_sv3) - 1; { const q = _sv2.copy(P.pos).addScaledVector(_sv3, .2); W1SV.rockT = W1SV.walls && w1svSol(q.x, q.y, q.z) ? (W1SV.rockT || 0) + dt : 0; } w1svResolve(P); }); }
// ---- THE WALLS in a hole / the tunnel: a POSITION CORRECTION at the top of her gravity tick (00b GF.pre, world coords, her frame's axes from GF.Qd). Points
// round her four sides (three along each, at knee + chest height) are tested against the voxels; a point inside a block -> its boundary by bisection from
// her centre line -> she is pushed back out to it and her speed into it is cancelled. No collision boxes (a world-axis voxel box inflates in her tilted
// frame; a box spanning her other axis shoves her sideways), so it is exact in any frame. Only below the intact surface (W1SV.walls).
const _w1sD1 = new THREE.Vector3(), _w1sD2 = new THREE.Vector3(), _w1sU = new THREE.Vector3(), _w1sX = new THREE.Vector3(), _w1sZ = new THREE.Vector3(), _w1sP = new THREE.Vector3(), _w1sQ = new THREE.Vector3(), _w1sS = new THREE.Vector3();
function w1svWalls() {}
function w1svResolve(P) { if (!W1SV.walls || !w1svOwner()) return; const so = q => w1svSol(q.x, q.y, q.z);
  _w1sU.set(0, 1, 0).applyQuaternion(GF.Qd); _w1sX.set(1, 0, 0).applyQuaternion(GF.Qd); _w1sZ.set(0, 0, 1).applyQuaternion(GF.Qd);
  const D1 = _w1sD1.copy(_w1sX).add(_w1sZ).normalize(), D2 = _w1sD2.copy(_w1sX).sub(_w1sZ).normalize();   /* + the two diagonals: a corner cannot slip between the side tests */
  for (let it = 0; it < 3; it++) for (const [A, O, L] of [[_w1sX, _w1sZ, 1], [_w1sZ, _w1sX, 1], [D1, D2, 0], [D2, D1, 0]]) for (const s of [1, -1]) { let pen = 0;
    for (const h of [STEP + .1, 1.2]) for (const t of L ? [-.26, 0, .26] : [0]) { _w1sP.copy(P.pos).addScaledVector(_w1sU, h).addScaledVector(O, t); if (so(_w1sP)) continue;   /* (her centre line in rock: the floor lifts her) */
      const rh = L ? HALF : HALF * 1.41; _w1sQ.copy(_w1sP).addScaledVector(A, s * rh); if (!so(_w1sQ)) continue; let lo = 0, hi = rh; for (let q = 0; q < 6; q++) { const m = (lo + hi) / 2; if (so(_w1sS.copy(_w1sP).addScaledVector(A, s * m))) hi = m; else lo = m; }
      pen = Math.max(pen, rh - hi); }
    if (pen > 0) { P.pos.addScaledVector(A, -s * (pen + .003)); const vn = P.vel.dot(A) * s; if (vn > 0) P.vel.addScaledVector(A, -s * vn); W1SV.pushN = (W1SV.pushN || 0) + 1; } } }

// ---- per frame: the core turns, its light runs; touching it = the sphere's beat (w1sLight: secEmit nodeLit + secBeat); the regrow switch
function w1svTick(dt) { const K = W1SV.core, I = W1SV.I; if (!K || !I) return; const t = clock;
  for (const r of K.rings) r.g.rotateOnAxis(r.ax, r.w * dt * (I.lit ? 2.5 : 1)); K.heart.rotation.y = t * .6; K.heart.position.y = Math.sin(t * 1.3) * .08; K.shell.rotation.set(t * .21, t * .33, 0);
  K.shell.visible = !I.lit; K.heart.scale.setScalar(I.lit ? 1.15 + .05 * Math.sin(t * 5) : 1);
  if (VOX && VOX.w1s) VOX.reg.on = W1SV.regrow !== 'OFF'; }
// ---- the sandbox's test helpers: a ring of blasts round the shell (the craters), her into the tunnel / onto the core
function w1svBlast(n = 6) { const I = W1SV.I; if (!I) return; const R = w1spRng(5); for (let k = 0; k < n; k++) { const d = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(); if (d.angleTo(I.land) < .35) continue;
    const br = I.R < 20 ? 2.4 : 4.5; try { explode(I.c.clone().addScaledVector(d, I.R - .5), br, 1); } catch (e) { voxBlast(I.c.clone().addScaledVector(d, I.R - .5), br); } } }
function w1svPutTunnel(deep) { const I = W1SV.I, P = player; if (!I) return; if (GF.orb && GF.orb.own !== 'world') { orbTake('world', P); orbFlat(true); }
  P.pos.copy(I.c).addScaledVector(I.tunnel, deep ? W1SV.rc + 2.5 : I.R + 1.5); P.vel.set(0, 0, 0); P.grounded = false; P.air = .1; if (typeof camLook !== 'undefined') { camLook.copy(P.pos); camPos.copy(P.pos).addScaledVector(I.tunnel, 4); } }
setTimeout(() => { if (window.JAX) window.JAX.w1sv = { W1SV, build: w1svBuild, top: w1svTop, blast: w1svBlast, tunnel: w1svPutTunnel }; }, 0);
