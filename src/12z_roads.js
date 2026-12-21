// ---------------------------------------------------------------- THE ROAD KIT, piece 1: the SPLINE ROAD (Colin, Dec 21: "a road kit for fun driving and skating";
// his reference images/reference/roads/racetrack_01: sweeping curves, hairpins, banked corners, chicanes, red / white kerbs, runoff, an overpass, elevation).
//   A ROAD = control points [x, z, y, bank deg, half-width?] (local to the kit's origin) -> a centripetal Catmull-Rom through x / y / z / bank / width, resampled
//   every RDK.ds m. Each sample keeps its centre, its tangent, its BANK SLOPE g (the camber: the surface at lateral u is y + u * g) and its half-width.
//   The bank's SIGN comes from the curve: the outside of a turn is raised (full bank at a radius <= RDK.bankR), so a point just says how much a corner banks.
//   THE CROSS-SECTION (one row of columns per sample, its quads unshared along the road so colours step crisply): asphalt, a white edge line, a dashed centre
//   line (two lanes), the KERBS (pink / white rumble blocks, a 4 cm lip), then an APRON that drops 40 cm into the ground -- the ground meets it, no gap.
//   THE GROUND (one heightfield, RDK.gs m grid, vertex coloured): rolling hills far off; near the road it is PULLED to the road's edge height (a gravel runoff band,
//   then an embankment / cutting at most 1 : RDK.slope back to the hills), and sunk under the road: the road's edges blend in, no cliffs.
//   COLLISION: rdGroundAt (called from 03_fx groundUnder / groundUnderFx) = the road's exact surface (camber, kerb lip, apron) from a spatial hash of its segments,
//   else the ground's triangles (the same split as the mesh). Cars' wheels + her skates ride the banking. rdSurf(x, z): null = tarmac, 'dirt' = off the road
//   (the runoff + the grass), undefined = not the kit's ground (for the drive part's drvSurf: wet / dirt grip, skids, roost).
//   DRAWS: the road (1), its neon edge strips (1, the bike's glow material), the ground (1): no new programs (MeshStandard vertex colours = BKM.body's program).
//   SANDBOX ?sb=roads (DEV PLACES: ROAD KIT): a demo loop high over the city -- a crest on the start straight, a long banked sweeper, a dip, a chicane, a banked
//   corner -- in her time of day (the game's DREAM night by default), the truck + the bike at the start. Perf VEHICLES/ROADS: ROAD KIT ON / OFF, BANK x, the readout. Debug: JAX.roads.
var RD = { sb: /[?&]sb=roads\b/.test(location.search), on: false, built: false, roads: [], hash: null, terr: null, O: null, G: null, err: 0, buildMs: 0, draws: 0, tris: 0, q: 0, qMs: 0,
  bankK: (() => { try { const v = parseFloat(localStorage.getItem('jax.rdbank')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })() };
const RDK = { ds: 1.5, hw: 5, kw: 1.2, lip: .15, kh: .04, apron: 1.6, drop: .44, bankR: 45, verge: 4, slope: 2.5, blendMin: 8, blendMax: 36, gs: 2, cell: 8,
  C: { asph: 0x57516a, asph2: 0x4a4560, line: 0xf2eeff, kerbA: 0xff2f8a, kerbB: 0xf4f0ff, apron: 0x6a6276, gravel: 0x6e6676, grass: 0x2c4a3e, grass2: 0x3a5440, glow: 0xa05cff } };
if (RD.sb) { try { TRK.on = true; } catch (e) {} try { BIKE.city = true; } catch (e) {} }   /* the vehicles come along (05mt / 05m read these at run time) */

// ---- THE SPLINE: centripetal Catmull-Rom over [x, y, z, bank, hw], knots from the position; resampled by arc length
function rdSpline(pts, closed, ds) { const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))], dense = [];
  const span = closed ? n : n - 1;
  for (let i = 0; i < span; i++) { const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), d = (a, b) => Math.max(1e-3, Math.pow(Math.hypot(b[0] - a[0], b[2] - a[2], b[1] - a[1]), .5));
    const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), steps = Math.max(8, Math.ceil(Math.hypot(p2[0] - p1[0], p2[2] - p1[2]) / .5));
    for (let s = 0; s < steps; s++) { const t = t1 + (t2 - t1) * s / steps, o = [];
      for (let c = 0; c < 5; c++) { const A1 = (t1 - t) / (t1 - t0) * p0[c] + (t - t0) / (t1 - t0) * p1[c], A2 = (t2 - t) / (t2 - t1) * p1[c] + (t - t1) / (t2 - t1) * p2[c], A3 = (t3 - t) / (t3 - t2) * p2[c] + (t - t2) / (t3 - t2) * p3[c];
        const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; o.push((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2); }
      dense.push(o); } }
  dense.push(closed ? dense[0].slice() : P(n - 1).slice());
  const L = [0]; for (let i = 1; i < dense.length; i++) L.push(L[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1], dense[i][2] - dense[i - 1][2]));
  const tot = L[L.length - 1], N = Math.max(2, Math.round(tot / ds)), out = []; let j = 0;
  for (let k = 0; k < (closed ? N : N + 1); k++) { const s = tot * k / N; while (j < L.length - 2 && L[j + 1] < s) j++; const f = (s - L[j]) / Math.max(1e-6, L[j + 1] - L[j]), a = dense[j], b = dense[j + 1];
    out.push(a.map((v, c) => v + (b[c] - v) * f)); }
  return { s: out, len: tot }; }

// ---- A ROAD from points (local to O): samples X Y Z, the tangent TX TZ, the bank slope G, the half-width W; closed = a loop
function rdRoad(pts, o = {}) { const O = RD.O, closed = o.closed !== false, sp = rdSpline(pts.map(p => [p[0], p[2] || 0, p[1], p[3] || 0, p[4] || RDK.hw]), closed, RDK.ds), S = sp.s, n = S.length;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), TX = new Float32Array(n), TZ = new Float32Array(n), G = new Float32Array(n), W = new Float32Array(n), H = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = O.x + S[i][0]; Y[i] = O.y + S[i][1]; Z[i] = O.z + S[i][2]; W[i] = S[i][4]; }
  const at = i => closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i));
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; H[i] = Math.atan2(TX[i], TZ[i]); }
  /* the camber: the heading's turn rate (smoothed over ~+-12 m) signs + scales each point's bank (outside up) */
  const kap = new Float32Array(n); for (let i = 0; i < n; i++) { let d = H[at(i + 1)] - H[at(i - 1)]; d = Math.atan2(Math.sin(d), Math.cos(d)); kap[i] = d / (2 * RDK.ds); }
  const R = Math.round(12 / RDK.ds); for (let i = 0; i < n; i++) { let k = 0, c = 0; for (let j = -R; j <= R; j++) { const q = closed ? at(i + j) : i + j; if (q < 0 || q >= n) continue; const wt = 1 - Math.abs(j) / (R + 1); k += kap[q] * wt; c += wt; }
    G[i] = Math.max(-1, Math.min(1, (k / c) * RDK.bankR)) * Math.tan(S[i][3] * RD.bankK * Math.PI / 180); }
  const r = { X, Y, Z, TX, TZ, G, W, n, closed, len: sp.len, segs: closed ? n : n - 1, E: i => W[i] + RDK.kw + RDK.apron };
  RD.roads.push(r); return r; }
/* the surface's rise above the road's camber plane at |u| (the kerb lip, the apron's drop) */
function rdProf(au, w) { if (au <= w) return 0; if (au <= w + RDK.lip) return RDK.kh * (au - w) / RDK.lip; if (au <= w + RDK.kw) return RDK.kh; return RDK.kh - RDK.drop * Math.min(1, (au - w - RDK.kw) / RDK.apron); }

// ---- THE MESHES: the road (one row of columns per sample, quads unshared along it) + the neon edge strips
function rdRoadGeo(r) { const C = RDK.C, pos = [], col = [], idx = [], c = new THREE.Color(), push = (x, y, z, hex, k) => { c.setHex(hex); pos.push(x, y, z); col.push(c.r * k, c.g * k, c.b * k); return pos.length / 3 - 1; };
  const gp = [], gc = [], gi = [], gpush = (x, y, z) => { c.setHex(C.glow); gp.push(x, y, z); gc.push(c.r, c.g, c.b); return gp.length / 3 - 1; };
  for (let i = 0; i < r.segs; i++) { const a = i, b = (i + 1) % r.n, wa = r.W[a], wb = r.W[b];
    const cols = w => [-(w + RDK.kw + RDK.apron), -(w + RDK.kw), -(w + RDK.lip), -w, -(w - .2), -(w - .35), -.08, .08, w - .35, w - .2, w, w + RDK.lip, w + RDK.kw, w + RDK.kw + RDK.apron];
    const UA = cols(wa), UB = cols(wb), dash = (i >> 1) % 2 === 0, kerb = (i % 2) ? C.kerbB : C.kerbA, n1 = Math.sin(i * 12.9898) * 43758.5453, k = .92 + (n1 - Math.floor(n1)) * .14;
    const band = j => j === 0 || j === 12 ? [C.apron, 1] : j === 1 || j === 2 || j === 10 || j === 11 ? [kerb, 1] : j === 4 || j === 8 ? [C.line, 1] : j === 6 ? (dash ? [C.line, 1] : [C.asph, k]) : [C.asph, k];
    const vt = (s, u, w) => { const nx = -r.TZ[s], nz = r.TX[s]; return [r.X[s] + nx * u, r.Y[s] + u * r.G[s] + rdProf(Math.abs(u), w), r.Z[s] + nz * u]; };
    for (let j = 0; j < 13; j++) { const [hex, kk] = band(j), p0 = vt(a, UA[j], wa), p1 = vt(a, UA[j + 1], wa), p2 = vt(b, UB[j + 1], wb), p3 = vt(b, UB[j], wb);
      const i0 = push(...p0, hex, kk), i1 = push(...p1, hex, kk), i2 = push(...p2, hex, kk), i3 = push(...p3, hex, kk); idx.push(i0, i1, i2, i0, i2, i3); }
    /* the neon edge strips: a 6 cm rail just outside each kerb (its top + its outer face) */
    for (const sd of [-1, 1]) { const ua = sd * (wa + RDK.kw + .02), ua2 = sd * (wa + RDK.kw + .12), ub = sd * (wb + RDK.kw + .02), ub2 = sd * (wb + RDK.kw + .12), hA = .07;
      const P = (s, u, w, dy) => { const v = vt(s, u, w); v[1] = r.Y[s] + u * r.G[s] + RDK.kh + dy; return v; };
      const t0 = gpush(...P(a, ua, wa, hA)), t1 = gpush(...P(a, ua2, wa, hA)), t2 = gpush(...P(b, ub2, wb, hA)), t3 = gpush(...P(b, ub, wb, hA));
      const f0 = gpush(...P(a, ua2, wa, -.3)), f1 = gpush(...P(b, ub2, wb, -.3));
      if (sd < 0) gi.push(t0, t2, t1, t0, t3, t2, t1, t2, f1, t1, f1, f0); else gi.push(t0, t1, t2, t0, t2, t3, t1, f1, t2, t1, f0, f1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); h.setIndex(gi);
  return [g, h]; }

// ---- THE SPATIAL HASH: every segment in the RDK.cell m cells its footprint (+ the apron) touches
function rdHash() { const M = new Map(), c = RDK.cell; RD.roads.forEach((r, ri) => { for (let i = 0; i < r.segs; i++) { const b = (i + 1) % r.n, e = Math.max(r.E(i), r.E(b)) + .5;
    const x0 = Math.floor((Math.min(r.X[i], r.X[b]) - e) / c), x1 = Math.floor((Math.max(r.X[i], r.X[b]) + e) / c), z0 = Math.floor((Math.min(r.Z[i], r.Z[b]) - e) / c), z1 = Math.floor((Math.max(r.Z[i], r.Z[b]) + e) / c);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const K = x * 73856093 ^ z * 19349663; let L = M.get(K); if (!L) M.set(K, L = []); L.push(ri, i); } } }); RD.hash = M; }
/* the road surface under (x, z): the highest one at or below y + .3 (an overpass over a road: the right deck); out = { h, u, w, ri, i, t } or null */
const _rdHit = { h: 0, u: 0, w: 0, ri: 0, i: 0, t: 0 };
function rdRoadAt(x, z, y, out = _rdHit) { if (!RD.hash) return null; const L = RD.hash.get(Math.floor(x / RDK.cell) * 73856093 ^ Math.floor(z / RDK.cell) * 19349663); if (!L) return null;
  let best = -1e9, got = false; const lim = y + .3;
  for (let q = 0; q < L.length; q += 2) { const r = RD.roads[L[q]], i = L[q + 1], b = (i + 1) % r.n, sx = r.X[b] - r.X[i], sz = r.Z[b] - r.Z[i], l2 = sx * sx + sz * sz || 1;
    /* t: where (x, z) sits on the lateral line through the INTERPOLATED frame (c(t) = A + S t, tangent T0 + dT t): (p - c(t)) . T(t) = 0, a quadratic --
       the mesh's rows lie on those lines, and on a curve's outside the fanned normals cover the wedge between two segments */
    const px = x - r.X[i], pz = z - r.Z[i], dtx = r.TX[b] - r.TX[i], dtz = r.TZ[b] - r.TZ[i], qa = -(sx * dtx + sz * dtz), qb = px * dtx + pz * dtz - (sx * r.TX[i] + sz * r.TZ[i]), qc = px * r.TX[i] + pz * r.TZ[i];
    let t; if (Math.abs(qa) < 1e-9) t = -qc / qb; else { const D = qb * qb - 4 * qa * qc; if (D < 0) continue; const sq = Math.sqrt(D), t1 = (-qb + sq) / (2 * qa), t2 = (-qb - sq) / (2 * qa); t = t1 >= -1e-3 && t1 <= 1.001 ? t1 : t2; }
    if (!(t >= -1e-3 && t <= 1.001)) continue; void l2;
    const nx = -(r.TZ[i] + dtz * t), nz = r.TX[i] + dtx * t, nl = Math.hypot(nx, nz) || 1, cx = r.X[i] + sx * t, cz = r.Z[i] + sz * t, u = ((x - cx) * nx + (z - cz) * nz) / nl;
    const w = r.W[i] + (r.W[b] - r.W[i]) * t, au = Math.abs(u); if (au > w + RDK.kw + RDK.apron) continue;
    const h = r.Y[i] + (r.Y[b] - r.Y[i]) * t + u * (r.G[i] + (r.G[b] - r.G[i]) * t) + rdProf(au, w); if (h > lim || h <= best) continue;
    best = h; got = true; out.h = h; out.u = u; out.w = w; out.ri = L[q]; out.i = i; out.t = t; }
  return got ? out : null; }

// ---- THE GROUND: a heightfield over the roads' box + a margin; every node takes the nearest road's pull (rasterised per segment)
function rdTerrain() { const M = 46, gs = RDK.gs, O = RD.O; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const r of RD.roads) for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.X[i]); x1 = Math.max(x1, r.X[i]); z0 = Math.min(z0, r.Z[i]); z1 = Math.max(z1, r.Z[i]); }
  x0 -= M; x1 += M; z0 -= M; z1 += M; const nx = Math.ceil((x1 - x0) / gs) + 1, nz = Math.ceil((z1 - z0) / gs) + 1, N = nx * nz;
  const nat = (x, z) => O.y + 1.3 * Math.sin((x - O.x) * .031 + 1.3) * Math.cos((z - O.z) * .027) + .6 * Math.sin((x - O.x) * .07 + (z - O.z) * .05) - .4;
  const Hh = new Float32Array(N), D = new Float32Array(N).fill(1e9), EH = new Float32Array(N), US = new Float32Array(N);
  for (const r of RD.roads) for (let i = 0; i < r.segs; i++) { const b = (i + 1) % r.n, E = r.E(i), rad = E + RDK.verge + RDK.blendMax + 2, sx = r.X[b] - r.X[i], sz = r.Z[b] - r.Z[i], l2 = sx * sx + sz * sz || 1;
    const ia = Math.max(0, Math.floor((Math.min(r.X[i], r.X[b]) - rad - x0) / gs)), ib = Math.min(nx - 1, Math.ceil((Math.max(r.X[i], r.X[b]) + rad - x0) / gs));
    const ka = Math.max(0, Math.floor((Math.min(r.Z[i], r.Z[b]) - rad - z0) / gs)), kb = Math.min(nz - 1, Math.ceil((Math.max(r.Z[i], r.Z[b]) + rad - z0) / gs));
    for (let k = ka; k <= kb; k++) for (let j = ia; j <= ib; j++) { const x = x0 + j * gs, z = z0 + k * gs; let t = ((x - r.X[i]) * sx + (z - r.Z[i]) * sz) / l2; t = Math.max(0, Math.min(1, t));
      const cx = r.X[i] + sx * t, cz = r.Z[i] + sz * t, d = Math.hypot(x - cx, z - cz), id = k * nx + j; if (d >= D[id]) continue;
      const nxx = -r.TZ[i], nzz = r.TX[i], u = (x - cx) * nxx + (z - cz) * nzz, sd = u < 0 ? -1 : 1, y = r.Y[i] + (r.Y[b] - r.Y[i]) * t, g = r.G[i] + (r.G[b] - r.G[i]) * t;
      const kE = r.W[i] + RDK.kw; D[id] = d; US[id] = kE; Hh[id] = y + u * g;   /* under the road: its camber plane here */
      EH[id] = y + sd * Math.min(Math.max(Math.abs(u), kE), kE + RDK.apron + RDK.verge) * g; /* the runoff: the camber carried out, held flat past the runoff band */ } }
  /* the height: under the road = 50 cm below its camber plane; the runoff band = 15 cm below the plane carried out; then a smooth embankment / cutting to the hills */
  const C = RDK.C, col = new Float32Array(N * 3), cc = new THREE.Color(), cg = new THREE.Color(), cv = new THREE.Color();
  for (let k = 0; k < nz; k++) for (let j = 0; j < nx; j++) { const id = k * nx + j, x = x0 + j * gs, z = z0 + k * gs, n0 = nat(x, z), d = D[id], kE = US[id]; let h = n0, gr = 0;
    if (d < 1e8) { const plane = Hh[id], eh = EH[id] - .15;
      if (d <= kE - .5) h = plane - .5; else if (d <= kE) h = plane - .5 + .35 * (d - (kE - .5)) / .5;
      else if (d <= kE + RDK.apron + RDK.verge) h = eh;
      else { const bw = Math.max(RDK.blendMin, Math.min(RDK.blendMax, Math.abs(eh - n0) * RDK.slope * 1.5))   /* (smoothstep's steepest is 1.5x its mean: x 1.5 keeps it to 1 : slope) */, f = Math.min(1, (d - kE - RDK.apron - RDK.verge) / bw), s = f * f * (3 - 2 * f); h = eh + (n0 - eh) * s; }
      gr = d <= kE + RDK.apron + RDK.verge ? 1 : Math.max(0, 1 - (d - kE - RDK.apron - RDK.verge) / 3); }
    if (j === 0 || k === 0 || j === nx - 1 || k === nz - 1) h = n0 - 30;   /* the plateau's rim: a drop (she resets if she falls) */
    Hh[id] = h; const nn = Math.sin(j * 12.9898 + k * 78.233) * 43758.5453, r1 = nn - Math.floor(nn), m = .8 + r1 * .35, patch = .5 + .5 * Math.sin(x * .09) * Math.cos(z * .11);
    cg.setHex(C.grass).lerp(cv.setHex(C.grass2), patch); cc.setHex(C.gravel); cg.lerp(cc, gr); col[id * 3] = cg.r * m; col[id * 3 + 1] = cg.g * m; col[id * 3 + 2] = cg.b * m; }
  const pos = new Float32Array(N * 3); for (let k = 0; k < nz; k++) for (let j = 0; j < nx; j++) { const id = k * nx + j; pos[id * 3] = x0 + j * gs; pos[id * 3 + 1] = Hh[id]; pos[id * 3 + 2] = z0 + k * gs; }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let q = 0;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < nx - 1; j++) { const a = k * nx + j, b = a + 1, c2 = a + nx, d2 = c2 + 1; idx[q++] = a; idx[q++] = c2; idx[q++] = b; idx[q++] = b; idx[q++] = c2; idx[q++] = d2; }   /* the split: a-b-c / b-d-c (rdTerrAt uses the same) */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  RD.terr = { x0, z0, nx, nz, gs, H: Hh, D, kE: US }; return g; }
/* the ground's height at (x, z): the mesh's own triangle; -1e9 off the plateau */
function rdTerrAt(x, z) { const T = RD.terr; if (!T) return -1e9; const fx = (x - T.x0) / T.gs, fz = (z - T.z0) / T.gs, j = Math.floor(fx), k = Math.floor(fz);
  if (j < 0 || k < 0 || j >= T.nx - 1 || k >= T.nz - 1) return -1e9; const u = fx - j, v = fz - k, a = k * T.nx + j, H = T.H;
  return u + v <= 1 ? H[a] + (H[a + 1] - H[a]) * u + (H[a + T.nx] - H[a]) * v : H[a + T.nx + 1] + (H[a + T.nx] - H[a + T.nx + 1]) * (1 - u) + (H[a + 1] - H[a + T.nx + 1]) * (1 - v); }

// ---- THE HOOKS: groundUnder (03_fx) + the drive part's surfaces
function rdGroundAt(x, z, y) { if (!RD || !RD.on) return -1e9; const t0 = performance.now(); RD.q++; let top = -1e9; const r = rdRoadAt(x, z, y); if (r) top = r.h;
  const g = rdTerrAt(x, z); if (g <= y + .3 && g > top) top = g; RD.qMs += performance.now() - t0; return top; }
function rdSurf(x, z) { if (!RD || !RD.on || !RD.terr) return undefined; const r = rdRoadAt(x, z, 1e6); if (r && Math.abs(r.u) <= r.w + RDK.kw) return null; return rdTerrAt(x, z) > -1e8 ? 'dirt' : undefined; }

// ---- THE SANDBOX'S DEMO LOOP (piece 1): [x, z, y, bank deg]: a crest on the start straight, the long banked north sweeper, a dip down the east side, a chicane
//      along the south, a banked corner back onto the straight
const RDDEMO = [[0, -95, 0, 0], [0, -40, 3.5, 0], [0, 10, 0, 0], [6, 55, .5, 12], [38, 98, 2.5, 14], [92, 112, 3.5, 14], [138, 88, 3, 14], [158, 35, .5, 6], [158, -20, -2.8, 0],
  [150, -75, 0, 8], [125, -108, .5, 10], [100, -112, .5, 4], [84, -102, .5, 4], [68, -114, .5, 4], [50, -104, .5, 4], [28, -122, 0, 10], [6, -118, 0, 10]];
function rdBuild() { RD.built = true; const t0 = performance.now(); ENEMY.on = false; try { enemyHide(); } catch (e) {}   /* (her own time of day: the game's DREAM night by default) */
  const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 140; RD.O = new THREE.Vector3(P.pos.x, Y, P.pos.z); RD.roads.length = 0;
  rdRoad(RDDEMO, { closed: true }); rdHash();
  const G = new THREE.Group(); G.name = 'road kit'; G.userData.noLook = true; RD.mat = RD.mat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .12 });
  for (const r of RD.roads) { const [g, h] = rdRoadGeo(r), m = new THREE.Mesh(g, RD.mat), mg = new THREE.Mesh(h, BKM.glow); m.receiveShadow = true; m.name = 'road ribbon'; mg.name = 'road neon edge'; G.add(m, mg); }
  RD.on = true; const tg = rdTerrain(), tm = new THREE.Mesh(tg, RD.mat); tm.receiveShadow = true; tm.name = 'road ground'; G.add(tm);
  scene.add(G); RD.G = G; RD.draws = G.children.length; RD.tris = 0; G.traverse(o => { if (o.geometry) RD.tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const r = RD.roads[0], s0 = 4; RD.home = new THREE.Vector3(r.X[s0], r.Y[s0] + .3, r.Z[s0]); RD.homeYaw = Math.atan2(r.TX[s0], r.TZ[s0]);
  P.pos.copy(RD.home); P.vel.set(0, 0, 0); P.yaw = RD.homeYaw; try { camYaw = RD.homeYaw; } catch (e) {} P.safe = P.pos.clone(); P.grounded = true; rdPark();
  RD.buildMs = Math.round(performance.now() - t0); try { for (const o of G.children) if (typeof pickWarm === 'function') pickWarm(o); } catch (e) {}
  try { lootToast('ROAD KIT: A BANKED LOOP -- TRUCK + BIKE AT THE START, SHIFT / LB = HANDBRAKE', 0xc79bff); } catch (e) {} }
/* the truck + the bike on the start straight (and back there if one falls off) */
function rdSpot(i, u) { const r = RD.roads[0], nx = -r.TZ[i], nz = r.TX[i]; return new THREE.Vector3(r.X[i] + nx * u, r.Y[i] + u * r.G[i], r.Z[i] + nz * u); }
function rdParkTruck() { try { if (typeof TRK !== 'undefined' && TRK.on) { if (!TRK.root) tkModel(); TRK.root.visible = true; tkPlace(rdSpot(10, -2.6), RD.homeYaw); } } catch (e) { console.warn('roads truck', e); } }
function rdParkBike() { try { const B = typeof BIKE !== 'undefined' ? BIKE : null; if (B && B.root) { for (const d of B.decoys) { d.root.visible = false; scene.remove(d.root); } B.decoys = []; if (B.ride) bikeOff(false); B.pos.copy(rdSpot(10, 2.6)); B.yaw = B.camYaw = RD.homeYaw; B.v.set(0, 0, 0); B.speed = 0; B.air = false; B.camSnap = true; } } catch (e) { console.warn('roads bike', e); } }
function rdPark() { if (!RD.roads.length) return; rdParkTruck(); rdParkBike(); }
function rdKeep() { const P = player, lo = RD.O.y - 25;   /* whoever fell off the plateau goes back to the start (only that one) */
  if (P.pos.y < lo && !(typeof drvRiding === 'function' && drvRiding())) { P.pos.copy(RD.home); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); }
  if (typeof TRK !== 'undefined' && TRK.root && TRK.pos.y < lo) { const rode = TRK.ride; if (rode) tkOff(P, false); rdParkTruck(); if (rode) P.pos.copy(RD.home); RD.falls = (RD.falls || 0) + 1; }
  if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.pos.y < lo) { const rode = BIKE.ride; if (rode) bikeOff(false); rdParkBike(); if (rode) P.pos.copy(RD.home); RD.falls = (RD.falls || 0) + 1; } }
function rdShow(on) { RD.on = on; if (RD.G) RD.G.visible = on; }

update = (up => function (dt) { const r = up.apply(this, arguments);
  try { if (RD.sb && !RD.built && model && !selecting && !document.getElementById('load')) rdBuild(); if (RD.built && RD.on && !selecting) rdKeep(); }
  catch (e) { if (RD.err++ < 3) console.warn('roads', e); } return r; })(update);

setTimeout(() => { if (window.JAX) window.JAX.roads = { RD, RDK, at: (x, z, y = 1e6) => { const r = rdRoadAt(x, z, y); return r ? { ...r } : null; }, ground: rdGroundAt, terr: rdTerrAt, surf: rdSurf, park: rdPark, spot: rdSpot,
    truckAt: (i, u = 0) => { const r = RD.roads[0], p = rdSpot(i, u); tkPlace(p, Math.atan2(r.TX[i], r.TZ[i])); return p.toArray(); }, truckPose: () => ({ px: TRK.pos.x - RD.O.x, pz: TRK.pos.z - RD.O.z, py: TRK.pos.y - RD.O.y, gq: rdGroundAt(TRK.pos.x, TRK.pos.z, TRK.pos.y + 3) - RD.O.y, fb: floorBelow(TRK.pos.x, TRK.pos.z, TRK.pos.y + 3) - RD.O.y, on: TRK.on, built: TRK.built, vis: TRK.root.visible, gf: GF.local, sel: selecting, pause: typeof PAUSE !== 'undefined' && PAUSE.on, frames: RD.q, err: TRK.err, hits: TRK.wheels.map(W => W.hit ? 1 : 0).join(''), wh: TRK.wheels.map(W => +(W.h - RD.O.y).toFixed(2)), roll: TRK.roll, pitch: TRK.pitch, y: TRK.pos.y, e: (() => { const e = new THREE.Euler().setFromQuaternion(TRK.root.quaternion, 'YXZ'); return [e.x, e.y, e.z]; })() }),
    probe: () => { const q = RD.q, ms = RD.qMs; return { queries: q, usPer: q ? +(ms / q * 1000).toFixed(2) : 0 }; } };
  if (typeof perfRow !== 'function' || !RD.sb) return;
  { const b = document.createElement('button'), lb = () => b.textContent = 'ROAD KIT: ' + (RD.on ? 'ON (the spline road + its ground: drawn + solid)' : 'OFF (hidden, not solid)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); rdShow(!RD.on); lb(); }); perfRow('VEHICLES/ROADS', b); }
  perfStep('ROAD BANK x (rebuilds the road: 0 = flat)', () => RD.bankK, v => { RD.bankK = v; try { localStorage.setItem('jax.rdbank', String(v)); } catch (e) {} if (RD.built) { scene.remove(RD.G); RD.G.traverse(o => o.geometry && o.geometry.dispose()); RD.built = false; } }, .1, 0, 2.5, v => v.toFixed(1), 'VEHICLES/ROADS');
  { const b = document.createElement('button'); b.textContent = 'ROAD KIT: VEHICLES TO THE START'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); rdPark(); }); perfRow('VEHICLES/ROADS', b); }
  { const d = document.createElement('div'); d.style.cssText = 'font:11px ui-monospace,Menlo,monospace;color:#cfc6ff;padding:4px 2px'; perfRow('VEHICLES/ROADS', d);
    setInterval(() => { const r = RD.roads[0]; d.textContent = RD.built ? `road ${r ? Math.round(r.len) : 0} m, ${r ? r.n : 0} samples | ${RD.draws} draws, ${(RD.tris / 1000).toFixed(1)}k tris | built in ${RD.buildMs} ms | ground queries ${RD.q} (${RD.q ? (RD.qMs / RD.q * 1000).toFixed(1) : 0} us each)` : 'road kit: not built'; }, 1000); } }, 0);
