// ================================================================ THE CUBE RACE, part 1: THE LAYOUT (?sb=cuberace). docs/CUBE_RACE.md
//   One lap = 12 VISITS: every one of the six faces twice (a low road + a high one), every one of the cube's twelve edges crossed exactly once. Plain numbers only, no drawing (tools/cuberace/plan.mjs reads this file too).
//   HOW IT STAYS AN ORDINARY FLAT ROAD: each visit is drawn in its face's own plan (u = forward as she comes in, v = to her left, metres from the middle of the face, h = over the face). Unfold the faces in the order of the
//   lap and they make a STAIRCASE of squares that never overlaps itself: that staircase is the world the car drives in (x, z flat, y = h), so steering, drifting, banks + jumps are the game's own. Only edges bend:
//   an edge is a quarter turn of radius CBR.R whose neutral line is the road's own height there, so nothing on the road is ever stretched, on any layer.
const CBR = { on: typeof location !== 'undefined' && /[?&]sb=cuberace\b/.test(location.search), H: 100, R: 10, hw: 8.5, ds: 1.5, err: 0 };
/* the faces' outward directions: T top, S, E, B bottom, W, N */
const CBRF = { T: [0, 1, 0], B: [0, -1, 0], E: [1, 0, 0], W: [-1, 0, 0], S: [0, 0, 1], N: [0, 0, -1] };
/* THE LAP. to = the face it leaves for; in = v where the lap comes in (the first only: afterwards an exit decides it); P = the corners [u, v, radius, height?] and, last, where it leaves: ['x', value] = the exit's own free
   coordinate; h1 = the height at the way out; edge: 'crest' | 'kick'; bank = the most its bends lean (degrees) */
const CBRL = [
  { f: 'T', to: 'S', name: 'THE LONG SWEEP', in: -34, h: 0, P: [[-44, -34, 50], [6, 8, 46], [56, -36, 50]], x: -36, h1: 0, edge: 'crest' },
  { f: 'S', to: 'E', name: 'THE HAIRPINS', P: [[62, -36, 21], [62, 6, 21, 2], [-22, 6, 21, 5], [-22, 48, 21, 7], [42, 48, 26, 9]], x: 42, h1: 10, edge: 'crest' },
  { f: 'E', to: 'B', name: 'THE BOWL', P: [[54, -42, 42, 9], [54, 42, 42, 6], [-30, 42, 42, 2.5]], x: -30, h1: 0, edge: 'kick', bank: 27 },
  { f: 'B', to: 'W', name: 'THE ESSES', P: [[-28, -30, 30], [4, 22, 21], [37, -18, 21], [68, 12, 23]], x: 12, h1: 0, edge: 'crest' },
  { f: 'W', to: 'T', name: 'THE SPIRAL RAMP', P: [[46, 12, 34, 2], [46, -56, 34, 6], [-22, -56, 34, 10], [-22, 36, 30, 15]], x: 36, h1: 20, edge: 'kick', bank: 14 },
  { f: 'T', to: 'E', name: 'THE FLYOVER', P: [[-14, 36, 95], [44, -20, 95]], x: -20, h1: 20, edge: 'crest' },
  { f: 'E', to: 'N', name: 'THE BALCONY', P: [[44, -20, 76, 25]], x: 44, h1: 20, edge: 'kick', bank: 14 },
  { f: 'N', to: 'B', name: 'THE HIGH BEND', P: [[30, -44, 52, 23]], x: 30, h1: 20, edge: 'crest' },
  { f: 'B', to: 'S', name: 'THE FIGURE EIGHT', P: [[38, 30, 23, 21], [38, 76, 23, 26], [-8, 76, 23, 31], [-8, -42, 23, 30.5], [-54, -42, 23, 27], [-54, 4, 23, 23]], x: 4, h1: 22, edge: 'kick' },
  { f: 'S', to: 'W', name: 'THE HIGH ARC', P: [[-20, 4, 50, 24], [50, -36, 36, 26]], x: 50, h1: 30, edge: 'crest', bank: 14 },
  { f: 'W', to: 'N', name: 'THE TOP ROAD', P: [[-34, -50, 56], [8, -22, 48], [50, -50, 56]], x: -50, h1: 30, edge: 'kick' },
  { f: 'N', to: 'T', name: 'THE PLUNGE', P: [[46, -50, 34, 26], [46, 18, 34, 18.5], [-34, 18, 34, 10]], x: -34, h1: 0, edge: 'crest', bank: 20 },
];
const cbrX = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cbrD = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* THE BUILD: V = the visits (their frames), X Y Z = the road's middle in the flat world, one sample every CBR.ds metres; closed in the lap, the flat world moves on by CBR.lap each time round */
function cbrBuild() { const N = CBRL.length, V = CBR.V = [], { H, R } = CBR; let fwd = [0, 0, 1], C = [0, 0], yaw = 0, inV = CBRL[0].in, h0 = CBRL[N - 1].h1, turn = 0;
  for (let k = 0; k < N; k++) { const L = CBRL[k], n = CBRF[L.f], left = cbrX(n, fwd), d = CBRF[L.to], sd = Math.round(cbrD(d, left)), st = Math.round(cbrD(d, fwd)); if (!sd && st !== 1) throw new Error('cuberace: no way from ' + L.f + ' to ' + L.to);
    const v = { k, L, f: L.f, n, fwd, left, yaw, c: C.slice(), sd, inV, h0, h1: L.h1, tIn: H + h0 - R, tOut: H + L.h1 - R }; V.push(v);
    /* out: in this face's (u, v) */ v.out = sd ? [L.x, sd * v.tOut] : [v.tOut, L.x]; v.din = [1, 0]; v.dout = sd ? [0, sd] : [1, 0];
    const F = [Math.sin(yaw), Math.cos(yaw)], Lf = [Math.cos(yaw), -Math.sin(yaw)]; v.F = F; v.Lf = Lf;   /* (flat world: x, z; yaw 0 = +z, her left = +x) */
    const A = R * Math.PI / 2, D = [F[0] * v.dout[0] + Lf[0] * v.dout[1], F[1] * v.dout[0] + Lf[1] * v.dout[1]], go = 2 * v.tOut + A; v.D = D; C = [C[0] + D[0] * go, C[1] + D[1] * go];
    /* the next face: she comes in where she went out */ inV = sd ? -sd * L.x : L.x; fwd = n.map(q => -q); yaw += sd * Math.PI / 2; turn += sd; h0 = L.h1; }
  if (turn) throw new Error('cuberace: the staircase turns'); CBR.lap = C; if (Math.abs(inV - CBRL[0].in) > 1e-6) { CBR.gap = [inV, CBRL[0].in]; throw new Error('cuberace: the lap comes home at v ' + inV + ', starts at ' + CBRL[0].in); }
  /* the line: straights + arcs, then sampled */
  const pts = []; for (const v of V) { const P = [[-v.tIn, v.inV, 0, v.h0], ...v.L.P, [v.out[0], v.out[1], 0, v.h1]], m = P.length, seg = []; let last = P[0]; v.hs = [];
    for (let i = 1; i < m; i++) { const p = P[i], a = P[i - 1], q = P[i + 1]; if (i === m - 1) { seg.push(['l', last, p]); break; } const d0 = [p[0] - a[0], p[1] - a[1]], d1 = [q[0] - p[0], q[1] - p[1]], l0 = Math.hypot(...d0), l1 = Math.hypot(...d1), e0 = d0.map(x => x / l0), e1 = d1.map(x => x / l1), th = Math.atan2(e0[0] * e1[1] - e0[1] * e1[0], e0[0] * e1[0] + e0[1] * e1[1]), t = p[2] * Math.tan(Math.abs(th) / 2);
      const s0 = [p[0] - e0[0] * t, p[1] - e0[1] * t], s1 = [p[0] + e1[0] * t, p[1] + e1[1] * t]; if ((s0[0] - last[0]) * e0[0] + (s0[1] - last[1]) * e0[1] < -.01) { v.bad = (v.bad || []).concat([[v.k + 1, i, 'corner too tight for its legs', +((s0[0] - last[0]) * e0[0] + (s0[1] - last[1]) * e0[1]).toFixed(1)]]); }
      seg.push(['l', last, s0]); seg.push(['a', s0, e0, p[2], th, p[3]]); last = s1; }
    let l = 0; const add = (u, w) => { const q = pts[pts.length - 1]; void q; v.pl.push([u, w]); }; v.pl = []; v.hs = [[0, v.h0]];
    for (const g of seg) if (g[0] === 'l') { const [, a, b] = g, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / .25)); for (let j = 0; j < n; j++) add(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n); l += L; } else { const [, s, e, r, th, h] = g, L = r * Math.abs(th), sg = Math.sign(th), n = Math.max(1, Math.ceil(L / .25)), nx = -e[1] * sg, ny = e[0] * sg, cx = s[0] + nx * r, cy = s[1] + ny * r; for (let j = 0; j < n; j++) { const a = L * j / n / r; add(cx - nx * r * Math.cos(a) + e[0] * r * Math.sin(a), cy - ny * r * Math.cos(a) + e[1] * r * Math.sin(a)); } if (h !== undefined) v.hs.push([l + L / 2, h]); l += L; }
    v.len = l; v.hs.push([l, v.h1]); }
  /* into the flat world, with the bends between */
  const Q = []; for (const v of V) { const n = v.pl.length; v.pl.forEach(([u, w], i) => { const l = v.len * i / n; Q.push([v.c[0] + v.F[0] * u + v.Lf[0] * w, v.c[1] + v.F[1] * u + v.Lf[1] * w, cbrH(v, l), v.k, 0]); });
    const A = R * Math.PI / 2, m = 63, o = [v.c[0] + v.F[0] * v.out[0] + v.Lf[0] * v.out[1], v.c[1] + v.F[1] * v.out[0] + v.Lf[1] * v.out[1]]; for (let j = 0; j < m; j++) Q.push([o[0] + v.D[0] * A * j / m, o[1] + v.D[1] * A * j / m, v.h1, v.k, 1]); }
  { const q = Q[0]; Q.push([q[0] + CBR.lap[0], q[1] + CBR.lap[1], q[2], 0, 0]); }
  const cl = [0]; for (let i = 1; i < Q.length; i++) cl.push(cl[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const len = CBR.len = cl[cl.length - 1], M = CBR.n = Math.round(len / CBR.ds); CBR.step = len / M;
  const F = k => CBR[k] = new Float32Array(M), X = F('X'), Y = F('Y'), Z = F('Z'), TX = F('TX'), TZ = F('TZ'), K = F('K'), BK = F('BK'), G = F('G'); CBR.VI = new Uint8Array(M); CBR.E = new Uint8Array(M);
  for (let i = 0, j = 0; i < M; i++) { const l = i * CBR.step; while (cl[j + 1] < l) j++; const u = (l - cl[j]) / Math.max(1e-6, cl[j + 1] - cl[j]), a = Q[j], b = Q[j + 1]; X[i] = a[0] + (b[0] - a[0]) * u; Z[i] = a[1] + (b[1] - a[1]) * u; Y[i] = a[2] + (b[2] - a[2]) * u; CBR.VI[i] = a[3]; CBR.E[i] = a[4]; }
  const at = (A, i, w) => { const q = Math.floor(i / M); return A[i - q * M] + q * w; }, sm = (A, w, r, t) => { for (let k = 0; k < t; k++) { const o = Float32Array.from(A); for (let i = 0; i < M; i++) A[i] = (at(o, i - r, w) + 2 * o[i] + at(o, i + r, w)) / 4; } };
  sm(X, CBR.lap[0], 2, 3); sm(Z, CBR.lap[1], 2, 3); sm(Y, 0, 3, 3);   /* (an arc's start + end are eased, no jerk of the wheel) */
  for (let i = 0; i < M; i++) { const dx = at(X, i + 1, CBR.lap[0]) - at(X, i - 1, CBR.lap[0]), dz = at(Z, i + 1, CBR.lap[1]) - at(Z, i - 1, CBR.lap[1]), d = Math.hypot(dx, dz) || 1; TX[i] = dx / d; TZ[i] = dz / d; G[i] = (at(Y, i + 1, 0) - at(Y, i - 1, 0)) / d; }
  for (let i = 0; i < M; i++) { const a = (i + M - 2) % M, b = (i + 2) % M; K[i] = Math.atan2(TZ[a] * TX[b] - TX[a] * TZ[b], TX[a] * TX[b] + TZ[a] * TZ[b]) / (4 * CBR.step); }   /* + = to her left */
  /* THE BANK: a bend leans in, more the tighter it is (never at an edge) */ CBR.minR = 1e9; for (let i = 0; i < M; i++) { const v = V[CBR.VI[i]], mx = Math.tan((v.L.bank || 9) * Math.PI / 180); BK[i] = CBR.E[i] ? 0 : Math.max(-mx, Math.min(mx, K[i] * 22 * mx * 1.6)); if (Math.abs(K[i]) > 1e-4) CBR.minR = Math.min(CBR.minR, 1 / Math.abs(K[i])); } sm(BK, 0, 4, 8);
  /* the marks along the lap: where every visit starts + where its edge begins */ for (const v of V) { v.i0 = CBR.VI.indexOf(v.k); let e = v.i0; while (CBR.VI[e] === v.k && !CBR.E[e]) e++; v.ie = e; v.l0 = v.i0 * CBR.step; v.le = e * CBR.step; } return CBR; }
/* a visit's height at l: monotone cubic through its marks, level at both ends */
function cbrH(v, l) { const P = v.hs, n = P.length; if (l <= 0) return P[0][1]; let i = 0; while (i < n - 2 && l > P[i + 1][0]) i++; const s = j => j < 0 || j >= n - 1 ? 0 : (P[j + 1][1] - P[j][1]) / (P[j + 1][0] - P[j][0]), m = j => { if (j === 0 || j === n - 1) return 0; const a = s(j - 1), b = s(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = P[i + 1][0] - P[i][0], t = Math.min(1, (l - P[i][0]) / h), a = t * t * t, b = t * t; return (2 * a - 3 * b + 1) * P[i][1] + (a - 2 * b + t) * h * m(i) + (3 * b - 2 * a) * P[i + 1][1] + (a - b) * h * m(i + 1); }
/* a point of visit k's plan (u, v, y over the face) on the cube, its middle = 0; past an edge line it goes round the bend */
function cbrCube(v, u, w, y, o = [0, 0, 0]) { let U = CBR.H + y; const R = CBR.R; let q = v.dout[0] ? u : w * v.dout[1]; if (q > v.tOut) { const a = Math.min(Math.PI / 2, (q - v.tOut) / R), r = R + y - v.h1, x = q - v.tOut - a * R; q = v.tOut + r * Math.sin(a) + x * Math.cos(a); U = v.tOut + r * Math.cos(a) - x * Math.sin(a); if (v.dout[0]) u = q; else w = q * v.dout[1]; }
  for (let i = 0; i < 3; i++) o[i] = v.n[i] * U + v.fwd[i] * u + v.left[i] * w; return o; }
const cbrUV = (v, x, z) => { const dx = x - v.c[0], dz = z - v.c[1]; return [dx * v.F[0] + dz * v.F[1], dx * v.Lf[0] + dz * v.Lf[1]]; };
