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
/* OUT OF THE MART (12zn_out): the night alley carries the city streets too, behind the shop's front doors (MISC: MART: OUT TO THE CITY, next load) */
const RDJOIN = NA.sb && (() => { try { return localStorage.getItem('jax.martout') !== '0' && localStorage.getItem('jax.martdoor') !== '0'; } catch (e) { return true; } })();
/* THE CITY'S THINGS (places, downtown, rides, heroes, trouble, the cannon, the sky shop): in ?sb=street and in the city behind the alley's mart, the same table (Colin, Dec 24: "I went looking through the city and didn't see anything"). Perf MISC: THE ALLEY'S CITY: FULL / BARE (jax.alleycity) */
const CITYX = /[?&]sb=street\b/.test(location.search) || RDJOIN && (() => { try { return localStorage.getItem('jax.alleycity') !== 'BARE'; } catch (e) { return true; } })();
var RD = { night: (() => { try { return localStorage.getItem('jax.rdnight') === '1'; } catch (e) { return false; } })(), city: RDJOIN || /[?&]sb=street\b/.test(location.search) /* THE CITY STREETS (12z_street): the same kit, its own layout; every branch on it is off for the lap */, sb: /[?&]sb=(roads|street)\b/.test(location.search), drive: /[?&]sb=drive\b/.test(location.search) && (() => { try { return localStorage.getItem('jax.rdtrack') !== 'OFF'; } catch (e) { return true; } })(), on: false, built: false, roads: [], hash: null, terr: null, O: null, G: null, err: 0, buildMs: 0, draws: 0, tris: 0, q: 0, qMs: 0,
  meet: (() => { try { return localStorage.getItem('jax.rdmeet') !== 'OFF'; } catch (e) { return true; } })(), meetY: .1,
  bankK: (() => { try { const v = parseFloat(localStorage.getItem('jax.rdbank')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })() };
const RDK = { ds: 3, hw: 8, cellM: 12, kw: .35, kin: 1.0, lip: .15, kh: .3, apron: .2, drop: .55, bankR: 45, verge: 3, slope: 2.5, blendMin: 8, blendMax: 36, gs: 6, cell: 10,
  /* (pass 1 of THE LOOK, Colin's video) a RAISED grey slab .55 m over the grass: chunky ROUNDED red / white kerbs straddling each edge (.2 m tall), a concrete lip, a vertical side face */
  C: { asph: 0x7a7672, asph2: 0x6c6864, line: 0xf4f4f6, kerbA: 0xe02a34, kerbB: 0xf6f4f2, lip: 0x9a989e, face: 0x7c7a80, grass: 0x5e7c2c, grass2: 0x45631f, sand: 0xc8b48a, gravel: 0x7a7468, glow: 0xff3aa0 } };
if (RD.sb) { try { TRK.on = true; } catch (e) {} try { BIKE.city = true; } catch (e) {} }   /* the vehicles come along (05mt / 05m read these at run time) */

// ---- THE SPLINE: centripetal Catmull-Rom over [x, y, z, bank, hw], knots from the position; resampled by arc length
function rdSpline(pts, closed, ds) { const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))], dense = [];
  const span = closed ? n : n - 1;
  for (let i = 0; i < span; i++) { const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), d = (a, b) => Math.max(1e-3, Math.pow(Math.hypot(b[0] - a[0], b[2] - a[2], b[1] - a[1]), .5));
    const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), steps = Math.max(8, Math.ceil(Math.hypot(p2[0] - p1[0], p2[2] - p1[2]) / .5));
    for (let s = 0; s < steps; s++) { const t = t1 + (t2 - t1) * s / steps, o = [];
      for (let c = 0; c < 5; c++) { const A1 = (t1 - t) / (t1 - t0) * p0[c] + (t - t0) / (t1 - t0) * p1[c], A2 = (t2 - t) / (t2 - t1) * p1[c] + (t - t1) / (t2 - t1) * p2[c], A3 = (t3 - t) / (t3 - t2) * p2[c] + (t - t2) / (t3 - t2) * p3[c];
        const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; o.push((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2); }
      o.push(i + s / steps); dense.push(o); } }   /* channel 5: the span (which control point's flags) */
  dense.push(closed ? [...dense[0].slice(0, 5), n] : [...P(n - 1).slice(0, 5), n - 1]);
  const L = [0]; for (let i = 1; i < dense.length; i++) L.push(L[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1], dense[i][2] - dense[i - 1][2]));
  const tot = L[L.length - 1], N = Math.max(2, Math.round(tot / ds)), out = []; let j = 0;
  for (let k = 0; k < (closed ? N : N + 1); k++) { const s = tot * k / N; while (j < L.length - 2 && L[j + 1] < s) j++; const f = (s - L[j]) / Math.max(1e-6, L[j + 1] - L[j]), a = dense[j], b = dense[j + 1];
    out.push(a.map((v, c) => v + (b[c] - v) * f)); }
  return { s: out, len: tot }; }

// ---- A ROAD from points (local to O): samples X Y Z, the tangent TX TZ, the bank slope G, the half-width W; closed = a loop
/* IN SLICES (docs/WORLD.md): the heavy steps of laying a road world are generators (rdXG) that yield every ms or so; the old names run them in one go, as ever. RD.slow = somebody drives while it is being built (15w_world) */
function rdDrain(g) { let q; do q = g.next(); while (!q.done); return q.value; }
function rdRoad(pts, o = {}) { const O = RD.O, closed = o.closed !== false, sp = rdSpline(pts.map(p => [p[0], p[2] || 0, p[1], p[3] || 0, p[4] || RDK.hw]), closed, RDK.ds), S = sp.s, n = S.length;
  /* per-sample FLAGS from the control point that starts its span: WL = the walls (1 / 2 = a barrier on the - / + side, 4 / 8 = a tyre wall), NK = no kerb
     (1 / 2: a junction's mouth), BR = a bridge deck (the ground is not pulled to it; barriers both sides; pillars), LM = no lamps here */
  const WL = new Uint8Array(n), NK = new Uint8Array(n), BR = new Uint8Array(n), LM = new Uint8Array(n), DT = new Uint8Array(n), GP = new Uint8Array(n), LP = new Uint8Array(n), SC = new Int8Array(n);
  for (let i = 0; i < n; i++) { const f = (pts[Math.min(pts.length - 1, Math.floor(S[i][5] + 1e-6)) % pts.length] || [])[5] || {}; WL[i] = f.wl || 0; NK[i] = f.nk || 0; BR[i] = f.br ? 1 : 0; LM[i] = f.nolamp || f.dirt ? 1 : 0; DT[i] = f.dirt ? 1 : 0; GP[i] = f.gap ? 1 : 0; LP[i] = f.lip ? 1 : 0; SC[i] = f.sec ?? -1; }
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), TX = new Float32Array(n), TZ = new Float32Array(n), G = new Float32Array(n), W = new Float32Array(n), H = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = O.x + S[i][0]; Y[i] = O.y + S[i][1]; Z[i] = O.z + S[i][2]; W[i] = S[i][4]; }
  const at = i => closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i));
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; H[i] = Math.atan2(TX[i], TZ[i]); }
  /* the camber: the heading's turn rate (smoothed over ~+-12 m) signs + scales each point's bank (outside up) */
  const kap = new Float32Array(n); for (let i = 0; i < n; i++) { let d = H[at(i + 1)] - H[at(i - 1)]; d = Math.atan2(Math.sin(d), Math.cos(d)); kap[i] = d / (2 * RDK.ds); }
  const R = Math.round(12 / RDK.ds); for (let i = 0; i < n; i++) { let k = 0, c = 0; for (let j = -R; j <= R; j++) { const q = closed ? at(i + j) : i + j; if (q < 0 || q >= n) continue; const wt = 1 - Math.abs(j) / (R + 1); k += kap[q] * wt; c += wt; }
    G[i] = Math.max(-1, Math.min(1, (k / c) * RDK.bankR)) * Math.tan(S[i][3] * RD.bankK * Math.PI / 180); }
  for (let i = 0; i < n; i++) if (LP[i]) Y[i] += .55;   /* a JUMP LIP: a kick up before the gap */
  const r = { X, Y, Z, TX, TZ, G, W, WL, NK, BR, LM, DT, GP, LP, SC, n, closed, len: sp.len, segs: closed ? n : n - 1, E: i => W[i] + RDK.kw + RDK.apron, name: o.name || 'road' };
  RD.roads.push(r); return r; }
/* the surface's rise above the road's camber plane at |u| (the kerb lip, the apron's drop) */
function rdProf(au, w, nk) { if (au <= w - RDK.kin) return 0; if (au <= w + RDK.kw) { if (nk) return 0; const t = (au - (w - RDK.kin)) / (RDK.kin + RDK.kw); return RDK.kh * Math.pow(Math.sin(Math.PI * t), .55); }   /* the rounded kerb */
  if (au <= w + RDK.kw + RDK.apron) return 0; return -RDK.drop; }   /* the lip, then the slab's side face (the ground meets it .55 m down) */
const rdNK = (r, i, u) => r.NK[i] & (u < 0 ? 1 : 2);

// ---- THE MESHES: the road (one row of columns per sample, quads unshared along it) + the neon edge strips
/* KERB RUNS: per sample + side, the signed distance along the road to the nearest end of its kerb run (m; + = beside a kerb, - = past its end, clamped at 9).
   The shader rounds the pale edge band about each run's end with it (the band wraps the island noses, Colin's micro-detail refs) */
function rdKerbD(r) { if (r.KDs) return r.KDs; const n = r.n, out = [-1, 1].map(sd => { const bit = sd < 0 ? 1 : 2, on = new Uint8Array(r.segs), D = new Float32Array(n); for (let i = 0; i < r.segs; i++) on[i] = !(r.NK[i] & bit) && !r.GP[i] && !r.DT[i] ? 1 : 0;
    const loop = r.segs === n, seg = i => loop ? on[((i % n) + n) % n] : i < 0 || i >= r.segs ? 2 : on[i];   /* (2 = the road's own end: no nose there) */
    for (let i = 0; i < n; i++) { const a = seg(i - 1), b = seg(i); if ((a === 0 && b === 1) || (a === 1 && b === 0)) { D[i] = 0; continue; } const me = b === 2 ? a : b; let q = 1; for (; q <= 3; q++) if ((seg(i + q) !== me && seg(i + q) !== 2) || (seg(i - 1 - q) !== me && seg(i - 1 - q) !== 2)) break; D[i] = (me ? 1 : -1) * Math.min(9, q * RDK.ds); } return D; }); return r.KDs = out; }
/* ONE SMOOTH SURFACE: the pieces share no corners, so each was lit flat (you could see the polygons on banks + crests): every corner takes the mean normal of all the
   corners at its spot that face nearly its way (within ~17 deg: the kerb's roll + the slab's edges stay crisp) */
function* rdSmoothG(g) { const p = g.attributes.position.array, n = g.attributes.normal.array, N = p.length / 3, M = new Map(), o = new Float32Array(n.length); let w = 0; for (let i = 0; i < N; i++) { if (!(i % 1500)) yield; const k = Math.round(p[i * 3] * 50) + ',' + Math.round(p[i * 3 + 1] * 50) + ',' + Math.round(p[i * 3 + 2] * 50), L = M.get(k); if (L) L.push(i); else M.set(k, [i]); }
  for (const L of M.values()) for (const i of L) { if (!(++w % 2500)) yield; const a = n[i * 3], b = n[i * 3 + 1], c = n[i * 3 + 2]; let x = 0, y = 0, z = 0; for (const j of L) if (a * n[j * 3] + b * n[j * 3 + 1] + c * n[j * 3 + 2] > .955) { x += n[j * 3]; y += n[j * 3 + 1]; z += n[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; o[i * 3] = x / l; o[i * 3 + 1] = y / l; o[i * 3 + 2] = z / l; }
  n.set(o); g.attributes.normal.needsUpdate = true; }
const rdRoadGeo = (r, lean) => rdDrain(rdRoadGeoG(r, lean));
function* rdRoadGeoG(r, lean) { const KD = typeof TA !== 'undefined' && TA.on && !r.grey ? .6 : 1;   /* (12zr) the modelled kerb blocks stand over the drawn strip near the camera: it sits lower. The driven shape (rdProf) is unchanged */ const C = RDK.C, pos = [], col = [], idx = [], wet = [], rdc = [], rex = [], KDs = rdKerbD(r), LN = rdLine(r), ED = typeof rdEdge === 'function' ? rdEdge(r) : null, c = new THREE.Color(); let wk = 0, lw = 0, lj = 0; const push = (x, y, z, hex, k) => { c.setHex(hex); pos.push(x, y, z); col.push(c.r * k, c.g * k, c.b * k); wet.push(wk); return pos.length / 3 - 1; };
  /* the cross-section, - side to + side: [u, dy (null = the profile), band colour key to the next column]. The kerb is 7 columns (a rounded top); the slab's side
     face is a vertical band (the same u, dy 0 -> -.65); a deck's face drops further (its underside is the roadside's) */
  const half = (w, dk, sd, nk) => { const K = []; const fb = dk ? -.65 : -.65; if (lean) return [[(w + RDK.kw + RDK.apron) * sd, fb, 'face'], [(w + RDK.kw + RDK.apron) * sd, 0, nk ? 'asph' : 'kerb'], [(w - RDK.kin) * sd, 0, 'asph']];   /* (the FAR road: a flat kerb, 5 strips for 15) */
    K.push([w + RDK.kw + RDK.apron, fb, 'face'], [w + RDK.kw + RDK.apron, 0, 'lip'], [w + RDK.kw, 0, nk ? 'asph' : 'kerb']);
    for (let q = 1; q < 4; q++) K.push([w + RDK.kw - (RDK.kin + RDK.kw) * q / 4, null, nk ? 'asph' : 'kerb']);   /* (4 facets: the tube still reads round) */
    K.push([w - RDK.kin, 0, 'asph']);   /* (no white edge line: his track has none) */
    return K.map(([u, dy, k]) => [u * sd, dy, k]); };
  for (let i = 0; i < r.segs; i++) { const a = i, b = (i + 1) % r.n, wa = r.W[a], wb = r.W[b], dk = r.BR[a]; if (!(i % 24)) yield; if (r.GP[a]) continue;   /* a JUMP GAP: no road */
    const colsFor = w => { const L = half(w, dk, -1, r.NK[a] & 1), R = half(w, dk, 1, r.NK[a] & 2).reverse().map(([u, dy], q, arr) => [u, dy, q < arr.length - 1 ? arr[q + 1][2] : null]);
      /* R reversed: its band keys shift by one (a band's key belongs to its inner column) */ return lean ? [...L, ...R] : [...L, [-.09, 0, 'dash'], [.09, 0, 'asph'], ...R]; };
    const UA = colsFor(wa), UB = colsFor(wb), kerb = (i % 2) ? C.kerbB : KD < 1 ? 0xe04a2c : C.kerbA, n1 = Math.sin(i * 12.9898) * 43758.5453, k = .98; void n1;   /* (one tone for the whole road: it was a random one per 3 m piece, the STRIPES Colin saw; the shader's own wear varies it) */
    const AS = r.DT[a] ? 0x7c5436 : r.grey ? 0x8c9098 : C.asph, FC = r.DT[a] ? 0x5a3e2a : C.face;   /* dirt: brown, no kerbs (tyres line it); the side road: pale grey */
    const hexOf = key => key === 'face' ? [FC, .9] : key === 'lip' ? [r.DT[a] ? 0x6a4a32 : C.lip, lw ? .3 : !r.DT[a] && (r.NK[a] & (UA[lj][0] < 0 ? 1 : 2)) && !r.grey ? .55 : 1] : key === 'kerb' ? [kerb, 1] : key === 'line' ? [C.line, 1] : [AS, k];   /* (the centre dashes are painted by the shader) */
    const gone = ED ? [edgMiss(r, i, -1), edgMiss(r, i, 1)] : [false, false];   /* (a kerb stone that is missing: only its low bed is drawn) */
    const vt = (s, u, w, dy) => { const nx = -r.TZ[s], nz = r.TX[s], au = Math.abs(u); return [r.X[s] + nx * u, r.Y[s] + u * r.G[s] + (dy === null ? rdProf(au, w, rdNK(r, s, u)) * (gone[u < 0 ? 0 : 1] ? .16 : KD) : dy), r.Z[s] + nz * u]; };
    for (let j = 0; j < UA.length - 1; j++) { const key = UA[j][2]; if (!key) continue; lw = r.WL[a] & (UA[j][0] < 0 ? 1 : 2);   /* the lip under a wall: a dark contact line */ wk = key === 'asph' || key === 'dash' || key === 'line' ? (r.DT[a] ? -1 : 1) : key === 'kerb' ? 2 : 0;   /* 1 = asphalt, -1 = the mud, 2 = the kerb (the puddles run up over it), 0 = lip / face */ lj = j; const [hex, kk] = hexOf(key), p0 = vt(a, UA[j][0], wa, UA[j][1]), p1 = vt(a, UA[j + 1][0], wa, UA[j + 1][1]), p2 = vt(b, UB[j + 1][0], wb, UB[j + 1][1]), p3 = vt(b, UB[j][0], wb, UB[j][1]);
      const i0 = push(...p0, hex, kk), i1 = push(...p1, hex, kk), i2 = push(...p2, hex, kk), i3 = push(...p3, hex, kk); idx.push(i0, i1, i2, i0, i2, i3); const sa = i * RDK.ds, sb = sa + RDK.ds; rdc.push(UA[j][0], UA[j][0] - LN[a], wa - RDK.kin, sa, UA[j + 1][0], UA[j + 1][0] - LN[a], wa - RDK.kin, sa, UB[j + 1][0], UB[j + 1][0] - LN[b], wb - RDK.kin, sb, UB[j][0], UB[j][0] - LN[b], wb - RDK.kin, sb); { const um = (UA[j][0] + UA[j + 1][0]) / 2, Kd = KDs[um < 0 ? 0 : 1], ka = Kd[a], kb = Kd[b], pf = r.pfA ? r.pfA[a] : r.grey ? 0 : r.noLine ? -1 : r.noCentre ? 1 : 2; rex.push(ka, pf, ka, pf, kb, pf, kb, pf);
          if (ED) { const q = wet.length - 4, x = rex.length - 8, sw = wk < 0 ? -.4 : .4, sp = pf < 0 ? -.4 : .4, S = ED.S[um < 0 ? 0 : 1]; wet[q] += sw * ED.E[a]; wet[q + 1] += sw * ED.E[a]; wet[q + 2] += sw * ED.E[b]; wet[q + 3] += sw * ED.E[b]; rex[x + 1] += sp * S[a]; rex[x + 3] += sp * S[a]; rex[x + 5] += sp * S[b]; rex[x + 7] += sp * S[b]; } } } }
  /* (12zzzzzz_edges) the fractions above: how near an open end, does this side meet ground; + slipped slabs and stones, in this same mesh */
  if (ED && !lean) edgLoose(r, (a, b, c2, d, hex, k, tar) => { wk = tar; const q = [a, b, c2, d].map(p => push(...p, hex, k)); idx.push(q[0], q[1], q[2]); if (d !== c2) idx.push(q[0], q[2], q[3]); for (let j = 0; j < 4; j++) { rdc.push(3 + a[0] % 1, 3, 9, 1.5 + a[2] % 1); rex.push(-9, 0); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aWet', new THREE.Float32BufferAttribute(wet, 1)); g.setAttribute('aRd', new THREE.Float32BufferAttribute(rdc, 4));   /* (across, off the racing line, half-width, along) m */ g.setAttribute('aEx', new THREE.Float32BufferAttribute(rex, 2));   /* (along to the kerb run's end; paint: 0 the grey side road, 1 no centre line, 2 all) */ yield; g.setIndex(idx); g.computeVertexNormals(); yield* rdSmoothG(g); yield;
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); h.setAttribute('color', new THREE.Float32BufferAttribute([], 3)); h.setIndex([]);
  yield* rdBakeG(g.attributes.position.array, g.attributes.color.array); return [g, h]; }

// ---- THE SPATIAL HASH: every segment in the RDK.cell m cells its footprint (+ the apron) touches
function rdHash() { const M = new Map(), c = RDK.cell; RD.roads.forEach((r, ri) => { for (let i = 0; i < r.segs; i++) { const b = (i + 1) % r.n, e = Math.max(r.E(i), r.E(b)) + .5;
    const x0 = Math.floor((Math.min(r.X[i], r.X[b]) - e) / c), x1 = Math.floor((Math.max(r.X[i], r.X[b]) + e) / c), z0 = Math.floor((Math.min(r.Z[i], r.Z[b]) - e) / c), z1 = Math.floor((Math.max(r.Z[i], r.Z[b]) + e) / c);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const K = x * 73856093 ^ z * 19349663; let L = M.get(K); if (!L) M.set(K, L = []); L.push(ri, i); } } }); RD.hash = M; }
/* the road surface under (x, z): the highest one at or below y + .3 (an overpass over a road: the right deck); out = { h, u, w, ri, i, t } or null */
const _rdHit = { h: 0, u: 0, w: 0, ri: 0, i: 0, t: 0 };
function rdRoadAt(x, z, y, out = _rdHit) { if (!RD.hash) return null; const L = RD.hash.get(Math.floor(x / RDK.cell) * 73856093 ^ Math.floor(z / RDK.cell) * 19349663); if (!L) return null;
  let best = -1e9, got = false, bk = false; const lim = y + .3;
  for (let q = 0; q < L.length; q += 2) { const r = RD.roads[L[q]], i = L[q + 1]; if (r.GP[i]) continue; const b = (i + 1) % r.n, sx = r.X[b] - r.X[i], sz = r.Z[b] - r.Z[i], l2 = sx * sx + sz * sz || 1;
    /* t: where (x, z) sits on the lateral line through the INTERPOLATED frame (c(t) = A + S t, tangent T0 + dT t): (p - c(t)) . T(t) = 0, a quadratic --
       the mesh's rows lie on those lines, and on a curve's outside the fanned normals cover the wedge between two segments */
    const px = x - r.X[i], pz = z - r.Z[i], dtx = r.TX[b] - r.TX[i], dtz = r.TZ[b] - r.TZ[i], qa = -(sx * dtx + sz * dtz), qb = px * dtx + pz * dtz - (sx * r.TX[i] + sz * r.TZ[i]), qc = px * r.TX[i] + pz * r.TZ[i];
    let t; if (Math.abs(qa) < 1e-9) t = -qc / qb; else { const D = qb * qb - 4 * qa * qc; if (D < 0) continue; const sq = Math.sqrt(D), t1 = (-qb + sq) / (2 * qa), t2 = (-qb - sq) / (2 * qa); t = t1 >= -1e-3 && t1 <= 1.001 ? t1 : t2; }
    if (!(t >= -1e-3 && t <= 1.001)) continue; void l2;
    const nx = -(r.TZ[i] + dtz * t), nz = r.TX[i] + dtx * t, nl = hyp2(nx, nz) || 1, cx = r.X[i] + sx * t, cz = r.Z[i] + sz * t, u = ((x - cx) * nx + (z - cz) * nz) / nl;
    const w = r.W[i] + (r.W[b] - r.W[i]) * t, au = Math.abs(u); if (au > w + RDK.kw + RDK.apron) continue;
    const h = r.Y[i] + (r.Y[b] - r.Y[i]) * t + u * (r.G[i] + (r.G[b] - r.G[i]) * t) + rdProf(au, w, rdNK(r, i, u)); let bank = false; if (h > lim) { if ((got && !bk) || !RD.meet || h > lim + 3.8 || (r.BR[i] && r.BR[b]) || rdTerrAt(x, z) < h - 4) continue; bank = true; }   /* under a road that lies on its bank there is no way through: the road itself is the ground, unless a real one is found below (a deck's underside stays open) */ else if (bk) { bk = false; best = -1e9; } if (h <= best) continue; bk = bank;
    best = h; got = true; out.h = h; out.u = u; out.w = w; out.ri = L[q]; out.i = i; out.t = t; }
  return got ? out : null; }

// ---- THE GROUND MEETS THE ROAD (Colin, 2595: 'if I drive onto the street from the side I'll be halfway through the street'). It stood .55 m below the slab all along,
//      1-3 m where the relax pulled a bank down: every crossing was a ledge, and past ~1.2 m a wheel's query missed the road and drove on the ground UNDER it. Now the
//      6 m grid is fitted to the road: beside every edge but a deck's + a pond's, up to RD.meetY under the lip, and nowhere above the asphalt (that one has the last word)
function* rdMeetG(H, T) { const P = [], O = RD.O; const tri = (x, z) => { const fx = (x - T.x0) / T.gs, fz = (z - T.z0) / T.gs, j = Math.floor(fx), k = Math.floor(fz); if (j < 1 || k < 1 || j >= T.nx - 2 || k >= T.nz - 2) return null; const u = fx - j, v = fz - k, a = k * T.nx + j;
    return u + v <= 1 ? [a, a + 1, a + T.nx, 1 - u - v, u, v] : [a + T.nx + 1, a + T.nx, a + 1, u + v - 1, 1 - u, 1 - v]; };
  const add = (x, z, y, up) => { const t = tri(x, z); if (t) P.push(t[0], t[1], t[2], t[3], t[4], t[5], y, up, 1 / (t[3] * t[3] + t[4] * t[4] + t[5] * t[5])); };
  for (const pass of [1, 0]) for (const r of RD.roads) for (let i = 0; i < r.n; i++) { if (!(i % 24)) yield; const b = Math.min(r.n - 1, i + 1); if ((r.BR[i] && r.BR[b]) || r.GP[i]) continue; const E = r.E(i), nx = -r.TZ[i], nz = r.TX[i];
    for (const h of [0, .5]) { if (h && (b === i || r.BR[b] || r.GP[b])) continue; const X = r.X[i] + (r.X[b] - r.X[i]) * h, Z = r.Z[i] + (r.Z[b] - r.Z[i]) * h, Y = r.Y[i] + (r.Y[b] - r.Y[i]) * h, G = r.G[i] + (r.G[b] - r.G[i]) * h;
      if (pass) { for (const sd of [-1, 1]) { for (const [o, dy] of [[.15, 0], [1.4, .06]]) { const u = sd * (E + o), x = X + nx * u, z = Z + nz * u; if (rdLapWater(x, z) > .3) continue; const q = rdRoadAt(x, z, 1e5, _rdMt); if (q) continue; add(x, z, Y + sd * E * G - RD.meetY - dy, 1); } } }
      else { const n = Math.ceil(E * 2 / 1.1); for (let q = 0; q <= n; q++) { const u = -E + 2 * E * q / n; add(X + nx * u, Z + nz * u, Y + u * G - (Math.abs(u) > E - .5 ? .06 : .12), 0); } } } }
  for (let k = 2; k < T.nz - 2; k++) for (let j = 2; j < T.nx - 2; j++) { if (j === 2) yield; const x = T.x0 + j * T.gs, z = T.z0 + k * T.gs, q = rdRoadAt(x, z, 1e5, _rdMt); if (!q) continue; const r = RD.roads[q.ri]; if (r.BR[q.i] && r.BR[(q.i + 1) % r.n]) continue; add(x + 1e-3, z + 1e-3, q.h - .14, 0); }   /* + the grid's own corners: a peak between two samples */
  const n = P.length / 9; for (let it = 0; it < 60; it++) { yield; const last = it >= 42; for (let q = 0; q < n; q++) { const o = q * 9, up = P[o + 7]; if (last && up) continue; const h = H[P[o]] * P[o + 3] + H[P[o + 1]] * P[o + 4] + H[P[o + 2]] * P[o + 5], e = P[o + 6] - h; if (up ? e <= 0 : e >= 0) continue; const k = e * P[o + 8]; H[P[o]] += k * P[o + 3]; H[P[o + 1]] += k * P[o + 4]; H[P[o + 2]] += k * P[o + 5]; } } void O; }
const _rdMt = { h: 0, u: 0, w: 0, ri: 0, i: 0, t: 0 };
// ---- THE GROUND: a heightfield over the roads' box + a margin; every node takes the nearest road's pull (rasterised per segment)
function rdTerrain() { return rdDrain(rdTerrainG()); }
function* rdTerrainG() { const M = RD.margin || 46, gs = RDK.gs, O = RD.O; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const r of RD.roads) for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.X[i]); x1 = Math.max(x1, r.X[i]); z0 = Math.min(z0, r.Z[i]); z1 = Math.max(z1, r.Z[i]); }
  x0 -= M; x1 += M; z0 -= M; z1 += M; if (RD.flushW != null) x0 = RD.flushW - 4;   /* at the drive lot: the ground starts 4 m under the lot's floor */
  const nx = Math.ceil((x1 - x0) / gs) + 1, nz = Math.ceil((z1 - z0) / gs) + 1, N = nx * nz;
  const nat = RD.nat /* (12zzz_peak) a page's own hills */ || ((x, z) => Math.max(O.y - .75, O.y + 1.3 * Math.sin((x - O.x) * .031 + 1.3) * Math.cos((z - O.z) * .027) + .6 * Math.sin((x - O.x) * .07 + (z - O.z) * .05) - .4));   /* (held above the water: no stray puddle-lakes inland) */
  const Hh = new Float32Array(N), D = new Float32Array(N).fill(1e9), EH = new Float32Array(N), US = new Float32Array(N);
  for (const r of RD.roads) for (let i = 0; i < r.segs; i++) { if (!(i % 24)) yield; const b = (i + 1) % r.n; if ((r.BR[i] && r.BR[b]) || r.GP[i]) continue;   /* a deck / a gap: the ground runs on under it */
    const E = r.E(i), rad = E + RDK.verge + RDK.blendMax + 2, sx = r.X[b] - r.X[i], sz = r.Z[b] - r.Z[i], l2 = sx * sx + sz * sz || 1;
    const ia = Math.max(0, Math.floor((Math.min(r.X[i], r.X[b]) - rad - x0) / gs)), ib = Math.min(nx - 1, Math.ceil((Math.max(r.X[i], r.X[b]) + rad - x0) / gs));
    const ka = Math.max(0, Math.floor((Math.min(r.Z[i], r.Z[b]) - rad - z0) / gs)), kb = Math.min(nz - 1, Math.ceil((Math.max(r.Z[i], r.Z[b]) + rad - z0) / gs));
    for (let k = ka; k <= kb; k++) for (let j = ia; j <= ib; j++) { const x = x0 + j * gs, z = z0 + k * gs; let t = ((x - r.X[i]) * sx + (z - r.Z[i]) * sz) / l2; t = Math.max(0, Math.min(1, t));
      const cx = r.X[i] + sx * t, cz = r.Z[i] + sz * t, d = Math.hypot(x - cx, z - cz), id = k * nx + j; if (d >= D[id]) continue;
      const nxx = -r.TZ[i], nzz = r.TX[i], u = (x - cx) * nxx + (z - cz) * nzz, sd = u < 0 ? -1 : 1, y = r.Y[i] + (r.Y[b] - r.Y[i]) * t, g = r.G[i] + (r.G[b] - r.G[i]) * t;
      const kE = r.W[i] + RDK.kw; D[id] = d; US[id] = kE; Hh[id] = y + u * g;   /* under the road: its camber plane here */
      EH[id] = y + sd * Math.min(Math.max(Math.abs(u), kE), kE + RDK.apron + RDK.verge) * g; /* the runoff: the camber carried out, held flat past the runoff band */ } }
  /* the height: under the road = 50 cm below its camber plane; the runoff band = 15 cm below the plane carried out; then a smooth embankment / cutting to the hills */
  const C = RDK.C, col = new Float32Array(N * 3), cc = new THREE.Color(), cg = new THREE.Color(), cv = new THREE.Color(), FX = new Uint8Array(N);
  for (let k = 0; k < nz; k++) for (let j = 0; j < nx; j++) { if (!(j % 90)) yield; const id = k * nx + j, x = x0 + j * gs, z = z0 + k * gs, kE = US[id], d = D[id];
    const de = Math.min(RD.flushW != null ? 1e9 : j, k, nx - 1 - j, nz - 1 - k) * gs, sh = Math.max(0, Math.min(1, 1 - (de - 4) / 34)), n0 = RD.nat ? RD.nat(x, z) : nat(x, z) + (O.y - 4.5 - nat(x, z)) * sh * sh * (3 - 2 * sh);   /* the SHORE: the hills sink into the water round the island */
    const wet = rdLapWater(x, z); let h = wet ? Math.min(n0, O.y - 3.6 + (1 - wet) * 2.4) : n0, gr = 0;
    if (d < 1e8 && !(wet > .9 && d > kE + RDK.apron + .6)) { const plane = Hh[id], eh = EH[id] - RDK.drop;   /* the grass meets the slab's foot */
      if (d <= kE + RDK.apron + .3) h = plane - RDK.drop - .07;
      else if (d <= kE + RDK.apron + RDK.verge) h = eh;
      else { const bw = Math.max(RDK.blendMin, Math.min(RDK.blendMax, Math.abs(eh - n0) * RDK.slope * 1.5))   /* (smoothstep's steepest is 1.5x its mean: x 1.5 keeps it to 1 : slope) */, f = Math.min(1, (d - kE - RDK.apron - RDK.verge) / bw), s = f * f * (3 - 2 * f); h = eh + (n0 - eh) * s; }
      gr = d <= kE + RDK.apron + RDK.verge ? 1 : Math.max(0, 1 - (d - kE - RDK.apron - RDK.verge) / 3); }
    FX[id] = wet > .9 || d >= 1e8 || d <= kE + RDK.apron + .6 || (d > kE + RDK.apron + RDK.verge && h === n0) ? 1 : 0;   /* pinned: the road's footprint, the far hills */
    if (RD.flushW != null && x < RD.flushW + 8 && d > kE + RDK.apron + .25) { const f = Math.max(0, Math.min(1, (x - RD.flushW - 2) / 6)); h = RD.lotY - .05 + (h - RD.lotY + .05) * f * f * (3 - 2 * f); FX[id] = x < RD.flushW + 2 ? 1 : FX[id]; }   /* flush with the lot's floor */
    if ((j === 0 && RD.flushW == null) || k === 0 || j === nx - 1 || k === nz - 1) { h = O.y - 6; FX[id] = 1; }   /* the island's edge: under the water */
    if (RD.carve) { const c = RD.carve(x, z); if (c === true) EH[id] = 1e9; else if (c !== null && c < h) { h = c; FX[id] = 1; } }   /* (12zzt) the fun track's gaps: open down to the water */
    Hh[id] = h; const nn = Math.sin(j * 12.9898 + k * 78.233) * 43758.5453, r1 = nn - Math.floor(nn), m = .7 + r1 * .45, patch = Math.min(1, Math.max(0, .5 + .45 * Math.sin(x * .09) * Math.cos(z * .11) + .35 * Math.sin(x * .31 + z * .23)));   /* grass: patchy + speckled */
    cg.setHex(C.grass).lerp(cv.setHex(C.grass2), patch); void gr; col[id * 3] = cg.r * m; col[id * 3 + 1] = cg.g * m; col[id * 3 + 2] = cg.b * m; }
  /* the BEACH: sand where the ground runs down to the water (after the relax, below) */
  /* RELAX the free ground (the runoff + the blends) between the pinned nodes (SOR on Laplace): where two roads at different heights come close (an overpass's ramp
     by the road below) the ground slopes smoothly between them instead of stepping where the nearest road changes */
  for (let it = 0; it < 90; it++) for (let k = (yield, 1); k < nz - 1; k++) for (let j = 1, id = k * nx + 1; j < nx - 1; j++, id++) { if (FX[id]) continue; const avg = (Hh[id - 1] + Hh[id + 1] + Hh[id - nx] + Hh[id + nx]) * .25; Hh[id] += 1.7 * (avg - Hh[id]); }
  if (RD.meet) { const t0 = performance.now(); yield* rdMeetG(Hh, { x0, z0, nx, nz, gs }); RD.meetMs = Math.round(performance.now() - t0); }
  yield; if (RD.after) { const T = { x0, z0, nx, nz, gs }; if (RD.slow && RD.afterG) yield* RD.afterG(Hh, T); else RD.after(Hh, T); }   /* (12zzt) */
  { const cs = new THREE.Color(C.sand); for (let id = 0; id < N; id++) { if (!(id % 3000)) yield; const f = Math.max(0, Math.min(1, (O.y - 1.05 - Hh[id]) / .4), rdLapBeach(x0 + (id % nx) * gs, z0 + Math.floor(id / nx) * gs));   /* SAND: a wide pale beach round the ponds + channels (his sandy rims), and down to the sea */ if (f > 0) { col[id * 3] += (cs.r - col[id * 3]) * f; col[id * 3 + 1] += (cs.g - col[id * 3 + 1]) * f; col[id * 3 + 2] += (cs.b - col[id * 3 + 2]) * f; } } }
  yield; const pos = new Float32Array(N * 3); for (let k = 0; k < nz; k++) for (let j = 0; j < nx; j++) { const id = k * nx + j; pos[id * 3] = x0 + j * gs; pos[id * 3 + 1] = Hh[id]; pos[id * 3 + 2] = z0 + k * gs; }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let q = 0;
  const hid = id => Hh[id] < O.y - 2.1 || (D[id] < US[id] - .9 && Hh[id] > EH[id] - 1.2);   /* a cell drawn for nothing: deep under the (opaque) sea, or right under the road's own slab */
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < nx - 1; j++) { const a = k * nx + j, b = a + 1, c2 = a + nx, d2 = c2 + 1; if (hid(a) && hid(b) && hid(c2) && hid(d2)) continue; idx[q++] = a; idx[q++] = c2; idx[q++] = b; idx[q++] = b; idx[q++] = c2; idx[q++] = d2; }   /* the split: a-b-c / b-d-c (rdTerrAt uses the same) */
  yield* rdBakeG(pos, col); rdWarm(col); yield; const uvA = new Float32Array(N * 2); for (let id = 0; id < N; id++) { uvA[id * 2] = pos[id * 3] / 3; uvA[id * 2 + 1] = pos[id * 3 + 2] / 3; } for (let q = 0; q < col.length; q++) col[q] = Math.min(1, col[q] * 1.25);
  const g = new THREE.BufferGeometry(); g.setAttribute('uv', new THREE.BufferAttribute(uvA, 2)); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx.subarray(0, q), 1)); yield; g.computeVertexNormals(); yield;
  RD.terr = { x0, z0, nx, nz, gs, H: Hh, D, kE: US }; return g; }
/* the ground's height at (x, z): the mesh's own triangle; -1e9 off the plateau */
/* the plan's WATER at world (x, z): 1 inside a pond / a jump channel, fading to 0 over its rim */
/* the GREY SIDE ROAD (02): T'd into the pit straight at both ends (its mouths 1 cm under it, the pit straight's kerb opened there) */
function rdLapSide(A) { const L = RDLAP, c = Math.cos(RD.lapRot), sn = Math.sin(RD.lapRot), O = RD.O, pts = [];
  for (const [x, y] of L.side) { const X = (x - L.cx) * L.s, Z = (y - L.cy) * L.s, wx = X * c - Z * sn, wz = X * sn + Z * c, h = rdRoadAt(O.x + wx, O.z + wz, 1e6); pts.push([wx, wz, (h ? h.h : A.Y[0]) - O.y - .015, 0, 6.8 * RDSZ.w, { nk: 3, nolamp: 1 }]); }
  for (let k = 1; k < pts.length - 1; k++) pts[k][2] = Math.min(pts[0][2], pts[pts.length - 1][2]);
  for (const k of [0, pts.length - 1]) { const h = rdRoadAt(O.x + pts[k][0], O.z + pts[k][1], 1e6); if (!h || h.ri !== 0) continue; const bit = h.u < 0 ? 1 : 2; for (let q = -4; q <= 4; q++) { const i = (h.i + q + A.n) % A.n; A.NK[i] |= bit; A.WL[i] &= ~(bit | bit * 4); } }
  const B = rdRoad(pts, { closed: false, name: 'side' }); B.grey = true; B.noCentre = false; B.NK.fill(3); return B; }
function rdLapBeach(x, z) { if (!RD.lapWater) return 0; const L = RDLAP, c = Math.cos(-RD.lapRot), s = Math.sin(-RD.lapRot), X = (x - RD.O.x) * c - (z - RD.O.z) * s, Z = (x - RD.O.x) * s + (z - RD.O.z) * c, px = X / L.s + L.cx, py = Z / L.s + L.cy; let w = 0;
  for (const [cx, cy, rx, ry] of L.ponds) { const q = Math.hypot((px - cx) / rx, (py - cy) / ry); w = Math.max(w, Math.min(1, (1.2 - q) / .08)); }
  for (const [cx, cy, hl, hw] of L.channels) { const q = Math.max(Math.abs(px - cx) / hl, Math.abs(py - cy) / hw); w = Math.max(w, Math.min(1, (1.2 - q) / .1)); } return Math.max(0, w); }   /* the plan's BEACH: a sandy rim out to ~1.2x a pond's edge, fading by 1.34x */
function rdLapWater(x, z) { if (!RD.lapWater) return 0; const L = RDLAP, c = Math.cos(-RD.lapRot), s = Math.sin(-RD.lapRot), X = (x - RD.O.x) * c - (z - RD.O.z) * s, Z = (x - RD.O.x) * s + (z - RD.O.z) * c, px = X / L.s + L.cx, py = Z / L.s + L.cy; let w = 0;
  for (const [cx, cy, rx, ry] of L.ponds) { const q = Math.hypot((px - cx) / rx, (py - cy) / ry); w = Math.max(w, Math.min(1, (1.08 - q) / .16)); }
  for (const [cx, cy, hl, hw] of L.channels) { const q = Math.max(Math.abs(px - cx) / hl, Math.abs(py - cy) / hw); w = Math.max(w, Math.min(1, (1.05 - q) / .12)); } return Math.max(0, w); }
function rdTerrAt(x, z) { const T = RD.terr; if (!T) return -1e9; const fx = (x - T.x0) / T.gs, fz = (z - T.z0) / T.gs, j = Math.floor(fx), k = Math.floor(fz);
  if (j < 0 || k < 0 || j >= T.nx - 1 || k >= T.nz - 1) return -1e9; const u = fx - j, v = fz - k, a = k * T.nx + j, H = T.H;
  return u + v <= 1 ? H[a] + (H[a + 1] - H[a]) * u + (H[a + T.nx] - H[a]) * v : H[a + T.nx + 1] + (H[a + T.nx] - H[a + T.nx + 1]) * (1 - u) + (H[a + 1] - H[a + T.nx + 1]) * (1 - v); }

// ---- THE HOOKS: groundUnder (03_fx) + the drive part's surfaces
function rdGroundAt(x, z, y) { if (!RD || !RD.on) return -1e9; const t0 = performance.now(); RD.q++; let top = -1e9; const r = rdRoadAt(x, z, y); if (r) top = r.h;
  const g = rdTerrAt(x, z); if (g > top && (g <= y + .3 || (RD.meet && top < -1e8 && y > g - 8))) top = g;   /* (a wheel or a foot that dipped INTO the ground is still on it: this answered the city street, 120 m down, and a car stayed buried) */ RD.qMs += performance.now() - t0; return top; }
/* her body's box (07 overlaps): the highest road / ground top under its 4 corners, up to her head + 1 m (a deck overhead is not it), as one column */
function rdOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { if (!RD || !RD.on) return; let h = -1e9; for (const x of [minx, maxx]) for (const z of [minz, maxz]) { const g = rdGroundAt(x, z, maxy + 1); if (g > h) h = g; }
  if (h > miny + .005) out.push(minx, RD.O.y - 60, minz, maxx, h, maxz); }
function rdSurf(x, z) { if (!RD || !RD.on || !RD.terr || (RD.flushW != null && x < RD.flushW)) return undefined;   /* (in the lot: the lot's own patches decide) */ const r = rdRoadAt(x, z, 1e6); if (r && Math.abs(r.u) <= r.w + RDK.kw) return RD.roads[r.ri].DT[r.i] ? 'dirt' : rdWetness(x, z) > .55 ? 'wet' : null; return rdTerrAt(x, z) > -1e8 ? RD.city ? null : 'dirt' : undefined; }

// ---- PIECE 2: THE PIECES (a turtle that lays control points) -- straight, sweeper (a long banked arc), hairpin, chicane, S-bend, crest / dip; each takes
//      { bank: deg, wall: 'out' | 'in' | 'both', tyres: 'out' | 'in', dy: m (climb over the piece), nolamp }. A turn's + sign turns from +z toward +x (the heading grows).
//      The turtle's points are [x, z, y, bank, hw, flags]; close() rubber-bands a loop shut (the miss spread over its length).
function rdPath(x, z, hdeg, y = 0, w = RDK.hw) { const T = { pts: [], x, z, h: hdeg * Math.PI / 180, y, w, b: 0, f: {}, len: 0, turn: 0 };
  const flags = (o, sg) => { const f = Object.assign({}, T.f), sb = s => s === 'out' ? (sg >= 0 ? 2 : 1) : s === 'in' ? (sg >= 0 ? 1 : 2) : s === 'both' ? 3 : 0;   /* the outside of a + turn is the + side (u > 0) */
    if (o.wall) f.wl = (f.wl || 0) | sb(o.wall); if (o.tyres) f.wl = (f.wl || 0) | sb(o.tyres) * 4; if (o.nolamp) f.nolamp = 1; return f; };
  T.pt = (bank, f) => T.pts.push([T.x, T.z, T.y, bank, T.w, f]);
  T.go = (len, o = {}) => { const n = Math.max(1, Math.ceil(len / 12)), f = flags(o, 0); if (o.wallBits) f.wl = (f.wl || 0) | o.wallBits; for (let k = 0; k < n; k++) { T.x += Math.sin(T.h) * len / n; T.z += Math.cos(T.h) * len / n; T.y += (o.dy || 0) / n; T.pt(o.bank ?? T.b, f); } T.len += len; return T; };
  T.arc = (R, deg, o = {}) => { const a = deg * Math.PI / 180, n = Math.max(2, Math.ceil(Math.max(Math.abs(deg) / 10, R * Math.abs(a) / 6))), da = a / n, ch = 2 * R * Math.sin(Math.abs(da) / 2), f = flags(o, Math.sign(a)), ap = o.apron || 0, w0 = T.w;
    for (let k = 0; k < n; k++) { T.h += da / 2; T.x += Math.sin(T.h) * ch; T.z += Math.cos(T.h) * ch; T.h += da / 2; T.y += (o.dy || 0) / n;
      /* the APRON: the outside edge swings wide at the apex, the inside edge keeps its radius (the centre moves out by the same amount the half-width grows) */
      const sa = k === n - 1 ? 0 : ap * Math.sin(Math.PI * (k + 1) / n), sg = Math.sign(a), ox = -Math.cos(T.h) * sg * sa, oz = Math.sin(T.h) * sg * sa;
      T.w = w0 + sa; T.x += ox; T.z += oz; T.pt(o.bank ?? T.b, f); T.x -= ox; T.z -= oz; } T.w = w0; T.len += R * Math.abs(a); T.turn += deg; return T; };
  /* ---- THE PIECES (docs/ROAD_PIECES.md): each starts + ends on a 12 m cell edge, heading N / E / S / W, at the same half-width: they snap like toy track */
  const C = RDK.cellM, spine = (dir, back) => { const bit = dir > 0 ? 1 : 2; for (let q = T.pts.length - 1, d = 0; q >= 0 && d < back; q--, d += 6) T.pts[q][5] = Object.assign({}, T.pts[q][5], { wl: ((T.pts[q][5] || {}).wl || 0) | bit }); T.spineN = { bit, left: back }; };
  const go0 = T.go; T.go = (len, o = {}) => { if (T.spineN && T.spineN.left > 0) { const sp = T.spineN, l1 = Math.min(len, sp.left); go0(l1, Object.assign({}, o, { wallBits: sp.bit })); sp.left -= l1; if (len > l1) go0(len - l1, o); return T; } return go0(len, o); };
  T.S = (n = 1, o = {}) => T.go(n * C, o);                                         /* STRAIGHT, n cells */
  T.C90 = (dir, o = {}) => T.arc(C / 2, 90 * dir, Object.assign({ wall: 'out', apron: 1.6 }, o));   /* the SQUARE CORNER: R 6 (the inside edge 2 m), the apron out */
  T.H180 = (dir, o = {}) => { spine(dir, 18); return T.arc(C / 2, 180 * dir, Object.assign({ wall: 'out', apron: 1 }, o)); };   /* the PINCHED HAIRPIN: legs 12 m apart, the divider walls */
  T.T90 = (dir, o = {}) => T.arc(38.5, 45 * dir, Object.assign({ wall: 'out' }, o)).arc(9.5, 45 * dir, Object.assign({ wall: 'out', apron: 1.2 }, o));   /* TIGHTENING (2 x 3 cells) */
  T.O90 = (dir, o = {}) => T.arc(9.5, 45 * dir, Object.assign({ wall: 'out', apron: 1.2 }, o)).arc(38.5, 45 * dir, Object.assign({ wall: 'out' }, o));   /* OPENING (3 x 2 cells) */
  T.SB = (dir, o = {}) => T.arc(15, 53.1301 * dir, o).arc(15, -53.1301 * dir, o);   /* the S-BEND: one column over in two rows */
  T.K = (dir, o = {}) => { const w0 = T.w; T.w = w0 - .5; T.chicane(2 * C, 4.5, dir, o); T.w = w0; return T; };   /* the KINK (a chicane, narrowed) */
  T.D = (o = {}) => { const y0 = T.y, f0 = flags(o, 0), fd = Object.assign({}, f0, { br: 1, wl: 3 }), prof = [[6, .25, 0], [12, .75, 0], [18, 1.6, 0], [24, 2.4, 1], [30, 2.6, 1], [36, 2.6, 1], [37.6, 2.1, 1], [39.4, .9, 0], [41.5, .15, 0], [48, 0, 0]];
    let d0 = 0; for (const [d, hy, dk] of prof) { T.x += Math.sin(T.h) * (d - d0); T.z += Math.cos(T.h) * (d - d0); d0 = d; T.y = y0 + hy; T.pt(0, dk ? fd : f0); } T.len += 48; return T; };   /* the DROP: up onto a raised deck, a ledge back down */

  T.sweeper = (R, deg, o = {}) => T.arc(R, deg, Object.assign({ bank: 14, wall: 'out' }, o));
  T.hairpin = (R, dir, o = {}) => T.arc(R, 180 * dir, Object.assign({ bank: 8, tyres: 'out' }, o));
  T.sbend = (R, deg, dir, o = {}) => T.arc(R, deg * dir, o).arc(R, -deg * dir, o);
  T.chicane = (len, off, dir, o = {}) => { const bx = T.x, bz = T.z, fx = Math.sin(T.h), fz = Math.cos(T.h), nx = -Math.cos(T.h), nz = Math.sin(T.h), f = flags(o, 0), N = 8;   /* a quick jink sideways + back (heading kept) */
    for (let k = 1; k <= N; k++) { const s = len * k / N, l = off * dir * Math.pow(Math.sin(Math.PI * k / N), 2); T.x = bx + fx * s + nx * l; T.z = bz + fz * s + nz * l; T.y += (o.dy || 0) / N; T.pt(o.bank ?? 6, f); } T.len += len; return T; };
  T.crest = (len, hgt, o = {}) => { const y0 = T.y, N = 6, f = flags(o, 0); for (let k = 1; k <= N; k++) { T.x += Math.sin(T.h) * len / N; T.z += Math.cos(T.h) * len / N; T.y = y0 + hgt * Math.pow(Math.sin(Math.PI * k / N), o.sharp || 1) + (o.dy || 0) * k / N; T.pt(o.bank ?? T.b, f); } T.len += len; return T; };
  T.dip = (len, d, o = {}) => T.crest(len, -d, o);
  T.jump = (up, down, hgt, o = {}) => { const y0 = T.y, f = flags(o, 0), prof = [[.3, .22], [.65, .62], [1, 1], [1.25, .86], [1.55, .5], [1.85, .16], [2, 0]];   /* a KICKER: a steepening ramp up to a lip, a long landing down (airtime at speed) */
    let d0 = 0; for (const [q, k] of prof) { const d = q <= 1 ? up * q : up + down * (q - 1); T.x += Math.sin(T.h) * (d - d0); T.z += Math.cos(T.h) * (d - d0); d0 = d; T.y = y0 + hgt * k; T.pt(0, f); } T.len += up + down; return T; };
  T.close = () => { const P = T.pts, L = P[P.length - 1], ex = P[0][0] - L[0], ez = P[0][1] - L[1], ey = P[0][2] - L[2]; T.miss = Math.hypot(ex, ez); let tot = 0; const cum = [0];
    for (let k = 1; k < P.length; k++) { tot += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); cum.push(tot); }
    for (let k = 0; k < P.length; k++) { const f = cum[k] / tot; P[k][0] += ex * f; P[k][1] += ez * f; P[k][2] += ey * f; } if (Math.hypot(P[0][0] - L[0], P[0][1] - L[1]) < 1) P.pop(); return P; };
  return T; }

// ---- THE OVERPASS: a loop that crosses itself -> the LATER pass is lifted (a flat deck +H over +-deckHalf m round the crossing, smoothstep ramps out to +-ramp m)
//      and the earlier one sunk a little; the deck samples are flagged (no ground pull, barriers both sides, pillars off the road below)
function rdOverpass(r, H = 6.2, ramp = 100, deckHalf = 24, sink = 1.2) { const n = r.n, s = i => i * RDK.ds; let bi = -1, bj = -1, bd = 1e9;
  for (let i = 0; i < n; i += 2) for (let j = i + 1; j < n; j += 2) { const ds = Math.min(Math.abs(s(j) - s(i)), r.len - Math.abs(s(j) - s(i))); if (ds < 40 || Math.abs(r.Y[i] - r.Y[j]) > 2) continue; const d = Math.hypot(r.X[i] - r.X[j], r.Z[i] - r.Z[j]); if (d < bd) { bd = d; bi = i; bj = j; } }
  if (bd > 6) return null; const prof = (k, c, half, rp) => { let d = Math.abs(k - c) * RDK.ds; d = Math.min(d, r.len - d); if (d <= half) return 1; if (d >= rp) return 0; const f = 1 - (d - half) / (rp - half); return f * f * (3 - 2 * f); };
  for (let k = 0; k < n; k++) { const up = prof(k, bj, deckHalf, ramp), dn = prof(k, bi, 10, 60); r.Y[k] += H * up - sink * dn; if (up >= 1 || (Math.abs(k - bj) * RDK.ds <= deckHalf + 3)) { r.BR[k] = 1; r.WL[k] |= 3; r.LM[k] = 1; } }
  return { upper: bj, lower: bi, miss: +bd.toFixed(2) }; }

// ---- A JUNCTION: a spur road T-joined to road A at sample i on side sd (-1 / +1): its mouth starts inside A's asphalt (1 cm under it: A's surface wins where both are),
//      A's kerb + edge line + rail are opened over the mouth, the spur's own kerbs start once it is clear of A
function rdJunction(A, i, sd, len, w = 4) { const O = RD.O, nx = -A.TZ[i] * sd, nz = A.TX[i] * sd, u0 = A.W[i] - 1.2, y0 = A.Y[i] + sd * u0 * A.G[i] - O.y - .012;
  const x0 = A.X[i] + nx * u0 - O.x, z0 = A.Z[i] + nz * u0 - O.z, pts = [], N = Math.max(3, Math.ceil(len / 15));
  for (let k = 0; k <= N; k++) { const d = len * k / N, mouth = d < A.W[i] + RDK.kw + 2.5; pts.push([x0 + nx * d, z0 + nz * d, y0 + Math.min(d, 20) * .0, 0, w, mouth ? { nk: 3, nolamp: 1 } : { wl: k === N ? 0 : 0 }]); }
  const B = rdRoad(pts, { closed: false, name: 'spur' }); B.noCentre = true;
  const span = Math.ceil((w + RDK.kw + 1.5) / RDK.ds), bit = sd < 0 ? 1 : 2; for (let k = -span; k <= span; k++) { const q = (i + k + A.n) % A.n; A.NK[q] |= bit; A.WL[q] &= ~(bit | bit * 4); A.LM[q] = 1; }
  for (let k = 0; k < B.n; k++) { const d = k * RDK.ds; if (d < A.W[i] + RDK.kw + 2.5) { B.NK[k] = 3; B.LM[k] = 1; } }
  return B; }

// ---- THE ROADSIDE: barriers (a low concrete wall, a pink neon top), tyre walls, lamp posts (their light BAKED into the road + ground colours), chevron boards on the
//      hairpins, the start gantry, bridge decks + pillars. All merged: the body into the road's draw (the road material), the neon into one glow draw.
const RDS = { lamps: [], gap: 56, lampR: 16, lampK: (() => { try { const v = parseFloat(localStorage.getItem('jax.rdlamp')); return isFinite(v) ? v : 1.5; } catch (e) { return 1.5; } })(), lampTint: 0xffd2ee };
function rdLampPlan() { RDS.lamps.length = 0; for (const r of RD.roads) { if (r.name === 'spur') continue; let side = 1; const step = Math.round(RDS.gap / RDK.ds);
    for (let i = 3; i < r.n; i += step) { if (r.LM[i]) continue; side = -side; const nx = -r.TZ[i], nz = r.TX[i], dk = r.BR[i], uP = side * (dk ? r.W[i] + RDK.kw + .32 : r.E(i) + 1.2);
      const px = r.X[i] + nx * uP, pz = r.Z[i] + nz * uP, py = r.Y[i] + uP * r.G[i] + (dk ? .56 : -RDK.drop), other = rdRoadAt(px, pz, 1e6);
      if (other && (other.ri !== RD.roads.indexOf(r) || Math.abs(other.i - i) > 20)) continue;   /* the post would stand on another road */
      const uH = side * (r.W[i] - 1.6), hx = r.X[i] + nx * uH, hz = r.Z[i] + nz * uH, hy = r.Y[i] + uH * r.G[i] + 6.4;
      RDS.lamps.push({ r, i, side, px, py, pz, hx, hy, hz, yaw: Math.atan2(nx * -side, nz * -side) }); } } }
/* the baked light: every vertex near a lamp's head gets brighter + a little of its tint (one pass at build, a 16 m grid over the lamps) */
function rdWarm(col) { for (let q = 0; q < col.length; q += 3) { col[q] *= 1.1; col[q + 1] *= 1.04; col[q + 2] *= .84; } }   /* (look pass 2) against the game's violet day light */
function rdBake(pos, col) { rdDrain(rdBakeG(pos, col)); }
function* rdBakeG(pos, col) { if (!RDS.lamps.length) return; const c = 16, M = new Map(), R = RDS.lampR, t = new THREE.Color(RDS.lampTint);
  for (const L of RDS.lamps) { const K = Math.floor(L.hx / c) * 73856093 ^ Math.floor(L.hz / c) * 19349663; let a = M.get(K); if (!a) M.set(K, a = []); a.push(L); }
  for (let v = 0; v < pos.length; v += 3) { if (!(v % 9000)) yield; const x = pos[v], z = pos[v + 2], gx = Math.floor(x / c), gz = Math.floor(z / c); let k = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const Ls = M.get((gx + a) * 73856093 ^ (gz + b) * 19349663); if (!Ls) continue;
      for (const L of Ls) { const d = Math.hypot(x - L.hx, z - L.hz), dy = Math.max(0, L.hy - 6.4 - pos[v + 1] + 6.4); if (d < R && Math.abs(pos[v + 1] - (L.hy - 6.4)) < 5) { const f = 1 - d / R; k += f * f * RDS.lampK; } void dy; } }
    if (k > 0) { k = Math.min(k, 1.6); col[v] = col[v] * (1 + 1.7 * k) + t.r * k * .16; col[v + 1] = col[v + 1] * (1 + 1.7 * k) + t.g * k * .16; col[v + 2] = col[v + 2] * (1 + 1.7 * k) + t.b * k * .16; } } }
/* a tyre: an open 6-sided wall + its top disc (no bottom: never seen) */
function rdTyre(L, rr, hh, x, y, z, hex) { L.push(bkCol(new THREE.CylinderGeometry(rr, rr, hh, 6, 1, true).translate(x, y + hh / 2, z), hex)); L.push(bkCol(new THREE.CircleGeometry(rr * .98, 6).rotateX(-Math.PI / 2).translate(x, y + hh, z), 0x0c0b0e)); }
function rdRoadside() { return rdDrain(rdRoadsideG()); }
function* rdRoadsideG() { const NEWT = typeof TA !== 'undefined' && TA.on; RD.tyreSpots = []; const tyre = (rr, hh, x, y, z) => { if (NEWT) RD.tyreSpots.push({ x, y, z, s: rr / .55, up: hh > .5 }); else rdTyre(body, rr, .4, x, y, z, 0x17151a); };   /* (12zr) the modelled tyres + rim walls */ const body = [], glow = [], C = { wall: 0x3a3840, wallT: 0x4a4850, tyre: 0x17151a, post: 0x3a3842, board: 0x2a2830, deck: 0x6e6c74, pillar: 0x7a7880 }, PK = 0xff3aa0, LW = 0xffe0f4;
  const quad = (L, a, b, c2, d, hex) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c2, ...a, ...c2, ...d], 3)); g.computeVertexNormals(); L.push(bkCol(g, hex)); };
  const strip = (r, i, sd, u0, u1, y0, y1, hex, L) => { const b = (i + 1) % r.n, P = (s, u, y) => [r.X[s] - r.TZ[s] * u, r.Y[s] + u * r.G[s] + y, r.Z[s] + r.TX[s] * u];   /* a quad between two samples from (u0, y0) to (u1, y1) */
    const A = P(i, sd * u0, y0), B = P(i, sd * u1, y1), Cc = P(b, sd * u1, y1), D = P(b, sd * u0, y0); if (sd > 0) quad(L, A, B, Cc, D, hex); else quad(L, A, D, Cc, B, hex); };
  const strip2 = (r, i, sd, p0, p1, hex, L) => strip(r, i, sd, p0[0], p1[0], p0[1], p1[1], hex, L);
  const night = [];
  for (const r of RD.roads) for (let i = 0; i < r.segs; i++) { if (!(i % 20)) yield; const kE = r.W[i] + RDK.kw; if (r.GP[i]) continue;
    if (!r.DT[i] && !r.grey) for (const sd of [-1, 1]) { if (r.NK[i] & (sd < 0 ? 1 : 2)) continue; strip(r, i, sd, kE - .02, kE + .1, .03, .03, i % 6 < 3 ? 0xff3aa0 : 0xff8ad0, night); }   /* NIGHT NEON: a pink line at each kerb's foot */
    if (r.GP[(i + 1) % r.n] || (i > 0 && r.GP[i - 1])) { const yaw = Math.atan2(r.TX[i], r.TZ[i]); glow.push(bkBox(2 * r.W[i] + .4, .14, .55, r.X[i], r.Y[i] + .05, r.Z[i], 0xffb020, 0, yaw, 0)); }   /* the JUMP LIP's orange bar */
    for (const sd of [-1, 1]) { const bit = sd < 0 ? 1 : 2;
      if (r.WL[i] & bit) { const u0 = kE + .02, u1 = kE + 1.15, ft = r.BR[i] ? -1.5 : -.68;   /* the RIM WALL: a low rounded concrete wall on the slab's edge (its rounded top, both faces) */
        const prof = [[u0, ft], [u0, .9], [u0 + .56, 1.16], [u1, .9], [u1, ft]];   /* (fat + rounded: his walls stand a car's height, a car's width thick) */
        if (!NEWT) for (let q = 0; q < prof.length - 1; q++) strip2(r, i, sd, prof[q], prof[q + 1], q === 0 || q === 3 ? C.wall : C.wallT, body);
        if (!NEWT) strip(r, i, sd, u0 - .01, u0 - .01, .84, .9, PK, glow); }
      if ((r.WL[i] & bit * 4) && i % 1 === 0) { const nx = -r.TZ[i] * sd, nz = r.TX[i] * sd, u = kE + RDK.apron + .6, x = r.X[i] + nx * u, z = r.Z[i] + nz * u, y = r.Y[i] + sd * u * r.G[i] - RDK.drop;   /* a tyre stack: 3 tyres + a pink band */
        tyre(.55, .42, x, y, z); { const b2 = (i + 1) % r.n, x2 = (x + r.X[b2] - r.TZ[b2] * sd * u) / 2, z2 = (z + r.Z[b2] + r.TX[b2] * sd * u) / 2; if (!NEWT) tyre(.55, .4, x2, y, z2); if (NEWT ? i % 7 < 3 : i % 4 === 0) tyre(.52, .6, x2, y + .42, z2); if (NEWT) { const nT = Math.max(2, Math.round(2 * Math.hypot(x2 - x, z2 - z) / 1.09)); for (let f = 1; f < nT; f++) tyre(.55, .4, x + (2 * x2 - 2 * x) * f / nT, y, z + (2 * z2 - 2 * z) * f / nT); } }   /* (touching tyres, stacked two high in places, like his mud) */ if (!NEWT && i % 4 === 0) glow.push(bkCol(new THREE.CylinderGeometry(.57, .57, .05, 6, 1, true).translate(x, y + .3, z), PK));
        if (i % 5 === 0) { const ux = kE + 3.2, bx = r.X[i] + nx * ux, bz = r.Z[i] + nz * ux, by = r.Y[i] + sd * ux * r.G[i], yaw = Math.atan2(-nx, -nz);   /* a chevron board behind them, facing the road */
          body.push(bkBox(1.7, 1, .12, bx, by + 1.6, bz, C.board, 0, yaw, 0)); body.push(bkBox(.12, 1.1, .12, bx, by + .55, bz, C.post, 0, yaw, 0));
          const tx = r.TX[i], tz = r.TZ[i], dir = Math.sign(r.G[i] * -sd) || 1;   /* the arrows point the way the road turns */
          for (const o of [-.45, .05]) { const cx = bx + tx * o * dir * 1, cz = bz + tz * o * dir * 1; glow.push(bkBox(.1, .5, .05, cx - nx * .08 + tx * .1 * dir, by + 1.75, cz - nz * .08 + tz * .1 * dir, PK, .7 * dir, yaw, 0)); glow.push(bkBox(.1, .5, .05, cx - nx * .08 + tx * .1 * dir, by + 1.45, cz - nz * .08 + tz * .1 * dir, PK, -.7 * dir, yaw, 0)); } } } }
    if (r.BR[i]) { const b = (i + 1) % r.n, e = kE + .62;   /* the deck's underside + its two side faces */
      strip(r, i, 1, -e, e, -1.5, -1.5, C.deck, body);
      if (i % 8 === 0) for (const sd of [-1, 1]) { const u = sd * (r.W[i] - .5), px = r.X[i] - r.TZ[i] * u, pz = r.Z[i] + r.TX[i] * u, top = r.Y[i] + u * r.G[i] - 1.5;   /* pillars, never on the road below */
        const low = rdRoadAt(px, pz, top - 2); if (low && Math.abs(low.u) < low.w + RDK.kw + 1) continue; const gnd = Math.max(rdTerrAt(px, pz), RD.O.y - 20), hgt = top - gnd + .5; if (hgt < .5) continue;
        body.push(bkBox(1.1, hgt, 1.1, px, gnd - .5 + hgt / 2, pz, C.pillar)); glow.push(bkBox(1.14, .1, 1.14, px, gnd + hgt * .55, pz, PK)); } } }
  if (RD.lapWater && RD.side) { const L = RDLAP, c = Math.cos(RD.lapRot), sn = Math.sin(RD.lapRot), O = RD.O, W = (x, y) => { const X = (x - L.cx) * L.s, Z = (y - L.cy) * L.s; return [O.x + X * c - Z * sn, O.z + X * sn + Z * c]; };   /* the RAIL (10): sleepers + two rails, over road + ground + water */
    const [ax, az] = W(...L.rail[0]), [bx, bz] = W(...L.rail[1]), len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az), n = Math.floor(len / 1.3), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let k = 0; k <= n; k++) { const x = ax + ux * k * 1.3, z = az + uz * k * 1.3, g = Math.max(rdGroundAt(x, z, O.y + 40), O.y - 1.2); body.push(bkBox(2.5, .14, .26, x, g + .07, z, 0x4a3a30, 0, yaw, 0));
      for (const o of [-.72, .72]) body.push(bkBox(.1, .12, 1.32, x - uz * o, g + .2, z + ux * o, 0x9a9aa4, 0, yaw, 0)); if (g <= O.y - 1.15 && k % 3 === 0) body.push(bkBox(.3, 3, .3, x, g - 1.4, z, 0x4a3a30)); } }
  for (const L of RDS.lamps) { yield;   /* a lamp post: the post, the arm out over the road, the lit head (its light baked) */
    const ax = L.hx - L.px, az = L.hz - L.pz, al = Math.hypot(ax, az), yaw = Math.atan2(ax, az);
    body.push(bkBox(.22, 6.7, .22, L.px, L.py + 3.35, L.pz, C.post)); body.push(bkBox(.16, .16, al, L.px + ax / 2, L.py + 6.6, L.pz + az / 2, C.post, 0, yaw, 0));
    body.push(bkBox(.5, .14, .9, L.hx, L.hy + .12, L.hz, C.post, 0, yaw, 0)); glow.push(bkBox(.42, .05, .8, L.hx, L.hy + .03, L.hz, LW, 0, yaw, 0)); glow.push(bkBox(.24, .3, .05, L.px, L.py + 2.2, L.pz, PK, 0, yaw, 0)); }
  if (RD.lotGate) { const G = RD.lotGate, e = G.w + 2, nx = -G.fz, nz = G.fx;   /* the LOT GATE: two tall posts + a beam with a neon underline (the TRACK sign is paint) */
    for (const sd of [-1, 1]) { body.push(bkBox(.9, 8.2, .9, G.x + nx * e * sd, G.y + 4.1, G.z + nz * e * sd, C.post, 0, G.yaw, 0)); glow.push(bkBox(.94, .16, .94, G.x + nx * e * sd, G.y + 2.6, G.z + nz * e * sd, PK, 0, G.yaw, 0)); }
    body.push(bkBox(2 * e + .9, 1, .9, G.x, G.y + 8, G.z, C.board, 0, G.yaw, 0)); glow.push(bkBox(2 * e, .16, .95, G.x, G.y + 7.45, G.z, PK, 0, G.yaw, 0)); }
  { const r = RD.roads[0], i = 2, e = r.E(i) + .6, nx = -r.TZ[i], nz = r.TX[i], yaw = Math.atan2(r.TX[i], r.TZ[i]);   /* the START GANTRY over the grid */
    for (const sd of [-1, 1]) { const x = r.X[i] + nx * e * sd, z = r.Z[i] + nz * e * sd, y = r.Y[i] + sd * e * r.G[i] - .4; body.push(bkBox(.7, 7.6, .7, x, y + 3.8, z, C.post, 0, yaw, 0)); glow.push(bkBox(.74, .12, .74, x, y + 2.4, z, PK, 0, yaw, 0)); }
    const cy = r.Y[i] + 6.9; body.push(bkBox(2 * e, .9, .8, r.X[i], cy, r.Z[i], C.board, 0, yaw, 0)); glow.push(bkBox(2 * e - .6, .12, .82, r.X[i], cy - .2, r.Z[i], PK, 0, yaw, 0));
    for (let k = -4; k <= 4; k++) glow.push(bkBox(.36, .36, .1, r.X[i] + nx * k * 1.1, cy + .15, r.Z[i] + nz * k * 1.1 - 0, k % 2 ? 0xf4eeff : PK, 0, yaw, 0)); }
  let nq = 0; for (const g of body.concat(glow)) { if (!(++nq % 60)) yield; g.deleteAttribute('uv'); if (g.index) { const q = g.toNonIndexed(); g.copy(q); q.dispose(); } }
  return { body, glow, night }; }

// ---- PASS 1 OF THE LOOK (Colin's video): PAINT + WET + TREES + WATER
//   MARKINGS: one canvas atlas (SLOW, a wrench, chevrons, give-way bars, an arrow, chalk scribbles, skid arcs, a chequer) on decals DRAPED over the road's real
//   surface (and chalk on the rim walls): one draw. WET PATCHES: silver near-mirror blobs on the asphalt (the sky in them, like his video), solid 'wet' for the
//   drive part (spray, splash, less grip): one draw. TREES: our alien ones -- a dark trunk, faceted canopies in pink / red / cyan -- merged into the road's draw.
//   WATER: the island's sea, one plane. Day by default in the sandbox (perf VEHICLES/ROADS: ROAD KIT TIME).
const RDP = { tex: null, mat: null, wet: [], wetMat: null };
function rdAtlas() { if (RDP.tex) return RDP.tex; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768; const x = cv.getContext('2d'), T = 256;
  const tile = (i, fn) => { x.save(); x.translate((i % 4) * T, Math.floor(i / 4) * T); x.beginPath(); x.rect(0, 0, T, T); x.clip(); fn(x); x.restore(); };
  x.clearRect(0, 0, 1024, 768); const W = 'rgba(246,244,240,.96)';
  tile(0, c => { c.fillStyle = W; c.font = '900 92px Impact, Arial Black, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SLOW', 128, 132); });
  tile(1, c => { c.fillStyle = W; c.translate(128, 128); c.rotate(-.7); c.fillRect(-14, -70, 28, 120); c.beginPath(); c.arc(0, -78, 40, 0, Math.PI * 2); c.fill(); c.globalCompositeOperation = 'destination-out'; c.fillRect(-12, -128, 24, 52); c.beginPath(); c.arc(0, 62, 0, 0, 7); c.fill(); });
  tile(2, c => { c.strokeStyle = W; c.lineWidth = 26; c.lineCap = 'square'; for (const ox of [40, 110, 180]) { c.beginPath(); c.moveTo(ox, 60); c.lineTo(ox + 46, 128); c.lineTo(ox, 196); c.stroke(); } });
  tile(3, c => { c.fillStyle = W; for (let k = 0; k < 4; k++) c.fillRect(14 + k * 62, 96, 40, 64); });
  tile(4, c => { c.fillStyle = W; c.fillRect(108, 90, 40, 140); c.beginPath(); c.moveTo(60, 100); c.lineTo(128, 20); c.lineTo(196, 100); c.closePath(); c.fill(); });
  tile(5, c => { c.strokeStyle = 'rgba(255,255,255,1)'; c.fillStyle = 'rgba(255,255,255,1)'; c.lineWidth = 9; c.font = 'italic 900 64px "Comic Sans MS", "Marker Felt", cursive'; c.textAlign = 'center'; c.fillText('cyanide', 128, 92); c.font = 'italic 800 40px "Comic Sans MS", cursive'; c.fillText('go go go!!', 128, 148);
    c.beginPath(); c.arc(56, 200, 18, 0, 7); c.stroke(); c.beginPath(); c.moveTo(48, 196); c.lineTo(50, 196); c.moveTo(62, 196); c.lineTo(64, 196); c.moveTo(46, 208); c.quadraticCurveTo(56, 218, 66, 208); c.stroke(); c.beginPath(); c.moveTo(150, 200); c.bezierCurveTo(170, 170, 220, 230, 236, 190); c.stroke(); });
  tile(6, c => { c.strokeStyle = 'rgba(16,14,18,.62)'; c.lineCap = 'round'; for (const [o, w] of [[0, 16], [34, 16], [-8, 7], [42, 7]]) { c.lineWidth = w; c.beginPath(); c.moveTo(20, 230 - o * .3); c.bezierCurveTo(70, 120 + o, 150, 60 + o, 240, 40 + o); c.stroke(); } });
  tile(7, c => { for (let a = 0; a < 8; a++) for (let b = 0; b < 2; b++) { c.fillStyle = (a + b) % 2 ? 'rgba(20,18,22,.95)' : W; c.fillRect(a * 32, 96 + b * 32, 32, 32); } });
  tile(8, c => { c.fillStyle = 'rgba(20,16,24,.96)'; c.fillRect(0, 70, 256, 116); c.fillStyle = '#ff3aa0'; c.fillRect(0, 70, 256, 8); c.fillRect(0, 178, 256, 8); c.fillStyle = '#fff4fb'; c.font = '900 74px Impact, Arial Black, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TRACK', 128, 130); });
  tile(9, c => { c.fillStyle = 'rgba(20,16,24,.96)'; c.fillRect(0, 70, 256, 116); c.fillStyle = '#ff3aa0'; c.beginPath(); c.moveTo(40, 100); c.lineTo(150, 100); c.lineTo(150, 80); c.lineTo(220, 128); c.lineTo(150, 176); c.lineTo(150, 156); c.lineTo(40, 156); c.closePath(); c.fill(); });
  /* wear: specks knocked out of the paint (not the skids) */
  const img = x.getImageData(0, 0, 1024, 768), d = img.data; let sd = 9; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let p = 0; p < 1024 * 512 * 4; p += 4) { const tx = (p / 4) % 1024, ty = Math.floor(p / 4 / 1024); if (tx >= 256 && tx < 512 && ty >= 256) continue; if (d[p + 3] && rn() < .12) d[p + 3] *= .35 + rn() * .4; } x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return RDP.tex = t; }
/* a decal draped on road r: from sample i (fractional ok), along L m, lateral u0..u1, tile k (flip = read the other way); the paint's height is the road's own */
function rdDecal(L, r, i, len, u0, u1, k, flip = false, wall = null) { const T = .25, TH = 1 / 3, tu = (k % 4) * T, tv = 1 - Math.floor(k / 4) * TH, NA = Math.max(2, Math.ceil(len / 1.5)), NB = 3, p = [], uv = [];
  for (let a = 0; a <= NA; a++) for (let b = 0; b <= NB; b++) { const f = i + a / NA * len / RDK.ds, s0 = Math.floor(f) % r.n, s1 = (s0 + 1) % r.n, q = f - Math.floor(f), u = u0 + (u1 - u0) * b / NB;
    const X = r.X[s0] + (r.X[s1] - r.X[s0]) * q, Z = r.Z[s0] + (r.Z[s1] - r.Z[s0]) * q, nx = -(r.TZ[s0] + (r.TZ[s1] - r.TZ[s0]) * q), nz = r.TX[s0] + (r.TX[s1] - r.TX[s0]) * q;
    let x = X + nx * (wall ? wall.u : u), z = Z + nz * (wall ? wall.u : u), y; if (wall) y = r.Y[s0] + (r.Y[s1] - r.Y[s0]) * q + wall.u * r.G[s0] + wall.y0 + (wall.y1 - wall.y0) * b / NB;
    else { const h = rdRoadAt(x, z, r.Y[s0] + 1.2); y = (h ? h.h : r.Y[s0] + u * r.G[s0]) + .02; }   /* (its own road's height: never the deck over it) */
    p.push(x, y, z); const ua = flip ? 1 - a / NA : a / NA, ub = b / NB; uv.push(tu + (flip ? 1 - ub : ub) * T, tv - TH + ua * TH); }
  const idx = []; for (let a = 0; a < NA; a++) for (let b = 0; b < NB; b++) { const q0 = a * (NB + 1) + b, q1 = q0 + 1, q2 = q0 + NB + 1, q3 = q2 + 1; if (wall && !wall.out) idx.push(q0, q2, q1, q1, q2, q3); else idx.push(q0, q1, q2, q1, q3, q2); }   /* (facing up on the road; on a wall, facing the road) */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); L.push(g.toNonIndexed()); g.dispose(); }
/* an upright sign: tile k on a w x h board centred at (x, y, z), its face turned to yaw (the way it faces) */
function rdSign(L, x, y, z, yaw, w, h, k) { const T = .25, TH = 1 / 3, tu = (k % 4) * T, tv = 1 - Math.floor(k / 4) * TH, rx = Math.cos(yaw), rz = -Math.sin(yaw), hw = w / 2, hh = h / 2;
  const P = [[x - rx * hw, y - hh, z - rz * hw], [x + rx * hw, y - hh, z + rz * hw], [x + rx * hw, y + hh, z + rz * hw], [x - rx * hw, y + hh, z - rz * hw]], U = [[tu, tv - TH], [tu + T, tv - TH], [tu + T, tv], [tu, tv]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(q => P[q]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(q => U[q]), 2)); g.computeVertexNormals(); L.push(g); }
function rdPaint() { RDP.marks = []; const L = [], r = RD.roads[0], n = r.n, w = r.W[0], kap = i => { const a = (i - 2 + n) % n, b = (i + 2) % n; let d = Math.atan2(r.TX[b], r.TZ[b]) - Math.atan2(r.TX[a], r.TZ[a]); d = Math.atan2(Math.sin(d), Math.cos(d)); return d / (4 * RDK.ds); };
  rdDecal(L, r, 2.4, 1.1, -(w - RDK.kin - .1), w - RDK.kin - .1, 7);   /* the chequered start line */
  if (RDSZ.k === 1) for (let g = 0; g < 4; g++) rdDecal(L, r, 6 + g * 4, .5, (g % 2 ? 1 : -3.2), (g % 2 ? 3.2 : -1), 3); else for (let g = 0; g < 6; g++) { const u = [-5.2, 0, 5.2][g % 3]; rdDecal(L, r, 6 + g * 2.6, .5, u - 1.3, u + 1.3, 3); }   /* grid boxes' front bars */
  /* before every tight bend: SLOW + the wrench (alternating) and chevrons; skid arcs through the apex; chalk on its rim wall */
  let last = -999; for (let i = 0; i < n; i++) { const k = kap(i); if (Math.abs(k) < 1 / 34 / RDSZ.k || i - last < 34 || r.BR[i]) continue; last = i; const pre = (i - 16 + n) % n, sd = Math.sign(k);
    RDP.marks.push(pre); rdDecal(L, r, pre, 5.5, -w + RDK.kin + .35, -.35, (i % 2) ? 0 : 1); rdDecal(L, r, pre + 1, 4.5, .35, w - RDK.kin - .35, (i % 2) ? 1 : 0); rdDecal(L, r, (pre + 6) % n, 3.2, -1.6, 1.6, 2);
    for (let q = 0; q < 2; q++) rdDecal(L, r, (i - 2 + q * 3 + n) % n, 6, -sd * (w - 2.6) - 1.4, -sd * (w - 2.6) + 1.4, 6, q % 2 === 1);
    for (const s2 of [-1, 1]) { const bit = s2 < 0 ? 1 : 2; if (r.WL[i] & bit) { const u = s2 * (r.W[i] + RDK.kw + .015); rdDecal(L, r, (i + 4) % n, 4.5, 0, 1, 5, s2 > 0, { u, y0: .04, y1: .3, out: s2 > 0 }); } } }
  if (RD.spur) { const B = RD.spur; rdDecal(L, B, Math.min(B.n - 3, Math.ceil((RD.roads[0].W[0] + 3) / RDK.ds)), .6, -B.W[0] + .3, B.W[0] - .3, 3); }
  for (let q = 0; q < 6; q++) { const i = Math.floor((q + .5) / 6 * n); if (r.BR[i]) continue; rdDecal(L, r, i, 3, -.6, .6, 4); }   /* arrows down the middle */
  for (const Cl of RD.cliffs || []) { rdSign(L, Cl.x, Cl.y, Cl.z, Cl.yaw, Cl.w, Cl.h, 5); rdSign(L, Cl.x, Cl.y, Cl.z, Cl.yaw + Math.PI, Cl.w, Cl.h, 5); }   /* the CHALK, big, on the road face */   /* the CHALK on the cliff walls */
  if (RD.lotGate) { const G = RD.lotGate; rdSign(L, G.x, G.y + 6.6, G.z, G.yaw + Math.PI, 9, 2.6, 8); rdSign(L, G.x + G.fx * .3, G.y + 6.6, G.z + G.fz * .3, G.yaw, 9, 2.6, 8);   /* TRACK, both faces */
    const S = RD.lotStart; rdSign(L, S.x - G.fx * 10 + G.fz * 7, S.y + 2.2, S.z - G.fz * 10 - G.fx * 7, G.yaw + Math.PI, 4, 1.15, 9); rdSign(L, S.x - G.fx * 10 - G.fz * 7, S.y + 2.2, S.z - G.fz * 10 + G.fx * 7, G.yaw + Math.PI, 4, 1.15, 9); }   /* arrows pointing her to it */
  return L; }
/* the WET PATCHES: irregular silver blobs draped on the asphalt */
function rdWet() { const L = []; RDP.wet.length = 0; let sd = 31; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (const r of RD.roads) { const cnt = r.name === 'spur' ? 1 : Math.round(r.len / 16); for (let q = 0; q < cnt; q++) { const i = Math.floor(rn() * r.n); if (r.BR[i]) continue;
      const u = (rn() * 2 - 1) * (r.W[i] - 3), cx = r.X[i] - r.TZ[i] * u, cz = r.Z[i] + r.TX[i] * u, R0 = Math.min(3 + rn() * 4.5, (r.W[i] - 1 - Math.abs(u)) / 1.3 + 1.6), el = .6 + rn() * .9, rot = rn() * 6.28, N = 18, ph = [rn() * 6, rn() * 6];
      const lim = r.W[i] - RDK.kin - .25, at = (fs, uu) => { const f = ((fs % r.n) + r.n) % r.n, s0 = Math.floor(f), s1 = (s0 + 1) % r.n, q = f - s0, uc = Math.max(-lim, Math.min(lim, uu));   /* (road space: along f samples, across u, clamped to the asphalt) */
        const X = r.X[s0] + (r.X[s1] - r.X[s0]) * q, Z = r.Z[s0] + (r.Z[s1] - r.Z[s0]) * q, nx = -(r.TZ[s0] + (r.TZ[s1] - r.TZ[s0]) * q), nz = r.TX[s0] + (r.TX[s1] - r.TX[s0]) * q, x = X + nx * uc, z = Z + nz * uc, h = rdRoadAt(x, z, r.Y[s0] + 1.2);
        return [x, (h ? h.h : r.Y[s0] + uc * r.G[s0]) + .012, z]; };
      const ring = []; for (let k = 0; k <= N; k++) { const an = k / N * 6.283, rr = R0 * (1 + .22 * Math.sin(an * 3 + ph[0]) + .12 * Math.sin(an * 5 + ph[1])); ring.push(at(i + Math.cos(an + rot) * rr * 1.6 / RDK.ds, u + Math.sin(an + rot) * rr * el * .7)); }
      if (r.GP[i] || r.DT[i]) continue; const ctr = at(i, u), P = []; for (let k = 0; k < N; k++) P.push(...ctr, ...ring[k + 1], ...ring[k]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); L.push(g); RDP.wet.push({ x: cx, z: cz, r: R0 * .7 }); } }
  return L; }
function rdWetAt(x, z) { for (const W of RDP.wet) { const dx = x - W.x, dz = z - W.z; if (dx * dx + dz * dz < W.r * W.r) return true; } return false; }
/* ALIEN TREES on the grass (away from the road, above the water) */
/* a ROCK CLIFF block: a subdivided box, every corner pushed by a hash of its position (shared corners move together: no cracks), the top broken + bevelled in,
   a lean toward the back; vertex shade darker at the foot. Local z = the road side (the face the chalk goes on) */
function rdRock(body, x, y, z, yaw, w, h, d, lean, seed, hex = 0x46444c) { const g = new THREE.BoxGeometry(w, h, d, 4, 2, 2), P = g.attributes.position, H = (a, b, c, k) => { const v = Math.sin(a * 12.99 + b * 78.23 + c * 37.71 + seed * 5.17 + k * 19.3) * 43758.5453; return v - Math.floor(v); };
  for (let q = 0; q < P.count; q++) { const px = P.getX(q), py = P.getY(q), pz = P.getZ(q), kx = Math.round(px * 100) / 100, ky = Math.round(py * 100) / 100, kz = Math.round(pz * 100) / 100, top = (py + h / 2) / h;
    let nx = px + (H(kx, ky, kz, 1) - .5) * .5, ny = py + (H(kx, ky, kz, 2) - .5) * .4, nz = pz + (H(kx, ky, kz, 3) - .5) * .6;
    if (top > .99) { ny -= H(kx, 0, kz, 4) * h * .28; nx *= .9; nz *= .78; }   /* the broken top, bevelled in */
    nz += top * lean; P.setXYZ(q, nx, ny, nz); }
  g.rotateY(yaw); g.translate(x, y + h / 2, z); const ng = g.toNonIndexed(); g.dispose(); ng.deleteAttribute('uv'); ng.computeVertexNormals();
  const c = new THREE.Color(hex), A = new Float32Array(ng.attributes.position.count * 3); for (let q = 0; q < A.length / 3; q++) { const t = Math.max(0, Math.min(1, (ng.attributes.position.getY(q) - y) / h)), k = .62 + t * .45 + (H(q, 0, 0, 7) - .5) * .12; A[q * 3] = c.r * k; A[q * 3 + 1] = c.g * k; A[q * 3 + 2] = c.b * k; }
  ng.setAttribute('color', new THREE.BufferAttribute(A, 3)); body.push(ng); }
/* a HEDGE PUFF: a smooth-shaded jittered icosahedron squashed into a clipped hedge lump (flat-ish top, round sides, darker underneath): 20 tris */
function rdHedgePuff(x, y, z, yaw, rx, ry, rz, hex, seed) { const g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position, N = new Float32Array(P.count * 3), C = new Float32Array(P.count * 3), c = new THREE.Color(hex);
  for (let v = 0; v < P.count; v++) { let px = P.getX(v), py = P.getY(v), pz = P.getZ(v); const l = Math.hypot(px, py, pz); px /= l; py /= l; pz /= l;
    const j = 1 + (rdHash2(px * 3.7 + seed, pz * 5.1 + py * 2.3) - .5) * .28; N[v * 3] = px / rx; N[v * 3 + 1] = py / ry; N[v * 3 + 2] = pz / rz;   /* (the ellipsoid's normal) */
    let X = px * rx * j, Y = py * ry * j, Z = pz * rz * j; if (Y > ry * .62) Y = ry * .62 + (Y - ry * .62) * .25;   /* (clipped: the top trimmed nearly flat) */
    const sh = .62 + .45 * (py * .5 + .5); C[v * 3] = c.r * sh; C[v * 3 + 1] = c.g * sh; C[v * 3 + 2] = c.b * sh;   /* (darker at the foot: a baked contact shade) */
    const cy = Math.cos(yaw), sy = Math.sin(yaw); P.setXYZ(v, x + X * cy + Z * sy, y + Y, z - X * sy + Z * cy); const nx = N[v * 3], nz = N[v * 3 + 2]; N[v * 3] = nx * cy + nz * sy; N[v * 3 + 2] = -nx * sy + nz * cy; }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.normalizeNormals(); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g; }
function rdTrees(body) { return rdDrain(rdTreesG(body)); }
function* rdTreesG(body) { const T = RD.terr; RD.maples = []; RD.aoP = []; RD.treeSpots = []; RD.cliffPlans = []; RD.rockSpots = []; RD.shrubSpots = []; RD.hedgeSpots = []; const NEWT = typeof TA !== 'undefined' && TA.on, NEWP = NEWT && TA.plants;   /* (12zr) the modelled trees stand on these spots */ if (!T) return; let sd = 77; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, PAL = [0xff2f6e, 0xff5a34, 0xe0287e, 0x2fd8c8, 0xff7a2a, 0xf0408a], E = RDK.hw + .35;
  RD.cliffs = []; if (NEWT) { for (const r of RD.roads) { if (r.name !== 'loop') continue; let last = -999; for (let i = 0; i < r.n; i += 3) { if (i - last < 42 || !(r.WL[i] & 3)) continue; yield; for (const sd of [-1, 1]) { if (!(r.WL[i] & (sd < 0 ? 1 : 2))) continue; const K = taCliffPlan(r, i, sd, 6 + rdHash2(i, 3.1) * 3, i * .173 + .3); if (!K) continue; RD.cliffPlans.push(K); if (K.chalk) RD.cliffs.push(K.chalk); last = i; break; } } } }   /* (12zr) the modelled cliffs: they follow the bend */
  const mnd = NEWT ? taInMound : () => false;
  let n = 0; for (let t = 0; t < 4000 * RDSZ.k ** 2 && n < 135 * RDSZ.k ** 2; t++) { if (!(t % 120)) yield; const j = 2 + Math.floor(rn() * (T.nx - 4)), k = 2 + Math.floor(rn() * (T.nz - 4)), id = k * T.nx + j, d = T.D[id], x = T.x0 + j * T.gs + rn(), z = T.z0 + k * T.gs + rn(), y = rdTerrAt(x, z);
    if (d < E + 6 + rn() * 6 || y < RD.O.y - 1.1 || (RD.flushW != null && x < RD.flushW + 6) || rdRoadAt(x, z, 1e6)) continue; n++;
    const hgt = 3 + rn() * 3.5, c = PAL[Math.floor(rn() * PAL.length)], lean = (rn() - .5) * .3;
    const yawT = rn() * 6; if (!NEWT) body.push(bkBox(.32, hgt, .32, x, y + hgt / 2 - .2, z, 0x3a2830, lean, yawT, 0));
    const nb = 4 + Math.floor(rn() * 3), cx = x + lean * hgt * .5, cy = y + hgt - .2, wide = 1.4 + rn() * .9; if (NEWT || c !== 0x2fd8c8) RD.maples.push({ x: cx, y: cy, z, c, wide }); if (NEWT) RD.treeSpots.push({ x, y, z, hgt, yaw: yawT, m: RD.maples[RD.maples.length - 1] }); RD.aoP.push([x, z, (NEWT ? 2.6 : wide) + 1.2, .42]);   /* (the maples: the drifting leaves fall from these) */   /* a FLUFFY canopy: a cloud of small puffs, the lower ones drooping out (his weeping red trees) */
    for (let q = 0; q < nb; q++) { const a = rn() * 6.283, rad = wide * .62 * Math.sqrt(rn()), rr = .72 + rn() * .55, g = new THREE.IcosahedronGeometry(rr, 0), dy = (rn() - .35) * 1.6 - rad * .45;
      g.rotateY(rn() * 6); g.translate(cx + Math.cos(a) * rad, cy + dy, z + Math.sin(a) * rad); const kc = .8 + rn() * .4; if (!NEWT) body.push(bkCol(g.toNonIndexed(), c, kc)); g.dispose(); } }
  /* ROCKS: grey faceted outcrops on the hills + the shore (his cliffs), and GRASS TUFTS (little green spikes) scattered near the road */
  let nr = 0; for (let t = 0; t < 1500 * RDSZ.k ** 2 && nr < 46 * RDSZ.k ** 2; t++) { if (!(t % 120)) yield; const j = 2 + Math.floor(rn() * (T.nx - 4)), k = 2 + Math.floor(rn() * (T.nz - 4)), id = k * T.nx + j, x = T.x0 + j * T.gs, z = T.z0 + k * T.gs, y = rdTerrAt(x, z);
    if (T.D[id] < E + 4 || (RD.flushW != null && x < RD.flushW + 6) || y < RD.O.y - 3.5) continue; const shore = y < RD.O.y - .4; if (!shore && rn() > .35) continue; nr++;
    for (let q = 0; q < 2 + Math.floor(rn() * 3); q++) { const rr = .9 + rn() * (shore ? 2.4 : 1.6), g = new THREE.IcosahedronGeometry(rr, 0); g.scale(1, .55 + rn() * .8, 1); g.rotateY(rn() * 6); const rx = x + (rn() - .5) * 3, rz = z + (rn() - .5) * 3, rh = rn() < .5 ? 0x8a8690 : 0x75727c, rk = .9 + rn() * .2; if (NEWT) { if (!mnd(rx, rz)) RD.rockSpots.push({ x: rx, y, z: rz, r: rr }); } else { g.translate(rx, y + rr * .25, rz); body.push(bkCol(g.toNonIndexed(), rh, rk)); } g.dispose(); } }
  let ng = 0; for (let t = 0; t < 4000 * RDSZ.k ** 2 && ng < 160 * RDSZ.k ** 2; t++) { if (!(t % 120)) yield; const j = 1 + Math.floor(rn() * (T.nx - 2)), k = 1 + Math.floor(rn() * (T.nz - 2)), id = k * T.nx + j, d = T.D[id]; if (d < E + .3 || d > E + 14) continue;
    const x = T.x0 + j * T.gs + rn() * 2, z = T.z0 + k * T.gs + rn() * 2, y = rdTerrAt(x, z); if (y < RD.O.y - 1.2 || rdRoadAt(x, z, 1e6) || mnd(x, z)) continue; ng++; const h = .35 + rn() * .5, cc = rn() < .5 ? 0x6c8a30 : 0x88a03a;
    if (!NEWP) for (let q = 0; q < 3; q++) { const a = rn() * 6.283, g = new THREE.ConeGeometry(.07 + rn() * .05, h * (.7 + rn() * .5), 3, 1, true); g.rotateZ((rn() - .5) * .6); g.translate(x + Math.cos(a) * .12, y + h * .35, z + Math.sin(a) * .12); body.push(bkCol(g.toNonIndexed(), cc, .8 + rn() * .4)); g.dispose(); } }
  /* GREEN SHRUBS: low clumps of 2-4 puffs on the verges (his green bushes between the red maples) */
  let nsh = 0; for (let t = 0; t < 3000 * RDSZ.k ** 2 && nsh < 90 * RDSZ.k ** 2; t++) { if (!(t % 120)) yield; const j = 1 + Math.floor(rn() * (T.nx - 2)), k = 1 + Math.floor(rn() * (T.nz - 2)), id = k * T.nx + j, d = T.D[id]; if (d < E + 1.6 || d > E + 9) continue;
    const x = T.x0 + j * T.gs + rn() * 3, z = T.z0 + k * T.gs + rn() * 3, y = rdTerrAt(x, z); if (y < RD.O.y - 1 || rdRoadAt(x, z, 1e6) || mnd(x, z) || (RD.flushW != null && x < RD.flushW + 4)) continue; nsh++; const cc = [0x3f8a32, 0x58a83a, 0x2f7a3a][Math.floor(rn() * 3)];
    if (NEWP) RD.shrubSpots.push({ x, y, z, s: 1 }); else for (let q = 0; q < 2 + Math.floor(rn() * 2); q++) { const rr = .5 + rn() * .45, g = new THREE.IcosahedronGeometry(rr, 0); g.scale(1, .8, 1); g.translate(x + (rn() - .5) * 1.4, y + rr * .55, z + (rn() - .5) * 1.4); body.push(bkCol(g.toNonIndexed(), cc, .85 + rn() * .3)); g.dispose(); } }
  /* HEDGES: trimmed green box hedges along some of the straights, out on the verge (his clipped hedge rows) */
  { const E2 = RDK.kw + RDK.apron + 2.6; RD.nHedge = 0; for (const r of RD.roads) { if (r.grey || r.name === 'spur') continue; let run = 0, sd = 1;
    for (let i = 0; i + 3 < r.segs; i++) { if (!(i % 60)) yield; const b = (i + 3) % r.n, ok = !r.GP[i] && !r.BR[i] && !r.DT[i] && r.TX[i] * r.TX[b] + r.TZ[i] * r.TZ[b] > .996 && Math.abs(r.G[i]) < .02;
      if (!ok) { run = 0; continue; } if (run === 0) { sd = rdHash2(i * 1.7, r.n) < .5 ? -1 : 1; run = rdHash2(i * .37, 9.1) < .55 ? 1 : -1; } if (run < 0) continue;
      if (r.WL[i] & (sd < 0 ? 5 : 10)) continue; const u = r.W[i] + E2, nx = -r.TZ[i] * sd, nz = r.TX[i] * sd, x = r.X[i] + nx * u, z = r.Z[i] + nz * u, y = rdTerrAt(x, z);
      if (y < RD.O.y - 1 || rdLapWater(x, z) > 0 || rdRoadAt(x, z, 1e6) || RDS.lamps.some(L => Math.abs(L.px - x) + Math.abs(L.pz - z) < 2.5) || (RD.flushW != null && x < RD.flushW + 4)) continue;
      RD.nHedge = (RD.nHedge || 0) + 1; RD.aoP.push([x, z, 1.6, .3]); const yaw = Math.atan2(r.TX[i], r.TZ[i]), hc = rdHash2(z, x) < .5 ? 0x2f6a2c : 0x3a7832;
      for (const o of [-.25, .25]) { const hh = 1.05 + rdHash2(x + o, z) * .2; if (NEWP) RD.hedgeSpots.push({ x: x + r.TX[i] * o * RDK.ds, y: y - .1, z: z + r.TZ[i] * o * RDK.ds, s: .95, sy: 1.02 }); else body.push(rdHedgePuff(x + r.TX[i] * o * RDK.ds, y + hh * .5 - .12, z + r.TZ[i] * o * RDK.ds, yaw, .62, hh * .55, RDK.ds * .5, hc, x * 3.1 + o * 7 + z)); } } } }
  /* CLIFF WALLS: tall dark concrete slabs behind some of the walled bends (his big grey slabs; chalk scribbles on them: the paint) */
  if (!NEWT) for (const r of RD.roads) { if (r.name !== 'loop') continue; let last = -999; for (let i = 0; i < r.n; i += 3) { if (i - last < 40 || r.BR[i] || r.GP[i]) continue; for (const sd of [-1, 1]) { const bit = sd < 0 ? 1 : 2; if (!(r.WL[i] & bit)) continue;
      const nx = -r.TZ[i] * sd, nz = r.TX[i] * sd, u = r.E(i) + 4.2, cx = r.X[i] + nx * u, cz = r.Z[i] + nz * u; let ok = 1;
      for (const a of [-8, 0, 8]) for (const b of [0, 3]) { const x = cx + r.TX[i] * a + nx * b, z = cz + r.TZ[i] * a + nz * b; if (rdRoadAt(x, z, 1e6) || rdTerrAt(x, z) < RD.O.y - .6 || (RD.flushW != null && x < RD.flushW + 6)) ok = 0; } if (!ok) continue;
      const g = rdTerrAt(cx, cz), ryaw = Math.atan2(-nx, -nz), hgt = 4.5 + rn() * 2.5, tx = r.TX[i], tz = r.TZ[i], sdd = rn() * 1000;   /* a STEPPED cliff: a tall main block, a lower one each side, a tier set back on top */
      rdRock(body, cx, g - .6, cz, ryaw, 13, hgt + .6, 2.6, .5, sdd); rdRock(body, cx + tx * 9.5 + nx * .6, g - .6, cz + tz * 9.5 + nz * .6, ryaw, 7, hgt * .62, 2.4, .35, sdd + 1, 0x4c4a52); rdRock(body, cx - tx * 9 + nx * .4, g - .6, cz - tz * 9 + nz * .4, ryaw, 6, hgt * .5, 2.2, .3, sdd + 2, 0x403e46);
      rdRock(body, cx + nx * 1.4, g + hgt - 1.2, cz + nz * 1.4, ryaw, 8, 2.2, 2, .4, sdd + 3, 0x504e56);
      RD.cliffs.push({ x: cx - nx * 2, y: g + hgt * .48, z: cz - nz * 2, yaw: ryaw, w: 10.5, h: 4 }, { x: cx + tx * 9.5 - nx * 1.2, y: g + hgt * .3, z: cz + tz * 9.5 - nz * 1.2, yaw: ryaw, w: 5.5, h: 2.4 }); last = i; break; } } }
  RD.rocks = nr; RD.tufts = ng; RD.shrubs = nsh;
  RD.trees = n; for (let q = 0; q < body.length; q++) { const g = body[q]; if (g.attributes.uv) g.deleteAttribute('uv'); if (g.index) { const u = g.toNonIndexed(); g.dispose(); body[q] = u; } } }

// ---- THE WET MIRROR (look list #1, his asphalt is a near-mirror): a WETNESS field (big organic sheets over about half the asphalt, the dry grey between) and a
//      cheap PLANAR reflection -- the roadside (walls, tyres, trees, neon: layer 9) + the sky, drawn from a camera mirrored under the road's plane into a
//      quarter-res target every frame; the road's own material (onBeforeCompile) blends it in where wet (+ a fresnel). 2 extra draws a frame, no shadow pass.
//      Solid 'wet' grip where the sheets are. Perf VEHICLES/ROADS: ROAD MIRROR ON / OFF.
const RDM = { on: (() => { try { return localStorage.getItem('jax.rdmir') !== 'OFF'; } catch (e) { return true; } })(), rt: null, cam: null, mat: new THREE.Matrix4(), U: null, k: .28 };
const rdHash2 = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
function rdNoise(x, z) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = t => t * t * (3 - 2 * t), a = rdHash2(i, j), b = rdHash2(i + 1, j), c = rdHash2(i, j + 1), d = rdHash2(i + 1, j + 1);
  return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v); }
/* THE SURFACES (street, puddles, water): the shared SURFACE KIT's tables + ripples (12zs_surface: srfPud is read by the shader AND the grip, so the water you see
   IS the water you drive on) + the lap's own: the switch, the terrain's depth grid, the sea's height */
const RDT = { on: (() => { try { return localStorage.getItem('jax.rdsurf') !== 'OLD'; } catch (e) { return true; } })(), U: { ...SRF.U, uSt: { value: 1 }, tD: { value: null }, uDb: { value: new THREE.Vector4() }, uSea: { value: 0 } } };
const rdTable = srfTables, rdWetness = (x, z) => { srfTables(); return Math.max(0, Math.min(1, (srfPud(x, z) - RDT.U.srfLv.value) / .008 + .5)); };   /* (= srfWet, at the ROADS' own water level: 12zzzzz_tidy lowers the street's, the alleys keep theirs) */
SRF.wet.push((x, z, y) => RD.built && RD.on && !(y && Math.abs(y - RD.O.y) > 14) && rdSurf(x, z) === 'wet');
/* the RACING LINE: per sample, how far off the centre the cars run (m): pulled to the inside of each bend, eased over ~50 m */
function rdLine(r) { if (r.LN) return r.LN; const n = r.n, at = i => r.closed === false ? Math.max(0, Math.min(n - 1, i)) : (i + n * 4) % n, K = new Float32Array(n), L = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i + 1), d = Math.atan2(r.TX[b], r.TZ[b]) - Math.atan2(r.TX[a], r.TZ[a]); K[i] = Math.atan2(Math.sin(d), Math.cos(d)) / (2 * RDK.ds); }
  for (let i = 0; i < n; i++) { let k = 0, w = 0; for (let j = -8; j <= 8; j++) { const g = Math.exp(-j * j / 24); k += K[at(i + j)] * g; w += g; } L[i] = -Math.max(-1, Math.min(1, k / w * 26)) * Math.max(0, r.W[i] - RDK.kin - 2.2); }
  return r.LN = L; }
/* RIPPLES: every vehicle rolling through a puddle leaves a wake behind its wheels, left + right in turn (the kit does her steps, skates + shots) */
const RDRP = { last: new Map(), get n() { return SRF.stats.ripples; } };
function rdRipTick() { RDT.U.uSt.value = RDT.on ? 1 : 0; if (!RD.built || !RD.on || selecting) return; const now = srfNow();
  const drop = (key, x, z, v, vx, vz, half) => { const L = RDRP.last.get(key) || { t: 0, s: 1 }; if (Math.abs(now - L.t) < Math.max(.07, Math.min(.2, 1.1 / Math.max(v, .1))) || v < .8) return; const k = half * L.s / Math.max(v, .1), bx = x - vz * k, bz = z + vx * k; if (rippleAt(bx, bz, Math.min(1, .35 + v * .05))) { RDRP.last.set(key, { t: now, s: -L.s }); } else RDRP.last.set(key, { t: L.t, s: -L.s }); };
  if (typeof TRK !== 'undefined' && TRK.root && TRK.root.visible) drop('t', TRK.pos.x, TRK.pos.z, Math.hypot(TRK.vel.x, TRK.vel.z), TRK.vel.x, TRK.vel.z, 1.2); if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.ride) drop('b', BIKE.pos.x, BIKE.pos.z, Math.hypot(BIKE.v.x, BIKE.v.z), BIKE.v.x, BIKE.v.z, 0);
  if (typeof VEH !== 'undefined' && VEH.list) for (const V of VEH.list) if (V.pos && V.vel) drop(V.id, V.pos.x, V.pos.z, Math.hypot(V.vel.x, V.vel.z), V.vel.x, V.vel.z, .8); }
/* DRIFTING LEAVES: a few dozen folded leaves fluttering down from the maples near the camera (his falling red leaves). ONE InstancedMesh, 2 tris a leaf,
   pooled + capped (RDLF.n); it sleeps (hidden, no work) when no maple is within RDLF.R m of the camera. Perf VEHICLES/ROADS: ROAD LEAVES */
const RDLF = { on: (() => { try { return localStorage.getItem('jax.rdleaf') !== 'OFF'; } catch (e) { return true; } })(), n: 40, R: 55, mesh: null, L: [], near: [], t: 0, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(), P: new THREE.Vector3(), S: new THREE.Vector3(1, 1, 1), C: new THREE.Color() };
function rdLeafMesh() { if (RDLF.mesh) return RDLF.mesh; const N = RDLF.n + RDDR.N, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.2, -.12, .035, .02, 0, 0, .19, 0, 0, -.2, 0, 0, .19, .13, .03, -.01], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));   /* (lit as if flat: a tilted leaf never goes black) */   /* a creased leaf, 2 tris */
  const cut = typeof TA !== 'undefined' && TA.on, m = new THREE.InstancedMesh(cut ? taLeafGeo() : g, cut ? taLeafMat() : new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), N); m.frustumCulled = false; m.receiveShadow = true; m.name = 'road leaves';   /* (cut leaves: 12zr TALF; TRACK MODELS: OLD keeps the 2-tri ones) */ m.userData.noLook = true; m.count = N; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.array.fill(0);   /* (a zero matrix = no leaf) */
  for (let i = 0; i < N; i++) m.setColorAt(i, RDLF.C.setHex(0xff3a5a)); for (let i = 0; i < RDLF.n; i++) RDLF.L.push({ dead: true, x: 0, y: 0, z: 0, vy: 0, ph: 0, sp: 0, gy: 0, a: 0 }); scene.add(m); return RDLF.mesh = m; }
/* LEAF DRIFTS (Colin's colin_wide: dense drifts of small red + pink leaves on the road, floating on the puddles, 'only where the car is'): the drifts lie at fixed spots
   (on the road beside the maples, + a few blown ones); only the 3 nearest the driver EXIST, filled a few dozen leaves a frame into one pool -- the same single
   instanced draw as the falling leaves. A resting leaf costs nothing (no matrix written). A wheel, or her feet, throws the leaves it meets: up, out + along, fluttering
   down where they land and staying there; on water they skate off flat instead. ROAD LEAVES switches both */
const RDDR = { K: 3, P: typeof TA !== 'undefined' && TA.on ? TALF.P : 640, get N() { return this.K * this.P; }, R: 62, spots: null, slot: [], L: null, awake: [], t: 0, stats: { thrown: 0, floats: 0, ms: 0 } };
function rdDriftSpots() { const r = RD.roads[0], n = r.n, S = []; let sd = 909, last = -99; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, PINK = 0xff7f9c;
  for (let i = 4; i < n - 4; i++) { if (i - last < 9 || r.GP[i] || r.GP[i + 2] || r.GP[i - 2] || r.LP[i]) continue; const nx = -r.TZ[i], nz = r.TX[i]; let b = null, bd = r.W[i] + 15; for (const T of RD.maples) { const d = Math.hypot(T.x - r.X[i], T.z - r.Z[i]); if (d < bd) { bd = d; b = T; } }
    if (!b && (i - last < 26 || rn() > .12)) continue; const sd2 = b ? Math.sign((b.x - r.X[i]) * nx + (b.z - r.Z[i]) * nz) || 1 : rn() < .5 ? -1 : 1, u = sd2 * (r.W[i] - 2.4 - rn() * 3.2); last = i;
    S.push({ x: r.X[i] + nx * u, y: r.Y[i] + u * r.G[i], z: r.Z[i] + nz * u, tx: r.TX[i], tz: r.TZ[i], c: b && rn() < .72 ? (((b.c >> 8) & 255) < 110 ? b.c : 0xf0442e) : PINK,   /* red under the maples, pink where it blew in (a gold tree still drops red: his palette) */ l: 3.6 + rn() * 2.6, w: 1.9 + rn() * 1.3, seed: 1 + Math.floor(rn() * 1e6) }); }
  return RDDR.spots = S; }
function rdDriftPut(q, L) { const M = RDLF.mesh, f = L.air ? L.a : 0; RDLF.E.set(L.air ? Math.sin(f) * 1.1 : L.tx, L.yaw + (L.air ? f * .5 : 0), L.air ? Math.cos(f * 1.3) * .9 : L.tz); RDLF.P.set(L.x, L.y, L.z); RDLF.S.setScalar(L.s); M.setMatrixAt(RDLF.n + q, RDLF.M.compose(RDLF.P, RDLF.Q.setFromEuler(RDLF.E), RDLF.S)); RDLF.S.setScalar(1); M.instanceMatrix.needsUpdate = true; }
function rdDriftFill(sl, k, count) { const D = sl.d, M = RDLF.mesh, base = k * RDDR.P; let sd = sl.sd; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, end = Math.min(RDDR.P, sl.at + count);
  for (let q = sl.at; q < end; q++) { const L = RDDR.L[base + q], a = rn() * 6.283, far = rn() < .2, rr = Math.pow(rn(), .62) * (far ? 1.9 : 1), lob = 1 + .3 * Math.sin(a * 3 + D.seed) + .18 * Math.sin(a * 5 + D.seed * 2), al = Math.cos(a) * rr * lob * D.l, ac = Math.sin(a) * rr * lob * D.w, x = D.x + D.tx * al - D.tz * ac, z = D.z + D.tz * al + D.tx * ac, gy = rdGroundAt(x, z, D.y + 1.4), ok = gy > D.y - 1.5 && gy < D.y + 1.2;
    L.x = x; L.z = z; L.wet = ok && rdSurf(x, z) === 'wet'; L.y = gy + (L.wet ? .012 + rn() * .008 : .03 + rn() * .05); L.yaw = rn() * 6.283; L.tx = L.wet ? 0 : (rn() - .5) * .3; L.tz = L.wet ? 0 : (rn() - .5) * .3; L.s = ok ? .85 + rn() * .65 : 0; L.air = false; L.on = false; L.cool = 0; L.vx = L.vy = L.vz = 0; L.a = rn() * 6.283; if (L.wet) RDDR.stats.floats++;
    M.setColorAt(RDLF.n + base + q, RDLF.C.setHex(rn() < .12 ? 0xb3202c : D.c).multiplyScalar(1.15 + rn() * .75)); rdDriftPut(base + q, L); }
  sl.at = end; sl.sd = sd; M.instanceColor.needsUpdate = true; }
function rdDriftTick(dt) { if (!RDDR.L) { RDDR.L = Array.from({ length: RDDR.N }, () => ({ s: 0 })); RDDR.slot = Array.from({ length: RDDR.K }, () => ({ d: null, at: RDDR.P, sd: 1 })); } if (!RDDR.spots) rdDriftSpots();
  const T = [], add = (x, y, z, vx, vz, r) => { const v = Math.hypot(vx, vz); if (v > 1.2) T.push({ x, y, z, vx, vz, v, r }); }; let F = player.pos;
  if (typeof TRK !== 'undefined' && TRK.root && TRK.root.visible) { add(TRK.pos.x, TRK.pos.y, TRK.pos.z, TRK.vel.x, TRK.vel.z, 2.3); if (TRK.ride) F = TRK.pos; } if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.v) { add(BIKE.pos.x, BIKE.pos.y, BIKE.pos.z, BIKE.v.x, BIKE.v.z, 1); if (BIKE.ride) F = BIKE.pos; }
  if (typeof VEH !== 'undefined' && VEH.list) for (const V of VEH.list) if (V.pos && V.vel) { add(V.pos.x, V.pos.y, V.pos.z, V.vel.x, V.vel.z, 1.5); if (V.ride) F = V.pos; } if (player.vel) add(player.pos.x, player.pos.y, player.pos.z, player.vel.x, player.vel.z, .55); if (RDDR.focus) F = RDDR.focus;
  RDDR.t -= dt; if (RDDR.t <= 0) { RDDR.t = .4; const near = RDDR.spots.map(D => [Math.hypot(D.x - F.x, D.z - F.z), D]).filter(q => q[0] < RDDR.R).sort((a, b) => a[0] - b[0]).slice(0, RDDR.K).map(q => q[1]);   /* which drifts exist: a slot changes hands only when its own drift has dropped out of the nearest three */
    for (const D of near) if (!RDDR.slot.some(q => q.d === D)) { const k = RDDR.slot.findIndex(q => !q.d || !near.includes(q.d)); if (k < 0) break; const Q = RDDR.slot[k]; Q.d = D; Q.at = 0; Q.sd = D.seed; for (let q = 0; q < RDDR.P; q++) RDDR.L[k * RDDR.P + q].s = 0; RDLF.mesh.instanceMatrix.array.fill(0, (RDLF.n + k * RDDR.P) * 16, (RDLF.n + (k + 1) * RDDR.P) * 16); RDLF.mesh.instanceMatrix.needsUpdate = true; RDDR.awake = RDDR.awake.filter(q => Math.floor(q / RDDR.P) !== k); } }
  let used = 0; RDDR.slot.forEach((Q, k) => { if (Q.d && (Q.d.x - F.x) ** 2 + (Q.d.z - F.z) ** 2 > 22500) { Q.d = null; Q.at = RDDR.P; for (let q = 0; q < RDDR.P; q++) RDDR.L[k * RDDR.P + q].s = 0; }   /* 150 m behind: let go */
    if (Q.d && Q.at < RDDR.P) rdDriftFill(Q, k, 48); if (Q.d) used = k * RDDR.P + Q.at; });
  RDLF.mesh.count = RDLF.n + used;   /* only the slots in use are drawn (the pool's empty ones are size 0, but the GPU still walked all 12.8k triangles of them) */
  for (const V of T) RDDR.slot.forEach((Q, k) => { if (!Q.d || Math.hypot(Q.d.x - V.x, Q.d.z - V.z) > 22) return; const r2 = V.r * V.r, f = Math.min(1, V.v / 13);
    for (let q = k * RDDR.P, e = q + Q.at; q < e; q++) { const L = RDDR.L[q]; if (!L.s || L.cool > 0) continue; const dx = L.x - V.x, dz = L.z - V.z, d2 = dx * dx + dz * dz; if (d2 > r2 || Math.abs(L.y - V.y) > 2.2) continue; const d = Math.sqrt(d2) || .1, h = Math.random(), out = (1.2 + 3.4 * h) * f, along = .12 + .4 * Math.random();
      L.vx = dx / d * out + V.vx * along; L.vz = dz / d * out + V.vz * along; L.vy = L.wet ? .25 + 1.1 * h * h * f : (.8 + 4 * h * h) * (.35 + .65 * f); L.cool = .35; L.air = true; if (!L.on) { L.on = true; RDDR.awake.push(q); } RDDR.stats.thrown++; } });
  if (!RDDR.awake.length) return; let w = 0;   /* only the leaves in motion */
  for (const q of RDDR.awake) { const L = RDDR.L[q]; if (!L.s) { L.on = false; continue; } L.cool -= dt; const dr = Math.exp(-dt * (L.air ? 1.5 : 1.9)); L.vx *= dr; L.vz *= dr; L.a += dt * 7;
    if (L.air) { L.vy = Math.max(-1.15, L.vy - 5.5 * dt); L.x += (L.vx + Math.sin(L.a) * .7) * dt; L.z += (L.vz + Math.cos(L.a * .8) * .7) * dt; L.y += L.vy * dt; if (L.vy < 0) { const g = rdGroundAt(L.x, L.z, L.y + .8); if (L.y <= g + .02) { L.wet = rdSurf(L.x, L.z) === 'wet'; L.y = Math.max(g, RD.O.y - 1.6) + (L.wet ? .014 : .04); L.air = false; L.yaw = L.a; L.tx = L.wet ? 0 : (Math.random() - .5) * .3; L.tz = L.wet ? 0 : (Math.random() - .5) * .3; if (!L.wet) L.vx = L.vz = 0; } } }
    else if (L.wet) { L.x += L.vx * dt; L.z += L.vz * dt; L.yaw += dt * Math.min(2, Math.hypot(L.vx, L.vz)); if (rdSurf(L.x, L.z) !== 'wet') { L.wet = false; L.vx = L.vz = 0; } }   /* afloat: it skates on, turning, + stops at the shore */
    rdDriftPut(q, L); if (!L.air && L.cool <= 0 && L.vx * L.vx + L.vz * L.vz < .003) L.on = false; else RDDR.awake[w++] = q; } RDDR.awake.length = w; }
function rdLeafTick(dt) { const m = RDLF.mesh; if (!RDLF.on || !RD.built || !RD.on || selecting || !RD.maples || !RD.maples.length || !rdOverLap(30)) { if (m) m.visible = false; return; } rdLeafMesh().visible = true; { const t0 = performance.now(); rdDriftTick(dt); RDDR.stats.ms += (performance.now() - t0 - RDDR.stats.ms) * .05; }
  const cp = RDLF.cam || camera.position; RDLF.t -= dt; if (RDLF.t <= 0) { RDLF.t = .5; RDLF.near = RD.maples.filter(T => Math.abs(T.x - cp.x) < RDLF.R && Math.abs(T.z - cp.z) < RDLF.R).sort((a, b) => Math.hypot(a.x - cp.x, a.z - cp.z) - Math.hypot(b.x - cp.x, b.z - cp.z)).slice(0, 4); }
  if (!RDLF.near.length && !RDLF.L.some(L => !L.dead)) return; const M = rdLeafMesh(), gone = i => { M.instanceMatrix.array.fill(0, i * 16, i * 16 + 16); }; RDLF.acc = Math.min(3, (RDLF.acc || 0) + dt * 7);   /* (~7 new leaves a second at most) */ const now = performance.now() / 1000;
  for (let i = 0; i < RDLF.n; i++) { const L = RDLF.L[i];
    if (L.dead) { if (RDLF.acc < 1 || !RDLF.near.length) continue; RDLF.acc--; const T = RDLF.near[Math.floor(Math.random() * RDLF.near.length)], a = Math.random() * 6.283, r = T.wide * Math.sqrt(Math.random());   /* (a slow trickle: ~3 a second at most) */
      L.x = T.x + Math.cos(a) * (r + .6); L.z = T.z + Math.sin(a) * (r + .6); L.y = T.y - 1.1 - Math.random() * .5; L.gy = rdTerrAt(L.x, L.z) + .02; L.vy = .55 + Math.random() * .4; L.ph = Math.random() * 6.283; L.sp = 1.5 + Math.random() * 2; L.dead = false; L.rest = 0; M.setColorAt(i, RDLF.C.setHex(T.c).multiplyScalar(.8 + Math.random() * .3)); M.instanceColor.needsUpdate = true; }
    if (Math.abs(L.x - cp.x) > RDLF.R + 10 || Math.abs(L.z - cp.z) > RDLF.R + 10) { L.dead = true; gone(i); continue; }   /* (left behind: back to the pool) */
    if (L.y > L.gy) { L.y -= L.vy * dt; L.x += (Math.sin(now * L.sp + L.ph) * .9 + .35) * dt; L.z += Math.cos(now * L.sp * .7 + L.ph) * .6 * dt; L.a = now * L.sp + L.ph; if (L.y <= L.gy) L.y = L.gy; }
    else if ((L.rest += dt) > 4) { L.dead = true; gone(i); continue; }   /* (it lies a few seconds, then goes back to the pool) */
    const fl = L.y > L.gy; RDLF.E.set(fl ? Math.sin(L.a) * .9 : 0, L.a * .4, fl ? Math.cos(L.a * 1.3) * .7 : 0); RDLF.P.set(L.x, L.y, L.z); M.setMatrixAt(i, RDLF.M.compose(RDLF.P, RDLF.Q.setFromEuler(RDLF.E), RDLF.S)); }
  M.instanceMatrix.needsUpdate = true; }
/* LAP LOOK (Colin, Dec 21: 'ours looks kind of corny next to the images: push it toward realism with cheap tricks'): a ZONE-SCOPED look, only while the
   camera is over the lap's ground. GAME = the game's own look. REAL = his video's overcast: the composite's own grade (look.js KL.cg, 05zi COLOUR: 0 extra
   draws, it is the same pass) moved to a neutral palette (less saturation, the violet cast pulled out, a gentle S-curve, a soft vignette), the base warm /
   saturation grade neutral, the aerial fog toward a pale grey sky out to the lap's far side. MIX = halfway. Leaving the zone (or GAME) puts every value
   back exactly as it was. Perf VEHICLES/ROADS: LAP LOOK */
const RDLK = { look: (() => { try { const v = localStorage.getItem('jax.rdlook'); return v === 'REAL' || v === 'MIX' ? v : 'GAME'; } catch (e) { return 'GAME'; } })(), inZone: false, saved: null, U: { uReal: { value: 0 }, uStraw: { value: .38 } },
  REAL: { cg: { exp: .05, con: 1.1, sat: .74, temp: .06, tint: -.3, lift: .015, gamma: 1.03, gain: .98, vig: .3 }, sat: 1, warm: [1, 1, 1], fog: [0xb9bfc6, 90, 800] }, sky: null };
/* the OVERCAST DOME: a pale grey-white gradient inside the game's day sky (r 650 < its 690), on the camera, only while LAP LOOK is on over the lap; on the
   mirror's layer 9 too (the wet sheets reflect his grey sky, not our violet one). 1 draw, 384 tris; fog off, no tone map (it is display colour) */
function rdSkyDome() { if (RDLK.sky) return RDLK.sky; rdTable(); const m = new THREE.Mesh(new THREE.SphereGeometry(650, 16, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    uniforms: Object.assign({ uK: { value: 1 } }, RDT.U), vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uK, srfT; uniform sampler2D srfTN; varying vec3 vD; void main() { vec3 d = normalize(vD); float h = max(d.y, 0.); vec2 q = d.xz / (h + .22);
      float a = texture2D(srfTN, q * .16 + srfT * .0006).r, b = texture2D(srfTN, q.yx * .41 - srfT * .001).r, k = smoothstep(.34, .66, a * .68 + b * .32) * smoothstep(0., .16, h);   /* soft cloud banks (the same table) */
      vec3 hz = vec3(.80, .83, .86), up = mix(vec3(.47, .53, .61), vec3(.80, .83, .86), k); vec3 c = mix(hz, up, smoothstep(0., .38, h)); if (d.y < 0.) c = mix(hz, vec3(.55, .58, .61), min(1., -d.y * 5.)); gl_FragColor = vec4(c, uK); }` }));
  m.renderOrder = -9; m.frustumCulled = false; m.name = 'lap overcast sky'; m.userData.noLook = true; m.layers.enable(9); m.visible = false; m.onBeforeRender = function (r, sc, cam) { this.position.copy(cam.position); this.updateMatrixWorld(true); }; scene.add(m); return RDLK.sky = m; }
function rdLookTick() { if (typeof KL === 'undefined' || !KL.cg) return; const T = RD.terr, cp = RDLF.cam || camera.position;
  const want = RDLK.look !== 'GAME' && RD.built && RD.on && !selecting && T && cp.x > T.x0 - 20 && cp.x < T.x0 + T.nx * T.gs + 20 && cp.z > T.z0 - 20 && cp.z < T.z0 + T.nz * T.gs + 20;
  if (RDLK.sky) RDLK.sky.visible = want && !RD.night; if (!want) { if (RDLK.saved) { const S = RDLK.saved; Object.assign(KL.cg, S.cg); KL.sat = S.sat; KL.warm.copy(S.warm); if (scene.fog && S.fog) { scene.fog.color.copy(S.fog[0]); scene.fog.near = S.fog[1]; scene.fog.far = S.fog[2]; } RDLK.saved = null; } RDLK.inZone = false; RDLK.U.uReal.value = 0; return; }
  if (!RDLK.saved) RDLK.saved = { cg: { ...KL.cg }, sat: KL.sat, warm: KL.warm.clone(), fog: scene.fog ? [scene.fog.color.clone(), scene.fog.near, scene.fog.far] : null };
  const S = RDLK.saved, L = RDLK.REAL, k = RDLK.look === 'MIX' ? .5 : 1; RDLK.inZone = true; RDLK.U.uReal.value = k; if (!RD.night) { const D = rdSkyDome(); D.visible = true; D.material.uniforms.uK.value = k; }
  for (const key in L.cg) KL.cg[key] = S.cg[key] + (L.cg[key] - S.cg[key]) * k; KL.sat = S.sat + (L.sat - S.sat) * k; KL.warm.set(S.warm.x + (L.warm[0] - S.warm.x) * k, S.warm.y + (L.warm[1] - S.warm.y) * k, S.warm.z + (L.warm[2] - S.warm.z) * k);
  if (scene.fog && S.fog) { scene.fog.color.copy(S.fog[0]).lerp(RDLF.C.setHex(L.fog[0]), k); scene.fog.near = S.fog[1] + (L.fog[1] - S.fog[1]) * k; scene.fog.far = S.fog[2] + (L.fog[2] - S.fog[2]) * k; } }
/* the game's NEAR SKYLINE RINGS follow the camera at a few hundred metres, and the x2 lap is 480 m long: over the lap they stood ON the far track and slid along with
   you. Hidden while the camera is over the lap (0 draws saved is the bonus); hznTick turns them back on by itself the frame you leave */
const rdOverLap = (m = 0) => !RD.city && rdOverBox(m);   /* (the city keeps its own skyline + sky) */
function rdOverBox(m = 0) { const T = RD.terr, cp = RDLF.cam || camera.position; return !!(RD.built && RD.on && T && cp.x > T.x0 - m && cp.x < T.x0 + T.nx * T.gs + m && cp.z > T.z0 - m && cp.z < T.z0 + T.nz * T.gs + m); }
function rdHorizon() { if (RD.city) { stHorizon(); return; } const over = !selecting && rdOverLap(); if (typeof PUFFB !== 'undefined' && PUFFB.uNear) PUFFB.uNear.value = over || (RD.built && rdOverLap(140)) ? 1 : 0;   /* smoke + spray thin out right in front of the lens here (03 puff): never a white screen */ if (typeof farG !== 'undefined') { if (over && farG.visible) { farG.visible = false; RD.farHid = true; } else if (!over && RD.farHid) { farG.visible = true; RD.farHid = false; } }   /* (the violet mist rings) */
  if (typeof cldU !== 'undefined') cldU.uLap.value = over ? 1 : 0;
  if (typeof HZW !== 'undefined' && HZW.m && typeof RNG !== 'undefined') { const U = HZW.m.material.uniforms, k = over && RNG.on; U.uFog = k ? RNG.U.uMist : MTNU.uFog; if (k) { HZW.m.position.y = camera.position.y + 40; U.uEye.value = camera.position.y + 34; } }   /* the city's FOG WALL (a violet ring at 640 m, up to eye level) drew a bright magenta bar under the lap's mountains: here it takes the mountains' own mist + stands ~2 degrees up behind their feet, so no strip of bright sky shows between (hznTick sets it back every frame) */
  if (over && typeof cldU !== 'undefined') for (const u of [cldU.uOff0, cldU.uOff1, cldU.uOff2]) u.value.y = RDLK.U.uReal.value > .4 && !RD.night ? 5000 : RD.O.y;   /* (+ no LOW banks here, 00c: 150 m wide cards 13-26 m up that follow the camera, they cut the lap's hills in a straight line + filled the screen: his 'fog', then 'all white') */    /* (LAP LOOK REAL has its own grey clouds: these go out of sight) the weather CLOUDS hang at a fixed height and the lap is 120 m up: from a high camera they drifted BELOW you (the violet streak). Raised with the ground here; their own tick sets them back */
  if (typeof HZN === 'undefined' || !over) return; for (const id of ['city', 'cnear', 'cmid', 'cmark']) if (HZN.g[id]) HZN.g[id].visible = false; }
/* LAP LOOK REAL, the LIGHT: BAKED AMBIENT OCCLUSION on the ground (aAO, used only while uReal > 0): a dark band at the slab / wall / tyre feet (the grass
   tucked under the kerb's apron), soft shade under every maple, hedge + cliff; and his grass tone (a little less green, more straw) */
function rdBakeAO(g) { return rdDrain(rdBakeAOG(g)); }
function* rdBakeAOG(g) { const T = RD.terr; if (!T) return; const n = T.nx * T.nz, A = new Float32Array(n).fill(1);
  for (let id = 0; id < n; id++) { if (!(id % 12000)) yield; const d = T.D[id], kE = T.kE[id]; if (d > 1e8) continue; const e = d - kE - RDK.apron; if (e > -.5 && e < 3) A[id] *= 1 - .5 * Math.pow(1 - Math.max(0, e) / 3, 2); }
  const C = [...(RD.aoP || []), ...(RD.cliffPlans && RD.cliffPlans.length ? [] : (RD.cliffs || []).filter((c, i) => i % 2 === 0).map(c => [c.x, c.z, 9, .45]))];
  for (const [x, z, r, k] of C) { const j0 = Math.max(0, Math.floor((x - r - T.x0) / T.gs)), j1 = Math.min(T.nx - 1, Math.ceil((x + r - T.x0) / T.gs)), k0 = Math.max(0, Math.floor((z - r - T.z0) / T.gs)), k1 = Math.min(T.nz - 1, Math.ceil((z + r - T.z0) / T.gs));
    for (let kk = k0; kk <= k1; kk++) for (let j = j0; j <= j1; j++) { const dd = Math.hypot(T.x0 + j * T.gs - x, T.z0 + kk * T.gs - z) / r; if (dd < 1) A[kk * T.nx + j] *= 1 - k * (1 - dd * dd); } }
  g.setAttribute('aAO', new THREE.BufferAttribute(A, 1)); }
function rdGroundReal(mat) { const ob = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { if (ob) ob(sh, r); Object.assign(sh.uniforms, RDLK.U, RDT.U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAO; varying float vAO, vGy;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvAO = aAO; vGy = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uReal, uSt, uSea, uStraw; varying float vAO, vGy;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .3, wsd);').replace('#include <color_fragment>', `#include <color_fragment>
      float wsd = uSt * smoothstep(.42, .08, vGy - uSea); diffuseColor.rgb *= 1. - .5 * wsd;   /* WET SAND: the shore darkens + shines just above the water */
      if (uReal > 0.) { float gl = dot(diffuseColor.rgb, vec3(.299, .587, .114)); diffuseColor.rgb = mix(diffuseColor.rgb, gl * vec3(1.12, 1.04, .78), uStraw * uReal) * mix(1., vAO, uReal); }   /* (12z LAP LOOK REAL) straw-toned grass + the baked AO */`); };
  mat.customProgramCacheKey = (k => () => (k ? k() : '') + 'rdgr3')(mat.customProgramCacheKey); mat.needsUpdate = true; }
/* cut a merged (un-indexed) mesh into squares of cell metres, so the camera culls what it does not see (the ribbon used to be drawn whole, 32k tris in every view) */
/* an INDEXED mesh cut into squares that share its vertices (the ground): each its own index + bounds, the first is the mesh itself */
function rdTiles(m, cell) { return rdDrain(rdTilesG(m, cell)); }
function* rdTilesG(m, cell) { const g = m.geometry, P = g.attributes.position.array, ix = g.index.array, by = new Map(), out = [];
  for (let t = 0; t < ix.length; t += 3) { if (!(t % 15000)) yield; const a = ix[t] * 3, K = Math.floor(P[a] / cell) * 4099 + Math.floor(P[a + 2] / cell); let L = by.get(K); if (!L) by.set(K, L = []); L.push(ix[t], ix[t + 1], ix[t + 2]); }
  for (const L of by.values()) { yield; const h = new THREE.BufferGeometry(), b = new THREE.Box3(), v = new THREE.Vector3(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(new Uint32Array(L), 1)); for (const i of L) b.expandByPoint(v.fromArray(P, i * 3)); h.boundingBox = b; h.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    const q = out.length ? new THREE.Mesh(h, m.material) : m; q.geometry = h; q.name = m.name; q.receiveShadow = true; out.push(q); } return out; }
function rdSquares(g, cell) { return rdDrain(rdSquaresG(g, cell)); }
function* rdSquaresG(g, cell) { const P = g.attributes.position.array, by = new Map(), out = []; for (let t = 0; t < P.length; t += 9) { if (!(t % 45000)) yield; const K = Math.floor((P[t] + P[t + 3] + P[t + 6]) / 3 / cell) * 4099 + Math.floor((P[t + 2] + P[t + 5] + P[t + 8]) / 3 / cell); let L = by.get(K); if (!L) by.set(K, L = []); L.push(t / 9); }
  for (const [K, L] of by) { yield; const h = new THREE.BufferGeometry(); h.userData.K = K; for (const k in g.attributes) { const A = g.attributes[k], n = A.itemSize * 3, B = new Float32Array(L.length * n); L.forEach((t, q) => B.set(A.array.subarray(t * n, t * n + n), q * n)); h.setAttribute(k, new THREE.BufferAttribute(B, A.itemSize)); } out.push(h); } return out; }
function rdMirMat(mat) { if (mat.userData.mir) return mat; mat.userData.mir = 1; RDM.U = { tMir: { value: null }, mirMat: { value: RDM.mat }, uSky: { value: new THREE.Vector3(.6, .6, .66) }, mirOn: { value: 0 }, mirLift: { value: .06 } };
  rdTable(); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, RDM.U, RDLK.U, RDT.U, RD.city ? { ...STW.U, ...STT.U } : {});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aWet; attribute vec4 aRd; attribute vec2 aEx; varying vec2 vEx; varying float vWet; varying vec4 vMirUv, vRd; varying vec2 vWp; uniform mat4 mirMat;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvWet = aWet; vRd = aRd; vEx = aEx; vec4 wp4 = modelMatrix * vec4(transformed, 1.0); vWp = wp4.xz; vMirUv = mirMat * wp4;' + (RD.paintV || ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      ${SRF.glsl} uniform sampler2D tMir; uniform vec3 uSky; uniform float mirOn, mirLift, uReal, uSt; ${RD.city ? 'uniform float uNt;' : ''} varying vec2 vEx; varying float vWet; varying vec4 vMirUv, vRd; varying vec2 vWp;
      vec4 rdDice(vec2 id) { return texelFetch(srfTN, ivec2(mod(id * vec2(17., 59.) + vec2(5., 11.), 256.)), 0); }${RD.city ? ST_WET : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float krb = step(1.5, vWet), asp = step(.5, vWet) * (1. - krb), mud = step(vWet, -.5), srf = asp + mud + krb, wF = 0., hWet = 0., damp = 0., agg = .5, gloss = 0., bmp = 0.;
        if (srf > .5) { float hh = srfPud(vWp), nr = .5; agg = texture2D(srfTN, vWp / 2.6).g;
          float e = hh - srfLv + (agg - .5) * .0012; hWet = max(0., hh - srfLv);   /* (how deep: the shallows near the edge stay clear) */   /* the stones nibble the water's edge */
          wF = smoothstep(-.0025, .0025, e); damp = smoothstep(-.006, -.0005, e);   /* the sheet, and the thin DAMP RIM soaked round it */
          if (uSt > .5) { vec3 c = diffuseColor.rgb; float u = vRd.x, v = vRd.y, sl = vRd.w, ed = vRd.z - abs(u), mid = texture2D(srfTN, vWp / 47. + .21).r, aw = fwidth(u) + .004;
            if (asp > .5) {
              c = vec3(dot(c, vec3(.3333))) * vec3(1.13, 1.03, .87) * .6 * (.88 + .24 * agg) * (.92 + .16 * mid);   /* his tarmac: smooth, even, dark NEUTRAL grey (the tint only undoes the violet daylight); fine grain, a very slow drift */
              float str = texture2D(srfTN, vec2(v / 5.2, sl / 170.)).g, tm = 0.;
              float blo = texture2D(srfTN, vWp / 9.3 + .37).r, far = smoothstep(.004, .03, fwidth(u));   /* PAINTED WEAR that still reads metres away (the fine grain blurs to flat grey there): brushed patches ~1-2 m across, soft streaks down the driving line, pale + dark stones up close */
              float pat = smoothstep(.40, .60, blo * .8 + mid * .2 + (agg - .5) * .16), st2 = smoothstep(.35, .7, texture2D(srfTN, vec2(u / 3.1, sl / 34.)).g);
              c *= mix(.74, 1.2, pat) * mix(.86, 1.12, st2); c *= 1. + (smoothstep(.58, .74, agg) * .5 - smoothstep(.42, .26, agg) * .42) * (1. - .8 * far);
              for (int k = 0; k < 2; k++) { float q = sl / 58. + float(k) * .37, f = fract(q); vec4 h = rdDice(vec2(floor(q), 40. + float(k))); float o = (h.r - .5) * 3.4 + (h.g - .5) * 5. * f * f, w = .15 + .1 * h.a; vec2 z = (abs(vec2(v - o - .85, v - o + .85))) / w; tm += (exp(-z.x * z.x) + exp(-z.y * z.y)) * smoothstep(0., .22, f) * smoothstep(1., .55, f) * step(.25, h.a) * (.5 + .5 * h.b); }
              c *= 1. - min(.55, .5 * tm * (.55 + .7 * str)) - .1 * exp(-pow(v / 2.4, 2.)); gloss = min(.6, tm * .3);   /* long soft TYRE MARKS in pairs, sweeping along the driving line */
              float wob = (mid - .5) * .07 + (agg - .5) * .012, au = abs(u) + wob;   /* nothing computer-perfect: every painted edge wanders a centimetre or two */
              vec2 nb = vec2(vRd.z - au, -(vEx.x + .42)); float kd = length(max(nb, 0.)) + min(max(nb.x, nb.y), 0.);   /* the distance to the kerb's own rounded outline (its nose .42 m past the run) */
              c *= 1. - .3 * exp(-max(kd - .38, 0.) / .22) * step(.0, kd);   /* grime caught along the band */
              float ba = smoothstep(-aw, aw, kd - .02) * smoothstep(aw, -aw, kd - .38), sm = smoothstep(.03 + aw, .0, abs(kd)); vec3 bc = vec3(.58, .52, .43) * (.88 + .24 * mid) * (.88 + .24 * agg);
              float mouth = step(.5, vEx.y) * smoothstep(-.45, -.8, vEx.x), ln = mouth * smoothstep(aw, -aw, abs(au - vRd.z + .2) - .17); ba = max(ba, ln); ${RD.city ? 'ba = 0.; sm = 0.; mouth = 0.;' : ''}   /* across a JUNCTION's mouth: the solid grey line */
              bmp = agg * .002 + .03 * smoothstep(.0, .07, kd - .02) * smoothstep(.0, .07, .38 - kd);   /* the band stands a little proud, bevelled */
              float aS = fwidth(sl) + .004, wear = 1. - .5 * smoothstep(.5, .85, agg + (mid - .5) * .8);
              float ds = abs(fract(sl / 3.) - .5) * 3., dash = step(1.5, vEx.y) * smoothstep(aS, -aS, ds - .85 + wob) * smoothstep(aw, -aw, abs(u + wob) - .14);   /* the CENTRE LINE: 1.7 m dashes, 1.3 m apart; each sits inside one 3 m road segment, so it is always straight */
              float dg = abs(fract((sl + au * .75) / 1.7) - .5) * 1.7, da = fwidth(sl + au * .75) + .004, diag = mouth * smoothstep(da, -da, dg - .5) * smoothstep(aw, -aw, abs(au - vRd.z + 1.35) - .62);   /* + the row of DIAGONAL dashes beside the junction's line */
              c = mix(c, bc, ba); c *= 1. - .8 * sm * step(kd, .05); c = mix(c, vec3(.92, .86, .74), max(dash, diag) * wear * (1. - .35 * min(1., tm)));
              ${RD.city ? ST_PAINT : ''}
              float dst = smoothstep(.9, 0., ed + (mid - .5) * 3.) * (1. - ba); c = mix(c, vec3(.30, .255, .20) * (.7 + .6 * agg), dst * .22);
            } else if (krb > .5) { c = mix(c, vec3(dot(c, vec3(.33))) + .12, .3 * wF); }   /* the kerb under the sheet: its red washed out */
            else { float trk = exp(-pow((abs(v) - .95) / .5, 2.)), cl = texture2D(srfTN, vWp / 6.).g; c *= (.7 + .6 * cl) * (.75 + .5 * mid) * (1. - .38 * trk * (.6 + .8 * nr)); bmp = cl * .03 - trk * .03; }   /* the MUD: clods + two worn ruts */
            ${RD.paintX || '' /* (12zzz_peakroad: what a track paints on its tarmac; c = the colour) */}
            c = mix(c, c * .66, damp);   /* wet = darker */
            diffuseColor.rgb = c; }
          else { wF *= asp; diffuseColor.rgb *= 1. - .3 * asp * (1. - wF); } }${RD.mudX || '' /* (12zzzzz_bgwild: grass eats a worn track's edge) */}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (srf > .5 && uSt > .5 && krb < .5) { float dry = mix(.93, .78, agg) - gloss * .35; roughnessFactor = mix(mix(dry, .42, damp), .05, wF); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (srf > .5 && uSt > .5) { float hB = bmp * (1. - wF); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(hB) * r1 + dFdy(hB) * r2) * smoothstep(60., 12., length(vViewPosition))); }   /* the stones + cracks catch the light (near only) */`)
      .replace('#include <opaque_fragment>', `if (uSt > .5 && asp + mud > .5) { vec3 raw = totalDiffuse + totalSpecular * .4 + totalEmissiveRadiance; outgoingLight = mix(outgoingLight, raw, .92); ${RD.city ? ST_LIGHT : ''} }   /* the ROAD shades smoothly: TOON's hard brightness steps (look.js uLkBandK) cut it into flat pale sheets with ragged edges, near-black beside them (its grey sits right on a step) */
        if (wF > .01) { vec3 bn = uSt > .5 ? srfBend(vWp) : vec3(0.); vec2 dis = bn.xy * .42; float crest = bn.z;   /* the kit: drift, rain, RIPPLES where wheels + feet go */
          vec2 mu = vMirUv.xy / vMirUv.w + dis; vec3 m = mirOn > .003 ? mix(uSky, texture2D(tMir, mu).rgb, mirOn) : uSky;   /* (no mirror pass: the flat sky, so a puddle never flashes dark) */ float lm = dot(m, vec3(.299, .587, .114)); m = mix(vec3(lm), m, mix(.22, .7, uSt)); m = mix(m * (1.05 - mirLift * 4.) + mirLift, m * mix(.62, .84, smoothstep(.15, .75, lm)), uSt);   /* the picture in the water: a step darker than the thing itself, the darks deeper (trees, walls + kerbs stand out of the pale sky) */ m *= 1. + crest * .5; ${RD.city ? 'm = mix(m, vec3(dot(m, vec3(.3, .55, .15))), .25 * (uTod.y + uTod.w)) * (1. - .42 * uTod.y - .36 * uTod.w);   /* (the city: a low sun\'s sky lay in the puddles as flat pale sheets) */' : ''}
          float ndv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), fr = mix(mix(1., .35 + .65 * pow(1. - ndv, 2.), uReal), (.1 + .88 * pow(1. - ndv, 2.4)) * mix(.3, 1., smoothstep(.0, .05, hWet)), uSt); outgoingLight = mix(outgoingLight, m, wF * (asp > .5 ? .92 : krb > .5 ? .5 : .6) * fr); }   /* the sheet: looking down (or in its shallow edge) you see the wet tarmac through it; the mirror takes over at low angles */
        ${RD.city ? ST_WETADD : ''}
        #include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => (RD.city ? 'rdmir16w' : 'rdmir14') + (RD.mudX ? 'bgw' : ''); mat.needsUpdate = true; return mat; }
/* THE WATER (ponds, channels, the sea): the one plane, its material patched. The bed's real height under every pixel (tD: the terrain grid, read on the
   ground's own triangles, so the shoreline is exact) gives the depth: wet sand -> his turquoise -> deep teal; a thin breathing foam line at the edge; two
   drifting wave layers; the sky + trees reflected from the ROAD's mirror (looked up by direction: the plane is 1.65 m lower), stronger at a glance. 0 passes */
function rdWaterMat(mat) { if (mat.userData.wat) return mat; mat.userData.wat = 1; rdTable(); mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, RDM.U, RDT.U, { uMist: RNG.U.uMist, uSeaM: RNG.U.uOn });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying float vPt; attribute float aPt; uniform sampler2D srfHT; uniform vec4 srfHB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPt = aPt; if (aPt > .5) { vec2 fu = ((modelMatrix * vec4(position, 1.)).xz - srfHB.xy) * srfHB.z, fe = min(fu, 1. - fu); if (srfHB.w > .5 && min(fe.x, fe.y) > .024) transformed.y += textureLod(srfHT, fu, 0.).x; }   /* (12zk) the fine patch rides the field */').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWq = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      ${SRF.glsl} uniform sampler2D tMir, tD; uniform vec3 uSky; uniform mat4 mirMat; uniform float mirOn, uSt, uSea; uniform vec4 uDb; uniform vec3 uMist; uniform float uSeaM, uPt; uniform sampler2D tRb; uniform vec4 uRb; varying vec3 vWq; varying float vPt; vec4 fW = vec4(0.); float shA = 1.;
      float rdBed(vec2 p) { ivec2 n = textureSize(tD, 0); vec2 q = clamp((p - uDb.xy) / uDb.z, vec2(0.), vec2(n) - 1.001), f = fract(q); ivec2 i = ivec2(q); float b = texelFetch(tD, i + ivec2(1, 0), 0).r, c = texelFetch(tD, i + ivec2(0, 1), 0).r;
        return f.x + f.y <= 1. ? texelFetch(tD, i, 0).r * (1. - f.x - f.y) + b * f.x + c * f.y : texelFetch(tD, i + 1, 0).r * (f.x + f.y - 1.) + b * (1. - f.y) + c * (1. - f.x); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        fW = srfField(vWq.xz); if (uPt > .5 && vPt < .5) { vec2 fu = (vWq.xz - srfHB.xy) * srfHB.z, fe = min(fu, 1. - fu); if (min(fe.x, fe.y) > .02) discard; }   /* the plane steps aside for its patch */
        float bd = uSea - rdBed(vWq.xz), onR = 0.; if (uRb.z > 0.) { vec2 ru = (vWq.xz - uRb.xy) * uRb.zw, re = min(ru, 1. - ru); if (min(re.x, re.y) > 0.) { float rb = -texture2D(tRb, ru).r; onR = smoothstep(.12, .5, bd - rb); bd = min(bd, rb); } }   /* the ROAD under it, where it dips in */
        float dp = max(0., bd + fW.x), far = smoothstep(160., 30., length(vViewPosition)); vec2 wv = (texture2D(srfTW, vWq.xz / 9. + vec2(srfT * .021, srfT * .013)).rg + texture2D(srfTW, vWq.zx / 3.7 - vec2(srfT * .03, srfT * .017)).rg - 1.) * mix(.35, 1., far); vec3 bn = srfBend(vWq.xz); wv += bn.xy * 4. * far; wv -= clamp(fW.yz, -1.6, 1.6) * 2.6; float foam = 0.;
        if (uSt > .5) { float nz = texture2D(srfTN, vWq.xz / 23. + srfT * .004).r; vec3 w = mix(vec3(.17, .50, .46), vec3(.05, .31, .32), smoothstep(.15, 1.3, dp)); w = mix(w, vec3(.015, .10, .13), smoothstep(1., 3.6, dp)); w = mix(vec3(.33, .27, .18), w, smoothstep(0., .4, dp + (nz - .5) * .15));
          float sw = dp - .05 - .035 * sin(srfT * .7 + nz * 14.); foam = smoothstep(.055, .0, abs(sw)) * .85 + smoothstep(.62, .7, nz + wv.x * .3) * smoothstep(.5, .1, dp) * .35; float fn = texture2D(srfTN, vWq.xz / 2.6 + srfT * .02).r * .6 + texture2D(srfTN, vWq.zx / .9 - srfT * .03).r * .4; float br = smoothstep(.0, .07, fW.w * 1.05 - fn * 1.05 - .02) * (.72 + .28 * step(.5, fract(fn * 7.))); foam = max(foam * (1. - onR * .75), br); w *= 1. + clamp(fW.x * 1.8, -.45, .6); w = mix(w, vec3(.035, .055, .075) * (.8 + .5 * nz), onR * .72 * smoothstep(1.1, .1, dp));
          float ed = dp + (fn - .5) * .16 + (nz - .5) * .22; shA = mix(1., smoothstep(.0, .34, ed), onR); if (onR > .5 && ed < .012) discard; diffuseColor.rgb = mix(w * (.9 + .25 * nz), vec3(.8, .84, .82), clamp(foam, 0., 1.)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (uSt > .5) roughnessFactor = mix(.09, .7, clamp(foam, 0., 1.));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (uSt > .5) normal = normalize(normal + (viewMatrix * vec4(wv.x * .22, 0., wv.y * .22, 0.)).xyz);')
      .replace('#include <opaque_fragment>', `if (uSt > .5) { vec3 C = cameraPosition; vec3 D = vWq - vec3(C.x, 2. * uSea - C.y, C.z); vec4 q = mirMat * vec4(D, 0.); vec3 m = mirOn > .003 ? mix(uSky, texture2D(tMir, q.xy / q.w + wv * .045 + clamp(fW.yz, -1., 1.) * .16).rgb, mirOn) : uSky; float lm = dot(m, vec3(.299, .587, .114)); m = mix(vec3(lm), m, .6);
          float ndv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight = mix(outgoingLight, m, (.07 + .75 * pow(1. - ndv, 3.)) * (1. - clamp(foam, 0., 1.)) * smoothstep(0., .12, dp)); diffuseColor.a = max(shA, .75 * shA + .25 * clamp(foam, 0., 1.)); }
        #include <opaque_fragment>`)
      /* THE HORIZON SEAM (Colin: the mountains float, a straight bar under them): the sea mirrored the bright sky right out to its far edge, so it read as open sky below the mist. It
         goes into the mountains' own mist (12zt) with distance, in uneven banks: ground, hazy water, mist, foothills. Only while the far range is on */
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        if (uSeaM > .5) { float sd = length(vWq.xz - cameraPosition.xz), mb = texture2D(srfTN, vWq.xz / 310. + srfT * .0011).r * .65 + texture2D(srfTN, vWq.zx / 97. - srfT * .0017).r * .35;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(uMist, 1.)).rgb, max(smoothstep(35., 300., sd * (.55 + .9 * mb)), smoothstep(260., 420., sd))); }`); };
  mat.customProgramCacheKey = () => 'rdwat8'; mat.needsUpdate = true; return mat; }
/* THE KERBS UNDER WATER (his frame: a puddle lies over the tarmac AND the kerb foot, the red showing through washed out): the asset modeler's kerb blocks get the same field + mirror.
   Their texture's top three rows are the blocks (v > .25); the concrete walls below stay dry */
function rdKerbFilm(mat) { if (!mat || mat.userData.film) return; mat.userData.film = 1; const ob = mat.onBeforeCompile, ok = mat.customProgramCacheKey; mat.onBeforeCompile = function (sh, r) { if (ob) ob.call(this, sh, r); Object.assign(sh.uniforms, RDM.U, RDT.U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vKm; varying vec2 vKw; uniform mat4 mirMat;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 kwp = modelMatrix * vec4(transformed, 1.); vKw = kwp.xz; vKm = mirMat * kwp;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SRF.glsl + 'uniform sampler2D tMir; uniform vec3 uSky; uniform float mirOn, uSt; varying vec4 vKm; varying vec2 vKw; float kF = 0.;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (uSt > .5 && vMapUv.y > .25) { float e = srfPud(vKw) - srfLv; kF = smoothstep(-.002, .003, e); diffuseColor.rgb *= 1. - .35 * smoothstep(-.006, -.0005, e) * (1. - kF); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) + .12, .3 * kF); }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .12, kF);')
      .replace('#include <opaque_fragment>', 'if (kF > .01) { vec3 m = mirOn > .003 ? mix(uSky, texture2D(tMir, vKm.xy / vKm.w + srfBend(vKw).xy * .42).rgb, mirOn) : uSky; float nv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.); outgoingLight = mix(outgoingLight, m * .8, kF * .5 * (.45 + .55 * pow(1. - nv, 1.6))); }\n#include <opaque_fragment>'); };
  mat.customProgramCacheKey = function () { return (ok ? ok.call(this) : '') + 'rdfilm5'; }; mat.needsUpdate = true; }
function rdBedTex() { const T = RD.terr, t = new THREE.DataTexture(new Float32Array(T.H), T.nx, T.nz, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; if (RDT.U.tD.value) RDT.U.tD.value.dispose(); RDT.U.tD.value = t; RDT.U.uDb.value.set(T.x0, T.z0, T.gs, 0); RDT.U.uSea.value = RD.O.y - 1.6; }
/* is any WATER in view? Screen rays followed down onto what they really hit (the road at its own height, asphalt OR dirt, the hills, the sea): a few every 30 ms until one lands in water;
   that keeps the mirror for 2.5 s + the search rests for 1. No water in view, or away from the lap: no mirror pass at all.
   (It asked rdSurf, which answers 'dirt' before it looks for a puddle: the mud bends' puddles never counted + went flat grey; + it met the ground at one fixed height) */
const _rdSee = new THREE.Vector3(), _rdSw = { h: 0, u: 0, w: 0, ri: 0, i: 0, t: 0 };
function rdWaterRay(P, d) { const sea = RD.city ? -1e9 : RD.O.y - 1.6; for (let t = .8; t < 330;) { const st = Math.max(.5, t * .05), x = P.x + d.x * t, y = P.y + d.y * t, z = P.z + d.z * t; if (y < sea) return rdTerrAt(x, z) < sea;
    const q = rdRoadAt(x, z, y - d.y * st, _rdSw); if (q && y <= q.h) return Math.abs(q.u) <= q.w + RDK.kw && rdWetness(x, z) > .55; if (y <= rdRelTop(x, z)) return false; t += st; } return false; }
function rdWaterLook(n) { const C = camera; for (let k = 0; k < n; k++) { const i = RDM.ray = ((RDM.ray || 0) + 1) % 4096, u = (i * .7548777) % 1, v = (i * .5698403) % 1; _rdSee.set(u * 2 - 1, v * 2 - 1, .5).unproject(C).sub(C.position).normalize(); if (_rdSee.y < -.004 && rdWaterRay(C.position, _rdSee)) return true; } return false; }   /* (an even scatter over the whole screen, never the same spot twice) */
function rdWaterSeen() { const now = performance.now(); if (now - (RDM.seen || -1e9) > 1000 && now - (RDM.seeT || 0) > 30) { RDM.seeT = now; if (rdOverBox(60) && rdWaterLook(5)) RDM.seen = now; } return now - (RDM.seen || -1e9) < 2500; }
/* the mirror leaves out the walls + rock a long way off: a third of the screen's size, in a puddle, they are a grey line (it drew 27k triangles of them again) */
/* the road's FAR tiles: past RD.ribD m (110) a tile is drawn with its flat 5-strip cross-section (a third of the triangles; the rounded kerb is under a pixel there) */
function rdRibLod() { if (!RD.ribLod || RD.city || !RD.on) return; const c = RDLF.cam || camera.position, D = RD.ribD || 110; for (const [m, f, s] of RD.ribLod) { const far = c.distanceTo(s.center) - s.radius > D; m.visible = !far; f.visible = far; } }
function rdMirLean(p) { const G = RD.G; if (!G || RD.city) return; if (RDM.lean !== G) { RDM.lean = G; RDM.far9 = []; G.traverse(m => { if ((m.isMesh || m.userData.rweld) && /^(track (walls|rock)|road roadside.*)$/.test(m.name) && m.layers.isEnabled(9)) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.updateWorldMatrix(true, false); const q = m.geometry.boundingSphere; RDM.far9.push([m, q.center.clone().applyMatrix4(m.matrixWorld), q.radius]); } }); } const D = RDM.leanD || 62; for (const [m, c, r] of RDM.far9) if (c.distanceTo(p) - r < D) m.layers.enable(9); else m.layers.disable(9); }
/* the parked truck's springs were drawn wherever it stood, in view or not (6.5k triangles) */
const _rdLf = new THREE.Frustum(), _rdLm = new THREE.Matrix4(), _rdLs = new THREE.Sphere(); function rdLeanCoils() { if (typeof TRK === 'undefined' || !TRK.root) return; let m = RDM.coil; if (!m || !m.parent) { m = null; TRK.root.traverse(o => { if (o.name === 'truck coils') m = o; }); RDM.coil = m; if (!m) return; } _rdLf.setFromProjectionMatrix(_rdLm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); _rdLs.center.copy(TRK.pos); _rdLs.radius = 5; m.visible = TRK.ride || _rdLf.intersectsSphere(_rdLs); }
/* RDMF.lit: the lights are on its layers too. A camera that sees no light makes every lit thing it shows ask for a second shader (4 to 5 of them, in the middle of a fight), and every lit thing in the city looks its shader up again after each mirror picture (docs/SPEED.md 49; perf PERFORMANCE: MIRROR LIGHTS, jax.mirlit) */
/* the mirror shows only what is on its layers (9, at night 10): a handful of the scene's ~370 roots, but three walks all of them and works out every matrix again for it. So it gets the roots that have something for it; the list is made anew every 20 pictures. The same picture (docs/SPEED.md 42; perf PERFORMANCE: MIRROR, jax.mirfew) */
const RDMF = { on: (() => { try { return localStorage.getItem('jax.mirfew') !== '0'; } catch (e) { return true; } })(), n: 0, L: [], all: 0, lit: (() => { try { return localStorage.getItem('jax.mirlit') !== '0'; } catch (e) { return true; } })() };
function rdMirDraw(R, M) { if (!RDMF.on) return R.render(scene, M); const all = scene.children; if (RDMF.n-- <= 0 || RDMF.all !== all.length) { RDMF.n = 20; RDMF.all = all.length; for (const o of all) o.traverse(c => { if (c.isLight) { if (RDMF.lit) c.layers.mask |= 1536; else c.layers.mask &= ~1536; } }); const has = o => { if (o.layers.mask & 1536) return true; for (const c of o.children) if (has(c)) return true; return false; }; RDMF.L = all.filter(has); }
  const L = RDMF.L, n = L.length, W = R.shadowMap, nu = W.needsUpdate; W.needsUpdate = false; /* a shadow map asked for belongs to the real picture */ scene.children = L; try { R.render(scene, M); } finally { W.needsUpdate = nu; scene.children = all; if (L.length > n) all.push(...L.splice(n)); } }
setTimeout(() => { if (window.JAX) window.JAX.RDMF = RDMF; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'MIRROR: ' + (RDMF.on ? 'ONLY WHAT IT SHOWS' : 'ALL LOOKED AT'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDMF.on = !RDMF.on; try { localStorage.setItem('jax.mirfew', RDMF.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b);
  const d = document.createElement('button'), k = () => d.textContent = 'MIRROR LIGHTS: ' + (RDMF.lit ? 'ON (one set of shaders)' : 'OFF (a second set)'); k(); d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDMF.lit = !RDMF.lit; RDMF.n = 0; try { localStorage.setItem('jax.mirlit', RDMF.lit ? '1' : '0'); } catch (er) {} k(); }); perfRow('PERFORMANCE', d); }, 0);
function rdMirTick() { rdLeanCoils(); rdRibLod(); if (!RDM.U) return; const nf = typeof TIME !== 'undefined' ? TIME.f : 0, want = RDM.on && RD.on && RD.built && !selecting && rdWaterSeen(), now = performance.now(), dt = Math.min(.1, (now - (RDM.fT || now)) / 1000); RDM.fT = now; RDM.fade = Math.max(0, Math.min(1, (RDM.fade || 0) + (want && RDM.drew ? dt / .35 : want ? 0 : -dt / .8)));   /* the picture fades in + out over the plain sky colour (it snapped) */
  const on = want || (RDM.fade > 0 && RDM.on && RD.on && RD.built && !selecting); RDM.U.mirOn.value = RDM.on ? RDM.fade : 0; if (RDM.stat) { RDM.stat.n++; if (on) RDM.stat.on++; } { const k = RDLK.U.uReal.value, d = 1 - .88 * nf; RDM.U.uSky.value.set((.5 + .2 * k) * d, (.46 + .28 * k) * d, (.62 + .16 * k) * d); } if (RD.city) { const s = STT.U.uSkL.value, n = STT.w[2]; RDM.U.uSky.value.set(s.x * (1 - n) + .06 * n, s.y * (1 - n) + .055 * n, s.z * (1 - n) + .074 * n); } RDM.U.mirLift.value = .06 * (1 - nf);
  if (RDP.nightMat) { const k = Math.max(0, (nf - .25) / .75); RDP.nightMat.color.setScalar(k * 1.6); if (RD.nightMesh) RD.nightMesh.visible = k > .02; }   /* the NIGHT NEON fades in after dusk */ if (!on) return;
  const R = typeof renderer !== 'undefined' ? renderer : null; if (!R) return;
  if (!RDM.rt) { RDM.rt = new THREE.WebGLRenderTarget(256, 128, { type: THREE.HalfFloatType }); RDM.cam = new THREE.PerspectiveCamera(); RDM.cam.layers.set(9); RDM.U.tMir.value = RDM.rt.texture; }
  RDM.fr = (RDM.fr || 0) + 1; if (RDM.fr % 2 && RDM.drew && performance.now() - RDM.drew < 60) return;   /* every OTHER frame (the lookup matrix stays with the picture it belongs to) */ RDM.drew = performance.now();
  if (nf > .3) RDM.cam.layers.enable(10); else RDM.cam.layers.disable(10);
  const w = Math.max(64, Math.round(R.domElement.width / 3)), h = Math.max(32, Math.round(R.domElement.height / 3)); if (RDM.rt.width !== w || RDM.rt.height !== h) RDM.rt.setSize(w, h);
  const C = camera, M = RDM.cam, py = RD.mirY ? RD.mirY() : RD.O.y + .05; C.updateMatrixWorld(); M.projectionMatrix.copy(C.projectionMatrix); M.projectionMatrixInverse.copy(C.projectionMatrixInverse);
  const p = C.getWorldPosition(new THREE.Vector3()), d = C.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(C.quaternion);
  M.position.set(p.x, 2 * py - p.y, p.z); M.up.set(up.x, -up.y, up.z); M.lookAt(p.x + d.x, 2 * py - (p.y + d.y), p.z + d.z); M.updateMatrixWorld(); M.matrixWorldInverse.copy(M.matrixWorld).invert();
  RDM.mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(M.projectionMatrix).multiply(M.matrixWorldInverse);
  const prev = R.getRenderTarget(), au = R.shadowMap.autoUpdate, fog = scene.fog; R.shadowMap.autoUpdate = false; const I = R.info.render, c0 = I.calls, t0 = I.triangles; const mo = RDM.U.mirOn.value; RDM.U.mirOn.value = 0; RDM.U.tMir.value = null;   /* (the kerbs + walls wear the water film, which READS this picture: unhooked while it is being drawn, or the GPU refuses them and they vanish from the reflection) */
  rdMirLean(p); R.setRenderTarget(RDM.rt); R.clear(); try { rdMirDraw(R, M); } finally { RDM.U.tMir.value = RDM.rt.texture; RDM.U.mirOn.value = mo; } R.setRenderTarget(prev); RDM.cost = [I.calls - c0, I.triangles - t0]; RDM.passes = (RDM.passes || 0) + 1; R.shadowMap.autoUpdate = au; void fog; }

// ---- THE WALLS ARE SOLID: after the frame, her / the truck / the bike are pushed back off a barrier or tyre wall (their outward speed bounced away, a clunk)
const _rdW = { h: 0, u: 0, w: 0, ri: 0, i: 0, t: 0 };
function rdWallPen(x, z, feet, rad) { const r = rdRoadAt(x, z, feet + .25, _rdW); if (!r) return null; const R = RD.roads[r.ri], sd = r.u < 0 ? -1 : 1, bit = sd < 0 ? 1 : 2, wl = R.WL[r.i];
  if (!(wl & (bit | bit * 4))) return null; const uw = r.w + RDK.kw + ((wl & bit) ? .02 : RDK.apron + .05), pen = Math.abs(r.u) - (uw - rad); if (pen <= 0 || feet > r.h + 1.1 || Math.abs(r.u) > uw + 1.6) return null;
  const nx = -R.TZ[r.i] * sd, nz = R.TX[r.i] * sd; return { pen, nx, nz }; }   /* (nx, nz) = outward */
function rdWallPush(pos, vel, feet, rad, tag) { if (RDCB.on) { const B = rdBarAt(pos.x, pos.z, feet + .25); if (B && B.a > B.th / 2 && vel.x * B.nx + vel.z * B.nz < 1) {   /* she / the bike BEHIND it, on the grass: held off its back, never pulled through onto the road */ const p = B.th + rad - B.a; if (p <= 0 || feet > B.y) return 0; pos.x += B.nx * p; pos.z += B.nz * p; const v = vel.x * B.nx + vel.z * B.nz; if (v < 0) { vel.x -= B.nx * v; vel.z -= B.nz * v; } return Math.max(0, -v); } }
  const w = rdWallPen(pos.x, pos.z, feet, rad); if (!w) return 0; pos.x -= w.nx * w.pen; pos.z -= w.nz * w.pen; const vn = vel.x * w.nx + vel.z * w.nz;
  if (vn > 0) { vel.x -= w.nx * vn * 1.3; vel.z -= w.nz * vn * 1.3; vel.x *= .92; vel.z *= .92; if (vn > 4) { RD.wallHits = (RD.wallHits || 0) + 1; try { sfxSet(tag === 'p' ? 'imp_plastic' : 'imp_metal', Math.min(.7, vn * .05), .7, .85); shake = Math.max(shake, Math.min(.2, vn * .012)); } catch (e) {} } } return vn; }
const _rdC = new THREE.Vector3();
/* CARS + THE BARRIERS (Colin, filming on 2646: 'I get stuck on them every time... kind of launch off them or bounce off them, something more fun than just getting stuck... I just hit a hidden invisible wall').
   Three things held him: a car across a barrier had its body IN the wall, and the solid test then took back every move (12zv / 05mt / 12zzb: now such a point no longer holds it); the barriers stood 9 m
   tall for anything in the air (12zx ctrWalls: off with this on); and the push knew one side only, 1.6 m of the grass behind each was wall. Now (both sides, every car): along it = a slide; into it = a BOUNCE
   with a small hop; into it hard + square = a LAUNCH clean over; ever across it = a POP off to the side it leans to. RDCB.on false = as before */
const RDCB = { on: (() => { try { return localStorage.getItem('jax.rdbar') !== 'OFF'; } catch (e) { return true; } })(), rest: .5, up: 8.8, vMin: 8, sq: .5, th: .62, thT: 1.2, top: 1, stats: { bounce: 0, launch: 0, pop: 0 } }, _rdCw = { h: 0, u: 0, w: 0, ri: 0, i: 0, t: 0 };
/* where is (x, z) against the barrier there: a = metres past its road face, th = how thick, n = outward, y = its top; null = none */
function rdBarAt(x, z, y) { const r = rdRoadAt(x, z, y, _rdCw); if (!r) return null; const R = RD.roads[r.ri], sd = r.u < 0 ? -1 : 1, bit = sd < 0 ? 1 : 2, wl = R.WL[r.i]; if (!(wl & (bit | bit * 4))) return null; const rim = !!(wl & bit), a = Math.abs(r.u) - (r.w + RDK.kw + (rim ? .02 : RDK.apron + .05)), th = rim ? RDCB.th : RDCB.thT; if (a > th + 3.5) return null;
  return { a, th, nx: -R.TZ[r.i] * sd, nz: R.TX[r.i] * sd, y: R.Y[r.i] + r.u * (R.G ? R.G[r.i] : 0) + RDCB.top }; }
/* T = a car, ex / ez = half its width / length, feet = the bottom of its tyres; true = it touched */
function rdCarBar(T, ex, ez, feet) { const now = performance.now(), sim = typeof DRV !== 'undefined' && DRV.simT ? DRV.simT : now; if (sim < (T._barT || 0)) return false; const c = Math.cos(T.yaw), s = Math.sin(T.yaw), P = [[0, 0], [ex, ez], [-ex, ez], [ex, -ez], [-ex, -ez]]; let B = null, ac = 0;
  for (let k = 0; k < 5 && !B; k++) { const ox = P[k][0] * c + P[k][1] * s, oz = -P[k][0] * s + P[k][1] * c; B = rdBarAt(T.pos.x + ox, T.pos.z + oz, feet + 1.3); if (B) ac = B.a - (ox * B.nx + oz * B.nz); } if (!B || feet > B.y - .05 || feet < B.y - 3) return false;
  const E = Math.abs(c * B.nx - s * B.nz) * ex + Math.abs(s * B.nx + c * B.nz) * ez, mid = B.th / 2, off = ac - mid, sd = off < 0 ? -1 : 1; if (Math.abs(off) >= E + mid) return false; const vo = T.vel.x * B.nx + T.vel.z * B.nz, sp = Math.hypot(T.vel.x, T.vel.z), vin = -sd * vo, fly = (v, t) => { T.vel.y = Math.max(T.vel.y, v); T.hopT = Math.max(T.hopT || 0, t); };
  if (Math.abs(off) < E * .6) { const d = Math.abs(vo) > 2 ? Math.sign(vo) : sd, want = 6.5; if (vo * d < want) { T.vel.x += B.nx * (want * d - vo); T.vel.z += B.nz * (want * d - vo); } fly(RDCB.up, .5); T._barT = sim + 650; RDCB.stats.pop++; rdBarFx(T, 8); return true; }   /* ACROSS it: off to one side */
  if (vin > RDCB.vMin && vin > sp * RDCB.sq) { fly(RDCB.up + Math.min(2.5, (vin - RDCB.vMin) * .15), .5); T.pv += .9; T._barT = sim + 850; RDCB.stats.launch++; rdBarFx(T, vin); return true; }   /* HARD + SQUARE: over it goes, its speed kept */
  const pen = E + mid - Math.abs(off); T.pos.x += B.nx * sd * pen; T.pos.z += B.nz * sd * pen; if (vin > 0) { const j = vin * (1 + (vin > 3 ? RDCB.rest : 0)); T.vel.x += B.nx * sd * j; T.vel.z += B.nz * sd * j; if (vin > 4) { fly(Math.min(4, vin * .35), .2); RDCB.stats.bounce++; rdBarFx(T, vin); } } return true; }
function rdBarFx(T, v) { RD.wallHits = (RD.wallHits || 0) + 1; try { sfxSet('imp_metal', Math.min(.7, v * .05), .75, .95); if (v > 7) sfxSet('launch', .3, 1.1, 1.25); } catch (e) {} }
function rdWalls() { const P = player; if (!(typeof drvRiding === 'function' && drvRiding())) rdWallPush(P.pos, P.vel, P.pos.y, .35, 'p');
  if (typeof TRK !== 'undefined' && TRK.root && TRK.root.visible) { const T = TRK, feet = T.pos.y - (T.rest + T.wR - T.mountY); let best = null;   /* the truck: its 4 corners, the deepest one pushes */
    try { tkFrame(); for (const [lx, lz] of [[1.25, 2.9], [-1.25, 2.9], [1.25, -2.9], [-1.25, -2.9]]) { tkLocal(lx, 0, lz, _rdC); const w = rdWallPen(_rdC.x, _rdC.z, feet, .1); if (w && (!best || w.pen > best.pen)) best = w; } } catch (e) {}
    if (RDCB.on) { best = null; try { if (!rdCarBar(T, 1.75 + .3, 2.35 + .8, feet) && typeof rdRelPen === 'function') for (const [lx, lz] of [[1.25, 2.9], [-1.25, 2.9], [1.25, -2.9], [-1.25, -2.9], [0, 3], [0, -3]]) { tkLocal(lx, 0, lz, _rdC); const w = rdRelPen(_rdC.x, _rdC.z, feet, .1, true); if (w && (!best || w.pen > best.pen)) best = w; } } catch (e) {} }
    if (best && RDCB.on) hlFace(T, best); else if (best) { T.pos.x -= best.nx * best.pen; T.pos.z -= best.nz * best.pen; const vn = T.vel.x * best.nx + T.vel.z * best.nz; if (vn > 0) { T.vel.x -= best.nx * vn * 1.25; T.vel.z -= best.nz * vn * 1.25; T.vel.x *= .9; T.vel.z *= .9; if (vn > 4) { RD.wallHits = (RD.wallHits || 0) + 1; try { sfxSet('imp_metal', Math.min(.8, vn * .05), .55, .7); shake = Math.max(shake, Math.min(.25, vn * .015)); } catch (e) {} } } } }
  if (typeof BIKE !== 'undefined' && BIKE.root && !BIKE.air) { const B = BIKE; if (rdWallPush(B.pos, B.v, B.pos.y, .5, 'b') > 0) B.speed = B.v.x * Math.sin(B.yaw) + B.v.z * Math.cos(B.yaw); } }

// ---- THE SANDBOX'S TRACK (piece 2: every piece on one loop) -- a FIGURE 8: lobe A turns +270 (the start straight + a crest, the long banked sweeper, a chicane,
//      a hairpin), lobe B turns -270 (an S-bend, a dip, two banked corners); its second pass over the middle is the OVERPASS; a spur road T-joins lobe B.
// ---- COLIN'S LAP STUDY 02 (images/reference/roads/lap_study_02_colin.webp) as THE LAYOUT: traced off his plan in its pixels (70 px = the 8 m road), laid with the
//      kit's pieces at his radii (straights, square corners, pinched hairpins, U-bends, S, the drift teardrop). Each item: ['L', x, y] a straight to a point,
//      ['A', cx, cy, r, a0, a1] an arc (image angles, y down), ['P', [x, y]...] free waypoints; o = { y: [from, to] elevation m, dirt, deck, bank, sec: section }.
const RDLAP = { s: 16 / 70,   /* (2540: Colin, 'about DOUBLE the size' -- the layout x2 (was 8 / 70); kerbs, walls + props stay car-sized) */ cx: 1150, cy: 820, secs: ['01 PIT STRAIGHT', '02 BRIDGE', '03 SWITCHBACKS', '04 TIRE-LINED MUD', '05 UPPER DECK', '06 UNDERPASS', '07 LOWER DIRT BEND', '08 LAGOON JUMPS', '09 DRIFT RING', '10 RAIL RETURN'],
  path: [
    ['L', 960, 1035, { sec: 0 }], ['L', 410, 1035, { sec: 0 }], ['L', 280, 1035, { sec: 1, deck: 1, y: [0, 0] }], ['L', 195, 1035, { sec: 1 }],
    ['A', 195, 985, 50, 90, 270, { sec: 2 }], ['A', 205, 883, 47, 90, -90, { sec: 2 }], ['A', 180, 755, 80, 90, 180, { sec: 2 }], ['L', 98, 620, { sec: 2 }], ['A', 190, 620, 92, 180, 270, { sec: 2 }],
    ['L', 560, 527, { sec: 2 }], ['A', 560, 480, 47, 90, -90, { sec: 2 }], ['L', 300, 433, { sec: 2 }], ['A', 300, 383, 50, 90, 270, { sec: 2 }], ['L', 590, 333, { sec: 2 }], ['A', 590, 273, 60, 90, 0, { sec: 2 }],
    ['L', 650, 190, { sec: 2 }], ['A', 745, 190, 95, 180, 270, { sec: 2 }], ['L', 1010, 96, { sec: 2 }], ['A', 1010, 146, 50, -90, 90, { sec: 2 }], ['L', 820, 195, { sec: 2 }], ['A', 820, 243, 48, -90, -270, { sec: 2 }],
    ['L', 1040, 292, { sec: 2 }], ['A', 1040, 380, 88, -90, 0, { sec: 2 }],
    ['A', 1203, 385, 75, 180, 0, { sec: 3, dirt: 1 }], ['L', 1278, 200, { sec: 3, dirt: 1 }], ['A', 1377, 200, 97, 180, 360, { sec: 3, dirt: 1 }], ['L', 1474, 310, { sec: 3, dirt: 1 }], ['A', 1560, 310, 85, 180, 0, { sec: 3, dirt: 1 }],
    ['L', 1645, 195, { sec: 4, dirt: 1, y: [0, 1.4] }], ['A', 1750, 195, 105, 180, 270, { sec: 4, dirt: 1, y: [1.4, 2.6] }], ['L', 2016, 88, { sec: 4, dirt: 1, y: [2.6, 3.6] }], ['A', 2016, 267, 179, -90, 90, { sec: 4, dirt: 1, y: [3.6, 5.2], bank: 8 }],
    ['L', 1755, 447, { sec: 4, dirt: 1, y: [5.2, 5.8] }], ['A', 1755, 540, 93, -90, -180, { sec: 4, dirt: 1, y: [5.8, 6.2] }],
    ['L', 1665, 745, { sec: 5, deck: 1, y: [6.2, 6.2] }], ['L', 1665, 945, { sec: 5, y: [6.2, 0] }], ['A', 1715, 945, 50, 180, 0, { sec: 5 }], ['L', 1765, 822, { sec: 5 }], ['A', 1830, 822, 65, 180, 270, { sec: 5 }],
    ['L', 2070, 757, { sec: 5 }], ['A', 2070, 706, 51, 90, -90, { sec: 5 }], ['L', 1290, 655, { sec: 5 }], ['A', 1290, 705, 50, -90, -180, { sec: 5 }], ['L', 1240, 768, { sec: 5 }], ['A', 1290, 768, 50, 180, 90, { sec: 5 }], ['L', 1395, 818, { sec: 5 }],
    ['A', 1395, 893, 75, -90, 90, { sec: 6, dirt: 1 }], ['L', 1290, 968, { sec: 6, dirt: 1 }], ['A', 1290, 1040, 72, -90, -270, { sec: 6, dirt: 1 }],
    ['L', 1380, 1110, { sec: 7 }], ['A', 1380, 1172, 62, -90, 0, { sec: 7 }], ['A', 1502, 1185, 60, 180, 90, { sec: 7 }], ['L', 1606, 1245, { sec: 7, lip: 1 }], ['L', 1622, 1245, { sec: 7, lip: 1 }], ['L', 1665, 1245, { sec: 7, gap: 1 }],
    ['L', 2050, 1245, { sec: 7 }], ['A', 2050, 1330, 85, -90, 0, { sec: 7 }], ['L', 2135, 1450, { sec: 7 }], ['A', 2050, 1450, 85, 0, 90, { sec: 7 }],
    ['L', 2016, 1535, { sec: 7, lip: 1 }], ['L', 2000, 1535, { sec: 7, lip: 1 }], ['L', 1955, 1535, { sec: 7, gap: 1 }], ['L', 1861, 1535, { sec: 7, lip: 1 }], ['L', 1845, 1535, { sec: 7, lip: 1 }], ['L', 1805, 1535, { sec: 7, gap: 1 }],
    ['L', 800, 1535, { sec: 9 }], ['A', 800, 1385, 150, 90, 270, { sec: 8, bank: 6 }],
    ['P', [[862, 1246], [915, 1287], [946, 1345], [946, 1410], [915, 1449], [870, 1450], [836, 1414], [833, 1350], [856, 1290], [896, 1236], [950, 1196], [1000, 1160], [1034, 1110], [1030, 1064], [996, 1040]], { sec: 8, bank: 4 }]],
  side: [[815, 1038], [812, 1062], [790, 1108], [742, 1154], [680, 1162], [510, 1162], [456, 1132], [441, 1078], [440, 1040]],   /* the grey side road (02): T'd into the pit straight at both ends */
  ponds: [[345, 1035, 70, 195], [1830, 1390, 565, 152]], channels: [[1643, 1245, 23, 60], [1978, 1535, 23, 60], [1825, 1535, 20, 60]],   /* water: ellipses (cx, cy, rx, ry) + the jump gaps' channels (cx, cy, half-length, half-width) */
  rail: [[705, 815], [1640, 1440]] };
/* THE TRACK'S SIZE (Colin, Dec 23: "an equivalent size to something like Mario Kart"): the same traced plan x1 / x1.35 / x1.6 on a wider road. What a car meets stays in metres:
   kerbs, walls, props, the heights, the jumps' lips + gaps (their channels shrink in the plan as it grows); the bends' camber + walls, the overpass and the counts of trees go with it.
   Perf ROADS: TRACK SIZE (next load); ?rds=1|2|3 for a test. */
const RDSZ = { L: { NOW: [1, 8], BIGGER: [1.35, 10], BIGGEST: [1.6, 12] }, k: 1, w: 1, plan: null,
  is: (() => { let v = null; try { const m = /[?&]rds=([123])/.exec(location.search); v = m ? ['NOW', 'BIGGER', 'BIGGEST'][m[1] - 1] : localStorage.getItem('jax.rdsize'); } catch (e) {} return v === 'NOW' || v === 'BIGGEST' ? v : 'BIGGER'; })() };
function rdSize() { const L = RDLAP, Z = RDSZ, [k, hw] = Z.L[Z.is]; if (!Z.plan) Z.plan = { s: L.s, path: L.path, channels: L.channels, bankR: RDK.bankR, hw: RDK.hw }; const P = Z.plan; Z.k = k; Z.w = hw / P.hw; L.s = P.s * k; RDK.hw = hw; RDK.bankR = P.bankR * k; L.gapN = 8 / k;
  let a = null, q = null; L.path = P.path.map(it => { const o = it[it.length - 1]; if (it[0] !== 'L' || !(o.lip || o.gap)) { a = null; return it; } const x = it[1]; if (a === null || (o.lip && q.gap)) a = x; q = o; return ['L', a + (x - a) / k, it[2], o]; });   /* a jump starts where it did, its lip + its gap keep their metres */
  L.channels = P.channels.map(([cx, cy, hl, w]) => { const e = cx > 1900 ? 2016 : cx > 1700 ? 1861 : 1606; return [e + (cx - e) / k, cy, hl / k, w]; }); }
function rdLapPts(rot = 0) { const L = RDLAP, out = [], c = Math.cos(rot), s = Math.sin(rot), W = (x, y) => { const X = (x - L.cx) * L.s, Z = (y - L.cy) * L.s; return [X * c - Z * s, X * s + Z * c]; };
  let px = L.path[0][1], py = L.path[0][2], yy = 0; const push = (x, y, o, f) => { const [X, Z] = W(x, y); out.push([X, Z, yy, o.bank || 0, o.dirt ? RDK.hw + 1 : RDK.hw, f]); px = x; py = y; };
  const flagsOf = o => { const f = { sec: o.sec }; if (o.dirt) { f.dirt = 1; f.nk = 3; f.wl = 12; } if (o.deck) { f.br = 1; f.wl = 3; } if (o.gap) f.gap = 1; if (o.lip) f.lip = 1; return f; };
  for (const it of L.path) { const o = it[it.length - 1], f = flagsOf(o), [y0, y1] = o.y || [yy, yy];
    if (it[0] === 'L') { const x = it[1], y = it[2], d = Math.hypot(x - px, y - py), n = Math.max(1, Math.round(d / (o.gap || o.lip ? L.gapN || 8 : 55))), x0 = px, yA = py; for (let k = 1; k <= n; k++) { yy = y0 + (y1 - y0) * k / n; push(x0 + (x - x0) * k / n, yA + (y - yA) * k / n, o, k === n && o.gap ? { sec: o.sec } : f); } }   /* (a gap's far end is road again) */
    else if (it[0] === 'A') { const [, cx, cy, r, a0, a1] = it, n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 15)); for (let k = (Math.hypot(cx + r * Math.cos(a0 * Math.PI / 180) - px, cy + r * Math.sin(a0 * Math.PI / 180) - py) > 4 ? 0 : 1); k <= n; k++) { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; yy = y0 + (y1 - y0) * k / n; push(cx + r * Math.cos(a), cy + r * Math.sin(a), o, f); } }
    else for (const [x, y] of it[1]) push(x, y, o, f); }
  const f0 = out[0], fl = out[out.length - 1]; if (Math.hypot(f0[0] - fl[0], f0[1] - fl[1]) < 1) out.pop(); return out; }

function rdLayout(h0 = 45) { RD.lapRot = (h0 - 45) * Math.PI / 180; return { pts: rdLapPts(RD.lapRot), T: { miss: 0, turn: 0 } }; }   /* (Colin's LAP STUDY 02; the old figure 8 retired) */
/* the loop + its overpass at origin O; the spur's sample + side (a straight, level bit with free ground out: in the sandbox lobe B's, at the drive lot the one facing WEST) */
/* (look pass 2) RIM WALLS along most of the outer edge, like his track: every bend's outside (radius < 60 m), carried along the straights to the next bend's
   outside; never on a bend's inside (the kerb you clip), a junction's mouth, or the start grid */
function rdAutoWalls(r) { const n = r.n, at = i => (i + n) % n, out = new Int8Array(n);
  for (let i = 0; i < n; i++) { let d = Math.atan2(r.TX[at(i + 3)], r.TZ[at(i + 3)]) - Math.atan2(r.TX[at(i - 3)], r.TZ[at(i - 3)]); d = Math.atan2(Math.sin(d), Math.cos(d)); const k = d / (6 * RDK.ds); if (Math.abs(k) > 1 / 60 / RDSZ.k) out[i] = k > 0 ? 2 : 1; }
  let last = 0; for (let p = 0; p < 2 * n; p++) { const i = at(-p); if (out[i]) last = out[i]; else if (last) out[i] = -last; }   /* a straight takes its NEXT bend's outside */
  for (let i = 0; i < n; i++) { const o = Math.abs(out[i]); if (!o || i < 22 || r.BR[i] || r.GP[i] || r.DT[i]) continue; r.WL[i] |= o; }
  for (let i = 0; i < n; i++) if (r.WL[i] & 12) r.WL[i] &= ~((r.WL[i] & 12) >> 2); }   /* a tyre wall side keeps its tyres, no concrete */
function rdLoopAt(O, west, h0) { return rdDrain(rdLoopAtG(O, west, h0)); }
function* rdLoopAtG(O, west, h0) { RD.O = O; RD.roads.length = 0; RD.hash = null; RD.terr = null; RD.on = false;
  const Lay = rdLayout(h0); yield; const A = rdRoad(Lay.pts, { closed: true, name: 'loop' }); yield; rdAutoWalls(A); yield; RD.layout = { miss: +Lay.T.miss.toFixed(1), turn: Lay.T.turn, ctrl: Lay.pts.length }; RD.lapWater = true; RD.over = rdOverpass(A, 3.4, 72 * RDSZ.k, 16 * RDSZ.w, 2.4); yield; rdHash(); yield; RD.side = rdLapSide(A); yield; if (RD.more) yield* RD.more(A); /* (15w_world) the road that leads here */ rdHash();   /* (the drift ring's teardrop: up 3.4 over, the first pass sunk 2.4; the side road) */ rdHash();
  let bi = -1, bs = -1, bx = 1e9; for (let i = 0; i < A.n; i += 3) { if (!(i % 24)) yield; if (A.BR[i] || Math.abs(A.G[i]) > .01 || A.WL[i] || Math.abs(A.Y[(i + 4) % A.n] - A.Y[(i - 4 + A.n) % A.n]) > .25) continue;
    for (const sd of [-1, 1]) { const nx = -A.TZ[i] * sd, nz = A.TX[i] * sd; if (west && nx > -.92) continue; let ok = 1;
      for (let d = Math.max(10, A.W[i] + 2); d <= 60 && ok; d += 5) if (rdRoadAt(A.X[i] + nx * d, A.Z[i] + nz * d, 1e6)) ok = 0; if (!ok) continue;
      if (west) { if (A.X[i] < bx) { bx = A.X[i]; bi = i; bs = sd; } } else if (i > A.n * .66 && i < A.n * .95 && bi < 0) { bi = i; bs = sd; } } }
  return { A, bi, bs }; }
/* mode 'world': the same build for somebody who is driving somewhere else meanwhile (15w_world): at the place RD.at, nobody is moved, the hour stays */
function rdBuild(mode = 'sb') { return rdDrain(rdBuildG(mode)); }
function* rdBuildG(mode = 'sb') { const slow = RD.slow, step = function* (one, gen, ...a) { return slow ? yield* gen(...a) : one(...a); }; /* (sync: under the old names, which other pages have wrapped) */ rdSize(); RD.built = true; RD.mode = mode; const t0 = performance.now(), P = player;
  if (mode === 'sb') { ENEMY.on = false; try { enemyHide(); } catch (e) {} TIME.mode = RD.night === true ? 'NIGHT' : 'DAY'; }   /* (Colin's video is a day scene: DAY this session, not saved; perf: ROAD KIT TIME) */   /* (her own time of day: the game's DREAM night by default) */
  let L0 = null; if (mode === 'drive') { const L = DRV.lot; L0 = L; RD.flushW = L.C.x + L.S / 2; RD.lotY = L.Y;
    /* a first lay at a guess; then the whole track moved 25 m clear of the lot's east edge, its spur (a straight, level, west-facing bit whose way west is clear
       of the loop) run west to the lot's east wall gap (its centre z) at the lot's floor height */
    let best = null;   /* the layout turned 0..330 deg: the turn with the shortest clear spur */
    for (let rot = 0; rot < 360; rot += 90) {   /* (4 turns: the lap is big, each lay costs ~100 ms) */ const q = rdLoopAt(new THREE.Vector3(RD.flushW + 200, L.Y, L.C.z), true, 45 + rot), A = q.A; let minX = 1e9; for (let i = 0; i < A.n; i++) minX = Math.min(minX, A.X[i] - A.E(i));
      const dx = RD.flushW + 25 - minX;
      for (let i = 0; i < A.n; i += 2) { if (A.BR[i] || Math.abs(A.G[i]) > .01 || A.WL[i] || Math.abs(A.Y[(i + 4) % A.n] - A.Y[(i - 4 + A.n) % A.n]) > .25) continue;
        for (const sd of [-1, 1]) { const nx = -A.TZ[i] * sd, nz = A.TX[i] * sd; if (nx > -.94) continue; const u0 = A.W[i] - 1.2, mx = A.X[i] + nx * u0, len = (mx + dx - RD.flushW + 3) / -nx; const pen = A.SC[i] === 0 ? 0 : 400; if (best && len + pen >= best.score) continue; let ok = 1;   /* (the PIT STRAIGHT first: the gap opens onto it) */
          for (let d = A.W[i] + RDK.kw + 4; d < len - 2 && ok; d += 3) for (const l of [-6, 0, 6]) if (rdRoadAt(mx + nx * d - nz * l, A.Z[i] + nz * u0 + nz * d + nx * l, 1e6)) ok = 0;
          if (ok) best = { score: len + pen, rot, i, sd, nx, nz, u0, mx, len, dx, mz: A.Z[i] + nz * u0, my: A.Y[i] + sd * u0 * A.G[i] - .012, O: RD.O.clone() }; } } }
    if (!best) { RD.err++; console.warn('roads: no clear spur to the lot'); return; } const c = best, A = null; void A; RD.rot = c.rot;
    const dz = (L.C.z - c.nz * c.len) - c.mz; RD.spurLen = c.len;
    const q = rdLoopAt(new THREE.Vector3(c.O.x + c.dx, c.O.y + (L.Y - .012 - c.my), c.O.z + dz), true, 45 + c.rot); RD.spur = rdJunction(q.A, c.i, c.sd, c.len); RD.spurAt = c.i;
    { const B = RD.spur, e = B.n - 1, k = Math.max(0, e - 4), fx = -B.TX[k], fz = -B.TZ[k];   /* the GATE over the spur just outside the wall gap (facing the lot), and the lot START just inside it, facing out */
      RD.lotGate = { x: B.X[k], y: B.Y[k], z: B.Z[k], yaw: Math.atan2(fx, fz), fx, fz, w: B.W[k] }; RD.lotStart = { x: RD.flushW - 16, y: L.Y, z: L.C.z, yaw: Math.atan2(1, 0) }; } }
  else { RD.flushW = null; const q = yield* step(rdLoopAt, rdLoopAtG, mode === 'world' ? RD.at.clone() : new THREE.Vector3(P.pos.x, groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 260, P.pos.z), false); if (q.bi >= 0) { RD.spur = rdJunction(q.A, q.bi, q.bs, 46); RD.spurAt = q.bi; } }
  yield; rdHash(); yield; rdLampPlan(); yield;
  const G = new THREE.Group(); G.name = 'road kit'; G.userData.noLook = true; RD.mat = RD.mat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .12 });
  RD.on = true; const tg = yield* step(rdTerrain, rdTerrainG); yield; if (!RD.gMat) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c2 = cv.getContext('2d'); c2.fillStyle = '#d8d8d0'; c2.fillRect(0, 0, 256, 256); let sd = 5; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let q = 0; q < 5200; q++) { const x = rn() * 256, y = rn() * 256, l = 3 + rn() * 7, v = 150 + rn() * 105 | 0, g2 = Math.min(255, v + 20 + rn() * 30 | 0); c2.strokeStyle = `rgb(${v},${g2},${v * .8 | 0})`; c2.lineWidth = 1 + rn(); c2.beginPath(); c2.moveTo(x, y); c2.lineTo(x + (rn() - .5) * 3, y - l); c2.stroke(); }   /* grass blades, light + neutral: the tint is the vertex colour */
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
    RD.gMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: tx, roughness: .95, metalness: 0 }); rdGroundReal(RD.gMat); }   /* the GRASS: the game's turf texture under the grass tint */
  const tm = new THREE.Mesh(tg, RD.gMat); tm.receiveShadow = true; tm.name = 'road ground';   /* the ground first: the pillars + trees stand on it */
  const side = yield* step(rdRoadside, rdRoadsideG), bodyL = [], glowL = side.glow.slice(); for (const r of RD.roads) { const [g, h] = yield* rdRoadGeoG(r); bodyL.push(g); h.dispose(); yield; } yield* step(rdTrees, rdTreesG, side.body); yield* rdBakeAOG(tg); yield;
  RD.roadMat = RD.roadMat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .06, envMapIntensity: .8 });   /* the wet-look asphalt (the same program as the ground's) */
  const flat = []; for (const g of bodyL) { flat.push(g.index ? g.toNonIndexed() : g); yield; } const rgeo = mergeGeometries(flat); yield; rdWarm(rgeo.attributes.color.array); yield;   /* the road surface: wet where the field says (aWet) */
  rdMirMat(RD.roadMat); RD.ribLod = []; const farL = []; for (const r of RD.roads) { const [g, h] = yield* rdRoadGeoG(r, 1); h.dispose(); farL.push(g.index ? g.toNonIndexed() : g); yield; } const fgeo = mergeGeometries(farL); yield; farL.forEach(g => g.dispose()); rdWarm(fgeo.attributes.color.array); const farBy = new Map((yield* rdSquaresG(fgeo, 130)).map(g => [g.userData.K, g])); fgeo.dispose();
  yield; const roads = (yield* rdSquaresG(rgeo, 130)).map(g => { const m = new THREE.Mesh(g, RD.roadMat), f = farBy.get(g.userData.K); if (f) { const q = new THREE.Mesh(f, RD.roadMat); q.name = 'far road'; q.receiveShadow = true; q.visible = false; g.computeBoundingSphere(); RD.ribLod.push([m, q, g.boundingSphere]); G.add(q); } m.name = 'road ribbon'; m.receiveShadow = m.castShadow = true; return m; }); rgeo.dispose();
  yield; const sgeo = mergeGeometries(side.body); yield; rdWarm(sgeo.attributes.color.array); for (const g of yield* rdSquaresG(sgeo, 200)) { const rside = new THREE.Mesh(g, RD.mat); rside.name = 'road roadside + trees'; rside.castShadow = true; rside.receiveShadow = true; rside.layers.enable(9); G.add(rside); } sgeo.dispose();   /* (in squares: only what is in view is drawn; it was one 18k mesh, twice a frame with the mirror) */
  for (const g of glowL) if (g.attributes.normal) g.deleteAttribute('normal');   /* (the glow material is unlit: no normals) */
  yield; const ngeo = mergeGeometries(glowL); yield; const neon = (yield* rdSquaresG(ngeo, 450)).map(g => { const m = new THREE.Mesh(g, BKM.glow); m.name = 'road neon'; m.layers.enable(10); return m; }); ngeo.dispose();   /* (in the mirror after dusk only: 9k tris by day for nothing) */
  if (side.night.length) { for (const g of side.night) if (g.attributes.normal) g.deleteAttribute('normal'); RDP.nightMat = RDP.nightMat || new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0 });
    const nm = new THREE.Mesh(mergeGeometries(side.night), RDP.nightMat); nm.name = 'road night neon'; nm.renderOrder = 2; nm.layers.enable(10); nm.visible = false; RD.nightMesh = nm; G.add(nm); side.night.forEach(g => g.dispose()); } bodyL.concat(side.body, glowL).forEach(g => g.dispose()); yield; G.add(...roads, ...neon, ...(yield* rdTilesG(tm, 260))); yield;
  RDP.mat = RDP.mat || new THREE.MeshStandardMaterial({ map: rdAtlas(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: .55, metalness: 0 });
  const pl = rdPaint(); yield; if (pl.length) { const pm = new THREE.Mesh(mergeGeometries(pl), RDP.mat); pm.name = 'road paint'; pm.renderOrder = 1; pm.receiveShadow = true; G.add(pm); pl.forEach(g => g.dispose()); }
  RDP.wet.length = 0;   /* (the white wet splats retired: the wet MIRROR sheets) */
  { const T = RD.terr, cx = T.x0 + T.nx * T.gs / 2, cz = T.z0 + T.nz * T.gs / 2, sz = Math.max(T.nx, T.nz) * T.gs + 900; RDP.seaMat = RDP.seaMat || new THREE.MeshStandardMaterial({ color: 0x2fb6b4, roughness: .12, metalness: 0, envMapIntensity: .35, transparent: true }); /* (see-through only in its shallows over the road, 12zk) */ RDP.seaMat.depthWrite = true; yield; rdWaterMat(RDP.seaMat); rdBedTex(); yield;
    const sg = new THREE.PlaneGeometry(sz, sz); sg.rotateX(-Math.PI / 2); const sea = new THREE.Mesh(sg, RDP.seaMat); sea.position.set(cx, RD.O.y - 1.6, cz); sea.name = 'road sea'; sea.renderOrder = -2; sea.receiveShadow = true; G.add(sea); }
  try { if (typeof taBuild === 'function') yield* step(taBuild, taBuildG, G); yield; try { if (typeof TA !== 'undefined' && TA.kerbMat) rdKerbFilm(TA.kerbMat); if (typeof TAK !== 'undefined' && TAK.mesh) TAK.mesh.layers.enable(9);   /* the kerbs show in the puddles */ } catch (e) { console.warn('roads kerb film', e); } } catch (e) { console.warn('track assets', e); }   /* (12zr) the track models */
  if (mode === 'world') G.visible = false; scene.add(G); RD.G = G; RD.draws = G.children.length; RD.tris = 0; RD.trisBy = {}; G.traverse(o => { if (o.geometry) { const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; RD.tris += n; RD.trisBy[o.name] = (RD.trisBy[o.name] || 0) + n; } });
  const r = RD.roads[0], s0 = 6; RD.home = new THREE.Vector3(r.X[s0], r.Y[s0] + .3, r.Z[s0]); RD.homeYaw = Math.atan2(r.TX[s0], r.TZ[s0]);
  RD.parked = mode !== 'drive';   /* (in the lot: the truck + the bike are parked on the track's grid once they exist -- the truck's first frame places it by her) */
  if (mode === 'sb') { P.pos.copy(RD.home); P.vel.set(0, 0, 0); P.yaw = RD.homeYaw; try { camYaw = RD.homeYaw; } catch (e) {} P.safe = P.pos.clone(); P.grounded = true; rdPark(); }
  RD.buildMs = Math.round(performance.now() - t0); if (!slow) try { for (const o of G.children) if (typeof pickWarm === 'function') pickWarm(o); } catch (e) {}
  if (mode === 'sb') try { lootToast('ROAD KIT: A FIGURE 8 -- HAIRPIN, CHICANE, BANKED SWEEPERS, A JUMP, THE OVERPASS; SHIFT / LB = HANDBRAKE', 0xc79bff); } catch (e) {} }
/* the truck + the bike on the start straight (and back there if one falls off) */
function rdSpot(i, u) { const r = RD.roads[0], nx = -r.TZ[i], nz = r.TX[i]; return new THREE.Vector3(r.X[i] + nx * u, r.Y[i] + u * r.G[i], r.Z[i] + nz * u); }
function rdParkTruck() { try { if (typeof TRK !== 'undefined' && TRK.on) { if (!TRK.root) tkModel(); TRK.root.visible = true; tkPlace(rdSpot(14, -2.1), RD.homeYaw); } } catch (e) { console.warn('roads truck', e); } }
function rdParkBike() { try { const B = typeof BIKE !== 'undefined' ? BIKE : null; if (B && B.root) { for (const d of B.decoys) { d.root.visible = false; scene.remove(d.root); } B.decoys = []; if (B.ride) bikeOff(false); B.pos.copy(rdSpot(14, 2.1)); B.yaw = B.camYaw = RD.homeYaw; B.v.set(0, 0, 0); B.speed = 0; B.air = false; B.camSnap = true; } } catch (e) { console.warn('roads bike', e); } }
function rdParkBuggy() { try { if (typeof vehSpawn === 'function' && typeof VEH !== 'undefined' && VEH.on) vehSpawn('buggy', rdSpot(22, 0), RD.homeYaw); } catch (e) { console.warn('roads buggy', e); } }   /* (12zv) the buggy, a car length ahead on the grid */
function rdParkRambler() { try { if (typeof vehSpawn === 'function' && typeof VEH !== 'undefined' && VEH.on && VEHD.rambler) vehSpawn('rambler', rdSpot(28, 0), RD.homeYaw); } catch (e) { console.warn('roads rambler', e); } }   /* (12zy) Colin's rally wagon: first on the grid */
function rdPark() { if (!RD.roads.length) return; rdParkRambler(); rdParkTruck(); rdParkBike(); rdParkBuggy(); }
function rdKeep() { const P = player, lo = RD.O.y - 25;   /* whoever fell off the plateau goes back to the start (only that one) */
  if (P.pos.y < lo && !(typeof drvRiding === 'function' && drvRiding())) { P.pos.copy(RD.home); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); }
  if (typeof TRK !== 'undefined' && TRK.root && TRK.pos.y < lo) { const rode = TRK.ride; if (rode) tkOff(P, false); rdParkTruck(); if (rode) P.pos.copy(RD.home); RD.falls = (RD.falls || 0) + 1; }
  try { const V = typeof VEH !== 'undefined' && VEH.byId.buggy; if (V && V.pos && V.pos.y < lo) { rdParkBuggy(); RD.falls = (RD.falls || 0) + 1; } } catch (e) {}
  try { const V = typeof VEH !== 'undefined' && VEH.byId.rambler; if (V && V.pos.y < lo) { rdParkRambler(); RD.falls = (RD.falls || 0) + 1; } } catch (e) {}
  if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.pos.y < lo) { const rode = BIKE.ride; if (rode) bikeOff(false); rdParkBike(); if (rode) P.pos.copy(RD.home); RD.falls = (RD.falls || 0) + 1; } }
function rdShow(on) { RD.on = on; if (RD.G) RD.G.visible = on; }

// ---- THE RELIEF (Dec 22, Colin on the lap: 'a few mounds have no collider, you just go into them'): the height of the hills, cliffs + boulders AS DRAWN. They had a formula
//      per column (12zr taMoundAt), and it missed 29 % of their turf (bends, ends, back slopes), up to 8.6 m deep. Now their own triangles are drawn once into a .5 m height
//      map (8 m tiles, only where there is a hill), and everything asks it: wheels, her feet, walls, grenades, the camera. What you see is what you hit
const RDRL = { on: (() => { try { return localStorage.getItem('jax.rdrel') !== 'OFF'; } catch (e) { return true; } })(), st: .5, n: 16, M: new Map(), ms: 0, tiles: 0 };
const rdRelKey = (i, j) => (i + 32768) * 65536 + j + 32768;   /* (one key per tile: the road hash's XOR mixes far tiles up) */
function rdRelReset() { RDRL.M.clear(); RDRL.ms = 0; }
/* p = xyz array, ix = the triangles' corners from..to */
function rdRelAdd(p, ix, from = 0, to = ix.length) { const t0 = performance.now(), { st, n, M } = RDRL; for (let q = from; q < to; q += 3) { const a = ix[q] * 3, b = ix[q + 1] * 3, c = ix[q + 2] * 3, ax = p[a] / st, az = p[a + 2] / st, bx = p[b] / st, bz = p[b + 2] / st, cx = p[c] / st, cz = p[c + 2] / st, d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(d) < 1e-6) continue;
    const i0 = Math.ceil(Math.min(ax, bx, cx) - 1e-4), i1 = Math.floor(Math.max(ax, bx, cx) + 1e-4), j0 = Math.ceil(Math.min(az, bz, cz) - 1e-4), j1 = Math.floor(Math.max(az, bz, cz) + 1e-4);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = ((i - ax) * (cz - az) - (cx - ax) * (j - az)) / d, w = ((bx - ax) * (j - az) - (i - ax) * (bz - az)) / d; if (v < -1e-3 || w < -1e-3 || v + w > 1.001) continue; const y = p[a + 1] + (p[b + 1] - p[a + 1]) * v + (p[c + 1] - p[a + 1]) * w, I = Math.floor(i / n), J = Math.floor(j / n), K = rdRelKey(I, J); let T = M.get(K); if (!T) M.set(K, T = new Float32Array(n * n).fill(-1e9)); const o = (j - J * n) * n + i - I * n; if (y > T[o]) T[o] = y; } }
  RDRL.tiles = M.size; RDRL.ms += performance.now() - t0; }
const rdRelCell = (i, j) => { const n = RDRL.n, I = Math.floor(i / n), J = Math.floor(j / n), T = RDRL.M.get(rdRelKey(I, J)); return T ? T[(j - J * n) * n + i - I * n] : -1e9; };
/* the drawn hill's height at (x, z), smooth between the cells, running out into the ground at its rim; -1e9 where there is none */
function rdRelAt(x, z) { if (!RDRL.on || !RDRL.M.size) return -1e9; const fx = x / RDRL.st, fz = z / RDRL.st, i = Math.floor(fx), j = Math.floor(fz); const a = rdRelCell(i, j), b = rdRelCell(i + 1, j), c = rdRelCell(i, j + 1), d = rdRelCell(i + 1, j + 1); if (a < -1e8 && b < -1e8 && c < -1e8 && d < -1e8) return -1e9;
  const g = rdTerrAt(x, z), u = fx - i, v = fz - j, k = h => h < g ? g : h; return (k(a) * (1 - u) + k(b) * u) * (1 - v) + (k(c) * (1 - u) + k(d) * u) * v; }
/* the hill's (or the ground's) top + how steep it is here: > RDRL.wall = a face, it stops you; less = ground, you ride up it */
const rdRelTop = (x, z) => Math.max(rdTerrAt(x, z), rdRelAt(x, z)), _rdRg = { x: 0, z: 0, s: 0 }; RDRL.wall = 1.7; RDRL.car = 2.75;   /* a CAR goes up steeper than she does: to ~70 deg (12zzo_hills has what it costs) */ RDRL.lip = 3.8;
/* is this a face that stops it? her: by the slope under the point. A car: steeper than RDRL.car AND still rising: a hard lip at a hill's foot (< RDRL.lip m in 2) is rolled over, its wheels are as big as that crease */
function rdFace(x, z, car) { if (rdRelSlope(x, z) < (car ? RDRL.car : RDRL.wall)) return false; const nx = _rdRg.x, nz = _rdRg.z; return !car || rdRelTop(x + nx, z + nz) - rdRelTop(x - nx, z - nz) > RDRL.lip; }
function rdRelSlope(x, z, e = .5) { const gx = (rdRelTop(x + e, z) - rdRelTop(x - e, z)) / (2 * e), gz = (rdRelTop(x, z + e) - rdRelTop(x, z - e)) / (2 * e), l = Math.hypot(gx, gz); _rdRg.s = l; _rdRg.x = l ? gx / l : 0; _rdRg.z = l ? gz / l : 0; return l; }
/* the ground under a wheel / a foot at height y: the hill's top, unless this is the foot of a FACE (the wall push holds you off that) */
function rdRelGround(x, z, y, g) { const h = rdRelAt(x, z); if (h < -1e8 || h <= g) return g; if (h <= y + .6) return h; if (y < h - 14) return g; if (h - y < 2.5) return rdFace(x, z, typeof CARB !== 'undefined' && !!CARB && CARB.phys > 0) ? g : h;
  for (let k = 0; k < 8; k++) { const X = x + 3.5 * Math.cos(k * .785), Z = z + 3.5 * Math.sin(k * .785); if (rdRelAt(X, Z) < rdTerrAt(X, Z) + 1.2) return g; } return h; }   /* (deep inside a hill: never leave anyone in there, up on top) */
/* a FACE at (x, z) for a body whose feet are at feet: how far in + which way is in (rdWallPen's answer) */
function rdRelPen(x, z, feet, rad, car = false) { let X = x, Z = z, h = rdRelAt(X, Z), a = 0; if (h < -1e8 || h < feet + .9) { let s = 0; const e = rad + .3; for (let k = 0; k < 8; k++) { const q = rdRelAt(x + e * Math.cos(k * .785), z + e * Math.sin(k * .785)); if (q > feet + .9 && q > s) { s = q; a = k * .785; } } if (!s) return null; X = x + e * Math.cos(a); Z = z + e * Math.sin(a); h = s; }
  if (!rdFace(X, Z, car)) return null; const nx = _rdRg.x, nz = _rdRg.z; let d = 0; while (d < 4 && rdRelAt(X - nx * d, Z - nz * d) > feet + .9) d += .2; if (d >= 4) return null; const pen = d + rad + .1 - Math.max(0, (X - x) * nx + (Z - z) * nz); return pen > 0 ? { pen, nx, nz } : null; }

// ---- WHAT IS SOLID at a point of the lap (Dec 22, Colin): the grenades' question (05 solidAt) + the camera's. The ground she walks on, the road + its decks (a slab .9 m
//      thick), the cliffs + their turf, the boulders, the rim walls + tyre walls
function rdSolidP(x, y, z, pad = 0, cam = false) { if (!RD || !RD.on || !RD.built || !RD.terr) return false; const t = rdTerrAt(x, z); if (t < -1e8) return false; const car = !cam && typeof CARB !== 'undefined' && CARB && CARB.phys > 0;   /* (a car's bumper asks: a slope it can ride is no wall, its wheels carry it up) */ if (cam && RD.city && stCamAt(x, y, z, pad)) return true; if (y <= t + pad) return !(car && rdRelSlope(x, z) < RDRL.car);
  const r = rdRoadAt(x, z, y + .75, _rdSo); if (r) { const R = RD.roads[r.ri], au = Math.abs(r.u), over = y - r.h; if (over <= pad && over > -.9 && !(car && RDCB.on && over > -.55)) return true;   /* (a car's wheels carry it up onto the road's edge) */
    if (!cam && !(car && RDCB.on) && over < .96) { const wl = R.WL[r.i], bit = r.u < 0 ? 1 : 2, a = au - r.w; if ((wl & bit) && a > RDK.kw + .02 && a < RDK.kw + .62) return true; if ((wl & bit * 4) && over < .8 && a > RDK.kw + RDK.apron && a < RDK.kw + RDK.apron + 1.2) return true; } }
  if (RDRL.on && RDRL.M.size) { const h = rdRelAt(x, z); if (h > -1e8 && y < h + pad) return !car;   /* (a car: a steeper FACE is rdRelPen's, which knows which way it looks; this only knew 'stop, and back') */ if (pad > 0) for (let k = 0; k < 4; k++) if (rdRelAt(x + pad * (k === 0 ? 1 : k === 1 ? -1 : 0), z + pad * (k === 2 ? 1 : k === 3 ? -1 : 0)) > y) return true;
    if (!cam && RD.heaps && RD.heaps.length) { const k = taHeapTop(x, z); if (k > 0 && y < t + k) return true; } return false; }
  if (typeof taMoundAt === 'function' && TA.on && RD.cliffPlans && RD.cliffPlans.length) { const M = taMoundAt(x, z); if (M && M.b > -pad && M.b < M.c.d + pad && y < (M.b < M.c.lip[0] ? M.c.lip[1] : Math.max(M.c.lip[1] * .2 - 1e3, taMoundTop(M))) + pad) return true; if (RD.heaps && RD.heaps.length && !cam) { const k = taHeapTop(x, z); if (k > 0 && y < t + k) return true; } }
  for (const q of RD.rockSpots || []) { if (cam && q.r < 1.4) continue; const dx = x - q.x, dz = z - q.z, h = dx * dx + dz * dz, R = q.r + pad; if (h < R * R && y < q.y + Math.sqrt(R * R - h) * .85) return true; }
  return false; }
/* EVERY ROAD IS SOLID (Colin, Dec 23: 'roads should ALWAYS have a collider for grenades'). The ONE question all thrown + fired things ask (05 solidAt, 09 wSolid + bulletHit + the laser, 05d sight lines, 05m ramps). A road
   that answers rdGroundAt (+ rdBarAt for its barriers) gets it for nothing: whatever it calls ground is a slab .9 m thick. The lap / street kit's own fuller answer (rock, tyre walls, hills) is rdSolidP */
function roadSolid(x, y, z) { if (typeof RD === 'undefined' || !RD) return false; if (RD.on && RD.built && rdSolidP(x, y, z)) return true; if (typeof CARB !== 'undefined' && CARB && CARB.phys > 0) return false;   /* (a car's bumper: its wheels carry it) */
  const h = rdGroundAt(x, z, y + .7); if (h > -1e8 && y <= h && y > h - .9) return true; if (RD.on) return false; const B = rdBarAt(x, z, y); return !!B && B.a > 0 && B.a < B.th && y < B.y && y > B.y - 2; }
setTimeout(() => { if (window.JAX) window.JAX.loose = { P: () => player, solid: roadSolid, floor: floorBelow, grenades, rockets, bullets, drops, debris, STICK, aim: nadeHitN, mines: () => TPU.mines, nade: throwGrenade, rocket: (p, d) => fireRocket(p, d, 1, true), bullet: (p, d) => fireBullet(p, d), gun: worldGun, chip: p => spawnDebris(p.x, p.y, p.z, 0, 0, 0, 0xff88cc, .2, 6), V: (x, y, z) => new THREE.Vector3(x, y, z), wsolid: wSolid }; }, 0);   /* (debug: tools/roadthrow.mjs) */
const _rdSo = { h: 0, u: 0, w: 0, ri: 0, i: 0, t: 0 };
// ---- THE CAMERA STAYS OUT OF THE HILLS (Colin, 2595: 'some fog clipping into the rock hillside depending on how the camera turns... now it's ALL WHITE... now I'm
//      out of it'). The car cams + hers only ever checked the floor BELOW them, so by a cliff (7.5 m, the cam rides at 4.6) they swung into or behind the hill: one-sided
//      ground + rock seen from inside, and through them the pale sky / fog. Now, at draw time only (the cams' own state is untouched, put back after the frame), the
//      line from the driver to the camera must be clear: the camera comes in along it, or goes up over the hill when that would be too close. Eased; never left inside
const RDCM = { on: (() => { try { return localStorage.getItem('jax.rdcam') !== 'OFF'; } catch (e) { return true; } })(), off: new THREE.Vector3(), S: new THREE.Vector3(), C: new THREE.Vector3(), T: new THREE.Vector3(), D: new THREE.Vector3(), q0: new THREE.Quaternion(), p0: new THREE.Vector3(), look: 0, t: 0, held: false, stats: { frames: 0, blocked: 0, up: 0 } };
function rdCamFree(S, D, len) { for (let d = .9; d < len; d += .45) if (rdSolidP(S.x + D.x * d, S.y + D.y * d, S.z + D.z * d, .4, true)) return d - .5; return rdSolidP(S.x + D.x * len, S.y + D.y * len, S.z + D.z * len, .4, true) ? len - .5 : len; }
function rdCamClear() { const K = RDCM, c = camera; K.held = false; if (!K.on || selecting || !RD.built || (typeof DBG !== 'undefined' && DBG.camHook) || (typeof GF !== 'undefined' && GF.kind !== 'flat') || !rdOverBox(20)) { K.off.set(0, 0, 0); K.look = 0; return; }
  let F = player.pos, up = 1.5; if (typeof TRK !== 'undefined' && TRK.ride) { F = TRK.pos; up = 1.3; } else if (typeof BIKE !== 'undefined' && BIKE.ride) F = BIKE.pos; else if (typeof VEH !== 'undefined') { const V = VEH.list.find(v => v.ride); if (V) { F = V.pos; up = 1; } }
  K.S.set(F.x, F.y + up, F.z); for (let i = 0; i < 12 && rdSolidP(K.S.x, K.S.y, K.S.z, .1, true); i++) K.S.y += .75;   /* the driver is IN the ground (a hard landing, a tight gully): look from just above it */ K.C.copy(c.position); K.D.subVectors(K.C, K.S); const len = K.D.length(); if (len < 1.2 || len > 45) return; K.D.multiplyScalar(1 / len); K.stats.frames++;
  let free = rdCamFree(K.S, K.D, len), rise = 0; K.T.copy(K.C);
  if (free < len) { K.stats.blocked++; const want = Math.min(len, 4.2); let best = free; K.T.copy(K.S).addScaledVector(K.D, Math.max(.8, free)); if (free < want) { const hl = Math.hypot(K.D.x, K.D.z) || 1e-3, el0 = Math.atan2(K.D.y, hl), dx = K.D.x / hl, dz = K.D.z / hl;   /* too close: tilt the same heading upward until it sees over */
      for (let e = 1; e <= 6; e++) { const el = Math.min(1.45, el0 + e * .2), ce = Math.cos(el); _rdCD.set(dx * ce, Math.sin(el), dz * ce); const f = rdCamFree(K.S, _rdCD, Math.min(len, 11)); if (f > best + .4) { best = f; K.T.copy(K.S).addScaledVector(_rdCD, f); rise = 1; } if (best >= Math.min(len, 11) * .8) break; } if (rise) K.stats.up++; } }
  const now = performance.now(), dt = Math.min(.1, (now - K.t) / 1000 || .016); K.t = now; K.T.sub(K.C); const tight = K.T.lengthSq() > K.off.lengthSq(), k = 1 - Math.exp(-dt * (tight ? 16 : 3.2)); K.off.lerp(K.T, k); K.look += (rise - K.look) * k; if (K.off.lengthSq() < 1e-4 && K.look < .01) return;
  K.p0.copy(c.position); K.q0.copy(c.quaternion); K.held = true; c.position.copy(K.C).add(K.off); if (rdSolidP(c.position.x, c.position.y, c.position.z, .25, true)) { c.position.copy(K.C).add(K.T); K.off.copy(K.T); K.look = rise; }
  if (K.look > .01) { _rdCM.lookAt(c.position, K.S, c.up); _rdCQ.setFromRotationMatrix(_rdCM); c.quaternion.slerp(_rdCQ, Math.min(1, K.look)); } c.updateMatrixWorld(); }
function rdCamBack() { if (!RDCM.held) return; RDCM.held = false; camera.position.copy(RDCM.p0); camera.quaternion.copy(RDCM.q0); camera.updateMatrixWorld(); }
const _rdCD = new THREE.Vector3(), _rdCM = new THREE.Matrix4(), _rdCQ = new THREE.Quaternion();
/* (+ the frame's camera for the track models\' near / far pick, 12zr: it used to hang on the one road mesh, now cut into squares) */
/* the mirror + the horizon run at DRAW time, once the frame's camera is final (in the update they saw LAST frame's camera: the reflection trailed every turn) */
lookRender = (lr => function (sc, dt) { if (sc !== scene) return lr.apply(this, arguments); try { rdCamClear(); } catch (e) { RDCM.on = false; console.warn('roads cam', e); } try { RDLF.cam = (RDLF.cam || new THREE.Vector3()).copy(camera.position); rdHorizon(); rdMirTick(); if (typeof TAF !== 'undefined' && RD.built) { camera.updateMatrixWorld(); TAF.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); TAF.cp.setFromMatrixPosition(camera.matrixWorld); TAF.vi.copy(camera.matrixWorld); TAF.has = true; } } catch (e) { if (RD.err++ < 3) console.warn('roads mirror', e); } try { return lr.apply(this, arguments); } finally { rdCamBack(); } })(lookRender);
update = (up => function (dt) { const r = up.apply(this, arguments);
  try { if (RD.sb && !RD.built && model && !selecting && !document.getElementById('load')) rdBuild('sb');
    if (RD.drive && !RD.built && typeof DRV !== 'undefined' && DRV.lot) rdBuild('drive');   /* (piece 3) the TEST TRACK east of the drive lot, once the lot is made */
    if (RD.built && !RD.parked && (typeof TRK === 'undefined' || TRK.built) && (typeof BIKE === 'undefined' || BIKE.root || !BIKE.city)) { RD.parked = true; if (!RD.drive) rdPark(); }   /* (drive worker, 2508: Colin found the drive lot EMPTY -- this moved every vehicle 220 m east onto the track grid; in the lot, 12z parks them at her start) */
    rdRipTick(); try { rdLookTick(); } catch (e) { RDLK.look = 'GAME'; console.warn('roads look', e); } try { const nw = performance.now(); rdLeafTick(Math.min(.05, Math.max(0, (nw - (RDLF.tw || nw)) / 1000))); RDLF.tw = nw; } catch (e) { RDLF.on = false; console.warn('roads leaves', e); } if (RD.built && RD.on && !selecting) { rdWalls(); if (RD.mode === 'sb' || RD.city) rdKeep(); } }
  catch (e) { if (RD.err++ < 3) console.warn('roads', e); } return r; })(update);

setTimeout(() => { if (window.JAX) window.JAX.roads = { lotStart: () => RD.lotStart || null, RD, RDK, RDS, RDP, RDLAP, RDLF, RDDR, RDLK, RDM, RDCM, RDSZ, solid: rdSolidP, camSet: y => { camYaw = y; }, RDT, RDRP, wetness: rdWetness, plan: (x, y) => { const L = RDLAP, c = Math.cos(RD.lapRot), sn = Math.sin(RD.lapRot), X = (x - L.cx) * L.s, Z = (y - L.cy) * L.s, r = RD.roads[0]; const wx = RD.O.x + X * c - Z * sn, wz = RD.O.z + X * sn + Z * c; let bi = 0, bd = 1e9; for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.X[i] - wx, r.Z[i] - wz) + (r.Y[i] - RD.O.y) * .01; if (d < bd) { bd = d; bi = i; } } return [r.X[bi] - RD.O.x, r.Y[bi] - RD.O.y, r.Z[bi] - RD.O.z, r.TX[bi], r.TZ[bi]]; }, truck: () => TRK, tkAt: (x, y, z, yaw) => tkPlace(new THREE.Vector3(RD.O.x + x, RD.O.y + y, RD.O.z + z), yaw), cmap: (R = 14) => { const L = []; for (let cz = R; cz >= -R; cz--) { let s = ''; for (let cx = -R; cx <= R; cx++) { const t = themeOf(cx, cz); s += hubStrip(cx, cz) ? 'H' : cityAt(cx, cz) ? (hwRow(cz) ? '=' : '#') : (t[0] || '?'); } L.push(String(cz).padStart(3) + ' ' + s); } return L.join('\n'); }, themes: () => Object.keys(THEMES), gu: (x, z, y) => groundUnder(x, z, y), fb: (x, z, y) => floorBelow(x, z, y), at: (x, z, y = 1e6) => { const r = rdRoadAt(x, z, y); return r ? { ...r } : null; }, ground: rdGroundAt, terr: rdTerrAt, surf: rdSurf, park: rdPark, spot: rdSpot,
    truckAt: (i, u = 0) => { const r = RD.roads[0], p = rdSpot(i, u); tkPlace(p, Math.atan2(r.TX[i], r.TZ[i])); return p.toArray(); }, truckPose: () => ({ px: TRK.pos.x - RD.O.x, pz: TRK.pos.z - RD.O.z, py: TRK.pos.y - RD.O.y, gq: rdGroundAt(TRK.pos.x, TRK.pos.z, TRK.pos.y + 3) - RD.O.y, fb: floorBelow(TRK.pos.x, TRK.pos.z, TRK.pos.y + 3) - RD.O.y, on: TRK.on, built: TRK.built, vis: TRK.root.visible, gf: GF.local, sel: selecting, pause: typeof PAUSE !== 'undefined' && PAUSE.on, frames: RD.q, err: TRK.err, hits: TRK.wheels.map(W => W.hit ? 1 : 0).join(''), wh: TRK.wheels.map(W => +(W.h - RD.O.y).toFixed(2)), roll: TRK.roll, pitch: TRK.pitch, y: TRK.pos.y, e: (() => { const e = new THREE.Euler().setFromQuaternion(TRK.root.quaternion, 'YXZ'); return [e.x, e.y, e.z]; })() }),
    probe: () => { const q = RD.q, ms = RD.qMs; return { queries: q, usPer: q ? +(ms / q * 1000).toFixed(2) : 0 }; } };
  if (typeof perfRow !== 'function' || !(RD.sb || /[?&]sb=drive\b/.test(location.search))) return;
  { const b = document.createElement('button'), lb = () => b.textContent = 'DRIVE LOT TEST TRACK: ' + (RD.drive ? 'ON (the road kit\'s figure 8 east of the lot; next load)' : 'OFF (next load)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RD.drive = !RD.drive; try { localStorage.setItem('jax.rdtrack', RD.drive ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), D = { NOW: 'NOW (as it was: 16 m wide)', BIGGER: 'BIGGER (x1.35, 20 m wide)', BIGGEST: 'BIGGEST (x1.6, 24 m wide)' }, nx = { NOW: 'BIGGER', BIGGER: 'BIGGEST', BIGGEST: 'NOW' }, lb = () => b.textContent = 'TRACK SIZE: ' + D[RDSZ.is] + ' (next load)'; lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDSZ.is = nx[RDSZ.is]; try { localStorage.setItem('jax.rdsize', RDSZ.is); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'ROAD KIT: ' + (RD.on ? 'ON (the spline road + its ground: drawn + solid)' : 'OFF (hidden, not solid)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); rdShow(!RD.on); lb(); }); perfRow('VEHICLES/ROADS', b); }
  perfStep('ROAD BANK x (rebuilds the road: 0 = flat)', () => RD.bankK, v => { RD.bankK = v; try { localStorage.setItem('jax.rdbank', String(v)); } catch (e) {} if (RD.built) { scene.remove(RD.G); RD.G.traverse(o => o.geometry && o.geometry.dispose()); RD.built = false; } }, .1, 0, 2.5, v => v.toFixed(1), 'VEHICLES/ROADS');
  perfStep('ROAD LAMP POOLS x (the baked light; rebuilds)', () => RDS.lampK, v => { RDS.lampK = v; try { localStorage.setItem('jax.rdlamp', String(v)); } catch (e) {} if (RD.built && RD.mode === 'sb') { scene.remove(RD.G); RD.G.traverse(o => o.geometry && o.geometry.dispose()); RD.built = false; } }, .1, 0, 3, v => v.toFixed(1), 'VEHICLES/ROADS');
  { const b = document.createElement('button'), lb = () => b.textContent = 'ROAD KIT TIME: ' + (RD.night ? 'NIGHT (her own time of day)' : 'DAY (like the reference video)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RD.night = !RD.night; try { localStorage.setItem('jax.rdnight', RD.night ? '1' : '0'); } catch (er) {} TIME.mode = RD.night ? 'NIGHT' : 'DAY'; lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'ROAD MIRROR: ' + (RDM.on ? 'ON (the wet sheets reflect the walls, trees + sky: +2 draws, a 1/3-res target)' : 'OFF (the wet sheets: gloss only)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDM.on = !RDM.on; try { localStorage.setItem('jax.rdmir', RDM.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), D = { GAME: 'GAME (the game\'s own look)', REAL: 'REAL (his video\'s overcast: a neutral grade, the violet cast out, soft S-curve + vignette, a grey-white overcast sky + grey aerial fog; only over the lap: +1 draw)', MIX: 'MIX (halfway)' }, lb = () => b.textContent = 'LAP LOOK: ' + D[RDLK.look]; lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDLK.look = { GAME: 'REAL', REAL: 'MIX', MIX: 'GAME' }[RDLK.look]; try { localStorage.setItem('jax.rdlook', RDLK.look); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'LAP SURFACES: ' + (RDT.on ? 'NEW (worn asphalt: stones, repairs, cracks, the rubbered racing line, edge dust; puddles with a damp rim + ripples; water with depth, foam + waves: 0 draws, 2 small textures)' : 'OLD (flat tarmac + flat water)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDT.on = !RDT.on; try { localStorage.setItem('jax.rdsurf', RDT.on ? 'NEW' : 'OLD'); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'LAP GROUND: ' + (RD.meet ? 'MEETS THE ROAD (no ledge at the edge; a bank is solid)' : 'OLD (.5-3 m below it)') + ' (next load)'; lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RD.meet = !RD.meet; try { localStorage.setItem('jax.rdmeet', RD.meet ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'LAP HILLS: ' + (RDRL.on ? 'SOLID AS DRAWN (' + RDRL.tiles + ' tiles, built in ' + Math.round(RDRL.ms) + ' ms)' : 'OLD (a formula: holes)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDRL.on = !RDRL.on; try { localStorage.setItem('jax.rdrel', RDRL.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'LAP CAMERA: ' + (RDCM.on ? 'KEEPS A CLEAR VIEW (comes in / goes up instead of into the hills)' : 'OLD (can swing inside the hills)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDCM.on = !RDCM.on; try { localStorage.setItem('jax.rdcam', RDCM.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'ROAD LEAVES: ' + (RDLF.on ? 'ON (red + pink drifts on the road near you, thrown by wheels + feet, afloat on the puddles; a few falling from the maples: 1 draw, 3.9k tris)' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDLF.on = !RDLF.on; try { localStorage.setItem('jax.rdleaf', RDLF.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }
  { const b = document.createElement('button'); b.textContent = 'ROAD KIT: VEHICLES TO THE START'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); rdPark(); }); perfRow('VEHICLES/ROADS', b); }
  { const d = document.createElement('div'); d.style.cssText = 'font:11px ui-monospace,Menlo,monospace;color:#cfc6ff;padding:4px 2px'; perfRow('VEHICLES/ROADS', d);
    setInterval(() => { const r = RD.roads[0]; d.textContent = RD.built ? `road ${r ? Math.round(r.len) : 0} m, ${r ? r.n : 0} samples, ${RDS.lamps.length} lamps | wall hits ${RD.wallHits || 0} | ${RD.draws} draws, ${(RD.tris / 1000).toFixed(1)}k tris | built in ${RD.buildMs} ms | ground queries ${RD.q} (${RD.q ? (RD.qMs / RD.q * 1000).toFixed(1) : 0} us each)` : 'road kit: not built'; }, 1000); } }, 0);
