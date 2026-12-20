// ================================================================ CITY GRID (docs/CITY_GRID.md, Colin Dec 18 2026: "a real city grid, laid out like a genuine city
// seen from top down"). SLICE 1, the sandbox ?sb=citygrid&seed=N (DEV PLACES: CITY GRID, NEW SEED on top): ONE seeded PLAN for a 400 x 400 m patch -- a road
// hierarchy (4-lane AVENUES with a raised median, 2-lane STREETS, narrow SIDE STREETS ending at T's), wandering + curved roads, a DIAGONAL avenue, exact
// intersections (a carriageway x full-width cross + corner pads), zebra crossings, PLAZAS kept open, LOTS with the game's block buildings (02 megaPlan /
// megaEmit) spread out behind the sidewalks, ONE HILL the roads climb, ONE OVERPASS lifting a street over an avenue. The plan maps onto the 32 m chunks:
// genChunkG hands a patch chunk to cgChunkG, which builds only the pieces whose middle is in it (staged, unloaded like any chunk).
// The ground: ugFloor asks cgFloor (the hill, and the overpass deck from above). Reuses: the street kit (01 streetGeo / streetMeshes: road shader lines,
// sidewalks, kerbs, lips, lamps, the raised parapets + pillars), hwStatic colliders, the block buildings. Perf MISC: CITY GRID rows. Debug: JAX.CGR, JAX.cgSeed(n), JAX.cgMap().
var CGR_READY = false;   /* (a hoisted var: the hooks in earlier parts test it, never CGR's TDZ) */
const CGR = { on: /[?&]sb=(citygrid|planet)\b/.test(location.search), /* (12u ?sb=planet: the same plan, drawn bent onto a ball) */ seed: (() => { const s = +(new URLSearchParams(location.search).get('seed')); return s > 0 ? s | 0 : 1 + ((Date.now() / 1000) | 0) % 99991; })(),
  hollow: true, C: [600, 0], half: 200, plan: null, placed: false, btn: null, err: null, cam: null, n: 0, stat: { chunks: 0, cells: 0, ms: 0 },
  cls: { AVE: { w: 7, side: 3, lamp: 16, sb: 1.5 }, ST: { w: 7, side: 2.5, lamp: 20, sb: 1.5 }, SIDE: { w: 5, side: 1.6, lamp: 26, sb: 1.2 } } };
function cgRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function cgIn(x, z, m = 0) { return Math.abs(x - CGR.C[0]) < CGR.half - m && Math.abs(z - CGR.C[1]) < CGR.half - m; }
// a road's half-width to its outer sidewalk edge
function cgHW(r) { const K = CGR.cls[r.cls]; return r.cls === 'AVE' ? K.w + r.med / 2 + K.side : K.w / 2 + K.side; }
// ---- the ground: the hill + the overpass deck (from above only)
function cgHill(x, z) { const P = CGR.plan; if (!P || !P.hill) return 0; const H = P.hill, dx = x - H.x, dz = z - H.z, q = 1 - (dx * dx + dz * dz) / (H.R * H.R); return q > 0 ? H.H * q * q : 0; }
function cgOverAt(x, z) { const P = CGR.plan, O = P && P.over; if (!O) return null; const r = O.r, dx = x - r.xs[0], dz = z - r.zs[0];   /* the overpass street is STRAIGHT: s along it, d across */
  const s = dx * O.ux + dz * O.uz, d = Math.abs(dx * -O.uz + dz * O.ux); if (d > cgHW(r) || s < O.s0 || s > O.s3) return null; return cgLift(O, s); }
function cgLift(O, s) { if (s <= O.s0 || s >= O.s3) return 0; if (s >= O.s1 && s <= O.s2) return O.H; const f = s < O.s1 ? (s - O.s0) / (O.s1 - O.s0) : (O.s3 - s) / (O.s3 - O.s2); return O.H * f * f * (3 - 2 * f); }
function cgFloor(x, z, y) { if (!CGR.on || !CGR.plan || !cgIn(x, z)) return null; let h = cgHill(x, z); const o = cgOverAt(x, z); if (o !== null && o > .05) { const t = o + GRID.y; if (t <= y + .35 && t > h) h = t; } return h; }
// a road's surface height at sample index i (the hill under it + its own lift)
function cgElev(r, i) { const x = r.xs[i], z = r.zs[i]; let h = cgHill(x, z); if (r.lift) h += cgLift(CGR.plan.over, i * r.ds); return h; }
// ---- THE PLAN
function cgRoad(cls, ctrl, extra = {}) { const v = ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), cu = new THREE.CatmullRomCurve3(v, false, 'centripetal'), L = cu.getLength(), n = Math.max(2, Math.round(L));
  const pts = cu.getSpacedPoints(n), xs = new Float32Array(n + 1), zs = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { xs[i] = pts[i].x; zs[i] = pts[i].z; }
  const r = { cls, xs, zs, n, L, ds: L / n, med: 0, nodes: [], id: 0, ...extra }; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i <= n; i++) { x0 = Math.min(x0, xs[i]); x1 = Math.max(x1, xs[i]); z0 = Math.min(z0, zs[i]); z1 = Math.max(z1, zs[i]); }
  r.bb = [x0, z0, x1, z1]; return r; }
// a line across the patch along axis a (0: along x at z = c; 1: along z at x = c), a gentle wander + an optional S-bend
function cgLine(R, a, c, bend, wander) { const h = CGR.half + 12, C = CGR.C, ctrl = []; const ph = R() * 6.28, ph2 = R() * 6.28;
  for (let q = 0; q <= 8; q++) { const u = -h + 2 * h * q / 8, f = q / 8, off = wander * Math.sin(f * Math.PI * 1.3 + ph) + bend * Math.sin(f * Math.PI * 2 + ph2) * Math.sin(f * Math.PI);
    ctrl.push(a === 0 ? [C[0] + u, C[1] + c + off] : [C[0] + c + off, C[1] + u]); } return ctrl; }
function cgSegX(ax, az, bx, bz, cx, cz, dx, dz) { const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) return null;
  const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null; }
function cgPlan(seed) { const R = cgRng(seed * 2246822519 + 3), C = CGR.C, h = CGR.half, roads = [], t0 = performance.now();
  /* AVENUES: 2-3 each way + one diagonal; their medians vary (1.6 m kerb strip .. 6 m planted) */
  const aves = [[], []]; for (const a of [0, 1]) { const k = 2 + (R() < .5 ? 1 : 0); for (let q = 0; q < k; q++) { const c = -h + 2 * h * (q + .5) / k + (R() - .5) * 40; aves[a].push(c);
      roads.push(cgRoad('AVE', cgLine(R, a, c, 0, 6 + R() * 9), { med: R() < .35 ? 1.6 : 3 + R() * 3, a })); } }
  { const ang = (35 + R() * 20) * Math.PI / 180 * (R() < .5 ? 1 : -1), L = h * 1.6, ux = Math.cos(ang), uz = Math.sin(ang), ox = C[0] + (R() - .5) * 60, oz = C[1] + (R() - .5) * 60, ctrl = [];
    for (let q = 0; q <= 6; q++) { const u = -L + 2 * L * q / 6; ctrl.push([ox + ux * u - uz * Math.sin(q) * 4, oz + uz * u + ux * Math.sin(q) * 4]); }
    roads.push(cgRoad('AVE', ctrl, { med: 2 + R() * 2, a: 2, diag: 1 })); }
  /* STREETS: between + beyond the avenues at 55-85 m, a gentle wander; one in three a real S-bend */
  for (const a of [0, 1]) { const cs = aves[a].slice().sort((p, q) => p - q), edges = [-h, ...cs, h];
    for (let q = 0; q < edges.length - 1; q++) { const g0 = edges[q], g1 = edges[q + 1], span = g1 - g0, k = Math.max(0, Math.round(span / (55 + R() * 30)) - 1);
      for (let m = 1; m <= k; m++) { const c = g0 + span * m / (k + 1) + (R() - .5) * 10; if (Math.abs(c) > h - 14) continue; const curved = R() < .34;
        roads.push(cgRoad('ST', cgLine(R, a, c, curved ? (10 + R() * 15) * (R() < .5 ? 1 : -1) : 0, 3 + R() * 5), { a, curved })); } } }
  roads.forEach((r, i) => r.id = i);
  /* the HILL: over a stretch of street / avenue, away from the patch edge */
  const hill = { x: C[0] + (R() - .5) * h * .9, z: C[1] + (R() - .5) * h * .9, R: 82 + R() * 14, H: 5 + R() * 1.5 };   /* the steepest grade 1.54 H / R: 8-11% */
  /* INTERSECTIONS (exact crossings of the sampled centre lines, 4 m segments then interpolated) */
  const nodes = [];
  for (let i = 0; i < roads.length; i++) for (let j = i + 1; j < roads.length; j++) { const A = roads[i], B = roads[j]; if (A.bb[0] > B.bb[2] || B.bb[0] > A.bb[2] || A.bb[1] > B.bb[3] || B.bb[1] > A.bb[3]) continue;
    for (let p = 0; p < A.n; p += 4) { const p1 = Math.min(A.n, p + 4); for (let q = 0; q < B.n; q += 4) { const q1 = Math.min(B.n, q + 4);
        const X = cgSegX(A.xs[p], A.zs[p], A.xs[p1], A.zs[p1], B.xs[q], B.zs[q], B.xs[q1], B.zs[q1]); if (!X) continue;
        const ia = p + X[0] * (p1 - p), ib = q + X[1] * (q1 - q), x = A.xs[p] + (A.xs[p1] - A.xs[p]) * X[0], z = A.zs[p] + (A.zs[p1] - A.zs[p]) * X[0];
        if (!cgIn(x, z, 2)) continue; nodes.push({ x, z, A, B, ia, ib }); } } }
  /* the OVERPASS: a STRAIGHT street lifted over one AVENUE crossing; no other crossing within its ramps, off the hill */
  let over = null; { const H = 5, deck = 24;
    const cand = roads.filter(r => r.cls === 'ST' && !r.curved).map(r => { const ns = nodes.filter(n => n.A === r || n.B === r); return { r, ns }; }).sort(() => R() - .5);
    for (const { r, ns } of cand) { for (const n of ns) { const o = n.A === r ? n.B : n.A, s = (n.A === r ? n.ia : n.ib) * r.ds; if (o.cls !== 'AVE' || o.diag) continue;
        let room = 1e9; for (const m of ns) if (m !== n) room = Math.min(room, Math.abs((m.A === r ? m.ia : m.ib) * r.ds - s) - cgHW(m.A === r ? m.B : m.A) - 3);   /* its ramps end before the next crossing */
        var ramp = Math.min(48, room - deck / 2, s - deck / 2 - 8, r.L - s - deck / 2 - 8); if (ramp < 36) continue; const s0 = s - deck / 2 - ramp, s3 = s + deck / 2 + ramp;
        if (Math.hypot(n.x - hill.x, n.z - hill.z) < hill.R + 60) continue;
        /* straighten it: the overpass street becomes a true straight line along its end-to-end direction */
        const ux = r.xs[r.n] - r.xs[0], uz = r.zs[r.n] - r.zs[0], l = Math.hypot(ux, uz); const R2 = cgRoad('ST', [[r.xs[0], r.zs[0]], [r.xs[r.n], r.zs[r.n]]], { a: r.a, id: r.id });
        roads[r.id] = R2; for (const m of nodes) { if (m.A === r) { m.A = R2; m.ia = ((m.x - R2.xs[0]) * ux + (m.z - R2.zs[0]) * uz) / l / R2.ds; } if (m.B === r) { m.B = R2; m.ib = ((m.x - R2.xs[0]) * ux + (m.z - R2.zs[0]) * uz) / l / R2.ds; } }
        const sn = (n.A === R2 ? n.ia : n.ib) * R2.ds; over = { r: R2, node: n, ux: ux / l, uz: uz / l, H, s0: sn - deck / 2 - ramp, s1: sn - deck / 2, s2: sn + deck / 2, s3: sn + deck / 2 + ramp }; R2.lift = 1; n.under = 1; break; }
      if (over) break; } }
  for (const n of nodes) n.ang = Math.abs(Math.atan2((n.A.xs[Math.min(n.A.n, Math.ceil(n.ia))] - n.A.xs[Math.floor(n.ia)]) * (n.B.zs[Math.min(n.B.n, Math.ceil(n.ib))] - n.B.zs[Math.floor(n.ib)]) - (n.A.zs[Math.min(n.A.n, Math.ceil(n.ia))] - n.A.zs[Math.floor(n.ia)]) * (n.B.xs[Math.min(n.B.n, Math.ceil(n.ib))] - n.B.xs[Math.floor(n.ib)]), 1));
  for (const n of nodes) if (!n.under) { n.A.nodes.push({ n, i: n.ia, o: n.B }); n.B.nodes.push({ n, i: n.ib, o: n.A }); }
  /* SIDE STREETS: short connectors from a street's side to the next road (a T at each end), inside the biggest blocks */
  const P = { seed, roads, nodes, hill, over, lots: [], plazas: [] }; CGR.plan = P;
  const occ = cgOcc(P);
  for (let q = 0, made = 0; q < 60 && made < 6; q++) { const r = roads[Math.floor(R() * roads.length)]; if (r.cls !== 'ST' || r.lift) continue; const i = 20 + Math.floor(R() * (r.n - 40)), x = r.xs[i], z = r.zs[i];
    const tx = r.xs[i + 1] - r.xs[i - 1], tz = r.zs[i + 1] - r.zs[i - 1], tl = Math.hypot(tx, tz), sg = R() < .5 ? 1 : -1, nx = -tz / tl * sg, nz = tx / tl * sg;
    let d = cgHW(r) + 1, hit = null; for (; d < 140; d += 2) { const px = x + nx * d, pz = z + nz * d; if (!cgIn(px, pz, 4)) break; if (occ.get(px, pz) === 1 && d > cgHW(r) + 14) { hit = d; break; } }
    if (!hit || hit < 40) continue; const ex = x + nx * hit, ez = z + nz * hit;
    const near = cgNearest(P, ex, ez); if (!near || near.d > cgHW(near.r) + 3) continue;
    const sx = x + nx * (cgHW(r) - CGR.cls[r.cls].side), sz = z + nz * (cgHW(r) - CGR.cls[r.cls].side), e2 = near.d - (cgHW(near.r) - CGR.cls[near.r.cls].side), fx = ex - nx * (cgHW(near.r) - CGR.cls[near.r.cls].side), fz = ez - nz * (cgHW(near.r) - CGR.cls[near.r.cls].side);
    void e2; const sr = cgRoad('SIDE', [[sx, sz], [(sx + fx) / 2 + nz * (R() - .5) * 6, (sz + fz) / 2 - nx * (R() - .5) * 6], [fx, fz]], { side: 1, t: 1 });
    if (roads.some(o => o !== r && o !== near.r && cgCrossAny(sr, o))) continue; sr.id = roads.length; roads.push(sr); cgOccRoad(occ, sr); made++; }
  /* PLAZAS: 2-3 open courtyard blocks (no lots), in free space */
  for (let q = 0, made = 0; q < 80 && made < 2 + (R() < .5 ? 1 : 0); q++) { const x = C[0] + (R() - .5) * (2 * h - 60), z = C[1] + (R() - .5) * (2 * h - 60), r = 18 + R() * 10;
    let ok = true; for (let a = 0; a < 16 && ok; a++) for (const f of [.5, 1]) if (occ.get(x + Math.cos(a / 16 * 6.28) * r * f, z + Math.sin(a / 16 * 6.28) * r * f) !== 0) { ok = false; break; } if (!ok || occ.get(x, z) !== 0) continue;
    if (P.plazas.some(p => Math.hypot(p.x - x, p.z - z) < p.r + r + 30)) continue; P.plazas.push({ x, z, r }); occ.disc(x, z, r, 2); made++; }
  /* LOTS: packed in a seeded order into what is left; 30% stay empty; the height by the nearest road's class */
  /* FRONTAGE FIRST: a distance transform from the road raster; lots are tried nearest the sidewalk first (a little jitter), so buildings line the streets and
     the block's middle is what stays open (back lots, courtyards) */
  const N = occ.N, dist = new Int16Array(N * N).fill(-1), qq = new Int32Array(N * N); let qh = 0, qt = 0; for (let c = 0; c < N * N; c++) if (occ.g[c] === 1) { dist[c] = 0; qq[qt++] = c; }
  while (qh < qt) { const c = qq[qh++], a = Math.floor(c / N), b = c % N; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a2 = a + da, b2 = b + db; if (a2 < 0 || b2 < 0 || a2 >= N || b2 >= N) continue; const c2 = a2 * N + b2; if (dist[c2] >= 0) continue; dist[c2] = dist[c] + 1; qq[qt++] = c2; } }
  const cand = []; for (let c = 0; c < N * N; c++) if (occ.g[c] === 0) cand.push([c, dist[c] + R() * 2.5]); cand.sort((p, q) => p[1] - q[1]);
  for (const [c] of cand) { if (occ.g[c] !== 0) continue; const x = occ.x0 + (Math.floor(c / occ.N) + .5) * occ.s, z = occ.z0 + (c % occ.N + .5) * occ.s, box = 3 + Math.floor(R() * 2), half = box * 1.5, gap = .5 + R() * 2;   /* 9-15 m lots, 1-5 m apart along the frontage */
    if (!occ.free(x - half - .5, z - half - .5, x + half + .5, z + half + .5)) continue; const empty = R() < .22; occ.rect(x - half - gap, z - half - gap, x + half + gap, z + half + gap, 3);
    if (empty) { P.lots.push({ x, z, box, empty: 1 }); continue; } const nr = cgNearest(P, x, z), k = nr ? nr.r.cls : 'ST', lv = k === 'AVE' ? [3, 7, .6] : k === 'ST' ? [2, 5, .45] : [1, 3, .25];
    P.lots.push({ x, z, box, minT: Math.min(box * box, 3 + Math.floor(R() * 3)), maxT: Math.min(box * box, 5 + Math.floor(R() * 5)), lvl: lv, seed: Math.floor(R() * 1e9), on: k }); }
  P.occ = occ; P.ms = +(performance.now() - t0).toFixed(1); return P; }
function cgCrossAny(a, b) { for (let p = 0; p < a.n; p += 2) { const p1 = Math.min(a.n, p + 2); for (let q = 0; q < b.n; q += 4) { const q1 = Math.min(b.n, q + 4); if (cgSegX(a.xs[p], a.zs[p], a.xs[p1], a.zs[p1], b.xs[q], b.zs[q], b.xs[q1], b.zs[q1])) return true; } } return false; }
function cgNearest(P, x, z) { let best = null; for (const r of P.roads) { if (x < r.bb[0] - 40 || x > r.bb[2] + 40 || z < r.bb[1] - 40 || z > r.bb[3] + 40) continue; for (let i = 0; i <= r.n; i += 2) { const d = Math.hypot(r.xs[i] - x, r.zs[i] - z); if (!best || d < best.d) best = { r, i, d }; } } return best; }
// the occupancy raster (2 m): 1 road + setback, 2 plaza, 3 lot / its gap
function cgOcc(P) { const s = 2, N = Math.ceil(2 * CGR.half / s), x0 = CGR.C[0] - CGR.half, z0 = CGR.C[1] - CGR.half, g = new Uint8Array(N * N);
  const O = { s, N, x0, z0, g, get: (x, z) => { const a = Math.floor((x - x0) / s), b = Math.floor((z - z0) / s); return a < 0 || b < 0 || a >= N || b >= N ? 9 : g[a * N + b]; },
    disc: (x, z, r, v) => { const a0 = Math.max(0, Math.floor((x - r - x0) / s)), a1 = Math.min(N - 1, Math.floor((x + r - x0) / s)), b0 = Math.max(0, Math.floor((z - r - z0) / s)), b1 = Math.min(N - 1, Math.floor((z + r - z0) / s));
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const cx = x0 + (a + .5) * s, cz = z0 + (b + .5) * s; if ((cx - x) ** 2 + (cz - z) ** 2 <= r * r && g[a * N + b] !== 1) g[a * N + b] = v; } },
    rect: (xa, za, xb, zb, v) => { for (let a = Math.max(0, Math.floor((xa - x0) / s)); a <= Math.min(N - 1, Math.floor((xb - x0) / s)); a++) for (let b = Math.max(0, Math.floor((za - z0) / s)); b <= Math.min(N - 1, Math.floor((zb - z0) / s)); b++) if (!g[a * N + b]) g[a * N + b] = v; },
    free: (xa, za, xb, zb) => { if (!cgIn(xa, za, 3) || !cgIn(xb, zb, 3)) return false; for (let a = Math.floor((xa - x0) / s); a <= Math.floor((xb - x0) / s); a++) for (let b = Math.floor((za - z0) / s); b <= Math.floor((zb - z0) / s); b++) if (g[a * N + b]) return false; return true; } };
  for (const r of P.roads) cgOccRoad(O, r); if (P.over) { const o = P.over; for (let s2 = o.s0; s2 <= o.s3; s2 += 2) { const x = o.r.xs[0] + o.ux * s2, z = o.r.zs[0] + o.uz * s2; O.disc(x, z, cgHW(o.r) + 3, 1); } }
  return O; }
function cgOccRoad(O, r) { const rr = cgHW(r) + CGR.cls[r.cls].sb; for (let i = 0; i <= r.n; i += 1) { const x = r.xs[i], z = r.zs[i]; const a0 = Math.max(0, Math.floor((x - rr - O.x0) / O.s)), a1 = Math.min(O.N - 1, Math.floor((x + rr - O.x0) / O.s)), b0 = Math.max(0, Math.floor((z - rr - O.z0) / O.s)), b1 = Math.min(O.N - 1, Math.floor((z + rr - O.z0) / O.s));
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const cx = O.x0 + (a + .5) * O.s, cz = O.z0 + (b + .5) * O.s; if ((cx - x) ** 2 + (cz - z) ** 2 <= rr * rr) O.g[a * O.N + b] = 1; } } }
// ---- PIECES: each road cut at its intersections (trimmed back by the crossing road's half-width / sin of the angle), then into <= 24 m pieces
function cgPieces(P) { const out = [];
  for (const r of P.roads) { const cuts = r.nodes.map(q => { const sa = Math.max(.35, Math.sin(q.n.ang || Math.PI / 2)); return [q.i - (cgHW(q.o) / sa) / r.ds, q.i + (cgHW(q.o) / sa) / r.ds]; }).sort((a, b) => a[0] - b[0]);
    let a = 0; const spans = []; for (const [c0, c1] of cuts) { if (c0 > a + 1) spans.push([a, c0]); a = Math.max(a, c1); } if (r.n > a + 1) spans.push([a, r.n]);
    for (const [s0, s1] of spans) { const L = (s1 - s0) * r.ds, k = Math.max(1, Math.ceil(L / 24)); for (let q = 0; q < k; q++) { const i0 = s0 + (s1 - s0) * q / k, i1 = s0 + (s1 - s0) * (q + 1) / k, im = Math.round((i0 + i1) / 2);
        if (!cgIn(r.xs[im], r.zs[im], -10)) continue; out.push({ r, i0, i1, x: r.xs[im], z: r.zs[im] }); } } }
  return out; }
// the carriageway(s) of a road as street-kit calls: an AVENUE is two 7 m carriageways either side of its median (their inner sidewalks = the raised median)
function cgPieceGeo(pc, acc5, acc7) { const r = pc.r, K = CGR.cls[r.cls], i0 = Math.max(0, Math.floor(pc.i0)), i1 = Math.min(r.n, Math.ceil(pc.i1));
  if (i1 - i0 < 2) return; const offs = r.cls === 'AVE' ? [-(K.w + r.med) / 2, (K.w + r.med) / 2] : [0], acc = K.w === 5 ? acc5 : acc7;
  for (const o of offs) { const pts = []; for (let i = i0; i <= i1; i++) { const tx = r.xs[Math.min(r.n, i + 1)] - r.xs[Math.max(0, i - 1)], tz = r.zs[Math.min(r.n, i + 1)] - r.zs[Math.max(0, i - 1)], l = Math.hypot(tx, tz) || 1; pts.push([r.xs[i] - tz / l * o, r.zs[i] + tx / l * o]); }
    const span = i1 - i0, lifted = r.lift && i1 * r.ds > CGR.plan.over.s0 && i0 * r.ds < CGR.plan.over.s3, side = r.cls === 'AVE' ? (o < 0 ? K.side : K.side) : K.side;
    const hf = u => { const i = i0 + u * span, a = Math.floor(i), f = i - a; return cgElev(r, Math.min(r.n, a)) * (1 - f) + cgElev(r, Math.min(r.n, a + 1)) * f; };
    streetGeo({ pts, road: K.w, side: r.cls === 'AVE' ? Math.max(side, r.med / 2) : side, lampEvery: K.lamp, y: GRID.y, hf, raised: lifted && Math.max(hf(0), hf(.5), hf(1)) > 1.2 }, acc); } }
// a quad (4 corners [x, z]) as a flat strip on the hill: road asphalt (uv x .2: no lane lines) or the sidewalk at kerb height
function cgQuad(acc, k, c, y) { const pos = [], uv = []; const tri = [0, 1, 2, 0, 2, 3]; for (const i of tri) { const [x, z] = c[i]; pos.push(x, y + cgHill(x, z), z); uv.push(k === 'road' ? .2 : x / 3, k === 'road' ? z / 6 : z / 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position.array; for (let t = 0; t < p.length; t += 9) for (let q = 0; q < 3; q++) { const tmp = p[t + 3 + q]; p[t + 3 + q] = p[t + 6 + q]; p[t + 6 + q] = tmp; } g.computeVertexNormals(); }
  (acc[k] = acc[k] || []).push(g); }
// an INTERSECTION: the two bands' crossing solved exactly -- carriageway x full width both ways (asphalt), the four corner pads (sidewalk), zebra bars on each arm
function cgNodeGeo(n, acc) { const tan = (r, i) => { const a = Math.max(0, Math.floor(i) - 1), b = Math.min(r.n, Math.floor(i) + 2), tx = r.xs[b] - r.xs[a], tz = r.zs[b] - r.zs[a], l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l]; };
  const ta = tan(n.A, n.ia), tb = tan(n.B, n.ib), na = [-ta[1], ta[0]], nb = [-tb[1], tb[0]], det = na[0] * nb[1] - na[1] * nb[0]; if (Math.abs(det) < .2) return;
  const P = (pa, pb) => [n.x + (pa * nb[1] - pb * na[1]) / det, n.z + (na[0] * pb - nb[0] * pa) / det];   /* the point with na . d = pa, nb . d = pb */
  const cw = r => r.cls === 'AVE' ? CGR.cls.AVE.w + r.med / 2 : CGR.cls[r.cls].w / 2, Wa = cw(n.A), Wb = cw(n.B), Ha = cgHW(n.A), Hb = cgHW(n.B);
  const par = (a0, a1, b0, b1) => [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)];
  cgQuad(acc, 'road', par(-Wa, Wa, -Hb, Hb), GRID.y - .004); cgQuad(acc, 'road', par(-Ha, Ha, -Wb, Wb), GRID.y - .002);
  for (const sa of [-1, 1]) for (const sb of [-1, 1]) cgQuad(acc, 'walk', par(sa > 0 ? Wa : -Ha, sa > 0 ? Ha : -Wa, sb > 0 ? Wb : -Hb, sb > 0 ? Hb : -Wb), SW.h);
  if (n.A.cls === 'AVE' && n.A.med > 0) cgQuad(acc, 'walk', par(-n.A.med / 2, n.A.med / 2, -Wb, Wb), .02);   /* hmm: the median ends at the junction (kept flat) */
  for (const [r, W, H, t, nn, own] of [[n.A, Wa, Hb, ta, na, 1], [n.B, Wb, Ha, tb, nb, 0]]) for (const s of [-1, 1]) {   /* ZEBRA bars across each carriageway, 1.5 m outside the junction */
    const sa2 = Math.max(.35, Math.abs(det)), d0 = H / sa2 + 1.2; for (let b = -W + .6; b < W - .5; b += 1.1) { if (r.cls === 'AVE' && Math.abs(b) < r.med / 2 + .3) continue; const cx = n.x + t[0] * s * (d0 + 1.5) + nn[0] * b, cz = n.z + t[1] * s * (d0 + 1.5) + nn[1] * b;
      const c = [[-.25, -1.4], [.25, -1.4], [.25, 1.4], [-.25, 1.4]].map(([p, q]) => [cx + nn[0] * p + t[0] * q, cz + nn[1] * p + t[1] * q]); cgQuad(acc, 'zebra', c, GRID.y + .006); } void own; } }
// the HILL's ground, one chunk's tile (2 m grid, the street kit's walk concrete tinted for a park), and nothing where it is flat
function cgTerrain(ch, x0, z0, cs) { const P = CGR.plan, H = P.hill; if (Math.hypot(Math.max(Math.abs(x0 + cs / 2 - H.x) - cs / 2, 0), Math.max(Math.abs(z0 + cs / 2 - H.z) - cs / 2, 0)) > H.R) return null;
  const n = 16, s = cs / n, g = new THREE.PlaneGeometry(cs, cs, n, n); g.rotateX(-Math.PI / 2); g.translate(x0 + cs / 2, 0, z0 + cs / 2); const p = g.attributes.position, uv = g.attributes.uv; void s;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, cgHill(x, z) - .03); uv.setXY(i, x / 8, z / 8); } g.computeVertexNormals();
  if (!CGR.tmat) { CGR.tmat = new THREE.MeshStandardMaterial({ color: 0x5f7a66, roughness: .95, metalness: 0, map: typeof GTEX !== 'undefined' && GTEX.turf ? GTEX.turf : null }); CGR.tmat.name = 'city grid hill'; }
  const m = new THREE.Mesh(g, CGR.tmat); m.receiveShadow = true; m.name = 'city grid hill'; return m; }
// ---- THE CHUNK BUILD (02 genChunkG hands a patch chunk here): its pieces, junctions, terrain, lots -> cells, faces, appear
function* cgChunkG(ch) { const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, P = CGR.plan, t0 = performance.now(); const own = (x, z) => x >= x0 && x < x0 + cs && z >= z0 && z < z0 + cs;
  if (!P || !cgIn(ch.cx * cs, ch.cz * cs, -cs / 2)) { ch.skip = 1; return ch; }
  CUR = ch; recording = true;
  const acc5 = {}, acc7 = {}, accN = {}; for (const pc of P.pieces) if (own(pc.x, pc.z)) cgPieceGeo(pc, acc5, acc7);
  for (const n of P.nodes) if (!n.under && own(n.x, n.z)) cgNodeGeo(n, accN);
  for (const [acc, w] of [[acc5, 5], [acc7, 7]]) { if (!Object.keys(acc).some(k => Array.isArray(acc[k]) && acc[k].length)) continue; for (const m of streetMeshes(acc, w, ch.cx * cs, ch.cz * cs)) { m.userData.street = 1; scene.add(m); ch.decor.push(m); } }
  { const M = streetMats(7); for (const [k, mat] of [['road', M.road], ['walk', M.walk], ['zebra', M.lip]]) { const L = accN[k]; if (!L || !L.length) continue; const g = mergeGeometries(L); L.forEach(q => q.dispose()); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.street = 1; scene.add(m); ch.decor.push(m); } }
  { const tm = cgTerrain(ch, x0, z0, cs); if (tm) { scene.add(tm); ch.decor.push(tm); } }
  /* the overpass: its parapet walls + deck slab + pillars as colliders, on the chunk that holds each 6 m step */
  if (P.over) { const O = P.over, r = O.r, hw = cgHW(r); for (let s = O.s0; s < O.s3; s += 6) { const x = r.xs[0] + O.ux * (s + 3), z = r.zs[0] + O.uz * (s + 3); if (!own(x, z)) continue; const h = cgLift(O, s + 3); if (h < 1.2) continue;
      for (const sg of [-1, 1]) { const ex = x - O.uz * hw * sg, ez = z + O.ux * hw * sg, ax = Math.abs(O.ux) > Math.abs(O.uz); hwStatic(ch, ex - (ax ? 3 : .25), GRID.y + h - .5, ez - (ax ? .25 : 3), ex + (ax ? 3 : .25), GRID.y + h + 1.05, ez + (ax ? .25 : 3)); }
      if (s + 3 >= O.s1 && s + 3 <= O.s2) { const ax = Math.abs(O.ux) > Math.abs(O.uz); hwStatic(ch, x - (ax ? 3 : hw), GRID.y + h - .5, z - (ax ? hw : 3), x + (ax ? 3 : hw), GRID.y + h - .05, z + (ax ? hw : 3)); }   /* the flat deck: a slab she can't jump up through */
      if (Math.round(s) % 8 < 6 && h > 1.6) hwStatic(ch, x - .45, 0, z - .45, x + .45, GRID.y + h - .5, z + .45); } }   /* a pillar */
  recording = false; CUR = null; yield 1; CUR = ch; recording = true;
  let nb = 0; for (const L of P.lots) { if (L.empty || !own(L.x, L.z)) continue; const Rb = rng(L.seed & 65535, (L.seed >> 16) & 65535); const Pl = megaPlan(L.x, L.z, Rb, { box: L.box, minT: L.minT, maxT: L.maxT, towerP: L.lvl[2], towerUp: [1, L.lvl[1]] });
    for (const [t, hv] of Pl.H) Pl.H.set(t, Math.max(1, Math.min(L.lvl[1], hv + L.lvl[0] - 1 - (hv > 1 ? 1 : 0))));   /* the class's height band */
    const hb = Math.floor(cgHill(L.x, L.z) / (MEGA.lvl * CELL)); if (hb > 0) for (const [t, hv] of Pl.H) Pl.H.set(t, hv + hb);   /* on the hill: a level more per 2.5 m of rise (its base is buried) */
    MEGA.cgHollow = CGR.hollow; try { megaEmit(Pl); } finally { MEGA.cgHollow = false; } nb++; if (nb % 2 === 0) { recording = false; CUR = null; yield 1; CUR = ch; recording = true; } }
  recording = false; CUR = null; yield 1;
  { const K = ch.keys, B = CHSTG.faceB; if (CHSTG.live && K.length > B) { for (let i = 0; i < K.length; i += B) { cellFacesKeys(K.slice(i, i + B)); yield 1; } } else cellFacesKeys(K); }
  ch.cg = 1; ch.cgLots = nb; (CGR.dbg = CGR.dbg || []).push([ch.cx, ch.cz, nb, ch.keys.length]); if (CGR.dbg.length > 40) CGR.dbg.shift(); ch.appear = 0; appearing.push(ch); appearStep(ch, 0); CGR.stat.chunks++; CGR.stat.cells += ch.keys.length; CGR.stat.ms = +(performance.now() - t0).toFixed(1); cellsDirty(); return ch; }
// ---- build the plan / a NEW SEED (the patch's chunks are rebuilt), and her start: on an avenue at the patch's edge, facing in
function cgBuild(seed) { const P = cgPlan(seed); P.pieces = cgPieces(P); CGR.seed = seed; CGR.n++; CGR.err = null;
  const A = P.roads.find(r => r.cls === 'AVE' && !r.diag) || P.roads[0], i = Math.round(A.n * .12), med = A.med / 2 + 3.5 / 2 + .5; let tx = A.xs[i + 2] - A.xs[i], tz = A.zs[i + 2] - A.zs[i]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  P.start = { x: A.xs[i] + tz * med, z: A.zs[i] - tx * med, yaw: Math.atan2(tx, tz) }; return P; }
function cgReload() { for (const [k, ch] of [...chunks]) { if (!ch.cg && !cgIn(ch.cx * CH.size, ch.cz * CH.size, -CH.size / 2)) continue; try { unloadChunk(ch); } catch (e) { try { const g = unloadChunkG(ch); while (!g.next().done); } catch (e2) { console.warn('city grid unload', e2); } } chunks.delete(k); } }
function cgSeed(n) { cgReload(); cgBuild(n > 0 ? n | 0 : 1 + Math.floor(Math.random() * 99991)); cgPlace(player); if (CGR.btn) CGR.btn.lbl(); try { const u = new URL(location.href); u.searchParams.set('seed', CGR.seed); history.replaceState(null, '', u); } catch (e) {} return cgInfo(); }
function cgPlace(P) { const S = CGR.plan && CGR.plan.start; if (!S || !P) return; P.pos.set(S.x, cgHill(S.x, S.z) + .1, S.z); P.vel.set(0, 0, 0); P.yaw = S.yaw; try { camYaw = S.yaw; } catch (e) {} CGR.placed = true; }
function cgInfo() { const P = CGR.plan; if (!P) return null; const by = k => P.roads.filter(r => r.cls === k); const len = L => Math.round(L.reduce((a, r) => a + r.L, 0));
  return { seed: P.seed, ms: P.ms, roads: { AVE: by('AVE').length, ST: by('ST').length, SIDE: by('SIDE').length, km: +(len(P.roads) / 1000).toFixed(2), curved: P.roads.filter(r => r.curved).length, diag: P.roads.filter(r => r.diag).length }, nodes: P.nodes.length, pieces: P.pieces.length,
    lots: P.lots.length, built: P.lots.filter(l => !l.empty).length, empty: P.lots.filter(l => l.empty).length, plazas: P.plazas.length, hill: { H: +P.hill.H.toFixed(1), R: Math.round(P.hill.R), grade: +(1.54 * P.hill.H / P.hill.R * 100).toFixed(1) }, over: P.over ? { H: P.over.H, span: Math.round(P.over.s3 - P.over.s0), ramp: Math.round(P.over.s1 - P.over.s0), grade: +(P.over.H / (P.over.s1 - P.over.s0) * 100).toFixed(1), peak: +(P.over.H / (P.over.s1 - P.over.s0) * 150).toFixed(1) } : null, stat: CGR.stat }; }
// (10 update, in play) the first frame: the plan + her start
function cgTick(P) { if (!CGR.on || !P) return; if (!CGR.plan) { try { cgBuild(CGR.seed); cgReload(); cgPlace(P); cgUI(); } catch (e) { CGR.err = String(e && e.message || e); console.warn('city grid', e); CGR.plan = { roads: [], nodes: [], lots: [], pieces: [], plazas: [], hill: null, over: null }; } } else if (!CGR.placed || (!CGR.free && !cgIn(P.pos.x, P.pos.z, -40))) cgPlace(P); }   /* (CGR.free: 12u's planet lets her walk off the patch, round the ball) */   /* (the game's own spawn runs after the first frame: she is put back on the patch) */
function cgUI() { if (CGR.btn) return; const b = document.createElement('button'); b.id = 'cgseed';
  b.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top) + 8px);left:50%;transform:translateX(-50%);z-index:60;padding:8px 14px;border-radius:12px;border:1px solid #5ff;background:rgba(10,14,30,.72);color:#bff;font:700 13px system-ui;letter-spacing:.06em';
  b.lbl = () => b.textContent = 'NEW SEED  (' + CGR.seed + ')'; b.lbl(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cgSeed(0); }); document.body.appendChild(b); CGR.btn = b; }
// the PLAN as a top-down MAP (a canvas data URL): roads by class (carriageway + sidewalks), junctions, lots, plazas, the hill's contours, the overpass
function cgMap(px = 1000) { const P = CGR.plan; if (!P) return null; const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), k = px / (2 * CGR.half), X = x => (x - CGR.C[0] + CGR.half) * k, Z = z => (z - CGR.C[1] + CGR.half) * k;
  g.fillStyle = '#1b1a26'; g.fillRect(0, 0, px, px);
  for (let q = 1; q <= 4; q++) { g.strokeStyle = 'rgba(120,200,140,' + (.18 + q * .06) + ')'; g.lineWidth = 1.5; g.beginPath(); const rr = P.hill.R * Math.sqrt(1 - Math.sqrt(q / 5)); g.arc(X(P.hill.x), Z(P.hill.z), rr * k, 0, 6.29); g.stroke(); }
  for (const pl of P.plazas) { g.fillStyle = '#3c3550'; g.beginPath(); g.arc(X(pl.x), Z(pl.z), pl.r * k, 0, 6.29); g.fill(); g.strokeStyle = '#ffc94a'; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); }
  for (const L of P.lots) { const hh = L.box * 1.5 * k; if (L.empty) { g.strokeStyle = 'rgba(200,190,230,.35)'; g.strokeRect(X(L.x) - hh, Z(L.z) - hh, hh * 2, hh * 2); continue; } const v = L.lvl[1]; g.fillStyle = v >= 6 ? '#8c7ab8' : v >= 4 ? '#6f6596' : '#575075'; g.fillRect(X(L.x) - hh, Z(L.z) - hh, hh * 2, hh * 2); }
  const line = (r, w, col) => { g.strokeStyle = col; g.lineWidth = Math.max(1, w * k); g.lineCap = 'butt'; g.beginPath(); for (let i = 0; i <= r.n; i += 2) { const x = X(r.xs[i]), z = Z(r.zs[i]); if (!i) g.moveTo(x, z); else g.lineTo(x, z); } g.lineTo(X(r.xs[r.n]), Z(r.zs[r.n])); g.stroke(); };
  const order = ['SIDE', 'ST', 'AVE']; for (const cl of order) for (const r of P.roads.filter(q => q.cls === cl && !q.lift)) line(r, cgHW(r) * 2, '#a9a4bc');
  for (const cl of order) for (const r of P.roads.filter(q => q.cls === cl && !q.lift)) line(r, (r.cls === 'AVE' ? 2 * CGR.cls.AVE.w + r.med : CGR.cls[r.cls].w), r.cls === 'AVE' ? '#2c2b3a' : r.cls === 'ST' ? '#34333f' : '#3d3c47');
  for (const r of P.roads.filter(q => q.cls === 'AVE')) line(r, Math.max(.8, r.med), '#7d9a7a');
  if (P.over) { const r = P.over.r; line(r, cgHW(r) * 2 + 2, '#ff4fb0'); line(r, CGR.cls.ST.w, '#46304a'); }
  for (const n of P.nodes) if (!n.under) { g.fillStyle = '#ffffff'; g.fillRect(X(n.x) - 1.5, Z(n.z) - 1.5, 3, 3); }
  g.fillStyle = '#5ff'; if (P.start) { g.beginPath(); g.arc(X(P.start.x), Z(P.start.z), 6, 0, 6.29); g.fill(); }
  g.fillStyle = '#fff'; g.font = '700 22px system-ui'; g.fillText('CITY GRID seed ' + P.seed + '  400 x 400 m', 16, 32); g.font = '15px system-ui';
  g.fillText('avenue (4 lanes + median)   street (2)   side street   lots: built / empty (outline)   plazas (gold)   hill contours (green)   overpass (pink)', 16, px - 14);
  return c.toDataURL('image/jpeg', .9); }
setTimeout(() => { if (window.JAX) { window.JAX.CGR = CGR; window.JAX.cgSeed = cgSeed; window.JAX.cgMap = cgMap; window.JAX.cgInfo = cgInfo; window.JAX.cgCells = () => { const P = player.pos; let n = 0, all = 0, vis = 0; const fam = {}; for (const c of cells.values()) { all++; const d = Math.hypot((c.i + .5) * CELL - P.x, (c.k + .5) * CELL - P.z); if (d < 60) { n++; if (c.idx >= 0) vis++; fam[c.fam] = (fam[c.fam] || 0) + 1; } } const fm = {}; for (const f of ['pj0', 'pj1', 'pj2', 'pj5', 'base']) try { const M = famMesh(f); fm[f] = M.count; } catch (e) {} return { all, near: n, nearShown: vis, fam, famCount: fm, appearing: appearing.length }; }; window.JAX.cgFloorAt = (x, z) => { const h = cgFloor(x, z, 99); return h === null ? 0 : h; }; }
  if (typeof perfRow !== 'function' || !CGR.on) return; const b = document.createElement('div'), l = () => { const I = cgInfo(); b.textContent = 'CITY GRID: ' + (CGR.err ? CGR.err : I ? 'seed ' + I.seed + ' -- ' + I.roads.AVE + ' avenues, ' + I.roads.ST + ' streets, ' + I.roads.SIDE + ' side, ' + I.nodes + ' junctions, ' + I.built + ' buildings / ' + I.empty + ' empty lots, ' + I.plazas + ' plazas, hill ' + I.hill.H + ' m (' + I.hill.grade + '%), overpass ' + (I.over ? I.over.H + ' m' : 'none') + ' -- plan ' + I.ms + ' ms, ' + I.stat.chunks + ' chunks, ' + I.stat.cells + ' cells' : '...'); }; l(); setInterval(l, 2000); perfRow('MISC', b); }, 0);

CGR_READY = true;
