// ================================================================ WORLD 1, PIECE 3 -- THE SPHERE'S SUB-ASSEMBLIES (docs/WORLD1_KIT.md: parts snapped together).
// THE SKIN GRID (the snap grid of the ball): ONE cube-sphere of stone TILES, equi-angular, W1ST.N tiles a face edge (16: ~3.9 m tiles on the 40 m ball).
// The cube is turned to the piece: its +X face centre = the LANDING, -X = the NODE, +Y = the rule axis A (the poles: no route), so the ROUTE (the great
// circle land -> node) runs round the four side faces' equator, and every vertical grid line is a meridian -- the tiles there line up with her frame's
// yaw rule (12s_w1sphere w1sYaw), so a raised tile's collider stays tight.
// A tile: a flat chamfered top at R + h (the 2 m painted stone; a bevel = the voxel groove), raised tiles (h = 0.5 / 1.0: a terrace step she walks up,
// STEP .55) get skirts down into the ball and an oriented-box collider. A SUB-ASSEMBLY = data: { tiles: [[di, dj, h, variant]], seams: [edge runs],
// props: [[part, du, dv, opt]], movers: [[part, du, dv, opt]] } relative to an anchor tile (face, i, j); w1ssBuild(ctx, SA, anchor) -> { bins, kids, cols }.
// ctx = a BALL: { c (centre), R, X, Y, Z (the cube axes, world) } -- the real ball, or a stand-in under a shelf slot (the sheet).
const W1ST = { N: 16, b: .14 };
const W1SSF = [['X', 'Z', 'Y'], ['-X', '-Z', 'Y'], ['Y', 'X', '-Z'], ['-Y', 'X', 'Z'], ['Z', '-X', 'Y'], ['-Z', 'X', 'Y']];   /* face: [normal, e (i grows), u (j grows)] in cube axes */
function w1ssAx(ctx, k) { const s = k[0] === '-' ? -1 : 1, a = ctx[k.replace('-', '')]; return a.clone().multiplyScalar(s); }
function w1ssFace(ctx, f) { if (!ctx.F) ctx.F = W1SSF.map(([n, e, u]) => ({ n: w1ssAx(ctx, n), e: w1ssAx(ctx, e), u: w1ssAx(ctx, u) })); return ctx.F[f]; }
// the unit direction of a point (i + a, j + b) on face f (equi-angular: equal angles per tile)
function w1ssDir(ctx, f, x, y, out = new THREE.Vector3()) { const F = w1ssFace(ctx, f), N = W1ST.N, s = Math.tan((x / N * 2 - 1) * Math.PI / 4), t = Math.tan((y / N * 2 - 1) * Math.PI / 4);
  return out.copy(F.n).addScaledVector(F.e, s).addScaledVector(F.u, t).normalize(); }
// a tile's frame at (x, y): its position at R + h, quaternion (up = the normal, z = the grid's u direction: the meridian / north)
function w1ssFrame(ctx, f, x, y, h = 0) { const n = w1ssDir(ctx, f, x, y), F = w1ssFace(ctx, f), z = F.u.clone().addScaledVector(n, -F.u.dot(n)).normalize(), xx = new THREE.Vector3().crossVectors(n, z);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, n, z)); return { n, q, p: ctx.c.clone().addScaledVector(n, ctx.R + h), m: new THREE.Matrix4().compose(ctx.c.clone().addScaledVector(n, ctx.R + h), q, new THREE.Vector3(1, 1, 1)) }; }
// ONE TILE's geometry (ball space): top quad (inset by the bevel), 4 bevel quads, + skirts for a raised tile. UVs: metres on the face's own axes (continuous)
function w1ssTile(P, ctx, f, i, j, h, tint, bin = 'stone') { const R = ctx.R, b = W1ST.b, F = w1ssFace(ctx, f), pos = [], uv = [], ins = b / (2 * Math.PI * R / 4 / W1ST.N);
  const P3 = (x, y, r) => ctx.c.clone().addScaledVector(w1ssDir(ctx, f, x, y), r);
  const O = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => P3(x, y, R + h - b)), I = [[i + ins, j + ins], [i + 1 - ins, j + ins], [i + 1 - ins, j + 1 - ins], [i + ins, j + 1 - ins]].map(([x, y]) => P3(x, y, R + h));
  const quad = (a, bb, c, d) => { for (const v of [a, bb, c, a, c, d]) { pos.push(v.x, v.y, v.z); uv.push(v.dot(F.e), v.dot(F.u)); } };
  quad(I[0], I[1], I[2], I[3]); for (let k = 0; k < 4; k++) quad(O[k], O[(k + 1) % 4], I[(k + 1) % 4], I[k]);
  const nTop = pos.length; if (h > .01) { const B = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => P3(x, y, R - 1));   /* skirts 1 m deep: they also wall a sunken recess next door */ for (let k = 0; k < 4; k++) quad(B[k], B[(k + 1) % 4], O[(k + 1) % 4], O[k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.map(v => v * 1), 2));
  // the winding: make the top face outward (flip if its normal points in)
  const a = new THREE.Vector3().fromArray(pos, 0), c1 = new THREE.Vector3().fromArray(pos, 3), c2 = new THREE.Vector3().fromArray(pos, 6), nn = c1.clone().sub(a).cross(c2.clone().sub(a));
  if (nn.dot(a.clone().sub(ctx.c)) < 0) { const p = g.attributes.position.array, u = g.attributes.uv.array; for (let t = 0; t < p.length; t += 9) for (let k = 0; k < 3; k++) { const x = p[t + 3 + k]; p[t + 3 + k] = p[t + 6 + k]; p[t + 6 + k] = x; }
    for (let t = 0; t < u.length; t += 6) for (let k = 0; k < 2; k++) { const x = u[t + 2 + k]; u[t + 2 + k] = u[t + 4 + k]; u[t + 4 + k] = x; } }
  g.computeVertexNormals(); w1spAdd(P, bin, g, tint); if (pos.length > nTop) { const c = g.attributes.color.array, sk = [tint[0] * .62, tint[1] * .58, tint[2] * .7]; for (let v = nTop / 3; v < pos.length / 3; v++) { c[v * 3] = sk[0]; c[v * 3 + 1] = sk[1]; c[v * 3 + 2] = sk[2]; } } }
// a SEAM run along tile edges: a list of grid points [[x, y]...] on face f -> straight pieces corner to corner (a metal channel + the lit core), raised 2 cm
function w1ssSeam(P, ctx, f, pts, bin = 'seam', tint = W1SPC.cyan) { for (let k = 0; k + 1 < pts.length; k++) { const A = ctx.c.clone().addScaledVector(w1ssDir(ctx, f, pts[k][0], pts[k][1]), ctx.R + .01), B = ctx.c.clone().addScaledVector(w1ssDir(ctx, f, pts[k + 1][0], pts[k + 1][1]), ctx.R + .01);
    const mid = A.clone().add(B).multiplyScalar(.5), n = mid.clone().sub(ctx.c).normalize(), z = B.clone().sub(A), L = z.length(); z.normalize(); const x = new THREE.Vector3().crossVectors(n, z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, z));
    const m = new THREE.Matrix4().compose(mid.clone().addScaledVector(n, -.02), q, new THREE.Vector3(1, 1, 1)); const g1 = w1spBox(.8, .08, L + .8, .02); g1.translate(0, 0, 0); w1spAdd(P, 'metal', g1, W1SPC.metalD, m);
    const core = w1spBox(.4, .13, L + .4, .04); const uv = core.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i)); w1spAdd(P, bin, core, bin === 'seam2' ? [1, 1, 1] : tint, m); } }
// ---- THE SUB-ASSEMBLIES (data). Tiles: [di, dj, h, variant] relative to the anchor tile (variant: 'd' darker, 'v' vent, 'x' REMOVED = a recess for a part)
//   props: [part, x, y, opt] in tile units relative to the anchor's corner (0..1 = across the anchor tile), opt.h = the tile height under it, opt.ry = quarter turns
const W1SSA = {
  // SKIN + TERRACES: the stepped voxel ground -- a 2-step terrace (0.5 / 1.0 m: she walks up them), vents, darker tiles, two outcrops
  terrace: { r: 4, tiles: [[-1, -1, .5], [0, -1, .5], [1, -1, .5], [2, -1, .5], [-1, 0, .5], [0, 0, 1], [1, 0, 1], [2, 0, .5], [-1, 1, .5], [0, 1, 1], [1, 1, 1.5], [2, 1, 1], [3, 1, .5], [-1, 2, .5], [0, 2, .5], [1, 2, 1], [2, 2, .5], [1, 3, .5], [3, 0, .5], [-2, -2, 0, 'v'], [3, -2, 0, 'd'], [-3, 2, 0, 'd'], [2, 3, 0, 'v']],
    props: [['outcrop', -2.5, 2.5, { seed: 3 }], ['outcrop', 3.5, 3.5, { seed: 7 }], ['grass', -1.3, -2.4, {}], ['grass', 3.6, -.8, {}], ['bush', -3, -.5, {}]] },
  // THE SEAM CIRCUIT: a run along the tile edges with a turn and a junction hub (the lit core pulses along it)
  circuit: { r: 4, tiles: [[-1, -1, 0, 'd'], [2, 2, 0, 'd']], seams: [[[-4, 0], [0, 0], [0, 3], [4, 3]], [[0, 0], [0, -4]]], props: [['seam', 0, 0, { v: 'junction', hub: 1 }], ['grass', 2.4, 1.2, {}], ['grass', -2.5, -2.3, {}]] },
  // THE PORT BAY: a 3 x 3 recess (tiles removed), the port collar set in it, a stepped octagonal ring of raised tiles round it, seams feeding it
  port: { r: 4, tiles: [[-1, -1, 0, 'x'], [0, -1, 0, 'x'], [1, -1, 0, 'x'], [-1, 0, 0, 'x'], [0, 0, 0, 'x'], [1, 0, 0, 'x'], [-1, 1, 0, 'x'], [0, 1, 0, 'x'], [1, 1, 0, 'x'],
      [-2, -1, .5], [-2, 0, .5], [-2, 1, .5], [2, -1, .5], [2, 0, .5], [2, 1, .5], [-1, -2, .5], [0, -2, .5], [1, -2, .5], [-1, 2, .5], [0, 2, .5], [1, 2, .5]],
    seams: [[[-4, .5], [-2, .5]], [[3, .5], [5, .5]]], props: [['port', .5, .5, { r: 5.4, sink: -.75 }]] },
  // THE TOWN BLOCK: a little plaza -- a house, a tower (a vine down its side), trees, a bush, grass, a raised planter
  town: { r: 4, tiles: [[-2, 1, .5], [-1, 1, .5], [-2, 2, .5, 'd'], [2, -2, 0, 'd']], props: [['house', -1.2, -1.1, { w: 6, d: 5, h: 4.2 }], ['tower', 2.5, 2.2, { w: 3.6, h: 8 }], ['tree', -1.5, 2, { seed: 9, h: .5 }], ['tree', 2.8, -1.6, { seed: 4, s: .85 }],
      ['bush', .6, 2.9, {}], ['grass', 1, .5, {}], ['grass', -3.2, .2, {}], ['vine', 1.98, 2.2, { at: 7.6 }]] },
  // THE NODE PLAZA: the node, a ring of raised tiles (a dais she steps onto), four seams that run into it (its own seam colour: cyan dark, pink when lit)
  node: { r: 4, tiles: [[0, 0, .5], [-1, 0, .5], [0, -1, .5], [-1, -1, .5]], seams2: [[[-4, 0], [-1, 0]], [[1, 0], [4, 0]], [[0, -4], [0, -1]], [[0, 1], [0, 4]]], props: [['node', 0, 0, { h: .5, node: 1 }]] },
  // THE UNDERSIDE MACHINERY: a turret pod, a drone dock, a gear pod, vents, an outcrop (the construct's machines under the ball)
  under: { r: 4, tiles: [[-2, -2, 0, 'v'], [1, 1, 0, 'v'], [2, -2, 0, 'd'], [-2, 2, .5]], props: [['turret', -1.5, 1.5, { mover: 1 }], ['dock', 2, 2.5, { mover: 1 }], ['gear', 1.5, -1.5, { mover: 1 }], ['outcrop', -2.5, -1, { seed: 11 }]] } };
// ---- BUILD a sub-assembly on a ball at an anchor (face f, tile i0, j0): its tiles (+ the plain tiles round it out to radius r), seams, static props merged; movers +
//      node / port as child parts (their own meshes: they animate). Returns { P (merged bins), kids: [{ S, m }], cols: [{ p, q, hx, hy, hz }] }
function w1ssBuild(ctx, SA, f, i0, j0, o = {}) { const P = w1spNew(), kids = [], cols = [], over = new Map(), R = w1spRng((f + 1) * 977 + i0 * 31 + j0 * 7);
  for (const t of SA.tiles || []) over.set(t[0] + ',' + t[1], t);
  const r = o.r ?? SA.r ?? 4;
  for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) { const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= W1ST.N || j >= W1ST.N) continue; const t = over.get(di + ',' + dj), h = t ? t[2] : 0, v = t ? t[3] : null;
    if (v === 'x') { w1ssTile(P, ctx, f, i, j, -.75, W1SPC.metalD, 'metal'); continue; }   /* a RECESS: a sunken metal floor (a part sits in it) */ const tone = R(), tint = v === 'd' || tone < .25 ? W1SPC.stoneD : tone > .85 ? [1.08, 1.04, 1.12] : W1SPC.stone; w1ssTile(P, ctx, f, i, j, h, tint);
    if (v === 'v') { const F = w1ssFrame(ctx, f, i + .5, j + .5, h); const V = w1spPart('tile', { v: 'vent' }); for (const k of ['metal', 'glow']) for (const g of V.bins[k]) { const gg = g.clone(); gg.applyMatrix4(new THREE.Matrix4().makeTranslation(0, -.62, 0)); gg.applyMatrix4(F.m); P.bins[k].push(gg); } }
    if (h > .01) { const F = w1ssFrame(ctx, f, i + .5, j + .5, 0), w = 2 * Math.PI * ctx.R / 4 / W1ST.N; cols.push({ p: F.p.clone().addScaledVector(F.n, (h - .3) / 2 - .15), q: F.q.clone(), hx: w / 2, hy: (h + .3) / 2, hz: w / 2 }); } }
  for (const run of SA.seams || []) w1ssSeam(P, ctx, f, run.map(([x, y]) => [i0 + x, j0 + y]), o.seamBin || 'seam');
  for (const run of SA.seams2 || []) w1ssSeam(P, ctx, f, run.map(([x, y]) => [i0 + x, j0 + y]), 'seam2');
  for (const [kind, x, y, op] of SA.props || []) { const hh = op.h || (over.get(Math.floor(x) + ',' + Math.floor(y)) || [0, 0, 0])[2] || 0, F = w1ssFrame(ctx, f, i0 + x, j0 + y, hh + (op.sink || 0));
    const m = F.m.clone().multiply(new THREE.Matrix4().makeRotationY((op.ry || 0) * Math.PI / 2)); if (op.at) m.multiply(new THREE.Matrix4().makeTranslation(0, op.at, 0));
    const part = w1spPart(kind, op);
    if (op.mover || op.node || kind === 'port' || part.anim.length) { if (o.raw) { kids.push({ P: part, m, kind }); continue; } const S = w1spMesh(part, {}); S.g.matrixAutoUpdate = false; S.g.matrix.copy(m); kids.push({ S, m, kind }); continue; }   /* o.raw: the part itself (the finished ball instances its movers) */
    for (const k of Object.keys(part.bins)) for (const g of part.bins[k]) { const gg = g.clone(); gg.applyMatrix4(m); P.bins[k].push(gg); }
    if (kind === 'house' || kind === 'tower' || kind === 'outcrop') { const bx = kind === 'house' ? [op.w || 5, op.h || 4.2, op.d || 4.4] : kind === 'tower' ? [op.w || 3.6, op.h || 8, op.w || 3.6] : [3.2, 2.7, 3.2]; cols.push({ p: new THREE.Vector3(0, bx[1] / 2, 0).applyMatrix4(m), q: F.q.clone(), hx: bx[0] / 2, hy: bx[1] / 2, hz: bx[2] / 2 }); } }
  return { P, kids, cols }; }
// a sub-assembly -> a Group (the merged bins: one mesh per family; the kids: their own groups). Stat: draws / tris (kids included)
function w1ssMesh(B) { const S = w1spMesh(B.P), stat = { draws: S.stat.draws, tris: S.stat.tris }; for (const K of B.kids) { S.g.add(K.S.g); stat.draws += K.S.stat.draws; stat.tris += K.S.stat.tris; }
  return { g: S.g, stat, tick: (t, dt) => { for (const K of B.kids) K.S.tick(t, dt); if (B.seam2) {} }, kids: B.kids, cols: B.cols }; }
// ---- THE SUB-ASSEMBLY SHEET: ?sb=w1sphere&sheet=2 -- each sub-assembly on a patch of the real 40 m ball (a stand-in centre 40 m under its slot), in a row
const W1SS_SHELF = ['terrace', 'circuit', 'port', 'town', 'node', 'under'];
function w1ssSheet(at) { const root = new THREE.Group(); scene.add(root); const items = [], R = 40, N = W1ST.N, p0 = renderer.info.programs ? renderer.info.programs.length : 0;
  W1SS_SHELF.forEach((k, n) => { const slot = at.clone().add(new THREE.Vector3(0, 0, n * 46)), ctx = { c: slot.clone().add(new THREE.Vector3(0, -R, 0)), R, X: new THREE.Vector3(0, 1, 0), Y: new THREE.Vector3(0, 0, 1), Z: new THREE.Vector3(1, 0, 0) };
    const B = w1ssBuild(ctx, W1SSA[k], 0, N / 2, N / 2), M = w1ssMesh(B); M.kind = k; M.slot = slot; M.ctx = ctx; root.add(M.g); items.push(M); });
  // a deck to stand on, under the first patch
  STATIC.push({ min: at.clone().add(new THREE.Vector3(-3, -.4, -3)), max: at.clone().add(new THREE.Vector3(3, .02, 3)), m: null });
  try { warmObj(root); } catch (e) {}
  W1SP.sheet = { root, items: items.map(I => Object.assign(I, { st: { lit: false } })), at: at.clone(), progLive: (renderer.info.programs ? renderer.info.programs.length : 0) - p0, sub: true }; return W1SP.sheet; }
// the node plaza's seams follow the node: cyan dark -> pink lit (one material colour, the same program)
function w1ssTick(dt) { const M = W1SP.mats; if (!M || !W1SP.sheet || !W1SP.sheet.sub) return; let k = 0; for (const I of W1SP.sheet.items) for (const K of I.kids) if (K.kind === 'node') k = Math.max(k, K.S.st.litK);
  M.seam2.color.setRGB(.45 + (2.5 - .45) * k, 2.1 + (.55 - 2.1) * k, 2.6 + (1.7 - 2.6) * k); }
setTimeout(() => { if (window.JAX) window.JAX.w1ss = { W1ST, W1SSA, build: w1ssBuild, mesh: w1ssMesh, sheet: w1ssSheet }; }, 0);
